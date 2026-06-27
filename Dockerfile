FROM node:18-alpine

WORKDIR /app

# Copier les fichiers
COPY package*.json ./
COPY . .

# Installer les dépendances
RUN npm install --production

# Exposer le port
EXPOSE 3000

# Variables d'environnement par défaut
ENV DATABASE_MODE=local
ENV PORT=3000
ENV AUTO_SYNC=false

# Démarrer l'application
CMD ["npm", "start"]
