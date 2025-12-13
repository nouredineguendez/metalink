/**
 * ROUTES ADMIN - MetaLink v2
 * 
 * Routes pour l'espace administrateur
 * Toutes les routes sont protégées par requireAdminAccess
 */

import express from 'express';
import { requireAdminAccess } from '../../middleware/auth.js';
import { isAdmin, canValidateContract, canRejectContract } from '../../../lib/permissions.js';
import { CLIENT_STATUS } from '../../../lib/constants.js';
import { upload, createDocument, getClientDocuments, getContractDocuments, getDocumentById, deleteDocument } from '../../../lib/files.js';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { readFile } from 'fs/promises';

const router = express.Router();
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Toutes les routes /admin/* nécessitent une authentification admin
router.use(requireAdminAccess);

/**
 * GET /admin/dashboard
 * Page HTML du dashboard
 */
router.get('/dashboard', (req, res) => {
    res.sendFile(join(__dirname, '../../../components/admin/dashboard.html'));
});

/**
 * GET /admin/api/dashboard
 * API pour récupérer les données du dashboard
 */
router.get('/api/dashboard', async (req, res) => {
    try {
        const { getAllClients, getPendingContracts, getAllCommissions } = await import('../../../lib/db.js');
        
        const [clients, pendingContracts, commissions] = await Promise.all([
            getAllClients(),
            getPendingContracts(),
            getAllCommissions()
        ]);
    
    res.json({
            clients: clients.map(c => ({
                id: c.id,
                nom: `${c.prenom || ''} ${c.nom || ''}`.trim() || c.entreprise || 'N/A',
                entreprise: c.entreprise || '-',
                statut: c.statut,
                origine: c.origine,
                date: c.date_creation
            })),
            pendingContracts: pendingContracts.map(ct => ({
                id: ct.id,
                clientNom: `${ct.client_prenom || ''} ${ct.client_nom || ''}`.trim() || ct.client_entreprise || 'N/A',
                clientEntreprise: ct.client_entreprise || '-',
                montant: parseFloat(ct.montant_total),
                commercial: ct.commercial_username || ct.commercial_email,
                dateEnvoi: ct.date_envoi
            })),
            commissions: commissions.map(com => ({
                id: com.id,
                commercial: com.commercial_username || com.commercial_email,
                client: com.client_nom || com.client_entreprise || 'N/A',
                montant: parseFloat(com.montant_commission),
                statutPaiement: com.statut_paiement,
                dateCreation: com.date_creation,
                datePaiement: com.date_paiement,
                contratMontant: parseFloat(com.contrat_montant)
            }))
        });
    } catch (error) {
        console.error('Erreur dashboard admin:', error);
        res.status(500).json({
            error: 'Erreur serveur',
            message: error.message
        });
    }
});

/**
 * GET /admin/commerciaux
 * Liste de tous les commerciaux
 * STATUT : Non implémenté - Route en attente
 */
router.get('/commerciaux', async (req, res) => {
    try {
        // Vérification explicite admin (déjà fait par middleware, mais double vérification)
        if (!isAdmin(req.user)) {
            return res.status(403).json({
                error: 'Accès refusé',
                message: 'Réservé aux administrateurs'
            });
        }
        
        // TODO: Implémenter la récupération depuis la DB
        // SELECT u.*, cp.taux_commission FROM users u 
        // LEFT JOIN commercial_profiles cp ON u.id = cp.user_id 
        // WHERE u.role = 'COMMERCIAL'
        
        res.json({
            status: 'NOT_IMPLEMENTED',
            message: 'Route en attente d\'implémentation',
            commerciaux: []
        });
    } catch (error) {
        res.status(500).json({
            error: 'Erreur serveur',
            message: error.message
        });
    }
});

/**
 * GET /admin/clients
 * Liste de tous les clients (vue globale)
 * NOTE : Utiliser /admin/api/dashboard pour obtenir les clients avec origine
 * STATUT : Non implémenté - Route en attente (doublon avec dashboard)
 */
router.get('/clients', async (req, res) => {
    try {
        // Vérification explicite admin
        if (!isAdmin(req.user)) {
            return res.status(403).json({
                error: 'Accès refusé',
                message: 'Réservé aux administrateurs'
            });
        }
        
        // TODO: Implémenter si nécessaire (actuellement disponible via /admin/api/dashboard)
        // Utiliser getAllClients() depuis lib/db.js
        
        res.json({
            status: 'NOT_IMPLEMENTED',
            message: 'Route en attente. Utiliser /admin/api/dashboard pour obtenir les clients.',
            clients: []
        });
    } catch (error) {
        res.status(500).json({
            error: 'Erreur serveur',
            message: error.message
        });
    }
});

/**
 * GET /admin/contracts
 * Liste de tous les contrats
 * NOTE : Utiliser /admin/api/dashboard pour obtenir les contrats en attente
 * STATUT : Non implémenté - Route en attente (doublon avec dashboard)
 */
router.get('/contracts', async (req, res) => {
    try {
        // Vérification explicite admin
        if (!isAdmin(req.user)) {
            return res.status(403).json({
                error: 'Accès refusé',
                message: 'Réservé aux administrateurs'
            });
        }
        
        // TODO: Implémenter si nécessaire (actuellement disponible via /admin/api/dashboard)
        // SELECT ct.*, c.nom, c.entreprise, u.username FROM contracts ct
        // INNER JOIN clients c ON ct.client_id = c.id
        // INNER JOIN users u ON ct.commercial_id = u.id
        
        res.json({
            status: 'NOT_IMPLEMENTED',
            message: 'Route en attente. Utiliser /admin/api/dashboard pour obtenir les contrats en attente.',
            contracts: []
        });
    } catch (error) {
        res.status(500).json({
            error: 'Erreur serveur',
            message: error.message
        });
    }
});

/**
 * GET /admin/commissions
 * Liste de toutes les commissions
 * NOTE : Utiliser /admin/api/dashboard pour obtenir les commissions
 * STATUT : Non implémenté - Route en attente (doublon avec dashboard)
 */
router.get('/commissions', async (req, res) => {
    try {
        // Vérification explicite admin
        if (!isAdmin(req.user)) {
            return res.status(403).json({
                error: 'Accès refusé',
                message: 'Réservé aux administrateurs'
            });
        }
        
        // TODO: Implémenter si nécessaire (actuellement disponible via /admin/api/dashboard)
        // Utiliser getAllCommissions() depuis lib/db.js
        
        res.json({
            status: 'NOT_IMPLEMENTED',
            message: 'Route en attente. Utiliser /admin/api/dashboard pour obtenir les commissions.',
            commissions: []
        });
    } catch (error) {
        res.status(500).json({
            error: 'Erreur serveur',
            message: error.message
        });
    }
});

/**
 * GET /admin/stats
 * Statistiques globales
 * STATUT : Non implémenté - Route en attente
 */
router.get('/stats', async (req, res) => {
    try {
        // Vérification explicite admin
        if (!isAdmin(req.user)) {
            return res.status(403).json({
                error: 'Accès refusé',
                message: 'Réservé aux administrateurs'
            });
        }
        
        // TODO: Implémenter les statistiques
        // - Nombre total de clients par statut
        // - CA total (somme des contrats signés)
        // - Commissions totales (payées/en attente)
        // - Nombre de commerciaux actifs
        // - Contrats en attente
        
        res.json({
            status: 'NOT_IMPLEMENTED',
            message: 'Route en attente d\'implémentation',
            stats: {}
        });
    } catch (error) {
        res.status(500).json({
            error: 'Erreur serveur',
            message: error.message
        });
    }
});

/**
 * POST /admin/contracts/:id/validate
 * Valider un contrat (génère la commission)
 * PROTECTION : Seul l'admin peut valider (vérifié par permissions)
 */
router.post('/contracts/:id/validate', async (req, res) => {
    try {
        // Vérification explicite des permissions
        if (!canValidateContract(req.user)) {
            return res.status(403).json({
                error: 'Accès refusé',
                message: 'Seul un administrateur peut valider un contrat'
            });
        }
        
        const { validateContract } = await import('../../../lib/db.js');
        const contractId = req.params.id;
        const adminId = req.user.id;
        
        const result = await validateContract(contractId, adminId);
        
        res.json({
            success: true,
            message: 'Contrat validé avec succès',
            ...result
        });
    } catch (error) {
        console.error('Erreur validation contrat:', error);
        res.status(500).json({
            error: 'Erreur serveur',
            message: error.message
        });
    }
});

/**
 * POST /admin/contracts/:id/reject
 * Refuser un contrat (demande un motif)
 * PROTECTION : Seul l'admin peut refuser (vérifié par permissions)
 */
router.post('/contracts/:id/reject', async (req, res) => {
    try {
        // Vérification explicite des permissions
        if (!canRejectContract(req.user)) {
            return res.status(403).json({
                error: 'Accès refusé',
                message: 'Seul un administrateur peut refuser un contrat'
            });
        }
        
        const { rejectContract } = await import('../../../lib/db.js');
        const contractId = req.params.id;
        const { motif } = req.body;
        const adminId = req.user.id;
        
        if (!motif || motif.trim().length === 0) {
            return res.status(400).json({
                error: 'Motif requis',
                message: 'Veuillez fournir un motif de refus'
            });
        }
        
        const result = await rejectContract(contractId, motif, adminId);
        
        res.json({
            success: true,
            message: 'Contrat refusé',
            ...result
        });
    } catch (error) {
        console.error('Erreur refus contrat:', error);
        res.status(500).json({
            error: 'Erreur serveur',
            message: error.message
        });
    }
});

/**
 * GET /admin/api/clients/:id/timeline
 * Récupère la timeline d'un client (Admin : tous les clients)
 */
router.get('/api/clients/:id/timeline', async (req, res) => {
    try {
        const { getClientTimeline } = await import('../../../lib/db.js');
        const clientId = req.params.id;
        
        // Admin peut voir toutes les timelines
        const timeline = await getClientTimeline(clientId);
        
        res.json({
            success: true,
            timeline
        });
    } catch (error) {
        console.error('Erreur récupération timeline:', error);
        res.status(500).json({
            error: 'Erreur serveur',
            message: error.message
        });
    }
});

/**
 * GET /admin/api/timeline
 * Récupère la timeline de tous les clients (Admin uniquement)
 */
router.get('/api/timeline', async (req, res) => {
    try {
        const { getAllClientsTimeline } = await import('../../../lib/db.js');
        
        const timeline = await getAllClientsTimeline();
        
        res.json({
            success: true,
            timeline
        });
    } catch (error) {
        console.error('Erreur récupération timeline globale:', error);
        res.status(500).json({
            error: 'Erreur serveur',
            message: error.message
        });
    }
});

/**
 * GET /admin/api/performance
 * Récupère les statistiques de performance commerciale
 */
router.get('/api/performance', async (req, res) => {
    try {
        const { getCommercialPerformance } = await import('../../../lib/db.js');
        
        // Performance globale (tous les commerciaux)
        const performance = await getCommercialPerformance();
        
        res.json({
            success: true,
            performance
        });
    } catch (error) {
        console.error('Erreur récupération performance:', error);
        res.status(500).json({
            error: 'Erreur serveur',
            message: error.message
        });
    }
});

/**
 * GET /admin/api/performance/:commercialId
 * Récupère les statistiques de performance d'un commercial spécifique
 */
router.get('/api/performance/:commercialId', async (req, res) => {
    try {
        const { getCommercialPerformance } = await import('../../../lib/db.js');
        const commercialId = req.params.commercialId;
        
        const performance = await getCommercialPerformance(commercialId);
        
        res.json({
            success: true,
            performance
        });
    } catch (error) {
        console.error('Erreur récupération performance commercial:', error);
        res.status(500).json({
            error: 'Erreur serveur',
            message: error.message
        });
    }
});

/**
 * PUT /admin/api/clients/:id/status
 * Met à jour le statut d'un client (Admin peut modifier tous les statuts)
 */
router.put('/api/clients/:id/status', async (req, res) => {
    try {
        const { updateClientStatus } = await import('../../../lib/db.js');
        const adminId = req.user.id;
        const clientId = req.params.id;
        const { newStatus, reason } = req.body;
        
        if (!newStatus) {
            return res.status(400).json({
                error: 'Statut requis',
                message: 'Veuillez fournir un nouveau statut'
            });
        }
        
        // Vérifier que le statut est valide
        const validStatuses = Object.values(CLIENT_STATUS);
        if (!validStatuses.includes(newStatus)) {
            return res.status(400).json({
                error: 'Statut invalide',
                message: `Le statut doit être l'un des suivants : ${validStatuses.join(', ')}`
            });
        }
        
        const result = await updateClientStatus(clientId, newStatus, adminId, reason);
        
        res.json({
            success: true,
            message: 'Statut client mis à jour',
            ...result
        });
    } catch (error) {
        console.error('Erreur mise à jour statut:', error);
        res.status(500).json({
            error: 'Erreur serveur',
            message: error.message
        });
    }
});

/**
 * POST /admin/api/clients/:clientId/documents
 * Upload un document pour un client (Admin : accès global)
 */
router.post('/api/clients/:clientId/documents', requireAdminAccess, upload.single('file'), async (req, res) => {
    try {
        const adminId = req.user.id;
        const clientId = req.params.clientId;
        const { type, description } = req.body;
        
        // Vérifier que le client existe
        const { getDB } = await import('../../../lib/db.js');
        const db = getDB();
        const clientCheck = await db.query(`
            SELECT id FROM clients WHERE id = $1
        `, [clientId]);
        
        if (clientCheck.rows.length === 0) {
            return res.status(404).json({
                error: 'Client non trouvé'
            });
        }
        
        if (!req.file) {
            return res.status(400).json({
                error: 'Fichier requis',
                message: 'Veuillez fournir un fichier'
            });
        }
        
        // Créer le document dans la DB
        const document = await createDocument({
            client_id: clientId,
            contract_id: null,
            uploaded_by: adminId,
            filename: req.file.filename,
            original_filename: req.file.originalname,
            file_path: req.file.path,
            file_size: req.file.size,
            mime_type: req.file.mimetype,
            type: type || 'other',
            description: description || null
        });
        
        res.json({
            success: true,
            message: 'Document uploadé avec succès',
            document: {
                id: document.id,
                filename: document.original_filename,
                type: document.type,
                size: document.file_size,
                uploaded_at: document.created_at
            }
        });
    } catch (error) {
        console.error('Erreur upload document:', error);
        res.status(500).json({
            error: 'Erreur serveur',
            message: error.message
        });
    }
});

/**
 * POST /admin/api/contracts/:contractId/documents
 * Upload un document pour un contrat (Admin : accès global)
 */
router.post('/api/contracts/:contractId/documents', requireAdminAccess, upload.single('file'), async (req, res) => {
    try {
        const adminId = req.user.id;
        const contractId = req.params.contractId;
        const { type, description } = req.body;
        
        // Vérifier que le contrat existe
        const { getDB } = await import('../../../lib/db.js');
        const db = getDB();
        const contractCheck = await db.query(`
            SELECT id, client_id FROM contracts WHERE id = $1
        `, [contractId]);
        
        if (contractCheck.rows.length === 0) {
            return res.status(404).json({
                error: 'Contrat non trouvé'
            });
        }
        
        if (!req.file) {
            return res.status(400).json({
                error: 'Fichier requis',
                message: 'Veuillez fournir un fichier'
            });
        }
        
        const contract = contractCheck.rows[0];
        
        // Créer le document dans la DB
        const document = await createDocument({
            client_id: contract.client_id,
            contract_id: contractId,
            uploaded_by: adminId,
            filename: req.file.filename,
            original_filename: req.file.originalname,
            file_path: req.file.path,
            file_size: req.file.size,
            mime_type: req.file.mimetype,
            type: type || 'other',
            description: description || null
        });
        
        res.json({
            success: true,
            message: 'Document uploadé avec succès',
            document: {
                id: document.id,
                filename: document.original_filename,
                type: document.type,
                size: document.file_size,
                uploaded_at: document.created_at
            }
        });
    } catch (error) {
        console.error('Erreur upload document:', error);
        res.status(500).json({
            error: 'Erreur serveur',
            message: error.message
        });
    }
});

/**
 * GET /admin/api/clients/:clientId/documents
 * Récupère la liste des documents d'un client (Admin : accès global)
 */
router.get('/api/clients/:clientId/documents', requireAdminAccess, async (req, res) => {
    try {
        const clientId = req.params.clientId;
        
        const documents = await getClientDocuments(clientId);
        
        res.json({
            success: true,
            documents: documents.map(doc => ({
                id: doc.id,
                original_filename: doc.original_filename,
                type: doc.type,
                file_size: doc.file_size,
                mime_type: doc.mime_type,
                description: doc.description,
                uploaded_by: doc.uploaded_by_name,
                uploaded_at: doc.created_at
            }))
        });
    } catch (error) {
        console.error('Erreur récupération documents:', error);
        res.status(500).json({
            error: 'Erreur serveur',
            message: error.message
        });
    }
});

/**
 * GET /admin/api/contracts/:contractId/documents
 * Récupère la liste des documents d'un contrat (Admin : accès global)
 */
router.get('/api/contracts/:contractId/documents', requireAdminAccess, async (req, res) => {
    try {
        const contractId = req.params.contractId;
        
        const documents = await getContractDocuments(contractId);
        
        res.json({
            success: true,
            documents: documents.map(doc => ({
                id: doc.id,
                original_filename: doc.original_filename,
                type: doc.type,
                file_size: doc.file_size,
                mime_type: doc.mime_type,
                description: doc.description,
                uploaded_by: doc.uploaded_by_name,
                uploaded_at: doc.created_at
            }))
        });
    } catch (error) {
        console.error('Erreur récupération documents:', error);
        res.status(500).json({
            error: 'Erreur serveur',
            message: error.message
        });
    }
});

/**
 * GET /admin/api/documents/:id/download
 * Télécharge un document (Admin : accès global)
 */
router.get('/api/documents/:id/download', requireAdminAccess, async (req, res) => {
    try {
        const documentId = req.params.id;
        
        // Récupérer le document (Admin : accès global)
        const document = await getDocumentById(documentId);
        
        if (!document) {
            return res.status(404).json({
                error: 'Document non trouvé'
            });
        }
        
        // PATCH HARDENING : Vérifier l'existence du fichier avant lecture
        const { existsSync } = await import('fs');
        if (!existsSync(document.file_path)) {
            // Logger une erreur warning
            const { logError } = await import('../../../lib/logger.js');
            await logError({
                level: 'warning',
                route: req.path,
                method: req.method,
                user_id: adminId,
                error_message: `Fichier manquant pour document ${documentId}: ${document.file_path}`,
                ip_address: req.ip || req.connection.remoteAddress,
                user_agent: req.get('user-agent')
            }).catch(err => {
                console.error('Erreur logging warning:', err);
            });
            
            return res.status(404).json({
                error: 'Fichier non trouvé',
                message: 'Le fichier associé à ce document n\'existe plus sur le serveur'
            });
        }
        
        // Lire et servir le fichier
        const fileContent = await readFile(document.file_path);
        
        res.setHeader('Content-Type', document.mime_type);
        res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(document.original_filename)}"`);
        res.setHeader('Content-Length', document.file_size);
        
        res.send(fileContent);
    } catch (error) {
        console.error('Erreur téléchargement document:', error);
        res.status(500).json({
            error: 'Erreur serveur',
            message: error.message
        });
    }
});

/**
 * DELETE /admin/api/documents/:id
 * Supprime un document (Admin : accès global)
 */
router.delete('/api/documents/:id', requireAdminAccess, async (req, res) => {
    try {
        const adminId = req.user.id;
        const documentId = req.params.id;
        
        await deleteDocument(documentId, adminId, true);
        
        res.json({
            success: true,
            message: 'Document supprimé avec succès'
        });
    } catch (error) {
        console.error('Erreur suppression document:', error);
        res.status(500).json({
            error: 'Erreur serveur',
            message: error.message
        });
    }
});

/**
 * GET /admin/api/notifications
 * Récupère les notifications de l'admin
 */
router.get('/api/notifications', requireAdminAccess, async (req, res) => {
    try {
        const { getUserNotifications, getUnreadCount, checkAndPurgeIfNeeded } = await import('../../../lib/notifications.js');
        const userId = req.user.id;
        const unreadOnly = req.query.unread === 'true';
        
        // PATCH HARDENING : Purge légère 1 fois sur 200 requêtes
        await checkAndPurgeIfNeeded();
        
        const notifications = await getUserNotifications(userId, unreadOnly);
        const unreadCount = await getUnreadCount(userId);
        
        res.json({
            success: true,
            notifications: notifications.map(notif => ({
                id: notif.id,
                type: notif.type,
                title: notif.title,
                message: notif.message,
                read: notif.read,
                related_client_id: notif.related_client_id,
                related_contract_id: notif.related_contract_id,
                client_nom: notif.client_nom,
                client_prenom: notif.client_prenom,
                client_entreprise: notif.client_entreprise,
                contract_montant: notif.contract_montant,
                created_at: notif.created_at
            })),
            unread_count: unreadCount
        });
    } catch (error) {
        console.error('Erreur récupération notifications:', error);
        res.status(500).json({
            error: 'Erreur serveur',
            message: error.message
        });
    }
});

/**
 * GET /admin/api/notifications/unread-count
 * Récupère uniquement le nombre de notifications non lues (pour badge)
 */
router.get('/api/notifications/unread-count', requireAdminAccess, async (req, res) => {
    try {
        const { getUnreadCount } = await import('../../../lib/notifications.js');
        const userId = req.user.id;
        
        const count = await getUnreadCount(userId);
        
        res.json({
            success: true,
            unread_count: count
        });
    } catch (error) {
        console.error('Erreur récupération compteur:', error);
        res.status(500).json({
            error: 'Erreur serveur',
            message: error.message
        });
    }
});

/**
 * PUT /admin/api/notifications/:id/read
 * Marque une notification comme lue
 */
router.put('/api/notifications/:id/read', requireAdminAccess, async (req, res) => {
    try {
        const { markAsRead } = await import('../../../lib/notifications.js');
        const userId = req.user.id;
        const notificationId = req.params.id;
        
        await markAsRead(notificationId, userId);
        
        res.json({
            success: true,
            message: 'Notification marquée comme lue'
        });
    } catch (error) {
        console.error('Erreur marquage notification:', error);
        res.status(500).json({
            error: 'Erreur serveur',
            message: error.message
        });
    }
});

/**
 * PUT /admin/api/notifications/read-all
 * Marque toutes les notifications comme lues
 */
router.put('/api/notifications/read-all', requireAdminAccess, async (req, res) => {
    try {
        const { markAllAsRead } = await import('../../../lib/notifications.js');
        const userId = req.user.id;
        
        const result = await markAllAsRead(userId);
        
        res.json({
            success: true,
            message: `${result.count} notification(s) marquée(s) comme lue(s)`,
            count: result.count
        });
    } catch (error) {
        console.error('Erreur marquage notifications:', error);
        res.status(500).json({
            error: 'Erreur serveur',
            message: error.message
        });
    }
});

/**
 * GET /admin/api/analytics/errors
 * Récupère les erreurs critiques récentes
 */
router.get('/api/analytics/errors', requireAdminAccess, async (req, res) => {
    try {
        const { getRecentErrors, getErrorCountsLast24h } = await import('../../../lib/logger.js');
        const limit = parseInt(req.query.limit) || 50;
        const level = req.query.level; // 'error', 'critical', 'warning'
        
        let errors;
        if (level) {
            const { getErrorsByLevel } = await import('../../../lib/logger.js');
            errors = await getErrorsByLevel(level, limit);
        } else {
            errors = await getRecentErrors(limit);
        }
        
        const counts = await getErrorCountsLast24h();
        
        res.json({
            success: true,
            errors: errors.map(err => ({
                id: err.id,
                level: err.level,
                route: err.route,
                method: err.method,
                error_message: err.error_message,
                user_name: err.user_name,
                user_role: err.user_role,
                created_at: err.created_at
            })),
            counts_last_24h: counts
        });
    } catch (error) {
        console.error('Erreur récupération erreurs:', error);
        res.status(500).json({
            error: 'Erreur serveur',
            message: error.message
        });
    }
});

/**
 * GET /admin/api/analytics/stats
 * Récupère les stats d'usage
 */
router.get('/api/analytics/stats', requireAdminAccess, async (req, res) => {
    try {
        const { getRouteStatsLast7Days, getRoleStatsLast7Days, getSlowestRoutes } = await import('../../../lib/stats.js');
        
        const routeStats = await getRouteStatsLast7Days();
        const roleStats = await getRoleStatsLast7Days();
        const slowestRoutes = await getSlowestRoutes(10);
        
        res.json({
            success: true,
            route_stats: routeStats.map(stat => ({
                route: stat.route,
                method: stat.method,
                total_requests: parseInt(stat.total_requests),
                avg_response_time_ms: parseFloat(stat.avg_response_time_ms).toFixed(2),
                unique_roles: parseInt(stat.unique_roles),
                error_count: parseInt(stat.error_count)
            })),
            role_stats: roleStats.map(stat => ({
                user_role: stat.user_role,
                total_requests: parseInt(stat.total_requests),
                avg_response_time_ms: parseFloat(stat.avg_response_time_ms).toFixed(2),
                unique_routes: parseInt(stat.unique_routes),
                error_count: parseInt(stat.error_count)
            })),
            slowest_routes: slowestRoutes.map(stat => ({
                route: stat.route,
                method: stat.method,
                avg_response_time_ms: parseFloat(stat.avg_response_time_ms).toFixed(2),
                max_response_time_ms: parseInt(stat.max_response_time_ms),
                request_count: parseInt(stat.request_count)
            }))
        });
    } catch (error) {
        console.error('Erreur récupération stats:', error);
        res.status(500).json({
            error: 'Erreur serveur',
            message: error.message
        });
    }
});

/**
 * GET /admin/api/analytics/usage
 * Récupère les stats d'usage pour une période
 */
router.get('/api/analytics/usage', requireAdminAccess, async (req, res) => {
    try {
        const { getUsageStats } = await import('../../../lib/stats.js');
        const startDate = req.query.start_date || new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        const endDate = req.query.end_date || null;
        
        const stats = await getUsageStats(startDate, endDate);
        
        res.json({
            success: true,
            period: {
                start_date: startDate,
                end_date: endDate || 'today'
            },
            stats: stats.map(stat => ({
                date: stat.date,
                route: stat.route,
                method: stat.method,
                user_role: stat.user_role,
                status_code: stat.status_code,
                request_count: parseInt(stat.request_count),
                avg_response_time_ms: parseFloat(stat.avg_response_time_ms).toFixed(2),
                min_response_time_ms: parseInt(stat.min_response_time_ms),
                max_response_time_ms: parseInt(stat.max_response_time_ms)
            }))
        });
    } catch (error) {
        console.error('Erreur récupération usage:', error);
        res.status(500).json({
            error: 'Erreur serveur',
            message: error.message
        });
    }
});

export default router;

