const AdminEnhancements = {
    
    showLoading(element, message = 'Chargement...') {
        if (!element) return;
        
        const loadingId = 'admin-loading-' + Date.now();
        const loading = document.createElement('div');
        loading.id = loadingId;
        loading.className = 'admin-loading-overlay';
        loading.innerHTML = `
            <div class="admin-loading-spinner">
                <div class="spinner-ring"></div>
                <div class="spinner-ring"></div>
                <div class="spinner-ring"></div>
            </div>
            <div class="admin-loading-text">${message}</div>
        `;
        
        element.style.position = 'relative';
        element.appendChild(loading);
        
        return loadingId;
    },
    
    hideLoading(element, loadingId) {
        if (!element) return;
        // Chercher par ID ou par classe
        let loading = null;
        if (loadingId) {
            loading = document.getElementById(loadingId);
        }
        if (!loading) {
            loading = element.querySelector('.admin-loading-overlay');
        }
        if (loading) {
            loading.style.opacity = '0';
            loading.style.pointerEvents = 'none';
            setTimeout(() => {
                if (loading && loading.parentNode) {
                    loading.remove();
                }
            }, 300);
        }
    },
    
    initKeyboardShortcuts() {
        document.addEventListener('keydown', (e) => {
            // Ctrl+K ou Cmd+K : Recherche globale
            if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
                e.preventDefault();
                this.openGlobalSearch();
            }
            
            // Échap : Fermer modals
            if (e.key === 'Escape') {
                const openModal = document.querySelector('.admin-modal-overlay[style*="flex"]');
                if (openModal) {
                    const modalId = openModal.id;
                    AdminFunctions.closeModal(modalId);
                }
            }
            
            // Navigation avec chiffres (1-5)
            if (e.key >= '1' && e.key <= '5' && !e.ctrlKey && !e.metaKey && !e.altKey) {
                const pages = ['dashboard', 'commerciaux', 'clients', 'contrats', 'parametres'];
                const pageIndex = parseInt(e.key) - 1;
                if (pages[pageIndex]) {
                    e.preventDefault();
                    const menuItem = document.querySelector(`[data-page="${pages[pageIndex]}"]`);
                    if (menuItem) menuItem.click();
                }
            }
        });
    },
    
    openGlobalSearch() {
        // Créer un modal de recherche globale
        const searchModal = document.createElement('div');
        searchModal.className = 'admin-modal-overlay';
        searchModal.style.display = 'flex';
        searchModal.innerHTML = `
            <div class="admin-modal-content" style="max-width: 600px;" onclick="event.stopPropagation()">
                <div class="admin-modal-header">
                    <h2 class="admin-modal-title">Recherche globale</h2>
                    <button class="admin-modal-close" onclick="this.closest('.admin-modal-overlay').remove()">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <line x1="18" y1="6" x2="6" y2="18"></line>
                            <line x1="6" y1="6" x2="18" y2="18"></line>
                        </svg>
                    </button>
                </div>
                <div style="padding: 1rem 0;">
                    <input type="text" id="globalSearchInput" class="admin-form-input" placeholder="Rechercher dans tous les éléments..." autofocus style="width: 100%;">
                    <div id="globalSearchResults" style="margin-top: 1.5rem; max-height: 400px; overflow-y: auto;"></div>
                </div>
            </div>
        `;
        
        document.body.appendChild(searchModal);
        
        const input = searchModal.querySelector('#globalSearchInput');
        const results = searchModal.querySelector('#globalSearchResults');
        
        let timeout;
        input.addEventListener('input', (e) => {
            clearTimeout(timeout);
            timeout = setTimeout(() => {
                this.performGlobalSearch(e.target.value, results);
            }, 300);
        });
        
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                searchModal.remove();
            }
        });
        
        searchModal.addEventListener('click', (e) => {
            if (e.target === searchModal) searchModal.remove();
        });
    },
    
    performGlobalSearch(term, resultsContainer) {
        if (!term.trim()) {
            resultsContainer.innerHTML = '<div style="text-align: center; padding: 2rem; color: rgba(20, 25, 35, 0.6);">Tapez pour rechercher...</div>';
            return;
        }
        
        const searchTerm = term.toLowerCase();
        const results = [];
        
        // Rechercher dans les clients
        const clients = AdminDataService.getAllClients();
        clients.forEach(client => {
            const searchable = `${client.nom} ${client.prenom} ${client.entreprise} ${client.email}`.toLowerCase();
            if (searchable.includes(searchTerm)) {
                results.push({
                    type: 'client',
                    title: client.entreprise || `${client.prenom} ${client.nom}`,
                    subtitle: client.email,
                    action: () => {
                        AdminFunctions.openClientModal(client.id);
                        document.querySelector('.admin-modal-overlay').remove();
                    }
                });
            }
        });
        
        // Rechercher dans les commerciaux
        const commerciaux = AdminDataService.getAllCommerciaux();
        commerciaux.forEach(commercial => {
            const searchable = `${commercial.nom} ${commercial.prenom} ${commercial.email}`.toLowerCase();
            if (searchable.includes(searchTerm)) {
                results.push({
                    type: 'commercial',
                    title: `${commercial.prenom ? commercial.prenom + ' ' : ''}${commercial.nom}`,
                    subtitle: commercial.email,
                    action: () => {
                        AdminFunctions.openEditCommercialModal(commercial.id);
                        document.querySelector('.admin-modal-overlay').remove();
                    }
                });
            }
        });
        
        // Afficher les résultats
        if (results.length === 0) {
            resultsContainer.innerHTML = '<div style="text-align: center; padding: 2rem; color: rgba(20, 25, 35, 0.6);">Aucun résultat trouvé</div>';
        } else {
            resultsContainer.innerHTML = results.map(result => `
                <div class="global-search-result" onclick="(${result.action.toString()})()" style="
                    padding: 1rem;
                    background: rgba(255, 255, 255, 0.2);
                    border-radius: 12px;
                    margin-bottom: 0.5rem;
                    cursor: pointer;
                    transition: all 0.2s ease;
                " onmouseover="this.style.background='rgba(255, 255, 255, 0.3)'" onmouseout="this.style.background='rgba(255, 255, 255, 0.2)'">
                    <div style="display: flex; align-items: center; gap: 0.75rem;">
                        <div style="
                            width: 32px;
                            height: 32px;
                            border-radius: 8px;
                            background: ${result.type === 'client' ? 'rgba(59, 130, 246, 0.2)' : 'rgba(34, 197, 94, 0.2)'};
                            display: flex;
                            align-items: center;
                            justify-content: center;
                        ">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                ${result.type === 'client' 
                                    ? '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle>'
                                    : '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path>'
                                }
                            </svg>
                        </div>
                        <div style="flex: 1;">
                            <div style="font-weight: 600; margin-bottom: 0.25rem; color: rgba(20, 25, 35, 0.95);">${result.title}</div>
                            <div style="font-size: 0.875rem; color: rgba(20, 25, 35, 0.6);">${result.subtitle}</div>
                        </div>
                    </div>
                </div>
            `).join('');
        }
    },
    
    
    initTooltips() {
        // Créer le conteneur de tooltip
        const tooltip = document.createElement('div');
        tooltip.id = 'admin-tooltip';
        tooltip.style.cssText = `
            position: absolute;
            background: rgba(20, 25, 35, 0.95);
            color: white;
            padding: 0.5rem 0.75rem;
            border-radius: 8px;
            font-size: 0.8125rem;
            pointer-events: none;
            z-index: 10003;
            opacity: 0;
            transition: opacity 0.2s ease;
            max-width: 200px;
            word-wrap: break-word;
        `;
        document.body.appendChild(tooltip);
        
        // Ajouter les tooltips aux éléments avec title
        document.addEventListener('mouseover', (e) => {
            const target = e.target.closest('[title]');
            if (target && target.title) {
                tooltip.textContent = target.title;
                tooltip.style.opacity = '1';
                this.positionTooltip(tooltip, e);
            }
        });
        
        document.addEventListener('mouseout', (e) => {
            if (e.target.closest('[title]')) {
                tooltip.style.opacity = '0';
            }
        });
        
        document.addEventListener('mousemove', (e) => {
            if (tooltip.style.opacity === '1') {
                this.positionTooltip(tooltip, e);
            }
        });
    },
    
    positionTooltip(tooltip, e) {
        const x = e.clientX + 10;
        const y = e.clientY + 10;
        tooltip.style.left = x + 'px';
        tooltip.style.top = y + 'px';
    },
    
    // ============================================
    // AMÉLIORATION DES TRANSITIONS
    // ============================================
    
    enhanceTransitions() {
        // Ajouter des transitions fluides aux sections
        const sections = document.querySelectorAll('.dashboard-section');
        sections.forEach(section => {
            section.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
        });
        
        // Améliorer les transitions des cartes
        const cards = document.querySelectorAll('.glass-card, .stat-card');
        cards.forEach(card => {
            card.style.transition = 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)';
        });
    },
    
    handleError(error, context = '') {
        console.error(`[Admin Error${context ? ' - ' + context : ''}]`, error);
        
        const message = error.message || 'Une erreur est survenue';
        AdminUtils.showNotification(
            `Erreur${context ? ' (' + context + ')' : ''}: ${message}`,
            'error',
            5000
        );
    },
    
    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    },
    
    throttle(func, limit) {
        let inThrottle;
        return function(...args) {
            if (!inThrottle) {
                func.apply(this, args);
                inThrottle = true;
                setTimeout(() => inThrottle = false, limit);
            }
        };
    },
    
    
    init() {
        // Initialiser les raccourcis clavier
        this.initKeyboardShortcuts();
        
        // Initialiser les tooltips
        this.initTooltips();
        
        // Améliorer les transitions
        this.enhanceTransitions();
        
        // Gestion globale des erreurs
        window.addEventListener('error', (e) => {
            this.handleError(e.error, 'Global');
        });
        
        // Gestion des promesses rejetées
        window.addEventListener('unhandledrejection', (e) => {
            this.handleError(e.reason, 'Promise');
        });
        
        // Admin Enhancements initialisés
    }
};

// Ajouter les styles CSS pour le loading
if (!document.getElementById('admin-enhancements-styles')) {
    const style = document.createElement('style');
    style.id = 'admin-enhancements-styles';
    style.textContent = `
        .admin-loading-overlay {
            position: absolute;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: rgba(255, 255, 255, 0.7);
            backdrop-filter: blur(4px);
            -webkit-backdrop-filter: blur(4px);
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            z-index: 1000;
            border-radius: inherit;
            transition: opacity 0.3s ease;
        }
        
        .admin-loading-spinner {
            display: flex;
            gap: 0.5rem;
            margin-bottom: 1rem;
        }
        
        .spinner-ring {
            width: 12px;
            height: 12px;
            border-radius: 50%;
            background: rgba(20, 25, 35, 0.6);
            animation: spinner-bounce 1.4s infinite ease-in-out both;
        }
        
        .spinner-ring:nth-child(1) {
            animation-delay: -0.32s;
        }
        
        .spinner-ring:nth-child(2) {
            animation-delay: -0.16s;
        }
        
        @keyframes spinner-bounce {
            0%, 80%, 100% {
                transform: scale(0);
            }
            40% {
                transform: scale(1);
            }
        }
        
        .admin-loading-text {
            font-size: 0.875rem;
            color: rgba(20, 25, 35, 0.7);
            font-weight: 500;
        }
        
        .global-search-result {
            transition: all 0.2s ease;
        }
        
        .global-search-result:hover {
            transform: translateX(4px);
        }
    `;
    document.head.appendChild(style);
}

