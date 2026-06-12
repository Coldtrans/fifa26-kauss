
const D = window.FIFA_DATA;
const LS_KEY = 'fifa26_prediction_state_v1';
const colors = ['#61d394','#5cc8ff','#ffd166','#ff6b6b','#c792ea'];
let state = loadState();

function defaultState(){
  return { initialPoints:{}, matchResults:{}, groupPlaces:{}, playoffStages:{}, history:[] };
}
function loadState(){
  try { return {...defaultState(), ...(JSON.parse(localStorage.getItem(LS_KEY))||{})}; } catch(e){ return defaultState(); }
}
function saveState(){ localStorage.setItem(LS_KEY, JSON.stringify(state)); }
function fmt(n){ return Number.isInteger(n) ? String(n) : (Math.round(n*10)/10).toFixed(1).replace('.0',''); }
function outcome(a,b){ if(a===''||b===''||a==null||b==null) return null; a=Number(a); b=Number(b); return a>b?'home':a<b?'away':'draw'; }
function parseNum(v){ if(v === '' || v === null || v === undefined) return null; const n=Number(v); return Number.isFinite(n)?n:null; }
function predictionOutcome(p){ return outcome(p.home,p.away); }
function actualFor(match){ return state.matchResults[match.id] || {home:'',away:''}; }
function getMatchPoints(match, participant){
  const a = actualFor(match); const ah=parseNum(a.home), aw=parseNum(a.away);
  if(ah===null || aw===null) return {total:0, goals:0, outcome:0, active:false};
  const p=match.predictions[participant];
  const goals = (Number(p.home)===ah?1:0) + (Number(p.away)===aw?1:0);
  const ao=outcome(ah,aw); const po=predictionOutcome(p);
  const outPts = ao===po ? Number(match.odds[ao]||0) : 0;
  return {total:goals+outPts, goals, outcome:outPts, active:true};
}
function getGroupPoints(participant){
  let total=0;
  D.groups.forEach(g=>g.teams.forEach(t=>{
    const actual=state.groupPlaces[t.team];
    if(actual && Number(actual)===Number(t.predictions[participant])) total += 1.5;
  }));
  return total;
}
function getPlayoffPoints(participant){
  let total=0;
  D.playoff.forEach(row=>{
    const actual=state.playoffStages[row.team];
    const pred=row.predictions[participant];
    if(actual && pred.stage===actual) total += Number(pred.points||0);
  });
  return total;
}
function getInitialPoints(participant){ return Number(state.initialPoints[participant]||0); }
function getMatchTotal(participant){ return D.matches.reduce((s,m)=>s+getMatchPoints(m,participant).total,0); }
function totals(){
  return D.participants.map((p,i)=>{
    const initial=getInitialPoints(p), matches=getMatchTotal(p), groups=getGroupPoints(p), playoff=getPlayoffPoints(p);
    return {name:p, color:colors[i], initial, matches, groups, playoff, total:initial+matches+groups+playoff};
  }).sort((a,b)=>b.total-a.total);
}
function renderAll(){ renderScoreboard(); renderChart(); renderInitial(); renderMatches(); renderGroups(); renderPlayoff(); }
function renderScoreboard(){
  const t=totals();
  const cards=document.getElementById('scoreCards'); cards.innerHTML='';
  t.forEach((x,idx)=>{
    const div=document.createElement('div'); div.className='score-card';
    div.className=`score-card rank-${idx+1}`;
    div.innerHTML=`<div class="rank">${idx+1}. vieta</div><h3>${x.name}</h3><div class="points">${fmt(x.total)}</div>`;
    cards.appendChild(div);
  });
  const table=document.getElementById('leaderboard');
  table.innerHTML = `<thead><tr><th>Vieta</th><th>Dalībnieks</th><th class="num">Kopā</th><th class="num">Sākotnējās</th><th class="num">Spēles</th><th class="num">Grupu vietas</th><th class="num">Valstu prognozes</th></tr></thead><tbody>`+
    t.map((x,i)=>`<tr><td>${i+1}</td><td><span class="dot" style="background:${x.color}"></span> ${x.name}</td><td class="num"><b>${fmt(x.total)}</b></td><td class="num">${fmt(x.initial)}</td><td class="num">${fmt(x.matches)}</td><td class="num">${fmt(x.groups)}</td><td class="num">${fmt(x.playoff)}</td></tr>`).join('')+'</tbody>';
}
function renderInitial(){
  const el=document.getElementById('initial');
  el.innerHTML=`<div class="panel"><div class="subhead"><div><p class="eyebrow">Pirms turnīra</p><h2>Sākotnējās prognozes</h2></div></div><div class="split"><div class="table-wrap"><table class="small-table"><thead><tr><th>Vieta</th>${D.participants.map(p=>`<th>${p}</th>`).join('')}</tr></thead><tbody>${D.initial.map(r=>`<tr><td>${r.place}</td>${D.participants.map(p=>`<td>${r[p]||''}</td>`).join('')}</tr>`).join('')}</tbody></table></div><div class="initial-card"><h3>Manuālie punkti</h3><p class="hint">Šeit ievadi punktus par valstu prognozēm. Tālāk viss tiek pieskaitīts kopvērtējumam.</p>${D.participants.map(p=>`<label class="points-label">${p}<input class="points-input" type="number" step="0.5" value="${state.initialPoints[p]||''}" data-initial="${p}" placeholder="0"></label>`).join('')}</div></div></div>`;
  el.querySelectorAll('[data-initial]').forEach(inp=>inp.addEventListener('input',e=>{ state.initialPoints[e.target.dataset.initial]=e.target.value; saveState(); renderScoreboard(); renderChart(); }));
}
function minoritySet(match){
  const counts={home:0,draw:0,away:0};
  D.participants.forEach(p=>{ const o=predictionOutcome(match.predictions[p]); if(o) counts[o]++; });
  const max=Math.max(...Object.values(counts));
  const majority=Object.keys(counts).filter(k=>counts[k]===max);
  const result={};
  D.participants.forEach(p=>{ const o=predictionOutcome(match.predictions[p]); result[p]=!majority.includes(o); });
  return result;
}
function getMatchGroupName(match){
  const group = D.groups.find(g=>{
    const teams = g.teams.map(t=>t.team);
    return teams.includes(match.home) && teams.includes(match.away);
  });
  return group ? group.name : 'Citas spēles';
}
function renderMatchCard(match){
  const actual=actualFor(match); const min=minoritySet(match);
  const card=document.createElement('article'); card.className='match-card';
  card.innerHTML=`<div class="match-title"><span>#${match.index} ${match.home} – ${match.away}</span><div class="odds"><span>1: ${fmt(match.odds.home)}</span><span>X: ${fmt(match.odds.draw)}</span><span>2: ${fmt(match.odds.away)}</span></div></div>
    <div class="actual-row"><span class="team-name">${match.home}</span><input type="number" min="0" data-match="${match.id}" data-side="home" value="${actual.home??''}" placeholder="0"><span>:</span><input type="number" min="0" data-match="${match.id}" data-side="away" value="${actual.away??''}" placeholder="0"><span class="team-name away">${match.away}</span></div>
    <div class="pred-list">${D.participants.map(p=>{
      const pred=match.predictions[p]; const pts=getMatchPoints(match,p); const ah=parseNum(actual.home), aw=parseNum(actual.away);
      const hOk=ah!==null && Number(pred.home)===ah; const aOk=aw!==null && Number(pred.away)===aw;
      return `<div class="pred-row ${min[p]?'minority':''}"><span class="participant">${p}</span><span class="pred-score"><span class="${hOk?'goal-ok':''}">${pred.home}</span> : <span class="${aOk?'goal-ok':''}">${pred.away}</span></span><span class="earned">${pts.active?fmt(pts.total):'–'}</span></div>`;
    }).join('')}</div>`;
  return card;
}
function renderMatches(){
  const el=document.getElementById('matches');
  const openGroups=[...el.querySelectorAll('.match-group[open] summary span:first-child')].map(x=>x.textContent);
  el.innerHTML=`<div class="panel"><div class="subhead"><div><p class="eyebrow">72 spēles</p><h2>Apakšgrupu spēles</h2></div><div class="pill">Spēles ir paslēptas pa grupām. Klikšķis uz grupas, un haoss atveras kontrolēti.</div></div><div class="match-groups" id="matchGroups"></div></div>`;
  const wrap=el.querySelector('#matchGroups');
  D.groups.forEach(group=>{
    const groupMatches = D.matches.filter(match=>getMatchGroupName(match)===group.name);
    const details=document.createElement('details'); details.className='match-group';
    if(openGroups.includes(group.name)) details.open = true;
    details.innerHTML=`<summary><span>${group.name}</span><span class="group-count">${groupMatches.length} spēles</span></summary><div class="match-grid"></div>`;
    const grid=details.querySelector('.match-grid');
    groupMatches.forEach(match=>grid.appendChild(renderMatchCard(match)));
    wrap.appendChild(details);
  });
  const other = D.matches.filter(match=>getMatchGroupName(match)==='Citas spēles');
  if(other.length){
    const details=document.createElement('details'); details.className='match-group';
    if(openGroups.includes('Citas spēles')) details.open = true;
    details.innerHTML=`<summary><span>Citas spēles</span><span class="group-count">${other.length} spēles</span></summary><div class="match-grid"></div>`;
    const grid=details.querySelector('.match-grid');
    other.forEach(match=>grid.appendChild(renderMatchCard(match)));
    wrap.appendChild(details);
  }
  el.querySelectorAll('[data-match]').forEach(inp=>inp.addEventListener('input',e=>{
    const id=e.target.dataset.match, side=e.target.dataset.side;
    state.matchResults[id]=state.matchResults[id]||{home:'',away:''}; state.matchResults[id][side]=e.target.value;
    saveState(); renderScoreboard(); renderMatches(); renderChart();
  }));
}
function renderGroups(){
  const el=document.getElementById('groups');
  el.innerHTML=`<div class="panel"><div class="subhead"><div><p class="eyebrow">Grupu tabulas</p><h2>Prognozētās vietas grupās</h2></div><div class="pill">Pareiza vieta = 1,5 punkti</div></div><div class="group-wrap" id="groupWrap"></div></div>`;
  const wrap=el.querySelector('#groupWrap');
  D.groups.forEach(group=>{
    const card=document.createElement('article'); card.className='group-card';
    card.innerHTML=`<h3>${group.name}</h3><div class="team-row header"><div>Valsts</div><div>Pareizā</div>${D.participants.map(p=>`<div class="cell participant-cell">${p}</div>`).join('')}</div>`+
      group.teams.map(t=>`<div class="team-row"><div class="team-name">${t.team}</div><div><select data-group-place="${t.team}"><option value="">–</option><option value="1">1</option><option value="2">2</option><option value="3">3</option><option value="4">4</option></select></div>${D.participants.map(p=>{ const pred=t.predictions[p]; const actual=state.groupPlaces[t.team]; const ok=actual && Number(actual)===Number(pred); const shown=actual ? (ok?'1,5':'0') : pred; return `<div class="cell participant-cell place-${pred} ${ok?'ok':(actual?'zero':'')}">${shown}</div>`; }).join('')}</div>`).join('')+
      `<div class="team-row header group-points-row"><div>Punkti grupā</div><div></div>${D.participants.map(p=>`<div class="cell">${fmt(group.teams.reduce((s,t)=>s+(state.groupPlaces[t.team]&&Number(state.groupPlaces[t.team])===Number(t.predictions[p])?1.5:0),0))}</div>`).join('')}</div>`;
    wrap.appendChild(card);
  });
  el.querySelectorAll('[data-group-place]').forEach(sel=>{ sel.value=state.groupPlaces[sel.dataset.groupPlace]||''; sel.addEventListener('change',e=>{ state.groupPlaces[e.target.dataset.groupPlace]=e.target.value; saveState(); renderScoreboard(); renderGroups(); renderChart(); }); });
}
function renderPlayoff(){
  const el=document.getElementById('playoff');
  const options='<option value="">–</option>'+D.stages.map(s=>`<option value="${s}">${s}</option>`).join('');
  el.innerHTML=`<div class="panel"><div class="subhead"><div><p class="eyebrow">Valstu prognozes</p><h2>Valstu prognozes</h2></div><div class="pill">Punkti pēc katra dalībnieka valstu prognožu tabulas</div></div><div class="table-wrap"><table class="stage-table"><thead><tr><th>Valsts</th><th>Pareizā stadija</th>${D.participants.map(p=>`<th>${p}</th>`).join('')}</tr></thead><tbody>${D.playoff.map(row=>`<tr><td><b>${row.team}</b></td><td><select data-stage="${row.team}">${options}</select></td>${D.participants.map(p=>{ const pred=row.predictions[p]; const ok=state.playoffStages[row.team] && state.playoffStages[row.team]===pred.stage; return `<td class="${ok?'ok':''}">${pred.stage}<br><small>${fmt(pred.points)} p.</small>${state.playoffStages[row.team]?`<br><b>${ok?fmt(pred.points):'0'}</b>`:''}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div></div>`;
  el.querySelectorAll('[data-stage]').forEach(sel=>{ sel.value=state.playoffStages[sel.dataset.stage]||''; sel.addEventListener('change',e=>{ state.playoffStages[e.target.dataset.stage]=e.target.value; saveState(); renderScoreboard(); renderPlayoff(); renderChart(); }); });
}
function snapshotToday(){
  const date=new Date().toISOString().slice(0,10);
  const scores={}; totals().forEach(x=>scores[x.name]=x.total);
  const idx=state.history.findIndex(h=>h.date===date);
  if(idx>=0) state.history[idx]={date,scores}; else state.history.push({date,scores});
  state.history.sort((a,b)=>a.date.localeCompare(b.date)); saveState(); renderChart(); renderScoreboard();
}
function renderChart(){
  const el=document.getElementById('progressChart');
  const last=document.getElementById('lastSaved');
  if(!state.history || !state.history.length){ el.innerHTML='<div class="empty">Vēl nav progresa vēstures. Ievadi rezultātus un nospied “Saglabāt šodienas progresu”.</div>'; last.textContent='Nav saglabāta progresa'; return; }
  last.textContent='Pēdējais progress: '+state.history[state.history.length-1].date;
  const w=1000,h=280,pad=42; const dates=state.history.map(x=>x.date);
  const max=Math.max(10,...state.history.flatMap(hh=>D.participants.map(p=>Number(hh.scores[p]||0))));
  const xPos=i=> pad + (dates.length===1?0.5:(i/(dates.length-1)))*(w-pad*2);
  const yPos=v=> h-pad - (Number(v||0)/max)*(h-pad*2);
  const lines=D.participants.map((p,i)=>{
    const pts=state.history.map((hh,j)=>`${xPos(j)},${yPos(hh.scores[p]||0)}`).join(' ');
    return `<polyline points="${pts}" fill="none" stroke="${colors[i]}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`+
      state.history.map((hh,j)=>`<circle cx="${xPos(j)}" cy="${yPos(hh.scores[p]||0)}" r="4" fill="${colors[i]}"><title>${p}: ${fmt(hh.scores[p]||0)} (${hh.date})</title></circle>`).join('');
  }).join('');
  const grid=[0,.25,.5,.75,1].map(t=>{const y=pad+(h-pad*2)*t; const val=Math.round(max*(1-t)); return `<line x1="${pad}" y1="${y}" x2="${w-pad}" y2="${y}" stroke="rgba(255,255,255,.10)"/><text x="8" y="${y+4}" fill="#aebbd0" font-size="12">${val}</text>`;}).join('');
  const labels=dates.map((d,i)=>`<text x="${xPos(i)}" y="${h-12}" text-anchor="middle" fill="#aebbd0" font-size="12">${d.slice(5)}</text>`).join('');
  el.innerHTML=`<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Punktu progress pa dienām">${grid}${lines}${labels}</svg><div class="legend">${D.participants.map((p,i)=>`<span><i class="dot" style="background:${colors[i]}"></i>${p}</span>`).join('')}</div>`;
}
function exportState(){
  const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'});
  const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='fifa26-prognozes-dati.json'; a.click(); URL.revokeObjectURL(a.href);
}
function importState(file){
  const reader=new FileReader(); reader.onload=()=>{ try{ state={...defaultState(),...JSON.parse(reader.result)}; saveState(); renderAll(); }catch(e){ alert('Importa fails nav derīgs JSON. Pat Excel par to noskuma.'); } }; reader.readAsText(file);
}
document.querySelectorAll('.tab').forEach(btn=>btn.addEventListener('click',()=>{ document.querySelectorAll('.tab,.tab-panel').forEach(x=>x.classList.remove('active')); btn.classList.add('active'); document.getElementById(btn.dataset.tab).classList.add('active'); }));
document.getElementById('saveSnapshot').addEventListener('click', snapshotToday);
document.getElementById('exportState').addEventListener('click', exportState);
document.getElementById('importState').addEventListener('change', e=> e.target.files[0] && importState(e.target.files[0]));
document.getElementById('resetState').addEventListener('click',()=>{ if(confirm('Tiešām notīrīt visas ievades šajā pārlūkā?')){ state=defaultState(); saveState(); renderAll(); } });
document.getElementById('clearHistory').addEventListener('click',()=>{ state.history=[]; saveState(); renderChart(); });
renderAll();
