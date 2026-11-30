# Habiller Mailchimp aux couleurs du TCR

Ce guide met tout le parcours de l'Hebdo TCR en français et dans le look du site : formulaire, courriel de confirmation, pages de retour, désabonnement, mise à jour du profil, courriel de bienvenue et gabarit de l'hebdo. Compte environ 30 minutes, une seule fois.

Les noms de menus sont donnés en français, avec l'anglais entre parenthèses (Mailchimp les change souvent de place).

## Ce qui est déjà fait dans le dépôt

| Quoi | Où |
|---|---|
| Gabarit de l'Hebdo (blocs répétables, jetons pour le script) | `email/infolettre-mailchimp.html` |
| Courriel de bienvenue | `email/bienvenue.html` |
| Page d'abonnement | `/infolettre/` |
| Après le formulaire (« confirme dans ta boîte ») | `/infolettre/merci/` |
| Après le clic de confirmation | `/infolettre/confirme/` |
| Après le désabonnement | `/infolettre/desabonne/` |
| Après la mise à jour du profil | `/infolettre/profil/` |
| Inscription ratée | `/infolettre/erreur/` |
| Polices des courriels (hébergées chez nous, pas Google) | `public/fonts/courriel/` |

Le parcours complet :

```
Formulaire du site ──► /infolettre/merci/
        │
        ▼
Courriel « Confirme ton abonnement » (Mailchimp, en français, couleurs TCR)
        │ clic « Oui, je veux l'Hebdo »
        ▼
/infolettre/confirme/  +  courriel de bienvenue (email/bienvenue.html)
        │
        ▼
Hebdo du dimanche ──► « Se désabonner » ──► page Mailchimp (française, couleurs TCR) ──► /infolettre/desabonne/
                  └─► « Changer mon courriel » ──► page Mailchimp ──► /infolettre/profil/
```

Les deux pages qui restent chez Mailchimp (le bouton « Me désabonner » et le formulaire de profil) ne peuvent pas être remplacées : elles portent le lien sécurisé propre à chaque abonné et Mailchimp exige son lien de désabonnement. On les traduit et on les habille aux couleurs du club (étapes 1 et 2), puis Mailchimp renvoie tout de suite vers nos pages.

## 1. Mettre tous les formulaires en français

Audience > Formulaires d'inscription (Signup forms) > Générateur de formulaires (Form builder) > onglet **Traduire (Translate it)**.

- Langue par défaut : **Français** (prends « Français (Canada) » s'il est offert).
- Coche « Traduire automatiquement » si l'option apparaît, puis **Enregistrer**.

Ça met en français d'un coup tous les formulaires, pages et courriels automatiques de Mailchimp (confirmation, désabonnement, profil, messages d'erreur). Les étapes suivantes remplacent ensuite les textes par les nôtres.

## 2. Habiller les pages et courriels Mailchimp

Toujours dans le Générateur de formulaires, onglet **Concevoir (Design it)**. Les réglages s'appliquent à toutes les pages et à tous les courriels de réponse.

| Onglet | Réglage | Valeur |
|---|---|---|
| Page | Arrière-plan | `#DFE6E0` (brume) |
| Page | En-tête (Header) | Image : téléverse `public/img/logo-512.png`, largeur 120 px, centrée |
| Corps (Body) | Arrière-plan du formulaire | `#F6F8F5` (neige) |
| Corps | Texte | Helvetica, `#14231C` (encre) |
| Corps | Titres | Helvetica gras, `#14231C` |
| Corps | Liens | `#1D4434` (vert sapin) |
| Formulaires | Bouton : fond | `#E5602B` (orange dossard) |
| Formulaires | Bouton : survol | `#B8461A` |
| Formulaires | Bouton : texte | `#FFFFFF` |
| Formulaires | Champs : bordure au focus | `#E5602B` |
| Courriels de réponse (Response emails) | Arrière-plan | `#DFE6E0`, contenu `#F6F8F5` |
| Courriels de réponse | Bouton | `#E5602B`, texte blanc |

Mailchimp ne charge pas nos polices sur ses pages : Helvetica est le meilleur repli (même famille que Inter Tight).

## 3. Textes et redirections, écran par écran

Onglet **Créer (Build it)**, menu déroulant **Formulaires et courriels de réponse (Forms and response emails)**. Pour chaque écran ci-dessous, colle les textes et enregistre.

### Page de remerciement d'inscription (Signup thank you page)

- Coche **Envoyer les abonnés vers une autre URL (Send subscribers to another URL)** :
  `https://tcrcyclingclub.com/infolettre/merci/`

(Sert seulement si quelqu'un passe par le formulaire hébergé de Mailchimp. Notre formulaire du site y va déjà tout seul.)

### Courriel de confirmation d'inscription (Opt-in confirmation email)

C'est le courriel du double opt-in, la preuve de consentement (Loi 25, LCAP, RGPD). On ne peut pas y coller de HTML, seulement les textes :

- **Objet** : `Une dernière pédale : confirme ton abonnement`
- **Titre** : `Presque dans le peloton!`
- **Texte** :
  > Salut! Quelqu'un (on espère que c'est toi) veut recevoir l'Hebdo TCR à cette adresse. Clique sur le bouton pour confirmer : chaque dimanche matin, tu recevras la sortie de la semaine avec son GPX et les nouveaux articles du club.
  >
  > C'est pas toi? Ignore ce courriel, tu ne recevras rien.
- **Bouton** : `Oui, je veux l'Hebdo`

Le texte « Oui, je veux l'Hebdo » est repris tel quel sur `/infolettre/merci/` : garde-le identique.

### Page de remerciement de confirmation (Confirmation thank you page)

- Coche **Envoyer les abonnés vers une autre URL** :
  `https://tcrcyclingclub.com/infolettre/confirme/`

### Courriel de bienvenue final (Final welcome email)

Deux choix. Le premier donne un vrai courriel aux couleurs du site.

**A. Recommandé : parcours automatisé avec notre gabarit.**

1. Sur cet écran, **décoche** « Envoyer un courriel de bienvenue final » (sinon les gens en reçoivent deux).
2. Contenu > Modèles d'e-mail (Email templates) > **Créer un modèle** > **Coder le vôtre (Code your own)** > **Coller le code (Paste in code)**. Colle tout `email/bienvenue.html`. Nom : `TCR · Bienvenue`.
3. Remplace `hebdo@tcrcyclingclub.com` dans le texte par l'adresse d'expédition que tu as choisie (étape 5).
4. Automatisations > **Parcours (Customer Journeys)** > modèle **Accueillir les nouveaux abonnés (Welcome new subscribers)**. Point de départ : « S'inscrit à l'audience » (avec le double opt-in, ça part seulement après la confirmation). Action : envoyer un courriel, avec le modèle `TCR · Bienvenue`. Objet : `Bienvenue dans la gang!` ; aperçu : `T'es officiellement dans le peloton. Voici à quoi t'attendre chaque dimanche.`
5. **Activer** le parcours. Le plan gratuit permet un parcours d'une étape : c'est exactement ça.

**B. Plus simple : texte seulement.** Laisse la case cochée et colle :

- **Objet** : `Bienvenue dans la gang!`
- **Texte** :
  > T'es officiellement dans le peloton. À partir de dimanche prochain, l'Hebdo TCR arrive dans ta boîte courriel avec ton café : la sortie de la semaine avec son GPX, les nouveaux articles et ce qui s'en vient au calendrier. Un courriel par semaine, pas plus. On a autre chose à faire, comme rouler.
  >
  > Tissé serré,
  > Le TCR Cycling Club

### Formulaire de désabonnement (Unsubscribe form)

C'est la page qui s'ouvre quand on clique « Se désabonner » dans l'hebdo. Remplace les textes :

- **Titre** : `Tu veux décrocher du peloton?`
- **Texte** : `Clique sur le bouton et tu ne recevras plus l'Hebdo TCR. Pas de rancune.`
- **Bouton** : `Me désabonner`
- La question « Pourquoi te désabonnes-tu? » peut rester : elle est facultative pour l'abonné.

### Page de confirmation de désabonnement (Unsubscribe success page)

- Coche **Envoyer les abonnés vers une autre URL** :
  `https://tcrcyclingclub.com/infolettre/desabonne/`

### Courriel d'au revoir (Goodbye email)

- **Désactive-le** (case « Envoyer un courriel d'au revoir » décochée dans les paramètres du formulaire). La page `/infolettre/desabonne/` promet qu'aucun autre courriel ne suivra : tiens parole.

### Formulaire de mise à jour du profil (Update profile form)

- **Titre** : `Mes préférences`
- **Texte** : `Change ton adresse courriel ici. Pour arrêter de recevoir l'Hebdo, utilise plutôt le lien « Se désabonner ».`
- **Bouton** : `Enregistrer`
- Retire les champs inutiles (prénom, nom, anniversaire…) dans Audience > Paramètres > Champs et balises de fusion : on ne garde que le courriel. Moins de données, moins de soucis (Loi 25).

### Page de remerciement de mise à jour (Update profile thank you page)

- Coche **Envoyer les abonnés vers une autre URL** :
  `https://tcrcyclingclub.com/infolettre/profil/`

### Les autres écrans

« Déjà abonné », « Courriel de changement d'adresse », etc. : la traduction automatique de l'étape 1 suffit, et ils prennent les couleurs de l'étape 2.

## 4. Le gabarit de l'Hebdo

1. Contenu > Modèles d'e-mail > **Créer un modèle** > **Coder le vôtre** > **Coller le code**.
2. Colle tout `email/infolettre-mailchimp.html`. Nom : `TCR · Hebdo`.
3. Les zones modifiables à la main : en-tête (numéro, date), intro, sortie de la semaine, cartes d'article (bouton « + » pour en ajouter : le bloc est répétable), citation. L'intro, le trajet et la citation ont un œil pour les masquer une semaine.

Chaque semaine, le script de l'hebdo (`scripts/hebdo.mjs`, fait dans un autre fil) remplit ce même gabarit avec les articles de la semaine et produit un HTML complet. Pour l'envoyer : Créer (Create) > Courriel > **Coder le vôtre** > **Coller le code**, puis objet, aperçu et envoi.

Le gabarit ne doit jamais perdre son pied : `*|UNSUB|*` (désabonnement), `*|UPDATE_PROFILE|*` et `*|LIST:ADDRESS_HTML|*` (adresse postale) sont obligatoires (LCAP).

## 5. Réglages de l'audience et des campagnes

Audience > Paramètres (Settings) > **Nom et valeurs par défaut (Audience name and defaults)** :

- Nom d'expéditeur : `TCR Cycling Club`
- Courriel d'expéditeur : une adresse `@tcrcyclingclub.com` (par exemple `hebdo@`). Une adresse Gmail comme expéditeur fait atterrir l'hebdo dans les indésirables.
- Objet par défaut : `Hebdo TCR · N° `
- **Double opt-in : activé** (Audience > Paramètres > Formulaires et options d'inscription). Sans lui, pas de preuve de consentement.
- Adresse postale du club : remplie (elle s'affiche via `*|LIST:ADDRESS_HTML|*`).

Domaine d'envoi (une fois) : Site web (Website) > Domaines (Domains) > **Authentifier** `tcrcyclingclub.com`. Mailchimp donne deux CNAME (DKIM) et un TXT (DMARC) à ajouter dans la zone DNS (Route 53 si le domaine est chez AWS). Ça fait la différence entre « Boîte de réception » et « Indésirables ».

Pour chaque campagne, onglet **Paramètres et suivi (Settings & tracking)** :

- **Décoche** « Suivre les ouvertures » et « Suivre les clics ». Ce sont des traceurs (pixel invisible et liens réécrits) : notre politique de confidentialité dit qu'on n'en utilise pas, et la Loi 25 demande un consentement pour ce genre de profilage. Bonus : des liens propres vers tcrcyclingclub.com inspirent plus confiance. Umami compte déjà les visites qui arrivent de l'hebdo.
- Décoche « Google Analytics » et « Suivi e-commerce » si présents.

Le plan gratuit de Mailchimp ne permet pas de **planifier** l'envoi : il faut cliquer « Envoyer » le dimanche matin (ou passer au plan Essentials pour programmer 7 h).

## 6. Tester avant le premier dimanche

1. Sur `https://tcrcyclingclub.com/infolettre/`, abonne une adresse de test (une Gmail, une Outlook, ton iPhone).
2. Tu dois arriver sur « Presque! », recevoir « Une dernière pédale », cliquer « Oui, je veux l'Hebdo », arriver sur « T'es dans le peloton. » et recevoir « Bienvenue dans la gang! ».
3. Envoie-toi un test de l'Hebdo (Aperçu > Envoyer un test). Sur iPhone et Apple Mail, les vraies polices du site s'affichent ; Gmail et Outlook montrent Helvetica, Impact et Georgia, c'est prévu.
4. Clique « Se désabonner » : page Mailchimp en français aux couleurs du club, puis « Tu décroches du peloton. » sur le site, et aucun courriel d'au revoir.
5. Réabonne ta test-adresse depuis cette page pour vérifier que la porte est bien restée ouverte.
