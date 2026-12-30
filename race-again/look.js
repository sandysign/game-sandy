// Alat bantu tampilan: bahan, tekstur, geometri gabungan, langit, air
import * as T from './lib/engine.min.js';
export const NOISE=`float h31(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return vn(p)*.5+vn(p*2.03)*.27+vn(p*4.1)*.15+vn(p*8.3)*.08;}`;
export const uT={value:0};
// tambah serat/bercak dan cahaya tepi pada bahan biasa
export function dress(m,{scale=6,amt=.25,rim=.35,rimC=0xffffff,extra=''}={}){
  const rc=new T.Color(rimC);
  m.onBeforeCompile=s=>{s.uniforms.rimC={value:rc};s.uniforms.uT=uT;
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vOP;varying vec3 vWP;').replace('#include <begin_vertex>',`#include <begin_vertex>
      vOP=position; vec4 wq=vec4(position,1.);
      #ifdef USE_INSTANCING
        wq=instanceMatrix*wq; vOP+=instanceMatrix[3].xyz*.37;
      #endif
      vWP=(modelMatrix*wq).xyz;`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vOP;varying vec3 vWP;uniform vec3 rimC;uniform float uT;\n'+NOISE)
     .replace('#include <color_fragment>',`#include <color_fragment>
      float nz=vn(vOP*${scale.toFixed(2)})*.6+vn(vOP*${(scale*3.1).toFixed(2)})*.4;diffuseColor.rgb*=1.+(nz-.5)*${(amt*2).toFixed(2)};${extra}`)
     .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      {float fr=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);totalEmissiveRadiance+=rimC*fr*${rim.toFixed(2)}*(.35+.65*clamp(normal.y*.5+.5,0.,1.));}`)};
  m.customProgramCacheKey=()=>[scale,amt,rim,extra].join('|');return m;
}
export const std=(c,o={},d)=>dress(new T.MeshStandardMaterial({color:c,roughness:.85,...o}),d);
const _c=new T.Color(),_m=new T.Matrix4(),_q=new T.Quaternion(),_e=new T.Object3D();
// geometri berwarna yang siap digabung
export function g(geo,col,x=0,y=0,z=0,o={}){
  let k=geo.index?geo.toNonIndexed():geo.clone();for(const a of Object.keys(k.attributes))if(!['position','normal','uv'].includes(a))k.deleteAttribute(a);
  _e.position.set(x,y,z);_e.rotation.set(o.rx||0,o.ry||0,o.rz||0);const s=o.s||[1,1,1];_e.scale.set(...(typeof s==='number'?[s,s,s]:s));_e.updateMatrix();k.applyMatrix4(_e.matrix);
  const p=k.attributes.position,n=p.count,a=new Float32Array(n*3);_c.set(col);const c2=o.top!==undefined?new T.Color(o.top):null,t=new T.Color();let lo=1e9,hi=-1e9;if(c2)for(let i=0;i<n;i++){const v=p.getY(i);lo=Math.min(lo,v);hi=Math.max(hi,v)}
  for(let i=0;i<n;i++){t.copy(_c);if(c2)t.lerp(c2,T.MathUtils.smoothstep((p.getY(i)-lo)/(hi-lo||1),.15,.95));a.set([t.r,t.g,t.b],i*3)}
  k.setAttribute('color',new T.BufferAttribute(a,3));if(!k.attributes.uv)k.setAttribute('uv',new T.BufferAttribute(new Float32Array(n*2),2));return k;
}
export const merge=l=>T.mergeGeometries(l,false);
export const ball=(rx,ry=rx,rz=rx,seg=20)=>new T.SphereGeometry(1,seg,Math.round(seg*.7)).scale(rx,ry,rz);
export const cyl=(a,b,h,s=12)=>new T.CylinderGeometry(a,b,h,s);
export const cone=(r,h,s=10)=>new T.ConeGeometry(r,h,s);
export const cap=(r,l,s=10)=>new T.CapsuleGeometry(r,l,5,s);
export const rbox=(x,y,z,r=.1,s=3)=>new T.RoundedBoxGeometry(x,y,z,s,r);
export const tube=(pts,r,s=14,rs=8)=>new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),s,r,rs,false);
export function warp(geo,fn){const p=geo.attributes.position,v=new T.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);fn(v);p.setXYZ(i,v.x,v.y,v.z)}geo.computeVertexNormals();return geo}
export function rock(r,seed=1,d=2,sq=.8){return warp(new T.SphereGeometry(r,6+d*4,4+d*3),v=>{const n=1+.2*Math.sin(v.x*2.1/r+seed)*Math.cos(v.y*2.7/r+seed*2)+.13*Math.sin(v.z*4.3/r+seed*3+v.x*3/r);v.multiplyScalar(n);v.y*=sq})}
/* ---------- tekstur kanvas ---------- */
export function canvas(w,h,fn){const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d',{willReadFrequently:true}),w,h);return c}
export function tex(c,rep){const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;return t}
export function normalOf(c,str=2){const w=c.width,h=c.height,s=c.getContext('2d').getImageData(0,0,w,h).data,L=(x,y)=>{const i=(((y+h)%h)*w+(x+w)%w)*4;return(s[i]*.3+s[i+1]*.59+s[i+2]*.11)/255};
  const o=canvas(w,h,g=>{const im=g.createImageData(w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const dx=(L(x-1,y)-L(x+1,y))*str,dy=(L(x,y-1)-L(x,y+1))*str,l=Math.hypot(dx,dy,1),i=(y*w+x)*4;im.data[i]=(dx/l*.5+.5)*255;im.data[i+1]=(-dy/l*.5+.5)*255;im.data[i+2]=(1/l*.5+.5)*255;im.data[i+3]=255}g.putImageData(im,0,0)});
  const t=new T.CanvasTexture(o);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t}
const R=(a,b)=>a+Math.random()*(b-a);
const blob=(g,x,y,r,col)=>{const l=g.createRadialGradient(x,y,0,x,y,r);l.addColorStop(0,col);l.addColorStop(1,col.slice(0,7)+'00');g.fillStyle=l;g.fillRect(x-r,y-r,r*2,r*2)};
// gambar berulang ke atas-bawah supaya sambungannya tidak terlihat
const wrapY=(h,y,r,f)=>{f(y);if(y<r)f(y+h);if(y>h-r)f(y-h)};
export function roadCanvas(st){return canvas(512,1024,(g,w,h)=>{
  g.fillStyle=st.base;g.fillRect(0,0,w,h);
  for(let i=0;i<130;i++){const r=R(30,110),x=R(0,w),c=(i%2?st.lo:st.hi)+(i%2?'50':'40');wrapY(h,R(0,h),r,y=>blob(g,x,y,r,c))}
  if(st.kind==='slab'){g.lineWidth=5;for(let row=0;row<8;row++){let x=-R(0,90);while(x<w){const bw=R(90,170),y=row*128;g.fillStyle=(Math.random()<.5?st.lo:st.hi)+'38';g.beginPath();g.roundRect(x+4,y+4,bw-8,120,16);g.fill();g.strokeStyle=st.gap;g.stroke();g.strokeStyle='#ffffff2c';g.lineWidth=2;g.beginPath();g.moveTo(x+18,y+9);g.lineTo(x+bw-20,y+9);g.stroke();g.lineWidth=5;x+=bw}}}
  for(let i=0;i<520;i++){const x=R(0,w),y=R(0,h),r=R(1.5,6);g.fillStyle='#0000002e';g.beginPath();g.ellipse(x+1.5,y+2,r,r*.8,0,0,7);g.fill();g.fillStyle=(Math.random()<.5?st.hi:st.lo);g.beginPath();g.ellipse(x,y,r,r*.75,0,0,7);g.fill()}
  for(const x of[.27,.39,.61,.73]){const l=g.createLinearGradient(x*w-26,0,x*w+26,0);l.addColorStop(0,st.lo+'00');l.addColorStop(.5,st.lo+'9c');l.addColorStop(1,st.lo+'00');g.fillStyle=l;g.fillRect(x*w-26,0,52,h);g.fillStyle='#00000018';for(let y=0;y<h;y+=16)g.fillRect(x*w-9+(y/16%2)*5,y,13,6)}
  for(const s of[0,1]){for(let y=0;y<h;y+=64){const X=s?w-40:0;g.fillStyle=(y/64%2)?st.k1:st.k2;g.beginPath();g.roundRect(X+3,y+3,34,58,9);g.fill();g.fillStyle='#ffffff40';g.fillRect(X+8,y+8,24,5);g.fillStyle='#00000030';g.fillRect(X+8,y+50,24,6)}
    for(let i=0;i<34;i++){const r=R(14,40);wrapY(h,R(0,h),r,y=>blob(g,s?w-R(30,70):R(30,70),y,r,st.dirt+'aa'))}}
})}
export const smokeTex=()=>tex(canvas(128,128,g=>{for(let i=0;i<26;i++){const a=R(0,6.3),d=R(0,26),r=R(16,34);const l=g.createRadialGradient(64+Math.cos(a)*d,64+Math.sin(a)*d,0,64+Math.cos(a)*d,64+Math.sin(a)*d,r);l.addColorStop(0,'#ffffff40');l.addColorStop(1,'#ffffff00');g.fillStyle=l;g.fillRect(0,0,128,128)}}));
export const glowTex=()=>tex(canvas(64,64,g=>{const l=g.createRadialGradient(32,32,0,32,32,32);l.addColorStop(0,'#fff');l.addColorStop(.35,'#ffffffb0');l.addColorStop(1,'#ffffff00');g.fillStyle=l;g.fillRect(0,0,64,64)}));
/* ---------- langit dan air ---------- */
export function skyDome(d){return new T.Mesh(new T.SphereGeometry(700,32,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:{a:{value:new T.Color(d.top)},b:{value:new T.Color(d.mid)},c:{value:new T.Color(d.low)},sc:{value:new T.Color(d.sunC)},cl:{value:new T.Color(d.cloud)},cs:{value:new T.Color(d.cloudS)},sd:{value:new T.Vector3(...d.sun).normalize()},uT,amt:{value:d.clouds},au:{value:d.aurora||0}},
  vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:NOISE+`varying vec3 v;uniform vec3 a,b,c,sc,cl,cs,sd;uniform float uT,amt,au;void main(){vec3 d=normalize(v);float h=max(d.y,0.);vec3 k=mix(c,b,smoothstep(0.,.22,h));k=mix(k,a,smoothstep(.18,.75,h));
   float s=max(dot(d,sd),0.);k+=sc*(pow(s,7.)*.28+pow(s,60.)*.5+smoothstep(.9985,.9992,s)*4.);
   if(h>.015){vec2 p=d.xz/(h+.16);float n=fbm(vec3(p*1.25+uT*.006,1.)),e=fbm(vec3(p*1.25+uT*.006+sd.xz*.16,1.));float m=smoothstep(amt,amt+.17,n)*smoothstep(.015,.14,h);k=mix(k,mix(cs,cl,clamp(.65+(n-e)*5.,0.,1.)),m*.94);}
   if(au>0.){float w=fbm(vec3(d.x*2.5+uT*.02,d.z*2.5,uT*.03));float band=smoothstep(.1,0.,abs(h-.42-w*.35+.12))*smoothstep(.2,.8,vn(vec3(d.x*16.,d.z*16.,uT*.2)));k+=mix(vec3(.1,1.,.6),vec3(.5,.3,1.),w)*band*au;}
   gl_FragColor=vec4(k,1.);}`}))}
export function waterMat(d){const m=new T.MeshStandardMaterial({color:d.water,roughness:.18,metalness:.05,transparent:true,opacity:.9});return dress(m,{scale:.01,amt:0,rim:.25,rimC:d.mid,extra:`float w1=fbm(vec3(vWP.xz*.09+uT*.12,uT*.13)),w2=fbm(vec3(vWP.zx*.16-uT*.1,uT*.2+4.));float cr=smoothstep(.035,.0,abs(w1-w2));diffuseColor.rgb=mix(diffuseColor.rgb*(.72+w1*.6),vec3(1.),cr*.5);`})}
export function envOf(rd,d){const s=new T.Scene(),k=skyDome({...d,clouds:.55,aurora:0});s.add(k);const gr=new T.Mesh(new T.CircleGeometry(690,24).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:d.bounce}));gr.position.y=-20;s.add(gr);const p=new T.PMREMGenerator(rd),r=p.fromScene(s,.03,1,1000);p.dispose();k.geometry.dispose();k.material.dispose();return r}
