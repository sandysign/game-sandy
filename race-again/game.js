import * as T from './lib/three.module.min.js';
import {TRACKS,RACERS} from './tracks.js';
import {W,WALL,N,buildWorld,buildKart} from './world.js';
const $=s=>document.querySelector(s),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);
const LAPS=3,VMAX=37,DIFF={mudah:{n:'Mudah',s:.87,sk:.55},sedang:{n:'Sedang',s:.95,sk:.8},sulit:{n:'Sulit',s:1.0,sk:1}};
const PTS=[10,8,6,5,4,3,2,1];
const ITEMS={turbo:{n:'Turbo',i:'🚀'},roket:{n:'Roket',i:'🎯'},bom:{n:'Bom',i:'💣'},lem:{n:'Lem',i:'🟢'},perisai:{n:'Perisai',i:'🛡️'},petir:{n:'Petir',i:'⚡'}};
/* ---------- simpanan ---------- */
const SK='raceagain.v1';let save={racer:'rubi',track:'pantai',diff:'mudah',mute:false,best:{},cups:0};
try{save={...save,...JSON.parse(localStorage.getItem(SK)||'{}')}}catch(e){}
if(!RACERS.some(r=>r.id===save.racer))save.racer='rubi';if(!TRACKS.some(t=>t.id===save.track))save.track='pantai';if(!DIFF[save.diff])save.diff='mudah';
const persist=()=>{try{localStorage.setItem(SK,JSON.stringify(save))}catch(e){}};
/* ---------- suara ---------- */
let AC,master,eng,engG,scr,scrG;
function audio(){
  try{if(!AC){AC=new (window.AudioContext||window.webkitAudioContext)();master=AC.createGain();master.gain.value=save.mute?0:.5;master.connect(AC.destination);
    const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=650;engG=AC.createGain();engG.gain.value=0;eng=AC.createOscillator();eng.type='sawtooth';eng.connect(f).connect(engG).connect(master);eng.start();
    const b=AC.createBuffer(1,AC.sampleRate,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    scr=AC.createBufferSource();scr.buffer=b;scr.loop=true;const bp=AC.createBiquadFilter();bp.type='bandpass';bp.frequency.value=1500;bp.Q.value=2;scrG=AC.createGain();scrG.gain.value=0;scr.connect(bp).connect(scrG).connect(master);scr.start()}
  if(AC.state==='suspended')AC.resume()}catch(e){}}
function tone(f,d=.12,o={}){if(!AC||save.mute)return;const t=AC.currentTime+(o.at||0),a=AC.createOscillator(),g=AC.createGain();a.type=o.w||'square';a.frequency.setValueAtTime(f,t);if(o.to)a.frequency.exponentialRampToValueAtTime(o.to,t+d);g.gain.setValueAtTime(o.v||.12,t);g.gain.exponentialRampToValueAtTime(.001,t+d);a.connect(g).connect(master);a.start(t);a.stop(t+d)}
const sfx={beep:()=>tone(440,.2),go:()=>tone(880,.5),boost:l=>tone(180+l*60,.45,{w:'sawtooth',to:700+l*250,v:.16}),box:()=>[660,880,1175].forEach((f,i)=>tone(f,.1,{at:i*.06})),star:()=>tone(1320,.08,{w:'sine',v:.14}),hit:()=>{tone(220,.4,{w:'sawtooth',to:50,v:.25});tone(90,.3,{v:.2})},use:()=>tone(520,.2,{to:1040}),fail:()=>tone(160,.25,{w:'sawtooth',to:80}),lap:()=>[784,988,1318].forEach((f,i)=>tone(f,.16,{at:i*.1})),win:()=>[523,659,784,1047,784,1047,1318].forEach((f,i)=>tone(f,.22,{at:i*.14,v:.15}))};
let mStep=0,mNext=0;const BASS=[110,110,165,110,87,87,131,98],LEAD=[440,0,523,587,659,0,587,523,349,0,440,523,392,494,587,0];
function music(){if(!AC||save.mute||state!=='race'||paused){mNext=0;return}const t=AC.currentTime;if(!mNext)mNext=t+.05;const st=G&&G.me.lap>=LAPS-1?.115:.135;
  while(mNext<t+.15){const a=mNext-t;tone(BASS[(mStep>>2)%8]*(mStep%2?2:1),.11,{w:'triangle',v:.13,at:a});const l=LEAD[(mStep>>1)%16];if(l&&mStep%2===0)tone(l,.13,{w:'square',v:.028,at:a});if(mStep%4===2)tone(3200,.03,{w:'square',v:.018,at:a});mStep++;mNext+=st}}
/* ---------- grafis ---------- */
const coarse=matchMedia('(pointer:coarse)').matches;
const rd=new T.WebGLRenderer({canvas:$('#cv'),antialias:true,powerPreference:'high-performance'});
rd.toneMapping=T.ACESFilmicToneMapping;rd.toneMappingExposure=1.12;rd.shadowMap.enabled=true;rd.shadowMap.type=T.PCFShadowMap;
let pr=Math.min(devicePixelRatio||1,coarse?1.75:2);
const cam=new T.PerspectiveCamera(65,1,.3,900);
function fit(){const w=innerWidth,h=innerHeight;rd.setPixelRatio(pr);rd.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
addEventListener('resize',fit);
/* ---------- partikel ---------- */
const PN=220;let pMesh,parts=[],pi=0;const pm=new T.Object3D(),pc=new T.Color();
function initParts(sc){pMesh=new T.InstancedMesh(new T.OctahedronGeometry(.28),new T.MeshBasicMaterial({color:0xffffff}),PN);pMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);pMesh.frustumCulled=false;parts=Array.from({length:PN},()=>({l:0,m:1}));pm.scale.setScalar(0);pm.updateMatrix();for(let i=0;i<PN;i++){pMesh.setMatrixAt(i,pm.matrix);pMesh.setColorAt(i,pc.set(0xffffff))}sc.add(pMesh)}
function puff(x,y,z,c,n=1,sp=2,l=.4,s=1){for(let k=0;k<n;k++){const i=pi++%PN;Object.assign(parts[i],{x,y,z,vx:rnd(-sp,sp),vy:rnd(sp*1.3),vz:rnd(-sp,sp),l,m:l,s});pMesh.setColorAt(i,pc.set(c))}pMesh.instanceColor.needsUpdate=true}
function stepParts(dt){for(let i=0;i<PN;i++){const p=parts[i];if(p.l<=0)continue;p.l-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.vy-=6*dt;pm.position.set(p.x,p.y,p.z);pm.scale.setScalar(Math.max(0,p.l/p.m)*p.s);pm.updateMatrix();pMesh.setMatrixAt(i,pm.matrix)}pMesh.instanceMatrix.needsUpdate=true}
/* ---------- balapan ---------- */
let G=null,state='menu',paused=false,cup=null;
const inp={l:0,r:0,d:0,b:0,edge:0,rel:0,item:0};
function dispose(w){w&&w.sc.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){for(const m of[].concat(o.material)){m.map&&m.map.dispose();m.dispose()}}})}
const at=(i)=>G.S[((Math.floor(i)%N)+N)%N];
function start(trackId,demo){
  dispose(G&&G.w);const def=TRACKS.find(t=>t.id===trackId),w=buildWorld(def,true);
  G={def,w,S:w.S,seg:w.seg,t:-3.6,karts:[],boxes:[],stars:[],shots:[],traps:[],pads:[],cnt:4,fin:0,demo,shake:0};initParts(w.sc);
  const mine=RACERS.find(r=>r.id===save.racer),rest=RACERS.filter(r=>r!==mine).sort(()=>Math.random()-.5);
  const order=[...rest,mine];const D=DIFF[save.diff];
  order.forEach((r,i)=>{const v=buildKart(r);w.sc.add(v.g);const back=5+i*2.2,s=at(N-back),lat=i%2?4:-4;
    const k={r,v,me:r===mine&&!demo,x:s.x+s.rx*lat,z:s.z+s.rz*lat,y:s.y,vy:0,air:0,h:s.h,mv:s.h,sp:0,idx:Math.floor(N-back),prog:-back,lap:0,lat,dr:0,ch:0,chain:0,grace:0,bo:0,bp:0,spin:0,inv:0,slow:0,stars:0,item:null,roll:0,shield:0,steer:0,vis:0,off:0,lane:rnd(-5,5),laneT:0,useT:0,sk:D.s*(.965+.05*rnd()),lapT:0,best:0,done:0,wheel:0};
    G.karts.push(k)});
  G.me=G.karts.find(k=>k.me)||G.karts[0];
  // kotak item, bintang, papan turbo
  const boxG=new T.BoxGeometry(1.7,1.7,1.7),q=document.createElement('canvas');q.width=q.height=128;const c=q.getContext('2d');c.fillStyle='#7b3ff2';c.fillRect(0,0,128,128);c.strokeStyle='#ffd23c';c.lineWidth=12;c.strokeRect(6,6,116,116);c.fillStyle='#fff';c.font="92px 'Lilita One',sans-serif";c.textAlign='center';c.textBaseline='middle';c.fillText('?',64,70);
  const bt=new T.CanvasTexture(q);bt.colorSpace=T.SRGBColorSpace;const bm=new T.MeshBasicMaterial({map:bt});
  for(const f of[.12,.36,.6,.84])for(const o of[-6,-2,2,6]){const s=at(f*N),m=new T.Mesh(boxG,bm);m.position.set(s.x+s.rx*o,s.y+1.5,s.z+s.rz*o);w.sc.add(m);G.boxes.push({m,x:m.position.x,z:m.position.z,off:0})}
  const sg=new T.OctahedronGeometry(.62),sm=new T.MeshToonMaterial({color:0xffd23c,emissive:0x8a5a00});
  for(const f of[.05,.2,.28,.45,.53,.7,.78,.93]){const o=rnd(-5,5);for(let j=0;j<5;j++){const s=at(f*N+j*3),m=new T.Mesh(sg,sm);m.position.set(s.x+s.rx*o,s.y+1.1,s.z+s.rz*o);w.sc.add(m);G.stars.push({m,x:m.position.x,z:m.position.z,off:0})}}
  const pcv=document.createElement('canvas');pcv.width=64;pcv.height=64;const p=pcv.getContext('2d');p.fillStyle='#ff7a1a';p.fillRect(0,0,64,64);p.fillStyle='#ffe94d';for(const y of[4,34]){p.beginPath();p.moveTo(4,y+26);p.lineTo(32,y);p.lineTo(60,y+26);p.lineTo(60,y+14);p.lineTo(32,y-10);p.lineTo(4,y+14);p.fill()}
  const pt=new T.CanvasTexture(pcv);pt.colorSpace=T.SRGBColorSpace;
  // papan lompat dipasang di bagian paling lurus
  const cand=[];for(let i=25;i<N-25;i+=6){let m=0;for(let j=-6;j<22;j++)m=Math.max(m,Math.abs(at(i+j).curve));cand.push([m,i])}cand.sort((a,b)=>a[0]-b[0]);const used=[];
  for(const[,i]of cand){if(used.length>=(def.id==='gurun'?5:3))break;if(used.some(u=>Math.abs(u-i)<70))continue;used.push(i);const s=at(i),o=rnd(-3.5,3.5),jump=used.length!==2;
    const m=new T.Mesh(jump?new T.BoxGeometry(6,.25,5):new T.PlaneGeometry(5,5).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:pt}));m.position.set(s.x+s.rx*o,s.y+(jump?.55:.08),s.z+s.rz*o);m.rotation.order='YXZ';m.rotation.y=s.h+(jump?0:0);if(jump)m.rotation.x=-.2;w.sc.add(m);G.pads.push({x:m.position.x,z:m.position.z,jump})}
  camS=null;state='race';paused=false;miniBase();hudReset();fit();
}
function hurt(k,big=1){if(k.inv>0||k.done)return false;if(k.shield>0){k.shield=0;k.inv=.8;return false}k.spin=big?1.15:.7;k.inv=2.4;k.dr=0;k.ch=0;k.bo=0;k.stars=Math.max(0,k.stars-3);puff(k.x,k.y+1,k.z,0xffb020,14,6,.6,2);if(k.me){sfx.hit();G.shake=.5}return true}
function boost(k,t,p){k.bo=Math.max(k.bo,0)*.5+t;k.bp=Math.max(p,k.bo>0?k.bp*.0+p:p);if(k.me)sfx.boost(k.chain||1)}
const rankOf=k=>k.rank||1;
function pickItem(k){const r=rankOf(k),x=Math.random();if(r<=2)return x<.4?'lem':x<.75?'perisai':'bom';if(r<=5)return x<.35?'roket':x<.65?'turbo':x<.85?'bom':'perisai';return x<.45?'turbo':x<.8?'roket':'petir'}
function use(k){const it=k.item;if(!it||k.spin>0)return;k.item=null;if(k.me)sfx.use();const big=k.stars>=10;
  if(it==='turbo'){boost(k,big?2.2:1.6,1.34);return}
  if(it==='perisai'){k.shield=big?9:6;return}
  if(it==='petir'){for(const o of G.karts)if(o!==k&&o.prog>k.prog&&!o.done){if(hurt(o,0))o.slow=2.5}flash('⚡ Petir!');return}
  const mk=(g,c)=>{const m=new T.Mesh(g,new T.MeshToonMaterial({color:c,emissive:c,emissiveIntensity:.25}));m.castShadow=true;G.w.sc.add(m);return m};
  if(it==='lem'){const s=at(k.idx),m=mk(new T.SphereGeometry(1.5,12,6).scale(1,.22,1),0x49d63a);m.position.set(k.x-Math.sin(k.h)*4,s.y+.2,k.z-Math.cos(k.h)*4);G.traps.push({m,x:m.position.x,z:m.position.z,by:k,arm:.7,life:40});return}
  const tgt=it==='roket'?G.karts.filter(o=>o!==k&&!o.done&&o.prog>k.prog).sort((a,b)=>a.prog-b.prog)[0]:null;
  const m=it==='roket'?mk(new T.ConeGeometry(.45,1.9,10).rotateX(Math.PI/2),0xff3b3b):mk(new T.SphereGeometry(.95,14,10),0x2b2838);
  G.shots.push({m,k:it,by:k,tgt,p:k.prog+4,lat:k.lat,sp:it==='roket'?58:52,life:it==='roket'?5:2.4});
}
function ai(k,dt){ // mengembalikan {s,drift}
  const D=DIFF[save.diff];k.laneT-=dt;if(k.laneT<0){k.laneT=rnd(1,3);k.lane=rnd(-6,6)}
  const la=9+k.sp*.28,s=at(k.idx+la/G.seg),cv=at(k.idx+la/G.seg+6).curve;
  let lane=clamp(k.lane+cv*7,-7,7);
  for(const t of G.traps){const dx=t.x-k.x,dz=t.z-k.z;if(dx*dx+dz*dz<500&&dx*Math.sin(k.h)+dz*Math.cos(k.h)>0&&Math.random()<D.sk){const s2=at(k.idx),l=(t.x-s2.x)*s2.rx+(t.z-s2.z)*s2.rz;if(Math.abs(l-lane)<2.5)lane=l>0?l-4:l+4}}
  const a=wrap(Math.atan2(s.x+s.rx*lane-k.x,s.z+s.rz*lane-k.z)-k.h),st=clamp(-a*2.6,-1,1);
  if(k.item){k.useT-=dt;if(k.useT<0){const c=k.item;const ahead=G.karts.some(o=>o!==k&&o.prog>k.prog&&o.prog-k.prog<45);if(c==='roket'?ahead:c==='bom'?ahead:c==='turbo'?Math.abs(cv)<.35:true)use(k);k.useT=.6}}
  return {s:st,drift:Math.abs(cv)>.42&&k.sp>24&&D.sk>.6};
}
function stepKart(k,dt,go){
  const auto=!k.me||k.done;let st=0,dHold=false,dPress=false,dRel=false,brake=false;
  if(auto){const o=ai(k,dt);st=o.s;dHold=o.drift;dPress=dHold&&!k.pd;k.pd=dHold;
    if(k.dr&&k.ch>.8&&k.chain<3){dRel=true;dPress=true}}
  else{st=(inp.r?1:0)-(inp.l?1:0);if(inp.ax)st=clamp(st+inp.ax,-1,1);dHold=!!inp.d;dPress=inp.edge>0;dRel=inp.rel>0;brake=!!inp.b;if(inp.item){use(k)}}
  k.steer=lerp(k.steer,st,1-Math.exp(-dt*(auto?9:11)));
  for(const t of['inv','slow','shield','grace','bo'])k[t]=Math.max(0,k[t]-dt);
  const s=at(k.idx),ground=k.y<=s.y+.02&&k.vy<=0;
  let max=VMAX*k.r.sp*(1+Math.min(k.stars,10)*.006);
  if(auto&&!k.done){const gap=k.prog-G.me.prog;max*=k.sk*clamp(1-gap*.0009,.9,1.09)}
  if(k.done)max*=.6;const off=Math.abs(k.lat)>W+.6;k.off=off;if(off&&k.bo<=0)max*=.6;if(k.slow>0)max*=.6;if(k.bo>0)max*=k.bp;if(brake)max=-8;
  if(!go)max=0;
  if(k.spin>0){k.spin-=dt;k.sp*=Math.exp(-dt*2.6);k.dr=0}
  else if(k.sp<max)k.sp=Math.min(max,k.sp+(k.bo>0?60:19*k.r.ac*(1.25-.75*Math.max(0,k.sp)/VMAX))*dt);
  else k.sp=Math.max(max,k.sp-(off?34:brake?40:14)*dt);
  // drift: tahan saat belok, lepas saat merah, tekan lagi untuk merangkai sampai 3x
  if(k.dr&&dRel){if(k.ch>=.55&&k.ch<=1){k.chain++;boost(k,.55+.3*k.chain,1.2+.05*k.chain);puff(k.x,k.y+.6,k.z,[0x49b6ff,0xff9a1f,0xc45cff][k.chain-1],10,4,.5,1.5);if(k.me){flash(['','TURBO!','TURBO GANDA!','TURBO MAKSIMAL!'][k.chain]);buzz(20)}}
    k.pdir=k.dr;k.dr=0;k.ch=0;k.grace=k.chain<3?.45:0;if(k.chain>=3)k.chain=0}
  if(dPress&&go&&k.spin<=0&&!k.dr){if(ground&&!auto&&!(k.grace>0)){k.vy=5.2;k.y+=.03}
    if(k.sp>15&&Math.abs(st)>.15){const dir=Math.sign(st);if(!(k.grace>0&&dir===k.pdir))k.chain=0;k.dr=dir;k.ch=0}else k.want=.35}
  if(k.want>0){k.want-=dt;if(dHold&&Math.abs(st)>.15&&k.sp>15&&!k.dr){k.dr=Math.sign(st);k.ch=0;k.chain=0;k.want=0}}
  if(!k.dr&&k.grace<=0&&!k.want)k.chain=0;
  let tr;
  if(k.dr){if(!dHold&&!dRel||k.sp<12){k.dr=0;k.ch=0}
    k.ch+=dt*.95;if(k.ch>1.12){k.ch=0;k.chain=0;k.dr=0;if(k.me){sfx.fail();flash('Telat!')}puff(k.x,k.y+.6,k.z,0x555060,6,3,.5,1.5)}
    tr=(k.dr*1.25+k.steer*.85)*k.r.tn;
    if(Math.random()<.7){const c=k.ch>.55?0xff3b30:0xffd23c;for(const o of[-1,1])puff(k.x-Math.sin(k.h)*1.2-Math.cos(k.h)*o,k.y+.2,k.z-Math.cos(k.h)*1.2+Math.sin(k.h)*o,c,1,2,.25,.8)}}
  else tr=k.steer*1.5*k.r.tn;
  if(k.spin<=0)k.h=wrap(k.h-tr*dt*clamp(k.sp/14,-1,1)*(ground?1:.55));
  k.mv=wrap(k.mv+wrap(k.h-k.mv)*(1-Math.exp(-dt*(k.dr?6:14))));
  k.x+=Math.sin(k.mv)*k.sp*dt;k.z+=Math.cos(k.mv)*k.sp*dt;
  // posisi di trek
  let bi=k.idx,bd=1e9;for(let j=-6;j<=10;j++){const i=(k.idx+j+N)%N,q=G.S[i],d=(q.x-k.x)**2+(q.z-k.z)**2;if(d<bd){bd=d;bi=i}}
  let di=bi-k.idx;if(di>N/2)di-=N;if(di<-N/2)di+=N;const p0=k.prog;k.idx=bi;k.prog+=di;
  const c=G.S[bi],n=G.S[(bi+1)%N],al=(k.x-c.x)*c.tx+(k.z-c.z)*c.tz;k.lat=(k.x-c.x)*c.rx+(k.z-c.z)*c.rz;k.fp=k.prog+clamp(al/G.seg,-.5,.5);
  const lim=WALL-.9;if(Math.abs(k.lat)>lim){const sg=Math.sign(k.lat),o=Math.abs(k.lat)-lim;k.x-=c.rx*sg*o;k.z-=c.rz*sg*o;k.lat=sg*lim;const into=wrap(k.h-c.h)*-sg;if(into>0){k.h=wrap(k.h+sg*Math.min(into,dt*4.5));k.mv=k.h;if(k.sp>18)k.sp-=38*dt;if(k.me&&k.sp>20&&Math.random()<.2)puff(k.x+c.rx*sg,k.y+.6,k.z+c.rz*sg,0xffffff,2,4,.3)}}
  const gy=lerp(c.y,n.y,clamp(al/G.seg,0,1))-(Math.abs(k.lat)>W?(Math.abs(k.lat)-W)*.2:0);
  if(k.y>gy+.02||k.vy>0){k.vy-=24*dt;k.y+=k.vy*dt;k.air+=dt;if(k.y<=gy){k.y=gy;k.vy=0;if(k.air>.55){puff(k.x,k.y+.3,k.z,0xfff2d0,8,4,.4,1.4);if(!k.done&&k.spin<=0){boost(k,.6,1.18);if(k.me)flash('LOMPAT!')}}k.air=0}}else k.y=gy;
  if(off&&ground&&k.sp>12&&Math.random()<.4)puff(k.x-Math.sin(k.h)*1.6,k.y+.2,k.z-Math.cos(k.h)*1.6,G.def.ground,1,2.5,.45,1.5);
  // putaran
  if(!k.done&&k.prog>=N*(k.lap+1)&&p0<k.prog){k.lap++;const lt=G.t-k.lapT;k.lapT=G.t;k.best=k.best?Math.min(k.best,lt):lt;
    if(k.lap>=LAPS){k.done=G.t;k.place=++G.fin;if(k.me)finish()}else if(k.me){sfx.lap();flash(k.lap===LAPS-1?'PUTARAN TERAKHIR!':'Putaran '+(k.lap+1))}}
  if(k.roll>0){k.roll-=dt;if(k.roll<=0){k.item=pickItem(k);k.useT=rnd(.8,3)}}
}
function step(dt){
  G.t+=dt;const go=G.t>=0;
  const c=Math.ceil(-G.t);if(c<G.cnt&&c>=0&&c<=3){G.cnt=c;if(!G.demo){if(c>0){big(c);sfx.beep()}else{big('AYO!');sfx.go()}}}
  if(!G.demo&&inp.edge&&!G.started){if(Math.abs(G.t)<.35){G.started=1;G.pend=1}else if(G.t<-.35&&G.t>-3)G.started=1}
  if(go&&G.pend){G.pend=0;boost(G.me,1.1,1.25);flash('START SEMPURNA!')}
  for(const k of G.karts)stepKart(k,dt,go);
  inp.edge=inp.rel=inp.item=0;
  const K=G.karts;
  for(let i=0;i<8;i++)for(let j=i+1;j<8;j++){const a=K[i],b=K[j],dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);if(d<2.7&&d>.01&&Math.abs(a.y-b.y)<2){const p=(2.7-d)/2,nx=dx/d,nz=dz/d;a.x-=nx*p;a.z-=nz*p;b.x+=nx*p;b.z+=nz*p;if(a.shield>0&&b.shield<=0)hurt(b,0);else if(b.shield>0&&a.shield<=0)hurt(a,0)}}
  [...K].sort((a,b)=>a.done&&b.done?a.done-b.done:a.done?-1:b.done?1:b.fp-a.fp).forEach((k,i)=>k.rank=i+1);
  for(const b of G.boxes){if(b.off>0){b.off-=dt;b.m.visible=b.off<=0;continue}for(const k of K)if((k.x-b.x)**2+(k.z-b.z)**2<5.5){b.off=4;b.m.visible=false;puff(b.x,k.y+1.4,b.z,0x9a5cff,8,5,.45,1.2);if(!k.item&&k.roll<=0){k.roll=k.me?1:.6;if(k.me)sfx.box()}break}}
  for(const b of G.stars){if(b.off>0){b.off-=dt;b.m.visible=b.off<=0;continue}for(const k of K)if((k.x-b.x)**2+(k.z-b.z)**2<3.6){b.off=9;b.m.visible=false;if(k.stars<10)k.stars++;if(k.me){sfx.star();puff(b.x,k.y+1,b.z,0xffe05a,4,3,.3)}break}}
  for(const p of G.pads)for(const k of K)if((k.x-p.x)**2+(k.z-p.z)**2<9.5&&k.sp>8&&k.y<at(k.idx).y+1){if(p.jump){if(k.vy<=0){k.vy=10.5;k.y+=.05}}else if(k.bo<.5)boost(k,1,1.25)}
  G.traps=G.traps.filter(t=>{t.arm-=dt;t.life-=dt;let hit=t.life<0;for(const k of K)if(!hit&&!(k===t.by&&t.arm>0)&&(k.x-t.x)**2+(k.z-t.z)**2<4.6&&k.y<t.m.position.y+1){hurt(k);hit=true}if(hit)G.w.sc.remove(t.m);return !hit});
  G.shots=G.shots.filter(s=>{s.life-=dt;s.p+=s.sp*dt/G.seg;let dead=s.life<0;if(s.tgt&&s.tgt.done)s.tgt=null;if(s.tgt&&s.tgt.prog-s.p<25)s.lat=lerp(s.lat,s.tgt.lat,1-Math.exp(-dt*6));else s.lat=lerp(s.lat,clamp(s.lat,-6,6),dt*3);
    const i=Math.floor(s.p),f=s.p-i,a=at(i),b=at(i+1),x=lerp(a.x,b.x,f)+a.rx*s.lat,y=lerp(a.y,b.y,f)+1,z=lerp(a.z,b.z,f)+a.rz*s.lat;s.m.position.set(x,y,z);s.m.rotation.y=a.h;puff(x,y,z,s.k==='roket'?0xff9a1f:0x8a8595,1,1,.35);
    for(const k of K)if(!dead&&k!==s.by&&(k.x-x)**2+(k.z-z)**2<(s.k==='bom'?9:5)){dead=true;if(hurt(k)&&s.by.me)flash('Kena '+k.r.name+'!')}
    if(dead){puff(x,y,z,0xff7a1a,12,7,.5,2);G.w.sc.remove(s.m)}return !dead});
  G.shake=Math.max(0,G.shake-dt);stepParts(dt);
}
/* ---------- gambar ---------- */
let camS=null;const cv3=new T.Vector3();
function draw(dt){
  const tm=performance.now()/1000;
  for(const k of G.karts){const v=k.v,s=at(k.idx),n=at(k.idx+1),pitch=k.air>.1?clamp(-k.vy*.03,-.3,.3):-Math.atan2(n.y-s.y,G.seg);
    k.vis=lerp(k.vis,k.dr?-k.dr*.42:-k.steer*.08,1-Math.exp(-dt*9));v.g.position.set(k.x,k.y,k.z);v.g.rotation.order='YXZ';v.g.rotation.set(pitch,k.h+k.vis+(k.spin>0?k.spin*11:0),0);
    v.body.rotation.z=lerp(v.body.rotation.z,(k.dr?k.dr*.1:k.steer*.07)*Math.min(1,k.sp/20),.2);v.body.position.y=Math.sin(tm*38+k.lane)*.02*(k.sp>1?1:.6);v.head.rotation.y=-k.steer*.4;
    k.wheel+=k.sp*dt*2;v.wheels.forEach((w,i)=>{w.children[0].rotation.x=k.wheel;if(i<2)w.rotation.y=-k.steer*.4});
    for(const f of v.fl){f.visible=k.bo>0;f.scale.setScalar(.8+Math.random()*.6)}v.bub.visible=k.shield>0;v.g.visible=!(k.inv>0&&k.spin<=0&&Math.sin(tm*40)>.4)}
  for(const b of G.boxes){b.m.rotation.y=tm*1.5;b.m.rotation.x=.3}for(const b of G.stars)b.m.rotation.y=tm*3;
  const k=G.me,back=G.demo?11:7.6,upv=G.demo?5:4;if(!camS)camS={h:k.h,y:k.y,f:65};
  camS.h=wrap(camS.h+wrap((k.spin>0?at(k.idx).h:k.h)-camS.h)*(1-Math.exp(-dt*5.5)));camS.y=lerp(camS.y,k.y,1-Math.exp(-dt*9));
  const h=camS.h+(G.demo?Math.sin(tm*.25)*2.4:k.done?tm*.5%6.28:0),sh=G.shake*.6;
  cam.position.set(k.x-Math.sin(h)*back+rnd(-sh,sh),camS.y+upv+rnd(-sh,sh),k.z-Math.cos(h)*back+rnd(-sh,sh));cam.lookAt(cv3.set(k.x+Math.sin(h)*5,camS.y+1.7,k.z+Math.cos(h)*5));
  const base=innerWidth<innerHeight?78:64;camS.f=lerp(camS.f,base+clamp(k.sp/VMAX,0,1)*5+(k.bo>0?11:0),1-Math.exp(-dt*6));if(Math.abs(cam.fov-camS.f)>.02){cam.fov=camS.f;cam.updateProjectionMatrix()}
  const L=G.w.sun;L.target.position.set(k.x,k.y,k.z);L.position.set(k.x+40,k.y+70,k.z+25);
  rd.render(G.w.sc,cam);
}
/* ---------- hud ---------- */
let mb=null;const mc=$('#mini'),mx=mc.getContext('2d');
function miniBase(){let a=1e9,b=-1e9,c=1e9,d=-1e9;for(const s of G.S){a=Math.min(a,s.x);b=Math.max(b,s.x);c=Math.min(c,s.z);d=Math.max(d,s.z)}const k=228/Math.max(b-a,d-c);mb={X:x=>130-(x-(a+b)/2)*k,Y:z=>130-(z-(c+d)/2)*k}}
function mini(){mx.clearRect(0,0,260,260);mx.lineJoin='round';for(const[w,c]of[[20,'#1d1a2ecc'],[11,'#ffffff']]){mx.beginPath();G.S.forEach((s,i)=>i%4||mx[i?'lineTo':'moveTo'](mb.X(s.x),mb.Y(s.z)));mx.closePath();mx.lineWidth=w;mx.strokeStyle=c;mx.stroke()}
  for(const k of [...G.karts].sort((a,b)=>a.me-b.me)){mx.beginPath();mx.arc(mb.X(k.x),mb.Y(k.z),k.me?13:8,0,7);mx.fillStyle='#'+k.r.kart.toString(16).padStart(6,'0');mx.fill();mx.lineWidth=k.me?5:2;mx.strokeStyle=k.me?'#ffd23c':'#1d1a2e';mx.stroke()}}
const fmt=t=>{t=Math.max(0,t);return Math.floor(t/60)+':'+(t%60).toFixed(2).padStart(5,'0')};
const set=(e,v)=>{if(e._v!==v){e._v=v;e.textContent=v}};
function hudReset(){document.body.className=G.demo?'demo':'racing';$('#flash').className='';$('#big').className=''}
let fh=0;
function hud(){const k=G.me;set($('#pos'),k.rank);set($('#lap'),Math.min(LAPS,k.lap+1)+'/'+LAPS);set($('#time'),fmt(k.done||G.t));set($('#stars'),k.stars);$('#stars').parentNode.classList.toggle('full',k.stars>=10);
  const keys=Object.keys(ITEMS),it=k.roll>0?ITEMS[keys[Math.floor(performance.now()/80)%6]]:k.item?ITEMS[k.item]:null;set($('#iIc'),it?it.i:'');$('#bItem').classList.toggle('has',!!k.item);$('#bItem').setAttribute('aria-label',k.item?'Pakai '+ITEMS[k.item].n:'Item kosong');
  const m=$('#meter');m.classList.toggle('on',!!k.dr);m.classList.toggle('hot',k.ch>.55);m.firstElementChild.style.transform=`scaleX(${clamp(k.ch,0,1)})`;for(let i=0;i<3;i++)m.nextElementSibling.children[i].classList.toggle('on',i<k.chain);
  $('#warn').classList.toggle('on',G.shots.some(s=>s.tgt===k&&k.prog-s.p<60));if(++fh%3===0)mini();
  if(eng){const t=AC.currentTime,on=state==='race'&&!paused&&!G.demo;eng.frequency.setTargetAtTime(48+Math.max(0,k.sp)*3.1+(k.bo>0?30:0),t,.05);engG.gain.setTargetAtTime(on?.09:0,t,.05);scrG.gain.setTargetAtTime(on&&k.dr?.07:0,t,.04)}}
function re(el,t){el.textContent=t;el.classList.remove('on');void el.offsetWidth;el.classList.add('on')}
const flash=t=>{if(G&&!G.demo)re($('#flash'),t)},big=t=>re($('#big'),t),buzz=n=>{try{navigator.vibrate&&navigator.vibrate(n)}catch(e){}};
/* ---------- akhir balapan ---------- */
function finish(){const k=G.me;sfx.win();big(k.place===1?'JUARA 1!':'FINIS!');const b=save.best[G.def.id];G.rec=!b||k.best<b;if(G.rec)save.best[G.def.id]=k.best;persist();const g=G;setTimeout(()=>{if(G===g)results()},2600)}
function results(){const ord=[...G.karts].sort((a,b)=>a.rank-b.rank);if(cup&&!cup.sc[cup.i]){cup.sc[cup.i]=1;ord.forEach((k,i)=>cup.pt[k.r.id]=(cup.pt[k.r.id]||0)+PTS[i])}
  const last=cup&&cup.i===TRACKS.length-1,tot=cup?[...RACERS].sort((a,b)=>cup.pt[b.id]-cup.pt[a.id]):null;
  const row=(i,r,x,me)=>`<li class="${me?'me':''}"><b>${i+1}</b><i style="background:#${r.kart.toString(16).padStart(6,'0')}"></i><span>${r.name}</span><em>${x}</em></li>`;
  $('#resT').textContent=last?(tot[0].id===save.racer?'Kamu juara piala!':'Piala selesai'):'Posisi '+G.me.rank;
  $('#resS').textContent=`Putaran tercepat ${fmt(G.me.best)}${G.rec?', rekor baru!':''}`;
  $('#resL').innerHTML=cup?tot.map((r,i)=>row(i,r,cup.pt[r.id]+' poin',r.id===save.racer)).join(''):ord.map((k,i)=>row(i,k.r,k.done?fmt(k.done):'belum finis',k.me)).join('');
  if(last&&tot[0].id===save.racer&&!cup.won){cup.won=1;save.cups++;persist()}
  $('#bNext').textContent=cup?(last?'Selesai':'Trek berikutnya'):'Balapan lagi';state='result';document.body.className='';show('result')}
/* ---------- menu ---------- */
function show(id){document.querySelectorAll('.ov').forEach(o=>o.classList.toggle('on',o.id===id))}
function menu(){cup=null;start(save.track,true);state='menu';refresh();show('menu')}
let thumbs={};
function makeThumbs(){const S=240,c=document.createElement('canvas'),r=new T.WebGLRenderer({canvas:c,antialias:true,alpha:true,preserveDrawingBuffer:true});r.setSize(S,S,false);const ca=new T.PerspectiveCamera(30,1,.1,50);ca.position.set(3.4,3,8.4);ca.lookAt(0,1.15,0);
  for(const x of RACERS){const sc=new T.Scene();sc.add(new T.HemisphereLight(0xffffff,0x9a7fb0,2.2));const l=new T.DirectionalLight(0xffffff,2.6);l.position.set(3,6,5);sc.add(l);sc.add(buildKart(x).g);r.render(sc,ca);thumbs[x.id]=c.toDataURL()}r.dispose();r.forceContextLoss&&r.forceContextLoss()}
function refresh(){
  const sel=RACERS.find(r=>r.id===save.racer);
  $('#rs').innerHTML=RACERS.map(r=>`<button data-r="${r.id}" aria-pressed="${r===sel}"><img alt="" src="${thumbs[r.id]}"><b>${r.name}</b></button>`).join('');
  const bar=(n,v)=>`<div><span>${n}</span><u><i style="width:${clamp((v-.82)/.36*100,12,100)}%"></i></u></div>`;
  $('#st').innerHTML=`<strong>${sel.name} si ${sel.kind}</strong>`+bar('Ngebut',1+(sel.sp-1)*4.5)+bar('Gas',sel.ac)+bar('Belok',1+(sel.tn-1)*1.8);
  $('#ts').innerHTML=TRACKS.map(t=>`<button data-t="${t.id}" aria-pressed="${t.id===save.track}" class="t-${t.id}"><b>${t.name}</b><span>${t.desc}</span><em>${save.best[t.id]?'Rekor '+fmt(save.best[t.id]):'Belum ada rekor'}</em></button>`).join('');
  $('#ds').innerHTML=Object.entries(DIFF).map(([k,d])=>`<button data-d="${k}" aria-pressed="${k===save.diff}">${d.n}</button>`).join('');
  $('#cups').textContent=save.cups?`Piala dimenangkan: ${save.cups}`:'';
}
$('#menu').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;audio();const d=b.dataset;if(d.r)save.racer=d.r;else if(d.t){save.track=d.t;persist();start(d.t,true);state='menu'}else if(d.d)save.diff=d.d;else return;persist();const y=$('#menu').scrollTop;refresh();$('#menu').scrollTop=y;sfx.star()});
const race=id=>{audio();show('');start(id,false)};
$('#bGo').onclick=()=>{cup=null;race(save.track)};
$('#bCup').onclick=()=>{cup={i:0,sc:[],pt:{}};race(TRACKS[0].id)};
$('#bNext').onclick=()=>{if(cup){if(cup.i===TRACKS.length-1)return menu();cup.i++;race(TRACKS[cup.i].id)}else race(G.def.id)};
$('#bHow').onclick=()=>show('how');$('#bHowX').onclick=()=>show('menu');
document.querySelectorAll('.toMenu').forEach(b=>b.onclick=menu);
function pause(v){if(state!=='race'||G.demo)return;paused=v;show(v?'pause':'');for(const x in inp)inp[x]=0}
$('#bPause').onclick=()=>pause(true);$('#bRes').onclick=()=>{audio();pause(false)};$('#bRe').onclick=()=>race(G.def.id);
document.querySelectorAll('.snd').forEach(b=>b.onclick=()=>{save.mute=!save.mute;persist();audio();if(master)master.gain.value=save.mute?0:.5;sndUI()});
const sndUI=()=>document.querySelectorAll('.snd').forEach(b=>b.textContent=save.mute?'Suara: mati':'Suara: nyala');sndUI();
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause(true);AC&&AC.suspend()}});
/* ---------- kontrol ---------- */
const drift=v=>{if(v&&!inp.d)inp.edge=1;if(!v&&inp.d)inp.rel=1;inp.d=v};
const KEY={ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r',ArrowDown:'b',KeyS:'b'};
addEventListener('keydown',e=>{if(e.repeat||state!=='race')return;if(e.code==='Escape'||e.code==='KeyP')return pause(!paused);if(paused)return;const k=KEY[e.code];if(k)inp[k]=1;else if(e.code==='Space'||e.code==='ShiftLeft')drift(1);else if(e.code==='Enter'||e.code==='KeyE'||e.code==='ArrowUp')inp.item=1;else return;e.preventDefault()});
addEventListener('keyup',e=>{const k=KEY[e.code];if(k)inp[k]=0;else if(e.code==='Space'||e.code==='ShiftLeft')drift(0)});
// satu area setir: jari boleh digeser dari kiri ke kanan tanpa diangkat
const sw=$('#steer');let sid=null;const sPos=e=>{const r=sw.getBoundingClientRect(),x=(e.clientX-r.left)/r.width;inp.l=x<.5?1:0;inp.r=x<.5?0:1;sw.dataset.d=inp.l?'l':'r'};const sEnd=e=>{if(e.pointerId===sid){sid=null;inp.l=inp.r=0;sw.dataset.d=''}};
sw.addEventListener('pointerdown',e=>{e.preventDefault();audio();sid=e.pointerId;try{sw.setPointerCapture(sid)}catch(_){}sPos(e)});sw.addEventListener('pointermove',e=>{if(e.pointerId===sid)sPos(e)});for(const v of['pointerup','pointercancel'])sw.addEventListener(v,sEnd);
const bd=$('#bDrift');bd.addEventListener('pointerdown',e=>{e.preventDefault();audio();try{bd.setPointerCapture(e.pointerId)}catch(_){}bd.classList.add('dn');drift(1)});for(const v of['pointerup','pointercancel'])bd.addEventListener(v,()=>{bd.classList.remove('dn');drift(0)});
$('#bItem').addEventListener('pointerdown',e=>{e.preventDefault();audio();if(state==='race')inp.item=1});
document.addEventListener('contextmenu',e=>e.preventDefault());document.addEventListener('gesturestart',e=>e.preventDefault());
/* ---------- putaran utama ---------- */
let last=0,acc=0,slowF=0,fN=0,fT=0;const DT=1/60;
const locked=()=>{const l=document.getElementById('gsLock');return !!l&&l.style.display==='flex'};
function frame(t){requestAnimationFrame(frame);const dt=Math.min(.1,(t-last)/1000||0);last=t;if(!G)return;
  if(locked()&&state==='race'&&!paused&&!G.demo)pause(true);
  if(!paused&&state!=='off'&&!locked()){acc+=dt;let n=0;while(acc>=DT&&n++<6){step(DT);acc-=DT}if(n>=6)acc=0;draw(dt);if(!G.demo)hud();
    // turunkan resolusi kalau perangkat berat
    fT+=dt;fN++;if(fT>2){const f=fN/fT;fT=fN=0;if(f<45&&pr>1&&!document.hidden){if(++slowF>=2){pr=Math.max(1,pr-.25);fit();slowF=0}}else slowF=0}}
  else if(eng){engG.gain.value=0;scrG.gain.value=0}music()}
window.RaceAgain={get G(){return G},get state(){return state},step,draw,hud,inp,drift,save,start};
(async()=>{try{await Promise.race([Promise.all([document.fonts.load("40px 'Lilita One'"),document.fonts.load("800 16px Nunito")]),new Promise(r=>setTimeout(r,2500))])}catch(e){}makeThumbs();menu();$('#load').remove();requestAnimationFrame(frame)})();
