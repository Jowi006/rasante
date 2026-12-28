import type { Curva, Dureza, LatLon } from './tipos.ts';
// Saca las curvas de la forma de la carretera. Los numeros que deciden todo estan juntos aqui arriba.
export const REGLAS = {
  paso: 5,                 // cada cuantos metros se mira la carretera
  suavizado: 9,            // metros: quita los picos del dibujo del mapa sin comerse las curvas
  radioMaximo: 340,        // mas abierto que esto es recta
  dureza: [[22, 1], [38, 2], [65, 3], [110, 4], [190, 5], [340, 6]] as [number, Dureza][],
  giroMinimo: 13,          // grados: con menos no se canta
  separacion: 20,          // metros: dos trozos hacia el mismo lado mas juntos que esto son la misma curva
  sostenido: 20,           // metros que tiene que durar el radio para contar
  trazada: 0.8,            // metros: con poco giro, la curva real es mas suave que su radio
  larga: 130, largaCerrada: [95, 90] as [number, number], corta: 35,
  cambioDeForma: 1.7, minimoParaForma: 60,
  horquilla: [140, 26] as [number, number],
};
const RT = 6371008.8, RAD = Math.PI / 180;

export function curvasDe(puntos: LatLon[], desplazamiento = 0): Curva[] {
  const G = REGLAS, D = G.paso; if (puntos.length < 3) return [];
  // 1. a metros, tomando como origen un punto cercano cada vez para no deformar rutas largas
  const X: number[] = [0], Y: number[] = [0];
  for (let i = 1; i < puntos.length; i++) {
    const a = puntos[i - 1]!, b = puntos[i]!;
    X.push(X[i - 1]! + RT * (b[1] - a[1]) * RAD * Math.cos(((a[0] + b[0]) / 2) * RAD)); Y.push(Y[i - 1]! + RT * (b[0] - a[0]) * RAD);
  }
  // 2. un punto cada D metros
  const x: number[] = [X[0]!], y: number[] = [Y[0]!]; let resto = 0;
  for (let i = 1; i < X.length; i++) {
    const dx = X[i]! - X[i - 1]!, dy = Y[i]! - Y[i - 1]!, L = Math.hypot(dx, dy); if (!L) continue;
    let t = D - resto; while (t <= L) { x.push(X[i - 1]! + (dx * t) / L); y.push(Y[i - 1]! + (dy * t) / L); t += D; }
    resto = L - (t - D);
  }
  const N = x.length; if (N < 8) return [];
  // 3. suavizado (campana)
  const s = G.suavizado / D, h = Math.ceil(s * 3), w: number[] = []; for (let k = 0; k <= h; k++) w.push(Math.exp((-k * k) / 2 / s / s));
  const suave = (v: number[]) => v.map((_, i) => { const m = Math.min(h, i, N - 1 - i); let a = v[i]! * w[0]!, t = w[0]!; for (let k = 1; k <= m; k++) { a += (v[i - k]! + v[i + k]!) * w[k]!; t += 2 * w[k]!; } return a / t; });
  const sx = suave(x), sy = suave(y);
  // 4. curvatura con signo (+ derecha), promediada en 15 m
  const rum: number[] = []; for (let i = 0; i < N - 1; i++) rum.push(Math.atan2(sx[i + 1]! - sx[i]!, sy[i + 1]! - sy[i]!));
  const k: number[] = [0]; for (let i = 1; i < N - 1; i++) { const d = rum[i]! - rum[i - 1]!; k.push(Math.atan2(Math.sin(d), Math.cos(d)) / D); } k.push(0);
  const ks = k.map((_, i) => (i === 0 ? (k[0]! + k[1]!) / 2 : i === N - 1 ? (k[i]! + k[i - 1]!) / 2 : (k[i - 1]! + k[i]! + k[i + 1]!) / 3));
  // 5. trozos seguidos hacia el mismo lado
  const U = 1 / G.radioMaximo; type S = { s: number; a: number; b: number }; const seg: S[] = []; let c: S | null = null;
  ks.forEach((v, i) => { const sg = Math.abs(v) >= U ? Math.sign(v) : 0; if (c && sg === c.s) c.b = i; else if (sg) { c = { s: sg, a: i, b: i }; seg.push(c); } else c = null; });
  const junto: S[] = []; for (const g of seg) { const u = junto[junto.length - 1]; if (u && u.s === g.s && (g.a - u.b) * D <= G.separacion) u.b = g.b; else junto.push({ ...g }); }
  // 6. cada trozo, una curva
  const out: Curva[] = [], media = (a: number[]) => a.reduce((p, q) => p + q, 0) / a.length;
  for (const g of junto) {
    const kk = ks.slice(g.a, g.b + 1).map(Math.abs), ang = kk.reduce((p, q) => p + q, 0) * D, largo = kk.length * D, grados = ang / RAD;
    if (grados < G.giroMinimo) continue;
    const n = Math.min(Math.round(G.sostenido / D), kk.length); let mx = 0; for (let i = 0; i + n <= kk.length; i++) mx = Math.max(mx, media(kk.slice(i, i + n)));
    let r = 1 / mx; const q = Math.cos(ang / 2); if (grados < 160) r += (G.trazada * q) / (1 - q);
    const dz = G.dureza.find(([l]) => r < l)?.[1]; if (!dz) continue;
    const t = Math.max(3, Math.floor(kk.length / 3)), ini = media(kk.slice(1, 1 + t)), fin = media(kk.slice(-1 - t, -1));
    const forma = largo >= G.minimoParaForma && dz < 6 ? (fin > ini * G.cambioDeForma ? 'cierra' : ini > fin * G.cambioDeForma ? 'abre' : '') : '';
    const horquilla = grados > G.horquilla[0] && 1 / mx < G.horquilla[1];
    out.push({ lado: g.s > 0 ? 'derecha' : 'izquierda', n: horquilla ? 1 : dz, ini: desplazamiento + g.a * D, fin: desplazamiento + (g.b + 1) * D, angulo: Math.round(grados), radio: Math.round(1 / mx),
      forma, horquilla, larga: !horquilla && (largo >= G.larga || (grados > G.largaCerrada[0] && largo >= G.largaCerrada[1])), corta: largo <= G.corta && dz <= 4 });
  }
  return out;
}
/** Cuanto se disfruta una ruta: las curvas medias (3 y 4) cuentan mas que las horquillas y que las casi rectas. */
export const gusto = (c: Curva[]): number => c.reduce((s, k) => s + [0, 1.2, 1.7, 2.2, 1.8, 0.9, 0.3][k.n]!, 0);
