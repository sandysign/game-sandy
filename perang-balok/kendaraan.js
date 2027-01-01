// Kendaraan: ukuran, tenaga, tempat duduk, dan bentuknya. Depan = -z. hx, hz: setengah lebar dan panjang.
// kursi: [x, tinggi kaki pemain, z]; kursi pertama untuk sopir.
import {Group,Mesh,InstancedMesh,BoxGeometry,MeshLambertMaterial,Matrix4,Quaternion,Vector3,Euler} from './lib/three.min.js';
import {boxes,bodyMat} from './art.js';
import {rel,PANJANG} from './rel.js';
export const KEN={
  perahu:{n:'perahu',map:'bajak',hx:.9,hz:1.6,hw:.9,h:.95,v:8.5,ac:1.5,rem:.7,bl:2.1,berat:10,kursi:[[0,-.02,.15],[0,.08,1.02]],lompat:'turbo'},
  kereta:{n:'kereta tambang',map:'berapi',hx:.72,hz:1.3,hw:.72,h:1.05,v:15,ac:9,berat:1e6,kursi:[[0,.1,-.35],[0,.22,.62]],lompat:'turbo'},
  mobil:{n:'mobil bulan',map:'bulan',hx:.95,hz:1.4,hw:.8,h:1.05,v:10.5,ac:2.6,rem:2.2,bl:3.4,berat:12,kursi:[[0,.1,-.2],[0,.22,.8]],lompat:'lompat'}};
const ROD=[[0,0,0,.34,.62,.62,0x2a2c36],[0,0,0,.36,.3,.3,0xd9dee8],[0,0,0,.35,.72,.2,0x3b3e4a],[0,0,0,.35,.2,.72,0x3b3e4a]];
const RODA=[[0,0,0,.14,.42,.42,0x3b3e4a],[0,0,0,.16,.18,.18,0xb9c0cc]];
const BENTUK={
  perahu:[[[0,.18,.1,1.3,.3,2.7,0x8a5a30],[0,.36,.1,1.2,.08,2.6,0xb98a52],[-.76,.52,.1,.2,.56,2.7,0xa86f3c],[.76,.52,.1,.2,.56,2.7,0xa86f3c],[0,.52,1.5,1.6,.56,.2,0xa86f3c],
      [-.76,.84,.1,.26,.1,2.8,0xe0483e],[.76,.84,.1,.26,.1,2.8,0xe0483e],[0,.84,1.52,1.76,.1,.26,0xe0483e],[-.42,.52,-1.38,.72,.56,.3,0xa86f3c],[.42,.52,-1.38,.72,.56,.3,0xa86f3c],[0,.5,-1.66,.9,.6,.3,0x8a5a30],[0,.62,-1.9,.4,.5,.24,0x7a4a26],[0,.86,-1.55,1.3,.1,.5,0xe0483e],
      [0,.98,-2.02,.22,.34,.22,0xffcf3a],[0,1.24,-2.04,.34,.26,.3,0xffcf3a],[0,.56,.3,1.3,.1,.36,0xd6a869],[0,.66,1.16,1.3,.1,.36,0xd6a869],[-.74,1.3,1.5,.08,.9,.08,0x7a4a26],[-.5,1.56,1.5,.42,.32,.05,0x1d2233],[-.5,1.59,1.5,.16,.15,.07,0xffffff],[-.5,1.5,1.5,.1,.06,.07,0xffffff]]],
  kereta:[[[0,.32,0,1.1,.12,2.3,0x4a4d58],[-.62,.72,0,.12,.72,2.4,0x8d5a3a],[.62,.72,0,.12,.72,2.4,0x8d5a3a],[0,.72,-1.2,1.3,.72,.12,0x8d5a3a],[0,.72,1.2,1.3,.72,.12,0x8d5a3a],
      [-.63,1.08,0,.2,.1,2.56,0xc4cad6],[.63,1.08,0,.2,.1,2.56,0xc4cad6],[0,1.08,-1.22,1.42,.1,.2,0xc4cad6],[0,1.08,1.22,1.42,.1,.2,0xc4cad6],[-.69,.72,-.7,.04,.7,.12,0xc4cad6],[.69,.72,-.7,.04,.7,.12,0xc4cad6],[-.69,.72,.7,.04,.7,.12,0xc4cad6],[.69,.72,.7,.04,.7,.12,0xc4cad6],
      [0,.9,-1.33,.34,.34,.16,0x3b3e4a],[0,.9,-1.42,.24,.24,.06,0xffe7a0,1],[0,.5,-.25,1.1,.1,.34,0xb98a52],[0,.66,.78,1.1,.1,.34,0xb98a52],[-.34,.5,.2,.26,.22,.26,0xffcf3a],[.36,.48,.25,.22,.18,.24,0xff7a1e]],[[-.5,.21,-.75],[.5,.21,-.75],[-.5,.21,.75],[.5,.21,.75]],RODA],
  mobil:[[[0,.46,0,1.3,.2,2.5,0xd9dee8],[0,.58,-1,1.34,.3,.6,0xf3a33c],[0,.6,-1.32,1.1,.2,.1,0x2b4f9e],[-.42,.62,-1.36,.24,.16,.08,0xffffff,1],[.42,.62,-1.36,.24,.16,.08,0xffffff,1],[-.68,.66,.1,.1,.3,1.9,0xf3a33c],[.68,.66,.1,.1,.3,1.9,0xf3a33c],
      [0,.64,0,.9,.14,.42,0x2b4f9e],[0,.92,.24,.9,.5,.1,0x2b4f9e],[0,.76,1,.9,.14,.4,0x2b4f9e],[0,1.04,1.24,.9,.5,.1,0x2b4f9e],[0,.86,-.72,.1,.4,.1,0x3b3e4a],[0,1.04,-.68,.5,.08,.1,0x3b3e4a],[-.56,1.3,1.24,.06,1.1,.06,0xb9c0cc],[-.56,1.9,1.24,.18,.14,.18,0x5ff2ff,1],[.5,1.1,1.24,.06,.7,.06,0xb9c0cc],[.5,1.46,1.16,.5,.44,.1,0xe4e9f0],[.5,1.46,1.06,.12,.12,.16,0xe0483e]],[[-.86,.33,-.95],[.86,.33,-.95],[-.86,.33,.95],[.86,.33,.95]],ROD]};
const gc={};
export function bentuk(t){const[b,pos,r]=BENTUK[t],g=new Group(),c=gc[t]||(gc[t]={b:boxes(b,.06),r:r&&boxes(r,.05)}),m=new Mesh(c.b,bodyMat());m.castShadow=m.receiveShadow=true;g.add(m);g.rotation.order='YXZ';
  g.roda=(pos||[]).map(p=>{const q=new Mesh(c.r,bodyMat());q.position.set(...p);q.castShadow=true;g.add(q);return q});return g}
// bantalan kayu dan dua batang rel
export function relMesh(){const n=Math.floor(PANJANG/.8),kayu=new InstancedMesh(new BoxGeometry(1.5,.12,.26),new MeshLambertMaterial({color:0x7a5a35}),n),besi=new InstancedMesh(new BoxGeometry(.1,.12,.84),new MeshLambertMaterial({color:0xb9c0cc}),n*2),M=new Matrix4(),Q=new Quaternion(),E=new Euler(0,0,0,'YXZ'),V=new Vector3(),O=new Vector3(1,1,1);
  for(let i=0;i<n;i++){const p=rel(i*PANJANG/n);E.set(Math.atan2(p.dy,Math.hypot(p.dx,p.dz)),Math.atan2(-p.dx,-p.dz),0);Q.setFromEuler(E);kayu.setMatrixAt(i,M.compose(V.set(p.x,p.y-.1,p.z),Q,O));
    for(const s of[0,1]){V.set(s?.5:-.5,.02,0).applyQuaternion(Q);V.x+=p.x;V.y+=p.y;V.z+=p.z;besi.setMatrixAt(i*2+s,M.compose(V,Q,O))}}
  for(const m of[kayu,besi]){m.castShadow=m.receiveShadow=true;m.frustumCulled=false}return[kayu,besi]}
