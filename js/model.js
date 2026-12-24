'use strict';
/* Geometry, climate simulation and plant scoring. No DOM access, so tests/ can run it in Node. */

/* ============ Helpers ============ */
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const satP=T=>610.78*Math.exp(17.27*T/(T+237.3));           // Pa (Tetens)
const satD=T=>2.1667*satP(T)/(T+273.15);                      // g·m⁻³
const dewPoint=e=>{const l=Math.log(Math.max(1,e)/610.78);return 237.3*l/(17.27-l);};
const band=(v,r,soft)=>v<r[0]?clamp(1-(r[0]-v)/soft,0,1):v>r[1]?clamp(1-(v-r[1])/soft,0,1):1;

/* ============ State ============ */
let uid=1, build=null, geo={}, env=null, chartDirty=true;
const V=()=>build.vessel;
function mkItem(o){return{id:uid++,key:o.key,x:o.x,dy:o.dy||0,z:o.z??1,scale:o.scale??1,flip:!!o.flip,seed:o.seed??((Math.random()*2**31)|0),vigor:o.vigor??86,growth:o.growth??0.35};}
function buildFrom(T){
  return{name:T.name,start:T.start,vessel:{...T.vessel},grade:T.grade,
    layers:T.layers.map(l=>({id:uid++,mat:l.mat,th:l.th??MAT[l.mat].fixed??2})),
    care:{...T.care},items:T.items.map(mkItem)};
}

/* ============ Geometry ============ */
function domeH(){const v=V();return v.shape==='cloche'?Math.min(v.H*0.4,v.W*0.45):0;}
function footprint(){const v=V();return v.shape==='cloche'?Math.PI*(v.W/2)**2:v.W*v.D;}
function grossL(){const v=V(),A=footprint();if(v.shape==='cloche'){const d=domeH();return(A*(v.H-d)+(2/3)*A*d)/1000;}return A*v.H/1000;}
function glassM2(){const v=V();if(v.shape==='cloche'){const r=v.W/2,d=domeH();return(2*Math.PI*r*(v.H-d)+Math.PI*(r*r+d*d))/1e4;}
  let a=2*(v.W*v.D+v.W*v.H+v.D*v.H);if(build.care.lid==='open')a-=v.W*v.D;return a/1e4;}
function innerH(x){const v=V();if(v.shape!=='cloche')return v.H;const d=domeH(),r=v.W/2,u=(x-r)/r;return v.H-d+d*Math.sqrt(Math.max(0,1-u*u));}
function strata(){
  const W=V().W;let base=()=>0;let graded=false;const out=[];
  for(const L of build.layers){const def=MAT[L.mat];const th=def.fixed??L.th;
    const g=(!graded&&def.role==='sub')?build.grade:0;if(g||(!graded&&def.role==='sub'))graded=true;
    const b=base;const top=x=>b(x)+Math.max(def.fixed?def.fixed:0.3,th+g*(0.5-x/W));
    out.push({L,def,th,bot:b,top});base=top;}
  return out;
}
const surface=x=>geo.st&&geo.st.length?geo.st[geo.st.length-1].top(x):0;
function rootDepthAt(x){let d=0;for(const s of geo.st){if(s.def.role!=='drain'&&s.def.role!=='barrier')d+=s.top(x)-s.bot(x);}return d;}
function itemDims(it){const d=DEF[it.key];const gf=d.kind==='plant'?(0.72+0.38*it.growth):1;const zf=[1,0.92,0.84][it.z]??1;const k=it.scale*gf*zf;return{w:d.w*k,h:d.h*k};}
function baseY(it){const d=DEF[it.key];return(d.kind==='plant'&&!d.epi)?surface(it.x):surface(it.x)+it.dy;}
function recompute(){
  const Acm=footprint();const st=strata();let subL=0,fc=0,sat=0,res=0,drainH=0,hasDrain=false,barrier=false,litter=false,mass=0,drainAbove=false,seenSub=false;
  st.forEach((s,i)=>{const L=Acm*s.th/1000;s.vol=L;s.mass=L*s.def.rho;mass+=s.mass;const r=s.def.role;
    if(r==='drain'){res+=L*s.def.por;drainH+=s.th;hasDrain=true;if(seenSub)drainAbove=true;}
    else if(r==='barrier'){if(i>0&&st[i-1].def.role==='drain')barrier=true;}
    else{subL+=L;fc+=L*s.def.fc;sat+=L*s.def.por;seenSub=true;if(s.L.mat==='litter')litter=true;}});
  let hardL=0,hardKg=0;
  for(const it of build.items){const d=DEF[it.key];if(d.kind!=='hard')continue;const w=d.w*it.scale,h=d.h*it.scale;const vol=w*h*w*0.55*d.fill/1000;hardL+=vol;hardKg+=vol*d.rho;}
  const layersL=st.reduce((a,s)=>a+s.vol,0);const gross=grossL();
  const airL=Math.max(0.5,gross-layersL-hardL);
  geo={st,Acm,A:Acm/1e4,subL,fc,sat,res,drainH,hasDrain,barrier,litter,mass,hardL,hardKg,layersL,gross,airL,Vair:airL/1000,glass:glassM2(),drainAbove,
       totalH:st.reduce((a,s)=>a+s.th,0)};
  updateLA();
}
function updateLA(){let LA=0,vig=0,n=0,epi=0;for(const it of build.items){const d=DEF[it.key];if(d.kind!=='plant')continue;
  const a=d.la*it.scale*it.scale*(0.5+0.6*it.growth)*(0.3+0.7*it.vigor/100);LA+=a;vig+=it.vigor;n++;if(d.moist==='epi')epi+=a;}
  geo.LA=LA;geo.vig=n?vig/n/100:1;geo.epiFrac=LA?epi/LA:0;}
const ppfdLED=()=>build.care.lightW*LIGHT.efficacy*LIGHT.utilisation/geo.A;
const dliProj=()=>(ppfdLED()*build.care.photo*3600+LIGHT.roomPeak*(2/Math.PI)*12*3600)/1e6;
function lightsOn(hr){const c=build.care;if(c.photo<=0||c.lightW<=0)return false;const s=c.onHour,e=s+c.photo;return(hr>=s&&hr<e)||(e>24&&hr<e-24);}

/* ============ Simulation ============ */
function resetEnv(){
  const c=build.care;
  env={t:0,T:c.roomT,rhoV:satD(c.roomT)*(c.lid==='closed'?0.85:c.roomRH/100),Wsub:geo.fc*(build.start??0.82),Wres:geo.res*0.12,C:520,fog:0.2,mould:12,
       hist:[],ppfd:0,on:false,Troom:c.roomT,Tg:c.roomT,rh:80,theta:0.8,cd:0,ach:0.15,dliAcc:0,dliLast:null,waterlogged:false};
  for(let i=0;i<32*60;i++)stepMinute();
  chartDirty=true;
}
function physics(dt){
  const c=build.care,g=geo,hr=(env.t/60)%24;
  const Troom=c.roomT+1.5*Math.sin(2*Math.PI*(hr-9)/24);
  const on=lightsOn(hr);
  const amb=(hr>7&&hr<19)?LIGHT.roomPeak*Math.sin(Math.PI*(hr-7)/12):0;
  const ppfd=(on?ppfdLED():0)+amb;
  const lid=LIDS[c.lid];const ach=lid.ach+(c.fan?MODEL.fanAch:0);
  const dTl=on?c.lightW*LIGHT.heatFraction/(lid.U*g.glass):0;
  env.T+=(Troom+dTl-(c.fan?0.3:0)-env.T)*(1-Math.exp(-dt/0.5));
  const rs=satD(env.T);
  const theta=g.fc>0?env.Wsub/g.fc:0;
  const deficit=Math.max(0,rs-env.rhoV);
  const E=MODEL.soilEvap*g.A*Math.pow(clamp(theta,0,1.2),1.5)*deficit;                   // g·h⁻¹ soil evaporation
  const Tr=(on?MODEL.transpDay:MODEL.transpNight)*g.LA*deficit*Math.min(1,theta*1.3+g.epiFrac);            // g·h⁻¹ transpiration
  const rRoom=satD(Troom)*c.roomRH/100;
  const X=ach*g.Vair*(env.rhoV-rRoom);                                        // g·h⁻¹ exchange
  const Tg=env.T-(0.3+0.45*Math.max(0,env.T-Troom));
  let Cd=MODEL.condense*g.glass*Math.max(0,env.rhoV-satD(Tg));                             // g·h⁻¹ condensation
  env.rhoV+=(E+Tr-X-Cd)*dt/g.Vair;
  if(env.rhoV>rs){Cd+=(env.rhoV-rs)*g.Vair/dt;env.rhoV=rs;}
  if(env.rhoV<0)env.rhoV=0;
  env.Wsub+=(-(E+Tr)+Cd)*dt/1000;
  // drainage into reservoir, capillary return
  if(env.Wsub>g.fc&&g.res>0){const room=Math.max(0,g.res-env.Wres);const f=Math.min((env.Wsub-g.fc)*(1-Math.exp(-dt/0.25)),room);env.Wsub-=f;env.Wres+=f;}
  if(env.Wres>0&&theta<0.85){const w=Math.min(env.Wres,MODEL.capillary*g.A*(g.barrier?MODEL.meshFactor:1)*Math.min(1,env.Wres/(g.res*0.15+1e-6))*dt);env.Wres-=w;env.Wsub+=w;}
  env.Wsub=Math.max(0,env.Wsub);
  // CO2
  const lf=ppfd/(ppfd+100),cf=Math.max(0,env.C-60)/(Math.max(0,env.C-60)+250);
  const tf=Math.max(0.3,(env.T-8)/14);
  const A=MODEL.maxPhoto*lf*cf*g.vig, Rl=MODEL.leafResp*tf;
  const Rs=MODEL.soilResp*g.A*clamp(theta,0.15,1)*(g.litter?MODEL.litterResp:1)*tf;
  const net=(A-Rl)*g.LA-Rs;                                                   // µmol·s⁻¹ net uptake
  env.C+=-net*3600*dt/(g.Vair*41.6);
  env.C=MODEL.roomCO2+(env.C-MODEL.roomCO2)*Math.exp(-ach*dt);env.C=Math.max(30,env.C);
  // mould risk
  const rh=env.rhoV/rs*100;
  let tgt=Math.max(0,(rh-88)*5)+Math.max(0,(theta-0.95)*120)+(ach<0.5?12:-15)+(g.litter?8:0);
  tgt=clamp(tgt,0,100)*(c.crew?MODEL.crewMould:1);
  env.mould+=(tgt-env.mould)*(1-Math.exp(-dt/MODEL.mouldTau));
  env.fog+=(clamp(Cd/(g.glass*6),0,1)-env.fog)*(1-Math.exp(-dt/0.7));
  Object.assign(env,{ppfd,on,Troom,Tg,rh,theta,cd:Cd,ach,rs});
  env.waterlogged=env.Wsub>g.fc*1.03&&(g.res<=0||env.Wres>=g.res*0.98);
}
let dliCache=0;
function stepMinute(){
  dliCache=dliProj();
  for(let i=0;i<10;i++)physics(1/600);
  env.t+=1;
  for(const it of build.items){if(DEF[it.key].kind!=='plant')continue;const s=plantScore(it).score;
    it.vigor+=(100*s-it.vigor)*(1-Math.exp(-(1/60)/MODEL.vigourTau));
    it.growth=clamp(it.growth+(1/60)/(24*45)*Math.max(0,(s-0.55)/0.45)-(s<0.35?(1/60)/(24*60):0),0,1);}
  if(env.t%10===0){updateLA();record();}
  env.dliAcc+=env.ppfd*60/1e6;
  if(env.t%1440===0){env.dliLast=env.dliAcc;env.dliAcc=0;}
}
function record(){env.hist.push({t:env.t,T:env.T,RH:env.rh,vwc:geo.subL?env.Wsub/geo.subL*100:0,C:env.C,ppfd:env.ppfd,on:env.on});if(env.hist.length>432)env.hist.shift();chartDirty=true;}
function staticFit(it){
  const d=DEF[it.key];const dims=itemDims(it);let root=1,clear=1;
  if(d.moist!=='epi'){const dep=rootDepthAt(it.x);root=clamp(dep/d.root,0.2,1);}
  if(build.care.lid!=='open'){const top=baseY(it)+d.h*it.scale;const avail=innerH(it.x);if(top>avail)clear=Math.max(0.3,1-(top-avail)/(d.h*it.scale));}
  return{root,clear};
}
function plantScore(it){
  const d=DEF[it.key];const f={};
  f.rh=band(env.rh,d.rh,18);f.t=band(env.T,d.t,6);f.dli=band(dliCache,d.dli,Math.max(1.5,d.dli[0]*0.6));
  if(d.moist==='epi'){f.moist=1;}else{f.moist=band(env.theta,MOIST[d.moist],0.35);if(env.waterlogged&&d.moist!=='moist'&&d.moist!=='wet')f.moist*=0.5;else if(env.waterlogged&&d.moist==='moist')f.moist*=0.8;}
  const s=staticFit(it);f.root=s.root;f.clear=s.clear;
  f.co2=env.C<120?0.6+env.C/300:1;
  const vals=Object.values(f);const mn=Math.min(...vals),mean=vals.reduce((a,b)=>a+b,0)/vals.length;
  return{f,score:mn*0.6+mean*0.4};
}
function envelope(){
  const plants=[...new Set(build.items.filter(i=>DEF[i.key].kind==='plant').map(i=>i.key))].map(k=>DEF[k]);
  const iv=f=>{let lo=-Infinity,hi=Infinity,loBy=null,hiBy=null;for(const d of plants){const r=f(d);if(!r)continue;if(r[0]>lo){lo=r[0];loBy=d;}if(r[1]<hi){hi=r[1];hiBy=d;}}
    return lo===-Infinity?null:{lo,hi,loBy,hiBy,conflict:lo>hi};};
  return{plants,rh:iv(d=>d.rh),t:iv(d=>d.t),dli:iv(d=>d.dli),moist:iv(d=>d.moist==='epi'?null:MOIST[d.moist])};
}

/* ============ Watering ============ */
/* Adds water up to what the strata can physically hold: substrate pores first, then the reservoir.
   Returns the litres accepted; the rest has nowhere to go. */
function addWater(L){
  const pore=Math.min(L,Math.max(0,geo.sat-env.Wsub));
  const deep=Math.min(L-pore,Math.max(0,geo.res-env.Wres));
  env.Wsub+=pore;env.Wres+=deep;return pore+deep;
}
function mist(n){
  const mL=n*MODEL.sprayMl;env.rhoV+=mL*MODEL.sprayVapour/geo.Vair;
  const rs=satD(env.T);let wet=mL*(1-MODEL.sprayVapour);
  if(env.rhoV>rs){wet+=(env.rhoV-rs)*geo.Vair;env.rhoV=rs;}
  addWater(wet/1000);env.fog=clamp(env.fog+0.25+n*0.01,0,1);return mL;
}
