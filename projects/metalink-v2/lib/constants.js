/**
 * CONSTANTES - MetaLink v2
 * 
 * Constantes réutilisables dans toute l'application
 */

// ID du user système "Formulaire" (non connectable)
// Ce user est utilisé pour attribuer les clients créés via le formulaire public
export const SYSTEM_USER_FORMULAIRE_ID = '00000000-0000-0000-0000-000000000004';

// Rôles utilisateurs
export const USER_ROLES = {
    ADMIN: 'ADMIN',
    COMMERCIAL: 'COMMERCIAL',
    SYSTEM: 'SYSTEM'
};

// Statuts clients (pipeline commercial)
export const CLIENT_STATUS = {
    LEAD: 'lead',           // Client créé (formulaire ou import)
    RDV: 'rdv',            // Au moins 1 RDV planifié
    PROPOSITION: 'proposition', // Contrat créé (en attente)
    SIGNE: 'signe',        // Contrat validé par Admin
    PERDU: 'perdu'         // Client perdu (marqué explicitement)
};

// Types d'événements clients
export const CLIENT_EVENT_TYPES = {
    LEAD_CREATED: 'lead_created',
    RDV_ADDED: 'rdv_added',
    RDV_DONE: 'rdv_done',
    CONTRACT_CREATED: 'contract_created',
    CONTRACT_VALIDATED: 'contract_validated',
    CONTRACT_REJECTED: 'contract_rejected',
    STATUS_CHANGED: 'status_changed',
    NOTE: 'note'
};

// Statuts rendez-vous
export const APPOINTMENT_STATUS = {
    PLANNED: 'planned',
    DONE: 'done',
    CANCELLED: 'cancelled'
};

// Statuts contrats
export const CONTRACT_STATUS = {
    BROUILLON: 'brouillon',
    ENVOYE: 'envoye',
    SIGNE: 'signe',
    ANNULE: 'annule'
};

// Statuts paiement commissions
export const COMMISSION_PAYMENT_STATUS = {
    UNPAID: 'unpaid',
    SCHEDULED: 'scheduled',
    PAID: 'paid'
};

// Types de projets
export const PROJECT_TYPES = {
    CREATION: 'creation',
    REFONTE: 'refonte',
    ENTRETIEN: 'entretien'
};

