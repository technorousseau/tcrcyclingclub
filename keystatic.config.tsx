import { config, collection, fields, singleton } from '@keystatic/core';
import { block } from '@keystatic/core/content-components';

// En local (npm run dev) : édition directe des fichiers.
// En production : Keystatic écrit dans GitHub (chaque sauvegarde = un commit, qui déclenche le déploiement).
const storage =
  import.meta.env.PUBLIC_KEYSTATIC_STORAGE === 'github'
    ? ({ kind: 'github', repo: { owner: 'technorousseau', name: 'tcrcyclingclub' } } as const)
    : ({ kind: 'local' } as const);

const contenu = (label = 'Contenu') =>
  fields.markdoc({
    label,
    extension: 'mdoc',
    options: { image: { directory: 'public/uploads/keystatic', publicPath: '/uploads/keystatic/' } },
    components: {
      youtube: block({
        label: 'Vidéo YouTube',
        schema: { id: fields.text({ label: 'ID de la vidéo (11 caractères, ex. r6ca_-ljyos)' }), title: fields.text({ label: 'Titre (accessibilité)' }) },
      }),
    },
  });

export default config({
  storage,
  ui: { brand: { name: 'TCR Cycling Club' } },
  collections: {
    articles: collection({
      label: 'Articles et trajets',
      slugField: 'title',
      path: 'src/content/articles/*',
      format: { contentField: 'content' },
      entryLayout: 'content',
      columns: ['title', 'date'],
      schema: {
        title: fields.slug({ name: { label: 'Titre' }, slug: { label: 'Adresse (URL)', description: 'Ne pas modifier pour un article déjà publié (SEO).' } }),
        description: fields.text({ label: 'Description (SEO, 150-160 caractères)', multiline: true, validation: { length: { min: 50, max: 180 } } }),
        date: fields.date({ label: 'Date de publication', defaultValue: { kind: 'today' } }),
        updated: fields.date({ label: 'Dernière mise à jour' }),
        category: fields.select({
          label: 'Catégorie',
          options: [
            { label: 'Trajets', value: 'trajets' },
            { label: 'Portraits passion', value: 'portraits' },
            { label: 'Santé', value: 'sante' },
            { label: 'Fat bike', value: 'fat-bike' },
            { label: 'Chroniques', value: 'chroniques' },
          ],
          defaultValue: 'chroniques',
        }),
        cover: fields.image({ label: 'Image principale', directory: 'public/uploads', publicPath: '/uploads/' }),
        coverAlt: fields.text({ label: "Texte alternatif de l'image" }),
        author: fields.text({ label: 'Auteur', defaultValue: 'La Légende' }),
        videos: fields.array(fields.text({ label: 'ID YouTube' }), { label: 'Vidéos YouTube liées', itemLabel: (p) => p.value }),
        trajet: fields.conditional(fields.checkbox({ label: 'Cet article décrit un trajet' }), {
          true: fields.object({
            discipline: fields.select({ label: 'Discipline', options: [
              { label: 'Route', value: 'route' }, { label: 'Gravel', value: 'gravel' }, { label: 'Mixte', value: 'mixte' }, { label: 'Montagne', value: 'montagne' }, { label: 'Fat bike', value: 'fat-bike' },
            ], defaultValue: 'route' }),
            gpx: fields.file({ label: 'Fichier GPX', directory: 'public/gpx', publicPath: '/gpx/' }),
            strava: fields.url({ label: 'Lien Strava' }),
            depart: fields.text({ label: 'Lieu de départ' }),
            region: fields.text({ label: 'Région' }),
          }),
          false: fields.empty(),
        }),
        faq: fields.array(fields.object({ q: fields.text({ label: 'Question' }), r: fields.text({ label: 'Réponse', multiline: true }) }), { label: 'FAQ (SEO / GEO)', itemLabel: (p) => p.fields.q.value }),
        featured: fields.checkbox({ label: "À la une sur l'accueil (trajet de la semaine)" }),
        draft: fields.checkbox({ label: 'Brouillon (non publié)' }),
        content: contenu(),
      },
    }),
    hebdos: collection({
      label: 'Hebdos TCR (archives)',
      slugField: 'title',
      path: 'src/content/hebdos/*',
      format: { contentField: 'content' },
      schema: {
        title: fields.slug({ name: { label: 'Titre' } }),
        description: fields.text({ label: 'Description', multiline: true }),
        date: fields.date({ label: 'Date' }),
        updated: fields.date({ label: 'Dernière mise à jour' }),
        numero: fields.integer({ label: 'Numéro' }),
        content: contenu(),
      },
    }),
    pages: collection({
      label: 'Pages',
      slugField: 'title',
      path: 'src/content/pages/*',
      format: { contentField: 'content' },
      schema: {
        title: fields.slug({ name: { label: 'Titre' } }),
        description: fields.text({ label: 'Description', multiline: true }),
        date: fields.date({ label: 'Date de création' }),
        updated: fields.date({ label: 'Dernière mise à jour' }),
        content: contenu(),
      },
    }),
  },
});
