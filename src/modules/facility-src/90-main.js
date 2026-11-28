/* ---------- page shell: section navigation ---------- */
const SECS=[['ops',[['dash','dashboard'],['req','inbox'],['wo','assignment'],['my','engineering'],['pm','event_repeat']]],['places',[['assets','inventory'],['loc','map'],['inv','inventory_2'],['vend','storefront']]],['campus',[['book','meeting_room'],['jan','cleaning_services'],['sec','shield_lock']]],['over',[['safe','health_and_safety'],['util','bolt'],['bud','account_balance']]]];
const SOON=['jan','sec','util','bud'];
const ALLSECS=SECS.flatMap(g=>g[1]);
const MAIN={dash:['fc_woNew','add','newWO'],req:['fc_scan','edit_note','openForm'],wo:['fc_woNew','add','newWO'],my:['fc_woNew','add','newWO'],pm:['fc_pmNew','add','newPM'],assets:['fc_astNew','add','addAsset'],loc:['fc_roomNew','add','addRoom'],inv:['fc_partNew','add','addPart'],vend:['fc_venNew','add','addVendor'],book:['fc_bkNew','add','book'],safe:['fc_compLib','library_add','addCaList']};
const soonView=()=>MH.emptyView('construction',tt('soonT'),tt('soonS'));
const secBadge=k=>k==='req'?REQS.filter(r=>r.status==='new').length:k==='wo'?openWOs().length:k==='my'?openWOs().filter(w=>w.who&&w.who===st.as&&dd(w.due)<=0).length:k==='safe'?COMP.filter(c=>compState(c)==='over').length:k==='book'?BK.filter(b=>b.status==='pending'&&dd(b.day)>=0).length:k==='inv'?PARTS.filter(isLow).length:0;
const VIEWS={dash:()=>vDash(),req:()=>vReq(),wo:()=>vWO(),my:()=>vMy(),pm:()=>vPM(),assets:()=>vAssets(),loc:()=>vLoc(),inv:()=>vInv(),vend:()=>vVend(),book:()=>vBook(),safe:()=>vSafe()};
/* one cached read of everything the module shows; re-shaped only when new data arrives */
let hydratedFrom=null;
const load=()=>MH.loader('facility.all',()=>MH.db.q('FcLoad',{}));
function ready(){const l=load();if(l.data&&l.data!==hydratedFrom){hydratedFrom=l.data;try{hydrate(l.data)}catch(e){console.error('[facility] hydrate',e)}
  setTimeout(()=>{const open=$('#dlg')&&$('#dlg').classList.contains('on');if(st.afterLoad){const f=st.afterLoad;st.afterLoad=null;f()}else if(open&&st.dlgFn&&$('#dlg').firstElementChild===st.dlgMark)redrawKeep(st.dlgFn)},0)}
 if(!wfT)wfT=setTimeout(paintWf,0);return l}
/* a background redraw of an open record dialog keeps what the person was typing (fields marked data-keep, and form fields) */
function redrawKeep(fn){const keep=[...document.querySelectorAll('#dlg [data-keep]')].map(e=>[e.id,e.value]);if(document.querySelector('#dlg [data-f]'))grab();fn();
 keep.forEach(([id,val])=>{const e=document.getElementById(id);if(e&&e.closest('#dlg')&&val!==''&&e.value!==val)e.value=val})}
/* workflow cards inside a dialog load on their own; repaint them in place when their data arrives (they hold no inputs) */
let wfT=0;function paintWf(){wfT=0;document.querySelectorAll('#dlg.on .fc_wfbox').forEach(el=>{let o;try{o=JSON.parse(el.dataset.wf)}catch(e){return}const h=MH.workflowCard(o);if(el.__h!==h){el.__h=h;el.innerHTML=h}})}
const wfBox=o=>`<div class="fc_wfbox" data-wf="${esc(JSON.stringify(o))}">${MH.workflowCard(o)}</div>`;
const filesCard=(entity,id,title,sensitive)=>MH.files.attach({module:'facility',entity,entityId:id,title,sensitive:!!sensitive,onChange:entity==='workorder'?(l=>{st.fileN[id]=l.length}):undefined});
function view(){const l=ready();
 if(!l.data)return MH.deptHead(tt('mod'))+(l.status==='error'?MH.errorView(l.error,'fc_reload'):MH.loadingView());
 const m=MAIN[st.sec];
 const rail=`<nav class="fc_rail" aria-label="${et('sections')}">${SECS.map(([g,items])=>`<div class="fc_rg">${et('g_'+g)}</div>${items.map(([k,ic])=>{const n=secBadge(k);return`<button class="fc_ri st ${st.sec===k?'on':''}" data-act="fc_sec" data-v="${k}" aria-current="${st.sec===k?'page':'false'}">${ms(ic)}<span class="grow">${et('sec_'+k)}</span>${SOON.includes(k)?`<span class="fc_soon">${et('soon')}</span>`:n?`<span class="fc_rb num">${n}</span>`:''}</button>`}).join('')}`).join('')}</nav>`;
 const chips=`<div class="chips fc_secs" role="tablist" aria-label="${et('sections')}">${ALLSECS.map(([k,ic])=>{const n=secBadge(k);return`<button class="chip st ${st.sec===k?'on':''}" role="tab" aria-selected="${st.sec===k}" data-act="fc_sec" data-v="${k}">${ms(ic)}${et('sec_'+k)}${n&&!SOON.includes(k)?` <span class="fc_rb num">${n}</span>`:''}</button>`}).join('')}</div>`;
 let body;try{body=SOON.includes(st.sec)?soonView():VIEWS[st.sec]()}catch(e){console.error('[facility]',e);body=`<div class="fc_errbox" role="alert">${ms('error')}<span>${et('viewErr')}</span></div>`}
 const mainBtn=m&&canE()?btn('filled desk-only','fc_main',tt(m[2]),m[1]):'';
 return MH.deptHead(tt('mod'),'go','departments',`<div class="btn-row">${btn('outlined','fc_scan',tt('report'),'qr_code_scanner',{id:''})}${mainBtn}</div>`)+(l.status==='error'?`<div class="fc_errbox" role="alert">${ms('cloud_off')}<span>${esc(l.error&&l.error.message||tt('loadErr'))}</span></div>`:'')+chips+`<div class="fc_shell">${rail}<div class="fc_body"><div class="fc_ttl"><h2 class="t-title-l">${et('sec_'+st.sec)}</h2><span class="t-body-m muted">${et('secd_'+st.sec)}</span></div>${body}</div></div>`}
function rr(keepQ){MH.render();if(MH.view!=='facility')return;if(keepQ){const i=$('#fc_q');if(i){i.focus();const n=i.value.length;try{i.setSelectionRange(n,n)}catch(e){}}}const c=document.querySelector('.fc_secs .chip.on');if(c&&!keepQ){const p=c.parentElement;p.scrollLeft=c.offsetLeft-p.clientWidth/2+c.clientWidth/2*(document.documentElement.dir==='rtl'?-1:1)}}
const goSec=(sec,patch={})=>{st.sec=sec;Object.assign(st,patch);if(MH.view!=='facility')MH.go('facility');else{rr();window.scrollTo(0,0)}};
const v=id=>{const e=$(id);return e?e.value:''};
const MH_isDesk=()=>matchMedia('(min-width:840px)').matches;
/* ---------- writes ---------- */
const dbm=(op,vars)=>MH.db.m(op,vars);
/* run one or more saved steps; on success refresh the data and show a message; on failure show the server's message */
async function seq(el,fn,ok,icon,opt={}){const b=el&&el.tagName==='BUTTON'?el:null;if(b){b.disabled=true;b.setAttribute('aria-busy','true')}
 const gen=MH.dlgGen(),fromDlg=MH.dlgIsOpen()&&(!b||!!b.closest('#dlg'));
 try{const r=await fn();if(opt.close&&fromDlg&&MH.dlgIsOpen()&&MH.dlgGen()===gen)closeDlg();if(opt.after)st.afterLoad=()=>opt.after(r);if(ok)snack(ok,icon||'check_circle');return r===undefined?true:r}
 catch(e){snack((e&&e.message)||t('genericErr'),'error');return null}
 finally{MH.refresh('facility.');MH.render();if(b&&b.isConnected){b.disabled=false;b.removeAttribute('aria-busy')}}}
const WRITE=new Set(['fc_woNew','fc_woEdit','fc_woSave','fc_woSt','fc_done','fc_signSave','fc_ck','fc_wzCampus','fc_rqEdit','fc_bulkSt','fc_bulkWho','fc_bulkWhoGo','fc_cmt','fc_tStart','fc_tStop','fc_labAdd','fc_ptAdd','fc_procPick','fc_procAdd','fc_rqOk','fc_rqNo','fc_rqNoGo','fc_rqMerge','fc_rqMergeGo','fc_pmGen','fc_pmGenAll','fc_pmOn','fc_pmNew','fc_pmEdit','fc_pmSave','fc_mRead','fc_mSave','fc_astNew','fc_astEdit','fc_astSave','fc_bldNew','fc_bldSave','fc_roomNew','fc_roomEdit','fc_roomSave','fc_partNew','fc_partEdit','fc_partSave','fc_adj','fc_adjSave','fc_lowPO','fc_poNew','fc_poAdd','fc_poDel','fc_poGo','fc_venNew','fc_venEdit','fc_venSave','fc_bkNew','fc_bkOk','fc_bkNo','fc_bkDel','fc_dep','fc_compLib','fc_compSave','fc_compWO','fc_main','fc_inspWO']);
const MANAGE=new Set(['fc_poCancel']);

/* ---------- actions ---------- */
const A={
 fc_reload:()=>{MH.invalidate('facility.');MH.render()},
 fc_sec:d=>{st.sel.clear();goSec(d.v)},fc_go:d=>{closeDlg();goSec(d.sec||'dash')},fc_goTab:d=>{closeDlg();const k={book:'bkTab',safe:'safeTab',inv:'invTab'}[d.sec];goSec(d.sec,k?{[k]:d.tab}:{})},
 fc_main:()=>{const m=MAIN[st.sec];if(m)A[m[0]]({id:''})},
 fc_fset:d=>{grab();st.f[d.k]=d.v;st.redraw({})},
 /* work orders */
 fc_woF:d=>{st.woF=d.v;st.sel.clear();rr()},fc_woX:d=>{st.woX[d.v]=!st.woX[d.v];rr()},fc_woT:d=>{st.woX.type=st.woX.type===d.v?'':d.v;rr()},
 fc_wo:d=>woDlg(d.id),
 fc_woNew:d=>{closeDlg();const a=d.asset&&asset(d.asset);openWOForm(a?{asset:a.id,room:a.room,ven:a.ven}:d.room?{room:d.room}:d.ven?{ven:d.ven}:null)},
 fc_woEdit:d=>{const w=wo(d.id);st.f={id:w.id,title:w.title,desc:w.desc,type:w.type,recur:w.recur,pri:w.pri,room:w.room,asset:w.asset,who:w.who,team:w.team,ven:w.ven,due:iso(w.due),steps:w.steps.map(s=>s.t).join('\n')};woForm()},
 fc_woSave:async(d,el)=>{grab();const f=st.f,e={},due=pd(f.due);if((f.title||'').trim().length<3)e.title=tt('eTitle');if(!f.room&&ROOMS.length)e.room=tt('eLoc');if(!due)e.due=tt('eDate');else if(!f.id&&dd(due)<0)e.due=tt('ePast');
  if(hasErr(e))return woForm(e);const steps=stepsOf(f.steps);const o={title:f.title.trim(),desc:f.desc.trim(),pri:f.pri,type:f.type,room:f.room,asset:f.asset,who:f.who.trim(),team:f.team,ven:f.ven,due,recur:f.recur};
  if(f.id){const w=wo(f.id);await seq(el,async()=>{await dbm('FcUpdateWorkOrder',{id:w.id,title:o.title,description:o.desc||null,priority:o.pri,kind:o.type,roomId:o.room||null,assetId:o.asset||null,assignee:o.who||null,team:o.team,vendorId:o.ven||null,dueOn:iso(due),recur:o.recur});
    for(const s of w.steps)if(!steps.includes(s.t))await dbm('FcDeleteWoStep',{id:s.id});
    let pos=Math.max(0,...w.steps.map(s=>s.pos));for(const s of steps)if(!w.steps.some(x=>x.t===s))await dbm('FcAddWoStep',{woId:w.id,position:++pos,text:s})},tt('saved'),null,{after:()=>woDlg(w.id)});st.f={};return}},
 fc_woSt:(d,el)=>setStatus(wo(d.id),d.s,el),
 fc_done:d=>signDlg(d.id),
 fc_signSave:async(d,el)=>{grab();const w=wo(st.f.wo),e={};if(w.steps.some(x=>!x.d))e.steps=1;if(!(st.f.by||'').trim())e.by=tt('eName');if(!st.f.ok)e.ok=tt('eSafe');if(hasErr(e))return signDlg(w.id,e);
  const by=st.f.by.trim(),note=st.f.note.trim();const r=await seq(el,()=>completeWO(w,by,note),null,null,{after:()=>woDlg(w.id)});if(r!==null){st.f={};snack(r?tt('doneNext',{c:'WO-'+String(st.lastN).padStart(4,'0')}):tt('doneMsg',{c:code(w)}),'task_alt')}},
 fc_ck:(d,el)=>{const w=wo(d.id),s=w.steps[+d.i];seq(el,()=>dbm('FcSetWoStep',{id:s.id,done:!s.d}))},
 fc_cmt:(d,el)=>{const w=wo(d.id),x=v('#fc_cm').trim();if(!x){st.cmErr=true;redrawKeep(()=>woDlg(w.id));return}seq(el,()=>dbm('FcAddWoComment',{woId:w.id,text:x}),tt('commented'),'chat').then(r=>{const c=$('#fc_cm');if(r&&c)c.value=''})},
 fc_tStart:(d,el)=>{const w=wo(d.id);const u=(st.sec==='my'&&MH.view==='facility'&&!$('#dlg').classList.contains('on'))?st.as:(v('#fc_lab_u')||w.who||st.as);const p=startTimer(w,u);if(p)seq(el,()=>p,tt('timerStarted'),'timer');else{rr();if($('#dlg').classList.contains('on'))woDlg(w.id);snack(tt('timerStarted'),'timer')}},
 fc_tStop:(d,el)=>{const w=wo(d.id);seq(el,()=>stopTimer(w)).then(m=>{if(m)snack(tt('timeLogged',{n:m}),'timer_off')})},
 fc_labAdd:(d,el)=>{const w=wo(d.id),m=+v('#fc_lab_m'),r=v('#fc_lab_r'),u=v('#fc_lab_u').trim();if(!Number.isInteger(m)||m<1||m>720||!u||(r!==''&&!(+r>=0))){st.labErr=true;redrawKeep(()=>woDlg(w.id));return}seq(el,()=>dbm('FcAddWoLabor',{woId:w.id,person:u,minutes:m,rateCents:cents(r)}),tt('timeLogged',{n:m}),'timer').then(x=>{const i=$('#fc_lab_m');if(x&&i)i.value=''})},
 fc_ptAdd:(d,el)=>{const w=wo(d.id),p=part(v('#fc_pt_p')),q=+v('#fc_pt_q');if(!Number.isInteger(q)||q<1){st.ptErr=tt('eQty');redrawKeep(()=>woDlg(w.id));return}if(q>p.qty){st.ptErr=tt('eStock',{n:p.qty,u:p.u});redrawKeep(()=>woDlg(w.id));return}
  seq(el,()=>dbm('FcUseWoPart',{woId:w.id,partId:p.id,qty:q,unitCostCents:cents(p.cost)}),p.qty-q<=p.min?tt('nowLow',{n:p.name}):tt('partUsed'),p.qty-q<=p.min?'warning':'build').then(x=>{const i=$('#fc_pt_q');if(x&&i)i.value='1'})},
 fc_procPick:d=>procDlg(d.id),fc_procRetry:()=>{st.procs.status='idle';if(st.procFor&&$('#dlg').classList.contains('on'))procDlg(st.procFor);else loadProcs(rr)},
 fc_procAdd:(d,el)=>{const w=wo(d.id),p=st.procs.list.find(x=>x.id===d.p);let pos=Math.max(0,...w.steps.map(s=>s.pos));
  seq(el,async()=>{for(const s of p.steps)await dbm('FcAddWoStep',{woId:w.id,position:++pos,text:L(s)})},tt('procAdded'),'checklist',{after:()=>woDlg(w.id)})},
 /* requests */
 fc_reqTab:d=>{st.reqTab=d.v;rr()},
 fc_rqOk:async(d,el)=>{const r=REQS.find(x=>x.id===d.id);const id=await seq(el,()=>approveReq(r),null,null,{after:x=>woDlg(x)});if(id)snack(tt('reqApproved',{c:'WO-'+String(st.lastN).padStart(4,'0')}))},
 fc_rqNo:d=>declineDlg(d.id),
 fc_rqNoGo:(d,el)=>{grab();const f=st.f,e={};if(f.reason==='other'&&!(f.note||'').trim())e.note=tt('eReason');if(hasErr(e))return declineDlg(f.rq,e);seq(el,()=>dbm('FcDeclineRequest',{id:f.rq,reason:f.reason,reasonNote:f.note.trim()||null}),tt('reqDeclined'),'block',{close:true}).then(r=>{if(r)st.f={}})},
 fc_rqMerge:d=>mergeDlg(d.id),
 fc_rqMergeGo:(d,el)=>{const x=document.querySelector('#dlg input[name="fc_mg"]:checked');if(!x)return mergeDlg(d.id,true);const r=REQS.find(y=>y.id===d.id),w=wo(x.value);
  seq(el,()=>dbm('FcMergeRequest',{id:r.id,woId:w.id,note:reqCode(r)+': '+reqTitle(r)}),tt('merged',{c:code(w)}),'call_merge',{close:true})},
 fc_scan:d=>{closeDlg();scanStart(d.id||'')},
 fc_scanPick:()=>{if(!ASSETS.length){snack(tt('emAstT'),'info');return}openDlg(head(et('simScan'))+`<div class="dlg-body fc_dlgb"><p class="t-body-m muted">${et('pickSticker')}</p><div class="list">${ASSETS.map(a=>row({icon:'qr_code_2',tone:'ter',title:tx(a.name),sub:`${a.tag} · ${roomN(a.room)}`,act:'fc_scan',data:{id:a.id}})).join('')}</div></div>`)},
 fc_sLoc:d=>{grabS();st.s.room=d.v;st.s.loc=roomN(d.v);st.s.item='';st.s.err.room=false;drawScan()},
 fc_sIss:d=>{grabS();st.s.issue=d.v;st.s.err.issue=false;drawScan()},
 fc_sUrg:()=>{grabS();st.s.urgent=!st.s.urgent;drawScan()},
 fc_sSend:async(d,el)=>{grabS();const s=st.s,a=asset(s.asset||s.item),loc=(a?roomN(a.room)!=='—'?roomN(a.room):a.name:(s.loc||'').trim());
  s.err={issue:!s.issue,room:loc.length<2,contact:s.contact.trim()&&!okEmail(s.contact.trim())&&!okPhone(s.contact)};if(s.err.issue||s.err.room||s.err.contact)return drawScan();
  /* the public insert: same operation a QR sticker uses for people who are not signed in */
  try{el.disabled=true;const res=await MH.db.m('FcSubmitRequest',{orgId:MH.org.id,issue:s.issue,location:loc.slice(0,120),assetTag:a?a.tag:null,urgent:!!s.urgent,note:s.note.trim()||null,reporterName:s.name.trim()||null,contact:s.contact.trim()||null,source:s.asset?'qr':'form'});s.done={id:(res&&res.fcRequest_insert&&res.fcRequest_insert.id)||'',urgent:s.urgent};MH.refresh('facility.');drawScan();MH.render()}
  catch(e){snack(e.message||t('genericErr'),'error');if(el.isConnected)el.disabled=false}},
 /* PM */
 fc_pmView:d=>{st.pmView=d.v;rr()},fc_pmMon:d=>{st.pmMonth=addM(st.pmMonth,+d.d);rr()},
 fc_pm:d=>pmDlg(d.id),fc_pmDay:d=>pmDayDlg(d.d),
 fc_pmGen:(d,el)=>{const p=PMS.find(x=>x.id===d.id);if(pmOpen(p))return;seq(el,()=>pmGen(p,p.trig==='meter'?add(TODAY,3):undefined),tt('genDone',{c:'WO'}),'add_task',{after:()=>pmDlg(p.id)})},
 fc_pmGenAll:(d,el)=>{const due=pmDueNow();seq(el,async()=>{for(const p of due)await pmGen(p,p.trig==='meter'?add(TODAY,3):undefined)},tt('genMany',{n:due.length}),'add_task')},
 fc_pmOn:(d,el)=>{const p=PMS.find(x=>x.id===d.id);seq(el,()=>dbm('FcSetPmActive',{id:p.id,active:!p.on}),tt(p.on?'pmPaused':'pmOn'),'event_repeat')},
 fc_pmNew:()=>{st.f={title:'',trig:'time',freq:'month',next:iso(add(TODAY,7)),lead:'7',meterAsset:'',every:'',room:'',asset:'',who:'',ven:'',pri:'med',steps:''};pmForm()},
 fc_pmEdit:d=>{const p=PMS.find(x=>x.id===d.id);st.f={id:p.id,title:p.title,trig:p.trig,freq:p.freq,next:iso(p.next),lead:String(p.lead),meterAsset:p.meterAsset,every:p.every?String(p.every):'',room:p.room,asset:p.asset,who:p.who,ven:p.ven,pri:p.pri,steps:p.steps.join('\n')};pmForm()},
 fc_pmSave:async(d,el)=>{grab();const f=st.f,e={};if((f.title||'').trim().length<3)e.title=tt('eTitle');if(!f.room&&ROOMS.length)e.room=tt('eLoc');
  if(f.trig==='time'){const nx=pd(f.next),ld=+f.lead;if(!nx)e.next=tt('eDate');else if(dd(nx)<0)e.next=tt('ePast');if(f.lead===''||!Number.isInteger(ld)||ld<0||ld>60)e.lead=tt('eLead')}else{if(!f.meterAsset)e.meterAsset=tt('eMeter');const ev=+f.every;if(!Number.isInteger(ev)||ev<1)e.every=tt('eEvery')}
  if(hasErr(e))return pmForm(e);const meter=f.trig==='meter'&&asset(f.meterAsset);const old=f.id&&PMS.find(x=>x.id===f.id);
  const vars={title:f.title.trim(),trigger:f.trig,frequency:f.trig==='time'?f.freq:null,nextDue:f.trig==='time'?f.next:null,leadDays:f.trig==='time'?+f.lead:0,meterAssetId:meter?meter.id:null,everyUnits:meter?+f.every:null,lastAt:meter?(old&&old.meterAsset===meter.id?old.lastAt:(meter.meter?meter.meter.val:0)):null,roomId:f.room||null,assetId:f.asset||(meter?meter.id:null),assignee:f.who.trim()||null,vendorId:f.ven||null,priority:f.pri,steps:stepsOf(f.steps).join('\n')||null};
  const r=await seq(el,()=>f.id?dbm('FcUpdatePm',{id:f.id,...vars}):dbm('FcAddPm',vars),tt(f.id?'saved':'pmMade'),'event_repeat',{close:true});if(r){st.f={};st.pmView='list';goSec('pm')}},
 fc_mRead:d=>{const a=asset(d.id);st.f={a:a.id,v:'',at:iso(TODAY)};readingForm()},
 fc_mSave:async(d,el)=>{grab();const f=st.f,a=asset(f.a),e={},val=+f.v,at=pd(f.at);if(f.v===''||isNaN(val))e.v=tt('eNumber');else if(val<a.meter.val)e.v=tt('eLower',{n:nf(a.meter.val)});if(!at)e.at=tt('eDate');else if(dd(at)>0)e.at=tt('eFuture');if(hasErr(e))return readingForm(e);
  /* a reading that passes a meter schedule's next service point creates its work order */
  const trig=PMS.filter(p=>p.on&&p.trig==='meter'&&p.meterAsset===a.id&&!pmOpen(p)&&val>=meterNext(p));
  await seq(el,async()=>{await dbm('FcAddMeterReading',{assetId:a.id,value:val,readOn:f.at});for(const p of trig)await pmGen(p,add(TODAY,3))},trig.length?tt('meterTriggered',{c:'WO'}):tt('readingSaved'),trig.length?'notifications_active':'speed',{close:true});st.f={}},
 /* assets */
 fc_astView:d=>{st.astView=d.v;rr()},fc_astF:d=>{st.astF=d.v;rr()},fc_tree:d=>{st.open[d.id]=st.open[d.id]===0?1:0;rr()},
 fc_asset:d=>assetDlg(d.id),
 fc_print:()=>snack(tt('printSoon'),'print'),
 fc_astNew:()=>{closeDlg();astWizard().open()},
 fc_astEdit:d=>{const a=asset(d.id);st.f={id:a.id,tag:a.tag,name:a.name,cat:a.cat,room:a.room,cond:a.cond,ven:a.ven,buy:iso(a.buy),warr:iso(a.warr),cost:a.cost?String(a.cost):'',life:String(a.life),repl:a.repl?String(a.repl):'',mu:a.meter?a.meter.unit:''};astForm()},
 fc_astSave:async(d,el)=>{grab();const f=st.f,e={},b=pd(f.buy),w=pd(f.warr),life=+f.life;if(!(f.name||'').trim())e.name=tt('eName');if(!f.room&&ROOMS.length)e.room=tt('eLoc');if(!b)e.buy=tt('eDate');else if(dd(b)>0)e.buy=tt('eFuture');if(f.cost!==''&&!(+f.cost>=0))e.cost=tt('eCost');if(f.repl!==''&&!(+f.repl>=0))e.repl=tt('eCost');if(!Number.isInteger(life)||life<1||life>60)e.life=tt('eLife');if(b&&w&&w<b)e.warr=tt('eWarr');
  if(hasErr(e))return astForm(e);const tag2=f.id?f.tag:nextTag();const vars={tag:tag2,name:f.name.trim(),category:f.cat,roomId:f.room||null,condition:f.cond,vendorId:f.ven||null,purchasedOn:f.buy,costCents:cents(f.cost),lifeYears:life,replacementCents:cents(f.repl||f.cost),warrantyEnds:f.warr||null,meterUnit:f.mu||null};
  const r=await seq(el,()=>f.id?dbm('FcUpdateAsset',{id:f.id,...vars}):dbm('FcAddAsset',vars),f.id?tt('saved'):tt('assetAdded',{c:tag2}),'qr_code_2',{close:true,after:x=>{const id=f.id||(x&&x.fcAsset_insert&&x.fcAsset_insert.id);if(id)assetDlg(id)}});if(r)st.f={}},
 /* locations */
 fc_floor:d=>{st.floor=d.v;st.room='';rr()},
 fc_room:d=>{const r=room(d.id);if(!r)return;closeDlg();st.floor=r.f;st.room=r.id;goSec('loc');const p=document.querySelector('.fc_rp');if(p&&!MH_isDesk())p.scrollIntoView({block:'start'})},
 fc_bldNew:()=>{st.f={name:''};bldForm()},
 fc_bldSave:async(d,el)=>{grab();if(!(st.f.name||'').trim())return bldForm({name:tt('eName')});const r=await seq(el,()=>dbm('FcAddBuilding',{name:st.f.name.trim()}),tt('bldAdded'),'apartment',{close:true});if(r)st.f={}},
 fc_roomNew:()=>{if(!BLDG.length)return A.fc_wzCampus();const f=FLOORS.find(x=>x.id===st.floor);st.f={b:f?f.b:BLDG[0].id,floor:f?f.n:'',name:'',kind:'class',cap:'',sqft:'',rate:'',bookable:''};roomForm()},
 fc_roomEdit:d=>{const r=room(d.id);st.f={id:r.id,b:r.b,floor:r.fl,name:r.n,kind:r.type,cap:String(r.cap||''),sqft:String(r.sqft||''),rate:r.rate?String(r.rate):'',bookable:r.bookable?'1':''};roomForm()},
 fc_roomSave:async(d,el)=>{grab();const f=st.f,e={},int0=x=>x===''||(Number.isInteger(+x)&&+x>=0);if(!(f.name||'').trim())e.name=tt('eName');if(!(f.floor||'').trim())e.floor=tt('eFloor');if(!int0(f.cap))e.cap=tt('eNum');if(!int0(f.sqft))e.sqft=tt('eNum');if(f.rate!==''&&!(+f.rate>=0))e.rate=tt('eCost');if(hasErr(e))return roomForm(e);
  const vars={floor:f.floor.trim(),name:f.name.trim(),kind:f.kind,capacity:+f.cap||0,sqft:+f.sqft||0,bookable:!!f.bookable,rentalRateCents:cents(f.rate)};
  const r=await seq(el,()=>f.id?dbm('FcUpdateRoom',{id:f.id,...vars}):dbm('FcAddRoom',{buildingId:f.b,...vars}),tt(f.id?'saved':'roomAdded'),'meeting_room',{close:true});if(r){st.floor=f.b+'|'+vars.floor;st.f={}}},
 /* inventory */
 fc_invTab:d=>{st.invTab=d.v;rr()},fc_invF:d=>{st.invF=d.v;rr()},
 fc_part:d=>partDlg(d.id),
 fc_partNew:()=>{st.f={name:'',cat:'clean',unit:'',min:'5',max:'20',cost:'',ven:'',loc:'',qty:'0'};partForm()},
 fc_partEdit:d=>{const p=part(d.id);st.f={id:p.id,name:p.name,cat:p.cat,unit:p.u,min:String(p.min),max:String(p.max),cost:String(p.cost),ven:p.ven,loc:p.loc};partForm()},
 fc_partSave:async(d,el)=>{grab();const f=st.f,e={},int=x=>x!==''&&Number.isInteger(+x)&&+x>=0;if(!(f.name||'').trim())e.name=tt('eName');if(!(f.unit||'').trim())e.unit=tt('eUnit');if(!int(f.min))e.min=tt('eNum');if(!int(f.max)||+f.max<1)e.max=tt('eNum');else if(int(f.min)&&+f.max<+f.min)e.max=tt('eMax');if(f.cost!==''&&!(+f.cost>=0))e.cost=tt('eCost');if(!f.id&&f.qty!==''&&!int(f.qty))e.qty=tt('eNum');
  if(hasErr(e))return partForm(e);const vars={name:f.name.trim(),category:f.cat,unit:f.unit.trim(),unitCostCents:cents(f.cost),minQty:+f.min,maxQty:+f.max,location:(f.loc||'').trim()||null,vendorId:f.ven||null};
  const r=await seq(el,()=>f.id?dbm('FcUpdatePart',{id:f.id,...vars}):dbm('FcAddPart',{...vars,qty:+f.qty||0}),tt(f.id?'saved':'partAdded'),'inventory_2',{close:true});if(r){st.f={};st.invTab='parts'}},
 fc_adj:d=>{st.f={p:d.id,d:'',why:'count'};adjForm()},
 fc_adjSave:async(d,el)=>{grab();const f=st.f,p=part(f.p),e={},n=+f.d;if(f.d===''||!Number.isInteger(n)||n===0)e.d=tt('eChange');else if(p.qty+n<0)e.d=tt('eBelow',{n:p.qty});if(hasErr(e))return adjForm(e);
  const r=await seq(el,()=>n>0?dbm('FcStockIn',{id:p.id,qty:n}):dbm('FcStockOut',{id:p.id,qty:-n}),tt('adjusted'),'exposure',{after:()=>partDlg(p.id)});if(r)st.f={}},
 fc_lowPO:(d,el)=>{seq(el,()=>lowToDrafts(),null).then(n=>{if(n!==null){st.invTab='po';goSec('inv');snack(n?tt('draftsMade',{n}):tt('draftsNone'),'receipt_long')}})},
 fc_poNew:()=>{st.f={ven:VEND[0]?VEND[0].id:''};poNewForm()},
 fc_poNewSave:async(d,el)=>{grab();const num=Math.max(0,...POS.map(o=>o.n))+1;const r=await seq(el,()=>dbm('FcCreatePo',{number:num,vendorId:st.f.ven||null}),tt('poCreated'),'receipt_long',{close:true,after:x=>poDlg(x.fcPurchaseOrder_insert.id)});if(r)st.invTab='po'},
 fc_po:d=>poDlg(d.id),
 fc_poAdd:(d,el)=>{const p=POS.find(x=>x.id===d.id),pid=v('#fc_poAddP'),pt=part(pid);const l=p.lines.find(x=>x.p===pid);seq(el,()=>l?dbm('FcUpdatePoLine',{id:l.id,qty:l.q+1}):dbm('FcAddPoLine',{poId:p.id,partId:pid,qty:Math.max(1,pt.max-pt.qty),unitCostCents:cents(pt.cost)}))},
 fc_poDel:(d,el)=>{const p=POS.find(x=>x.id===d.id);seq(el,()=>dbm('FcDeletePoLine',{id:p.lines[+d.k].id}))},
 fc_poCancel:(d,el)=>seq(el,()=>dbm('FcDeletePo',{id:d.id}),tt('poDiscarded'),'delete',{close:true}),
 fc_poGo:(d,el)=>{const p=POS.find(x=>x.id===d.id);
  if(p.status==='draft'){if(!p.lines.length)return poDlg(p.id,tt('eNoLines'));return seq(el,()=>dbm('FcSetPoStatus',{id:p.id,status:'approved',eta:null}),tt('poApproved',{c:poCode(p)}))}
  if(p.status==='approved')return seq(el,()=>dbm('FcSetPoStatus',{id:p.id,status:'ordered',eta:iso(add(TODAY,5))}),tt('poOrdered',{c:poCode(p)}),'local_shipping');
  if(p.status==='ordered')return seq(el,async()=>{for(const l of p.lines)await dbm('FcReceivePoLine',{id:l.id,partId:l.p,qty:l.q});await dbm('FcSetPoStatus',{id:p.id,status:'received',eta:p.eta?iso(p.eta):null})},tt('poReceived',{c:poCode(p)}),'inventory')},
 /* vendors */
 fc_vendF:d=>{st.vendF=d.v;rr()},fc_ven:d=>venDlg(d.id),
 fc_coiReq:d=>{const x=vend(d.id);snack(tt('coiNotSent',{n:x.name}),'mail')},
 fc_venNew:()=>{st.f={name:'',trade:'',phone:'',email:'',coi:'',sla:'48',end:'',val:''};venForm()},
 fc_venEdit:d=>{const x=vend(d.id);st.f={id:x.id,name:x.name,trade:x.trade,phone:x.phone,email:x.email,coi:iso(x.coi),sla:String(x.sla),end:iso(x.end),val:x.val?String(x.val):''};venForm()},
 fc_venSave:async(d,el)=>{grab();const f=st.f,e={};if(!(f.name||'').trim())e.name=tt('eName');if(f.phone.trim()&&!okPhone(f.phone))e.phone=tt('ePhone');if(f.email.trim()&&!okEmail(f.email.trim()))e.email=tt('eEmail');if(!pd(f.coi))e.coi=tt('eCOI');if(f.sla!==''&&!(Number.isInteger(+f.sla)&&+f.sla>=1))e.sla=tt('eNum1');if(f.val!==''&&!(+f.val>=0))e.val=tt('eCost');
  if(hasErr(e))return venForm(e);const old=f.id&&vend(f.id);const vars={name:f.name.trim(),trade:f.trade.trim()||null,phone:f.phone.trim()||null,email:f.email.trim()||null,coiExpires:f.coi,contractStart:old&&old.start?iso(old.start):(f.end?iso(TODAY):null),contractEnd:f.end||null,contractCents:cents(f.val),renew:old?old.renew:(f.end?'manual':'none'),slaHours:+f.sla||48};
  const r=await seq(el,()=>f.id?dbm('FcUpdateVendor',{id:f.id,...vars}):dbm('FcAddVendor',vars),tt(f.id?'saved':'vendAdded'),'storefront',{close:true});if(r)st.f={}},
 /* bookings */
 fc_bkTab:d=>{st.bkTab=d.v;rr()},
 fc_day:d=>{st.day=+d.d?add(st.day,+d.d):TODAY;rr()},
 fc_bkO:d=>bkDlg(d.id),
 fc_bkNew:d=>{closeDlg();if(!bkRooms().length){snack(tt('emBkNoRooms'),'info');return}const h=+d.h;const pre={};if(d.room)pre.room=d.room;if(h){pre.day=iso(st.day);pre.s=hm(h*60);pre.e=hm(Math.min(23,h+1)*60)}const w=bkWizard();if(Object.keys(pre).length)w.open(pre);else w.open()},
 fc_bkOk:async(d,el)=>{const b=BK.find(x=>x.id===d.id),is=bkIssues(b,b.id);if(is.hard.length){bkDlg(b.id);snack(tt('cantAppr'),'event_busy');return}
  let n=0;await seq(el,async()=>{await dbm('FcSetBookingStatus',{id:b.id,status:'ok'});n=await genSetupWOs(b)},null,null,{close:true}).then(r=>{if(r)snack(n?tt('bkApprWO',{n}):tt('bkApproved'),'event_available')})},
 fc_bkNo:(d,el)=>seq(el,()=>dbm('FcSetBookingStatus',{id:d.id,status:'declined'}),tt('bkDeclined'),'event_busy',{close:true}),
 fc_bkDel:(d,el)=>seq(el,()=>dbm('FcSetBookingStatus',{id:d.id,status:'cancelled'}),tt('bkCanceled'),'event_busy',{close:true}),
 fc_dep:(d,el)=>seq(el,()=>dbm('FcSetDeposit',{id:d.id,deposit:d.v}),tt('dep_'+d.v),'payments'),
 /* compliance */
 fc_safeTab:d=>{st.safeTab=d.v;rr()},
 fc_comp:d=>{st.f={};compDlg(d.id)},
 fc_compLib:(d,el)=>{const miss=libMissing();if(!miss.length)return;seq(el,async()=>{for(const x of miss)await dbm('FcAddCompliance',{code:x[0],category:x[1],title:x[2],months:x[3],lastDone:null,source:x[4],url:x[5],verified:x[6]})},tt('libAdded',{n:miss.length}),'library_add').then(()=>{st.safeTab='comp';if(st.sec!=='safe')goSec('safe')})},
 fc_compSave:async(d,el)=>{grab();const c=COMP.find(x=>x.id===d.id),dt=pd(st.f.date),e={};if(!dt)e.date=tt('eDate');else if(dd(dt)>0)e.date=tt('eFuture');if(hasErr(e))return compDlg(c.id,e);
  const r=await seq(el,()=>dbm('FcRecordCompliance',{id:c.id,lastDone:st.f.date,note:(st.f.note||'').trim()||null}),tt('compRecorded',{d:fDay(addM(dt,c.months))}),'task_alt');if(r)st.f={}},
 fc_compWO:d=>{const c=COMP.find(x=>x.id===d.id),a=asset(c.asset);openWOForm({title:c.title,type:'safety',pri:compState(c)==='over'?'high':'med',room:a?a.room:'',asset:c.asset||'',ven:c.ven,due:iso(dd(compNext(c))<0?add(TODAY,7):compNext(c)),desc:c.src})},
 /* bulk actions on the work order list (Gmail-style selection) */
 fc_selT:d=>{st.sel.has(d.id)?st.sel.delete(d.id):st.sel.add(d.id);rr()},
 fc_selAll:()=>{woList().filter(isOpen).slice(0,60).forEach(w=>st.sel.add(w.id));rr()},
 fc_selClr:()=>{st.sel.clear();rr()},
 fc_bulkSt:(d,el)=>{const ids=[...st.sel].filter(id=>wo(id)&&isOpen(wo(id))&&wo(id).status!==d.s);if(!ids.length){snack(tt('bulkNone'),'info');return}
  seq(el,async()=>{for(const id of ids)await dbm('FcSetWoStatus',{id,status:d.s,note:d.s})},tt('bulkDone',{n:ids.length,s:tt('s_'+d.s)}),'done_all').then(r=>{if(r)st.sel.clear()})},
 fc_bulkWho:()=>{st.f={who:'',team:''};bulkForm()},
 fc_bulkWhoGo:(d,el)=>{grab();const who=(st.f.who||'').trim(),ids=[...st.sel].filter(id=>wo(id));if(!who)return bulkForm({who:tt('eWho')});
  seq(el,async()=>{for(const id of ids){const w=wo(id);await dbm('FcAssignWorkOrder',{id,assignee:who,team:st.f.team||w.team,vendorId:w.ven||null})}},tt('bulkAssigned',{n:ids.length,p:who}),'person',{close:true}).then(r=>{if(r){st.sel.clear();st.f={}}})}
};
Object.assign(A,WZA);
/* gate writes: hide in the UI (btn) and refuse here too; the server enforces the same rules */
for(const k in A){const f=A[k];if(WRITE.has(k)||MANAGE.has(k))A[k]=(d,el)=>{if(!(MANAGE.has(k)?canM():canE())){snack(t('permErr'),'lock');return}return f(d,el)}}
function bkValid(f,e,b,r,n){if((f.title||'').trim().length<3)e.title=tt('eTitle');const day=pd(f.day);if(!day)e.day=tt('eDate');else if(dd(day)<0)e.day=tt('ePast');const s=toM(f.s),en=toM(f.e);if(s==null)e.s=tt('eTimeR');if(en==null)e.e=tt('eTimeR');else if(s!=null&&en<=s)e.e=tt('eTime');
 if(!(Number.isInteger(n)&&n>=1))e.ppl=tt('eNum1');else if(r&&r.cap&&n>r.cap)e.ppl=tt('eCap',{r:r.n,n:r.cap});['chairs','tables'].forEach(k=>{if(f[k]!==''&&f[k]!=null&&!(Number.isInteger(+f[k])&&+f[k]>=0))e[k]=tt('eNum')})}
function bulkForm(e={}){st.redraw=bulkForm;dlgForm(tt('bulkWhoT',{n:st.sel.size}),fld(tt('fWho')+' *',whoInp('who'),e.who,tt('hBulkWho'))+fld(tt('team'),sel('team',[['',tt('keepTeam')],...teamOpts()])),'fc_bulkWhoGo',tt('assign'),e)}
function poNewForm(e={}){st.redraw=poNewForm;dlgForm(tt('newPO'),fld(tt('vendor'),sel('ven',venOpts())),'fc_poNewSave',tt('create'),e)}

/* ---------- loader and registration ---------- */
const FC_BASE=(()=>{const s=document.currentScript&&document.currentScript.src||'modules/facility.js';return s.replace(/facility\.js(\?.*)?$/,'')})();
let FC_I18N={en:{},ar:{}},booted=false;
function buildI18n(){const W=window.MH_FC_I18N||{};const en={mod_facility:'Facility',mod_facility_d:'Work orders, maintenance, assets, rooms and compliance'},ar={mod_facility:'المرافق',mod_facility_d:'أوامر العمل والصيانة والأصول والقاعات والامتثال'};
 for(const k in W){en['fc_'+k]=W[k][0];ar['fc_'+k]=W[k][1]}FC_I18N={en,ar};return FC_I18N}
function homeHook(){if(!MH.org)return{};const l=ready();if(!l.data)return{};const open=openWOs(),urg=open.filter(w=>w.pri==='high');
 const att=attention().slice(0,4).map(a=>({icon:a.icon,tone:a.tone,title:a.title,sub:a.sub,tag:{tone:a.tone==='hi'?'bad':a.tone==='md'?'warn':'info',label:a.tone==='hi'?tt('urgent'):tt('review')},act:a.act,data:a.data}));
 const up=[...PMS.filter(p=>p.on&&dd(pmDue(p))>=0&&dd(pmDue(p))<=14).map(p=>({date:pmDue(p),title:tx(p.title),sub:tt('pmShort')+' · '+roomN(p.room),act:'fc_pm',data:{id:p.id}})),...COMP.filter(c=>dd(compNext(c))>=0&&dd(compNext(c))<=30).map(c=>({date:compNext(c),title:tx(c.title),sub:tt('compliance')+' · '+c.src,act:'fc_comp',data:{id:c.id}}))].sort((a,b)=>a.date-b.date).slice(0,4);
 return{tiles:[{icon:'home_repair_service',value:open.length,label:tt('tileOpen'),act:'fc_go',data:{sec:'wo'},alert:urg.length>0}],upcoming:up,attention:att}}
function search(q){if(!MH.org)return[];const l=ready();if(!l.data)return[];const R=[];
 WOS.forEach(w=>{if(match(q,w.title,code(w)))R.push({icon:'assignment',title:tx(w.title),sub:`${code(w)} · ${tt('s_'+w.status)}`,act:'fc_wo',data:{id:w.id}})});
 ASSETS.forEach(a=>{if(match(q,a.name,a.tag))R.push({icon:CAT_IC[a.cat]||'inventory',title:tx(a.name),sub:`${a.tag} · ${roomN(a.room)}`,act:'fc_asset',data:{id:a.id}})});
 ROOMS.forEach(r=>{if(match(q,r.n))R.push({icon:'meeting_room',title:r.n,sub:tt('roomSub',{c:r.cap||'—'}),act:'fc_room',data:{id:r.id}})});
 PARTS.forEach(p=>{if(match(q,p.name))R.push({icon:'inventory_2',title:p.name,sub:tt('stockLine',{q:p.qty,u:p.u,a:p.min,b:p.max}),act:'fc_part',data:{id:p.id}})});
 VEND.forEach(x=>{if(match(q,x.name,x.trade))R.push({icon:'storefront',title:x.name,sub:x.trade,act:'fc_ven',data:{id:x.id}})});
 BK.forEach(b=>{if(b.status!=='declined'&&dd(b.day)>=0&&match(q,b.title))R.push({icon:'event',title:b.title,sub:`${roomN(b.room)} · ${fDay(b.day)}`,act:'fc_bkO',data:{id:b.id}})});
 COMP.forEach(c=>{if(match(q,c.title,c.src))R.push({icon:'gavel',title:c.title,sub:c.src,act:'fc_comp',data:{id:c.id}})});
 const seen=new Set();return R.filter(r=>{const k=r.act+r.data.id;if(seen.has(k))return false;seen.add(k);return true}).slice(0,5)}
function onInput(e){const id=e.target.id||'';
 if(id==='fc_w_due'){e.target.dataset.auto='0';return true}
 if(id==='fc_q'){st.q[st.sec]=e.target.value;rr(true);return true}
 return id.startsWith('fc_')}
function onChange(e){const id=e.target.id||'';
 if(/^fc_wo_(who|team|ven)$/.test(id)){if(!canE())return true;const w=wo(e.target.dataset.id);const nv={who:w.who,team:w.team,ven:w.ven,[id.slice(6)]:e.target.value.trim()};
  seq(null,()=>dbm('FcAssignWorkOrder',{id:w.id,assignee:nv.who||null,team:nv.team,vendorId:nv.ven||null}),id==='fc_wo_who'?(nv.who?tt('log_assign',{n:nv.who}):tt('log_unassign')):tt('saved'),'person');return true}
 if(id==='fc_vc'){if(!canE())return true;const w=wo(e.target.dataset.id);seq(null,()=>dbm('FcSetWoExtras',{id:w.id,photoBefore:w.photos.before,photoAfter:w.photos.after,vendorCostCents:cents(Math.max(0,+e.target.value||0))}),tt('saved'));return true}
 if(id.startsWith('fc_pol_')){if(!canE())return true;const p=POS.find(x=>x.id===e.target.dataset.id),l=p.lines[+e.target.dataset.k],q=+e.target.value;if(Number.isInteger(q)&&q>=1&&q!==l.q)seq(null,()=>dbm('FcUpdatePoLine',{id:l.id,qty:q}));else poDlg(p.id,Number.isInteger(q)&&q>=1?'':tt('eQty'));return true}
 if(id==='fc_w_asset'&&e.target.value){const a=asset(e.target.value),r=$('#fc_w_room');if(a&&r&&a.room&&(!r.value||r.value!==a.room))r.value=a.room;return true}
 if(id==='fc_w_pri'){const d=$('#fc_w_due');if(d&&d.dataset.auto==='1')d.value=dueFor(e.target.value);return true}
 if(id==='fc_w_file'){const files=[...e.target.files];e.target.value='';if(files.length)wzAddFiles(files);return true}
 if(id==='fc_f_asset'&&e.target.value){const a=asset(e.target.value),l2=$('#fc_f_room');if(a&&l2&&!l2.value)l2.value=a.room;return true}
 if(id==='fc_f_rep'){grab();st.redraw({});return true}
 if(id==='fc_as'){st.as=e.target.value;rr();return true}
 if(id==='fc_s_item'){st.s.item=e.target.value;return true}
 return id.startsWith('fc_')}
/* "Get started" checklist: the first things a new masjid sets up (Limble / UpKeep onboarding order: locations, assets, work orders) */
function onboarding(){const l=ready(),has=f=>l.data?f():null;return[
 {id:'rooms',title:tt('ob1'),sub:tt('ob1s'),done:()=>has(()=>ROOMS.length>0),act:'fc_wzCampus'},
 {id:'asset',title:tt('ob2'),sub:tt('ob2s'),done:()=>has(()=>ASSETS.length>0),act:'fc_astNew'},
 {id:'wo',title:tt('ob3'),sub:tt('ob3s'),done:()=>has(()=>WOS.length>0),act:'fc_woNew'},
 {id:'book',title:tt('ob4'),sub:tt('ob4s'),done:()=>has(()=>BK.length>0),act:'fc_bkNew'},
 {id:'comp',title:tt('ob5'),sub:tt('ob5s'),done:()=>has(()=>COMP.length>0),act:'fc_compLib'}]}
/* the Workflows page opens a linked record here */
function openRecord(entity,id){const map={workorder:['wo',woDlg],asset:['assets',assetDlg],booking:['book',bkDlg],vendor:['vend',venDlg],compliance:['safe',x=>{st.f={};compDlg(x)}]},m=map[entity];if(!m)return MH.go('facility');
 st.sec=m[0];if(MH.view!=='facility')MH.go('facility');else rr();const open=()=>m[1](id);const l=ready();if(l.data)setTimeout(open,0);else st.afterLoad=open}
function boot(){if(booted)return;booted=true;buildI18n();
 MH.onOrgChange(()=>{hydratedFrom=null;Object.assign(st,{sec:'dash',q:{},f:{},room:'',floor:'',as:'',timers:{},dlgRefresh:null,afterLoad:null,lastN:0,last:{},sel:new Set(),fileN:{},wzWo:null});for(const k in PEND)delete PEND[k];[BLDG,FLOORS,ROOMS,VEND,ASSETS,PARTS,POS,WOS,PMS,METERLOG,REQS,BK,SERIES,COMP]=[[],[],[],[],[],[],[],[],[],[],[],[],[],[]]});
 register({key:'facility',icon:'home_repair_service',core:true,order:50,i18n:FC_I18N,css:CSS+CSS_W,view,seed:'FcSeedDemo',onboarding,openRecord,
  summary(){if(!MH.org)return'';const l=ready();return l.data?tt('sum',{n:openWOs().length,m:REQS.filter(r=>r.status==='new').length}):''},
  home:homeHook,search,
  create(){return canE()?[{icon:'assignment',label:tt('newWO'),act:'fc_woNew'},{icon:'inventory',label:tt('addAsset'),act:'fc_astNew'},{icon:'qr_code_scanner',label:tt('report'),act:'fc_scan',data:{id:''}},{icon:'meeting_room',label:tt('book'),act:'fc_bkNew'}]:[{icon:'qr_code_scanner',label:tt('report'),act:'fc_scan',data:{id:''}}]},
  fab(){const l=MH.org&&ready();if(!l||!l.data||!canE())return null;const m=MAIN[st.sec];return m?{icon:m[1],label:tt(m[2]),act:m[0]}:null},
  actions:A,onInput,onChange});
 /* Enter in a one-line field of a Facility dialog form saves it (the wizard has its own Enter = Next) */
 document.addEventListener('keydown',e=>{if(e.key!=='Enter'||e.shiftKey||e.isComposing||e.defaultPrevented)return;const x=e.target;if(!x.matches||!x.matches('#dlg .fc_f input:not([type=checkbox]):not([type=radio]):not([type=file])'))return;const b=document.querySelector('#dlg .dlg-foot .btn.filled');if(b&&!b.disabled){e.preventDefault();b.click()}});
 if(location.hash.slice(1)==='facility'&&MH.view!=='facility')setTimeout(()=>{if(MH.view!=='facility')MH.go('facility')},0)}
/* the bilingual strings live in modules/facility-parts/i18n.js to keep this file well under 250 KB */
function loadParts(){if(window.MH_FC_I18N)return boot();const sc=document.createElement('script');sc.src=FC_BASE+'facility-parts/i18n.js';sc.onload=boot;sc.onerror=()=>{console.error('[facility] could not load strings');boot()};document.head.appendChild(sc)}
