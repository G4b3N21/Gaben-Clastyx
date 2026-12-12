const $=i=>document.getElementById(i),L=localStorage;
const KEY='clastyx_data',CNT='clastyx_changes',BACKUP_AT=10;
const LN=[['top','Top','#4da3ff'],['mid','Middle','#34d399'],['bot','Bottom','#f472b6']];
const LEAGUES=['Stone','Bronze','Silver','Gold','Diamond','Champion'];
const PAL=['#f87171','#4da3ff','#34d399','#facc15','#f472b6','#2dd4bf','#ff8a1f','#9ca3af','#a78bfa'];
const HEX=/^#[0-9a-f]{6}$/i,DATE_RE=/^\d{4}-\d{2}-\d{2}$/;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const p2=n=>String(n).padStart(2,'0');
const iso=d=>d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate());
const today=()=>iso(new Date());
const fmt=n=>String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g,'\u00A0');
const pnum=s=>{const d=String(s==null?'':s).replace(/\D/g,'');return d?Number(d):null};
const fdt=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d).toLocaleDateString('en-US',{month:'short',day:'numeric'})};
const blank=()=>[null,null,null,null,null];
const gk=(n,s)=>norm(n)+(s?'|'+s:'');

/* ---------- data ---------- */
function cleanTeam(a,ids){const r=blank();if(Array.isArray(a))a.slice(0,5).forEach((x,i)=>{r[i]=ids.has(String(x))?String(x):null});return r}
function cleanPl(a){return(Array.isArray(a)?a:[]).filter(x=>x&&x.n).map(x=>({n:String(x.n),p:Math.max(0,Number(x.p)||0)}))}
function cleanWeek(w){
  const o={id:String(w.id||uid()),start:DATE_RE.test(w.start)?w.start:today(),league:LEAGUES.includes(w.league)?w.league:'',
    avail:(Array.isArray(w.avail)?w.avail:[]).map(String),games:[],lanes:{},enemy:{}};
  (Array.isArray(w.games)?w.games:[]).forEach(g=>{
    if(!g||!g.a||!g.b||!g.a.n||!g.b.n)return;
    const r=Math.min(5,Math.max(1,Number(g.r)||1));
    o.games.push({id:String(g.id||uid()),r,a:{n:String(g.a.n),s:String(g.a.s||'')},b:{n:String(g.b.n),s:String(g.b.s||'')},
      fa:Math.min(3,Math.max(0,Number(g.fa)||0)),fb:Math.min(3,Math.max(0,Number(g.fb)||0))});
  });
  if(w.lanes&&typeof w.lanes==='object')Object.keys(w.lanes).forEach(r=>{
    const m={};Object.keys(w.lanes[r]||{}).forEach(id=>{if(['top','mid','bot'].includes(w.lanes[r][id]))m[id]=w.lanes[r][id]});o.lanes[r]=m});
  if(w.enemy&&typeof w.enemy==='object')Object.keys(w.enemy).forEach(r=>{
    const e=w.enemy[r]||{};
    o.enemy[r]={opp:e.opp&&e.opp.n?{n:String(e.opp.n),s:String(e.opp.s||'')}:null,top:cleanPl(e.top),mid:cleanPl(e.mid),bot:cleanPl(e.bot)};
  });
  return o;
}
function normalize(d){
  const o={my:{name:'',srv:''},heroes:[],factions:{},members:[],weeks:[],cur:null};
  if(!d||typeof d!=='object')d={};
  if(d.my)o.my={name:String(d.my.name||''),srv:String(d.my.srv||'')};
  o.heroes=(Array.isArray(d.heroes)?d.heroes:[]).filter(h=>h&&h.name).map(h=>({id:String(h.id||uid()),name:String(h.name),faction:String(h.faction||'')}));
  const ids=new Set(o.heroes.map(h=>h.id));
  if(d.factions&&typeof d.factions==='object')Object.keys(d.factions).forEach(k=>{o.factions[k]=HEX.test(d.factions[k])?d.factions[k]:PAL[0]});
  o.heroes.forEach(h=>{if(h.faction&&!o.factions[h.faction])o.factions[h.faction]=PAL[Object.keys(o.factions).length%PAL.length]});
  o.members=(Array.isArray(d.members)?d.members:[]).filter(m=>m&&m.name).map(m=>({id:String(m.id||uid()),name:String(m.name),
    atk:Math.max(0,Number(m.atk)||0),def:Math.max(0,Number(m.def)||0),note:String(m.note||''),at:cleanTeam(m.at,ids),dt:cleanTeam(m.dt,ids)}));
  o.weeks=(Array.isArray(d.weeks)?d.weeks:[]).filter(w=>w&&typeof w==='object').map(cleanWeek);
  o.cur=d.cur?String(d.cur):null;
  return o;
}
function blankWeek(prev){
  const w={id:uid(),start:today(),league:prev?prev.league:'',avail:[],games:[],lanes:{},enemy:{}};
  if(prev)for(let r=5;r>=1;r--){const a=prev.lanes[r];if(a&&Object.keys(a).length){w.lanes['1']=Object.assign({},a);break}}
  return w;
}
let S;try{S=normalize(JSON.parse(L.getItem(KEY)))}catch(e){S=normalize(null)}
function ensureWeek(){
  if(!S.weeks.length)S.weeks.push(blankWeek(null));
  if(!S.weeks.find(w=>w.id===S.cur))S.cur=S.weeks.slice().sort((a,b)=>b.start.localeCompare(a.start))[0].id;
}
ensureWeek();
const W=()=>S.weeks.find(w=>w.id===S.cur);
const save=()=>L.setItem(KEY,JSON.stringify(S));
const H=id=>S.heroes.find(h=>h.id===id);
const hn=id=>{const h=H(id);return h?h.name:'?'};
const isMe=(n,s)=>S.my.name&&norm(n)===norm(S.my.name)&&(!S.my.srv||!s||String(s)===String(S.my.srv));

/* ---------- backup counter, undo ---------- */
function bump(){L.setItem(CNT,(+L.getItem(CNT)||0)+1)}
function banner(){const n=+L.getItem(CNT)||0,b=$('banner');if(n>=BACKUP_AT){b.style.display='block';b.textContent=n+' changes since your last backup. Time to export! (⚙ → Export)'}else b.style.display='none'}
let undoSnap=null,tt=null;
const snap=()=>JSON.stringify(S);
function toast(msg,s,ms){undoSnap=s||null;$('tmsg').textContent=msg;$('tundo').style.display=s?'block':'none';$('toast').classList.add('on');clearTimeout(tt);tt=setTimeout(()=>{$('toast').classList.remove('on');undoSnap=null},ms||7000)}
$('tundo').onclick=()=>{if(undoSnap){try{S=normalize(JSON.parse(undoSnap));ensureWeek();save();draw()}catch(e){}}$('toast').classList.remove('on');undoSnap=null};
function commit(){bump();save();draw()}

/* ---------- calculations ---------- */
function oppOf(w,r){
  const g=w.games.find(x=>x.r===r&&(isMe(x.a.n,x.a.s)||isMe(x.b.n,x.b.s)));
  if(g)return isMe(g.a.n,g.a.s)?g.b:g.a;
  const e=w.enemy[r];return e&&e.opp?e.opp:null;
}
function standings(w){
  const m=new Map();
  const get=x=>{const k=gk(x.n,x.s);let o=m.get(k);if(!o){o={n:x.n,s:x.s,pts:0,w:0,d:0,l:0,fd:0,me:isMe(x.n,x.s)};m.set(k,o)}if(x.s&&!o.s)o.s=x.s;return o};
  w.games.forEach(G=>{const a=get(G.a),b=get(G.b);a.fd+=G.fa-G.fb;b.fd+=G.fb-G.fa;
    if(G.fa>G.fb){a.pts+=3;a.w++;b.l++}else if(G.fa<G.fb){b.pts+=3;b.w++;a.l++}else{a.pts++;b.pts++;a.d++;b.d++}});
  return[...m.values()].sort((x,y)=>y.pts-x.pts||y.fd-x.fd||x.n.localeCompare(y.n));
}
const sum=(a,f)=>a.reduce((s,x)=>s+f(x),0);
const pc=x=>(x>=1?'+':'')+Math.round((x-1)*100)+'%';

/* ---------- tabs, draw ---------- */
let tab='week',rnd=1,sortK='atk';
const Q={members:'',guilds:'',heroes:''},PH={members:'Search members…',guilds:'Search guilds…',heroes:'Search hero or faction…'};
const open=new Set();
function setTab(t){
  tab=t;
  document.querySelectorAll('#tabs .tab').forEach(b=>b.classList.toggle('on',b.dataset.t===t));
  $('q').style.display=PH[t]?'block':'none';$('q').placeholder=PH[t]||'';$('q').value=Q[t]||'';
  draw();
}
document.querySelectorAll('#tabs .tab').forEach(b=>b.onclick=()=>setTab(b.dataset.t));
$('q').oninput=()=>{Q[tab]=$('q').value;draw()};
function draw(){
  banner();
  ({week:drawWeek,lanes:drawLanes,members:drawMembers,guilds:drawGuilds,heroes:drawHeroes})[tab]();
  const f=$('fab');
  const lab={week:'Paste results',lanes:'Paste lanes',members:'+ Member',heroes:'+ Hero'}[tab];
  f.style.display=lab?'block':'none';f.textContent=lab||'';
}
$('fab').onclick=()=>{
  if(tab==='week'||tab==='lanes')openPaste('round');
  else if(tab==='members')openMb(null);else if(tab==='heroes')openHero(null);
};

/* ---------- Week ---------- */
function drawWeek(){
  const w=W(),st=standings(w),facs=Object.keys(S.factions).sort();
  let h=`<div class="card"><div class="eh"><b>Week of ${fdt(w.start)}</b><button class="sm" data-a="weeks">Weeks</button><button class="sm" data-a="editweek">Edit</button></div>
  <div class="lbl" style="margin-top:10px">League</div><div class="chips">${LEAGUES.map(l=>`<button class="chip ${w.league===l?'on':''}" data-a="league" data-v="${l}">${l}</button>`).join('')}</div>
  <div class="lbl">Available factions (none selected = all allowed)</div>
  ${facs.length?`<div class="chips">${facs.map(f=>`<button class="chip ${w.avail.includes(f)?'on':''}" data-a="avail" data-v="${esc(f)}"><i class="dot" style="background:${S.factions[f]}"></i>${esc(f)}</button>`).join('')}</div>`:'<p class="hint">Add heroes with factions in the Heroes tab first.</p>'}</div>`;
  h+='<div class="sec">Standings</div>';
  if(st.length){
    h+='<div class="card" style="padding:6px 10px"><div class="st h"><span></span><span>Guild</span><span>Pts</span><span>W-D-L</span><span>Flags</span></div>'+
      st.map((x,i)=>`<div class="st ${x.me?'me':''}"><span>${i+1}</span><span class="nm">${esc(x.n)}${x.s?' <small>'+esc(x.s)+'</small>':''}</span><span>${x.pts}</span><span>${x.w}-${x.d}-${x.l}</span><span>${x.fd>0?'+':''}${x.fd}</span></div>`).join('')+'</div>';
  }else h+='<div class="msg" style="margin:10px 0">No games yet. Use Paste results or + Game.</div>';
  if(!S.my.name)h+='<p class="hint">Set your guild name in ⚙ so the app knows which guild is yours.</p>';
  for(let r=1;r<=5;r++){
    const o=oppOf(w,r),gs=w.games.filter(g=>g.r===r);
    h+=`<div class="sec"><span>Round ${r}${o?' · vs '+esc(o.n):''}</span><button class="sm" data-a="addgame" data-r="${r}">+ Game</button></div>`;
    h+=gs.map(g=>`<div class="gr" data-a="editgame" data-id="${esc(g.id)}"><span class="${isMe(g.a.n,g.a.s)?'me':''}">${esc(g.a.n)}${g.a.s?' <small>'+esc(g.a.s)+'</small>':''}</span><b>${g.fa} : ${g.fb}</b><span class="${isMe(g.b.n,g.b.s)?'me':''}">${esc(g.b.n)}${g.b.s?' <small>'+esc(g.b.s)+'</small>':''}</span></div>`).join('');
  }
  $('main').innerHTML=h;
}

/* ---------- Lanes ---------- */
function drawLanes(){
  const w=W(),as=w.lanes[rnd]||{},en=w.enemy[rnd]||{},o=oppOf(w,rnd);
  const key=sortK;
  let h=`<div class="chips">${[1,2,3,4,5].map(r=>`<button class="chip ${r===rnd?'on':''}" data-a="round" data-r="${r}">Round ${r}</button>`).join('')}</div>
  <div class="eh" style="margin-bottom:10px"><span class="hint" style="flex:1;margin:0">${o?'Opponent: <b>'+esc(o.n)+'</b>'+(o.s?' · '+esc(o.s):''):'Opponent unknown yet'}</span>
  <button class="sm" data-a="sort">Sort: ${key==='atk'?'Attack':'Defense'} ↑</button></div>`;
  if(rnd>1&&!Object.keys(as).length&&w.lanes[rnd-1]&&Object.keys(w.lanes[rnd-1]).length)h+=`<button class="btn" data-a="copyprev" style="margin:0 0 12px">Copy lanes from round ${rnd-1}</button>`;
  const tot={a:0,d:0},ls=LN.map(([k,name,c])=>{
    const ms=S.members.filter(m=>as[m.id]===k).sort((a,b)=>a[key]-b[key]||a.name.localeCompare(b.name));
    const sa=sum(ms,m=>m.atk),sd=sum(ms,m=>m.def);tot.a+=sa;tot.d+=sd;return{k,name,c,ms,sa,sd}});
  ls.forEach(l=>{
    const e=(en[l.k]||[]).slice().sort((a,b)=>a.p-b.p),n=l.ms.length;
    const ea=e.length?sum(e,x=>x.p)/e.length:0;
    let rt='';
    if(n&&ea)rt=`<div class="rt">Your avg vs their avg: A ${pc(l.sa/n/ea)} · D ${pc(l.sd/n/ea)}</div>`;
    h+=`<div class="ln" style="--c:${l.c}"><div class="lh"><b>${l.name} · ${n}</b><span>A Σ ${fmt(l.sa)}${n?' · avg '+fmt(l.sa/n):''}<br>D Σ ${fmt(l.sd)}${n?' · avg '+fmt(l.sd/n):''}</span></div>
    <div class="${e.length?'two':'one'}"><div class="col"><h4>YOURS</h4>${n?l.ms.map(m=>`<div class="pr" data-a="assign" data-id="${esc(m.id)}"><b>${esc(m.name)}</b><em>A ${fmt(m.atk)} · D ${fmt(m.def)}</em></div>`).join(''):'<div class="hint">Empty</div>'}</div>
    ${e.length?`<div class="col"><h4>ENEMY · ${e.length} · avg ${fmt(ea)}</h4>${e.map(x=>`<div class="pr en"><b>${esc(x.n)}</b><em>${fmt(x.p)}</em></div>`).join('')}</div>`:''}</div>${rt}
    <div style="margin-top:8px"><button class="sm" data-a="enemy" data-l="${l.k}">${e.length?'Edit':'Add'} enemy</button></div></div>`;
  });
  const sh=(v,t)=>t?Math.round(v/t*100)+'%':'–';
  h+=`<div class="card"><div class="lbl" style="margin:0 0 4px">Balance (share of total)</div><div class="hint" style="margin:0">Attack: ${ls.map(l=>l.name+' '+sh(l.sa,tot.a)).join(' · ')}<br>Defense: ${ls.map(l=>l.name+' '+sh(l.sd,tot.d)).join(' · ')}</div></div>`;
  const un=S.members.filter(m=>!as[m.id]).sort((a,b)=>b[key]-a[key]);
  h+=`<div class="sec">Unassigned · ${un.length}</div>`+(un.length?un.map(m=>`<div class="mr" data-a="assign" data-id="${esc(m.id)}"><div class="hm"><b>${esc(m.name)}</b><small>A ${fmt(m.atk)} · D ${fmt(m.def)}</small></div></div>`).join(''):'<div class="msg" style="margin:8px 0">Everyone is assigned.</div>');
  $('main').innerHTML=h;
}

/* ---------- Members ---------- */
function drawMembers(){
  const q=norm(Q.members);
  const list=S.members.filter(m=>!q||norm(m.name+' '+m.note).includes(q)).sort((a,b)=>b.atk-a.atk||a.name.localeCompare(b.name));
  let h=`<div class="eh" style="margin-bottom:10px"><span class="hint" style="flex:1;margin:0">${S.members.length} / 30 members</span><button class="sm" data-a="pastemem">Paste members</button></div>`;
  h+=list.length?list.map(m=>`<div class="mr" data-a="member" data-id="${esc(m.id)}"><div class="hm"><b>${esc(m.name)}</b><small>A ${fmt(m.atk)} · D ${fmt(m.def)}${m.note?' · '+esc(m.note):''}</small></div>${m.at.some(Boolean)||m.dt.some(Boolean)?'<span class="tag">team</span>':''}</div>`).join('')
    :`<div class="msg">${S.members.length?'No matches.':'No members yet. Tap + Member or Paste members.'}</div>`;
  $('main').innerHTML=h;
}

/* ---------- Guilds ---------- */
function drawGuilds(){
  const q=norm(Q.guilds),m=new Map();
  S.weeks.forEach(w=>w.games.forEach(G=>[G.a,G.b].forEach((x,i)=>{
    if(isMe(x.n,x.s))return;
    const k=gk(x.n,x.s);let o=m.get(k);if(!o){o={k,n:x.n,s:x.s,g:[]};m.set(k,o)}
    o.g.push({w,G,other:i?G.a:G.b,mine:i?G.fb:G.fa,theirs:i?G.fa:G.fb});
  })));
  const list=[...m.values()].filter(o=>!q||norm(o.n+' '+o.s).includes(q)).sort((a,b)=>a.n.localeCompare(b.n));
  $('main').innerHTML=list.length?list.map(o=>{
    const vs=o.g.filter(x=>isMe(x.other.n,x.other.s));
    const wn=vs.filter(x=>x.theirs>x.mine).length,ls=vs.filter(x=>x.theirs<x.mine).length;
    const ex=open.has(o.k);
    const rows=ex?'<div class="gx">'+o.g.slice().sort((a,b)=>b.w.start.localeCompare(a.w.start)||b.G.r-a.G.r).map(x=>{
      const me=isMe(x.other.n,x.other.s);
      return `${fdt(x.w.start)} · R${x.G.r} · <span style="color:${me?'var(--acc)':'inherit'}">${me?'vs you':'vs '+esc(x.other.n)}</span> · ${x.theirs}:${x.mine}`}).join('<br>')+'</div>':'';
    return`<div class="mr" data-a="gexp" data-k="${esc(o.k)}"><div class="hm"><b>${esc(o.n)}${o.s?' · '+esc(o.s):''}</b><small>${vs.length?'Met you '+vs.length+'× · you '+wn+'W '+ls+'L':'Not met yet'} · ${o.g.length} recorded game${o.g.length>1?'s':''}</small></div><span class="tag">${ex?'▾':'▸'}</span></div>${rows}`;
  }).join(''):`<div class="msg">${m.size?'No matches.':'No guilds yet. They appear once you record games.'}</div>`;
}

/* ---------- Heroes ---------- */
const PS={h:{f:'',l:''},p:{f:'',l:''}};
function drawHeroes(){$('main').innerHTML='<div id="hctl"></div><div id="hlist"></div>';drawBrowse('h')}
const allowed=h=>{const a=W().avail;return!a.length||a.includes(h.faction)};
const chip=(pre,k,v,label,on,color)=>`<button class="chip ${on?'on':''}" data-pre="${pre}" data-k="${k}" data-v="${esc(v)}">${color?`<i class="dot" style="background:${color}"></i>`:''}${esc(label)}</button>`;
function drawBrowse(pre){
  const s=PS[pre],q=norm(pre==='h'?Q.heroes:$('pq').value);
  const pool=pre==='p'?S.heroes.filter(allowed):S.heroes;
  const facs=[...new Set(pool.map(h=>h.faction).filter(Boolean))].sort();
  const letters=[...new Set(pool.map(h=>norm(h.name).charAt(0).toUpperCase()).filter(Boolean))].sort();
  $(pre+'ctl').innerHTML=`<div class="chips">${chip(pre,'f','','All',!s.f)}${facs.map(f=>chip(pre,'f',f,f,s.f===f,S.factions[f])).join('')}</div><div class="chips abc">${letters.map(l=>chip(pre,'l',l,l,s.l===l)).join('')}</div>`;
  const list=pool.filter(h=>(!s.f||h.faction===s.f)&&(!s.l||norm(h.name).charAt(0).toUpperCase()===s.l)&&(!q||norm(h.name+' '+h.faction).includes(q))).sort((a,b)=>a.name.localeCompare(b.name));
  const used=pre==='p'&&pk?mc[pk.t]:[];
  $(pre+'list').innerHTML=list.length?list.map(h=>`<div class="hi ${used.includes(h.id)?'used':''}" data-a="hero" data-id="${esc(h.id)}"><i class="dot" style="background:${S.factions[h.faction]||'#6b7280'}"></i><div class="hm"><b>${esc(h.name)}</b></div><small>${esc(h.faction)}</small></div>`).join('')
    :`<div class="msg">${S.heroes.length?(pre==='p'&&W().avail.length?'No heroes from the available factions match.':'No heroes match.'):'No heroes yet. Tap + Hero.'}</div>`;
}
document.addEventListener('click',e=>{
  const c=e.target.closest('.chip[data-pre]');if(!c)return;
  const s=PS[c.dataset.pre],k=c.dataset.k,v=c.dataset.v;
  s[k]=(k==='l'&&s[k]===v)?'':v;drawBrowse(c.dataset.pre);
});
$('pq').oninput=()=>drawBrowse('p');

/* ---------- main click delegate ---------- */
$('main').onclick=e=>{
  const t=e.target.closest('[data-a]');if(!t)return;
  const a=t.dataset.a,w=W();
  if(a==='league'){w.league=w.league===t.dataset.v?'':t.dataset.v;commit()}
  else if(a==='avail'){const f=t.dataset.v,i=w.avail.indexOf(f);i<0?w.avail.push(f):w.avail.splice(i,1);commit()}
  else if(a==='weeks')openWs();
  else if(a==='editweek'){$('we-d').value=w.start;$('we').classList.add('on')}
  else if(a==='addgame')openGm(null,+t.dataset.r);
  else if(a==='editgame')openGm(t.dataset.id);
  else if(a==='round'){rnd=+t.dataset.r;draw()}
  else if(a==='sort'){sortK=sortK==='atk'?'def':'atk';draw()}
  else if(a==='copyprev'){w.lanes[rnd]=Object.assign({},w.lanes[rnd-1]);commit()}
  else if(a==='assign')openLa(t.dataset.id);
  else if(a==='enemy')openEn(t.dataset.l);
  else if(a==='member')openMb(t.dataset.id);
  else if(a==='pastemem')openPaste('members');
  else if(a==='gexp'){const k=t.dataset.k;open.has(k)?open.delete(k):open.add(k);draw()}
  else if(a==='hero')openHero(t.dataset.id);
};

/* ---------- paste ---------- */
let pm='round',pr=1;
function parse(t){
  const lines=t.split(/\r?\n/).map(s=>s.trim()).filter(Boolean),o={games:[],blocks:[],skipped:0};
  const GR=/^(.*?)\s*\((\d+)\)\s*(\d+)\s*:\s*(\d+)\s*(.*?)\s*\((\d+)\)$/,LR=/^(top|middle|mid|bottom|bot)\w*(\s+lane)?$/i,HR=/^(.*?)\s*\((\d+)\)$/;
  let lane=null,g=null;
  lines.forEach(l=>{
    let m=l.match(GR);
    if(m){o.games.push({an:m[1].trim(),as:m[2],fa:Math.min(3,+m[3]),fb:Math.min(3,+m[4]),bn:m[5].trim(),bs:m[6]});return}
    m=l.match(LR);
    if(m){const x=m[1].toLowerCase();lane=x.startsWith('t')?'top':x.startsWith('m')?'mid':'bot';g=null;return}
    const i=l.lastIndexOf('=');
    if(i>0){const p=pnum(l.slice(i+1));if(g&&p!=null)g.players.push({n:l.slice(0,i).trim(),p});else o.skipped++;return}
    m=l.match(HR);
    if(m&&lane){g={lane,name:m[1].trim(),srv:m[2],players:[]};o.blocks.push(g);return}
    o.skipped++;
  });
  return o;
}
function parseMembers(t){
  const R=/^(.+?)\s*=\s*([\d\s.,]+?)\s*[\/|;]\s*([\d\s.,]+)$/,out=[];
  t.split(/\r?\n/).forEach(l=>{const m=l.trim().match(R);if(m){const a=pnum(m[2]),d=pnum(m[3]);if(a!=null&&d!=null)out.push({n:m[1].trim(),a,d})}});
  return out;
}
function openPaste(mode){
  pm=mode;pr=rnd;$('ps-t').value='';$('pv').textContent='';
  $('ps-h').textContent=mode==='round'?'Paste round data':'Paste members';
  $('ps-rw').style.display=mode==='round'?'block':'none';
  $('ps-hint').textContent=mode==='round'?'Paste game lines (Guild (83) 3 : 0 Guild (873)), lane headers (Top Lane) and player lines (name = power). Any part may be missing.':'One member per line: Name = attack / defense';
  drawPsR();$('ps').classList.add('on');
}
function drawPsR(){$('ps-r').innerHTML=[1,2,3,4,5].map(r=>`<button class="chip ${r===pr?'on':''}" data-r="${r}">Round ${r}</button>`).join('')}
$('ps-r').onclick=e=>{const c=e.target.closest('.chip');if(c){pr=+c.dataset.r;drawPsR()}};
$('ps-t').oninput=()=>{
  const t=$('ps-t').value;
  if(pm==='members'){const m=parseMembers(t);$('pv').textContent=m.length+' member line'+(m.length===1?'':'s')+' recognised';return}
  const p=parse(t),ls={top:[],mid:[],bot:[]};
  p.blocks.forEach(b=>ls[b.lane].push(b.name+' ('+b.players.length+')'));
  $('pv').textContent=p.games.length+' game line(s)\n'+LN.map(([k,n])=>n+': '+(ls[k].join(', ')||'–')).join('\n')+(p.skipped?'\n'+p.skipped+' line(s) ignored':'');
};
$('ps-x').onclick=()=>$('ps').classList.remove('on');
$('ps-ok').onclick=()=>{
  const t=$('ps-t').value,s=snap();
  if(pm==='members'){
    const m=parseMembers(t);if(!m.length){alert('No member lines recognised.');return}
    let add=0,upd=0;
    m.forEach(x=>{const e=S.members.find(y=>norm(y.name)===norm(x.n));
      if(e){e.atk=x.a;e.def=x.d;upd++}else{S.members.push({id:uid(),name:x.n,atk:x.a,def:x.d,note:'',at:blank(),dt:blank()});add++}});
    $('ps').classList.remove('on');commit();toast(add+' added, '+upd+' updated'+(S.members.length>30?' · over 30 members!':''),s);return;
  }
  const p=parse(t),w=W(),r=pr;
  if(!p.games.length&&!p.blocks.length){alert('Nothing recognised.');return}
  p.games.forEach(g=>{
    const G={id:uid(),r,a:{n:g.an,s:g.as},b:{n:g.bn,s:g.bs},fa:g.fa,fb:g.fb},ka=gk(G.a.n,G.a.s),kb=gk(G.b.n,G.b.s);
    const i=w.games.findIndex(x=>x.r===r&&((gk(x.a.n,x.a.s)===ka&&gk(x.b.n,x.b.s)===kb)||(gk(x.a.n,x.a.s)===kb&&gk(x.b.n,x.b.s)===ka)));
    if(i>=0){G.id=w.games[i].id;w.games[i]=G}else w.games.push(G);
  });
  const meIn=p.blocks.some(b=>isMe(b.name,b.srv));
  let opp=oppOf(w,r),ass=0,enN=0;const miss=[];
  p.blocks.forEach(b=>{
    if(isMe(b.name,b.srv)){
      if(!w.lanes[r])w.lanes[r]={};
      b.players.forEach(pl=>{const m=S.members.find(x=>norm(x.name)===norm(pl.n));if(m){w.lanes[r][m.id]=b.lane;ass++}else miss.push(pl.n)});return;
    }
    if(!meIn&&!opp)return;
    if(opp&&norm(opp.n)!==norm(b.name))return;
    if(!opp)opp={n:b.name,s:b.srv};
    const e=w.enemy[r]||(w.enemy[r]={opp:null,top:[],mid:[],bot:[]});
    e.opp={n:opp.n,s:opp.s||b.srv};e[b.lane]=b.players.map(x=>({n:x.n,p:x.p}));enN+=b.players.length;
  });
  $('ps').classList.remove('on');commit();
  toast(p.games.length+' games, '+ass+' of yours placed, '+enN+' enemy players'+(miss.length?' · not in Members: '+miss.slice(0,4).join(', ')+(miss.length>4?'…':''):''),s,10000);
};

/* ---------- game editor ---------- */
let gmId=null,gmR=1;
function openGm(id,r){
  const g=id&&W().games.find(x=>x.id===id);gmId=id||null;gmR=g?g.r:(r||1);
  $('gm-h').textContent=g?'Edit game':'New game';
  const known=new Set();S.weeks.forEach(w=>w.games.forEach(x=>{known.add(x.a.n);known.add(x.b.n)}));
  $('dl-g').innerHTML=[...known].map(n=>`<option value="${esc(n)}">`).join('');
  $('gm-an').value=g?g.a.n:S.my.name;$('gm-as').value=g?g.a.s:S.my.srv;$('gm-af').value=g?g.fa:'';
  $('gm-bn').value=g?g.b.n:'';$('gm-bs').value=g?g.b.s:'';$('gm-bf').value=g?g.fb:'';
  $('gm-del').style.display=g?'block':'none';drawGmR();$('gm').classList.add('on');
}
function drawGmR(){$('gm-r').innerHTML=[1,2,3,4,5].map(r=>`<button class="chip ${r===gmR?'on':''}" data-r="${r}">Round ${r}</button>`).join('')}
$('gm-r').onclick=e=>{const c=e.target.closest('.chip');if(c){gmR=+c.dataset.r;drawGmR()}};
$('gm-x').onclick=()=>$('gm').classList.remove('on');
$('gm-ok').onclick=()=>{
  const an=$('gm-an').value.trim(),bn=$('gm-bn').value.trim();
  if(!an||!bn){alert('Enter both guild names.');return}
  const fa=pnum($('gm-af').value),fb=pnum($('gm-bf').value);
  if(fa==null||fb==null||fa>3||fb>3){alert('Flags must be 0–3 for both guilds.');return}
  const G={id:gmId||uid(),r:gmR,a:{n:an,s:$('gm-as').value.trim()},b:{n:bn,s:$('gm-bs').value.trim()},fa,fb},w=W();
  const i=w.games.findIndex(x=>x.id===G.id);if(i>=0)w.games[i]=G;else w.games.push(G);
  $('gm').classList.remove('on');commit();
};
$('gm-del').onclick=()=>{const s=snap(),w=W();w.games=w.games.filter(x=>x.id!==gmId);$('gm').classList.remove('on');commit();toast('Game deleted',s)};

/* ---------- weeks ---------- */
function openWs(){
  $('ws-l').innerHTML=S.weeks.slice().sort((a,b)=>b.start.localeCompare(a.start)).map(w=>`<div class="ti hi" data-id="${esc(w.id)}"><div class="hm"><b>Week of ${fdt(w.start)} ${w.start.slice(0,4)}${w.id===S.cur?' ✓':''}</b><small>${w.league||'no league'} · ${w.games.length} games</small></div></div>`).join('');
  $('ws').classList.add('on');
}
$('ws-l').onclick=e=>{const r=e.target.closest('.hi');if(r){S.cur=r.dataset.id;save();$('ws').classList.remove('on');draw()}};
$('ws-x').onclick=()=>$('ws').classList.remove('on');
$('ws-new').onclick=()=>{const w=blankWeek(W());S.weeks.push(w);S.cur=w.id;bump();save();$('ws').classList.remove('on');rnd=1;draw();toast('New week. Round 1 lanes copied from the last round of the previous week.',null,5000)};
$('we-x').onclick=()=>$('we').classList.remove('on');
$('we-ok').onclick=()=>{const d=$('we-d').value;if(!DATE_RE.test(d)){alert('Pick a date.');return}W().start=d;$('we').classList.remove('on');commit()};
$('we-del').onclick=()=>{
  if(S.weeks.length<2){alert('You need at least one week.');return}
  if(!confirm('Delete this whole week with its games and lanes?'))return;
  const s=snap();S.weeks=S.weeks.filter(w=>w.id!==S.cur);ensureWeek();$('we').classList.remove('on');commit();toast('Week deleted',s);
};

/* ---------- lane assign, enemy ---------- */
let laId=null,enL=null;
function openLa(id){const m=S.members.find(x=>x.id===id);if(!m)return;laId=id;$('la-h').textContent=m.name+' · round '+rnd;$('la').classList.add('on')}
$('la-x').onclick=()=>$('la').classList.remove('on');
$('la').addEventListener('click',e=>{
  const b=e.target.closest('[data-l]');if(!b)return;
  const w=W();if(!w.lanes[rnd])w.lanes[rnd]={};
  if(b.dataset.l)w.lanes[rnd][laId]=b.dataset.l;else delete w.lanes[rnd][laId];
  $('la').classList.remove('on');commit();
});
function openEn(l){
  enL=l;const e=W().enemy[rnd];
  $('en-h').textContent='Enemy · '+LN.find(x=>x[0]===l)[1]+' · round '+rnd;
  $('en-t').value=e&&e[l]?e[l].map(x=>x.n+' = '+x.p).join('\n'):'';$('en').classList.add('on');
}
$('en-x').onclick=()=>$('en').classList.remove('on');
function saveEn(clear){
  const w=W(),e=w.enemy[rnd]||(w.enemy[rnd]={opp:null,top:[],mid:[],bot:[]});
  e[enL]=clear?[]:$('en-t').value.split('\n').map(l=>{const i=l.lastIndexOf('=');if(i<1)return null;const p=pnum(l.slice(i+1));return p==null?null:{n:l.slice(0,i).trim(),p}}).filter(Boolean);
  $('en').classList.remove('on');commit();
}
$('en-ok').onclick=()=>saveEn(false);$('en-clr').onclick=()=>saveEn(true);

/* ---------- member editor + hero picker ---------- */
let mc=null,pk=null;
function openMb(id){
  const m=id&&S.members.find(x=>x.id===id);
  mc={id:id||null,at:m?m.at.slice():blank(),dt:m?m.dt.slice():blank()};
  $('mb-h').textContent=m?'Edit member':'New member';
  $('mb-n').value=m?m.name:'';$('mb-a').value=m?m.atk:'';$('mb-d').value=m?m.def:'';$('mb-note').value=m?m.note:'';
  $('mb-del').style.display=m?'block':'none';drawMbSlots();$('mb').classList.add('on');
}
function drawMbSlots(){
  if(!mc)return;
  ['at','dt'].forEach(t=>{$('mb-'+t).innerHTML=mc[t].map((id,i)=>{
    const h=id&&H(id),bad=h&&!allowed(h);
    return`<button type="button" class="slot ${id?'':'empty'} ${bad?'bad':''}" data-t="${t}" data-i="${i}"><small>${i+1}</small>${h?esc(h.name)+(bad?' (not available)':''):'Tap to pick hero'}</button>`}).join('')});
}
$('mb-at').onclick=$('mb-dt').onclick=e=>{const b=e.target.closest('.slot');if(b)openPk(b.dataset.t,+b.dataset.i)};
$('mb-x').onclick=()=>{$('mb').classList.remove('on');mc=null};
$('mb-ok').onclick=()=>{
  const name=$('mb-n').value.trim();if(!name){alert('Enter a name.');return}
  if(S.members.some(m=>m.id!==mc.id&&norm(m.name)===norm(name))){alert('A member with this name already exists.');return}
  const rec={id:mc.id||uid(),name,atk:pnum($('mb-a').value)||0,def:pnum($('mb-d').value)||0,note:$('mb-note').value.trim(),at:mc.at.slice(),dt:mc.dt.slice()};
  const i=S.members.findIndex(m=>m.id===rec.id);if(i>=0)S.members[i]=rec;else S.members.push(rec);
  $('mb').classList.remove('on');mc=null;commit();
  if(S.members.length>30)toast('Note: more than 30 members',null,3000);
};
$('mb-del').onclick=()=>{
  const s=snap();S.members=S.members.filter(m=>m.id!==mc.id);S.weeks.forEach(w=>Object.keys(w.lanes).forEach(r=>delete w.lanes[r][mc.id]));
  $('mb').classList.remove('on');mc=null;commit();toast('Member deleted',s);
};
function openPk(t,i){pk={t,i};PS.p={f:'',l:''};$('pq').value='';$('pk').classList.add('on');drawPk()}
function drawPk(){
  const a=mc[pk.t],av=W().avail;
  $('pk-t').textContent=(pk.t==='at'?'Attack team':'Defense team')+(av.length?' · only: '+av.join(', '):'');
  $('pk-s').innerHTML=a.map((id,i)=>`<button type="button" class="slot ${i===pk.i?'act':''} ${id?'':'empty'}" data-i="${i}"><small>${i+1}</small>${id?esc(hn(id)):'—'}</button>`).join('');
  drawBrowse('p');
}
$('pk-s').onclick=e=>{const b=e.target.closest('.slot');if(b){pk.i=+b.dataset.i;drawPk()}};
$('plist').onclick=e=>{
  const r=e.target.closest('.hi');if(!r)return;
  const a=mc[pk.t],id=r.dataset.id,ex=a.indexOf(id);
  if(ex>=0&&ex!==pk.i){toast('Already in this team',null,2000);return}
  a[pk.i]=id;const nx=a.findIndex(x=>!x);
  if(nx<0){closePk();return}
  pk.i=nx;drawPk();drawMbSlots();
};
function closePk(){$('pk').classList.remove('on');pk=null;drawMbSlots()}
$('pk-ok').onclick=closePk;
$('pk-clr').onclick=()=>{mc[pk.t][pk.i]=null;drawPk();drawMbSlots()};

/* ---------- hero editor ---------- */
let hc={id:null,color:PAL[0],manual:false};
function drawSw(){$('he-sw').innerHTML=PAL.map(c=>`<i data-c="${c}" class="${hc.color===c?'sel':''}" style="background:${c}"></i>`).join('')}
$('he-sw').onclick=e=>{const i=e.target.closest('i');if(i){hc.color=i.dataset.c;hc.manual=true;drawSw()}};
$('he-f').oninput=()=>{const f=$('he-f').value.trim();if(S.factions[f])hc.color=S.factions[f];else if(!hc.manual)hc.color=PAL[Object.keys(S.factions).length%PAL.length];drawSw()};
function openHero(id){
  const h=id&&H(id);hc={id:id||null,color:PAL[0],manual:false};
  $('dl-f').innerHTML=Object.keys(S.factions).map(f=>`<option value="${esc(f)}">`).join('');
  $('he-t').textContent=h?'Edit hero':'New hero';
  $('he-n').value=h?h.name:'';$('he-f').value=h?h.faction:(PS.h.f||'');
  hc.color=S.factions[$('he-f').value.trim()]||PAL[Object.keys(S.factions).length%PAL.length];
  drawSw();$('he-del').style.display=h?'block':'none';$('he').classList.add('on');
}
$('he-x').onclick=()=>$('he').classList.remove('on');
$('he-ok').onclick=()=>{
  const name=$('he-n').value.trim(),f=$('he-f').value.trim();
  if(!name){alert('Enter a hero name.');return}
  if(S.heroes.some(h=>h.id!==hc.id&&norm(h.name)===norm(name))){alert('A hero with this name already exists.');return}
  if(f)S.factions[f]=hc.color;
  if(hc.id){const h=H(hc.id);h.name=name;h.faction=f}else S.heroes.push({id:uid(),name,faction:f});
  $('he').classList.remove('on');commit();
};
$('he-del').onclick=()=>{
  const n=S.members.filter(m=>m.at.includes(hc.id)||m.dt.includes(hc.id)).length;
  if(n){alert('This hero is used in '+n+' member team(s). Remove it there first, or rename the hero.');return}
  const s=snap();S.heroes=S.heroes.filter(h=>h.id!==hc.id);$('he').classList.remove('on');commit();toast('Hero deleted',s);
};

/* ---------- settings, backup ---------- */
$('gear').onclick=()=>{$('se-n').value=S.my.name;$('se-s').value=S.my.srv;$('se').classList.add('on')};
$('se-x').onclick=()=>$('se').classList.remove('on');
$('se-ok').onclick=()=>{S.my={name:$('se-n').value.trim(),srv:$('se-s').value.trim()};$('se').classList.remove('on');commit();toast('Saved',null,2000)};
$('se-exp').onclick=async()=>{
  const name='clastyx-'+today()+'.json';
  const file=new File([JSON.stringify(Object.assign({version:1},S),null,2)],name,{type:'application/json'});
  try{
    if(navigator.canShare&&navigator.canShare({files:[file]}))await navigator.share({files:[file],title:'Gaben Clastyx backup'});
    else{const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=name;a.click()}
    L.setItem(CNT,0);banner();
  }catch(e){}
};
$('se-imp').onclick=()=>$('file').click();
$('file').onchange=async e=>{
  const f=e.target.files[0];if(!f)return;
  try{
    const d=JSON.parse(await f.text());
    if(!d||!Array.isArray(d.weeks)||!Array.isArray(d.members))throw 0;
    const n=normalize(d);
    if(!confirm('Replace ALL current data with this backup?\n'+n.weeks.length+' weeks, '+n.members.length+' members, '+n.heroes.length+' heroes.'))return;
    const s=snap();S=n;ensureWeek();L.setItem(CNT,0);save();$('se').classList.remove('on');draw();toast('Backup restored',s,12000);
  }catch(err){alert('Invalid file.')}
  e.target.value='';
};

/* ---------- start ---------- */
document.addEventListener('visibilitychange',()=>{if(!document.hidden)draw()});
if(navigator.storage&&navigator.storage.persist)navigator.storage.persist();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
setTab('week');
