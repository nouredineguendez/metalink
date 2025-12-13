-- ============================================
-- MIGRATION HISTORIQUE - 001_add_source_and_lead_status.sql
-- Date: 2025-12-13
-- ============================================
--
-- ⚠️ NOTE : Cette migration est HISTORIQUE
-- Le champ source et le statut 'lead' sont maintenant inclus nativement dans schema.sql
-- Cette migration sert uniquement à mettre à jour des bases existantes créées avant cette date
--
-- Pour une nouvelle installation, utiliser uniquement schema.sql (source de vérité)
-- ============================================

-- Ajouter le champ source à la table clients
ALTER TABLE clients ADD COLUMN IF NOT EXISTS source VARCHAR(50);

-- Ajouter le statut 'lead' au CHECK constraint
ALTER TABLE clients DROP CONSTRAINT IF EXISTS clients_statut_check;
ALTER TABLE clients ADD CONSTRAINT clients_statut_check 
    CHECK (statut IN ('lead', 'prospect', 'en_cours', 'signe', 'perdu'));

-- Index sur source pour les requêtes
CREATE INDEX IF NOT EXISTS idx_clients_source ON clients(source);

