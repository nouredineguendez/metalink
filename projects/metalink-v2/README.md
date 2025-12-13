# MetaLink v2

**Système de gestion commerciale** — Reconstruction complète avec base de données, sécurité et interfaces Admin/Pro.

---

## Vue d'ensemble

MetaLink v2 est une application Node.js/Express pour la gestion commerciale avec :
- Base de données PostgreSQL complète
- Authentification JWT sécurisée
- Interfaces Admin (validation contrats) et Pro (gestion commerciale)
- Workflow commercial avec pipeline de statuts
- Gestion de documents sécurisée
- Système de notifications
- Analytics et monitoring

**Statut** : ✅ Production-ready (backend)

---

## Installation

### Prérequis

- Node.js v18+
- PostgreSQL v14+
- npm ou yarn

### Étapes

```bash
# Installer les dépendances
npm install

# Configurer les variables d'environnement
cp ENV_EXAMPLE.md .env
# Éditer .env avec vos paramètres

# Créer la base de données
createdb metalink_v2

# Appliquer le schéma
psql -d metalink_v2 -f db/schema.sql

# Charger les données initiales
psql -d metalink_v2 -f db/seed.sql

# Lancer en développement
npm run dev

# Lancer en production
npm start
```

---

## Architecture

### Structure

```
metalink-v2/
├── app/              # Application Express
│   ├── index.js      # Point d'entrée Express
│   ├── middleware/   # Auth, security, analytics
│   └── routes/       # Routes (admin, pro, public)
├── lib/              # Bibliothèques métier
│   ├── config.js     # Configuration centralisée
│   ├── auth.js       # Authentification JWT
│   ├── permissions.js # Permissions centralisées
│   ├── db.js         # Helpers base de données
│   ├── files.js      # Gestion fichiers
│   ├── notifications.js
│   └── stats.js      # Statistiques
├── components/        # Interfaces HTML
│   ├── admin/        # Dashboard Admin
│   ├── pro/          # Dashboard Pro
│   └── public/       # Formulaire public
├── db/               # Base de données
│   ├── schema.sql    # Schéma (source de vérité)
│   ├── seed.sql      # Données initiales
│   └── migrations/   # Migrations historiques
└── server.js         # Point d'entrée serveur
```

### Base de données

**Tables principales** :
- `users` : Utilisateurs (admin, commerciaux, système)
- `clients` : Clients avec statut et source
- `appointments` : Rendez-vous
- `contracts` : Contrats avec statuts
- `commissions` : Commissions avec statuts de paiement
- `client_events` : Timeline/historique des actions
- `documents` : Documents liés aux clients/contrats
- `notifications` : Notifications utilisateurs
- `error_logs` : Logs d'erreurs critiques
- `usage_stats` : Statistiques d'usage

**Source de vérité** : `db/schema.sql` est la référence unique pour le schéma.

---

## Sécurité

### Authentification

- **JWT** : Tokens d'authentification
- **Middleware** : `requireProAccess` (COMMERCIAL/ADMIN), `requireAdminAccess` (ADMIN uniquement)

### Permissions centralisées

Module `lib/permissions.js` — Source de vérité unique :

- `isAdmin(user)` : Vérifie si l'utilisateur est admin
- `canAccessClient(user, client)` : Vérifie l'accès à un client
- `canValidateContract(user)` : Vérifie le droit de validation
- `canAccessCommission(user, commission)` : Vérifie l'accès à une commission

### Rate limiting

- **Login** : 5 tentatives / 15 minutes, blocage 30 minutes
- **Leads (formulaire)** : 10 tentatives / heure

### Défense en profondeur

1. **Middleware** : Vérification authentification et permissions
2. **Routes** : Vérification ownership et règles métier
3. **Fonctions DB** : Filtrage des données selon rôle

**Règle fondamentale** : Aucune route ne doit afficher des données sans contrôle serveur.

### Interdictions explicites

**Pour les commerciaux** :
- ❌ Validation de contrat (réservé Admin)
- ❌ Modification de commission (réservé Admin)
- ❌ Accès aux données d'autres commerciaux

---

## Workflow commercial

### Pipeline de statuts

**Statuts client** : `lead` → `rdv` → `proposition` → `signe` → `perdu`

**Transitions automatiques** :
- Création RDV → statut passe à `rdv`
- Création contrat → statut passe à `proposition`
- Validation contrat → statut passe à `signe`

### Règles métier bloquantes

1. **Création contrat** : Nécessite un RDV validé (`statut = 'done'`)
2. **Validation contrat** : Impossible si `montant_total = 0`
3. **Modification rétroactive** : Bloquée pour statuts sensibles

### Timeline client

- **Table `client_events`** : Historique complet des actions
- **Types** : `lead_created`, `rdv_added`, `rdv_done`, `contract_created`, `contract_validated`, `contract_rejected`, `status_changed`, `note`
- **Affichage** : Pro (ses clients uniquement), Admin (tous)

### Performance commerciale

**Métriques disponibles** :
- Taux de conversion : `lead` → `rdv`, `rdv` → `contrat`
- Délai moyen : `lead` → `signature`
- CA par commercial
- Classement simple

---

## Déploiement

### Production

**Variables critiques** :
- `NODE_ENV=production`
- `JWT_SECRET` : Clé forte (ex: `openssl rand -base64 32`)
- `DATABASE_URL` : URL complète DB production
- `LOG_LEVEL=error` ou `warn`
- `ALLOWED_ORIGINS` : Domaines autorisés uniquement

**Commandes** :
```bash
npm install --production
npm start
```

**Checklist Go-Live** :
- [ ] Variables d'environnement configurées
- [ ] Base de données production opérationnelle
- [ ] Comptes Admin sécurisés
- [ ] Rate limiting actif
- [ ] Logs production fonctionnels
- [ ] Aucun accès à v1
- [ ] Build OK
- [ ] Démarrage OK
- [ ] Endpoints critiques testés

### Staging (pré-production)

**Objectif** : Tester sur URL temporaire avant production.

**Variables requises** :
- `ENV=staging` ou `NODE_ENV=staging`
- `DATABASE_URL_STAGING` : **OBLIGATOIRE** (DB séparée)
- `JWT_SECRET_STAGING` : **OBLIGATOIRE** (secret séparé)
- `LOG_LEVEL=info`
- `RATE_LIMIT_ENABLED=true`
- `ALLOWED_ORIGINS` : URL staging exacte

**⚠️ Règles strictes** :
- ✅ **DB séparée** : Ne JAMAIS utiliser DB production ou développement
- ✅ **Secrets séparés** : `JWT_SECRET_STAGING` différent de production
- ✅ **Aucun fallback** : Application crash au démarrage si variables manquantes
- ✅ **CORS strict** : Refus par défaut si `ALLOWED_ORIGINS` non configuré
- ✅ **Rate limiting activé** : Protection contre les abus
- ✅ **Messages d'erreur génériques** : Pas de détails exposés
- ✅ **Stack traces masquées** : Loggées serveur uniquement
- ✅ **Path 404 masqué** : Aucune fuite d'information

**Commandes** :
```bash
export ENV=staging
export DATABASE_URL_STAGING=postgresql://...
export JWT_SECRET_STAGING=...
npm run staging
```

**Checklist Staging** :
- [ ] DB staging séparée (différente de prod/dev)
- [ ] Secrets staging (différents de prod/dev)
- [ ] URL temporaire fonctionnelle
- [ ] CORS configuré pour URL temporaire
- [ ] Aucune donnée prod exposée
- [ ] Sécurité minimale (rate limiting, messages génériques)

### Développement

**Commandes** :
```bash
npm install
npm run dev
```

**Différences Dev / Prod / Staging** :

| Aspect | Dev | Staging | Prod |
|-------|-----|---------|------|
| **Logs** | Tous (`info`, `debug`) | `info` | `error` ou `warn` |
| **Stack traces** | Exposées | Masquées | Masquées |
| **Messages erreur** | Détails complets | Génériques | Génériques |
| **CORS** | `localhost` par défaut | URL staging ou refus | Domaines explicites |
| **JWT_SECRET** | Fallback dev | OBLIGATOIRE staging | OBLIGATOIRE forte |
| **DB** | Locale | OBLIGATOIRE staging | OBLIGATOIRE prod |

---

## Technologies

- **Backend** : Node.js, Express.js
- **Base de données** : PostgreSQL
- **Authentification** : JWT
- **Sécurité** : bcrypt, rate limiting, défense en profondeur
- **Upload fichiers** : multer
- **Logging** : Base de données (error_logs, usage_stats)

---

## Documentation

- **`README.md`** (ce fichier) : Documentation principale — **source de vérité unique**
- **`PROJECT_LOG.md`** : Historique des étapes de construction
- **`docs/archive/`** : Rapports d'audit et de staging (historique)

---

## Notes importantes

- **Aucune dépendance avec metalink-v1** : Projet complètement indépendant
- **Source de vérité DB** : `db/schema.sql` (pas les migrations)
- **Permissions** : Toujours utiliser `lib/permissions.js` (source unique)
- **Contrôle serveur** : Toutes les routes vérifient les permissions
- **Production-ready** : Backend prêt pour production

---

**Dernière mise à jour** : 2025-12-13  
**Version** : MetaLink v2
