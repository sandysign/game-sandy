// Kart dan pembalap (orisinal). Tiap pembalap punya bentuk wajah sendiri; bagian yang bergerak dipisah.
import * as T from './lib/engine.min.js';
import {g,merge,ball,cyl,cone,cap,rbox,tube,warp,dress,std} from './look.js';
const DK=0x1b1822,WH=0xfffaf0,CH=0xd5dae4;
let mats=null;
function M(){return mats||(mats={
  paint:dress(new T.MeshPhysicalMaterial({vertexColors:true,roughness:.32,metalness:.12,clearcoat:1,clearcoatRoughness:.08}),{scale:3,amt:.05,rim:.4}),
  fur:std(0xffffff,{vertexColors:true,roughness:.92},{scale:13,amt:.17,rim:.75,rimC:0xfff0d8}),
  matte:std(0xffffff,{vertexColors:true,roughness:.78},{scale:9,amt:.12,rim:.3}),
  chrome:new T.MeshStandardMaterial({vertexColors:true,roughness:.2,metalness:.92}),
  eye:new T.MeshPhysicalMaterial({vertexColors:true,roughness:.12,clearcoat:1})})}
const dark=(c,k=.6)=>new T.Color(c).multiplyScalar(k).getHex(),lite=(c,k=.35)=>new T.Color(c).lerp(new T.Color(0xffffff),k).getHex();
// panjang moncong, lebar, tinggi, posisi y; warna iris; alis
const FACE={
 rubi:{sn:[.52,.3,.23,-.2],iris:0x2fae4e,brow:0x8a2f10,nose:[.13,.1],top:0xff9a3d},
 momo:{sn:[.36,.46,.36,-.24],iris:0x6b3a17,brow:0x3d2010,nose:[.1,.05],mask:1,top:0xa56a42},
 poci:{sn:[.36,.38,.28,-.22],iris:0x3a63c9,brow:0x1b1822,nose:[.14,.1],patch:1,top:0xffffff},
 kodi:{sn:[.3,.62,.26,-.22],iris:0xd98a00,brow:0x2a7a20,nose:null,top:0x7fe05a},
 bara:{sn:[.52,.44,.36,-.24],iris:0x5a3d99,brow:0x4d5366,nose:null,top:0xb3bbcf},
 lili:{sn:[.3,.32,.23,-.22],iris:0xc2378a,brow:0xb8517c,nose:[.09,.07],noseC:0xe8508a,buck:1,top:0xffd5e4},
 gigi:{sn:[.86,.36,.2,-.18],iris:0xe0a800,brow:0x145c3c,nose:null,fang:1,top:0x52c78a},
 tiko:{sn:[.38,.4,.3,-.22],iris:0x2f9fd0,brow:0x33222a,nose:[.13,.09],stripes:1,top:0xffbe55}};
function face(r){
  const f=FACE[r.id],F=[],E=[],Y=[];const [sl,sw,sh,sy]=f.sn,c=r.c,big=r.ear==='eye';
  F.push(g(warp(ball(.76,.72,.7,26),v=>{const k=1-.16*Math.max(0,-v.y);v.x*=k+(v.y<0?.12:0);if(v.y>.2)v.z*=.96}),dark(c,.86),0,0,0,{top:f.top}));
  F.push(g(ball(.3,.22,.3),c,.5,-.24,.22),g(ball(.3,.22,.3),c,-.5,-.24,.22));
  if(f.mask)F.push(g(ball(.56,.42,.3),r.c2,0,.12,.46));
  F.push(g(warp(ball(sw,sh,sl,22),v=>{const t=(v.z/sl+1)/2;v.x*=1.12-.28*t;v.y+=.05*t}),r.id==='gigi'||r.id==='bara'||r.id==='kodi'?c:r.c2,0,sy,.36+sl*.42,{top:r.id==='gigi'?f.top:undefined}));
  F.push(g(ball(sw*.86,sh*.55,sl*.86),r.c2,0,sy-sh*.52,.34+sl*.4)); // dagu
  const mz=.36+sl*.42+sl*.6,my=sy-sh*.18;
  // seringai lebar dengan gigi
  const gr=(R,tb,col,z,sq)=>g(new T.TorusGeometry(R,tb,8,22,Math.PI*.86).rotateZ(Math.PI*1.07).scale(1,sq,.7),col,0,my+.06,z);
  const gw=sw*.72;if(r.id==='gigi'){for(const x of[-1,1])for(let i=0;i<5;i++)Y.push(g(cone(.05,.15,6),WH,x*(sw*.98-i*.035),sy-.14,.36+i*.2,{rx:Math.PI,rz:x*.15}));F.push(g(ball(.09,.07,.09),f.top,.14,sy+.17,1.42),g(ball(.09,.07,.09),f.top,-.14,sy+.17,1.42),g(ball(.03),DK,.14,sy+.2,1.5),g(ball(.03),DK,-.14,sy+.2,1.5))}
  else{F.push(gr(gw,.085,0x5a1a22,mz-.06,.5));Y.push(gr(gw*.97,.058,WH,mz-.025,.5));for(const x of[-1,1])F.push(g(ball(.05),c,x*gw*1.02,my+.09,mz-.12))}
  if(f.buck)for(const x of[-1,1])Y.push(g(rbox(.1,.17,.05,.02),WH,x*.056,my-.13,mz+.03));
  if(f.nose)Y.push(g(ball(f.nose[0]*1.15,f.nose[1]*1.15,.09),f.noseC||DK,0,sy+sh*.72,.36+sl*.42+sl*.72));
  if(r.id==='momo'||r.id==='kodi')for(const x of[-1,1])F.push(g(ball(.035),0x3a2418,x*.09,sy+sh*.62,.36+sl*.42+sl*.72));
  if(r.id==='bara')F.push(g(cone(.17,.72,12),0xfff0cf,0,sy+.42,1.02,{rx:.62}),g(cone(.11,.3,10),0xfff0cf,0,sy+.4,.72,{rx:.3}),g(ball(.05),0x4a4f60,.15,sy+.1,1.08),g(ball(.05),0x4a4f60,-.15,sy+.1,1.08));
  // mata besar dengan kelopak yang bikin raut bersemangat
  const ex=big?.34:.225,ey=big?.62:.2,ez=big?.3:.56,er=big?.27:.235;
  for(const x of[-1,1]){
    if(f.patch)F.push(g(ball(.26,.3,.16),0x201d28,x*.29,.15,.52,{rz:x*.45}));
    if(big)F.push(g(ball(.33),c,x*ex,ey-.04,ez-.1));
    Y.push(g(ball(er,er*1.22,.17,18),0xffffff,x*ex,ey,ez,{ry:x*.16}));
    Y.push(g(ball(.125,.15,.06,16),f.iris,x*(ex-.045),ey-.01,ez+.145),g(ball(.07,.09,.05,14),0x0d0b12,x*(ex-.05),ey-.01,ez+.178),g(ball(.03),0xffffff,x*(ex-.05)+.045,ey+.055,ez+.215));
    F.push(g(new T.SphereGeometry(1,18,10,0,6.3,0,1.25).scale(er*1.1,er*1.32,.2),f.patch?0x201d28:dark(c,.92),x*ex,ey+.015,ez,{ry:x*.16,rz:x*.3,rx:-.12}));
    F.push(g(cap(.055,.26,8),f.brow,x*(ex+.03),ey+er*1.22,ez+.12,{rz:Math.PI/2+x*.38}))}
  if(f.stripes)for(const x of[-1,1])for(const [y,z,a]of[[.3,.1,.5],[.05,.22,.2],[-.16,.3,-.1]])F.push(g(cone(.07,.42,6),0x33222a,x*.7,y,z,{rz:x*(1.5+a),s:[1,1,.6]}));
  if(f.stripes)for(const x of[-.18,0,.18])F.push(g(cone(.06,.36,6),0x33222a,x,.66,.2,{rx:.9,s:[1,1,.5]}));
  // jambul
  const tuft=(col,l)=>l.forEach(([x,y,z,a,b,h])=>F.push(g(cone(.13,h||.42,8),col,x,y,z,{rx:a,rz:b})));
  if(r.id==='rubi'){tuft(f.top,[[0,.8,.12,-.6,0,.5],[.13,.76,.1,-.5,-.4],[-.13,.76,.1,-.5,.4]]);for(const x of[-1,1])for(const k of[0,1,2])F.push(g(cone(.13,.42,6),r.c2,x*(.7-k*.03),-.1-k*.16,.06,{rz:-x*(1.75+k*.25)}))}
  if(r.id==='momo')tuft(0x5a3420,[[0,.8,.1,.5,0,.4],[.14,.75,.05,.4,-.5,.36],[-.14,.75,.05,.4,.5,.36]]);
  if(r.id==='lili')tuft(0xffffff,[[0,.72,.28,.9,0,.34],[.12,.7,.24,.8,-.4,.3],[-.12,.7,.24,.8,.4,.3]]);
  if(r.id==='tiko')tuft(WH,[[.62,-.32,.1,0,-2.1,.4],[-.62,-.32,.1,0,2.1,.4],[.55,-.46,.14,0,-2.6,.34],[-.55,-.46,.14,0,2.6,.34]]);
  if(r.id==='gigi')for(let i=0;i<4;i++)F.push(g(cone(.11,.28,6),0xf2c53d,0,.72-i*.14,-.1-i*.2,{rx:-.4-i*.4}));
  if(r.id==='poci')F.push(g(new T.TorusGeometry(.66,.09,8,26).rotateX(Math.PI/2),0xe8394a,0,.42,0),g(cone(.13,.42,8),0xe8394a,-.2,.4,-.74,{rx:-2.2}),g(cone(.13,.42,8),0xe8394a,.12,.36,-.76,{rx:-2.5}));
  if(r.id==='momo')F.push(g(new T.TorusGeometry(.7,.05,8,26).rotateX(1.35),0x1b1822,0,.36,0));
  // telinga
  const ec=r.earC??c;for(const x of[-1,1]){
    if(r.ear==='tri')E.push(g(cone(.27,.72,12),ec,x*.44,.28,0,{rz:-x*.3,s:[1,1,.55]}),g(cone(.17,.52,10),0x4a2016,x*.44,.26,.08,{rz:-x*.3,s:[1,1,.5]}),g(cone(.13,.26,8),0x3a1a14,x*.52,.52,0,{rz:-x*.3,s:[1,1,.6]}));
    if(r.ear==='round')E.push(g(ball(.27,.27,.12),ec,x*(r.id==='momo'?.82:.56),r.id==='momo'?-.45:.12,-.04),g(ball(.17,.17,.08),r.id==='poci'?0x4a4454:r.c2,x*(r.id==='momo'?.83:.56),r.id==='momo'?-.45:.12,.06));
    if(r.ear==='long')E.push(g(warp(ball(.17,.62,.1,16),v=>{v.x+=x*.18*v.y*v.y;v.z-=.22*Math.max(0,v.y)}),ec,x*.28,.52,0,{rz:-x*.16}),g(warp(ball(.1,.48,.06,14),v=>{v.x+=x*.18*v.y*v.y;v.z-=.22*Math.max(0,v.y)}),0xff8fb8,x*.28,.52,.07,{rz:-x*.16}));
    if(r.ear==='horn')E.push(g(ball(.13,.25,.09),ec,x*.5,.12,0,{rz:-x*.4}),g(ball(.08,.17,.06),0xd59aa8,x*.5,.12,.06,{rz:-x*.4}))}
  if(!E.length)E.push(g(ball(.01),c));
  return {F,E,Y};
}
function tail(r){const c=r.c;return merge({
  rubi:()=>[g(warp(ball(.27,.27,.75,16),v=>{v.y+=.35*(v.z*v.z);v.multiplyScalar(1)}),c,0,.1,-.55),g(ball(.2,.2,.26),r.c2,0,.36,-1.18)],
  momo:()=>[g(tube([[0,0,0],[0,.05,-.6],[0,.55,-1],[.2,1,-.85],[.3,.85,-.6]],.075),c)],
  tiko:()=>[g(tube([[0,0,0],[0,.05,-.6],[0,.5,-1],[0,.95,-1.05]],.085),c),g(ball(.12,.2,.12),0x33222a,0,1.02,-1.05)],
  gigi:()=>[g(warp(cone(.28,1.3,10).rotateX(-Math.PI/2),v=>{v.y+=.12*v.z*v.z}),c,0,.05,-.6)],
  lili:()=>[g(ball(.22),0xffffff,0,.1,-.2)],poci:()=>[g(ball(.17),0x201d28,0,.1,-.15)]
}[r.id]?.()||[g(ball(.02),c)])}
export function buildKart(r){
  const m=M(),grp=new T.Group(),body=new T.Group();grp.add(body);const k=r.kart,k2=dark(k,.55),k3=lite(k,.55);
  const add=(l,mt,p=body,sh=true)=>{const x=new T.Mesh(merge(l),mt);x.castShadow=sh;x.receiveShadow=true;p.add(x);return x};
  // bodi: hidung meruncing, sayap samping, spatbor
  const nose=warp(rbox(1.35,.62,1.9,.24,5),v=>{const t=(v.z+.95)/1.9;v.x*=1.12-.42*t*t;if(v.y>0)v.y*=1-.42*t;v.y-=.03*t});
  const pod=x=>warp(rbox(.62,.5,1.5,.2,4),v=>{const t=(v.z+.75)/1.5;v.y*=1-.35*t;v.x+=x*.08*(1-t)});
  const fend=(x,z,rr,w)=>g(new T.TorusGeometry(rr,.13,8,14,Math.PI*.75).rotateY(Math.PI/2).scale(w,1,1),k,x,rr*.86,z,{rx:-.35});
  add([g(nose,k,0,.62,.72),g(rbox(1.5,.34,2.9,.14,3),k2,0,.4,-.05),g(pod(1),k,.92,.58,-.2),g(pod(-1),k,-.92,.58,-.2),
    g(rbox(.3,.04,1.72,.02,2),WH,0,.915,.7,{rx:.075}),g(rbox(.09,.05,1.6,.02,2),k3,.27,.9,.68,{rx:.075}),g(rbox(.09,.05,1.6,.02,2),k3,-.27,.9,.68,{rx:.075}),
    fend(1.12,1.12,.56,2.6),fend(-1.12,1.12,.56,2.6),fend(1.24,-1.12,.72,3.2),fend(-1.24,-1.12,.72,3.2),
    g(warp(rbox(2.35,.13,.72,.06,3),v=>{v.y+=.09*v.x*v.x}),k,0,1.72,-1.72,{rx:-.2}),g(rbox(.09,.5,.8,.04,2),k3,1.2,1.9,-1.72),g(rbox(.09,.5,.8,.04,2),k3,-1.2,1.9,-1.72),
    g(cyl(.3,.3,.05,20),WH,0,.93,.02,{rx:.1}),g(warp(rbox(1.25,.95,.24,.12,4),v=>{v.z-=.14*(1-v.x*v.x)}),k2,0,1.12,-.92,{rx:-.16})],m.paint);
  // krom: bumper, mesin, knalpot
  const ch=[g(tube([[-.98,0,-.15],[-.8,0,.22],[0,.02,.36],[.8,0,.22],[.98,0,-.15]],.1,20),CH,0,.42,1.75),g(tube([[-.7,0,-.1],[0,.02,.12],[.7,0,-.1]],.06,14),CH,0,.62,1.86),
    g(rbox(.82,.5,.5,.08),0x8d94a6,0,.86,-1.4),g(tube([[.55,0,0],[.55,1.02,-.1]],.05,4),CH,.0,.7,-1.6),g(tube([[-.55,0,0],[-.55,1.02,-.1]],.05,4),CH,0,.7,-1.6)];
  for(const x of[-1,1]){ch.push(g(tube([[x*.32,1,-1.3],[x*.5,1.18,-1.5],[x*.52,1.02,-1.95],[x*.52,1.08,-2.25]],.13,12),CH),g(new T.TorusGeometry(.155,.045,8,16),0xf2b53a,x*.52,1.085,-2.26));for(const z of[-1.28,-1.42,-1.56])ch.push(g(cyl(.12,.12,.13,10),CH,x*.2,1.16,z));ch.push(g(ball(.17,.17,.12),0xfff3c0,x*.42,.7,1.72),g(new T.TorusGeometry(.17,.035,8,16),CH,x*.42,.7,1.76));for(const z of[1.1,-1.1])ch.push(g(cyl(.07,.07,.6,8),0x6d7384,x*.86,.5,z,{rz:Math.PI/2}))}
  add(ch,m.chrome);
  // roda gemuk bertapak
  const wheel=(a,w)=>{const t=[g(new T.TorusGeometry(a*.74,a*.32,8,18).rotateY(Math.PI/2).scale(w/(a*.64),1,1),0x211e27)];const n=16;for(let i=0;i<n;i++){const q=i/n*6.283;for(const s of[-1,1])t.push(g(new T.BoxGeometry(w*.46,.1,a*.27),0x2e2a36,s*w*.24,Math.cos(q+s*.1)*a*1.02,Math.sin(q+s*.1)*a*1.02,{rx:q+s*.1}))}
    const h=[g(cyl(a*.56,a*.56,w*.86,20),0xf5b82e,0,0,0,{rz:Math.PI/2}),g(cyl(a*.4,a*.4,w*.95,20),0x3a3646,0,0,0,{rz:Math.PI/2}),g(cyl(a*.16,a*.2,w*1.12,12),0xf5b82e,0,0,0,{rz:Math.PI/2})];for(let i=0;i<5;i++)h.push(g(new T.BoxGeometry(w*1,a*.8,.1),0xffd060,0,0,0,{rx:i*Math.PI/5}));return [t,h]};
  const wheels=[];for(const[x,z,a,w]of[[1.16,1.14,.47,.42],[-1.16,1.14,.47,.42],[1.28,-1.12,.62,.6],[-1.28,-1.12,.62,.6]]){const h=new T.Group();h.position.set(x,a,z);h.userData.y=a;const s=new T.Group();const[t,q]=wheel(a,w);add(t,m.matte,s);add(q,m.chrome,s,false);h.add(s);grp.add(h);wheels.push(h)}
  // pengemudi
  const drv=new T.Group();drv.position.set(0,1.02,-.42);body.add(drv);const suit=dark(k,.8);
  add([g(warp(cap(.4,.42,14),v=>{if(v.y<0)v.x*=1.15}),suit,0,.22,0),g(rbox(.17,.62,.1,.04),WH,0,.26,.38),g(new T.TorusGeometry(.3,.13,8,18).rotateX(Math.PI/2),r.id==='rubi'?0xffd23c:k3,0,.6,0)],m.matte,drv);
  const arm=[];for(const x of[-1,1])arm.push(g(tube([[x*.4,.42,0],[x*.66,.22,.25],[x*.42,.2,.68]],.135,12),x&&r.c),g(ball(.15),suit,x*.42,.42,.02));add(arm,m.fur,drv);
  const sw=new T.Group();sw.position.set(0,.2,.76);sw.rotation.x=-.75;drv.add(sw);
  add([g(new T.TorusGeometry(.3,.055,8,22),DK),g(ball(.1,.1,.06),0xf5b82e),g(rbox(.52,.07,.04,.02,1),0x565064),...[-1,1].flatMap(x=>[g(ball(.17,.18,.17),WH,x*.33,.02,.03),g(ball(.07,.08,.07),WH,x*.24,.13,.08),g(new T.TorusGeometry(.12,.05,6,14).rotateY(Math.PI/2),k3,x*.42,-.05,-.08)])],m.matte,sw);
  const head=new T.Group();head.position.set(0,1.28,.08);head.scale.setScalar(1.12);drv.add(head);const f=face(r);add(f.F,m.fur,head);add(f.Y,m.eye,head,false);
  const ears=new T.Group();ears.position.y=.5;head.add(ears);add(f.E,m.fur,ears);
  const tl=new T.Group();tl.position.set(0,.55,-.72);if(['rubi','momo','tiko'].includes(r.id))tl.position.set(0,1.2,-.62);drv.add(tl);const tm=new T.Mesh(tail(r),m.fur);tm.castShadow=true;tl.add(tm);
  // api turbo
  const fl=[];for(const x of[-.52,.52]){const o=new T.Group();o.position.set(x,1.09,-2.3);o.rotation.x=.1;for(const[rr,l,c]of[[.3,1.6,0xff6a10],[.19,1.1,0xffd040],[.1,.7,0xffffff]]){const q=new T.Mesh(cone(rr,l,12).rotateX(-Math.PI/2).translate(0,0,-l/2+.05),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(2.2),transparent:true,opacity:.75,blending:T.AdditiveBlending,depthWrite:false}));o.add(q)}o.visible=false;body.add(o);fl.push(o)}
  const bub=new T.Mesh(new T.SphereGeometry(2.5,28,20),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{},vertexShader:'varying vec3 n,v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',fragmentShader:'varying vec3 n,v;void main(){float f=pow(1.-abs(dot(n,v)),2.2);gl_FragColor=vec4(mix(vec3(.2,.8,1.),vec3(1.6,2.,2.2),f),.1+f*.85);}'}));bub.position.y=1.3;bub.visible=false;grp.add(bub);
  return {g:grp,body,wheels,head,ears,tail:tl,sw,drv,fl,bub};
}
