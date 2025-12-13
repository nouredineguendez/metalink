/**
 * UTILITAIRES ADMIN - MetaLink
 * Fonctions utilitaires pour améliorer l'ergonomie
 */

const AdminUtils = {
    // ============================================
    // SYSTÈME DE NOTIFICATIONS (TOAST)
    // ============================================
    
    showNotification(message, type = 'success', duration = 3000) {
        // Créer le conteneur s'il n'existe pas
        let container = document.getElementById('notification-container');
        if (!container) {
            container = document.createElement('div');
            container.id = 'notification-container';
            container.style.cssText = `
                position: fixed;
                top: 100px;
                right: 30px;
                z-index: 10001;
                display: flex;
                flex-direction: column;
                gap: 0.75rem;
                pointer-events: none;
            `;
            document.body.appendChild(container);
        }
        
        // Créer la notification
        const notification = document.createElement('div');
        const bgColors = {
            success: 'rgba(34, 197, 94, 0.9)',
            error: 'rgba(239, 68, 68, 0.9)',
            warning: 'rgba(251, 191, 36, 0.9)',
            info: 'rgba(59, 130, 246, 0.9)'
        };
        
        notification.style.cssText = `
            backdrop-filter: blur(22px) saturate(1.6);
            -webkit-backdrop-filter: blur(22px) saturate(1.6);
            background: ${bgColors[type] || bgColors.info};
            border: 1px solid rgba(255, 255, 255, 0.3);
            border-radius: 16px;
            padding: 1rem 1.5rem;
            color: white;
            font-size: 0.9375rem;
            font-weight: 500;
            box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
            pointer-events: auto;
            animation: slideInRight 0.3s ease;
            display: flex;
            align-items: center;
            gap: 0.75rem;
            min-width: 300px;
            max-width: 400px;
        `;
        
        // Icône selon le type
        const icons = {
            success: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"></polyline></svg>',
            error: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>',
            warning: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>',
            info: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>'
        };
        
        notification.innerHTML = `
            ${icons[type] || icons.info}
            <span style="flex: 1;">${message}</span>
            <button onclick="this.parentElement.remove()" style="background: transparent; border: none; color: white; cursor: pointer; padding: 0; width: 20px; height: 20px; display: flex; align-items: center; justify-content: center;">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <line x1="18" y1="6" x2="6" y2="18"></line>
                    <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
            </button>
        `;
        
        container.appendChild(notification);
        
        // Supprimer automatiquement
        setTimeout(() => {
            notification.style.animation = 'slideOutRight 0.3s ease';
            setTimeout(() => notification.remove(), 300);
        }, duration);
    },
    
    // ============================================
    // CONFIRMATION AMÉLIORÉE
    // ============================================
    
    async confirm(message, title = 'Confirmation') {
        return new Promise((resolve) => {
            const overlay = document.createElement('div');
            overlay.style.cssText = `
                position: fixed;
                top: 0;
                left: 0;
                right: 0;
                bottom: 0;
                background: rgba(0, 0, 0, 0.5);
                backdrop-filter: blur(8px);
                z-index: 10002;
                display: flex;
                align-items: center;
                justify-content: center;
                padding: 2rem;
            `;
            
            const modal = document.createElement('div');
            modal.style.cssText = `
                backdrop-filter: blur(22px) saturate(1.6);
                -webkit-backdrop-filter: blur(22px) saturate(1.6);
                background: rgba(205, 215, 228, 0.55);
                border: 1px solid rgba(255, 255, 255, 0.7);
                border-radius: 32px;
                padding: 2rem;
                box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
                max-width: 400px;
                width: 100%;
            `;
            
            modal.innerHTML = `
                <h3 style="font-size: 1.25rem; font-weight: 600; margin-bottom: 1rem; color: rgba(20, 25, 35, 0.95);">${title}</h3>
                <p style="margin-bottom: 2rem; color: rgba(20, 25, 35, 0.8); line-height: 1.5;">${message}</p>
                <div style="display: flex; gap: 1rem; justify-content: flex-end;">
                    <button class="admin-button-secondary" id="confirmCancel">Annuler</button>
                    <button class="admin-button-primary" id="confirmOk">Confirmer</button>
                </div>
            `;
            
            overlay.appendChild(modal);
            document.body.appendChild(overlay);
            
            const cleanup = () => {
                overlay.remove();
            };
            
            modal.querySelector('#confirmOk').onclick = () => {
                cleanup();
                resolve(true);
            };
            
            modal.querySelector('#confirmCancel').onclick = () => {
                cleanup();
                resolve(false);
            };
            
            overlay.onclick = (e) => {
                if (e.target === overlay) {
                    cleanup();
                    resolve(false);
                }
            };
        });
    },
    
    // ============================================
    // VALIDATION DE FORMULAIRE
    // ============================================
    
    validateForm(form) {
        const errors = [];
        const inputs = form.querySelectorAll('input[required], select[required], textarea[required]');
        
        inputs.forEach(input => {
            // Réinitialiser l'état d'erreur
            input.style.borderColor = '';
            const errorMsg = input.parentElement.querySelector('.error-message');
            if (errorMsg) errorMsg.remove();
            
            // Valider
            if (!input.value.trim()) {
                errors.push(`${input.previousElementSibling?.textContent || 'Ce champ'} est requis`);
                input.style.borderColor = 'rgba(239, 68, 68, 0.8)';
                
                const error = document.createElement('div');
                error.className = 'error-message';
                error.style.cssText = `
                    color: rgba(239, 68, 68, 0.9);
                    font-size: 0.8125rem;
                    margin-top: 0.25rem;
                `;
                error.textContent = 'Ce champ est requis';
                input.parentElement.appendChild(error);
            } else if (input.type === 'email' && !this.isValidEmail(input.value)) {
                errors.push('Email invalide');
                input.style.borderColor = 'rgba(239, 68, 68, 0.8)';
            }
        });
        
        return {
            isValid: errors.length === 0,
            errors
        };
    },
    
    isValidEmail(email) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    },
    
    // ============================================
    // RECHERCHE ET FILTRES
    // ============================================
    
    createSearchInput(placeholder, onSearch) {
        const searchContainer = document.createElement('div');
        searchContainer.style.cssText = `
            position: relative;
            width: 100%;
            margin: 0;
        `;
        
        const input = document.createElement('input');
        input.type = 'text';
        input.placeholder = placeholder;
        input.className = 'admin-form-input';
        input.style.cssText = `
            padding-left: 2.5rem;
            width: 100%;
            height: 36px;
            box-sizing: border-box;
        `;
        
        const icon = document.createElement('div');
        icon.style.cssText = `
            position: absolute;
            left: 1rem;
            top: 50%;
            transform: translateY(-50%);
            color: rgba(20, 25, 35, 0.6);
            pointer-events: none;
            display: flex;
            align-items: center;
        `;
        icon.innerHTML = `
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="11" cy="11" r="8"></circle>
                <path d="m21 21-4.35-4.35"></path>
            </svg>
        `;
        
        searchContainer.appendChild(icon);
        searchContainer.appendChild(input);
        
        let timeout;
        input.addEventListener('input', (e) => {
            clearTimeout(timeout);
            timeout = setTimeout(() => {
                onSearch(e.target.value);
            }, 300);
        });
        
        return searchContainer;
    },
    
    // ============================================
    // TRI DE TABLEAU
    // ============================================
    
    sortTable(tableBody, columnIndex, ascending = true) {
        const rows = Array.from(tableBody.querySelectorAll('tr'));
        const sorted = rows.sort((a, b) => {
            const aText = a.cells[columnIndex]?.textContent.trim() || '';
            const bText = b.cells[columnIndex]?.textContent.trim() || '';
            
            // Essayer de parser comme nombre
            const aNum = parseFloat(aText.replace(/[^\d.,-]/g, '').replace(',', '.'));
            const bNum = parseFloat(bText.replace(/[^\d.,-]/g, '').replace(',', '.'));
            
            if (!isNaN(aNum) && !isNaN(bNum)) {
                return ascending ? aNum - bNum : bNum - aNum;
            }
            
            return ascending ? aText.localeCompare(bText, 'fr') : bText.localeCompare(aText, 'fr');
        });
        
        sorted.forEach(row => tableBody.appendChild(row));
    },
    
    // ============================================
    // FORMATAGE
    // ============================================
    
    formatCurrency(amount) {
        return new Intl.NumberFormat('fr-FR', {
            style: 'currency',
            currency: 'EUR'
        }).format(amount);
    },
    
    formatDate(date) {
        if (!date) return '-';
        return new Date(date).toLocaleDateString('fr-FR', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    },
    
    formatDateTime(date) {
        if (!date) return '-';
        return new Date(date).toLocaleString('fr-FR', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }
};

// Ajouter les animations CSS si elles n'existent pas
if (!document.getElementById('admin-utils-styles')) {
    const style = document.createElement('style');
    style.id = 'admin-utils-styles';
    style.textContent = `
        @keyframes slideInRight {
            from {
                transform: translateX(100%);
                opacity: 0;
            }
            to {
                transform: translateX(0);
                opacity: 1;
            }
        }
        
        @keyframes slideOutRight {
            from {
                transform: translateX(0);
                opacity: 1;
            }
            to {
                transform: translateX(100%);
                opacity: 0;
            }
        }
    `;
    document.head.appendChild(style);
}

