/**
 * STATS D'USAGE (LÉGER) - MetaLink v2
 * 
 * Module pour tracker les stats d'usage sans tracking lourd
 */

import { getDB } from './db.js';

// Note: logError est dans lib/logger.js, pas ici

/**
 * Enregistre une stat d'usage (agrégée par jour/route/method/role/status)
 * PATCH HARDENING : Agrégation correcte avec compteur (moyenne pondérée)
 */
export async function recordUsageStat(statData) {
    const db = getDB();
    
    try {
        // Utiliser INSERT ... ON CONFLICT pour agréger les stats
        // PATCH HARDENING : Moyenne correcte avec compteur au lieu de moyenne naïve
        const query = `
            INSERT INTO usage_stats (
                date,
                route,
                method,
                user_id,
                user_role,
                status_code,
                response_time_ms,
                request_count
            ) VALUES (CURRENT_DATE, $1, $2, $3, $4, $5, $6, 1)
            ON CONFLICT (date, route, method, user_role, status_code)
            DO UPDATE SET
                response_time_ms = (usage_stats.response_time_ms * usage_stats.request_count + $6) / (usage_stats.request_count + 1),
                request_count = usage_stats.request_count + 1,
                created_at = CURRENT_TIMESTAMP
        `;
        
        await db.query(query, [
            statData.route || 'unknown',
            statData.method || 'GET',
            statData.user_id || null,
            statData.user_role || null,
            statData.status_code || 200,
            statData.response_time_ms || 0
        ]);
    } catch (error) {
        // Ne pas faire échouer l'application si le tracking échoue
        console.error('Erreur lors de l\'enregistrement de la stat:', error);
    }
}

/**
 * Récupère les stats d'usage pour une période
 */
export async function getUsageStats(startDate, endDate = null) {
    const db = getDB();
    
    let query = `
        SELECT 
            date,
            route,
            method,
            user_role,
            status_code,
            COUNT(*) as request_count,
            AVG(response_time_ms) as avg_response_time_ms,
            MIN(response_time_ms) as min_response_time_ms,
            MAX(response_time_ms) as max_response_time_ms
        FROM usage_stats
        WHERE date >= $1
    `;
    const params = [startDate];
    
    if (endDate) {
        query += ` AND date <= $2`;
        params.push(endDate);
    }
    
    query += `
        GROUP BY date, route, method, user_role, status_code
        ORDER BY date DESC, request_count DESC
    `;
    
    const result = await db.query(query, params);
    return result.rows;
}

/**
 * Récupère les stats agrégées par route (derniers 7 jours)
 */
export async function getRouteStatsLast7Days() {
    const db = getDB();
    const query = `
        SELECT 
            route,
            method,
            COUNT(*) as total_requests,
            AVG(response_time_ms) as avg_response_time_ms,
            COUNT(DISTINCT user_role) as unique_roles,
            SUM(CASE WHEN status_code >= 400 THEN 1 ELSE 0 END) as error_count
        FROM usage_stats
        WHERE date >= CURRENT_DATE - INTERVAL '7 days'
        GROUP BY route, method
        ORDER BY total_requests DESC
        LIMIT 50
    `;
    
    const result = await db.query(query);
    return result.rows;
}

/**
 * Récupère les stats par rôle utilisateur (derniers 7 jours)
 */
export async function getRoleStatsLast7Days() {
    const db = getDB();
    const query = `
        SELECT 
            user_role,
            COUNT(*) as total_requests,
            AVG(response_time_ms) as avg_response_time_ms,
            COUNT(DISTINCT route) as unique_routes,
            SUM(CASE WHEN status_code >= 400 THEN 1 ELSE 0 END) as error_count
        FROM usage_stats
        WHERE date >= CURRENT_DATE - INTERVAL '7 days'
        AND user_role IS NOT NULL
        GROUP BY user_role
        ORDER BY total_requests DESC
    `;
    
    const result = await db.query(query);
    return result.rows;
}

/**
 * Récupère les routes les plus lentes (derniers 7 jours)
 */
export async function getSlowestRoutes(limit = 10) {
    const db = getDB();
    const query = `
        SELECT 
            route,
            method,
            AVG(response_time_ms) as avg_response_time_ms,
            MAX(response_time_ms) as max_response_time_ms,
            COUNT(*) as request_count
        FROM usage_stats
        WHERE date >= CURRENT_DATE - INTERVAL '7 days'
        GROUP BY route, method
        HAVING AVG(response_time_ms) > 500
        ORDER BY avg_response_time_ms DESC
        LIMIT $1
    `;
    
    const result = await db.query(query, [limit]);
    return result.rows;
}

