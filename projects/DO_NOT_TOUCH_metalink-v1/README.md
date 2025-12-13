# MetaLink v1

Ancien projet MetaLink - Version de référence.

## 📋 Description

Version initiale du projet MetaLink avec :
- Interface HTML/CSS/JS vanilla
- Stockage des données en localStorage
- Espace Pro pour les commerciaux
- Espace Admin pour la gestion globale
- Formulaire public de contact

## 🚀 Lancement

### Option 1 : Serveur HTTP simple

```bash
# Python 3
python -m http.server 8000

# Node.js
npx serve .

# PHP
php -S localhost:8000
```

Puis ouvrir `http://localhost:8000` dans votre navigateur.

### Option 2 : Ouvrir directement

Ouvrir `index.html` dans un navigateur (certaines fonctionnalités peuvent ne pas fonctionner à cause des restrictions CORS).

## 📁 Structure

```
metalink-v1/
├── index.html              # Page d'accueil
├── pro-login.html          # Connexion espace pro
├── pro-dashboard.html      # Dashboard commercial
├── panel-metainfo-login.html  # Connexion admin
├── panel-metainfo.html     # Dashboard admin
├── css/                    # Styles
├── js/                     # Scripts JavaScript
├── image/                  # Images
└── pages/                  # Pages supplémentaires
```

## 🔐 Accès

### Espace Pro
- URL : `pro-login.html`
- Identifiants : Voir la documentation du projet

### Espace Admin
- URL : `panel-metainfo-login.html`
- Identifiant : `nono` ou `admin@metalink.website`
- Mot de passe : `0000`
- 2FA : Code affiché dans la console (mode développement)

## ⚠️ Notes

- Ce projet utilise localStorage pour le stockage des données
- Aucune base de données backend
- Version de référence - ne pas modifier pour le développement v2
- Consulter `ADMIN_README.md` pour la documentation complète de l'espace admin

