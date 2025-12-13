/**
 * APPLICATION PRINCIPALE - MetaLink v2
 * 
 * Configuration Express avec sécurité et routes
 */

import express from 'express';
import { corsMiddleware, securityHeaders, requireServerControl } from './middleware/security.js';
import { analyticsMiddleware, errorLogger } from './middleware/analytics.js';
import proRoutes from './routes/pro/index.js';
import adminRoutes from './routes/admin/index.js';
import publicRoutes from './routes/public/index.js';
import authRoutes from '../api/auth.js';

const app = express();

// Middleware de sécurité (à appliquer en premier)
app.use(securityHeaders);
app.use(corsMiddleware);

// Parser JSON
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Middleware analytics (mesure performance et stats)
app.use(analyticsMiddleware);

// Middleware pour rappeler le contrôle serveur
app.use(requireServerControl);

// Routes publiques (sans authentification)
app.use('/api', publicRoutes);

// Routes d'authentification (publiques mais avec rate limiting)
app.use('/api/auth', authRoutes);

// Routes pro (protégées)
app.use('/pro', proRoutes);

// Routes admin (protégées)
app.use('/admin', adminRoutes);

// Route de redirection pour les non authentifiés
app.get('/pro/login', (req, res) => {
    res.json({
        message: 'Page de login pro',
        redirect: '/pro/login'
    });
});

app.get('/admin/login', (req, res) => {
    res.json({
        message: 'Page de login admin',
        redirect: '/admin/login'
    });
});

// Import de la config une seule fois au démarrage
let configModule = null;
(async () => {
    try {
        configModule = await import('../lib/config.js');
    } catch (error) {
        console.error('Erreur chargement config:', error);
    }
})();

// Gestion des erreurs 404
app.use((req, res) => {
    const isProd = configModule?.isProduction?.() ?? (process.env.NODE_ENV === 'production');
    const isStag = configModule?.isStaging?.() ?? (process.env.ENV === 'staging' || process.env.NODE_ENV === 'staging');
    
    // Masquer le path en production ET en staging
    const shouldHidePath = isProd || isStag;
    
    res.status(404).json({
        error: 'Route non trouvée',
        ...(shouldHidePath ? {} : { path: req.path }) // En prod/staging, ne pas exposer le path
    });
});

// Gestion des erreurs globales (avec logging)
app.use(errorLogger);
app.use((err, req, res, next) => {
    const config = configModule || {};
    const shouldExpose = config.shouldExposeErrorDetails?.() ?? (process.env.NODE_ENV === 'development');
    const shouldLogStack = config.shouldLogStack?.() ?? (process.env.NODE_ENV === 'development');
    const log = config.log || console.error;
    
    // Logger l'erreur selon l'environnement
    if (shouldLogStack) {
        log('error', 'Erreur serveur:', err);
    } else {
        log('error', 'Erreur serveur:', err.message);
    }
    
    // Réponse selon l'environnement
    res.status(500).json({
        error: 'Erreur serveur',
        message: shouldExpose ? err.message : 'Une erreur est survenue'
    });
});

export default app;

