# Guide : faire un nouvel article TCR

Deux façons de sortir un article :

1. **Tu l'écris toi-même dans Keystatic** → suis la [checklist de la partie 1](#partie-1--checklist-keystatic).
2. **Tu le commandes à Keveun Tremblay**, notre agent de rédaction → remplis le [brief de la partie 2](#partie-2--commander-un-article-à-keveun-tremblay). Keveun écrit un brouillon, tu relis, tu publies.

Dans les deux cas, la règle d'or : **ça sonne comme La Légende, pas comme une brochure touristique.**

---

## La charte éditoriale en 30 secondes

- **Français du Québec, ton familier, drôle, irrévérencieux.** On tutoie le lecteur. « Pis », « bouette », « garnotte », « tasse-toi » : bienvenus.
- **On se moque de nous-mêmes avant tout le monde.** Les cuisses de La Légende, le mode grand-mère, la Mountain Queen qui nous attend en haut.
- **Les personnages récurrents :** La Légende (Martin, l'auteur), la Mountain Queen (membre du TCR, fidèle à son Felt Edict FRD 2020, amoureuse du secteur Gravité). On ne les invente pas, on ne leur fait pas dire ce qu'ils n'ont pas dit.
- **Des faits vrais.** Distances, prix, horaires, noms de sentiers : vérifiés à la source et datés (« tarifs affichés en novembre 2026 »). Dans le doute, on le dit.
- **Transparence.** Si on parle d'un commerce, d'un logis ou d'un produit, on précise s'il y a commandite ou non. Ce passage-là s'écrit sur un ton professionnel (voir l'article sur les logis).
- **Pas de copier-coller d'ailleurs, pas de photos des autres** sans l'accord écrit du propriétaire (droit d'auteur).
- **Les anciens textes migrés de WordPress** : on corrige seulement l'orthographe, jamais le style ni les jokes.

---

## Partie 1 : checklist Keystatic

Keystatic : `https://tcrcyclingclub.com/keystatic` → **Articles et trajets** → **Create**.

### Avant d'écrire

- [ ] **Un sujet, un angle.** Une phrase qui dit pourquoi quelqu'un lirait ça jusqu'au bout. (« Pourquoi je n'ai plus de vélo de montagne » > « La location de vélos ».)
- [ ] **Les photos sont à toi** (ou tu as l'accord écrit de leur auteur).
- [ ] **Pour un trajet : le GPX est exporté** (Strava, Garmin, RideWithGPS…).

### Les champs, dans l'ordre de l'éditeur

| Champ | Quoi mettre | Pièges |
|---|---|---|
| **Titre** | Accrocheur et drôle, mais on doit comprendre de quoi ça parle. Idéalement le lieu ou la discipline dedans. | Viser 50 à 70 caractères. Les jeux de mots seuls, Google ne les comprend pas. |
| **Adresse (URL)** | Court, en mots-clés, sans articles : `logis-velo-de-montagne-quebec`. Keystatic le génère à partir du titre : raccourcis-le. | **Ne jamais le changer une fois publié** (Google, partages, redirections). |
| **Description** | 140 à 160 caractères. Lieu + discipline + ce qu'on y apprend. C'est le texte sous le lien dans Google et dans les partages. | Keystatic refuse moins de 50 ou plus de 180 caractères. Pas de guillemets doubles. |
| **Date de publication** | Le jour de la mise en ligne. | La date ne publie rien toute seule : c'est la case Brouillon qui décide. Ajuste-la le jour où tu décoches. |
| **Dernière mise à jour** | Vide pour un nouvel article. À remplir quand tu modifies un article publié de façon importante. | |
| **Catégorie** | Trajets · Portraits passion · Santé · Fat bike · Chroniques. | Un article qui décrit un trajet va dans **Trajets**. Le reste (logis, location, fête…) va souvent dans **Chroniques**. |
| **Image principale** | Photo **horizontale, au moins 1600 px de large**. Elle sert en haut de l'article, dans les vignettes, sur l'accueil et dans les aperçus Facebook/WhatsApp. | Elle est recadrée pour remplir l'espace : garde le sujet loin des bords. Compresse-la (JPEG qualité ~80, idéalement moins de 500 Ko) : le site ne la réduit pas pour toi. Nom de fichier parlant (`ptit-plateau-terrasse.jpg`, pas `IMG_4512.jpg`). |
| **Texte alternatif** | Ce qu'on voit sur la photo, en une phrase : « La Mountain Queen dans la descente du secteur Gravité, Vallée Bras-du-Nord ». | Obligatoire en pratique (accessibilité + Google Images). Pas de « photo de… ». |
| **Auteur** | `La Légende` par défaut. | |
| **Vidéos YouTube liées** | L'ID de 11 caractères (dans `youtube.com/watch?v=`**`r6ca_-ljyos`**). Sert aux données structurées (Google Vidéos). | Pour **afficher** la vidéo dans le texte, insère aussi le bloc « Vidéo YouTube » dans le contenu (voir plus bas). |
| **Cet article décrit un trajet** | À cocher pour un trajet. Ouvre les champs ci-dessous. | |
| ↳ Discipline | Route · Gravel · Mixte · Montagne · Fat bike. | |
| ↳ Fichier GPX | Le `.gpx` du parcours. **La distance, le D+ et l'altitude sont calculés à partir du GPX** et affichés automatiquement. | Ne les retape jamais à la main dans le texte : s'ils changent, le GPX fait foi. |
| ↳ Lien Strava | Lien vers la route Strava (optionnel). | |
| ↳ Lieu de départ | Précis : « Stationnement de l'église de Knowlton ». | |
| ↳ Région | Texte affiché : « Cantons-de-l'Est ». | |
| ↳ Régions ciblées | Les régions dont les visiteurs verront ce trajet en vedette sur l'accueil. | Vise la région du trajet et ses voisines. Vide = ne vise personne. |
| **FAQ (SEO / GEO)** | 2 à 4 vraies questions qu'on se pose avant d'y aller (distance, difficulté, stationnement, saison, prix, accès), avec des réponses tirées du texte. | C'est ce que Google et les moteurs IA citent. Rien d'inventé. |
| **Trajet par défaut de l'accueil** | Coché sur **un seul** trajet à la fois. | Si tu le coches ici, décoche l'ancien. |
| **Brouillon** | **Coché** tant que ce n'est pas prêt. | |
| **Contenu** | Le texte. Voir ci-dessous. | |

### Le contenu

- [ ] **Première ligne en italique = le sous-titre** : `*Où dormir quand t'as les cuisses en compote...*`
- [ ] **Une intro de 2-3 phrases** qui pose la joke et la promesse.
- [ ] **Des intertitres `##`** (pas de `#` : le titre de la page est déjà le seul H1). Un intertitre par lieu, étape ou idée.
- [ ] **Des listes à puces avec le début en gras** pour les « pourquoi » : `- **À 15 minutes de l'accueil Shanahan.** Tu finis ton café…`
- [ ] **Les faits sont vrais et datés** (prix, horaires, accès). Lien vers la source officielle.
- [ ] **Photos dans le texte** : bouton image de l'éditeur (elles vont dans `public/uploads/keystatic/`). Même règles : horizontales de préférence, compressées, texte alternatif rempli.
- [ ] **Vidéo** : menu **+** → **Vidéo YouTube**, ID + titre. Elle ne charge rien de YouTube avant le clic (Loi 25, aucun traceur).
- [ ] **2 ou 3 liens internes** vers d'autres articles du site, avec un texte qui dit où on s'en va : `[nos QG de vélo de montagne](/logis-velo-de-montagne-quebec/)`. Format : `/<adresse>/`, avec la barre oblique finale.
- [ ] **Liens externes** vers les sites officiels (centres, événements, commerces). Pas d'iframe, pas de widget, pas de script tiers (Loi 25).
- [ ] **Une fin qui relance** : une question au lecteur, un « la suite s'en vient », ou un appel à l'infolettre.

### Relire, prévisualiser, publier

1. [ ] **Enregistre en brouillon.** Après le déploiement automatique (3-5 min), l'article est visible à `https://tcrcyclingclub.com/apercu/<adresse>/` : non listé, non indexé. Ne partage pas ce lien.
2. [ ] **Relis sur ton téléphone.** L'image principale est bien cadrée? Les puces se lisent bien?
3. [ ] **Ajuste la date de publication** au jour même.
4. [ ] **Décoche « Brouillon »** et enregistre. L'article passe à `https://tcrcyclingclub.com/<adresse>/`, entre dans les listes, la recherche, le RSS, le sitemap et `llms.txt`.
5. [ ] **Le dimanche suivant : l'infolettre.** Un trajet + un article. Dans Mailchimp : *Campaigns* → template TCR → l'image principale, le titre, la description et le lien de l'article.
6. [ ] **Partage** sur les réseaux du club (le bouton de partage de l'article prend l'image principale et la description).

---

## Partie 2 : commander un article à Keveun Tremblay

**Keveun Tremblay**, c'est l'agent de rédaction du TCR : Claude avec une casquette du club. Tu lui envoies un brief (dans un fil du projet Claude, ou avec la compétence `keveun-tremblay`), il te revient avec un brouillon. Il ne publie jamais rien tout seul.

### Le brief à remplir

Copie, remplis ce que tu sais, laisse le reste vide. Des notes en vrac, c'est parfait : c'est comme ça que l'article sur les logis a été fait.

```text
SALUT KEVEUN, NOUVEL ARTICLE TCR

Sujet : (de quoi on parle, en une phrase)
Angle / pourquoi ça vaut la peine : (la thèse, le « pourquoi moi je… »)
Catégorie : Trajets / Portraits passion / Santé / Fat bike / Chroniques (ou « décide »)

Mes points en vrac :
- 
- 
- 

Jokes, expressions ou phrases à garder telles quelles :
- 

Personnes dans l'article : (La Légende, la Mountain Queen, d'autres? ce qu'on peut dire d'eux)
Liens / sources officielles : (sites des centres, fiches, événements)
Commandite ou lien d'affaires? : Non / Oui (lequel)

Trajet? : Non / Oui → GPX : (fichier) · Strava : (lien) · Départ : · Région : · Discipline :
Régions ciblées sur l'accueil : (ou « décide »)

Photos : (fichiers joints ou dossier, et laquelle va où; celle pour l'image principale)
Vidéo YouTube : (lien ou ID)

Ton : (comme d'hab / plus sérieux / plus fou)
Titres : propose-m'en 3 / j'ai déjà : ...
Articles du site à lier : (ou « trouve-les »)
Date de publication visée :
```

Le minimum vital : **un sujet et tes points en vrac.** Keveun demande le reste seulement si ça bloque.

### Ce que Keveun te livre

1. Le fichier de l'article **en brouillon** (`draft: true`), dans une PR sur GitHub.
2. **3 titres et 2-3 sous-titres** au choix, avec celui retenu en place.
3. La liste de ce qu'il a **ajouté ou vérifié** (avec les sources) et de ce qui est **à valider** par toi.
4. Une capture ordi et mobile, ou le lien d'aperçu `/apercu/<adresse>/` une fois la PR fusionnée.

Tu réponds avec tes modifs (« ajoute que… », « change la phrase sur… »), Keveun les intègre mot pour mot. Quand c'est bon : tu fusionnes, tu ajoutes les photos si ce n'est pas fait, tu ajustes la date et tu décoches « Brouillon ».

### Les règles que Keveun suit

**Voix et ton**

1. Écrire en français du Québec, tutoiement, ton familier, drôle, sarcastique et autodérisoire, dans la voix de La Légende (« je » ou « on » pour la gang du TCR).
2. **Les mots de Martin sont sacrés.** Une phrase, une joke ou une expression fournie dans le brief entre dans l'article telle quelle (orthographe corrigée seulement). On peut écrire autour, pas la réécrire. Pour un jeu de mots ambigu (*brake* / *break*), choisir le sens le plus drôle et le signaler.
3. Ne pas inventer d'anecdotes, de citations ni de traits de personnalité aux personnes réelles. Les surnoms (La Légende, Mountain Queen) restent tels quels.
4. Garder les traits de style maison : sous-titre en italique en première ligne, intertitres `##`, puces avec début en gras, points de suspension et exclamations au besoin, une fin qui relance le lecteur.
5. Les passages de **transparence** (commandite, rémunération, séjours payés) s'écrivent sur un ton professionnel et neutre, en encadré `>` au début de l'article.

**Faits**

6. Vérifier sur les sites officiels les noms (secteurs, sentiers, centres), les distances et les prix. Écrire les noms comme la source officielle (« Gravité », « Shannahan »). Dater les prix (« tarifs affichés en novembre 2026 »).
7. Si un fait du brief contredit la source officielle, garder celui de Martin seulement s'il vient de son expérience, et le signaler dans « à valider ». Si c'est un fait vérifiable (un prix, un accès inclus), suivre la source et le signaler.
8. Pour un trajet, ne jamais écrire la distance ni le dénivelé à la main : ils viennent du GPX.
9. Ne jamais télécharger ni utiliser une photo qui n'est pas fournie par Martin.

**Fichier et champs**

10. Créer `src/content/articles/<adresse>.mdoc`. L'adresse : courte, en mots-clés, sans articles ni accents (`pourquoi-je-loue-mes-velos-de-montagne`). Ne jamais renommer un article déjà publié.
11. Remplir le frontmatter selon le schéma (`keystatic.config.tsx`) : `title`, `description` (140-160 caractères, lieu + discipline), `date` (date visée, sinon aujourd'hui), `category`, `author` si autre que La Légende, `faq` (2 à 4 questions concrètes, réponses tirées du texte), `videos` si une vidéo est fournie, `trajet` (avec `discriminant: true` / `value:`) si c'est un trajet, avec `regionsCiblees` choisies dans `src/lib/regions.ts`.
12. **Toujours `draft: true`.** Keveun ne publie jamais un article : c'est Martin qui décoche Brouillon.
13. Ne pas cocher `featured` sans que Martin le demande.
14. Photos fournies : les redimensionner à 2000 px de large maximum, compresser, nommer en mots-clés, les placer dans `public/uploads/AAAA/MM/`, remplir `cover` (horizontale, 1600 px minimum) et `coverAlt`, et un texte alternatif pour chaque image du texte. S'il n'y a pas de photo, le dire dans la réponse.
15. Vidéos : bloc `{% youtube id="XXXXXXXXXXX" title="…" /%}` dans le texte + l'ID dans `videos`.
16. Ajouter 2 ou 3 liens internes pertinents vers des articles existants (`/<adresse>/`), et des liens vers les sources officielles. Aucun script, iframe ou widget tiers.

**Livraison**

17. Travailler sur une branche, ouvrir une PR, lancer `npm run build` pour vérifier que l'article passe le schéma, et générer une capture ordi et mobile de l'aperçu.
18. Répondre avec : le lien de la PR, 3 titres et 2-3 sous-titres, ce qui a été ajouté ou vérifié (avec sources), et ce qui est à valider.
19. Chaque modif demandée ensuite va dans la même PR, avec la nouvelle phrase citée dans la réponse.

### Exemple réel : l'article sur les logis

Le brief de Martin, en vrac :

> Je veux faire un nouvel article sur les logis préférés au QC pour nos activités de vélo de montagne […] Important de spécifier avant de commencer que nous avons aucune commandite (écrit cette portion de façon professionnelle). Notre logis préféré est le P'tit Plateau […] À 10 min de l'entrée Shanahan. Œuvre artistique à base de pièces de vélos. […] Même un stand de nettoyage. Du grand grand bonheur à cet endroit.

Ce qui en est sorti (`src/content/articles/logis-velo-de-montagne-quebec.mdoc`) :

- l'encadré de transparence pro en tête, puis le ton TCR dès la phrase suivante (« un motel qui sent le tapis mouillé ») ;
- « Du grand, grand bonheur à cet endroit » gardé tel quel ;
- les faits vérifiés sur les fiches (sauna, quai, 8 personnes, accès aux Sentiers du Moulin vendu à part) et l'écart « 10 km / 10 minutes » signalé ;
- 3 titres proposés ; Martin a mélangé deux propositions pour le titre final, puis ajouté son sous-titre ;
- les photos manquantes signalées plutôt que prises sur les fiches.
