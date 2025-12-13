/**
 * GESTION DE FICHIERS - MetaLink v2
 * 
 * Module pour l'upload, validation et stockage sécurisé de documents
 */

import multer from 'multer';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { existsSync, mkdirSync } from 'fs';
import crypto from 'crypto';
import { getDB } from './db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Configuration du stockage
const UPLOAD_DIR = process.env.UPLOAD_DIR || join(__dirname, '../uploads');
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB
const ALLOWED_MIME_TYPES = {
    'application/pdf': '.pdf',
    'image/jpeg': '.jpg',
    'image/jpg': '.jpg',
    'image/png': '.png'
};

// Créer le dossier d'upload s'il n'existe pas
if (!existsSync(UPLOAD_DIR)) {
    mkdirSync(UPLOAD_DIR, { recursive: true });
}

// Configuration multer pour le stockage
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        // Créer un sous-dossier par année/mois pour organiser les fichiers
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const subDir = join(UPLOAD_DIR, String(year), month);
        
        if (!existsSync(subDir)) {
            mkdirSync(subDir, { recursive: true });
        }
        
        cb(null, subDir);
    },
    filename: (req, file, cb) => {
        // Générer un nom de fichier unique avec hash
        const hash = crypto.randomBytes(16).toString('hex');
        const ext = ALLOWED_MIME_TYPES[file.mimetype] || '.bin';
        const filename = `${hash}${ext}`;
        cb(null, filename);
    }
});

// Filtre pour valider les types de fichiers
const fileFilter = (req, file, cb) => {
    if (ALLOWED_MIME_TYPES[file.mimetype]) {
        cb(null, true);
    } else {
        cb(new Error(`Type de fichier non autorisé. Types autorisés : PDF, JPG, PNG`), false);
    }
};

// Configuration multer
export const upload = multer({
    storage: storage,
    limits: {
        fileSize: MAX_FILE_SIZE
    },
    fileFilter: fileFilter
});

/**
 * Valide un fichier uploadé
 */
export function validateFile(file) {
    if (!file) {
        throw new Error('Aucun fichier fourni');
    }
    
    if (!ALLOWED_MIME_TYPES[file.mimetype]) {
        throw new Error(`Type de fichier non autorisé : ${file.mimetype}`);
    }
    
    if (file.size > MAX_FILE_SIZE) {
        throw new Error(`Fichier trop volumineux. Taille maximum : ${MAX_FILE_SIZE / 1024 / 1024} MB`);
    }
    
    return true;
}

/**
 * Crée un document dans la base de données
 */
export async function createDocument(documentData) {
    const db = getDB();
    const query = `
        INSERT INTO documents (
            client_id,
            contract_id,
            uploaded_by,
            filename,
            original_filename,
            file_path,
            file_size,
            mime_type,
            type,
            description
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        RETURNING *
    `;
    
    const result = await db.query(query, [
        documentData.client_id || null,
        documentData.contract_id || null,
        documentData.uploaded_by,
        documentData.filename,
        documentData.original_filename,
        documentData.file_path,
        documentData.file_size,
        documentData.mime_type,
        documentData.type || 'other',
        documentData.description || null
    ]);
    
    return result.rows[0];
}

/**
 * Récupère un document par ID
 */
export async function getDocumentById(documentId) {
    const db = getDB();
    const query = `
        SELECT 
            d.*,
            u.username as uploaded_by_name,
            c.nom as client_nom,
            c.prenom as client_prenom,
            c.entreprise as client_entreprise
        FROM documents d
        INNER JOIN users u ON d.uploaded_by = u.id
        LEFT JOIN clients c ON d.client_id = c.id
        WHERE d.id = $1
    `;
    
    const result = await db.query(query, [documentId]);
    return result.rows[0];
}

/**
 * Récupère les documents d'un client
 */
export async function getClientDocuments(clientId, commercialId = null) {
    const db = getDB();
    let query = `
        SELECT 
            d.*,
            u.username as uploaded_by_name,
            ct.id as contract_id,
            ct.montant_total as contract_montant
        FROM documents d
        INNER JOIN users u ON d.uploaded_by = u.id
        LEFT JOIN contracts ct ON d.contract_id = ct.id
        WHERE d.client_id = $1
    `;
    const params = [clientId];
    
    // Si commercialId fourni, vérifier que le client lui appartient
    if (commercialId) {
        const clientCheck = await db.query(`
            SELECT id FROM clients WHERE id = $1 AND commercial_id = $2
        `, [clientId, commercialId]);
        
        if (clientCheck.rows.length === 0) {
            throw new Error('Client non trouvé ou non autorisé');
        }
    }
    
    query += ` ORDER BY d.created_at DESC`;
    
    const result = await db.query(query, params);
    return result.rows;
}

/**
 * Récupère les documents d'un contrat
 */
export async function getContractDocuments(contractId, commercialId = null) {
    const db = getDB();
    let query = `
        SELECT 
            d.*,
            u.username as uploaded_by_name,
            c.nom as client_nom,
            c.prenom as client_prenom
        FROM documents d
        INNER JOIN users u ON d.uploaded_by = u.id
        LEFT JOIN clients c ON d.client_id = c.id
        WHERE d.contract_id = $1
    `;
    const params = [contractId];
    
    // Si commercialId fourni, vérifier que le contrat lui appartient
    if (commercialId) {
        const contractCheck = await db.query(`
            SELECT id FROM contracts WHERE id = $1 AND commercial_id = $2
        `, [contractId, commercialId]);
        
        if (contractCheck.rows.length === 0) {
            throw new Error('Contrat non trouvé ou non autorisé');
        }
    }
    
    query += ` ORDER BY d.created_at DESC`;
    
    const result = await db.query(query, params);
    return result.rows;
}

/**
 * Supprime un document (fichier + DB)
 * PATCH HARDENING : Vérification ownership métier renforcée
 */
export async function deleteDocument(documentId, userId, isAdmin = false) {
    const db = getDB();
    const client = await db.connect();
    
    try {
        await client.query('BEGIN');
        
        // Récupérer le document avec les informations de client et contrat
        // PATCH HARDENING : Récupérer aussi contract_id pour vérification ownership
        const docResult = await client.query(`
            SELECT 
                d.*,
                c.commercial_id as client_commercial_id,
                ct.commercial_id as contract_commercial_id,
                ct.id as contract_id_check
            FROM documents d
            LEFT JOIN clients c ON d.client_id = c.id
            LEFT JOIN contracts ct ON d.contract_id = ct.id
            WHERE d.id = $1
        `, [documentId]);
        
        if (docResult.rows.length === 0) {
            throw new Error('Document non trouvé');
        }
        
        const document = docResult.rows[0];
        
        // Vérifier les permissions (PATCH HARDENING : ownership métier)
        if (!isAdmin) {
            // Pro : peut supprimer uniquement si le document appartient à son périmètre métier
            // - Document lié à un client : client.commercial_id = userId
            // - Document lié à un contrat : contract.commercial_id = userId
            // - uploaded_by seul ne suffit pas
            const hasClientOwnership = document.client_id && document.client_commercial_id === userId;
            const hasContractOwnership = document.contract_id && document.contract_commercial_id === userId;
            
            if (!hasClientOwnership && !hasContractOwnership) {
                throw new Error('Vous n\'avez pas les permissions pour supprimer ce document. Le document doit être lié à un client ou contrat qui vous appartient.');
            }
        }
        
        // Supprimer le fichier
        const { unlink } = await import('fs/promises');
        try {
            await unlink(document.file_path);
        } catch (error) {
            console.warn('Erreur suppression fichier:', error);
            // Continuer même si le fichier n'existe pas
        }
        
        // Supprimer de la DB
        await client.query(`
            DELETE FROM documents WHERE id = $1
        `, [documentId]);
        
        await client.query('COMMIT');
        
        return { success: true };
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
}

/**
 * Génère le chemin complet du fichier
 */
export function getFilePath(filename, year, month) {
    return join(UPLOAD_DIR, String(year), String(month), filename);
}

