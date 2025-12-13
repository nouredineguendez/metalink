/**
 * SERVICE 2FA (Double Authentification) - MetaLink Admin
 * 
 * Gère la deuxième étape d'authentification pour l'admin
 * Version simple simulée, prête à être connectée à un vrai service 2FA
 */

const Admin2FA = {
    STORAGE_KEY: 'metalink_2fa_code',
    CODE_VALIDITY: 5 * 60 * 1000, // 5 minutes en millisecondes

    /**
     * Générer un code de vérification
     */
    generateCode() {
        // Générer un code à 6 chiffres
        const code = Math.floor(100000 + Math.random() * 900000).toString();
        
        const codeData = {
            code: code,
            expiresAt: Date.now() + this.CODE_VALIDITY,
            attempts: 0,
            maxAttempts: 5
        };
        
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(codeData));
        
        // En production, envoyer le code par email/SMS
        
        return code;
    },

    /**
     * Vérifier le code saisi
     */
    verifyCode(inputCode) {
        const codeDataStr = localStorage.getItem(this.STORAGE_KEY);
        if (!codeDataStr) {
            return { success: false, error: 'Aucun code en attente' };
        }
        
        try {
            const codeData = JSON.parse(codeDataStr);
            
            // Vérifier l'expiration
            if (Date.now() > codeData.expiresAt) {
                localStorage.removeItem(this.STORAGE_KEY);
                return { success: false, error: 'Code expiré. Veuillez en demander un nouveau.' };
            }
            
            // Vérifier les tentatives
            if (codeData.attempts >= codeData.maxAttempts) {
                localStorage.removeItem(this.STORAGE_KEY);
                return { success: false, error: 'Trop de tentatives. Veuillez vous reconnecter.' };
            }
            
            // Vérifier le code
            if (inputCode === codeData.code) {
                localStorage.removeItem(this.STORAGE_KEY);
                return { success: true };
            } else {
                codeData.attempts++;
                localStorage.setItem(this.STORAGE_KEY, JSON.stringify(codeData));
                const remaining = codeData.maxAttempts - codeData.attempts;
                return { 
                    success: false, 
                    error: `Code incorrect. ${remaining} tentative(s) restante(s).` 
                };
            }
        } catch (e) {
            return { success: false, error: 'Erreur de vérification' };
        }
    },

    /**
     * Obtenir le code actuel (pour développement)
     */
    getCurrentCode() {
        const codeDataStr = localStorage.getItem(this.STORAGE_KEY);
        if (!codeDataStr) return null;
        
        try {
            const codeData = JSON.parse(codeDataStr);
            if (Date.now() > codeData.expiresAt) {
                return null;
            }
            return codeData.code;
        } catch (e) {
            return null;
        }
    },

    /**
     * Vérifier si un code est en attente
     */
    hasPendingCode() {
        const codeDataStr = localStorage.getItem(this.STORAGE_KEY);
        if (!codeDataStr) return false;
        
        try {
            const codeData = JSON.parse(codeDataStr);
            return Date.now() <= codeData.expiresAt;
        } catch (e) {
            return false;
        }
    },

    /**
     * Nettoyer les codes expirés
     */
    cleanup() {
        const codeDataStr = localStorage.getItem(this.STORAGE_KEY);
        if (!codeDataStr) return;
        
        try {
            const codeData = JSON.parse(codeDataStr);
            if (Date.now() > codeData.expiresAt) {
                localStorage.removeItem(this.STORAGE_KEY);
            }
        } catch (e) {
            localStorage.removeItem(this.STORAGE_KEY);
        }
    }
};

// Nettoyer les codes expirés au chargement
if (typeof window !== 'undefined') {
    Admin2FA.cleanup();
}

