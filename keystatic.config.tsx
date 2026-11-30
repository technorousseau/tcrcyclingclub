import { config, collection, fields, singleton } from '@keystatic/core';
import { block } from '@keystatic/core/content-components';
import { REGIONS } from './src/lib/regions';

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
  singletons: {
    accueil: singleton({
      label: 'Accueil · Personnalisation',
      path: 'src/data/accueil',
      format: { data: 'json' },
      schema: {
        premiereVisite: fields.object({
          actif: fields.checkbox({ label: 'Afficher un mot de bienvenue à la première visite', defaultValue: true }),
          titre: fields.text({ label: 'Titre', defaultValue: 'Première fois dans le peloton?' }),
          texte: fields.text({ label: 'Texte', multiline: true, defaultValue: "Bienvenue au TCR! Ici, on parle de trajets, de gravelle, de bouette pis de santé du cycliste, sans se prendre trop au sérieux. Pour pas manquer la sortie du dimanche, embarque dans l'infolettre." }),
          bouton: fields.text({ label: 'Texte du bouton (vide = pas de bouton)', defaultValue: "Je m'abonne" }),
          lien: fields.text({ label: 'Lien du bouton', defaultValue: '#infolettre' }),
        }, { label: 'Première visite' }),
        retour: fields.object({
          actif: fields.checkbox({ label: 'Afficher un mot aux visiteurs qui reviennent (une fois par visite)', defaultValue: false }),
          titre: fields.text({ label: 'Titre', defaultValue: 'Re-bonjour!' }),
          texte: fields.text({ label: 'Texte', multiline: true, defaultValue: "Content de te revoir. Le trajet de la semaine t'attend, les jambes, elles, on sait pas." }),
          bouton: fields.text({ label: 'Texte du bouton (vide = pas de bouton)', defaultValue: 'Voir les trajets' }),
          lien: fields.text({ label: 'Lien du bouton', defaultValue: '/trajets/' }),
        }, { label: 'Visiteur qui revient' }),
      },
    }),
    boutique: singleton({
      label: 'Boutique · Réglages',
      path: 'src/data/boutique',
      format: { data: 'json' },
      schema: {
        courriel: fields.text({ label: 'Courriel qui reçoit les commandes', description: 'Les commandes arrivent ici. Doit être une adresse que tu lis.' }),
        interac: fields.text({ label: 'Instructions Interac', multiline: true, defaultValue: "Après ta commande, on te répond avec le total (livraison comprise) et l'adresse pour le virement Interac. Le colis part dès le virement reçu." }),
        livraison: fields.text({ label: 'Livraison', multiline: true, defaultValue: 'Postes Canada partout au Canada, frais calculés à la commande. Gratuit si tu le récupères à une sortie du club.' }),
        delaiSurCommande: fields.text({ label: 'Délai des produits sur commande', defaultValue: 'Fabriqué à la main sur commande : environ 3 semaines.' }),
      },
    }),
  },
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
            region: fields.text({ label: 'Région (texte affiché sur la fiche)' }),
            regionsCiblees: fields.multiselect({
              label: "Régions ciblées (accueil personnalisé)",
              description: "Les visiteurs de ces régions voient ce trajet en vedette sur l'accueil. Laisse vide pour ne viser personne. Si aucun trajet ne vise la région du visiteur, il voit le trajet par défaut.",
              options: Object.entries(REGIONS).map(([value, label]) => ({ value, label })),
            }),
          }),
          false: fields.empty(),
        }),
        faq: fields.array(fields.object({ q: fields.text({ label: 'Question' }), r: fields.text({ label: 'Réponse', multiline: true }) }), { label: 'FAQ (SEO / GEO)', itemLabel: (p) => p.fields.q.value }),
        featured: fields.checkbox({ label: "Trajet par défaut de l'accueil (à la une)", description: "Montré à tout le monde, sauf aux visiteurs d'une région ciblée par un autre trajet. Coche un seul trajet." }),
        draft: fields.checkbox({ label: 'Brouillon (non publié)' }),
        content: contenu(),
      },
    }),
    hebdos: collection({
      label: 'Hebdos TCR',
      slugField: 'title',
      path: 'src/content/hebdos/*',
      format: { contentField: 'content' },
      columns: ['title', 'date'],
      schema: {
        title: fields.slug({ name: { label: 'Titre' }, slug: { label: 'Adresse (URL)', description: 'Toujours hebdo-tcr-noXX. Ne pas modifier une fois publié.' } }),
        description: fields.text({ label: 'Description (Google et partages)', multiline: true }),
        date: fields.date({ label: "Date d'envoi (le dimanche)" }),
        updated: fields.date({ label: 'Dernière mise à jour' }),
        numero: fields.integer({ label: 'Numéro' }),
        sujet: fields.text({ label: 'Objet du courriel', description: 'Aussi le grand titre du courriel. 40 à 60 caractères.' }),
        preheader: fields.text({ label: 'Texte d’aperçu du courriel', description: 'La ligne grise après l’objet dans la boîte de réception. 60 à 100 caractères.' }),
        cover: fields.image({ label: 'Image principale (optionnelle)', directory: 'public/uploads/hebdos', publicPath: '/uploads/hebdos/' }),
        coverAlt: fields.text({ label: 'Texte alternatif de l’image' }),
        articles: fields.array(fields.relationship({ label: 'Article', collection: 'articles' }), { label: 'Au menu cette semaine', description: 'Dans l’ordre. Un trajet passe en « Sortie de la semaine » dans le courriel.', itemLabel: (p) => p.value ?? '' }),
        citation: fields.object({
          texte: fields.text({ label: 'Citation « Merci, Bonsoir! » de la semaine', multiline: true }),
          source: fields.text({ label: 'Source (qui l’a dit)' }),
        }),
        draft: fields.checkbox({ label: 'Brouillon (non publié)', description: 'Décoche le dimanche, une fois le courriel parti.' }),
        content: contenu('Mot de la semaine'),
      },
    }),
    produits: collection({
      label: 'Boutique · Produits',
      slugField: 'title',
      path: 'src/content/produits/*',
      format: { contentField: 'content' },
      columns: ['title', 'prix'],
      schema: {
        title: fields.slug({ name: { label: 'Nom du produit' }, slug: { label: 'Adresse (URL)', description: 'Ne pas modifier une fois le produit en ligne.' } }),
        description: fields.text({ label: 'Résumé (1-2 phrases, aussi utilisé par Google)', multiline: true, validation: { length: { min: 20, max: 200 } } }),
        prix: fields.number({ label: 'Prix ($ CA)', validation: { isRequired: true, min: 0 } }),
        photo: fields.image({ label: 'Photo principale', directory: 'public/uploads/boutique', publicPath: '/uploads/boutique/' }),
        photos: fields.array(fields.image({ label: 'Photo', directory: 'public/uploads/boutique', publicPath: '/uploads/boutique/' }), { label: 'Autres photos' }),
        tailles: fields.array(fields.text({ label: 'Taille ou variante' }), { label: 'Tailles / variantes (ex. S-M, L-XL)', itemLabel: (p) => p.value }),
        surCommande: fields.checkbox({ label: 'Fabriqué sur commande (délai affiché)' }),
        epuise: fields.checkbox({ label: 'Épuisé' }),
        stripe: fields.url({ label: 'Lien de paiement Stripe (optionnel, pour payer par carte)' }),
        ordre: fields.integer({ label: "Ordre d'affichage (1 = en premier)", defaultValue: 10 }),
        draft: fields.checkbox({ label: 'Brouillon (non visible)' }),
        content: contenu('Description complète'),
      },
    }),
    evenements: collection({
      label: 'Calendrier · Événements',
      slugField: 'title',
      path: 'src/content/evenements/*',
      format: { contentField: 'content' },
      columns: ['title', 'date'],
      schema: {
        title: fields.slug({ name: { label: "Nom de l'événement" }, slug: { label: 'Adresse (URL)', description: 'Ex. demi-marathon-lake-placid-2027' } }),
        date: fields.date({ label: 'Date', validation: { isRequired: true } }),
        dateFin: fields.date({ label: 'Date de fin (si plusieurs jours)' }),
        type: fields.select({
          label: 'Discipline',
          options: [
            { label: 'Vélo · Gravel', value: 'gravel' },
            { label: 'Vélo · Route', value: 'route' },
            { label: 'Vélo · MTB', value: 'mtb' },
            { label: 'Course à pied', value: 'course-a-pied' },
            { label: 'Trail', value: 'trail' },
          ],
          defaultValue: 'route',
        }),
        lieu: fields.text({ label: 'Lieu (ville, province ou État)', validation: { length: { min: 2 } } }),
        lien: fields.url({ label: "Site officiel / inscription" }),
        distance: fields.text({ label: 'Distance(s) (ex. 21,1 km)' }),
        description: fields.text({ label: 'Note courte (optionnel)', multiline: true }),
        draft: fields.checkbox({ label: 'Brouillon (non visible)' }),
        content: contenu('Détails (optionnel)'),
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
