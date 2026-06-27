#!/bin/bash
# Script de vérification de l'installation POS Pro

echo "🔍 VERIFICATION DE L'INSTALLATION POS PRO"
echo "=========================================="
echo ""

# Compteur de vérifications
CHECKS_PASSED=0
CHECKS_FAILED=0

# Couleurs
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Fonction pour afficher le statut
check_item() {
  local item=$1
  local result=$2
  
  if [ "$result" -eq 0 ]; then
    echo -e "${GREEN}✅${NC} $item"
    ((CHECKS_PASSED++))
  else
    echo -e "${RED}❌${NC} $item"
    ((CHECKS_FAILED++))
  fi
}

# 1. Vérifier Node.js
echo "📋 Vérifications système..."
echo ""
node --version > /dev/null 2>&1
check_item "Node.js installé" $?

npm --version > /dev/null 2>&1
check_item "npm installé" $?

echo ""
echo "📋 Vérifications fichiers..."
echo ""

# 2. Vérifier les fichiers
[ -f "package.json" ]
check_item "package.json existe" $?

[ -f ".env.example" ]
check_item ".env.example existe" $?

[ -f "config.js" ]
check_item "config.js existe" $?

[ -f "server.js" ]
check_item "server.js existe" $?

[ -f "app.js" ]
check_item "app.js existe" $?

[ -f "index.html" ]
check_item "index.html existe" $?

[ -f "styles.css" ]
check_item "styles.css existe" $?

echo ""
echo "📋 Vérifications dépendances..."
echo ""

# 3. Vérifier node_modules
if [ -d "node_modules" ]; then
  echo -e "${GREEN}✅${NC} node_modules existe"
  ((CHECKS_PASSED++))
  
  # Vérifier express
  [ -d "node_modules/express" ]
  check_item "Express installé" $?
  
  # Vérifier dotenv
  [ -d "node_modules/dotenv" ]
  check_item "dotenv installé" $?
else
  echo -e "${YELLOW}⚠️${NC} node_modules n'existe pas"
  echo "   Exécuter: npm install"
  ((CHECKS_FAILED++))
fi

echo ""
echo "📋 Vérifications documentation..."
echo ""

# 4. Vérifier la documentation
[ -f "QUICK_START.md" ]
check_item "QUICK_START.md existe" $?

[ -f "DEPLOYMENT_GUIDE.md" ]
check_item "DEPLOYMENT_GUIDE.md existe" $?

[ -f "TROUBLESHOOTING.md" ]
check_item "TROUBLESHOOTING.md existe" $?

[ -f "DEPLOYMENT_CHECKLIST.md" ]
check_item "DEPLOYMENT_CHECKLIST.md existe" $?

[ -f "INDEX.md" ]
check_item "INDEX.md existe" $?

echo ""
echo "=========================================="
echo ""
echo "📊 RÉSUMÉ"
echo -e "${GREEN}✅ Réussi: $CHECKS_PASSED${NC}"
echo -e "${RED}❌ Échoué: $CHECKS_FAILED${NC}"
echo ""

if [ $CHECKS_FAILED -eq 0 ]; then
  echo -e "${GREEN}🎉 TOUT EST OK!${NC}"
  echo ""
  echo "Prochaines étapes:"
  echo "1. npm install (si node_modules n'existe pas)"
  echo "2. npm start"
  echo "3. Ouvrir http://localhost:3000"
  echo ""
  exit 0
else
  echo -e "${RED}⚠️  ATTENTION!${NC}"
  echo ""
  echo "Problèmes détectés. Vérifier ci-dessus."
  echo ""
  exit 1
fi
