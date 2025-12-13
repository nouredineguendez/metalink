/**
 * PERMISSIONS ET OWNERSHIP - MetaLink v2
 * 
 * Centralise toute la logique de permissions et d'ownership
 * Source de vérité pour les contrôles d'accès
 */

import { USER_ROLES } from './constants.js';

/**
 * Vérifie si un utilisateur est admin
 * @param {Object} user - Objet utilisateur (req.user)
 * @returns {boolean}
 */
export function isAdmin(user) {
    if (!user || !user.role) {
        return false;
    }
    return user.role === USER_ROLES.ADMIN;
}

/**
 * Vérifie si un utilisateur est commercial
 * @param {Object} user - Objet utilisateur (req.user)
 * @returns {boolean}
 */
export function isCommercial(user) {
    if (!user || !user.role) {
        return false;
    }
    return user.role === USER_ROLES.COMMERCIAL;
}

/**
 * Vérifie si un utilisateur peut accéder à un client
 * - Admin : accès à tous les clients
 * - Commercial : uniquement ses propres clients
 * @param {Object} user - Objet utilisateur (req.user)
 * @param {Object} client - Objet client depuis la DB
 * @returns {boolean}
 */
export function canAccessClient(user, client) {
    if (!user || !client) {
        return false;
    }
    
    // Admin a accès à tous les clients
    if (isAdmin(user)) {
        return true;
    }
    
    // Commercial : uniquement ses propres clients
    if (isCommercial(user)) {
        return client.commercial_id === user.id;
    }
    
    return false;
}

/**
 * Vérifie si un utilisateur peut valider un contrat
 * - Admin : peut valider tous les contrats
 * - Commercial : INTERDIT (même ses propres contrats)
 * @param {Object} user - Objet utilisateur (req.user)
 * @returns {boolean}
 */
export function canValidateContract(user) {
    if (!user) {
        return false;
    }
    
    // Seul l'admin peut valider des contrats
    return isAdmin(user);
}

/**
 * Vérifie si un utilisateur peut refuser un contrat
 * - Admin : peut refuser tous les contrats
 * - Commercial : INTERDIT
 * @param {Object} user - Objet utilisateur (req.user)
 * @returns {boolean}
 */
export function canRejectContract(user) {
    if (!user) {
        return false;
    }
    
    // Seul l'admin peut refuser des contrats
    return isAdmin(user);
}

/**
 * Vérifie si un utilisateur peut modifier une commission
 * - Admin : peut modifier toutes les commissions
 * - Commercial : INTERDIT (même ses propres commissions)
 * @param {Object} user - Objet utilisateur (req.user)
 * @returns {boolean}
 */
export function canModifyCommission(user) {
    if (!user) {
        return false;
    }
    
    // Seul l'admin peut modifier des commissions
    return isAdmin(user);
}

/**
 * Vérifie si un utilisateur peut accéder à un contrat
 * - Admin : accès à tous les contrats
 * - Commercial : uniquement ses propres contrats
 * @param {Object} user - Objet utilisateur (req.user)
 * @param {Object} contract - Objet contrat depuis la DB
 * @returns {boolean}
 */
export function canAccessContract(user, contract) {
    if (!user || !contract) {
        return false;
    }
    
    // Admin a accès à tous les contrats
    if (isAdmin(user)) {
        return true;
    }
    
    // Commercial : uniquement ses propres contrats
    if (isCommercial(user)) {
        return contract.commercial_id === user.id;
    }
    
    return false;
}

/**
 * Vérifie si un utilisateur peut accéder à une commission
 * - Admin : accès à toutes les commissions
 * - Commercial : uniquement ses propres commissions (lecture seule)
 * @param {Object} user - Objet utilisateur (req.user)
 * @param {Object} commission - Objet commission depuis la DB
 * @returns {boolean}
 */
export function canAccessCommission(user, commission) {
    if (!user || !commission) {
        return false;
    }
    
    // Admin a accès à toutes les commissions
    if (isAdmin(user)) {
        return true;
    }
    
    // Commercial : uniquement ses propres commissions (lecture seule)
    if (isCommercial(user)) {
        return commission.commercial_id === user.id;
    }
    
    return false;
}

/**
 * Vérifie si un utilisateur peut créer un client pour un commercial_id donné
 * - Admin : peut créer pour n'importe quel commercial
 * - Commercial : uniquement pour lui-même
 * @param {Object} user - Objet utilisateur (req.user)
 * @param {string} targetCommercialId - ID du commercial cible
 * @returns {boolean}
 */
export function canCreateClientFor(user, targetCommercialId) {
    if (!user || !targetCommercialId) {
        return false;
    }
    
    // Admin peut créer pour n'importe qui
    if (isAdmin(user)) {
        return true;
    }
    
    // Commercial : uniquement pour lui-même
    if (isCommercial(user)) {
        return user.id === targetCommercialId;
    }
    
    return false;
}

