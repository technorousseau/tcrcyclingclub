# Déploiement sur AWS

Architecture : un serveur EC2 au Canada qui fait tourner Docker Compose (Caddy pour le HTTPS, le site Astro, Umami pour les stats). GitHub Actions construit l'image à chaque push sur `main` et met le serveur à jour par **AWS Systems Manager** : aucun SSH, aucun port 22 ouvert, tout se gère depuis la console AWS.

```
push sur main ─▶ GitHub Actions ─▶ image Docker sur ghcr.io ─▶ SSM (OIDC) ─▶ EC2 : git pull + docker compose pull/up
Keystatic (/keystatic) ─▶ commit dans GitHub ─┘
```

**État au 28 novembre 2026** : site en ligne sur https://tcrcyclingclub.com (Elastic IP `15.223.159.210`), les 4 services tournent dans `/opt/tcr/deploy`, abonnement Mailchimp et Keystatic fonctionnels. Reste à faire : le déploiement automatique (section 3 ; d'ici là, mise à jour manuelle, section 3 bis), le Website ID d'Umami (section 5) et la vérification Search Console.

## 1. Réglages AWS

| Élément | Réglage recommandé | Pourquoi |
|---|---|---|
| Région | **ca-central-1 (Montréal)** | Données au Canada (Loi 25), faible latence au Québec |
| Instance | **t3.small** (2 vCPU, 2 Go), Ubuntu Server 24.04 LTS x86_64 | Assez pour le site + Umami + Postgres. t3.micro suffit sans Umami |
| Disque | gp3, **30 Go**, chiffré | Images Docker, journaux, base Umami |
| Adresse IP | **Elastic IP** associée à l'instance | L'IP ne change pas au redémarrage |
| Groupe de sécurité | Entrant : 80/tcp et 443/tcp (0.0.0.0/0 et ::/0), 443/udp (HTTP/3). **Aucun port 22** | Accès par Session Manager |
| Rôle IAM de l'instance | `AmazonSSMManagedInstanceCore` | Terminal dans la console (EC2 > Connect > Session Manager) et déploiement automatique |
| Paire de clés | « Proceed without a key pair » | Inutile avec Session Manager |
| Sauvegardes | Data Lifecycle Manager : instantané EBS quotidien, conservé 7 jours | Restauration complète en quelques minutes |
| Alarme | CloudWatch : `StatusCheckFailed` → récupération automatique de l'instance + courriel | |
| Budget | AWS Budgets : alerte à 25 $/mois | Coût prévu : environ 18-22 $ US/mois (t3.small + EBS + IP) |

### DNS (Route 53 ou ton registraire)

| Enregistrement | Type | Valeur |
|---|---|---|
| `tcrcyclingclub.com` | A | Elastic IP |
| `www.tcrcyclingclub.com` | A ou CNAME | Elastic IP / `tcrcyclingclub.com` |
| `stats.tcrcyclingclub.com` | A | Elastic IP |

Pour la délivrabilité de l'infolettre, ajoute aussi les enregistrements d'authentification de domaine que Mailchimp fournit (Website > Domains > Authenticate : CNAME DKIM) et un DMARC : `_dmarc` TXT `v=DMARC1; p=none; rua=mailto:ton-courriel`.

## 2. Préparer le serveur (une seule fois)

> **Ordre important.** Le code (dossier `deploy/`) et l'image Docker n'existent sur `main` qu'après la fusion de la PR #1. Fusionne-la d'abord : la première action GitHub construit l'image (son étape « deploy » peut échouer tant que la section 3 n'est pas faite, c'est normal).

Dans la console : EC2 > ton instance > **Connect** > onglet **Session Manager** > Connect. Puis :

```bash
sudo -iu ubuntu   # Session Manager ouvre en ssm-user
# Docker + plugin compose
sudo apt update && sudo apt -y upgrade
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker ubuntu && newgrp docker

# Mises à jour de sécurité automatiques
sudo apt -y install unattended-upgrades && sudo dpkg-reconfigure -plow unattended-upgrades

# Code (dépôt public : HTTPS, aucune clé nécessaire)
sudo mkdir -p /opt/tcr && sudo chown ubuntu: /opt/tcr
git clone https://github.com/technorousseau/tcrcyclingclub.git /opt/tcr
# Le serveur doit toujours être sur la branche main (c'est elle que le déploiement met à jour) :
cd /opt/tcr && git checkout main && git pull

# Secrets
cp /opt/tcr/deploy/.env.example /opt/tcr/deploy/.env && chmod 600 /opt/tcr/deploy/.env
nano /opt/tcr/deploy/.env
```

D'où viennent les valeurs du `.env` :

| Variable | Source |
|---|---|
| `MAILCHIMP_API_KEY`, `MAILCHIMP_SERVER_PREFIX` | Mailchimp > Profil > Extras > Clés API (**nouvelle** clé). Laisse le préfixe vide : il est déduit de la fin de la clé (ex. `-us21`) |
| `MAILCHIMP_AUDIENCE_ID` | Mailchimp > Audience > Gérer l'audience > Paramètres > *Unique audience ID* |
| `KEYSTATIC_GITHUB_CLIENT_ID`, `KEYSTATIC_GITHUB_CLIENT_SECRET` | Application GitHub, voir section 4 |
| `KEYSTATIC_SECRET`, `UMAMI_APP_SECRET` | `openssl rand -hex 32` |
| `UMAMI_DB_PASSWORD` | `openssl rand -hex 24` (hex seulement ; ne plus le changer après le premier démarrage) |

**Image Docker publique.** Après la première action GitHub : GitHub > ton profil > **Packages** > `tcrcyclingclub` > **Package settings** > *Change visibility* > **Public**. Le serveur n'a alors besoin d'aucun `docker login`. (Pour garder l'image privée : jeton GitHub *classic* avec seulement `read:packages`, puis `docker login ghcr.io -u technorousseau --password-stdin`. Les jetons *fine-grained* ne marchent pas avec ghcr.io.)

Démarrage :

```bash
cd /opt/tcr/deploy && docker compose up -d
docker compose ps        # les 4 services doivent être « running »
```

Caddy obtient les certificats HTTPS tout seul dès que le DNS pointe sur le serveur. Vérification depuis ton Mac : `curl -sI http://tcrcyclingclub.com | head -3` doit répondre par une redirection `308` vers `https://`. (Le `ping` ne répond pas : c'est normal, le groupe de sécurité bloque ICMP.)

## 3. Déploiement automatique (enregistrer = mettre en ligne)

Une fois cette section faite, chaque commit sur `main` (une PR fusionnée ou un enregistrement dans Keystatic) est en ligne 4 à 5 minutes plus tard, sans `tcr-maj`. Tout se fait une seule fois, dans la console AWS (région **Canada (Central) ca-central-1**) puis dans GitHub. Les libellés de la console sont donnés en français, avec l'anglais entre parenthèses.

**Avant de commencer, note deux valeurs :**
- le **numéro de compte AWS** : en haut à droite, sous ton nom. Écris-le en **12 chiffres collés, sans tirets** (`123456789012`, pas `1234-5678-9012`). Avec les tirets, AWS refuse tout, sans message clair ;
- l'**ID de l'instance** : EC2 > Instances (`i-…`).

Dans les exemples ci-dessous, remplace `<COMPTE>` et `<ID_INSTANCE>` par ces valeurs.

### 3.1 Le serveur doit être géré par Systems Manager

Le déploiement envoie ses commandes au serveur par **AWS Systems Manager (SSM)**. Se connecter par **EC2 Instance Connect** ne suffit pas : ce n'est pas Systems Manager.

1. EC2 > Instances > coche l'instance > **Actions > Sécurité > Modifier le rôle IAM** (*Actions > Security > Modify IAM role*).
2. Sans rôle : **Créer un rôle IAM** > service de confiance **AWS**, cas d'usage **EC2** > politique `AmazonSSMManagedInstanceCore` > nom `tcr-ec2-ssm`. Reviens à l'instance, choisis `tcr-ec2-ssm`, puis **Mettre à jour le rôle IAM**. Si un rôle existe déjà, ajoute-lui simplement la politique `AmazonSSMManagedInstanceCore`.
3. Attends 5 à 10 minutes. Vérifie dans **Systems Manager > Fleet Manager** : l'instance doit être là avec *Ping de l'agent SSM : En ligne* (*Online*).

Sans cette étape, le déploiement échoue avec `InvalidInstanceId: Instances not in a valid state for account` (code de sortie 254).

### 3.2 Déclarer GitHub auprès d'AWS (fournisseur OIDC)

IAM > **Fournisseurs d'identité** (*Identity providers*) > **Ajouter un fournisseur** :
- type : **OpenID Connect** ;
- URL du fournisseur : `https://token.actions.githubusercontent.com` ;
- audience : `sts.amazonaws.com`.

S'il existe déjà, vérifie seulement que l'audience `sts.amazonaws.com` est dans sa liste.

### 3.3 Créer le rôle `tcr-github-deploy`

Un rôle IAM a **deux politiques distinctes**, dans deux onglets différents. Les mélanger donne l'erreur *« Has prohibited field Principal »*.

| Onglet du rôle | Sert à | Contient |
| --- | --- | --- |
| **Relations d'approbation** (*Trust relationships*) | dire **qui** peut utiliser le rôle (ici, GitHub) | `"Principal"` et `sts:AssumeRoleWithWebIdentity` |
| **Autorisations** (*Permissions*) | dire **ce que** le rôle peut faire (ici, envoyer une commande au serveur) | `ssm:SendCommand` |

**a) Relation d'approbation.** IAM > **Rôles** > **Créer un rôle** > **Politique d'approbation personnalisée** (*Custom trust policy*). Plus tard, pour la modifier : rôle > onglet **Relations d'approbation** > **Modifier la politique d'approbation**.

```json
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Principal": { "Federated": "arn:aws:iam::<COMPTE>:oidc-provider/token.actions.githubusercontent.com" },
    "Action": "sts:AssumeRoleWithWebIdentity",
    "Condition": {
      "StringEquals": {
        "token.actions.githubusercontent.com:aud": "sts.amazonaws.com",
        "token.actions.githubusercontent.com:sub": "repo:technorousseau@530059/tcrcyclingclub@1475605032:environment:production"
      }
    }
  }]
}
```

Attention au `sub` : pour ce dépôt, GitHub envoie un format **à identifiants immuables** (`propriétaire@ID/dépôt@ID`), et non le format court `repo:technorousseau/tcrcyclingclub:environment:production` qu'on voit dans la plupart des tutoriels. Avec le format court, AWS répond *« Not authorized to perform sts:AssumeRoleWithWebIdentity »*. Les deux nombres (530059 et 1475605032) sont les ID GitHub publics du compte et du dépôt : ils ne changent jamais, même si on renomme le dépôt.

Ne coche aucune politique à l'étape suivante. Nomme le rôle `tcr-github-deploy`.

**b) Autorisations.** Rôle `tcr-github-deploy` > onglet **Autorisations** > **Ajouter des autorisations > Créer une politique en ligne** > onglet **JSON**. Nomme la politique `tcr-deploy-ssm`.

```json
{
  "Version": "2012-10-17",
  "Statement": [
    { "Effect": "Allow", "Action": "ssm:SendCommand",
      "Resource": [
        "arn:aws:ec2:ca-central-1:<COMPTE>:instance/<ID_INSTANCE>",
        "arn:aws:ssm:ca-central-1::document/AWS-RunShellScript"
      ] },
    { "Effect": "Allow", "Action": ["ssm:GetCommandInvocation", "ssm:ListCommandInvocations"], "Resource": "*" }
  ]
}
```

Copie ensuite l'**ARN** du rôle, en haut de sa page (`arn:aws:iam::<COMPTE>:role/tcr-github-deploy`).

### 3.4 Côté GitHub

1. **Settings > Environments > New environment** : `production`, tout en minuscules.
2. Dans cet environnement, section **Environment variables** (des *variables*, pas des *secrets*) :
   - `AWS_DEPLOY_ROLE_ARN` : l'ARN du rôle, sans espace ;
   - `EC2_INSTANCE_ID` : l'ID de l'instance (`i-…`).
3. **Settings > Secrets and variables > Actions > Variables** (niveau dépôt) : `KEYSTATIC_GITHUB_APP_SLUG` (section 4) et `UMAMI_WEBSITE_ID` (section 5).

### 3.5 Tester

Onglet **Actions** > « Construire et déployer » > **Run workflow** sur `main` (un nouveau run vaut mieux qu'un *Re-run* d'un vieux run). Les jobs *build* puis *deploy* doivent passer au vert. Le job *deploy* lance sur le serveur `git pull`, `docker compose pull web`, `up -d` et le rechargement de Caddy. Le résultat est aussi visible dans **Systems Manager > Exécuter une commande** (*Run Command*). Aucun secret AWS n'est stocké dans GitHub.

### 3.6 Dépannage du déploiement

| Message dans le job *deploy* | Cause | Correctif |
| --- | --- | --- |
| `Not authorized to perform sts:AssumeRoleWithWebIdentity` | La relation d'approbation ne correspond pas à ce que GitHub envoie. | Vérifie le numéro de compte sans tirets, le fournisseur OIDC (3.2), le `sub` à identifiants immuables (3.3 a), le nom `production` et la variable `AWS_DEPLOY_ROLE_ARN`. |
| `Has prohibited field Principal` (dans la console) | Relation d'approbation collée dans l'onglet **Autorisations**. | La coller dans **Relations d'approbation** (3.3). |
| `InvalidInstanceId: Instances not in a valid state` (code 254) | Le serveur n'est pas géré par Systems Manager. | Section 3.1. |
| `AccessDeniedException ... SendCommand` | Politique `tcr-deploy-ssm` absente, ou mauvais ID d'instance dedans. | Section 3.3 b. |

Pour voir exactement ce que GitHub envoie à AWS, on peut ajouter temporairement au job *deploy* une étape qui décode le jeton OIDC et affiche ses champs (`iss`, `aud`, `sub`). Elle ne doit jamais afficher le jeton lui-même.

## 3 bis. Mettre à jour à la main (tant que la section 3 n'est pas faite)

Après chaque fusion d'une PR :

1. Attends que l'action **« Construire et déployer »** ait fini son étape *build* (coche verte dans l'onglet Actions, environ 3 minutes). L'étape *deploy* reste rouge tant que la section 3 n'est pas faite : c'est normal. Si tu mets à jour trop tôt, le serveur récupère l'ancienne image.
2. Dans la console : EC2 > instance > **Se connecter** (*Connect*) par *EC2 Instance Connect* ou *Session Manager*, puis `sudo -iu ubuntu` et :

```bash
cd /opt/tcr && git pull && cd deploy && docker compose pull web && docker compose up -d && docker compose exec caddy caddy reload --config /etc/caddy/Caddyfile
```

Raccourci à créer une seule fois, ensuite tape simplement `tcr-maj` :

```bash
echo "alias tcr-maj='cd /opt/tcr && git pull && cd deploy && docker compose pull web && docker compose up -d && docker compose exec caddy caddy reload --config /etc/caddy/Caddyfile'" >> ~/.bashrc && source ~/.bashrc
```

3. Vérifie, puis fais un rafraîchissement forcé dans le navigateur (Cmd + Shift + R) :

```bash
docker compose ps                                   # web « healthy », les 4 services « Up »
curl -s https://tcrcyclingclub.com/ | grep -c 'class="search"'   # 1 = nouvelle version servie
```

## 4. Keystatic (édition en ligne)

1. Crée une application GitHub : https://github.com/settings/apps/new
   - Nom : `tcr-keystatic` (ce nom en minuscules est le *slug*)
   - Homepage URL : `https://tcrcyclingclub.com`
   - Callback URL : `https://tcrcyclingclub.com/api/keystatic/github/oauth/callback` (et, pour tester en local, `http://127.0.0.1:4321/api/keystatic/github/oauth/callback`)
   - Webhook : décoche *Active*
   - Permissions du dépôt : *Contents* Read and write, *Pull requests* Read and write, *Metadata* Read-only
   - *Only on this account*
2. Sur la page de l'application : copie le **Client ID**, puis *Generate a new client secret* (affiché une seule fois). Ils vont dans `KEYSTATIC_GITHUB_CLIENT_ID` et `KEYSTATIC_GITHUB_CLIENT_SECRET` du `.env` du serveur.
3. *Install App* > installe-la seulement sur `technorousseau/tcrcyclingclub`.
4. GitHub > dépôt > Settings > Secrets and variables > Actions > onglet **Variables** (niveau dépôt, pas environnement) : `KEYSTATIC_GITHUB_APP_SLUG` = `tcr-keystatic`.
5. Mets les trois secrets dans `/opt/tcr/deploy/.env`, puis `docker compose up -d --force-recreate web`. Après avoir créé la variable `KEYSTATIC_GITHUB_APP_SLUG`, relance un build (Actions > Construire et déployer > *Run workflow*) et mets à jour le serveur.
6. Ensuite, https://tcrcyclingclub.com/keystatic : tu te connectes avec GitHub ; chaque sauvegarde est un commit sur `main` (puis mise à jour du serveur, automatique une fois la section 3 faite).

**Pour essayer Keystatic sans risque sur ton Mac** (Node 22+) : `git clone https://github.com/technorousseau/tcrcyclingclub.git && cd tcrcyclingclub && npm install && npm run dev`, puis http://127.0.0.1:4321/keystatic. En local, Keystatic modifie les fichiers sur ton disque ; rien ne part en ligne tant que tu ne fais pas de commit.

Au quotidien : Articles / Hebdos / Pages ; pour un trajet, coche « Cet article décrit un trajet » et dépose le GPX (distance, D+ et profil sont calculés tout seuls) ; « À la une » choisit le trajet de l'accueil (un seul à la fois, sinon le plus récent gagne). Ne change jamais l'adresse (slug) d'un article déjà publié.

## 5. Statistiques et Google

- **Umami** (enregistrement DNS `stats` requis) : ouvre https://stats.tcrcyclingclub.com (identifiants par défaut `admin` / `umami`, à changer tout de suite). *Settings > Websites > Add website* : nom `TCR`, domaine `tcrcyclingclub.com`. Copie le *Website ID* (UUID) dans la variable de dépôt GitHub `UMAMI_WEBSITE_ID` (Settings > Secrets and variables > Actions > Variables). L'ID est intégré **au build** : relance *Run workflow*, puis mets à jour le serveur. Les statistiques sont en temps réel, sans cookie. Pour tester, utilise ton téléphone : le script respecte « Do Not Track » (Brave, Firefox strict) et les bloqueurs de pub peuvent le bloquer.
- **Google Search Console** : ajoute une propriété *Domaine* `tcrcyclingclub.com`. Google donne un enregistrement TXT `google-site-verification=…` à créer chez ton gestionnaire DNS (pas sur le serveur) :
  - Route 53 : Hosted zones > `tcrcyclingclub.com` > *Create record*, nom **vide** (= `@`), type TXT, valeur **entre guillemets** `"google-site-verification=…"`, TTL 300.
  - Autre registraire : hôte `@`, type TXT, même valeur sans guillemets.

  Après 5 à 10 minutes, *Vérifier*, puis *Sitemaps* > soumets `sitemap-index.xml`. Aucun code à ajouter au site ; les anciennes URL WordPress redirigent déjà (301) vers les nouvelles.
- **Bing Webmaster Tools** : importe la propriété depuis Search Console (Bing alimente aussi ChatGPT Search et Copilot, utile pour le GEO).

## 5 bis. Heatmaps et accueil personnalisé

**Heatmaps (Umami).** Le site charge `recorder.js` d'Umami en plus de `script.js`. Il ne capte rien tant que ce n'est pas activé dans Umami :

1. https://stats.tcrcyclingclub.com > *Settings > Websites* > TCR > *Edit*, section des enregistrements (*Heatmaps / Replays*, le nom exact varie selon la version).
2. Active **Heatmaps**. Mets l'échantillonnage (*sample rate*) à **100 %** : avec le trafic du club, 15 % (la valeur par défaut) donnerait des cartes presque vides.
3. Laisse **Replays désactivé** : l'enregistrement de sessions n'est pas couvert par la politique de confidentialité. Si un jour tu l'actives, mets le masquage au niveau le plus strict et ajoute-le à la politique.
4. Les cartes apparaissent dans l'onglet *Heatmaps* du site après quelques visites (clics et profondeur de défilement, page par page).

**Accueil personnalisé par région.** Le service `geoip` (petit conteneur Alpine) télécharge une base GeoLite2-City (~50 Mo) dans le volume `geoip` au premier démarrage, puis la rafraîchit chaque semaine. Le site la lit en mémoire pour `/api/region/`. Rien à faire : `git pull` + `docker compose up -d` (fait par le déploiement auto ou `tcr-maj`) démarre le service. Pour vérifier :

```bash
cd /opt/tcr/deploy
docker compose logs --tail=5 geoip          # « [geoip] base mise à jour »
curl -s https://tcrcyclingclub.com/api/region/   # ex. {"regions":["monteregie","quebec"]}
```

Par défaut, la base vient de la même redistribution gratuite que celle d'Umami. Pour la prendre directement chez MaxMind (optionnel, compte gratuit sur maxmind.com > *GeoLite2 Free*), ajoute `MAXMIND_LICENSE_KEY=…` dans `/opt/tcr/deploy/.env`, puis `docker compose up -d geoip`.

Dans Keystatic, chaque trajet a maintenant **Régions ciblées** (choix multiples) et la case **Trajet par défaut de l'accueil**. Le visiteur voit le trajet le plus récent qui vise sa région précise (ex. Estrie), sinon sa grande zone (ex. Tout le Québec, Hors Québec), sinon le trajet par défaut. Le mot de bienvenue (première visite) et celui du visiteur qui revient se règlent dans **Accueil · Personnalisation**. Umami compte les événements `premiere-visite`, `visite-retour` et `accueil-region` (onglet *Events*).

## 5 ter. Bloquer des pays

Caddy refuse (403) les visiteurs des pays listés dans [`deploy/blocage-pays.caddy`](../deploy/blocage-pays.caddy), sur le site et sur Umami. Au départ, c'est toute l'Asie. Pour changer la liste, ouvre ce fichier sur GitHub, clique sur le crayon, ajoute ou retire des codes de pays (2 lettres, ex. `RU` Russie, `BR` Brésil) sur la ligne `deny_countries`, puis *Commit changes* sur `main`. Le déploiement recharge Caddy.

Caddy utilise une image maison (`deploy/caddy/Dockerfile`, avec le module `caddy-maxmind-geolocation`) que Docker construit sur le serveur la première fois (1 à 2 minutes). Elle lit la même base GeoIP que l'accueil personnalisé. Pour vérifier :

```bash
cd /opt/tcr/deploy
docker compose ps caddy geoip      # caddy « Up », geoip « healthy »
docker compose logs --tail=20 caddy | grep -i -E "error|maxmind"
```

Pour mettre Caddy à jour plus tard : change la version dans `deploy/caddy/Dockerfile`, puis `docker compose build caddy && docker compose up -d caddy`.

## 6. Mailchimp

- Audience > Settings > Audience name and defaults : récupère l'**Audience ID**, active **double opt-in** et ajoute l'adresse postale du club (exigée par la LCAP).
- Profile > Extras > API keys : crée une **nouvelle** clé (révoque l'ancienne, elle traînait en clair dans l'archive WordPress).
- Ancienne liste (76 adresses, fichier privé `abonnes-newsletter-ancien-site.csv`, **jamais dans ce dépôt public**) : Audience > Add contacts > Import contacts > Upload a file. Colonne `email` → *Email Address* ; statut **Unsubscribed** (pas *Subscribed* : consentement de 2021-2022, Loi 25 / LCAP) ; tag `ancien-site`. Envoie ensuite à ce segment **une seule** campagne de réengagement (template `email/infolettre-mailchimp.html`) avec un lien vers le formulaire du site : ceux qui se réinscrivent passent par la double confirmation.
- Traduction, couleurs, pages de retour et gabarits : [INFOLETTRE-MAILCHIMP.md](INFOLETTRE-MAILCHIMP.md).
- L'ancienne liste Mailchimp du WordPress portait l'ID `23c724bcd0` : si ce compte existe encore, sa liste est probablement plus complète.

## 7. Dépannage

| Symptôme | Cause | Solution |
|---|---|---|
| `no configuration file provided: not found` | Commande lancée hors de `/opt/tcr/deploy` | `cd /opt/tcr/deploy` d'abord (ou l'alias `tcr-maj`) |
| `git pull` dit « Already up to date » mais rien ne change | Le clone est sur une autre branche que `main` | `cd /opt/tcr && git fetch origin && git checkout main && git pull` |
| Le site n'a pas changé après une fusion | Image tirée avant la fin du build, ou cache du navigateur | Attendre la coche verte dans Actions, relancer `tcr-maj`, puis Cmd + Shift + R |
| `docker login ghcr.io` → `denied` | Jeton *fine-grained*, expiré ou mal copié | Rendre le paquet ghcr public (section 2) : plus besoin de login |
| Caddy « Restarting », log `wrong argument count … after 'email'` | `ACME_EMAIL` vide | Remplir `ACME_EMAIL` dans `.env`, puis `docker compose up -d` |
| `curl http://localhost` ne répond rien | Caddy arrêté | `docker compose ps` puis `docker compose logs --tail=20 caddy` |
| Abonnement : `[mailchimp] 403 … linked to a different datacenter` | `MAILCHIMP_SERVER_PREFIX` ne correspond pas à la clé | Laisser `MAILCHIMP_SERVER_PREFIX=` vide, puis `docker compose up -d --force-recreate web` |
| Autre erreur d'abonnement | Clé ou audience invalide | `docker compose logs --tail=20 web \| grep -i mailchimp` |
| Keystatic : `Key on object value "…" is not allowed` | Champ du fichier absent du formulaire Keystatic | Ajouter le champ dans `keystatic.config.tsx` (corrigé pour tous les contenus migrés) |
| Stats Umami vides | `UMAMI_WEBSITE_ID` absent au build, DNT ou bloqueur | Section 5 |
| Heatmaps vides | Heatmaps pas activées dans Umami, échantillonnage trop bas, ou DNT | Section 5 bis |
| Caddy « Restarting », log `maxmind` / `GeoLite2` | Base GeoIP absente ou illisible | `docker compose logs geoip`, attendre « base mise à jour », puis `docker compose up -d caddy`. En urgence : mettre un `#` devant les deux lignes `import blocage_pays` du Caddyfile |
| L'accueil montre toujours le trajet par défaut | Base GeoIP pas encore téléchargée, ou aucun trajet ne vise ta région | `docker compose logs geoip`, puis `curl -s https://tcrcyclingclub.com/api/region/` (section 5 bis) |
| Action GitHub : *deploy* rouge « Credentials could not be loaded » | Section 3 pas encore faite | Faire la section 3 ; en attendant, section 3 bis |


## 8. Feuilles de temps (timesheet.technorousseau.com)

Le même serveur héberge l'app de feuilles de temps de TechnoRousseau Inc. (dépôt privé `technorousseau/timesheet`,
qui a son propre guide : `docs/DEPLOIEMENT.md`). Ici, seulement ce qui touche le serveur :

- `deploy/docker-compose.yml` : service `timesheet` (profil `timesheet`, limite de 256 Mo de RAM, volume `timesheet_data`).
- `deploy/Caddyfile` : bloc `timesheet.technorousseau.com`.
- Le service ne démarre que si `/opt/tcr/deploy/.env` contient `COMPOSE_PROFILES=timesheet`. Sans cette ligne,
  rien ne change pour le TCR.

**Activer, dans l'ordre :**

1. DNS chez GoDaddy : enregistrement A `timesheet` → `15.223.159.210` (avant, sinon Caddy échoue à obtenir le certificat).
2. Image : la première fusion sur `main` du dépôt `timesheet` publie `ghcr.io/technorousseau/timesheet`. Si elle est
   privée : `docker login ghcr.io -u technorousseau` sur le serveur (jeton *classic* `read:packages`).
3. Sur le serveur :
   ```bash
   sudo -iu ubuntu && cd /opt/tcr && git pull && cd deploy
   echo 'COMPOSE_PROFILES=timesheet' >> .env
   docker compose pull timesheet && docker compose up -d timesheet
   docker compose exec caddy caddy reload --config /etc/caddy/Caddyfile
   docker compose exec -it timesheet node scripts/create-user.ts
   ```
4. Vérifier la mémoire après quelques jours : `free -m` et `docker stats --no-stream` (le t3.small a 2 Go).

**Copie hors serveur (S3), obligatoire avant de fermer Harvest.** Quelques cents par mois.

1. S3 > *Créer un compartiment* en `ca-central-1`, ex. `technorousseau-copies` : accès public bloqué, **gestion des
   versions** activée, chiffrement SSE-S3. Règle de cycle de vie : supprimer les versions après 400 jours si tu veux.
2. IAM > rôle de l'instance (`tcr-ec2-ssm`) > *Ajouter une politique en ligne* :
   ```json
   { "Version": "2012-10-17", "Statement": [
     { "Effect": "Allow", "Action": "s3:PutObject", "Resource": "arn:aws:s3:::technorousseau-copies/timesheet/*" } ] }
   ```
   (écriture seulement : le serveur ne peut ni lire ni effacer les copies.)
3. Sur le serveur : `sudo snap install aws-cli --classic`, puis tester
   `TIMESHEET_S3_BUCKET=technorousseau-copies /opt/tcr/deploy/timesheet-copie-s3.sh`.
4. Planifier chaque nuit (`crontab -e` de l'utilisateur `ubuntu`) :
   ```
   15 7 * * * TIMESHEET_S3_BUCKET=technorousseau-copies /opt/tcr/deploy/timesheet-copie-s3.sh >> /home/ubuntu/timesheet-copie.log 2>&1
   ```

**Restaurer** : télécharger la copie depuis la console S3, `docker compose stop timesheet`,
`docker compose cp timesheet.db timesheet:/data/timesheet.db`, `docker compose start timesheet`.
