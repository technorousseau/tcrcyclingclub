# Guide : l'Hebdo TCR du dimanche

L'Hebdo TCR, c'est l'infolettre du dimanche matin : une page sur le site (`/hebdo-tcr-noXX/`) et le même contenu en courriel Mailchimp. Keveun Tremblay le prépare chaque semaine à partir de ce qui a été produit dans la semaine. Martin relit, publie les articles, envoie.

## La semaine type

| Quand | Qui | Quoi |
|---|---|---|
| Lundi → jeudi | Martin (ou Keveun) | Les articles de la semaine. Leur **date de publication** doit tomber entre le lundi et le dimanche d'envoi. |
| **Vendredi matin** | Keveun (routine automatique) | Monte l'hebdo : page en brouillon + courriel HTML, dans une PR. Liste ce qui est encore en brouillon. |
| Vendredi → samedi | Martin | Relit la PR, demande ses modifs, publie les articles (décoche Brouillon), fusionne la PR. |
| Samedi | Martin | Mailchimp : colle le courriel (ou lance l'action GitHub qui crée la campagne en brouillon), s'envoie un test, **programme l'envoi au dimanche 7 h**. |
| **Dimanche** | Martin | Décoche Brouillon sur l'hebdo dans Keystatic (la page passe dans `/hebdos/`). |

## Ce que Keveun livre

1. `src/content/hebdos/hebdo-tcr-noXX.mdoc`, en **`draft: true`**, avec :
   - `title` : `Hebdo TCR #XX` (comme les 28 archives), `date` : le dimanche d'envoi, `numero`.
   - `sujet` : l'objet du courriel, 40 à 60 caractères, drôle mais clair. C'est aussi le grand titre du courriel.
   - `preheader` : la ligne grise dans la boîte de réception, 60 à 100 caractères.
   - `description` : 140 à 160 caractères pour Google et les partages.
   - `articles` : les adresses des articles de la semaine, dans l'ordre. Un trajet devient « La sortie de la semaine » dans le courriel (avec distance et D+ du GPX).
   - `citation` : la citation « Merci, Bonsoir! » de la semaine (`texte`, `source`). Une vraie citation, sourcée. Jamais une phrase inventée prêtée à quelqu'un.
   - le texte : la date en italique, la devise des anciens hebdos (« Rouler avec passion / Rouler pour votre cause / Il est parfois raisonnable d'être déraisonnable! »), le mot de la semaine (court : 80 à 150 mots, une joke, ce qu'il y a au menu), et « **Merci, Bonsoir!** » pour finir.
2. `email/hebdos/hebdo-tcr-noXX.html` : le courriel complet, généré à partir du gabarit `email/infolettre-mailchimp.html`. Prêt à coller dans Mailchimp.
3. Une capture de l'aperçu `/apercu/hebdo-tcr-noXX/` (ordi et mobile).
4. Dans la réponse : le lien de la PR, 3 objets de courriel au choix, **les articles encore en brouillon** (à publier avant l'envoi, sinon les liens du courriel mènent à une 404), et ce qui est à valider.

S'il n'y a rien de neuf dans la semaine, Keveun le dit et propose quand même un hebdo « fond de tiroir » : un trajet ou un vieil article à redécouvrir, ou un événement du calendrier.

## Les commandes

```bash
node scripts/hebdo.mjs semaine                 # ce qui a été produit cette semaine (lundi → dimanche prochain)
node scripts/hebdo.mjs squelette               # crée le fichier de l'hebdo, prérempli, en brouillon
node scripts/hebdo.mjs courriel 29             # génère email/hebdos/hebdo-tcr-no29.html
node scripts/hebdo.mjs semaine --dimanche 2026-12-13   # une autre semaine
```

## Envoyer dans Mailchimp

**À la main (aucune configuration) :** Mailchimp → *Créer* → *Courriel* → *Coder le vôtre* → *Coller le code* → colle `email/hebdos/hebdo-tcr-noXX.html` (le bouton *Raw* sur GitHub, puis tout copier). Objet et texte d'aperçu : ceux du fichier de l'hebdo.

**Automatique (option) :** avec une clé API Mailchimp, l'action GitHub *Hebdo · campagne Mailchimp en brouillon* crée la campagne toute seule, objet, aperçu et contenu compris. Elle ne l'envoie jamais. Pour l'activer, une seule fois :

1. Mailchimp → *Profil* → *Extras* → *Clés API* → *Créer une clé* (nomme-la `github-hebdo`).
2. GitHub → *Settings* → *Environments* → *New environment* `mailchimp` → *Add environment secret* :
   - `MAILCHIMP_API_KEY` : la clé (elle finit par `-us21` ou semblable) ;
   - `MAILCHIMP_AUDIENCE_ID` : *Audience* → *Paramètres* → *Nom de l'audience et valeurs par défaut* → *ID de l'audience* ;
   - `MAILCHIMP_REPLY_TO` : l'adresse de réponse (vérifiée dans Mailchimp).
3. Chaque semaine : *Actions* → *Hebdo · campagne Mailchimp en brouillon* → *Run workflow* → numéro. Le lien de la campagne apparaît dans le résumé de l'exécution.

La clé reste dans GitHub (jamais dans le dépôt ni chez Claude). Elle donne accès à toute l'audience : en cas de doute, supprime-la dans Mailchimp et crées-en une autre.
