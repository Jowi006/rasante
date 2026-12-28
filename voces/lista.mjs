// Escribe frases.csv: todo lo que tiene que decir un paquete de voz grabado. Sale del mismo catalogo que usa la aplicacion.
//   node voces/lista.mjs
import fs from 'node:fs'; import path from 'node:path';
import { CATALOGO } from '../app/src/nucleo/frases.ts';
const AQUI = import.meta.dirname;
/** Como se dice cada frase. `antes` y `despues` son contexto para la voz: no se graban, pero hacen que la frase suene a mitad de una nota y no a final de telediario. */
export function tono(id) {
  if (id.startsWith('serio_')) return { tono: 'serio y tranquilo', firmeza: 0.65 };
  if (id.startsWith('animado_')) return { tono: 'alegre, con energía, sin gritar', firmeza: 0.4 };
  if (id.startsWith('broma_')) return { tono: 'guasón y exagerado, aguantando la risa', firmeza: 0.25 };
  if (id.startsWith('gracioso_')) return { tono: 'socarrón, con media sonrisa', firmeza: 0.35 };
  if (/^m\d/.test(id)) return { tono: 'dato seco, sin entonar el final', firmeza: 0.7, despues: ' Derecha cuatro.' };
  if (/^en\d/.test(id)) return { tono: 'claro, dejando la frase abierta', firmeza: 0.65, despues: ' gira a la derecha.' };
  if (/^c[di][\dh]/.test(id)) return { tono: 'firme y rápido, como leyendo una nota', firmeza: 0.7, antes: 'Cien. ', despues: ', larga.' };
  if (/^y[di][\dh]/.test(id)) return { tono: 'enlazado con la nota anterior', firmeza: 0.7, antes: 'Derecha cuatro ', despues: '.' };
  if (['larga', 'corta', 'abre', 'cierra'].includes(id)) return { tono: 'añadido breve a la nota', firmeza: 0.7, antes: 'Derecha cuatro, ', despues: '.' };
  if (id === 'cruce' || id === 'rot0') return { tono: 'aviso: más marcado que una curva', firmeza: 0.55 };
  if (id.startsWith('ahora')) return { tono: 'inmediato y claro', firmeza: 0.55 };
  if (id === 'hacia') return { tono: 'neutro, abierto: detrás va el nombre de una calle', firmeza: 0.7, antes: 'Gira a la derecha ', despues: ' la calle Mayor.' };
  return { tono: 'claro y tranquilo', firmeza: 0.65 };
}
export const FRASES = Object.entries(CATALOGO).map(([id, texto]) => ({ id, texto, ...tono(id), letras: texto.length }));
export const TOTAL = FRASES.reduce((s, f) => s + f.letras, 0);
if (process.argv[1] && path.resolve(process.argv[1]) === path.join(AQUI, 'lista.mjs')) {
  const q = (s) => `"${String(s).replaceAll('"', '""')}"`;
  fs.writeFileSync(path.join(AQUI, 'frases.csv'), '\ufeffarchivo;frase;tono;caracteres\n' + FRASES.map((f) => [`${f.id}.wav`, q(f.texto), q(f.tono), f.letras].join(';')).join('\n') + `\nTOTAL;${FRASES.length} frases;;${TOTAL}\n`);
  console.log(`${FRASES.length} frases, ${TOTAL} caracteres por voz`);
}
