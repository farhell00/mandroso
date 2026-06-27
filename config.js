// ==================== CONFIGURATION DEPLOYMENT ====================
// Configuration pour le déploiement avec base de données en ligne

const ENV = (typeof process !== 'undefined' && process.env) ? process.env : {};

const CONFIG = {
  // Mode: 'local' (PouchDB local) ou 'remote' (CouchDB en ligne)
  DATABASE_MODE: 'local', // Changer en 'remote' pour utiliser CouchDB en ligne
  
  // URL de la base de données CouchDB en ligne (si DATABASE_MODE = 'remote')
  COUCHDB_URL: ENV.COUCHDB_URL || 'http://localhost:5984',
  
  // Nom de la base de données
  DB_NAME: 'pos_pro_db',
  
  // Utilisateur/Mot de passe CouchDB (optionnel)
  DB_USER: ENV.DB_USER || null,
  DB_PASSWORD: ENV.DB_PASSWORD || null,
  
  // Auto-synchronisation
  AUTO_SYNC: ENV.AUTO_SYNC === 'true' || false,
  
  // Interval de sync en ms (30s)
  SYNC_INTERVAL: 30000,
  
  // Version de l'app
  APP_VERSION: '1.0.0',
  
  // Obtenir l'URL complète de la DB
  getDbUrl: function() {
    if (this.DATABASE_MODE === 'remote') {
      if (this.DB_USER && this.DB_PASSWORD) {
        const encoded = btoa(`${this.DB_USER}:${this.DB_PASSWORD}`);
        return `${this.COUCHDB_URL}/${this.DB_NAME}`;
      }
      return `${this.COUCHDB_URL}/${this.DB_NAME}`;
    }
    return this.DB_NAME; // Mode local
  }
};

// Exporter pour utilisation
if (typeof window !== 'undefined') {
  window.CONFIG = CONFIG;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = CONFIG;
}
