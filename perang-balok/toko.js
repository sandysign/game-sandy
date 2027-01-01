// Hadiah: kostum tambahan dan warna senjata yang dibuka dengan koin dari bermain. Tidak ada pembelian uang sungguhan.
// kotak: [x,y,z tengah, lebar, tinggi, dalam, warna, terang?]; topi menempel di kepala, punggung menempel di badan
const pita=(y,c)=>[0,y,0,.56,.07,.56,c];
export const TOPI=[
  {id:'pesta',n:'Topi Pesta',h:40,k:[[0,.55,0,.38,.12,.38,0xff5ad0],[0,.67,0,.28,.12,.28,0x5ff2ff],[0,.79,0,.18,.12,.18,0xffd34d],[0,.89,0,.1,.1,.1,0xffffff]]},
  {id:'koboi',n:'Topi Koboi',h:60,k:[[0,.52,0,.9,.06,.82,0x9a6a3c],[-.42,.58,0,.06,.08,.7,0x9a6a3c],[.42,.58,0,.06,.08,.7,0x9a6a3c],[0,.66,0,.46,.26,.46,0xb07c48],pita(.58,0x5b3a20)]},
  {id:'bajak',n:'Topi Bajak Laut',h:90,k:[[0,.53,0,.8,.06,.58,0xffcb35],[0,.63,0,.76,.16,.5,0x22242e],[0,.76,.02,.5,.14,.34,0x22242e],[0,.66,-.26,.18,.15,.03,0xffffff],[-.04,.67,-.28,.04,.05,.02,0x22242e],[.04,.67,-.28,.04,.05,.02,0x22242e]]},
  {id:'naga',n:'Tanduk Naga',h:120,k:[pita(.5,0x8a2c22),[-.22,.64,0,.12,.24,.12,0xffe2a8],[.22,.64,0,.12,.24,.12,0xffe2a8],[-.27,.8,.02,.08,.14,.08,0xfff6e0],[.27,.8,.02,.08,.14,.08,0xfff6e0],[0,.58,.0,.08,.14,.1,0xff7a1e],[0,.54,.2,.08,.16,.1,0xff7a1e],[0,.4,.31,.08,.14,.1,0xff7a1e]]},
  {id:'astro',n:'Helm Astronot',h:160,k:[[0,.28,.09,.68,.64,.56,0xf4f6fb],[0,.6,0,.68,.08,.66,0xf4f6fb],[0,-.03,0,.68,.08,.66,0x9aa6b8],[-.33,.28,-.2,.05,.56,.18,0xf4f6fb],[.33,.28,-.2,.05,.56,.18,0xf4f6fb],[-.38,.28,0,.08,.2,.2,0xff7a1e],[.38,.28,0,.08,.2,.2,0xff7a1e],[0,.69,.1,.08,.12,.08,0x5ff2ff,1]]},
  {id:'mahkota',n:'Mahkota Raja',h:250,k:[[0,.55,0,.56,.1,.56,0xffcb35],[-.23,.66,-.23,.1,.14,.1,0xffe778],[.23,.66,-.23,.1,.14,.1,0xffe778],[-.23,.66,.23,.1,.14,.1,0xffe778],[.23,.66,.23,.1,.14,.1,0xffe778],[0,.69,-.24,.12,.2,.08,0xffe778],[0,.58,-.29,.1,.09,.03,0xff3b5c,1],[-.19,.57,-.29,.06,.06,.03,0x5ff2ff,1],[.19,.57,-.29,.06,.06,.03,0x5ff2ff,1]]}];
export const PUNGGUNG=[
  {id:'ransel',n:'Ransel Petualang',h:50,k:[[0,.02,.27,.4,.46,.22,0x3fa06b],[0,-.06,.4,.28,.2,.08,0x2f7a50],[0,.3,.27,.46,.12,.16,0xd9a860],[-.15,.1,-.16,.06,.44,.03,0x2f7a50],[.15,.1,-.16,.06,.44,.03,0x2f7a50]]},
  {id:'jubah',n:'Jubah Merah',h:100,k:[[0,.3,.19,.56,.1,.08,0xffcb35],[0,-.1,.22,.54,.74,.05,0xd8433b],[0,-.46,.25,.6,.14,.05,0xb5342c]]},
  {id:'roket',n:'Ransel Roket',h:180,k:[[-.14,.02,.28,.2,.5,.22,0xe2e7ee],[.14,.02,.28,.2,.5,.22,0xe2e7ee],[-.14,.31,.28,.14,.1,.14,0xe0483e],[.14,.31,.28,.14,.1,.14,0xe0483e],[0,.06,.28,.1,.2,.12,0x3b4a66],[-.14,-.29,.28,.14,.12,.14,0xffb52e,1],[.14,-.29,.28,.14,.12,.14,0xffb52e,1]]},
  {id:'sayap',n:'Sayap Putih',h:300,k:[[0,.1,.2,.16,.3,.1,0xe9eef8],[-.26,.22,.24,.4,.24,.06,0xffffff],[.26,.22,.24,.4,.24,.06,0xffffff],[-.5,.3,.26,.24,.36,.06,0xf4f8ff],[.5,.3,.26,.24,.36,.06,0xf4f8ff],[-.34,-.02,.25,.26,.26,.05,0xdfe8fa],[.34,-.02,.25,.26,.26,.05,0xdfe8fa],[-.54,.02,.27,.14,.24,.05,0xdfe8fa],[.54,.02,.27,.14,.24,.05,0xdfe8fa]]}];
// w = gelap, sedang, terang, aksen
export const WARNA=[
  {id:'hutan',n:'Hutan',h:30,w:[0x1f3d2b,0x3f8a4a,0x9fd46a,0xd9a860]},{id:'es',n:'Es',h:50,w:[0x2b5c8a,0x6fc4ee,0xe6f8ff,0xffffff]},
  {id:'lava',n:'Lava',h:70,w:[0x3a1a18,0xc9371e,0xff8a2a,0xffd34d]},{id:'permen',n:'Permen',h:70,w:[0x8a3a9a,0xff7ac8,0xffd6ef,0x7df0e0]},
  {id:'galaksi',n:'Galaksi',h:140,w:[0x17123a,0x4a35a8,0xb48cff,0x5ff2ff]},{id:'emas',n:'Emas',h:220,w:[0x8a5a12,0xffc42e,0xffe98a,0xffffff]}];
export const JENIS_TOKO=[['topi','Topi',TOPI],['punggung','Punggung',PUNGGUNG],['warna','Warna senjata',WARNA]];
export const cari=(j,id)=>JENIS_TOKO.find(t=>t[0]===j)[2].find(x=>x.id===id)||null;
// kostum dikirim ke teman sebagai satu tulisan pendek: topi.punggung.warna
export const gabung=s=>[s.topi,s.punggung,s.warna].map(x=>x||'').join('.');
export const pisah=t=>{const a=String(t||'').slice(0,40).split('.');return{topi:cari('topi',a[0])?.id||'',punggung:cari('punggung',a[1])?.id||'',warna:cari('warna',a[2])?.id||''}};
// koin yang didapat
export const KOIN={slimo:1,jamur:2,golem:4,raja:15,lawan:2,menang:20,selesai:5,misi:30,babak:2};
