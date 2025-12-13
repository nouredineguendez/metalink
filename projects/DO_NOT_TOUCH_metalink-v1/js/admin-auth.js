/**
 * SERVICE D'AUTHENTIFICATION ADMIN - MetaLink
 * 
 * Gère l'authentification séparée pour l'espace admin
 * avec support du rôle ADMIN distinct des commerciaux
 */

const AdminAuth = {
    STORAGE_KEY: 'metalink_admin_session',
    ADMIN_CREDENTIALS: {
        email: 'admin@metalink.website',
        username: 'nono',
        password: '0000',
        role: 'ADMIN'
    },

    /**
     * Vérifier les identifiants admin
     */
    login(email, password) {
        if ((email === this.ADMIN_CREDENTIALS.email || email === this.ADMIN_CREDENTIALS.username) && 
            password === this.ADMIN_CREDENTIALS.password) {
            
            const session = {
                email: email,
                role: 'ADMIN',
                loginTime: new Date().toISOString(),
                authenticated: false // Pas encore validé par 2FA
            };
            
            localStorage.setItem(this.STORAGE_KEY, JSON.stringify(session));
            return { success: true, requires2FA: true };
        }
        
        return { success: false, error: 'Identifiants incorrects' };
    },

    /**
     * Vérifier si l'utilisateur est authentifié (après 2FA)
     * Accepte aussi le rôle depuis localStorage (compatibilité avec pro-login.html)
     */
    isAuthenticated() {
        // Vérifier le système admin existant
        const session = localStorage.getItem(this.STORAGE_KEY);
        if (session) {
            try {
                const sessionData = JSON.parse(session);
                if (sessionData.authenticated === true && sessionData.role === 'ADMIN') {
                    return true;
                }
            } catch (e) {
                // Erreur de parsing, ignorer
            }
        }
        
        // Vérifier le rôle dans localStorage (compatibilité avec pro-login.html)
        return localStorage.getItem('role') === 'ADMIN';
    },

    /**
     * Valider la session après 2FA
     */
    validateSession() {
        const session = localStorage.getItem(this.STORAGE_KEY);
        if (!session) return false;
        
        try {
            const sessionData = JSON.parse(session);
            sessionData.authenticated = true;
            sessionData.validatedAt = new Date().toISOString();
            localStorage.setItem(this.STORAGE_KEY, JSON.stringify(sessionData));
            return true;
        } catch (e) {
            return false;
        }
    },

    /**
     * Obtenir la session actuelle
     */
    getSession() {
        const session = localStorage.getItem(this.STORAGE_KEY);
        if (!session) return null;
        
        try {
            return JSON.parse(session);
        } catch (e) {
            return null;
        }
    },

    /**
     * Vérifier si l'utilisateur a le rôle ADMIN
     */
    isAdmin() {
        const session = this.getSession();
        return session && session.role === 'ADMIN' && session.authenticated === true;
    },

    /**
     * Déconnexion - nettoyage complet
     */
    logout() {
        // Nettoyer toutes les données de session admin
        localStorage.removeItem(this.STORAGE_KEY);
        localStorage.removeItem('admin_authenticated');
        localStorage.removeItem('admin_2fa_validated');
        localStorage.removeItem('metalink_2fa_code');
        localStorage.removeItem('role');
        localStorage.removeItem('userId');
        localStorage.removeItem('username');
    },

    /**
     * Protéger une route - rediriger si non authentifié
     */
    protectRoute() {
        if (!this.isAuthenticated()) {
            window.location.replace('pro-login.html');
            return false;
        }
        return true;
    }
};

