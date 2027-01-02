// Mode Bangun Markas: siang untuk membangun benteng, malam untuk bertahan dari serangan monster.
import {B} from './world.js';
export const MALAM=5,T_AWAL=300,T_SIANG=90,BALOK_AWAL=120,BALOK_SIANG=60,BALOK_MAX=250,HP_MARKAS=1100;
// paling lama satu malam; setelah itu matahari terbit dan sisa monster menghilang
export const T_MALAM=120,T_BOS=240;
// pilihan balok: h = harga dalam balok, d = tembok 3x3 sekaligus
export const PAL=[{n:'Kayu',b:B.PLANK,h:1,u:5},{n:'Batu',b:B.COBBLE,h:2,u:9},{n:'Tembok',b:B.PLANK,h:1,u:5,d:1},{n:'Lampu',b:B.LAMP,h:2,u:24},{n:'Duri',b:B.DURI,h:3,u:41},{n:'Menara',b:B.MENARA,h:15,u:42}];
export const HARGA={[B.COBBLE]:2,[B.LAMP]:2,[B.DURI]:3,[B.MENARA]:15};
// berapa kali monster harus memukul sampai balok pecah
export const KUAT={[B.PLANK]:2,[B.CRATE]:2,[B.COBBLE]:4,[B.LAMP]:1,[B.DURI]:2,[B.MENARA]:4};
export const MENARA={max:4,jarak:16,dmg:12,jeda:1},DURI={dmg:9,jeda:.6};
// isi serangan malam ke-n untuk p pemain
export const serangan=(n,p)=>{const L=[],c=3+n*3+(p-1)*(n+1);for(let i=0;i<c;i++){const r=Math.random();L.push(n>=3&&r<.07+n*.025?'golem':n>=2&&r<.4?'jamur':'slimo')}if(n===MALAM)L.splice(3,0,'raja');return L};
// jam langit: siang saat membangun, menjelang malam senja, lalu malam
export const jam=(s,n,t)=>240*(n-1)+(s?139:36+Math.max(0,1-t/12)*62);
