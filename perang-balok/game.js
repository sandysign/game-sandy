// Perang Balok: tembak-tembakan dunia balok, sendiri atau bareng online.
// Pembagian tugas online: tiap perangkat menggerakkan pemainnya sendiri dan menghitung kerusakan yang diterimanya.
// Pembuat ruangan juga menggerakkan bot dan monster, mencatat skor, dan jadi penentu urutan perubahan balok.
import * as THREE from './lib/three.min.js';
import {World,MAPS,B,BLOCKS,COLORS,W,D,H,SEA,at,liq} from './world.js';
import {atlas,hero,mob,gun,inti,kotak,boxes,bodyMat,HEROES,MOBS,TEAMC} from './art.js';
import {JENIS_TOKO,TOPI,PUNGGUNG,WARNA,KOIN,cari,gabung,pisah} from './toko.js';
import {MISI,BARANG,JAGA,N_BARANG,HP_INTI} from './misi.js';
import {MALAM,T_AWAL,T_SIANG,T_MALAM,T_BOS,BALOK_AWAL,BALOK_SIANG,BALOK_MAX,HP_MARKAS,PAL,HARGA,KUAT,MENARA,DURI,serangan,jam} from './bangun.js';
import {Net,MAXP} from './net.js';
import {audio,sfx,talk} from './audio.js';
import {LINES,OFF,WHO} from './talk.js';
import {suasana,JENIS} from './suasana.js';
import {KEN,bentuk,relMesh} from './kendaraan.js';
import {rel,bungkus,PANJANG} from './rel.js';

const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],clamp=(v,a,b)=>v<a?a:v>b?b:v,r2=v=>Math.round(v*100)/100,rnd=(a,b)=>a+Math.random()*(b-a),num=v=>Number.isFinite(+v)?+v:0;
const LS='perangbalok.v1';
const save=Object.assign({hero:'bima',mode:'monster',map:'desa',diff:'mudah',name:'',sens:1,pov:0,auto:true,gbr:'otomatis',tbl:{},snd:true,mus:true,koin:0,milik:[],topi:'',punggung:'',warna:''},(()=>{try{return JSON.parse(localStorage.getItem(LS))||{}}catch(e){return{}}})());
const persist=()=>{try{localStorage.setItem(LS,JSON.stringify(save))}catch(e){}};
const ko=m=>m==='monster'||m==='misi'||m==='bangun',nyawa=m=>m==='monster'||m==='misi'; // nyawa tim terbatas
const BM=()=>G?.bm?BALOK_MAX:64; // batas bawa balok // mode kerja sama
const MODES=[{id:'monster',name:'Lawan Monster',info:'Kerja sama, bertahan 10 gelombang',c:'m-mon'},{id:'misi',name:'Misi Bersama',info:'Kumpulkan, jaga markas, lalu lawan bos',c:'m-mis'},{id:'bangun',name:'Bangun Markas',info:'Bangun benteng siang hari, bertahan malam hari',c:'m-ban'},{id:'tim',name:'Merah vs Biru',info:'Dua tim, siapa cepat 30 poin',c:'m-tim'},{id:'bebas',name:'Semua Lawan Semua',info:'Yang pertama dapat 20 poin menang',c:'m-beb'}];
const DIFF={mudah:{n:'Mudah',err:.1,rate:2.3,dmg:.4,re:.75,hp:.8,sp:.85},sedang:{n:'Sedang',err:.055,rate:1.6,dmg:.7,re:.42,hp:1,sp:1},jago:{n:'Jago',err:.026,rate:1.15,dmg:1,re:.2,hp:1.3,sp:1.12}};
const WP=[
  {id:'blaster',n:'Blaster',rate:.125,mag:30,rl:1.3,dmg:9,sp:.013,pel:1,rng:75,brk:1,rec:.012,c:0x8fe3ff},
  {id:'pompa',n:'Pompa',rate:.75,mag:6,rl:1.7,dmg:8,sp:.065,pel:8,rng:24,brk:1,rec:.05,c:0xffd98a},
  {id:'busur',n:'Busur Kristal',rate:1.05,mag:5,rl:1.9,dmg:62,sp:0,pel:1,rng:130,brk:5,rec:.045,c:0xc9a8ff,zoom:26},
  {id:'bom',n:'Pelontar Bom',rate:.9,mag:3,rl:2.7,dmg:80,rec:.05,c:0xffb52e},
  {id:'balok',n:'Balok',rate:.2,mag:99,rl:0,rec:.015,c:0xffffff}];
// peluru cadangan: diberi sekali di awal, isi satu kotak kuning, dan batas bawa
const RES=[60,12,5,3,0],BOX=[60,12,5,0,0],RMAX=[120,24,15,6,0];
const GOAL={tim:30,bebas:20},DUR={tim:300,bebas:300,monster:1e6,misi:1e6,bangun:1e6},WAVES=10,GRAV=24,JUMP=8.1,SPEED=5.7,EYE=1.58;
const BOTN=['Tito','Kiki','Bobo','Zaza','Coco','Nino','Pipi','Lulu'];

/* ---------- mesin gambar ---------- */
const cv=$('#cv'),rd=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});
rd.shadowMap.enabled=true;rd.shadowMap.type=THREE.PCFShadowMap;
const cam=new THREE.PerspectiveCamera(75,1,.05,400);cam.rotation.order='YXZ';
let touch=matchMedia('(pointer:coarse)').matches,lite=false;const tajam=()=>Math.min(devicePixelRatio||1,2);let ratio=tajam();
const tex=atlas();tex.anisotropy=Math.min(8,rd.capabilities.getMaxAnisotropy()); // tekstur tetap tajam dilihat miring dari jauh
// dua bahan: balok padat (ringan untuk GPU iPad) dan balok berlubang seperti daun dan kaca
const mBlock=[0,.5].map(a=>new THREE.MeshLambertMaterial({map:tex,vertexColors:true,alphaTest:a})),mats={};
// balok ikut terang oleh lampu saat malam (uN), oleh kilat tembakan dan ledakan (uF, uC), dan menggelap saat basah (uW)
const U={uN:{value:0},uW:{value:0},uF:{value:[0,-99,0,0]},uC:{value:new THREE.Color(1,.7,.35)}};
for(const m of mBlock)m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float lt;varying float vLt;varying vec3 vWp;').replace('#include <begin_vertex>','#include <begin_vertex>\nvLt=lt;vWp=position;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vLt;varying vec3 vWp;uniform float uN,uW;uniform vec4 uF;uniform vec3 uC;').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ndiffuseColor.rgb*=1.-uW;totalEmissiveRadiance+=diffuseColor.rgb*(vec3(1.,.68,.36)*vLt*uN+uC*uF.w*pow(max(0.,1.-distance(vWp,uF.xyz)/10.),2.));')};
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches?.25:1;
const glowAt=(x,y,z,i,c)=>{const f=U.uF.value;if(i<f[3]||G.demo&&i<1)return;f[0]=x;f[1]=y;f[2]=z;f[3]=i;U.uC.value.set(c)};
function size(){const w=innerWidth,h=innerHeight;rd.setPixelRatio(ratio);rd.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
addEventListener('resize',size);size();
document.body.classList.toggle('touch',touch);

// potret jagoan dan ikon senjata; daftar lain dipakai untuk koleksi
const shots={};
function potret(daftar){
  const s=new THREE.Scene(),c=new THREE.PerspectiveCamera(28,1,.1,20),L=new THREE.DirectionalLight(0xffffff,2.6);L.position.set(-2,3,-4);s.add(L,new THREE.HemisphereLight(0xffffff,0x8899bb,1.9));
  rd.setPixelRatio(1);rd.setSize(200,200,false);rd.setClearColor(0,0);const snap=(k,o)=>{s.add(o);rd.render(s,c);shots[k]=cv.toDataURL();s.remove(o)};
  if(daftar){for(const[k,f,y,d]of daftar){const g=f();g.rotation.y=g.parts?(y<1?2.6:.42):0;if(!g.parts){g.rotation.set(.25,-1.15,0);g.position.set(.12,0,0);c.position.set(0,.05,-1.75);c.lookAt(0,-.02,0)}else{c.position.set(0,y+.12,-d);c.lookAt(0,y,0)}snap(k,g)}size();return}
  for(const h of HEROES){const g=hero(h.id);g.rotation.y=.42;c.position.set(0,1.62,-2.35);c.lookAt(0,1.5,0);snap(h.id,g)}
  for(const w of WP){const g=gun(w.id);g.rotation.set(.25,-1.15,0);g.position.set(w.id==='balok'?0:.12,0,0);const d=w.id==='balok'?1.1:1.75;c.position.set(0,.05,-d);c.lookAt(0,-.02,0);snap(w.id,g)}
  const l=document.querySelector('.logoH');if(l)l.src=shots.oren;size()}
potret();

/* ---------- keadaan ---------- */
let G=null,NET=null,LB=null,state='menu',paused=false,gid=0;
const now=()=>NET?NET.now():performance.now();
const isHost=()=>!NET||NET.isHost;
const foe=(a,b)=>a!==b&&(G.mode==='bebas'||a.team!==b.team);
const send=m=>{if(NET&&G?.net)NET.send({...m,g:G.g})};
const V=new THREE.Vector3(),V2=new THREE.Vector3(),M4=new THREE.Matrix4(),Q=new THREE.Quaternion(),COL=new THREE.Color(),UP=new THREE.Vector3(0,1,0);

/* ---------- dunia dan suasana ---------- */
const PN=760,TN=56,RN=420,part=[],trac=[];for(let i=0;i<PN;i++)part.push({l:0});for(let i=0;i<TN;i++)trac.push({l:0});let pi=0,ti=0;
function build(def,seed,lapang){
  const w=new World(def.id,seed,lapang),sc=new THREE.Scene();sc.fog=new THREE.Fog(def.sky[1],def.fog[0],def.fog[1]);
  const sky=new THREE.Mesh(new THREE.SphereGeometry(300,24,14),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{a:{value:new THREE.Color(def.sky[0])},b:{value:new THREE.Color(def.sky[1])}},vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 a,b;varying vec3 p;void main(){gl_FragColor=vec4(mix(b,a,smoothstep(-.02,.55,p.y)),1.);\n#include <colorspace_fragment>\n}'}));sky.renderOrder=-2;sc.add(sky);
  const dir=new THREE.Vector3(...def.sd).normalize(),sunM=new THREE.Mesh(new THREE.PlaneGeometry(30,30),new THREE.MeshBasicMaterial({color:0xfff6d8,fog:false,depthWrite:false}));sunM.position.copy(dir).multiplyScalar(250);sunM.lookAt(0,0,0);sunM.renderOrder=-1;sky.add(sunM);
  const sun=new THREE.DirectionalLight(def.sun,2.5);sun.castShadow=true;const hemi=new THREE.HemisphereLight(def.hemi[0],def.hemi[1],1.75);const S=sun.shadow;S.mapSize.setScalar(MUTU[mutu.i][1]>1?1024:touch?1536:2048);Object.assign(S.camera,{left:-34,right:34,top:34,bottom:-34,near:1,far:140});S.bias=-.0006;S.normalBias=.03;sc.add(sun,sun.target,hemi);
  const wm=new THREE.MeshLambertMaterial({color:def.water,transparent:true,opacity:.72,side:THREE.DoubleSide}),sea=new THREE.Mesh(new THREE.PlaneGeometry(600,600),new(def.lava?THREE.MeshBasicMaterial:THREE.MeshLambertMaterial)({color:def.water}));sea.rotation.x=-Math.PI/2;sea.position.set(W/2,SEA+.8,D/2);
  // laut luar dilubangi di area peta dengan empat bidang
  sea.geometry=new THREE.PlaneGeometry(1,1);const seaG=new THREE.Group();for(const[x,z,a,b]of[[-150,D/2,300,600+D],[W+150,D/2,300,600+D],[W/2,-150,W,300],[W/2,D+150,W,300]]){const m=sea.clone();m.position.set(x,def.stars?6:def.lava?SEA+.99:SEA+.86,z);m.scale.set(a,b,1);seaG.add(m)}sc.add(seaG);
  const cl=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial({color:def.cloud??0xffffff,transparent:true,opacity:.82,fog:false}),60);cl.visible=def.cloud!==0;let n=0;for(let i=0;i<20;i++){const x=rnd(-130,200),z=rnd(-130,200),y=rnd(44,58);for(let j=0;j<3;j++)cl.setMatrixAt(n++,M4.compose(V.set(x+rnd(-9,9),y+j*.5,z+rnd(-7,7)),Q.identity(),V2.set(rnd(9,20),2.4,rnd(7,14))))}sc.add(cl);cl.frustumCulled=false;
  // langit bulan: bintang dan planet biru
  let st=null;{st=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial({color:0xffffff,fog:false,depthWrite:false,transparent:true}),340);for(let i=0;i<340;i++){const a=rnd(0,6.283),h=rnd(.02,1),q=Math.sqrt(1-h*h),s=Math.random()<.12?2:rnd(.5,1.2);st.setMatrixAt(i,M4.compose(V.set(Math.cos(a)*q*270,h*270,Math.sin(a)*q*270),Q.identity(),V2.set(s,s,s)))}st.renderOrder=-1;st.frustumCulled=false;sky.add(st);st.visible=!!def.stars}if(def.stars){
    const c=document.createElement('canvas');c.width=64;c.height=32;const g=c.getContext('2d');g.fillStyle='#2f7fe0';g.fillRect(0,0,64,32);for(let i=0;i<26;i++){g.fillStyle=i<15?'#4fb35a':'#f4fbff';g.fillRect(rnd(0,60)|0,(i<15?rnd(6,24):rnd(0,31))|0,rnd(4,11)|0,i<15?rnd(2,6)|0:1)}const t=new THREE.CanvasTexture(c);t.magFilter=tex.magFilter;t.colorSpace=THREE.SRGBColorSpace;const b=new THREE.Mesh(new THREE.SphereGeometry(30,24,14),new THREE.MeshBasicMaterial({map:t,fog:false,depthWrite:false}));b.position.set(-130,95,-170);b.rotation.z=.4;b.renderOrder=-1;sky.add(b);}
  const pm=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshLambertMaterial(),PN),tm=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial({fog:false}),TN);
  for(const m of[pm,tm]){m.frustumCulled=false;for(let i=0;i<m.count;i++){m.setMatrixAt(i,M4.makeScale(0,0,0));m.setColorAt(i,COL.set(0xffffff))}m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);sc.add(m)}part.forEach(p=>p.l=0);trac.forEach(p=>p.l=0);
  const crack=new THREE.Mesh(new THREE.BoxGeometry(1.012,1.012,1.012),new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.3,depthWrite:false}));crack.visible=false;
  const ghost=new THREE.Mesh(new THREE.BoxGeometry(1.01,1.01,1.01),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.28,depthWrite:false}));ghost.visible=false;sc.add(crack,ghost,cam);
  const rm=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial({transparent:true,opacity:.55,depthWrite:false}),RN);rm.frustumCulled=false;rm.count=0;rm.instanceMatrix.setUsage(THREE.DynamicDrawUsage);sc.add(rm);
  const bl=new THREE.Mesh(new THREE.SphereGeometry(1,12,8),new THREE.MeshBasicMaterial({color:0xffd27a,transparent:true,opacity:0,fog:false,depthWrite:false,blending:THREE.AdditiveBlending}));bl.visible=false;sc.add(bl);const rl=def.id==='berapi'&&!lapang?relMesh():[];if(rl.length)sc.add(...rl);
  return{w,sc,sky,sun,sunM,hemi,def,dir,cl,pm,tm,crack,ghost,wm,st,rm,bl,rl,drop:[],chunks:[]}}
function chunk(X,i){const c=X.chunks[i]||(X.chunks[i]={}),r=X.w.mesh(i);if(c.m){c.m.geometry.dispose();c.m.geometry=r.geo}else{c.m=new THREE.Mesh(r.geo,mBlock);c.m.castShadow=c.m.receiveShadow=true;X.sc.add(c.m)}
  if(c.s){X.sc.remove(c.s);c.s.geometry.dispose();c.s=null}if(r.wat){r.wat.computeVertexNormals();c.s=new THREE.Mesh(r.wat,X.wm);c.s.receiveShadow=true;X.sc.add(c.s)}}
function wipe(){if(!G)return;const X=G.X;for(const e of G.ents.values())dropMesh(e);for(const c of X.chunks)if(c){c.m?.geometry.dispose();c.s?.geometry.dispose()}X.sun.shadow.map?.dispose();for(const m of[X.pm,X.tm,X.cl,X.st,X.rm,...X.rl]){if(!m)continue;m.dispose();m.geometry.dispose();m.material.dispose()}X.sc.remove(cam);U.uF.value[3]=0;G=null}
const puff=(x,y,z,c,n=8,sp=3,sz=.13,up=2.5)=>{for(let i=0;i<n;i++){const p=part[pi=(pi+1)%PN];p.x=x+rnd(-.3,.3);p.y=y+rnd(-.3,.3);p.z=z+rnd(-.3,.3);p.vx=rnd(-sp,sp);p.vy=rnd(0,sp)+up*Math.random();p.vz=rnd(-sp,sp);p.s=sz*rnd(.6,1.4);p.l=p.m=rnd(.4,.9);p.r=rnd(0,6);p.w=rnd(-9,9);p.g=16;p.c=c;p.n=1}};
const last1=(f)=>{f(part[pi])};
// serpihan balok: terlempar ke arah d, lalu memantul di tanah
const chips=(x,y,z,c,n,d,sp,sz)=>{if(lite)n=Math.ceil(n/2);for(let i=0;i<n;i++){puff(x,y,z,i%4===3?shade(c):c,1,1.2,sz,1);last1(p=>{if(sz<.1){p.x=x;p.y=y;p.z=z}p.vx+=d[0]*sp*rnd(.4,1.2);p.vy+=d[1]*sp*rnd(.3,1)+rnd(.5,2);p.vz+=d[2]*sp*rnd(.4,1.2);p.l=p.m=rnd(.7,1.5)})}};
const shade=c=>(c>>1)&0x7f7f7f;
const smoke=(x,y,z,c,n,sz,sp=.7)=>{if(lite)n=Math.ceil(n/2);for(let i=0;i<n;i++){puff(x,y,z,c,1,sp,sz,.6);last1(p=>{if(sz<.13){p.x=x;p.y=y;p.z=z}p.g=-1.6;p.l=p.m=rnd(.6,1.3);p.w=rnd(-2,2)})}};
const trace=(a,b,c,t=.02)=>{const p=trac[ti=(ti+1)%TN];p.a=a;p.b=b;p.c=c;p.w=t;p.l=p.m=.09;p.n=1};
function fxDraw(dt){const X=G.X,w=X.w;
  part.forEach((p,i)=>{if(p.l<=0){if(p.n){X.pm.setMatrixAt(i,M4.makeScale(0,0,0));p.n=0}return}if(p.n===1){X.pm.setColorAt(i,COL.set(p.c));X.pm.instanceColor.needsUpdate=true;p.n=2}p.l-=dt;p.vy-=p.g*dt;p.r+=p.w*dt;const ny=p.y+p.vy*dt;if(w.solid(Math.floor(p.x),Math.floor(ny),Math.floor(p.z))){if(p.g>0&&p.vy<-2){p.vy*=-.38;p.vx*=.7;p.vz*=.7}else{p.vy=0;p.vx*=.8;p.vz*=.8;p.w*=.7}}else p.y=ny;p.x+=p.vx*dt;p.z+=p.vz*dt;const s=p.s*Math.min(1,p.l/p.m*2.5);X.pm.setMatrixAt(i,M4.compose(V.set(p.x,p.y,p.z),Q.setFromAxisAngle(UP,p.r),V2.set(s,s,s)))});X.pm.instanceMatrix.needsUpdate=true;
  trac.forEach((p,i)=>{if(p.l<=0){if(p.n){X.tm.setMatrixAt(i,M4.makeScale(0,0,0));p.n=0}return}if(p.n===1){X.tm.setColorAt(i,COL.set(p.c));X.tm.instanceColor.needsUpdate=true;p.n=2}p.l-=dt;V.set(p.b[0]-p.a[0],p.b[1]-p.a[1],p.b[2]-p.a[2]);const l=V.length()||1;V.divideScalar(l);Q.setFromUnitVectors(V2.set(0,0,1),V);const k=Math.max(0,p.l/p.m)*p.w;X.tm.setMatrixAt(i,M4.compose(V.set((p.a[0]+p.b[0])/2,(p.a[1]+p.b[1])/2,(p.a[2]+p.b[2])/2),Q,V2.set(k,k,l)))});X.tm.instanceMatrix.needsUpdate=true}

// langit, cahaya, kabut, dan hujan untuk waktu sekarang
const C1=new THREE.Color(),C2=new THREE.Color(),mix=(c,h,k)=>k>0?c.lerp(C2.set(h),k):c;
function langit(dt){const X=G.X,d=X.def,A=suasana(d.id,G.seed,G.bm?G.bm.j:G.ct),J=JENIS[d.id],f=U.uF.value;f[3]=Math.max(0,f[3]-dt*(f[3]>1?7:2.2));
  if(X.bl.visible){const b=X.bl,k=(b.t+=dt)/.26;b.visible=k<1;b.scale.setScalar(.6+b.r*1.1*Math.sqrt(Math.min(1,k)));b.material.opacity=.45*(1-k)}
  if(A.tetap){U.uN.value=.3;U.uW.value=0;G.vis=60;audio.amb(0,0);return}
  const n=A.n,pas=J==='pasir',abu=J==='abu',wt=pas?Math.max(A.wet,A.fog):A.wet,fg=pas?wt:A.fog,gr=Math.max(wt*.75,fg*.85);X.A=A;
  // kilat sesekali saat hujan, gunturnya menyusul
  if(J==='hujan'&&wt>.8&&!G.demo&&(X.pt=(X.pt??rnd(6,14))-dt)<0){X.pt=rnd(14,30);X.pf=1;setTimeout(()=>{if(G?.X===X&&!paused)sfx('guntur',.75,rnd(-.6,.6))},rnd(500,1800))}X.pf=Math.max(0,(X.pf||0)-dt*2.4);const pf=X.pf*.35*calm;
  const a=X.sky.material.uniforms.a.value,b=X.sky.material.uniforms.b.value,ab=pas?0xd8b06a:abu?0x6b5356:J==='salju'?0xc3cede:0x8c9cad;
  mix(mix(mix(a.set(d.sky[0]),0x6a4a8c,A.dusk*.55),abu?0x14060f:0x060a20,n*.95),ab,gr*(.85-n*.68));mix(mix(mix(b.set(d.sky[1]),0xff9a62,A.dusk*.75),abu?0x6a2a1a:0x1d2c55,n*.94),ab,gr*(.9-n*.72));mix(a,0xdfe8ff,pf);mix(b,0xdfe8ff,pf);
  X.sc.fog.color.copy(b);const F=d.fog;X.sc.fog.near=F[0]+(12-F[0])*Math.max(fg,wt*.5);X.sc.fog.far=F[1]+(54-F[1])*Math.max(fg,wt*.35);G.vis=Math.min(60,X.sc.fog.far*.9);
  if(A.dir)X.dir.set(...A.dir).normalize();X.sunM.position.copy(X.dir).multiplyScalar(250);X.sunM.lookAt(X.sky.position);X.sunM.material.color.set(A.moon?0xdfe8ff:0xfff6d8);mix(X.sunM.material.color,0xff9a4a,A.dusk*.6);X.sunM.scale.setScalar((A.moon?.7:1)*(1-gr*.999));
  mix(X.sun.color.set(A.moon?0x9db8ff:d.sun),0xff9a55,A.moon?0:A.dusk*.6);X.sun.intensity=(A.sunI*2.5+A.moonI*1.15)*(1-gr*.6);X.sun.castShadow=true;
  mix(X.hemi.color.set(d.hemi[0]),0x8ea6ff,n*.85);X.hemi.groundColor.set(d.hemi[1]).lerp(C2.set(0x4a5580),n*.7);X.hemi.intensity=1.75-n*.72+gr*.25*(1-n)+pf*2.4;
  mix(mix(X.cl.material.color.set(d.cloud??0xffffff),0x2c3760,n*.9),ab,gr*(.6-n*.45));mix(X.cl.material.color,0xffb58a,A.dusk*.5);X.st.visible=n>.05;X.st.material.opacity=n*(1-gr*.9);
  U.uN.value=.22+n*1.25+gr*.25;U.uW.value=J==='hujan'?wt*.2:0;
  // butir hujan, salju, abu, atau pasir di sekitar kamera
  const m=X.rm,L=X.drop,w=X.w,c=cam.position,N=Math.round((lite?180:touch?330:RN)*wt),R=J==='hujan'?8.5:10;m.count=N;m.visible=N>0;const T=J==='hujan'?[.028,.95,.028,0xd2e2f6,-23]:J==='salju'?[.075,.075,.075,0xffffff,-2.4]:pas?[.7,.025,.025,0xf0d8a0,-.8]:[.08,.08,.08,0x5d5358,-1.7];if(N){m.material.color.set(T[3]).multiplyScalar(1-n*.55);m.material.opacity=J==='hujan'||pas?.62:.9}
  for(let i=0;i<N;i++){let p=L[i];const nw=!p;if(nw)p=L[i]={fl:0};if(nw||p.y<p.fl||Math.abs(p.x-c.x)>R||Math.abs(p.z-c.z)>R||p.y<c.y-9){if(!nw&&p.y<p.fl&&J==='hujan'&&i%7===0&&p.fl<c.y+2)puff(p.x,p.fl+.05,p.z,0xc9dcf2,1,.7,.05,1.2);const far=nw||Math.abs(p.x-c.x)>R||Math.abs(p.z-c.z)>R;p.x=c.x+rnd(-R,R);p.z=c.z+rnd(-R,R);p.fl=atap(w,p.x,p.z);p.y=c.y+(far||pas?rnd(-5,9):rnd(6,10));if(p.y<p.fl)p.y=p.fl+rnd(0,3);p.s=rnd(0,6)}
    p.y+=T[4]*dt;if(pas){p.x+=15*dt;p.z+=3*dt;p.fl=atap(w,p.x,p.z)}else if(J!=='hujan'){p.x+=Math.sin(G.ct*1.3+p.s)*.9*dt;p.z+=Math.cos(G.ct+p.s)*.7*dt}const on=p.y>p.fl?1:0;m.setMatrixAt(i,M4.compose(V.set(p.x,p.y,p.z),Q.identity(),V2.set(T[0]*on,T[1]*on,T[2]*on)))}if(N)m.instanceMatrix.needsUpdate=true;
  // suara hujan dan angin, lebih redam di bawah atap
  if((X.am=(X.am||0)-(dt||.016))<0){X.am=.3;const q=!G.demo&&state==='play'&&!paused,roof=atap(w,c.x,c.z)>c.y+.3;audio.amb(q&&J==='hujan'?wt:0,q?(J==='hujan'?wt*.3:Math.max(wt,fg*.35)):0,roof)}
  if(n>.7&&wt<.2&&J==='hujan'&&!G.demo&&(X.jk=(X.jk??1)-dt)<0){X.jk=rnd(1.6,4);sfx('jangkrik',rnd(.5,1),rnd(-.7,.7))}}
const atap=(w,x,z)=>{x=Math.floor(x);z=Math.floor(z);if(x<0||z<0||x>=W||z>=D)return SEA+.86;let y=H-1;while(y>0&&!w.b[at(x,y,z)])y--;return y+1};

/* ---------- makhluk ---------- */
function tag(e){const c=document.createElement('canvas');c.width=256;c.height=56;const g=c.getContext('2d');g.font='34px "Lilita One",sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineWidth=8;g.strokeStyle='#101a30';g.strokeText(e.name,128,30);g.fillStyle=G.mode==='tim'?(e.team?'#9cc4ff':'#ffaaa2'):e.kind==='p'?'#ffe07a':'#fff';g.fillText(e.name,128,30);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthTest:!!(G.me&&foe(G.me,e)),fog:false}));s.scale.set(1.7,.37,1);s.position.y=2.16;return s}
function dropMesh(e){popB(e);if(!e.m)return;e.m.parent?.remove(e.m);if(e.tag){e.tag.material.map.dispose();e.tag.material.dispose()}e.m=null}
function mkEnt(d){
  const N=d.kind==='inti',M=d.kind==='mob'?MOBS[d.type]:N?{hw:.62,h:2,pts:0}:null;
  const e={id:String(d.id),own:d.own,kind:d.kind,type:d.type,name:String(d.name||M?.name||'').slice(0,M?20:12),skin:d.skin,kos:String(d.kos||''),v:d.v,team:d.team|0,hw:M?M.hw:.3,h:M?M.h:1.78,x:num(d.x),y:num(d.y),z:num(d.z),vx:0,vy:0,vz:0,yaw:num(d.yaw),pitch:0,hp:num(d.hp)||100,mhp:num(d.mhp)||num(d.hp)||100,alive:!!d.alive,w:0,mag:WP.map(w=>w.mag),cd:0,rl:0,blk:30,s:num(d.s),k:num(d.kl),d:num(d.dt),snap:[],ph:0,inv:0,quiet:9,ai:{t:0},pts:M?.pts||1};
  e.res=e.kind==='p'?[...RES]:null; // bot dan monster tidak kehabisan peluru
  e.mine=NET&&G.net?(e.own===NET.id||(!e.own&&NET.isHost)):true;
  e.m=N?inti(d.type):M?mob(d.type,d.v):hero(e.skin,G.mode==='tim'?e.team:-1,e.kos);e.m.visible=e.alive;G.X.sc.add(e.m);G.ents.set(e.id,e);
  if(!M){if(!G.demo&&!(e.mine&&e.kind==='p')){e.tag=tag(e);e.m.add(e.tag)}hold(e)}
  return e}
function hold(e){if(!e.m?.hand)return;e.hw0=e.w;e.m.hand.clear();const g=gun(WP[e.w].id,pisah(e.kos).warna);g.scale.setScalar(1.15);g.castShadow=true;e.m.hand.add(g)}
const pack=e=>({id:e.id,own:e.own,kind:e.kind,type:e.type,name:e.name,skin:e.skin,kos:e.kos,v:e.v,team:e.team,x:r2(e.x),y:r2(e.y),z:r2(e.z),hp:Math.ceil(e.hp),mhp:e.mhp,alive:e.alive,s:e.s,kl:e.k,dt:e.d});
function removeEnt(id){const e=G.ents.get(id);if(e){lepas(e);dropMesh(e);G.ents.delete(id)}}
function spawn(e,pos){
  if(!pos&&G.bm)pos=dekatInti();
  if(!pos){const es=[...G.ents.values()].filter(o=>o.alive&&foe(e,o)),fr=[...G.ents.values()].filter(o=>o.alive&&o!==e&&!foe(e,o)&&o.kind==='p');
    pos=G.X.w.spot((x,z)=>{let near=99;for(const o of es)near=Math.min(near,Math.hypot(o.x-x,o.z-z));let s=Math.min(near,26)+rnd(0,8);if(G.mode==='tim')s+=-Math.abs(z-(e.team?D-12:12))*1.3;if(ko(G.mode))s-=fr.length?Math.hypot(fr[0].x-x,fr[0].z-z)*.8:Math.hypot(x-W/2,z-D/2)*.5;return s})}
  const m={k:'sp',id:e.id,x:r2(pos.x),y:r2(pos.y),z:r2(pos.z),t:now()};onSpawn(m);send(m)}
function onSpawn(m){const e=G.ents.get(m.id);if(!e)return;lepas(e);e.x=num(m.x);e.y=num(m.y);e.z=num(m.z);e.vx=e.vy=e.vz=0;e.hp=e.mhp;e.alive=true;e.inv=performance.now()+(e.kind==='mob'?0:2200);e.snap.length=0;e.spT=m.t;if(!e.res)e.mag=WP.map(w=>w.mag);e.rl=0;e.m.visible=true;
  if(e.kind!=='mob'){e.yaw=Math.atan2(e.x-W/2,e.z-D/2);e.pitch=0}puff(e.x,e.y+.9,e.z,0xffffff,12,2.4,.12);if(e===G.me){$('#dead').hidden=true;setW(G.bm&&!G.bm.s?4:e.w===4?0:e.w)}}

/* ---------- balok ---------- */
function blocks(list,by){ // list: [indeks,jenis,...] dari perangkat ini
  const ch=[];for(let i=0;i<list.length;i+=2)if(edit(list[i],list[i+1]))ch.push(list[i],list[i+1]);
  if(ch.length)send({k:'b',c:ch});return ch.length/2}
function edit(i,t,quiet){const w=G.X.w,o=w.b[i];if(!w.edit(i,t))return false;const x=i%W+.5,z=(i/W|0)%D+.5,y=(i/(W*D)|0)+.5;if(!quiet){const v=hear(x,y,z);if(t===0){const q=G.bl,c=COLORS[o]||0x999999;if(q&&G.t-q.t<.4&&Math.hypot(x-q.x,y-q.y,z-q.z)<4){const l=Math.hypot(x-q.x,y-q.y,z-q.z)||1;chips(x,y,z,c,4,[(x-q.x)/l,(y-q.y)/l+.5,(z-q.z)/l],8,.24)}else{const a=cam.position,l=Math.hypot(x-a.x,y-a.y,z-a.z)||1;chips(x,y,z,c,12,[(a.x-x)/l,.3,(a.z-z)/l],1.8,.17);smoke(x,y,z,c,2,.2);sfx('brk',v,pan(x,y,z))}}else sfx('put',v,pan(x,y,z))}if(G.X.crack.i===i)G.X.crack.visible=false;G.mapD=true;if(G.bm){G.bm.rt.delete(i);if(o===B.MENARA)G.bm.tw.delete(i);if(t===B.MENARA)G.bm.tw.set(i,1)}return true}
// saat diserang, balok yang dipasang tidak bisa dirusak oleh tim sendiri
const lindung=(i,by)=>!!G.bm&&G.bm.s===1&&by?.kind==='p'&&!!G.X.w.edits.get(i);
function dent(hit,amt,by){const w=G.X.w,i=at(hit.x,hit.y,hit.z),need=BLOCKS[hit.b][3];if(need>98||lindung(i,by))return;const d=(w.dmg.get(i)||0)+amt;chips(hit.px+hit.n[0]*.1,hit.py+hit.n[1]*.1,hit.pz+hit.n[2]*.1,COLORS[hit.b],3+Math.min(4,amt),hit.n,3.2,.085);if(Math.random()<.4)smoke(hit.px,hit.py,hit.pz,0xb8b4ac,1,.11,.3);
  if(d>=need){if(blocks([i,0])&&by===G.me&&by.blk<BM()){by.blk=Math.min(BM(),by.blk+(G.bm&&HARGA[hit.b]||1));hudW()}}else{w.dmg.set(i,d);if(by===G.me){const c=G.X.crack;c.i=i;c.position.set(hit.x+.5,hit.y+.5,hit.z+.5);c.material.opacity=.12+.45*d/need;c.visible=true;c.t=1.2;sfx('tap')}}}
const pan=(x,y,z)=>{const dx=x-cam.position.x,dz=z-cam.position.z,l=Math.hypot(dx,dz);return l<1.5?0:clamp((dx*Math.cos(cam.rotation.y)-dz*Math.sin(cam.rotation.y))/l*.75,-.75,.75)};
const hear=(x,y,z)=>{const d=Math.hypot(x-cam.position.x,y-cam.position.y,z-cam.position.z);return G.demo?0:clamp(1-d/46,0,1)**1.6};

/* ---------- menembak ---------- */
// hentakan layar (p), getaran (s), serta mundur (z) dan angkat (r) senjata di tangan
const KICK=[{p:.16,s:.1,z:1.1,r:.8},{p:1.15,s:.42,z:3,r:3},{p:.85,s:.3,z:2.6,r:1.9},{p:.8,s:.28,z:2.8,r:2.4},{p:.1,s:0,z:1,r:1}];
const eye=e=>({x:e.x,y:e.y+(e.kind==='mob'?e.h*.75:EYE),z:e.z});
const dirOf=(y,p)=>[-Math.sin(y)*Math.cos(p),Math.sin(p),-Math.cos(y)*Math.cos(p)];
function boxT(o,d,e,g=.06){const lo=[e.x-e.hw-g,e.y,e.z-e.hw-g],hi=[e.x+e.hw+g,e.y+e.h+g,e.z+e.hw+g];let a=0,b=1e9;for(let i=0;i<3;i++){if(Math.abs(d[i])<1e-9){if(o[i]<lo[i]||o[i]>hi[i])return-1;continue}let t1=(lo[i]-o[i])/d[i],t2=(hi[i]-o[i])/d[i];if(t1>t2)[t1,t2]=[t2,t1];a=Math.max(a,t1);b=Math.min(b,t2);if(a>b)return-1}return a}
function shot(e,o,d,rng){const h=G.X.w.ray(o[0],o[1],o[2],d[0],d[1],d[2],rng);let t=h?h.t:rng,who=null,kk=G.ken.length?kenTembak(e,o,d,t):t,ken=kk<t;t=kk;for(const q of G.ents.values()){if(!q.alive||!foe(e,q))continue;const k=boxT(o,d,q);if(k>=0&&k<t){t=k;who=q}}
  const p=[o[0]+d[0]*t,o[1]+d[1]*t,o[2]+d[2]*t];return{t,who,p,hit:who||ken?null:h,ken:ken&&!who,head:who&&who.kind!=='mob'&&p[1]>who.y+1.32}}
function muzzle(e){if(e===G.me&&!G.demo&&!pov()){V.set(.19,-.165,-.75).applyQuaternion(cam.quaternion).add(cam.position);return[V.x,V.y,V.z]}const d=dirOf(e.yaw,e.pitch),s=Math.cos(e.yaw)*.36,c=-Math.sin(e.yaw)*.36;return[e.x+d[0]*.8+s,e.y+1.28+d[1]*.8,e.z+d[2]*.8+c]}
function fire(e,dir){
  const w=WP[e.w];if(e.cd>0||e.rl>0||!e.alive)return false;if(e.w===4)return place(e,dir);
  if(e.mag[e.w]<=0){reload(e);return false}
  e.mag[e.w]--;e.cd=w.rate;e.inv=0;const o=eye(e),O=[o.x,o.y,o.z];e.kick=1;
  if(e.w===3){const v=[dir[0]*21+e.vx*.4,dir[1]*21+3.2,dir[2]*21+e.vz*.4];const m={k:'g',id:e.id+'-'+(G.pid=(G.pid||0)+1),by:e.id,kd:'bom',o:[r2(O[0]+dir[0]*.5),r2(O[1]+dir[1]*.5),r2(O[2]+dir[2]*.5)],v:v.map(r2)};onProj(m,true);send(m)}
  else{const ends=[],dm=new Map();for(let i=0;i<w.pel;i++){const s=w.sp*(e.zoom?.45:1);let d=[dir[0]+rnd(-s,s),dir[1]+rnd(-s,s),dir[2]+rnd(-s,s)];const l=Math.hypot(...d);d=d.map(v=>v/l);const h=shot(e,O,d,w.rng);ends.push(...h.p.map(r2));
      if(h.who){let a=w.dmg*(h.head?1.6:1);if(e.w===1)a*=clamp(1.25-h.t/22,.25,1);const q=dm.get(h.who)||{a:0,head:false};q.a+=a;q.head=q.head||h.head;dm.set(h.who,q);puff(...h.p,h.who.kind==='mob'?MOBS[h.who.type].c:0xffe07a,3,2,.09,1)}
      else if(h.hit&&(e.kind==='p'||Math.random()<.35)){[h.hit.px,h.hit.py,h.hit.pz]=h.p;dent(h.hit,w.brk,e)}else if(h.ken){puff(...h.p,0xffd873,3,2.5,.05,1);sfx('logam',hear(...h.p),pan(...h.p))}}
    for(const[q,a]of dm)hurt(q,a.a,e,a.head,dir);const m={k:'f',id:e.id,w:e.w,e:ends};onFire(m);send(m)}
  if(e===G.me){sfx(w.id);const k=KICK[e.w];G.rv=(G.rv||0)+k.p*calm;G.rr=(G.rr||0)+rnd(-1,1)*k.p*.5*calm;G.shake=Math.max(G.shake||0,k.s);e.pitch=clamp(e.pitch+w.rec*(touch?.35:.8),-1.55,1.55);hudW();if(e.mag[e.w]<=0)reload(e)}
  return true}
function onFire(m){const e=G.ents.get(m.id),w=WP[m.w];if(!e||!w||!Array.isArray(m.e))return;e.kick=1;e.shT=.35;const a=muzzle(e);if(e!==G.me)sfx(w.id,hear(e.x,e.y,e.z)*.8,pan(e.x,e.y,e.z));for(let i=0;i+2<m.e.length&&i<24;i+=3)trace(a,[num(m.e[i]),num(m.e[i+1]),num(m.e[i+2])],w.c,m.w===2?.07:.035);flare(e,a,w.c,m.w);const d0=dirOf(e.yaw,e.pitch);if(m.w<2&&Math.hypot(e.x-cam.position.x,e.z-cam.position.z)<12){puff(a[0]-Math.sin(e.yaw)*-.35,a[1],a[2]+Math.cos(e.yaw)*.35,0xe9b64a,1,.2,e===G.me&&!pov()?.02:.045,1);last1(p=>{p.x=a[0]-d0[0]*.35;p.y=a[1];p.z=a[2]-d0[2]*.35;p.vx+=Math.cos(e.yaw)*rnd(1.5,2.6);p.vz-=Math.sin(e.yaw)*rnd(1.5,2.6);p.vy=rnd(2,3);p.l=p.m=1.1});if(e===G.me&&Math.random()<.5)sfx('selongsong',.8)}}
// nyala di ujung laras dan cahayanya ke balok sekitar
function flare(e,a,c,w){const d=dirOf(e.yaw,e.pitch),big=w===1||w===3,z=e===G.me&&!pov()?.36:1;for(const[l,t]of[[big?.55:.32,big?.2:.11],[big?.3:.16,big?.34:.2]])trace(a,[a[0]+d[0]*l,a[1]+d[1]*l,a[2]+d[2]*l],t>.19?0xffd873:0xfff6d8,t*z);if(big)smoke(a[0]+d[0]*.3,a[1]+d[1]*.3,a[2]+d[2]*.3,0xc9ccd4,3,.12*z,.5);glowAt(...a,(big?.9:.3)*(.35+.65*U.uN.value),c)}
function reload(e){const w=WP[e.w];if(e.rl>0||!w.rl||e.mag[e.w]>=w.mag)return;if(e.res&&e.res[e.w]<=0){if(e.mag[e.w]<=0)empty(e);return}e.rl=w.rl;if(e===G.me){sfx('reload');hudW()}}
// senjata kosong: pindah ke senjata lain yang masih berisi, atau suruh cari kotak
function empty(e){if(e!==G.me)return;const j=[0,1,2,3].find(i=>e.mag[i]+e.res[i]>0),n=performance.now();if(n-(e.emT||0)>1800){e.emT=n;flash(j===undefined?'Peluru habis! Cari kotak kuning di peta':WP[e.w].n+' habis! Cari kotak peluru')}if(j!==undefined)setW(j)}
function target(e,dir){const o=eye(e),h=G.X.w.ray(o.x,o.y,o.z,dir[0],dir[1],dir[2],6);if(!h)return null;const x=h.x+h.n[0],y=h.y+h.n[1],z=h.z+h.n[2];return kosong(x,y,z)?at(x,y,z):null}
function kosong(x,y,z){if(y<1||y>=H-2||x<1||z<1||x>=W-1||z>=D-1||G.X.w.solid(x,y,z))return false;for(const q of G.ents.values())if(q.alive&&q.x+q.hw>x&&q.x-q.hw<x+1&&q.z+q.hw>z&&q.z-q.hw<z+1&&q.y+q.h>y&&q.y<y+1)return false;for(const K of G.ken)if(y<K.y+2&&y+1>K.y&&sisi(K,x+.5,z+.5).d<.5)return false;return true}
// tembok 3x3 yang melintang dari arah pandang
function tembok(e,i){const x=i%W,z=(i/W|0)%D,y=i/(W*D)|0,sx=Math.abs(Math.sin(e.yaw))<Math.abs(Math.cos(e.yaw)),L=[];for(let j=0;j<3;j++)for(let k=-1;k<=1;k++){const X=x+(sx?k:0),Z=z+(sx?0:k);if(kosong(X,y+j,Z))L.push(at(X,y+j,Z))}return L}
const myBlock=e=>G.mode==='tim'?(e.team?B.BLUE:B.RED):B.CRATE;
function place(e,dir){const P=G.bm&&PAL[G.pl];if(P){const i=target(e,dir);if(i===null)return false;const pesan=t=>{if(!e.warnB){e.warnB=1;flash(t);setTimeout(()=>e.warnB=0,2500)}return false};
    if(e.blk<P.h)return pesan(`${P.n} butuh ${P.h} balok`);if(P.b===B.MENARA&&G.bm.tw.size>=MENARA.max)return pesan(`Paling banyak ${MENARA.max} menara`);
    const L=(P.d?tembok(e,i):[i]).slice(0,Math.floor(e.blk/P.h));e.cd=P.d?.45:WP[4].rate;e.kick=1;blocks(L.flatMap(q=>[q,P.b]));e.blk-=L.length*P.h;hudW();return true}
  if(e.blk<=0){if(e===G.me&&!e.warnB){e.warnB=1;flash('Balok habis, hancurkan balok lain dulu');setTimeout(()=>e.warnB=0,2500)}return false}const i=target(e,dir);if(i===null)return false;e.cd=WP[4].rate;e.kick=1;blocks([i,myBlock(e)]);e.blk--;if(e===G.me)hudW();return true}

function hurt(q,a,by,head,dir){ // dipanggil di perangkat penembak
  if(!q.alive||G.over)return;if(by&&by.kind!=='p')a*=DIFF[G.diff].dmg;a=Math.max(1,Math.round(a));
  if(by&&by===G.me){sfx(head?'head':'hit');mark(a,head)}
  const m={k:'h',id:q.id,a,by:by?.id,kx:dir?r2(dir[0]):0,kz:dir?r2(dir[2]):0};if(q.mine)onHurt(m);else send(m)}
function onHurt(m){const q=G.ents.get(m.id);if(!q||!q.mine||!q.alive||G.over||q.inv>performance.now())return;const a=clamp(num(m.a),0,200),by=G.ents.get(m.by);q.hp-=a;q.quiet=0;q.flash=.12;const kx=num(m.kx),kz=num(m.kz),kl=Math.hypot(kx,kz);
  if(q.kind==='p'){q.vx+=kx*2;q.vz+=kz*2}else if(kl>.01&&q.kind!=='inti'){const ms=q.type==='raja'?0:q.type==='golem'?.45:q.kind==='mob'?1:.7,v=clamp(a*.14,1.8,9)*ms*Math.min(1,kl)/kl;q.vx+=kx*v;q.vz+=kz*v;if(a>=25&&ms){q.stg=G.t+.3;q.vy=Math.max(q.vy,(2+Math.min(3,a*.04))*ms);q.ground=false}}if(by&&q.kind!=='p'&&q.kind!=='inti'){q.ai.tg=by.id;if(Math.random()<.1)say(q,q.hp<q.mhp*.35&&G.mode!=='bebas'?'mundur':'kena')}
  if(q===G.me){sfx('hurt');G.shake=Math.max(G.shake||0,Math.min(.6,.25+a*.008));G.rr=(G.rr||0)+(Math.random()<.5?-1:1)*.5*calm;hudHp();$('#hurt').classList.remove('on');void $('#hurt').offsetWidth;$('#hurt').classList.add('on');if(by){const an=Math.atan2(by.x-q.x,by.z-q.z);G.hd={a:an,t:1.2}}}
  if(q.hp<=0){q.hp=0;const d={k:'die',id:q.id,by:m.by};onDie(d,NET?.id);send(d)}}
function onDie(m){const q=G.ents.get(m.id);if(!q||!q.alive)return;const by=G.ents.get(m.by);lepas(q);q.alive=false;q.hp=0;q.m.visible=false;const c=q.kind==='mob'?MOBS[q.type].c:(HEROES.find(h=>h.id===q.skin)||HEROES[0]).c;chips(q.x,q.y+q.h/2,q.z,c,26,[0,1,0],4,q.type==='raja'?.5:.24);puff(q.x,q.y+q.h/2,q.z,c,10,4,.16,3);smoke(q.x,q.y+q.h/2,q.z,0xffffff,7,.24,1.6);if(q.type==='raja')G.shake=Math.max(G.shake||0,.7);
  if(q===G.me){sfx('dead');G.dk=by&&by!==q?by.id:null;G.dt=0;$('#dead').hidden=false;$('#deadT').textContent=by&&by!==q?`Kena ${by.name}`:'Ups!';setZoom(false)}else sfx('pop',by===G.me?1:hear(q.x,q.y,q.z),pan(q.x,q.y,q.z));
  if(by===G.me&&G.me&&foe(by,q)&&!G.over){dapat(KOIN[q.type]||KOIN.lawan);if(G.bm){by.blk=Math.min(BM(),by.blk+2);hudW()}}
  if(q.kind!=='mob'&&q.kind!=='inti')feed(by,q);
  if(isHost())hostDie(q,by);if(q.kind==='mob'||q.kind==='inti')removeEnt(q.id)}

/* ---------- proyektil dan ledakan ---------- */
// peluru biasa monster: kerusakan, gaya jatuh, warna, suara
const PB={spora:{dmg:9,gr:3,c:0xe88bd8,s:'bom'},gel:{dmg:5,gr:5,c:0x8ff06a,s:'slime'},peluru:{dmg:7,gr:2,c:0xffb52e,s:'pompa'}};
const PG={gel:()=>boxes([[0,0,0,.2,.2,.2,0x8ff06a,1]],.05),peluru:()=>boxes([[0,0,0,.17,.17,.17,0xffb52e,1]],.05),bom:()=>boxes([[0,0,0,.3,.3,.3,0x2f3446],[0,.18,0,.1,.08,.1,0xffd34d,1],[0,0,0,.32,.08,.32,0xe0483e]],.05),spora:()=>boxes([[0,0,0,.24,.24,.24,0xe88bd8,1]],.05),batu:()=>boxes([[0,0,0,.8,.8,.8,0x8f949d],[0,.1,0,.84,.2,.84,0xff7a3b,1]],.08)},pgc={};
function onProj(m,mine){if(!PG[m.kd]||!Array.isArray(m.o)||!Array.isArray(m.v))return;const g=pgc[m.kd]||(pgc[m.kd]=PG[m.kd]()),q=new THREE.Mesh(g,bodyMat());q.castShadow=true;G.X.sc.add(q);const e=G.ents.get(m.by);if(e){e.kick=1;e.shT=.35;if(e.kind!=='mob'&&m.kd==='bom')flare(e,muzzle(e),0xffc36b,3);sfx(PB[m.kd]?.s||'bom',e===G.me?1:hear(e.x,e.y,e.z)*.8,pan(e.x,e.y,e.z));if(PB[m.kd])puff(num(m.o[0]),num(m.o[1]),num(m.o[2]),PB[m.kd].c,3,.9,.09,.4)}
  G.proj.push({id:m.id,by:m.by,kd:m.kd,x:num(m.o[0]),y:num(m.o[1]),z:num(m.o[2]),vx:num(m.v[0]),vy:num(m.v[1]),vz:num(m.v[2]),l:5,mine,m:q,gr:PB[m.kd]?.gr||15})}
function projStep(dt){for(let i=G.proj.length-1;i>=0;i--){const p=G.proj[i];p.l-=dt;if(!p.stop){const n=Math.ceil(Math.hypot(p.vx,p.vy,p.vz)*dt/.35)||1,s=dt/n;for(let k=0;k<n&&!p.stop;k++){p.vy-=p.gr*s;p.x+=p.vx*s;p.y+=p.vy*s;p.z+=p.vz*s;let hit=G.X.w.solid(Math.floor(p.x),Math.floor(p.y),Math.floor(p.z)),who=null;const by=G.ents.get(p.by);
        for(const q of G.ents.values())if(!hit&&!who&&q.alive&&q.id!==p.by&&(by?foe(by,q):true)&&Math.abs(q.x-p.x)<q.hw+.25&&Math.abs(q.z-p.z)<q.hw+.25&&p.y>q.y-.1&&p.y<q.y+q.h+.2)who=q;
        if(hit||who||p.y<-5){p.stop=true;if(!p.mine)p.l=Math.min(p.l,.6);else{if(PB[p.kd]){if(who)hurt(who,PB[p.kd].dmg,by,false,[p.vx/16,0,p.vz/16]);const m={k:'x',id:p.id,p:[r2(p.x),r2(p.y),r2(p.z)],r:0,c:p.kd};onBoom(m);send(m)}else boom(p,by)}}}
      p.m.position.set(p.x,p.y,p.z);p.m.rotation.x+=dt*7;p.m.rotation.y+=dt*5;if(!lite&&Math.random()<.5)puff(p.x,p.y,p.z,PB[p.kd]?.c||0xb9bdc9,1,.3,.1,.2)}
    if(p.l<=0&&G.proj[i]===p){p.m.parent?.remove(p.m);G.proj.splice(i,1)}}}
function boom(p,by){const big=p.kd==='batu',r=big?2.4:3,w=G.X.w,L=[];const m={k:'x',id:p.id,p:[r2(p.x),r2(p.y),r2(p.z)],r};onBoom(m);send(m);
  const R=Math.ceil(r),cx=Math.floor(p.x),cy=Math.floor(p.y),cz=Math.floor(p.z);for(let y=-R;y<=R;y++)for(let z=-R;z<=R;z++)for(let x=-R;x<=R;x++){const X=cx+x,Y=cy+y,Z=cz+z;if(X<1||Z<1||Y<1||X>=W-1||Z>=D-1||Y>=H)continue;const d=Math.hypot(X+.5-p.x,Y+.5-p.y,Z+.5-p.z),b=w.get(X,Y,Z);if(b&&!liq(b)&&b!==B.BED&&!lindung(at(X,Y,Z),by)&&d<r-.3-(BLOCKS[b][3]>5?.7:0)-Math.random()*.6)L.push(at(X,Y,Z),0)}
  const n=blocks(L);if(by===G.me&&by){by.blk=Math.min(BM(),by.blk+Math.min(6,n));hudW()}
  for(const q of G.ents.values()){if(!q.alive)continue;const dx=q.x-p.x,dy=q.y+q.h/2-p.y,dz=q.z-p.z,d=Math.max(0,Math.hypot(dx,dy,dz)-q.hw);if(d>r+1.4)continue;const f=1-d/(r+1.6),l=Math.hypot(dx,dz)||1;if(q===by){q.vy=Math.max(q.vy,9*f);q.vx+=dx/l*7*f;q.vz+=dz/l*7*f}else if(!by||foe(by,q))hurt(q,(big?55:WP[3].dmg)*f,by,false,[dx/l*3*f,0,dz/l*3*f])}}
function onBoom(m){if(!Array.isArray(m.p))return;const i=G.proj.findIndex(p=>p.id===m.id);if(i>=0){G.proj[i].m.parent?.remove(G.proj[i].m);G.proj.splice(i,1)}const[x,y,z]=m.p.map(num);if(!m.r){puff(x,y,z,PB[m.c]?.c||0xe88bd8,8,2,.1,1);return}
  G.bl={x,y,z,t:G.t};const S=G.X.bl;S.position.set(x,y,z);S.t=0;S.r=m.r;S.visible=true;glowAt(x,y+.5,z,2.2,0xffa04a);smoke(x,y+.4,z,0x6a6c76,12,.5,2);smoke(x,y+.4,z,0x3e4048,6,.4,1.4);puff(x,y,z,0xffb52e,lite?14:24,7,.3,3);puff(x,y,z,0xff6a3b,lite?8:14,5,.35,2);for(const K of G.ken)if(K.mine&&K.t!=='kereta'){const a=K.x-x,b=K.z-z,l=Math.hypot(a,K.y-y,b);if(l<5){const f=(5-l)*1.6/(Math.hypot(a,b)||1);K.vx+=a*f;K.vz+=b*f;if(K.t==='mobil')K.vy+=(5-l)*1.1}}const v=hear(x,y,z);sfx('boom',v,pan(x,y,z));if(!G.demo){G.shake=Math.max(G.shake||0,v*v*1.1);G.rv=(G.rv||0)+v*v*.6*calm}}

/* ---------- pertandingan ---------- */
function begin(c){ // c: konfigurasi dari pembuat ruangan, atau buatan sendiri
  wipe();const def=MAPS.find(m=>m.id===c.map)||MAPS[0];G={g:c.g,net:!!c.net,demo:!!c.demo,mode:MODES.some(m=>m.id===c.mode)?c.mode:'bebas',map:def.id,diff:DIFF[c.diff]?c.diff:'mudah',bots:c.bots,seed:c.seed,ents:new Map(),proj:[],picks:[],ken:[],ts:c.ts||[0,0],wv:c.wv||0,lv:c.lv??0,lf:0,tl:c.tl??DUR[c.mode],over:false,X:null,ms:null,bm:null,pl:0,koin:0,me:null,ct:num(c.ct),sT:0,sc:0,hq:[],fields:new Map(),t:0};
  G.X=build(def,c.seed>>>0||1,G.mode==='bangun');const w=G.X.w;if(Array.isArray(c.ed))for(let i=0;i<c.ed.length;i+=2)w.edit(c.ed[i]|0,c.ed[i+1]|0);for(const i of w.dirty)chunk(G.X,i);w.dirty.clear();
  const myId=NET&&G.net?NET.id:'me';const mineD=c.ents.find(d=>d.id===myId);if(mineD&&!G.demo)G.me={team:mineD.team|0};
  for(const d of c.ents)mkEnt(d);G.me=G.demo?null:G.ents.get(myId)||null;
  (c.pk||[]).forEach(([x,y,z,t],i)=>{const m=new THREE.Mesh([PKG.h,PKG.a,PKG.b][t]||PKG.a,bodyMat());m.castShadow=true;m.position.set(x,y+.6,z);G.X.sc.add(m);G.picks.push({i,x,y,z,t,m,off:0})});
  if(G.mode==='misi')misiMulai(c.mi);if(G.mode==='bangun')bangunMulai(c.bg);kenMulai(c.kn);$('#bNaik').hidden=true;
  vm(true);if(!G.demo){show('');state='play';paused=false;document.body.classList.add('playing');document.body.dataset.mode=G.mode;$('#feed').textContent='';$('#dead').hidden=true;$('#boss').hidden=true;audio.music('tempur');flash(G.mode==='misi'?MISI[G.map].judul:MODES.find(m=>m.id===G.mode).name);hudHp();hudW();hudS();G.info=''}
  for(const e of[...G.ents.values()])if(e.mine&&!e.alive&&e.kind!=='mob')spawn(e)}
const PKG={a:boxes([[0,0,0,.5,.34,.34,0xffcb35],[0,.13,0,.52,.09,.36,0xe0902a],[0,.02,-.18,.12,.14,.03,0x7a4a16],[-.13,.24,0,.07,.16,.07,0xdfe6ee],[0,.26,0,.07,.2,.07,0x3f8fe0],[.13,.24,0,.07,.16,.07,0xe0483e]],.05),h:boxes([[-.13,.1,0,.2,.2,.16,0xff5b6b],[.13,.1,0,.2,.2,.16,0xff5b6b],[0,-.02,0,.42,.16,.16,0xf0394c],[0,-.14,0,.26,.12,.16,0xf0394c],[0,-.23,0,.1,.08,.16,0xf0394c],[-.16,.14,-.085,.07,.07,.02,0xffffff]],.05),b:boxes([[0,0,0,.42,.36,.36,0x3fa06b],[0,0,0,.44,.08,.38,0xffd34d],[0,.22,0,.18,.1,.18,0x2f3446]],.05)};
function config(net){ // hanya di pembuat ruangan / main sendiri
  const s=net?LB:{mode:save.mode,map:save.map,diff:save.diff,pl:[{id:'me',name:save.name.trim()||'Kamu',hero:save.hero,kos:gabung(save)}]},seed=Math.random()*1e9|0,ents=[],hum=s.pl;let diff=s.diff,bots=diff!=='tanpa';if(!bots)diff='mudah';
  hum.forEach((p,i)=>ents.push({id:p.id,own:p.id,kind:'p',name:p.name,skin:p.hero,kos:p.kos,team:s.mode==='tim'?(net?p.team:0):0,hp:100}));
  if(bots&&!ko(s.mode)){const used=hum.map(h=>h.hero),free=HEROES.map(h=>h.id).sort(()=>Math.random()-.5).sort((a,b)=>used.includes(a)-used.includes(b)),cap=touch||lite?6:8,n=Math.max(0,Math.max(cap,hum.length)-hum.length),t=[0,1].map(k=>ents.filter(e=>e.team===k).length);for(let i=0;i<n;i++){let team=0;if(s.mode==='tim'){team=t[0]<=t[1]?0:1;t[team]++}ents.push({id:'b'+i,own:'',kind:'bot',name:BOTN[i],skin:free[i%free.length],kos:Math.random()<.5?gabung({topi:pick1(TOPI).id,punggung:Math.random()<.4?pick1(PUNGGUNG).id:'',warna:Math.random()<.5?pick1(WARNA).id:''}):'',team,hp:100})}}
  const lap=s.mode==='bangun',w=new World(s.map,seed,lap),pk=[];for(let i=0;i<13;i++){const p=w.spot((x,z)=>Math.min(20,...pk.map(q=>Math.hypot(q[0]-x,q[2]-z)))+Math.random()*4-(lap&&Math.hypot(x-W/2,z-D/2)<15?20:0));pk.push([p.x,p.y,p.z,[1,0,1,2][i%4]])}
  const bg=lap?{b:[W/2+.5,w.top(W/2,D/2)+1.01,D/2+.5]}:null;if(bg){const hp=HP_MARKAS+hum.length*200;ents.push({id:'inti',own:'',kind:'inti',type:s.map,name:MISI[s.map].inti,team:0,hp,mhp:hp,alive:true,x:bg.b[0],y:bg.b[1],z:bg.b[2]})}
  return{k:'go',bg,g:++gid+Math.random(),net,mode:s.mode,map:s.map,diff,bots,seed,ents,pk,lv:nyawa(s.mode)?(s.mode==='misi'?3:2)+hum.length:0,mi:s.mode==='misi'?misiSiap(w,hum.length):null,kn:kenSiap(w)}}
const hum=()=>[...G.ents.values()].filter(e=>e.kind==='p');

/* ---------- tugas pembuat ruangan ---------- */
function hostDie(q,by){
  if(q.kind==='inti')return;q.d++;if(by&&by!==q){by.k++;by.s+=q.pts;if(G.mode==='tim')G.ts[by.team]++}else if(!ko(G.mode))q.s=Math.max(0,q.s-1);
  if(q.kind!=='mob')G.hq.push({id:q.id,t:3.2});G.scD=0;
  if(q.kind==='p'){if(by&&Math.random()<.7)say(by,'menang')}else if(G.mode!=='bebas'&&Math.random()<.35)say(pick1(pals(q)),'gugur');
  if(G.over)return;if(G.mode==='bebas'&&by&&by.s>=GOAL.bebas)finish(by.id);else if(G.mode==='tim')for(const t of[0,1])if(G.ts[t]>=GOAL.tim)finish('t'+t)}
function finish(win){if(G.over||G.demo)return;const m={k:'end',win,s:scores()};send(m);onEnd(m)}
const scores=()=>[...G.ents.values()].filter(e=>e.kind!=='mob'&&e.kind!=='inti').map(e=>[e.id,e.s,e.k,e.d]);
function announce(t,s){const m={k:'fl',t,s};onAnn(m);send(m)}
function onAnn(m){if(G.demo)return;flash(String(m.t).slice(0,60));if(['wave','win','pick','dead'].includes(m.s))sfx(m.s)}
function hostTick(dt){
  if(G.over)return;
  for(let i=G.hq.length-1;i>=0;i--){const q=G.hq[i],e=G.ents.get(q.id);q.t-=dt;if(!e||e.alive){G.hq.splice(i,1);continue}if(q.t>0)continue;if(nyawa(G.mode)){if(G.lv<=0)continue;G.lv--}G.hq.splice(i,1);revive(e)}
  if(G.mode==='monster')waves(dt);else if(G.mode==='misi')misi(dt);else if(G.bm)bangun(dt);else if(!G.demo){G.tl-=dt;if(G.tl<=0){if(G.mode==='tim')finish(G.ts[0]===G.ts[1]?'seri':G.ts[0]>G.ts[1]?'t0':'t1');else finish([...G.ents.values()].sort((a,b)=>b.s-a.s)[0]?.id)}}
  if(G.demo)return;chatter(dt);G.scD=(G.scD??0)-dt;if(G.scD<=0){G.scD=.5;const m={k:'sc',tl:r2(G.tl),s:scores(),ts:G.ts,wv:G.wv,lf:G.lf,lv:G.lv,nx:r2(G.nx||0),ct:r2(G.ct),ms:misiKirim(),bm:bangunKirim()};onScore(m);send(m)}}
function revive(e){if(e.mine)spawn(e);else NET?.to(e.own,{k:'ok',id:e.id,g:G.g})}
function waves(dt){
  const H1=hum(),mobs=[...G.ents.values()].filter(e=>e.kind==='mob'),n=Math.max(1,H1.length);
  if(H1.length&&H1.every(e=>!e.alive)&&G.lv<=0)return finish('kalah');
  if(!G.q){G.q=[];G.nx=5;return}
  if(G.nx>0){G.nx-=dt;if(G.nx<=0){G.wv++;const v=G.wv,c=3+v*2+(n-1)*2;for(let i=0;i<c;i++){const r=Math.random();G.q.push(v>=3&&r<.1+v*.018?'golem':v>=2&&r<.42?'jamur':'slimo')}if(v%5===0)G.q.unshift('raja');G.qt=0;announce(v%5===0?`Gelombang ${v}: Raja Golem datang!`:`Gelombang ${v}`,'wave')}}
  else{G.qt-=dt;if(G.q.length&&mobs.length<(lite||touch?9:12)&&G.qt<=0){G.qt=.9;addMob(G.q.shift(),n)}
    if(!G.q.length&&!mobs.length){if(G.wv>=WAVES)return finish('menang');G.nx=7;G.lv++;for(const q of[...G.hq]){const e=G.ents.get(q.id);if(e&&!e.alive)revive(e)}G.hq=[];announce('Gelombang selesai! Nyawa tim +1','win')}}
  G.lf=G.q.length+mobs.length}
function addMob(type,n,v){const M=MOBS[type],f=DIFF[G.diff],hp=Math.round(M.hp*f.hp*(1+G.wv*.05)*(type==='raja'?(.55+.45*n)*(G.wv>5?1.5:1):1)),ps=G.bm?[G.ents.get('inti')].filter(Boolean):hum().filter(e=>e.alive);if(!ps.length){G.q?.unshift(type);return}
  const t=ps[Math.random()*ps.length|0],F=G.bm?G.bm.F:field(t),gb=G.bm?.ar.length?pick1(G.bm.ar):null;let p=null;for(let i=0;i<4;i++){p=G.X.w.spot((x,z,y)=>{const d=Math.min(...ps.map(e=>Math.hypot(e.x-x,e.z-z)));return-(gb?Math.hypot(x-gb[0],z-gb[1]):Math.abs(d-21))-(F&&F[at(x,y+1,z)]===65535?60:0)+rnd(0,5)});if(!G.X.w.hits(p.x,p.y,p.z,M.hw,M.h))break}
  const d={id:'m'+(G.mid=(G.mid||0)+1),own:'',kind:'mob',type,team:9,hp,mhp:hp,alive:true,...p};if(v){d.v=v;d.name=MISI[v].bos}addEnt(d);return G.ents.get(d.id)}
function addEnt(d){send({k:'add',e:d});onAdd(d);if(d.type==='raja')say(G.ents.get(d.id),'raja',true)}

/* ---------- misi kerja sama ---------- (dijalankan pembuat ruangan, yang lain menerima keadaannya) */
// s: 0 kumpulkan, 1 jaga, 2 bos; nx: jeda sebelum tahap mulai; b: markas; i: barang; by: pembawa
function misiSiap(w,n){let b=null,F=null;for(let k=0;k<12;k++){b=w.spot((x,z)=>-Math.hypot(x-W/2,z-D/2)+rnd(0,8)-(w.hits(x+.5,w.top(x,z)+1.02,z+.5,1.6,2.4)?40:0));F=w.field(b.x,b.y,b.z);let c=0;for(const v of F)if(v!==65535)c++;if(c>1500)break}
  const i=[],ok=(x,z,y)=>F[at(x,y+1,z)];for(let k=0;k<Math.min(7,N_BARANG+n-1);k++){const p=w.spot((x,z,y)=>{const d=ok(x,z,y);return d===65535?-999:Math.min(34,d)+Math.min(16,...i.map(q=>Math.hypot(q[0]-x,q[2]-z)))+rnd(0,6)},70);i.push([p.x,p.y,p.z])}return{b:[b.x,b.y,b.z],i}}
const tiang=(k,h,w=.5)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,26,w),new THREE.MeshBasicMaterial({color:k,transparent:true,opacity:h,depthWrite:false,fog:false,blending:THREE.AdditiveBlending}));G.X.sc.add(m);return m};
function misiMulai(c){if(!c||!Array.isArray(c.b)||!Array.isArray(c.i))return;const X=G.X,b=c.b.map(num);
  G.ms={s:0,nx:6,t:0,sp:2,hp:1,b,i:c.i.slice(0,8).map(a=>({a,x:num(a[0]),y:num(a[1]),z:num(a[2]),by:'',ok:0,m:null,p:tiang(0xff5ad0,.3)})),p:tiang(0x3b9bff,.34)};
  for(const q of G.ms.i){q.m=kotak('brg'+G.map,BARANG[G.map]||BARANG.desa);q.m.castShadow=true;X.sc.add(q.m)}
  const f=kotak('bendera',[[0,.05,0,1.5,.1,1.5,0x3b7bdf],[0,.06,0,1.1,.12,1.1,0xdfe8fa],[.6,1.3,.6,.08,2.6,.08,0xdfe6ee],[.25,2.3,.6,.66,.44,.05,0x3b9bff]]);f.position.set(...b);f.castShadow=true;X.sc.add(f)}
const misiKirim=()=>{const M=G.ms;return M?{s:M.s,nx:r2(M.nx),t:r2(M.t),hp:r2(M.hp),i:M.i.map(q=>[r2(q.x),r2(q.y),r2(q.z),q.by,q.ok])}:undefined};
function misiTerima(m){const M=G.ms;if(!M||!Array.isArray(m.i))return;M.s=num(m.s);M.nx=num(m.nx);M.t=num(m.t);M.hp=num(m.hp);m.i.forEach((a,k)=>{const q=M.i[k];if(!q||!Array.isArray(a))return;const l=q.by;q.x=num(a[0]);q.y=num(a[1]);q.z=num(a[2]);q.by=String(a[3]||'');q.ok=a[4]?1:0;if(q.by&&q.by!==l)misiAmbil(q.by)})}
const misiAmbil=id=>{if(id===G.me?.id){sfx('pick');flash('Bawa ke tiang biru!')}};
function misiTahap(s){const M=G.ms,I=MISI[G.map];M.s=s;M.nx=s?7:0;M.sp=1;if(s){G.lv++;for(const q of[...G.hq]){const e=G.ents.get(q.id);if(e&&!e.alive)revive(e)}G.hq=[];announce(s===1?`Terkumpul semua! Siap-siap jaga ${I.inti}`:`${I.inti} selamat! ${I.bos} datang`,'win')}G.scD=0}
function misi(dt){const M=G.ms,I=MISI[G.map],H1=hum(),n=Math.max(1,H1.length);if(!M)return;
  if(H1.length&&H1.every(e=>!e.alive)&&G.lv<=0)return finish('kalah');
  const mobs=[...G.ents.values()].filter(e=>e.kind==='mob');
  if(M.nx>0){M.nx-=dt;if(M.nx>0)return;G.scD=0;
    if(M.s===0)announce(`Cari ${M.i.length} ${I.barang.toLowerCase()}!`,'wave');
    if(M.s===1){M.t=JAGA;const hp=HP_INTI+n*150;addEnt({id:'inti',own:'',kind:'inti',type:G.map,name:I.inti,team:0,hp,mhp:hp,alive:true,x:M.b[0],y:M.b[1],z:M.b[2]});announce(`Jaga ${I.inti} selama ${JAGA} detik!`,'wave')}
    if(M.s===2){const e=addMob('raja',n,G.map);if(!e){M.nx=1;return}M.bos=e.id;announce(`Kalahkan ${I.bos}!`,'wave')}return}
  // monster pengganggu datang sedikit demi sedikit
  const cap=Math.min(lite||touch?9:12,[3,4,2][M.s]+n*([1,2,1][M.s]));M.sp-=dt;if(M.sp<=0&&mobs.length<cap){M.sp=[4.5,2.1,6][M.s];const q=Math.random();addMob(M.s===1&&q<.12?'golem':q<.45?'jamur':'slimo',n)}G.lf=mobs.length;
  if(M.s===0){for(const q of M.i){if(q.ok)continue;const e=q.by&&G.ents.get(q.by);
      if(q.by){if(!e||!e.alive){q.by='';if(q.y<1)[q.x,q.y,q.z]=q.a;G.scD=0;continue}q.x=e.x;q.y=e.y;q.z=e.z;if(Math.hypot(e.x-M.b[0],e.z-M.b[2])<2.2&&Math.abs(e.y-M.b[1])<4){q.by='';q.ok=1;const k=M.i.filter(o=>o.ok).length;G.scD=0;if(k<M.i.length)announce(`${I.barang} ${k} dari ${M.i.length}`,'pick')}}
      else{while(q.y>1&&!G.X.w.solid(Math.floor(q.x),Math.floor(q.y-.05),Math.floor(q.z)))q.y-=1;for(const p of H1)if(p.alive&&Math.hypot(p.x-q.x,p.z-q.z)<1.4&&Math.abs(p.y-q.y)<2&&!M.i.some(o=>o.by===p.id)){q.by=p.id;misiAmbil(p.id);G.scD=0;break}}}
    if(M.i.every(q=>q.ok))misiTahap(1)}
  else if(M.s===1){M.t-=dt;const c=G.ents.get('inti');if(!c){announce(`${I.inti} hancur`,'dead');return finish('kalah')}c.quiet+=dt;if(c.quiet>3)c.hp=Math.min(c.mhp,c.hp+8*dt);M.hp=c.hp/c.mhp;if(M.t<=0){removeEnt('inti');send({k:'rem',id:'inti'});misiTahap(2)}}
  else if(!G.ents.get(M.bos))finish('menang')}
function misiHud(){const M=G.ms,I=MISI[G.map];if(!M)return'';const k=M.i.filter(q=>q.ok).length,a=M.nx>0?['Mulai dalam',Math.ceil(M.nx)]:M.s===0?[I.barang,`${k}<s>/${M.i.length}</s>`]:M.s===1?['Jaga markas',mmss(M.t)]:['Tugas terakhir','Bos'];
  return`<div><small>Tugas</small><b>${M.s+1}<s>/3</s></b></div><div><small>${a[0]}</small><b>${a[1]}</b></div>${M.s===1&&M.nx<=0?`<div><small>${I.inti}</small><b>${Math.ceil(M.hp*100)}%</b></div>`:''}<div><small>Nyawa tim</small><b class="lv">${G.lv}</b></div>`}
function misiGambar(dt){const M=G.ms,bw=M.i.find(q=>q.by&&q.by===G.me?.id);M.p.visible=M.s<2;M.p.position.set(M.b[0],M.b[1]+13,M.b[2]);M.p.material.opacity=(bw?.5:.26)+Math.sin(G.t*4)*.07;
  for(const q of M.i){const e=q.by&&G.ents.get(q.by),v=!q.ok&&M.s===0;q.p.visible=v&&!q.by;q.m.visible=v&&!(e&&e===G.me&&!pov());if(!v)continue;const x=e?e.x:q.x,y=e?(e===G.me?G.cy??e.y:e.y)+e.h+.45:q.y+.45+Math.sin(G.t*2+q.a[0])*.08,z=e?e.z:q.z;q.m.position.set(x,y,z);q.m.rotation.y=e?e.yaw:G.t;q.p.position.set(q.x,q.y+13,q.z)}}
/* ---------- bangun markas ---------- */
// s: 0 siang (membangun), 1 malam (diserang); n: malam ke berapa; t: sisa waktu; ar: arah datang monster; rd: pemain yang sudah siap
function bangunMulai(c){if(!c||!Array.isArray(c.b))return;const b=c.b.map(num),M=G.bm={s:c.s?1:0,n:num(c.n)||1,t:num(c.t)||T_AWAL,b,ar:[],ap:[],hp:1,q:[],qt:0,lf:0,rd:new Set(),sr:0,tw:new Map(),rt:new Map(),dT:0,j:0,F:null,p:tiang(0x3b9bff,.22)};M.j=jam(M.s,M.n,M.t);
  const wb=G.X.w;for(const[i,t]of wb.edits)if(t===B.MENARA)M.tw.set(i,1);if(isHost()){M.F=wb.field(...b);arahSerang()}else arahPasang(c.ar);if(G.me)G.me.blk=BALOK_AWAL;siapHud()}
// tempat datang monster malam ini, dipilih yang bisa dijangkau dengan jalan kaki
function arahSerang(){const M=G.bm,L=[];for(let k=0;k<(M.n<3?1:M.n<5?2:3);k++){const p=G.X.w.spot((x,z,y)=>{const d=Math.hypot(x-M.b[0],z-M.b[2]);return-Math.abs(d-25)*2-(M.F[at(x,y+1,z)]===65535?200:0)+Math.min(40,...L.map(q=>Math.hypot(q[0]-x,q[1]-z)))+rnd(0,9)},80);L.push([r2(p.x),r2(p.z)])}arahPasang(L)}
function arahPasang(L){const M=G.bm;if(!Array.isArray(L))return;const a=L.slice(0,4).map(q=>[num(q?.[0]),num(q?.[1])]);if(JSON.stringify(a)===JSON.stringify(M.ar))return;M.ar=a;for(const m of M.ap)m.parent?.remove(m);M.ap=a.map(q=>{const m=tiang(0xff4030,.3,.8);m.position.set(q[0],13,q[1]);return m})}
const bangunKirim=()=>{const M=G.bm;return M?{s:M.s,n:M.n,t:r2(M.t),hp:r2(M.hp),ar:M.ar,rd:M.rd.size}:undefined};
function bangunTerima(m){const M=G.bm;if(!M)return;const s=m.s?1:0,n=num(m.n);M.t=num(m.t);M.hp=num(m.hp);M.sr=num(m.rd);arahPasang(m.ar);if(s!==M.s||n!==M.n){M.s=s;M.n=n;bangunFase()}siapHud()}
// berganti siang dan malam: dijalankan di semua perangkat
function bangunFase(){const M=G.bm,e=G.me;M.aku=0;M.rd.clear();M.sr=0;if(e&&!M.s){e.blk=Math.min(BALOK_MAX,e.blk+BALOK_SIANG);if(e.alive)setW(4)}else if(e&&e.w===4)setW([0,1,2,3].find(i=>e.mag[i]+e.res[i]>0)??0);hudW();siapHud()}
function dekatInti(){const w=G.X.w,[bx,by,bz]=G.bm.b.map(Math.floor),L=[];for(let x=-3;x<=3;x++)for(let z=-3;z<=3;z++){const r=Math.max(Math.abs(x),Math.abs(z));if(r<2)continue;for(const y of[0,1,-1])if(w.solid(bx+x,by+y-1,bz+z)&&!w.hits(bx+x+.5,by+y+.01,bz+z+.5,.3,1.78)&&![...G.ents.values()].some(e=>e.alive&&Math.hypot(e.x-bx-x-.5,e.z-bz-z-.5)<.9)){L.push({x:bx+x+.5,y:by+y+.01,z:bz+z+.5});break}}return pick1(L)||w.spot((x,z)=>-Math.hypot(x-bx,z-bz))}
function siap(){const M=G?.bm;if(!M||M.s||G.over)return;M.aku=M.aku?0:1;if(isHost()){const id=G.me?.id;M.aku?M.rd.add(id):M.rd.delete(id);M.sr=M.rd.size}else send({k:'rd',a:M.aku});sfx('ui');siapHud()}
function siapHud(){hudS()}
function bangun(dt){const M=G.bm,c=G.ents.get('inti'),n=Math.max(1,hum().length),mobs=[...G.ents.values()].filter(e=>e.kind==='mob'&&e.alive);
  if(!c){announce(`${MISI[G.map].inti} hancur`,'dead');return finish('kalah')}M.hp=c.hp/c.mhp;M.t-=dt;
  for(const id of M.rd)if(!G.ents.has(id))M.rd.delete(id);M.sr=M.rd.size;
  if(!M.s){if(M.sr>=n&&M.t>3.5)M.t=3.5;if(M.t>0)return;M.s=1;M.t=M.n===MALAM?T_BOS:T_MALAM;M.q=serangan(M.n,n);M.qt=1;M.lf=M.q.length;G.wv=M.n;announce(M.n===MALAM?`Malam terakhir! ${MISI[G.map].bos} datang`:`Malam ${M.n}: monster menyerang!`,'wave');bangunFase();G.scD=0;return}
  M.qt-=dt;if(M.q.length&&M.qt<=0&&mobs.length<(lite||touch?9:12)){M.qt=1.1;const t=M.q.shift();addMob(t,n,t==='raja'?G.map:undefined)}
  G.lf=M.lf=M.q.length+mobs.length;
  if(M.t<=0){M.q=[];for(const e of mobs){const d={k:'die',id:e.id};onDie(d);send(d)}}
  else{bangunJebakan(dt,mobs);if(M.q.length||mobs.length)return}
  if(G.over)return;if(M.n>=MALAM)return finish('menang');
  M.n++;M.s=0;M.t=T_SIANG;c.hp=Math.min(c.mhp,c.hp+c.mhp*.35);M.hp=c.hp/c.mhp;arahSerang();announce(`Pagi datang! Perbaiki bentengmu, +${BALOK_SIANG} balok`,'win');bangunFase();G.scD=0}
// menara menembak monster terdekat, duri melukai yang menyentuhnya
function bangunJebakan(dt,mobs){const M=G.bm,w=G.X.w;for(const[i,cd]of M.tw){if(cd>0){M.tw.set(i,cd-dt);continue}const o={x:i%W+.5,y:(i/(W*D)|0)+1.15,z:(i/W|0)%D+.5};let b=null,bd=MENARA.jarak;for(const e of mobs){if(!e.alive)continue;const d=Math.hypot(e.x-o.x,e.y-o.y,e.z-o.z);if(d<bd&&(d<6||w.sight(o,{x:e.x,y:e.y+e.h*.6,z:e.z}))){bd=d;b=e}}M.tw.set(i,b?MENARA.jeda:.25);if(b){const m={k:'mn',o:[o.x,o.y,o.z],p:[r2(b.x),r2(b.y+b.h*.6),r2(b.z)]};menaraTembak(m);send(m);const d=bd||1;hurt(b,MENARA.dmg,null,false,[(b.x-o.x)/d*.5,0,(b.z-o.z)/d*.5])}}
  if((M.dT-=dt)>0)return;M.dT=DURI.jeda;for(const e of mobs){if(!e.alive)continue;
    // tersangkut jauh dari markas: pindahkan lebih dekat supaya malam tidak berlarut-larut
    const D0=Math.hypot(e.x-M.b[0],e.z-M.b[2]);if(!(D0>(e.bd??1e9)-1)||D0<8){e.bd=D0;e.bt=G.t}else if(G.t-e.bt>14){e.bt=G.t;e.bd=1e9;const hp=e.hp;spawn(e,w.spot((x,z,y)=>-Math.abs(Math.hypot(x-M.b[0],z-M.b[2])-10)-(M.F[at(x,y+1,z)]===65535?200:0)+rnd(0,4)));e.hp=hp;continue}
    let k=0;const q=e.hw+.18;for(let y=Math.floor(e.y-.2);y<=e.y+1&&!k;y++)for(let x=Math.floor(e.x-q);x<=Math.floor(e.x+q)&&!k;x++)for(let z=Math.floor(e.z-q);z<=Math.floor(e.z+q);z++)if(w.get(x,y,z)===B.DURI){k=1;break}if(k){hurt(e,DURI.dmg,null);e.vx*=.3;e.vz*=.3}}}
function menaraTembak(m){if(!Array.isArray(m.o)||!Array.isArray(m.p))return;const o=m.o.map(num),p=m.p.map(num);trace(o,p,0xffe27a,.06);puff(...p,0xffe27a,4,2,.08,1);glowAt(...o,.8,0xffe27a);sfx('blaster',hear(...o)*.5,pan(...o))}
function bangunHud(){const M=G.bm,n=hum().length,T=(a,b,c='')=>`<div><small>${a}</small><b class="${c}">${b}</b></div>`,m=T('Malam',`${M.n}<s>/${MALAM}</s>`);
  if(M.s)return m+T('Sisa monster',G.lf)+T(MISI[G.map].inti,Math.ceil(M.hp*100)+'%',M.hp<.35?'lv':'');
  return m+T('Waktu',mmss(M.t))+T('Balok',G.me?.blk??0)+(M.t<4?'':`<button id="bSiap"><small>${M.aku?'Tunggu teman':touch?'Sudah siap?':'Tekan Enter'}</small><b>${M.aku&&n>1?`${M.sr}/${n}`:'Mulai'}</b></button>`)}
function bangunGambar(dt){const M=G.bm,t=jam(M.s,M.n,M.t);if(Math.abs(t-M.j)>260)M.j=t;else M.j+=clamp(t-M.j,-dt*35,dt*35);M.p.position.set(M.b[0],M.b[1]+15,M.b[2]);M.p.visible=!M.s;for(const m of M.ap){m.visible=!M.s;m.material.opacity=.22+Math.sin(G.t*4)*.08}}
// pilihan balok
let palIc=null;
function palHud(){const el=$('#pal'),v=!!G?.bm&&G.me?.w===4;document.body.classList.toggle('palet',v);document.body.classList.toggle('siang',!!G?.bm&&!G.bm.s);el.hidden=!v;if(G?.bm&&!G.demo)hudS();if(!v)return;
  if(!palIc){palIc=1;const src=tex.mipmaps[0];el.innerHTML=`<button data-s="1" aria-label="Ganti ke senjata"><img alt="" src="${shots.blaster}"><span>Senjata</span></button>`+PAL.map((p,i)=>`<button data-i="${i}"><canvas width="${p.d?48:16}" height="${p.d?48:16}"></canvas><span>${p.n}</span><i>${p.d?9:p.h}</i></button>`).join('');$$('#pal canvas').forEach((c,i)=>{const g=c.getContext('2d'),u=PAL[i].u;for(let y=0;y<c.height;y+=16)for(let x=0;x<c.width;x+=16)g.drawImage(src,u%8*16,(u>>3)*16,16,16,x,y,16,16)})}
  $$('#pal [data-i]').forEach((b,i)=>{b.setAttribute('aria-pressed',i===G.pl);b.classList.toggle('mt',G.me.blk<PAL[i].h)})}
function pilihPal(i){if(!G?.bm||!PAL[i])return;G.pl=i;sfx('ui');palHud()}
$('#pal').addEventListener('pointerdown',e=>{const b=e.target.closest('button');if(!b||!playing())return;e.preventDefault();if(b.dataset.s){setW([0,1,2,3].find(i=>G.me.mag[i]+G.me.res[i]>0)??0);sfx('ui')}else pilihPal(+b.dataset.i)});$('#top').addEventListener('pointerdown',e=>{if(e.target.closest('#bSiap')&&playing()){e.preventDefault();siap()}});
// jurus bos
function jurus(e,t,d){const j=pick1(MISI[e.v].jurus),A=e.ai;A.b=rnd(3,4.6);
  if(j==='putar'){for(let i=0;i<12;i++){const a=i/12*6.283+G.t;lob(e,'peluru',[Math.cos(a)*9,2.6,Math.sin(a)*9],[e.x+Math.cos(a)*1.2,e.y+1.3,e.z+Math.sin(a)*1.2])}e.atk=.4}
  else if(j==='panggil'){if([...G.ents.values()].filter(q=>q.kind==='mob').length<8)for(let i=0;i<2;i++)addMob('slimo',1);e.atk=.4;say(e,'lihat')}
  else if(j==='lompat'&&e.ground&&d<22){e.vy=11.5*Math.sqrt(G.X.w.map.grav||1);e.ground=false;A.lj=1}
  else{const T=clamp(d/13,.6,2.2);lob(e,'batu',[(t.x-e.x)/T,(t.y-e.y-e.h*.2)/T+7.5*T,(t.z-e.z)/T])}}
// mendarat keras: yang berdiri di dekatnya terlempar, lompat untuk menghindar
function hentak(e){const m={k:'x',id:'hentak',p:[r2(e.x),r2(e.y+.3),r2(e.z)],r:2.6};onBoom(m);send(m);for(const q of G.ents.values()){if(!q.alive||!foe(e,q))continue;const dx=q.x-e.x,dz=q.z-e.z,l=Math.hypot(dx,dz)||1;if(l<6&&Math.abs(q.y-e.y)<1)hurt(q,34*(1-l/8),e,false,[dx/l*4,0,dz/l*4])}}

/* ---------- koin ---------- */
function dapat(n,diam){if(!G||G.demo||!n)return;G.koin+=n;save.koin+=n;persist();if(!diam){const e=$('#kn');e.textContent=`+${n} koin`;e.classList.remove('on');void e.offsetWidth;e.classList.add('on')}}
function onAdd(d){if(!d||G.ents.has(String(d.id))||(d.kind==='mob'&&!MOBS[d.type]))return;const e=mkEnt(d);if(e.kind==='mob')puff(e.x,e.y+.6,e.z,0x9a6bff,14,2.5,.16,2)}
function onScore(m){for(const[id,s,k,d]of m.s||[]){const e=G.ents.get(id);if(e){e.s=num(s);e.k=num(k);e.d=num(d)}}if(Array.isArray(m.ts))G.ts=m.ts.map(num);G.tl=num(m.tl);G.wv=num(m.wv);G.lf=num(m.lf);G.lv=num(m.lv);G.nx=num(m.nx);if(Number.isFinite(m.ct)&&Math.abs(m.ct-G.ct)>.7)G.ct=m.ct;if(m.ms&&!isHost())misiTerima(m.ms);if(m.bm&&!isHost())bangunTerima(m.bm);hudS()}

/* ---------- percakapan ---------- (dipilih pembuat ruangan, terdengar di semua perangkat) */
// setiap tokoh punya suara dan kalimatnya sendiri; bot memakai suara cowok atau cewek
const vox=e=>{if(e.kind==='mob')return e.type;let h=0;for(const c of e.id)h=h*31+c.charCodeAt(0)|0;return h&1&&WHO.cewek?'cewek':'cowok'};
function say(e,grp,force){if(!isHost()||G.demo||G.over||!e||!e.alive||e.kind==='p')return 0;const T=G.t;if(T<(G.syT??0)||!force&&T-(e.syT??-9)<6)return 0;const q=WHO[vox(e)]?.[grp];if(!q)return 0;let[a,n]=q;if(e.v&&e.v!=='desa'&&grp==='raja'){a=RAJA_UMUM;n=1}if(G.mode==='bebas')n={lihat:2,kena:2,menang:2}[grp]||0;if(!n)return 0;let l=a+Math.floor(Math.random()*n);for(let i=0;i<n&&(G.syR||(G.syR=[])).includes(l);i++)l=a+(l-a+1)%n;G.syR.unshift(l);G.syR.length=Math.min(G.syR.length,6);e.syT=T;G.syT=T+OFF[l][1]+.6; // satu orang bicara pada satu waktu
  const m={k:'say',id:e.id,l};onSay(m);send(m);return OFF[l][1]}
const RAJA_UMUM=LINES.findIndex((l,i)=>i>=WHO.raja.raja[0]&&!l.includes('Golem'));
const pals=(e,r=26)=>[...G.ents.values()].filter(q=>q!==e&&q.alive&&q.kind!=='p'&&q.kind!=='inti'&&!foe(e,q)&&Math.hypot(q.x-e.x,q.z-e.z)<r);
const pick1=a=>a[Math.random()*a.length|0];
function chatter(dt){ // obrolan saat mengejar, lalu temannya menjawab
  if(G.rp&&(G.rp.t-=dt)<=0){const e=G.ents.get(G.rp.id);G.rp=null;if(e?.alive)say(e,'jawab',true)}
  G.ch=(G.ch??3)-dt;if(G.ch>0)return;G.ch=rnd(4,7.5);const L=[...G.ents.values()].filter(e=>e.alive&&e.kind!=='p'&&e.ai.see&&(G.ents.get(e.ai.tg)?.kind==='p'||hum().some(h=>!foe(h,e)&&Math.hypot(h.x-e.x,h.z-e.z)<20)));const e=pick1(L);if(!e)return;
  const own=G.mode==='tim'&&hum().some(h=>h.team===e.team);const d=say(e,own&&Math.random()<.6?'kawan':'lihat');if(d&&G.mode!=='bebas'&&Math.random()<.65){const p=pick1(pals(e).filter(q=>q.type!=='raja'));if(p)G.rp={id:p.id,t:d+.7}}}
function onSay(m){const e=G.ents.get(m.id),t=LINES[m.l];if(!e||!t||!e.alive||G.demo)return;
  const d=Math.hypot(e.x-cam.position.x,e.z-cam.position.z);talk(m.l,(e.type==='slimo'?1.06:1)*rnd(.98,1.02),e.type==='raja'?1:clamp(1.05-d/42,.12,.95));
  bubble(e,t,Math.max(2,OFF[m.l][1]+.5));const l=document.createElement('li'),b=document.createElement('b');b.textContent=e.name;if(G.mode==='tim')b.className=e.team?'tb':'tr';l.append(b,': '+t);feedAdd(l)}
function bubble(e,t,dur){if(e.bb)popB(e);const c=document.createElement('canvas'),g=c.getContext('2d'),F='30px "Lilita One",sans-serif';g.font=F;const w=Math.ceil(g.measureText(t).width)+36;c.width=w;c.height=70;g.font=F;g.fillStyle='#0e1830';g.fillRect(0,0,w,54);g.fillRect(w/2-10,54,20,8);g.fillRect(w/2-5,62,10,8);g.fillStyle='#fff';g.fillRect(4,4,w-8,46);g.fillRect(w/2-6,50,12,6);g.fillStyle='#16233f';g.textAlign='center';g.textBaseline='middle';g.fillText(t,w/2,28);
  const x=new THREE.CanvasTexture(c);x.colorSpace=THREE.SRGBColorSpace;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:x,transparent:true,depthTest:false,fog:false}));s.renderOrder=5;s.center.set(.5,0);s.a=w/70;G.X.sc.add(s);e.bb=s;e.bbT=e.bbD=dur}
function popB(e){const s=e.bb;if(!s)return;s.parent?.remove(s);s.material.map.dispose();s.material.dispose();e.bb=null}
function bubbles(dt){for(const e of G.ents.values()){const s=e.bb;if(!s)continue;if((e.bbT-=dt)<=0||!e.alive){popB(e);continue}const y=e.y+e.h+(e.tag?.75:.3);s.position.set(e.x,y,e.z);const k=clamp(s.position.distanceTo(cam.position)*.062,.32,2.1)*cam.fov/75*Math.min(1,(e.bbD-e.bbT)*9+.3);s.scale.set(k*s.a,k,1)}}

/* ---------- otak bot dan monster (di perangkat pembuat ruangan) ---------- */
function field(t){let f=G.fields.get(t.id);const n=G.t;if((!f||n-f.t>.7)&&G.fb>0){G.fb--;if(!f)G.fields.set(t.id,f={});f.t=n;f.f=G.X.w.field(t.x,t.y,t.z)}return f?.f}
function next(F,x,y,z){let b=null,bd=F[at(x,y,z)];for(const[a,c]of[[1,0],[-1,0],[0,1],[0,-1]]){const X=x+a,Z=z+c;if(X<0||Z<0||X>=W||Z>=D)continue;for(let Y=y+1;Y>=Math.max(1,y-5);Y--){const v=F[at(X,Y,Z)];if(v<bd){bd=v;b=[X,Y,Z]}if(v!==65535)break}}return b}
function route(e,t){const F=field(t);if(!F)return null;let x=Math.floor(e.x),y=clamp(Math.floor(e.y+.1),1,H-3),z=Math.floor(e.z);for(let i=0;i<5&&y>1&&F[at(x,y,z)]===65535;i++)y--;if(F[at(x,y,z)]===65535)return null;const a=next(F,x,y,z);if(!a)return null;const b=next(F,...a);let g=a;if(b&&a[1]===y&&b[1]===y&&(b[0]!==x&&b[2]!==z)){const o=[x+b[0]-a[0],y,z+b[2]-a[2]];if(!G.X.w.solid(...o)&&!G.X.w.solid(o[0],y+1,o[2])&&G.X.w.solid(o[0],y-1,o[2]))g=b}
  const dx=g[0]+.5-e.x,dz=g[2]+.5-e.z,l=Math.hypot(dx,dz)||1;return[dx/l,dz/l]}
const turn=(a,b,m)=>{let d=(b-a)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return a+clamp(d,-m,m)};
function brain(e,dt){
  const A=e.ai,w=G.X.w,f=DIFF[G.diff],mb=e.kind==='mob';A.t-=dt;
  if(A.t<=0||!G.ents.get(A.tg)?.alive){A.t=rnd(.4,.8);let b=null,bs=1e9;for(const q of G.ents.values()){if(!q.alive||!foe(e,q))continue;let s=Math.hypot(q.x-e.x,(q.y-e.y)*1.5,q.z-e.z);if(q.id===A.tg)s*=.75;if(!mb&&s<45&&w.sight(eye(e),eye(q)))s*=.5;if(q.kind==='inti')s*=e.id.charCodeAt(e.id.length-1)%3?.45:1.3;if(s<bs){bs=s;b=q}}A.tg=b?.id}
  const t=G.ents.get(A.tg);let mx=0,mz=0,hop=false;
  if(t){const dx=t.x-e.x,dy=t.y-e.y,dz=t.z-e.z,d=Math.hypot(dx,dz)||.01;A.lc=(A.lc||0)-dt;if(A.lc<=0){A.lc=.2;A.see=d<(G.vis||60)&&w.sight(eye(e),{x:t.x,y:t.y+t.h*.7,z:t.z})}A.st=A.see?(A.st||0)+dt:0;
    const go=route(e,t);
    if(mb){const M=MOBS[e.type],rch=e.hw+1.15,near=d<rch&&Math.abs(dy)<e.h*.8+.6;let sp=M.sp*f.sp;
      if(e.type==='jamur'&&A.see&&d<15){if(d<6){mx=-dx/d;mz=-dz/d}if(e.cd<=0){e.cd=rnd(1.7,2.5)/f.sp;shootAt(e,t,'spora',14)}}
      else if(!near){if(go)[mx,mz]=go;else{mx=dx/d;mz=dz/d}}
      // slimo dan golem juga menembak dari jauh
      if(e.type==='slimo'||e.type==='golem'){const g=e.type==='golem';A.gn=(A.gn??rnd(1,3))-dt;if(A.gn<=0&&A.see&&d>3&&d<(g?15:12)){A.gn=(g?rnd(2.8,4):rnd(2.4,3.8))/f.sp;if(g)for(const s of[-.09,0,.09])shootAt(e,t,'peluru',17,s);else shootAt(e,t,'gel',13)}}
      const tp=clamp(Math.atan2(dy+t.h*.5-e.h*.7,d),-.9,.9);e.pitch+=(tp-e.pitch)*Math.min(1,dt*5);
      if(e.type==='raja'){A.b=(A.b??4)-dt;if(e.v&&A.see&&A.b<=0&&Math.random()<.65)jurus(e,t,d);else if(A.see&&d>4&&A.b<=0){A.b=rnd(3,4.5);const T=clamp(d/13,.6,2.2);lob(e,'batu',[dx/T,(dy-e.h*.2)/T+7.5*T,dz/T])}}
      if(near&&e.cd<=0){e.cd=e.type==='slimo'?.9:1.4;e.atk=.4;e.shT=.4;hurt(t,M.dmg,e,false,[dx/d*2,0,dz/d*2]);sfx(e.type==='slimo'?'slime':'smash',hear(e.x,e.y,e.z),pan(e.x,e.y,e.z))}
      if(e.type==='slimo'){if(e.ground){A.h=(A.h||0)-dt;if(A.h<=0&&(mx||mz)){A.h=rnd(.12,.4);e.vy=7.7*Math.sqrt(G.X.w.map.grav||1);sfx('slime',hear(e.x,e.y,e.z)*.5,pan(e.x,e.y,e.z))}else{mx=mz=0}}else sp*=1.5}
      e.yaw=turn(e.yaw,Math.atan2(-(mx||dx),-(mz||dz)),dt*7);A.ms=sp;
      A.sk=(A.sk||0)+dt;if(A.sk>1.3){A.sk=0;const p=left(e,t,d),o=A.pd??1e9;A.pd=p;if(p>o-1&&!near&&!(e.type==='jamur'&&A.see&&d<15)){const l=Math.hypot(mx,mz);smash(e,l?mx/l:dx/d,l?mz/l:dz/d,t)}}}
    else{const err=f.err*(1+Math.min(1,Math.hypot(t.vx,t.vz)/8));A.nz=(A.nz||0)-dt;if(A.nz<=0){A.nz=rnd(.25,.6);A.ex=rnd(-err,err);A.ey=rnd(-err,err)*.7}
      const want=d<7?1:d>30?2:0;if(e.rl<=0&&e.cd<=0&&A.w!==want&&(A.wt=(A.wt||0)-dt)<=0){A.wt=2.5;A.w=want;e.w=want;hold(e)}
      if(A.see){const ty=Math.atan2(-dx,-dz)+A.ex,tp=Math.atan2(dy+t.h*.62-EYE,d)+A.ey;e.yaw=turn(e.yaw,ty,dt*(4+6*(1-f.re)));e.pitch+=clamp(tp-e.pitch,-dt*4,dt*4);A.sd=(A.sd||0)-dt;if(A.sd<=0){A.sd=rnd(.6,1.5);A.s=Math.random()<.5?-1:1;A.f=d>18?1:d<6?-.7:rnd(-.4,.7);hop=Math.random()<.18*f.sp}
        const ux=dx/d,uz=dz/d;mx=-uz*A.s+ux*A.f;mz=ux*A.s+uz*A.f;if(go&&d>22){mx=go[0]+mx*.3;mz=go[1]+mz*.3}const l=Math.hypot(mx,mz)||1;mx/=l;mz/=l;
        const off=Math.abs(turn(0,ty-e.yaw,9));if(A.st>f.re&&off<.12&&e.rl<=0&&e.cd<=0){const keep=e.w;A.bm=(A.bm||rnd(5,14))-1;if(A.bm<=0&&d>7&&d<24&&e.mag[3]>0){e.w=3;A.bm=rnd(14,40);fire(e,dirOf(e.yaw,e.pitch+d*.007));e.w=keep}else fire(e,dirOf(e.yaw,e.pitch));e.cd*=f.rate}}
      else{if(go)[mx,mz]=go;else{mx=dx/d;mz=dz/d}e.yaw=turn(e.yaw,Math.atan2(-mx,-mz),dt*7);e.pitch*=.9;A.sk=(A.sk||0)+dt;if(A.sk>1.2){const mv=Math.hypot(e.x-(A.ox??1e9),e.z-(A.oz??1e9));A.sk=0;A.ox=e.x;A.oz=e.z;if(mv<.7)smash(e,dx/d,dz/d,t)}}
      A.ms=SPEED*.82*f.sp;if(e.mag[e.w]<=0)reload(e)}}
  if(A.lj){if(!e.ground)A.lj=2;else if(A.lj===2){A.lj=0;hentak(e)}mx*=2.2;mz*=2.2}
  walk(e,mx*(A.ms||2),mz*(A.ms||2),hop,dt)}
// sisa jarak tempuh ke sasaran, untuk tahu apakah sedang tersangkut
function left(e,t,d){const F=G.fields.get(t.id)?.f;if(F){const x=Math.floor(e.x),z=Math.floor(e.z);for(let y=clamp(Math.floor(e.y+.1),1,H-3),i=0;i<5&&y>0;i++,y--){const v=F[at(x,y,z)];if(v!==65535)return v}}return d}
// ujung laras monster: di sisi kanan badannya
function mobGun(e){const s=e.hw*(e.type==='golem'||e.type==='raja'?1.1:.9),y=e.type==='slimo'?.44:e.type==='jamur'?.5:e.h*.7;return[e.x+Math.cos(e.yaw)*s,e.y+y,e.z-Math.sin(e.yaw)*s]}
function shootAt(e,t,kd,sp,side=0){const o=mobGun(e),x=t.x+t.vx*.2-o[0],y=t.y+t.h*.5-o[1],z=t.z+t.vz*.2-o[2],d=Math.hypot(x,z)||1,T=d/sp,c=Math.cos(side),s=Math.sin(side);lob(e,kd,[(x*c-z*s)/T,y/T+PB[kd].gr/2*T,(x*s+z*c)/T],o)}
function lob(e,kd,v,o=mobGun(e)){const m={k:'g',id:e.id+'-'+(G.pid=(G.pid||0)+1),by:e.id,kd,o:o.map(r2),v:v.map(r2)};onProj(m,true);send(m)}
// di mode bangun markas, balok buatan pemain harus dipukul beberapa kali
function retak(e,x,y,z){if(!G.bm)return true;const i=at(x,y,z),b=G.X.w.b[i],k=G.X.w.edits.get(i)===b&&KUAT[b]||1,d=(G.bm.rt.get(i)||0)+(e.type==='golem'?2:e.type==='raja'?4:1);if(d>=k+(k>1&&G.diff==='mudah'?1:0))return true;G.bm.rt.set(i,d);chips(x+.5,y+.5,z+.5,COLORS[b],6,[0,.5,0],2.5,.12);return false}
function smash(e,dx,dz,t){let kena=0;const w=G.X.w,big=e.hw>.5,n=big?1:0,L=[],cx=Math.floor(e.x+dx*(e.hw+.6)),cz=Math.floor(e.z+dz*(e.hw+.6)),up=t.y>e.y+1.5?1:0,hh=Math.ceil(e.h)+up;for(let y=0;y<hh;y++)for(let a=-n;a<=n;a++)for(let b=-n;b<=n;b++){const X=cx+a,Y=Math.floor(e.y+.1)+y,Z=cz+b;if(X<1||Z<1||X>=W-1||Z>=D-1||Y>=H||!w.solid(X,Y,Z))continue;if(!retak(e,X,Y,Z)){kena=1;continue}L.push(at(X,Y,Z),0);if(!big&&L.length>=4)break}if(L.length){blocks(L);sfx('smash',hear(e.x,e.y,e.z)*.6,pan(e.x,e.y,e.z));e.atk=.4}else if(kena){sfx('tap',hear(e.x,e.y,e.z),pan(e.x,e.y,e.z));e.atk=.4}else if(e.ground)e.vy=JUMP}

/* ---------- gerak ---------- */
function walk(e,wx,wz,jump,dt){
  e.wx=wx;e.wz=wz;  const k=Math.min(1,dt*(e.stg>G.t?2.5:e.ground?13:4.5)),w=G.X.w;if(e.water){wx*=.62;wz*=.62}e.vx+=(wx-e.vx)*k;e.vz+=(wz-e.vz)*k;const gs=Math.sqrt(w.map.grav||1);e.vy-=(e.water?9:GRAV*(w.map.grav||1))*dt;if(e.water){e.vy=Math.max(e.vy,-2.5);if(jump||wx||wz)e.vy=Math.min(3.6,e.vy+(jump?34:15)*dt)}
  if(jump&&e.ground&&!e.water){e.vy=JUMP;if(e===G.me)sfx('jump')}
  const g=e.ground,ox=e.vx,oz=e.vz,side=w.move(e,dt);
  if(side&&(g||e.water)&&(wx||wz)&&e.vy<=.01+(e.water?4:0)){const l=Math.hypot(wx,wz),ax=e.x+wx/l*.45,az=e.z+wz/l*.45;if(!w.hits(ax,e.y+1.05,az,e.hw,e.h-.05)&&!w.hits(e.x,e.y+1.05,e.z,e.hw,e.h-.05))e.vy=e.water?6.5:7.55*gs}
  // balok pelontar dan lava (monster kebal dan terlalu berat untuk dilontarkan)
  if(e.kind!=='mob'&&!G.over){if(e.ground&&w.get(Math.floor(e.x),Math.floor(e.y-.3),Math.floor(e.z))===B.PAD){e.vy=17*(w.map.grav?gs*1.4:1);e.ground=false;sfx('jump',e===G.me?1:hear(e.x,e.y,e.z)*.6,pan(e.x,e.y,e.z));puff(e.x,e.y+.2,e.z,0xff5ad0,8,2.5)}
    if(e.hot&&G.t>(e.hotT||0)){e.hotT=G.t+.6;e.vy=10;puff(e.x,e.y+.3,e.z,0xff9a2e,12,3);{const q=e.dor&&G.t-e.dorT<3?G.ents.get(e.dor):null;hurt(e,12,q&&foe(q,e)?q:null)}if(e===G.me&&G.t>(G.lvT||0)){G.lvT=G.t+6;flash('Awas, lava panas!')}}}
  if(e.y<-8){e.y=H-4;e.vy=0}e.x=clamp(e.x,1.2,W-1.2);e.z=clamp(e.z,1.2,D-1.2)}

/* ---------- kontak fisik ---------- */
// Semua badan padat: tidak bisa ditembus, saling mendorong sesuai berat, dan bisa diinjak kepalanya.
// Online: tiap perangkat menghitung tabrakan yang sama dari arah jalan (wx, wz) kedua pihak. Badan milik perangkat lain digeser sementara
// (ox, oz) supaya dorongan langsung terlihat, lalu dicocokkan lagi dengan kiriman aslinya di maya().
const BERAT={slimo:.7,jamur:.9,golem:4,raja:14},berat=e=>e.kind==='inti'?1e6:BERAT[e.type]||1;
function geser(e,dx,dz){const w=G.X.w;let ok=true;if(dx){if(w.hits(e.x+dx,e.y+.02,e.z,e.hw,e.h-.04))ok=false;else e.x+=dx}if(dz){if(w.hits(e.x,e.y+.02,e.z+dz,e.hw,e.h-.04))ok=false;else e.z+=dz}return ok}
function maya(e,dt,px,pz){const nx=e.vx,nz=e.vz,on=G.t-(e.kT??-9)<.12;
  if(on){const k=Math.min(1,dt*13);e.vx=px+((e.wx||0)-px)*k;e.vz=pz+((e.wz||0)-pz)*k;e.ox=(e.ox||0)+(e.vx-nx)*dt;e.oz=(e.oz||0)+(e.vz-nz)*dt}
  if(e.ox||e.oz){const q=Math.exp(-dt*(on?.5:4)),l=Math.hypot(e.ox,e.oz),c=l>1.6?1.6/l:1;e.ox*=q*c;e.oz*=q*c;if(l<.004)e.ox=e.oz=0;const ox=e.ox,oz=e.oz;if(!geser(e,ox,oz)){e.ox*=.8;e.oz*=.8}}}
const dorong=(e,x,z)=>{const a=e.x,b=e.z;geser(e,x,z);if(!e.mine){e.ox=(e.ox||0)+e.x-a;e.oz=(e.oz||0)+e.z-b}};
function kontak(dt){
  const L=[];for(const e of G.ents.values())if(e.alive&&e.kn===undefined)L.push(e);
  for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const a=L[i],b=L[j];if(!a.mine&&!b.mine)continue;
    const r=a.hw+b.hw+.06;let dx=a.x-b.x,dz=a.z-b.z;if(Math.abs(dx)>r||Math.abs(dz)>r)continue;const ya=a.y+a.h,yb=b.y+b.h;if(ya<b.y-.05||yb<a.y-.05)continue;
    let d=Math.hypot(dx,dz);if(d>=r)continue;if(d<.01){dx=a.id<b.id?1:-1;dz=0;d=1}else{dx/=d;dz/=d}const p=d===1&&dz===0&&a.x===b.x?r:r-d;
    // injak kepala: yang di atas berdiri dan ikut terbawa (monster tergelincir)
    const up=a.y>b.y?a:b,lo=up===a?b:a,top=lo.y+lo.h;if(up.y>top-.5){if(!up.mine)continue;if(up.kind==='mob'){const s=up===a?1:-1;up.vx+=dx*s*14*dt;up.vz+=dz*s*14*dt;continue}
      if(up.vy<=Math.max(0,lo.mine?lo.vy:0)+.01&&!G.X.w.hits(up.x,top+.002,up.z,up.hw,up.h)){if(up.vy<-6&&up===G.me)sfx('senggol',.8);up.y=top+.001;up.vy=Math.max(0,lo.mine&&!lo.ground?lo.vy:0);up.ground=true;geser(up,lo.vx*dt,lo.vz*dt)}continue}
    const ma=berat(a),mb=berat(b),w=G.X.w,stuck=(e,x,z)=>w.hits(e.x+x*.07,e.y+.02,e.z+z*.07,e.hw,e.h-.04);
    let sa=mb/(ma+mb),sb=1-sa;if(stuck(a,dx,dz)){sb=1;sa=0}else if(stuck(b,-dx,-dz)){sa=1;sb=0}
    const vn=(a.vx-b.vx)*dx+(a.vz-b.vz)*dz;
    if(vn<0){if(vn<-3.5&&G.t>(a.sgT||0)){a.sgT=b.sgT=G.t+.5;const m=a===G.me||b===G.me;sfx('senggol',m?.9:hear(a.x,a.y,a.z)*.6,m?0:pan(a.x,a.y,a.z))}
      a.vx-=vn*sa*dx;a.vz-=vn*sa*dz;b.vx+=vn*sb*dx;b.vz+=vn*sb*dz;a.dor=b.id;b.dor=a.id;a.dorT=b.dorT=G.t}
    const g=Math.max(0,p-.01)*.5;a.kT=b.kT=G.t;if(sa)dorong(a,dx*g*sa,dz*g*sa);if(sb)dorong(b,-dx*g*sb,-dz*g*sb)}}

/* ---------- kendaraan ---------- */
// Yang menggerakkan: perangkat sopirnya, atau pembuat ruangan kalau kosong. Kursi dibagi oleh pembuat ruangan.
// K.p: id penumpang (pertama = sopir). Kereta hanya punya letak di rel (s) dan laju (u).
function kenSiap(w){const L=[],id=w.map.id;if(id==='berapi')return w.L?[]:[['kereta',0,0,0,0,0],['kereta',0,0,0,0,PANJANG/2]];
  if(id==='bulan'){for(let i=0;i<3;i++){let b=null;for(let k=0;k<12;k++){const p=w.spot((x,z)=>Math.min(20,...L.map(q=>Math.hypot(q[1]-x,q[3]-z)))-Math.abs(Math.hypot(x-36,z-36)-(w.L?24:15))+Math.random()*3);if(!w.hits(p.x,p.y+.05,p.z,1.2,1.6)){b=p;break}}if(b)L.push(['mobil',b.x,b.y,b.z,Math.atan2(b.x-36,b.z-36),0])}return L}
  if(id==='bajak')for(const[tx,tz]of[[17,24],[50,24],[55,68.5]]){let b=null,bs=1e9;for(let z=3;z<D-2;z++)for(let x=3;x<W-2;x++){const d=Math.hypot(x-tx,z-tz);if(d<bs&&muat(w,x,z,1.5)){bs=d;b=[x,z]}}if(b)L.push(['perahu',b[0],SEA+.5,b[1],tz>60?-Math.PI/2:0,0])}
  return L}
// perahu butuh air di bawah seluruh lambungnya dan ruang kosong di atasnya
function muat(w,x,z,r=.85){for(const a of[-r,0,r])for(const b of[-r,0,r]){const X=Math.floor(x+a),Z=Math.floor(z+b);if(X<0||Z<0||X>=W||Z>=D||!liq(w.b[at(X,SEA,Z)]))return false}return !w.hits(x,SEA+1.02,z,r,1.5)}
function kenMulai(L){G.ken=[];if(!Array.isArray(L))return;L.slice(0,8).forEach(([t,x,y,z,yaw,s,p],i)=>{const S=KEN[t];if(!S)return;const m=bentuk(t),K={i,id:'ken'+i,kind:'ken',t,S,type:t,x:num(x),y:num(y),z:num(z),yaw:num(yaw),s:num(s),u:0,vx:0,vy:0,vz:0,wx:0,wz:0,hw:S.hw,h:S.h,alive:true,p:[],snap:[],ix:0,iz:0,tb:0,tc:0,pt:0,rl:0,vis:0,m,rm:new Map()};K.home=[K.x,K.y,K.z,K.yaw,K.s];if(t==='kereta')diRel(K,0);K.py=K.yaw;G.X.sc.add(m);G.ken.push(K);onKursi({i,p:p||[]})})}
const diRel=(K,dt)=>{const p=rel(K.s),h=Math.hypot(p.dx,p.dz);K.x=p.x;K.y=p.y;K.z=p.z;K.yaw=Math.atan2(-p.dx,-p.dz);K.pt=Math.atan2(p.dy,h);K.vx=p.dx*K.u;K.vz=p.dz*K.u;K.vy=p.dy*K.u;return p};
const sopir=K=>K.p.length?G.ents.get(K.p[0]):null,kenMine=K=>{const e=sopir(K);return e?e.mine:isHost()};
const naikK=e=>e&&e.kn!==undefined?G.ken[e.kn]:null;
// letak badan lain terhadap kendaraan: jarak ke sisi terdekat dan arah menjauhinya
function sisi(K,x,z){const c=Math.cos(K.yaw),s=Math.sin(K.yaw),a=x-K.x,b=z-K.z,lx=a*c-b*s,lz=a*s+b*c,{hx,hz}=K.S,px=clamp(lx,-hx,hx),pz=clamp(lz,-hz,hz);let ux=lx-px,uz=lz-pz,d=Math.hypot(ux,uz);
  if(d<1e-4){const ex=hx-Math.abs(lx),ez=hz-Math.abs(lz);if(ex<ez){ux=lx<0?-1:1;uz=0;d=-ex}else{ux=0;uz=lz<0?-1:1;d=-ez}}else{ux/=d;uz/=d}return{d,x:ux*c+uz*s,z:uz*c-ux*s}}
// kursi
function onKursi(m){const K=G.ken[m.i|0];if(!K||!Array.isArray(m.p))return;const old=K.p,w0=sopir(K)?.id;K.p=m.p.map(String).filter(id=>G.ents.has(id)).slice(0,2);
  for(const id of old)if(!K.p.includes(id)){const e=G.ents.get(id);if(e&&e.kn===K.i)keluar(e,K)}
  K.p.forEach((id,j)=>{const e=G.ents.get(id),b=e.kn===undefined;e.kn=K.i;e.ks=j;if(b){e.snap.length=0;e.ox=e.oz=0;if(e===G.me){sfx('put');flash(j?`Kamu menumpang ${K.S.n}`:`Kamu menyetir ${K.S.n}`);setZoom(false);if(K.t==='kereta'){const d=Math.cos(K.yaw-e.yaw)<0?Math.PI:0;e.yaw=K.yaw+d;e.pitch=(d?-1:1)*K.pt*.5-.1}}}});
  if(sopir(K)?.id!==w0){K.snap.length=0;K.ix=K.iz=0}}
function lepas(e){const K=naikK(e);if(!K)return;K.p=K.p.filter(id=>id!==e.id);K.p.forEach((id,j)=>{const q=G.ents.get(id);if(q)q.ks=j});K.snap.length=0;K.ix=K.iz=0;e.kn=undefined}
// turun di sisi yang kosong; kalau semua terhalang, berdiri di atasnya
function keluar(e,K){e.kn=undefined;if(!e.mine||!e.alive)return;const w=G.X.w,c=Math.cos(K.yaw),s=Math.sin(K.yaw),{hx,hz}=K.S;let b=null,bs=-1;
  for(const[a,f]of[[-hx-.5,0],[hx+.5,0],[0,hz+.5],[0,-hz-.5]])for(const u of[.1,1.1,2.1]){const x=clamp(K.x+a*c+f*s,1.3,W-1.3),z=clamp(K.z-a*s+f*c,1.3,D-1.3),y=K.y+u;if(w.hits(x,y,z,e.hw,e.h))continue;let g=Math.floor(y);while(g>0&&!w.b[at(Math.floor(x),g,Math.floor(z))])g--;const t=w.b[at(Math.floor(x),g,Math.floor(z))],q=(t===B.LAVA?0:liq(t)?50:100)-(y-g)*2-u;if(q>bs){bs=q;b=[x,y,z]}break}
  if(b&&bs>40)[e.x,e.y,e.z]=b;else{e.x=K.x;e.y=K.y+K.h+.02;e.z=K.z}e.vx=K.vx*.5;e.vz=K.vz*.5;e.vy=2;e.ground=false;e.snap.length=0;if(e===G.me){G.cy=undefined;sfx('jump')}}
function mintaKursi(i,a){const m={k:'nk',i,a,id:G.me.id};if(isHost())bagiKursi(m);else{if(!a){const K=G.ken[i],e=G.me;if(K&&e.kn===i){lepas(e);keluar(e,K)}}send(m)}}
function bagiKursi(m){const K=G.ken[m.i|0],e=G.ents.get(String(m.id));if(!K||!e||G.over)return;let p=K.p.filter(id=>id!==e.id);if(m.a){const o=sopir(K);if(!e.alive||e.kn!==undefined||p.length>=2||o&&foe(o,e))p=K.p;else p.push(e.id)}const q={k:'kn',i:K.i,p};onKursi(q);send(q)}
function dekat(e){if(!e.alive||G.over)return null;let b=null,bd=1.5;for(const K of G.ken){const o=sopir(K);if(K.p.length>=2||o&&foe(o,e)||Math.abs(e.y-K.y-.3)>2.4)continue;const d=sisi(K,e.x,e.z).d-e.hw;if(d<bd){bd=d;b=K}}return b}
function tombolNaik(){const e=G?.me;if(!playing()||!e?.alive)return;if(e.kn!==undefined)mintaKursi(e.kn,0);else{const K=dekat(e);if(K)mintaKursi(K.i,1)}}
function naikHud(){const e=G.me,b=$('#bNaik'),K=e.kn!==undefined?G.ken[e.kn]:e.alive?dekat(e):null,t=!K?'':(e.kn!==undefined?'Turun':'Naik')+(touch?'':' (E)');if(b.hidden===!!K)b.hidden=!K;if(t&&b.lastChild.data!==t)b.lastChild.data=t}
// gerak: sopir mengarahkan ke arah yang ditekan, seperti berjalan
function kenJalan(K,dt){const w=G.X.w,S=K.S,o=sopir(K),mine=o&&o===G.me&&!G.over;let ix=mine?K.ix:0,iz=mine?K.iz:0;const n=Math.min(1,Math.hypot(ix,iz)),lompat=mine&&K.lj&&!K.lk;K.lk=mine&&K.lj;K.tb=Math.max(0,K.tb-dt);K.tc=Math.max(0,K.tc-dt);
  if(lompat&&S.lompat==='turbo'&&K.tc<=0){K.tb=1.3;K.tc=4;sfx('bom',.8);G.rv=(G.rv||0)-.5*calm}
  if(K.t==='kereta'){const p=diRel(K,0),h=Math.hypot(p.dx,p.dz)||1,a0=(ix*p.dx+iz*p.dz)/h,a=Math.abs(a0)>.2*n?Math.sign(a0)*n:0;
    if(!K.p.length){const d=bungkus(K.home[4]-K.s+PANJANG/2)-PANJANG/2,L=G.ken.find(q=>q!==K&&q.p.length&&Math.abs(q.u)>1&&(k=>k*q.u>0&&Math.abs(k)<14)(bungkus(K.s-q.s+PANJANG/2)-PANJANG/2)),v=L?L.u*1.15:clamp(d*1.2,-4,4);K.u+=(v-K.u)*Math.min(1,dt*(L?4:1.5))} // memberi jalan untuk kereta yang berisi
    else{const mx=S.v*(K.tb>0?1.35:1);K.u+=a*S.ac*dt*(K.tb>0?2.2:1)-p.dy*8.5*dt;K.u*=1-dt*(n>.1?.16:.5);if(n<.1&&Math.abs(K.u)<.4&&Math.abs(p.dy)<.12)K.u*=.9;K.u=clamp(K.u,-mx,mx)}
    for(const q of G.ken)if(q!==K&&q.t==='kereta'){const d=bungkus(q.s-K.s+PANJANG/2)-PANJANG/2;if(Math.abs(d)<3){const s=Math.sign(d)||1;if((K.u-q.u)*s>0){if(Math.abs(K.u-q.u)>3)sfx('senggol',hear(K.x,K.y,K.z));const r=K.u;K.u=q.u*.9;if(kenMine(q))q.u=r*.9}K.u-=s*(3-Math.abs(d))*6*dt}}
    K.s=bungkus(K.s+K.u*dt);diRel(K,0);
    // balok yang menghalangi rel ditabrak sampai pecah
    if(Math.abs(K.u)>.5){const L=[],f=Math.sign(K.u),q=rel(K.s+f*1.2);for(let y=Math.floor(q.y+.25);y<=q.y+2;y++)for(const a of[-.5,.5]){const x=Math.floor(q.x+a*Math.cos(K.yaw)),z=Math.floor(q.z-a*Math.sin(K.yaw)),i=at(x,y,z);if(w.solid(x,y,z)&&!L.includes(i))L.push(i,0)}if(L.length&&blocks(L))K.u*=.75}
    return}
  const sp=Math.hypot(K.vx,K.vz),gr=K.t==='perahu'||K.ground;let thr=0;
  if(n>.12){const ty=Math.atan2(-ix,-iz);let df=Math.abs(turn(0,(ty-K.yaw),9));if(df>Math.PI)df=6.283-df;K.yaw=turn(K.yaw,ty,dt*S.bl*(.45+Math.min(1,sp/4))*(gr?1:.5));thr=n*Math.max(.18,Math.cos(df))*(K.tb>0?1.55:1)}
  const fx=-Math.sin(K.yaw),fz=-Math.cos(K.yaw),k=Math.min(1,dt*(thr?S.ac*(K.tb>0?2:1):S.rem)*(gr?1:.25)),ox=K.x,oz=K.z;K.vx+=(fx*S.v*thr-K.vx)*k;K.vz+=(fz*S.v*thr-K.vz)*k;
  let keras=0;
  if(K.t==='perahu'){K.y=SEA+.5;K.vy=0;for(const a of['x','z']){const d=K['v'+a]*dt,X=a==='x'?K.x+d:K.x,Z=a==='z'?K.z+d:K.z;if(muat(w,X,Z))K[a]+=d;else{keras=Math.max(keras,Math.abs(K['v'+a]));K['v'+a]*=-.35}}}
  else{const g=w.map.grav||1;K.vy-=GRAV*g*dt;if(lompat&&K.ground){K.vy=JUMP*.95;sfx('jump')}const vx=K.vx,vz=K.vz,was=K.ground,vy=K.vy,side=w.move(K,dt);
    if(K.ground&&!was&&vy<-4){sfx('senggol',hear(K.x,K.y,K.z));K.vis-=.12}
    if(side){const l=Math.hypot(vx,vz)||1,ax=K.x+vx/l*.3,az=K.z+vz/l*.3;if((was||K.ground)&&l>.4&&!w.hits(ax,K.y+1.04,az,K.hw,K.h)&&!w.hits(K.x,K.y+1.04,K.z,K.hw,K.h)){K.y+=1.04;K.x=ax;K.z=az;K.vis-=1.04;K.vy=0;K.ground=true}
      else for(const[a,o]of[['x',ox],['z',oz]]){const v=(K[a]-o)/dt;if(Math.abs(v-K['v'+a])>.5){keras=Math.max(keras,Math.abs(K['v'+a]-v));K['v'+a]=-K['v'+a]*.25}}}
    if(K.ground&&w.get(Math.floor(K.x),Math.floor(K.y-.3),Math.floor(K.z))===B.PAD){K.vy=17*Math.sqrt(g)*1.4;K.ground=false;sfx('jump',hear(K.x,K.y,K.z))}
    if(K.y<-8)kenPulang(K)}
  if(keras>4&&G.t>(K.kT2||0)){K.kT2=G.t+.4;sfx('smash',hear(K.x,K.y,K.z)*.6,pan(K.x,K.y,K.z));if(mine)G.shake=Math.max(G.shake||0,.3)}
  K.x=clamp(K.x,1.2,W-1.2);K.z=clamp(K.z,1.2,D-1.2);K.wx=K.vx;K.wz=K.vz;
  // ditinggal jauh dari pemain: kembali ke tempat asalnya
  if(!o){K.sepi=(K.sepi||0)+dt;if(K.sepi>45){K.sepi=0;if(Math.hypot(K.x-K.home[0],K.z-K.home[2])>6&&!hum().some(e=>Math.hypot(e.x-K.x,e.z-K.z)<14))kenPulang(K)}}else K.sepi=0}
function kenPulang(K){puff(K.x,K.y+1,K.z,0xffffff,14,3,.15);[K.x,K.y,K.z,K.yaw,K.s]=K.home;K.vx=K.vy=K.vz=K.u=0}
function kenState(m){const t=num(m.t);for(const a of m.v){const K=G.ken[a[0]|0];if(!K||kenMine(K))continue;const L=K.snap;if(L.length&&L[L.length-1].t>=t)continue;L.push({t,x:num(a[1]),y:num(a[2]),z:num(a[3]),yaw:num(a[4]),s:num(a[5]),u:num(a[6])});if(L.length>12)L.shift()}}
function kenLerp(K,T){const L=K.snap;if(!L.length)return;while(L.length>2&&L[1].t<=T)L.shift();const a=L[0],b=L[1]||a,k=b.t>a.t?clamp((T-a.t)/(b.t-a.t),0,1.3):1,s=(b.t-a.t)/1000||1;
  if(K.t==='kereta'){const d=bungkus(b.s-a.s+PANJANG/2)-PANJANG/2;K.s=bungkus(a.s+d*k);K.u=b.u;diRel(K,0);return}
  const jauh=Math.hypot(b.x-a.x,b.z-a.z)>6,q=jauh?1:k;K.vx=jauh?0:(b.x-a.x)/s;K.vz=jauh?0:(b.z-a.z)/s;K.vy=jauh?0:(b.y-a.y)/s;K.x=a.x+(b.x-a.x)*q;K.y=a.y+(b.y-a.y)*q;K.z=a.z+(b.z-a.z)*q;K.yaw=a.yaw+(turn(a.yaw,b.yaw,9)-a.yaw)*q}
function kenLangkah(dt,T){for(const K of G.ken){K.mine=kenMine(K);K.vis*=Math.exp(-dt*12);if(K.mine)kenJalan(K,dt);else kenLerp(K,T)}}
// penumpang ikut duduk di kursinya; di kereta dan kursi belakang, pandangan ikut berbelok
function kenDuduk(){for(const K of G.ken){let d=(K.yaw-K.py)%6.2832;if(d>Math.PI)d-=6.2832;if(d<-Math.PI)d+=6.2832;K.py=K.yaw;const dp=K.t==='kereta'?K.pt-(K.pp??K.pt):0;K.pp=K.pt;const c=Math.cos(K.yaw),s=Math.sin(K.yaw),sp=Math.sin(K.pt),cp=Math.cos(K.pt);
  for(const id of K.p){const e=G.ents.get(id);if(!e||!e.alive)continue;const[a,y,b]=K.S.kursi[e.ks||0],l=b*cp+y*sp;e.x=K.x+a*c+l*s;e.z=K.z-a*s+l*c;e.y=K.y+K.vis+y*cp-b*sp;e.vx=K.vx;e.vy=0;e.vz=K.vz;e.ground=true;e.water=e.hot=false;e.wx=e.wz=0;if(e===G.me&&(K.t==='kereta'||e.ks)){e.yaw+=d;e.pitch=clamp(e.pitch+dp*.5*Math.cos(e.yaw-K.yaw),-1.55,1.55)}}}}
// tabrakan dengan badan lain: didorong menjauh dari sisinya, dan lawan terluka kalau ditabrak kencang
function kenKontak(dt){for(const K of G.ken){const o=sopir(K);
  for(const e of G.ents.values()){if(!e.alive||e.kn!==undefined)continue;if(Math.abs(e.x-K.x)>4||Math.abs(e.z-K.z)>4||e.y>K.y+K.h+.1||e.y+e.h<K.y)continue;const q=sisi(K,e.x,e.z),p=e.hw+.03-q.d;if(p<=0)continue;
    const top=K.y+K.h,kx=e.vx-K.vx,kz=e.vz-K.vz,vn=kx*q.x+kz*q.z;
    if(vn<-3.2&&q.d>-.5&&o&&o.mine&&foe(o,e)&&G.t>(K.rm.get(e.id)||0)){K.rm.set(e.id,G.t+.8);hurt(e,Math.min(95,-vn*8),o,false,[q.x*1.6,.3,q.z*1.6]);sfx('smash',.7)}
    if(e.y>top-.3){if(!e.mine)continue;if(e.vy<=Math.max(0,K.vy)+.01&&!G.X.w.hits(e.x,top+.002,e.z,e.hw,e.h)){e.y=top+.001;e.vy=Math.max(0,K.vy);e.ground=true;geser(e,K.vx*dt,K.vz*dt)}continue}
    const ms=berat(e),sb=K.t==='kereta'?0:ms/(ms+K.S.berat),sa=1-sb;
    if(vn<0){if(vn<-3.5&&G.t>(e.sgT||0)){e.sgT=G.t+.5;sfx('senggol',hear(e.x,e.y,e.z))}if(e.mine){e.vx-=vn*sa*q.x;e.vz-=vn*sa*q.z}if(K.mine&&sb){K.vx+=vn*sb*q.x;K.vz+=vn*sb*q.z}}
    const g=Math.min(p,.5)*.6;if(e.mine)dorong(e,q.x*g*sa,q.z*g*sa);if(K.mine&&sb)kenGeser(K,-q.x*g*sb,-q.z*g*sb)}
  for(const q of G.ken){if(q.i<=K.i||K.t==='kereta'||!K.mine&&!q.mine)continue;const dx=K.x-q.x,dz=K.z-q.z,d=Math.hypot(dx,dz)||.01,r=2.3;if(d>=r||Math.abs(K.y-q.y)>1.2)continue;const x=dx/d,z=dz/d,vn=(K.vx-q.vx)*x+(K.vz-q.vz)*z;if(vn<-3)sfx('senggol',hear(K.x,K.y,K.z));if(K.mine){if(vn<0){K.vx-=vn*.6*x;K.vz-=vn*.6*z}kenGeser(K,x*(r-d)*.3,z*(r-d)*.3)}if(q.mine){if(vn<0){q.vx+=vn*.6*x;q.vz+=vn*.6*z}kenGeser(q,-x*(r-d)*.3,-z*(r-d)*.3)}}}}
function kenGeser(K,x,z){if(K.t==='kereta')return;if(K.t==='mobil')return void geser(K,x,z);if(muat(G.X.w,K.x+x,K.z))K.x+=x;if(muat(G.X.w,K.x,K.z+z))K.z+=z}
// peluru berhenti di badan kendaraan, kecuali tembakan penumpangnya sendiri
function kenTembak(e,o,d,rng){let t=rng;const c0=[0,0,0];for(const K of G.ken){if(e.kn===K.i)continue;const a=o[0]-K.x,b=o[2]-K.z;if(a*a+b*b>(rng+3)**2)continue;const c=Math.cos(K.yaw),s=Math.sin(K.yaw),r=K.S.hx/K.S.hz,k=boxT([a*c-b*s,o[1]-K.y-K.vis,(a*s+b*c)*r],[d[0]*c-d[2]*s,d[1],(d[0]*s+d[2]*c)*r],{x:0,y:0,z:0,hw:K.S.hx,h:K.h},0);if(k>=0&&k<t)t=k}return t}
function kenGambar(dt){const w=G.X.w,me=G.me;let bun=null,bk=0;
  for(const K of G.ken){const g=K.m,v=Math.hypot(K.vx,K.vz),f=-(K.vx*Math.sin(K.yaw)+K.vz*Math.cos(K.yaw));let y=K.y+K.vis,tx=0,tz=0;
    if(K.t==='perahu'){const T=G.t*1.7+K.i*2;y+=Math.sin(T)*.05;tx=Math.sin(T*.8)*.025+clamp(f*.014,0,.13);tz=Math.sin(T*.6+1)*.03}
    else if(K.t==='mobil'){if(K.ground||!K.mine){const s=Math.sin(K.yaw),c=Math.cos(K.yaw),h=(a,b)=>{const X=Math.floor(K.x+a*c+b*s),Z=Math.floor(K.z-a*s+b*c);for(let j=1;j>=-1;j--)if(w.solid(X,Math.floor(K.y+.1)+j-1+1,Z))return j+1;return -.6};const a=h(0,-1.5),b=h(0,1.5);tx=clamp((Math.min(a,1)-Math.min(b,1))*.2,-.3,.3)}else tx=clamp(K.vy*.03,-.25,.25)}
    else tx=K.pt;
    const dy=(K.yaw-(K.gy??K.yaw)+9.4248)%6.2832-3.1416;K.gy=K.yaw;if(dt>0)K.bk=(K.bk||0)+(clamp(dy/dt*.05,-.2,.2)*Math.min(1,v/5)-(K.bk||0))*Math.min(1,dt*6);tz+=(K.bk||0)*(K.t==='kereta'?-.6:1);
    if(K.t!=='kereta'){K.pt+=(tx-K.pt)*Math.min(1,dt*8)}g.position.set(K.x,y,K.z);g.rotation.set(K.pt,K.yaw,tz);K.rl-=(K.t==='kereta'?K.u:f)*dt*3;for(const r of g.roda)r.rotation.x=K.rl;
    const near=Math.hypot(K.x-cam.position.x,K.z-cam.position.z);
    if(dt>0&&v>2&&near<40&&(K.fx=(K.fx||0)-dt)<=0){K.fx=lite?.12:.06;const s=Math.sin(K.yaw),c=Math.cos(K.yaw);if(K.t==='perahu'){for(const a of[-.8,.8])puff(K.x+a*c+1.5*s,SEA+.95,K.z-a*s+1.5*c,K.tb>0?0xffffff:0xd8f4ff,1,1.2,.13,1.6+v*.1)}
      else if(K.t==='mobil'&&K.ground)smoke(K.x+1.3*s,K.y+.15,K.z+1.3*c,0xb9bcc6,1,.16,.8);else if(K.t==='kereta'&&(v>11||K.tb>0))for(const a of[-.5,.5])puff(K.x+a*c+s,K.y+.1,K.z-a*s+c,0xffc23a,1,1.4,.06,1.5)}
    if(K.p.length||v>1.5){const q=(me&&me.kn===K.i?1:hear(K.x,K.y,K.z)*.7);if(q>bk){bk=q;bun=[K.t,clamp(v/K.S.v,0,1.2),q]}}}
  if(!G.demo)audio.mesin(...(paused&&!G.net||!bun?[null,0,0]:bun))}

/* ---------- sudut pandang ---------- */
const POV=[{n:'Dari mata'},{n:'Dari belakang',b:3.3,r:.8,u:.3},{n:'Dari jauh',b:6.6,r:.9,u:1.5}];
const pov=()=>{const e=G?.me;return !e||(e.zoom&&e.w===2)?0:POV[save.pov]?+save.pov:0};
function setPov(i){save.pov=(i+POV.length)%POV.length;persist();povText();if(state==='play')flash('Pandangan: '+POV[save.pov].n.toLowerCase())}
const povText=()=>$$('.pov').forEach(b=>b.textContent='Pandangan: '+(POV[save.pov]||POV[0]).n.toLowerCase());
// kamera orang ketiga: di belakang bahu kanan, maju kalau terhalang balok
function camBack(e){const P=POV[pov()],z=e.zoom?.55:e.kn!==undefined?1.4:1,d=dirOf(e.yaw,e.pitch),y=(G.cy??e.y)+EYE,r=P.r,v=[Math.cos(e.yaw)*r-d[0]*P.b*z,(P.u+(e.kn!==undefined?.45:0))*z-d[1]*P.b*z,-Math.sin(e.yaw)*r-d[2]*P.b*z],l=Math.hypot(...v),h=G.X.w.ray(e.x,y,e.z,v[0]/l,v[1]/l,v[2]/l,l+.3),k=h?Math.max(.1,Math.min(l,h.t-.3)):l;if(!(G.cd<=k))G.cd=k;else G.cd+=(k-G.cd)*.12;const q=G.cd/l;return[e.x+v[0]*q,y+v[1]*q,e.z+v[2]*q]}
// arah tembak: dari badan ke titik yang ditunjuk bidikan di layar
function aimDir(e){const d=dirOf(e.yaw,e.pitch);if(!pov())return d;const c=camBack(e),o=eye(e),t=Math.max(0,(o.x-c[0])*d[0]+(o.y-c[1])*d[1]+(o.z-c[2])*d[2])+.4,p=shot(e,[c[0]+d[0]*t,c[1]+d[1]*t,c[2]+d[2]*t],d,130).p,v=[p[0]-o.x,p[1]-o.y,p[2]-o.z],l=Math.hypot(...v);return l<1.2?d:v.map(q=>q/l)}

/* ---------- pemain ---------- */
const inp={x:0,z:0,jump:false,fire:false,zoom:false},key={};
function aim(e,cone){let b=null,ba=cone,o=eye(e);const d=dirOf(e.yaw,e.pitch),c=pov()?camBack(e):[o.x,o.y,o.z];for(const q of G.ents.values()){if(!q.alive||!foe(e,q))continue;const x=q.x-c[0],y=q.y+q.h*.6-c[1],z=q.z-c[2],l=Math.hypot(x,y,z),X=q.x-o.x,Y=q.y+q.h*.6-o.y,Z=q.z-o.z,L=Math.hypot(X,Y,Z);if(L>(G.vis||60))continue;const a=Math.acos(clamp((x*d[0]+y*d[1]+z*d[2])/l,-1,1))-q.hw*.9/l;if(a<ba&&G.X.w.sight(o,{x:q.x,y:q.y+q.h*.6,z:q.z})){ba=a;b={q,l:L,a:Math.max(0,a),d:[X/L,Y/L,Z/L],v:[x/l,y/l,z/l]}}}return b}
function player(e,dt){
  if(!e.alive){G.dt+=dt;const s=Math.ceil(3.2-G.dt);$('#deadS').textContent=nyawa(G.mode)&&G.lv<=0&&s<=0?`Nyawa tim habis. Kamu kembali kalau ${G.mode==='misi'?'tugas':'gelombang'} ini selesai.`:s>0?`Muncul lagi dalam ${s}`:'Sebentar…';return}
  let x=inp.x+(key.KeyD||key.ArrowRight?1:0)-(key.KeyA||key.ArrowLeft?1:0),z=inp.z+(key.KeyS||key.ArrowDown?1:0)-(key.KeyW||key.ArrowUp?1:0);const l=Math.hypot(x,z);if(l>1){x/=l;z/=l}const free=!paused&&!G.over;if(!free)x=z=0;
  const s=SPEED*(e.zoom?.6:1),c=Math.cos(e.yaw),n=Math.sin(e.yaw);const K=naikK(e),hop=free&&(inp.jump||key.Space);if(K){if(!e.ks){K.ix=x*c+z*n;K.iz=z*c-x*n;K.lj=hop}}else walk(e,(x*c+z*n)*s,(z*c-x*n)*s,hop,dt);
  const v=K?0:Math.hypot(e.vx,e.vz);if(e.ground&&v>1){G.stp=(G.stp||0)+v*dt;if(G.stp>2.3){G.stp=0;tread(e,1)}}
  G.at=(G.at||0)-dt;if(G.at<=0){G.at=.08;G.aim=touch&&free&&e.w!==4?aim(e,.16):null}
  const A=G.aim;let auto=false,dir=aimDir(e);
  if(A&&A.q.alive){if(A.a<.05+.25/A.l){dir=A.d;auto=save.auto&&A.l<(e.w===1?16:55)&&e.w!==3}if(inp.fire||auto){const ty=Math.atan2(-A.v[0],-A.v[2]),tp=Math.asin(A.v[1]);e.yaw=turn(e.yaw,ty,dt*1.3);e.pitch+=clamp(tp-e.pitch,-dt*.9,dt*.9)}}
  $('#cross').classList.toggle('hot',!!(A&&A.a<.05+.25/A.l));
  if(free&&(inp.fire||auto))fire(e,dir);
  e.quiet+=dt;if(e.quiet>5&&e.hp<e.mhp){e.hp=Math.min(e.mhp,e.hp+9*dt);hudHp()}
  const gh=G.X.ghost;gh.visible=false;if(e.w===4&&e.blk>0){const i=target(e,dir);if(i!==null){gh.visible=true;gh.position.set(i%W+.5,(i/(W*D)|0)+.5,(i/W|0)%D+.5);gh.scale.set(1,1,1);if(G.bm&&PAL[G.pl].d){gh.position.y++;if(Math.abs(Math.sin(e.yaw))<Math.abs(Math.cos(e.yaw)))gh.scale.set(3,3,1);else gh.scale.set(1,3,3)}}}
  for(const p of G.picks)if(!p.off&&Math.hypot(p.x-e.x,p.z-e.z)<1.1&&Math.abs(p.y-e.y)<1.8&&(p.t===1?[0,1,2].some(i=>e.res[i]<RMAX[i]):p.t?e.res[3]<RMAX[3]||e.blk<BM():e.hp<e.mhp)){const m={k:'pk',i:p.i};onPick(m);send(m);sfx('pick');if(p.t===1){for(const i of[0,1,2])e.res[i]=Math.min(RMAX[i],e.res[i]+BOX[i]);flash('Dapat peluru!')}else if(p.t){e.res[3]=Math.min(RMAX[3],e.res[3]+3);e.blk=Math.min(BM(),e.blk+20);flash('+3 bom, +20 balok')}else{e.hp=Math.min(e.mhp,e.hp+50);flash('+50 nyawa')}hudHp();hudW();if(e.mag[e.w]<=0)reload(e)}}
// jenis permukaan di bawah kaki: menentukan suara langkah dan debunya
const SURF={};for(const[n,L]of Object.entries({pasir:['SAND','ASH','MOON'],salju:['SNOW','ICE'],kayu:['PLANK','LOG','PINE','CRATE'],logam:['METAL','PANEL','GOLD','NEON','PAD','LAMP','BLACK'],rumput:['GRASS','DIRT','LEAF','CACTUS']}))for(const k of L)SURF[B[k]]=n;SURF[B.PINE]='rumput';
function under(e){const w=G.X.w,x=Math.floor(e.x),z=Math.floor(e.z);if(liq(w.get(x,Math.floor(e.y+.35),z)))return[B.WATER,'air'];const b=w.get(x,Math.floor(e.y-.15),z);return b&&!liq(b)?[b,SURF[b]||'batu']:null}
function tread(e,v,dust){const u=under(e);if(!u)return;sfx(u[1],e===G.me?v:v*hear(e.x,e.y,e.z)*.9,e===G.me?0:pan(e.x,e.y,e.z));if(u[1]==='air')puff(e.x,e.y+.4,e.z,0xcfe8ff,3,1.2,.07,1.5);else if(dust||u[1]==='pasir'||u[1]==='salju')smoke(e.x,e.y+.1,e.z,COLORS[u[0]],dust||2,.1,.5)}
function onPick(m){const p=G.picks[m.i|0];if(p){p.off=p.t===1?14:18;p.m.visible=false}}

/* ---------- langkah ---------- */
const DT=1/60;let acc=0;
function step(dt){
  G.t+=dt;G.ct+=dt;G.fb=1;const T=now()-130;
  for(const e of G.ents.values()){e.cd-=dt;if(e.rl>0&&(e.rl-=dt)<=0){const w=WP[e.w],n=e.res?Math.min(w.mag-e.mag[e.w],e.res[e.w]):w.mag-e.mag[e.w];e.mag[e.w]+=n;if(e.res)e.res[e.w]-=n;if(e===G.me)hudW()}if(e.shT>-3)e.shT-=dt;if(e.atk>0)e.atk-=dt;if(e.flash>0)e.flash-=dt;
    if(!e.mine){if(e.kn!==undefined)continue;const px=e.vx,pz=e.vz;lerpNet(e,T);if(e.alive)maya(e,dt,px,pz);continue}if(e===G.me){player(e,dt);continue}if(e.kind==='inti')continue;if(e.alive&&!G.over)brain(e,dt);if(e.kind==='bot'){e.quiet+=dt;if(e.quiet>6)e.hp=Math.min(e.mhp,e.hp+6*dt)}}
  if(G.ken.length)kenLangkah(dt,T);kontak(dt);if(G.ken.length){kenKontak(dt);kenDuduk()}if(isHost())hostTick(dt);
  projStep(dt);for(const p of G.picks){if(p.off>0&&(p.off-=dt)<=0){p.off=0;p.m.visible=true}while(p.y>1&&!G.X.w.solid(Math.floor(p.x),Math.floor(p.y-.05),Math.floor(p.z)))p.y-=1}
  if(G.net&&(G.sT-=dt)<=0){G.sT=.062;const d=[];for(const e of G.ents.values())if(e.mine&&e.alive)d.push([e.id,r2(e.x),r2(e.y),r2(e.z),r2(e.yaw),r2(e.pitch),e.w,Math.ceil(e.hp),e.atk>0?1:0,Math.round((e.wx||0)*10)/10,Math.round((e.wz||0)*10)/10]);const v=[];G.kS=((G.kS||0)+1)%12;for(const K of G.ken)if(K.mine&&(G.kS===0||Math.abs(K.vx)+Math.abs(K.vz)+Math.abs(K.vy)>.05||K.p.length))v.push([K.i,r2(K.x),r2(K.y),r2(K.z),Math.round(K.yaw*1e3)/1e3,r2(K.s),r2(K.u)]);if(d.length||v.length)send({k:'s',t:Math.round(now()),d,v:v.length?v:undefined})}}
function onState(m){if(Array.isArray(m.v))kenState(m);if(!Array.isArray(m.d))return;const t=num(m.t);for(const a of m.d){const e=G.ents.get(a[0]);if(!e||e.mine||t<(e.spT||0))continue;const L=e.snap;if(L.length&&L[L.length-1].t>=t)continue;L.push({t,x:num(a[1]),y:num(a[2]),z:num(a[3]),yaw:num(a[4]),p:num(a[5])});if(L.length>12)L.shift();if(WP[a[6]]&&e.w!==a[6]){e.w=a[6];hold(e)}e.hp=num(a[7]);e.wx=clamp(num(a[9]),-9,9);e.wz=clamp(num(a[10]),-9,9);if(a[8]&&!(e.atk>0))e.atk=.4}}
function lerpNet(e,T){const L=e.snap;if(!L.length)return;while(L.length>2&&L[1].t<=T)L.shift();const a=L[0],b=L[1]||a,k=b.t>a.t?clamp((T-a.t)/(b.t-a.t),0,1.25):1;const s=(b.t-a.t)/1000||1;e.vx=(b.x-a.x)/s;e.vz=(b.z-a.z)/s;e.x=a.x+(b.x-a.x)*k;e.y=a.y+(b.y-a.y)*k;e.z=a.z+(b.z-a.z)*k;e.yaw=turn(a.yaw,b.yaw,9)*k+a.yaw*(1-k);if(Math.abs(b.yaw-a.yaw)>3)e.yaw=b.yaw;e.pitch=a.p+(b.p-a.p)*k}

/* ---------- gambar tiap bingkai ---------- */
const VM=new THREE.Group();cam.add(VM);let vmId=-1;
function vm(force){const e=G?.me;VM.visible=!!e;if(!e||(vmId===e.w&&!force))return;vmId=e.w;VM.clear();if(e.w===4){const m=new THREE.Mesh(boxes([[0,0,0,.3,.3,.3,G.mode==='tim'?TEAMC[e.team]:0xdba75e],[0,0,0,.31,.05,.31,0xa87338]],.05),bodyMat());m.position.y=-.05;VM.add(m)}else VM.add(gun(WP[e.w].id,pisah(e.kos).warna));
  const h=HEROES.find(q=>q.id===e.skin)||HEROES[0],a=new THREE.Mesh(boxes([[0,-.16,.34,.12,.12,.4,h.a[0]],[0,-.15,.12,.12,.13,.1,h.a[1]]],.05),bodyMat());VM.add(a);VM.sw=.25}
function pose(e,dt){const g=e.m;if(!g||!e.alive)return;if(e.kind==='inti'){g.position.set(e.x,e.y,e.z);g.scale.setScalar(e.flash>0?1.06:1);return}const me=e===G.me;g.visible=!me||(pov()>0&&(G.cd??9)>1.1);if(!g.visible)return;g.position.set(e.x,me?G.cy??e.y:e.y,e.z);g.rotation.y=e.yaw;const dk=e.kn!==undefined,v=dk?0:Math.hypot(e.vx,e.vz),P=g.parts,p0=Math.floor(e.ph/Math.PI);e.ph+=v*dt*2.6;if(!me&&!G.demo&&v>1&&e.type!=='slimo'&&Math.floor(e.ph/Math.PI)!==p0&&Math.hypot(e.x-cam.position.x,e.z-cam.position.z)<20){const hv=e.type==='raja'?1:e.type==='golem'?.35:0;tread(e,.75,hv?4:0);if(hv&&under(e)){const q=hear(e.x,e.y,e.z)*hv;sfx('berat',q,pan(e.x,e.y,e.z));G.shake=Math.max(G.shake||0,q*q*.5)}}const s=Math.sin(e.ph)*clamp(v/4,0,1);
  const fl=e.flash>0?1.13:1;if(e.type!=='raja')g.scale.setScalar(fl);
  if(e.type==='slimo'){const q=clamp(e.vy*.03,-.18,.22);const y=e.mine?1+q:1+Math.sin(G.t*9)*.08;P.body.scale.set(1/Math.sqrt(y),y,1/Math.sqrt(y));return}
  if(P.legL){const a=dk?1.42:0;P.legL.rotation.x=a+s*.8;P.legR.rotation.x=a-s*.8}
  if(e.kind==='mob'){if(P.armL){const k=e.atk>0?2.3*Math.sin(e.atk/.4*Math.PI):0;e.kick=Math.max(0,(e.kick||0)-dt*5);P.armL.rotation.x=-s*.5+k;P.armR.rotation.x=1.45+e.pitch+e.kick*.35}if(P.head&&e.type==='jamur')P.head.rotation.z=s*.12;return}
  P.head.rotation.x=e.pitch*.8;const k=(e.kick=Math.max(0,(e.kick||0)-dt*8))*.25;P.armR.rotation.x=Math.PI/2+e.pitch+k;P.armR.rotation.y=0;P.armL.rotation.x=Math.PI/2*.92+e.pitch;P.armL.rotation.y=-.55;if(!me&&e.inv>performance.now())g.visible=Math.floor(G.t*10)%2===0}
function draw(dt){
  const X=G.X,w=X.w,me=G.me;let n=0;for(const i of w.dirty){chunk(X,i);w.dirty.delete(i);if(++n>=(lite?3:5))break}
  if(X.crack.visible&&(X.crack.t-=dt)<=0)X.crack.visible=false;
  for(const e of G.ents.values())pose(e,dt);bubbles(dt);if(G.ms)misiGambar(dt);if(G.bm)bangunGambar(dt);if(G.ken.length)kenGambar(dt);
  for(const p of G.picks){p.m.position.y=p.y+.55+Math.sin(G.t*2.4+p.i)*.1;p.m.rotation.y=G.t*1.6+p.i}
  X.cl.position.x=(G.t*.9)%60-20;if(w.map.lava&&(G.em=(G.em||0)-dt)<=0){G.em=.13;const k=w.kawah;k?puff(k[0]+rnd(-2,2),k[1],k[2]+rnd(-2,2),[0xffc23a,0xff7a1e,0x4a3c44][fr%3],2,2,.25,7):puff(W/2+rnd(-4,4),18.4,D/2+rnd(-4,4),[0xffc23a,0xff7a1e,0x4a3c44][fr%3],2,2.5,.3,9);if(me)puff(me.x+rnd(-14,14),me.y+rnd(1,7),me.z+rnd(-14,14),0xff9a3a,1,.6,.07,1)}
  if(!me){const a=performance.now()*.00005+1;cam.position.set(W/2+Math.sin(a)*32,24,D/2+Math.cos(a)*32);cam.lookAt(W/2,7,D/2);cam.fov=60}
  else if(!me.alive){const k=G.ents.get(G.dk),a=k?Math.atan2(me.x-k.x,me.z-k.z):G.t*.3;const o={x:me.x,y:me.y+1.4,z:me.z},d=[Math.sin(a)*.8,.45,Math.cos(a)*.8],h=w.ray(o.x,o.y,o.z,...d,5),r=(h?Math.max(.3,h.t-.4):4.4);cam.position.set(o.x+d[0]*r,o.y+d[1]*r,o.z+d[2]*r);if(k&&k.alive)cam.lookAt(k.x,k.y+1,k.z);else cam.lookAt(o.x,o.y-.6,o.z);cam.fov=70;VM.visible=false}
  else{const v=me.kn!==undefined?0:Math.hypot(me.vx,me.vz);G.bob=(G.bob||0)+(me.ground?v*dt*1.75:0);const b=Math.min(1,v/5)*(me.zoom?.2:1);G.shake=Math.max(0,Math.min(1.1,G.shake||0)-dt*1.5);const sk=G.shake**1.5*calm,q=sk*.05,T=performance.now()*.001;
    G.rv=(G.rv||0)-((G.rk||0)*210+(G.rv||0)*24)*dt;G.rk=clamp((G.rk||0)+G.rv*dt,-.08,.12);G.rr=(G.rr||0)*Math.exp(-dt*11); // pegas hentakan
    if(!me.ground){G.air=(G.air||0)+dt;G.fall=me.vy}else{if(G.air>.3){const k=clamp(-(G.fall||0)/16,0,1);tread(me,.7+k*.6,3);G.dv=-k*1.5*calm}G.air=0}G.dv=(G.dv||0)-((G.dp||0)*190+(G.dv||0)*20)*dt;G.dp=(G.dp||0)+G.dv*dt;
    if(me.water&&!G.wt0&&(G.fall||0)<-3)sfx('cebur');G.wt0=me.water;G.cy=me.kn!==undefined||G.cy===undefined||Math.abs(me.y-G.cy)>1.5?me.y:G.cy+(me.y-G.cy)*Math.min(1,dt*24);
    cam.position.set(me.x+rnd(-q,q),G.cy+EYE+Math.abs(Math.sin(G.bob))*.045*b+rnd(-q,q),me.z+rnd(-q,q));cam.rotation.set(me.pitch+G.rk+sk*.022*Math.sin(T*61),me.yaw+sk*.018*Math.sin(T*53+1),G.rr*.03+sk*.03*Math.sin(T*47+2));cam.position.y+=G.dp;const T3=pov()>0;if(T3){const c=camBack(me);cam.position.set(c[0]+rnd(-q,q),c[1]+rnd(-q,q),c[2]+rnd(-q,q))}const F=me.zoom?(WP[me.w].zoom||46):innerWidth<innerHeight?88:75;cam.fov+=(F-cam.fov)*Math.min(1,dt*14);
    vm();VM.visible=!T3&&!(me.zoom&&me.w===2);me.kick=Math.max(0,(me.kick||0)-dt*(me.w===0?13:6));VM.sw=Math.max(0,(VM.sw||0)-dt);const rl=me.rl>0?Math.sin(clamp(me.rl/WP[me.w].rl,0,1)*Math.PI):0,z=me.zoom?.6:0,K=KICK[me.w],kk=me.kick*me.kick;let yd=(me.yaw-(G.py??me.yaw))%6.283;if(Math.abs(yd)>3)yd=0;G.py=me.yaw;G.sx=clamp((G.sx||0)+yd*.16,-.06,.06)*Math.exp(-dt*9);
    VM.position.set(.2*(1-z)+Math.sin(G.bob)*.016*b+G.sx,-.165+G.dp*.5+z*.04-Math.abs(Math.cos(G.bob))*.012*b-rl*.14-VM.sw*.8,-.4+kk*.05*K.z);VM.rotation.set(kk*.13*K.r-rl*.9,rl*.3+G.sx*1.5,-G.sx*2);VM.scale.setScalar(me.w===3?.37:.56)}
  cam.updateProjectionMatrix();cam.updateMatrixWorld();
  // matahari mengikuti kamera, digeser per piksel bayangan supaya tidak berkedip
  const S=X.sun,f=me?cam.position:V2.set(W/2,6,D/2);S.position.copy(X.dir).multiplyScalar(70);S.target.position.set(0,0,0);const rt=V.crossVectors(UP,X.dir).normalize().clone(),up=X.dir.clone().cross(rt),tx=68/S.shadow.mapSize.x,cx=Math.round(f.dot(rt)/tx)*tx,cy=Math.round(f.dot(up)/tx)*tx,cz=Math.round(f.dot(X.dir));S.target.position.copy(rt).multiplyScalar(cx).addScaledVector(up,cy).addScaledVector(X.dir,cz);S.position.copy(S.target.position).addScaledVector(X.dir,70);
  X.sky.position.copy(cam.position);langit(dt);fxDraw(dt);fr++;rd.shadowMap.autoUpdate=!lite||fr%2===0;if(lite&&fr%2===0)rd.shadowMap.needsUpdate=true;rd.render(X.sc,cam);
  if(me){mapTick(dt);if(G.hd&&G.hd.t>0){G.hd.t-=dt;const el=$('#hd');el.style.opacity=clamp(G.hd.t,0,1);el.style.transform=`translate(-50%,-50%) rotate(${(me.yaw-G.hd.a+Math.PI)}rad)`}
    let b=null;for(const e of G.ents.values())if(e.type==='raja'&&e.alive)b=e;const el=$('#boss');if(el.hidden===!!b)el.hidden=!b;if(b&&el.firstChild.data!==b.name)el.firstChild.data=b.name;if(b)el.querySelector('i').style.width=clamp(b.hp/b.mhp*100,0,100)+'%'}}
let fr=0,pfT=0,pfN=0;
// Kualitas gambar. Urutannya: kurangi dulu yang tidak membuat buram (partikel, bayangan), ketajaman paling akhir dan sedikit saja.
// Kalau sudah lancar lagi, kualitasnya naik kembali. Kalau menurunkan tidak menolong (misalnya mode daya rendah), semuanya dikembalikan.
const MUTU=[[1,0],[1,1],[1,2],[.85,2],[.75,2]],mutu={i:0,buruk:0,bagus:0,awal:0,diam:0,naik:30,tgl:-99,T:0};let pfL=[];
function setMutu(i){mutu.i=i;const[r,l]=MUTU[i],q=Math.max(1,tajam()*r),sh=G?.X?.sun.shadow,m=l>1?1024:touch?1536:2048;lite=l>0;if(sh&&sh.mapSize.x!==m){sh.mapSize.set(m,m);sh.map?.dispose();sh.map=null}rd.shadowMap.autoUpdate=!lite;rd.shadowMap.needsUpdate=true;if(q!==ratio){ratio=q;size()}mutu.buruk=mutu.bagus=0;pfT=-.6;pfL=[]}
const pilihMutu=()=>{Object.assign(mutu,{awal:0,diam:0,naik:30,tgl:-99});setMutu(save.gbr==='ringan'?MUTU.length-1:0)};
function perf(dt){if(document.hidden||state!=='play'||paused||!G||G.t<4){pfT=0;pfL=[];return}mutu.T+=dt;pfT+=dt;if(pfT<=0)return;pfL.push(dt);if(pfT<2)return;const L=pfL.sort((a,b)=>a-b),f=L[L.length>>1]*1000;pfT=0;pfL=[];if(save.gbr==='ringan')return;
  const M=mutu,max=save.gbr==='tajam'?2:MUTU.length-1;
  if(f>23){M.bagus=0;if(M.T<M.diam||++M.buruk<2)return;if(!M.i)M.awal=f;
    if(M.i<max){if(M.T-M.tgl<12)M.naik=Math.min(600,M.naik*3);setMutu(M.i+1)}
    else if(M.awal&&f>M.awal*.88){M.diam=M.T+600;setMutu(0)}}
  else{M.buruk=0;if(f<19&&M.i&&++M.bagus*2>=M.naik/3){M.tgl=M.T;setMutu(M.i-1)}}}

/* ---------- peta ---------- */
const mapC=document.createElement('canvas');mapC.width=W;mapC.height=D;let big=false,mpT=0,mrT=0;
function mapBake(){const w=G.X.w,g=mapC.getContext('2d'),im=g.createImageData(W,D);for(let z=0;z<D;z++)for(let x=0;x<W;x++){let y=H-1;while(y>0&&!w.b[at(x,y,z)])y--;const c=COLORS[w.b[at(x,y,z)]]||0x444444,k=w.b[at(x,y,z)]===B.WATER||w.b[at(x,y,z)]===B.LAVA?1:.62+Math.min(18,y)*.032,i=(z*W+x)*4;im.data[i]=(c>>16&255)*k;im.data[i+1]=(c>>8&255)*k;im.data[i+2]=(c&255)*k;im.data[i+3]=255}g.putImageData(im,0,0);G.mapD=false}
function mapDraw(cv2,span){ // span = berapa balok yang terlihat
  const me=G.me,S=cv2.width,g=cv2.getContext('2d'),k=S/span,cx=span>=W?W/2:clamp(me.x,span/2,W-span/2),cz=span>=D?D/2:clamp(me.z,span/2,D-span/2),X=x=>(x-cx)*k+S/2,Z=z=>(z-cz)*k+S/2,u=S/(span>=W?46:26);
  g.imageSmoothingEnabled=false;g.fillStyle='#16233f';g.fillRect(0,0,S,S);g.drawImage(mapC,X(0),Z(0),W*k,D*k);
  const sq=(x,z,r,c)=>{g.fillStyle='#0e1830';g.fillRect(X(x)-r-2,Z(z)-r-2,r*2+4,r*2+4);g.fillStyle=c;g.fillRect(X(x)-r,Z(z)-r,r*2,r*2)};
  const low=[0,1,2,3].every(i=>me.mag[i]+me.res[i]<=0),bl=low&&performance.now()%600<300;
  for(const p of G.picks)if(!p.off)sq(p.x,p.z,u*(p.t===1&&bl?.62:.4),['#ff5b6b','#ffd23c','#3fd07b'][p.t]);
  if(G.ms){const M=G.ms;if(M.s<2)sq(M.b[0],M.b[2],u*.5,'#3b9bff');if(M.s===0)for(const q of M.i)if(!q.ok)sq(q.x,q.z,u*.5,'#ff5ad0')}
  if(G.bm){const M=G.bm;sq(M.b[0],M.b[2],u*.6,'#3b9bff');if(performance.now()%900<600)for(const a of M.ar)sq(a[0],a[1],u*.55,'#ff3b30')}
  if(G.X.rl.length){g.beginPath();for(let i=0;i<=60;i++){const p=rel(i/60*PANJANG);g.lineTo(X(p.x),Z(p.z))}g.lineWidth=u*.22;g.strokeStyle='#d9dee8';g.stroke()}
  for(const K of G.ken)if(me.kn!==K.i){g.save();g.translate(X(K.x),Z(K.z));g.rotate(-K.yaw);g.fillStyle='#0e1830';g.fillRect(-u*.5,-u*.75,u,u*1.5);g.fillStyle='#ff9a3a';g.fillRect(-u*.33,-u*.58,u*.66,u*1.16);g.restore()}
  for(const e of G.ents.values()){if(!e.alive||e===me||e.kind==='inti')continue;const f=foe(me,e);if(f&&e.kind!=='mob'&&!(e.shT>-1.6))continue; // lawan hanya terlihat setelah menembak
    const r=u*(e.type==='raja'?.8:.42);g.beginPath();g.arc(X(e.x),Z(e.z),r+2,0,7);g.fillStyle='#0e1830';g.fill();g.beginPath();g.arc(X(e.x),Z(e.z),r,0,7);g.fillStyle=f?'#ff3b30':'#7de0ff';g.fill();
    if(!f&&e.kind==='p'&&span>=W){g.font=`${u}px "Lilita One",sans-serif`;g.textAlign='center';g.lineWidth=5;g.strokeStyle='#0e1830';g.strokeText(e.name,X(e.x),Z(e.z)-u*.8);g.fillStyle='#fff';g.fillText(e.name,X(e.x),Z(e.z)-u*.8)}}
  g.save();g.translate(X(me.x),Z(me.z));g.rotate(-me.yaw);g.beginPath();g.moveTo(0,-u*.95);g.lineTo(u*.65,u*.7);g.lineTo(0,u*.35);g.lineTo(-u*.65,u*.7);g.closePath();g.lineWidth=u*.28;g.strokeStyle='#0e1830';g.stroke();g.fillStyle='#fff';g.fill();g.restore()}
function mapTick(dt){mpT-=dt;mrT-=dt;if(G.mapD!==false&&mpT<=0){mpT=.5;mapBake()}if(mrT<=0){mrT=.066;mapDraw($('#mini'),40);if(big)mapDraw($('#bigC'),W);if(G.ken.length&&$('#atur').hidden)naikHud()}}
function setBig(v){big=v;$('#big').hidden=!v}

/* ---------- papan info ---------- */
function flash(t){const e=$('#flash');e.textContent=t;e.classList.remove('on');void e.offsetWidth;e.classList.add('on')}
function hudHp(){const e=G?.me;if(!e)return;$('#hp i').style.width=clamp(Math.ceil(e.hp/5)*5,0,100)+'%';$('#hp').setAttribute('aria-label','Nyawa '+Math.ceil(e.hp));document.body.classList.toggle('lowhp',e.hp<=30&&e.alive);document.body.classList.toggle('tenang',e.hp>=e.mhp)}
function hudW(){const e=G?.me;if(!e)return;$$('#bar button').forEach((b,i)=>{b.setAttribute('aria-pressed',i===e.w);const n=i===4?e.blk:e.mag[i]+e.res[i];b.querySelector('b').textContent=n;b.classList.toggle('mt',n<=0)});const w=WP[e.w];$('#ammo b').textContent=e.w===4?e.blk:e.rl>0?'···':e.mag[e.w];$('#ammo span').textContent=e.w===4?'balok':e.rl>0?'mengisi':'/ '+e.res[e.w];$('#ammo em').textContent=w.n;palHud()}
const mmss=s=>{s=Math.max(0,Math.ceil(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
function hudS(){if(!G||G.demo)return;const t=$('#top');let h;if(G.mode==='monster')h=`<div><small>Gelombang</small><b>${G.wv||1}<s>/${WAVES}</s></b></div><div><small>${G.nx>0?'Mulai dalam':'Sisa monster'}</small><b>${G.nx>0?Math.ceil(G.nx):G.lf}</b></div><div><small>Nyawa tim</small><b class="lv">${G.lv}</b></div>`;
  else if(G.mode==='misi')h=misiHud();
  else if(G.bm)h=bangunHud();
  else if(G.mode==='tim')h=`<div class="tr"><small>Merah</small><b>${G.ts[0]}</b></div><div><small>Waktu</small><b>${mmss(G.tl)}</b></div><div class="tb"><small>Biru</small><b>${G.ts[1]}</b></div>`;
  else{const L=[...G.ents.values()].sort((a,b)=>b.s-a.s),m=G.me;h=`<div><small>Poinmu</small><b>${m?.s||0}<s>/${GOAL.bebas}</s></b></div><div><small>Waktu</small><b>${mmss(G.tl)}</b></div><div><small>Peringkat</small><b>${m?L.indexOf(m)+1:'-'}</b></div>`}
  if(h!==G.info){G.info=h;t.innerHTML=h}}
function mark(a,head){const e=$('#mark');G.mk=(performance.now()-(G.mkT||0)<700?G.mk:0)+a;G.mkT=performance.now();e.textContent=G.mk;e.className=head?'h on head':'h on';e.style.animation='none';void e.offsetWidth;e.style.animation='';const c=$('#cross');c.classList.add('x');clearTimeout(c.t);c.t=setTimeout(()=>c.classList.remove('x'),110)}
function feed(by,q){const l=document.createElement('li');const nm=e=>{const s=document.createElement('b');s.textContent=e.name;if(G.mode==='tim')s.className=e.team?'tb':'tr';if(e===G.me)s.className+=' me';return s};if(by&&by!==q)l.append(nm(by),' mengalahkan ',nm(q));else l.append(nm(q),' terjatuh');feedAdd(l)}
function feedAdd(l){const f=$('#feed');f.prepend(l);while(f.children.length>4)f.lastChild.remove();setTimeout(()=>l.remove(),5000)}
function setW(i){const e=G?.me;if(!e||!WP[i])return;if(e.w!==i){e.rl=0;e.cd=Math.max(e.cd,.12)}e.w=i;hold(e);setZoom(false);hudW();if(e.mag[i]<=0)reload(e)}
function setZoom(v){const e=G?.me;if(!e)return;e.zoom=v&&e.alive&&e.w!==4;document.body.classList.toggle('scope',!!e.zoom&&e.w===2)}

/* ---------- layar ---------- */
function show(id){$$('.ov').forEach(o=>o.classList.toggle('on',o.id===id));if(id&&document.pointerLockElement)document.exitPointerLock()}
function demo(){begin({demo:true,mode:'bebas',map:save.map,diff:'sedang',seed:7,ents:HEROES.slice(0,lite||touch?4:6).map((h,i)=>({id:'b'+i,own:'',kind:'bot',name:h.name,skin:h.id,team:0,hp:100}))});document.body.classList.remove('playing','scope','lowhp')}
function menu(){audio.mesin(null,0,0);leaveNet();demo();state='menu';refresh();show('menu');audio.music('menu')}
const cards=(el,L,cur,k)=>{el.innerHTML=L.map(o=>`<button class="${o.c||'map-'+o.id}" data-${k}="${o.id}" aria-pressed="${o.id===cur}"><b>${o.name}</b><span>${o.info}</span></button>`).join('')};
const heroes=(el,cur)=>{el.innerHTML=HEROES.map(h=>`<button data-h="${h.id}" aria-pressed="${h.id===cur}"><img alt="" src="${shots[h.id]}">${h.name}</button>`).join('')};
const diffs=(el,cur,mode)=>{const L=Object.entries(DIFF).map(([k,v])=>[k,v.n]);if(!ko(mode))L.push(['tanpa','Tanpa bot']);el.innerHTML=L.map(([k,n])=>`<button data-d="${k}" aria-pressed="${k===cur}">${n}</button>`).join('')};
function refresh(){heroes($('#hs'),save.hero);cards($('#ms'),MODES,save.mode,'m');cards($('#ps'),MAPS,save.map,'p');if(save.diff==='tanpa')save.diff='mudah';diffs($('#ds'),save.diff,'monster');$$('.snd').forEach(b=>b.textContent='Suara: '+(save.snd?'nyala':'mati'));$$('.mus').forEach(b=>b.textContent='Musik: '+(save.mus?'nyala':'mati'));$$('.aut').forEach(b=>{b.textContent='Tembak otomatis: '+(save.auto?'nyala':'mati')});$$('.gbr').forEach(b=>b.textContent='Gambar: '+save.gbr);$('#sens').value=save.sens;$('#bKol').textContent=`Koleksi: ${save.koin} koin`;povText()}
$('#menu').addEventListener('click',e=>{const d=e.target.closest('button')?.dataset;if(!d)return;if(d.h)save.hero=d.h;else if(d.m)save.mode=d.m;else if(d.p){const c=save.map!==d.p;save.map=d.p;if(c)demo()}else if(d.d)save.diff=d.d;else return;sfx('ui');persist();refresh()});
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.matches('.snd'))save.snd=!save.snd;else if(b.matches('.mus'))save.mus=!save.mus;else if(b.matches('.aut'))save.auto=!save.auto;else if(b.matches('.gbr')){const L=['otomatis','tajam','ringan'];save.gbr=L[(L.indexOf(save.gbr)+1)%3];pilihMutu()}else if(b.matches('.pov'))return setPov(save.pov+1);else return;audio.set(save.snd,save.mus);persist();refresh()});
$('#sens').oninput=e=>{save.sens=+e.target.value;persist()};
// koleksi: beli dengan koin, lalu pakai
let tab='topi';const coba=(j,id)=>gabung({topi:save.topi,punggung:save.punggung,warna:save.warna,[j]:id});
function koleksi(){const[j,,L]=JENIS_TOKO.find(t=>t[0]===tab);potret([['kini',()=>hero(save.hero,-1,gabung(save)),1.2,4.3],...L.map(x=>['tk_'+x.id,j==='warna'?()=>gun('blaster',x.id):()=>hero(save.hero,-1,coba(j,x.id)),j==='topi'?1.62:.98,j==='topi'?2.5:2.9]),...(j==='warna'?[['tk_',()=>gun('blaster'),0,0]]:[])]);
  $('#kKoin').textContent=save.koin+' koin';$('#kSaya').src=shots.kini;$('#kTab').innerHTML=JENIS_TOKO.map(([k,n])=>`<button data-t="${k}" aria-pressed="${k===tab}">${n}</button>`).join('');
  $('#kL').innerHTML=`<button data-b="" aria-pressed="${!save[j]}">${j==='warna'?`<img alt="" src="${shots.tk_}">`:'<i></i>'}<b>${j==='warna'?'Warna asli':'Tanpa '+(j==='topi'?'topi':'apa-apa')}</b><span>${save[j]?'Pakai':'Dipakai'}</span></button>`+L.map(x=>{const p=save.milik.includes(j+x.id),k=save[j]===x.id;return`<button data-b="${x.id}" aria-pressed="${k}" class="${p?'':save.koin>=x.h?'bisa':'kunci'}"><img alt="" src="${shots['tk_'+x.id]}"><b>${x.n}</b><span>${k?'Dipakai':p?'Pakai':x.h+' koin'}</span></button>`}).join('')}
const kMsg=t=>{$('#kMsg').textContent=t||''};
$('#bKol').onclick=()=>{kMsg('');koleksi();show('koleksi')};$('#bKolX').onclick=()=>{refresh();show('menu')};
$('#koleksi').addEventListener('click',e=>{const d=e.target.closest('button')?.dataset;if(!d)return;if(d.t){tab=d.t;kMsg('')}else if(d.b!==undefined){const x=cari(tab,d.b);if(x&&!save.milik.includes(tab+x.id)){if(save.koin<x.h)return kMsg(`Kurang ${x.h-save.koin} koin lagi untuk ${x.n}.`);save.koin-=x.h;save.milik.push(tab+x.id);kMsg(`${x.n} jadi milikmu!`);sfx('win')}else{kMsg('');sfx('ui')}save[tab]=d.b}else return;persist();koleksi()});
/* ---------- atur tombol ---------- */
// Letak disimpan sebagai pergeseran (bagian dari lebar dan tinggi layar) dan ukuran, terpisah untuk layar tegak dan mendatar.
const TBL=['bFire','bJump','bZoom','bLoad','bNaik'],arahL=()=>innerWidth<innerHeight?'t':'m';let aturP=null;
function pasangTombol(){const L=save.tbl?.[arahL()]||{};for(const id of TBL){const q=L[id],e=$('#'+id);e.style.translate=q?`${q[0]*innerWidth}px ${q[1]*innerHeight}px`:'';e.style.scale=q?q[2]:''}
  // pindahkan kembali ke dalam layar kalau ukuran layarnya berbeda
  for(const id of TBL){const q=L[id],e=$('#'+id),b=e.getBoundingClientRect();if(!q||!b.width)continue;const x=Math.max(0,4-b.left)-Math.max(0,b.right-innerWidth+4),y=Math.max(0,4-b.top)-Math.max(0,b.bottom-innerHeight+4);if(x||y){q[0]+=x/innerWidth;q[1]+=y/innerHeight;e.style.translate=`${q[0]*innerWidth}px ${q[1]*innerHeight}px`}}}
function atur(v){document.body.classList.toggle('atur',v);$('#atur').hidden=!v;const n=$('#bNaik');if(v){show('');n.hidden=false;n.lastChild.data='Naik';pilihT('bFire')}else{n.hidden=true;aturP=null;persist()}$$('.pilih').forEach(e=>v||e.classList.remove('pilih'));pasangTombol()}
let pilT='bFire';const posT=id=>{const k=arahL(),t=save.tbl||(save.tbl={}),L=t[k]||(t[k]={});return L[id]||(L[id]=[0,0,1])};
function pilihT(id){pilT=id;for(const q of TBL)$('#'+q).classList.toggle('pilih',q===id);$('#uk').value=save.tbl?.[arahL()]?.[id]?.[2]??1}
addEventListener('pointerdown',e=>{if($('#atur').hidden)return;const b=e.target.closest('button'),id=b&&TBL.includes(b.id)&&b.id;if(!id)return;e.preventDefault();e.stopPropagation();pilihT(id);aturP={p:e.pointerId,x:e.clientX,y:e.clientY};},{capture:true});
addEventListener('pointermove',e=>{if(!aturP||e.pointerId!==aturP.p)return;const q=posT(pilT);q[0]+=(e.clientX-aturP.x)/innerWidth;q[1]+=(e.clientY-aturP.y)/innerHeight;aturP.x=e.clientX;aturP.y=e.clientY;$('#'+pilT).style.translate=`${q[0]*innerWidth}px ${q[1]*innerHeight}px`},{capture:true});
for(const t of['pointerup','pointercancel'])addEventListener(t,e=>{if(aturP&&e.pointerId===aturP.p){aturP=null;pasangTombol()}},{capture:true});
$('#uk').oninput=e=>{posT(pilT)[2]=+e.target.value;pasangTombol()};
$('#bAtur').onclick=()=>atur(true);$('#aOk').onclick=()=>{atur(false);show('pause')};$('#aUl').onclick=()=>{delete save.tbl[arahL()];pasangTombol();pilihT(pilT)};
addEventListener('resize',pasangTombol);
let howFrom='menu';$('#bHow').onclick=()=>{howFrom='menu';show('how')};$('#bHow2').onclick=()=>{howFrom='pause';show('how')};$('#bHowX').onclick=()=>show(howFrom);
$('#bGo').onclick=()=>{audio.on();begin(config(false));lockMouse()};
$('#bOn').onclick=()=>online();
function pause(v){if(state!=='play'||!G||G.over)return;paused=v;release();if(v){$('#pT').textContent=G.net?'Menu':'Jeda';$('#pI').textContent=G.net?'Permainan online tetap berjalan.':'';show('pause')}else{show('');lockMouse()}}
function release(){setBig(false);inp.x=inp.z=0;inp.jump=inp.fire=false;for(const k in key)key[k]=false;joy=null;$('#joy').classList.remove('on');setZoom(false)}
$('#mini').addEventListener('pointerdown',e=>{e.preventDefault();if(playing())setBig(!big)});$('#big').addEventListener('pointerdown',e=>{e.preventDefault();setBig(false)});$('#bPov').onclick=e=>{setPov(save.pov+1);e.currentTarget.blur()};$('#bPause').onclick=()=>pause(true);$('#bRes').onclick=()=>pause(false);$('#bQuit').onclick=()=>menu();
function onEnd(m){if(G.over||G.demo)return;G.over=true;if(!$('#atur').hidden)atur(false);audio.mesin(null,0,0);onScore({...m,ts:G.ts,tl:G.tl,wv:G.wv,lf:G.lf,lv:G.lv,nx:0});release();const me=G.me,win=m.win,ok=win==='menang'||win===me?.id||(win==='t'+me?.team&&G.mode==='tim');sfx(ok?'win':'dead');
  $('#eT').textContent=win==='menang'?'Desa selamat! Kalian menang!':win==='kalah'?'Monster menang kali ini':win==='seri'?'Seri!':win==='t0'?'Tim Merah menang!':win==='t1'?'Tim Biru menang!':win===me?.id?'Kamu juara!':`${G.ents.get(win)?.name||'?'} juara!`;if(win==='menang'&&G.map!=='desa')$('#eT').textContent='Kalian menang!';
  if(G.mode==='misi')$('#eT').textContent=win==='menang'?'Misi berhasil!':'Misi belum berhasil';if(G.bm)$('#eT').textContent=win==='menang'?'Markas selamat!':'Markas hancur';dapat((win==='menang'&&!!(G.ms||G.bm)?KOIN.misi:ok?KOIN.menang:KOIN.selesai)+(G.mode==='monster'?G.wv*KOIN.babak:G.bm?(G.bm.n-1)*4:0),true);
  $('#eS').textContent=G.mode==='monster'?`Bertahan sampai gelombang ${G.wv}`:G.mode==='misi'?MISI[G.map].judul:G.bm?(win==='menang'?`Kalian bertahan ${MALAM} malam`:`Kalian bertahan sampai malam ke-${G.bm.n}`):'';$('#eK').textContent=`Kamu dapat ${G.koin} koin. Koinmu sekarang ${save.koin}.`;const L=[...G.ents.values()].filter(e=>e.kind!=='mob'&&e.kind!=='inti').sort((a,b)=>b.s-a.s);$('#eL').textContent='';L.forEach((e,i)=>{const l=document.createElement('li');l.className=(e===me?'me ':'')+(G.mode==='tim'?(e.team?'tb':'tr'):'');const im=document.createElement('img');im.alt='';im.src=shots[e.skin]||shots.bima;const n=document.createElement('span');n.textContent=`${i+1}. ${e.name}`;const s=document.createElement('b');s.textContent=e.s;const k=document.createElement('small');k.textContent=`${e.k} kena, ${e.d} jatuh`;l.append(im,n,k,s);$('#eL').append(l)});
  $('#bAgain').hidden=!isHost();$('#bRoom').hidden=!G.net;$('#eW').hidden=isHost();state='end';document.body.classList.remove('playing','scope','lowhp');$('#dead').hidden=true;setTimeout(()=>{if(state==='end')show('end')},900)}
$('#bAgain').onclick=()=>{if(NET)hostGo();else begin(config(false))};$('#bMenu').onclick=()=>menu();$('#bRoom').onclick=()=>{demo();state='menu';online()};

/* ---------- main bareng ---------- */
const ERR={tidakada:'Ruangan tidak ketemu. Cek lagi kodenya.',penuh:`Ruangan sudah penuh (${MAXP} pemain).`,sambung:'Belum berhasil tersambung. Coba pakai WiFi yang sama.'};
const oMsg=(t,bad)=>{const e=$('#oMsg');e.textContent=t||'';e.classList.toggle('bad',!!bad)};
function online(msg){$('#oName').value=save.name||'';$('#oA').hidden=!!LB;$('#oB').hidden=!LB;if(LB)lobby();oMsg(msg,!!msg);show('online');audio.music('menu')}
function lobby(){if(!NET||!LB)return;const h=NET.isHost;$('#oCode').textContent=NET.code;const ul=$('#oPl');ul.textContent='';LB.pl.forEach((p,i)=>{const l=document.createElement('li');if(p.id===NET.id)l.className='me';const im=document.createElement('img');im.alt='';im.src=shots[p.hero]||shots.bima;const n=document.createElement('span');n.textContent=p.name+(i?'':' (pembuat)');l.append(im,n);if(LB.mode==='tim'){const t=document.createElement(p.id===NET.id||h?'button':'em');t.className='tm '+(p.team?'tb':'tr');t.textContent=p.team?'Biru':'Merah';t.dataset.t=p.id;l.append(t)}ul.append(l)});
  heroes($('#oHs'),NET.me.hero);cards($('#oMs'),MODES,LB.mode,'m');cards($('#oPs'),MAPS,LB.map,'p');diffs($('#oDs'),LB.diff,LB.mode);$('#oSet').classList.toggle('ro',!h);$('#oGo').hidden=!h;$('#oWait').hidden=h;$('#oDt').textContent=ko(LB.mode)?'Kekuatan monster':'Lawan komputer'}
function pub(){if(!NET?.isHost||!LB)return;const old=new Map(LB.pl.map(p=>[p.id,p]));const L=[{id:NET.id,name:NET.me.name,hero:NET.me.hero,kos:NET.me.kos},...[...NET.peers.values()].filter(p=>p.hi).map(p=>({id:p.id,name:p.name,hero:p.hero,kos:p.kos}))];const c=[0,0];for(const p of L){const o=old.get(p.id);if(o)c[p.team=o.team]++}for(const p of L)if(p.team===undefined)c[p.team=c[0]<=c[1]?0:1]++;LB.pl=L;NET.send({k:'lobby',...LB});lobby()}
const cbs={
  msg(m,from){if(!NET)return;
    if(m.k==='hi'){if(!NET.isHost)return;const p=NET.peers.get(from);if(!p)return;const first=!p.hi;p.hi=1;p.name=String(m.name||'Pemain').slice(0,12);p.hero=HEROES.some(h=>h.id===m.hero)?m.hero:'bima';p.kos=gabung(pisah(m.kos));pub();if(first){sfx('pick');if(G?.net&&!G.over)late(p)}return}
    if(m.k==='tm'&&NET.isHost){const p=LB?.pl.find(q=>q.id===from);if(p){p.team=m.t?1:0;pub()}return}
    if(!NET.isHost){if(m.k==='lobby'){LB={pl:(Array.isArray(m.pl)?m.pl:[]).slice(0,MAXP).map(p=>({id:String(p.id),name:String(p.name).slice(0,12),hero:p.hero,kos:gabung(pisah(p.kos)),team:p.team?1:0})),mode:m.mode,map:m.map,diff:m.diff};if(state==='menu'){if(!$('#oB').hidden)lobby()}return}if(m.k==='go'){audio.on();begin(m);return}}
    if(!G||!G.net||m.g!==G.g)return;
    switch(m.k){
      case's':onState(m);break;case'f':onFire(m);break;case'g':onProj(m,false);break;case'x':onBoom(m);break;case'pk':onPick(m);break;case'h':onHurt(m);break;
      case'die':onDie(m);break;case'sp':onSpawn(m);break;
      case'b':{if(!Array.isArray(m.c))break;if(NET.isHost){const out=[];for(let i=0;i<m.c.length&&i<800;i+=2){const c=m.c[i]|0,t=m.c[i+1]|0;if(t&&G.X.w.b[c]&&!liq(G.X.w.b[c])){out.push(c,G.X.w.b[c]);continue}edit(c,t);out.push(c,G.X.w.b[c]??0)}send({k:'b',c:out})}else for(let i=0;i<m.c.length;i+=2)edit(m.c[i]|0,m.c[i+1]|0);break}
      default:if(NET.isHost){if(m.k==='rd'&&G.bm&&G.ents.has(from)){m.a?G.bm.rd.add(from):G.bm.rd.delete(from);G.scD=0;break}if(m.k==='nk'&&G.ents.get(String(m.id))?.own===from)bagiKursi(m);break}
        if(m.k==='kn'){onKursi(m);break}if(m.k==='mn'){menaraTembak(m);break}
        if(m.k==='sc')onScore(m);else if(m.k==='add')onAdd(m.e);else if(m.k==='rem')removeEnt(m.id);else if(m.k==='fl')onAnn(m);else if(m.k==='say')onSay(m);else if(m.k==='end')onEnd(m);else if(m.k==='ok'&&G.me&&!G.me.alive&&m.id===G.me.id)spawn(G.me)}},
  left(id,p){if(!NET)return;if(!NET.isHost){leaveNet();demo();state='menu';online('Sambungan ke pembuat ruangan terputus.');return}
    if(G?.net){const e=G.ents.get(id);if(e){removeEnt(id);send({k:'rem',id});if(!G.over)announce(`${e.name} keluar`)}}if(p.hi)pub()}};
function late(p){ // pemain yang masuk saat permainan berjalan
  const L=LB.pl.find(q=>q.id===p.id),d={id:p.id,own:p.id,kind:'p',name:p.name,skin:p.hero,kos:p.kos,team:G.mode==='tim'?L?.team||0:0,hp:100,alive:false};
  if(!ko(G.mode)){const b=[...G.ents.values()].find(e=>e.kind==='bot'&&e.team===d.team);if(b){removeEnt(b.id);send({k:'rem',id:b.id})}}else G.lv++;
  NET.send({k:'add',e:d,g:G.g},p.id);onAdd(d);const ed=[];for(const[i,t]of G.X.w.edits)ed.push(i,t);
  NET.to(p.id,{k:'go',g:G.g,net:true,mode:G.mode,map:G.map,diff:G.diff,seed:G.seed,ents:[...G.ents.values()].map(pack),pk:G.picks.map(q=>[q.x,q.y,q.z,q.t]),ed:ed.slice(0,24000),ts:G.ts,wv:G.wv,lv:G.lv,tl:G.tl,ct:G.ct,bg:G.bm&&{b:G.bm.b,s:G.bm.s,n:G.bm.n,t:r2(G.bm.t),ar:G.bm.ar},mi:G.ms&&{b:G.ms.b,i:G.ms.i.map(q=>q.a)},kn:G.ken.map(K=>[K.t,r2(K.x),r2(K.y),r2(K.z),r2(K.yaw),r2(K.s),K.p])});announce(`${p.name} ikut main`)}
function leaveNet(){const n=NET;NET=null;LB=null;n?.close()}
let busy=false;const myName=()=>{save.name=$('#oName').value.trim().slice(0,12);persist();return save.name||'Pemain'};
async function connect(fn){if(busy)return;busy=true;audio.on();const name=myName();leaveNet();const n=new Net({name,hero:save.hero,kos:gabung(save)},cbs);NET=n;oMsg('Menyambungkan…');for(const b of['#bMake','#bJoin'])$(b).disabled=true;
  try{await fn(n);if(NET!==n)return n.close();if(!LB)LB={pl:[],mode:save.mode,map:save.map,diff:save.diff};if(state==='menu'){$('#oA').hidden=true;$('#oB').hidden=false;oMsg('');n.isHost?pub():lobby()}}
  catch(e){console.warn(e);if(NET===n)leaveNet();oMsg(ERR[e.message]||'Gagal tersambung. Cek internet, lalu coba lagi.',1)}finally{busy=false;for(const b of['#bMake','#bJoin'])$(b).disabled=false}}
$('#bMake').onclick=()=>connect(n=>n.host());
$('#oF').onsubmit=e=>{e.preventDefault();const c=$('#oIn').value.replace(/\D/g,'');if(c.length!==4)return oMsg('Kodenya 4 angka.',1);document.activeElement?.blur();connect(n=>n.join(c))};
$('#bOX').onclick=()=>{if(LB){leaveNet();online()}else{leaveNet();refresh();show('menu')}};
$('#oB').addEventListener('click',e=>{const d=e.target.closest('button')?.dataset;if(!d||!NET||!LB)return;
  if(d.h){save.hero=d.h;persist();NET.me.hero=d.h;if(NET.isHost)pub();else{NET.send({k:'hi',...NET.me});lobby()}}
  else if(d.t){if(NET.isHost){const p=LB.pl.find(q=>q.id===d.t);if(p)p.team=p.team?0:1;pub()}else if(d.t===NET.id){const p=LB.pl.find(q=>q.id===d.t);NET.send({k:'tm',t:p.team?0:1})}}
  else if(NET.isHost){if(d.m){LB.mode=save.mode=d.m;if(ko(d.m)&&LB.diff==='tanpa')LB.diff='mudah'}else if(d.p)LB.map=save.map=d.p;else if(d.d)LB.diff=d.d;else return;persist();pub()}});
$('#oGo').onclick=()=>hostGo();
function hostGo(){if(!NET?.isHost||!LB)return;pub();const c=config(true);NET.send(c);begin(c);lockMouse()}

/* ---------- kendali ---------- */
const playing=()=>state==='play'&&!paused&&G?.me;
function lockMouse(){if(!touch&&!document.pointerLockElement)try{cv.requestPointerLock()?.catch?.(()=>{})}catch(e){}}
const look=(dx,dy,k)=>{const e=G.me;if(!e||!e.alive)return;const z=cam.fov/75,s=k*save.sens*z*(touch&&G.aim&&G.aim.a<.06?.6:1);e.yaw-=dx*s;e.pitch=clamp(e.pitch-dy*s,-1.55,1.55)};
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;if(e.code==='Escape'||e.code==='KeyP'){if(state==='play'&&($('#how').classList.contains('on')||!$('#atur').hidden))return;if(state==='play')pause(!paused);return}if(!playing())return;key[e.code]=true;if(G.bm&&e.code==='Digit5'&&G.me.w===4)pilihPal((G.pl+1)%PAL.length);if(G.bm&&e.code==='Enter'&&!e.repeat)siap();if(/^Digit[1-5]$/.test(e.code))setW(+e.code[5]-1);if(e.code==='KeyR')reload(G.me);if(e.code==='KeyE'&&!e.repeat)tombolNaik();if(e.code==='KeyM'&&!e.repeat)setBig(!big);if(e.code==='KeyV'&&!e.repeat)setPov(save.pov+1);if(/Space|Arrow|Tab/.test(e.code))e.preventDefault()});
addEventListener('keyup',e=>{key[e.code]=false});
addEventListener('blur',()=>{for(const k in key)key[k]=false;inp.fire=false});
document.addEventListener('mousemove',e=>{if(playing()&&document.pointerLockElement===cv)look(clamp(e.movementX,-200,200),clamp(e.movementY,-200,200),.0023)});
document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement&&playing()&&!touch)pause(true)});
addEventListener('wheel',e=>{if(playing()&&G.me.alive)setW((G.me.w+(e.deltaY>0?1:4))%5)},{passive:true});
addEventListener('contextmenu',e=>e.preventDefault());for(const g of['gesturestart','dblclick'])addEventListener(g,e=>e.preventDefault(),{passive:false});
let joy=null;const looks=new Map();
addEventListener('pointerdown',e=>{audio.on();const t=e.pointerType!=='mouse';if(t!==touch&&!(t&&e.pointerType==='pen')){touch=t;document.body.classList.toggle('touch',t)}},{capture:true});
cv.addEventListener('pointerdown',e=>{if(!playing())return;
  if(e.pointerType==='mouse'){if(document.pointerLockElement!==cv){lockMouse();looks.set(e.pointerId,[e.clientX,e.clientY]);cv.setPointerCapture(e.pointerId);if(!cv.nolock)return}if(e.button===2)setZoom(true);else if(e.button===0)inp.fire=true;return}
  e.preventDefault();cv.setPointerCapture(e.pointerId);if(e.clientX<innerWidth*.42&&!joy){joy={id:e.pointerId,x:e.clientX,y:e.clientY};const j=$('#joy');j.style.left=e.clientX+'px';j.style.top=e.clientY+'px';j.classList.add('on');document.body.classList.add('bisa');stick(0,0)}else looks.set(e.pointerId,[e.clientX,e.clientY])});
const stick=(x,y)=>{$('#joy i').style.transform=`translate(${x}px,${y}px)`};
function moveP(e){if(joy&&e.pointerId===joy.id){let x=e.clientX-joy.x,y=e.clientY-joy.y;const l=Math.hypot(x,y),R=52;if(l>R){x*=R/l;y*=R/l}stick(x,y);const d=Math.max(0,Math.min(1,(l-7)/(R-14)));inp.x=l?x/Math.min(l,R)*d:0;inp.z=l?y/Math.min(l,R)*d:0;return}
  const q=looks.get(e.pointerId);if(!q)return;if(playing()&&document.pointerLockElement!==cv)look(e.clientX-q[0],e.clientY-q[1],e.pointerType==='mouse'?.004:.0052);q[0]=e.clientX;q[1]=e.clientY}
function upP(e){if(joy&&e.pointerId===joy.id){joy=null;inp.x=inp.z=0;$('#joy').classList.remove('on')}looks.delete(e.pointerId);if(e.pointerType==='mouse'){if(e.button===2)setZoom(false);else inp.fire=false}}
addEventListener('pointermove',moveP);addEventListener('pointerup',upP);addEventListener('pointercancel',upP);
const hold2=(id,f,drag)=>{const b=$(id);b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);b.classList.add('dn');if(drag)looks.set(e.pointerId,[e.clientX,e.clientY]);if(playing())f(true)});const u=()=>{b.classList.remove('dn');f(false)};b.addEventListener('pointerup',u);b.addEventListener('pointercancel',u)};
$('#bNaik').addEventListener('pointerdown',e=>{e.preventDefault();tombolNaik()});
hold2('#bFire',v=>inp.fire=v,true);hold2('#bJump',v=>inp.jump=v,true);
$('#bZoom').addEventListener('pointerdown',e=>{e.preventDefault();if(playing())setZoom(!G.me.zoom)});$('#bLoad').addEventListener('pointerdown',e=>{e.preventDefault();if(playing())reload(G.me)});
$('#bar').innerHTML=WP.map((w,i)=>`<button data-w="${i}" aria-label="${w.n}"><img alt="" src="${shots[w.id]}"><b></b></button>`).join('');
$('#bar').addEventListener('pointerdown',e=>{const b=e.target.closest('button');if(b&&playing()){e.preventDefault();setW(+b.dataset.w);sfx('ui')}});

/* ---------- putaran utama ---------- */
const locked=()=>{const l=document.getElementById('gsLock');return !!l&&l.style.display==='flex'};
let last=performance.now();
function loop(t){requestAnimationFrame(loop);const dt=clamp((t-last)/1000,0,.25);last=t;if(!G)return;
  if(locked()){if(NET){leaveNet();demo();state='menu';online('Waktu main habis, jadi kamu keluar dari ruangan.')}else if(state==='play'&&!paused)pause(true)}
  const stop=paused&&!G.net;if(!stop){acc=Math.min(acc+dt,G.net?.25:.1);let n=0;while(acc>=DT&&n++<15){step(DT);acc-=DT;if(!G)return}}
  if(!(G.demo&&lite&&++fr%2))draw(stop?0:dt);if(state==='play'&&G.net===false&&G.me&&!paused)hudS();perf(dt)}
document.addEventListener('visibilitychange',()=>{audio.hush(document.hidden);last=performance.now();if(document.hidden&&state==='play'&&!G?.net)pause(true)});
window.PerangBalok={siap,pilihPal,PAL,bangunFase,place,perf,mutu,pilihMutu,atur,pasangTombol,KEN,dekat,tombolNaik,mintaKursi,muat,sisi,misiTahap,jurus,hentak,dapat,koleksi,say,empty,setBig,RES,setPov,aimDir,shot,addMob,blocks,onHurt,get G(){return G},get NET(){return NET},get LB(){return LB},get state(){return state},THREE,cam,rd,inp,key,save,begin,config,fire,dirOf,setW,step,draw,spawn,hurt,WP,at,touchMode:v=>{touch=v;document.body.classList.toggle('touch',v)},get gbr(){return{ratio,lite}}};
audio.set(save.snd,save.mus);menu();if(save.gbr==='ringan')pilihMutu();pasangTombol();$('#load').remove();requestAnimationFrame(loop);
if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
