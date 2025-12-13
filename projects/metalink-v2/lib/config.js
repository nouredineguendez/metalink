/**
 * CONFIGURATION - MetaLink v2
 * 
 * Centralise la configuration de l'application selon l'environnement
 */

/**
 * Détermine si on est en production
 */
export function isProduction() {
    return process.env.NODE_ENV === 'production' || process.env.ENV === 'production';
}

/**
 * Détermine si on est en staging (pré-production)
 */
export function isStaging() {
    return process.env.ENV === 'staging' || process.env.NODE_ENV === 'staging';
}

/**
 * Détermine si on est en développement
 */
export function isDevelopment() {
    return !isProduction() && !isStaging();
}

/**
 * Détermine si on est en environnement non-dev (staging ou production)
 */
export function isNonDevelopment() {
    return isProduction() || isStaging();
}

/**
 * Niveau de log selon l'environnement
 */
export function getLogLevel() {
    if (isProduction()) {
        // En production : error ou warn uniquement
        return process.env.LOG_LEVEL || 'error';
    }
    if (isStaging()) {
        // En staging : info pour debug, mais pas debug
        return process.env.LOG_LEVEL || 'info';
    }
    // En développement : tous les logs
    return process.env.LOG_LEVEL || 'info';
}

/**
 * Devrait-on logger les erreurs complètes (stack trace)
 */
export function shouldLogStack() {
    // En staging et dev : oui, en prod : non
    return isDevelopment() || isStaging();
}

/**
 * Devrait-on exposer les messages d'erreur détaillés au client
 */
export function shouldExposeErrorDetails() {
    // Seulement en développement
    return isDevelopment();
}

/**
 * Configuration de la base de données
 */
export function getDBConfig() {
    // Staging : DATABASE_URL_STAGING OBLIGATOIRE (pas de fallback)
    if (isStaging()) {
        if (!process.env.DATABASE_URL_STAGING) {
            throw new Error('STAGING: DATABASE_URL_STAGING est OBLIGATOIRE. Ne jamais utiliser DATABASE_URL en staging.');
        }
        return {
            connectionString: process.env.DATABASE_URL_STAGING
        };
    }
    
    // Production : utiliser DATABASE_URL si fournie
    if (isProduction() && process.env.DATABASE_URL) {
        return {
            connectionString: process.env.DATABASE_URL
        };
    }
    
    // Développement ou fallback : DATABASE_URL ou variables séparées
    if (process.env.DATABASE_URL) {
        return {
            connectionString: process.env.DATABASE_URL
        };
    }
    
    // Sinon, utiliser les variables séparées
    return {
        host: process.env.DB_HOST || 'localhost',
        port: parseInt(process.env.DB_PORT || '5432', 10),
        database: process.env.DB_NAME || 'metalink_v2',
        user: process.env.DB_USER || 'postgres',
        password: process.env.DB_PASSWORD,
    };
}

/**
 * Configuration JWT
 */
export function getJWTConfig() {
    // Staging : JWT_SECRET_STAGING OBLIGATOIRE (pas de fallback)
    if (isStaging()) {
        if (!process.env.JWT_SECRET_STAGING) {
            throw new Error('STAGING: JWT_SECRET_STAGING est OBLIGATOIRE. Ne jamais utiliser JWT_SECRET en staging.');
        }
        if (process.env.JWT_SECRET_STAGING === 'your_jwt_secret_key_here_change_in_production') {
            throw new Error('STAGING: JWT_SECRET_STAGING doit être configuré avec une clé forte (pas la valeur par défaut)');
        }
        return {
            secret: process.env.JWT_SECRET_STAGING,
            expiresIn: process.env.JWT_EXPIRES_IN || '24h'
        };
    }
    
    // Production : JWT_SECRET obligatoire
    if (isProduction()) {
        const secret = process.env.JWT_SECRET;
        if (!secret || secret === 'your_jwt_secret_key_here_change_in_production') {
            throw new Error('JWT_SECRET doit être configuré avec une clé forte en production');
        }
        return {
            secret: secret,
            expiresIn: process.env.JWT_EXPIRES_IN || '24h'
        };
    }
    
    // Développement : fallback autorisé
    return {
        secret: process.env.JWT_SECRET || 'dev-secret-change-in-production',
        expiresIn: process.env.JWT_EXPIRES_IN || '24h'
    };
}

/**
 * Configuration du serveur
 */
export function getServerConfig() {
    return {
        port: parseInt(process.env.PORT || '3000', 10),
        nodeEnv: process.env.NODE_ENV || process.env.ENV || 'development'
    };
}

/**
 * Configuration rate limiting
 */
export function isRateLimitEnabled() {
    return process.env.RATE_LIMIT_ENABLED !== 'false';
}

/**
 * Configuration uploads
 */
export function getUploadConfig() {
    return {
        dir: process.env.UPLOAD_DIR || './uploads'
    };
}

/**
 * Configuration CORS
 */
export function getAllowedOrigins() {
    if (process.env.ALLOWED_ORIGINS) {
        return process.env.ALLOWED_ORIGINS.split(',').map(origin => origin.trim());
    }
    
    if (isProduction()) {
        // En production, pas de fallback par défaut
        return [];
    }
    
    if (isStaging()) {
        // En staging, pas de fallback par défaut (refuser si non configuré)
        // ALLOWED_ORIGINS doit être configuré avec l'URL staging exacte
        return [];
    }
    
    // En développement, localhost par défaut
    return ['http://localhost:3000', 'http://localhost:8080'];
}

/**
 * Logger conditionnel selon l'environnement
 */
export function log(level, message, ...args) {
    const logLevel = getLogLevel();
    const levels = ['error', 'warn', 'info', 'debug'];
    const currentLevelIndex = levels.indexOf(logLevel);
    const messageLevelIndex = levels.indexOf(level);
    
    // Logger uniquement si le niveau est suffisant
    if (messageLevelIndex <= currentLevelIndex) {
        if (level === 'error') {
            console.error(`[${level.toUpperCase()}]`, message, ...args);
        } else if (level === 'warn') {
            console.warn(`[${level.toUpperCase()}]`, message, ...args);
        } else {
            console.log(`[${level.toUpperCase()}]`, message, ...args);
        }
    }
}

