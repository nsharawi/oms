/* ===== Facility v2: facility management system for the Masjid Al-Huda campus =====
   Patterns: FMX/Brightly (requests, event setup, facility scheduling), MaintainX/UpKeep/Limble/Fiix (work orders, PM, meters, parts),
   Snipe-IT (asset tags, keys checkout), Sortly (stock), Skedda/EMS (space booking + setup), Envoy (visitor log). */
const {register,t,L,P,esc,ms,openDlg,closeDlg,head,snack,kv,fDay,fFull,fTime,fMon,money,NM,dataAttrs}=MH;const $=MH.$;
const tt=(k,v)=>t('fc_'+k,v),et=(k,v)=>esc(tt(k,v));
const DAY=864e5,TODAY=new Date(2026,10,26);
const D=(m,d,y=2026)=>new Date(y,m,d);
const add=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
const addM=(d,n)=>new Date(d.getFullYear(),d.getMonth()+n,d.getDate());
const day0=d=>new Date(d.getFullYear(),d.getMonth(),d.getDate());
const dd=d=>Math.round((day0(d)-TODAY)/DAY);
const diffD=(a,b)=>Math.round((day0(b)-day0(a))/DAY);
const iso=d=>d?`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`:'';
const pd=s=>{if(!/^\d{4}-\d\d-\d\d$/.test(s||''))return null;const[y,m,d]=s.split('-').map(Number);const x=new Date(y,m-1,d);return isNaN(x)?null:x};
const tx=v=>v==null?'':typeof v==='string'?v:L(v);
const txAll=v=>v==null?'':typeof v==='string'?v:(v.en+' '+v.ar);
const now=()=>{const n=new Date();return new Date(2026,10,26,n.getHours(),n.getMinutes())};
const fM=m=>fTime(new Date(2026,0,1,Math.floor(m/60),m%60));
const toM=s=>{const x=/^(\d\d):(\d\d)$/.exec(s||'');return x?+x[1]*60+ +x[2]:null};
const hm=m=>`${String(Math.floor(m/60)).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`;
const lc=()=>MH.lang==='ar'?'ar-u-nu-latn':'en-US';
const fMY=d=>new Intl.DateTimeFormat(lc(),{month:'long',year:'numeric'}).format(d);
const fMs=d=>new Intl.DateTimeFormat(lc(),{month:'short'}).format(d);
const fMD=d=>new Intl.DateTimeFormat(lc(),{month:'short',day:'numeric'}).format(d);
const fDT=d=>fDay(d)+' '+fTime(d);
const nf=n=>Number(n).toLocaleString(lc());
const sum=a=>a.reduce((x,y)=>x+y,0),avg=a=>a.length?sum(a)/a.length:0,pct=(a,b)=>b?Math.round(a/b*100):0;
const m2=n=>money(Math.round(n*100)/100);
const match=(q,...v)=>!q||v.some(x=>txAll(x).toLowerCase().includes(q));
const code=w=>'WO-'+String(w.n).padStart(4,'0');
const sameDay=(a,b)=>iso(a)===iso(b);

/* ---------- data (from facility-parts/data.js) ---------- */
let DB=null,CAMPUS,BLDG,FLOORS,ROOMS,TEAM,TEAMS,VEND,ASSETS,STOCK,PARTS,POS,WOS,PMS,METERLOG,REQS,BK,SERIES,PRAY,CLEAN,CRIT,INSP,USAGE,READY,COMP,INCID,DRILLS,PLANS,KEYS,ALARM,VIS,LOCKITEMS,LOCKUP,UTIL,UREAD,BUD,PROJ;
const st=MH.state.facility={sec:'dash',woF:'active',woX:{},q:{},f:{},redraw:null,s:null,as:'u1',timers:{},floor:'b1g',room:'',day:TODAY,shift:'jumuah',bkTab:'day',pmView:'list',pmMonth:D(11,1),astView:'tree',open:{},util:'e',secTab:'keys',safeTab:'comp',invTab:'parts',janTab:'sched',reqTab:'new',vendF:'all',procs:{status:'idle',list:[]},n:74,rn:217,pon:22,bn:200,lock:{},cmErr:false};

const room=id=>ROOMS.find(r=>r.id===id);
const roomN=id=>room(id)?L(room(id).n):'—';
const floorOf=r=>FLOORS.find(f=>f.id===r.f);
const bldgOf=r=>BLDG.find(b=>b.id===floorOf(r).b);
const roomPath=id=>{const r=room(id);if(!r)return'—';return`${L(bldgOf(r).n)} › ${L(floorOf(r).n)} › ${L(r.n)}`};
const asset=id=>ASSETS.find(a=>a.id===id);
const vend=id=>VEND.find(v=>v.id===id);
const part=id=>PARTS.find(p=>p.id===id);
const who=id=>TEAM.find(u=>u.id===id);
const whoN=id=>who(id)?L(who(id).n):'—';
const byN=b=>b==='me'?tt('you'):b==='pub'?tt('community'):b==='sys'?tt('system'):whoN(b);
const wo=id=>WOS.find(w=>w.id===id);
const isOpen=w=>w.status!=='done';
const openWOs=()=>WOS.filter(isOpen);
const qtyOf=p=>sum(Object.values(p.qty));
const isLow=p=>qtyOf(p)<=p.min;
const rate=u=>who(u)?who(u).rate:0;
const laborMins=w=>sum(w.labor.map(l=>l.mins));
const woCost=w=>sum(w.labor.map(l=>l.mins/60*rate(l.u)))+sum(w.parts.map(x=>x.q*(x.cost??(part(x.p)?part(x.p).cost:0))))+(w.vcost||0);

/* ---------- UI builders ---------- */
const btn=(cls,act,lbl,ic,data={},x='')=>`<button class="btn ${cls}${ic?' has-icon':''} st" data-act="${act}" ${dataAttrs(data)} ${x}>${ic?ms(ic,ic==='send'||ic==='arrow_forward'?'flip':''):''}${esc(lbl)}</button>`;
const ibtn=(act,ic,lbl,data={},cls='')=>`<button class="icon-btn st ${cls}" data-act="${act}" ${dataAttrs(data)} aria-label="${esc(lbl)}" title="${esc(lbl)}">${ms(ic,['chevron_left','chevron_right','arrow_forward','arrow_back'].includes(ic)?'flip':'')}</button>`;
const chip=(act,v,on,lbl,ic,data={})=>`<button class="chip st ${on?'on':''}" data-act="${act}" data-v="${esc(v)}" ${dataAttrs(data)} aria-pressed="${!!on}">${on?ms('check'):ic?ms(ic):''}${esc(lbl)}</button>`;
const tag=(tone,lbl,ic)=>`<span class="tag ${tone}">${ic?ms(ic):''}${esc(lbl)}</span>`;
const empty=s=>`<div class="empty">${ms('inbox','muted')}<div>${esc(s)}</div></div>`;
const sh=(title,extra='',sub='')=>`<div class="section-h fc_sh"><div><h3 class="t-title-m">${esc(title)}</h3>${sub?`<div class="t-body-m muted">${esc(sub)}</div>`:''}</div>${extra}</div>`;
const searchBox=ph=>`<label class="search fc_search">${ms('search')}<input id="fc_q" type="search" placeholder="${esc(ph)}" aria-label="${esc(ph)}" value="${esc(st.q[st.sec]||'')}"></label>`;
const kpi=(ic,val,lbl,sub,tone='',act,data={})=>`<${act?`button data-act="${act}" ${dataAttrs(data)}`:'div'} class="stat fc_kpi ${tone} ${act?'st':''}">${ms(ic)}<span class="v num">${esc(val)}</span><span class="t-label-l">${esc(lbl)}</span>${sub?`<span class="t-body-s muted">${esc(sub)}</span>`:''}</${act?'button':'div'}>`;
const hbar=(label,val,max,right,tone='')=>`<div class="fc_hb"><div class="fc_hbl"><span>${esc(label)}</span><span class="num muted">${esc(right)}</span></div><div class="bar thick ${tone}"><i style="width:${Math.max(0,Math.min(100,max?val/max*100:0))}%"></i></div></div>`;
const subtabs=(act,cur,list)=>`<div class="tabs fc_sub" role="tablist">${list.map(([k,l,n])=>`<button class="tab st ${cur===k?'on':''}" role="tab" aria-selected="${cur===k}" data-act="${act}" data-v="${k}">${esc(l)}${n?`<span class="count num">${n}</span>`:''}</button>`).join('')}</div>`;
const row=(o)=>{const lead=o.date?`<span class="datebox"><b class="num">${o.date.getDate()}</b><small>${esc(fMs(o.date))}</small></span>`:o.avatar?`<span class="avatar">${esc(MH.initials(o.avatar))}</span>`:`<span class="lead ${o.tone||'lo'} ${o.sq?'sq':''}">${ms(o.icon||'chevron_right')}</span>`;
 const inner=`${lead}<span class="grow"><div class="t-body-l">${o.titleHtml||esc(o.title)}</div>${o.sub?`<div class="t-body-m muted">${o.subHtml?o.sub:esc(o.sub)}</div>`:''}${o.extra||''}</span>${o.trail||''}`;
 return o.act?`<button class="li st" data-act="${o.act}" ${dataAttrs(o.data)}>${inner}</button>`:`<div class="li">${inner}</div>`};
const disclaimer=()=>`<div class="fc_note">${ms('gavel')}<span class="t-body-m">${et('legal')}</span></div>`;

/* ---------- forms ---------- */
const fld=(label,ctrl,err,help)=>`<label class="tf${err?' err':''}">${ctrl}<span class="lbl">${esc(label)}</span>${err||help?`<span class="help">${esc(err||help)}</span>`:''}</label>`;
const inp=(k,type='text',x='')=>`<input id="fc_f_${k}" data-f="${k}" type="${type}" value="${esc(st.f[k]??'')}" ${x}>`;
const sel=(k,opts,x='')=>`<select id="fc_f_${k}" data-f="${k}" ${x}>${opts.map(([v,l])=>`<option value="${esc(v)}"${String(st.f[k]??'')===String(v)?' selected':''}>${esc(l)}</option>`).join('')}</select><span class="trail">${ms('arrow_drop_down')}</span>`;
const ta=(k,ph='')=>`<textarea id="fc_f_${k}" data-f="${k}" placeholder="${esc(ph)}">${esc(st.f[k]??'')}</textarea>`;
const segF=(k,label,opts,err)=>`<div><div class="t-label-m muted fc_lbl">${esc(label)}</div><div class="seg full fc_seg" role="group" aria-label="${esc(label)}">${opts.map(([v,l])=>`<button type="button" class="st ${String(st.f[k])===String(v)?'on':''}" data-act="fc_fset" data-k="${k}" data-v="${esc(v)}" aria-pressed="${String(st.f[k])===String(v)}">${String(st.f[k])===String(v)?ms('check'):''}<span>${esc(l)}</span></button>`).join('')}</div>${err?`<div class="fc_ferr" role="alert">${esc(err)}</div>`:''}</div>`;
const ckF=(k,label,err)=>`<button type="button" class="check-row st fc_ck ${st.f[k]?'':''}" data-act="fc_fset" data-k="${k}" data-v="${st.f[k]?'':'1'}" role="checkbox" aria-checked="${!!st.f[k]}"><span class="cb ${st.f[k]?'on':''}">${st.f[k]?ms('check'):''}</span><span class="lbl">${esc(label)}</span></button>${err?`<div class="fc_ferr" role="alert">${esc(err)}</div>`:''}`;
const r2=(a,b)=>`<div class="row2 fc_r2">${a}${b}</div>`;
const grab=()=>document.querySelectorAll('#dlg [data-f]').forEach(el=>st.f[el.dataset.f]=el.value);
const hasErr=e=>Object.keys(e).some(k=>e[k]&&k!=='warn');
function dlgForm(title,body,act,lbl,e={},extraFoot=''){openDlg(head(esc(title))+`<div class="dlg-body fc_dlgb">${hasErr(e)?`<div class="fc_errbox" role="alert">${ms('error')}<span>${et('fix')}</span></div>`:''}<form class="form fc_f" novalidate>${body}</form></div><div class="dlg-foot">${extraFoot}<button class="btn text st" data-act="closeDlg">${et('cancel')}</button><button class="btn filled st" data-act="${act}">${esc(lbl)}</button></div>`)}
const roomOpts=(blank=true,filter)=>[...(blank?[['',tt('choose')]]:[]),...ROOMS.filter(filter||(()=>true)).map(r=>[r.id,L(r.n)])];
const assetOpts=()=>[['',tt('none')],...ASSETS.map(a=>[a.id,`${tx(a.name)} · ${a.tag}`])];
const whoOpts=(blank=true)=>[...(blank?[['',tt('unassigned')]]:[]),...TEAM.map(u=>[u.id,`${L(u.n)} · ${L(u.r)}`])];
const venOpts=()=>[['',tt('none')],...VEND.map(v=>[v.id,v.name])];
const teamOpts=()=>TEAMS.map(k=>[k,tt('team_'+k)]);
const priSeg=()=>segF('pri',tt('fPri'),[['low',tt('p_low')],['med',tt('p_med')],['high',tt('p_high')]]);
const stepsOf=s=>String(s||'').split('\n').map(x=>x.trim()).filter(Boolean);
const okEmail=s=>/^\S+@\S+\.\S+$/.test(s),okPhone=s=>String(s).replace(/\D/g,'').length>=7;
