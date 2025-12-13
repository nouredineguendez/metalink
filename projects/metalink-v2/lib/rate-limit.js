/**
 * RATE LIMITING - MetaLink v2
 * 
 * Système de limitation de taux pour prévenir les attaques brute-force
 */

// Stockage en mémoire (à remplacer par Redis en production)
const loginAttempts = new Map();

/**
 * Configuration du rate limiting pour le login
 */
export const RATE_LIMIT_CONFIG = {
    MAX_ATTEMPTS: 5,           // Nombre maximum de tentatives
    WINDOW_MS: 15 * 60 * 1000, // Fenêtre de 15 minutes
    BLOCK_DURATION_MS: 30 * 60 * 1000 // Blocage de 30 minutes après dépassement
};

/**
 * Vérifie si une IP/email peut tenter de se connecter
 * @param {string} identifier - IP ou email
 * @returns {Object} - { allowed: boolean, remainingAttempts: number, resetAt: Date }
 */
export function checkRateLimit(identifier) {
    const now = Date.now();
    const record = loginAttempts.get(identifier);

    // Pas de record, autoriser
    if (!record) {
        return {
            allowed: true,
            remainingAttempts: RATE_LIMIT_CONFIG.MAX_ATTEMPTS,
            resetAt: new Date(now + RATE_LIMIT_CONFIG.WINDOW_MS)
        };
    }

    // Vérifier si le blocage est toujours actif
    if (record.blockedUntil && now < record.blockedUntil) {
        const remainingBlockTime = Math.ceil((record.blockedUntil - now) / 1000 / 60);
        return {
            allowed: false,
            remainingAttempts: 0,
            resetAt: new Date(record.blockedUntil),
            blocked: true,
            remainingBlockTimeMinutes: remainingBlockTime
        };
    }

    // Si le blocage est expiré, réinitialiser
    if (record.blockedUntil && now >= record.blockedUntil) {
        loginAttempts.delete(identifier);
        return {
            allowed: true,
            remainingAttempts: RATE_LIMIT_CONFIG.MAX_ATTEMPTS,
            resetAt: new Date(now + RATE_LIMIT_CONFIG.WINDOW_MS)
        };
    }

    // Vérifier si la fenêtre de temps est expirée
    if (now - record.firstAttempt > RATE_LIMIT_CONFIG.WINDOW_MS) {
        // Réinitialiser la fenêtre
        loginAttempts.set(identifier, {
            attempts: 1,
            firstAttempt: now,
            lastAttempt: now,
            blockedUntil: null
        });
        return {
            allowed: true,
            remainingAttempts: RATE_LIMIT_CONFIG.MAX_ATTEMPTS - 1,
            resetAt: new Date(now + RATE_LIMIT_CONFIG.WINDOW_MS)
        };
    }

    // Vérifier si le nombre maximum de tentatives est atteint
    if (record.attempts >= RATE_LIMIT_CONFIG.MAX_ATTEMPTS) {
        // Bloquer pour la durée définie
        const blockedUntil = now + RATE_LIMIT_CONFIG.BLOCK_DURATION_MS;
        loginAttempts.set(identifier, {
            ...record,
            blockedUntil
        });
        return {
            allowed: false,
            remainingAttempts: 0,
            resetAt: new Date(blockedUntil),
            blocked: true,
            remainingBlockTimeMinutes: Math.ceil(RATE_LIMIT_CONFIG.BLOCK_DURATION_MS / 1000 / 60)
        };
    }

    // Autoriser avec tentatives restantes
    return {
        allowed: true,
        remainingAttempts: RATE_LIMIT_CONFIG.MAX_ATTEMPTS - record.attempts - 1,
        resetAt: new Date(record.firstAttempt + RATE_LIMIT_CONFIG.WINDOW_MS)
    };
}

/**
 * Enregistre une tentative de login (échec)
 * @param {string} identifier - IP ou email
 */
export function recordFailedAttempt(identifier) {
    const now = Date.now();
    const record = loginAttempts.get(identifier);

    if (!record) {
        loginAttempts.set(identifier, {
            attempts: 1,
            firstAttempt: now,
            lastAttempt: now,
            blockedUntil: null
        });
    } else {
        // Vérifier si la fenêtre est expirée
        if (now - record.firstAttempt > RATE_LIMIT_CONFIG.WINDOW_MS) {
            // Réinitialiser
            loginAttempts.set(identifier, {
                attempts: 1,
                firstAttempt: now,
                lastAttempt: now,
                blockedUntil: null
            });
        } else {
            // Incrémenter
            loginAttempts.set(identifier, {
                ...record,
                attempts: record.attempts + 1,
                lastAttempt: now
            });
        }
    }
}

/**
 * Réinitialise les tentatives après un login réussi
 * @param {string} identifier - IP ou email
 */
export function resetAttempts(identifier) {
    loginAttempts.delete(identifier);
}

/**
 * Nettoie les anciens records (à appeler périodiquement)
 */
export function cleanupOldRecords() {
    const now = Date.now();
    for (const [identifier, record] of loginAttempts.entries()) {
        // Supprimer les records expirés (fenêtre + blocage)
        const isExpired = record.blockedUntil 
            ? now >= record.blockedUntil 
            : (now - record.firstAttempt > RATE_LIMIT_CONFIG.WINDOW_MS);
        
        if (isExpired) {
            loginAttempts.delete(identifier);
        }
    }
}

// Nettoyage automatique toutes les 5 minutes
if (typeof setInterval !== 'undefined') {
    setInterval(cleanupOldRecords, 5 * 60 * 1000);
}

/**
 * Obtient l'identifiant pour le rate limiting (IP ou email)
 * @param {Object} req - Requête Express
 * @param {string} email - Email (optionnel)
 * @returns {string}
 */
export function getRateLimitIdentifier(req, email = null) {
    // Utiliser l'email si fourni, sinon l'IP
    if (email) {
        return `email:${email}`;
    }
    
    // Obtenir l'IP réelle (prendre en compte les proxies)
    const ip = req.ip || 
               req.connection?.remoteAddress || 
               req.socket?.remoteAddress ||
               (req.headers['x-forwarded-for'] || '').split(',')[0].trim() ||
               'unknown';
    
    return `ip:${ip}`;
}

