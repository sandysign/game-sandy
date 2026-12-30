// Data trek dan pembalap RACE AGAIN (semua orisinal). Titik: [x, tinggi, z]
export const TRACKS=[
 {id:'pantai',name:'Pantai Kelapa',desc:'Santai, tikungan lebar',sky:0x7fd6ff,fog:0xbfeaff,ground:0xf3d793,hill:0x8fd16a,road:'#8c7f86',edge:['#ff5b4a','#ffffff'],water:0x2bb7d9,tree:'palm',sun:0xfff1cf,
  pts:[[0,0,0],[90,0,0],[170,3,20],[200,7,90],[150,9,140],[70,5,120],[20,3,160],[40,7,230],[-40,9,270],[-120,5,220],[-110,2,130],[-170,1,70],[-130,0,5]]},
 {id:'gurun',name:'Ngarai Merah',desc:'Naik turun, banyak lompatan',sky:0xffb36b,fog:0xffd3a1,ground:0xd9793f,hill:0xb4532c,road:'#6d5560',edge:['#ffd23c','#3a2430'],water:null,tree:'cactus',sun:0xffe0b0,
  pts:[[0,0,0],[100,4,-10],[190,12,-50],[270,14,0],[260,7,90],[180,4,110],[130,9,70],[80,13,110],[110,8,190],[40,3,240],[-50,6,200],[-40,12,120],[-110,8,80],[-150,2,10],[-80,0,-20]]},
 {id:'salju',name:'Puncak Salju',desc:'Berkelok, paling menantang',sky:0x5a6fc9,fog:0xaec3f2,ground:0xeef5ff,hill:0xcfe0fb,road:'#66769c',edge:['#45d0ff','#ffffff'],water:null,tree:'pine',sun:0xe8eeff,
  pts:[[0,0,0],[80,3,20],[130,9,90],[210,13,100],[280,9,50],[350,13,90],[340,18,180],[250,14,210],[170,8,180],[100,12,220],[10,14,235],[-45,9,170],[15,5,115],[-45,3,60],[-90,1,10],[-50,0,-30]]}
];
// sp: kecepatan, ac: akselerasi, tn: belok (1 = rata-rata)
export const RACERS=[
 {id:'rubi',name:'Rubi',kind:'Rubah',c:0xff7a2f,c2:0xfff0dc,kart:0x2f7bff,ear:'tri',sp:1,ac:1,tn:1},
 {id:'momo',name:'Momo',kind:'Monyet',c:0x8a5636,c2:0xf2c79b,kart:0xffc21f,ear:'round',sp:.985,ac:1.1,tn:1.05},
 {id:'poci',name:'Poci',kind:'Panda',c:0xffffff,c2:0xffffff,kart:0xe8394a,ear:'round',earC:0x26232b,sp:1.015,ac:.93,tn:.96},
 {id:'kodi',name:'Kodi',kind:'Katak',c:0x55c943,c2:0xe6f7a8,kart:0x9a4dff,ear:'eye',sp:.98,ac:1.15,tn:1.08},
 {id:'bara',name:'Bara',kind:'Badak',c:0x8e96ab,c2:0xb9c0d2,kart:0xff6a1f,ear:'horn',sp:1.03,ac:.86,tn:.92},
 {id:'lili',name:'Lili',kind:'Kelinci',c:0xffb7d0,c2:0xffffff,kart:0x25c4a6,ear:'long',sp:.985,ac:1.08,tn:1.07},
 {id:'gigi',name:'Gigi',kind:'Buaya',c:0x2f9e6b,c2:0xd9eeb0,kart:0xf2e23a,ear:'snout',sp:1.02,ac:.92,tn:.95},
 {id:'tiko',name:'Tiko',kind:'Harimau',c:0xffa62b,c2:0xffffff,kart:0x33333f,ear:'round',stripe:1,sp:1.01,ac:.97,tn:.98}
];
