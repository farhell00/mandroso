# 📊 POS PRO - Système de Gestion de Magasin

## Prêt pour la Production ✅

Une application web moderne pour gérer votre magasin avec:
- ✅ Gestion des ventes en temps réel
- ✅ Gestion des stocks
- ✅ Rapports et statistiques
- ✅ Multi-utilisateurs avec contrôle d'accès
- ✅ Base de données en ligne (CouchDB)
- ✅ Synchronisation automatique

---

## 🚀 Démarrage Rapide

### Mode Local (Développement)
```bash
npm install
npm start
# Accessible sur http://localhost:3000
```

### Mode Production (CouchDB Online)
```bash
# 1. Créer un compte sur IBM Cloudant (gratuit)
# https://cloud.ibm.com/catalog/services/cloudant

# 2. Configurer .env
cp .env.example .env

# 3. Éditer .env avec vos identifiants
DATABASE_MODE=remote
COUCHDB_URL=https://xxxxx.cloudant.com
DB_USER=admin
DB_PASSWORD=password

# 4. Démarrer
npm install
npm start
```

---

## 📁 Structure du Projet

```
pos-pro/
├── index-new.html           # Interface principale
├── app.js                   # Logique applicatif
├── styles.css               # Styles CSS
├── config.js                # Configuration
├── server.js                # Serveur Node.js
├── package.json             # Dépendances
├── DEPLOYMENT_GUIDE.md      # Guide complet de déploiement
├── .env.example             # Exemple de variables d'environnement
└── README.md                # Ce fichier
```

---

## 🔐 Comptes Utilisateurs Par Défaut

| Utilisateur | Mot de passe | Rôle | Permissions |
|-------------|-------------|------|------------|
| admin | admin | Administrateur | Tous |
| manager | manager | Gestionnaire | Ventes, Stock, Produits |
| cashier | cashier | Caissier | Ventes, Rapports |
| stock | stock | Stock | Produits, Stock |

⚠️ **IMPORTANT**: Changer les mots de passe en production!

---

## 📊 Fonctionnalités

### Dashboard
- Métriques en temps réel
- Graphiques de ventes
- Alertes de stock

### Ventes
- Panier interactif
- Multiple méthodes de paiement
- Remises par article
- Factures

### Stock
- Suivi automatique du stock
- Alertes de rupture
- Ajustements de stock

### Rapports
- Rapports quotidiens
- Rapports mensuels
- Statistiques par produit

### Gestion des Clients
- Suivi des clients
- Historique d'achat
- Gestion des crédits

### Utilisateurs
- Contrôle d'accès basé sur les rôles
- Audit des actions
- Gestion des permissions

---

## 🌍 Options de Déploiement

Voir [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md) pour les détails complets:

1. **Local** - Pour développement
2. **CouchDB Online** - Production recommandée ⭐
3. **Vercel** - Gratuit et facile
4. **Heroku** - Alternative

---

## 🔧 Configuration

### Variables d'Environnement (.env)

```env
# Mode: 'local' ou 'remote'
DATABASE_MODE=local

# URL CouchDB (si remote)
COUCHDB_URL=http://localhost:5984

# Identifiants
DB_USER=admin
DB_PASSWORD=password

# Sync automatique
AUTO_SYNC=false

# Port
PORT=3000
```

---

## 📱 Navigateurs Supportés

- ✅ Chrome/Edge 90+
- ✅ Firefox 88+
- ✅ Safari 14+
- ✅ Mobile (iOS/Android)

---

## 🔐 Sécurité

- ✅ Authentification par hash PBKDF2
- ✅ Contrôle d'accès basé sur les rôles
- ✅ HTTPS en production
- ✅ Audit des actions utilisateurs

---

## 📝 License

MIT License - Libre d'utilisation

---

## 🤝 Support

Pour plus d'informations:
- Documentation: [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md)
- PouchDB: https://pouchdb.com/
- CouchDB: https://couchdb.apache.org/

---

**Prêt pour la production? 🚀 Suivez le [guide de déploiement](./DEPLOYMENT_GUIDE.md)**
```

Remarques :
- Si votre environnement bloque l'accès `file://`, servez le dossier local via un petit serveur HTTP, par exemple :

```bash
python -m http.server 8000
# puis ouvrir http://localhost:8000/index.html ou adapter le test pour utiliser http://localhost:8000/
```


