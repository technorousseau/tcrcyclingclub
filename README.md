# TCR Cycling Club · tcrcyclingclub.com

> Tissé serré.

Site du TCR Cycling Club : trajets (GPX), articles (avec vidéos YouTube), portraits passion, archives de l'Hebdo TCR et infolettre.

## Stack

Vue d'ensemble, schéma et gestion au quotidien : [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

- **Astro 7**, sortie statique + serveur Node pour `/keystatic` et `/api/abonnement/`
- **Contenu** : fichiers Markdoc dans `src/content/` (articles, hebdos, pages), édités avec **Keystatic**
- **Trajets** : fichiers GPX dans `public/gpx/` ; distance, D+, profil et tracé calculés au build (`src/lib/gpx.ts`)
- **Recherche** : Pagefind · **Infolettre** : Mailchimp (ou Listmonk, `NEWSLETTER_PROVIDER`)
- **SEO / GEO** : JSON-LD (club, articles, vidéos, FAQ, fil d'Ariane), sitemap, RSS, `llms.txt`, `robots.txt` ouvert aux robots IA, redirections 301 des anciennes URL WordPress
- **Vie privée** : polices auto-hébergées, aucun traceur par défaut, YouTube au clic (youtube-nocookie), page `/confidentialite/`

## Développement

```bash
npm install
npm run dev        # http://127.0.0.1:4321 et /keystatic pour éditer
npm run build      # site + index de recherche dans dist/
npm run preview
```

## Écrire un trajet

Dans Keystatic : nouvel article, coche « Cet article décrit un trajet », dépose le GPX, choisis la discipline. Les chiffres et le profil se calculent tout seuls. Coche « À la une » pour le mettre en vedette sur l'accueil.

## IA (Claude)

Nécessite `ANTHROPIC_API_KEY`. Toujours sur une branche, puis relire le diff.

```bash
npm run ai:orthographe -- src/content/articles/lactate.mdoc   # orthographe seulement, ton et jokes intacts
npm run ai:seo -- --faq src/content/articles/tcr-gravel-lac-brome.mdoc
```

## Déploiement

Voir [docs/DEPLOIEMENT-AWS.md](docs/DEPLOIEMENT-AWS.md) (réglages AWS, `.env`, Keystatic, Umami, Search Console, Mailchimp, dépannage).

Une fusion sur `main` construit l'image Docker. Une fois la section 3 du guide faite (OIDC + SSM), le serveur se met à jour tout seul ; d'ici là, lancer `tcr-maj` sur le serveur (section 3 bis).

**Partage et réseaux** : boutons de partage sans script tiers (`src/components/Share.astro`) ; liens Facebook / Instagram dans `src/lib/site.ts`.
