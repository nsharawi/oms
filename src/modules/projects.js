/* Projects module: masjid initiatives and capital projects. Phases and milestones, tasks (list, board, timeline),
   checklists, budget vs committed vs spent, funding sources, risks and issues, decisions, weekly status updates
   that roll up to Home, and permits and inspections. Real data on SQL Connect (dataconnect/connector/projects.gql). */
(function(){
const {register,t,esc,ms,deptHead,openDlg,closeDlg,head,snack,render,go,dataAttrs,kv}=MH;
const DAYMS=864e5;
const sod=d=>new Date(d.getFullYear(),d.getMonth(),d.getDate());
const today=()=>sod(new Date());
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const pISO=s=>{const m=/^(\d{4})-(\d\d)-(\d\d)/.exec(s||'');return m?new Date(+m[1],m[2]-1,+m[3]):null};
const loc=()=>MH.lang==='ar'?'ar-u-nu-latn':'en-US';
const fD=d=>d?new Intl.DateTimeFormat(loc(),{month:'short',day:'numeric',year:'numeric'}).format(d):'';
const fDs=d=>d?new Intl.DateTimeFormat(loc(),{month:'short',day:'numeric'}).format(d):'';
const fMonY=d=>new Intl.DateTimeFormat(loc(),{month:'short',year:'2-digit'}).format(d);
const fC=c=>MH.money(Math.round(c||0)/100);
const days=(a,b)=>Math.round((sod(b)-sod(a))/DAYMS);

/* ---------- reference lists ---------- */
const KINDS=['capital','program','other'];
const STATUSES=['planned','active','onhold','done'];
const HEALTH=['ontrack','atrisk','offtrack'];
const TSTAT=['todo','doing','blocked','done'];
const PRIO=['low','normal','high'];
const FUND=['donations','campaign','grant','loan','reserves','inkind','other'];
const LMH=['low','med','high'];
const RSTAT=['open','mitigating','closed'];
const PSTAT=['needed','preparing','submitted','approved','denied','expired'];
const IRES=['scheduled','passed','failed','cancelled'];
const KIND_IC={capital:'construction',program:'event_note',other:'folder'};
const TPL={capital:['pj_ph_feas','pj_ph_design','pj_ph_permits','pj_ph_fund','pj_ph_build','pj_ph_close'],program:['pj_ph_plan','pj_ph_prep','pj_ph_launch','pj_ph_review']};
const HT={ontrack:['info','check_circle'],atrisk:['warn','error'],offtrack:['bad','cancel']};
const ST={planned:['neutral','schedule'],active:['ok','play_circle'],onhold:['neutral','pause_circle'],done:['info','task_alt']};
const BUDGET_CATS=['pj_bc_ae','pj_bc_permits','pj_bc_build','pj_bc_site','pj_bc_ffe','pj_bc_it','pj_bc_cont','pj_bc_other'];
const PERMIT_TYPES=['pj_pt_cup','pj_pt_bld','pj_pt_grade','pj_pt_elec','pj_pt_plumb','pj_pt_mech','pj_pt_fire','pj_pt_sign','pj_pt_co'];
const INSP_TYPES=['pj_it_found','pj_it_frame','pj_it_rough','pj_it_insul','pj_it_fire','pj_it_final'];

/* ---------- state and data ---------- */
const st=MH.state.projects={page:'list',id:null,tab:'overview',chip:'all',tview:'list',tchip:'all',f:{},redraw:null};
let cache=null;
MH.onOrgChange(()=>{Object.assign(st,{page:'list',id:null,tab:'overview',chip:'all',tview:'list',tchip:'all',f:{},redraw:null});cache=null});
const canE=()=>MH.can('projects','edit');
const canM=()=>MH.can('projects','manage');
const LD=()=>MH.loader('projects.data',()=>MH.db.q('PjData',{}));
const EMPTY={projects:[],phases:[],tasks:[],checks:[],budget:[],funding:[],risks:[],decisions:[],updates:[],permits:[],insp:[]};
let M=EMPTY;
function sync(){const a=LD();if(!a.data){M=EMPTY;return null}
 if(cache&&cache.a===a.data){M=cache.m;return M}
 const d=a.data,m={};const pid=x=>x.project?x.project.id:null;
 m.projects=d.pjProjects.map(p=>({id:p.id,name:p.name,kind:p.kind,status:p.status,health:p.health,owner:p.owner||'',sponsor:p.sponsor||'',start:pISO(p.startOn),target:pISO(p.targetOn),summary:p.summary||'',at:new Date(p.createdAt)}));
 m.phases=d.pjPhases.map(x=>({id:x.id,p:pid(x),name:x.name,kind:x.kind,status:x.status,sort:x.sort,start:pISO(x.startOn),end:pISO(x.endOn)}));
 m.checks=d.pjCheckItems.map(x=>({id:x.id,task:x.task.id,text:x.text,done:!!x.done}));
 m.tasks=d.pjTasks.map(x=>({id:x.id,p:pid(x),ph:x.phase?x.phase.id:'',title:x.title,status:x.status,prio:x.priority,who:x.assignee||'',due:pISO(x.dueOn),notes:x.notes||'',doneAt:x.completedAt?new Date(x.completedAt):null,at:new Date(x.createdAt)}));
 m.budget=d.pjBudgetLines.map(x=>({id:x.id,p:pid(x),cat:x.category,b:x.budgetCents,c:x.committedCents,s:x.spentCents,note:x.note||''}));
 m.funding=d.pjFundings.map(x=>({id:x.id,p:pid(x),src:x.source,kind:x.kind,pl:x.pledgedCents,rc:x.receivedCents,camp:x.campaignName||'',note:x.note||''}));
 m.risks=d.pjRisks.map(x=>({id:x.id,p:pid(x),kind:x.kind,title:x.title,lk:x.likelihood,im:x.impact,status:x.status,owner:x.owner||'',resp:x.responsePlan||'',rev:pISO(x.reviewOn)}));
 m.decisions=d.pjDecisions.map(x=>({id:x.id,p:pid(x),title:x.title,on:pISO(x.decidedOn),by:x.decidedBy||'',why:x.rationale||''}));
 m.updates=d.pjUpdates.map(x=>({id:x.id,p:pid(x),health:x.health,summary:x.summary,next:x.nextSteps||'',blk:x.blockers||'',who:x.authorEmail||'',at:new Date(x.createdAt)}));
 m.permits=d.pjPermits.map(x=>({id:x.id,p:pid(x),type:x.permitType,agency:x.agency||'',ref:x.refNumber||'',status:x.status,sub:pISO(x.submittedOn),app:pISO(x.approvedOn),exp:pISO(x.expiresOn),note:x.note||''}));
 m.insp=d.pjInspections.map(x=>({id:x.id,p:pid(x),permit:x.permit?x.permit.id:'',type:x.inspType,on:pISO(x.scheduledOn),result:x.result,who:x.inspector||'',note:x.note||''}));
 cache={a:a.data,m};M=m;return m}
async function reload(){const d=await MH.db.q('PjData',{});const l=MH.loader('projects.data',()=>d,{force:true});l.data=d;l.status='ready';l.error=null;sync()}

/* ---------- derived ---------- */
const proj=id=>M.projects.find(p=>p.id===id);
const of=(list,p)=>list.filter(x=>x.p===p);
const tasksOf=p=>of(M.tasks,p);
const phasesOf=p=>of(M.phases,p).sort((a,b)=>a.sort-b.sort);
const checksOf=tk=>M.checks.filter(c=>c.task===tk);
const task=id=>M.tasks.find(x=>x.id===id);
const isDone=x=>x.status==='done';
const overdue=x=>!isDone(x)&&x.due&&x.due<today();
const progress=p=>{const pr=proj(p);if(pr&&pr.status==='done')return 100;const ts=tasksOf(p);if(ts.length)return Math.round(ts.filter(isDone).length/ts.length*100);
 const ph=phasesOf(p);return ph.length?Math.round(ph.filter(isDone).length/ph.length*100):0};
const sum=(a,k)=>a.reduce((s,x)=>s+(x[k]||0),0);
const money=p=>{const b=of(M.budget,p),f=of(M.funding,p);const B=sum(b,'b'),C=sum(b,'c'),S=sum(b,'s'),PL=sum(f,'pl'),RC=sum(f,'rc');
 const exp=b.reduce((s,x)=>s+Math.max(x.c,x.s),0);return{B,C,S,PL,RC,exp,free:B-exp,toRaise:Math.max(0,B-PL),open:Math.max(0,PL-RC),lines:b.length,fund:f.length}};
const lastUpd=p=>M.updates.find(u=>u.p===p);
const isOpen=p=>p.status==='active'||p.status==='planned';
const needsAttn=p=>isOpen(p)&&p.health!=='ontrack';
const sev=r=>{const n={low:1,med:2,high:3};const s=r.kind==='issue'?n[r.im]*3:n[r.lk]*n[r.im];return s>=6?'high':s>=3?'med':'low'};
const me=()=>{const u=MH.user||{};return[u.email,u.displayName].filter(Boolean).map(s=>s.toLowerCase().trim())};
const mine=x=>{const w=x.who.toLowerCase().trim();return !!w&&me().includes(w)};
const myOpen=()=>M.tasks.filter(x=>!isDone(x)&&mine(x)&&(proj(x.p)||{}).status!=='done');
const expSoon=pm=>pm.status==='approved'&&pm.exp&&days(today(),pm.exp)<=30;
const showPermits=p=>p.kind==='capital'||of(M.permits,p.id).length>0||of(M.insp,p.id).length>0;

/* ---------- UI helpers ---------- */
const H1=x=>`<span role="heading" aria-level="1">${x}</span>`;
const tag=(tone,icon,label)=>`<span class="tag ${tone}">${icon?ms(icon):''}${esc(label)}</span>`;
const hTag=h=>tag(HT[h][0],HT[h][1],t('pj_h_'+h));
const sTag=s=>tag(ST[s][0],ST[s][1],t('pj_s_'+s));
const bar=(a,b,bad)=>`<div class="bar ${bad?'bad':''}"><i style="width:${b?Math.min(100,Math.max(0,a/b*100)):0}%"></i></div>`;
const CHIPS=(cur,keys,act,lbl)=>keys.map(k=>`<button class="chip st ${cur===k?'on':''}" data-act="${act}" data-v="${k}" aria-pressed="${cur===k}">${cur===k?ms('check'):''}${esc(lbl(k))}</button>`).join('');
const SEG=(cur,keys,act,lbl)=>`<div class="seg" role="group">${keys.map(k=>`<button class="st ${cur===k?'on':''}" data-act="${act}" data-v="${k}" aria-pressed="${cur===k}">${cur===k?ms('check'):''}${esc(lbl(k))}</button>`).join('')}</div>`;
const EV=(icon,tk,sk,btn='')=>MH.emptyView(icon,t(tk),sk?t(sk):'',btn?`<div style="margin-top:12px">${btn}</div>`:'');
const BTN=(act,ic,lk,data,cls='filled')=>`<button class="btn ${cls} has-icon st" data-act="${act}" ${dataAttrs(data||{})}>${ms(ic)}${t(lk)}</button>`;
const DESK=(act,ic,lk,data,show=true)=>canE()&&show?`<button class="btn filled has-icon st desk-only" data-act="${act}" ${dataAttrs(data||{})}>${ms(ic)}${t(lk)}</button>`:'';
const IB=(act,ic,lbl,data,cls='')=>`<button class="icon-btn st" data-act="${act}" ${dataAttrs(data||{})} aria-label="${esc(lbl)}" title="${esc(lbl)}">${ms(ic,cls)}</button>`;
const MINI=a=>`<div class="mini-stats">${a.map(([v,l])=>`<div><b class="num">${esc(v)}</b><span>${esc(l)}</span></div>`).join('')}</div>`;
const range=(a,b)=>a&&b?`${fD(a)} – ${fD(b)}`:a?t('pj_from',{d:fD(a)}):b?t('pj_by',{d:fD(b)}):'';
const lines=s=>esc(s).replace(/\n/g,'<br>');

/* ---------- list page ---------- */
function view(){const a=LD();
 const shell=b=>'<div class="pj_root">'+b+'</div>';
 if(a.status==='error'&&!a.data)return shell(deptHead(H1(t('mod_projects')),'go','departments')+MH.errorView(a.error,'pj_retry'));
 if(!a.data)return shell(deptHead(H1(t('mod_projects')),'go','departments')+MH.loadingView());
 sync();
 if(st.page==='project'&&proj(st.id))return shell(projectPage());
 if(st.page==='mine')return shell(minePage());
 st.page='list';return shell(listPage())}
function listPage(){const P=M.projects;const nMine=myOpen().length;
 const extra=`<div class="btn-row">${P.length?`<button class="btn tonal has-icon st" data-act="pj_mine">${ms('task_alt')}${t('pj_mytasks')}${nMine?` <span class="num">(${nMine})</span>`:''}</button>`:''}${DESK('pj_newproj','add','pj_new_project',null,P.length>0)}</div>`;
 let body;
 if(!P.length)body=EV('assignment','pj_e_proj','pj_e_proj_s',canE()?BTN('pj_newproj','add','pj_new_project'):'');
 else{const F={all:()=>true,active:p=>p.status==='active',planned:p=>p.status==='planned',onhold:p=>p.status==='onhold',done:p=>p.status==='done',attn:needsAttn};
  const order={active:0,planned:1,onhold:2,done:3};
  const list=P.filter(F[st.chip]||F.all).sort((a,b)=>(order[a.status]-order[b.status])||(a.name.localeCompare(b.name)));
  const dueWeek=M.tasks.filter(x=>!isDone(x)&&x.due&&x.due<new Date(+today()+7*DAYMS)&&(proj(x.p)||{}).status!=='done').length;
  body=MINI([[P.filter(p=>p.status==='active').length,t('pj_m_active')],[P.filter(needsAttn).length,t('pj_m_attn')],[dueWeek,t('pj_m_due')]])+
  `<div class="chips section" role="group" aria-label="${t('pj_filter')}" style="margin-top:12px">${CHIPS(st.chip,Object.keys(F),'pj_chip',k=>k==='all'?t('pj_c_all'):k==='attn'?t('pj_c_attn'):t('pj_s_'+k))}</div>
  <div class="pj_grid">${list.map(projCard).join('')||`<div class="empty">${t('pj_no_match')}</div>`}</div>`}
 return deptHead(H1(t('mod_projects')),'go','departments',extra)+body}
function projCard(p){const pc=progress(p.id),mn=money(p.id);const sub=[p.owner,p.sponsor].filter(Boolean).join(' · ');
 return`<button class="pj_card st" data-act="pj_open" data-id="${p.id}"><div class="pj_ctop"><span class="lead sq ter">${ms(KIND_IC[p.kind]||'folder')}</span><span class="grow"><h2 class="t-title-m pj_h">${esc(p.name)}</h2>${sub?`<div class="t-body-m muted pj_ell">${esc(sub)}</div>`:''}</span></div>
 <div class="pj_tags">${sTag(p.status)}${p.status!=='done'?hTag(p.health):''}</div>
 ${p.start||p.target?`<div class="meta">${ms('date_range')}<span class="num">${esc(range(p.start,p.target))}</span></div>`:''}
 ${mn.B?`<div class="meta">${ms('payments')}<span class="num">${esc(t('pj_spent_of',{a:fC(mn.S),b:fC(mn.B)}))}</span></div>`:''}
 ${bar(pc,100)}<div class="t-body-s muted num">${t('pj_pct',{n:pc})}</div></button>`}

/* ---------- my tasks (Google Tasks style: overdue, this week, later, no date) ---------- */
function minePage(){const L=myOpen().sort((a,b)=>(a.due||9e15)-(b.due||9e15));
 const hd=deptHead(H1(t('pj_mytasks')),'pj_back','');
 if(!L.length)return hd+EV('task_alt','pj_e_mine','pj_e_mine_s');
 const wk=new Date(+today()+7*DAYMS);
 const G=[['pj_g_over',x=>overdue(x)],['pj_g_week',x=>x.due&&x.due>=today()&&x.due<wk],['pj_g_later',x=>x.due&&x.due>=wk],['pj_g_nodate',x=>!x.due]];
 return hd+G.map(([k,f])=>{const g=L.filter(f);return g.length?`<section class="section"><div class="section-h"><h2 class="t-title-m pj_h">${t(k)}</h2></div><div class="list">${g.map(x=>taskRow(x,true)).join('')}</div></section>`:''}).join('')}

/* ---------- project page ---------- */
const TABS=p=>['overview','tasks','timeline','budget','risks','decisions','updates',...(showPermits(p)?['permits']:[])];
function projectPage(){const p=proj(st.id);if(!TABS(p).includes(st.tab))st.tab='overview';
 const cnt={tasks:tasksOf(p.id).filter(x=>!isDone(x)).length,risks:of(M.risks,p.id).filter(r=>r.status!=='closed').length,updates:of(M.updates,p.id).length,decisions:of(M.decisions,p.id).length};
 const extra=`<div class="btn-row">${canE()?`<button class="btn tonal has-icon st" data-act="pj_post">${ms('campaign')}${t('pj_post')}</button>`+IB('pj_editproj','edit',t('pj_edit_project'),{id:p.id}):''}</div>`;
 return deptHead(H1(esc(p.name)),'pj_back','',extra)+
 `<div class="pj_info"><div class="pj_tags">${sTag(p.status)}${p.status!=='done'?hTag(p.health):''}${tag('neutral',KIND_IC[p.kind],t('pj_k_'+p.kind))}</div></div>
 <div class="tabs" role="tablist">${TABS(p).map(k=>`<button class="tab st ${st.tab===k?'on':''}" role="tab" aria-selected="${st.tab===k}" data-act="pj_tab" data-v="${k}">${t('pj_t_'+k)}${cnt[k]?`<span class="count num">${cnt[k]}</span>`:''}</button>`).join('')}</div>`+
 ({overview:ovTab,tasks:tasksTab,timeline:tlTab,budget:budgetTab,risks:risksTab,decisions:decTab,updates:updTab,permits:permitTab}[st.tab])(p)}

function ovTab(p){const ts=tasksOf(p.id),pc=progress(p.id),mn=money(p.id),u=lastUpd(p.id);
 const nextM=phasesOf(p.id).filter(x=>x.kind==='milestone'&&!isDone(x)&&x.end).sort((a,b)=>a.end-b.end)[0];
 const od=ts.filter(overdue).length,iss=of(M.risks,p.id).filter(r=>r.kind==='issue'&&r.status!=='closed').length;
 const stale=p.status==='active'&&(!u||days(u.at,new Date())>7);
 return `${stale&&canE()?`<div class="phone-note pj_note">${ms('campaign')}<div class="t-body-m grow">${u?t('pj_stale',{n:days(u.at,new Date())}):t('pj_noupd')}</div></div>`:''}
 <div class="pj_ov">
 <div class="card outlined">${p.summary?`<p class="t-body-l pj_p">${lines(p.summary)}</p>`:''}
  ${kv('person',t('pj_f_owner'),esc(p.owner||'—'))}${kv('groups',t('pj_f_sponsor'),esc(p.sponsor||'—'))}${kv('date_range',t('pj_dates'),`<span class="num">${esc(range(p.start,p.target)||'—')}</span>`)}
  ${nextM?kv('flag',t('pj_next_ms'),`${esc(nextM.name)} · <span class="num">${esc(fD(nextM.end))}</span>`):''}</div>
 <div class="card outlined pj_stack"><div class="t-title-m">${t('pj_progress')}</div><div class="pj_big num">${t('pj_pct',{n:pc})}</div>${bar(pc,100)}
  <div class="t-body-m muted num">${t('pj_tasks_done',{a:ts.filter(isDone).length,b:ts.length})}</div>
  ${od?`<button class="pj_link st" data-act="pj_tab" data-v="tasks">${tag('bad','event_busy',t('pj_overdue_n',{n:od}))}</button>`:''}
  ${iss?`<button class="pj_link st" data-act="pj_tab" data-v="risks">${tag('warn','report',t('pj_issues_n',{n:iss}))}</button>`:''}</div>
 ${mn.lines?`<div class="card outlined pj_stack"><div class="t-title-m">${t('pj_spent_sofar')}</div><div class="pj_big num">${esc(fC(mn.S))}</div>${bar(mn.S,mn.B,mn.exp>mn.B)}<div class="t-body-m muted num">${esc(t('pj_of_budget',{b:fC(mn.B)}))}</div>${mn.fund?`<div class="t-body-m muted num">${esc(t('pj_raised',{a:fC(mn.RC),b:fC(mn.PL)}))}</div>`:''}</div>`:''}
 <div class="card outlined pj_stack"><div class="t-title-m">${t('pj_latest')}</div>${u?updBody(u):`<div class="t-body-m muted">${t('pj_e_upd_s')}</div>`}</div>
 </div>`}

/* tasks */
function taskRow(x,showProj){const ck=checksOf(x.id);const dn=isDone(x);const p=proj(x.p);
 const sub=[showProj&&p?p.name:'',x.who,x.due?t('pj_due',{d:fDs(x.due)}):'',ck.length?t('pj_ck_n',{a:ck.filter(c=>c.done).length,b:ck.length}):''].filter(Boolean).join(' · ');
 const tg=overdue(x)?tag('bad','',t('pj_late')):x.status==='blocked'?tag('warn','block',t('pj_ts_blocked')):x.status==='doing'?tag('ok','',t('pj_ts_doing')):x.prio==='high'&&!dn?tag('neutral','priority_high',t('pj_pr_high')):'';
 return`<div class="li pj_trow ${dn?'pj_done':''}">${canE()?`<button class="pj_cbw st" data-act="pj_tick" data-id="${x.id}" role="checkbox" aria-checked="${dn}" aria-label="${esc(dn?t('pj_reopen'):t('pj_markdone'))}"><span class="cb ${dn?'on':''}">${dn?ms('check'):''}</span></button>`:`<span class="pj_cbw"><span class="cb ${dn?'on':''}">${dn?ms('check'):''}</span></span>`}
 <button class="grow pj_tbtn st" data-act="pj_task" data-id="${x.id}"><div class="t-body-l pj_ttl">${esc(x.title)}</div>${sub?`<div class="t-body-m muted num">${esc(sub)}</div>`:''}</button>${tg}</div>`}
function tasksTab(p){const all=tasksOf(p.id);
 const tool=`<div class="pj_tool">${SEG(st.tview,['list','board'],'pj_tview',k=>t('pj_v_'+k))}${DESK('pj_newtask','add_task','pj_new_task',null,all.length>0)}</div>`;
 if(!all.length)return tool+EV('add_task','pj_e_tasks','pj_e_tasks_s',canE()?BTN('pj_newtask','add_task','pj_new_task'):'');
 const F={all:()=>true,mine,late:overdue,open:x=>!isDone(x)};
 const L=all.filter(F[st.tchip]||F.all);
 const chips=`<div class="chips" role="group" aria-label="${t('pj_filter')}">${CHIPS(st.tchip,Object.keys(F),'pj_tchip',k=>t('pj_tc_'+k))}</div>`;
 if(st.tview==='board')return tool+chips+board(L);
 const ph=phasesOf(p.id);const groups=[...ph.map(x=>[x.name,L.filter(k=>k.ph===x.id),x]),[t('pj_nophase'),L.filter(k=>!k.ph||!ph.some(x=>x.id===k.ph)),null]].filter(g=>g[1].length);
 if(!groups.length)return tool+chips+`<div class="empty">${t('pj_no_match')}</div>`;
 const sortT=a=>a.slice().sort((x,y)=>(isDone(x)-isDone(y))||((x.due||9e15)-(y.due||9e15)));
 return tool+chips+groups.map(([n,g,phx])=>`<section class="section pj_sec"><div class="section-h"><h2 class="t-title-s pj_h">${esc(n)}${phx&&phx.kind==='milestone'?' '+ms('flag','pj_sm'):''}</h2><span class="t-label-m muted num">${t('pj_ck_n',{a:g.filter(isDone).length,b:g.length})}</span></div><div class="list">${sortT(g).map(x=>taskRow(x)).join('')}</div></section>`).join('')}
function board(L){const cols=TSTAT;const ed=canE();
 return`<div class="pj_board" role="list">${cols.map((c,i)=>{const g=L.filter(x=>x.status===c);
  return`<section class="pj_col" data-pjcol="${c}" role="listitem" aria-label="${esc(t('pj_ts_'+c))}"><div class="pj_colh"><span class="t-title-s">${t('pj_ts_'+c)}</span><span class="t-label-m muted num">${g.length}</span></div>
  ${g.map(x=>`<div class="pj_tcard" ${ed?`draggable="true" data-pjdrag="${x.id}"`:''}><button class="pj_tbtn st" data-act="pj_task" data-id="${x.id}"><div class="t-body-m pj_ttl">${esc(x.title)}</div><div class="t-body-s muted num">${esc([x.who,x.due?fDs(x.due):''].filter(Boolean).join(' · '))}</div>${overdue(x)?tag('bad','',t('pj_late')):''}</button>
   ${ed?`<div class="pj_mv">${i>0?IB('pj_move','arrow_back',t('pj_moveto',{s:t('pj_ts_'+cols[i-1])}),{id:x.id,v:cols[i-1]},'flip'):'<span></span>'}${i<cols.length-1?IB('pj_move','arrow_forward',t('pj_moveto',{s:t('pj_ts_'+cols[i+1])}),{id:x.id,v:cols[i+1]},'flip'):''}</div>`:''}</div>`).join('')||`<div class="t-body-s muted pj_colempty">${t('pj_col_empty')}</div>`}</section>`}).join('')}</div>`}

/* timeline (CSS only) */
function tlTab(p){const ph=phasesOf(p.id);
 const tool=`<div class="pj_tool"><span class="t-body-m muted">${t('pj_tl_hint')}</span>${DESK('pj_newphase','add','pj_new_phase',null,ph.length>0)}</div>`;
 if(!ph.length)return tool+EV('view_timeline','pj_e_phase','pj_e_phase_s',canE()?BTN('pj_newphase','add','pj_new_phase'):'');
 const dated=ph.filter(x=>x.end||x.start);const ds=[p.start,p.target,...dated.flatMap(x=>[x.start,x.end])].filter(Boolean);
 let chart='';
 if(ds.length){const lo=new Date(Math.min(...ds)),hi=new Date(Math.max(...ds));const a=new Date(lo.getFullYear(),lo.getMonth(),1),b=new Date(hi.getFullYear(),hi.getMonth()+1,1);
  const span=b-a||DAYMS;const X=d=>Math.max(0,Math.min(100,(d-a)/span*100));
  const months=[];for(let d=new Date(a);d<b;d=new Date(d.getFullYear(),d.getMonth()+1,1))months.push(d);
  const step=Math.ceil(months.length/12);
  const labels=months.map((m,i)=>i%step===0?`<span class="pj_ml t-label-m muted" style="inset-inline-start:${X(m)}%">${esc(fMonY(m))}</span>`:'').join('');
  const grid=months.map(m=>`<i class="pj_gl" style="inset-inline-start:${X(m)}%"></i>`).join('');
  const now=new Date();const todayL=now>=a&&now<=b?`<i class="pj_today" style="inset-inline-start:${X(now)}%" title="${esc(t('pj_today'))}"></i>`:'';
  const rows=dated.map(x=>{const lbl=`${esc(x.name)}`;let mark;
   if(x.kind==='milestone'||!x.start||!x.end){const d=x.end||x.start;mark=`<button class="pj_dia st ${x.status}" style="inset-inline-start:calc(${X(d)}% - 8px)" data-act="pj_phase" data-id="${x.id}" aria-label="${esc(x.name+' · '+fD(d))}" title="${esc(x.name+' · '+fD(d))}"></button>`}
   else mark=`<button class="pj_bar st ${x.status}" style="inset-inline-start:${X(x.start)}%;width:max(6px,${X(x.end)-X(x.start)}%)" data-act="pj_phase" data-id="${x.id}" aria-label="${esc(x.name+' · '+range(x.start,x.end))}" title="${esc(x.name+' · '+range(x.start,x.end))}"></button>`;
   return`<div class="pj_tlrow"><div class="pj_tll t-body-m">${x.kind==='milestone'?ms('flag','pj_sm'):''}${lbl}</div><div class="pj_tlt">${mark}</div></div>`}).join('');
  chart=`<div class="pj_tl" role="img" aria-label="${esc(t('pj_t_timeline'))}"><div class="pj_tlin"><div class="pj_ovl" aria-hidden="true"><div class="pj_full">${grid}${todayL}</div></div><div class="pj_tlrow pj_tlhead"><div class="pj_tll"></div><div class="pj_tlt">${labels}</div></div>${rows}</div></div>
  <div class="pj_legend t-body-s muted">${['todo','doing','done'].map(s=>`<span><i class="pj_sw ${s}"></i>${t('pj_ps_'+s)}</span>`).join('')}<span><i class="pj_sw today"></i>${t('pj_today')}</span></div>`}
 const listH=`<section class="section"><div class="section-h"><h2 class="t-title-m pj_h">${t('pj_phases_ms')}</h2></div><div class="list">${ph.map(x=>`<button class="li st" data-act="pj_phase" data-id="${x.id}"><span class="lead sq ${x.status==='done'?'ter':x.status==='doing'?'pri':'lo'}">${ms(x.kind==='milestone'?'flag':x.status==='done'?'check':'timeline')}</span><span class="grow"><div class="t-body-l">${esc(x.name)}</div><div class="t-body-m muted num">${esc(x.kind==='milestone'?(x.end?t('pj_due',{d:fD(x.end)}):t('pj_nodate')):(range(x.start,x.end)||t('pj_nodate')))}</div></span>${tag(x.status==='done'?'info':x.status==='doing'?'ok':'neutral','',t('pj_ps_'+x.status))}</button>`).join('')}</div></section>`;
 return tool+(chart||`<div class="phone-note pj_note">${ms('info')}<div class="t-body-m">${t('pj_tl_nodates')}</div></div>`)+listH}

/* budget and funding */
function budgetTab(p){const mn=money(p.id),b=of(M.budget,p.id),f=of(M.funding,p.id);
 const tool=`<div class="pj_tool"><span class="t-body-m muted">${t('pj_fin_note')}</span>${DESK('pj_newbudget','add','pj_add_budget',null,b.length>0)}</div>`;
 const tiles=`<div class="pj_tiles">${[['pj_b_budget',mn.B],['pj_b_committed',mn.C],['pj_b_spent',mn.S],['pj_b_free',mn.free]].map(([k,v])=>`<div class="stat ${k==='pj_b_free'&&v<0?'alert':''}"><span class="t-label-l">${t(k)}</span><span class="v num">${esc(fC(v))}</span></div>`).join('')}</div>`;
 const rows=b.length?`<div class="list">${b.map(x=>{const over=Math.max(x.c,x.s)>x.b;return`<button class="li st" data-act="pj_budget" data-id="${x.id}"><span class="grow"><div class="t-body-l">${esc(x.cat)}</div><div class="t-body-m muted num">${esc(t('pj_cs',{c:fC(x.c),s:fC(x.s)}))}</div>${bar(x.s,x.b,over)}</span><span class="pj_amt"><span class="t-body-l num">${esc(fC(x.b))}</span>${over?tag('bad','',t('pj_over')):''}</span></button>`}).join('')}</div>`:EV('payments','pj_e_budget','pj_e_budget_s',canE()?BTN('pj_newbudget','add','pj_add_budget'):'');
 const ftiles=`<div class="pj_tiles">${[['pj_f_pledged',mn.PL],['pj_f_received',mn.RC],['pj_f_toraise',mn.toRaise],['pj_f_openpl',mn.open]].map(([k,v])=>`<div class="stat"><span class="t-label-l">${t(k)}</span><span class="v num">${esc(fC(v))}</span></div>`).join('')}</div>`;
 const frows=f.length?`<div class="list">${f.map(x=>`<button class="li st" data-act="pj_fund" data-id="${x.id}"><span class="lead sq lo">${ms(x.kind==='campaign'?'volunteer_activism':x.kind==='grant'?'workspace_premium':x.kind==='loan'?'account_balance':x.kind==='reserves'?'savings':'payments')}</span><span class="grow"><div class="t-body-l">${esc(x.src)}</div><div class="t-body-m muted">${esc([t('pj_fk_'+x.kind),x.camp?t('pj_campaign_is',{n:x.camp}):''].filter(Boolean).join(' · '))}</div>${bar(x.rc,x.pl)}</span><span class="t-body-m num pj_amt">${esc(t('pj_of',{a:fC(x.rc),b:fC(x.pl)}))}</span></button>`).join('')}</div>`:`<div class="empty">${t('pj_e_fund')}</div>`;
 return tool+(b.length?tiles:'')+`<section class="section"><div class="section-h"><h2 class="t-title-m pj_h">${t('pj_costs')}</h2></div>${rows}</section>
 <section class="section"><div class="section-h"><h2 class="t-title-m pj_h">${t('pj_funding')}</h2>${canE()?`<button class="btn text has-icon st" data-act="pj_newfund">${ms('add')}${t('pj_add')}</button>`:''}</div>${f.length?ftiles:''}${frows}</section>`}

/* risks, decisions */
function risksTab(p){const R=of(M.risks,p.id);const tool=`<div class="pj_tool"><span class="t-body-m muted">${t('pj_risk_hint')}</span>${DESK('pj_newrisk','add','pj_add_risk',null,R.length>0)}</div>`;
 if(!R.length)return tool+EV('shield','pj_e_risk','pj_e_risk_s',canE()?BTN('pj_newrisk','add','pj_add_risk'):'');
 const rank={high:0,med:1,low:2};const open=R.filter(r=>r.status!=='closed').sort((a,b)=>rank[sev(a)]-rank[sev(b)]),closed=R.filter(r=>r.status==='closed');
 const row=r=>{const s=sev(r);return`<button class="li st" data-act="pj_risk" data-id="${r.id}"><span class="lead sq ${s==='high'?'hi':s==='med'?'md':'lo'}">${ms(r.kind==='issue'?'report':'warning')}</span><span class="grow"><div class="t-body-l">${esc(r.title)}</div><div class="t-body-m muted num">${esc([t('pj_rk_'+r.kind),r.owner,r.rev?t('pj_review_by',{d:fDs(r.rev)}):''].filter(Boolean).join(' · '))}</div></span>${r.status==='closed'?'':tag(s==='high'?'bad':s==='med'?'warn':'neutral','',t('pj_sev_'+s))}</button>`};
 return tool+(open.length?`<div class="list">${open.map(row).join('')}</div>`:`<div class="empty">${t('pj_no_open_risk')}</div>`)+(closed.length?`<section class="section"><div class="section-h"><h2 class="t-title-s pj_h muted">${t('pj_rs_closed')}</h2></div><div class="list">${closed.map(row).join('')}</div></section>`:'')}
function decTab(p){const D=of(M.decisions,p.id);const tool=`<div class="pj_tool"><span class="t-body-m muted">${t('pj_dec_hint')}</span>${DESK('pj_newdec','add','pj_add_dec',null,D.length>0)}</div>`;
 if(!D.length)return tool+EV('gavel','pj_e_dec','pj_e_dec_s',canE()?BTN('pj_newdec','add','pj_add_dec'):'');
 return tool+`<div class="list">${D.map(x=>`<button class="li st" data-act="pj_dec" data-id="${x.id}">${x.on?`<span class="datebox"><b class="num">${x.on.getDate()}</b><small>${MH.fMon(x.on)}</small></span>`:''}<span class="grow"><div class="t-body-l">${esc(x.title)}</div><div class="t-body-m muted">${esc([x.by,x.on?fD(x.on):''].filter(Boolean).join(' · '))}</div></span></button>`).join('')}</div>`}

/* status updates */
function updBody(u){return`<div class="pj_uhead">${hTag(u.health)}<span class="t-body-s muted num">${esc([fD(u.at),u.who].filter(Boolean).join(' · '))}</span></div><p class="t-body-l pj_p">${lines(u.summary)}</p>
 ${u.next?`<div class="t-label-l muted">${t('pj_u_next')}</div><p class="t-body-m pj_p">${lines(u.next)}</p>`:''}${u.blk?`<div class="t-label-l muted">${t('pj_u_blk')}</div><p class="t-body-m pj_p">${lines(u.blk)}</p>`:''}`}
function updTab(p){const U=of(M.updates,p.id);
 if(!U.length)return EV('campaign','pj_e_upd','pj_e_upd_s');
 return`<div class="pj_feed">${U.map(u=>`<article class="card outlined pj_stack">${updBody(u)}${canM()?`<div class="btn-row pj_end"><button class="btn text st" data-act="pj_delupd" data-id="${u.id}">${t('pj_delete')}</button></div>`:''}</article>`).join('')}</div>`}

/* permits and inspections */
function permitTab(p){const PM=of(M.permits,p.id),IN=of(M.insp,p.id);
 const tool=`<div class="pj_tool"><span class="t-body-m muted">${t('pj_permit_hint')}</span>${DESK('pj_newpermit','add','pj_add_permit',null,PM.length>0)}</div>`;
 const tone={needed:'neutral',preparing:'neutral',submitted:'warn',approved:'info',denied:'bad',expired:'bad'};
 const prow=x=>`<button class="li st" data-act="pj_permit" data-id="${x.id}"><span class="lead sq lo">${ms('description')}</span><span class="grow"><div class="t-body-l">${esc(x.type)}</div><div class="t-body-m muted num">${esc([x.agency,x.ref,x.sub?t('pj_sub_on',{d:fDs(x.sub)}):'',x.app?t('pj_app_on',{d:fDs(x.app)}):'',x.exp?t('pj_exp_on',{d:fD(x.exp)}):''].filter(Boolean).join(' · '))}</div></span>${expSoon(x)?tag('warn','schedule',t('pj_exp_soon')):tag(tone[x.status],'',t('pj_pm_'+x.status))}</button>`;
 const itone={scheduled:'neutral',passed:'info',failed:'bad',cancelled:'neutral'};
 const irow=x=>{const pm=PM.find(y=>y.id===x.permit);return`<button class="li st" data-act="pj_insp" data-id="${x.id}">${x.on?`<span class="datebox"><b class="num">${x.on.getDate()}</b><small>${MH.fMon(x.on)}</small></span>`:`<span class="lead sq lo">${ms('fact_check')}</span>`}<span class="grow"><div class="t-body-l">${esc(x.type)}</div><div class="t-body-m muted">${esc([pm?pm.type:'',x.who].filter(Boolean).join(' · '))}</div></span>${tag(itone[x.result],'',t('pj_ir_'+x.result))}</button>`};
 return tool+(PM.length?`<div class="list">${PM.map(prow).join('')}</div>`:EV('description','pj_e_permit','pj_e_permit_s',canE()?BTN('pj_newpermit','add','pj_add_permit'):''))+
 `<section class="section"><div class="section-h"><h2 class="t-title-m pj_h">${t('pj_inspections')}</h2>${canE()?`<button class="btn text has-icon st" data-act="pj_newinsp">${ms('add')}${t('pj_add')}</button>`:''}</div>${IN.length?`<div class="list">${IN.map(irow).join('')}</div>`:`<div class="empty">${t('pj_e_insp')}</div>`}</section>`}

/* ---------- forms (one renderer for every dialog) ---------- */
const help=e=>e?`<span class="help">${esc(e)}</span>`:'';
function field(fd,errs){const k=fd.k,v=st.f[k]??'',err=errs[k],id='pj_f_'+k,lbl=esc(t(fd.l));const dis=fd.dis?'disabled':'';
 if(fd.type==='seg')return`<div><div class="t-label-l pj_flbl">${lbl}</div><div class="seg full" role="group" aria-label="${lbl}">${fd.opts.map(([o,ol])=>`<button type="button" class="st ${v===o?'on':''}" aria-pressed="${v===o}" data-act="pj_fseg" data-g="${k}" data-k="${o}">${v===o?ms('check'):''}${esc(ol)}</button>`).join('')}</div>${fd.help?`<div class="t-body-s muted pj_fhelp">${esc(t(fd.help))}</div>`:''}</div>`;
 if(fd.type==='switch')return`<div class="switch-row"><div><div class="t-body-l">${lbl}</div>${fd.help?`<div class="t-body-m muted">${esc(fd.helpText||t(fd.help))}</div>`:''}</div><button type="button" class="switch ${v?'on':''}" data-act="pj_fsw" data-g="${k}" role="switch" aria-checked="${!!v}" aria-label="${lbl}"></button></div>`;
 if(fd.type==='select')return`<label class="tf ${err?'err':''}"><select id="${id}" ${dis}>${fd.opts.map(([o,ol])=>`<option value="${esc(o)}" ${String(v)===String(o)?'selected':''}>${esc(ol)}</option>`).join('')}</select><span class="lbl">${lbl}</span>${ms('arrow_drop_down','trail')}${help(err||(fd.help&&t(fd.help)))}</label>`;
 if(fd.type==='textarea')return`<label class="tf ${err?'err':''}"><textarea id="${id}" maxlength="${fd.max||2000}" ${dis}>${esc(v)}</textarea><span class="lbl">${lbl}</span>${help(err||(fd.help&&t(fd.help)))}</label>`;
 const type=fd.type==='date'?'date':'text';const dl=fd.list?`list="${id}_dl"`:'';
 return`<label class="tf ${err?'err':''}"><input id="${id}" type="${type}" value="${esc(v)}" ${fd.type==='money'?'inputmode="decimal" placeholder="0.00"':''} maxlength="${fd.max||200}" ${dl} ${fd.auto?'data-autofocus':''} ${dis}><span class="lbl">${lbl}</span>${help(err||(fd.help&&t(fd.help)))}</label>${fd.list?`<datalist id="${id}_dl">${fd.list.map(x=>`<option value="${esc(t(x))}">`).join('')}</datalist>`:''}${fd.after||''}`}
function formDlg(title,fields,primary,act,data,errs={},opt={}){st.redraw=()=>formDlg(title,fields,primary,act,data,st.errs||{},opt);st.errs=errs;
 const fs=(typeof fields==='function'?fields():fields).filter(f=>!f.show||f.show(st.f));
 const del=opt.del&&canM()?`<button class="btn text st pj_del" data-act="pj_askdel" ${dataAttrs(opt.del)}>${t('pj_delete')}</button>`:'';
 openDlg(head(esc(title))+`<div class="dlg-body"><div class="form pj_form">${opt.top||''}${fs.map(f=>field(f,errs)).join('')}${typeof opt.bottom==='function'?opt.bottom():opt.bottom||''}</div></div>
 <div class="dlg-foot">${del}<button class="btn text st" data-act="closeDlg">${t('pj_cancel')}</button><button class="btn filled st" data-act="${act}" ${dataAttrs(data||{})}>${esc(primary)}</button></div>`)}
const O=(keys,pre)=>keys.map(k=>[k,t(pre+k)]);
const val=k=>String(st.f[k]??'').trim();
const orNull=k=>val(k)||null;
const centsOf=k=>{const s=val(k).replace(/[$,\s]/g,'');if(!s)return 0;if(!/^\d+(\.\d{1,2})?$/.test(s))return NaN;return Math.round(parseFloat(s)*100)};
const moneyErr=(k,e)=>{const c=centsOf(k);if(Number.isNaN(c))e[k]=t('pj_e_money');else if(c>2e9)e[k]=t('pj_e_money_max')};
const dateOk=k=>!val(k)||!!pISO(val(k));
const c2s=c=>c?String((c/100).toFixed(2)).replace(/\.00$/,''):'';

/* ---------- writes ---------- */
async function run(op,vars,el,success,o={}){if(el){el.disabled=true;el.setAttribute('aria-busy','true')}
 try{const r=await MH.db.m(op,vars);if(o.more)await o.more(r);await reload();if(success)snack(success,o.icon||'check_circle');if(o.close)closeDlg();else if(o.redraw&&st.redraw)st.redraw();render();return r||true}
 catch(e){snack(e.message||t('pj_err'),'error');try{await reload();render()}catch(x){}return null}
 finally{if(el&&el.isConnected){el.disabled=false;el.removeAttribute('aria-busy')}}}
const setStatus=(x,s,el,msg)=>s==='done'?run('PjCompleteTask',{id:x.id},el,msg||t('pj_done_ok'),{icon:'task_alt',redraw:true}):run('PjSetTaskStatus',{id:x.id,status:s},el,msg||t('pj_moved',{s:t('pj_ts_'+s)}),{redraw:true});

/* project form */
function projFields(isNew){const tplOK=isNew&&TPL[st.f.kind];return[
 {k:'name',l:'pj_f_name',auto:1,max:120},
 {k:'kind',type:'seg',l:'pj_f_kind',opts:O(KINDS,'pj_k_'),help:'pj_f_kind_h'},
 ...(tplOK?[{k:'tpl',type:'switch',l:'pj_f_tpl',help:'x',helpText:TPL[st.f.kind].map(x=>t(x)).join(' → ')}]:[]),
 {k:'status',type:'select',l:'pj_f_status',opts:O(STATUSES,'pj_s_')},
 {k:'owner',l:'pj_f_owner',help:'pj_f_owner_h',max:120},
 {k:'sponsor',l:'pj_f_sponsor',help:'pj_f_sponsor_h',max:120},
 {k:'startOn',type:'date',l:'pj_f_start'},{k:'targetOn',type:'date',l:'pj_f_target'},
 {k:'summary',type:'textarea',l:'pj_f_summary',help:'pj_f_summary_h'}]}
function projDlg(id,errs){const p=id?proj(id):null;
 if(!errs){const u=MH.user||{};st.f=p?{name:p.name,kind:p.kind,status:p.status,owner:p.owner,sponsor:p.sponsor,startOn:p.start?iso(p.start):'',targetOn:p.target?iso(p.target):'',summary:p.summary}:{name:'',kind:'capital',tpl:true,status:'planned',owner:u.displayName||u.email||'',sponsor:'',startOn:'',targetOn:'',summary:''}}
 const draw=e=>formDlg(p?t('pj_edit_project'):t('pj_new_project'),()=>projFields(!p),p?t('pj_save'):t('pj_create'),'pj_saveproj',{id:id||''},e||{},{del:p?{kind:'project',id}:null});
 draw(errs)}
function projErrs(){const e={};if(val('name').length<3)e.name=t('pj_e_name');
 if(!dateOk('startOn'))e.startOn=t('pj_e_date');if(!dateOk('targetOn'))e.targetOn=t('pj_e_date');
 if(!e.startOn&&!e.targetOn&&val('startOn')&&val('targetOn')&&val('targetOn')<val('startOn'))e.targetOn=t('pj_e_after');return e}

/* task form */
function taskFields(x,global){const p=global?null:proj(x?x.p:st.id);const pid=global?st.f.project:p&&p.id;
 return[...(global?[{k:'project',type:'select',l:'pj_f_project',opts:[['',t('pj_choose')],...M.projects.filter(p=>p.status!=='done').map(p=>[p.id,p.name])]}]:[]),
 {k:'title',l:'pj_f_title',auto:1,max:160},
 {k:'phaseId',type:'select',l:'pj_f_phase',opts:[['',t('pj_nophase')],...(pid?phasesOf(pid).map(h=>[h.id,h.name]):[])]},
 {k:'status',type:'select',l:'pj_f_tstatus',opts:O(x?TSTAT:TSTAT.slice(0,3),'pj_ts_')},
 {k:'assignee',l:'pj_f_assignee',help:'pj_f_assignee_h',max:120,after:`<div class="pj_meb"><button type="button" class="btn text has-icon st" data-act="pj_assignme">${ms('person')}${t('pj_assign_me')}</button></div>`},
 {k:'dueOn',type:'date',l:'pj_f_due'},
 {k:'priority',type:'seg',l:'pj_f_prio',opts:O(PRIO,'pj_pr_')},
 {k:'notes',type:'textarea',l:'pj_f_notes'}]}
function checklistHtml(x){if(!x)return'';const ck=checksOf(x.id);const ed=canE();
 return`<div class="pj_ckbox"><div class="t-title-s">${t('pj_checklist')} <span class="muted num">${ck.length?t('pj_ck_n',{a:ck.filter(c=>c.done).length,b:ck.length}):''}</span></div>
 ${ck.map(c=>`<div class="pj_ckrow">${ed?`<button type="button" class="check-row st ${c.done?'done':''}" data-act="pj_ck" data-id="${c.id}" role="checkbox" aria-checked="${c.done}"><span class="cb ${c.done?'on':''}">${c.done?ms('check'):''}</span><span class="lbl">${esc(c.text)}</span></button>${IB('pj_ckdel','close',t('pj_ck_remove',{n:c.text}),{id:c.id})}`:`<div class="check-row ${c.done?'done':''}"><span class="cb ${c.done?'on':''}">${c.done?ms('check'):''}</span><span class="lbl">${esc(c.text)}</span></div>`}</div>`).join('')}
 ${ed?`<div class="pj_ckadd"><label class="tf"><input id="pj_f_ck" maxlength="200" value="${esc(st.f.ck||'')}"><span class="lbl">${t('pj_ck_new')}</span></label><button type="button" class="btn tonal st" data-act="pj_ckadd" data-id="${x.id}">${t('pj_add')}</button></div>`:''}</div>`}
function taskDlg(id,errs,global){const x=id?task(id):null;
 if(!errs)st.f=x?{title:x.title,phaseId:x.ph,status:x.status,assignee:x.who,dueOn:x.due?iso(x.due):'',priority:x.prio,notes:x.notes,ck:''}:{project:global?'':st.id,title:'',phaseId:'',status:'todo',assignee:'',dueOn:'',priority:'normal',notes:'',ck:''};
 st.taskCtx={id:id||'',global:!!global};
 if(!canE()&&x){st.redraw=null;const p=proj(x.p);openDlg(head(esc(x.title))+`<div class="dlg-body">${kv('folder',t('pj_f_project'),esc(p?p.name:''))}${kv('flag',t('pj_f_tstatus'),esc(t('pj_ts_'+x.status)))}${kv('person',t('pj_f_assignee'),esc(x.who||'—'))}${kv('event',t('pj_f_due'),esc(x.due?fD(x.due):'—'))}${x.notes?kv('notes',t('pj_f_notes'),lines(x.notes)):''}${checklistHtml(x)}</div><div class="dlg-foot"><button class="btn filled st" data-act="closeDlg">${t('pj_close')}</button></div>`);return}
 formDlg(x?t('pj_edit_task'):t('pj_new_task'),()=>taskFields(x,global&&!x),x?t('pj_save'):t('pj_create'),'pj_savetask',{id:id||''},errs||{},{del:x?{kind:'task',id}:null,bottom:()=>checklistHtml(task(id))})}

/* generic child forms */
const CF={
 phase:{list:()=>M.phases,title:i=>i?'pj_edit_phase':'pj_new_phase',
  init:x=>x?{name:x.name,kind:x.kind,status:x.status,startOn:x.start?iso(x.start):'',endOn:x.end?iso(x.end):''}:{name:'',kind:'phase',status:'todo',startOn:'',endOn:''},
  fields:()=>[{k:'name',l:'pj_f_pname',auto:1,max:80},{k:'kind',type:'seg',l:'pj_f_pkind',opts:O(['phase','milestone'],'pj_pk_')},
   {k:'startOn',type:'date',l:'pj_f_start',show:f=>f.kind==='phase'},{k:'endOn',type:'date',l:'pj_f_end',show:f=>f.kind==='phase'},{k:'endOn',type:'date',l:'pj_f_msdate',show:f=>f.kind==='milestone'},
   {k:'status',type:'select',l:'pj_f_pstatus',opts:O(['todo','doing','done'],'pj_ps_')}],
  errs:()=>{const e={};if(!val('name'))e.name=t('pj_e_pname');if(!dateOk('startOn'))e.startOn=t('pj_e_date');if(!dateOk('endOn'))e.endOn=t('pj_e_date');
   if(st.f.kind==='phase'&&!e.startOn&&!e.endOn&&val('startOn')&&val('endOn')&&val('endOn')<val('startOn'))e.endOn=t('pj_e_after');return e},
  vars:(x)=>({name:val('name'),kind:st.f.kind,status:st.f.status,startOn:st.f.kind==='phase'?orNull('startOn'):null,endOn:orNull('endOn'),sort:x?x.sort:Math.min(999,phasesOf(st.id).reduce((m,h)=>Math.max(m,h.sort),0)+1)}),
  ops:['PjAddPhase','PjUpdatePhase','PjDeletePhase'],msg:['pj_ok_phase','pj_ok_saved']},
 budget:{list:()=>M.budget,title:i=>i?'pj_edit_budget':'pj_add_budget',
  init:x=>x?{category:x.cat,budget:c2s(x.b),committed:c2s(x.c),spent:c2s(x.s),note:x.note}:{category:'',budget:'',committed:'',spent:'',note:''},
  fields:x=>[{k:'category',l:'pj_f_cat',auto:1,max:80,list:BUDGET_CATS},{k:'budget',type:'money',l:'pj_b_budget',dis:!!x&&!canM(),help:x&&!canM()?'pj_f_budget_lock':'pj_f_budget_h'},
   {k:'committed',type:'money',l:'pj_b_committed',help:'pj_f_committed_h'},{k:'spent',type:'money',l:'pj_b_spent',help:'pj_f_spent_h'},{k:'note',type:'textarea',l:'pj_f_note',max:500}],
  errs:()=>{const e={};if(val('category').length<2)e.category=t('pj_e_cat');['budget','committed','spent'].forEach(k=>moneyErr(k,e));return e},
  vars:x=>x?{category:val('category'),committedCents:centsOf('committed'),spentCents:centsOf('spent'),note:orNull('note')}:{category:val('category'),budgetCents:centsOf('budget'),committedCents:centsOf('committed'),spentCents:centsOf('spent'),note:orNull('note')},
  after:async x=>{if(x&&canM()&&centsOf('budget')!==x.b)await MH.db.m('PjSetBudgetAmount',{id:x.id,budgetCents:centsOf('budget')})},
  ops:['PjAddBudgetLine','PjUpdateBudgetLine','PjDeleteBudgetLine'],msg:['pj_ok_budget','pj_ok_saved']},
 fund:{list:()=>M.funding,title:i=>i?'pj_edit_fund':'pj_add_fund',
  init:x=>x?{source:x.src,kind:x.kind,pledged:c2s(x.pl),received:c2s(x.rc),camp:x.camp,note:x.note}:{source:'',kind:'campaign',pledged:'',received:'',camp:'',note:''},
  fields:()=>[{k:'source',l:'pj_f_source',auto:1,max:120,help:'pj_f_source_h'},{k:'kind',type:'select',l:'pj_f_fkind',opts:O(FUND,'pj_fk_')},
   {k:'pledged',type:'money',l:'pj_f_pledged'},{k:'received',type:'money',l:'pj_f_received'},{k:'camp',l:'pj_f_camp',max:120,help:'pj_f_camp_h'},{k:'note',type:'textarea',l:'pj_f_note',max:500}],
  errs:()=>{const e={};if(val('source').length<2)e.source=t('pj_e_source');['pledged','received'].forEach(k=>moneyErr(k,e));return e},
  vars:()=>({source:val('source'),kind:st.f.kind,pledgedCents:centsOf('pledged'),receivedCents:centsOf('received'),campaignName:orNull('camp'),note:orNull('note')}),
  ops:['PjAddFunding','PjUpdateFunding','PjDeleteFunding'],msg:['pj_ok_fund','pj_ok_saved']},
 risk:{list:()=>M.risks,title:i=>i?'pj_edit_risk':'pj_add_risk',
  init:x=>x?{kind:x.kind,title:x.title,lk:x.lk,im:x.im,status:x.status,owner:x.owner,resp:x.resp,rev:x.rev?iso(x.rev):''}:{kind:'risk',title:'',lk:'med',im:'med',status:'open',owner:'',resp:'',rev:''},
  fields:()=>[{k:'kind',type:'seg',l:'pj_f_rkind',opts:O(['risk','issue'],'pj_rk_'),help:'pj_f_rkind_h'},{k:'title',l:'pj_f_rtitle',auto:1,max:160},
   {k:'lk',type:'select',l:'pj_f_lk',opts:O(LMH,'pj_l_'),show:f=>f.kind==='risk'},{k:'im',type:'select',l:'pj_f_im',opts:O(LMH,'pj_l_')},
   {k:'status',type:'select',l:'pj_f_rstatus',opts:O(RSTAT,'pj_rs_')},{k:'owner',l:'pj_f_rowner',max:120},{k:'resp',type:'textarea',l:'pj_f_resp',help:'pj_f_resp_h'},{k:'rev',type:'date',l:'pj_f_rev'}],
  errs:()=>{const e={};if(val('title').length<3)e.title=t('pj_e_rtitle');if(!dateOk('rev'))e.rev=t('pj_e_date');return e},
  vars:()=>({kind:st.f.kind,title:val('title'),likelihood:st.f.kind==='issue'?'high':st.f.lk,impact:st.f.im,status:st.f.status,owner:orNull('owner'),responsePlan:orNull('resp'),reviewOn:orNull('rev')}),
  ops:['PjAddRisk','PjUpdateRisk','PjDeleteRisk'],msg:['pj_ok_risk','pj_ok_saved']},
 dec:{list:()=>M.decisions,title:i=>i?'pj_edit_dec':'pj_add_dec',
  init:x=>x?{title:x.title,on:x.on?iso(x.on):'',by:x.by,why:x.why}:{title:'',on:iso(today()),by:'',why:''},
  fields:()=>[{k:'title',l:'pj_f_dtitle',auto:1,max:200},{k:'on',type:'date',l:'pj_f_don'},{k:'by',l:'pj_f_dby',max:120,help:'pj_f_dby_h'},{k:'why',type:'textarea',l:'pj_f_why'}],
  errs:()=>{const e={};if(val('title').length<3)e.title=t('pj_e_dtitle');if(!val('on')||!dateOk('on'))e.on=t('pj_e_don');return e},
  vars:()=>({title:val('title'),decidedOn:val('on'),decidedBy:orNull('by'),rationale:orNull('why')}),
  ops:['PjAddDecision','PjUpdateDecision','PjDeleteDecision'],msg:['pj_ok_dec','pj_ok_saved']},
 permit:{list:()=>M.permits,title:i=>i?'pj_edit_permit':'pj_add_permit',
  init:x=>x?{type:x.type,agency:x.agency,ref:x.ref,status:x.status,sub:x.sub?iso(x.sub):'',app:x.app?iso(x.app):'',exp:x.exp?iso(x.exp):'',note:x.note}:{type:'',agency:'',ref:'',status:'needed',sub:'',app:'',exp:'',note:''},
  fields:()=>[{k:'type',l:'pj_f_ptype',auto:1,max:120,list:PERMIT_TYPES},{k:'agency',l:'pj_f_agency',max:120,help:'pj_f_agency_h'},{k:'ref',l:'pj_f_ref',max:60},
   {k:'status',type:'select',l:'pj_f_pmstatus',opts:O(PSTAT,'pj_pm_')},{k:'sub',type:'date',l:'pj_f_sub'},{k:'app',type:'date',l:'pj_f_app'},{k:'exp',type:'date',l:'pj_f_exp'},{k:'note',type:'textarea',l:'pj_f_note',max:1000}],
  errs:()=>{const e={};if(val('type').length<2)e.type=t('pj_e_ptype');['sub','app','exp'].forEach(k=>{if(!dateOk(k))e[k]=t('pj_e_date')});
   if(st.f.status==='approved'&&!val('app'))e.app=t('pj_e_app');if(!e.app&&val('sub')&&val('app')&&val('app')<val('sub'))e.app=t('pj_e_app_after');return e},
  vars:()=>({permitType:val('type'),agency:orNull('agency'),refNumber:orNull('ref'),status:st.f.status,submittedOn:orNull('sub'),approvedOn:orNull('app'),expiresOn:orNull('exp'),note:orNull('note')}),
  ops:['PjAddPermit','PjUpdatePermit','PjDeletePermit'],msg:['pj_ok_permit','pj_ok_saved']},
 insp:{list:()=>M.insp,title:i=>i?'pj_edit_insp':'pj_add_insp',
  init:x=>x?{type:x.type,permit:x.permit,on:x.on?iso(x.on):'',result:x.result,who:x.who,note:x.note}:{type:'',permit:'',on:'',result:'scheduled',who:'',note:''},
  fields:()=>[{k:'type',l:'pj_f_itype',auto:1,max:120,list:INSP_TYPES},{k:'permit',type:'select',l:'pj_f_ipermit',opts:[['',t('pj_none')],...of(M.permits,st.id).map(p=>[p.id,p.type])]},
   {k:'on',type:'date',l:'pj_f_ion'},{k:'result',type:'select',l:'pj_f_iresult',opts:O(IRES,'pj_ir_')},{k:'who',l:'pj_f_inspector',max:120},{k:'note',type:'textarea',l:'pj_f_note',max:1000}],
  errs:()=>{const e={};if(val('type').length<2)e.type=t('pj_e_itype');if(!dateOk('on'))e.on=t('pj_e_date');return e},
  vars:()=>({inspType:val('type'),permitId:val('permit')||null,scheduledOn:orNull('on'),result:st.f.result,inspector:orNull('who'),note:orNull('note')}),
  ops:['PjAddInspection','PjUpdateInspection','PjDeleteInspection'],msg:['pj_ok_insp','pj_ok_saved']}};
function childDlg(kind,id,errs){const c=CF[kind];const x=id?c.list().find(y=>y.id===id):null;if(id&&!x)return;
 if(!errs)st.f=c.init(x);
 if(!canE()){st.redraw=null;openDlg(head(esc(x?x.title||x.name||x.cat||x.src||x.type:''))+`<div class="dlg-body">${c.fields(x).filter(f=>f.type!=='switch'&&(!f.show||f.show(st.f))).map(f=>{const v=st.f[f.k];const shown=f.opts?(f.opts.find(o=>String(o[0])===String(v))||[,''])[1]:f.type==='date'&&v?fD(pISO(v)):f.type==='money'?(v?fC(centsOf(f.k)):'—'):v;return kv('chevron_right',esc(t(f.l)),shown?lines(shown):'—')}).join('')}</div><div class="dlg-foot"><button class="btn filled st" data-act="closeDlg">${t('pj_close')}</button></div>`);return}
 formDlg(t(c.title(id)),()=>c.fields(x),id?t('pj_save'):t('pj_add'),'pj_savechild',{kind,id:id||''},errs||{},{del:x?{kind,id}:null})}

/* status update form with facts since the last update (Asana-style) */
function postDlg(errs){const p=proj(st.id);if(!p)return;
 if(!errs)st.f={health:p.health,summary:'',next:'',blk:''};
 const u=lastUpd(p.id);const since=u?u.at:new Date(Date.now()-7*DAYMS);const ts=tasksOf(p.id);
 const facts=[t('pj_fact_done',{n:ts.filter(x=>x.doneAt&&x.doneAt>=since).length}),t('pj_fact_late',{n:ts.filter(overdue).length}),t('pj_fact_iss',{n:of(M.risks,p.id).filter(r=>r.status!=='closed').length})];
 formDlg(t('pj_post_t'),[{k:'health',type:'seg',l:'pj_f_health',opts:O(HEALTH,'pj_h_'),help:'pj_f_health_h'},{k:'summary',type:'textarea',l:'pj_f_usum',auto:1,max:4000},{k:'next',type:'textarea',l:'pj_u_next'},{k:'blk',type:'textarea',l:'pj_u_blk',help:'pj_f_blk_h'}],
  t('pj_post'),'pj_savepost',{},errs||{},{top:`<div class="phone-note pj_note">${ms('insights')}<div class="t-body-m">${esc((u?t('pj_since',{d:fD(u.at)}):t('pj_since7'))+' '+facts.join(' · '))}</div></div>`})}
function confirmDlg(title,body,btn,act,data){st.redraw=null;openDlg(head(esc(title))+`<div class="dlg-body"><p class="t-body-l" style="margin:0">${esc(body)}</p></div><div class="dlg-foot"><button class="btn text st" data-act="closeDlg">${t('pj_cancel')}</button><button class="btn filled st" data-act="${act}" ${dataAttrs(data)}>${esc(btn)}</button></div>`)}

/* ---------- actions ---------- */
const A={
 pj_retry:()=>{MH.invalidate('projects.');render()},
 pj_chip:d=>{st.chip=d.v;render()},
 pj_open:d=>{closeDlg();st.page='project';st.id=d.id;st.tab=d.tab||'overview';st.tchip='all';go('projects')},
 pj_back:()=>{st.page='list';render();window.scrollTo(0,0)},
 pj_mine:()=>{st.page='mine';render();window.scrollTo(0,0)},
 pj_tab:d=>{st.tab=d.v;render()},
 pj_tview:d=>{st.tview=d.v;render()},
 pj_tchip:d=>{st.tchip=d.v;render()},
 pj_newproj:()=>projDlg(null),
 pj_editproj:d=>projDlg(d.id||st.id),
 pj_saveproj:async(d,el)=>{const e=projErrs();if(Object.keys(e).length)return projDlg(d.id||null,e);
  const v={name:val('name'),kind:st.f.kind,status:st.f.status,owner:orNull('owner'),sponsor:orNull('sponsor'),startOn:orNull('startOn'),targetOn:orNull('targetOn'),summary:orNull('summary')};
  if(d.id)return run('PjUpdateProject',{id:d.id,...v},el,t('pj_ok_saved'),{close:true});
  const tpl=st.f.tpl&&TPL[v.kind];let op='PjCreateProject';if(tpl){op='PjCreateProjectPhased'+tpl.length;tpl.forEach((k,i)=>v['p'+(i+1)]=t(k))}
  const r=await run(op,v,el,t('pj_ok_proj'),{close:true});const nid=r&&r.pjProject_insert&&r.pjProject_insert.id;if(nid){st.page='project';st.id=nid;st.tab='overview';render()}},
 pj_newtask:()=>taskDlg(null,null,st.page!=='project'),
 pj_task:d=>taskDlg(d.id),
 pj_assignme:()=>{const u=MH.user||{};st.f.assignee=u.email||u.displayName||'';const i=MH.$('#pj_f_assignee');if(i)i.value=st.f.assignee},
 pj_savetask:async(d,el)=>{const x=d.id?task(d.id):null;const g=st.taskCtx&&st.taskCtx.global&&!x;const e={};
  if(val('title').length<2)e.title=t('pj_e_title');if(g&&!val('project'))e.project=t('pj_e_project');if(!dateOk('dueOn'))e.dueOn=t('pj_e_date');
  if(Object.keys(e).length)return taskDlg(d.id||null,e,g);
  const pid=x?x.p:g?val('project'):st.id;const v={projectId:pid,phaseId:val('phaseId')||null,title:val('title'),priority:st.f.priority,assignee:orNull('assignee'),dueOn:orNull('dueOn'),notes:orNull('notes')};
  if(!x)return run('PjAddTask',{...v,status:st.f.status},el,t('pj_ok_task'),{close:true});
  const ns=st.f.status;await run('PjUpdateTask',{id:x.id,...v},el,t('pj_ok_saved'),{close:true,more:async()=>{if(ns!==x.status){if(ns==='done')await MH.db.m('PjCompleteTask',{id:x.id});else await MH.db.m('PjSetTaskStatus',{id:x.id,status:ns})}}})},
 pj_tick:async(d,el)=>{const x=task(d.id);if(!x)return;await setStatus(x,isDone(x)?'todo':'done',el,isDone(x)?t('pj_reopened'):t('pj_done_ok'))},
 pj_move:async(d,el)=>{const x=task(d.id);if(x)await setStatus(x,d.v,el)},
 pj_ck:async(d,el)=>{const c=M.checks.find(y=>y.id===d.id);if(c)await run('PjSetCheckItem',{id:c.id,done:!c.done},el,'',{redraw:true})},
 pj_ckdel:async(d,el)=>{await run('PjDeleteCheckItem',{id:d.id},el,t('pj_ck_removed'),{redraw:true})},
 pj_ckadd:async(d,el)=>{const s=val('ck');if(!s){snack(t('pj_e_ck'),'error');return}st.f.ck='';await run('PjAddCheckItem',{taskId:d.id,text:s.slice(0,200)},el,'',{redraw:true})},
 pj_newphase:()=>childDlg('phase'),pj_phase:d=>childDlg('phase',d.id),
 pj_newbudget:()=>childDlg('budget'),pj_budget:d=>childDlg('budget',d.id),
 pj_newfund:()=>childDlg('fund'),pj_fund:d=>childDlg('fund',d.id),
 pj_newrisk:()=>childDlg('risk'),pj_risk:d=>childDlg('risk',d.id),
 pj_newdec:()=>childDlg('dec'),pj_dec:d=>childDlg('dec',d.id),
 pj_newpermit:()=>childDlg('permit'),pj_permit:d=>childDlg('permit',d.id),
 pj_newinsp:()=>childDlg('insp'),pj_insp:d=>childDlg('insp',d.id),
 pj_savechild:async(d,el)=>{const c=CF[d.kind];const x=d.id?c.list().find(y=>y.id===d.id):null;const e=c.errs();if(Object.keys(e).length)return childDlg(d.kind,d.id||null,e);
  const v=c.vars(x);if(x)return run(c.ops[1],{id:x.id,...v},el,t(c.msg[1]),{close:true,more:c.after?()=>c.after(x):null});
  return run(c.ops[0],{projectId:st.id,...v},el,t(c.msg[0]),{close:true})},
 pj_post:()=>{if(st.page==='project')postDlg()},
 pj_savepost:async(d,el)=>{const e={};if(val('summary').length<3)e.summary=t('pj_e_usum');if(Object.keys(e).length)return postDlg(e);
  await run('PjPostUpdate',{projectId:st.id,health:st.f.health,summary:val('summary'),nextSteps:orNull('next'),blockers:orNull('blk')},el,t('pj_ok_post'),{close:true,icon:'campaign'})},
 pj_delupd:d=>confirmDlg(t('pj_del_q'),t('pj_del_upd'),t('pj_delete'),'pj_dodel',{kind:'update',id:d.id}),
 pj_askdel:d=>{const body={project:'pj_del_proj',task:'pj_del_task',phase:'pj_del_phase',permit:'pj_del_permit'}[d.kind]||'pj_del_item';confirmDlg(t('pj_del_q'),t(body),t('pj_delete'),'pj_dodel',d)},
 pj_dodel:async(d,el)=>{const op={project:'PjDeleteProject',task:'PjDeleteTask',update:'PjDeleteUpdate'}[d.kind]||(CF[d.kind]&&CF[d.kind].ops[2]);if(!op)return;
  const r=await run(op,{id:d.id},el,t('pj_deleted'),{close:true,icon:'delete'});if(r&&d.kind==='project'){st.page='list';st.id=null;render()}},
 pj_fseg:d=>{st.f[d.g]=d.k;st.redraw&&st.redraw()},
 pj_fsw:d=>{st.f[d.g]=!st.f[d.g];st.redraw&&st.redraw()}
};

/* drag and drop on the board (pointer users); the arrow buttons do the same for keyboard and touch */
let dragId=null;
document.addEventListener('dragstart',e=>{const c=e.target.closest&&e.target.closest('[data-pjdrag]');if(!c)return;dragId=c.dataset.pjdrag;try{e.dataTransfer.setData('text/plain',dragId);e.dataTransfer.effectAllowed='move'}catch(x){}c.classList.add('pj_dragging')});
document.addEventListener('dragend',e=>{const c=e.target.closest&&e.target.closest('[data-pjdrag]');if(c)c.classList.remove('pj_dragging');document.querySelectorAll('.pj_col.pj_over').forEach(x=>x.classList.remove('pj_over'))});
document.addEventListener('dragover',e=>{const col=dragId&&e.target.closest&&e.target.closest('[data-pjcol]');if(!col)return;e.preventDefault();col.classList.add('pj_over')});
document.addEventListener('dragleave',e=>{const col=e.target.closest&&e.target.closest('[data-pjcol]');if(col&&!col.contains(e.relatedTarget))col.classList.remove('pj_over')});
document.addEventListener('drop',e=>{const col=dragId&&e.target.closest&&e.target.closest('[data-pjcol]');if(!col)return;e.preventDefault();const x=task(dragId);dragId=null;if(x&&x.status!==col.dataset.pjcol)setStatus(x,col.dataset.pjcol,null)});

/* ---------- i18n ---------- */
const W={mod_projects:['Projects','المشاريع'],mod_projects_d:['Expansions, renovations and programs: tasks, budget, risks, permits and status updates','التوسعات والترميمات والبرامج: المهام والميزانية والمخاطر والتصاريح وتقارير الحالة'],
pj_new_project:['New project','مشروع جديد'],pj_edit_project:['Edit project','تعديل المشروع'],pj_mytasks:['My tasks','مهامي'],pj_filter:['Filter','تصفية'],
pj_e_proj:['No projects yet','لا توجد مشاريع بعد'],pj_e_proj_s:['Track an expansion, a renovation or a program such as Ramadan setup: phases, tasks, budget and weekly updates in one place.','تابع توسعة أو ترميمًا أو برنامجًا مثل الاستعداد لرمضان: المراحل والمهام والميزانية والتقارير الأسبوعية في مكان واحد.'],
pj_m_active:['Active','نشطة'],pj_m_attn:['Need attention','تحتاج انتباهًا'],pj_m_due:['Tasks due this week','مهام مستحقة هذا الأسبوع'],
pj_c_all:['All','الكل'],pj_c_attn:['At risk or off track','معرّضة للخطر أو متعثرة'],pj_no_match:['Nothing matches this filter','لا شيء يطابق هذا التصفية'],
pj_s_planned:['Planned','مخطط'],pj_s_active:['Active','نشط'],pj_s_onhold:['On hold','متوقف مؤقتًا'],pj_s_done:['Done','مكتمل'],
pj_h_ontrack:['On track','في المسار'],pj_h_atrisk:['At risk','معرّض للخطر'],pj_h_offtrack:['Off track','متعثر'],
pj_k_capital:['Capital project','مشروع إنشائي'],pj_k_program:['Program or initiative','برنامج أو مبادرة'],pj_k_other:['Other','أخرى'],
pj_spent_of:['Spent {a} of {b}','صُرف {a} من {b}'],pj_pct:['{n}% complete','مكتمل بنسبة {n}%'],pj_from:['From {d}','من {d}'],pj_by:['By {d}','بحلول {d}'],
pj_e_mine:['No tasks assigned to you','لا توجد مهام مسندة إليك'],pj_e_mine_s:['Tasks whose assignee is your name or sign-in email appear here.','تظهر هنا المهام المسندة إلى اسمك أو بريد تسجيل دخولك.'],
pj_g_over:['Overdue','متأخرة'],pj_g_week:['Next 7 days','الأيام السبعة القادمة'],pj_g_later:['Later','لاحقًا'],pj_g_nodate:['No due date','بلا تاريخ استحقاق'],
pj_t_overview:['Overview','نظرة عامة'],pj_t_tasks:['Tasks','المهام'],pj_t_timeline:['Timeline','الجدول الزمني'],pj_t_budget:['Budget','الميزانية'],pj_t_risks:['Risks','المخاطر'],pj_t_decisions:['Decisions','القرارات'],pj_t_updates:['Updates','التقارير'],pj_t_permits:['Permits','التصاريح'],
pj_post:['Post update','نشر تقرير'],pj_post_t:['Status update','تقرير الحالة'],pj_owner_is:['Lead: {n}','المسؤول: {n}'],
pj_stale:['Last update was {n} days ago. A short weekly update keeps the committee informed.','آخر تقرير قبل {n} يومًا. التقرير الأسبوعي القصير يُبقي اللجنة على اطلاع.'],pj_noupd:['No status update yet. Share where the project stands so the committee can help.','لا يوجد تقرير حالة بعد. شارك وضع المشروع لتتمكن اللجنة من المساعدة.'],
pj_f_owner:['Project lead','مسؤول المشروع'],pj_f_sponsor:['Sponsor or committee','الجهة الراعية أو اللجنة'],pj_dates:['Dates','التواريخ'],pj_next_ms:['Next milestone','المحطة التالية'],
pj_progress:['Progress','التقدم'],pj_tasks_done:['{a} of {b} tasks done','أُنجزت {a} من {b} مهمة'],pj_overdue_n:['Overdue tasks: {n}','مهام متأخرة: {n}'],pj_issues_n:['Open issues: {n}','مشكلات مفتوحة: {n}'],
pj_spent_sofar:['Spent so far','المصروف حتى الآن'],pj_of_budget:['of {b} budget','من ميزانية قدرها {b}'],pj_raised:['Funding received: {a} of {b} pledged','التمويل المستلم: {a} من {b} متعهد به'],pj_latest:['Latest update','آخر تقرير'],
pj_due:['Due {d}','يستحق {d}'],pj_ck_n:['{a}/{b}','{a}/{b}'],pj_late:['Overdue','متأخرة'],pj_reopen:['Mark as not done','وضع علامة غير مكتملة'],pj_markdone:['Mark as done','وضع علامة مكتملة'],
pj_ts_todo:['To do','للتنفيذ'],pj_ts_doing:['In progress','قيد التنفيذ'],pj_ts_blocked:['Blocked','معطّلة'],pj_ts_done:['Done','منجزة'],
pj_pr_low:['Low','منخفضة'],pj_pr_normal:['Normal','عادية'],pj_pr_high:['High','عالية'],
pj_v_list:['List','قائمة'],pj_v_board:['Board','لوحة'],pj_new_task:['New task','مهمة جديدة'],pj_edit_task:['Edit task','تعديل المهمة'],
pj_e_tasks:['No tasks yet','لا توجد مهام بعد'],pj_e_tasks_s:['Break the work into tasks with a person and a due date.','قسّم العمل إلى مهام لكل منها شخص مسؤول وتاريخ استحقاق.'],
pj_tc_all:['All','الكل'],pj_tc_mine:['Mine','مهامي'],pj_tc_late:['Overdue','متأخرة'],pj_tc_open:['Not done','غير منجزة'],pj_nophase:['No phase','بلا مرحلة'],
pj_moveto:['Move to {s}','نقل إلى {s}'],pj_col_empty:['Drop tasks here','أفلت المهام هنا'],
pj_tl_hint:['Phases show as bars and milestones as diamonds.','تظهر المراحل أشرطةً والمحطات معيّنات.'],pj_new_phase:['Add phase or milestone','إضافة مرحلة أو محطة'],pj_edit_phase:['Edit phase or milestone','تعديل المرحلة أو المحطة'],
pj_e_phase:['No phases yet','لا توجد مراحل بعد'],pj_e_phase_s:['Add phases such as design, permits and construction, and milestones such as groundbreaking.','أضف مراحل مثل التصميم والتصاريح والبناء، ومحطات مثل وضع حجر الأساس.'],
pj_today:['Today','اليوم'],pj_phases_ms:['Phase list','قائمة المراحل'],pj_nodate:['No dates yet','بلا تواريخ بعد'],pj_tl_nodates:['Add start and end dates to phases to see them on the timeline.','أضف تواريخ البداية والنهاية للمراحل لتظهر على الجدول الزمني.'],
pj_ps_todo:['Not started','لم تبدأ'],pj_ps_doing:['Under way','جارية'],pj_ps_done:['Complete','مكتملة'],pj_pk_phase:['Phase','مرحلة'],pj_pk_milestone:['Milestone','محطة'],
pj_fin_note:['Amounts are entered here by hand. The Finance module is not connected yet.','تُدخل المبالغ هنا يدويًا. وحدة المالية غير مرتبطة بعد.'],pj_add_budget:['Add budget line','إضافة بند ميزانية'],pj_edit_budget:['Edit budget line','تعديل بند الميزانية'],
pj_b_budget:['Approved budget','الميزانية المعتمدة'],pj_b_committed:['Committed','الملتزم به'],pj_b_spent:['Spent','المصروف'],pj_b_free:['Not yet committed','غير ملتزم به بعد'],
pj_cs:['Committed {c} · Spent {s}','ملتزم به {c} · مصروف {s}'],pj_over:['Over budget','تجاوز الميزانية'],pj_costs:['Costs by category','التكاليف حسب الفئة'],pj_funding:['Funding sources','مصادر التمويل'],
pj_e_budget:['No budget lines yet','لا توجد بنود ميزانية بعد'],pj_e_budget_s:['Add cost categories such as design, construction and contingency, with what is committed and spent.','أضف فئات التكلفة مثل التصميم والبناء والاحتياطي، مع المبالغ الملتزم بها والمصروفة.'],
pj_f_pledged:['Pledged','المتعهد به'],pj_f_received:['Received','المستلم'],pj_f_toraise:['Still to raise','المتبقي جمعه'],pj_f_openpl:['Pledges not yet received','تعهدات لم تُستلم بعد'],
pj_add_fund:['Add funding source','إضافة مصدر تمويل'],pj_edit_fund:['Edit funding source','تعديل مصدر التمويل'],pj_e_fund:['No funding sources yet','لا توجد مصادر تمويل بعد'],pj_campaign_is:['Giving campaign: {n}','حملة التبرعات: {n}'],pj_of:['{a} of {b}','{a} من {b}'],
pj_fk_donations:['General donations','تبرعات عامة'],pj_fk_campaign:['Fundraising campaign','حملة تبرعات'],pj_fk_grant:['Grant','منحة'],pj_fk_loan:['Loan or financing','قرض أو تمويل'],pj_fk_reserves:['Reserve fund','صندوق الاحتياطي'],pj_fk_inkind:['In-kind gift','تبرع عيني'],pj_fk_other:['Other','أخرى'],
pj_risk_hint:['A risk might happen; an issue is happening now.','الخطر قد يقع، أما المشكلة فواقعة الآن.'],pj_add_risk:['Add risk or issue','إضافة خطر أو مشكلة'],pj_edit_risk:['Edit risk or issue','تعديل الخطر أو المشكلة'],
pj_e_risk:['No risks or issues logged','لا مخاطر أو مشكلات مسجلة'],pj_e_risk_s:['Write down what could go wrong and how you will respond, before it happens.','دوّن ما قد يسوء وكيف ستتعامل معه قبل وقوعه.'],pj_no_open_risk:['No open risks or issues','لا مخاطر أو مشكلات مفتوحة'],
pj_rk_risk:['Risk','خطر'],pj_rk_issue:['Issue','مشكلة'],pj_review_by:['Review by {d}','المراجعة بحلول {d}'],pj_sev_high:['High','مرتفع'],pj_sev_med:['Medium','متوسط'],pj_sev_low:['Low','منخفض'],
pj_rs_open:['Open','مفتوح'],pj_rs_mitigating:['Being handled','قيد المعالجة'],pj_rs_closed:['Closed','مغلق'],pj_l_low:['Low','منخفض'],pj_l_med:['Medium','متوسط'],pj_l_high:['High','مرتفع'],
pj_dec_hint:['Record what was decided, by whom and why, so nobody has to remember.','سجّل ما تقرر ومن قرّره ولماذا، كي لا يعتمد أحد على الذاكرة.'],pj_add_dec:['Record decision','تسجيل قرار'],pj_edit_dec:['Edit decision','تعديل القرار'],
pj_e_dec:['No decisions recorded','لا قرارات مسجلة'],pj_e_dec_s:['Board and committee decisions about this project go here.','تُسجل هنا قرارات المجلس واللجان المتعلقة بهذا المشروع.'],
pj_u_next:['Next steps','الخطوات التالية'],pj_u_blk:['Help needed','المساعدة المطلوبة'],pj_e_upd:['No status updates yet','لا توجد تقارير حالة بعد'],pj_e_upd_s:['Post a short update each week: how it is going, what is next and where you need help.','انشر تقريرًا قصيرًا كل أسبوع: سير العمل والخطوات التالية وأين تحتاج المساعدة.'],
pj_permit_hint:['Track each permit with the agency and dates.','تابع كل تصريح مع الجهة المختصة والتواريخ.'],pj_add_permit:['Add permit','إضافة تصريح'],pj_edit_permit:['Edit permit','تعديل التصريح'],
pj_e_permit:['No permits yet','لا توجد تصاريح بعد'],pj_e_permit_s:['Add the permits this project needs, such as the building permit, even before you apply.','أضف التصاريح التي يحتاجها المشروع، مثل رخصة البناء، حتى قبل التقديم.'],
pj_pm_needed:['Needed','مطلوب'],pj_pm_preparing:['Preparing','قيد الإعداد'],pj_pm_submitted:['Submitted','مقدَّم'],pj_pm_approved:['Approved','معتمد'],pj_pm_denied:['Denied','مرفوض'],pj_pm_expired:['Expired','منتهي الصلاحية'],
pj_sub_on:['Submitted {d}','قُدّم {d}'],pj_app_on:['Approved {d}','اعتُمد {d}'],pj_exp_on:['Expires {d}','ينتهي {d}'],pj_exp_soon:['Expires soon','ينتهي قريبًا'],
pj_inspections:['Inspections','الفحوصات'],pj_add_insp:['Add inspection','إضافة فحص'],pj_edit_insp:['Edit inspection','تعديل الفحص'],pj_e_insp:['No inspections yet','لا توجد فحوصات بعد'],
pj_ir_scheduled:['Scheduled','مجدول'],pj_ir_passed:['Passed','ناجح'],pj_ir_failed:['Failed','لم ينجح'],pj_ir_cancelled:['Cancelled','ملغى'],
pj_delete:['Delete','حذف'],pj_cancel:['Cancel','إلغاء'],pj_save:['Save','حفظ'],pj_create:['Create','إنشاء'],pj_add:['Add','إضافة'],pj_close:['Close','إغلاق'],pj_choose:['Choose a project','اختر مشروعًا'],pj_none:['None','لا يوجد'],
pj_f_name:['Project name','اسم المشروع'],pj_f_kind:['Type','النوع'],pj_f_kind_h:['Capital projects get permits and inspections.','المشاريع الإنشائية تتضمن التصاريح والفحوصات.'],pj_f_tpl:['Start with standard phases','البدء بالمراحل المعتادة'],
pj_f_status:['Status','الحالة'],pj_f_owner_h:['The one person who keeps the project moving','الشخص الذي يتابع سير المشروع'],pj_f_sponsor_h:['For example: Building committee or Board of trustees','مثل: لجنة البناء أو مجلس الأمناء'],
pj_f_start:['Start date','تاريخ البداية'],pj_f_target:['Target finish date','تاريخ الانتهاء المستهدف'],pj_f_summary:['Goal','الهدف'],pj_f_summary_h:['What will be different when this is done?','ما الذي سيتغير عند إنجاز المشروع؟'],
pj_ph_feas:['Feasibility','دراسة الجدوى'],pj_ph_design:['Design','التصميم'],pj_ph_permits:['Permits','التصاريح'],pj_ph_fund:['Fundraising','جمع التبرعات'],pj_ph_build:['Construction','البناء'],pj_ph_close:['Closeout','الإغلاق والتسليم'],
pj_ph_plan:['Plan','التخطيط'],pj_ph_prep:['Prepare','الإعداد'],pj_ph_launch:['Launch','الإطلاق'],pj_ph_review:['Review','المراجعة'],
pj_f_project:['Project','المشروع'],pj_f_title:['Task','المهمة'],pj_f_phase:['Phase','المرحلة'],pj_f_tstatus:['Status','الحالة'],pj_f_assignee:['Assigned to','مسندة إلى'],pj_f_assignee_h:['A name or email. Tasks with your email show in My tasks.','اسم أو بريد إلكتروني. المهام التي تحمل بريدك تظهر في «مهامي».'],
pj_assign_me:['Assign to me','إسنادها إليّ'],pj_f_due:['Due date','تاريخ الاستحقاق'],pj_f_prio:['Priority','الأولوية'],pj_f_notes:['Notes','ملاحظات'],
pj_checklist:['Checklist','قائمة التحقق'],pj_ck_new:['New checklist item','عنصر جديد في قائمة التحقق'],pj_ck_remove:['Remove {n}','إزالة {n}'],pj_ck_removed:['Item removed','أُزيل العنصر'],pj_e_ck:['Type the checklist item first','اكتب عنصر قائمة التحقق أولًا'],
pj_f_pname:['Name','الاسم'],pj_f_pkind:['Kind','النوع'],pj_f_end:['End date','تاريخ النهاية'],pj_f_msdate:['Milestone date','تاريخ المحطة'],pj_f_pstatus:['Status','الحالة'],
pj_f_cat:['Cost category','فئة التكلفة'],pj_f_budget_h:['The approved amount for this category','المبلغ المعتمد لهذه الفئة'],pj_f_budget_lock:['Only people with Manage access can change an approved budget.','لا يغيّر الميزانية المعتمدة إلا من لديه صلاحية الإدارة.'],
pj_f_committed_h:['Signed contracts and purchase orders','العقود الموقعة وأوامر الشراء'],pj_f_spent_h:['Amount actually paid','المبلغ المدفوع فعلًا'],pj_f_note:['Note','ملاحظة'],
pj_bc_ae:['Architecture and engineering','التصميم المعماري والهندسي'],pj_bc_permits:['Permits and fees','التصاريح والرسوم'],pj_bc_build:['Construction','البناء'],pj_bc_site:['Site work and parking','أعمال الموقع والمواقف'],pj_bc_ffe:['Furniture, sound and carpet','الأثاث والصوتيات والسجاد'],pj_bc_it:['Technology','التقنية'],pj_bc_cont:['Contingency','الاحتياطي'],pj_bc_other:['Other','أخرى'],
pj_f_source:['Funding source','مصدر التمويل'],pj_f_source_h:['For example: Ramadan appeal or Building reserve fund','مثل: حملة رمضان أو صندوق احتياطي البناء'],pj_f_fkind:['Kind','النوع'],
pj_f_camp:['Giving campaign name (optional)','اسم حملة التبرعات (اختياري)'],pj_f_camp_h:['Type it as it appears in Giving. The two are not linked yet.','اكتبه كما يظهر في وحدة التبرعات. لا يوجد ربط بينهما بعد.'],
pj_f_rkind:['Kind','النوع'],pj_f_rkind_h:['A risk might happen; an issue is happening now.','الخطر قد يقع، أما المشكلة فواقعة الآن.'],pj_f_rtitle:['What could go wrong, or what is wrong','ما الذي قد يسوء أو ما الذي ساء'],
pj_f_lk:['How likely','مدى الاحتمال'],pj_f_im:['Impact if it happens','الأثر إن وقع'],pj_f_rstatus:['Status','الحالة'],pj_f_rowner:['Who handles it','المسؤول عن المعالجة'],pj_f_resp:['Response plan','خطة الاستجابة'],pj_f_resp_h:['What you will do to prevent it or deal with it','ما ستفعله لمنعه أو التعامل معه'],pj_f_rev:['Review by','المراجعة بحلول'],
pj_f_dtitle:['Decision','القرار'],pj_f_don:['Decided on','تاريخ القرار'],pj_f_dby:['Decided by','الجهة المقرِّرة'],pj_f_dby_h:['For example: Board of trustees','مثل: مجلس الأمناء'],pj_f_why:['Reason','السبب'],
pj_f_ptype:['Permit','التصريح'],pj_f_agency:['Issuing agency','الجهة المُصدِرة'],pj_f_agency_h:['For example: City Building and Safety','مثل: إدارة البناء والسلامة في المدينة'],pj_f_ref:['Application or permit number','رقم الطلب أو التصريح'],
pj_f_pmstatus:['Status','الحالة'],pj_f_sub:['Submitted on','تاريخ التقديم'],pj_f_app:['Approved on','تاريخ الاعتماد'],pj_f_exp:['Expires on','تاريخ الانتهاء'],
pj_pt_cup:['Conditional use permit','تصريح الاستخدام المشروط'],pj_pt_bld:['Building permit','رخصة البناء'],pj_pt_grade:['Grading permit','تصريح تسوية الأرض'],pj_pt_elec:['Electrical permit','تصريح الكهرباء'],pj_pt_plumb:['Plumbing permit','تصريح السباكة'],pj_pt_mech:['Mechanical permit','تصريح الأنظمة الميكانيكية'],pj_pt_fire:['Fire sprinkler and alarm permit','تصريح رشاشات وإنذار الحريق'],pj_pt_sign:['Sign permit','تصريح اللافتات'],pj_pt_co:['Certificate of occupancy','شهادة الإشغال'],
pj_f_itype:['Inspection','الفحص'],pj_f_ipermit:['Permit (optional)','التصريح (اختياري)'],pj_f_ion:['Date','التاريخ'],pj_f_iresult:['Result','النتيجة'],pj_f_inspector:['Inspector','المفتش'],
pj_it_found:['Foundation','الأساسات'],pj_it_frame:['Framing','الهيكل'],pj_it_rough:['Rough electrical and plumbing','التمديدات الأولية للكهرباء والسباكة'],pj_it_insul:['Insulation','العزل'],pj_it_fire:['Fire safety','السلامة من الحريق'],pj_it_final:['Final inspection','الفحص النهائي'],
pj_f_health:['How is it going?','كيف يسير المشروع؟'],pj_f_health_h:['Posting sets the project to this status.','يُحدِّث النشر حالة المشروع إلى هذا الاختيار.'],pj_f_usum:['What happened since the last update','ما الذي حدث منذ آخر تقرير'],pj_f_blk_h:['Leave empty if nothing is blocking you','اتركه فارغًا إن لم يكن هناك ما يعيقك'],
pj_since:['Since {d}:','منذ {d}:'],pj_since7:['In the last 7 days:','خلال الأيام السبعة الماضية:'],pj_fact_done:['{n} tasks finished','أُنجزت {n} مهام'],pj_fact_late:['{n} overdue','{n} متأخرة'],pj_fact_iss:['{n} open risks or issues','{n} مخاطر أو مشكلات مفتوحة'],
pj_e_name:['Enter a project name of at least 3 characters','أدخل اسم مشروع من 3 أحرف على الأقل'],pj_e_date:['Enter a valid date','أدخل تاريخًا صحيحًا'],pj_e_after:['Pick a date on or after the start date','اختر تاريخًا في يوم البداية أو بعده'],
pj_e_title:['Describe the task in a few words','صِف المهمة ببضع كلمات'],pj_e_project:['Choose which project this task belongs to','اختر المشروع الذي تتبع له المهمة'],pj_e_pname:['Enter a name, such as Design','أدخل اسمًا، مثل التصميم'],
pj_e_money:['Enter an amount like 1250 or 1250.50','أدخل مبلغًا مثل 1250 أو 1250.50'],pj_e_money_max:['Enter an amount up to $20,000,000 per line, or split it into two lines','أدخل مبلغًا حتى 20,000,000 دولار للبند، أو قسّمه على بندين'],
pj_e_cat:['Enter a cost category, such as Construction','أدخل فئة تكلفة، مثل البناء'],pj_e_source:['Enter where the money comes from','أدخل مصدر المال'],pj_e_rtitle:['Describe the risk or issue in a few words','صِف الخطر أو المشكلة ببضع كلمات'],
pj_e_dtitle:['Write what was decided','اكتب ما تقرر'],pj_e_don:['Enter the date of the decision','أدخل تاريخ القرار'],pj_e_ptype:['Enter the permit name, such as Building permit','أدخل اسم التصريح، مثل رخصة البناء'],
pj_e_app:['Enter the approval date for an approved permit','أدخل تاريخ اعتماد التصريح المعتمد'],pj_e_app_after:['The approval date cannot be before the submitted date','لا يمكن أن يسبق تاريخ الاعتماد تاريخ التقديم'],pj_e_itype:['Enter the inspection, such as Foundation','أدخل نوع الفحص، مثل الأساسات'],pj_e_usum:['Write a sentence or two about how it is going','اكتب جملة أو جملتين عن سير العمل'],
pj_ok_proj:['Project created','أُنشئ المشروع'],pj_ok_saved:['Changes saved','حُفظت التغييرات'],pj_ok_task:['Task added','أُضيفت المهمة'],pj_ok_phase:['Added to the timeline','أُضيفت إلى الجدول الزمني'],pj_ok_budget:['Budget line added','أُضيف بند الميزانية'],pj_ok_fund:['Funding source added','أُضيف مصدر التمويل'],
pj_ok_risk:['Added to the risk log','أُضيف إلى سجل المخاطر'],pj_ok_dec:['Decision recorded','سُجّل القرار'],pj_ok_permit:['Permit added','أُضيف التصريح'],pj_ok_insp:['Inspection added','أُضيف الفحص'],pj_ok_post:['Update posted. It now shows on Home.','نُشر التقرير ويظهر الآن في الصفحة الرئيسية.'],
pj_done_ok:['Task done','أُنجزت المهمة'],pj_reopened:['Task reopened','أُعيد فتح المهمة'],pj_moved:['Moved to {s}','نُقلت إلى {s}'],pj_deleted:['Deleted','حُذف'],pj_err:['Something went wrong. Please try again.','حدث خطأ. حاول مرة أخرى.'],
pj_del_q:['Delete this?','حذف هذا العنصر؟'],pj_del_proj:['The project and all its tasks, budget, logs, updates and permits will be deleted. This cannot be undone.','سيُحذف المشروع وكل مهامه وميزانيته وسجلاته وتقاريره وتصاريحه. لا يمكن التراجع عن ذلك.'],
pj_del_task:['The task and its checklist will be deleted. This cannot be undone.','ستُحذف المهمة وقائمة التحقق الخاصة بها. لا يمكن التراجع عن ذلك.'],pj_del_phase:['Tasks in this phase stay, without a phase. This cannot be undone.','تبقى مهام هذه المرحلة دون مرحلة. لا يمكن التراجع عن ذلك.'],
pj_del_permit:['Inspections linked to this permit stay, without a permit. This cannot be undone.','تبقى الفحوصات المرتبطة بهذا التصريح دون تصريح. لا يمكن التراجع عن ذلك.'],pj_del_item:['This cannot be undone.','لا يمكن التراجع عن ذلك.'],pj_del_upd:['This status update will be removed from the project and from Home. This cannot be undone.','سيُزال تقرير الحالة من المشروع ومن الصفحة الرئيسية. لا يمكن التراجع عن ذلك.'],
pj_summary:['{n} active · {a} need attention','نشطة: {n} · تحتاج انتباهًا: {a}'],pj_h_tile:['Active projects','مشاريع نشطة'],pj_home_upd:['Project updates','تقارير المشاريع'],
pj_att_upd:['Latest update {d}','آخر تقرير {d}'],pj_att_noupd0:['No status update yet','لا يوجد تقرير حالة بعد'],pj_att_noupd:['No update in {n} days','لا تقرير منذ {n} يومًا'],pj_att_mine:['Your overdue project tasks: {n}','مهامك المتأخرة في المشاريع: {n}'],pj_att_permit:['Permit expires {d}','ينتهي التصريح {d}'],pj_att_denied:['Permit denied','رُفض التصريح'],
pj_review:['Review','مراجعة'],pj_s_proj:['Project','مشروع'],pj_s_task:['Project task','مهمة مشروع'],pj_ms_up:['Milestone · {p}','محطة · {p}']};

const i18n={en:{},ar:{}};for(const k in W){i18n.en[k]=W[k][0];i18n.ar[k]=W[k][1]}

register({key:'projects',icon:'assignment',core:false,defaultOn:true,order:75,i18n,seed:'PjSeedDemo',
 css:`.pj_root{font-variant-numeric:tabular-nums;min-width:0}.pj_h{margin:0}.pj_p{margin:0 0 8px;white-space:normal;overflow-wrap:anywhere}.pj_ell{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pj_grid{display:grid;gap:12px;margin-top:12px;grid-template-columns:repeat(auto-fill,minmax(min(300px,100%),1fr))}
.pj_card{border:1px solid var(--outline-variant);background:var(--surface-low);border-radius:12px;padding:16px;display:flex;flex-direction:column;gap:10px;text-align:start;color:var(--on-surface);width:100%;min-width:0}
.pj_card>*{position:relative;z-index:1}.pj_ctop{display:flex;gap:12px;align-items:flex-start}.pj_ctop .grow{flex:1;min-width:0}
.pj_tags{display:flex;gap:6px;flex-wrap:wrap}.pj_info{display:grid;gap:8px;margin:-4px 0 12px}
.pj_tool{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:12px}
.pj_note{margin:0 0 16px}.pj_note .grow{flex:1;min-width:0}
.pj_ov{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(min(320px,100%),1fr))}.pj_stack{display:grid;gap:8px;align-content:start}.pj_big{font-size:28px;line-height:36px;font-weight:700}
.pj_link{border:0;background:none;padding:0;justify-self:start;border-radius:6px}.pj_uhead{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.pj_feed{display:grid;gap:12px}.pj_end{justify-content:flex-end}
.pj_sec{margin-top:20px}.pj_sm{font-size:18px;vertical-align:-3px;color:var(--on-surface-variant)}
.pj_trow{gap:4px;padding-inline-start:4px;min-height:64px}.pj_cbw{width:48px;height:48px;display:grid;place-items:center;flex:none;border:0;background:none;border-radius:50%;position:relative}
.pj_tbtn{border:0;background:none;text-align:start;color:inherit;padding:8px 4px;border-radius:8px;min-width:0;width:100%;display:block}.pj_trow .pj_tbtn{flex:1}
.pj_ttl{overflow-wrap:anywhere}.pj_done .pj_ttl{text-decoration:line-through;color:var(--on-surface-variant)}
.pj_board{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(260px,1fr);gap:12px;overflow-x:auto;padding-bottom:8px;margin-top:12px;scroll-snap-type:x proximity}
@media(max-width:599.98px){.pj_board{grid-auto-columns:85%}}
.pj_col{background:var(--surface-low);border-radius:16px;padding:8px;display:flex;flex-direction:column;gap:8px;min-height:160px;scroll-snap-align:start;border:2px solid transparent}.pj_col.pj_over{border-color:var(--primary)}
.pj_colh{display:flex;justify-content:space-between;align-items:center;padding:4px 8px}.pj_colempty{padding:16px 8px;text-align:center}
.pj_tcard{background:var(--panel);border:1px solid var(--outline-variant);border-radius:12px;padding:4px;display:grid;gap:2px}.pj_tcard[draggable="true"]{cursor:grab}.pj_dragging{opacity:.5}
.pj_tcard .pj_tbtn{display:grid;gap:4px;padding:8px}.pj_mv{display:flex;justify-content:space-between}.pj_mv .icon-btn{width:40px;height:40px}
.pj_tl{overflow-x:auto;border:1px solid var(--outline-variant);border-radius:12px;background:var(--panel);max-width:100%}
.pj_tlin{--pj-lw:180px;min-width:720px;position:relative}@media(max-width:599.98px){.pj_tlin{--pj-lw:120px;min-width:600px}}.pj_tlrow{display:grid;grid-template-columns:var(--pj-lw) minmax(0,1fr);min-height:44px;align-items:stretch;border-top:1px solid var(--outline-variant)}
.pj_tlhead{border-top:0;min-height:32px}.pj_tll{padding:10px 12px;position:sticky;inset-inline-start:0;background:var(--panel);z-index:3;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;border-inline-end:1px solid var(--outline-variant)}
.pj_tlt{position:relative;min-height:32px}.pj_gl{position:absolute;top:0;bottom:0;width:1px;background:var(--outline-variant);opacity:.7}
.pj_ml{position:absolute;top:8px;padding-inline-start:4px;white-space:nowrap}
.pj_bar{position:absolute;top:12px;height:20px;border-radius:10px;border:1px solid var(--outline);background:var(--surface-highest);padding:0;z-index:1}
.pj_bar.doing{background:var(--primary);border-color:var(--primary)}.pj_bar.done{background:var(--tertiary-container);border-color:var(--tertiary)}
.pj_dia{position:absolute;top:14px;width:16px;height:16px;transform:rotate(45deg);border:2px solid var(--primary);background:var(--panel);padding:0;border-radius:2px;z-index:1}.pj_dia.done{background:var(--tertiary);border-color:var(--tertiary)}.pj_dia.doing{background:var(--primary)}
.pj_ovl{position:absolute;inset:0;display:grid;grid-template-columns:var(--pj-lw) minmax(0,1fr);pointer-events:none;z-index:0}.pj_full{grid-column:2;position:relative}.pj_tlrow{position:relative;z-index:1}.pj_tlt{background:transparent}
.pj_today{position:absolute;top:0;bottom:0;width:2px;background:var(--error);z-index:2}
.pj_legend{display:flex;gap:16px;flex-wrap:wrap;margin-top:8px}.pj_legend span{display:inline-flex;align-items:center;gap:6px}.pj_sw{width:16px;height:10px;border-radius:5px;display:inline-block;border:1px solid var(--outline);background:var(--surface-highest)}.pj_sw.doing{background:var(--primary);border-color:var(--primary)}.pj_sw.done{background:var(--tertiary-container);border-color:var(--tertiary)}.pj_sw.today{width:2px;height:14px;border:0;border-radius:0;background:var(--error)}
.pj_tiles{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(min(150px,100%),1fr));margin-bottom:8px}.pj_tiles .stat .v{font-size:22px;line-height:28px}
.pj_amt{display:grid;justify-items:end;gap:4px;flex:none;text-align:end}.li .bar{margin-top:6px;max-width:280px}
.pj_form .seg button{padding:0 8px}.pj_flbl{margin-bottom:8px}.pj_fhelp{margin-top:6px}.pj_meb{margin-top:4px}.btn.text.pj_del{margin-inline-end:auto;color:var(--error)}
.pj_ckbox{display:grid;gap:4px;border-top:1px solid var(--outline-variant);padding-top:16px}.pj_ckrow{display:flex;align-items:center;gap:4px}.pj_ckrow .check-row{flex:1;min-width:0}.pj_ckrow .lbl{overflow-wrap:anywhere}
.pj_ckadd{display:flex;gap:8px;align-items:center;margin-top:8px}.pj_ckadd .tf{flex:1;min-width:0}
.pj_homecard{margin-top:16px}.pj_homecard .li{min-height:64px}`,
 view,
 summary(){if(!sync())return'';return t('pj_summary',{n:M.projects.filter(p=>p.status==='active').length,a:M.projects.filter(needsAttn).length})},
 home(){LD();if(!sync()||!M.projects.length)return{};const att=[];const now=new Date();
  M.projects.filter(needsAttn).forEach(p=>{const u=lastUpd(p.id);att.push({icon:KIND_IC[p.kind],tone:p.health==='offtrack'?'hi':'md',title:p.name,sub:u?t('pj_att_upd',{d:fDs(u.at)}):t('pj_att_noupd0'),tag:{tone:p.health==='offtrack'?'bad':'warn',label:t('pj_h_'+p.health)},act:'pj_open',data:{id:p.id,tab:'updates'}})});
  if(canE())M.projects.filter(p=>p.status==='active'&&p.health==='ontrack').forEach(p=>{const u=lastUpd(p.id);const n=u?days(u.at,now):days(p.at,now);if(n>14)att.push({icon:'campaign',tone:'ter',title:p.name,sub:t('pj_att_noupd',{n}),tag:{tone:'info',label:t('pj_post')},act:'pj_open',data:{id:p.id,tab:'updates'}})});
  const late=myOpen().filter(overdue);if(late.length)att.push({icon:'event_busy',tone:'hi',title:t('pj_att_mine',{n:late.length}),sub:t('mod_projects'),tag:{tone:'bad',label:t('pj_late')},act:'pj_mine'});
  M.permits.filter(pm=>{const p=proj(pm.p);return p&&isOpen(p)&&(expSoon(pm)||pm.status==='denied')}).forEach(pm=>att.push({icon:'description',tone:pm.status==='denied'?'hi':'md',title:pm.type,sub:(proj(pm.p)||{}).name+' · '+(pm.status==='denied'?t('pj_att_denied'):t('pj_att_permit',{d:fD(pm.exp)})),tag:{tone:pm.status==='denied'?'bad':'warn',label:t('pj_review')},act:'pj_open',data:{id:pm.p,tab:'permits'}}));
  const in30=new Date(+today()+30*DAYMS);
  const up=M.phases.filter(x=>x.kind==='milestone'&&!isDone(x)&&x.end&&x.end>=today()&&x.end<=in30&&isOpen(proj(x.p)||{})).map(x=>({date:x.end,title:x.name,sub:t('pj_ms_up',{p:(proj(x.p)||{}).name}),act:'pj_open',data:{id:x.p,tab:'timeline'}}));
  const recent=M.updates.filter(u=>days(u.at,now)<=30&&proj(u.p)).slice(0,3);
  const cards=recent.length?[`<section class="section pj_homecard"><div class="section-h"><h2 class="t-title-m pj_h">${t('pj_home_upd')}</h2></div><div class="list">${recent.map(u=>`<button class="li st" data-act="pj_open" data-id="${u.p}" data-tab="updates"><span class="lead sq ${u.health==='ontrack'?'ter':u.health==='atrisk'?'md':'hi'}">${ms(KIND_IC[(proj(u.p)||{}).kind]||'assignment')}</span><span class="grow"><div class="t-body-l">${esc(proj(u.p).name)}</div><div class="t-body-m muted pj_ell">${esc(u.summary)}</div></span>${hTag(u.health)}</button>`).join('')}</div></section>`]:[];
  const act=M.projects.filter(p=>p.status==='active');
  return{tiles:[{icon:'assignment',value:act.length,label:t('pj_h_tile'),act:'go',data:{v:'projects'},alert:act.some(p=>p.health==='offtrack')}],cards,upcoming:up,attention:att}},
 search(q){if(!sync())return[];const m=(...a)=>a.join(' ').toLowerCase().includes(q);const R=[];
  M.projects.forEach(p=>{if(m(p.name,p.owner,p.sponsor))R.push({icon:KIND_IC[p.kind],title:p.name,sub:t('pj_s_proj')+' · '+t('pj_s_'+p.status),act:'pj_open',data:{id:p.id}})});
  M.tasks.forEach(x=>{if(m(x.title,x.who))R.push({icon:'task_alt',title:x.title,sub:t('pj_s_task')+' · '+((proj(x.p)||{}).name||''),act:'pj_opentask',data:{id:x.id}})});
  return R.slice(0,6)},
 create(){return canE()?[{icon:'assignment',label:t('pj_new_project'),act:'pj_newproj'},...(M.projects.length?[{icon:'add_task',label:t('pj_new_task'),act:'pj_newtask'}]:[])]:[]},
 fab(){if(!canE()||!sync())return null;if(st.page==='mine')return null;if(st.page!=='project'||!proj(st.id))return M.projects.length?{icon:'add',label:t('pj_new_project'),act:'pj_newproj'}:null;
  const id=st.id,empty={tasks:!tasksOf(id).length,timeline:!phasesOf(id).length,budget:!of(M.budget,id).length,risks:!of(M.risks,id).length,decisions:!of(M.decisions,id).length,permits:!of(M.permits,id).length}[st.tab];if(empty)return null;
  const F={overview:['add_task','pj_new_task','pj_newtask'],tasks:['add_task','pj_new_task','pj_newtask'],timeline:['add','pj_new_phase','pj_newphase'],budget:['add','pj_add_budget','pj_newbudget'],risks:['add','pj_add_risk','pj_newrisk'],decisions:['add','pj_add_dec','pj_newdec'],permits:['add','pj_add_permit','pj_newpermit']}[st.tab];
  return F?{icon:F[0],label:t(F[1]),act:F[2]}:null},
 actions:Object.assign(A,{pj_opentask:d=>{const x=task(d.id);if(!x)return;st.page='project';st.id=x.p;st.tab='tasks';go('projects');taskDlg(x.id)}}),
 onInput(e){const id=e.target.id||'';if(id.startsWith('pj_f_')){st.f[id.slice(5)]=e.target.value;return true}return false},
 onChange(e){const id=e.target.id||'';if(id.startsWith('pj_f_')){st.f[id.slice(5)]=e.target.value;if(id==='pj_f_project'&&st.redraw){st.f.phaseId='';st.redraw()}return true}return false}
});
})();
