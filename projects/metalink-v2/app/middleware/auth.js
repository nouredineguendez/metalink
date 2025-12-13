/**
 * MIDDLEWARE D'AUTHENTIFICATION - MetaLink v2
 * 
 * Middleware Express pour protéger les routes
 */

import { getSession, canAccessPro, canAccessAdmin, sendAuthError, sendPermissionError } from '../../lib/auth.js';

/**
 * Middleware pour protéger les routes /pro/*
 * Accessible uniquement aux commerciaux et admins
 */
export function requireProAccess(req, res, next) {
    const session = getSession(req);

    // Vérifier l'authentification
    if (!session) {
        return sendAuthError(res, '/pro/login');
    }

    // Vérifier les permissions
    if (!canAccessPro(session)) {
        return sendPermissionError(res, '/pro/login');
    }

    // Ajouter la session à la requête pour utilisation ultérieure
    req.user = session;
    next();
}

/**
 * Middleware pour protéger les routes /admin/*
 * Accessible uniquement aux admins
 */
export function requireAdminAccess(req, res, next) {
    const session = getSession(req);

    // Vérifier l'authentification
    if (!session) {
        return sendAuthError(res, '/admin/login');
    }

    // Vérifier les permissions admin
    if (!canAccessAdmin(session)) {
        return sendPermissionError(res, '/admin/login');
    }

    // Ajouter la session à la requête pour utilisation ultérieure
    req.user = session;
    next();
}

/**
 * Middleware optionnel pour vérifier l'authentification
 * Ne bloque pas, mais ajoute req.user si authentifié
 */
export function optionalAuth(req, res, next) {
    const session = getSession(req);
    if (session) {
        req.user = session;
    }
    next();
}

