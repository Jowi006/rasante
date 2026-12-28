// Salida y puesta del sol, para el modo noche. Error de un par de minutos, de sobra para esto.
export function esDeNoche(lat: number, lon: number, ms: number): boolean {
  const r = Math.PI / 180, dias = ms / 86400000 + 2440587.5 - 2451545, L = (280.46 + 0.9856474 * dias) % 360, g = (357.528 + 0.9856003 * dias) * r;
  const la = (L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * r, e = 23.439 * r, dec = Math.asin(Math.sin(e) * Math.sin(la)), ra = Math.atan2(Math.cos(e) * Math.sin(la), Math.cos(la));
  const gmst = (18.697374558 + 24.06570982441908 * dias) * 15 * r, H = gmst + lon * r - ra;
  return Math.asin(Math.sin(lat * r) * Math.sin(dec) + Math.cos(lat * r) * Math.cos(dec) * Math.cos(H)) / r < -2.5;
}
