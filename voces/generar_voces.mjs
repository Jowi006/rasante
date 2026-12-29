// Graba un paquete de voz con ElevenLabs. Sin --gastar no gasta nada: solo dice que haria y cuanto cuesta.
//   node voces/generar_voces.mjs --lista                                              voces de tu cuenta
//   node voces/generar_voces.mjs --voz <id> --carpeta marta --nombre Marta            calcula el coste y se para
//   node voces/generar_voces.mjs --voz <id> --carpeta marta --nombre Marta --gastar 2184     graba (el numero tiene que ser el coste exacto)
//   otras opciones: --caracter "tranquila"  --modelo eleven_v4  --solo cd1,ci1 (repite esas aunque existan)  --quitar marta
// La clave se lee de voces/clave.txt. No se escribe en pantalla, ni en los errores, ni se guarda en ningun otro sitio.
import fs from 'node:fs'; import path from 'node:path'; import { FRASES } from './lista.mjs';
const AQUI = import.meta.dirname, DEST = path.join(AQUI, '../app/assets/voces'), IND = path.join(AQUI, '../app/src/voces/indice.ts');
const arg = (n) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? undefined : process.argv[i + 1]?.startsWith('--') ? '' : process.argv[i + 1] ?? ''; };
const sal = (t, c = 1) => { console.log(t); process.exit(c); };
const API = /^http:\/\/127\.0\.0\.1:\d+$/.test(process.env.RASANTE_ELEVEN_PRUEBA ?? '') ? process.env.RASANTE_ELEVEN_PRUEBA : 'https://api.elevenlabs.io';
/** Creditos por letra, segun la web oficial en diciembre de 2026. */
const PRECIO = { eleven_multilingual_v2: 1, eleven_v3: 1, eleven_v4: 1, eleven_v4_turbo: 0.5, eleven_flash_v2_5: 0.5 };

function indice() {
  const l = fs.existsSync(DEST) ? fs.readdirSync(DEST).filter((d) => fs.existsSync(path.join(DEST, d, 'voz.json'))).sort() : [];
  const uno = (d) => { const v = JSON.parse(fs.readFileSync(path.join(DEST, d, 'voz.json'), 'utf8')), ext = (f) => ['wav', 'mp3'].find((x) => fs.existsSync(path.join(DEST, d, `${f.id}.${x}`))), fs_ = FRASES.filter(ext);
    return `  ${JSON.stringify(d)}: { nombre: ${JSON.stringify(v.nombre)}, caracter: ${JSON.stringify(v.caracter)},${v.segundos ? ` segundos: ${JSON.stringify(v.segundos)},` : ''} piezas: {\n${fs_.map((f) => `    ${f.id}: require('../../assets/voces/${d}/${f.id}.${ext(f)}'),`).join('\n')}\n  } },`; };
  fs.writeFileSync(IND, `// Lo escribe voces/generar_voces.mjs. No tocar a mano.\nimport type { Paquete } from './index';\nexport const INDICE: Record<string, Paquete> = {\n${l.map(uno).join('\n')}${l.length ? '\n' : ''}};\n`);
}
/** Quita el silencio de los lados e iguala el volumen, para que las piezas encajen una detras de otra. */
export function recorta(pcm, hz = 24000) {
  const a = new Int16Array(pcm.buffer, pcm.byteOffset, pcm.byteLength >> 1); let max = 1; for (const v of a) max = Math.max(max, Math.abs(v));
  const w = Math.round(hz * 0.01), alto = (k) => { let s = 0; for (let i = k; i < Math.min(a.length, k + w); i++) s += a[i] * a[i]; return Math.sqrt(s / w) > max * 0.02; };
  let i = 0, j = a.length - w; while (i < j && !alto(i)) i += w; while (j > i && !alto(j)) j -= w;
  i = Math.max(0, i - Math.round(hz * 0.02)); j = Math.min(a.length, j + w + Math.round(hz * 0.05)); const n = j - i, g = Math.min(4, 26000 / max), o = Buffer.alloc(44 + n * 2), f = Math.round(hz * 0.008);
  o.write('RIFF', 0); o.writeUInt32LE(36 + n * 2, 4); o.write('WAVEfmt ', 8); o.writeUInt32LE(16, 16); o.writeUInt16LE(1, 20); o.writeUInt16LE(1, 22); o.writeUInt32LE(hz, 24); o.writeUInt32LE(hz * 2, 28); o.writeUInt16LE(2, 32); o.writeUInt16LE(16, 34); o.write('data', 36); o.writeUInt32LE(n * 2, 40);
  for (let k = 0; k < n; k++) o.writeInt16LE(Math.round(a[i + k] * g * Math.min(1, k / f, (n - 1 - k) / f)), 44 + k * 2); return o;
}

if (arg('indice') !== undefined) { indice(); sal('Lista de voces al dia.', 0); }   // tras voces_libres.py
if (arg('quitar')) { const d = arg('quitar'); if (!/^[a-z0-9-]+$/.test(d)) sal('Nombre de carpeta no válido.'); fs.rmSync(path.join(DEST, d), { recursive: true, force: true }); indice(); sal(`Voz ${d} quitada.`, 0); }
const FC = path.join(AQUI, 'clave.txt'); if (!fs.existsSync(FC)) sal('Falta voces/clave.txt. Copia clave.ejemplo.txt con ese nombre y pega dentro tu clave de ElevenLabs. No la pegues nunca en el chat.');
const FT = fs.readFileSync(FC, 'utf8'), clave = FT.match(/sk_[A-Za-z0-9]{20,}/)?.[0] ?? FT.split(/\r?\n/).map((x) => x.trim()).find((x) => x && !x.startsWith('#') && !/AQUI/.test(x)); if (!clave)   // vale aunque la pegue en otra linea
  sal('voces/clave.txt está sin rellenar.');
const limpio = (t) => String(t).replaceAll(clave, '(clave)').slice(0, 400);
async function pide(ruta, op = {}) { const r = await fetch(API + ruta, { ...op, headers: { 'xi-api-key': clave, 'Content-Type': 'application/json' } }); if (r.ok) return r; const t = limpio(await r.text().catch(() => '')); const e = new Error(r.status === 401 ? `ElevenLabs no acepta la clave o le falta un permiso. ${t}` : r.status === 402 || /library|paid_plan/i.test(t) ? `Esa voz es de la biblioteca y el plan gratis no deja usarla desde un programa. Crea una voz propia en «Voice Design». ${t}` : `ElevenLabs responde ${r.status}. ${t}`); e.estado = r.status; throw e; }

try {
  if (arg('lista') !== undefined) { const { voices } = await (await pide('/v1/voices')).json(); for (const v of voices) console.log(`${v.voice_id}  ${v.name}  (${v.category}${v.labels?.accent ? `, ${v.labels.accent}` : ''})`); sal(voices.length ? '' : 'No hay voces en tu cuenta. Crea una en ElevenLabs, en «Voice Design».', 0); }
  const voz = arg('voz'), carpeta = arg('carpeta'), modelo = arg('modelo') || 'eleven_multilingual_v2'; if (!voz || !/^[A-Za-z0-9]+$/.test(voz)) sal('Falta --voz. Con --lista salen las de tu cuenta.'); if (!carpeta || !/^[a-z0-9-]+$/.test(carpeta)) sal('Falta --carpeta: una palabra en minúsculas, sin acentos.'); if (!PRECIO[modelo]) sal(`No conozco el precio de ${modelo}. Compruébalo en la web oficial antes de usarlo.`);
  const D = path.join(DEST, carpeta), solo = arg('solo')?.split(',').filter(Boolean), faltan = FRASES.filter((f) => (solo ? solo.includes(f.id) : !fs.existsSync(path.join(D, `${f.id}.wav`)))), coste = faltan.reduce((s, f) => s + Math.ceil(f.letras * PRECIO[modelo]), 0);
  if (!faltan.length) { indice(); sal('Esa voz ya está completa.', 0); }
  let quedan = null; try { const s = await (await pide('/v1/user/subscription')).json(); quedan = s.character_limit - s.character_count; } catch (e) { console.log('No he podido ver tus créditos:', e.message); }
  console.log(`${faltan.length} frases por grabar con ${modelo}.\nCoste: ${coste} créditos.${quedan === null ? '' : `\nTe quedan: ${quedan}.`}`);
  if (quedan !== null && quedan < coste) sal('No llegan los créditos. No he gastado nada.');
  if (Number(arg('gastar')) !== coste) sal(`No he gastado nada. Para grabar, con permiso, añade: --gastar ${coste}`, arg('gastar') === undefined ? 0 : 1);
  fs.mkdirSync(D, { recursive: true }); fs.writeFileSync(path.join(D, 'voz.json'), JSON.stringify({ nombre: arg('nombre') || carpeta, caracter: arg('caracter') || 'grabada', modelo }, null, 1)); let n = 0;
  for (const f of faltan) {
    for (let vez = 1; ; vez++) try {
      const r = await pide(`/v1/text-to-speech/${voz}?output_format=pcm_24000`, { method: 'POST', body: JSON.stringify({ text: f.texto, model_id: modelo, ...(modelo === 'eleven_multilingual_v2' ? {} : { language_code: 'es' }), ...(f.antes ? { previous_text: f.antes } : {}), ...(f.despues ? { next_text: f.despues } : {}), voice_settings: { stability: f.firmeza, similarity_boost: 0.8, style: 0, use_speaker_boost: true } }) });
      const b = Buffer.from(await r.arrayBuffer()); if (b.length < 4000) throw new Error(`${f.id}: ha llegado vacía`); fs.writeFileSync(path.join(D, `${f.id}.wav`), recorta(b)); break;
    } catch (e) { if ((e.estado === 429 || e.estado >= 500) && vez < 4) { await new Promise((k) => setTimeout(k, vez * 3000)); continue; } indice(); throw new Error(`Me paro en «${f.texto}», con ${n} grabadas. Lo hecho está guardado; al repetir sigue por donde iba. ${e.message}`); }
    if (++n % 20 === 0) console.log(`${n} de ${faltan.length}`);
  }
  indice(); console.log(`Lista: ${n} frases en app/assets/voces/${carpeta}.`);
} catch (e) { sal(limpio(e.message)); }
