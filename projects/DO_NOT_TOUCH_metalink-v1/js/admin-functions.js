/**
 * FONCTIONS ADMIN - MetaLink
 * Gère toutes les interactions et modals de l'interface admin
 */

const AdminFunctions = {
    // ============================================
    // MODALS
    // ============================================
    
    openModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.style.display = 'flex';
            document.body.style.overflow = 'hidden';
        }
    },
    
    closeModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.style.display = 'none';
            document.body.style.overflow = '';
        }
    },
    
    // Fermer modal en cliquant sur l'overlay
    setupModalOverlay(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.addEventListener('click', function(e) {
                if (e.target === modal) {
                    AdminFunctions.closeModal(modalId);
                }
            });
        }
    },
    
    // ============================================
    // COMMERCIAUX
    // ============================================
    
    openAddCommercialModal() {
        // Réinitialiser le formulaire
        const form = document.getElementById('addCommercialForm');
        const title = document.getElementById('addCommercialModalTitle');
        if (form) {
            form.reset();
            form.dataset.mode = 'add';
            form.dataset.commercialId = '';
        }
        if (title) {
            title.textContent = 'Ajouter un commercial';
        }
        AdminFunctions.openModal('addCommercialModal');
    },
    
    openEditCommercialModal(commercialId) {
        const commercial = AdminDataService.getCommercialById(commercialId);
        if (!commercial) {
            AdminUtils.showNotification('Commercial introuvable', 'error');
            return;
        }
        
        const form = document.getElementById('addCommercialForm');
        const title = document.getElementById('addCommercialModalTitle');
        if (form) {
            form.dataset.mode = 'edit';
            form.dataset.commercialId = commercialId;
            
            // Remplir le formulaire
            document.getElementById('commercialNom').value = commercial.nom || '';
            document.getElementById('commercialPrenom').value = commercial.prenom || '';
            document.getElementById('commercialEmail').value = commercial.email || '';
            document.getElementById('commercialTelephone').value = commercial.telephone || '';
            document.getElementById('commercialTaux').value = commercial.taux_commission || 15;
            document.getElementById('commercialActif').checked = commercial.actif !== false;
            document.getElementById('commercialLogin').value = commercial.login || '';
            document.getElementById('commercialPassword').value = '';
        }
        if (title) {
            title.textContent = 'Modifier un commercial';
        }
        
        AdminFunctions.openModal('addCommercialModal');
    },
    
    saveCommercial(e) {
        e.preventDefault();
        
        const form = e.target;
        const mode = form.dataset.mode || 'add';
        const commercialId = form.dataset.commercialId;
        
        const commercialData = {
            nom: document.getElementById('commercialNom').value.trim(),
            prenom: document.getElementById('commercialPrenom').value.trim(),
            email: document.getElementById('commercialEmail').value.trim(),
            telephone: document.getElementById('commercialTelephone').value.trim(),
            taux_commission: parseFloat(document.getElementById('commercialTaux').value) || 15,
            actif: document.getElementById('commercialActif').checked,
            login: document.getElementById('commercialLogin').value.trim()
        };
        
        // Validation améliorée
        const validation = AdminUtils.validateForm(form);
        if (!validation.isValid) {
            AdminUtils.showNotification('Veuillez corriger les erreurs dans le formulaire', 'error');
            return;
        }
        
        if (!commercialData.nom || !commercialData.email) {
            AdminUtils.showNotification('Le nom et l\'email sont obligatoires', 'error');
            return;
        }
        
        // Si nouveau mot de passe fourni
        const password = document.getElementById('commercialPassword').value.trim();
        if (password) {
            commercialData.password = password;
        }
        
        let result;
        if (mode === 'edit' && commercialId) {
            result = AdminDataService.updateCommercial(commercialId, commercialData);
            if (result) {
                AdminUtils.showNotification('Commercial modifié avec succès', 'success');
                AdminFunctions.closeModal('addCommercialModal');
                AdminFunctions.loadCommerciauxPage();
            } else {
                AdminUtils.showNotification('Erreur lors de la modification', 'error');
            }
        } else {
            // Générer un login si non fourni
            if (!commercialData.login) {
                commercialData.login = commercialData.email.split('@')[0];
            }
            // Mot de passe par défaut si création
            if (!password) {
                commercialData.password = '0000';
            }
            
            result = AdminDataService.createCommercial(commercialData);
            if (result) {
                AdminUtils.showNotification('Commercial ajouté avec succès', 'success');
                AdminFunctions.closeModal('addCommercialModal');
                AdminFunctions.loadCommerciauxPage();
            } else {
                AdminUtils.showNotification('Erreur lors de l\'ajout', 'error');
            }
        }
    },
    
    async deleteCommercial(commercialId) {
        const confirmed = await AdminUtils.confirm(
            'Êtes-vous sûr de vouloir supprimer ce commercial ? Cette action est irréversible.',
            'Supprimer un commercial'
        );
        
        if (!confirmed) return;
        
        const result = AdminDataService.deleteCommercial(commercialId);
        if (result) {
            AdminUtils.showNotification('Commercial supprimé avec succès', 'success');
            AdminFunctions.loadCommerciauxPage();
        } else {
            AdminUtils.showNotification('Erreur lors de la suppression', 'error');
        }
    },
    
    loadCommerciauxPage() {
        try {
            const commerciaux = AdminDataService.getAllCommerciaux();
            const tbody = document.querySelector('#commerciauxTableBody');
            const searchContainer = document.getElementById('commerciauxSearchContainer');
            
            if (!tbody) return;
            
            // Créer la barre de recherche si elle n'existe pas
            if (searchContainer && !searchContainer.querySelector('input')) {
                const searchInput = AdminUtils.createSearchInput('Rechercher un commercial...', (searchTerm) => {
                    AdminFunctions.filterCommerciaux(searchTerm);
                });
                searchContainer.appendChild(searchInput);
            }
            
            // Stocker tous les commerciaux pour le filtrage
            this.allCommerciaux = commerciaux;
            
            this.renderCommerciauxTable(commerciaux, tbody);
            
            // Mettre à jour les stats des cartes avec les IDs
            const totalCommerciauxEl = document.getElementById('adminTotalCommerciaux');
            const clientsAssignesEl = document.getElementById('adminClientsAssignes');
            const commissionsDuesEl = document.getElementById('adminCommissionsDues');
            
            if (totalCommerciauxEl) {
                totalCommerciauxEl.textContent = commerciaux.filter(c => c.actif).length;
            }
            
            if (clientsAssignesEl) {
                const allClients = AdminDataService.getAllClients();
                clientsAssignesEl.textContent = allClients.length;
            }
            
            if (commissionsDuesEl) {
                const allCommissions = AdminDataService.getAllCommissions();
                const commissionsEnAttente = allCommissions.filter(c => c.statut_paiement === 'en_attente');
                const totalCommissions = commissionsEnAttente.reduce((sum, c) => sum + (c.montant_commission || 0), 0);
                commissionsDuesEl.textContent = totalCommissions.toLocaleString('fr-FR') + ' €';
            }
        } catch (error) {
            AdminEnhancements.handleError(error, 'Commerciaux');
        }
    },
    
    filterCommerciaux(searchTerm) {
        const tbody = document.querySelector('#commerciauxTableBody');
        if (!tbody || !this.allCommerciaux) return;
        
        const term = searchTerm.toLowerCase().trim();
        let filtered = this.allCommerciaux;
        
        if (term) {
            filtered = this.allCommerciaux.filter(commercial => {
                const searchableText = `
                    ${commercial.nom} ${commercial.prenom} ${commercial.email} 
                    ${commercial.telephone}
                `.toLowerCase();
                return searchableText.includes(term);
            });
        }
        
        this.renderCommerciauxTable(filtered, tbody);
    },
    
    sortCommerciauxTable(columnIndex) {
        const tbody = document.querySelector('#commerciauxTableBody');
        if (!tbody) return;
        
        // Toggle ascending/descending
        const currentSort = tbody.dataset.sortColumn;
        const ascending = currentSort === String(columnIndex) ? tbody.dataset.sortAsc === 'true' : true;
        
        AdminUtils.sortTable(tbody, columnIndex, !ascending);
        
        tbody.dataset.sortColumn = columnIndex;
        tbody.dataset.sortAsc = !ascending;
    },
    
    renderCommerciauxTable(commerciaux, tbody) {
        tbody.innerHTML = commerciaux.map(commercial => {
            const clients = AdminDataService.getClientsByCommercial(commercial.id);
            const contrats = AdminDataService.getContratsByCommercial(commercial.id);
            const commissions = AdminDataService.getCommissionsByCommercial(commercial.id);
            const totalCommissions = commissions.reduce((sum, c) => sum + c.montant_commission, 0);
            
            return `
                <tr>
                    <td>${commercial.prenom ? commercial.prenom + ' ' : ''}${commercial.nom}</td>
                    <td>${commercial.email}</td>
                    <td>${commercial.telephone || '-'}</td>
                    <td>${clients.length}</td>
                    <td>${contrats.length}</td>
                    <td>${totalCommissions.toLocaleString('fr-FR')} €</td>
                    <td><span class="glass-badge">${commercial.actif ? 'Actif' : 'Inactif'}</span></td>
                    <td>
                        <button class="glass-button" style="padding: 0.5rem 1rem; font-size: 0.8125rem; margin-right: 0.5rem;" onclick="AdminFunctions.openEditCommercialModal(${commercial.id})">Modifier</button>
                        <button class="glass-button" style="padding: 0.5rem 1rem; font-size: 0.8125rem; background: rgba(239, 68, 68, 0.1); color: #DC2626;" onclick="AdminFunctions.deleteCommercial(${commercial.id})">Supprimer</button>
                    </td>
                </tr>
            `;
        }).join('');
        
        // Mettre à jour les stats
        const stats = AdminDataService.getStats();
        const totalCommerciauxCard = document.querySelector('#commerciaux .cards-grid .glass-card:first-child');
        if (totalCommerciauxCard) {
            totalCommerciauxCard.querySelector('div[style*="font-size: 2.5rem"]').textContent = commerciaux.length;
        }
    },
    
    // ============================================
    // CLIENTS
    // ============================================
    
    openClientModal(clientId) {
        const client = AdminDataService.getClientById(clientId);
        if (!client) {
            AdminUtils.showNotification('Client introuvable', 'error');
            return;
        }
        
        const modal = document.getElementById('clientModal');
        const form = document.getElementById('clientForm');
        
        if (form) {
            form.dataset.mode = 'view';
            form.dataset.clientId = clientId;
            
            // Remplir le formulaire
            document.getElementById('clientNom').value = client.nom || '';
            document.getElementById('clientPrenom').value = client.prenom || '';
            document.getElementById('clientEmail').value = client.email || '';
            document.getElementById('clientTelephone').value = client.telephone || '';
            document.getElementById('clientEntreprise').value = client.entreprise || '';
            document.getElementById('clientActivite').value = client.type_activite || '';
            document.getElementById('clientProjet').value = client.type_projet || '';
            document.getElementById('clientStatut').value = client.statut || 'prospect';
            document.getElementById('clientCommercial').value = client.commercial_id || '';
            document.getElementById('clientNotes').value = client.notes_internes || '';
            
            // Désactiver les champs en mode vue
            const inputs = form.querySelectorAll('input, select, textarea');
            inputs.forEach(input => input.disabled = true);
            
            // Afficher les contrats du client
            const contrats = AdminDataService.getContratsByClient(clientId);
            const contratsContainer = document.getElementById('clientContratsList');
            if (contratsContainer) {
                if (contrats.length === 0) {
                    contratsContainer.innerHTML = '<div style="text-align: center; padding: 2rem; color: rgba(20, 25, 35, 0.6);">Aucun contrat</div>';
                } else {
                    contratsContainer.innerHTML = contrats.map(contrat => `
                        <div style="padding: 1rem; background: rgba(255, 255, 255, 0.2); border-radius: 12px; margin-bottom: 0.5rem;">
                            <div style="display: flex; justify-content: space-between; align-items: center;">
                                <div>
                                    <div style="font-weight: 600; margin-bottom: 0.25rem;">Contrat #${contrat.id}</div>
                                    <div style="font-size: 0.875rem; color: rgba(20, 25, 35, 0.6);">${contrat.montant_total.toLocaleString('fr-FR')} € • ${new Date(contrat.date_signature || contrat.date_envoi).toLocaleDateString('fr-FR')}</div>
                                </div>
                                <span class="status-dot ${contrat.statut_contrat === 'signe' ? 'green' : contrat.statut_contrat === 'envoye' ? 'yellow' : 'red'}" title="${contrat.statut_contrat}"></span>
                            </div>
                        </div>
                    `).join('');
                }
            }
        }
        
        AdminFunctions.openModal('clientModal');
    },
    
    enableClientEdit() {
        const form = document.getElementById('clientForm');
        if (form) {
            form.dataset.mode = 'edit';
            const inputs = form.querySelectorAll('input, select, textarea');
            inputs.forEach(input => input.disabled = false);
            
            // Afficher le bouton Enregistrer
            const saveBtn = document.getElementById('saveClientBtn');
            if (saveBtn) saveBtn.style.display = 'inline-flex';
        }
    },
    
    saveClient(e) {
        e.preventDefault();
        
        const form = e.target;
        const clientId = form.dataset.clientId;
        
        if (!clientId) return;
        
        const clientData = {
            nom: document.getElementById('clientNom').value.trim(),
            prenom: document.getElementById('clientPrenom').value.trim(),
            email: document.getElementById('clientEmail').value.trim(),
            telephone: document.getElementById('clientTelephone').value.trim(),
            entreprise: document.getElementById('clientEntreprise').value.trim(),
            type_activite: document.getElementById('clientActivite').value.trim(),
            type_projet: document.getElementById('clientProjet').value.trim(),
            statut: document.getElementById('clientStatut').value,
            commercial_id: parseInt(document.getElementById('clientCommercial').value) || null,
            notes_internes: document.getElementById('clientNotes').value.trim()
        };
        
        // Validation
        const validation = AdminUtils.validateForm(form);
        if (!validation.isValid) {
            AdminUtils.showNotification('Veuillez corriger les erreurs dans le formulaire', 'error');
            return;
        }
        
        const result = AdminDataService.updateClient(clientId, clientData);
        if (result) {
            AdminUtils.showNotification('Client modifié avec succès', 'success');
            AdminFunctions.closeModal('clientModal');
            AdminFunctions.loadClientsPage();
        } else {
            AdminUtils.showNotification('Erreur lors de la modification', 'error');
        }
    },
    
    async deleteClient(clientId) {
        const confirmed = await AdminUtils.confirm(
            'Êtes-vous sûr de vouloir supprimer ce client ? Cette action est irréversible.',
            'Supprimer un client'
        );
        
        if (!confirmed) return;
        
        const result = AdminDataService.deleteClient(clientId);
        if (result) {
            AdminUtils.showNotification('Client supprimé avec succès', 'success');
            AdminFunctions.closeModal('clientModal');
            AdminFunctions.loadClientsPage();
        } else {
            AdminUtils.showNotification('Erreur lors de la suppression', 'error');
        }
    },
    
    openAddClientModal() {
        const form = document.getElementById('addClientForm');
        const title = document.getElementById('addClientModalTitle');
        if (form) {
            form.reset();
            form.dataset.mode = 'add';
            form.dataset.clientId = '';
            
            // Charger les commerciaux dans le select
            const commercialSelect = document.getElementById('clientCommercialId');
            if (commercialSelect) {
                const commerciaux = AdminDataService.getAllCommerciaux();
                commercialSelect.innerHTML = '<option value="">Aucun</option>' + commerciaux.map(c => 
                    `<option value="${c.id}">${c.prenom ? c.prenom + ' ' : ''}${c.nom}</option>`
                ).join('');
            }
        }
        if (title) {
            title.textContent = 'Ajouter un client';
        }
        AdminFunctions.openModal('addClientModal');
    },
    
    openEditClientModal(clientId) {
        const client = AdminDataService.getClientById(clientId);
        if (!client) {
            AdminUtils.showNotification('Client introuvable', 'error');
            return;
        }
        
        const form = document.getElementById('addClientForm');
        const title = document.getElementById('addClientModalTitle');
        if (form) {
            form.dataset.mode = 'edit';
            form.dataset.clientId = clientId;
            
            // Remplir le formulaire
            document.getElementById('clientNom').value = client.nom || '';
            document.getElementById('clientPrenom').value = client.prenom || '';
            document.getElementById('clientEntreprise').value = client.entreprise || '';
            document.getElementById('clientEmail').value = client.email || '';
            document.getElementById('clientTelephone').value = client.telephone || '';
            document.getElementById('clientTypeActivite').value = client.type_activite || '';
            document.getElementById('clientTypeProjet').value = client.type_projet || '';
            document.getElementById('clientStatut').value = client.statut || 'prospect';
            document.getElementById('clientNotes').value = client.notes_internes || '';
            
            // Charger les commerciaux dans le select
            const commercialSelect = document.getElementById('clientCommercialId');
            if (commercialSelect) {
                const commerciaux = AdminDataService.getAllCommerciaux();
                commercialSelect.innerHTML = '<option value="">Aucun</option>' + commerciaux.map(c => 
                    `<option value="${c.id}" ${c.id === client.commercial_id ? 'selected' : ''}>${c.prenom ? c.prenom + ' ' : ''}${c.nom}</option>`
                ).join('');
            }
        }
        if (title) {
            title.textContent = 'Modifier un client';
        }
        AdminFunctions.openModal('addClientModal');
    },
    
    saveNewClient(e) {
        e.preventDefault();
        
        const form = e.target;
        const mode = form.dataset.mode || 'add';
        const clientId = form.dataset.clientId;
        
        const clientData = {
            nom: document.getElementById('clientNom').value.trim(),
            prenom: document.getElementById('clientPrenom').value.trim(),
            entreprise: document.getElementById('clientEntreprise').value.trim(),
            email: document.getElementById('clientEmail').value.trim(),
            telephone: document.getElementById('clientTelephone').value.trim(),
            type_activite: document.getElementById('clientTypeActivite').value.trim(),
            type_projet: document.getElementById('clientTypeProjet').value.trim(),
            statut: document.getElementById('clientStatut').value,
            notes_internes: document.getElementById('clientNotes').value.trim(),
            commercial_id: document.getElementById('clientCommercialId').value ? parseInt(document.getElementById('clientCommercialId').value) : null
        };
        
        if (!clientData.nom || !clientData.email) {
            AdminUtils.showNotification('Le nom et l\'email sont obligatoires', 'error');
            return;
        }
        
        let result;
        if (mode === 'edit' && clientId) {
            result = AdminDataService.updateClient(clientId, clientData);
            if (result) {
                AdminUtils.showNotification('Client modifié avec succès', 'success');
                AdminFunctions.closeModal('addClientModal');
                AdminFunctions.loadClientsPage();
            } else {
                AdminUtils.showNotification('Erreur lors de la modification', 'error');
            }
        } else {
            result = AdminDataService.createClient(clientData);
            if (result) {
                AdminUtils.showNotification('Client ajouté avec succès', 'success');
                AdminFunctions.closeModal('addClientModal');
                AdminFunctions.loadClientsPage();
            } else {
                AdminUtils.showNotification('Erreur lors de l\'ajout', 'error');
            }
        }
    },
    
    openAddContratModal() {
        const form = document.getElementById('addContratForm');
        const title = document.getElementById('addContratModalTitle');
        if (form) {
            form.reset();
            form.dataset.mode = 'add';
            form.dataset.contratId = '';
            
            // Charger les clients dans le select
            const clientSelect = document.getElementById('contratClientId');
            if (clientSelect) {
                const clients = AdminDataService.getAllClients();
                clientSelect.innerHTML = '<option value="">Sélectionner un client</option>' + clients.map(c => 
                    `<option value="${c.id}">${c.entreprise || `${c.prenom || ''} ${c.nom}`.trim()}</option>`
                ).join('');
            }
            
            // Charger les commerciaux dans le select
            const commercialSelect = document.getElementById('contratCommercialId');
            if (commercialSelect) {
                const commerciaux = AdminDataService.getAllCommerciaux();
                commercialSelect.innerHTML = '<option value="">Sélectionner un commercial</option>' + commerciaux.map(c => 
                    `<option value="${c.id}">${c.prenom ? c.prenom + ' ' : ''}${c.nom}</option>`
                ).join('');
            }
        }
        if (title) {
            title.textContent = 'Ajouter un contrat';
        }
        AdminFunctions.openModal('addContratModal');
    },
    
    openEditContratModal(contratId) {
        const contrat = AdminDataService.getContratById(contratId);
        if (!contrat) {
            AdminUtils.showNotification('Contrat introuvable', 'error');
            return;
        }
        
        const form = document.getElementById('addContratForm');
        const title = document.getElementById('addContratModalTitle');
        if (form) {
            form.dataset.mode = 'edit';
            form.dataset.contratId = contratId;
            
            // Remplir le formulaire
            document.getElementById('contratMontant').value = contrat.montant_total || '';
            document.getElementById('contratStatut').value = contrat.statut_contrat || 'brouillon';
            document.getElementById('contratDateEnvoi').value = contrat.date_envoi || '';
            document.getElementById('contratDateSignature').value = contrat.date_signature || '';
            document.getElementById('contratDescription').value = contrat.description || '';
            
            // Charger les clients dans le select
            const clientSelect = document.getElementById('contratClientId');
            if (clientSelect) {
                const clients = AdminDataService.getAllClients();
                clientSelect.innerHTML = '<option value="">Sélectionner un client</option>' + clients.map(c => 
                    `<option value="${c.id}" ${c.id === contrat.client_id ? 'selected' : ''}>${c.entreprise || `${c.prenom || ''} ${c.nom}`.trim()}</option>`
                ).join('');
            }
            
            // Charger les commerciaux dans le select
            const commercialSelect = document.getElementById('contratCommercialId');
            if (commercialSelect) {
                const commerciaux = AdminDataService.getAllCommerciaux();
                commercialSelect.innerHTML = '<option value="">Sélectionner un commercial</option>' + commerciaux.map(c => 
                    `<option value="${c.id}" ${c.id === contrat.commercial_id ? 'selected' : ''}>${c.prenom ? c.prenom + ' ' : ''}${c.nom}</option>`
                ).join('');
            }
        }
        if (title) {
            title.textContent = 'Modifier un contrat';
        }
        AdminFunctions.openModal('addContratModal');
    },
    
    saveContrat(e) {
        e.preventDefault();
        
        const form = e.target;
        const mode = form.dataset.mode || 'add';
        const contratId = form.dataset.contratId;
        
        const contratData = {
            client_id: parseInt(document.getElementById('contratClientId').value),
            commercial_id: parseInt(document.getElementById('contratCommercialId').value),
            montant_total: parseFloat(document.getElementById('contratMontant').value) || 0,
            statut_contrat: document.getElementById('contratStatut').value,
            date_envoi: document.getElementById('contratDateEnvoi').value || null,
            date_signature: document.getElementById('contratDateSignature').value || null,
            description: document.getElementById('contratDescription').value.trim()
        };
        
        if (!contratData.client_id || !contratData.commercial_id || !contratData.montant_total) {
            AdminUtils.showNotification('Le client, le commercial et le montant sont obligatoires', 'error');
            return;
        }
        
        let result;
        if (mode === 'edit' && contratId) {
            result = AdminDataService.updateContrat(contratId, contratData);
            if (result) {
                AdminUtils.showNotification('Contrat modifié avec succès', 'success');
                AdminFunctions.closeModal('addContratModal');
                AdminFunctions.loadContratsPage();
            } else {
                AdminUtils.showNotification('Erreur lors de la modification', 'error');
            }
        } else {
            result = AdminDataService.createContrat(contratData);
            if (result) {
                AdminUtils.showNotification('Contrat ajouté avec succès', 'success');
                AdminFunctions.closeModal('addContratModal');
                AdminFunctions.loadContratsPage();
            } else {
                AdminUtils.showNotification('Erreur lors de l\'ajout', 'error');
            }
        }
    },
    
    async deleteContrat(contratId) {
        const confirmed = await AdminUtils.confirm(
            'Êtes-vous sûr de vouloir supprimer ce contrat ? Cette action est irréversible.',
            'Supprimer un contrat'
        );
        
        if (!confirmed) return;
        
        const result = AdminDataService.deleteContrat(contratId);
        if (result) {
            AdminUtils.showNotification('Contrat supprimé avec succès', 'success');
            AdminFunctions.loadContratsPage();
        } else {
            AdminUtils.showNotification('Erreur lors de la suppression', 'error');
        }
    },
    
    loadClientsPage() {
        try {
            const clients = AdminDataService.getAllClients();
            const tbody = document.querySelector('#clientsTableBody');
            const searchContainer = document.getElementById('clientsSearchContainer');
            
            if (!tbody) return;
            
            // Créer la barre de recherche si elle n'existe pas
            if (searchContainer && !searchContainer.querySelector('input')) {
                const searchInput = AdminUtils.createSearchInput('Rechercher un client...', (searchTerm) => {
                    AdminFunctions.filterClients(searchTerm);
                });
                searchContainer.appendChild(searchInput);
            }
            
            // Stocker tous les clients pour le filtrage
            this.allClients = clients;
            
            // Limiter à 3 clients pour l'affichage initial
            const displayClients = clients.slice(0, 3);
            
            this.renderClientsTable(displayClients, tbody);
            
            // Mettre à jour les statistiques avec les IDs
            const totalClientsEl = document.getElementById('adminTotalClients');
            const prospectsEl = document.getElementById('adminProspects');
            const contratsSignesEl = document.getElementById('adminContratsSignes');
            
            if (totalClientsEl) {
                totalClientsEl.textContent = clients.length;
            }
            
            if (prospectsEl) {
                const prospects = clients.filter(c => c.statut === 'prospect').length;
                prospectsEl.textContent = prospects;
            }
            
            if (contratsSignesEl) {
                const signes = clients.filter(c => c.statut === 'signe').length;
                contratsSignesEl.textContent = signes;
            }
            
        } catch (error) {
            AdminEnhancements.handleError(error, 'Clients');
        }
    },
    
    filterClients(searchTerm) {
        const tbody = document.querySelector('#clientsTableBody');
        if (!tbody || !this.allClients) return;
        
        const term = searchTerm.toLowerCase().trim();
        let filtered = this.allClients;
        
        if (term) {
            filtered = this.allClients.filter(client => {
                const commercial = AdminDataService.getCommercialById(client.commercial_id);
                const commercialName = commercial ? (commercial.prenom ? commercial.prenom + ' ' : '') + commercial.nom : '';
                const searchableText = `
                    ${client.nom} ${client.prenom} ${client.entreprise} 
                    ${client.email} ${client.telephone} ${client.type_projet}
                    ${commercialName}
                `.toLowerCase();
                return searchableText.includes(term);
            });
        }
        
        // Si recherche active, afficher tous les résultats, sinon limiter à 3
        const displayClients = term ? filtered : filtered.slice(0, 3);
        this.renderClientsTable(displayClients, tbody);
        
        // Afficher un message si aucun résultat
        if (term && filtered.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="7" style="text-align: center; padding: 2rem; color: rgba(20, 25, 35, 0.6);">
                        Aucun client trouvé pour "${searchTerm}"
                    </td>
                </tr>
            `;
        }
    },
    
    renderClientsTable(clients, tbody) {
        tbody.innerHTML = clients.map(client => {
            const commercial = AdminDataService.getCommercialById(client.commercial_id);
            const statutLabels = {
                'prospect': 'Prospect',
                'en_cours': 'En cours',
                'signe': 'Signé',
                'perdu': 'Perdu'
            };
            const statutColors = {
                'prospect': 'yellow',
                'en_cours': 'blue',
                'signe': 'green',
                'perdu': 'red'
            };
            
            return `
                <tr style="cursor: pointer;" onclick="AdminFunctions.openClientModal(${client.id})">
                    <td><strong>${client.entreprise || `${client.prenom} ${client.nom}`}</strong></td>
                    <td>${client.prenom ? client.prenom + ' ' : ''}${client.nom}<br><span style="font-size: 0.75rem; color: rgba(20, 25, 35, 0.6);">${client.email}</span></td>
                    <td>${commercial ? (commercial.prenom ? commercial.prenom + ' ' : '') + commercial.nom : '-'}</td>
                    <td>${client.type_projet || '-'}</td>
                    <td><span class="status-dot ${statutColors[client.statut] || 'yellow'}" title="${statutLabels[client.statut] || client.statut}"></span></td>
                    <td>${new Date(client.date_creation).toLocaleDateString('fr-FR')}</td>
                    <td>
                        <button class="glass-button" style="padding: 0.5rem 1rem; font-size: 0.8125rem;" onclick="event.stopPropagation(); AdminFunctions.openClientModal(${client.id})">Voir</button>
                    </td>
                </tr>
            `;
        }).join('');
    },
    
    // ============================================
    // CONTRATS & COMMISSIONS
    // ============================================
    
    async markCommissionAsPaid(commissionId) {
        const confirmed = await AdminUtils.confirm(
            'Marquer cette commission comme payée ?',
            'Confirmer le paiement'
        );
        
        if (!confirmed) return;
        
        const result = AdminDataService.markCommissionAsPaid(commissionId);
        if (result) {
            AdminUtils.showNotification('Commission marquée comme payée', 'success');
            AdminFunctions.loadContratsPage();
        } else {
            AdminUtils.showNotification('Erreur lors de la mise à jour', 'error');
        }
    },
    
    loadContratsPage() {
        try {
            const contrats = AdminDataService.getAllContrats();
            const commissions = AdminDataService.getAllCommissions();
            
            // Tableau des contrats
            const contratsTbody = document.querySelector('#contratsTableBody');
            if (contratsTbody) {
                contratsTbody.innerHTML = contrats.map(contrat => {
                    const client = AdminDataService.getClientById(contrat.client_id);
                    const commercial = AdminDataService.getCommercialById(contrat.commercial_id);
                    const statutColors = {
                        'signe': 'green',
                        'envoye': 'yellow',
                        'brouillon': 'red',
                        'annule': 'red'
                    };
                    
                    return `
                        <tr>
                            <td>${client ? (client.entreprise || `${client.prenom || ''} ${client.nom}`.trim()) : '-'}</td>
                            <td>${commercial ? (commercial.prenom ? commercial.prenom + ' ' : '') + commercial.nom : '-'}</td>
                            <td>${contrat.montant_total.toLocaleString('fr-FR')} €</td>
                            <td><span class="status-dot ${statutColors[contrat.statut_contrat] || 'yellow'}" title="${contrat.statut_contrat}"></span></td>
                            <td>${contrat.date_signature ? new Date(contrat.date_signature).toLocaleDateString('fr-FR') : '-'}</td>
                            <td>
                                <div style="display: flex; gap: 0.5rem; align-items: center;">
                                    <button class="glass-button" style="padding: 0.5rem 1rem; font-size: 0.8125rem;" onclick="AdminFunctions.openEditContratModal(${contrat.id})" title="Modifier">
                                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 14px; height: 14px; display: inline-block; vertical-align: middle;">
                                            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                                            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                                        </svg>
                                    </button>
                                    <button class="glass-button" style="padding: 0.5rem 1rem; font-size: 0.8125rem; background: rgba(239, 68, 68, 0.2); border-color: rgba(239, 68, 68, 0.3);" onclick="AdminFunctions.deleteContrat(${contrat.id})" title="Supprimer">
                                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 14px; height: 14px; display: inline-block; vertical-align: middle;">
                                            <polyline points="3 6 5 6 21 6"></polyline>
                                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                                        </svg>
                                    </button>
                                </div>
                            </td>
                        </tr>
                    `;
                }).join('');
            }
            
            // Tableau des commissions
            const commissionsTbody = document.querySelector('#commissionsTableBody');
            if (commissionsTbody) {
                commissionsTbody.innerHTML = commissions.map(commission => {
                    const commercial = AdminDataService.getCommercialById(commission.commercial_id);
                    const contrat = AdminDataService.getContratById(commission.contrat_id);
                    const statutColors = {
                        'paye': 'green',
                        'en_attente': 'yellow',
                        'en_litige': 'red'
                    };
                    
                    return `
                        <tr>
                            <td>${commercial ? (commercial.prenom ? commercial.prenom + ' ' : '') + commercial.nom : '-'}</td>
                            <td>${contrat ? `Contrat #${contrat.id}` : '-'}</td>
                            <td>${commission.montant_commission.toLocaleString('fr-FR')} €</td>
                            <td><span class="status-dot ${statutColors[commission.statut_paiement] || 'yellow'}" title="${commission.statut_paiement}"></span></td>
                            <td>
                                ${commission.statut_paiement !== 'paye' ? 
                                    `<button class="glass-button" style="padding: 0.5rem 1rem; font-size: 0.8125rem;" onclick="AdminFunctions.markCommissionAsPaid(${commission.id})">Marquer payé</button>` 
                                    : 'Payé'
                                }
                            </td>
                        </tr>
                    `;
                }).join('');
            }
            
            // Mettre à jour les statistiques avec les IDs
            const contratsSignesSectionEl = document.getElementById('adminContratsSignesSection');
            const commissionsAVerserEl = document.getElementById('adminCommissionsAVerser');
            const commissionsPayeesEl = document.getElementById('adminCommissionsPayees');
            
            if (contratsSignesSectionEl) {
                const now = new Date();
                const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
                const contratsCeMois = contrats.filter(c => {
                    if (!c.date_signature) return false;
                    const dateSignature = new Date(c.date_signature);
                    return dateSignature >= firstDayOfMonth && c.statut_contrat === 'signe';
                }).length;
                contratsSignesSectionEl.textContent = contratsCeMois;
            }
            
            if (commissionsAVerserEl) {
                const commissionsEnAttente = commissions.filter(c => c.statut_paiement === 'en_attente');
                const totalCommissions = commissionsEnAttente.reduce((sum, c) => sum + (c.montant_commission || 0), 0);
                commissionsAVerserEl.textContent = totalCommissions.toLocaleString('fr-FR') + ' €';
            }
            
            if (commissionsPayeesEl) {
                const now = new Date();
                const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
                const commissionsPayeesCeMois = commissions.filter(c => {
                    if (c.statut_paiement !== 'paye' || !c.date_paiement) return false;
                    const datePaiement = new Date(c.date_paiement);
                    return datePaiement >= firstDayOfMonth;
                });
                const totalPayees = commissionsPayeesCeMois.reduce((sum, c) => sum + (c.montant_commission || 0), 0);
                commissionsPayeesEl.textContent = totalPayees.toLocaleString('fr-FR') + ' €';
            }
        } catch (error) {
            AdminEnhancements.handleError(error, 'Contrats');
        }
    },
    
    // ============================================
    // DASHBOARD
    // ============================================
    
    loadDashboard() {
        try {
            const stats = AdminDataService.getStats();
            const clients = AdminDataService.getAllClients();
            
            // Mettre à jour les cartes de stats avec les IDs
            const caTotalEl = document.getElementById('adminCaTotal');
            const clientsActifsEl = document.getElementById('adminClientsActifs');
            const nouveauxClientsEl = document.getElementById('adminNouveauxClients');
            const contratsEnCoursEl = document.getElementById('adminContratsEnCours');
            const contratsValidesEl = document.getElementById('adminContratsValides');
            const tauxConversionEl = document.getElementById('adminTauxConversion');
            
            if (caTotalEl) caTotalEl.textContent = stats.ca_total.toLocaleString('fr-FR') + ' €';
            if (clientsActifsEl) clientsActifsEl.textContent = stats.total_clients;
            
            // Nouveaux clients (30 derniers jours)
            const thirtyDaysAgo = new Date();
            thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
            const newClients = clients.filter(c => new Date(c.date_creation) >= thirtyDaysAgo).length;
            if (nouveauxClientsEl) nouveauxClientsEl.textContent = newClients;
            
            // Contrats en cours
            const contratsEnCours = AdminDataService.getAllContrats().filter(c => c.statut_contrat === 'envoye' || c.statut_contrat === 'brouillon').length;
            if (contratsEnCoursEl) contratsEnCoursEl.textContent = contratsEnCours;
            
            // Contrats validés
            if (contratsValidesEl) contratsValidesEl.textContent = stats.contrats_signes_mois;
            
            // Taux de conversion
            const totalClients = clients.length;
            const clientsSignes = clients.filter(c => c.statut === 'signe').length;
            const tauxConversion = totalClients > 0 ? Math.round((clientsSignes / totalClients) * 100) : 0;
            if (tauxConversionEl) tauxConversionEl.textContent = tauxConversion + '%';
            
            // Mettre à jour la liste des derniers clients
            const lastClients = [...clients].sort((a, b) => new Date(b.date_creation) - new Date(a.date_creation)).slice(0, 4);
            const lastClientsList = document.querySelector('.last-clients-list');
            if (lastClientsList) {
                lastClientsList.innerHTML = lastClients.map(client => {
                    const commercial = AdminDataService.getCommercialById(client.commercial_id);
                    const timeAgo = AdminFunctions.getTimeAgo(new Date(client.date_creation));
                    
                    return `
                        <div class="last-client-item" style="cursor: pointer;" onclick="AdminFunctions.openClientModal(${client.id})">
                            <div class="last-client-info">
                                <div class="last-client-name">${client.entreprise || `${client.prenom} ${client.nom}`}</div>
                                <div class="last-client-details">${commercial ? commercial.nom : '-'} • ${client.type_projet || ''}</div>
                            </div>
                            <div class="last-client-date">${timeAgo}</div>
                        </div>
                    `;
                }).join('');
            }
        } catch (error) {
            AdminEnhancements.handleError(error, 'Dashboard');
        }
    },
    
    getTimeAgo(date) {
        const now = new Date();
        const diff = now - date;
        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        const hours = Math.floor(diff / (1000 * 60 * 60));
        const minutes = Math.floor(diff / (1000 * 60));
        
        if (days > 0) return `Il y a ${days}j`;
        if (hours > 0) return `Il y a ${hours}h`;
        if (minutes > 0) return `Il y a ${minutes}min`;
        return 'À l\'instant';
    },
    
    // ============================================
    // MODALS LISTES COMPLÈTES
    // ============================================
    
    openAllClientsModal() {
        const clients = AdminDataService.getAllClients();
        const tbody = document.getElementById('allClientsTableBody');
        
        if (!tbody) return;
        
        const statutLabels = {
            'prospect': 'Prospect',
            'en_cours': 'En cours',
            'signe': 'Signé',
            'perdu': 'Perdu'
        };
        const statutColors = {
            'prospect': 'yellow',
            'en_cours': 'blue',
            'signe': 'green',
            'perdu': 'red'
        };
        
        tbody.innerHTML = clients.map(client => {
            const commercial = AdminDataService.getCommercialById(client.commercial_id);
            return `
                <tr style="cursor: pointer;" onclick="AdminFunctions.openClientModal(${client.id})">
                    <td><strong>${client.entreprise || `${client.prenom} ${client.nom}`}</strong></td>
                    <td>${client.prenom ? client.prenom + ' ' : ''}${client.nom}<br><span style="font-size: 0.75rem; color: rgba(20, 25, 35, 0.6);">${client.email}</span></td>
                    <td>${commercial ? (commercial.prenom ? commercial.prenom + ' ' : '') + commercial.nom : '-'}</td>
                    <td>${client.type_projet || '-'}</td>
                    <td><span class="status-dot ${statutColors[client.statut] || 'yellow'}" title="${statutLabels[client.statut] || client.statut}"></span></td>
                    <td>${new Date(client.date_creation).toLocaleDateString('fr-FR')}</td>
                    <td>
                        <button class="glass-button" style="padding: 0.5rem 1rem; font-size: 0.8125rem;" onclick="event.stopPropagation(); AdminFunctions.openClientModal(${client.id})">Voir</button>
                    </td>
                </tr>
            `;
        }).join('');
        
        AdminFunctions.openModal('allClientsModal');
    },
    
    openAllContratsModal() {
        const contrats = AdminDataService.getAllContrats();
        const tbody = document.getElementById('allContratsTableBody');
        
        if (!tbody) return;
        
        const statutColors = {
            'signe': 'green',
            'envoye': 'yellow',
            'brouillon': 'red',
            'annule': 'red'
        };
        
        tbody.innerHTML = contrats.map(contrat => {
            const client = AdminDataService.getClientById(contrat.client_id);
            const commercial = AdminDataService.getCommercialById(contrat.commercial_id);
            return `
                <tr>
                    <td>${client ? (client.entreprise || `${client.prenom} ${client.nom}`) : '-'}</td>
                    <td>${commercial ? (commercial.prenom ? commercial.prenom + ' ' : '') + commercial.nom : '-'}</td>
                    <td>${contrat.montant_total.toLocaleString('fr-FR')} €</td>
                    <td><span class="status-dot ${statutColors[contrat.statut_contrat] || 'yellow'}" title="${contrat.statut_contrat}"></span></td>
                    <td>${contrat.date_signature ? new Date(contrat.date_signature).toLocaleDateString('fr-FR') : '-'}</td>
                    <td>${contrat.date_envoi ? new Date(contrat.date_envoi).toLocaleDateString('fr-FR') : '-'}</td>
                </tr>
            `;
        }).join('');
        
        AdminFunctions.openModal('allContratsModal');
    },
    
    openAllCommissionsModal() {
        const commissions = AdminDataService.getAllCommissions();
        const tbody = document.getElementById('allCommissionsTableBody');
        
        if (!tbody) return;
        
        const statutColors = {
            'paye': 'green',
            'en_attente': 'yellow',
            'en_litige': 'red'
        };
        
        tbody.innerHTML = commissions.map(commission => {
            const commercial = AdminDataService.getCommercialById(commission.commercial_id);
            const contrat = AdminDataService.getContratById(commission.contrat_id);
            return `
                <tr>
                    <td>${commercial ? (commercial.prenom ? commercial.prenom + ' ' : '') + commercial.nom : '-'}</td>
                    <td>${contrat ? `Contrat #${contrat.id} - ${contrat.montant_total.toLocaleString('fr-FR')} €` : '-'}</td>
                    <td>${commission.montant_commission.toLocaleString('fr-FR')} €</td>
                    <td><span class="status-dot ${statutColors[commission.statut_paiement] || 'yellow'}" title="${commission.statut_paiement}"></span></td>
                    <td>${new Date(commission.date_creation).toLocaleDateString('fr-FR')}</td>
                    <td>${commission.date_paiement ? new Date(commission.date_paiement).toLocaleDateString('fr-FR') : '-'}</td>
                    <td>
                        ${commission.statut_paiement !== 'paye' ? 
                            `<button class="glass-button" style="padding: 0.5rem 1rem; font-size: 0.8125rem;" onclick="AdminFunctions.markCommissionAsPaid(${commission.id}); AdminFunctions.openAllCommissionsModal();">Marquer payé</button>` 
                            : 'Payé'
                        }
                    </td>
                </tr>
            `;
        }).join('');
        
        AdminFunctions.openModal('allCommissionsModal');
    },
    
    // ============================================
    // INITIALISATION
    // ============================================
    
    init() {
        // Initialiser les modals
        AdminFunctions.setupModalOverlay('addCommercialModal');
        AdminFunctions.setupModalOverlay('addClientModal');
        AdminFunctions.setupModalOverlay('addContratModal');
        AdminFunctions.setupModalOverlay('clientModal');
        AdminFunctions.setupModalOverlay('allClientsModal');
        AdminFunctions.setupModalOverlay('allContratsModal');
        AdminFunctions.setupModalOverlay('allCommissionsModal');
        
        // Fonction pour charger les sections
        const loadSection = (sectionId) => {
            try {
                if (sectionId === 'dashboard') {
                    AdminFunctions.loadDashboard();
                } else if (sectionId === 'commerciaux') {
                    AdminFunctions.loadCommerciauxPage();
                } else if (sectionId === 'clients') {
                    AdminFunctions.loadClientsPage();
                } else if (sectionId === 'contrats') {
                    AdminFunctions.loadContratsPage();
                }
            } catch (error) {
                AdminEnhancements.handleError(error, `Section ${sectionId}`);
            }
        };
        
        // Observer les changements de section de manière optimisée
        const observer = new MutationObserver(function(mutations) {
            mutations.forEach(function(mutation) {
                // Observer les nouveaux nœuds actifs
                mutation.addedNodes.forEach(function(node) {
                    if (node.nodeType === 1 && node.classList && node.classList.contains('active')) {
                        loadSection(node.id);
                    }
                });
                
                // Observer les changements d'attribut class
                if (mutation.type === 'attributes' && mutation.attributeName === 'class') {
                    const target = mutation.target;
                    if (target.classList && target.classList.contains('active') && target.id) {
                        loadSection(target.id);
                    }
                }
            });
        });
        
        const container = document.querySelector('.dashboard-container');
        if (container) {
            observer.observe(container, {
                childList: true,
                subtree: true,
                attributes: true,
                attributeFilter: ['class']
            });
        }
        
        // Charger le dashboard par défaut
        const dashboard = document.getElementById('dashboard');
        if (dashboard && dashboard.classList.contains('active')) {
            loadSection('dashboard');
        }
    }
};

// Fonction globale pour compatibilité
function openAddCommercialModal() {
    AdminFunctions.openAddCommercialModal();
}

// Initialiser au chargement
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function() {
        AdminFunctions.init();
    });
} else {
    AdminFunctions.init();
}

