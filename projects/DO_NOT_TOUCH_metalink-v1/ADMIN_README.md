# ESPACE ADMIN METALINK

## 📋 Vue d'ensemble

L'espace admin est un panel de gestion complet, sécurisé et caché, réservé uniquement aux administrateurs de MetaLink. Il permet de centraliser et gérer toutes les informations générées par les commerciaux dans l'Espace Pro.

## 🔐 Accès

**URL :** `/panel-metainfo-login.html`

**Identifiants par défaut :**
- Identifiant : `nono` (ou `admin@metalink.website`)
- Mot de passe : `0000`

**2FA :** Après le login, un code à 6 chiffres est généré et affiché dans la console du navigateur (mode développement).

## 🛡️ Sécurité

- ✅ Authentification séparée des commerciaux
- ✅ Double authentification (2FA) simple
- ✅ Routes protégées
- ✅ Meta tags `noindex, nofollow` pour éviter l'indexation
- ✅ Aucun lien visible dans le site public ou l'Espace Pro

## 📁 Structure des fichiers

```
js/
├── admin-data-service.js    # Service de données centralisé
├── admin-auth.js            # Authentification admin
├── admin-2fa.js             # Service 2FA
├── admin-router.js          # Routing interne
└── admin-pages.js           # Logique des pages

css/
└── admin-styles.css         # Styles de l'espace admin

panel-metainfo-login.html    # Page de login admin
panel-metainfo.html          # Dashboard admin principal
```

## 🎯 Fonctionnalités

### Dashboard
- Statistiques clés (commerciaux, clients, CA, commissions)
- Derniers clients créés
- Derniers contrats signés

### Commerciaux
- Liste des commerciaux avec statistiques
- Ajout/Modification/Suppression de commerciaux
- Gestion des taux de commission

### Clients
- Vue globale de tous les clients
- Recherche et filtres (statut, commercial)
- Fiche client détaillée
- Modification du statut et du commercial assigné

### Contrats & Commissions
- Liste des contrats avec filtres
- Liste des commissions
- Marquage des commissions comme payées
- Calcul automatique des commissions

### Paramètres
- Modification du mot de passe admin
- Gestion de la 2FA
- Informations de session

## 🔄 Synchronisation des données

Le service `admin-data-service.js` synchronise automatiquement les données avec l'Espace Pro :
- Les clients créés dans l'Espace Pro apparaissent dans l'admin
- Les RDV créés dans l'Espace Pro apparaissent dans l'admin
- Les contrats créés dans l'Espace Pro apparaissent dans l'admin

Toutes les données sont stockées dans le `localStorage` avec des clés préfixées `metalink_*`.

## 🚀 Évolution future

Le code est structuré pour faciliter l'intégration d'un vrai backend :
- Les services peuvent être facilement remplacés par des appels API
- La structure de données est prête pour une base de données
- Le système 2FA peut être connecté à un service réel (email, SMS, TOTP)

## ⚠️ Notes importantes

1. **En production**, changer les identifiants admin par défaut
2. **En production**, implémenter un vrai système 2FA (email/SMS/TOTP)
3. **En production**, connecter les services à une vraie API/Base de données
4. Les données sont actuellement stockées dans le `localStorage` (simulation)

## 🔧 Personnalisation

### Changer les identifiants admin

Modifier dans `js/admin-auth.js` :
```javascript
ADMIN_CREDENTIALS: {
    email: 'votre-email@metalink.website',
    username: 'votre-identifiant',
    password: 'votre-mot-de-passe',
    role: 'ADMIN'
}
```

### Modifier la route d'accès

Renommer les fichiers :
- `panel-metainfo-login.html` → `votre-route-login.html`
- `panel-metainfo.html` → `votre-route.html`

Et mettre à jour les redirections dans les fichiers JavaScript.

