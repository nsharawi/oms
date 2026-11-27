/* Funeral services: janazah case files, ghusl teams, burial plots, funeral fund. Prefix fn_. */
(function(){
const {register,t,L,P,esc,ms,NM,initials,money,fDay,fTime,kv,deptHead,listItem,closeDlg,head,snack,render,go}=MH;
const openDlg=h=>MH.openDlg(h.replace(/class="dlg-body"/g,'class="dlg-body fn-dlg"'));
const $=s=>document.querySelector(s);
const nowD=()=>new Date();
const dayStart=(off=0)=>{const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()+off);return d};
const isoDay=d=>{const p=n=>String(n).padStart(2,'0');return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`};
const cents=x=>Math.round((+x||0)*100);
const STEPS=['dc','permit','transport','ghusl','kafan','salah','burial'];
const SICON={dc:'description',permit:'verified',transport:'local_shipping',ghusl:'water_drop',kafan:'checkroom',salah:'mosque',burial:'landscape'};
const PRAYERS=['fajr','dhuhr','asr','maghrib','isha'];
const CK=['kafan','transport','plot','open','permit'];
const S0=()=>Object.fromEntries(STEPS.map(k=>[k,{by:null,at:null}]));
const steps=(o)=>{const s=S0();for(const k in o)s[k]=o[k];return s};

/* ---------- state (UI only) and data from SQL Connect ---------- */
const st=MH.state.funeral={tab:'cases',filter:'active',caseId:null,sec:null,pv:'display',note:'',ch:{display:true,sms:true,email:true},jd:null,sel:[],paidTmp:false,ng:'m',ctab:'over',day:0,
 dir:{q:'',state:'',type:'all',res:null,err:''},pickCem:null,_src:null,cases:[],members:[],plots:[],sections:[],fund:{entries:[]},vehicles:[],staff:[],trips:[]};
const canE=()=>MH.can('funeral','edit'),canM=()=>MH.can('funeral','manage');
const wsLoad=()=>MH.loader('funeral.ws',()=>MH.db.q('FnWorkspace',{}));
const annLoad=()=>MH.loader('funeral.ann',()=>MH.db.q('FnAnnouncements',{}));
const TP=x=>P(x||'',x||'');
const tsd=x=>x?new Date(x):null;
function hydrate(d){if(!d||st._src===d)return;st._src=d;
 const by=(rows,f)=>{const o={};for(const r of rows||[]){const k=f(r);(o[k]=o[k]||[]).push(r)}return o};
 const steps=by(d.fnCaseSteps,r=>r.funeralCase.id),team=by(d.fnCaseTeams,r=>r.funeralCase.id),con=by(d.fnContacts,r=>r.funeralCase.id),docs=by(d.fnDocuments,r=>r.funeralCase.id),cus=by(d.fnCustodies,r=>r.funeralCase.id);
 const prow={};for(const r of d.fnPlots||[])prow[r.section.id+':'+r.number]=r;
 st.sections=d.fnSections||[];st.plots=[];const plotOfCase={};
 for(const sc of st.sections)for(let n=1;n<=sc.plotCount;n++){const r=prow[sc.id+':'+n];const p={id:sc.id+':'+n,secId:sc.id,sec:sc.code,n,st:r?r.status:'avail',caseId:r&&r.funeralCase?r.funeralCase.id:null,holder:r&&r.holderName?TP(r.holderName):null,phone:r&&r.holderPhone||'',since:r?tsd(r.reservedAt):null};
  st.plots.push(p);if(p.caseId)plotOfCase[p.caseId]=p.id}
 if(!st.sections.find(x=>x.id===st.sec))st.sec=st.sections[0]?st.sections[0].id:null;
 st.members=(d.fnTeamMembers||[]).map(m=>({id:m.id,n:TP(m.name),g:m.gender,on:m.onCall,lead:m.isLead,phone:m.phone}));
 st.cases=(d.fnCases||[]).map(x=>{const S=S0();for(const r of steps[x.id]||[])S[r.step]={by:r.responsible||'',at:tsd(r.doneAt)};
  const dc={vs11:'ns',vs9:'ns',rtc:'ns',sgs:'ns',auth:'ns'},v={};for(const r of docs[x.id]||[]){dc[r.doc]=r.status;if(r.values&&typeof r.values==='object')Object.assign(v,r.values)}
  return {id:x.id,name:TP(x.name),g:x.gender,age:x.age,dod:new Date(x.diedAt),pt:x.placeType,place:TP(x.placeName||'—'),rel:x.releaseStatus,coord:x.coordinator||'',
   nok:{name:TP(x.nokName),rel:TP(x.nokRelation||'—'),phone:x.nokPhone},contacts:(con[x.id]||[]).map(k=>({name:TP(k.name),rel:TP(k.relation||'—'),phone:k.phone})),
   steps:S,team:(team[x.id]||[]).map(r=>r.member.id),jan:x.janazahAt?{at:new Date(x.janazahAt),pr:x.janazahPrayer,place:x.janazahPlace||'hall'}:null,announced:!!x.announcedAt,
   plot:plotOfCase[x.id]||null,cost:{kafan:x.costKafan/100,transport:x.costTransport/100,plot:x.costPlot/100,open:x.costOpen/100,permit:x.costPermit/100},fund:x.fundCents/100,paid:x.familyPaid,
   taz:x.tazWhere?{where:TP(x.tazWhere),days:TP(x.tazDays),times:TP(x.tazTimes)}:null,dob:x.birthDate?new Date(x.birthDate+'T12:00'):null,cor:x.coronerStatus,medAt:tsd(x.medicalCertifiedAt),
   refrig:x.refrigerated,gpl:x.gplGiven,box:x.containerRule,fe:{name:x.feName||'',lic:x.feLicense||'',addr:x.feAddress||''},fd:{name:x.fdName||'',lic:x.fdLicense||''},rtc:{name:x.rtcName||'',rel:x.rtcRelation||'',cat:x.rtcCategory||0},
   docs:dc,v,cem:x.cemKind==='own'?{kind:'own'}:x.cemKind==='dir'?{kind:'dir',id:x.cemDirId,name:x.cemName,city:x.cemCity,state:x.cemState}:null,
   custody:(cus[x.id]||[]).map(h=>({at:new Date(h.at),from:TP(h.fromParty),to:TP(h.toParty),by:h.staffName,note:h.note||''}))}});
 st.fund={entries:(d.fnFundEntries||[]).map(e=>({id:e.id,kind:e.kind,amt:e.amountCents/100,src:e.source?TP(e.source):null,d:new Date(e.receivedAt)}))};
 st.vehicles=(d.fnVehicles||[]).map(v=>({id:v.id,kind:v.kind,name:TP(v.name),plate:v.plate,cap:v.capacity,maint:v.inMaintenance,miles:v.miles,svc:v.serviceDue?new Date(v.serviceDue+'T12:00'):null}));
 st.staff=(d.fnStaffs||[]).map(x=>({id:x.id,n:TP(x.name),role:x.role,lic:x.license||'',est:x.isEstablishment}));
 st.trips=(d.fnTrips||[]).map(x=>({id:x.id,caseId:x.funeralCase.id,kind:x.kind,veh:x.vehicle.id,drv:x.driver.id,from:TP(x.fromPlace),to:TP(x.toPlace),at:new Date(x.startsAt),dur:x.durationMin,status:x.status,permit:x.permitOnBoard}));
 if(st.caseId&&!st.cases.find(c=>c.id===st.caseId))st.caseId=null}
const ready=()=>{if(!canE())return false;const l=wsLoad();if(l.data)hydrate(l.data);return !!l.data};
const mut=(name,vars,opt={})=>MH.mutate(name,vars,{invalidate:['funeral.'],...opt});
const orgName=()=>MH.org?(MH.lang==='ar'&&MH.org.nameAr?MH.org.nameAr:MH.org.name):'';

/* ---------- helpers ---------- */
const cOf=id=>st.cases.find(c=>c.id===id);
const cur=()=>cOf(st.caseId);
const pOf=id=>st.plots.find(p=>p.id===id);
const mOf=id=>st.members.find(m=>m.id===id);
const isDone=c=>!!c.steps.burial.at;
const doneN=c=>STEPS.filter(k=>c.steps[k].at).length;
const nextK=c=>STEPS.find(k=>!c.steps[k].at);
const active=()=>st.cases.filter(c=>!isDone(c));
const teamName=g=>t(g==='m'?'fn_bros':'fn_sis');
const total=c=>CK.reduce((a,k)=>a+(+c.cost[k]||0),0);
const famPays=c=>Math.max(0,total(c)-c.fund);
const bal=()=>st.fund.entries.reduce((a,g)=>a+g.amt,0)-st.cases.reduce((a,c)=>a+c.fund,0);
const who=b=>b||'';
const avail=()=>st.plots.filter(p=>p.st==='avail');
const plotLbl=id=>{const p=pOf(id);return p?t('fn_plotLbl',{s:p.sec,n:p.n}):''};
const secOf=id=>st.sections.find(x=>x.id===id);
const janDate=c=>c.jan.at;
const prName=(pr,d)=>t(pr==='jumuah'||(d&&d.getDay()===5&&pr==='dhuhr')?'fn_pr_jumuah':'fn_pr_'+pr);
const janLine=c=>{const d=janDate(c);return t('fn_janLine',{day:fDay(d),pr:prName(c.jan.pr,d),time:fTime(d)})};
const relTag=r=>`<span class="tag ${r==='released'?'ok':r==='coroner'?'bad':'warn'}">${t('fn_rel_'+r)}</span>`;
const digits=s=>String(s).replace(/\D/g,'').length;
const errBox=m=>m?`<div class="fn-err" role="alert">${ms('error')}<span>${esc(m)}</span></div>`:'';
const sel=(id,lbl,opts,val,err)=>`<label class="tf ${err?'err':''}"><select id="${id}">${opts.map(([v,l])=>`<option value="${esc(v)}" ${String(v)===String(val??'')?'selected':''}>${esc(l)}</option>`).join('')}</select><span class="lbl">${lbl}</span><span class="trail">${ms('arrow_drop_down')}</span>${err?`<span class="help">${esc(err)}</span>`:''}</label>`;
const inp=(id,lbl,val,err,extra='',help='')=>`<label class="tf ${err?'err':''}"><input id="${id}" value="${esc(val??'')}" ${extra}><span class="lbl">${lbl}</span>${err?`<span class="help">${esc(err)}</span>`:help?`<span class="help">${esc(help)}</span>`:''}</label>`;
const val=id=>{const e=$('#'+id);return e?e.value.trim():''};
const foot=(btns)=>`<div class="dlg-foot"><button class="btn text st" data-act="closeDlg">${t('fn_cancel')}</button>${btns}</div>`;
const PEOPLE=cur=>{const names=[t('fn_fh'),...st.staff.map(x=>x.n.en),...st.members.map(x=>x.n.en)];if(cur&&!names.includes(cur))names.push(cur);return [['',t('fn_choose')],...[...new Set(names)].map(n=>[n,n])]};
const plotCls=p=>p.st==='avail'?'':p.st==='occ'?'occ':p.caseId?'case':'res';

/* ---------- list page ---------- */
function caseRow(c){const n=doneN(c),k=nextK(c);
 const tag=isDone(c)?`<span class="tag neutral">${ms('check')}${t('fn_fDone')}</span>`:c.rel!=='released'?relTag(c.rel):c.announced?`<span class="tag info">${t('fn_announced')}</span>`:`<span class="tag warn">${t('fn_notAnn')}</span>`;
 const sub=isDone(c)?t('fn_buried',{d:fDay(c.steps.burial.at)}):t('fn_next',{s:t('fn_s_'+k)})+' · '+t('fn_stepOf',{a:n,b:7});
 return `<button class="li st" data-act="fn_open" data-id="${c.id}"><span class="avatar">${esc(initials(L(c.name)))}</span><span class="grow"><div class="t-body-l">${esc(L(c.name))}</div><div class="t-body-m muted">${esc(sub)}</div><div class="bar" style="margin-top:6px;max-width:240px"><i style="width:${n/7*100}%"></i></div></span>${tag}</button>`}
function casesTab(){if(!st.cases.length)return MH.emptyView('mosque',t('fn_emptyCases'),t('fn_emptyCasesSub'),`<button class="btn filled has-icon st" data-act="fn_new">${ms('add')}${t('fn_newCase')}</button>`);const f=st.filter;const list=st.cases.filter(c=>f==='all'||(f==='done')===isDone(c)).sort((a,b)=>isDone(a)-isDone(b)||b.dod-a.dod);
 return `<div class="chips" role="group">${['active','done','all'].map(k=>`<button class="chip st ${f===k?'on':''}" data-act="fn_filter" data-v="${k}" aria-pressed="${f===k}">${f===k?ms('check'):''}${t('fn_f'+k[0].toUpperCase()+k.slice(1))}</button>`).join('')}</div>
 <div class="list" style="margin-top:12px">${list.map(caseRow).join('')||`<div class="empty">${t('fn_noCases')}</div>`}</div>`}
function teamCard(g){const ms_=st.members.filter(m=>m.g===g);const busy=new Set(active().flatMap(c=>c.team));
 return `<div class="card outlined"><div class="section-h"><div class="t-title-m">${teamName(g)}</div><span class="tag ok num">${t('fn_onCallN',{n:ms_.filter(m=>m.on).length})}</span></div>
 ${ms_.length?'':`<div class="t-body-m muted">${t('fn_noMembers')}</div>`}${ms_.map(m=>`<div class="fn-mem"><span class="avatar">${esc(initials(L(m.n)))}</span><div class="grow"><div class="t-body-l">${esc(L(m.n))}</div><div class="t-body-s muted num" dir="ltr" style="text-align:start">${esc(m.phone)}</div><div class="fn-tags">${m.lead?`<span class="tag info">${t('fn_lead')}</span>`:''}${busy.has(m.id)?`<span class="tag warn">${t('fn_busy')}</span>`:''}</div></div><button type="button" class="switch ${m.on?'on':''}" role="switch" aria-checked="${m.on}" aria-label="${esc(t('fn_onCall')+': '+L(m.n))}" data-act="fn_onc" data-id="${m.id}"></button></div>`).join('')}</div>`}
function teamsTab(){if(!st.members.length)return MH.emptyView('volunteer_activism',t('fn_emptyTeam'),t('fn_emptyTeamSub'),`<button class="btn filled has-icon st" data-act="fn_mem">${ms('person_add')}${t('fn_mem')}</button>`);return `<div class="phone-note">${ms('info')}<div class="t-body-m">${t('fn_rosterNote')}</div></div>
 <div class="section-h"><div class="t-title-m">${t('fn_onCall')}</div><button class="btn text has-icon st desk-only" data-act="fn_mem">${ms('person_add')}${t('fn_mem')}</button></div>
 <div class="team-grid">${teamCard('m')}${teamCard('f')}</div>`}
function grid(sec,act){const so=secOf(sec);if(!so)return '';return `<div class="fn-gridwrap"><div class="fn-grid" role="group" aria-label="${esc(t('fn_secN',{s:so.code}))}">${st.plots.filter(p=>p.secId===sec).map(p=>`<button class="fn-plot st ${plotCls(p)}" data-act="${act}" data-id="${p.id}" aria-label="${esc(p.id+' · '+t(p.st==='avail'?'fn_avail':p.st==='occ'?'fn_occupied':'fn_reserved'))}"><span class="num">${p.n}</span></button>`).join('')}</div></div>`}
const legend=()=>`<div class="fn-legend">${[['','fn_avail'],['case','fn_forCase'],['res','fn_reserved'],['occ','fn_occupied']].map(([c,k])=>`<span><i class="fn-sw ${c}"></i>${t(k)}</span>`).join('')}</div>`;
const secChips=act=>`<div class="chips">${st.sections.map(so=>{const s=so.id;return `<button class="chip st ${st.sec===s?'on':''}" data-act="${act}" data-v="${s}" aria-pressed="${st.sec===s}">${st.sec===s?ms('check'):''}${esc(t('fn_secN',{s:so.code}))}<span class="muted num">· ${st.plots.filter(p=>p.secId===s&&p.st==='avail').length}</span></button>`}).join('')}</div>`;
function plotsTab(){const addSec=canM()?`<button class="btn tonal has-icon st" data-act="fn_addSec">${ms('add')}${t('fn_addSection')}</button>`:'';
 if(!st.sections.length)return MH.emptyView('grid_view',t('fn_emptySections'),t(canM()?'fn_emptySectionsSub':'fn_emptySectionsAsk'),addSec);
 const so=secOf(st.sec),pre=st.plots.filter(p=>p.st==='res'&&p.holder);
 return `<div class="card outlined fn-card"><div style="display:flex;gap:16px;align-items:center;flex-wrap:wrap"><span class="lead sq ter">${ms('landscape')}</span><div style="min-width:0;flex:1"><div class="t-title-m">${esc(so.cemetery)}</div><div class="t-body-m muted">${esc(so.address||'')}</div></div>${addSec}</div>
 <div class="divider"></div>${secChips('fn_sec')}<div style="margin:12px 0 8px">${legend()}</div>${grid(st.sec,'fn_plot')}</div>
 <section class="section"><div class="section-h"><div class="t-title-m">${t('fn_preRes')}</div><button class="btn text has-icon st desk-only" data-act="fn_reserve">${ms('bookmark_add')}${t('fn_reservePlot')}</button></div>
 <div class="list">${pre.map(p=>listItem({icon:'bookmark',tone:'md',sq:true,title:L(p.holder),sub:plotLbl(p.id)+(p.since?' · '+t('fn_since',{d:fDay(p.since)}):''),act:'fn_plot',data:{id:p.id}})).join('')||`<div class="empty">${t('fn_noPre')}</div>`}</div></section>`}
function fundTab(){const raised=st.fund.entries.filter(g=>g.kind==='gift').reduce((a,g)=>a+g.amt,0),out=st.cases.reduce((a,c)=>a+c.fund,0);
 const led=[...st.fund.entries.map(g=>({d:g.d,ic:g.kind==='opening'?'account_balance':'add_circle',tone:g.kind==='opening'?'ter':'pri',ti:g.src?L(g.src):t(g.kind==='opening'?'fn_opening':'fn_anon'),amt:'+'+money(g.amt)})),...st.cases.filter(c=>c.fund>0).map(c=>({d:c.steps.burial.at||c.dod,ic:'remove_circle',tone:'lo',ti:t('fn_payout',{n:L(c.name)}),amt:'−'+money(c.fund),id:c.id}))].sort((a,b)=>b.d-a.d);
 return `<div class="feature"><div class="section-h"><div><div class="t-label-l muted">${t('fn_balance')}</div><div class="t-display num">${money(bal())}</div></div><button class="btn tonal has-icon st desk-only" data-act="fn_gift">${ms('add')}${t('fn_gift')}</button></div>
 <div class="mini-stats" style="margin:0"><div><b class="num">${money(raised)}</b><span>${t('fn_raised')}</span></div><div><b class="num">${money(out)}</b><span>${t('fn_paidOut')}</span></div><div><b class="num">${st.cases.filter(c=>c.fund>0).length}</b><span>${t('fn_helped')}</span></div></div></div>
 <section class="section"><div class="section-h"><div class="t-title-m">${t('fn_caseCosts')}</div></div><div class="list">${st.cases.map(c=>`<button class="li st" data-act="fn_cost" data-id="${c.id}"><span class="lead sq lo">${ms('receipt_long')}</span><span class="grow"><div class="t-body-l">${esc(L(c.name))}</div><div class="t-body-m muted num">${t('fn_total')} ${money(total(c))} · ${t('fn_fundCovers')} ${money(c.fund)}</div></span>${c.paid||!famPays(c)?`<span class="tag ok">${t('fn_paid')}</span>`:`<span class="tag warn num">${esc(t('fn_due',{a:money(famPays(c))}))}</span>`}</button>`).join('')||`<div class="empty">${t('fn_noCases')}</div>`}</div></section>
 <section class="section"><div class="section-h"><div class="t-title-m">${t('fn_activity')}</div></div><div class="list">${led.map(x=>`<div class="li"><span class="lead ${x.tone}">${ms(x.ic)}</span><span class="grow"><div class="t-body-l">${esc(x.ti)}</div><div class="t-body-m muted">${esc(fDay(x.d))}</div></span><span class="t-label-l num">${x.amt}</span></div>`).join('')||MH.emptyView('savings',t('fn_emptyFund'),t('fn_emptyFundSub'),`<button class="btn tonal has-icon st" data-act="fn_gift">${ms('add')}${t('fn_gift')}</button>`)}</div></section>`}
function listView(){const tabs=[['cases',active().length],['teams',st.members.filter(m=>m.on).length],['dispatch',st.trips.filter(x=>x.status!=='deliv').length],['plots',avail().length],['dir',null],['fund',null],['rules',null]];
 const body=st.tab==='teams'?teamsTab():st.tab==='plots'?plotsTab():st.tab==='fund'?fundTab():st.tab==='dispatch'?dispatchTab():st.tab==='dir'?dirTab():st.tab==='rules'?rulesTab():casesTab();
 return deptHead(t('mod_funeral'),'go','departments',`<button class="btn filled has-icon st desk-only" data-act="fn_new">${ms('add')}${t('fn_newCase')}</button>`)+
 MH.tiles([['assignment',active().length,t('fn_tActive')],['landscape',avail().length,t('fn_tPlots')],['volunteer_activism',st.members.filter(m=>m.on).length,t('fn_tOnCall')],['savings',money(bal()),t('fn_tFund')]])+
 `<div class="tabs section" role="tablist">${tabs.map(([k,n])=>`<button class="tab st ${st.tab===k?'on':''}" role="tab" aria-selected="${st.tab===k}" data-act="fn_tab" data-v="${k}">${t('fn_'+k)}${n!=null?`<span class="count num">${n}</span>`:''}</button>`).join('')}</div>${body}`}

/* ---------- case page ---------- */
const STEP_RULES={dc:['r_med','r_reg'],permit:['r_perm'],transport:['r_lic','r_ref','r_home'],ghusl:[],kafan:['r_box'],salah:[],burial:['r_perm','r_acc','r_box']};
const STEP_BLOCK={permit:'dc',burial:'permit'};
function stepMeta(c,k){const on=!!c.steps[k].at,out=[];
 if(k==='dc'&&!on){const due=new Date(+c.dod+8*DAY);out.push(`<span class="tag ${nowD()>due?'bad':'warn'}">${ms('schedule','sm')}${esc(t(nowD()>due?'fn_overdueBy':'fn_dueBy',{d:fDay(due)}))}</span>`)}
 const b=STEP_BLOCK[k];if(b&&!on&&!c.steps[b].at)out.push(`<span class="tag neutral">${ms('lock','sm')}${esc(t('fn_blocked',{s:t('fn_s_'+b)}))}</span>`);
 const r=STEP_RULES[k];return `<div class="fn-meta">${out.join('')}${r.length?r.map(id=>`<span class="fn-cite-s">${esc(RULE(id).cite.replace('Cal. Health & Safety Code','HSC').replace('Cal. Bus. & Prof. Code','B&P').replace('Cemetery and Funeral Bureau, Consumer Guide','CFB Consumer Guide').replace('16 Cal. Code Regs.','16 CCR'))}</span>`).join(''):`<span class="fn-cite-s">${t('fn_masjidPractice')}</span>`}</div>`}
function stepRow(c,k){const s=c.steps[k],on=!!s.at;
 const sub=on?t('fn_doneBy',{n:who(s.by)||'—',d:fDay(s.at)+' '+fTime(s.at)}):s.by?t('fn_respBy',{n:who(s.by)}):t('fn_unassigned');
 return `<button class="li st fn-step ${on?'done':''}" data-act="fn_step" data-k="${k}"><span class="fn-ck ${on?'on':''}">${ms(on?'check':SICON[k],'sm')}</span><span class="grow"><div class="t-body-l">${t('fn_s_'+k)}</div><div class="t-body-m muted">${esc(sub)}</div>${stepMeta(c,k)}</span>${!on&&k===nextK(c)?`<span class="tag info">${t('fn_nextStep')}</span>`:''}</button>`}
const sideCard=(icon,title,body,btn)=>`<div class="card outlined fn-card"><div class="section-h" style="margin:0"><div style="display:flex;gap:12px;align-items:center;min-width:0">${ms(icon,'muted')}<div class="t-title-m">${title}</div></div>${btn||''}</div>${body}</div>`;
const tbtn=(act,label,icon='edit')=>`<button class="btn text has-icon st" data-act="${act}">${ms(icon)}${label}</button>`;
function caseView(){const c=cur();if(!c){st.caseId=null;return listView()}
 const n=doneN(c),k=nextK(c),done=isDone(c);
 const next=done?`<div class="fn-next">${ms('check_circle','fill')}<div class="grow t-body-l">${t('fn_allDone')}</div></div>`:
  `<div class="fn-next"><span class="lead pri">${ms(SICON[k])}</span><div class="grow"><div class="t-label-m muted">${t('fn_nextStep')}</div><div class="t-title-m">${t('fn_s_'+k)}</div><div class="t-body-m muted">${esc(c.steps[k].by?t('fn_respBy',{n:who(c.steps[k].by)}):t('fn_unassigned'))}</div></div><button class="btn filled has-icon st" data-act="fn_stepDone" data-k="${k}">${ms('check')}${t('fn_markDone')}</button></div>`;

 return deptHead(t('fn_caseFile'),'fn_back','')+`
 <div class="card outlined fn-card fn-hero"><div class="t-body-m muted">${t('fn_inna')}</div><div class="t-headline">${esc(L(c.name))}</div>
  <div class="t-body-m muted">${[c.age!=null?t('fn_ageN',{n:c.age}):'',t(c.g==='m'?'fn_male':'fn_female'),t('fn_died',{d:fDay(c.dod)})].filter(Boolean).join(' · ')}</div>
  <div class="fn-tags">${relTag(c.rel)}<span class="tag neutral">${ms('group','sm')}${teamName(c.g)}</span>${c.jan?`<span class="tag ${c.announced?'info':'warn'}">${t(c.announced?'fn_announced':'fn_notAnn')}</span>`:''}</div>
  <div><div class="bar thick"><i style="width:${n/7*100}%"></i></div><div class="t-body-s muted num" style="margin-top:4px">${t('fn_stepOf',{a:n,b:7})}</div></div>
  ${next}
  <div class="btn-row"><button class="btn tonal has-icon st" data-act="fn_jan">${ms('event')}${t('fn_schedule')}</button><button class="btn tonal has-icon st" data-act="fn_ann">${ms('campaign')}${t('fn_announce')}</button><button class="btn outlined has-icon st" data-act="fn_sheet">${ms('article')}${t('fn_sheet')}</button></div></div>
 <div class="tabs section" role="tablist">${[['over',null],['comp',compBad(c)],['docs',FORMS.filter(f=>!['cp','fd'].includes(c.docs[f.id])).length],['cust',c.custody.length]].map(([k,n])=>`<button class="tab st ${st.ctab===k?'on':''}" role="tab" aria-selected="${st.ctab===k}" data-act="fn_ctab" data-v="${k}">${t('fn_ct_'+k)}${n?`<span class="count num">${n}</span>`:''}</button>`).join('')}</div>
 ${st.ctab==='comp'?compTab(c):st.ctab==='docs'?docsTab(c):st.ctab==='cust'?custodyTab(c):overview(c)}`}
function overview(c){const done=isDone(c),tm=c.team.map(mOf).filter(Boolean);
 const plot=c.cem?`<div class="t-body-l">${esc(c.cem.kind==='own'?((c.plot?secOf(pOf(c.plot).secId):st.sections[0])||{cemetery:''}).cemetery:c.cem.name)}</div><div class="t-body-m muted">${esc(c.cem.kind==='own'?(c.plot?plotLbl(c.plot):t('fn_noPlot')):[c.cem.city,c.cem.state].filter(Boolean).join(', '))}</div>`:`<div class="t-body-m muted">${t('fn_noCemYet')}</div>`;
 const contacts=[{...c.nok,nok:true},...c.contacts].map(x=>`<div class="fn-mem"><span class="avatar">${esc(initials(L(x.name)))}</span><div class="grow"><div class="t-body-l">${esc(L(x.name))}</div><div class="t-body-s muted">${esc(L(x.rel))} · <span dir="ltr">${esc(x.phone)}</span></div></div>${x.nok?`<span class="tag info">${t('fn_nok')}</span>`:''}</div>`).join('');
 return `<div class="cols" style="margin-top:-12px">
  <section class="section"><div class="section-h"><div class="t-title-m">${t('fn_workflow')}</div></div><div class="list">${STEPS.map(s=>stepRow(c,s)).join('')}</div></section>
  <section class="section fn-side">
   ${sideCard('mosque',t('fn_janazah'),c.jan?`<div class="t-body-l">${esc(janLine(c))}</div><div class="t-body-m muted">${t(c.jan.place==='yard'?'fn_yard':'fn_hall')}</div>`:`<div class="t-body-m muted">${t('fn_notSched')}</div>`,tbtn('fn_jan',t(c.jan?'fn_change':'fn_schedShort')))}
   ${sideCard('group',t('fn_team')+' · '+teamName(c.g),tm.length?tm.map(m=>`<div class="t-body-l">${esc(L(m.n))}${m.lead?` <span class="tag info">${t('fn_lead')}</span>`:''}</div>`).join(''):`<div class="t-body-m muted">${t('fn_noTeam')}</div>`,done?'':tbtn('fn_team',t('fn_assign'),'person_add'))}
   ${sideCard('landscape',t('fn_cemT'),plot+(done?'':`<div class="btn-row"><button class="btn text has-icon st" data-act="fn_pickDir">${ms('travel_explore')}${t('fn_dirBtn')}</button><button class="btn text has-icon st" data-act="fn_useOwn">${ms('grid_view')}${t('fn_ownBtn')}</button></div>`))}
   ${sideCard('payments',t('fn_costs'),`<div class="fn-amt"><span>${t('fn_total')}</span><b class="num">${money(total(c))}</b></div><div class="fn-amt"><span>${t('fn_fundCovers')}</span><b class="num">${money(c.fund)}</b></div><div class="fn-amt"><span>${t('fn_famPays')}</span><span>${c.paid||!famPays(c)?`<span class="tag ok">${t('fn_paid')}</span>`:`<b class="num">${money(famPays(c))}</b>`}</span></div>`,tbtn('fn_cost',t('fn_edit')))}
   ${sideCard('family_restroom',t('fn_family'),contacts,tbtn('fn_contact',t('fn_addContact'),'person_add'))}
   ${sideCard('info',t('fn_details'),`${kv('location_on',t('fn_place'),esc(t('fn_pt_'+c.pt)+' · '+L(c.place)))}${kv('badge',t('fn_coord'),esc(who(c.coord)))}<div style="margin-top:8px">${sel('fn_rel',t('fn_relLbl'),['released','pending','coroner'].map(r=>[r,t('fn_rel_'+r)]),c.rel)}</div>`)}
  </section></div>`}

/* ---------- dialogs ---------- */
function gate(c,k){const s=c.steps;
 if(['transport','ghusl','kafan'].includes(k)&&c.rel!=='released')return t('fn_err_rel');
 if(k==='ghusl'&&c.team.length<2)return t('fn_err_team');
 if(k==='salah'&&!c.jan)return t('fn_err_jan');
 if(k==='burial'&&!s.permit.at)return t('fn_err_permit');
 if(k==='permit'&&!s.dc.at)return t('fn_err_dcFirst');
 if(k==='burial'&&!c.cem)return t('fn_err_cemFirst');
 if(k==='burial'&&c.cem.kind==='own'&&!c.plot)return t('fn_err_plot');
 return ''}
function stepDlg(k,err='',by){const c=cur(),s=c.steps[k];by=by??s.by;
 openDlg(head(t('fn_s_'+k))+`<div class="dlg-body">${errBox(err)}<div class="phone-note">${ms(SICON[k])}<div class="t-body-m">${t('fn_h_'+k)}</div></div>
 ${sel('fn_sBy',t('fn_resp'),PEOPLE(by),by)}
 ${s.at?kv('check_circle',t('fn_fDone'),esc(fDay(s.at)+' · '+fTime(s.at))):''}</div>
 ${foot(`<button class="btn tonal st" data-act="fn_stepSave" data-k="${k}">${t('fn_save')}</button>${s.at?(k==='burial'?'':`<button class="btn outlined st" data-act="fn_stepUndo" data-k="${k}">${t('fn_markUndone')}</button>`):`<button class="btn filled has-icon st" data-act="fn_stepDone" data-k="${k}" data-dlg="1">${ms('check')}${t('fn_markDone')}</button>`}`)}`)}
function teamDlg(err=''){const c=cur();const ms_=st.members.filter(m=>m.g===c.g).sort((a,b)=>b.on-a.on);
 openDlg(head(t('fn_team'))+`<div class="dlg-body">${errBox(err)}<p class="t-body-m muted" style="margin:0 0 8px">${esc(t('fn_teamOf',{t:teamName(c.g)}))}</p>
 ${ms_.map(m=>{const on=st.sel.includes(m.id);return `<button class="check-row st" role="checkbox" aria-checked="${on}" data-act="fn_tsel" data-id="${m.id}"><span class="cb ${on?'on':''}">${on?ms('check'):''}</span><span class="grow" style="flex:1">${esc(L(m.n))}</span>${m.on?`<span class="tag ok">${t('fn_onCall')}</span>`:''}</button>`}).join('')}</div>
 ${foot(`<button class="btn filled st" data-act="fn_teamSave">${t('fn_notify')}</button>`)}`)}
function janDlg(err=''){const c=cur(),j=st.jd;
 openDlg(head(t('fn_schedule'))+`<div class="dlg-body">${errBox(err)}${!c.steps.permit.at?`<div class="fn-warn">${ms('warning')}<span>${t('fn_warnPermit')}</span></div>`:''}<div class="form">
 <div class="row2">${inp('fn_jDate',t('fn_jDate'),j.date,'','type="date"')}${inp('fn_jTime',t('fn_jTime'),j.time,'','type="time"',t('fn_jTimeHelp'))}</div>
 <div><div class="t-label-l" style="margin-bottom:8px">${t('fn_prayer')}</div><div class="chips" style="flex-wrap:wrap">${[...PRAYERS,'jumuah'].map(p=>`<button class="chip st ${j.pr===p?'on':''}" data-act="fn_jPr" data-v="${p}" aria-pressed="${j.pr===p}">${j.pr===p?ms('check'):''}${t('fn_pr_'+p)}</button>`).join('')}</div></div>
 ${sel('fn_jPlace',t('fn_location'),[['hall',t('fn_hall')],['yard',t('fn_yard')]],j.place)}</div></div>
 ${foot(`<button class="btn filled st" data-act="fn_janSave">${t('fn_saveNext')}</button>`)}`)}
const janVals=()=>{const j=st.jd;j.date=val('fn_jDate');j.time=val('fn_jTime');j.place=val('fn_jPlace');return j};
function annParts(c){return {org:orgName(),inna:t('fn_inna'),n:L(c.name),j:janLine(c),loc:t(c.jan.place==='yard'?'fn_yard':'fn_hall'),b:c.cem?t('fn_burialAt',{p:burialName(c)})+' ':'',
 taz:c.taz?t('fn_tazLine',{w:L(c.taz.where),d:L(c.taz.days),t:L(c.taz.times)}):'',note:st.note?st.note+' ':'',p:t('fn_p_'+c.g),pf:t('fn_pf_'+c.g),v:t('fn_v_'+c.g)}}
function preview(){const c=cur(),a=annParts(c);
 if(st.pv==='display')return `<div class="fn-screen"><div class="t-body-m" style="opacity:.8">${esc(a.inna)}</div><div class="t-title-l">${esc(t('fn_janFor',{n:a.n}))}</div><div class="t-body-l">${esc(a.j)}</div><div class="t-body-m" style="opacity:.8">${esc(a.loc)}${c.cem?' · '+esc(burialName(c)):''}</div>${st.note?`<div class="t-body-s" style="opacity:.8">${esc(st.note)}</div>`:''}</div>`;
 if(st.pv==='sms'){const s=t('fn_smsT',a);return `<div class="fn-phone"><div class="fn-bubble">${esc(s)}</div><div class="t-body-s muted num">${t('fn_chars',{n:s.length,s:Math.ceil(s.length/(/[^\x00-\x7f]/.test(s)?67:153))})}</div></div>`}
 return `<div class="fn-mail"><div class="fn-mail-h"><div class="t-body-s muted">${t('fn_subjL')}</div><div class="t-title-s">${esc(t('fn_subj',{n:a.n}))}</div></div><div class="fn-mail-b t-body-m">${esc(t('fn_mail',{...a,note:st.note?st.note+'\n':''}))}</div></div>`}
function annDlg(err=''){
 openDlg(head(t('fn_composer'))+`<div class="dlg-body">${errBox(err)}
 <div class="seg full" role="tablist" style="margin-bottom:12px">${['display','sms','email'].map(k=>`<button class="st ${st.pv===k?'on':''}" role="tab" aria-selected="${st.pv===k}" data-act="fn_pv" data-v="${k}">${t('fn_'+k)}</button>`).join('')}</div>
 <div id="fn_prev">${preview()}</div>
 <div class="form" style="margin-top:20px"><label class="tf ${err===t('fn_err_note')?'err':''}"><textarea id="fn_aNote" maxlength="200" style="height:72px">${esc(st.note)}</textarea><span class="lbl">${t('fn_note')}</span><span class="help">${t(err===t('fn_err_note')?'fn_err_note':'fn_noteHelp')}</span></label></div>
 <div class="t-title-s" style="margin:16px 0 4px">${t('fn_sendTo')}</div>
 <div class="fn-warn" role="note">${ms('info')}<span>${t('fn_msgNotConnected')}</span></div>
 ${['display','sms','email'].map(k=>{const on=st.ch[k];return `<button class="check-row st" role="checkbox" aria-checked="${on}" data-act="fn_ch" data-v="${k}"><span class="cb ${on?'on':''}">${on?ms('check'):''}</span><span style="flex:1"><span class="t-body-l">${t('fn_'+k)}</span><br><span class="t-body-s muted">${t('fn_notConnected')}</span></span></button>`}).join('')}</div>
 ${foot(`<button class="btn filled has-icon st" data-act="fn_send">${ms('save')}${t('fn_recordAnn')}</button>`)}`)}
function pickDlg(){const c=cur();
 openDlg(head(t('fn_choosePlot'))+`<div class="dlg-body"><p class="t-body-m muted" style="margin:0 0 12px">${esc(t('fn_pickHelp',{n:L(c.name)}))}</p>${secChips('fn_pickSec')}<div style="margin:12px 0 8px">${legend()}</div>${grid(st.sec,'fn_pickPlot')}</div>`)}
function assignPlot(c,id,el){const p=pOf(id);return mut('FnAssignPlot',{caseId:c.id,sectionId:p.secId,number:p.n},{btn:el,close:true,success:t('fn_plotAssigned',{p:plotLbl(id),n:L(c.name)}),icon:'landscape'})}
function plotDlg(id,err={},v={}){const p=pOf(id);const c=p.caseId?cOf(p.caseId):null;
 const opts=[['',t('fn_choose')],...active().filter(x=>!x.plot||x.plot===id).map(x=>[x.id,L(x.name)])];
 const assignForm=`<div class="t-title-s" style="margin:8px 0 12px">${t('fn_assignCase')}</div><div class="form">${sel('fn_pCase',t('fn_case'),opts,v.cid,err.cid)}<div><button class="btn tonal st" data-act="fn_plotAssign" data-id="${id}">${t('fn_assign')}</button></div></div>`;
 let body='';
 if(p.st==='avail')body=`<div class="fn-tags" style="margin-bottom:8px"><span class="tag ok">${t('fn_avail')}</span></div>${assignForm}<div class="divider" style="margin:20px 0"></div>
  <div class="t-title-s" style="margin-bottom:12px">${t('fn_reserveMem')}</div><div class="form">${inp('fn_pName',t('fn_memName'),v.name,err.name)}${inp('fn_pPhone',t('fn_phone'),v.phone,err.phone,'type="tel" dir="ltr"')}<div><button class="btn tonal st" data-act="fn_plotRes" data-id="${id}">${t('fn_reserve')}</button></div></div>`;
 else if(p.st==='occ')body=`<span class="tag neutral">${t('fn_occupied')}</span><p class="t-body-l">${c?esc(L(c.name)):t('fn_occTxt')}</p>${c&&c.steps.burial.at?`<p class="t-body-m muted">${esc(t('fn_buried',{d:fDay(c.steps.burial.at)}))}</p>`:''}`;
 else if(c)body=`<span class="tag ok">${t('fn_forCase')}</span><p class="t-body-l">${esc(t('fn_resFor',{n:L(c.name)}))}</p><div class="btn-row"><button class="btn tonal st" data-act="fn_open" data-id="${c.id}">${t('fn_openCase')}</button><button class="btn outlined st" data-act="fn_plotRel" data-id="${id}">${t('fn_release')}</button></div>`;
 else body=`<span class="tag warn">${t('fn_reserved')}</span><p class="t-body-l">${esc(t('fn_preFor',{n:L(p.holder)}))}</p>${p.since?`<p class="t-body-m muted">${esc(t('fn_since',{d:fDay(p.since)}))}</p>`:''}${p.phone?`<p class="t-body-m muted" dir="ltr" style="text-align:start">${esc(p.phone)}</p>`:''}<div class="divider"></div>${assignForm}<div class="divider" style="margin:20px 0"></div><button class="btn outlined st" data-act="fn_plotRel" data-id="${id}">${t('fn_release')}</button>`;
 openDlg(head(t('fn_plotT',{id:plotLbl(id)}))+`<div class="dlg-body">${body}</div>`)}
function reserveDlg(err={},v={}){
 openDlg(head(t('fn_reservePlot'))+`<div class="dlg-body"><p class="t-body-m muted" style="margin:0 0 16px">${t('fn_resHelp')}</p><div class="form">
 ${sel('fn_rPlot',t('fn_plot'),[['',t('fn_choose')],...avail().map(p=>[p.id,plotLbl(p.id)])],v.pid,err.pid)}${inp('fn_pName',t('fn_memName'),v.name,err.name,'data-autofocus')}${inp('fn_pPhone',t('fn_phone'),v.phone,err.phone,'type="tel" dir="ltr"')}</div></div>
 ${foot(`<button class="btn filled st" data-act="fn_resSave">${t('fn_reserve')}</button>`)}`)}
function costDlg(id,err='',v){const c=cOf(id);v=v||{...c.cost,fund:c.fund};st.costId=id;
 openDlg(head(t('fn_costs')+' · '+esc(L(c.name)))+`<div class="dlg-body">${errBox(err)}<div class="form"><div class="row2">
 ${CK.map(k=>inp('fn_c_'+k,t('fn_c_'+k),v[k],'','type="number" min="0" step="0.01" inputmode="decimal"')).join('')}
 ${inp('fn_cFund',t('fn_fundAmt'),v.fund,'','type="number" min="0" step="0.01" inputmode="decimal"',t('fn_fundAvail',{a:money(bal()+c.fund)}))}</div>
 <div id="fn_cSum">${costSum(v)}</div>
 <div class="switch-row"><span class="t-body-l">${t('fn_famPaid')}</span><button type="button" class="switch ${st.paidTmp?'on':''}" role="switch" aria-checked="${st.paidTmp}" aria-label="${t('fn_famPaid')}" data-act="fn_paidT"></button></div></div></div>
 ${foot(`<button class="btn filled st" data-act="fn_costSave" data-id="${id}">${t('fn_save')}</button>`)}`)}
const costVals=()=>{const v={};CK.forEach(k=>v[k]=val('fn_c_'+k));v.fund=val('fn_cFund');return v};
function costSum(v){const tot=CK.reduce((a,k)=>a+(+v[k]||0),0),f=+v.fund||0;
 return `<div class="total-row"><span class="t-body-m">${t('fn_total')}</span><b class="num">${money(tot)}</b></div><div class="fn-amt" style="padding:8px 16px 0"><span>${t('fn_famPays')}</span><b class="num">${money(Math.max(0,tot-f))}</b></div>`}
function sheetDlg(){const c=cur();
 const rows=[[t('fn_janazah'),c.jan?janLine(c)+' · '+t(c.jan.place==='yard'?'fn_yard':'fn_hall'):t('fn_notSched')],[t('fn_cemT'),c.cem?burialName(c):t('fn_noCemYet')]];
 openDlg(head(t('fn_sheetT'))+`<div class="dlg-body"><div class="fn-sheet">
 <div style="display:flex;gap:12px;align-items:center"><span class="lead sq pri">${ms('mosque')}</span><div><div class="t-title-s">${esc(orgName())} · ${t('mod_funeral')}</div><div class="t-body-s muted">${t('fn_inna')}</div></div></div>
 <div class="t-title-l">${esc(t('fn_sheetFor',{n:L(c.name)}))}</div>
 ${rows.map(([k,v])=>`<div><div class="t-label-m muted">${k}</div><div class="t-body-l">${esc(v)}</div></div>`).join('')}
 <div><div class="t-title-s" style="margin-bottom:6px">${t('fn_expect')}</div><ol class="t-body-m">${['fn_e1','fn_e2','fn_e3','fn_e4'].map(k=>`<li>${esc(t(k,{t:teamName(c.g)}))}</li>`).join('')}<li>${esc(t(c.paid?'fn_e5p':'fn_e5',{a:money(famPays(c)),f:money(c.fund)}))}</li></ol></div>
 <div class="fn-taz"><div class="t-title-s">${t('fn_taz')}</div>${c.taz?`<div class="t-body-m">${esc(L(c.taz.where))}</div><div class="t-body-m">${esc(L(c.taz.days))}</div><div class="t-body-m">${esc(L(c.taz.times))}</div>`:`<div class="t-body-m muted">${t('fn_tazNone')}</div>`}</div>
 <div class="t-body-s muted">${esc(t('fn_coordLine',{n:who(c.coord)}))}</div></div></div>
 <div class="dlg-foot"><button class="btn text has-icon st" data-act="fn_taz">${ms('edit')}${t('fn_tazEdit')}</button><button class="btn filled has-icon st" data-act="fn_print">${ms('print')}${t('fn_print')}</button></div>`)}
function tazDlg(err={},v){const c=cur();v=v||(c.taz?{where:L(c.taz.where),days:L(c.taz.days),times:L(c.taz.times)}:{});
 openDlg(head(t('fn_tazEdit'),'arrow_back','fn_sheet')+`<div class="dlg-body"><div class="form">${inp('fn_tWhere',t('fn_where'),v.where,err.where,'data-autofocus')}${inp('fn_tDays',t('fn_days'),v.days,'','',t('fn_daysHelp'))}${inp('fn_tTimes',t('fn_times'),v.times,'','',t('fn_timesHelp'))}</div></div>
 ${foot(`<button class="btn filled st" data-act="fn_tazSave">${t('fn_save')}</button>`)}`)}
function contactDlg(err={},v={}){
 openDlg(head(t('fn_addContact'))+`<div class="dlg-body"><div class="form">${inp('fn_kName',t('fn_name'),v.name,err.name,'data-autofocus autocomplete="name"')}${inp('fn_kRel',t('fn_relation'),v.rel,'','',t('fn_relHelp'))}${inp('fn_kPhone',t('fn_phone'),v.phone,err.phone,'type="tel" dir="ltr"')}</div></div>
 ${foot(`<button class="btn filled st" data-act="fn_contactSave">${t('fn_save')}</button>`)}`)}
function newDlg(err={},v={}){v={dod:isoDay(new Date()),pt:'hosp',rel:'pending',...v};const g=st.ng;
 openDlg(head(t('fn_newCase'))+`<div class="dlg-body"><div class="t-body-m muted" style="margin-bottom:16px">${t('fn_inna')}</div><div class="form">
 <div class="t-title-s">${t('fn_new_deceased')}</div>
 ${inp('fn_nName',t('fn_fullName'),v.name,err.name,'data-autofocus autocomplete="off"')}
 <div><div class="seg full" role="radiogroup" aria-label="${t('fn_gender')}">${['m','f'].map(x=>`<button class="st ${g===x?'on':''}" role="radio" aria-checked="${g===x}" data-act="fn_ng" data-v="${x}">${g===x?ms('check'):''}${t(x==='m'?'fn_male':'fn_female')}</button>`).join('')}</div><div class="t-body-s muted" style="padding:4px 16px 0">${esc(t('fn_genderHelp',{t:teamName(g)}))}</div></div>
 <div class="row2">${inp('fn_nAge',t('fn_age'),v.age,err.age,'type="number" min="0" max="120" inputmode="numeric"')}${inp('fn_nDod',t('fn_dod'),v.dod,err.dod,`type="date" max="${isoDay(new Date())}"`)}</div>
 ${sel('fn_nPt',t('fn_placeType'),['hosp','home','care','other'].map(x=>[x,t('fn_pt_'+x)]),v.pt)}
 ${inp('fn_nPlace',t('fn_placeName'),v.place,'')}
 ${sel('fn_nRel',t('fn_relLbl'),['pending','released','coroner'].map(x=>[x,t('fn_rel_'+x)]),v.rel)}
 <div class="t-title-s" style="margin-top:4px">${t('fn_nok')}</div>
 ${inp('fn_nNok',t('fn_nokName'),v.nok,err.nok,'autocomplete="off"')}
 <div class="row2">${inp('fn_nNokRel',t('fn_relation'),v.nokRel,'','',t('fn_relHelp'))}${inp('fn_nPhone',t('fn_phone'),v.phone,err.phone,'type="tel" dir="ltr"')}</div></div></div>
 ${foot(`<button class="btn filled st" data-act="fn_newSave">${t('fn_open')}</button>`)}`)}
const newVals=()=>({name:val('fn_nName'),age:val('fn_nAge'),dod:val('fn_nDod'),pt:val('fn_nPt'),place:val('fn_nPlace'),rel:val('fn_nRel'),nok:val('fn_nNok'),nokRel:val('fn_nNokRel'),phone:val('fn_nPhone')});
function giftDlg(err={},v={}){
 openDlg(head(t('fn_gift'))+`<div class="dlg-body"><div class="form">${inp('fn_gAmt',t('fn_amount'),v.amt,err.amt,'type="number" min="1" inputmode="decimal" data-autofocus')}${inp('fn_gFrom',t('fn_from'),v.from,'')}</div></div>
 ${foot(`<button class="btn filled st" data-act="fn_giftSave">${t('fn_save')}</button>`)}`)}
function memDlg(err={},v={g:'m'}){
 openDlg(head(t('fn_mem'))+`<div class="dlg-body"><div class="form">${inp('fn_mName',t('fn_name'),v.name,err.name,'data-autofocus autocomplete="name"')}
 <div class="seg full" role="radiogroup" aria-label="${t('fn_team')}">${['m','f'].map(x=>`<button class="st ${v.g===x?'on':''}" role="radio" aria-checked="${v.g===x}" data-act="fn_mG" data-v="${x}">${teamName(x)}</button>`).join('')}</div>
 ${inp('fn_mPhone',t('fn_phone'),v.phone,err.phone,'type="tel" dir="ltr"')}</div></div>
 ${foot(`<button class="btn filled st" data-act="fn_memSave" data-g="${v.g}">${t('fn_save')}</button>`)}`)}
const memVals=g=>({name:val('fn_mName'),phone:val('fn_mPhone'),g});
function openJan(){const c=cur(),p=n=>String(n).padStart(2,'0');st.jd=c.jan?{date:isoDay(c.jan.at),time:`${p(c.jan.at.getHours())}:${p(c.jan.at.getMinutes())}`,pr:c.jan.pr,place:c.jan.place}:{date:isoDay(new Date()),time:'',pr:'',place:'hall'};janDlg()}
const refresh=()=>{if(MH.view==='funeral')render()};

/* ================= v2: California compliance, documents, cemetery directory, fleet ================= */
const H=36e5,DAY=864e5;
const LEG=s=>`https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=${s[0]}&sectionNum=${s[1]}`;
const CFB_GUIDE='https://cfb.ca.gov/consumer/consumer_guide.pdf',CFB_FD='https://www.cfb.ca.gov/enforcement/fd_code_ref_sheet.pdf';
/* Each rule: official citation + link, and the page where the text was checked for this build. verify=true: not fully confirmed. */
const RULES=[
 {id:'r_reg',cite:'Cal. Health & Safety Code §102775',url:LEG(['HSC','102775']),chk:'https://law.justia.com/codes/california/code-hsc/division-102/part-1/chapter-6/article-1/section-102775/',
  t:P('Register the death within 8 days','تسجيل الوفاة خلال 8 أيام'),m:P('Each death must be registered with the local registrar of the district where death was pronounced or the body was found, within eight calendar days after death and before any disposition.','يجب تسجيل كل وفاة لدى المسجّل المحلي في المنطقة التي أُعلنت فيها الوفاة أو وُجد فيها الجثمان، خلال ثمانية أيام تقويمية من الوفاة وقبل أي دفن أو تصرّف في الجثمان.')},
 {id:'r_med',cite:'Cal. Health & Safety Code §§102795, 102800',url:LEG(['HSC','102800']),chk:'https://legiscan.com/CA/text/AB583/2025',
  t:P('Medical certification within 15 hours','التصديق الطبي خلال 15 ساعة'),m:P('The physician or nurse practitioner last in attendance completes the medical and health section and time of death within 15 hours after the death. If the coroner is responsible, the coroner completes it within 3 days after examining the body. (Nurse practitioners were added by AB 583, Stats. 2025 ch. 271, operative July 1, 2026.)','يكمل الطبيب أو الممرض الممارس الذي تابع المتوفى أخيرًا القسم الطبي ووقت الوفاة خلال 15 ساعة من الوفاة. وإن كانت الحالة من اختصاص الطبيب الشرعي فيكملها خلال 3 أيام من فحص الجثمان. (أُضيف الممرض الممارس بموجب القانون AB 583 لعام 2025، النافذ منذ 1 يوليو 2026.)')},
 {id:'r_cor',cite:'Cal. Health & Safety Code §102850',url:LEG(['HSC','102850']),chk:'https://legiscan.com/CA/text/AB583/2025',
  t:P('When the coroner must be told','متى يجب إبلاغ الطبيب الشرعي'),m:P('A physician, nurse practitioner, physician assistant, funeral director or anyone with charge of the body must immediately notify the coroner when death was: without medical attendance; during the continued absence of the attending physician; with cause unknown to the attending clinician; a suspected suicide; following an injury or accident; or possibly caused by a criminal act. Not notifying is a misdemeanor.','يجب على الطبيب أو الممرض الممارس أو مساعد الطبيب أو مدير الجنائز أو أي شخص مسؤول عن الجثمان إبلاغ الطبيب الشرعي فورًا إذا كانت الوفاة: دون رعاية طبية؛ أو أثناء غياب الطبيب المعالج المستمر؛ أو تعذّر على المعالج تحديد سببها؛ أو اشتُبه في انتحار؛ أو بعد إصابة أو حادث؛ أو اشتُبه في أنها نتيجة فعل جنائي. وعدم الإبلاغ جنحة.')},
 {id:'r_perm',cite:'Cal. Health & Safety Code §103050(a)',url:LEG(['HSC','103050']),chk:'https://california.public.law/codes/ca_health_and_safety_code_section_103050',
  t:P('No burial without a disposition permit','لا دفن دون تصريح التصرّف في الجثمان'),m:P('Human remains may not be disposed of until a death certificate has been filed with the local registrar and a permit for disposition has been obtained from a local registrar.','لا يجوز التصرّف في الجثمان (ومنه الدفن) قبل تقديم شهادة الوفاة إلى المسجّل المحلي والحصول على تصريح التصرّف في الجثمان منه.')},
 {id:'r_acc',cite:'Cal. Health & Safety Code §103075',url:LEG(['HSC','103075']),chk:'https://law.justia.com/codes/california/2020/code-hsc/division-102/part-1/chapter-8/section-103075/',verify:true,
  t:P('The permit travels with the remains','التصريح يرافق الجثمان'),m:P('The disposition permit accompanies the remains to their destination and, within California, is delivered to the person in charge of the place of interment. Text was checked against the 2020 code only.','يرافق تصريحُ التصرّف الجثمانَ إلى وجهته، ويُسلَّم داخل كاليفورنيا إلى المسؤول عن مكان الدفن. رُوجع النص على نسخة 2020 من القانون فقط.')},
 {id:'r_rtc',cite:'Cal. Health & Safety Code §7100',url:LEG(['HSC','7100']),chk:'https://california.public.law/codes/ca_health_and_safety_code_section_7100',
  t:P('Who decides: right to control disposition','من يقرّر: حق التصرّف في الجثمان'),m:P('Unless the deceased left directions under §7100.1, the right goes in this order: (1) agent under a health care power of attorney, (2) surviving spouse, (3) adult children (sole child or majority), (4) parents, (5) adult siblings (sole or majority), (6) adult relatives of the next degree, (7) conservator of the person, (8) conservator of the estate, (9) public administrator.','ما لم يترك المتوفى تعليمات وفق المادة 7100.1، ينتقل الحق بهذا الترتيب: (1) الوكيل بموجب توكيل الرعاية الصحية، (2) الزوج أو الزوجة، (3) الأبناء البالغون (الوحيد أو الأغلبية)، (4) الوالدان، (5) الإخوة البالغون (الوحيد أو الأغلبية)، (6) الأقارب البالغون من الدرجة التالية، (7) الوصي على الشخص، (8) الوصي على التركة، (9) المدير العام للتركات.')},
 {id:'r_ref',cite:'16 Cal. Code Regs. §1223(c)',url:CFB_FD,chk:CFB_GUIDE,
  t:P('Refrigerate after 24 hours if not embalmed','التبريد بعد 24 ساعة إن لم يُحنَّط'),m:P('Embalming is not required by law. If remains are not embalmed and are held more than 24 hours, the funeral establishment must refrigerate them.','التحنيط غير مطلوب قانونًا. وإذا لم يُحنَّط الجثمان وبقي أكثر من 24 ساعة، وجب على دار الجنائز تبريده.')},
 {id:'r_lic',cite:'Cal. Bus. & Prof. Code §§7615, 7616',url:LEG(['BPC','7615']),chk:'https://codes.findlaw.com/ca/business-and-professions-code/bpc-sect-7615/',
  t:P('Licensed funeral director and establishment','مدير جنائز ودار جنائز مرخّصان'),m:P('A "funeral director" includes anyone who prepares for the transportation, burial or disposal of remains, or directs and supervises it, or maintains an establishment for the care of remains. Operating an unlicensed establishment is prohibited. The permit application (VS 9, items 8A–8B) asks for the California licensed funeral director "or person acting as such" and the license number.','يشمل «مدير الجنائز» كل من يجهّز لنقل الجثمان أو دفنه أو يوجّه ذلك ويشرف عليه، أو يدير منشأة لرعاية الجثامين. ويُحظر تشغيل منشأة غير مرخّصة. ويطلب نموذج التصريح (VS 9، البندان 8A و8B) اسم مدير الجنائز المرخّص في كاليفورنيا «أو من يقوم مقامه» ورقم الترخيص.')},
 {id:'r_home',cite:'Cemetery and Funeral Bureau, Consumer Guide',url:CFB_GUIDE,chk:CFB_GUIDE,
  t:P('Families may act without a funeral home','يجوز للعائلة القيام بالإجراءات دون دار جنائز'),m:P('A family does not have to use a funeral establishment. If it does not, it must file the death certificate with the local registrar (signed by the physician or coroner) and get the disposition permit itself.','لا يلزم العائلة الاستعانة بدار جنائز. وإن لم تفعل، فعليها تقديم شهادة الوفاة إلى المسجّل المحلي (موقّعة من الطبيب أو الطبيب الشرعي) والحصول على تصريح التصرّف بنفسها.')},
 {id:'r_gpl',cite:'16 C.F.R. §453.2(b)(4); Cal. Bus. & Prof. Code §7685(a)(1)',url:'https://www.ecfr.gov/current/title-16/chapter-I/subchapter-D/part-453/section-453.2',chk:CFB_FD,
  t:P('Give the General Price List','تقديم قائمة الأسعار العامة'),m:P('The funeral provider must give a printed General Price List when discussion of prices, arrangements or specific goods and services begins.','يجب على مقدّم خدمات الجنائز تقديم قائمة أسعار عامة مطبوعة عند بدء الحديث عن الأسعار أو الترتيبات أو السلع والخدمات.')},
 {id:'r_sgs',cite:'16 C.F.R. §453.2(b)(5); Cal. Bus. & Prof. Code §§7685.2(a), 7685.3, 7685.5',url:'https://www.ecfr.gov/current/title-16/chapter-I/subchapter-D/part-453/section-453.2',chk:CFB_FD,
  t:P('Itemized statement of goods and services','بيان مفصّل بالسلع والخدمات'),m:P('At the end of the arrangements, give an itemized written statement of the goods and services selected, their prices, cash advance items and the total. In California the contract must show the Bureau\'s contact information on the first page, and the Bureau\'s Consumer Guide must be given before the contract is drafted.','في ختام الترتيبات يُقدَّم بيان مكتوب مفصّل بالسلع والخدمات المختارة وأسعارها والمبالغ المدفوعة مقدّمًا للغير والإجمالي. وفي كاليفورنيا يجب أن يتضمّن العقد في صفحته الأولى بيانات التواصل مع المكتب، وأن يُسلَّم دليل المستهلك الصادر عنه قبل إعداد العقد.')},
 {id:'r_box',cite:'Cemetery and Funeral Bureau, Consumer Guide',url:CFB_GUIDE,chk:CFB_GUIDE,verify:true,
  t:P('Shroud-only burial and outer containers','الدفن بالكفن فقط والحاويات الخارجية'),m:P('The Bureau\'s guide does not list a casket as a legal requirement for burial and says outer burial containers are not always needed, but cemeteries may require them. Whether shroud-only burial is allowed depends on the cemetery\'s rules: confirm in writing with the cemetery.','لا يذكر دليل المكتب التابوت شرطًا قانونيًا للدفن، ويقول إن الحاويات الخارجية ليست لازمة دائمًا لكن المقابر قد تشترطها. والسماح بالدفن بالكفن فقط يتوقف على أنظمة المقبرة: تأكّد كتابيًا من المقبرة.')}];
const RULE=id=>RULES.find(r=>r.id===id);
const FORMS=[
 {id:'vs11',no:'VS 11',rev:null,kind:'ws',t:P('Certificate of Death (data for EDRS)','شهادة الوفاة (بيانات نظام EDRS)'),src:'https://acphd-web-media.s3-us-west-2.amazonaws.com/media/programs-services/vital-registration/docs/handbook-death-section.pdf',srcT:P('Item numbers from Alameda County death registration handbook, rev. July 2021','أرقام البنود من دليل تسجيل الوفيات في مقاطعة ألاميدا، مراجعة يوليو 2021')},
 {id:'vs9',no:'VS 9',rev:'Rev. 01/01/2008',kind:'ws',t:P('Application and Permit for Disposition of Human Remains','طلب وتصريح التصرّف في رفات الإنسان'),src:'https://berkeleyca.gov/sites/default/files/2022-02/Burial-Permit.pdf',srcT:P('CDPH form as posted by the City of Berkeley registrar','نموذج وزارة الصحة كما نشره مسجّل مدينة بيركلي')},
 {id:'rtc',no:null,rev:null,kind:'doc',t:P('Declaration of right to control disposition','إقرار حق التصرّف في الجثمان'),src:LEG(['HSC','7100']),srcT:P('Masjid-prepared declaration under HSC §7100. No state form for burial was found; the Bureau\'s declaration form (Rev. 09/2023) covers cremation only.','إقرار يعدّه المسجد استنادًا إلى المادة 7100. لم نجد نموذجًا حكوميًا للدفن، ونموذج المكتب (مراجعة 09/2023) خاص بحرق الجثامين فقط.')},
 {id:'sgs',no:null,rev:null,kind:'doc',t:P('Statement of Funeral Goods and Services Selected','بيان السلع والخدمات الجنائزية المختارة'),src:'https://www.ecfr.gov/current/title-16/chapter-I/subchapter-D/part-453/section-453.2',srcT:P('Required content: 16 C.F.R. §453.2(b)(5), B&P §7685.2(a). No numbered state form.','المحتوى المطلوب: 16 C.F.R. §453.2(b)(5) والمادة 7685.2(a). لا يوجد نموذج حكومي مرقّم.')},
 {id:'auth',no:null,rev:null,kind:'doc',t:P('Family authorization (masjid)','تفويض العائلة (المسجد)'),src:CFB_GUIDE,srcT:P('Masjid document. Embalming decision recorded per the Bureau\'s file-review list (see reference sheet).','وثيقة من المسجد. يُسجَّل قرار التحنيط وفق قائمة المراجعة لدى المكتب.')}];
const DOCST=['ns','ip','cp','fd'];
/* VS 11 items (labels from the handbook). [item, key, en, ar] */
const VS11=[['1','f1','First name','الاسم الأول'],['2','f2','Middle name','الاسم الأوسط'],['3','f3','Last name','اسم العائلة'],['4','f4','Date of birth','تاريخ الميلاد'],['5','f5','Age','العمر'],['6','f6','Sex','الجنس'],['7','f7','Date of death','تاريخ الوفاة'],['8','f8','Hour','الساعة'],
 ['9','f9','Birth state/foreign country','ولاية أو بلد الميلاد'],['10','f10','Social Security Number','رقم الضمان الاجتماعي'],['11','f11','Ever in US Armed Forces?','هل خدم في القوات المسلحة الأمريكية؟'],['12','f12','Marital status','الحالة الاجتماعية'],['13','f13','Education (highest level/degree)','التعليم (أعلى مستوى)'],['14/15','f14','Was decedent Spanish/Hispanic/Latino?','هل كان المتوفى من أصل إسباني/لاتيني؟'],['16','f16','Decedent\'s race','العِرق'],['17','f17','Usual occupation','المهنة المعتادة'],['18','f18','Kind of business or industry','نوع النشاط أو القطاع'],['19','f19','Years in occupation','سنوات العمل في المهنة'],
 ['20','f20','Decedent\'s residence (street, number, apt)','عنوان السكن (الشارع والرقم والشقة)'],['21','f21','City','المدينة'],['22','f22','County/Province','المقاطعة'],['23','f23','Zip code','الرمز البريدي'],['24','f24','Years in county','سنوات الإقامة في المقاطعة'],['25','f25','State/foreign country','الولاية أو البلد'],
 ['26','f26','Informant name and relationship','اسم المبلِّغ وصلته'],['27','f27','Informant mailing address','العنوان البريدي للمبلِّغ'],['28–30','f28','Surviving spouse/SRDP name (first, middle, last birth name)','اسم الزوج/الشريك الباقي (الأول والأوسط واسم العائلة عند الولادة)'],['31–33','f31','Father/Parent legal name','الاسم القانوني للأب/الوالد'],['34','f34','Father/Parent birth state or foreign country','ولاية أو بلد ميلاد الأب/الوالد'],['35–37','f35','Mother/Parent legal birth name','الاسم القانوني للأم/الوالد عند الولادة'],['38','f38','Mother/Parent birth state or foreign country','ولاية أو بلد ميلاد الأم/الوالد'],
 ['39','f39','Date of disposition','تاريخ الدفن'],['40','f40','Place of final disposition','مكان الدفن النهائي'],['41','f41','Type of disposition(s)','نوع التصرّف'],['44','f44','Name of funeral establishment','اسم دار الجنائز'],['45','f45','Funeral establishment license number','رقم ترخيص دار الجنائز'],
 ['101','f101','Place of death','مكان الوفاة'],['104','f104','County/jurisdiction of death','مقاطعة الوفاة'],['105','f105','Facility address or location where found','عنوان المنشأة أو مكان العثور'],['106','f106','City','المدينة']];
const VS11G=[['fn_g_dec',0,8],['fn_g_stat',8,18],['fn_g_res',18,24],['fn_g_fam',24,31],['fn_g_disp',31,36],['fn_g_place',36,40]];
const VS9=[['1A','p1a','Name of decedent: first','اسم المتوفى: الأول'],['1B','p1b','Middle','الأوسط'],['1C','p1c','Last','الأخير'],['2','p2','Sex','الجنس'],['3','p3','Date of birth','تاريخ الميلاد'],['4','p4','Date of death','تاريخ الوفاة'],['6A','p6a','City of death','مدينة الوفاة'],['6B','p6b','County of death','مقاطعة الوفاة'],
 ['7A','p7a','Name of informant','اسم المبلِّغ'],['7B','p7b','Relationship to decedent','صلته بالمتوفى'],['7C','p7c','Informant\'s full mailing address','العنوان البريدي الكامل للمبلِّغ'],['8A','p8a','Name and address of California licensed funeral director or person acting as such','اسم وعنوان مدير الجنائز المرخّص في كاليفورنيا أو من يقوم مقامه'],['8B','p8b','California license number (if applicable)','رقم الترخيص في كاليفورنيا (إن وُجد)'],['11','p11','Authorized disposition(s)','التصرّف المأذون به'],['12A','p12a','Name and address of California cemetery','اسم وعنوان المقبرة في كاليفورنيا']];
const NOSTORE=new Set(['f10']);
const ymd=d=>d?`${String(d.getMonth()+1).padStart(2,'0')}/${String(d.getDate()).padStart(2,'0')}/${d.getFullYear()}`:'';
const loc16=d=>{const p=n=>String(n).padStart(2,'0');return d?`${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`:''};
const splitName=n=>{const a=String(n).trim().split(/\s+/);return a.length<2?[a[0]||'','','']:[a[0],a.slice(1,-1).join(' '),a[a.length-1]]};
function prefill(c,k){const nm=splitName(c.name.en),v=x=>c.v[x]??prefill(c,x);
 switch(k){case'f1':return nm[0];case'f2':return nm[1];case'f3':return nm[2];case'f4':return c.dob?ymd(c.dob):'';case'f5':return c.age!=null?String(c.age):'';case'f6':return c.g==='m'?'Male':'Female';
 case'f7':return ymd(c.dod);case'f8':return String(c.dod.getHours()).padStart(2,'0')+String(c.dod.getMinutes()).padStart(2,'0');case'f26':return c.nok.name.en+(c.nok.rel.en&&c.nok.rel.en!=='—'?', '+c.nok.rel.en:'');
 case'f39':return c.steps.burial.at?ymd(c.steps.burial.at):'';case'f40':return burialName(c,'en');case'f41':return 'Burial';case'f44':return c.fe.name;case'f45':return c.fe.lic;case'f105':return c.place.en==='—'?'':c.place.en;
 case'p1a':return v('f1');case'p1b':return v('f2');case'p1c':return v('f3');case'p2':return v('f6');case'p3':return v('f4');case'p4':return v('f7');case'p6a':return v('f106');case'p6b':return v('f104');
 case'p7a':return c.nok.name.en;case'p7b':return c.nok.rel.en==='—'?'':c.nok.rel.en;case'p7c':return v('f27');case'p8a':return c.fd.name&&c.fe.name?c.fd.name+', '+c.fe.name+(c.fe.addr?', '+c.fe.addr:''):'';case'p8b':return c.fd.lic;
 case'p11':return 'A. Burial or scattering in a cemetery (includes entombment)';case'p12a':return burialName(c,'en');}
 return ''}
const fval=(c,k)=>c.v[k]??prefill(c,k);
const missing=(c,list)=>list.filter(([,k])=>!NOSTORE.has(k)&&!String(fval(c,k)).trim()).length;

const PLACES={masjid:()=>t('fn_plGhusl'),hall:()=>t('fn_hall')};

/* ---------- data loading (fetch) ---------- */
const DATA={cem:{s:'idle'},zip:{s:'idle'}};
const FILES={cem:'modules/funeral-data/cemeteries.json',zip:'modules/funeral-data/zip-centroids.json'};
function load(k){const d=DATA[k];if(d.s!=='idle')return;d.s='loading';
 fetch(FILES[k]).then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.json()}).then(j=>{d.j=j;if(k==='zip'){const z={},cs={};j.rows.split(';').forEach(r=>{const [a,b,c2,i]=r.split(',');const p=[+b/100,+c2/100];z[a]=p;(cs[j.cities[+i]]=cs[j.cities[+i]]||[]).push(p)});d.z=z;d.c=cs}d.s='ok';if(MH.view==='funeral')render()})
 .catch(e=>{d.s='err';d.err=String(e.message||e);if(MH.view==='funeral')render()})}
const dataState=()=>DATA.cem.s==='err'||DATA.zip.s==='err'?'err':DATA.cem.s==='ok'&&DATA.zip.s==='ok'?'ok':'loading';
const loadingCard=()=>`<div class="card outlined fn-card fn-load" role="status" aria-live="polite"><div class="fn-prog"><i></i></div><div class="t-body-l">${t('fn_loading')}</div><div class="t-body-s muted">${t('fn_loadingSub')}</div></div>`;
const errorCard=()=>`<div class="card outlined fn-card fn-errcard" role="alert"><div style="display:flex;gap:12px;align-items:center">${ms('cloud_off')}<div><div class="t-title-m">${t('fn_loadErr')}</div><div class="t-body-s muted">${esc((DATA.cem.err||DATA.zip.err||''))}</div></div></div><div><button class="btn filled has-icon st" data-act="fn_retry">${ms('refresh')}${t('fn_retry')}</button></div></div>`;
const hav=(a,b)=>{const R=3958.8,r=x=>x*Math.PI/180;const dl=r(b[0]-a[0]),dn=r(b[1]-a[1]);const h=Math.sin(dl/2)**2+Math.cos(r(a[0]))*Math.cos(r(b[0]))*Math.sin(dn/2)**2;return 2*R*Math.asin(Math.sqrt(h))};
function geocode(q){q=q.trim();if(/^\d{5}$/.test(q)){const p=DATA.zip.z[q];return p?{p,lbl:q}:{err:t('fn_geoNoZip',{q})}}
 const m=q.match(/^(.+?)\s*,\s*([A-Za-z]{2})$/);if(!m)return{err:t('fn_geoFmt')};const a=DATA.zip.c[m[1].toUpperCase().replace(/^ST\.? /,'SAINT ')+'|'+m[2].toUpperCase()];
 if(!a)return{err:t('fn_geoNoCity',{q})};return{p:[a.reduce((s,x)=>s+x[0],0)/a.length,a.reduce((s,x)=>s+x[1],0)/a.length],lbl:q}}
const cemById=id=>DATA.cem.s==='ok'?DATA.cem.j.items.find(x=>x.id===id):null;
function burialName(c,lg){const l=lg||MH.lang;if(!c.cem)return '';if(c.cem.kind==='own'){const p=c.plot?pOf(c.plot):null,so=p?secOf(p.secId):st.sections[0];return (so?so.cemetery:'')+(p?' · '+(l==='ar'?'القسم ':'Section ')+p.sec+(l==='ar'?'، القبر ':', plot ')+p.n:'')}
 return c.cem.name+(c.cem.city?', '+c.cem.city+', '+c.cem.state:'')}
const mapUrl=x=>'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent([x.name,x.address,x.city,x.state,x.zip].filter(Boolean).join(', '));

/* ---------- compliance ---------- */
function comp(c){const now=nowD(),dod=+c.dod,done=isDone(c),A=[];
 const add=(id,ok,rule,detail,act,data)=>A.push({id,ok,rule,detail,act,data});
 add('cor',c.rel==='coroner'||c.cor!=='unknown',RULE('r_cor'),c.rel==='coroner'?t('fn_c_corYes'):c.cor==='unknown'?t('fn_c_corUnk'):t(c.cor==='yes'?'fn_c_corRep':'fn_c_corNo'),'fn_comp');
 const medDue=new Date(dod+15*H);add('med',!!c.medAt||c.rel==='coroner',RULE('r_med'),c.medAt?t('fn_c_medAt',{d:fDay(c.medAt)+' '+fTime(c.medAt)}):c.rel==='coroner'?t('fn_c_medCor'):t(now>medDue?'fn_c_overdue':'fn_c_due',{d:fDay(medDue)+' '+fTime(medDue)}),'fn_comp');
 const regDue=new Date(dod+8*DAY);add('reg',!!c.steps.dc.at,RULE('r_reg'),c.steps.dc.at?t('fn_c_doneOn',{d:fDay(c.steps.dc.at)}):t(now>regDue?'fn_c_overdue':'fn_c_due',{d:fDay(regDue)}),'fn_step',{k:'dc'});
 add('perm',!!c.steps.permit.at,RULE('r_perm'),c.steps.permit.at?t('fn_c_doneOn',{d:fDay(c.steps.permit.at)}):t('fn_c_beforeBurial'),'fn_step',{k:'permit'});
 const ct=st.trips.filter(x=>x.caseId===c.id&&x.kind==='cem');add('acc',ct.every(x=>x.permit||x.status==='sched'),RULE('r_acc'),ct.length?t(ct.every(x=>x.permit)?'fn_c_onBoard':'fn_c_checkBoard'):t('fn_c_noTrip'),'fn_ctab',{v:'over'});
 const held=now-dod>24*H&&!done;add('ref',!held||c.refrig,RULE('r_ref'),c.refrig?t('fn_c_refYes'):held?t('fn_c_refNeed'):t('fn_c_refNot'),'fn_comp');
 add('rtc',!!c.rtc.name&&['cp','fd'].includes(c.docs.rtc),RULE('r_rtc'),c.rtc.name?t('fn_c_rtcWho',{n:c.rtc.name,k:t('fn_rtc'+c.rtc.cat)})+' · '+t('fn_ds_'+c.docs.rtc):t('fn_c_rtcNone'),c.rtc.name?'fn_doc':'fn_comp',{id:'rtc'});
 add('lic',!!(c.fe.name&&c.fe.lic&&c.fd.name&&c.fd.lic),RULE('r_lic'),c.fd.name?c.fd.name+' · '+c.fe.name:t('fn_c_licNone'),'fn_comp');
 add('gpl',c.gpl,RULE('r_gpl'),t(c.gpl?'fn_c_given':'fn_c_notGiven'),'fn_comp');
 add('sgs',['cp','fd'].includes(c.docs.sgs),RULE('r_sgs'),t('fn_ds_'+c.docs.sgs),'fn_doc',{id:'sgs'});
 add('box',c.box!=='unknown',RULE('r_box'),t('fn_box_'+c.box),'fn_comp');
 return A}
const compBad=c=>comp(c).filter(x=>!x.ok).length;
const citeLinks=r=>`<span class="fn-cite"><a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.cite)}</a>${r.verify?` <span class="tag warn">${t('fn_verifyReg')}</span>`:''}</span>`;
const disclaimer=()=>`<div class="fn-warn" role="note">${ms('gavel')}<span>${t('fn_disclaimer')}</span></div>`;
function compTab(c){const A=comp(c),ok=A.filter(x=>x.ok).length;
 return `${disclaimer()}<div class="section-h"><div><div class="t-title-m">${t('fn_compT')}</div><div class="t-body-m muted num">${t('fn_compN',{a:ok,b:A.length})}</div></div><button class="btn tonal has-icon st" data-act="fn_comp">${ms('edit')}${t('fn_compEdit')}</button></div>
 <div class="bar thick" style="margin-bottom:12px"><i style="width:${ok/A.length*100}%"></i></div>
 <div class="list">${A.map(x=>`<div class="li fn-ci ${x.ok?'':'bad'}"><span class="lead ${x.ok?'pri':'md'}">${ms(x.ok?'check':'priority_high')}</span><span class="grow"><div class="t-body-l">${esc(L(x.rule.t))}</div><div class="t-body-m ${x.ok?'muted':'fn-need'}">${esc(x.detail)}</div>${citeLinks(x.rule)}</span>${x.ok?`<span class="tag ok">${t('fn_pass')}</span>`:`<button class="btn text st" data-act="${x.act}" ${MH.dataAttrs(x.data||{})}>${t('fn_fix')}</button>`}</div>`).join('')}</div>`}
function compDlg(err={},v){const c=cur();v=v||{cor:c.cor,med:loc16(c.medAt),refrig:c.refrig,gpl:c.gpl,box:c.box,fe:c.fe.name,fel:c.fe.lic,fd:c.fd.name,fdl:c.fd.lic,rn:c.rtc.name,rr:c.rtc.rel,rc:c.rtc.cat,dob:c.dob?loc16(c.dob).slice(0,10):''};st.cv=v;
 openDlg(head(t('fn_compEdit'))+`<div class="dlg-body">${disclaimer()}<div class="form">
 <div class="t-title-s">${t('fn_g_cor')}</div>${sel('fn_kCor',t('fn_corQ'),[['unknown',t('fn_c_corUnk')],['no',t('fn_c_corNo')],['yes',t('fn_c_corRep')]],v.cor)}
 ${inp('fn_kMed',t('fn_medAt'),v.med,err.med,'type="datetime-local"',t('fn_medHelp'))}
 ${inp('fn_kDob',t('fn_dob'),v.dob,'','type="date"')}
 <div class="t-title-s">${t('fn_g_care')}</div>
 <div class="switch-row"><span class="t-body-l">${t('fn_refrigQ')}</span><button type="button" class="switch ${v.refrig?'on':''}" role="switch" aria-checked="${!!v.refrig}" aria-label="${t('fn_refrigQ')}" data-act="fn_kT" data-k="refrig"></button></div>
 <div class="switch-row"><span class="t-body-l">${t('fn_gplQ')}</span><button type="button" class="switch ${v.gpl?'on':''}" role="switch" aria-checked="${!!v.gpl}" aria-label="${t('fn_gplQ')}" data-act="fn_kT" data-k="gpl"></button></div>
 ${sel('fn_kBox',t('fn_boxQ'),['unknown','shroud','container'].map(x=>[x,t('fn_box_'+x)]),v.box)}
 <div class="t-title-s">${t('fn_g_lic')}</div>
 ${inp('fn_kFe',t('fn_feName'),v.fe,err.fe)}${inp('fn_kFel',t('fn_feLic'),v.fel,err.fel)}${inp('fn_kFd',t('fn_fdName'),v.fd,err.fd)}${inp('fn_kFdl',t('fn_fdLic'),v.fdl,err.fdl)}
 <div class="t-title-s">${t('fn_g_rtc')}</div>
 ${inp('fn_kRn',t('fn_rtcName'),v.rn,err.rn)}${inp('fn_kRr',t('fn_relation'),v.rr,'')}
 ${sel('fn_kRc',t('fn_rtcCat'),[[0,t('fn_choose')],...[1,2,3,4,5,6,7,8,9].map(i=>[i,i+'. '+t('fn_rtc'+i)])],v.rc,err.rc)}</div></div>
 ${foot(`<button class="btn filled st" data-act="fn_compSave">${t('fn_save')}</button>`)}`)}
const compVals=()=>({...st.cv,cor:val('fn_kCor'),med:val('fn_kMed'),dob:val('fn_kDob'),box:val('fn_kBox'),fe:val('fn_kFe'),fel:val('fn_kFel'),fd:val('fn_kFd'),fdl:val('fn_kFdl'),rn:val('fn_kRn'),rr:val('fn_kRr'),rc:+val('fn_kRc')});

/* ---------- documents ---------- */
function docsTab(c){return `${disclaimer()}<div class="list">${FORMS.map(f=>{const s=c.docs[f.id],miss=f.id==='vs11'?missing(c,VS11):f.id==='vs9'?missing(c,VS9):0;
 return `<button class="li st" data-act="fn_doc" data-id="${f.id}"><span class="lead sq ${f.kind==='ws'?'ter':'lo'}">${ms(f.kind==='ws'?'fact_check':'description')}</span><span class="grow"><div class="t-body-l">${esc(L(f.t))}</div><div class="t-body-m muted">${esc([f.no,f.rev,f.kind==='ws'?t('fn_wsShort'):t('fn_genShort')].filter(Boolean).join(' · '))}${miss?` · <span class="fn-need">${t('fn_missN',{n:miss})}</span>`:''}</div></span><span class="tag ${s==='fd'?'ok':s==='cp'?'info':s==='ip'?'warn':'neutral'}">${t('fn_ds_'+s)}</span></button>`}).join('')}</div>`}
function wsBody(c,list,groups){const row=([no,k,en,ar])=>{const vv=fval(c,k),miss=!NOSTORE.has(k)&&!String(vv).trim();
  if(NOSTORE.has(k))return `<div class="fn-ws-row"><span class="fn-no num">${esc(no)}</span><div class="grow"><div class="t-body-m">${esc(MH.lang==='ar'?ar:en)}</div>${MH.lang==='ar'?`<div class="t-body-s muted" dir="ltr">${esc(en)}</div>`:''}<div class="t-body-s muted">${t('fn_noSsn')}</div></div></div>`;
  return `<label class="tf fn-ws ${miss?'err':''}"><input id="fn_w_${k}" data-k="${k}" value="${esc(vv)}" dir="auto"><span class="lbl">${esc(no)} · ${esc(MH.lang==='ar'?ar:en)}</span><span class="help">${MH.lang==='ar'?`<span dir="ltr">${esc(en)}</span>${miss?' · ':''}`:''}${miss?t('fn_missing'):''}</span></label>`};
 if(!groups)return `<div class="form">${list.map(row).join('')}</div>`;
 return groups.map(([g,a,b])=>`<div class="t-title-s" style="margin:16px 0 12px">${t(g)}</div><div class="form">${list.slice(a,b).map(row).join('')}</div>`).join('')}
function docDlg(id){const c=cur(),f=FORMS.find(x=>x.id===id);st.docId=id;
 const statusSel=sel('fn_dSt',t('fn_status'),DOCST.map(s=>[s,t('fn_ds_'+s)]),c.docs[id]);
 const srcLine=`<div class="t-body-s muted fn-src">${ms('link','sm')}<a href="${esc(f.src)}" target="_blank" rel="noopener">${esc(L(f.srcT))}</a></div>`;
 let body;
 if(f.kind==='ws'){const list=id==='vs11'?VS11:VS9,miss=missing(c,list);
  body=`<div class="fn-wsbanner" role="note">${ms('info')}<div><b>${t('fn_wsBanner')}</b><div class="t-body-s">${esc(f.no)}${f.rev?' · '+esc(f.rev):' · '+t('fn_revUnknown')}</div></div></div>${srcLine}
  <div class="t-body-s muted" style="margin:8px 0">${t('fn_wsEnglish')}</div>${miss?`<div class="fn-err" role="alert">${ms('error')}<span>${t('fn_missN',{n:miss})}</span></div>`:''}${wsBody(c,list,id==='vs11'?VS11G:null)}<div style="margin-top:16px">${statusSel}</div>`}
 else body=`${srcLine}<div class="fn-print-doc" id="fn_printDoc">${genDoc(c,id)}</div><div style="margin-top:16px">${statusSel}</div>`;
 openDlg(head(L(f.t))+`<div class="dlg-body">${body}</div><div class="dlg-foot">${f.kind==='doc'?`<button class="btn text has-icon st" data-act="fn_print">${ms('print')}${t('fn_print')}</button>`:''}<button class="btn text st" data-act="closeDlg">${t('fn_cancel')}</button><button class="btn filled st" data-act="fn_docSave">${t('fn_save')}</button></div>`)}
function genDoc(c,id){const en=c.name.en,sig=lbl=>`<div class="fn-sig"><div class="fn-sigline"></div><div class="t-body-s">${esc(lbl)}</div></div>`;
 const hdr=`<div class="fn-doc-h"><div class="t-title-s">${esc(c.fe.name)} · ${esc(c.fe.lic)}</div><div class="t-body-s muted">${esc(c.fe.addr||'')}</div><div class="t-body-s muted">${esc(orgName())} · ${t('mod_funeral')}</div></div>`;
 if(id==='sgs'){const rows=CK.map(k=>[t('fn_c_'+k),c.cost[k]]);
  return hdr+`<div class="fn-bureau">${t('fn_bureauNote')}</div><div class="t-title-m">${t('fn_sgsT')}</div><div class="t-body-m">${t('fn_sgsFor',{n:esc(L(c.name))})}</div>
  <table class="fn-tbl"><thead><tr><th>${t('fn_item')}</th><th class="num">${t('fn_price')}</th></tr></thead><tbody>${rows.map(([a,b])=>`<tr><td>${esc(a)}</td><td class="num">${money(b)}</td></tr>`).join('')}</tbody>
  <tfoot><tr><th>${t('fn_total')}</th><th class="num">${money(total(c))}</th></tr><tr><td>${t('fn_fundCovers')}</td><td class="num">−${money(c.fund)}</td></tr><tr><th>${t('fn_famPays')}</th><th class="num">${money(famPays(c))}</th></tr></tfoot></table>
  <div class="t-body-s muted">${t('fn_sgsCash')}</div>${sig(t('fn_sigRtc'))}${sig(t('fn_sigFd',{n:c.fd.name||'—',l:c.fd.lic||'—'}))}`}
 if(id==='rtc')return hdr+`<div class="t-title-m">${t('fn_rtcT')}</div><p class="t-body-m">${esc(t('fn_rtcBody',{d:c.rtc.name||'________',r:c.rtc.rel||'________',n:L(c.name),k:c.rtc.cat?c.rtc.cat+'. '+t('fn_rtc'+c.rtc.cat):'________'}))}</p><p class="t-body-m">${t('fn_rtcBody2')}</p><div class="t-body-s muted">${esc(RULE('r_rtc').cite)}</div>${sig(t('fn_sigDecl'))}${sig(t('fn_sigWit'))}`;
 return hdr+`<div class="t-title-m">${t('fn_authT')}</div><p class="t-body-m">${esc(t('fn_authBody',{org:orgName(),d:c.rtc.name||L(c.nok.name)||'________',n:L(c.name),t:teamName(c.g)}))}</p><ul class="t-body-m fn-ul"><li>${t('fn_auth1')}</li><li>${t('fn_auth2')}</li><li>${t('fn_auth3')}</li></ul><div class="t-body-s muted">${t('fn_authNote')}</div>${sig(t('fn_sigRtc'))}${sig(t('fn_sigMasjid',{org:orgName()}))}`}

/* ---------- custody ---------- */
function custodyTab(c){return `<div class="section-h"><div class="t-title-m">${t('fn_custodyT')}</div><button class="btn tonal has-icon st" data-act="fn_cust">${ms('add')}${t('fn_custAdd')}</button></div>
 <div class="list">${c.custody.slice().sort((a,b)=>a.at-b.at).map(x=>`<div class="li"><span class="lead lo">${ms('swap_horiz','flip')}</span><span class="grow"><div class="t-body-l">${esc(L(x.from))} → ${esc(L(x.to))}</div><div class="t-body-m muted">${esc(fDay(x.at)+' '+fTime(x.at)+' · '+t('fn_by',{n:x.by}))}${x.note?' · '+esc(x.note):''}</div></span></div>`).join('')||`<div class="empty">${t('fn_custNone')}</div>`}</div>`}
function custDlg(err={},v={}){
 openDlg(head(t('fn_custAdd'))+`<div class="dlg-body"><div class="form">${inp('fn_hAt',t('fn_when'),v.at??loc16(nowD()),err.at,'type="datetime-local"')}${inp('fn_hFrom',t('fn_from2'),v.from,err.from,'data-autofocus')}${inp('fn_hTo',t('fn_to'),v.to,err.to)}${sel('fn_hBy',t('fn_staff'),[['',t('fn_choose')],...st.staff.map(s=>[s.id,L(s.n)])],v.by,err.by||(st.staff.length?'':t('fn_noStaffYet')))}${inp('fn_hNote',t('fn_noteOpt'),v.note,'')}</div></div>
 ${foot(`<button class="btn filled st" data-act="fn_custSave">${t('fn_save')}</button>`)}`)}

/* ---------- fleet & dispatch ---------- */
const vOf=id=>st.vehicles.find(v=>v.id===id),sOf=id=>st.staff.find(s=>s.id===id);
const tEnd=x=>+x.at+x.dur*6e4;
const vStatus=v=>v.maint?'maint':st.trips.some(x=>x.veh===v.id&&['enroute','picked'].includes(x.status))?'trip':'avail';
function conflicts(x,list=st.trips){return list.filter(y=>y.id!==x.id&&y.status!=='deliv'&&x.status!=='deliv'&&(y.veh===x.veh||y.drv===x.drv)&&+x.at<tEnd(y)&&+y.at<tEnd(x))}
const TSTEP=['sched','enroute','picked','deliv'];
function tripRow(x){const c=cOf(x.caseId),cf=conflicts(x),dv=sOf(x.drv);
 const nxt=TSTEP[TSTEP.indexOf(x.status)+1];
 return `<div class="li fn-trip ${cf.length?'bad':''}"><span class="fn-time num">${fTime(x.at)}</span><span class="grow"><div class="t-body-l">${t('fn_k_'+x.kind)} · ${esc(c?L(c.name):'—')}</div><div class="t-body-m muted">${esc(L(x.from))} → ${esc(L(x.to))}</div><div class="t-body-s muted">${esc((dv?L(dv.n):'—')+' · '+L(vOf(x.veh).name))}</div>
  <div class="fn-tags" style="margin-top:4px"><span class="tag ${x.status==='deliv'?'ok':x.status==='sched'?'neutral':'info'}">${t('fn_ts_'+x.status)}</span>${x.kind==='cem'?`<span class="tag ${x.permit?'ok':'warn'}">${ms(x.permit?'check':'description','sm')}${t(x.permit?'fn_permitOn':'fn_permitOff')}</span>`:''}${cf.length?`<span class="tag bad">${ms('warning','sm')}${t('fn_conflict')}</span>`:''}</div>
</span>${nxt?`<div class="fn-acts"><button class="btn tonal st" data-act="fn_tAdv" data-id="${x.id}">${t('fn_ta_'+nxt)}</button></div>`:''}</div>`}
function dispatchTab(){const day=dayStart(st.day),same=d=>d.getFullYear()===day.getFullYear()&&d.getMonth()===day.getMonth()&&d.getDate()===day.getDate();
 const trips=st.trips.filter(x=>same(x.at)).sort((a,b)=>a.at-b.at);
 const veh=v=>{const s=vStatus(v),soon=!!v.svc&&v.svc-nowD()<14*DAY;return `<div class="card outlined fn-card"><div class="section-h" style="margin:0"><div style="display:flex;gap:12px;align-items:center;min-width:0"><span class="lead sq ${s==='maint'?'md':s==='trip'?'ter':'pri'}">${ms(v.kind==='hearse'?'airport_shuttle':'local_shipping')}</span><div style="min-width:0"><div class="t-title-m">${esc(L(v.name))}</div><div class="t-body-s muted num">${esc(v.plate)} · ${t(v.kind==='hearse'?'fn_hearse':'fn_van')} · ${t('fn_capN',{n:v.cap})}</div></div></div><span class="tag ${s==='avail'?'ok':s==='trip'?'info':'warn'}">${t('fn_vs_'+s)}</span></div>
  <div class="t-body-s muted num">${[v.miles!=null?t('fn_miles',{n:v.miles.toLocaleString('en-US')}):'',v.svc?`<span class="${soon?'fn-need':''}">${t('fn_svc',{d:fDay(v.svc)})}</span>`:''].filter(Boolean).join(' · ')}</div>
  <div class="list">${trips.filter(x=>x.veh===v.id).map(tripRow).join('')||`<div class="empty" style="padding:12px">${t('fn_noTrips')}</div>`}</div><div><button class="btn text has-icon st" data-act="fn_vMaint" data-id="${v.id}">${ms('build')}${t(v.maint?'fn_vBack':'fn_vMaintB')}</button></div></div>`};
 return `<div class="section-h"><div class="chips">${[0,1,2].map(d=>`<button class="chip st ${st.day===d?'on':''}" data-act="fn_day" data-v="${d}" aria-pressed="${st.day===d}">${st.day===d?ms('check'):''}${fDay(dayStart(d))}</button>`).join('')}</div><button class="btn tonal has-icon st desk-only" data-act="fn_trip" ${st.vehicles.length&&st.staff.length?'':'disabled'}>${ms('add')}${t('fn_newTrip')}</button></div>
 <div class="t-body-m muted" style="margin-bottom:12px">${t('fn_dispNote')}</div>${st.vehicles.length?`<div class="fn-board">${st.vehicles.map(veh).join('')}</div>`:MH.emptyView('airport_shuttle',t('fn_emptyFleet'),t(canM()?'fn_emptyFleetSub':'fn_emptyFleetAsk'),canM()?`<button class="btn tonal has-icon st" data-act="fn_addVeh">${ms('add')}${t('fn_addVehicle')}</button>`:'')}
 ${st.vehicles.length&&canM()?`<div class="btn-row" style="margin-top:8px"><button class="btn text has-icon st" data-act="fn_addVeh">${ms('add')}${t('fn_addVehicle')}</button></div>`:''}
 <section class="section"><div class="section-h"><div class="t-title-m">${t('fn_staffT')}</div>${canM()?`<button class="btn text has-icon st" data-act="fn_addStaff">${ms('person_add')}${t('fn_addStaff')}</button>`:''}</div><div class="list">${st.staff.map(s=>listItem({avatar:L(s.n),title:L(s.n),sub:t('fn_role_'+s.role)+(s.lic?' · '+s.lic:'')+' · '+t(s.est?'fn_estStaff':'fn_notEst'),tag:s.est?{tone:'ok',label:t('fn_canDrive')}:{tone:'neutral',label:t('fn_noDrive')}})).join('')||`<div class="empty">${t('fn_emptyStaff')}</div>`}</div></section>`}
function tripDlg(err='',v){v=v||{caseId:st.caseId||(active()[0]&&active()[0].id)||'',kind:'first',veh:'',drv:'',day:String(st.day),time:'',dur:'60',from:'',to:''};st.tv=v;
 openDlg(head(t('fn_newTrip'))+`<div class="dlg-body">${errBox(err)}<div class="form">
 ${sel('fn_tCase',t('fn_case'),[['',t('fn_choose')],...active().map(c=>[c.id,L(c.name)])],v.caseId)}
 ${sel('fn_tKind',t('fn_tripKind'),['first','masjid','cem'].map(k=>[k,t('fn_k_'+k)]),v.kind)}
 <div class="row2">${sel('fn_tVeh',t('fn_vehicle'),[['',t('fn_choose')],...st.vehicles.filter(x=>!x.maint).map(x=>[x.id,L(x.name)+' · '+x.plate])],v.veh)}${sel('fn_tDrv',t('fn_driver'),[['',t('fn_choose')],...st.staff.map(s=>[s.id,L(s.n)+(s.est?'':' *')])],v.drv)}</div>
 <div class="row2">${sel('fn_tDay',t('fn_day'),[0,1,2].map(d=>[d,fDay(dayStart(d))]),v.day)}${inp('fn_tTime',t('fn_time'),v.time,'','type="time"')}</div>
 ${sel('fn_tDur',t('fn_dur'),[['30','30 min'],['60','60 min'],['90','90 min'],['120','120 min']],v.dur)}
 ${inp('fn_tFrom',t('fn_pickup'),v.from,'','',t('fn_pickHelp2'))}${inp('fn_tTo',t('fn_dropoff'),v.to,'')}
 <div class="t-body-s muted">${t('fn_drvNote')}</div></div></div>
 ${foot(`<button class="btn filled st" data-act="fn_tripSave">${t('fn_save')}</button>`)}`)}
const tripVals=()=>({caseId:val('fn_tCase'),kind:val('fn_tKind'),veh:val('fn_tVeh'),drv:val('fn_tDrv'),day:val('fn_tDay'),time:val('fn_tTime'),dur:val('fn_tDur'),from:val('fn_tFrom'),to:val('fn_tTo')});
function permitDlg(id,err=''){const x=st.trips.find(y=>y.id===id),c=cOf(x.caseId),r=RULE('r_acc');
 openDlg(head(t('fn_permitCheck'))+`<div class="dlg-body">${errBox(err)}<p class="t-body-m">${esc(t('fn_permitQ',{n:L(c.name)}))}</p>${citeLinks(r)}<p class="t-body-s muted">${esc(L(r.m))}</p>
 <div class="list" style="margin-top:12px"><div class="li"><span class="lead ${c.steps.permit.at?'pri':'hi'}">${ms(c.steps.permit.at?'check':'close')}</span><span class="grow"><div class="t-body-l">${t('fn_s_permit')}</div><div class="t-body-m muted">${c.steps.permit.at?t('fn_c_doneOn',{d:fDay(c.steps.permit.at)}):t('fn_notYet')}</div></span></div></div></div>
 ${foot(`<button class="btn filled has-icon st" data-act="fn_permitOk" data-id="${id}">${ms('check')}${t('fn_permitConfirm')}</button>`)}`)}

function secDlg(err={},v={}){
 openDlg(head(t('fn_addSection'))+`<div class="dlg-body"><div class="form">${inp('fn_sCem',t('fn_secCem'),v.cem,err.cem,'data-autofocus')}${inp('fn_sAddr',t('fn_secAddr'),v.addr,'')}
 <div class="row2">${inp('fn_sCode',t('fn_secCode'),v.code,err.code,'maxlength="8"',t('fn_secCodeHelp'))}${inp('fn_sCount',t('fn_secCount'),v.count??'32',err.count,'type="number" min="1" max="400" inputmode="numeric"')}</div></div></div>
 ${foot(`<button class="btn filled st" data-act="fn_secSave">${t('fn_save')}</button>`)}`)}
function vehDlg(err={},v={kind:'hearse'}){
 openDlg(head(t('fn_addVehicle'))+`<div class="dlg-body"><div class="form">${inp('fn_vName',t('fn_vName'),v.name,err.name,'data-autofocus')}
 <div class="row2">${sel('fn_vKind',t('fn_vKind'),[['hearse',t('fn_hearse')],['van',t('fn_van')]],v.kind)}${inp('fn_vPlate',t('fn_vPlate'),v.plate,err.plate,'dir="ltr"')}</div>
 <div class="row2">${inp('fn_vCap',t('fn_vCap'),v.cap??'1',err.cap,'type="number" min="1" max="6" inputmode="numeric"')}${inp('fn_vMiles',t('fn_vMiles'),v.miles,err.miles,'type="number" min="0" inputmode="numeric"')}</div>
 ${inp('fn_vSvc',t('fn_vSvc'),v.svc,'','type="date"')}</div></div>
 ${foot(`<button class="btn filled st" data-act="fn_vehSave">${t('fn_save')}</button>`)}`)}
function staffDlg(err={},v={role:'tech',est:true}){st.estTmp=v.est;
 openDlg(head(t('fn_addStaff'))+`<div class="dlg-body"><div class="form">${inp('fn_fName',t('fn_name'),v.name,err.name,'data-autofocus')}
 <div class="row2">${sel('fn_fRole',t('fn_sRole'),['fd','tech','vol'].map(r=>[r,t('fn_role_'+r)]),v.role)}${inp('fn_fLic',t('fn_sLic'),v.lic,'')}</div>
 <div class="switch-row"><div><div class="t-body-l">${t('fn_sEst')}</div><div class="t-body-s muted">${t('fn_sEstHelp')}</div></div><button type="button" class="switch ${v.est?'on':''}" role="switch" aria-checked="${!!v.est}" aria-label="${t('fn_sEst')}" data-act="fn_estT"></button></div></div></div>
 ${foot(`<button class="btn filled st" data-act="fn_staffSave">${t('fn_save')}</button>`)}`)}

/* ---------- announcements (what `view` users see) ---------- */
const annRows=()=>{const l=annLoad();return (l.data&&l.data.fnAnnouncements)||[]};
function annCard(a){const d=new Date(a.janazahAt);return `<div class="li"><span class="lead pri">${ms('mosque')}</span><span class="grow"><div class="t-body-s muted">${t('fn_inna')}</div><div class="t-body-l">${esc(t('fn_janFor',{n:a.deceasedName}))}</div><div class="t-body-m muted num">${esc(t('fn_janLine',{day:fDay(d),pr:prName(a.janazahPrayer,d),time:fTime(d)}))} · ${esc(t(a.place==='yard'?'fn_yard':'fn_hall'))}${a.burialPlace?' · '+esc(a.burialPlace):''}</div>${a.note?`<div class="t-body-s muted">${esc(a.note)}</div>`:''}</span><span class="tag neutral">${t('fn_notSentTag')}</span></div>`}
function annView(){const l=annLoad();let body;
 if(l.status==='loading'&&!l.data)body=MH.loadingView();else if(l.status==='error'&&!l.data)body=MH.errorView(l.error,'fn_reload');
 else body=annRows().length?`<div class="list">${annRows().map(annCard).join('')}</div>`:MH.emptyView('mosque',t('fn_noAnn'),t('fn_noAnnSub'));
 return deptHead(t('mod_funeral'))+`<p class="t-body-m muted">${t('fn_viewOnly')}</p><section class="section"><div class="section-h"><div class="t-title-m">${t('fn_annT')}</div></div>${body}</section>`}
function mainView(){if(!canE())return annView();const l=wsLoad();
 if(!l.data){if(l.status==='error')return deptHead(t('mod_funeral'))+MH.errorView(l.error,'fn_reload');return deptHead(t('mod_funeral'))+MH.loadingView()}
 hydrate(l.data);return st.caseId?caseView():listView()}

/* ---------- cemetery directory ---------- */
function dirTab(){load('cem');load('zip');const ds=dataState();
 const pick=st.pickCem?cOf(st.pickCem):null;
 const banner=pick?`<div class="fn-pickban">${ms('place')}<span class="grow">${esc(t('fn_pickingFor',{n:L(pick.name)}))}</span><button class="btn text st" data-act="fn_pickCancel">${t('fn_cancel')}</button></div>`:'';
 const head_=`${banner}<div class="t-body-m muted" style="margin-bottom:12px">${t('fn_dirNote')}</div>`;
 if(ds==='loading')return head_+loadingCard();if(ds==='err')return head_+errorCard();
 const m=DATA.cem.j.meta,d=st.dir;const states=[...new Set(DATA.cem.j.items.map(x=>x.state))].sort();
 let res='';
 if(d.err)res=`<div class="fn-err" role="alert">${ms('error')}<span>${esc(d.err)}</span></div>`;
 const items=DATA.cem.j.items.filter(x=>(!d.state||x.state===d.state)&&(d.type==='all'||x.type===d.type));
 const list=d.res?items.map(x=>({x,mi:hav(d.res.p,[x.lat,x.lng])})).sort((a,b)=>a.mi-b.mi).slice(0,15):items.map(x=>({x})).sort((a,b)=>a.x.state.localeCompare(b.x.state)||a.x.name.localeCompare(b.x.name)).slice(0,60);
 return head_+`<div class="card outlined fn-card"><div class="fn-dirform"><label class="tf"><input id="fn_dq" value="${esc(d.q)}" placeholder="95051 · San Jose, CA" autocomplete="postal-code" inputmode="text"><span class="lbl">${t('fn_dirQ')}</span><span class="help">${t('fn_dirQh')}</span></label><button class="btn tonal has-icon st" data-act="fn_dirGo">${ms('near_me')}${t('fn_find')}</button></div>
 <div class="row2" style="margin-top:12px">${sel('fn_dState',t('fn_state'),[['',t('fn_allStates')],...states.map(s=>[s,s])],d.state)}${sel('fn_dType',t('fn_type'),[['all',t('fn_fAll')],['muslim',t('fn_ty_muslim')],['section',t('fn_ty_section')],['listed',t('fn_ty_listed')]],d.type)}</div></div>${res}
 <div class="section-h section"><div class="t-title-m">${d.res?esc(t('fn_nearestTo',{q:d.res.lbl})):t('fn_allN',{n:items.length})}</div><span class="t-body-s muted">${t('fn_dsetN',{n:m.count,s:m.coverage.length})}</span></div>
 <div class="list">${list.map(({x,mi})=>`<div class="li fn-cem"><span class="lead sq ${x.type==='muslim'?'pri':x.type==='section'?'ter':'lo'}">${ms('landscape')}</span><span class="grow"><div class="t-body-l" dir="auto" style="text-align:start">${esc(x.name)}</div><div class="t-body-m muted" dir="auto" style="text-align:start">${esc([x.address,x.city,x.state,x.zip].filter(Boolean).join(', '))}</div>
  <div class="fn-tags" style="margin-top:4px">${mi!=null?`<span class="tag info num">${t('fn_mi',{n:mi<10?mi.toFixed(1):Math.round(mi)})}</span>`:''}<span class="tag neutral">${t('fn_ty_'+x.type)}</span><span class="tag neutral">${t('fn_prc_'+x.precision)}</span>${x.phone?`<span class="tag neutral num" dir="ltr">${esc(x.phone)}</span>`:''}</div>
  ${x.note?`<div class="t-body-s muted">${esc(x.note)}</div>`:''}
</span><div class="fn-acts"><a class="btn text has-icon st" href="${esc(mapUrl(x))}" target="_blank" rel="noopener">${ms('map')}${t('fn_map')}</a><a class="btn text has-icon st" href="${esc(x.source)}" target="_blank" rel="noopener">${ms('link')}${t('fn_source')}</a>${pick?`<button class="btn tonal st" data-act="fn_useCem" data-id="${x.id}">${t('fn_useCem')}</button>`:''}</div></div>`).join('')||`<div class="empty">${t('fn_noCem')}</div>`}</div>
 <p class="t-body-s muted">${t('fn_dirScope')}</p>`}

/* ---------- rules page ---------- */
function rulesTab(){return `${disclaimer()}<div class="section-h"><div class="t-title-m">${t('fn_rulesT')}</div></div><div class="list">${RULES.map(r=>`<div class="li"><span class="lead sq lo">${ms('gavel')}</span><span class="grow"><div class="t-body-l">${esc(L(r.t))}</div><div class="t-body-m">${esc(L(r.m))}</div>${citeLinks(r)}<div class="t-body-s muted"><a href="${esc(r.chk)}" target="_blank" rel="noopener">${t('fn_checkedAt')}</a></div></span></div>`).join('')}</div>
 <section class="section"><div class="section-h"><div class="t-title-m">${t('fn_formsT')}</div></div><div class="list">${FORMS.map(f=>`<div class="li"><span class="lead sq ter">${ms('description')}</span><span class="grow"><div class="t-body-l">${esc(L(f.t))}</div><div class="t-body-m muted">${esc([f.no||t('fn_noNumber'),f.rev||t('fn_revUnknown')].join(' · '))}</div><div class="t-body-s"><a href="${esc(f.src)}" target="_blank" rel="noopener">${esc(L(f.srcT))}</a></div></span></div>`).join('')}</div></section>`}

const fail=m=>{snack(m,'error');return null};
const A2={
 fn_reload:()=>{MH.invalidate('funeral.');st._src=null;render()},
 fn_ctab:d=>{closeDlg();st.ctab=d.v;render()},
 fn_comp:()=>compDlg(),
 fn_kT:(d,el)=>{st.cv[d.k]=!st.cv[d.k];el.classList.toggle('on',st.cv[d.k]);el.setAttribute('aria-checked',st.cv[d.k])},
 fn_compSave:async(d,el)=>{const v=compVals(),e={};if(v.med&&new Date(v.med)>nowD())e.med=t('fn_err_future');
  if((v.fe||v.fel)&&!(v.fe&&v.fel)){e.fe=v.fe?'':t('fn_err_name');e.fel=v.fel?'':t('fn_err_lic')}
  if((v.fd||v.fdl)&&!(v.fd&&v.fdl)){e.fd=v.fd?'':t('fn_err_name');e.fdl=v.fdl?'':t('fn_err_lic')}
  if(v.rn&&!v.rc)e.rc=t('fn_err_cat');if(Object.values(e).some(Boolean))return compDlg(e,v);
  const c=cur();await mut('FnSaveCompliance',{caseId:c.id,coronerStatus:v.cor,medicalCertifiedAt:v.med?new Date(v.med).toISOString():null,birthDate:v.dob||null,refrigerated:!!v.refrig,gplGiven:!!v.gpl,containerRule:v.box,
   feName:v.fe||null,feLicense:v.fel||null,feAddress:c.fe.addr||null,fdName:v.fd||null,fdLicense:v.fdl||null,rtcName:v.rn||null,rtcRelation:v.rr||null,rtcCategory:v.rc||0},{btn:el,close:true,success:t('fn_compSaved')})},
 fn_doc:d=>docDlg(d.id),
 fn_docSave:async(d,el)=>{const c=cur(),id=st.docId,f=FORMS.find(x=>x.id===id);let values=null;
  if(f.kind==='ws'){values={};const list=id==='vs11'?VS11:VS9;for(const [,k] of list){if(NOSTORE.has(k))continue;const i=$('#fn_w_'+k);if(!i)continue;const v=i.value.trim();c.v[k]=v;if(v!==prefill(c,k))values[k]=v}}
  let s_=val('fn_dSt');const list=id==='vs11'?VS11:id==='vs9'?VS9:null;
  if(list&&['cp','fd'].includes(s_)&&missing(c,list)){c.docs[id]='ip';docDlg(id);snack(t('fn_cantComplete'),'error');return}
  if(list&&s_==='ns')s_='ip';await mut('FnSaveDocument',{caseId:c.id,doc:id,status:s_,values},{btn:el,close:true,success:t('fn_docSaved')})},
 fn_print:()=>{document.body.classList.add('fn-printing');try{window.print()}finally{setTimeout(()=>document.body.classList.remove('fn-printing'),300)}},
 fn_cust:()=>custDlg(),
 fn_custSave:async(d,el)=>{const v={at:val('fn_hAt'),from:val('fn_hFrom'),to:val('fn_hTo'),by:val('fn_hBy'),note:val('fn_hNote')},e={};
  if(!v.at)e.at=t('fn_err_when');else if(new Date(v.at)>nowD())e.at=t('fn_err_future');if(!v.from)e.from=t('fn_err_place');if(!v.to)e.to=t('fn_err_place');if(!v.by)e.by=t('fn_err_staff');
  if(Object.keys(e).length)return custDlg(e,v);const s_=sOf(v.by);
  await mut('FnAddCustody',{caseId:cur().id,at:new Date(v.at).toISOString(),fromParty:v.from,toParty:v.to,staffName:s_.n.en,note:v.note||null},{btn:el,close:true,success:t('fn_custSaved')})},
 fn_day:d=>{st.day=+d.v;render()},
 fn_trip:()=>{if(!active().length)return fail(t('fn_needCase'));if(!st.vehicles.length||!st.staff.length)return fail(t('fn_needFleet'));tripDlg()},
 fn_tripSave:async(d,el)=>{const v=tripVals();const need=[['caseId','fn_case'],['veh','fn_vehicle'],['drv','fn_driver'],['time','fn_time'],['from','fn_pickup'],['to','fn_dropoff']].find(([k])=>!v[k]);
  if(need)return tripDlg(t('fn_err_need',{f:t(need[1])}),v);const s_=sOf(v.drv);if(!s_.est)return tripDlg(t('fn_err_drv',{n:L(s_.n)}),v);
  const [h,m]=v.time.split(':').map(Number);const at=dayStart(+v.day);at.setHours(h,m,0,0);
  const x={id:'new',caseId:v.caseId,kind:v.kind,veh:v.veh,drv:v.drv,at,dur:+v.dur,status:'sched'};
  const cf=conflicts(x);if(cf.length){const y=cf[0];return tripDlg(t('fn_err_conf',{w:y.veh===x.veh?L(vOf(y.veh).name):L(sOf(y.drv).n),t:fTime(y.at),k:t('fn_k_'+y.kind)}),v)}
  const r=await mut('FnCreateTrip',{caseId:v.caseId,kind:v.kind,vehicleId:v.veh,driverId:v.drv,fromPlace:v.from,toPlace:v.to,startsAt:at.toISOString(),durationMin:+v.dur},{btn:el,close:true,success:t('fn_tripSaved'),icon:'local_shipping'});
  if(r){st.day=+v.day;render()}},
 fn_tAdv:async(d,el)=>{const x=st.trips.find(y=>y.id===d.id),c=cOf(x.caseId);const nx=TSTEP[TSTEP.indexOf(x.status)+1];
  if(nx==='enroute'&&x.kind==='cem'&&!x.permit)return permitDlg(x.id);
  if(nx==='enroute'&&conflicts(x).some(y=>['enroute','picked'].includes(y.status)))return fail(t('fn_busyNow'));
  if(nx==='enroute')return mut('FnTripDepart',{tripId:x.id,caseId:x.caseId},{btn:el,success:t('fn_ts_enroute'),icon:'local_shipping'});
  const dv=sOf(x.drv),hold=L(dv.n)+', '+L(vOf(x.veh).name);
  await mut('FnTripHandoff',{tripId:x.id,caseId:x.caseId,status:nx,fromParty:nx==='picked'?L(x.from):hold,toParty:nx==='picked'?hold:L(x.to),staffName:dv.n.en,note:nx==='deliv'&&x.kind==='cem'&&x.permit?'Permit delivered with remains (HSC §103075)':null},{btn:el,success:t('fn_ts_'+nx),icon:'local_shipping'})},
 fn_permitOk:async(d,el)=>{const x=st.trips.find(y=>y.id===d.id),c=cOf(x.caseId);if(!c.steps.permit.at)return permitDlg(x.id,t('fn_err_noPermit'));
  await mut('FnTripPermit',{tripId:x.id,caseId:x.caseId},{btn:el,close:true,success:t('fn_permitOn')})},
 fn_vMaint:async(d,el)=>{const v=vOf(d.id);if(!v.maint&&st.trips.some(x=>x.veh===v.id&&x.status!=='deliv'))return fail(t('fn_vHasTrips'));
  await mut('FnSetVehicleMaintenance',{vehicleId:v.id,inMaintenance:!v.maint},{btn:el,success:t(v.maint?'fn_vs_avail':'fn_vs_maint')})},
 fn_addVeh:()=>vehDlg(),
 fn_vehSave:async(d,el)=>{const v={name:val('fn_vName'),kind:val('fn_vKind'),plate:val('fn_vPlate'),cap:val('fn_vCap'),miles:val('fn_vMiles'),svc:val('fn_vSvc')},e={};
  if(!v.name)e.name=t('fn_err_name');if(!v.plate)e.plate=t('fn_err_plate');if(!(+v.cap>=1))e.cap=t('fn_err_cap');if(v.miles!==''&&!(+v.miles>=0))e.miles=t('fn_err_neg');if(Object.keys(e).length)return vehDlg(e,v);
  await mut('FnAddVehicle',{name:v.name,kind:v.kind,plate:v.plate,capacity:+v.cap,miles:v.miles===''?null:Math.round(+v.miles),serviceDue:v.svc||null},{btn:el,close:true,success:t('fn_vehSaved'),icon:'local_shipping'})},
 fn_addStaff:()=>staffDlg(),
 fn_estT:(d,el)=>{st.estTmp=!st.estTmp;el.classList.toggle('on',st.estTmp);el.setAttribute('aria-checked',st.estTmp)},
 fn_staffSave:async(d,el)=>{const v={name:val('fn_fName'),role:val('fn_fRole'),lic:val('fn_fLic'),est:!!st.estTmp};if(!v.name)return staffDlg({name:t('fn_err_name')},v);
  await mut('FnAddStaff',{name:v.name,role:v.role,license:v.lic||null,isEstablishment:v.est},{btn:el,close:true,success:t('fn_staffSaved'),icon:'person_add'})},
 fn_addSec:()=>secDlg(),
 fn_secSave:async(d,el)=>{const v={cem:val('fn_sCem'),addr:val('fn_sAddr'),code:val('fn_sCode'),count:val('fn_sCount')},e={};
  if(!v.cem)e.cem=t('fn_err_name');if(!v.code)e.code=t('fn_err_code');else if(st.sections.some(x=>x.code.toLowerCase()===v.code.toLowerCase()))e.code=t('fn_err_codeDup');
  if(!(+v.count>=1&&+v.count<=400&&Number.isInteger(+v.count)))e.count=t('fn_err_count');if(Object.keys(e).length)return secDlg(e,v);
  await mut('FnAddSection',{code:v.code,cemetery:v.cem,address:v.addr||null,plotCount:+v.count},{btn:el,close:true,success:t('fn_sectionSaved'),icon:'grid_view'})},
 fn_retry:()=>{for(const k in DATA)if(DATA[k].s==='err')DATA[k].s='idle';render()},
 fn_dirGo:()=>{const d=st.dir;d.q=val('fn_dq');d.err='';d.res=null;if(!d.q){d.err=t('fn_geoFmt');return render()}const g=geocode(d.q);if(g.err)d.err=g.err;else d.res=g;render()},
 fn_pickDir:()=>{st.pickCem=st.caseId;st.tab='dir';st.caseId=null;go('funeral')},
 fn_pickCancel:()=>{const id=st.pickCem;st.pickCem=null;st.caseId=id;go('funeral')},
 fn_useCem:async(d,el)=>{const c=cOf(st.pickCem),x=cemById(d.id);
  const r=await mut('FnSetDirCemetery',{caseId:c.id,cemDirId:x.id,cemName:x.name,cemCity:x.city||null,cemState:x.state||null},{btn:el,success:t('fn_cemSet',{n:x.name}),icon:'landscape'});
  if(r){st.pickCem=null;st.caseId=c.id;go('funeral')}},
 fn_useOwn:()=>{if(!st.sections.length)return fail(t(canM()?'fn_emptySectionsSub':'fn_emptySectionsAsk'));A_pick()}
};
function A_pick(){const c=cur();if(c.plot)st.sec=pOf(c.plot).secId;pickDlg()}

const EN2={fn_g_dec:'Decedent',fn_g_stat:'Statistical information',fn_g_res:'Usual residence',fn_g_fam:'Informant, spouse and parents',fn_g_disp:'Disposition and funeral establishment',fn_g_place:'Place of death',fn_dispatch:'Dispatch',fn_dir:'Cemeteries',fn_rules:'CA rules',fn_ct_over:'Overview',fn_ct_comp:'Compliance',fn_ct_docs:'Documents',fn_ct_cust:'Custody',
 fn_cemT:'Cemetery',fn_dirBtn:'Directory',fn_ownBtn:'Masjid section',fn_noCemYet:'No cemetery chosen yet',fn_dueBy:'Due {d}',fn_overdueBy:'Overdue since {d}',fn_blocked:'Blocked until: {s}',fn_masjidPractice:'Masjid practice (no state rule)',
 fn_err_dcFirst:'Register the death certificate first. The permit is issued after the certificate is filed (HSC §103050).',fn_err_cemFirst:'Choose a cemetery first.',fn_compBad:'{n} compliance items need action',
 fn_loading:'Loading data…',fn_loadingSub:'Cemetery list and ZIP code centroids',fn_loadErr:'Could not load the data',fn_retry:'Try again',
 fn_geoNoZip:'ZIP code {q} was not found. Check the number.',fn_geoFmt:'Enter a 5-digit ZIP code, or a city and state like "San Jose, CA".',fn_geoNoCity:'"{q}" was not found. Check the spelling and the 2-letter state.',
 fn_c_corYes:'Coroner case',fn_c_corUnk:'Not yet checked',fn_c_corRep:'Reportable: coroner notified',fn_c_corNo:'Checked: not reportable',fn_c_medAt:'Certified {d}',fn_c_medCor:'Coroner completes it (3 days after exam)',
 fn_c_overdue:'Overdue: was due {d}',fn_c_due:'Due {d}',fn_c_doneOn:'Done {d}',fn_c_beforeBurial:'Needed before burial',fn_c_onBoard:'Permit confirmed on board',fn_c_checkBoard:'Confirm the permit before the cemetery trip leaves',fn_c_noTrip:'No cemetery trip scheduled yet',
 fn_c_refYes:'Refrigerated',fn_c_refNeed:'Held over 24 hours: confirm refrigeration',fn_c_refNot:'Not yet 24 hours, or burial done',fn_c_rtcWho:'{n} ({k})',fn_c_rtcNone:'Person with the right to control not recorded',fn_c_licNone:'Licensee details missing',fn_c_given:'Given to family',fn_c_notGiven:'Not recorded as given',
 fn_rtc1:'Agent under health care power of attorney',fn_rtc2:'Surviving spouse',fn_rtc3:'Adult child(ren)',fn_rtc4:'Parent(s)',fn_rtc5:'Adult sibling(s)',fn_rtc6:'Adult relative, next degree',fn_rtc7:'Conservator of the person',fn_rtc8:'Conservator of the estate',fn_rtc9:'Public administrator',fn_rtc0:'—',
 fn_ds_ns:'Not started',fn_ds_ip:'In progress',fn_ds_cp:'Complete',fn_ds_fd:'Filed',
 fn_box_unknown:'Cemetery rule not confirmed',fn_box_shroud:'Cemetery allows shroud-only burial',fn_box_container:'Cemetery requires a container',
 fn_verifyReg:'Verify with county registrar',fn_disclaimer:'Information only, not legal advice. Confirm with the local registrar and your licensed funeral director.',
 fn_compT:'California compliance',fn_compN:'{a} of {b} pass',fn_compEdit:'Edit details',fn_pass:'Pass',fn_fix:'Fix',
 fn_g_cor:'Coroner and certification',fn_corQ:'Is the death reportable to the coroner?',fn_medAt:'Medical section certified at',fn_medHelp:'Leave empty if not yet certified',fn_dob:'Date of birth',
 fn_g_care:'Care and prices',fn_refrigQ:'Remains refrigerated by the establishment',fn_gplQ:'General Price List given to the family',fn_boxQ:'Cemetery rule on containers',
 fn_g_lic:'Licensees',fn_feName:'Funeral establishment name',fn_feLic:'Establishment license number',fn_fdName:'Funeral director name',fn_fdLic:'Funeral director license number',
 fn_g_rtc:'Right to control disposition',fn_rtcName:'Name of person with the right',fn_rtcCat:'Category (HSC §7100 order)',
 fn_wsShort:'Worksheet',fn_genShort:'Generated document',fn_missN:'{n} fields missing',fn_noSsn:'Enter directly in EDRS. This app does not store Social Security numbers.',fn_missing:'Missing: fill in, or enter N/A if not applicable',fn_status:'Status',
 fn_wsBanner:'Worksheet for entry into EDRS / submission to the local registrar. Not an official form.',fn_revUnknown:'Revision date: verify with county registrar',fn_wsEnglish:'Values are kept in English, as entered in EDRS. Pre-filled from the case; edit and save to update the case.',fn_print:'Print',
 fn_bureauNote:'Cemetery and Funeral Bureau, California Department of Consumer Affairs: www.cfb.ca.gov. Confirm the exact contact wording required on page 1 (B&P §7685.3).',
 fn_sgsT:'Statement of Funeral Goods and Services Selected',fn_sgsFor:'For the funeral of {n}',fn_item:'Item',fn_price:'Price',fn_sgsCash:'Cash advance items, if any, are listed at good-faith estimates until actual charges are known (16 C.F.R. §453.2(b)(5)).',
 fn_sigRtc:'Signature of person with the right to control disposition · Date',fn_sigFd:'Funeral director: {n}, license {l} · Signature · Date',
 fn_rtcT:'Declaration of right to control disposition',fn_rtcBody:'I, {d}, am the {r} of {n}. Under California Health and Safety Code §7100, I hold the right to control the disposition of the remains as: {k}.',fn_rtcBody2:'To my knowledge, no person with a higher priority under §7100 is available, and the deceased left no contrary directions under §7100.1. I request burial according to Islamic practice.',
 fn_sigDecl:'Signature of declarant · Date',fn_sigWit:'Witness (masjid representative) · Date',
 fn_authT:'Family authorization',fn_authBody:'I, {d}, authorize {org} and its {t} to perform the Islamic washing (ghusl) and shrouding (kafan) of {n}, and to hold the janazah prayer.',
 fn_auth1:'I decline embalming. Embalming is not required by California law.',fn_auth2:'I authorize release of the deceased to the licensed funeral establishment named above.',fn_auth3:'I understand burial follows the cemetery\'s rules on shrouds and outer containers.',
 fn_authNote:'Masjid document. Not a state form.',fn_sigMasjid:'For {org} · Date',
 fn_custodyT:'Chain of custody',fn_custAdd:'Add handoff',fn_by:'by {n}',fn_custNone:'No handoffs recorded yet.',fn_when:'Date and time',fn_from2:'From (person or place)',fn_to:'To (person or place)',fn_staff:'Staff member',fn_noteOpt:'Note (optional)',
 fn_k_first:'First call',fn_k_masjid:'To masjid for janazah',fn_k_cem:'To cemetery',fn_ts_sched:'Scheduled',fn_ts_enroute:'En route',fn_ts_picked:'Picked up',fn_ts_deliv:'Delivered',
 fn_permitOn:'Permit on board',fn_permitOff:'Permit not confirmed',fn_conflict:'Double-booked',fn_ta_enroute:'Depart',fn_ta_picked:'Picked up',fn_ta_deliv:'Delivered',
 fn_hearse:'Hearse',fn_van:'Removal van',fn_capN:'carries {n}',fn_vs_avail:'Available',fn_vs_trip:'On trip',fn_vs_maint:'Maintenance',fn_miles:'{n} mi',fn_svc:'Service due {d}',fn_noTrips:'No trips this day',fn_vBack:'Back in service',fn_vMaintB:'Send to maintenance',
 fn_newTrip:'New trip',fn_dispNote:'Each trip needs a vehicle, a driver from the licensed establishment\'s staff, and a time. Double-bookings are flagged.',fn_staffT:'Drivers and staff',
 fn_role_fd:'Funeral director',fn_role_tech:'Removal technician',fn_role_vol:'Masjid volunteer',fn_estStaff:'Establishment staff',fn_notEst:'Not establishment staff',fn_canDrive:'Can drive',fn_noDrive:'Cannot drive remains',
 fn_tripKind:'Trip type',fn_vehicle:'Vehicle',fn_driver:'Driver',fn_time:'Time',fn_dur:'Duration',fn_pickup:'Pickup',fn_pickHelp2:'Hospital, home, coroner, or masjid',fn_dropoff:'Drop-off',fn_drvNote:'* marks people who are not staff of the licensed establishment. They cannot be assigned as drivers.',
 fn_permitCheck:'Permit on board?',fn_permitQ:'Before leaving for the cemetery with {n}, confirm the disposition permit is in the vehicle.',fn_notYet:'Not done yet',fn_permitConfirm:'Permit is on board',
 fn_pickingFor:'Choosing a cemetery for {n}',fn_dirNote:'Muslim cemeteries and Muslim sections in the USA, compiled from published sources. Type a ZIP code or city to see the nearest.',
 fn_dirQ:'ZIP code or city, state',fn_dirQh:'Example: 95051 or San Jose, CA',fn_find:'Find nearest',fn_state:'State',fn_allStates:'All states',fn_type:'Type',
 fn_ty_muslim:'Muslim cemetery',fn_ty_section:'Muslim section',fn_ty_listed:'Listed by a masjid',fn_nearestTo:'Nearest to {q}',fn_allN:'{n} cemeteries',fn_dsetN:'Dataset: {n} entries in {s} states',fn_mi:'{n} mi',
 fn_prc_source:'Location: published point','fn_prc_source-point':'Location: published point','fn_prc_zip-centroid':'Location: ZIP centroid','fn_prc_city-centroid':'Location: city centroid',
 fn_map:'Map',fn_source:'Source',fn_useCem:'Use for case',fn_noCem:'No cemeteries match these filters.',fn_dirScope:'This list is partial. A full US list would come from USGS GNIS cemetery features or OpenStreetMap (landuse=cemetery with religion=muslim). Always call the cemetery to confirm.',
 fn_rulesT:'California rules for a Muslim burial',fn_checkedAt:'Where the text was checked',fn_formsT:'Forms and documents',fn_noNumber:'No form number',
 fn_err_future:'The date cannot be in the future.',fn_err_lic:'Enter the license number.',fn_err_cat:'Choose the HSC §7100 category.',fn_compSaved:'Compliance details saved',fn_cantComplete:'Fill in the missing fields before marking it complete.',fn_docSaved:'Document saved',
 fn_err_when:'Enter the date and time.',fn_err_place:'Enter a person or place.',fn_err_staff:'Choose the staff member.',fn_custSaved:'Handoff recorded',fn_err_need:'Fill in: {f}.',fn_err_drv:'{n} is not staff of the licensed establishment. Choose another driver.',
 fn_err_conf:'{w} is already booked at {t} ({k}). Choose another time, vehicle or driver.',fn_tripSaved:'Trip scheduled',fn_busyNow:'This vehicle or driver is on another trip right now.',fn_err_noPermit:'The disposition permit is not done yet, so it cannot be on board. Complete the burial permit step first.',
 fn_vHasTrips:'This vehicle has open trips. Reassign them first.',fn_cemSet:'Cemetery set: {n}'};
const AR2={fn_g_dec:'بيانات المتوفى',fn_g_stat:'البيانات الإحصائية',fn_g_res:'محل الإقامة المعتاد',fn_g_fam:'المبلِّغ والزوج والوالدان',fn_g_disp:'الدفن ودار الجنائز',fn_g_place:'مكان الوفاة',fn_dispatch:'التوجيه',fn_dir:'المقابر',fn_rules:'أنظمة كاليفورنيا',fn_ct_over:'نظرة عامة',fn_ct_comp:'الامتثال',fn_ct_docs:'المستندات',fn_ct_cust:'سلسلة العهدة',
 fn_cemT:'المقبرة',fn_dirBtn:'الدليل',fn_ownBtn:'قسم المسجد',fn_noCemYet:'لم تُختر مقبرة بعد',fn_dueBy:'الموعد النهائي {d}',fn_overdueBy:'متأخر منذ {d}',fn_blocked:'معلّق حتى: {s}',fn_masjidPractice:'ممارسة المسجد (لا يوجد نظام حكومي)',
 fn_err_dcFirst:'سجّل شهادة الوفاة أولًا، فالتصريح يصدر بعد تقديم الشهادة (المادة 103050).',fn_err_cemFirst:'اختر مقبرة أولًا.',fn_compBad:'{n} بنود امتثال تحتاج إجراء',
 fn_loading:'جارٍ تحميل البيانات…',fn_loadingSub:'قائمة المقابر ومراكز الرموز البريدية',fn_loadErr:'تعذّر تحميل البيانات',fn_retry:'إعادة المحاولة',
 fn_geoNoZip:'لم يُعثر على الرمز البريدي {q}. تحقّق من الرقم.',fn_geoFmt:'أدخل رمزًا بريديًا من 5 أرقام، أو مدينة وولاية مثل "San Jose, CA".',fn_geoNoCity:'لم يُعثر على "{q}". تحقّق من الإملاء ورمز الولاية المكوّن من حرفين.',
 fn_c_corYes:'حالة لدى الطبيب الشرعي',fn_c_corUnk:'لم يُتحقَّق بعد',fn_c_corRep:'واجبة الإبلاغ: أُبلغ الطبيب الشرعي',fn_c_corNo:'تم التحقق: لا يلزم الإبلاغ',fn_c_medAt:'صُدّق {d}',fn_c_medCor:'يكمله الطبيب الشرعي (خلال 3 أيام من الفحص)',
 fn_c_overdue:'متأخر: كان موعده {d}',fn_c_due:'الموعد {d}',fn_c_doneOn:'أُنجز {d}',fn_c_beforeBurial:'مطلوب قبل الدفن',fn_c_onBoard:'تأكّد وجود التصريح في المركبة',fn_c_checkBoard:'أكّد وجود التصريح قبل انطلاق رحلة المقبرة',fn_c_noTrip:'لم تُجدول رحلة إلى المقبرة بعد',
 fn_c_refYes:'مبرَّد',fn_c_refNeed:'تجاوز 24 ساعة: أكّد التبريد',fn_c_refNot:'لم تمضِ 24 ساعة، أو تم الدفن',fn_c_rtcWho:'{n} ({k})',fn_c_rtcNone:'لم يُسجَّل صاحب حق التصرّف',fn_c_licNone:'بيانات المرخَّص ناقصة',fn_c_given:'سُلّمت للعائلة',fn_c_notGiven:'لم يُسجَّل تسليمها',
 fn_rtc1:'الوكيل بموجب توكيل الرعاية الصحية',fn_rtc2:'الزوج أو الزوجة',fn_rtc3:'الابن أو الأبناء البالغون',fn_rtc4:'الوالدان',fn_rtc5:'الإخوة البالغون',fn_rtc6:'قريب بالغ من الدرجة التالية',fn_rtc7:'الوصي على الشخص',fn_rtc8:'الوصي على التركة',fn_rtc9:'المدير العام للتركات',fn_rtc0:'—',
 fn_ds_ns:'لم يبدأ',fn_ds_ip:'قيد الإعداد',fn_ds_cp:'مكتمل',fn_ds_fd:'مُقدَّم',
 fn_box_unknown:'لم يُتأكَّد من نظام المقبرة',fn_box_shroud:'المقبرة تسمح بالدفن بالكفن فقط',fn_box_container:'المقبرة تشترط حاوية',
 fn_verifyReg:'تحقّق لدى مسجّل المقاطعة',fn_disclaimer:'للعلم فقط وليست استشارة قانونية. تأكّد من المسجّل المحلي ومن مدير الجنائز المرخّص.',
 fn_compT:'الامتثال لأنظمة كاليفورنيا',fn_compN:'{a} من {b} مستوفاة',fn_compEdit:'تعديل التفاصيل',fn_pass:'مستوفى',fn_fix:'معالجة',
 fn_g_cor:'الطبيب الشرعي والتصديق',fn_corQ:'هل يجب إبلاغ الطبيب الشرعي بالوفاة؟',fn_medAt:'وقت التصديق على القسم الطبي',fn_medHelp:'اتركه فارغًا إن لم يُصدَّق بعد',fn_dob:'تاريخ الميلاد',
 fn_g_care:'الرعاية والأسعار',fn_refrigQ:'الجثمان مبرَّد لدى دار الجنائز',fn_gplQ:'سُلّمت قائمة الأسعار العامة للعائلة',fn_boxQ:'نظام المقبرة بشأن الحاويات',
 fn_g_lic:'المرخَّصون',fn_feName:'اسم دار الجنائز',fn_feLic:'رقم ترخيص الدار',fn_fdName:'اسم مدير الجنائز',fn_fdLic:'رقم ترخيص مدير الجنائز',
 fn_g_rtc:'حق التصرّف في الجثمان',fn_rtcName:'اسم صاحب الحق',fn_rtcCat:'الفئة (ترتيب المادة 7100)',
 fn_wsShort:'ورقة عمل',fn_genShort:'مستند مُنشأ',fn_missN:'{n} حقول ناقصة',fn_noSsn:'أدخله مباشرة في نظام EDRS. لا يحفظ هذا التطبيق أرقام الضمان الاجتماعي.',fn_missing:'ناقص: املأه أو اكتب N/A إن لم ينطبق',fn_status:'الحالة',
 fn_wsBanner:'ورقة عمل للإدخال في نظام EDRS أو للتقديم إلى المسجّل المحلي. ليست نموذجًا رسميًا.',fn_revUnknown:'تاريخ المراجعة: تحقّق لدى مسجّل المقاطعة',fn_wsEnglish:'تُحفظ القيم بالإنجليزية كما تُدخل في نظام EDRS. مُعبّأة مسبقًا من الحالة؛ عدّلها واحفظها لتحديث الحالة.',fn_print:'طباعة',
 fn_bureauNote:'مكتب المقابر والجنائز، إدارة شؤون المستهلك في كاليفورنيا: www.cfb.ca.gov. تحقّق من صيغة بيانات التواصل المطلوبة في الصفحة الأولى (المادة 7685.3).',
 fn_sgsT:'بيان السلع والخدمات الجنائزية المختارة',fn_sgsFor:'لجنازة {n}',fn_item:'البند',fn_price:'السعر',fn_sgsCash:'تُدرج المبالغ المدفوعة مقدّمًا للغير، إن وُجدت، بتقديرات بحسن نية حتى تُعرف المبالغ الفعلية (16 C.F.R. §453.2(b)(5)).',
 fn_sigRtc:'توقيع صاحب حق التصرّف · التاريخ',fn_sigFd:'مدير الجنائز: {n}، الترخيص {l} · التوقيع · التاريخ',
 fn_rtcT:'إقرار حق التصرّف في الجثمان',fn_rtcBody:'أنا {d}، {r} للمتوفى {n}. وبموجب المادة 7100 من قانون الصحة والسلامة في كاليفورنيا، أملك حق التصرّف في الجثمان بصفتي: {k}.',fn_rtcBody2:'وحسب علمي، لا يوجد شخص أعلى مني أولوية وفق المادة 7100، ولم يترك المتوفى تعليمات مخالفة وفق المادة 7100.1. وأطلب الدفن وفق الشريعة الإسلامية.',
 fn_sigDecl:'توقيع المُقِرّ · التاريخ',fn_sigWit:'الشاهد (ممثل المسجد) · التاريخ',
 fn_authT:'تفويض العائلة',fn_authBody:'أنا {d}، أفوّض {org} و{t} بتغسيل {n} وتكفينه وإقامة صلاة الجنازة عليه.',
 fn_auth1:'أرفض التحنيط، فالتحنيط غير مطلوب في قانون كاليفورنيا.',fn_auth2:'أفوّض بتسليم المتوفى إلى دار الجنائز المرخّصة المذكورة أعلاه.',fn_auth3:'أعلم أن الدفن يخضع لأنظمة المقبرة بشأن الكفن والحاويات الخارجية.',
 fn_authNote:'وثيقة من المسجد، وليست نموذجًا حكوميًا.',fn_sigMasjid:'عن {org} · التاريخ',
 fn_custodyT:'سلسلة العهدة',fn_custAdd:'إضافة تسليم',fn_by:'بواسطة {n}',fn_custNone:'لم يُسجَّل أي تسليم بعد.',fn_when:'التاريخ والوقت',fn_from2:'من (شخص أو مكان)',fn_to:'إلى (شخص أو مكان)',fn_staff:'الموظف',fn_noteOpt:'ملاحظة (اختياري)',
 fn_k_first:'النقل الأولي',fn_k_masjid:'إلى المسجد للصلاة',fn_k_cem:'إلى المقبرة',fn_ts_sched:'مجدولة',fn_ts_enroute:'في الطريق',fn_ts_picked:'تم الاستلام',fn_ts_deliv:'تم التسليم',
 fn_permitOn:'التصريح في المركبة',fn_permitOff:'التصريح غير مؤكَّد',fn_conflict:'حجز مزدوج',fn_ta_enroute:'انطلاق',fn_ta_picked:'تم الاستلام',fn_ta_deliv:'تم التسليم',
 fn_hearse:'عربة جنائز',fn_van:'مركبة نقل',fn_capN:'تتسع لـ {n}',fn_vs_avail:'متاحة',fn_vs_trip:'في رحلة',fn_vs_maint:'في الصيانة',fn_miles:'{n} ميل',fn_svc:'الصيانة القادمة {d}',fn_noTrips:'لا رحلات في هذا اليوم',fn_vBack:'إعادتها للخدمة',fn_vMaintB:'إرسالها للصيانة',
 fn_newTrip:'رحلة جديدة',fn_dispNote:'تحتاج كل رحلة إلى مركبة وسائق من موظفي دار الجنائز المرخّصة ووقت محدد. ويُنبَّه إلى الحجز المزدوج.',fn_staffT:'السائقون والموظفون',
 fn_role_fd:'مدير جنائز',fn_role_tech:'فني نقل',fn_role_vol:'متطوع في المسجد',fn_estStaff:'من موظفي الدار',fn_notEst:'ليس من موظفي الدار',fn_canDrive:'يمكنه القيادة',fn_noDrive:'لا يقود نقل الجثامين',
 fn_tripKind:'نوع الرحلة',fn_vehicle:'المركبة',fn_driver:'السائق',fn_time:'الوقت',fn_dur:'المدة',fn_pickup:'مكان الاستلام',fn_pickHelp2:'مستشفى أو منزل أو طبيب شرعي أو مسجد',fn_dropoff:'مكان التسليم',fn_drvNote:'علامة * تعني أن الشخص ليس من موظفي الدار المرخّصة، فلا يمكن تعيينه سائقًا.',
 fn_permitCheck:'هل التصريح في المركبة؟',fn_permitQ:'قبل الانطلاق إلى المقبرة بجثمان {n}، تأكّد من وجود تصريح التصرّف في المركبة.',fn_notYet:'لم يُنجز بعد',fn_permitConfirm:'التصريح في المركبة',
 fn_pickingFor:'اختيار مقبرة لـ {n}',fn_dirNote:'المقابر الإسلامية والأقسام الإسلامية في الولايات المتحدة، مجمّعة من مصادر منشورة. اكتب رمزًا بريديًا أو مدينة لعرض الأقرب.',
 fn_dirQ:'الرمز البريدي أو المدينة والولاية',fn_dirQh:'مثال: 95051 أو San Jose, CA',fn_find:'البحث عن الأقرب',fn_state:'الولاية',fn_allStates:'كل الولايات',fn_type:'النوع',
 fn_ty_muslim:'مقبرة إسلامية',fn_ty_section:'قسم إسلامي',fn_ty_listed:'مدرجة لدى مسجد',fn_nearestTo:'الأقرب إلى {q}',fn_allN:'{n} مقبرة',fn_dsetN:'البيانات: {n} مدخلًا في {s} ولاية',fn_mi:'{n} ميل',
 fn_prc_source:'الموقع: نقطة منشورة','fn_prc_source-point':'الموقع: نقطة منشورة','fn_prc_zip-centroid':'الموقع: مركز الرمز البريدي','fn_prc_city-centroid':'الموقع: مركز المدينة',
 fn_map:'الخريطة',fn_source:'المصدر',fn_useCem:'اختيارها للحالة',fn_noCem:'لا توجد مقابر تطابق هذه المرشحات.',fn_dirScope:'هذه القائمة جزئية. القائمة الكاملة تأتي من بيانات المقابر في نظام USGS GNIS أو من OpenStreetMap (landuse=cemetery مع religion=muslim). اتصل بالمقبرة دائمًا للتأكد.',
 fn_rulesT:'أنظمة كاليفورنيا للدفن الإسلامي',fn_checkedAt:'مكان مراجعة النص',fn_formsT:'النماذج والمستندات',fn_noNumber:'بلا رقم نموذج',
 fn_err_future:'لا يمكن أن يكون التاريخ في المستقبل.',fn_err_lic:'أدخل رقم الترخيص.',fn_err_cat:'اختر فئة المادة 7100.',fn_compSaved:'حُفظت تفاصيل الامتثال',fn_cantComplete:'املأ الحقول الناقصة قبل وسمه مكتملًا.',fn_docSaved:'حُفظ المستند',
 fn_err_when:'أدخل التاريخ والوقت.',fn_err_place:'أدخل شخصًا أو مكانًا.',fn_err_staff:'اختر الموظف.',fn_custSaved:'سُجّل التسليم',fn_err_need:'املأ: {f}.',fn_err_drv:'{n} ليس من موظفي الدار المرخّصة. اختر سائقًا آخر.',
 fn_err_conf:'{w} محجوز في {t} ({k}). اختر وقتًا أو مركبة أو سائقًا آخر.',fn_tripSaved:'جُدولت الرحلة',fn_busyNow:'هذه المركبة أو هذا السائق في رحلة أخرى الآن.',fn_err_noPermit:'لم يُستخرج تصريح الدفن بعد، فلا يمكن أن يكون في المركبة. أنجز مرحلة تصريح الدفن أولًا.',
 fn_vHasTrips:'لهذه المركبة رحلات مفتوحة. انقلها أولًا.',fn_cemSet:'حُدّدت المقبرة: {n}'};

/* ---------- i18n ---------- */
const EN={fn_emptyCases:'No funeral cases yet',fn_emptyCasesSub:'Open a case when the masjid is told of a death. Case details are visible only to people with Edit access.',
 fn_emptyTeam:'No ghusl volunteers yet',fn_emptyTeamSub:'Add the brothers and sisters who perform ghusl so you can assign them to cases.',fn_noMembers:'No volunteers on this team yet.',
 fn_emptySections:'No burial sections yet',fn_emptySectionsSub:'Add the masjid\'s section at a cemetery to track available, reserved and occupied plots.',fn_emptySectionsAsk:'A manager needs to add the masjid\'s burial section first.',
 fn_addSection:'Add section',fn_secCem:'Cemetery name',fn_secAddr:'Address (optional)',fn_secCode:'Section code',fn_secCodeHelp:'For example: A',fn_secCount:'Number of plots',fn_sectionSaved:'Section added',
 fn_err_code:'Enter a section code.',fn_err_codeDup:'This section code is already used.',fn_err_count:'Enter a whole number from 1 to 400.',
 fn_emptyFund:'No fund activity yet',fn_emptyFundSub:'Record donations to the funeral fund to track its balance.',
 fn_emptyFleet:'No vehicles yet',fn_emptyFleetSub:'Add the hearse and removal vans to schedule trips.',fn_emptyFleetAsk:'A manager needs to add the vehicles first.',fn_emptyStaff:'No drivers or staff yet.',
 fn_addVehicle:'Add vehicle',fn_vName:'Vehicle name',fn_vKind:'Type',fn_vPlate:'License plate',fn_vCap:'Capacity',fn_vMiles:'Mileage (optional)',fn_vSvc:'Next service date (optional)',fn_vehSaved:'Vehicle added',
 fn_err_plate:'Enter the license plate.',fn_err_cap:'Enter a capacity of at least 1.',
 fn_addStaff:'Add staff',fn_sRole:'Role',fn_sLic:'License number (optional)',fn_sEst:'Staff of the licensed funeral establishment',fn_sEstHelp:'Only establishment staff can be assigned to drive remains.',fn_staffSaved:'Staff member added',fn_noStaffYet:'Add staff on the Dispatch tab first.',
 fn_needCase:'Open a case first.',fn_needFleet:'Add a vehicle and a driver first.',
 fn_notConnected:'Not connected yet',fn_msgNotConnected:'Messaging is not connected yet. The announcement is saved and shown to members in Masjid Hub, but nothing is sent.',fn_recordAnn:'Record announcement',fn_notSentTag:'Not sent',
 fn_jDate:'Date',fn_jTime:'Time of the janazah',fn_jTimeHelp:'Right after the fard prayer you choose',fn_err_time:'Enter the date and time of the janazah prayer.',
 fn_annT:'Janazah announcements',fn_noAnn:'No janazah announcements',fn_noAnnSub:'Announcements recorded by the funeral team appear here.',fn_viewOnly:'You can see public janazah announcements. Case details, family contacts and costs need Edit access.',
 fn_plGhusl:'Masjid ghusl room',
 mod_funeral:'Funeral services',mod_funeral_d:'Janazah cases, ghusl teams, burial plots and the funeral fund',
 fn_inna:"Inna lillahi wa inna ilayhi raji'un",fn_newCase:'New case',fn_cases:'Cases',fn_teams:'Ghusl teams',fn_plots:'Plots',fn_fund:'Fund',
 fn_tActive:'Active cases',fn_tPlots:'Plots available',fn_tOnCall:'Ghusl volunteers on call',fn_tFund:'Funeral fund',
 fn_fActive:'Active',fn_fDone:'Completed',fn_fAll:'All',fn_noCases:'No cases here.',
 fn_stepOf:'{a} of {b} steps done',fn_next:'Next: {s}',fn_buried:'Buried {d}',
 fn_s_dc:'Death certificate',fn_s_permit:'Burial permit',fn_s_transport:'Transport to the masjid',fn_s_ghusl:'Ghusl (washing)',fn_s_kafan:'Kafan (shrouding)',fn_s_salah:'Janazah prayer',fn_s_burial:'Burial',
 fn_h_dc:'The doctor or funeral home files the death certificate with the county. Ask the family to fill in the information worksheet early.',
 fn_h_permit:'The funeral home gets the county burial permit. Burial cannot happen without it.',
 fn_h_transport:'Bring the deceased from the hospital or home to the masjid washing room once released.',
 fn_h_ghusl:'Done by the team of the same gender, an odd number of times. Close family of the same gender may take part.',
 fn_h_kafan:'Wrap in plain white unsewn cloth: three sheets for a man, five for a woman.',
 fn_h_salah:'Held at the masjid right after the chosen fard prayer. There is no viewing.',
 fn_h_burial:'Laid on the right side facing the qiblah. Family are welcome to help fill the grave and make dua.',
 fn_rel_released:'Released',fn_rel_pending:'Waiting for release',fn_rel_coroner:'Held by coroner',fn_relLbl:'Release status',
 fn_pt_hosp:'Hospital',fn_pt_home:'Home',fn_pt_care:'Hospice or care facility',fn_pt_other:'Other',
 fn_male:'Male',fn_female:'Female',fn_bros:"Brothers' team",fn_sis:"Sisters' team",
 fn_caseFile:'Case file',fn_ageN:'Age {n}',fn_died:'Died {d}',fn_nextStep:'Next step',fn_markDone:'Mark done',fn_markUndone:'Mark not done',fn_allDone:'All steps are complete.',
 fn_unassigned:'No one assigned',fn_respBy:'Responsible: {n}',fn_doneBy:'Done by {n} · {d}',fn_resp:'Responsible person',fn_fh:'Funeral home',fn_choose:'Choose…',
 fn_workflow:'Steps',fn_schedule:'Schedule janazah',fn_schedShort:'Schedule',fn_change:'Change',fn_edit:'Edit',fn_announce:'Announce',fn_sheet:'Family sheet',fn_costs:'Costs',
 fn_janazah:'Janazah prayer',fn_notSched:'Not scheduled yet',fn_announced:'Announced',fn_notAnn:'Not announced',
 fn_team:'Ghusl team',fn_assign:'Assign',fn_noTeam:'No one assigned yet',fn_notify:'Assign and notify',
 fn_plot:'Burial plot',fn_choosePlot:'Choose plot',fn_noPlot:'No plot yet',fn_family:'Family',fn_nok:'Next of kin',fn_addContact:'Add contact',
 fn_details:'Details',fn_place:'Place of death',fn_coord:'Case coordinator',fn_coordLine:'Your coordinator at the masjid: {n}.',
 fn_total:'Total',fn_fundCovers:'Fund covers',fn_famPays:'Family pays',fn_paid:'Paid',fn_due:'Due {a}',fn_cancel:'Cancel',fn_save:'Save',fn_saveNext:'Save and write announcement',
 fn_err_by:'Choose who is responsible for this step.',fn_err_rel:'The deceased has not been released yet. Change the release status to "Released" first.',
 fn_err_team:'Assign at least 2 ghusl volunteers before marking ghusl done.',fn_err_jan:'Schedule the janazah prayer first.',fn_err_permit:'The burial permit must be done before burial.',fn_err_plot:'Choose a burial plot first.',
 fn_stepSaved:'Step updated',fn_stepDoneSnack:'{s} marked done',fn_stepUndone:'{s} marked not done',
 fn_teamOf:'{t}: the team matches the gender of the deceased.',fn_onCall:'On call',fn_lead:'Team lead',fn_busy:'On a case',fn_err_team2:'Choose at least 2 team members.',fn_teamSaved:'{t}: {n} people assigned. Messaging is not connected yet.',
 fn_day:'Day',fn_prayer:'After which prayer?',fn_location:'Location',fn_hall:'Main prayer hall',fn_yard:'Courtyard',
 fn_pr_fajr:'Fajr',fn_pr_dhuhr:'Dhuhr',fn_pr_asr:'Asr',fn_pr_maghrib:'Maghrib',fn_pr_isha:'Isha',fn_pr_jumuah:"Jumu'ah",
 fn_janLine:'{day} after {pr} · {time}',fn_err_pr:'Choose the prayer the janazah will follow.',fn_warnPermit:'The burial permit is not done yet. Confirm the time with the funeral home before announcing.',fn_janSaved:'Janazah scheduled',
 fn_composer:'Announce janazah',fn_display:'Masjid display',fn_sms:'SMS',fn_email:'Email',fn_subjL:'Subject',
 fn_note:'Extra note (optional)',fn_noteHelp:'Up to 120 characters, for example parking details.',fn_err_note:'Shorten the note to 120 characters or fewer.',
 fn_sendTo:'Send to',fn_smsN:'{n} members with a phone number',fn_emailN:'{n} members with an email',fn_dispN:'Lobby and prayer hall screens',
 fn_err_ch:'Choose at least one way to send the announcement.',fn_send:'Send',fn_sent:'Announcement recorded. Messaging is not connected yet, so nothing was sent.',fn_needJan:'Schedule the janazah first, then announce it.',
 fn_janFor:'Janazah prayer for {n}',fn_burialAt:'Burial at {p}.',
 fn_smsT:'{inna}. {n} has passed away. Janazah prayer: {j}, {org}. {b}{note}Please remember {p} in your duas.',fn_p_m:'him',fn_p_f:'her',fn_pf_m:'him and his family',fn_pf_f:'her and her family',fn_v_m:'',fn_v_f:'',
 fn_chars:'{n} characters · {s} SMS',fn_subj:'Janazah announcement: {n}',
 fn_mail:'Assalamu alaikum,\n\n{inna}. With sadness we share that {n} has passed away.\n\nJanazah prayer: {j}\nLocation: {loc}, {org}\n{b}\n{taz}{note}\nPlease remember {pf} in your duas.\n\n{org}',
 fn_tazLine:"Ta'ziyah: {w}, {d}, {t}\n",
 fn_plotLbl:'Section {s} · Plot {n}',fn_secN:'Section {s}',
 fn_avail:'Available',fn_reserved:'Reserved',fn_occupied:'Occupied',fn_forCase:'Active case',
 fn_plotT:'{id}',fn_assignCase:'Assign to a case',fn_case:'Case',fn_err_case:'Choose a case.',fn_reserveMem:'Pre-reserve for a member',fn_memName:'Member name',fn_name:'Full name',fn_phone:'Phone',fn_reserve:'Reserve',
 fn_err_name:'Enter a name.',fn_err_phone:'Enter a phone number with at least 10 digits.',fn_err_pid:'Choose a plot.',
 fn_resFor:'Reserved for {n}',fn_preFor:'Pre-reserved for {n}',fn_since:'Since {d}',fn_release:'Release plot',fn_released:'Plot released',fn_openCase:'Open case',fn_occTxt:'This plot is in use.',
 fn_plotAssigned:'{p} assigned to {n}',fn_plotReserved:'{p} pre-reserved for {n}',fn_pickHelp:'Tap an available plot to assign it to {n}.',fn_notAvail:'That plot is not available. Choose a white one.',
 fn_preRes:'Member pre-reservations',fn_reservePlot:'Reserve a plot',fn_noPre:'No pre-reservations yet.',fn_resHelp:'Members can reserve a plot ahead of time for themselves or their family.',
 fn_balance:'Fund balance',fn_raised:'Donations this month',fn_paidOut:'Paid for funerals',fn_helped:'Families helped',fn_caseCosts:'Costs by case',fn_activity:'Fund activity',
 fn_gift:'Record donation',fn_amount:'Amount ($)',fn_from:'From (optional)',fn_err_amt:'Enter an amount greater than $0.',fn_giftSaved:'{a} added to the funeral fund',fn_anon:'Anonymous donor',fn_payout:'Funeral costs for {n}',fn_opening:'Balance carried over from October',
 fn_c_kafan:'Kafan and ghusl supplies',fn_c_transport:'Transport',fn_c_plot:'Plot',fn_c_open:'Grave opening and closing',fn_c_permit:'Permits and certificates',
 fn_fundAmt:'Fund covers ($)',fn_fundAvail:'Available in the fund: {a}',fn_err_neg:'Amounts must be numbers of 0 or more.',fn_err_fund:'The fund cannot cover more than the total.',fn_err_bal:'The fund only has {a} available.',fn_famPaid:'Family has paid their part',fn_costSaved:'Costs saved',
 fn_sheetT:'Family information sheet',fn_sheetFor:'For the family of {n}',fn_expect:'What to expect',
 fn_e1:'The masjid and the funeral home take care of the death certificate and burial permit.',fn_e2:'The {t} performs the ghusl and kafan. Close family of the same gender may take part.',
 fn_e3:'The janazah prayer is held right after the fard prayer. There is no viewing.',fn_e4:'Burial follows right after the prayer. Family are welcome at the graveside to make dua.',fn_e5:'Your part of the costs is {a}. The funeral fund covers {f}.',fn_e5p:'Your part of the costs is paid. The funeral fund covers {f}.',
 fn_taz:"Ta'ziyah (condolences)",fn_tazNone:'Not set yet',fn_tazEdit:"Edit ta'ziyah",fn_where:'Location',fn_days:'Days',fn_times:'Times',fn_daysHelp:'For example: Thu – Sat',fn_timesHelp:'For example: after Asr until Isha',
 fn_err_where:'Enter where the family will receive condolences.',fn_tazSaved:"Ta'ziyah details saved",fn_sendFam:'Send to family',fn_sheetSent:'Sheet sent to {n} by SMS and email',
 fn_new_deceased:'About the deceased',fn_fullName:'Full name of the deceased',fn_gender:'Gender',fn_genderHelp:'This decides which ghusl team ({t}) is assigned.',fn_age:'Age (optional)',fn_dod:'Date of death',fn_placeType:'Place of death',fn_placeName:'Hospital name or address (optional)',
 fn_err_age:'Enter an age between 0 and 120, or leave it empty.',fn_err_dod:'Enter a date that is not in the future.',fn_nokName:'Next of kin name',fn_relation:'Relationship',fn_relHelp:'For example: son, wife',fn_open:'Open case',fn_opened:'Case opened.',
 fn_contactSaved:'Contact added',fn_mem:'Add volunteer',fn_memSaved:'{n} added to the {t}',fn_onCallN:'{n} on call',
 fn_rosterNote:'On-call volunteers are listed first when you assign a ghusl team to a case.',fn_onSnack:'{n} is now on call',fn_offSnack:'{n} is now off call',
 fn_relSaved:'Release status updated',fn_sum:'{a} active cases · {p} plots available',fn_tCase:'Funeral case',fn_tPlot:'Burial plot',fn_tVol:'Ghusl volunteer',fn_markNext:'Mark next step done'};
const AR={fn_emptyCases:'لا توجد حالات جنائز بعد',fn_emptyCasesSub:'افتح حالة عند إبلاغ المسجد بوفاة. تفاصيل الحالة لا يراها إلا من لديه صلاحية التعديل.',
 fn_emptyTeam:'لا يوجد متطوعو غُسل بعد',fn_emptyTeamSub:'أضف الإخوة والأخوات الذين يقومون بالغُسل لتتمكن من تكليفهم بالحالات.',fn_noMembers:'لا يوجد متطوعون في هذا الفريق بعد.',
 fn_emptySections:'لا توجد أقسام دفن بعد',fn_emptySectionsSub:'أضف قسم المسجد في المقبرة لمتابعة القبور المتاحة والمحجوزة والمشغولة.',fn_emptySectionsAsk:'يجب أن يضيف أحد المديرين قسم الدفن الخاص بالمسجد أولًا.',
 fn_addSection:'إضافة قسم',fn_secCem:'اسم المقبرة',fn_secAddr:'العنوان (اختياري)',fn_secCode:'رمز القسم',fn_secCodeHelp:'مثال: A',fn_secCount:'عدد القبور',fn_sectionSaved:'أُضيف القسم',
 fn_err_code:'أدخل رمز القسم.',fn_err_codeDup:'رمز القسم مستخدم من قبل.',fn_err_count:'أدخل عددًا صحيحًا من 1 إلى 400.',
 fn_emptyFund:'لا توجد حركة في الصندوق بعد',fn_emptyFundSub:'سجّل التبرعات لصندوق الجنائز لمتابعة رصيده.',
 fn_emptyFleet:'لا توجد مركبات بعد',fn_emptyFleetSub:'أضف عربة الجنائز ومركبات النقل لجدولة الرحلات.',fn_emptyFleetAsk:'يجب أن يضيف أحد المديرين المركبات أولًا.',fn_emptyStaff:'لا يوجد سائقون أو موظفون بعد.',
 fn_addVehicle:'إضافة مركبة',fn_vName:'اسم المركبة',fn_vKind:'النوع',fn_vPlate:'رقم اللوحة',fn_vCap:'السعة',fn_vMiles:'المسافة المقطوعة (اختياري)',fn_vSvc:'موعد الصيانة القادمة (اختياري)',fn_vehSaved:'أُضيفت المركبة',
 fn_err_plate:'أدخل رقم اللوحة.',fn_err_cap:'أدخل سعة لا تقل عن 1.',
 fn_addStaff:'إضافة موظف',fn_sRole:'الدور',fn_sLic:'رقم الترخيص (اختياري)',fn_sEst:'من موظفي دار الجنائز المرخّصة',fn_sEstHelp:'لا يُكلَّف بقيادة نقل الجثامين إلا موظفو الدار.',fn_staffSaved:'أُضيف الموظف',fn_noStaffYet:'أضف الموظفين من تبويب التوجيه أولًا.',
 fn_needCase:'افتح حالة أولًا.',fn_needFleet:'أضف مركبة وسائقًا أولًا.',
 fn_notConnected:'غير متصل بعد',fn_msgNotConnected:'المراسلة غير متصلة بعد. يُحفظ الإعلان ويظهر للأعضاء في Masjid Hub، لكن لا يُرسَل شيء.',fn_recordAnn:'تسجيل الإعلان',fn_notSentTag:'لم يُرسَل',
 fn_jDate:'التاريخ',fn_jTime:'وقت صلاة الجنازة',fn_jTimeHelp:'بعد الصلاة المفروضة التي تختارها مباشرة',fn_err_time:'أدخل تاريخ صلاة الجنازة ووقتها.',
 fn_annT:'إعلانات الجنائز',fn_noAnn:'لا توجد إعلانات جنائز',fn_noAnnSub:'تظهر هنا الإعلانات التي يسجّلها فريق الجنائز.',fn_viewOnly:'يمكنك رؤية إعلانات الجنائز العامة. تفاصيل الحالات وبيانات العائلة والتكاليف تتطلب صلاحية التعديل.',
 fn_plGhusl:'مغسلة المسجد',
 mod_funeral:'خدمات الجنائز',mod_funeral_d:'حالات الجنائز وفرق الغُسل وقبور الدفن وصندوق الجنائز',
 fn_inna:'إنا لله وإنا إليه راجعون',fn_newCase:'حالة جديدة',fn_cases:'الحالات',fn_teams:'فرق الغُسل',fn_plots:'القبور',fn_fund:'الصندوق',
 fn_tActive:'حالات جارية',fn_tPlots:'قبور متاحة',fn_tOnCall:'متطوعو غُسل مناوبون',fn_tFund:'صندوق الجنائز',
 fn_fActive:'جارية',fn_fDone:'مكتملة',fn_fAll:'الكل',fn_noCases:'لا توجد حالات هنا.',
 fn_stepOf:'اكتملت {a} من {b} مراحل',fn_next:'التالي: {s}',fn_buried:'دُفن {d}',
 fn_s_dc:'شهادة الوفاة',fn_s_permit:'تصريح الدفن',fn_s_transport:'النقل إلى المسجد',fn_s_ghusl:'الغُسل',fn_s_kafan:'التكفين',fn_s_salah:'صلاة الجنازة',fn_s_burial:'الدفن',
 fn_h_dc:'يقدّم الطبيب أو دار الجنائز شهادة الوفاة إلى المقاطعة. اطلب من العائلة تعبئة استمارة البيانات مبكرًا.',
 fn_h_permit:'تستخرج دار الجنائز تصريح الدفن من المقاطعة، ولا يجوز الدفن من دونه.',
 fn_h_transport:'نقل المتوفى من المستشفى أو المنزل إلى مغسلة المسجد بعد الإفراج عنه.',
 fn_h_ghusl:'يتولاه فريق من جنس المتوفى نفسه، وتراً. ويجوز لأقاربه من الجنس نفسه المشاركة.',
 fn_h_kafan:'يُلفّ في قماش أبيض غير مخيط: ثلاث لفائف للرجل وخمس للمرأة.',
 fn_h_salah:'تُقام في المسجد بعد الصلاة المفروضة المختارة مباشرة، ولا يُعرض الجثمان للمشاهدة.',
 fn_h_burial:'يوضع على جنبه الأيمن مستقبلًا القبلة، ويمكن للعائلة المشاركة في الدفن والدعاء.',
 fn_rel_released:'تم الإفراج',fn_rel_pending:'بانتظار الإفراج',fn_rel_coroner:'لدى الطبيب الشرعي',fn_relLbl:'حالة الإفراج عن الجثمان',
 fn_pt_hosp:'مستشفى',fn_pt_home:'المنزل',fn_pt_care:'دار رعاية',fn_pt_other:'مكان آخر',
 fn_male:'ذكر',fn_female:'أنثى',fn_bros:'فريق الإخوة',fn_sis:'فريق الأخوات',
 fn_caseFile:'ملف الحالة',fn_ageN:'العمر {n}',fn_died:'تاريخ الوفاة {d}',fn_nextStep:'المرحلة التالية',fn_markDone:'تم الإنجاز',fn_markUndone:'إلغاء الإنجاز',fn_allDone:'اكتملت جميع المراحل.',
 fn_unassigned:'لم يُكلَّف أحد',fn_respBy:'المسؤول: {n}',fn_doneBy:'أنجزها {n} · {d}',fn_resp:'الشخص المسؤول',fn_fh:'دار الجنائز',fn_choose:'اختر…',
 fn_workflow:'المراحل',fn_schedule:'تحديد موعد الجنازة',fn_schedShort:'تحديد',fn_change:'تغيير',fn_edit:'تعديل',fn_announce:'إعلان',fn_sheet:'ورقة العائلة',fn_costs:'التكاليف',
 fn_janazah:'صلاة الجنازة',fn_notSched:'لم يُحدَّد موعد بعد',fn_announced:'تم الإعلان',fn_notAnn:'لم يُعلَن',
 fn_team:'فريق الغُسل',fn_assign:'تكليف',fn_noTeam:'لم يُكلَّف أحد بعد',fn_notify:'تكليف وإبلاغ',
 fn_plot:'القبر',fn_choosePlot:'اختيار قبر',fn_noPlot:'لم يُحدَّد قبر بعد',fn_family:'العائلة',fn_nok:'أقرب الأقارب',fn_addContact:'إضافة جهة اتصال',
 fn_details:'التفاصيل',fn_place:'مكان الوفاة',fn_coord:'منسّق الحالة',fn_coordLine:'منسّقكم في المسجد: {n}.',
 fn_total:'الإجمالي',fn_fundCovers:'يغطيه الصندوق',fn_famPays:'تدفعه العائلة',fn_paid:'مدفوع',fn_due:'مستحق {a}',fn_cancel:'إلغاء',fn_save:'حفظ',fn_saveNext:'حفظ وكتابة الإعلان',
 fn_err_by:'اختر الشخص المسؤول عن هذه المرحلة.',fn_err_rel:'لم يُفرَج عن الجثمان بعد. غيّر حالة الإفراج إلى «تم الإفراج» أولًا.',
 fn_err_team:'كلّف متطوعَين اثنين على الأقل للغُسل قبل تأكيد إنجازه.',fn_err_jan:'حدّد موعد صلاة الجنازة أولًا.',fn_err_permit:'يجب استخراج تصريح الدفن قبل الدفن.',fn_err_plot:'اختر قبرًا أولًا.',
 fn_stepSaved:'تم تحديث المرحلة',fn_stepDoneSnack:'تم إنجاز: {s}',fn_stepUndone:'أُلغي إنجاز: {s}',
 fn_teamOf:'{t}: الفريق من جنس المتوفى نفسه.',fn_onCall:'مناوب',fn_lead:'قائد الفريق',fn_busy:'مكلّف بحالة',fn_err_team2:'اختر عضوين على الأقل.',fn_teamSaved:'{t}: كُلّف {n} أشخاص. المراسلة غير متصلة بعد.',
 fn_day:'اليوم',fn_prayer:'بعد أي صلاة؟',fn_location:'المكان',fn_hall:'قاعة الصلاة الرئيسية',fn_yard:'الساحة',
 fn_pr_fajr:'الفجر',fn_pr_dhuhr:'الظهر',fn_pr_asr:'العصر',fn_pr_maghrib:'المغرب',fn_pr_isha:'العشاء',fn_pr_jumuah:'الجمعة',
 fn_janLine:'{day} بعد صلاة {pr} · {time}',fn_err_pr:'اختر الصلاة التي تُقام بعدها الجنازة.',fn_warnPermit:'لم يُستخرج تصريح الدفن بعد. تأكّد من الموعد مع دار الجنائز قبل الإعلان.',fn_janSaved:'تم تحديد موعد الجنازة',
 fn_composer:'إعلان الجنازة',fn_display:'شاشة المسجد',fn_sms:'رسالة نصية',fn_email:'بريد إلكتروني',fn_subjL:'الموضوع',
 fn_note:'ملاحظة إضافية (اختياري)',fn_noteHelp:'حتى 120 حرفًا، مثل تفاصيل المواقف.',fn_err_note:'اختصر الملاحظة إلى 120 حرفًا أو أقل.',
 fn_sendTo:'الإرسال إلى',fn_smsN:'{n} عضوًا لديهم رقم هاتف',fn_emailN:'{n} عضوًا لديهم بريد إلكتروني',fn_dispN:'شاشات المدخل وقاعة الصلاة',
 fn_err_ch:'اختر طريقة واحدة على الأقل لإرسال الإعلان.',fn_send:'إرسال',fn_sent:'سُجّل الإعلان. المراسلة غير متصلة بعد، لذلك لم يُرسَل شيء.',fn_needJan:'حدّد موعد الجنازة أولًا ثم أعلنها.',
 fn_janFor:'صلاة الجنازة على {n}',fn_burialAt:'الدفن في {p}.',
 fn_smsT:'{inna}. {v} إلى رحمة الله تعالى {n}. صلاة الجنازة: {j} في {org}. {b}{note}نسألكم {p} الدعاء بالرحمة والمغفرة.',fn_p_m:'له',fn_p_f:'لها',fn_pf_m:'له ولأهله',fn_pf_f:'لها ولأهلها',fn_v_m:'انتقل',fn_v_f:'انتقلت',
 fn_chars:'عدد الأحرف: {n} · عدد الرسائل: {s}',fn_subj:'إعلان جنازة: {n}',
 fn_mail:'السلام عليكم ورحمة الله وبركاته،\n\n{inna}. ننعى إليكم وفاة {n}.\n\nصلاة الجنازة: {j}\nالمكان: {loc}، {org}\n{b}\n{taz}{note}\nنسألكم الدعاء {pf} بالرحمة والصبر.\n\n{org}',
 fn_tazLine:'العزاء: {w}، {d}، {t}\n',
 fn_plotLbl:'القسم {s} · القبر {n}',fn_secN:'القسم {s}',
 fn_avail:'متاح',fn_reserved:'محجوز',fn_occupied:'مشغول',fn_forCase:'حالة جارية',
 fn_plotT:'{id}',fn_assignCase:'تخصيص لحالة',fn_case:'الحالة',fn_err_case:'اختر حالة.',fn_reserveMem:'حجز مسبق لعضو',fn_memName:'اسم العضو',fn_name:'الاسم الكامل',fn_phone:'الهاتف',fn_reserve:'حجز',
 fn_err_name:'أدخل الاسم.',fn_err_phone:'أدخل رقم هاتف من 10 أرقام على الأقل.',fn_err_pid:'اختر قبرًا.',
 fn_resFor:'محجوز لـ {n}',fn_preFor:'محجوز مسبقًا لـ {n}',fn_since:'منذ {d}',fn_release:'إلغاء الحجز',fn_released:'تم إلغاء حجز القبر',fn_openCase:'فتح الحالة',fn_occTxt:'هذا القبر مشغول.',
 fn_plotAssigned:'خُصص {p} لـ {n}',fn_plotReserved:'حُجز {p} مسبقًا لـ {n}',fn_pickHelp:'اضغط على قبر متاح لتخصيصه لـ {n}.',fn_notAvail:'هذا القبر غير متاح. اختر قبرًا أبيض.',
 fn_preRes:'الحجوزات المسبقة للأعضاء',fn_reservePlot:'حجز قبر',fn_noPre:'لا توجد حجوزات مسبقة بعد.',fn_resHelp:'يمكن للأعضاء حجز قبر مسبقًا لأنفسهم أو لعائلاتهم.',
 fn_balance:'رصيد الصندوق',fn_raised:'تبرعات هذا الشهر',fn_paidOut:'مدفوع للجنائز',fn_helped:'عائلات مستفيدة',fn_caseCosts:'التكاليف حسب الحالة',fn_activity:'حركة الصندوق',
 fn_gift:'تسجيل تبرع',fn_amount:'المبلغ ($)',fn_from:'من (اختياري)',fn_err_amt:'أدخل مبلغًا أكبر من 0 دولار.',fn_giftSaved:'أُضيف {a} إلى صندوق الجنائز',fn_anon:'متبرع لم يذكر اسمه',fn_payout:'تكاليف جنازة {n}',fn_opening:'الرصيد المرحّل من أكتوبر',
 fn_c_kafan:'الكفن ومستلزمات الغُسل',fn_c_transport:'النقل',fn_c_plot:'القبر',fn_c_open:'حفر القبر وردمه',fn_c_permit:'التصاريح والشهادات',
 fn_fundAmt:'يغطيه الصندوق ($)',fn_fundAvail:'المتاح في الصندوق: {a}',fn_err_neg:'يجب أن تكون المبالغ أرقامًا من 0 فأكثر.',fn_err_fund:'لا يمكن أن يغطي الصندوق أكثر من الإجمالي.',fn_err_bal:'المتاح في الصندوق {a} فقط.',fn_famPaid:'دفعت العائلة حصتها',fn_costSaved:'تم حفظ التكاليف',
 fn_sheetT:'ورقة معلومات العائلة',fn_sheetFor:'إلى عائلة {n}',fn_expect:'ماذا تتوقعون',
 fn_e1:'يتولى المسجد ودار الجنائز شهادة الوفاة وتصريح الدفن.',fn_e2:'يتولى {t} الغُسل والتكفين، ويجوز للأقارب من الجنس نفسه المشاركة.',
 fn_e3:'تُقام صلاة الجنازة بعد الصلاة المفروضة مباشرة، ولا يُعرض الجثمان للمشاهدة.',fn_e4:'يكون الدفن بعد الصلاة مباشرة، ويمكن للعائلة حضور الدفن والدعاء عند القبر.',fn_e5:'حصتكم من التكاليف {a}، ويغطي صندوق الجنائز {f}.',fn_e5p:'تم دفع حصتكم من التكاليف، ويغطي صندوق الجنائز {f}.',
 fn_taz:'العزاء',fn_tazNone:'لم يُحدَّد بعد',fn_tazEdit:'تعديل العزاء',fn_where:'المكان',fn_days:'الأيام',fn_times:'الأوقات',fn_daysHelp:'مثال: من الخميس إلى السبت',fn_timesHelp:'مثال: من بعد العصر حتى العشاء',
 fn_err_where:'أدخل مكان استقبال المعزّين.',fn_tazSaved:'تم حفظ تفاصيل العزاء',fn_sendFam:'إرسال إلى العائلة',fn_sheetSent:'أُرسلت الورقة إلى {n} برسالة نصية وبريد إلكتروني',
 fn_new_deceased:'بيانات المتوفى',fn_fullName:'الاسم الكامل للمتوفى',fn_gender:'الجنس',fn_genderHelp:'يحدد هذا فريق الغُسل ({t}) الذي يُكلَّف.',fn_age:'العمر (اختياري)',fn_dod:'تاريخ الوفاة',fn_placeType:'مكان الوفاة',fn_placeName:'اسم المستشفى أو العنوان (اختياري)',
 fn_err_age:'أدخل عمرًا بين 0 و120، أو اتركه فارغًا.',fn_err_dod:'أدخل تاريخًا ليس في المستقبل.',fn_nokName:'اسم أقرب الأقارب',fn_relation:'صلة القرابة',fn_relHelp:'مثال: ابنه، زوجته',fn_open:'فتح الحالة',fn_opened:'فُتحت الحالة.',
 fn_contactSaved:'أُضيفت جهة الاتصال',fn_mem:'إضافة متطوع',fn_memSaved:'أُضيف {n} إلى {t}',fn_onCallN:'{n} مناوبون',
 fn_rosterNote:'يظهر المتطوعون المناوبون أولًا عند تكليف فريق غُسل بحالة.',fn_onSnack:'{n} مناوب الآن',fn_offSnack:'{n} خارج المناوبة الآن',
 fn_relSaved:'تم تحديث حالة الإفراج',fn_sum:'{a} حالات جارية · {p} قبرًا متاحًا',fn_tCase:'حالة جنازة',fn_tPlot:'قبر',fn_tVol:'متطوع غُسل',fn_markNext:'إنجاز المرحلة التالية'};

/* ---------- register ---------- */
register({
 key:'funeral',icon:'mosque',core:false,defaultOn:true,order:80,i18n:{en:{...EN,...EN2},ar:{...AR,...AR2}},
 css:`.fn-page,.fn-dlg{font-variant-numeric:tabular-nums}.fn-card{--dlg-bg:var(--panel);display:grid;gap:8px}
.fn-hero{gap:10px}
.fn-tags{display:flex;gap:6px;flex-wrap:wrap}
.fn-next{display:flex;gap:12px;align-items:center;flex-wrap:wrap;border-radius:16px;background:var(--surface-c);padding:12px 16px}
.fn-next .grow{flex:1;min-width:160px}.fn-next>.ms{color:var(--primary)}
.fn-side{display:grid;gap:12px;align-content:start;grid-template-columns:minmax(0,1fr)}
.fn-card .section-h{flex-wrap:wrap}
.fn-ck{width:32px;height:32px;border-radius:50%;border:2px solid var(--outline);display:grid;place-items:center;flex:none;color:var(--on-surface-variant);position:relative;z-index:1}
.fn-ck.on{background:var(--primary);border-color:var(--primary);color:var(--on-primary)}
.fn-step.done .t-body-l{color:var(--on-surface-variant)}
.fn-mem{display:flex;gap:12px;align-items:center;padding:8px 0}.fn-mem .grow{flex:1;min-width:0}.fn-mem .fn-tags:empty{display:none}.fn-mem .fn-tags{margin-top:4px}
.fn-err,.fn-warn{border-radius:12px;padding:12px 16px;display:flex;gap:12px;align-items:flex-start;margin-bottom:16px}
.fn-err{background:var(--error-container);color:var(--on-error-container)}.fn-warn{background:var(--warn-container);color:var(--on-warn-container)}
.fn-gridwrap{overflow-x:auto;padding-block-end:4px}.fn-grid{display:grid;grid-template-columns:repeat(8,minmax(48px,1fr));gap:6px;max-width:520px;min-width:426px}
.fn-plot{aspect-ratio:1;border-radius:8px;border:1px solid var(--outline);background:var(--surface-lowest);font-size:12px;font-weight:700;color:var(--on-surface);display:grid;place-items:center;padding:0;min-width:0}
.fn-plot.res,.fn-sw.res{background:var(--warn-container);color:var(--on-warn-container);border-color:transparent}
.fn-plot.case,.fn-sw.case{background:var(--primary-container);color:var(--on-primary-container);border-color:transparent}
.fn-plot.occ,.fn-sw.occ{background:var(--surface-highest);color:var(--on-surface-variant);border-color:transparent}
.fn-plot span{position:relative;z-index:1}
.fn-legend{display:flex;gap:6px 16px;flex-wrap:wrap;font-size:12px;color:var(--on-surface-variant)}.fn-legend span{display:inline-flex;align-items:center;gap:6px}
.fn-sw{width:14px;height:14px;border-radius:4px;display:inline-block;border:1px solid var(--outline);background:var(--surface-lowest)}
.fn-screen{background:var(--inverse-surface);color:var(--inverse-on-surface);border-radius:16px;padding:20px;text-align:center;display:grid;gap:6px;min-height:200px;align-content:center;border:8px solid var(--surface-highest)}
.fn-phone{display:grid;gap:6px;justify-items:start;background:var(--surface-lowest);border:1px solid var(--outline-variant);border-radius:12px;padding:16px}
.fn-bubble{background:var(--surface-high);border-radius:18px;border-end-start-radius:4px;padding:10px 14px;max-width:100%;white-space:pre-wrap;overflow-wrap:anywhere}
.fn-mail{border:1px solid var(--outline-variant);border-radius:12px;background:var(--surface-lowest);overflow:hidden}.fn-mail-h{padding:12px 16px;background:var(--surface-c)}.fn-mail-b{padding:16px;white-space:pre-wrap;overflow-wrap:anywhere;max-height:260px;overflow:auto}
.fn-sheet{background:var(--surface-lowest);border:1px solid var(--outline-variant);border-radius:12px;padding:20px;display:grid;gap:14px}
.fn-sheet ol{margin:0;padding-inline-start:20px;display:grid;gap:6px}
.fn-taz{border-radius:12px;background:var(--surface-c);padding:12px 16px}
.fn-amt{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:2px 0}
.check-row .grow{position:relative;z-index:1}
[dir="rtl"] .dlg-head [data-act="fn_sheet"] .ms{transform:scaleX(-1)}
.fn-meta{display:flex;flex-wrap:wrap;gap:4px 8px;margin-top:4px;align-items:center}.fn-cite-s{font-size:11px;line-height:16px;color:var(--on-surface-variant);border:1px solid var(--outline-variant);border-radius:6px;padding:0 6px}
.fn-cite{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:4px;font-size:12px}.fn-cite a,.fn-src a,.li a:not(.btn){color:var(--primary)}
.fn-need{color:var(--error)}.fn-ci.bad{background:color-mix(in srgb,var(--warn-container) 35%,transparent)}
.fn-wsbanner{display:flex;gap:12px;align-items:flex-start;border-radius:12px;padding:12px 16px;background:var(--tertiary-container);color:var(--on-tertiary-container);margin-bottom:8px}
.fn-src{display:flex;gap:6px;align-items:center;margin:4px 0 8px;overflow-wrap:anywhere}
.fn-ws input{font-size:15px}.fn-ws-row{display:flex;gap:12px;align-items:flex-start;padding:4px 4px 8px;border-bottom:1px dashed var(--outline-variant)}.fn-no{min-width:40px;font-weight:700;color:var(--on-surface-variant)}.fn-ws-row .grow{flex:1;min-width:0}
.fn-print-doc{background:var(--surface-lowest);color:var(--on-surface);border:1px solid var(--outline-variant);border-radius:12px;padding:20px;display:grid;gap:12px}
.fn-doc-h{border-bottom:1px solid var(--outline-variant);padding-bottom:8px}.fn-bureau{font-size:12px;border:1px solid var(--outline);border-radius:8px;padding:8px 12px;font-weight:700}
.fn-tbl{width:100%;border-collapse:collapse;font-size:14px}.fn-tbl th,.fn-tbl td{height:48px;padding-block:6px;padding-inline:4px;border-bottom:1px solid var(--outline-variant);text-align:start}.fn-tbl .num{text-align:end}
.fn-sig{margin-top:16px}.fn-sigline{border-bottom:1px solid var(--on-surface);height:28px}.fn-ul{margin:0;padding-inline-start:20px;display:grid;gap:4px}
.fn-board{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));align-items:start}
.fn-trip{align-items:flex-start;flex-wrap:wrap}.fn-trip.bad{background:color-mix(in srgb,var(--error-container) 45%,transparent)}.fn-time{font-weight:700;min-width:64px;padding-top:2px}
.fn-time{min-width:56px}.fn-trip .grow{flex:1 1 170px}
.fn-load,.fn-errcard{gap:12px;justify-items:start}.fn-prog{width:100%;height:4px;border-radius:2px;background:var(--surface-highest);overflow:hidden;position:relative}
.fn-prog i{position:absolute;inset-block:0;inset-inline-start:0;width:40%;background:var(--primary);border-radius:2px;animation:fn-ind 1.2s infinite cubic-bezier(.4,0,.2,1)}
@keyframes fn-ind{0%{inset-inline-start:-40%}100%{inset-inline-start:100%}}
.fn-dirform{display:flex;gap:12px;align-items:flex-start;flex-wrap:wrap}.fn-dirform .tf{flex:1;min-width:200px}.fn-dirform .btn{margin-block-start:8px}
.fn-cem{align-items:flex-start;flex-wrap:wrap}.fn-acts{display:flex;flex-wrap:wrap;gap:4px;margin-inline-start:auto;align-self:center}
.fn-pickban{display:flex;gap:12px;align-items:center;border-radius:16px;background:var(--primary-container);color:var(--on-primary-container);padding-block:8px;padding-inline:16px 8px;margin-block-end:12px}.fn-pickban .grow{flex:1;min-width:0}
a.btn{text-decoration:none}
@media print{body.fn-printing>*:not(#dlg){display:none!important}body.fn-printing #dlg{position:static!important;transform:none!important;width:auto!important;max-height:none!important;box-shadow:none;background:var(--surface-lowest);color:var(--on-surface)}
body.fn-printing #dlg .dlg-head,body.fn-printing #dlg .dlg-foot,body.fn-printing #dlg .fn-src,body.fn-printing #dlg .tf{display:none!important}body.fn-printing .fn-print-doc{border:0;background:var(--surface-lowest);color:var(--on-surface)}}`,
 view(){const lv=st.caseId?3:2;return `<div class="fn-page">`+mainView().replace(/<div class="section-h"( style="[^"]*")?><div class="t-title-m">/g,(m,a)=>`<div class="section-h"${a||''}><div class="t-title-m" role="heading" aria-level="${lv}">`).replace(/<div class="t-headline">/g,(()=>{let i=0;return()=>`<div class="t-headline" role="heading" aria-level="${++i}">`})())+'</div>'},
 seed:'FnSeedDemo',
 summary(){if(!ready())return '';return t('fn_sum',{a:active().length,p:avail().length})},
 home(){const an=annRows().filter(a=>new Date(a.janazahAt)>nowD()-3*36e5);
  const banners=an.map(a=>{const d=new Date(a.janazahAt);return `<button class="janazah st" data-act="${canE()?'fn_open':'go'}" data-id="${esc(a.funeralCase?a.funeralCase.id:'')}" data-v="funeral"><span class="lead pri">${ms('mosque')}</span><span class="grow"><div class="t-body-s muted">${t('fn_inna')}</div><div class="t-title-m">${esc(t('fn_janFor',{n:a.deceasedName}))}</div><div class="t-body-m muted num">${esc(t('fn_janLine',{day:fDay(d),pr:prName(a.janazahPrayer,d),time:fTime(d)}))}${a.burialPlace?' · '+esc(a.burialPlace):''}</div></span>${ms('chevron_right','flip muted')}</button>`});
  if(!ready())return{banners};
  const A=active(),sched=A.filter(c=>c.jan);
  return{banners,tiles:[{icon:'mosque',value:A.length,label:t('fn_tActive'),act:'go',data:{v:'funeral'},alert:A.some(c=>c.rel!=='released')}],
   upcoming:sched.map(c=>({date:janDate(c),title:t('fn_janFor',{n:L(c.name)}),sub:fTime(janDate(c))+' · '+t(c.jan.place==='yard'?'fn_yard':'fn_hall'),act:'fn_open',data:{id:c.id}})),
   attention:A.map(c=>({icon:'mosque',tone:c.rel==='coroner'?'hi':c.rel==='pending'?'md':'pri',title:L(c.name),sub:t('fn_next',{s:t('fn_s_'+nextK(c))})+' · '+(compBad(c)?t('fn_compBad',{n:compBad(c)}):t('fn_stepOf',{a:doneN(c),b:7})),tag:{tone:c.rel==='released'?'info':c.rel==='coroner'?'bad':'warn',label:t('fn_rel_'+c.rel)},act:'fn_open',data:{id:c.id}}))}},
 search(q){const R=[];if(!ready())return R;const m=o=>(o.en+' '+o.ar).toLowerCase().includes(q);
  st.cases.forEach(c=>m(c.name)&&R.push({icon:'mosque',title:L(c.name),sub:t('fn_tCase')+' · '+(isDone(c)?t('fn_fDone'):t('fn_next',{s:t('fn_s_'+nextK(c))})),act:'fn_open',data:{id:c.id}}));
  st.members.forEach(x=>m(x.n)&&R.push({icon:'volunteer_activism',title:L(x.n),sub:t('fn_tVol')+' · '+teamName(x.g),act:'fn_tab',data:{v:'teams'}}));
  const pq=q.replace(/\s/g,'');st.plots.forEach(p=>{const lbl=(p.sec+'-'+p.n).toLowerCase();(pq===lbl||pq===lbl.replace('-',''))&&p.st!=='avail'&&R.push({icon:'landscape',title:plotLbl(p.id),sub:t('fn_tPlot')+' · '+t(p.st==='occ'?'fn_occupied':'fn_reserved'),act:'fn_plotGo',data:{id:p.id}})});
  if(DATA.cem.s==='ok')DATA.cem.j.items.forEach(x=>(x.name+' '+x.city).toLowerCase().includes(q)&&R.push({icon:'landscape',title:x.name,sub:t('fn_dir')+' · '+x.city+', '+x.state,act:'fn_tab',data:{v:'dir'}}));
  return R.slice(0,5)},
 create(){if(!canE())return[];return[{icon:'mosque',label:t('fn_newCase'),act:'fn_new'},{icon:'bookmark_add',label:t('fn_reservePlot'),act:'fn_reserve'},{icon:'savings',label:t('fn_gift'),act:'fn_gift'}]},
 fab(){if(!canE()||!ready())return null;if(st.caseId){const c=cur();if(st.ctab==='cust')return{icon:'add',label:t('fn_custAdd'),act:'fn_cust'};if(st.ctab==='comp')return{icon:'edit',label:t('fn_compEdit'),act:'fn_comp'};const k=c&&nextK(c);return k&&st.ctab==='over'?{icon:'check',label:t('fn_markNext'),act:'fn_stepDone',data:{k}}:null}
  if(st.tab==='dispatch')return st.vehicles.length&&st.staff.length?{icon:'add',label:t('fn_newTrip'),act:'fn_trip'}:null;if(st.tab==='dir'||st.tab==='rules')return null;
  return st.tab==='teams'?{icon:'person_add',label:t('fn_mem'),act:'fn_mem'}:st.tab==='plots'?(st.sections.length?{icon:'bookmark_add',label:t('fn_reservePlot'),act:'fn_reserve'}:null):st.tab==='fund'?{icon:'add',label:t('fn_gift'),act:'fn_gift'}:{icon:'add',label:t('fn_newCase'),act:'fn_new'}},
 actions:Object.assign({
  fn_tab:d=>{st.tab=d.v;st.caseId=null;go('funeral')},
  fn_filter:d=>{st.filter=d.v;render()},
  fn_open:d=>{closeDlg();if(!d.id)return go('funeral');st.caseId=d.id;st.ctab='over';go('funeral')},
  fn_back:()=>{st.caseId=null;go('funeral')},
  fn_sec:d=>{st.sec=d.v;render()},
  fn_plotGo:d=>{const p=pOf(d.id);if(!p)return;st.caseId=null;st.tab='plots';st.sec=p.secId;go('funeral');plotDlg(d.id)},
  fn_step:d=>stepDlg(d.k),
  fn_stepSave:async(d,el)=>{await mut('FnStepAssign',{caseId:cur().id,step:d.k,responsible:val('fn_sBy')||null},{btn:el,close:true,success:t('fn_stepSaved')})},
  fn_stepDone:async(d,el)=>{const c=cur(),k=d.k;const by=d.dlg?val('fn_sBy'):c.steps[k].by;
   const e=gate(c,k);if(e)return stepDlg(k,e,by);if(!by)return stepDlg(k,t('fn_err_by'),by);
   const op=k==='permit'?'FnPermitDone':k==='burial'?'FnBurialDone':'FnStepDone';const vars={caseId:c.id,responsible:by};if(op==='FnStepDone')vars.step=k;
   await mut(op,vars,{btn:el,close:true,success:t('fn_stepDoneSnack',{s:t('fn_s_'+k)})})},
  fn_stepUndo:async(d,el)=>{await mut('FnStepUndo',{caseId:cur().id,step:d.k},{btn:el,close:true,success:t('fn_stepUndone',{s:t('fn_s_'+d.k)}),icon:'undo'})},
  fn_team:()=>{st.sel=[...cur().team];teamDlg()},
  fn_tsel:d=>{const i=st.sel.indexOf(d.id);i<0?st.sel.push(d.id):st.sel.splice(i,1);teamDlg()},
  fn_teamSave:async(d,el)=>{if(st.sel.length<2)return teamDlg(t('fn_err_team2'));const c=cur();const add=st.sel.filter(x=>!c.team.includes(x)),rem=c.team.filter(x=>!st.sel.includes(x));
   el.disabled=true;try{for(const id of add)await MH.db.m('FnAssignTeamMember',{caseId:c.id,memberId:id});for(const id of rem)await MH.db.m('FnUnassignTeamMember',{caseId:c.id,memberId:id});
    MH.invalidate('funeral.');closeDlg();snack(t('fn_teamSaved',{t:teamName(c.g),n:st.sel.length}),'volunteer_activism');render()}catch(e){snack(e.message,'error');el.disabled=false}},
  fn_onc:async(d,el)=>{const m=mOf(d.id);await mut('FnSetOnCall',{memberId:m.id,onCall:!m.on},{btn:el,success:t(!m.on?'fn_onSnack':'fn_offSnack',{n:L(m.n)})})},
  fn_jan:()=>openJan(),
  fn_jPr:d=>{janVals();st.jd.pr=d.v;janDlg()},
  fn_janSave:async(d,el)=>{const j=janVals();if(!j.date||!j.time)return janDlg(t('fn_err_time'));if(!j.pr)return janDlg(t('fn_err_pr'));
   const at=new Date(j.date+'T'+j.time);if(isNaN(at))return janDlg(t('fn_err_time'));const c=cur();
   const r=await mut('FnScheduleJanazah',{caseId:c.id,janazahAt:at.toISOString(),janazahPrayer:j.pr,janazahPlace:j.place},{btn:el,success:t('fn_janSaved'),icon:'event'});
   if(r){c.jan={at,pr:j.pr,place:j.place};c.announced=false;st.note='';annDlg()}},
  fn_ann:()=>{const c=cur();if(!c.jan){snack(t('fn_needJan'),'info');return openJan()}st.note=st.note||'';annDlg()},
  fn_pv:d=>{st.pv=d.v;annDlg()},
  fn_ch:d=>{st.ch[d.v]=!st.ch[d.v];annDlg()},
  fn_send:async(d,el)=>{st.note=val('fn_aNote');if(st.note.length>120)return annDlg(t('fn_err_note'));const ch=Object.keys(st.ch).filter(k=>st.ch[k]);if(!ch.length)return annDlg(t('fn_err_ch'));
   const c=cur();await mut('FnRecordAnnouncement',{caseId:c.id,deceasedName:c.name.en,janazahAt:c.jan.at.toISOString(),janazahPrayer:c.jan.pr,place:c.jan.place,burialPlace:c.cem?burialName(c,'en'):null,note:st.note||null,channels:ch.join(',')},{btn:el,close:true,success:t('fn_sent'),icon:'campaign'})},
  fn_pick:()=>A_pick(),
  fn_pickSec:d=>{st.sec=d.v;pickDlg()},
  fn_pickPlot:async(d,el)=>{const p=pOf(d.id),c=cur();if(p.st!=='avail'&&p.caseId!==c.id&&!(p.st==='res'&&!p.caseId))return fail(t('fn_notAvail'));await assignPlot(c,d.id,el)},
  fn_plot:d=>plotDlg(d.id),
  fn_plotAssign:async(d,el)=>{const cid=val('fn_pCase');if(!cid)return plotDlg(d.id,{cid:t('fn_err_case')});await assignPlot(cOf(cid),d.id,el)},
  fn_plotRes:async(d,el)=>{const v={name:val('fn_pName'),phone:val('fn_pPhone')},e={};if(!v.name)e.name=t('fn_err_name');if(digits(v.phone)<10)e.phone=t('fn_err_phone');if(e.name||e.phone)return plotDlg(d.id,e,v);
   const p=pOf(d.id);await mut('FnReservePlot',{sectionId:p.secId,number:p.n,holderName:v.name,holderPhone:v.phone},{btn:el,close:true,success:t('fn_plotReserved',{p:plotLbl(d.id),n:v.name}),icon:'bookmark'})},
  fn_plotRel:async(d,el)=>{const p=pOf(d.id);await mut('FnReleasePlot',{sectionId:p.secId,number:p.n},{btn:el,close:true,success:t('fn_released')})},
  fn_reserve:()=>{if(!ready()||!st.sections.length)return fail(t(canM()?'fn_emptySectionsSub':'fn_emptySectionsAsk'));reserveDlg()},
  fn_resSave:async(d,el)=>{const v={pid:val('fn_rPlot'),name:val('fn_pName'),phone:val('fn_pPhone')},e={};if(!v.pid)e.pid=t('fn_err_pid');if(!v.name)e.name=t('fn_err_name');if(digits(v.phone)<10)e.phone=t('fn_err_phone');
   if(Object.keys(e).length)return reserveDlg(e,v);const p=pOf(v.pid);
   const r=await mut('FnReservePlot',{sectionId:p.secId,number:p.n,holderName:v.name,holderPhone:v.phone},{btn:el,close:true,success:t('fn_plotReserved',{p:plotLbl(v.pid),n:v.name}),icon:'bookmark'});
   if(r){st.tab='plots';st.caseId=null;st.sec=p.secId;go('funeral')}},
  fn_cost:d=>{const id=d.id||st.caseId;st.paidTmp=cOf(id).paid;costDlg(id)},
  fn_paidT:(d,el)=>{st.paidTmp=!st.paidTmp;el.classList.toggle('on',st.paidTmp);el.setAttribute('aria-checked',st.paidTmp)},
  fn_costSave:async(d,el)=>{const c=cOf(d.id),v=costVals();const nums=[...CK.map(k=>v[k]),v.fund].map(x=>x===''?0:Number(x));
   if(nums.some(x=>!isFinite(x)||x<0))return costDlg(d.id,t('fn_err_neg'),v);const tot=nums.slice(0,5).reduce((a,b)=>a+b,0),f=nums[5];
   if(f>tot)return costDlg(d.id,t('fn_err_fund'),v);if(f>bal()+c.fund)return costDlg(d.id,t('fn_err_bal',{a:money(bal()+c.fund)}),v);
   await mut('FnSetCosts',{caseId:c.id,costKafan:cents(nums[0]),costTransport:cents(nums[1]),costPlot:cents(nums[2]),costOpen:cents(nums[3]),costPermit:cents(nums[4]),fundCents:cents(f),familyPaid:!!st.paidTmp},{btn:el,close:true,success:t('fn_costSaved')})},
  fn_sheet:()=>sheetDlg(),
  fn_taz:()=>tazDlg(),
  fn_tazSave:async(d,el)=>{const v={where:val('fn_tWhere'),days:val('fn_tDays'),times:val('fn_tTimes')};if(!v.where)return tazDlg({where:t('fn_err_where')},v);
   const c=cur();const r=await mut('FnSetTaziyah',{caseId:c.id,tazWhere:v.where,tazDays:v.days||null,tazTimes:v.times||null},{btn:el,success:t('fn_tazSaved')});
   if(r){c.taz={where:TP(v.where),days:TP(v.days),times:TP(v.times)};sheetDlg()}},
  fn_contact:()=>contactDlg(),
  fn_contactSave:async(d,el)=>{const v={name:val('fn_kName'),rel:val('fn_kRel'),phone:val('fn_kPhone')},e={};if(!v.name)e.name=t('fn_err_name');if(digits(v.phone)<10)e.phone=t('fn_err_phone');if(e.name||e.phone)return contactDlg(e,v);
   await mut('FnAddContact',{caseId:cur().id,name:v.name,relation:v.rel||null,phone:v.phone},{btn:el,close:true,success:t('fn_contactSaved')})},
  fn_new:()=>{st.ng='m';newDlg()},
  fn_ng:d=>{const v=newVals();st.ng=d.v;newDlg({},v)},
  fn_newSave:async(d,el)=>{const v=newVals(),e={};if(!v.name)e.name=t('fn_err_name');if(v.age!==''&&(!(+v.age>=0&&+v.age<=120)||!Number.isInteger(+v.age)))e.age=t('fn_err_age');
   if(!v.dod||v.dod>isoDay(new Date()))e.dod=t('fn_err_dod');if(!v.nok)e.nok=t('fn_err_name');if(digits(v.phone)<10)e.phone=t('fn_err_phone');
   if(Object.keys(e).length)return newDlg(e,v);
   const died=v.dod===isoDay(new Date())?new Date():new Date(v.dod+'T12:00');
   const r=await mut('FnCreateCase',{name:v.name,gender:st.ng,age:v.age===''?null:+v.age,diedAt:died.toISOString(),placeType:v.pt,placeName:v.place||null,releaseStatus:v.rel,coordinator:null,nokName:v.nok,nokRelation:v.nokRel||null,nokPhone:v.phone},{btn:el,close:true,success:t('fn_opened',{t:teamName(st.ng)}),icon:'volunteer_activism'});
   if(r&&r.fnCase_insert){st.caseId=r.fnCase_insert.id;st.ctab='over';go('funeral')}},
  fn_gift:()=>giftDlg(),
  fn_giftSave:async(d,el)=>{const v={amt:val('fn_gAmt'),from:val('fn_gFrom')};const a=Number(v.amt);if(!(a>0))return giftDlg({amt:t('fn_err_amt')},v);
   const r=await mut('FnRecordGift',{amountCents:cents(a),source:v.from||null,receivedAt:new Date().toISOString()},{btn:el,close:true,success:t('fn_giftSaved',{a:money(a)}),icon:'savings'});
   if(r&&MH.view==='funeral'){st.tab='fund';st.caseId=null;render()}},
  fn_mem:()=>memDlg(),
  fn_mG:d=>memDlg({},memVals(d.v)),
  fn_memSave:async(d,el)=>{const v=memVals(d.g),e={};if(!v.name)e.name=t('fn_err_name');if(digits(v.phone)<10)e.phone=t('fn_err_phone');if(e.name||e.phone)return memDlg(e,v);
   const r=await mut('FnAddTeamMember',{name:v.name,gender:v.g,phone:v.phone},{btn:el,close:true,success:t('fn_memSaved',{n:v.name,t:teamName(v.g)}),icon:'person_add'});
   if(r){st.tab='teams';st.caseId=null;go('funeral')}}
 },A2),
 onInput(e){const id=e.target.id||'';
  if(id==='fn_aNote'){st.note=e.target.value.trim();const p=$('#fn_prev');if(p)p.innerHTML=preview();return true}
  if(id.startsWith('fn_c_')||id==='fn_cFund'){const s=$('#fn_cSum');if(s)s.innerHTML=costSum(costVals());return true}
  return id.startsWith('fn_')},
 onChange(e){const id=e.target.id||'';
  if(id==='fn_rel'){const c=cur();if(c)mut('FnSetRelease',{caseId:c.id,releaseStatus:e.target.value},{success:t('fn_relSaved')});return true}
  if(id==='fn_dState'||id==='fn_dType'){st.dir[id==='fn_dState'?'state':'type']=e.target.value;st.dir.q=val('fn_dq');render();return true}
  if(id==='fn_tKind'){const v=tripVals(),c=cOf(v.caseId);if(c){if(v.kind==='first'){v.from=L(c.place)==='—'?'':L(c.place);v.to=PLACES.masjid()}else if(v.kind==='masjid'){v.from=PLACES.masjid();v.to=PLACES.hall()}else{v.from=PLACES.hall();v.to=c.cem?burialName(c):''}}tripDlg('',v);return true}
  return id.startsWith('fn_')}
});
MH.onOrgChange(()=>{Object.assign(st,{tab:'cases',caseId:null,ctab:'over',pickCem:null,_src:null,sec:null,cases:[],members:[],plots:[],sections:[],fund:{entries:[]},vehicles:[],staff:[],trips:[]})});
})();
