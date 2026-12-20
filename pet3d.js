/* pet3d.js — small voxel 3D pets (original blocky designs), WebGL1, no libraries.
   P3.mount(host,{mini}) → inst: set(id) · mood(name) · play(k,loops) · face(fn) · destroy() */
(function(){
'use strict';
const PI=Math.PI,TAU=PI*2,sin=Math.sin,cos=Math.cos,abs=Math.abs,min=Math.min,max=Math.max;
const cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,sm=u=>u*u*(3-2*u),seg=(u,a,b)=>cl((u-a)/(b-a)),ss=(u,a,b)=>sm(seg(u,a,b));
/* ---------- matrices (column-major) ---------- */
const M4=()=>{const m=new Float32Array(16);m[0]=m[5]=m[10]=m[15]=1;return m};
function mul(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s}return o}
const T=(x,y,z)=>{const m=M4();m[12]=x;m[13]=y;m[14]=z;return m};
const S=(x,y,z)=>{const m=M4();m[0]=x;m[5]=y;m[10]=z;return m};
const RX=a=>{const m=M4(),c=cos(a),s=sin(a);m[5]=c;m[6]=s;m[9]=-s;m[10]=c;return m};
const RY=a=>{const m=M4(),c=cos(a),s=sin(a);m[0]=c;m[2]=-s;m[8]=s;m[10]=c;return m};
const RZ=a=>{const m=M4(),c=cos(a),s=sin(a);m[0]=c;m[1]=s;m[4]=-s;m[5]=c;return m};
const chain=(...ms)=>ms.reduce((a,b)=>mul(a,b));
const ap=(m,p)=>[m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]];
/* rotate about pivot p: T(p)·R·T(-p) */
const about=(p,...R)=>chain(T(p[0],p[1],p[2]),...R,T(-p[0],-p[1],-p[2]));
/* ---------- colours ---------- */
const hex=h=>{h=h.replace('#','');return [parseInt(h.slice(0,2),16)/255,parseInt(h.slice(2,4),16)/255,parseInt(h.slice(4,6),16)/255]};
const H=(x,y,z)=>{const s=sin(x*12.9898+y*78.233+z*37.719)*43758.5453;return s-Math.floor(s)};
/* ---------- voxel part ---------- */
class Vox{constructor(){this.m=new Map()}
 put(x,y,z,c){if(c==null)this.m.delete(x+','+y+','+z);else this.m.set(x+','+y+','+z,c)}
 get(x,y,z){return this.m.get(x+','+y+','+z)}
 box(x0,y0,z0,x1,y1,z1,c){for(let x=x0;x<x1;x++)for(let y=y0;y<y1;y++)for(let z=z0;z<z1;z++){const v=typeof c==='function'?c(x,y,z):c;if(v)this.put(x,y,z,v)}return this}
 paint(f){for(const [k,c] of this.m){const [x,y,z]=k.split(',').map(Number);const v=f(x,y,z,c);if(v!==undefined)this.m.set(k,v)}return this}
 clone(){const v=new Vox();v.m=new Map(this.m);return v}}
const FACES=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
const CORN=[ [[1,0,0],[1,1,0],[1,1,1],[1,0,1]], [[0,0,1],[0,1,1],[0,1,0],[0,0,0]], [[0,1,1],[1,1,1],[1,1,0],[0,1,0]],
 [[0,0,0],[1,0,0],[1,0,1],[0,0,1]], [[1,0,1],[1,1,1],[0,1,1],[0,0,1]], [[0,0,0],[0,1,0],[1,1,0],[1,0,0]] ];
const SHADE=[.86,.86,1.06,.62,.96,.8];
/* soft voxel mesh: shared corners are pulled in where the surface is convex (rounded edges),
   normals are smoothed and concave corners get a little ambient occlusion → clay-toy look, same detail */
const RND=[0,.4,.25,.11,0,0,0,0,0];
function meshOf(gl,v){const a=[],VC=new Map(),has=(x,y,z)=>v.m.has(x+','+y+','+z);
 const vert=(X,Y,Z)=>{const key=X+','+Y+','+Z;let r=VC.get(key);if(r)return r;let k=0,cx=0,cy=0,cz=0;
  for(let i=-1;i<1;i++)for(let j=-1;j<1;j++)for(let l=-1;l<1;l++)if(has(X+i,Y+j,Z+l)){k++;cx+=i+.5;cy+=j+.5;cz+=l+.5}
  cx/=k;cy/=k;cz/=k;const L=Math.hypot(cx,cy,cz)||1,d=RND[k]||0;
  r=[X+cx/L*d,Y+cy/L*d,Z+cz/L*d,-cx/L,-cy/L,-cz/L,k>4?1-(k-4)*.075:1];VC.set(key,r);return r};
 for(const [kk,c] of v.m){const [x,y,z]=kk.split(',').map(Number),col=hex(c),j=.96+.06*H(x,y,z);
  for(let f=0;f<6;f++){const n=FACES[f];if(has(x+n[0],y+n[1],z+n[2]))continue;const q=CORN[f],s=(1+(SHADE[f]-1)*.45)*j;
   const vs=q.map(o=>vert(x+o[0],y+o[1],z+o[2]));
   for(const i of [0,1,2,0,2,3]){const w=vs[i],nx=n[0]*.55+w[3],ny=n[1]*.55+w[4],nz=n[2]*.55+w[5],ao=s*w[6];a.push(w[0],w[1],w[2],nx,ny,nz,col[0]*ao,col[1]*ao,col[2]*ao)}}}
 const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(a),gl.STATIC_DRAW);return {b,n:a.length/9}}
/* ---------- species (original blocky designs) ---------- */
const K='#2a2026',W='#ffffff',PK='#ff8fab';
/* eyes drawn on the front layer of the head: variants change only these voxels */
const EYES={open:['wk','kk','kk'],closed:['..','..','kk'],happy:['..','kk','k.'],cry:['..','..','kk'],side:['.k','.k','kk'],wide:['wk','kk','kk'],angry:['..','kk','kk']};
function quad(o){
 const P={};const c=o.col,bel=o.belly||c;
 const [bw,bh,bd]=o.body,lh=o.legH,lw=o.legW||3,bx0=-bw/2,bz0=-bd/2;
 const body=new Vox().box(bx0,lh,bz0,bx0+bw,lh+bh,bz0+bd,(x,y,z)=>o.bodyPat?o.bodyPat(x,y,z,o):(y===lh&&x>bx0&&x<bx0+bw-1?bel:c));
 const [hw,hh,hd]=o.head,hx0=-hw/2,hy0=o.headY,hz0=bz0+bd-o.headBack;
 const head=new Vox().box(hx0,hy0,hz0,hx0+hw,hy0+hh,hz0+hd,(x,y,z)=>o.headPat?o.headPat(x,y,z,o):c);
 const fz=hz0+hd; // front face plane (exclusive)
 if(o.muzzle){const [mw,mh,md,mc]=o.muzzle,my=hy0+(o.muzY??1);head.box(-mw/2,my,fz,mw/2,my+mh,fz+md,mc);
  if(o.nose)head.box(-1,my+mh-1,fz+md-1,1,my+mh,fz+md,o.nose);if(o.nostril){head.put(-2,my+1,fz+md-1,o.nostril);head.put(1,my+1,fz+md-1,o.nostril)}
  if(o.mouth)head.put(0,my,fz+md-1,o.mouth),head.put(-1,my,fz+md-1,o.mouth)}
 const ey=hy0+(o.eyeY??Math.round(hh*.45)),ex=o.eyeX??Math.round(hw*.25);
 P.eyes={y:ey,x:ex,z:fz-1,pal:o.eyePal||{k:K,w:W},blush:o.blush===false?null:{y:ey-2,x:ex+1,c:o.blushC||PK}};
 const legs=[];const lx=[bx0+.0,bx0+bw-lw],lzF=bz0+bd-lw-(o.legIn||1),lzB=bz0+(o.legIn||1);
 for(const [i,zz] of [[0,lzF],[1,lzF],[2,lzB],[3,lzB]]){const x0=Math.round(lx[i%2]),z0=Math.round(zz);const v=new Vox().box(x0,0,z0,x0+lw,lh+1,z0+lw,(x,y,z)=>y===0&&o.paw?o.paw:(o.legC||c));legs.push({v,p:[x0+lw/2,lh,z0+lw/2]})}
 P.parts={body:{v:body},head:{v:head,p:[0,hy0+1,hz0+hd*.35]},legs};
 P.rb=[['body',[bx0,lh,bz0,bx0+bw,lh+bh,bz0+bd]],['head',[hx0,hy0,hz0,hx0+hw,hy0+hh,fz]]];
 P.dims={lh,top:lh+bh,bc:lh+bh/2,bz0,bd,fz,hy0,hy1:hy0+hh,hx0,hx1:hx0+hw,headTop:hy0+hh,bx0,bx1:bx0+bw,hz0};
 return P}
function ears(P,type,c,inner,o={}){const d=P.dims,y=d.hy1,hx=d.hx1,z=d.fz-(o.back??5);const L=new Vox(),R=new Vox();
 const w=o.w||3,h=o.h||3,t=o.t||2,inset=o.inset??1;
 if(type==='flop'){L.box(-w,0,0,0,1,w+1,c);L.box(-w,-1,w,0,0,w+1,c);R.box(0,0,0,w,1,w+1,c);R.box(0,-1,w,w,0,w+1,c)}
 else{L.box(0,0,0,w,h,t,c);R.box(0,0,0,w,h,t,c);if(inner){L.box(1,0,t-1,w-1,h-1,t,inner);R.box(1,0,t-1,w-1,h-1,t,inner);L.box(1,0,t,w-1,h-1,t+0,inner)}
  if(o.tip){L.box(0,h-1,0,w,h,t,o.tip);R.box(0,h-1,0,w,h,t,o.tip)}}
 const lx=d.hx0+inset,rx=hx-inset-w;
 const mv=(v,dx,dy,dz)=>{const n=new Vox();for(const [k,cc] of v.m){const [a,b,e]=k.split(',').map(Number);n.put(a+dx,b+dy,e+dz,cc)}return n};
 if(type==='flop'){P.parts.earL={v:mv(L,d.hx0+w+0,y-1,z),p:[d.hx0+w/2,y-1,z]};P.parts.earR={v:mv(R,hx-w,y-1,z),p:[hx-w/2,y-1,z]};P.parts.earL.flop=P.parts.earR.flop=1}
 else{P.parts.earL={v:mv(L,lx,y,z),p:[lx+w/2,y,z+t/2]};P.parts.earR={v:mv(R,rx,y,z),p:[rx+w/2,y,z+t/2]}}}
function tail(P,segs,c){const d=P.dims;let z=d.bz0,y=d.top-2;const out=[];for(const [w,h,l,col] of segs){const v=new Vox().box(-w/2,y-h/2,z-l,w/2,y+h/2,z,col||c);out.push({v,p:[0,y,z]});z-=l}P.parts.tail=out}
function tailBlock(P,v,pivot){P.parts.tail=[{v,p:pivot}]}
const SP={
 pig(){const c='#f7a6b9',dk='#e27b96',P=quad({col:c,body:[12,9,15],legH:4,head:[12,10,9],headY:10,headBack:2,muzzle:[6,4,2,'#f48aa5'],muzY:1,nostril:'#b44b67',eyeY:6,eyeX:3,legC:c,paw:'#d36a86',bodyPat:(x,y,z)=>y===4?'#ffc2d0':c});
  ears(P,'flop',dk,null,{w:4,back:6});const v=new Vox();v.put(0,0,0,dk);v.put(0,1,-1,dk);v.put(1,1,-1,dk);v.put(1,0,-1,dk);v.put(1,0,0,dk);
  const d=P.dims,tv=new Vox();for(const [k,cc] of v.m){const [a,b,e]=k.split(',').map(Number);tv.put(a-1,b+d.top-3,e+d.bz0-1,cc)}tailBlock(P,tv,[0,d.top-3,d.bz0]);return P},
 cat(o){o=o||{};const c=o.c||'#f2a03d',st='st' in o?o.st:'#cf6f22',bel=o.bel||'#fff0d8',P=quad({col:c,body:[10,8,14],legH:5,head:[12,11,10],headY:11,headBack:3,muzzle:[4,2,1,bel],muzY:1,nose:PK,mouth:'#7a3f4a',eyeY:5,eyeX:3,eyePal:o.eye?{k:o.eye,w:W}:null,paw:bel,
   bodyPat:(x,y,z)=>y===5?bel:(st&&(z%4===0)&&y>8)?st:c,headPat:(x,y,z)=>st&&y>=18&&(x===-1||x===1||x===-3||x===2)&&z>8?st:c});
  ears(P,'up',c,o.inner||'#ffb0c4',{w:4,h:3,t:2,back:5,tip:o.tip});tail(P,[[2,2,4],[2,2,4,st||c],[2,2,3,o.tt||c]],c);return P},
 shiba(){const c='#e8923f',cr='#fff2dc',P=quad({col:c,body:[10,8,14],legH:5,head:[12,10,10],headY:11,headBack:3,muzzle:[6,3,3,cr],muzY:0,nose:K,mouth:'#6b3b2a',eyeY:5,eyeX:3,legC:c,paw:cr,
   bodyPat:(x,y,z)=>(y<=6||(z>3&&y<10&&abs(x)<3))?cr:c,headPat:(x,y,z)=>(y<14&&z>15)?cr:c});
  ears(P,'up',c,'#fff2dc',{w:3,h:4,t:2,back:5});
  const d=P.dims,tv=new Vox(),y0=d.top-1,z0=d.bz0;tv.box(-1,y0,z0-2,2,y0+3,z0,c);tv.box(-1,y0+2,z0,2,y0+5,z0+2,c);tv.box(-1,y0+4,z0+2,2,y0+6,z0+4,cr);tv.box(-1,y0+3,z0+4,2,y0+5,z0+5,cr);tailBlock(P,tv,[0,y0,z0]);return P},
 bear(){const c='#8a5a3c',mz='#d9b48c',P=quad({col:c,body:[12,10,15],legH:5,legW:4,head:[14,11,10],headY:12,headBack:3,muzzle:[6,3,2,mz],muzY:1,nose:K,mouth:'#4a2a1a',eyeY:6,eyeX:3,paw:'#6b4128',
   bodyPat:(x,y,z)=>(z>4&&y<12&&abs(x)<4)?'#a7764f':c});
  ears(P,'up',c,'#6b4128',{w:3,h:3,t:2,back:5,inset:0});const d=P.dims,tv=new Vox();tv.box(-1,d.top-3,d.bz0-2,2,d.top-1,d.bz0,c);tailBlock(P,tv,[0,d.top-2,d.bz0]);return P},
 panda(){const wh='#f8f8f6',bk='#26262c',P=quad({col:wh,body:[12,10,15],legH:5,legW:4,legC:bk,paw:bk,head:[14,11,10],headY:12,headBack:3,muzzle:[6,3,2,'#ffffff'],muzY:1,nose:K,mouth:'#555',eyeY:5,eyeX:3,eyePal:{k:'#111',w:'#fff'},
   bodyPat:(x,y,z)=>(z>=1&&z<5)?bk:wh});
  const h=P.parts.head.v,d=P.dims,ey=d.hy0+5;for(const s of [-1,1])h.box(s<0?-6:2,ey-2,d.fz-1,s<0?-2:6,ey+3,d.fz,bk);
  P.eyes.pal={k:'#111',w:'#fff',bg:bk};ears(P,'up',bk,null,{w:3,h:3,t:2,back:5,inset:0});const tv=new Vox();tv.box(-1,d.top-3,d.bz0-2,2,d.top-1,d.bz0,wh);tailBlock(P,tv,[0,d.top-2,d.bz0]);return P},
 rabbit(){const c='#f6f3f2',P=quad({col:c,body:[10,8,12],legH:4,head:[12,10,9],headY:10,headBack:2,muzzle:[4,2,1,'#ffffff'],muzY:1,nose:PK,mouth:'#9b5a6a',eyeY:5,eyeX:3,eyePal:{k:'#6b1f3a',w:W},paw:'#ece6e4'});
  ears(P,'up',c,'#ffb3c7',{w:3,h:9,t:2,back:4,inset:2});const d=P.dims,tv=new Vox();tv.box(-2,d.top-4,d.bz0-2,2,d.top,d.bz0,'#ffffff');tailBlock(P,tv,[0,d.top-2,d.bz0]);return P},
 worm(){const c='#8ce05a',c2='#a8ec7c',dk='#4f9a2a',sp='#ffe066',P={parts:{},dims:{}};
  const segv=(z0,i)=>new Vox().box(-3,1,z0,3,7,z0+6,(x,y,z)=>y===1?'#d6f5bd':(y===6&&z===z0+2&&(x===-1||x===0))?sp:(i%2?c2:c)).box(-3,0,z0+1,-2,1,z0+2,dk).box(2,0,z0+1,3,1,z0+2,dk).box(-3,0,z0+4,-2,1,z0+5,dk).box(2,0,z0+4,3,1,z0+5,dk);
  const body=segv(0,0),head=new Vox().box(-4,2,5,4,10,12,(x,y,z)=>y===2?'#d6f5bd':c);
  P.parts.body={v:body};P.parts.head={v:head,p:[0,4,8]};P.parts.legs=[];
  P.parts.tail=[1,2,3,4].map(i=>({v:segv(-6*i,i),p:[0,4,-6*i+6]}));
  const ant=x=>{const v=new Vox().box(x,10,8,x+1,13,9,dk).box(x-1,13,7,x+1,15,9,'#ffd43b');return {v,p:[x+.5,10,8.5]}};
  P.parts.earL=ant(-3);P.parts.earR=ant(2);
  P.eyes={y:7,x:2,z:11,pal:{k:K,w:W},blush:{y:5,x:2,c:PK}};
  P.rb=[['body',[-3,1,0,3,7,6]],['head',[-4,2,5,4,10,12]],...[1,2,3,4].map(i=>['tail:'+(i-1),[-3,1,-6*i,3,7,-6*i+6]])];
  P.dims={lh:1,top:7,bc:4,bz0:0,bd:6,fz:12,hy0:2,hy1:10,hx0:-4,hx1:4,headTop:10,bx0:-3,bx1:3,hz0:5,worm:1};return P},
 turtle(){const sk='#8fd16a',sh='#a0703f',sd='#6f4a26',sl='#c99a62',P=quad({col:sk,body:[14,7,16],legH:3,legW:4,head:[8,7,8],headY:5,headBack:3,eyeY:4,eyeX:2,paw:'#6aa84a'});
  const shell=new Vox().box(-8,3,-9,8,13,9,(x,y,z)=>y===3?sl:(y===12&&abs(x)<3&&abs(z)<4)?'#b88550':(((x+8)%5===0&&y>5)||((z+9)%6===0&&y>6)||y===6)?sd:sh);
  P.parts.body.v=shell;P.eyes.blush.x=2;const d=P.dims;Object.assign(d,{top:13,bc:8,bx0:-8,bx1:8,bz0:-9,bd:18});
  P.rb[0]=['body',[-8,3,-9,8,13,9]];
  tailBlock(P,new Vox().box(-1,4,-12,1,6,-9,sk),[0,5,-9]);return P},
 chick(){const c='#ffd43b',o='#f08c00',P={parts:{},dims:{}};const body=new Vox().box(-6,3,-5,6,12,6,(x,y,z)=>(z===5&&y<8&&abs(x)<4)?'#ffe58a':c);
  const head=new Vox().box(-5,11,-4,5,20,5,c);head.box(-1,14,5,1,16,7,o);head.put(-1,20,0,c);head.put(0,21,0,c);head.put(0,20,1,c);
  P.parts.body={v:body};P.parts.head={v:head,p:[0,12,0]};
  const wing=s=>{const v=new Vox().box(s<0?-7:6,6,-3,s<0?-6:7,11,3,'#fcc419');return {v,p:[s<0?-6.5:6.5,11,0],wing:1}};
  const leg=x=>{const v=new Vox().box(x,0,0,x+1,4,1,o);v.box(x-1,0,1,x+2,1,3,o);return {v,p:[x+.5,4,.5]}};
  P.parts.legs=[wing(-1),wing(1),leg(-3),leg(2)];P.eyes={y:16,x:3,z:4,pal:{k:K,w:W},blush:{y:14,x:3,c:PK}};P.beak={y:14,z:6};
  P.rb=[['body',[-6,3,-5,6,12,6]],['head',[-5,11,-4,5,20,5]]];P.dims={lh:4,top:12,bc:8,bz0:-5,bd:11,fz:5,hy0:11,hy1:20,hx0:-5,hx1:5,headTop:20,biped:1,bx0:-6,bx1:6,hz0:-4};tailBlock(P,new Vox().box(-1,8,-7,1,11,-5,'#fcc419'),[0,9,-5]);return P},
 penguin(){const n='#283648',wh='#f8f9fa',o='#f59f00',P={parts:{},dims:{}};const body=new Vox().box(-6,2,-5,6,15,5,(x,y,z)=>(z===4&&abs(x)<5&&y<14)||(z===3&&abs(x)<3&&y<12)?wh:n);
  const head=new Vox().box(-5,14,-4,5,22,5,(x,y,z)=>(z===4&&abs(x)<4&&y<19&&y>14)?wh:n);head.box(-1,16,5,1,18,7,o);
  P.parts.body={v:body};P.parts.head={v:head,p:[0,15,0]};
  const fl=s=>{const v=new Vox().box(s<0?-7:6,6,-2,s<0?-6:7,13,2,n);return {v,p:[s<0?-6.5:6.5,13,0],wing:1}};
  const ft=x=>{const v=new Vox().box(x,0,-1,x+3,2,3,o);return {v,p:[x+1.5,2,1]}};
  P.parts.legs=[fl(-1),fl(1),ft(-4),ft(1)];P.eyes={y:18,x:2,z:4,pal:{k:K,w:W},blush:{y:16,x:3,c:PK}};P.beak={y:16,z:6};
  P.rb=[['body',[-6,2,-5,6,15,5]],['head',[-5,14,-4,5,22,5]]];P.dims={lh:2,top:15,bc:8,bz0:-5,bd:10,fz:5,hy0:14,hy1:22,hx0:-5,hx1:5,headTop:22,biped:1,bx0:-6,bx1:6,hz0:-4};tailBlock(P,new Vox().box(-2,2,-7,2,4,-5,n),[0,3,-5]);return P},
 gecko(){const c='#d9b26f',sp='#8a5a2b',bel='#f3e3bf',P={parts:{},dims:{}};
  const pat=(x,y,z)=>y===2?bel:(H(x*3,y,z*7)>.78?sp:c);
  const body=new Vox().box(-4,2,-8,4,6,6,pat);const head=new Vox().box(-4,2,6,4,8,13,(x,y,z)=>y===2?bel:c);
  head.box(-5,6,9,-3,9,12,c);head.box(3,6,9,5,9,12,c);head.put(-1,3,12,'#9b5a3a');head.put(0,3,12,'#9b5a3a');
  P.parts.body={v:body};P.parts.head={v:head,p:[0,4,6]};
  const leg=(x,z)=>{const v=new Vox().box(x,0,z,x+2,3,z+2,c);v.box(x+(x<0?-1:1),0,z-1,x+(x<0?1:3),1,z+3,'#c99a55');return {v,p:[x+1,3,z+1]}};
  P.parts.legs=[leg(-6,3),leg(4,3),leg(-6,-7),leg(4,-7)];
  P.parts.tail=[{v:new Vox().box(-2,2,-13,2,5,-8,pat),p:[0,3.5,-8]},{v:new Vox().box(-1,2,-18,1,4,-13,pat),p:[0,3,-13]},{v:new Vox().box(-1,2,-22,1,3,-18,sp),p:[0,2.5,-18]}];
  P.eyes={y:8,x:4,z:10,pal:{k:K,w:W},blush:null,side:1};
  P.rb=[['body',[-4,2,-8,4,6,6]],['head',[-4,2,6,4,8,13]]];P.dims={lh:2,top:6,bc:4,bz0:-8,bd:14,fz:13,hy0:2,hy1:9,hx0:-4,hx1:4,headTop:9,low:1,bx0:-4,bx1:4,hz0:6};return P}
};
/* soft-toy rounding: carve each big box (body, head) into a rounded box; parts sticking out (muzzle, fluff) stay */
function roundBox(v,b,R){const [x0,y0,z0,x1,y1,z1]=b,hx=(x1-x0)/2,hy=(y1-y0)/2,hz=(z1-z0)/2,mx=(x0+x1)/2,my=(y0+y1)/2,mz=(z0+z1)/2,r=Math.min(R,hx*.62,hy*.62,hz*.62);
 for(const k of [...v.m.keys()]){const [x,y,z]=k.split(',').map(Number);if(x<x0||x>=x1||y<y0||y>=y1||z<z0||z>=z1)continue;
  const dx=max(0,abs(x+.5-mx)-(hx-r)),dy=max(0,abs(y+.5-my)-(hy-r)),dz=max(0,abs(z+.5-mz)-(hz-r));if(Math.hypot(dx,dy,dz)>r+.2)v.m.delete(k)}}
function soften(P){for(const [k,b] of P.rb||[]){const v=k.startsWith('tail:')?P.parts.tail[+k.slice(5)].v:P.parts[k].v;roundBox(v,b,k==='head'?3.2:3.6)}
 for(const [k,s] of [['earL',1],['earR',-1]]){const e=P.parts[k];if(!e||e.flop||!P.rb)continue;const n=new Vox();for(const [kk,c] of e.v.m){const [x,y,z]=kk.split(',').map(Number);n.put(x+s,y,z,c)}e.v=n;e.p=[e.p[0]+s,e.p[1],e.p[2]]}
 return P}
/* eye / mouth variants painted onto a copy of the head */
function headVariant(P,eye,mouth){const v=P.parts.head.v.clone(),E=P.eyes,pat=EYES[eye]||EYES.open;
 const put=(x,y,z,ch)=>{if(ch==='.')return;if(!E.side){let q=0;while(q<3&&!v.get(x,y,z)){z--;q++}}v.put(x,y,z,ch==='k'?E.pal.k:ch==='w'?E.pal.w:ch)};
 if(E.side){for(const s of [-1,1]){const x=s<0?-5:4,z=E.z;for(let r=0;r<pat.length;r++)for(let i=0;i<2;i++)put(x,E.y-r,z-i+1,pat[r][i]);
   if(eye==='closed'||eye==='cry')for(let i=0;i<2;i++){v.put(x,E.y,z-i+1,'#c99a55');v.put(x,E.y-1,z-i+1,'#c99a55')}}}
 else for(const s of [-1,1]){const x0=s<0?-E.x-1:E.x-1;for(let r=0;r<3;r++)for(let i=0;i<2;i++){const ch=pat[r][s<0?i:1-i];if(E.pal.bg&&ch==='.'){continue}put(x0+i,E.y+1-r,E.z,ch)}
  if(eye==='cry'){v.put(x0,E.y-2,E.z+1,'#74c0fc');v.put(x0+1,E.y-3,E.z+1,'#74c0fc')}
  if(E.blush&&eye!=='cry'){const bx=s<0?-E.blush.x-2:E.blush.x;put(bx,E.blush.y,E.z,E.blush.c);put(bx+1,E.blush.y,E.z,E.blush.c)}}
 if(mouth==='open'){if(P.beak){v.box(-1,P.beak.y,P.beak.z-1,1,P.beak.y+1,P.beak.z+1,null);v.box(-1,P.beak.y-1,P.beak.z-1,1,P.beak.y,P.beak.z+1,'#f08c00')}
  else{const y=E.y-3,z=E.z+1;v.box(-1,y-1,z,1,y+1,z+3,null);v.box(-1,y-1,z-1,1,y+1,z,'#7a2f3f');v.put(0,y-1,z-1,'#ff8fab')}}
 return v}
/* ---------- props ---------- */
const PROPS={
 mud:()=>new Vox().box(-12,0,-10,12,1,12,(x,y,z)=>((x/12)**2+(z/11)**2<1)?(H(x,0,z)>.7?'#6f4a2f':'#8b5e3c'):null),
 box:()=>new Vox().box(-8,0,-8,8,9,8,(x,y,z)=>(abs(x)<7&&abs(z)<7&&y>0)?null:(y===8?'#b9864f':'#d4a26a')),
 yarn:()=>new Vox().box(-3,0,-3,3,6,3,(x,y,z)=>((x+.5)**2+(y-2.5)**2+(z+.5)**2<10)?((x+y+z)%3===0?'#e64980':'#f783ac'):null),
 table:()=>{const v=new Vox().box(-6,10,-6,6,11,6,'#b07a4a');for(const [a,b] of [[-6,-6],[5,-6],[-6,5],[5,5]])v.box(a,0,b,a+1,10,b+1,'#8b5a33');return v},
 glass:()=>new Vox().box(-1,0,-1,2,4,2,(x,y,z)=>y===3?'#a5d8ff':'#d0ebff'),
 fish:()=>new Vox().box(-1,0,-4,1,2,4,(x,y,z)=>z<-2?(z===-4?'#4dabf7':null):'#74c0fc').box(-1,-1,-4,1,3,-3,'#4dabf7'),
 bowl:()=>new Vox().box(-4,0,-4,4,3,4,(x,y,z)=>(y===2&&abs(x)<3&&abs(z)<3)?'#ffa94d':'#4dabf7'),
 honey:()=>new Vox().box(-3,0,-3,3,6,3,(x,y,z)=>y===5?'#fab005':(y===3?'#e67700':'#f59f00')),
 tree:()=>new Vox().box(-3,0,-3,3,36,3,(x,y,z)=>H(x,y,z)>.8?'#5c3d22':'#7a5230'),
 bamboo:()=>new Vox().box(0,0,0,2,14,2,(x,y,z)=>y%5===4?'#5c940d':'#82c91e').box(2,10,0,5,11,1,'#94d82d'),
 stalk:()=>new Vox().box(-2,0,-2,2,48,2,(x,y,z)=>y%8===7?'#5c940d':'#82c91e'),
 carrot:()=>new Vox().box(0,0,0,2,7,2,(x,y,z)=>'#ff922b').box(0,7,0,2,9,2,'#69db7c'),
 doll:()=>{const v=new Vox().box(-3,0,-2,3,6,2,'#ffc9de').box(-2,6,-2,2,10,2,'#ffc9de');v.put(-2,8,2,K);v.put(1,8,2,K);v.box(-3,10,-1,-1,12,1,'#ffc9de');v.box(1,10,-1,3,12,1,'#ffc9de');return v},
 blanket:()=>new Vox().box(-9,0,-10,9,11,9,(x,y,z)=>(y<10&&abs(x)<8&&z<8&&z>-9)?null:((x+z)%4===0?'#91a7ff':'#bac8ff')),
 rock:()=>new Vox().box(-10,0,-12,10,3,10,(x,y,z)=>H(x,y,z)>.6?'#868e96':'#adb5bd'),
 wall:()=>new Vox().box(-14,0,-1,14,40,0,(x,y,z)=>(y%6===0||(x+(Math.floor(y/6)%2)*3)%7===0)?'#c9b29b':'#e3d5c6'),
 ice:()=>new Vox().box(-14,0,-14,14,1,16,(x,y,z)=>H(x,0,z)>.85?'#ffffff':'#d0ebff'),
 bug:()=>new Vox().box(0,0,0,2,1,2,'#495057').box(-1,1,0,0,2,2,'#dee2e6').box(2,1,0,3,2,2,'#dee2e6'),
 hand:()=>new Vox().box(0,0,0,8,4,10,'#ffd8b8').box(8,0,2,10,3,8,'#ffd8b8'),
 leg:()=>new Vox().box(-3,0,-3,3,40,3,(x,y,z)=>y<3?'#343a40':'#4c6ef5'),
 hole:()=>new Vox().box(-5,0,-5,5,1,5,(x,y,z)=>(x*x+z*z<20)?'#5c3d22':((x*x+z*z<28)?'#8b5e3c':null)),
 seed:()=>new Vox().box(-6,0,-4,6,1,6,(x,y,z)=>H(x,0,z)>.85?'#e8c07a':null),
 leaf:()=>new Vox().box(-4,0,0,4,9,1,(x,y,z)=>((x+.5)/4)**2+((y-4)/4.6)**2<1?(x===0||x===-1?'#2f9e44':'#69db7c'):null),
 lettuce:()=>new Vox().box(-4,0,-4,4,5,4,(x,y,z)=>((x+.5)**2+(z+.5)**2)/16+((y)/5)**2<1.05?(H(x,y,z)>.6?'#51cf66':'#8ce99a'):null),
 cocoon:()=>new Vox().box(-5,0,-21,5,12,6,(x,y,z)=>((x+.5)/5)**2+((y-6)/6)**2+((z+7.5)/13.5)**2<1?((z%4===0)?'#b39b6a':'#d8c49a'):null),
 wingA:()=>new Vox().box(-3,0,-6,3,13,6,(x,y,z)=>{if(abs(x+.5)<1)return null;const q=((y-6.5)/6.5)**2+(z/6)**2;return q<1?(q<.25?'#cc5de8':'#ff8fd1'):null}),
 wingB:()=>new Vox().box(-14,0,-6,14,1,6,(x,y,z)=>{const ax=abs(x+.5);if(ax<1.5)return null;const q=((ax-7.5)/6.5)**2+(z/6)**2;return q<1?(q<.25?'#cc5de8':'#ff8fd1'):null}),
 water:()=>new Vox().box(-20,4,-20,20,5,22,(x,y,z)=>H(x,0,z)>.86?'#d0ebff':((x+z)%7===0?'#4dabf7':'#74c0fc')),
 treat:()=>new Vox().box(-2,0,-1,2,2,1,'#f59f00').box(-3,0,-1,-2,2,1,'#ffd43b').box(2,0,-1,3,2,1,'#ffd43b')
};
/* ---------- choreography: pose fields ---------- */
const P0=()=>({x:0,y:0,z:0,ry:0,rx:0,rz:0,piv:null,bs:1,bsx:1,brx:0,bry:0,brz:0,hrx:0,hry:0,hrz:0,eL:0,eR:0,eLy:0,eRy:0,hz:0,legs:[0,0,0,0],lz:[0,0,0,0],fold:[0,0,0,0],wing:[0,0],tx:0,ty:0,eye:'open',mouth:'',props:[],tint:null,sc:1});
const walk=(P,ph,a=.5)=>{const s=sin(ph)*a;P.legs=[s,-s,-s,s]};
const blink=(P,t)=>{if((t%3.6)>3.45)P.eye='closed'};
const lie=(P,D,k)=>{P.fold=[k,k,k,k];P.y-=D.lh*.85*k};
const sitP=(P,D,k)=>{if(D.biped)return;const th=.45*k,Lf=D.bd*.7-2.5;P.fold[2]=P.fold[3]=k;P.brx=-th;P.y-=D.lh*.5*k;P.legs[0]=P.legs[1]=th;P.lz[0]=P.lz[1]=(D.lh*(1-.5*k)+Lf*sin(th))/D.lh-1};
const standP=(P,D,k)=>{if(D.biped)return;P.bp=[0,D.lh,D.bz0+2.5];P.brx=-1.15*k;P.legs[2]=P.legs[3]=1.15*k;P.legs[0]=P.legs[1]=-.3*k;P.hrx=.9*k};
const side=(P,D,a,headKeep=.8)=>{P.rz=a;P.piv=[0,D.bc,0];P.ground=1;P.hrz=-a*headKeep};
const hop=(u,h)=>h*max(0,sin(u*TAU))**1.2;
/* follow-through: every pose value eases toward its target (no snapping between moves);
   ears, tail, head tilt and body scale ride on springs so they overshoot and wobble; squash & stretch from vertical speed */
const ANG={rx:1,ry:1,rz:1,brx:1,bry:1,brz:1,hrx:1,hry:1,hrz:1,eL:1,eR:1,eLy:1,eRy:1,tx:1,ty:1},wrapA=a=>a-TAU*Math.round(a/TAU);
const JIG={eL:[170,9],eR:[150,8],eLy:[150,9],eRy:[150,9],tx:[110,7],ty:[120,8],hrz:[190,13],hry:[220,16],hrx:[260,19],bs:[260,13],bsx:[260,13]};
function softPose(I,P,dt){const S=I.sp||(I.sp={});dt=min(max(dt,.001),.05);
 const vy=S._py==null?0:(P.y-S._py)/dt;S._py=P.y;S._vy=(S._vy||0)+(vy-(S._vy||0))*min(1,dt*20);const V=S._vy,st=min(.11,abs(V)*.0045);
 P.bs*=1+st;P.bsx*=1-st*.55;P.eL-=cl(V*.02,-.5,.5);P.eR-=cl(V*.02,-.5,.5);P.hrx+=cl(V*.006,-.15,.15);
 const go=(k,tg,rate)=>{let s=S[k];if(!s||!isFinite(s.v)){S[k]={v:tg,w:0};return tg}let d=tg-s.v;if(ANG[k])d=wrapA(d);
  const J=JIG[k];if(J){s.w+=(J[0]*d-J[1]*s.w)*dt;s.v+=s.w*dt}else s.v+=d*(1-Math.exp(-dt*rate));if(ANG[k]&&abs(s.v)>40)s.v=wrapA(s.v);return s.v};
 for(const k of ['hz','x','y','z','ry','rx','rz','bs','bsx','brx','bry','brz','hrx','hry','hrz','eL','eR','eLy','eRy','tx','ty'])if(typeof P[k]==='number')P[k]=go(k,P[k],22);
 for(const k of ['legs','fold','lz'])P[k]=P[k].map((t,i)=>go(k+i,t||0,32))}
const CH={
 idle:(u,t,P,D)=>{P.bs=1+.02*sin(t*2.4);P.hry=.18*sin(t*.7);P.hrx=.05*sin(t*1.3);P.tx=.25*sin(t*1.6);blink(P,t)},
 happy:(u,t,P,D)=>{P.y=hop(t*1.6%1,3);P.tx=.6*sin(t*14);P.ty=.3;P.eye='happy';P.hrz=.12*sin(t*3.2);P.eL=P.eR=.15*sin(t*8)},
 sad:(u,t,P,D)=>{P.hrx=.38;P.eL=P.eR=-.5;P.tx=.1*sin(t);P.ty=-.5;P.bs=1+.015*sin(t*1.6);P.hry=.12*sin(t*.5)},
 cry:(u,t,P,D)=>{P.hrx=.3;P.eL=P.eR=-.6;P.eye='cry';P.x=.25*sin(t*22);P.ty=-.5;P.bs=1+.03*sin(t*9)},
 love:(u,t,P,D)=>{P.rz=.08*sin(t*2.6);P.piv=[0,0,0];P.eye='happy';P.hrz=.15*sin(t*2.6);P.tx=.4*sin(t*5);P.ty=.2},
 eat:(u,t,P,D)=>{P.props.push(['bowl',0,0,D.fz+5]);P.hrx=.45+.25*max(0,sin(t*8));P.mouth=sin(t*8)>0?'open':''},
 sleep:(u,t,P,D)=>{lie(P,D,1);P.eye='closed';P.hrx=.25;P.hry=.25;P.bs=1+.04*sin(t*1.8);P.eL=P.eR=-.3;P.tx=.6},
 angry:(u,t,P,D)=>{P.eye='angry';P.hry=.25*sin(t*12)*(sin(t*2)>0?1:0);P.legs[0]=-.5*max(0,sin(t*6));P.ty=.4;P.y=.3*abs(sin(t*6))},
 walk:(u,t,P,D)=>{walk(P,t*9,.55);P.y=.4*abs(sin(t*9));P.hrx=.05*sin(t*18);P.tx=.3*sin(t*4.5);blink(P,t)},
 run:(u,t,P,D)=>{walk(P,t*15,.9);P.y=1.2*abs(sin(t*15));P.brx=.08*sin(t*15);P.tx=.5*sin(t*15);P.eye='happy'},
 sit:(u,t,P,D)=>{sitP(P,D,1);P.bs=1+.02*sin(t*2);P.hry=.2*sin(t*.6);blink(P,t)}
};
/* 60 named animations, in ANIMS order; each: [seconds per loop, fn(u,t,P,D)] */
const NA={
 pig:[[1.4,(u,t,P,D)=>{P.ry=.5;P.bry=.3*sin(u*TAU*3);P.tx=.9*sin(u*TAU*6);P.eye='happy';P.hry=-.3}],
  [1.1,(u,t,P,D)=>{const k=seg(u,.1,.8),j=sin(k*PI);P.y=9*j;P.bs=u<.1?1-.25*sin(u/.1*PI):u>.8?1-.2*sin(seg(u,.8,1)*PI):1+.08*j;P.fold=[j*.6,j*.6,j*.6,j*.6];P.eye='happy';P.tx=.6*sin(u*TAU*3)}],
  [1.6,(u,t,P,D)=>{const k=ss(u,0,.2);P.hry=.8*k;P.hrx=-.15*k;P.eye='angry';P.bsx=1;P.legs[0]=-.45*max(0,sin(u*TAU*3))*(u>.3?1:0);P.mouth='';P.cheek=1}],
  [3.2,(u,t,P,D)=>{P.props.push(['mud',0,0,0]);const a=u<.15?0:u<.3?ss(u,.15,.3)*PI*.55:u<.75?PI*.55+.18*sin((u-.3)*TAU*4)+ss(u,.3,.42)*PI*.35:PI*.9*(1-ss(u,.75,.92));lie(P,D,ss(u,0,.15));side(P,D,a,.7);P.legs=[.6*sin(u*40),-.6*sin(u*40),.6*sin(u*40+1),-.6*sin(u*40+1)].map(v=>u>.3&&u<.75?v:0);P.eye=u>.3&&u<.75?'happy':'open'}],
  [2.6,(u,t,P,D)=>{lie(P,D,1);side(P,D,PI*.5,.75);P.eye='closed';P.bs=1+.06*sin(u*TAU*2);P.legs=[.3,.4,.3,.4];P.mouth=sin(u*TAU*2)>.6?'open':''}]],
 gecko:[[1.8,(u,t,P,D)=>{const k=ss(u,.15,.3)*(1-ss(u,.7,.85));P.tongue=k;P.hrz=.25*k;P.hry=.2*k;P.eye=k>.5&&sin(u*30)>0?'closed':'open'}],
  [1.6,(u,t,P,D)=>{const bx=-3+6*u,by=10+2*sin(u*20);if(u<.55)P.props.push(['bug',bx,by,D.fz+6]);const k=u>.45&&u<.6?sin(seg(u,.45,.6)*PI):0;P.tongue=k*1.6;P.hrx=-.3*ss(u,0,.4);P.mouth=k>0||(u>.6&&sin(u*40)>0)?'open':'';P.eye=u>.6?'happy':'open'}],
  [3,(u,t,P,D)=>{P.props.push(['rock',0,0,0]);P.y=3;lie(P,D,.6);P.eye=u>.15?'closed':'open';P.bs=1+.04*sin(u*TAU*2);P.tx=.2*sin(u*TAU)}],
  [3,(u,t,P,D)=>{P.props.push(['wall',0,0,-4]);P.rx=-PI/2;P.piv=[0,2,-2];P.z=-2;P.y=4+ss(u,0,1)*8;walk(P,u*TAU*4,.6);P.hry=.3*sin(u*TAU*2)}],
  [2.2,(u,t,P,D)=>{const k=sin(seg(u,.1,.9)*PI);P.tint=['#ff8fab',k*.6];P.eye='happy';P.hrz=.2*k;P.tx=.4*sin(u*TAU*3)}]],
 cat:[[1.6,(u,t,P,D)=>{P.props.push(['yarn',3*sin(u*TAU),0,D.fz+5]);if(u<.45){sitP(P,D,.3);P.bry=.25*sin(u*60);P.brx=.25}else{const k=seg(u,.45,.75);P.y=7*sin(k*PI);P.z=4*k;P.legs[0]=P.legs[1]=-1.2*sin(k*PI)}P.eye='wide'}],
  [1.4,(u,t,P,D)=>{P.ry=u*TAU*2;walk(P,u*TAU*8,.8);P.hry=.6;P.y=.6*abs(sin(u*TAU*8))}],
  [2.6,(u,t,P,D)=>{lie(P,D,ss(u,0,.15));side(P,D,(u<.15?0:PI*.5+PI*.3*ss(u,.15,.3))+.15*sin(u*TAU*3),.7);P.legs=[.6*sin(u*30),-.6*sin(u*30),.2,.2];P.eye='happy'}],
  [2.6,(u,t,P,D)=>{P.props.push(['table',8,0,8]);if(u<.4){P.x=-6*(1-u/.4);walk(P,u*TAU*6,.4);P.y=-1.5;P.brx=.15}const got=u>.45;if(!got)P.props.push(['fish',8,11,8]);else{P.hold=['fish',0,D.hy0+1,D.fz+2]};P.hry=got?-.5*ss(u,.5,.65):-.6*ss(u,.3,.42);P.eye=got?'wide':'open';P.hrz=got?.18*sin(u*TAU*2):0}],
  [2.4,(u,t,P,D)=>{P.props.push(['box',0,0,0]);const k=seg(u,.1,.45);P.y=u<.1?0:u<.45?10*sin(k*PI)+(-8)*k:-8+3*ss(u,.55,.7);P.z=8*(1-ss(u,0,.3))-0;P.fold=[1,1,1,1].map(_=>u>.4?1:0);P.hry=u>.7?.35*sin(u*TAU*2):0;P.eL=u>.7?.3*sin(u*60):0;P.eye=u>.7?'wide':'open'}]],
 shiba:[[2.2,(u,t,P,D)=>{P.hry=-.45*ss(u,.1,.3)*(1-ss(u,.8,.95));P.eye=u>.2&&u<.85?'side':'open'}],
  [2.4,(u,t,P,D)=>{sitP(P,D,1);P.brx=-.65;P.hry=u>.3?.4*sin(u*TAU*3):0;P.eye='angry'}],
  [2.4,(u,t,P,D)=>{walk(P,u*TAU*4,.45);P.hrx=-.35;P.y=.5*abs(sin(u*TAU*4));P.ry=.3*sin(u*TAU);P.eye='closed';P.tx=.4*sin(u*TAU*4)}],
  [2,(u,t,P,D)=>{P.props.push(['hole',0,0,D.fz+4]);P.brx=.25;P.hrx=.4;P.legs[0]=-.7+.7*sin(u*TAU*8);P.legs[1]=-.7-.7*sin(u*TAU*8);P.y=-1}],
  [2.6,(u,t,P,D)=>{P.ry=PI*ss(u,0,.25);P.tx=1.2*sin(u*TAU*6);P.hry=u>.55?-.8*sin(seg(u,.55,1)*PI):0;P.eye='side'}]],
 bear:[[3,(u,t,P,D)=>{sitP(P,D,1);P.props.push(['honey',5,0,D.fz]);P.legs[1]=u<.35?.5+.6*sin(seg(u,0,.35)*PI):-1.4*ss(u,.35,.5);P.hry=u>.4?.3:-.3;P.hrx=u<.35?.35:-.1;P.mouth=u>.5&&sin(u*50)>0?'open':'';P.eye=u>.5?'happy':'open'}],
  [2.6,(u,t,P,D)=>{P.props.push(['tree',0,0,-D.bd/2-3]);standP(P,D,ss(u,0,.15));P.y+=1.5*sin(u*TAU*4);P.eye='happy';P.legs[0]=-.8;P.legs[1]=-.8}],
  [3.2,(u,t,P,D)=>{const y=sin(seg(u,0,.35)*PI);P.hrx=-.5*y;P.mouth=y>.3?'open':'';P.eye=y>.3?'closed':'open';if(u>.4){lie(P,D,ss(u,.4,.6));P.eye='closed';P.bs=1+.04*sin(u*TAU*2)}}],
  [2.2,(u,t,P,D)=>{standP(P,D,ss(u,0,.2));P.legs[1]=-2.4+.5*sin(u*TAU*4);P.eye='happy';P.hrz=.15*sin(u*TAU*2)}],
  [2.6,(u,t,P,D)=>{sitP(P,D,1);P.hold=['doll',0,D.lh+2,D.fz-1];P.legs[0]=P.legs[1]=-.9;P.rz=.14*sin(u*TAU*2);P.piv=[0,0,0];P.eye='happy'}]],
 rabbit:[[1.4,(u,t,P,D)=>{const j=sin(seg(u,.1,.8)*PI);P.y=9*j;P.ry=.7*sin(u*TAU*2)*j;P.legs[2]=P.legs[3]=-.9*j;P.eye='happy'}],
  [2.4,(u,t,P,D)=>{P.hrx=.05*sin(u*90);P.eL=.5*sin(u*TAU*2);P.eR=.5*sin(u*TAU*2+1.6);P.eLy=.8*sin(u*TAU);P.eRy=-.8*sin(u*TAU+.5)}],
  [2.4,(u,t,P,D)=>{standP(P,D,.55);P.eL=P.eR=-1.5;P.hrx=.3;P.legs[0]=-1.6+.4*sin(u*TAU*4);P.legs[1]=-1.6-.4*sin(u*TAU*4);P.eye='closed'}],
  [2.2,(u,t,P,D)=>{sitP(P,D,1);P.hold=['carrot',0,D.hy0,D.fz+1,PI/2.4];P.hrx=.12*sin(u*TAU*6);P.mouth=sin(u*TAU*6)>0?'open':'';P.cheek=1;P.eye='happy'}],
  [2.6,(u,t,P,D)=>{const k=ss(u,.05,.18);lie(P,D,k);side(P,D,PI*.5*k,.6);P.eye=u>.25?'closed':'open';P.bs=1+.04*sin(u*TAU*2)}]],
 worm:[[2.4,(u,t,P,D)=>{P.tw=[0,1,2,3].map(i=>[.12*sin(u*TAU*2-i*1.1),.42*sin(u*TAU*2-i*1.1)]);P.brx=-.12*sin(u*TAU*2);P.z=3*sin(u*TAU);P.eye='happy'}],
  [2.2,(u,t,P,D)=>{P.props.push(['leaf',0,0,D.fz+3]);P.hrx=.22*sin(u*TAU*6);P.mouth=sin(u*TAU*6)>0?'open':'';P.eye=sin(u*TAU*6)>0?'happy':'open';P.tx=.2*sin(u*TAU*2)}],
  [2.6,(u,t,P,D)=>{const k=ss(u,.08,.3)*(1-ss(u,.8,.95));P.bp=[0,1,0];P.brx=-1.05*k;P.tw=[[0,1.05*k],[0,0],[0,0],[0,0]];P.hrx=.5*k;P.hry=.6*sin(u*TAU*2)*k;P.eye=u>.5&&u<.7?'wide':'open';P.eL=P.eR=.3*k*sin(u*TAU*4)}],
  [1.6,(u,t,P,D)=>{const k=ss(u,0,.15)*(1-ss(u,.85,1));P.rz=TAU*2*ss(u,.1,.9);P.piv=[0,4,-6];P.ground=1;P.tw=[0,1,2,3].map(()=>[0,0]);P.eye=k>.5?'closed':'happy'}],
  [3.4,(u,t,P,D)=>{if(u<.15){P.eye='closed'}else if(u<.55){P.props.push(['cocoon',0,0,0]);P.sc=.5;P.eye='closed'}else{const f=sin(u*80)>0;P.hold=[f?'wingA':'wingB',0,7,-4,0];P.y=7*ss(u,.55,.75)+1.2*sin(u*TAU*4);P.tw=[0,1,2,3].map(i=>[0,.15*sin(u*TAU*3-i)]);P.eye='happy';P.eL=P.eR=.3*sin(u*TAU*6)}}]],
 turtle:[[3,(u,t,P,D)=>{const k=ss(u,.1,.25)*(1-ss(u,.72,.9));P.hz=-7*k;lie(P,D,k*.8);P.y+=0;P.eye=k>.5?'closed':(u>.7?'side':'wide');P.tx=0}],
  [3,(u,t,P,D)=>{walk(P,u*TAU*3,.35);P.z=4*sin(u*TAU);P.hry=.2*sin(u*TAU*3);P.y=.3*abs(sin(u*TAU*6));P.eye='happy';P.hz=1}],
  [2.4,(u,t,P,D)=>{P.props.push(['lettuce',0,0,D.fz+5]);P.hz=1.5;P.hrx=.3+.15*sin(u*TAU*6);P.mouth=sin(u*TAU*6)>0?'open':'';P.eye='happy'}],
  [3,(u,t,P,D)=>{const k=ss(u,0,.15)*(1-ss(u,.8,.95));P.rz=PI*k;P.piv=[0,D.bc,0];P.ground=1;const w=sin(u*55)*k;P.legs=[w,-w,-w,w];P.hrz=.3*w;P.eye=k>.5?'cry':(u>.9?'happy':'wide')}],
  [3,(u,t,P,D)=>{P.props.push(['water',0,0,0]);P.y=2+.6*sin(u*TAU*2);const w=.9*sin(u*TAU*3);P.legs=[w,-w,-w,w];P.z=3*sin(u*TAU);P.rx=.08*sin(u*TAU*2);P.eye='happy';P.hz=1}]],
 chick:[[1.6,(u,t,P,D)=>{P.props.push(['seed',0,0,D.fz+3]);const k=max(0,sin(u*TAU*3));P.brx=.6*k;P.piv=[0,3,0];P.hrx=.2*k;P.legs[0]=P.legs[1]=.4}],
  [1.4,(u,t,P,D)=>{P.wing=[1.6*abs(sin(u*TAU*6)),1.6*abs(sin(u*TAU*6))];P.y=3*sin(seg(u,.2,.8)*PI);P.eye='wide'}],
  [2.4,(u,t,P,D)=>{if(u<.45){walk(P,u*TAU*8,.9);P.z=6*u}else{const k=ss(u,.45,.6)*(1-ss(u,.8,.95));P.rx=1.3*k;P.piv=[0,0,5];P.z=2.7;P.eye=k>.5?'cry':'open';P.wing=[.8*k,.8*k]}}],
  [1.6,(u,t,P,D)=>{P.hrx=-.4;P.mouth=sin(u*TAU*4)>0?'open':'';P.y=.8*abs(sin(u*TAU*4));P.wing=[.4,.4]}],
  [3,(u,t,P,D)=>{P.eye='closed';const n=(u*3)%1;P.hrx=n<.8?.6*n/.8:.6*(1-seg(n,.8,.88));P.bs=1+.03*sin(u*TAU*3)}]],
 penguin:[[1.6,(u,t,P,D)=>{P.rz=.22*sin(u*TAU*2);P.piv=[0,0,0];P.legs[2]=.4*sin(u*TAU*2);P.legs[3]=-.4*sin(u*TAU*2);P.wing=[.5,.5];P.x=1.5*sin(u*TAU)}],
  [2.6,(u,t,P,D)=>{P.props.push(['ice',0,0,0]);const k=ss(u,0,.15)*(1-ss(u,.85,1));P.rx=PI/2*k;P.piv=[0,0,0];P.y=5*k;P.z=-8+16*u;P.wing=[1.1*k,1.1*k];P.eye='happy'}],
  [2.2,(u,t,P,D)=>{const k=seg(u,0,.35);if(u<.35)P.props.push(['fish',0,D.headTop+12-10*k,D.fz+1,0,PI/2]);P.hrx=-.5*sin(k*PI);P.mouth=u<.35?'open':'';P.eye=u>.4?'happy':'open';P.wing=u>.45?[.9*abs(sin(u*TAU*5)),.9*abs(sin(u*TAU*5))]:[0,0]}],
  [1.4,(u,t,P,D)=>{const c=abs(sin(u*TAU*4));P.wing=[1.3*c,1.3*c];P.y=1.5*abs(sin(u*TAU*2));P.eye='happy'}],
  [2.8,(u,t,P,D)=>{const k=ss(u,.05,.2)*(1-ss(u,.5,.7));P.rx=-1.4*k;P.piv=[0,0,-5];P.eye=k>.5?'cry':'open';P.wing=k>.3?[1.2,1.2]:u>.7?[.5+.5*sin(u*80),.5+.5*sin(u*80)]:[0,0]}]],
 panda:[[3,(u,t,P,D)=>{sitP(P,D,1);P.hold=['bamboo',-2,D.hy0+1,D.fz];P.legs[0]=P.legs[1]=-.9;P.hrx=.08*sin(u*TAU*4);P.mouth=sin(u*TAU*4)>0?'open':'';P.eye='happy'}],
  [2.2,(u,t,P,D)=>{const k=ss(u,.1,.8);P.rx=TAU*k;P.piv=[0,D.bc,0];P.z=-6+12*k;P.y=2*sin(k*PI);lie(P,D,sin(k*PI));P.eye=k>.05&&k<.95?'closed':'open'}],
  [2.6,(u,t,P,D)=>{lie(P,D,1);side(P,D,PI*.55,.75);P.legs[0]=-1.2+.6*sin(u*TAU*4);P.eye='happy'}],
  [3.4,(u,t,P,D)=>{P.props.push(['stalk',0,0,D.fz+2]);standP(P,D,1);P.z=-3;const up=u<.6?ss(u,0,.6):1-ss(u,.62,.78);P.y+=9*up;P.legs[0]=-2.2+.3*sin(u*TAU*6);P.legs[1]=-2.2-.3*sin(u*TAU*6);P.eye=u>.6&&u<.8?'wide':'happy'}],
  [2.6,(u,t,P,D)=>{P.props.push(['leg',0,0,D.fz+3]);sitP(P,D,1);P.legs[0]=P.legs[1]=-1.4;P.rz=.12*sin(u*TAU*2);P.piv=[0,0,0];P.eye='happy';P.hrz=.2*sin(u*TAU*2)}]]
};
const MOOD_OF=['idle','happy','sad','cry','love','eat','sleep','angry'];
/* ---------- renderer ---------- */
const VS=`attribute vec3 p;attribute vec3 n;attribute vec3 c;uniform mat4 M,V;uniform vec4 tint;varying vec3 vc;
void main(){vec3 N=normalize(mat3(M)*n);float d=max(dot(N,normalize(vec3(-.45,.85,.6))),0.);vec3 col=mix(c,tint.rgb*(c.r+c.g+c.b)/2.,tint.a);vc=col*(.66+.42*d);gl_Position=V*M*vec4(p,1.);}`;
const FS=`precision mediump float;varying vec3 vc;uniform float al;void main(){gl_FragColor=vec4(vc,al);}`;
function prog(gl,vs=VS,fs=FS){const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);return x};const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,vs));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,fs));gl.linkProgram(p);return p}
/* face texture: the photo becomes the pixel skin of the head's front */
const VS2=`attribute vec3 p;attribute vec2 uv;uniform mat4 M,V;varying vec2 vu;varying float lt;void main(){vec3 N=normalize(mat3(M)*vec3(0.,0.,1.));float d=max(dot(N,normalize(vec3(-.45,.85,.6))),0.);lt=(.66+.42*d)*.96;vu=uv;gl_Position=V*M*vec4(p,1.);}`;
const FS2=`precision mediump float;varying vec2 vu;varying float lt;uniform sampler2D tx;void main(){vec4 c=texture2D(tx,vu);if(c.a<.5)discard;gl_FragColor=vec4(min(c.rgb*lt*1.18,vec3(1.)),1.);}`;
const FACEPX=36;
function faceCanvas(img,a,asp=1){const NH=FACEPX,NW=Math.max(8,Math.round(FACEPX*asp)),c=document.createElement('canvas');c.width=NW;c.height=NH;const x=c.getContext('2d');x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';
 x.fillStyle='#3a2a2a';x.fillRect(0,0,NW,NH);
 const s=(a.s||1)*1.02,w=img.naturalWidth,h=img.naturalHeight,k=Math.max(NW/w,NH/h)*s,dw=w*k,dh=h*k;x.drawImage(img,(NW-dw)/2-(a.x||0)/100*dw,(NH-dh)/2-(a.y||0)/100*dh,dw,dh);
 const d=x.getImageData(0,0,NW,NH),p=d.data,q=v=>Math.round(v/255*13)/13*255;
 for(let i=0;i<p.length;i+=4){p[i]=q(p[i]);p[i+1]=q(p[i+1]);p[i+2]=q(p[i+2]);p[i+3]=255}
 x.putImageData(d,0,0);return c}
/* photo head: the picture becomes a thick pixel slab that replaces the animal's head */
const SIMG={};function slabImg(u){const c=SIMG[u];if(c)return c.ok?c:null;SIMG[u]={};const img=new Image();img.onload=()=>{const NH=46,NW=Math.max(8,Math.round(NH*img.naturalWidth/img.naturalHeight)),cv=document.createElement('canvas');cv.width=NW;cv.height=NH;const x=cv.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(img,0,0,NW,NH);
 SIMG[u]={ok:1,NW,NH,px:x.getImageData(0,0,NW,NH).data}};img.src=u;return null}
function slabVox(S0,TL){const v=new Vox(),{NW,NH,px}=S0,q=t=>Math.round(t/255*15)/15*255,h2=(r,g,b,k)=>'#'+[r,g,b].map(t=>Math.max(0,Math.min(255,Math.round(q(t)*k))).toString(16).padStart(2,'0')).join('');
 for(let y=0;y<NH;y++)for(let x=0;x<NW;x++){const i=(y*NW+x)*4;if(px[i+3]<128)continue;const r=px[i],g=px[i+1],b=px[i+2];
  for(let z=0;z<TL;z++)v.put(x,NH-1-y,z,z===TL-1?h2(r,g,b,1):z===0?h2(r,g,b,.55):h2(r,g,b,.8))}return v}
/* animal hood worn over the photo head: shell on top, back and sides, open at the front and bottom */
function mainCol(P){if(P._mc)return P._mc;const n={};for(const c of P.parts.head.v.m.values())n[c]=(n[c]||0)+1;return P._mc=Object.entries(n).sort((a,b)=>b[1]-a[1])[0][0]}
function hoodFace(P,eye){const v=headVariant(P,eye,''),D=P.dims,n={};for(const c of P.parts.head.v.m.values())n[c]=(n[c]||0)+1;const base=Object.entries(n).sort((a,b)=>b[1]-a[1])[0][0],out=[];
 for(const [k,c] of v.m){const [x,y,z]=k.split(',').map(Number);if(z>=D.fz||(z===D.fz-1&&c!==base))out.push([x,y,z-(D.fz-1),c])}
 if(!out.length)return {f:[],h:0};const y0=Math.min(...out.map(o=>o[1])),y1=Math.max(...out.map(o=>o[1]));return {f:out.map(o=>[o[0],o[1]-y0,o[2],o[3]]),h:y1-y0+1}}
function hoodVox(P,ix0,ix1,iy0,iy1,iz0,iz1,th,fh,face,pom){const v=new Vox(),c=mainCol(P),r=hex(c),lin='#'+r.map(t=>Math.round(255*(t*.45+.55)).toString(16).padStart(2,'0')).join('');
 const X0=ix0-th,X1=ix1+th,Y1=iy1+fh,Z0=iz0-th;
 for(let x=X0;x<X1;x++)for(let y=iy0;y<Y1;y++)for(let z=Z0;z<iz1;z++){const inside=x>=ix0&&x<ix1&&y<iy1&&z>=iz0;if(inside)continue;
  const ex=x===X0||x===X1-1,ey=y===Y1-1,ez=z===Z0;if(ex&&ey)continue;if(ey&&(ez||z===iz1-1))continue;
  v.put(x,y,z,(z===iz1-1&&y<iy1)||(y===iy1&&z===iz1-1)?lin:c)}
 /* the animal's face on the hood's forehead */
 if(face&&face.h){const cx=Math.round((ix0+ix1)/2),by=iy1+1+Math.max(0,Math.floor((fh-1-face.h)/2));for(const [x,y,z,col] of face.f){const X=x+cx,Y=y+by;if(Y>=Y1)continue;v.put(X,Y,iz1-1+z,col)}}
 /* ear flaps with pompoms */
 if(pom){for(const s of [-1,1]){const x0=s<0?X0:X1-th-1,zf=iz1-2;for(let y=iy0-5;y<iy0;y++)v.put(x0+(s<0?0:th),y,zf,c);const px=s<0?X0-1:X1-2,py=iy0-8;v.box(px,py,zf-1,px+3,py+3,zf+2,lin)}}
 return v}
/* mascot opening: a hole cut into the head front; the face sits at its back */
function holeOf(D,m){const hw=D.hx1-D.hx0,hh=D.hy1-D.hy0,hd=D.fz-D.hz0;m=m||{};
 let w=Math.round(m.w??(hw-4)),h=Math.round(m.h??(hh-3)),d=Math.round(m.d??2);w=Math.max(3,Math.min(hw-2,w));h=Math.max(3,Math.min(hh-2,h));d=Math.max(1,Math.min(hd-2,d));
 const x0=Math.max(D.hx0+1,Math.min(D.hx1-1-w,Math.floor(-w/2)));let y0=Math.round(D.hy0+(hh-h)/2+(m.y||0));y0=Math.max(D.hy0+1,Math.min(D.hy1-1-h,y0));
 return {x0,x1:x0+w,y0,y1:y0+h,z:D.fz-d,d,k:[w,h,d,y0].join('_')}}
function mount(host,opt={}){
 const cv=document.createElement('canvas');cv.className='p3d'+(opt.mini?' mini':'');host.appendChild(cv);
 const ov=document.createElement('div');ov.className='p3ov';host.appendChild(ov);
 const sh=document.createElement('i');sh.className='p3sh';host.insertBefore(sh,cv);
 const gl=cv.getContext('webgl',{antialias:true,alpha:true,premultipliedAlpha:false});if(!gl){cv.remove();ov.remove();sh.remove();return null}
 const pr=prog(gl);gl.useProgram(pr);const loc={p:gl.getAttribLocation(pr,'p'),n:gl.getAttribLocation(pr,'n'),c:gl.getAttribLocation(pr,'c'),M:gl.getUniformLocation(pr,'M'),V:gl.getUniformLocation(pr,'V'),tint:gl.getUniformLocation(pr,'tint'),al:gl.getUniformLocation(pr,'al')};
 gl.enable(gl.DEPTH_TEST);const pr2=prog(gl,VS2,FS2),l2={p:gl.getAttribLocation(pr2,'p'),uv:gl.getAttribLocation(pr2,'uv'),M:gl.getUniformLocation(pr2,'M'),V:gl.getUniformLocation(pr2,'V'),tx:gl.getUniformLocation(pr2,'tx')};const TX={};
 const I={id:null,P:null,mesh:{},yaw:opt.yaw??-.5,pitch:opt.pitch??.38,mood:'idle',anim:null,t0:performance.now(),alive:true,faceFn:null,dirty:1,turn:0,
  walkMode:null};
 const draw=(m,M,tint,al=1)=>{if(!m||!m.n)return;gl.bindBuffer(gl.ARRAY_BUFFER,m.b);gl.vertexAttribPointer(loc.p,3,gl.FLOAT,false,36,0);gl.vertexAttribPointer(loc.n,3,gl.FLOAT,false,36,12);gl.vertexAttribPointer(loc.c,3,gl.FLOAT,false,36,24);
  gl.enableVertexAttribArray(loc.p);gl.enableVertexAttribArray(loc.n);gl.enableVertexAttribArray(loc.c);gl.uniformMatrix4fv(loc.M,false,M);gl.uniform4fv(loc.tint,tint||[0,0,0,0]);gl.uniform1f(loc.al,al);gl.drawArrays(gl.TRIANGLES,0,m.n)};
 const cache=(k,f)=>I.mesh[k]||(I.mesh[k]=meshOf(gl,f()));
 I.set=id=>{if(I.id===id)return;for(const k in I.mesh)gl.deleteBuffer(I.mesh[k].b);I.mesh={};I.id=id;I.P=soften((SP[id]||SP.cat)());{let e=6;const Q=I.P.parts,vs=[Q.body,Q.head,Q.earL,Q.earR,...(Q.legs||[]),...(Q.tail||[])];for(const q of vs){if(!q)continue;for(const k of q.v.m.keys()){const s=k.split(','),x=+s[0],z=+s[2];e=max(e,abs(x+.5)+.5,abs(z+.5)+.5)}}I.ext=e}I.anim=null;I.sp=null;I.dirty=1};
 I.moodSet=m=>{I.mood=MOOD_OF.includes(m)||CH[m]?m:'idle'};
 I.play=(k,loops=2)=>{const L=NA[I.id]?.[k];if(!L)return 0;I.anim={f:L[1],d:L[0],loops,t:performance.now()};return L[0]*loops*1000};
 I.face=fn=>{I.faceFn=fn;I.faceSig=null};
 I.faceImg=fn=>{I.fimg=fn};
 const STX={};const smoothTex=u=>{const c=STX[u];if(c)return c.t;STX[u]={t:null};const img=new Image();img.onload=()=>{const H=256,W=Math.round(H*img.naturalWidth/img.naturalHeight),cv=document.createElement('canvas');cv.width=W;cv.height=H;cv.getContext('2d').drawImage(img,0,0,W,H);
   const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,cv);for(const [a,b] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);STX[u].t=t};img.src=u;return null};I.maskSet=m=>{I.mask=m};I.img3Set=m=>{I.img3=m};
 const texOf=(f,asp)=>{const k=f.u+'|'+JSON.stringify(f.a||{})+'|'+asp.toFixed(2);if(TX[k])return TX[k].t;if(!TX[k]){TX[k]={t:null};const img=new Image();img.onload=()=>{const c=faceCanvas(img,f.a||{},asp),t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);
   for(const [a,b] of [[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);TX[k].t=t};img.src=f.u}return null};
 let quadB=null;const faceQuad=(D,Hl)=>{const kk=I.id+Hl.k;if(quadB&&quadB.k===kk)return quadB.b;if(quadB)gl.deleteBuffer(quadB.b);const z=Hl.z+.02,x0=Hl.x0-.3,x1=Hl.x1+.3,y0=Hl.y0-.3,y1=Hl.y1+.3;
  const a=[x0,y1,z,0,0, x1,y1,z,1,0, x1,y0,z,1,1, x0,y1,z,0,0, x1,y0,z,1,1, x0,y0,z,0,1];const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(a),gl.STATIC_DRAW);quadB={k:kk,b};return b};
 let raf=0,lastW=0,lastH=0,drag=null;
 const size=()=>{const r=host.getBoundingClientRect(),dpr=Math.min(2,devicePixelRatio||1);const w=Math.round((opt.w||r.width)*dpr),h=Math.round((opt.h||r.height)*dpr);if(w!==lastW||h!==lastH){cv.width=lastW=w;cv.height=lastH=h}return [w/dpr,h/dpr]};
 function frame(now){if(!I.alive)return;raf=requestAnimationFrame(frame);if(opt.mini&&now-(I.last||0)<30)return;I.last=now;if(!I.P||document.hidden||!cv.isConnected)return;
  const [W,Hh]=size();if(W<10)return;gl.viewport(0,0,cv.width,cv.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const t=(now-I.t0)/1000,P=P0(),D=I.P.dims;let fn=CH[I.mood]||CH.idle,u=0;
  if(I.anim){const e=(now-I.anim.t)/1000;if(e>=I.anim.d*I.anim.loops){I.anim=null}else{u=(e/I.anim.d)%1;fn=I.anim.f}}
  if(I.walkMode&&!I.anim)fn=CH[I.walkMode]||fn;
  fn(u,t,P,D);if(!I.anim&&I.mood==='idle'&&!I.walkMode)blink(P,t);softPose(I,P,(now-(I.pt||now))/1000);I.pt=now;
  /* view: ortho, fitted to the pet */
  const top=Math.max((D.headTop||20)+(I.P.parts.earL?6:0),(I.topX||0)+2),sc=opt.mini?min(Hh*.8/(top+4),W*.5/((I.ext||12)+1.5)):min(Hh*.68/(top+3),W*.46/22),gy=opt.mini?Hh*.92:Hh*.82;
  const yaw=I.yaw+(opt.mini?0:.12*sin(t*.35)*(drag?0:1));
  const V=chain(T(-1,1,0),S(2/W,-2/Hh,-.0015),T(W/2+(opt.dx||0),gy,0),S(sc,-sc,sc),RX(I.pitch),RY(yaw));
  gl.uniformMatrix4fv(loc.V,false,V);
  const tint=P.tint?[...hex(P.tint[0]),P.tint[1]]:null;
  /* hierarchy */
  const rootPiv=P.piv||[0,D.bc,0];
  let R=chain(T(P.x,P.y,P.z),about(rootPiv,RY(P.ry),RX(P.rx),RZ(P.rz)),S(P.sc,P.sc,P.sc));
  if(P.ground){let lo=1e9;for(const x of [D.bx0,D.bx1])for(const y of [D.lh,D.top])for(const z of [D.bz0,D.bz0+D.bd])lo=min(lo,ap(R,[x,y,z])[1]);R=chain(T(0,-lo,0),R)}
  const bp=P.bp||[0,D.lh,D.bz0+D.bd*.3];const B=chain(R,about(bp,RX(P.brx),RY(P.bry),RZ(P.brz),S(P.bsx,P.bs,1)));
  draw(cache('body',()=>I.P.parts.body.v),B,tint);
  const hp=I.P.parts.head.p,Hm=chain(B,T(0,0,P.hz||0),about(hp,RY(P.hry),RX(P.hrx),RZ(P.hrz)),P.cheek?about([0,D.hy0,D.fz],S(1.06,1,1)):M4());
  const fsl=P.eye==='closed'||P.eye==='cry',FI=I.fimg&&I.fimg(fsl),SL=FI&&slabImg(FI.u),A3=I.img3||{};let EA=null;let SMQ=null;
  if(SL){const sc3=A3.s??1.15,hw=D.hx1-D.hx0,wv=hw*sc3,pu=wv/SL.NW,hv=SL.NH*pu,TL=Math.max(1,Math.round((A3.t??5)/pu)),cy=(D.hy0+D.hy1)/2+(A3.y||0)+(hv-(D.hy1-D.hy0))*.12,zc=(D.fz+D.hz0)/2+(D.fz-D.hz0)*.15;
   draw(cache('slab|'+FI.u.length+FI.u.slice(-16)+'|'+TL,()=>slabVox(SL,TL)),chain(Hm,T((A3.x||0)-wv/2,cy-hv/2,zc-TL*pu/2),S(pu,pu,pu)),null);
   if(A3.px===false){const tx=smoothTex(FI.u);if(tx)SMQ={tx,M:Hm,x0:(A3.x||0)-wv/2,x1:(A3.x||0)+wv/2,y0:cy-hv/2,y1:cy+hv/2,z:zc+TL*pu/2+.03}}
   EA={dx:Math.max(0,(wv-hw)/2*.7),dy:cy+hv/2-D.hy1-hv*.12,top:cy+hv/2,wv,dz:0};
   const HD=A3.hood||{};if(HD.on!==false){const sx0=(A3.x||0)-wv/2,sx1=sx0+wv,sy1=cy+hv/2,sy0=cy-hv/2,sz0=zc-TL*pu/2,sz1=zc+TL*pu/2,pad=HD.pad??.5,th=Math.round(HD.t??1),hy=HD.y||0,hz=HD.z||0;
    const ix0=Math.floor(sx0-pad),ix1=Math.ceil(sx1+pad),iy1=Math.ceil(sy1+pad+hy),iy0=Math.floor(sy1-(HD.cover??.7)*(sy1-sy0)+hy),iz0=Math.floor(sz0-pad+hz),iz1=Math.ceil(sz1+(HD.rim??.5)+hz);
    const fh=Math.round(HD.fh??7),hf=HD.face!==false,pm=HD.pom!==false,ey=P.eye||'open',hk=[ix0,ix1,iy0,iy1,iz0,iz1,th,fh,hf?ey:'-',pm].join('_');
    draw(cache('hood'+hk,()=>hoodVox(I.P,ix0,ix1,iy0,iy1,iz0,iz1,th,fh,hf?hoodFace(I.P,ey):null,pm)),Hm,tint);
    EA={dx:Math.max(0,(ix1-ix0-hw)/2*.75),dy:iy1+fh-D.hy1-1,top:iy1+fh,wv,dz:(iz0+iz1)/2-(D.fz-4)}}
   I.topX=EA.top}else I.topX=0;
  if(!SL){const ek=(P.eye||'open')+'|'+(P.mouth||'');draw(cache('h'+ek,()=>headVariant(I.P,P.eye,P.mouth)),Hm,tint)}
  const E3=A3.ear||{};
  for(const [k,s,a,b] of [['earL',-1,P.eL,P.eLy],['earR',1,P.eR,P.eRy]]){const e=I.P.parts[k];if(!e||(EA&&E3.on===false))continue;let m=e.flop?about(e.p,RX(.25-a*.6),RZ(s*.1)):about(e.p,RZ(-s*a*.7),RY(b),RX(a<0?-a*.4:0));
   if(EA){const es=E3.s??1;m=chain(T(s*(EA.dx+(E3.x||0)),EA.dy+(E3.y||0),EA.dz+(E3.z||0)),about(e.p,RZ(-s*(E3.a||0)*PI/180),S(es,es,es)),m)}draw(cache(k,()=>e.v),chain(Hm,m),tint)}
  if(P.tongue){draw(cache('tongue',()=>new Vox().box(-1,0,0,1,1,6,'#ff6b8b')),chain(Hm,T(0,(D.hy0||2)+1,D.fz-2),S(1,1,max(.05,P.tongue))),null)}
  I.P.parts.legs.forEach((L,i)=>{const sw=P.legs[i]||0,f=P.fold[i]||0;let m;
   if(L.wing){const s=i===0?-1:1;m=about(L.p,RZ(s*(P.wing[i]||0)),RX(sw*.2))}else m=about(L.p,RX(sw),S(1,(1-f*.75)*(1+(P.lz[i]||0)),1));
   draw(cache('leg'+i,()=>L.v),chain(D.biped&&!L.wing?R:B,m),tint)});
  if(I.P.parts.tail){let m=B;I.P.parts.tail.forEach((s,i)=>{const tw=P.tw&&P.tw[i];m=chain(m,tw?about(s.p,RY(tw[0]+P.tx*.3),RX(tw[1])):about(s.p,RY(P.tx*(i?.6:1)),RX(-P.ty*(i?.5:1))));draw(cache('tail'+i,()=>s.v),m,tint)})}
  for(const pp of P.props){const [n,x,y,z,rx,ry,rz]=pp;if(!PROPS[n])continue;draw(cache('p_'+n,PROPS[n]),chain(T(x,y,z),RX(rx||0),RY(ry||0),RZ(rz||0)),null)}
  if(P.hold){const [n,x,y,z,rx]=P.hold;draw(cache('p_'+n,PROPS[n]),chain(B,T(x,y,z),RX(rx||0)),null)}
  if(SMQ){const q=SMQ,a=[q.x0,q.y1,q.z,0,0, q.x1,q.y1,q.z,1,0, q.x1,q.y0,q.z,1,1, q.x0,q.y1,q.z,0,0, q.x1,q.y0,q.z,1,1, q.x0,q.y0,q.z,0,1];if(!I.smB)I.smB=gl.createBuffer();
   gl.useProgram(pr2);gl.bindBuffer(gl.ARRAY_BUFFER,I.smB);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(a),gl.DYNAMIC_DRAW);gl.disableVertexAttribArray(loc.n);gl.disableVertexAttribArray(loc.c);
   gl.vertexAttribPointer(l2.p,3,gl.FLOAT,false,20,0);gl.vertexAttribPointer(l2.uv,2,gl.FLOAT,false,20,12);gl.enableVertexAttribArray(l2.p);gl.enableVertexAttribArray(l2.uv);
   gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,q.tx);gl.uniform1i(l2.tx,0);gl.uniformMatrix4fv(l2.M,false,q.M);gl.uniformMatrix4fv(l2.V,false,V);gl.drawArrays(gl.TRIANGLES,0,6);gl.disableVertexAttribArray(l2.uv);gl.useProgram(pr);gl.uniformMatrix4fv(loc.V,false,V)}
  /* shadow under the pet */
  const g=ap(V,[P.x,0,P.z]),gx=(g[0]+1)/2*W,gpy=(1-g[1])/2*Hh,lift=max(0,P.y);sh.style.cssText=`left:${gx}px;top:${gpy}px;width:${sc*18*(1-min(.5,lift/30))}px;height:${sc*5}px`;
  /* idol face: a flat HTML layer glued to the head's front plane */
  if(I.faceFn){const sl=P.eye==='closed'||P.eye==='cry',fs=sl?'s':'n',html=I.faceFn(sl);
   if(!html){ov.innerHTML='';I.faceSig=null}else{if(I.faceSig!==html){ov.innerHTML=html;I.faceSig=html}
    const el=ov.firstElementChild,fz=D.fz+(I.P.parts.head.v?0:0),hx0=D.hx0,hx1=D.hx1,hy0=D.hy0,hy1=D.hy1;
    const M=chain(V,Hm),q=p=>{const v=ap(M,p);return [(v[0]+1)/2*W,(1-v[1])/2*Hh]};
    const a=q([hx0,hy1,fz+.6]),b=q([hx1,hy1,fz+.6]),c=q([hx0,hy0,fz+.6]),det=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
    if(el){el.style.transform=`matrix(${(b[0]-a[0])/100},${(b[1]-a[1])/100},${(c[0]-a[0])/100},${(c[1]-a[1])/100},${a[0]},${a[1]})`;el.style.visibility=det>40?'visible':'hidden'}}}
  else if(ov.firstChild){ov.innerHTML=''}
 }
 raf=requestAnimationFrame(frame);
 cv.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,yaw:I.yaw,pitch:I.pitch,moved:0};cv.setPointerCapture(e.pointerId)});
 cv.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(abs(dx)+abs(dy)>6)drag.moved=1;if(!drag.moved)return;if(opt.mini){I.onDragMove&&I.onDragMove(e);return}I.yaw=drag.yaw+dx*.012;I.pitch=cl(drag.pitch+dy*.006,-.2,1.2)});
 cv.addEventListener('pointerup',e=>{const d=drag;drag=null;if(d&&!d.moved&&I.onTap)I.onTap(e);else if(d&&d.moved&&opt.mini&&I.onDrop)I.onDrop(e)});
 cv.addEventListener('pointercancel',()=>{const d=drag;drag=null;if(d&&d.moved&&opt.mini&&I.onDrop)I.onDrop()});
 I.destroy=()=>{I.alive=false;cancelAnimationFrame(raf);for(const k in I.mesh)gl.deleteBuffer(I.mesh[k].b);cv.remove();ov.remove();sh.remove();try{gl.getExtension('WEBGL_lose_context')?.loseContext()}catch(_){}};
 I.cv=cv;I.has=k=>!!NA[I.id]?.[k];return I}
window.P3={mount,ok:(()=>{try{return !!document.createElement('canvas').getContext('webgl')}catch(_){return false}})()};
})();
