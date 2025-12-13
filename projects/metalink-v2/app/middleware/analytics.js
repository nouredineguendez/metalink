/**
 * MIDDLEWARE ANALYTICS - MetaLink v2
 * 
 * Middleware pour tracking des performances et stats d'usage
 */

import { recordUsageStat } from '../../lib/stats.js';
import { logError as logErrorToDB } from '../../lib/logger.js';

/**
 * Middleware pour mesurer les performances et enregistrer les stats
 */
export function analyticsMiddleware(req, res, next) {
    const startTime = Date.now();
    const originalSend = res.send;
    
    // Intercepter la réponse pour mesurer le temps
    res.send = function(body) {
        const responseTime = Date.now() - startTime;
        
        // PATCH HARDENING : Ne pas enregistrer usage_stats pour les 404 (pollution)
        // Enregistrer uniquement si la route existe (req.route) ou si status_code != 404
        const shouldRecordStats = res.statusCode !== 404 && (req.route || res.statusCode < 400);
        
        if (shouldRecordStats) {
            // Enregistrer la stat d'usage (asynchrone, ne bloque pas la réponse)
            recordUsageStat({
                route: req.path,
                method: req.method,
                user_id: req.user?.id || null,
                user_role: req.user?.role || null,
                status_code: res.statusCode,
                response_time_ms: responseTime
            }).catch(err => {
                // Ignorer les erreurs de tracking
                console.error('Erreur tracking stat:', err);
            });
        }
        
        // Log les erreurs critiques (5xx) et certaines 4xx (401, 403) dans error_logs
        // PATCH HARDENING : Ne pas logger tous les 4xx, seulement les erreurs serveur et authentification
        if (res.statusCode >= 500 || (res.statusCode === 401 || res.statusCode === 403)) {
            logErrorToDB({
                level: res.statusCode >= 500 ? 'critical' : 'error',
                route: req.path,
                method: req.method,
                user_id: req.user?.id || null,
                error_message: `HTTP ${res.statusCode} on ${req.method} ${req.path}`,
                request_body: req.body && Object.keys(req.body).length > 0 ? req.body : null,
                ip_address: req.ip || req.connection.remoteAddress,
                user_agent: req.get('user-agent')
            }).catch(err => {
                console.error('Erreur logging erreur:', err);
            });
        }
        
        // Appeler la fonction originale
        return originalSend.call(this, body);
    };
    
    // Gérer les erreurs non capturées
    res.on('finish', () => {
        // Déjà géré dans res.send
    });
    
    next();
}

/**
 * Middleware pour logger les erreurs Express
 */
export function errorLogger(err, req, res, next) {
    // Logger l'erreur critique
    logErrorToDB({
        level: 'critical',
        route: req.path,
        method: req.method,
        user_id: req.user?.id || null,
        error_message: err.message || 'Erreur inconnue',
        error_stack: err.stack,
        request_body: req.body && Object.keys(req.body).length > 0 ? req.body : null,
        ip_address: req.ip || req.connection.remoteAddress,
        user_agent: req.get('user-agent')
    }).catch(logErr => {
        console.error('Erreur logging erreur critique:', logErr);
    });
    
    // Passer à l'erreur handler suivant
    next(err);
}

