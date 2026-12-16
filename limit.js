/* Game Sandy × Daily Stars: batas waktu main.
   Dipakai hub dan semua game. Data diambil dari Firestore keluarga Daily Stars
   (families/<kode>/...), jadi jatah, tambahan dari hadiah, dan kunci orang tua
   mengikuti pengaturan di Daily Stars. Waktu main dicatat di families/<kode>/gtime/<idAnak>.
   Perangkat yang belum terhubung ke kode keluarga tidak dibatasi. */
(()=>{
const LSF='dailystars.fam',LSK='gamesandy.kid',LSC='gamesandy.cache',LSP='gamesandy.pend',LSFREE='gamesandy.free';
const FB='https://www.gstatic.com/firebasejs/10.12.2/';
const ROOT=location.origin+'/daily-stars/';
const ls={g:k=>{try{return localStorage.getItem(k)||''}catch(e){return ''}},s:(k,v)=>{try{v?localStorage.setItem(k,v):localStorage.removeItem(k)}catch(e){}}};
const pad=n=>String(n).padStart(2,'0');
const today=()=>{const d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
const normFam=v=>String(v||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,12).replace(/(.{4})(?=.)/g,'$1-');
const jget=k=>{try{return JSON.parse(ls.g(k)||'null')}catch(e){return null}};
const hub=!!document.querySelector('meta[name=gamesandy-hub]');
/* bebas batas: '1' = perangkat orang tua (permanen), atau tanggal = dibuka dengan PIN untuk hari itu saja */
const isFree=()=>{const v=ls.g(LSFREE);return v==='1'||v===today()};

const q=new URLSearchParams(location.search);
if(q.get('k')){const f=normFam(q.get('k'));if(f.length===14)ls.s(LSF,f)}
if(q.get('kid'))ls.s(LSK,q.get('kid'));

let fam=ls.g(LSF);
/* C: salinan terakhir yang dibutuhkan untuk menghitung jatah, supaya tetap jalan saat offline */
let C=jget(LSC)||{};
let pend=jget(LSP);if(!pend||pend.date!==today())pend={date:today(),sec:0,s:-1};
let fs=null,FV=null,kidId=ls.g(LSK),kids=[],unsub=[],last=Date.now(),lastFlush=Date.now(),started=false;

/* ---------- hitung jatah: sesi main per hari (sama dengan Daily Stars) ----------
   Jadwal di app/settings.gs: {v:1,slots:[{from:'06:00',to:'12:00',min:20},...]}.
   Tiap sesi punya jatah menit sendiri; menit tambahan dari hadiah (jenis game) boleh dipakai di sesi mana saja. */
const GS_DEF={v:1,slots:[{from:'06:00',to:'12:00',min:20},{from:'12:01',to:'19:00',min:20}]};
const hmNow=()=>{const d=new Date();return pad(d.getHours())+':'+pad(d.getMinutes())};
function gsCalc(cfg,us,extra,hm){
  const sl=(cfg&&Array.isArray(cfg.slots)&&cfg.slots.length?cfg.slots:GS_DEF.slots).slice().sort((a,b)=>a.from<b.from?-1:1);
  const i=sl.findIndex(x=>hm>=x.from&&hm<=x.to);
  const next=sl.find((x,j)=>j!==i&&x.from>hm)?.from||null;
  const total=sl.reduce((n,x)=>n+(+x.min||0),0)+extra;
  if(i<0)return {sl,i,left:0,next,total};
  let ov=0;sl.forEach((x,j)=>{if(j!==i)ov+=Math.max(0,(us[j]||0)-(+x.min||0)*60)});
  return {sl,i,left:Math.max(0,(+sl[i].min||0)*60+extra*60-ov-(us[i]||0)),next,total};
}
function state(){
  const d=today(),k=C.kid;
  if(!fam||!k||isFree())return null;
  const rw=id=>(C.rewards||[]).find(x=>x.id===id);
  const extra=(k.spent||[]).filter(s=>s.date===d&&(s.kind||rw(s.rid)?.kind)==='game').reduce((n,s)=>n+(+(s.minutes??rw(s.rid)?.minutes)||0),0);
  const u=(C.used&&C.used.date===d)?C.used:{sec:0,slots:{}};
  const us={...(u.slots||{})};
  if(pend.date===d&&pend.s>=0)us[pend.s]=(us[pend.s]||0)+pend.sec;
  const used=(u.sec||0)+(pend.date===d?pend.sec:0);
  const g=gsCalc(C.gs,us,extra,hmNow());
  const marked=k.play&&k.play[d]!=null;
  const why=k.gameOff?'off':marked?'marked':g.i<0?'window':g.left<=0?(g.next?'slot':'time'):'';
  return {name:k.name||'',used,left:g.left,slot:g.i,slots:g.sl,next:g.next,total:g.total,why,extra,us};
}
function saveCache(){ls.s(LSC,JSON.stringify(C))}
function trimKid(k){const d=today();return {id:k.id,name:k.name,gameOff:!!k.gameOff,play:k.play&&k.play[d]!=null?{[d]:k.play[d]}:{},spent:(k.spent||[]).filter(s=>s.date===d)}}

/* ---------- tampilan ---------- */
const css=`#gsPill{position:fixed;left:max(8px,env(safe-area-inset-left));bottom:max(8px,env(safe-area-inset-bottom));z-index:2147483600;display:none;align-items:center;gap:6px;padding:5px 10px 5px 8px;border-radius:999px;background:rgba(20,14,24,.72);color:#fff;font:800 14px/1 system-ui,sans-serif;pointer-events:none;letter-spacing:.02em}
#gsPill.low{background:#e0453f}
#gsLock{position:fixed;inset:0;z-index:2147483647;display:none;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:24px;background:#2b1d2f;color:#fbefe0;text-align:center;font:17px/1.5 system-ui,sans-serif}
#gsLock h2{margin:0;font-size:clamp(30px,7vw,46px);line-height:1.05;color:#ffc93c}
#gsLock p{margin:0;max-width:440px;color:#e6d3e0}
#gsLock a,#gsLock button{font:800 17px system-ui,sans-serif;min-height:48px;padding:0 20px;border-radius:14px;border:0;display:inline-flex;align-items:center;justify-content:center;text-decoration:none;cursor:pointer}
#gsLock a{background:#ffc93c;color:#2b1d2f}
#gsLock .par{background:transparent;color:#c9b3c4;font-size:15px;min-height:44px;text-decoration:underline}
#gsLock form{display:none;gap:8px;flex-wrap:wrap;justify-content:center}#gsLock form.on{display:flex}
#gsLock input{font:800 20px system-ui,sans-serif;width:130px;min-height:48px;border-radius:12px;border:2px solid #6b5470;background:#3a2840;color:#fff;text-align:center;letter-spacing:.3em}
#gsLock form button{background:#fbefe0;color:#2b1d2f}
#gsLock .err{color:#ff8a80;font-weight:800;min-height:22px}`;
let pill,lock,shown='';
function ui(){
  if(pill)return;
  const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
  pill=document.createElement('div');pill.id='gsPill';pill.setAttribute('role','timer');pill.setAttribute('aria-label','Sisa waktu main');
  pill.innerHTML='<svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="3"/><path d="M12 7v5.5l3 2" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg><span></span>';
  lock=document.createElement('div');lock.id='gsLock';lock.setAttribute('role','dialog');lock.setAttribute('aria-modal','true');lock.setAttribute('aria-labelledby','gsT');
  lock.innerHTML=`<svg width="88" height="88" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="#ffc93c" stroke-width="2.2"/><path d="M12 7v5.5l3.5 2" fill="none" stroke="#ffc93c" stroke-width="2.2" stroke-linecap="round"/></svg>
<h2 id="gsT"></h2><p id="gsS"></p><a href="${ROOT}">Buka Daily Stars</a>
<button class="par" type="button" id="gsPar">Orang tua? Buka dengan PIN</button>
<form id="gsF"><input id="gsPin" type="password" inputmode="numeric" maxlength="4" autocomplete="off" aria-label="PIN orang tua"><button type="submit">Buka</button></form><div class="err" id="gsE" role="alert"></div>`;
  document.body.append(pill,lock);
  lock.querySelector('#gsPar').onclick=()=>{lock.querySelector('#gsF').classList.add('on');lock.querySelector('#gsPin').focus()};
  lock.querySelector('#gsF').onsubmit=e=>{e.preventDefault();const v=lock.querySelector('#gsPin').value;
    if(C.pin&&v===String(C.pin)){ls.s(LSFREE,today());lock.querySelector('#gsPin').value='';paint();document.dispatchEvent(new CustomEvent('gamesandy:limit'))}
    else{lock.querySelector('#gsE').textContent='PIN salah';lock.querySelector('#gsPin').value=''}};
  /* tahan input ke game saat terkunci */
  for(const ev of['keydown','keyup','pointerdown','touchstart','mousedown'])addEventListener(ev,e=>{if(shown&&!lock.contains(e.target)){e.stopImmediatePropagation();if(e.cancelable&&ev!=='keydown'&&ev!=='keyup')e.preventDefault()}},{capture:true,passive:false});
}
const mmss=s=>{s=Math.max(0,Math.ceil(s));return Math.floor(s/60)+':'+pad(s%60)};
function paint(){
  if(!document.body)return;ui();
  const s=state();
  if(!s){pill.style.display='none';lock.style.display='none';shown='';return}
  if(!hub){pill.style.display='flex';pill.classList.toggle('low',s.left<=60);pill.querySelector('span').textContent=mmss(s.left)}
  if(s.why){
    if(shown!==s.why+s.next){
      shown=s.why+s.next;
      const jam=s.slots.map(x=>x.from+'–'+x.to).join(' dan ');
      lock.querySelector('#gsT').textContent=s.why==='off'?'Game dikunci':s.why==='window'?'Belum jam main':s.why==='slot'?'Jatah sesi ini habis':'Waktu main habis';
      lock.querySelector('#gsS').textContent=s.why==='off'?'Ayah atau Bunda sedang mengunci Game Sandy. Yuk kumpulkan bintang dulu di Daily Stars!':
        s.why==='marked'?'Jatah main hari ini sudah dipakai. Besok bisa main lagi!':
        s.why==='window'?(s.next?`Game Sandy bisa dimainkan lagi jam ${s.next}. Jam main: ${jam}.`:`Jam main hari ini sudah lewat. Besok bisa main lagi jam ${s.slots[0]?.from||''}!`):
        s.why==='slot'?`Hebat, ${s.name||'kamu'}! Jatah sesi ini sudah dipakai. Main lagi jam ${s.next} ya.`:
        `Hebat, ${s.name||'kamu'} sudah main ${Math.round(s.used/60)} menit hari ini. Tukar bintang di Daily Stars kalau mau tambah waktu, atau main lagi besok!`;
      lock.querySelector('#gsF').classList.remove('on');lock.querySelector('#gsE').textContent='';
      lock.style.display='flex';
      try{document.querySelectorAll('audio,video').forEach(a=>a.pause())}catch(e){}
      if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();
    }
  }else if(shown){shown='';lock.style.display='none'}
}

/* ---------- pencatatan waktu ---------- */
function tick(){
  const now=Date.now(),dt=Math.min(5,Math.max(0,(now-last)/1000));last=now;
  const d=today();if(pend.date!==d)pend={date:d,sec:0,s:-1};
  const s=state();
  if(s&&!s.why&&!hub&&!document.hidden){
    if(pend.s!==s.slot){flush();pend.s=s.slot}
    pend.sec+=dt;ls.s(LSP,JSON.stringify(pend))}
  if(now-lastFlush>15000)flush();
  paint();
}
function flush(){
  lastFlush=Date.now();
  if(!fs||!fam||!kidId||pend.sec<1)return;
  const d=pend.date,n=Math.round(pend.sec),si=pend.s;
  /* angka lokal langsung ditambahkan; snapshot server akan menimpanya dengan nilai yang sama */
  if(!(C.used&&C.used.date===d))C.used={date:d,sec:0,slots:{}};
  C.used.slots=C.used.slots||{};C.used.sec+=n;if(si>=0)C.used.slots[si]=(C.used.slots[si]||0)+n;
  pend={date:d,sec:0,s:si};ls.s(LSP,JSON.stringify(pend));saveCache();
  const up={days:{[d]:FV.increment(n)}};if(si>=0)up.slots={[d+'_'+si]:FV.increment(n)};
  fs.doc(`families/${fam}/gtime/${kidId}`).set(up,{merge:true}).catch(()=>{pend.sec+=n;C.used.sec-=n;if(si>=0)C.used.slots[si]-=n;saveCache()});
}
document.addEventListener('visibilitychange',()=>{last=Date.now();if(document.hidden)flush()});
addEventListener('pagehide',flush);

/* ---------- sambung ke Firestore ---------- */
const load=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.head.appendChild(s)});
async function connect(){
  unsub.forEach(u=>u());unsub=[];
  if(!fam)return;
  try{
    if(!window.FIREBASE_CONFIG)await load(ROOT+'config.js');
    if(!window.firebase)await load(FB+'firebase-app-compat.js');
    if(!window.firebase.firestore)await load(FB+'firebase-firestore-compat.js');
    if(!fs){fs=firebase.apps.length?firebase.app().firestore():firebase.initializeApp(window.FIREBASE_CONFIG).firestore();FV=firebase.firestore.FieldValue}
  }catch(e){return}
  const base=`families/${fam}/`;
  const pick=()=>{const k=kids.find(x=>x.id===kidId)||[...kids].sort((a,b)=>(a.order||0)-(b.order||0))[0];
    if(!k)return;if(kidId!==k.id){kidId=k.id;ls.s(LSK,kidId);watchTime()}
    C.kid=trimKid(k);saveCache();paint();document.dispatchEvent(new CustomEvent('gamesandy:limit'))};
  unsub.push(fs.collection(base+'kids').onSnapshot(s=>{kids=s.docs.map(x=>({...x.data(),id:x.id}));pick()},()=>{}));
  unsub.push(fs.doc(base+'app/rewards').onSnapshot(s=>{C.rewards=s.exists?(s.data().list||[]).map(r=>({id:r.id,kind:r.kind,minutes:r.minutes})):[];saveCache();paint()},()=>{}));
  unsub.push(fs.doc(base+'app/settings').onSnapshot(s=>{const v=s.exists?s.data():{};C.play=v.play||null;C.gs=v.gs||null;C.pin=v.pin||'';saveCache();paint()},()=>{}));
  watchTime();
}
let unT=null;
function watchTime(){
  if(unT){unT();unT=null}
  if(!fs||!kidId)return;
  unT=fs.doc(`families/${fam}/gtime/${kidId}`).onSnapshot(s=>{const d=today(),x=s.exists?s.data():{},sl={};for(const key in (x.slots||{}))if(key.startsWith(d+'_'))sl[key.slice(d.length+1)]=+x.slots[key]||0;C.used={date:d,sec:+((x.days||{})[d])||0,slots:sl};saveCache();paint();document.dispatchEvent(new CustomEvent('gamesandy:limit'))},()=>{});
}

/* ---------- API kecil untuk hub ---------- */
window.GameSandyLimit={
  state,
  family:()=>fam,
  free:()=>ls.g(LSFREE)==='1',
  unlock(pin,forever){if(!C.pin||String(pin)!==String(C.pin))return false;ls.s(LSFREE,forever?'1':today());paint();return true},
  hasPin:()=>!!C.pin,
  join(code){const f=normFam(code);if(f.length!==14)return false;fam=f;ls.s(LSF,f);ls.s(LSFREE,'');C={};kidId=ls.g(LSK);saveCache();connect();paint();return true},
  leave(){fam='';ls.s(LSF,'');C={};saveCache();unsub.forEach(u=>u());unsub=[];if(unT)unT();unT=null;paint()},
  relock(){ls.s(LSFREE,'');paint()}
};

function start(){if(started)return;started=true;paint();setInterval(tick,1000);connect()}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
