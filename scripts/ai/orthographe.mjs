#!/usr/bin/env node
// Correction ORTHOGRAPHIQUE seulement : le style, la syntaxe, le ton irrévérencieux et les jokes restent intacts.
// Usage : node scripts/ai/orthographe.mjs [fichiers.mdoc…]   (sans argument : tous les articles)
// Toujours lancer sur une branche : chaque correction est visible dans le diff Git avant fusion.
import fs from 'node:fs';
import { ask, splitFrontmatter, listFiles } from './lib.mjs';

const SYSTEM = `Tu es correcteur d'épreuves pour un magazine de vélo québécois au ton familier, drôle et irrévérencieux.
Ta seule tâche : corriger les fautes d'ORTHOGRAPHE (lexicale et grammaticale : accords, conjugaisons, homophones, accents, coquilles, lettres doublées ou manquantes).

Interdits absolus :
- Ne change pas la syntaxe, l'ordre des mots, le choix des mots ni la longueur des phrases.
- Ne touche pas aux expressions québécoises, au joual, aux anglicismes voulus, aux mots inventés, aux surnoms (« La Légende », « Mountain Queen », « garnotte », « S'phalte », « Ceuzes », « Watatow! »…) ni aux blagues.
- Garde la ponctuation expressive telle quelle (« .... », « !!!! », « ?!? »), les majuscules d'emphase et les émojis.
- Ne modifie jamais le Markdown, les liens, les URL, les chemins d'images ni les balises {% … %}.
- N'ajoute rien, ne retire rien, ne commente pas.

Réponds uniquement avec le texte corrigé, complet, sans préambule.`;

const files = listFiles(process.argv.slice(2));
let changed = 0;
for (const file of files) {
  const src = fs.readFileSync(file, 'utf8');
  const { front, body } = splitFrontmatter(src);
  if (!body.trim()) continue;
  const fixed = await ask({ system: SYSTEM, prompt: body, effort: 'medium' });
  // Garde-fou : une correction orthographique ne change presque pas le nombre de mots.
  const n0 = body.split(/\s+/).length, n1 = fixed.split(/\s+/).length;
  if (Math.abs(n1 - n0) / n0 > 0.03) { console.warn(`⚠︎ ${file} : trop de changements (${n0} → ${n1} mots), ignoré.`); continue; }
  if (fixed.trim() !== body.trim()) {
    fs.writeFileSync(file, `---\n${front}\n---\n\n${fixed}\n`);
    changed++;
    console.log(`✓ ${file}`);
  } else console.log(`= ${file}`);
}
console.log(`${changed} fichier(s) corrigé(s). Vérifie avec : git diff --word-diff`);
