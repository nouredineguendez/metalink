-- ============================================
-- SEED DATA - MetaLink v2
-- ============================================

-- Note: Les mots de passe sont hashés avec bcrypt
-- Pour le développement, utilisez: '0000' -> '$2a$10$...' (à générer avec votre outil bcrypt)
-- Ici, on utilise des placeholders - À REMPLACER en production

-- ============================================
-- 1. ADMIN
-- ============================================
INSERT INTO users (id, email, username, password_hash, role, is_active, can_login)
VALUES (
    '00000000-0000-0000-0000-000000000001',
    'admin@metalink.website',
    'nono',
    '$2a$10$placeholder_admin_password_hash', -- À remplacer par le hash de '0000'
    'ADMIN',
    true,
    true
)
ON CONFLICT (id) DO NOTHING;

-- ============================================
-- 2. COMMERCIAUX (2)
-- ============================================
INSERT INTO users (id, email, username, password_hash, role, is_active, can_login)
VALUES 
(
    '00000000-0000-0000-0000-000000000002',
    'commercial1@metalink.website',
    'commercial1',
    '$2a$10$placeholder_commercial1_password_hash', -- À remplacer par le hash du mot de passe
    'COMMERCIAL',
    true,
    true
),
(
    '00000000-0000-0000-0000-000000000003',
    'commercial2@metalink.website',
    'commercial2',
    '$2a$10$placeholder_commercial2_password_hash', -- À remplacer par le hash du mot de passe
    'COMMERCIAL',
    true,
    true
)
ON CONFLICT (id) DO NOTHING;

-- Profils commerciaux
INSERT INTO commercial_profiles (user_id, taux_commission)
VALUES 
    ('00000000-0000-0000-0000-000000000002', 10.00),
    ('00000000-0000-0000-0000-000000000003', 12.50)
ON CONFLICT (user_id) DO NOTHING;

-- ============================================
-- 3. USER SYSTÈME "FORMULAIRE" (non connectable)
-- ============================================
INSERT INTO users (id, email, username, password_hash, role, is_active, can_login)
VALUES (
    '00000000-0000-0000-0000-000000000004',
    'formulaire@metalink.website',
    'formulaire',
    '', -- Pas de mot de passe nécessaire (non connectable)
    'SYSTEM',
    true,
    false -- can_login = false
)
ON CONFLICT (id) DO NOTHING;

-- ============================================
-- NOTES
-- ============================================
-- L'ID du user "Formulaire" est: 00000000-0000-0000-0000-000000000004
-- Cette constante doit être utilisée dans le code pour attribuer les clients
-- créés via le formulaire public à ce user système.

