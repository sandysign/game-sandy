// Efek suara dibuat langsung (WebAudio), musik dari rekaman instrumen (lihat music/).
import {OFF} from './talk.js';
let AC=null,out=null,mus=null,noiseB=null,want='',vol={s:true,m:true};const buf={},LEN={menu:96*60/84,tempur:128*60/132};
export const audio={
  get ctx(){return AC},
  on(){if(!AC){const K=window.AudioContext||window.webkitAudioContext;if(!K)return;AC=new K();out=AC.createDynamicsCompressor();out.connect(AC.destination);noiseB=AC.createBuffer(1,AC.sampleRate*3,AC.sampleRate);const d=noiseB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;if(want)this.music(want);fetch('music/suara.mp3').then(r=>r.arrayBuffer()).then(b=>AC.decodeAudioData(b,q=>{talkB=q},()=>{})).catch(()=>{})}if(AC.state!=='running'&&!document.hidden)AC.resume().catch(()=>{})},
  set(s,m){vol={s,m};if(mus)mus.g.gain.value=m?.34:0},
  hush(h){if(AC)(h?AC.suspend():AC.resume()).catch(()=>{})},
  // suara hujan dan angin yang terus berputar: kekuatan 0..1, teduh = sedang di bawah atap
  amb(rain,wind,roof){if(!AC||!noiseB)return;if(!this.L){const mk=(ty,f)=>{const s=AC.createBufferSource(),b=AC.createBiquadFilter(),g=AC.createGain();s.buffer=noiseB;s.loop=true;b.type=ty;b.frequency.value=f;g.gain.value=0;s.connect(b);b.connect(g);g.connect(out);s.start();return{b,g}};if(rain+wind<.01)return;this.L=[mk('lowpass',5200),mk('bandpass',340)]}
    const t=AC.currentTime,[r,w]=this.L;r.g.gain.setTargetAtTime(vol.s?rain*(roof?.05:.085):0,t,.4);r.b.frequency.setTargetAtTime(roof?900:5200,t,.3);w.g.gain.setTargetAtTime(vol.s?wind*(roof?.1:.22):0,t,.5);w.b.frequency.setTargetAtTime(300+260*Math.random()*wind,t,1.2)},
  // mesin kendaraan: t jenisnya (atau kosong), v kecepatan 0..1, k keras suaranya
  mesin(t,v,k){if(!AC)return;let M=this.M;if(!t&&!M)return;if(!M){const o=AC.createOscillator(),o2=AC.createOscillator(),f=AC.createBiquadFilter(),g=AC.createGain(),s=AC.createBufferSource(),b=AC.createBiquadFilter(),h=AC.createGain();o.type='sawtooth';o2.type='triangle';f.type='lowpass';g.gain.value=h.gain.value=0;s.buffer=noiseB;s.loop=true;b.type='bandpass';o.connect(f);o2.connect(f);f.connect(g);g.connect(out);s.connect(b);b.connect(h);h.connect(out);o.start();o2.start();s.start();M=this.M={o,o2,f,g,b,h}}
    const T=AC.currentTime,S=(p,x)=>p.setTargetAtTime(x,T,.08),on=t&&vol.s?k:0,[f0,f1,a,n0,n1,c]={perahu:[46,62,.1,500,1100,.16],kereta:[34,40,.03,240,1500,.3],mobil:[78,190,.06,300,700,.05]}[t]||[50,50,0,400,400,0];S(M.o.frequency,f0+f1*v);S(M.o2.frequency,(f0+f1*v)*1.51);S(M.f.frequency,260+900*v);S(M.g.gain,on*a*(.45+.55*v));S(M.b.frequency,n0+n1*v);S(M.h.gain,on*c*v)},
  async music(n){want=n;if(!AC||mus?.n===n)return;if(mus){const o=mus;mus=null;o.g.gain.setValueAtTime(o.g.gain.value,AC.currentTime);o.g.gain.linearRampToValueAtTime(0,AC.currentTime+.5);setTimeout(()=>{try{o.s.stop()}catch(e){}},700)}
    try{buf[n]=buf[n]||fetch('music/'+n+'.mp3').then(r=>r.arrayBuffer()).then(b=>new Promise((y,q)=>AC.decodeAudioData(b,y,q)));const b=await buf[n];if(want!==n||mus)return;const s=AC.createBufferSource(),g=AC.createGain();s.buffer=b;s.loop=true;s.loopEnd=Math.min(b.duration,LEN[n]);g.gain.value=vol.m?.34:0;s.connect(g);g.connect(out);s.start();mus={n,s,g}}catch(e){delete buf[n]}}};
let talkB=null;
// ucapan nomor i; rate sedikit di sekitar 1 supaya tidak terdengar persis sama
export const talk=(i,rate,vol0)=>{const o=OFF[i];if(!AC||!vol.s||!talkB||!o||AC.state!=='running'||vol0<.03)return;const s=AC.createBufferSource(),g=AC.createGain();s.buffer=talkB;s.playbackRate.value=rate;g.gain.value=vol0;s.connect(g);g.connect(out);s.start(0,o[0],o[1]+.06)};
let dst=null;
const env=(g,v,t,d)=>{g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);g.connect(dst||out)};
const tone=(v,type,f0,f1,d,del=0)=>{const t=AC.currentTime+del,o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+d);env(g,v,t,d);o.connect(g);o.start(t);o.stop(t+d+.02)};
const nz=(v,type,f0,f1,d,del=0)=>{const t=AC.currentTime+del,s=AC.createBufferSource(),b=AC.createBiquadFilter(),g=AC.createGain();s.buffer=noiseB;b.type=type;b.Q.value=.8;b.frequency.setValueAtTime(f0,t);b.frequency.exponentialRampToValueAtTime(Math.max(30,f1),t+d);env(g,v,t,d);s.connect(b);b.connect(g);s.start(t,Math.random(),d+.02)};
const S={
  blaster:v=>{tone(v*.17,'square',720,170,.08);tone(v*.34,'sine',190,55,.09);nz(v*.26,'highpass',2400,900,.05);nz(v*.07,'lowpass',1400,300,.22,.03)},
  pompa:v=>{nz(v*.75,'lowpass',3200,200,.26);tone(v*.6,'sine',165,38,.24);nz(v*.1,'lowpass',900,160,.6,.08);nz(v*.14,'bandpass',1800,2400,.05,.3)},
  busur:v=>{tone(v*.28,'sawtooth',1500,120,.26);tone(v*.2,'sine',2300,700,.3);nz(v*.2,'highpass',3000,800,.12)},
  bom:v=>{tone(v*.35,'sine',240,80,.16);nz(v*.25,'lowpass',900,200,.14)},
  boom:v=>{nz(v*.22,'lowpass',500,50,1.5,.15);nz(v*.95,'lowpass',1500,60,.7);tone(v*.75,'sine',120,28,.5);nz(v*.3,'highpass',2500,600,.12)},
  brk:v=>{nz(v*.4,'bandpass',900,320,.12);tone(v*.14,'triangle',260,110,.09)},
  tap:v=>nz(v*.16,'bandpass',1500,900,.04),
  put:v=>{tone(v*.3,'triangle',210,130,.08);nz(v*.22,'bandpass',620,420,.06)},
  // langkah di tiap jenis permukaan
  rumput:v=>nz(v*.1,'bandpass',900+Math.random()*300,500,.08),
  pasir:v=>{nz(v*.13,'highpass',2600+Math.random()*600,1500,.11);nz(v*.07,'lowpass',500,200,.07)},
  salju:v=>{nz(v*.16,'bandpass',1700+Math.random()*300,800,.07);nz(v*.13,'bandpass',2500,1200,.06,.05)},
  batu:v=>{tone(v*.1,'triangle',300+Math.random()*50,130,.035);nz(v*.17,'bandpass',2100+Math.random()*400,1300,.035)},
  kayu:v=>{tone(v*.3,'sine',185+Math.random()*35,92,.085);nz(v*.1,'bandpass',620,380,.05)},
  logam:v=>{const f=520+Math.random()*60;tone(v*.09,'triangle',f,f*.97,.13);tone(v*.05,'sine',f*2.76,f*2.7,.09);nz(v*.08,'bandpass',1900,1200,.03)},
  air:v=>{nz(v*.2,'bandpass',800,1900,.13);tone(v*.06,'sine',420,800,.08,.04)},
  cebur:v=>{nz(v*.45,'bandpass',600,1800,.3);tone(v*.14,'sine',300,720,.14,.06)},
  senggol:v=>{tone(v*.32,'sine',150,62,.1);nz(v*.16,'lowpass',700,220,.08)},
  berat:v=>{tone(v*.6,'sine',82,30,.24);nz(v*.3,'lowpass',420,80,.2)},
  selongsong:v=>{const f=3300+Math.random()*900;tone(v*.035,'triangle',f,f*.96,.05);tone(v*.022,'triangle',f*1.2,f*1.15,.05,.09)},
  guntur:v=>{nz(v*.5,'lowpass',420,45,2.4);tone(v*.25,'sine',60,26,1.5);nz(v*.25,'lowpass',260,50,1.6,.5)},
  jangkrik:v=>{const f=4100+Math.random()*500;for(let i=0;i<4;i++)tone(v*.022,'sine',f,f*1.01,.045,i*.075)},
  jump:v=>tone(v*.1,'sine',250,430,.11),
  hit:v=>tone(v*.2,'triangle',1250,1500,.05),
  head:v=>{tone(v*.22,'triangle',1500,2100,.07);tone(v*.16,'triangle',2100,2600,.08,.05)},
  hurt:v=>{tone(v*.3,'square',210,110,.13);nz(v*.25,'lowpass',900,300,.1)},
  pop:v=>{[0,.05,.1].forEach((d,i)=>tone(v*.2,'triangle',420+i*170,700+i*200,.1,d));nz(v*.25,'bandpass',1200,500,.16)},
  dead:v=>{tone(v*.3,'triangle',420,90,.55);nz(v*.25,'lowpass',900,150,.4)},
  pick:v=>[660,880,1320].forEach((f,i)=>tone(v*.18,'triangle',f,f,.14,i*.06)),
  reload:v=>{nz(v*.2,'bandpass',2200,1500,.04);nz(v*.25,'bandpass',1300,1900,.05,.13)},
  slime:v=>tone(v*.16,'sine',170,330,.12),
  smash:v=>{nz(v*.6,'lowpass',700,90,.3);tone(v*.4,'sine',95,35,.28)},
  wave:v=>[[196,0],[196,.16],[294,.32],[392,.5]].forEach(([f,d])=>{tone(v*.16,'sawtooth',f,f,.3,d);tone(v*.16,'triangle',f*2,f*2,.3,d)}),
  win:v=>[523,659,784,1047,784,1047].forEach((f,i)=>{tone(v*.2,'triangle',f,f,.32,i*.13);tone(v*.09,'square',f/2,f/2,.25,i*.13)}),
  ui:v=>tone(v*.12,'triangle',620,760,.06)};
// pan: -1 kiri, 1 kanan
export const sfx=(n,v=1,pan=0)=>{if(!AC||!vol.s||AC.state!=='running'||v<.02)return;try{if(Math.abs(pan)>.08&&AC.createStereoPanner){dst=AC.createStereoPanner();dst.pan.value=pan;dst.connect(out)}S[n](v)}catch(e){}dst=null};
