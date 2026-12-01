#!/bin/sh
# Copie hors serveur de la base des feuilles de temps vers S3 (Canada), une fois par jour par cron.
# Installation : voir docs/DEPLOIEMENT-AWS.md, section 8.
# Prend la copie du jour faite par l'app (/data/copies/), sinon en fait une.
set -eu
BUCKET="${TIMESHEET_S3_BUCKET:?Définir TIMESHEET_S3_BUCKET}"
JOUR=$(date -u +%F)
cd /opt/tcr/deploy
docker compose exec -T timesheet node -e "
  const { DatabaseSync } = require('node:sqlite');
  const fs = require('node:fs');
  const f = '/data/copies/timesheet-$JOUR.db';
  fs.mkdirSync('/data/copies', { recursive: true });
  if (!fs.existsSync(f)) new DatabaseSync('/data/timesheet.db').exec(\"VACUUM INTO '\" + f + \"'\");
"
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT
docker compose cp "timesheet:/data/copies/timesheet-$JOUR.db" "$TMP/timesheet.db"
docker compose exec -T timesheet tar -C /data -cf - recus > "$TMP/recus.tar"
aws s3 cp "$TMP/timesheet.db" "s3://$BUCKET/timesheet/timesheet-$JOUR.db" --sse AES256 --only-show-errors
aws s3 cp "$TMP/recus.tar" "s3://$BUCKET/timesheet/recus-$JOUR.tar" --sse AES256 --only-show-errors
echo "Copie $JOUR envoyée dans s3://$BUCKET/timesheet/"
