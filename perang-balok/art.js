// Semua gambar dibuat lewat kode: tekstur piksel, jagoan, monster, dan senjata. Tidak ada aset dari game lain.
import {CanvasTexture,SRGBColorSpace,NearestFilter,NearestMipmapLinearFilter,BufferGeometry,Float32BufferAttribute,Mesh,Group,MeshLambertMaterial,Color} from './lib/three.min.js';
import {rng} from './world.js';
import {cari,pisah} from './toko.js';
import {BOS,INTI} from './misi.js';

/* ---------- tekstur balok 16x16 ---------- */
const T=16,hex=c=>[c>>16&255,c>>8&255,c&255];
function tiles(){
  const px=new Uint8ClampedArray(128*128*4),R=rng(77);
  const set=(t,x,y,c,m=1,a=255)=>{const i=((t>>3)*16+y)*128*4+((t%8)*16+x)*4,h=hex(c);px[i]=h[0]*m;px[i+1]=h[1]*m;px[i+2]=h[2]*m;px[i+3]=a};
  const each=(t,f)=>{for(let y=0;y<T;y++)for(let x=0;x<T;x++){const r=f(x,y);if(r)set(t,x,y,r[0],r[1]??1,r[2]??255)}};
  const n=(a,b)=>a+R()*(b-a),pick=a=>a[Math.floor(R()*a.length)];
  const blob=(t,c,k,cols)=>{for(let i=0;i<k;i++){const x=Math.floor(R()*16),y=Math.floor(R()*16),q=pick(cols);for(const[a,b]of[[0,0],[1,0],[0,1],[1,1]])if(R()<.8)set(t,(x+a)%16,(y+b)%16,q,n(.94,1.04))}};
  each(0,()=>[0x74c247,n(.9,1.06)]);blob(0,0,14,[0x86d455,0x62ad3a]);
  each(2,()=>[0x946640,n(.88,1.06)]);blob(2,0,10,[0x7d5333,0xa87a50]);
  const edge=(t,top,base)=>{const h=[...Array(16)].map(()=>3+Math.floor(R()*3));each(t,(x,y)=>y<h[x]?[top,n(.9,1.05)]:y===h[x]?[base,.72]:[base,n(.88,1.06)])};
  edge(1,0x74c247,0x946640);edge(12,0xf6faff,0x946640);
  each(3,()=>[0x9296a0,n(.93,1.04)]);blob(3,0,12,[0x80848e,0xa3a7b0]);for(let i=0;i<4;i++){let x=Math.floor(R()*16),y=Math.floor(R()*16);for(let k=0;k<4;k++)set(3,(x+k)%16,(y+(k>>1))%16,0x6d717b)}
  each(4,()=>[0xecd9a0,n(.95,1.04)]);blob(4,0,9,[0xdfc887,0xf6e8bb]);
  each(5,(x,y)=>{const r=y>>2,j=(r%2)*7+3;return y%4===3?[0x8a6236,1]:x===j?[0x94693b,1]:[0xc4975a,n(.93,1.03)-(r%2)*.05]});
  each(6,(x,y)=>[0x7d5b36,(x%4===0?.72:x%4===2?1.08:.95)*n(.94,1.05)]);each(7,(x,y)=>{const d=Math.max(Math.abs(x-7.5),Math.abs(y-7.5));return d>6.6?[0x6d4d2c,n(.9,1.05)]:[Math.floor(d)%2?0xc79f66:0xa97f49,n(.96,1.04)]});
  each(8,()=>{const r=R();return r<.13?[0,1,0]:[r<.45?0x3f8a2f:r<.8?0x55a83e:0x6cc04e,n(.92,1.06)]});each(28,()=>{const r=R();return r<.1?[0,1,0]:[r<.4?0x24583f:r<.86?0x2f7050:0xdfeef5,n(.92,1.05)]});
  const cob=(t,cols,gap)=>{const S=[];for(let i=0;i<9;i++)S.push([(i%3)*5.3+n(1,4),(i/3|0)*5.3+n(1,4),pick(cols)]);each(t,(x,y)=>{let a=99,b=99,c=0;for(const s of S)for(const ox of[-16,0,16])for(const oy of[-16,0,16]){const d=Math.hypot(x-s[0]-ox,y-s[1]-oy);if(d<a){b=a;a=d;c=s[2]}else if(d<b)b=d}return b-a<.9?[gap,1]:[c,n(.94,1.05)]})};
  cob(9,[0x8f949d,0x7d828c,0xa1a6ae],0x5b5f68);cob(29,[0x7f9b62,0x8f949d,0x6d8b57],0x4c5c43);
  each(10,(x,y)=>x===0||y===0||x===15||y===15?[0xe9fbff,1]:(x+y===8||x+y===9||x+y===21)&&x>1&&y>1&&x<14&&y<14?[0xffffff,1]:[0,1,0]);
  each(11,()=>[0xf6faff,n(.965,1.02)]);blob(11,0,8,[0xe6eefb,0xffffff]);
  each(13,(x,y)=>[(x*2+y)%13<2?0xd6f1ff:0x9ad2f4,n(.96,1.03)]);
  each(14,(x,y)=>{const r=y>>2,o=(r%2)*4;return y%4===3||(x+o)%8===7?[0xd8c4b2,.92]:[pick([0xb9553e,0xad4c38,0xc46049]),n(.96,1.04)]});
  each(15,()=>[0xe6cb8a,n(.95,1.03)]);each(16,(x,y)=>[y===0||y===15?0xc7a663:y===8&&x%8<5?0xcfae6c:0xe2c581,n(.95,1.03)]);
  each(17,()=>[0x3f8fd8,1]);each(18,()=>[pick([0x3b3d45,0x55575f,0x2c2e35]),1]);
  const wool=(t,c)=>each(t,(x,y)=>[c,((x>>1)+(y>>1))%2?1.03:.93]);wool(19,0xdb463c);wool(20,0x3b7bdf);
  each(21,(x,y)=>{const e=x<2||y<2||x>13||y>13,d=Math.abs(x-y)<2||Math.abs(x+y-15)<2;return e?[x===0||y===0||x===15||y===15?0x7a5227:0xa87338,1]:d?[0xb98142,1]:[0xdba75e,n(.94,1.04)-(y%4===3?.12:0)]});
  each(22,(x,y)=>[x%5===2?0x2f7a35:0x56a94d,(x%5===0&&y%4===1?1.5:1)*n(.95,1.04)]);each(23,(x,y)=>[Math.max(Math.abs(x-7.5),Math.abs(y-7.5))>6?0x2f7a35:0x6cbf5d,n(.95,1.04)]);
  each(24,(x,y)=>{const d=Math.max(Math.abs(x-7.5),Math.abs(y-7.5));return d>6.6?[0x9a6a2c,1]:[d<3?0xfffbe0:0xffdf7a,1]});
  each(25,(x,y)=>[x===0||y===0?0xfff2a0:x===15||y===15?0xc98a1a:(x+y)%7<2?0xffe778:0xffcb35,1]);
  each(26,(x,y)=>[0xf3ecdd,n(.96,1.02)]);each(27,(x,y)=>[y%4===3?0x5f2f28:0x9a5142,((x+(y>>2)*3)%6===0?.82:1)*n(.95,1.04)]);
  // lokasi baru: lava, tanah bulan, logam, panel surya, pelontar, basal, magma, kain hitam, abu, neon
  each(30,(x,y)=>{const v=Math.abs((x*3+y*5)%16-8)+Math.abs((y*3-x+32)%16-8);return[v<5?0xffe45c:v<9?0xffa62b:0xff6a1a,n(.95,1.03)]});blob(30,0,6,[0xd9430f,0xffc23a]);
  each(31,()=>[0xbfc2cc,n(.95,1.04)]);blob(31,0,7,[0xa6a9b5,0xd2d5de]);for(const[a,b,r]of[[4,5,2.2],[11,11,2.8],[12,3,1.4]])for(let y=0;y<16;y++)for(let x=0;x<16;x++){const d=Math.hypot(x-a,y-b);if(d<r)set(31,x,y,0x9b9eac,n(.96,1.03));else if(d<r+1)set(31,x,y,x-a+y-b>0?0xdfe2ea:0xa9acb8)}
  each(32,(x,y)=>x===0||y===0?[0xffffff,1]:x===15||y===15?[0xa9b2c0,1]:(x===2||x===13)&&(y===2||y===13)?[0x98a2b2,1]:[0xe2e7ee,n(.98,1.02)]);
  each(33,(x,y)=>x%8===0||y%8===0?[0xaebfe0,.9]:[0x2b4f9e,(x+y)%8<2?1.35:n(.94,1.05)]);
  each(34,(x,y)=>{const d=Math.max(Math.abs(x-7.5),Math.abs(y-7.5));return d>6.6?[0x4b2a6b,1]:d>5.6?[0xffffff,1]:Math.abs(x-7.5)<1.2||(y<9&&Math.abs(x-7.5)<7.6-Math.abs(y-2)*1.1&&y>2&&Math.abs(x-7.5)<y-1.5)?[0xffffff,1]:[0xff5ad0,n(.96,1.04)]});each(37,(x,y)=>y<4?[0xff5ad0,1]:[(x>>2)%2?0x4b2a6b:0x653a8f,n(.95,1.04)]);
  each(35,(x,y)=>[0x4d4853,(x%5===0?.75:x%5===2?1.12:1)*n(.94,1.05)]);each(36,()=>[0x3a3138,n(.9,1.08)]);for(let i=0;i<5;i++){let x=Math.floor(R()*16),y=Math.floor(R()*16);for(let k=0;k<9;k++){set(36,(x+16)%16,(y+16)%16,pick([0xff8a2a,0xffc04a,0xff5a1a]));if(R()<.5)x+=R()<.5?1:-1;else y++}}
  each(38,(x,y)=>[0x2a2c36,((x>>1)+(y>>1))%2?1.08:.94]);each(39,()=>[0x766b70,n(.93,1.05)]);blob(39,0,11,[0x655b61,0x8a7e82]);each(40,(x,y)=>x<2||y<2||x>13||y>13?[0x2c4a66,1]:[0x6ff4ff,n(.97,1.03)]);
  // mode bangun markas: balok duri dan menara penembak
  each(41,(x,y)=>{const a=x%8,b=y%8,d=Math.abs(a-3.5);return d<b*.5+.3&&b<7?[d<.6?0xffffff:a<3.5?0xd5dae4:0x9aa3b4,1]:[b===7?0x3a2a22:0x6b4a32,n(.92,1.05)]});
  each(42,(x,y)=>y<2||y>13?[0x23345c,1]:x<2||x>13?[0x2f4f92,1]:Math.hypot(x-7.5,y-7.5)<2.4?[0xffe27a,1]:Math.hypot(x-7.5,y-7.5)<4.2?[0x17223f,1]:[0x3b6fc4,n(.95,1.04)]);
  each(43,(x,y)=>{const d=Math.max(Math.abs(x-7.5),Math.abs(y-7.5));return d>6?[0x23345c,1]:d<2?[0xffe27a,1]:[0x3b6fc4,n(.95,1.04)]});
  return px}
export function atlas(){
  let a=tiles(),s=128;const cv=[];
  for(;;){const c=document.createElement('canvas');c.width=c.height=s;const g=c.getContext('2d'),im=g.createImageData(s,s);im.data.set(a);g.putImageData(im,0,0);cv.push(c);if(s===8)break; // berhenti saat satu ubin = satu piksel, supaya warna balok tidak bercampur di kejauhan
   
    const h=s/2,b=new Uint8ClampedArray(h*h*4);for(let y=0;y<h;y++)for(let x=0;x<h;x++){let r=0,q=0,l=0,w=0;for(const[i,j]of[[0,0],[1,0],[0,1],[1,1]]){const p=((y*2+j)*s+x*2+i)*4,al=a[p+3]/255;r+=a[p]*al;q+=a[p+1]*al;l+=a[p+2]*al;w+=al}const o=(y*h+x)*4;b[o]=r/(w||1);b[o+1]=q/(w||1);b[o+2]=l/(w||1);b[o+3]=w>1.5?255:0}a=b;s=h}
  const t=new CanvasTexture(cv[0]);t.mipmaps=cv;t.generateMipmaps=false;t.magFilter=NearestFilter;t.minFilter=NearestMipmapLinearFilter;t.colorSpace=SRGBColorSpace;return t}

/* ---------- badan kotak ---------- */
let mat=null;
export function bodyMat(){
  if(mat)return mat;const c=document.createElement('canvas');c.width=c.height=16;const g=c.getContext('2d'),R=rng(5);for(let y=0;y<16;y++)for(let x=0;x<16;x++){const v=Math.floor(226+R()*29);g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(x,y,1,1)}
  const t=new CanvasTexture(c);t.magFilter=NearestFilter;t.wrapS=t.wrapT=1000;t.colorSpace=SRGBColorSpace;return mat=new MeshLambertMaterial({map:t,vertexColors:true})}
const V=[[1,0,0,[[1,0,1],[1,0,0],[1,1,0],[1,1,1]],2,1],[-1,0,0,[[0,0,0],[0,0,1],[0,1,1],[0,1,0]],2,1],[0,1,0,[[0,1,1],[1,1,1],[1,1,0],[0,1,0]],0,2],[0,-1,0,[[0,0,0],[1,0,0],[1,0,1],[0,0,1]],0,2],[0,0,1,[[0,0,1],[1,0,1],[1,1,1],[0,1,1]],0,1],[0,0,-1,[[1,0,0],[0,0,0],[0,1,0],[1,1,0]],0,1]];
const col=new Color();
// kotak: [x,y,z tengah, lebar, tinggi, dalam, warna, terang?]
export function boxes(list,px=.075){
  const P=[],Nn=[],U=[],C=[],I=[];
  list.forEach(([x,y,z,w,h,d,c,glow],q)=>{const s=[w,h,d],o=[x-w/2,y-h/2,z-d/2];col.set(c);const m=glow?1.6:1;
    for(const f of V){const b=P.length/3;for(const k of f[3]){P.push(o[0]+k[0]*w,o[1]+k[1]*h,o[2]+k[2]*d);Nn.push(f[0],f[1],f[2]);U.push((k[f[4]]*s[f[4]]/px+q*3)/16,(k[f[5]]*s[f[5]]/px+q*5)/16);C.push(col.r*m,col.g*m,col.b*m)}I.push(b,b+1,b+2,b,b+2,b+3)}});
  const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(P,3));g.setAttribute('normal',new Float32BufferAttribute(Nn,3));g.setAttribute('uv',new Float32BufferAttribute(U,2));g.setAttribute('color',new Float32BufferAttribute(C,3));g.setIndex(I);return g}

const eyes=(c=0x1d2233,y=.24,s=.1)=>[[-.13,y,-.262,s,s*1.3,.02,0xffffff],[.13,y,-.262,s,s*1.3,.02,0xffffff],[-.12,y-.01,-.272,s*.6,s*.85,.02,c],[.12,y-.01,-.272,s*.6,s*.85,.02,c]];
const H0=c=>[0,.25,0,.52,.5,.52,c];
// h = kepala, b = badan, a = lengan, l = kaki; add = tambahan di badan
export const HEROES=[
  {id:'bima',name:'Bima',c:0xd64a3c,h:[H0(0xf0bd92),[0,.42,0,.58,.22,.58,0xaeb7c6],[0,.2,.05,.58,.44,.46,0xaeb7c6],[0,.33,-.29,.58,.06,.04,0x8792a4],[0,.62,.04,.1,.2,.42,0xd64a3c],...eyes()],b:[[0,0,0,.52,.64,.3,0xc9d1dd],[0,.03,-.16,.22,.3,.02,0xd64a3c],[0,-.28,0,.54,.08,.32,0x7a5230]],a:[0xaeb7c6,0x6f7a8c],l:[0x596579,0x3d4657]},
  {id:'raka',name:'Raka',c:0x33405f,h:[H0(0x2c3550),[0,.27,-.255,.44,.16,.02,0xf0bd92],[0,.42,0,.56,.09,.56,0xe23f3a],[.2,.38,.34,.1,.08,.2,0xe23f3a],[.12,.3,.38,.08,.18,.06,0xe23f3a],...eyes(0x1d2233,.27,.085)],b:[[0,0,0,.5,.64,.28,0x33405f],[0,-.22,0,.52,.1,.3,0xe23f3a],[.1,.08,-.15,.08,.44,.02,0x1f2740]],a:[0x33405f,0xe23f3a],l:[0x2c3550,0x1f2740]},
  {id:'oren',name:'Oren',c:0xf08a34,h:[H0(0xf08a34),[0,.1,-.3,.26,.18,.14,0xfff3e2],[0,.18,-.385,.09,.07,.05,0x2b1d1a],[-.18,.58,0,.15,.2,.1,0xf08a34],[.18,.58,0,.15,.2,.1,0xf08a34],[-.18,.57,-.052,.08,.12,.02,0x4a2a22],[.18,.57,-.052,.08,.12,.02,0x4a2a22],...eyes(0x2b1d1a,.31)],b:[[0,0,0,.5,.64,.3,0x3fa06b],[0,.24,0,.54,.12,.34,0xffd34d],[0,-.2,.28,.18,.18,.3,0xf08a34],[0,-.12,.48,.2,.22,.18,0xfff3e2]],a:[0x3fa06b,0xf08a34],l:[0xc96a20,0x4a2a22]},
  {id:'momo',name:'Momo',c:0xf2f2f2,h:[H0(0xf7f7f5),[-.22,.53,0,.16,.14,.12,0x25262c],[.22,.53,0,.16,.14,.12,0x25262c],[-.13,.25,-.261,.17,.2,.02,0x25262c],[.13,.25,-.261,.17,.2,.02,0x25262c],[0,.12,-.29,.16,.1,.08,0xffffff],[0,.15,-.335,.08,.05,.02,0x25262c],[-.12,.26,-.275,.06,.08,.02,0xffffff],[.12,.26,-.275,.06,.08,.02,0xffffff]],b:[[0,0,0,.54,.64,.32,0xf7f7f5],[0,.2,0,.56,.22,.34,0x25262c],[0,-.12,-.17,.2,.2,.02,0x7ed957]],a:[0x25262c,0x3a3c45],l:[0x25262c,0x3a3c45]},
  {id:'dodo',name:'Dodo',c:0x58b84c,h:[H0(0x62c455),[0,.13,-.33,.4,.24,.2,0x7bd66c],[-.1,.19,-.435,.05,.05,.02,0x2d5c28],[.1,.19,-.435,.05,.05,.02,0x2d5c28],[0,.03,-.434,.32,.04,.02,0xffffff],[0,.56,-.05,.1,.14,.14,0xffb52e],[0,.52,.18,.1,.12,.14,0xffb52e],...eyes(0x1d2233,.36)],b:[[0,0,0,.52,.64,.32,0x62c455],[0,-.02,-.165,.34,.5,.02,0xf3e9a8],[0,.2,.19,.1,.14,.12,0xffb52e],[0,-.02,.19,.1,.14,.12,0xffb52e],[0,-.22,.3,.2,.18,.36,0x58b84c],[0,-.26,.54,.12,.12,.2,0x58b84c]],a:[0x62c455,0x4a9c40],l:[0x58b84c,0x3f8636]},
  {id:'robi',name:'Robi',c:0x4fc3d9,h:[H0(0xdfe6ee),[0,.26,-.262,.42,.24,.02,0x1b2a3d],[-.1,.27,-.275,.1,.1,.02,0x5ff2ff,1],[.1,.27,-.275,.1,.1,.02,0x5ff2ff,1],[0,.55,0,.05,.14,.05,0x8b97a8],[0,.65,0,.11,.1,.11,0xff5d4d,1],[-.29,.25,0,.07,.18,.18,0x4fc3d9],[.29,.25,0,.07,.18,.18,0x4fc3d9]],b:[[0,0,0,.52,.62,.32,0xdfe6ee],[0,.06,-.17,.3,.24,.02,0x1b2a3d],[-.07,.08,-.182,.08,.08,.02,0xff5d4d,1],[.07,.08,-.182,.08,.08,.02,0xffd34d,1],[0,-.28,0,.44,.08,.28,0x8b97a8]],a:[0x8b97a8,0x4fc3d9],l:[0x8b97a8,0x4fc3d9]},
  {id:'luna',name:'Luna',c:0x9a6bff,h:[H0(0xf6cba6),[0,.28,.06,.62,.6,.5,0xf4f6fb],[0,.55,0,.62,.08,.6,0xf4f6fb],[0,.0,0,.62,.07,.6,0x9a6bff],[-.29,.28,-.22,.05,.5,.12,0xf4f6fb],[.29,.28,-.22,.05,.5,.12,0xf4f6fb],[0,.43,-.27,.5,.12,.03,0x6b3f2a],...eyes(0x3a2140,.24)],b:[[0,0,0,.54,.64,.32,0xf4f6fb],[0,.06,-.17,.26,.18,.02,0x9a6bff],[0,.02,.24,.42,.5,.18,0xc9cfde],[0,-.24,0,.56,.07,.34,0x9a6bff]],a:[0xf4f6fb,0x9a6bff],l:[0xf4f6fb,0x9a6bff]},
  {id:'gigi',name:'Gigi',c:0x5b8fb8,h:[H0(0x6aa1cb),[0,.09,-.27,.44,.18,.06,0xf1f7fb],[-.15,.17,-.305,.06,.06,.02,0xffffff],[-.05,.17,-.305,.06,.06,.02,0xffffff],[.05,.17,-.305,.06,.06,.02,0xffffff],[.15,.17,-.305,.06,.06,.02,0xffffff],[0,.1,-.302,.34,.05,.02,0x9c3b46],[0,.6,.06,.08,.24,.22,0x5b8fb8],[0,.7,.14,.08,.1,.12,0x5b8fb8],...eyes(0x15202c,.35)],b:[[0,0,0,.52,.64,.3,0x6aa1cb],[0,-.02,-.16,.36,.58,.02,0xf1f7fb],[0,-.2,.24,.08,.22,.24,0x5b8fb8]],a:[0x6aa1cb,0x5b8fb8],l:[0xffb52e,0x4a7698]}];
export const MOBS={
  slimo:{name:'Slimo',hp:36,hw:.42,h:.85,sp:3.4,dmg:8,c:0x7be05a,pts:1},
  jamur:{name:'Jamur',hp:55,hw:.36,h:1.5,sp:2.5,dmg:9,c:0xd84a5a,pts:2},
  golem:{name:'Golem',hp:170,hw:.55,h:2.2,sp:2.2,dmg:20,c:0x8f949d,pts:4},
  raja:{name:'Raja Golem',hp:900,hw:.85,h:3.5,sp:2.4,dmg:26,c:0xffcb35,pts:15}};

const partCache={};
function rig(key,def){ // def: {part:[boxes, pivotY, x]}
  const g=new Group();g.parts={};const c=partCache[key]||(partCache[key]={});
  for(const k in def){const[b,y,x=0,z=0]=def[k],m=new Mesh(c[k]||(c[k]=boxes(b)),bodyMat());m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=false;g.add(m);g.parts[k]=m}
  return g}
export const TEAMC=[0xe0483e,0x3b7bdf];
const kc={};export const kotak=(k,l)=>new Mesh(kc[k]||(kc[k]=boxes(l,.05)),bodyMat());
export const inti=m=>{const g=new Group();g.parts={};const q=kotak('inti'+m,INTI[m]||INTI.desa);q.castShadow=q.receiveShadow=true;g.add(q);return g};
export function hero(id,team=-1,kos=''){
  const s=HEROES.find(x=>x.id===id)||HEROES[0],band=team>=0?[[0,.17,0,.235,.12,.255,TEAMC[team]]]:[];
  const arm=[[0,-.24,0,.2,.52,.22,s.a[0]],[0,-.55,0,.2,.14,.22,s.a[1]],...band.map(([,,,w,h,d,c])=>[0,-.12,0,w,h,d,c])],leg=[[0,-.28,0,.23,.56,.25,s.l[0]],[0,-.63,-.02,.24,.14,.29,s.l[1]]];
  const body=[...s.b];if(team>=0)body.push([0,.27,0,.56,.08,.36,TEAMC[team]]);
  const g=rig(s.id+team,{body:[body,1.02],head:[s.h,1.34],armL:[arm,1.3,-.36],armR:[arm,1.3,.36],legL:[leg,.7,-.13],legR:[leg,.7,.13]});
  g.hand=new Group();g.hand.position.set(0,-.55,-.1);g.hand.rotation.x=-Math.PI/2;g.parts.armR.add(g.hand);
  const q=pisah(kos);for(const[j,p]of[['topi','head'],['punggung','body']]){const t=cari(j,q[j]);if(t){const m=kotak(j+t.id,t.k);m.castShadow=true;g.parts[p].add(m)}}return g}
export function mob(type,v){
  if(type==='slimo')return rig(type,{body:[[[0,.4,0,.8,.76,.8,0x6fd14e],[0,.42,0,.84,.5,.7,0x86ea64],[-.19,.5,-.41,.17,.2,.03,0xffffff],[.19,.5,-.41,.17,.2,.03,0xffffff],[-.17,.48,-.43,.09,.13,.02,0x173018],[.17,.48,-.43,.09,.13,.02,0x173018],[0,.24,-.41,.3,.07,.03,0x2f6b2a],[0,.86,0,.12,.14,.12,0x4fae36],[.5,.42,-.1,.15,.17,.46,0x3f8fe0],[.5,.44,-.42,.08,.09,.2,0xdfe6ee],[.5,.44,-.54,.13,.13,.05,0xffb52e],[.5,.28,.04,.1,.14,.11,0x2b3a55]],0]});
  if(type==='jamur')return rig(type,{body:[[[0,.42,0,.5,.72,.46,0xf4e6cf],[-.12,.55,-.24,.09,.13,.02,0x2b1d1a],[.12,.55,-.24,.09,.13,.02,0x2b1d1a],[0,.36,-.24,.18,.05,.02,0x9c5a4a],[.31,.36,-.02,.14,.13,.16,0xd9c3a0],[.38,.42,-.16,.17,.19,.52,0x6a4fc9],[.38,.42,-.45,.24,.24,.09,0xe88bd8,1],[.38,.55,-.1,.1,.09,.16,0x2b2347]],.05],head:[[[0,.12,0,1.0,.28,1.0,0xd84a5a],[0,.34,0,.74,.22,.74,0xe25a68],[0,.48,0,.4,.1,.4,0xe25a68],[-.28,.24,-.3,.18,.12,.18,0xfff3e2],[.3,.24,.18,.18,.12,.18,0xfff3e2],[.12,.44,-.3,.16,.08,.16,0xfff3e2],[-.2,.44,.2,.16,.08,.16,0xfff3e2],[.5,.12,-.2,.02,.16,.16,0xfff3e2],[-.2,.12,-.5,.18,.16,.02,0xfff3e2]],.86],legL:[[[0,-.06,0,.18,.14,.24,0xd9c3a0]],.12,-.13],legR:[[[0,-.06,0,.18,.14,.24,0xd9c3a0]],.12,.13]});
  const k=type==='raja',V=k&&BOS[v],s=V?V[0]:k?0xb58a3a:0x8f949d,d=V?V[1]:k?0x8a6524:0x6d727c,e=V?V[2]:k?0xff5b2e:0x7dfcff,au=V?V[3]:0xffcb35,m=0x7f9b62;
  const g=rig(type+(V?v:''),{body:[[[0,0,0,.95,.9,.6,s],[0,.3,-.02,1.05,.34,.66,d],[-.25,-.12,-.31,.2,.18,.04,k?au:m],[.22,.05,-.31,.26,.14,.04,k?au:m],[0,-.38,0,.7,.2,.5,d]],1.2],head:[[[0,.22,0,.52,.46,.5,s],[-.12,.24,-.26,.12,.08,.03,e,1],[.12,.24,-.26,.12,.08,.03,e,1],[0,.06,-.26,.3,.06,.03,0x34363d],[0,.38,-.06,.56,.12,.5,d],...(V?V[4]:k?[[0,.52,0,.5,.1,.5,0xffcb35],[-.2,.63,-.2,.1,.14,.1,0xffe778],[.2,.63,-.2,.1,.14,.1,0xffe778],[0,.66,-.2,.1,.2,.1,0xff5b4d],[-.2,.63,.2,.1,.14,.1,0xffe778],[.2,.63,.2,.1,.14,.1,0xffe778]]:[[.14,.48,.06,.2,.08,.24,m]])],1.68],
    armL:[[[0,-.4,0,.32,.9,.36,s],[0,-.9,0,.42,.34,.46,d],[0,-.92,-.5,.13,.13,.8,0x7a5230],[0,-.92,-.98,.4,.4,.44,k?0xffcb35:0x565b66],[0,-.92,-.98,.46,.12,.48,k?0xe0483e:0x3f434c]],1.55,-.68],armR:[[[0,-.4,0,.32,.9,.36,s],[0,-.9,0,.42,.34,.46,d],[0,-1.18,0,.3,.42,.3,0x2f3446],[0,-1.42,0,.4,.12,.4,k?0xffcb35:0xffb52e],[0,-1.485,0,.22,.02,.22,k?0xff5b2e:0x14161c,k?1:0],[0,-1.1,.2,.12,.3,.1,0xe0483e]],1.55,.68],legL:[[[0,-.34,0,.34,.72,.38,d]],.72,-.24],legR:[[[0,-.34,0,.34,.72,.38,d]],.72,.24]});
  if(k)g.scale.setScalar(1.55);return g}

/* ---------- senjata ---------- laras mengarah ke -Z */
const G={
  blaster:[[0,0,.02,.1,.14,.42,0x3f8fe0],[0,.02,-.3,.06,.07,.3,0xdfe6ee],[0,.02,-.46,.09,.1,.06,0xffb52e],[0,-.13,.14,.08,.18,.1,0x2b3a55],[0,.1,.02,.05,.05,.2,0x2b3a55],[0,-.1,-.1,.07,.14,.09,0xffd34d]],
  pompa:[[0,0,.06,.12,.13,.4,0xb0713a],[-.035,.03,-.32,.06,.07,.42,0x6d727c],[.035,.03,-.32,.06,.07,.42,0x6d727c],[0,-.045,-.26,.12,.07,.18,0x8a5526],[0,-.13,.18,.08,.18,.1,0x8a5526],[0,.03,-.52,.15,.1,.05,0xe0483e]],
  busur:[[0,0,.05,.08,.1,.5,0x6a4fc9],[0,.02,-.36,.05,.05,.5,0xc9b8ff],[0,.02,-.63,.1,.1,.07,0x7dfcff,1],[0,.12,.04,.07,.08,.26,0x2b2347],[0,.12,-.1,.09,.1,.04,0x7dfcff,1],[0,-.12,.18,.07,.17,.09,0x2b2347],[-.1,0,-.2,.12,.04,.05,0xc9b8ff],[.1,0,-.2,.12,.04,.05,0xc9b8ff]],
  bom:[[0,.02,-.12,.22,.22,.62,0x3fa06b],[0,.02,-.44,.27,.27,.08,0xffd34d],[0,.02,.2,.25,.25,.07,0xffd34d],[0,-.16,.08,.08,.18,.1,0x24503a],[0,.16,0,.05,.07,.2,0x24503a],[0,.02,-.485,.15,.15,.02,0x20242e]],
  balok:[[0,0,-.1,.26,.26,.26,0xdba75e],[0,0,-.1,.27,.05,.27,0xa87338],[0,0,-.1,.05,.27,.27,0xa87338]]};
// warna senjata: warna asli dipetakan ke empat warna kulitnya menurut terang-gelapnya
const kulit=(l,w)=>l.map((b,i)=>{const c=b[6],t=((c>>16&255)*.3+(c>>8&255)*.59+(c&255)*.11)/255,q=[...b];q[6]=b[7]?w[3]:t<.28?w[0]:t<.56?w[1]:i%3===2?w[3]:w[2];return q});
const gc={};export const gun=(id,w='')=>{const W=id!=='balok'&&cari('warna',w),k=id+(W?w:'');return new Mesh(gc[k]||(gc[k]=boxes(W?kulit(G[id],W.w):G[id],.05)),bodyMat())};
