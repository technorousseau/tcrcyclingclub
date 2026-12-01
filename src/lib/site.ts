import { getCollection, type CollectionEntry } from 'astro:content';

export const SITE = {
  name: 'TCR Cycling Club',
  motto: 'Tissé serré',
  url: 'https://tcrcyclingclub.com',
  description:
    'Le magazine du TCR Cycling Club : trajets route, gravel, montagne et fat bike au Québec, portraits passion, santé du cycliste.',
  locale: 'fr_CA',
  privacyEmail: 'confidentialite@tcrcyclingclub.com',
  privacyOfficer: 'Martin Rousseau',
  youtube: '',
  strava: '',
  instagram: 'https://www.instagram.com/tcrcyclingclub',
  facebook: 'https://www.facebook.com/tcrcyclingclub',
};

export type Article = CollectionEntry<'articles'>;

export async function getArticles(filter?: (a: Article) => boolean) {
  const all = await getCollection('articles', (a) => !a.data.draft && (!filter || filter(a)));
  return all.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

export const fmtDate = (d: Date) =>
  // Les dates du contenu sont des jours (AAAA-MM-JJ, lus à minuit UTC) : on les formate en UTC pour ne pas reculer d'un jour à Toronto.
  new Intl.DateTimeFormat('fr-CA', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(d);

export const readingMinutes = (body = '') => Math.max(1, Math.round(body.split(/\s+/).length / 220));

export const fmtNum = (n: number) => new Intl.NumberFormat('fr-CA').format(n);

export type Produit = CollectionEntry<'produits'>;

export async function getProduits() {
  const all = await getCollection('produits', (p) => !p.data.draft);
  return all.sort((a, b) => a.data.ordre - b.data.ordre || a.data.title.localeCompare(b.data.title, 'fr'));
}

export async function getEvenements() {
  const all = await getCollection('evenements', (e) => !e.data.draft);
  return all.sort((a, b) => a.data.date.getTime() - b.data.date.getTime());
}

export const fmtPrix = (n: number) =>
  new Intl.NumberFormat('fr-CA', { style: 'currency', currency: 'CAD', minimumFractionDigits: Number.isInteger(n) ? 0 : 2 }).format(n);
