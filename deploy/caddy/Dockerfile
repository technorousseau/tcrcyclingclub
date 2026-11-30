# Caddy + module de géolocalisation MaxMind (blocage par pays, voir ../blocage-pays.caddy).
# Construit sur le serveur par « docker compose up -d » (ou « docker compose build caddy » pour mettre à jour).
FROM caddy:2.10-builder-alpine AS build
RUN xcaddy build --with github.com/porech/caddy-maxmind-geolocation@v1.0.3

FROM caddy:2.10-alpine
COPY --from=build /usr/bin/caddy /usr/bin/caddy
