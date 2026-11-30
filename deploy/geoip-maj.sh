#!/bin/sh
# Service « geoip » : garde à jour /geoip/GeoLite2-City.mmdb pour /api/region/ (accueil personnalisé).
# Source : la même redistribution gratuite de GeoLite2 que celle qu'utilise Umami (aucune clé requise).
# Avec MAXMIND_LICENSE_KEY dans .env, on télécharge directement chez MaxMind (compte gratuit).
# Vérifie une fois par jour, retélécharge si le fichier a plus de 7 jours.
set -u
DEST=/geoip/GeoLite2-City.mmdb
while true; do
  if [ ! -s "$DEST" ] || [ -n "$(find "$DEST" -mtime +7 2>/dev/null)" ]; then
    if [ -n "${MAXMIND_LICENSE_KEY:-}" ]; then
      URL="https://download.maxmind.com/app/geoip_download?edition_id=GeoLite2-City&license_key=${MAXMIND_LICENSE_KEY}&suffix=tar.gz"
    else
      URL="https://raw.githubusercontent.com/GitSquared/node-geolite2-redist/master/redist/GeoLite2-City.tar.gz"
    fi
    rm -rf /geoip/tmp && mkdir -p /geoip/tmp
    if wget -qO /geoip/tmp/db.tgz "$URL" && tar -xzf /geoip/tmp/db.tgz -C /geoip/tmp \
      && F=$(find /geoip/tmp -name 'GeoLite2-City.mmdb' | head -n 1) && [ -s "$F" ]; then
      touch "$F" && mv -f "$F" "$DEST.new" && mv -f "$DEST.new" "$DEST"
      echo "[geoip] base mise à jour : $(ls -l "$DEST")"
    else
      echo "[geoip] échec du téléchargement, nouvel essai dans 24 h (l'accueil montre le trajet par défaut en attendant)"
    fi
    rm -rf /geoip/tmp
  fi
  sleep 86400
done
