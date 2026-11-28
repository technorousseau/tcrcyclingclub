#!/usr/bin/env node
// Génère une meilleure description SEO (et une FAQ courte pour les trajets) à partir du texte de l'article.
// Usage : node scripts/ai/seo.mjs [--faq] [fichiers.mdoc…]
// Ne touche pas au corps de l'article. Relis le diff avant de fusionner.
import fs from 'node:fs';
import { ask, splitFrontmatter, listFiles } from './lib.mjs';

const args = process.argv.slice(2);
const withFaq = args.includes('--faq');

const SYSTEM = `Tu rédiges les métadonnées SEO d'un magazine de vélo québécois (TCR Cycling Club), en français du Québec, avec le ton complice du site.
Réponds UNIQUEMENT avec un objet JSON valide, sans texte autour :
{"description": "…", "faq": [{"q": "…", "r": "…"}]}
- description : 140 à 160 caractères, factuelle, avec le lieu et la discipline quand ils existent, donne envie de lire. Pas de guillemets doubles.
- faq : ${withFaq ? '2 à 4 questions concrètes que se pose un cycliste (distance, difficulté, départ, stationnement, saison), réponses tirées du texte seulement. Rien d\'inventé.' : 'tableau vide.'}`;

for (const file of listFiles(args)) {
  const src = fs.readFileSync(file, 'utf8');
  const { front, body } = splitFrontmatter(src);
  const title = (front.match(/^title:\s*(.+)$/m) || [])[1] ?? '';
  const raw = await ask({ system: SYSTEM, prompt: `Titre : ${title}\n\n${body}`, effort: 'low', maxTokens: 4000 });
  let out;
  try { out = JSON.parse(raw.replace(/^```json\s*|```$/g, '')); } catch { console.warn(`⚠︎ ${file} : réponse illisible`); continue; }
  let nf = front.replace(/^description:.*$/m, `description: ${JSON.stringify(out.description)}`);
  if (withFaq && out.faq?.length && !/^faq:/m.test(nf)) {
    nf += '\nfaq:\n' + out.faq.map((f) => `  - q: ${JSON.stringify(f.q)}\n    r: ${JSON.stringify(f.r)}`).join('\n');
  }
  fs.writeFileSync(file, `---\n${nf}\n---\n${body.startsWith('\n') ? '' : '\n'}${body}`);
  console.log(`✓ ${file} — ${out.description}`);
}
