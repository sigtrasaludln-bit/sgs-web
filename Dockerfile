# Web SGS (React + Vite) para Railway.
# Etapa 1: compila la web. Etapa 2: Caddy sirve los archivos y reenvía /api al backend por la red privada de Railway.
FROM node:24-alpine AS compilar
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM caddy:2-alpine
COPY Caddyfile /etc/caddy/Caddyfile
COPY --from=compilar /app/dist /srv
