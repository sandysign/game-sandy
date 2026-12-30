// Efek suara dibuat langsung (WebAudio), musik dari rekaman instrumen (lihat music/).
import {OFF} from './talk.js';
let AC=null,out=null,mus=null,noiseB=null,want='',vol={s:true,m:true};const buf={},LEN={menu:96*60/84,tempur:128*60/132};
export const audio={
  get ctx(){return AC},
  on(){if(!AC){const K=window.AudioContext||window.webkitAudioContext;if(!K)return;AC=new K();out=AC.createDynamicsCompressor();out.connect(AC.destination);noiseB=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const d=noiseB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;if(want)this.music(want);fetch('music/suara.mp3').then(r=>r.arrayBuffer()).then(b=>AC.decodeAudioData(b,q=>{talkB=q},()=>{})).catch(()=>{})}if(AC.state!=='running'&&!document.hidden)AC.resume().catch(()=>{})},
  set(s,m){vol={s,m};if(mus)mus.g.gain.value=m?.34:0},
  hush(h){if(AC)(h?AC.suspend():AC.resume()).catch(()=>{})},
  async music(n){want=n;if(!AC||mus?.n===n)return;if(mus){const o=mus;mus=null;o.g.gain.setValueAtTime(o.g.gain.value,AC.currentTime);o.g.gain.linearRampToValueAtTime(0,AC.currentTime+.5);setTimeout(()=>{try{o.s.stop()}catch(e){}},700)}
    try{buf[n]=buf[n]||fetch('music/'+n+'.mp3').then(r=>r.arrayBuffer()).then(b=>new Promise((y,q)=>AC.decodeAudioData(b,y,q)));const b=await buf[n];if(want!==n||mus)return;const s=AC.createBufferSource(),g=AC.createGain();s.buffer=b;s.loop=true;s.loopEnd=Math.min(b.duration,LEN[n]);g.gain.value=vol.m?.34:0;s.connect(g);g.connect(out);s.start();mus={n,s,g}}catch(e){delete buf[n]}}};
let talkB=null;
// ucapan nomor i; v = suara 0/1, rate mengubah tinggi suara (kecil = berat)
export const talk=(i,v,rate,vol0)=>{const o=OFF[v*OFF.length/2+i];if(!AC||!vol.s||!talkB||!o||AC.state!=='running'||vol0<.03)return;const s=AC.createBufferSource(),g=AC.createGain();s.buffer=talkB;s.playbackRate.value=rate;g.gain.value=vol0;s.connect(g);g.connect(out);s.start(0,o[0],o[1]+.12)};
const env=(g,v,t,d)=>{g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);g.connect(out)};
const tone=(v,type,f0,f1,d,del=0)=>{const t=AC.currentTime+del,o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+d);env(g,v,t,d);o.connect(g);o.start(t);o.stop(t+d+.02)};
const nz=(v,type,f0,f1,d,del=0)=>{const t=AC.currentTime+del,s=AC.createBufferSource(),b=AC.createBiquadFilter(),g=AC.createGain();s.buffer=noiseB;b.type=type;b.Q.value=.8;b.frequency.setValueAtTime(f0,t);b.frequency.exponentialRampToValueAtTime(Math.max(30,f1),t+d);env(g,v,t,d);s.connect(b);b.connect(g);s.start(t,Math.random()*.2,d+.02)};
const S={
  blaster:v=>{tone(v*.2,'square',760,190,.09);nz(v*.22,'highpass',2400,900,.05)},
  pompa:v=>{nz(v*.6,'lowpass',2600,220,.22);tone(v*.35,'sine',150,45,.18);nz(v*.14,'bandpass',1800,2400,.05,.3)},
  busur:v=>{tone(v*.28,'sawtooth',1500,120,.26);tone(v*.2,'sine',2300,700,.3);nz(v*.2,'highpass',3000,800,.12)},
  bom:v=>{tone(v*.35,'sine',240,80,.16);nz(v*.25,'lowpass',900,200,.14)},
  boom:v=>{nz(v*.95,'lowpass',1500,60,.7);tone(v*.75,'sine',120,28,.5);nz(v*.3,'highpass',2500,600,.12)},
  brk:v=>{nz(v*.4,'bandpass',900,320,.12);tone(v*.14,'triangle',260,110,.09)},
  tap:v=>nz(v*.16,'bandpass',1500,900,.04),
  put:v=>{tone(v*.3,'triangle',210,130,.08);nz(v*.22,'bandpass',620,420,.06)},
  step:v=>nz(v*.09,'bandpass',480+Math.random()*250,300,.06),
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
export const sfx=(n,v=1)=>{if(!AC||!vol.s||AC.state!=='running'||v<.02)return;try{S[n](v)}catch(e){}};
