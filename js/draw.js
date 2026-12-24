'use strict';
/* The tank: backdrop, substrate, items, light, water, glass and small effects.
   Everything that rarely changes is painted once to a still layer; each frame adds the moving parts. */

const cv=$('#tank'),ctx=cv.getContext('2d');let CW=0,CH=0,s=8,x0=0,yb=0,mR=0;
let tok={},dark=false,showGrid=false;
const calm=window.matchMedia('(prefers-reduced-motion: reduce)');
function readTokens(){const cs=getComputedStyle(document.documentElement);const g=n=>cs.getPropertyValue(n).trim();
  tok={ink:g('--ink'),ink2:g('--ink-2'),ink3:g('--ink-3'),rule:g('--rule'),rule2:g('--rule-2'),panel:g('--panel'),field:g('--field'),glass:g('--glass'),edge:g('--glass-edge'),fog:g('--fog'),stain:g('--stain'),display:g('--f-display'),ok:g('--ok'),warn:g('--warn'),crit:g('--crit'),water:g('--water'),mono:g('--f-mono')};
  dark=hexRgb(tok.panel).reduce((a,b)=>a+b,0)<300;still.id='';}
/* top, middle and base of the backdrop, its silhouettes, and the haze over distant items */
const SCENES={
  humid:{light:['#EEF3DF','#C3D6BC','#86A48A','#5E8468','190,212,184'],dark:['#33493A','#1F3228','#13211B','#3E5F4B','31,52,42']},
  dry:{light:['#FBF0DA','#EBD3AE','#CBA67C','#B98F66','236,214,180'],dark:['#4B3D2C','#33291F','#211B15','#5E4934','54,44,33']}
};
function palette(){const top=[...geo.st].reverse().find(s=>s.def.role==='sub'||s.def.role==='drain');return SCENES[top&&top.def.dry?'dry':'humid'][dark?'dark':'light'];}

/* ============ Layout and depth ============ */
function sizeCanvas(){
  const w=cv.parentElement.clientWidth,dpr=DPR();CW=w;CH=idealHeight(w);
  cv.width=Math.round(CW*dpr);cv.height=Math.round(CH*dpr);cv.style.height=CH+'px';ctx.setTransform(dpr,0,0,dpr,0,0);
  sizeChart($('#chart').parentElement.clientWidth-28);
}
/* as tall as the vessel needs at full width, within limits */
function idealHeight(w){const v=V(),side=46+(w>620?160:16);return Math.round(clamp((w-side)/v.W*v.H+98,320,clamp(w*0.8,400,700)));}
function layoutTank(){const v=V();mR=CW>620?160:16;const mL=46,mT=58,mB=40;s=Math.min((CW-mL-mR)/v.W,(CH-mT-mB)/v.H);x0=mL+((CW-mL-mR)-v.W*s)/2;yb=CH-mB;}
const X=c=>x0+c*s, Y=c=>yb-c*s;
/* The substrate surface recedes from the front pane (f=0) to the back (f=1). Drawing only: the model ignores it. */
const PLANE=[0.1,0.48,0.84];
const depthCm=()=>Math.min(V().D*0.14,V().H*0.13);
const inset=()=>V().shape==='cloche'?0:0.045;
function lift(x,f){const v=V(),d=depthCm()*f;if(v.shape!=='cloche')return d;const u=(x-v.W/2)/(v.W/2);return d*Math.sqrt(Math.max(0,1-u*u));}
const pushX=(x,f)=>x+(V().W/2-x)*2*inset()*f;
const pullX=(x,f)=>{const k=2*inset()*f;return(x-V().W/2*k)/(1-k);};
const itemPx=it=>{const f=PLANE[it.z]??0.48;return{x:X(pushX(it.x,f)),y:Y(baseY(it)+lift(it.x,f))};};

function vesselPath(c){const v=V();c.beginPath();if(v.shape==='cloche'){const d=domeH();c.moveTo(X(0),Y(0));c.lineTo(X(0),Y(v.H-d));c.ellipse(X(v.W/2),Y(v.H-d),v.W/2*s,d*s,0,Math.PI,2*Math.PI);c.lineTo(X(v.W),Y(0));c.closePath();}else{c.rect(X(0),Y(v.H),v.W*s,v.H*s);}}
const lineAlong=(c,fn,rev)=>{const v=V(),N=72;for(let i=0;i<=N;i++){const x=v.W*(rev?N-i:i)/N;const p=fn(x);i||rev?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]);}};
const lineAlongFrom=(c,fn)=>{const v=V();for(let i=0;i<=72;i++){const p=fn(v.W*i/72);c.lineTo(p[0],p[1]);}};
/* slightly uneven strata boundaries */
const wobble=(x,k)=>0.10*Math.sin(x*1.7+k*2.1)+0.07*Math.sin(x*4.3+k*5.7)+0.04*Math.sin(x*9.1+k);
const edgeTop=(st,i)=>x=>[X(x),Y(st.top(x)+(st.def.role==='barrier'||geo.st[i+1]&&geo.st[i+1].def.role==='barrier'?0:wobble(x,i)))];
const rnd=n=>mulberry32(n);

/* ============ Still layer ============ */
const still={cv:document.createElement('canvas'),id:''};
function stillLayer(){
  const v=V(),dpr=DPR();const id=[CW,CH,dpr,dark,showGrid,v.shape,v.W,v.D,v.H,build.grade,build.layers.map(l=>l.mat+l.th),Math.round(env.theta*16)].join();
  if(still.id===id)return still.cv;still.id=id;
  still.cv.width=cv.width;still.cv.height=cv.height;const c=still.cv.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);
  const pal=palette(),top=Y(v.H);
  // shadow on the bench
  c.save();c.translate(X(v.W/2),yb+7);c.scale(v.W*s*0.62,13);let g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,dark?'rgba(0,0,0,.65)':'rgba(20,34,26,.38)');g.addColorStop(0.7,dark?'rgba(0,0,0,.4)':'rgba(20,34,26,.18)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
  c.save();vesselPath(c);c.clip();
  // backdrop
  g=c.createLinearGradient(0,top,0,yb);g.addColorStop(0,pal[0]);g.addColorStop(0.45,pal[1]);g.addColorStop(1,pal[2]);c.fillStyle=g;c.fillRect(X(0)-1,top-1,v.W*s+2,v.H*s+2);
  silhouettes(c,pal);
  // back corners of a glass tank
  if(v.shape!=='cloche'){const bi=inset()*v.W;c.strokeStyle=dark?'rgba(200,225,210,.10)':'rgba(255,255,255,.55)';c.lineWidth=1.2;c.beginPath();c.moveTo(X(bi),top);c.lineTo(X(bi),Y(0));c.moveTo(X(v.W-bi),top);c.lineTo(X(v.W-bi),Y(0));c.stroke();
    c.fillStyle=dark?'rgba(0,0,0,.14)':'rgba(40,70,50,.07)';c.fillRect(X(0),top,bi*s,v.H*s);c.fillRect(X(v.W-bi),top,bi*s,v.H*s);}
  if(showGrid){const ln=(k,a)=>{c.strokeStyle=dark?`rgba(220,240,228,${a})`:`rgba(30,60,44,${a})`;c.lineWidth=1;c.beginPath();for(let i=0;i<=v.W;i+=k){const x=Math.round(X(i))+0.5;c.moveTo(x,top);c.lineTo(x,yb);}for(let i=0;i<=v.H;i+=k){const y=Math.round(Y(i))+0.5;c.moveTo(X(0),y);c.lineTo(X(v.W),y);}c.stroke();};ln(1,0.07);ln(5,0.16);}
  surfacePlane(c,pal);
  geo.st.forEach((st,i)=>cutFace(c,st,i));
  // the cut face darkens towards the floor and the sides
  const face=()=>{c.beginPath();lineAlong(c,geo.st.length?edgeTop(geo.st[geo.st.length-1],geo.st.length-1):x=>[X(x),yb]);c.lineTo(X(v.W),yb);c.lineTo(X(0),yb);c.closePath();};
  if(geo.st.length){const ty=Y(Math.max(surface(0),surface(v.W)));g=c.createLinearGradient(0,ty,0,yb);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(6,8,10,.34)');face();c.fillStyle=g;c.fill();
    g=c.createLinearGradient(X(0),0,X(v.W),0);g.addColorStop(0,'rgba(0,0,0,.28)');g.addColorStop(0.07,'rgba(0,0,0,0)');g.addColorStop(0.93,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.28)');c.fillStyle=g;c.fill();
    fringe(c);}
  c.restore();return still.cv;
}
/* soft plant shapes behind the tank, painted tiny and scaled up so they blur in every browser */
function silhouettes(c,pal){
  const v=V(),k=9,w=Math.max(8,Math.round(v.W*s/k)),h=Math.max(8,Math.round(v.H*s/k)),t=document.createElement('canvas');t.width=w;t.height=h;const g=t.getContext('2d'),r=rnd(4711);g.strokeStyle=pal[3];g.fillStyle=pal[3];g.lineCap='round';
  const base=h*(1-(surface(v.W/2)+depthCm())/v.H);const dry=palette()[3]===SCENES.dry.light[3]||palette()[3]===SCENES.dry.dark[3];
  if(dry){for(let i=0;i<4;i++){const x=w*(i/3)+(r()-0.5)*w*0.1,R=w*(0.18+r()*0.14);g.globalAlpha=0.5;g.beginPath();g.ellipse(x,base+h*0.04,R,h*(0.1+r()*0.16),0,Math.PI,0);g.fill();}}
  else for(let i=0;i<11;i++){const x=w*i/10+(r()-0.5)*w*0.08,H=h*(0.16+r()*0.38)*(1-0.5*Math.sin(Math.PI*i/10));g.globalAlpha=0.55;for(let f=0;f<7;f++){const a=-Math.PI/2+(f/6-0.5)*2.2;g.lineWidth=1+r()*1.8;g.beginPath();g.moveTo(x,base+2);g.quadraticCurveTo(x+Math.cos(a)*H*0.4,base+Math.sin(a)*H,x+Math.cos(a)*H,base+Math.sin(a)*H*0.75);g.stroke();}}
  c.save();c.globalAlpha=dark?0.7:0.55;c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
  // two steps give a smoother blur than one
  const m=document.createElement('canvas');m.width=w*3;m.height=h*3;const mg=m.getContext('2d');mg.imageSmoothingQuality='high';mg.globalAlpha=0.34;for(const[dx,dy]of[[0,0],[-2.5,0],[2.5,0],[0,-2.5],[0,2.5]])mg.drawImage(t,dx,dy,w*3,h*3);
  c.drawImage(m,X(0),Y(v.H),v.W*s,v.H*s);c.restore();
}
function surfacePlane(c,pal){
  if(!geo.st.length)return;const n=geo.st.length-1,st=geo.st[n],v=V();
  const back=x=>[X(pushX(x,1)),Y(st.top(x)+lift(x,1))];
  const path=()=>{c.beginPath();lineAlong(c,back);if(v.shape!=='cloche'){c.lineTo(X(v.W),Y(st.top(v.W)));}lineAlong(c,edgeTop(st,n),true);c.closePath();};
  if(st.def.role==='barrier'){path();c.fillStyle=st.def.color;c.fill();return;}
  path();c.fillStyle=mix(st.def.color,'#ffffff',0.10);c.fill();c.save();c.clip();
  c.save();c.scale(1,0.5);c.fillStyle=patternFor(c,st.L.mat);c.globalAlpha=0.9;c.fillRect(X(0)-2,Y(v.H)*2,v.W*s+4,v.H*s*2);c.restore();
  const y1=Y(Math.max(st.top(0),st.top(v.W))+depthCm()),y0=Y(Math.min(st.top(0),st.top(v.W)));
  const g=c.createLinearGradient(0,y1,0,y0);g.addColorStop(0,`rgba(${pal[4]},.62)`);g.addColorStop(0.7,`rgba(${pal[4]},.10)`);g.addColorStop(1,`rgba(255,248,215,${dark?.05:.16})`);c.fillStyle=g;c.fillRect(X(0),y1-4,v.W*s,y0-y1+8);
  c.fillStyle=`rgba(14,20,24,${0.20*clamp(env.theta,0,1.2)})`;c.fillRect(X(0),y1-4,v.W*s,y0-y1+8);c.restore();
}
function cutFace(c,st,i){
  const v=V(),upper=edgeTop(st,i),lower=i?edgeTop(geo.st[i-1],i-1):x=>[X(x),yb];
  if(st.def.role==='barrier'){c.save();c.strokeStyle='rgba(20,28,26,.8)';c.lineWidth=Math.max(3,st.th*s*1.4);c.beginPath();lineAlong(c,x=>[X(x),Y((st.top(x)+st.bot(x))/2)]);c.stroke();c.strokeStyle='#9DB0A8';c.lineWidth=Math.max(1.2,st.th*s*0.5);c.setLineDash([3,3]);c.stroke();c.restore();return;}
  const poly=()=>{c.beginPath();lineAlong(c,upper);lineAlong(c,lower,true);c.closePath();};
  poly();c.fillStyle=st.def.color;c.fill();c.fillStyle=patternFor(c,st.L.mat);c.fill();
  if(st.def.role!=='drain'){c.fillStyle=`rgba(12,16,24,${0.27*clamp(env.theta,0,1.2)})`;c.fill();}
  c.save();c.clip();c.strokeStyle='rgba(0,0,0,.30)';c.lineWidth=5;c.beginPath();lineAlong(c,upper);c.stroke();c.restore();
  c.strokeStyle='rgba(255,240,205,.22)';c.lineWidth=1;c.beginPath();lineAlong(c,x=>{const p=upper(x);return[p[0],p[1]-0.5];});c.stroke();
}
/* loose material along the front edge */
function fringe(c){
  const n=geo.st.length-1,st=geo.st[n],v=V(),r=rnd(99),at=edgeTop(st,n),col=st.def.color,mat=st.L.mat,k=s/9;
  if(st.def.role==='barrier'||mat==='sand')return;const N=Math.round(v.W*(mat==='sheetmoss'?7:mat==='litter'?1.6:2.6));
  for(let i=0;i<N;i++){const x=r()*v.W,f=r()*0.8,p=at(x),y=p[1]-lift(x,f)*s,q=X(pushX(x,f));
    if(mat==='sheetmoss'){c.strokeStyle=rgba(mix(col,r()<0.5?'#CFE79A':'#1D3514',0.3+r()*0.3),0.9);c.lineWidth=1.1*k;c.beginPath();c.moveTo(q,y+1);c.lineTo(q+(r()-0.5)*3*k,y-(2+r()*4)*k);c.stroke();}
    else if(mat==='litter'){c.save();c.translate(q,y);c.rotate((r()-0.5)*0.9);c.scale(1,0.5);c.fillStyle=['#7A4B26','#A8743C','#5F3A1D','#BF8D4B'][i%4];leafPath(c,(7+r()*9)*k,(2.5+r()*2.5)*k);c.shadowColor='rgba(0,0,0,.4)';c.shadowBlur=3;c.shadowOffsetY=1.5;c.fill();c.restore();}
    else{const R=(st.def.pat==='circles'||st.def.pat==='scoria'?2.6+r()*2.6:0.7+r()*1.5)*k;c.beginPath();c.ellipse(q,y-R*0.3,R,R*0.75,0,0,7);c.fillStyle=mix(col,r()<0.5?'#ffffff':'#000000',0.1+r()*0.22);c.fill();}}
}

/* ============ Frame ============ */
let glow=1,clockS=0;
const fx={mist:-9,pour:-9,pourX:0.5};
function draw(now=performance.now()){
  if(!CW)return;if(idealHeight(CW)!==CH)sizeCanvas();const v=V(),c=ctx,t=now/1000,dt=clamp(t-clockS,0,0.1);clockS=t;layoutTank();c.clearRect(0,0,CW,CH);c.fillStyle=tok.panel;c.fillRect(0,0,CW,CH);
  glow+=((env.on?1:0)-glow)*(calm.matches?1:1-Math.exp(-dt*3.5));
  const hr=(env.t/60)%24,day=hr>6&&hr<20?Math.sin(Math.PI*(hr-6)/14):0,lit=Math.max(glow,day*0.45);
  annotate(c);
  c.drawImage(stillLayer(),0,0,CW,CH);
  c.save();vesselPath(c);c.clip();
  reservoir(c,t);
  roots(c);
  if(glow>0.02)beams(c,t);
  // items, back to front
  const haze=palette()[4],still_=calm.matches,air=(build.care.fan?2.2:1)*(build.care.lid==='open'?1.3:1);
  const paint=(it,o)=>{const d=DEF[it.key],f=PLANE[it.z]??0.48,p=itemPx(it),dm=itemDims(it),w=dm.w*s,off=Math.max(0,(baseY(it)-surface(it.x))*s);
    const a=0.42*Math.max(0,1-off/60);if(a>0){c.save();c.translate(p.x+w*0.04,p.y+off+1);c.scale(Math.max(2,w*0.54),Math.max(1.5,w*0.075));const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,`rgba(6,14,10,${a})`);g.addColorStop(1,'rgba(6,14,10,0)');c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();}
    const amp=still_||d.kind!=='plant'?0:(SWAY[d.form]??1)*0.011*air;const sway=amp*(Math.sin(t*0.9+it.seed%97)+0.5*Math.sin(t*2.1+it.seed%31));
    const buried=d.kind==='hard'&&it.dy<0;if(buried){c.save();c.beginPath();c.moveTo(X(0)-40,Y(v.H)-40);lineAlongFrom(c,x=>[X(pushX(x,f)),Y(surface(x)+lift(x,f)+wobble(x,9)*0.8)]);c.lineTo(X(v.W)+40,Y(v.H)-40);c.closePath();c.clip();}
    const bb=paintItem(c,it,p.x,p.y,s,{sway,haze:HAZE[it.z]?`rgba(${haze},${HAZE[it.z]})`:'',...o});if(buried)c.restore();return bb;};
  for(const it of[...build.items].sort((a,b)=>b.z-a.z||a.x-b.x))it._bb=paint(it);
  if(placing&&hover.in){const d=DEF[placing],x=clamp(pullX(hover.x,PLANE[1]),1,v.W-1),g={key:placing,x,dy:0,z:1,scale:1,flip:false,growth:0.35,vigor:90,seed:hashStr(placing)};g.dy=placementDy(d,g,hover.y-lift(x,PLANE[1]));
    if(!ghost||ghost.key!==placing)ghost=g;else Object.assign(ghost,g);paint(ghost,{alpha:0.6});}
  if(build.care.crew)crew(c,t);
  // light falls off from the lamp; night cools the scene
  let g=c.createLinearGradient(0,Y(v.H),0,yb);g.addColorStop(0,`rgba(255,236,170,${0.20*glow*clamp(env.ppfd/120,0.4,1)})`);g.addColorStop(0.55,'rgba(255,236,170,0)');c.fillStyle=g;c.fillRect(X(0),Y(v.H),v.W*s,v.H*s);
  if(lit<0.99){c.save();c.globalCompositeOperation='multiply';const k=1-lit;c.fillStyle=`rgb(${Math.round(255-140*k)},${Math.round(255-116*k)},${Math.round(255-68*k)})`;c.fillRect(X(0)-2,Y(v.H)-2,v.W*s+4,v.H*s+4);c.restore();}
  effects(c,t);
  condensation(c,t);
  c.restore();
  glass(c);lamp(c);
  if(mR>60)drawStrataLabels(waterLevel());
  selection(c);
}
let ghost=null;
function annotate(c){
  const v=V();c.font=`500 11px ${tok.mono}`;c.fillStyle=tok.ink2;c.textBaseline='alphabetic';c.textAlign='left';
  c.fillText(`${v.shape==='cloche'?'Ø '+v.W+' × '+v.H:v.W+' × '+v.D+' × '+v.H} cm · ${f1(geo.gross)} L gross · lid ${LIDS[build.care.lid].label}`,14,18);
  c.strokeStyle=rgba(tok.ink3,0.75);c.fillStyle=tok.ink3;c.lineWidth=1;c.font=`400 10px ${tok.mono}`;
  const lab=s>=9?5:s>=4?10:20,step=lab/5>=1?lab/5:1;
  for(let k=0;k<=v.H;k+=step){const y=Math.round(Y(k))+0.5,maj=k%lab===0;c.beginPath();c.moveTo(X(0)-10-(maj?6:0),y);c.lineTo(X(0)-10,y);c.stroke();if(maj){c.textAlign='right';c.textBaseline='middle';c.fillText(k,X(0)-19,y);}}
  for(let k=0;k<=v.W;k+=step){const x=Math.round(X(k))+0.5,maj=k%lab===0;c.beginPath();c.moveTo(x,yb+14);c.lineTo(x,yb+14+(maj?6:3));c.stroke();if(maj){c.textAlign='center';c.textBaseline='top';c.fillText(k,x,yb+23);}}
  c.textAlign='right';c.textBaseline='bottom';c.fillText('cm',X(0)-19,Y(v.H)-8);
}
function reservoir(c,t){
  const wl=waterLevel(),v=V();if(wl<=0.02)return;const y=Y(wl);let g=c.createLinearGradient(0,y,0,yb);g.addColorStop(0,rgba(tok.water,0.30));g.addColorStop(1,rgba(tok.water,0.55));
  const wave=x=>[X(x),y+(calm.matches?0:Math.sin(x*0.9+t*1.4)*0.6)];c.beginPath();lineAlong(c,wave);c.lineTo(X(v.W),yb);c.lineTo(X(0),yb);c.closePath();c.fillStyle=g;c.fill();
  c.strokeStyle='rgba(225,244,255,.75)';c.lineWidth=1.3;c.beginPath();lineAlong(c,wave);c.stroke();
}
/* roots against the front pane, as deep as the plant is established */
function roots(c){
  c.lineCap='round';for(const it of build.items){const d=DEF[it.key];if(d.kind!=='plant'||!d.root||it.z>1)continue;
    const max=Math.min(d.root*it.scale*(0.35+0.65*it.growth),rootDepthAt(it.x)*0.92);if(max<0.6)continue;const r=rnd(it.seed^0x5bd1),x=X(pushX(it.x,0.1)),y=Y(surface(it.x))+2;
    const n=5+Math.round(it.growth*5);for(let i=0;i<n;i++){const u=(i+0.5)/n-0.5,L=max*s*(0.55+r()*0.45),ex=x+u*L*1.5,ey=y+L,k=(r()-0.5)*L*0.5;c.strokeStyle=`rgba(238,224,196,${it.z?0.26:0.55})`;c.lineWidth=Math.max(0.6,s*0.085*(1-Math.abs(u)));c.beginPath();c.moveTo(x+u*4,y);c.bezierCurveTo(x+u*L*0.3+k,y+L*0.35,ex-k,y+L*0.6,ex,ey);c.stroke();
      c.lineWidth*=0.6;c.beginPath();for(const q of[0.4,0.65]){const bx=x+(ex-x)*q,by=y+L*q,sd=r()<0.5?-1:1;c.moveTo(bx,by);c.quadraticCurveTo(bx+sd*L*0.1,by+L*0.04,bx+sd*L*0.16,by+L*0.14);}c.stroke();}}
}
function beams(c,t){
  const v=V(),top=Y(v.H),h=(v.H-surface(v.W/2))*s,a=glow*clamp(env.ppfd/160,0.25,1)*(dark?0.16:0.5);c.save();c.globalCompositeOperation=dark?'screen':'soft-light';
  for(let i=0;i<5;i++){const u=(i+0.5)/5,x=X(v.W*(0.12+0.76*u)),sw=v.W*s*(0.045+0.02*Math.sin(i*2.4)),dx=(u-0.5)*v.W*s*0.28,k=calm.matches?1:0.8+0.2*Math.sin(t*0.35+i*1.9);
    const g=c.createLinearGradient(0,top,0,top+h);g.addColorStop(0,`rgba(255,246,205,${a*0.42*k})`);g.addColorStop(1,'rgba(255,246,205,0)');c.fillStyle=g;
    for(let n=1;n<=6;n++){const w=sw*n*0.32;c.beginPath();c.moveTo(x-w,top);c.lineTo(x+w,top);c.lineTo(x+dx+w*2.3,top+h);c.lineTo(x+dx-w*2.3,top+h);c.closePath();c.fill();}}
  c.restore();
}
/* springtails and isopods on the surface */
function crew(c,t){
  const v=V(),T=calm.matches?0:t;for(let i=0;i<5;i++){const r=rnd(500+i),f=0.05+r()*0.5,a=r()*6.28,sp=0.05+r()*0.05,x=v.W*(0.5+0.42*Math.sin(a+T*sp)),dir=Math.cos(a+T*sp)>0?1:-1,L=Math.max(2.4,0.42*s);const y=Y(surface(x)+lift(x,f))-L*0.28;
    c.save();c.translate(X(pushX(x,f)),y);c.scale(dir,1);c.fillStyle='#8D8579';c.beginPath();c.ellipse(0,0,L,L*0.5,0,Math.PI,0);c.closePath();c.fill();c.strokeStyle='rgba(40,34,28,.65)';c.lineWidth=0.6;c.beginPath();for(let k=-2;k<=2;k++){c.moveTo(k*L*0.33,0);c.lineTo(k*L*0.33,-L*0.42);}c.moveTo(L,0);c.lineTo(L*1.35,-L*0.25);c.stroke();c.restore();}
  c.fillStyle='rgba(255,255,250,.85)';for(let i=0;i<16;i++){const r=rnd(900+i),f=r()*0.7,ph=r()*9,step=Math.floor(T*0.5+ph),q=rnd(i*131+step),q0=rnd(i*131+step-1),k=clamp(((T*0.5+ph)%1)*6,0,1),x=v.W*clamp(r()+((q0()-0.5)*(1-k)+(q()-0.5)*k)*0.06,0.03,0.97),hop=Math.sin(Math.PI*k)*0.5;c.fillRect(X(pushX(x,f)),Y(surface(x)+lift(x,f)+hop)-1.2,Math.max(1.3,s*0.12),1.2);}
}
function effects(c,t){
  if(calm.matches)return;const v=V();const m=t-fx.mist;
  if(m>=0&&m<2.2){const r=rnd(31),a=Math.sin(Math.PI*Math.min(1,m/2.2));for(let i=0;i<26;i++){const x=X(v.W*r()),y=Y(v.H*(1-r()*0.6))+m*18*r(),R=(14+r()*34)*(0.6+m*0.4),g=c.createRadialGradient(x,y,0,x,y,R);g.addColorStop(0,`rgba(255,255,255,${0.20*a})`);g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(x-R,y-R,R*2,R*2);}
    c.fillStyle=`rgba(255,255,255,${0.7*a})`;for(let i=0;i<90;i++){const x=X(v.W*r()),y=Y(v.H*(1-r()*0.4))+m*m*60*(0.4+r());c.fillRect(x,y,1.2,1.8);}}
  const p=t-fx.pour;if(p>=0&&p<1.3){const x=v.W*fx.pourX,y1=Y(surface(x)+lift(x,0.3)),y0=Y(v.H),h=y1-y0,a=clamp(p*5,0,1),e=clamp((p-0.8)*2.5,0,1);c.strokeStyle='rgba(205,232,246,.85)';c.lineWidth=Math.max(2,s*0.3);c.lineCap='round';c.beginPath();c.moveTo(X(x),y0+h*e);c.lineTo(X(x)+Math.sin(t*30)*0.8,y0+h*a);c.stroke();
    if(a>=1){const r=rnd(Math.floor(t*30));c.fillStyle='rgba(215,238,250,.9)';for(let i=0;i<9;i++){c.beginPath();c.arc(X(x)+(r()-0.5)*26,y1-r()*14,1+r()*1.2,0,7);c.fill();}}}
}
function condensation(c,t){
  const v=V(),f=env.fog;if(f<=0.03)return;const col=n=>rgba(tok.fog,n);
  let g=c.createLinearGradient(0,Y(v.H),0,yb);g.addColorStop(0,col(0.34*f));g.addColorStop(0.6,col(0.10*f));g.addColorStop(1,col(0.02));c.fillStyle=g;c.fillRect(X(0),Y(v.H),v.W*s,v.H*s);
  g=c.createLinearGradient(X(0),0,X(v.W),0);g.addColorStop(0,col(0.34*f));g.addColorStop(0.14,col(0));g.addColorStop(0.86,col(0));g.addColorStop(1,col(0.34*f));c.fillStyle=g;c.fillRect(X(0),Y(v.H),v.W*s,v.H*s);
  const r=rnd(77),n=Math.round(170*clamp(f*1.3,0,1));for(let i=0;i<n;i++){const e=r(),side=r()<0.45,x=side?(r()<0.5?e*e*0.14:1-e*e*0.14):e,y=1-Math.pow(r(),1.6)*0.8,R=0.7+r()*r()*2.6,run=i%23===0&&f>0.35&&!calm.matches?((t*0.035+r())%1):0;
    const px=X(v.W*x),py=Y(v.H*y)+run*v.H*s*0.45;if(run){c.strokeStyle=col(0.18*f);c.lineWidth=R;c.beginPath();c.moveTo(px,Y(v.H*y));c.lineTo(px,py);c.stroke();}
    c.fillStyle='rgba(12,34,26,.20)';c.beginPath();c.arc(px,py+0.5,R,0,7);c.fill();c.fillStyle=col(0.55);c.beginPath();c.arc(px,py,R*0.86,0,7);c.fill();c.fillStyle='rgba(255,255,255,.95)';c.beginPath();c.arc(px-R*0.3,py-R*0.35,R*0.28,0,7);c.fill();}
}
function glass(c){
  const v=V(),top=Y(v.H),L=X(0),R=X(v.W),w=R-L,lid=build.care.lid;
  // reflections
  c.save();vesselPath(c);c.clip();const k=dark?0.05:0.13;let g=c.createLinearGradient(L,top,L+w*0.5,top+w*0.35);g.addColorStop(0,`rgba(255,255,255,${k*1.5})`);g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;
  c.beginPath();c.moveTo(L+w*0.05,top);c.lineTo(L+w*0.25,top);c.lineTo(L+w*0.07,yb);c.lineTo(L-w*0.13,yb);c.closePath();c.fill();c.beginPath();c.moveTo(L+w*0.29,top);c.lineTo(L+w*0.33,top);c.lineTo(L+w*0.15,yb);c.lineTo(L+w*0.11,yb);c.closePath();c.fill();
  c.restore();
  // panes
  vesselPath(c);c.strokeStyle=rgba(tok.edge,0.95);c.lineWidth=4.5;c.stroke();c.strokeStyle=dark?'rgba(190,225,208,.35)':'rgba(255,255,255,.75)';c.lineWidth=1.3;c.stroke();
  if(v.shape==='cloche'){g=c.createLinearGradient(0,yb,0,yb+11);g.addColorStop(0,'#A9804F');g.addColorStop(0.35,'#8A633A');g.addColorStop(1,'#59391F');c.fillStyle=g;c.beginPath();c.roundRect(L-14,yb,w+28,11,3);c.fill();
    if(lid!=='closed'){c.font=`400 10px ${tok.mono}`;c.textAlign='left';c.textBaseline='middle';c.fillStyle=tok.ink3;c.fillText(lid==='open'?'cloche lifted':'cloche on spacer',X(v.W*0.78),top+8);}
    g=c.createRadialGradient(X(v.W/2)-2,top-9,1,X(v.W/2),top-7,7);g.addColorStop(0,'#FFFFFF');g.addColorStop(1,tok.edge);c.fillStyle=g;c.beginPath();c.arc(X(v.W/2),top-6,6,0,7);c.fill();
  }else{c.fillStyle=mix(tok.edge,'#0C1512',dark?0.35:0.45);c.beginPath();c.roundRect(L-4,yb-1,w+8,8,2);c.fill();
    if(lid!=='open'){c.save();c.translate(L-5,top-3);if(lid==='vented')c.rotate(-Math.atan2(v.W*0.045,v.W));g=c.createLinearGradient(0,-4,0,2);g.addColorStop(0,dark?'#A9C4B7':'#F6FBF8');g.addColorStop(1,tok.edge);c.fillStyle=g;c.beginPath();c.roundRect(0,-4,w+10,5,2);c.fill();c.fillStyle=mix(tok.edge,'#0C1512',0.4);c.beginPath();c.roundRect(w/2-9,-8,28,4,2);c.fill();c.restore();}}
}
function lamp(c){
  if(build.care.lightW<=0)return;const v=V(),y=Y(v.H)-32,a=X(v.W*0.1),w=v.W*0.8*s,m=X(v.W/2);
  if(glow>0.02){const g=c.createLinearGradient(0,y+8,0,Y(v.H));g.addColorStop(0,`rgba(255,226,140,${0.75*glow})`);g.addColorStop(1,`rgba(255,232,160,${0.12*glow})`);c.fillStyle=g;c.beginPath();c.moveTo(a+4,y+8);c.lineTo(a+w-4,y+8);c.lineTo(X(v.W*(v.shape==='cloche'?0.86:0.99)),Y(v.H));c.lineTo(X(v.W*(v.shape==='cloche'?0.14:0.01)),Y(v.H));c.closePath();if(v.shape!=='cloche')c.fill();else{c.globalAlpha=0.5;c.fill();c.globalAlpha=1;}}
  const g=c.createLinearGradient(0,y,0,y+8);g.addColorStop(0,dark?'#5B6A62':'#4C5A53');g.addColorStop(1,dark?'#2C3731':'#26312B');c.fillStyle=g;c.beginPath();c.roundRect(a,y,w,8,3);c.fill();
  c.fillStyle=mix('#5E655F','#FFE9A6',glow);c.fillRect(a+6,y+7,w-12,2);
}
function selection(c){
  const it=build.items.find(i=>i.id===selected);if(!it||!it._bb)return;const b=it._bb,q=9;c.save();c.lineWidth=2;c.lineCap='round';
  const L=b.x-6,T=b.y-6,R=b.x+b.w+6,B=b.y+b.h+6;for(const[col,w]of[['rgba(255,255,255,.85)',4],[tok.stain,2]]){c.strokeStyle=col;c.lineWidth=w;c.beginPath();for(const[x,y,dx,dy]of[[L,T,1,1],[R,T,-1,1],[L,B,1,-1],[R,B,-1,-1]]){c.moveTo(x+dx*q,y);c.lineTo(x,y);c.lineTo(x,y+dy*q);}c.stroke();}
  c.font=`italic 15px ${tok.display}`;const label=DEF[it.key].bin,tw=c.measureText(label).width,lx=clamp((L+R)/2-tw/2-9,2,CW-tw-20),ly=Math.max(24,T-27);
  c.fillStyle=tok.stain;c.beginPath();c.roundRect(lx,ly,tw+18,21,10.5);c.fill();c.fillStyle=tok.panel;c.textAlign='left';c.textBaseline='middle';c.fillText(label,lx+9,ly+11);c.restore();
}
function waterLevel(){if(!geo.st.length)return 0;let lvl=0;if(geo.res>0&&env.Wres>0)lvl=geo.drainH*clamp(env.Wres/geo.res,0,1);
  if(env.waterlogged&&geo.sat>geo.fc){const sd=geo.totalH-geo.drainH;lvl=geo.drainH+sd*clamp((env.Wsub-geo.fc)/(geo.sat-geo.fc),0,1);}return lvl;}
function drawStrataLabels(wl){
  const v=V(),c=ctx,x1=X(v.W),lx=x1+22;const items=[];
  for(const st of geo.st){const my=Y((st.top(v.W)+st.bot(v.W))/2);items.push({y:my,ay:my,t:`${st.def.short} · ${st.th.toFixed(1)} cm`,col:tok.ink2});}
  if(wl>0.05)items.push({y:Y(wl),ay:Y(wl),t:`Water table · ${f0(wl*10)} mm`,col:tok.water});
  items.sort((a,b)=>b.ay-a.ay);for(let i=1;i<items.length;i++){if(items[i-1].y-items[i].y<14)items[i].y=items[i-1].y-14;}
  c.font=`400 10.5px ${tok.mono}`;c.textAlign='left';c.textBaseline='middle';c.lineWidth=1;
  for(const it of items){c.strokeStyle=rgba(tok.ink3,0.7);c.beginPath();c.moveTo(x1+3,it.ay);c.lineTo(x1+12,it.ay);c.lineTo(lx-4,it.y);c.stroke();c.fillStyle=it.col;c.fillText(it.t,lx,it.y);}
}
