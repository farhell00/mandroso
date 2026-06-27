#!/bin/bash
# Script de migration des données locales vers CouchDB

echo "🚀 Migration des données POS Pro"
echo "================================="
echo ""

# Vérifier si Node.js est installé
if ! command -v node &> /dev/null; then
    echo "❌ Node.js n'est pas installé"
    echo "Installez Node.js: https://nodejs.org"
    exit 1
fi

# Vérifier les variables d'env
if [ ! -f ".env" ]; then
    echo "⚠️  Fichier .env non trouvé"
    echo "Création d'un fichier .env..."
    cp .env.example .env
    echo ""
    echo "✏️  Éditer .env avec vos identifiants CouchDB:"
    echo "   DATABASE_MODE=remote"
    echo "   COUCHDB_URL=https://xxxxx.cloudant.com"
    echo "   DB_USER=admin"
    echo "   DB_PASSWORD=password"
    echo ""
    echo "Puis relancer ce script"
    exit 1
fi

# Sourcer le fichier .env
source .env

echo "📋 Configuration:"
echo "   Mode: $DATABASE_MODE"
echo "   URL: $COUCHDB_URL"
echo "   Auto-sync: $AUTO_SYNC"
echo ""

# Créer le script de migration Node.js
cat > migrate.js << 'EOF'
const PouchDB = require('pouchdb');

async function migrate() {
  try {
    console.log('📊 Démarrage de la migration...');
    
    // DB locale
    const localDb = new PouchDB('pos_pro_db');
    
    // DB distante
    const remoteUrl = process.env.COUCHDB_URL + '/pos_pro_db';
    console.log('🌐 URL distante:', remoteUrl);
    
    const remoteDb = new PouchDB(remoteUrl, {
      auth: process.env.DB_USER && process.env.DB_PASSWORD ? {
        username: process.env.DB_USER,
        password: process.env.DB_PASSWORD
      } : undefined
    });
    
    // Tester la connexion
    try {
      const remoteInfo = await remoteDb.info();
      console.log('✅ Connexion CouchDB réussie');
    } catch (err) {
      console.error('❌ Erreur de connexion CouchDB:', err.message);
      console.error('Vérifier les identifiants dans .env');
      process.exit(1);
    }
    
    // Récupérer les documents locaux
    const localDocs = await localDb.allDocs({ include_docs: true });
    console.log(`📈 Documents locaux trouvés: ${localDocs.rows.length}`);
    
    if (localDocs.rows.length === 0) {
      console.log('ℹ️  Aucune donnée locale à migrer');
      process.exit(0);
    }
    
    // Migrer
    let success = 0;
    let errors = 0;
    
    for (const row of localDocs.rows) {
      try {
        const doc = row.doc;
        // Enlever _rev local pour créer un nouveau
        delete doc._rev;
        await remoteDb.put(doc);
        success++;
        console.log(`✅ Migré: ${doc._id}`);
      } catch (err) {
        if (err.message.includes('409')) {
          // Le doc existe déjà, c'est ok
          console.log(`ℹ️  Existe déjà: ${row.doc._id}`);
        } else {
          console.error(`❌ Erreur: ${row.doc._id} - ${err.message}`);
          errors++;
        }
      }
    }
    
    console.log('');
    console.log('📊 Résumé de la migration:');
    console.log(`   ✅ Succès: ${success}`);
    console.log(`   ⚠️  Erreurs: ${errors}`);
    console.log('');
    
    if (errors === 0) {
      console.log('🎉 Migration réussie!');
    } else {
      console.log('⚠️  Vérifier les erreurs ci-dessus');
    }
    
    process.exit(0);
  } catch (err) {
    console.error('❌ Erreur:', err.message);
    process.exit(1);
  }
}

migrate();
EOF

echo "⏳ Exécution de la migration..."
echo ""
node migrate.js

echo ""
echo "📝 Prochaines étapes:"
echo "   1. Supprimer le fichier migrate.js: rm migrate.js"
echo "   2. Mettre DATABASE_MODE=remote dans .env"
echo "   3. Redémarrer l'app: npm start"
echo ""
echo "Les données devraient maintenant être synchronisées!"
