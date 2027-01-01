// Misi kerja sama: tiap lokasi punya cerita, markas, dan bos sendiri. Aturannya sama: kumpulkan barang, jaga markas, kalahkan bos.
export const MISI={
  desa:{judul:'Selamatkan Panen',barang:'Karung panen',c:0xe0b04a,inti:'Lumbung',bos:'Raja Golem',jurus:['lempar','panggil']},
  kuil:{judul:'Rahasia Piramida',barang:'Artefak emas',c:0xffcb35,inti:'Obelisk',bos:'Mumi Raksasa',jurus:['putar','panggil']},
  salju:{judul:'Api di Tengah Badai',barang:'Kristal es',c:0x8fe3ff,inti:'Tungku',bos:'Yeti',jurus:['lompat','lempar']},
  bajak:{judul:'Harta Karun',barang:'Peti harta',c:0xc9883a,inti:'Gudang harta',bos:'Kapten Gurita',jurus:['putar','lompat']},
  berapi:{judul:'Padamkan Gunung',barang:'Batu api',c:0xff7a1e,inti:'Mesin pendingin',bos:'Raja Magma',jurus:['lempar','putar']},
  bulan:{judul:'Pulang ke Bumi',barang:'Sel energi',c:0x5ff2ff,inti:'Pemancar',bos:'Robot Raksasa',jurus:['lompat','putar']}};
export const JAGA=60,N_BARANG=4,HP_INTI=950;
const q=(c,g)=>[[0,0,0,.5,.44,.5,c,g]];
// bentuk barang yang dikumpulkan
export const BARANG={
  desa:[[0,0,0,.46,.5,.4,0xd9b878],[0,.3,0,.24,.12,.22,0xd9b878],[0,.24,0,.28,.05,.26,0x8a5a2c],[0,0,-.205,.2,.2,.02,0x6fbf45]],
  kuil:[[0,-.16,0,.4,.12,.4,0xc98a1a],[0,.04,0,.24,.34,.2,0xffcb35],[0,.28,0,.28,.2,.24,0xffe778],[0,.3,-.13,.16,.06,.02,0x2f6fd0,1]],
  salju:[[0,0,0,.24,.56,.24,0x9fe6ff,1],[-.16,-.1,.05,.16,.34,.16,0x6fc4ee,1],[.16,-.08,-.04,.16,.38,.16,0xd6f6ff,1]],
  bajak:[[0,-.06,0,.56,.3,.4,0x8a5526],[0,.15,0,.58,.14,.42,0xa86a32],[0,.05,-.21,.12,.14,.03,0xffcb35],[-.22,0,0,.06,.42,.44,0xffcb35],[.22,0,0,.06,.42,.44,0xffcb35]],
  berapi:[...q(0x4a3038),[0,.02,0,.54,.14,.54,0xff7a1e,1],[0,.02,0,.16,.48,.54,0xffb52e,1]],
  bulan:[[0,0,0,.3,.46,.3,0x5ff2ff,1],[0,.26,0,.36,.1,.36,0xdfe6ee],[0,-.26,0,.36,.1,.36,0xdfe6ee]]};
// markas yang dijaga, tinggi sekitar 2 balok
export const INTI={
  desa:[[0,.8,0,1.1,1.6,1.1,0xa8352d],[0,1.7,0,1.3,.22,1.3,0x6b3f2a],[0,1.9,0,.9,.2,1.3,0x6b3f2a],[0,.55,-.56,.5,1.1,.03,0xf3ecdd],[0,1.35,-.56,.3,.26,.03,0xffe08a,1]],
  kuil:[[0,.15,0,1.2,.3,1.2,0xdcc07c],[0,1,0,.7,1.5,.7,0xecd9a0],[0,1.9,0,.5,.3,.5,0xffcb35],[0,1.2,-.36,.3,.3,.02,0x5ff2ff,1],[0,1.2,.36,.3,.3,.02,0x5ff2ff,1]],
  salju:[[0,.5,0,1.2,1,1.2,0x7d828c],[0,1.1,0,1,.2,1,0x5b5f68],[0,.5,-.61,.7,.6,.03,0xff8a2a,1],[0,1.5,0,.4,.7,.4,0x6d727c],[0,1.3,.0,.7,.16,.7,0xffb52e,1]],
  bajak:[[0,.55,0,1.3,1.1,1.0,0x8a5526],[0,1.25,0,1.36,.34,1.06,0xa86a32],[0,1,-.54,.26,.3,.06,0xffcb35],[-.5,.75,0,.12,1.5,1.1,0xffcb35],[.5,.75,0,.12,1.5,1.1,0xffcb35],[0,1.5,0,.9,.2,.7,0xffe778,1]],
  berapi:[[0,.6,0,1.2,1.2,1.2,0x8b97a8],[0,.7,0,1.26,.16,1.26,0x5ff2ff,1],[0,1.4,0,.8,.4,.8,0x5b6678],[0,1.75,0,1.1,.12,.2,0xdfe6ee],[0,1.75,0,.2,.12,1.1,0xdfe6ee]],
  bulan:[[0,.3,0,1.2,.6,1.2,0xdfe6ee],[0,1,0,.3,1.2,.3,0x8b97a8],[0,1.65,0,1.1,.12,1.1,0xdfe6ee],[0,1.8,0,.5,.2,.5,0xaeb7c6],[0,2,0,.14,.3,.14,0xff5d4d,1]]};
// bos: warna badan, warna gelap, mata dan nyala, hiasan, lalu kotak tambahan di kepala
export const BOS={
  kuil:[0xe8dcc0,0xbfae88,0x5ff2ff,0xffcb35,[[0,.56,0,.6,.14,.56,0xffcb35],[-.34,.3,0,.1,.5,.4,0x2f6fd0],[.34,.3,0,.1,.5,.4,0x2f6fd0],[0,.7,-.24,.1,.2,.08,0xffe778]]],
  salju:[0xf4f8ff,0xb9cdea,0x3b9bff,0x8fe3ff,[[-.3,.5,0,.12,.3,.12,0x8a94ad],[.3,.5,0,.12,.3,.12,0x8a94ad],[0,.5,0,.46,.12,.46,0xffffff],[0,-.02,-.24,.34,.16,.08,0xffffff]]],
  bajak:[0x8a4fb0,0x5f3380,0xffe778,0xff7ac8,[[0,.5,0,.84,.08,.6,0xffcb35],[0,.62,0,.78,.2,.5,0x22242e],[0,.66,-.26,.2,.16,.03,0xffffff],[-.16,-.06,-.28,.08,.3,.08,0xa66ccc],[0,-.1,-.28,.08,.36,.08,0xa66ccc],[.16,-.06,-.28,.08,.3,.08,0xa66ccc]]],
  berapi:[0x4a3a42,0x2c2228,0xffb52e,0xff7a1e,[[0,.54,0,.4,.14,.4,0xff7a1e,1],[-.14,.68,0,.12,.2,.12,0xffb52e,1],[.12,.72,.06,.12,.26,.12,0xffb52e,1]]],
  bulan:[0xdfe6ee,0x8b97a8,0xff3b5c,0x5ff2ff,[[0,.52,0,.3,.12,.3,0x8b97a8],[0,.68,0,.06,.24,.06,0x8b97a8],[0,.84,0,.14,.12,.14,0xff3b5c,1],[-.32,.26,0,.1,.24,.24,0x3b7bdf],[.32,.26,0,.1,.24,.24,0x3b7bdf]]]};
