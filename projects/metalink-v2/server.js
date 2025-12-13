/**
 * SERVEUR - MetaLink v2
 * 
 * Point d'entrée de l'application
 */

import app from './app/index.js';
import { getServerConfig, isProduction, isStaging, log, getJWTConfig } from './lib/config.js';
import { initDB } from './lib/db.js';

// Configuration serveur
const config = getServerConfig();
const PORT = config.port;

// Vérifier la configuration JWT au démarrage (crash si staging et JWT_SECRET_STAGING manquant)
if (isStaging()) {
    try {
        getJWTConfig();
        log('info', 'Configuration JWT staging validée');
    } catch (error) {
        console.error('❌ CRASH STAGING:', error.message);
        console.error('❌ JWT_SECRET_STAGING est OBLIGATOIRE en staging.');
        process.exit(1);
    }
}

// Initialiser la base de données
(async () => {
    try {
        await initDB();
        log('info', 'Base de données initialisée');
    } catch (error) {
        log('error', 'Erreur initialisation DB:', error);
        // En staging et production, crash au démarrage si DB non configurée
        if (isProduction() || isStaging()) {
            console.error('❌ CRASH: Configuration DB invalide. Application arrêtée.');
            process.exit(1);
        }
    }
})();

// Démarrer le serveur
const server = app.listen(PORT, () => {
    log('info', `Serveur démarré sur le port ${PORT}`);
    log('info', `Environnement: ${config.nodeEnv}`);
    
    if (isProduction()) {
        log('info', 'Mode PRODUCTION activé');
    } else if (isStaging()) {
        log('info', 'Mode STAGING (pré-production) activé');
    } else {
        log('info', 'Mode DÉVELOPPEMENT activé');
    }
});

// Gestion des erreurs non capturées
process.on('uncaughtException', (error) => {
    log('error', 'Exception non capturée:', error);
    if (isProduction()) {
        // En production, arrêter proprement
        server.close(() => {
            process.exit(1);
        });
    }
});

process.on('unhandledRejection', (reason, promise) => {
    log('error', 'Promesse rejetée non gérée:', reason);
    if (isProduction()) {
        // En production, arrêter proprement
        server.close(() => {
            process.exit(1);
        });
    }
});

// Arrêt propre
process.on('SIGTERM', () => {
    log('info', 'Signal SIGTERM reçu, arrêt du serveur...');
    server.close(() => {
        log('info', 'Serveur arrêté proprement');
        process.exit(0);
    });
});

process.on('SIGINT', () => {
    log('info', 'Signal SIGINT reçu, arrêt du serveur...');
    server.close(() => {
        log('info', 'Serveur arrêté proprement');
        process.exit(0);
    });
});

