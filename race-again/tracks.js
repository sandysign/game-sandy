// Data trek dan pembalap RACE AGAIN (semua orisinal). Titik: [x, tinggi, z]
export const TRACKS=[
 {id:'pantai',name:'Pantai Kelapa',desc:'Santai, tikungan lebar',top:0x1763c9,mid:0x55b7f2,low:0xd6f3ff,sunC:0xffe2a8,cloud:0xffffff,cloudS:0x9fc4e6,clouds:.5,sun:[.55,.62,.35],sunI:3.4,hemi:[0xbfe4ff,0xb58a4e,.75],bounce:0xc9a86a,fog:0xb5e2f5,ground:0xe3bf7c,hill:0x4f9a35,water:0x14a3b8,
  pts:[[0,0,0],[90,0,0],[170,3,20],[200,7,90],[150,9,140],[70,5,120],[20,3,160],[40,7,230],[-40,9,270],[-120,5,220],[-110,2,130],[-170,1,70],[-130,0,5]]},
 {id:'gurun',name:'Ngarai Merah',desc:'Naik turun, banyak lompatan',top:0x2f58b8,mid:0xf0a884,low:0xffe0a8,sunC:0xffd2a0,cloud:0xffe9cc,cloudS:0xc9607a,clouds:.52,sun:[.75,.38,-.3],sunI:3.1,hemi:[0xb9c4ff,0xb07850,.95],bounce:0xc96a3a,fog:0xf7c79c,ground:0xdc9a62,hill:0xb8683c,water:null,
  pts:[[0,0,0],[100,4,-10],[190,12,-50],[270,14,0],[260,7,90],[180,4,110],[130,9,70],[80,13,110],[110,8,190],[40,3,240],[-50,6,200],[-40,12,120],[-110,8,80],[-150,2,10],[-80,0,-20]]},
 {id:'salju',name:'Puncak Salju',desc:'Berkelok, paling menantang',top:0x101c5e,mid:0x3f6fd8,low:0xf2b6d8,sunC:0xffd9c0,cloud:0xdfe6ff,cloudS:0x6f7fc9,clouds:.56,aurora:.7,sun:[-.5,.42,.6],sunI:2.9,hemi:[0xa9c4ff,0x8fa0d8,.85],bounce:0xc4d4f5,fog:0xa9bdf0,ground:0xe8f1ff,hill:0xd3e2fb,water:null,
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
