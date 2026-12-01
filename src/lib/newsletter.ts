import { createHash } from 'node:crypto';

/**
 * Inscription à l'infolettre, indépendante du fournisseur.
 * NEWSLETTER_PROVIDER=mailchimp (défaut) ou listmonk. Changer de fournisseur = changer les variables d'environnement.
 */
export interface Signup { email: string; source: string; ip?: string }
export interface Result { ok: boolean; status: number; message: string }

const env = (k: string) => process.env[k] ?? '';

async function mailchimp({ email, source, ip }: Signup): Promise<Result> {
  const key = env('MAILCHIMP_API_KEY');
  const dc = env('MAILCHIMP_SERVER_PREFIX') || key.split('-')[1];
  const list = env('MAILCHIMP_AUDIENCE_ID');
  if (!key || !dc || !list) return { ok: false, status: 500, message: "L'infolettre n'est pas encore configurée." };
  const hash = createHash('md5').update(email.toLowerCase()).digest('hex');
  const auth = 'Basic ' + Buffer.from(`tcr:${key}`).toString('base64');
  const base = `https://${dc}.api.mailchimp.com/3.0/lists/${list}/members/${hash}`;
  // status_if_new = pending : Mailchimp envoie le courriel de double confirmation (preuve de consentement).
  const res = await fetch(base, {
    method: 'PUT',
    headers: { Authorization: auth, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email_address: email, status_if_new: 'pending', ip_signup: ip, timestamp_signup: new Date().toISOString().slice(0, 19).replace('T', ' '), language: 'fr' }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    console.error('[mailchimp]', res.status, (err as any).title, (err as any).detail);
    return { ok: false, status: 502, message: "Oups, l'inscription n'a pas fonctionné. Réessaie dans un instant." };
  }
  const member = await res.json();
  // Ancien abonné désabonné (ou importé « unsubscribed ») qui revient : PUT ne change pas son statut.
  // On le remet en « pending » pour que Mailchimp renvoie le courriel de double confirmation.
  if (member.status === 'unsubscribed') {
    await fetch(base, {
      method: 'PATCH',
      headers: { Authorization: auth, 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'pending', ip_signup: ip, timestamp_signup: new Date().toISOString().slice(0, 19).replace('T', ' ') }),
    }).then((r) => { if (!r.ok) console.error('[mailchimp] réabonnement', r.status); }).catch(() => {});
  }
  await fetch(`${base}/tags`, {
    method: 'POST',
    headers: { Authorization: auth, 'Content-Type': 'application/json' },
    body: JSON.stringify({ tags: [{ name: 'site-web', status: 'active' }, { name: `source:${source}`, status: 'active' }] }),
  }).catch(() => {});
  if (member.status === 'subscribed') return { ok: true, status: 200, message: 'Tu fais déjà partie du peloton. Merci!' };
  return { ok: true, status: 200, message: 'Presque! Clique sur le lien de confirmation dans ta boîte courriel.' };
}

async function listmonk({ email, source }: Signup): Promise<Result> {
  const url = env('LISTMONK_URL'), user = env('LISTMONK_USER'), token = env('LISTMONK_TOKEN');
  const lists = env('LISTMONK_LIST_IDS').split(',').map(Number).filter(Boolean);
  if (!url || !user || !token || !lists.length) return { ok: false, status: 500, message: "L'infolettre n'est pas encore configurée." };
  const res = await fetch(`${url}/api/subscribers`, {
    method: 'POST',
    headers: { Authorization: `token ${user}:${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, name: email.split('@')[0], status: 'enabled', lists, preconfirm_subscriptions: false, attribs: { source, consent_at: new Date().toISOString() } }),
  });
  if (res.status === 409) return { ok: true, status: 200, message: 'Tu fais déjà partie du peloton. Merci!' };
  if (!res.ok) return { ok: false, status: 502, message: "Oups, l'inscription n'a pas fonctionné. Réessaie dans un instant." };
  return { ok: true, status: 200, message: 'Presque! Clique sur le lien de confirmation dans ta boîte courriel.' };
}

export function subscribe(s: Signup) {
  return (env('NEWSLETTER_PROVIDER') || 'mailchimp') === 'listmonk' ? listmonk(s) : mailchimp(s);
}
