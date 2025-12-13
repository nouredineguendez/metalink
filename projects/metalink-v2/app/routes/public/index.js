/**
 * ROUTES PUBLIQUES - MetaLink v2
 * 
 * Routes accessibles sans authentification
 */

import express from 'express';
import { getRateLimitIdentifier } from '../../middleware/security.js';
import { checkRateLimit, recordFailedAttempt } from '../../../lib/rate-limit.js';
import { SYSTEM_USER_FORMULAIRE_ID } from '../../../lib/constants.js';
import { getDB } from '../../../lib/db.js';

const router = express.Router();

// Stockage simple pour le rate limiting des leads (en mémoire)
const leadsAttempts = new Map();

/**
 * Rate limiting spécifique pour les leads (plus permissif que le login)
 */
const rateLimitLeads = (req, res, next) => {
    const identifier = getRateLimitIdentifier(req, req.body?.email);
    const now = Date.now();
    const MAX_ATTEMPTS = 10;
    const WINDOW_MS = 60 * 60 * 1000; // 1 heure
    
    const record = leadsAttempts.get(identifier);
    
    if (!record) {
        leadsAttempts.set(identifier, {
            attempts: 1,
            firstAttempt: now,
            lastAttempt: now
        });
        return next();
    }
    
    // Vérifier si la fenêtre est expirée
    if (now - record.firstAttempt > WINDOW_MS) {
        leadsAttempts.set(identifier, {
            attempts: 1,
            firstAttempt: now,
            lastAttempt: now
        });
        return next();
    }
    
    // Vérifier si on dépasse la limite
    if (record.attempts >= MAX_ATTEMPTS) {
        return res.status(429).json({
            error: 'Trop de tentatives',
            message: 'Veuillez réessayer plus tard.',
            resetAt: new Date(record.firstAttempt + WINDOW_MS)
        });
    }
    
    // Incrémenter
    leadsAttempts.set(identifier, {
        ...record,
        attempts: record.attempts + 1,
        lastAttempt: now
    });
    
    next();
};

/**
 * POST /api/leads
 * Endpoint public pour créer un lead depuis le formulaire
 * Anti-spam: honeypot + rate limiting
 */
router.post('/leads', rateLimitLeads, async (req, res) => {
    try {
        // Vérification honeypot (champ invisible qui doit être vide)
        if (req.body.website || req.body.url || req.body.honeypot) {
            // Bot détecté, retourner succès silencieux
            return res.json({
                success: true,
                message: 'Merci pour votre message'
            });
        }

        // Validation des champs requis
        const { email, 'nom-complet': nomComplet, projet } = req.body;
        
        if (!email || !nomComplet || !projet) {
            return res.status(400).json({
                error: 'Champs requis manquants',
                message: 'Veuillez remplir tous les champs obligatoires'
            });
        }

        // Validation email
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({
                error: 'Email invalide',
                message: 'Veuillez fournir une adresse email valide'
            });
        }

        // Extraire nom et prénom du nom complet
        const nomParts = nomComplet.trim().split(/\s+/);
        const prenom = nomParts[0] || null;
        const nom = nomParts.slice(1).join(' ') || nomParts[0] || null;

        // Récupérer les domaines sélectionnés (si présents)
        const domaines = req.body.domaines || req.body.domain || '';
        const typeActivite = domaines ? domaines.split(',').map(d => d.trim()).join(', ') : null;

        // Créer le client dans la DB (utilise la fonction qui crée automatiquement l'event)
        const { createLeadClient } = await import('../../../lib/db.js');
        
        const newClient = await createLeadClient({
            nom,
            prenom,
            email,
            telephone: req.body.telephone || null,
            entreprise: req.body.entreprise || null,
            type_activite: typeActivite,
            notes_internes: projet
        });

        // Réinitialiser le rate limit après succès
        const identifier = getRateLimitIdentifier(req, email);
        leadsAttempts.delete(identifier);
        
        res.json({
            success: true,
            message: 'Votre demande a été envoyée avec succès. Nous vous répondrons rapidement.',
            leadId: newClient.id
        });

    } catch (error) {
        console.error('Erreur création lead:', error);
        
        // Ne pas exposer les détails de l'erreur en production
        res.status(500).json({
            error: 'Erreur serveur',
            message: 'Une erreur est survenue. Veuillez réessayer plus tard.'
        });
    }
});

export default router;

