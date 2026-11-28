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
 dir:{q:'',state:'',type:'all',res:null,err:''},pickCem:null,_src:null,cases:[],members:[],plots:[],sections:[],fund:{entries:[]},vehicles:[],staff:[],trips:[],prices:[],gpl:null,deeds:[],vlogs:[]};
const canE=()=>MH.can('funeral','edit'),canM=()=>MH.can('funeral','manage');
const wsLoad=()=>MH.loader('funeral.ws',()=>MH.db.q('FnWorkspace',{}));
const annLoad=()=>MH.loader('funeral.ann',()=>MH.db.q('FnAnnouncements',{}));
const TP=x=>P(x||'',x||'');
const tsd=x=>x?new Date(x):null;
function hydrate(d){if(!d||st._src===d)return;st._src=d;
 const by=(rows,f)=>{const o={};for(const r of rows||[]){const k=f(r);(o[k]=o[k]||[]).push(r)}return o};
 const steps=by(d.fnCaseSteps,r=>r.funeralCase.id),team=by(d.fnCaseTeams,r=>r.funeralCase.id),con=by(d.fnContacts,r=>r.funeralCase.id),docs=by(d.fnDocuments,r=>r.funeralCase.id),cus=by(d.fnCustodies,r=>r.funeralCase.id),fcs=by(d.fnFirstCalls,r=>r.funeralCase.id),arrs=by(d.fnArrangements,r=>r.funeralCase.id),chks=by(d.fnChecklistItems,r=>r.funeralCase.id);
 const prow={};for(const r of d.fnPlots||[])prow[r.section.id+':'+r.number]=r;
 st.sections=d.fnSections||[];st.plots=[];const plotOfCase={};
 for(const sc of st.sections)for(let n=1;n<=sc.plotCount;n++){const r=prow[sc.id+':'+n];const p={id:sc.id+':'+n,secId:sc.id,sec:sc.code,n,st:r?r.status:'avail',caseId:r&&r.funeralCase?r.funeralCase.id:null,holder:r&&r.holderName?TP(r.holderName):null,phone:r&&r.holderPhone||'',since:r?tsd(r.reservedAt):null};
  st.plots.push(p);if(p.caseId)plotOfCase[p.caseId]=p.id}
 if(!st.sections.find(x=>x.id===st.sec))st.sec=st.sections[0]?st.sections[0].id:null;
 st.members=(d.fnTeamMembers||[]).map(m=>({id:m.id,n:TP(m.name),g:m.gender,on:m.onCall,lead:m.isLead,phone:m.phone}));
 const more={};for(const r of d.fnCaseMore||[])more[r.id]=r;
 st.cases=(d.fnCases||[]).map(x0=>{const x={...x0,...(more[x0.id]||{})};const S=S0();for(const r of steps[x.id]||[])S[r.step]={by:r.responsible||'',at:tsd(r.doneAt)};
  const dc={vs11:'ns',vs9:'ns',rtc:'ns',sgs:'ns',auth:'ns'},v={};let lines=null;for(const r of docs[x.id]||[]){dc[r.doc]=r.status;if(r.doc==='sgs'){if(r.values&&Array.isArray(r.values.lines))lines=r.values.lines}else if(r.values&&typeof r.values==='object')Object.assign(v,r.values)}
  const fc=(fcs[x.id]||[])[0],ar=(arrs[x.id]||[])[0],chk={};for(const r of chks[x.id]||[])if(r.doneAt)chk[r.list+':'+r.item]={at:new Date(r.doneAt),by:r.doneByEmail||'',note:r.note||''};
  return {id:x.id,name:TP(x.name),g:x.gender,age:x.age,dod:new Date(x.diedAt),pt:x.placeType,place:TP(x.placeName||'—'),rel:x.releaseStatus,coord:x.coordinator||'',
   nok:{name:TP(x.nokName),rel:TP(x.nokRelation||'—'),phone:x.nokPhone},contacts:(con[x.id]||[]).map(k=>({name:TP(k.name),rel:TP(k.relation||'—'),phone:k.phone})),
   steps:S,team:(team[x.id]||[]).map(r=>r.member.id),jan:x.janazahAt?{at:new Date(x.janazahAt),pr:x.janazahPrayer,place:x.janazahPlace||'hall'}:null,announced:!!x.announcedAt,
   plot:plotOfCase[x.id]||null,cost:{kafan:x.costKafan/100,transport:x.costTransport/100,plot:x.costPlot/100,open:x.costOpen/100,permit:x.costPermit/100,other:(x.costOther||0)/100},lines,chk,retAt:tsd(x.permitReturnedAt),
   dest:{kind:x.destKind||'local',place:x.destPlace||'',cons:x.repConsulate||'',air:x.repAirline||'',flt:x.repFlight||'',recv:x.repReceiver||''},
   fc:fc?{at:new Date(fc.receivedAt),by:fc.takenBy,name:fc.callerName,phone:fc.callerPhone,rel:fc.callerRelation||'',pron:fc.pronouncedBy||'',hospice:fc.hospice,fcon:fc.facilityContact||'',fph:fc.facilityPhone||'',addr:fc.pickupAddress||'',ready:tsd(fc.readyAt),lbs:fc.weightLbs,stairs:fc.stairs,price:fc.priceAsked,notes:fc.notes||''}:null,
   arr:ar?{at:new Date(ar.heldAt),who:ar.attendees||'',gplAt:tsd(ar.gplGivenAt),guideAt:tsd(ar.guideGivenAt),emb:ar.embalming,view:ar.viewing,box:ar.container,pay:ar.payment||'',ann:ar.announceOk,notes:ar.notes||''}:null,fund:x.fundCents/100,paid:x.familyPaid,
   taz:x.tazWhere?{where:TP(x.tazWhere),days:TP(x.tazDays),times:TP(x.tazTimes)}:null,dob:x.birthDate?new Date(x.birthDate+'T12:00'):null,cor:x.coronerStatus,medAt:tsd(x.medicalCertifiedAt),
   refrig:x.refrigerated,gpl:x.gplGiven,box:x.containerRule,fe:{name:x.feName||'',lic:x.feLicense||'',addr:x.feAddress||''},fd:{name:x.fdName||'',lic:x.fdLicense||''},rtc:{name:x.rtcName||'',rel:x.rtcRelation||'',cat:x.rtcCategory||0},
   docs:dc,v,cem:x.cemKind==='own'?{kind:'own'}:x.cemKind==='dir'?{kind:'dir',id:x.cemDirId,name:x.cemName,city:x.cemCity,state:x.cemState}:null,
   custody:(cus[x.id]||[]).map(h=>({at:new Date(h.at),from:TP(h.fromParty),to:TP(h.toParty),by:h.staffName,note:h.note||''}))}});
 st.fund={entries:(d.fnFundEntries||[]).map(e=>({id:e.id,kind:e.kind,amt:e.amountCents/100,src:e.source?TP(e.source):null,d:new Date(e.receivedAt)}))};
 st.vehicles=(d.fnVehicles||[]).map(v=>({id:v.id,kind:v.kind,name:TP(v.name),plate:v.plate,cap:v.capacity,maint:v.inMaintenance,miles:v.miles,svc:v.serviceDue?new Date(v.serviceDue+'T12:00'):null}));
 st.staff=(d.fnStaffs||[]).map(x=>({id:x.id,n:TP(x.name),role:x.role,lic:x.license||'',est:x.isEstablishment}));
 st.prices=(d.fnPriceItems||[]).map(x=>({id:x.id,code:x.code,name:x.name,cents:x.priceCents,unit:x.unit,descr:x.descr||'',active:x.active}));const gi=(d.fnGplInfos||[])[0];st.gpl=gi?{name:gi.providerName,addr:gi.address,phone:gi.phone,eff:new Date(gi.effectiveDate+'T12:00')}:null;
 st.deeds=(d.fnPlotDeeds||[]).map(x=>({id:x.id,secId:x.section.id,n:x.number,no:x.deedNo,owner:x.ownerName,phone:x.ownerPhone||'',at:new Date(x.issuedAt+'T12:00'),status:x.status,prev:x.prevDeedNo||'',spouse:x.spouseConsent,note:x.note||''}));
 st.vlogs=(d.fnVehicleLogs||[]).map(x=>({id:x.id,veh:x.vehicle.id,kind:x.kind,at:new Date(x.at),miles:x.miles,passed:x.passed,failed:x.failed?x.failed.split(','):[],cost:x.costCents/100,by:x.staffName,note:x.note||''}));
 st.trips=(d.fnTrips||[]).map(x=>({id:x.id,caseId:x.funeralCase.id,kind:x.kind,veh:x.vehicle.id,drv:x.driver.id,from:TP(x.fromPlace),to:TP(x.toPlace),at:new Date(x.startsAt),dur:x.durationMin,status:x.status,permit:x.permitOnBoard}));
 if(st.caseId&&!st.cases.find(c=>c.id===st.caseId))st.caseId=null}
const ready=()=>{if(!canE())return false;const l=wsLoad();if(l.data)hydrate(l.data);hydrate5();return !!l.data};
const mut=(name,vars,opt={})=>MH.mutate(name,vars,{refresh:['funeral.'],...opt});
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
const total=c=>CK.reduce((a,k)=>a+(+c.cost[k]||0),0)+(+c.cost.other||0);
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
 const od=overdue(c);const tag=od?`<span class="tag bad">${ms('schedule','sm')}${t('fn_odTag')}</span>`:isDone(c)?`<span class="tag neutral">${ms('check')}${t('fn_fDone')}</span>`:c.rel!=='released'?relTag(c.rel):c.announced?`<span class="tag info">${t('fn_announced')}</span>`:`<span class="tag warn">${t('fn_notAnn')}</span>`;
 const sub=isDone(c)?t('fn_buried',{d:fDay(c.steps.burial.at)}):t('fn_next',{s:t('fn_s_'+k)})+' · '+t('fn_stepOf',{a:n,b:7});
 return `<button class="li st" data-act="fn_open" data-id="${c.id}"><span class="avatar">${esc(initials(L(c.name)))}</span><span class="grow"><div class="t-body-l">${esc(L(c.name))}</div><div class="t-body-m muted">${esc(sub)}</div><div class="bar" style="margin-top:6px;max-width:240px"><i style="width:${n/7*100}%"></i></div></span>${tag}</button>`}
function casesTab(){if(!st.cases.length)return MH.emptyView('mosque',t('fn_emptyCases'),t('fn_emptyCasesSub'),`<div class="btn-row" style="justify-content:center"><button class="btn filled has-icon st" data-act="fn_fc">${ms('phone_in_talk')}${t('fn_fcBtn')}</button><button class="btn tonal has-icon st" data-act="fn_new">${ms('add')}${t('fn_newCase')}</button></div>`)+MH.onboardingCard('funeral')+`<div class="btn-row" style="justify-content:center"><button class="btn text has-icon st" data-act="fn_fetalNew">${ms('child_care')}${t('fn_fetalNew')}</button></div>`+fetalSection();const f=st.filter;const list=st.cases.filter(c=>f==='all'||(f==='done')===isDone(c)).sort((a,b)=>isDone(a)-isDone(b)||b.dod-a.dod);
 return `<div class="section-h" style="margin:0 0 8px"><span></span><button class="btn text has-icon st" data-act="fn_fetalNew">${ms('child_care')}${t('fn_fetalNew')}</button></div><div class="chips" role="group">${['active','done','all'].map(k=>`<button class="chip st ${f===k?'on':''}" data-act="fn_filter" data-v="${k}" aria-pressed="${f===k}">${f===k?ms('check'):''}${t('fn_f'+k[0].toUpperCase()+k.slice(1))}</button>`).join('')}</div>
 <div class="list" style="margin-top:12px">${list.map(caseRow).join('')||`<div class="empty">${t('fn_noCases')}</div>`}</div>${fetalSection()}`}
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
 <div class="list">${pre.map(p=>listItem({icon:'bookmark',tone:'md',sq:true,title:L(p.holder),sub:plotLbl(p.id)+(p.since?' · '+t('fn_since',{d:fDay(p.since)}):''),act:'fn_plot',data:{id:p.id}})).join('')||`<div class="empty">${t('fn_noPre')}</div>`}</div></section>${deedsSection()}`}
function fundTab(){const raised=st.fund.entries.filter(g=>g.kind==='gift').reduce((a,g)=>a+g.amt,0),out=st.cases.reduce((a,c)=>a+c.fund,0);
 const led=[...st.fund.entries.map(g=>({d:g.d,ic:g.kind==='opening'?'account_balance':'add_circle',tone:g.kind==='opening'?'ter':'pri',ti:g.src?L(g.src):t(g.kind==='opening'?'fn_opening':'fn_anon'),amt:'+'+money(g.amt)})),...st.cases.filter(c=>c.fund>0).map(c=>({d:c.steps.burial.at||c.dod,ic:'remove_circle',tone:'lo',ti:t('fn_payout',{n:L(c.name)}),amt:'−'+money(c.fund),id:c.id}))].sort((a,b)=>b.d-a.d);
 return `<div class="feature"><div class="section-h"><div><div class="t-label-l muted">${t('fn_balance')}</div><div class="t-display num">${money(bal())}</div></div><button class="btn tonal has-icon st desk-only" data-act="fn_gift">${ms('add')}${t('fn_gift')}</button></div>
 <div class="mini-stats" style="margin:0"><div><b class="num">${money(raised)}</b><span>${t('fn_raised')}</span></div><div><b class="num">${money(out)}</b><span>${t('fn_paidOut')}</span></div><div><b class="num">${st.cases.filter(c=>c.fund>0).length}</b><span>${t('fn_helped')}</span></div></div></div>
 <section class="section"><div class="section-h"><div class="t-title-m">${t('fn_caseCosts')}</div></div><div class="list">${st.cases.map(c=>`<button class="li st" data-act="fn_cost" data-id="${c.id}"><span class="lead sq lo">${ms('receipt_long')}</span><span class="grow"><div class="t-body-l">${esc(L(c.name))}</div><div class="t-body-m muted num">${t('fn_total')} ${money(total(c))} · ${t('fn_fundCovers')} ${money(c.fund)}</div></span>${c.paid||!famPays(c)?`<span class="tag ok">${t('fn_paid')}</span>`:`<span class="tag warn num">${esc(t('fn_due',{a:money(famPays(c))}))}</span>`}</button>`).join('')||`<div class="empty">${t('fn_noCases')}</div>`}</div></section>
 <section class="section"><div class="section-h"><div class="t-title-m">${t('fn_activity')}</div></div><div class="list">${led.map(x=>`<div class="li"><span class="lead ${x.tone}">${ms(x.ic)}</span><span class="grow"><div class="t-body-l">${esc(x.ti)}</div><div class="t-body-m muted">${esc(fDay(x.d))}</div></span><span class="t-label-l num">${x.amt}</span></div>`).join('')||MH.emptyView('savings',t('fn_emptyFund'),t('fn_emptyFundSub'),`<button class="btn tonal has-icon st" data-act="fn_gift">${ms('add')}${t('fn_gift')}</button>`)}</div></section>`}
function listView(){const tabs=[['cases',active().length],['teams',st.members.filter(m=>m.on).length],['dispatch',st.trips.filter(x=>!['deliv','cancel'].includes(x.status)).length],['plots',avail().length],['dir',null],['fund',null],['prices',null],['fac',null],['rules',null]];
 const body=st.tab==='teams'?teamsTab():st.tab==='plots'?plotsTab():st.tab==='fund'?fundTab():st.tab==='dispatch'?dispatchTab():st.tab==='dir'?dirTab():st.tab==='rules'?rulesTab():st.tab==='prices'?pricesTab():st.tab==='fac'?facTab():casesTab();
 return deptHead(t('mod_funeral'),'go','departments',`<button class="btn tonal has-icon st desk-only" data-act="fn_fc">${ms('phone_in_talk')}${t('fn_fcBtn')}</button><button class="btn filled has-icon st desk-only" data-act="fn_new">${ms('add')}${t('fn_newCase')}</button>`)+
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
function caseView(){const c=cur();if(!c){if(wsLoad().refreshing)return MH.loadingView();st.caseId=null;return listView()}
 const n=doneN(c),k=nextK(c),done=isDone(c);
 const next=done?`<div class="fn-next">${ms('check_circle','fill')}<div class="grow t-body-l">${t('fn_allDone')}</div></div>`:
  `<div class="fn-next"><span class="lead pri">${ms(SICON[k])}</span><div class="grow"><div class="t-label-m muted">${t('fn_nextStep')}</div><div class="t-title-m">${t('fn_s_'+k)}</div><div class="t-body-m muted">${esc(c.steps[k].by?t('fn_respBy',{n:who(c.steps[k].by)}):t('fn_unassigned'))}</div></div><button class="btn filled has-icon st" data-act="fn_stepDone" data-k="${k}">${ms('check')}${t('fn_markDone')}</button></div>`;

 return deptHead(t('fn_caseFile'),'fn_back','')+`
 <div class="card outlined fn-card fn-hero"><div class="t-body-m muted">${t('fn_inna')}</div><div class="t-headline">${esc(L(c.name))}</div>
  <div class="t-body-m muted">${[c.age!=null?t('fn_ageN',{n:c.age}):'',t(c.g==='m'?'fn_male':'fn_female'),t('fn_died',{d:fDay(c.dod)})].filter(Boolean).join(' · ')}</div>
  ${holdBanner(c)}<div class="fn-tags">${relTag(c.rel)}${exTags(c)}<span class="tag neutral">${ms('group','sm')}${teamName(c.g)}</span>${c.jan?`<span class="tag ${c.announced?'info':'warn'}">${t(c.announced?'fn_announced':'fn_notAnn')}</span>`:''}</div>
  <div><div class="bar thick"><i style="width:${n/7*100}%"></i></div><div class="t-body-s muted num" style="margin-top:4px">${t('fn_stepOf',{a:n,b:7})}</div></div>
  ${guideBanner(c)}${next}
  <div class="btn-row"><button class="btn tonal has-icon st" data-act="fn_jan">${ms('event')}${t('fn_schedule')}</button><button class="btn tonal has-icon st" data-act="fn_ann">${ms('campaign')}${t('fn_announce')}</button><button class="btn outlined has-icon st" data-act="fn_sheet">${ms('article')}${t('fn_sheet')}</button><button class="btn outlined has-icon st" data-act="fn_exc">${ms('report')}${t('fn_excBtn')}</button></div></div>
 <div class="tabs section" role="tablist">${[['over',null],['comp',compBad(c)],['docs',FORMS.filter(f=>!['cp','fd'].includes(c.docs[f.id])).length],...(c.dest.kind!=='local'?[['rep',repOpen(c)]]:[]),['cust',c.custody.length]].map(([k,n])=>`<button class="tab st ${st.ctab===k?'on':''}" role="tab" aria-selected="${st.ctab===k}" data-act="fn_ctab" data-v="${k}">${t('fn_ct_'+k)}${n?`<span class="count num">${n}</span>`:''}</button>`).join('')}</div>
 ${st.ctab==='comp'?compTab(c):st.ctab==='docs'?edrsCard(c)+deliveryCard(c)+docsTab(c)+caseFiles(c):st.ctab==='cust'?custodyTab(c):st.ctab==='rep'&&c.dest.kind!=='local'?repTab(c):overview(c)}`}
function overview(c){const done=isDone(c),tm=c.team.map(mOf).filter(Boolean);
 const plot=c.cem?`<div class="t-body-l">${esc(c.cem.kind==='own'?((c.plot?secOf(pOf(c.plot).secId):st.sections[0])||{cemetery:''}).cemetery:c.cem.name)}</div><div class="t-body-m muted">${esc(c.cem.kind==='own'?(c.plot?plotLbl(c.plot):t('fn_noPlot')):[c.cem.city,c.cem.state].filter(Boolean).join(', '))}</div>`:`<div class="t-body-m muted">${t('fn_noCemYet')}</div>`;
 const contacts=[{...c.nok,nok:true},...c.contacts].map(x=>`<div class="fn-mem"><span class="avatar">${esc(initials(L(x.name)))}</span><div class="grow"><div class="t-body-l">${esc(L(x.name))}</div><div class="t-body-s muted">${esc(L(x.rel))} · <span dir="ltr">${esc(x.phone)}</span></div></div>${x.nok?`<span class="tag info">${t('fn_nok')}</span>`:''}</div>`).join('');
 return `<div class="cols" style="margin-top:-12px">
  <section class="section"><div class="section-h"><div class="t-title-m">${t('fn_workflow')}</div></div><div class="list">${STEPS.map(s=>stepRow(c,s)).join('')}</div></section>
  <section class="section fn-side">
   ${MH.workflowCard({module:'funeral',entity:'case',entityId:c.id,entityLabel:L(c.name)})}
   ${sideCard('mosque',t('fn_janazah'),c.jan?`<div class="t-body-l">${esc(janLine(c))}</div><div class="t-body-m muted">${t(c.jan.place==='yard'?'fn_yard':'fn_hall')}</div>`:`<div class="t-body-m muted">${t('fn_notSched')}</div>`,tbtn('fn_jan',t(c.jan?'fn_change':'fn_schedShort')))}
   ${sideCard('group',t('fn_team')+' · '+teamName(c.g),tm.length?tm.map(m=>`<div class="t-body-l">${esc(L(m.n))}${m.id===X(c).ghuslLead?` <span class="tag info">${t('fn_lead')}</span>`:''}</div>`).join(''):`<div class="t-body-m muted">${t('fn_noTeam')}</div>`,done?'':tbtn('fn_team',t('fn_assign'),'person_add'))}
   ${sideCard('landscape',t('fn_cemT'),plot+(done?'':`<div class="btn-row"><button class="btn text has-icon st" data-act="fn_pickDir">${ms('travel_explore')}${t('fn_dirBtn')}</button><button class="btn text has-icon st" data-act="fn_useOwn">${ms('grid_view')}${t('fn_ownBtn')}</button></div>`))}
   ${arrCard(c)}
   ${sideCard('payments',t('fn_costs'),`<div class="fn-amt"><span>${t('fn_total')}</span><b class="num">${money(total(c))}</b></div><div class="fn-amt"><span>${t('fn_fundCovers')}</span><b class="num">${money(c.fund)}</b></div><div class="fn-amt"><span>${t('fn_famPays')}</span><span>${c.paid||!famPays(c)?`<span class="tag ok">${t('fn_paid')}</span>`:`<b class="num">${money(famPays(c))}</b>`}</span></div><div class="btn-row">${tbtn('fn_stmt',t('fn_stmtBtn'),'receipt_long')}${tbtn('fn_cost',t('fn_fundBtn'),'savings')}</div>`)}
   ${fcCard(c)}
   ${famCard(c)}
   ${sideCard('family_restroom',t('fn_family'),contacts,tbtn('fn_contact',t('fn_addContact'),'person_add'))}
   ${destCard(c)}
   ${sideCard('info',t('fn_details'),`${kv('location_on',t('fn_place'),esc(t('fn_pt_'+c.pt)+' · '+L(c.place)))}${kv('badge',t('fn_coord'),esc(who(c.coord)))}<div style="margin-top:8px">${sel('fn_rel',t('fn_relLbl'),['released','pending','coroner'].map(r=>[r,t('fn_rel_'+r)]),c.rel)}</div>`)}
  </section></div>`}

/* ---------- dialogs ---------- */
function gate(c,k){const s=c.steps;
 if(['transport','ghusl','kafan'].includes(k)&&X(c).holdCoroner)return t('fn_err_hold');
 if(['transport','ghusl','kafan'].includes(k)&&c.rel!=='released')return t('fn_err_rel');
 if(k==='ghusl'&&!X(c).ghuslLead)return t('fn_err_lead');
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
function teamDlg(err=''){const c=cur(),g=st.gh;const ms_=st.members.filter(m=>m.g===c.g).sort((a,b)=>b.on-a.on);const pol=W5.pol;
 openDlg(head(t('fn_ghT'))+`<div class="dlg-body">${errBox(err)}${pol?`<div class="phone-note">${ms('policy')}<div class="t-body-m"><b>${t('fn_polT')}</b> ${esc(pol)}</div></div>`:''}<div class="form">
 <div class="t-title-s">${t('fn_wishT')}</div>${['zamzam','kafur','perfume','other'].map(k=>`<button type="button" class="check-row st" role="checkbox" aria-checked="${!!g.w[k]}" data-act="fn_ghW" data-k="${k}"><span class="cb ${g.w[k]?'on':''}">${g.w[k]?ms('check'):''}</span><span class="t-body-l" style="flex:1">${t('fn_wish_'+k)}</span></button>`).join('')}
 ${F({id:'fn_ghNotes',label:t('fn_wishNotes'),value:g.notes,optional:true})}
 <div class="switch-row"><div><div class="t-body-l">${t('fn_ownW')}</div><div class="t-body-s muted">${t('fn_ownWHelp')}</div></div><button type="button" class="switch ${g.own?'on':''}" role="switch" aria-checked="${g.own}" aria-label="${esc(t('fn_ownW'))}" data-act="fn_ghOwn"></button></div>
 ${F({id:'fn_ghLead',label:t('fn_ghLead'),kind:'select',options:[['',t('fn_choose')],...ms_.map(m=>[m.id,L(m.n)+(m.on?' · '+t('fn_onCall'):'')])],value:g.lead,help:t('fn_ghLeadHelp')})}
 ${g.own?'':`<div class="t-title-s">${t('fn_ghHelpers')}</div><p class="t-body-s muted" style="margin:0">${t('fn_ghHelpersHelp')}</p>${ms_.filter(m=>m.id!==g.lead).map(m=>{const on=g.help.includes(m.id);return `<button class="check-row st" role="checkbox" aria-checked="${on}" data-act="fn_tsel" data-id="${m.id}"><span class="cb ${on?'on':''}">${on?ms('check'):''}</span><span class="grow" style="flex:1">${esc(L(m.n))}</span></button>`}).join('')}`}</div></div>
 ${foot(`<button class="btn filled st" data-act="fn_teamSave">${t('fn_ghSave')}</button>`)}`)}
const ghKeep=()=>{const g=st.gh;g.notes=V('fn_ghNotes')||'';g.lead=V('fn_ghLead')||''};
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
 <div class="form" style="margin-top:20px"><label class="tf ${err===t('fn_err_note')?'err':''}"><textarea id="fn_aNote" maxlength="120" style="height:72px">${esc(st.note)}</textarea><span class="lbl">${t('fn_note')}</span><span class="help">${t(err===t('fn_err_note')?'fn_err_note':'fn_noteHelp')}</span></label></div>
 <div class="t-title-s" style="margin:16px 0 4px">${t('fn_sendTo')}</div>
 <div class="fn-warn" role="note">${ms('info')}<span>${t('fn_msgNotConnected')}</span></div>
 ${['display','sms','email'].map(k=>{const on=st.ch[k];return `<button class="check-row st" role="checkbox" aria-checked="${on}" data-act="fn_ch" data-v="${k}"><span class="cb ${on?'on':''}">${on?ms('check'):''}</span><span style="flex:1"><span class="t-body-l">${t('fn_'+k)}</span><br><span class="t-body-s muted">${t('fn_notConnected')}</span></span></button>`}).join('')}</div>
 ${foot(`<button class="btn filled has-icon st" data-act="fn_send">${ms('save')}${t('fn_recordAnn')}</button>`)}`)}
function pickDlg(){const c=cur();
 openDlg(head(t('fn_choosePlot'))+`<div class="dlg-body"><p class="t-body-m muted" style="margin:0 0 12px">${esc(t('fn_pickHelp',{n:L(c.name)}))}</p>${secChips('fn_pickSec')}<div style="margin:12px 0 8px">${legend()}</div>${grid(st.sec,'fn_pickPlot')}</div>`)}
function assignPlot(c,id,el){const p=pOf(id);return mut('FnAssignPlot',{caseId:c.id,sectionId:p.secId,number:p.n},{btn:el,close:'own',success:t('fn_plotAssigned',{p:plotLbl(id),n:L(c.name)}),icon:'landscape'})}
function plotDlg(id,err={},v={}){const p=pOf(id);const c=p.caseId?cOf(p.caseId):null;
 const opts=[['',t('fn_choose')],...active().filter(x=>!x.plot||x.plot===id).map(x=>[x.id,L(x.name)])];
 const assignForm=`<div class="t-title-s" style="margin:8px 0 12px">${t('fn_assignCase')}</div><div class="form">${sel('fn_pCase',t('fn_case'),opts,v.cid,err.cid)}<div><button class="btn tonal st" data-act="fn_plotAssign" data-id="${id}">${t('fn_assign')}</button></div></div>`;
 let body='';
 if(p.st==='avail')body=`<div class="fn-tags" style="margin-bottom:8px"><span class="tag ok">${t('fn_avail')}</span></div>${assignForm}<div class="divider" style="margin:20px 0"></div>
  <div class="t-title-s" style="margin-bottom:12px">${t('fn_reserveMem')}</div><div class="form">${inp('fn_pName',t('fn_memName'),v.name,err.name)}${inp('fn_pPhone',t('fn_phone'),v.phone,err.phone,'type="tel" dir="ltr"')}<div><button class="btn tonal st" data-act="fn_plotRes" data-id="${id}">${t('fn_reserve')}</button></div></div>`;
 else if(p.st==='occ')body=`<span class="tag neutral">${t('fn_occupied')}</span><p class="t-body-l">${c?esc(L(c.name)):t('fn_occTxt')}</p>${c&&c.steps.burial.at?`<p class="t-body-m muted">${esc(t('fn_buried',{d:fDay(c.steps.burial.at)}))}</p>`:''}`;
 else if(c)body=`<span class="tag ok">${t('fn_forCase')}</span><p class="t-body-l">${esc(t('fn_resFor',{n:L(c.name)}))}</p><div class="btn-row"><button class="btn tonal st" data-act="fn_open" data-id="${c.id}">${t('fn_openCase')}</button><button class="btn outlined st" data-act="fn_plotRel" data-id="${id}">${t('fn_release')}</button></div>`;
 else body=`<span class="tag warn">${t('fn_reserved')}</span><p class="t-body-l">${esc(t('fn_preFor',{n:L(p.holder)}))}</p>${p.since?`<p class="t-body-m muted">${esc(t('fn_since',{d:fDay(p.since)}))}</p>`:''}${p.phone?`<p class="t-body-m muted" dir="ltr" style="text-align:start">${esc(p.phone)}</p>`:''}<div class="divider"></div>${assignForm}<div class="divider" style="margin:20px 0"></div><button class="btn outlined st" data-act="fn_plotRel" data-id="${id}">${t('fn_release')}</button>`;
 openDlg(head(t('fn_plotT',{id:plotLbl(id)}))+`<div class="dlg-body">${body}${deedBlock(p)}</div>`)}
function reserveDlg(err={},v={}){
 openDlg(head(t('fn_reservePlot'))+`<div class="dlg-body"><p class="t-body-m muted" style="margin:0 0 16px">${t('fn_resHelp')}</p><div class="form">
 ${sel('fn_rPlot',t('fn_plot'),[['',t('fn_choose')],...avail().map(p=>[p.id,plotLbl(p.id)])],v.pid,err.pid)}${inp('fn_pName',t('fn_memName'),v.name,err.name,'data-autofocus')}${inp('fn_pPhone',t('fn_phone'),v.phone,err.phone,'type="tel" dir="ltr"')}</div></div>
 ${foot(`<button class="btn filled st" data-act="fn_resSave">${t('fn_reserve')}</button>`)}`)}
function costDlg(id,err='',v){const c=cOf(id);v=v||{...c.cost,fund:c.fund};st.costId=id;const itemized=!!(c.lines&&c.lines.length);
 openDlg(head(t('fn_costs')+' · '+esc(L(c.name)))+`<div class="dlg-body">${errBox(err)}<div class="form">${itemized?`<div class="phone-note">${ms('receipt_long')}<div class="t-body-m">${t('fn_costItemized')}</div></div><div>${tbtn('fn_stmt',t('fn_stmtBtn'),'receipt_long')}</div>`:''}<div class="row2">
 ${itemized?'':CK.map(k=>inp('fn_c_'+k,t('fn_c_'+k),v[k],'','type="number" min="0" step="0.01" inputmode="decimal"')).join('')}
 ${inp('fn_cFund',t('fn_fundAmt'),v.fund,'','type="number" min="0" step="0.01" inputmode="decimal"',t('fn_fundAvail',{a:money(bal()+c.fund)}))}</div>
 <div id="fn_cSum">${costSum(v)}</div>
 <div class="switch-row"><span class="t-body-l">${t('fn_famPaid')}</span><button type="button" class="switch ${st.paidTmp?'on':''}" role="switch" aria-checked="${st.paidTmp}" aria-label="${t('fn_famPaid')}" data-act="fn_paidT"></button></div></div></div>
 ${foot(`<button class="btn filled st" data-act="fn_costSave" data-id="${id}">${t('fn_save')}</button>`)}`)}
const costVals=()=>{const v={},c=cOf(st.costId);CK.forEach(k=>v[k]=$('#fn_c_'+k)?val('fn_c_'+k):(c?c.cost[k]:0));v.other=c?c.cost.other:0;v.fund=val('fn_cFund');return v};
function costSum(v){const tot=CK.reduce((a,k)=>a+(+v[k]||0),0)+(+v.other||0),f=+v.fund||0;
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
 <div class="row2">${sel('fn_nNokRel',t('fn_relation'),kinOpts(v.nokRel),v.nokRel)}${inp('fn_nPhone',t('fn_phone'),v.phone,err.phone,'type="tel" dir="ltr"')}</div></div></div>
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
const FTC='https://www.ecfr.gov/current/title-16/chapter-I/subchapter-D/part-453/section-453.2',FAM='https://fam.state.gov/fam/07fam/07fam0250.html',CDC_HR='https://www.cdc.gov/importation/human-remains.html';
RULES.push(
 {id:'r_ret',cite:'Cal. Health & Safety Code §103080(a)',url:LEG(['HSC','103080']),chk:'https://california.public.law/codes/health_and_safety_code_section_103080',
  t:P('Return the endorsed permit within 10 days','إعادة التصريح المؤشَّر عليه خلال 10 أيام'),m:P('After interment, the person in charge of the place of interment (or, if no one is in charge, the funeral director or person acting as such) signs the permit, writes the date of interment on it, and within 10 days returns the first copy to the local registrar of the district where the interment took place.','بعد الدفن يوقّع المسؤول عن مكان الدفن (أو مدير الجنائز أو من يقوم مقامه إن لم يوجد مسؤول) على التصريح ويكتب عليه تاريخ الدفن، ويعيد النسخة الأولى خلال 10 أيام إلى المسجّل المحلي في المنطقة التي جرى فيها الدفن.')},
 {id:'r_guide',cite:'Cal. Bus. & Prof. Code §7685.5(c)',url:LEG(['BPC','7685.5']),chk:CFB_FD,
  t:P('Give the Bureau\'s Consumer Guide before the contract','تسليم دليل المستهلك الصادر عن المكتب قبل العقد'),m:P('Give the family a copy of the Cemetery and Funeral Bureau\'s Consumer Guide before drafting a contract.','يُسلَّم للعائلة نسخة من دليل المستهلك الصادر عن مكتب المقابر والجنائز قبل إعداد العقد.')},
 {id:'r_emb',cite:'16 Cal. Code Regs. §1214',url:CFB_FD,chk:CFB_FD,verify:true,
  t:P('Embalming authorization in every case','تفويض التحنيط في كل حالة'),m:P('The establishment must have a signed authorization accepting or declining embalming in every case, on the correct form. Embalming itself is not required by California law (Bureau Consumer Guide). Confirm the required form wording with the Bureau.','يجب أن يكون لدى الدار تفويض موقّع بقبول التحنيط أو رفضه في كل حالة، على النموذج الصحيح. والتحنيط نفسه غير مطلوب في قانون كاليفورنيا (دليل المستهلك). تحقّق من صيغة النموذج المطلوبة لدى المكتب.')},
 {id:'r_rep',cite:'U.S. Dept. of State, 7 FAM 259.4; CDC importation guidance',url:FAM,chk:CDC_HR,
  t:P('Shipping remains to another state or country','نقل الجثمان إلى ولاية أو بلد آخر'),m:P('Requirements are set by the destination and the carrier and vary by country. The State Department says outbound procedures are similar to inbound ones and refers families to the destination country\'s embassy or consulate. Typical documents: certified death certificate, disposition permit, funeral director\'s affidavit, a statement that death was not from a communicable disease, a transit permit, and a leakproof or sealed container. Within the US the disposition permit travels with the remains (HSC §103075).','تحدّد جهة الوصول وشركة النقل المتطلبات، وتختلف من بلد لآخر. وتقول وزارة الخارجية الأمريكية إن إجراءات الإخراج مشابهة لإجراءات الإدخال، وتحيل العائلات إلى سفارة بلد الوصول أو قنصليته. المستندات المعتادة: نسخة مصدّقة من شهادة الوفاة، وتصريح التصرّف، وإقرار مدير الجنائز، وإفادة بأن الوفاة ليست بسبب مرض معدٍ، وتصريح عبور، وحاوية مانعة للتسرب أو محكمة الإغلاق. وداخل الولايات المتحدة يرافق تصريحُ التصرّف الجثمانَ (المادة 103075).')},
 {id:'r_tel',cite:'16 C.F.R. §453.2(b)(1)',url:FTC,chk:'https://www.ftc.gov/business-guidance/resources/complying-funeral-rule',
  t:P('Give prices over the phone','إعطاء الأسعار عبر الهاتف'),m:P('Callers who ask about prices must get accurate information from the price lists. You may not require the caller\'s name, address or phone number first, and you may not require a visit to get prices.','من يسأل عن الأسعار هاتفيًا يجب أن يحصل على معلومات دقيقة من قوائم الأسعار. ولا يجوز اشتراط ذكر اسمه أو عنوانه أو رقم هاتفه أولًا، ولا اشتراط الحضور للحصول على الأسعار.')},
 {id:'r_web',cite:'Cal. Bus. & Prof. Code §7685(b)',url:LEG(['BPC','7685']),chk:'https://california.public.law/codes/business_and_professions_code_section_7685',
  t:P('Post prices on the website','نشر الأسعار على الموقع الإلكتروني'),m:P('A licensed funeral establishment with a website must post its list of goods and services (or say that the General Price List is available on request), linked from the homepage with words such as "goods", "services" or "price information".','على دار الجنائز المرخّصة التي لها موقع إلكتروني نشر قائمة سلعها وخدماتها (أو ذكر أن قائمة الأسعار العامة متاحة عند الطلب)، برابط من الصفحة الرئيسية بكلمات مثل «السلع» أو «الخدمات» أو «معلومات الأسعار».')},
 {id:'r_deed',cite:'Cal. Health & Safety Code §§8600–8605',url:LEG(['HSC','8602']),chk:'https://law.justia.com/codes/california/2009/hsc/8600-8605.html',verify:true,
  t:P('Plot ownership and transfers','ملكية القبور ونقلها'),m:P('A plot conveyed to one person is presumed to be that person\'s separate property (§8600). The spouse of the owner of a plot with more than one space has a vested right of interment (§8601), which the owner cannot take away without the spouse\'s written consent (§8602). An unused plot passes to the owner\'s heirs unless the owner left a will provision or a declaration recorded with the cemetery authority (§8603). Text was checked against the 2009 code only.','يُفترض أن القبر المنقول إلى شخص واحد ملكٌ خاص له (المادة 8600). ولزوج مالك قبر يتسع لأكثر من دفن حقٌّ ثابت في الدفن فيه (8601)، ولا يملك المالك إسقاطه دون موافقة الزوج المكتوبة (8602). وينتقل القبر غير المستخدم إلى ورثة المالك ما لم يترك نصًا في وصيته أو إقرارًا مسجّلًا لدى إدارة المقبرة (8603). رُوجع النص على نسخة 2009 فقط.')});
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
 case'f39':return c.steps.burial.at?ymd(c.steps.burial.at):'';case'f40':return burialName(c,'en');case'f41':return 'Burial';case'f44':return c.fe.name;case'f45':return c.fe.lic;case'f105':return c.place.en==='—'?'':c.place.en;case'f106':return cityFromAddr((W5.fac.find(f=>f.name===c.place.en)||{}).address||(c.fc&&c.fc.addr)||'');
 case'p1a':return v('f1');case'p1b':return v('f2');case'p1c':return v('f3');case'p2':return v('f6');case'p3':return v('f4');case'p4':return v('f7');case'p6a':return v('f106');case'p6b':return v('f104');
 case'p7a':return c.nok.name.en;case'p7b':return c.nok.rel.en==='—'?'':c.nok.rel.en;case'p7c':return v('f27');case'p8a':return c.fd.name&&c.fe.name?c.fd.name+', '+c.fe.name+(c.fe.addr?', '+c.fe.addr:''):'';case'p8b':return c.fd.lic;
 case'p11':return 'A. Burial or scattering in a cemetery (includes entombment)';case'p12a':return burialName(c,'en');}
 return ''}
const fval=(c,k)=>c.v[k]??prefill(c,k);
const missing=(c,list)=>list.filter(([,k])=>!NOSTORE.has(k)&&!String(fval(c,k)).trim()).length;

const PLACES={masjid:()=>t('fn_plGhusl'),hall:()=>t('fn_hall')};

/* ---------- data loading (fetch) ---------- */
const DATA={cem:{s:'idle'},zip:{s:'idle'},fac:{s:'idle'}};
const FILES={cem:'modules/funeral-data/cemeteries.json',zip:'modules/funeral-data/zip-centroids.json',fac:'modules/funeral-data/ca-facilities.json'};
function load(k){const d=DATA[k];if(d.s!=='idle')return;d.s='loading';
 fetch(FILES[k]).then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.json()}).then(j=>{d.j=j;if(k==='zip'){const z={},cs={};j.rows.split(';').forEach(r=>{const [a,b,c2,i]=r.split(',');const p=[+b/100,+c2/100];z[a]=p;(cs[j.cities[+i]]=cs[j.cities[+i]]||[]).push(p)});d.z=z;d.c=cs}if(k==='fac')d.rows=(j.rows||'').split(';').filter(Boolean).map(r=>{const [name,type,addr,city,zip,phone,lat,lng]=r.split('|');return {name,type,addr,city,zip,phone,lat,lng}});d.s='ok';if(MH.view==='funeral')render()})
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
 add('gpl',c.gpl,RULE('r_gpl'),c.arr&&c.arr.gplAt?t('fn_c_givenAt',{d:fDay(c.arr.gplAt)+' '+fTime(c.arr.gplAt)}):t(c.gpl?'fn_c_given':'fn_c_notGiven'),'fn_arr');
 add('guide',!!(c.arr&&c.arr.guideAt),RULE('r_guide'),c.arr&&c.arr.guideAt?t('fn_c_givenAt',{d:fDay(c.arr.guideAt)}):t('fn_c_guideNo'),'fn_arr');
 const emb=c.arr?c.arr.emb:'unknown';add('emb',emb!=='unknown'&&['cp','fd'].includes(c.docs.auth),RULE('r_emb'),emb==='unknown'?t('fn_c_embNo'):t('fn_emb_'+emb)+' · '+t('fn_ds_'+c.docs.auth),emb==='unknown'?'fn_arr':'fn_doc',{id:'auth'});
 add('sgs',['cp','fd'].includes(c.docs.sgs),RULE('r_sgs'),t('fn_ds_'+c.docs.sgs),'fn_doc',{id:'sgs'});
 add('box',c.box!=='unknown',RULE('r_box'),t('fn_box_'+c.box),'fn_comp');
 const bur=c.steps.burial.at;if(!bur)A.push({id:'ret',ok:false,na:true,rule:RULE('r_ret'),detail:t('fn_c_retAfter')});
 else{const due=new Date(+bur+10*DAY);add('ret',!!c.retAt,RULE('r_ret'),c.retAt?t('fn_c_doneOn',{d:fDay(c.retAt)}):t(now>due?'fn_c_overdue':'fn_c_due',{d:fDay(due)}),'fn_ret')}
 if(c.dest.kind!=='local'){const n=repOpen(c);add('rep',!n,RULE('r_rep'),n?t('fn_c_repOpen',{n}):t('fn_c_repDone'),'fn_ctab',{v:'rep'})}
 return A}
const DUE=c=>{const dod=+c.dod,bur=c.steps.burial.at,R_=[];R_.push({k:'med',due:new Date(dod+15*H),done:c.medAt,na:c.rel==='coroner'&&!c.medAt});R_.push({k:'reg',due:new Date(dod+8*DAY),done:c.steps.dc.at});R_.push({k:'perm',due:null,done:c.steps.permit.at});R_.push({k:'ret',due:bur?new Date(+bur+10*DAY):null,done:c.retAt,na:!bur});return R_};
const overdue=c=>{const now=nowD();return DUE(c).some(x=>!x.na&&!x.done&&x.due&&now>x.due)};
const compBad=c=>comp(c).filter(x=>!x.ok&&!x.na).length;
const citeLinks=r=>`<span class="fn-cite"><a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.cite)}</a>${r.verify?` <span class="tag warn">${t('fn_verifyReg')}</span>`:''}</span>`;
const disclaimer=()=>`<div class="fn-warn" role="note">${ms('gavel')}<span>${t('fn_disclaimer')}</span></div>`;
function datesCard(c){const now=nowD();
 return `<div class="card outlined fn-card"><div class="t-title-s">${t('fn_keyDates')}</div><div class="list">${DUE(c).map(x=>{const late=!x.na&&!x.done&&x.due&&now>x.due;
  return `<div class="li fn-due"><span class="lead ${x.done?'pri':late?'hi':'lo'}">${ms(x.done?'check':late?'alarm':'schedule')}</span><span class="grow"><div class="t-body-l">${t('fn_due_'+x.k)}</div>${tgLine(x.k)}<div class="t-body-m muted num">${esc(x.done?t('fn_c_doneOn',{d:fDay(x.done)}):x.na?t(x.k==='ret'?'fn_c_retAfter':'fn_c_medCor'):x.due?t(late?'fn_c_overdue':'fn_c_due',{d:fDay(x.due)+(x.k==='med'?' '+fTime(x.due):'')}):t('fn_c_beforeBurial'))}</div></span>${late?`<span class="tag bad">${t('fn_odTag')}</span>`:''}</div>`}).join('')}</div></div>`}
function compTab(c){const A=comp(c),ap=A.filter(x=>!x.na),ok=ap.filter(x=>x.ok).length;
 return `${disclaimer()}${datesCard(c)}<div class="section-h section"><div><div class="t-title-m">${t('fn_compT')}</div><div class="t-body-m muted num">${t('fn_compN',{a:ok,b:ap.length})}</div></div><div class="btn-row"><button class="btn tonal has-icon st" data-act="fn_paperWz">${ms('checklist')}${t('fn_wpBtn')}</button><button class="btn outlined has-icon st" data-act="fn_comp">${ms('edit')}${t('fn_compEdit')}</button></div></div>
 <div class="bar thick" style="margin-bottom:12px"><i style="width:${ap.length?ok/ap.length*100:100}%"></i></div>
 <div class="list">${A.map(x=>`<div class="li fn-ci ${x.ok||x.na?'':'bad'}"><span class="lead ${x.ok?'pri':x.na?'lo':'md'}">${ms(x.ok?'check':x.na?'schedule':'priority_high')}</span><span class="grow"><div class="t-body-l">${esc(L(x.rule.t))}</div><div class="t-body-m ${x.ok||x.na?'muted':'fn-need'}">${esc(x.detail)}</div>${citeLinks(x.rule)}</span>${x.ok?`<span class="tag ok">${t('fn_pass')}</span>`:x.na?`<span class="tag neutral">${t('fn_notDue')}</span>`:`<button class="btn text st" data-act="${x.act}" ${MH.dataAttrs(x.data||{})}>${t('fn_fix')}</button>`}</div>`).join('')}</div>`}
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
 if(id==='sgs'&&c.lines&&c.lines.length)return hdr+sgsLines(c,sig);
 if(id==='sgs'){const rows=[...CK.map(k=>[t('fn_c_'+k),c.cost[k]]),...(c.cost.other?[[t('fn_c_other'),c.cost.other]]:[])];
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
function conflicts(x,list=st.trips){return list.filter(y=>y.id!==x.id&&!['deliv','cancel'].includes(y.status)&&!['deliv','cancel'].includes(x.status)&&(y.veh===x.veh||y.drv===x.drv)&&+x.at<tEnd(y)&&+y.at<tEnd(x))}
const TSTEP=['sched','enroute','picked','deliv'];
function tripRow(x){const c=cOf(x.caseId),cf=conflicts(x),dv=sOf(x.drv);
 const nxt=TSTEP[TSTEP.indexOf(x.status)+1];
 return `<div class="li fn-trip ${cf.length?'bad':''}"><span class="fn-time num">${st.day<0?esc(fDay(x.at))+'<br>':''}${fTime(x.at)}</span><span class="grow"><div class="t-body-l">${t('fn_k_'+x.kind)} · ${esc(c?L(c.name):'—')}</div><div class="t-body-m muted">${esc(L(x.from))} → ${esc(L(x.to))}</div><div class="t-body-s muted">${esc((dv?L(dv.n):'—')+' · '+L(vOf(x.veh).name))}</div>
  <div class="fn-tags" style="margin-top:4px"><span class="tag ${x.status==='deliv'?'ok':x.status==='sched'?'neutral':'info'}">${t('fn_ts_'+x.status)}</span>${x.kind==='cem'?`<span class="tag ${x.permit?'ok':'warn'}">${ms(x.permit?'check':'description','sm')}${t(x.permit?'fn_permitOn':'fn_permitOff')}</span>`:''}${cf.length?`<span class="tag bad">${ms('warning','sm')}${t('fn_conflict')}</span>`:''}</div>
</span>${nxt?`<div class="fn-acts">${x.status==='sched'?`<button class="btn text st" data-act="fn_tCancel" data-id="${x.id}">${t('fn_tCancelB')}</button>`:''}<button class="btn tonal st" data-act="fn_tAdv" data-id="${x.id}">${t('fn_ta_'+nxt)}</button></div>`:''}</div>`}
function dispatchTab(){const day=dayStart(Math.max(st.day,0)),same=d=>st.day<0?d>=dayStart(3):d.getFullYear()===day.getFullYear()&&d.getMonth()===day.getMonth()&&d.getDate()===day.getDate();
 const trips=st.trips.filter(x=>x.status!=='cancel'&&same(x.at)).sort((a,b)=>a.at-b.at);
 const veh=v=>{const s=vStatus(v),soon=!!v.svc&&v.svc-nowD()<14*DAY;return `<div class="card outlined fn-card"><div class="section-h" style="margin:0"><div style="display:flex;gap:12px;align-items:center;min-width:0"><span class="lead sq ${s==='maint'?'md':s==='trip'?'ter':'pri'}">${ms(v.kind==='hearse'?'airport_shuttle':'local_shipping')}</span><div style="min-width:0"><div class="t-title-m">${esc(L(v.name))}</div><div class="t-body-s muted num">${esc(v.plate)} · ${t(v.kind==='hearse'?'fn_hearse':'fn_van')} · ${t('fn_capN',{n:v.cap})}</div></div></div><span class="tag ${s==='avail'?'ok':s==='trip'?'info':'warn'}">${t('fn_vs_'+s)}</span></div>
  <div class="t-body-s muted num">${[v.miles!=null?t('fn_miles',{n:v.miles.toLocaleString('en-US')}):'',v.svc?`<span class="${soon?'fn-need':''}">${t('fn_svc',{d:fDay(v.svc)})}</span>`:''].filter(Boolean).join(' · ')}</div>
  ${lastInsp(v)}
  <div class="list">${trips.filter(x=>x.veh===v.id).map(tripRow).join('')||`<div class="empty" style="padding:12px">${t(st.day<0?'fn_noTripsLater':'fn_noTrips')}</div>`}</div><div class="btn-row"><button class="btn text has-icon st" data-act="fn_vLog" data-id="${v.id}">${ms('fact_check')}${t('fn_vLogBtn')}</button><button class="btn text has-icon st" data-act="fn_vHist" data-id="${v.id}">${ms('history')}${t('fn_vHistBtn')}</button><button class="btn text has-icon st" data-act="fn_vMaint" data-id="${v.id}">${ms('build')}${t(v.maint?'fn_vBack':'fn_vMaintB')}</button></div></div>`};
 return `<div class="section-h"><div class="chips">${[0,1,2,-1].map(d=>`<button class="chip st ${st.day===d?'on':''}" data-act="fn_day" data-v="${d}" aria-pressed="${st.day===d}">${st.day===d?ms('check'):''}${d<0?t('fn_later'):fDay(dayStart(d))}</button>`).join('')}</div><button class="btn tonal has-icon st desk-only" data-act="fn_trip" ${st.vehicles.length&&st.staff.length?'':'disabled'}>${ms('add')}${t('fn_newTrip')}</button></div>
 <div class="t-body-m muted" style="margin-bottom:12px">${t('fn_dispNote')}</div>${st.vehicles.length?`<div class="fn-board">${st.vehicles.map(veh).join('')}</div>`:MH.emptyView('airport_shuttle',t('fn_emptyFleet'),t(canM()?'fn_emptyFleetSub':'fn_emptyFleetAsk'),canM()?`<button class="btn tonal has-icon st" data-act="fn_addVeh">${ms('add')}${t('fn_addVehicle')}</button>`:'')}
 ${st.vehicles.length&&canM()?`<div class="btn-row" style="margin-top:8px"><button class="btn text has-icon st" data-act="fn_addVeh">${ms('add')}${t('fn_addVehicle')}</button></div>`:''}
 <section class="section"><div class="section-h"><div class="t-title-m">${t('fn_staffT')}</div>${canM()?`<button class="btn text has-icon st" data-act="fn_addStaff">${ms('person_add')}${t('fn_addStaff')}</button>`:''}</div><div class="list">${st.staff.map(s=>listItem({avatar:L(s.n),title:L(s.n),sub:t('fn_role_'+s.role)+(s.lic?' · '+s.lic:'')+' · '+t(s.est?'fn_estStaff':'fn_notEst'),tag:s.est?{tone:'ok',label:t('fn_canDrive')}:{tone:'neutral',label:t('fn_noDrive')}})).join('')||`<div class="empty">${t('fn_emptyStaff')}</div>`}</div></section>`}
function tripDlg(err='',v){v=v||{caseId:st.caseId||(active()[0]&&active()[0].id)||'',kind:'first',veh:'',drv:'',date:isoDay(dayStart(Math.max(st.day,0))),time:'',dur:'60',from:'',to:''};st.tv=v;
 openDlg(head(t('fn_newTrip'))+`<div class="dlg-body">${errBox(err)}<div class="form">
 ${sel('fn_tCase',t('fn_case'),[['',t('fn_choose')],...active().map(c=>[c.id,L(c.name)])],v.caseId)}
 ${sel('fn_tKind',t('fn_tripKind'),['first','masjid','cem'].map(k=>[k,t('fn_k_'+k)]),v.kind)}
 <div class="row2">${sel('fn_tVeh',t('fn_vehicle'),[['',t('fn_choose')],...st.vehicles.filter(x=>!x.maint).map(x=>[x.id,L(x.name)+' · '+x.plate])],v.veh)}${sel('fn_tDrv',t('fn_driver'),[['',t('fn_choose')],...st.staff.map(s=>[s.id,L(s.n)+(s.est?'':' *')])],v.drv)}</div>
 <div class="row2">${inp('fn_tDate',t('fn_day'),v.date,'',`type="date" min="${isoDay(dayStart(0))}"`)}${inp('fn_tTime',t('fn_time'),v.time,'','type="time"')}</div>
 ${sel('fn_tDur',t('fn_dur'),['30','60','90','120'].map(n=>[n,t('fn_minN',{n})]),v.dur)}
 ${inp('fn_tFrom',t('fn_pickup'),v.from,'','',t('fn_pickHelp2'))}${inp('fn_tTo',t('fn_dropoff'),v.to,'')}
 <div class="t-body-s muted">${t('fn_drvNote')}</div></div></div>
 ${foot(`<button class="btn filled st" data-act="fn_tripSave">${t('fn_save')}</button>`)}`)}
const tripVals=()=>({caseId:val('fn_tCase'),kind:val('fn_tKind'),veh:val('fn_tVeh'),drv:val('fn_tDrv'),date:val('fn_tDate'),time:val('fn_tTime'),dur:val('fn_tDur'),from:val('fn_tFrom'),to:val('fn_tTo')});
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
 return head_+`<div class="card outlined fn-card"><div class="fn-dirform"><label class="tf"><input id="fn_dq" value="${esc(d.q)}" placeholder="95051 · San Jose, CA" autocomplete="postal-code" inputmode="text"><span class="lbl">${t('fn_dirQ')}</span><span class="help">${t('fn_dirQh')}</span></label><button class="btn tonal has-icon st" data-act="fn_dirGo">${ms('near_me')}${t('fn_find')}</button>${canGeo()?`<button class="btn text has-icon st" data-act="fn_geo">${ms('my_location')}${t('fn_useLoc')}</button>`:''}</div>
 <div class="row2" style="margin-top:12px">${sel('fn_dState',t('fn_state'),[['',t('fn_allStates')],...states.map(s=>[s,s])],d.state)}${sel('fn_dType',t('fn_type'),[['all',t('fn_fAll')],['muslim',t('fn_ty_muslim')],['section',t('fn_ty_section')],['listed',t('fn_ty_listed')]],d.type)}</div></div>${res}
 <div class="section-h section"><div class="t-title-m">${d.res?esc(t('fn_nearestTo',{q:d.res.lbl})):t('fn_allN',{n:items.length})}</div><span class="t-body-s muted">${t('fn_dsetN',{n:m.count,s:m.coverage.length})}</span></div>
 <div class="list">${list.map(({x,mi})=>`<div class="li fn-cem"><span class="lead sq ${x.type==='muslim'?'pri':x.type==='section'?'ter':'lo'}">${ms('landscape')}</span><span class="grow"><div class="t-body-l" dir="auto" style="text-align:start">${esc(x.name)}</div><div class="t-body-m muted" dir="auto" style="text-align:start">${esc([x.address,x.city,x.state,x.zip].filter(Boolean).join(', '))}</div>
  <div class="fn-tags" style="margin-top:4px">${mi!=null?`<span class="tag info num">${t('fn_mi',{n:mi<10?mi.toFixed(1):Math.round(mi)})}</span>`:''}<span class="tag neutral">${t('fn_ty_'+x.type)}</span><span class="tag neutral">${t('fn_prc_'+x.precision)}</span>${x.phone?`<span class="tag neutral num" dir="ltr">${esc(x.phone)}</span>`:''}</div>
  ${x.note?`<div class="t-body-s muted">${esc(x.note)}</div>`:''}
</span><div class="fn-acts"><a class="btn text has-icon st" href="${esc(mapUrl(x))}" target="_blank" rel="noopener">${ms('map')}${t('fn_map')}</a><a class="btn text has-icon st" href="${esc(x.source)}" target="_blank" rel="noopener">${ms('link')}${t('fn_source')}</a>${pick?`<button class="btn tonal st" data-act="fn_useCem" data-id="${x.id}">${t('fn_useCem')}</button>`:''}</div></div>`).join('')||`<div class="empty">${t('fn_noCem')}</div>`}</div>
 <p class="t-body-s muted">${t('fn_dirScope')}</p>`}

/* ---------- rules page ---------- */
function rulesTab(){return `${disclaimer()}${targetsCard()}<div class="section-h"><div class="t-title-m">${t('fn_rulesT')}</div></div><div class="list">${RULES.map(r=>`<div class="li"><span class="lead sq lo">${ms('gavel')}</span><span class="grow"><div class="t-body-l">${esc(L(r.t))}</div><div class="t-body-m">${esc(L(r.m))}</div>${citeLinks(r)}<div class="t-body-s muted"><a href="${esc(r.chk)}" target="_blank" rel="noopener">${t('fn_checkedAt')}</a></div></span></div>`).join('')}</div>
 <section class="section"><div class="section-h"><div class="t-title-m">${t('fn_formsT')}</div></div><div class="list">${FORMS.map(f=>`<div class="li"><span class="lead sq ter">${ms('description')}</span><span class="grow"><div class="t-body-l">${esc(L(f.t))}</div><div class="t-body-m muted">${esc([f.no||t('fn_noNumber'),f.rev||t('fn_revUnknown')].join(' · '))}</div><div class="t-body-s"><a href="${esc(f.src)}" target="_blank" rel="noopener">${esc(L(f.srcT))}</a></div></span></div>`).join('')}</div></section>`}

/* ================= wave 2: first call, arrangement, prices and statement, repatriation, deeds, fleet log ================= */
const tog=(act,on,label,help='',data='')=>`<div class="switch-row"><div><div class="t-body-l">${label}</div>${help?`<div class="t-body-s muted">${help}</div>`:''}</div><button type="button" class="switch ${on?'on':''}" role="switch" aria-checked="${!!on}" aria-label="${esc(label)}" data-act="${act}" ${data}></button></div>`;
const flip=(o,k,el)=>{o[k]=!o[k];el.classList.toggle('on',!!o[k]);el.setAttribute('aria-checked',!!o[k])};
const dt=x=>x?fDay(x)+' '+fTime(x):'';
const isoOrNull=v=>v?new Date(v).toISOString():null;
const intOrNull=v=>v===''||v==null?null:Math.round(+v);

/* ---------- prices (General Price List) ---------- */
/* code -> [FTC 16 CFR 453.2 item, statement bucket, cash advance?]. Order is the GPL print order. */
const PCODES=[['fwd','(b)(4)(ii)(A)','transport'],['recv','(b)(4)(ii)(B)','transport'],['immed','(b)(4)(ii)(D)','other'],['transfer','(b)(4)(ii)(E)','transport'],['embalm','(b)(4)(ii)(F)','other'],['prep','(b)(4)(ii)(G)','other'],
 ['view','(b)(4)(ii)(H)','other'],['facil','(b)(4)(ii)(I)','other'],['memorial','(b)(4)(ii)(J)','other'],['grave','(b)(4)(ii)(K)','other'],['hearse','(b)(4)(ii)(L)','transport'],['limo','(b)(4)(ii)(M)','transport'],
 ['merch','(b)(4)(iii)(A)','kafan'],['obc','(b)(4)(iii)(B)','kafan'],['basic','(b)(4)(iii)(C)','other'],['other','','other'],
 ['cplot','','plot',1],['copen','','open',1],['cpermit','','permit',1],['cother','','other',1]];
const PC=k=>PCODES.find(x=>x[0]===k)||PCODES.find(x=>x[0]==='other');
const isCash=k=>!!PC(k)[3];
const priceOf=x=>money(x.cents/100)+(x.unit==='flat'?'':' '+t('fn_unit_'+x.unit));
function bucketVars(cost){return{costKafan:cents(cost.kafan),costTransport:cents(cost.transport),costPlot:cents(cost.plot),costOpen:cents(cost.open),costPermit:cents(cost.permit),costOther:cents(cost.other)}}
function pricesTab(){const items=st.prices.slice().sort((a,b)=>PCODES.indexOf(PC(a.code))-PCODES.indexOf(PC(b.code)));const g=st.gpl;
 const addB=canM()?`<button class="btn tonal has-icon st" data-act="fn_price">${ms('add')}${t('fn_priceAdd')}</button>`:'';
 const head_=`<div class="phone-note">${ms('call')}<div class="t-body-m">${t('fn_telNote')}</div></div>
 <div class="card outlined fn-card"><div class="section-h" style="margin:0"><div style="min-width:0"><div class="t-title-m">${esc(g?g.name:t('fn_gplNoInfo'))}</div><div class="t-body-m muted">${esc(g?[g.addr,g.phone].join(' · '):t(canM()?'fn_gplNoInfoSub':'fn_gplAsk'))}</div>${g?`<div class="t-body-s muted">${esc(t('fn_gplEff',{d:fDay(g.eff)}))}</div>`:''}</div>${canM()?tbtn('fn_gplInfo',t('fn_edit')):''}</div>
 <div class="btn-row">${items.length?`<button class="btn outlined has-icon st" data-act="fn_gpl">${ms('print')}${t('fn_gplPrint')}</button>`:''}${addB}</div></div>`;
 if(!items.length)return head_+MH.emptyView('sell',t('fn_noPrices'),t(canM()?'fn_noPricesSub':'fn_noPricesAsk'),addB);
 const row=x=>`<button class="li st" data-act="${canM()?'fn_price':'fn_noop'}" data-id="${x.id}" ${canM()?'':'aria-disabled="true"'}><span class="lead sq ${isCash(x.code)?'lo':'ter'}">${ms(isCash(x.code)?'payments':PC(x.code)[2]==='kafan'?'inventory_2':'room_service')}</span><span class="grow"><div class="t-body-l">${esc(x.name)}</div><div class="t-body-m muted">${esc(t('fn_pc_'+PC(x.code)[0])+(PC(x.code)[1]?' · FTC '+PC(x.code)[1]:''))}</div></span><span class="fn-tags">${x.active?'':`<span class="tag neutral">${t('fn_inactive')}</span>`}<span class="t-label-l num">${esc(priceOf(x))}</span></span></button>`;
 const svc=items.filter(x=>!isCash(x.code)),cash=items.filter(x=>isCash(x.code));
 return head_+`<section class="section"><div class="section-h"><div class="t-title-m">${t('fn_gplItems')}</div></div><div class="list">${svc.map(row).join('')||`<div class="empty">${t('fn_noneYet')}</div>`}</div></section>
 <section class="section"><div class="section-h"><div class="t-title-m">${t('fn_cashItems')}</div></div><p class="t-body-s muted">${t('fn_cashNote')}</p><div class="list">${cash.map(row).join('')||`<div class="empty">${t('fn_noneYet')}</div>`}</div></section>`}
function priceDlg(id,err={},v){const x=id?st.prices.find(p=>p.id===id):null;v=v||(x?{code:x.code,name:x.name,price:x.cents/100,unit:x.unit,descr:x.descr,active:x.active}:{code:'basic',name:'',price:'',unit:'flat',descr:'',active:true});st.pv3=v;st.pid=id||null;
 openDlg(head(t(id?'fn_priceEdit':'fn_priceAdd'))+`<div class="dlg-body"><div class="form">
 ${sel('fn_pcCode',t('fn_pcCode'),PCODES.map(([k,f])=>[k,t('fn_pc_'+k)+(f?' · FTC '+f:'')]),v.code)}
 ${inp('fn_pcName',t('fn_pcName'),v.name,err.name,'data-autofocus','',)}
 <div class="row2">${inp('fn_pcPrice',t('fn_pcPrice'),v.price,err.price,'type="number" min="0" step="0.01" inputmode="decimal"')}${sel('fn_pcUnit',t('fn_pcUnit'),['flat','mile','hour'].map(u=>[u,t('fn_unitL_'+u)]),v.unit)}</div>
 ${inp('fn_pcDescr',t('fn_pcDescr'),v.descr,'','',t('fn_pcDescrHelp'))}
 ${id?tog('fn_pcAct',v.active,t('fn_pcActive'),t('fn_pcActiveHelp')):''}</div></div>
 ${foot(`<button class="btn filled st" data-act="fn_priceSave">${t('fn_save')}</button>`)}`)}
function gplInfoDlg(err={},v){const g=st.gpl;v=v||(g?{name:g.name,addr:g.addr,phone:g.phone,eff:isoDay(g.eff)}:{name:orgName(),addr:'',phone:'',eff:isoDay(new Date())});
 openDlg(head(t('fn_gplInfoT'))+`<div class="dlg-body"><p class="t-body-m muted" style="margin:0 0 12px">${t('fn_gplInfoHelp')}</p><div class="form">${inp('fn_giName',t('fn_giName'),v.name,err.name,'data-autofocus')}${inp('fn_giAddr',t('fn_giAddr'),v.addr,err.addr)}<div class="row2">${inp('fn_giPhone',t('fn_phone'),v.phone,err.phone,'type="tel" dir="ltr"')}${inp('fn_giEff',t('fn_giEff'),v.eff,err.eff,'type="date"')}</div></div></div>
 ${foot(`<button class="btn filled st" data-act="fn_gplInfoSave">${t('fn_save')}</button>`)}`)}
/* FTC-required wording (16 CFR 453.2-453.5). Kept in English: these are the federal disclosures as published. */
const FTC_SEL='The goods and services shown below are those we can provide to our customers. You may choose only the items you desire. However, any funeral arrangements you select will include a charge for our basic services and overhead. If legal or other requirements mean you must buy any items you did not specifically ask for, we will explain the reason in writing on the statement we provide describing the funeral goods and services you selected.';
const FTC_EMB='Except in certain special cases, embalming is not required by law. Embalming may be necessary, however, if you select certain funeral arrangements, such as a funeral with viewing. If you do not want embalming, you usually have the right to choose an arrangement that does not require you to pay for it, such as direct cremation or immediate burial.';
const FTC_BASIC='This fee for our basic services and overhead will be added to the total cost of the funeral arrangements you select. (This fee is already included in our charges for direct cremations, immediate burials, and forwarding or receiving remains.)';
const FTC_OBC='In most areas of the country, state or local law does not require that you buy a container to surround the casket in the grave. However, many cemeteries require that you have such a container so that the grave will not sink in. Either a grave liner or a burial vault will satisfy these requirements.';
const FTC_SGS='Charges are only for those items that you selected or that are required. If we are required by law or by a cemetery or crematory to use any items, we will explain the reasons in writing below.';
const FTC_SGS_EMB='If you selected a funeral that may require embalming, such as a funeral with viewing, you may have to pay for embalming. You do not have to pay for embalming you did not approve if you selected arrangements such as a direct cremation or immediate burial. If we charged for embalming, we will explain why below.';
function genGpl(){const g=st.gpl||{name:orgName(),addr:'',phone:'',eff:null};const items=st.prices.filter(x=>x.active&&!isCash(x.code)).sort((a,b)=>PCODES.indexOf(PC(a.code))-PCODES.indexOf(PC(b.code)));
 const disc={embalm:FTC_EMB,basic:FTC_BASIC,obc:FTC_OBC};
 return `<div class="fn-doc-h" dir="ltr"><div class="t-title-s">${esc(g.name)}</div><div class="t-body-s">${esc(g.addr)} · ${esc(g.phone)}</div></div>
 <div class="t-title-m" dir="ltr">General Price List</div><div class="t-body-s" dir="ltr">These prices are effective as of ${esc(g.eff?ymd(g.eff):'________')}.</div>
 <div class="fn-bureau" dir="ltr">${esc(t('fn_gplPreneed'))}</div>
 <p class="t-body-m" dir="ltr" style="margin:0">${esc(FTC_SEL)}</p>
 <table class="fn-tbl" dir="ltr"><tbody>${items.map(x=>`<tr><td><b>${esc(x.name)}</b>${x.descr?`<div class="t-body-s">${esc(x.descr)}</div>`:''}${disc[x.code]?`<div class="t-body-s"><i>${esc(disc[x.code])}</i></div>`:''}</td><td class="num">${esc(priceOf(x))}</td></tr>`).join('')}</tbody></table>
 <div class="t-body-s muted">${t('fn_gplPrintNote')}</div>`}
function gplDlg(){openDlg(head(t('fn_gplPrint'))+`<div class="dlg-body"><div class="fn-print-doc" id="fn_printDoc">${genGpl()}</div></div><div class="dlg-foot"><button class="btn text st" data-act="closeDlg">${t('fn_cancel')}</button><button class="btn filled has-icon st" data-act="fn_print">${ms('print')}${t('fn_print')}</button></div>`)}

/* ---------- itemized statement (Statement of Funeral Goods and Services Selected) ---------- */
const lineTotal=l=>(l.cents||0)*(l.qty||1)/100;
function stmtBuckets(lines){const b={kafan:0,transport:0,plot:0,open:0,permit:0,other:0};for(const l of lines)b[PC(l.code)[2]]+=lineTotal(l);return b}
function stmtDlg(err=''){const c=cOf(st.stmtId),S=st.stmt;const tot=lines=>lines.reduce((a,l)=>a+lineTotal(l),0);const T=tot(S.lines),f=+S.fund||0;
 const avail_=st.prices.filter(x=>x.active);
 openDlg(head(t('fn_stmtT')+' · '+esc(L(c.name)))+`<div class="dlg-body">${errBox(err)}
 ${avail_.length?'':`<div class="fn-warn" role="note">${ms('info')}<span>${t(canM()?'fn_stmtNoPrices':'fn_stmtNoPricesAsk')}</span></div>`}
 <div class="list">${S.lines.map((l,i)=>`<div class="li fn-line"><span class="lead sq ${isCash(l.code)?'lo':'ter'}">${ms(isCash(l.code)?'payments':'receipt')}</span><span class="grow"><div class="t-body-l">${esc(l.name)}</div><div class="t-body-s muted num">${esc((isCash(l.code)?t('fn_cashAdv')+' · ':'')+money(l.cents/100)+(l.qty>1?' × '+l.qty:''))}</div></span><b class="num">${money(lineTotal(l))}</b><button class="icon-btn st" data-act="fn_lineDel" data-i="${i}" aria-label="${esc(t('fn_remove')+': '+l.name)}">${ms('delete')}</button></div>`).join('')||`<div class="empty">${t('fn_stmtEmpty')}</div>`}</div>
 <div class="form" style="margin-top:12px">${avail_.length?`<div class="fn-addrow">${sel('fn_lnPick',t('fn_lnPick'),[['',t('fn_choose')],...avail_.map(x=>[x.id,x.name+' · '+priceOf(x)])],'')}${inp('fn_lnQty',t('fn_qty'),'1','','type="number" min="1" max="999" inputmode="numeric"')}<button class="btn tonal st" data-act="fn_lineAdd">${t('fn_add')}</button></div>`:''}
 <div class="fn-addrow">${inp('fn_caName',t('fn_caName'),'','','',t('fn_caHelp'))}${inp('fn_caAmt',t('fn_amount'),'','','type="number" min="0" step="0.01" inputmode="decimal"')}<button class="btn tonal st" data-act="fn_cashAdd">${t('fn_add')}</button></div>
 <div class="total-row"><span class="t-body-m">${t('fn_total')}</span><b class="num">${money(T)}</b></div>
 ${inp('fn_sFund',t('fn_fundAmt'),S.fund,'','type="number" min="0" step="0.01" inputmode="decimal"',t('fn_fundAvail',{a:money(bal()+c.fund)}))}
 <div class="fn-amt" style="padding:0 16px"><span>${t('fn_famPays')}</span><b class="num">${money(Math.max(0,T-f))}</b></div>
 ${tog('fn_sPaid',S.paid,t('fn_famPaid'))}
 ${sel('fn_sSt',t('fn_status'),['ip','cp','fd'].map(x=>[x,t(x==='fd'?'fn_ds_given':'fn_ds_'+x)]),S.status)}</div></div>
 ${foot(`<button class="btn filled st" data-act="fn_stmtSave">${t('fn_save')}</button>`)}`)}
const stmtKeep=()=>{const f=$('#fn_sFund');if(f)st.stmt.fund=f.value;const s_=$('#fn_sSt');if(s_)st.stmt.status=s_.value};
function sgsLines(c,sig){const L_=c.lines,svc=L_.filter(l=>!isCash(l.code)),cash=L_.filter(l=>isCash(l.code));const sum=a=>a.reduce((x,l)=>x+lineTotal(l),0);
 const rows=a=>a.map(l=>`<tr><td>${esc(l.name)}${l.qty>1?` × ${l.qty}`:''}</td><td class="num">${money(lineTotal(l))}</td></tr>`).join('');
 return `<div class="fn-bureau">${t('fn_bureauNote')}</div><div class="t-title-m">${t('fn_sgsT')}</div><div class="t-body-m">${t('fn_sgsFor',{n:esc(L(c.name))})}</div>
 <p class="t-body-s" dir="ltr" style="margin:0">${esc(FTC_SGS)}</p>
 <table class="fn-tbl"><thead><tr><th>${t('fn_gsSel')}</th><th class="num">${t('fn_price')}</th></tr></thead><tbody>${rows(svc)}</tbody><tfoot><tr><th>${t('fn_subGs')}</th><th class="num">${money(sum(svc))}</th></tr></tfoot></table>
 ${cash.length?`<table class="fn-tbl"><thead><tr><th>${t('fn_cashItems')}</th><th class="num">${t('fn_price')}</th></tr></thead><tbody>${rows(cash)}</tbody><tfoot><tr><th>${t('fn_subCash')}</th><th class="num">${money(sum(cash))}</th></tr></tfoot></table><div class="t-body-s muted">${t('fn_sgsCash')}</div>`:''}
 <table class="fn-tbl"><tfoot><tr><th>${t('fn_total')}</th><th class="num">${money(total(c))}</th></tr><tr><td>${t('fn_fundCovers')}</td><td class="num">−${money(c.fund)}</td></tr><tr><th>${t('fn_famPays')}</th><th class="num">${money(famPays(c))}</th></tr></tfoot></table>
 <p class="t-body-s" dir="ltr" style="margin:0">${esc(FTC_SGS_EMB)}</p>
 <div><div class="t-label-m">${t('fn_reqExplain')}</div><div class="fn-sigline"></div></div>
 ${sig(t('fn_sigRtc'))}${sig(t('fn_sigFd',{n:c.fd.name||'—',l:c.fd.lic||'—'}))}`}

/* ---------- first call (on-call phone) ---------- */
function fcCard(c){const f=c.fc;
 return sideCard('phone_in_talk',t('fn_fcT'),f?`<div class="t-body-l">${esc(t('fn_fcFrom',{n:f.name,r:f.rel||'—'}))}</div><div class="t-body-m muted">${esc(dt(f.at)+' · '+t('fn_by',{n:f.by}))}</div>${f.addr?kv('location_on',t('fn_fcAddr'),esc(f.addr)):''}${f.ready?kv('schedule',t('fn_fcReady'),esc(dt(f.ready))):''}<div class="fn-tags">${f.hospice?`<span class="tag neutral">${t('fn_fcHospice')}</span>`:''}${f.stairs?`<span class="tag warn">${t('fn_fcStairs')}</span>`:''}${f.lbs?`<span class="tag neutral num">${t('fn_lbs',{n:f.lbs})}</span>`:''}${f.price?`<span class="tag info">${t('fn_fcPriceTag')}</span>`:''}</div>`:`<div class="t-body-m muted">${t('fn_fcNone')}</div>`,tbtn('fn_fcEdit',t(f?'fn_edit':'fn_fcRecord'),f?'edit':'add'))}
function fcDlg(mode,err={},v){const c=mode==='edit'?cur():null,f=c&&c.fc;
 v=v||(f?{cn:f.name,cp:f.phone,cr:f.rel,pron:f.pron,hospice:f.hospice,fcon:f.fcon,fph:f.fph,addr:f.addr,ready:loc16(f.ready),lbs:f.lbs??'',stairs:f.stairs,price:f.price,notes:f.notes,by:f.by,at:loc16(f.at)}
  :{cn:'',cp:'',cr:'',pron:'',hospice:false,fcon:'',fph:'',addr:'',ready:'',lbs:'',stairs:false,price:false,notes:'',by:'',at:loc16(nowD()),name:'',g:'m',age:'',dod:isoDay(nowD()),tod:'',pt:'hosp',place:'',rel:'pending',cor:'unknown'});st.fv=v;st.fmode=mode;
 const say=(n,txt)=>`<div class="fn-say"><span class="fn-sayn num">${n}</span><div class="t-body-m"><b>${t('fn_say')}</b> ${esc(txt)}</div></div>`;
 openDlg(head(t(mode==='edit'?'fn_fcEditT':'fn_fcT'))+`<div class="dlg-body">${errBox(err._)}<div class="phone-note">${ms('gavel')}<div class="t-body-m">${t('fn_fcPriceRule')}</div></div><div class="form">
 ${say(1,t('fn_fcS1',{org:orgName()}))}
 ${inp('fn_fcCn',t('fn_fcCaller'),v.cn,err.cn,'data-autofocus autocomplete="off"')}<div class="row2">${inp('fn_fcCp',t('fn_phone'),v.cp,err.cp,'type="tel" dir="ltr"')}${inp('fn_fcCr',t('fn_relation'),v.cr,'','',t('fn_relHelp'))}</div>
 ${tog('fn_fcT_',v.price,t('fn_fcPriceQ'),t('fn_fcPriceHelp'),'data-k="price"')}
 ${mode==='edit'?'':`${say(2,t('fn_fcS2'))}
 ${inp('fn_fcName',t('fn_fullName'),v.name,err.name,'autocomplete="off"')}
 <div class="seg full" role="radiogroup" aria-label="${t('fn_gender')}">${['m','f'].map(x=>`<button class="st ${v.g===x?'on':''}" role="radio" aria-checked="${v.g===x}" data-act="fn_fcG" data-v="${x}">${v.g===x?ms('check'):''}${t(x==='m'?'fn_male':'fn_female')}</button>`).join('')}</div>
 <div class="row2">${inp('fn_fcDod',t('fn_dod'),v.dod,err.dod,`type="date" max="${isoDay(nowD())}"`)}${inp('fn_fcTod',t('fn_tod'),v.tod,'','type="time"',t('fn_todHelp'))}</div>
 <div class="row2">${inp('fn_fcAge',t('fn_age'),v.age,err.age,'type="number" min="0" max="120" inputmode="numeric"')}${sel('fn_fcPt',t('fn_placeType'),['hosp','home','care','other'].map(x=>[x,t('fn_pt_'+x)]),v.pt)}</div>
 ${inp('fn_fcPlace',t('fn_placeName'),v.place,'')}`}
 ${say(3,t('fn_fcS3'))}
 ${inp('fn_fcPron',t('fn_fcPron'),v.pron,'','',t('fn_fcPronHelp'))}
 ${tog('fn_fcT_',v.hospice,t('fn_fcHospiceQ'),'','data-k="hospice"')}
 ${mode==='edit'?'':`<div class="row2">${sel('fn_fcCor',t('fn_corQ'),[['unknown',t('fn_c_corUnk')],['no',t('fn_c_corNo')],['yes',t('fn_c_corRep')]],v.cor)}${sel('fn_fcRel',t('fn_relLbl'),['pending','released','coroner'].map(x=>[x,t('fn_rel_'+x)]),v.rel)}</div>`}
 ${say(4,t('fn_fcS4'))}
 ${inp('fn_fcAddr',t('fn_fcAddr'),v.addr,'','',t('fn_fcAddrHelp'))}<div class="row2">${inp('fn_fcFcon',t('fn_fcFcon'),v.fcon,'')}${inp('fn_fcFph',t('fn_fcFph'),v.fph,'','type="tel" dir="ltr"')}</div>
 <div class="row2">${inp('fn_fcReady',t('fn_fcReady'),v.ready,'','type="datetime-local"')}${inp('fn_fcLbs',t('fn_fcLbs'),v.lbs,err.lbs,'type="number" min="1" max="1499" inputmode="numeric"',t('fn_fcLbsHelp'))}</div>
 ${tog('fn_fcT_',v.stairs,t('fn_fcStairsQ'),'','data-k="stairs"')}
 ${say(5,t('fn_fcS5'))}
 <label class="tf"><textarea id="fn_fcNotes" maxlength="500" style="height:72px">${esc(v.notes)}</textarea><span class="lbl">${t('fn_noteOpt')}</span></label>
 <div class="row2">${sel('fn_fcBy',t('fn_fcBy'),PEOPLE(v.by),v.by,err.by)}${inp('fn_fcAt',t('fn_fcAt'),v.at,err.at,'type="datetime-local"')}</div></div></div>
 ${foot(`<button class="btn filled st" data-act="fn_fcSave">${t(mode==='edit'?'fn_save':'fn_fcOpen')}</button>`)}`)}
const fcVals=()=>{const v=st.fv,g=id=>$('#'+id)?val(id):undefined,set=(k,id)=>{const x=g(id);if(x!==undefined)v[k]=x};
 [['cn','fn_fcCn'],['cp','fn_fcCp'],['cr','fn_fcCr'],['name','fn_fcName'],['dod','fn_fcDod'],['tod','fn_fcTod'],['age','fn_fcAge'],['pt','fn_fcPt'],['place','fn_fcPlace'],['pron','fn_fcPron'],['cor','fn_fcCor'],['rel','fn_fcRel'],['addr','fn_fcAddr'],['fcon','fn_fcFcon'],['fph','fn_fcFph'],['ready','fn_fcReady'],['lbs','fn_fcLbs'],['notes','fn_fcNotes'],['by','fn_fcBy'],['at','fn_fcAt']].forEach(([k,id])=>set(k,id));return v};

/* ---------- arrangement conference ---------- */
function arrCard(c){const a=c.arr;
 return sideCard('event_note',t('fn_arrT'),a?`<div class="t-body-l">${esc(dt(a.at))}</div>${a.who?`<div class="t-body-m muted">${esc(a.who)}</div>`:''}<div class="fn-tags"><span class="tag ${a.gplAt?'ok':'warn'}">${t(a.gplAt?'fn_arrGplYes':'fn_arrGplNo')}</span><span class="tag ${a.guideAt?'ok':'warn'}">${t(a.guideAt?'fn_arrGuideYes':'fn_arrGuideNo')}</span><span class="tag ${a.emb==='unknown'?'warn':'neutral'}">${t('fn_emb_'+a.emb)}</span><span class="tag neutral">${t('fn_box2_'+a.box)}</span></div>`:`<div class="t-body-m muted">${t('fn_arrNone')}</div>`,tbtn('fn_arr',t(a?'fn_edit':'fn_arrStart'),a?'edit':'add'))}

/* ---------- destination and repatriation ---------- */
const REP=[['receiver','both'],['certs','both'],['permit','both'],['airline','both'],['container','both'],['consulate','intl'],['translate','intl'],['noncom','intl'],['transit','intl'],['embalm','intl',1],['escort','both']];
const repItems=c=>REP.filter(([,w])=>w==='both'||c.dest.kind==='intl');
const repOpen=c=>repItems(c).filter(([k])=>!c.chk['rep:'+k]).length;
function destCard(c){const d=c.dest;
 return sideCard('flight_takeoff',t('fn_destT'),d.kind==='local'?`<div class="t-body-m muted">${t('fn_dest_local')}</div>`:`<div class="t-body-l">${esc(t('fn_dest_'+d.kind)+' · '+d.place)}</div>${d.recv?`<div class="t-body-m muted">${esc(d.recv)}</div>`:''}<div class="fn-tags"><span class="tag ${repOpen(c)?'warn':'ok'}">${esc(repOpen(c)?t('fn_c_repOpen',{n:repOpen(c)}):t('fn_c_repDone'))}</span></div>`,tbtn('fn_dest',t('fn_change')))}
function repTab(c){const items=repItems(c),done=items.filter(([k])=>c.chk['rep:'+k]).length,r=RULE('r_rep');
 return `${disclaimer()}<div class="card outlined fn-card"><div class="t-title-s">${esc(t('fn_dest_'+c.dest.kind)+' · '+c.dest.place)}</div><div class="t-body-m muted">${esc([c.dest.recv,c.dest.cons,[c.dest.air,c.dest.flt].filter(Boolean).join(' ')].filter(Boolean).join(' · ')||t('fn_destNoDetails'))}</div><div class="t-body-s">${L(r.m)?esc(L(r.m)):''}</div>${citeLinks(r)}</div>
 <div class="section-h section"><div><div class="t-title-m">${t('fn_repT')}</div><div class="t-body-m muted num">${t('fn_compN',{a:done,b:items.length})}</div></div></div>
 <div class="list">${items.map(([k,,fq])=>{const x=c.chk['rep:'+k];return `<button class="check-row st fn-rep" role="checkbox" aria-checked="${!!x}" data-act="fn_repT" data-k="${k}"><span class="cb ${x?'on':''}">${x?ms('check'):''}</span><span class="grow" style="flex:1"><span class="t-body-l">${t('fn_rep_'+k)}</span><br><span class="t-body-s muted">${esc(x?t('fn_doneBy',{n:x.by,d:dt(x.at)}):t('fn_repH_'+k))}</span>${fq?`<br><span class="tag warn">${ms('help','sm')}${t('fn_askScholar')}</span>`:''}</span></button>`}).join('')}</div>
 <section class="section"><div class="section-h"><div class="t-title-m">${t('fn_faqihT')}</div></div><div class="card outlined fn-card"><p class="t-body-m" style="margin:0">${t('fn_faqihIntro')}</p><ol class="t-body-m fn-ul">${[1,2,3].map(i=>`<li>${t('fn_fq'+i)}</li>`).join('')}</ol></div></section>`}

/* ---------- deeds (interment rights) ---------- */
const deedsOf=(secId,n)=>st.deeds.filter(d=>d.secId===secId&&d.n===n).sort((a,b)=>a.at-b.at);
const activeDeed=(secId,n)=>st.deeds.find(d=>d.secId===secId&&d.n===n&&d.status==='active');
function deedBlock(p){const ds=deedsOf(p.secId,p.n),a=activeDeed(p.secId,p.n);
 return `<div class="divider" style="margin:16px 0"></div><div class="section-h" style="margin:0"><div class="t-title-s">${t('fn_deedT')}</div>${canM()?(a?`<button class="btn text has-icon st" data-act="fn_deedXfer" data-id="${a.id}">${ms('swap_horiz')}${t('fn_deedXfer')}</button>`:`<button class="btn text has-icon st" data-act="fn_deedNew" data-id="${p.id}">${ms('add')}${t('fn_deedNew')}</button>`):''}</div>
 <div class="list">${ds.slice().reverse().map(d=>`<div class="li"><span class="lead sq ${d.status==='active'?'pri':'lo'}">${ms('description')}</span><span class="grow"><div class="t-body-l">${esc(d.owner)}</div><div class="t-body-s muted num">${esc([t('fn_deedNo',{n:d.no}),fDay(d.at),d.prev?t('fn_deedFrom',{n:d.prev}):'',d.spouse==='yes'?t('fn_spouseYes'):''].filter(Boolean).join(' · '))}</div></span><span class="tag ${d.status==='active'?'ok':'neutral'}">${t('fn_dst_'+d.status)}</span></div>`).join('')||`<div class="empty" style="padding:8px">${t('fn_deedNone')}</div>`}</div>${deedFiles(a)}`}
function deedDlg(mode,ref,err={},v){const r=RULE('r_deed');v=v||{no:'',owner:'',phone:'',at:isoDay(nowD()),spouse:'na',note:''};st.deedRef={mode,ref};
 const p=mode==='new'?pOf(ref):null,old=mode==='xfer'?st.deeds.find(d=>d.id===ref):null;
 openDlg(head(t(mode==='new'?'fn_deedNew':'fn_deedXfer')+' · '+esc(p?plotLbl(p.id):old?t('fn_plotLbl',{s:(secOf(old.secId)||{code:''}).code,n:old.n}):''))+`<div class="dlg-body">${old?`<p class="t-body-m" style="margin:0 0 12px">${esc(t('fn_deedXferFrom',{o:old.owner,n:old.no}))}</p>`:''}<div class="form">
 <div class="row2">${inp('fn_dNo',t('fn_deedNoL'),v.no,err.no,'data-autofocus')}${inp('fn_dAt',t('fn_deedAt'),v.at,err.at,'type="date"')}</div>
 ${inp('fn_dOwner',t(old?'fn_deedNewOwner':'fn_deedOwner'),v.owner,err.owner)}${inp('fn_dPhone',t('fn_phone'),v.phone,'','type="tel" dir="ltr"')}
 ${old?sel('fn_dSp',t('fn_spouseQ'),[['na',t('fn_spouseNa')],['yes',t('fn_spouseYes')]],v.spouse):''}
 ${inp('fn_dNote',t('fn_noteOpt'),v.note,'')}
 <div class="t-body-s muted">${esc(L(r.m))}</div>${citeLinks(r)}</div></div>
 ${foot(`<button class="btn filled st" data-act="fn_deedSave">${t('fn_save')}</button>`)}`)}
function deedsSection(){const ds=st.deeds.filter(d=>d.status==='active');
 return `<section class="section"><div class="section-h"><div class="t-title-m">${t('fn_deedsT')}</div></div><div class="list">${ds.map(d=>{const so=secOf(d.secId);return listItem({icon:'description',tone:'pri',sq:true,title:d.owner,sub:t('fn_plotLbl',{s:so?so.code:'',n:d.n})+' · '+t('fn_deedNo',{n:d.no}),act:'fn_plot',data:{id:d.secId+':'+d.n}})}).join('')||`<div class="empty">${t('fn_deedsNone')}</div>`}</div></section>`}

/* ---------- vehicle inspections and service ---------- */
const VCHECK=['lights','tires','brakes','fluids','cot','clean','docs'];
const logsOf=id=>st.vlogs.filter(x=>x.veh===id).sort((a,b)=>b.at-a.at);
function lastInsp(v){const l=logsOf(v.id).find(x=>x.kind==='inspect');const stale=!l||nowD()-l.at>DAY;
 return `<div class="fn-tags">${l?`<span class="tag ${l.passed?(stale?'warn':'ok'):'bad'}">${ms(l.passed?'fact_check':'report','sm')}${esc(t(l.passed?'fn_inspOk':'fn_inspBad',{d:dt(l.at)}))}</span>`:`<span class="tag warn">${t('fn_inspNone')}</span>`}${v.svc&&v.svc<nowD()?`<span class="tag bad">${t('fn_svcOver')}</span>`:''}</div>`}
function vLogDlg(id,err={},v){const vh=vOf(id);v=v||{kind:'inspect',at:loc16(nowD()),miles:vh.miles??'',ok:Object.fromEntries(VCHECK.map(k=>[k,true])),cost:'',svc:vh.svc?isoDay(vh.svc):'',by:'',note:'',out:vh.maint};st.lv=v;st.lvId=id;
 const failed=VCHECK.filter(k=>!v.ok[k]);
 openDlg(head(t('fn_vLogT')+' · '+esc(L(vh.name)))+`<div class="dlg-body">${errBox(err._)}<div class="form">
 <div class="seg full" role="radiogroup" aria-label="${t('fn_vLogKind')}">${['inspect','service','repair'].map(x=>`<button class="st ${v.kind===x?'on':''}" role="radio" aria-checked="${v.kind===x}" data-act="fn_lK" data-v="${x}">${v.kind===x?ms('check'):''}${t('fn_lk_'+x)}</button>`).join('')}</div>
 <div class="row2">${inp('fn_lAt',t('fn_when'),v.at,err.at,'type="datetime-local"')}${inp('fn_lMiles',t('fn_vMilesNow'),v.miles,err.miles,'type="number" min="0" inputmode="numeric"')}</div>
 ${v.kind==='inspect'?`<div class="t-body-s muted">${t('fn_inspHelp')}</div>${VCHECK.map(k=>`<button class="check-row st" role="checkbox" aria-checked="${!!v.ok[k]}" data-act="fn_lC" data-k="${k}"><span class="cb ${v.ok[k]?'on':''}">${v.ok[k]?ms('check'):''}</span><span class="grow" style="flex:1">${t('fn_vc_'+k)}</span></button>`).join('')}
  ${failed.length?`<div class="fn-warn" role="alert">${ms('warning')}<span>${t('fn_inspFailNote')}</span></div>`:''}`:`<div class="row2">${inp('fn_lCost',t('fn_lCost'),v.cost,err.cost,'type="number" min="0" step="0.01" inputmode="decimal"')}${inp('fn_lSvc',t('fn_vSvc'),v.svc,'','type="date"')}</div>`}
 ${sel('fn_lBy',t('fn_staff'),[['',t('fn_choose')],...st.staff.map(s=>[s.n.en,L(s.n)])],v.by,err.by||(st.staff.length?'':t('fn_noStaffYet')))}
 ${inp('fn_lNote',t('fn_noteOpt'),v.note,'')}
 ${tog('fn_lOut',v.out,t('fn_lOut'),t('fn_lOutHelp'))}</div></div>
 ${foot(`<button class="btn filled st" data-act="fn_vLogSave">${t('fn_save')}</button>`)}`)}
const lvVals=()=>{const v=st.lv;[['at','fn_lAt'],['miles','fn_lMiles'],['cost','fn_lCost'],['svc','fn_lSvc'],['by','fn_lBy'],['note','fn_lNote']].forEach(([k,id])=>{if($('#'+id))v[k]=val(id)});return v};
function vHistDlg(id){const vh=vOf(id),ls=logsOf(id);
 openDlg(head(t('fn_vHistT')+' · '+esc(L(vh.name)))+`<div class="dlg-body"><div class="list">${ls.map(l=>`<div class="li"><span class="lead ${l.passed?'pri':'hi'}">${ms(l.kind==='inspect'?(l.passed?'fact_check':'report'):'build')}</span><span class="grow"><div class="t-body-l">${t('fn_lk_'+l.kind)}${l.kind==='inspect'?' · '+t(l.passed?'fn_pass':'fn_failed'):''}</div><div class="t-body-m muted num">${esc([dt(l.at),l.miles!=null?t('fn_miles',{n:l.miles.toLocaleString('en-US')}):'',l.cost?money(l.cost):'',t('fn_by',{n:l.by})].filter(Boolean).join(' · '))}</div>${l.failed.length?`<div class="t-body-s fn-need">${esc(l.failed.map(k=>t('fn_vc_'+k)).join(', '))}</div>`:''}${l.note?`<div class="t-body-s muted">${esc(l.note)}</div>`:''}</span></div>`).join('')||`<div class="empty">${t('fn_vHistNone')}</div>`}</div></div><div class="dlg-foot"><button class="btn text st" data-act="closeDlg">${t('fn_close')}</button><button class="btn filled has-icon st" data-act="fn_vLog" data-id="${id}">${ms('fact_check')}${t('fn_vLogBtn')}</button></div>`)}

/* ---------- nearest cemetery: optional device location ---------- */
const canGeo=()=>!!(navigator.geolocation&&window.isSecureContext);

const A3={
 fn_noop:()=>{},
 fn_close:()=>closeDlg(),
 fn_price:d=>{if(!canM())return fail(t('fn_needManage'));priceDlg(d.id||null)},
 fn_pcAct:(d,el)=>flip(st.pv3,'active',el),
 fn_priceSave:async(d,el)=>{const v=Object.assign(st.pv3,{code:val('fn_pcCode'),name:val('fn_pcName'),price:val('fn_pcPrice'),unit:val('fn_pcUnit'),descr:val('fn_pcDescr')}),e={};
  if(!v.name)e.name=t('fn_err_name');if(v.price===''||!(+v.price>=0))e.price=t('fn_err_price');if(Object.keys(e).length)return priceDlg(st.pid,e,v);
  const vars={code:v.code,name:v.name,priceCents:cents(v.price),unit:v.unit,descr:v.descr||null};
  await mut(st.pid?'FnUpdatePriceItem':'FnAddPriceItem',st.pid?{id:st.pid,...vars,active:!!v.active}:vars,{btn:el,close:'own',success:t('fn_priceSaved'),icon:'sell'})},
 fn_gplInfo:()=>gplInfoDlg(),
 fn_gplInfoSave:async(d,el)=>{const v={name:val('fn_giName'),addr:val('fn_giAddr'),phone:val('fn_giPhone'),eff:val('fn_giEff')},e={};if(!v.name)e.name=t('fn_err_name');if(!v.addr)e.addr=t('fn_err_addr');if(digits(v.phone)<10)e.phone=t('fn_err_phone');if(!v.eff)e.eff=t('fn_err_date');
  if(Object.keys(e).length)return gplInfoDlg(e,v);await mut('FnSaveGplInfo',{providerName:v.name,address:v.addr,phone:v.phone,effectiveDate:v.eff},{btn:el,close:'own',success:t('fn_gplSaved')})},
 fn_gpl:()=>gplDlg(),
 fn_stmt:()=>{const c=st.caseId&&cur()||cOf(st.costId);if(!c)return;st.stmtId=c.id;st.stmt={lines:(c.lines||[]).map(l=>({...l})),fund:c.fund||'',paid:c.paid,status:['cp','fd'].includes(c.docs.sgs)?c.docs.sgs:'ip'};stmtDlg()},
 fn_lineAdd:()=>{stmtKeep();const id=val('fn_lnPick'),q=Math.round(+val('fn_lnQty')||1);if(!id)return stmtDlg(t('fn_err_pick'));if(!(q>=1&&q<=999))return stmtDlg(t('fn_err_qty'));
  const x=st.prices.find(p=>p.id===id);st.stmt.lines.push({code:x.code,name:x.name,cents:x.cents,qty:q});stmtDlg()},
 fn_cashAdd:()=>{stmtKeep();const n=val('fn_caName'),a=val('fn_caAmt');if(!n)return stmtDlg(t('fn_err_caName'));if(a===''||!(+a>=0))return stmtDlg(t('fn_err_price'));st.stmt.lines.push({code:'cother',name:n,cents:cents(a),qty:1});stmtDlg()},
 fn_lineDel:d=>{stmtKeep();st.stmt.lines.splice(+d.i,1);stmtDlg()},
 fn_sPaid:(d,el)=>flip(st.stmt,'paid',el),
 fn_stmtSave:async(d,el)=>{stmtKeep();const c=cOf(st.stmtId),S=st.stmt,b=stmtBuckets(S.lines),T=Object.values(b).reduce((x,y)=>x+y,0),f=S.fund===''?0:+S.fund;
  if(!isFinite(f)||f<0)return stmtDlg(t('fn_err_neg'));if(f>T)return stmtDlg(t('fn_err_fund'));if(f>bal()+c.fund)return stmtDlg(t('fn_err_bal',{a:money(bal()+c.fund)}));
  await mut('FnSaveStatement',{caseId:c.id,lines:{lines:S.lines.map(l=>({code:l.code,name:l.name,cents:l.cents,qty:l.qty}))},status:S.status,...bucketVars(b),fundCents:cents(f),familyPaid:!!S.paid},{btn:el,close:'own',success:t('fn_stmtSaved'),icon:'receipt_long'})},
 fn_fc:()=>{if(!canE())return;fcWizard().open()},
 fn_fcEdit:()=>fcDlg('edit'),
 fn_fcT_:(d,el)=>{fcVals();flip(st.fv,d.k,el)},
 fn_fcG:d=>{fcVals();st.fv.g=d.v;fcDlg(st.fmode,{},st.fv)},
 fn_fcSave:async(d,el)=>{const v=fcVals(),m=st.fmode,e={};
  if(!v.cn)e.cn=t('fn_err_name');if(digits(v.cp)<10)e.cp=t('fn_err_phone');if(!v.by)e.by=t('fn_err_by');if(!v.at)e.at=t('fn_err_when');else if(new Date(v.at)>new Date(+nowD()+6e4))e.at=t('fn_err_future');
  if(v.lbs!==''&&v.lbs!=null&&!(+v.lbs>0&&+v.lbs<1500))e.lbs=t('fn_err_lbs');
  if(m==='new'){if(!v.name)e.name=t('fn_err_name');if(v.age!==''&&(!(+v.age>=0&&+v.age<=120)||!Number.isInteger(+v.age)))e.age=t('fn_err_age');if(!v.dod||v.dod>isoDay(nowD()))e.dod=t('fn_err_dod')}
  if(Object.values(e).some(Boolean))return fcDlg(m,e,v);
  const fcv={receivedAt:new Date(v.at).toISOString(),takenBy:v.by,callerName:v.cn,callerPhone:v.cp,callerRelation:v.cr||null,pronouncedBy:v.pron||null,hospice:!!v.hospice,facilityContact:v.fcon||null,facilityPhone:v.fph||null,pickupAddress:v.addr||null,readyAt:isoOrNull(v.ready),weightLbs:intOrNull(v.lbs),stairs:!!v.stairs,priceAsked:!!v.price,notes:v.notes||null};
  if(m==='edit')return mut('FnSaveFirstCall',{caseId:cur().id,...fcv},{btn:el,close:'own',success:t('fn_fcSaved')});
  let died=v.tod?new Date(v.dod+'T'+v.tod):v.dod===isoDay(nowD())?nowD():new Date(v.dod+'T12:00');if(died>nowD())died=nowD();
  const rel=v.cor==='yes'&&v.rel==='pending'?'coroner':v.rel;
  const r=await mut('FnFirstCall',{name:v.name,gender:v.g,age:v.age===''?null:+v.age,diedAt:died.toISOString(),placeType:v.pt,placeName:v.place||null,releaseStatus:rel,coronerStatus:v.cor,...fcv},{btn:el,close:'own',success:t('fn_fcOpened'),icon:'phone_in_talk'});
  if(r&&r.fnCase_insert){st.caseId=r.fnCase_insert.id;st.ctab='over';go('funeral')}},
 fn_arr:()=>arrWizard().open(),
 fn_dest:()=>repWizard().open(),
 fn_repT:async(d,el)=>{const c=cur(),on=!!c.chk['rep:'+d.k];await mut(on?'FnUncheckItem':'FnCheckItem',on?{caseId:c.id,listKey:'rep',item:d.k}:{caseId:c.id,listKey:'rep',item:d.k,note:null},{btn:el,success:t(on?'fn_repUndone':'fn_repDone',{s:t('fn_rep_'+d.k)})})},
 fn_ret:()=>{const c=cur();if(!c.steps.burial.at)return fail(t('fn_c_retAfter'));openDlg(head(t('fn_retT'))+`<div class="dlg-body"><p class="t-body-m" style="margin:0 0 12px">${t('fn_retHelp')}</p><div class="form">${inp('fn_rAt',t('fn_retAt'),loc16(nowD()),'','type="datetime-local"')}</div>${citeLinks(RULE('r_ret'))}</div>${foot(`<button class="btn filled st" data-act="fn_retSave">${t('fn_save')}</button>`)}`)},
 fn_retSave:async(d,el)=>{const v=val('fn_rAt');if(!v||new Date(v)>new Date(+nowD()+6e4))return snack(t('fn_err_future'),'error');await mut('FnPermitReturned',{caseId:cur().id,at:new Date(v).toISOString()},{btn:el,close:'own',success:t('fn_retSaved')})},
 fn_deedNew:d=>deedDlg('new',d.id),
 fn_deedXfer:d=>deedDlg('xfer',d.id),
 fn_deedSave:async(d,el)=>{const {mode,ref}=st.deedRef,v={no:val('fn_dNo'),at:val('fn_dAt'),owner:val('fn_dOwner'),phone:val('fn_dPhone'),spouse:$('#fn_dSp')?val('fn_dSp'):'na',note:val('fn_dNote')},e={};
  if(!v.no)e.no=t('fn_err_deedNo');else if(st.deeds.some(x=>x.no.toLowerCase()===v.no.toLowerCase()))e.no=t('fn_err_deedDup');if(!v.owner)e.owner=t('fn_err_name');if(!v.at)e.at=t('fn_err_date');
  if(Object.keys(e).length)return deedDlg(mode,ref,e,v);
  if(mode==='new'){const p=pOf(ref);return mut('FnIssueDeed',{sectionId:p.secId,number:p.n,deedNo:v.no,ownerName:v.owner,ownerPhone:v.phone||null,issuedAt:v.at,note:v.note||null},{btn:el,close:'own',success:t('fn_deedSaved'),icon:'description'})}
  await mut('FnTransferDeed',{deedId:ref,deedNo:v.no,ownerName:v.owner,ownerPhone:v.phone||null,issuedAt:v.at,spouseConsent:v.spouse,note:v.note||null},{btn:el,close:'own',success:t('fn_deedXferSaved'),icon:'swap_horiz'})},
 fn_vLog:d=>{if(!st.staff.length)return fail(t('fn_noStaffYet'));vLogDlg(d.id)},
 fn_vHist:d=>vHistDlg(d.id),
 fn_lK:d=>{lvVals();st.lv.kind=d.v;vLogDlg(st.lvId,{},st.lv)},
 fn_lC:d=>{lvVals();st.lv.ok[d.k]=!st.lv.ok[d.k];if(!st.lv.ok[d.k])st.lv.out=true;vLogDlg(st.lvId,{},st.lv)},
 fn_lOut:(d,el)=>{lvVals();flip(st.lv,'out',el)},
 fn_vLogSave:async(d,el)=>{const v=lvVals(),vh=vOf(st.lvId),e={};if(!v.at)e.at=t('fn_err_when');else if(new Date(v.at)>new Date(+nowD()+6e4))e.at=t('fn_err_future');
  if(v.miles!==''&&!(+v.miles>=0))e.miles=t('fn_err_neg');if(v.kind!=='inspect'&&v.cost!==''&&!(+v.cost>=0))e.cost=t('fn_err_neg');if(!v.by)e.by=t('fn_err_staff');
  if(Object.keys(e).length)return vLogDlg(st.lvId,e,v);const failed=v.kind==='inspect'?VCHECK.filter(k=>!v.ok[k]):[];
  if(st.lv.out&&!vh.maint&&st.trips.some(x=>x.veh===vh.id&&!['deliv','cancel'].includes(x.status)))return vLogDlg(st.lvId,{_:t('fn_vHasTrips')},v);
  const miles=v.miles===''?null:Math.round(+v.miles);
  await mut('FnLogVehicle',{vehicleId:vh.id,kind:v.kind,at:new Date(v.at).toISOString(),miles,passed:!failed.length,failed:failed.length?failed.join(','):null,costCents:v.kind==='inspect'||v.cost===''?0:cents(v.cost),staffName:v.by,note:v.note||null,
   vehicleMiles:miles!=null&&(vh.miles==null||miles>=vh.miles)?miles:(vh.miles??null),serviceDue:v.kind==='inspect'?(vh.svc?isoDay(vh.svc):null):(v.svc||null),inMaintenance:!!st.lv.out},{btn:el,close:'own',success:t(failed.length?'fn_inspSavedBad':'fn_vLogSaved'),icon:'fact_check'})},
 fn_tCancel:async(d,el)=>{const x=st.trips.find(y=>y.id===d.id);if(!x||x.status!=='sched')return;await mut('FnCancelTrip',{tripId:x.id},{btn:el,success:t('fn_tripCancelled'),icon:'event_busy'})},
 fn_geo:(d,el)=>{const D=st.dir;D.err='';if(!canGeo()){D.err=t('fn_geoNo');return render()}el.disabled=true;
  navigator.geolocation.getCurrentPosition(p=>{D.res={p:[p.coords.latitude,p.coords.longitude],lbl:t('fn_myLoc')};D.q='';render()},()=>{D.err=t('fn_geoDenied');render()},{timeout:10000,maximumAge:600000})}
};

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
   feName:v.fe||null,feLicense:v.fel||null,feAddress:c.fe.addr||null,fdName:v.fd||null,fdLicense:v.fdl||null,rtcName:v.rn||null,rtcRelation:v.rr||null,rtcCategory:v.rc||0},{btn:el,close:'own',success:t('fn_compSaved')})},
 fn_doc:d=>{const c=cur();if(d.id==='vs11'&&c&&signed(c))return lockedWsDlg();docDlg(d.id)},
 fn_docSave:async(d,el)=>{const c=cur(),id=st.docId,f=FORMS.find(x=>x.id===id);let values=null;
  if(f.kind==='ws'){values={};const list=id==='vs11'?VS11:VS9;for(const [,k] of list){if(NOSTORE.has(k))continue;const i=$('#fn_w_'+k);if(!i)continue;const v=i.value.trim();c.v[k]=v;if(v!==prefill(c,k))values[k]=v}}
  let s_=val('fn_dSt');const list=id==='vs11'?VS11:id==='vs9'?VS9:null;
  if(list&&['cp','fd'].includes(s_)&&missing(c,list)){c.docs[id]='ip';docDlg(id);snack(t('fn_cantComplete'),'error');return}
  if(list&&s_==='ns')s_='ip';await mut(id==='vs11'?'FnSaveCertWorksheet':'FnSaveDocument',id==='vs11'?{caseId:c.id,status:s_,values}:{caseId:c.id,doc:id,status:s_,values},{btn:el,close:'own',success:t('fn_docSaved')})},
 fn_print:()=>{document.body.classList.add('fn-printing');try{window.print()}finally{setTimeout(()=>document.body.classList.remove('fn-printing'),300)}},
 fn_cust:()=>custDlg(),
 fn_custSave:async(d,el)=>{const v={at:val('fn_hAt'),from:val('fn_hFrom'),to:val('fn_hTo'),by:val('fn_hBy'),note:val('fn_hNote')},e={};
  if(!v.at)e.at=t('fn_err_when');else if(new Date(v.at)>nowD())e.at=t('fn_err_future');if(!v.from)e.from=t('fn_err_place');if(!v.to)e.to=t('fn_err_place');if(!v.by)e.by=t('fn_err_staff');
  if(Object.keys(e).length)return custDlg(e,v);const s_=sOf(v.by);
  await mut('FnAddCustody',{caseId:cur().id,at:new Date(v.at).toISOString(),fromParty:v.from,toParty:v.to,staffName:s_.n.en,note:v.note||null},{btn:el,close:'own',success:t('fn_custSaved')})},
 fn_day:d=>{st.day=+d.v;render()},
 fn_trip:()=>{if(!active().length)return fail(t('fn_needCase'));if(!st.vehicles.length||!st.staff.length)return fail(t('fn_needFleet'));tripDlg()},
 fn_tripSave:async(d,el)=>{const v=tripVals();const need=[['caseId','fn_case'],['veh','fn_vehicle'],['drv','fn_driver'],['date','fn_day'],['time','fn_time'],['from','fn_pickup'],['to','fn_dropoff']].find(([k])=>!v[k]);
  if(need)return tripDlg(t('fn_err_need',{f:t(need[1])}),v);const s_=sOf(v.drv);if(!s_.est)return tripDlg(t('fn_err_drv',{n:L(s_.n)}),v);
  const at=new Date(v.date+'T'+v.time);if(isNaN(at)||at<nowD()-36e5)return tripDlg(t('fn_err_tripPast'),v);
  const vv=vOf(v.veh);if(vv&&vv.svc&&vv.svc<at)return tripDlg(t('fn_err_svcDue',{v:L(vv.name),d:fDay(vv.svc)}),v);
  const x={id:'new',caseId:v.caseId,kind:v.kind,veh:v.veh,drv:v.drv,at,dur:+v.dur,status:'sched'};
  const cf=conflicts(x);if(cf.length){const y=cf[0];return tripDlg(t('fn_err_conf',{w:y.veh===x.veh?L(vOf(y.veh).name):L(sOf(y.drv).n),t:fTime(y.at),k:t('fn_k_'+y.kind)}),v)}
  const r=await mut('FnCreateTrip',{caseId:v.caseId,kind:v.kind,vehicleId:v.veh,driverId:v.drv,fromPlace:v.from,toPlace:v.to,startsAt:at.toISOString(),durationMin:+v.dur},{btn:el,close:'own',success:t('fn_tripSaved'),icon:'local_shipping'});
  if(r){const dd=Math.round((new Date(v.date+'T00:00')-dayStart(0))/DAY);st.day=dd>=0&&dd<=2?dd:-1;render()}},
 fn_tAdv:async(d,el)=>{const x=st.trips.find(y=>y.id===d.id),c=cOf(x.caseId);const nx=TSTEP[TSTEP.indexOf(x.status)+1];
  if(nx==='enroute'&&x.kind==='cem'&&!x.permit)return permitDlg(x.id);
  if(nx==='enroute'&&conflicts(x).some(y=>['enroute','picked'].includes(y.status)))return fail(t('fn_busyNow'));
  if(nx==='enroute')return mut('FnTripDepart',{tripId:x.id,caseId:x.caseId},{btn:el,success:t('fn_ts_enroute'),icon:'local_shipping'});
  const dv=sOf(x.drv),hold=L(dv.n)+', '+L(vOf(x.veh).name);
  await mut('FnTripHandoff',{tripId:x.id,caseId:x.caseId,status:nx,fromParty:nx==='picked'?L(x.from):hold,toParty:nx==='picked'?hold:L(x.to),staffName:dv.n.en,note:nx==='deliv'&&x.kind==='cem'&&x.permit?'Permit delivered with remains (HSC §103075)':null},{btn:el,success:t('fn_ts_'+nx),icon:'local_shipping'})},
 fn_permitOk:async(d,el)=>{const x=st.trips.find(y=>y.id===d.id),c=cOf(x.caseId);if(!c.steps.permit.at)return permitDlg(x.id,t('fn_err_noPermit'));
  await mut('FnTripPermit',{tripId:x.id,caseId:x.caseId},{btn:el,close:'own',success:t('fn_permitOn')})},
 fn_vMaint:async(d,el)=>{const v=vOf(d.id);if(!v.maint&&st.trips.some(x=>x.veh===v.id&&x.status!=='deliv'))return fail(t('fn_vHasTrips'));
  await mut('FnSetVehicleMaintenance',{vehicleId:v.id,inMaintenance:!v.maint},{btn:el,success:t(v.maint?'fn_vs_avail':'fn_vs_maint')})},
 fn_addVeh:()=>vehDlg(),
 fn_vehSave:async(d,el)=>{const v={name:val('fn_vName'),kind:val('fn_vKind'),plate:val('fn_vPlate'),cap:val('fn_vCap'),miles:val('fn_vMiles'),svc:val('fn_vSvc')},e={};
  if(!v.name)e.name=t('fn_err_name');if(!v.plate)e.plate=t('fn_err_plate');if(!(+v.cap>=1))e.cap=t('fn_err_cap');if(v.miles!==''&&!(+v.miles>=0))e.miles=t('fn_err_neg');if(Object.keys(e).length)return vehDlg(e,v);
  await mut('FnAddVehicle',{name:v.name,kind:v.kind,plate:v.plate,capacity:+v.cap,miles:v.miles===''?null:Math.round(+v.miles),serviceDue:v.svc||null},{btn:el,close:'own',success:t('fn_vehSaved'),icon:'local_shipping'})},
 fn_addStaff:()=>staffDlg(),
 fn_estT:(d,el)=>{st.estTmp=!st.estTmp;el.classList.toggle('on',st.estTmp);el.setAttribute('aria-checked',st.estTmp)},
 fn_staffSave:async(d,el)=>{const v={name:val('fn_fName'),role:val('fn_fRole'),lic:val('fn_fLic'),est:!!st.estTmp};if(!v.name)return staffDlg({name:t('fn_err_name')},v);
  await mut('FnAddStaff',{name:v.name,role:v.role,license:v.lic||null,isEstablishment:v.est},{btn:el,close:'own',success:t('fn_staffSaved'),icon:'person_add'})},
 fn_addSec:()=>secDlg(),
 fn_secSave:async(d,el)=>{const v={cem:val('fn_sCem'),addr:val('fn_sAddr'),code:val('fn_sCode'),count:val('fn_sCount')},e={};
  if(!v.cem)e.cem=t('fn_err_name');if(!v.code)e.code=t('fn_err_code');else if(st.sections.some(x=>x.code.toLowerCase()===v.code.toLowerCase()))e.code=t('fn_err_codeDup');
  if(!(+v.count>=1&&+v.count<=400&&Number.isInteger(+v.count)))e.count=t('fn_err_count');if(Object.keys(e).length)return secDlg(e,v);
  await mut('FnAddSection',{code:v.code,cemetery:v.cem,address:v.addr||null,plotCount:+v.count},{btn:el,close:'own',success:t('fn_sectionSaved'),icon:'grid_view'})},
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
 fn_team:'Ghusl team',fn_assign:'Assign',fn_noTeam:'No one assigned yet',fn_notify:'Assign',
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
 fn_c_kafan:'Kafan, containers and supplies',fn_c_transport:'Transport',fn_c_plot:'Plot',fn_c_open:'Grave opening and closing',fn_c_permit:'Permits and certificates',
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
 fn_team:'فريق الغُسل',fn_assign:'تكليف',fn_noTeam:'لم يُكلَّف أحد بعد',fn_notify:'تكليف',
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
 fn_c_kafan:'الكفن والحاويات والمستلزمات',fn_c_transport:'النقل',fn_c_plot:'القبر',fn_c_open:'حفر القبر وردمه',fn_c_permit:'التصاريح والشهادات',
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

/* ---------- wave 2 strings: [en, ar] ---------- */
const S3={
fn_odTag:['Deadline passed','فات الموعد'],fn_fcBtn:['First call','الاتصال الأول'],fn_stmtBtn:['Itemized statement','البيان المفصّل'],fn_fundBtn:['Costs and fund','التكاليف والصندوق'],
fn_costItemized:['This case has an itemized statement, so totals come from its lines. Change items there; here you set the fund share and payment.','لهذه الحالة بيان مفصّل، فالمجاميع تُحسب من بنوده. عدّل البنود هناك، وهنا تحدّد حصة الصندوق والدفع.'],
fn_c_givenAt:['Given {d}','سُلّم {d}'],fn_c_guideNo:['Not recorded in the arrangement conference','لم يُسجَّل في اجتماع الترتيبات'],fn_c_embNo:['Decision not recorded yet','لم يُسجَّل القرار بعد'],
fn_c_retAfter:['Due within 10 days after burial','يُستحق خلال 10 أيام بعد الدفن'],fn_c_repOpen:['{n} repatriation items open','{n} بنود نقل مفتوحة'],fn_c_repDone:['Repatriation checklist complete','اكتملت قائمة النقل'],
fn_keyDates:['Key dates','المواعيد الرئيسية'],fn_notDue:['Not yet due','لم يحن موعده'],fn_c_other:['Services and other items','الخدمات وبنود أخرى'],
fn_due_med:['Medical certification (15 hours)','التصديق الطبي (15 ساعة)'],fn_due_reg:['Death registration (8 days)','تسجيل الوفاة (8 أيام)'],fn_due_perm:['Disposition permit','تصريح التصرّف في الجثمان'],fn_due_ret:['Permit returned to registrar (10 days after burial)','إعادة التصريح إلى المسجّل (10 أيام بعد الدفن)'],
fn_tCancelB:['Cancel trip','إلغاء الرحلة'],fn_noTripsLater:['No trips after these days','لا رحلات بعد هذه الأيام'],fn_vLogBtn:['Log check','تسجيل فحص'],fn_vHistBtn:['History','السجل'],fn_later:['Later','لاحقًا'],fn_minN:['{n} min','{n} دقيقة'],
fn_useLoc:['Use my location','استخدام موقعي'],fn_myLoc:['your location','موقعك'],fn_geoNo:['Location is not available here. Enter a ZIP code or a city instead.','الموقع غير متاح هنا. أدخل رمزًا بريديًا أو مدينة بدلًا منه.'],fn_geoDenied:['Could not get your location. Enter a ZIP code or a city instead.','تعذّر تحديد موقعك. أدخل رمزًا بريديًا أو مدينة بدلًا منه.'],
fn_err_tripPast:['Choose a date and time that has not passed.','اختر تاريخًا ووقتًا لم يمضيا.'],fn_err_svcDue:['{v} is due for service on {d}, before this trip. Log the service first or choose another vehicle.','موعد صيانة {v} هو {d}، أي قبل هذه الرحلة. سجّل الصيانة أولًا أو اختر مركبة أخرى.'],
fn_tripCancelled:['Trip cancelled','أُلغيت الرحلة'],
/* prices */
fn_prices:['Prices','الأسعار'],fn_priceAdd:['Add price','إضافة سعر'],fn_priceEdit:['Edit price','تعديل السعر'],fn_priceSaved:['Price saved','حُفظ السعر'],
fn_telNote:['Phone inquiries: read prices from this list. Do not ask for the caller\'s name or number first (16 CFR §453.2(b)(1)).','الاستفسارات الهاتفية: اقرأ الأسعار من هذه القائمة، ولا تطلب اسم المتصل أو رقمه أولًا (16 CFR §453.2(b)(1)).'],
fn_gplNoInfo:['Price list header not set','لم تُحدَّد ترويسة قائمة الأسعار'],fn_gplNoInfoSub:['Add the provider name, address, phone and effective date required on the General Price List.','أضف اسم مقدّم الخدمة وعنوانه وهاتفه وتاريخ السريان المطلوبة في قائمة الأسعار العامة.'],fn_gplAsk:['A manager needs to set the price list header.','يحتاج مدير إلى تحديد ترويسة قائمة الأسعار.'],
fn_gplEff:['Effective {d}','سارية من {d}'],fn_gplPrint:['Print General Price List','طباعة قائمة الأسعار العامة'],fn_noPrices:['No prices yet','لا توجد أسعار بعد'],
fn_noPricesSub:['Add each service and item you offer. The FTC Funeral Rule requires a General Price List for families.','أضف كل خدمة وسلعة تقدّمها. تشترط قاعدة الجنائز الفيدرالية قائمة أسعار عامة للعائلات.'],fn_noPricesAsk:['A manager needs to add the price list.','يحتاج مدير إلى إضافة قائمة الأسعار.'],
fn_inactive:['Not offered','غير متاح'],fn_gplItems:['Services and merchandise','الخدمات والسلع'],fn_noneYet:['None yet.','لا شيء بعد.'],fn_cashItems:['Cash advance items','المبالغ المدفوعة للغير'],
fn_cashNote:['Fees the funeral home pays to others for the family, such as cemetery and county charges. Shown on the statement, not on the General Price List.','رسوم تدفعها دار الجنائز لجهات أخرى نيابةً عن العائلة، مثل رسوم المقبرة والمقاطعة. تظهر في البيان لا في قائمة الأسعار العامة.'],
fn_pcCode:['Price list item','بند قائمة الأسعار'],fn_pcName:['Name shown to families','الاسم الظاهر للعائلات'],fn_pcPrice:['Price ($)','السعر (دولار)'],fn_pcUnit:['Charged','طريقة الاحتساب'],fn_pcDescr:['Description (optional)','الوصف (اختياري)'],fn_pcDescrHelp:['What is included, for example the miles covered','ما يشمله البند، مثل عدد الأميال المشمولة'],
fn_pcActive:['Offered','متاح'],fn_pcActiveHelp:['Items not offered are kept for old statements but left off the printed list.','البنود غير المتاحة تبقى للبيانات السابقة ولا تظهر في القائمة المطبوعة.'],
fn_unit_flat:['',''],fn_unit_mile:['per mile','لكل ميل'],fn_unit_hour:['per hour','لكل ساعة'],fn_unitL_flat:['Flat fee','مبلغ ثابت'],fn_unitL_mile:['Per mile','لكل ميل'],fn_unitL_hour:['Per hour','لكل ساعة'],
fn_pc_fwd:['Forwarding remains to another funeral home','إرسال الجثمان إلى دار جنائز أخرى'],fn_pc_recv:['Receiving remains from another funeral home','استقبال الجثمان من دار جنائز أخرى'],fn_pc_immed:['Immediate burial','الدفن الفوري'],fn_pc_transfer:['Transfer of remains to the funeral home','نقل الجثمان إلى دار الجنائز'],
fn_pc_embalm:['Embalming','التحنيط'],fn_pc_prep:['Other preparation of the body','تجهيز آخر للجثمان'],fn_pc_view:['Facilities and staff for viewing','المرافق والموظفون للمشاهدة'],fn_pc_facil:['Facilities and staff for funeral ceremony','المرافق والموظفون لمراسم الجنازة'],
fn_pc_memorial:['Facilities and staff for memorial service','المرافق والموظفون لمراسم التأبين'],fn_pc_grave:['Equipment and staff for graveside service','المعدات والموظفون عند القبر'],fn_pc_hearse:['Hearse','عربة الجنائز'],fn_pc_limo:['Limousine','سيارة العائلة'],
fn_pc_merch:['Shroud, casket or alternative container','الكفن أو التابوت أو الحاوية البديلة'],fn_pc_obc:['Outer burial container (grave liner or vault)','الحاوية الخارجية (بطانة القبر أو القبو)'],fn_pc_basic:['Basic services of funeral director and staff','الخدمات الأساسية لمدير الجنائز والموظفين'],fn_pc_other:['Other masjid item','بند آخر للمسجد'],
fn_pc_cplot:['Cash advance: cemetery plot','دفعة للغير: قطعة القبر'],fn_pc_copen:['Cash advance: grave opening and closing','دفعة للغير: حفر القبر وردمه'],fn_pc_cpermit:['Cash advance: permit and certified copies','دفعة للغير: التصريح والنسخ المصدّقة'],fn_pc_cother:['Cash advance: other','دفعة للغير: أخرى'],
fn_gplInfoT:['Price list header','ترويسة قائمة الأسعار'],fn_gplInfoHelp:['Printed at the top of the General Price List (16 CFR §453.2(b)(4)(i)(C)).','تُطبع أعلى قائمة الأسعار العامة (16 CFR §453.2(b)(4)(i)(C)).'],fn_giName:['Funeral provider name','اسم مقدّم خدمات الجنائز'],fn_giAddr:['Address','العنوان'],fn_giEff:['Effective date','تاريخ السريان'],fn_gplSaved:['Price list header saved','حُفظت ترويسة قائمة الأسعار'],
fn_gplPreneed:['You are entitled to a copy of any signed, paid preneed agreement we hold for the deceased, before any contract is drafted (B&P §7685(a)(2); confirm wording with 16 CCR §1258.4).','يحق لك الحصول على نسخة من أي اتفاقية مسبقة موقّعة ومدفوعة لدينا للمتوفى قبل إعداد أي عقد (المادة 7685(a)(2)؛ تحقّق من الصيغة في 16 CCR §1258.4).'],
fn_gplPrintNote:['The federal disclosures above are printed in English as published by the FTC. Check this list with your licensed funeral director before use.','الإفصاحات الفيدرالية أعلاه مطبوعة بالإنجليزية كما نشرتها هيئة التجارة الفيدرالية. راجع القائمة مع مدير الجنائز المرخّص قبل استخدامها.'],
/* statement */
fn_stmtT:['Itemized statement','البيان المفصّل'],fn_stmtNoPrices:['Add prices on the Prices tab to pick items here. You can still add cash advance items.','أضف الأسعار في تبويب الأسعار لاختيار البنود هنا. ويمكنك إضافة المبالغ المدفوعة للغير.'],fn_stmtNoPricesAsk:['A manager needs to add prices first. You can still add cash advance items.','يحتاج مدير إلى إضافة الأسعار أولًا. ويمكنك إضافة المبالغ المدفوعة للغير.'],
fn_cashAdv:['Cash advance','دفعة للغير'],fn_remove:['Remove','إزالة'],fn_stmtEmpty:['No items yet. Add what the family chose.','لا بنود بعد. أضف ما اختارته العائلة.'],fn_lnPick:['Item from the price list','بند من قائمة الأسعار'],fn_qty:['Qty','الكمية'],fn_add:['Add','إضافة'],
fn_caName:['Cash advance item','دفعة للغير'],fn_caHelp:['For example: cemetery opening fee, death certificate copies','مثال: رسوم حفر القبر، نسخ شهادة الوفاة'],fn_ds_given:['Given to family','سُلّم للعائلة'],
fn_gsSel:['Goods and services selected','السلع والخدمات المختارة'],fn_subGs:['Subtotal','المجموع الفرعي'],fn_subCash:['Cash advance subtotal','مجموع المدفوع للغير'],fn_reqExplain:['Reason for any item required by law, a cemetery or a crematory','سبب أي بند يفرضه القانون أو المقبرة'],
fn_err_pick:['Choose an item from the price list.','اختر بندًا من قائمة الأسعار.'],fn_err_qty:['Enter a quantity from 1 to 999.','أدخل كمية من 1 إلى 999.'],fn_err_caName:['Enter what the cash advance is for.','اكتب الغرض من الدفعة.'],fn_err_price:['Enter a price of 0 or more.','أدخل سعرًا يساوي 0 أو أكثر.'],fn_stmtSaved:['Statement saved','حُفظ البيان'],
/* first call */
fn_fcT:['First call','الاتصال الأول'],fn_fcEditT:['Edit first call','تعديل الاتصال الأول'],fn_fcFrom:['From {n} ({r})','من {n} ({r})'],fn_fcAddr:['Pickup address or facility','عنوان الاستلام أو المنشأة'],fn_fcAddrHelp:['Include the room or floor if known','اذكر الغرفة أو الطابق إن عُرف'],fn_fcReady:['Ready for pickup','جاهز للاستلام'],
fn_fcHospice:['Hospice','رعاية تلطيفية'],fn_fcStairs:['Stairs','درج'],fn_lbs:['about {n} lb','نحو {n} رطل'],fn_fcPriceTag:['Asked about prices','سأل عن الأسعار'],fn_fcNone:['No first call recorded.','لم يُسجَّل اتصال أول.'],fn_fcRecord:['Record','تسجيل'],
fn_say:['Say:','قل:'],fn_fcPriceRule:['If the caller only wants prices, read them from the General Price List. Do not ask for a name or number first (16 CFR §453.2(b)(1)).','إن كان المتصل يريد الأسعار فقط فاقرأها من قائمة الأسعار العامة، ولا تطلب اسمه أو رقمه أولًا (16 CFR §453.2(b)(1)).'],
fn_fcS1:['"Assalamu alaikum, {org} funeral services. I am sorry for your loss. May I have your name and a number in case we are cut off?"','«السلام عليكم، خدمات الجنائز في {org}. أحسن الله عزاءكم. هل لي باسمك ورقم للتواصل إن انقطع الاتصال؟»'],
fn_fcCaller:['Caller name','اسم المتصل'],fn_fcPriceQ:['Caller asked about prices','سأل المتصل عن الأسعار'],fn_fcPriceHelp:['Prices were read from the General Price List','قُرئت الأسعار من قائمة الأسعار العامة'],
fn_fcS2:['"Please tell me the full name of the deceased, and when and where they passed away."','«أخبرني من فضلك بالاسم الكامل للمتوفى، ومتى وأين توفي.»'],fn_tod:['Time of death','وقت الوفاة'],fn_todHelp:['Leave empty if not known','اتركه فارغًا إن لم يُعرف'],
fn_fcS3:['"Has a doctor, hospice nurse or the coroner pronounced the death? Has the hospital or facility released the deceased?"','«هل أعلن طبيب أو ممرض الرعاية التلطيفية أو الطبيب الشرعي الوفاة؟ وهل أفرج المستشفى أو المنشأة عن المتوفى؟»'],
fn_fcPron:['Pronounced by','أعلن الوفاة'],fn_fcPronHelp:['Name and role, for example: Dr. Lee, attending physician','الاسم والصفة، مثال: د. لي، الطبيب المعالج'],fn_fcHospiceQ:['Under hospice care','تحت الرعاية التلطيفية'],
fn_fcS4:['"Where should our team pick up the deceased, and who is the contact there?"','«من أين يستلم فريقنا المتوفى، ومن الشخص المسؤول هناك؟»'],fn_fcFcon:['Contact at the facility','المسؤول في المنشأة'],fn_fcFph:['Facility phone','هاتف المنشأة'],
fn_fcLbs:['Approximate weight (lb)','الوزن التقريبي (رطل)'],fn_fcLbsHelp:['So we send enough staff','لإرسال عدد كافٍ من الموظفين'],fn_fcStairsQ:['Stairs or tight access at pickup','درج أو مدخل ضيق عند الاستلام'],
fn_fcS5:['"Our team will call you back to arrange the ghusl and janazah and to meet the family. May Allah grant them patience."','«سيتصل بك فريقنا لترتيب الغُسل والجنازة ولقاء العائلة. ربط الله على قلوبكم.»'],
fn_fcBy:['Call taken by','استقبل الاتصال'],fn_fcAt:['Call received','وقت الاتصال'],fn_fcOpen:['Open case','فتح الحالة'],fn_err_lbs:['Enter a weight from 1 to 1499, or leave it empty.','أدخل وزنًا من 1 إلى 1499 أو اتركه فارغًا.'],
fn_fcSaved:['First call saved','حُفظ الاتصال الأول'],fn_fcOpened:['Case opened from the first call. Next: release and pickup.','فُتحت الحالة من الاتصال الأول. التالي: الإفراج والاستلام.'],
/* arrangement */
fn_arrT:['Arrangement conference','اجتماع الترتيبات'],fn_arrGplYes:['Price list given','سُلّمت قائمة الأسعار'],fn_arrGplNo:['Price list not given','لم تُسلَّم قائمة الأسعار'],fn_arrGuideYes:['Consumer Guide given','سُلّم دليل المستهلك'],fn_arrGuideNo:['Consumer Guide not given','لم يُسلَّم دليل المستهلك'],
fn_arrNone:['Meet the family to record their choices.','التقِ العائلة لتسجيل اختياراتها.'],fn_arrStart:['Start','بدء'],fn_arrHelp:['Fill this in while meeting the family. Hand over the price list first, before talking about choices or prices.','املأ هذا أثناء لقاء العائلة. سلّم قائمة الأسعار أولًا قبل الحديث عن الاختيارات أو الأسعار.'],
fn_arrAt:['Meeting date and time','تاريخ الاجتماع ووقته'],fn_arrWho:['Family present','الحاضرون من العائلة'],fn_arrWhoHelp:['Names and relationship','الأسماء وصلة القرابة'],fn_arrStart1:['At the start','في البداية'],
fn_arrGplQ:['General Price List handed to the family','سُلّمت قائمة الأسعار العامة للعائلة'],fn_arrGplHelp:['Required when talk of prices or arrangements begins (16 CFR §453.2(b)(4))','مطلوبة عند بدء الحديث عن الأسعار أو الترتيبات (16 CFR §453.2(b)(4))'],
fn_arrGuideQ:['Bureau Consumer Guide handed to the family','سُلّم دليل المستهلك الصادر عن المكتب للعائلة'],fn_arrGuideHelp:['Before drafting the contract (B&P §7685.5(c))','قبل إعداد العقد (المادة 7685.5(c))'],fn_arrChoices:['Family choices','اختيارات العائلة'],
fn_arrEmb:['Embalming','التحنيط'],fn_arrEmbHelp:['Not required by California law. Record the decision on the signed authorization (16 CCR §1214).','غير مطلوب في قانون كاليفورنيا. سجّل القرار في التفويض الموقّع (16 CCR §1214).'],
fn_emb_unknown:['Embalming: not decided','التحنيط: لم يُقرَّر'],fn_emb_declined:['Embalming declined','رُفض التحنيط'],fn_emb_approved:['Embalming approved','وُوفق على التحنيط'],
fn_arrView:['Viewing','المشاهدة'],fn_view_none:['No viewing','بلا مشاهدة'],fn_view_family:['Family only, after ghusl','للعائلة فقط بعد الغُسل'],fn_arrBox:['Burial in','الدفن في'],fn_box2_shroud:['Shroud only','الكفن فقط'],fn_box2_alt:['Shroud with alternative container','الكفن مع حاوية بديلة'],fn_box2_casket:['Casket','تابوت'],
fn_arrPay:['Payment','الدفع'],fn_pay_family:['Family pays','تدفع العائلة'],fn_pay_fund:['Funeral fund','صندوق الجنائز'],fn_pay_mixed:['Family and fund','العائلة والصندوق'],fn_arrAnn:['Family agrees to a public janazah announcement','توافق العائلة على إعلان الجنازة للعموم'],
fn_arrNotes:['Notes','ملاحظات'],fn_arrNotesHelp:['Wishes, wasiyyah instructions, relatives traveling','الرغبات، ووصية المتوفى، والأقارب القادمون من سفر'],fn_arrSaved:['Arrangement conference saved','حُفظ اجتماع الترتيبات'],
/* destination and repatriation */
fn_destT:['Destination','الوجهة'],fn_dest_local:['Burial in California','الدفن في كاليفورنيا'],fn_dest_oos:['Another US state','ولاية أمريكية أخرى'],fn_dest_intl:['Overseas','خارج الولايات المتحدة'],fn_destS_local:['California','كاليفورنيا'],fn_destS_oos:['Other state','ولاية أخرى'],fn_destS_intl:['Overseas','الخارج'],
fn_dest_localHelp:['The deceased will be buried in California. Choose another option to open the repatriation checklist.','سيُدفن المتوفى في كاليفورنيا. اختر خيارًا آخر لفتح قائمة النقل.'],fn_dCountry:['Country','البلد'],fn_dState:['State','الولاية'],fn_dRecv:['Receiving funeral home or cemetery','دار الجنائز أو المقبرة المستقبِلة'],
fn_dCons:['Consulate','القنصلية'],fn_dConsHelp:['Name and phone of the consulate handling the case','اسم القنصلية التي تتولى الحالة وهاتفها'],fn_dAir:['Airline (cargo)','شركة الطيران (الشحن)'],fn_dFlt:['Flight or air waybill','رقم الرحلة أو بوليصة الشحن'],
fn_destNoDetails:['No contacts recorded yet','لم تُسجَّل جهات اتصال بعد'],fn_err_country:['Enter the country.','أدخل البلد.'],fn_err_state:['Enter the state.','أدخل الولاية.'],fn_destSaved:['Destination saved','حُفظت الوجهة'],
fn_ct_rep:['Repatriation','النقل'],fn_repT:['Repatriation checklist','قائمة نقل الجثمان'],fn_repDone:['Done: {s}','أُنجز: {s}'],fn_repUndone:['Marked not done: {s}','أُعيد إلى غير منجز: {s}'],
fn_rep_receiver:['Receiving funeral home or cemetery confirmed','تأكيد دار الجنائز أو المقبرة المستقبِلة'],fn_repH_receiver:['Confirm they accept the remains and shroud burial','تأكّد أنهم يستقبلون الجثمان ويقبلون الدفن بالكفن'],
fn_rep_certs:['Certified death certificate copies ordered','طلب نسخ مصدّقة من شهادة الوفاة'],fn_repH_certs:['Ask the destination how many copies it needs','اسأل جهة الوصول عن عدد النسخ المطلوبة'],
fn_rep_permit:['Disposition permit issued for this destination','إصدار تصريح التصرّف لهذه الوجهة'],fn_repH_permit:['The permit travels with the remains (HSC §103075)','يرافق التصريحُ الجثمانَ (المادة 103075)'],
fn_rep_airline:['Airline cargo booking confirmed','تأكيد حجز الشحن الجوي'],fn_repH_airline:['Ask the airline cargo desk for its paperwork and container rules','اسأل قسم الشحن عن المستندات وشروط الحاوية'],
fn_rep_container:['Container meets airline and destination rules','الحاوية مطابقة لشروط الطيران وجهة الوصول'],fn_repH_container:['Often a leakproof or sealed container; confirm in writing','غالبًا حاوية مانعة للتسرب أو محكمة الإغلاق؛ تأكّد كتابيًا'],
fn_rep_consulate:['Consulate contacted and document list received','التواصل مع القنصلية واستلام قائمة المستندات'],fn_repH_consulate:['Requirements vary by country (7 FAM 259.4)','تختلف المتطلبات من بلد لآخر (7 FAM 259.4)'],
fn_rep_translate:['Documents translated or authenticated as required','ترجمة المستندات أو توثيقها حسب المطلوب'],fn_repH_translate:['Only what the consulate asks for, for example an apostille','ما تطلبه القنصلية فقط، مثل التصديق (أبوستيل)'],
fn_rep_noncom:['Non-communicable disease letter, if required','إفادة بعدم وجود مرض معدٍ، إن طُلبت'],fn_repH_noncom:['Usually from the attending physician','تصدر عادةً من الطبيب المعالج'],
fn_rep_transit:['Transit or export permit, if required','تصريح عبور أو تصدير، إن طُلب'],fn_repH_transit:['Ask the consulate whether one is needed','اسأل القنصلية إن كان مطلوبًا'],
fn_rep_embalm:['Embalming requirement checked','التحقق من اشتراط التحنيط'],fn_repH_embalm:['Ask the airline and the destination. If they require it, ask a scholar before deciding.','اسأل شركة الطيران وجهة الوصول. وإن اشترطوه فاسأل عالمًا قبل القرار.'],
fn_rep_escort:['Family travel arranged','ترتيب سفر العائلة'],fn_repH_escort:['Optional: who travels with the deceased','اختياري: من يرافق المتوفى'],
fn_askScholar:['Ask a scholar','اسأل عالمًا'],fn_faqihT:['Questions for a scholar','أسئلة لأهل العلم'],fn_faqihIntro:['These depend on a scholar\'s ruling. The app does not decide them. Ask your imam or a faqih and record the answer in the case notes.','هذه مسائل تحتاج إلى فتوى، ولا يقرّرها التطبيق. اسأل إمامك أو فقيهًا وسجّل الجواب في ملاحظات الحالة.'],
fn_fq1:['If the airline or destination country requires embalming, is it permitted out of necessity?','إذا اشترطت شركة الطيران أو بلد الوصول التحنيط، فهل يجوز للضرورة؟'],fn_fq2:['Is delaying burial to move the deceased overseas permitted, compared with prompt burial here?','هل يجوز تأخير الدفن لنقل المتوفى إلى الخارج مقارنةً بالتعجيل بدفنه هنا؟'],fn_fq3:['If a sealed metal container is required for the flight, may the deceased be buried in it, or must the shroud alone be used at the destination?','إذا اشتُرطت حاوية معدنية محكمة للرحلة، فهل يُدفن فيها أم يُدفن بالكفن وحده عند الوصول؟'],
fn_retT:['Permit returned to registrar','إعادة التصريح إلى المسجّل'],fn_retHelp:['Record when the endorsed permit went back to the local registrar. Usually the cemetery does this; if no one is in charge there, the funeral director does.','سجّل وقت إعادة التصريح المؤشَّر عليه إلى المسجّل المحلي. تتولى المقبرة ذلك عادةً، وإن لم يوجد مسؤول فيها فمدير الجنائز.'],fn_retAt:['Returned on','تاريخ الإعادة'],fn_retSaved:['Permit return recorded','سُجّلت إعادة التصريح'],
/* deeds */
fn_deedT:['Deed (interment right)','سند حق الدفن'],fn_deedsT:['Deeds','سندات القبور'],fn_deedsNone:['No deeds recorded yet. Open a plot to issue one.','لم تُسجَّل سندات بعد. افتح قبرًا لإصدار سند.'],fn_deedNo:['Deed {n}','سند {n}'],fn_deedFrom:['from deed {n}','منقول من السند {n}'],fn_deedNone:['No deed for this plot.','لا يوجد سند لهذا القبر.'],
fn_deedNew:['Issue deed','إصدار سند'],fn_deedXfer:['Transfer','نقل الملكية'],fn_deedXferFrom:['Transfer from {o} (deed {n}). The old deed is kept as history.','نقل من {o} (السند {n}). يبقى السند القديم في السجل.'],fn_deedNoL:['Deed number','رقم السند'],fn_deedAt:['Date issued','تاريخ الإصدار'],
fn_deedOwner:['Owner name','اسم المالك'],fn_deedNewOwner:['New owner name','اسم المالك الجديد'],fn_spouseQ:['Spouse\'s right (HSC §8602)','حق الزوج (المادة 8602)'],fn_spouseNa:['No spouse holds a right in this plot','لا يملك زوج حقًا في هذا القبر'],fn_spouseYes:['Spouse\'s written consent received','استُلمت موافقة الزوج المكتوبة'],
fn_dst_active:['Active','ساري'],fn_dst_transferred:['Transferred','منقول'],fn_err_deedNo:['Enter the deed number.','أدخل رقم السند.'],fn_err_deedDup:['This deed number is already used.','رقم السند مستخدم من قبل.'],fn_err_date:['Enter the date.','أدخل التاريخ.'],fn_err_addr:['Enter the address.','أدخل العنوان.'],
fn_deedSaved:['Deed issued','صدر السند'],fn_deedXferSaved:['Deed transferred','نُقلت ملكية السند'],
/* fleet log */
fn_inspOk:['Checked {d}','فُحصت {d}'],fn_inspBad:['Failed check {d}','لم تجتز الفحص {d}'],fn_inspNone:['No check logged','لا يوجد فحص مسجّل'],fn_svcOver:['Service overdue','الصيانة متأخرة'],
fn_vLogT:['Vehicle check','فحص المركبة'],fn_vLogKind:['Type','النوع'],fn_lk_inspect:['Pre-trip check','فحص ما قبل الرحلة'],fn_lk_service:['Service','صيانة دورية'],fn_lk_repair:['Repair','إصلاح'],fn_vMilesNow:['Odometer (mi)','عدّاد المسافة (ميل)'],
fn_inspHelp:['Untick anything that is not right.','أزل العلامة عن أي بند غير سليم.'],fn_vc_lights:['Lights and signals work','الأضواء والإشارات تعمل'],fn_vc_tires:['Tires look safe','الإطارات سليمة'],fn_vc_brakes:['Brakes feel normal','المكابح طبيعية'],fn_vc_fluids:['No leaks; fuel enough for the trip','لا تسرّب، والوقود كافٍ للرحلة'],
fn_vc_cot:['Cot and locks secure','النقالة وأقفالها مثبتة'],fn_vc_clean:['Compartment clean and sanitized','المقصورة نظيفة ومعقّمة'],fn_vc_docs:['Registration and insurance on board','التسجيل والتأمين في المركبة'],
fn_inspFailNote:['A failed item takes the vehicle out of service until it is fixed.','أي بند غير سليم يُخرج المركبة من الخدمة حتى يُصلح.'],fn_lCost:['Cost ($)','التكلفة (دولار)'],fn_lOut:['Out of service','خارج الخدمة'],fn_lOutHelp:['It cannot be booked for trips','لا يمكن حجزها لرحلات'],
fn_vHistT:['Vehicle history','سجل المركبة'],fn_failed:['Failed','لم تجتز'],fn_vHistNone:['No checks or service logged yet.','لا فحوص أو صيانة مسجّلة بعد.'],fn_vLogSaved:['Saved to the vehicle history','حُفظ في سجل المركبة'],fn_inspSavedBad:['Check saved. The vehicle is out of service.','حُفظ الفحص. المركبة خارج الخدمة.'],
fn_needManage:['You need Manage access for this.','تحتاج صلاحية الإدارة لهذا.'],fn_close:['Close','إغلاق']
};
const EN3={},AR3={};for(const k in S3){EN3[k]=S3[k][0];AR3[k]=S3[k][1]}

/* ================= wave 3: guided flows, get-started checklist, workflows and files =================
   Case flow modeled on Passare (first call → arrangement conference → paperwork → disposition) and on the
   FTC Funeral Rule order (price list before choices, itemized statement at the end). */
const F=MH.field,V=MH.val;
const sw=(id,on,label,help='')=>`<div class="switch-row"><div><div class="t-body-l">${esc(label)}</div>${help?`<div class="t-body-s muted">${esc(help)}</div>`:''}</div><button type="button" id="${id}" class="switch ${on?'on':''}" role="switch" aria-checked="${!!on}" aria-label="${esc(label)}" data-act="fn_sw"></button></div>`;
const seg=(id,label,opts,v)=>`<div><div class="seg full" role="radiogroup" aria-label="${esc(label)}">${opts.map(([x,l])=>`<button type="button" class="st ${v===x?'on':''}" role="radio" aria-checked="${v===x}" data-act="fn_seg" data-id="${id}" data-v="${x}">${ms('check','fn-segck')}${esc(l)}</button>`).join('')}</div><input type="hidden" id="${id}" value="${esc(v)}"></div>`;
const say=(n,txt)=>`<div class="fn-say"><span class="fn-sayn num">${n}</span><div class="t-body-m"><b>${t('fn_say')}</b> ${esc(txt)}</div></div>`;
const yn=b=>t(b?'fn_wYes':'fn_wNo');
const optL=(opts,v)=>{const o=opts.find(x=>String(x[0])===String(v));return o?esc(o[1]):''};
const E=x=>esc(x||'');
const PT=()=>['hosp','home','care','other'].map(x=>[x,t('fn_pt_'+x)]);
const COR=()=>[['unknown',t('fn_c_corUnk')],['no',t('fn_c_corNo')],['yes',t('fn_c_corRep')]];
const RELS=()=>['pending','released','coroner'].map(x=>[x,t('fn_rel_'+x)]);
const RTC=()=>[[0,t('fn_choose')],...[1,2,3,4,5,6,7,8,9].map(i=>[i,i+'. '+t('fn_rtc'+i)])];
const ruleHelp=id=>{const r=RULE(id);return r?L(r.t)+' · '+r.cite:''};
const future=v=>v&&new Date(v)>new Date(+nowD()+6e4);

/* --- 1. First call: the on-call script as a guided intake that opens the case --- */
function fcWizard(){return MH.wizard({id:'funeral.fc',title:t('fn_fcT'),finishLabel:t('fn_fcOpen'),
 initial:{cn:'',cp:'',cr:'',price:false,name:'',g:'m',dob:'',fac:'',dod:isoDay(nowD()),tod:'',age:'',pt:'hosp',place:'',pron:'',hospice:false,cor:'unknown',rel:'pending',addr:'',fcon:'',fph:'',ready:'',lbs:'',stairs:false,notes:'',by:st.lastBy||'',at:loc16(nowD())},
 steps:[
 {id:'caller',title:t('fn_wsKin'),sub:t('fn_fcPriceRule'),
  render:(v,e)=>(W5.pol?`<div class="phone-note">${ms('policy')}<div class="t-body-m"><b>${t('fn_polT')}</b> ${esc(W5.pol)}</div></div>`:'')+say(1,t('fn_fcS1',{org:orgName()}))+F({id:'fn_wCn',label:t('fn_fcCaller'),value:v.cn,err:e.cn,autofocus:true,attrs:'autocomplete="off" list="fn_kinList"'})+`<datalist id="fn_kinList">${pastKin().map(k=>`<option value="${esc(k.name)}">`).join('')}</datalist>`
   +`<div class="row2">${F({id:'fn_wCp',label:t('fn_phone'),kind:'tel',value:v.cp,err:e.cp,dir:'ltr',help:t('fn_wPhoneHelp')})}${F({id:'fn_wCr',label:t('fn_relation'),kind:'select',options:kinOpts(v.cr),value:v.cr,err:e.cr})}</div>`
   +sw('fn_wPrice',v.price,t('fn_fcPriceQ'),t('fn_fcPriceHelp')),
  read:()=>({cn:V('fn_wCn'),cp:V('fn_wCp'),cr:V('fn_wCr'),price:V('fn_wPrice')}),
  validate:v=>{const e={};if(!v.cn)e.cn=t('fn_err_name');if(!v.cr)e.cr=t('fn_e_rel');if(digits(v.cp)<10)e.cp=t('fn_err_phone');return e},
  summary:v=>[[t('fn_fcCaller'),E(v.cn)+(v.cr?' · '+E(v.cr):'')],[t('fn_phone'),`<span dir="ltr">${E(v.cp)}</span>`],[t('fn_fcPriceQ'),yn(v.price)]]},
 {id:'dec',title:t('fn_wsDeceased'),sub:t('fn_wsDeceasedSub'),
  render:(v,e)=>say(2,t('fn_fcS2'))+F({id:'fn_wName',label:t('fn_fullName'),value:v.name,err:e.name,autofocus:true,attrs:'autocomplete="off"'})
   +seg('fn_wG',t('fn_gender'),[['m',t('fn_male')],['f',t('fn_female')]],v.g)
   +`<div class="row2">${F({id:'fn_wDod',label:t('fn_dod'),kind:'date',value:v.dod,err:e.dod,attrs:`max="${isoDay(nowD())}"`})}${F({id:'fn_wTod',label:t('fn_tod'),kind:'time',value:v.tod,help:t('fn_todHelp'),optional:true})}</div>
   <div class="row2">${F({id:'fn_wDob',label:t('fn_dob'),kind:'date',value:v.dob,optional:true,attrs:`max="${isoDay(nowD())}"`})}${F({id:'fn_wAge',label:t('fn_age'),kind:'number',value:v.age,err:e.age,optional:true,help:t('fn_dobAge'),attrs:'min="0" max="120" inputmode="numeric"'})}</div>`
   +F({id:'fn_wFac',label:t('fn_wFac'),kind:'select',options:[['',t('fn_choose')],...facByUse().map(f=>[f.id,f.name])],value:v.fac,optional:true,help:t('fn_wFacHelp')})
   +`<div class="t-label-l muted">${t('fn_ssOr')}</div>`+ssBox('wz')+`<input type="hidden" id="fn_wSAddr" value="${esc(v.sAddr||'')}"><input type="hidden" id="fn_wSPh" value="${esc(v.sPh||'')}">`+`<div class="row2">${F({id:'fn_wPt',label:t('fn_placeType'),kind:'select',options:PT(),value:v.pt})}${F({id:'fn_wPlace',label:t('fn_placeName'),value:v.place,optional:true})}</div>`,
  read:()=>{const r={name:V('fn_wName'),g:V('fn_wG')||'m',dob:V('fn_wDob'),fac:V('fn_wFac'),sAddr:V('fn_wSAddr')||'',sPh:V('fn_wSPh')||'',dod:V('fn_wDod'),tod:V('fn_wTod'),age:V('fn_wAge'),pt:V('fn_wPt'),place:V('fn_wPlace')};const a=ageFrom(r.dob,r.dod);if(a)r.age=a;const f=facOf(r.fac);if(f&&!r.place)r.place=f.name;return r},
  validate:v=>{const e={};if(!v.name)e.name=t('fn_err_name');if(v.dob&&v.dod&&v.dob>v.dod)e.dob=t('fn_err_date');if(v.age!==''&&(!(+v.age>=0&&+v.age<=120)||!Number.isInteger(+v.age)))e.age=t('fn_err_age');if(!v.dod||v.dod>isoDay(nowD()))e.dod=t('fn_err_dod');return e},
  summary:v=>[[t('fn_fullName'),E(v.name)],[t('fn_gender'),t(v.g==='f'?'fn_female':'fn_male')+' · '+esc(teamName(v.g))],[t('fn_dod'),E(v.dod)+(v.tod?' '+E(v.tod):'')],[t('fn_dob'),E(v.dob)],[t('fn_age'),E(v.age)],[t('fn_placeType'),optL(PT(),v.pt)+(v.place?' · '+E(v.place):'')]]},
 {id:'rel',title:t('fn_wsRelease'),sub:t('fn_wsReleaseSub'),
  render:v=>say(3,t('fn_fcS3'))+F({id:'fn_wPron',label:t('fn_fcPron'),value:v.pron,help:t('fn_fcPronHelp'),optional:true})+sw('fn_wHospice',v.hospice,t('fn_fcHospiceQ'))
   +F({id:'fn_wCor',label:t('fn_corQ'),kind:'select',options:COR(),value:v.cor,help:ruleHelp('r_cor')})+F({id:'fn_wRel',label:t('fn_relLbl'),kind:'select',options:RELS(),value:v.rel,help:t('fn_wRelHelp')}),
  read:()=>({pron:V('fn_wPron'),hospice:V('fn_wHospice'),cor:V('fn_wCor'),rel:V('fn_wRel')}),
  summary:v=>[[t('fn_fcPron'),E(v.pron)],[t('fn_fcHospiceQ'),yn(v.hospice)],[t('fn_corQ'),optL(COR(),v.cor)],[t('fn_relLbl'),optL(RELS(),v.cor==='yes'&&v.rel==='pending'?'coroner':v.rel)]]},
 {id:'pick',title:t('fn_wsPickup'),sub:t('fn_wsPickupSub'),
  render:(v,e)=>say(4,t('fn_fcS4'))+F({id:'fn_wAddr',label:t('fn_fcAddr'),value:v.addr||(facOf(v.fac)||{}).address||v.sAddr||'',help:t('fn_fcAddrHelp'),optional:true})
   +`<div class="row2">${F({id:'fn_wFcon',label:t('fn_fcFcon'),value:v.fcon,optional:true})}${F({id:'fn_wFph',label:t('fn_fcFph'),kind:'tel',value:v.fph||(facOf(v.fac)||{}).phone||v.sPh||'',dir:'ltr',optional:true})}</div>
   <div class="row2">${F({id:'fn_wReady',label:t('fn_fcReady'),kind:'datetime-local',value:v.ready,optional:true})}${F({id:'fn_wLbs',label:t('fn_fcLbs'),kind:'number',value:v.lbs,err:e.lbs,help:t('fn_fcLbsHelp'),optional:true,attrs:'min="1" max="1499" inputmode="numeric"'})}</div>`
   +sw('fn_wStairs',v.stairs,t('fn_fcStairsQ')),
  read:()=>({addr:V('fn_wAddr'),fcon:V('fn_wFcon'),fph:V('fn_wFph'),ready:V('fn_wReady'),lbs:V('fn_wLbs'),stairs:V('fn_wStairs')}),
  validate:v=>v.lbs!==''&&!(+v.lbs>0&&+v.lbs<1500)?{lbs:t('fn_err_lbs')}:null,
  summary:v=>[[t('fn_fcAddr'),E(v.addr)],[t('fn_fcFcon'),E([v.fcon,v.fph].filter(Boolean).join(' · '))],[t('fn_fcReady'),v.ready?esc(dt(new Date(v.ready))):''],[t('fn_fcLbs'),E(v.lbs)],[t('fn_fcStairsQ'),yn(v.stairs)]]},
 {id:'log',title:t('fn_wsLog'),sub:t('fn_wsLogSub'),
  render:(v,e)=>say(5,t('fn_fcS5'))+F({id:'fn_wNotes',label:t('fn_noteOpt'),kind:'textarea',value:v.notes,attrs:'maxlength="500" style="height:72px"'})
   +`<div class="row2">${F({id:'fn_wBy',label:t('fn_fcBy'),kind:'select',options:PEOPLE(v.by),value:v.by,err:e.by})}${F({id:'fn_wAt',label:t('fn_fcAt'),kind:'datetime-local',value:v.at,err:e.at})}</div>`,
  read:()=>({notes:V('fn_wNotes'),by:V('fn_wBy'),at:V('fn_wAt')}),
  validate:v=>{const e={};if(!v.by)e.by=t('fn_err_by');if(!v.at)e.at=t('fn_err_when');else if(future(v.at))e.at=t('fn_err_future');return e},
  summary:v=>[[t('fn_fcBy'),E(v.by)],[t('fn_fcAt'),v.at?esc(dt(new Date(v.at))):''],[t('fn_noteOpt'),E(v.notes)]]}],
 onFinish:async(v,btn)=>{st.lastBy=v.by;
  let died=v.tod?new Date(v.dod+'T'+v.tod):v.dod===isoDay(nowD())?nowD():new Date(v.dod+'T12:00');if(died>nowD())died=nowD();
  const r=await mut('FnFirstCall',{name:v.name,gender:v.g,age:v.age===''?null:+v.age,birthDate:v.dob||null,diedAt:died.toISOString(),placeType:v.pt,placeName:v.place||null,releaseStatus:v.cor==='yes'&&v.rel==='pending'?'coroner':v.rel,coronerStatus:v.cor,
   receivedAt:new Date(v.at).toISOString(),takenBy:v.by,callerName:v.cn,callerPhone:v.cp,callerRelation:v.cr||null,pronouncedBy:v.pron||null,hospice:!!v.hospice,facilityContact:v.fcon||null,facilityPhone:v.fph||null,pickupAddress:v.addr||null,readyAt:isoOrNull(v.ready),weightLbs:intOrNull(v.lbs),stairs:!!v.stairs,priceAsked:!!v.price,notes:v.notes||null},
   {btn,success:t('fn_fcOpened'),icon:'phone_in_talk'});
  if(r&&r.fnCase_insert){st.caseId=r.fnCase_insert.id;st.ctab='over';st.tab='cases';go('funeral')}return r}})}

/* --- 2. Arrangement conference: price list first, then the family's choices (FTC Funeral Rule order) --- */
function arrWizard(){const c=cur(),a=c.arr;
 const init=a?{at:loc16(a.at),who:a.who,gpl:!!a.gplAt,guide:!!a.guideAt,emb:a.emb,view:a.view,box:a.box,pay:a.pay,ann:a.ann,notes:a.notes}
  :{at:loc16(nowD()),who:c.nok.name.en||'',gpl:!!c.gpl,guide:false,emb:'unknown',view:'none',box:c.box==='container'?'alt':'shroud',pay:'',ann:true,notes:''};
 const EMB=()=>['unknown','declined','approved'].map(x=>[x,t('fn_emb_'+x)]),VIEW=()=>['none','family'].map(x=>[x,t('fn_view_'+x)]),BOX=()=>['shroud','alt','casket'].map(x=>[x,t('fn_box2_'+x)]),PAY=()=>[['',t('fn_choose')],...['family','fund','mixed'].map(x=>[x,t('fn_pay_'+x)])];
 return MH.wizard({id:'funeral.arr.'+c.id,title:t('fn_arrT'),finishLabel:t('fn_waFinish'),initial:init,steps:[
 {id:'meet',title:t('fn_waMeet'),sub:t('fn_waMeetSub'),
  render:(v,e)=>F({id:'fn_waAt',label:t('fn_arrAt'),kind:'datetime-local',value:v.at,err:e.at,autofocus:true})+F({id:'fn_waWho',label:t('fn_arrWho'),value:v.who,help:t('fn_arrWhoHelp'),optional:true}),
  read:()=>({at:V('fn_waAt'),who:V('fn_waWho')}),
  validate:v=>!v.at?{at:t('fn_err_when')}:future(v.at)?{at:t('fn_err_future')}:null,
  summary:v=>[[t('fn_arrAt'),v.at?esc(dt(new Date(v.at))):''],[t('fn_arrWho'),E(v.who)]]},
 {id:'disc',title:t('fn_waDisc'),sub:t('fn_waDiscSub'),
  render:(v,e)=>errBox(e.gpl)+sw('fn_waGpl',v.gpl,t('fn_arrGplQ'),t('fn_arrGplHelp'))+sw('fn_waGuide',v.guide,t('fn_arrGuideQ'),t('fn_arrGuideHelp')),
  read:()=>({gpl:V('fn_waGpl'),guide:V('fn_waGuide')}),
  validate:v=>v.gpl?null:{gpl:t('fn_waGplErr')},
  summary:v=>[[t('fn_arrGplQ'),yn(v.gpl)],[t('fn_arrGuideQ'),v.guide?yn(true):`<span class="tag warn">${t('fn_waGuideLater')}</span>`]]},
 {id:'choices',title:t('fn_waChoices'),sub:t('fn_waChoicesSub'),
  render:v=>F({id:'fn_waEmb',label:t('fn_arrEmb'),kind:'select',options:EMB(),value:v.emb,help:t('fn_arrEmbHelp')})
   +`<div class="row2">${F({id:'fn_waView',label:t('fn_arrView'),kind:'select',options:VIEW(),value:v.view})}${F({id:'fn_waBox',label:t('fn_arrBox'),kind:'select',options:BOX(),value:v.box,help:ruleHelp('r_box')})}</div>`,
  read:()=>({emb:V('fn_waEmb'),view:V('fn_waView'),box:V('fn_waBox')}),
  summary:v=>[[t('fn_arrEmb'),optL(EMB(),v.emb)],[t('fn_arrView'),optL(VIEW(),v.view)],[t('fn_arrBox'),optL(BOX(),v.box)]]},
 {id:'pay',title:t('fn_waPay'),sub:t('fn_waPaySub'),
  render:v=>F({id:'fn_waPay',label:t('fn_arrPay'),kind:'select',options:PAY(),value:v.pay,optional:true})+sw('fn_waAnn',v.ann,t('fn_arrAnn'))
   +F({id:'fn_waNotes',label:t('fn_arrNotes'),kind:'textarea',value:v.notes,help:t('fn_arrNotesHelp'),optional:true,attrs:'maxlength="1000" style="height:88px"'}),
  read:()=>({pay:V('fn_waPay'),ann:V('fn_waAnn'),notes:V('fn_waNotes')}),
  summary:v=>[[t('fn_arrPay'),v.pay?optL(PAY(),v.pay):''],[t('fn_arrAnn'),yn(v.ann)],[t('fn_arrNotes'),E(v.notes)]]}],
 onFinish:(v,btn)=>{const gplAt=v.gpl?(a&&a.gplAt||nowD()):null,guideAt=v.guide?(a&&a.guideAt||nowD()):null;
  return mut('FnSaveArrangement',{caseId:c.id,heldAt:new Date(v.at).toISOString(),attendees:v.who||null,gplGivenAt:gplAt?gplAt.toISOString():null,guideGivenAt:guideAt?guideAt.toISOString():null,embalming:v.emb,viewing:v.view,container:v.box,payment:v.pay||null,announceOk:!!v.ann,notes:v.notes||null,gplGiven:!!v.gpl},{btn,success:t('fn_waSaved'),icon:'event_note'})}})}

/* --- 3. California paperwork, in legal order: coroner → certifier → funeral director → who decides → certificate → permit --- */
function paperWizard(){const c=cur(),S=c.steps;
 const lf=c.fe.name||c.fd.name?{}:lastFd();const init={cor:c.cor||'unknown',med:loc16(c.medAt),dob:c.dob?isoDay(c.dob):'',fe:c.fe.name||lf.fe||'',fel:c.fe.lic||lf.fel||'',fd:c.fd.name||lf.fd||'',fdl:c.fd.lic||lf.fdl||'',rn:c.rtc.name,rr:c.rtc.rel,rc:c.rtc.cat||0,
  dc:S.dc.at?'done':'no',dcBy:S.dc.by||st.lastBy||'',pm:S.permit.at?'done':'no',pmBy:S.permit.by||S.dc.by||st.lastBy||''};
 const FILED=()=>[['no',t('fn_wpNo')],['yes',t('fn_wpYes')]],GOT=()=>[['no',t('fn_wpNo')],['yes',t('fn_wpYesP')]];
 const doneInfo=k=>kv('check_circle',t('fn_fDone'),esc(t('fn_wpAlready',{d:dt(S[k].at),n:S[k].by||'—'})));
 const pair=(v,a,b,e)=>{if((v[a]||v[b])&&!(v[a]&&v[b])){if(!v[a])e[a]=t('fn_err_name');if(!v[b])e[b]=t('fn_err_lic')}};
 return MH.wizard({id:'funeral.paper.'+c.id,title:t('fn_wpT'),finishLabel:t('fn_wpFinish'),initial:init,steps:[
 {id:'cor',title:t('fn_wpCor'),sub:t('fn_wpCorSub'),
  render:(v,e)=>F({id:'fn_wpCorF',label:t('fn_corQ'),kind:'select',options:COR(),value:v.cor,help:ruleHelp('r_cor'),autofocus:true})
   +F({id:'fn_wpMed',label:t('fn_medAt'),kind:'datetime-local',value:v.med,err:e.med,help:t('fn_medHelp')+' · '+ruleHelp('r_med'),optional:true})
   +F({id:'fn_wpDob',label:t('fn_dob'),kind:'date',value:v.dob,optional:true})+`<div class="fn-warn" role="note">${ms('badge')}<span>${t('fn_wpNoId')}</span></div>`,
  read:()=>({cor:V('fn_wpCorF'),med:V('fn_wpMed'),dob:V('fn_wpDob')}),
  validate:v=>future(v.med)?{med:t('fn_err_future')}:null,
  summary:v=>[[t('fn_corQ'),optL(COR(),v.cor)],[t('fn_medAt'),v.med?esc(dt(new Date(v.med))):''],[t('fn_dob'),E(v.dob)]]},
 {id:'lic',title:t('fn_wpLic'),sub:t('fn_wpLicSub'),
  render:(v,e)=>`<div class="row2">${F({id:'fn_wpFe',label:t('fn_feName'),value:v.fe,err:e.fe,autofocus:true})}${F({id:'fn_wpFel',label:t('fn_feLic'),value:v.fel,err:e.fel})}</div><div class="row2">${F({id:'fn_wpFd',label:t('fn_fdName'),value:v.fd,err:e.fd})}${F({id:'fn_wpFdl',label:t('fn_fdLic'),value:v.fdl,err:e.fdl})}</div><div class="t-body-s muted">${esc(ruleHelp('r_lic'))}</div>`,
  read:()=>({fe:V('fn_wpFe'),fel:V('fn_wpFel'),fd:V('fn_wpFd'),fdl:V('fn_wpFdl')}),
  validate:v=>{const e={};pair(v,'fe','fel',e);pair(v,'fd','fdl',e);return e},
  summary:v=>[[t('fn_feName'),E([v.fe,v.fel].filter(Boolean).join(' · '))],[t('fn_fdName'),E([v.fd,v.fdl].filter(Boolean).join(' · '))]]},
 {id:'rtc',title:t('fn_wpRtc'),sub:t('fn_wpRtcSub'),
  render:(v,e)=>F({id:'fn_wpRn',label:t('fn_rtcName'),value:v.rn,autofocus:true,optional:true})+F({id:'fn_wpRr',label:t('fn_relation'),value:v.rr,optional:true})+F({id:'fn_wpRc',label:t('fn_rtcCat'),kind:'select',options:RTC(),value:v.rc,err:e.rc}),
  read:()=>({rn:V('fn_wpRn'),rr:V('fn_wpRr'),rc:+V('fn_wpRc')||0}),
  validate:v=>v.rn&&!v.rc?{rc:t('fn_err_cat')}:null,
  summary:v=>[[t('fn_rtcName'),E([v.rn,v.rr].filter(Boolean).join(' · '))],[t('fn_rtcCat'),v.rc?optL(RTC(),v.rc):'']]},
 {id:'dc',title:t('fn_wpDc'),sub:t('fn_wpDcSub'),
  render:(v,e)=>{const miss=missing(c,VS11);const ws=`<div class="fn-warn" role="note">${ms(miss?'fact_check':'check_circle')}<span>${esc(miss?t('fn_wpWsMiss',{n:miss}):t('fn_wpWsOk'))}</span></div>`;
   return v.dc==='done'?doneInfo('dc')+ws:ws+F({id:'fn_wpDcF',label:t('fn_wpFiled'),kind:'select',options:FILED(),value:v.dc,autofocus:true})+F({id:'fn_wpDcBy',label:t('fn_resp'),kind:'select',options:PEOPLE(v.dcBy),value:v.dcBy,err:e.dcBy,help:t('fn_wpByHelp')})},
  read:v=>v.dc==='done'?null:{dc:V('fn_wpDcF'),dcBy:V('fn_wpDcBy')},
  validate:v=>v.dc==='yes'&&!v.dcBy?{dcBy:t('fn_err_by')}:null,
  summary:v=>[[t('fn_wpFiled'),v.dc==='done'?esc(t('fn_wpAlready',{d:dt(S.dc.at),n:S.dc.by||'—'})):optL(FILED(),v.dc)+(v.dc==='yes'?' · '+E(v.dcBy):'')]]},
 {id:'permit',title:t('fn_wpPermit'),sub:t('fn_wpPermitSub'),skip:v=>v.dc==='no',
  render:(v,e)=>v.pm==='done'?doneInfo('permit'):F({id:'fn_wpPmF',label:t('fn_wpGot'),kind:'select',options:GOT(),value:v.pm,autofocus:true})+F({id:'fn_wpPmBy',label:t('fn_resp'),kind:'select',options:PEOPLE(v.pmBy),value:v.pmBy,err:e.pmBy}),
  read:v=>v.pm==='done'?null:{pm:V('fn_wpPmF'),pmBy:V('fn_wpPmBy')},
  validate:v=>v.pm==='yes'&&!v.pmBy?{pmBy:t('fn_err_by')}:null,
  summary:v=>[[t('fn_wpGot'),v.pm==='done'?esc(t('fn_wpAlready',{d:dt(S.permit.at),n:S.permit.by||'—'})):optL(GOT(),v.pm)+(v.pm==='yes'?' · '+E(v.pmBy):'')]]}],
 onFinish:async(v,btn)=>{
  if(!v.saved){if(!await MH.mutate('FnSaveCompliance',{caseId:c.id,coronerStatus:v.cor,medicalCertifiedAt:v.med?new Date(v.med).toISOString():null,birthDate:v.dob||null,refrigerated:!!c.refrig,gplGiven:!!c.gpl,containerRule:c.box,
    feName:v.fe||null,feLicense:v.fel||null,feAddress:c.fe.addr||null,fdName:v.fd||null,fdLicense:v.fdl||null,rtcName:v.rn||null,rtcRelation:v.rr||null,rtcCategory:v.rc||0},{btn}))return null;v.saved=true}
  if(v.dc==='yes'){if(!await MH.mutate('FnStepDone',{caseId:c.id,step:'dc',responsible:v.dcBy},{btn}))return null;v.dc='done';st.lastBy=v.dcBy}
  if(v.dc==='done'&&v.pm==='yes'){if(!await MH.mutate('FnPermitDone',{caseId:c.id,responsible:v.pmBy},{btn}))return null;v.pm='done'}
  MH.refresh('funeral.');snack(t('fn_wpSaved'),'task_alt');return true}})}

/* --- 4. Destination and repatriation: where to, who receives, flight, and the documents already in hand --- */
function repWizard(){const c=cur(),d=c.dest;
 const init={kind:d.kind,place:d.place,recv:d.recv,cons:d.cons,air:d.air,flt:d.flt};for(const [k] of REP)init['ck_'+k]=!!c.chk['rep:'+k];
 const KIND=()=>['local','oos','intl'].map(x=>[x,t('fn_destS_'+x)]),items=v=>REP.filter(([,w])=>w==='both'||v.kind==='intl'),loc=v=>v.kind==='local';
 return MH.wizard({id:'funeral.rep.'+c.id,title:t('fn_destT'),finishLabel:t('fn_wrFinish'),initial:init,steps:[
 {id:'where',title:t('fn_wrWhere'),sub:t('fn_wrWhereSub'),
  render:v=>seg('fn_wrK',t('fn_destT'),KIND(),v.kind)+`<div class="t-body-s muted">${t('fn_dest_localHelp')}</div>`,
  read:()=>({kind:V('fn_wrK')||'local'}),
  summary:v=>[[t('fn_wrWhere'),optL(KIND(),v.kind)]]},
 {id:'recv',title:t('fn_wrRecv'),sub:t('fn_wrRecvSub'),skip:loc,
  render:(v,e)=>F({id:'fn_wrPlace',label:t(v.kind==='intl'?'fn_dCountry':'fn_dState'),value:v.place,err:e.place,autofocus:true})+F({id:'fn_wrRecvF',label:t('fn_dRecv'),value:v.recv,optional:true})
   +(v.kind==='intl'?F({id:'fn_wrCons',label:t('fn_dCons'),value:v.cons,help:t('fn_dConsHelp'),optional:true}):''),
  read:v=>({place:V('fn_wrPlace'),recv:V('fn_wrRecvF'),cons:v.kind==='intl'?V('fn_wrCons'):v.cons}),
  validate:v=>v.place?null:{place:t(v.kind==='intl'?'fn_err_country':'fn_err_state')},
  summary:v=>[[t(v.kind==='intl'?'fn_dCountry':'fn_dState'),E(v.place)],[t('fn_dRecv'),E(v.recv)],...(v.kind==='intl'?[[t('fn_dCons'),E(v.cons)]]:[])]},
 {id:'travel',title:t('fn_wrTravel'),sub:t('fn_wrTravelSub'),skip:loc,
  render:v=>`<div class="row2">${F({id:'fn_wrAir',label:t('fn_dAir'),value:v.air,optional:true,autofocus:true})}${F({id:'fn_wrFlt',label:t('fn_dFlt'),value:v.flt,dir:'ltr',optional:true})}</div>`,
  read:()=>({air:V('fn_wrAir'),flt:V('fn_wrFlt')}),
  summary:v=>[[t('fn_dAir'),E([v.air,v.flt].filter(Boolean).join(' '))]]},
 {id:'docs',title:t('fn_wrDocs'),sub:t('fn_wrDocsSub'),skip:loc,
  render:v=>items(v).map(([k,,fq])=>sw('fn_wk_'+k,v['ck_'+k],t('fn_rep_'+k),t('fn_repH_'+k)+(fq?' · '+t('fn_askScholar'):''))).join(''),
  read:v=>Object.fromEntries(items(v).map(([k])=>['ck_'+k,V('fn_wk_'+k)])),
  summary:v=>{const it=items(v),dn=it.filter(([k])=>v['ck_'+k]);return [[t('fn_repT'),esc(t('fn_wrN',{a:dn.length,b:it.length}))],...dn.map(([k])=>['',esc(t('fn_rep_'+k))])]}}],
 onFinish:async(v,btn)=>{const l=loc(v);
  if(!await MH.mutate('FnSetDestination',{caseId:c.id,destKind:v.kind,destPlace:l?null:v.place,repConsulate:l||v.kind!=='intl'?null:(v.cons||null),repAirline:l?null:(v.air||null),repFlight:l?null:(v.flt||null),repReceiver:l?null:(v.recv||null)},{btn}))return null;
  if(!l)for(const [k] of items(v)){const want=!!v['ck_'+k],has=!!c.chk['rep:'+k];if(want===has)continue;
   if(!await MH.mutate(want?'FnCheckItem':'FnUncheckItem',want?{caseId:c.id,listKey:'rep',item:k,note:null}:{caseId:c.id,listKey:'rep',item:k},{btn}))return null;
   if(want)c.chk['rep:'+k]={at:nowD(),by:'',note:''};else delete c.chk['rep:'+k]}
  MH.refresh('funeral.');snack(t(l?'fn_destSaved':'fn_wrSaved'),'flight_takeoff');if(!l)st.ctab='rep';render();return true}})}

/* --- case guide: the next family-facing task, in order --- */
function guideNext(c){if(isDone(c))return null;
 if(!c.arr)return['event_note','fn_gArr','fn_arr'];
 if(!(c.lines&&c.lines.length)&&!total(c))return['receipt_long','fn_gStmt','fn_stmt'];
 if(!c.steps.dc.at||!c.steps.permit.at)return['description','fn_gPaper','fn_paperWz'];
 if(c.dest.kind!=='local'&&repOpen(c))return['flight_takeoff','fn_gRep','fn_dest'];
 return null}
function guideBanner(c){const g=guideNext(c);if(!g||!canE())return '';
 return `<div class="fn-guide"><span class="lead sq ter">${ms(g[0])}</span><div class="grow"><div class="t-label-m">${t('fn_gLbl')}</div><div class="t-title-s">${t(g[1])}</div></div><button class="btn tonal st" data-act="${g[2]}">${t('fn_gGo')}</button></div>`}

/* --- files on records (sensitive: death certificate copies, permits, ID copies) --- */
function caseFiles(c){return `<section class="section"><p class="t-body-m muted fn-fhelp">${t('fn_filesHelp')}</p>${MH.files.attach({module:'funeral',entity:'case',entityId:c.id,title:t('fn_filesT'),sensitive:true})}</section>`}
const deedFiles=a=>a?`<div style="margin-top:12px">${MH.files.attach({module:'funeral',entity:'deed',entityId:a.id,title:t('fn_deedFiles')})}</div>`:'';

/* --- get started --- */
function onboarding(){const l=canE()?wsLoad():null;const ok=l&&l.data?(hydrate(l.data),true):false;const d=f=>()=>ok?f():null;
 return [
  {id:'team',title:t('fn_ob1'),sub:t('fn_ob1s'),done:d(()=>st.members.length>0),act:'fn_obGo',data:{v:'team'}},
  {id:'staff',title:t('fn_ob2'),sub:t('fn_ob2s'),done:d(()=>st.staff.length>0),act:'fn_obGo',data:{v:'staff'}},
  {id:'gpl',title:t('fn_ob3'),sub:t('fn_ob3s'),done:d(()=>!!st.gpl&&st.prices.length>0),act:'fn_obGo',data:{v:'gpl'}},
  {id:'plots',title:t('fn_ob4'),sub:t('fn_ob4s'),done:d(()=>st.sections.length>0||st.cases.some(c=>c.cem&&c.cem.kind==='dir')),act:'fn_obGo',data:{v:'plots'}},
  {id:'fc',title:t('fn_ob5'),sub:t('fn_ob5s'),done:d(()=>st.cases.length>0),act:'fn_fc'}]}

const A4={
 fn_sw:(d,el)=>{const on=!el.classList.contains('on');el.classList.toggle('on',on);el.setAttribute('aria-checked',on)},
 fn_seg:(d,el)=>{el.parentElement.querySelectorAll('button').forEach(b=>{const on=b===el;b.classList.toggle('on',on);b.setAttribute('aria-checked',on)});const i=document.getElementById(d.id);if(i)i.value=d.v},
 fn_paperWz:()=>{if(cur())paperWizard().open()},
 fn_obGo:d=>{st.caseId=null;const need=()=>{if(!canM()){snack(t('fn_needManage'),'lock');return false}return true};
  if(d.v==='team'){st.tab='teams';go('funeral');memDlg()}
  else if(d.v==='staff'){st.tab='dispatch';go('funeral');if(need())staffDlg()}
  else if(d.v==='gpl'){st.tab='prices';go('funeral');if(need())(st.gpl?priceDlg(null):gplInfoDlg())}
  else if(d.v==='plots'){st.tab='plots';go('funeral');if(need())secDlg()}}
};
const S4={
fn_wYes:['Yes','نعم'],fn_e_rel:['Choose how the caller is related.','اختر صلة قرابة المتصل.'],fn_wNo:['No','لا'],fn_wPhoneHelp:['So the team can call back','ليتمكّن الفريق من معاودة الاتصال'],
fn_wsCaller:['Caller','المتصل'],fn_wsDeceased:['The deceased','المتوفى'],fn_wsDeceasedSub:['Ask gently. Leave empty what the family does not know yet.','اسأل بلطف، واترك فارغًا ما لا تعرفه العائلة بعد.'],
fn_wsRelease:['Release','تسليم الجثمان'],fn_wsReleaseSub:['Find out whether the body can be released now, or whether the coroner must be told first.','تحقّق مما إذا كان يمكن تسليم الجثمان الآن، أو يجب إبلاغ الطبيب الشرعي أولًا.'],
fn_wRelHelp:['If the coroner was told, choose "Held by coroner" until the coroner releases the body.','إن أُبلغ الطبيب الشرعي فاختر «لدى الطبيب الشرعي» حتى يُسلَّم الجثمان.'],
fn_wsPickup:['Pickup','الاستلام'],fn_wsPickupSub:['What the transfer team needs to know before it leaves.','ما يحتاج فريق النقل إلى معرفته قبل الانطلاق.'],
fn_wsLog:['Call log','سجل الاتصال'],fn_wsLogSub:['Who took the call and when. Finishing opens the case file.','من تلقّى الاتصال ومتى. عند الإنهاء يُفتح ملف الحالة.'],
fn_waFinish:['Save arrangements','حفظ الترتيبات'],fn_waSaved:['Arrangements saved. Next: the itemized statement.','حُفظت الترتيبات. التالي: البيان المفصّل.'],
fn_waMeet:['Meeting','الاجتماع'],fn_waMeetSub:['When you met and who came. The person with the right to decide should be there (HSC §7100).','موعد الاجتماع ومن حضر. ينبغي أن يحضر صاحب حق التقرير (المادة 7100).'],
fn_waDisc:['Price list first','قائمة الأسعار أولًا'],fn_waDiscSub:['Hand over the General Price List before talking about choices or prices.','سلّم قائمة الأسعار العامة قبل الحديث عن الاختيارات أو الأسعار.'],
fn_waGplErr:['Hand the family the General Price List, then switch it on to continue.','سلّم العائلة قائمة الأسعار العامة، ثم فعّل الخيار للمتابعة.'],fn_waGuideLater:['Give it before the contract','سلّمه قبل العقد'],
fn_waChoices:['Family choices','اختيارات العائلة'],fn_waChoicesSub:['Record what the family decided.','سجّل ما قرّرته العائلة.'],
fn_waPay:['Payment and notice','الدفع والإعلان'],fn_waPaySub:['How the costs will be met, and whether the masjid may announce the janazah.','كيف ستُغطّى التكاليف، وهل يجوز للمسجد إعلان صلاة الجنازة.'],
fn_wpT:['Death certificate and permit','شهادة الوفاة والتصريح'],fn_wpFinish:['Save paperwork','حفظ الأوراق'],fn_wpSaved:['Paperwork saved','حُفظت الأوراق'],fn_wpBtn:['Step through paperwork','الأوراق خطوة بخطوة'],
fn_wpCor:['Coroner and doctor','الطبيب الشرعي والطبيب'],fn_wpCorSub:['Make sure the coroner was told when the law requires it, and that the cause of death is certified.','تأكّد من إبلاغ الطبيب الشرعي متى أوجب القانون ذلك، ومن التصديق على سبب الوفاة.'],
fn_wpLic:['Funeral director','مدير الجنائز'],fn_wpLicSub:['The permit application asks for the licensed funeral director or person acting as such (VS 9, items 8A–8B).','يطلب نموذج التصريح اسم مدير الجنائز المرخّص أو من يقوم مقامه (VS 9، البندان 8A و8B).'],
fn_wpRtc:['Who decides','صاحب القرار'],fn_wpRtcSub:['The person who signs and decides for the family, in the order set by HSC §7100.','الشخص الذي يوقّع ويقرّر عن العائلة، وفق الترتيب الوارد في المادة 7100.'],
fn_wpDc:['Certificate filed','تقديم الشهادة'],fn_wpDcSub:['File the death certificate with the local registrar within 8 days and before burial (HSC §102775).','قدّم شهادة الوفاة إلى المسجّل المحلي خلال 8 أيام وقبل الدفن (المادة 102775).'],
fn_wpPermit:['Disposition permit','تصريح الدفن'],fn_wpPermitSub:['No burial without the permit. It goes with the body to the cemetery (HSC §§103050, 103075).','لا دفن دون التصريح، وهو يرافق الجثمان إلى المقبرة (المادتان 103050 و103075).'],
fn_wpFiled:['Filed with the registrar?','هل قُدّمت إلى المسجّل؟'],fn_wpGot:['Permit received?','هل استُلم التصريح؟'],fn_wpNo:['Not yet','ليس بعد'],fn_wpYes:['Yes, filed','نعم، قُدّمت'],fn_wpYesP:['Yes, received','نعم، استُلم'],
fn_wpAlready:['Done {d} by {n}','أُنجز {d} بواسطة {n}'],fn_wpByHelp:['The person or funeral home that filed it','الشخص أو دار الجنائز التي قدّمتها'],
fn_wpWsMiss:['The VS 11 worksheet still has {n} empty items. Fill them on the Documents tab.','ما زال في ورقة عمل VS 11 عدد {n} من البنود الفارغة. املأها في تبويب المستندات.'],fn_wpWsOk:['The VS 11 worksheet is filled in.','ورقة عمل VS 11 مكتملة.'],
fn_wpNoId:['Never type ID or Social Security numbers. Upload copies to the case files instead.','لا تكتب أبدًا أرقام الهوية أو الضمان الاجتماعي، بل ارفع نسخًا منها إلى ملفات الحالة.'],
fn_wrFinish:['Save destination','حفظ الوجهة'],fn_wrSaved:['Destination and checklist saved','حُفظت الوجهة وقائمة التحقق'],
fn_wrWhere:['Where to','إلى أين'],fn_wrWhereSub:['Requirements are set by the destination and the airline (U.S. State Dept., 7 FAM 259.4).','تحدّد جهة الوصول وشركة الطيران المتطلبات (وزارة الخارجية الأمريكية، 7 FAM 259.4).'],
fn_wrRecv:['Receiving side','جهة الاستلام'],fn_wrRecvSub:['Who receives the body on arrival, and the consulate that issues the papers.','من يستلم الجثمان عند الوصول، والقنصلية التي تصدر الأوراق.'],
fn_wrTravel:['Flight','الرحلة'],fn_wrTravelSub:['Optional for now. Add it when the airline confirms.','اختياري الآن، وأضفه عندما تؤكّد شركة الطيران.'],
fn_wrDocs:['Done so far','ما أُنجز'],fn_wrDocsSub:['Switch on what is already done. Finish the rest on the Repatriation tab.','فعّل ما أُنجز بالفعل، وأكمل الباقي في تبويب النقل.'],
fn_gLbl:['Case guide','دليل الحالة'],fn_gGo:['Continue','متابعة'],fn_gArr:['Hold the arrangement conference','عقد اجتماع الترتيبات'],fn_gStmt:['Prepare the itemized statement','إعداد البيان المفصّل'],
fn_gPaper:['File the death certificate and get the permit','تقديم شهادة الوفاة والحصول على التصريح'],fn_gRep:['Finish the repatriation papers','إكمال أوراق نقل الجثمان'],
fn_ob1:['Add your ghusl volunteers','أضف متطوعي الغسل'],fn_ob1s:['Brothers and sisters the masjid can call on','الإخوة والأخوات الذين يستطيع المسجد الاتصال بهم'],
fn_ob2:['Add your funeral director and drivers','أضف مدير الجنائز والسائقين'],fn_ob2s:['Needed for the permit and for transfers','مطلوب للتصريح ولعمليات النقل'],
fn_ob3:['Set up your General Price List','أعدّ قائمة الأسعار العامة'],fn_ob3s:['Every family must be given one','يجب تسليمها لكل عائلة'],
fn_ob4:['Add your burial section','أضف قسم الدفن'],fn_ob4s:['Or choose an outside cemetery on a case','أو اختر مقبرة خارجية في إحدى الحالات'],
fn_ob5:['Take a first call with the guided script','تلقَّ اتصالًا أول بالنص الإرشادي'],fn_ob5s:['It opens the case file for you','يفتح لك ملف الحالة'],
fn_filesT:['Case files','ملفات الحالة'],fn_filesHelp:['Death certificate copies, permits and ID copies. Only people with Edit access can open them. Upload the file; never type ID numbers.','نسخ شهادة الوفاة والتصاريح ونسخ الهوية. لا يفتحها إلا من لديه صلاحية التعديل. ارفع الملف ولا تكتب أرقام الهوية أبدًا.'],
fn_deedFiles:['Deed copies','نسخ السند'],fn_wrN:['{a} of {b} done','أُنجز {a} من {b}']
};
const EN4={},AR4={};for(const k in S4){EN4[k]=S4[k][0];AR4[k]=S4[k][1]}

/* ================= wave 5: field feedback (EDRS accuracy, exceptions, family form, facilities, targets) ================= */
const w5Load=()=>MH.loader('funeral.w5',()=>MH.db.q('FnWave5',{}));
const W5={src:null,x:{},am:{},fac:[],fetal:[],tg:{reg:0,ret:0,med:0},links:{}};
function hydrate5(){const l=canE()?w5Load():null;const d=l&&l.data;if(!d||W5.src===d)return !!d;W5.src=d;
 W5.x={};for(const r of d.fnCaseExtras||[])W5.x[r.funeralCase.id]={...r,flags:r.flags&&typeof r.flags==='object'?r.flags:{}};
 W5.am={};for(const r of d.fnAmendments||[])(W5.am[r.funeralCase.id]=W5.am[r.funeralCase.id]||[]).push(r);
 W5.fac=d.fnFacilities||[];W5.fetal=d.fnFetals||[];const s=(d.fnSettings||[])[0];W5.tg=s?{reg:s.targetRegDays,ret:s.targetRetDays,med:s.targetMedHours}:{reg:0,ret:0,med:0};W5.pol=s&&s.ghuslPolicy||'';W5.zip=s&&s.masjidZip||'';
 W5.links={};for(const r of d.fnFamilyLinks||[])(W5.links[r.funeralCase.id]=W5.links[r.funeralCase.id]||[]).push(r);return true}
const X=c=>W5.x[c.id]||{ssnStatus:'',flags:{},holdCoroner:false};
const signed=c=>!!X(c).edrsSignedAt;
const facOf=id=>W5.fac.find(f=>f.id===id);
const ageFrom=(dob,dod)=>{if(!dob||!dod)return '';const b=new Date(dob+'T12:00'),d=new Date(dod+'T12:00');if(isNaN(b)||isNaN(d)||b>d)return '';let a=d.getFullYear()-b.getFullYear();if(d.getMonth()<b.getMonth()||(d.getMonth()===b.getMonth()&&d.getDate()<b.getDate()))a--;return String(a)};
const kinOpts=v=>{const o=['spouse','son','daughter','father','mother','brother','sister','relative','friend','staff'].map(k=>[EN5['fn_kin_'+k],t('fn_kin_'+k)]);if(v&&!o.some(x=>x[0]===v))o.push([v,v]);return [['',t('fn_choose')],...o]};
const FLAGS=['docWait','rtcDispute','outArea','indigent','noKin'];
const exTags=c=>{const x=X(c),out=[];if(x.holdCoroner)out.push(`<span class="tag bad">${ms('pan_tool','sm')}${t('fn_holdTag')}</span>`);for(const k of FLAGS)if(x.flags[k]!=null)out.push(`<span class="tag warn">${t('fn_fl_'+k)}</span>`);return out.join('')};

RULES.push(
 {id:'r_fet1',cite:'Cal. Health & Safety Code §102950',url:LEG(['HSC','102950']),chk:'https://california.public.law/codes/health_and_safety_code_section_102950',
  t:P('Fetal death registration starts at 20 weeks','تسجيل وفاة الجنين يبدأ من 20 أسبوعًا'),m:P('A fetal death at or beyond the 20th week of gestation must be registered within 8 calendar days and before disposition. Under 20 weeks this registration does not apply.','يجب تسجيل وفاة الجنين عند الأسبوع العشرين من الحمل أو بعده خلال 8 أيام تقويمية وقبل التصرّف فيه. ولا ينطبق هذا التسجيل قبل 20 أسبوعًا.')},
 {id:'r_fet3',cite:'Cal. Health & Safety Code §102975',url:LEG(['HSC','102975']),chk:'https://legiscan.com/CA/text/AB583/2025',verify:true,
  t:P('Certificate of Fetal Death: doctor within 15 hours','شهادة وفاة الجنين: الطبيب خلال 15 ساعة'),m:P('From 20 weeks, the physician (or nurse practitioner) in attendance completes the medical part of the Certificate of Fetal Death within 15 hours (as amended, operative July 1, 2026). The parents give and sign their own details; the funeral home passes them on.','من الأسبوع العشرين يكمل الطبيب (أو الممرض الممارس) المتابع الجزء الطبي من شهادة وفاة الجنين خلال 15 ساعة (بعد التعديل النافذ في 1 يوليو 2026). ويقدّم الوالدان بياناتهما ويوقّعانها، وتنقلها دار الجنائز فقط.')},
 {id:'r_fet2',cite:'Cal. Health & Safety Code §7054.3',url:LEG(['HSC','7054.3']),chk:'https://codes.findlaw.com/ca/health-and-safety-code/hsc-sect-7054-3/',verify:true,
  t:P('Under 20 weeks: burial or incineration','قبل 20 أسبوعًا: الدفن أو الحرق'),m:P('A recognizable fetus under 20 weeks that is not buried must be incinerated. Ask the local registrar and the cemetery what paperwork they need for a burial.','الجنين المميَّز قبل 20 أسبوعًا إن لم يُدفن وجب حرقه. اسأل المسجّل المحلي والمقبرة عن الأوراق المطلوبة للدفن.')});
/* ---- auto-fill helpers: ZIP → city (static ZIP dataset), repeat families, remembered choices ---- */
const tcase=s_=>String(s_).toLowerCase().replace(/\b\w/g,m=>m.toUpperCase());
function zipCity(z){const d=DATA.zip;if(d.s!=='ok'){load('zip');return null}const m=new RegExp('(?:^|;)'+z+',[^,;]*,[^,;]*,(\\d+)').exec(d.j.rows);if(!m)return null;const [city,state]=d.j.cities[+m[1]].split('|');return {city:tcase(city),state}}
const cityFromAddr=a=>{const m=/\b(\d{5})(?:-\d{4})?\b/.exec(a||'');const r=m&&zipCity(m[1]);return r?r.city:''};
const pastKin=()=>{const seen={},out=[];for(const c of st.cases){const n=c.nok.name.en;if(n&&n!=='—'&&!seen[n]){seen[n]=1;out.push({name:n,phone:c.nok.phone,rel:c.nok.rel.en==='—'?'':c.nok.rel.en})}}return out};
const facByUse=()=>{const n={};for(const c of st.cases)n[c.place.en]=(n[c.place.en]||0)+1;return W5.fac.slice().sort((a,b)=>(n[b.name]||0)-(n[a.name]||0)||a.name.localeCompare(b.name))};
const lastFd=()=>{const c=st.cases.find(x=>x.fd.name||x.fe.name);return c?{fe:c.fe.name,fel:c.fe.lic,fd:c.fd.name,fdl:c.fd.lic}:{}};
/* ---- facilities directory ---- */
function facTab(){const add=`<button class="btn tonal has-icon st" data-act="fn_facAdd">${ms('add_business')}${t('fn_facAdd')}</button>`;
 if(!W5.fac.length)return MH.emptyView('local_hospital',t('fn_facEmpty'),t('fn_facEmptySub'),add)+ssBox('fac');
 return `<div class="section-h"><div class="t-body-m muted">${t('fn_facHelp')}</div>${add}</div>${ssBox('fac')}<div class="list">${W5.fac.map(f=>`<div class="li"><span class="lead sq lo">${ms(f.kind==='hosp'?'local_hospital':f.kind==='hospice'?'healing':'apartment')}</span><span class="grow"><div class="t-body-l">${esc(f.name)}</div><div class="t-body-m muted">${esc([t('fn_fk_'+f.kind),f.address,f.phone].filter(Boolean).join(' · '))}</div></span>${canM()?`<button class="icon-btn st" data-act="fn_facDel" data-id="${f.id}" aria-label="${esc(t('fn_delete')+': '+f.name)}">${ms('delete')}</button>`:''}</div>`).join('')}</div>`}
function facDlg(err={},v={kind:'hosp'}){openDlg(head(t('fn_facAdd'))+`<div class="dlg-body"><div class="form">${F({id:'fn_faName',label:t('fn_facName'),value:v.name,err:err.name,autofocus:true})}${F({id:'fn_faKind',label:t('fn_facKind'),kind:'select',options:['hosp','care','hospice','other'].map(k=>[k,t('fn_fk_'+k)]),value:v.kind})}${F({id:'fn_faAddr',label:t('fn_facAddr'),value:v.addr,err:err.addr,help:t('fn_facAddrHelp')})}${F({id:'fn_faPhone',label:t('fn_phone'),kind:'tel',value:v.phone,dir:'ltr',optional:true})}</div></div>${foot(`<button class="btn filled st" data-act="fn_facSave">${t('fn_save')}</button>`)}`)}

/* ---- EDRS: step-by-step worksheet check, name read-back, SSN status, certifier, ready to sign ---- */
const OPT5=new Set(['f2','f28','f39']);
const NAMEK=['f1','f2','f3','f26','f28','f31','f35'];
const MDY=/^(0[1-9]|1[0-2])\/(0[1-9]|[12]\d|3[01])\/\d{4}$/;
const NAOK=new Set(['f9','f11','f13','f14','f16','f17','f18','f19','f24','f27','f28','f31','f34','f35','f38']);
function wsErr(k,v,all){if(!v)return OPT5.has(k)?'':t('fn_missing');if(NAOK.has(k)&&/^(N\/A|NA|Unknown)$/i.test(v))return '';
 if(['f4','f7','f39'].includes(k)&&!MDY.test(v))return t('fn_e_mdy');
 if(k==='f8'&&!/^([01]\d|2[0-3])[0-5]\d$/.test(v))return t('fn_e_hour');
 if(['f1','f2','f3'].includes(k)&&!/^[A-Za-z][A-Za-z' .-]*$/.test(v))return t('fn_e_latin');
 if(k==='f23'&&!/^\d{5}(-\d{4})?$/.test(v))return t('fn_e_zip');
 if(k==='f5'){if(!/^\d{1,3}$/.test(v))return t('fn_err_age');const iso=s=>MDY.test(s||'')?s.slice(6)+'-'+s.slice(0,2)+'-'+s.slice(3,5):'';const a=ageFrom(iso(all.f4),iso(all.f7));if(a&&a!==v)return t('fn_e_ageCalc',{a})}
 return ''}
const letters=s=>`<span class="fn-spell" dir="ltr">${[...String(s)].map(ch=>ch===' '?'<i class="fn-sp">␣</i>':`<b>${esc(ch)}</b>`).join('')}</span>`;
function edrsWizard(){const c=cur(),x=X(c);const init={};for(const [,k] of VS11)if(!NOSTORE.has(k))init[k]=String(fval(c,k)||'');
 const fac=W5.fac.find(f=>c.place&&f.name===c.place.en)||null;
 Object.assign(init,{ssn:x.ssnStatus||'',cn:x.certName||'',cf:x.certFacility||(fac?fac.name:(c.pt==='hosp'||c.pt==='care'?(c.place.en==='—'?'':c.place.en):'')),ca:x.certAddress||(fac?fac.address:''),cp:x.certPhone||'',bn:x.backupName||'',bp:x.backupPhone||'',npi:x.certNpi||'',spec:x.certSpecialty||'',bnpi:x.backupNpi||''});
 const lbl=k=>{const r=VS11.find(y=>y[1]===k);return r?r[0]+' · '+(MH.lang==='ar'?r[3]:r[2]):k};
 const groupStep=([g,a,b])=>{const keys=VS11.slice(a,b).map(r=>r[1]).filter(k=>!NOSTORE.has(k));
  return {id:g,title:()=>t(g),sub:t('fn_edrsGroupSub'),
   render:(v,e)=>keys.map((k,i)=>F({id:'fn_e_'+k,label:lbl(k),value:v[k],err:e[k],optional:OPT5.has(k),dir:'ltr',autofocus:i===0,help:['f4','f7','f39'].includes(k)?'MM/DD/YYYY':NAOK.has(k)?t('fn_naOk'):''})).join('')+(g==='fn_g_stat'?`<div class="fn-warn" role="note">${ms('badge')}<span>${t('fn_ssnInWs')}</span></div>`:''),
   read:()=>Object.fromEntries(keys.map(k=>[k,V('fn_e_'+k)])),
   validate:v=>{const e={};for(const k of keys){const m=wsErr(k,v[k],v);if(m)e[k]=m}return e},
   summary:v=>keys.filter(k=>v[k]).map(k=>[lbl(k),`<span dir="ltr">${esc(v[k])}</span>`])}};
 return MH.wizard({id:'funeral.edrs.'+c.id,title:t('fn_edrsT'),finishLabel:t('fn_edrsFinish'),initial:init,steps:[...VS11G.map(groupStep),
  {id:'names',title:t('fn_namesT'),sub:t('fn_namesSub'),
   render:(v,e)=>errBox(e._)+`<div class="fn-warn" role="note">${ms('badge')}<span>${t('fn_ssaWarn')}</span></div>`+F({id:'fn_eSrc',label:t('fn_nameSrc'),kind:'select',options:[['',t('fn_choose')],...['both','ssn','passport'].map(k=>[k,t('fn_src_'+k)])],value:v.src,err:e.src})+NAMEK.filter(k=>v[k]).map(k=>`<div class="fn-namecheck"><div class="t-label-l muted">${esc(lbl(k))}</div>${letters(v[k])}${sw('fn_nk_'+k,!!v['ok_'+k],t('fn_spellOk'))}</div>`).join(''),
   read:v=>({src:V('fn_eSrc'),...Object.fromEntries(NAMEK.filter(k=>v[k]).map(k=>['ok_'+k,V('fn_nk_'+k)]))}),
   validate:v=>{const e={};if(!v.src)e.src=t('fn_e_src');if(NAMEK.some(k=>v[k]&&!v['ok_'+k]))e._=t('fn_e_spell');return e},
   summary:v=>[[t('fn_nameSrc'),v.src?esc(t('fn_src_'+v.src)):''],...NAMEK.filter(k=>v[k]).map(k=>[lbl(k),letters(v[k])])]},
  {id:'ssn',title:t('fn_ssnT'),sub:t('fn_ssnSub'),
   render:(v,e)=>`<div class="fn-err" role="note">${ms('warning')}<span>${t('fn_ssnWarn')}</span></div>`+F({id:'fn_eSsn',label:t('fn_ssnQ'),kind:'select',options:[['',t('fn_choose')],...['verified','none','unknown'].map(k=>[k,t('fn_ssn_'+k)])],value:v.ssn,err:e.ssn,autofocus:true}),
   read:()=>({ssn:V('fn_eSsn')}),validate:v=>v.ssn?null:{ssn:t('fn_e_ssn')},
   summary:v=>[[t('fn_ssnQ'),v.ssn?esc(t('fn_ssn_'+v.ssn)):'']]},
  {id:'cert',title:t('fn_certT'),sub:t('fn_certSub'),
   render:(v,e)=>(c.pt==='home'?`<div class="fn-warn" role="note">${ms('home')}<span>${t('fn_certHome')}</span></div>`:'')+npiBox('c')+F({id:'fn_eCn',label:t('fn_certName'),value:v.cn,err:e.cn,optional:c.pt!=='home',autofocus:true})+`<input type="hidden" id="fn_eNpi" value="${esc(v.npi||'')}"><input type="hidden" id="fn_eSpec" value="${esc(v.spec||'')}"><input type="hidden" id="fn_eBnpi" value="${esc(v.bnpi||'')}">`+(v.npi?`<div class="t-body-s muted">NPI ${esc(v.npi)}${v.spec?' · '+esc(v.spec):''}</div>`:'')+F({id:'fn_eCf',label:t('fn_certFac'),value:v.cf,optional:true})+F({id:'fn_eCa',label:t('fn_certAddr'),value:v.ca,err:e.ca,help:t('fn_certAddrHelp')})+F({id:'fn_eCp',label:t('fn_phone'),kind:'tel',value:v.cp,dir:'ltr',optional:true})
    +`<div class="t-title-s">${t('fn_backupT')}</div>${npiBox('b')}<div class="row2">${F({id:'fn_eBn',label:t('fn_certName'),value:v.bn,optional:true})}${F({id:'fn_eBp',label:t('fn_phone'),kind:'tel',value:v.bp,dir:'ltr',optional:true})}</div>`,
   read:()=>({cn:V('fn_eCn'),cf:V('fn_eCf'),ca:V('fn_eCa'),cp:V('fn_eCp'),bn:V('fn_eBn'),bp:V('fn_eBp'),npi:V('fn_eNpi')||'',spec:V('fn_eSpec')||'',bnpi:V('fn_eBnpi')||''}),
   validate:v=>{const e={};if(!v.ca)e.ca=t('fn_e_certAddr');if(c.pt==='home'&&!v.cn)e.cn=t('fn_e_certName');return e},
   summary:v=>[[t('fn_certName'),E(v.cn)],[t('fn_certFac'),E(v.cf)],[t('fn_certAddr'),E(v.ca)],[t('fn_backupT'),E([v.bn,v.bp].filter(Boolean).join(' · '))]]}],
  review:{title:t('fn_readyT'),render:()=>`<div class="fn-warn" role="note">${ms('gavel')}<span>${t('fn_readyNote')}</span></div>`},
  onFinish:async(v,btn)=>{const values={};for(const [,k] of VS11){if(NOSTORE.has(k))continue;const nv=v[k]||'';if(nv!==String(prefill(c,k)||''))values[k]=nv}
   if(!v.ws){if(!await MH.mutate('FnSaveCertWorksheet',{caseId:c.id,status:'cp',values},{btn}))return null;v.ws=true}
   if(!v.ci){if(!await MH.mutate('FnSaveCertInfo',{caseId:c.id,ssnStatus:v.ssn,certName:v.cn,certFacility:v.cf,certAddress:v.ca,certPhone:v.cp,backupName:v.bn,backupPhone:v.bp,certNpi:v.npi||'',certSpecialty:(v.spec||'').slice(0,160),backupNpi:v.bnpi||''},{btn}))return null;v.ci=true}
   return mut('FnEdrsReady',{caseId:c.id},{btn,success:t('fn_readySaved'),icon:'task_alt'})}})}
function edrsCard(c){const x=X(c),am=W5.am[c.id]||[];
 const state=x.edrsSignedAt?`<span class="tag ok">${ms('lock','sm')}${t('fn_edrsSigned')}</span>`:x.edrsReadyAt?`<span class="tag info">${t('fn_edrsReady')}</span>`:`<span class="tag warn">${t('fn_edrsNot')}</span>`;
 const sub=x.edrsSignedAt?t('fn_edrsSignedSub',{d:dt(new Date(x.edrsSignedAt)),n:x.edrsSignedBy||''}):x.edrsReadyAt?t('fn_edrsReadySub',{d:dt(new Date(x.edrsReadyAt)),n:x.namesOkBy||''}):t('fn_edrsNotSub');
 const btns=x.edrsSignedAt?(canM()?`<button class="btn tonal has-icon st" data-act="fn_amend">${ms('edit_note')}${t('fn_amendAdd')}</button>`:`<span class="t-body-s muted">${t('fn_amendManage')}</span>`):`<button class="btn tonal has-icon st" data-act="fn_edrs">${ms('spellcheck')}${t('fn_edrsCheck')}</button>${x.edrsReadyAt?(canM()?`<button class="btn filled has-icon st" data-act="fn_edrsSign">${ms('lock')}${t('fn_edrsSignBtn')}</button>`:`<span class="t-body-s muted">${t('fn_signManage')}</span>`):''}`;
 return `<div class="card outlined fn-card"><div class="section-h" style="margin:0"><div class="t-title-m">${t('fn_edrsCardT')}</div>${state}</div><div class="t-body-m muted">${esc(sub)}</div>
  ${x.ssnStatus?kv('badge',t('fn_ssnQ'),esc(t('fn_ssn_'+x.ssnStatus))):''}${x.certAddress?kv('stethoscope',t('fn_certT'),esc([x.certName,x.certFacility,x.certAddress].filter(Boolean).join(' · '))):''}
  ${am.length?`<div class="t-title-s">${t('fn_amendT')}</div><div class="list">${am.map(a=>`<div class="li"><span class="lead sq lo">${ms('edit_note')}</span><span class="grow"><div class="t-body-l">${esc(a.item)}: <s>${esc(a.oldValue)}</s> → ${esc(a.newValue)}</div><div class="t-body-s muted">${esc(a.reason+' · '+dt(new Date(a.createdAt))+' · '+(a.byEmail||''))}</div></span></div>`).join('')}</div>`:''}
  <div class="btn-row">${btns}</div></div>`}
function lockedWsDlg(){const c=cur(),am=W5.am[c.id]||[];const amended={};for(const a of am)amended[a.item]=a.newValue;
 openDlg(head(L(FORMS[0].t))+`<div class="dlg-body"><div class="fn-warn" role="note">${ms('lock')}<span>${t('fn_wsLocked')}</span></div><div class="list">${VS11.filter(([,k])=>!NOSTORE.has(k)).map(([no,k,en,ar])=>{const itm=VS11.find(r=>r[1]===k)[0];const v=fval(c,k),a=amended[itm];return `<div class="li"><span class="fn-no num">${esc(no)}</span><span class="grow"><div class="t-body-s muted">${esc(MH.lang==='ar'?ar:en)}</div><div class="t-body-l" dir="ltr">${a!=null?`<s>${esc(v)}</s> ${esc(a)} <span class="tag info">${t('fn_amended')}</span>`:esc(v||'—')}</div></span></div>`}).join('')}</div></div><div class="dlg-foot"><button class="btn text st" data-act="closeDlg">${t('fn_close')}</button>${canM()?`<button class="btn tonal st" data-act="fn_amend">${t('fn_amendAdd')}</button>`:''}</div>`)}
function amendDlg(err={},v={}){const c=cur();const opts=[['',t('fn_choose')],...VS11.filter(([,k])=>!NOSTORE.has(k)).map(([no,k,en,ar])=>[no,no+' · '+(MH.lang==='ar'?ar:en)])];
 openDlg(head(t('fn_amendAdd'))+`<div class="dlg-body"><p class="t-body-m muted" style="margin:0 0 12px">${t('fn_amendHelp')}</p><div class="form">${F({id:'fn_amItem',label:t('fn_amItem'),kind:'select',options:opts,value:v.item,err:err.item})}${F({id:'fn_amNew',label:t('fn_amNew'),value:v.nv,err:err.nv,dir:'ltr'})}${F({id:'fn_amWhy',label:t('fn_amWhy'),kind:'textarea',value:v.why,err:err.why,help:t('fn_amWhyHelp')})}</div></div>${foot(`<button class="btn filled st" data-act="fn_amendSave">${t('fn_save')}</button>`)}`)}

/* ---- exceptions ---- */
function excDlg(){const c=cur(),x=X(c);st.exc={hold:!!x.holdCoroner,wait:x.holdWaitFor||'',flags:{...x.flags}};
 openDlg(head(t('fn_excT'))+`<div class="dlg-body"><div class="form">${sw('fn_xHold',st.exc.hold,t('fn_holdQ'),t('fn_holdHelp'))}${F({id:'fn_xWait',label:t('fn_holdWait'),value:st.exc.wait,optional:true,help:t('fn_holdWaitHelp')})}
  <div class="t-title-s">${t('fn_flagsT')}</div>${FLAGS.map(k=>sw('fn_xf_'+k,st.exc.flags[k]!=null,t('fn_fl_'+k))+F({id:'fn_xn_'+k,label:t('fn_flagNote'),value:st.exc.flags[k]||'',optional:true})).join('')}</div></div>${foot(`<button class="btn filled st" data-act="fn_excSave">${t('fn_save')}</button>`)}`)}
const holdBanner=c=>{const x=X(c);return x.holdCoroner?`<div class="fn-err" role="status">${ms('pan_tool')}<span><b>${t('fn_holdTag')}</b>${x.holdWaitFor?' · '+esc(t('fn_holdFor',{w:x.holdWaitFor})):''}</span></div>`:''};

/* ---- fetal death under 20 weeks: a light record ---- */
const RITES=['ghusl','kafan','salah','burial'];
function fetalSection(){if(!W5.fetal.length)return '';
 return `<section class="section"><div class="section-h"><div class="t-title-m">${t('fn_fetalT')}</div></div><div class="list">${W5.fetal.map(f=>`<button class="li st" data-act="fn_fetalOpen" data-id="${f.id}"><span class="lead sq ${f.status==='open'?'md':'lo'}">${ms('child_care')}</span><span class="grow"><div class="t-body-l">${esc(f.parentName)}</div><div class="t-body-m muted">${esc([t('fn_weeksN',{n:f.weeks}),t(f.weeks>=20?'fn_fetal20':'fn_fetalU20'),fDay(new Date(f.deliveredOn+'T12:00')),f.facility].filter(Boolean).join(' · '))}</div></span>${f.status==='open'?`<span class="tag warn">${t('fn_open2')}</span>`:`<span class="tag neutral">${t('fn_fDone')}</span>`}</button>`).join('')}</div></section>`}
function fetalDlg(err={},v={disp:'undecided',on:isoDay(nowD())}){
 openDlg(head(t('fn_fetalNew'))+`<div class="dlg-body"><p class="t-body-m muted" style="margin:0 0 12px">${t('fn_fetalHelp')}</p><div class="form">
  ${F({id:'fn_ftName',label:t('fn_fetalParent'),value:v.name,err:err.name,autofocus:true})}${F({id:'fn_ftPhone',label:t('fn_phone'),kind:'tel',value:v.phone,err:err.phone,dir:'ltr'})}
  <div class="row2">${F({id:'fn_ftWeeks',label:t('fn_fetalWeeks'),kind:'number',value:v.weeks,err:err.weeks,help:t('fn_fetalWeeksHelp'),attrs:'min="1" max="44" inputmode="numeric"'})}${F({id:'fn_ftOn',label:t('fn_fetalOn'),kind:'date',value:v.on,err:err.on,attrs:`max="${isoDay(nowD())}"`})}</div>
  ${F({id:'fn_ftFac',label:t('fn_facName'),kind:'select',options:[['',t('fn_choose')],...facByUse().map(f=>[f.name,f.name])],value:v.fac,optional:true})}
  ${F({id:'fn_ftDisp',label:t('fn_fetalDisp'),kind:'select',options:['family','hospital','undecided'].map(k=>[k,t('fn_disp_'+k)]),value:v.disp})}
  ${F({id:'fn_ftNotes',label:t('fn_noteOpt'),kind:'textarea',value:v.notes,optional:true})}</div></div>${foot(`<button class="btn filled st" data-act="fn_fetalSave">${t('fn_save')}</button>`)}`)}
function fetalCaseDlg(id){const f=W5.fetal.find(x=>x.id===id);if(!f)return;const big=f.weeks>=20,r=f.rites&&typeof f.rites==='object'?f.rites:{};st.fz={id,weeks:f.weeks,rites:{...r},doc:!!f.cfdDoctor,reg:!!f.cfdRegistered,perm:!!f.cfdPermit,disp:f.disposition};const R=k=>RULE(k);
 const step=(k,on,label,help)=>`<div class="switch-row"><div><div class="t-body-l">${label}</div><div class="t-body-s muted">${help}</div></div><button type="button" id="fn_fz_${k}" class="switch ${on?'on':''}" role="switch" aria-checked="${on}" aria-label="${esc(label)}" data-act="fn_sw"></button></div>`;
 openDlg(head(t('fn_fetalT')+' · '+esc(f.parentName))+`<div class="dlg-body"><div class="form">
  <div class="phone-note">${ms('info')}<div class="t-body-m">${esc(big?L(R('r_fet3').m)+' '+L(R('r_fet1').m):t('fn_fetalU20Note'))}</div></div>${big?citeLinks(R('r_fet3'))+citeLinks(R('r_fet1')):citeLinks(R('r_fet1'))}
  ${big?`<div class="t-title-s">${t('fn_cfdT')}</div><div class="t-body-s muted">${t('fn_cfdFamily')}</div>${step('doc',st.fz.doc,t('fn_cfdDoc'),t('fn_cfdDocH'))}${step('reg',st.fz.reg,t('fn_cfdReg'),t('fn_cfdRegH'))}${step('perm',st.fz.perm,t('fn_cfdPerm'),t('fn_cfdPermH'))}`
   :`${F({id:'fn_fzDisp',label:t('fn_fetalDisp'),kind:'select',options:['family','hospital','undecided'].map(k=>[k,t('fn_disp_'+k)]),value:f.disposition==='burial'?'family':f.disposition})}${MH.files.attach({module:'funeral',entity:'fetal',entityId:f.id,title:t('fn_fetalLetter'),sensitive:true})}`}
  <div class="t-title-s">${t('fn_ritesT')}</div><div class="t-body-s muted">${t('fn_ritesHelp')}</div>${RITES.map(k=>step('r_'+k,!!r[k],t('fn_rite_'+k),'')).join('')}</div></div>
  ${foot(`${f.status==='open'?`<button class="btn outlined st" data-act="fn_fetalClose" data-id="${f.id}">${t('fn_fetalClose')}</button>`:''}<button class="btn filled st" data-act="fn_fetalSave2">${t('fn_save')}</button>`)}`)}
/* ---- targets next to legal deadlines ---- */
const tgLine=k=>{const n=k==='reg'?W5.tg.reg:k==='ret'?W5.tg.ret:k==='med'?W5.tg.med:0;return n?`<div class="t-body-s fn-target">${ms('flag','sm')}${esc(t(k==='med'?'fn_tgHours':'fn_tgDays',{n}))}</div>`:''};
function targetsCard(){const g=W5.tg;return `<div class="card outlined fn-card"><div class="section-h" style="margin:0"><div class="t-title-m">${t('fn_zipT')}</div>${canM()?tbtn('fn_zip',t('fn_edit')):''}</div><div class="t-body-m">${esc(W5.zip||t('fn_zipNone'))}</div><div class="t-body-s muted">${t('fn_zipHelp')}</div></div><div class="card outlined fn-card"><div class="section-h" style="margin:0"><div class="t-title-m">${t('fn_polT')}</div>${canM()?tbtn('fn_pol',t('fn_edit')):''}</div><div class="t-body-m ${W5.pol?'':'muted'}" style="white-space:pre-wrap">${esc(W5.pol||t('fn_polNone'))}</div><div class="t-body-s muted">${t('fn_polHelp')}</div></div><div class="card outlined fn-card"><div class="section-h" style="margin:0"><div class="t-title-m">${t('fn_tgT')}</div>${canM()?tbtn('fn_targets',t('fn_edit')):''}</div><div class="t-body-m muted">${t('fn_tgHelp')}</div>
 ${kv('description',t('fn_due_reg'),esc(g.reg?t('fn_tgDays',{n:g.reg}):t('fn_tgNone')))}${kv('stethoscope',t('fn_due_med'),esc(g.med?t('fn_tgHours',{n:g.med}):t('fn_tgNone')))}${kv('assignment_return',t('fn_due_ret'),esc(g.ret?t('fn_tgDays',{n:g.ret}):t('fn_tgNone')))}</div>`}
function targetsDlg(err={}){const g=W5.tg;openDlg(head(t('fn_tgT'))+`<div class="dlg-body"><p class="t-body-m muted" style="margin:0 0 12px">${t('fn_tgHelp')}</p><div class="form">
 ${F({id:'fn_tgReg',label:t('fn_tgRegL'),kind:'number',value:g.reg||'',err:err.reg,help:t('fn_tgRegH'),optional:true,attrs:'min="0" max="8"'})}${F({id:'fn_tgMed',label:t('fn_tgMedL'),kind:'number',value:g.med||'',err:err.med,help:t('fn_tgMedH'),optional:true,attrs:'min="0" max="15"'})}${F({id:'fn_tgRet',label:t('fn_tgRetL'),kind:'number',value:g.ret||'',err:err.ret,help:t('fn_tgRetH'),optional:true,attrs:'min="0" max="10"'})}</div></div>${foot(`<button class="btn filled st" data-act="fn_tgSave">${t('fn_save')}</button>`)}`)}

/* ---- deliveries and audit-ready forms ---- */
function deliveryCard(c){const x=X(c),guide=x.guideAt||(c.arr&&c.arr.guideAt);
 const row=(k,at)=>`<div class="switch-row"><div><div class="t-body-l">${t('fn_dl_'+k)}</div><div class="t-body-s muted">${at?esc(t('fn_c_givenAt',{d:dt(new Date(at))})):t('fn_dlNot')}</div></div><button type="button" class="switch ${at?'on':''}" role="switch" aria-checked="${!!at}" aria-label="${esc(t('fn_dl_'+k))}" data-act="fn_deliver" data-k="${k}"></button></div>`;
 return `<div class="card outlined fn-card"><div class="t-title-m">${t('fn_dlT')}</div>${row('guide',guide)}${row('decl',x.declAt)}<div class="t-body-s muted">${t('fn_formsList')}</div></div>`}

/* ---- secure family link (staff) ---- */
const linkState=l=>l.revoked?['neutral','fn_ls_revoked']:new Date(l.expiresAt)<nowD()?['neutral','fn_ls_expired']:l.locked?['info','fn_ls_locked']:l.confirmedAt?(l.appliedAt?['ok','fn_ls_applied']:['ok','fn_ls_confirmed']):l.lastOpenedAt?['warn','fn_ls_opened']:['warn','fn_ls_sent'];
const famChanged=(c,l)=>{if(!l||!l.confirmedAt)return [];const a=famAnswers(l);return FAMK.filter(k=>a[k]&&String(fval(c,k)||'')!==a[k])};
function famCard(c){const ls=W5.links[c.id]||[];const l=ls[0];const chg=l&&l.appliedAt?famChanged(c,l):[];
 const body=l?`<div class="fn-tags"><span class="tag ${linkState(l)[0]}">${t(linkState(l)[1])}</span></div><div class="t-body-m muted">${esc(t('fn_linkExp',{d:dt(new Date(l.expiresAt))}))}</div>${l.confirmedAt?`<div class="t-body-m">${esc(t('fn_linkConf',{n:l.signName||'',d:dt(new Date(l.confirmedAt))}))}</div>`:''}
  <div class="btn-row">${l.answers?tbtn('fn_famReview',t('fn_famReview'),'rate_review'):''}${!l.revoked?tbtn('fn_famLock',t(l.locked?'fn_famUnlock':'fn_famLockB'),l.locked?'lock_open':'lock'):''}${!l.revoked?`<button class="btn text has-icon st" data-act="fn_famRevoke" data-id="${l.id}">${ms('link_off')}${t('fn_famRevoke')}</button>`:''}</div>`:`<div class="t-body-m muted">${t('fn_famNone')}</div>`;
 return sideCard('family_restroom',t('fn_famT'),(chg.length?`<div class="fn-warn" role="status">${ms('sync_problem')}<span>${esc(t('fn_famChg',{n:chg.length}))} <button class="btn text st" data-act="fn_famReconf">${t('fn_famReconf')}</button></span></div>`:'')+body,tbtn('fn_famNew',t('fn_famNew'),'add_link'))}
function famNewDlg(){openDlg(head(t('fn_famNew'))+`<div class="dlg-body"><p class="t-body-m muted" style="margin:0 0 12px">${t('fn_famNewHelp')}</p><div class="form">${F({id:'fn_flDays',label:t('fn_famDays'),help:t('fn_famDaysHelp'),autofocus:true,kind:'select',options:[[1,t('fn_daysN',{n:1})],[3,t('fn_daysN',{n:3})],[7,t('fn_daysN',{n:7})],[14,t('fn_daysN',{n:14})]],value:3})}</div></div>${foot(`<button class="btn filled st" data-act="fn_famCreate">${t('fn_famCreate')}</button>`)}`)}
function famLinkShown(url){openDlg(head(t('fn_famReadyT'))+`<div class="dlg-body"><div class="form">${F({id:'fn_flUrl',label:t('fn_famUrl'),value:url,dir:'ltr',attrs:'readonly'})}</div><div class="fn-warn" role="note">${ms('info')}<span>${t('fn_famSendNote')}</span></div><div class="t-body-s muted">${t('fn_famOnce')}</div></div><div class="dlg-foot"><button class="btn text st" data-act="closeDlg">${t('fn_close')}</button><button class="btn filled has-icon st" data-act="fn_famCopy">${ms('content_copy')}${t('fn_famCopy')}</button></div>`)}
const FAMK=['f1','f2','f3','f4','f9','f11','f12','f13','f14','f16','f17','f18','f19','f20','f21','f22','f23','f24','f25','f26','f27','f28','f31','f34','f35','f38'];
const FAMDOC_V='2026-11';
function famDocText(a,caseName){const L_=[`Family information for the death certificate of ${caseName}`,''];for(const k of FAMK)if(a[k]){const r=VS11.find(y=>y[1]===k);L_.push(`${r[0]} ${r[2]}: ${a[k]}`)}
 L_.push('','Right to control disposition (California Health and Safety Code section 7100)',`Person with the right to decide: ${a.rn||'-'}`,`Relationship: ${a.rr||'-'}`,`Category in the section 7100 order: ${a.rc||'-'}`,'','I confirm this information is true and correct to the best of my knowledge.');return L_.join('\n')}
const famSig=l=>{try{return l.sigData?JSON.parse(l.sigData):null}catch(e){return null}};
function famAnswers(l){try{const a=JSON.parse(l.answers||'{}');return a&&typeof a==='object'?a:{}}catch(e){return {}}}
function famReviewDlg(){const c=cur(),l=(W5.links[c.id]||[])[0];if(!l)return;const a=famAnswers(l);const lk=signed(c);
 const rows=FAMK.filter(k=>a[k]).map(k=>{const r=VS11.find(y=>y[1]===k),old=String(fval(c,k)||'');return `<div class="li"><span class="fn-no num">${esc(r[0])}</span><span class="grow"><div class="t-body-s muted">${esc(MH.lang==='ar'?r[3]:r[2])}</div><div class="t-body-l" dir="ltr">${esc(a[k])}${old&&old!==a[k]?` <span class="t-body-s muted">(${esc(t('fn_famWas',{v:old}))})</span>`:''}</div></span></div>`}).join('');
 const rtc=a.rn?kv('gavel',t('fn_g_rtc'),esc([a.rn,a.rr,a.rc?a.rc+'. '+t('fn_rtc'+a.rc):''].filter(Boolean).join(' · '))):'';
 const sg=famSig(l);st.famSigOk=null;if(sg)MH.sign.verify(sg,famDocText(a,c.name.en)).then(ok=>{const e=document.getElementById('fn_sigChk');if(e)e.innerHTML=ok?`<span class="tag ok">${ms('verified','sm')}${t('fn_sigOk')}</span>`:`<span class="tag bad">${t('fn_sigBad')}</span>`});
 openDlg(head(t('fn_famReview'))+`<div class="dlg-body">${sg?`<div id="fn_sigChk" class="fn-tags"></div>${kv('draw',t('sg_certBy'),esc(sg.name+' · '+sg.relation+' · '+sg.method))}<img alt="${esc(t('sg_signT'))}" src="${esc(sg.sig)}" style="max-width:240px;max-height:80px;background:#fff;border-radius:8px">`:''}${l.confirmedAt?`<div class="phone-note">${ms('verified')}<div class="t-body-m">${esc(t('fn_linkConf',{n:l.signName||'',d:dt(new Date(l.confirmedAt))}))}</div></div>`:`<div class="fn-warn">${ms('pending')}<span>${t('fn_famNotConf')}</span></div>`}${lk?`<div class="fn-warn">${ms('lock')}<span>${t('fn_famWsLocked')}</span></div>`:''}${rtc}<div class="list">${rows||`<div class="empty">${t('fn_famNoAns')}</div>`}</div></div>
 <div class="dlg-foot"><button class="btn text st" data-act="closeDlg">${t('fn_close')}</button>${l.confirmedAt&&!lk?`<button class="btn filled has-icon st" data-act="fn_famApply">${ms('input')}${t('fn_famApply')}</button>`:''}</div>`)}

async function famPdf(c,l,a,sg){try{const text=famDocText(a,c.name.en);if(!await MH.sign.verify(sg,text))return snack(t('fn_sigBad'),'error');
 const blob=await MH.sign.pdf({title:'Family information and declaration',org:orgName(),docText:text,result:sg,serverAt:l.confirmedAt});
 await MH.files.upload({module:'funeral',entity:'case',entityId:c.id},blob,{name:'Family information - signed '+isoDay(nowD())+'.pdf',sensitive:true});MH.files.refresh({module:'funeral',entity:'case',entityId:c.id});snack(t('fn_pdfSaved'),'picture_as_pdf')}
 catch(e){snack(t('fn_pdfFail',{e:(e&&e.message)||''}),'error')}}
/* ---- secure family link (public page at #f/fn.<token>) ---- */
const PS={token:null,h:'',status:'idle',d:null,ans:{},mode:'form',attest:false,sign:'',err:'',busy:false};
async function psLoad(token){Object.assign(PS,{token,status:'loading',d:null,ans:{},mode:'form',attest:false,sign:'',err:''});
 try{PS.h=await MH.pub.hash(token);const r=await MH.db.q('FnFamilyGet',{h:PS.h},{org:false});const l=r.fnFamilyLinks[0];
  if(!l){PS.status='gone'}else{PS.d=l;PS.ans=famAnswers(l);try{PS.chg=JSON.parse(l.changedKeys||'[]')}catch(e){PS.chg=[]}PS.sign=l.signName||'';PS.status='ok';MH.db.m('FnFamilyOpened',{orgId:l.org.id,h:PS.h},{org:false}).catch(()=>{})}}
 catch(e){PS.status='err';PS.err=e.message||''}render()}
const PF=[['about',['f1','f2','f3','f4','f9','f11','f12','f13','f14','f16','f17','f18','f19']],['home',['f20','f21','f22','f23','f24','f25']],['family',['f28','f31','f34','f35','f38']],['you',['f26','f27']]];
const pLbl=k=>{const r=VS11.find(y=>y[1]===k);return MH.lang==='ar'?r[3]:r[2]};
function pField(k){if((PS.chg||[]).includes(k))return `<div class="fn-chg"><span class="tag warn">${ms('edit','sm')}${t('fn_pChanged')}</span>${pField0(k)}</div>`;return pField0(k)}
function pField0(k){const v=PS.ans[k]||'',ro=PS.d&&PS.d.locked;const id='fnp_'+k;
 if(k==='f12')return F({id,label:pLbl(k),kind:'select',options:[['',t('fn_choose')],...['Never married','Married','Divorced','Widowed','Unknown'].map(x=>[x,x])],value:v,attrs:ro?'disabled':''});
 if(k==='f11'||k==='f14')return F({id,label:pLbl(k),kind:'select',options:[['',t('fn_choose')],['Yes','Yes'],['No','No'],['Unknown','Unknown']],value:v,attrs:ro?'disabled':''});
 if(k==='f4')return F({id,label:pLbl(k),value:v,help:'MM/DD/YYYY',dir:'ltr',attrs:'inputmode="numeric"'+(ro?' disabled':'')});
 return F({id,label:pLbl(k),value:v,dir:'auto',help:['f1','f2','f3','f28','f31','f35'].includes(k)?t('fn_pLatin'):k==='f26'?t('fn_pInfHelp'):'',attrs:ro?'disabled':''})}
function psView(token){if(PS.token!==token){psLoad(token);return MH.loadingView()}
 if(PS.status==='loading')return MH.loadingView();
 if(PS.status==='gone')return MH.emptyView('link_off',t('fn_pGone'),t('fn_pGoneSub'));
 if(PS.status==='err')return MH.errorView({message:PS.err||t('fn_pErr')});
 const d=PS.d,nm=d.funeralCase.name,ro=d.locked;
 const head_=`<div class="card outlined fn-card"><div class="t-body-m muted">${esc(d.org.name)}</div><div class="t-headline">${esc(t('fn_pTitle',{n:nm}))}</div><div class="t-body-m">${t('fn_pIntro')}</div>${d.confirmedAt?`<div class="phone-note">${ms('verified')}<div class="t-body-m">${esc(t('fn_pConfirmed',{d:dt(new Date(d.confirmedAt))}))}</div></div>`:''}${ro?`<div class="fn-warn">${ms('lock')}<span>${t('fn_pLocked')}</span></div>`:''}${PS.err?errBox(PS.err):''}</div>`;
 if(PS.mode==='review'){const names=['f1','f2','f3','f28','f31','f35'].filter(k=>PS.ans[k]);
  return head_+`<div class="card outlined fn-card"><div class="t-title-m">${t('fn_pReviewT')}</div><div class="t-body-m muted">${t('fn_pReviewSub')}</div>${names.map(k=>`<div class="fn-namecheck"><div class="t-label-l muted">${esc(pLbl(k))}</div>${letters(PS.ans[k])}</div>`).join('')}
   <div class="list">${PF.flatMap(([,ks])=>ks).filter(k=>PS.ans[k]&&!names.includes(k)).map(k=>`<div class="li"><span class="grow"><div class="t-body-s muted">${esc(pLbl(k))}</div><div class="t-body-l">${esc(PS.ans[k])}</div></span></div>`).join('')}</div>
   ${PS.ans.rn?kv('gavel',t('fn_g_rtc'),esc([PS.ans.rn,PS.ans.rr].filter(Boolean).join(' · '))):''}
   <div class="t-body-s muted">${esc(t('sg_excluded'))}</div>
   <div class="btn-row"><button class="btn text st" data-act="fn_pBack">${t('fn_pBack')}</button><button class="btn filled has-icon st" data-act="fn_pConfirm">${ms('verified')}${t('fn_pConfirm')}</button></div></div>`}
 return head_+PF.map(([g,ks])=>`<div class="card outlined fn-card"><div class="t-title-m">${t('fn_pg_'+g)}</div><div class="form">${ks.map(pField).join('')}</div></div>`).join('')
  +`<div class="card outlined fn-card"><div class="t-title-m">${t('fn_g_rtc')}</div><div class="t-body-m">${t('fn_pRtcHelp')}</div><ol class="t-body-m fn-ul">${[1,2,3,4,5,6,7,8,9].map(i=>`<li>${t('fn_rtc'+i)}</li>`).join('')}</ol>
   <div class="form">${F({id:'fnp_rn',label:t('fn_rtcName'),value:PS.ans.rn||'',attrs:ro?'disabled':''})}${F({id:'fnp_rr',label:t('fn_relation'),value:PS.ans.rr||'',attrs:ro?'disabled':''})}${F({id:'fnp_rc',label:t('fn_rtcCat'),kind:'select',options:RTC(),value:PS.ans.rc||0,attrs:ro?'disabled':''})}</div></div>`
  +(ro?'':`<div class="btn-row"><button class="btn tonal st" data-act="fn_pSave">${t('fn_pSave')}</button><button class="btn filled st" data-act="fn_pReview">${t('fn_pReviewBtn')}</button></div>`)}
document.addEventListener('input',e=>{const id=e.target&&e.target.id||'';if(id.startsWith('fnp_')&&PS.d){if(id==='fnp_sign')PS.sign=e.target.value;else PS.ans[id.slice(4)]=e.target.value}});
document.addEventListener('change',e=>{const id=e.target&&e.target.id||'';if(id.startsWith('fnp_')&&PS.d&&id!=='fnp_sign')PS.ans[id.slice(4)]=e.target.value});
const psAnswers=()=>{const a={};for(const [k,v] of Object.entries(PS.ans))if(v!==''&&v!=null&&v!=='0')a[k]=String(v).trim().slice(0,300);return JSON.stringify(a)};
async function psCall(op,vars,el,ok){if(PS.busy)return;PS.busy=true;if(el)el.disabled=true;PS.err='';
 try{await MH.db.m(op,{orgId:PS.d.org.id,h:PS.h,...vars},{org:false});ok&&ok()}catch(e){PS.err=e.message||t('fn_pErr')}finally{PS.busy=false;render()}}
MH.pub.route('fn',{view:psView});

const A5={
 fn_facAdd:()=>facDlg(),
 fn_facSave:async(d,el)=>{const v={name:V('fn_faName'),kind:V('fn_faKind'),addr:V('fn_faAddr'),phone:V('fn_faPhone')},e={};if(v.name.length<2)e.name=t('fn_err_name');if(v.addr.length<5)e.addr=t('fn_err_addr');if(e.name||e.addr)return facDlg(e,v);
  await mut('FnAddFacility',{name:v.name,kind:v.kind,address:v.addr,phone:v.phone},{btn:el,close:'own',success:t('fn_facSaved'),icon:'local_hospital'})},
 fn_facDel:async(d,el)=>{const f=facOf(d.id);if(f)await mut('FnDeleteFacility',{id:f.id},{btn:el,success:t('fn_facDeleted')})},
 fn_edrs:()=>{const c=cur();if(!c)return;load('zip');if(signed(c))return snack(t('fn_wsLocked'),'lock');edrsWizard().open()},
 fn_edrsSign:()=>{if(!canM())return snack(t('fn_signManage'),'lock');openDlg(head(t('fn_edrsSignBtn'))+`<div class="dlg-body"><p class="t-body-m" style="margin:0">${t('fn_edrsSignQ')}</p></div>${foot(`<button class="btn filled has-icon st" data-act="fn_edrsSignGo">${ms('lock')}${t('fn_edrsSignBtn')}</button>`)}`)},
 fn_edrsSignGo:async(d,el)=>{await mut('FnEdrsSigned',{caseId:cur().id},{btn:el,close:'own',success:t('fn_edrsSignedSnack'),icon:'lock'})},
 fn_amend:()=>{if(!canM())return snack(t('fn_amendManage'),'lock');amendDlg()},
 fn_amendSave:async(d,el)=>{const c=cur(),v={item:V('fn_amItem'),nv:V('fn_amNew'),why:V('fn_amWhy')},e={};if(!v.item)e.item=t('fn_err_pick');if(!v.nv)e.nv=t('fn_e_amNew');if(v.why.length<3)e.why=t('fn_e_amWhy');if(Object.keys(e).length)return amendDlg(e,v);
  const k=VS11.find(r=>r[0]===v.item)[1];const prev=(W5.am[c.id]||[]).filter(a=>a.item===v.item).pop();
  await mut('FnAddAmendment',{caseId:c.id,item:v.item,oldValue:String(prev?prev.newValue:(fval(c,k)||'')).slice(0,300),newValue:v.nv,reason:v.why},{btn:el,close:'own',success:t('fn_amendSaved'),icon:'edit_note'})},
 fn_exc:()=>excDlg(),
 fn_excSave:async(d,el)=>{const flags={};for(const k of FLAGS)if(V('fn_xf_'+k))flags[k]=V('fn_xn_'+k)||'';
  await mut('FnSetHold',{caseId:cur().id,holdCoroner:!!V('fn_xHold'),holdWaitFor:V('fn_xWait')||'',flags},{btn:el,close:'own',success:t('fn_excSaved')})},
 fn_fetalNew:()=>fetalDlg(),
 fn_fetalSave:async(d,el)=>{const v={name:V('fn_ftName'),phone:V('fn_ftPhone'),weeks:V('fn_ftWeeks'),on:V('fn_ftOn'),fac:V('fn_ftFac'),disp:V('fn_ftDisp'),notes:V('fn_ftNotes')},e={};
  if(v.name.length<2)e.name=t('fn_err_name');if(digits(v.phone)<10)e.phone=t('fn_err_phone');if(!(Number.isInteger(+v.weeks)&&+v.weeks>=1&&+v.weeks<=44))e.weeks=t('fn_e_weeks');if(!v.on||v.on>isoDay(nowD()))e.on=t('fn_err_date');
  if(Object.keys(e).length)return fetalDlg(e,v);
  await mut('FnAddFetal',{parentName:v.name,phone:v.phone,weeks:+v.weeks,deliveredOn:v.on,facility:v.fac||'',disposition:v.disp,notes:v.notes||''},{btn:el,close:'own',success:t('fn_fetalSaved'),icon:'child_care'})},
 fn_fetalOpen:d=>fetalCaseDlg(d.id),
 fn_fetalSave2:async(d,el)=>{const z=st.fz,big=z.weeks>=20,on=k=>!!V('fn_fz_'+k);const rites={};for(const k of RITES)rites[k]=on('r_'+k);
  const doc=big&&on('doc'),reg=big&&on('reg'),perm=big&&on('perm');if(reg&&!doc||perm&&!reg)return snack(t('fn_e_cfdOrder'),'error');
  await mut('FnSaveFetal',{id:z.id,weeks:z.weeks,rites,cfdDoctor:doc,cfdRegistered:reg,cfdPermit:perm,disposition:big?z.disp:(V('fn_fzDisp')||z.disp)},{btn:el,close:'own',success:t('fn_fetalSaved')})},
 fn_pol:()=>{if(!canM())return snack(t('fn_needManage'),'lock');openDlg(head(t('fn_polT'))+`<div class="dlg-body"><p class="t-body-m muted" style="margin:0 0 12px">${t('fn_polHelp')}</p>${F({id:'fn_polTxt',label:t('fn_polT'),kind:'textarea',value:W5.pol,optional:true,attrs:'maxlength="2000" style="height:120px"'})}</div>${foot(`<button class="btn filled st" data-act="fn_polSave">${t('fn_save')}</button>`)}`)},
 fn_polSave:async(d,el)=>{await mut('FnSaveGhuslPolicy',{ghuslPolicy:V('fn_polTxt')||''},{btn:el,close:'own',success:t('fn_polSaved')})},
 fn_fetalClose:async(d,el)=>{const f=W5.fetal.find(x=>x.id===d.id);if(f)await mut('FnCloseFetal',{id:f.id,disposition:f.disposition},{btn:el,close:'own',success:t('fn_fetalClosed')})},
 fn_targets:()=>{if(!canM())return snack(t('fn_needManage'),'lock');targetsDlg()},
 fn_tgSave:async(d,el)=>{const n=(id,max)=>{const v=V(id);return v===''?0:+v},v={reg:n('fn_tgReg'),med:n('fn_tgMed'),ret:n('fn_tgRet')},e={};
  if(!(Number.isInteger(v.reg)&&v.reg>=0&&v.reg<=8))e.reg=t('fn_e_tgReg');if(!(Number.isInteger(v.med)&&v.med>=0&&v.med<=15))e.med=t('fn_e_tgMed');if(!(Number.isInteger(v.ret)&&v.ret>=0&&v.ret<=10))e.ret=t('fn_e_tgRet');if(Object.keys(e).length)return targetsDlg(e);
  await mut('FnSaveTargets',{targetRegDays:v.reg,targetRetDays:v.ret,targetMedHours:v.med},{btn:el,close:'own',success:t('fn_tgSaved')})},
 fn_deliver:async(d,el)=>{const c=cur(),x=X(c),guide=x.guideAt||(c.arr&&c.arr.guideAt)||null;const now=nowD().toISOString();
  const g=d.k==='guide'?(guide?null:now):(guide?new Date(guide).toISOString():null),dc=d.k==='decl'?(x.declAt?null:now):(x.declAt||null);
  await mut('FnSetDeliveries',{caseId:c.id,guideAt:g,declAt:dc},{btn:el,success:t('fn_dlSaved')})},
 fn_famNew:()=>{st.famChg=[];famNewDlg()},
 fn_famReconf:()=>{const c=cur();st.famChg=famChanged(c,(W5.links[c.id]||[])[0]);famNewDlg()},
 fn_famCreate:async(d,el)=>{const c=cur(),days=+V('fn_flDays')||3,token=MH.pub.newToken('fn'),h=await MH.pub.hash(token);
  const pre={};for(const k of FAMK){const v=String(fval(c,k)||'').trim();if(v&&v!=='—')pre[k]=v}if(c.rtc.name){pre.rn=c.rtc.name;pre.rr=c.rtc.rel;pre.rc=String(c.rtc.cat||'')}
  const r=await mut('FnCreateFamilyLink',{caseId:c.id,h,days,answers:JSON.stringify(pre),changed:JSON.stringify(st.famChg||[])},{btn:el,success:t('fn_famCreated'),icon:'add_link'});if(r){st.famUrl=MH.pub.url(token);famLinkShown(st.famUrl)}},
 fn_famCopy:async()=>{try{await navigator.clipboard.writeText(st.famUrl||V('fn_flUrl'));snack(t('fn_famCopied'),'content_copy')}catch(e){const i=document.getElementById('fn_flUrl');if(i){i.select();snack(t('fn_famCopyManual'),'content_copy')}}},
 fn_famLock:async(d,el)=>{const c=cur(),l=(W5.links[c.id]||[])[0];if(l)await mut('FnLockFamilyLink',{caseId:c.id,id:l.id,locked:!l.locked},{btn:el,success:t(l.locked?'fn_famUnlocked':'fn_famLocked')})},
 fn_famRevoke:async(d,el)=>{const c=cur();await mut('FnRevokeFamilyLink',{caseId:c.id,id:d.id},{btn:el,success:t('fn_famRevoked'),icon:'link_off'})},
 fn_famReview:()=>famReviewDlg(),
 fn_famApply:async(d,el)=>{const c=cur(),l=(W5.links[c.id]||[])[0];if(!l)return;const a=famAnswers(l);
  const values={...c.v};for(const k of FAMK)if(a[k])values[k]=a[k];for(const k in values){if(NOSTORE.has(k)||values[k]===String(prefill(c,k)||''))delete values[k]}
  if(!await MH.mutate('FnSaveCertWorksheet',{caseId:c.id,status:['cp','fd'].includes(c.docs.vs11)?c.docs.vs11:'ip',values},{btn:el}))return;
  if(a.rn&&+a.rc){if(!await MH.mutate('FnSaveCompliance',{caseId:c.id,coronerStatus:c.cor||'unknown',medicalCertifiedAt:c.medAt?c.medAt.toISOString():null,birthDate:c.dob?isoDay(c.dob):null,refrigerated:!!c.refrig,gplGiven:!!c.gpl,containerRule:c.box,
   feName:c.fe.name||null,feLicense:c.fe.lic||null,feAddress:c.fe.addr||null,fdName:c.fd.name||null,fdLicense:c.fd.lic||null,rtcName:a.rn,rtcRelation:a.rr||null,rtcCategory:+a.rc},{btn:el}))return}
  const r=await mut('FnFamilyApplied',{caseId:c.id,id:l.id},{btn:el,close:'own',success:t('fn_famApplied'),icon:'input'});
  const sg=famSig(l);if(r&&sg)famPdf(c,l,a,sg)},
 fn_pAttest:(d,el)=>{PS.attest=!PS.attest;el.setAttribute('aria-checked',PS.attest);const b=el.querySelector('.cb');b.classList.toggle('on',PS.attest);b.innerHTML=PS.attest?ms('check'):''},
 fn_pSave:(d,el)=>psCall('FnFamilySave',{answers:psAnswers()},el,()=>{snack(t('fn_pSaved'),'save')}),
 fn_pReview:()=>{PS.mode='review';PS.err='';render();window.scrollTo(0,0)},
 fn_pBack:()=>{PS.mode='form';render()},
 fn_pConfirm:()=>{const ans=psAnswers(),nm=PS.d.funeralCase.name,inf=String(PS.ans.f26||'').split(',');
  MH.sign.open({id:'fnfam',title:t('fn_pSignT'),formId:'funeral.family',formVersion:FAMDOC_V,docText:famDocText(JSON.parse(ans),nm),initials:[t('fn_pIni1'),t('fn_pIni2')],signer:{name:(inf[0]||'').trim(),relation:(inf[1]||'').trim()},
   onDone:async res=>{let ok=false;await psCall('FnFamilyConfirm',{answers:ans,signName:res.name,attest:true,sigData:JSON.stringify(res)},null,()=>{ok=true;PS.d={...PS.d,confirmedAt:new Date().toISOString(),signName:res.name};PS.mode='form';snack(t('fn_pThanks'),'verified')});return ok}})}
};
const S5={
fn_fetalT:['Unborn baby','جنين'],fn_fetalNew:['Unborn baby','جنين'],fn_fetalHelp:['Start with the weeks of pregnancy: under 20 weeks there are no state steps; from 20 weeks the Certificate of Fetal Death applies.','ابدأ بأسابيع الحمل: قبل 20 أسبوعًا لا توجد إجراءات رسمية، ومن 20 أسبوعًا تُطلب شهادة وفاة الجنين.'],
fn_fetalWeeksHelp:['Completed weeks of pregnancy','أسابيع الحمل المكتملة'],fn_fetal20:['20 weeks or later','20 أسبوعًا أو أكثر'],fn_fetalU20:['Under 20 weeks','أقل من 20 أسبوعًا'],fn_open2:['Open','مفتوح'],
fn_fetalU20Note:['Under 20 weeks there is no certificate and no burial permit. Keep the hospital\'s or doctor\'s signed letter for the cemetery here.','قبل 20 أسبوعًا لا توجد شهادة ولا تصريح دفن. احفظ هنا خطاب المستشفى أو الطبيب الموقّع للمقبرة.'],fn_fetalLetter:['Hospital or doctor letter','خطاب المستشفى أو الطبيب'],
fn_disp_family:['Remains go with the family','يُسلَّم للعائلة'],fn_disp_hospital:['Stays with the hospital (pathology or disposal)','يبقى لدى المستشفى (الفحص أو التخلّص)'],
fn_cfdT:['Certificate of Fetal Death','شهادة وفاة الجنين'],fn_cfdFamily:['The parents give and sign their own details. The funeral home only passes them on and never enters data itself. No worksheet and no SSN step.','يقدّم الوالدان بياناتهما ويوقّعانها، وتنقلها دار الجنائز فقط دون إدخال أي بيانات بنفسها. لا ورقة عمل ولا خطوة رقم ضمان اجتماعي.'],
fn_cfdDoc:['Doctor completed the medical part','أكمل الطبيب الجزء الطبي'],fn_cfdDocH:['Within 15 hours of delivery (HSC §102975)','خلال 15 ساعة من الولادة (المادة 102975)'],fn_cfdReg:['Registered with the local registrar','سُجّلت لدى المسجّل المحلي'],fn_cfdRegH:['Within 8 days and before disposition (HSC §102950)','خلال 8 أيام وقبل التصرّف (المادة 102950)'],
fn_cfdPerm:['Disposition permit received','استُلم تصريح التصرّف'],fn_cfdPermH:['Needed before burial','مطلوب قبل الدفن'],fn_e_cfdOrder:['Do the steps in order: doctor, then registration, then permit.','نفّذ الخطوات بالترتيب: الطبيب، ثم التسجيل، ثم التصريح.'],
fn_ritesT:['Rites the family chose','الشعائر التي اختارتها العائلة'],fn_ritesHelp:['The family decides; the masjid accommodates either choice.','القرار للعائلة، ويستوعب المسجد أي اختيار.'],fn_rite_ghusl:['Ghusl','الغُسل'],fn_rite_kafan:['Kafan','التكفين'],fn_rite_salah:['Janazah prayer','صلاة الجنازة'],fn_rite_burial:['Burial','الدفن'],
fn_ghT:['Ghusl team and wishes','فريق الغُسل والرغبات'],fn_wishT:['Family wishes','رغبات العائلة'],fn_wish_zamzam:['Zamzam water','ماء زمزم'],fn_wish_kafur:['Camphor (kafur)','الكافور'],fn_wish_perfume:['Perfume','الطيب'],fn_wish_other:['Other (see notes)','أخرى (انظر الملاحظات)'],fn_wishNotes:['Notes on wishes','ملاحظات على الرغبات'],
fn_ownW:['Family has its own washers','للعائلة مغسّلون من طرفها'],fn_ownWHelp:['Only one masjid lead is sent','يُرسل قائد واحد فقط من المسجد'],fn_ghLead:['Lead','القائد'],fn_ghLeadHelp:['Only the lead is contacted. He brings his own helpers. Never message all volunteers.','يُتواصل مع القائد فقط، وهو يحضر مساعديه. لا تُراسل جميع المتطوعين أبدًا.'],
fn_ghHelpers:['Helpers (up to 2)','المساعدون (حتى 2)'],fn_ghHelpersHelp:['Optional: record the helpers the lead brings.','اختياري: سجّل المساعدين الذين يحضرهم القائد.'],fn_ghSave:['Save and contact the lead','الحفظ والتواصل مع القائد'],fn_ghSaved:['Saved. Contact {n} yourself: messaging is not connected, and no one else was messaged.','حُفظ. تواصل مع {n} بنفسك؛ المراسلة غير متصلة، ولم تُرسل رسالة لأي شخص آخر.'],
fn_err_lead:['Assign a ghusl lead first.','عيّن قائد الغُسل أولًا.'],fn_err_team3:['A team is at most 3: the lead and up to 2 helpers.','الفريق 3 أشخاص كحد أقصى: القائد ومساعدان.'],
fn_polT:['Masjid ghusl policy','سياسة الغُسل في المسجد'],fn_polNone:['Not written yet.','لم تُكتب بعد.'],fn_polHelp:['Written once and shown to staff at intake. Never record anyone\'s sect or school of thought.','تُكتب مرة واحدة وتظهر للموظفين عند الاستقبال. لا تُسجّل مذهب أي شخص أو طائفته أبدًا.'],fn_polSaved:['Policy saved','حُفظت السياسة'],
fn_naOk:['N/A or Unknown is accepted here','يُقبل هنا N/A أو Unknown'],fn_ssaWarn:['The passport name and the Social Security card name can differ (for example Ahmad and Al Ahmad). A mismatch fails the Social Security match, so use the spelling the family confirms.','قد يختلف الاسم في جواز السفر عنه في بطاقة الضمان الاجتماعي (مثل Ahmad وAl Ahmad). وعدم التطابق يُفشل مطابقة الضمان الاجتماعي، فاستخدم التهجئة التي تؤكّدها العائلة.'],
fn_nameSrc:['Spelling confirmed from','التهجئة مؤكَّدة من'],fn_src_both:['Passport and SSN card match','الجواز وبطاقة الضمان متطابقان'],fn_src_ssn:['Social Security card','بطاقة الضمان الاجتماعي'],fn_src_passport:['Passport (no SSN card)','جواز السفر (لا توجد بطاقة ضمان)'],fn_e_src:['Say which document the spelling comes from.','حدّد الوثيقة التي أُخذت منها التهجئة.'],
fn_certHome:['Died at home: the doctor\'s details are required.','وفاة في المنزل: بيانات الطبيب مطلوبة.'],fn_e_certName:['Enter the certifying doctor for a death at home.','أدخل الطبيب المصدِّق للوفاة في المنزل.'],
fn_famChg:['Staff changed {n} answers the family gave. The family must confirm the change.','غيّر الموظفون {n} من إجابات العائلة، ويجب أن تؤكّد العائلة التغيير.'],fn_famReconf:['Send for confirmation','إرسال للتأكيد'],fn_pChanged:['Changed by the masjid. Please check and confirm.','غيّره المسجد. يُرجى المراجعة والتأكيد.'],
fn_kin_spouse:['Spouse','الزوج أو الزوجة'],fn_kin_son:['Son','الابن'],fn_kin_daughter:['Daughter','الابنة'],fn_kin_father:['Father','الأب'],fn_kin_mother:['Mother','الأم'],fn_kin_brother:['Brother','الأخ'],fn_kin_sister:['Sister','الأخت'],fn_kin_relative:['Other relative','قريب آخر'],fn_kin_friend:['Friend','صديق'],fn_kin_staff:['Hospital or facility staff','موظف في المستشفى أو المنشأة'],
fn_wsKin:['Next of kin','أقرب الأقارب'],fn_dobAge:['Age is worked out from the dates','يُحسب العمر من التاريخين'],fn_wFac:['Hospital or facility','المستشفى أو المنشأة'],fn_wFacHelp:['Choosing one fills the place of death. Add places on the Facilities tab.','اختيار منشأة يملأ مكان الوفاة. أضف المنشآت في تبويب المنشآت.'],
fn_fac:['Facilities','المنشآت'],fn_facAdd:['Add facility','إضافة منشأة'],fn_facEmpty:['No facilities yet','لا توجد منشآت بعد'],fn_facEmptySub:['Add the hospitals, care homes and hospices you work with. Intake and the certifier address use them.','أضف المستشفيات ودور الرعاية ومراكز الرعاية التلطيفية التي تتعاملون معها، ويستخدمها الاستقبال وعنوان المصدِّق.'],
fn_facHelp:['The certifier address defaults to the facility address, never a home address.','يكون عنوان المصدِّق افتراضيًا عنوانَ المنشأة، وليس عنوان سكن أبدًا.'],fn_facName:['Facility name','اسم المنشأة'],fn_facKind:['Type','النوع'],fn_facAddr:['Street address, city','العنوان والمدينة'],fn_facAddrHelp:['The address on file with the state for this facility','عنوان المنشأة المسجّل لدى الولاية'],
fn_fk_hosp:['Hospital','مستشفى'],fn_fk_care:['Care home','دار رعاية'],fn_fk_hospice:['Hospice','رعاية تلطيفية'],fn_fk_other:['Other','أخرى'],fn_facSaved:['Facility added','أُضيفت المنشأة'],fn_facDeleted:['Facility removed','حُذفت المنشأة'],fn_delete:['Delete','حذف'],fn_err_addr:['Enter the street address and city.','أدخل العنوان والمدينة.'],
fn_edrsT:['Death certificate check','مراجعة شهادة الوفاة'],fn_edrsFinish:['Ready to sign in EDRS','جاهزة للتوقيع في EDRS'],fn_edrsGroupSub:['Check every item against the family\'s documents. Once signed in EDRS, a mistake needs a state amendment.','طابق كل بند مع وثائق العائلة. بعد التوقيع في EDRS يحتاج أي خطأ إلى تعديل رسمي من الولاية.'],
fn_ssnInWs:['Item 10 (Social Security number) is never stored here. Type it only in EDRS.','البند 10 (رقم الضمان الاجتماعي) لا يُحفظ هنا أبدًا، اكتبه في EDRS فقط.'],
fn_e_mdy:['Use MM/DD/YYYY, for example 03/07/1950.','استخدم الصيغة MM/DD/YYYY، مثل 03/07/1950.'],fn_e_hour:['Use 24-hour time with four digits, for example 1430.','استخدم نظام 24 ساعة بأربعة أرقام، مثل 1430.'],fn_e_latin:['Use English letters as on the ID (A–Z, space, hyphen, apostrophe).','استخدم الحروف الإنجليزية كما في الهوية (A–Z والمسافة والشرطة والفاصلة العليا).'],fn_e_zip:['Enter a 5-digit ZIP code.','أدخل رمزًا بريديًا من 5 أرقام.'],fn_e_ageCalc:['From the dates the age is {a}. Check the dates or the age.','العمر بحسب التاريخين {a}. راجع التاريخين أو العمر.'],
fn_namesT:['Spell the names','تهجئة الأسماء'],fn_namesSub:['Read each name letter by letter with the family, then switch it on.','اقرأ كل اسم حرفًا حرفًا مع العائلة، ثم فعّل التأكيد.'],fn_spellOk:['Spelling confirmed','تم تأكيد التهجئة'],fn_e_spell:['Read back and confirm every name before continuing.','اقرأ كل اسم وأكّده قبل المتابعة.'],
fn_ssnT:['Social Security number','رقم الضمان الاجتماعي'],fn_ssnSub:['Record only whether it was checked. The number itself is typed only in EDRS.','سجّل فقط حالة التحقق منه، أما الرقم نفسه فيُكتب في EDRS فقط.'],fn_ssnWarn:['A wrong number stops survivors\' benefits. Check it against the family\'s card or document.','الرقم الخاطئ يوقف استحقاقات الورثة. طابقه مع بطاقة العائلة أو وثيقتها.'],
fn_ssnQ:['SSN status','حالة رقم الضمان الاجتماعي'],fn_ssn_verified:['Verified against the family\'s document','تم التحقق منه من وثيقة العائلة'],fn_ssn_none:['No SSN (non-US)','لا يوجد رقم (غير أمريكي)'],fn_ssn_unknown:['Unknown — follow up','غير معروف، تجب المتابعة'],fn_e_ssn:['Choose the SSN status.','اختر حالة رقم الضمان الاجتماعي.'],
fn_certT:['Certifier','المصدِّق'],fn_certSub:['Staff only: details come from hospital staff, never from the family.','للموظفين فقط: تُؤخذ البيانات من موظفي المستشفى، لا من العائلة.'],fn_certName:['Doctor or nurse practitioner','الطبيب أو الممرض الممارس'],fn_certFac:['Facility','المنشأة'],fn_certAddr:['Certifier address (facility)','عنوان المصدِّق (المنشأة)'],
fn_certAddrHelp:['EDRS may pull the address on the license, which can be a home. Use the facility address.','قد يجلب EDRS العنوان المسجّل في الترخيص وقد يكون عنوان سكن، فاستخدم عنوان المنشأة.'],fn_e_certAddr:['Enter the facility address for the certifier.','أدخل عنوان المنشأة للمصدِّق.'],fn_backupT:['Backup or covering doctor','الطبيب البديل أو المناوب'],
fn_readyT:['Ready to sign','جاهزة للتوقيع'],fn_readyNote:['After signing in EDRS, mark it signed here. The worksheet then locks and later changes are recorded as amendments.','بعد التوقيع في EDRS علّمها موقّعة هنا، فتُقفل ورقة العمل وتُسجَّل أي تغييرات لاحقة كتعديلات.'],fn_readySaved:['Ready to sign in EDRS','جاهزة للتوقيع في EDRS'],
fn_edrsCardT:['EDRS death certificate','شهادة الوفاة في EDRS'],fn_edrsSigned:['Signed · locked','موقّعة · مقفلة'],fn_edrsReady:['Ready to sign','جاهزة للتوقيع'],fn_edrsNot:['Not checked','لم تُراجع'],fn_edrsNotSub:['Check the worksheet step by step and read the names back before signing.','راجع ورقة العمل خطوة بخطوة واقرأ الأسماء قبل التوقيع.'],
fn_edrsReadySub:['Reviewed {d} by {n}','رُوجعت {d} بواسطة {n}'],fn_edrsSignedSub:['Signed {d} by {n}','وُقّعت {d} بواسطة {n}'],fn_edrsCheck:['Check and get ready','المراجعة والتجهيز'],fn_edrsSignBtn:['Mark signed in EDRS','تعليمها موقّعة في EDRS'],
fn_edrsSignQ:['Mark this certificate as signed in EDRS? The worksheet locks for good; corrections become amendments.','هل تريد تعليم الشهادة موقّعة في EDRS؟ ستُقفل ورقة العمل نهائيًا، وتصبح التصحيحات تعديلات.'],fn_edrsSignedSnack:['Signed. The worksheet is locked.','وُقّعت، وأُقفلت ورقة العمل.'],
fn_wsLocked:['Signed in EDRS: this worksheet is locked. Record an amendment for any correction.','موقّعة في EDRS: ورقة العمل مقفلة. سجّل تعديلًا لأي تصحيح.'],fn_amended:['Amended','معدَّل'],
fn_amendT:['Amendments','التعديلات'],fn_amendAdd:['Record an amendment','تسجيل تعديل'],fn_amendHelp:['A signed certificate is corrected through a state amendment. Record what changed and why.','تُصحَّح الشهادة الموقّعة بتعديل رسمي من الولاية. سجّل ما تغيّر وسببه.'],fn_amItem:['Item','البند'],fn_amNew:['Correct value','القيمة الصحيحة'],fn_amWhy:['Reason','السبب'],fn_amWhyHelp:['For example: middle name misspelled; corrected from passport','مثلًا: خطأ في الاسم الأوسط، صُحّح من جواز السفر'],
fn_e_amNew:['Enter the correct value.','أدخل القيمة الصحيحة.'],fn_e_amWhy:['Say why it changed.','اذكر سبب التغيير.'],fn_amendSaved:['Amendment recorded','سُجّل التعديل'],
fn_excT:['Exceptions','الحالات الاستثنائية'],fn_excBtn:['Exceptions','الاستثناءات'],fn_holdQ:['Coroner case — body not released yet','حالة طب شرعي: لم يُسلَّم الجثمان بعد'],fn_holdHelp:['Pauses ghusl and transfer until released.','يوقف الغُسل والنقل حتى التسليم.'],fn_holdWait:['Waiting for','بانتظار'],fn_holdWaitHelp:['For example: autopsy, toxicology, investigator call','مثلًا: التشريح، أو التحاليل، أو اتصال المحقّق'],
fn_holdTag:['Coroner hold','احتجاز لدى الطب الشرعي'],fn_holdFor:['waiting for {w}','بانتظار {w}'],fn_flagsT:['Other exceptions','استثناءات أخرى'],fn_flagNote:['Note','ملاحظة'],fn_excSaved:['Exceptions saved','حُفظت الاستثناءات'],
fn_fl_docWait:['Waiting for doctor\'s signature','بانتظار توقيع الطبيب'],fn_fl_rtcDispute:['Family disagrees on who decides','خلاف عائلي حول صاحب القرار'],fn_fl_outArea:['Death outside our county','وفاة خارج مقاطعتنا'],fn_fl_indigent:['Family cannot pay','العائلة لا تستطيع الدفع'],fn_fl_noKin:['No next of kin found','لم يُعثر على أقارب'],
fn_err_hold:['The coroner has not released the body yet. Clear the hold under Exceptions first.','لم يسلّم الطبيب الشرعي الجثمان بعد. أزل الاحتجاز من الاستثناءات أولًا.'],
fn_fetalParent:['Parent\'s name','اسم الوالد أو الوالدة'],fn_fetalWeeks:['Weeks of pregnancy','أسابيع الحمل'],fn_fetalOn:['Date','التاريخ'],fn_fetalDisp:['Disposition','التصرّف'],
fn_disp_burial:['Burial','الدفن'],fn_disp_undecided:['Not decided','لم يُقرَّر'],fn_e_weeks:['Enter the completed weeks of pregnancy (1 to 44).','أدخل أسابيع الحمل المكتملة (من 1 إلى 44).'],
fn_fetalSaved:['Record saved','حُفظ السجل'],fn_fetalClose:['Close','إغلاق'],fn_fetalClosed:['Record closed','أُغلق السجل'],fn_weeksN:['{n} weeks','{n} أسابيع'],
fn_tgT:['Our targets','أهدافنا'],fn_tgHelp:['Optional. Shown next to the legal deadline; the law still decides.','اختياري. يظهر بجانب الموعد القانوني، والقانون هو الحاكم.'],fn_tgDays:['Our target: {n} days','هدفنا: {n} أيام'],fn_tgHours:['Our target: {n} hours','هدفنا: {n} ساعات'],fn_tgNone:['No target','لا هدف'],
fn_tgRegL:['Register the death within (days)','تسجيل الوفاة خلال (أيام)'],fn_tgRegH:['Legal limit 8 days (HSC §102775)','الحد القانوني 8 أيام (المادة 102775)'],fn_tgMedL:['Medical certification within (hours)','التصديق الطبي خلال (ساعات)'],fn_tgMedH:['Legal limit 15 hours (HSC §102800)','الحد القانوني 15 ساعة (المادة 102800)'],
fn_tgRetL:['Return the permit within (days after burial)','إعادة التصريح خلال (أيام بعد الدفن)'],fn_tgRetH:['Legal limit 10 days (HSC §103080)','الحد القانوني 10 أيام (المادة 103080)'],fn_e_tgReg:['Enter 0 to 8.','أدخل من 0 إلى 8.'],fn_e_tgMed:['Enter 0 to 15.','أدخل من 0 إلى 15.'],fn_e_tgRet:['Enter 0 to 10.','أدخل من 0 إلى 10.'],fn_tgSaved:['Targets saved','حُفظت الأهداف'],
fn_dlT:['Given to the family','ما سُلّم للعائلة'],fn_dl_guide:['Bureau Consumer Guide','دليل المستهلك الصادر عن المكتب'],fn_dl_decl:['Declaration (right to control disposition)','إقرار حق التصرّف في الجثمان'],fn_dlNot:['Not recorded','لم يُسجَّل'],fn_dlSaved:['Saved','حُفظ'],
fn_formsList:['Keep signed copies in the case files below: release authorization, embalming accept/decline, preneed disclosure, death certificate worksheet, contract, General Price List, Consumer Guide and declaration.','احفظ النسخ الموقّعة في ملفات الحالة أدناه: تفويض الاستلام، وقبول التحنيط أو رفضه، وإفصاح الترتيب المسبق، وورقة عمل شهادة الوفاة، والعقد، وقائمة الأسعار العامة، ودليل المستهلك، والإقرار.'],
fn_famT:['Family form','نموذج العائلة'],fn_famNone:['Send the family a secure link to fill in what they know.','أرسل للعائلة رابطًا آمنًا لتملأ ما تعرفه.'],fn_famNew:['New link','رابط جديد'],fn_famNewHelp:['Anyone with the link can fill this case\'s family form until it expires, is turned off, or you lock it. It never shows other cases.','يستطيع من لديه الرابط ملء نموذج العائلة لهذه الحالة حتى تنتهي صلاحيته أو يُعطَّل أو تقفله. ولا يعرض أي حالة أخرى.'],
fn_famDays:['Valid for','صالح لمدة'],fn_famDaysHelp:['Starts at 3 days. Choose 1 to 14 days; the link stops working after that.','تبدأ بـ3 أيام. اختر من 1 إلى 14 يومًا، ويتوقف الرابط بعدها.'],fn_signManage:['Only Funeral managers can mark it signed.','يعلّمها موقّعة مديرو الجنائز فقط.'],fn_amendManage:['Only Funeral managers can record amendments.','يسجّل التعديلات مديرو الجنائز فقط.'],fn_daysN:['{n} days','{n} أيام'],fn_famCreate:['Create link','إنشاء الرابط'],fn_famCreated:['Link created','أُنشئ الرابط'],fn_famReadyT:['Copy the family link','نسخ رابط العائلة'],fn_famUrl:['Family link','رابط العائلة'],
fn_famSendNote:['Email and text messages are not connected yet, so nothing was sent. Copy the link and send it to the family yourself.','البريد الإلكتروني والرسائل النصية غير متصلة بعد، فلم يُرسل شيء. انسخ الرابط وأرسله للعائلة بنفسك.'],fn_famOnce:['For security the link is shown only now. If it is lost, create a new one.','لأسباب أمنية يظهر الرابط الآن فقط، وإن ضاع فأنشئ رابطًا جديدًا.'],
fn_famCopy:['Copy link','نسخ الرابط'],fn_famCopied:['Link copied','نُسخ الرابط'],fn_famCopyManual:['Link selected. Copy it with your keyboard.','حُدّد الرابط، انسخه بلوحة المفاتيح.'],fn_famReview:['Review answers','مراجعة الإجابات'],fn_famLockB:['Lock','قفل'],fn_famUnlock:['Unlock','فتح القفل'],fn_famRevoke:['Turn off','تعطيل'],
fn_famLocked:['Form locked. The family can no longer change it.','أُقفل النموذج، ولم يعد بإمكان العائلة تغييره.'],fn_famUnlocked:['Form unlocked','فُتح قفل النموذج'],fn_famRevoked:['Link turned off','عُطّل الرابط'],fn_famNotConf:['The family has not confirmed yet.','لم تؤكّد العائلة بعد.'],fn_famNoAns:['No answers yet.','لا إجابات بعد.'],
fn_famWas:['was {v}','كان {v}'],fn_famApply:['Use in the case','استخدامها في الحالة'],fn_famApplied:['Family answers added to the worksheet','أُضيفت إجابات العائلة إلى ورقة العمل'],fn_famWsLocked:['The worksheet is signed and locked; record differences as amendments.','ورقة العمل موقّعة ومقفلة، فسجّل الفروق كتعديلات.'],
fn_linkExp:['Expires {d}','تنتهي {d}'],fn_linkConf:['Confirmed by {n} on {d}','أكّدها {n} في {d}'],fn_ls_revoked:['Turned off','معطّل'],fn_ls_expired:['Expired','منتهي الصلاحية'],fn_ls_locked:['Locked','مقفل'],fn_ls_applied:['Used in the case','استُخدم في الحالة'],fn_ls_confirmed:['Confirmed by the family','أكّدته العائلة'],fn_ls_opened:['Opened','فُتح'],fn_ls_sent:['Not opened yet','لم يُفتح بعد'],
fn_famHome:['Family form confirmed: {n}','أكّدت العائلة النموذج: {n}'],fn_famHomeSub:['Review the answers and use them in the case','راجع الإجابات واستخدمها في الحالة'],
fn_pTitle:['Information for {n}','بيانات {n}'],fn_pIntro:['Please fill in what you know. These answers go on the death certificate, so spell names exactly as on official documents. Leave anything you do not know empty.','يُرجى ملء ما تعرفونه. تُستخدم هذه الإجابات في شهادة الوفاة، فاكتبوا الأسماء تمامًا كما في الوثائق الرسمية، واتركوا فارغًا ما لا تعرفونه.'],
fn_pg_about:['About your loved one','عن الفقيد'],fn_pg_home:['Home address','عنوان السكن'],fn_pg_family:['Spouse and parents','الزوج والوالدان'],fn_pg_you:['About you','عنك'],fn_pLatin:['English letters, exactly as on the ID or passport','بالحروف الإنجليزية تمامًا كما في الهوية أو الجواز'],fn_pInfHelp:['Your name and how you are related','اسمك وصلة قرابتك'],
fn_pRtcHelp:['California law says who makes the decisions about the burial, in this order, unless the deceased left written directions. Tell us who that is in your family.','يحدّد قانون كاليفورنيا من يتخذ قرارات الدفن بهذا الترتيب، ما لم يترك المتوفى تعليمات مكتوبة. أخبرونا من هو في عائلتكم.'],
fn_pSave:['Save for later','الحفظ للمتابعة لاحقًا'],fn_pSaved:['Saved. You can come back with the same link.','حُفظ. يمكنكم العودة بالرابط نفسه.'],fn_pReviewBtn:['Review and confirm','المراجعة والتأكيد'],fn_pReviewT:['Check and confirm','المراجعة والتأكيد'],fn_pReviewSub:['Read each name letter by letter. A spelling mistake on a death certificate needs a government amendment to fix.','اقرأوا كل اسم حرفًا حرفًا، فخطأ التهجئة في شهادة الوفاة يحتاج إلى تعديل حكومي لتصحيحه.'],
fn_pSignName:['Type your full name','اكتب اسمك الكامل'],fn_pSignHelp:['This is your electronic confirmation','هذا تأكيدك الإلكتروني'],fn_pAttest:['I confirm this information is true and correct to the best of my knowledge.','أؤكد أن هذه المعلومات صحيحة ودقيقة على حدّ علمي.'],fn_pBack:['Back to the form','العودة إلى النموذج'],fn_pConfirm:['Sign','توقيع'],
fn_pSignErr:['Type your full name to confirm.','اكتب اسمك الكامل للتأكيد.'],fn_pAttestErr:['Tick the confirmation box to continue.','ضع علامة في مربع التأكيد للمتابعة.'],fn_pThanks:['Thank you. Your answers were sent to the masjid.','شكرًا لكم، أُرسلت إجاباتكم إلى المسجد.'],
fn_pConfirmed:['Confirmed {d}. You can still correct answers until the masjid locks the form.','أُكّد في {d}. ما زال بإمكانكم تصحيح الإجابات حتى يقفل المسجد النموذج.'],fn_pLocked:['The masjid has locked this form. Call them to change anything.','أقفل المسجد هذا النموذج، فاتصلوا به لتغيير أي شيء.'],
fn_sigOk:['Signature matches these answers','التوقيع مطابق لهذه الإجابات'],fn_sigBad:['The answers changed after signing; ask the family to sign again','تغيّرت الإجابات بعد التوقيع؛ اطلب من العائلة التوقيع مجددًا'],fn_pdfSaved:['Signed PDF saved to the case files','حُفظ ملف PDF الموقّع في ملفات الحالة'],fn_pdfFail:['The signed PDF could not be saved to the case files: {e}','تعذّر حفظ ملف PDF الموقّع في ملفات الحالة: {e}'],fn_pSignT:['Sign the family information','توقيع بيانات العائلة'],fn_pIni1:['Information for the death certificate','بيانات شهادة الوفاة'],fn_pIni2:['Right to control disposition (HSC §7100)','حق التصرّف في الجثمان (المادة 7100)'],
fn_pGone:['This link has expired or was turned off','انتهت صلاحية هذا الرابط أو عُطّل'],fn_pGoneSub:['Ask the masjid to send you a new link.','اطلبوا من المسجد إرسال رابط جديد.'],fn_pErr:['Something went wrong. Try again in a moment.','حدث خطأ، حاولوا مرة أخرى بعد قليل.']
};
const EN5={},AR5={};for(const k in S5){EN5[k]=S5[k][0];AR5[k]=S5[k][1]}

/* ---- state facility list (CDPH/HCAI open data, static, lazy) and federal doctor directory (NPPES via our proxy) ---- */
const FTYPE={hosp:'hosp',snf:'care',clhf:'care',hospice:'hospice'};
const waitData=async k=>{load(k);for(let i=0;i<100&&DATA[k].s==='loading';i++)await new Promise(r=>setTimeout(r,100));return DATA[k].s==='ok'};
function originPt(){const z=W5.zip||'';return z&&DATA.zip.s==='ok'?DATA.zip.z[z]||null:null}
function facDist(f,o){if(!o)return null;const p=f.lat&&f.lng?[+f.lat,+f.lng]:DATA.zip.z[f.zip];return p?hav(o,p):null}
const SS={q:{},html:{}};
const ssBox=ctx=>`<div class="fn-ss"><div class="fn-dirform">${F({id:'fn_ss_'+ctx,label:t('fn_ssQ'),value:SS.q[ctx]||'',help:W5.zip?t('fn_ssNear',{z:W5.zip}):t('fn_ssNoZip'),attrs:'autocomplete="off"'})}<button type="button" class="btn tonal has-icon st" data-act="fn_ssFind" data-c="${ctx}">${ms('search')}${t('fn_ssFind')}</button></div><div id="fn_ssRes_${ctx}" class="list" aria-live="polite">${SS.html[ctx]||''}</div></div>`;
const npiBox=k=>`<div class="fn-npi"><div class="fn-dirform">${F({id:'fn_npiQ_'+k,label:t('fn_npiQ'),value:'',help:t('fn_npiHelp'),attrs:'autocomplete="off"'})}<button type="button" class="btn tonal has-icon st" data-act="fn_npiFind" data-k="${k}">${ms('person_search')}${t('fn_npiFind')}</button></div><div id="fn_npiRes_${k}" class="list" aria-live="polite"></div></div>`;
const A6={
 fn_ssFind:async(d,el)=>{const raw=V('fn_ss_'+d.c)||'',q=raw.toLowerCase();SS.q[d.c]=raw;const put=h=>{SS.html[d.c]=h;const b=document.getElementById('fn_ssRes_'+d.c);if(b)b.innerHTML=h};put(`<div class="t-body-m muted">${t('fn_loading')}</div>`);
  const ok=await waitData('fac');await waitData('zip');if(!ok){put(`<div class="t-body-m muted">${t('fn_ssErr')}</div>`);return}
  const o=originPt(),rows=DATA.fac.rows.map((f,i)=>({...f,i})).filter(f=>!q||(/^\d{5}$/.test(q)?f.zip===q:(f.name+' '+f.city).toLowerCase().includes(q)));
  rows.forEach(f=>f.d=facDist(f,o));rows.sort((a,b)=>(a.d==null)-(b.d==null)||(a.d||0)-(b.d||0)||a.name.localeCompare(b.name));
  put(rows.slice(0,8).map(f=>`<button type="button" class="li st" data-act="fn_ssPick" data-c="${d.c}" data-i="${f.i}"><span class="lead sq lo">${ms(f.type==='hosp'?'local_hospital':f.type==='hospice'?'healing':'apartment')}</span><span class="grow"><div class="t-body-l">${esc(f.name)}</div><div class="t-body-s muted">${esc([t('fn_st_'+f.type),f.city,f.d!=null?t('fn_mi',{n:f.d<10?f.d.toFixed(1):Math.round(f.d)}):''].filter(Boolean).join(' · '))}</div></span></button>`).join('')||`<div class="t-body-m muted">${t('fn_ssNone')}</div>`
   +`<div class="t-body-s muted">${esc(t('fn_ssSrc',{d:DATA.fac.j.date||''}))}</div>`)},
 fn_ssPick:async(d,el)=>{const f=DATA.fac.rows[+d.i];if(!f)return;const addr=`${f.addr}, ${f.city}, CA ${f.zip}`;
  if(d.c==='fac'){SS.html.fac='';SS.q.fac=''}
  if(d.c==='fac')return mut('FnAddFacility',{name:f.name.slice(0,160),kind:FTYPE[f.type]||'other',address:addr,phone:f.phone},{btn:el,success:t('fn_facSaved'),icon:'local_hospital'});
  const set=(id,v)=>{const e=document.getElementById(id);if(e)e.value=v};set('fn_wPlace',f.name);set('fn_wPt',f.type==='hosp'?'hosp':'care');set('fn_wFac','');set('fn_wSAddr',addr);set('fn_wSPh',f.phone);
  SS.html[d.c]='';const box=document.getElementById('fn_ssRes_'+d.c);if(box)box.innerHTML=`<div class="fn-chosen">${ms('check_circle')}<span class="grow">${esc(f.name+' · '+addr)}</span><button type="button" class="btn text st" data-act="fn_ssSave" data-i="${d.i}">${t('fn_ssSave')}</button></div>`},
 fn_ssSave:async(d,el)=>{const f=DATA.fac.rows[+d.i];if(!f)return;await mut('FnAddFacility',{name:f.name.slice(0,160),kind:FTYPE[f.type]||'other',address:`${f.addr}, ${f.city}, CA ${f.zip}`,phone:f.phone},{btn:el,success:t('fn_facSaved'),icon:'local_hospital'});el.disabled=true},
 fn_npiFind:async(d,el)=>{const box=document.getElementById('fn_npiRes_'+d.k),raw=(V('fn_npiQ_'+d.k)||'').trim();if(!box)return;
  const parts=raw.includes(',')?raw.split(',').map(x=>x.trim()):raw.split(/\s+/).reverse();const last=parts[0]||'',first=raw.includes(',')?(parts[1]||''):parts.slice(1).reverse().join(' ');
  if(!/^[A-Za-z][A-Za-z' .-]*$/.test(last)){box.innerHTML=`<div class="t-body-m fn-need">${t('fn_npiBad')}</div>`;return}
  box.innerHTML=`<div class="t-body-m muted">${t('fn_loading')}</div>`;el.disabled=true;
  try{const r=await MH.files.call('files','/npi',{query:{orgId:MH.org.id,last,first,state:'CA'}});st.npi=r.results||[];
   box.innerHTML=st.npi.map((x,i)=>`<button type="button" class="li st" data-act="fn_npiPick" data-k="${d.k}" data-i="${i}"><span class="lead sq lo">${ms('stethoscope')}</span><span class="grow"><div class="t-body-l">${esc(x.name+(x.credential?', '+x.credential:''))}</div><div class="t-body-s muted">${esc([x.specialty,x.city?t('fn_npiCity',{c:x.city}):'','NPI '+x.npi].filter(Boolean).join(' · '))}</div></span></button>`).join('')||`<div class="t-body-m muted">${t('fn_npiNone')}</div>`}
  catch(e){box.innerHTML=`<div class="fn-warn" role="note">${ms('cloud_off')}<span>${esc(e&&e.status===429?e.message:t('fn_npiOff'))}</span></div>`}finally{el.disabled=false}},
 fn_npiPick:(d,el)=>{const x=(st.npi||[])[+d.i];if(!x)return;const set=(id,v)=>{const e=document.getElementById(id);if(e)e.value=v};const nm=x.name+(x.credential?', '+x.credential:'');
  if(d.k==='c'){set('fn_eCn',nm);set('fn_eNpi',x.npi);set('fn_eSpec',x.specialty)}else{set('fn_eBn',nm);set('fn_eBnpi',x.npi)}
  const box=document.getElementById('fn_npiRes_'+d.k);if(box)box.innerHTML=`<div class="fn-chosen">${ms('check_circle')}<span class="grow">${esc(nm+' · NPI '+x.npi)}</span></div><div class="t-body-s muted">${t('fn_npiAddrRule')}</div>`},
 fn_zip:()=>{if(!canM())return snack(t('fn_needManage'),'lock');openDlg(head(t('fn_zipT'))+`<div class="dlg-body"><p class="t-body-m muted" style="margin:0 0 12px">${t('fn_zipHelp')}</p>${F({id:'fn_zipV',label:t('fn_zipL'),value:W5.zip,optional:true,attrs:'inputmode="numeric" maxlength="5"',autofocus:true})}</div>${foot(`<button class="btn filled st" data-act="fn_zipSave">${t('fn_save')}</button>`)}`)},
 fn_zipSave:async(d,el)=>{const z=V('fn_zipV')||'';if(z&&!/^\d{5}$/.test(z))return snack(t('fn_e_zip'),'error');await mut('FnSaveMasjidZip',{masjidZip:z},{btn:el,close:'own',success:t('fn_zipSaved')})}
};
const S6b={fn_ssQ:['Search the California facility list','البحث في قائمة منشآت كاليفورنيا'],fn_ssFind:['Search','بحث'],fn_ssNear:['Nearest to ZIP {z} first. Type a name, city or ZIP.','الأقرب إلى الرمز البريدي {z} أولًا. اكتب اسمًا أو مدينة أو رمزًا بريديًا.'],fn_ssNoZip:['Set the masjid ZIP (Our targets) to sort by distance.','حدّد الرمز البريدي للمسجد (أهدافنا) للترتيب حسب المسافة.'],
fn_ssErr:['The state facility list could not be loaded. Use your own directory.','تعذّر تحميل قائمة منشآت الولاية، فاستخدم دليلكم.'],fn_ssNone:['No matches.','لا نتائج.'],fn_ssSrc:['Source: California Licensed Healthcare Facility Listing, {d}','المصدر: قائمة منشآت الرعاية الصحية المرخّصة في كاليفورنيا، {d}'],fn_ssSave:['Save to our directory','الحفظ في دليلنا'],
fn_st_hosp:['Hospital','مستشفى'],fn_st_snf:['Skilled nursing','تمريض متخصص'],fn_st_hospice:['Hospice','رعاية تلطيفية'],fn_st_clhf:['Congregate living','سكن رعاية جماعي'],fn_mi:['{n} mi','{n} ميل'],
fn_npiQ:['Find in the federal doctor directory','البحث في الدليل الفيدرالي للأطباء'],fn_npiHelp:['Last name, first name (California)','اسم العائلة، الاسم الأول (كاليفورنيا)'],fn_npiFind:['Find','بحث'],fn_npiBad:['Type the last name in English letters.','اكتب اسم العائلة بالحروف الإنجليزية.'],
fn_npiNone:['No doctors found. Check the spelling or type the details yourself.','لم يُعثر على أطباء. راجع التهجئة أو اكتب البيانات بنفسك.'],fn_npiOff:['Doctor lookup is not available yet. Type the doctor\'s details yourself.','البحث عن الأطباء غير متاح بعد. اكتب بيانات الطبيب بنفسك.'],fn_npiCity:['practices in {c}','يمارس في {c}'],
fn_npiAddrRule:['The certifier address stays the facility where the person died, never the doctor\'s listed address.','يبقى عنوان المصدِّق هو المنشأة التي توفي فيها الشخص، وليس العنوان المسجّل للطبيب.'],
fn_zipT:['Masjid ZIP','الرمز البريدي للمسجد'],fn_zipL:['ZIP code','الرمز البريدي'],fn_zipHelp:['Used only to list nearby facilities first (ZIP centroids, no map service).','يُستخدم فقط لعرض المنشآت القريبة أولًا (مراكز الرموز البريدية، دون خدمة خرائط).'],fn_zipSaved:['ZIP saved','حُفظ الرمز البريدي'],fn_zipNone:['Not set','غير محدد'],fn_ssOr:['Or pick from the state list','أو اختر من قائمة الولاية']};
for(const k in S6b){EN5[k]=S6b[k][0];AR5[k]=S6b[k][1]}

/* ---------- register ---------- */
register({
 key:'funeral',icon:'mosque',core:false,defaultOn:true,order:80,i18n:{en:{...EN,...EN2,...EN3,...EN4,...EN5},ar:{...AR,...AR2,...AR3,...AR4,...AR5}},onboarding,openRecord:(entity,id)=>{if(entity==='case'){st.caseId=id;st.ctab='over';st.tab='cases'}go('funeral')},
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
.fn-guide{display:flex;gap:12px;align-items:center;flex-wrap:wrap;border-radius:16px;background:var(--tertiary-container);color:var(--on-tertiary-container);padding:12px 16px}.fn-guide .grow{flex:1;min-width:160px}
.seg button:not(.on) .fn-segck{display:none}
.fn-spell{display:flex;flex-wrap:wrap;gap:4px;margin:4px 0 8px}.fn-spell b,.fn-spell i{min-width:28px;height:32px;display:grid;place-items:center;border-radius:6px;background:var(--surface-high);font-weight:700;font-size:16px;font-style:normal;padding:0 4px}.fn-spell i{color:var(--on-surface-variant)}.fn-namecheck{border-bottom:1px solid var(--outline-variant);padding-bottom:8px}.fn-ss,.fn-npi{display:grid;gap:4px}.fn-chosen{display:flex;gap:8px;align-items:center;padding:8px 12px;border-radius:12px;background:var(--surface-c)}.fn-chosen .grow{flex:1;min-width:0}.fn-target{display:flex;gap:4px;align-items:center;color:var(--primary)}.fn-fhelp{margin:0 0 8px}
.fn-say{display:flex;gap:12px;align-items:flex-start;border-radius:12px;background:var(--surface-c);padding:10px 12px}.fn-sayn{width:24px;height:24px;border-radius:50%;background:var(--primary);color:var(--on-primary);display:grid;place-items:center;font-size:12px;font-weight:700;flex:none}
.fn-addrow{display:grid;grid-template-columns:minmax(0,1fr) 96px auto;gap:8px;align-items:start}.fn-addrow .btn{margin-block-start:8px}
@media(max-width:599px){.fn-addrow{grid-template-columns:minmax(0,1fr) 80px}.fn-addrow .btn{grid-column:1/-1;justify-self:start;margin:0}}
.fn-line{align-items:center}.fn-line .grow{flex:1;min-width:0}.fn-due{min-height:48px}.fn-rep .tag{margin-top:4px}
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
   attention:[...A.flatMap(c=>(W5.links[c.id]||[]).filter(l=>l.confirmedAt&&!l.appliedAt&&!l.revoked).slice(0,1).map(()=>({icon:'family_restroom',tone:'hi',title:t('fn_famHome',{n:L(c.name)}),sub:t('fn_famHomeSub'),act:'fn_open',data:{id:c.id}}))),...A.map(c=>({icon:'mosque',tone:c.rel==='coroner'?'hi':c.rel==='pending'?'md':'pri',title:L(c.name),sub:t('fn_next',{s:t('fn_s_'+nextK(c))})+' · '+(compBad(c)?t('fn_compBad',{n:compBad(c)}):t('fn_stepOf',{a:doneN(c),b:7})),tag:{tone:c.rel==='released'?'info':c.rel==='coroner'?'bad':'warn',label:t('fn_rel_'+c.rel)},act:'fn_open',data:{id:c.id}}))]}},
 search(q){const R=[];if(!ready())return R;const m=o=>(o.en+' '+o.ar).toLowerCase().includes(q);
  st.cases.forEach(c=>m(c.name)&&R.push({icon:'mosque',title:L(c.name),sub:t('fn_tCase')+' · '+(isDone(c)?t('fn_fDone'):t('fn_next',{s:t('fn_s_'+nextK(c))})),act:'fn_open',data:{id:c.id}}));
  st.members.forEach(x=>m(x.n)&&R.push({icon:'volunteer_activism',title:L(x.n),sub:t('fn_tVol')+' · '+teamName(x.g),act:'fn_tab',data:{v:'teams'}}));
  const pq=q.replace(/\s/g,'');st.plots.forEach(p=>{const lbl=(p.sec+'-'+p.n).toLowerCase();(pq===lbl||pq===lbl.replace('-',''))&&p.st!=='avail'&&R.push({icon:'landscape',title:plotLbl(p.id),sub:t('fn_tPlot')+' · '+t(p.st==='occ'?'fn_occupied':'fn_reserved'),act:'fn_plotGo',data:{id:p.id}})});
  if(DATA.cem.s==='ok')DATA.cem.j.items.forEach(x=>(x.name+' '+x.city).toLowerCase().includes(q)&&R.push({icon:'landscape',title:x.name,sub:t('fn_dir')+' · '+x.city+', '+x.state,act:'fn_tab',data:{v:'dir'}}));
  return R.slice(0,5)},
 create(){if(!canE())return[];return[{icon:'phone_in_talk',label:t('fn_fcBtn'),act:'fn_fc'},{icon:'mosque',label:t('fn_newCase'),act:'fn_new'},{icon:'bookmark_add',label:t('fn_reservePlot'),act:'fn_reserve'},{icon:'savings',label:t('fn_gift'),act:'fn_gift'}]},
 fab(){if(!canE()||!ready())return null;if(st.caseId){const c=cur();if(st.ctab==='cust')return{icon:'add',label:t('fn_custAdd'),act:'fn_cust'};if(st.ctab==='comp')return{icon:'edit',label:t('fn_compEdit'),act:'fn_comp'};const k=c&&nextK(c);return k&&st.ctab==='over'?{icon:'check',label:t('fn_markNext'),act:'fn_stepDone',data:{k}}:null}
  if(st.tab==='dispatch')return st.vehicles.length&&st.staff.length?{icon:'add',label:t('fn_newTrip'),act:'fn_trip'}:null;if(st.tab==='dir'||st.tab==='rules')return null;if(st.tab==='prices')return canM()?{icon:'add',label:t('fn_priceAdd'),act:'fn_price'}:null;
  return st.tab==='teams'?{icon:'person_add',label:t('fn_mem'),act:'fn_mem'}:st.tab==='plots'?(st.sections.length?{icon:'bookmark_add',label:t('fn_reservePlot'),act:'fn_reserve'}:null):st.tab==='fund'?{icon:'add',label:t('fn_gift'),act:'fn_gift'}:{icon:'add',label:t('fn_newCase'),act:'fn_new'}},
 actions:Object.assign({
  fn_tab:d=>{st.tab=d.v;st.caseId=null;go('funeral')},
  fn_filter:d=>{st.filter=d.v;render()},
  fn_open:d=>{closeDlg();if(!d.id)return go('funeral');st.caseId=d.id;st.ctab='over';go('funeral')},
  fn_back:()=>{st.caseId=null;go('funeral')},
  fn_sec:d=>{st.sec=d.v;render()},
  fn_plotGo:d=>{const p=pOf(d.id);if(!p)return;st.caseId=null;st.tab='plots';st.sec=p.secId;go('funeral');plotDlg(d.id)},
  fn_step:d=>stepDlg(d.k),
  fn_stepSave:async(d,el)=>{await mut('FnStepAssign',{caseId:cur().id,step:d.k,responsible:val('fn_sBy')||null},{btn:el,close:'own',success:t('fn_stepSaved')})},
  fn_stepDone:async(d,el)=>{const c=cur(),k=d.k;const by=d.dlg?val('fn_sBy'):c.steps[k].by;
   const e=gate(c,k);if(e)return stepDlg(k,e,by);if(!by)return stepDlg(k,t('fn_err_by'),by);
   const op=k==='permit'?'FnPermitDone':k==='burial'?'FnBurialDone':['transport','ghusl','kafan'].includes(k)?'FnCareStepDone':'FnStepDone';const vars={caseId:c.id,responsible:by};if(op==='FnStepDone'||op==='FnCareStepDone')vars.step=k;
   await mut(op,vars,{btn:el,close:'own',success:t('fn_stepDoneSnack',{s:t('fn_s_'+k)})})},
  fn_stepUndo:async(d,el)=>{await mut('FnStepUndo',{caseId:cur().id,step:d.k},{btn:el,close:'own',success:t('fn_stepUndone',{s:t('fn_s_'+d.k)}),icon:'undo'})},
  fn_team:()=>{const c=cur(),x=X(c);const lead=x.ghuslLead&&c.team.includes(x.ghuslLead)?x.ghuslLead:'';st.gh={lead,help:c.team.filter(id=>id!==lead),own:!!x.ownWashers,w:{...(x.wishes||{})},notes:x.wishNotes||''};teamDlg()},
  fn_tsel:d=>{ghKeep();const h=st.gh.help,i=h.indexOf(d.id);if(i<0){if(h.length>=2)return teamDlg(t('fn_err_team3'));h.push(d.id)}else h.splice(i,1);teamDlg()},
  fn_ghW:d=>{ghKeep();st.gh.w[d.k]=!st.gh.w[d.k];teamDlg()},
  fn_ghOwn:()=>{ghKeep();st.gh.own=!st.gh.own;if(st.gh.own)st.gh.help=[];teamDlg()},
  fn_teamSave:async(d,el)=>{ghKeep();const c=cur(),g=st.gh;if(!g.lead)return teamDlg(t('fn_err_lead'));const want=[g.lead,...(g.own?[]:g.help.filter(x=>x!==g.lead))].slice(0,3);
   const add=want.filter(x=>!c.team.includes(x)),rem=c.team.filter(x=>!want.includes(x));const gen=MH.dlgGen();el.disabled=true;
   try{for(const id of rem)await MH.db.m('FnUnassignTeamMember',{caseId:c.id,memberId:id});for(const id of add)await MH.db.m('FnAssignTeamMember',{caseId:c.id,memberId:id});
    await MH.db.m('FnSaveGhusl',{caseId:c.id,ghuslLead:g.lead,wishes:g.w,wishNotes:g.notes,ownWashers:!!g.own});
    MH.refresh('funeral.');if(MH.dlgIsOpen()&&MH.dlgGen()===gen)closeDlg();const m=mOf(g.lead);snack(t('fn_ghSaved',{n:m?L(m.n):''}),'volunteer_activism');render()}catch(e){snack(e.message,'error');el.disabled=false}},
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
   const c=cur();await mut('FnRecordAnnouncement',{caseId:c.id,deceasedName:c.name.en,janazahAt:c.jan.at.toISOString(),janazahPrayer:c.jan.pr,place:c.jan.place,burialPlace:c.cem?burialName(c,'en'):null,note:st.note||null,channels:ch.join(',')},{btn:el,close:'own',success:t('fn_sent'),icon:'campaign'})},
  fn_pick:()=>A_pick(),
  fn_pickSec:d=>{st.sec=d.v;pickDlg()},
  fn_pickPlot:async(d,el)=>{const p=pOf(d.id),c=cur();if(p.st!=='avail'&&p.caseId!==c.id&&!(p.st==='res'&&!p.caseId))return fail(t('fn_notAvail'));await assignPlot(c,d.id,el)},
  fn_plot:d=>plotDlg(d.id),
  fn_plotAssign:async(d,el)=>{const cid=val('fn_pCase');if(!cid)return plotDlg(d.id,{cid:t('fn_err_case')});await assignPlot(cOf(cid),d.id,el)},
  fn_plotRes:async(d,el)=>{const v={name:val('fn_pName'),phone:val('fn_pPhone')},e={};if(!v.name)e.name=t('fn_err_name');if(digits(v.phone)<10)e.phone=t('fn_err_phone');if(e.name||e.phone)return plotDlg(d.id,e,v);
   const p=pOf(d.id);await mut('FnReservePlot',{sectionId:p.secId,number:p.n,holderName:v.name,holderPhone:v.phone},{btn:el,close:'own',success:t('fn_plotReserved',{p:plotLbl(d.id),n:v.name}),icon:'bookmark'})},
  fn_plotRel:async(d,el)=>{const p=pOf(d.id);await mut('FnReleasePlot',{sectionId:p.secId,number:p.n},{btn:el,close:'own',success:t('fn_released')})},
  fn_reserve:()=>{if(!ready()||!st.sections.length)return fail(t(canM()?'fn_emptySectionsSub':'fn_emptySectionsAsk'));reserveDlg()},
  fn_resSave:async(d,el)=>{const v={pid:val('fn_rPlot'),name:val('fn_pName'),phone:val('fn_pPhone')},e={};if(!v.pid)e.pid=t('fn_err_pid');if(!v.name)e.name=t('fn_err_name');if(digits(v.phone)<10)e.phone=t('fn_err_phone');
   if(Object.keys(e).length)return reserveDlg(e,v);const p=pOf(v.pid);
   const r=await mut('FnReservePlot',{sectionId:p.secId,number:p.n,holderName:v.name,holderPhone:v.phone},{btn:el,close:'own',success:t('fn_plotReserved',{p:plotLbl(v.pid),n:v.name}),icon:'bookmark'});
   if(r){st.tab='plots';st.caseId=null;st.sec=p.secId;go('funeral')}},
  fn_cost:d=>{const id=d.id||st.caseId;st.paidTmp=cOf(id).paid;costDlg(id)},
  fn_paidT:(d,el)=>{st.paidTmp=!st.paidTmp;el.classList.toggle('on',st.paidTmp);el.setAttribute('aria-checked',st.paidTmp)},
  fn_costSave:async(d,el)=>{const c=cOf(d.id),v=costVals();const nums=[...CK.map(k=>v[k]),v.fund].map(x=>x===''?0:Number(x));
   if(nums.some(x=>!isFinite(x)||x<0))return costDlg(d.id,t('fn_err_neg'),v);const tot=nums.slice(0,5).reduce((a,b)=>a+b,0)+(+c.cost.other||0),f=nums[5];
   if(f>tot)return costDlg(d.id,t('fn_err_fund'),v);if(f>bal()+c.fund)return costDlg(d.id,t('fn_err_bal',{a:money(bal()+c.fund)}),v);
   if(c.lines&&c.lines.length||c.cost.other)return mut('FnSaveStatement',{caseId:c.id,lines:{lines:c.lines||[]},status:['cp','fd'].includes(c.docs.sgs)?c.docs.sgs:'ip',...bucketVars(c.cost),fundCents:cents(f),familyPaid:!!st.paidTmp},{btn:el,close:'own',success:t('fn_costSaved')});
   await mut('FnSetCosts',{caseId:c.id,costKafan:cents(nums[0]),costTransport:cents(nums[1]),costPlot:cents(nums[2]),costOpen:cents(nums[3]),costPermit:cents(nums[4]),fundCents:cents(f),familyPaid:!!st.paidTmp},{btn:el,close:'own',success:t('fn_costSaved')})},
  fn_sheet:()=>sheetDlg(),
  fn_taz:()=>tazDlg(),
  fn_tazSave:async(d,el)=>{const v={where:val('fn_tWhere'),days:val('fn_tDays'),times:val('fn_tTimes')};if(!v.where)return tazDlg({where:t('fn_err_where')},v);
   const c=cur();const r=await mut('FnSetTaziyah',{caseId:c.id,tazWhere:v.where,tazDays:v.days||null,tazTimes:v.times||null},{btn:el,success:t('fn_tazSaved')});
   if(r){c.taz={where:TP(v.where),days:TP(v.days),times:TP(v.times)};sheetDlg()}},
  fn_contact:()=>contactDlg(),
  fn_contactSave:async(d,el)=>{const v={name:val('fn_kName'),rel:val('fn_kRel'),phone:val('fn_kPhone')},e={};if(!v.name)e.name=t('fn_err_name');if(digits(v.phone)<10)e.phone=t('fn_err_phone');if(e.name||e.phone)return contactDlg(e,v);
   await mut('FnAddContact',{caseId:cur().id,name:v.name,relation:v.rel||null,phone:v.phone},{btn:el,close:'own',success:t('fn_contactSaved')})},
  fn_new:()=>{st.ng='m';newDlg()},
  fn_ng:d=>{const v=newVals();st.ng=d.v;newDlg({},v)},
  fn_newSave:async(d,el)=>{const v=newVals(),e={};if(!v.name)e.name=t('fn_err_name');if(v.age!==''&&(!(+v.age>=0&&+v.age<=120)||!Number.isInteger(+v.age)))e.age=t('fn_err_age');
   if(!v.dod||v.dod>isoDay(new Date()))e.dod=t('fn_err_dod');if(!v.nok)e.nok=t('fn_err_name');if(digits(v.phone)<10)e.phone=t('fn_err_phone');
   if(Object.keys(e).length)return newDlg(e,v);
   const died=v.dod===isoDay(new Date())?new Date():new Date(v.dod+'T12:00');
   const r=await mut('FnCreateCase',{name:v.name,gender:st.ng,age:v.age===''?null:+v.age,diedAt:died.toISOString(),placeType:v.pt,placeName:v.place||null,releaseStatus:v.rel,coordinator:null,nokName:v.nok,nokRelation:v.nokRel||null,nokPhone:v.phone},{btn:el,close:'own',success:t('fn_opened',{t:teamName(st.ng)}),icon:'volunteer_activism'});
   if(r&&r.fnCase_insert){st.caseId=r.fnCase_insert.id;st.ctab='over';go('funeral')}},
  fn_gift:()=>giftDlg(),
  fn_giftSave:async(d,el)=>{const v={amt:val('fn_gAmt'),from:val('fn_gFrom')};const a=Number(v.amt);if(!(a>0))return giftDlg({amt:t('fn_err_amt')},v);
   const r=await mut('FnRecordGift',{amountCents:cents(a),source:v.from||null,receivedAt:new Date().toISOString()},{btn:el,close:'own',success:t('fn_giftSaved',{a:money(a)}),icon:'savings'});
   if(r&&MH.view==='funeral'){st.tab='fund';st.caseId=null;render()}},
  fn_mem:()=>memDlg(),
  fn_mG:d=>memDlg({},memVals(d.v)),
  fn_memSave:async(d,el)=>{const v=memVals(d.g),e={};if(!v.name)e.name=t('fn_err_name');if(digits(v.phone)<10)e.phone=t('fn_err_phone');if(e.name||e.phone)return memDlg(e,v);
   const r=await mut('FnAddTeamMember',{name:v.name,gender:v.g,phone:v.phone},{btn:el,close:'own',success:t('fn_memSaved',{n:v.name,t:teamName(v.g)}),icon:'person_add'});
   if(r){st.tab='teams';st.caseId=null;go('funeral')}}
 },A2,A3,A4,A5,A6),
 onInput(e){const id=e.target.id||'';
  if(id==='fn_wDob'||id==='fn_wDod'){const a=ageFrom(V('fn_wDob'),V('fn_wDod')),g=document.getElementById('fn_wAge');if(a&&g)g.value=a;return true}
  if(id==='fn_aNote'){st.note=e.target.value.trim();const p=$('#fn_prev');if(p)p.innerHTML=preview();return true}
  if(id.startsWith('fn_c_')||id==='fn_cFund'){const s=$('#fn_cSum');if(s)s.innerHTML=costSum(costVals());return true}
  return id.startsWith('fn_')},
 onChange(e){const id=e.target.id||'';
  if(id==='fn_wCn'){const k=pastKin().find(x=>x.name===e.target.value),ph=document.getElementById('fn_wCp'),rl=document.getElementById('fn_wCr');if(k){if(ph&&!ph.value)ph.value=k.phone||'';if(rl&&!rl.value&&k.rel)rl.value=k.rel}return true}
  if(id==='fn_e_f23'){const r=zipCity(e.target.value.slice(0,5)),ci=document.getElementById('fn_e_f21'),stt=document.getElementById('fn_e_f25');if(r){if(ci&&!ci.value)ci.value=r.city;if(stt&&!stt.value&&r.state==='CA')stt.value='California'}return true}
  if(id==='fn_wFac'){const f=facOf(e.target.value),p=document.getElementById('fn_wPlace'),pt=document.getElementById('fn_wPt');if(f&&p)p.value=f.name;if(f&&pt)pt.value=f.kind==='hosp'?'hosp':f.kind==='other'?'other':'care';return true}
  if(id==='fn_wDob'||id==='fn_wDod'){const a=ageFrom(V('fn_wDob'),V('fn_wDod')),g=document.getElementById('fn_wAge');if(a&&g)g.value=a;return true}
  if(id==='fn_rel'){const c=cur();if(c)mut('FnSetRelease',{caseId:c.id,releaseStatus:e.target.value},{success:t('fn_relSaved')});return true}
  if(id==='fn_dState'||id==='fn_dType'){st.dir[id==='fn_dState'?'state':'type']=e.target.value;st.dir.q=val('fn_dq');render();return true}
  if(id==='fn_tKind'){const v=tripVals(),c=cOf(v.caseId);if(c){if(v.kind==='first'){v.from=L(c.place)==='—'?'':L(c.place);v.to=PLACES.masjid()}else if(v.kind==='masjid'){v.from=PLACES.masjid();v.to=PLACES.hall()}else{v.from=PLACES.hall();v.to=c.cem?burialName(c):''}}tripDlg('',v);return true}
  return id.startsWith('fn_')}
});
MH.onOrgChange(()=>{W5.src=null;W5.x={};W5.links={};W5.fac=[];W5.fetal=[];W5.am={};Object.assign(st,{tab:'cases',caseId:null,ctab:'over',pickCem:null,_src:null,sec:null,cases:[],members:[],plots:[],sections:[],fund:{entries:[]},vehicles:[],staff:[],trips:[],prices:[],gpl:null,deeds:[],vlogs:[],day:0})});
})();
