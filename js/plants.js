'use strict';
/* Drawings of materials, plants and hardscape. Each item is painted once to an offscreen sprite. */

/* ============ Helpers ============ */
const $=s=>document.querySelector(s);
const f1=v=>Number.isFinite(v)?v.toFixed(1):'—';
const f0=v=>Number.isFinite(v)?Math.round(v).toString():'—';
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;}}
function hashStr(s){let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;}
function hexRgb(h){h=h.trim();if(h.startsWith('rgb')){return h.match(/[\d.]+/g).slice(0,3).map(Number);}h=h.replace('#','');if(h.length===3)h=h.split('').map(c=>c+c).join('');const n=parseInt(h,16);return[n>>16&255,n>>8&255,n&255];}
function rgba(h,a){const[r,g,b]=hexRgb(h);return`rgba(${r},${g},${b},${a})`;}
function mix(a,b,t){const A=hexRgb(a),B=hexRgb(b);return'#'+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join('');}

/* ============ Canvas: patterns ============ */
const DPR=()=>Math.min(2,window.devicePixelRatio||1);
const TILE=96,tileCache={};
function makeTile(key){
  const dpr=DPR(),S=TILE;if(tileCache[key+dpr])return tileCache[key+dpr];
  const m=MAT[key],cv=document.createElement('canvas');cv.width=cv.height=S*dpr;const g=cv.getContext('2d');g.scale(dpr,dpr);
  const r=mulberry32(hashStr(key)),c=m.color;g.fillStyle=c;g.fillRect(0,0,S,S);
  const wrap=(x,y,fn)=>{for(const dx of[-S,0,S])for(const dy of[-S,0,S])fn(x+dx,y+dy);};
  const P={
    circles(){for(let i=0;i<72;i++){const x=r()*S,y=r()*S,rad=3+r()*3.2,fl=mix(c,'#ffffff',0.12+r()*0.14);wrap(x,y,(X,Y)=>{g.beginPath();g.arc(X,Y,rad,0,7);g.fillStyle=fl;g.fill();g.strokeStyle=mix(c,'#000000',0.4);g.lineWidth=0.8;g.stroke();g.beginPath();g.arc(X-rad*0.3,Y-rad*0.3,rad*0.3,0,7);g.fillStyle='rgba(255,255,255,.18)';g.fill();});}},
    scoria(){for(let i=0;i<81;i++){const x=r()*S,y=r()*S,rad=2.5+r()*3,fl=mix(c,i%2?'#000000':'#ffffff',0.15+r()*0.2),pts=[...Array(6)].map((_,k)=>[Math.cos(k/6*6.28)*rad*(0.7+r()*0.5),Math.sin(k/6*6.28)*rad*(0.7+r()*0.5)]);
      wrap(x,y,(X,Y)=>{g.beginPath();pts.forEach((p,k)=>k?g.lineTo(X+p[0],Y+p[1]):g.moveTo(X+p[0],Y+p[1]));g.closePath();g.fillStyle=fl;g.fill();});}
      for(let i=0;i<270;i++){g.fillStyle='rgba(0,0,0,.35)';g.fillRect(r()*S,r()*S,1,1);}},
    mesh(){g.strokeStyle=mix(c,'#ffffff',0.3);g.lineWidth=0.7;for(let i=-S;i<S*2;i+=4){g.beginPath();g.moveTo(i,0);g.lineTo(i+S,S);g.stroke();g.beginPath();g.moveTo(i,S);g.lineTo(i+S,0);g.stroke();}},
    shards(){for(let i=0;i<126;i++){const x=r()*S,y=r()*S,a=r()*6.28,l=2+r()*4,fl=i%3?'#1C1D1C':'#4A4B49';wrap(x,y,(X,Y)=>{g.beginPath();g.moveTo(X,Y);g.lineTo(X+Math.cos(a)*l,Y+Math.sin(a)*l);g.lineTo(X+Math.cos(a+1.9)*l*0.7,Y+Math.sin(a+1.9)*l*0.7);g.closePath();g.fillStyle=fl;g.fill();});}},
    mix(){for(let i=0;i<90;i++){const x=r()*S,y=r()*S,a=r()*3.14,w=2+r()*3.5,h=1.2+r()*1.6;wrap(x,y,(X,Y)=>{g.save();g.translate(X,Y);g.rotate(a);g.fillStyle=i%2?'#3A2516':'#6E4A30';g.fillRect(-w/2,-h/2,w,h);g.restore();});}
      g.strokeStyle='rgba(150,110,70,.55)';g.lineWidth=0.6;for(let i=0;i<54;i++){const x=r()*S,y=r()*S,a=r()*6.28;wrap(x,y,(X,Y)=>{g.beginPath();g.moveTo(X,Y);g.quadraticCurveTo(X+Math.cos(a)*3,Y+Math.sin(a)*3+2,X+Math.cos(a)*6,Y+Math.sin(a)*6);g.stroke();});}
      for(let i=0;i<63;i++){const x=r()*S,y=r()*S;wrap(x,y,(X,Y)=>{g.beginPath();g.arc(X,Y,0.9+r()*0.6,0,7);g.fillStyle='#E9E5DC';g.fill();});}
      for(let i=0;i<45;i++){g.fillStyle='#1C1C1C';g.fillRect(r()*S,r()*S,1.6,1.2);}},
    fibre(){g.lineWidth=0.7;for(let i=0;i<234;i++){const x=r()*S,y=r()*S,a=r()*6.28,l=3+r()*6;g.strokeStyle=mix(c,i%2?'#ffffff':'#000000',0.18+r()*0.15);wrap(x,y,(X,Y)=>{g.beginPath();g.moveTo(X,Y);g.quadraticCurveTo(X+Math.cos(a+0.6)*l*0.5,Y+Math.sin(a+0.6)*l*0.5,X+Math.cos(a)*l,Y+Math.sin(a)*l);g.stroke();});}},
    wavy(){g.lineWidth=0.9;for(let k=0;k<15;k++){const y0=k*S/15+r()*2;g.strokeStyle=mix(c,k%2?'#ffffff':'#000000',0.2);g.beginPath();for(let x=0;x<=S;x+=1){const y=y0+Math.sin(x/S*Math.PI*2*5+k)*1.6;x?g.lineTo(x,y):g.moveTo(x,y);}g.stroke();}},
    granule(){for(let i=0;i<306;i++){const x=r()*S,y=r()*S,rad=1+r()*1.6,fl=mix(c,r()<0.5?'#ffffff':'#000000',0.08+r()*0.22);wrap(x,y,(X,Y)=>{g.beginPath();g.arc(X,Y,rad,0,7);g.fillStyle=fl;g.fill();});}},
    stipple(){for(let i=0;i<1080;i++){g.fillStyle=r()<0.5?'rgba(0,0,0,.22)':'rgba(255,255,255,.35)';g.fillRect(r()*S,r()*S,0.9,0.9);}},
    leaves(){for(let i=0;i<81;i++){const x=r()*S,y=r()*S,a=r()*3.14,l=3+r()*3,fl=['#6E4321','#9A6A36','#5A3519','#B38146'][i%4];wrap(x,y,(X,Y)=>{g.save();g.translate(X,Y);g.rotate(a);g.beginPath();g.ellipse(0,0,l,l*0.45,0,0,7);g.fillStyle=fl;g.fill();g.strokeStyle='rgba(0,0,0,.3)';g.lineWidth=0.5;g.beginPath();g.moveTo(-l,0);g.lineTo(l,0);g.stroke();g.restore();});}},
    moss(){g.lineWidth=1;for(let i=0;i<540;i++){const x=r()*S,y=r()*S,l=1.5+r()*2.5;g.strokeStyle=mix(c,r()<0.5?'#C8E09A':'#203A18',0.3+r()*0.3);wrap(x,y,(X,Y)=>{g.beginPath();g.moveTo(X,Y);g.lineTo(X+(r()-0.5)*1.2,Y-l);g.stroke();});}}
  };
  P[m.pat]();
  const url=cv.toDataURL();tileCache[key+dpr]={cv,url};return tileCache[key+dpr];
}
const patCache={};
function patternFor(ctx,key){const dpr=DPR();const id=key+dpr;if(!patCache[id]){const p=ctx.createPattern(makeTile(key).cv,'repeat');try{p.setTransform(new DOMMatrix().scale(1/dpr));}catch(e){}patCache[id]=p;}return patCache[id];}

/* ============ Canvas: botanicals ============ */
let shadeK=1; // sprite pixel ratio, so shadows keep their size on dense screens
function leafShadow(ctx){ctx.shadowColor='rgba(6,22,12,.42)';ctx.shadowBlur=3.2*shadeK;ctx.shadowOffsetY=1.4*shadeK;ctx.shadowOffsetX=0.5*shadeK;}
function noShadow(ctx){ctx.shadowColor='transparent';}
function leafPath(ctx,len,wid){ctx.beginPath();ctx.moveTo(0,0);ctx.bezierCurveTo(len*0.25,-wid,len*0.75,-wid*0.9,len,0);ctx.bezierCurveTo(len*0.75,wid*0.9,len*0.25,wid,0,0);ctx.closePath();}
function drawLeaf(ctx,x,y,len,wid,ang,fill,o={}){
  if(len<0.5)return;ctx.save();ctx.translate(x,y);ctx.rotate(ang);leafPath(ctx,len,wid);
  if(o.grad){const gr=ctx.createLinearGradient(0,0,len,0);gr.addColorStop(0,fill);gr.addColorStop(0.65,fill);gr.addColorStop(1,o.grad);ctx.fillStyle=gr;}else{const gr=ctx.createLinearGradient(0,0,len,0);gr.addColorStop(0,mix(fill,'#10281A',0.28));gr.addColorStop(0.5,fill);gr.addColorStop(1,mix(fill,'#F4FFC8',0.14));ctx.fillStyle=gr;}
  ctx.fill();noShadow(ctx);
  if(o.band){ctx.fillStyle=rgba(o.band,0.62);leafPath(ctx,len*0.94,wid*0.36);ctx.fill();}
  if(wid>2){ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(len,0);ctx.bezierCurveTo(len*0.75,wid*0.9,len*0.25,wid,0,0);ctx.fillStyle='rgba(8,26,14,.17)';ctx.fill();}
  if(o.vein){ctx.save();leafPath(ctx,len,wid);ctx.clip();ctx.strokeStyle=o.vein;ctx.lineCap='round';ctx.lineWidth=Math.max(0.5,wid*(o.vw||0.1));ctx.beginPath();ctx.moveTo(len*0.04,0);ctx.lineTo(len*0.9,0);
    if(o.lat){for(const t of[0.22,0.42,0.62,0.8]){const w=wid*(1-Math.abs(t-0.45)*0.9)*0.72;ctx.moveTo(len*t,0);ctx.quadraticCurveTo(len*(t+0.08),-w*0.5,len*(t+0.14),-w);ctx.moveTo(len*t,0);ctx.quadraticCurveTo(len*(t+0.08),w*0.5,len*(t+0.14),w);}}
    ctx.stroke();
    if(o.net){ctx.lineWidth=Math.max(0.4,ctx.lineWidth*0.6);ctx.beginPath();for(const t of[0.33,0.53,0.72]){const w=wid*0.6*(1-Math.abs(t-0.5));ctx.moveTo(len*(t+0.07),-w);ctx.lineTo(len*(t+0.07),w);}ctx.stroke();}ctx.restore();}
  if(o.stripes){ctx.strokeStyle=o.stripes;ctx.lineWidth=Math.max(0.6,wid*0.2);ctx.beginPath();for(const s of[-0.38,0.38]){ctx.moveTo(len*0.08,wid*s);ctx.quadraticCurveTo(len*0.5,wid*s*1.15,len*0.86,wid*s*0.3);}ctx.stroke();}
  if(o.dots){ctx.save();leafPath(ctx,len,wid);ctx.clip();ctx.fillStyle=o.dots;for(let i=0;i<o.n;i++){const px=o.r()*len,py=(o.r()-0.5)*wid*1.6,rad=Math.max(0.5,wid*(0.06+o.r()*0.09));ctx.beginPath();ctx.arc(px,py,rad,0,7);ctx.fill();}ctx.restore();}
  if(o.edge){leafPath(ctx,len,wid);ctx.strokeStyle=o.edge;ctx.lineWidth=Math.max(0.4,wid*0.09);ctx.stroke();}
  ctx.restore();
}
const quadPt=(x0,y0,cx,cy,x1,y1,t)=>{const u=1-t;return[u*u*x0+2*u*t*cx+t*t*x1,u*u*y0+2*u*t*cy+t*t*y1];};
const quadTan=(x0,y0,cx,cy,x1,y1,t)=>[2*(1-t)*(cx-x0)+2*t*(x1-cx),2*(1-t)*(cy-y0)+2*t*(y1-cy)];
function fan(n){return[...Array(n).keys()].sort((a,b)=>Math.abs(b-(n-1)/2)-Math.abs(a-(n-1)/2));}
function stroke(ctx,col,w,fn){ctx.strokeStyle=col;ctx.lineWidth=w;ctx.lineCap='round';ctx.beginPath();fn();ctx.stroke();}
function creeper(ctx,bx,by,W,H,c,r,leafFn,n,droop){
  for(let i=0;i<n;i++){const side=i%2?1:-1;const reach=W*0.5*(0.45+r()*0.55);const rise=H*(0.25+r()*0.75)*(1-reach/(W*0.5)*0.4);
    const ex=bx+side*reach,ey=by-rise+(droop?H*0.25*r():0),cx=bx+side*reach*0.25,cy=by-rise*1.25-H*0.1;
    stroke(ctx,c.stem,Math.max(0.7,W*0.012),()=>{ctx.moveTo(bx,by);ctx.quadraticCurveTo(cx,cy,ex,ey);});
    for(let t=0.18;t<=1.001;t+=0.13){const p=quadPt(bx,by,cx,cy,ex,ey,t),tg=quadTan(bx,by,cx,cy,ex,ey,t),a=Math.atan2(tg[1],tg[0]);leafFn(p[0],p[1],a,t,i);}}
}
const FORMS={
  fittonia(ctx,bx,by,W,H,c,r){for(const i of fan(9)){const u=i/8-0.5,a=-Math.PI/2+u*2.5+(r()-0.5)*0.25;const reach=H*(0.62+r()*0.3)*(1-Math.abs(u)*0.35);const st=reach*0.32,sx=bx+Math.cos(a)*st,sy=by+Math.sin(a)*st;
    stroke(ctx,c.stem,Math.max(0.8,W*0.022),()=>{ctx.moveTo(bx,by);ctx.lineTo(sx,sy);});const len=reach*0.72;
    drawLeaf(ctx,sx,sy,len,len*0.5,a+(r()-0.5)*0.3,i%2?c.leaf2:c.leaf,{vein:c.vein,lat:true,net:true,vw:0.045});}},
  fern(ctx,bx,by,W,H,c,r){for(const i of fan(12)){const u=i/11-0.5,a=-Math.PI/2+u*2.6+(r()-0.5)*0.2;const len=H*(0.72+r()*0.3)*(1-Math.abs(u)*0.25);
    const ex=bx+Math.cos(a)*len*0.9,ey=by+Math.sin(a)*len*0.85+Math.abs(Math.cos(a))*len*0.35,cx=bx+Math.cos(a)*len*0.45,cy=by+Math.sin(a)*len*0.95;
    stroke(ctx,c.stem,Math.max(0.6,W*0.01),()=>{ctx.moveTo(bx,by);ctx.quadraticCurveTo(cx,cy,ex,ey);});
    for(let t=0.12;t<=1.0;t+=0.055){const p=quadPt(bx,by,cx,cy,ex,ey,t),tg=quadTan(bx,by,cx,cy,ex,ey,t),ang=Math.atan2(tg[1],tg[0]);const sz=Math.max(0.8,W*0.036*(1-t*0.55));
      for(const sd of[-1,1]){const na=ang+sd*1.25;ctx.fillStyle=sd>0?c.leaf:c.leaf2;ctx.beginPath();ctx.ellipse(p[0]+Math.cos(na)*sz*1.05,p[1]+Math.sin(na)*sz*1.05,sz,sz*0.78,na,0,7);ctx.fill();}}}},
  heart(ctx,bx,by,W,H,c,r){for(const i of fan(7)){const u=i/6-0.5,a=-Math.PI/2+u*1.9+(r()-0.5)*0.2;const st=H*(0.42+r()*0.3);const ex=bx+Math.cos(a)*st,ey=by+Math.sin(a)*st;
    stroke(ctx,c.stem,Math.max(0.6,W*0.011),()=>{ctx.moveTo(bx,by);ctx.quadraticCurveTo(bx+Math.cos(a)*st*0.4,by+Math.sin(a)*st*0.8,ex,ey);});
    const L=H*0.36*(0.85+r()*0.3),la=a+u*0.5;ctx.save();ctx.translate(ex,ey);ctx.rotate(la);ctx.beginPath();ctx.moveTo(0,0);ctx.bezierCurveTo(-L*0.28,-L*0.5,L*0.5,-L*0.62,L,0);ctx.bezierCurveTo(L*0.5,L*0.62,-L*0.28,L*0.5,0,0);ctx.closePath();
    ctx.fillStyle=i%2?c.leaf:c.leaf2;ctx.fill();ctx.strokeStyle=c.vein;ctx.lineWidth=Math.max(0.5,L*0.04);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(L*0.85,0);for(const s of[-1,1]){ctx.moveTo(0,0);ctx.quadraticCurveTo(L*0.3,s*L*0.3,L*0.7,s*L*0.2);}ctx.stroke();ctx.restore();}},
  moss(ctx,bx,by,W,H,c,r){for(const d of[{dx:-0.3,w:0.55,h:0.62},{dx:0.32,w:0.5,h:0.55},{dx:0,w:0.94,h:0.94}]){const cx=bx+d.dx*W*0.6,rw=W/2*d.w,rh=H*d.h;
    const gr=ctx.createRadialGradient(cx-rw*0.25,by-rh*0.85,1,cx,by-rh*0.3,rw*1.15);gr.addColorStop(0,c.leaf2);gr.addColorStop(0.55,c.leaf);gr.addColorStop(1,c.stem);
    ctx.beginPath();ctx.ellipse(cx,by,Math.max(0.5,rw),Math.max(0.5,rh),0,Math.PI,2*Math.PI);ctx.closePath();ctx.fillStyle=gr;ctx.fill();noShadow(ctx);
    const n=Math.round(420*d.w),l=Math.max(1,W*0.034);ctx.lineCap='round';ctx.lineWidth=Math.max(0.5,W*0.007);for(let i=0;i<n;i++){const a=Math.PI+r()*Math.PI,q=Math.sqrt(0.02+0.98*r()),x=cx+Math.cos(a)*rw*q,y=by+Math.sin(a)*rh*q,h=(by-y)/rh;
      ctx.strokeStyle=rgba(r()<0.25+h*0.5?(r()<0.5?c.vein:c.leaf2):(r()<0.6?c.leaf:c.stem),0.8);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+Math.cos(a)*l*0.6+(r()-0.5)*l*0.5,y-l*(0.45+r()*0.4));ctx.stroke();}leafShadow(ctx);}},
  selag(ctx,bx,by,W,H,c,r){for(const i of fan(11)){const u=i/10-0.5,a=-Math.PI/2+u*2.9+(r()-0.5)*0.2;const k=0.6+r()*0.4;let px=bx,py=by;
    for(let s=1;s<=14;s++){const t=s/14;const nx=bx+Math.cos(a)*W*0.5*k*t,ny=by+Math.sin(a)*H*k*t+Math.abs(Math.cos(a))*t*t*H*0.25;
      stroke(ctx,c.stem,Math.max(0.5,W*0.006),()=>{ctx.moveTo(px,py);ctx.lineTo(nx,ny);});const ang=Math.atan2(ny-py,nx-px);const sz=Math.max(0.8,W*0.034*(1-t*0.45));
      drawLeaf(ctx,nx,ny,sz,sz*0.42,ang-0.9,s%2?c.leaf:c.leaf2);drawLeaf(ctx,nx,ny,sz,sz*0.42,ang+0.9,s%2?c.leaf2:c.leaf);px=nx;py=ny;}}},
  pilea(ctx,bx,by,W,H,c,r){creeper(ctx,bx,by,W,H,c,r,(x,y,a,t,i)=>{const rad=Math.max(0.8,W*0.034);for(const sd of[-1,1]){const na=a+sd*1.4;ctx.beginPath();ctx.ellipse(x+Math.cos(na)*rad,y+Math.sin(na)*rad,rad,rad*0.85,na,0,7);ctx.fillStyle=sd>0?c.leaf:c.leaf2;ctx.fill();ctx.strokeStyle=c.vein;ctx.lineWidth=Math.max(0.4,rad*0.14);ctx.stroke();}},8,false);},
  ficus(ctx,bx,by,W,H,c,r){creeper(ctx,bx,by,W,H,c,r,(x,y,a,t,i)=>{const sd=(Math.round(t*10)%2)?1:-1;const L=Math.max(1,W*0.06*(1-t*0.3));drawLeaf(ctx,x,y,L,L*0.6,a+sd*1.0,sd>0?c.leaf:c.leaf2,{vein:c.vein,vw:0.08});},9,true);},
  peperomia(ctx,bx,by,W,H,c,r){creeper(ctx,bx,by,W,H,c,r,(x,y,a,t,i)=>{const rad=Math.max(0.8,W*0.04*(1-t*0.25));const sd=(Math.round(t*10)%2)?1:-1,na=a+sd*1.3,cx=x+Math.cos(na)*rad,cy=y+Math.sin(na)*rad;
    ctx.beginPath();ctx.arc(cx,cy,rad,0,7);ctx.fillStyle=c.leaf;ctx.fill();ctx.strokeStyle=c.vein;ctx.lineWidth=Math.max(0.4,rad*0.12);ctx.beginPath();ctx.arc(cx,cy,rad*0.55,0,7);ctx.moveTo(cx-rad*0.9,cy);ctx.lineTo(cx+rad*0.9,cy);ctx.moveTo(cx,cy-rad*0.9);ctx.lineTo(cx,cy+rad*0.9);ctx.stroke();},7,true);},
  tears(ctx,bx,by,W,H,c,r){const n=170;for(let i=0;i<n;i++){const a=Math.PI+r()*Math.PI,rr=Math.sqrt(r());const x=bx+Math.cos(a)*W/2*rr,y=by+Math.sin(a)*H*rr;ctx.beginPath();ctx.arc(x,y,Math.max(0.6,W*(0.016+r()*0.012)),0,7);ctx.fillStyle=r()<0.5?c.leaf:c.leaf2;ctx.fill();}},
  star(ctx,bx,by,W,H,c,r){for(const i of fan(10)){const u=i/9-0.5,a=-Math.PI/2+u*2.75;const len=Math.min(W*0.5*(0.8+r()*0.25),Math.abs(Math.sin(a))>0.3?H*1.05/Math.abs(Math.sin(a)):W*0.55);
    drawLeaf(ctx,bx,by,len,len*0.17,a,i%2?c.leaf:c.leaf2,{stripes:c.vein,edge:c.stem});}},
  polka(ctx,bx,by,W,H,c,r){for(let k=0;k<3;k++){const a=-Math.PI/2+(k-1)*0.28+(r()-0.5)*0.15,L=H*(0.72+r()*0.28);const ex=bx+Math.cos(a)*L,ey=by+Math.sin(a)*L;
    stroke(ctx,c.stem,Math.max(0.8,W*0.016),()=>{ctx.moveTo(bx,by);ctx.lineTo(ex,ey);});
    for(const t of[0.3,0.5,0.7,0.9]){const px=bx+(ex-bx)*t,py=by+(ey-by)*t,len=W*0.3*(1-t*0.35);for(const sd of[-1,1])drawLeaf(ctx,px,py,len,len*0.45,a+sd*(1.0-t*0.3),sd>0?c.leaf:c.leaf2,{vein:mix(c.leaf,'#ffffff',0.25),vw:0.06,dots:c.vein,n:9,r});}}},
  rosette(ctx,bx,by,W,H,c,r){for(const i of fan(11)){const u=i/10-0.5,a=-Math.PI/2+u*1.9;const len=H*(0.72+r()*0.3)*(1-Math.abs(u)*0.2),wid=len*0.19;
    ctx.save();ctx.translate(bx,by);ctx.rotate(a);ctx.beginPath();ctx.moveTo(0,-wid*0.2);ctx.bezierCurveTo(len*0.1,-wid*1.15,len*0.55,-wid*0.8,len,0);ctx.bezierCurveTo(len*0.55,wid*0.8,len*0.1,wid*1.15,0,wid*0.2);ctx.closePath();
    ctx.fillStyle=i%2?c.leaf:c.leaf2;ctx.fill();ctx.strokeStyle=c.stem;ctx.lineWidth=0.6;ctx.stroke();ctx.fillStyle=c.vein;
    for(let t=0.14;t<0.9;t+=0.1){const w=wid*(1-t)*0.8;for(let s=-w;s<=w;s+=Math.max(1.2,wid*0.28)){ctx.beginPath();ctx.arc(len*t,s,Math.max(0.4,wid*0.08),0,7);ctx.fill();}}ctx.restore();}},
  tilly(ctx,bx,by,W,H,c,r){for(const i of fan(18)){const u=i/17-0.5,a=-Math.PI/2+u*3.0+(r()-0.5)*0.15;const len=H*(0.6+r()*0.42)*(1-Math.abs(u)*0.15);
    drawLeaf(ctx,bx,by,len,len*0.075,a,Math.abs(u)<0.22?c.leaf:c.leaf2,{grad:Math.abs(u)<0.3?c.vein:null});}
    ctx.beginPath();ctx.ellipse(bx,by,W*0.12,H*0.06,0,0,7);ctx.fillStyle=c.stem;ctx.fill();},
  stone(ctx,bx,by,W,H,c,r,d){const N=12,pts=[],jag=d.kind2==='seiryu'?0.42:0.2;const peak=Math.floor(r()*N);
    for(let i=0;i<=N;i++){const t=i/N,ang=Math.PI+t*Math.PI;const rx=W/2*(0.86+r()*0.16);let ry=H*(1-jag+r()*jag)*(0.62+0.38*Math.sin(t*Math.PI));if(i===peak||i===peak+1)ry=H*(0.95+r()*0.08);pts.push([bx+Math.cos(ang)*rx,by+Math.sin(ang)*ry]);}
    pts.push([bx+W*0.44,by+H*0.12],[bx-W*0.44,by+H*0.12]);
    const path=()=>{ctx.beginPath();pts.forEach((p,k)=>k?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();};
    const gr=ctx.createLinearGradient(bx-W/2,by-H,bx+W/2,by);gr.addColorStop(0,c.leaf2);gr.addColorStop(0.55,c.leaf);gr.addColorStop(1,c.stem);
    path();ctx.fillStyle=gr;ctx.fill();ctx.save();path();ctx.clip();const cx=bx+(r()-0.5)*W*0.2,cy=by-H*0.35;
    for(let k=1;k<N;k+=2){ctx.beginPath();ctx.moveTo(pts[k][0],pts[k][1]);ctx.lineTo(pts[k+1][0],pts[k+1][1]);ctx.lineTo(cx,cy);ctx.closePath();ctx.fillStyle=k%4===1?'rgba(255,255,255,.10)':'rgba(0,0,0,.12)';ctx.fill();}
    if(d.kind2==='seiryu'){ctx.strokeStyle=rgba(c.vein,0.7);ctx.lineWidth=Math.max(0.7,W*0.012);for(let k=0;k<3;k++){let x=bx-W/2+r()*W,y=by-r()*H;ctx.beginPath();ctx.moveTo(x,y);for(let s=0;s<6;s++){x+=W*0.08+r()*W*0.06;y+=(r()-0.6)*H*0.18;ctx.lineTo(x,y);}ctx.stroke();}}
    else{const n=d.kind2==='lava'?70:26;for(let k=0;k<n;k++){const x=bx+(r()-0.5)*W,y=by-r()*H,rad=Math.max(0.6,W*(d.kind2==='lava'?0.012+r()*0.018:0.02+r()*0.035));ctx.beginPath();ctx.ellipse(x,y,rad,rad*0.7,r(),0,7);ctx.fillStyle=rgba(c.vein,0.55);ctx.fill();}
      if(d.kind2==='dragon'){ctx.strokeStyle='rgba(60,40,20,.25)';ctx.lineWidth=0.8;for(let k=0;k<6;k++){const y=by-H*(0.15+k*0.13);ctx.beginPath();ctx.moveTo(bx-W/2,y);ctx.bezierCurveTo(bx-W/6,y-H*0.06,bx+W/6,y+H*0.06,bx+W/2,y);ctx.stroke();}}}
    ctx.restore();path();ctx.strokeStyle=rgba(c.stem,0.8);ctx.lineWidth=0.8;ctx.stroke();},
  wood(ctx,bx,by,W,H,c,r){ctx.lineCap='round';ctx.lineJoin='round';
    const seg=(x,y,a,len,th,d)=>{const ex=x+Math.cos(a)*len,ey=y+Math.sin(a)*len,cx=(x+ex)/2+(r()-0.5)*len*0.35,cy=(y+ey)/2+(r()-0.5)*len*0.2;
      ctx.strokeStyle=c.stem;ctx.lineWidth=th;ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(cx,cy,ex,ey);ctx.stroke();
      ctx.strokeStyle=c.leaf2;ctx.lineWidth=Math.max(0.5,th*0.28);ctx.beginPath();ctx.moveTo(x-th*0.18,y);ctx.quadraticCurveTo(cx-th*0.18,cy,ex-th*0.12,ey);ctx.stroke();
      if(d>0){const k=2+(r()<0.3?1:0);for(let i=0;i<k;i++)seg(ex,ey,a+(i-(k-1)/2)*(0.55+r()*0.35)+(r()-0.5)*0.2,len*(0.62+r()*0.14),th*0.6,d-1);}};
    seg(bx-W*0.25,by+H*0.02,Math.PI+0.2,W*0.25,W*0.05,1);seg(bx+W*0.2,by+H*0.02,-0.2,W*0.28,W*0.05,1);
    seg(bx,by+H*0.04,-Math.PI/2+(r()-0.5)*0.5,H*0.42,W*0.075,3);},
  cork(ctx,bx,by,W,H,c,r){const pts=[[bx-W*0.45,by+H*0.05]];for(let i=1;i<=4;i++)pts.push([bx-W*(0.45+r()*0.06),by-H*i/4*0.85]);for(let i=0;i<=8;i++)pts.push([bx-W*0.48+W*0.96*i/8,by-H*(0.82+r()*0.18)]);for(let i=4;i>=1;i--)pts.push([bx+W*(0.45+r()*0.06),by-H*i/4*0.85]);pts.push([bx+W*0.45,by+H*0.05]);
    const path=()=>{ctx.beginPath();pts.forEach((p,k)=>k?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();};
    const gr=ctx.createLinearGradient(bx-W/2,0,bx+W/2,0);gr.addColorStop(0,c.stem);gr.addColorStop(0.4,c.leaf);gr.addColorStop(0.7,c.leaf2);gr.addColorStop(1,c.stem);
    path();ctx.fillStyle=gr;ctx.fill();ctx.save();path();ctx.clip();
    for(let k=0;k<18;k++){let x=bx-W/2+r()*W,y=by;const top=by-H*(0.3+r()*0.7);ctx.strokeStyle=k%3?rgba(c.stem,0.75):rgba(c.leaf2,0.6);ctx.lineWidth=Math.max(0.6,W*(0.008+r()*0.012));ctx.beginPath();ctx.moveTo(x,y);while(y>top){y-=H*0.08;x+=(r()-0.5)*W*0.03;ctx.lineTo(x,y);}ctx.stroke();}
    ctx.restore();}
};
/* ---- added forms ---- */
function strap(ctx,x,y,len,wid,ang,bend,fill,o={}){ // long leaf along a curve; bend bows the tip towards the ground
  const N=14,ex=x+Math.cos(ang)*len,ey=y+Math.sin(ang)*len+bend*len,cx=x+Math.cos(ang)*len*0.5,cy=y+Math.sin(ang)*len*0.72;
  const L=[],R=[];for(let i=0;i<=N;i++){const t=i/N,p=quadPt(x,y,cx,cy,ex,ey,t),g=quadTan(x,y,cx,cy,ex,ey,t),m=Math.hypot(g[0],g[1])||1;
    const prof=o.taper?Math.pow(1-t,0.7)*(0.75+0.25*Math.min(1,t*6)):Math.sin(Math.PI*Math.min(1,0.12+t*0.88))**0.6;const ru=o.ruffle?1+Math.sin(t*22+ang*9)*o.ruffle:1;const w=wid*prof*ru;
    L.push([p[0]-g[1]/m*w,p[1]+g[0]/m*w]);R.push([p[0]+g[1]/m*w,p[1]-g[0]/m*w]);}
  const poly=(A,B)=>{ctx.beginPath();A.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));for(let i=B.length-1;i>=0;i--)ctx.lineTo(B[i][0],B[i][1]);ctx.closePath();};
  if(o.grad){const g=ctx.createLinearGradient(x,y,ex,ey);g.addColorStop(0,o.grad);g.addColorStop(o.gs||0.45,fill);g.addColorStop(1,o.tip||fill);ctx.fillStyle=g;}else ctx.fillStyle=fill;
  poly(L,R);ctx.fill();noShadow(ctx);
  const M=L.map((p,i)=>[(p[0]+R[i][0])/2,(p[1]+R[i][1])/2]);poly(M,Math.cos(ang)>0?L:R);ctx.fillStyle='rgba(8,24,14,.16)';ctx.fill();
  if(o.mid){ctx.strokeStyle=o.mid;ctx.lineWidth=Math.max(0.5,wid*0.16);ctx.beginPath();M.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.stroke();}
  leafShadow(ctx);return{L,R,M};
}
function flower(ctx,x,y,R,col,eye){ctx.fillStyle=col;for(let k=0;k<5;k++){const a=k/5*6.283-1.57;ctx.beginPath();ctx.ellipse(x+Math.cos(a)*R*0.55,y+Math.sin(a)*R*0.5,R*0.52,R*0.42,a,0,7);ctx.fill();}
  noShadow(ctx);ctx.fillStyle=eye;ctx.beginPath();ctx.arc(x,y,R*0.24,0,7);ctx.fill();leafShadow(ctx);}
Object.assign(FORMS,{
  maidenhair(ctx,bx,by,W,H,c,r){for(const i of fan(13)){const u=i/12-0.5,a=-Math.PI/2+u*2.3+(r()-0.5)*0.2,len=H*(0.7+r()*0.32)*(1-Math.abs(u)*0.2);
    const ex=bx+Math.cos(a)*len*W/H*0.85,ey=by+Math.sin(a)*len*0.92+Math.abs(u)*len*0.3,cx=bx+Math.cos(a)*len*0.3,cy=by+Math.sin(a)*len;
    stroke(ctx,c.stem,Math.max(0.5,W*0.006),()=>{ctx.moveTo(bx,by);ctx.quadraticCurveTo(cx,cy,ex,ey);});
    for(let t=0.38;t<=1.001;t+=0.075){const p=quadPt(bx,by,cx,cy,ex,ey,t),g=quadTan(bx,by,cx,cy,ex,ey,t),b=Math.atan2(g[1],g[0]);
      for(const sd of[-1,1]){const sl=W*0.105*(1.25-t*0.75),na=b+sd*0.95,qx=p[0]+Math.cos(na)*sl,qy=p[1]+Math.sin(na)*sl;stroke(ctx,c.stem,Math.max(0.35,W*0.003),()=>{ctx.moveTo(p[0],p[1]);ctx.lineTo(qx,qy);});
        for(const k of[0.5,1]){const fx=p[0]+(qx-p[0])*k,fy=p[1]+(qy-p[1])*k,R=Math.max(1,W*0.03*(1.1-t*0.3)),fa=na+(k<1?sd*0.7:0);ctx.beginPath();ctx.moveTo(fx-Math.cos(fa)*R*0.4,fy-Math.sin(fa)*R*0.4);ctx.arc(fx,fy,R,fa-1.05,fa+1.05);ctx.closePath();ctx.fillStyle=r()<0.3?c.vein:r()<0.5?c.leaf:c.leaf2;ctx.fill();}}}}},
  nest(ctx,bx,by,W,H,c,r){for(const i of fan(15)){const u=i/14-0.5,a=-Math.PI/2+u*2.35+(r()-0.5)*0.12,len=Math.min(H*(0.86+r()*0.2),W*0.56/Math.max(0.35,Math.abs(Math.cos(a))));
    strap(ctx,bx,by,len,len*0.095,a,Math.abs(u)*0.34,i%2?c.leaf:c.leaf2,{mid:c.vein,ruffle:0.13,grad:mix(c.leaf2,'#1E3A16',0.5),tip:mix(c.leaf,'#D5EE92',0.25)});}},
  feather(ctx,bx,by,W,H,c,r){for(let i=0;i<26;i++){const u=(i*7%26)/25-0.5,x0=bx+u*W*0.62,a=-Math.PI/2+u*2.2+(r()-0.5)*0.7,len=H*(0.7+r()*0.5);const col=[c.leaf,c.leaf2,c.vein][Math.floor(r()*2.4)];
    const ex=x0+Math.cos(a)*len*1.3,ey=by+Math.sin(a)*len*0.8;stroke(ctx,c.stem,Math.max(0.4,W*0.005),()=>{ctx.moveTo(x0,by);ctx.lineTo(ex,ey);});
    for(let t=0.15;t<=1;t+=0.09){const px=x0+(ex-x0)*t,py=by+(ey-by)*t,sl=len*0.42*(1-t*0.8);for(const sd of[-1,1]){const na=a+sd*0.95;stroke(ctx,col,Math.max(0.6,W*0.011),()=>{ctx.moveTo(px,py);ctx.lineTo(px+Math.cos(na)*sl,py+Math.sin(na)*sl);});}}}},
  palm(ctx,bx,by,W,H,c,r){for(const cane of[-1,1,0]){const x0=bx+cane*W*0.07,ch=H*(0.3+r()*0.12);const tx=x0+cane*W*0.05,ty=by-ch;stroke(ctx,c.stem,Math.max(1,W*0.022),()=>{ctx.moveTo(x0,by);ctx.lineTo(tx,ty);});
    for(const i of fan(5)){const u=i/4-0.5,a=-Math.PI/2+u*2.1+cane*0.25,len=H*(0.55+r()*0.14);const ex=tx+Math.cos(a)*len*0.85,ey=ty+Math.sin(a)*len*0.8+Math.abs(Math.cos(a))*len*0.35,cx=tx+Math.cos(a)*len*0.35,cy=ty+Math.sin(a)*len*0.95;
      stroke(ctx,c.vein,Math.max(0.6,W*0.008),()=>{ctx.moveTo(tx,ty);ctx.quadraticCurveTo(cx,cy,ex,ey);});
      for(let t=0.22;t<=1.001;t+=0.078){const p=quadPt(tx,ty,cx,cy,ex,ey,t),g=quadTan(tx,ty,cx,cy,ex,ey,t),b=Math.atan2(g[1],g[0]),L=W*0.17*Math.sin(Math.PI*(0.2+t*0.68));for(const sd of[-1,1])drawLeaf(ctx,p[0],p[1],L,L*0.12,b+sd*0.85,sd>0?c.leaf:c.leaf2);}}}},
  arrow(ctx,bx,by,W,H,c,r){for(const i of fan(9)){const u=i/8-0.5,a=-Math.PI/2+u*2.0+(r()-0.5)*0.2,st=H*(0.45+r()*0.3)*(1-Math.abs(u)*0.25),ex=bx+Math.cos(a)*st*0.95,ey=by+Math.sin(a)*st;
    stroke(ctx,c.stem,Math.max(0.7,W*0.012),()=>{ctx.moveTo(bx,by);ctx.quadraticCurveTo(bx+Math.cos(a)*st*0.3,by+Math.sin(a)*st*0.8,ex,ey);});
    const L=H*0.34*(0.85+r()*0.3),la=u*2.6+(u>=0?0.55:-0.55)-Math.PI/2+u*0.4;ctx.save();ctx.translate(ex,ey);ctx.rotate(la);
    const shape=()=>{ctx.beginPath();ctx.moveTo(0,0);ctx.bezierCurveTo(-L*0.1,-L*0.12,-L*0.42,-L*0.2,-L*0.4,-L*0.38);ctx.bezierCurveTo(-L*0.05,-L*0.5,L*0.45,-L*0.36,L*0.85,0);ctx.bezierCurveTo(L*0.45,L*0.36,-L*0.05,L*0.5,-L*0.4,L*0.38);ctx.bezierCurveTo(-L*0.42,L*0.2,-L*0.1,L*0.12,0,0);ctx.closePath();};
    const g=ctx.createLinearGradient(0,-L*0.4,0,L*0.4);const f=i%2?c.leaf:c.leaf2;g.addColorStop(0,f);g.addColorStop(0.36,mix(f,c.vein,0.25));g.addColorStop(0.5,c.vein);g.addColorStop(0.64,mix(f,c.vein,0.25));g.addColorStop(1,mix(f,'#12301A',0.18));
    shape();ctx.fillStyle=g;ctx.fill();noShadow(ctx);ctx.strokeStyle=rgba(c.vein,0.8);ctx.lineWidth=Math.max(0.4,L*0.022);ctx.beginPath();for(const s of[-1,1]){ctx.moveTo(0,0);ctx.lineTo(-L*0.3,s*L*0.32);for(const t of[0.12,0.34]){ctx.moveTo(L*t,0);ctx.quadraticCurveTo(L*(t+0.1),s*L*0.14,L*(t+0.24),s*L*0.21);}}ctx.stroke();ctx.restore();leafShadow(ctx);}},
  begonia(ctx,bx,by,W,H,c,r){for(const i of fan(10)){const u=i/9-0.5,a=-Math.PI/2+u*2.5+(r()-0.5)*0.25,st=H*(0.5+r()*0.25)*(1-Math.abs(u)*0.3),ex=bx+Math.cos(a)*st,ey=by+Math.sin(a)*st;
    stroke(ctx,c.stem,Math.max(0.8,W*0.016),()=>{ctx.moveTo(bx,by);ctx.lineTo(ex,ey);});
    const L=W*0.27*(0.85+r()*0.3),s=u<0?-1:1,la=-Math.PI/2+u*2.4;ctx.save();ctx.translate(ex,ey);ctx.rotate(la);ctx.scale(1,s);
    const shape=()=>{ctx.beginPath();ctx.moveTo(0,0);ctx.bezierCurveTo(-L*0.35,-L*0.25,-L*0.1,-L*0.62,L*0.35,-L*0.46);ctx.bezierCurveTo(L*0.65,-L*0.4,L*0.8,-L*0.15,L,0);ctx.bezierCurveTo(L*0.65,L*0.18,L*0.4,L*0.42,L*0.05,L*0.34);ctx.bezierCurveTo(-L*0.18,L*0.28,-L*0.12,L*0.08,0,0);ctx.closePath();};
    shape();const g=ctx.createRadialGradient(L*0.15,0,1,L*0.25,0,L*0.75);g.addColorStop(0,c.vein);g.addColorStop(0.3,i%2?c.leaf:c.leaf2);g.addColorStop(0.72,i%2?c.leaf:c.leaf2);g.addColorStop(1,c.dark);ctx.fillStyle=g;ctx.fill();noShadow(ctx);
    ctx.save();shape();ctx.clip();ctx.fillStyle=rgba(c.dark,0.75);for(const[t,k]of[[-0.1,-0.4],[0.18,-0.42],[0.45,-0.32],[0.68,-0.18],[0.6,0.14],[0.35,0.27],[0.08,0.26]]){ctx.beginPath();ctx.ellipse(L*t,L*k,L*0.1,L*0.055,k*2,0,7);ctx.fill();}ctx.restore();
    ctx.strokeStyle=rgba(c.vein,0.85);ctx.lineWidth=Math.max(0.4,L*0.02);ctx.beginPath();for(const[t,k]of[[0.85,0],[0.3,-0.36],[0.6,-0.24],[0.3,0.28],[0,-0.3]]){ctx.moveTo(0,0);ctx.quadraticCurveTo(L*t*0.5,L*k*0.7,L*t,L*k);}ctx.stroke();
    ctx.restore();leafShadow(ctx);}},
  ovals(ctx,bx,by,W,H,c,r,d){const o=d.shape;for(const i of fan(o.n)){const u=i/(o.n-1)-0.5,a=-Math.PI/2+u*o.spread+(r()-0.5)*0.18;const ell=1/Math.hypot(Math.cos(a)/(W*0.52),Math.sin(a)/(H*0.98));const reach=ell*(0.84+r()*0.18),st=reach*o.petiole,sx=bx+Math.cos(a)*st,sy=by+Math.sin(a)*st;
      stroke(ctx,c.stem,Math.max(0.8,W*0.018),()=>{ctx.moveTo(bx,by);ctx.lineTo(sx,sy);});const len=reach-st;
      drawLeaf(ctx,sx,sy,len,len*o.ratio*0.62,a+u*0.25,i%2?c.leaf2:c.leaf,{vein:c.vein,lat:true,net:o.net,vw:o.vw,band:o.band});}
    if(o.flower)for(let k=0;k<o.flowers;k++){const u=o.flowers>1?k/(o.flowers-1)-0.5:0,fx=bx+u*W*0.42+(r()-0.5)*W*0.06,fy=by-H*(0.72+r()*0.3-Math.abs(u)*0.35);stroke(ctx,c.stem,Math.max(0.6,W*0.008),()=>{ctx.moveTo(bx+u*W*0.1,by-H*0.25);ctx.quadraticCurveTo(bx+u*W*0.2,fy+H*0.1,fx,fy);});flower(ctx,fx,fy,W*0.062,k%2?o.flower:mix(o.flower,'#ffffff',0.16),'#F6D75A');}},
  brom(ctx,bx,by,W,H,c,r){for(const i of fan(17)){const u=i/16-0.5,a=-Math.PI/2+u*2.75+(r()-0.5)*0.1,len=1/Math.hypot(Math.cos(a)/(W*0.55),Math.sin(a)/(H*1.02))*(0.9+r()*0.14);
    strap(ctx,bx,by-H*0.03,len,W*0.042,a,Math.abs(u)*0.22,i%2?c.leaf:c.leaf2,{taper:true,grad:c.vein,gs:0.5,tip:mix(c.leaf2,'#FF8A5C',0.25)});}},
  flytrap(ctx,bx,by,W,H,c,r){for(const i of fan(9)){const u=i/8-0.5,a=-Math.PI/2+u*2.8+(r()-0.5)*0.12,len=1/Math.hypot(Math.cos(a)/(W*0.36),Math.sin(a)/(H*0.66))*(0.85+r()*0.2);
      strap(ctx,bx,by,len,W*0.032,a,Math.abs(u)*0.08,i%2?c.leaf:c.leaf2,{mid:c.stem});const ex=bx+Math.cos(a)*len,ey=by+Math.sin(a)*len+Math.abs(u)*0.08*len,T=W*0.115*(0.85+r()*0.3),open=0.35+r()*0.4;
      ctx.save();ctx.translate(ex,ey);ctx.rotate(a);for(const s of[-1,1]){ctx.save();ctx.rotate(s*open);ctx.strokeStyle=c.leaf2;ctx.lineWidth=Math.max(0.5,T*0.05);ctx.beginPath();for(let k=0;k<8;k++){const q=0.25+k*0.15;const x=T*q*1.05,y=s*T*0.36*Math.sin(Math.PI*Math.min(1,q/1.4));ctx.moveTo(x,y);ctx.lineTo(x+T*0.18,y-s*T*0.34);}ctx.stroke();
        const g=ctx.createLinearGradient(0,0,0,s*T*0.45);g.addColorStop(0,c.vein);g.addColorStop(0.6,mix(c.vein,c.leaf2,0.35));g.addColorStop(1,c.leaf2);ctx.beginPath();ctx.moveTo(0,0);ctx.bezierCurveTo(T*0.15,s*T*0.62,T*1.15,s*T*0.62,T*1.35,0);ctx.quadraticCurveTo(T*0.7,-s*T*0.06,0,0);ctx.closePath();ctx.fillStyle=g;ctx.fill();ctx.restore();}
      ctx.restore();}},
  sundew(ctx,bx,by,W,H,c,r){for(const i of fan(13)){const u=i/12-0.5,a=-Math.PI/2+u*2.7+(r()-0.5)*0.15,len=1/Math.hypot(Math.cos(a)/(W*0.5),Math.sin(a)/(H*0.95))*(0.8+r()*0.22);
      const S=strap(ctx,bx,by,len,W*0.02,a,Math.abs(u)*0.12,i%2?c.leaf:c.leaf2,{});noShadow(ctx);
      for(let k=6;k<S.L.length;k++)for(const P of[S.L[k],S.R[k]]){const m=S.M[k];const dx=P[0]-m[0],dy=P[1]-m[1],n=Math.hypot(dx,dy)||1,l=W*0.04;const qx=P[0]+dx/n*l,qy=P[1]+dy/n*l-l*0.2;ctx.strokeStyle=c.vein;ctx.lineWidth=Math.max(0.4,W*0.004);ctx.beginPath();ctx.moveTo(P[0],P[1]);ctx.lineTo(qx,qy);ctx.stroke();
        ctx.fillStyle='rgba(235,96,104,.95)';ctx.beginPath();ctx.arc(qx,qy,Math.max(0.7,W*0.009),0,7);ctx.fill();ctx.fillStyle='rgba(255,255,255,.85)';ctx.beginPath();ctx.arc(qx-W*0.003,qy-W*0.004,Math.max(0.35,W*0.0035),0,7);ctx.fill();}
      leafShadow(ctx);}},
  echeveria(ctx,bx,by,W,H,c,r){const rows=[[11,1,1.42],[9,0.84,1.15],[7,0.66,0.85],[5,0.46,0.5]];rows.forEach(([n,k,sp],ri)=>{for(const i of fan(n)){const u=i/(n-1)-0.5,a=-Math.PI/2+u*2*sp;const L=1/Math.hypot(Math.cos(a)/(W*0.5),Math.sin(a)/H)*k,w=W*0.105*(0.75+k*0.35);
      ctx.save();ctx.translate(bx,by-H*0.03*ri);ctx.rotate(a);ctx.beginPath();ctx.moveTo(0,0);ctx.bezierCurveTo(L*0.3,-w*0.5,L*0.62,-w*1.35,L*0.93,-w*0.35);ctx.lineTo(L*1.02,0);ctx.lineTo(L*0.93,w*0.35);ctx.bezierCurveTo(L*0.62,w*1.35,L*0.3,w*0.5,0,0);ctx.closePath();
      const g=ctx.createLinearGradient(0,0,L,0);g.addColorStop(0,c.stem);g.addColorStop(0.55,i%2?c.leaf:c.leaf2);g.addColorStop(0.9,mix(c.leaf2,'#ffffff',0.2));g.addColorStop(1,c.vein);ctx.fillStyle=g;ctx.fill();ctx.restore();}});},
  lithops(ctx,bx,by,W,H,c,r){for(const[dx,k]of[[-0.29,0.8],[0.3,0.72],[0.02,1]]){const cx=bx+dx*W,w=W*0.23*k,h=H*k*0.8;for(const s of[-1,1]){const x=cx+s*w*0.52;ctx.beginPath();ctx.moveTo(cx+s*w*0.05,by);ctx.lineTo(cx+s*w*0.05,by-h*0.82);ctx.bezierCurveTo(cx+s*w*0.2,by-h*1.08,cx+s*w*1.02,by-h*1.05,cx+s*w,by-h*0.42);ctx.quadraticCurveTo(cx+s*w*0.98,by-h*0.1,cx+s*w*0.72,by);ctx.closePath();
      const g=ctx.createLinearGradient(0,by-h,0,by);g.addColorStop(0,c.leaf2);g.addColorStop(0.45,c.leaf);g.addColorStop(1,c.stem);ctx.fillStyle=g;ctx.fill();noShadow(ctx);ctx.save();ctx.clip();ctx.strokeStyle=rgba(c.vein,0.75);ctx.lineWidth=Math.max(0.5,w*0.05);for(let q=0;q<9;q++){const px=x+(r()-0.5)*w*0.8,py=by-h*(0.74+r()*0.22);ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(px+(r()-0.5)*w*0.3,py+(r()-0.5)*h*0.12);ctx.stroke();}ctx.restore();leafShadow(ctx);}}},
  cactus(ctx,bx,by,W,H,c,r){const st=[[-0.36,0.5,-0.32],[0.37,0.46,0.34],[-0.2,0.78,-0.14],[0.22,0.72,0.16],[0,1,0.02]];for(const[dx,k,lean]of st){const w=W*0.092,h=H*k*0.96;ctx.save();ctx.translate(bx+dx*W*0.75,by);ctx.rotate(lean);
      const body=()=>{ctx.beginPath();ctx.moveTo(-w*0.8,0);ctx.lineTo(-w,-h+w);ctx.arc(0,-h+w,w,Math.PI,0);ctx.lineTo(w*0.8,0);ctx.closePath();};const g=ctx.createLinearGradient(-w,0,w,0);g.addColorStop(0,c.leaf);g.addColorStop(0.35,c.leaf2);g.addColorStop(1,c.stem);body();ctx.fillStyle=g;ctx.fill();noShadow(ctx);
      ctx.strokeStyle=c.vein;ctx.lineWidth=Math.max(0.4,w*0.07);let row=0;for(let y=-w*0.3;y>-h+w*0.25;y-=w*0.44,row++){for(let q=-2;q<=2;q++){const x=(q+(row%2?0.5:0))*w*0.42;if(Math.abs(x)>w*0.95)continue;ctx.beginPath();for(let j=0;j<6;j++){const b=j/6*6.283+0.3,l=w*0.27;ctx.moveTo(x,y);ctx.lineTo(x+Math.cos(b)*l,y+Math.sin(b)*l);}ctx.stroke();ctx.fillStyle='rgba(255,250,225,.9)';ctx.beginPath();ctx.arc(x,y,Math.max(0.4,w*0.07),0,7);ctx.fill();}}
      ctx.restore();leafShadow(ctx);}},
  slate(ctx,bx,by,W,H,c,r){let y=by+H*0.12;const n=5;for(let i=0;i<n;i++){const h=H*1.1/n*(0.8+r()*0.4),w=W*(0.98-i*0.13+(r()-0.5)*0.1),x=bx+(r()-0.5)*W*0.12;const p=[[x-w/2,y],[x-w/2+w*0.02,y-h*0.6],[x-w*0.42,y-h],[x+w*0.1,y-h*1.06],[x+w*0.45,y-h*0.94],[x+w/2,y-h*0.4],[x+w*0.47,y]];
      ctx.beginPath();p.forEach((q,k)=>k?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]));ctx.closePath();const g=ctx.createLinearGradient(0,y-h,0,y);g.addColorStop(0,c.vein);g.addColorStop(0.22,c.leaf2);g.addColorStop(0.5,c.leaf);g.addColorStop(1,c.stem);ctx.fillStyle=g;ctx.fill();noShadow(ctx);
      ctx.save();ctx.clip();for(let k=0;k<4;k++){const ly=y-h*(0.15+k*0.2);ctx.strokeStyle=k%2?rgba(c.vein,0.35):rgba(c.stem,0.6);ctx.lineWidth=0.7;ctx.beginPath();ctx.moveTo(x-w/2,ly);ctx.lineTo(x-w*0.1,ly+(r()-0.5)*h*0.12);ctx.lineTo(x+w/2,ly+(r()-0.5)*h*0.12);ctx.stroke();}ctx.restore();leafShadow(ctx);y-=h*0.94;}},
  pebbles(ctx,bx,by,W,H,c,r){const P=[];for(let i=0;i<17;i++){const row=i<9?0:i<14?1:2,n=[9,5,3][row],k=i-[0,9,14][row];P.push([bx+((k+0.5)/n-0.5)*W*[0.98,0.68,0.4][row]+(r()-0.5)*W*0.03,by+H*0.05-row*H*0.32,W*(0.065+r()*0.03),H*(0.2+r()*0.08)]);}
    for(const[x,y,w,h]of P){const k=r(),f=k<0.25?c.vein:mix(c.leaf,c.leaf2,r());const g=ctx.createRadialGradient(x-w*0.35,y-h*1.4,0.5,x,y-h*0.8,w*1.2);g.addColorStop(0,mix(f,'#ffffff',0.45));g.addColorStop(0.5,f);g.addColorStop(1,mix(f,'#1E1A16',0.45));ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(x,y-h*0.7,w,h,(r()-0.5)*0.4,0,7);ctx.fill();}}
});
const SWAY={stone:0,wood:0,cork:0,slate:0,pebbles:0,moss:0,feather:0.2,lithops:0,cactus:0,echeveria:0,rosette:0.15,star:0.2,brom:0.35,tilly:0.5,tears:0.3,flytrap:0.5};

function tintCol(col,vigor){const k=clamp((72-vigor)/72,0,0.75);if(k<=0)return col;const o={...col};o.leaf=mix(col.leaf,'#A08C48',k);o.leaf2=mix(col.leaf2,'#8E7A3E',k);return o;}

/* ============ Sprites ============ */
const HAZE=[0,0.14,0.30];           // how far mid and back items fade into the backdrop
const sprites=new WeakMap();
/* Paints an item with its light and depth shading. The base point sits at (ox,oy) in CSS pixels. */
function makeSprite(it,s,haze,dpr){
  const d=DEF[it.key],dm=itemDims(it),W=dm.w*s,H=dm.h*s,px=W*0.35+6,pt=H*0.3+6,pb=H*0.2+6;
  const cw=W+px*2,ch=H+pt+pb,k=Math.min(dpr,2200/Math.max(cw,ch));
  const cv=document.createElement('canvas');cv.width=Math.max(1,Math.ceil(cw*k));cv.height=Math.max(1,Math.ceil(ch*k));
  const g=cv.getContext('2d');g.scale(k,k);const bx=cw/2,by=pt+H;
  g.save();if(it.flip){g.translate(cw,0);g.scale(-1,1);}
  shadeK=k*clamp(W/60,0.35,1.3);leafShadow(g);
  FORMS[d.form](g,bx,by,W,H,d.kind==='plant'?tintCol(d.col,it.vigor):d.col,mulberry32(it.seed),d);g.restore();noShadow(g);
  g.globalCompositeOperation='source-atop';
  let gr=g.createLinearGradient(0,by-H,0,by+H*0.05);gr.addColorStop(0,'rgba(255,248,206,.20)');gr.addColorStop(0.4,'rgba(255,248,206,0)');gr.addColorStop(0.62,'rgba(8,24,18,0)');gr.addColorStop(1,'rgba(8,24,18,.40)');g.fillStyle=gr;g.fillRect(0,0,cw,ch);
  if(haze){g.fillStyle=haze;g.fillRect(0,0,cw,ch);}
  return{cv,cw,ch,bx,by,W,H};
}
function spriteFor(it,s,haze){
  const dpr=DPR(),id=[it.key,it.seed,it.scale,it.z,it.flip,Math.round((it.growth||0)*25),Math.round((it.vigor||0)/4),Math.round(s*20),dpr,haze].join();
  let e=sprites.get(it);if(!e||e.id!==id){e={id,sp:makeSprite(it,s,haze,dpr)};sprites.set(it,e);}return e.sp;
}
function paintItem(ctx,it,bx,by,s,o={}){
  const sp=spriteFor(it,s,o.haze||'');ctx.save();if(o.alpha)ctx.globalAlpha=o.alpha;
  ctx.translate(bx,by);if(o.sway)ctx.transform(1,0,o.sway,1,0,0);
  ctx.drawImage(sp.cv,-sp.bx,-sp.by,sp.cw,sp.ch);ctx.restore();
  return{x:bx-sp.W/2,y:by-sp.H,w:sp.W,h:sp.H*1.06};
}
function drawThumb(cv,key){
  const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;const dpr=DPR();cv.width=w*dpr;cv.height=h*dpr;const g=cv.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);
  const it={key,scale:1,growth:0.8,vigor:100,flip:false,z:0,seed:hashStr(key)},dm=itemDims(it),s=Math.min(w*0.70/dm.w,h*0.74/dm.h),y=h*0.9;
  const sh=g.createRadialGradient(0,0,0,0,0,1);sh.addColorStop(0,'rgba(10,25,18,.32)');sh.addColorStop(1,'rgba(10,25,18,0)');g.save();g.translate(w/2,y);g.scale(dm.w*s*0.55,h*0.05);g.fillStyle=sh;g.beginPath();g.arc(0,0,1,0,7);g.fill();g.restore();
  paintItem(g,it,w/2,y,s);
}
