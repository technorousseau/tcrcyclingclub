import type { APIRoute } from 'astro';
import { regionsDuVisiteur } from '../../lib/geo';

export const prerender = false;

// Renvoie seulement des codes de région (ex. ["estrie","quebec"]), jamais l'IP ni la ville.
// Caddy remplace X-Forwarded-For par l'IP réelle du client (il ignore celle envoyée par le navigateur).
export const GET: APIRoute = async ({ request, clientAddress }) => {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0].trim() || clientAddress;
  const regions = await regionsDuVisiteur(ip).catch(() => []);
  return new Response(JSON.stringify({ regions }), {
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex' },
  });
};
