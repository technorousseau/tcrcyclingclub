# Architecture de tcrcyclingclub.com

> Comment la patente tient ensemble, de ton clavier jusqu'au navigateur du cycliste. Pour l'installation et les réglages AWS pas à pas, c'est le [guide de déploiement](DEPLOIEMENT-AWS.md) : ce document-ci explique le *pourquoi* et le *quoi*, et pour chaque morceau, ce que tu fais au quotidien.

## En une phrase

Un site **Astro** presque entièrement statique, dont le contenu vit dans le dépôt GitHub (édité avec **Keystatic**), construit en image Docker par **GitHub Actions**, puis servi depuis **un seul serveur EC2 à Montréal** (ca-central-1) par **Caddy**, avec **Umami** pour les stats et un petit service **geoip** local pour la personnalisation et le blocage de pays. Aucun traceur tiers, aucun abonnement payant.

## Le schéma

```mermaid
flowchart LR
  subgraph Toi["Toi (Martin)"]
    KS["Keystatic<br/>/keystatic"]
    GHweb["GitHub.com<br/>(crayon ✏️, PR)"]
    AWS["Console AWS<br/>(SSM)"]
  end

  subgraph GitHub
    Repo[("Dépôt<br/>technorousseau/tcrcyclingclub<br/>branche main")]
    GA["GitHub Actions<br/>« Construire et déployer »"]
    GHCR[("ghcr.io<br/>image du site")]
  end

  subgraph EC2["EC2 ca-central-1 · /opt/tcr/deploy · Docker Compose"]
    Caddy["caddy<br/>HTTPS, redirections 301,<br/>blocage de pays"]
    Web["web<br/>Astro (Node)<br/>pages statiques + /api/*"]
    Umami["umami<br/>stats + heatmaps"]
    UDB[("umami-db<br/>Postgres")]
    Geo["geoip<br/>GeoLite2-City.mmdb<br/>(volume partagé)"]
  end

  Visiteur(("Visiteur"))
  MC["Mailchimp<br/>(audience, double opt-in)"]
  YT["youtube-nocookie.com<br/>(au clic seulement)"]
  Stripe["Stripe Payment Link<br/>(optionnel)"]
  Mail["Ton courriel<br/>(commandes boutique)"]

  KS -- "chaque sauvegarde = commit" --> Repo
  GHweb --> Repo
  Repo -- "push sur main" --> GA
  GA -- "docker build + push" --> GHCR
  GA -- "OIDC → rôle tcr-github-deploy<br/>→ commande SSM" --> EC2
  AWS -. "tcr-maj (à la main)" .-> EC2
  Web -. "pull de l'image" .- GHCR

  Visiteur -- "HTTPS" --> Caddy
  Caddy -- "tcrcyclingclub.com" --> Web
  Caddy -- "stats.tcrcyclingclub.com" --> Umami
  Umami --> UDB
  Geo -. "lecture seule" .-> Caddy
  Geo -. "lecture seule" .-> Web
  Web -- "/api/abonnement/" --> MC
  Visiteur -. "clic sur une vidéo" .-> YT
  Visiteur -. "bouton Payer par carte" .-> Stripe
  Visiteur -. "bouton Commander (mailto)" .-> Mail
```

Les flèches pleines sont automatiques ; les pointillés, c'est soit toi, soit le visiteur qui clique.

## Vue d'ensemble des morceaux

| Morceau | Où dans le dépôt | Rôle |
|---|---|---|
| Site Astro 7 | `src/`, `astro.config.mjs` | Génère toutes les pages en HTML au build. Seules les routes `prerender = false` tournent sur Node : `/keystatic`, `/api/keystatic/*`, `/api/abonnement/`, `/api/region/`. |
| Contenu | `src/content/{articles,hebdos,pages,produits,evenements}/*.mdoc`, `src/data/*.json` | Fichiers Markdoc et JSON dans Git : le dépôt *est* la base de données. |
| Éditeur | `keystatic.config.tsx` | Interface d'édition. En production, écrit directement dans GitHub. |
| Trajets | `public/gpx/`, `src/lib/gpx.ts` | Distance, D+, profil et tracé calculés au build depuis le GPX. Jamais saisis à la main. |
| Recherche | `pagefind` (dans `npm run build`) | Index de recherche statique, aucun service externe. |
| Vidéos | `src/components/YouTube.astro` | Vignette locale ; l'iframe youtube-nocookie ne se charge qu'au clic. |
| Redirections | `src/data/redirects.json`, `scripts/caddy-redirects.mjs` → `deploy/redirects.caddy` | Vraies 301 des anciennes URL WordPress, générées au build. |
| SEO / GEO | `src/layouts/Base.astro`, `src/pages/{rss.xml,llms.txt,robots.txt}.ts` | JSON-LD, sitemap, RSS, `llms.txt`, robots ouverts aux IA. |
| Infra | `deploy/` | Docker Compose, Caddyfile, liste de pays, script GeoIP, `.env.example`. |
| Build | `Dockerfile`, `.github/workflows/deploy.yml` | Image Node 22, puis déploiement par SSM. |
| IA | `scripts/ai/` | Orthographe (seulement l'orthographe!) et SEO, à lancer à la main sur une branche. |

---

## 1. Hébergement et déploiement

**Comment ça marche.** Tout roule sur une seule instance EC2 en `ca-central-1` (les données restent au Canada, ce qui simplifie la Loi 25). Le code est cloné dans `/opt/tcr` sur la branche `main` ; Docker Compose lance cinq conteneurs depuis `/opt/tcr/deploy` :

- `caddy` : seul conteneur exposé (ports 80/443). Certificats HTTPS automatiques (Let's Encrypt via `ACME_EMAIL`), compression, en-têtes de sécurité (HSTS, etc.), cache long pour `/_astro/*` et `/pagefind/*`, redirections 301, blocage de pays, journal d'accès gardé 14 jours. Image maison construite sur le serveur (`deploy/caddy/Dockerfile`).
- `web` : l'image `ghcr.io/technorousseau/tcrcyclingclub:latest`, un serveur Node qui sert les pages statiques et les quelques routes dynamiques.
- `umami` + `umami-db` : statistiques (voir section 3).
- `geoip` : télécharge et rafraîchit la base GeoLite2 (voir sections 4 et 5).

**Le chemin d'une modification :**

1. Un commit arrive sur `main` (fusion de PR, crayon sur GitHub ou sauvegarde dans Keystatic).
2. GitHub Actions construit l'image Docker (`npm run build` = redirections Caddy + `astro build` + Pagefind) et la pousse sur ghcr.io.
3. L'étape *deploy* obtient des droits AWS temporaires par **OIDC** (rôle `tcr-github-deploy`, aucune clé AWS stockée dans GitHub), puis envoie une commande **SSM** au serveur : `git pull`, `docker compose pull web`, `docker compose up -d`, rechargement de Caddy, ménage des vieilles images.
4. Environ 3 à 5 minutes plus tard, c'est en ligne.

Les variables publiques (`UMAMI_WEBSITE_ID`, `KEYSTATIC_GITHUB_APP_SLUG`) sont des **variables GitHub** injectées au build ; les secrets (Mailchimp, Keystatic, Umami) vivent seulement dans `/opt/tcr/deploy/.env` sur le serveur (modèle : `deploy/.env.example`).

**Au quotidien.**
- Rien à faire : tu fusionnes, ça se déploie. Suis le résultat dans l'onglet *Actions* de GitHub (ou dans la console AWS, *Systems Manager > Run Command*).
- Si le déploiement auto boude : console AWS > EC2 > *Connect* > *Session Manager*, `sudo -iu ubuntu`, puis `tcr-maj`.
- Un secret à changer : édite `/opt/tcr/deploy/.env` sur le serveur, puis `docker compose up -d --force-recreate web`.
- Ne modifie jamais un fichier suivi par Git directement sur le serveur : le prochain `git pull` refuserait. On passe toujours par GitHub.

Tout le détail (IAM, OIDC, Session Manager, dépannage) : [guide de déploiement](DEPLOIEMENT-AWS.md), sections 1 à 3 bis et 7.

## 2. Contenu et édition (Keystatic)

**Comment ça marche.** Keystatic est une interface d'édition qui ne possède aucune base de données : chaque sauvegarde à `https://tcrcyclingclub.com/keystatic` devient un commit sur `main` (via l'app GitHub `tcr-keystatic`), ce qui déclenche le déploiement. En local (`npm run dev`), il modifie simplement les fichiers sur ton disque.

Ce que Keystatic gère :

| Dans Keystatic | Fichiers | Sur le site |
|---|---|---|
| Articles et trajets | `src/content/articles/` | `/<slug>/`, `/articles/`, `/trajets/`, `/categorie/<cat>/` |
| Hebdos TCR (archives) | `src/content/hebdos/` | `/hebdos/` |
| Pages | `src/content/pages/` | `/a-propos/`, `/le-club/`, `/conditions-de-vente/` |
| Calendrier · Événements | `src/content/evenements/` | `/calendrier/` |
| Boutique · Produits | `src/content/produits/` | `/boutique/` |
| Boutique · Réglages | `src/data/boutique.json` | courriel des commandes, textes Interac et livraison |
| Accueil · Personnalisation | `src/data/accueil.json` | mots de bienvenue (section 4) |

Les **brouillons** (case « Brouillon ») ne sont pas publiés, mais ont un aperçu privé à `/apercu/<slug>/` : non listé, `noindex`, exclu du sitemap et de la recherche. Pratique pour faire relire un article avant de le sortir.

**Au quotidien.**
- Nouvel article : *Articles et trajets* > *Create*. Pour un trajet, coche « Cet article décrit un trajet », dépose le GPX et choisis la discipline ; les chiffres se calculent tout seuls.
- Vidéo dans un article : bloc « Vidéo YouTube » dans l'éditeur (juste l'ID de 11 caractères).
- **Ne change jamais l'adresse (slug) d'un article publié** : Google et les redirections pointent dessus.
- Textes repris du vieux WordPress : on corrige l'orthographe, point. Ton, jokes et expressions restent.

## 3. Statistiques et heatmaps (Umami)

**Comment ça marche.** Umami est auto-hébergé sur le même serveur, à `stats.tcrcyclingclub.com`, avec sa propre base Postgres. Pas de témoin, pas de profil, données qui restent à Montréal : c'est ce qui permet de se passer de bandeau de consentement. Le gabarit `src/layouts/Base.astro` charge deux scripts, seulement si `UMAMI_WEBSITE_ID` était défini au build :

- `script.js` : pages vues et événements, avec `data-do-not-track="true"` (respecte « Do Not Track »).
- `recorder.js` : **heatmaps** (clics et profondeur de défilement, page par page). Il ne capte rien tant que les heatmaps ne sont pas activées dans Umami, et ne capte jamais ce qui est tapé dans les champs.

Événements personnalisés envoyés par le site (`src/lib/suivi.ts`) :

| Événement | Quand |
|---|---|
| `premiere-visite`, `visite-retour` | Le mot d'accueil s'affiche |
| `mot-accueil-premiere`, `mot-accueil-retour` | Clic sur le bouton du mot d'accueil |
| `accueil-region` (avec `region` et `trajet`) | L'accueil remplace le trajet par défaut par un trajet ciblé |

**Au quotidien.**
- Tableau de bord : https://stats.tcrcyclingclub.com (onglets *Overview*, *Events*, *Heatmaps*).
- Réglage des heatmaps : *Settings > Websites > TCR > Edit*, Heatmaps **activées à 100 %**, **Replays désactivés** (l'enregistrement de sessions n'est pas couvert par la politique de confidentialité).
- Stats vides sur ton propre navigateur? Normal si tu as un bloqueur ou Do Not Track ; teste avec ton téléphone.

Mise en place : [guide](DEPLOIEMENT-AWS.md), sections 5 et 5 bis.

## 4. Personnalisation (région et première visite)

Deux mécanismes indépendants, tous deux sans témoin.

### Trajet de l'accueil selon la région

1. La page d'accueil est statique : elle contient le trajet **par défaut** (case « Trajet par défaut de l'accueil » dans Keystatic, sinon le plus récent) et, cachés dans des `<template>`, les trajets qui ont des **Régions ciblées**.
2. Au chargement, le navigateur appelle `/api/region/`. Le serveur (`src/lib/geo.ts`) cherche l'IP dans la base GeoLite2 locale, **en mémoire seulement**, et répond juste des codes de région, du plus précis au plus large, par ex. `{"regions":["estrie","quebec"]}`. L'IP n'est ni enregistrée, ni journalisée par l'app, ni envoyée à qui que ce soit.
3. La correspondance pays/province/ville → région est dans `src/lib/regions.ts` (17 régions administratives du Québec, Ontario, Maritimes, Nord-Est américain, France, Europe, ailleurs). Au Québec, la ville connue gagne ; sinon, la région la plus proche selon les coordonnées.
4. Le navigateur prend le premier code pour lequel un trajet est ciblé et remplace le bloc vedette. Le résultat est gardé dans `sessionStorage` (`tcr-region`) le temps de la visite pour ne pas rappeler l'API à chaque page.

Si la base GeoIP n'est pas encore là ou que rien ne vise la région, le visiteur voit simplement le trajet par défaut : rien ne casse.

### Mot de bienvenue / de retour

`src/components/MotAccueil.astro`, réglé dans Keystatic > **Accueil · Personnalisation**. À la première visite, une petite carte « Première fois dans le peloton? » s'affiche (une fois par visite au maximum) ; un mot différent peut s'afficher aux visiteurs qui reviennent (désactivé pour l'instant). Le site retient « déjà venu » avec un marqueur `tcr-deja-venu` dans le `localStorage` du navigateur : aucun identifiant, jamais envoyé au serveur. Si le navigateur refuse le stockage, aucun mot ne s'affiche (plutôt que de le répéter à chaque page).

**Au quotidien.**
- Pour viser une région : ouvre le trajet dans Keystatic, coche des **Régions ciblées**. Le plus récent trajet qui vise la région précise gagne, puis la grande zone (« Tout le Québec », « Hors Québec »), puis le trajet par défaut.
- Un seul trajet coché « par défaut » à la fois.
- Changer les mots d'accueil : *Accueil · Personnalisation*, enregistre, c'est en ligne au prochain déploiement.
- Vérifier ce que le serveur pense de toi : `https://tcrcyclingclub.com/api/region/`.
- Mesurer l'effet : événements `accueil-region` et `premiere-visite` dans Umami.

## 5. Blocage par pays

**Comment ça marche.** Caddy est compilé avec le module `caddy-maxmind-geolocation` (image `tcr-caddy:2.10-geo`, construite sur le serveur). Avant même de toucher au site ou à Umami, il compare le pays de l'IP (même base GeoLite2 que la personnalisation, partagée par le volume `geoip`) à la liste `deny_countries` de [`deploy/blocage-pays.caddy`](../deploy/blocage-pays.caddy) et répond « 403 Accès refusé ». Liste actuelle : toute l'Asie (Moyen-Orient et Turquie compris). Les IP inconnues passent. Caddy attend que le service `geoip` soit « healthy » avant de démarrer.

**Au quotidien.**
- Changer la liste : ouvre `deploy/blocage-pays.caddy` sur GitHub, crayon ✏️, ajoute ou retire des codes à 2 lettres sur la ligne `deny_countries`, *Commit* sur `main`. Le déploiement recharge Caddy.
- Tout débloquer : un `#` devant la ligne `deny_countries`.
- Urgence (Caddy plante à cause de la base GeoIP) : un `#` devant les deux `import blocage_pays` du `deploy/Caddyfile`.
- Jamais d'édition sur le serveur.

Détails et vérifications : [guide](DEPLOIEMENT-AWS.md), section 5 ter.

## 6. Boutique

**Comment ça marche.** Volontairement sans plateforme e-commerce : zéro abonnement, zéro frais fixe. Les produits (bas, sacoches maison…) sont des fichiers dans `src/content/produits/` ; les pages `/boutique/` et `/boutique/<produit>/` sont statiques, avec les données structurées `Product` pour Google.

- **Commander (virement Interac)** : un lien `mailto:` vers le courriel de *Boutique · Réglages*, avec sujet et corps préremplis (produit, prix, taille, quantité, adresse). Le client envoie le courriel, tu réponds avec le total livraison comprise et les infos Interac, tu postes au virement reçu.
- **Payer par carte** (optionnel, par produit) : si un *Lien de paiement Stripe* est rempli dans Keystatic, un deuxième bouton envoie vers la page Stripe. Le club ne voit jamais le numéro de carte. Stripe prend seulement sa commission par transaction.
- Options par produit : tailles/variantes, « Fabriqué sur commande » (affiche le délai), « Épuisé » (remplace le bouton par un « écris-nous pour être averti »), brouillon.
- Conditions de vente : page `/conditions-de-vente/` (collection *Pages*).

Il n'y a ni panier, ni inventaire, ni compte client : c'est toi l'inventaire.

**Au quotidien.**
- Nouveau produit : Keystatic > *Boutique · Produits* > *Create* (photo, prix, tailles).
- Rupture de stock : coche « Épuisé ».
- Lien Stripe : dans le tableau de bord Stripe, *Payment Links* > nouveau lien (ajoute un champ personnalisé « Taille » et la collecte d'adresse), colle l'URL dans le produit.
- Les commandes arrivent dans la boîte du courriel de *Boutique · Réglages*.

## 7. Infolettre (Mailchimp)

**Comment ça marche.** Le formulaire « Reste dans le peloton. » (`src/components/Newsletter.astro`) n'est pas un formulaire Mailchimp : il poste vers **notre** route `/api/abonnement/` (`src/pages/api/abonnement.ts`), qui :

1. vérifie le courriel, la **case de consentement** (obligatoire) et un champ piège anti-robots ;
2. appelle `src/lib/newsletter.ts`, qui parle à l'API Mailchimp côté serveur : ajout du contact en statut **pending** (Mailchimp envoie le courriel de **double confirmation**, la preuve de consentement), langue `fr`, IP et horodatage d'inscription, tags `site-web` et `source:<page>` ;
3. répond un message au navigateur, ou redirige vers `/infolettre/merci/` ou `/infolettre/erreur/` si JavaScript est désactivé.

Avantages : aucun script Mailchimp sur le site (donc aucun traceur), la clé API reste sur le serveur, et le fournisseur est interchangeable : `NEWSLETTER_PROVIDER=listmonk` dans `.env` bascule vers Listmonk (auto-hébergeable) sans toucher au site.

Le gabarit de l'Hebdo est dans `email/infolettre-mailchimp.html` (blocs répétables `mc:repeatable` + jetons `{{...}}` remplis par le script de l'hebdo), le courriel de bienvenue dans `email/bienvenue.html`. Les pages de retour du parcours (`/infolettre/merci/`, `/confirme/`, `/desabonne/`, `/profil/`, `/erreur/`) sont sur le site, et Mailchimp y redirige. Un ancien abonné désabonné qui se réinscrit repasse en *pending* (nouvelle double confirmation). Réglages Mailchimp pas à pas (français, couleurs, redirections, suivi désactivé) : [INFOLETTRE-MAILCHIMP.md](INFOLETTRE-MAILCHIMP.md).

**Au quotidien.**
- Écrire l'infolettre : Mailchimp > *Campaigns* > template TCR. Segmente par tag au besoin (`source:accueil`, `ancien-site`…).
- Les abonnés et désabonnements se gèrent dans Mailchimp ; le site ne stocke **aucun** courriel.
- Une inscription échoue? `docker compose logs --tail=20 web | grep -i mailchimp` sur le serveur.
- Clés : `MAILCHIMP_API_KEY` et `MAILCHIMP_AUDIENCE_ID` dans `/opt/tcr/deploy/.env`.

Réglages Mailchimp (double opt-in, adresse postale, import des 76 anciens abonnés en *Unsubscribed* + campagne de réengagement) : [guide](DEPLOIEMENT-AWS.md), section 6.

## 8. Vie privée : Loi 25 et RGPD

La règle du projet : **aucun service tiers qui dépose un traceur sans consentement**. Résultat : pas de bandeau de témoins à afficher.

| Sujet | Ce qu'on fait |
|---|---|
| Hébergement | AWS Canada (ca-central-1). |
| Statistiques | Umami auto-hébergé, sans témoin, respecte Do Not Track. Pas de Google Analytics. Replays désactivés. |
| Polices | Auto-hébergées (`@fontsource`), aucun appel à Google Fonts. |
| Vidéos | Façade locale ; youtube-nocookie seulement au clic. |
| Partage | Boutons sans script tiers (`src/components/Share.astro`). |
| Géolocalisation | Base locale ; l'IP sert à une recherche en mémoire et n'est ni conservée ni transmise. Seuls des codes de région sortent. |
| Stockage navigateur | `tcr-deja-venu` (local), `tcr-region` et `tcr-mot-vu` (session) : aucun identifiant, jamais envoyés au serveur. |
| Infolettre | Case de consentement + double opt-in ; transfert vers Mailchimp (États-Unis) déclaré dans la politique. |
| Boutique | Courriel direct ; Stripe seulement si le client choisit la carte, sur la page de Stripe. |
| En-têtes | `Permissions-Policy` bloque géolocalisation, caméra, micro et FLoC ; `Referrer-Policy` stricte. |
| Politique | `/confidentialite/` (`src/pages/confidentialite.astro`) : responsable, finalités, fournisseurs hors Québec, témoins, conservation, droits, incidents. Responsable : `SITE.privacyOfficer` dans `src/lib/site.ts`. |

**Au quotidien.**
- Avant d'ajouter n'importe quel widget, script ou intégration externe : se demander s'il dépose un témoin ou envoie l'IP ailleurs. Si oui, c'est non (ou consentement préalable + mise à jour de la politique).
- Si tu actives une nouveauté qui touche aux données (replays Umami, autre fournisseur), mets à jour `/confidentialite/` dans la même PR.
- Une demande d'accès ou de suppression arrive à `confidentialite@tcrcyclingclub.com` : les seules données personnelles sont dans Mailchimp (abonnés) et dans tes courriels (commandes).

## 9. Le reste (alouette!)

- **Recherche** : Pagefind indexe le contenu au build (`/recherche/`). Les brouillons et pages `noindex` sont exclus.
- **SEO / GEO** : JSON-LD (club, articles, vidéos, FAQ, fil d'Ariane, produits), sitemap, RSS (`/rss.xml`), `llms.txt` pour les moteurs IA, champ FAQ par article dans Keystatic. Search Console et Bing Webmaster : [guide](DEPLOIEMENT-AWS.md), section 5.
- **Redirections WordPress** : `/2021/04/mon-article/` → `/mon-article/`, `/wp-content/uploads/…` → `/uploads/…`, catégories, flux. Ajouts ponctuels dans `src/data/redirects.json` ; `deploy/redirects.caddy` est régénéré au build (ne pas l'éditer à la main).
- **Calendrier** : `/calendrier/`, filtres par discipline (gravel, route, MTB, course à pied, trail), alimenté par la collection *Calendrier · Événements*.
- **Scripts IA** (`scripts/ai/`, clé `ANTHROPIC_API_KEY` en local) : `npm run ai:orthographe -- <fichier>` (orthographe seulement) et `npm run ai:seo -- --faq <fichier>`. Toujours sur une branche, toujours relire le diff.
- **Charte** : vert sapin `#1d4434`, neige `#f6f8f5`, orange dossard `#e5602b` ; Bricolage Grotesque, Inter Tight, IBM Plex Mono, Anton (« Reste dans le peloton. »), Newsreader italique (« Tissé serré »). Variables CSS dans `src/styles/global.css`.

## Aide-mémoire : « je veux… »

| Je veux… | Où |
|---|---|
| Publier un article ou un trajet | Keystatic > Articles et trajets |
| Faire relire un brouillon | Case Brouillon, puis envoie `/apercu/<slug>/` |
| Changer le trajet vedette ou viser une région | Keystatic > le trajet > Trajet par défaut / Régions ciblées |
| Changer le mot de bienvenue | Keystatic > Accueil · Personnalisation |
| Ajouter un produit ou le marquer épuisé | Keystatic > Boutique · Produits |
| Changer le courriel des commandes | Keystatic > Boutique · Réglages |
| Ajouter un événement | Keystatic > Calendrier · Événements |
| Bloquer ou débloquer un pays | GitHub > `deploy/blocage-pays.caddy` |
| Ajouter une redirection | GitHub > `src/data/redirects.json` |
| Voir les stats ou les heatmaps | https://stats.tcrcyclingclub.com |
| Envoyer l'infolettre | Mailchimp > Campaigns |
| Changer un secret | Serveur : `/opt/tcr/deploy/.env`, puis `docker compose up -d --force-recreate web` |
| Forcer une mise à jour du serveur | Console AWS > Session Manager > `tcr-maj` |
| Comprendre une erreur | [Guide](DEPLOIEMENT-AWS.md), section 7 (Dépannage) |
