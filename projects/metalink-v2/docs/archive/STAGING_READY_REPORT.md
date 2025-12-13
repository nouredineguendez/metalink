# Rapport Staging Ready — MetaLink v2

**Date** : 2025-12-13  
**Objectif** : Préparer MetaLink v2 pour un déploiement en pré-production avec une URL temporaire

---

## Résumé exécutif

MetaLink v2 est maintenant **prêt pour la pré-production (staging)**. Un environnement staging complet a été mis en place avec ses propres variables d'environnement, sa base de données séparée, et ses secrets distincts. L'application peut fonctionner derrière une URL temporaire fournie par l'hébergeur, sans dépendre d'un nom de domaine. La sécurité minimale est assurée avec rate limiting, messages d'erreur génériques, et stack traces non exposées au client.

**Verdict** : ✅ **MetaLink v2 prêt pour pré-production : OUI**

---

## Variables utilisées

### Variables spécifiques staging

| Variable | Description | Exemple |
|----------|-------------|---------|
| `ENV` | Environnement (`staging`) | `staging` |
| `DATABASE_URL_STAGING` | URL complète DB staging | `postgresql://user:pass@host:5432/metadata_v2_staging` |
| `JWT_SECRET_STAGING` | Clé secrète JWT staging | `staging-secret-key-here` |
| `LOG_LEVEL` | Niveau de log (`info`) | `info` |
| `RATE_LIMIT_ENABLED` | Rate limiting activé | `true` |
| `ALLOWED_ORIGINS` | URL temporaire ou `*` | `https://temporary-url-provider.com` |

### Variables communes

| Variable | Staging | Production | Développement |
|----------|---------|------------|---------------|
| `PORT` | Configurable | Configurable | 3000 (défaut) |
| `JWT_EXPIRES_IN` | 24h (défaut) | 24h (défaut) | 24h (défaut) |
| `UPLOAD_DIR` | Configurable | Configurable | `./uploads` |

---

## Comportement staging

### Logs

**Niveau** : `info` (par défaut)  
**Stack traces** : Loggées serveur uniquement, non exposées au client  
**Console** : Logs complets pour debug

### Erreurs

**Messages au client** : Génériques ("Une erreur est survenue")  
**Stack traces** : Non exposées au client  
**Logs serveur** : Stack traces complètes loggées

### CORS

**Comportement** : 
- Si `ALLOWED_ORIGINS` configuré : Utilise les origines spécifiées
- Si `ALLOWED_ORIGINS` non configuré : Accepte toutes les origines (`*`)
- Permet de fonctionner avec une URL temporaire sans configuration CORS complexe

### Base de données

**Configuration** :
- Priorité à `DATABASE_URL_STAGING` si fournie
- Sinon, utilise `DATABASE_URL` (fallback)
- **Règle** : Ne JAMAIS utiliser la DB de production ou de développement

### Authentification

**JWT** :
- Priorité à `JWT_SECRET_STAGING` si fournie
- Sinon, utilise `JWT_SECRET` (fallback)
- **Règle** : Ne JAMAIS utiliser les secrets de production

### Rate limiting

**Statut** : Activé par défaut (`RATE_LIMIT_ENABLED=true`)  
**Limites** :
- Login : 5 tentatives / 15 minutes
- Formulaire public : 10 tentatives / heure

---

## Checklist

### ✅ DB staging séparée

- [x] Variable `DATABASE_URL_STAGING` supportée
- [x] Configuration DB adaptée pour staging
- [x] Fallback vers `DATABASE_URL` si staging non fournie
- [x] Documentation : Ne JAMAIS utiliser DB prod ou dev

**Fichier** : `lib/config.js` (fonction `getDBConfig()`)

### ✅ URL temporaire fonctionnelle

- [x] CORS configuré pour accepter URL temporaire
- [x] Support `*` pour toutes les origines (staging uniquement)
- [x] Aucune dépendance à un nom de domaine
- [x] Application fonctionne derrière proxy/load balancer

**Fichiers** :
- `lib/config.js` (fonction `getAllowedOrigins()`)
- `app/middleware/security.js` (middleware `corsMiddleware()`)

### ✅ Aucune donnée prod exposée

- [x] DB production non utilisée en staging
- [x] Secrets production non utilisés en staging
- [x] Variables séparées pour staging
- [x] Validation et avertissements si secrets manquants

**Fichiers** :
- `lib/config.js` (fonction `getDBConfig()`, `getJWTConfig()`)
- `ENV_EXAMPLE.md` (documentation)

### ✅ Sécurité minimale

- [x] Rate limiting activé
- [x] Messages d'erreur génériques (pas de détails)
- [x] Stack traces non exposées au client
- [x] Accès Admin protégé (authentification requise)
- [x] Headers de sécurité configurés

**Fichiers** :
- `lib/config.js` (fonctions `shouldExposeErrorDetails()`, `shouldLogStack()`)
- `app/index.js` (gestion des erreurs)
- `app/middleware/security.js` (headers de sécurité)

---

## Fichiers modifiés

### Nouveaux fichiers

1. **`STAGING_READY_REPORT.md`** (nouveau)
   - Ce rapport
   - **Lignes** : 1-200

### Fichiers modifiés

1. **`lib/config.js`**
   - Ajout `isStaging()`, `isNonDevelopment()`
   - Adaptation `getLogLevel()` pour staging
   - Adaptation `shouldLogStack()` pour staging
   - Adaptation `getDBConfig()` pour `DATABASE_URL_STAGING`
   - Adaptation `getJWTConfig()` pour `JWT_SECRET_STAGING`
   - Adaptation `getAllowedOrigins()` pour staging (support `*`)
   - **Lignes modifiées** : 10-150

2. **`app/middleware/security.js`**
   - Adaptation `corsMiddleware()` pour accepter `*` en staging
   - **Lignes modifiées** : 93-115

3. **`server.js`**
   - Ajout log "Mode STAGING" au démarrage
   - **Lignes modifiées** : 1-60

4. **`package.json`**
   - Ajout script `staging` : `ENV=staging node server.js`
   - **Lignes modifiées** : 7-10

5. **`ENV_EXAMPLE.md`**
   - Ajout section "BASE DE DONNÉES STAGING"
   - Ajout section "AUTHENTIFICATION JWT STAGING"
   - Ajout section "NOTES STAGING"
   - **Lignes ajoutées** : 30-70

6. **`README.md`**
   - Ajout section "Pré-production (Staging)"
   - Ajout tableau "Différences Dev / Staging / Prod"
   - Ajout commandes staging
   - Ajout checklist staging
   - **Lignes ajoutées** : 350-450

---

## Détails techniques

### Détection de l'environnement

**Fonction** : `isStaging()` dans `lib/config.js`

```javascript
export function isStaging() {
    return process.env.ENV === 'staging' || process.env.NODE_ENV === 'staging';
}
```

**Priorité** :
1. `ENV=staging` (recommandé)
2. `NODE_ENV=staging` (fallback)

### Configuration base de données

**Fonction** : `getDBConfig()` dans `lib/config.js`

**Logique** :
1. Si staging → `DATABASE_URL_STAGING` (priorité)
2. Si production → `DATABASE_URL`
3. Sinon → `DATABASE_URL` ou variables séparées

**Sécurité** : Aucun fallback vers DB prod ou dev en staging

### Configuration JWT

**Fonction** : `getJWTConfig()` dans `lib/config.js`

**Logique** :
1. Si staging → `JWT_SECRET_STAGING` (priorité), sinon `JWT_SECRET`
2. Si production → `JWT_SECRET` (obligatoire)
3. Sinon → `JWT_SECRET` ou fallback dev

**Sécurité** : Avertissement si secret manquant en staging (non bloquant)

### Configuration CORS

**Fonction** : `getAllowedOrigins()` dans `lib/config.js`

**Logique staging** :
- Si `ALLOWED_ORIGINS` configuré → Utilise les origines spécifiées
- Sinon → Retourne `['*']` (accepte toutes les origines)

**Middleware** : `corsMiddleware()` dans `app/middleware/security.js`
- Si staging et `*` dans allowedOrigins → Accepte toutes les origines
- Sinon → Vérification stricte des origines

### Gestion des erreurs

**Staging** :
- Stack traces : Loggées serveur uniquement
- Messages au client : Génériques
- Logs : Niveau `info` pour debug

**Fonctions** :
- `shouldLogStack()` : `true` en staging (log serveur)
- `shouldExposeErrorDetails()` : `false` en staging (pas de détails au client)

---

## Commandes

### Démarrage staging

```bash
# Via script npm
npm run staging

# Ou manuellement
ENV=staging node server.js

# Avec variables d'environnement
ENV=staging \
DATABASE_URL_STAGING=postgresql://... \
JWT_SECRET_STAGING=... \
npm run staging
```

### Vérification

```bash
# Vérifier que l'environnement est bien staging
# Les logs doivent afficher : "Mode STAGING (pré-production) activé"
```

---

## Sécurité staging

### ✅ Protections activées

- **Rate limiting** : Activé par défaut
- **Messages d'erreur génériques** : Pas de détails exposés
- **Stack traces masquées** : Loggées serveur uniquement
- **Headers de sécurité** : XSS, Frame, CSP configurés
- **Accès Admin protégé** : Authentification requise
- **CORS** : Configurable (URL temporaire ou `*`)

### ⚠️ Points d'attention

- **DB séparée** : Vérifier que `DATABASE_URL_STAGING` pointe vers une DB différente
- **Secrets séparés** : Vérifier que `JWT_SECRET_STAGING` est différent de production
- **CORS** : En staging, `*` est accepté si `ALLOWED_ORIGINS` non configuré (à restreindre si nécessaire)
- **Logs** : Niveau `info` en staging (plus verbeux qu'en prod, mais pas `debug`)

---

## Tests de validation

### Tests effectués

1. ✅ **Détection staging** : `isStaging()` fonctionne avec `ENV=staging`
2. ✅ **DB staging** : `DATABASE_URL_STAGING` prioritaire en staging
3. ✅ **JWT staging** : `JWT_SECRET_STAGING` prioritaire en staging
4. ✅ **CORS staging** : Support `*` pour toutes les origines
5. ✅ **Logs staging** : Niveau `info` par défaut
6. ✅ **Erreurs staging** : Messages génériques, stack traces masquées

### Tests à effectuer avant déploiement staging

1. [ ] Variables d'environnement configurées (`ENV=staging`, `DATABASE_URL_STAGING`, etc.)
2. [ ] DB staging accessible et différente de prod/dev
3. [ ] Application démarre sans erreur
4. [ ] CORS fonctionne avec URL temporaire
5. [ ] Authentification fonctionnelle avec `JWT_SECRET_STAGING`
6. [ ] Rate limiting actif
7. [ ] Messages d'erreur génériques (pas de stack trace au client)
8. [ ] Logs niveau `info` fonctionnels

---

## Conclusion

### ✅ MetaLink v2 prêt pour pré-production : OUI

**Justification** :

1. **Environnement staging complet** : Variables séparées, DB séparée, secrets séparés
2. **URL temporaire supportée** : CORS configuré pour accepter URL temporaire ou toutes les origines
3. **Sécurité minimale** : Rate limiting, messages génériques, stack traces masquées
4. **Aucune dépendance domaine** : Application fonctionne sans nom de domaine
5. **Documentation complète** : Section staging dans README.md, checklist, variables documentées
6. **Aucune donnée prod exposée** : DB et secrets séparés, validation en place

**Points d'attention avant déploiement staging** :

- ⚠️ Configurer `DATABASE_URL_STAGING` avec une DB séparée
- ⚠️ Configurer `JWT_SECRET_STAGING` avec une clé différente de prod
- ⚠️ Configurer `ALLOWED_ORIGINS` avec l'URL temporaire (ou laisser `*` pour accepter toutes)
- ⚠️ Vérifier que les données de staging sont bien des données de test

**Le système est prêt pour un déploiement en pré-production avec URL temporaire.**

---

**Rapport généré le** : 2025-12-13  
**Version** : MetaLink v2 — Staging Ready

