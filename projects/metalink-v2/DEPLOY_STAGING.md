# Guide de déploiement Staging — MetaLink v2

## Prérequis

- Compte sur Railway ou Render
- Base de données PostgreSQL (staging séparée)
- Node.js 18+ supporté par la plateforme

---

## 1. Préparation

### Vérifier le projet
- ✅ Projet ciblé : `projects/metalink-v2` uniquement
- ✅ Ne JAMAIS toucher : `projects/DO_NOT_TOUCH_metalink-v1`

---

## 2. Configuration des variables d'environnement

### Variables OBLIGATOIRES en staging

```bash
ENV=staging
NODE_ENV=staging

DATABASE_URL_STAGING=postgresql://user:password@host:port/database
JWT_SECRET_STAGING=clé_forte_unique_minimum_32_caractères
ALLOWED_ORIGINS=https://votre-url-staging.up.railway.app
RATE_LIMIT_ENABLED=true
LOG_LEVEL=info
PORT=process.env.PORT  # Sera fourni automatiquement par la plateforme
```

### ⚠️ Aucun fallback autorisé
- `DATABASE_URL_STAGING` est OBLIGATOIRE (l'app crash si absent)
- `JWT_SECRET_STAGING` est OBLIGATOIRE (l'app crash si absent)
- `ALLOWED_ORIGINS` doit contenir l'URL staging exacte

---

## 3. Déploiement sur Railway

### Étape 1 : Créer un nouveau projet
1. Aller sur [Railway](https://railway.app)
2. Cliquer sur "New Project"
3. Sélectionner "Deploy from GitHub repo" (ou uploader le code)

### Étape 2 : Configurer le service
1. **Build Command** : (laisser vide ou `npm install`)
2. **Start Command** : `npm start`
3. **Root Directory** : `projects/metalink-v2`

### Étape 3 : Ajouter PostgreSQL
1. Cliquer sur "+ New"
2. Sélectionner "Database" → "PostgreSQL"
3. Railway créera automatiquement `DATABASE_URL`
4. **Copier cette URL** et la mettre dans `DATABASE_URL_STAGING`

### Étape 4 : Configurer les variables d'environnement
Dans l'onglet "Variables" du service :

```
ENV=staging
NODE_ENV=staging
DATABASE_URL_STAGING=<URL_POSTGRES_RAILWAY>
JWT_SECRET_STAGING=<générer_une_clé_forte>
ALLOWED_ORIGINS=https://<nom-du-projet>.up.railway.app
RATE_LIMIT_ENABLED=true
LOG_LEVEL=info
```

**Note** : `PORT` est automatiquement fourni par Railway, ne pas le définir manuellement.

### Étape 5 : Générer le domaine
1. Aller dans l'onglet "Settings"
2. Cliquer sur "Generate Domain"
3. Railway générera une URL du type : `https://metalink-v2-production.up.railway.app`
4. **Mettre à jour** `ALLOWED_ORIGINS` avec cette URL exacte

### Étape 6 : Déployer
1. Railway déploiera automatiquement au push
2. Vérifier les logs pour confirmer le démarrage

---

## 4. Déploiement sur Render

### Étape 1 : Créer un nouveau service
1. Aller sur [Render](https://render.com)
2. Cliquer sur "New +" → "Web Service"
3. Connecter le repository GitHub

### Étape 2 : Configurer le service
1. **Name** : `metalink-v2-staging`
2. **Root Directory** : `projects/metalink-v2`
3. **Environment** : `Node`
4. **Build Command** : `npm install`
5. **Start Command** : `npm start`

### Étape 3 : Ajouter PostgreSQL
1. Aller sur "New +" → "PostgreSQL"
2. Créer une base de données staging
3. **Copier** l'URL de connexion interne
4. La mettre dans `DATABASE_URL_STAGING`

### Étape 4 : Configurer les variables d'environnement
Dans l'onglet "Environment" :

```
ENV=staging
NODE_ENV=staging
DATABASE_URL_STAGING=<URL_POSTGRES_RENDER>
JWT_SECRET_STAGING=<générer_une_clé_forte>
ALLOWED_ORIGINS=https://metalink-v2-staging.onrender.com
RATE_LIMIT_ENABLED=true
LOG_LEVEL=info
```

**Note** : `PORT` est automatiquement fourni par Render (port 10000), ne pas le définir manuellement.

### Étape 5 : Déployer
1. Render déploiera automatiquement
2. Vérifier les logs pour confirmer le démarrage

---

## 5. Tests après déploiement

### Tests à effectuer

1. **Landing page publique**
   ```
   GET https://votre-url-staging/
   ```
   ✅ Doit afficher la landing page

2. **Login Pro**
   ```
   GET https://votre-url-staging/pro/login
   ```
   ✅ Doit afficher la page de login Pro

3. **Login Admin**
   ```
   GET https://votre-url-staging/admin/login
   ```
   ✅ Doit afficher la page de login Admin

4. **Formulaire contact**
   ```
   GET https://votre-url-staging/contact-form
   ```
   ✅ Doit afficher le formulaire de contact

5. **Routes protégées**
   ```
   GET https://votre-url-staging/pro/dashboard
   GET https://votre-url-staging/admin/dashboard
   ```
   ✅ Doit retourner 401/403 (non authentifié)

6. **404 sans path exposé**
   ```
   GET https://votre-url-staging/route-inexistante
   ```
   ✅ Doit retourner `{"error": "Route non trouvée"}` (sans `path`)

7. **CORS**
   - Tester depuis une autre origine
   - ✅ Doit être refusé sauf si dans `ALLOWED_ORIGINS`

---

## 6. Vérifications de sécurité

### ✅ Checklist

- [ ] Routes `/admin` protégées (401/403 si non authentifié)
- [ ] Routes `/pro` protégées (401/403 si non authentifié)
- [ ] 404 sans path exposé
- [ ] Aucun secret exposé dans les logs
- [ ] CORS fonctionnel uniquement pour l'URL staging
- [ ] Rate limiting activé
- [ ] Stack traces non exposées au client
- [ ] Messages d'erreur génériques

---

## 7. Génération d'une clé JWT forte

### Méthode 1 : Node.js
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### Méthode 2 : OpenSSL
```bash
openssl rand -hex 32
```

### Méthode 3 : En ligne
Utiliser un générateur de clé sécurisé (minimum 32 caractères)

---

## 8. Dépannage

### L'application crash au démarrage

**Erreur** : `STAGING: DATABASE_URL_STAGING est OBLIGATOIRE`
- ✅ Vérifier que `DATABASE_URL_STAGING` est bien défini
- ✅ Vérifier que l'URL PostgreSQL est valide

**Erreur** : `STAGING: JWT_SECRET_STAGING est OBLIGATOIRE`
- ✅ Vérifier que `JWT_SECRET_STAGING` est bien défini
- ✅ Vérifier que la clé n'est pas la valeur par défaut

### CORS bloqué

**Problème** : Les requêtes depuis le frontend sont bloquées
- ✅ Vérifier que `ALLOWED_ORIGINS` contient l'URL staging exacte
- ✅ Vérifier qu'il n'y a pas d'espace dans `ALLOWED_ORIGINS`
- ✅ Format attendu : `https://metalink-v2.up.railway.app` (sans slash final)

### Base de données non accessible

**Problème** : Erreur de connexion à la DB
- ✅ Vérifier que la base PostgreSQL est bien créée
- ✅ Vérifier que `DATABASE_URL_STAGING` utilise l'URL interne (pour Railway/Render)
- ✅ Vérifier que les migrations sont appliquées (si nécessaire)

---

## 9. Logs

### Voir les logs

**Railway** :
- Onglet "Deployments" → Cliquer sur le déploiement → "View Logs"

**Render** :
- Onglet "Logs" dans le dashboard du service

### Niveaux de log en staging
- `LOG_LEVEL=info` : Affiche les logs info, warn, error
- Stack traces : Activées (pour debug)
- Messages d'erreur client : Génériques (pas de stack)

---

## 10. Confirmation finale

### ✅ Checklist de déploiement

- [ ] URL staging générée et fonctionnelle
- [ ] Variables d'environnement configurées (toutes obligatoires)
- [ ] Base de données staging séparée et accessible
- [ ] Landing page accessible
- [ ] Login Pro/Admin fonctionnels
- [ ] Formulaire contact fonctionnel
- [ ] Routes protégées sécurisées
- [ ] CORS configuré correctement
- [ ] Aucune donnée production exposée
- [ ] Aucune modification dans `projects/DO_NOT_TOUCH_metalink-v1`

---

## Support

En cas de problème :
1. Vérifier les logs de la plateforme
2. Vérifier que toutes les variables d'environnement sont définies
3. Vérifier que la base de données est accessible
4. Vérifier que le PORT est bien utilisé (fourni automatiquement)

---

**Dernière mise à jour** : 2025-12-13

