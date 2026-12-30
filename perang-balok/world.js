// Dunia balok: data, pembuat peta, mesh, tabrakan, sinar, dan peta jalan untuk bot.
// Peta harus persis sama di semua perangkat, jadi pembuatnya hanya memakai + - * dan hash bilangan bulat (tanpa Math.sin).
import {BufferGeometry,BufferAttribute} from './lib/three.min.js';
export const W=72,D=72,H=32,SEA=3,CH=12;
const N=W*D*H;
// id blok: [nama, ubin atas, ubin samping, ubin bawah, kekuatan]
export const B={AIR:0,GRASS:1,DIRT:2,STONE:3,SAND:4,PLANK:5,LOG:6,LEAF:7,COBBLE:8,GLASS:9,SNOW:10,ICE:11,BRICK:12,SANDST:13,WATER:14,BED:15,RED:16,BLUE:17,CRATE:18,CACTUS:19,LAMP:20,GOLD:21,PLASTER:22,ROOF:23,PINE:24,MOSS:25};
export const BLOCKS=[null,[0,1,2,3],[2,2,2,3],[3,3,3,6],[4,4,4,3],[5,5,5,4],[7,6,7,5],[8,8,8,1],[9,9,9,6],[10,10,10,1],[11,12,2,3],[13,13,13,2],[14,14,14,6],[15,16,15,5],[17,17,17,99],[18,18,18,1e9],[19,19,19,4],[20,20,20,4],[21,21,21,4],[23,22,23,2],[24,24,24,2],[25,25,25,6],[26,26,26,4],[27,27,27,4],[28,28,28,1],[29,29,29,6]];
export const COLORS=[0,0x6fbf45,0x8f6239,0x8b8f96,0xe8d596,0xb98a52,0x7a5a35,0x4f9a3a,0x7e8288,0xcfeef5,0xf4f9ff,0x9fd4f2,0xb4573f,0xdcc07c,0x3f8fd8,0x44464d,0xd8433b,0x3a76d8,0xc9914a,0x4c9a46,0xffe08a,0xffcf3a,0xeee6d6,0x8a4a3c,0x2f6b4d,0x7d9466];
const see=new Uint8Array(32);for(const b of[0,B.LEAF,B.GLASS,B.WATER,B.PINE,B.CACTUS])see[b]=1;
export const at=(x,y,z)=>x+W*(z+D*y);
export const rng=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const hash=(x,z,s)=>{let h=Math.imul(x,374761393)+Math.imul(z,668265263)+Math.imul(s,1274126177)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
const noise=(x,z,s,c)=>{const X=Math.floor(x/c),Z=Math.floor(z/c),f=x/c-X,g=z/c-Z,u=f*f*(3-2*f),v=g*g*(3-2*g),a=hash(X,Z,s),b=hash(X+1,Z,s),d=hash(X,Z+1,s),e=hash(X+1,Z+1,s);return(a+(b-a)*u)*(1-v)+(d+(e-d)*u)*v};

export const MAPS=[
  {id:'desa',name:'Desa Hijau',info:'Rumah kayu, menara, dan pohon rindang',sky:[0x3f8fe0,0xbfe6ff],sun:0xfff1cf,hemi:[0xcfe8ff,0x8a7a55],fog:[45,105],sd:[.55,1,.35],water:0x3f8fd8},
  {id:'kuil',name:'Kuil Gurun',info:'Piramida berisi emas dan reruntuhan',sky:[0x4a9ad4,0xffe2ae],sun:0xffe0a0,hemi:[0xffeccc,0xb08850],fog:[45,105],sd:[-.6,.9,.4],water:0x2fa7b0},
  {id:'salju',name:'Benteng Salju',info:'Dua benteng saling berhadapan',sky:[0x35509a,0xf5b8a8],sun:0xffd2b0,hemi:[0xc4d2ff,0x8088b0],fog:[40,100],sd:[.8,.62,-.35],water:0x4a78c0}];

export class World{
  constructor(mapId,seed){this.b=new Uint8Array(N);this.g=new Int16Array(W*D);this.dirty=new Set();this.edits=new Map();this.dmg=new Map();this.map=MAPS.find(m=>m.id===mapId)||MAPS[0];this.seed=seed;this.R=rng(seed);this.gen();this.dirty.clear();this.edits.clear();for(let i=0;i<(W/CH)*(D/CH);i++)this.dirty.add(i)}
  get(x,y,z){if(y<0)return B.BED;if(y>=H)return 0;if(x<0||z<0||x>=W||z>=D)return y<=SEA?B.SAND:0;return this.b[at(x,y,z)]}
  solid(x,y,z){if(x<0||z<0||x>=W||z>=D)return true;const b=y<0?B.BED:y>=H?0:this.b[at(x,y,z)];return b!==0&&b!==B.WATER}
  put(x,y,z,t){if(x<0||y<0||z<0||x>=W||y>=H||z>=D)return;this.b[at(x,y,z)]=t}
  // perubahan saat bermain
  edit(i,t){if(!(i>=0&&i<N)||this.b[i]===B.BED||!(t>=0&&t<BLOCKS.length))return false;const x=i%W,z=(i/W|0)%D,y=i/(W*D)|0;
    if(this.b[i]===t)return false;this.b[i]=t;this.edits.set(i,t);this.dmg.delete(i);
    const c=(a,b)=>{if(a>=0&&b>=0&&a<W&&b<D)this.dirty.add((a/CH|0)+(b/CH|0)*(W/CH))};c(x,z);for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]])c(x+a,z+b);return true}

  /* ---------- pembuat peta ---------- */
  gen(){
    const s=this.seed,m=this.map.id;
    for(let z=0;z<D;z++)for(let x=0;x<W;x++){
      let h=5+noise(x,z,s,17)*(m==='desa'?5:3.2)+noise(x,z,s+9,7)*1.6;
      const e=Math.min(x,z,W-1-x,D-1-z)+noise(x,z,s+5,6)*3-1;if(e<8)h=1+(h-1)*Math.max(0,e)/8;
      h=Math.floor(h);this.g[x+z*W]=h;this.column(x,z,h)}
    if(m==='desa')this.desa();else if(m==='kuil')this.kuil();else this.salju();
  }
  column(x,z,h){const m=this.map.id;for(let y=0;y<H;y++){let t=0;
      if(y===0)t=B.BED;else if(y<=h){const top=y===h,sand=h<=SEA+1;
        t=m==='kuil'?(y>h-3?B.SAND:B.SANDST):sand&&y>h-2?B.SAND:top?(m==='salju'?B.SNOW:B.GRASS):y>h-3?B.DIRT:B.STONE}
      else if(y<=SEA)t=B.WATER;this.b[at(x,y,z)]=t}}
  flat(x0,z0,w,d,pad=1){let s=0,n=0;for(let z=z0;z<z0+d;z++)for(let x=x0;x<x0+w;x++){s+=this.g[x+z*W];n++}const h=Math.max(SEA+2,Math.floor(s/n+.5));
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

  /* ---------- mesh ---------- */
  mesh(ci){
    const cx=ci%(W/CH)*CH,cz=(ci/(W/CH)|0)*CH,P=[],NN=[],U=[],C=[],I=[],wp=[],wi=[];const g=(x,y,z)=>this.get(x,y,z);
    for(let y=0;y<H;y++)for(let z=cz;z<cz+CH;z++)for(let x=cx;x<cx+CH;x++){
      const t=this.b[at(x,y,z)];if(!t)continue;
      if(t===B.WATER){if(g(x,y+1,z)===0){const o=wp.length/3,h=y+.86;wp.push(x,h,z,x,h,z+1,x+1,h,z+1,x+1,h,z);wi.push(o,o+1,o+2,o,o+2,o+3)}continue}
      for(let f=0;f<6;f++){const F=FACES[f],n=F.n,o=g(x+n[0],y+n[1],z+n[2]);if(!see[o]||(o===t&&t!==B.LEAF&&t!==B.PINE)||(y===0&&f===3))continue;
        const tile=BLOCKS[t][f===2?0:f===3?2:1],u0=(tile%8)/8,v0=1-((tile>>3)+1)/8,b=P.length/3,ao=[];
        for(let k=0;k<4;k++){const c=F.c[k],s1=op(g(x+n[0]+F.a[k][0],y+n[1]+F.a[k][1],z+n[2]+F.a[k][2])),s2=op(g(x+n[0]+F.b[k][0],y+n[1]+F.b[k][1],z+n[2]+F.b[k][2])),s3=op(g(x+n[0]+F.a[k][0]+F.b[k][0],y+n[1]+F.a[k][1]+F.b[k][1],z+n[2]+F.a[k][2]+F.b[k][2]));
          const a=s1&&s2?0:3-s1-s2-s3;ao.push(a);P.push(x+c[0],y+c[1],z+c[2]);NN.push(...n);U.push(u0+(F.uv[k][0]*.94+.03)/8,v0+(F.uv[k][1]*.94+.03)/8);
          let l=[.5,.68,.85,1][a];if(t===B.LAMP)l=1.7;const sh=t===B.LAMP?1:F.s*(.95+hash(x*7+y,z,3)*.08);C.push(l*sh,l*sh,l*sh)}
        if(ao[0]+ao[2]<ao[1]+ao[3])I.push(b+1,b+2,b+3,b+1,b+3,b);else I.push(b,b+1,b+2,b,b+2,b+3)}}
    const geo=new BufferGeometry();geo.setAttribute('position',new BufferAttribute(new Float32Array(P),3));geo.setAttribute('normal',new BufferAttribute(new Int8Array(NN),3));geo.setAttribute('uv',new BufferAttribute(new Float32Array(U),2));geo.setAttribute('color',new BufferAttribute(new Float32Array(C),3));geo.setIndex(I);
    let wat=null;if(wp.length){wat=new BufferGeometry();wat.setAttribute('position',new BufferAttribute(new Float32Array(wp),3));wat.setIndex(wi)}
    return{geo,wat}}

  /* ---------- tabrakan dan sinar ---------- */
  hits(x,y,z,hw,h){const x1=Math.floor(x+hw),y1=Math.floor(y+h),z1=Math.floor(z+hw);for(let j=Math.floor(y);j<=y1;j++)for(let k=Math.floor(z-hw);k<=z1;k++)for(let i=Math.floor(x-hw);i<=x1;i++)if(this.solid(i,j,k))return true;return false}
  // gerakkan badan e {x,y,z,vx,vy,vz,hw,h}; hasil: menabrak samping?
  move(e,dt){
    const E=1e-3;let side=false;e.water=this.get(Math.floor(e.x),Math.floor(e.y+.35),Math.floor(e.z))===B.WATER;
    for(const a of['x','z']){const d=Math.max(-.45,Math.min(.45,e['v'+a]*dt));if(!d)continue;const o=e[a];e[a]=o+d;if(this.hits(e.x,e.y,e.z,e.hw,e.h)){side=true;const c=d>0?Math.floor(o+d+e.hw)-e.hw-E:Math.floor(o+d-e.hw)+1+e.hw+E;e[a]=c;if(Math.abs(c-o)>.5||this.hits(e.x,e.y,e.z,e.hw,e.h))e[a]=o}}
    const d=Math.max(-.9,Math.min(.9,e.vy*dt)),o=e.y;e.y=o+d;e.ground=false;
    if(this.hits(e.x,e.y,e.z,e.hw,e.h)){if(d<=0){e.y=Math.floor(o+d)+1+E;e.ground=true}else e.y=Math.max(o,Math.floor(o+d+e.h)-e.h-E);if(this.hits(e.x,e.y,e.z,e.hw,e.h))e.y=o;e.vy=0}
    // terjepit di dalam blok: dorong ke atas
    if(this.hits(e.x,e.y,e.z,e.hw*.6,e.h*.6))e.y+=.25;
    return side}
  ray(ox,oy,oz,dx,dy,dz,max){
    let x=Math.floor(ox),y=Math.floor(oy),z=Math.floor(oz);const sx=dx>0?1:-1,sy=dy>0?1:-1,sz=dz>0?1:-1,ax=Math.abs(1/dx),ay=Math.abs(1/dy),az=Math.abs(1/dz);
    let tx=(dx>0?x+1-ox:ox-x)*ax,ty=(dy>0?y+1-oy:oy-y)*ay,tz=(dz>0?z+1-oz:oz-z)*az,t=0,n=[0,0,0];if(!isFinite(tx))tx=1e9;if(!isFinite(ty))ty=1e9;if(!isFinite(tz))tz=1e9;
    for(let i=0;i<260;i++){if(x>=0&&z>=0&&x<W&&z<D&&y<H){const b=y<0?B.BED:this.b[at(x,y,z)];if(b&&b!==B.WATER)return{x,y,z,t,n,b}}else if(y<0)return null;
      if(tx<ty&&tx<tz){t=tx;tx+=ax;x+=sx;n=[-sx,0,0]}else if(ty<tz){t=ty;ty+=ay;y+=sy;n=[0,-sy,0]}else{t=tz;tz+=az;z+=sz;n=[0,0,-sz]}if(t>max)return null}return null}
  sight(a,b){const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,l=Math.hypot(dx,dy,dz)||1;return !this.ray(a.x,a.y,a.z,dx/l,dy/l,dz/l,l-.2)}
  top(x,z){let y=H-1;while(y>0&&!this.solid(x,y,z))y--;return y}
  // tempat muncul di tanah terbuka; near(x,z) memberi nilai, dipilih yang tertinggi
  spot(score,tries=40){let best=null,bs=-1e9;for(let i=0;i<tries;i++){const x=6+Math.floor(Math.random()*(W-12)),z=6+Math.floor(Math.random()*(D-12)),y=this.top(x,z);if(y>this.g[x+z*W]+1||y<=SEA)continue;const s=score?score(x,z,y):Math.random();if(s>bs){bs=s;best={x:x+.5,y:y+1.01,z:z+.5}}}return best||{x:W/2,y:this.top(W/2,D/2)+1.01,z:D/2}}
  // jarak langkah dari semua tempat ke sasaran (BFS mundur)
  field(tx,ty,tz){
    const f=new Uint16Array(N).fill(65535),q=new Int32Array(N);let x=Math.floor(tx),z=Math.floor(tz),y=Math.min(H-2,Math.floor(ty+.1)),a=0,b=0;if(x<0||z<0||x>=W||z>=D)return f;while(y>1&&!this.solid(x,y-1,z))y--;
    const wb=this.b,sol=i=>{const t=wb[i];return t!==0&&t!==B.WATER},L=W*D;q[b++]=at(x,y,z);f[q[0]]=0;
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
