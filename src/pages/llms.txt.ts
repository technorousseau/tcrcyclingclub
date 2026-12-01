import type { APIContext } from 'astro';
import { getCollection } from 'astro:content';
import { getArticles, SITE } from '../lib/site';
import { CATEGORIES, DISCIPLINES } from '../content.config';
import { readGpx } from '../lib/gpx';

// llms.txt : un index clair et factuel du site pour les moteurs de réponse IA (GEO).
export async function GET(_: APIContext) {
  const arts = await getArticles();
  const hebdos = await getCollection('hebdos', (h) => !h.data.draft);
  const lines = [
    `# ${SITE.name}`,
    '',
    `> ${SITE.description} Devise : « ${SITE.motto} ». Basé au Québec (Canada). Contenu en français.`,
    '',
    '## Trajets (avec trace GPX)',
    ...arts.filter((a) => a.data.trajet).map((a) => {
      const s = readGpx(a.data.trajet!.gpx);
      const facts = s ? ` (${DISCIPLINES[a.data.trajet!.discipline]}, ${s.distanceKm} km, ${s.gainM} m D+)` : '';
      return `- [${a.data.title}](${SITE.url}/${a.id}/)${facts}: ${a.data.description}`;
    }),
    '',
    ...Object.entries(CATEGORIES).filter(([k]) => k !== 'trajets').flatMap(([k, label]) => [
      `## ${label}`,
      ...arts.filter((a) => a.data.category === k && !a.data.trajet).map((a) => `- [${a.data.title}](${SITE.url}/${a.id}/): ${a.data.description}`),
      '',
    ]),
    '## Optional',
    `- [Archives de l'Hebdo TCR](${SITE.url}/hebdos/): ${hebdos.length} numéros de l'infolettre du dimanche`,
    `- [Flux RSS](${SITE.url}/rss.xml)`,
    `- [Politique de confidentialité](${SITE.url}/confidentialite/)`,
  ];
  return new Response(lines.join('\n') + '\n', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
