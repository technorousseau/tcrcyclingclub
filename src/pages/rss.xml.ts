import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { getArticles, SITE } from '../lib/site';

export async function GET(context: APIContext) {
  const items = await getArticles();
  return rss({
    title: SITE.name,
    description: SITE.description,
    site: context.site!,
    customData: '<language>fr-CA</language>',
    items: items.map((a) => ({ title: a.data.title, description: a.data.description, pubDate: a.data.date, link: `/${a.id}/` })),
  });
}
