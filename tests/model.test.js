'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const load=require('./load.js');
const near=(a,b,tol,msg)=>assert.ok(Math.abs(a-b)<=tol,`${msg||''} ${a} vs ${b}`);

test('reference data is complete and consistent',()=>{
  const m=load();
  for(const d of m.FLORA)for(const k of ['rh','t','dli'])assert.ok(d[k][0]<d[k][1],`${d.key} ${k}`);
  for(const [k,t] of Object.entries(m.TEMPLATES)){
    for(const l of t.layers)assert.ok(m.MAT[l.mat],`${k}: ${l.mat}`);
    for(const i of t.items){assert.ok(m.DEF[i.key],`${k}: ${i.key}`);assert.ok(i.x>0&&i.x<t.vessel.W,`${k}: ${i.key} is inside`);}
  }
  for(const d of Object.values(m.MAT))assert.ok(d.fc<=d.por);
});

test('humidity functions match known values',()=>{
  const m=load();
  near(m.satP(20),2339,10,'saturation pressure at 20 C, Pa');
  near(m.satD(20),17.3,0.1,'saturation density at 20 C, g/m3');
  for(const T of [5,15,25])near(m.dewPoint(m.satP(T)),T,0.01,'dew point inverts');
});

test('geometry: rectangular tank and cloche',()=>{
  const m=load();
  m.load('empty');near(m.geo.gross,45*30*45/1000,1e-9);near(m.geo.Acm,1350,1e-9);
  assert.ok(m.geo.airL<m.geo.gross);
  m.load('cloche');near(m.geo.Acm,Math.PI*12.5**2,1e-9);
  assert.ok(m.geo.gross<Math.PI*12.5**2*35/1000,'dome holds less than a full cylinder');
});

test('every template stays within physical limits for 10 days',()=>{
  const m=load();
  for(const k of Object.keys(m.TEMPLATES)){
    m.load(k);
    for(let h=0;h<240;h++){m.run(1);const e=m.env;
      for(const v of ['T','rhoV','Wsub','Wres','C','mould','fog','rh'])assert.ok(Number.isFinite(e[v]),`${k} ${v}`);
      assert.ok(e.rh>=0&&e.rh<=100.01,`${k} RH ${e.rh}`);
      assert.ok(e.Wsub>=0&&e.Wsub<=m.geo.sat+1e-9,`${k} substrate water`);
      assert.ok(e.Wres>=0&&e.Wres<=m.geo.res+1e-9,`${k} reservoir`);
      assert.ok(e.mould>=0&&e.mould<=100&&e.C>=30,k);
    }
  }
});

test('a closed vessel keeps its water, an open one dries out',()=>{
  const m=load();const total=()=>m.env.Wsub+m.env.Wres;
  m.load('tropical');let a=total();m.run(72);const closed=(a-total())/a;
  m.load('arid');a=total();m.run(72);const open=(a-total())/a;
  assert.ok(open>closed*3,`open ${open}, closed ${closed}`);
});

test('light raises PPFD and DLI in proportion',()=>{
  const m=load();m.load('empty');const p=m.ppfdLED();m.build.care.lightW*=2;near(m.ppfdLED(),2*p,1e-9);
  m.build.care.lightW=0;near(m.dliProj(),0.165,0.005,'room light only');
});

test('watering stops when substrate and reservoir are full',()=>{
  const m=load();m.load('tropical');
  const before=m.env.Wsub+m.env.Wres,took=m.addWater(50);
  near(m.env.Wsub+m.env.Wres,before+took,1e-9,'accepted water is all accounted for');
  near(m.env.Wsub,m.geo.sat,1e-9);near(m.env.Wres,m.geo.res,1e-9);
  assert.equal(m.addWater(1),0);
  m.run(1);assert.ok(m.env.waterlogged);
});

test('misting raises humidity and never exceeds saturation',()=>{
  const m=load();m.load('arid');const rh=m.env.rhoV/m.satD(m.env.T);m.mist(20);
  assert.ok(m.env.rhoV/m.satD(m.env.T)>rh);assert.ok(m.env.rhoV<=m.satD(m.env.T)+1e-9);
});

test('conflicting species are reported in the shared envelope',()=>{
  const m=load();m.load('tropical');assert.equal(m.envelope().rh.conflict,false);
  m.build.items.push({...m.build.items.find(i=>i.key==='fittonia'),key:'haworthia'});
  const e=m.envelope();assert.equal(e.rh.conflict,true);assert.equal(e.rh.hiBy.key,'haworthia');
});

test('every plant has a group, a drawing and a saved-build-safe key',()=>{
  const m=load();const forms=fs.readFileSync(path.join(__dirname,'..','js','plants.js'),'utf8');
  const keys=[...m.FLORA,...m.HARD].map(d=>d.key);assert.equal(new Set(keys).size,keys.length);
  for(const d of m.FLORA){assert.ok(m.GROUPS[d.group],`${d.key} group`);assert.ok(d.moist==='epi'||m.MOIST[d.moist],`${d.key} moisture`);assert.ok(d.la>0,d.key);}
  for(const d of [...m.FLORA,...m.HARD])assert.match(forms,new RegExp(`^  ${d.form}\\(ctx`,'m'),`${d.key} drawing`);
});

test('example templates suit their plants after 10 days',()=>{
  const m=load();
  for(const k of ['tropical','fernery','bog','arid','cloche']){m.load(k);m.run(240);const e=m.envelope();
    for(const v of ['rh','t','dli','moist'])if(e[v])assert.equal(e[v].conflict,false,`${k} ${v}`);
    for(const i of m.build.items)if(m.DEF[i.key].kind==='plant')assert.ok(i.vigor>=65,`${k} ${i.key} ${i.vigor}`);}
});

test('a template can set how wet its substrate starts',()=>{
  const m=load();m.load('arid');assert.ok(m.env.theta<0.4);m.load('tropical');assert.ok(m.env.theta>0.7);
});
