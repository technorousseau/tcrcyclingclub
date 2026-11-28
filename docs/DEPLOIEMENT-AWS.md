# Déploiement sur AWS

Architecture : un serveur EC2 au Canada qui fait tourner Docker Compose (Caddy pour le HTTPS, le site Astro, Umami pour les stats). GitHub Actions construit l'image à chaque push sur `main` et met le serveur à jour par **AWS Systems Manager** : aucun SSH, aucun port 22 ouvert, tout se gère depuis la console AWS.

```
push sur main ─▶ GitHub Actions ─▶ image Docker sur ghcr.io ─▶ SSM (OIDC) ─▶ EC2 : git pull + docker compose pull/up
Keystatic (/keystatic) ─▶ commit dans GitHub ─┘
```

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
# (déjà cloné avant la fusion de la PR ? cd /opt/tcr && git pull)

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

Caddy obtient les certificats HTTPS tout seul dès que le DNS pointe sur le serveur.

## 3. Synchroniser GitHub et le serveur (push = mise en ligne)

Tout se fait dans la console AWS, une seule fois.

1. **IAM > Identity providers > Add provider** : type *OpenID Connect*, URL `https://token.actions.githubusercontent.com`, audience `sts.amazonaws.com`.
2. **IAM > Roles > Create role** : *Web identity*, fournisseur ci-dessus, audience `sts.amazonaws.com`, organisation GitHub `technorousseau`, dépôt `tcrcyclingclub`, environnement `production`. Nomme-le `tcr-github-deploy`. Ajoute cette politique en ligne (remplace la région, le compte et l'ID d'instance) :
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
   Vérifie que la relation d'approbation contient bien `"token.actions.githubusercontent.com:sub": "repo:technorousseau/tcrcyclingclub:environment:production"`.
3. **GitHub > Settings > Environments** : crée l'environnement **production**, puis dans ses variables :
   - `AWS_DEPLOY_ROLE_ARN` : l'ARN du rôle `tcr-github-deploy`
   - `EC2_INSTANCE_ID` : l'ID de l'instance (`i-…`)
4. **GitHub > Settings > Variables** (niveau dépôt) : `KEYSTATIC_GITHUB_APP_SLUG` (étape 4) et `UMAMI_WEBSITE_ID` (étape 5).

Chaque push sur `main` lance `.github/workflows/deploy.yml` : build de l'image, envoi sur ghcr.io, puis commande SSM sur le serveur (`git pull`, `docker compose pull web`, `up -d`, rechargement de Caddy). Le résultat est visible dans GitHub Actions et dans la console AWS (Systems Manager > Run Command). Aucun secret AWS n'est stocké dans GitHub.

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
5. Ensuite, https://tcrcyclingclub.com/keystatic : chaque sauvegarde est un commit sur GitHub, qui redéploie le site.

## 5. Statistiques et Google

- **Umami** : ouvre https://stats.tcrcyclingclub.com (identifiants par défaut `admin` / `umami`, à changer tout de suite), ajoute le site `tcrcyclingclub.com` et copie son *Website ID* dans la variable GitHub `UMAMI_WEBSITE_ID`. Le script se charge alors sur toutes les pages, sans cookie, et respecte « Do Not Track ».
- **Google Search Console** : ajoute une propriété *Domaine* `tcrcyclingclub.com`, vérifie-la avec l'enregistrement DNS TXT fourni, puis soumets `https://tcrcyclingclub.com/sitemap-index.xml`. Aucun code à ajouter au site.
- **Bing Webmaster Tools** : importe la propriété depuis Search Console (Bing alimente aussi ChatGPT Search et Copilot, utile pour le GEO).

## 6. Mailchimp

- Audience > Settings > Audience name and defaults : récupère l'**Audience ID**, active **double opt-in** et ajoute l'adresse postale du club (exigée par la LCAP).
- Profile > Extras > API keys : crée une **nouvelle** clé (révoque l'ancienne, elle traînait en clair dans l'archive WordPress).
- Importe `abonnes-newsletter-ancien-site.csv` dans l'audience avec le statut **non abonné / à reconfirmer**, puis envoie la campagne de réengagement avec le template `email/infolettre-mailchimp.html`.
