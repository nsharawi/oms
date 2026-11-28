/* People: community directory, households, membership and dues, smart lists, leadership, messages. Prefix pp_ / Pp.
   Data lives in Firebase SQL Connect (dataconnect/schema/people.gql, connector/people.gql). Nothing here is sample data:
   demo organizations get fictional records through PpSeedDemo. The staff directory here is the masjid's own directory,
   separate from who can sign in (core access). */
(function(){
const {register,t,L,P,esc,ms,openDlg,closeDlg,head,snack,render}=MH;
const T=(k,v)=>t('pp_'+k,v);
const D=(y,m,d)=>new Date(y,m-1,d),DAY=864e5;
const TAGS=['volunteer','donor','teacher','parent','youth','newcomer','followup'];
const COMS=['finance','education','events','facility','outreach'];
const ROLESET={board:['chair','vice','treasurer','secretary','director'],staff:['imam','facmgr','office','youthdir','staffm'],com:['chair','member']};
const iso=d=>d?`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`:'';
const pd=s=>{if(!s)return null;const[a,b,c]=String(s).slice(0,10).split('-').map(Number);return a&&b&&c?D(a,b,c):null};
const loc=()=>MH.lang==='ar'?'ar-u-nu-latn':'en-US';
const fD=d=>d?new Intl.DateTimeFormat(loc(),{month:'short',day:'numeric',year:'numeric'}).format(d):'—';
const fMY=d=>d?new Intl.DateTimeFormat(loc(),{month:'short',year:'numeric'}).format(d):'—';
const addY=d=>new Date(d.getFullYear()+1,d.getMonth(),d.getDate());
const today=()=>{const n=new Date();return D(n.getFullYear(),n.getMonth()+1,n.getDate())};
let TODAY=today();
const days=d=>Math.round((d-TODAY)/DAY);
const cE=()=>MH.can('people','edit'),cM=()=>MH.can('people','manage');

/* ---------- data (loaded from SQL Connect) ---------- */
let PE=[],HHS=[],ROLES=[],PAY=[],LISTS=[],MSGS=[],PLANS=[],GA=null,GAS=new Set(),DIS=new Set(),SRC=null;
const SYS=[['sys:expired','expired',[['status','expired']]],['sys:due','due',[['flag','due']]],['sys:board','board',[['group','board']]],['sys:coms','coms',[['group','committee']]],['sys:staff','staff',[['group','staff']]],['sys:voters','voters',[['flag','voter']]],['sys:vols','vols',[['tag','volunteer']]],['sys:pending','pending',[['status','pending']]]];
function build(d){TODAY=today();
 PLANS=(d.ppPlans||[]).map(x=>({id:x.id,name:x.name,price:x.priceCents/100,cov:!!x.coversHousehold}));
 HHS=(d.ppHouseholds||[]).map(h=>({id:h.id,n:P(h.name,h.name),addr:h.address||''}));
 PE=(d.ppPersons||[]).map(x=>{const full=(x.firstName+' '+x.lastName).trim(),exp=pd(x.expiresOn);let s=x.status||'none';if(s==='active'&&exp&&exp<TODAY)s='expired';
  return{id:x.id,first:x.firstName,last:x.lastName,n:P(full,full),hh:x.household?x.household.id:'',st:s,plan:x.plan?x.plan.id:'',since:pd(s==='pending'?x.appliedOn:x.memberSince),exp,
   tags:(x.tags||'').split(',').filter(k=>TAGS.includes(k)),email:x.email||'',ph:x.phone||'',star:!!x.starred,role:FROLES.includes(x.familyRole)?x.familyRole:'',notes:[]}});
 const by={};PE.forEach(p=>by[p.id]=p);
 (d.ppNotes||[]).forEach(n=>{const p=n.person&&by[n.person.id];if(p)p.notes.push({d:new Date(n.createdAt),txt:n.body,by:n.authorEmail||''})});
 ROLES=(d.ppRoles||[]).filter(r=>r.person&&by[r.person.id]).map(r=>({id:r.id,pid:r.person.id,g:r.groupKey,r:r.role,s:pd(r.startsOn),e:pd(r.endsOn),ext:r.extension||''}));
 PAY=(d.ppPayments||[]).map(x=>({pid:x.person&&x.person.id,amt:x.amountCents/100,d:pd(x.paidOn),plan:x.plan&&x.plan.id,m:x.method}));
 LISTS=[...SYS.map(([id,k,conds])=>({id,k,match:'all',conds,sys:true})),...(d.ppLists||[]).map(l=>({id:l.id,name:l.name,match:l.match,conds:(d.ppListRules||[]).filter(r=>r.list&&r.list.id===l.id).map(r=>[r.field,r.value]),sys:false}))];
 MSGS=(d.ppMessages||[]).map(m=>({id:m.id,ch:m.channel,to:m.target,label:m.targetLabel,subj:m.subject||'',body:m.body,n:m.recipientCount,status:m.status,d:new Date(m.createdAt)}));
 const As=(d.ppAssemblies||[]).map(a=>({id:a.id,title:a.title,date:pd(a.meetingOn),qp:a.quorumPercent}));
 GA=As.filter(a=>a.date>=TODAY).sort((a,b)=>a.date-b.date)[0]||As[0]||null;
 GAS=new Set(GA?(d.ppAttendances||[]).filter(x=>x.assembly&&x.assembly.id===GA.id&&x.person).map(x=>x.person.id):[]);
 DIS=new Set((d.ppDupIgnores||[]).map(x=>x.pairKey))}
function clear(){PE=[];HHS=[];ROLES=[];PAY=[];MSGS=[];PLANS=[];GA=null;GAS=new Set();DIS=new Set();LISTS=SYS.map(([id,k,conds])=>({id,k,match:'all',conds,sys:true}))}
clear();
function data(){const l=MH.loader('people.data',()=>MH.db.q('PpData',{}));if(l.data&&l.data!==SRC){SRC=l.data;build(l.data)}return l}
/* reload after a write: keeps the current data on screen until the new data is in (MH.refresh), then rebuilds */
async function reload(){await MH.refresh('people.');data()}
/* mutation + reload of People data; returns the mutation result or null. opt.close closes only the dialog the save started from. */
async function M(op,vars,el,opt={}){const r=await MH.mutate(op,vars,{btn:el,success:opt.success,icon:opt.icon,close:opt.close?'own':undefined});if(r)await reload();return r}
/* close the dialog only if it is still the one that was open when the save started */
const closeOwn=g=>{if(MH.dlgIsOpen()&&MH.dlgGen()===g)closeDlg()};

const st=MH.state.people={tab:'dir',pid:null,lid:null,q:'',fs:'all',ft:'',form:null,cm:null,lb:null,rf:null,rn:null,tg:null,pf:null,gf:null,sel:null,bt:null};
/* choices remembered for this session (Planning Center and Breeze keep the last payment method and plan) */
const LAST={m:'cash',plan:'',dup:'skip',tag:''};
MH.onOrgChange(()=>{Object.assign(st,{tab:'dir',pid:null,lid:null,q:'',fs:'all',ft:'',form:null,cm:null,lb:null,rf:null,rn:null,tg:null,pf:null,gf:null,sel:null,bt:null});Object.assign(LAST,{m:'cash',plan:'',dup:'skip',tag:''});SRC=null;clear()});

/* ---------- helpers ---------- */
const PID=id=>PE.find(p=>p.id===id);
const planOf=id=>PLANS.find(x=>x.id===id);
const pName=id=>{const x=planOf(id);return x?x.name:''};
const nm=p=>L(p.n);
const first=p=>String(p.first||nm(p)).replace(/^(Dr\.|Imam|Sh\.|د\.|الإمام|الشيخ)\s+/,'').split(' ')[0];
const hhOf=p=>HHS.find(h=>h.id===p.hh);
const hhPeople=id=>PE.filter(p=>p.hh===id);
const due=p=>p.st==='active'&&p.exp&&days(p.exp)>=0&&days(p.exp)<=30;
const rolesOf=pid=>ROLES.filter(r=>r.pid===pid);
const gName=g=>g==='committee'?T('g_anycom'):T('g_'+g);
const inG=(p,g)=>rolesOf(p.id).some(r=>g==='committee'?COMS.includes(r.g):r.g===g);
const voteWhy=p=>{const ref=GA?GA.date:TODAY;return p.st!=='active'?'pp_vr_na':(!p.since||p.since>new Date(ref-90*DAY))?(GA?'pp_vr_new':'pp_vr_new0'):(p.exp&&p.exp<ref)?'pp_vr_exp':''};
const elig=p=>!voteWhy(p);
const voters=()=>PE.filter(elig);
const quorum=()=>GA?Math.max(1,Math.ceil(voters().length*GA.qp/100)):0;
const roleName=r=>T('r_'+r.r)+(r.g==='staff'?'':' · '+gName(r.g));
const term=r=>r.e?`${fMY(r.s)} – ${fMY(r.e)}`:T('since',{d:fMY(r.s)});
const norm=s=>s.toLowerCase().replace(/^(dr\.|imam)\s+/,'').replace(/[^a-z؀-ۿ]/g,'').replace(/(.)\1+/g,'$1');
const pairKey=(a,b)=>a.id<b.id?a.id+'|'+b.id:b.id+'|'+a.id;
function dups(){const R=[];for(let i=0;i<PE.length;i++)for(let j=i+1;j<PE.length;j++){const a=PE[i],b=PE[j],k=pairKey(a,b);if(DIS.has(k))continue;if((a.email&&a.email===b.email)||(a.ph&&a.ph===b.ph)||(norm(a.n.en)&&norm(a.n.en)===norm(b.n.en)))R.push([a,b,k])}return R}
const av=(p,c='')=>`<span class="avatar pp_c${MH.hash(p.n.en)%6} ${c}" aria-hidden="true">${esc(MH.initials(nm(p)))}</span>`;
const sTag=p=>{if(due(p))return`<span class="tag warn">${ms('schedule')}${T('due_s')}</span>`;return`<span class="tag ${{active:'ok',pending:'warn',expired:'bad',none:'neutral'}[p.st]}">${T('s_'+p.st)}</span>`};
const subOf=p=>{const r=rolesOf(p.id)[0];return[r?roleName(r):(hhOf(p)?L(hhOf(p).n):''),p.email||p.ph].filter(Boolean).join(' · ')};
const chip=(act,v,on,lbl)=>`<button class="chip st ${on?'on':''}" data-act="${act}" data-v="${v}" aria-pressed="${on}">${on?ms('check'):''}${lbl}</button>`;
const card=(title,body,extra='')=>`<section class="card outlined pp_card"><div class="pp_ch"><h2 class="t-title-m pp_h">${title}</h2>${extra}</div>${body}</section>`;
const tf=(id,lbl,val,o={})=>`<label class="tf ${o.err?'err':''}"><input id="${id}" type="${o.type||'text'}" value="${esc(val??'')}" ${o.attrs||''} ${o.err?'aria-invalid="true"':''}><span class="lbl">${lbl}${o.req?' *':''}</span>${o.err||o.help?`<span class="help">${o.err||o.help}</span>`:''}</label>`;
const sel=(id,lbl,opts,val,err)=>`<label class="tf ${err?'err':''}"><select id="${id}">${opts.map(([v,l])=>`<option value="${esc(v)}" ${v===val?'selected':''}>${esc(l)}</option>`).join('')}</select><span class="lbl">${lbl}</span><span class="trail">${ms('arrow_drop_down')}</span>${err?`<span class="help">${err}</span>`:''}</label>`;
const seg=(act,opts,val)=>`<div class="seg full" role="group">${opts.map(([v,l,ic])=>`<button type="button" class="st ${v===val?'on':''}" data-act="${act}" data-v="${v}" aria-pressed="${v===val}">${v===val?ms('check'):ic?ms(ic):''}${l}</button>`).join('')}</div>`;
const val=id=>{const e=document.getElementById(id);return e?e.value.trim():''};
const foot=b=>`<div class="dlg-foot">${b}</div>`;
const B=(c,a,l,d,i)=>{const[ic,f]=(i||'').split('|');return`<button class="btn ${c}${i?' has-icon':''} st" data-act="${a}" ${d?MH.dataAttrs(d):''}>${i?ms(ic,f?'flip':''):''}${l}</button>`};
const cancelBtn=()=>B('text','closeDlg',T('cancel'),0);
const lnk=(p,sub,trail='')=>`<div class="li pp_li2"><button class="pp_lnk st" data-act="pp_open" data-id="${p.id}">${av(p)}<span class="grow"><div class="t-body-l pp_ell">${esc(nm(p))}</div><div class="t-body-m muted pp_ell">${esc(sub)}</div></span></button>${trail}</div>`;
const planLabel=x=>x.name+' · '+MH.money(x.price)+'/'+T('yr');
const EMRE=/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const phFmt=s=>{const d=s.replace(/\D/g,'').replace(/^1(?=\d{10}$)/,'');return d.length===10?`(${d.slice(0,3)}) ${d.slice(3,6)}-${d.slice(6)}`:null};
const sep=()=>MH.lang==='ar'?'، ':', ';
const FROLES=['head','spouse','adult','child'];
const frName=r=>FROLES.includes(r)?T('fr_'+r):'';
const byName=(a,b)=>nm(a).localeCompare(nm(b),loc());
/* shared contact validation for the person dialog and the wizards; messages say how to fix */
function contactErr(f,exceptId,taken){const e={};const em=String(f.email||'').trim().toLowerCase(),phr=String(f.ph||'').trim(),pf=phr?phFmt(phr):'';
 if(!String(f.first||'').trim())e.first=T('e_first');if(!String(f.last||'').trim())e.last=T('e_last');
 if(!f.noContact&&!em&&!phr)e.email=T('e_contact');else if(em&&!EMRE.test(em))e.email=T('e_email');
 if(phr&&!pf)e.ph=T('e_phone');
 const dupE=em&&PE.find(p=>p.id!==exceptId&&p.email===em),dupP=pf&&PE.find(p=>p.id!==exceptId&&p.ph===pf);
 if(!e.email&&dupE)e.email=T('e_dupe',{n:nm(dupE)});if(!e.ph&&dupP)e.ph=T('e_dupe',{n:nm(dupP)});
 if(taken){if(!e.email&&em&&taken.has('e:'+em))e.email=T('e_twice');if(!e.ph&&pf&&taken.has('p:'+pf))e.ph=T('e_twice')}
 return e}

/* ---------- lists ---------- */
const listName=l=>l.sys?T('l_'+l.k):l.name;
const evalC=(p,[f,v])=>f==='status'?p.st===v:f==='tag'?p.tags.includes(v):f==='group'?inG(p,v):v==='due'?due(p):elig(p);
const members=l=>PE.filter(p=>l.match==='any'?l.conds.some(c=>evalC(p,c)):l.conds.every(c=>evalC(p,c)));
const FIELDS={status:['active','pending','expired','none'],tag:TAGS,group:['board','staff','committee',...COMS],flag:['due','voter']};
const vName=(f,v)=>f==='status'?T('s_'+v):f==='tag'?T('t_'+v):f==='group'?gName(v):T('fl_'+v);
const rules=l=>l.conds.map(([f,v])=>T('lf_'+f)+': '+vName(f,v)).join(l.match==='any'?T('or'):T('and'));
const recips=to=>{if(!to)return[];if(to==='sel')return st.sel?PE.filter(p=>st.sel.has(p.id)):[];if(to.startsWith('p:')){const p=PID(to.slice(2));return p?[p]:[]}const l=LISTS.find(x=>x.id===to);return l?members(l):[]};
const toName=to=>to==='sel'?T('sel_people',{n:recips('sel').length}):to&&to.startsWith('p:')?(PID(to.slice(2))?nm(PID(to.slice(2))):''):(LISTS.find(x=>x.id===to)?listName(LISTS.find(x=>x.id===to)):T('deleted'));

/* ---------- views ---------- */
function primary(){if(!cE()||st.pid)return null;if(st.lid)return{icon:'send',label:T('msg_list'),act:'pp_compose',data:{to:st.lid}};
 return st.tab==='lists'?{icon:'playlist_add',label:T('newlist'),act:'pp_newlist'}:st.tab==='msg'?{icon:'edit',label:T('newmsg'),act:'pp_compose'}:st.tab==='hh'?{icon:'add_home',label:T('hw_t'),act:'pp_hhwiz'}:st.tab==='mem'?{icon:'card_membership',label:T('ap_t'),act:'pp_apply'}:st.tab==='lead'?null:{icon:'person_add',label:T('add'),act:'pp_add'}}
function mainView(){const pr=primary();const dueN=PE.filter(due).length;
 const tabs=[['dir',PE.length],['hh',null],['mem',dueN||null],['lists',null],['lead',null],['msg',null]];
 const body={dir:dirView,hh:hhView,mem:memView,lists:listsView,lead:leadView,msg:msgView}[st.tab]();
 return`<div class="page-head"><h1 class="t-headline pp_h">${t('mod_people')}</h1>${pr?`<button class="btn filled has-icon st desk-only" data-act="${pr.act}" ${MH.dataAttrs(pr.data)}>${ms(pr.icon)}${pr.label}</button>`:''}</div>`+
 (cE()?'':`<div class="pp_info" style="margin:0 0 12px">${ms('visibility')}<div class="t-body-m">${T('view_only')}</div></div>`)+
 `<div class="tabs" role="tablist">${tabs.map(([k,c])=>`<button class="tab st ${st.tab===k?'on':''}" role="tab" aria-selected="${st.tab===k}" data-act="pp_tab" data-v="${k}">${T('tab_'+k)}${c!=null?`<span class="count">${c}</span>`:''}</button>`).join('')}</div>`+body}
function dirRows(){const q=st.q.trim().toLowerCase();
 const R=PE.filter(p=>(st.fs==='all'||(st.fs==='due'?due(p):st.fs==='star'?p.star:p.st===st.fs))&&(!st.ft||p.tags.includes(st.ft))&&(!q||(p.n.en+' '+p.email+' '+p.ph.replace(/\D/g,'')+' '+p.ph).toLowerCase().includes(q)))
  .sort((a,b)=>first(a).localeCompare(first(b),loc()));st.shown=R.map(p=>p.id);const S=st.sel;
 return{n:R.length,html:R.map(p=>`<button class="li st pp_row" ${S?`data-act="pp_selt" role="checkbox" aria-checked="${S.has(p.id)}"`:'data-act="pp_open"'} data-id="${p.id}">${S?`<span class="cb ${S.has(p.id)?'on':''}" aria-hidden="true">${S.has(p.id)?ms('check'):''}</span>`:''}${av(p)}<span class="grow"><div class="t-body-l pp_ell">${esc(nm(p))}${p.star?ms('star','sm fill pp_star'):''}</div><div class="t-body-m muted pp_ell">${esc(subOf(p))}</div></span>${sTag(p)}</button>`).join('')||`<div class="empty">${ms('person_search')}<div>${T('none')}</div>${B('text','pp_clear',T('clear'),0)}</div>`}}
function selBar(){const n=st.sel.size,dis=n?'':'disabled';
 return`<div class="pp_selbar" role="toolbar" aria-label="${T('sel_n',{n})}"><button class="icon-btn st" data-act="pp_sel_x" aria-label="${T('sel_cancel')}" title="${T('sel_cancel')}">${ms('close')}</button><span class="t-title-s grow num" id="pp_seln" aria-live="polite">${T('sel_n',{n})}</span>
 <button class="btn text st" data-act="pp_sel_all">${T('sel_all')}</button><button class="btn tonal has-icon st" data-act="pp_bt" ${dis}>${ms('sell')}${T('bt_btn')}</button><button class="btn tonal has-icon st" data-act="pp_compose" data-to="sel" ${dis}>${ms('send','flip')}${T('message')}</button></div>`}
function dirView(){if(!PE.length)return MH.onboardingCard('people')+MH.emptyView('group_add',T('dir_empty'),T('dir_empty_sub'),cE()?`<div class="btn-row" style="justify-content:center">${B('filled','pp_add',T('add'),0,'person_add')}${B('outlined','pp_hhwiz',T('hw_t'),0,'add_home')}${B('outlined','pp_import',T('import'),0,'upload_file')}</div>`:'');
 const dn=cM()?dups().length:0,r=dirRows();
 return`<div class="pp_bar"><label class="search pp_search">${ms('search')}<input id="pp_q" type="search" autocomplete="off" value="${esc(st.q)}" placeholder="${T('q_ph')}" aria-label="${T('q_ph')}"></label>
 <div class="btn-row">${cE()&&!st.sel?B('text','pp_sel',T('select'),0,'checklist'):''}${cE()?B('outlined','pp_import',T('import'),0,'upload_file'):''}${dn?`<button class="btn tonal has-icon st" data-act="pp_merge">${ms('cleaning_services')}${T('mergefix')}<span class="badge">${dn}</span></button>`:''}</div></div>
 <div class="chips pp_chips" aria-label="${T('tab_mem')}">${['all','active','due','pending','expired','none','star'].map(k=>chip('pp_fs',k,st.fs===k,T('f_'+k))).join('')}</div>
 <div class="chips pp_chips" aria-label="${T('tags')}">${TAGS.map(k=>chip('pp_ft',k,st.ft===k,T('t_'+k))).join('')}</div>
 ${st.sel?selBar():''}<div class="t-label-m muted pp_cnt" id="pp_cnt">${T('n_people',{n:r.n})}</div><div class="list" id="pp_rows">${r.html}</div>`}
function hhView(){const H=HHS.filter(h=>hhPeople(h.id).length);if(!H.length)return MH.emptyView('home',T('hh_empty'),T('hh_empty_sub'),cE()?B('filled','pp_hhwiz',T('hw_t'),0,'add_home'):'');
 return`<p class="t-body-m muted pp_lead">${T('hh_intro')}</p><div class="pp_hgrid">${H.map(h=>{const m=hhPeople(h.id),fam=m.find(p=>p.st!=='none'&&planOf(p.plan)&&planOf(p.plan).cov);
 return`<button class="card outlined st pp_hcard" data-act="pp_hh" data-id="${h.id}"><span class="pp_top"><span class="lead sq pri">${ms('home')}</span><span class="grow"><span class="t-title-m pp_ell" style="display:block">${esc(L(h.n))}</span><span class="t-body-s muted pp_ell" style="display:block">${esc(h.addr)}</span></span></span><span class="pp_avs">${m.map(p=>av(p,'sm')).join('')}</span><span class="t-body-m muted">${T('n_people',{n:m.length})}${fam?' · '+esc(pName(fam.plan))+' · '+T('s_'+fam.st):''}</span></button>`}).join('')}</div>`}
function gaCard(){if(!GA)return card(T('ga'),MH.emptyView('how_to_vote',T('ga_none'),T('ga_none_sub'),cM()?B('tonal','pp_gaplan',T('ga_schedule'),0,'event'):''));
 const V=voters(),q=quorum(),here=[...GAS].filter(id=>PID(id)&&elig(PID(id))).length,past=GA.date<TODAY;
 return`<section class="pp_ga"><div class="pp_ch"><div><h2 class="t-label-l pp_h">${esc(GA.title)}</h2><div class="t-title-l num">${fD(GA.date)}</div></div><span class="lead sq pri">${ms('how_to_vote')}</span></div>
  <div class="mini-stats"><div><b class="num">${V.length}</b><span>${T('voters')}</span></div><div><b class="num">${q}</b><span>${T('quorum')}</span></div><div><b class="num">${here}</b><span>${T('present')}</span></div></div>
  <div class="bar thick" role="progressbar" aria-valuenow="${here}" aria-valuemax="${q}"><i style="width:${q?Math.min(100,here/q*100):0}%"></i></div>
  <div class="t-body-s pp_gan">${past?T('ga_past'):T('vote_rule')}</div>
  <div class="btn-row">${cE()?B('tonal','pp_ga',T('checkin'),0,'how_to_reg'):''}${B('text','pp_openlist',T('see_voters'),{id:'sys:voters'})}${cM()&&past?B('text','pp_gaplan',T('ga_schedule'),0):''}</div></section>`}
function memView(){const A=PE.filter(p=>p.st==='active'),PN=PE.filter(p=>p.st==='pending'),EX=PE.filter(p=>p.st==='expired'),DU=PE.filter(due).sort((a,b)=>a.exp-b.exp);
 const Y=TODAY.getFullYear(),PY=PAY.filter(x=>x.d&&x.d.getFullYear()===Y),yr=PY.reduce((s,x)=>s+x.amt,0);
 const tile=(ic,v,l,fs,alert)=>`<button class="stat st ${alert?'alert':''}" data-act="pp_fsgo" data-v="${fs}">${ms(ic)}<span class="v num">${v}</span><span class="t-label-l">${l}</span></button>`;
 const btn=(act,id,lbl,cls='tonal')=>cE()?`<button class="btn ${cls} st" data-act="${act}" data-id="${id}">${lbl}</button>`:'';
 const plans=PLANS.length?`<div class="list">${PLANS.map(x=>`<div class="li pp_li2"><span class="lead sq lo">${ms(x.cov?'family_restroom':'card_membership')}</span><span class="grow"><div class="t-body-l">${esc(x.name)}</div><div class="t-body-m muted num">${MH.money(x.price)} / ${T('yr')} · ${T('n_active',{n:PE.filter(p=>p.st==='active'&&p.plan===x.id).length})}</div></span>${cM()?`<button class="icon-btn st" data-act="pp_plan" data-id="${x.id}" aria-label="${T('plan_edit')}" title="${T('plan_edit')}">${ms('edit')}</button>`:''}</div>`).join('')}</div>`
  :MH.emptyView('card_membership',T('no_plans'),T('no_plans_sub'));
 return`<div class="grid g2 g4">${tile('verified',A.length,T('f_active'),'active')}${tile('autorenew',DU.length,T('f_due'),'due',DU.length>0)}${tile('hourglass_top',PN.length,T('f_pending'),'pending')}${tile('event_busy',EX.length,T('f_expired'),'expired')}</div>
 <div class="cols">
 <div class="pp_stack section">
  ${card(T('due_t'),DU.length?`<div class="list">${DU.map(p=>lnk(p,T('exp_on',{d:fD(p.exp)})+' · '+pName(p.plan),btn('pp_renew',p.id,T('renew')))).join('')}</div>`:`<div class="empty">${T('due_none')}</div>`,DU.length&&cE()?B('text','pp_compose',T('remind'),{to:'sys:due'}):'')}
  ${card(T('pend_t'),PN.length?`<div class="list">${PN.map(p=>lnk(p,T('applied',{d:fD(p.since)})+(p.plan?' · '+pName(p.plan):''),btn('pp_approve',p.id,T('approve')))).join('')}</div>`:`<div class="empty">${T('pend_none')}</div>`)}
  ${card(T('exp_t'),EX.length?`<div class="list">${EX.map(p=>lnk(p,T('expd',{d:fD(p.exp)}),btn('pp_renew',p.id,T('renew'),'outlined'))).join('')}</div>`:`<div class="empty">${T('exp_none')}</div>`,EX.length&&cE()?B('text','pp_compose',T('remind'),{to:'sys:expired'}):'')}
 </div>
 <div class="pp_stack section">
  ${gaCard()}
  ${GA?MH.files.attach({module:'people',entity:'assembly',entityId:GA.id,title:T('ga_docs')}):''}
  ${card(T('dues_y',{y:Y}),`<div class="t-display num">${MH.money(yr)}</div><div class="t-body-m muted">${T('dues_sub',{n:PY.length})}</div>`)}
  ${card(T('plans'),plans,cM()?B('text','pp_plan',T('plan_add'),0,'add'):'')}
 </div></div>`}
function listsView(){return`<p class="t-body-m muted pp_lead">${T('lists_intro')}</p><div class="list">${LISTS.map(l=>{const n=members(l).length;return`<button class="li st" data-act="pp_openlist" data-id="${l.id}"><span class="lead sq ${l.sys?'pri':'ter'}">${ms(l.sys?'filter_alt':'playlist_add_check')}</span><span class="grow"><div class="t-body-l pp_ell">${esc(listName(l))}</div><div class="t-body-m muted pp_ell">${esc(rules(l))}</div></span><span class="t-label-l num">${n}</span></button>`}).join('')}</div>`}
function listView(){const l=LISTS.find(x=>x.id===st.lid),Mb=members(l);
 return`<div class="page-head"><div class="ph-back"><button class="icon-btn st" data-act="pp_back" aria-label="${t('back')}">${ms('arrow_back','flip')}</button><h1 class="t-headline pp_h">${esc(listName(l))}</h1></div>
 <div class="btn-row">${l.sys||!cM()?'':B('text','pp_dellist',T('delete'),0,'delete')}${cE()&&Mb.length?`<button class="btn filled has-icon st desk-only" data-act="pp_compose" data-to="${l.id}">${ms('send','flip')}${T('msg_list')}</button>`:''}</div></div>
 <div class="pp_info">${ms('filter_alt')}<div><div class="t-body-m">${esc(rules(l))}</div><div class="t-body-s muted">${T('auto')}</div></div></div>
 ${Mb.length?`<div class="t-label-m muted pp_cnt">${T('n_people',{n:Mb.length})}</div><div class="list">${Mb.map(p=>`<button class="li st pp_row" data-act="pp_open" data-id="${p.id}">${av(p)}<span class="grow"><div class="t-body-l pp_ell">${esc(nm(p))}</div><div class="t-body-m muted pp_ell">${esc(subOf(p))}</div></span>${sTag(p)}</button>`).join('')}</div>`:MH.emptyView('filter_alt_off',T('list_empty'),T('list_empty_sub'))}`}
function leadView(){const board=ROLES.filter(r=>r.g==='board'),staff=ROLES.filter(r=>r.g==='staff');
 const rrow=(r,sub,trail)=>{const p=PID(r.pid);return p?lnk(p,sub,trail):''};
 const soon=r=>r.e&&days(r.e)>=0&&days(r.e)<=60?`<span class="tag warn">${T('term_end',{d:fD(r.e)})}</span>`:'';
 return`${cE()&&PE.length?`<div class="btn-row" style="margin-bottom:16px">${B('tonal','pp_role',T('assign'),{g:'board'},'add')}</div>`:''}<div class="cols pp_nt"><div class="pp_stack section">${card(T('g_board'),board.length?`<div class="list">${board.map(r=>rrow(r,T('r_'+r.r)+' · '+term(r),soon(r))).join('')}</div>`:`<div class="empty">${T('board_empty')}</div>`,`<span class="t-body-s muted">${T('board_note')}</span>`)}
 ${card(T('staff_dir'),staff.length?`<div class="list">${staff.map(r=>{const p=PID(r.pid);return p?rrow(r,T('r_'+r.r)+(r.ext?' · '+T('ext',{n:r.ext}):''),cE()&&(p.email||p.ph)?`<button class="icon-btn st" aria-label="${T('message')}" title="${T('message')}" data-act="pp_compose" data-to="p:${p.id}">${ms(p.email?'mail':'sms')}</button>`:''):''}).join('')}</div>`:`<div class="empty">${T('staff_empty')}</div>`,`<span class="t-body-s muted">${T('staff_note')}</span>`)}</div>
 <div class="section">${card(T('coms'),`<div class="pp_cgrid">${COMS.map(c=>{const rs=ROLES.filter(r=>r.g===c),ch=rs.find(r=>r.r==='chair'),cp=ch&&PID(ch.pid);
  return`<div class="pp_com"><h3 class="t-title-s pp_h">${T('g_'+c)}</h3>${rs.length?`<div class="t-body-s muted">${cp?T('chair_is',{n:esc(nm(cp))}):T('nochair')}</div><div class="pp_avs">${rs.map(r=>PID(r.pid)).filter(Boolean).map(p=>`<button class="pp_avb st" data-act="pp_open" data-id="${p.id}" title="${esc(nm(p))}" aria-label="${esc(nm(p))}">${av(p,'sm')}</button>`).join('')}</div><div class="t-body-s muted">${T('n_people',{n:rs.length})}${rs[0]&&rs[0].e?' · '+T('until',{d:fMY(rs[0].e)}):''}</div>`:`<div class="t-body-s muted">${T('com_empty')}</div>`}</div>`}).join('')}</div>`)}</div></div>`}
function msgView(){if(!MSGS.length)return MH.emptyView('forward_to_inbox',T('nomsg'),T('nomsg_sub'),cE()?B('filled','pp_compose',T('newmsg'),0,'edit'):'');
 return`<p class="t-body-m muted pp_lead">${T('msg_intro')}</p><div class="list">${MSGS.map(m=>`<button class="li st" data-act="pp_msgopen" data-id="${m.id}"><span class="lead ${m.ch==='sms'?'ter':'pri'}">${ms(m.ch==='sms'?'sms':'mail')}</span><span class="grow"><div class="t-body-l pp_ell">${esc(m.ch==='sms'?m.body.slice(0,60):m.subj)}</div><div class="t-body-m muted pp_ell">${esc(m.label)} · ${T('n_sent',{n:m.n})} · ${fD(m.d)}</div></span><span class="tag neutral">${ms('schedule_send')}${T('not_sent')}</span></button>`).join('')}</div>`}
function profView(){const p=PID(st.pid),h=hhOf(p),hm=h?hhPeople(h.id).filter(x=>x.id!==p.id):[],R=rolesOf(p.id),why=voteWhy(p),e=cE(),pl=planOf(p.plan);
 const memAct=!e?'':p.st==='pending'?B('filled','pp_approve',T('approve'),{id:p.id},'how_to_reg'):p.st==='none'?B('filled','pp_apply',T('start_mem'),{id:p.id},'card_membership'):`<button class="btn ${p.st==='active'&&!due(p)?'outlined':'filled'} has-icon st" data-act="pp_renew" data-id="${p.id}">${ms('autorenew')}${T('renew')}</button>`;
 return`<div class="page-head"><div class="ph-back"><button class="icon-btn st" data-act="pp_back" aria-label="${t('back')}">${ms('arrow_back','flip')}</button><div class="t-title-l">${st.lid&&LISTS.find(x=>x.id===st.lid)?esc(listName(LISTS.find(x=>x.id===st.lid))):t('mod_people')}</div></div>
 ${e?`<div class="btn-row"><button class="icon-btn st" data-act="pp_star" data-id="${p.id}" aria-pressed="${p.star}" aria-label="${T('star')}" title="${T('star')}">${ms('star',p.star?'fill pp_star':'')}</button><button class="icon-btn st" data-act="pp_edit" data-id="${p.id}" aria-label="${T('edit')}" title="${T('edit')}">${ms('edit')}</button></div>`:''}</div>
 <section class="pp_hero">${av(p,'lg')}<div class="grow"><h1 class="t-headline pp_h">${esc(nm(p))}</h1><div class="t-body-m muted">${esc(R[0]?roleName(R[0]):h?L(h.n):'')}</div><div class="pp_tags" style="margin-top:8px">${sTag(p)}${elig(p)?`<span class="tag info">${ms('how_to_vote')}${T('can_vote')}</span>`:''}</div></div>
 ${e?`<div class="btn-row">${p.email?B('tonal','pp_compose',T('email'),{to:`p:${p.id}`,ch:'email'},'mail'):''}${p.ph?B('tonal','pp_compose',T('text'),{to:`p:${p.id}`,ch:'sms'},'sms'):''}</div>`:''}</section>
 <div class="cols"><div class="pp_stack section">
 ${card(T('contact'),MH.kv('mail',T('email'),p.email?esc(p.email):`<span class="muted">${T('missing')}</span>`)+MH.kv('call',T('phone'),`<span class="num">${esc(p.ph||'—')}</span>`)+MH.kv('home',T('address'),esc(h&&h.addr?h.addr:'—')),e?B('text','pp_edit',T('edit'),{id:p.id}):'')}
 ${card(T('household'),h?`<div class="t-body-m muted" style="margin-bottom:8px">${esc(L(h.n))}${p.role?' · '+esc(frName(p.role)):''}</div><div class="list">${hm.map(x=>lnk(x,[frName(x.role),T('s_'+x.st)].filter(Boolean).join(' · '))).join('')||`<div class="empty">${T('hh_alone')}</div>`}</div>`:`<div class="empty">${T('no_hh')}</div>`,h?B('text','pp_hh',T('open'),{id:h.id}):'')}
 ${card(T('notes'),`${e?`<textarea id="pp_note" class="pp_ta" placeholder="${T('note_ph')}" aria-label="${T('note_ph')}"></textarea><div class="btn-row" style="justify-content:flex-end;margin:8px 0">${B('tonal','pp_noteadd',T('note_add'),{id:p.id})}</div>`:''}<div class="pp_stack" style="gap:8px">${p.notes.map(n=>`<div class="pp_note"><div class="t-label-m muted num">${fD(n.d)} · ${esc(n.by||T('office'))}</div><div class="t-body-m">${esc(n.txt)}</div></div>`).join('')||(e?'':`<div class="empty">${T('no_notes')}</div>`)}</div>`)}
 </div><div class="pp_stack section">
 ${card(T('membership'),MH.kv('card_membership',T('plan'),pl?esc(pl.name)+` <span class="muted num">(${MH.money(pl.price)}/${T('yr')})</span>`:T('s_none'))+MH.kv('verified',T('status'),sTag(p))+(p.since?MH.kv('event',p.st==='pending'?T('applied_l'):T('member_since'),`<span class="num">${fD(p.since)}</span>`):'')+(p.exp?MH.kv('event_repeat',T('expires'),`<span class="num">${fD(p.exp)}</span>`+(p.exp>=TODAY?` <span class="muted">(${T('in_days',{n:days(p.exp)})})</span>`:'')):'')+
  MH.kv('how_to_vote',T('voting'),why?`<span class="tag bad">${T('not_elig')}</span><div class="t-body-s muted">${t(why,{d:GA?fD(GA.date):''})}</div>`:`<span class="tag ok">${T('elig')}</span>`)+(memAct?`<div class="btn-row" style="margin-top:8px">${memAct}</div>`:''))}
 ${card(T('involve'),R.length?`<div class="list">${R.map(r=>`<div class="li pp_li2"><span class="lead sq ${r.g==='board'?'pri':r.g==='staff'?'ter':'lo'}">${ms(r.g==='board'?'gavel':r.g==='staff'?'badge':'diversity_3')}</span><span class="grow"><div class="t-body-l">${esc(roleName(r))}</div><div class="t-body-m muted num">${esc(term(r))}${r.ext?' · '+esc(T('ext',{n:r.ext})):''}</div></span>${cM()?`<button class="icon-btn st" data-act="pp_rmrole" data-id="${r.id}" aria-label="${T('rmrole')}" title="${T('rmrole')}">${ms('close')}</button>`:''}</div>`).join('')}</div>`:`<div class="empty">${T('no_roles')}</div>`,e?B('text','pp_role',T('assign'),{id:p.id},'add'):'')}
${MH.workflowCard({module:'people',entity:'person',entityId:p.id,entityLabel:nm(p)})}
 ${MH.files.attach({module:'people',entity:'person',entityId:p.id,title:T('docs'),sensitive:true})}
 ${card(T('tags'),`<div class="pp_tags">${p.tags.map(k=>`<span class="tag neutral">${ms('sell')}${T('t_'+k)}</span>`).join('')||`<span class="muted">${T('no_tags')}</span>`}</div>`,e?B('text','pp_tags',T('edit'),{id:p.id}):'')}
 </div></div>`}

/* ---------- dialogs ---------- */
function personDlg(){const f=st.form,e=f.err||{},edit=!!f.id;
 const hhOpts=[['',T('hh_none')],['new',T('hh_new')],...HHS.map(h=>[h.id,L(h.n)])];
 openDlg(head(edit?T('edit_t'):T('add'))+`<div class="dlg-body"><div class="form">
 <div class="row2">${tf('pp_f_first',T('first'),f.first,{req:1,err:e.first,attrs:'data-autofocus autocomplete="off" maxlength="80"'})}${tf('pp_f_last',T('last'),f.last,{req:1,err:e.last,attrs:'autocomplete="off" maxlength="80"'})}</div>
 ${tf('pp_f_email',T('email'),f.email,{type:'email',err:e.email,help:T('contact_help'),attrs:'autocomplete="off"'})}
 ${tf('pp_f_phone',T('phone'),f.ph,{type:'tel',err:e.ph,help:T('phone_help'),attrs:'autocomplete="off"'})}
 ${sel('pp_f_hh',T('household'),hhOpts,f.hh)}
 ${f.hh==='new'?tf('pp_f_addr',T('address'),f.addr,{err:e.addr,req:1}):''}
 ${f.hh?sel('pp_f_role',T('fr_l'),[['',T('fr_none')],...FROLES.map(r=>[r,frName(r)])],f.role||''):''}
 ${edit||!PLANS.length?'':sel('pp_f_plan',T('plan'),[['',T('plan_none')],...PLANS.map(x=>[x.id,planLabel(x)])],f.plan)}
 ${!edit&&f.plan?`<div class="switch-row"><div><div class="t-body-l">${T('paid_now')}</div><div class="t-body-s muted">${t(f.paid?'pp_paid_on2':'pp_paid_off')}</div></div><button type="button" class="switch st ${f.paid?'on':''}" role="switch" aria-checked="${!!f.paid}" aria-label="${T('paid_now')}" data-act="pp_f_paid"></button></div>`:''}
 <div><div class="t-label-l" style="margin-bottom:8px">${T('tags')}</div><div class="pp_tags">${TAGS.map(k=>chip('pp_f_tag',k,f.tags.includes(k),T('t_'+k))).join('')}</div></div>
 </div></div>`+foot(cancelBtn()+`<button class="btn filled st" data-act="pp_f_save">${edit?t('save'):T('add')}</button>`))}
function collectForm(){const f=st.form;if(!f)return;const g=id=>document.getElementById(id);
 if(g('pp_f_first'))f.first=g('pp_f_first').value;if(g('pp_f_last'))f.last=g('pp_f_last').value;if(g('pp_f_email'))f.email=g('pp_f_email').value;if(g('pp_f_phone'))f.ph=g('pp_f_phone').value;
 if(g('pp_f_hh'))f.hh=g('pp_f_hh').value;if(g('pp_f_role'))f.role=g('pp_f_role').value;if(g('pp_f_addr'))f.addr=g('pp_f_addr').value;if(g('pp_f_plan'))f.plan=g('pp_f_plan').value}
function famOf(p,planId){const x=planOf(planId);return x&&x.cov&&p.hh?hhPeople(p.hh).filter(o=>o.id!==p.id&&o.st!=='none'&&o.st!=='pending'&&o.plan===planId):[]}
function noPlansDlg(title){openDlg(head(title)+`<div class="dlg-body">${MH.emptyView('card_membership',T('no_plans'),T(cM()?'no_plans_sub':'need_plan'),cM()?B('tonal','pp_plan',T('plan_add'),0,'add'):'')}</div>`+foot(cancelBtn()))}
function renewDlg(id){const p=PID(id),f=st.rn;if(!p)return;
 if(!PLANS.length){noPlansDlg(T('renew_t'));return}
 if(!planOf(f.plan))f.plan=PLANS[0].id;const pl=planOf(f.plan),base=p.exp&&p.exp>TODAY?p.exp:TODAY,fam=famOf(p,f.plan);
 openDlg(head(f.ap?T('approve_t'):T('renew_t'))+`<div class="dlg-body"><div class="form">
 <div class="pp_top">${av(p)}<div class="grow"><div class="t-title-m">${esc(nm(p))}</div><div class="t-body-m muted">${sTag(p)}</div></div></div>
 ${sel('pp_rn_plan',T('plan'),PLANS.map(x=>[x.id,planLabel(x)]),f.plan)}
 <div><div class="t-label-l" style="margin-bottom:8px">${T('method')}</div>${seg('pp_rn_m',[['cash',T('m_cash'),'payments'],['card',T('m_card'),'credit_card'],['check',T('m_check'),'receipt_long']],f.m)}</div>
 ${f.m==='card'?`<div class="pp_info" style="margin-top:0">${ms('info')}<div class="t-body-m">${T('card_note')}</div></div>`:''}
 <div class="total-row"><span>${T('total')}</span><b class="t-title-l num">${MH.money(pl.price)}</b></div>
 ${MH.kv('event_repeat',T('new_exp'),`<span class="num">${fD(addY(base))}</span>`)}
 ${fam.length?`<div class="pp_info">${ms('family_restroom')}<div class="t-body-m">${T('fam_cov',{n:fam.map(nm).map(esc).join(sep())})}</div></div>`:''}
 ${p.st==='expired'?`<div class="pp_info">${ms('info')}<div class="t-body-m">${T('lapsed')}</div></div>`:''}
 </div></div>`+foot(cancelBtn()+`<button class="btn filled st" data-act="pp_rn_save" data-id="${id}">${T('record',{a:MH.money(pl.price)})}</button>`))}
function composeDlg(){const c=st.cm,R=recips(c.to),ok=R.filter(p=>c.ch==='email'?p.email:p.ph),skip=R.length-ok.length,e=c.err||{};
 const opts=[...(c.to==='sel'?[['sel',toName('sel')]]:[]),...(c.to&&c.to.startsWith('p:')?[[c.to,toName(c.to)]]:[]),...LISTS.map(l=>[l.id,listName(l)+' ('+members(l).length+')'])];
 if(c.step===2){const r0=ok[0],fill=s=>s.split('{first}').join(r0?first(r0):'');
  openDlg(head(T('preview'),'arrow_back','pp_cm_back')+`<div class="dlg-body">
  ${MH.kv(c.ch==='sms'?'sms':'mail',T('to'),esc(toName(c.to))+` <span class="muted">· ${T('n_people',{n:ok.length})}</span>`)}
  ${skip?`<div class="pp_info">${ms('info')}<div class="t-body-m">${t(c.ch==='sms'?'pp_skip_ph':'pp_skip_em',{n:skip})}</div></div>`:''}
  <div class="t-label-m muted" style="margin:12px 0 8px">${T('as_seen',{n:r0?esc(nm(r0)):''})}</div>
  ${c.ch==='email'?`<div class="pp_mail"><div class="t-body-s muted">${T('from',{o:esc(MH.org?MH.org.name:'')})}</div><div class="t-title-m" style="margin:4px 0 12px">${esc(fill(c.subj))}</div><div class="t-body-m">${esc(fill(c.body))}</div></div>`
   :`<div class="pp_phone"><div class="pp_bub">${esc(fill(c.body))}</div></div>`}
  <div class="pp_info">${ms('info')}<div class="t-body-m">${T('msg_note')}</div></div></div>`+foot(`${B('text','pp_cm_back',T('edit'),0)}<button class="btn filled has-icon st" data-act="pp_cm_send">${ms('save')}${T('save_msg')}</button>`));return}
 openDlg(head(T('newmsg'))+`<div class="dlg-body"><div class="form">
 ${seg('pp_cm_ch',[['email',T('email'),'mail'],['sms',T('text'),'sms']],c.ch)}
 ${sel('pp_c_to',T('to'),opts,c.to,e.to)}
 <div class="t-body-s muted" id="pp_c_n" style="margin-top:-12px">${T('reach',{n:ok.length})}${skip?' · '+t(c.ch==='sms'?'pp_skip_ph':'pp_skip_em',{n:skip}):''}</div>
 ${c.ch==='email'?tf('pp_c_subj',T('subject'),c.subj,{req:1,err:e.subj,attrs:'autocomplete="off" maxlength="200"'}):''}
 <label class="tf ${e.body?'err':''}"><textarea id="pp_c_body" maxlength="10000" ${e.body?'aria-invalid="true"':''}>${esc(c.body)}</textarea><span class="lbl">${T('message')} *</span><span class="help" id="pp_c_cnt">${e.body||(c.ch==='sms'?T('sms_cnt',{n:c.body.length}):T('merge_help'))}</span></label>
 <div class="pp_tags">${chip('pp_cm_ins','first',false,ms('person_add')+T('ins_first'))}${chip('pp_cm_tpl','renew',false,ms('description')+T('tpl_use'))}</div>
 </div></div>`+foot(cancelBtn()+B('filled','pp_cm_next',T('preview'),0)))}
function listDlg(){const b=st.lb,n=members(b).length;
 openDlg(head(T('newlist'))+`<div class="dlg-body"><div class="form">
 ${tf('pp_lb_name',T('list_name'),b.name,{req:1,err:b.err,attrs:'data-autofocus autocomplete="off" maxlength="80"'})}
 <div><div class="t-label-l" style="margin-bottom:8px">${T('match')}</div>${seg('pp_lb_m',[['all',T('m_all')],['any',T('m_any')]],b.match)}</div>
 ${b.conds.map(([f,v],i)=>`<div class="pp_cond">${sel('pp_lb_f'+i,T('field'),Object.keys(FIELDS).map(k=>[k,T('lf_'+k)]),f)}${sel('pp_lb_v'+i,T('value'),FIELDS[f].map(x=>[x,vName(f,x)]),v)}<button class="icon-btn st" data-act="pp_lb_rm" data-i="${i}" aria-label="${T('rm_cond')}" ${b.conds.length<2?'disabled':''}>${ms('close')}</button></div>`).join('')}
 ${b.conds.length<4?`<div>${B('text','pp_lb_add',T('add_cond'),0,'add')}</div>`:''}
 <div class="total-row"><span>${T('matches')}</span><b class="t-title-l num">${n}</b></div>
 </div></div>`+foot(cancelBtn()+B('filled','pp_lb_save',T('save_list'),0)))}
/* ---------- wizards (wave 3): add a household, membership application, import a contact list ----------
   Modeled on Planning Center People (add household; import with column matching and duplicate matching),
   Breeze ChMS (add family with family roles; online membership form) and Salesforce Nonprofit (household accounts).
   Each wizard has a review step; a closed wizard keeps its draft until reload (core MH.wizard). */
let WCUR=null;
const openW=(cfg,init)=>{WCUR=MH.wizard(cfg);WCUR.open(init);return WCUR};
/* wizard helpers: segmented choice and switch that write straight into the wizard's values */
const wseg=(k,opts,val)=>`<div class="seg full" role="group">${opts.map(([v,l,ic])=>`<button type="button" class="st ${v===val?'on':''}" data-act="pp_wset" data-k="${k}" data-v="${esc(v)}" aria-pressed="${v===val}">${v===val?ms('check'):ic?ms(ic):''}${l}</button>`).join('')}</div>`;
const wsw=(k,on,lbl,sub)=>`<div class="switch-row"><div><div class="t-body-l">${lbl}</div>${sub?`<div class="t-body-s muted">${sub}</div>`:''}</div><button type="button" class="switch st ${on?'on':''}" role="switch" aria-checked="${!!on}" aria-label="${esc(lbl)}" data-act="pp_wset" data-k="${k}" data-v="!"></button></div>`;
const info=(ic,html)=>`<div class="pp_info">${ms(ic)}<div class="t-body-m">${html}</div></div>`;
const rd=map=>{const o={};for(const k in map){const x=MH.val(map[k]);if(x!==undefined)o[k]=x}return o};
const methodSeg=(k,v)=>`<div><div class="t-label-l" style="margin-bottom:8px">${T('method')}</div>${wseg(k,[['cash',T('m_cash'),'payments'],['card',T('m_card'),'credit_card'],['check',T('m_check'),'receipt_long']],v)}</div>${v==='card'?info('info',T('card_note')):''}`;
const planOpts=(k,val)=>`<div class="pp_opts" role="radiogroup" aria-label="${T('plan')}">${PLANS.map(x=>`<button type="button" class="pp_opt st ${x.id===val?'on':''}" role="radio" aria-checked="${x.id===val}" data-act="pp_wset" data-k="${k}" data-v="${x.id}"><span class="lead sq ${x.id===val?'pri':'lo'}">${ms(x.cov?'family_restroom':'card_membership')}</span><span class="grow"><span class="t-body-l">${esc(x.name)}</span><span class="t-body-s muted num">${MH.money(x.price)} / ${T('yr')}${x.cov?' · '+T('plan_cov'):''}</span></span>${x.id===val?ms('check_circle','fill pp_pick'):''}</button>`).join('')}</div>`;
const expFrom=p=>addY(p&&p.exp&&p.exp>TODAY?p.exp:TODAY);

/* ===== 1. Membership application (Breeze online membership form; Planning Center People membership forms) ===== */
const applyCands=()=>PE.filter(p=>p.st==='none'||p.st==='expired').sort(byName);
function applyW(pid){if(!PLANS.length){noPlansDlg(T('ap_t'));return}const C=applyCands();
 const init=pid?{who:'existing',pid}:null;
 return openW({id:'people.apply',title:T('ap_t'),finishLabel:T('ap_finish'),
  initial:{who:C.length?'existing':'new',pid:'',first:'',last:'',email:'',ph:'',plan:planOf(LAST.plan)?LAST.plan:PLANS[0].id,paid:true,m:LAST.m},
  steps:[
   {id:'who',title:T('ap_s1'),sub:T('ap_s1sub'),
    render:(v,e)=>{const C=applyCands();const ex=v.who==='existing'&&C.length;
     return(C.length?wseg('who',[['existing',T('ap_existing'),'person_search'],['new',T('ap_new'),'person_add']],v.who):'')+
     (ex?MH.field({id:'pp_ap_pid',label:T('person'),kind:'select',value:v.pid,options:[['',T('ap_pick')],...C.map(p=>[p.id,nm(p)+' · '+T('s_'+p.st)])],err:e.pid,help:T('ap_pick_help'),autofocus:true})
     :`<div class="row2">${MH.field({id:'pp_ap_first',label:T('first'),value:v.first,err:e.first,autofocus:true,attrs:'maxlength="80" autocomplete="off"'})}${MH.field({id:'pp_ap_last',label:T('last'),value:v.last,err:e.last,attrs:'maxlength="80" autocomplete="off"'})}</div>`+
      MH.field({id:'pp_ap_email',label:T('email'),kind:'email',value:v.email,err:e.email,help:T('contact_help'),attrs:'autocomplete="off" maxlength="200"'})+
      MH.field({id:'pp_ap_ph',label:T('phone'),kind:'tel',value:v.ph,err:e.ph,help:T('phone_help'),optional:true,attrs:'autocomplete="off" maxlength="30"'}))},
    read:()=>rd({pid:'pp_ap_pid',first:'pp_ap_first',last:'pp_ap_last',email:'pp_ap_email',ph:'pp_ap_ph'}),
    validate:v=>{if(v.who==='existing'&&applyCands().length)return PID(v.pid)?null:{pid:T('ap_pick_err')};return contactErr(v)},
    summary:v=>{if(v.who==='existing'&&PID(v.pid)){const p=PID(v.pid);return[[T('person'),esc(nm(p))],[T('status'),esc(T('s_'+p.st))]]}
     return[[T('person'),esc((v.first+' '+v.last).trim())],[T('email'),esc(v.email)],[T('phone'),esc(phFmt(v.ph||'')||v.ph)]]}},
   {id:'plan',title:T('plan'),sub:T('ap_s2sub'),
    render:v=>{if(!planOf(v.plan))v.plan=PLANS[0].id;const pl=planOf(v.plan),p=v.who==='existing'&&PID(v.pid),h=p&&hhOf(p);
     return planOpts('plan',v.plan)+(pl.cov?info('family_restroom',h?T('ap_cov_hh',{h:esc(L(h.n))}):T('ap_cov_none')):'')},
    validate:v=>planOf(v.plan)?null:{plan:T('ap_plan_err')},
    summary:v=>[[T('plan'),esc(planOf(v.plan)?planLabel(planOf(v.plan)):'')]]},
   {id:'pay',title:T('ap_s3'),sub:T('ap_s3sub'),
    render:v=>wsw('paid',v.paid,T('paid_now'),v.paid?T('ap_paid_on'):T('ap_paid_off'))+(v.paid?methodSeg('m',v.m):info('hourglass_top',T('ap_pending_note'))),
    summary:v=>v.paid?[[T('method'),esc(T('m_'+v.m))],[T('total'),`<span class="num">${MH.money(planOf(v.plan)?planOf(v.plan).price:0)}</span>`]]:[[T('status'),esc(T('s_pending'))]]}],
  review:{render:v=>{const pl=planOf(v.plan),p=v.who==='existing'&&PID(v.pid);return pl?info(v.paid?'verified':'hourglass_top',v.paid?T('ap_rev_paid',{a:MH.money(pl.price),d:fD(expFrom(p))}):T('ap_rev_pend')):''}},
  onFinish:async(v,btn)=>{const pl=planOf(v.plan);if(!pl)return null;LAST.plan=pl.id;LAST.m=v.m;let p=v.who==='existing'&&applyCands().length?PID(v.pid):null,id=p&&p.id,label;
   if(!p){const fn=v.first.trim().replace(/\s+/g,' '),ln=v.last.trim().replace(/\s+/g,' ');label=fn+' '+ln;
    const r=await MH.mutate('PpAddPerson',{firstName:fn,lastName:ln,email:v.email.trim().toLowerCase()||null,phone:v.ph?phFmt(v.ph):null,householdId:null,tags:null,status:'pending',planId:pl.id,appliedOn:iso(TODAY),familyRole:null,summary:label+' · '+pl.name},{btn});if(!r)return null;id=r.ppPerson_insert.id}
   else label=nm(p);
   let ok=true;
   if(v.paid){const group=p?[p,...famOf(p,pl.id)]:[{id,st:'pending'}];const exp=expFrom(p);
    try{await MH.db.m('PpRecordDues',{personId:id,planId:pl.id,amountCents:Math.round(pl.price*100),method:v.m,paidOn:iso(TODAY),periodEnd:iso(exp),activeIds:group.map(x=>x.id),restartIds:group.filter(x=>x.st!=='active').map(x=>x.id),summary:label+' · '+pl.name})}
    catch(e){ok=false;snack(T('ap_pay_fail',{e:e.message}),'error')}}
   else if(p){const r=await MH.mutate('PpApplyMembership',{id,planId:pl.id,appliedOn:iso(TODAY),summary:label+' · '+pl.name},{btn});if(!r)return null}
   await reload();st.pid=id;st.lid=null;st.sel=null;goPeople();if(ok)snack(v.paid?T('renewed',{n:label,d:fD(expFrom(p))}):T('ap_saved',{n:label}),v.paid?'verified':'hourglass_top');return true}},init)}

/* ===== 2. Add a household (Planning Center "Add household", Breeze "Add family", Salesforce NPSP household account) ===== */
const blankMem=(role,last)=>({first:'',last:last||'',role,email:'',ph:''});
function hhW(){return openW({id:'people.household',title:T('hw_t'),finishLabel:T('hw_finish'),
  initial:{fam:'',addr:'',mem:[blankMem('head','')],plan:'',paid:true,m:LAST.m},
  steps:[
   {id:'home',title:T('household'),sub:T('hw_s1sub'),
    render:(v,e)=>MH.field({id:'pp_hw_fam',label:T('hw_fam'),value:v.fam,err:e.fam,help:T('hw_fam_help'),autofocus:true,attrs:'maxlength="70" autocomplete="off"'})+
     MH.field({id:'pp_hw_addr',label:T('address'),value:v.addr,optional:true,help:T('hw_addr_help'),attrs:'maxlength="200" autocomplete="off"'}),
    read:()=>rd({fam:'pp_hw_fam',addr:'pp_hw_addr'}),
    validate:v=>v.fam?null:{fam:T('hw_fam_err')},
    summary:v=>[[T('hw_name'),esc(T('hh_name',{n:v.fam}))],[T('address'),esc(v.addr)]]},
   {id:'mem',title:T('hw_s2'),sub:T('hw_s2sub'),
    render:(v,e)=>v.mem.map((m,i)=>`<section class="pp_mrow" aria-label="${T('hw_person',{n:i+1})}"><div class="pp_mrow-h"><span class="t-title-s">${i===0?T('hw_main'):T('hw_person',{n:i+1})}</span>${i?`<button type="button" class="icon-btn st" data-act="pp_hw_rm" data-i="${i}" aria-label="${T('hw_rm')}" title="${T('hw_rm')}">${ms('close')}</button>`:''}</div>
     <div class="row2">${MH.field({id:'pp_hw_f'+i,label:T('first'),value:m.first,err:e['first'+i],autofocus:i===v.mem.length-1,attrs:'maxlength="80" autocomplete="off"'})}${MH.field({id:'pp_hw_l'+i,label:T('last'),value:m.last||v.fam,err:e['last'+i],attrs:'maxlength="80" autocomplete="off"'})}</div>
     ${MH.field({id:'pp_hw_r'+i,label:T('fr_l'),kind:'select',value:m.role,options:FROLES.map(r=>[r,frName(r)])})}
     <div class="row2">${MH.field({id:'pp_hw_e'+i,label:T('email'),kind:'email',value:m.email,err:e['email'+i],optional:i>0,attrs:'maxlength="200" autocomplete="off"'})}${MH.field({id:'pp_hw_p'+i,label:T('phone'),kind:'tel',value:m.ph,err:e['ph'+i],optional:true,attrs:'maxlength="30" autocomplete="off"'})}</div>
     ${i===0?`<div class="t-body-s muted">${T('hw_main_help')}</div>`:''}</section>`).join('')+(v.mem.length<12?`<div>${B('text','pp_hw_add',T('hw_add'),0,'person_add')}</div>`:''),
    read:v=>({mem:v.mem.map((m,i)=>{const g=id=>{const x=MH.val(id+i);return x===undefined?null:x};return{first:g('pp_hw_f')??m.first,last:g('pp_hw_l')??m.last,role:g('pp_hw_r')??m.role,email:g('pp_hw_e')??m.email,ph:g('pp_hw_p')??m.ph}})}),
    validate:v=>{const e={},taken=new Set();v.mem.forEach((m,i)=>{const x=contactErr({...m,noContact:i>0},null,taken);for(const k in x)e[k+i]=x[k];
      const em=(m.email||'').toLowerCase(),pf=m.ph?phFmt(m.ph):'';if(em)taken.add('e:'+em);if(pf)taken.add('p:'+pf)});return e},
    summary:v=>v.mem.map(m=>[frName(m.role),esc((m.first+' '+m.last).trim())+(m.email||m.ph?` <span class="muted">· ${esc(m.email||phFmt(m.ph)||m.ph)}</span>`:'')])},
   {id:'plan',title:T('membership'),sub:T('hw_s3sub'),skip:()=>!PLANS.length,
    render:v=>{const pl=planOf(v.plan),cov=hwCovered(v);
     return MH.field({id:'pp_hw_plan',label:T('plan'),kind:'select',value:v.plan,options:[['',T('hw_noplan')],...PLANS.map(x=>[x.id,planLabel(x)])],help:T('hw_plan_help'),attrs:'data-pp-redraw="1"'})+
      (pl?info(pl.cov?'family_restroom':'person',T(pl.cov?'hw_cov_fam':'hw_cov_one',{n:cov.map(m=>esc(m.first||'?')).join(sep())}))+wsw('paid',v.paid,T('paid_now'),v.paid?T('ap_paid_on'):T('ap_paid_off'))+(v.paid?methodSeg('m',v.m):''):'')},
    read:()=>rd({plan:'pp_hw_plan'}),
    summary:v=>{const pl=planOf(v.plan);if(!pl)return[[T('plan'),esc(T('hw_noplan'))]];return[[T('plan'),esc(planLabel(pl))],[T('hw_covers'),esc(hwCovered(v).map(m=>m.first).join(sep()))],v.paid?[T('method'),esc(T('m_'+v.m))]:[T('status'),esc(T('s_pending'))]]}}],
  onFinish:async(v,btn)=>{const pl=planOf(v.plan),cov=new Set(pl?hwCovered(v):[]);LAST.m=v.m;if(pl)LAST.plan=pl.id;
   const r=await MH.mutate('PpAddHousehold',{name:T('hh_name',{n:v.fam.trim()}),address:v.addr||null},{btn});if(!r)return null;const hid=r.ppHousehold_insert.id;
   const ids=[];let bad=0;
   for(const m of v.mem){const on=cov.has(m),fn=m.first.trim().replace(/\s+/g,' '),ln=(m.last||v.fam).trim().replace(/\s+/g,' ');
    try{const x=await MH.db.m('PpAddPerson',{firstName:fn,lastName:ln,email:(m.email||'').toLowerCase()||null,phone:m.ph?phFmt(m.ph):null,householdId:hid,tags:null,status:on?'pending':'none',planId:on?pl.id:null,appliedOn:on?iso(TODAY):null,familyRole:m.role,summary:fn+' '+ln});
     if(on)ids.push(x.ppPerson_insert.id)}catch(e){bad++;snack(e.message,'error')}}
   if(pl&&v.paid&&ids.length){try{await MH.db.m('PpRecordDues',{personId:ids[0],planId:pl.id,amountCents:Math.round(pl.price*100),method:v.m,paidOn:iso(TODAY),periodEnd:iso(addY(TODAY)),activeIds:ids,restartIds:ids,summary:T('hh_name',{n:v.fam})+' · '+pl.name})}catch(e){bad++;snack(T('ap_pay_fail',{e:e.message}),'error')}}
   await reload();st.tab='hh';st.pid=st.lid=null;st.sel=null;goPeople();if(!bad)snack(T('hw_done',{n:T('hh_name',{n:v.fam}),c:v.mem.length}),'home');return true}})}
function hwCovered(v){const pl=planOf(v.plan);if(!pl)return[];return pl.cov?v.mem.filter(m=>m.role!=='child'):v.mem.slice(0,1)}

/* ===== 3. Import a contact list (Planning Center People import: upload, match columns, match duplicates, review) ===== */
const SAMPLE='First name,Last name,Email,Mobile phone,Tags\nSumaya,Karim,sumaya.karim@example.com,(408) 555-0190,volunteer\nIdris,Bakr,idris.bakr@example.com,408-555-0191,"parent;newcomer"\nNoura,Salem,noura.salem@example,(408) 555-0192,';
const IMF=['','name','first','last','email','phone','tags'];
/* RFC 4180 CSV: quoted fields, doubled quotes, CRLF; delimiter guessed from the first line (comma, semicolon or tab) */
function csvCells(txt){txt=String(txt||'').replace(/^﻿/,'');const l0=txt.split(/\r?\n/,1)[0]||'',cnt=c=>l0.split(c).length-1,dl=[',',';','\t'].sort((a,b)=>cnt(b)-cnt(a))[0];
 const R=[];let row=[],cur='',q=false;const push=()=>{row.push(cur);cur='';if(row.some(x=>x.trim()))R.push(row.map(x=>x.trim()));row=[]};
 for(let i=0;i<txt.length&&R.length<=1001;i++){const ch=txt[i];
  if(q){if(ch==='"'){if(txt[i+1]==='"'){cur+='"';i++}else q=false}else cur+=ch}
  else if(ch==='"'&&!cur.trim())q=true;else if(ch===dl){row.push(cur);cur=''}else if(ch==='\n'||ch==='\r'){if(ch==='\r'&&txt[i+1]==='\n')i++;push()}else cur+=ch}
 if(cur||row.length)push();return R}
function imGuess(cells,head){const H=cells[0]||[],D=cells[head?1:0]||[],used=new Set();
 const byHead=h=>{h=h.toLowerCase();return/first|given|الاسم الأول/.test(h)?'first':/last|surname|family|اسم العائلة|العائلة|اللقب/.test(h)?'last':/mail|بريد/.test(h)?'email':/phone|mobile|cell|tel|هاتف|جوال|موبايل/.test(h)?'phone':/tag|وسم|وسوم/.test(h)?'tags':/name|الاسم/.test(h)?'name':''};
 const byData=x=>/@/.test(x)?'email':(x.replace(/\D/g,'').length>=10&&!/[a-z]/i.test(x))?'phone':/\s/.test(x)&&/\p{L}/u.test(x)?'name':'';
 return H.map((h,i)=>{let k=head?byHead(h):byData(D[i]||'');if(k&&used.has(k))k='';if(k)used.add(k);return k})}
function imRows(v){const cells=csvCells(v.text),data=(v.head?cells.slice(1):cells).slice(0,1000),map=v.map||[],seen=new Set();
 const col=(r,k)=>{const i=map.indexOf(k);return i<0?'':(r[i]||'').trim()};
 return data.map((r,n)=>{let first=col(r,'first'),last=col(r,'last');const full=col(r,'name');
  if(full&&!first&&!last){const parts=full.split(/\s+/).filter(Boolean);first=parts[0]||'';last=parts.slice(1).join(' ')}
  const email=col(r,'email').toLowerCase(),phr=col(r,'phone'),pf=phr?phFmt(phr):'',name=(first+' '+last).trim();
  const tags=col(r,'tags').split(/[;|,]/).map(x=>x.trim().toLowerCase()).filter(Boolean).map(x=>TAGS.find(k=>k===x||T('t_'+k).toLowerCase()===x)).filter(Boolean);
  let err='';const dupe=PE.find(p=>(email&&p.email===email)||(pf&&p.ph===pf))||null;
  if(!name)err=T('im_noname');else if(!first||!last)err=T('im_onename');else if(!email&&!phr)err=T('e_contact');else if(email&&!EMRE.test(email))err=T('e_email');else if(phr&&!pf)err=T('e_phone');
  else if((email&&seen.has('e:'+email))||(pf&&seen.has('p:'+pf)))err=T('im_twice');
  if(email)seen.add('e:'+email);if(pf)seen.add('p:'+pf);
  const add=dupe&&!err?{email:!dupe.email&&email?email:'',ph:!dupe.ph&&pf?pf:'',tags:tags.filter(k=>!dupe.tags.includes(k))}:null;
  return{line:n+(v.head?2:1),name,first,last,email,ph:pf||'',tags,err,dupe:err?null:dupe,add,fill:!!(add&&(add.email||add.ph||add.tags.length))}})}
const imCount=v=>{const R=imRows(v);const ok=R.filter(r=>!r.err&&!r.dupe).length,dup=R.filter(r=>r.dupe).length,fill=R.filter(r=>r.fill).length,bad=R.filter(r=>r.err).length;return{R,ok,dup,fill,bad,go:ok+(v.dup==='fill'?fill:0)}};
function importW(){return openW({id:'people.import',title:T('import_t'),finishLabel:T('im_finish'),
  initial:{text:'',head:true,map:null,dup:LAST.dup,tag:LAST.tag},
  steps:[
   {id:'file',title:T('im_s1'),sub:T('im_help'),
    render:(v,e)=>`<label class="photo-btn st" style="width:100%">${ms('upload_file')}<span>${T('im_choose')}</span><input type="file" id="pp_iw_file" accept=".csv,text/csv,text/plain"></label>`+
     MH.field({id:'pp_iw_text',label:T('im_paste'),kind:'textarea',value:v.text,err:e.text,help:T('im_cols2'),attrs:'spellcheck="false" style="height:160px;font-family:monospace;font-size:13px"'})+
     `<div>${B('text','pp_iw_sample',T('im_sample'),0,'description')}</div>`,
    read:v=>{const x=MH.val('pp_iw_text');if(x===undefined)return null;const text=x;return text===v.text?{text}:{text,map:null,head:true}},
    validate:v=>{const c=csvCells(v.text);return !v.text.trim()?{text:T('im_empty')}:c.length<1?{text:T('im_empty')}:c.length>1001?{text:T('im_many')}:null},
    summary:v=>[[T('im_rows'),`<span class="num">${Math.max(0,csvCells(v.text).length-(v.head?1:0))}</span>`]]},
   {id:'map',title:T('im_s2'),sub:T('im_s2sub'),
    render:(v,e)=>{const cells=csvCells(v.text),H=cells[0]||[],D=cells[v.head?1:0]||[];if(!v.map||v.map.length!==H.length)v.map=imGuess(cells,v.head);
     return wsw('head',v.head,T('im_head'),T('im_head_sub'))+(e.map?`<div class="si-err wz-err" role="alert">${ms('error')}<span>${esc(e.map)}</span></div>`:'')+
      `<div class="pp_imap">${H.map((h,i)=>MH.field({id:'pp_iw_m'+i,label:v.head&&h?h:T('im_coln',{n:i+1}),kind:'select',value:v.map[i]||'',options:IMF.map(k=>[k,T('imf_'+(k||'skip'))]),help:D[i]?T('im_eg',{x:D[i].slice(0,40)}):T('im_blank')})).join('')}</div>`},
    read:v=>{const H=(csvCells(v.text)[0]||[]);if(MH.val('pp_iw_m0')===undefined)return null;return{map:H.map((_,i)=>MH.val('pp_iw_m'+i)||'')}},
    validate:v=>{const m=v.map||[];const twice=IMF.find(k=>k&&m.filter(x=>x===k).length>1);
     if(twice)return{map:T('im_map_twice',{f:T('imf_'+twice)})};if(!m.includes('name')&&!(m.includes('first')&&m.includes('last')))return{map:T('im_map_name')};
     if(!m.includes('email')&&!m.includes('phone'))return{map:T('im_map_contact')};return null},
    summary:v=>(v.map||[]).map((k,i)=>k?[T('imf_'+k),esc((v.head&&(csvCells(v.text)[0]||[])[i])||T('im_coln',{n:i+1}))]:null).filter(Boolean)},
   {id:'check',title:T('im_s3'),sub:T('im_s3sub'),
    render:(v,e)=>{const c=imCount(v);const issues=c.R.filter(r=>r.err||r.dupe).slice(0,100);
     return`<div class="mini-stats pp_imstats"><div><b class="num">${c.ok}</b><span>${T('im_new')}</span></div><div><b class="num">${c.dup}</b><span>${T('im_dups')}</span></div><div><b class="num">${c.bad}</b><span>${T('im_bad')}</span></div></div>`+
      (e.go?`<div class="si-err wz-err" role="alert">${ms('error')}<span>${esc(e.go)}</span></div>`:'')+
      (c.dup?`<div><div class="t-label-l" style="margin-bottom:8px">${T('im_dupq')}</div>${wseg('dup',[['skip',T('im_dup_skip')],['fill',T('im_dup_fill')]],v.dup)}<div class="t-body-s muted" style="margin-top:6px">${T(v.dup==='fill'?'im_dup_fill_h':'im_dup_skip_h',{n:c.fill})}</div></div>`:'')+
      MH.field({id:'pp_iw_tag',label:T('im_tag'),kind:'select',value:v.tag,options:[['',T('im_tag_none')],...TAGS.map(k=>[k,T('t_'+k)])],help:T('im_tag_help')})+
      (issues.length?`<div class="t-title-s">${T('im_issues')}</div><div class="list">${issues.map(r=>`<div class="li pp_li2"><span class="lead ${r.err?'hi':'lo'}">${ms(r.err?'error':'content_copy')}</span><span class="grow"><div class="t-body-l pp_ell">${esc(r.name||'—')} <span class="t-body-s muted num">· ${T('im_line',{n:r.line})}</span></div><div class="t-body-m ${r.err?'pp_bad':'muted'}">${esc(r.err||T('im_dupe',{n:nm(r.dupe)})+(v.dup==='fill'?' · '+(r.fill?T('im_willfill'):T('im_nothing')):''))}</div></span></div>`).join('')}</div>`:'')},
    read:()=>rd({tag:'pp_iw_tag'}),
    validate:v=>imCount(v).go?null:{go:T('im_none_go')},
    summary:v=>{const c=imCount(v);return[[T('im_new'),`<span class="num">${c.ok}</span>`],[T('im_dups'),`<span class="num">${c.dup}</span> · ${esc(T(v.dup==='fill'?'im_dup_fill':'im_dup_skip'))}`],[T('im_bad'),`<span class="num">${c.bad}</span>`],[T('im_tag'),esc(v.tag?T('t_'+v.tag):T('im_tag_none'))]]}}],
  review:{render:v=>info('fact_check',T('im_rev',{n:imCount(v).go}))},
  onFinish:async(v,btn)=>{LAST.dup=v.dup;LAST.tag=v.tag;const c=imCount(v);const todo=c.R.filter(r=>!r.err&&(!r.dupe||(v.dup==='fill'&&r.fill)));let ok=0,up=0,bad=0,k=0;
   for(const r of todo){k++;if(btn&&btn.isConnected)btn.textContent=T('im_prog',{a:k,b:todo.length});
    try{if(r.dupe){const p=r.dupe,tg=[...new Set([...p.tags,...r.add.tags,...(v.tag&&!p.tags.includes(v.tag)?[v.tag]:[])])];
      await MH.db.m('PpUpdatePerson',{id:p.id,firstName:p.first,lastName:p.last,email:p.email||r.add.email||null,phone:p.ph||r.add.ph||null,householdId:p.hh||null,tags:tg.join(',')||null,familyRole:p.role||null,summary:nm(p)+' (import)'});up++}
     else{const tg=[...new Set([...r.tags,...(v.tag?[v.tag]:[])])];
      await MH.db.m('PpAddPerson',{firstName:r.first,lastName:r.last,email:r.email||null,phone:r.ph||null,householdId:null,tags:tg.join(',')||null,status:'none',planId:null,appliedOn:null,familyRole:null,summary:r.name+' (import)'});ok++}}
    catch(e){bad++}}
   await reload();st.tab='dir';st.fs='all';st.ft=v.tag||'';st.q='';st.pid=st.lid=null;st.sel=null;goPeople();
   snack(bad?T('im_part',{n:ok+up,b:bad}):up?T('im_done2',{n:ok,u:up}):T('im_done',{n:ok}),bad?'warning':'upload_file');return true}})}

/* bulk tags for the selected people (Planning Center People and Breeze: select people, then tag them in one step) */
function bulkTagDlg(){const b=st.bt,n=st.sel.size;
 openDlg(head(T('bt_t',{n}))+`<div class="dlg-body"><div class="form">${seg('pp_bt_mode',[['add',T('bt_add'),'add'],['rm',T('bt_rm'),'remove']],b.mode)}
 <div><div class="t-label-l" style="margin-bottom:8px">${T('tags')}</div><div class="pp_tags" role="radiogroup">${TAGS.map(k=>chip('pp_bt_tag',k,b.tag===k,T('t_'+k))).join('')}</div>${b.err?`<div class="t-body-s pp_bad" role="alert" style="margin-top:8px">${b.err}</div>`:''}</div>
 </div></div>`+foot(cancelBtn()+B('filled','pp_bt_save',T('bt_apply',{n}),0)))}
function mergeDlg(){const R=dups();
 openDlg(head(T('mergefix'))+`<div class="dlg-body"><p class="t-body-m muted" style="margin-top:0">${T('merge_help2')}</p>${R.map(([a,b,k])=>`<div class="card outlined" style="margin-bottom:12px"><div class="t-label-m muted" style="margin-bottom:4px">${t(a.ph&&a.ph===b.ph?'pp_same_ph':a.email&&a.email===b.email?'pp_same_em':'pp_same_nm')}</div>
 ${[a,b].map(p=>`<div class="pp_top" style="padding:6px 0">${av(p)}<div class="grow"><div class="t-body-l">${esc(nm(p))}</div><div class="t-body-s muted">${esc([p.email||T('missing'),p.ph,T('s_'+p.st)].filter(Boolean).join(' · '))}</div></div></div>`).join('')}
 <div class="btn-row" style="justify-content:flex-end;margin-top:8px">${B('text','pp_mg_skip',T('notdup'),{k})}${B('tonal','pp_mg_do',T('merge'),{k})}</div></div>`).join('')||`<div class="empty">${ms('task_alt')}<div>${T('nodups')}</div></div>`}</div>`+foot(B('tonal','closeDlg',T('done'),0)))}
function gaDlg(){if(!GA)return;const V=voters(),q=quorum(),here=V.filter(p=>GAS.has(p.id)).length,need=q-here;
 openDlg(head(T('ga_checkin'))+`<div class="dlg-body"><div class="pp_ga" style="margin-bottom:12px"><div class="pp_ch"><div class="t-title-m">${T('present_of',{a:here,b:V.length})}</div>${need>0?`<span class="tag warn">${T('need',{n:need})}</span>`:`<span class="tag ok">${ms('check')}${T('quorum_ok')}</span>`}</div>
 <div class="bar thick"><i style="width:${q?Math.min(100,here/q*100):0}%"></i></div><div class="t-body-s pp_gan" style="margin-top:6px">${T('quorum_rule2',{n:q,p:GA.qp})}</div></div>
 ${V.length?V.map(p=>{const on=GAS.has(p.id);return`<button class="check-row st" data-act="pp_ga_t" data-id="${p.id}" role="checkbox" aria-checked="${on}"><span class="cb ${on?'on':''}">${on?ms('check'):''}</span><span class="lbl" style="flex:1">${esc(nm(p))}</span><span class="t-body-s muted">${esc(pName(p.plan))}</span></button>`}).join(''):`<div class="empty">${T('no_voters')}</div>`}
 <p class="t-body-s muted">${T('ga_note')}</p></div>`+foot(B('filled','pp_ga_done',T('done'),0)))}
function gaPlanDlg(){const f=st.gf,e=f.err||{};
 openDlg(head(T('ga_schedule'))+`<div class="dlg-body"><div class="form">
 ${tf('pp_g_title',T('ga_title_l'),f.title,{req:1,err:e.title,attrs:'maxlength="120"'})}
 <div class="row2">${tf('pp_g_date',T('ga_date_l'),f.date,{type:'date',req:1,err:e.date})}${tf('pp_g_q',T('ga_q_l'),f.q,{type:'number',req:1,err:e.q,attrs:'min="1" max="100" inputmode="numeric"'})}</div>
 <p class="t-body-s muted" style="margin:0">${T('vote_rule')}</p></div></div>`+foot(cancelBtn()+B('filled','pp_g_save',t('save'),0)))}
function planDlg(){const f=st.pf,e=f.err||{};
 openDlg(head(f.id?T('plan_edit'):T('plan_add'))+`<div class="dlg-body"><div class="form">
 ${tf('pp_pl_name',T('plan_name'),f.name,{req:1,err:e.name,attrs:'data-autofocus maxlength="80" autocomplete="off"'})}
 ${tf('pp_pl_price',T('plan_price'),f.price,{req:1,err:e.price,attrs:'inputmode="decimal" autocomplete="off"'})}
 <div class="switch-row"><div><div class="t-body-l">${T('plan_cov')}</div><div class="t-body-s muted">${T('plan_cov_sub')}</div></div><button type="button" class="switch st ${f.cov?'on':''}" role="switch" aria-checked="${!!f.cov}" aria-label="${T('plan_cov')}" data-act="pp_pl_cov"></button></div>
 </div></div>`+foot(cancelBtn()+B('filled','pp_pl_save',t('save'),0)))}
function hhDlg(id){const h=HHS.find(x=>x.id===id);if(!h)return;const Mb=hhPeople(id),others=PE.filter(p=>p.hh!==id).sort((a,b)=>nm(a).localeCompare(nm(b),loc()));
 openDlg(head(esc(L(h.n)))+`<div class="dlg-body">${MH.kv('home',T('address'),esc(h.addr||'—'))}<div class="t-title-s" style="margin:8px 0">${T('members_n',{n:Mb.length})}</div>
 <div class="list">${Mb.map(p=>lnk(p,[frName(p.role),T('s_'+p.st)+(p.plan?' · '+pName(p.plan):'')].filter(Boolean).join(' · '))).join('')}</div>
 ${cE()?`<div style="margin-top:8px">${B('text','pp_hh_new',T('hh_newp'),{id},'person_add')}</div>`:''}
 ${cE()&&others.length?`<div class="divider"></div><div class="t-title-s" style="margin:8px 0">${T('hh_addp')}</div>
 <div class="pp_cond" style="grid-template-columns:minmax(0,1fr) auto">${sel('pp_hh_sel',T('person'),others.map(p=>[p.id,nm(p)]),others[0].id)}${B('tonal','pp_hh_add',T('add_short'),{id})}</div>`:''}</div>`+foot(B('tonal','closeDlg',T('done'),0)))}
function roleDlg(){const f=st.rf,set=f.g==='board'?ROLESET.board:f.g==='staff'?ROLESET.staff:ROLESET.com;if(!set.includes(f.r))f.r=set[set.length-1];
 openDlg(head(T('assign'))+`<div class="dlg-body"><div class="form">
 ${f.pick?sel('pp_rf_p',T('person'),[['',T('ap_pick')],...[...PE].sort(byName).map(p=>[p.id,nm(p)])],f.pid,f.ep):''}
 ${sel('pp_rf_g',T('group'),['board','staff',...COMS].map(g=>[g,T('g_'+g)]),f.g)}
 ${sel('pp_rf_r',T('role'),set.map(r=>[r,T('r_'+r)]),f.r)}
 <div class="row2">${tf('pp_rf_s',T('start'),f.s,{type:'date',err:f.es,req:1})}${tf('pp_rf_e',T('end'),f.e,{type:'date',err:f.ee,help:f.g==='staff'?T('end_help'):''})}</div>
 ${f.g==='staff'?tf('pp_rf_x',T('ext_l'),f.x||'',{attrs:'maxlength="10" inputmode="numeric"'}):''}
 </div></div>`+foot(cancelBtn()+B('filled','pp_rf_save',t('save'),0)))}
function tagsDlg(id){const p=PID(id);if(!p)return;const S=st.tg;
 openDlg(head(T('tags_t',{n:esc(nm(p))}))+`<div class="dlg-body">${TAGS.map(k=>{const on=S.includes(k);return`<button class="check-row st" data-act="pp_tg_t" data-v="${k}" role="checkbox" aria-checked="${on}"><span class="cb ${on?'on':''}">${on?ms('check'):''}</span><span class="lbl">${T('t_'+k)}</span></button>`}).join('')}</div>`+foot(cancelBtn()+B('filled','pp_tg_done',t('save'),{id})))}
const PX=o=>{const r={};for(const k in o)r[k.startsWith('mod_')?k:'pp_'+k]=o[k];return r};
const rerender=()=>{render();window.scrollTo(0,0)};
const goPeople=()=>{if(MH.view!=='people')MH.go('people');else rerender()};

register({
 key:'people',icon:'groups',core:true,order:30,seed:'PpSeedDemo',
 i18n:{en:PX({mod_people:'People',mod_people_d:'Community directory, membership, board and messages',
  tab_dir:'Directory',tab_hh:'Households',tab_mem:'Membership',tab_lists:'Lists',tab_lead:'Leadership',tab_msg:'Messages',
  add:'Add person',add_short:'Add',import:'Import',import_t:'Import people from CSV',mergefix:'Merge & fix',q_ph:'Search name, email or phone',n_people:'{n} people',none:'No one matches these filters',clear:'Clear filters',
  f_all:'Everyone',f_active:'Active members',f_due:'Renewal due',f_pending:'Pending',f_expired:'Expired',f_none:'Not members',f_star:'Starred',
  s_active:'Active',s_pending:'Pending',s_expired:'Expired',s_none:'Not a member',due_s:'Renew soon',
  t_volunteer:'Volunteer',t_donor:'Donor',t_teacher:'Teacher',t_parent:'Parent',t_youth:'Youth',t_newcomer:'New to community',t_followup:'Needs follow-up',
  g_board:'Board of directors',g_staff:'Staff',g_anycom:'Any committee',g_finance:'Finance committee',g_education:'Education committee',g_events:'Events committee',g_facility:'Facility committee',g_outreach:'Outreach committee',
  r_chair:'Chair',r_vice:'Vice chair',r_treasurer:'Treasurer',r_secretary:'Secretary',r_director:'Director',r_member:'Member',r_imam:'Resident imam',r_facmgr:'Facility manager',r_office:'Office administrator',r_youthdir:'Youth director',r_staffm:'Staff member',
  p_individual:'Individual',p_family:'Family',p_student:'Student',p_senior:'Senior',yr:'year',
  hh_intro:'A household groups people who live together. A family membership covers every adult in the household.',
  due_t:'Renewals due in the next 30 days',due_none:'No renewals due this month',pend_t:'Applications waiting for approval',pend_none:'No applications waiting',exp_t:'Expired memberships',
  exp_on:'Expires {d}',expd:'Expired {d}',applied:'Applied {d}',renew:'Renew',approve:'Approve',remind:'Send reminder',
  ga:'General Assembly',voters:'Eligible voters',quorum:'Needed for quorum',present:'Checked in',vote_rule:'To vote, a member must be active, have joined at least 90 days before the meeting, and have dues paid through the meeting date.',checkin:'Open check-in',see_voters:'See voter list',
  dues_t:'Dues collected in 2026',dues_sub:'{n} payments this year',
  lists_intro:'Lists update themselves. Anyone who matches the rules is added automatically, so you can message a list at any time.',
  l_expired:'Expired members',l_due:'Renewals due in 30 days',l_board:'Board',l_coms:'Committees',l_staff:'Staff',l_voters:'Eligible voters',l_vols:'Volunteers',l_pending:'Pending applications',
  lf_status:'Membership',lf_tag:'Tag',lf_group:'Group',lf_flag:'Special',fl_due:'Renewal due in 30 days',fl_voter:'Can vote at the General Assembly',and:' and ',or:' or ',
  auto:'This list updates automatically.',msg_list:'Message this list',delete:'Delete',newlist:'New list',deleted:'Deleted list',
  board_note:'Elected by the General Assembly',staff_dir:'Staff directory',ext:'Ext. {n}',coms:'Committees',chair_is:'Chair: {n}',nochair:'No chair yet',until:'Term until {d}',term_end:'Term ends {d}',since:'Since {d}',
  msg_intro:'Messages you sent to lists and people. Each message is personalized with the person’s first name.',n_sent:'{n} recipients',sent:'Sent',nomsg:'No messages yet',newmsg:'New message',
  star:'Star',edit:'Edit',email:'Email',text:'Text',phone:'Phone',address:'Address',contact:'Contact',missing:'Not added',household:'Household',open:'Open',hh_alone:'No one else in this household',no_hh:'Not part of a household yet',
  notes:'Notes',note_ph:'Add a private note, e.g. a pastoral visit or call',note_add:'Add note',office:'Office',note_empty:'Write a note first',note_ok:'Note added',
  membership:'Membership',plan:'Membership plan',status:'Status',member_since:'Member since',applied_l:'Applied',expires:'Expires',in_days:'in {n} days',voting:'General Assembly vote',elig:'Can vote',not_elig:'Cannot vote yet',can_vote:'Voter',
  vr_na:'Only active members can vote.',vr_new:'Joined less than 90 days before the meeting on {d}.',vr_exp:'Membership expires before the meeting on {d}. Renew to vote.',
  start_mem:'Start membership',involve:'Groups and roles',rmrole:'Remove role',no_roles:'No groups or roles yet',assign:'Assign a role',tags:'Tags',no_tags:'No tags',tags_t:'Tags for {n}',
  edit_t:'Edit person',first:'First name',last:'Last name',contact_help:'Add an email or a phone number so we can reach them',phone_help:'10-digit US number, e.g. (408) 555-0123',hh_none:'No household',hh_new:'Create a new household',plan_none:'Not a member',paid_now:'Dues paid today',paid_on:'Membership starts as active',paid_off:'Saved as a pending application',
  e_first:'Enter a first name',e_last:'Enter a last name',e_contact:'Add an email or a phone number',e_email:'Check the email, e.g. name@example.com',e_phone:'Use a 10-digit phone number',e_dupe:'{n} already uses this. Open their profile instead.',e_addr:'Enter the household address',
  added:'{n} added to the directory',saved:'Changes saved',cancel:'Cancel',done:'Done',
  renew_t:'Renew membership',approve_t:'Approve membership',method:'Payment method',m_cash:'Cash',m_card:'Card',m_check:'Check',total:'Annual dues',new_exp:'New expiry date',fam_cov:'The family plan also renews: {n}',lapsed:'This membership had lapsed. The 90-day wait for voting starts again today.',record:'Record {a} payment',renewed:'{n} is now active until {d}',
  preview:'Preview',to:'To',reach:'{n} people will get this',skip_em:'{n} have no email and will be skipped',skip_ph:'{n} have no phone and will be skipped',subject:'Subject',message:'Message',sms_cnt:'{n} / 160 characters',merge_help:'Tip: {first} becomes each person’s first name',
  ins_first:'Insert first name',tpl_use:'Use renewal template',tpl_subj:'Time to renew your membership',tpl_body:'Assalamu alaikum {first},\n\nYour Masjid Al-Huda membership is due for renewal. Renew before the General Assembly so you can vote.\n\nJazakum Allahu khayran.',
  e_subj:'Add a subject',e_body:'Write a message',e_to:'This list has no one to send to',as_seen:'How {n} will see it',from:'From: Masjid Al-Huda office',unsub:'You get this because you are on a Masjid Al-Huda list. Unsubscribe.',stop:'Reply STOP to opt out',demo_send:'Demo: nothing is actually sent.',send_n:'Send to {n}',msg_sent:'Message sent to {n} people (demo)',
  list_name:'List name',match:'People must match',m_all:'All rules',m_any:'Any rule',field:'Field',value:'Value',rm_cond:'Remove rule',add_cond:'Add a rule',matches:'People who match now',save_list:'Save list',e_lname:'Give the list a name',list_saved:'List saved',list_del:'List deleted',
  im_help:'Upload a spreadsheet saved as CSV. We check every row before anything is added.',im_choose:'Choose a CSV file (demo loads a sample)',im_paste:'Or paste CSV here',im_cols:'Columns: name, email, phone, tags',im_check:'Check rows',im_review:'Review import',im_empty:'Choose a file or paste at least one row',
  im_sum:'{a} ready to import. {b} need fixing and will be skipped.',im_noname:'Name is missing',im_dupe:'Already in the directory as {n}',im_twice:'Listed twice in this file',back_edit:'Back',im_n:'Import {n} people',im_done:'{n} people imported',
  merge_help2:'These records look like the same person. Merging keeps all contact details, tags, notes and roles in one profile.',same_ph:'Same phone number',same_em:'Same email',same_nm:'Similar name',notdup:'Not a duplicate',merge:'Merge',merged:'Records merged into {n}',nodups:'No duplicates found',
  ga_checkin:'General Assembly check-in',present_of:'{a} of {b} voters checked in',need:'{n} more for quorum',quorum_ok:'Quorum reached',quorum_rule:'Quorum is one quarter of eligible voters ({n}).',ga_note:'Only eligible voters appear here. Guests can attend but cannot vote.',ga_saved:'Check-in saved',
  members_n:'Members ({n})',hh_addp:'Add someone to this household',person:'Person',hh_moved:'{n} added to the household',
  group:'Group',role:'Role',start:'Start date',end:'End date',end_help:'Leave empty for ongoing staff',e_start:'Pick a start date',e_end:'End date must be after the start date',role_ok:'Role assigned',role_rm:'Role removed',
  h_active:'Active members',h_due:'{n} memberships due for renewal',h_due_tag:'This month',h_pend:'{n} membership applications to approve',review:'Review',h_dup:'{n} possible duplicate records',h_terms:'{n} board terms end',sum:'{n} people · {a} active members',
  view_only:'You can view People. Ask an organization admin for Edit access to make changes.',
  dir_empty:'No one in the directory yet',dir_empty_sub:'Add the first person, or import a spreadsheet of your community.',
  hh_empty:'No households yet',hh_empty_sub:'Households appear here when you add people and choose a household for them.',
  ga_none:'No General Assembly scheduled',ga_none_sub:'Schedule the next meeting to track voter check-in and quorum.',ga_schedule:'Schedule meeting',ga_past:'This meeting has passed. Schedule the next one when the date is set.',
  ga_default:'Annual General Assembly',ga_title_l:'Meeting name',ga_date_l:'Meeting date',ga_q_l:'Quorum (% of voters)',e_gtitle:'Enter a meeting name',e_date:'Pick a date',e_q:'Enter a whole number from 1 to 100',ga_sched_ok:'Meeting scheduled',
  quorum_rule2:'Quorum is {p}% of eligible voters ({n}).',no_voters:'No eligible voters yet.',
  exp_none:'No expired memberships',dues_y:'Dues collected in {y}',
  plans:'Membership plans',plan_add:'Add plan',plan_edit:'Edit plan',n_active:'{n} active',no_plans:'No membership plans yet',no_plans_sub:'Add a plan with its annual dues before recording memberships.',need_plan:'Ask a People manager to add a membership plan first.',
  plan_name:'Plan name',plan_price:'Annual dues in dollars',plan_cov:'Covers the whole household',plan_cov_sub:'Renewing one member also renews household members on this plan.',e_pname:'Enter a plan name',e_price:'Enter an amount such as 120, or 0 for free',plan_saved:'Plan saved',
  list_empty:'No one matches this list yet',list_empty_sub:'People are added automatically when they match the rules.',
  board_empty:'No board members yet. Assign board roles from a person’s profile.',staff_empty:'No staff yet. Assign staff roles from a person’s profile.',staff_note:'The masjid’s staff list. Sign-in access is managed in Organization settings.',com_empty:'No members yet',
  nomsg_sub:'Messages you write to lists and people are kept here.',not_sent:'Not sent',not_sent_long:'Not sent: messaging is not connected yet. The message is saved in the log.',
  msg_logged:'Saved to the message log. Email and text sending are not connected yet, so nothing was sent.',save_msg:'Save to message log',
  msg_note:'Email and text sending are not connected yet. Saving keeps this message in the log; nothing is sent.',from:'From: {o}',saved_on:'Saved',
  msg_intro:'Messages written to lists and people. Sending is not connected yet, so each one is kept as a record only.',
  no_notes:'No notes yet',vr_new0:'Joined less than 90 days ago.',paid_on2:'You record the payment next',card_note:'Card processing is not connected. Record a card payment only after it was taken on your card terminal.',
  ext_l:'Phone extension (optional)',im_choose:'Choose a CSV file',im_onename:'Enter a first and last name',im_sample:'Use a sample file',im_big:'This file is too large. Use a file under 2 MB.',im_read:'This file could not be read. Save it as CSV and try again.',im_part:'{n} imported, {b} could not be saved',
  dupe_ignored:'Marked as not a duplicate',hh_name:'{n} household',
  quorum_rule:'Quorum is a share of eligible voters ({n}).',
  fr_head:'Head of household',fr_spouse:'Spouse',fr_adult:'Other adult',fr_child:'Child',fr_l:'Place in household',fr_none:'Not set',hh_newp:'Add a new person to this household',
  e_twice:'Already used by another person in this household',
  select:'Select',sel_n:'{n} selected',sel_cancel:'Stop selecting',sel_all:'Select all shown',sel_people:'{n} selected people',
  bt_btn:'Tag',bt_t:'Tag {n} people',bt_add:'Add tag',bt_rm:'Remove tag',bt_apply:'Apply to {n}',bt_err:'Choose a tag first',bt_done:'{t} updated for {n} people',bt_part:'{n} updated, {b} could not be saved',
  docs:'Documents',ga_docs:'Meeting documents',
  ap_t:'New membership',ap_finish:'Save membership',ap_s1:'Applicant',ap_s1sub:'Who is applying? Pick someone already in the directory, or add them now.',ap_existing:'In the directory',ap_new:'Someone new',ap_pick:'Choose a person',ap_pick_help:'Only people who are not active members are listed. Active members renew instead.',ap_pick_err:'Choose a person from the list',
  ap_s2sub:'Choose the plan and its annual dues.',ap_cov_hh:'This plan covers {h}: adults in the household on this plan renew together.',ap_cov_none:'This plan covers a whole household. Add this person to a household later so the others are covered too.',ap_plan_err:'Choose a plan',
  ap_s3:'Dues',ap_s3sub:'Record the dues now if they were paid, or save the application and record dues when it is approved.',ap_paid_on:'Membership becomes active today',ap_paid_off:'Saved as a pending application',ap_pending_note:'The application appears under Membership → Applications waiting for approval. Approve it there when the dues are paid.',
  ap_rev_paid:'Recording {a}. The membership will be active until {d}.',ap_rev_pend:'The application will wait for approval. No payment is recorded yet.',ap_saved:'Application saved for {n}',ap_pay_fail:'The person was saved, but the payment was not recorded: {e} Record it from Membership.',
  hw_t:'Add a household',hw_finish:'Add household',hw_s1sub:'A household is people who live at the same address, like a family.',hw_fam:'Family name',hw_fam_help:'For example Karim. The household is named “Karim household”.',hw_fam_err:'Enter the family name',hw_addr_help:'Used for mailings and the household card',hw_name:'Household name',
  hw_s2:'People',hw_s2sub:'Add everyone who lives in the household. You can add more later.',hw_main:'Main contact',hw_person:'Person {n}',hw_rm:'Remove this person',hw_add:'Add another person',hw_main_help:'The main contact needs an email or a phone number.',
  hw_s3sub:'Optional. Start a membership for the household now, or skip and do it later.',hw_noplan:'No membership for now',hw_plan_help:'A family plan covers every adult; other plans cover the main contact.',hw_cov_fam:'Covers the adults: {n}',hw_cov_one:'Covers the main contact: {n}',hw_covers:'Covers',hw_done:'{n} added with {c} people',
  im_s1:'File',im_s2:'Match columns',im_s2sub:'Tell us what each column holds. Columns set to Skip are not imported.',im_s3:'Check',im_s3sub:'We checked every row against your directory before adding anything.',im_finish:'Import',im_cols2:'Any spreadsheet saved as CSV works. You match the columns in the next step.',im_many:'This file has more than 1,000 rows. Split it into smaller files.',im_rows:'Rows',
  im_head:'First row has column names',im_head_sub:'Turn off if the first row is already a person',im_coln:'Column {n}',im_eg:'e.g. {x}',im_blank:'Empty in the first row',
  imf_skip:'Skip this column',imf_name:'Full name',imf_first:'First name',imf_last:'Last name',imf_email:'Email',imf_phone:'Phone',imf_tags:'Tags',
  im_map_twice:'{f} is chosen for two columns. Choose it for one column only.',im_map_name:'Choose a Full name column, or both First name and Last name.',im_map_contact:'Choose an Email or a Phone column so we can reach people.',
  im_new:'New people',im_dups:'Already in the directory',im_bad:'Need fixing',im_dupq:'People already in the directory',im_dup_skip:'Skip them',im_dup_fill:'Fill in missing details',
  im_dup_skip_h:'Their records stay as they are.',im_dup_fill_h:'Adds a missing email, phone or tags to {n} existing records. Nothing is overwritten.',im_tag:'Tag everyone imported',im_tag_none:'No tag',im_tag_help:'Handy for following up, e.g. New to community',
  im_issues:'Rows to look at',im_line:'row {n}',im_willfill:'missing details will be added',im_nothing:'nothing new to add',im_none_go:'Nothing to import. Fix the rows in your file, or choose Fill in missing details.',
  im_rev:'{n} records will be saved. Rows that need fixing are skipped.',im_prog:'Saving {a} of {b}…',im_done2:'{n} people imported, {u} existing records updated',
  ob_plan:'Add your membership plans',ob_plan_s:'Set the annual dues for each kind of membership.',ob_hh:'Add your first household',ob_hh_s:'A family with everyone who lives with them.',ob_im:'Bring in your contact list',ob_im_s:'Import a spreadsheet. Done when the directory has 10 people.',
  ob_mem:'Record your first member',ob_mem_s:'Start a membership or save an application.',ob_board:'Add your board of directors',ob_board_s:'Assign board roles and their terms.',ob_ga:'Schedule the General Assembly',ob_ga_s:'Track voter check-in and quorum on the day.',}),
 ar:PX({mod_people:'الأشخاص',mod_people_d:'دليل المجتمع والعضوية ومجلس الإدارة والرسائل',
  tab_dir:'الدليل',tab_hh:'الأسر',tab_mem:'العضوية',tab_lists:'القوائم',tab_lead:'القيادة',tab_msg:'الرسائل',
  add:'إضافة شخص',add_short:'إضافة',import:'استيراد',import_t:'استيراد أشخاص من ملف CSV',mergefix:'الدمج والإصلاح',q_ph:'ابحث بالاسم أو البريد أو الهاتف',n_people:'الأشخاص: {n}',none:'لا أحد يطابق هذه التصفية',clear:'مسح التصفية',
  f_all:'الجميع',f_active:'الأعضاء الفاعلون',f_due:'مستحق التجديد',f_pending:'قيد المراجعة',f_expired:'منتهية',f_none:'غير الأعضاء',f_star:'المميّزون بنجمة',
  s_active:'فاعلة',s_pending:'قيد المراجعة',s_expired:'منتهية',s_none:'غير عضو',due_s:'التجديد قريب',
  t_volunteer:'متطوع',t_donor:'متبرع',t_teacher:'معلّم',t_parent:'وليّ أمر',t_youth:'شباب',t_newcomer:'جديد في المجتمع',t_followup:'يحتاج متابعة',
  g_board:'مجلس الإدارة',g_staff:'الموظفون',g_anycom:'أي لجنة',g_finance:'اللجنة المالية',g_education:'لجنة التعليم',g_events:'لجنة الفعاليات',g_facility:'لجنة المرافق',g_outreach:'لجنة التواصل',
  r_chair:'الرئيس',r_vice:'نائب الرئيس',r_treasurer:'أمين الصندوق',r_secretary:'أمين السر',r_director:'عضو مجلس',r_member:'عضو',r_imam:'الإمام المقيم',r_facmgr:'مدير المرافق',r_office:'مدير المكتب',r_youthdir:'مدير الشباب',r_staffm:'موظف',
  p_individual:'فردية',p_family:'عائلية',p_student:'طالب',p_senior:'كبار السن',yr:'سنة',
  hh_intro:'تضم الأسرة الأشخاص الذين يعيشون معًا. العضوية العائلية تشمل جميع البالغين في الأسرة.',
  due_t:'تجديدات مستحقة خلال 30 يومًا',due_none:'لا تجديدات مستحقة هذا الشهر',pend_t:'طلبات بانتظار الموافقة',pend_none:'لا طلبات بانتظار الموافقة',exp_t:'عضويات منتهية',
  exp_on:'تنتهي في {d}',expd:'انتهت في {d}',applied:'قدّم الطلب في {d}',renew:'تجديد',approve:'موافقة',remind:'إرسال تذكير',
  ga:'الجمعية العمومية',voters:'يحق لهم التصويت',quorum:'المطلوب للنصاب',present:'سجّلوا الحضور',vote_rule:'يحق التصويت للعضو الفاعل الذي انضم قبل الاجتماع بـ90 يومًا على الأقل وسدّد رسومه حتى موعد الاجتماع.',checkin:'فتح تسجيل الحضور',see_voters:'عرض قائمة المصوّتين',
  dues_t:'الرسوم المحصّلة في 2026',dues_sub:'عدد الدفعات هذا العام: {n}',
  lists_intro:'تتحدّث القوائم تلقائيًا. كل من يطابق الشروط يُضاف إليها، فيمكنك مراسلة القائمة في أي وقت.',
  l_expired:'أعضاء انتهت عضويتهم',l_due:'تجديدات خلال 30 يومًا',l_board:'مجلس الإدارة',l_coms:'اللجان',l_staff:'الموظفون',l_voters:'من يحق لهم التصويت',l_vols:'المتطوعون',l_pending:'طلبات العضوية المعلّقة',
  lf_status:'العضوية',lf_tag:'وسم',lf_group:'مجموعة',lf_flag:'خاص',fl_due:'التجديد مستحق خلال 30 يومًا',fl_voter:'يحق له التصويت في الجمعية العمومية',and:' و',or:' أو ',
  auto:'تتحدّث هذه القائمة تلقائيًا.',msg_list:'مراسلة هذه القائمة',delete:'حذف',newlist:'قائمة جديدة',deleted:'قائمة محذوفة',
  board_note:'تنتخبه الجمعية العمومية',staff_dir:'دليل الموظفين',ext:'تحويلة {n}',coms:'اللجان',chair_is:'الرئيس: {n}',nochair:'لا يوجد رئيس بعد',until:'المدة حتى {d}',term_end:'تنتهي المدة {d}',since:'منذ {d}',
  msg_intro:'الرسائل التي أرسلتها إلى القوائم والأشخاص. تُخصَّص كل رسالة بالاسم الأول للمستلم.',n_sent:'المستلمون: {n}',sent:'أُرسلت',nomsg:'لا رسائل بعد',newmsg:'رسالة جديدة',
  star:'تمييز بنجمة',edit:'تعديل',email:'البريد الإلكتروني',text:'رسالة نصية',phone:'الهاتف',address:'العنوان',contact:'معلومات التواصل',missing:'غير مضاف',household:'الأسرة',open:'فتح',hh_alone:'لا أحد غيره في هذه الأسرة',no_hh:'غير مرتبط بأسرة بعد',
  notes:'الملاحظات',note_ph:'أضف ملاحظة خاصة، مثل زيارة أو مكالمة',note_add:'إضافة ملاحظة',office:'المكتب',note_empty:'اكتب الملاحظة أولًا',note_ok:'أُضيفت الملاحظة',
  membership:'العضوية',plan:'نوع العضوية',status:'الحالة',member_since:'عضو منذ',applied_l:'تاريخ الطلب',expires:'تاريخ الانتهاء',in_days:'بعد {n} يومًا',voting:'التصويت في الجمعية العمومية',elig:'يحق له التصويت',not_elig:'لا يحق له التصويت بعد',can_vote:'مصوّت',
  vr_na:'التصويت للأعضاء الفاعلين فقط.',vr_new:'انضم قبل اجتماع {d} بأقل من 90 يومًا.',vr_exp:'تنتهي العضوية قبل اجتماع {d}. جدّد لتتمكن من التصويت.',
  start_mem:'بدء العضوية',involve:'المجموعات والأدوار',rmrole:'إزالة الدور',no_roles:'لا مجموعات أو أدوار بعد',assign:'تعيين دور',tags:'الوسوم',no_tags:'لا وسوم',tags_t:'وسوم {n}',
  edit_t:'تعديل بيانات الشخص',first:'الاسم الأول',last:'اسم العائلة',contact_help:'أضف بريدًا إلكترونيًا أو رقم هاتف للتواصل',phone_help:'رقم أمريكي من 10 أرقام، مثل (408) 555-0123',hh_none:'بدون أسرة',hh_new:'إنشاء أسرة جديدة',plan_none:'غير عضو',paid_now:'دُفعت الرسوم اليوم',paid_on:'تبدأ العضوية فاعلة',paid_off:'تُحفظ كطلب قيد المراجعة',
  e_first:'أدخل الاسم الأول',e_last:'أدخل اسم العائلة',e_contact:'أضف بريدًا إلكترونيًا أو رقم هاتف',e_email:'تحقق من البريد، مثل name@example.com',e_phone:'استخدم رقم هاتف من 10 أرقام',e_dupe:'{n} يستخدم هذا بالفعل. افتح ملفه بدلًا من ذلك.',e_addr:'أدخل عنوان الأسرة',
  added:'أُضيف {n} إلى الدليل',saved:'حُفظت التغييرات',cancel:'إلغاء',done:'تم',
  renew_t:'تجديد العضوية',approve_t:'الموافقة على العضوية',method:'طريقة الدفع',m_cash:'نقدًا',m_card:'بطاقة',m_check:'شيك',total:'الرسوم السنوية',new_exp:'تاريخ الانتهاء الجديد',fam_cov:'تجدّد العضوية العائلية أيضًا: {n}',lapsed:'كانت هذه العضوية منتهية. تبدأ مهلة الـ90 يومًا للتصويت من اليوم.',record:'تسجيل دفعة {a}',renewed:'أصبحت عضوية {n} فاعلة حتى {d}',
  preview:'معاينة',to:'إلى',reach:'عدد المستلمين: {n}',skip_em:'سيتم تخطي {n} لعدم وجود بريد إلكتروني',skip_ph:'سيتم تخطي {n} لعدم وجود رقم هاتف',subject:'الموضوع',message:'الرسالة',sms_cnt:'{n} / 160 حرفًا',merge_help:'تلميح: يُستبدل {first} بالاسم الأول لكل شخص',
  ins_first:'إدراج الاسم الأول',tpl_use:'استخدام قالب التجديد',tpl_subj:'حان وقت تجديد عضويتك',tpl_body:'السلام عليكم {first}،\n\nحان موعد تجديد عضويتك في مسجد الهدى. جدّد قبل الجمعية العمومية لتتمكن من التصويت.\n\nجزاكم الله خيرًا.',
  e_subj:'أضف موضوعًا',e_body:'اكتب الرسالة',e_to:'لا يوجد في هذه القائمة من يمكن مراسلته',as_seen:'كيف سيراها {n}',from:'من: مكتب مسجد الهدى',unsub:'تصلك هذه الرسالة لأنك ضمن قائمة لمسجد الهدى. إلغاء الاشتراك.',stop:'أرسل STOP لإيقاف الرسائل',demo_send:'نسخة تجريبية: لا يُرسل شيء فعليًا.',send_n:'إرسال إلى {n}',msg_sent:'أُرسلت الرسالة إلى {n} (تجريبي)',
  list_name:'اسم القائمة',match:'يجب أن يطابق الأشخاص',m_all:'كل الشروط',m_any:'أي شرط',field:'الحقل',value:'القيمة',rm_cond:'إزالة الشرط',add_cond:'إضافة شرط',matches:'المطابقون الآن',save_list:'حفظ القائمة',e_lname:'اكتب اسمًا للقائمة',list_saved:'حُفظت القائمة',list_del:'حُذفت القائمة',
  im_help:'ارفع جدولًا محفوظًا بصيغة CSV. نتحقق من كل صف قبل إضافة أي شيء.',im_choose:'اختر ملف CSV (يحمّل نموذجًا في النسخة التجريبية)',im_paste:'أو الصق بيانات CSV هنا',im_cols:'الأعمدة: name, email, phone, tags',im_check:'فحص الصفوف',im_review:'مراجعة الاستيراد',im_empty:'اختر ملفًا أو الصق صفًا واحدًا على الأقل',
  im_sum:'{a} جاهزة للاستيراد. {b} تحتاج تصحيحًا وسيتم تخطيها.',im_noname:'الاسم مفقود',im_dupe:'موجود في الدليل باسم {n}',im_twice:'مكرر في هذا الملف',back_edit:'رجوع',im_n:'استيراد ({n})',im_done:'تم استيراد {n}',
  merge_help2:'تبدو هذه السجلات لنفس الشخص. الدمج يجمع بيانات التواصل والوسوم والملاحظات والأدوار في ملف واحد.',same_ph:'رقم الهاتف نفسه',same_em:'البريد نفسه',same_nm:'اسم متشابه',notdup:'ليس مكررًا',merge:'دمج',merged:'دُمجت السجلات في ملف {n}',nodups:'لا توجد سجلات مكررة',
  ga_checkin:'تسجيل حضور الجمعية العمومية',present_of:'سجّل {a} من {b} مصوّتين',need:'ينقص {n} لاكتمال النصاب',quorum_ok:'اكتمل النصاب',quorum_rule:'النصاب ربع من يحق لهم التصويت ({n}).',ga_note:'يظهر هنا من يحق لهم التصويت فقط. يمكن للضيوف الحضور دون تصويت.',ga_saved:'حُفظ تسجيل الحضور',
  members_n:'الأفراد ({n})',hh_addp:'إضافة شخص إلى هذه الأسرة',person:'الشخص',hh_moved:'أُضيف {n} إلى الأسرة',
  group:'المجموعة',role:'الدور',start:'تاريخ البدء',end:'تاريخ الانتهاء',end_help:'اتركه فارغًا للموظف الدائم',e_start:'اختر تاريخ البدء',e_end:'يجب أن يكون تاريخ الانتهاء بعد البدء',role_ok:'عُيّن الدور',role_rm:'أُزيل الدور',
  h_active:'الأعضاء الفاعلون',h_due:'عضويات مستحقة التجديد: {n}',h_due_tag:'هذا الشهر',h_pend:'طلبات عضوية بانتظار الموافقة: {n}',review:'مراجعة',h_dup:'سجلات قد تكون مكررة: {n}',h_terms:'انتهاء مدة أعضاء في المجلس: {n}',sum:'الأشخاص: {n} · الأعضاء الفاعلون: {a}',
  view_only:'يمكنك عرض الأشخاص فقط. اطلب من مسؤول المؤسسة صلاحية التعديل لإجراء تغييرات.',
  dir_empty:'لا أحد في الدليل بعد',dir_empty_sub:'أضف أول شخص، أو استورد جدولًا ببيانات مجتمعك.',
  hh_empty:'لا توجد أسر بعد',hh_empty_sub:'تظهر الأسر هنا عند إضافة أشخاص واختيار أسرة لهم.',
  ga_none:'لا توجد جمعية عمومية مجدولة',ga_none_sub:'حدّد موعد الاجتماع القادم لمتابعة حضور المصوّتين والنصاب.',ga_schedule:'تحديد موعد اجتماع',ga_past:'انتهى هذا الاجتماع. حدّد موعد الاجتماع القادم عند معرفته.',
  ga_default:'الجمعية العمومية السنوية',ga_title_l:'اسم الاجتماع',ga_date_l:'تاريخ الاجتماع',ga_q_l:'النصاب (% من المصوّتين)',e_gtitle:'أدخل اسم الاجتماع',e_date:'اختر تاريخًا',e_q:'أدخل عددًا صحيحًا من 1 إلى 100',ga_sched_ok:'حُدّد موعد الاجتماع',
  quorum_rule2:'النصاب {p}% ممن يحق لهم التصويت ({n}).',no_voters:'لا يوجد من يحق لهم التصويت بعد.',
  exp_none:'لا توجد عضويات منتهية',dues_y:'الرسوم المحصّلة في {y}',
  plans:'أنواع العضوية',plan_add:'إضافة نوع',plan_edit:'تعديل النوع',n_active:'الفاعلون: {n}',no_plans:'لا توجد أنواع عضوية بعد',no_plans_sub:'أضف نوع عضوية برسومه السنوية قبل تسجيل العضويات.',need_plan:'اطلب من مدير الأشخاص إضافة نوع عضوية أولًا.',
  plan_name:'اسم النوع',plan_price:'الرسوم السنوية بالدولار',plan_cov:'يشمل الأسرة كلها',plan_cov_sub:'تجديد عضوية أحد الأفراد يجدّد عضوية أفراد أسرته على هذا النوع.',e_pname:'أدخل اسم النوع',e_price:'أدخل مبلغًا مثل 120، أو 0 للمجاني',plan_saved:'حُفظ نوع العضوية',
  list_empty:'لا أحد يطابق هذه القائمة بعد',list_empty_sub:'يُضاف الأشخاص تلقائيًا عندما يطابقون الشروط.',
  board_empty:'لا يوجد أعضاء مجلس بعد. عيّن أدوار المجلس من ملف الشخص.',staff_empty:'لا يوجد موظفون بعد. عيّن أدوار الموظفين من ملف الشخص.',staff_note:'قائمة موظفي المسجد. صلاحيات الدخول تُدار من إعدادات المؤسسة.',com_empty:'لا أعضاء بعد',
  nomsg_sub:'تُحفظ هنا الرسائل التي تكتبها للقوائم والأشخاص.',not_sent:'لم تُرسل',not_sent_long:'لم تُرسل: خدمة الرسائل غير متصلة بعد. الرسالة محفوظة في السجل.',
  msg_logged:'حُفظت في سجل الرسائل. إرسال البريد والرسائل النصية غير متصل بعد، لذلك لم يُرسل شيء.',save_msg:'حفظ في سجل الرسائل',
  msg_note:'إرسال البريد والرسائل النصية غير متصل بعد. الحفظ يُبقي الرسالة في السجل دون إرسال.',from:'من: {o}',saved_on:'تاريخ الحفظ',
  msg_intro:'الرسائل المكتوبة للقوائم والأشخاص. الإرسال غير متصل بعد، لذلك تُحفظ كسجل فقط.',
  no_notes:'لا ملاحظات بعد',vr_new0:'انضم قبل أقل من 90 يومًا.',paid_on2:'ستسجّل الدفعة في الخطوة التالية',card_note:'معالجة البطاقات غير متصلة. سجّل دفعة البطاقة فقط بعد تحصيلها من جهاز الدفع لديك.',
  ext_l:'رقم التحويلة (اختياري)',im_choose:'اختر ملف CSV',im_onename:'أدخل الاسم الأول واسم العائلة',im_sample:'استخدام ملف نموذجي',im_big:'الملف كبير جدًا. استخدم ملفًا أصغر من 2 ميغابايت.',im_read:'تعذّرت قراءة الملف. احفظه بصيغة CSV وحاول مجددًا.',im_part:'تم استيراد {n}، وتعذّر حفظ {b}',
  dupe_ignored:'تم تحديده كغير مكرر',hh_name:'عائلة {n}',
  quorum_rule:'النصاب نسبة ممن يحق لهم التصويت ({n}).',
  fr_head:'ربّ الأسرة',fr_spouse:'الزوج أو الزوجة',fr_adult:'بالغ آخر',fr_child:'ابن أو ابنة',fr_l:'الصفة في الأسرة',fr_none:'غير محددة',hh_newp:'إضافة شخص جديد إلى هذه الأسرة',
  e_twice:'يستخدمه شخص آخر في هذه الأسرة',
  select:'تحديد',sel_n:'المحدَّدون: {n}',sel_cancel:'إلغاء التحديد',sel_all:'تحديد كل المعروضين',sel_people:'الأشخاص المحدَّدون ({n})',
  bt_btn:'وسم',bt_t:'وسم الأشخاص المحدَّدين ({n})',bt_add:'إضافة وسم',bt_rm:'إزالة وسم',bt_apply:'تطبيق على {n}',bt_err:'اختر وسمًا أولًا',bt_done:'حُدّث وسم «{t}» لـ{n} من الأشخاص',bt_part:'حُدّث {n}، وتعذّر حفظ {b}',
  docs:'المستندات',ga_docs:'مستندات الاجتماع',
  ap_t:'عضوية جديدة',ap_finish:'حفظ العضوية',ap_s1:'مقدّم الطلب',ap_s1sub:'من يتقدّم بالطلب؟ اختر شخصًا من الدليل أو أضفه الآن.',ap_existing:'من الدليل',ap_new:'شخص جديد',ap_pick:'اختر شخصًا',ap_pick_help:'تظهر هنا فقط الأسماء غير الفاعلة عضويتها. الأعضاء الفاعلون يجدّدون بدلًا من ذلك.',ap_pick_err:'اختر شخصًا من القائمة',
  ap_s2sub:'اختر نوع العضوية ورسومها السنوية.',ap_cov_hh:'يشمل هذا النوع {h}: يجدّد البالغون في الأسرة على هذا النوع معًا.',ap_cov_none:'يشمل هذا النوع الأسرة كلها. أضف هذا الشخص إلى أسرة لاحقًا ليشمل الآخرين.',ap_plan_err:'اختر نوع العضوية',
  ap_s3:'الرسوم',ap_s3sub:'سجّل الرسوم الآن إن دُفعت، أو احفظ الطلب وسجّل الرسوم عند الموافقة عليه.',ap_paid_on:'تصبح العضوية فاعلة اليوم',ap_paid_off:'يُحفظ كطلب قيد المراجعة',ap_pending_note:'يظهر الطلب في العضوية ← طلبات بانتظار الموافقة. وافق عليه هناك عند دفع الرسوم.',
  ap_rev_paid:'سيُسجَّل مبلغ {a}، وتبقى العضوية فاعلة حتى {d}.',ap_rev_pend:'سينتظر الطلب الموافقة، ولن تُسجَّل أي دفعة الآن.',ap_saved:'حُفظ طلب العضوية لـ{n}',ap_pay_fail:'حُفظ الشخص، لكن لم تُسجَّل الدفعة: {e} سجّلها من صفحة العضوية.',
  hw_t:'إضافة أسرة',hw_finish:'إضافة الأسرة',hw_s1sub:'الأسرة هي من يسكنون في العنوان نفسه، كالعائلة.',hw_fam:'اسم العائلة',hw_fam_help:'مثل كريم، فتُسمّى الأسرة «عائلة كريم».',hw_fam_err:'أدخل اسم العائلة',hw_addr_help:'يُستخدم للمراسلات وبطاقة الأسرة',hw_name:'اسم الأسرة',
  hw_s2:'الأفراد',hw_s2sub:'أضف كل من يسكن في الأسرة، ويمكنك إضافة المزيد لاحقًا.',hw_main:'جهة الاتصال الرئيسية',hw_person:'الفرد {n}',hw_rm:'إزالة هذا الفرد',hw_add:'إضافة فرد آخر',hw_main_help:'تحتاج جهة الاتصال الرئيسية إلى بريد إلكتروني أو رقم هاتف.',
  hw_s3sub:'اختياري. ابدأ عضوية للأسرة الآن، أو تخطَّ هذه الخطوة وأكملها لاحقًا.',hw_noplan:'بدون عضوية الآن',hw_plan_help:'العضوية العائلية تشمل كل البالغين، والأنواع الأخرى تشمل جهة الاتصال الرئيسية.',hw_cov_fam:'تشمل البالغين: {n}',hw_cov_one:'تشمل جهة الاتصال الرئيسية: {n}',hw_covers:'تشمل',hw_done:'أُضيفت {n} ومعها {c} من الأفراد',
  im_s1:'الملف',im_s2:'مطابقة الأعمدة',im_s2sub:'حدّد محتوى كل عمود. الأعمدة المحددة بـ«تخطي» لا تُستورد.',im_s3:'الفحص',im_s3sub:'فحصنا كل صف مقابل الدليل قبل إضافة أي شيء.',im_finish:'استيراد',im_cols2:'يصلح أي جدول محفوظ بصيغة CSV، وتطابق الأعمدة في الخطوة التالية.',im_many:'في هذا الملف أكثر من 1,000 صف. قسّمه إلى ملفات أصغر.',im_rows:'الصفوف',
  im_head:'الصف الأول يحوي أسماء الأعمدة',im_head_sub:'أوقفه إن كان الصف الأول بيانات شخص',im_coln:'العمود {n}',im_eg:'مثال: {x}',im_blank:'فارغ في الصف الأول',
  imf_skip:'تخطي هذا العمود',imf_name:'الاسم الكامل',imf_first:'الاسم الأول',imf_last:'اسم العائلة',imf_email:'البريد الإلكتروني',imf_phone:'الهاتف',imf_tags:'الوسوم',
  im_map_twice:'اخترت «{f}» لعمودين. اختره لعمود واحد فقط.',im_map_name:'اختر عمود الاسم الكامل، أو عمودي الاسم الأول واسم العائلة.',im_map_contact:'اختر عمود البريد أو الهاتف لنتمكن من التواصل.',
  im_new:'أشخاص جدد',im_dups:'موجودون في الدليل',im_bad:'تحتاج تصحيحًا',im_dupq:'الأشخاص الموجودون في الدليل',im_dup_skip:'تخطيهم',im_dup_fill:'إكمال البيانات الناقصة',
  im_dup_skip_h:'تبقى سجلاتهم كما هي.',im_dup_fill_h:'يُضاف البريد أو الهاتف أو الوسوم الناقصة إلى {n} من السجلات الموجودة، دون استبدال أي شيء.',im_tag:'وسم كل المستوردين',im_tag_none:'بدون وسم',im_tag_help:'مفيد للمتابعة، مثل: جديد في المجتمع',
  im_issues:'صفوف تحتاج نظرة',im_line:'الصف {n}',im_willfill:'ستُضاف البيانات الناقصة',im_nothing:'لا جديد للإضافة',im_none_go:'لا يوجد ما يُستورد. صحّح الصفوف في الملف، أو اختر «إكمال البيانات الناقصة».',
  im_rev:'سيُحفظ {n} من السجلات، وتُتخطّى الصفوف التي تحتاج تصحيحًا.',im_prog:'جارٍ حفظ {a} من {b}…',im_done2:'استُورد {n}، وحُدّث {u} من السجلات الموجودة',
  ob_plan:'أضف أنواع العضوية',ob_plan_s:'حدّد الرسوم السنوية لكل نوع عضوية.',ob_hh:'أضف أول أسرة',ob_hh_s:'عائلة مع كل من يسكن معها.',ob_im:'أدخل قائمة جهات الاتصال',ob_im_s:'استورد جدولًا. يكتمل عندما يضم الدليل 10 أشخاص.',
  ob_mem:'سجّل أول عضو',ob_mem_s:'ابدأ عضوية أو احفظ طلبًا.',ob_board:'أضف مجلس الإدارة',ob_board_s:'عيّن أدوار المجلس ومدّتها.',ob_ga:'حدّد موعد الجمعية العمومية',ob_ga_s:'تابع حضور المصوّتين والنصاب يوم الاجتماع.',})},
 css:`.pp_selbar{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:8px;flex-wrap:wrap;background:var(--secondary-container);color:var(--on-secondary-container);border-radius:12px;padding:6px 8px;margin:4px 0 8px}.pp_selbar .grow{flex:1;min-width:0}.pp_selbar .btn:disabled{opacity:.38}.pp_opts{display:grid;gap:8px}.pp_opt{display:flex;align-items:center;gap:12px;text-align:start;border:1px solid var(--outline-variant);border-radius:12px;background:none;padding:10px 16px;font:inherit;color:var(--on-surface);min-height:56px;width:100%}.pp_opt>*{position:relative;z-index:1}.pp_opt.on{border-color:var(--primary);background:color-mix(in srgb,var(--primary) 8%,transparent)}.pp_opt .grow{flex:1;min-width:0;display:grid}.pp_pick{color:var(--primary)}.pp_mrow{border:1px solid var(--outline-variant);border-radius:12px;padding:12px;display:grid;gap:12px}.pp_mrow-h{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:40px}.pp_imap{display:grid;gap:12px}.pp_imstats{margin:0}.pp_bar{display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:12px}.pp_search{flex:1 1 300px;min-width:0;height:48px;border-radius:24px;background:var(--surface-c)}.pp_chips{margin-bottom:8px}.pp_cnt{margin:8px 4px}.pp_lead{margin:0 0 16px}.pp_ell{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pp_row .tag{flex:none}.pp_star{color:var(--primary);vertical-align:-3px;margin-inline-start:6px}.avatar.pp_c0{background:var(--primary-container);color:var(--on-primary-container)}.avatar.pp_c1{background:var(--secondary-container);color:var(--on-secondary-container)}.avatar.pp_c2{background:var(--tertiary-container);color:var(--on-tertiary-container)}.avatar.pp_c3{background:var(--cat-sisters);color:var(--on-cat-sisters)}.avatar.pp_c4{background:var(--cat-fundraiser);color:var(--on-cat-fundraiser)}.avatar.pp_c5{background:var(--cat-dawah);color:var(--on-cat-dawah)}.avatar.sm{width:32px;height:32px;font-size:12px}.avatar.lg{width:72px;height:72px;font-size:26px}.pp_avs{display:flex;flex-wrap:wrap;padding-inline-start:2px}.pp_avs .avatar{box-shadow:0 0 0 2px var(--panel);margin-inline-end:-6px}.pp_avb{border:0;background:none;padding:0;border-radius:50%;width:48px;height:48px;display:grid;place-items:center}.pp_avb .avatar{margin:0;box-shadow:none}.pp_avs:has(.pp_avb){margin-inline-start:-8px;padding:0}.pp_hgrid{display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(260px,1fr))}.pp_hcard{display:flex;flex-direction:column;gap:12px;text-align:start;color:var(--on-surface);font:inherit;min-width:0}.pp_hcard>*{position:relative;z-index:1}.pp_top{display:flex;gap:12px;align-items:center;min-width:0}.pp_top .grow{flex:1;min-width:0}.pp_hero{display:flex;gap:20px;align-items:center;flex-wrap:wrap;border-radius:12px;background:var(--surface-c);padding:20px}.pp_hero .grow{flex:1 1 200px;min-width:0}.pp_stack{display:grid;gap:16px;align-content:start;min-width:0}.pp_card{min-width:0}.pp_card .list{background:var(--surface-low)}.pp_ch{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;flex-wrap:wrap}.pp_tags{display:flex;flex-wrap:wrap;gap:6px}.pp_li2{min-height:64px;gap:12px}.pp_lnk{display:flex;align-items:center;gap:16px;flex:1;min-width:0;border:0;background:none;padding:4px;margin:-4px;text-align:start;color:inherit;font:inherit;border-radius:12px}.pp_lnk>*{position:relative;z-index:1}.pp_lnk .grow{flex:1;min-width:0}.pp_li2 .btn{flex:none;padding-inline:16px}.pp_note{border-radius:12px;background:var(--surface-c);padding:10px 12px}.pp_ta{width:100%;min-height:72px;border:1px solid var(--outline);border-radius:8px;background:transparent;padding:10px 12px;font:inherit;color:var(--on-surface);resize:vertical;display:block}.pp_ta:focus{outline:2px solid var(--primary);outline-offset:-1px}.pp_ga{border-radius:12px;background:var(--primary-container);color:var(--on-primary-container);padding:20px;display:grid;gap:12px}.pp_ga .mini-stats{margin:0}.pp_ga .mini-stats div{background:color-mix(in srgb,var(--on-primary-container) 8%,transparent)}.pp_ga .mini-stats span{color:inherit}.pp_ga .lead{background:var(--primary);color:var(--on-primary)}.pp_gan{opacity:1}.pp_ga .btn.text{color:var(--on-primary-container)}.pp_plan{display:grid;grid-template-columns:1fr auto 40px;gap:8px;padding:6px 0;align-items:center}.pp_plan b{text-align:end}.pp_cgrid{display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(220px,1fr))}.pp_com{border-radius:12px;background:var(--surface-low);padding:12px;display:grid;gap:6px;min-width:0}.pp_info{display:flex;gap:12px;align-items:flex-start;border-radius:12px;background:var(--surface-c);padding:12px 16px;margin-top:8px}.pp_info .ms{color:var(--primary)}.pp_mail{border:1px solid var(--outline-variant);border-radius:12px;background:var(--surface-lowest);padding:16px;white-space:pre-wrap;overflow-wrap:anywhere}.pp_phone{border-radius:12px;background:var(--surface-c);padding:16px}.pp_bub{max-width:85%;width:fit-content;background:var(--primary-container);color:var(--on-primary-container);border-radius:18px 18px 18px 4px;padding:10px 14px;white-space:pre-wrap;overflow-wrap:anywhere}[dir="rtl"] .pp_bub{border-radius:18px 18px 4px 18px}.pp_cond{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) 48px;gap:8px;align-items:center}.pp_nt>.section:first-child{margin-top:0!important}@media(min-width:840px){.pp_nt>.section{margin-top:0!important}}.pp_h{margin:0}.pp_root,#dlg:has([data-act^="pp_"]){font-variant-numeric:tabular-nums}.pp_cond .icon-btn:disabled{color:color-mix(in srgb,var(--on-surface) 38%,transparent);cursor:default;pointer-events:none}.pp_bad{color:var(--error)}.pp_card .empty .ms,.empty>.ms{font-size:32px;display:block;margin:0 auto 8px}@media(max-width:600px){.pp_li2:has(>.tag){flex-wrap:wrap;row-gap:4px;padding-block:10px}.pp_li2:has(>.tag)>.pp_lnk{flex-basis:100%}.pp_li2>.tag{margin-inline-start:56px}.pp_cond{grid-template-columns:minmax(0,1fr) 48px}.pp_cond .tf:nth-child(2){grid-column:1}.pp_cond>.icon-btn{grid-row:1/3;grid-column:2}.pp_hero{padding:16px;gap:16px}.pp_li2 .btn{padding-inline:12px}}`,
 view(){if(!MH.can('people','view'))return MH.noAccessView();const l=data();
  if(!l.data&&!SRC)return l.status==='error'?MH.errorView(l.error,'pp_reload'):MH.loadingView();
  if(st.pid&&!PID(st.pid))st.pid=null;if(st.lid&&!LISTS.find(x=>x.id===st.lid))st.lid=null;
  return'<div class="pp_root">'+(l.status==='error'?`<div class="pp_info" style="margin-bottom:12px">${ms('cloud_off')}<div class="t-body-m">${esc(l.error.message)}</div></div>`:'')+(st.pid?profView():st.lid?listView():mainView())+'</div>'},
 summary(){data();return SRC?T('sum',{n:PE.length,a:PE.filter(p=>p.st==='active').length}):''},
 home(){if(!MH.can('people','view'))return{};data();if(!SRC)return{};const DU=PE.filter(due),PN=PE.filter(p=>p.st==='pending'),dn=cM()?dups().length:0,ends=ROLES.filter(r=>r.g==='board'&&r.e&&days(r.e)>=0&&days(r.e)<=60);
  return{tiles:PE.length?[{icon:'card_membership',value:PE.filter(p=>p.st==='active').length,label:T('h_active'),act:'pp_go',data:{v:'mem'}}]:[],
  upcoming:[...(GA&&GA.date>=TODAY?[{date:GA.date,title:GA.title,sub:T('voters')+': '+voters().length,act:'pp_go',data:{v:'mem'}}]:[]),...(ends.length?[{date:ends[0].e,title:T('h_terms',{n:ends.length}),sub:T('g_board'),act:'pp_go',data:{v:'lead'}}]:[])],
  attention:[DU.length&&{icon:'autorenew',tone:'md',title:T('h_due',{n:DU.length}),sub:DU.map(nm).join(sep()),tag:{tone:'warn',label:T('h_due_tag')},act:'pp_fsgo',data:{v:'due'}},
   PN.length&&{icon:'how_to_reg',tone:'pri',title:T('h_pend',{n:PN.length}),sub:PN.map(nm).join(sep()),tag:{tone:'info',label:T('review')},act:'pp_go',data:{v:'mem'}},
   dn&&{icon:'cleaning_services',tone:'lo',title:T('h_dup',{n:dn}),sub:T('mergefix'),act:'pp_merge'}].filter(Boolean)}},
 search(q){if(!MH.can('people','view'))return[];data();const R=PE.filter(p=>(p.n.en+' '+p.email+' '+p.ph.replace(/\D/g,'')).toLowerCase().includes(q)).slice(0,4).map(p=>({icon:'person',title:nm(p),sub:t('mod_people')+' · '+T('s_'+p.st),act:'pp_open',data:{id:p.id}}));
  const Ls=LISTS.filter(l=>listName(l).toLowerCase().includes(q)).slice(0,5-R.length).map(l=>({icon:'filter_alt',title:listName(l),sub:T('tab_lists')+' · '+T('n_people',{n:members(l).length}),act:'pp_openlist',data:{id:l.id}}));return[...R,...Ls]},
 create(){return cE()?[{icon:'person_add',label:T('add'),act:'pp_add'},{icon:'add_home',label:T('hw_t'),act:'pp_hhwiz'},{icon:'card_membership',label:T('ap_t'),act:'pp_apply'},{icon:'forward_to_inbox',label:T('newmsg'),act:'pp_compose'},{icon:'upload_file',label:T('import_t'),act:'pp_import'}]:[]},
 /* "Get started" checklist: the first things a masjid does in People (Planning Center People and Breeze setup guides:
    membership types, households, import, first members, leadership, annual meeting) */
 onboarding(){if(!MH.can('people','view'))return[];data();const z=f=>SRC?f():null;return[
  ...(cM()?[{id:'plan',title:T('ob_plan'),sub:T('ob_plan_s'),done:()=>z(()=>PLANS.length>0),act:'pp_plan'}]:[]),
  {id:'household',title:T('ob_hh'),sub:T('ob_hh_s'),done:()=>z(()=>HHS.some(h=>hhPeople(h.id).length>0)),act:'pp_hhwiz'},
  {id:'import',title:T('ob_im'),sub:T('ob_im_s'),done:()=>z(()=>PE.length>=10),act:'pp_import'},
  {id:'member',title:T('ob_mem'),sub:T('ob_mem_s'),done:()=>z(()=>PE.some(p=>p.st!=='none')),act:'pp_apply'},
  {id:'board',title:T('ob_board'),sub:T('ob_board_s'),done:()=>z(()=>ROLES.some(r=>r.g==='board')),act:'pp_role',data:{g:'board'}},
  ...(cM()?[{id:'ga',title:T('ob_ga'),sub:T('ob_ga_s'),done:()=>z(()=>!!GA),act:'pp_gaplan'}]:[])]},
 /* Workflows → "Linked to" opens the person (or household) here */
 openRecord(entity,id){st.lid=null;st.sel=null;if(entity==='household'){st.tab='hh';st.pid=null;MH.go('people');if(HHS.find(h=>h.id===id))hhDlg(id);return}st.pid=id;MH.go('people')},
 fab(){return MH.can('people','view')&&SRC?primary():null},
 actions:{
  pp_reload:()=>{MH.invalidate('people.');SRC=null;render()},
  pp_tab:d=>{st.tab=d.v;st.pid=st.lid=null;render();const a=MH.$('#main .tab.on');a&&a.scrollIntoView({inline:'nearest',block:'nearest'})},
  pp_go:d=>{st.tab=d.v;st.pid=st.lid=null;MH.go('people')},
  pp_fs:d=>{st.fs=d.v;render()},pp_ft:d=>{st.ft=st.ft===d.v?'':d.v;render()},
  pp_fsgo:d=>{st.tab='dir';st.fs=d.v;st.ft='';st.q='';st.pid=st.lid=null;closeDlg();MH.go('people')},
  pp_clear:()=>{st.fs='all';st.ft='';st.q='';render()},
  pp_open:d=>{if(!PID(d.id))return;if(MH.$('#dlg').classList.contains('on'))closeDlg();st.pid=d.id;goPeople()},
  pp_back:()=>{if(st.pid)st.pid=null;else st.lid=null;rerender()},
  pp_openlist:d=>{st.lid=d.id;st.pid=null;st.tab='lists';goPeople()},
  pp_star:(d,el)=>{const p=PID(d.id);if(p)M('PpSetStar',{id:p.id,starred:!p.star},el)},
  pp_add:()=>{data();st.form={first:'',last:'',email:'',ph:'',hh:'',addr:'',role:'',plan:'',paid:true,tags:[],err:{}};personDlg()},
  pp_edit:d=>{const p=PID(d.id);if(!p)return;st.form={id:p.id,first:p.first,last:p.last,email:p.email,ph:p.ph,hh:p.hh||'',addr:'',role:p.role||'',plan:'',tags:[...p.tags],err:{}};personDlg()},
  pp_f_tag:d=>{collectForm();const f=st.form;f.tags=f.tags.includes(d.v)?f.tags.filter(x=>x!==d.v):[...f.tags,d.v];personDlg()},
  pp_f_paid:()=>{collectForm();st.form.paid=!st.form.paid;personDlg()},
  pp_f_save:async(d,el)=>{collectForm();const f=st.form,e=contactErr(f,f.id),g=MH.dlgGen();const em=f.email.trim().toLowerCase(),phr=f.ph.trim(),pf=phr?phFmt(phr):'';
   if(f.hh==='new'&&!f.addr.trim())e.addr=T('e_addr');
   f.err=e;if(Object.keys(e).length){personDlg();setTimeout(()=>{const x=MH.$('#dlg [aria-invalid="true"]');x&&x.focus()},60);return}
   const fn=f.first.trim().replace(/\s+/g,' '),ln=f.last.trim().replace(/\s+/g,' '),full=fn+' '+ln;let hh=f.hh||null;
   if(hh==='new'){const r=await MH.mutate('PpAddHousehold',{name:T('hh_name',{n:ln}),address:f.addr.trim()},{btn:el});if(!r)return;hh=r.ppHousehold_insert.id}
   const v={firstName:fn,lastName:ln,email:em||null,phone:pf||null,householdId:hh,tags:f.tags.join(',')||null,familyRole:hh&&f.role?f.role:null,summary:full};
   if(f.id){const r=await M('PpUpdatePerson',{id:f.id,...v},el,{success:T('saved'),close:'own'});if(r)st.form=null;return}
   const r=await MH.mutate('PpAddPerson',{...v,status:f.plan?'pending':'none',planId:f.plan||null,appliedOn:f.plan?iso(TODAY):null},{btn:el});if(!r)return;
   const id=r.ppPerson_insert.id,paid=f.plan&&f.paid,plan=f.plan;st.form=null;closeOwn(g);await reload();st.pid=id;st.lid=null;goPeople();snack(T('added',{n:full}),'person_add');
   if(paid&&PID(id)&&!MH.dlgIsOpen()){st.rn={plan,m:LAST.m,ap:true};renewDlg(id)}},
  pp_renew:d=>{const p=PID(d.id);if(!p)return;st.rn={plan:p.plan||(planOf(LAST.plan)&&LAST.plan)||(PLANS[0]&&PLANS[0].id)||'',m:LAST.m,ap:false};renewDlg(d.id)},
  pp_approve:d=>{const p=PID(d.id);if(!p)return;st.rn={plan:p.plan||(planOf(LAST.plan)&&LAST.plan)||(PLANS[0]&&PLANS[0].id)||'',m:LAST.m,ap:true};renewDlg(d.id)},
  pp_rn_m:d=>{st.rn.m=d.v;const b=MH.$('#dlg [data-act="pp_rn_save"]');if(b)renewDlg(b.dataset.id)},
  pp_rn_save:async(d,el)=>{const p=PID(d.id),f=st.rn,pl=planOf(f.plan);if(!p||!pl)return;LAST.m=f.m;LAST.plan=pl.id;const base=p.exp&&p.exp>TODAY?p.exp:TODAY,exp=addY(base);
   const group=[p,...famOf(p,f.plan)];
   const r=await M('PpRecordDues',{personId:p.id,planId:pl.id,amountCents:Math.round(pl.price*100),method:f.m,paidOn:iso(TODAY),periodEnd:iso(exp),activeIds:group.map(x=>x.id),restartIds:group.filter(x=>x.st!=='active').map(x=>x.id),summary:nm(p)+' · '+pl.name},el,{close:'own'});
   if(r)snack(T('renewed',{n:nm(p),d:fD(exp)}),'verified')},
  pp_compose:d=>{data();if(d.to==='sel'&&(!st.sel||!st.sel.size))return;const to=d.to||st.lid||'sys:expired',p=to.startsWith('p:')?PID(to.slice(2)):null;st.cm={ch:d.ch||(p&&!p.email?'sms':'email'),to,subj:'',body:'',step:1,err:{}};composeDlg()},
  pp_cm_ch:d=>{st.cm.ch=d.v;st.cm.err={};composeDlg()},
  pp_cm_ins:()=>{const c=st.cm;const pos=Math.min(c.caret??c.body.length,c.body.length);c.caret=pos+7;c.body=c.body.slice(0,pos)+'{first}'+c.body.slice(pos);composeDlg();const n=document.getElementById('pp_c_body');if(n){n.focus();n.selectionStart=n.selectionEnd=pos+7}},
  pp_cm_tpl:()=>{const c=st.cm;c.subj=T('tpl_subj');c.caret=null;c.body=c.ch==='sms'?T('tpl_body').split('\n\n').slice(0,2).join(' '):T('tpl_body');c.err={};composeDlg()},
  pp_cm_next:()=>{const c=st.cm,e={};const ok=recips(c.to).filter(p=>c.ch==='email'?p.email:p.ph);
   if(!ok.length)e.to=T('e_to');if(c.ch==='email'&&!c.subj.trim())e.subj=T('e_subj');if(!c.body.trim())e.body=T('e_body');
   c.err=e;if(Object.keys(e).length){composeDlg();return}c.step=2;composeDlg()},
  pp_cm_back:()=>{st.cm.step=1;composeDlg()},
  pp_cm_send:async(d,el)=>{const c=st.cm,ok=recips(c.to).filter(p=>c.ch==='email'?p.email:p.ph);
   const r=await M('PpLogMessage',{channel:c.ch,target:c.to==='sel'?'selection':c.to,targetLabel:toName(c.to),subject:c.ch==='email'?c.subj.trim():null,body:c.body,recipientCount:ok.length},el,{close:'own'});
   if(r){if(c.to==='sel')st.sel=null;st.cm=null;snack(T('msg_logged'),'schedule_send')}},
  pp_msgopen:d=>{const m=MSGS.find(x=>x.id===d.id);if(!m)return;openDlg(head(m.ch==='sms'?T('text'):esc(m.subj))+`<div class="dlg-body">${MH.kv(m.ch==='sms'?'sms':'mail',T('to'),esc(m.label)+' · '+T('n_sent',{n:m.n}))}${MH.kv('schedule',T('saved_on'),`<span class="num">${fD(m.d)}</span>`)}${MH.kv('schedule_send',T('status'),T('not_sent_long'))}<div class="${m.ch==='sms'?'pp_phone':'pp_mail'}">${m.ch==='sms'?`<div class="pp_bub">${esc(m.body)}</div>`:`<div class="t-body-m">${esc(m.body)}</div>`}</div></div>`+foot(B('tonal','closeDlg',t('close'),0)))},
  pp_newlist:()=>{data();st.lb={name:'',match:'all',conds:[['status','active'],['tag','volunteer']],err:''};listDlg()},
  pp_lb_m:d=>{st.lb.match=d.v;listDlg()},
  pp_lb_add:()=>{st.lb.conds.push(['tag','volunteer']);listDlg()},
  pp_lb_rm:d=>{if(st.lb.conds.length>1)st.lb.conds.splice(+d.i,1);listDlg()},
  pp_lb_save:async(d,el)=>{const b=st.lb;if(!b.name.trim()){b.err=T('e_lname');listDlg();return}
   const g=MH.dlgGen();const r=await MH.mutate('PpCreateList',{name:b.name.trim(),match:b.match},{btn:el});if(!r)return;const id=r.ppList_insert.id;
   try{for(let i=0;i<b.conds.length;i++)await MH.db.m('PpAddListRule',{listId:id,position:i,field:b.conds[i][0],value:b.conds[i][1]})}catch(e){snack(e.message,'error')}
   st.lb=null;closeOwn(g);await reload();st.tab='lists';st.lid=id;st.pid=null;goPeople();snack(T('list_saved'),'playlist_add_check')},
  pp_dellist:async(d,el)=>{const id=st.lid;const r=await M('PpDeleteList',{id},el);if(r){st.lid=null;rerender();snack(T('list_del'),'delete')}},
  pp_import:()=>{data();if(!SRC)return;importW()},
  pp_iw_sample:()=>{const w=WCUR;if(!w)return;w.v.text=SAMPLE;w.v.map=null;w.v.head=true;w.errs={};w.draw()},
  pp_hhwiz:()=>{data();if(!SRC)return;hhW()},
  pp_apply:d=>{data();if(!SRC)return;applyW(d&&d.id&&PID(d.id)?d.id:null)},
  pp_wset:d=>{const w=WCUR;if(!w)return;w.read();w.v[d.k]=d.v==='!'?!w.v[d.k]:d.v;if(d.k==='head')w.v.map=null;w.errs={};w.draw()},
  pp_hw_add:()=>{const w=WCUR;if(!w)return;w.read();const n=w.v.mem.length;w.v.mem.push(blankMem(n===1?'spouse':'child',w.v.fam));w.errs={};w.draw()},
  pp_hw_rm:d=>{const w=WCUR;if(!w)return;w.read();w.v.mem.splice(+d.i,1);w.errs={};w.draw()},
  pp_sel:()=>{st.sel=new Set();render()},
  pp_sel_x:()=>{st.sel=null;render()},
  pp_selt:d=>{if(!st.sel)return;st.sel.has(d.id)?st.sel.delete(d.id):st.sel.add(d.id);render()},
  pp_sel_all:()=>{if(!st.sel)return;const all=(st.shown||[]).every(id=>st.sel.has(id));(st.shown||[]).forEach(id=>all?st.sel.delete(id):st.sel.add(id));render()},
  pp_bt:()=>{if(!st.sel||!st.sel.size)return;st.bt={mode:'add',tag:LAST.tag||'',err:''};bulkTagDlg()},
  pp_bt_mode:d=>{st.bt.mode=d.v;bulkTagDlg()},
  pp_bt_tag:d=>{st.bt.tag=st.bt.tag===d.v?'':d.v;st.bt.err='';bulkTagDlg()},
  pp_bt_save:async(d,el)=>{const b=st.bt;if(!b.tag){b.err=T('bt_err');bulkTagDlg();return}LAST.tag=b.tag;const g=MH.dlgGen();el.disabled=true;let n=0,bad=0;
   for(const p of PE.filter(x=>st.sel.has(x.id))){const has=p.tags.includes(b.tag);if(b.mode==='add'?has:!has)continue;const tg=b.mode==='add'?[...p.tags,b.tag]:p.tags.filter(k=>k!==b.tag);
    try{await MH.db.m('PpSetTags',{id:p.id,tags:TAGS.filter(k=>tg.includes(k)).join(',')||null});n++}catch(e){bad++}}
   st.bt=null;closeOwn(g);await reload();snack(bad?T('bt_part',{n,b:bad}):T('bt_done',{n,t:T('t_'+b.tag)}),bad?'warning':'sell')},
  pp_merge:()=>{data();mergeDlg()},
  pp_mg_skip:async(d,el)=>{const r=await M('PpIgnoreDuplicate',{pairKey:d.k},el,{success:T('dupe_ignored')});if(r)mergeDlg()},
  pp_mg_do:async(d,el)=>{const[ia,ib]=d.k.split('|'),a=PID(ia),b=PID(ib);if(!a||!b)return;const sc=p=>(p.st!=='none'?4:0)+(p.email?1:0)+(p.hh?1:0)+rolesOf(p.id).length;const[keep,drop]=sc(a)>=sc(b)?[a,b]:[b,a];
   const r=await M('PpMergePeople',{keepId:keep.id,dropId:drop.id,firstName:keep.first,lastName:keep.last,email:keep.email||drop.email||null,phone:keep.ph||drop.ph||null,householdId:keep.hh||drop.hh||null,tags:[...new Set([...keep.tags,...drop.tags])].join(',')||null,summary:nm(keep)+' ← '+nm(drop)},el,{success:T('merged',{n:nm(keep)}),icon:'cleaning_services'});
   if(r){if(st.pid===drop.id)st.pid=keep.id;mergeDlg()}},
  pp_ga:()=>gaDlg(),
  pp_ga_t:async(d,el)=>{if(!GA)return;const on=GAS.has(d.id);const r=await M(on?'PpUndoCheckIn':'PpCheckIn',{assemblyId:GA.id,personId:d.id},el);if(r)gaDlg()},
  pp_ga_done:()=>{closeDlg();render()},
  pp_gaplan:()=>{st.gf={title:T('ga_default'),date:'',q:'25',err:{}};gaPlanDlg()},
  pp_g_save:async(d,el)=>{const f=st.gf,e={};f.title=val('pp_g_title');f.date=val('pp_g_date');f.q=val('pp_g_q');const qn=Number(f.q);
   if(!f.title)e.title=T('e_gtitle');if(!pd(f.date))e.date=T('e_date');if(!Number.isInteger(qn)||qn<1||qn>100)e.q=T('e_q');f.err=e;if(Object.keys(e).length){gaPlanDlg();return}
   const r=await M('PpScheduleAssembly',{title:f.title,meetingOn:f.date,quorumPercent:qn},el,{success:T('ga_sched_ok'),close:'own',icon:'event'});if(r)st.gf=null},
  pp_plan:d=>{const x=d.id&&planOf(d.id);st.pf=x?{id:x.id,name:x.name,price:String(x.price),cov:x.cov,err:{}}:{name:'',price:'',cov:false,err:{}};planDlg()},
  pp_pl_cov:()=>{const f=st.pf;f.name=val('pp_pl_name');f.price=val('pp_pl_price');f.cov=!f.cov;planDlg()},
  pp_pl_save:async(d,el)=>{const f=st.pf,e={};f.name=val('pp_pl_name');f.price=val('pp_pl_price');const n=Number(f.price.replace(/[$,\s]/g,''));
   if(!f.name)e.name=T('e_pname');if(!f.price||!isFinite(n)||n<0||n>100000)e.price=T('e_price');f.err=e;if(Object.keys(e).length){planDlg();return}
   const v={name:f.name,priceCents:Math.round(n*100),coversHousehold:!!f.cov};
   const r=await M(f.id?'PpUpdatePlan':'PpAddPlan',f.id?{id:f.id,...v}:v,el,{success:T('plan_saved'),close:'own'});if(r)st.pf=null},
  pp_hh:d=>{data();hhDlg(d.id)},
  pp_hh_new:d=>{const h=HHS.find(x=>x.id===d.id);if(!h)return;const ln=(hhPeople(h.id)[0]||{}).last||'';st.form={first:'',last:ln,email:'',ph:'',hh:h.id,addr:'',role:'child',plan:'',paid:true,tags:[],err:{}};personDlg()},
  pp_hh_add:async(d,el)=>{const p=PID(val('pp_hh_sel'));if(!p)return;const r=await M('PpSetHousehold',{id:p.id,householdId:d.id},el,{success:T('hh_moved',{n:nm(p)}),icon:'home'});if(r)hhDlg(d.id)},
  pp_noteadd:async(d,el)=>{const v=val('pp_note');if(!v){snack(T('note_empty'),'error');MH.$('#pp_note').focus();return}await M('PpAddNote',{personId:d.id,body:v},el,{success:T('note_ok'),icon:'sticky_note_2'})},
  pp_tags:d=>{const p=PID(d.id);if(!p)return;st.tg=[...p.tags];tagsDlg(d.id)},
  pp_tg_t:d=>{const b=MH.$('#dlg [data-act="pp_tg_done"]');st.tg=st.tg.includes(d.v)?st.tg.filter(x=>x!==d.v):[...st.tg,d.v];if(b)tagsDlg(b.dataset.id)},
  pp_tg_done:async(d,el)=>{const r=await M('PpSetTags',{id:d.id,tags:TAGS.filter(k=>st.tg.includes(k)).join(',')||null},el,{success:T('saved'),close:'own'});if(r)st.tg=null},
  pp_role:d=>{data();if(!SRC)return;st.rf={pid:d.id||'',pick:!d.id,ep:'',g:d.g||'board',r:'director',s:iso(TODAY),e:iso(new Date(TODAY.getFullYear()+2,TODAY.getMonth(),TODAY.getDate())),x:''};roleDlg()},
  pp_rf_save:async(d,el)=>{const f=st.rf;f.s=val('pp_rf_s');f.e=val('pp_rf_e');f.x=val('pp_rf_x');if(f.pick)f.pid=val('pp_rf_p');f.es=f.ee=f.ep='';const s=pd(f.s),e=pd(f.e);
   if(f.pick&&!PID(f.pid))f.ep=T('ap_pick_err');if(!s)f.es=T('e_start');if(s&&f.e&&(!e||e<=s))f.ee=T('e_end');if(f.es||f.ee||f.ep){roleDlg();return}
   const r=await M('PpAddRole',{personId:f.pid,groupKey:f.g,role:f.r,startsOn:f.s,endsOn:f.e||null,extension:f.g==='staff'&&f.x?f.x:null},el,{success:T('role_ok'),icon:'badge',close:'own'});if(r)st.rf=null},
  pp_rmrole:(d,el)=>M('PpRemoveRole',{id:d.id},el,{success:T('role_rm'),icon:'delete'})
 },
 onInput(e){const id=e.target.id||'';if(!id.startsWith('pp_'))return false;const er=e.target.closest('.tf.err');if(er&&id!=='pp_q'){er.classList.remove('err');e.target.removeAttribute('aria-invalid');const h=er.querySelector('.help');if(h&&id!=='pp_c_body')h.textContent='';if(st.cm&&st.cm.err)delete st.cm.err[id==='pp_c_subj'?'subj':'body'];}
  if(id==='pp_q'){st.q=e.target.value;const r=dirRows();const a=document.getElementById('pp_rows'),c=document.getElementById('pp_cnt');if(a)a.innerHTML=r.html;if(c)c.textContent=T('n_people',{n:r.n});return true}
  if(id==='pp_c_subj'&&st.cm){st.cm.subj=e.target.value;return true}
  if(id==='pp_c_body'&&st.cm){st.cm.body=e.target.value;st.cm.caret=e.target.selectionStart;const c=document.getElementById('pp_c_cnt');if(c&&!(st.cm.err||{}).body)c.textContent=st.cm.ch==='sms'?T('sms_cnt',{n:st.cm.body.length}):T('merge_help');return true}
  if(id==='pp_lb_name'&&st.lb){st.lb.name=e.target.value;return true}
  return true},
 onChange(e){const id=e.target.id||'';if(!id.startsWith('pp_'))return false;const v=e.target.value;
  if(id==='pp_iw_file'&&WCUR){const w=WCUR,file=e.target.files&&e.target.files[0];if(!file)return true;if(file.size>2e6){w.errs={text:T('im_big')};w.draw();return true}
   file.text().then(x=>{if(WCUR!==w)return;w.v.text=x;w.v.map=null;w.v.head=true;w.errs={};w.draw()},()=>{w.errs={text:T('im_read')};w.draw()});return true}
  if(id==='pp_hw_plan'&&WCUR){WCUR.read();WCUR.draw();return true}
  if(id==='pp_rf_p'&&st.rf){st.rf.pid=v;return true}
  if(id==='pp_c_to'&&st.cm){st.cm.to=v;st.cm.err={};composeDlg();return true}
  if(id==='pp_f_hh'||id==='pp_f_plan'){collectForm();personDlg();return true}
  if(id==='pp_rn_plan'&&st.rn){st.rn.plan=v;const b=MH.$('#dlg [data-act="pp_rn_save"]');if(b)renewDlg(b.dataset.id);return true}
  if(st.lb&&/^pp_lb_[fv]\d$/.test(id)){const i=+id.slice(-1);if(id[6]==='f'){st.lb.conds[i]=[v,FIELDS[v][0]]}else st.lb.conds[i][1]=v;listDlg();return true}
  if(id==='pp_rf_g'&&st.rf){if(st.rf.pick)st.rf.pid=val('pp_rf_p');st.rf.s=val('pp_rf_s');st.rf.e=val('pp_rf_e');st.rf.x=val('pp_rf_x');st.rf.g=v;if(v==='staff')st.rf.e='';roleDlg();return true}
  if(id==='pp_rf_r'&&st.rf){st.rf.r=v;return true}
  return true}
});
})();
