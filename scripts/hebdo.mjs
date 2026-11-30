#!/usr/bin/env node
/**
 * L'Hebdo TCR du dimanche : de la production de la semaine à la page et au courriel.
 *
 *   node scripts/hebdo.mjs semaine   [--dimanche AAAA-MM-JJ]   → ce qui a été produit cette semaine (JSON)
 *   node scripts/hebdo.mjs squelette [--dimanche AAAA-MM-JJ]   → crée src/content/hebdos/hebdo-tcr-noXX.mdoc (brouillon)
 *   node scripts/hebdo.mjs courriel  <numéro>                  → email/hebdos/hebdo-tcr-noXX.html, prêt pour Mailchimp
 *   node scripts/hebdo.mjs mailchimp <numéro>                  → crée la campagne en BROUILLON dans Mailchimp (n'envoie rien)
 *
 * La semaine d'un hebdo = du lundi au dimanche d'envoi inclus (heure de Toronto).
 * Le courriel est généré à partir du gabarit email/infolettre-mailchimp.html (blocs <!-- BLOC:nom --> et jetons {{...}}).
 */
import fs from 'node:fs';
import path from 'node:path';
import { parse as parseYaml, stringify as toYaml } from 'yaml';
import { readGpx } from '../src/lib/gpx.ts';

const SITE = 'https://tcrcyclingclub.com';
const DIR_ARTICLES = 'src/content/articles';
const DIR_HEBDOS = 'src/content/hebdos';
const DIR_EVENEMENTS = 'src/content/evenements';
const GABARIT = 'email/infolettre-mailchimp.html';
const SORTIE = 'email/hebdos';

const CATEGORIES = { trajets: 'Trajets', portraits: 'Portraits passion', sante: 'Santé', 'fat-bike': 'Fat bike', chroniques: 'Chroniques' };
const DISCIPLINES = { route: 'Route', gravel: 'Gravel', mixte: 'Mixte', montagne: 'Montagne', 'fat-bike': 'Fat bike' };

// ---------- Dates (America/Toronto) ----------
const auj = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto' }).format(new Date());
const plusJours = (iso, n) => { const d = new Date(`${iso}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const jourSemaine = (iso) => new Date(`${iso}T12:00:00Z`).getUTCDay();
const prochainDimanche = (iso = auj()) => plusJours(iso, (7 - jourSemaine(iso)) % 7);
const enLettres = (iso) => new Intl.DateTimeFormat('fr-CA', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${iso}T12:00:00Z`));
const isoDe = (v) => (v instanceof Date ? v.toISOString().slice(0, 10) : String(v ?? '').slice(0, 10));

// ---------- Lecture du contenu ----------
function lire(fichier) {
  const src = fs.readFileSync(fichier, 'utf8');
  const m = src.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  return { data: m ? parseYaml(m[1]) ?? {} : {}, body: m ? m[2] : src };
}
const lister = (dir) => fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.mdoc')).map((f) => ({ id: f.replace(/\.mdoc$/, ''), ...lire(path.join(dir, f)) })) : [];

function trajetDe(a) {
  const t = a.data.trajet;
  const v = t && typeof t === 'object' && 'discriminant' in t ? (t.discriminant ? t.value : null) : t;
  return v || null;
}

function infosArticle(a) {
  const t = trajetDe(a);
  const stats = t ? readGpx(t.gpx) : null;
  return {
    id: a.id,
    titre: a.data.title,
    description: a.data.description,
    date: isoDe(a.data.date),
    brouillon: !!a.data.draft,
    categorie: CATEGORIES[a.data.category] ?? a.data.category,
    auteur: a.data.author ?? 'La Légende',
    image: a.data.cover ? SITE + a.data.cover : null,
    imageAlt: a.data.coverAlt ?? '',
    url: `${SITE}/${a.id}/`,
    apercu: `${SITE}/apercu/${a.id}/`,
    videos: a.data.videos ?? [],
    trajet: t ? { discipline: DISCIPLINES[t.discipline] ?? t.discipline, region: t.region ?? '', depart: t.depart ?? '', distanceKm: stats?.distanceKm ?? null, denivele: stats?.gainM ?? null } : null,
  };
}

function hebdos() { return lister(DIR_HEBDOS).sort((a, b) => a.data.numero - b.data.numero); }

function semaine(dimanche) {
  const lundi = plusJours(dimanche, -6);
  const articles = lister(DIR_ARTICLES)
    .filter((a) => { const d = isoDe(a.data.date); return d >= lundi && d <= dimanche; })
    .sort((a, b) => isoDe(a.data.date).localeCompare(isoDe(b.data.date)))
    .map(infosArticle);
  const fin = plusJours(dimanche, 35);
  const evenements = lister(DIR_EVENEMENTS)
    .filter((e) => !e.data.draft && isoDe(e.data.date) > dimanche && isoDe(e.data.date) <= fin)
    .sort((a, b) => isoDe(a.data.date).localeCompare(isoDe(b.data.date)))
    .map((e) => ({ id: e.id, titre: e.data.title, date: isoDe(e.data.date), lieu: e.data.lieu, type: e.data.type, lien: e.data.lien ?? null }));
  const tous = hebdos();
  const existant = tous.find((h) => isoDe(h.data.date) === dimanche);
  const numero = existant ? existant.data.numero : Math.max(0, ...tous.map((h) => h.data.numero)) + 1;
  return {
    dimanche, dimancheEnLettres: enLettres(dimanche), du: lundi, au: dimanche, numero,
    fichier: `${DIR_HEBDOS}/${existant?.id ?? `hebdo-tcr-no${numero}`}.mdoc`, existe: !!existant,
    articles, evenements,
    aPublierAvantDimanche: articles.filter((a) => a.brouillon).map((a) => a.id),
  };
}

// ---------- Squelette de la page hebdo ----------
function squelette(dimanche) {
  const s = semaine(dimanche);
  if (s.existe) { console.error(`Existe déjà : ${s.fichier}`); return s; }
  const data = {
    title: `Hebdo TCR #${s.numero}`,
    description: `À FAIRE (140-160 caractères) : l'Hebdo TCR du ${s.dimancheEnLettres}.`,
    date: s.dimanche,
    numero: s.numero,
    sujet: 'À FAIRE',
    preheader: 'À FAIRE',
    articles: s.articles.map((a) => a.id),
    citation: { texte: '', source: '' },
    draft: true,
  };
  const corps = `*Dimanche le ${s.dimancheEnLettres}*\n\nÀ FAIRE : le mot de la semaine de Keveun.\n`;
  fs.writeFileSync(s.fichier, `---\n${toYaml(data, { lineWidth: 0 })}---\n\n${corps}`);
  console.error(`Créé : ${s.fichier}`);
  return { ...s, existe: true };
}

// ---------- Markdown (sous-ensemble) → HTML courriel ----------
const esc = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const absolu = (u) => (u.startsWith('/') ? SITE + u : u);
function enLigne(t) {
  return esc(t)
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, txt, u) => `<a href="${absolu(u)}" style="color:#e5602b;font-weight:700;">${txt}</a>`)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/ {2}\n|\\\n/g, '<br>');
}
function versHtml(md) {
  const P = 'margin:0 0 14px;';
  return md.replace(/\{%[\s\S]*?%\}/g, '').trim().split(/\n{2,}/).map((bloc) => {
    if (/^#{2,3} /.test(bloc)) return `<h2 style="margin:18px 0 8px;font-size:20px;line-height:1.2;font-weight:800;color:#14231c;">${enLigne(bloc.replace(/^#+ /, ''))}</h2>`;
    if (/^- /.test(bloc)) return `<ul style="${P}padding-left:20px;">${bloc.split(/\n(?=- )/).map((l) => `<li style="margin:0 0 6px;">${enLigne(l.replace(/^- /, ''))}</li>`).join('')}</ul>`;
    if (/^> /.test(bloc)) return `<p style="${P}padding-left:14px;border-left:3px solid #e5602b;font-style:italic;">${enLigne(bloc.replace(/^> ?/gm, ''))}</p>`;
    return `<p style="${P}">${enLigne(bloc)}</p>`;
  }).join('\n');
}

// ---------- Gabarit : blocs et jetons ----------
function chargerGabarit() {
  const html = fs.readFileSync(GABARIT, 'utf8');
  const blocs = {};
  const re = /<!-- BLOC:([\w-]+)[^>]*?-->([\s\S]*?)<!-- \/BLOC:\1 -->/g;
  let m;
  while ((m = re.exec(html))) blocs[m[1]] = m[2];
  return { html, blocs };
}
const remplir = (tpl, v) => tpl.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_, k) => {
  if (!(k in v)) { console.error(`Jeton inconnu : {{${k}}}`); return ''; }
  return v[k];
});

function courriel(numero) {
  const h = hebdos().find((x) => x.data.numero === Number(numero));
  if (!h) throw new Error(`Hebdo n° ${numero} introuvable dans ${DIR_HEBDOS}`);
  const tous = Object.fromEntries(lister(DIR_ARTICLES).map((a) => [a.id, a]));
  const menu = (h.data.articles ?? []).map((id) => { if (!tous[id]) throw new Error(`Article inconnu : ${id}`); return infosArticle(tous[id]); });
  const alertes = menu.filter((a) => a.brouillon).map((a) => `L'article « ${a.id} » est encore en brouillon : publie-le avant l'envoi, sinon le lien mène à une 404.`);
  const dimanche = isoDe(h.data.date);
  const trajet = menu.find((a) => a.trajet);
  const autres = menu.filter((a) => a !== trajet);
  const urlHebdo = `${SITE}/${h.id}/`;

  const { html, blocs } = chargerGabarit();
  if (!blocs.article) throw new Error(`Le gabarit ${GABARIT} n'a pas encore de blocs <!-- BLOC:article -->.`);
  // Le courriel a déjà la date (en-tête) et « Merci, Bonsoir! » (signature) : on les retire du mot de la semaine.
  const intro = h.body.trim()
    .replace(/^\*Dimanche[^\n]*\*\s*/, '')
    .replace(/\n*\**Merci, Bonsoir!\**\s*$/, '');
  const commun = {
    sujet_apercu: esc(h.data.preheader ?? ''),
    numero: String(h.data.numero),
    date: esc(enLettres(dimanche)),
    hebdo_url: urlHebdo,
  };
  const nf = (n) => new Intl.NumberFormat('fr-CA').format(n);
  const image = (a) => a.image ?? `${SITE}/img/logo-512.png`;
  const rendu = {
    entete: remplir(blocs.entete ?? '', commun),
    intro: intro ? remplir(blocs.intro ?? '', { ...commun, intro_titre: esc(h.data.sujet ?? h.data.title), intro_html: versHtml(intro) }) : '',
    trajet: trajet && blocs.trajet ? remplir(blocs.trajet, {
      ...commun,
      trajet_type: esc(trajet.trajet.discipline),
      trajet_titre: esc(trajet.titre),
      trajet_km: trajet.trajet.distanceKm != null ? nf(trajet.trajet.distanceKm) : '—',
      trajet_dplus: trajet.trajet.denivele != null ? nf(trajet.trajet.denivele) : '—',
      trajet_depart: esc(trajet.trajet.depart || trajet.trajet.region || '—'),
      trajet_photo: image(trajet),
      trajet_alt: esc(trajet.imageAlt || trajet.titre),
      trajet_texte_html: versHtml(trajet.description),
      trajet_url: trajet.url,
    }) : '',
    article: autres.map((a) => remplir(blocs.article, {
      ...commun,
      article_url: a.url,
      article_photo: image(a),
      article_alt: esc(a.imageAlt || a.titre),
      article_categorie: esc(a.categorie),
      article_titre: esc(a.titre),
      article_description: esc(a.description),
    })).join('\n'),
    citation: h.data.citation?.texte && blocs.citation ? remplir(blocs.citation, {
      ...commun,
      citation: esc(h.data.citation.source ? `${h.data.citation.texte.trim()} — ${h.data.citation.source}` : h.data.citation.texte.trim()),
    }) : '',
    signature: remplir(blocs.signature ?? '', commun),
    pied: remplir(blocs.pied ?? '', commun),
  };
  // Remplace chaque bloc du gabarit par son rendu (un bloc sans contenu cette semaine disparaît).
  let out = html.replace(/<!-- BLOC:([\w-]+)[^>]*?-->[\s\S]*?<!-- \/BLOC:\1 -->/g, (_, nom) => (nom in rendu ? rendu[nom] : ''));
  out = out.replace(/<!--(?!\[if)[\s\S]*?-->\n?/g, ''); // retire la doc du gabarit, garde les commentaires conditionnels Outlook
  out = remplir(out, commun);
  fs.mkdirSync(SORTIE, { recursive: true });
  const fichier = `${SORTIE}/${h.id}.html`;
  fs.writeFileSync(fichier, out);
  const restants = out.match(/\{\{\s*[\w.]+\s*\}\}/g);
  if (restants) alertes.push(`Jetons non remplis : ${[...new Set(restants)].join(', ')}`);
  return { fichier, sujet: h.data.sujet, preheader: h.data.preheader, numero: h.data.numero, dimanche, alertes, html: out };
}

// ---------- Mailchimp : campagne en brouillon (n'envoie jamais) ----------
async function mailchimp(numero) {
  const env = (k) => process.env[k] ?? '';
  const key = env('MAILCHIMP_API_KEY'), list = env('MAILCHIMP_AUDIENCE_ID');
  const dc = env('MAILCHIMP_SERVER_PREFIX') || key.split('-')[1];
  const replyTo = env('MAILCHIMP_REPLY_TO');
  if (!key || !list || !dc || !replyTo) throw new Error('Il manque MAILCHIMP_API_KEY, MAILCHIMP_AUDIENCE_ID ou MAILCHIMP_REPLY_TO.');
  const c = courriel(numero);
  const api = (p, method, body) => fetch(`https://${dc}.api.mailchimp.com/3.0${p}`, {
    method, headers: { Authorization: 'Basic ' + Buffer.from(`tcr:${key}`).toString('base64'), 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  }).then(async (r) => { const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(`Mailchimp ${r.status} : ${j.title ?? ''} ${j.detail ?? ''}`); return j; });
  const camp = await api('/campaigns', 'POST', {
    type: 'regular',
    recipients: { list_id: list },
    settings: { subject_line: c.sujet, preview_text: c.preheader ?? '', title: `Hebdo TCR #${c.numero} (${c.dimanche})`, from_name: env('MAILCHIMP_FROM_NAME') || 'TCR Cycling Club', reply_to: replyTo },
  });
  await api(`/campaigns/${camp.id}/content`, 'PUT', { html: c.html });
  return { campagne: camp.id, lien: `https://${dc}.admin.mailchimp.com/campaigns/edit?id=${camp.web_id}`, alertes: c.alertes };
}

// ---------- CLI ----------
const [cmd, ...args] = process.argv.slice(2);
const opt = (n) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : undefined; };
const dim = () => { const d = opt('dimanche') ?? prochainDimanche(); if (jourSemaine(d) !== 0) throw new Error(`${d} n'est pas un dimanche.`); return d; };
const sortie = (o) => console.log(JSON.stringify(o, (k, v) => (k === 'html' ? undefined : v), 2));
try {
  if (cmd === 'semaine') sortie(semaine(dim()));
  else if (cmd === 'squelette') sortie(squelette(dim()));
  else if (cmd === 'courriel') sortie(courriel(args[0] ?? semaine(dim()).numero));
  else if (cmd === 'mailchimp') sortie(await mailchimp(args[0] ?? semaine(dim()).numero));
  else { console.error('Usage : node scripts/hebdo.mjs semaine|squelette|courriel|mailchimp [numéro] [--dimanche AAAA-MM-JJ]'); process.exit(1); }
} catch (e) { console.error(`Erreur : ${e.message}`); process.exit(1); }
