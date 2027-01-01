// Siang, malam, dan cuaca. Semuanya dihitung dari waktu permainan dan nomor peta,
// jadi semua perangkat dalam satu ruangan melihat langit yang sama.
export const PERIOD=240,SLOT=50;
// cuaca khas tiap lokasi; bulan tidak punya udara, jadi tidak berubah
export const JENIS={desa:'hujan',bajak:'hujan',kuil:'pasir',salju:'salju',berapi:'abu'};
const sm=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
const h=(s,k)=>{let t=Math.imul((s|0)^Math.imul(k+1,0x9E3779B1),0x85EBCA6B);t^=t>>>13;t=Math.imul(t,0xC2B2AE35);return((t^t>>>16)>>>0)/4294967296};
// 0 cerah, 1 hujan/salju/pasir/abu, 2 kabut; babak pertama cerah, babak kedua pasti ada cuaca
const kind=(s,k)=>{const r=h(s,k);return k<=0?0:k===1?(r<.7?1:2):r<.42?0:r<.8?1:2};
export function suasana(id,seed,ct){
  if(!JENIS[id])return{tetap:true,n:0,dusk:0,wet:0,fog:0,sunI:1,moonI:0,dir:null,moon:false};
  const p=(ct/PERIOD+.1)%1,n=sm(.43,.53,p)*(1-sm(.88,.97,p)),dusk=Math.max(0,1-Math.abs(p-.47)/.07,1-Math.abs(p-.94)/.06);
  const u=((p+.07)%1)/.56,moon=u>1,v=moon?(u-1)/.786:u,a=Math.PI*v,e=sm(0,.09,v)*(1-sm(.91,1,v));
  const dir=moon?[Math.cos(a)*.7,.75+.35*Math.sin(a),-.45]:[Math.cos(a),.36+.75*Math.sin(a),.42];
  const k=Math.floor(ct/SLOT),f=sm(0,7,ct-k*SLOT),A=kind(seed,k-1),B=kind(seed,k),w=q=>(A===q?1-f:0)+(B===q?f:0);
  return{n,dusk,wet:w(1),fog:w(2),sunI:moon?0:e,moonI:moon?e:0,dir,moon}}
