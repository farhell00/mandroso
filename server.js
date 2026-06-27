// ==================== SERVER.JS - DÉPLOIEMENT ====================
// Serveur Node.js simple pour servir POS Pro avec support CouchDB

const express = require('express');
const path = require('path');
const dotenv = require('dotenv');
const http = require('http');

// Charger les variables d'environnement
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;
const NODE_ENV = process.env.NODE_ENV || 'development';
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || '*';

// Middleware
app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));

app.use((req, res, next) => {
  // Baseline hardening headers for browser security.
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  if (NODE_ENV === 'production') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
});

app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (ALLOWED_ORIGIN === '*' || !origin || origin === ALLOWED_ORIGIN) {
    res.setHeader('Access-Control-Allow-Origin', ALLOWED_ORIGIN === '*' ? '*' : origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const ms = Date.now() - start;
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl} ${res.statusCode} ${ms}ms`);
  });
  next();
});

app.use(express.static(path.join(__dirname)));

// ==================== ROUTES ====================

// Route racine
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// API: Config (pour le frontend)
app.get('/api/config', (req, res) => {
  res.json({
    DATABASE_MODE: process.env.DATABASE_MODE || 'local',
    COUCHDB_URL: process.env.COUCHDB_URL || 'http://localhost:5984',
    DB_NAME: 'pos_pro_db',
    AUTO_SYNC: process.env.AUTO_SYNC === 'true',
    APP_VERSION: '1.0.0',
    NODE_ENV,
    ALLOWED_ORIGIN
  });
});

// API: Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
});

// API: Proxy CouchDB (optionnel - pour CORS)
app.post('/api/sync', (req, res) => {
  res.json({
    message: 'Sync endpoint - configure CouchDB URL in environment'
  });
});

// Démarrer le serveur
const server = http.createServer(app);
server.listen(PORT, () => {
  console.log(`🚀 POS Pro Server running on http://localhost:${PORT}`);
  console.log(`🛡️ Node Env: ${NODE_ENV}`);
  console.log(`🔐 Allowed Origin: ${ALLOWED_ORIGIN}`);
  console.log(`📊 Database Mode: ${process.env.DATABASE_MODE || 'local'}`);
  console.log(`🌍 CouchDB URL: ${process.env.COUCHDB_URL || 'local storage'}`);
});

// Gestion des erreurs
process.on('unhandledRejection', (err) => {
  console.error('❌ Unhandled Rejection:', err);
});

module.exports = server;
