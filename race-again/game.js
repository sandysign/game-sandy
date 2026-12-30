import * as T from './lib/engine.min.js';
import {TRACKS,RACERS} from './tracks.js';
import {W,WALL,N,rng,buildWorld,buildKart,texCache} from './world.js';
import {envOf,smokeTex,glowTex,g,merge,ball,cyl,cone,cap,rbox,tube,std,dress,canvas,tex} from './look.js';
import {Net,MAXP} from './net.js';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const $=s=>document.querySelector(s),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);
const LAPS=3,VMAX=37,DIFF={mudah:{n:'Mudah',s:.87,sk:.55},sedang:{n:'Sedang',s:.95,sk:.8},sulit:{n:'Sulit',s:1.0,sk:1}};
const PTS=[10,8,6,5,4,3,2,1];
const ITEMS={turbo:{n:'Turbo',i:'🚀'},roket:{n:'Roket',i:'🎯'},bom:{n:'Bom',i:'💣'},lem:{n:'Lem',i:'🟢'},perisai:{n:'Perisai',i:'🛡️'},petir:{n:'Petir',i:'⚡'}};
/* ---------- simpanan ---------- */
const SK='raceagain.v1';let save={racer:'rubi',track:'pantai',diff:'mudah',mute:false,best:{},cups:0,name:''};
try{save={...save,...JSON.parse(localStorage.getItem(SK)||'{}')}}catch(e){}
if(!RACERS.some(r=>r.id===save.racer))save.racer='rubi';if(!TRACKS.some(t=>t.id===save.track))save.track='pantai';if(!DIFF[save.diff])save.diff='mudah';
const persist=()=>{try{localStorage.setItem(SK,JSON.stringify(save))}catch(e){}};
/* ---------- suara: musik rekaman instrumen, efek dari ZzFX ---------- */
let AC,master,musG,sfxG,eng=[],engG,engF,scrG,cur=null;const LOOP={menu:68.5714,pantai:49.2308,gurun:46.8293,salju:48},bufs={};
function audio(){
  try{if(!AC){AC=new (window.AudioContext||window.webkitAudioContext)();master=AC.createDynamicsCompressor();const out=AC.createGain();out.gain.value=save.mute?0:1;master.out=out;master.connect(out).connect(AC.destination);
    musG=AC.createGain();musG.gain.value=.4;musG.connect(master);sfxG=AC.createGain();sfxG.gain.value=.55;sfxG.connect(master);
    engF=AC.createBiquadFilter();engF.type='lowpass';engF.frequency.value=420;engF.Q.value=2;engG=AC.createGain();engG.gain.value=0;const sh=AC.createWaveShaper(),cv=new Float32Array(257);for(let i=0;i<257;i++){const x=i/128-1;cv[i]=Math.tanh(x*2.6)}sh.curve=cv;engF.connect(sh).connect(engG).connect(master);
    for(const[t,m,v]of[['sawtooth',1,.5],['sawtooth',1.012,.4],['square',.5,.35]]){const o=AC.createOscillator(),q=AC.createGain();o.type=t;q.gain.value=v;o.connect(q).connect(engF);o.start();eng.push([o,m])}
    const b=AC.createBuffer(1,AC.sampleRate,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;const s=AC.createBufferSource();s.buffer=b;s.loop=true;const bp=AC.createBiquadFilter();bp.type='bandpass';bp.frequency.value=2100;bp.Q.value=3;scrG=AC.createGain();scrG.gain.value=0;s.connect(bp).connect(scrG).connect(master);s.start()}
  if(AC.state!=='running')AC.resume();if(want)song(want)}catch(e){console.warn(e)}}
let want='menu';
async function song(n){want=n;if(!AC||cur?.n===n)return;const old=cur;cur={n};const me=cur;
  if(old?.g){old.g.gain.setTargetAtTime(0,AC.currentTime,.25);old.s.stop(AC.currentTime+1.4)}
  try{if(!bufs[n]){const r=await fetch(`music/${n}.mp3`);const ab=await r.arrayBuffer();bufs[n]=await new Promise((y,x)=>AC.decodeAudioData(ab,y,x))}}catch(e){if(cur===me)cur=null;return}
  if(cur!==me)return;const s=AC.createBufferSource(),v=AC.createGain();s.buffer=bufs[n];s.loop=true;s.loopStart=.5;s.loopEnd=.5+LOOP[n];s.connect(v).connect(musG);v.gain.value=1;s.start(0,.5);me.s=s;me.g=v}
const Z={};function zz(id,p,v=1){if(!AC||save.mute)return;try{if(!Z[id]){const d=T.ZZFX.buildSamples(...p);const b=AC.createBuffer(1,d.length,T.ZZFX.sampleRate||44100);b.getChannelData(0).set(d);Z[id]=b}const s=AC.createBufferSource(),q=AC.createGain();s.buffer=Z[id];q.gain.value=v;s.connect(q).connect(sfxG);s.start()}catch(e){}}
const sfx={beep:()=>zz('beep',[1,0,330,.01,.12,.18,1,1.4],.7),go:()=>zz('go',[1,0,660,.02,.3,.4,1,1.4,,,,,,.1],.8),boost:l=>zz('boost'+l,[1.2,.02,90+l*35,.05,.25,.45,2,2.2,5+l,.2,,,,.9,,,.05,.7,.1],.9),box:()=>zz('box',[1,.03,240,.01,.05,.22,4,2.4,-4,,,,,1.6,,.3],.9),star:()=>zz('star',[.7,0,988,.01,.05,.22,0,1.6,,,494,.06],.6),hit:()=>zz('hit',[1.6,.05,130,.01,.12,.55,4,2.6,-1,,,,,1.8,,.7,.1,.6,.1],1),boom:()=>zz('boom',[1.8,.05,60,.02,.2,.8,4,2.8,,-.3,,,,1.4,,.9,.1,.5,.2],.9),use:()=>zz('use',[1,.02,300,.02,.08,.2,2,1.8,9],.8),fail:()=>zz('fail',[1,.02,150,.03,.1,.3,3,.7,-3],.7),bump:()=>zz('bump',[1,.04,95,.01,.04,.16,4,1.8,,,,,,.8],.7),lap:()=>zz('lap',[1,0,523,.02,.18,.35,1,1.8,,,262,.08],.7),win:()=>zz('win',[1.2,0,523,.03,.5,.7,1,1.8,,,262,.1,.12],.8)};
function engine(){if(!AC)return;const k=G&&G.me,t=AC.currentTime,on=state==='race'&&!paused&&G&&!G.demo&&!document.hidden,rv=k?clamp(k.sp/VMAX,0,1.4):0,f=46+rv*86+(k&&k.bo>0?26:0)+(k&&k.air>.1?18:0);
  for(const[o,m]of eng)o.frequency.setTargetAtTime(f*m*(1+Math.sin(t*31)*.012),t,.06);engF.frequency.setTargetAtTime(260+rv*620+(k&&k.bo>0?600:0),t,.08);engG.gain.setTargetAtTime(on?.045+.03*rv:0,t,.06);scrG.gain.setTargetAtTime(on&&k.dr&&k.air<.1?.055:0,t,.05);
  if(cur?.s){const r=on&&k.lap>=LAPS-1&&!k.done?1.07:1;cur.s.playbackRate.setTargetAtTime(r,t,.3)}musG.gain.setTargetAtTime(paused?.16:G&&G.demo?.42:.36,t,.15)}
/* ---------- grafis ---------- */
const coarse=matchMedia('(pointer:coarse)').matches,qs=new URLSearchParams(location.search);
const rd=new T.WebGLRenderer({canvas:$('#cv'),antialias:false,powerPreference:'high-performance',stencil:false});rd.shadowMap.enabled=true;rd.shadowMap.type=T.PCFShadowMap;
let lite=coarse||qs.has('lite'),fx=!qs.has('nofx'),pr=Math.min(devicePixelRatio||1,coarse?1.6:1.75),comp=null,rpass=null;
const cam=new T.PerspectiveCamera(65,1,.3,1100);const envs={};
function fit(){const w=innerWidth,h=innerHeight;rd.setPixelRatio(pr);rd.setSize(w,h,false);if(comp)comp.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
function setupFx(){if(comp){comp.dispose();comp=null}rd.toneMapping=fx?T.NoToneMapping:T.ACESFilmicToneMapping;if(!fx)return;comp=new T.EffectComposer(rd,{frameBufferType:T.HalfFloatType,multisampling:0});rpass=new T.RenderPass(G.w.sc,cam);comp.addPass(rpass);
  const e=[new T.BloomEffect({luminanceThreshold:.95,luminanceSmoothing:.2,intensity:.95,mipmapBlur:true,levels:lite?5:7}),new T.HueSaturationEffect({saturation:.15}),new T.VignetteEffect({darkness:.42,offset:.28}),new T.ToneMappingEffect({mode:T.ToneMappingMode.ACES_FILMIC})];e.push(new T.SMAAEffect({preset:lite?T.SMAAPreset.LOW:T.SMAAPreset.MEDIUM}));comp.addPass(new T.EffectPass(cam,...e))}
addEventListener('resize',fit);
/* ---------- partikel, bekas roda ---------- */
class Parts{constructor(sc,n,map,add){this.n=n;this.i=0;this.p=Array.from({length:n},()=>({l:0}));const q=new T.BufferGeometry();this.a=new Float32Array(n*3);this.c=new Float32Array(n*4);this.s=new Float32Array(n);q.setAttribute('position',new T.BufferAttribute(this.a,3).setUsage(T.DynamicDrawUsage));q.setAttribute('c',new T.BufferAttribute(this.c,4).setUsage(T.DynamicDrawUsage));q.setAttribute('s',new T.BufferAttribute(this.s,1).setUsage(T.DynamicDrawUsage));this.q=q;this.add=add;
  this.m=new T.Points(q,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:add?T.AdditiveBlending:1,uniforms:{m:{value:map},h:{value:600}},vertexShader:'attribute vec4 c;attribute float s;varying vec4 v;uniform float h;void main(){v=c;vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=s*h/-p.z;gl_Position=projectionMatrix*p;}',fragmentShader:'uniform sampler2D m;varying vec4 v;void main(){vec4 t=texture2D(m,gl_PointCoord);gl_FragColor=vec4(v.rgb,t.a*v.a);}'}));this.m.frustumCulled=false;sc.add(this.m)}
 put(x,y,z,col,sp,l,s){const p=this.p[this.i++%this.n];pc.set(col);Object.assign(p,{x,y,z,vx:rnd(-sp,sp),vy:rnd(sp*1.2),vz:rnd(-sp,sp),l,m:l,s,r:pc.r,g:pc.g,b:pc.b})}
 step(dt){const k=this.add?2.2:1;for(let i=0;i<this.n;i++){const p=this.p[i];if(p.l<=0){this.s[i]=0;continue}p.l-=dt;const u=Math.max(0,p.l/p.m);p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.vy-=(this.add?7:-1)*dt;p.vx*=1-dt*2;p.vz*=1-dt*2;this.a[i*3]=p.x;this.a[i*3+1]=p.y;this.a[i*3+2]=p.z;this.c[i*4]=p.r*k;this.c[i*4+1]=p.g*k;this.c[i*4+2]=p.b*k;this.c[i*4+3]=this.add?u:u*.6;this.s[i]=p.s*(this.add?.3+.7*u:1.5-u*.8)}
  this.m.material.uniforms.h.value=rd.domElement.height*.8;for(const a of['position','c','s'])this.q.attributes[a].needsUpdate=true}}
const pc=new T.Color();let SM,FR,SK2,ski=0;const sTex=smokeTex(),gTex=glowTex();
const puff=(x,y,z,c,n=1,sp=2,l=.4,s=1)=>{for(let i=0;i<n;i++)SM.put(x,y,z,c,sp*.5,l*1.5,s*1.1)},fire=(x,y,z,c,n=1,sp=3,l=.4,s=1)=>{for(let i=0;i<n;i++)FR.put(x,y,z,c,sp,l*rnd(.7,1.3),s*.6)};
const boom=(x,y,z)=>{fire(x,y,z,0xff7a1a,26,11,.6,2.6);fire(x,y,z,0xffe070,12,6,.4,3);puff(x,y+.5,z,0x6a5f66,9,5,.9,4);const d=Math.hypot(x-G.me.x,z-G.me.z);if(d<45&&!G.demo){sfx.boom();G.shake=Math.max(G.shake,.35*(1-d/45))}},crate=(x,y,z)=>{fire(x,y,z,0xffc040,14,8,.5,1.2);puff(x,y,z,0xd9a066,7,5,.5,1.6)};
const mm=new T.Matrix4(),mq=new T.Quaternion(),mv=new T.Vector3(),ms=new T.Vector3(1,1,1),UP=new T.Vector3(0,1,0);
function skid(k){for(const o of[-1.25,1.25]){mv.set(k.x-Math.sin(k.h)*1.1-Math.cos(k.h)*o,k.y+.14,k.z-Math.cos(k.h)*1.1+Math.sin(k.h)*o);SK2.setMatrixAt(ski++%400,mm.compose(mv,mq.setFromAxisAngle(UP,k.mv),ms))}SK2.instanceMatrix.needsUpdate=true}
/* ---------- benda balapan ---------- */
let OBJ=null;
function objs(){if(OBJ)return OBJ;const keep=m=>{m.userData.keep=1;return m},mat=keep(dress(new T.MeshPhysicalMaterial({vertexColors:true,roughness:.35,clearcoat:.8}),{scale:4,amt:.08,rim:.5}));
  const pl=tex(canvas(256,256,q=>{q.fillStyle='#b9793a';q.fillRect(0,0,256,256);for(let i=0;i<4;i++){q.fillStyle=['#c98a46','#b3712f','#d0954f','#bd7d3b'][i];q.fillRect(0,i*64+2,256,60);for(let j=0;j<9;j++){q.fillStyle='#6d3f1a38';q.fillRect(Math.random()*200,i*64+8+Math.random()*46,30+Math.random()*90,3)}}q.strokeStyle='#7a4519';q.lineWidth=30;q.strokeRect(12,12,232,232);q.strokeStyle='#e0a55c';q.lineWidth=5;q.strokeRect(6,6,244,244);q.strokeRect(29,29,198,198);q.fillStyle='#f5d27a';for(const x of[16,240])for(const y of[16,240]){q.beginPath();q.arc(x,y,7,0,7);q.fill()}q.font="190px 'Lilita One',sans-serif";q.textAlign='center';q.textBaseline='middle';q.lineWidth=22;q.lineJoin='round';q.strokeStyle='#3a1a08';q.strokeText('?',128,136);q.fillStyle='#ffe14a';q.fillText('?',128,136)}));
  const st=new T.Shape();for(let i=0;i<10;i++){const a=i/10*6.283+Math.PI/2,r=i%2?.42:.95;st[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}
  return OBJ={mat,crate:[new T.RoundedBoxGeometry(2,2,2,3,.16),keep(new T.MeshStandardMaterial({map:pl,roughness:.7,emissive:0xffa030,emissiveIntensity:.12}))],star:[new T.ExtrudeGeometry(st,{depth:.22,bevelEnabled:true,bevelSize:.12,bevelThickness:.14,bevelSegments:4}).center(),keep(new T.MeshStandardMaterial({color:0xffc21a,metalness:.75,roughness:.22,emissive:0xff9a00,emissiveIntensity:.55}))],
   roket:[merge([g(cap(.34,1.1,14),0xe8323f,0,0,0,{rx:Math.PI/2}),g(cone(.36,.7,14),0xfff4e0,0,0,1.15,{rx:Math.PI/2}),g(ball(.2,.24,.1),0xffffff,.16,.28,.62),g(ball(.2,.24,.1),0xffffff,-.16,.28,.62),g(ball(.09),0x111111,.15,.3,.72),g(ball(.09),0x111111,-.15,.3,.72),...[0,1,2,3].map(i=>g(rbox(.08,.6,.6,.03,1),0xffc21a,Math.cos(i*1.57+.78)*.42,Math.sin(i*1.57+.78)*.42,-.7,{rz:i*1.57-.78})),g(cyl(.24,.32,.3,12),0x4a4656,0,0,-1.05,{rx:Math.PI/2})]),mat],
   bom:[merge([g(ball(1,1,1,24),0x25222f),g(cyl(.32,.36,.3,14),0x8d94a6,0,1,0),g(tube([[0,1.1,0],[.1,1.5,.1],[.4,1.7,.1]],.07,8),0xe0c08a),g(ball(.2),0xffa020,.45,1.72,.1),g(new T.TorusGeometry(1.01,.09,8,30),0xe8323f)]),mat],
   lem:[merge([g(ball(1.7,.2,1.5,22),0x3fc22c,0,0,0,{top:0x9dff5a}),g(ball(.75,.38,.7),0x5fe040,.35,.1,.2,{top:0xc8ff8a}),g(ball(.4,.3,.4),0x5fe040,-.8,.08,-.3,{top:0xc8ff8a}),g(ball(.17),0xffffff,.2,.45,.55),g(ball(.17),0xffffff,.6,.45,.5),g(ball(.08),0x111111,.2,.5,.69),g(ball(.08),0x111111,.6,.5,.64)]),mat]}}
const mk=n=>{const[a,b]=objs()[n],m=new T.Mesh(a,b);m.castShadow=true;G.w.sc.add(m);return m};
/* ---------- balapan ---------- */
let G=null,state='menu',paused=false,cup=null,NET=null;
const inp={l:0,r:0,d:0,b:0,edge:0,rel:0,item:0};
function dispose(w){if(!w)return;const kg=OBJ?Object.values(OBJ).flat():[];const keepT=new Set(Object.values(texCache).flatMap(o=>[o.map,o.n]));w.sc.traverse(o=>{if(o.geometry&&!kg.includes(o.geometry))o.geometry.dispose();if(o.isInstancedMesh)o.dispose();if(o.material&&!o.material.userData.keep){const m=o.material;if(m.map&&!keepT.has(m.map))m.map.dispose();m.dispose()}});w.sun.shadow.map?.dispose()}
const at=(i)=>G.S[((Math.floor(i)%N)+N)%N];
function tag(t,c){const s=new T.Sprite(new T.SpriteMaterial({map:tex(canvas(256,64,q=>{q.font="40px 'Lilita One',sans-serif";q.textAlign='center';q.textBaseline='middle';q.lineWidth=11;q.lineJoin='round';q.strokeStyle='#1d1a2e';q.strokeText(t,128,34);q.fillStyle=c;q.fillText(t,128,34)})),depthWrite:false,fog:false}));s.scale.set(4.4,1.1,1);s.position.y=4.5;return s}
// net: {order:[{racer,own,name}],seed,at}. own = id pemain pemilik, null = komputer (dijalankan pembuat ruangan)
function start(trackId,demo,net){
  dispose(G&&G.w);const def=TRACKS.find(t=>t.id===trackId),env=envs[def.id]||(envs[def.id]=envOf(rd,def)),w=buildWorld(def,true,env.texture,lite),R=rng(net?net.seed:Math.random()*1e9|0),rr=(a,b)=>a+R()*(b-a);
  G={def,w,S:w.S,seg:w.seg,t:-3.6,karts:[],boxes:[],stars:[],shots:[],traps:[],pads:[],cnt:4,fin:0,demo,shake:0,net,sn:0};
  SM=new Parts(w.sc,260,sTex,false);FR=new Parts(w.sc,320,gTex,true);SK2=new T.InstancedMesh(new T.PlaneGeometry(.42,1.5).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0x120c10,transparent:true,opacity:.34,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3}),400);SK2.frustumCulled=false;mm.makeScale(0,0,0);for(let i=0;i<400;i++)SK2.setMatrixAt(i,mm);w.sc.add(SK2);
  let order;if(net)order=net.order;else{const mine=RACERS.find(r=>r.id===save.racer);order=[...RACERS.filter(r=>r!==mine).sort(()=>Math.random()-.5).map(r=>({racer:r.id})),{racer:mine.id,own:demo?null:'me'}]}
  const D=DIFF[net?net.diff:save.diff];
  order.forEach((o,i)=>{const r=RACERS.find(x=>x.id===o.racer)||RACERS[0],v=buildKart(r);w.sc.add(v.g);const back=5+i*2.2,s=at(N-back),lat=i%2?4:-4,me=net?o.own===NET.id:o.own==='me';
    if(net&&o.own&&!me)v.g.add(tag(o.name,'#ffd23c'));
    G.karts.push({i,r,v,me,own:o.own||null,name:net&&o.own?o.name:'',rem:!!net&&!me&&!(o.own===null&&NET.isHost),x:s.x+s.rx*lat,z:s.z+s.rz*lat,y:s.y,vy:0,air:0,h:s.h,mv:s.h,sp:0,idx:Math.floor(N-back),prog:-back,fp:-back,lap:0,lat,dr:0,ch:0,chain:0,grace:0,bo:0,bp:0,spin:0,inv:0,slow:0,stars:0,item:null,roll:0,shield:0,steer:0,vis:0,off:0,lane:rnd(-5,5),laneT:0,useT:0,sk:D.s*(.965+.05*rnd()),lapT:0,best:0,done:0,wheel:0,a:{p:0,pv:0,r:0,rv:0,y:0,yv:0,e:0,ev:0,sp:0,ac:0,w:0}})});
  G.me=G.karts.find(k=>k.me)||G.karts[G.karts.length-1];
  const add=n=>{const m=mk(n);return m};
  for(const f of[.12,.36,.6,.84])for(const o of[-6,-2,2,6]){const s=at(f*N),m=add('crate');m.position.set(s.x+s.rx*o,s.y+1.7,s.z+s.rz*o);G.boxes.push({m,x:m.position.x,z:m.position.z,y:s.y+1.7,h:s.h,off:0})}
  for(const f of[.05,.2,.28,.45,.53,.7,.78,.93]){const o=rr(-5,5);for(let j=0;j<5;j++){const s=at(f*N+j*3),m=add('star');m.position.set(s.x+s.rx*o,s.y+1.4,s.z+s.rz*o);G.stars.push({m,x:m.position.x,z:m.position.z,off:0})}}
  G.pt=tex(canvas(128,128,p=>{p.fillStyle='#ff5a14';p.fillRect(0,0,128,128);p.fillStyle='#ffe94d';for(const y of[-20,44,108]){p.beginPath();p.moveTo(8,y+52);p.lineTo(64,y);p.lineTo(120,y+52);p.lineTo(120,y+26);p.lineTo(64,y-26);p.lineTo(8,y+26);p.fill()}}),1);
  const pm=new T.MeshStandardMaterial({map:G.pt,emissive:0xffffff,emissiveMap:G.pt,emissiveIntensity:.9,roughness:.4}),fm=new T.Mesh(merge([g(rbox(6.8,.5,.4,.14,2),0xf0b63a,0,.05,2.7),g(rbox(6.8,.5,.4,.14,2),0xf0b63a,0,.05,-2.7),g(rbox(.4,.5,5.8,.14,2),0xf0b63a,3.2,.05,0),g(rbox(.4,.5,5.8,.14,2),0xf0b63a,-3.2,.05,0)]),objs().mat);
  const cand=[];for(let i=25;i<N-25;i+=6){let m=0;for(let j=-6;j<22;j++)m=Math.max(m,Math.abs(at(i+j).curve));cand.push([m,i])}cand.sort((a,b)=>a[0]-b[0]);const used=[];
  for(const[,i]of cand){if(used.length>=(def.id==='gurun'?5:3))break;if(used.some(u=>Math.abs(u-i)<70))continue;used.push(i);const s=at(i),o=rr(-3.5,3.5),jump=used.length!==2,q=new T.Group();q.add(new T.Mesh(new T.BoxGeometry(6.2,.3,5.2),pm),fm.clone());q.position.set(s.x+s.rx*o,s.y+(jump?.6:.02),s.z+s.rz*o);q.rotation.order='YXZ';q.rotation.y=s.h;if(jump)q.rotation.x=-.2;w.sc.add(q);G.pads.push({x:q.position.x,z:q.position.z,jump})}
  camS=null;state='race';paused=false;miniBase();hudReset();if(comp)rpass.mainScene=w.sc,comp.setMainScene(w.sc);else setupFx();fit();song(demo?'menu':def.id);
}
function hurt(k,big=1){if(k.rem)return !(k.shield>0||k.inv>0||k.done);if(k.inv>0||k.done)return false;if(k.shield>0){k.shield=0;k.inv=.8;fire(k.x,k.y+1.4,k.z,0x7fe8ff,18,8,.4,1.4);return false}k.spin=big?1.15:.7;k.inv=2.4;k.dr=0;k.ch=0;k.bo=0;k.stars=Math.max(0,k.stars-3);fire(k.x,k.y+1,k.z,0xffb020,18,8,.6,1.4);if(k.me){sfx.hit();G.shake=.5}return true}
function boost(k,t,p){k.bo=k.bo*.5+t;k.bp=p;if(k.me)sfx.boost(Math.min(3,k.chain||1))}
const rankOf=k=>k.rank||1;
function pickItem(k){const r=rankOf(k),x=Math.random();if(r<=2)return x<.4?'lem':x<.75?'perisai':'bom';if(r<=5)return x<.35?'roket':x<.65?'turbo':x<.85?'bom':'perisai';return x<.45?'turbo':x<.8?'roket':'petir'}
function use(k){const it=k.item;if(!it||k.spin>0)return;k.item=null;if(k.me)sfx.use();const big=k.stars>=10;
  if(it==='turbo'){boost(k,big?2.2:1.6,1.34);return}if(it==='perisai'){k.shield=big?9:6;return}
  const s=at(k.idx),tgt=it==='roket'?G.karts.filter(o=>o!==k&&!o.done&&o.prog>k.prog).sort((a,b)=>a.prog-b.prog)[0]:null;
  const m={k:'it',it,i:k.i,x:k.x-Math.sin(k.h)*4.4,y:s.y+.25,z:k.z-Math.cos(k.h)*4.4,p:k.prog+4,lat:k.lat,tg:tgt?tgt.i:-1};if(G.net&&NET)NET.send({...m,t:G.t,g:G.net.g});spawn(m)}
function spawn(m,late=0){const k=G.karts[m.i];if(!k)return;const it=m.it;
  if(it==='petir'){for(const o of G.karts)if(o!==k&&o.prog>m.p-4&&!o.done){fire(o.x,o.y+3,o.z,0x9fe8ff,16,7,.5,1.6);if(hurt(o,0))o.slow=2.5}flash('⚡ Petir!');sfx.boom();G.bolt=.25;return}
  if(it==='lem'){const q=mk('lem');q.position.set(m.x,m.y,m.z);G.traps.push({m:q,x:m.x,z:m.z,by:k,arm:.7,life:40});return}
  const r=it==='roket';G.shots.push({m:mk(it),k:it,by:k,tgt:m.tg>=0?G.karts[m.tg]:null,p:m.p+late*(r?58:52)/G.seg,lat:m.lat,sp:r?58:52,life:r?5:2.4})}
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
  if(auto&&!k.done){const gap=k.prog-lead();max*=k.sk*clamp(1-gap*.0009,.9,1.09)}
  if(k.done)max*=.6;const off=Math.abs(k.lat)>W+.6;k.off=off;if(off&&k.bo<=0)max*=.6;if(k.slow>0)max*=.6;if(k.bo>0)max*=k.bp;if(brake)max=-8;
  if(!go)max=0;
  if(k.spin>0){k.spin-=dt;k.sp*=Math.exp(-dt*2.6);k.dr=0}
  else if(k.sp<max)k.sp=Math.min(max,k.sp+(k.bo>0?60:19*k.r.ac*(1.25-.75*Math.max(0,k.sp)/VMAX))*dt);
  else k.sp=Math.max(max,k.sp-(off?34:brake?40:14)*dt);
  // drift: tahan saat belok, lepas saat merah, tekan lagi untuk merangkai sampai 3x
  if(k.dr&&dRel){if(k.ch>=.55&&k.ch<=1){k.chain++;boost(k,.55+.3*k.chain,1.2+.05*k.chain);fire(k.x-Math.sin(k.h)*2.4,k.y+1.1,k.z-Math.cos(k.h)*2.4,[0x49b6ff,0xff8a1f,0xc45cff][k.chain-1],16,6,.5,1.9);if(k.me){flash(['','TURBO!','TURBO GANDA!','TURBO MAKSIMAL!'][k.chain]);buzz(20)}}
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
  const lim=WALL-.9;if(Math.abs(k.lat)>lim){const sg=Math.sign(k.lat),o=Math.abs(k.lat)-lim;k.x-=c.rx*sg*o;k.z-=c.rz*sg*o;k.lat=sg*lim;const into=wrap(k.h-c.h)*-sg;if(into>0){k.h=wrap(k.h+sg*Math.min(into,dt*4.5));k.mv=k.h;if(k.sp>18)k.sp-=38*dt;if(k.me&&k.sp>20&&Math.random()<.2)fire(k.x+c.rx*sg,k.y+.6,k.z+c.rz*sg,0xffc060,3,5,.3,.6)}}
  const gy=lerp(c.y,n.y,clamp(al/G.seg,0,1))-(Math.abs(k.lat)>W?(Math.abs(k.lat)-W)*.2:0);
  if(k.y>gy+.02||k.vy>0){k.vy-=24*dt;k.y+=k.vy*dt;k.air+=dt;if(k.y<=gy){k.y=gy;k.land=Math.min(1,-k.vy/12);k.vy=0;if(k.air>.55){puff(k.x,k.y+.3,k.z,0xfff2d0,8,4,.4,1.4);if(!k.done&&k.spin<=0){boost(k,.6,1.18);if(k.me)flash('LOMPAT!')}}k.air=0}}else k.y=gy;
  if(off&&ground&&k.sp>12&&Math.random()<.4)puff(k.x-Math.sin(k.h)*1.6,k.y+.2,k.z-Math.cos(k.h)*1.6,G.def.ground,1,2.5,.45,1.5);
  // putaran
  if(!k.done&&k.prog>=N*(k.lap+1)&&p0<k.prog){k.lap++;const lt=G.t-k.lapT;k.lapT=G.t;k.best=k.best?Math.min(k.best,lt):lt;
    if(k.lap>=LAPS){k.done=G.t;k.place=++G.fin;if(NET&&G.net)NET.send({k:'fin',i:k.i,t:G.t,g:G.net.g});if(k.me)finish()}else if(k.me){sfx.lap();flash(k.lap===LAPS-1?'PUTARAN TERAKHIR!':'Putaran '+(k.lap+1))}}
  if(k.roll>0){k.roll-=dt;if(k.roll<=0){k.item=pickItem(k);k.useT=rnd(.8,3)}}
}
const lead=()=>{let m=-1e9;for(const k of G.karts)if((k.me||k.own)&&!k.done)m=Math.max(m,k.prog);return m<-1e8?G.me.prog:m};
// kart milik perangkat lain: dilanjutkan dari kabar terakhir supaya tetap mulus
function stepRemote(k,dt){const n=k.net;for(const t of['inv','spin','shield','bo'])k[t]=Math.max(0,k[t]-dt);if(!n)return;const age=clamp(G.t-n.t,0,.6),h=wrap(n.h-n.w*Math.min(age,.25)),tx=n.x+Math.sin(n.h)*n.sp*age,tz=n.z+Math.cos(n.h)*n.sp*age;
  k.x+=Math.sin(n.h)*n.sp*dt;k.z+=Math.cos(n.h)*n.sp*dt;const d=Math.hypot(tx-k.x,tz-k.z),f=d>14?1:1-Math.exp(-dt*9);k.x=lerp(k.x,tx,f);k.z=lerp(k.z,tz,f);k.h=wrap(k.h+wrap(h-k.h)*(1-Math.exp(-dt*11)));k.mv=k.h;k.sp=n.sp;k.steer=lerp(k.steer,n.st,.2);
  k.fp=n.fp+n.sp*age/G.seg;k.prog=Math.round(k.fp);k.idx=((k.prog%N)+N)%N;const c=G.S[k.idx];k.lat=(k.x-c.x)*c.rx+(k.z-c.z)*c.rz;const air=n.y>c.y+.5;const oy=k.y;k.y=lerp(k.y,air?n.y:Math.max(c.y-1,n.y+(c.y-at(Math.round(n.fp)).y)),1-Math.exp(-dt*14));if(k.air>.2&&!air)k.land=.6;k.air=air?k.air+dt:0;k.vy=air?(k.y-oy)/dt:0;
  k.lap=clamp(Math.floor(k.prog/N),0,LAPS-1);k.dr=n.dr;k.off=Math.abs(k.lat)>W+.6;
  if(k.dr&&Math.random()<.6)for(const o of[-1.2,1.2])fire(k.x-Math.sin(k.h)*1.2-Math.cos(k.h)*o,k.y+.2,k.z-Math.cos(k.h)*1.2+Math.sin(k.h)*o,0x59b8ff,1,3,.28,.75)}
function step(dt){
  G.t+=dt;const go=G.t>=0;
  const c=Math.ceil(-G.t);if(c<G.cnt&&c>=0&&c<=3){G.cnt=c;if(!G.demo){if(c>0){big(c);sfx.beep()}else{big('AYO!');sfx.go()}}}
  if(!G.demo&&inp.edge&&!G.started){if(Math.abs(G.t)<.35){G.started=1;G.pend=1}else if(G.t<-.35&&G.t>-3)G.started=1}
  if(go&&G.pend){G.pend=0;boost(G.me,1.1,1.25);flash('START SEMPURNA!')}
  for(const k of G.karts)k.rem?stepRemote(k,dt):stepKart(k,dt,go);
  inp.edge=inp.rel=inp.item=0;
  const K=G.karts;
  for(let i=0;i<8;i++)for(let j=i+1;j<8;j++){const a=K[i],b=K[j],dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);if(d<2.7&&d>.01&&Math.abs(a.y-b.y)<2){const p=(2.7-d)/2,nx=dx/d,nz=dz/d;if(!a.rem){a.x-=nx*p;a.z-=nz*p}if(!b.rem){b.x+=nx*p;b.z+=nz*p}if((a.me||b.me)&&p>.12&&!G.bump){G.bump=.5;sfx.bump();fire((a.x+b.x)/2,a.y+.8,(a.z+b.z)/2,0xffd060,6,5,.3,.7)}if(a.shield>0&&b.shield<=0)hurt(b,0);else if(b.shield>0&&a.shield<=0)hurt(a,0)}}
  [...K].sort((a,b)=>a.done&&b.done?a.done-b.done:a.done?-1:b.done?1:b.fp-a.fp).forEach((k,i)=>k.rank=i+1);
  for(const b of G.boxes){if(b.off>0){b.off-=dt;b.m.visible=b.off<=0;continue}for(const k of K)if((k.x-b.x)**2+(k.z-b.z)**2<5.5){b.off=4;b.m.visible=false;crate(b.x,k.y+1.6,b.z);if(!k.rem&&!k.item&&k.roll<=0){k.roll=k.me?1:.6;if(k.me)sfx.box()}break}}
  for(const b of G.stars){if(b.off>0){b.off-=dt;b.m.visible=b.off<=0;continue}for(const k of K)if((k.x-b.x)**2+(k.z-b.z)**2<3.6){b.off=9;b.m.visible=false;if(k.stars<10)k.stars++;if(k.me){sfx.star();fire(b.x,k.y+1.2,b.z,0xffd23c,7,4,.4,.9)}break}}
  for(const p of G.pads)for(const k of K)if(!k.rem&&(k.x-p.x)**2+(k.z-p.z)**2<9.5&&k.sp>8&&k.y<at(k.idx).y+1){if(p.jump){if(k.vy<=0){k.vy=10.5;k.y+=.05}}else if(k.bo<.5)boost(k,1,1.25)}
  G.traps=G.traps.filter(t=>{t.arm-=dt;t.life-=dt;let hit=t.life<0;for(const k of K)if(!hit&&!(k===t.by&&t.arm>0)&&(k.x-t.x)**2+(k.z-t.z)**2<4.6&&k.y<t.m.position.y+1){hurt(k);hit=true}if(hit)G.w.sc.remove(t.m);return !hit});
  G.shots=G.shots.filter(s=>{s.life-=dt;s.p+=s.sp*dt/G.seg;let dead=s.life<0;if(s.tgt&&s.tgt.done)s.tgt=null;if(s.tgt&&s.tgt.prog-s.p<25)s.lat=lerp(s.lat,s.tgt.lat,1-Math.exp(-dt*6));else s.lat=lerp(s.lat,clamp(s.lat,-6,6),dt*3);
    const i=Math.floor(s.p),f=s.p-i,a=at(i),b=at(i+1),x=lerp(a.x,b.x,f)+a.rx*s.lat,y=lerp(a.y,b.y,f)+1,z=lerp(a.z,b.z,f)+a.rz*s.lat;s.m.position.set(x,y,z);s.m.rotation.y=a.h;s.m.rotation.order='YXZ';if(s.k==='roket')fire(x-a.tx,y,z-a.tz,0xff8a1f,2,1.4,.3,1.3);puff(x-a.tx,y,z-a.tz,0xffffff,1,.8,.6,1.5);if(s.k==='bom')s.m.rotation.x=s.p*3;
    for(const k of K)if(!dead&&k!==s.by&&(k.x-x)**2+(k.z-z)**2<(s.k==='bom'?9:5)){dead=true;if(hurt(k)&&s.by.me)flash('Kena '+k.r.name+'!')}
    if(dead){boom(x,y,z);G.w.sc.remove(s.m)}return !dead});
  G.shake=Math.max(0,G.shake-dt);G.bump=Math.max(0,(G.bump||0)-dt);if(G.net)sendState();
}
/* ---------- gambar ---------- */
let camS=null;const cv3=new T.Vector3();
function anim(k,dt,tm){const v=k.v,a=k.a,s=at(k.idx),n=at(k.idx+1),d=Math.min(dt,.033);
  // pegas suspensi: badan mengangguk saat gas/rem, miring saat belok, memantul saat mendarat
  const ac=clamp((k.sp-a.sp)/Math.max(dt,.001),-60,60);a.sp=k.sp;a.ac=lerp(a.ac,ac,.2);if(k.land){a.yv-=k.land*5.5;a.ev-=k.land*9;if(!k.off)puff(k.x,k.y+.2,k.z,G.def.ground,5,4,.4,2);k.land=0}
  const spr=(x,y,t,K,C)=>{a[y]+=((t-a[x])*K-a[y]*C)*d;a[x]+=a[y]*d};
  spr('p','pv',clamp(-a.ac*.0045,-.16,.13)-(k.bo>0?.09:0),210,13);spr('r','rv',(k.dr?k.dr*.17:k.steer*.13)*Math.min(1,k.sp/18),170,11);spr('y','yv',k.air>.1?.16:0,260,13);spr('e','ev',clamp(-a.ac*.012-k.sp*.006-k.vy*.03,-.8,.6),130,8);
  const pitch=k.air>.1?clamp(-k.vy*.032,-.34,.34):-Math.atan2(n.y-s.y,G.seg);a.w=lerp(a.w,pitch,1-Math.exp(-dt*12));k.vis=lerp(k.vis,k.dr?-k.dr*.5:-k.steer*.12,1-Math.exp(-dt*8));
  v.g.position.set(k.x,k.y+.1,k.z);v.g.rotation.order='YXZ';v.g.rotation.set(a.w,k.h+k.vis+(k.spin>0?k.spin*11:0),0);
  const run=Math.min(1,k.sp/VMAX),jit=Math.sin(tm*47+k.i*2)*(.012+.012*(1-run))+(k.off&&k.sp>8?Math.sin(tm*61+k.i)*.06:0);v.body.position.y=clamp(a.y,-.3,.35)+jit;v.body.rotation.set(a.p,0,a.r);const sq=1+clamp(a.y*.55+a.yv*.018,-.2,.2);v.body.scale.set(1/Math.sqrt(sq),sq,(k.bo>0?1.05:1)/Math.sqrt(sq));
  v.sw.rotation.z=k.steer*1.1;v.drv.rotation.z=-k.steer*.12-(k.dr||0)*.08;v.drv.rotation.x=k.bo>0?-.1:.02;const look=Math.sin(tm*.7+k.i*1.7)>.96?Math.sin(tm*3)*.7:0;v.head.rotation.set(-a.p*.8+Math.sin(tm*9+k.i)*.02,-k.steer*.5-(k.dr||0)*.25+look*(k.me?0:1),k.steer*.16);
  v.ears.rotation.x=clamp(a.e,-.75,.6)*.8;v.ears.rotation.z=-a.r*.8;v.tail.rotation.set(clamp(-a.e*.5,-.5,.5),Math.sin(tm*(5+run*7)+k.i)*.28+k.steer*.4,0);
  k.wheel+=k.sp*dt*2;v.wheels.forEach((w,i)=>{w.children[0].rotation.x=k.wheel*(i<2?1.25:1);if(i<2)w.rotation.y=-k.steer*.5+(k.dr?k.dr*.35:0);w.position.y=w.userData.y+(k.air>.1?-.13:Math.abs(Math.sin(k.wheel*.7+i*1.9))*(k.off?.09:.025)*run)});
  for(const f of v.fl){f.visible=k.bo>0;const q=(.75+Math.random()*.55)*clamp(k.bo*3,.3,1.15);f.scale.set(.9+Math.random()*.3,.9+Math.random()*.3,q)}v.bub.visible=k.shield>0;v.bub.scale.setScalar(1+Math.sin(tm*6)*.025);v.g.visible=!(k.inv>0&&k.spin<=0&&Math.sin(tm*40)>.4);
  if(k.dr&&k.air<.1&&(k.sk2=(k.sk2||0)+dt)>.028){k.sk2=0;skid(k)}if(k.bo>0&&Math.random()<.6)fire(k.x-Math.sin(k.h)*2.8,k.y+1.1,k.z-Math.cos(k.h)*2.8,0xff8a1f,1,1.5,.3,1);if(k.sp>6&&Math.random()<.10*run)puff(k.x-Math.sin(k.h)*2,k.y+.2,k.z-Math.cos(k.h)*2,G.def.ground,1,1,.5,1.6)}
function draw(dt){
  const tm=performance.now()/1000;if(!paused||G.net){for(const k of G.karts)anim(k,dt,tm);SM.step(dt);FR.step(dt)}
  G.pt.offset.y=-tm*1.6%1;for(const b of G.boxes){b.m.rotation.y=b.h+Math.sin(tm*1.6+b.x)*.5;b.m.position.y=b.y+Math.sin(tm*2.4+b.x)*.18}for(const b of G.stars)b.m.rotation.y=tm*2.6+b.x*.1;
  const k=G.me,back=G.demo?10:7.4,upv=G.demo?4.4:4.1;if(!camS)camS={h:k.h,y:k.y,f:65,r:0,b:0};
  camS.h=wrap(camS.h+wrap((k.spin>0?at(k.idx).h:k.dr?wrap(k.mv-k.dr*.12):k.h)-camS.h)*(1-Math.exp(-dt*5)));camS.y=lerp(camS.y,k.y,1-Math.exp(-dt*(k.air>.1?4:9)));camS.r=lerp(camS.r,G.demo?0:k.steer*.022+(k.dr||0)*.03,1-Math.exp(-dt*4));camS.b=lerp(camS.b,k.bo>0?1.1:0,1-Math.exp(-dt*5));
  const h=camS.h+(G.demo?Math.sin(tm*.22)*2.2+.6:k.done?tm*.45%6.28:0),sh=G.shake*.7,bk=back+camS.b;
  cam.position.set(k.x-Math.sin(h)*bk+rnd(-sh,sh),Math.max(camS.y+upv,0)+rnd(-sh,sh),k.z-Math.cos(h)*bk+rnd(-sh,sh));cam.lookAt(cv3.set(k.x+Math.sin(h)*6,camS.y+1.8,k.z+Math.cos(h)*6));cam.rotateZ(-camS.r);
  const base=innerWidth<innerHeight?80:66;camS.f=lerp(camS.f,base+clamp(k.sp/VMAX,0,1)*6+(k.bo>0?13:0),1-Math.exp(-dt*6));if(Math.abs(cam.fov-camS.f)>.02){cam.fov=camS.f;cam.updateProjectionMatrix()}
  document.body.classList.toggle('fast',!G.demo&&k.bo>0);G.bolt=Math.max(0,(G.bolt||0)-dt);G.w.sc.environmentIntensity=(G.def.envI||.55)+G.bolt*9;
  const L=G.w.sun;L.target.position.set(k.x+Math.sin(h)*22,k.y,k.z+Math.cos(h)*22);L.position.copy(L.target.position).add(L.userData.d);G.w.update(tm,cam);
  if(comp)comp.render(dt);else rd.render(G.w.sc,cam);
}
/* ---------- hud ---------- */
let mb=null;const mc=$('#mini'),mx=mc.getContext('2d');
function miniBase(){let a=1e9,b=-1e9,c=1e9,d=-1e9;for(const s of G.S){a=Math.min(a,s.x);b=Math.max(b,s.x);c=Math.min(c,s.z);d=Math.max(d,s.z)}const k=228/Math.max(b-a,d-c);mb={X:x=>130-(x-(a+b)/2)*k,Y:z=>130-(z-(c+d)/2)*k}}
function mini(){mx.clearRect(0,0,260,260);mx.lineJoin='round';for(const[w,c]of[[20,'#1d1a2ecc'],[11,'#ffffff']]){mx.beginPath();G.S.forEach((s,i)=>i%4||mx[i?'lineTo':'moveTo'](mb.X(s.x),mb.Y(s.z)));mx.closePath();mx.lineWidth=w;mx.strokeStyle=c;mx.stroke()}
  for(const k of [...G.karts].sort((a,b)=>a.me-b.me)){mx.beginPath();mx.arc(mb.X(k.x),mb.Y(k.z),k.me?13:8,0,7);mx.fillStyle='#'+k.r.kart.toString(16).padStart(6,'0');mx.fill();mx.lineWidth=k.me?5:2;mx.strokeStyle=k.me?'#ffd23c':'#1d1a2e';mx.stroke()}}
const fmt=t=>{t=Math.max(0,t);return Math.floor(t/60)+':'+(t%60).toFixed(2).padStart(5,'0')};
const set=(e,v)=>{if(e._v!==v){e._v=v;e.textContent=v}};
function hudReset(){document.body.className=G.demo?'demo':'racing';$('#ranks').innerHTML='';G.rk='';$('#flash').className='';$('#big').className=''}
let fh=0;
function hud(){const k=G.me;set($('#pos'),k.rank);set($('#lap'),Math.min(LAPS,k.lap+1)+'/'+LAPS);set($('#time'),fmt(k.done||G.t));set($('#stars'),k.stars);$('#stars').parentNode.classList.toggle('full',k.stars>=10);
  const keys=Object.keys(ITEMS),it=k.roll>0?ITEMS[keys[Math.floor(performance.now()/80)%6]]:k.item?ITEMS[k.item]:null;set($('#iIc'),it?it.i:'');$('#bItem').classList.toggle('has',!!k.item);$('#bItem').setAttribute('aria-label',k.item?'Pakai '+ITEMS[k.item].n:'Item kosong');
  const m=$('#meter');m.classList.toggle('on',!!k.dr);m.classList.toggle('hot',k.ch>.55);m.firstElementChild.style.transform=`scaleX(${clamp(k.ch,0,1)})`;for(let i=0;i<3;i++)m.nextElementSibling.children[i].classList.toggle('on',i<k.chain);
  $('#warn').classList.toggle('on',G.shots.some(s=>s.tgt===k&&k.prog-s.p<60));if(++fh%3===0){mini();ranks()}
}
function ranks(){const o=[...G.karts].sort((a,b)=>a.rank-b.rank).slice(0,innerHeight<430?4:5),s=o.map(k=>k.i).join();if(s===G.rk)return;G.rk=s;$('#ranks').innerHTML=o.map((k,i)=>`<li class="${k.me?'me':''}"><b>${i+1}</b><img alt="" src="${heads[k.r.id]}">${k.name?`<span>${esc(k.name)}</span>`:''}</li>`).join('')}
function re(el,t){el.textContent=t;el.classList.remove('on');void el.offsetWidth;el.classList.add('on')}
const flash=t=>{if(G&&!G.demo)re($('#flash'),t)},big=t=>re($('#big'),t),buzz=n=>{try{navigator.vibrate&&navigator.vibrate(n)}catch(e){}};
/* ---------- akhir balapan ---------- */
function finish(){const k=G.me;sfx.win();const pl=G.karts.filter(o=>o!==k&&o.done&&o.done<k.done).length+1;k.place=pl;big(pl===1?'JUARA 1!':'FINIS!');const b=save.best[G.def.id];G.rec=!b||k.best<b;if(G.rec)save.best[G.def.id]=k.best;persist();const q=G;setTimeout(()=>{if(G===q)results()},2600)}
function resList(){const ord=[...G.karts].sort((a,b)=>a.rank-b.rank);const last=cup&&cup.i===TRACKS.length-1,tot=cup?[...RACERS].sort((a,b)=>(cup.pt[b.id]||0)-(cup.pt[a.id]||0)):null;
  const row=(i,r,x,me,nm)=>`<li class="${me?'me':''}"><b>${i+1}</b><img alt="" src="${heads[r.id]}"><span>${nm?esc(nm):r.name}</span><em>${x}</em></li>`;
  $('#resT').textContent=last?(tot[0].id===save.racer?'Kamu juara piala!':'Piala selesai'):'Posisi '+G.me.rank;
  $('#resL').innerHTML=cup?tot.map((r,i)=>row(i,r,(cup.pt[r.id]||0)+' poin',r.id===save.racer)).join(''):ord.map((k,i)=>row(i,k.r,k.done?fmt(k.done):'masih balapan',k.me,k.name)).join('');return{last,tot,ord}}
function results(){if(cup&&!cup.sc[cup.i]){cup.sc[cup.i]=1;[...G.karts].sort((a,b)=>a.rank-b.rank).forEach((k,i)=>cup.pt[k.r.id]=(cup.pt[k.r.id]||0)+PTS[i])}
  const{last,tot}=resList();$('#resS').textContent=`Putaran tercepat ${fmt(G.me.best)}${G.rec?', rekor baru!':''}`;
  if(last&&tot[0].id===save.racer&&!cup.won){cup.won=1;save.cups++;persist()}
  $('#bNext').hidden=!!G.net&&!NET?.isHost;$('#bNext').textContent=cup?(last?'Selesai':'Trek berikutnya'):'Balapan lagi';$('#resW').hidden=!(G.net&&!NET?.isHost);$('#bRoom').hidden=!G.net;state='result';document.body.className='';show('result')}
/* ---------- menu ---------- */
function show(id){document.querySelectorAll('.ov').forEach(o=>o.classList.toggle('on',o.id===id))}
function demo(){start(save.track,true);state='menu'}
function menu(){cup=null;if(NET)leaveNet();demo();refresh();show('menu')}
let thumbs={},heads={};
function makeThumbs(){const c=document.createElement('canvas'),r=new T.WebGLRenderer({canvas:c,antialias:true,alpha:true,preserveDrawingBuffer:true});r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.15;const env=envOf(r,TRACKS[0]).texture;
  const A=new T.PerspectiveCamera(30,1,.1,50);A.position.set(3.9,3.1,8.6);A.lookAt(0,1.45,0);const B=new T.PerspectiveCamera(26,1,.1,50);B.position.set(1.5,3,6.2);B.lookAt(0,2.42,-.2);
  for(const x of RACERS){const sc=new T.Scene();sc.environment=env;sc.environmentIntensity=.6;sc.add(new T.HemisphereLight(0xbfe4ff,0xb58a4e,1));const l=new T.DirectionalLight(0xffe2a8,3.4);l.position.set(3,6,6);sc.add(l);const k=buildKart(x);sc.add(k.g);r.setSize(256,256,false);r.render(sc,A);thumbs[x.id]=c.toDataURL();k.g.children.forEach(q=>{if(q!==k.body)q.visible=false});r.setSize(112,112,false);r.render(sc,B);heads[x.id]=c.toDataURL();sc.traverse(o=>o.geometry&&o.geometry.dispose())}r.dispose();r.forceContextLoss?.()}
const pickR=(sel,at)=>RACERS.map(r=>`<button data-r="${r.id}" aria-pressed="${r.id===sel}"><img alt="" src="${at[r.id]}"><b>${r.name}</b></button>`).join('');
const pickT=sel=>TRACKS.map(t=>`<button data-t="${t.id}" aria-pressed="${t.id===sel}" class="t-${t.id}"><b>${t.name}</b><span>${t.desc}</span><em>${save.best[t.id]?'Rekor '+fmt(save.best[t.id]):''}</em></button>`).join('');
const pickD=sel=>Object.entries(DIFF).map(([k,d])=>`<button data-d="${k}" aria-pressed="${k===sel}">${d.n}</button>`).join('');
function refresh(){const sel=RACERS.find(r=>r.id===save.racer);$('#rs').innerHTML=pickR(save.racer,thumbs);
  const bar=(n,v)=>`<div><span>${n}</span><u><i style="width:${clamp((v-.82)/.36*100,12,100)}%"></i></u></div>`;$('#st').innerHTML=`<strong>${sel.name} si ${sel.kind}</strong>`+bar('Ngebut',1+(sel.sp-1)*4.5)+bar('Gas',sel.ac)+bar('Belok',1+(sel.tn-1)*1.8);
  $('#ts').innerHTML=pickT(save.track);$('#ds').innerHTML=pickD(save.diff);$('#cups').textContent=save.cups?`Piala dimenangkan: ${save.cups}`:''}
$('#menu').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;audio();const d=b.dataset;if(d.r)save.racer=d.r;else if(d.t){if(save.track!==d.t){save.track=d.t;demo()}}else if(d.d)save.diff=d.d;else return;persist();const y=$('#menu').scrollTop;refresh();$('#menu').scrollTop=y;sfx.star()});
const race=id=>{audio();show('');start(id,false)};
$('#bGo').onclick=()=>{cup=null;race(save.track)};
$('#bCup').onclick=()=>{cup={i:0,sc:[],pt:{}};race(TRACKS[0].id)};
$('#bNext').onclick=()=>{if(G.net)return hostGo();if(cup){if(cup.i===TRACKS.length-1)return menu();cup.i++;race(TRACKS[cup.i].id)}else race(G.def.id)};
$('#bHow').onclick=()=>show('how');$('#bHowX').onclick=()=>show('menu');
document.querySelectorAll('.toMenu').forEach(b=>b.onclick=menu);
function pause(v){if(state!=='race'||G.demo)return;paused=v&&!G.net;$('#bRe').hidden=!!G.net;$('#pT').textContent=G.net?'Balapan tetap berjalan':'Jeda';show(v?'pause':'');G.pz=v;for(const x in inp)inp[x]=0}
$('#bPause').onclick=()=>pause(true);$('#bRes').onclick=()=>{audio();pause(false)};$('#bRe').onclick=()=>race(G.def.id);
document.querySelectorAll('.snd').forEach(b=>b.onclick=()=>{save.mute=!save.mute;persist();audio();if(master)master.out.gain.value=save.mute?0:1;sndUI()});
const sndUI=()=>document.querySelectorAll('.snd').forEach(b=>b.textContent=save.mute?'Suara: mati':'Suara: nyala');sndUI();
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(!G?.net)pause(true);AC&&AC.suspend()}else if(AC)AC.resume()});
/* ---------- online ---------- */
let LB=null;const ERR={tidakada:'Ruangan itu tidak ketemu. Cek lagi kodenya.',penuh:`Ruangan sudah penuh, maksimal ${MAXP} pemain.`,main:'Mereka sedang balapan. Coba lagi setelah selesai.',sambung:'Ruangannya ada, tapi kedua perangkat tidak bisa tersambung. Coba pakai WiFi yang sama.'};
const oMsg=(t,bad)=>{const m=$('#oMsg');m.textContent=t||'';m.classList.toggle('bad',!!bad)};
const myName=()=>{const v=$('#oName').value.replace(/\s+/g,' ').trim().slice(0,12);save.name=v;persist();return v||RACERS.find(r=>r.id===save.racer).name};
function online(msg){$('#oName').value=save.name||'';$('#oA').hidden=!!NET;$('#oB').hidden=!NET;if(NET)lobby();oMsg(msg,!!msg);show('online')}
$('#bOn').onclick=()=>{audio();cup=null;online()};
function lobby(){if(!NET||!LB)return;const h=NET.isHost;$('#oCode').textContent=NET.code;$('#oPl').innerHTML=LB.pl.map((p,i)=>`<li class="${p.id===NET.id?'me':''}"><img alt="" src="${heads[p.racer]||heads.rubi}"><span>${esc(p.name)}</span><em>${i?'':'Tuan rumah'}</em></li>`).join('')+(LB.pl.length<MAXP?'<li class="wait"><span>Menunggu teman gabung…</span></li>':'');
  $('#oRs').innerHTML=pickR(save.racer,heads);$('#oTs').innerHTML=pickT(LB.track);$('#oDs').innerHTML=pickD(LB.diff);$('#oSet').classList.toggle('ro',!h);$('#bOGo').hidden=!h;$('#bOGo').disabled=LB.pl.length<2;$('#oWait').textContent=h?(LB.pl.length<2?'Bagikan kode ini ke temanmu.':'Sisa kursi diisi komputer.'):'Tuan rumah yang memilih trek dan memulai balapan.'}
function pub(){if(!NET?.isHost)return;LB.pl=[{id:NET.id,name:NET.me.name,racer:save.racer},...[...NET.peers.values()].filter(p=>p.hi).map(p=>({id:p.id,name:p.name,racer:p.racer}))];NET.send({k:'lobby',...LB});lobby()}
const cbs={error:e=>{console.warn(e);oMsg('Koneksi ruangan bermasalah. Coba buat ruangan baru.',1)},
  msg:(m,from)=>{if(!NET)return;
    if(m.k==='hi'){if(NET.isHost){const p=NET.peers.get(from);if(!p)return;const first=!p.hi;p.hi=1;if(!RACERS.some(r=>r.id===p.racer))p.racer='rubi';if(first)sfx.star();pub()}return}
    if(m.k==='lobby'&&!NET.isHost){LB={pl:m.pl,track:m.track,diff:m.diff};lobby();return}
    if(m.k==='go'&&!NET.isHost){LB.track=m.track;begin(m);return}
    if(!G||!G.net||(m.g!==undefined&&m.g!==G.net.g))return;
    if(m.k==='s'){for(const a of m.d){const k=G.karts[a[0]];if(!k||!k.rem||(k.net&&k.net.t>m.t))continue;k.net={t:m.t,x:a[1],y:a[2],z:a[3],h:a[4],sp:a[5],fp:a[6],st:a[7],dr:a[8],w:a[13]};k.spin=a[9];if(a[10]>k.bo+.15||!a[10])k.bo=a[10];k.shield=a[11];k.inv=a[12];k.stars=a[14]}}
    else if(m.k==='it')spawn(m,clamp(G.t-(m.t||G.t),0,.5));
    else if(m.k==='fin'){const k=G.karts[m.i];if(k&&!k.done){k.done=m.t;G.fin++;if(k.name&&!G.me.done)flash(k.name+' finis!')}}},
  left:(id,p)=>{if(!NET)return;if(!NET.isHost){const was=state;leaveNet();demo();online(was==='menu'?'Ruangan ditutup.':'Sambungan ke tuan rumah terputus.');return}
    if(p.hi){if(G.net)for(const k of G.karts)if(k.own===id&&k.rem){k.rem=false;k.own=null;k.sk=DIFF[G.net.diff].s;k.x=clamp(k.x,-1e4,1e4);flash((k.name||'Teman')+' keluar')}pub()}}};
function leaveNet(){const n=NET;NET=null;LB=null;n&&n.close()}
let busy=false;
async function connect(fn){if(busy)return;busy=true;audio();if(NET)leaveNet();const n=new Net({name:myName(),racer:save.racer},cbs);NET=n;for(const b of['#bMake','#bJoin'])$(b).disabled=true;
  try{await fn(n);if(NET!==n)return n.close();if(!LB)LB={pl:[],track:save.track,diff:save.diff};$('#oA').hidden=true;$('#oB').hidden=false;oMsg('');n.isHost?pub():lobby()}
  catch(e){console.warn(e);if(NET===n)leaveNet();oMsg(ERR[e.message]||'Gagal tersambung. Cek internet, lalu coba lagi.',1)}finally{busy=false;for(const b of['#bMake','#bJoin'])$(b).disabled=false}}
$('#bMake').onclick=()=>{oMsg('Membuat ruangan…');connect(n=>n.host())};
$('#oF').onsubmit=e=>{e.preventDefault();const c=$('#oIn').value.replace(/\D/g,'');if(c.length!==4)return oMsg('Kodenya 4 angka.',1);$('#oIn').blur();oMsg('Menyambung…');connect(n=>n.join(c))};
$('#bOX').onclick=()=>{if(NET){leaveNet();online()}else menu()};
$('#oB').addEventListener('click',e=>{const d=e.target.closest('button')?.dataset;if(!d||!NET||!LB)return;if(d.r){save.racer=d.r;persist();NET.me.racer=d.r;if(NET.isHost)pub();else{NET.send({k:'hi',...NET.me});lobby()}sfx.star()}else if(NET.isHost&&(d.t||d.d)){if(d.t)LB.track=d.t;if(d.d)LB.diff=d.d;sfx.star();pub()}});
let gid=0;
function hostGo(){if(!NET?.isHost)return;pub();const hum=LB.pl.map(p=>({racer:p.racer,own:p.id,name:p.name})).sort(()=>Math.random()-.5),used=hum.map(h=>h.racer),ai=RACERS.filter(r=>!used.includes(r.id)).sort(()=>Math.random()-.5).slice(0,8-hum.length).map(r=>({racer:r.id,own:null}));while(ai.length+hum.length<8)ai.push({racer:RACERS[ai.length].id,own:null});
  const m={k:'go',g:++gid,track:LB.track,diff:LB.diff,order:[...ai,...hum],seed:Math.random()*1e9|0,at:NET.now()+7500};NET.send(m);begin(m)}
$('#bOGo').onclick=hostGo;$('#bRoom').onclick=()=>{demo();online()};
function begin(m){cup=null;if(NET.isHost)NET.open=false;show('');start(m.track,false,m);G.t=(NET.now()-m.at)/1000;flash('Bersiap…')}
const r2=v=>Math.round(v*100)/100,r3=v=>Math.round(v*1000)/1000;
function sendState(){if(!NET||(G.sn+=1)%3)return;const d=[];for(const k of G.karts)if(!k.rem&&!(k.own===null&&!NET.isHost))d.push([k.i,r2(k.x),r2(k.y),r2(k.z),r3(k.mv),r2(k.sp),r2(k.fp),r2(k.steer),k.dr,r2(Math.max(0,k.spin)),r2(k.bo),r2(k.shield),r2(k.inv),r2(k.dr?k.dr*1.25+k.steer*.85:k.steer*1.5),k.stars]);NET.send({k:'s',g:G.net.g,t:r3(G.t),d},true)}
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
  if(locked()){if(NET){leaveNet();demo();online('Waktu main habis, jadi kamu keluar dari ruangan.')}else if(state==='race'&&!paused&&!G.demo)pause(true)}
  else if(G.net&&NET){ // jam bersama: kejar ketinggalan kalau perangkat sempat tersendat
    let lag=(NET.now()-G.net.at)/1000-G.t,n=0;if(lag<-.5&&lag>-60)lag=0;while(lag>=DT&&n++<900){step(DT);lag-=DT}draw(dt);if(state==='race')hud();else if((G.rl=(G.rl||0)+dt)>.5){G.rl=0;resList()}perf(dt)}
  else if(!paused){acc+=dt;let n=0;while(acc>=DT&&n++<6){step(DT);acc-=DT}if(n>=6)acc=0;draw(dt);if(!G.demo&&state==='race')hud();perf(dt)}
  engine();if(NET?.isHost)NET.open=!(G.net&&state==='race')}
// turunkan beban bertahap kalau perangkat kewalahan
function perf(dt){if(document.hidden||qs.has('fix'))return;fT+=dt;fN++;if(fT>2.5){const f=fN/fT;fT=fN=0;if(f<46){if(++slowF>=2){slowF=0;if(pr>1.05){pr=Math.max(1,pr-.3);fit()}else if(fx){fx=false;setupFx();G.w.sc.traverse(o=>{if(o.material)o.material.needsUpdate=true})}else if(G.w.sun.castShadow){G.w.sun.castShadow=false;lite=true}else if(pr>.75){pr=.75;fit()}}}else slowF=0}}
window.RaceAgain={get G(){return G},get state(){return state},get NET(){return NET},get AC(){return AC},get cur(){return cur},step,draw,hud,inp,drift,save,start,rd};
(async()=>{try{await Promise.race([Promise.all([document.fonts.load("40px 'Lilita One'"),document.fonts.load("800 16px Nunito")]),new Promise(r=>setTimeout(r,2500))])}catch(e){}makeThumbs();menu();$('#load').remove();requestAnimationFrame(frame)})();
