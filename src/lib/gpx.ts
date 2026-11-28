import fs from 'node:fs';
import path from 'node:path';

export interface RouteStats {
  distanceKm: number;
  gainM: number;
  minEle: number;
  maxEle: number;
  start?: { lat: number; lon: number };
  /** Profil simplifié : [km, altitude] */
  profile: [number, number][];
  /** Tracé simplifié pour la carte : [lat, lon] */
  track: [number, number][];
}

const cache = new Map<string, RouteStats | null>();

function haversine(a: [number, number], b: [number, number]) {
  const R = 6371e3, toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b[0] - a[0]), dLon = toRad(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a[0])) * Math.cos(toRad(b[0])) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Lit un GPX servi depuis /public et calcule distance, D+ et profil au moment du build. */
export function readGpx(publicPath?: string): RouteStats | null {
  if (!publicPath) return null;
  if (cache.has(publicPath)) return cache.get(publicPath)!;
  const file = path.join(process.cwd(), 'public', publicPath.replace(/^\//, ''));
  if (!fs.existsSync(file)) { cache.set(publicPath, null); return null; }
  const xml = fs.readFileSync(file, 'utf8');
  const pts: { lat: number; lon: number; ele: number }[] = [];
  const re = /<(?:trkpt|rtept)\s+([^>]*?)\/?>([\s\S]*?)(?:<\/(?:trkpt|rtept)>|(?=<(?:trkpt|rtept)\s))/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(xml))) {
    const lat = parseFloat((m[1].match(/lat="([-\d.]+)"/) || [])[1]);
    const lon = parseFloat((m[1].match(/lon="([-\d.]+)"/) || [])[1]);
    const ele = parseFloat((m[2].match(/<ele>([-\d.]+)<\/ele>/) || [])[1] ?? 'NaN');
    if (!Number.isNaN(lat) && !Number.isNaN(lon)) pts.push({ lat, lon, ele });
  }
  if (pts.length < 2) { cache.set(publicPath, null); return null; }

  // Lissage de l'altitude (moyenne mobile) pour éviter de gonfler le D+.
  const raw = pts.map((p) => p.ele);
  const hasEle = raw.some((e) => !Number.isNaN(e));
  const smooth = raw.map((_, i) => {
    const w = raw.slice(Math.max(0, i - 3), i + 4).filter((e) => !Number.isNaN(e));
    return w.length ? w.reduce((s, e) => s + e, 0) / w.length : 0;
  });

  let dist = 0, gain = 0;
  const cum: number[] = [0];
  for (let i = 1; i < pts.length; i++) {
    dist += haversine([pts[i - 1].lat, pts[i - 1].lon], [pts[i].lat, pts[i].lon]);
    cum.push(dist);
    const d = smooth[i] - smooth[i - 1];
    if (d > 0) gain += d;
  }
  const N = 120;
  const profile: [number, number][] = [];
  const track: [number, number][] = [];
  for (let k = 0; k <= N; k++) {
    const i = Math.round((k / N) * (pts.length - 1));
    profile.push([+(cum[i] / 1000).toFixed(2), Math.round(smooth[i])]);
  }
  const step = Math.max(1, Math.floor(pts.length / 400));
  for (let i = 0; i < pts.length; i += step) track.push([+pts[i].lat.toFixed(5), +pts[i].lon.toFixed(5)]);

  const eles = smooth.filter((e) => e !== 0);
  const stats: RouteStats = {
    distanceKm: +(dist / 1000).toFixed(1),
    gainM: hasEle ? Math.round(gain) : 0,
    minEle: hasEle ? Math.round(Math.min(...eles)) : 0,
    maxEle: hasEle ? Math.round(Math.max(...eles)) : 0,
    start: { lat: pts[0].lat, lon: pts[0].lon },
    profile,
    track,
  };
  cache.set(publicPath, stats);
  return stats;
}

/** Chemin SVG d'aire pour un profil d'élévation, dans une boîte w × h. */
export function profilePath(profile: [number, number][], w: number, h: number, pad = 4) {
  if (!profile.length) return '';
  const maxKm = profile[profile.length - 1][0] || 1;
  const eles = profile.map((p) => p[1]);
  const lo = Math.min(...eles), hi = Math.max(...eles);
  const span = Math.max(hi - lo, 40);
  const pts = profile.map(([km, e]) => [(km / maxKm) * w, h - pad - ((e - lo) / span) * (h - pad * 2)]);
  return `M0 ${h} ` + pts.map(([x, y]) => `L${x.toFixed(1)} ${y.toFixed(1)}`).join(' ') + ` L${w} ${h} Z`;
}
