/* ---------- work orders (MaintainX / UpKeep / Limble / Fiix patterns) ---------- */
const PRI_L={high:'hi',med:'md',low:'lo'},PRI_T={high:'bad',med:'warn',low:'neutral'},PRI_O={high:0,med:1,low:2};
const ST_T={open:'info',hold:'neutral',prog:'warn',done:'ok'};
const TYPE_IC={repair:'build',pm:'event_repeat',setup:'chair',safety:'health_and_safety',project:'construction'};
const ISSUES=[['notWorking','power_off'],['leaking','water_drop'],['dirty','cleaning_services'],['broken','build'],['unsafe','warning'],['noise','volume_up'],['temp','thermostat'],['other','more_horiz']];
const stTag=s=>tag(ST_T[s],tt('s_'+s),s==='done'?'check':'');
const priTag=p=>tag(PRI_T[p],tt('p_'+p));
const rel=d=>{const n=dd(d);return n===0?tt('today'):n===1?tt('tomorrow'):n===-1?tt('yesterday'):n>1?(n<=14?tt('inDays',{n}):fDay(d)):tt('lateDays',{n:-n})};
const late=w=>isOpen(w)&&dd(w.due)<0;
const LG=(at,by,k,x={})=>({at,by,k,...x});
const dueLine=w=>`<div class="t-body-s fc_due ${late(w)?'fc_late':''}">${ms(late(w)?'schedule':'event','sm')}<span>${esc(tt('dueLbl',{d:rel(w.due)}))}</span>${st.timers[w.id]?`<span class="tag warn">${ms('timer')}${et('timerOn')}</span>`:''}</div>`;
function woRow(w,mini){return`<button class="li st" data-act="fc_wo" data-id="${w.id}"><span class="lead ${isOpen(w)?PRI_L[w.pri]:'pri'}">${ms(TYPE_IC[w.type]||'build')}</span><span class="grow"><div class="t-body-l">${esc(tx(w.title))}</div><div class="t-body-m muted"><span class="num">${code(w)}</span> · ${esc(roomN(w.room))}${w.who?' · '+esc(whoN(w.who)):w.ven?' · '+esc(vend(w.ven).name):''}</div>${isOpen(w)?dueLine(w):`<div class="t-body-s muted">${esc(tt('doneOn',{d:fDay(w.done||w.due)}))}${woCost(w)?' · '+m2(woCost(w)):''}</div>`}</span>${mini?'':stTag(w.status)}</button>`}
function woList(){const q=(st.q.wo||'').toLowerCase(),f=st.woF,x=st.woX;
 return WOS.filter(w=>(f==='all'||(f==='active'?isOpen(w):w.status===f))&&(!x.high||w.pri==='high')&&(!x.late||late(w))&&(!x.un||(!w.who&&!w.ven))&&(!x.ven||w.ven)&&(!x.type||w.type===x.type)&&match(q,w.title,code(w),room(w.room)&&room(w.room).n,asset(w.asset)&&asset(w.asset).name))
  .sort((a,b)=>(a.status==='done')-(b.status==='done')||(a.status==='done'?b.done-a.done:PRI_O[a.pri]-PRI_O[b.pri]||a.due-b.due))}
/* Gmail-style selection: tick open work orders, then assign or change status together */
const selRow=w=>{const on=st.sel.has(w.id);return`<div class="fc_selw">${isOpen(w)?`<button class="fc_cbb st" data-act="fc_selT" data-id="${w.id}" role="checkbox" aria-checked="${on}" aria-label="${esc(tt('selectWO',{c:code(w)}))}"><span class="cb ${on?'on':''}">${on?ms('check'):''}</span></button>`:'<span class="fc_cbb" aria-hidden="true"></span>'}${woRow(w)}</div>`};
function bulkBar(){[...st.sel].forEach(id=>{if(!wo(id)||!isOpen(wo(id)))st.sel.delete(id)});if(!st.sel.size)return'';
 return`<div class="fc_bulk" role="region" aria-label="${et('bulkL')}">${ibtn('fc_selClr','close',tt('clearSel'))}<span class="t-title-s grow num">${esc(tt('nSelected',{n:st.sel.size}))}</span>${btn('text','fc_selAll',tt('selAll'),'select_all')}${btn('text','fc_bulkWho',tt('assign'),'person_add')}${btn('text','fc_bulkSt',tt('s_hold'),'pause_circle',{s:'hold'})}${btn('tonal','fc_bulkSt',tt('start'),'construction',{s:'prog'})}</div>`}
function vWO(){if(!WOS.length)return MH.emptyView('assignment',tt('emWoT'),tt('emWoS'),canE()?btn('filled','fc_woNew',tt('newWO'),'add'):'');const list=woList(),c=k=>WOS.filter(w=>k==='active'?isOpen(w):k==='all'||w.status===k).length,shown=list.slice(0,60);
 return`<div class="fc_bar">${searchBox(tt('searchWO'))}</div>
 <div class="chips">${['active','open','prog','hold','done','all'].map(k=>chip('fc_woF',k,st.woF===k,(k==='active'?tt('active'):k==='all'?tt('all'):tt('s_'+k))+' '+c(k))).join('')}</div>
 <div class="chips fc_chips2">${[['high','f_high','priority_high'],['late','f_late','schedule'],['un','f_un','person_off'],['ven','f_ven','storefront']].map(([k,l,ic])=>chip('fc_woX',k,!!st.woX[k],tt(l),ic)).join('')}${['repair','pm','setup','safety','project'].map(k=>chip('fc_woT',k,st.woX.type===k,tt('type_'+k),TYPE_IC[k])).join('')}</div>
 ${canE()&&st.sel.size?bulkBar():''}<div class="list">${shown.map(w=>canE()?selRow(w):woRow(w)).join('')||empty(tt('noWO'))}</div>${list.length>60?`<p class="t-body-s muted">${et('moreRows',{n:list.length-60})}</p>`:''}`}

function woDlg(id){const w=wo(id);if(!w)return;const a=asset(w.asset),done=w.steps.filter(s=>s.d).length,tm=st.timers[w.id];
 const nxt=w.status==='open'?['prog','construction','start']:w.status==='prog'?['done','task_alt','markDone']:w.status==='hold'?['prog','play_arrow','resume']:['open','replay','reopen'];
 const lab=w.labor.map((l,i)=>`<div class="fc_line"><span class="grow">${esc(whoN(l.u))} · <span class="muted">${esc(fDay(l.at))}</span></span><span class="num">${esc(tt('mins',{n:l.mins}))}</span>${l.rate?`<span class="num muted">${m2(l.mins/60*l.rate)}</span>`:`<span class="muted t-body-s">${et('volunteer')}</span>`}</div>`).join('');
 const prt=w.parts.map(x=>{const p=part(x.p);return`<div class="fc_line"><span class="grow">${esc(p?tx(p.name):'—')}</span><span class="num">× ${x.q}</span><span class="num muted">${m2(x.q*(x.cost??(p?p.cost:0)))}</span></div>`}).join('');
 st.dlgRefresh=()=>woDlg(id);openDlg(head(code(w))+`<div class="dlg-body fc_dlgb">
  <div class="seg full fc_seg ${canE()?'':'fc_ro'}" role="group" aria-label="${et('fStatus')}">${['open','hold','prog','done'].map(s=>`<button class="st ${w.status===s?'on':''}" data-act="fc_woSt" data-id="${w.id}" data-s="${s}" aria-pressed="${w.status===s}">${w.status===s?ms('check'):''}<span>${et('s_'+s)}</span></button>`).join('')}</div>
  <div class="t-title-l fc_wot">${esc(tx(w.title))}</div>
  <div class="btn-row">${priTag(w.pri)}${tag('neutral',tt('type_'+w.type),TYPE_IC[w.type])}${tag('neutral',tt('src_'+w.src))}${late(w)?tag('bad',tt('f_late')):''}${w.recur!=='none'?tag('info',tt('rec_'+w.recur),'repeat'):''}</div>
  ${tx(w.desc)?`<p class="t-body-m">${esc(tx(w.desc))}</p>`:''}
  ${kv('location_on',et('where'),`<button class="fc_link st" data-act="fc_room" data-id="${w.room}">${esc(roomN(w.room))}</button>`)}
  ${a?kv('inventory',et('asset'),`<button class="fc_link st" data-act="fc_asset" data-id="${a.id}">${esc(tx(a.name))} · <span class="num">${a.tag}</span></button>`):''}
  ${kv('event',et('due'),esc(fFull(w.due))+(isOpen(w)?` <span class="muted">(${esc(rel(w.due))})</span>`:''))}
  ${w.bk?kv('meeting_room',et('forBooking'),`<button class="fc_link st" data-act="fc_bkO" data-id="${w.bk}">${esc(tx((BK.find(b=>b.id===w.bk)||{}).title))}</button>`):''}
  ${canE()?`<div class="fc_assign"><label class="tf"><input id="fc_wo_who" data-id="${w.id}" value="${esc(w.who)}" list="fc_people" maxlength="80" autocomplete="off">${peopleDL()}<span class="lbl">${et('who')}</span></label>${['team','ven'].map(k=>`<label class="tf"><select id="fc_wo_${k}" data-id="${w.id}">${(k==='team'?teamOpts():venOpts()).map(([v,l])=>`<option value="${esc(v)}"${String(w[k])===String(v)?' selected':''}>${esc(l)}</option>`).join('')}</select><span class="lbl">${et(k==='team'?'team':'vendor')}</span><span class="trail">${ms('arrow_drop_down')}</span></label>`).join('')}</div>`:kv('person',et('who'),esc(whoN(w.who))+' · '+et('team_'+w.team)+(w.ven&&vend(w.ven)?' · '+esc(vend(w.ven).name):''))}
  <div class="divider"></div>${sh(tt('checklist'),`<span class="fc_hrow">${w.steps.length?`<span class="t-label-m muted num">${et('ckOf',{a:done,b:w.steps.length})}</span>`:''}${btn('text','fc_procPick',tt('addProc'),'library_add',{id:w.id})}</span>`)}
  ${w.steps.length?`<div class="bar" style="margin-bottom:4px"><i style="width:${done/w.steps.length*100}%"></i></div>`+w.steps.map((s,i)=>`<button class="check-row st ${s.d?'done':''}" data-act="fc_ck" data-id="${w.id}" data-i="${i}" role="checkbox" aria-checked="${s.d}"><span class="cb ${s.d?'on':''}">${s.d?ms('check'):''}</span><span class="lbl">${esc(tx(s.t))}</span></button>`).join(''):`<p class="t-body-m muted">${et('noSteps')}</p>`}
  ${filesCard('workorder',w.id,tt('photosDocs'))}
  <div class="divider"></div>${sh(tt('labor'),`<span class="t-label-m muted num">${esc(tt('hrs',{n:(laborMins(w)/60).toFixed(1)}))}</span>`)}
  ${lab||`<p class="t-body-m muted">${et('noLabor')}</p>`}
  ${isOpen(w)&&canE()?`<div class="fc_inl">${tm?btn('filled','fc_tStop',tt('stopTimer'),'stop_circle',{id:w.id}):btn('tonal','fc_tStart',tt('startTimer'),'timer',{id:w.id})}<label class="tf fc_sm"><input id="fc_lab_u" data-keep value="${esc(w.who||st.as)}" list="fc_people" maxlength="80" autocomplete="off"><span class="lbl">${et('who')}</span></label><label class="tf fc_num"><input id="fc_lab_r" data-keep type="number" min="0" step="0.01" inputmode="decimal" placeholder="0"><span class="lbl">${et('rateL')}</span></label><label class="tf fc_num ${st.labErr?'err':''}"><input id="fc_lab_m" data-keep type="number" min="1" max="720" inputmode="numeric" placeholder="30"><span class="lbl">${et('minutes')}</span></label>${btn('text','fc_labAdd',tt('logTime'),'add',{id:w.id})}</div>${st.labErr?`<div class="fc_ferr" role="alert">${et('eMins')}</div>`:''}${tm?`<p class="t-body-s muted">${esc(tt('timerSince',{t:fTime(new Date(tm.start)),n:whoN(tm.u)}))}</p>`:''}`:''}
  <div class="divider"></div>${sh(tt('partsUsed'))}${prt||`<p class="t-body-m muted">${et('noParts')}</p>`}
  ${isOpen(w)&&canE()&&PARTS.length?`<div class="fc_inl"><label class="tf fc_grow"><select id="fc_pt_p" data-keep>${PARTS.map(p=>`<option value="${p.id}">${esc(tx(p.name))} (${qtyOf(p)})</option>`).join('')}</select><span class="lbl">${et('part')}</span><span class="trail">${ms('arrow_drop_down')}</span></label><label class="tf fc_num ${st.ptErr?'err':''}"><input id="fc_pt_q" data-keep type="number" min="1" inputmode="numeric" value="1"><span class="lbl">${et('qty')}</span></label>${btn('text','fc_ptAdd',tt('usePart'),'add',{id:w.id})}</div>${st.ptErr?`<div class="fc_ferr" role="alert">${esc(st.ptErr)}</div>`:''}`:''}
  ${w.ven&&canE()?`<div class="fc_inl"><label class="tf fc_num"><input id="fc_vc" type="number" min="0" inputmode="decimal" value="${w.vcost||''}" data-id="${w.id}"><span class="lbl">${et('vendorCost')}</span></label></div>`:''}
  <div class="total-row fc_mt"><span class="t-title-s">${et('woCost')}</span><b class="num">${m2(woCost(w))}</b></div>
  ${w.sign?`<div class="fc_sign">${ms('verified')}<div><div class="t-title-s">${esc(tt('signed',{n:whoN(w.sign.by),d:fDay(w.sign.at)}))}</div>${w.sign.note?`<div class="t-body-m">${esc(tx(w.sign.note))}</div>`:''}</div></div>`:''}
  ${MH.workflowCard({module:'facility',entity:'workorder',entityId:w.id,entityLabel:code(w)+' '+tx(w.title)})}
  <div class="divider"></div><div class="t-title-m">${et('activity')}</div>
  <div class="fc_log">${w.log.slice().reverse().map(g=>`<div class="fc_lg"><span class="lead ${g.k==='comment'?'pri':'lo'} fc_smic">${ms({create:'add_circle',status:'sync_alt',assign:'person',comment:'chat',merge:'merge',time:'timer',part:'build'}[g.k]||'info')}</span><div><div class="t-body-m"><b>${esc(byN(g.by))}</b> · <span class="muted">${esc(fDT(g.at))}</span></div><div class="t-body-m${g.k==='comment'?'':' muted'}">${esc(logTxt(g))}</div></div></div>`).join('')}</div>
  ${canE()?`<div class="fc_cmt"><label class="tf ${st.cmErr?'err':''}"><textarea id="fc_cm" data-keep rows="2" placeholder=" "></textarea><span class="lbl">${et('comment')}</span>${st.cmErr?`<span class="help">${et('eComment')}</span>`:''}</label>${btn('tonal','fc_cmt',tt('post'),'send',{id:w.id})}</div>`:''}
 </div><div class="dlg-foot">${btn('text','fc_woEdit',tt('edit'),'edit',{id:w.id})}${btn('filled','fc_woSt',tt(nxt[2]),nxt[1],{id:w.id,s:nxt[0]})}</div>`);st.cmErr=false;st.labErr=false;st.ptErr=''}
function logTxt(g){if(g.k==='create')return tt('log_'+(g.src||'staff'));if(g.k==='status')return tt('log_status',{s:tt('s_'+g.s)});if(g.k==='assign')return g.u?tt('log_assign',{n:whoN(g.u)}):tt('log_unassign');
 if(g.k==='time')return tt('log_time',{n:g.mins});if(g.k==='part')return tt('log_part',{q:g.q,p:tx(part(g.p).name)});if(g.k==='merge')return tt('log_merge',{c:g.c});return tx(g.txt)}
async function setStatus(w,s,el){if(w.status===s)return;if(s==='done'){signDlg(w.id);return}
 await seq(el,()=>dbm('FcSetWoStatus',{id:w.id,status:s,note:s}),tt('statusTo',{s:tt('s_'+s)}))}
/* completion sign-off (MaintainX "signature" / FMX "complete" step) */
function signDlg(id,e={}){const w=wo(id),left=w.steps.filter(x=>!x.d).length;st.dlgRefresh=null;st.redraw=x=>signDlg(id,x);if(!st.f||st.f.wo!==id)st.f={wo:id,by:w.who||st.as||meName(),note:'',ok:''};
 dlgForm(tt('signOff')+' · '+code(w),`${left?`<div class="fc_errbox" role="alert">${ms('checklist')}<span>${et('finishFirst',{n:left})}</span></div>`:''}${st.fileN[w.id]===0?`<div class="fc_warnbox">${ms('add_a_photo')}<span>${et('noAfter')}</span></div>`:''}
  ${fld(tt('completedBy')+' *',whoInp('by'),e.by)}${fld(tt('closeNote'),ta('note',tt('phClose')))}${ckF('ok',tt('safeOk'),e.ok)}
  ${w.recur!=='none'?`<p class="t-body-m muted">${ms('repeat','sm')} ${et('recurNext',{d:fDay(nextRecur(w))})}</p>`:''}`,'fc_signSave',tt('complete'),e)}
const nextRecur=w=>w.recur==='week'?add(w.due,7):addM(w.due,1);
/* create a work order and its checklist steps; returns the new id */
async function createWO(o){const number=nextWoNumber();st.lastN=number;const r=await dbm('FcCreateWorkOrder',{number,title:o.title,description:o.desc||null,priority:o.pri||'med',kind:o.type||'repair',roomId:o.room||null,assetId:o.asset||null,assignee:o.who||null,team:o.team||'maint',vendorId:o.ven||null,dueOn:iso(o.due||TODAY),recur:o.recur||'none',source:o.src||'staff',pmId:o.pm||null,bookingId:o.bk||null,photoBefore:!!o.photoBefore});
 const id=r.fcWorkOrder_insert.id;
 const steps=(o.steps||[]).map(x=>typeof x==='string'?x:tx(x.t||x)).filter(Boolean);for(let i=0;i<steps.length;i++)await dbm('FcAddWoStep',{woId:id,position:i+1,text:steps[i]});return id}
async function completeWO(w,by,note){await dbm('FcCompleteWorkOrder',{id:w.id,signedBy:by,signNote:note||null,doneOn:iso(TODAY)});if(st.timers[w.id])await stopTimer(w);
 let next=null;if(w.recur!=='none')next=await createWO({title:w.title,desc:w.desc,pri:w.pri,type:w.type,room:w.room,asset:w.asset,who:w.who,team:w.team,ven:w.ven,due:nextRecur(w),src:'recur',recur:w.recur,steps:w.steps.map(x=>x.t)});
 if(w.pm){const p=PMS.find(x=>x.id===w.pm);if(p&&p.trig==='meter'){const a2=asset(p.meterAsset);if(a2&&a2.meter)await dbm('FcAdvancePm',{id:p.id,nextDue:iso(p.next),lastAt:a2.meter.val})}}return next||false}
function startTimer(w,u){st.timers[w.id]={u:u||w.who||st.as||meName(),start:Date.now()};if(w.status==='open')return dbm('FcSetWoStatus',{id:w.id,status:'prog',note:'prog'})}
async function stopTimer(w){const tm=st.timers[w.id];if(!tm)return 0;const mins=Math.max(1,Math.round((Date.now()-tm.start)/60000));delete st.timers[w.id];await dbm('FcAddWoLabor',{woId:w.id,person:tm.u,minutes:mins,rateCents:0});return mins}
function woForm(e={}){st.redraw=woForm;const f=st.f;
 dlgForm(f.id?tt('editWO'):tt('newWO'),
  fld(tt('fTitle')+' *',inp('title','text','maxlength="90" data-autofocus'),e.title,tt('hTitle'))+fld(tt('fDesc'),ta('desc'))+
  r2(fld(tt('fType'),sel('type',['repair','pm','setup','safety','project'].map(k=>[k,tt('type_'+k)]))),fld(tt('fRecur'),sel('recur',['none','week','month'].map(k=>[k,tt('rec_'+k)]))))+priSeg()+
  r2(fld(tt('fLoc')+' *',sel('room',roomOpts()),e.room),fld(tt('fAsset'),sel('asset',assetOpts())))+
  r2(fld(tt('fWho'),whoInp('who')),fld(tt('team'),sel('team',teamOpts())))+
  r2(fld(tt('vendor'),sel('ven',venOpts())),fld(tt('fDue')+' *',inp('due','date'),e.due))+
  fld(tt('fSteps'),ta('steps',tt('phSteps')),null,tt('hSteps')),'fc_woSave',f.id?tt('save'):tt('create'),e)}
/* new work orders use the guided flow (85-wizards.js); prefill comes from the record it was started from */
function openWOForm(o){closeDlg();openWoWizard(o&&Object.keys(o).length?o:null)}

/* ---------- procedure library (fetched from facility-data/procedures.json) ---------- */
function loadProcs(cb){const P2=st.procs;if(P2.status==='ok'||P2.status==='loading'){cb&&cb();return}P2.status='loading';cb&&cb();
 fetch(FC_BASE+'facility-data/procedures.json').then(r=>{if(!r.ok)throw new Error(r.status);return r.json()}).then(j=>{P2.list=j.procedures||[];P2.status='ok';cb&&cb()}).catch(()=>{P2.status='err';cb&&cb()})}
const procState=()=>st.procs.status==='loading'||st.procs.status==='idle'?`<div class="fc_loading" role="status"><span class="fc_spin"></span>${et('loading')}</div>`:st.procs.status==='err'?`<div class="fc_errbox" role="alert">${ms('cloud_off')}<div><div>${et('loadErr')}</div>${btn('text','fc_procRetry',tt('retry'),'refresh')}</div></div>`:'';
function procDlg(id){st.procFor=id;const draw=()=>{if(st.procFor!==id||!$('#dlg').classList.contains('on'))return;const ok=st.procs.status==='ok';
 openDlg(head(et('procLib'),'arrow_back','fc_wo',{id})+`<div class="dlg-body fc_dlgb">${procState()}${ok?`<p class="t-body-m muted">${et('procHint')}</p><div class="list">${st.procs.list.map(p=>`<button class="li st" data-act="fc_procAdd" data-id="${id}" data-p="${p.id}"><span class="lead sq ter">${ms('checklist')}</span><span class="grow"><div class="t-body-l">${esc(L(p.title))}</div><div class="t-body-m muted">${esc(tt('procMeta',{n:p.steps.length,m:p.mins}))}</div></span>${ms('add','muted')}</button>`).join('')}</div>`:''}</div>`)};
 openDlg(head(et('procLib'))+`<div class="dlg-body fc_dlgb">${procState()}</div>`);loadProcs(draw)}
function vProcs(){if(st.procs.status==='idle')loadProcs(()=>{if(st.sec==='pm'&&st.pmView==='procs')rr()});const ok=st.procs.status==='ok';
 return`<p class="t-body-m muted">${et('procIntro')}</p>${procState()}${ok?`<div class="fc_cgrid">${st.procs.list.map(p=>`<div class="card outlined"><div class="t-title-m">${esc(L(p.title))}</div><div class="t-body-s muted">${esc(tt('procMeta',{n:p.steps.length,m:p.mins}))} · ${esc(tt('pcat_'+p.cat))}</div><ol class="fc_ol">${p.steps.map(s=>`<li>${esc(L(s))}</li>`).join('')}</ol></div>`).join('')}</div>`:''}`}

/* ---------- requests portal and triage (UpKeep requests, FMX request forms) ---------- */
const reqTitle=r=>{const a=asset(r.asset);return(a?tx(a.name):r.loc)+': '+tt('i_'+r.issue)};
const reqCode=r=>'R-'+String(r.id).replace(/-/g,'').slice(0,5).toUpperCase();
function vReq(){const n=REQS.filter(r=>r.status==='new'),done=REQS.filter(r=>r.status==='approved'),cl=REQS.filter(r=>['declined','merged'].includes(r.status));
 const list={new:n,approved:done,closed:cl}[st.reqTab];
 return`<div class="fc_portal card"><div class="grow"><div class="t-title-m">${et('portalT')}</div><div class="t-body-m muted">${et('portalS2')}</div><div class="btn-row fc_mt8">${btn('filled','fc_scan',tt('openForm'),'edit_note',{id:''})}${ASSETS.length?btn('outlined','fc_scanPick',tt('forAsset'),'qr_code_scanner'):''}</div></div></div>
 ${subtabs('fc_reqTab',st.reqTab,[['new',tt('rq_new'),n.length],['approved',tt('rq_approved')],['closed',tt('rq_closed')]])}
 ${!list.length?MH.emptyView('inbox',tt('emReqT'),tt(st.reqTab==='new'?'emReqS':'emReqS2')):''}<div class="list">${list.map(r=>{const a=asset(r.asset),dup=r.status==='new'&&WOS.find(w=>isOpen(w)&&((r.asset&&w.asset===r.asset)||(!r.asset&&r.room&&w.room===r.room)));
  return`<div class="li fc_req"><span class="lead ${r.urgent?'hi':'ter'}">${ms((ISSUES.find(i=>i[0]===r.issue)||[0,'help'])[1])}</span><div class="grow"><div class="t-body-l">${esc(reqTitle(r))} ${r.urgent?tag('bad',tt('urgent')):''}</div>
  <div class="t-body-m muted">${reqCode(r)} · ${esc(fDT(r.at))} · ${et(r.src==='qr'?'viaQR':'viaForm')}${r.name?' · '+esc(r.name):''}${r.photo?' · '+et('photoOk'):''}</div>
  ${tx(r.note)?`<div class="t-body-m">“${esc(tx(r.note))}”</div>`:''}
  ${dup?`<div class="t-body-s fc_dupl">${ms('call_merge','sm')}<span>${esc(tt('maybeDup',{c:code(dup),t:tx(dup.title)}))}</span></div>`:''}
  ${r.status==='approved'&&r.wo&&wo(r.wo)?`<button class="fc_link st" data-act="fc_wo" data-id="${r.wo}">${code(wo(r.wo))} · ${esc(tt('s_'+wo(r.wo).status))}</button>`:''}
  ${r.status==='declined'?`<div class="t-body-s muted">${esc(tt('declinedWhy',{r:tt('dr_'+r.reason)}))}${r.reasonNote?': '+esc(r.reasonNote):''}</div>`:''}${r.status==='merged'&&wo(r.wo)?`<div class="t-body-s muted">${esc(tt('mergedInto',{c:code(wo(r.wo))}))}</div>`:''}</div>
  ${r.status==='new'?`<div class="btn-row fc_reqbtn">${btn('text','fc_rqNo',tt('decline'),'',{id:r.id})}${btn('text','fc_rqMerge',tt('merge'),'call_merge',{id:r.id})}${btn('text','fc_rqEdit',tt('approveEdit'),'edit_note',{id:r.id})}${btn('tonal','fc_rqOk',tt('approve'),'',{id:r.id})}</div>`:''}</div>`}).join('')||empty(tt('noReq'))}</div>`}
function mergeDlg(id,err){const r=REQS.find(x=>x.id===id);const cands=openWOs().sort((a,b)=>((b.asset&&b.asset===r.asset)*2+(b.room===r.room))-((a.asset&&a.asset===r.asset)*2+(a.room===r.room)));
 st.mergeFor=id;openDlg(head(et('mergeT'))+`<div class="dlg-body fc_dlgb"><p class="t-body-m muted">${esc(tt('mergeS',{t:reqTitle(r)}))}</p>${err?`<div class="fc_errbox" role="alert">${ms('error')}<span>${et('ePickWO')}</span></div>`:''}
  <div class="list">${cands.slice(0,8).map((w,i)=>`<label class="li st fc_radio"><input type="radio" name="fc_mg" value="${w.id}" ${i===0&&(w.room===r.room)?'checked':''}><span class="grow"><div class="t-body-l">${esc(tx(w.title))}</div><div class="t-body-m muted">${code(w)} · ${esc(roomN(w.room))}${(w.asset&&w.asset===r.asset)||w.room===r.room?' · '+et('sameLoc'):''}</div></span></label>`).join('')}</div></div>
  <div class="dlg-foot">${btn('text','closeDlg',tt('cancel'))}${btn('filled','fc_rqMergeGo',tt('merge'),'call_merge',{id})}</div>`)}
function declineDlg(id,e={}){st.redraw=x=>declineDlg(id,x);if(st.f.rq!==id)st.f={rq:id,reason:'dup',note:''};
 dlgForm(tt('declineT'),`<p class="t-body-m muted">${esc(reqTitle(REQS.find(x=>x.id===id)))}</p>${segF('reason',tt('reason'),['dup','resolved','notfac','other'].map(k=>[k,tt('dr_'+k)]))}${fld(tt('noteToReq')+(st.f.reason==='other'?' *':''),ta('note'),e.note,tt('hDecline'))}`,'fc_rqNoGo',tt('decline'),e)}
async function approveReq(r){const a=asset(r.asset);const team=r.issue==='dirty'?'jan':a&&a.cat==='av'?'av':'maint';
 const id=await createWO({title:reqTitle(r),desc:[r.note,r.name&&(tt('reportedBy')+': '+r.name+(r.contact?' · '+r.contact:''))].filter(Boolean).join('\n'),pri:r.urgent||r.issue==='unsafe'?'high':'med',room:r.room,asset:r.asset,team,due:r.urgent?TODAY:add(TODAY,2),src:'request',photoBefore:false});
 await dbm('FcApproveRequest',{id:r.id,woId:id});return id}

/* ---------- public scan-to-report / request form ---------- */
function scanStart(aid){const a=asset(aid);st.s={asset:aid||'',room:a?a.room:'',item:'',issue:'',urgent:false,note:'',name:'',contact:'',photo:false,done:null,err:{}};drawScan()}
function grabS(){const g=i=>$(i)?$(i).value:null;['note','name','contact','item','loc'].forEach(k=>{const v=g('#fc_s_'+k);if(v!==null)st.s[k]=v})}
function drawScan(){const s=st.s,a=asset(s.asset);
 if(s.done){const r=s.done;openDlg(head(et('scanTitle'))+`<div class="dlg-body fc_dlgb fc_pub"><div class="success-ic">${ms('task_alt')}</div><div class="t-headline" style="text-align:center">${et('thanks')}</div><p class="t-body-l" style="text-align:center">${esc(tt('sentS',{c:reqCode(r)}))}</p>${r.urgent?`<div class="fc_okbox">${ms('notifications_active')}<span>${et('sentU')}</span></div>`:''}<p class="t-body-m muted" style="text-align:center">${et('sentNext')}</p></div><div class="dlg-foot">${btn('text','closeDlg',tt('close'))}${btn('tonal','fc_scan',tt('another'),'',{id:''})}</div>`);return}
 const dup=a&&WOS.find(w=>w.asset===a.id&&isOpen(w));const items=ASSETS.filter(x=>x.room===s.room);
 openDlg(head(et('scanTitle'))+`<div class="dlg-body fc_dlgb fc_pub">
  <div class="phone-note">${ms('smartphone','muted')}<div class="t-body-m muted">${et('scanDemo')}</div></div>
  <div class="fc_brand">${ms('mosque','fill')}<div><div class="t-title-m">${esc(MH.org?MH.org.name:'')}</div><div class="t-body-s muted">${et('scanSub')}</div></div></div>
  ${a?`<div class="scanned"><span class="lead sq">${ms('qr_code_2')}</span><div><div class="t-label-m">${et('youScanned')}</div><div class="t-title-m">${esc(tx(a.name))}</div><div class="t-body-m">${esc(roomN(a.room))} · <span class="num">${a.tag}</span></div></div></div>`
  :`<div class="t-title-m fc_q">${et('whereQ')}</div>${BLDG.map(b=>`<div class="t-label-m muted fc_bl">${esc(L(b.n))}</div><div class="chips fc_wrap">${ROOMS.filter(r=>r.b===b.id&&!['mech','store','roof'].includes(r.type)).map(r=>chip('fc_sLoc',r.id,s.room===r.id,L(r.n))).join('')}</div>`).join('')}<label class="tf fc_mt ${s.err.room?'err':''}"><input id="fc_s_loc" value="${esc(s.loc||'')}" maxlength="120"><span class="lbl">${et('locText')}</span>${s.err.room?`<span class="help">${et('eWhere')}</span>`:''}</label>
   ${items.length?`<label class="tf fc_mt"><select id="fc_s_item"><option value="">${et('notSure')}</option>${items.map(x=>`<option value="${x.id}"${s.item===x.id?' selected':''}>${esc(tx(x.name))}</option>`).join('')}</select><span class="lbl">${et('itemQ')}</span><span class="trail">${ms('arrow_drop_down')}</span></label>`:''}`}
  ${dup?`<div class="fc_warnbox">${ms('info')}<div><div class="t-title-s">${et('dupT')}</div><div class="t-body-m">${esc(tt('dupS',{t:tx(dup.title),s:tt('s_'+dup.status)}))}</div></div></div>`:''}
  <div class="t-title-m fc_q">${et('whatQ')}</div>
  <div class="fc_issues">${ISSUES.map(([k,ic])=>`<button class="fc_iss st ${s.issue===k?'on':''}" data-act="fc_sIss" data-v="${k}" aria-pressed="${s.issue===k}">${ms(ic)}<span>${et('i_'+k)}</span></button>`).join('')}</div>
  ${s.err.issue?`<div class="fc_ferr" role="alert">${et('ePick')}</div>`:''}
  <div class="switch-row fc_mt"><div><div class="t-body-l">${et('urgentQ')}</div><div class="t-body-s muted">${et('urgentH')}</div></div><button type="button" class="switch ${s.urgent?'on':''}" data-act="fc_sUrg" role="switch" aria-checked="${s.urgent}" aria-label="${et('urgentQ')}"></button></div>
  <label class="tf fc_mt"><textarea id="fc_s_note" rows="2" placeholder=" ">${esc(s.note)}</textarea><span class="lbl">${et('noteL')}</span></label>
  ${r2(`<label class="tf fc_mt"><input id="fc_s_name" value="${esc(s.name)}" autocomplete="name"><span class="lbl">${et('nameL')}</span></label>`,`<label class="tf fc_mt ${s.err.contact?'err':''}"><input id="fc_s_contact" value="${esc(s.contact)}" autocomplete="email" dir="ltr"><span class="lbl">${et('contactL')}</span><span class="help">${s.err.contact?et('eContact'):et('contactH')}</span></label>`)}
 </div><div class="dlg-foot"><button class="btn filled lg has-icon st" data-act="fc_sSend">${ms('send','flip')}${et('send')}</button></div>`)}

/* ---------- technician view: "My work today" ---------- */
function vMy(){const me=st.as,mine=openWOs().filter(w=>w.who===me);const running=mine.filter(w=>st.timers[w.id]);
 const today=mine.filter(w=>!st.timers[w.id]&&dd(w.due)<=0).sort((a,b)=>PRI_O[a.pri]-PRI_O[b.pri]||a.due-b.due),week=mine.filter(w=>!st.timers[w.id]&&dd(w.due)>0&&dd(w.due)<=7),later=mine.filter(w=>!st.timers[w.id]&&dd(w.due)>7);
 const doneToday=WOS.filter(w=>w.status==='done'&&w.sign&&w.sign.by===me&&sameDay(w.done,TODAY)).length;const mins=sum(WOS.flatMap(w=>w.labor.filter(l=>l.u===me&&sameDay(l.at,TODAY)).map(l=>l.mins)));
 const card=w=>{const d=w.steps.filter(s=>s.d).length,tm=st.timers[w.id];return`<div class="card outlined fc_job ${tm?'run':''}"><button class="fc_plain st" data-act="fc_wo" data-id="${w.id}"><div class="fc_jobh">${priTag(w.pri)}<span class="t-label-m muted num">${code(w)}</span></div><div class="t-title-m">${esc(tx(w.title))}</div><div class="t-body-m muted">${ms('location_on','sm')} ${esc(roomN(w.room))}</div>${dueLine(w)}${w.steps.length?`<div class="bar fc_mt8"><i style="width:${d/w.steps.length*100}%"></i></div><div class="t-body-s muted">${esc(tt('ckOf',{a:d,b:w.steps.length}))}</div>`:''}</button>
  ${tm?`<div class="t-body-s fc_tmr">${ms('timer','sm')} ${esc(tt('timerSince',{t:fTime(new Date(tm.start)),n:whoN(tm.u)}))}</div>`:''}
  <div class="btn-row fc_jobb">${tm?btn('filled','fc_tStop',tt('stopTimer'),'stop_circle',{id:w.id}):btn('tonal','fc_tStart',tt('startTimer'),'play_arrow',{id:w.id})}${btn('outlined','fc_done',tt('markDone'),'task_alt',{id:w.id})}</div></div>`};
 const grp=(title,a)=>a.length?`<section class="section">${sh(title+' · '+a.length)}<div class="fc_jobs">${a.map(card).join('')}</div></section>`:'';
 return`<div class="fc_bar"><label class="tf fc_as"><select id="fc_as">${[...new Set([meName(),...people()].filter(Boolean))].map(x=>[x,x]).map(([v,l])=>`<option value="${v}"${v===me?' selected':''}>${esc(l)}</option>`).join('')}</select><span class="lbl">${et('viewAs')}</span><span class="trail">${ms('arrow_drop_down')}</span></label></div>
 <div class="grid g2 fc_kpis3">${kpi('assignment_ind',mine.length,tt('myOpen'))}${kpi('task_alt',doneToday,tt('doneToday'))}${kpi('timer',tt('mins',{n:mins}),tt('loggedToday'))}</div>
 ${grp(tt('running'),running)}${grp(tt('dueToday'),today)}${grp(tt('thisWeek'),week)}${grp(tt('later'),later)}${mine.length?'':`<div class="fc_mt">${empty(tt('myEmpty'))}</div>`}`}
