'use strict';
/* Telemetry chart. */

/* ============ Chart ============ */
const ch=$('#chart'),chx=ch.getContext('2d');let CHW=0,CHH=0;
const ROWS=[{k:'T',label:'Air temp.',unit:'°C',span:4,band:'t',dec:1},{k:'RH',label:'Rel. humidity',unit:'%',span:20,band:'rh',dec:0},{k:'vwc',label:'Substrate VWC',unit:'%',span:10,dec:0},{k:'C',label:'CO₂',unit:'ppm',span:300,dec:0},{k:'ppfd',label:'PPFD',unit:'µmol·m⁻²·s⁻¹',span:60,dec:0}];
function sizeChart(w){const dpr=DPR();CHW=Math.max(260,w);CHH=ROWS.length*54+26;ch.width=CHW*dpr;ch.height=CHH*dpr;ch.style.height=CHH+'px';chx.setTransform(dpr,0,0,dpr,0,0);chartDirty=true;}
function drawChart(){
  const c=chx,h=env.hist;c.clearRect(0,0,CHW,CHH);const lw=CHW<480?92:132,rw=CHW-lw-8,rowH=54;
  if(h.length<2){c.fillStyle=tok.ink3;c.font=`400 12px ${tok.mono}`;c.fillText('Collecting telemetry…',lw,30);return;}
  const tEnd=h[h.length-1].t,tStart=tEnd-72*60;const xt=t=>lw+(t-tStart)/(72*60)*rw;
  // night bands
  c.fillStyle=rgba(tok.ink3,0.12);let st=null;for(let i=0;i<h.length;i++){const p=h[i];if(!p.on&&st===null)st=p.t;if((p.on||i===h.length-1)&&st!==null){c.fillRect(xt(st),0,xt(p.t)-xt(st),ROWS.length*rowH);st=null;}}
  const E=envelope();
  ROWS.forEach((R,ri)=>{const y0=ri*rowH+6,y1=y0+rowH-14;let mn=Infinity,mx=-Infinity;for(const p of h){mn=Math.min(mn,p[R.k]);mx=Math.max(mx,p[R.k]);}
    const bnd=R.band&&E[R.band]&&!E[R.band].conflict?E[R.band]:null;
    if(mx-mn<R.span){const m=(mx+mn)/2;mn=m-R.span/2;mx=m+R.span/2;}if(R.k==='ppfd'||R.k==='vwc')mn=Math.max(0,mn);if(R.k==='RH')mx=Math.min(mx,100);const pad=(mx-mn)*0.1;mn-=pad;mx+=pad;
    const yv=v=>y1-(v-mn)/(mx-mn)*(y1-y0);
    c.strokeStyle=tok.rule2;c.lineWidth=1;c.beginPath();c.moveTo(lw,y1+0.5);c.lineTo(lw+rw,y1+0.5);c.stroke();
    if(bnd){const a=yv(clamp(bnd.hi,mn,mx)),b=yv(clamp(bnd.lo,mn,mx));if(b>a){c.fillStyle=rgba(tok.ok,0.12);c.fillRect(lw,a,rw,b-a);}}
    c.beginPath();h.forEach((p,i)=>{const x=xt(p.t),y=yv(p[R.k]);i?c.lineTo(x,y):c.moveTo(x,y);});
    c.strokeStyle=tok.stain;c.lineWidth=1.5;c.lineJoin='round';c.stroke();
    c.lineTo(xt(h[h.length-1].t),y1);c.lineTo(xt(h[0].t),y1);c.closePath();c.fillStyle=rgba(tok.stain,0.08);c.fill();
    const lp=h[h.length-1];c.beginPath();c.arc(xt(lp.t),yv(lp[R.k]),3,0,7);c.fillStyle=tok.stain;c.fill();
    c.textAlign='left';c.textBaseline='alphabetic';c.fillStyle=tok.ink3;c.font=`500 9.5px ${tok.mono}`;c.fillText(R.label.toUpperCase(),0,y0+10);
    c.fillStyle=tok.ink;c.font=`500 15px ${tok.mono}`;c.fillText(lp[R.k].toFixed(R.dec),0,y0+29);const vw=c.measureText(lp[R.k].toFixed(R.dec)).width;
    c.fillStyle=tok.ink2;c.font=`400 10px ${tok.mono}`;c.fillText(CHW<480&&R.k==='ppfd'?'µmol':R.unit,vw+5,y0+29);
      });
  // x axis
  c.fillStyle=tok.ink3;c.font=`400 9.5px ${tok.mono}`;c.textAlign='center';c.textBaseline='top';
  const xs=CHW<480?1440:720;for(let t=Math.ceil(tStart/xs)*xs;t<=tEnd;t+=xs){if(t<h[0].t-1)continue;const x=xt(t);c.strokeStyle=tok.rule2;c.beginPath();c.moveTo(x+0.5,0);c.lineTo(x+0.5,ROWS.length*rowH-8);c.stroke();const k=hhmm(t);c.fillText(`D${k.d} ${k.s}`,x,ROWS.length*rowH-2);}
}
