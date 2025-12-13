/**
 * MIDDLEWARE DE SÉCURITÉ - MetaLink v2
 * 
 * Middleware pour la sécurité générale (rate limiting, CORS, etc.)
 */

import { 
    checkRateLimit, 
    recordFailedAttempt, 
    resetAttempts, 
    getRateLimitIdentifier 
} from '../../lib/rate-limit.js';

/**
 * Middleware de rate limiting pour le login
 * À utiliser uniquement sur les routes de login
 */
export function rateLimitLogin(req, res, next) {
    const email = req.body?.email || req.body?.username || null;
    const identifier = getRateLimitIdentifier(req, email);
    
    const rateLimit = checkRateLimit(identifier);

    if (!rateLimit.allowed) {
        return res.status(429).json({
            error: 'Trop de tentatives',
            message: rateLimit.blocked 
                ? `Trop de tentatives de connexion. Compte bloqué pour ${rateLimit.remainingBlockTimeMinutes} minutes.`
                : 'Trop de tentatives de connexion. Veuillez réessayer plus tard.',
            resetAt: rateLimit.resetAt,
            blocked: rateLimit.blocked || false
        });
    }

    // Ajouter les informations de rate limit à la requête
    req.rateLimit = {
        remainingAttempts: rateLimit.remainingAttempts,
        resetAt: rateLimit.resetAt
    };

    next();
}

/**
 * Middleware pour enregistrer un échec de login
 * À appeler après une tentative de login échouée
 */
export function recordLoginFailure(req, res, next) {
    const email = req.body?.email || req.body?.username || null;
    const identifier = getRateLimitIdentifier(req, email);
    
    recordFailedAttempt(identifier);
    next();
}

/**
 * Middleware pour réinitialiser les tentatives après un login réussi
 * À appeler après une tentative de login réussie
 */
export function recordLoginSuccess(req, res, next) {
    const email = req.body?.email || req.body?.username || req.user?.email || null;
    const identifier = getRateLimitIdentifier(req, email);
    
    resetAttempts(identifier);
    next();
}

/**
 * Middleware pour valider que toutes les routes nécessitent un contrôle serveur
 * Vérifie que les données ne sont jamais exposées sans authentification
 */
export function requireServerControl(req, res, next) {
    // Cette fonction sert de rappel que toutes les routes doivent être protégées
    // Elle peut être étendue pour ajouter des validations supplémentaires
    
    // Vérifier que la route n'est pas publique (sauf routes explicitement autorisées)
    const publicRoutes = ['/api/public', '/pro/login', '/admin/login'];
    const isPublicRoute = publicRoutes.some(route => req.path.startsWith(route));
    
    if (!isPublicRoute && !req.user) {
        // Si ce middleware est appelé sans authentification sur une route non publique,
        // c'est une erreur de configuration
        console.warn(`Route non protégée détectée: ${req.path}`);
    }
    
    next();
}

/**
 * Middleware CORS basique
 * À configurer selon vos besoins
 */
export async function corsMiddleware(req, res, next) {
    const origin = req.headers.origin;
    const { getAllowedOrigins } = await import('../../lib/config.js');
    const allowedOrigins = getAllowedOrigins();
    
    // Vérifier si l'origine est autorisée
    if (origin && allowedOrigins.includes(origin)) {
        res.setHeader('Access-Control-Allow-Origin', origin);
    }
    // En staging/prod, si origine non autorisée, ne pas ajouter le header (refus implicite)
    
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    
    if (req.method === 'OPTIONS') {
        return res.sendStatus(200);
    }
    
    next();
}

/**
 * Middleware pour sécuriser les headers HTTP
 */
export function securityHeaders(req, res, next) {
    // Protection XSS
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    
    // HSTS (si HTTPS)
    if (req.secure || req.headers['x-forwarded-proto'] === 'https') {
        res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    
    // Content Security Policy (à adapter selon vos besoins)
    res.setHeader('Content-Security-Policy', "default-src 'self'");
    
    next();
}

/**
 * Obtient un identifiant unique pour le rate limiting basé sur la requête
 */
export function getRateLimitIdentifier(req, email = null) {
    // Si un email est fourni, l'utiliser comme identifiant
    if (email) {
        return `email:${email}`;
    }
    
    // Sinon, utiliser l'IP
    const xf = req.headers?.['x-forwarded-for'];
    if (typeof xf === 'string' && xf.length) {
        return `ip:${xf.split(',')[0].trim()}`;
    }
    return `ip:${req.ip || req.connection?.remoteAddress || 'unknown'}`;
}

