# 🚀 GUIDE DE DÉPLOIEMENT - POS PRO

## 📋 Table des matières
1. [Option A: Déploiement Local Simple](#option-a-local)
2. [Option B: CouchDB Online (Recommandé)](#option-b-couchdb-online)
3. [Option C: Vercel + MongoDB](#option-c-vercel)
4. [Option D: Heroku + CouchDB](#option-d-heroku)

---

## Option A: Local Simple

Parfait pour tester localement.

### Prérequis
- Node.js 14+ et npm

### Installation

```bash
# 1. Aller dans le dossier du projet
cd site-main

# 2. Installer les dépendances
npm install

# 3. Créer le fichier .env
cp .env.example .env

# 4. Laisser la configuration par défaut (local)
# DATABASE_MODE=local

# 5. Démarrer le serveur
npm start

# Le site sera accessible à http://localhost:3000
```

**Avantages:**
- ✅ Facile à mettre en place
- ✅ Pas de serveur externe
- ✅ Données stockées en local

**Inconvénients:**
- ❌ Données perdues si navigateur vidé
- ❌ Pas de synchronisation multi-appareils

---

## Option B: CouchDB Online (Recommandé ⭐)

La meilleure option pour avoir une vraie base de données en ligne.

### 1. Créer une instance CouchDB

#### Choix 1A: IBM Cloudant (Gratuit - 20 GB/mois)
- Aller sur: https://cloud.ibm.com
- Créer un compte (gratuit)
- Créer une instance Cloudant
- Récupérer les identifiants et l'URL

#### Choix 1B: CouchDB Gratuit (Démo)
- Aller sur: https://dbcore.io (Cloudant gratuit)
- Créer une instance
- Récupérer l'URL

#### Choix 1C: Self-hosted (VPS/Serveur)
```bash
# Installation Docker
docker run -d -p 5984:5984 couchdb:latest

# URL: http://your-server-ip:5984
```

### 2. Configuration

```bash
# 1. Copier .env
cp .env.example .env

# 2. Éditer .env
DATABASE_MODE=remote
COUCHDB_URL=https://yourinstance.cloudant.com
DB_USER=admin
DB_PASSWORD=your_password
AUTO_SYNC=true
```

### 3. Démarrer

```bash
npm install
npm start
```

### 4. Initialiser la DB en ligne

Sur la page du login, utiliser:
- admin/admin

Cela créera automatiquement les tables et utilisateurs par défaut.

---

## Option C: Vercel + MongoDB (Très Simple)

Déploiement gratuit sur Vercel avec une petite base de données.

### 1. Préparer le projet

```bash
# Initialiser git (si pas encore fait)
git init
git add .
git commit -m "Initial commit"

# Créer un repo sur GitHub et pousser
git remote add origin https://github.com/yourusername/pos-pro.git
git push -u origin main
```

### 2. Déployer sur Vercel

- Aller sur: https://vercel.com
- Cliquer "New Project"
- Connecter votre repo GitHub
- Configuration:
  - Root Directory: `.` (racine)
  - Build Command: (laisser vide)
  - Output Directory: (laisser vide)
  - Environment Variables:
    - `DATABASE_MODE` = `remote`
    - `COUCHDB_URL` = `https://your-couchdb.com`
    - `DB_USER` = `admin`
    - `DB_PASSWORD` = `password`

### 3. Click Deploy!

L'app sera disponible à: `https://pos-pro.vercel.app`

---

## Option D: Heroku + CouchDB (Gratuit)

### 1. Créer un compte Heroku
- https://www.heroku.com

### 2. Installer Heroku CLI
```bash
npm install -g heroku
```

### 3. Créer l'app
```bash
heroku login
heroku create pos-pro-app
```

### 4. Ajouter CouchDB
```bash
# Via Cloudant addon
heroku addons:create cloudantdb:lite
```

### 5. Configurer les variables
```bash
heroku config:set DATABASE_MODE=remote
heroku config:set COUCHDB_URL=https://your-cloudant.com
heroku config:set DB_USER=admin
heroku config:set DB_PASSWORD=password
heroku config:set AUTO_SYNC=true
```

### 6. Déployer
```bash
git push heroku main
```

L'app sera accessible à: `https://pos-pro-app.herokuapp.com`

---

## 🔐 Sécurité pour Production

### 1. Authentification SSL/TLS
```
COUCHDB_URL=https://secure-server.com (toujours HTTPS)
```

### 2. Identifier les utilisateurs
```bash
# Changer les mots de passe par défaut!
# Dans l'interface admin -> Utilisateurs
admin / admin → Changer le mot de passe
cashier / cashier → Changer le mot de passe
manager / manager → Changer le mot de passe
```

### 3. Backup
Configurer des backups automatiques via CouchDB:
```bash
# CouchDB peut exporter en JSON
GET /_all_docs?include_docs=true > backup.json
```

---

## 📊 Configuration Recommandée pour Production

```
DATABASE_MODE=remote
COUCHDB_URL=https://your-secure-couchdb.com
DB_USER=admin
DB_PASSWORD=STRONG_PASSWORD_HERE
AUTO_SYNC=true
APP_VERSION=1.0.0
```

---

## 🐛 Troubleshooting

### Erreur: "Cannot reach database"
```
→ Vérifier que COUCHDB_URL est correct
→ Vérifier les identifiants DB_USER et DB_PASSWORD
→ Vérifier la connectivité Internet
```

### Erreur: "CORS error"
```
→ Sur CouchDB, autoriser CORS:
  _utils → Configuration → httpd → enable_cors = true
  cors → origins = *
```

### Données ne synchronisent pas
```
→ Vérifier AUTO_SYNC=true
→ Vérifier la connexion Internet
→ Vérifier les logs du navigateur (F12 → Console)
```

---

## 🎯 Prochaines étapes

1. ✅ Tester localement (Option A)
2. ✅ Configurer CouchDB (Option B recommandée)
3. ✅ Changer les mots de passe par défaut
4. ✅ Déployer en production
5. ✅ Configurer les backups

---

**Questions?** Consultez la documentation:
- PouchDB: https://pouchdb.com/
- CouchDB: https://couchdb.apache.org/
- Vercel: https://vercel.com/docs
- Heroku: https://devcenter.heroku.com/

---

**Bonne chance avec POS Pro! 🚀**
