// Main online: WebRTC langsung antar perangkat. Firestore proyek Daily Stars hanya dipakai untuk saling menemukan
// (families/RACE-ROOM-<kode>/...). Pembuat ruangan jadi pusat: pesan tamu diteruskan olehnya ke tamu lain.
const FBV='https://www.gstatic.com/firebasejs/10.12.2/',ROOT=location.origin+'/daily-stars/';
const ICE={iceServers:[{urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302']}]};
export const MAXP=4;
const load=(src,ok)=>new Promise((y,n)=>{if(ok())return y();let s=document.querySelector(`script[src="${src}"]`);if(!s){s=document.createElement('script');s.src=src;s.onerror=()=>n(new Error('gagal memuat'));document.head.appendChild(s)}const t0=Date.now(),iv=setInterval(()=>{if(ok()){clearInterval(iv);y()}else if(Date.now()-t0>15000){clearInterval(iv);n(new Error('waktu habis'))}},60)});
let DB=null;
async function db(){if(DB)return DB;await load(ROOT+'config.js',()=>!!window.FIREBASE_CONFIG);await load(FBV+'firebase-app-compat.js',()=>!!window.firebase);await load(FBV+'firebase-firestore-compat.js',()=>!!(window.firebase&&firebase.firestore));
  DB=(firebase.apps.length?firebase.app():firebase.initializeApp(window.FIREBASE_CONFIG)).firestore();return DB}
const fam=c=>DB.collection('families').doc('RACE-ROOM-'+c);
const gather=pc=>new Promise(y=>{if(pc.iceGatheringState==='complete')return y();const t=setTimeout(y,2500);pc.addEventListener('icegatheringstatechange',()=>{if(pc.iceGatheringState==='complete'){clearTimeout(t);y()}})});
export class Net{
  constructor(me,cb){this.me=me;this.id=Math.random().toString(36).slice(2,10);this.cb=cb;this.peers=new Map();this.un=[];this.off=0;this.best=1e9;this.dead=false;this.open=true}
  now(){return performance.now()+this.off}
  async host(){this.isHost=true;await db();let code;for(let i=0;i<10;i++){code=String(1000+Math.floor(Math.random()*9000));const s=await fam(code).collection('race').doc('room').get();if(!s.exists)break;const u=s.data().upd?.toMillis?.()||0;if(Date.now()-u>3*3600e3)break}
    this.code=code;this.f=fam(code);const old=await this.f.collection('sig').get();await Promise.all(old.docs.map(d=>d.ref.delete()));
    await this.f.collection('race').doc('room').set({st:'open',host:this.id,upd:firebase.firestore.FieldValue.serverTimestamp()});
    if(this.dead)return this.close();
    this.un.push(this.f.collection('sig').onSnapshot(s=>s.docChanges().forEach(c=>{if(c.type==='added'&&c.doc.data().offer&&!c.doc.data().answer)this.accept(c.doc).catch(e=>console.warn(e))}),e=>this.cb.error?.(e)));this.beat();return code}
  async accept(doc){const d=doc.data();if(Date.now()-(d.at||0)>120e3&&d.at)return doc.ref.delete();if(!this.open)return doc.ref.update({no:'main'});if(this.peers.size>=MAXP-1)return doc.ref.update({no:'penuh'});
    const pc=new RTCPeerConnection(ICE),p={id:doc.id,pc,seen:performance.now(),name:'Pemain',racer:'rubi'};this.peers.set(p.id,p);pc.ondatachannel=e=>this.wire(p,e.channel);this.watch(p);
    await pc.setRemoteDescription(d.offer);await pc.setLocalDescription(await pc.createAnswer());await gather(pc);await doc.ref.update({answer:{type:pc.localDescription.type,sdp:pc.localDescription.sdp}});
    p.to=setTimeout(()=>{if(!p.ready)this.drop(p)},20000)}
  async join(code){this.isHost=false;this.code=code;await db();this.f=fam(code);const s=await this.f.collection('race').doc('room').get();if(!s.exists||s.data().st!=='open')throw new Error('tidakada');
    const pc=new RTCPeerConnection(ICE),p={id:'host',pc,seen:performance.now()};this.peers.set('host',p);this.wire(p,pc.createDataChannel('ev'));this.wire(p,pc.createDataChannel('st',{ordered:false,maxRetransmits:0}));this.watch(p);
    await pc.setLocalDescription(await pc.createOffer());await gather(pc);const ref=this.f.collection('sig').doc(this.id);await ref.set({offer:{type:pc.localDescription.type,sdp:pc.localDescription.sdp},at:Date.now()});
    await new Promise((y,n)=>{const t=setTimeout(()=>n(new Error('sambung')),18000);p.onready=()=>{clearTimeout(t);y()};this.un.push(ref.onSnapshot(q=>{const d=q.data();if(!d)return;if(d.no){clearTimeout(t);n(new Error(d.no))}else if(d.answer&&!pc.currentRemoteDescription&&!p.ans){p.ans=1;pc.setRemoteDescription(d.answer).catch(n)}},n))});
    ref.delete().catch(()=>{});this.beat();for(let i=0;i<8;i++)setTimeout(()=>this.ping(),i*120)}
  wire(p,ch){p[ch.label]=ch;ch.onmessage=e=>{p.seen=performance.now();let m;try{m=JSON.parse(e.data)}catch(_){return}this.recv(p,m)};
    const rdy=()=>{if(p.ev?.readyState==='open'&&p.st?.readyState==='open'&&!p.ready){p.ready=true;clearTimeout(p.to);if(!this.isHost)this.raw(p,{k:'hi',...this.me});p.onready?.()}};ch.onopen=rdy;ch.onclose=()=>this.drop(p);rdy()}
  watch(p){p.pc.onconnectionstatechange=()=>{if(['failed','closed'].includes(p.pc.connectionState))this.drop(p)}}
  drop(p){if(!this.peers.has(p.id))return;this.peers.delete(p.id);clearTimeout(p.to);try{p.pc.close()}catch(e){}if(!this.dead&&(p.ready||!this.isHost))this.cb.left?.(p.id,p)}
  raw(p,m,fast){const c=fast?p.st:p.ev;if(c?.readyState==='open'&&(!fast||c.bufferedAmount<20000))try{c.send(JSON.stringify(m))}catch(e){}}
  send(m,fast,except){for(const p of this.peers.values())if(p.id!==except)this.raw(p,m,fast)}
  ping(){for(const p of this.peers.values())this.raw(p,{k:'pi',t:performance.now()})}
  beat(){this.iv=setInterval(()=>{this.ping();const n=performance.now();if(n-(this.lb||n)>4000)for(const p of this.peers.values())p.seen=n;this.lb=n;for(const p of[...this.peers.values()])if(p.ready&&n-p.seen>12000)this.drop(p)},1500)}
  recv(p,m){if(m.k==='pi')return this.raw(p,{k:'po',t:m.t,h:performance.now()});
    if(m.k==='po'){const n=performance.now(),r=n-m.t;p.rtt=r;if(!this.isHost){this.best+=.5;if(r<=this.best){this.best=r;this.off=m.h-(m.t+n)/2}}return}
    if(this.isHost&&(m.k==='s'||m.k==='it'||m.k==='fin'))this.send(m,m.k==='s',p.id);
    if(m.k==='hi'){p.name=String(m.name||'Pemain').slice(0,12);p.racer=m.racer}
    this.cb.msg?.(m,p.id)}
  close(){this.dead=true;clearInterval(this.iv);this.un.forEach(u=>{try{u()}catch(e){}});for(const p of this.peers.values())try{p.pc.close()}catch(e){}this.peers.clear();if(this.f)(this.isHost?this.f.collection('race').doc('room').delete():this.f.collection('sig').doc(this.id).delete()).catch(()=>{})}
}
