// Jalur kereta tambang di Gunung Berapi: lingkaran yang naik ke atas kawah lalu turun lagi.
// Dipakai pembuat peta juga, jadi hanya + - * / dan akar (tanpa Math.sin) supaya sama di semua perangkat.
const N=240,C=36,halus=q=>q*q*(3-2*q),P=[];
{for(let i=0;i<N;i++){const t=(i/N*4+.5)%4,k=Math.floor(t),f=(t-k)*2-1,[a,b]=[[1,f],[-f,1],[-1,-f],[f,-1]][k],l=Math.sqrt(a*a+b*b),u=i/N,h=u<.5?0:1,v=(u-h*.5)*2,n=halus(v<.5?v*2:2-v*2);
  // h=0: lewat selatan, bukit kecil. h=1: lewat utara, menanjak sampai di atas lava
  const r=17-(h?13.4:4.5)*n,y=11.3+(h?11:4.2)*n;P.push([C+a/l*r,y,C+b/l*r])}}
const S=[0];for(let i=0;i<N;i++){const a=P[i],b=P[(i+1)%N],x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2];S.push(S[i]+Math.sqrt(x*x+y*y+z*z))}
export const REL=P,PANJANG=S[N];
export const bungkus=s=>((s%PANJANG)+PANJANG)%PANJANG;
// letak dan arah di jarak s sepanjang rel
export function rel(s){s=bungkus(s);let a=0,b=N;while(b-a>1){const m=a+b>>1;if(S[m]<=s)a=m;else b=m}const p=P[a],q=P[(a+1)%N],l=S[a+1]-S[a],k=(s-S[a])/l,o=P[(a+2)%N],L=S[(a+1)%N+1]-S[(a+1)%N],d=j=>{const u=(q[j]-p[j])/l,v=(o[j]-q[j])/L;return u+(v-u)*k};
  return{x:p[0]+(q[0]-p[0])*k,y:p[1]+(q[1]-p[1])*k,z:p[2]+(q[2]-p[2])*k,dx:d(0),dy:d(1),dz:d(2)}}
