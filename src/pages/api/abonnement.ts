import type { APIRoute } from 'astro';
import { subscribe } from '../../lib/newsletter';

export const prerender = false;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const POST: APIRoute = async ({ request, clientAddress, redirect }) => {
  const form = await request.formData();
  const wantsJson = (request.headers.get('accept') ?? '').includes('application/json');
  const reply = (status: number, message: string) =>
    wantsJson ? new Response(JSON.stringify({ message }), { status, headers: { 'Content-Type': 'application/json' } }) : redirect(status < 300 ? '/infolettre/merci/' : '/infolettre/erreur/', 303);

  if (form.get('site_web')) return reply(200, 'Merci!'); // pot de miel anti-robots
  const email = String(form.get('email') ?? '').trim();
  if (!EMAIL.test(email)) return reply(400, 'Ce courriel ne semble pas valide.');
  if (form.get('consent') !== 'oui') return reply(400, 'Coche la case de consentement pour t’abonner.');
  const source = String(form.get('source') ?? 'site').slice(0, 40).replace(/[^a-z0-9-]/gi, '');
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0].trim() || clientAddress;

  const r = await subscribe({ email, source, ip });
  return reply(r.status, r.message);
};
