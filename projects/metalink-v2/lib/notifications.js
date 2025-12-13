/**
 * NOTIFICATIONS - MetaLink v2
 * 
 * Module pour la gestion des notifications
 */

import { getDB } from './db.js';

// Types de notifications
export const NOTIFICATION_TYPES = {
    NEW_LEAD: 'new_lead',                    // Admin : nouveau lead formulaire
    NEW_CONTRACT_PENDING: 'new_contract_pending', // Admin : nouveau contrat en attente
    CONTRACT_VALIDATED: 'contract_validated',     // Pro : contrat validé
    CONTRACT_REJECTED: 'contract_rejected'        // Pro : contrat refusé
};

/**
 * Crée une notification
 */
export async function createNotification(notificationData) {
    const db = getDB();
    const query = `
        INSERT INTO notifications (
            user_id,
            type,
            title,
            message,
            related_client_id,
            related_contract_id
        ) VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING *
    `;
    
    const result = await db.query(query, [
        notificationData.user_id,
        notificationData.type,
        notificationData.title,
        notificationData.message,
        notificationData.related_client_id || null,
        notificationData.related_contract_id || null
    ]);
    
    return result.rows[0];
}

/**
 * Crée une notification pour tous les admins
 */
export async function notifyAllAdmins(notificationData) {
    const db = getDB();
    
    // Récupérer tous les admins
    const adminsResult = await db.query(`
        SELECT id FROM users WHERE role = 'ADMIN'
    `);
    
    const notifications = [];
    
    for (const admin of adminsResult.rows) {
        const notification = await createNotification({
            ...notificationData,
            user_id: admin.id
        });
        notifications.push(notification);
    }
    
    return notifications;
}

/**
 * Récupère les notifications d'un utilisateur
 */
export async function getUserNotifications(userId, unreadOnly = false) {
    const db = getDB();
    let query = `
        SELECT 
            n.*,
            c.nom as client_nom,
            c.prenom as client_prenom,
            c.entreprise as client_entreprise,
            ct.montant_total as contract_montant
        FROM notifications n
        LEFT JOIN clients c ON n.related_client_id = c.id
        LEFT JOIN contracts ct ON n.related_contract_id = ct.id
        WHERE n.user_id = $1
    `;
    const params = [userId];
    
    if (unreadOnly) {
        query += ` AND n.read = FALSE`;
    }
    
    query += ` ORDER BY n.created_at DESC LIMIT 50`;
    
    const result = await db.query(query, params);
    return result.rows;
}

/**
 * Compte les notifications non lues d'un utilisateur
 */
export async function getUnreadCount(userId) {
    const db = getDB();
    const query = `
        SELECT COUNT(*) as count
        FROM notifications
        WHERE user_id = $1 AND read = FALSE
    `;
    
    const result = await db.query(query, [userId]);
    return parseInt(result.rows[0].count);
}

/**
 * Marque une notification comme lue
 */
export async function markAsRead(notificationId, userId) {
    const db = getDB();
    
    // Vérifier que la notification appartient à l'utilisateur
    const checkResult = await db.query(`
        SELECT id FROM notifications WHERE id = $1 AND user_id = $2
    `, [notificationId, userId]);
    
    if (checkResult.rows.length === 0) {
        throw new Error('Notification non trouvée ou non autorisée');
    }
    
    const query = `
        UPDATE notifications 
        SET read = TRUE
        WHERE id = $1
        RETURNING *
    `;
    
    const result = await db.query(query, [notificationId]);
    return result.rows[0];
}

/**
 * Marque toutes les notifications d'un utilisateur comme lues
 */
export async function markAllAsRead(userId) {
    const db = getDB();
    const query = `
        UPDATE notifications 
        SET read = TRUE
        WHERE user_id = $1 AND read = FALSE
        RETURNING COUNT(*)
    `;
    
    const result = await db.query(query, [userId]);
    return { success: true, count: parseInt(result.rowCount) };
}

/**
 * Supprime une notification
 */
export async function deleteNotification(notificationId, userId) {
    const db = getDB();
    
    // Vérifier que la notification appartient à l'utilisateur
    const checkResult = await db.query(`
        SELECT id FROM notifications WHERE id = $1 AND user_id = $2
    `, [notificationId, userId]);
    
    if (checkResult.rows.length === 0) {
        throw new Error('Notification non trouvée ou non autorisée');
    }
    
    const query = `
        DELETE FROM notifications WHERE id = $1
    `;
    
    await db.query(query, [notificationId]);
    return { success: true };
}

/**
 * Purge les notifications anciennes (> 90 jours)
 * PATCH HARDENING : Rétention simple sans cron
 * À appeler 1 fois sur N requêtes (ex: 1/200)
 */
let purgeCounter = 0;
const PURGE_FREQUENCY = 200; // Purge 1 fois sur 200 requêtes

export async function purgeOldNotifications() {
    const db = getDB();
    
    try {
        const query = `
            DELETE FROM notifications
            WHERE created_at < NOW() - INTERVAL '90 days'
        `;
        
        const result = await db.query(query);
        return { success: true, deleted: result.rowCount || 0 };
    } catch (error) {
        // Ne jamais bloquer si la purge échoue
        console.error('Erreur purge notifications:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Vérifie et exécute la purge si nécessaire (appelée depuis les routes)
 * PATCH HARDENING : Purge légère 1 fois sur N requêtes
 */
export async function checkAndPurgeIfNeeded() {
    purgeCounter++;
    
    if (purgeCounter >= PURGE_FREQUENCY) {
        purgeCounter = 0;
        // Exécuter la purge de manière asynchrone (ne bloque pas)
        purgeOldNotifications().catch(err => {
            console.error('Erreur purge automatique:', err);
        });
    }
}

