# Servidor del panel: Node chico, sin dependencias de desarrollo y sin correr como root.
FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY src ./src
# Carpeta de datos (se monta como volumen): con dueño "node" para que pueda escribir
RUN mkdir -p /app/storage && chown -R node:node /app/storage
USER node
EXPOSE 3008
CMD ["node", "src/index.js"]
