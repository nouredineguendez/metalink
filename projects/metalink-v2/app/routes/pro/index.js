/**
 * ROUTES PRO - MetaLink v2
 * 
 * Routes pour l'espace commercial
 * Toutes les routes sont protégées par requireProAccess
 */

import express from 'express';
import { requireProAccess } from '../../middleware/auth.js';
import { canValidateContract, canModifyCommission, canCreateClientFor } from '../../../lib/permissions.js';
import { CLIENT_STATUS, CLIENT_EVENT_TYPES, APPOINTMENT_STATUS } from '../../../lib/constants.js';
import { upload, createDocument, getClientDocuments, getContractDocuments, getDocumentById, deleteDocument } from '../../../lib/files.js';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { readFile } from 'fs/promises';

const router = express.Router();
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Toutes les routes /pro/* nécessitent une authentification commercial ou admin
router.use(requireProAccess);

/**
 * GET /pro/dashboard
 * Page HTML du dashboard pro
 */
router.get('/dashboard', (req, res) => {
    res.sendFile(join(__dirname, '../../../components/pro/dashboard.html'));
});

/**
 * GET /pro/api/dashboard
 * API pour récupérer les KPIs et données du dashboard
 */
router.get('/api/dashboard', async (req, res) => {
    try {
        const { getProKPIs } = await import('../../../lib/db.js');
        const commercialId = req.user.id;
        
        const kpis = await getProKPIs(commercialId);
    
    res.json({
            kpis,
        user: {
            id: req.user.id,
            email: req.user.email,
            role: req.user.role
        }
        });
    } catch (error) {
        console.error('Erreur dashboard pro:', error);
        res.status(500).json({
            error: 'Erreur serveur',
            message: error.message
        });
    }
});

/**
 * GET /pro/api/clients
 * Liste des clients du commercial
 */
router.get('/api/clients', async (req, res) => {
    try {
        const { getProClients } = await import('../../../lib/db.js');
        const commercialId = req.user.id;
        
        const clients = await getProClients(commercialId);
        
        res.json({ clients });
    } catch (error) {
        console.error('Erreur récupération clients:', error);
        res.status(500).json({
            error: 'Erreur serveur',
            message: error.message
        });
    }
});

/**
 * POST /pro/api/clients
 * Créer un nouveau client
 * PROTECTION : Le commercial ne peut créer que pour lui-même
 */
router.post('/api/clients', async (req, res) => {
    try {
        const { createProClient } = await import('../../../lib/db.js');
        const commercialId = req.user.id;
        
        // Vérification explicite : le commercial ne peut créer que pour lui-même
        if (!canCreateClientFor(req.user, commercialId)) {
            return res.status(403).json({
                error: 'Accès refusé',
                message: 'Vous ne pouvez créer des clients que pour vous-même'
            });
        }
        
        const client = await createProClient(commercialId, req.body);
        
        res.json({
            success: true,
            client
        });
    } catch (error) {
        console.error('Erreur création client:', error);
        res.status(500).json({
            error: 'Erreur serveur',
            message: error.message
        });
    }
});

/**
 * GET /pro/api/appointments
 * Liste des rendez-vous du commercial
 */
router.get('/api/appointments', async (req, res) => {
    try {
        const { getProAppointments } = await import('../../../lib/db.js');
        const commercialId = req.user.id;
        
        const appointments = await getProAppointments(commercialId);
        
        res.json({ appointments });
    } catch (error) {
        console.error('Erreur récupération RDV:', error);
        res.status(500).json({
            error: 'Erreur serveur',
            message: error.message
        });
    }
});

/**
 * POST /pro/api/appointments
 * Créer un nouveau RDV
 */
router.post('/api/appointments', async (req, res) => {
    try {
        const { createProAppointment } = await import('../../../lib/db.js');
        const commercialId = req.user.id;
        
        const appointment = await createProAppointment(commercialId, req.body);
        
        res.json({
            success: true,
            appointment
        });
    } catch (error) {
        console.error('Erreur création RDV:', error);
        res.status(500).json({
            error: 'Erreur serveur',
            message: error.message
        });
    }
});

/**
 * GET /pro/api/contracts
 * Liste des contrats du commercial
 */
router.get('/api/contracts', async (req, res) => {
    try {
        const { getProContracts } = await import('../../../lib/db.js');
        const commercialId = req.user.id;
        
        const contracts = await getProContracts(commercialId);
        
        res.json({ contracts });
    } catch (error) {
        console.error('Erreur récupération contrats:', error);
        res.status(500).json({
            error: 'Erreur serveur',
            message: error.message
        });
    }
});

/**
 * POST /pro/api/contracts
 * Déclarer un nouveau contrat (statut = envoye = pending)
 * PROTECTION : Le commercial ne peut créer que pour lui-même
 */
router.post('/api/contracts', async (req, res) => {
    try {
        const { createProContract } = await import('../../../lib/db.js');
        const commercialId = req.user.id;
        
        // Vérification : le commercial ne peut créer que pour lui-même
        if (!canCreateClientFor(req.user, commercialId)) {
            return res.status(403).json({
                error: 'Accès refusé',
                message: 'Vous ne pouvez créer des contrats que pour vos propres clients'
            });
        }
        
        const contract = await createProContract(commercialId, req.body);
        
        res.json({
            success: true,
            contract
        });
    } catch (error) {
        console.error('Erreur création contrat:', error);
        res.status(500).json({
            error: 'Erreur serveur',
            message: error.message
        });
    }
});

/**
 * POST /pro/api/contracts/:id/validate
 * INTERDIT : Les commerciaux ne peuvent jamais valider de contrats
 * Seul l'admin peut valider (via /admin/contracts/:id/validate)
 */
router.post('/api/contracts/:id/validate', (req, res) => {
    return res.status(403).json({
        error: 'Accès refusé',
        message: 'Les commerciaux ne peuvent pas valider de contrats. Contactez un administrateur.',
        forbidden: true
    });
});

/**
 * PUT /pro/api/commissions/:id
 * INTERDIT : Les commerciaux ne peuvent jamais modifier de commissions
 * Les commissions sont en lecture seule pour les commerciaux
 */
router.put('/api/commissions/:id', (req, res) => {
    return res.status(403).json({
        error: 'Accès refusé',
        message: 'Les commerciaux ne peuvent pas modifier de commissions. Les commissions sont en lecture seule.',
        forbidden: true
    });
});

/**
 * PATCH /pro/api/commissions/:id
 * INTERDIT : Les commerciaux ne peuvent jamais modifier de commissions
 */
router.patch('/api/commissions/:id', (req, res) => {
    return res.status(403).json({
        error: 'Accès refusé',
        message: 'Les commerciaux ne peuvent pas modifier de commissions. Les commissions sont en lecture seule.',
        forbidden: true
    });
});

/**
 * GET /pro/api/clients/:id/timeline
 * Récupère la timeline d'un client (uniquement pour les clients du commercial)
 */
router.get('/api/clients/:id/timeline', async (req, res) => {
    try {
        const { getClientTimeline } = await import('../../../lib/db.js');
        const commercialId = req.user.id;
        const clientId = req.params.id;
        
        const timeline = await getClientTimeline(clientId, commercialId);
        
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
 * PUT /pro/api/appointments/:id/done
 * Marque un RDV comme terminé (statut = 'done')
 * Crée automatiquement un event 'rdv_done' et met à jour le statut client si nécessaire
 */
router.put('/api/appointments/:id/done', async (req, res) => {
    try {
        const { getDB, createClientEvent } = await import('../../../lib/db.js');
        const db = getDB();
        const commercialId = req.user.id;
        const appointmentId = req.params.id;
        
        // Vérifier que le RDV appartient au commercial
        const appointmentCheck = await db.query(`
            SELECT a.*, c.id as client_id, c.statut as client_statut
            FROM appointments a
            INNER JOIN clients c ON a.client_id = c.id
            WHERE a.id = $1 AND a.commercial_id = $2
        `, [appointmentId, commercialId]);
        
        if (appointmentCheck.rows.length === 0) {
            return res.status(404).json({
                error: 'RDV non trouvé',
                message: 'Ce rendez-vous n\'existe pas ou ne vous appartient pas'
            });
        }
        
        const appointment = appointmentCheck.rows[0];
        
        // Mettre à jour le statut du RDV
        await db.query(`
            UPDATE appointments 
            SET statut = $1, updated_at = CURRENT_TIMESTAMP
            WHERE id = $2
        `, [APPOINTMENT_STATUS.DONE, appointmentId]);
        
        // Créer l'event 'rdv_done'
        await createClientEvent(appointment.client_id, commercialId, CLIENT_EVENT_TYPES.RDV_DONE, {
            appointment_id: appointmentId,
            type: appointment.type,
            date_heure: appointment.date_heure
        });
        
        // Mettre à jour le statut client à 'rdv' si c'est encore 'lead'
        if (appointment.client_statut === CLIENT_STATUS.LEAD) {
            await db.query(`
                UPDATE clients 
                SET statut = $1, updated_at = CURRENT_TIMESTAMP
                WHERE id = $2
            `, [CLIENT_STATUS.RDV, appointment.client_id]);
            
            await createClientEvent(appointment.client_id, commercialId, CLIENT_EVENT_TYPES.STATUS_CHANGED, {
                old_status: CLIENT_STATUS.LEAD,
                new_status: CLIENT_STATUS.RDV,
                reason: 'Premier RDV terminé'
            });
        }
        
        res.json({
            success: true,
            message: 'RDV marqué comme terminé'
        });
    } catch (error) {
        console.error('Erreur mise à jour RDV:', error);
        res.status(500).json({
            error: 'Erreur serveur',
            message: error.message
        });
    }
});

/**
 * PUT /pro/api/clients/:id/status
 * Met à jour le statut d'un client (uniquement pour marquer comme 'perdu')
 */
router.put('/api/clients/:id/status', async (req, res) => {
    try {
        const { updateClientStatus } = await import('../../../lib/db.js');
        const commercialId = req.user.id;
        const clientId = req.params.id;
        const { newStatus, reason } = req.body;
        
        // Vérifier que le client appartient au commercial
        const { getDB } = await import('../../../lib/db.js');
        const db = getDB();
        const clientCheck = await db.query(`
            SELECT id FROM clients WHERE id = $1 AND commercial_id = $2
        `, [clientId, commercialId]);
        
        if (clientCheck.rows.length === 0) {
            return res.status(404).json({
                error: 'Client non trouvé',
                message: 'Ce client n\'existe pas ou ne vous appartient pas'
            });
        }
        
        // Seul le statut 'perdu' peut être modifié par le commercial
        if (newStatus !== CLIENT_STATUS.PERDU) {
            return res.status(403).json({
                error: 'Action non autorisée',
                message: 'Les commerciaux ne peuvent que marquer un client comme "perdu"'
            });
        }
        
        const result = await updateClientStatus(clientId, newStatus, commercialId, reason);
        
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
 * POST /pro/api/clients/:clientId/documents
 * Upload un document pour un client
 */
router.post('/api/clients/:clientId/documents', requireProAccess, upload.single('file'), async (req, res) => {
    try {
        const commercialId = req.user.id;
        const clientId = req.params.clientId;
        const { type, description } = req.body;
        
        // Vérifier que le client appartient au commercial
        const { getDB } = await import('../../../lib/db.js');
        const db = getDB();
        const clientCheck = await db.query(`
            SELECT id FROM clients WHERE id = $1 AND commercial_id = $2
        `, [clientId, commercialId]);
        
        if (clientCheck.rows.length === 0) {
            return res.status(404).json({
                error: 'Client non trouvé',
                message: 'Ce client n\'existe pas ou ne vous appartient pas'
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
            uploaded_by: commercialId,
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
 * POST /pro/api/contracts/:contractId/documents
 * Upload un document pour un contrat
 */
router.post('/api/contracts/:contractId/documents', requireProAccess, upload.single('file'), async (req, res) => {
    try {
        const commercialId = req.user.id;
        const contractId = req.params.contractId;
        const { type, description } = req.body;
        
        // Vérifier que le contrat appartient au commercial
        const { getDB } = await import('../../../lib/db.js');
        const db = getDB();
        const contractCheck = await db.query(`
            SELECT id, client_id FROM contracts WHERE id = $1 AND commercial_id = $2
        `, [contractId, commercialId]);
        
        if (contractCheck.rows.length === 0) {
            return res.status(404).json({
                error: 'Contrat non trouvé',
                message: 'Ce contrat n\'existe pas ou ne vous appartient pas'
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
            uploaded_by: commercialId,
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
 * GET /pro/api/clients/:clientId/documents
 * Récupère la liste des documents d'un client
 */
router.get('/api/clients/:clientId/documents', async (req, res) => {
    try {
        const commercialId = req.user.id;
        const clientId = req.params.clientId;
        
        const documents = await getClientDocuments(clientId, commercialId);
        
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
 * GET /pro/api/contracts/:contractId/documents
 * Récupère la liste des documents d'un contrat
 */
router.get('/api/contracts/:contractId/documents', async (req, res) => {
    try {
        const commercialId = req.user.id;
        const contractId = req.params.contractId;
        
        const documents = await getContractDocuments(contractId, commercialId);
        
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
 * GET /pro/api/documents/:id/download
 * Télécharge un document (accès serveur uniquement)
 */
router.get('/api/documents/:id/download', async (req, res) => {
    try {
        const commercialId = req.user.id;
        const documentId = req.params.id;
        
        // Récupérer le document
        const document = await getDocumentById(documentId);
        
        if (!document) {
            return res.status(404).json({
                error: 'Document non trouvé'
            });
        }
        
        // Vérifier les permissions (Pro : ses clients/contrats uniquement)
        const { getDB } = await import('../../../lib/db.js');
        const db = getDB();
        
        if (document.client_id) {
            const clientCheck = await db.query(`
                SELECT id FROM clients WHERE id = $1 AND commercial_id = $2
            `, [document.client_id, commercialId]);
            
            if (clientCheck.rows.length === 0) {
                return res.status(403).json({
                    error: 'Accès refusé',
                    message: 'Vous n\'avez pas accès à ce document'
                });
            }
        } else if (document.contract_id) {
            // PATCH HARDENING : Vérifier aussi l'ownership via contrat
            const contractCheck = await db.query(`
                SELECT id FROM contracts WHERE id = $1 AND commercial_id = $2
            `, [document.contract_id, commercialId]);
            
            if (contractCheck.rows.length === 0) {
                return res.status(403).json({
                    error: 'Accès refusé',
                    message: 'Vous n\'avez pas accès à ce document'
                });
            }
        } else {
            // Document sans client ni contrat : refuser l'accès
            return res.status(403).json({
                error: 'Accès refusé',
                message: 'Document non associé à un client ou contrat'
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
                user_id: commercialId,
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
 * DELETE /pro/api/documents/:id
 * Supprime un document
 */
router.delete('/api/documents/:id', async (req, res) => {
    try {
        const commercialId = req.user.id;
        const documentId = req.params.id;
        
        await deleteDocument(documentId, commercialId, false);
        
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
 * GET /pro/api/notifications
 * Récupère les notifications de l'utilisateur
 */
router.get('/api/notifications', async (req, res) => {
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
 * GET /pro/api/notifications/unread-count
 * Récupère uniquement le nombre de notifications non lues (pour badge)
 */
router.get('/api/notifications/unread-count', async (req, res) => {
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
 * PUT /pro/api/notifications/:id/read
 * Marque une notification comme lue
 */
router.put('/api/notifications/:id/read', async (req, res) => {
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
 * PUT /pro/api/notifications/read-all
 * Marque toutes les notifications comme lues
 */
router.put('/api/notifications/read-all', async (req, res) => {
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

export default router;

