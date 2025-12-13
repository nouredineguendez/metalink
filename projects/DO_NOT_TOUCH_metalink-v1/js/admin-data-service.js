const AdminDataService = {
    
    STORAGE_KEYS: {
        COMMERCIAUX: 'metalink_commerciaux',
        CLIENTS: 'metalink_clients',
        CONTRATS: 'metalink_contrats',
        COMMISSIONS: 'metalink_commissions',
        RDV: 'metalink_rdv',
        ACTIVITES: 'metalink_activites'
    },

    
    init() {
        if (!localStorage.getItem(this.STORAGE_KEYS.COMMERCIAUX)) {
            this._initDefaultData();
        }
        
        // Ne plus synchroniser avec l'espace pro - chaque commercial a ses propres données isolées
    },

    _initDefaultData() {
        // Pas de commerciaux par défaut - commencer à zéro
        const commerciaux = [];
        localStorage.setItem(this.STORAGE_KEYS.COMMERCIAUX, JSON.stringify(commerciaux));

        const clients = [];
        localStorage.setItem(this.STORAGE_KEYS.CLIENTS, JSON.stringify(clients));

        const contrats = [];
        localStorage.setItem(this.STORAGE_KEYS.CONTRATS, JSON.stringify(contrats));

        const commissions = [];
        localStorage.setItem(this.STORAGE_KEYS.COMMISSIONS, JSON.stringify(commissions));

        const rdv = [];
        localStorage.setItem(this.STORAGE_KEYS.RDV, JSON.stringify(rdv));
        
        // Nettoyer les données des commerciaux individuels
        this._cleanCommercialData();
    },
    
    _cleanCommercialData() {
        // Supprimer toutes les données des commerciaux individuels
        const keys = Object.keys(localStorage);
        keys.forEach(key => {
            if (key.startsWith('clients_commercial_') || 
                key.startsWith('rdv_commercial_') || 
                key.startsWith('contrats_commercial_') ||
                key === 'clients' || 
                key === 'rdv' || 
                key === 'contrats' ||
                key === 'profile') {
                localStorage.removeItem(key);
            }
        });
    },

    // Synchroniser avec les données de l'Espace Pro
    _syncWithProSpace() {
        // Récupérer les clients de l'Espace Pro
        const proClients = JSON.parse(localStorage.getItem('clients')) || [];
        const adminClients = JSON.parse(localStorage.getItem(this.STORAGE_KEYS.CLIENTS)) || [];
        
        // Fusionner les données (priorité aux données admin)
        const mergedClients = [...adminClients];
        
        proClients.forEach(proClient => {
            const existing = mergedClients.find(c => c.id === proClient.id);
            if (!existing) {
                // Convertir le format Pro vers Admin
                mergedClients.push({
                    id: proClient.id,
                    nom: proClient.contact?.split(' ')[1] || '',
                    prenom: proClient.contact?.split(' ')[0] || '',
                    email: proClient.email || '',
                    telephone: proClient.telephone || '',
                    entreprise: proClient.nomClient || '',
                    type_activite: proClient.secteur || '',
                    type_projet: proClient.clientType || '',
                    statut: this._convertStatutProToAdmin(proClient.statut),
                    commercial_id: 1, // Par défaut
                    date_creation: new Date().toISOString().split('T')[0],
                    notes_internes: proClient.notes || '',
                });
            }
        });
        
        localStorage.setItem(this.STORAGE_KEYS.CLIENTS, JSON.stringify(mergedClients));

        // Même chose pour les RDV
        const proRdv = JSON.parse(localStorage.getItem('rdv')) || [];
        const adminRdv = JSON.parse(localStorage.getItem(this.STORAGE_KEYS.RDV)) || [];
        
        const mergedRdv = [...adminRdv];
        proRdv.forEach(proRdvItem => {
            const existing = mergedRdv.find(r => r.id === proRdvItem.id);
            if (!existing) {
                mergedRdv.push({
                    id: proRdvItem.id,
                    client_id: proRdvItem.clientId,
                    commercial_id: 1,
                    type: proRdvItem.type || 'Appel',
                    date_heure: `${proRdvItem.date}T${proRdvItem.heure}:00`,
                    commentaire: proRdvItem.notes || ''
                });
            }
        });
        
        localStorage.setItem(this.STORAGE_KEYS.RDV, JSON.stringify(mergedRdv));

        // Même chose pour les contrats
        const proContrats = JSON.parse(localStorage.getItem('contrats')) || [];
        const adminContrats = JSON.parse(localStorage.getItem(this.STORAGE_KEYS.CONTRATS)) || [];
        
        const mergedContrats = [...adminContrats];
        proContrats.forEach(proContrat => {
            const existing = mergedContrats.find(c => c.id === proContrat.id);
            if (!existing) {
                mergedContrats.push({
                    id: proContrat.id,
                    client_id: proContrat.clientId,
                    commercial_id: 1,
                    montant_total: proContrat.montant || 0,
                    statut_contrat: this._convertStatutContratProToAdmin(proContrat.statut),
                    date_envoi: proContrat.date || new Date().toISOString().split('T')[0],
                    date_signature: proContrat.statut === 'paye' ? proContrat.date : null,
                    mode_paiement: 'Virement',
                    lien_document: ''
                });
            }
        });
        
        localStorage.setItem(this.STORAGE_KEYS.CONTRATS, JSON.stringify(mergedContrats));
    },

    _convertStatutProToAdmin(statutPro) {
        const mapping = {
            'en-attente': 'prospect',
            'en-cours': 'en_cours',
            'valide': 'signe',
            'non-valide': 'perdu'
        };
        return mapping[statutPro] || 'prospect';
    },

    _convertStatutContratProToAdmin(statutPro) {
        const mapping = {
            'brouillon': 'brouillon',
            'envoye': 'envoye',
            'signe': 'signe',
            'paye': 'signe',
            'annule': 'annule'
        };
        return mapping[statutPro] || 'brouillon';
    },
    
    // ============================================
    // SYNCHRONISATION AVEC L'ESPACE COMMERCIAL
    // ============================================
    
    _syncDeleteToCommercial(type, id, commercialId) {
        const key = type === 'client' ? `clients_commercial_${commercialId}` : 
                   type === 'contrat' ? `contrats_commercial_${commercialId}` :
                   type === 'rdv' ? `rdv_commercial_${commercialId}` : null;
        
        if (!key) return;
        
        const data = JSON.parse(localStorage.getItem(key) || '[]');
        const filtered = data.filter(item => item.id !== parseInt(id));
        localStorage.setItem(key, JSON.stringify(filtered));
    },
    
    _syncUpdateToCommercial(type, item) {
        const commercialId = item.commercial_id;
        if (!commercialId) return;
        
        const key = type === 'client' ? `clients_commercial_${commercialId}` : 
                   type === 'contrat' ? `contrats_commercial_${commercialId}` :
                   type === 'rdv' ? `rdv_commercial_${commercialId}` : null;
        
        if (!key) return;
        
        const data = JSON.parse(localStorage.getItem(key) || '[]');
        const index = data.findIndex(i => i.id === item.id);
        
        if (type === 'client') {
            // Convertir le format admin vers format commercial
            const commercialClient = {
                id: item.id,
                nomClient: item.entreprise || `${item.prenom} ${item.nom}`.trim(),
                contact: `${item.prenom || ''} ${item.nom}`.trim(),
                email: item.email || '',
                telephone: item.telephone || '',
                secteur: item.type_activite || '',
                typeProjet: item.type_projet || '',
                statut: this._convertStatutAdminToPro(item.statut),
                notes: item.notes_internes || '',
                dateCreation: item.date_creation || new Date().toISOString().split('T')[0]
            };
            
            if (index >= 0) {
                data[index] = commercialClient;
            } else {
                data.push(commercialClient);
            }
        } else if (type === 'contrat') {
            // Convertir le format admin vers format commercial
            const commercialContrat = {
                id: item.id,
                clientId: item.client_id,
                montant: item.montant_total || 0,
                statut: this._convertStatutContratAdminToPro(item.statut_contrat),
                dateCreation: item.date_envoi || new Date().toISOString().split('T')[0],
                dateSignature: item.date_signature || null
            };
            
            if (index >= 0) {
                data[index] = commercialContrat;
            } else {
                data.push(commercialContrat);
            }
        }
        
        localStorage.setItem(key, JSON.stringify(data));
    },
    
    _syncCreateToCommercial(type, item) {
        this._syncUpdateToCommercial(type, item);
    },
    
    _convertStatutAdminToPro(statutAdmin) {
        const mapping = {
            'prospect': 'en-attente',
            'en_cours': 'en-cours',
            'signe': 'valide',
            'perdu': 'non-valide'
        };
        return mapping[statutAdmin] || 'en-attente';
    },
    
    _convertStatutContratAdminToPro(statutAdmin) {
        const mapping = {
            'brouillon': 'brouillon',
            'envoye': 'envoye',
            'signe': 'signe',
            'annule': 'annule'
        };
        return mapping[statutAdmin] || 'brouillon';
    },

    getAllCommerciaux() {
        return JSON.parse(localStorage.getItem(this.STORAGE_KEYS.COMMERCIAUX)) || [];
    },

    getCommercialById(id) {
        const commerciaux = this.getAllCommerciaux();
        return commerciaux.find(c => c.id === parseInt(id));
    },

    createCommercial(commercialData) {
        const commerciaux = this.getAllCommerciaux();
        const newId = commerciaux.length > 0 ? Math.max(...commerciaux.map(c => c.id)) + 1 : 1;
        
        const newCommercial = {
            id: newId,
            ...commercialData,
            role: 'COMMERCIAL',
            date_creation: new Date().toISOString().split('T')[0],
            actif: commercialData.actif !== undefined ? commercialData.actif : true
        };
        
        commerciaux.push(newCommercial);
        localStorage.setItem(this.STORAGE_KEYS.COMMERCIAUX, JSON.stringify(commerciaux));
        return newCommercial;
    },

    updateCommercial(id, commercialData) {
        const commerciaux = this.getAllCommerciaux();
        const index = commerciaux.findIndex(c => c.id === parseInt(id));
        
        if (index === -1) return null;
        
        commerciaux[index] = { ...commerciaux[index], ...commercialData };
        localStorage.setItem(this.STORAGE_KEYS.COMMERCIAUX, JSON.stringify(commerciaux));
        return commerciaux[index];
    },

    deleteCommercial(id) {
        const commerciaux = this.getAllCommerciaux();
        const filtered = commerciaux.filter(c => c.id !== parseInt(id));
        localStorage.setItem(this.STORAGE_KEYS.COMMERCIAUX, JSON.stringify(filtered));
        return true;
    },

    
    getAllClients() {
        return JSON.parse(localStorage.getItem(this.STORAGE_KEYS.CLIENTS)) || [];
    },

    getClientById(id) {
        const clients = this.getAllClients();
        return clients.find(c => c.id === parseInt(id));
    },

    getClientsByCommercial(commercialId) {
        const clients = this.getAllClients();
        return clients.filter(c => c.commercial_id === parseInt(commercialId));
    },

    createClient(clientData) {
        const clients = this.getAllClients();
        const newId = clients.length > 0 ? Math.max(...clients.map(c => c.id)) + 1 : 1;
        
        const newClient = {
            id: newId,
            ...clientData,
            date_creation: new Date().toISOString().split('T')[0],
            notes_internes: clientData.notes_internes || ''
        };
        
        clients.push(newClient);
        localStorage.setItem(this.STORAGE_KEYS.CLIENTS, JSON.stringify(clients));
        return newClient;
    },

    updateClient(id, clientData) {
        const clients = this.getAllClients();
        const index = clients.findIndex(c => c.id === parseInt(id));
        
        if (index === -1) return null;
        
        clients[index] = { ...clients[index], ...clientData };
        localStorage.setItem(this.STORAGE_KEYS.CLIENTS, JSON.stringify(clients));
        return clients[index];
    },

    deleteClient(id) {
        const clients = this.getAllClients();
        const client = clients.find(c => c.id === parseInt(id));
        const filtered = clients.filter(c => c.id !== parseInt(id));
        localStorage.setItem(this.STORAGE_KEYS.CLIENTS, JSON.stringify(filtered));
        
        // Synchroniser la suppression dans l'espace commercial
        if (client && client.commercial_id) {
            this._syncDeleteToCommercial('client', id, client.commercial_id);
        }
        
        return true;
    },

    
    getAllContrats() {
        return JSON.parse(localStorage.getItem(this.STORAGE_KEYS.CONTRATS)) || [];
    },

    getContratById(id) {
        const contrats = this.getAllContrats();
        return contrats.find(c => c.id === parseInt(id));
    },

    getContratsByCommercial(commercialId) {
        const contrats = this.getAllContrats();
        return contrats.filter(c => c.commercial_id === parseInt(commercialId));
    },

    getContratsByClient(clientId) {
        const contrats = this.getAllContrats();
        return contrats.filter(c => c.client_id === parseInt(clientId));
    },

    createContrat(contratData) {
        const contrats = this.getAllContrats();
        const newId = contrats.length > 0 ? Math.max(...contrats.map(c => c.id)) + 1 : 1;
        
        const newContrat = {
            id: newId,
            ...contratData,
            date_envoi: contratData.date_envoi || new Date().toISOString().split('T')[0],
            date_signature: contratData.date_signature || null
        };
        
        contrats.push(newContrat);
        localStorage.setItem(this.STORAGE_KEYS.CONTRATS, JSON.stringify(contrats));
        
        // Si le contrat est créé directement avec le statut 'signe', créer la commission automatiquement (versée)
        if (newContrat.statut_contrat === 'signe') {
            this._createCommissionForContrat(newContrat);
        }
        
        // Synchroniser la création dans l'espace commercial
        if (newContrat.commercial_id) {
            this._syncCreateToCommercial('contrat', newContrat);
        }
        
        return newContrat;
    },

    updateContrat(id, contratData) {
        const contrats = this.getAllContrats();
        const index = contrats.findIndex(c => c.id === parseInt(id));
        
        if (index === -1) return null;
        
        const oldContrat = contrats[index];
        contrats[index] = { ...contrats[index], ...contratData };
        localStorage.setItem(this.STORAGE_KEYS.CONTRATS, JSON.stringify(contrats));
        
        // Si le contrat passe au statut 'signe', créer/mettre à jour la commission automatiquement (versée)
        if (contratData.statut_contrat === 'signe' && oldContrat.statut_contrat !== 'signe') {
            this._createCommissionForContrat(contrats[index]);
        }
        
        // Synchroniser la modification dans l'espace commercial
        if (contrats[index].commercial_id) {
            this._syncUpdateToCommercial('contrat', contrats[index]);
        }
        
        return contrats[index];
    },

    deleteContrat(id) {
        const contrats = this.getAllContrats();
        const contrat = contrats.find(c => c.id === parseInt(id));
        const filtered = contrats.filter(c => c.id !== parseInt(id));
        localStorage.setItem(this.STORAGE_KEYS.CONTRATS, JSON.stringify(filtered));
        
        // Synchroniser la suppression dans l'espace commercial
        if (contrat && contrat.commercial_id) {
            this._syncDeleteToCommercial('contrat', id, contrat.commercial_id);
        }
        
        return true;
    },

    
    getAllCommissions() {
        return JSON.parse(localStorage.getItem(this.STORAGE_KEYS.COMMISSIONS)) || [];
    },

    getCommissionById(id) {
        const commissions = this.getAllCommissions();
        return commissions.find(c => c.id === parseInt(id));
    },

    getCommissionsByCommercial(commercialId) {
        const commissions = this.getAllCommissions();
        return commissions.filter(c => c.commercial_id === parseInt(commercialId));
    },

    _createCommissionForContrat(contrat) {
        if (contrat.statut_contrat !== 'signe') return;
        
        const commercial = this.getCommercialById(contrat.commercial_id);
        if (!commercial) return;
        
        // Vérifier si une commission existe déjà pour ce contrat
        const commissions = this.getAllCommissions();
        const existingCommission = commissions.find(c => c.contrat_id === contrat.id);
        
        if (existingCommission) {
            // Si la commission existe déjà, la marquer comme payée si elle ne l'est pas déjà
            if (existingCommission.statut_paiement !== 'paye') {
                existingCommission.statut_paiement = 'paye';
                existingCommission.date_paiement = new Date().toISOString().split('T')[0];
                const index = commissions.findIndex(c => c.id === existingCommission.id);
                commissions[index] = existingCommission;
                localStorage.setItem(this.STORAGE_KEYS.COMMISSIONS, JSON.stringify(commissions));
            }
            return;
        }
        
        const taux = commercial.taux_commission || 0;
        const montantCommission = (contrat.montant_total * taux) / 100;
        
        const newId = commissions.length > 0 ? Math.max(...commissions.map(c => c.id)) + 1 : 1;
        
        // Créer la commission avec le statut 'paye' (versée automatiquement)
        const newCommission = {
            id: newId,
            commercial_id: contrat.commercial_id,
            contrat_id: contrat.id,
            montant_commission: montantCommission,
            statut_paiement: 'paye',
            date_creation: new Date().toISOString().split('T')[0],
            date_paiement: new Date().toISOString().split('T')[0]
        };
        
        commissions.push(newCommission);
        localStorage.setItem(this.STORAGE_KEYS.COMMISSIONS, JSON.stringify(commissions));
    },

    updateCommission(id, commissionData) {
        const commissions = this.getAllCommissions();
        const index = commissions.findIndex(c => c.id === parseInt(id));
        
        if (index === -1) return null;
        
        commissions[index] = { ...commissions[index], ...commissionData };
        localStorage.setItem(this.STORAGE_KEYS.COMMISSIONS, JSON.stringify(commissions));
        return commissions[index];
    },

    markCommissionAsPaid(id) {
        return this.updateCommission(id, {
            statut_paiement: 'paye',
            date_paiement: new Date().toISOString().split('T')[0]
        });
    },

    
    getAllRdv() {
        return JSON.parse(localStorage.getItem(this.STORAGE_KEYS.RDV)) || [];
    },

    getRdvById(id) {
        const rdv = this.getAllRdv();
        return rdv.find(r => r.id === parseInt(id));
    },

    getRdvByCommercial(commercialId) {
        const rdv = this.getAllRdv();
        return rdv.filter(r => r.commercial_id === parseInt(commercialId));
    },

    getRdvByClient(clientId) {
        const rdv = this.getAllRdv();
        return rdv.filter(r => r.client_id === parseInt(clientId));
    },

    createRdv(rdvData) {
        const rdv = this.getAllRdv();
        const newId = rdv.length > 0 ? Math.max(...rdv.map(r => r.id)) + 1 : 1;
        
        const newRdv = {
            id: newId,
            ...rdvData,
            commentaire: rdvData.commentaire || ''
        };
        
        rdv.push(newRdv);
        localStorage.setItem(this.STORAGE_KEYS.RDV, JSON.stringify(rdv));
        
        // Synchroniser la création dans l'espace commercial
        if (newRdv.commercial_id) {
            this._syncCreateToCommercial('rdv', newRdv);
        }
        
        return newRdv;
    },

    updateRdv(id, rdvData) {
        const rdv = this.getAllRdv();
        const index = rdv.findIndex(r => r.id === parseInt(id));
        
        if (index === -1) return null;
        
        rdv[index] = { ...rdv[index], ...rdvData };
        localStorage.setItem(this.STORAGE_KEYS.RDV, JSON.stringify(rdv));
        
        // Synchroniser la modification dans l'espace commercial
        if (rdv[index].commercial_id) {
            this._syncUpdateToCommercial('rdv', rdv[index]);
        }
        
        return rdv[index];
    },

    deleteRdv(id) {
        const rdv = this.getAllRdv();
        const rdvItem = rdv.find(r => r.id === parseInt(id));
        const filtered = rdv.filter(r => r.id !== parseInt(id));
        localStorage.setItem(this.STORAGE_KEYS.RDV, JSON.stringify(filtered));
        
        // Synchroniser la suppression dans l'espace commercial
        if (rdvItem && rdvItem.commercial_id) {
            this._syncDeleteToCommercial('rdv', id, rdvItem.commercial_id);
        }
        
        return true;
    },

    
    getStats() {
        const commerciaux = this.getAllCommerciaux();
        const clients = this.getAllClients();
        const contrats = this.getAllContrats();
        const commissions = this.getAllCommissions();
        
        const commerciauxActifs = commerciaux.filter(c => c.actif).length;
        const clientsProspects = clients.filter(c => c.statut === 'prospect').length;
        const clientsEnCours = clients.filter(c => c.statut === 'en_cours').length;
        const clientsSignes = clients.filter(c => c.statut === 'signe').length;
        
        const contratsSignes = contrats.filter(c => c.statut_contrat === 'signe');
        const caTotal = contratsSignes.reduce((sum, c) => sum + c.montant_total, 0);
        
        const commissionsEnAttente = commissions.filter(c => c.statut_paiement === 'en_attente');
        const totalCommissions = commissionsEnAttente.reduce((sum, c) => sum + c.montant_commission, 0);
        
        // Contrats signés ce mois
        const now = new Date();
        const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const contratsCeMois = contratsSignes.filter(c => {
            const dateSignature = new Date(c.date_signature);
            return dateSignature >= firstDayOfMonth;
        });
        
        return {
            commerciaux_actifs: commerciauxActifs,
            total_clients: clients.length,
            clients_prospects: clientsProspects,
            clients_en_cours: clientsEnCours,
            clients_signes: clientsSignes,
            contrats_signes_mois: contratsCeMois.length,
            ca_total: caTotal,
            commissions_a_verser: totalCommissions
        };
    },
    
    // ============================================
    // SYNCHRONISATION AVEC L'ESPACE COMMERCIAL
    // ============================================
    
    _syncDeleteToCommercial(type, id, commercialId) {
        const key = type === 'client' ? `clients_commercial_${commercialId}` : 
                   type === 'contrat' ? `contrats_commercial_${commercialId}` :
                   type === 'rdv' ? `rdv_commercial_${commercialId}` : null;
        
        if (!key) return;
        
        const data = JSON.parse(localStorage.getItem(key) || '[]');
        const filtered = data.filter(item => item.id !== parseInt(id));
        localStorage.setItem(key, JSON.stringify(filtered));
    },
    
    _syncUpdateToCommercial(type, item) {
        const commercialId = item.commercial_id;
        if (!commercialId) return;
        
        const key = type === 'client' ? `clients_commercial_${commercialId}` : 
                   type === 'contrat' ? `contrats_commercial_${commercialId}` :
                   type === 'rdv' ? `rdv_commercial_${commercialId}` : null;
        
        if (!key) return;
        
        const data = JSON.parse(localStorage.getItem(key) || '[]');
        const index = data.findIndex(i => i.id === item.id);
        
        if (type === 'client') {
            // Convertir le format admin vers format commercial
            const commercialClient = {
                id: item.id,
                nomClient: item.entreprise || `${item.prenom || ''} ${item.nom}`.trim(),
                contact: `${item.prenom || ''} ${item.nom}`.trim(),
                email: item.email || '',
                telephone: item.telephone || '',
                secteur: item.type_activite || '',
                typeProjet: item.type_projet || '',
                statut: this._convertStatutAdminToPro(item.statut),
                notes: item.notes_internes || '',
                dateCreation: item.date_creation || new Date().toISOString().split('T')[0]
            };
            
            if (index >= 0) {
                data[index] = commercialClient;
            } else {
                data.push(commercialClient);
            }
        } else if (type === 'contrat') {
            // Convertir le format admin vers format commercial
            const commercialContrat = {
                id: item.id,
                clientId: item.client_id,
                montant: item.montant_total || 0,
                statut: this._convertStatutContratAdminToPro(item.statut_contrat),
                dateCreation: item.date_envoi || new Date().toISOString().split('T')[0],
                dateSignature: item.date_signature || null
            };
            
            if (index >= 0) {
                data[index] = commercialContrat;
            } else {
                data.push(commercialContrat);
            }
        }
        
        localStorage.setItem(key, JSON.stringify(data));
    },
    
    _syncCreateToCommercial(type, item) {
        this._syncUpdateToCommercial(type, item);
    },
    
    _convertStatutAdminToPro(statutAdmin) {
        const mapping = {
            'prospect': 'en-attente',
            'en_cours': 'en-cours',
            'signe': 'valide',
            'perdu': 'non-valide'
        };
        return mapping[statutAdmin] || 'en-attente';
    },
    
    _convertStatutContratAdminToPro(statutAdmin) {
        const mapping = {
            'brouillon': 'brouillon',
            'envoye': 'envoye',
            'signe': 'signe',
            'annule': 'annule'
        };
        return mapping[statutAdmin] || 'brouillon';
    }
};

// Initialiser le service au chargement
if (typeof window !== 'undefined') {
    AdminDataService.init();
}

