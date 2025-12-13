/**
 * HELPERS D'AUTHENTIFICATION - MetaLink v2
 * 
 * Fonctions utilitaires pour la gestion de l'authentification
 */

import { USER_ROLES } from './constants.js';

/**
 * Vérifie si un utilisateur est authentifié
 * @param {Object} req - Requête Express
 * @returns {Object|null} - Données de session ou null
 */
export function getSession(req) {
    // Vérifier le token JWT dans les headers
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return null;
    }

    const token = authHeader.substring(7);
    
    // TODO: Décoder et vérifier le JWT
    // Pour l'instant, on retourne null - à implémenter avec votre système JWT
    try {
        // const decoded = jwt.verify(token, process.env.JWT_SECRET);
        // return decoded;
        return null; // Placeholder
    } catch (error) {
        return null;
    }
}

/**
 * Vérifie si l'utilisateur a un rôle spécifique
 * @param {Object} session - Session utilisateur
 * @param {string|string[]} roles - Rôle(s) requis
 * @returns {boolean}
 */
export function hasRole(session, roles) {
    if (!session || !session.role) {
        return false;
    }

    const requiredRoles = Array.isArray(roles) ? roles : [roles];
    return requiredRoles.includes(session.role);
}

/**
 * Vérifie si l'utilisateur peut accéder à l'espace pro
 * @param {Object} session - Session utilisateur
 * @returns {boolean}
 */
export function canAccessPro(session) {
    return hasRole(session, [USER_ROLES.COMMERCIAL, USER_ROLES.ADMIN]);
}

/**
 * Vérifie si l'utilisateur peut accéder à l'espace admin
 * @param {Object} session - Session utilisateur
 * @returns {boolean}
 */
export function canAccessAdmin(session) {
    return hasRole(session, USER_ROLES.ADMIN);
}

/**
 * Vérifie si l'utilisateur peut se connecter
 * @param {Object} user - Utilisateur depuis la DB
 * @returns {boolean}
 */
export function canLogin(user) {
    return user && user.is_active && user.can_login;
}

/**
 * Génère une réponse d'erreur d'authentification
 * @param {Object} res - Réponse Express
 * @param {string} redirectPath - Chemin de redirection
 * @returns {Object} - Réponse Express
 */
export function sendAuthError(res, redirectPath) {
    return res.status(401).json({
        error: 'Non authentifié',
        message: 'Vous devez être connecté pour accéder à cette ressource',
        redirect: redirectPath
    });
}

/**
 * Génère une réponse d'erreur de permission
 * @param {Object} res - Réponse Express
 * @param {string} redirectPath - Chemin de redirection
 * @returns {Object} - Réponse Express
 */
export function sendPermissionError(res, redirectPath) {
    return res.status(403).json({
        error: 'Accès refusé',
        message: 'Vous n\'avez pas les permissions nécessaires',
        redirect: redirectPath
    });
}

