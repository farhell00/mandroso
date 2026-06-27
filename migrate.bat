@echo off
REM Script de migration des données locales vers CouchDB (Windows)

echo 🚀 Migration des donnees POS Pro
echo =================================
echo.

REM Vérifier si Node.js est installé
node --version > nul 2>&1
if errorlevel 1 (
    echo ❌ Node.js n'est pas installe
    echo Installez Node.js: https://nodejs.org
    exit /b 1
)

REM Vérifier si .env existe
if not exist ".env" (
    echo ⚠️  Fichier .env non trouve
    echo Creation d'un fichier .env...
    copy .env.example .env > nul
    echo.
    echo ✏️  Editer .env avec vos identifiants CouchDB:
    echo    DATABASE_MODE=remote
    echo    COUCHDB_URL=https://xxxxx.cloudant.com
    echo    DB_USER=admin
    echo    DB_PASSWORD=password
    echo.
    echo Puis relancer ce script
    exit /b 1
)

echo 📋 Migration des donnees locale vers CouchDB
echo.

REM Créer le script de migration
(
echo const PouchDB = require('pouchdb');
echo.
echo async function migrate^(^) {
echo   try {
echo     console.log('📊 Demarrage de la migration...');
echo     
echo     // DB locale
echo     const localDb = new PouchDB('pos_pro_db');
echo     
echo     // DB distante
echo     const remoteUrl = process.env.COUCHDB_URL + '/pos_pro_db';
echo     console.log('🌐 URL distante:', remoteUrl);
echo     
echo     const remoteDb = new PouchDB(remoteUrl, {
echo       auth: process.env.DB_USER && process.env.DB_PASSWORD ? {
echo         username: process.env.DB_USER,
echo         password: process.env.DB_PASSWORD
echo       } : undefined
echo     });
echo     
echo     // Tester la connexion
echo     try {
echo       const remoteInfo = await remoteDb.info();
echo       console.log('✅ Connexion CouchDB reussie');
echo     } catch ^(err^) {
echo       console.error('❌ Erreur de connexion CouchDB:', err.message);
echo       console.error('Verifier les identifiants dans .env');
echo       process.exit(1);
echo     }
echo     
echo     // Recuperer les documents locaux
echo     const localDocs = await localDb.allDocs^({ include_docs: true }^);
echo     console.log(`📈 Documents locaux trouves: ${localDocs.rows.length}`);
echo     
echo     if ^(localDocs.rows.length === 0^) {
echo       console.log('ℹ️  Aucune donnee locale a migrer');
echo       process.exit(0);
echo     }
echo     
echo     // Migrer
echo     let success = 0;
echo     let errors = 0;
echo     
echo     for ^(const row of localDocs.rows^) {
echo       try {
echo         const doc = row.doc;
echo         delete doc._rev;
echo         await remoteDb.put(doc);
echo         success++;
echo         console.log(`✅ Migre: ${doc._id}`);
echo       } catch ^(err^) {
echo         if ^(err.message.includes('409'^)^) {
echo           console.log(`ℹ️  Existe deja: ${row.doc._id}`);
echo         } else {
echo           console.error(`❌ Erreur: ${row.doc._id} - ${err.message}`);
echo           errors++;
echo         }
echo       }
echo     }
echo     
echo     console.log('');
echo     console.log('📊 Resume de la migration:');
echo     console.log(`   ✅ Succes: ${success}`);
echo     console.log(`   ⚠️  Erreurs: ${errors}`);
echo     console.log('');
echo     
echo     if ^(errors === 0^) {
echo       console.log('🎉 Migration reussie!');
echo     } else {
echo       console.log('⚠️  Verifier les erreurs ci-dessus');
echo     }
echo     
echo     process.exit(0);
echo   } catch ^(err^) {
echo     console.error('❌ Erreur:', err.message);
echo     process.exit(1);
echo   }
echo }
echo.
echo migrate^(^);
) > migrate.js

echo ⏳ Execution de la migration...
echo.
node migrate.js

echo.
echo 📝 Prochaines etapes:
echo    1. Supprimer le fichier migrate.js
echo    2. Mettre DATABASE_MODE=remote dans .env
echo    3. Redemarrer l'app: npm start
echo.
echo Les donnees devraient maintenant etre synchronisees!

REM Attendre avant fermeture
pause
