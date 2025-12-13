/**
 * HELPERS BASE DE DONNÉES - MetaLink v2
 * 
 * Fonctions utilitaires pour les requêtes DB
 */

import pg from 'pg';
import { SYSTEM_USER_FORMULAIRE_ID, CLIENT_STATUS, CLIENT_EVENT_TYPES, APPOINTMENT_STATUS } from './constants.js';
import { notifyAllAdmins, createNotification, NOTIFICATION_TYPES } from './notifications.js';

const { Pool } = pg;

// Pool de connexions (à configurer depuis .env)
let pool = null;

/**
 * Initialise le pool de connexions
 */
export async function initDB() {
    if (pool) return pool;
    
    const { getDBConfig } = await import('./config.js');
    const dbConfig = getDBConfig();
    
    // Si DATABASE_URL est fournie, l'utiliser directement
    if (dbConfig.connectionString) {
        pool = new Pool({
            connectionString: dbConfig.connectionString,
            max: 20,
            idleTimeoutMillis: 30000,
            connectionTimeoutMillis: 2000,
        });
    } else {
        pool = new Pool({
            host: dbConfig.host,
            port: dbConfig.port,
            database: dbConfig.database,
            user: dbConfig.user,
            password: dbConfig.password,
            max: 20,
            idleTimeoutMillis: 30000,
            connectionTimeoutMillis: 2000,
        });
    }
    
    return pool;
}

/**
 * Obtient le pool de connexions
 */
export function getDB() {
    if (!pool) {
        initDB();
    }
    return pool;
}

/**
 * Récupère tous les clients avec origine
 */
export async function getAllClients() {
    const db = getDB();
    const query = `
        SELECT 
            c.id,
            c.nom,
            c.prenom,
            c.entreprise,
            c.statut,
            c.date_creation,
            c.commercial_id,
            CASE 
                WHEN c.commercial_id = $1 THEN 'Formulaire'
                ELSE COALESCE(u.username, 'Commercial')
            END as origine
        FROM clients c
        LEFT JOIN users u ON c.commercial_id = u.id
        ORDER BY c.date_creation DESC
    `;
    
    const result = await db.query(query, [SYSTEM_USER_FORMULAIRE_ID]);
    return result.rows;
}

/**
 * Récupère les contrats en attente (envoyés mais non signés/annulés)
 */
export async function getPendingContracts() {
    const db = getDB();
    const query = `
        SELECT 
            ct.id,
            ct.montant_total,
            ct.date_envoi,
            ct.statut_contrat,
            c.nom as client_nom,
            c.prenom as client_prenom,
            c.entreprise as client_entreprise,
            u.username as commercial_username,
            u.email as commercial_email
        FROM contracts ct
        INNER JOIN clients c ON ct.client_id = c.id
        INNER JOIN users u ON ct.commercial_id = u.id
        WHERE ct.statut_contrat = 'envoye'
        ORDER BY ct.date_envoi DESC
    `;
    
    const result = await db.query(query);
    return result.rows;
}

/**
 * Récupère toutes les commissions avec statut
 * Convertit les statuts DB (en_attente/paye) en statuts UI (unpaid/scheduled/paid)
 */
export async function getAllCommissions() {
    const db = getDB();
    const query = `
        SELECT 
            com.id,
            com.montant_commission,
            com.statut_paiement,
            com.date_creation,
            com.date_paiement,
            u.username as commercial_username,
            u.email as commercial_email,
            c.nom as client_nom,
            c.entreprise as client_entreprise,
            ct.montant_total as contrat_montant
        FROM commissions com
        INNER JOIN users u ON com.commercial_id = u.id
        INNER JOIN contracts ct ON com.contrat_id = ct.id
        INNER JOIN clients c ON ct.client_id = c.id
        ORDER BY com.date_creation DESC
    `;
    
    const result = await db.query(query);
    
    // Convertir les statuts DB vers UI
    return result.rows.map(row => ({
        ...row,
        statut_paiement: row.statut_paiement === 'paye' ? 'paid' : 
                        (row.date_paiement ? 'scheduled' : 'unpaid')
    }));
}

/**
 * Valide un contrat (passe à 'signe' et crée la commission)
 * PROTECTION : Vérification des permissions doit être faite AVANT l'appel
 * Cette fonction assume que l'utilisateur a les permissions (admin uniquement)
 */
export async function validateContract(contractId, adminId) {
    const db = getDB();
    const client = await db.connect();
    
    try {
        await client.query('BEGIN');
        
        // Récupérer le contrat avec le commercial
        const contractResult = await client.query(`
            SELECT ct.*, cp.taux_commission
            FROM contracts ct
            INNER JOIN users u ON ct.commercial_id = u.id
            LEFT JOIN commercial_profiles cp ON u.id = cp.user_id
            WHERE ct.id = $1
        `, [contractId]);
        
        if (contractResult.rows.length === 0) {
            throw new Error('Contrat non trouvé');
        }
        
        const contract = contractResult.rows[0];
        
        // Double vérification : s'assurer que c'est bien un admin qui appelle
        // (défense en profondeur)
        const adminCheck = await client.query(`
            SELECT role FROM users WHERE id = $1 AND role = 'ADMIN'
        `, [adminId]);
        
        if (adminCheck.rows.length === 0) {
            throw new Error('Seul un administrateur peut valider un contrat');
        }
        
        // Mettre à jour le statut du contrat
        await client.query(`
            UPDATE contracts 
            SET statut_contrat = 'signe', 
                date_signature = CURRENT_DATE,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = $1
        `, [contractId]);
        
        // Calculer la commission
        const tauxCommission = parseFloat(contract.taux_commission || 0);
        const montantCommission = (parseFloat(contract.montant_total) * tauxCommission) / 100;
        
        // RÈGLE MÉTIER BLOQUANTE : Vérifier que le montant est > 0
        if (parseFloat(contract.montant_total) <= 0) {
            throw new Error('Un contrat avec un montant de 0 ne peut pas être validé');
        }
        
        // Récupérer le client pour mettre à jour son statut
        const clientResult = await client.query(`
            SELECT id, statut FROM clients WHERE id = $1
        `, [contract.client_id]);
        
        if (clientResult.rows.length === 0) {
            throw new Error('Client non trouvé');
        }
        
        const clientData = clientResult.rows[0];
        
        // Vérifier si une commission existe déjà
        const existingCommission = await client.query(`
            SELECT id FROM commissions WHERE contrat_id = $1
        `, [contractId]);
        
        if (existingCommission.rows.length === 0) {
            // Créer la commission (utiliser 'en_attente' pour correspondre au schéma)
            await client.query(`
                INSERT INTO commissions (
                    commercial_id, 
                    contrat_id, 
                    montant_commission, 
                    statut_paiement,
                    date_creation
                ) VALUES ($1, $2, $3, 'en_attente', CURRENT_DATE)
            `, [contract.commercial_id, contractId, montantCommission]);
        }
        
        // Mettre à jour le statut client à 'signe'
        if (clientData.statut !== CLIENT_STATUS.SIGNE) {
            await client.query(`
                UPDATE clients 
                SET statut = $1, updated_at = CURRENT_TIMESTAMP
                WHERE id = $2
            `, [CLIENT_STATUS.SIGNE, contract.client_id]);
            
            await createClientEvent(contract.client_id, adminId, CLIENT_EVENT_TYPES.STATUS_CHANGED, {
                old_status: clientData.statut,
                new_status: CLIENT_STATUS.SIGNE,
                reason: 'Contrat validé'
            });
        }
        
        // Créer l'event 'contract_validated'
        await createClientEvent(contract.client_id, adminId, CLIENT_EVENT_TYPES.CONTRACT_VALIDATED, {
            contract_id: contractId,
            montant_total: contract.montant_total,
            commission_amount: montantCommission
        });
        
        // Notifier le commercial que son contrat est validé
        const clientInfo = await client.query(`
            SELECT nom, prenom, entreprise FROM clients WHERE id = $1
        `, [contract.client_id]);
        const clientName = clientInfo.rows[0] 
            ? `${clientInfo.rows[0].prenom || ''} ${clientInfo.rows[0].nom || ''}`.trim() || clientInfo.rows[0].entreprise || 'Client'
            : 'Client';
        
        await createNotification({
            user_id: contract.commercial_id,
            type: NOTIFICATION_TYPES.CONTRACT_VALIDATED,
            title: 'Contrat validé',
            message: `Votre contrat de ${contract.montant_total}€ pour ${clientName} a été validé. Commission : ${montantCommission.toFixed(2)}€`,
            related_client_id: contract.client_id,
            related_contract_id: contractId
        });
        
        await client.query('COMMIT');
        
        return {
            success: true,
            contractId,
            commissionAmount: montantCommission
        };
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
}

/**
 * Refuse un contrat (passe à 'annule' avec motif)
 * PROTECTION : Vérification des permissions doit être faite AVANT l'appel
 * Cette fonction assume que l'utilisateur a les permissions (admin uniquement)
 * Crée automatiquement un event 'contract_rejected'
 */
export async function rejectContract(contractId, motif, adminId) {
    const db = getDB();
    const client = await db.connect();
    
    try {
        await client.query('BEGIN');
        
        // Vérification : s'assurer que c'est bien un admin qui appelle
        const adminCheck = await client.query(`
            SELECT role FROM users WHERE id = $1 AND role = 'ADMIN'
        `, [adminId]);
        
        if (adminCheck.rows.length === 0) {
            throw new Error('Seul un administrateur peut refuser un contrat');
        }
        
        // Récupérer le contrat avec le client
        const contractResult = await client.query(`
            SELECT ct.*, c.id as client_id, ct.commercial_id
            FROM contracts ct
            INNER JOIN clients c ON ct.client_id = c.id
            WHERE ct.id = $1
        `, [contractId]);
        
        if (contractResult.rows.length === 0) {
            throw new Error('Contrat non trouvé');
        }
        
        const contract = contractResult.rows[0];
        
        // Mettre à jour le statut du contrat
        await client.query(`
            UPDATE contracts 
            SET statut_contrat = 'annule',
                updated_at = CURRENT_TIMESTAMP
            WHERE id = $1
        `, [contractId]);
        
        // Créer l'event 'contract_rejected'
        await createClientEvent(contract.client_id, adminId, CLIENT_EVENT_TYPES.CONTRACT_REJECTED, {
            contract_id: contractId,
            motif: motif,
            montant_total: contract.montant_total
        });
        
        // Notifier le commercial que son contrat est refusé (avec motif)
        const clientInfo = await client.query(`
            SELECT nom, prenom, entreprise FROM clients WHERE id = $1
        `, [contract.client_id]);
        const clientName = clientInfo.rows[0] 
            ? `${clientInfo.rows[0].prenom || ''} ${clientInfo.rows[0].nom || ''}`.trim() || clientInfo.rows[0].entreprise || 'Client'
            : 'Client';
        
        await createNotification({
            user_id: contract.commercial_id,
            type: NOTIFICATION_TYPES.CONTRACT_REJECTED,
            title: 'Contrat refusé',
            message: `Votre contrat de ${contract.montant_total}€ pour ${clientName} a été refusé. Motif : ${motif}`,
            related_client_id: contract.client_id,
            related_contract_id: contractId
        });
        
        await client.query('COMMIT');
        
        return {
            success: true,
            contractId,
            motif
        };
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
}

// ============================================
// FONCTIONS PRO (filtrées par commercial_id)
// ============================================

/**
 * Récupère les KPIs pour un commercial
 */
export async function getProKPIs(commercialId) {
    const db = getDB();
    
    // Nombre de leads (clients)
    const leadsResult = await db.query(`
        SELECT COUNT(*) as count FROM clients WHERE commercial_id = $1
    `, [commercialId]);
    const leads = parseInt(leadsResult.rows[0].count);
    
    // RDV à venir (date_heure >= maintenant)
    const rdvResult = await db.query(`
        SELECT COUNT(*) as count 
        FROM appointments 
        WHERE commercial_id = $1 
        AND date_heure >= CURRENT_TIMESTAMP
    `, [commercialId]);
    const upcomingAppointments = parseInt(rdvResult.rows[0].count);
    
    // Contrats validés (statut = 'signe')
    const contractsResult = await db.query(`
        SELECT COUNT(*) as count 
        FROM contracts 
        WHERE commercial_id = $1 
        AND statut_contrat = 'signe'
    `, [commercialId]);
    const validatedContracts = parseInt(contractsResult.rows[0].count);
    
    // Commission estimée (somme des commissions unpaid + scheduled)
    const commissionResult = await db.query(`
        SELECT COALESCE(SUM(montant_commission), 0) as total
        FROM commissions
        WHERE commercial_id = $1
        AND statut_paiement IN ('en_attente')
    `, [commercialId]);
    const estimatedCommission = parseFloat(commissionResult.rows[0].total || 0);
    
    return {
        leads,
        upcomingAppointments,
        validatedContracts,
        estimatedCommission
    };
}

/**
 * Récupère les clients d'un commercial
 */
export async function getProClients(commercialId) {
    const db = getDB();
    const query = `
        SELECT 
            id,
            nom,
            prenom,
            email,
            telephone,
            entreprise,
            type_activite,
            type_projet,
            statut,
            date_creation
        FROM clients
        WHERE commercial_id = $1
        ORDER BY date_creation DESC
    `;
    
    const result = await db.query(query, [commercialId]);
    return result.rows;
}

/**
 * Crée un lead depuis le formulaire public
 * Crée automatiquement un event 'lead_created'
 */
export async function createLeadClient(clientData) {
    const db = getDB();
    const client = await db.connect();
    
    try {
        await client.query('BEGIN');
        
        const query = `
            INSERT INTO clients (
                commercial_id,
                nom,
                prenom,
                email,
                telephone,
                entreprise,
                type_activite,
                type_projet,
                statut,
                source,
                notes_internes,
                date_creation
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, CURRENT_DATE)
            RETURNING *
        `;
        
        const result = await client.query(query, [
            SYSTEM_USER_FORMULAIRE_ID,
            clientData.nom || null,
            clientData.prenom || null,
            clientData.email || null,
            clientData.telephone || null,
            clientData.entreprise || null,
            clientData.type_activite || null,
            clientData.type_projet || null,
            CLIENT_STATUS.LEAD, // Statut 'lead'
            'form', // Source 'form'
            clientData.notes_internes || null
        ]);
        
        const newClient = result.rows[0];
        
        // Créer l'event 'lead_created'
        await createClientEvent(newClient.id, SYSTEM_USER_FORMULAIRE_ID, CLIENT_EVENT_TYPES.LEAD_CREATED, {
            source: 'form',
            email: newClient.email
        });
        
        // Notifier tous les admins d'un nouveau lead formulaire
        const clientName = `${newClient.prenom || ''} ${newClient.nom || ''}`.trim() || newClient.entreprise || 'Nouveau client';
        await notifyAllAdmins({
            type: NOTIFICATION_TYPES.NEW_LEAD,
            title: 'Nouveau lead formulaire',
            message: `Un nouveau lead a été créé via le formulaire : ${clientName}`,
            related_client_id: newClient.id
        });
        
        await client.query('COMMIT');
        return newClient;
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
}

/**
 * Crée un nouveau client pour un commercial
 * PROTECTION : Vérification des permissions doit être faite AVANT l'appel
 * Source par défaut : 'commercial' (créé par un commercial)
 * Crée automatiquement un event 'lead_created'
 */
export async function createProClient(commercialId, clientData) {
    const db = getDB();
    const client = await db.connect();
    
    try {
        await client.query('BEGIN');
        
        const query = `
            INSERT INTO clients (
                commercial_id,
                nom,
                prenom,
                email,
                telephone,
                entreprise,
                type_activite,
                type_projet,
                statut,
                source,
                date_creation
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, CURRENT_DATE)
            RETURNING *
        `;
        
        const result = await client.query(query, [
            commercialId,
            clientData.nom || null,
            clientData.prenom || null,
            clientData.email || null,
            clientData.telephone || null,
            clientData.entreprise || null,
            clientData.type_activite || null,
            clientData.type_projet || null,
            CLIENT_STATUS.LEAD, // Statut 'lead' par défaut
            clientData.source || 'commercial' // Source par défaut : 'commercial'
        ]);
        
        const newClient = result.rows[0];
        
        // Créer l'event 'lead_created'
        await createClientEvent(newClient.id, commercialId, CLIENT_EVENT_TYPES.LEAD_CREATED, {
            source: newClient.source,
            created_by: 'commercial'
        });
        
        await client.query('COMMIT');
        return newClient;
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
}

/**
 * Récupère les RDV d'un commercial
 */
export async function getProAppointments(commercialId) {
    const db = getDB();
    const query = `
        SELECT 
            a.id,
            a.type,
            a.date_heure,
            a.commentaire,
            c.nom as client_nom,
            c.prenom as client_prenom,
            c.entreprise as client_entreprise
        FROM appointments a
        INNER JOIN clients c ON a.client_id = c.id
        WHERE a.commercial_id = $1
        ORDER BY a.date_heure ASC
    `;
    
    const result = await db.query(query, [commercialId]);
    return result.rows;
}

/**
 * Crée un RDV pour un commercial
 * Crée automatiquement un event 'rdv_added' et met à jour le statut client à 'rdv'
 */
export async function createProAppointment(commercialId, appointmentData) {
    const db = getDB();
    const client = await db.connect();
    
    try {
        await client.query('BEGIN');
        
        // Vérifier que le client appartient au commercial
        const clientCheck = await client.query(`
            SELECT id, statut FROM clients 
            WHERE id = $1 AND commercial_id = $2
        `, [appointmentData.client_id, commercialId]);
        
        if (clientCheck.rows.length === 0) {
            throw new Error('Client non trouvé ou non autorisé');
        }
        
        const clientData = clientCheck.rows[0];
        
        const query = `
            INSERT INTO appointments (
                client_id,
                commercial_id,
                type,
                date_heure,
                statut,
                commentaire
            ) VALUES ($1, $2, $3, $4, $5, $6)
            RETURNING *
        `;
        
        const result = await client.query(query, [
            appointmentData.client_id,
            commercialId,
            appointmentData.type || 'Appel',
            appointmentData.date_heure,
            APPOINTMENT_STATUS.PLANNED, // Statut par défaut 'planned'
            appointmentData.commentaire || null
        ]);
        
        const newAppointment = result.rows[0];
        
        // Créer l'event 'rdv_added'
        await createClientEvent(appointmentData.client_id, commercialId, CLIENT_EVENT_TYPES.RDV_ADDED, {
            appointment_id: newAppointment.id,
            type: newAppointment.type,
            date_heure: newAppointment.date_heure
        });
        
        // Mettre à jour le statut client à 'rdv' si c'est encore 'lead'
        if (clientData.statut === CLIENT_STATUS.LEAD) {
            await client.query(`
                UPDATE clients 
                SET statut = $1, updated_at = CURRENT_TIMESTAMP
                WHERE id = $2
            `, [CLIENT_STATUS.RDV, appointmentData.client_id]);
            
            await createClientEvent(appointmentData.client_id, commercialId, CLIENT_EVENT_TYPES.STATUS_CHANGED, {
                old_status: CLIENT_STATUS.LEAD,
                new_status: CLIENT_STATUS.RDV,
                reason: 'Premier RDV planifié'
            });
        }
        
        await client.query('COMMIT');
        return newAppointment;
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
}

/**
 * Récupère les contrats d'un commercial
 */
export async function getProContracts(commercialId) {
    const db = getDB();
    const query = `
        SELECT 
            ct.id,
            ct.montant_total,
            ct.statut_contrat,
            ct.date_envoi,
            ct.date_signature,
            c.nom as client_nom,
            c.prenom as client_prenom,
            c.entreprise as client_entreprise
        FROM contracts ct
        INNER JOIN clients c ON ct.client_id = c.id
        WHERE ct.commercial_id = $1
        ORDER BY ct.created_at DESC
    `;
    
    const result = await db.query(query, [commercialId]);
    return result.rows;
}

/**
 * Crée un contrat pour un commercial (statut = 'envoye' = pending)
 * RÈGLE MÉTIER : Un contrat ne peut être créé que si le client a au moins 1 RDV avec statut = 'done'
 * Crée automatiquement un event 'contract_created' et met à jour le statut client à 'proposition'
 */
export async function createProContract(commercialId, contractData) {
    const db = getDB();
    const client = await db.connect();
    
    try {
        await client.query('BEGIN');
        
        // Vérifier que le client appartient au commercial
        const clientCheck = await client.query(`
            SELECT id, statut FROM clients 
            WHERE id = $1 AND commercial_id = $2
        `, [contractData.client_id, commercialId]);
        
        if (clientCheck.rows.length === 0) {
            throw new Error('Client non trouvé ou non autorisé');
        }
        
        const clientData = clientCheck.rows[0];
        
        // RÈGLE MÉTIER BLOQUANTE : Vérifier qu'il y a au moins un RDV validé
        const hasValidatedRdv = await hasValidatedAppointment(contractData.client_id);
        if (!hasValidatedRdv) {
            throw new Error('Un contrat ne peut être créé que si le client a au moins un RDV validé (statut = done)');
        }
        
        // RÈGLE MÉTIER BLOQUANTE : Vérifier que le montant est > 0
        if (!contractData.montant_total || parseFloat(contractData.montant_total) <= 0) {
            throw new Error('Le montant du contrat doit être supérieur à 0');
        }
        
        const query = `
            INSERT INTO contracts (
                client_id,
                commercial_id,
                montant_total,
                statut_contrat,
                date_envoi,
                mode_paiement,
                lien_document
            ) VALUES ($1, $2, $3, 'envoye', CURRENT_DATE, $4, $5)
            RETURNING *
        `;
        
        const result = await client.query(query, [
            contractData.client_id,
            commercialId,
            contractData.montant_total,
            contractData.mode_paiement || null,
            contractData.lien_document || null
        ]);
        
        const newContract = result.rows[0];
        
        // Créer l'event 'contract_created'
        await createClientEvent(contractData.client_id, commercialId, CLIENT_EVENT_TYPES.CONTRACT_CREATED, {
            contract_id: newContract.id,
            montant_total: newContract.montant_total
        });
        
        // Mettre à jour le statut client à 'proposition'
        if (clientData.statut !== CLIENT_STATUS.PROPOSITION) {
            await client.query(`
                UPDATE clients 
                SET statut = $1, updated_at = CURRENT_TIMESTAMP
                WHERE id = $2
            `, [CLIENT_STATUS.PROPOSITION, contractData.client_id]);
            
            await createClientEvent(contractData.client_id, commercialId, CLIENT_EVENT_TYPES.STATUS_CHANGED, {
                old_status: clientData.statut,
                new_status: CLIENT_STATUS.PROPOSITION,
                reason: 'Contrat créé'
            });
        }
        
        // Notifier tous les admins d'un nouveau contrat en attente
        const clientInfo = await client.query(`
            SELECT nom, prenom, entreprise FROM clients WHERE id = $1
        `, [contractData.client_id]);
        const clientName = clientInfo.rows[0] 
            ? `${clientInfo.rows[0].prenom || ''} ${clientInfo.rows[0].nom || ''}`.trim() || clientInfo.rows[0].entreprise || 'Client'
            : 'Client';
        
        await notifyAllAdmins({
            type: NOTIFICATION_TYPES.NEW_CONTRACT_PENDING,
            title: 'Nouveau contrat en attente',
            message: `Un nouveau contrat de ${newContract.montant_total}€ a été créé pour ${clientName}`,
            related_client_id: contractData.client_id,
            related_contract_id: newContract.id
        });
        
        await client.query('COMMIT');
        return newContract;
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
}

// ============================================
// FONCTIONS WORKFLOW MÉTIER (ÉTAPE 8)
// ============================================

/**
 * Crée un événement client (timeline)
 */
export async function createClientEvent(clientId, userId, type, payload = {}) {
    const db = getDB();
    const query = `
        INSERT INTO client_events (client_id, user_id, type, payload)
        VALUES ($1, $2, $3, $4)
        RETURNING *
    `;
    const result = await db.query(query, [clientId, userId, type, JSON.stringify(payload)]);
    return result.rows[0];
}

/**
 * Récupère la timeline d'un client
 */
export async function getClientTimeline(clientId, commercialId = null) {
    const db = getDB();
    let query = `
        SELECT 
            ce.id,
            ce.type,
            ce.payload,
            ce.created_at,
            u.username as user_name,
            u.role as user_role
        FROM client_events ce
        INNER JOIN users u ON ce.user_id = u.id
        WHERE ce.client_id = $1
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
    
    query += ` ORDER BY ce.created_at DESC`;
    
    const result = await db.query(query, params);
    return result.rows;
}

/**
 * Récupère la timeline de tous les clients (Admin uniquement)
 */
export async function getAllClientsTimeline() {
    const db = getDB();
    const query = `
        SELECT 
            ce.id,
            ce.client_id,
            ce.type,
            ce.payload,
            ce.created_at,
            u.username as user_name,
            u.role as user_role,
            c.nom as client_nom,
            c.prenom as client_prenom
        FROM client_events ce
        INNER JOIN users u ON ce.user_id = u.id
        INNER JOIN clients c ON ce.client_id = c.id
        ORDER BY ce.created_at DESC
        LIMIT 100
    `;
    const result = await db.query(query);
    return result.rows;
}

/**
 * Vérifie si un client a au moins un RDV avec statut 'done'
 * RÈGLE MÉTIER : Un contrat ne peut être créé que si le client a au moins 1 RDV validé
 */
export async function hasValidatedAppointment(clientId) {
    const db = getDB();
    const query = `
        SELECT COUNT(*) as count
        FROM appointments
        WHERE client_id = $1 AND statut = $2
    `;
    const result = await db.query(query, [clientId, APPOINTMENT_STATUS.DONE]);
    return parseInt(result.rows[0].count) > 0;
}

/**
 * Met à jour le statut d'un client et crée un event
 */
export async function updateClientStatus(clientId, newStatus, userId, reason = null) {
    const db = getDB();
    const client = await db.connect();
    
    try {
        await client.query('BEGIN');
        
        // Récupérer l'ancien statut
        const oldStatusResult = await client.query(`
            SELECT statut FROM clients WHERE id = $1
        `, [clientId]);
        
        if (oldStatusResult.rows.length === 0) {
            throw new Error('Client non trouvé');
        }
        
        const oldStatus = oldStatusResult.rows[0].statut;
        
        // Mettre à jour le statut
        await client.query(`
            UPDATE clients 
            SET statut = $1, updated_at = CURRENT_TIMESTAMP
            WHERE id = $2
        `, [newStatus, clientId]);
        
        // Créer un event
        await createClientEvent(clientId, userId, CLIENT_EVENT_TYPES.STATUS_CHANGED, {
            old_status: oldStatus,
            new_status: newStatus,
            reason: reason
        });
        
        await client.query('COMMIT');
        
        return { success: true, oldStatus, newStatus };
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
}

/**
 * Récupère les statistiques de performance commerciale
 */
export async function getCommercialPerformance(commercialId = null) {
    const db = getDB();
    
    let whereClause = '';
    const params = [];
    
    if (commercialId) {
        whereClause = 'WHERE c.commercial_id = $1';
        params.push(commercialId);
    }
    
    // Taux de conversion lead → rdv
    const leadToRdvQuery = `
        SELECT 
            COUNT(DISTINCT CASE WHEN c.statut IN ('rdv', 'proposition', 'signe', 'perdu') THEN c.id END) as converted,
            COUNT(DISTINCT CASE WHEN c.statut = 'lead' THEN c.id END) as leads
        FROM clients c
        ${whereClause}
    `;
    const leadToRdvResult = await db.query(leadToRdvQuery, params);
    const leadToRdv = leadToRdvResult.rows[0];
    const leadToRdvRate = leadToRdv.leads > 0 
        ? (leadToRdv.converted / leadToRdv.leads * 100).toFixed(2) 
        : 0;
    
    // Taux de conversion rdv → contrat
    const rdvToContractQuery = `
        SELECT 
            COUNT(DISTINCT CASE WHEN ct.id IS NOT NULL THEN c.id END) as with_contract,
            COUNT(DISTINCT CASE WHEN c.statut IN ('rdv', 'proposition', 'signe', 'perdu') THEN c.id END) as with_rdv
        FROM clients c
        LEFT JOIN contracts ct ON c.id = ct.client_id
        ${whereClause}
    `;
    const rdvToContractResult = await db.query(rdvToContractQuery, params);
    const rdvToContract = rdvToContractResult.rows[0];
    const rdvToContractRate = rdvToContract.with_rdv > 0 
        ? (rdvToContract.with_contract / rdvToContract.with_rdv * 100).toFixed(2) 
        : 0;
    
    // Délai moyen lead → signature
    const avgDelayQuery = `
        SELECT 
            AVG(EXTRACT(EPOCH FROM (ct.date_signature::timestamp - c.created_at::timestamp)) / 86400) as avg_days
        FROM clients c
        INNER JOIN contracts ct ON c.id = ct.client_id
        WHERE c.statut = 'signe' AND ct.statut_contrat = 'signe'
        ${whereClause}
    `;
    const avgDelayResult = await db.query(avgDelayQuery, params);
    const avgDelayDays = avgDelayResult.rows[0].avg_days 
        ? parseFloat(avgDelayResult.rows[0].avg_days).toFixed(1) 
        : 0;
    
    // CA par commercial
    const caQuery = `
        SELECT 
            u.id as commercial_id,
            u.username as commercial_name,
            COALESCE(SUM(ct.montant_total), 0) as total_ca
        FROM users u
        LEFT JOIN contracts ct ON u.id = ct.commercial_id AND ct.statut_contrat = 'signe'
        WHERE u.role = 'COMMERCIAL'
        ${commercialId ? 'AND u.id = $1' : ''}
        GROUP BY u.id, u.username
        ORDER BY total_ca DESC
    `;
    const caResult = await db.query(caQuery, commercialId ? params : []);
    
    return {
        conversionRates: {
            leadToRdv: parseFloat(leadToRdvRate),
            rdvToContract: parseFloat(rdvToContractRate)
        },
        avgDelayDays: parseFloat(avgDelayDays),
        caByCommercial: caResult.rows
    };
}

