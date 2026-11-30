// Géolocalisation approximative du visiteur (côté serveur seulement).
// L'IP sert uniquement à une recherche en mémoire dans une base GeoLite2 locale :
// elle n'est ni enregistrée, ni journalisée, ni envoyée à un tiers.
import maxmind, { type CityResponse, type Reader } from 'maxmind';
import { regionsFor, type Region } from './regions';

const DB = process.env.GEOIP_DB || '/geoip/GeoLite2-City.mmdb';
const RELIRE_APRES_MS = 12 * 3600 * 1000; // la base est rafraîchie chaque semaine par le service « geoip »

let lecteur: Promise<Reader<CityResponse> | null> | undefined;
let ouvertLe = 0;

function base() {
  if (!lecteur || Date.now() - ouvertLe > RELIRE_APRES_MS) {
    ouvertLe = Date.now();
    lecteur = maxmind.open<CityResponse>(DB).catch(() => null);
  }
  return lecteur;
}

export async function regionsDuVisiteur(ip: string | null | undefined): Promise<Region[]> {
  if (!ip || !maxmind.validate(ip)) return [];
  const r = (await base())?.get(ip);
  if (!r) return [];
  return regionsFor({
    country: r.country?.iso_code,
    continent: r.continent?.code,
    subdivision: r.subdivisions?.[0]?.iso_code ?? r.subdivisions?.[0]?.names?.en,
    city: r.city?.names?.fr ?? r.city?.names?.en,
    lat: r.location?.latitude,
    lon: r.location?.longitude,
  });
}
