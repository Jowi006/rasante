import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { coche } from './modelos.js';
// El estudio de fotos: convierte un coche 3D en las 16 fotos que gira la aplicacion en el mapa, mas una de presentacion.
// Lo usan coches.mjs (los de serie) y la aplicacion, en la pantalla «Tu coche», con los modelos .glb que anada la persona.
export const FOTOGRAMAS = 16; let ren, S, g, s, c;
function monta() {
  ren = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap; ren.setPixelRatio(1); S = new T.Scene(); S.environment = new T.PMREMGenerator(ren).fromScene(new RoomEnvironment(), 0.04).texture; S.environmentIntensity = 0.62;
  const l = new T.DirectionalLight('#fff', 1.5); l.position.set(-3, 8, 3); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.radius = 4; l.shadow.normalBias = 0.03; Object.assign(l.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4 }); S.add(l);
  s = new T.Mesh(new T.PlaneGeometry(20, 20), new T.ShadowMaterial()); s.rotation.x = -Math.PI / 2; s.receiveShadow = true; S.add(s); g = new T.Group(); S.add(g); c = new T.PerspectiveCamera(22, 1, 0.1, 100);
}
function foto(giro, { w, h, alto, zoom, sombra = 0.22 }) { ren.setSize(w, h, false); g.rotation.y = giro; s.material.opacity = sombra; c.aspect = w / h; c.updateProjectionMatrix(); const a = (alto * Math.PI) / 180, D = 15 / zoom; c.position.set(0, Math.sin(a) * D + 0.55, Math.cos(a) * D); c.lookAt(0, 0.55, 0); ren.render(S, c); return ren.domElement.toDataURL('image/png'); }
const tira = (o) => o.traverse((m) => { if (m.isMesh) { m.geometry.dispose(); for (const x of [m.material].flat()) x.dispose(); } });
/** fotos[i]: el coche girado i*22,5 grados a la derecha respecto a la camara. La 0 es de espaldas. */
export function fotos(objeto) {
  if (!ren) monta(); g.add(objeto); const r = { giros: Array.from({ length: FOTOGRAMAS }, (_, i) => foto(Math.PI / 2 - (i * 2 * Math.PI) / FOTOGRAMAS, { w: 240, h: 240, alto: 38, zoom: 1.3 })), muestra: foto(-0.62, { w: 840, h: 616, alto: 15, zoom: 1.5, sombra: 0.18 }) }; g.remove(objeto); tira(objeto); return r;
}
export const deSerie = (tipo, color) => fotos(coche(tipo, color));
/** Un .glb cualquiera: se centra, se apoya en el suelo y se escala a 4,2 m. giro: cuartos de vuelta si sale mirando a otro lado. */
export async function deArchivo(base64, giro = 0) {
  const b = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0)), g = await new Promise((ok, mal) => new GLTFLoader().parse(b.buffer, '', ok, mal)), o = g.scene; let n = 0; o.traverse((m) => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; n += m.geometry.index ? m.geometry.index.count / 3 : m.geometry.attributes.position.count / 3; } });
  let c = new T.Box3().setFromObject(o), t = c.getSize(new T.Vector3()); if (!(t.length() > 0)) throw new Error('El archivo no tiene ninguna forma dentro'); const e = new T.Group(); e.add(o); if (t.z > t.x) o.rotation.y = -Math.PI / 2; e.rotation.y = (giro * Math.PI) / 2; e.updateMatrixWorld(true); const f = new T.Group(); f.add(e);
  c = new T.Box3().setFromObject(f); t = c.getSize(new T.Vector3()); const k = 4.2 / Math.max(t.x, t.z); f.scale.setScalar(k); f.updateMatrixWorld(true); c = new T.Box3().setFromObject(f); const m = c.getCenter(new T.Vector3()); f.position.set(-m.x, -c.min.y, -m.z); const h = new T.Group(); h.add(f); return { ...fotos(h), triangulos: Math.round(n) };
}
window.estudio = { deSerie, deArchivo };
const envia = (o) => { const s = JSON.stringify(o); if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(s); else if (window.parent !== window) window.parent.postMessage(s, '*'); };
const recibe = async (e) => { let d; try { d = JSON.parse(e.data); } catch { return; } if (!d || !d.glb) return; try { envia({ ok: true, ...(await deArchivo(d.glb, d.giro ?? 0)) }); } catch (x) { envia({ ok: false, error: String(x?.message ?? x) }); } };
window.addEventListener('message', recibe); document.addEventListener('message', recibe); envia({ listo: true }); document.title = 'listo';
