#!/usr/bin/env node
// Génère deploy/redirects.caddy (vraies redirections 301) à partir de src/data/redirects.json
// et des anciennes URL WordPress. Lancé automatiquement par `npm run build`.
import fs from 'node:fs';
const map = JSON.parse(fs.readFileSync('src/data/redirects.json', 'utf8'));
const lines = [
  '# Fichier généré par scripts/caddy-redirects.mjs — ne pas modifier à la main.',
  '# Anciennes URL d\'articles WordPress : /2021/04/mon-article/ -> /mon-article/',
  '@wpPost path_regexp wppost ^/\\d{4}/\\d{2}/([^/]+)/?$',
  'redir @wpPost /{re.wppost.1}/ permanent',
  '# Anciennes images : /wp-content/uploads/... -> /uploads/...',
  '@wpUploads path_regexp wpup ^/wp-content/uploads/(.+)$',
  'redir @wpUploads /uploads/{re.wpup.1} permanent',
  '# Catégories, étiquettes et flux WordPress',
  'redir /category/* /articles/ permanent',
  'redir /tag/* /articles/ permanent',
  'redir /feed/ /rss.xml permanent',
  'redir /wp-admin* / permanent',
  'redir /wp-login.php / permanent',
  ...Object.entries(map).map(([from, to]) => `redir ${from} ${to} permanent`),
];
fs.mkdirSync('deploy', { recursive: true });
fs.writeFileSync('deploy/redirects.caddy', lines.join('\n') + '\n');
console.log(`deploy/redirects.caddy : ${Object.keys(map).length} redirections + règles WordPress`);
