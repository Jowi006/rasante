// Los tres coches de serie, hechos con matematicas: ninguna marca, ningun modelo real.
import * as T from 'three';
// Carrocerias suaves: secciones redondeadas unidas entre si
const sup=(t,e)=>{const c=Math.cos(t),s=Math.sin(t);return[Math.sign(c)*Math.abs(c)**(2/e),Math.sign(s)*Math.abs(s)**(2/e)]};
function piel(anillos,mat,tapas=true){const n=anillos[0].length,v=[],ix=[];anillos.forEach(a=>a.forEach(p=>v.push(...p)));for(let i=0;i<anillos.length-1;i++)for(let j=0;j<n;j++){const a=i*n+j,b=i*n+(j+1)%n,c=a+n,d=b+n;ix.push(a,b,c,b,d,c)}
 if(tapas)for(const k of[0,anillos.length-1]){const m=anillos[k].reduce((s,p)=>s.map((q,i)=>q+p[i]/n),[0,0,0]),o=v.length/3;v.push(...m);for(let j=0;j<n;j++){const a=k*n+j,b=k*n+(j+1)%n;k?ix.push(o,a,b):ix.push(o,b,a)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(ix);g.computeVertexNormals();const m=new T.Mesh(g,mat);m.castShadow=m.receiveShadow=true;return m}
const lerp=(tab,x)=>{if(x<=tab[0][0])return tab[0][1];for(let i=1;i<tab.length;i++)if(x<=tab[i][0]){const[a,p]=tab[i-1],[b,q]=tab[i];let t=(x-a)/(b-a);t=t*t*(3-2*t);return p+(q-p)*t}return tab.at(-1)[1]};
const M={
 compacto:{L:4.1,W:.9,base:.24,rueda:.34,ejes:[-1.27,1.28],alto:[[-2.05,.72],[-1.95,.95],[-1.2,.99],[.7,.97],[1.5,.86],[1.92,.78],[2.05,.68]],cab:{y0:.9,y1:1.46,tr:[-1.92,-1.45],de:[1.12,.18],w:[.8,.6]}},
 berlina:{L:4.6,W:.91,base:.23,rueda:.35,ejes:[-1.4,1.42],alto:[[-2.3,.72],[-2.15,.97],[-1.4,1.0],[.7,.95],[1.7,.83],[2.15,.75],[2.3,.65]],cab:{y0:.9,y1:1.42,tr:[-1.78,-.95],de:[1.12,.22],w:[.79,.58]}},
 suv:{L:4.45,W:.95,base:.34,rueda:.4,ejes:[-1.36,1.36],alto:[[-2.22,.85],[-2.1,1.15],[-1.2,1.18],[.8,1.15],[1.7,1.05],[2.08,.97],[2.22,.86]],cab:{y0:1.06,y1:1.7,tr:[-2.05,-1.7],de:[1.14,.3],w:[.84,.67]}}};
export const MODELOS = Object.keys(M);
export function coche(tipo,color){const m=M[tipo],G=new T.Group(),h=m.L/2;
 const pint=new T.MeshPhysicalMaterial({color,roughness:.42,metalness:.1,clearcoat:.8,clearcoatRoughness:.15,side:T.DoubleSide}),vid=new T.MeshPhysicalMaterial({color:'#2b3742',roughness:.08,metalness:.3,clearcoat:1,side:T.DoubleSide}),neg=new T.MeshStandardMaterial({color:'#23292f',roughness:.8}),llan=new T.MeshStandardMaterial({color:'#b9c1c8',roughness:.35,metalness:.6});
 const an=[],N=64,K=60;for(let i=0;i<=K;i++){const u=-Math.cos(Math.PI*i/K),x=u*h;const pl=(1-Math.abs(u)**7)**(1/3.2)*.16+.84,w=m.W*(i===0||i===K?.8:pl),top=lerp(m.alto,x),bot=m.base+.1*Math.abs(u)**8,cy=(top+bot)/2,r=(top-bot)/2;an.push([...Array(N)].map((_,j)=>{const[a,b]=sup(j/N*2*Math.PI,4.2);const y=cy+b*r;const talle=1-.05*Math.max(0,b)**2;return[x,y,a*w*talle]}))}
 G.add(piel(an,pint));
 const c=m.cab,ca=[],te=[];for(let i=0;i<=14;i++){const t=i/14,q=t**1.15,xr=c.tr[0]+(c.tr[1]-c.tr[0])*q,xf=c.de[0]+(c.de[1]-c.de[0])*q,w=c.w[0]+(c.w[1]-c.w[0])*t,y=c.y0+(c.y1-c.y0)*Math.sin(t*Math.PI/2)**.9;ca.push([...Array(N)].map((_,j)=>{const[a,b]=sup(j/N*2*Math.PI,5);return[(xr+xf)/2+a*(xf-xr)/2,y,-b*w]}))}
 G.add(piel(ca,vid,false));
 for(let i=0;i<=8;i++){const t=i/8,s=1.03-t*1.03+.0001,y=c.y1-.015+.055*Math.sqrt(1-(1-t)**2*1);const xr=c.tr[1],xf=c.de[1];te.push([...Array(N)].map((_,j)=>{const[a,b]=sup(j/N*2*Math.PI,5);return[(xr+xf)/2+a*(xf-xr)/2*s,y,-b*(c.w[1])*s]}))}
 G.add(piel(te,pint,false));
 // montantes centrales
 for(const s of[1,-1]){const v=[],x0=-.42,x1=-.33;const wy=t=>s*(c.w[0]+(c.w[1]-c.w[0])*t+.004),yy=t=>c.y0+(c.y1-c.y0)*Math.sin(t*Math.PI/2)**.9;const ix=[];for(let i=0;i<=10;i++){const t=i/10;v.push(x0,yy(t),wy(t),x1,yy(t),wy(t));if(i<10){const o=i*2;ix.push(o,o+1,o+2,o+1,o+3,o+2)}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(ix);g.computeVertexNormals();G.add(new T.Mesh(g,pint))}
 for(const x of m.ejes)for(const s of[1,-1]){const z=s*(m.W-.13);const cil=(r,l,mt,e=48)=>{const o=new T.Mesh(new T.CylinderGeometry(r,r,l,e),mt);o.rotation.x=Math.PI/2;o.position.set(x,m.rueda,z);o.castShadow=true;G.add(o)};cil(m.rueda+.055,.262,neg);cil(m.rueda,.285,neg);cil(m.rueda*.68,.292,llan);for(let k=0;k<5;k++){const b=new T.Mesh(new T.BoxGeometry(m.rueda*.2,m.rueda*.42,.3),neg);const a=k*2*Math.PI/5;b.position.set(x+Math.sin(a)*m.rueda*.42,m.rueda+Math.cos(a)*m.rueda*.42,z);b.rotation.z=-a;G.add(b)}}
 const lz=new T.MeshStandardMaterial({color:'#f4f8fb',emissive:'#dfeaf2',emissiveIntensity:.5}),rj=new T.MeshStandardMaterial({color:'#c9443f',emissive:'#a8302c',emissiveIntensity:.6});
 const yf=lerp(m.alto,h*.93)-.09,yr=lerp(m.alto,-h*.95)-.13;
 for(const s of[1,-1]){const f=new T.Mesh(new T.CapsuleGeometry(.05,.24,6,12),lz);f.rotation.x=Math.PI/2;f.position.set(h-.1,yf,s*(m.W-.3));G.add(f)}
 const r=new T.Mesh(new T.CapsuleGeometry(.035,m.W*1.36,6,12),rj);r.rotation.x=Math.PI/2;r.position.set(-h+.015,yr,0);G.add(r);
 const mt=new T.Mesh(new T.BoxGeometry(.03,.1,.46),new T.MeshStandardMaterial({color:'#eef1f3'}));mt.position.set(-h+.0,m.base+.24,0);G.add(mt);
 return G}
