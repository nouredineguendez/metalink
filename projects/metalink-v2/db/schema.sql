-- ============================================
-- SCHÉMA DE BASE DE DONNÉES - MetaLink v2
-- ============================================

-- Table principale des utilisateurs
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    username VARCHAR(100) UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL CHECK (role IN ('ADMIN', 'COMMERCIAL', 'SYSTEM')),
    is_active BOOLEAN DEFAULT true,
    can_login BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Table des profils commerciaux
CREATE TABLE IF NOT EXISTS commercial_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    taux_commission DECIMAL(5,2) DEFAULT 0.00 CHECK (taux_commission >= 0 AND taux_commission <= 100),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id)
);

-- Table des clients
CREATE TABLE IF NOT EXISTS clients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    commercial_id UUID REFERENCES users(id) ON DELETE SET NULL,
    nom VARCHAR(255),
    prenom VARCHAR(255),
    email VARCHAR(255),
    telephone VARCHAR(50),
    entreprise VARCHAR(255),
    type_activite VARCHAR(255),
    type_projet VARCHAR(100) CHECK (type_projet IN ('creation', 'refonte', 'entretien')),
    statut VARCHAR(50) DEFAULT 'lead' CHECK (statut IN ('lead', 'rdv', 'proposition', 'signe', 'perdu')),
    source VARCHAR(50) DEFAULT 'commercial' CHECK (source IN ('form', 'commercial', 'import')),
    date_creation DATE DEFAULT CURRENT_DATE,
    notes_internes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Table des rendez-vous
CREATE TABLE IF NOT EXISTS appointments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    commercial_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type VARCHAR(100) DEFAULT 'Appel',
    date_heure TIMESTAMP WITH TIME ZONE NOT NULL,
    statut VARCHAR(50) DEFAULT 'planned' CHECK (statut IN ('planned', 'done', 'cancelled')),
    commentaire TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Table des contrats
CREATE TABLE IF NOT EXISTS contracts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    commercial_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    montant_total DECIMAL(10,2) NOT NULL DEFAULT 0.00 CHECK (montant_total >= 0),
    statut_contrat VARCHAR(50) DEFAULT 'brouillon' CHECK (statut_contrat IN ('brouillon', 'envoye', 'signe', 'annule')),
    date_envoi DATE,
    date_signature DATE,
    mode_paiement VARCHAR(100),
    lien_document TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Table des commissions
CREATE TABLE IF NOT EXISTS commissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    commercial_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    contrat_id UUID NOT NULL REFERENCES contracts(id) ON DELETE CASCADE,
    montant_commission DECIMAL(10,2) NOT NULL DEFAULT 0.00 CHECK (montant_commission >= 0),
    statut_paiement VARCHAR(50) DEFAULT 'en_attente' CHECK (statut_paiement IN ('en_attente', 'paye')),
    date_creation DATE DEFAULT CURRENT_DATE,
    date_paiement DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Table des événements clients (timeline/historique)
CREATE TABLE IF NOT EXISTS client_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type VARCHAR(50) NOT NULL CHECK (type IN ('lead_created', 'rdv_added', 'rdv_done', 'contract_created', 'contract_validated', 'contract_rejected', 'status_changed', 'note')),
    payload JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Table des documents
CREATE TABLE IF NOT EXISTS documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
    contract_id UUID REFERENCES contracts(id) ON DELETE CASCADE,
    uploaded_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    filename VARCHAR(255) NOT NULL,
    original_filename VARCHAR(255) NOT NULL,
    file_path TEXT NOT NULL,
    file_size BIGINT NOT NULL,
    mime_type VARCHAR(100) NOT NULL,
    type VARCHAR(50) DEFAULT 'other' CHECK (type IN ('devis', 'contrat', 'facture', 'autre', 'other')),
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Table des notifications
CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type VARCHAR(50) NOT NULL CHECK (type IN ('new_lead', 'new_contract_pending', 'contract_validated', 'contract_rejected')),
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    related_client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
    related_contract_id UUID REFERENCES contracts(id) ON DELETE CASCADE,
    read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Table des logs d'erreurs critiques
CREATE TABLE IF NOT EXISTS error_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    level VARCHAR(20) DEFAULT 'error' CHECK (level IN ('error', 'critical', 'warning')),
    route VARCHAR(255),
    method VARCHAR(10),
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    error_message TEXT NOT NULL,
    error_stack TEXT,
    request_body JSONB,
    ip_address VARCHAR(45),
    user_agent TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Table des stats d'usage (léger)
CREATE TABLE IF NOT EXISTS usage_stats (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    route VARCHAR(255) NOT NULL,
    method VARCHAR(10) NOT NULL,
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    user_role VARCHAR(20),
    status_code INTEGER,
    response_time_ms INTEGER,
    request_count INTEGER DEFAULT 1,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(date, route, method, user_role, status_code)
);

-- ============================================
-- INDEX POUR PERFORMANCE
-- ============================================

-- Index sur commercial_id (utilisé fréquemment)
CREATE INDEX IF NOT EXISTS idx_clients_commercial_id ON clients(commercial_id);
CREATE INDEX IF NOT EXISTS idx_appointments_commercial_id ON appointments(commercial_id);
CREATE INDEX IF NOT EXISTS idx_contracts_commercial_id ON contracts(commercial_id);
CREATE INDEX IF NOT EXISTS idx_commissions_commercial_id ON commissions(commercial_id);

-- Index sur statut (pour filtres)
CREATE INDEX IF NOT EXISTS idx_clients_statut ON clients(statut);
CREATE INDEX IF NOT EXISTS idx_contracts_statut ON contracts(statut_contrat);
CREATE INDEX IF NOT EXISTS idx_commissions_statut ON commissions(statut_paiement);

-- Index sur dates (pour requêtes temporelles)
CREATE INDEX IF NOT EXISTS idx_clients_date_creation ON clients(date_creation);
CREATE INDEX IF NOT EXISTS idx_appointments_date_heure ON appointments(date_heure);
CREATE INDEX IF NOT EXISTS idx_contracts_date_envoi ON contracts(date_envoi);
CREATE INDEX IF NOT EXISTS idx_contracts_date_signature ON contracts(date_signature);
CREATE INDEX IF NOT EXISTS idx_commissions_date_creation ON commissions(date_creation);
CREATE INDEX IF NOT EXISTS idx_commissions_date_paiement ON commissions(date_paiement);

-- Index pour la timeline (client_events)
CREATE INDEX IF NOT EXISTS idx_client_events_client_id ON client_events(client_id);
CREATE INDEX IF NOT EXISTS idx_client_events_user_id ON client_events(user_id);
CREATE INDEX IF NOT EXISTS idx_client_events_type ON client_events(type);
CREATE INDEX IF NOT EXISTS idx_client_events_created_at ON client_events(created_at);

-- Index pour les documents
CREATE INDEX IF NOT EXISTS idx_documents_client_id ON documents(client_id);
CREATE INDEX IF NOT EXISTS idx_documents_contract_id ON documents(contract_id);
CREATE INDEX IF NOT EXISTS idx_documents_uploaded_by ON documents(uploaded_by);
CREATE INDEX IF NOT EXISTS idx_documents_type ON documents(type);

-- Index pour les notifications
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications(read);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON notifications(created_at);
CREATE INDEX IF NOT EXISTS idx_notifications_type ON notifications(type);

-- Index pour les logs d'erreurs
CREATE INDEX IF NOT EXISTS idx_error_logs_level ON error_logs(level);
CREATE INDEX IF NOT EXISTS idx_error_logs_created_at ON error_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_error_logs_route ON error_logs(route);

-- Index pour les stats d'usage
CREATE INDEX IF NOT EXISTS idx_usage_stats_date ON usage_stats(date);
CREATE INDEX IF NOT EXISTS idx_usage_stats_route ON usage_stats(route);
CREATE INDEX IF NOT EXISTS idx_usage_stats_user_role ON usage_stats(user_role);

-- Index sur client_id (relations)
CREATE INDEX IF NOT EXISTS idx_appointments_client_id ON appointments(client_id);
CREATE INDEX IF NOT EXISTS idx_contracts_client_id ON contracts(client_id);

-- Index sur contrat_id (relations)
CREATE INDEX IF NOT EXISTS idx_commissions_contrat_id ON commissions(contrat_id);

-- Index sur email (recherche)
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_clients_email ON clients(email);

-- Index sur role (filtres utilisateurs)
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);

-- Index sur source (filtres clients)
CREATE INDEX IF NOT EXISTS idx_clients_source ON clients(source);

-- ============================================
-- TRIGGERS POUR updated_at
-- ============================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_commercial_profiles_updated_at BEFORE UPDATE ON commercial_profiles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_clients_updated_at BEFORE UPDATE ON clients
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_appointments_updated_at BEFORE UPDATE ON appointments
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_contracts_updated_at BEFORE UPDATE ON contracts
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_commissions_updated_at BEFORE UPDATE ON commissions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

