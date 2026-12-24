'use strict';
/* Page logic: panels, alerts, manifest, input handling and the main loop. */

/* ============ Helpers ============ */
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fitClass=v=>v>=0.9?'ok':v>=0.6?'warn':'crit';
const fitWord=v=>v>=0.9?'fit':v>=0.6?'marg':'poor';
const hhmm=m=>{const d=Math.floor(m/1440)+1,h=Math.floor(m%1440/60),mi=Math.floor(m%60);return{d,s:String(h).padStart(2,'0')+':'+String(mi).padStart(2,'0')};};
let toastT;function toast(msg){const t=$('#toast');t.textContent=msg;t.classList.add('show');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('show'),2200);}
function arm(btn,label,fn){ // in-page two-step confirmation
  clearTimeout(btn.disarm);
  if(btn.dataset.armed){delete btn.dataset.armed;btn.classList.remove('armed');btn.textContent=btn.dataset.orig;fn();return;}
  btn.dataset.orig=btn.textContent;btn.dataset.armed='1';btn.classList.add('armed');btn.textContent=label;
  btn.disarm=setTimeout(()=>{if(btn.dataset.armed){delete btn.dataset.armed;btn.classList.remove('armed');btn.textContent=btn.dataset.orig;}},3200);
}

/* ============ Page state ============ */
let selected=null, placing=null, playing=true, speed=10;
function loadTemplate(k){
  build=buildFrom(TEMPLATES[k]);
  selected=null;placing=null;
  recompute();resetEnv();renderAll();save();
}
const STORE='terrarium-bench-v1',GRID='terrarium-bench-grid';
function save(){clearTimeout(save.t);save.t=setTimeout(()=>{try{localStorage.setItem(STORE,JSON.stringify(build));}catch(e){}},400);}
function restore(){
  try{const raw=localStorage.getItem(STORE);if(!raw)return false;const b=JSON.parse(raw);
    if(!b||!b.vessel||!Array.isArray(b.layers)||!Array.isArray(b.items))return false;
    b.layers=b.layers.filter(l=>MAT[l.mat]).map(l=>({id:uid++,mat:l.mat,th:+l.th||2}));
    b.items=b.items.filter(i=>DEF[i.key]).map(mkItem);
    b.care={...TEMPLATES.tropical.care,...b.care};
    build=b;return true;}catch(e){return false;}
}

/* ============ UI rendering ============ */
const ICON={up:'<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 7.5 6 4.5l3 3"/></svg>',down:'<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 4.5 6 7.5l3-3"/></svg>',x:'<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3.5 3.5l5 5m0-5-5 5"/></svg>',
  play:'<svg viewBox="0 0 14 14" fill="currentColor"><path d="M4 2.5v9l7-4.5z"/></svg>',pause:'<svg viewBox="0 0 14 14" fill="currentColor"><rect x="3.5" y="2.5" width="2.4" height="9"/><rect x="8.1" y="2.5" width="2.4" height="9"/></svg>'};
function renderAll(){renderVessel();renderStrata();renderCare();renderInspector();renderManifest();renderCompat();updateLive();$('#buildName').value=build.name||'';chartDirty=true;}
function renderVessel(){
  const v=V();$('#vShape').value=v.shape;$('#vW').value=v.W;$('#vD').value=v.shape==='cloche'?v.W:v.D;$('#vD').disabled=v.shape==='cloche';$('#vH').value=v.H;
  const match=Object.entries(VESSELS).find(([k,p])=>p.W===v.W&&p.H===v.H&&p.shape===v.shape&&(v.shape==='cloche'||p.D===v.D));$('#vPreset').value=match?match[0]:'custom';
  $('#vStats').innerHTML=`<div><dt>Footprint</dt><dd>${f0(geo.Acm)} <small>cm²</small></dd></div><div><dt>Gross volume</dt><dd>${f1(geo.gross)} <small>L</small></dd></div>
   <div><dt>Air volume</dt><dd>${f1(geo.airL)} <small>L</small></dd></div><div><dt>Glass area</dt><dd>${geo.glass.toFixed(2)} <small>m²</small></dd></div>`;
  $('#vesselMeta').textContent=`${f1(geo.gross)} L`;
}
function matOptions(sel){const groups={};for(const[k,m]of Object.entries(MAT))(groups[m.role]??=[]).push([k,m]);return Object.entries(groups).map(([r,list])=>`<optgroup label="${ROLE_LABEL[r]}">${list.map(([k,m])=>`<option value="${k}"${k===sel?' selected':''}>${esc(m.name)}</option>`).join('')}</optgroup>`).join('');}
function renderStrata(){
  const ul=$('#strata');const L=build.layers;ul.innerHTML='';
  for(let i=L.length-1;i>=0;i--){const l=L[i],m=MAT[l.mat],st=geo.st[i];const li=document.createElement('li');li.className='stratum';li.dataset.id=l.id;
    li.innerHTML=`<span class="sw" style="background-image:url(${makeTile(l.mat).url})" aria-hidden="true"></span>
      <select aria-label="Material, stratum ${L.length-i}">${matOptions(l.mat)}</select>
      <span class="th"><input type="number" min="0.5" max="25" step="0.5" value="${m.fixed??l.th}" ${m.fixed?'disabled':''} aria-label="Thickness in centimetres"></span>
      <span class="meta">${ROLE_LABEL[m.role]} · ${st.vol.toFixed(2)} L · ${st.mass.toFixed(2)} kg${m.role==='drain'?` · holds ${(st.vol*m.por).toFixed(2)} L`:m.fc?` · FC ${(st.vol*m.fc).toFixed(2)} L`:''}</span>
      <span class="ops"><button data-op="up" aria-label="Move up" ${i===L.length-1?'disabled':''}>${ICON.up}</button><button data-op="down" aria-label="Move down" ${i===0?'disabled':''}>${ICON.down}</button><button data-op="del" aria-label="Remove stratum" ${L.length<=1?'disabled':''}>${ICON.x}</button></span>`;
    ul.appendChild(li);}
  $('#grade').value=build.grade;$('#gradeOut').textContent=(build.grade>0?'+':'')+build.grade.toFixed(1)+' cm';
  $('#sStats').innerHTML=`<div><dt>Total depth</dt><dd>${geo.totalH.toFixed(1)} <small>cm</small></dd></div><div><dt>Rooting zone</dt><dd>${(geo.totalH-geo.drainH-(geo.st.some(s=>s.def.role==='barrier')?0.2:0)).toFixed(1)} <small>cm</small></dd></div>
    <div><dt>Water to field cap.</dt><dd>${geo.fc.toFixed(2)} <small>L</small></dd></div><div><dt>Reservoir capacity</dt><dd>${geo.res.toFixed(2)} <small>L</small></dd></div>
    <div><dt>Dry mass, strata</dt><dd>${geo.mass.toFixed(2)} <small>kg</small></dd></div><div><dt>Share of height</dt><dd>${f0(geo.totalH/V().H*100)} <small>%</small></dd></div>`;
  $('#strataMeta').textContent=`${build.layers.length} strata`;
  $('#sFlags').innerHTML=strataFlags().map(fl=>`<li><span class="sev ${fl[0]}">${fl[0]==='crit'?'Critical':fl[0]==='warn'?'Check':'Note'}</span><span>${fl[1]}</span></li>`).join('')||`<li><span class="sev ok">Sound</span><span>Drainage, barrier and rooting zone are in a workable order.</span></li>`;
}
function strataFlags(){
  const f=[],c=build.care;const rz=geo.totalH-geo.drainH;
  if(!geo.hasDrain&&c.lid!=='open')f.push([c.lid==='closed'?'crit':'warn','No drainage stratum. In a lidded vessel, surplus water will saturate the rooting zone.']);
  if(geo.hasDrain&&!geo.barrier)f.push(['warn','The drainage stratum touches substrate directly. Add a mesh barrier above it so fines do not wash down.']);
  if(geo.drainAbove)f.push(['warn','A drainage stratum sits above substrate. Drainage belongs at the base of the column.']);
  const top=geo.st[geo.st.length-1];if(top&&top.def.role==='drain')f.push(['warn','The surface stratum is drainage aggregate; plants need substrate on top.']);
  for(let i=0;i<geo.st.length-1;i++){if(geo.st[i].def.role==='top'&&['sub','drain'].includes(geo.st[i+1].def.role)){f.push(['info',`${geo.st[i].def.short} is buried under ${geo.st[i+1].def.short.toLowerCase()}; top dressing normally stays at the surface.`]);break;}}
  if(rz<3)f.push(['warn',`Rooting zone is ${rz.toFixed(1)} cm. Most terrestrial species need 4–8 cm.`]);
  if(geo.totalH/V().H>0.35)f.push(['info',`Strata take ${f0(geo.totalH/V().H*100)} % of vessel height, which cuts air volume and canopy clearance.`]);
  return f;
}
function renderCare(){
  const c=build.care;document.querySelectorAll('#lid button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===c.lid));
  $('#fan').checked=c.fan;$('#crew').checked=c.crew;$('#lightW').value=c.lightW;$('#photo').value=c.photo;$('#onHour').value=c.onHour;$('#roomT').value=c.roomT;$('#roomRH').value=c.roomRH;
  $('#lightWOut').textContent=c.lightW+' W';$('#photoOut').textContent=c.photo.toFixed(1)+' h';$('#roomTOut').textContent=c.roomT.toFixed(1)+' °C';$('#roomRHOut').textContent=c.roomRH+' %';
  const ppf=c.lightW*LIGHT.efficacy;$('#lightRead').innerHTML=`PPF <b>${f0(ppf)}</b> µmol·s⁻¹ at ${LIGHT.efficacy} µmol·J⁻¹ → canopy PPFD <b>${f0(ppfdLED())}</b> µmol·m⁻²·s⁻¹<br>Projected DLI <b>${dliProj().toFixed(1)}</b> mol·m⁻²·d⁻¹ (incl. ≈0.2 room light)`;
  $('#careMeta').textContent=`${(LIDS[c.lid].ach+(c.fan?MODEL.fanAch:0)).toFixed(2)} ACH`;
}
function renderPalette(){
  const mk=(list,el)=>{el.innerHTML='';for(const d of list){const b=document.createElement('button');b.dataset.key=d.key;b.setAttribute('aria-pressed','false');
    const tag=d.kind==='plant'?`${d.rh[0]}–${d.rh[1]} % RH<br>${d.t[0]}–${d.t[1]} °C · ${d.h} cm`:`${d.w} × ${d.h} cm`;b.title=`${d.bin}${d.fam?' · '+d.fam:''}`;
    b.innerHTML=`<canvas class="thumb"></canvas><span class="txt"><span class="bin">${esc(d.bin)}</span><span class="com">${esc(d.common)}</span><span class="tag">${tag}</span></span>`;
    b.addEventListener('click',()=>startPlacing(d.key));el.appendChild(b);}};
  mk(FLORA,$('#palFlora'));mk(HARD,$('#palHard'));
  $('#groups').innerHTML=[['all','All'],...Object.entries(GROUPS)].map(([k,n])=>`<button data-g="${k}" aria-pressed="${k===group}">${n}</button>`).join('');filterPalette();
}
let group='all';
function filterPalette(){
  const q=$('#find').value.trim().toLowerCase(),flora=!$('#palFlora').hidden;let n=0;$('#groups').hidden=!flora;
  document.querySelectorAll('.pal button').forEach(b=>{const d=DEF[b.dataset.key];const hit=(d.kind!=='plant'||group==='all'||d.group===group)&&(!q||`${d.bin} ${d.common} ${d.fam||''}`.toLowerCase().includes(q));b.hidden=!hit;if(hit&&(d.kind==='plant')===flora)n++;});
  $('#noHit').hidden=n>0;document.querySelectorAll('#groups button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.g===group));redrawThumbs();
}
function redrawThumbs(){document.querySelectorAll('.pal button').forEach(b=>drawThumb(b.querySelector('canvas'),b.dataset.key));const it=$('#insp canvas');if(it&&it.dataset.key)drawThumb(it,it.dataset.key);}
function renderInspector(){
  const el=$('#insp');const it=build.items.find(i=>i.id===selected);
  if(!it){el.innerHTML=`<p class="empty">Select a specimen in the tank to inspect it, or choose one from the catalogue and click inside the vessel to place it. Drag to reposition; <kbd>Delete</kbd> removes; arrow keys nudge.</p>`;$('#inspMeta').textContent=`${build.items.length} placed`;return;}
  const d=DEF[it.key];$('#inspMeta').textContent=d.kind==='plant'?'Flora':'Hardscape';
  let body='';
  if(d.kind==='plant'){
    body=`<dl class="req">
      <dt>Humidity</dt><dd>${d.rh[0]}–${d.rh[1]} % RH</dd><dd><span class="chip" data-f="rh"></span></dd>
      <dt>Temperature</dt><dd>${d.t[0]}–${d.t[1]} °C</dd><dd><span class="chip" data-f="t"></span></dd>
      <dt>Light</dt><dd>DLI ${d.dli[0]}–${d.dli[1]} mol·m⁻²·d⁻¹</dd><dd><span class="chip" data-f="dli"></span></dd>
      <dt>Substrate</dt><dd>${MOIST_LABEL[d.moist]}</dd><dd><span class="chip" data-f="moist"></span></dd>
      <dt>Root depth</dt><dd>${d.root?d.root+' cm':'none (mounted)'}</dd><dd><span class="chip" data-f="root"></span></dd>
      <dt>Mature height</dt><dd>${f0(d.h*it.scale)} cm at this scale</dd><dd><span class="chip" data-f="clear"></span></dd></dl>
      <div class="meter"><span>Vigour</span><span class="track"><i id="mVig"></i></span><b id="mVigN"></b></div>
      <div class="meter"><span>Establishment</span><span class="track"><i id="mGro"></i></span><b id="mGroN"></b></div>${d.note?`<p class="note">${esc(d.note)}</p>`:''}`;
  }else{
    const w=d.w*it.scale,h=d.h*it.scale,vol=w*h*w*0.55*d.fill/1000;
    body=`<dl class="req"><dt>Size</dt><dd>${f1(w)} × ${f1(h)} cm</dd><dd></dd><dt>Volume</dt><dd>≈ ${vol.toFixed(2)} L</dd><dd></dd><dt>Mass</dt><dd>≈ ${(vol*d.rho).toFixed(2)} kg</dd><dd></dd><dt>Density</dt><dd>${d.rho} g·cm⁻³</dd><dd></dd></dl><p class="note">${esc(d.note)}</p>`;
  }
  el.innerHTML=`<div class="insp-head"><canvas class="thumb" data-key="${it.key}"></canvas><div><p class="bin">${esc(d.bin)}</p><p class="com">${esc(d.common)}${d.fam?' · '+d.fam:''}</p></div></div>${body}
    <div class="ctl"><label for="inScale">Scale</label><input id="inScale" type="range" min="50" max="160" step="5" value="${Math.round(it.scale*100)}"><output id="inScaleOut">${Math.round(it.scale*100)} %</output></div>
    <div class="ctl"><span>Plane</span><div class="seg" id="inPlane">${['Front','Mid','Back'].map((n,i)=>`<button data-v="${i}" aria-pressed="${it.z===i}">${n}</button>`).join('')}</div><span></span></div>
    <div class="row"><button class="btn" id="inFlip">Mirror</button><button class="btn" id="inDup">Duplicate</button><button class="btn danger" id="inDel">Remove</button></div>`;
  drawThumb(el.querySelector('canvas'),it.key);
  $('#inScale').addEventListener('input',e=>{it.scale=e.target.value/100;$('#inScaleOut').textContent=e.target.value+' %';recompute();renderManifest();save();});
  $('#inScale').addEventListener('change',()=>renderInspector());
  $('#inPlane').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;it.z=+b.dataset.v;renderInspector();save();});
  $('#inFlip').addEventListener('click',()=>{it.flip=!it.flip;save();});
  $('#inDup').addEventListener('click',()=>{const n=mkItem({...it,seed:undefined,x:clamp(it.x+4,1,V().W-1)});n.vigor=it.vigor;n.growth=it.growth;build.items.push(n);selected=n.id;afterItemsChange();});
  $('#inDel').addEventListener('click',()=>removeSelected());
  updateInspectorLive();
}
function updateInspectorLive(){
  const it=build.items.find(i=>i.id===selected);if(!it||DEF[it.key].kind!=='plant')return;const sc=plantScore(it);
  document.querySelectorAll('#insp .chip[data-f]').forEach(ch=>{const v=sc.f[ch.dataset.f];ch.className='chip '+fitClass(v);ch.textContent=fitWord(v);});
  const vg=$('#mVig');if(vg){vg.style.width=it.vigor+'%';vg.style.background=`var(--${fitClass(it.vigor/100)})`;$('#mVigN').textContent=f0(it.vigor);$('#mGro').style.width=(it.growth*100)+'%';$('#mGroN').textContent=f0(it.growth*100)+'%';}
}
function renderCompat(){
  const E=envelope();const env_=$('#envelope');
  if(!E.plants.length){env_.innerHTML='No flora placed. The shared envelope appears once species are in the vessel.';}
  else{const seg=(lbl,iv,u,fmt=x=>x)=>{if(!iv)return'';if(iv.conflict)return`<span style="color:var(--crit)">${lbl}: no overlap. <i>${esc(iv.loBy.bin)}</i> needs ≥ ${fmt(iv.lo)} ${u}; <i>${esc(iv.hiBy.bin)}</i> tolerates ≤ ${fmt(iv.hi)} ${u}</span><br>`;return`${lbl} <b>${fmt(iv.lo)}–${fmt(iv.hi)}</b> ${u}<br>`;};
    env_.innerHTML=`<span class="sub-h">Shared envelope, ${E.plants.length} species</span><br>`+seg('RH',E.rh,'%')+seg('Temp.',E.t,'°C')+seg('DLI',E.dli,'mol·m⁻²·d⁻¹')+seg('Moisture',E.moist,'× FC',x=>x.toFixed(2));}
  const groups={};for(const it of build.items){if(DEF[it.key].kind!=='plant')continue;(groups[it.key]??=[]).push(it);}
  const cols=[['rh','RH'],['t','Temp'],['dli','DLI'],['moist','Moist'],['root','Root'],['clear','Clear']];
  let html=`<thead><tr><th>Species</th>${cols.map(c=>`<th>${c[1]}</th>`).join('')}<th>Vig.</th></tr></thead><tbody>`;
  for(const[k,list]of Object.entries(groups)){const d=DEF[k];const sc=list.map(plantScore);const avg=key=>sc.reduce((a,s)=>a+s.f[key],0)/sc.length;const vig=list.reduce((a,i)=>a+i.vigor,0)/list.length;
    html+=`<tr><td>${esc(d.bin.replace(/ '.*'/,''))}${list.length>1?` <small>×${list.length}</small>`:''}${d.key==='fittoniaR'?' <small>red</small>':''}</td>${cols.map(c=>{const v=avg(c[0]);return`<td><span class="chip ${fitClass(v)}" title="${c[1]}: ${Math.round(v*100)} %">${fitWord(v)}</span></td>`;}).join('')}<td><span class="chip ${fitClass(vig/100)}">${f0(vig)}</span></td></tr>`;}
  html+='</tbody>';$('#matrix').innerHTML=Object.keys(groups).length?html:'';
  const al=alerts();$('#alerts').innerHTML=al.map(a=>`<li><span class="sev ${a[0]}">${a[0]==='crit'?'Critical':a[0]==='warn'?'Check':'Note'}</span><span>${a[1]}</span></li>`).join('')||`<li><span class="sev ok">Stable</span><span>No active alerts. Conditions sit inside the shared envelope.</span></li>`;
  const nc=al.filter(a=>a[0]==='crit').length,nw=al.filter(a=>a[0]==='warn').length;$('#compatMeta').textContent=nc||nw?`${nc} critical · ${nw} to check`:'all clear';
}
function alerts(){
  const a=[],E=envelope(),c=build.care;
  for(const[k,lbl,u]of[['rh','humidity','%'],['t','temperature','°C'],['dli','light (DLI)','mol·m⁻²·d⁻¹']]){const iv=E[k];if(iv&&iv.conflict)a.push(['crit',`Incompatible ${lbl}: <i>${esc(iv.loBy.bin)}</i> needs at least ${iv.lo} ${u}, <i>${esc(iv.hiBy.bin)}</i> tolerates at most ${iv.hi} ${u}. No single setting satisfies both.`]);}
  if(env.waterlogged)a.push(['crit','Rooting zone is saturated and the reservoir is full. Roots will go anaerobic; vent and stop watering, or add drainage.']);
  else if(env.theta<0.35&&E.moist&&E.moist.lo>0.4)a.push(['warn',`Substrate at ${f0(env.theta*100)} % of field capacity. Pour about ${f0(Math.max(0,(0.85-env.theta)*geo.fc*1000))} mL to return to 85 %.`]);
  if(env.mould>=60)a.push(['crit',`Mould risk ${f0(env.mould)}/100: saturated air with little exchange. Vent for 1–2 h${c.crew?'':' and add a clean-up crew'}.`]);else if(env.mould>=30)a.push(['warn',`Mould risk ${f0(env.mould)}/100. Brief daily venting would help.`]);
  if(E.dli&&!E.dli.conflict){const d=dliProj();if(d<E.dli.lo)a.push(['warn',`Projected DLI ${d.toFixed(1)} is below the shared range (${E.dli.lo}–${E.dli.hi}). Raise LED power or photoperiod.`]);if(d>E.dli.hi*1.15)a.push(['warn',`Projected DLI ${d.toFixed(1)} exceeds the shared range (${E.dli.lo}–${E.dli.hi}); expect bleaching in shade species.`]);}
  if(env.fog>0.75)a.push(['info','Glass heavily fogged. Normal after misting in a sealed vessel; vent if it persists all day.']);
  const lowC=env.hist.slice(-144).filter(p=>p.on).map(p=>p.C);if(lowC.length&&Math.min(...lowC)<150)a.push(['info',`CO₂ falls to ${f0(Math.min(...lowC))} µmol·mol⁻¹ in the photoperiod. Photosynthesis is CO₂-limited; brief venting restores it.`]);
  for(const it of build.items){const d=DEF[it.key];if(d.kind!=='plant')continue;const sf=staticFit(it);
    if(sf.root<0.9)a.push(['warn',`<i>${esc(d.bin)}</i> at ${f0(it.x)} cm has ${rootDepthAt(it.x).toFixed(1)} cm of rooting zone; it needs ${d.root} cm.`]);
    if(sf.clear<0.95)a.push(['warn',`<i>${esc(d.bin)}</i> will reach the ${V().shape==='cloche'?'dome':'lid'} at mature size. Reduce scale or move it lower.`]);}
  if(build.items.some(i=>i.key==='seiryu')&&build.items.some(i=>['heart','leucobryum'].includes(i.key)))a.push(['info','Seiryu stone is calcareous and slowly raises pH; acid-loving mosses and ferns may slow over months.']);
  return a.slice(0,9);
}
function renderManifest(){
  const v=V(),c=build.care,lines=[];const pad=(s,n)=>(s+' '.repeat(n)).slice(0,n);
  lines.push(`BUILD  ${build.name||'Untitled build'}`);
  lines.push(`VESSEL ${v.shape==='cloche'?`Cloche Ø ${v.W} × ${v.H} cm`:`Glass tank ${v.W} × ${v.D} × ${v.H} cm`}`);
  lines.push(`       gross ${geo.gross.toFixed(1)} L · air ${geo.airL.toFixed(1)} L · glass ${geo.glass.toFixed(2)} m²`);
  lines.push('');lines.push('STRATA (surface → floor)            depth   volume    dry mass');
  for(let i=geo.st.length-1;i>=0;i--){const s=geo.st[i];lines.push(`  ${pad(s.def.short,30)} ${pad(s.th.toFixed(1)+' cm',7)} ${pad(s.vol.toFixed(2)+' L',9)} ${s.mass.toFixed(2)} kg`);}
  lines.push(`  ${pad('Total',30)} ${pad(geo.totalH.toFixed(1)+' cm',7)} ${pad(geo.layersL.toFixed(2)+' L',9)} ${geo.mass.toFixed(2)} kg`);
  lines.push(`  Water to field capacity ${geo.fc.toFixed(2)} L · reservoir ${geo.res.toFixed(2)} L`);
  lines.push('');lines.push('HARDSCAPE');const hs={};for(const it of build.items){const d=DEF[it.key];if(d.kind!=='hard')continue;const w=d.w*it.scale,h=d.h*it.scale;const kg=w*h*w*0.55*d.fill/1000*d.rho;(hs[it.key]??={n:0,kg:0});hs[it.key].n++;hs[it.key].kg+=kg;}
  if(!Object.keys(hs).length)lines.push('  none');for(const[k,o]of Object.entries(hs))lines.push(`  ${pad(DEF[k].common+' ×'+o.n,38)} ≈ ${o.kg.toFixed(2)} kg`);
  lines.push('');lines.push('FLORA');const fl={};for(const it of build.items){const d=DEF[it.key];if(d.kind==='plant')fl[it.key]=(fl[it.key]||0)+1;}
  if(!Object.keys(fl).length)lines.push('  none');for(const[k,n]of Object.entries(fl))lines.push(`  ${pad(DEF[k].bin,34)} ×${n}`);
  lines.push('');lines.push('ENVIRONMENT');
  lines.push(`  Lighting ${c.lightW} W LED, ${c.photo} h from ${String(c.onHour).padStart(2,'0')}:00 · PPFD ${f0(ppfdLED())} µmol·m⁻²·s⁻¹ · DLI ${dliProj().toFixed(1)}`);
  lines.push(`  Lid ${LIDS[c.lid].label}${c.fan?' + fan':''} · ${(LIDS[c.lid].ach+(c.fan?MODEL.fanAch:0)).toFixed(2)} ACH · room ${c.roomT} °C / ${c.roomRH} % RH`);
  lines.push(`  Clean-up crew ${c.crew?'Folsomia candida, Trichorhina tomentosa':'none'}`);
  lines.push(`  Total dry mass ≈ ${(geo.mass+geo.hardKg).toFixed(2)} kg (excl. glass and water)`);
  $('#manifest').textContent=lines.join('\n');
}
const TILES=[['T','Air temperature','°C'],['RH','Relative humidity','%'],['VPD','Vapour pressure deficit','kPa'],['DP','Dew point','°C'],['PPFD','PPFD at canopy','µmol·m⁻²·s⁻¹'],['DLI','DLI, projected','mol·m⁻²·d⁻¹'],['VWC','Substrate water','% VWC'],['CO2','CO₂','µmol·mol⁻¹'],['WT','Water table','mm'],['MR','Mould risk','/ 100']];
function buildTiles(){$('#tiles').innerHTML=TILES.map(([id,l,u])=>`<div class="tile" id="t${id}" data-s="ok"><span class="t-label">${l}</span><span class="t-val"><span class="v">—</span><span class="u">${u}</span></span><span class="t-note"><span class="dot"></span><span class="n"></span></span></div>`).join('');}
function setTile(id,val,state,note){const t=$('#t'+id);t.dataset.s=state;t.querySelector('.v').textContent=val;t.querySelector('.n').textContent=note;t.title=note;}
function vsBand(v,iv,tol,fallback,u=''){const r=iv&&!iv.conflict?[iv.lo,iv.hi]:fallback;if(iv&&iv.conflict)return['crit','Species conflict'];if(v<r[0])return[r[0]-v>tol?'crit':'warn',`Below ${r[0]}–${r[1]}${u}`];if(v>r[1])return[v-r[1]>tol?'crit':'warn',`Above ${r[0]}–${r[1]}${u}`];return['ok',`Within ${r[0]}–${r[1]}${u}`];}
function updateLive(){
  const k=hhmm(env.t);$('#clk').textContent=`Day ${k.d} · ${k.s}`;const ph=$('#phase');ph.classList.toggle('on',env.on);ph.querySelector('span').textContent=env.on?'Photoperiod':'Dark period';
  const E=envelope();
  let r=vsBand(env.T,E.t,3,[18,26],' °C');setTile('T',env.T.toFixed(1),r[0],r[1]);
  r=vsBand(env.rh,E.rh,10,[60,90],' %');setTile('RH',f0(env.rh),r[0],r[1]);
  const e=env.rhoV*(env.T+273.15)/2.1667,vpd=(satP(env.T)-e)/1000;setTile('VPD',vpd.toFixed(2),'info',vpd<0.3?'Low demand':vpd<0.9?'Moderate demand':'High demand');
  const dp=dewPoint(e),cond=env.cd>0.2;setTile('DP',dp.toFixed(1),cond?'info':'ok',`Glass ${env.Tg.toFixed(1)} °C · ${cond?'fogging':'clear'}`);
  setTile('PPFD',f0(env.ppfd),'info',env.on?`Lights on · ${build.care.lightW} W`:'Lights off');
  const dl=dliProj();r=vsBand(dl,E.dli,2,[3,10]);setTile('DLI',dl.toFixed(1),r[0],r[1]);
  const vwc=geo.subL?env.Wsub/geo.subL*100:0;let ms;if(env.waterlogged)ms=['crit','Saturated'];else{const m=vsBand(env.theta,E.moist,0.25,[0.45,0.95]);ms=[m[0],`${f0(env.theta*100)} % of field cap.`];}setTile('VWC',f0(vwc),ms[0],ms[1]);
  setTile('CO2',f0(env.C),env.C<150?'warn':env.C>2000?'warn':'ok',env.C<150?'CO₂-limited':env.C>2000?'Elevated (respiration)':'Normal range');
  const wl=waterLevel();setTile('WT',f0(wl*10),wl>geo.drainH+0.05?'crit':geo.hasDrain?'ok':'info',!geo.hasDrain?'No reservoir':wl>geo.drainH+0.05?'Into rooting zone':wl<0.05?'Reservoir dry':`${f0(env.Wres*1000)} mL in reservoir`);
  setTile('MR',f0(env.mould),env.mould<30?'ok':env.mould<60?'warn':'crit',env.mould<30?'Low':env.mould<60?'Moderate':'High');
  cv.setAttribute('aria-label',`Cross-section of a ${V().W} by ${V().H} centimetre vessel with ${build.layers.length} substrate strata and ${build.items.length} specimens. ${env.on?'Lights on':'Lights off'}, ${env.T.toFixed(1)} degrees, ${f0(env.rh)} percent humidity.`);
  updateInspectorLive();
  if(chartDirty){drawChart();chartDirty=false;}
}

/* ============ Interaction ============ */
const hover={in:false,x:0,y:0};let drag=null;
function toWorld(e){const r=cv.getBoundingClientRect();const px=e.clientX-r.left,py=e.clientY-r.top;return{px,py,x:(px-x0)/s,y:(yb-py)/s,in:px>=X(0)&&px<=X(V().W)&&py>=Y(V().H)-4&&py<=yb};}
function placementDy(d,it,ycm){const surf=surface(it.x);if(d.kind==='plant'&&!d.epi)return 0;const dm=itemDims(it);let dy=d.kind==='hard'?ycm-dm.h/2-surf:ycm-surf;
  dy=Math.max(dy,d.kind==='hard'?-dm.h*0.6:-0.5);dy=Math.min(dy,innerH(it.x)-surf-dm.h);return Math.max(dy,d.kind==='hard'?-dm.h*0.6:-0.5);}
function hitTest(px,py){const order=[...build.items].sort((a,b)=>a.z-b.z);for(const it of order){const b=it._bb;if(b&&px>=b.x-3&&px<=b.x+b.w+3&&py>=b.y-3&&py<=b.y+b.h+3)return it;}return null;}
function startPlacing(key){placing=placing===key?null:key;selected=null;document.querySelectorAll('.pal button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.key===placing));cv.classList.toggle('placing',!!placing);renderInspector();updateHint();if(placing&&window.matchMedia('(max-width:840px)').matches)cv.scrollIntoView({behavior:'smooth',block:'center'});}
function updateHint(){const h=$('#hint');if(placing){h.className='hint placing';h.innerHTML=`Placing <em>${esc(DEF[placing].bin)}</em>. Click inside the vessel; Esc cancels.`;}
  else{h.className='hint';h.innerHTML=build.items.length?'Drag a specimen to move it. Select it to scale, mirror or change its plane.':'The vessel is empty. Pick flora or hardscape from the catalogue.';}}
cv.addEventListener('pointermove',e=>{const w=toWorld(e);hover.in=w.in;hover.x=clamp(w.x,1,V().W-1);hover.y=w.y;
  if(drag){const it=drag.it;it.x=clamp(w.x-drag.ox,1,V().W-1);const d=DEF[it.key];if(d.kind==='hard'||d.epi){it.dy=placementDy(d,it,w.y-drag.oy+itemDims(it).h*(d.kind==='hard'?0.5:0));}return;}
  if(!placing){const h=hitTest(w.px,w.py);cv.classList.toggle('grab',!!h);}});
cv.addEventListener('pointerleave',()=>{hover.in=false;});
cv.addEventListener('pointerdown',e=>{const w=toWorld(e);cv.focus({preventScroll:true});
  if(placing){if(!w.in)return;const d=DEF[placing];const it=mkItem({key:placing,x:clamp(pullX(w.x,PLANE[1]),1,V().W-1),z:1,vigor:90,growth:0.2});it.dy=placementDy(d,it,w.y-lift(it.x,PLANE[1]));build.items.push(it);selected=it.id;
    if(!e.shiftKey){placing=null;document.querySelectorAll('.pal button').forEach(b=>b.setAttribute('aria-pressed','false'));cv.classList.remove('placing');}
    afterItemsChange();toast(`Placed ${d.common.toLowerCase()}${e.shiftKey?' · shift-click to keep placing':''}`);return;}
  const h=hitTest(w.px,w.py);if(h){selected=h.id;const d=DEF[h.key];drag={it:h,ox:w.x-h.x,oy:w.y-baseY(h)};cv.setPointerCapture(e.pointerId);cv.classList.add('grabbing');}else selected=null;renderInspector();});
cv.addEventListener('pointerup',()=>{if(drag){drag=null;cv.classList.remove('grabbing');recompute();renderCompat();save();}});
document.addEventListener('keydown',e=>{const tag=(e.target.tagName||'').toLowerCase();if(['input','select','textarea'].includes(tag))return;
  if(e.key==='Escape'){if(placing)startPlacing(placing);else{selected=null;renderInspector();}}
  const it=build.items.find(i=>i.id===selected);if(!it)return;
  if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();removeSelected();}
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();it.x=clamp(it.x+(e.key==='ArrowLeft'?-0.5:0.5),1,V().W-1);save();}
  if((e.key==='ArrowUp'||e.key==='ArrowDown')&&(DEF[it.key].kind==='hard'||DEF[it.key].epi)){e.preventDefault();it.dy+=e.key==='ArrowUp'?0.5:-0.5;it.dy=placementDy(DEF[it.key],it,surface(it.x)+it.dy+(DEF[it.key].kind==='hard'?itemDims(it).h/2:0));save();}});
function removeSelected(){const i=build.items.findIndex(x=>x.id===selected);if(i<0)return;const d=DEF[build.items[i].key];build.items.splice(i,1);selected=null;afterItemsChange();toast(`Removed ${d.common.toLowerCase()}`);}
function afterItemsChange(){recompute();renderInspector();renderCompat();renderManifest();updateHint();save();}
function afterBuildChange(){recompute();clampItems();renderVessel();renderStrata();renderCare();renderCompat();renderManifest();save();}
function clampItems(){for(const it of build.items){it.x=clamp(it.x,1,V().W-1);const d=DEF[it.key];if(d.kind==='hard'||d.epi){const dm=itemDims(it);it.dy=Math.min(it.dy,innerH(it.x)-surface(it.x)-dm.h);}}}

// Vessel
$('#vPreset').innerHTML=Object.entries(VESSELS).map(([k,p])=>`<option value="${k}">${p.label}</option>`).join('');
$('#vPreset').addEventListener('change',e=>{const p=VESSELS[e.target.value];if(!p.W)return;Object.assign(build.vessel,{shape:p.shape,W:p.W,D:p.D,H:p.H});afterBuildChange();});
$('#vShape').addEventListener('change',e=>{build.vessel.shape=e.target.value;if(e.target.value==='cloche')build.vessel.D=build.vessel.W;afterBuildChange();});
for(const[id,k,lo,hi]of[['#vW','W',15,120],['#vD','D',15,80],['#vH','H',15,100]])$(id).addEventListener('change',e=>{const v=clamp(Math.round(+e.target.value||0),lo,hi);build.vessel[k]=v;if(build.vessel.shape==='cloche'&&k==='W')build.vessel.D=v;afterBuildChange();});
// Strata
$('#addMat').innerHTML=matOptions('sheetmoss');
$('#addLayer').addEventListener('click',()=>{const m=$('#addMat').value;build.layers.push({id:uid++,mat:m,th:MAT[m].fixed??(MAT[m].role==='top'?1:2)});afterBuildChange();toast(`Added ${MAT[m].short.toLowerCase()} on top`);});
$('#strata').addEventListener('change',e=>{const li=e.target.closest('.stratum');if(!li)return;const l=build.layers.find(x=>x.id==li.dataset.id);
  if(e.target.tagName==='SELECT'){l.mat=e.target.value;if(MAT[l.mat].fixed)l.th=MAT[l.mat].fixed;else if(l.th<0.5)l.th=2;}else l.th=clamp(+e.target.value||0.5,0.5,25);afterBuildChange();});
$('#strata').addEventListener('click',e=>{const b=e.target.closest('button[data-op]');if(!b)return;const li=b.closest('.stratum');const i=build.layers.findIndex(x=>x.id==li.dataset.id);const L=build.layers;
  if(b.dataset.op==='up'&&i<L.length-1)[L[i],L[i+1]]=[L[i+1],L[i]];if(b.dataset.op==='down'&&i>0)[L[i],L[i-1]]=[L[i-1],L[i]];if(b.dataset.op==='del'&&L.length>1)L.splice(i,1);afterBuildChange();});
$('#grade').addEventListener('input',e=>{build.grade=+e.target.value;$('#gradeOut').textContent=(build.grade>0?'+':'')+build.grade.toFixed(1)+' cm';recompute();clampItems();});
$('#grade').addEventListener('change',()=>afterBuildChange());
// Care
$('#sprayMl').textContent=MODEL.sprayMl;$('#fanAch').textContent=MODEL.fanAch;
for(let h=0;h<24;h++)$('#onHour').insertAdjacentHTML('beforeend',`<option value="${h}">${String(h).padStart(2,'0')}:00</option>`);
$('#lid').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;build.care.lid=b.dataset.v;afterBuildChange();toast(`Lid ${LIDS[b.dataset.v].label}`);});
$('#fan').addEventListener('change',e=>{build.care.fan=e.target.checked;renderCare();save();});
$('#crew').addEventListener('change',e=>{build.care.crew=e.target.checked;renderCare();renderManifest();save();});
for(const[id,k]of[['#lightW','lightW'],['#photo','photo'],['#roomT','roomT'],['#roomRH','roomRH']]){$(id).addEventListener('input',e=>{build.care[k]=+e.target.value;renderCare();});$(id).addEventListener('change',()=>{renderManifest();renderCompat();save();});}
$('#onHour').addEventListener('change',e=>{build.care.onHour=+e.target.value;renderCare();renderManifest();save();});
$('#mist').addEventListener('click',()=>{const n=+$('#sprays').value,mL=mist(n);fx.mist=performance.now()/1000;toast(`Misted ${n} sprays · ${mL.toFixed(0)} mL`);});
$('#pour').addEventListener('click',()=>{const mL=clamp(+$('#pourMl').value||0,0,2000);const took=addWater(mL/1000)*1000;if(took>=0.5){fx.pour=performance.now()/1000;fx.pourX=0.3+Math.random()*0.4;}toast(took>=mL-0.5?`Poured ${f0(mL)} mL into the substrate`:took<0.5?'No water added: substrate and reservoir are full':`Only ${f0(took)} of ${f0(mL)} mL fitted: substrate and reservoir are full`);});
// Sim controls
function setPlay(p){playing=p;const b=$('#play');b.innerHTML=p?ICON.pause:ICON.play;b.setAttribute('aria-label',p?'Pause simulation':'Resume simulation');}
$('#play').addEventListener('click',()=>setPlay(!playing));
$('#speed').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;speed=+b.dataset.v;document.querySelectorAll('#speed button').forEach(x=>x.setAttribute('aria-pressed',x===b));});
$('#ff').addEventListener('click',()=>{for(let i=0;i<1440;i++)stepMinute();renderCompat();toast('Advanced 24 h');});
$('#resetEnv').addEventListener('click',()=>{resetEnv();renderCompat();toast('Climate reset and re-equilibrated over 32 h');});
$('#tplLoad').addEventListener('click',e=>arm(e.currentTarget,'Replace build?',()=>{loadTemplate($('#tplSel').value);updateHint();toast('Template loaded');}));
$('#clearItems').addEventListener('click',e=>{if(!build.items.length)return;arm(e.currentTarget,'Confirm clear',()=>{build.items=[];selected=null;afterItemsChange();toast('Specimens cleared');});});
$('#buildName').addEventListener('input',e=>{build.name=e.target.value;renderManifest();save();});
// Centimetre grid
function setGrid(on){showGrid=on;$('#grid').setAttribute('aria-pressed',on);try{localStorage.setItem(GRID,on?'1':'');}catch(e){}}
$('#grid').addEventListener('click',()=>setGrid(!showGrid));
try{setGrid(localStorage.getItem(GRID)==='1');}catch(e){}
// Tabs
document.querySelectorAll('.tabs button').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('.tabs button').forEach(x=>x.setAttribute('aria-selected',x===b));$('#palFlora').hidden=b.id!=='tabFlora';$('#palHard').hidden=b.id!=='tabHard';filterPalette();}));
$('#find').addEventListener('input',filterPalette);
$('#groups').addEventListener('click',e=>{const b=e.target.closest('button');if(b){group=b.dataset.g;filterPalette();}});
// Manifest copy
$('#copyMan').addEventListener('click',()=>{const txt=$('#manifest').textContent;const sel=()=>{const r=document.createRange();r.selectNodeContents($('#manifest'));const s_=getSelection();s_.removeAllRanges();s_.addRange(r);toast('Manifest selected. Press Ctrl+C or ⌘C to copy');};
  try{navigator.clipboard.writeText(txt).then(()=>toast('Manifest copied'),sel);}catch(err){sel();}});
// Theme
const onTheme=()=>{readTokens();Object.keys(patCache).forEach(k=>delete patCache[k]);redrawThumbs();chartDirty=true;};
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change',onTheme);
new MutationObserver(onTheme).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme','class']});
new ResizeObserver(()=>{sizeCanvas();chartDirty=true;}).observe(cv.parentElement);

/* ============ Boot ============ */
readTokens();buildTiles();
if(restore()){recompute();resetEnv();}else{build=null;loadTemplate('tropical');}
renderPalette();renderAll();updateHint();setPlay(true);sizeCanvas();
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{readTokens();chartDirty=true;});
let last=performance.now(),acc=0,lastUI=0;
function frame(now){const dt=Math.min(0.25,(now-last)/1000);last=now;
  if(playing){acc+=dt*speed;let n=0;while(acc>=1&&n<1500){stepMinute();acc-=1;n++;}if(n>=1500)acc=0;}
  draw(now);if(now-lastUI>250){updateLive();lastUI=now;if(Math.floor(now/1500)!==Math.floor((now-260)/1500))renderCompat();}
  requestAnimationFrame(frame);}
requestAnimationFrame(frame);
