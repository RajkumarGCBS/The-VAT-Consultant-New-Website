# ---- 1. Build the React homepage ----
FROM node:22-alpine AS client
WORKDIR /client
COPY client/package*.json ./
RUN npm ci
COPY client/ ./
RUN npm run build

# ---- 2. The server ----
FROM node:22-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY . .
COPY --from=client /client/dist ./client/dist
RUN mkdir -p storage/uploads && chown -R node:node storage
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s CMD wget -qO- --header="X-Requested-With: tvc" http://127.0.0.1:3000/api/public/health || exit 1
CMD ["sh", "-c", "node scripts/migrate.js && node src/server.js"]
