import React, { useEffect, useRef } from 'react';
import type { CocheMio } from '../coches';
import { TOPE, nombreDe, type Fotos, type PropsEstudio } from './estudio.tipos';
export type { Fotos };
const html = require('../../assets/coches/estudio.html') as string | { uri: string };
export function Estudio({ glb, giro, alTerminar, alFallar }: PropsEstudio) {
  const f = useRef<HTMLIFrameElement>(null);
  useEffect(() => { const o = (e: MessageEvent) => { if (e.source !== f.current?.contentWindow) return; const d = JSON.parse(e.data as string) as { listo?: boolean; ok?: boolean; error?: string } & Fotos; if (d.listo) f.current!.contentWindow!.postMessage(JSON.stringify({ glb, giro }), '*'); else if (d.ok) alTerminar({ giros: d.giros, muestra: d.muestra }); else alFallar(d.error ?? 'el archivo no se entiende'); }; window.addEventListener('message', o); return () => window.removeEventListener('message', o); }, []);
  return <iframe ref={f} title="estudio" src={typeof html === 'string' ? html : html.uri} style={{ position: 'absolute', width: 2, height: 2, opacity: 0, border: 0 }} />;
}
export function eligeArchivo(): Promise<{ datos: string; nombre: string } | null> { return new Promise((ok, mal) => { const i = document.createElement('input'); i.type = 'file'; i.accept = '.glb'; i.id = 'elige-glb'; i.style.display = 'none'; document.body.append(i); i.onchange = async () => { const f = i.files?.[0]; i.remove(); if (!f) return ok(null); if (!/\.glb$/i.test(f.name)) return mal(new Error('Tiene que ser un archivo .glb')); if (f.size > TOPE) return mal(new Error('Pesa demasiado: el tope son 40 MB')); const b = new Uint8Array(await f.arrayBuffer()); let s = ''; for (let k = 0; k < b.length; k += 32768) s += String.fromCharCode(...b.subarray(k, k + 32768)); ok({ datos: btoa(s), nombre: nombreDe(f.name) }); }; i.click(); }); }
export async function guardaCoche(id: string, nombre: string, f: Fotos): Promise<CocheMio> { return { id, nombre, ...f }; }
export async function borraCoche(_id: string): Promise<void> { /* nada */ }
