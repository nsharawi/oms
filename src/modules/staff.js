/* Staff module: HR-lite for masjid employees and contractors. Directory, onboarding and offboarding checklists, time off with balances
   and approval, weekly schedules, training and credential expiry, documents (links only), contracts, and performance check-ins.
   Payroll is out of scope. Never stores SSNs, bank or card numbers, or government ID numbers: checklists hold a status only.
   Real data on SQL Connect (dataconnect/connector/staff.gql). */
(function(){
const {register,t,esc,ms,deptHead,openDlg,closeDlg,head,snack,render,go,initials,fDay,fTime,dataAttrs,kv}=MH;
const DAYMS=864e5;
const sod=d=>new Date(d.getFullYear(),d.getMonth(),d.getDate());
const today=()=>sod(new Date());
const addD=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
const addM=(d,n)=>new Date(d.getFullYear(),d.getMonth()+n,d.getDate());
const iso=d=>d?`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`:'';
const pISO=s=>{const m=/^(\d{4})-(\d\d)-(\d\d)/.exec(s||'');return m?new Date(+m[1],m[2]-1,+m[3]):null};
const hm=s=>{const m=/^(\d\d):(\d\d)/.exec(s||'');return m?[+m[1],+m[2]]:null};
const hhmm=d=>`${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
const loc=()=>MH.lang==='ar'?'ar':'en-US';
const fD=d=>d?new Intl.DateTimeFormat(loc(),{month:'short',day:'numeric',year:'numeric'}).format(d):'';
const fMonY=d=>new Intl.DateTimeFormat(loc(),{month:'long',year:'numeric'}).format(d);
const wdS=d=>new Intl.DateTimeFormat(loc(),{weekday:'narrow'}).format(d);
const fH=n=>String(Math.round((+n||0)*100)/100);
const days=(a,b)=>Math.round((sod(b)-sod(a))/DAYMS);
const money=c=>(c/100).toLocaleString('en-US',{style:'currency',currency:'USD',minimumFractionDigits:c%100?2:0});
const P=MH.P,L=MH.L;
const KEY='staff';

/* ---------- state and data ---------- */
const st=MH.state.staff={tab:'people',page:'main',id:null,q:'',pf:'all',toseg:'requests',mo:0,wk:0,trf:'action',f:{},redraw:null};
let cache=null;
/* Last choices, remembered for this session and organization so repeated work needs fewer clicks */
const MEMO={tpl:{}};
MH.onOrgChange(()=>{for(const k in MEMO)delete MEMO[k];MEMO.tpl={};Object.assign(st,{tab:'people',page:'main',id:null,q:'',pf:'all',toseg:'requests',mo:0,wk:0,trf:'action',f:{},redraw:null});cache=null});
const canE=()=>MH.can(KEY,'edit'),canM=()=>MH.can(KEY,'manage');
const LD=()=>MH.loader('staff.data',()=>MH.db.q('StData',{}));
const LP=()=>canE()?MH.loader('staff.private',()=>MH.db.q('StPrivate',{})):null;
const LG=()=>canM()?MH.loader('staff.manage',()=>MH.db.q('StManage',{})):null;
const LME=()=>MH.loader('staff.me',()=>MH.db.q('StMe',{}));
const wkStart=()=>{const d=today();return addD(d,-d.getDay()+st.wk*7)};
const LS=()=>{const a=wkStart(),b=addD(a,7);return MH.loader('staff.shifts.'+iso(a),()=>MH.db.q('StShifts',{from:a.toISOString(),to:b.toISOString()}))};
const EMPTY={staff:[],pols:[],appr:[],ctypes:[],ec:{},tasks:[],reqs:[],entries:[],creds:[],docs:[],tpls:[],items:[],cons:[],cks:[],pay:{},me:null,mine:[],myEnt:[],myCreds:[],team:[],priv:false,mg:false};
let M=EMPTY;
const reqOf=r=>({id:r.id,s:r.staff.id,p:r.policy?r.policy.id:null,a:pISO(r.startDate),b:pISO(r.endDate),h:r.hours||0,note:r.note||'',status:r.status||'approved',dnote:r.decisionNote||'',by:r.decidedBy||'',at:r.createdAt?new Date(r.createdAt):null});
const entOf=e=>({id:e.id,s:e.staff.id,p:e.policy.id,kind:e.kind,h:e.hours,wh:e.workedHours||null,on:pISO(e.onDate),note:e.note||''});
function sync(){const a=LD(),p=LP(),g=LG(),me=LME();if(!a.data){M=EMPTY;return null}
 const pd=p&&p.data,gd=g&&g.data,md=me.data;
 if(cache&&cache.a===a.data&&cache.p===pd&&cache.g===gd&&cache.me===md){M=cache.m;return M}
 const d=a.data,m={priv:!!pd,mg:!!gd};
 const mgrOf={};(d.stReports||[]).forEach(r=>mgrOf[r.staff.id]=r.manager.id);
 m.staff=d.stStaffs.map(s=>({id:s.id,n:s.name,pos:s.position,dept:s.department||'',type:s.empType,hourly:!!s.hourly,sup:!!s.supervisor,start:pISO(s.startDate),end:pISO(s.endDate),status:s.status,reason:s.endReason||'',mgr:mgrOf[s.id]||'',email:s.workEmail||'',ph:s.workPhone||''}));
 m.pols=d.stLeavePolicies.map(x=>({id:x.id,n:x.name,kind:x.kind,method:x.method,paid:!!x.paid,acc:x.accrueHours,per:x.perHours,grant:x.grantHours,cap:x.capHours,useCap:x.useCapHours,wait:x.waitDays||0,types:x.forTypes||[]}));
 m.appr=d.stLeaveRequests.map(reqOf);
 m.ctypes=d.stCredTypes.map(x=>({id:x.id,n:x.name,months:x.validMonths,warn:x.warnDays,req:x.requiredFor,note:x.note||''}));
 m.ec={};m.tasks=[];m.reqs=[];m.entries=[];m.creds=[];m.docs=[];m.tpls=[];m.items=[];m.cons=[];
 if(pd){pd.stEmergencies.forEach(e=>m.ec[e.staff.id]={n:e.name||'',r:e.relation||'',ph:e.phone||'',alt:e.altPhone||''});
  m.tasks=pd.stTasks.map(x=>({id:x.id,s:x.staff.id,kind:x.kind,label:x.label,help:x.help||'',due:pISO(x.dueOn),sort:x.sort,done:x.doneAt?new Date(x.doneAt):null,by:x.doneBy||''}));
  m.reqs=pd.stLeaveRequests.map(reqOf);m.entries=pd.stLeaveEntries.map(entOf);
  m.creds=pd.stCredentials.map(x=>({id:x.id,s:x.staff.id,t:x.credType.id,on:pISO(x.completedOn),exp:pISO(x.expiresOn),h:x.hours,note:x.note||''}));
  m.docs=pd.stDocs.map(x=>({id:x.id,s:x.staff?x.staff.id:'',label:x.label,kind:x.kind,url:x.url||'',note:x.note||''}));
  m.tpls=pd.stTemplates.map(x=>({id:x.id,n:x.name,kind:x.kind,to:x.appliesTo||''}));
  m.items=pd.stTemplateItems.map(x=>({id:x.id,tpl:x.template.id,label:x.label,help:x.help||'',due:x.dueDays,sort:x.sort}));
  m.cons=pd.stContracts.map(x=>({id:x.id,s:x.staff.id,title:x.title,a:pISO(x.startOn),b:pISO(x.endOn),renew:pISO(x.renewOn),status:x.status,terms:x.terms||''}))}
 m.cks=gd?gd.stCheckins.map(x=>({id:x.id,s:x.staff.id,kind:x.kind,on:pISO(x.onDate),goals:x.goals||'',notes:x.notes||'',next:pISO(x.nextOn)})):[];
 m.pay={};if(gd)gd.stPays.forEach(x=>m.pay[x.contract.id]={c:x.amountCents,per:x.period||'',note:x.note||''});
 m.me=md&&md.stStaffs[0]?md.stStaffs[0].id:null;
 m.mine=md?md.mine.map(reqOf):[];m.myEnt=md?md.entries.map(entOf):[];m.myCreds=md?md.creds.map(x=>({s:x.staff.id,t:x.credType.id,on:pISO(x.completedOn),exp:pISO(x.expiresOn)})):[];
 m.team=md?md.team.map(reqOf):[];
 cache={a:a.data,p:pd,g:gd,me:md,m};M=m;return m}

/* ---------- derived ---------- */
const stf=id=>M.staff.find(s=>s.id===id);
const pol=id=>M.pols.find(p=>p.id===id);
const ctype=id=>M.ctypes.find(c=>c.id===id);
const nm=id=>(stf(id)||{n:''}).n;
const active=()=>M.staff.filter(s=>s.status!=='former');
const isEmp=s=>s.type==='ft'||s.type==='pt';
const outOn=(sid,d)=>M.appr.some(r=>r.s===sid&&r.a<=d&&r.b>=d);
const outToday=()=>active().filter(s=>outOn(s.id,today()));
const tasksOf=(sid,kind)=>M.tasks.filter(x=>x.s===sid&&(!kind||x.kind===kind)).sort((a,b)=>a.sort-b.sort);
const openTasks=sid=>M.tasks.filter(x=>x.s===sid&&!x.done);
const overdue=x=>!x.done&&x.due&&x.due<today();
const entriesOf=sid=>(M.priv?M.entries:M.myEnt).filter(e=>e.s===sid);
const takenOf=sid=>(M.priv?M.reqs.filter(r=>r.status==='approved'):M.mine.filter(r=>r.status==='approved')).filter(r=>r.s===sid);
const canSeeBal=sid=>M.priv||sid===M.me;
const bal=(sid,pid)=>entriesOf(sid).filter(e=>e.p===pid).reduce((a,e)=>a+e.h,0)-takenOf(sid).filter(r=>r.p===pid).reduce((a,r)=>a+r.h,0);
const yearTaken=(sid,pid,y)=>takenOf(sid).filter(r=>r.p===pid&&r.a.getFullYear()===y).reduce((a,r)=>a+r.h,0);
const polsFor=s=>M.pols.filter(p=>!p.types.length||p.types.includes(s.type));
const credsOf=sid=>(M.priv?M.creds:M.myCreds).filter(c=>c.s===sid);
const latest=(sid,tid)=>credsOf(sid).filter(c=>c.t===tid).sort((a,b)=>b.on-a.on)[0]||null;
const required=(ct,s)=>s.status!=='former'&&(ct.req==='all'||(ct.req==='employees'&&isEmp(s))||(ct.req==='supervisors'&&s.sup));
function credStat(ct,s){const c=latest(s.id,ct.id);
 if(!c)return required(ct,s)?{k:'missing'}:null;
 if(c.exp&&c.exp<today())return{k:'expired',c};
 if(c.exp&&days(today(),c.exp)<=(ct.warn||0))return{k:'expiring',c};
 return{k:'ok',c}}
const credIssues=()=>{const R=[];active().forEach(s=>M.ctypes.forEach(ct=>{const x=credStat(ct,s);if(x&&x.k!=='ok')R.push({s,ct,...x})}));return R.sort((a,b)=>({expired:0,missing:1,expiring:2}[a.k]-{expired:0,missing:1,expiring:2}[b.k]))};
const renewSoon=()=>M.cons.filter(c=>c.status==='active'&&c.renew&&days(today(),c.renew)<=60).sort((a,b)=>a.renew-b.renew);
const pendingForMe=()=>canM()?M.reqs.filter(r=>r.status==='pending'):M.team;
const workdays=(a,b)=>{let n=0;for(let d=a;d<=b;d=addD(d,1))if(d.getDay()!==0&&d.getDay()!==6)n++;return n};
const calcAccrual=(p,worked,cur)=>{const raw=p.acc&&p.per?worked*p.acc/p.per:0;const room=p.cap!=null?Math.max(0,p.cap-cur):Infinity;return Math.round(Math.min(raw,room)*100)/100};

/* ---------- small UI helpers ---------- */
const E=x=>esc(L(x));
const H1=x=>`<span role="heading" aria-level="1">${x}</span>`;
const AV=s=>`<span class="avatar">${esc(initials((s&&s.n)||'?'))}</span>`;
const DB=d=>`<span class="datebox"><b class="num">${d.getDate()}</b><small>${MH.fMon(d)}</small></span>`;
const IB=(act,ic,lbl,data,cls='')=>`<button class="icon-btn st" data-act="${act}" ${dataAttrs(data||{})} aria-label="${esc(lbl)}" title="${esc(lbl)}">${ms(ic,cls)}</button>`;
const SEG=(cur,keys,act,pre)=>`<div class="seg">${keys.map(k=>`<button class="st ${cur===k?'on':''}" data-act="${act}" data-v="${k}" aria-pressed="${cur===k}">${cur===k?ms('check'):''}${t(pre+k)}</button>`).join('')}</div>`;
const CHIPS=(cur,keys,act,pre)=>keys.map(k=>`<button class="chip st ${cur===k?'on':''}" data-act="${act}" data-v="${k}" aria-pressed="${cur===k}">${cur===k?ms('check'):''}${t(pre+k)}</button>`).join('');
const MINI=a=>`<div class="mini-stats st_mini">${a.map(([v,l])=>`<div><b class="num">${v}</b><span>${esc(l)}</span></div>`).join('')}</div>`;
const bar=(a,b)=>`<div class="bar"><i style="width:${b?Math.min(100,a/b*100):0}%"></i></div>`;
const EV=(icon,tk,sk,btn='')=>MH.emptyView(icon,t(tk),sk?t(sk):'',btn?`<div style="margin-top:12px">${btn}</div>`:'');
const BTN=(act,ic,lk,data,cls='filled')=>`<button class="btn ${cls} has-icon st" data-act="${act}" ${dataAttrs(data||{})}>${ms(ic)}${t(lk)}</button>`;
const TAG=(tone,txt,ic)=>`<span class="tag ${tone}">${ic?ms(ic):''}${esc(txt)}</span>`;
const typeTag=s=>TAG(s.type==='contractor'?'info':s.type==='stipend'?'neutral':'neutral',t('st_ty_'+s.type));
const SEC=(title,btn='',body='')=>`<section class="section"><div class="section-h"><h2 class="t-title-m st_h">${esc(title)}</h2>${btn}</div>${body}</section>`;
const safeUrl=u=>/^https?:\/\/[^\s"'<>]+$/i.test(u||'')?u:'';
const credTag=x=>{if(!x)return'';const m={ok:['ok','verified',x.c&&x.c.exp?t('st_valid_until',{d:fD(x.c.exp)}):t('st_cr_ok')],expiring:['warn','schedule',t('st_expires',{d:fD(x.c&&x.c.exp)})],expired:['bad','gpp_bad',t('st_expired_on',{d:fD(x.c&&x.c.exp)})],missing:['bad','error',t('st_missing')]}[x.k];return TAG(m[0],m[2],m[1])};
const statusTag=r=>TAG({pending:'warn',approved:'ok',declined:'bad',cancelled:'neutral'}[r.status]||'neutral',t('st_rs_'+r.status));
const range=r=>r.a&&r.b&&+r.a!==+r.b?`${fDay(r.a)} – ${fDay(r.b)}`:fDay(r.a);

/* ---------- form helpers ---------- */
const help=e=>e?`<span class="help">${esc(e)}</span>`:'';
const tf=(k,lbl,o={})=>`<label class="tf ${o.err?'err':''}"><input id="st_f_${k}" type="${o.type||'text'}" value="${esc(st.f[k]??'')}" ${o.a||''}><span class="lbl">${esc(lbl)}</span>${help(o.err||o.help)}</label>`;
const ta=(k,lbl,o={})=>`<label class="tf ${o.err?'err':''}"><textarea id="st_f_${k}" ${o.a||''}>${esc(st.f[k]??'')}</textarea><span class="lbl">${esc(lbl)}</span>${help(o.err||o.help)}</label>`;
const sel=(k,lbl,opts,o={})=>`<label class="tf ${o.err?'err':''}"><select id="st_f_${k}">${opts.map(([v,l])=>`<option value="${esc(v)}" ${String(st.f[k]??'')===String(v)?'selected':''}>${esc(l)}</option>`).join('')}</select><span class="lbl">${esc(lbl)}</span>${ms('arrow_drop_down','trail')}${help(o.err||o.help)}</label>`;
const segF=(g,items,lbl)=>`<div>${lbl?`<div class="t-label-l st_flbl">${esc(lbl)}</div>`:''}<div class="seg full st_seg">${items.map(([k,l])=>`<button type="button" class="st ${st.f[g]===k?'on':''}" aria-pressed="${st.f[g]===k}" data-act="st_fseg" data-g="${g}" data-k="${k}">${st.f[g]===k?ms('check'):''}${esc(l)}</button>`).join('')}</div></div>`;
const chipSet=(g,items,lbl,err)=>`<div><div class="t-label-l st_flbl">${esc(lbl)}</div><div class="chips st_wrap">${items.map(([k,l])=>{const on=(st.f[g]||[]).includes(k);return`<button type="button" class="chip st ${on?'on':''}" data-act="st_ftog" data-g="${g}" data-k="${k}" aria-pressed="${on}">${on?ms('check'):''}${esc(l)}</button>`}).join('')}</div>${err?`<div class="t-body-s st_errt">${esc(err)}</div>`:''}</div>`;
const sw=(g,lbl,sub)=>`<div class="switch-row"><div><div class="t-body-l">${esc(lbl)}</div>${sub?`<div class="t-body-m muted">${esc(sub)}</div>`:''}</div><button type="button" class="switch ${st.f[g]?'on':''}" data-act="st_fsw" data-g="${g}" role="switch" aria-checked="${!!st.f[g]}" aria-label="${esc(lbl)}"></button></div>`;
const note=(ic,txt)=>`<div class="phone-note st_note">${ms(ic)}<div class="t-body-m">${txt}</div></div>`;
const foot=(primary,act,data={},extra='')=>`<div class="dlg-foot">${extra}<button class="btn text st" data-act="closeDlg">${t('st_cancel')}</button><button class="btn filled st" data-act="${act}" ${dataAttrs(data)}>${esc(primary)}</button></div>`;
const emailOk=s=>/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s||'');
const phoneOk=s=>!s||String(s).replace(/\D/g,'').length>=10;
const S=k=>String(st.f[k]??'').trim();
const N=k=>{const v=S(k);return v===''?null:Number(v)};
const staffOpts=(blank,list)=>[...(blank?[['',blank]]:[]),...(list||active()).slice().sort((a,b)=>a.n.localeCompare(b.n)).map(s=>[s.id,s.n])];
/* Several writes in a row: busy button, plain error in a snackbar, reload while keeping data on screen, and close only the
   dialog the save started from (same rule as MH.mutate close:'own'). */
const busy=async(el,fn,close)=>{const g=MH.dlgGen(),own=MH.dlgIsOpen()&&!!(el&&el.closest&&el.closest('#dlg'));if(el)el.disabled=true;let ok=false;
 try{await fn();ok=true}catch(e){snack(e.message||t('st_err'),'error')}
 finally{await MH.refresh('staff.');sync();if(ok&&close&&own&&MH.dlgIsOpen()&&MH.dlgGen()===g)closeDlg();render();if(el&&el.isConnected)el.disabled=false}return ok};
function live(){const el=MH.$('#st_live');if(!el)return;const h=el.dataset.sid?balPreview(el.dataset.sid):MH.$('#st_f_s')?clashHtml():null;if(h!=null&&el.innerHTML!==h)el.innerHTML=h}
async function reload(){await MH.refresh('staff.');sync()}

/* ---------- views ---------- */
const TABS=()=>['people',...(canE()?['onboarding']:[]),'timeoff','schedule',...(canE()?['training','contracts']:[]),...(canM()?['checkins','settings']:[])];
const DESK={people:['person_add','st_add_staff','st_add',1],onboarding:['checklist','st_start_list','st_onb',1],timeoff:['event_busy','st_request','st_req',0],schedule:['add','st_add_shift','st_shift',1],training:['workspace_premium','st_record','st_cred',1],contracts:['contract','st_add_contract','st_con',1],checkins:['rate_review','st_add_checkin','st_ck',2]};
const deskAct=k=>{const d=DESK[k];if(!d)return null;if(d[3]===1&&!canE())return null;if(d[3]===2&&!canM())return null;if(k==='timeoff'&&!canE()&&!M.me)return null;return d};
function view(){const a=LD();LP();LG();LME();
 if(a.status==='error'&&!a.data)return'<div class="st_root">'+deptHead(H1(t('mod_staff')),'go','departments')+MH.errorView(a.error,'st_retry')+'</div>';
 if(!a.data)return'<div class="st_root">'+deptHead(H1(t('mod_staff')),'go','departments')+MH.loadingView()+'</div>';
 sync();
 if(st.page==='person'&&stf(st.id))return personPage();st.page='main';
 if(!TABS().includes(st.tab))st.tab='people';
 const pend=pendingForMe().length,iss=canE()?credIssues().length:0;
 const cnt={people:active().length,onboarding:M.staff.filter(s=>openTasks(s.id).length).length,timeoff:pend||'',schedule:'',training:iss||'',contracts:M.cons.filter(c=>c.status==='active').length,checkins:'',settings:''};
 const d=deskAct(st.tab);const btn=d?`<button class="btn filled has-icon st desk-only" data-act="${d[2]}">${ms(d[0])}${t(d[1])}</button>`:'';
 return '<div class="st_root">'+deptHead(H1(t('mod_staff')),'go','departments',btn)+
 `<div class="tabs section" role="tablist">${TABS().map(k=>`<button class="tab st ${st.tab===k?'on':''}" role="tab" aria-selected="${st.tab===k}" data-act="st_tab" data-v="${k}">${t('st_tab_'+k)}${cnt[k]!==''&&cnt[k]!==0?`<span class="count num">${cnt[k]}</span>`:''}</button>`).join('')}</div>`+
 ({people:peopleTab,onboarding:onbTab,timeoff:timeoffTab,schedule:schedTab,training:trainTab,contracts:conTab,checkins:ckTab,settings:setTab}[st.tab]||peopleTab)()+'</div>'}

/* Directory */
function peopleTab(){if(!M.staff.length)return MH.onboardingCard(KEY)+EV('badge','st_e_staff','st_e_staff_s',canE()?BTN('st_add','person_add','st_add_staff'):'');
 const fs=['all','ft','pt','contractor','stipend','former'];if(!fs.includes(st.pf))st.pf='all';
 return`<label class="search">${ms('search')}<input id="st_q" type="search" value="${esc(st.q)}" placeholder="${t('st_search')}" aria-label="${t('st_search')}" autocomplete="off"></label>
 <div class="chips" style="margin-top:12px" role="group">${CHIPS(st.pf,fs,'st_pf','st_pf_')}</div><div id="st_plist" style="margin-top:12px">${peopleList()}</div>`}
function peopleList(){const q=st.q.toLowerCase();
 const list=M.staff.filter(s=>st.pf==='former'?s.status==='former':s.status!=='former'&&(st.pf==='all'||s.type===st.pf)).filter(s=>!q||[s.n,s.pos,s.dept,s.email].join(' ').toLowerCase().includes(q));
 return`<div class="list">${list.map(s=>{const ot=M.priv?openTasks(s.id):[];const onb=ot.length?tasksOf(s.id,ot[0].kind):[];
  const tags=[typeTag(s),s.status==='leaving'&&s.end?TAG('warn',t('st_leaving_on',{d:fDay(s.end)}),'logout'):'',outOn(s.id,today())?TAG('info',t('st_out_today'),'beach_access'):'',ot.length?TAG(ot.some(overdue)?'bad':'neutral',t(ot[0].kind==='offboard'?'st_offb_prog':'st_onb_prog',{a:onb.filter(x=>x.done).length,b:onb.length}),'checklist'):''].join('');
  return`<button class="li st" data-act="st_open" data-id="${s.id}">${AV(s)}<span class="grow"><div class="t-body-l">${esc(s.n)}</div><div class="t-body-m muted st_ell">${esc([s.pos,s.dept].filter(Boolean).join(' · '))}</div><div class="skills">${tags}</div></span>${ms('chevron_right','flip muted')}</button>`}).join('')||`<div class="empty">${t('st_no_match')}</div>`}</div>`}

/* Person page */
function personPage(){const s=stf(st.id),ed=canE(),mg=canM(),mgr=stf(s.mgr),self=s.id===M.me;
 const reports=M.staff.filter(x=>x.mgr===s.id&&x.status!=='former');
 const acts=ed?`<div class="btn-row st_acts">${BTN('st_edit','edit','st_edit',{id:s.id},'tonal')}${s.status==='active'?BTN('st_offb','logout','st_offboard',{id:s.id},'outlined'):s.status==='leaving'?BTN('st_former','person_off','st_mark_former',{id:s.id},'outlined'):BTN('st_reactivate','person_check','st_reactivate',{id:s.id},'outlined')}</div>`:'';
 let h='<div class="st_root">'+deptHead(H1(esc(s.n)),'st_back')+`<div class="card outlined st_info"><div class="st_ph">${AV(s)}<div class="grow"><div class="t-title-m">${esc(s.pos)}</div><div class="t-body-m muted">${esc(s.dept||t('st_no_dept'))}</div><div class="st_tags">${typeTag(s)}${s.hourly?TAG('neutral',t('st_hourly')):''}${s.sup?TAG('neutral',t('st_supervisor')):''}${s.status!=='active'?TAG(s.status==='leaving'?'warn':'neutral',t('st_ss_'+s.status)):''}</div></div></div>
  ${kv('event',t('st_start'),esc(fD(s.start)))}${s.end?kv('event_busy',t('st_last_day'),esc(fD(s.end)+(s.reason&&s.status!=='active'?' · '+t('st_er_'+s.reason):''))):''}${kv('supervisor_account',t('st_manager'),mgr?`<button class="btn text st st_link" data-act="st_open" data-id="${mgr.id}">${esc(mgr.n)}</button>`:esc(t('st_none')))}
  ${reports.length?kv('groups',t('st_reports'),esc(reports.map(x=>x.n).join(', '))):''}${s.email?kv('mail',t('st_work_email'),`<a href="mailto:${esc(s.email)}">${esc(s.email)}</a>`):''}${s.ph?kv('call',t('st_work_phone'),`<a href="tel:${esc(s.ph.replace(/[^\d+]/g,''))}" class="num">${esc(s.ph)}</a>`):''}${acts}</div>`;
 h+=MH.workflowCard({module:KEY,entity:'staff',entityId:s.id,entityLabel:s.n});
 if(ed){const ec=M.ec[s.id]||{};h+=SEC(t('st_ec'),'',`<div class="card outlined">${ec.n||ec.ph?`${kv('contact_emergency',esc(ec.n||'—'),esc(ec.r?t('st_rel_'+ec.r):''))}${ec.ph?kv('call',t('st_phone'),`<a class="num" href="tel:${esc(ec.ph.replace(/[^\d+]/g,''))}">${esc(ec.ph)}</a>`):''}${ec.alt?kv('call',t('st_alt_phone'),`<span class="num">${esc(ec.alt)}</span>`):''}`:`<div class="t-body-m muted">${t('st_ec_none')}</div>`}</div>`)}
 if(ed){const ts=tasksOf(s.id);h+=SEC(t('st_tab_onboarding'),BTN('st_onb','playlist_add','st_apply_tpl',{id:s.id},'text'),ts.length?checklist(s,ts):`<div class="empty">${t('st_no_tasks')}</div>`)}
 if(ed||self||canSeeBal(s.id)){const ps=polsFor(s);h+=SEC(t('st_balances'),(ed||self)?BTN('st_req','event_busy','st_request',{id:s.id},'text'):'',ps.length?`<div class="list">${ps.map(p=>balRow(s,p)).join('')}</div>`:`<div class="empty">${t(M.pols.length?'st_no_pol_type':'st_no_pols')}</div>`)}
 if(ed){const rows=M.ctypes.map(ct=>({ct,x:credStat(ct,s)})).filter(r=>r.x);h+=SEC(t('st_tab_training'),BTN('st_cred','add','st_record',{id:s.id},'text'),rows.length?`<div class="list">${rows.map(({ct,x})=>`<div class="li st_mrow"><span class="lead sq ${x.k==='ok'?'ter':x.k==='expiring'?'md':'hi'}">${ms('workspace_premium')}</span><span class="grow"><div class="t-body-l">${esc(ct.n)}</div><div class="t-body-m muted">${x.c?esc(t('st_completed_on',{d:fD(x.c.on)}))+(x.c.h?' · '+esc(t('st_h_n',{n:fH(x.c.h)})):''):esc(t('st_required_for_'+ct.req))}</div></span>${credTag(x)}${x.c?IB('st_delcred','delete',t('st_delete'),{id:x.c.id}):''}</div>`).join('')}</div>`:`<div class="empty">${t('st_no_creds')}</div>`)}
 if(ed)h+=`<div class="st_files"><p class="t-body-s muted st_fnote">${ms('lock','sm')} ${esc(t('st_files_h'))}</p>${MH.files.attach({module:KEY,entity:'staff',entityId:s.id,title:t('st_files'),sensitive:true})}</div>`;
 if(ed){const ds=M.docs.filter(x=>x.s===s.id);h+=SEC(t('st_docs'),BTN('st_doc','add_link','st_add_doc',{id:s.id},'text'),ds.length?`<div class="list">${ds.map(docRow).join('')}</div>`:`<div class="empty">${t('st_no_docs')}</div>`)}
 if(ed){const cs=M.cons.filter(c=>c.s===s.id);h+=SEC(t('st_tab_contracts'),BTN('st_con','add','st_add_contract',{id:s.id},'text'),cs.length?`<div class="list">${cs.map(conRow).join('')}</div>`:`<div class="empty">${t('st_no_cons')}</div>`)}
 if(mg){const ks=M.cks.filter(c=>c.s===s.id);h+=SEC(t('st_tab_checkins'),BTN('st_ck','add','st_add_checkin',{id:s.id},'text'),ks.length?`<div class="list">${ks.map(ckRow).join('')}</div>`:`<div class="empty">${t('st_no_cks')}</div>`)}
 return h+'</div>'}
function checklist(s,ts){const groups=['onboard','offboard'].map(k=>[k,ts.filter(x=>x.kind===k)]).filter(g=>g[1].length);
 return groups.map(([k,list])=>{const done=list.filter(x=>x.done).length;return`<div class="card outlined st_cl"><div class="st_clh"><div class="t-title-s">${t('st_kind_'+k)}</div><span class="t-body-s muted num">${t('st_done_of',{a:done,b:list.length})}</span></div>${bar(done,list.length)}
  <div class="list st_tl">${list.map(x=>`<div class="li st_mrow"><button type="button" class="check-row st st_chk" data-act="st_task" data-id="${x.id}" data-v="${x.done?'0':'1'}" role="checkbox" aria-checked="${!!x.done}"><span class="cb ${x.done?'on':''}">${x.done?ms('check'):''}</span><span class="grow"><span class="t-body-l ${x.done?'st_done':''}">${esc(x.label)}</span>${x.help?`<span class="t-body-s muted st_blk">${esc(x.help)}</span>`:''}<span class="t-body-s muted st_blk num">${x.done?esc(t('st_done_by',{d:fD(x.done),b:x.by})):x.due?esc(t('st_due',{d:fD(x.due)})):''}</span></span></button>${overdue(x)?TAG('bad',t('st_overdue')):''}${IB('st_deltask','delete',t('st_delete'),{id:x.id})}</div>`).join('')}</div>
  <div class="btn-row"><button class="btn text has-icon st" data-act="st_additem" data-id="${s.id}" data-v="${k}">${ms('add')}${t('st_add_item')}</button></div></div>`}).join('')}
function balRow(s,p){const b=bal(s.id,p.id),y=new Date().getFullYear(),used=yearTaken(s.id,p.id,y);
 const sub=p.method==='none'?t('st_used_year',{n:fH(used)}):[p.cap!=null?t('st_cap_n',{n:fH(p.cap)}):'',p.useCap!=null?t('st_usecap_n',{a:fH(used),b:fH(p.useCap)}):t('st_used_year',{n:fH(used)})].filter(Boolean).join(' · ');
 return`<div class="li st_mrow"><span class="lead sq ter">${ms(p.kind==='sick'?'medical_services':p.kind==='vacation'?'beach_access':'event_busy')}</span><span class="grow"><div class="t-body-l">${esc(p.n)}</div><div class="t-body-m muted num">${esc(sub)}</div></span>${p.method==='none'?'':`<span class="t-title-m num ${b<0?'st_neg':''}">${esc(t('st_h_n',{n:fH(b)}))}</span>`}${canM()&&p.method!=='none'?IB('st_bal','add_circle',t('st_add_hours'),{id:s.id,p:p.id}):''}</div>`}
function docRow(x){const u=safeUrl(x.url);return`<div class="li st_mrow"><span class="lead sq lo">${ms(x.kind==='contract'?'contract':x.kind==='jd'?'work':x.kind==='policy'?'policy':'description')}</span><span class="grow"><div class="t-body-l">${u?`<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(x.label)}</a>`:esc(x.label)}</div><div class="t-body-m muted">${esc([t('st_dk_'+x.kind),x.note].filter(Boolean).join(' · '))}</div></span>${canE()?IB('st_deldoc','delete',t('st_delete'),{id:x.id}):''}</div>`}
function conRow(c){const pay=M.pay[c.id],s=stf(c.s);const soon=c.status==='active'&&c.renew&&days(today(),c.renew)<=60;
 return`<button class="li st st_mrow" data-act="st_conedit" data-id="${c.id}"><span class="lead sq ter">${ms('contract')}</span><span class="grow"><div class="t-body-l">${esc(c.title)}${st.page!=='person'&&s?' · '+esc(s.n):''}</div><div class="t-body-m muted num">${esc(fD(c.a))} – ${esc(c.b?fD(c.b):t('st_open_ended'))}${c.renew?' · '+esc(t('st_renew_on',{d:fD(c.renew)})):''}${canM()&&pay&&pay.c!=null?' · '+esc(money(pay.c))+(pay.per?' '+t('st_per_'+pay.per):''):''}</div></span>${soon?TAG(days(today(),c.renew)<0?'bad':'warn',days(today(),c.renew)<0?t('st_renew_past'):t('st_renew_in',{n:days(today(),c.renew)}),'autorenew'):TAG(c.status==='active'?'ok':'neutral',t('st_cs_'+c.status))}</button>`}
function ckRow(c){const s=stf(c.s);return`<button class="li st st_mrow" data-act="st_ckedit" data-id="${c.id}">${DB(c.on)}<span class="grow"><div class="t-body-l">${esc(t('st_ck_'+c.kind))}${st.page!=='person'&&s?' · '+esc(s.n):''}</div><div class="t-body-m muted st_ell">${esc(c.goals||c.notes||'')}</div></span>${c.next?TAG(c.next<today()?'bad':'neutral',t('st_next_on',{d:fDay(c.next)})):''}</button>`}

/* Checklists */
function onbTab(){const ppl=M.staff.filter(s=>openTasks(s.id).length);
 if(!ppl.length)return EV('checklist','st_e_onb','st_e_onb_s',BTN('st_onb','checklist','st_start_list'));
 return`<div class="st_grid">${ppl.map(s=>{const ot=openTasks(s.id),kind=ot[0].kind,all=tasksOf(s.id,kind),done=all.filter(x=>x.done).length,od=ot.filter(overdue).length,nx=ot.filter(x=>x.due).sort((a,b)=>a.due-b.due)[0]||ot[0];
  return`<button class="st_card st" data-act="st_open" data-id="${s.id}"><div class="st_ctop">${AV(s)}<span class="grow"><h2 class="t-title-m st_h">${esc(s.n)}</h2><div class="t-body-m muted">${esc(s.pos)} · ${t('st_kind_'+kind)}</div></span></div>
  ${bar(done,all.length)}<div class="st_foot"><span class="t-body-s muted num">${t('st_done_of',{a:done,b:all.length})}</span>${od?TAG('bad',t('st_overdue_n',{n:od})):TAG('neutral',t('st_left_n',{n:ot.length}))}</div>
  <div class="t-body-s muted st_ell">${esc(t('st_next_item',{x:nx.label}))}${nx.due?' · '+esc(fDay(nx.due)):''}</div></button>`}).join('')}</div>`}

/* Time off */
function timeoffTab(){const segs=['requests','calendar',...(canE()?['balances']:[])];if(!segs.includes(st.toseg))st.toseg='requests';
 if(!M.pols.length&&!M.appr.length)return EV('event_busy','st_e_pols',canM()?'st_e_pols_s':'st_e_pols_v',canM()?BTN('st_tab','settings','st_go_settings',{v:'settings'},'tonal'):'');
 return`<div class="st_modebar">${SEG(st.toseg,segs,'st_toseg','st_to_')}</div>`+({requests:reqView,calendar:calView,balances:balView}[st.toseg])()}
function reqRow(r,mode){const s=stf(r.s)||{n:'?'},p=pol(r.p);
 const right=mode==='decide'?`<span class="st_act"><button class="btn tonal st" data-act="st_decide" data-id="${r.id}">${t('st_review')}</button></span>`:mode==='mine'&&r.status==='pending'?`<span class="st_act">${statusTag(r)}<button class="btn text st" data-act="st_cancelmine" data-id="${r.id}">${t('st_withdraw')}</button></span>`:statusTag(r);
 return`<div class="li st_mrow">${DB(r.a)}<span class="grow"><div class="t-body-l">${esc(mode==='mine'?(p?p.n:''):s.n)}</div><div class="t-body-m muted num">${esc([mode==='mine'?'':(p?p.n:''),range(r),r.h?t('st_h_n',{n:fH(r.h)}):''].filter(Boolean).join(' · '))}</div>${r.note?`<div class="t-body-s muted st_ell">${esc(r.note)}</div>`:''}${r.dnote&&mode==='mine'?`<div class="t-body-s muted">${esc(t('st_reply',{x:r.dnote}))}</div>`:''}</span>${right}</div>`}
function reqView(){let h='';const pend=pendingForMe();
 if(M.me){const me=stf(M.me);const ps=me?polsFor(me).filter(p=>p.method!=='none'):[];
  if(ps.length)h+=`<div class="card st_me"><div class="t-label-l">${t('st_your_bal')}</div><div class="st_balrow">${ps.map(p=>`<div><b class="num">${fH(bal(M.me,p.id))}</b><span class="t-body-s">${esc(p.n)}</span></div>`).join('')}</div></div>`}
 if(pend.length)h+=SEC(t('st_to_approve'),'',`<div class="list">${pend.map(r=>reqRow(r,'decide')).join('')}</div>`);
 else if(canE()){const w=M.reqs.filter(r=>r.status==='pending');if(w.length)h+=SEC(t('st_waiting'),'',`<div class="list">${w.map(r=>reqRow(r,'')).join('')}</div>`)}
 if(M.me){const mine=M.mine.filter(r=>r.status==='pending'||(r.b&&r.b>=today()));h+=SEC(t('st_my_reqs'),'',mine.length?`<div class="list">${mine.map(r=>reqRow(r,'mine')).join('')}</div>`:`<div class="empty">${t('st_no_mine')}</div>`)}
 const up=M.appr.filter(r=>r.b>=today()).slice(0,30);
 h+=SEC(t('st_whos_out'),'',up.length?`<div class="list">${up.map(r=>{const s=stf(r.s)||{n:'?'};return`<div class="li">${AV(s)}<span class="grow"><div class="t-body-l">${esc(s.n)}</div><div class="t-body-m muted num">${esc(range(r))}</div></span>${r.a<=today()?TAG('info',t('st_out_now')):''}</div>`}).join('')}</div>`:EV('beach_access','st_nobody_out','',''));
 if(!M.me&&!canE())h=note('info',esc(t('st_not_linked')))+h;
 return h}
function calView(){const base=new Date(today().getFullYear(),today().getMonth()+st.mo,1),y=base.getFullYear(),mo=base.getMonth();
 const first=addD(base,-base.getDay()),cells=[];for(let i=0;i<42;i++){const d=addD(first,i);if(i>=35&&d.getMonth()!==mo)break;cells.push(d)}
 const inMo=M.appr.filter(r=>r.b>=base&&r.a<new Date(y,mo+1,1));
 const head=`<div class="st_calnav">${IB('st_mo','chevron_left',t('st_prev'),{v:-1},'flip')}<h2 class="t-title-m st_h num">${esc(fMonY(base))}</h2>${IB('st_mo','chevron_right',t('st_next'),{v:1},'flip')}${st.mo?`<button class="btn text st" data-act="st_mo" data-v="0">${t('st_today')}</button>`:''}</div>`;
 const grid=`<div class="st_cal" role="grid"><div class="st_calrow st_calhd" role="row">${cells.slice(0,7).map(d=>`<div role="columnheader">${esc(wdS(d))}</div>`).join('')}</div>`+
  Array.from({length:cells.length/7},(_,w)=>`<div class="st_calrow" role="row">${cells.slice(w*7,w*7+7).map(d=>{const who=inMo.filter(r=>r.a<=d&&r.b>=d);const td=+d===+today();
   return`<div role="gridcell" class="st_cd ${d.getMonth()!==mo?'st_oth':''} ${td?'st_td':''}" aria-label="${esc(fDay(d))}${who.length?': '+esc(who.map(r=>nm(r.s)).join(', ')):''}"><span class="num st_dn">${d.getDate()}</span><span class="st_dots">${who.slice(0,3).map(r=>`<span class="st_dot" title="${esc(nm(r.s))}">${esc(initials(nm(r.s)||'?'))}</span>`).join('')}${who.length>3?`<span class="st_more num">+${who.length-3}</span>`:''}</span></div>`}).join('')}</div>`).join('')+'</div>';
 const list=inMo.length?`<div class="list" style="margin-top:16px">${inMo.map(r=>{const s=stf(r.s)||{n:'?'};return`<div class="li">${DB(r.a)}<span class="grow"><div class="t-body-l">${esc(s.n)}</div><div class="t-body-m muted num">${esc(range(r))}</div></span></div>`}).join('')}</div>`:`<div class="empty">${t('st_nobody_month')}</div>`;
 return head+grid+list}
function balView(){const ps=M.pols.filter(p=>p.method!=='none');if(!ps.length)return`<div class="empty">${t('st_no_bal_pols')}</div>`;
 const ppl=active();return`<p class="t-body-m muted">${t(canM()?'st_bal_help_m':'st_bal_help')}</p><div class="st_tablewrap"><table class="st_table"><thead><tr><th scope="col">${t('st_person')}</th>${ps.map(p=>`<th scope="col" class="num">${esc(p.n)}</th>`).join('')}</tr></thead><tbody>${ppl.map(s=>`<tr><th scope="row"><button class="btn text st st_link" data-act="st_open" data-id="${s.id}">${esc(s.n)}</button></th>${ps.map(p=>{const ok=polsFor(s).includes(p);const b=bal(s.id,p.id);return`<td class="num">${ok?(canM()?`<button class="btn text st ${b<0?'st_neg':''}" data-act="st_bal" data-id="${s.id}" data-p="${p.id}" aria-label="${esc(t('st_add_hours')+': '+s.n+', '+p.n)}">${fH(b)}</button>`:`<span class="${b<0?'st_neg':''}">${fH(b)}</span>`):'—'}</td>`}).join('')}</tr>`).join('')}</tbody></table></div>`}

/* Schedule */
function schedTab(){const l=LS(),a=wkStart(),b=addD(a,6);const ed=canE();
 const nav=`<div class="st_calnav">${IB('st_wk','chevron_left',t('st_prev_wk'),{v:-1},'flip')}<h2 class="t-title-m st_h num">${esc(fDay(a))} – ${esc(fDay(b))}</h2>${IB('st_wk','chevron_right',t('st_next_wk'),{v:1},'flip')}${st.wk?`<button class="btn text st" data-act="st_wk" data-v="0">${t('st_this_wk')}</button>`:''}<span class="grow"></span>${ed?`<button class="btn text has-icon st" data-act="st_copywk">${ms('content_copy')}${t('st_copy_wk')}</button>`:''}</div>`;
 if(!M.staff.length)return nav+EV('calendar_view_week','st_e_staff','st_e_sched_s');
 if(l.status==='error'&&!l.data)return nav+MH.errorView(l.error,'st_retry');
 if(!l.data)return nav+MH.loadingView();
 const sh=l.data.stShifts.map(x=>({id:x.id,s:x.staff.id,a:new Date(x.startsAt),b:new Date(x.endsAt),label:x.label||''}));
 const tot={};sh.forEach(x=>tot[x.s]=(tot[x.s]||0)+(x.b-x.a)/36e5);
 const sum=Object.keys(tot).length?`<div class="chips st_wrap" style="margin:4px 0 8px">${Object.entries(tot).sort((x,y)=>y[1]-x[1]).map(([sid,h])=>`<span class="tag neutral num">${esc(nm(sid))} · ${esc(t('st_h_n',{n:fH(h)}))}</span>`).join('')}</div>`:'';
 const body=Array.from({length:7},(_,i)=>{const d=addD(a,i),list=sh.filter(x=>+sod(x.a)===+d),outs=active().filter(s=>outOn(s.id,d));const td=+d===+today();
  return`<section class="st_day ${td?'st_today':''}"><div class="section-h"><h3 class="t-title-s st_h num">${esc(fDay(d))}${td?' · '+t('st_today'):''}</h3>${outs.length?`<span class="t-body-s muted">${esc(t('st_out_x',{x:outs.map(s=>s.n).join(', ')}))}</span>`:''}</div>
  ${list.length?`<div class="list">${list.map(x=>{const s=stf(x.s)||{n:'?'};const clash=outOn(x.s,d);const inner=`${AV(s)}<span class="grow"><div class="t-body-l">${esc(s.n)}</div><div class="t-body-m muted num">${esc(fTime(x.a))} – ${esc(fTime(x.b))}${x.label?' · '+esc(x.label):''}</div></span>${clash?TAG('warn',t('st_on_leave'),'warning'):''}`;
   return ed?`<button class="li st" data-act="st_shiftedit" data-id="${x.id}" data-a="${x.a.toISOString()}" data-b="${x.b.toISOString()}" data-s="${x.s}" data-l="${esc(x.label)}">${inner}</button>`:`<div class="li">${inner}</div>`}).join('')}</div>`:`<div class="t-body-m muted st_noshift">${t('st_no_shifts')}</div>`}</section>`}).join('');
 return nav+sum+body}

/* Training */
function trainTab(){if(!M.ctypes.length)return EV('workspace_premium','st_e_ct',canM()?'st_e_ct_s':'st_e_ct_v',canM()?BTN('st_tab','settings','st_go_settings',{v:'settings'},'tonal'):'');
 const iss=credIssues();const ex=iss.filter(x=>x.k==='expired').length,mi=iss.filter(x=>x.k==='missing').length,so=iss.filter(x=>x.k==='expiring').length;
 const workers=active().length,ca=/^(ca|calif\.?|california)$/i.test(((MH.org||{}).region||'').trim());
 const law=ca?note('gavel',esc(t(workers>=5?'st_shpt_req':'st_shpt_small',{n:workers}))+` <a href="https://calcivilrights.ca.gov/shpt/" target="_blank" rel="noopener noreferrer">${t('st_shpt_src')}</a>`):'';
 const rows=st.trf==='action'?iss:active().flatMap(s=>M.ctypes.map(ct=>({s,ct,...(credStat(ct,s)||{k:'none'})}))).filter(x=>x.k!=='none');
 return MINI([[ex,t('st_t_expired')],[mi,t('st_t_missing')],[so,t('st_t_soon')]])+law+
 `<div class="chips" role="group" style="margin:12px 0">${CHIPS(st.trf,['action','all'],'st_trf','st_trf_')}</div>`+
 (rows.length?`<div class="list">${rows.map(x=>`<div class="li st_mrow">${AV(x.s)}<span class="grow"><div class="t-body-l">${esc(x.s.n)}</div><div class="t-body-m muted">${esc(x.ct.n)}${x.c?' · '+esc(t('st_completed_on',{d:fD(x.c.on)})):''}</div></span><span class="st_act">${credTag(x)}<button class="btn text st" data-act="st_cred" data-id="${x.s.id}" data-t="${x.ct.id}">${t('st_record_short')}</button></span></div>`).join('')}</div>`:EV('verified','st_all_current',''))}

/* Contracts */
function conTab(){if(!M.cons.length)return EV('contract','st_e_cons','st_e_cons_s',BTN('st_con','contract','st_add_contract'));
 const rs=renewSoon();const act=M.cons.filter(c=>c.status!=='ended'&&!rs.includes(c)),end=M.cons.filter(c=>c.status==='ended');
 return(canM()?'':note('lock',esc(t('st_pay_hidden'))))+(rs.length?SEC(t('st_renew_soon'),'',`<div class="list">${rs.map(conRow).join('')}</div>`):'')+(act.length?SEC(t('st_current'),'',`<div class="list">${act.map(conRow).join('')}</div>`):'')+(end.length?SEC(t('st_ended'),'',`<div class="list">${end.map(conRow).join('')}</div>`):'')}

/* Check-ins */
function ckTab(){const ppl=active();if(!ppl.length)return EV('rate_review','st_e_staff','st_e_staff_s');
 const lastOf=sid=>M.cks.filter(c=>c.s===sid).sort((a,b)=>b.on-a.on)[0];
 const due=ppl.map(s=>({s,l:lastOf(s.id)})).sort((a,b)=>((a.l&&a.l.next)||new Date(0))-((b.l&&b.l.next)||new Date(0)));
 return note('lock',esc(t('st_ck_private')))+SEC(t('st_ck_people'),'',`<div class="list">${due.map(({s,l})=>`<button class="li st st_mrow" data-act="st_open" data-id="${s.id}">${AV(s)}<span class="grow"><div class="t-body-l">${esc(s.n)}</div><div class="t-body-m muted">${esc(l?t('st_last_ck',{d:fD(l.on)}):t('st_never_ck'))}</div></span>${l&&l.next?TAG(l.next<today()?'bad':days(today(),l.next)<=14?'warn':'neutral',t('st_next_on',{d:fDay(l.next)})):''}</button>`).join('')}</div>`)+
 (M.cks.length?SEC(t('st_recent_ck'),'',`<div class="list">${M.cks.slice(0,20).map(ckRow).join('')}</div>`):'')}

/* Settings */
function setTab(){const empty=!M.pols.length&&!M.tpls.length&&!M.ctypes.length;
 let h=empty?`<div class="card st_kit"><div class="t-title-m">${t('st_kit_t')}</div><p class="t-body-m">${t('st_kit_s')}</p><button class="btn filled has-icon st" data-act="st_kit">${ms('auto_awesome')}${t('st_kit_btn')}</button></div>`:'';
 h+=SEC(t('st_pols'),BTN('st_pol','add','st_add_pol',{},'text'),M.pols.length?`<div class="list">${M.pols.map(p=>`<button class="li st st_mrow" data-act="st_pol" data-id="${p.id}"><span class="lead sq ter">${ms(p.kind==='sick'?'medical_services':p.kind==='vacation'?'beach_access':'event_busy')}</span><span class="grow"><div class="t-body-l">${esc(p.n)}</div><div class="t-body-m muted">${esc(polSummary(p))}</div></span>${TAG(p.paid?'ok':'neutral',t(p.paid?'st_paid':'st_unpaid'))}</button>`).join('')}</div>`:`<div class="empty">${t('st_no_pols')}</div>`);
 h+=SEC(t('st_tpls'),BTN('st_tpl','add','st_add_tpl',{},'text'),M.tpls.length?`<div class="list">${M.tpls.map(x=>`<button class="li st st_mrow" data-act="st_tpl" data-id="${x.id}"><span class="lead sq lo">${ms(x.kind==='onboard'?'login':'logout')}</span><span class="grow"><div class="t-body-l">${esc(x.n)}</div><div class="t-body-m muted">${esc(t('st_kind_'+x.kind))} · ${esc(x.to?t('st_ty_'+x.to):t('st_everyone'))} · ${esc(t('st_items_n',{n:M.items.filter(i=>i.tpl===x.id).length}))}</div></span>${ms('chevron_right','flip muted')}</button>`).join('')}</div>`:`<div class="empty">${t('st_no_tpls')}</div>`);
 h+=SEC(t('st_cts'),BTN('st_ct','add','st_add_ct',{},'text'),M.ctypes.length?`<div class="list">${M.ctypes.map(c=>`<button class="li st st_mrow" data-act="st_ct" data-id="${c.id}"><span class="lead sq ter">${ms('workspace_premium')}</span><span class="grow"><div class="t-body-l">${esc(c.n)}</div><div class="t-body-m muted">${esc([c.months?t('st_valid_m',{n:c.months}):t('st_no_expiry'),t('st_required_for_'+c.req)].join(' · '))}</div></span></button>`).join('')}</div>`:`<div class="empty">${t('st_no_cts')}</div>`);
 h+=`<div class="st_files">${MH.files.attach({module:KEY,entity:'shared',entityId:'org',title:t('st_shared_files')})}</div>`;
 const shared=M.docs.filter(d=>!d.s);h+=SEC(t('st_shared_docs'),BTN('st_doc','add_link','st_add_doc',{},'text'),shared.length?`<div class="list">${shared.map(docRow).join('')}</div>`:`<div class="empty">${t('st_no_shared')}</div>`);
 return h+`<p class="t-body-s muted st_never">${ms('shield','sm')} ${t('st_never_store')}</p>`}
const polSummary=p=>[p.method==='accrue'?t('st_acc_sum',{a:fH(p.acc),b:fH(p.per)}):p.method==='grant'?t('st_grant_sum',{n:fH(p.grant)}):t('st_m_none'),p.cap!=null?t('st_cap_n',{n:fH(p.cap)}):'',p.wait?t('st_wait_n',{n:p.wait}):'',p.types.length?p.types.map(x=>t('st_ty_'+x)).join(', '):''].filter(Boolean).join(' · ');

/* ---------- dialogs ---------- */
const TYPES=()=>['ft','pt','contractor','stipend'].map(k=>[k,t('st_ty_'+k)]);
const RELS=['spouse','parent','sibling','child','friend','other'];
function staffDlg(id,e={}){st.redraw=()=>staffDlg(id,e);const others=active().filter(s=>s.id!==id);
 openDlg(head(t(id?'st_edit_staff':'st_add_staff'))+`<div class="dlg-body st_db"><div class="form">
 ${tf('name',t('st_name'),{err:e.name,a:'autocomplete="off" data-autofocus'})}${tf('pos',t('st_position'),{err:e.pos,help:t('st_position_h')})}${tf('dept',t('st_dept'),{help:t('st_dept_h')})}
 ${segF('type',TYPES(),t('st_emp_type'))}${sw('hourly',t('st_hourly_sw'),t('st_hourly_h'))}${sw('sup',t('st_sup_sw'),t('st_sup_h'))}
 ${tf('start',t('st_start'),{type:'date',err:e.start})}${sel('mgr',t('st_manager'),staffOpts(t('st_none'),others))}
 ${tf('email',t('st_work_email'),{type:'email',err:e.email,help:t('st_email_h'),a:'autocomplete="off"'})}${tf('ph',t('st_work_phone'),{type:'tel',err:e.ph})}
 <div class="t-title-s st_sub">${t('st_ec')}</div>
 ${tf('ecn',t('st_ec_name'))}${sel('ecr',t('st_rel'),[['',t('st_choose')],...RELS.map(r=>[r,t('st_rel_'+r)])])}<div class="row2">${tf('ecp',t('st_phone'),{type:'tel',err:e.ecp})}${tf('eca',t('st_alt_phone'),{type:'tel',err:e.eca})}</div>
 ${note('shield',esc(t('st_never_store')))}</div></div>${foot(t(id?'st_save':'st_add'),'st_savestaff',{id:id||''})}`)}
function onbDlg(sid,e={}){st.redraw=()=>onbDlg(sid,e);const s=stf(S('who'));const tpls=M.tpls.filter(x=>x.kind===(st.f.kind||'onboard'));
 openDlg(head(t('st_start_list'))+`<div class="dlg-body st_db"><div class="form">
 ${sel('who',t('st_person'),staffOpts(t('st_choose')),{err:e.who})}${segF('kind',[['onboard',t('st_kind_onboard')],['offboard',t('st_kind_offboard')]])}
 ${tpls.length?sel('tpl',t('st_template'),[['',t('st_blank_list')],...tpls.map(x=>[x.id,x.n+(x.to?' · '+t('st_ty_'+x.to):'')])],{help:t('st_tpl_help')}):note('info',esc(t(canM()?'st_no_tpl_m':'st_no_tpl')))}
 ${s?`<div class="t-body-m muted">${esc(t('st_dates_from',{d:fD(st.f.kind==='offboard'?(s.end||today()):s.start)}))}</div>`:''}</div></div>${foot(t('st_create_list'),'st_onbok')}`)}
function itemDlg(sid,kind,e={}){st.redraw=()=>itemDlg(sid,kind,e);
 openDlg(head(t('st_add_item'))+`<div class="dlg-body st_db"><div class="form">${tf('label',t('st_item'),{err:e.label,help:t('st_item_h'),a:'data-autofocus'})}${tf('due',t('st_due_date'),{type:'date'})}</div></div>${foot(t('st_add'),'st_itemok',{id:sid,v:kind})}`)}
function decideDlg(id,e={}){st.redraw=()=>decideDlg(id,e);const r=pendingForMe().find(x=>x.id===id);if(!r)return;const s=stf(r.s)||{n:'?'},p=pol(r.p);
 let facts='';if(p&&canSeeBal(r.s)&&p.method!=='none'){const b=bal(r.s,p.id);facts+=kv('account_balance_wallet',t('st_bal_after'),`<span class="num ${b-r.h<0?'st_neg':''}">${esc(t('st_h_n',{n:fH(b-r.h)}))}</span>`)}
 if(p&&p.useCap!=null){const used=yearTaken(r.s,p.id,r.a.getFullYear());facts+=kv('data_usage',t('st_use_year'),`<span class="num">${esc(t('st_of_h',{a:fH(used+r.h),b:fH(p.useCap)}))}</span>`)}
 const clash=M.appr.filter(x=>x.s!==r.s&&x.a<=r.b&&x.b>=r.a).map(x=>nm(x.s));
 openDlg(head(t('st_review_req'))+`<div class="dlg-body st_db"><div class="st_ph">${AV(s)}<div><div class="t-title-m">${esc(s.n)}</div><div class="t-body-m muted num">${esc((p?p.n+' · ':'')+range(r)+' · '+t('st_h_n',{n:fH(r.h)}))}</div></div></div>
 ${r.note?`<p class="t-body-m">${esc(r.note)}</p>`:''}${facts}${clash.length?note('groups',esc(t('st_also_out',{x:clash.join(', ')}))):''}
 <div class="form" style="margin-top:12px">${ta('dn',t('st_reply_opt'))}</div></div>
 <div class="dlg-foot"><button class="btn text st" data-act="closeDlg">${t('st_cancel')}</button><button class="btn outlined st" data-act="st_decok" data-id="${id}" data-v="declined">${t('st_decline')}</button><button class="btn filled st" data-act="st_decok" data-id="${id}" data-v="approved">${t('st_approve')}</button></div>`)}
function balPreview(sid){const p=pol(S('pol'));if(!p)return'';const cur=bal(sid,p.id),k=st.f.kind;let add=0;
 if(k==='accrue')add=calcAccrual(p,N('wh')||0,cur);else if(k==='grant')add=Math.round(Math.min(N('gh')||0,p.cap!=null?Math.max(0,p.cap-cur):Infinity)*100)/100;else add=N('adj')||0;
 return note('calculate',esc(t('st_bal_preview',{a:fH(cur),b:fH(cur+add),n:fH(add)}))+(p.cap!=null&&k!=='adjust'?' '+esc(t('st_capped',{n:fH(p.cap)})):''))}
function balDlg(sid,pid,e={}){st.redraw=()=>balDlg(sid,pid,e);const s=stf(sid),ps=polsFor(s).filter(p=>p.method!=='none');const p=pol(S('pol'))||ps[0];if(!p)return;st.f.pol=p.id;
 let k=st.f.kind||(p.method==='grant'?'grant':'accrue');if(k==='accrue'&&p.method!=='accrue')k='grant';st.f.kind=k;
 const kinds=[...(p.method==='accrue'?[['accrue',t('st_bk_accrue')]]:[]),['grant',t('st_bk_grant')],['adjust',t('st_bk_adjust')]];
 openDlg(head(t('st_add_hours'))+`<div class="dlg-body st_db"><div class="t-title-m">${esc(s.n)}</div><div class="form" style="margin-top:12px">
 ${sel('pol',t('st_leave_type'),ps.map(x=>[x.id,x.n]))}${segF('kind',kinds)}
 ${k==='accrue'?tf('wh',t('st_worked'),{type:'number',err:e.wh,help:t('st_worked_h',{a:fH(p.acc),b:fH(p.per)}),a:'min="0" step="0.5" inputmode="decimal" data-autofocus'}):k==='grant'?tf('gh',t('st_grant_hours'),{type:'number',err:e.gh,a:'min="0" step="0.5" inputmode="decimal"'}):tf('adj',t('st_adj_hours'),{type:'number',err:e.adj,help:t('st_adj_h'),a:'step="0.5" inputmode="decimal"'})}
 ${tf('on',t('st_date'),{type:'date'})}${ta('note',k==='adjust'?t('st_reason'):t('st_note_opt'),{err:e.note})}
 <div id="st_live" data-sid="${sid}" aria-live="polite">${balPreview(sid)}</div></div></div>${foot(t('st_save'),'st_balok',{id:sid})}`)}
function clashHtml(){const d=pISO(S('d'));return d&&S('who')&&outOn(S('who'),d)?note('warning',esc(t('st_clash'))):''}
function shiftDlg(id,e={}){st.redraw=()=>shiftDlg(id,e);const ppl=active().slice().sort((a,b)=>(b.hourly-a.hourly)||a.n.localeCompare(b.n));
 openDlg(head(t(id?'st_edit_shift':'st_add_shift'))+`<div class="dlg-body st_db"><div class="form">
 ${sel('who',t('st_person'),staffOpts(t('st_choose'),ppl),{err:e.who})}${tf('d',t('st_date'),{type:'date',err:e.d})}
 <div class="row2">${tf('s',t('st_from'),{type:'time',err:e.s})}${tf('e',t('st_to'),{type:'time',err:e.e})}</div>${tf('label',t('st_shift_label'),{help:t('st_shift_label_h')})}
 <div id="st_live" aria-live="polite">${clashHtml()}</div></div></div>${foot(t('st_save'),'st_shiftok',{id:id||''},id?`<button class="btn text st st_left" data-act="st_shiftdel" data-id="${id}">${t('st_delete')}</button>`:'')}`)}
function credDlg(e={}){st.redraw=()=>credDlg(e);const ct=ctype(S('ct'));
 openDlg(head(t('st_record'))+`<div class="dlg-body st_db"><div class="form">
 ${chipSet('whos',staffOpts('').map(([k,l])=>[k,l]),t('st_people'),e.whos)}<div class="t-body-s muted">${esc(t('st_cred_bulk_h'))}</div>${sel('ct',t('st_cred_type'),[['',t('st_choose')],...M.ctypes.map(c=>[c.id,c.n])],{err:e.ct})}
 ${ct&&ct.note?note('info',esc(ct.note)):''}<div class="row2">${tf('on',t('st_completed'),{type:'date',err:e.on})}${tf('exp',t('st_expires_on'),{type:'date',err:e.exp,help:ct&&ct.months?t('st_exp_auto',{n:ct.months}):t('st_exp_opt')})}</div>
 ${tf('hrs',t('st_train_hours'),{type:'number',a:'min="0" step="0.5" inputmode="decimal"'})}${ta('note',t('st_note_opt'),{help:t('st_cred_note_h')})}</div></div>${foot(t('st_save'),'st_credok')}`)}
function docDlg(sid,e={}){st.redraw=()=>docDlg(sid,e);
 openDlg(head(t('st_add_doc'))+`<div class="dlg-body st_db"><div class="form">${sid?`<div class="t-title-m">${esc(nm(sid))}</div>`:''}
 ${tf('label',t('st_doc_label'),{err:e.label,a:'data-autofocus'})}${sel('kind',t('st_doc_kind'),['contract','jd','policy','other'].map(k=>[k,t('st_dk_'+k)]))}
 ${tf('url',t('st_link_opt'),{type:'url',err:e.url,help:t('st_link_h')})}${tf('note',t('st_where_kept'),{help:t('st_where_h')})}${note('cloud_off',esc(t('st_no_upload')))}</div></div>${foot(t('st_add'),'st_docok',{id:sid||''})}`)}
function conDlg(id,e={}){st.redraw=()=>conDlg(id,e);const mg=canM();
 openDlg(head(t(id?'st_edit_contract':'st_add_contract'))+`<div class="dlg-body st_db"><div class="form">
 ${id?`<div class="t-title-m">${esc(nm(S('who')))}</div>`:sel('who',t('st_person'),staffOpts(t('st_choose')),{err:e.who})}
 ${tf('title',t('st_con_title'),{err:e.title,help:t('st_con_title_h')})}<div class="row2">${tf('a',t('st_con_start'),{type:'date',err:e.a})}${tf('b',t('st_con_end'),{type:'date',err:e.b,help:t('st_con_end_h')})}</div>
 ${tf('renew',t('st_renew_date'),{type:'date',err:e.renew,help:t('st_renew_h')})}${segF('status',['draft','active','ended'].map(k=>[k,t('st_cs_'+k)]),t('st_status'))}${ta('terms',t('st_terms'),{help:t('st_terms_h')})}
 ${id?MH.files.attach({module:KEY,entity:'contract',entityId:id,title:t('st_con_files'),sensitive:true}):''}
 ${mg?`<div class="t-title-s st_sub">${t('st_comp')}</div><div class="row2">${tf('amt',t('st_amount'),{type:'number',err:e.amt,a:'min="0" step="0.01" inputmode="decimal"'})}${sel('per',t('st_per'),[['',t('st_choose')],...['year','month','hour','session','term'].map(k=>[k,t('st_pp_'+k)])])}</div>${tf('pnote',t('st_comp_note'),{help:t('st_comp_note_h')})}${note('lock',esc(t('st_comp_private')))}`:note('lock',esc(t('st_pay_hidden')))}
 </div></div>${foot(t('st_save'),'st_conok',{id:id||''})}`)}
function ckDlg(id,e={}){st.redraw=()=>ckDlg(id,e);
 openDlg(head(t(id?'st_edit_checkin':'st_add_checkin'))+`<div class="dlg-body st_db"><div class="form">
 ${id?`<div class="t-title-m">${esc(nm(S('who')))}</div>`:sel('who',t('st_person'),staffOpts(t('st_choose')),{err:e.who})}
 ${segF('kind',['checkin','probation','annual'].map(k=>[k,t('st_ck_'+k)]))}${tf('on',t('st_date'),{type:'date',err:e.on})}
 ${ta('goals',t('st_goals'),{help:t('st_goals_h')})}${ta('notes',t('st_notes'),{help:t('st_notes_h')})}${tf('next',t('st_next_ck'),{type:'date',err:e.next})}${note('lock',esc(t('st_ck_private')))}</div></div>
 ${foot(t('st_save'),'st_ckok',{id:id||''},id?`<button class="btn text st st_left" data-act="st_ckdel" data-id="${id}">${t('st_delete')}</button>`:'')}`)}
function polDlg(id,e={}){st.redraw=()=>polDlg(id,e);const m=st.f.method;
 openDlg(head(t(id?'st_edit_pol':'st_add_pol'))+`<div class="dlg-body st_db"><div class="form">
 ${tf('name',t('st_pol_name'),{err:e.name,help:t('st_pol_name_h'),a:'data-autofocus'})}${sel('kind',t('st_pol_kind'),['sick','vacation','personal','unpaid','other'].map(k=>[k,t('st_pk_'+k)]))}
 ${segF('method',[['accrue',t('st_m_accrue')],['grant',t('st_m_grant')],['none',t('st_m_none')]],t('st_how_earned'))}
 ${m==='accrue'?`<div class="row2">${tf('acc',t('st_acc_hours'),{type:'number',err:e.acc,a:'min="0" step="0.01"'})}${tf('per',t('st_per_hours'),{type:'number',err:e.per,a:'min="1" step="1"'})}</div>`:m==='grant'?tf('grant',t('st_grant_year'),{type:'number',err:e.grant,a:'min="0" step="0.5"'}):''}
 ${m!=='none'?`<div class="row2">${tf('cap',t('st_cap'),{type:'number',help:t('st_cap_h'),a:'min="0" step="0.5"'})}${tf('usecap',t('st_usecap'),{type:'number',help:t('st_usecap_h'),a:'min="0" step="0.5"'})}</div>`:''}
 ${tf('wait',t('st_wait'),{type:'number',err:e.wait,help:t('st_wait_h'),a:'min="0" max="365" step="1"'})}${sw('paid',t('st_paid_sw'))}
 ${chipSet('types',TYPES(),t('st_pol_types'),e.types)}${st.f.kind==='sick'?note('gavel',esc(t('st_ca_psl'))+` <a href="https://www.dir.ca.gov/dlse/Paid_Sick_Leave.htm" target="_blank" rel="noopener noreferrer">${t('st_dir_src')}</a>`):''}</div></div>${foot(t('st_save'),'st_polok',{id:id||''})}`)}
function tplDlg(id,e={}){st.redraw=()=>tplDlg(id,e);const x=M.tpls.find(t2=>t2.id===id);const items=id?M.items.filter(i=>i.tpl===id).sort((a,b)=>a.sort-b.sort):[];
 openDlg(head(t(id?'st_edit_tpl':'st_add_tpl'))+`<div class="dlg-body st_db"><div class="form">
 ${tf('name',t('st_tpl_name'),{err:e.name,help:t('st_tpl_name_h'),a:id?'':'data-autofocus'})}${id?`<div class="t-body-m muted">${esc(t('st_kind_'+x.kind))}</div>`:segF('kind',[['onboard',t('st_kind_onboard')],['offboard',t('st_kind_offboard')]])}
 ${sel('to',t('st_applies'),[['',t('st_everyone')],...TYPES()])}</div>
 ${id?`<div class="t-title-s st_sub">${t('st_items')}</div>${items.length?`<div class="list">${items.map(i=>`<div class="li st_mrow"><span class="grow"><div class="t-body-l">${esc(i.label)}</div><div class="t-body-m muted">${esc([t('st_due_rel',{n:i.due}),i.help].filter(Boolean).join(' · '))}</div></span>${IB('st_tidel','delete',t('st_delete'),{id:i.id,t:id})}</div>`).join('')}</div>`:`<div class="empty">${t('st_no_items')}</div>`}
 <div class="form" style="margin-top:12px">${tf('ilabel',t('st_new_item'),{err:e.ilabel,help:t('st_item_h')})}<div class="row2">${tf('idue',t('st_due_days'),{type:'number',err:e.idue,help:t('st_due_days_h'),a:'step="1"'})}${tf('ihelp',t('st_item_help'))}</div>
 <div class="btn-row"><button class="btn tonal has-icon st" data-act="st_tiadd" data-id="${id}">${ms('add')}${t('st_add_item')}</button></div></div>`:''}
 </div>${foot(t('st_save'),'st_tplok',{id:id||''},id?`<button class="btn text st st_left" data-act="st_tpldel" data-id="${id}">${t('st_delete')}</button>`:'')}`)}
function ctDlg(id,e={}){st.redraw=()=>ctDlg(id,e);
 openDlg(head(t(id?'st_edit_ct':'st_add_ct'))+`<div class="dlg-body st_db"><div class="form">
 ${tf('name',t('st_ct_name'),{err:e.name,help:t('st_ct_name_h'),a:'data-autofocus'})}<div class="row2">${tf('months',t('st_valid_months'),{type:'number',err:e.months,help:t('st_valid_months_h'),a:'min="1" max="120" step="1"'})}${tf('warn',t('st_warn_days'),{type:'number',err:e.warn,help:t('st_warn_days_h'),a:'min="0" max="365" step="1"'})}</div>
 ${sel('req',t('st_required'),['none','all','employees','supervisors'].map(k=>[k,t('st_required_for_'+k)]))}${tf('note',t('st_ct_note'),{help:t('st_ct_note_h')})}</div></div>${foot(t('st_save'),'st_ctok',{id:id||''})}`)}

/* ---------- starter kit (California defaults, in the current language) ---------- */
const KIT=()=>({
 pol:{name:t('k_psl'),kind:'sick',method:'accrue',paid:true,accrueHours:1,perHours:30,grantHours:null,capHours:80,useCapHours:40,waitDays:90,forTypes:['ft','pt']},
 tpls:[{name:t('k_t_emp'),kind:'onboard',appliesTo:'',items:[['k_offer',-7,''],['k_i9a',0,'k_i9a_h'],['k_i9b',3,'k_i9b_h'],['k_w4',0,'k_w4_h'],['k_de4',0,'k_de4_h'],['k_wtpa',0,'k_wtpa_h'],['k_notices',0,'k_notices_h'],['k_de34',20,'k_de34_h'],['k_bg',0,'k_bg_h'],['k_keys',0,''],['k_accounts',1,''],['k_ec',1,''],['k_shpt',180,'k_shpt_h']]},
  {name:t('k_t_con'),kind:'onboard',appliesTo:'contractor',items:[['k_agree',-7,''],['k_w9',0,'k_w9_h'],['k_de542',20,'k_de542_h'],['k_coi',0,''],['k_bg',0,'k_bg_h'],['k_keys',0,''],['k_accounts',1,'']]},
  {name:t('k_t_off'),kind:'offboard',appliesTo:'',items:[['k_final',0,'k_final_h'],['k_vac',0,'k_vac_h'],['k_de2320',0,'k_de2320_h'],['k_return',0,''],['k_disable',0,''],['k_exit',0,'']]}],
 cts:[{name:t('k_ct_shpt'),validMonths:24,warnDays:60,requiredFor:'employees',note:t('k_ct_shpt_n')},{name:t('k_ct_cpr'),validMonths:24,warnDays:45,requiredFor:'none',note:null},{name:t('k_ct_food'),validMonths:36,warnDays:45,requiredFor:'none',note:t('k_ct_food_n')},{name:t('k_ct_bg'),validMonths:24,warnDays:45,requiredFor:'none',note:t('k_ct_bg_n')}]});

/* ---------- guided flows (MH.wizard) ----------
   Hire someone: modeled on Gusto "Add a team member" and BambooHR "New hire" (person → role and type → manager → onboarding
   checklist → agreement → review). Request time off: BambooHR and Gusto time-off requests (type with balance → dates and
   hours → review with the balance after and who approves). Offboarding: BambooHR offboarding and Gusto "Dismiss" (last day and
   reason with final-pay timing → checklist → handover → review). */
let WZC=null;                                                   // the wizard on screen, for module actions that redraw it
const mkWz=cfg=>MH.wizard({...cfg,steps:cfg.steps.map(x=>({...x,render:(v,e,w)=>{WZC=w;return x.render(v,e,w)}}))});
const WF_=(id,label,value,o={})=>MH.field({id:'st_w_'+id,label,value,...o});
const wv=id=>MH.val('st_w_'+id);
const wsw=(g,v,lbl,sub)=>`<div class="switch-row"><div><div class="t-body-l">${esc(lbl)}</div>${sub?`<div class="t-body-m muted">${esc(sub)}</div>`:''}</div><button type="button" class="switch ${v[g]?'on':''}" data-act="st_wsw" data-g="${g}" role="switch" aria-checked="${!!v[g]}" aria-label="${esc(lbl)}"></button></div>`;
const wzRedraw=()=>{if(WZC&&MH.dlgIsOpen()&&MH.$('#dlg .wz-body')){WZC.read();WZC.draw()}};
const tplDefault=(kind,type)=>(M.tpls.find(x=>x.kind===kind&&x.to===type)||M.tpls.find(x=>x.kind===kind&&!x.to)||{}).id||'';
const tplOpts=kind=>[['',t('st_w_no_list')],...M.tpls.filter(x=>x.kind===kind).map(x=>[x.id,x.n+(x.to?' · '+t('st_ty_'+x.to):'')])];
const tplName=id=>(M.tpls.find(x=>x.id===id)||{n:''}).n;
function tplPreview(id,base){const items=M.items.filter(i=>i.tpl===id).sort((a,b)=>a.sort-b.sort);if(!items.length)return'';
 return`<div class="st_wprev">${items.slice(0,6).map(i=>`<div class="st_wrow">${ms('check_box_outline_blank','muted')}<span class="grow t-body-m">${esc(i.label)}</span>${base?`<span class="t-body-s muted num">${esc(fDay(addD(base,i.due)))}</span>`:''}</div>`).join('')}${items.length>6?`<div class="t-body-s muted">${esc(t('st_w_more',{n:items.length-6}))}</div>`:''}</div>`}
const tplSum=id=>id?esc(t('st_w_tpl_sum',{x:tplName(id),n:M.items.filter(i=>i.tpl===id).length})):esc(t('st_w_no_list'));

/* Hire someone */
function hireWz(){const mg=canM();return mkWz({id:'staff.hire',title:t('st_add_staff'),finishLabel:t('st_add_staff'),
 initial:{name:'',email:'',ph:'',pos:'',dept:MEMO.dept||'',type:MEMO.type||'ft',hourly:false,sup:false,start:iso(today()),mgr:'',tpl:'',tplFor:null,con:false,conFor:null,ctitle:'',ca:'',cb:'',crenew:'',amt:'',per:''},
 steps:[
  {id:'person',title:t('st_w_person'),sub:t('st_w_person_s'),
   render:(v,e)=>WF_('name',t('st_name'),v.name,{err:e.name,autofocus:true,attrs:'autocomplete="off" maxlength="120"'})+WF_('email',t('st_work_email'),v.email,{kind:'email',err:e.email,help:t('st_email_h'),optional:true,attrs:'autocomplete="off" maxlength="160"'})+WF_('ph',t('st_work_phone'),v.ph,{kind:'tel',err:e.ph,optional:true,attrs:'autocomplete="off" maxlength="30"'})+note('shield',esc(t('st_never_store'))),
   read:()=>({name:wv('name'),email:(wv('email')||'').toLowerCase(),ph:wv('ph')}),
   validate:v=>{const e={};if((v.name||'').length<2)e.name=t('st_e_name');if(v.email&&!emailOk(v.email))e.email=t('st_e_email');else if(v.email&&M.staff.some(s=>s.email.toLowerCase()===v.email))e.email=t('st_e_dup_email');if(!phoneOk(v.ph))e.ph=t('st_e_phone');return e},
   summary:v=>[[t('st_name'),esc(v.name)],[t('st_work_email'),esc(v.email)],[t('st_work_phone'),esc(v.ph)]]},
  {id:'role',title:t('st_w_role'),sub:t('st_w_role_s'),
   render:(v,e)=>WF_('pos',t('st_position'),v.pos,{err:e.pos,help:t('st_position_h'),autofocus:true,attrs:'maxlength="80"'})+WF_('dept',t('st_dept'),v.dept,{help:t('st_dept_h'),attrs:'maxlength="80"'})+WF_('type',t('st_emp_type'),v.type,{kind:'select',options:TYPES(),help:t('st_w_type_h')})+WF_('start',t('st_start'),v.start,{kind:'date',err:e.start})+wsw('hourly',v,t('st_hourly_sw'),t('st_hourly_h'))+wsw('sup',v,t('st_sup_sw'),t('st_sup_h')),
   read:()=>({pos:wv('pos'),dept:wv('dept'),type:wv('type'),start:wv('start')}),
   validate:v=>{const e={};if((v.pos||'').length<2)e.pos=t('st_e_pos');if(!pISO(v.start))e.start=t('st_e_date');return e},
   summary:v=>[[t('st_position'),esc(v.pos)],[t('st_dept'),esc(v.dept)],[t('st_emp_type'),esc(t('st_ty_'+v.type))],[t('st_start'),esc(fD(pISO(v.start)))],(v.hourly||v.sup)&&[t('st_w_flags'),esc([v.hourly?t('st_hourly'):'',v.sup?t('st_supervisor'):''].filter(Boolean).join(' · '))]]},
  {id:'mgr',title:t('st_w_mgr'),sub:t('st_w_mgr_s'),skip:()=>!active().length,
   render:v=>WF_('mgr',t('st_manager'),v.mgr,{kind:'select',options:staffOpts(t('st_none')),help:t('st_w_mgr_h'),autofocus:true}),
   read:()=>{const x=wv('mgr');return x===undefined?null:{mgr:x}},
   summary:v=>[[t('st_manager'),esc(v.mgr?nm(v.mgr):t('st_none'))]]},
  {id:'list',title:t('st_w_list'),sub:t('st_w_list_s'),
   render:v=>{if(v.tplFor!==v.type){v.tpl=tplDefault('onboard',v.type);v.tplFor=v.type}
    return(M.tpls.some(x=>x.kind==='onboard')?WF_('tpl',t('st_template'),v.tpl,{kind:'select',options:tplOpts('onboard'),help:t('st_w_list_h'),autofocus:true,attrs:'data-redraw="1"'}):note('info',esc(t(canM()?'st_w_no_tpl_m':'st_no_tpl'))))+(v.tpl?tplPreview(v.tpl,pISO(v.start)):'')},
   read:()=>{const x=wv('tpl');return x===undefined?null:{tpl:x}},
   summary:v=>[[t('st_template'),tplSum(v.tpl)]]},
  {id:'contract',title:t('st_w_contract'),sub:t('st_w_contract_s'),
   render:(v,e)=>{const sd=pISO(v.start)||today();if(v.conFor!==v.start){if(v.conFor==null){v.con=v.type==='contractor';v.ctitle=t('st_w_con_title',{p:v.pos})}v.ca=iso(sd);v.cb=iso(addM(sd,12));v.crenew=iso(addM(sd,10));v.conFor=v.start}
    return wsw('con',v,t('st_w_con_sw'),t('st_w_con_sw_h'))+(v.con?WF_('ctitle',t('st_con_title'),v.ctitle,{err:e.ctitle,help:t('st_con_title_h'),attrs:'maxlength="120"'})+`<div class="row2">${WF_('ca',t('st_con_start'),v.ca,{kind:'date',err:e.ca})}${WF_('cb',t('st_con_end'),v.cb,{kind:'date',err:e.cb,help:t('st_con_end_h')})}</div>`+WF_('crenew',t('st_renew_date'),v.crenew,{kind:'date',err:e.crenew,help:t('st_renew_h')})+
     (mg?`<div class="row2">${WF_('amt',t('st_amount'),v.amt,{kind:'number',err:e.amt,optional:true,attrs:'min="0" step="0.01" inputmode="decimal"'})}${WF_('per',t('st_per'),v.per,{kind:'select',options:[['',t('st_choose')],...['year','month','hour','session','term'].map(k=>[k,t('st_pp_'+k)])]})}</div>${note('lock',esc(t('st_comp_private')))}`:note('lock',esc(t('st_pay_hidden')))):'')},
   read:()=>MH.$('#st_w_ctitle')?{ctitle:wv('ctitle'),ca:wv('ca'),cb:wv('cb'),crenew:wv('crenew'),amt:wv('amt')||'',per:wv('per')||''}:null,
   validate:v=>{if(!v.con)return null;const e={},a=pISO(v.ca),b=pISO(v.cb),r=pISO(v.crenew),amt=v.amt===''||v.amt==null?null:Number(v.amt);
    if((v.ctitle||'').length<2)e.ctitle=t('st_e_title');if(!a)e.ca=t('st_e_date');if(b&&a&&b<=a)e.cb=t('st_e_end_date');if(r&&a&&r<a)e.crenew=t('st_e_renew');if(mg&&amt!=null&&!(amt>=0&&amt<1e8))e.amt=t('st_e_amt');return e},
   summary:v=>v.con?[[t('st_con_title'),esc(v.ctitle)],[t('st_w_dates'),esc(fD(pISO(v.ca))+' – '+(v.cb?fD(pISO(v.cb)):t('st_open_ended')))],[t('st_renew_date'),esc(v.crenew?fD(pISO(v.crenew)):'')],mg&&v.amt!==''&&[t('st_comp'),esc(money(Math.round(Number(v.amt)*100))+(v.per?' '+t('st_per_'+v.per):''))]]:[[t('st_w_contract'),esc(t('st_w_con_none'))]]}],
 onFinish:async v=>{
  try{if(!v._sid)v._sid=(await MH.db.m('StCreateStaff',{name:v.name,position:v.pos,department:v.dept||null,empType:v.type,hourly:!!v.hourly,supervisor:!!v.sup,startDate:v.start,workEmail:v.email||null,workPhone:v.ph||null,ecName:null,ecRelation:null,ecPhone:null,ecAlt:null})).stStaff_insert.id;
   if(v.mgr&&!v._mgr){await MH.db.m('StSetManager',{id:v._sid,managerId:v.mgr});v._mgr=1}
   if(v.tpl&&!v._tpl){await applyTpl({id:v._sid},v.tpl,pISO(v.start));v._tpl=1}
   if(v.con&&!v._con){const cid=(await MH.db.m('StCreateContract',{staffId:v._sid,title:v.ctitle,startOn:v.ca,endOn:v.cb||null,renewOn:v.crenew||null,status:'active',terms:null})).stContract_insert.id;v._con=1;
    if(mg&&v.amt!=='')await MH.db.m('StSetPay',{contractId:cid,amountCents:Math.round(Number(v.amt)*100),period:v.per||null,note:null})}}
  catch(e){snack((e&&e.message)||t('st_err'),'error');await MH.refresh('staff.');return null}
  MEMO.type=v.type;MEMO.dept=v.dept;await MH.refresh('staff.');sync();const sid=v._sid;
  snack(t('st_w_hired',{n:v.name}),'person_add');setTimeout(()=>openStaff(sid),0);return true}})}

/* Request time off */
function reqInit(sid){const s=stf(sid),ps=s?polsFor(s):[],d=addD(today(),1);return{who:sid||'',pol:(ps.find(p=>p.id===MEMO.pol)||ps.find(p=>p.kind==='vacation')||ps[0]||{}).id||'',a:iso(d),b:iso(d),hrs:'8',note:''}}
function reqInfo(v,review){const s=stf(v.who),p=pol(v.pol);if(!s||!p)return'';const b=bal(s.id,p.id),hrs=Number(v.hrs)||0,parts=[];let warn=false;
 if(p.method!=='none'&&canSeeBal(s.id)){parts.push(review?t('st_w_bal_after',{a:fH(b),b:fH(b-hrs)}):t('st_avail',{n:fH(b)}));if(hrs>b){parts.push(t('st_over_bal'));warn=true}}
 if(p.useCap!=null){const used=yearTaken(s.id,p.id,(pISO(v.a)||today()).getFullYear());if(used+hrs>p.useCap){parts.push(t('st_over_usecap',{n:fH(p.useCap)}));warn=true}}
 const a=pISO(v.a),z=pISO(v.b);if(a&&z&&z>=a){const who=[...new Set(M.appr.filter(x=>x.s!==s.id&&x.a<=z&&x.b>=a).map(x=>nm(x.s)))];if(who.length)parts.push(t('st_also_out',{x:who.join(', ')}))}
 return parts.length?note(warn?'warning':'info',esc(parts.join(' · '))):''}
function wlive(){const el=MH.$('#st_wlive');if(!el||!WZC)return;const h=reqInfo({...WZC.v,a:wv('a'),b:wv('b'),hrs:wv('hrs')});if(el.innerHTML!==h)el.innerHTML=h}
function reqWz(sid){const self=!canE();return mkWz({id:'staff.timeoff.'+(sid||'any'),title:t('st_request'),finishLabel:t('st_send_req'),initial:reqInit(sid),
 steps:[
  {id:'what',title:t('st_w_what'),
   render:(v,e)=>{const s=stf(v.who),ps=s?polsFor(s):M.pols;if(s&&ps.length&&!ps.some(p=>p.id===v.pol))v.pol=(ps.find(p=>p.kind==='vacation')||ps[0]).id;
    return(self?`<div class="t-title-m">${esc(s?s.n:'')}</div>`:WF_('who',t('st_person'),v.who,{kind:'select',options:staffOpts(t('st_choose')),err:e.who,autofocus:!v.who,attrs:'data-redraw="1"'}))+
     (s&&!ps.length?note('info',esc(t(M.pols.length?'st_no_pol_type':'st_no_pols'))):WF_('pol',t('st_leave_type'),v.pol,{kind:'select',err:e.pol,autofocus:!!v.who,options:[['',t('st_choose')],...ps.map(p=>[p.id,p.n+(s&&p.method!=='none'&&canSeeBal(s.id)?' · '+t('st_avail',{n:fH(bal(s.id,p.id))}):'')])],help:t('st_w_pol_h')}))},
   read:()=>{const r={},p=wv('pol'),w=wv('who');if(p!==undefined)r.pol=p;if(!self&&w!==undefined)r.who=w;return r},
   validate:v=>{const e={};if(!stf(v.who))e.who=t('st_e_who');if(!pol(v.pol))e.pol=t('st_e_pol');return e},
   summary:v=>[...(self?[]:[[t('st_person'),esc(nm(v.who))]]),[t('st_leave_type'),esc((pol(v.pol)||{n:''}).n)]]},
  {id:'when',title:t('st_w_when'),sub:t('st_w_when_s'),
   render:(v,e)=>`<div class="row2">${WF_('a',t('st_first_day'),v.a,{kind:'date',err:e.a,autofocus:true})}${WF_('b',t('st_last_day_off'),v.b,{kind:'date',err:e.b})}</div>${WF_('hrs',t('st_hours_total'),v.hrs,{kind:'number',err:e.hrs,help:t('st_w_hours_h'),attrs:'min="0.5" max="2000" step="0.5" inputmode="decimal"'})}${WF_('note',t('st_note_opt'),v.note,{kind:'textarea',help:t('st_note_h'),attrs:'maxlength="500"'})}<div id="st_wlive" aria-live="polite">${reqInfo(v)}</div>`,
   read:()=>({a:wv('a'),b:wv('b'),hrs:wv('hrs'),note:wv('note')}),
   validate:v=>{const e={},s=stf(v.who),p=pol(v.pol),a=pISO(v.a),b=pISO(v.b),h=Number(v.hrs);
    if(!a)e.a=t('st_e_date');if(!b)e.b=t('st_e_date');else if(a&&b<a)e.b=t('st_e_end_date');if(!(v.hrs!==''&&h>0&&h<=2000))e.hrs=t('st_e_hours');
    if(s&&p&&a&&p.wait&&s.start){const from=addD(s.start,p.wait);if(a<from)e.a=t('st_e_wait',{d:fD(from),n:p.wait})}return e},
   summary:v=>[[t('st_w_dates'),esc(range({a:pISO(v.a),b:pISO(v.b)}))],[t('st_hours_total'),esc(t('st_h_n',{n:fH(v.hrs)}))],[t('st_note_opt'),esc(v.note)]]}],
 review:{render:v=>{const s=stf(v.who);if(!s)return'';const mgr=s.mgr&&stf(s.mgr);return reqInfo(v,true)+note('send',esc(mgr?t('st_w_goes_mgr',{n:mgr.n}):t('st_w_goes_staff')))}},
 onFinish:async v=>{const s=stf(v.who),p=pol(v.pol);if(!s||!p)return null;MEMO.pol=p.id;const vars={policyId:p.id,startDate:v.a,endDate:v.b,hours:Number(v.hrs),note:v.note||null};const via=s.mgr&&stf(s.mgr)?'ViaManager':'';
  return MH.mutate((self?'StRequestMyLeave':'StRequestLeave')+via,self?vars:{staffId:s.id,...vars},{success:t('st_req_sent'),refresh:['staff.'],icon:'event_busy'})}})}

/* Offboarding */
const REASONS=['resigned','ended','contract','retired','other'];
const isCA=()=>/^(ca|calif\.?|california)$/i.test(((MH.org||{}).region||'').trim());
const quits=r=>r==='resigned'||r==='retired';
const endReason=v=>quits(v.reason)&&v.notice==='no'?(v.reason==='resigned'?'resigned_short':'retired'):v.reason;
function finalPay(v,s){if(!isEmp(s))return t('st_w_fp_con');if(!isCA())return t('st_w_fp_state');
 return t(quits(v.reason)?(v.notice==='no'?'st_w_fp_short':'st_w_fp_notice'):v.reason==='other'?'st_final_pay':'st_w_fp_ended')}
function offWz(s){const cons=()=>M.cons.filter(c=>c.s===s.id&&c.status!=='ended'),reports=()=>M.staff.filter(x=>x.mgr===s.id&&x.status!=='former'&&x.id!==s.id);
 const pendAfter=v=>{const end=pISO(v.end);return end?M.reqs.filter(r=>r.s===s.id&&r.status==='pending'&&r.b>end):[]};
 return mkWz({id:'staff.off.'+s.id,title:t('st_w_off_title',{n:s.n}),finishLabel:t('st_offboard'),
 initial:{end:iso(s.end||addD(today(),14)),reason:'resigned',notice:'yes',tpl:tplDefault('offboard',s.type),endCons:true},
 steps:[
  {id:'when',title:t('st_w_off_when'),sub:t('st_w_off_when_s'),
   render:(v,e)=>WF_('end',t('st_last_day'),v.end,{kind:'date',err:e.end,autofocus:true})+WF_('reason',t('st_w_reason'),v.reason,{kind:'select',options:REASONS.map(k=>[k,t('st_er_'+k)]),attrs:'data-redraw="1"'})+
    (quits(v.reason)?WF_('notice',t('st_w_notice'),v.notice,{kind:'select',options:[['yes',t('st_w_notice_yes')],['no',t('st_w_notice_no')]],attrs:'data-redraw="1"'}):'')+
    note('gavel',esc(finalPay(v,s))+(isCA()&&isEmp(s)?` <a href="https://www.dir.ca.gov/dlse/faq_paydays.htm" target="_blank" rel="noopener noreferrer">${t('st_w_fp_src')}</a>`:'')),
   read:()=>{const r={end:wv('end'),reason:wv('reason')},n=wv('notice');if(n!==undefined)r.notice=n;return r},
   validate:v=>pISO(v.end)?null:{end:t('st_e_date')},
   summary:v=>[[t('st_last_day'),esc(fD(pISO(v.end)))],[t('st_w_reason'),esc(t('st_er_'+endReason(v)))],[t('st_w_fp'),esc(finalPay(v,s))]]},
  {id:'list',title:t('st_w_off_list'),sub:t('st_w_off_list_s'),
   render:v=>(M.tpls.some(x=>x.kind==='offboard')?WF_('tpl',t('st_template'),v.tpl,{kind:'select',options:tplOpts('offboard'),autofocus:true,attrs:'data-redraw="1"'}):note('info',esc(t(canM()?'st_w_no_tpl_m':'st_no_tpl'))))+(v.tpl?tplPreview(v.tpl,pISO(v.end)):''),
   read:()=>{const x=wv('tpl');return x===undefined?null:{tpl:x}},
   summary:v=>[[t('st_template'),tplSum(v.tpl)]]},
  {id:'handover',title:t('st_w_handover'),sub:t('st_w_handover_s'),skip:v=>!cons().length&&!reports().length&&!pendAfter(v).length,
   render:v=>{const cs=cons(),rs=reports(),pa=pendAfter(v);
    return(cs.length?`<div class="st_wprev">${cs.map(c=>`<div class="st_wrow">${ms('contract','muted')}<span class="grow t-body-m">${esc(c.title)}</span><span class="t-body-s muted num">${esc(c.b?fD(c.b):t('st_open_ended'))}</span></div>`).join('')}</div>`+wsw('endCons',v,t('st_w_end_cons'),t('st_w_end_cons_h',{d:fD(pISO(v.end))})):'')+
     (rs.length?note('groups',esc(t('st_w_reports',{x:rs.map(x=>x.n).join(', ')}))):'')+(pa.length?note('event_busy',esc(t('st_w_pending',{n:pa.length}))):'')},
   summary:v=>{const n=cons().length;return[n&&[t('st_tab_contracts'),esc(v.endCons?t('st_w_cons_end',{n}):t('st_w_cons_keep'))],reports().length&&[t('st_reports'),esc(reports().map(x=>x.n).join(', '))]]}}],
 onFinish:async v=>{const end=pISO(v.end),status=end<today()?'former':'leaving';
  try{if(!v._st){await MH.db.m('StOffboard',{id:s.id,status,endDate:v.end,endReason:endReason(v)});v._st=1}
   if(v.tpl&&!v._tpl){await applyTpl(s,v.tpl,end);v._tpl=1}
   if(v.endCons&&!v._cons){for(const c of cons())await MH.db.m('StUpdateContract',{id:c.id,title:c.title,startOn:iso(c.a),endOn:end>c.a?v.end:(c.b?iso(c.b):null),renewOn:null,status:'ended',terms:c.terms||null});v._cons=1}}
  catch(e){snack((e&&e.message)||t('st_err'),'error');await MH.refresh('staff.');return null}
  await MH.refresh('staff.');snack(t(status==='former'?'st_now_former':'st_offb_started',{n:s.n}),'logout');return true}})}

/* ---------- actions ---------- */
/* Wizards read loaded data; from another page the data may still be on its way */
const ready=()=>{LD();LP();LG();LME();if(sync())return true;snack(t('loading'),'hourglass_empty');return false};
const openStaff=id=>{closeDlg();st.page='person';st.id=id;if(MH.view!==KEY)go(KEY);else{render();window.scrollTo&&window.scrollTo(0,0)}};
const fromDlg=()=>st.page==='person'?st.id:'';
const A={
 st_retry:()=>{MH.invalidate('staff.');render()},
 st_tab:d=>{closeDlg();st.tab=d.v;st.page='main';if(MH.view!==KEY)go(KEY);else render();const o=MH.$('.tab.on');o&&o.scrollIntoView&&o.scrollIntoView({inline:'center',block:'nearest'})},
 st_back:()=>{st.page='main';render()},
 st_open:d=>openStaff(d.id),
 st_pf:d=>{st.pf=d.v;render()},
 st_toseg:d=>{st.toseg=d.v;render()},
 st_trf:d=>{st.trf=d.v;render()},
 st_mo:d=>{st.mo=+d.v===0?0:st.mo+(+d.v);render()},
 st_wk:d=>{st.wk=+d.v===0?0:st.wk+(+d.v);render()},
 st_fseg:d=>{st.f[d.g]=d.k;st.redraw&&st.redraw()},
 st_fsw:d=>{st.f[d.g]=!st.f[d.g];st.redraw&&st.redraw()},
 st_wsw:d=>{if(!WZC||!MH.$('#dlg .wz-body'))return;WZC.read();WZC.v[d.g]=!WZC.v[d.g];WZC.draw()},
 st_ob_setup:()=>{if(canM())A.st_tab({v:'settings'});else snack(t('st_ask_mgr'),'info')},
 st_ftog:d=>{const a=st.f[d.g]=st.f[d.g]||[];const i=a.indexOf(d.k);i<0?a.push(d.k):a.splice(i,1);st.redraw&&st.redraw()},

 /* staff */
 st_add:()=>{if(!canE()||!ready())return;hireWz().open()},
 st_edit:d=>{const s=stf(d.id),ec=M.ec[d.id]||{};if(!s||!canE())return;st.f={name:s.n,pos:s.pos,dept:s.dept,type:s.type,hourly:s.hourly,sup:s.sup,start:iso(s.start),mgr:s.mgr,email:s.email,ph:s.ph,ecn:ec.n||'',ecr:ec.r||'',ecp:ec.ph||'',eca:ec.alt||''};staffDlg(d.id)},
 st_savestaff:async(d,el)=>{const e={};const name=S('name'),pos=S('pos'),email=S('email').toLowerCase(),start=pISO(S('start'));
  if(name.length<2)e.name=t('st_e_name');if(pos.length<2)e.pos=t('st_e_pos');if(!start)e.start=t('st_e_date');
  if(email&&!emailOk(email))e.email=t('st_e_email');else if(email&&M.staff.some(s=>s.id!==d.id&&s.email.toLowerCase()===email))e.email=t('st_e_dup_email');
  if(!phoneOk(S('ph')))e.ph=t('st_e_phone');if(!phoneOk(S('ecp')))e.ecp=t('st_e_phone');if(!phoneOk(S('eca')))e.eca=t('st_e_phone');
  if(Object.keys(e).length)return staffDlg(d.id,e);
  const v={name,position:pos,department:S('dept')||null,empType:st.f.type,hourly:!!st.f.hourly,supervisor:!!st.f.sup,startDate:iso(start),workEmail:email||null,workPhone:S('ph')||null,ecName:S('ecn')||null,ecRelation:S('ecr')||null,ecPhone:S('ecp')||null,ecAlt:S('eca')||null};
  let sid=d.id;const prev=d.id?stf(d.id).mgr:'';
  const ok=await busy(el,async()=>{if(d.id)await MH.db.m('StUpdateStaff',{id:d.id,...v});else sid=(await MH.db.m('StCreateStaff',v)).stStaff_insert.id;
   const mgr=S('mgr');if(mgr!==prev){if(mgr)await MH.db.m('StSetManager',{id:sid,managerId:mgr});else if(prev)await MH.db.m('StClearManager',{id:sid})}},true);
  if(ok)snack(t('st_saved'))},
 st_offb:d=>{if(!ready())return;const x=stf(d.id);if(!x||!canE())return;offWz(x).open()},
 st_former:async(d,el)=>{const s=stf(d.id);await MH.mutate('StSetStatus',{id:d.id,status:'former',endDate:iso(s.end||today())},{btn:el,success:t('st_now_former',{n:s.n}),refresh:['staff.']})},
 st_reactivate:async(d,el)=>{const s=stf(d.id);await MH.mutate('StSetStatus',{id:d.id,status:'active',endDate:null},{btn:el,success:t('st_reactivated',{n:s.n}),refresh:['staff.']})},

 /* checklists */
 st_onb:d=>{if(!canE())return;const sid=d.id||fromDlg();const s=stf(sid);const kind=s&&s.status!=='active'?'offboard':'onboard';
  st.f={who:sid||'',kind,tpl:s?tplDefault(kind,s.type):(M.tpls.some(x=>x.id===MEMO.tpl[kind])?MEMO.tpl[kind]:'')};onbDlg(sid)},
 st_onbok:async(d,el)=>{const s=stf(S('who'));if(!s)return onbDlg('',{who:t('st_e_who')});const kind=st.f.kind||'onboard';
  if(!S('tpl')){closeDlg();st.f={label:'',due:''};return itemDlg(s.id,kind)}
  MEMO.tpl[kind]=S('tpl');const ok=await busy(el,async()=>applyTpl(s,S('tpl'),kind==='offboard'?(s.end||today()):s.start),true);if(ok){snack(t('st_list_added',{n:s.n}),'checklist');if(!(st.page==='person'&&st.id===s.id))openStaff(s.id)}},
 st_additem:d=>{if(!canE())return;st.f={label:'',due:''};itemDlg(d.id,d.v)},
 st_itemok:async(d,el)=>{const label=S('label');if(label.length<2)return itemDlg(d.id,d.v,{label:t('st_e_item')});const n=tasksOf(d.id).length;
  await MH.mutate('StAddTask',{staffId:d.id,kind:d.v,label,help:null,dueOn:S('due')||null,sort:n+1},{btn:el,success:t('st_item_added'),refresh:['staff.'],close:'own'})},
 st_task:async(d,el)=>{await MH.mutate(d.v==='1'?'StCompleteTask':'StReopenTask',{id:d.id},{btn:el,refresh:['staff.']})},
 st_deltask:async(d,el)=>{await MH.mutate('StDeleteTask',{id:d.id},{btn:el,success:t('st_removed'),refresh:['staff.']})},

 /* time off */
 st_req:d=>{if(!ready())return;if(!canE()&&!M.me){snack(t('st_not_linked'),'info');return}const sid=canE()?(d.id||fromDlg()):M.me;const w=reqWz();sid?w.open(reqInit(sid)):w.open()},
 st_cancelmine:async(d,el)=>{await MH.mutate('StCancelMyLeave',{id:d.id},{btn:el,success:t('st_withdrawn'),refresh:['staff.']})},
 st_decide:d=>{if(!pendingForMe().some(r=>r.id===d.id))return;st.f={dn:''};decideDlg(d.id)},
 st_decok:async(d,el)=>{const op=canM()?'StDecideLeave':'StManagerDecideLeave';
  await MH.mutate(op,{id:d.id,status:d.v,note:S('dn')||null},{btn:el,success:t(d.v==='approved'?'st_approved':'st_declined'),refresh:['staff.'],close:'own'})},
 st_bal:d=>{const s=stf(d.id);if(!s||!canM())return;const p=pol(d.p)||polsFor(s).find(x=>x.method!=='none');if(!p){snack(t('st_no_bal_pols'),'info');return}
  st.f={pol:p.id,kind:p.method==='grant'?'grant':'accrue',wh:'',gh:String(p.grant||''),adj:'',on:iso(today()),note:''};balDlg(d.id,p.id)},
 st_balok:async(d,el)=>{const e={};const p=pol(S('pol')),k=st.f.kind,cur=bal(d.id,p.id);let hours=0,wh=null;
  if(k==='accrue'){wh=N('wh');if(!(wh>0&&wh<=5000))e.wh=t('st_e_worked');else hours=calcAccrual(p,wh,cur)}
  else if(k==='grant'){const g=N('gh');if(!(g>0&&g<=2000))e.gh=t('st_e_hours');else hours=Math.round(Math.min(g,p.cap!=null?Math.max(0,p.cap-cur):Infinity)*100)/100}
  else{hours=N('adj');if(!hours||Math.abs(hours)>2000)e.adj=t('st_e_adj');if(S('note').length<3)e.note=t('st_e_reason')}
  if(!e.wh&&!e.gh&&!e.adj&&k!=='adjust'&&hours<=0)e[k==='accrue'?'wh':'gh']=t('st_e_at_cap');
  if(Object.keys(e).length)return balDlg(d.id,p.id,e);
  await MH.mutate('StAddLeaveEntry',{staffId:d.id,policyId:p.id,kind:k,hours,workedHours:wh,onDate:S('on')||iso(today()),note:S('note')||null},{btn:el,success:t('st_bal_saved',{n:fH(hours)}),refresh:['staff.'],close:'own'})},

 /* schedule */
 st_shift:()=>{if(!canE())return;const d=addD(wkStart(),Math.max(0,st.wk?1:today().getDay()));const m=MEMO.shift||{};st.f={who:fromDlg()||m.who||'',d:iso(d),s:m.s||'09:00',e:m.e||'13:00',label:m.label||''};shiftDlg('')},
 st_shiftedit:d=>{if(!canE())return;const a=new Date(d.a),b=new Date(d.b);st.f={who:d.s,d:iso(a),s:hhmm(a),e:hhmm(b),label:d.l||''};shiftDlg(d.id)},
 st_shiftok:async(d,el)=>{const e={};const day=pISO(S('d')),s=hm(S('s')),en=hm(S('e'));
  if(!S('who'))e.who=t('st_e_who');if(!day)e.d=t('st_e_date');if(!s)e.s=t('st_e_time');if(!en)e.e=t('st_e_time');else if(s&&en[0]*60+en[1]<=s[0]*60+s[1])e.e=t('st_e_end_time');
  if(Object.keys(e).length)return shiftDlg(d.id,e);
  if(!d.id)MEMO.shift={s:S('s'),e:S('e'),label:S('label')};
  const v={staffId:S('who'),startsAt:new Date(day.getFullYear(),day.getMonth(),day.getDate(),s[0],s[1]).toISOString(),endsAt:new Date(day.getFullYear(),day.getMonth(),day.getDate(),en[0],en[1]).toISOString(),label:S('label')||null};
  await MH.mutate(d.id?'StUpdateShift':'StAddShift',d.id?{id:d.id,...v}:v,{btn:el,success:t('st_shift_saved'),refresh:['staff.'],close:'own'})},
 st_shiftdel:async(d,el)=>{await MH.mutate('StDeleteShift',{id:d.id},{btn:el,success:t('st_removed'),refresh:['staff.'],close:'own'})},
 st_copywk:async(d,el)=>{const a=wkStart(),pa=addD(a,-7);let n=0;
  const ok=await busy(el,async()=>{const prev=(await MH.db.q('StShifts',{from:pa.toISOString(),to:a.toISOString()})).stShifts;const cur=(LS().data||{stShifts:[]}).stShifts;
   if(!prev.length)throw new Error(t('st_copy_none'));
   for(const x of prev){const sa=new Date(new Date(x.startsAt).getTime()+7*DAYMS),sb=new Date(new Date(x.endsAt).getTime()+7*DAYMS);
    if(cur.some(c=>c.staff.id===x.staff.id&&+new Date(c.startsAt)===+sa))continue;await MH.db.m('StAddShift',{staffId:x.staff.id,startsAt:sa.toISOString(),endsAt:sb.toISOString(),label:x.label||null});n++}});
  if(ok)snack(t('st_copied',{n}),'content_copy')},

 /* training */
 st_cred:d=>{if(!canE())return;const tid=d.t||(ctype(MEMO.ct)?MEMO.ct:'');const ct=ctype(tid);const on=today();const who=d.id||fromDlg();st.f={whos:who?[who]:[],ct:tid,on:iso(on),exp:ct&&ct.months?iso(addM(on,ct.months)):'',hrs:'',note:''};credDlg()},
 st_credok:async(d,el)=>{const e={};const on=pISO(S('on')),exp=pISO(S('exp')),whos=(st.f.whos||[]).filter(stf);
  if(!whos.length)e.whos=t('st_e_whos');if(!S('ct'))e.ct=t('st_e_ct');if(!on)e.on=t('st_e_date');else if(on>today())e.on=t('st_e_past');if(exp&&on&&exp<=on)e.exp=t('st_e_exp');
  if(Object.keys(e).length)return credDlg(e);MEMO.ct=S('ct');const v={credTypeId:S('ct'),completedOn:iso(on),expiresOn:exp?iso(exp):null,hours:N('hrs'),note:S('note')||null};
  if(whos.length===1)return MH.mutate('StRecordCred',{staffId:whos[0],...v},{btn:el,success:t('st_cred_saved'),refresh:['staff.'],close:'own',icon:'workspace_premium'});
  const ok=await busy(el,async()=>{for(const sid of whos)await MH.db.m('StRecordCred',{staffId:sid,...v})},true);if(ok)snack(t('st_cred_saved_n',{n:whos.length}),'workspace_premium')},
 st_delcred:async(d,el)=>{await MH.mutate('StDeleteCred',{id:d.id},{btn:el,success:t('st_removed'),refresh:['staff.']})},

 /* documents */
 st_doc:d=>{if(!canE())return;st.f={label:'',kind:'other',url:'',note:''};docDlg(d.id||'')},
 st_docok:async(d,el)=>{const e={};const label=S('label'),url=S('url');if(label.length<2)e.label=t('st_e_label');if(url&&!safeUrl(url))e.url=t('st_e_url');
  if(Object.keys(e).length)return docDlg(d.id,e);const v={label,kind:S('kind')||'other',url:url||null,note:S('note')||null};
  await MH.mutate(d.id?'StAddDoc':'StAddSharedDoc',d.id?{staffId:d.id,...v}:v,{btn:el,success:t('st_doc_added'),refresh:['staff.'],close:'own'})},
 st_deldoc:async(d,el)=>{await MH.mutate('StDeleteDoc',{id:d.id},{btn:el,success:t('st_removed'),refresh:['staff.']})},

 /* contracts */
 st_con:d=>{if(!canE())return;st.f={who:d.id||fromDlg()||'',title:'',a:iso(today()),b:iso(addM(today(),12)),renew:iso(addM(today(),10)),status:'active',terms:'',amt:'',per:'',pnote:''};conDlg('')},
 st_conedit:d=>{const c=M.cons.find(x=>x.id===d.id),p=M.pay[d.id]||{};if(!c||!canE())return;st.f={who:c.s,title:c.title,a:iso(c.a),b:iso(c.b),renew:iso(c.renew),status:c.status,terms:c.terms,amt:p.c!=null?String(p.c/100):'',per:p.per||'',pnote:p.note||''};conDlg(d.id)},
 st_conok:async(d,el)=>{const e={};const title=S('title'),a=pISO(S('a')),b=pISO(S('b')),r=pISO(S('renew')),amt=N('amt');
  if(!d.id&&!S('who'))e.who=t('st_e_who');if(title.length<2)e.title=t('st_e_title');if(!a)e.a=t('st_e_date');if(b&&a&&b<=a)e.b=t('st_e_end_date');if(r&&a&&r<a)e.renew=t('st_e_renew');
  if(canM()&&amt!=null&&!(amt>=0&&amt<1e8))e.amt=t('st_e_amt');
  if(Object.keys(e).length)return conDlg(d.id,e);
  const v={title,startOn:iso(a),endOn:b?iso(b):null,renewOn:r?iso(r):null,status:st.f.status||'active',terms:S('terms')||null};
  const ok=await busy(el,async()=>{let cid=d.id;if(d.id)await MH.db.m('StUpdateContract',{id:d.id,...v});else cid=(await MH.db.m('StCreateContract',{staffId:S('who'),...v})).stContract_insert.id;
   if(canM())await MH.db.m('StSetPay',{contractId:cid,amountCents:amt==null?null:Math.round(amt*100),period:S('per')||null,note:S('pnote')||null})},true);
  if(ok)snack(t('st_con_saved'),'contract')},

 /* check-ins */
 st_ck:d=>{if(!canM())return;st.f={who:d.id||fromDlg()||'',kind:'checkin',on:iso(today()),goals:'',notes:'',next:iso(addM(today(),3))};ckDlg('')},
 st_ckedit:d=>{const c=M.cks.find(x=>x.id===d.id);if(!c)return;st.f={who:c.s,kind:c.kind,on:iso(c.on),goals:c.goals,notes:c.notes,next:iso(c.next)};ckDlg(d.id)},
 st_ckok:async(d,el)=>{const e={};const on=pISO(S('on')),nx=pISO(S('next'));if(!d.id&&!S('who'))e.who=t('st_e_who');if(!on)e.on=t('st_e_date');if(nx&&on&&nx<=on)e.next=t('st_e_next');
  if(Object.keys(e).length)return ckDlg(d.id,e);const v={kind:st.f.kind||'checkin',onDate:iso(on),goals:S('goals')||null,notes:S('notes')||null,nextOn:nx?iso(nx):null};
  await MH.mutate(d.id?'StUpdateCheckin':'StAddCheckin',d.id?{id:d.id,...v}:{staffId:S('who'),...v},{btn:el,success:t('st_ck_saved'),refresh:['staff.'],close:'own'})},
 st_ckdel:async(d,el)=>{await MH.mutate('StDeleteCheckin',{id:d.id},{btn:el,success:t('st_removed'),refresh:['staff.'],close:'own'})},

 /* settings */
 st_pol:d=>{if(!canM())return;const p=pol(d.id);st.f=p?{name:p.n,kind:p.kind,method:p.method,paid:p.paid,acc:p.acc??'',per:p.per??'',grant:p.grant??'',cap:p.cap??'',usecap:p.useCap??'',wait:String(p.wait),types:[...p.types]}:{name:'',kind:'vacation',method:'grant',paid:true,acc:'1',per:'30',grant:'40',cap:'',usecap:'',wait:'0',types:['ft']};polDlg(d.id||'')},
 st_polok:async(d,el)=>{const e={};const name=S('name'),m=st.f.method,acc=N('acc'),per=N('per'),grant=N('grant'),wait=N('wait');
  if(name.length<2)e.name=t('st_e_pname');if(m==='accrue'){if(!(acc>0))e.acc=t('st_e_pos_num');if(!(per>=1))e.per=t('st_e_pos_num')}if(m==='grant'&&!(grant>0))e.grant=t('st_e_pos_num');
  if(wait==null||!(wait>=0&&wait<=365&&Number.isInteger(wait)))e.wait=t('st_e_wait_days');if(!(st.f.types||[]).length)e.types=t('st_e_types');
  if(Object.keys(e).length)return polDlg(d.id,e);
  const v={name,kind:st.f.kind,method:m,paid:!!st.f.paid,accrueHours:m==='accrue'?acc:null,perHours:m==='accrue'?per:null,grantHours:m==='grant'?grant:null,capHours:m==='none'?null:N('cap'),useCapHours:m==='none'?null:N('usecap'),waitDays:wait,forTypes:st.f.types};
  await MH.mutate(d.id?'StUpdatePolicy':'StCreatePolicy',d.id?{id:d.id,...v}:v,{btn:el,success:t('st_pol_saved'),refresh:['staff.'],close:'own'})},
 st_tpl:d=>{if(!canM())return;const x=M.tpls.find(y=>y.id===d.id);st.f={name:x?x.n:'',kind:x?x.kind:'onboard',to:x?x.to:'',ilabel:'',idue:'0',ihelp:''};tplDlg(d.id||'')},
 st_tplok:async(d,el)=>{const name=S('name');if(name.length<2)return tplDlg(d.id,{name:t('st_e_tname')});
  if(d.id)return MH.mutate('StRenameTemplate',{id:d.id,name,appliesTo:S('to')},{btn:el,success:t('st_saved'),refresh:['staff.'],close:'own'});
  let id=null;const ok=await busy(el,async()=>{id=(await MH.db.m('StCreateTemplate',{name,kind:st.f.kind||'onboard',appliesTo:S('to')})).stTemplate_insert.id});
  if(ok&&id){await reload();st.f={...st.f,ilabel:'',idue:'0',ihelp:''};tplDlg(id);snack(t('st_tpl_added'))}},
 st_tiadd:async(d,el)=>{const e={};const label=S('ilabel'),due=N('idue');if(label.length<2)e.ilabel=t('st_e_item');if(due==null||!Number.isInteger(due)||Math.abs(due)>365)e.idue=t('st_e_due_days');
  if(Object.keys(e).length)return tplDlg(d.id,e);const n=M.items.filter(i=>i.tpl===d.id).length;el.disabled=true;
  try{await MH.db.m('StAddTemplateItem',{templateId:d.id,label,help:S('ihelp')||null,dueDays:due,sort:n+1});await reload();st.f.ilabel='';st.f.ihelp='';tplDlg(d.id);snack(t('st_item_added'))}catch(x){snack(x.message,'error');el.disabled=false}},
 st_tidel:async(d,el)=>{el.disabled=true;try{await MH.db.m('StDeleteTemplateItem',{id:d.id});await reload();tplDlg(d.t);snack(t('st_removed'))}catch(x){snack(x.message,'error');el.disabled=false}},
 st_tpldel:async(d,el)=>{await MH.mutate('StDeleteTemplate',{id:d.id},{btn:el,success:t('st_removed'),refresh:['staff.'],close:'own'})},
 st_ct:d=>{if(!canM())return;const c=ctype(d.id);st.f=c?{name:c.n,months:c.months??'',warn:String(c.warn),req:c.req,note:c.note}:{name:'',months:'24',warn:'45',req:'none',note:''};ctDlg(d.id||'')},
 st_ctok:async(d,el)=>{const e={};const name=S('name'),mo=N('months'),w=N('warn');if(name.length<2)e.name=t('st_e_ctname');if(mo!=null&&!(Number.isInteger(mo)&&mo>=1&&mo<=120))e.months=t('st_e_months');if(w==null||!(Number.isInteger(w)&&w>=0&&w<=365))e.warn=t('st_e_warn');
  if(Object.keys(e).length)return ctDlg(d.id,e);const v={name,validMonths:mo,warnDays:w,requiredFor:S('req')||'none',note:S('note')||null};
  await MH.mutate(d.id?'StUpdateCredType':'StCreateCredType',d.id?{id:d.id,...v}:v,{btn:el,success:t('st_ct_saved'),refresh:['staff.'],close:'own'})},
 st_kit:async(d,el)=>{if(!canM())return;const k=KIT();
  const ok=await busy(el,async()=>{await MH.db.m('StCreatePolicy',k.pol);
   for(const x of k.tpls){const id=(await MH.db.m('StCreateTemplate',{name:x.name,kind:x.kind,appliesTo:x.appliesTo})).stTemplate_insert.id;let i=0;
    for(const [lk,due,hk] of x.items)await MH.db.m('StAddTemplateItem',{templateId:id,label:t(lk),help:hk?t(hk):null,dueDays:due,sort:++i})}
   for(const c of k.cts)await MH.db.m('StCreateCredType',c)});
  if(ok)snack(t('st_kit_done'),'auto_awesome')}
};
async function applyTpl(s,tplId,base){const items=M.items.filter(i=>i.tpl===tplId).sort((a,b)=>a.sort-b.sort);const kind=(M.tpls.find(x=>x.id===tplId)||{}).kind||'onboard';let n=tasksOf(s.id).length;
 for(const i of items)await MH.db.m('StAddTask',{staffId:s.id,kind,label:i.label,help:i.help||null,dueOn:base?iso(addD(base,i.due)):null,sort:++n})}

/* ---------- i18n ---------- */
const W={mod_staff:['Staff','الموظفون'],mod_staff_d:['Directory, onboarding, time off, schedules, training and contracts','الدليل والتعيين والإجازات والجداول والتدريب والعقود'],
st_tab_people:['Directory','الدليل'],st_tab_onboarding:['Checklists','قوائم المهام'],st_tab_timeoff:['Time off','الإجازات'],st_tab_schedule:['Schedule','الجدول'],st_tab_training:['Training','التدريب'],st_tab_contracts:['Contracts','العقود'],st_tab_checkins:['Check-ins','لقاءات المتابعة'],st_tab_settings:['Settings','الإعدادات'],
st_add_staff:['Add staff member','إضافة موظف'],st_edit_staff:['Edit staff member','تعديل بيانات الموظف'],st_start_list:['Start a checklist','بدء قائمة مهام'],st_request:['Request time off','طلب إجازة'],st_add_shift:['Add shift','إضافة نوبة'],st_edit_shift:['Edit shift','تعديل النوبة'],st_record:['Record training','تسجيل تدريب'],st_record_short:['Record','تسجيل'],
st_add_contract:['Add contract','إضافة عقد'],st_edit_contract:['Edit contract','تعديل العقد'],st_add_checkin:['Add check-in','إضافة لقاء متابعة'],st_edit_checkin:['Edit check-in','تعديل لقاء المتابعة'],
st_e_staff:['No staff yet','لا يوجد موظفون بعد'],st_e_staff_s:['Add your imam, office staff, teachers, custodians and contractors to keep their details, checklists and time off in one place.','أضف الإمام وموظفي المكتب والمعلمين وعمال النظافة والمتعاقدين لحفظ بياناتهم وقوائم مهامهم وإجازاتهم في مكان واحد.'],st_e_sched_s:['Add staff members first, then plan their weekly shifts here.','أضف الموظفين أولًا، ثم خطّط نوباتهم الأسبوعية هنا.'],
st_search:['Search name, position or department','ابحث بالاسم أو المسمى الوظيفي أو القسم'],st_pf_all:['All','الكل'],st_pf_ft:['Full-time','دوام كامل'],st_pf_pt:['Part-time','دوام جزئي'],st_pf_contractor:['Contractors','المتعاقدون'],st_pf_stipend:['Stipend volunteers','متطوعون بمكافأة'],st_pf_former:['Former','السابقون'],
st_ty_ft:['Full-time','دوام كامل'],st_ty_pt:['Part-time','دوام جزئي'],st_ty_contractor:['Contractor (1099)','متعاقد (1099)'],st_ty_stipend:['Stipend volunteer','متطوع بمكافأة'],st_no_match:['No matches','لا نتائج مطابقة'],
st_leaving_on:['Last day {d}','آخر يوم {d}'],st_out_today:['Out today','في إجازة اليوم'],st_onb_prog:['Onboarding {a}/{b}','التعيين {a}/{b}'],st_offb_prog:['Offboarding {a}/{b}','إنهاء الخدمة {a}/{b}'],
st_edit:['Edit','تعديل'],st_offboard:['Start offboarding','بدء إنهاء الخدمة'],st_mark_former:['Mark as former','نقل إلى السابقين'],st_reactivate:['Reactivate','إعادة التفعيل'],st_no_dept:['No department','بلا قسم'],st_hourly:['Hourly','بالساعة'],st_supervisor:['Supervisor','مشرف'],
st_ss_active:['Active','على رأس العمل'],st_ss_leaving:['Leaving','يغادر قريبًا'],st_ss_former:['Former','سابق'],st_start:['Start date','تاريخ البدء'],st_last_day:['Last day','آخر يوم عمل'],st_manager:['Manager','المسؤول المباشر'],st_none:['None','لا أحد'],st_reports:['Reports to them','يتبعون له'],st_work_email:['Work email','بريد العمل'],st_work_phone:['Work phone','هاتف العمل'],
st_ec:['Emergency contact','جهة اتصال للطوارئ'],st_ec_none:['No emergency contact yet. Use Edit to add one.','لا توجد جهة اتصال للطوارئ بعد. استخدم «تعديل» لإضافتها.'],st_phone:['Phone','الهاتف'],st_alt_phone:['Other phone','هاتف آخر'],
st_rel_spouse:['Spouse','الزوج/الزوجة'],st_rel_parent:['Parent','أحد الوالدين'],st_rel_sibling:['Sibling','أخ/أخت'],st_rel_child:['Adult child','ابن/ابنة'],st_rel_friend:['Friend','صديق'],st_rel_other:['Other','أخرى'],
st_apply_tpl:['Add from template','إضافة من قالب'],st_no_tasks:['No checklist items yet','لا توجد بنود في قائمة المهام بعد'],st_balances:['Time-off balances','أرصدة الإجازات'],st_no_pol_type:['No time-off policy covers this employment type','لا تشمل أي سياسة إجازات نوع التوظيف هذا'],st_no_pols:['No time-off policies yet','لا توجد سياسات إجازات بعد'],
st_completed_on:['Completed {d}','أُنجز في {d}'],st_h_n:['{n} h','{n} س'],st_delete:['Delete','حذف'],st_no_creds:['No training types apply yet','لا توجد أنواع تدريب مطلوبة بعد'],st_docs:['Links to documents','روابط المستندات'],st_add_doc:['Add link','إضافة رابط'],st_no_docs:['No links yet','لا توجد روابط بعد'],st_no_cons:['No contracts','لا توجد عقود'],st_no_cks:['No check-ins yet','لا توجد لقاءات متابعة بعد'],
st_kind_onboard:['Onboarding','التعيين'],st_kind_offboard:['Offboarding','إنهاء الخدمة'],st_done_of:['{a} of {b} done','أُنجز {a} من {b}'],st_done_by:['Done {d} · {b}','أُنجز {d} · {b}'],st_due:['Due {d}','الموعد {d}'],st_overdue:['Overdue','متأخر'],st_add_item:['Add item','إضافة بند'],
st_used_year:['{n} h used this year','المستخدم هذا العام: {n} س'],st_cap_n:['Balance cap {n} h','الحد الأعلى للرصيد {n} س'],st_usecap_n:['{a} of {b} h used this year','استُخدم {a} من {b} س هذا العام'],st_add_hours:['Add or correct hours','إضافة ساعات أو تصحيحها'],
st_dk_contract:['Contract','عقد'],st_dk_jd:['Job description','وصف وظيفي'],st_dk_policy:['Policy','سياسة'],st_dk_other:['Other','أخرى'],st_open_ended:['no end date','بلا تاريخ انتهاء'],st_renew_on:['Renewal talk {d}','موعد بحث التجديد {d}'],
st_per_year:['per year','سنويًا'],st_per_month:['per month','شهريًا'],st_per_hour:['per hour','للساعة'],st_per_session:['per session','للحصة'],st_per_term:['per term','للفصل'],st_renew_in:['Renewal in {n} days','التجديد بعد {n} يومًا'],st_renew_past:['Renewal date passed','فات موعد التجديد'],
st_cs_draft:['Draft','مسودة'],st_cs_active:['Active','ساري'],st_cs_ended:['Ended','منتهٍ'],st_ck_checkin:['Check-in','لقاء متابعة'],st_ck_probation:['End of introductory period','نهاية فترة التجربة'],st_ck_annual:['Annual review','مراجعة سنوية'],st_next_on:['Next {d}','القادم {d}'],
st_e_onb:['No open checklists','لا توجد قوائم مهام مفتوحة'],st_e_onb_s:['Start an onboarding checklist for a new hire, or an offboarding checklist for someone who is leaving.','ابدأ قائمة مهام التعيين لموظف جديد، أو قائمة إنهاء الخدمة لمن سيغادر.'],st_overdue_n:['{n} overdue','متأخرة: {n}'],st_left_n:['{n} left','المتبقي: {n}'],st_next_item:['Next: {x}','التالي: {x}'],
st_to_requests:['Requests','الطلبات'],st_to_calendar:['Team calendar','تقويم الفريق'],st_to_balances:['Balances','الأرصدة'],
st_e_pols:['Time off is not set up yet','لم تُضبط الإجازات بعد'],st_e_pols_s:['Add a time-off policy in Settings, such as California paid sick leave, before people request time off.','أضف سياسة إجازات من الإعدادات، مثل الإجازة المرضية مدفوعة الأجر في كاليفورنيا، قبل أن يطلب الموظفون إجازات.'],st_e_pols_v:['Ask a Staff manager to add time-off policies.','اطلب من مسؤول الموظفين إضافة سياسات الإجازات.'],st_go_settings:['Open settings','فتح الإعدادات'],
st_review:['Review','مراجعة'],st_withdraw:['Withdraw','سحب الطلب'],st_reply:['Reply: {x}','الرد: {x}'],st_your_bal:['Your balances (hours)','أرصدتك (بالساعات)'],st_to_approve:['Waiting for your decision','بانتظار قرارك'],st_waiting:['Waiting for a manager','بانتظار قرار المسؤول'],st_my_reqs:['Your requests','طلباتك'],st_no_mine:['You have no open requests','ليست لديك طلبات مفتوحة'],
st_whos_out:["Who's out",'من في إجازة'],st_out_now:['Out now','في إجازة الآن'],st_nobody_out:['Nobody has upcoming time off','لا توجد إجازات قادمة'],st_not_linked:['Your sign-in email is not on a staff profile, so you cannot request time off here yet. Ask an administrator to add it as your work email.','بريد تسجيل دخولك غير مرتبط بملف موظف، لذا لا يمكنك طلب إجازة هنا بعد. اطلب من المسؤول إضافته كبريد العمل الخاص بك.'],
st_rs_pending:['Pending','قيد الانتظار'],st_rs_approved:['Approved','موافق عليه'],st_rs_declined:['Declined','مرفوض'],st_rs_cancelled:['Withdrawn','مسحوب'],
st_prev:['Previous month','الشهر السابق'],st_next:['Next month','الشهر التالي'],st_today:['Today','اليوم'],st_nobody_month:['No approved time off this month','لا توجد إجازات معتمدة هذا الشهر'],
st_no_bal_pols:['No policy with a balance yet','لا توجد سياسة برصيد بعد'],st_bal_help:['Balances in hours: hours added minus approved time off.','الأرصدة بالساعات: الساعات المضافة مطروحًا منها الإجازات المعتمدة.'],st_bal_help_m:['Balances in hours: hours added minus approved time off. Tap a balance to add accrued hours or correct it.','الأرصدة بالساعات: الساعات المضافة مطروحًا منها الإجازات المعتمدة. اضغط على الرصيد لإضافة ساعات مكتسبة أو تصحيحه.'],st_person:['Person','الشخص'],
st_prev_wk:['Previous week','الأسبوع السابق'],st_next_wk:['Next week','الأسبوع التالي'],st_this_wk:['This week','هذا الأسبوع'],st_copy_wk:['Copy last week','نسخ الأسبوع الماضي'],st_out_x:['On leave: {x}','في إجازة: {x}'],st_on_leave:['On time off','في إجازة'],st_no_shifts:['No shifts','لا نوبات'],
st_e_ct:['No training types yet','لا توجد أنواع تدريب بعد'],st_e_ct_s:['Add the trainings and credentials you track, such as harassment prevention training, CPR or a food handler card, in Settings.','أضف أنواع التدريب والشهادات التي تتابعها، مثل التدريب على منع التحرش أو الإسعافات الأولية أو بطاقة تداول الأغذية، من الإعدادات.'],st_e_ct_v:['Ask a Staff manager to add training types.','اطلب من مسؤول الموظفين إضافة أنواع التدريب.'],
st_t_expired:['Expired','منتهية'],st_t_missing:['Missing required','مطلوبة وغير مسجّلة'],st_t_soon:['Expiring soon','تنتهي قريبًا'],st_trf_action:['Needs action','تحتاج إجراء'],st_trf_all:['All records','كل السجلات'],st_all_current:['Everyone is up to date','الجميع مستوفون'],
st_shpt_req:['You have {n} active workers. California employers with 5 or more workers must give harassment prevention training: 2 hours for supervisors and 1 hour for other employees, within 6 months of hire and every 2 years.','لديكم {n} من العاملين النشطين. يجب على أصحاب العمل في كاليفورنيا ممن لديهم 5 عاملين أو أكثر تقديم تدريب على منع التحرش: ساعتان للمشرفين وساعة لبقية الموظفين، خلال 6 أشهر من التعيين ثم كل سنتين.'],
st_shpt_small:['You have {n} active workers. California requires harassment prevention training once an employer has 5 or more workers, counting contractors.','لديكم {n} من العاملين النشطين. تشترط كاليفورنيا التدريب على منع التحرش متى بلغ عدد العاملين 5 أو أكثر، بمن فيهم المتعاقدون.'],st_shpt_src:['Civil Rights Department','إدارة الحقوق المدنية'],
st_cr_ok:['Current','ساري'],st_valid_until:['Valid until {d}','ساري حتى {d}'],st_expires:['Expires {d}','ينتهي {d}'],st_expired_on:['Expired {d}','انتهى {d}'],st_missing:['Not recorded','غير مسجّل'],
st_e_cons:['No contracts yet','لا توجد عقود بعد'],st_e_cons_s:['Record imam, teacher and contractor agreements with their term and renewal date so nothing lapses by surprise.','سجّل عقود الإمام والمعلمين والمتعاقدين مع مدتها وموعد تجديدها حتى لا ينتهي أي عقد فجأة.'],st_renew_soon:['Renewal coming up','تجديد قريب'],st_current:['Current','سارية'],st_ended:['Ended','منتهية'],st_pay_hidden:['Compensation is visible to Staff managers only.','التعويض المالي يظهر لمسؤولي الموظفين فقط.'],
st_ck_private:['Check-ins are private: only people with Manage access to Staff can see them.','لقاءات المتابعة خاصة: لا يراها إلا من لديه صلاحية الإدارة في وحدة الموظفين.'],st_ck_people:['Next check-in','لقاء المتابعة القادم'],st_last_ck:['Last check-in {d}','آخر لقاء {d}'],st_never_ck:['No check-in yet','لم يُعقد لقاء بعد'],st_recent_ck:['Recent check-ins','لقاءات حديثة'],
st_kit_t:['Start with recommended California settings','ابدأ بالإعدادات المقترحة لكاليفورنيا'],st_kit_s:['Adds a paid sick leave policy at the state minimum, onboarding checklists for employees and contractors, an offboarding checklist, and common training types. You can change everything afterwards.','يضيف سياسة إجازة مرضية مدفوعة بالحد الأدنى الذي تشترطه الولاية، وقوائم تعيين للموظفين والمتعاقدين، وقائمة إنهاء خدمة، وأنواع التدريب الشائعة. ويمكنك تعديل كل ذلك لاحقًا.'],st_kit_btn:['Add recommended settings','إضافة الإعدادات المقترحة'],st_kit_done:['Recommended settings added','أُضيفت الإعدادات المقترحة'],
st_pols:['Time-off policies','سياسات الإجازات'],st_add_pol:['Add policy','إضافة سياسة'],st_edit_pol:['Edit policy','تعديل السياسة'],st_paid:['Paid','مدفوعة'],st_unpaid:['Unpaid','غير مدفوعة'],st_tpls:['Checklist templates','قوالب قوائم المهام'],st_add_tpl:['Add template','إضافة قالب'],st_edit_tpl:['Edit template','تعديل القالب'],st_everyone:['Everyone','الجميع'],st_items_n:['{n} items','البنود: {n}'],st_no_tpls:['No templates yet','لا توجد قوالب بعد'],
st_cts:['Training and credential types','أنواع التدريب والشهادات'],st_add_ct:['Add type','إضافة نوع'],st_edit_ct:['Edit type','تعديل النوع'],st_valid_m:['Valid {n} months','صالح {n} شهرًا'],st_no_expiry:['Does not expire','لا ينتهي'],st_no_cts:['No training types yet','لا توجد أنواع تدريب بعد'],
st_required_for_none:['Optional','اختياري'],st_required_for_all:['Required for everyone','مطلوب للجميع'],st_required_for_employees:['Required for employees','مطلوب للموظفين'],st_required_for_supervisors:['Required for supervisors','مطلوب للمشرفين'],
st_shared_docs:['Documents for everyone','مستندات للجميع'],st_no_shared:['No shared documents, such as an employee handbook','لا توجد مستندات مشتركة، مثل دليل الموظف'],
st_never_store:['Never type Social Security, bank, card or ID numbers in Masjid Hub. Record only that a form was received.','لا تكتب أبدًا أرقام الضمان الاجتماعي أو الحسابات البنكية أو البطاقات أو الهويات في Masjid Hub، وسجّل فقط أن النموذج قد استُلم.'],
st_acc_sum:['{a} h per {b} h worked','{a} س لكل {b} س عمل'],st_grant_sum:['{n} h a year','{n} س سنويًا'],st_wait_n:['Usable after {n} days','تُستخدم بعد {n} يومًا'],
st_name:['Full name','الاسم الكامل'],st_position:['Position','المسمى الوظيفي'],st_position_h:['For example: Imam, Office manager, Custodian','مثال: إمام، مدير مكتب، عامل نظافة'],st_dept:['Department (optional)','القسم (اختياري)'],st_dept_h:['For example: Religious services, Education, Facilities','مثال: الشؤون الدينية، التعليم، المرافق'],st_emp_type:['Employment type','نوع التوظيف'],
st_hourly_sw:['Paid by the hour','أجر بالساعة'],st_hourly_h:['Hourly staff appear first when you plan shifts','يظهر العاملون بالساعة أولًا عند تخطيط النوبات'],st_sup_sw:['Supervises others','يشرف على آخرين'],st_sup_h:['Supervisors need 2 hours of harassment prevention training in California','يحتاج المشرفون إلى ساعتين من التدريب على منع التحرش في كاليفورنيا'],
st_email_h:['Use the email they sign in with, so they can request their own time off','استخدم البريد الذي يسجّل به الدخول، ليتمكن من طلب إجازاته بنفسه'],st_ec_name:['Contact name','اسم جهة الاتصال'],st_rel:['Relationship','صلة القرابة'],st_choose:['Choose…','اختر…'],st_save:['Save','حفظ'],st_add:['Add','إضافة'],st_cancel:['Cancel','إلغاء'],
st_template:['Template','القالب'],st_blank_list:['Start empty and add items myself','البدء بقائمة فارغة وإضافة البنود بنفسي'],st_tpl_help:['Due dates are counted from the start date or the last day','تُحسب المواعيد من تاريخ البدء أو آخر يوم عمل'],st_no_tpl_m:['No templates of this kind yet. Add one in Settings, or start empty.','لا توجد قوالب من هذا النوع بعد. أضف قالبًا من الإعدادات أو ابدأ بقائمة فارغة.'],st_no_tpl:['No templates of this kind yet. You can start empty.','لا توجد قوالب من هذا النوع بعد. يمكنك البدء بقائمة فارغة.'],st_dates_from:['Due dates count from {d}','تُحسب المواعيد من {d}'],st_create_list:['Create checklist','إنشاء القائمة'],
st_item:['Item','البند'],st_item_h:['Status only. For example: Form I-9 completed','الحالة فقط. مثال: اكتمل نموذج I-9'],st_due_date:['Due date (optional)','الموعد (اختياري)'],st_no_list:['No checklist','بلا قائمة مهام'],
st_final_pay:['California final pay: due immediately when the masjid ends employment, and within 72 hours when an employee quits without notice (DIR).','الأجر النهائي في كاليفورنيا: يُستحق فورًا عند إنهاء المسجد للخدمة، وخلال 72 ساعة إذا استقال الموظف دون إشعار (إدارة العلاقات الصناعية).'],
st_leave_type:['Type of leave','نوع الإجازة'],st_first_day:['First day off','أول يوم إجازة'],st_last_day_off:['Last day off','آخر يوم إجازة'],st_hours_total:['Total hours','مجموع الساعات'],st_hours_h:['For the whole request. A full day is usually 8 hours.','للطلب كله. اليوم الكامل عادة 8 ساعات.'],st_note_opt:['Note (optional)','ملاحظة (اختياري)'],st_note_h:['No medical details are needed','لا يلزم ذكر تفاصيل طبية'],
st_avail:['{n} h available','المتاح {n} س'],st_over_bal:['More than the balance','أكثر من الرصيد'],st_over_usecap:['More than the {n} h yearly limit','أكثر من الحد السنوي {n} س'],st_send_req:['Send request','إرسال الطلب'],
st_review_req:['Review request','مراجعة الطلب'],st_bal_after:['Balance after approval','الرصيد بعد الموافقة'],st_use_year:['Used this year, with this request','المستخدم هذا العام مع هذا الطلب'],st_of_h:['{a} of {b} h','{a} من {b} س'],st_also_out:['Also out then: {x}','في إجازة أيضًا حينها: {x}'],st_reply_opt:['Reply to the employee (optional)','رد على الموظف (اختياري)'],st_decline:['Decline','رفض'],st_approve:['Approve','موافقة'],
st_bk_accrue:['Hours worked','ساعات العمل'],st_bk_grant:['Yearly amount','الرصيد السنوي'],st_bk_adjust:['Correction','تصحيح'],st_worked:['Hours worked in the period','ساعات العمل في الفترة'],st_worked_h:['Earns {a} h for every {b} h worked','يكسب {a} س لكل {b} س عمل'],st_grant_hours:['Hours to add','الساعات المضافة'],st_adj_hours:['Hours (use a minus sign to remove)','الساعات (استخدم إشارة السالب للخصم)'],st_adj_h:['For example: -4','مثال: ‎-4'],
st_date:['Date','التاريخ'],st_reason:['Reason','السبب'],st_bal_preview:['Balance {a} h → {b} h (adds {n} h).','الرصيد {a} س ← {b} س (إضافة {n} س).'],st_capped:['Capped at {n} h.','بحد أقصى {n} س.'],
st_from:['Start time','وقت البدء'],st_to:['End time','وقت الانتهاء'],st_shift_label:['Duties or place (optional)','المهام أو المكان (اختياري)'],st_shift_label_h:['For example: Jumuah parking lot','مثال: موقف سيارات الجمعة'],st_clash:['This person has approved time off on this day.','لدى هذا الشخص إجازة معتمدة في هذا اليوم.'],
st_cred_type:['Training or credential','التدريب أو الشهادة'],st_completed:['Completed on','تاريخ الإنجاز'],st_expires_on:['Expires on','تاريخ الانتهاء'],st_exp_auto:['Filled in from the {n}-month validity; change it if the card shows another date','حُسب من مدة الصلاحية ({n} شهرًا)، وغيّره إن كان في البطاقة تاريخ آخر'],st_exp_opt:['Leave empty if it does not expire','اتركه فارغًا إن لم يكن له انتهاء'],st_train_hours:['Hours of training (optional)','ساعات التدريب (اختياري)'],st_cred_note_h:['Provider or course name. No certificate or ID numbers.','اسم الجهة أو الدورة، دون أرقام الشهادات أو الهويات.'],
st_doc_label:['Document name','اسم المستند'],st_doc_kind:['Kind','النوع'],st_link_opt:['Link (optional)','الرابط (اختياري)'],st_link_h:['A link to the file in your shared drive, starting with https://','رابط الملف في مساحة التخزين المشتركة، يبدأ بـ https://'],st_where_kept:['Where the paper copy is kept (optional)','مكان حفظ النسخة الورقية (اختياري)'],st_where_h:['For example: Office file cabinet, drawer 2','مثال: خزانة ملفات المكتب، الدرج 2'],st_no_upload:['Use this for a file kept somewhere else, such as a shared drive. To upload a file, use Personnel files on the profile.','استخدم هذا لملف محفوظ في مكان آخر، مثل مساحة تخزين مشتركة. ولرفع ملف استخدم «ملفات الموظف» في الملف الشخصي.'],
st_con_title:['Contract name','اسم العقد'],st_con_title_h:['For example: Imam employment agreement','مثال: عقد عمل الإمام'],st_con_start:['Starts','يبدأ'],st_con_end:['Ends (optional)','ينتهي (اختياري)'],st_con_end_h:['Leave empty for an open-ended agreement','اتركه فارغًا للعقد غير محدد المدة'],st_renew_date:['Renewal conversation (optional)','موعد بحث التجديد (اختياري)'],st_renew_h:['You will see a reminder on Home 60 days before','سيظهر تذكير في الرئيسية قبلها بـ 60 يومًا'],st_status:['Status','الحالة'],st_terms:['Key terms (optional)','أهم الشروط (اختياري)'],st_terms_h:['For example: duties, housing, leave for Hajj','مثال: المهام، السكن، إجازة الحج'],
st_comp:['Compensation','التعويض المالي'],st_amount:['Amount (USD)','المبلغ (دولار)'],st_per:['Paid','يُدفع'],st_pp_year:['Per year','سنويًا'],st_pp_month:['Per month','شهريًا'],st_pp_hour:['Per hour','للساعة'],st_pp_session:['Per session','للحصة'],st_pp_term:['Per term','للفصل'],st_comp_note:['Compensation note (optional)','ملاحظة عن التعويض (اختياري)'],st_comp_note_h:['For example: plus housing allowance','مثال: إضافة إلى بدل السكن'],st_comp_private:['Only Staff managers can see compensation. Payroll is not run in Masjid Hub.','لا يرى التعويض إلا مسؤولو الموظفين، ولا تُدار الرواتب في Masjid Hub.'],
st_goals:['Goals','الأهداف'],st_goals_h:['What they will focus on until the next check-in','ما سيركّز عليه حتى اللقاء القادم'],st_notes:['Notes','الملاحظات'],st_notes_h:['Strengths, support needed, agreed next steps','نقاط القوة والدعم المطلوب والخطوات المتفق عليها'],st_next_ck:['Next check-in (optional)','لقاء المتابعة القادم (اختياري)'],
st_pol_name:['Policy name','اسم السياسة'],st_pol_name_h:['For example: Vacation','مثال: الإجازة السنوية'],st_pol_kind:['Kind of leave','نوع الإجازة'],st_pk_sick:['Sick leave','إجازة مرضية'],st_pk_vacation:['Vacation','إجازة سنوية'],st_pk_personal:['Personal','إجازة شخصية'],st_pk_unpaid:['Unpaid leave','إجازة بدون أجر'],st_pk_other:['Other','أخرى'],
st_how_earned:['How hours are earned','كيفية اكتساب الساعات'],st_m_accrue:['By hours worked','حسب ساعات العمل'],st_m_grant:['Yearly amount','رصيد سنوي'],st_m_none:['No balance','بلا رصيد'],st_acc_hours:['Hours earned','الساعات المكتسبة'],st_per_hours:['For every … hours worked','لكل … ساعة عمل'],st_grant_year:['Hours each year','الساعات كل عام'],
st_cap:['Balance cap (optional)','الحد الأعلى للرصيد (اختياري)'],st_cap_h:['Stop adding hours at this balance','يتوقف الاكتساب عند هذا الرصيد'],st_usecap:['Yearly use limit (optional)','حد الاستخدام السنوي (اختياري)'],st_usecap_h:['Most hours usable in a calendar year','أقصى ساعات تُستخدم في السنة'],st_wait:['Waiting period (days)','فترة الانتظار (بالأيام)'],st_wait_h:['Days after the start date before it can be used; 0 for none','الأيام بعد تاريخ البدء قبل إمكان الاستخدام؛ 0 لعدم وجودها'],st_paid_sw:['Paid leave','إجازة مدفوعة الأجر'],st_pol_types:['Who it applies to','من تشملهم'],
st_ca_psl:['California minimum: at least 1 hour for every 30 hours worked, and at least 40 hours or 5 days a year. You may cap the balance at 80 hours or 10 days and yearly use at 40 hours or 5 days, and new employees may wait 90 days.','الحد الأدنى في كاليفورنيا: ساعة واحدة على الأقل لكل 30 ساعة عمل، و40 ساعة أو 5 أيام سنويًا على الأقل. ويجوز تحديد الرصيد بـ 80 ساعة أو 10 أيام، والاستخدام السنوي بـ 40 ساعة أو 5 أيام، وللموظف الجديد فترة انتظار 90 يومًا.'],st_dir_src:['Labor Commissioner FAQ','الأسئلة الشائعة لمفوض العمل'],
st_tpl_name:['Template name','اسم القالب'],st_tpl_name_h:['For example: Weekend school teacher onboarding','مثال: تعيين معلم المدرسة الأسبوعية'],st_applies:['Use for','يُستخدم لـ'],st_items:['Items','البنود'],st_due_rel:['Day {n}','اليوم {n}'],st_no_items:['No items yet. Add the first one below.','لا توجد بنود بعد. أضف أول بند أدناه.'],st_new_item:['New item','بند جديد'],st_due_days:['Due (days)','الموعد (بالأيام)'],st_due_days_h:['Days after the start date; negative means before','أيام بعد تاريخ البدء؛ السالب يعني قبله'],st_item_help:['Helpful note (optional)','ملاحظة مساعدة (اختياري)'],
st_ct_name:['Name','الاسم'],st_ct_name_h:['For example: CPR and first aid','مثال: الإنعاش القلبي والإسعافات الأولية'],st_valid_months:['Valid for (months)','مدة الصلاحية (بالأشهر)'],st_valid_months_h:['Leave empty if it never expires','اتركه فارغًا إن لم ينتهِ'],st_warn_days:['Warn before (days)','التنبيه قبل (بالأيام)'],st_warn_days_h:['Shows on Home this many days before expiry','يظهر في الرئيسية قبل الانتهاء بهذه المدة'],st_required:['Required','الإلزام'],st_ct_note:['Note (optional)','ملاحظة (اختياري)'],st_ct_note_h:['For example: 2 hours for supervisors','مثال: ساعتان للمشرفين'],
st_e_name:['Enter a full name (at least 2 letters)','أدخل الاسم الكامل (حرفان على الأقل)'],st_e_pos:['Enter a position, for example Custodian','أدخل المسمى الوظيفي، مثل: عامل نظافة'],st_e_date:['Pick a date','اختر تاريخًا'],st_e_email:['Enter an email like name@example.com','أدخل بريدًا مثل name@example.com'],st_e_dup_email:['Another staff member already uses this work email','يستخدم موظف آخر بريد العمل هذا'],st_e_phone:['Enter a 10-digit phone number, or leave it empty','أدخل رقمًا من 10 خانات أو اتركه فارغًا'],
st_w_person:['Name and contact','الاسم ووسائل التواصل'],st_w_person_s:['Start with who you are hiring. You can add an emergency contact later from their profile.','ابدأ بمن تعيّنه. يمكنك إضافة جهة اتصال للطوارئ لاحقًا من ملفه.'],
st_w_role:['Role and type','الوظيفة ونوع التوظيف'],st_w_role_s:['The employment type decides which time-off policies and checklists apply.','يحدد نوع التوظيف سياسات الإجازات وقوائم المهام التي تنطبق عليه.'],st_w_type_h:['Full-time and part-time staff are employees. Contractors are paid on a 1099.','موظفو الدوام الكامل والجزئي موظفون، أما المتعاقدون فيُدفع لهم بنموذج 1099.'],st_w_flags:['Pay and duties','الأجر والمهام'],
st_w_mgr:['Reports to','يتبع لـ'],st_w_mgr_s:['This person can approve their time off. Staff managers can always approve.','يستطيع هذا الشخص الموافقة على إجازاته، ويستطيع مسؤولو الموظفين الموافقة دائمًا.'],st_w_mgr_h:['Choose None if they report to the board','اختر «لا أحد» إن كان يتبع مجلس الإدارة'],
st_w_list:['Onboarding checklist','قائمة مهام التعيين'],st_w_list_s:['Tasks for the first days, with due dates counted from the start date.','مهام الأيام الأولى، وتُحسب مواعيدها من تاريخ البدء.'],st_w_list_h:['Picked for this employment type. You can add or remove items later.','اختير لنوع التوظيف هذا، ويمكنك إضافة البنود أو حذفها لاحقًا.'],st_w_no_list:['No checklist for now','بلا قائمة مهام الآن'],
st_w_no_tpl_m:['No templates of this kind yet. Add the recommended settings in Settings to get ready-made California checklists.','لا توجد قوالب من هذا النوع بعد. أضف الإعدادات المقترحة من الإعدادات لتحصل على قوائم جاهزة لكاليفورنيا.'],st_w_more:['and {n} more','و{n} أخرى'],st_w_tpl_sum:['{x} ({n} items)','{x} (البنود: {n})'],
st_w_contract:['Agreement','الاتفاقية'],st_w_contract_s:['Record the agreement now, then upload the signed copy on their profile.','سجّل الاتفاقية الآن، ثم ارفع النسخة الموقّعة في ملفه.'],st_w_con_sw:['Record a contract now','تسجيل عقد الآن'],st_w_con_sw_h:['Recommended for imams, teachers and contractors','يُنصح به للأئمة والمعلمين والمتعاقدين'],st_w_con_title:['{p} agreement','اتفاقية {p}'],st_w_con_none:['Not now','ليس الآن'],st_w_dates:['Dates','التواريخ'],
st_w_hired:['{n} added. Upload the signed offer letter or contract under Personnel files.','تمت إضافة {n}. ارفع خطاب العرض أو العقد الموقّع في «ملفات الموظف».'],
st_w_what:['Who and what kind','الشخص ونوع الإجازة'],st_w_pol_h:['Hours shown are available now','الساعات المعروضة هي المتاحة الآن'],st_w_when:['Dates and hours','التواريخ والساعات'],st_w_when_s:['Hours fill in from weekdays at 8 hours a day. Change them for part days.','تُحسب الساعات من أيام الأسبوع بواقع 8 ساعات لليوم، وغيّرها لأجزاء الأيام.'],st_w_hours_h:['For the whole request','للطلب كله'],
st_w_bal_after:['Balance {a} h → {b} h after approval','الرصيد {a} س ← {b} س بعد الموافقة'],st_w_goes_mgr:['Goes to {n} for approval. They see it in Masjid Hub; email is not connected yet.','يُرسل إلى {n} للموافقة، ويراه في Masjid Hub؛ البريد غير مفعّل بعد.'],st_w_goes_staff:['Goes to a Staff manager for approval. They see it in Masjid Hub; email is not connected yet.','يُرسل إلى مسؤول الموظفين للموافقة، ويراه في Masjid Hub؛ البريد غير مفعّل بعد.'],
st_w_off_title:['Offboard {n}','إنهاء خدمة {n}'],st_w_off_when:['Last day and reason','آخر يوم وسبب المغادرة'],st_w_off_when_s:['The last day sets when final pay and checklist items are due.','يحدد آخر يوم موعد الأجر النهائي ومواعيد بنود قائمة المهام.'],st_w_reason:['Reason for leaving','سبب المغادرة'],
st_er_resigned:['Resigned','استقال'],st_er_resigned_short:["Resigned with less than 72 hours' notice",'استقال بإشعار أقل من 72 ساعة'],st_er_ended:['Ended by the masjid','أنهى المسجد خدمته'],st_er_contract:['Agreement or season ended','انتهت الاتفاقية أو الموسم'],st_er_retired:['Retired','تقاعد'],st_er_other:['Other','أخرى'],
st_w_notice:['Notice given','الإشعار المسبق'],st_w_notice_yes:['72 hours or more before the last day','72 ساعة أو أكثر قبل آخر يوم'],st_w_notice_no:['Less than 72 hours','أقل من 72 ساعة'],st_w_fp:['Final pay','الأجر النهائي'],
st_w_fp_ended:['California: final pay is due on the last day (Labor Code 201).','كاليفورنيا: يُستحق الأجر النهائي في آخر يوم عمل (قانون العمل 201).'],st_w_fp_notice:["California: with at least 72 hours' notice, final pay is due on the last day (Labor Code 202).",'كاليفورنيا: إذا قُدّم إشعار قبل 72 ساعة على الأقل، يُستحق الأجر النهائي في آخر يوم عمل (قانون العمل 202).'],
st_w_fp_short:["California: without 72 hours' notice, final pay is due within 72 hours (Labor Code 202).",'كاليفورنيا: دون إشعار قبل 72 ساعة، يُستحق الأجر النهائي خلال 72 ساعة (قانون العمل 202).'],st_w_fp_con:['Final pay deadlines cover employees. Pay contractors as their agreement says.','مواعيد الأجر النهائي تخص الموظفين، ويُدفع للمتعاقدين وفق اتفاقيتهم.'],
st_w_fp_state:["Final pay deadlines depend on your state. Check your state labor department before the last day.",'تختلف مواعيد الأجر النهائي من ولاية إلى أخرى، فراجع إدارة العمل في ولايتك قبل آخر يوم.'],st_w_fp_src:['DIR final pay FAQ','الأسئلة الشائعة عن الأجر النهائي'],
st_w_off_list:['Offboarding checklist','قائمة مهام إنهاء الخدمة'],st_w_off_list_s:['Due dates are counted from the last day.','تُحسب المواعيد من آخر يوم عمل.'],st_w_handover:['Handover','التسليم'],st_w_handover_s:['Tidy up what is linked to them so nothing is left behind.','رتّب ما يرتبط به حتى لا يُنسى شيء.'],
st_w_end_cons:['End their contracts on the last day','إنهاء عقوده في آخر يوم'],st_w_end_cons_h:['Marks them ended on {d}','تُعلَّم منتهية في {d}'],st_w_reports:['{x} report to them. After this, choose a new manager on each profile.','يتبع له: {x}. بعد ذلك اختر مسؤولًا جديدًا في ملف كل منهم.'],st_w_pending:['{n} pending time-off requests fall after the last day. Decide them in Time off.','طلبات إجازة معلّقة بعد آخر يوم: {n}. اتخذ القرار فيها من «الإجازات».'],
st_w_cons_end:['End them on the last day ({n})','إنهاؤها في آخر يوم ({n})'],st_w_cons_keep:['Keep as they are','إبقاؤها كما هي'],
ob_st1:['Set up time off, checklists and training','ضبط الإجازات وقوائم المهام والتدريب'],ob_st1s:['One tap adds recommended California settings','بنقرة واحدة تُضاف الإعدادات المقترحة لكاليفورنيا'],ob_st2:['Add your first staff member','إضافة أول موظف'],ob_st2s:['A short guided form, from role to agreement','نموذج موجّه قصير من الوظيفة حتى الاتفاقية'],
ob_st3:['Start an onboarding checklist','بدء قائمة مهام تعيين'],ob_st3s:['So paperwork such as Form I-9 is done on time','لتُنجز الأوراق مثل نموذج I-9 في موعدها'],ob_st4:['Record a training or credential','تسجيل تدريب أو شهادة'],ob_st4s:['Masjid Hub warns you before it expires','ينبّهك Masjid Hub قبل انتهائها'],ob_st5:['Record a contract','تسجيل عقد'],ob_st5s:['Get a reminder before the renewal date','احصل على تذكير قبل موعد التجديد'],
st_ask_mgr:['Ask someone with Manage access to Staff to do this.','اطلب ذلك ممن لديه صلاحية الإدارة في وحدة الموظفين.'],
st_files:['Personnel files','ملفات الموظف'],st_files_h:['Signed offer letters, contracts and certificates. Do not upload I-9, W-4 or direct deposit forms: they hold Social Security, ID or bank numbers.','خطابات العرض والعقود الموقّعة والشهادات. لا ترفع نماذج I-9 أو W-4 أو الإيداع المباشر، لأنها تتضمن أرقام الضمان الاجتماعي أو الهوية أو الحسابات البنكية.'],st_con_files:['Signed copy','النسخة الموقّعة'],st_shared_files:['Handbook and shared files','الدليل والملفات المشتركة'],
st_people:['People','الأشخاص'],st_cred_bulk_h:['Choose everyone who completed it together','اختر كل من أكمله معًا'],st_e_whos:['Choose at least one person','اختر شخصًا واحدًا على الأقل'],st_cred_saved_n:['Training recorded for {n} people','سُجّل التدريب لـ{n} أشخاص'],
st_e_who:['Choose a person','اختر شخصًا'],st_e_item:['Describe the item in a few words','صِف البند بكلمات قليلة'],st_e_pol:['Choose the type of leave','اختر نوع الإجازة'],st_e_end_date:['The end must be after the start','يجب أن تكون النهاية بعد البداية'],st_e_hours:['Enter hours between 0.5 and 2000','أدخل ساعات بين 0.5 و2000'],st_e_wait:['This leave can be used from {d}, {n} days after the start date','يمكن استخدام هذه الإجازة بدءًا من {d}، أي بعد {n} يومًا من تاريخ البدء'],
st_e_worked:['Enter the hours worked, for example 120','أدخل ساعات العمل، مثل 120'],st_e_adj:['Enter hours to add or remove, for example -4','أدخل الساعات المضافة أو المخصومة، مثل ‎-4'],st_e_reason:['Say why the balance is corrected','اذكر سبب تصحيح الرصيد'],st_e_at_cap:['The balance is already at its cap','الرصيد عند حده الأعلى بالفعل'],
st_e_time:['Pick a time','اختر وقتًا'],st_e_end_time:['End time must be after the start time','يجب أن يكون وقت الانتهاء بعد وقت البدء'],st_e_ct:['Choose the training','اختر التدريب'],st_e_past:['Pick today or an earlier date','اختر اليوم أو تاريخًا سابقًا'],st_e_exp:['Expiry must be after the completion date','يجب أن يكون الانتهاء بعد تاريخ الإنجاز'],
st_e_label:['Enter a name (at least 2 letters)','أدخل اسمًا (حرفان على الأقل)'],st_e_url:['Enter a full link starting with https://','أدخل رابطًا كاملًا يبدأ بـ https://'],st_e_title:['Enter a contract name','أدخل اسم العقد'],st_e_renew:['The renewal date cannot be before the start','لا يمكن أن يسبق موعد التجديد تاريخ البدء'],st_e_amt:['Enter an amount like 2500 or leave it empty','أدخل مبلغًا مثل 2500 أو اتركه فارغًا'],st_e_next:['The next check-in must be after this one','يجب أن يكون اللقاء القادم بعد هذا اللقاء'],
st_e_pname:['Enter a policy name','أدخل اسم السياسة'],st_e_pos_num:['Enter a number above 0','أدخل رقمًا أكبر من 0'],st_e_wait_days:['Enter whole days from 0 to 365','أدخل أيامًا صحيحة من 0 إلى 365'],st_e_types:['Choose at least one employment type','اختر نوع توظيف واحدًا على الأقل'],st_e_tname:['Enter a template name','أدخل اسم القالب'],st_e_due_days:['Enter whole days from -365 to 365','أدخل أيامًا صحيحة من ‎-365 إلى 365'],
st_e_ctname:['Enter a name','أدخل اسمًا'],st_e_months:['Enter 1 to 120 months, or leave it empty','أدخل من 1 إلى 120 شهرًا أو اتركه فارغًا'],st_e_warn:['Enter 0 to 365 days','أدخل من 0 إلى 365 يومًا'],
st_saved:['Saved','تم الحفظ'],st_added_x:['{n} added','تمت إضافة {n}'],st_now_former:['{n} moved to former staff','نُقل {n} إلى الموظفين السابقين'],st_offb_started:['Offboarding started for {n}','بدأ إنهاء خدمة {n}'],st_reactivated:['{n} is active again','عاد {n} إلى العمل'],st_list_added:['Checklist added for {n}','أُضيفت قائمة مهام لـ{n}'],st_item_added:['Item added','أُضيف البند'],st_removed:['Removed','تمت الإزالة'],
st_req_sent:['Request sent for approval. Email notifications are not connected yet.','أُرسل الطلب للموافقة. إشعارات البريد غير مفعّلة بعد.'],st_withdrawn:['Request withdrawn','سُحب الطلب'],st_approved:['Approved. The employee sees it in Masjid Hub; email is not connected yet.','تمت الموافقة، ويراها الموظف في Masjid Hub؛ البريد غير مفعّل بعد.'],st_declined:['Declined','تم الرفض'],st_bal_saved:['{n} h recorded','سُجّلت {n} س'],
st_shift_saved:['Shift saved','حُفظت النوبة'],st_copy_none:['Last week has no shifts to copy','لا توجد نوبات في الأسبوع الماضي لنسخها'],st_copied:['{n} shifts copied','نُسخت النوبات: {n}'],st_cred_saved:['Training recorded','سُجّل التدريب'],st_doc_added:['Document added','أُضيف المستند'],st_con_saved:['Contract saved','حُفظ العقد'],st_ck_saved:['Check-in saved','حُفظ لقاء المتابعة'],st_pol_saved:['Policy saved','حُفظت السياسة'],st_tpl_added:['Template created. Now add its items.','أُنشئ القالب. أضف بنوده الآن.'],st_ct_saved:['Training type saved','حُفظ نوع التدريب'],st_err:['Something went wrong. Try again.','حدث خطأ. حاول مرة أخرى.'],
st_h_renew:['Contract renewal: {x}','تجديد عقد: {x}'],st_h_out:['Out today','في إجازة اليوم'],st_att_req:['{n} time-off requests to decide','طلبات إجازة بانتظار القرار: {n}'],st_att_cred:['{x}: {s}','{x}: {s}'],st_att_tasks:['{n} overdue checklist items','بنود متأخرة في قائمة المهام: {n}'],st_att_ck:['Check-in due','موعد لقاء المتابعة'],
st_summary:['{n} staff · {o} out today','الموظفون: {n} · في إجازة اليوم: {o}'],st_s_staff:['Staff member','موظف'],st_s_contract:['Contract','عقد'],st_soon:['Soon','قريبًا'],st_review_t:['Review','مراجعة'],
k_psl:['California paid sick leave','الإجازة المرضية مدفوعة الأجر (كاليفورنيا)'],k_t_emp:['Employee onboarding','تعيين موظف'],k_t_con:['Contractor onboarding','تعيين متعاقد'],k_t_off:['Offboarding','إنهاء الخدمة'],
k_offer:['Offer letter or agreement signed','توقيع خطاب العرض أو الاتفاقية'],k_i9a:['Form I-9 Section 1 completed by the employee','إكمال الموظف للقسم 1 من نموذج I-9'],k_i9a_h:['On or before the first day. Record the status only, never document numbers.','في أول يوم عمل أو قبله. سجّل الحالة فقط دون أرقام الوثائق.'],k_i9b:['Form I-9 Section 2 reviewed by the masjid','مراجعة المسجد للقسم 2 من نموذج I-9'],k_i9b_h:['Within 3 business days of the first day (USCIS)','خلال 3 أيام عمل من أول يوم (دائرة الهجرة الأمريكية)'],
k_w4:['Form W-4 received','استلام نموذج W-4'],k_w4_h:['Federal tax withholding (IRS). Keep the form in the payroll file, not here.','الاستقطاع الضريبي الفيدرالي (مصلحة الضرائب). احفظ النموذج في ملف الرواتب لا هنا.'],k_de4:['Form DE 4 received','استلام نموذج DE 4'],k_de4_h:['California tax withholding (EDD)','الاستقطاع الضريبي في كاليفورنيا (إدارة التوظيف)'],
k_wtpa:['Wage notice given (Labor Code 2810.5)','تسليم إشعار الأجر (قانون العمل 2810.5)'],k_wtpa_h:['At hire, for non-exempt employees (DIR)','عند التعيين للموظفين غير المستثنين (إدارة العلاقات الصناعية)'],k_notices:['Required notices given','تسليم الإشعارات المطلوبة'],k_notices_h:['Paid sick leave notice and the Civil Rights Department harassment information sheet','إشعار الإجازة المرضية المدفوعة ونشرة إدارة الحقوق المدنية عن التحرش'],
k_de34:['New hire reported to EDD (DE 34)','الإبلاغ عن الموظف الجديد لإدارة التوظيف (DE 34)'],k_de34_h:['Within 20 days of the start date (EDD)','خلال 20 يومًا من تاريخ البدء (إدارة التوظيف)'],k_bg:['Background check completed','اكتمال الفحص الأمني'],k_bg_h:['Masjid policy for roles with children or money','سياسة المسجد للأدوار التي تتعامل مع الأطفال أو الأموال'],k_keys:['Keys and alarm code issued','تسليم المفاتيح ورمز الإنذار'],k_accounts:['Accounts created (email, Masjid Hub)','إنشاء الحسابات (البريد، Masjid Hub)'],k_ec:['Emergency contact on file','حفظ جهة اتصال للطوارئ'],
k_shpt:['Harassment prevention training completed','إكمال التدريب على منع التحرش'],k_shpt_h:['Within 6 months of hire: 2 hours for supervisors, 1 hour for others (Gov. Code 12950.1)','خلال 6 أشهر من التعيين: ساعتان للمشرفين وساعة لغيرهم (القانون الحكومي 12950.1)'],
k_agree:['Written agreement signed','توقيع اتفاقية مكتوبة'],k_w9:['Form W-9 received','استلام نموذج W-9'],k_w9_h:['Needed for the year-end 1099 (IRS). Store it outside Masjid Hub.','مطلوب لنموذج 1099 آخر العام (مصلحة الضرائب). احفظه خارج Masjid Hub.'],k_de542:['DE 542 filed if paid $600 or more','تقديم DE 542 إذا بلغ المدفوع 600 دولار أو أكثر'],k_de542_h:['Within 20 days of paying or contracting for $600 or more in a calendar year (EDD)','خلال 20 يومًا من دفع 600 دولار أو أكثر أو التعاقد عليها في سنة ميلادية (إدارة التوظيف)'],k_coi:['Proof of insurance received, if required','استلام إثبات التأمين إن كان مطلوبًا'],
k_final:['Final pay delivered on time','تسليم الأجر النهائي في موعده'],k_final_h:['Immediately when the masjid ends employment; within 72 hours when an employee quits without notice (DIR)','فورًا عند إنهاء المسجد للخدمة؛ وخلال 72 ساعة عند الاستقالة دون إشعار (إدارة العلاقات الصناعية)'],k_vac:['Earned vacation paid out','صرف الإجازة السنوية المكتسبة'],k_vac_h:['California treats earned, unused vacation as wages at separation (DIR). Sick leave is not paid out unless your policy says so.','تعدّ كاليفورنيا الإجازة السنوية المكتسبة غير المستخدمة أجرًا عند ترك العمل (إدارة العلاقات الصناعية)، ولا تُصرف الإجازة المرضية إلا إذا نصّت سياستكم على ذلك.'],
k_de2320:['Unemployment notice given (DE 2320)','تسليم إشعار البطالة (DE 2320)'],k_de2320_h:['Give the EDD "For Your Benefit" pamphlet when employment ends','سلّم نشرة «For Your Benefit» من إدارة التوظيف عند انتهاء الخدمة'],k_return:['Keys, alarm code and equipment returned','إعادة المفاتيح ورمز الإنذار والمعدات'],k_disable:['Accounts disabled','إيقاف الحسابات'],k_exit:['Exit conversation held','إجراء محادثة المغادرة'],
k_ct_shpt:['Harassment prevention training','التدريب على منع التحرش'],k_ct_shpt_n:['2 hours for supervisors, 1 hour for others, every 2 years (Gov. Code 12950.1)','ساعتان للمشرفين وساعة لغيرهم، كل سنتين (القانون الحكومي 12950.1)'],k_ct_cpr:['CPR and first aid','الإنعاش القلبي والإسعافات الأولية'],k_ct_food:['Food handler card','بطاقة تداول الأغذية'],k_ct_food_n:['California food handler cards are valid for 3 years','بطاقات تداول الأغذية في كاليفورنيا صالحة 3 سنوات'],k_ct_bg:['Background check (Live Scan)','الفحص الأمني (Live Scan)'],k_ct_bg_n:['Set the renewal period your board has adopted','حدّد مدة التجديد التي اعتمدها مجلس الإدارة']};
const i18n={en:{},ar:{}};for(const k in W){i18n.en[k]=W[k][0];i18n.ar[k]=W[k][1]}

register({key:KEY,icon:'badge',core:false,defaultOn:true,order:75,i18n,seed:'StSeedDemo',
 css:`.st_root,.st_db{font-variant-numeric:tabular-nums}.st_h{margin:0}.st_grid{display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(min(280px,100%),1fr))}
.st_card{border:1px solid var(--outline-variant);background:var(--surface-low);border-radius:12px;padding:16px;display:flex;flex-direction:column;gap:10px;text-align:start;color:var(--on-surface);width:100%;min-width:0}.st_card>*{position:relative;z-index:1}
.st_ctop{display:flex;gap:12px;align-items:flex-start}.st_ctop .grow{flex:1;min-width:0}.st_foot{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}
.st_tags{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}.st_info{display:grid;gap:0;margin-bottom:8px}.st_ph{display:flex;gap:16px;align-items:center;margin-bottom:8px}.st_ph .avatar{width:56px;height:56px;font-size:20px;flex:none}.st_ph .grow{flex:1;min-width:0}
.st_acts{margin-top:12px;flex-wrap:wrap}.st_link{padding:0 4px;min-height:0;height:auto}.st_modebar{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:8px 0 12px}
.li>.st_act,.st_act{display:flex;align-items:center;gap:4px;flex:none;position:relative;z-index:1}.st_mrow{flex-wrap:wrap;row-gap:4px}.st_mrow .st_act{margin-inline-start:auto}.st_mrow .grow{min-width:140px}
.li .bar{margin-top:6px;max-width:240px}.st_ell{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.st_blk{display:block}.st_done{text-decoration:line-through;color:var(--on-surface-variant)}
.st_cl{margin-bottom:12px;display:grid;gap:8px}.st_clh{display:flex;justify-content:space-between;align-items:center;gap:8px}.st_tl .li{padding-inline:0}.st_chk{flex:1;min-width:0;display:flex;gap:12px;align-items:flex-start;text-align:start;padding:4px 0}.st_chk .grow{flex:1;min-width:0}
.st_neg{color:var(--error)}.st_mini{margin:0 0 4px}.st_mini span{display:block;line-height:16px}
.st_me{margin-bottom:8px;background:var(--primary-container);color:var(--on-primary-container)}.st_balrow{display:flex;gap:24px;flex-wrap:wrap;margin-top:8px}.st_balrow b{font-size:22px;line-height:28px;display:block}
.st_calnav{display:flex;align-items:center;gap:4px;flex-wrap:wrap;margin:4px 0 8px}.st_calnav .grow{flex:1}
.st_cal{display:grid;gap:2px;border-radius:12px;overflow:hidden}.st_calrow{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:2px}.st_calhd div{text-align:center;padding:6px 0;font-size:12px;color:var(--on-surface-variant)}
.st_cd{min-height:64px;background:var(--surface-low);padding:4px;display:flex;flex-direction:column;gap:2px;min-width:0}.st_oth{opacity:.45}.st_td{outline:2px solid var(--primary);outline-offset:-2px;border-radius:4px}.st_dn{font-size:12px}
.st_dots{display:flex;flex-wrap:wrap;gap:2px}.st_dot{font-size:10px;line-height:16px;min-width:20px;padding:0 3px;border-radius:8px;background:var(--tertiary-container,var(--secondary-container));color:var(--on-tertiary-container,var(--on-secondary-container));text-align:center;overflow:hidden}.st_more{font-size:10px;color:var(--on-surface-variant)}
.st_day{margin-top:12px}.st_day .section-h{flex-wrap:wrap;gap:4px 12px}.st_today h3{color:var(--primary)}.st_noshift{padding:4px 0 8px}
.st_tablewrap{overflow-x:auto;border:1px solid var(--outline-variant);border-radius:12px}.st_table{border-collapse:collapse;width:100%;min-width:360px}.st_table th,.st_table td{padding:8px 12px;border-bottom:1px solid var(--outline-variant);text-align:start;font-weight:400}.st_table thead th{font-size:12px;color:var(--on-surface-variant)}.st_table tr:last-child>*{border-bottom:0}
.st_flbl{margin-bottom:8px}.st_wrap{flex-wrap:wrap;overflow:visible}.st_seg{flex-wrap:wrap}.st_sub{margin:12px 0 0}.st_note{margin:0}.st_errt{color:var(--error);margin-top:4px}.tf.err select,.tf.err textarea{border:2px solid var(--error)}
.st_left{margin-inline-end:auto}.st_wprev{display:grid;gap:2px;margin:4px 0 8px}.st_wrow{display:flex;align-items:center;gap:12px;min-height:40px}.st_wrow .grow{flex:1;min-width:0}.st_files{margin:16px 0}.st_fnote{display:flex;gap:6px;align-items:flex-start;margin:0 0 8px}.st_kit{background:var(--secondary-container);color:var(--on-secondary-container);display:grid;gap:4px;justify-items:start;margin-bottom:8px}.st_kit p{margin:0 0 8px}.st_never{display:flex;gap:6px;align-items:center;margin-top:24px}`,
 view,
 onboarding:()=>{const a=LD(),p=LP();const ok=!!a.data,pk=!!(p&&p.data);if(ok)sync();
  return[{id:'setup',title:t('ob_st1'),sub:t('ob_st1s'),done:()=>ok?M.pols.length>0||M.tpls.length>0||M.ctypes.length>0:null,act:'st_ob_setup'},
   {id:'hire',title:t('ob_st2'),sub:t('ob_st2s'),done:()=>ok?M.staff.length>0:null,act:'st_add'},
   {id:'list',title:t('ob_st3'),sub:t('ob_st3s'),done:()=>pk?M.tasks.length>0:null,act:'st_onb'},
   {id:'train',title:t('ob_st4'),sub:t('ob_st4s'),done:()=>pk?M.creds.length>0:null,act:'st_cred'},
   {id:'contract',title:t('ob_st5'),sub:t('ob_st5s'),done:()=>pk?M.cons.length>0:null,act:'st_con'}]},
 openRecord:(entity,id)=>{if(entity==='staff'&&id)openStaff(id);else go(KEY)},
 summary(){if(!sync())return'';return t('st_summary',{n:active().length,o:outToday().length})},
 home(){LD();LP();LG();LME();if(!sync())return{};const att=[],up=[];const ed=canE();
  const pend=pendingForMe();if(pend.length)att.push({icon:'event_busy',tone:'ter',title:t('st_att_req',{n:pend.length}),sub:t('mod_staff'),tag:{tone:'info',label:t('st_review_t')},act:'st_tab',data:{v:'timeoff'}});
  if(ed){credIssues().slice(0,3).forEach(x=>att.push({icon:'workspace_premium',tone:x.k==='expiring'?'md':'hi',title:t('st_att_cred',{x:x.s.n,s:x.ct.n}),sub:x.k==='missing'?t('st_missing'):x.k==='expired'?t('st_expired_on',{d:fD(x.c.exp)}):t('st_expires',{d:fD(x.c.exp)}),tag:{tone:x.k==='expiring'?'warn':'bad',label:x.k==='expiring'?t('st_soon'):t('st_t_'+(x.k==='missing'?'missing':'expired'))},act:'st_open',data:{id:x.s.id}}));
   const od=M.tasks.filter(overdue);if(od.length)att.push({icon:'checklist',tone:'md',title:t('st_att_tasks',{n:od.length}),sub:[...new Set(od.map(x=>nm(x.s)))].join(', '),tag:{tone:'bad',label:t('st_overdue')},act:'st_tab',data:{v:'onboarding'}});
   renewSoon().slice(0,2).forEach(c=>att.push({icon:'autorenew',tone:'md',title:t('st_h_renew',{x:c.title}),sub:nm(c.s)+' · '+fD(c.renew),tag:{tone:'warn',label:days(today(),c.renew)<0?t('st_renew_past'):t('st_renew_in',{n:days(today(),c.renew)})},act:'st_tab',data:{v:'contracts'}}))}
  if(canM()){const seen=new Set();M.cks.forEach(c=>{if(seen.has(c.s))return;seen.add(c.s);if(c.next&&days(today(),c.next)<=14)up.push({date:c.next,title:t('st_att_ck'),sub:nm(c.s),act:'st_open',data:{id:c.s}})})}
  M.appr.filter(r=>r.b>=today()&&r.a<=addD(today(),7)).slice(0,4).forEach(r=>up.push({date:r.a<today()?today():r.a,title:nm(r.s),sub:t('st_out_x',{x:range(r)}),act:'st_tab',data:{v:'timeoff'}}));
  const o=outToday().length;
  return{tiles:M.staff.length?[{icon:'badge',value:o,label:t('st_h_out'),act:'st_tab',data:{v:'timeoff'},alert:false}]:[],upcoming:up,attention:att}},
 search(q){if(!sync())return[];const m=(...a)=>a.join(' ').toLowerCase().includes(q);const R=[];
  M.staff.forEach(s=>{if(m(s.n,s.pos,s.dept,s.email))R.push({icon:'badge',title:s.n,sub:s.pos+' · '+t('st_s_staff'),act:'st_open',data:{id:s.id}})});
  M.cons.forEach(c=>{if(m(c.title))R.push({icon:'contract',title:c.title,sub:nm(c.s)+' · '+t('st_s_contract'),act:'st_tab',data:{v:'contracts'}})});
  return R.slice(0,6)},
 create(){const c=[];if(canE())c.push({icon:'person_add',label:t('st_add_staff'),act:'st_add'});if(canE()||M.me)c.push({icon:'event_busy',label:t('st_request'),act:'st_req'});if(canE())c.push({icon:'add',label:t('st_add_shift'),act:'st_shift'});return c},
 fab(){if(st.page==='person')return null;const d=deskAct(st.tab);if(!d)return null;return{icon:d[0],label:t(d[1]),act:d[2]}},
 actions:A,
 onInput(e){const id=e.target.id||'';if(id==='st_w_hrs'){wlive();return false}if(id.startsWith('st_f_')){st.f[id.slice(5)]=e.target.value;live();return true}
  if(id==='st_q'){st.q=e.target.value;const l=MH.$('#st_plist');if(l)l.innerHTML=peopleList();return true}return false},
 onChange(e){const id=e.target.id||'';
  if(id.startsWith('st_w_')){if(e.target.dataset.redraw){wzRedraw();return true}
   if((id==='st_w_a'||id==='st_w_b')&&MH.$('#st_w_hrs')){const a=pISO(wv('a')),b=pISO(wv('b'));if(a&&b&&b>=a)MH.$('#st_w_hrs').value=String(Math.max(1,workdays(a,b))*8);wlive()}return false}if(id.startsWith('st_f_')){const k=id.slice(5);st.f[k]=e.target.value;
  if(k==='ct'&&st.redraw){const ct=ctype(st.f.ct),on=pISO(st.f.on)||today();if(ct)st.f.exp=ct.months?iso(addM(on,ct.months)):'';st.redraw()}
  else if(k==='on'&&MH.$('#st_f_exp')){const ct=ctype(st.f.ct),on=pISO(st.f.on);if(ct&&ct.months&&on){st.f.exp=iso(addM(on,ct.months));MH.$('#st_f_exp').value=st.f.exp}}
  else if((k==='who'||k==='pol'||k==='kind')&&st.redraw){if(k==='who'&&MH.$('#st_f_hrs')){const x=stf(st.f.who),ps=x?polsFor(x):[];if(!ps.some(q=>q.id===st.f.pol))st.f.pol=(ps.find(q=>q.kind==='vacation')||ps[0]||{}).id||''}st.redraw()}
  else if((k==='a'||k==='b')&&MH.$('#st_f_hrs')){const a=pISO(st.f.a),b=pISO(st.f.b);if(a&&b&&b>=a){st.f.hrs=String(Math.max(1,workdays(a,b))*8);MH.$('#st_f_hrs').value=st.f.hrs}live()}
  else live();
  return true}return false}
});
})();
