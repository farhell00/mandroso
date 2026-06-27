# ✅ CHECKLIST DE DÉPLOIEMENT - POS Pro

## ⚡ Déploiement Rapide (5 min)

### Vercel
- [ ] `npm install` localement et test `npm start`
- [ ] Ajouter variables: `NODE_ENV=production`, `DATABASE_MODE=remote`, `COUCHDB_URL`, `ALLOWED_ORIGIN=https://votre-domaine`
- [ ] Déployer et tester `/api/health`
- [ ] Vérifier login + vente + rapport

### Render
- [ ] Build command: `npm install`
- [ ] Start command: `npm start`
- [ ] Variables: `NODE_ENV=production`, `DATABASE_MODE=remote`, `COUCHDB_URL`, `ALLOWED_ORIGIN=https://votre-domaine`
- [ ] Tester HTTPS + synchronisation

### Railway
- [ ] Connecter repo et activer service web
- [ ] Variables: `NODE_ENV=production`, `DATABASE_MODE=remote`, `COUCHDB_URL`, `ALLOWED_ORIGIN=https://votre-domaine`
- [ ] Vérifier logs serveur et endpoint santé

---

## Phase 1: Préparation Local (Avant Déploiement)

### Code et Configuration
- [ ] Cloner/créer le repo Git
- [ ] Installer Node.js 14+
- [ ] `npm install` sans erreurs
- [ ] `npm start` fonctionne sur http://localhost:3000
- [ ] Tester l'interface dans 3 navigateurs différents

### Données et Base de Données
- [ ] Tester mode local (DATABASE_MODE=local)
- [ ] Vérifier que les données sont persistantes
- [ ] Tester export/import JSON
- [ ] Créer des données de test

### Sécurité Local
- [ ] Tester les 4 utilisateurs par défaut
- [ ] Tester les permissions par rôle
- [ ] Vérifier que les données sensibles ne sont pas loggées

---

## Phase 2: Configuration Cloud (Avant Production)

### Créer Compte Cloud Database
- [ ] Créer compte IBM Cloudant (ou alternative)
- [ ] Créer instance Cloudant gratuit (20GB/mois)
- [ ] Récupérer les credentials (URL, username, password)
- [ ] Tester la connexion CouchDB
- [ ] Activer CORS si nécessaire

### Configurar Variables d'Environnement
- [ ] Créer fichier `.env` à partir de `.env.example`
- [ ] Ajouter DATABASE_MODE=remote
- [ ] Ajouter COUCHDB_URL (credentials inclus)
- [ ] Ajouter DB_USER et DB_PASSWORD
- [ ] Activer AUTO_SYNC=true
- [ ] Tester localement avec la DB distante

### Tester la Synchronisation
- [ ] Ajouter un produit localement
- [ ] Vérifier qu'il apparaît dans Cloudant
- [ ] Ajouter un produit via Cloudant
- [ ] Vérifier qu'il apparaît dans l'app
- [ ] Tester offline/online sync

---

## Phase 3: Sécurité Production

### Authentification
- [ ] Changer mot de passe admin (admin → STRONG_PASSWORD)
- [ ] Changer mot de passe manager (manager → STRONG_PASSWORD)
- [ ] Changer mot de passe cashier (cashier → STRONG_PASSWORD)
- [ ] Changer mot de passe stock (stock → STRONG_PASSWORD)
- [ ] Tester login avec nouveaux mots de passe

### Base de Données
- [ ] Sécuriser les credentials CouchDB
- [ ] Activer HTTPS pour COUCHDB_URL
- [ ] Configurer les permissions CouchDB
- [ ] Tester les backups automatiques
- [ ] Avoir un plan de recovery

### Serveur
- [ ] Configurer HTTPS sur le domaine
- [ ] Configurer les headers de sécurité
- [ ] Tester avec https:// uniquement
- [ ] Activer le CORS pour le domaine seulement

---

## Phase 4: Déploiement

### Préparer le Repository Git
- [ ] Créer repo GitHub public (pour Vercel/Render)
- [ ] Ajouter .gitignore (inclure .env, node_modules/)
- [ ] Push le code
- [ ] Vérifier que les fichiers sensibles ne sont pas publics

### Déployer l'App

#### Option A: Vercel (Recommandé)
- [ ] Aller sur vercel.com
- [ ] "New Project" → Importer repo GitHub
- [ ] Configurer variables d'env:
  - DATABASE_MODE=remote
  - COUCHDB_URL=...
  - DB_USER=...
  - DB_PASSWORD=...
- [ ] Cliquer "Deploy"
- [ ] Attendre que le déploiement soit complet
- [ ] Tester sur l'URL Vercel

#### Option B: Railway.app
- [ ] Aller sur railway.app
- [ ] Créer nouveau projet
- [ ] Connecter repo GitHub
- [ ] Ajouter CouchDB addon
- [ ] Railway configure automatiquement
- [ ] Tester après déploiement

#### Option C: Docker
- [ ] Vérifier que Dockerfile est correct
- [ ] Builder l'image: `docker build -t pos-pro .`
- [ ] Tester localement: `docker run -p 3000:3000 pos-pro`
- [ ] Pousser sur Docker Hub ou registry privé

### Vérifier le Déploiement
- [ ] App accessible via le URL public
- [ ] Login fonctionne avec nouveaux mots de passe
- [ ] Données persistentes (vérifier dans Cloudant)
- [ ] Ventes/produits testés end-to-end
- [ ] Synchronisation fonctionne
- [ ] HTTPS activé et valide

---

## Phase 5: Post-Déploiement

### Monitoring
- [ ] Vérifier les logs (Vercel Console, etc.)
- [ ] Tester avec différents navigateurs
- [ ] Tester avec mobile (iOS/Android)
- [ ] Tester offline mode

### Backup & Recovery
- [ ] Exporter une copie des données en JSON
- [ ] Documenter la procédure de recovery
- [ ] Tester un backup/restore cycle

### Documentation
- [ ] Documenter les credentials (dans un endroit sûr)
- [ ] Documenter la procédure de mise à jour
- [ ] Créer un guide pour les utilisateurs
- [ ] Créer un guide pour l'admin

### Notification Utilisateurs
- [ ] Envoyer l'URL aux utilisateurs
- [ ] Donner les identifiants par défaut
- [ ] Indiquer qu'ils doivent changer les mots de passe
- [ ] Former les utilisateurs sur l'interface

---

## Phase 6: Maintenance Continue

### Hebdomadaire
- [ ] Vérifier les logs d'erreurs
- [ ] Vérifier la taille de la DB
- [ ] Tester une vente complète

### Mensuel
- [ ] Exporter une copie de la DB
- [ ] Vérifier les rapports
- [ ] Mettre à jour les dépendances si nécessaire
- [ ] Vérifier l'espace disque/quota Cloudant

### Annuel
- [ ] Audit de sécurité
- [ ] Mise à jour majeure si disponible
- [ ] Revue des utilisateurs et permissions

---

## 🚨 Checklist Sécurité Finale

- [ ] Pas de credentials en dur dans le code
- [ ] HTTPS obligatoire
- [ ] Mots de passe changés par défaut
- [ ] CORS restreint au domaine
- [ ] Backup automatique configuré
- [ ] Logs activés et vérifiés
- [ ] Audit trail configuré
- [ ] Plan de recovery documenté

---

## 📊 Checklist Performance

- [ ] App charge en < 3 secondes
- [ ] Pas d'erreurs dans la console
- [ ] Sync < 2 secondes
- [ ] Peut gérer 100+ produits
- [ ] Peut gérer 1000+ ventes/jour

---

## ✅ Checklist Utilisabilité

- [ ] Interface responsive (mobile OK)
- [ ] Tous les boutons fonctionnent
- [ ] Les calculs sont corrects
- [ ] Pas de typos dans les textes
- [ ] Les icônes s'affichent correctement
- [ ] Les dates sont au bon format

---

## 🎉 PRÊT POUR LA PRODUCTION?

Si tous les ✅ sont cochés → **GO LIVE!**

Sinon → Retourner à la phase correspondante

---

**Bonne chance avec votre déploiement! 🚀**

Pour l'aide:
- DEPLOYMENT_GUIDE.md - Guide détaillé
- CLOUD_DEPLOYMENT.md - Solutions cloud
- README.md - Aperçu général
