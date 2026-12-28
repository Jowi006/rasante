import React, { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { WebView } from 'react-native-webview';
import * as Selector from 'expo-document-picker';
import { Asset } from 'expo-asset';
import { Directory, File, Paths } from 'expo-file-system';
import type { CocheMio } from '../coches';
import { TOPE, nombreDe, type Fotos, type PropsEstudio } from './estudio.tipos';
export type { Fotos };
// El estudio (assets/coches/estudio.html) hace las fotos del modelo dentro de una pagina oculta, sin internet.
export function Estudio({ glb, giro, alTerminar, alFallar }: PropsEstudio) {
  const w = useRef<WebView<object>>(null), [html, ponHtml] = useState<string | null>(null);
  useEffect(() => { void (async () => ponHtml(await new File((await Asset.fromModule(require('../../assets/coches/estudio.html') as number).downloadAsync()).localUri!).text()))(); const t = setTimeout(() => alFallar('tarda demasiado, prueba con uno más sencillo'), 90000); return () => clearTimeout(t); }, []);
  return html ? <View pointerEvents="none" style={{ position: 'absolute', width: 2, height: 2, opacity: 0.01 }}><WebView<object> ref={w} originWhitelist={['*']} source={{ html }} javaScriptEnabled onMessage={(e) => { const d = JSON.parse(e.nativeEvent.data) as { listo?: boolean; ok?: boolean; error?: string } & Fotos; if (d.listo) w.current?.injectJavaScript(`window.dispatchEvent(new MessageEvent('message',{data:${JSON.stringify(JSON.stringify({ glb, giro }))}}));true;`); else if (d.ok) alTerminar({ giros: d.giros, muestra: d.muestra }); else alFallar(d.error ?? 'el archivo no se entiende'); }} /></View> : null;
}
export async function eligeArchivo(): Promise<{ datos: string; nombre: string } | null> { const r = await Selector.getDocumentAsync({ type: ['model/gltf-binary', 'application/octet-stream', '*/*'], copyToCacheDirectory: true }); if (r.canceled) return null; const a = r.assets[0]!; if (!/\.glb$/i.test(a.name)) throw new Error('Tiene que ser un archivo .glb'); if ((a.size ?? 0) > TOPE) throw new Error('Pesa demasiado: el tope son 40 MB'); return { datos: await new File(a.uri).base64(), nombre: nombreDe(a.name) }; }
export async function guardaCoche(id: string, nombre: string, f: Fotos): Promise<CocheMio> { const d = new Directory(Paths.document, 'coches', id); d.create({ intermediates: true, idempotent: true }); const g = (n: string, u: string) => { const x = new File(d, `${n}.png`); x.write(Uint8Array.from(atob(u.split(',')[1]!), (c) => c.charCodeAt(0))); return x.uri; }; return { id, nombre, giros: f.giros.map((u, i) => g(String(i), u)), muestra: g('muestra', f.muestra) }; }
export async function borraCoche(id: string): Promise<void> { const d = new Directory(Paths.document, 'coches', id); if (d.exists) d.delete(); }
