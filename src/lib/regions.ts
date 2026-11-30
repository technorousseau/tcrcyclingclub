// Régions de provenance des visiteurs, pour personnaliser l'accueil.
// Partagé entre Keystatic (liste « Régions ciblées »), le schéma de contenu et /api/region/.
// Ne rien importer de Node ici : ce fichier est aussi chargé dans l'éditeur Keystatic.

export const REGIONS = {
  // Grandes zones (un trajet peut viser large)
  quebec: 'Tout le Québec',
  'hors-quebec': 'Hors Québec (tout le reste)',
  // Régions administratives du Québec
  'bas-saint-laurent': 'Bas-Saint-Laurent',
  'saguenay-lac-saint-jean': 'Saguenay–Lac-Saint-Jean',
  'capitale-nationale': 'Capitale-Nationale',
  mauricie: 'Mauricie',
  estrie: 'Estrie',
  montreal: 'Montréal',
  outaouais: 'Outaouais',
  'abitibi-temiscamingue': 'Abitibi-Témiscamingue',
  'cote-nord': 'Côte-Nord',
  'nord-du-quebec': 'Nord-du-Québec',
  'gaspesie-iles-de-la-madeleine': 'Gaspésie–Îles-de-la-Madeleine',
  'chaudiere-appalaches': 'Chaudière-Appalaches',
  laval: 'Laval',
  lanaudiere: 'Lanaudière',
  laurentides: 'Laurentides',
  monteregie: 'Montérégie',
  'centre-du-quebec': 'Centre-du-Québec',
  // Hors Québec
  ontario: 'Ontario',
  maritimes: 'Maritimes (N.-B., N.-É., Î.-P.-É., T.-N.-L.)',
  'reste-du-canada': 'Reste du Canada',
  'nord-est-americain': 'Nord-Est américain (Vermont, New York, Nouvelle-Angleterre)',
  'etats-unis': 'États-Unis (tous)',
  france: 'France',
  europe: 'Europe (toute)',
  ailleurs: 'Ailleurs dans le monde',
} as const;

export type Region = keyof typeof REGIONS;
export const REGION_CODES = Object.keys(REGIONS) as [Region, ...Region[]];

/** Point représentatif de chaque région du Québec (lat, lon), pour trouver la plus proche. */
const POINTS: [Region, number, number][] = [
  ['bas-saint-laurent', 48.2, -68.5],
  ['saguenay-lac-saint-jean', 48.45, -71.6],
  ['capitale-nationale', 46.85, -71.3],
  ['mauricie', 46.5, -72.75],
  ['estrie', 45.35, -71.9],
  ['montreal', 45.51, -73.6],
  ['outaouais', 45.6, -75.8],
  ['abitibi-temiscamingue', 48.2, -78.4],
  ['cote-nord', 49.7, -67.3],
  ['nord-du-quebec', 50.5, -75.5],
  ['gaspesie-iles-de-la-madeleine', 48.6, -65.3],
  ['chaudiere-appalaches', 46.3, -70.8],
  ['laval', 45.58, -73.72],
  ['lanaudiere', 45.95, -73.5],
  ['laurentides', 45.9, -74.15],
  ['monteregie', 45.45, -73.2],
  ['centre-du-quebec', 46.0, -72.3],
];

/** Villes courantes → région (prioritaire sur le point le plus proche, qui se trompe près des frontières). */
const VILLES: Record<string, Region> = {};
const add = (r: Region, villes: string) => villes.split(',').forEach((v) => (VILLES[norm(v)] = r));
function norm(s: string) {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z]+/g, ' ').trim();
}
add('montreal', 'Montreal,Montréal,Dorval,Pointe-Claire,Westmount,Kirkland,Dollard-des-Ormeaux,Beaconsfield,Mont-Royal,Côte-Saint-Luc,Lachine,LaSalle,Verdun,Anjou,Saint-Laurent,Montreal-Nord,Montréal-Est');
add('laval', 'Laval');
add('monteregie', 'Longueuil,Brossard,Saint-Lambert,Boucherville,Saint-Jean-sur-Richelieu,Saint-Hyacinthe,Châteauguay,Vaudreuil-Dorion,Salaberry-de-Valleyfield,Sorel-Tracy,Beloeil,Chambly,Saint-Bruno-de-Montarville,Candiac,La Prairie,Sainte-Julie,Varennes,Mont-Saint-Hilaire,Saint-Constant,Delson,Saint-Basile-le-Grand,Carignan,Marieville,Contrecoeur');
add('lanaudiere', 'Terrebonne,Repentigny,Mascouche,Joliette,L’Assomption,Lavaltrie,Berthierville,Saint-Lin-Laurentides');
add('laurentides', 'Saint-Jérôme,Mirabel,Blainville,Saint-Eustache,Boisbriand,Sainte-Thérèse,Mont-Tremblant,Sainte-Agathe-des-Monts,Deux-Montagnes,Rosemère,Lorraine,Prévost,Saint-Sauveur,Sainte-Adèle,Mont-Laurier');
add('capitale-nationale', 'Québec,Quebec,Quebec City,L’Ancienne-Lorette,Saint-Augustin-de-Desmaures,Baie-Saint-Paul,Stoneham,Lac-Delage,Lac-Beauport,Beauport,Charlesbourg,Sainte-Foy,Pont-Rouge,La Malbaie,Boischatel');
add('chaudiere-appalaches', 'Lévis,Levis,Saint-Georges,Thetford Mines,Sainte-Marie,Montmagny,Saint-Nicolas,Saint-Jean-Chrysostome');
add('mauricie', 'Trois-Rivières,Shawinigan,La Tuque,Louiseville');
add('centre-du-quebec', 'Drummondville,Victoriaville,Bécancour,Nicolet,Plessisville,Warwick');
add('estrie', 'Sherbrooke,Magog,Coaticook,Lac-Mégantic,Asbestos,Val-des-Sources,Windsor,North Hatley,Orford');
add('outaouais', 'Gatineau,Hull,Aylmer,Chelsea,Wakefield,Maniwaki');
add('saguenay-lac-saint-jean', 'Saguenay,Chicoutimi,Jonquière,Alma,Roberval,Dolbeau-Mistassini,La Baie');
add('bas-saint-laurent', 'Rimouski,Rivière-du-Loup,Matane,Amqui,Mont-Joli');
add('gaspesie-iles-de-la-madeleine', 'Gaspé,Carleton-sur-Mer,New Richmond,Chandler,Sainte-Anne-des-Monts,Les Îles-de-la-Madeleine');
add('cote-nord', 'Baie-Comeau,Sept-Îles,Port-Cartier,Forestville');
add('abitibi-temiscamingue', 'Rouyn-Noranda,Val-d’Or,Amos,La Sarre,Ville-Marie');
add('nord-du-quebec', 'Chibougamau,Chapais,Lebel-sur-Quévillon,Matagami');

const SUBDIVISIONS: Record<string, string> = {
  quebec: 'QC', ontario: 'ON', 'new brunswick': 'NB', 'nova scotia': 'NS', 'prince edward island': 'PE',
  'newfoundland and labrador': 'NL', vermont: 'VT', 'new york': 'NY', 'new hampshire': 'NH', maine: 'ME',
  massachusetts: 'MA', connecticut: 'CT', 'rhode island': 'RI',
};
const NORD_EST = new Set(['VT', 'NY', 'NH', 'ME', 'MA', 'CT', 'RI']);
const MARITIMES = new Set(['NB', 'NS', 'PE', 'NL']);

/** Ce que la base GeoIP sait d'une IP (sous-ensemble du format GeoLite2-City / DB-IP). */
export interface GeoInfo {
  country?: string; // code ISO, ex. CA
  continent?: string; // ex. EU, NA
  subdivision?: string; // code (QC) ou nom (Quebec)
  city?: string;
  lat?: number;
  lon?: number;
}

/**
 * Régions du visiteur, de la plus précise à la plus large.
 * Ex. Sherbrooke → ['estrie', 'quebec'] ; Burlington (VT) → ['nord-est-americain', 'etats-unis', 'hors-quebec'].
 * L'accueil prend le premier code pour lequel un trajet est ciblé.
 */
export function regionsFor(g: GeoInfo | null | undefined): Region[] {
  if (!g?.country) return [];
  const sub = g.subdivision ? (g.subdivision.length <= 3 ? g.subdivision.toUpperCase() : SUBDIVISIONS[norm(g.subdivision)]) : undefined;

  if (g.country === 'CA' && sub === 'QC') {
    const r = (g.city && VILLES[norm(g.city)]) || nearest(g.lat, g.lon);
    return r ? [r, 'quebec'] : ['quebec'];
  }
  const out: Region[] = [];
  if (g.country === 'CA') out.push(sub === 'ON' ? 'ontario' : sub && MARITIMES.has(sub) ? 'maritimes' : 'reste-du-canada');
  else if (g.country === 'US') { if (sub && NORD_EST.has(sub)) out.push('nord-est-americain'); out.push('etats-unis'); }
  else if (g.country === 'FR') out.push('france', 'europe');
  else if (g.continent === 'EU') out.push('europe');
  else out.push('ailleurs');
  out.push('hors-quebec');
  return out;
}

function nearest(lat?: number, lon?: number): Region | undefined {
  if (typeof lat !== 'number' || typeof lon !== 'number') return undefined;
  let best: Region | undefined;
  let bestD = Infinity;
  const k = Math.cos((lat * Math.PI) / 180);
  for (const [r, la, lo] of POINTS) {
    const d = (la - lat) ** 2 + ((lo - lon) * k) ** 2;
    if (d < bestD) { bestD = d; best = r; }
  }
  return best;
}
