import * as T from './lib/three.module.min.js';
export const W=9, WALL=14; // setengah lebar aspal, jarak dinding
export const N=600;
const rng=s=>()=>((s=Math.imul(s^s>>>15,1|s)+0x6D2B79F5|0,((s^s>>>14)>>>0)/4294967296));
export function sampleTrack(def){
  const cv=new T.CatmullRomCurve3(def.pts.map(p=>new T.Vector3(...p)),true,'centripetal');
  cv.arcLengthDivisions=2000;
  const P=cv.getSpacedPoints(N).slice(0,N),S=[];
  for(let i=0;i<N;i++){const a=P[(i+N-1)%N],b=P[(i+1)%N],dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz);
    S.push({x:P[i].x,y:P[i].y,z:P[i].z,tx:dx/l,tz:dz/l,rx:-dz/l,rz:dx/l,h:Math.atan2(dx,dz)})}
  const len=cv.getLength();
  for(let i=0;i<N;i++){let d=S[(i+8)%N].h-S[(i+N-8)%N].h;d=Math.atan2(Math.sin(d),Math.cos(d));S[i].curve=-d} // + = belok kanan
  return {S,len,seg:len/N};
}
export const toon=(c,o={})=>new T.MeshToonMaterial({color:c,...o});
function roadTex(def){
  const c=document.createElement('canvas');c.width=256;c.height=256;const g=c.getContext('2d');
  g.fillStyle=def.road;g.fillRect(0,0,256,256);
  for(let i=0;i<900;i++){g.fillStyle=Math.random()<.5?'#ffffff12':'#00000014';g.fillRect(Math.random()*256,Math.random()*256,3+Math.random()*5,3)}
  for(let i=0;i<4;i++){g.fillStyle=def.edge[i%2];g.fillRect(0,i*64,16,64);g.fillRect(240,i*64,16,64)}
  g.fillStyle='#ffffffb0';g.fillRect(124,20,8,90);
  const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;t.colorSpace=T.SRGBColorSpace;return t;
}
function ribbon(S,a,b,ya,yb,rep){
  const pos=[],uv=[],ix=[];
  for(let i=0;i<=N;i++){const s=S[i%N];
    pos.push(s.x+s.rx*a,s.y+ya,s.z+s.rz*a, s.x+s.rx*b,s.y+yb,s.z+s.rz*b);uv.push(0,i/N*rep,1,i/N*rep);
    if(i<N){const k=i*2;ix.push(k,k+2,k+1,k+1,k+2,k+3)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g;
}
export function buildWorld(def,shadows){
  const tr=sampleTrack(def),S=tr.S,sc=new T.Scene(),R=rng(def.id.length*977+13);
  {const c=document.createElement('canvas');c.width=4;c.height=256;const g=c.getContext('2d'),l=g.createLinearGradient(0,0,0,256),a=new T.Color(def.sky);l.addColorStop(0,'#'+a.clone().multiplyScalar(.62).getHexString());l.addColorStop(.42,'#'+a.getHexString());l.addColorStop(.62,'#'+new T.Color(def.fog).getHexString());g.fillStyle=l;g.fillRect(0,0,4,256);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;sc.background=t}
  sc.fog=new T.Fog(def.fog,90,360);
  sc.add(new T.HemisphereLight(0xffffff,def.ground,1.7));
  const sun=new T.DirectionalLight(def.sun,2.3);sun.position.set(40,70,25);sc.add(sun,sun.target);
  if(shadows){sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);const c=sun.shadow.camera;c.left=c.bottom=-45;c.right=c.top=45;c.near=1;c.far=190;sun.shadow.bias=-.0015;sun.shadow.normalBias=.05}
  // tanah
  let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const s of S){x0=Math.min(x0,s.x);x1=Math.max(x1,s.x);z0=Math.min(z0,s.z);z1=Math.max(z1,s.z)}
  const near=(x,z)=>{let d=1e9,j=0;for(let i=0;i<N;i+=3){const q=(S[i].x-x)**2+(S[i].z-z)**2;if(q<d){d=q;j=i}}return [Math.sqrt(d),S[j].y]};
  const M=150,wx=x1-x0+M*2,wz=z1-z0+M*2,cx=(x0+x1)/2,cz=(z0+z1)/2;
  const height=(x,z)=>{const [d,y]=near(x,z),k=T.MathUtils.smoothstep(d,WALL+4,WALL+45),far=T.MathUtils.smoothstep(d,50,135);
    const n=Math.sin(x*.035)*Math.cos(z*.04)*5+Math.sin(x*.09+z*.07)*1.6+4;
    let h=y-1.4+k*n;if(def.water!=null)h=T.MathUtils.lerp(h,-7,far);else h+=far*26*(.6+.4*Math.sin(x*.05+z*.03));return h};
  const g=new T.PlaneGeometry(wx,wz,100,100);g.rotateX(-Math.PI/2);g.translate(cx,0,cz);
  const p=g.attributes.position,col=[],A=new T.Color(def.ground),B=new T.Color(def.hill),C=new T.Color();
  for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),d=near(x,z)[0],h=height(x,z);p.setY(i,h);
    const v=def.water!=null&&h<1?0:T.MathUtils.smoothstep(d,WALL+4,WALL+26);C.copy(A).lerp(B,v).offsetHSL(0,0,(R()-.5)*.035);col.push(C.r,C.g,C.b)}
  g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals();
  const land=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true}));land.receiveShadow=shadows;sc.add(land);
  if(def.water!=null){const w=new T.Mesh(new T.PlaneGeometry(1600,1600),new T.MeshLambertMaterial({color:def.water}));w.rotation.x=-Math.PI/2;w.position.set(cx,-2.6,cz);sc.add(w)}
  // jalan, bahu, pagar
  const add=(geo,mat,sh)=>{const m=new T.Mesh(geo,mat);m.receiveShadow=!!sh&&shadows;sc.add(m);return m};
  add(ribbon(S,-W,W,.02,.02,Math.round(tr.len/14)),new T.MeshLambertMaterial({map:roadTex(def),side:T.DoubleSide}),1);
  const sh=new T.MeshLambertMaterial({color:def.ground,side:T.DoubleSide});
  add(ribbon(S,-WALL-3,-W,-1.6,0,1),sh,1);add(ribbon(S,W,WALL+3,0,-1.6,1),sh,1);
  const nPost=Math.floor(N/4),im=new T.InstancedMesh(new T.CapsuleGeometry(.75,tr.seg*4-1.2,4,8).rotateX(Math.PI/2),toon(0xffffff),nPost*2),m4=new T.Matrix4(),q=new T.Quaternion(),up=new T.Vector3(0,1,0),v=new T.Vector3(),one=new T.Vector3(1,1,1);
  const e0=new T.Color(def.edge[0]),e1=new T.Color(def.edge[1]);
  for(let i=0;i<nPost;i++)for(const sd of[0,1]){const s=S[i*4],o=(sd?1:-1)*(WALL+.6),k=i*2+sd;
    im.setMatrixAt(k,m4.compose(v.set(s.x+s.rx*o,s.y-.1,s.z+s.rz*o),q.setFromAxisAngle(up,s.h),one));im.setColorAt(k,i%2?e0:e1)}
  im.frustumCulled=false;sc.add(im);
  // pohon dan batu
  const parts=def.tree==='palm'?[[new T.CylinderGeometry(.35,.6,8,6).translate(0,4,0),0x9b6b3f],[new T.ConeGeometry(4,1.6,7).translate(0,8.2,0),0x35b45a],[new T.ConeGeometry(2.6,1.6,7).translate(0,9.1,0),0x58d06f]]
   :def.tree==='pine'?[[new T.CylinderGeometry(.5,.6,2.5,6).translate(0,1.2,0),0x6a4a3a],[new T.ConeGeometry(3.4,5,8).translate(0,4.4,0),0x2c7a68],[new T.ConeGeometry(2.6,4.4,8).translate(0,7.2,0),0x9fd4dd],[new T.ConeGeometry(1.6,3,8).translate(0,9.6,0),0xffffff]]
   :[[new T.CapsuleGeometry(1,5.5,4,8).translate(0,3.6,0),0x4d9b4a],[new T.CapsuleGeometry(.55,2,4,8).translate(1.7,4.6,0),0x5fb457],[new T.CapsuleGeometry(.55,1.6,4,8).translate(-1.6,3.6,0),0x5fb457]];
  const spots=[];for(let t=0;t<2600&&spots.length<210;t++){const x=x0-70+R()*(x1-x0+140),z=z0-70+R()*(z1-z0+140),d=near(x,z)[0];if(d<WALL+7||d>85)continue;const h=height(x,z);if(def.water!=null&&h<-1.5)continue;spots.push([x,h,z,.7+R()*.7,R()*6.3])}
  const inst=(geo,c,list)=>{const I=new T.InstancedMesh(geo,toon(c),list.length);list.forEach((a,i)=>I.setMatrixAt(i,m4.compose(v.set(a[0],a[1]-.3,a[2]),q.setFromAxisAngle(up,a[4]),new T.Vector3(a[3],a[3],a[3]))));I.frustumCulled=false;sc.add(I)};
  const trees=spots.slice(0,150),rocks=spots.slice(150);
  parts.forEach(([g,c])=>inst(g,c,trees));if(rocks.length)inst(new T.DodecahedronGeometry(2.2).scale(1.2,.8,1),def.id==='gurun'?0xa3492a:0x9aa0ad,rocks);
  // awan
  const cl=[];for(let i=0;i<26;i++){const a=R()*6.28,d=170+R()*190,x=cx+Math.cos(a)*d,z=cz+Math.sin(a)*d,y=62+R()*45,k=6+R()*8;for(let j=0;j<4;j++)cl.push([x+(j-1.5)*k*1.1,y+(j%3?k*.25:0),z+(R()-.5)*k,k*(j%3?1:.7)])}
  const CI=new T.InstancedMesh(new T.SphereGeometry(1,10,7),new T.MeshBasicMaterial({color:0xffffff,fog:false,transparent:true,opacity:.86}),cl.length);cl.forEach((a,i)=>CI.setMatrixAt(i,m4.compose(v.set(a[0],a[1],a[2]),q.identity(),new T.Vector3(a[3],a[3]*.55,a[3]))));CI.frustumCulled=false;sc.add(CI);
  // gerbang start
  const s0=S[0],gate=new T.Group();
  for(const o of[-1,1]){const m=new T.Mesh(new T.CylinderGeometry(.7,.9,10,10),toon(0xffc21f));m.position.set(o*(W+2),5,0);gate.add(m)}
  const bc=document.createElement('canvas');bc.width=1024;bc.height=160;const b=bc.getContext('2d');b.fillStyle='#d92b3a';b.fillRect(0,0,1024,160);
  for(let i=0;i<32;i++)for(let j=0;j<2;j++){b.fillStyle=(i+j)%2?'#fff':'#1d1a26';b.fillRect(i*32,j*16,32,16);b.fillRect(i*32,128+j*16,32,16)}
  b.font="86px 'Lilita One',sans-serif";b.textAlign='center';b.textBaseline='middle';b.fillStyle='#fff';b.fillText('RACE AGAIN',512,82);
  const bt=new T.CanvasTexture(bc);bt.colorSpace=T.SRGBColorSpace;
  const bn=new T.Mesh(new T.BoxGeometry(W*2+5,3.6,.6),[0,0,0,0,1,1].map(k=>k?new T.MeshBasicMaterial({map:bt}):toon(0xd92b3a)));bn.position.y=9.6;gate.add(bn);
  gate.position.set(s0.x,s0.y,s0.z);gate.rotation.y=s0.h;sc.add(gate);
  const ck=document.createElement('canvas');ck.width=256;ck.height=32;const k2=ck.getContext('2d');for(let i=0;i<16;i++)for(let j=0;j<2;j++){k2.fillStyle=(i+j)%2?'#fff':'#17151d';k2.fillRect(i*16,j*16,16,16)}
  const line=new T.Mesh(new T.PlaneGeometry(W*2,2.4).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:new T.CanvasTexture(ck)}));line.position.set(s0.x,s0.y+.06,s0.z);line.rotation.y=s0.h;sc.add(line);
  return {sc,sun,...tr};
}
export function buildKart(r){
  const g=new T.Group(),body=new T.Group();g.add(body);
  const M=(geo,c,x,y,z,p=body)=>{const m=new T.Mesh(geo,toon(c));m.position.set(x,y,z);m.castShadow=true;p.add(m);return m};
  const sp=(a,b=12)=>new T.SphereGeometry(a,b,Math.ceil(b*.75));
  M(new T.CapsuleGeometry(.72,1.7,4,12).rotateX(Math.PI/2).scale(1.05,.55,1),r.kart,0,.55,0);
  M(new T.CapsuleGeometry(.34,1.2,4,8).rotateX(Math.PI/2),r.kart,.95,.5,-.1);M(new T.CapsuleGeometry(.34,1.2,4,8).rotateX(Math.PI/2),r.kart,-.95,.5,-.1);
  M(new T.BoxGeometry(1.9,.16,.5),0xffffff,0,.42,1.65);M(new T.BoxGeometry(2,.12,.55),r.kart,0,1.42,-1.45);
  M(new T.BoxGeometry(.12,.6,.3),0x2a2833,.7,1.1,-1.4);M(new T.BoxGeometry(.12,.6,.3),0x2a2833,-.7,1.1,-1.4);
  for(const x of[-.4,.4])M(new T.CylinderGeometry(.17,.13,.7,8).rotateX(Math.PI/2),0xc9ced9,x,.75,-1.6);
  M(new T.TorusGeometry(.28,.06,6,14).rotateX(-.5),0x2a2833,0,1.2,.55);
  const wheels=[];for(const [x,z,a] of[[1.1,1.05,.44],[-1.1,1.05,.44],[1.15,-1.05,.54],[-1.15,-1.05,.54]]){const h=new T.Group();h.position.set(x,a,z);const w=new T.Group();
    const t=new T.Mesh(new T.CylinderGeometry(a,a,.46,14).rotateZ(Math.PI/2),toon(0x24222c));t.castShadow=true;w.add(t,new T.Mesh(new T.CylinderGeometry(a*.5,a*.5,.5,6).rotateZ(Math.PI/2),toon(0xffd75a)));h.add(w);g.add(h);wheels.push(h)}
  // pembalap
  const d=new T.Group();d.position.set(0,1,-.35);body.add(d);
  M(new T.CapsuleGeometry(.42,.4,4,10),r.kart,0,.25,0,d);
  for(const x of[-1,1]){const a=M(new T.CapsuleGeometry(.13,.6,3,6),r.c,x*.42,.38,.4,d);a.rotation.x=1.25;a.rotation.y=-x*.3}
  const H=new T.Group();H.position.set(0,1.12,.05);d.add(H);const h=(g,c,x,y,z)=>M(g,c,x,y,z,H);
  h(sp(.62,18),r.c,0,0,0);h(sp(.36).scale(1.1,.75,.8),r.c2,0,-.17,.42);h(sp(.1,8),0x231f2a,0,-.02,.72);
  const ey=r.ear==='eye'?.5:.14;
  for(const x of[-1,1]){if(r.id==='poci')h(sp(.2),0x26232b,x*.25,.12,.46);if(r.ear==='eye')h(sp(.25),r.c,x*.3,.48,.18);h(sp(.155),0xffffff,x*.24,ey,r.ear==='eye'?.34:.5);h(sp(.085,8),0x1d1a26,x*.23,ey,r.ear==='eye'?.47:.63);
    const ec=r.earC??r.c;
    if(r.ear==='tri'){const e=h(new T.ConeGeometry(.24,.5,4),ec,x*.38,.62,0);e.rotation.z=-x*.3}
    if(r.ear==='round')h(sp(.23),ec,x*.5,.46,0);
    if(r.ear==='long'){const e=h(new T.CapsuleGeometry(.14,.7,4,8),ec,x*.25,.9,-.05);e.rotation.z=-x*.18}
    if(r.stripe)for(const y of[.05,-.15])h(new T.BoxGeometry(.24,.06,.3),0x33262a,x*.52,y,.2)}
  if(r.ear==='horn'){h(new T.ConeGeometry(.15,.6,8).rotateX(.7),0xfff3da,0,.02,.86);h(sp(.17),r.c,.5,.42,0);h(sp(.17),r.c,-.5,.42,0)}
  if(r.ear==='snout'){h(new T.CapsuleGeometry(.27,.5,4,10).rotateX(Math.PI/2),r.c,0,-.1,.72);h(new T.BoxGeometry(.4,.07,.5),0xffffff,0,-.28,.78)}
  if(r.ear==='tri'){const t=M(new T.CapsuleGeometry(.2,.7,4,8).rotateX(-.9),r.c,0,.3,-.75,d);t.castShadow=true}
  // api turbo dan perisai
  const fl=[];for(const x of[-.4,.4]){const f=new T.Mesh(new T.ConeGeometry(.24,1.5,8).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0xffb020,transparent:true,opacity:.9}));f.position.set(x,.75,-2.6);f.visible=false;body.add(f);fl.push(f)}
  const bub=new T.Mesh(new T.SphereGeometry(2.3,20,14),new T.MeshBasicMaterial({color:0x7ff0ff,transparent:true,opacity:.28,depthWrite:false}));bub.position.y=1.1;bub.visible=false;g.add(bub);
  return {g,body,wheels,head:H,fl,bub};
}
