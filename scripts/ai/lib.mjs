import Anthropic from '@anthropic-ai/sdk';
import fs from 'node:fs';

export const client = new Anthropic(); // lit ANTHROPIC_API_KEY
export const MODEL = 'claude-opus-5-5';

export function splitFrontmatter(src) {
  const m = src.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  return m ? { front: m[1], body: m[2] } : { front: '', body: src };
}

/** Un appel à Claude, en streaming, avec repli automatique en cas de refus. Retourne le texte. */
export async function ask({ system, prompt, effort = 'medium', maxTokens = 64000 }) {
  const stream = client.beta.messages.stream({
    model: MODEL,
    max_tokens: maxTokens,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: { effort },
    system,
    messages: [{ role: 'user', content: prompt }],
  });
  const msg = await stream.finalMessage();
  if (msg.stop_reason === 'refusal') throw new Error(`Refus du modèle (${msg.stop_details?.category ?? 'inconnu'})`);
  if (msg.stop_reason === 'max_tokens') throw new Error('Réponse tronquée (max_tokens)');
  return msg.content.filter((b) => b.type === 'text').map((b) => b.text).join('').trim();
}

export function listFiles(args, dir = 'src/content/articles') {
  const files = args.filter((a) => !a.startsWith('--'));
  if (files.length) return files;
  return fs.readdirSync(dir).filter((f) => f.endsWith('.mdoc')).map((f) => `${dir}/${f}`);
}
