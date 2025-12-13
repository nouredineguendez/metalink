/**
 * LOGGING DES ERREURS CRITIQUES - MetaLink v2
 * 
 * Module pour logger les erreurs critiques dans la DB
 */

import { getDB } from './db.js';

/**
 * Log une erreur critique dans la DB
 */
export async function logError(errorData) {
    const db = getDB();
    
    try {
        const query = `
            INSERT INTO error_logs (
                level,
                route,
                method,
                user_id,
                error_message,
                error_stack,
                request_body,
                ip_address,
                user_agent
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
            RETURNING id
        `;
        
        const result = await db.query(query, [
            errorData.level || 'error',
            errorData.route || null,
            errorData.method || null,
            errorData.user_id || null,
            errorData.error_message || 'Erreur inconnue',
            errorData.error_stack || null,
            errorData.request_body ? JSON.stringify(errorData.request_body) : null,
            errorData.ip_address || null,
            errorData.user_agent || null
        ]);
        
        return result.rows[0].id;
    } catch (logError) {
        // Ne pas faire échouer l'application si le logging échoue
        console.error('Erreur lors du logging:', logError);
        return null;
    }
}

/**
 * Récupère les erreurs critiques récentes
 */
export async function getRecentErrors(limit = 50) {
    const db = getDB();
    const query = `
        SELECT 
            e.*,
            u.username as user_name,
            u.role as user_role
        FROM error_logs e
        LEFT JOIN users u ON e.user_id = u.id
        ORDER BY e.created_at DESC
        LIMIT $1
    `;
    
    const result = await db.query(query, [limit]);
    return result.rows;
}

/**
 * Récupère les erreurs par niveau
 */
export async function getErrorsByLevel(level, limit = 50) {
    const db = getDB();
    const query = `
        SELECT 
            e.*,
            u.username as user_name,
            u.role as user_role
        FROM error_logs e
        LEFT JOIN users u ON e.user_id = u.id
        WHERE e.level = $1
        ORDER BY e.created_at DESC
        LIMIT $2
    `;
    
    const result = await db.query(query, [level, limit]);
    return result.rows;
}

/**
 * Compte les erreurs par niveau (dernières 24h)
 */
export async function getErrorCountsLast24h() {
    const db = getDB();
    const query = `
        SELECT 
            level,
            COUNT(*) as count
        FROM error_logs
        WHERE created_at >= NOW() - INTERVAL '24 hours'
        GROUP BY level
    `;
    
    const result = await db.query(query);
    return result.rows.reduce((acc, row) => {
        acc[row.level] = parseInt(row.count);
        return acc;
    }, {});
}

