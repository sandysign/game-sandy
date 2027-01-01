// Dunia balok: data, pembuat peta, mesh, tabrakan, sinar, dan peta jalan untuk bot.
// Peta harus persis sama di semua perangkat, jadi pembuatnya hanya memakai + - * dan hash bilangan bulat (tanpa Math.sin).
import {BufferGeometry,BufferAttribute} from './lib/three.min.js';
import {REL} from './rel.js';
export const W=72,D=72,H=32,SEA=3,CH=12;
const N=W*D*H;
// id blok: [nama, ubin atas, ubin samping, ubin bawah, kekuatan]
export const B={AIR:0,GRASS:1,DIRT:2,STONE:3,SAND:4,PLANK:5,LOG:6,LEAF:7,COBBLE:8,GLASS:9,SNOW:10,ICE:11,BRICK:12,SANDST:13,WATER:14,BED:15,RED:16,BLUE:17,CRATE:18,CACTUS:19,LAMP:20,GOLD:21,PLASTER:22,ROOF:23,PINE:24,MOSS:25,LAVA:26,MOON:27,METAL:28,PANEL:29,PAD:30,BASALT:31,MAGMA:32,BLACK:33,ASH:34,NEON:35,DURI:36,MENARA:37};
export const BLOCKS=[null,[0,1,2,3],[2,2,2,3],[3,3,3,6],[4,4,4,3],[5,5,5,4],[7,6,7,5],[8,8,8,1],[9,9,9,6],[10,10,10,1],[11,12,2,3],[13,13,13,2],[14,14,14,6],[15,16,15,5],[17,17,17,99],[18,18,18,1e9],[19,19,19,4],[20,20,20,4],[21,21,21,4],[23,22,23,2],[24,24,24,2],[25,25,25,6],[26,26,26,4],[27,27,27,4],[28,28,28,1],[29,29,29,6],[30,30,30,99],[31,31,31,3],[32,32,32,6],[33,32,32,5],[34,37,37,8],[35,35,35,6],[36,36,36,5],[38,38,38,4],[39,39,35,3],[40,40,40,4],[41,41,41,4],[43,42,42,7]];
// cairan bisa dilewati badan dan peluru
export const liq=b=>b===B.WATER||b===B.LAVA;
const GLOW={[B.LAMP]:1.7,[B.LAVA]:1.5,[B.MAGMA]:1.3,[B.NEON]:1.6};
const LMAX=9;
export const COLORS=[0,0x6fbf45,0x8f6239,0x8b8f96,0xe8d596,0xb98a52,0x7a5a35,0x4f9a3a,0x7e8288,0xcfeef5,0xf4f9ff,0x9fd4f2,0xb4573f,0xdcc07c,0x3f8fd8,0x44464d,0xd8433b,0x3a76d8,0xc9914a,0x4c9a46,0xffe08a,0xffcf3a,0xeee6d6,0x8a4a3c,0x2f6b4d,0x7d9466,0xff7a1e,0xb9bcc6,0xe4e9f0,0x2b4f9e,0xff5ad0,0x4a4550,0xd8541e,0x2a2c36,0x6e6468,0x5ff2ff,0xc9ced8,0x3b6fc4];
const see=new Uint8Array(64);for(const b of[0,B.LEAF,B.GLASS,B.WATER,B.PINE,B.CACTUS])see[b]=1;
export const at=(x,y,z)=>x+W*(z+D*y);
export const rng=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const hash=(x,z,s)=>{let h=Math.imul(x,374761393)+Math.imul(z,668265263)+Math.imul(s,1274126177)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
const noise=(x,z,s,c)=>{const X=Math.floor(x/c),Z=Math.floor(z/c),f=x/c-X,g=z/c-Z,u=f*f*(3-2*f),v=g*g*(3-2*g),a=hash(X,Z,s),b=hash(X+1,Z,s),d=hash(X,Z+1,s),e=hash(X+1,Z+1,s);return(a+(b-a)*u)*(1-v)+(d+(e-d)*u)*v};

export const MAPS=[
  {id:'desa',name:'Desa Hijau',info:'Rumah kayu, menara, dan pohon rindang',sky:[0x3f8fe0,0xbfe6ff],sun:0xfff1cf,hemi:[0xcfe8ff,0x8a7a55],fog:[45,105],sd:[.55,1,.35],water:0x3f8fd8},
  {id:'kuil',name:'Kuil Gurun',info:'Piramida berisi emas dan reruntuhan',sky:[0x4a9ad4,0xffe2ae],sun:0xffe0a0,hemi:[0xffeccc,0xb08850],fog:[45,105],sd:[-.6,.9,.4],water:0x2fa7b0},
  {id:'salju',name:'Benteng Salju',info:'Dua benteng saling berhadapan',sky:[0x35509a,0xf5b8a8],sun:0xffd2b0,hemi:[0xc4d2ff,0x8088b0],fog:[40,100],sd:[.8,.62,-.35],water:0x4a78c0},
  {id:'bajak',name:'Pulau Bajak Laut',info:'Kapal besar, mercusuar, dan gua harta',sky:[0x1f9be0,0xc9f6f0],sun:0xfff0c4,hemi:[0xd2f4ff,0x9a8a5c],fog:[50,115],sd:[.5,.95,.5],water:0x1fb8c4},
  {id:'berapi',name:'Gunung Berapi',info:'Awas lava panas! Injak balok pelontar',sky:[0x3a2350,0xff9a5c],sun:0xffc08a,hemi:[0xffcdb0,0x8a5a50],fog:[42,105],sd:[-.5,.85,-.45],water:0xff7a1e,cloud:0x5a4650,lava:true},
  {id:'bulan',name:'Stasiun Bulan',info:'Lompat tinggi di gravitasi ringan',sky:[0x05070f,0x1a2346],sun:0xffffff,hemi:[0xc8d4ff,0x6a6e80],fog:[60,135],sd:[.6,.75,.3],water:0xb0b3bd,cloud:0,stars:true,grav:.42}];

export class World{
  constructor(mapId,seed,lapang=false){this.L=lapang?6:0;this.b=new Uint8Array(N);this.g=new Int16Array(W*D);this.dirty=new Set();this.edits=new Map();this.dmg=new Map();this.map=MAPS.find(m=>m.id===mapId)||MAPS[0];this.seed=seed;this.R=rng(seed);this.gen();this.dirty.clear();this.edits.clear();for(let i=0;i<(W/CH)*(D/CH);i++)this.dirty.add(i)}
  get(x,y,z){if(y<0)return B.BED;if(y>=H)return 0;if(x<0||z<0||x>=W||z>=D)return y<=SEA?B.SAND:0;return this.b[at(x,y,z)]}
  solid(x,y,z){if(x<0||z<0||x>=W||z>=D)return true;const b=y<0?B.BED:y>=H?0:this.b[at(x,y,z)];return b!==0&&!liq(b)}
  put(x,y,z,t){if(x<0||y<0||z<0||x>=W||y>=H||z>=D)return;this.b[at(x,y,z)]=t}
  // perubahan saat bermain
  edit(i,t){if(!(i>=0&&i<N)||this.b[i]===B.BED||!(t>=0&&t<BLOCKS.length))return false;const x=i%W,z=(i/W|0)%D,y=i/(W*D)|0;
    if(this.b[i]===t)return false;const gl=GLOW[t]||GLOW[this.b[i]];this.ld=true;this.b[i]=t;this.edits.set(i,t);this.dmg.delete(i);
    const c=(a,b)=>{if(a>=0&&b>=0&&a<W&&b<D)this.dirty.add((a/CH|0)+(b/CH|0)*(W/CH))};c(x,z);for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]])c(x+a,z+b);if(gl)for(const a of[-LMAX,0,LMAX])for(const b of[-LMAX,0,LMAX])c(x+a,z+b);return true}

  /* ---------- pembuat peta ---------- */
  gen(){
    const s=this.seed,m=this.map.id;if(this.L)return this.lapang(m,s);
    for(let z=0;z<D;z++)for(let x=0;x<W;x++){
      if(m==='berapi'||m==='bulan'||m==='bajak'){const h=this.bumi(m,x,z,s);this.g[x+z*W]=h;this.column(x,z,h);continue}
      let h=5+noise(x,z,s,17)*(m==='desa'?5:3.2)+noise(x,z,s+9,7)*1.6;
      const e=Math.min(x,z,W-1-x,D-1-z)+noise(x,z,s+5,6)*3-1;if(e<8)h=1+(h-1)*Math.max(0,e)/8;
      h=Math.floor(h);this.g[x+z*W]=h;this.column(x,z,h)}
    if(m==='desa')this.desa();else if(m==='kuil')this.kuil();else if(m==='salju')this.salju();else this[m]();
  }
  // lahan untuk mode Bangun Markas: tengahnya datar dan kosong, hiasan hanya di pinggir dan sudut peta
  lapang(m,s){
    const L=this.L,R=this.R,C=35.5,K=this.keep=new Set();
    for(let z=0;z<D;z++)for(let x=0;x<W;x++){const r=Math.sqrt((x-C)*(x-C)+(z-C)*(z-C));let h;
      if(m==='berapi'||m==='bulan'||m==='bajak')h=this.bumi(m,x,z,s);else{h=5+noise(x,z,s,17)*4+noise(x,z,s+9,7)*1.6;const e=Math.min(x,z,W-1-x,D-1-z)+noise(x,z,s+5,6)*3-1;if(e<8)h=1+(h-1)*Math.max(0,e)/8}
      if(h>L)h=L+(h-L)*.6;h=Math.floor(L+(h-L)*Math.max(0,Math.min(1,(r-22)/5))+.5);
      if(m==='berapi'){const q=Math.sqrt((x-13)*(x-13)+(z-13)*(z-13));if(q<9.5)h=Math.max(h,Math.floor(L+(9.5-Math.max(q,3))*.95))}
      this.g[x+z*W]=h;this.column(x,z,h);if(r<22.5)K.add(x+z*W)}
    const hias=(n,f)=>this.scatter(n,(x,z)=>{if(this.free(x-1,z-1,3,3))f(x,z)}),pohon=(n,k)=>this.scatter(n,(x,z)=>this.tree(x,z,k));
    if(m==='desa'){this.tower(9,10,B.COBBLE,9);this.house(53,9,9,8,B.PLASTER,B.BRICK);this.house(9,54,9,8,B.PLANK,B.ROOF);this.house(54,54,8,8,B.PLASTER,B.ROOF);pohon(130)}
    else if(m==='kuil'){const y=this.flat(8,8,12,12)+1;for(let i=0;i<6;i++)this.box(8+i,y+i,8+i,12-2*i,1,12-2*i,i%3===2?B.PLASTER:B.SANDST);this.box(13,y+6,13,2,1,2,B.GOLD);
      this.tower(57,57,B.SANDST);this.house(54,9,8,8,B.PLASTER,B.SANDST);this.ruin(11,56,B.SANDST);this.ruin(14,61,B.BRICK);pohon(60,'palm');hias(70,(x,z)=>this.box(x,this.g[x+z*W]+1,z,1,2+Math.floor(R()*2),1,B.CACTUS))}
    else if(m==='salju'){this.tower(10,10,B.BRICK,9);this.tower(57,57,B.COBBLE,8);this.house(54,9,8,8,B.LOG,B.SNOW);this.house(9,54,8,8,B.LOG,B.SNOW);hias(14,(x,z)=>this.box(x,this.g[x+z*W]+1,z,1,1+Math.floor(R()*3),1,B.ICE));pohon(130,'pine')}
    else if(m==='bajak'){this.suar(56,56);this.house(54,10,8,7,B.PLANK,B.SANDST);this.house(10,54,7,8,B.LOG,B.RED);this.ruin(11,11,B.COBBLE);this.box(15,this.g[15+15*W]+1,15,2,1,2,B.GOLD);this.selat();pohon(120,'palm')}
    else if(m==='berapi'){const t=this.g[13+13*W];for(let z=10;z<17;z++)for(let x=10;x<17;x++)if((x-13)*(x-13)+(z-13)*(z-13)<9){for(let y=3;y<=t;y++)this.put(x,y,z,y<t-2?B.MAGMA:y<t?B.LAVA:0);this.g[x+z*W]=t-3}
      for(let z=3;z<23;z++)for(let x=3;x<23;x++){const q=(x-13)*(x-13)+(z-13)*(z-13);if(q>=9&&q<90){K.add(x+z*W);if(R()<.13)this.put(x,this.g[x+z*W],z,B.MAGMA)}}this.kawah=[13.5,t+.4,13.5];
      this.tower(57,57,B.BASALT,10);this.house(53,9,9,8,B.STONE,B.BRICK);this.ruin(11,57,B.BASALT);hias(26,(x,z)=>{for(const[a,b]of[[0,0],[1,0],[0,1]])this.box(x+a,this.g[x+a+(z+b)*W]+1,z+b,1,1+Math.floor(R()*5),1,B.BASALT)});pohon(60,'dead')}
    else{this.roket(13,13);this.kubah(58,58);this.kubah(58,13);this.hut(9,54,9,8);this.batu(60)}
    this.crates(50)}
  // bentuk tanah tiga lokasi baru
  bumi(m,x,z,s){
    const n=noise(x,z,s,15),e=Math.min(x,z,W-1-x,D-1-z)+noise(x,z,s+5,6)*3-1;let h;
    if(m==='bulan'){const k=Math.max(0,Math.min(1,(Math.min(x,z,W-1-x,D-1-z)-1)/6));h=5+n*3.4*k;
      for(let i=0;i<11;i++){const a=hash(i,3,s)*60+6,b=hash(i,7,s)*60+6,r=3.5+hash(i,11,s)*3.5,d=Math.sqrt((x-a)*(x-a)+(z-b)*(z-b));if(d<r)h-=2.3*(1-d*d/(r*r))*k;else if(d<r+1.6)h+=.8*k}
      return Math.max(4,Math.floor(h))}
    if(m==='berapi'){h=5.4+n*2.4;const dx=x-35.5,dz=z-35.5,d=Math.sqrt(dx*dx+dz*dz);if(d<21&&!this.L)h=Math.max(h,6+(21-Math.max(d,5.5))*.84)}
    else{h=5+n*3.4+noise(x,z,s+9,7)*1.3;
      if(z<27&&x>9&&x<62&&!this.L){const q=Math.max(0,Math.min(1,(z-21)/5)),c=Math.max(0,Math.min(1,Math.max(13-x,x-58)/4)),k=Math.max(q,c);h=1+(h-1)*k}} // teluk untuk kapal
    if(e<8)h=1+(h-1)*Math.max(0,e)/8;return Math.floor(h)}
  column(x,z,h){const m=this.map.id;for(let y=0;y<H;y++){let t=0;
      if(y===0)t=B.BED;else if(y<=h){const top=y===h,sand=h<=SEA+1;
        t=m==='bulan'?(y>h-3?B.MOON:B.STONE):m==='berapi'?(top&&hash(x,z,7)<.55?B.ASH:B.BASALT):m==='kuil'?(y>h-3?B.SAND:B.SANDST):sand&&y>h-2?B.SAND:top?(m==='salju'?B.SNOW:B.GRASS):y>h-3?B.DIRT:B.STONE}
      else if(y<=SEA)t=m==='berapi'?B.LAVA:m==='bulan'?0:B.WATER;this.b[at(x,y,z)]=t}}
  flat(x0,z0,w,d,pad=1){let s=0,n=0;for(let z=z0;z<z0+d;z++)for(let x=x0;x<x0+w;x++){s+=this.g[x+z*W];n++}const h=this.L||Math.max(SEA+2,Math.floor(s/n+.5));
    for(let z=z0-pad;z<z0+d+pad;z++)for(let x=x0-pad;x<x0+w+pad;x++){if(x<1||z<1||x>=W-1||z>=D-1)continue;this.g[x+z*W]=h;this.column(x,z,h)}
    // tepi dibuat landai supaya selalu bisa dinaiki
    for(let r=1;r<7;r++)for(let z=z0-pad-r;z<z0+d+pad+r;z++)for(let x=x0-pad-r;x<x0+w+pad+r;x++){if(x<1||z<1||x>=W-1||z>=D-1)continue;const q=Math.max(x0-pad-x,x-(x0+w+pad-1),z0-pad-z,z-(z0+d+pad-1));if(q!==r)continue;const o=this.g[x+z*W],n2=Math.min(h+r,Math.max(h-r,o));if(n2!==o&&!this.keep?.has(x+z*W)){this.g[x+z*W]=n2;this.column(x,z,n2)}}
    this.keep=this.keep||new Set();for(let z=z0-pad;z<z0+d+pad;z++)for(let x=x0-pad;x<x0+w+pad;x++)this.keep.add(x+z*W);return h}
  box(x,y,z,w,h,d,t){for(let k=y;k<y+h;k++)for(let j=z;j<z+d;j++)for(let i=x;i<x+w;i++)this.put(i,k,j,t)}
  walls(x,y,z,w,h,d,t){for(let k=y;k<y+h;k++)for(let j=z;j<z+d;j++)for(let i=x;i<x+w;i++)if(i===x||j===z||i===x+w-1||j===z+d-1)this.put(i,k,j,t)}
  free(x0,z0,w,d){for(let z=z0;z<z0+d;z++)for(let x=x0;x<x0+w;x++)if(x<3||z<3||x>W-4||z>D-4||this.keep?.has(x+z*W)||this.g[x+z*W]<=SEA)return false;return true}
  house(x,z,w,d,wall,roof){
    const y=this.flat(x,z,w,d)+1;this.box(x,y-1,z,w,1,d,B.PLANK);this.walls(x,y,z,w,4,d,wall);
    for(const[a,b]of[[0,0],[w-1,0],[0,d-1],[w-1,d-1]])this.box(x+a,y,z+b,1,4,1,B.LOG);
    const mx=x+(w>>1),mz=z+(d>>1);
    for(const q of[z,z+d-1]){this.box(mx-1,y,q,2,3,1,0);for(const p of[x+1,x+w-2])this.box(p,y+1,q,1,2,1,B.GLASS)}
    for(const q of[x,x+w-1]){this.box(q,y+1,mz-1,1,2,3,B.GLASS)}
    for(let i=0;i<=(w>>1)+1;i++){const a=x-1+i,b=x+w-i;if(a>b)break;this.box(a,y+3+i,z-1,1,1,d+2,roof);this.box(b,y+3+i,z-1,1,1,d+2,roof);if(i>1){for(let q=a+1;q<b;q++){this.put(q,y+3+i-1,z,wall);this.put(q,y+3+i-1,z+d-1,wall)}}}
    this.put(x+1,y+3,z+1,B.LAMP);this.put(x+w-2,y+3,z+d-2,B.LAMP);this.box(x+w-2,y,z+1,1,1,1,B.CRATE)}
  // menara dengan tangga melingkar, bisa dinaiki pemain dan bot
  tower(x,z,mat,h=9){
    const y=this.flat(x,z,5,5,2);this.box(x+1,y+1,z+1,3,h,3,mat);const ring=[];
    for(let i=0;i<4;i++)ring.push([x+i,z]);for(let i=0;i<4;i++)ring.push([x+4,z+i]);for(let i=0;i<4;i++)ring.push([x+4-i,z+4]);for(let i=0;i<4;i++)ring.push([x,z+4-i]);
    ring.forEach(([a,b],i)=>{if(i<h)this.box(a,y+1,b,1,i+1,1,i%3?mat:B.PLANK);if(i>=h||i<h-4)this.put(a,y+h,b,B.PLANK)});
    this.box(x+1,y+h,z+1,3,1,3,B.PLANK);this.put(x+2,y+h+1,z+2,B.CRATE);this.put(x+2,y+h+2,z+2,B.LAMP)}
  ruin(x,z,mat){const y=this.flat(x,z,6,4),R=this.R;for(let i=0;i<6;i++){this.box(x+i,y+1,z,1,1+Math.floor(R()*3),1,mat);if(i%5===0)this.box(x+i,y+1,z+1,1,1+Math.floor(R()*3),2,mat)}this.put(x+2,y+1,z+2,B.CRATE)}
  tree(x,z,kind){
    if(!this.free(x-1,z-1,3,3))return;const g=this.g[x+z*W],R=this.R;
    if(kind==='palm'){const h=5+Math.floor(R()*2);this.box(x,g+1,z,1,h,1,B.LOG);const t=g+h;this.put(x,t+1,z,B.LEAF);for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){this.put(x+a,t+1,z+b,B.LEAF);this.put(x+a*2,t+1,z+b*2,B.LEAF);this.put(x+a*3,t,z+b*3,B.LEAF)}return}
    if(kind==='pine'){const h=6+Math.floor(R()*3);for(let y=2;y<=h+1;y++){const r=y>h?0:y%2?1:Math.max(1,3-Math.floor(y/3));for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++)if(Math.abs(i)+Math.abs(j)<=r+(r>1?1:0))this.put(x+i,g+y,z+j,B.PINE)}this.box(x,g+1,z,1,h-1,1,B.LOG);this.put(x,g+h+2,z,B.SNOW);return}
    if(kind==='dead'){const h=4+Math.floor(R()*3);this.box(x,g+1,z,1,h,1,B.LOG);for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]])if(R()<.6){const y=g+h-Math.floor(R()*2);this.put(x+a,y,z+b,B.LOG);if(R()<.5)this.put(x+a*2,y+1,z+b*2,B.LOG)}return}
    const h=4+Math.floor(R()*2);for(let y=h-1;y<=h+2;y++){const r=y<h+1?2:1;for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++)if(!(Math.abs(i)===r&&Math.abs(j)===r&&(y>h||R()<.5)))this.put(x+i,g+y,z+j,B.LEAF)}this.box(x,g+1,z,1,h,1,B.LOG)}
  scatter(n,f){for(let i=0;i<n;i++)f(5+Math.floor(this.R()*(W-10)),5+Math.floor(this.R()*(D-10)))}
  crates(n){this.scatter(n,(x,z)=>{if(!this.free(x,z,3,2))return;const y=this.g[x+z*W]+1;this.put(x,y,z,B.CRATE);if(this.R()<.6)this.put(x,y+1,z,B.CRATE);if(this.R()<.6&&this.g[x+1+z*W]===y-1)this.put(x+1,y,z,B.CRATE)})}
  desa(){
    this.tower(33,33,B.COBBLE,11);const R=this.R,hs=[[12,12,9,8,B.PLANK,B.ROOF],[49,13,9,9,B.PLASTER,B.BRICK],[13,48,9,9,B.PLASTER,B.ROOF],[50,49,9,8,B.PLANK,B.BRICK],[31,12,8,7,B.BRICK,B.ROOF],[32,53,8,7,B.COBBLE,B.ROOF],[11,31,7,8,B.PLASTER,B.BRICK],[54,31,7,8,B.PLANK,B.ROOF]];
    for(const[x,z,w,d,a,b]of hs)this.house(x+Math.floor(R()*3)-1,z+Math.floor(R()*3)-1,w,d,a,b);
    this.ruin(24,25,B.MOSS);this.ruin(43,43,B.MOSS);this.ruin(24,43,B.COBBLE);this.ruin(43,25,B.COBBLE);
    this.scatter(70,(x,z)=>this.tree(x,z));this.crates(26)}
  kuil(){
    const x0=23,z0=23,n=26,y=this.flat(x0,z0,n,n)+1;
    for(let i=0;i<11;i++)this.box(x0+i,y+i,z0+i,n-2*i,1,n-2*i,i%4===3?B.PLASTER:B.SANDST);
    this.box(x0+7,y,z0+7,12,6,12,0);for(const[a,b]of[[8,8],[17,8],[8,17],[17,17]])this.box(x0+a,y,z0+b,1,6,1,B.LOG);
    this.box(x0+12,y,z0,2,3,n,0);this.box(x0,y,z0+12,n,3,2,0);this.box(x0+11,y,z0+11,4,1,4,B.GOLD);this.box(x0+12,y+1,z0+12,2,1,2,B.LAMP);
    for(const[a,b]of[[7,7],[18,7],[7,18],[18,18]])this.put(x0+a,y+4,z0+b,B.LAMP);
    this.box(x0+11,y+11,z0+11,1,2,1,B.PLASTER);this.box(x0+14,y+11,z0+14,1,2,1,B.PLASTER);this.put(x0+12,y+11,z0+13,B.CRATE);
    this.tower(10,10,B.SANDST);this.tower(57,57,B.SANDST);this.house(54,10,8,8,B.PLASTER,B.SANDST);this.house(10,54,8,8,B.PLASTER,B.SANDST);
    for(const[x,z]of[[31,9],[31,60],[9,33],[57,33],[18,20],[49,51],[48,19],[18,50]])this.ruin(x,z,this.R()<.5?B.SANDST:B.BRICK);
    this.scatter(26,(x,z)=>this.tree(x,z,'palm'));this.scatter(40,(x,z)=>{if(this.free(x,z,1,1))this.box(x,this.g[x+z*W]+1,z,1,2+Math.floor(this.R()*2),1,B.CACTUS)});this.crates(26)}
  salju(){
    const fort=(z,t,s)=>{const x=22,w=28,d=13,y=this.flat(x,z,w,d,2)+1;this.box(x,y-1,z,w,1,d,B.COBBLE);
      this.walls(x,y,z,w,5,d,B.STONE);this.walls(x+1,y+3,z+1,w-2,1,d-2,B.PLANK);
      for(let i=0;i<w;i+=2){this.put(x+i,y+5,z,B.STONE);this.put(x+i,y+5,z+d-1,B.STONE)}for(let i=0;i<d;i+=2){this.put(x,y+5,z+i,B.STONE);this.put(x+w-1,y+5,z+i,B.STONE)}
      for(const q of[z,z+d-1])for(const p of[x+6,x+13,x+20]){this.box(p,y,q,2,3,1,0)}
      this.box(x+13,y+3,z+(s>0?d-1:0),2,2,1,t);this.box(x+13,y,z+(s>0?d-1:0),2,3,1,0);
      for(const p of[x+3,x+w-7])for(let i=0;i<4;i++)this.box(p+i,y,z+(d>>1),1,i+1,1,B.PLANK);
      for(const p of[x+6,x+w-9])this.box(p,y+3,z+1,2,1,d-2,B.PLANK);
      this.box(x+11,y,z+5,6,3,3,t);this.put(x+13,y+3,z+6,B.LAMP);this.put(x+14,y+3,z+6,B.LAMP);
      for(const p of[x+1,x+w-2])for(const q of[z+1,z+d-2]){this.put(p,y+2,q,B.LAMP)}};
    fort(8,B.RED,1);fort(51,B.BLUE,-1);this.tower(33,33,B.BRICK,9);this.tower(9,33,B.COBBLE,8);this.tower(57,33,B.COBBLE,8);
    for(const[x,z]of[[20,29],[46,29],[20,41],[46,41],[33,27],[33,43]])this.ruin(x,z,B.ICE);
    this.scatter(75,(x,z)=>this.tree(x,z,'pine'));this.crates(26)}

  // balok pelontar di tanah, melempar pemain ke atas
  pads(L){for(const[x,z]of L){const y=this.flat(x,z,2,2,0);this.box(x,y,z,2,1,2,B.PAD)}}
  suar(lx,lz){this.tower(lx,lz,B.PLASTER,15);const ly=this.g[lx+lz*W];for(let y=ly+1;y<ly+15;y++)if((y-ly-1)%6<3)for(let a=1;a<4;a++)for(let b=1;b<4;b++)this.put(lx+a,y,lz+b,B.RED);
    for(const[a,b]of[[0,0],[4,0],[0,4],[4,4]])this.box(lx+a,ly+16,lz+b,1,3,1,B.LOG);this.box(lx,ly+19,lz,5,1,5,B.RED);this.box(lx+1,ly+20,lz+1,3,1,3,B.RED);this.box(lx+2,ly+16,lz+2,1,3,1,B.LAMP);}
  selat(){for(let z=0;z<D;z++)for(let x=0;x<W;x++){const e=Math.min(x,z,W-1-x,D-1-z);if(e>6)continue;const o=this.g[x+z*W],n=e<5?1:Math.min(o,e-2);if(o>n){this.g[x+z*W]=n;this.column(x,z,n)}}}
  bajak(){
    const R=this.R,DK=SEA+4,x0=18,x1=54,cz=13; // kapal: haluan di kanan, lebar mengecil di ujung
    for(let x=x0;x<=x1;x++){const t=x>44?(x-44)/10:x<22?(22-x)*.16:0,hw=Math.floor(5.3*(1-t*t)+.3),lift=x>49?2:0;
      for(let z=cz-hw;z<=cz+hw;z++){const side=z===cz-hw||z===cz+hw||x===x0||x===x1;
        for(let y=SEA-1;y<=DK+lift;y++)this.put(x,y,z,side||y===DK||y===SEA-1?(y===DK-1&&side?B.RED:y<SEA+1?B.LOG:B.PLANK):y>SEA-1?0:B.PLANK);
        if(side)this.put(x,DK+lift+1,z,B.LOG);if(lift&&!side)this.put(x,DK+lift,z,B.PLANK)}}
    for(let i=0;i<4;i++)this.put(x1+1+i,DK+3+(i>>1),cz,B.LOG);this.put(x1+1,DK+2,cz,B.GOLD); // tiang haluan
    this.box(49,DK+1,cz-1,1,1,3,B.PLANK);
    // kabin belakang dan anjungan
    this.walls(19,DK+1,cz-4,7,3,9,B.PLANK);this.box(18,DK+4,cz-5,9,1,11,B.PLANK);this.box(25,DK+1,cz-1,1,2,3,0);for(const z of[cz-3,cz+3])this.put(25,DK+2,z,B.GLASS);for(const z of[cz-2,cz,cz+2])this.put(19,DK+2,z,B.GLASS);
    for(const[a,b]of[[18,cz-5],[18,cz+5],[26,cz-5],[26,cz+5]]){this.put(a,DK+5,b,B.LOG);this.put(a,DK+6,b,B.LAMP)}this.put(20,DK+3,cz-3,B.LAMP);this.box(20,DK+1,cz+2,2,1,2,B.CRATE);
    for(let i=0;i<4;i++)this.box(30-i,DK+1,cz+2,1,i+1,2,B.PLANK); // tangga ke anjungan
    // palka: lubang dan tangga ke ruang bawah
    this.box(36,DK,cz-1,4,1,3,0);for(let i=0;i<4;i++)this.box(39-i,SEA,cz-1,1,4-i,3,B.PLANK);this.box(28,SEA,cz-2,3,1,4,B.GOLD);this.box(29,SEA+1,cz-1,1,1,2,B.GOLD);for(const x of[27,33,43]){this.put(x,DK-1,cz-3,B.LAMP);this.put(x,DK-1,cz+3,B.LAMP)}this.box(42,SEA,cz-2,2,2,2,B.CRATE);
    // tiang layar
    const mast=(x,h,w)=>{this.box(x,SEA,cz,1,h+DK-SEA,1,B.LOG);for(const[a,b]of[[4,5],[10,4]]){if(a+b>h-1)continue;this.box(x,DK+a+b,cz-w,1,1,2*w+1,B.LOG);for(let y=0;y<b;y++)for(let z=-w;z<=w;z++)if(z)this.put(x+1,DK+a+y,cz+z,(z+w>>1)%2?B.RED:B.PLASTER)}this.box(x-1,DK+h-3,cz-1,3,1,3,B.PLANK);this.box(x-3,DK+5,cz-1,4,1,3,B.PLANK);this.put(x-3,DK+6,cz+1,B.LAMP);this.box(x,DK+h-3,cz,1,4,1,B.LOG)};
    mast(33,20,5);mast(45,17,4);const F=['11111','10101','11111','01110'];F.forEach((l,y)=>{for(let i=0;i<7;i++)this.put(32-i,DK+20-y,cz,i>0&&i<6&&l[i-1]==='1'?B.PLASTER:B.BLACK)});
    this.box(31,DK,cz-3,1,1,1,B.PAD);this.box(43,DK,cz+3,1,1,1,B.PAD);
    for(const x of[29,34,41])for(const s of[-1,1]){const hw=5;this.put(x,DK+1,cz+s*hw,B.BLACK);this.put(x,DK+1,cz+s*(hw-1),B.BLACK);this.put(x,DK+1,cz+s*(hw+1),B.BLACK)}
    // dermaga dan dua jembatan papan
    for(const x of[24,42]){const g=this.flat(x-2,29,7,4,0);for(let z=cz+5;z<=29;z++){const q=Math.max(0,Math.min(1,(z-cz-7)/9)),y=Math.floor(DK+(g-DK)*q+.5);this.box(x,y,z,3,1,1,B.PLANK);this.box(x,y+1,z,3,3,1,0);if(z%3===0&&z>cz+6){this.box(x-1,1,z,1,y+1,1,B.LOG);this.box(x+3,1,z,1,y+1,1,B.LOG)}}this.put(x-1,g+2,28,B.LAMP);this.put(x+3,g+2,28,B.LAMP)}
    // gua harta di dalam bukit
    const gx=18,gz=51,gy=this.flat(gx-10,gz-10,21,21,0);for(let z=-10;z<=10;z++)for(let x=-10;x<=10;x++){const d=x*x+z*z,h=Math.floor(10.5*(1-d/112)+noise(gx+x,gz+z,this.seed+3,4)*1.5);if(d<108&&h>0)for(let y=1;y<=h;y++)if(!(d<40&&y<=5-(d>22?1:0)))this.put(gx+x,gy+y,gz+z,y===h?B.GRASS:y>h-2?B.DIRT:B.STONE)}
    this.box(gx-11,gy+1,gz-1,23,3,3,0);this.box(gx-1,gy+1,gz-11,3,3,23,0);this.box(gx-3,gy+1,gz-5,3,1,3,B.GOLD);this.box(gx-3,gy+2,gz-4,2,1,1,B.GOLD);this.box(gx+3,gy+1,gz+3,2,2,1,B.CRATE);this.box(gx+3,gy+1,gz-4,1,1,2,B.CRATE);
    for(const[a,b]of[[5,2],[-5,2],[2,5],[2,-5],[9,2],[-9,2],[2,9],[2,-9]])this.put(gx+a,gy+3,gz+b,B.LAMP);
    // mercusuar merah putih
    this.suar(56,53);
    this.house(37,46,8,7,B.PLANK,B.SANDST);this.house(52,36,8,7,B.LOG,B.SANDST);this.house(12,31,7,7,B.PLANK,B.RED);this.ruin(33,38,B.COBBLE);this.ruin(46,60,B.MOSS);this.ruin(28,60,B.COBBLE);
    this.pads([[32,46],[48,45],[31,55]]);
    // selat di sekeliling pulau supaya perahu bisa berkeliling
    this.selat();
    this.scatter(60,(x,z)=>this.tree(x,z,'palm'));this.crates(24)}
  berapi(){
    const R=this.R,lv=17;for(let z=28;z<44;z++)for(let x=28;x<44;x++){const a=x-35.5,b=z-35.5,d=a*a+b*b;if(d<30){const h=this.g[x+z*W];for(let y=8;y<=h;y++)this.put(x,y,z,y<=lv-4?B.MAGMA:y<=lv?B.LAVA:0);this.g[x+z*W]=lv-4}}
    this.keep=new Set();for(let z=14;z<58;z++)for(let x=14;x<58;x++){const a=x-35.5,b=z-35.5;if(a*a+b*b<430)this.keep.add(x+z*W)}
    // retakan magma di lereng
    for(let i=0;i<5;i++){let x=35+[9,-9,6,-6,0][i],z=35+[3,-4,-8,8,9][i];for(let k=0;k<16;k++){if(x<4||z<4||x>67||z>67)break;this.put(x,this.g[x+z*W],z,B.MAGMA);if(Math.abs(x-35)>Math.abs(z-35)===R()<.7)x+=x>35?1:-1;else z+=z>35?1:-1}}
    this.tower(10,12,B.BASALT,11);this.tower(56,55,B.BASALT,11);this.house(51,9,9,8,B.STONE,B.BRICK);this.house(10,54,9,8,B.STONE,B.BRICK);this.house(33,59,7,6,B.COBBLE,B.BLACK);this.house(32,6,8,6,B.COBBLE,B.BLACK);
    // dua sungai lava dengan jembatan
    for(const s of[0,1])for(let k=0;k<19;k++){const x=s?56+k:15-k;if(x<1||x>W-2)continue;const c=35+Math.floor(noise(x,9,this.seed+s,5)*5-2);for(let z=c-1;z<=c+1;z++){const h=this.g[x+z*W];if(h<=SEA)continue;const br=k%6>3&&k<15;this.put(x,h,z,br?B.PLANK:B.LAVA);this.put(x,h-1,z,B.MAGMA);this.keep.add(x+z*W)}}
    // tiang basal
    this.scatter(34,(x,z)=>{if(!this.free(x-1,z-1,4,4))return;for(const[a,b]of[[0,0],[1,0],[0,1],[1,1],[2,0]])if(R()<.85){const y=this.g[x+a+(z+b)*W];this.box(x+a,y+1,z+b,1,1+Math.floor(R()*6),1,B.BASALT)}});
    // gerbang batu dengan api
    for(const[x,z]of[[22,8],[46,60],[60,22],[8,46]]){const y=this.flat(x,z,7,3,1)+1;this.box(x,y,z+1,1,5,1,B.BASALT);this.box(x+6,y,z+1,1,5,1,B.BASALT);this.box(x,y+5,z+1,7,1,1,B.BASALT);this.put(x,y+6,z+1,B.LAMP);this.put(x+6,y+6,z+1,B.LAMP);this.put(x+3,y+4,z+1,B.LAMP)}
    this.pads([[20,20],[50,20],[20,50],[50,50],[35,16],[35,54]]);
    for(const[x,z]of[[20,11],[49,49+12],[61,42],[8,27]])this.ruin(x,z,B.BASALT);
    this.scatter(40,(x,z)=>this.tree(x,z,'dead'));this.crates(26)
    // jalur kereta: ruang kosong di atas rel dan tiang penyangga
    for(const[px,py,pz]of REL)for(let y=Math.floor(py-.2);y<=py+3;y++)for(let z=Math.floor(pz-1);z<=pz+1;z++)for(let x=Math.floor(px-1);x<=px+1;x++)if(!liq(this.b[at(x,y,z)]))this.put(x,y,z,0);
    for(let i=0;i<REL.length;i+=7){const[px,py,pz]=REL[i],x=Math.floor(px),z=Math.floor(pz);let y=Math.floor(py-.2)-1;if(y+1>py-.3)y--;for(;y>0&&!this.b[at(x,y,z)];y--)this.put(x,y,z,B.LOG)}}
  roket(rx,rz){
    const p=rx-7,q=rz-7,y=this.flat(p,q,15,15)+1;this.box(p,y-1,q,15,1,15,B.METAL);for(let i=0;i<15;i++)for(const[a,b]of[[p+i,q],[p+i,q+14],[p,q+i],[p+14,q+i]])this.put(a,y-1,b,i%2?B.BLACK:B.GOLD);
    // roket: badan bulat berongga, dua lantai, pintu di dua sisi
    for(let k=0;k<20;k++)for(let b=-4;b<=4;b++)for(let a=-4;a<=4;a++){const d=a*a+b*b,r=k<14?3.5:3.5-(k-13)*.5,q=r*r,i=(r-1.2)*(r-1.2);if(d>q)continue;this.put(rx+a,y+k,rz+b,k>=14?B.RED:d>i?(k===6||k===12?B.RED:B.PLASTER):k===7&&d>1?B.METAL:0)}
    this.box(rx,y+20,rz,1,3,1,B.LOG);this.put(rx,y+23,rz,B.NEON);
    this.box(rx-1,y,rz-4,3,3,9,0);this.box(rx,y-1,rz,1,1,1,B.PAD);this.box(rx-1,y+8,rz-4,3,3,2,0);for(const[a,b]of[[3,0],[-3,0]])for(const k of[3,9])this.put(rx+a,y+k,rz+b,B.NEON);this.put(rx-2,y+4,rz-1,B.LAMP);this.put(rx+2,y+4,rz+1,B.LAMP);this.put(rx+2,y+8,rz+1,B.CRATE);this.put(rx-2,y+8,rz+1,B.GOLD);
    for(const[a,b]of[[1,1],[1,-1],[-1,1],[-1,-1]])for(let k=0;k<6;k++){const w=k<3?2:1;for(let i=0;i<w;i++)this.put(rx+a*(3+i),y+k,rz+b*(3+i),B.RED)}}
  // kubah kaca dengan kebun
  kubah(x,z){const g=this.flat(x-7,z-7,15,15)+1;for(let b=-7;b<=7;b++)for(let a=-7;a<=7;a++){const d=a*a+b*b;if(d<46)this.put(x+a,g-1,z+b,d>34?B.METAL:B.GRASS);for(let k=0;k<7;k++){const e=d+k*k;if(e<50&&e>=36)this.put(x+a,g+k,z+b,k===0?B.METAL:B.GLASS)}}
      this.box(x-1,g,z-7,3,3,15,0);this.box(x-7,g,z-1,15,3,3,0);this.box(x-1,g-1,z-7,3,1,15,B.METAL);this.box(x-7,g-1,z-1,15,1,3,B.METAL);
      for(const[a,b]of[[3,3],[-3,-3]]){this.box(x+a,g,z+b,1,2,1,B.LOG);this.box(x+a-1,g+2,z+b-1,3,1,3,B.LEAF);this.put(x+a,g+3,z+b,B.LEAF)}this.put(x+3,g,z-3,B.CRATE);this.put(x-3,g,z+3,B.LAMP);this.put(x,g+6,z,B.NEON)}
  hut(x,z,w,d){const g=this.flat(x,z,w,d)+1;this.box(x,g-1,z,w,1,d,B.METAL);this.walls(x,g,z,w,4,d,B.METAL);this.box(x,g+4,z,w,1,d,B.METAL);this.walls(x,g+2,z,w,1,d,B.NEON);for(const q of[z,z+d-1])this.box(x+(w>>1)-1,g,q,3,3,1,0);for(const q of[x,x+w-1])this.box(q,g,z+(d>>1)-1,1,3,3,0);this.put(x+1,g+3,z+1,B.LAMP);this.put(x+w-2,g+3,z+d-2,B.LAMP);this.box(x+1,g,z+d-2,1,1,1,B.CRATE);this.box(x+2,g+5,z+2,w-4,1,d-4,B.PANEL)}
  batu(n){const R=this.R;this.scatter(n,(x,z)=>{if(this.free(x,z,2,2)){const g=this.g[x+z*W]+1;this.put(x,g,z,B.STONE);if(R()<.6)this.put(x+1,this.g[x+1+z*W]+1,z,B.STONE);if(R()<.5)this.put(x,g+1,z,B.STONE)}});}
  bulan(){
    this.roket(36,36);for(const[x,z]of[[15,15],[56,56],[56,16]])this.kubah(x,z);
    // markas astronot dan panel surya
    this.hut(10,50,9,8);this.hut(20,57,8,8);this.hut(32,9,9,8);
    for(const[x,z]of[[24,12],[46,8],[62,35],[7,34],[46,62],[24,49]]){const g=this.flat(x,z,5,3,0)+1;this.box(x+2,g,z+1,1,2,1,B.METAL);this.box(x,g+2,z,5,1,3,B.PANEL)}
    // mobil bulan
    for(const[x,z]of[[22,30],[49,46]]){const g=this.flat(x,z,5,4,0)+1;for(const[a,b]of[[0,0],[4,0],[0,3],[4,3]])this.put(x+a,g,z+b,B.BLACK);this.box(x,g+1,z,5,1,4,B.METAL);this.box(x+3,g+2,z+1,1,1,2,B.GLASS);this.put(x,g+2,z+1,B.NEON)}
    // panggung melayang, dicapai lewat balok pelontar
    for(const[x,z,h]of[[24,22,8],[46,26,10],[47,38+13,8],[22,40,10]]){const g=this.flat(x,z,2,2,0);this.box(x,g,z,2,1,2,B.PAD);const a=x+3,t=g+h;this.box(a,t,z-1,5,1,5,B.METAL);this.box(a+1,t,z,3,1,3,B.PANEL);this.put(a+4,t+1,z+3,B.LAMP);this.put(a+4,t+1,z-1,B.CRATE);this.put(a+2,t+1,z+1,B.GOLD)}
    this.batu(26);this.crates(24)}

  /* ---------- cahaya lampu ---------- */
  // menyebar dari balok bercahaya ke ruang kosong di sekitarnya, dipakai saat malam (hanya untuk gambar)
  relight(){const L=this.lt||(this.lt=new Uint8Array(N)),q=this.lq||(this.lq=new Int32Array(N)),wb=this.b,A=W*D;L.fill(0);let a=0,b=0;this.ld=false;
    const go=(i,v)=>{const x=i%W,z=(i/W|0)%D,y=i/A|0;if(x>0)put(i-1,v);if(x<W-1)put(i+1,v);if(z>0)put(i-W,v);if(z<D-1)put(i+W,v);if(y>0)put(i-A,v);if(y<H-1)put(i+A,v)},put=(i,v)=>{if(!L[i]&&see[wb[i]]){L[i]=v;q[b++]=i}};
    for(let i=0;i<N;i++)if(GLOW[wb[i]])go(i,LMAX);while(a<b){const i=q[a++];if(L[i]>1)go(i,L[i]-1)}}
  lit(x,y,z){return x<0||z<0||y<0||x>=W||z>=D||y>=H?0:this.lt[at(x,y,z)]}

  /* ---------- mesh ---------- */
  mesh(ci){
    if(!this.lt||this.ld)this.relight();const cx=ci%(W/CH)*CH,cz=(ci/(W/CH)|0)*CH,P=[],NN=[],U=[],C=[],T=[],I0=[],I1=[],wp=[],wi=[];const g=(x,y,z)=>this.get(x,y,z);
    for(let y=0;y<H;y++)for(let z=cz;z<cz+CH;z++)for(let x=cx;x<cx+CH;x++){
      const t=this.b[at(x,y,z)];if(!t)continue;
      if(t===B.WATER){if(g(x,y+1,z)===0){const o=wp.length/3,h=y+.86;wp.push(x,h,z,x,h,z+1,x+1,h,z+1,x+1,h,z);wi.push(o,o+1,o+2,o,o+2,o+3)}continue}
      for(let f=0;f<6;f++){const F=FACES[f],n=F.n,o=g(x+n[0],y+n[1],z+n[2]);if(!see[o]||(o===t&&t!==B.LEAF&&t!==B.PINE)||(y===0&&f===3))continue;
        const tile=BLOCKS[t][f===2?0:f===3?2:1],u0=(tile%8)/8,v0=1-((tile>>3)+1)/8,b=P.length/3,ao=[],I=t===B.LEAF||t===B.PINE||t===B.GLASS||t===B.CACTUS?I1:I0;
        for(let k=0;k<4;k++){const c=F.c[k],s1=op(g(x+n[0]+F.a[k][0],y+n[1]+F.a[k][1],z+n[2]+F.a[k][2])),s2=op(g(x+n[0]+F.b[k][0],y+n[1]+F.b[k][1],z+n[2]+F.b[k][2])),s3=op(g(x+n[0]+F.a[k][0]+F.b[k][0],y+n[1]+F.a[k][1]+F.b[k][1],z+n[2]+F.a[k][2]+F.b[k][2]));
          const a=s1&&s2?0:3-s1-s2-s3;ao.push(a);P.push(x+c[0],y+c[1],z+c[2]);NN.push(...n);U.push(u0+(F.uv[k][0]*.94+.03)/8,v0+(F.uv[k][1]*.94+.03)/8);
          let l=[.5,.68,.85,1][a];if(GLOW[t])l=GLOW[t];const sh=GLOW[t]?1:F.s*(.95+hash(x*7+y,z,3)*.08);C.push(l*sh,l*sh,l*sh);
          if(GLOW[t])T.push(255);else{const X=x+n[0],Y=y+n[1],Z=z+n[2],p=F.a[k],r=F.b[k],v=(this.lit(X,Y,Z)*2+this.lit(X+p[0],Y+p[1],Z+p[2])+this.lit(X+r[0],Y+r[1],Z+r[2]))/4/LMAX;T.push(v*v*215*l)}}
        if(ao[0]+ao[2]<ao[1]+ao[3])I.push(b+1,b+2,b+3,b+1,b+3,b);else I.push(b,b+1,b+2,b,b+2,b+3)}}
    const geo=new BufferGeometry();geo.setAttribute('position',new BufferAttribute(new Float32Array(P),3));geo.setAttribute('normal',new BufferAttribute(new Int8Array(NN),3));geo.setAttribute('uv',new BufferAttribute(new Float32Array(U),2));geo.setAttribute('color',new BufferAttribute(new Float32Array(C),3));geo.setAttribute('lt',new BufferAttribute(new Uint8Array(T),1,true));geo.setIndex(I0.concat(I1));geo.addGroup(0,I0.length,0);if(I1.length)geo.addGroup(I0.length,I1.length,1);
    let wat=null;if(wp.length){wat=new BufferGeometry();wat.setAttribute('position',new BufferAttribute(new Float32Array(wp),3));wat.setIndex(wi)}
    return{geo,wat}}

  /* ---------- tabrakan dan sinar ---------- */
  hits(x,y,z,hw,h){const x1=Math.floor(x+hw),y1=Math.floor(y+h),z1=Math.floor(z+hw);for(let j=Math.floor(y);j<=y1;j++)for(let k=Math.floor(z-hw);k<=z1;k++)for(let i=Math.floor(x-hw);i<=x1;i++)if(this.solid(i,j,k))return true;return false}
  // gerakkan badan e {x,y,z,vx,vy,vz,hw,h}; hasil: menabrak samping?
  move(e,dt){
    const E=1e-3;let side=false;e.water=this.get(Math.floor(e.x),Math.floor(e.y+.35),Math.floor(e.z));e.hot=e.water===B.LAVA;e.water=liq(e.water);
    for(const a of['x','z']){const d=Math.max(-.45,Math.min(.45,e['v'+a]*dt));if(!d)continue;const o=e[a];e[a]=o+d;if(this.hits(e.x,e.y,e.z,e.hw,e.h)){side=true;const c=d>0?Math.floor(o+d+e.hw)-e.hw-E:Math.floor(o+d-e.hw)+1+e.hw+E;e[a]=c;if(Math.abs(c-o)>.5||this.hits(e.x,e.y,e.z,e.hw,e.h))e[a]=o}}
    const d=Math.max(-.9,Math.min(.9,e.vy*dt)),o=e.y;e.y=o+d;e.ground=false;
    if(this.hits(e.x,e.y,e.z,e.hw,e.h)){if(d<=0){e.y=Math.floor(o+d)+1+E;e.ground=true}else e.y=Math.max(o,Math.floor(o+d+e.h)-e.h-E);if(this.hits(e.x,e.y,e.z,e.hw,e.h))e.y=o;e.vy=0}
    // terjepit di dalam blok: dorong ke atas
    if(this.hits(e.x,e.y,e.z,e.hw*.6,e.h*.6))e.y+=.25;
    return side}
  ray(ox,oy,oz,dx,dy,dz,max){
    let x=Math.floor(ox),y=Math.floor(oy),z=Math.floor(oz);const sx=dx>0?1:-1,sy=dy>0?1:-1,sz=dz>0?1:-1,ax=Math.abs(1/dx),ay=Math.abs(1/dy),az=Math.abs(1/dz);
    let tx=(dx>0?x+1-ox:ox-x)*ax,ty=(dy>0?y+1-oy:oy-y)*ay,tz=(dz>0?z+1-oz:oz-z)*az,t=0,n=[0,0,0];if(!isFinite(tx))tx=1e9;if(!isFinite(ty))ty=1e9;if(!isFinite(tz))tz=1e9;
    for(let i=0;i<260;i++){if(x>=0&&z>=0&&x<W&&z<D&&y<H){const b=y<0?B.BED:this.b[at(x,y,z)];if(b&&!liq(b))return{x,y,z,t,n,b}}else if(y<0)return null;
      if(tx<ty&&tx<tz){t=tx;tx+=ax;x+=sx;n=[-sx,0,0]}else if(ty<tz){t=ty;ty+=ay;y+=sy;n=[0,-sy,0]}else{t=tz;tz+=az;z+=sz;n=[0,0,-sz]}if(t>max)return null}return null}
  sight(a,b){const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,l=Math.hypot(dx,dy,dz)||1;return !this.ray(a.x,a.y,a.z,dx/l,dy/l,dz/l,l-.2)}
  top(x,z){let y=H-1;while(y>0&&!this.solid(x,y,z))y--;return y}
  // tempat muncul di tanah terbuka; near(x,z) memberi nilai, dipilih yang tertinggi
  spot(score,tries=40){let best=null,bs=-1e9;for(let i=0;i<tries;i++){const x=6+Math.floor(Math.random()*(W-12)),z=6+Math.floor(Math.random()*(D-12)),y=this.top(x,z);if(y>this.g[x+z*W]+1||y<=SEA||this.b[at(x,y+1,z)])continue;const s=score?score(x,z,y):Math.random();if(s>bs){bs=s;best={x:x+.5,y:y+1.01,z:z+.5}}}return best||{x:W/2,y:this.top(W/2,D/2)+1.01,z:D/2}}
  // jarak langkah dari semua tempat ke sasaran (BFS mundur)
  field(tx,ty,tz){
    const f=new Uint16Array(N).fill(65535),q=new Int32Array(N);let x=Math.floor(tx),z=Math.floor(tz),y=Math.min(H-2,Math.floor(ty+.1)),a=0,b=0;if(x<0||z<0||x>=W||z>=D)return f;while(y>1&&!this.solid(x,y-1,z))y--;
    const wb=this.b,sol=i=>{const t=wb[i];return t!==0&&!liq(t)},L=W*D;q[b++]=at(x,y,z);f[q[0]]=0;
    while(a<b){const c=q[a++],d=f[c]+1,cx=c%W,cz=(c/W|0)%D,cy=c/L|0;
      for(let k=0;k<4;k++){const nx=cx+(k===0)-(k===1),nz=cz+(k===2)-(k===3);if(nx<1||nz<1||nx>=W-1||nz>=D-1)continue;const col=nx+W*nz;
        for(let py=Math.max(1,cy-1);py<=cy+5&&py<H-2;py++){const p=col+L*py;
          if(py>cy&&sol(c%L+L*(py+1)))break;                       // jalur jatuh tertutup
          if(f[p]!==65535||sol(p)||sol(p+L)||!sol(p-L))continue;
          if(py<cy&&sol(p+2*L))continue;                          // tidak ada ruang untuk lompat
          f[p]=d;q[b++]=p}}}
    return f}
}
const op=b=>see[b]?0:1;
const FACES=[
  {n:[1,0,0],s:.86,c:[[1,0,1],[1,0,0],[1,1,0],[1,1,1]]},{n:[-1,0,0],s:.86,c:[[0,0,0],[0,0,1],[0,1,1],[0,1,0]]},
  {n:[0,1,0],s:1,c:[[0,1,1],[1,1,1],[1,1,0],[0,1,0]]},{n:[0,-1,0],s:.7,c:[[0,0,0],[1,0,0],[1,0,1],[0,0,1]]},
  {n:[0,0,1],s:.94,c:[[0,0,1],[1,0,1],[1,1,1],[0,1,1]]},{n:[0,0,-1],s:.94,c:[[1,0,0],[0,0,0],[0,1,0],[1,1,0]]}];
for(const F of FACES){F.uv=[[0,0],[1,0],[1,1],[0,1]];const ax=[0,1,2].filter(i=>!F.n[i]);F.a=F.c.map(c=>{const v=[0,0,0];v[ax[0]]=c[ax[0]]?1:-1;return v});F.b=F.c.map(c=>{const v=[0,0,0];v[ax[1]]=c[ax[1]]?1:-1;return v})}
