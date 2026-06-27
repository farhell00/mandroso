# 🆘 TROUBLESHOOTING - Problèmes Courants & Solutions

## 🚨 Erreurs au Démarrage

### "ERR! npm ERR! code ENOENT"
```
❌ Problème: npm install a échoué
✅ Solution:
1. Supprimer node_modules: rm -rf node_modules
2. Supprimer package-lock.json: rm package-lock.json
3. Réinstaller: npm install
4. Redémarrer: npm start
```

### "Error: listen EADDRINUSE :::3000"
```
❌ Problème: Le port 3000 est déjà utilisé
✅ Solution 1 (Windows):
  netstat -ano | find "3000"
  taskkill /PID <PID> /F

✅ Solution 2 (Mac/Linux):
  lsof -i :3000
  kill -9 <PID>

✅ Solution 3: Utiliser un autre port
  PORT=3001 npm start
```

---

## 🗄️ Problèmes de Base de Données

### "Cannot reach database"
```
❌ Problème: Impossible de se connecter à CouchDB
✅ Vérifier:
1. COUCHDB_URL est correct dans .env
2. Les identifiants (DB_USER, DB_PASSWORD) sont corrects
3. La connexion Internet fonctionne
4. L'URL commence par https:// (pas http://)
5. CouchDB est accessible: curl https://yoururl.cloudant.com
```

### "CORS error: No 'Access-Control-Allow-Origin' header"
```
❌ Problème: CouchDB n'autorise pas les requêtes cross-origin
✅ Solution pour Cloudant:
1. Aller dans le dashboard Cloudant
2. Account → CORS
3. Cocher: All domains
4. Attendre quelques minutes pour appliquer
```

### "Erreur 401 Unauthorized"
```
❌ Problème: Les identifiants sont incorrects
✅ Solutions:
1. Vérifier DB_USER dans .env (exemple: "admin")
2. Vérifier DB_PASSWORD dans .env (mot de passe exact)
3. Réinitialiser le mot de passe dans CouchDB
4. Tester directement:
   curl -u admin:password https://xxxxx.cloudant.com/
```

### "Erreur 409 Conflict"
```
❌ Problème: Le document existe déjà avec une révision différente
✅ Solutions:
1. Actualiser la page (F5)
2. Vérifier que 2 appareils ne modifient pas le même doc simultanément
3. Vider le cache du navigateur
4. Autoriser la synchronisation automatique
```

---

## 🔐 Problèmes d'Authentification

### "Identifiants par défaut ne fonctionnent pas"
```
❌ Problème: admin/admin ou cashier/cashier refusé
✅ Solutions:
1. Vérifier que vous êtes en mode local ou remote correct
2. Vérifier que la base a été initialisée:
   - Aller sur l'app
   - Login devrait initialiser les utilisateurs
3. Vider le cache du navigateur (Ctrl+Shift+Delete)
4. Essayer depuis un navigateur différent
```

### "Oubli du mot de passe admin"
```
❌ Problème: Impossible de se connecter
✅ Solution 1 (Local): Réinitialiser les données
  Ouvrir DevTools (F12)
  Aller à Application → Storage
  Supprimer pos_pro_db
  Recharger la page
  Utiliser admin/admin pour réinitialiser

✅ Solution 2 (Remote): Demander une réinitialisation à l'admin Cloudant
```

---

## 🌐 Problèmes de Synchronisation

### "Les données ne synchronisent pas"
```
❌ Problème: Les données ne remontent pas vers CouchDB
✅ Vérifier:
1. DATABASE_MODE=remote dans .env
2. AUTO_SYNC=true dans .env
3. COUCHDB_URL est correct
4. Connexion Internet fonctionne (vérifier DevTools)
5. Les logs dans la console (F12 → Console)

✅ Forcer la sync:
  Ouvrir console (F12 → Console)
  db.sync(remoteDb, { live: true })
```

### "Sync loop infini"
```
❌ Problème: L'app est lente, sync ne s'arrête pas
✅ Solutions:
1. Vérifier la connexion réseau (peut-être instable)
2. Relancer le serveur: Ctrl+C puis npm start
3. Vérifier que la DB distante n'a pas de problèmes
4. Réduire AUTO_SYNC à false et sync manuellement
```

### "Données différentes sur local et remote"
```
❌ Problème: Conflit de données entre appareils
✅ Solutions:
1. Laisser la sync se résoudre d'elle-même (quelques secondes)
2. Actualiser la page (F5)
3. Vérifier les deux versionsdan DevTools
4. Manuellement choisir la bonne version
```

---

## 🔧 Problèmes de Déploiement

### "App accessible mais la DB n'a pas de données"
```
❌ Problème: Déployé sur Vercel mais pas de données
✅ Solutions:
1. Vérifier que les variables d'env sont correctes
   Vercel Dashboard → Settings → Environment Variables
2. Redéployer après changement d'env:
   git push (force redeploy automatique)
3. Vérifier que AUTO_SYNC=true
4. Tester la connexion manuelle dans DevTools:
   > await db.info()
```

### "Erreur 404 après déploiement"
```
❌ Problème: L'app n'affiche que 404
✅ Solutions:
1. Vérifier que index-new.html est à la racine
2. Vérifier que server.js sert correctement les fichiers:
   app.use(express.static('.'))
3. Vérifier les logs Vercel/Render pour les erreurs
4. Reconstruire: git push ou redeploy manuellement
```

### "Stylesheet/JavaScript ne charge pas"
```
❌ Problème: CSS ou JS ne s'appliquent pas
✅ Solutions:
1. Rafraîchir le cache (Ctrl+Shift+R ou Cmd+Shift+R)
2. Vérifier les chemins des fichiers:
   <link rel="stylesheet" href="styles.css">
   <script src="app.js"></script>
3. Vérifier les logs de la console (F12)
4. Vérifier que les fichiers existent dans le dossier racine
```

---

## 📊 Problèmes de Performance

### "L'app est très lente"
```
❌ Problème: Chargement lent
✅ Solutions:
1. Vérifier le temps de réponse CouchDB:
   curl -w "Response time: %{time_total}s" https://xxx
2. Vérifier la taille de la base:
   Dans CouchDB: GET /pos_pro_db
3. Réduire AUTO_SYNC à true (déjà fait par défaut)
4. Utiliser un CDN pour PouchDB si possible
5. Vérifier la connexion Internet
```

### "Panier ne met pas à jour"
```
❌ Problème: Ajouter au panier n'affiche rien
✅ Solutions:
1. Vérifier la console (F12) pour les erreurs
2. Vérifier que le produit a un prix et un stock
3. Vérifier que JavaScript est activé
4. Actualiser la page (F5)
5. Tester dans un navigateur différent
```

---

## 🛠️ Commandes de Debugging

### Vérifier la configuration
```bash
# Afficher le fichier .env (sans les valeurs sensibles)
cat .env | grep -v PASSWORD

# Vérifier la connexion CouchDB
curl -u admin:password https://xxxxx.cloudant.com/

# Tester le serveur Node
npm start

# Vérifier les dépendances
npm list
```

### Dans la Console du Navigateur (F12)
```javascript
// Afficher la configuration
console.log(CONFIG)

// Vérifier la DB locale
console.log(db)

// Vérifier le panier
console.log(window.currentCart)

// Vérifier l'utilisateur
console.log(currentUser)

// Tester la connexion distante
await db.info()

// Forcer la synchronisation
db.sync(remoteDb, { live: true })
```

---

## 📞 Problèmes Sans Solution Simple

Si le problème persiste:

1. **Vérifier les logs**
   - Localement: `npm start` affiche les erreurs
   - Vercel: Dashboard → Deployments → Logs
   - Render: Dashboard → Logs

2. **Vérifier la status page**
   - IBM Cloudant: https://cloud.ibm.com/status
   - Vercel: https://vercel.statuspage.io/
   - Render: https://render.statuspage.io/

3. **Vérifier les documentations**
   - PouchDB: https://pouchdb.com/api.html
   - CouchDB: https://docs.couchdb.org/
   - Vercel: https://vercel.com/support

4. **Chercher sur Stack Overflow**
   - https://stackoverflow.com/questions/tagged/pouchdb
   - https://stackoverflow.com/questions/tagged/couchdb

---

## ✅ Sanity Check Complet

Exécuter cette checklist pour vérifier que tout fonctionne:

```javascript
// Dans la console (F12 → Console)

// 1. Configuration
console.log('DATABASE_MODE:', CONFIG.DATABASE_MODE)
console.log('COUCHDB_URL:', CONFIG.COUCHDB_URL)

// 2. DB locale
await db.info()

// 3. Utilisateur
console.log('currentUser:', currentUser)

// 4. Panier
console.log('Panier:', window.currentCart.length, 'items')

// 5. Produits
const products = await db.allDocs({ key: 'products' })
console.log('Produits:', products.rows.length)

// 6. Sync
db.sync(remoteDb, { live: true })
  .on('complete', () => console.log('✅ Sync OK'))
  .on('error', (err) => console.error('❌ Sync Error:', err))
```

Si tous les résultats sont OK → ✅ **Tout fonctionne!**

---

**Besoin d'aide? Consultez les guides:**
- [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md)
- [CLOUD_DEPLOYMENT.md](./CLOUD_DEPLOYMENT.md)
- [README.md](./README.md)
