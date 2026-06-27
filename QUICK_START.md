# ⚡ QUICK START - Démarrer en 5 Minutes

## 📦 Installation

```bash
# 1. Installer les dépendances
npm install

# 2. Copier la config
cp .env.example .env

# 3. Démarrer
npm start

# 4. Ouvrir http://localhost:3000
```

**Fini! 🎉**

---

## 👤 Se Connecter

Utiliser l'un des comptes par défaut:

| Login | Mot de passe | Rôle |
|-------|-------------|------|
| admin | admin | Admin |
| cashier | cashier | Caissier |
| manager | manager | Gestionnaire |
| stock | stock | Stock |

---

## 🛒 Faire une Vente (Tuto 2 Min)

1. Login → **Dashboard** (voir les stats)
2. Cliquer sur **Ventes**
3. Chercher un produit dans "Rechercher produit"
4. Cliquer le bouton **➕** pour ajouter au panier
5. Modifier la quantité si besoin
6. Cliquer **💾 Valider** pour confirmer la vente
7. Le panier se vide et le ticket incremente

---

## 📊 Sections Disponibles

| Section | Utilité |
|---------|---------|
| 📊 Dashboard | Voir les stats et tendances |
| 🛒 Ventes | Enregistrer les ventes |
| 📦 Produits | Gérer le catalogue |
| 👥 Clients | Stocker infos clients |
| 📈 Stock | Voir et ajuster le stock |
| 📋 Rapports | Voir les rapports journaliers/mensuels |
| 👨‍💼 Utilisateurs | Gérer les users et rôles |
| ⚙️ Paramètres | Configuration |

---

## 🔄 Passer en Mode Production

### Option A: CouchDB Online (Recommandé)

1. Créer compte IBM Cloudant: https://cloud.ibm.com
2. Créer instance Cloudant (plan Lite = gratuit 20GB/mois)
3. Récupérer les credentials

4. Éditer `.env`:
```
DATABASE_MODE=remote
COUCHDB_URL=https://username:password@host.cloudant.com
DB_USER=username
DB_PASSWORD=password
AUTO_SYNC=true
```

5. Redémarrer: `npm start`

6. Les données syncroniseront automatiquement! ✅

### Option B: Vercel (Gratuit)

1. Push sur GitHub: `git push`
2. Aller sur https://vercel.com
3. "New Project" → Importer le repo
4. Ajouter les variables d'env (DATABASE_MODE, COUCHDB_URL, etc.)
5. Deploy! 🚀

---

## 🆘 Ça Ne Marche Pas?

### Erreur: "npm: command not found"
→ Installer Node.js: https://nodejs.org

### Port 3000 occupé
```bash
# Windows
netstat -ano | find "3000"
taskkill /PID <PID> /F

# Mac/Linux
lsof -i :3000
kill -9 <PID>
```

### "Cannot reach database"
Vérifier que COUCHDB_URL, DB_USER, DB_PASSWORD sont corrects dans `.env`

→ Plus d'aide: [TROUBLESHOOTING.md](./TROUBLESHOOTING.md)

---

## 📚 Documentation Complète

- **Déploiement**: [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md)
- **Cloud Solutions**: [CLOUD_DEPLOYMENT.md](./CLOUD_DEPLOYMENT.md)
- **Problèmes**: [TROUBLESHOOTING.md](./TROUBLESHOOTING.md)
- **Checklist**: [DEPLOYMENT_CHECKLIST.md](./DEPLOYMENT_CHECKLIST.md)

---

## 🎯 Prochaines Étapes

1. ✅ Tester localement (5 min)
2. ✅ Ajouter des produits
3. ✅ Faire quelques ventes
4. ✅ Configurer CouchDB online
5. ✅ Déployer en production
6. ✅ Changer les mots de passe par défaut

---

## 💡 Tips & Tricks

- **Export des données**: Utiliser l'onglet Paramètres
- **Imprimer une facture**: Cliquer 🖨️ dans les ventes
- **Voir le stock**: Section Stock (alertes rouge/jaune/vert)
- **Rapports**: Section Rapports (quotidiens/mensuels)
- **Offline**: L'app fonctionne même sans Internet!

---

**C'est tout! Vous êtes prêt à utiliser POS Pro. 🚀**

Questions? → Voir [TROUBLESHOOTING.md](./TROUBLESHOOTING.md)
