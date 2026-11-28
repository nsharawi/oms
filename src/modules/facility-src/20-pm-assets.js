/* ---------- preventive maintenance: calendar + meter triggers (Limble / Fiix / MaintainX) ---------- */
const nextOf=(p,d)=>{if(p.freq==='week')return add(d,7);if(p.freq==='ramadan')return add(d,354);return addM(d,{month:1,quarter:3,half:6,year:12}[p.freq])};
const pmOpen=p=>WOS.find(w=>w.pm===p.id&&isOpen(w));
const meterOf=p=>asset(p.meterAsset)&&asset(p.meterAsset).meter;
const meterRate=aid=>{const L2=METERLOG.filter(x=>x.a===aid).sort((a,b)=>a.at-b.at);if(L2.length<2)return 0;const f=L2[0],l=L2[L2.length-1];const d=diffD(f.at,l.at);return d?(l.v-f.v)/d:0};
const meterNext=p=>p.lastAt+p.every;
const meterProj=p=>{const m=meterOf(p),r=meterRate(p.meterAsset);if(!m||!r)return null;return add(TODAY,Math.max(0,Math.ceil((meterNext(p)-m.val)/r)))};
const pmDue=p=>{const o=pmOpen(p);if(o)return o.due;return p.trig==='meter'?meterProj(p)||add(TODAY,90):p.next};
/* generate the work order for a schedule's next occurrence, then advance the schedule (both saved) */
async function pmGen(p,due){const id=await createWO({title:p.title,pri:p.pri,type:'pm',room:p.room,asset:p.asset,who:p.who,team:p.team,ven:p.ven,due:due||p.next,src:'pm',pm:p.id,steps:p.steps});
 if(p.trig==='time')await dbm('FcAdvancePm',{id:p.id,nextDue:iso(nextOf(p,p.next)),lastAt:p.lastAt||null});else await dbm('FcAdvancePm',{id:p.id,nextDue:null,lastAt:meterNext(p)});return id}
/* schedules whose work order should exist now (calendar lead time reached, or meter passed the service point) */
const pmDueNow=()=>PMS.filter(p=>p.on&&!pmOpen(p)&&(p.trig==='time'?dd(p.next)-p.lead<=0:(meterOf(p)&&meterOf(p).val>=meterNext(p))));
/* PM compliance: PM work orders due in the last 90 days that were finished by the due date + 3 days grace */
function pmCompliance(days=90){const from=add(TODAY,-days);const L2=WOS.filter(w=>w.type==='pm'&&w.pm&&w.due>=from&&w.due<TODAY);const ok=L2.filter(w=>w.status==='done'&&w.done&&diffD(w.due,w.done)<=3).length;return{ok,total:L2.length,pct:pct(ok,L2.length)}}
function vPM(){const c=pmCompliance(),due=pmDueNow();
 if(!PMS.length&&st.pmView!=='procs')return MH.emptyView('event_repeat',tt('emPmT'),tt('emPmS'),canE()?btn('filled','fc_pmNew',tt('newPM'),'add'):'')+`<div class="fc_mt">${subtabs('fc_pmView',st.pmView,[['list',tt('pmList')],['procs',tt('procLib')]])}</div>`;
 return`${due.length&&canE()?`<div class="fc_alert">${ms('event_repeat')}<div class="grow"><div class="t-title-m">${et('pmDueN',{n:due.length})}</div><div class="t-body-m">${esc(due.map(p=>tx(p.title)).join(' · '))}</div></div>${btn('filled','fc_pmGenAll',tt('genDue'),'add_task')}</div>`:''}<div class="grid g2 g4">${kpi('verified',c.pct+'%',tt('pmComp'),tt('pmCompS',{a:c.ok,b:c.total}),c.pct<90?'alert':'')}${kpi('event_repeat',PMS.filter(p=>p.on).length,tt('pmActive'))}${kpi('speed',PMS.filter(p=>p.trig==='meter').length,tt('pmMeter'))}${kpi('pending_actions',WOS.filter(w=>w.type==='pm'&&isOpen(w)).length,tt('pmOpenWO'))}</div>
 ${subtabs('fc_pmView',st.pmView,[['list',tt('pmList')],['cal',tt('pmCal')],['meters',tt('meters')],['procs',tt('procLib')]])}
 ${st.pmView==='cal'?vPMCal():st.pmView==='meters'?vMeters():st.pmView==='procs'?vProcs():vPMList()}`}
function vPMList(){const list=PMS.slice().sort((a,b)=>(b.on-a.on)||pmDue(a)-pmDue(b));
 return`<div class="list">${list.map(p=>{const o=pmOpen(p),d=pmDue(p),n=dd(d),m=meterOf(p);
  const tg=!p.on?tag('neutral',tt('paused')):o&&late(o)?tag('bad',tt('f_late')):o?tag('info',code(o)):tag(n<=14?'warn':'neutral',rel(d));
  const sub=p.trig==='meter'?tt('meterTrig',{n:nf(p.every),u:tt('u_'+m.unit)}):tt('fr_'+p.freq);
  return`<button class="li st" data-act="fc_pm" data-id="${p.id}"><span class="lead sq ${p.on?'pri':'lo'}">${ms(p.trig==='meter'?'speed':p.freq==='ramadan'?'nightlight':'event_repeat')}</span><span class="grow"><div class="t-body-l">${esc(tx(p.title))}</div><div class="t-body-m muted">${esc(sub)} · ${esc(roomN(p.room))}</div>
  ${p.trig==='meter'?`<div class="fc_mbar"><div class="bar"><i style="width:${Math.min(100,(m.val-p.lastAt)/p.every*100)}%"></i></div><span class="t-body-s muted num">${esc(tt('meterNow',{a:nf(m.val),b:nf(meterNext(p)),u:tt('u_'+m.unit)}))}</span></div>`:`<div class="t-body-s muted fc_due">${ms('event','sm')}<span>${esc(tt('nextDue',{d:fDay(d)}))}</span></div>`}</span>${tg}</button>`}).join('')}</div>`}
function pmEvents(m0){const first=new Date(m0.getFullYear(),m0.getMonth(),1),days=new Date(m0.getFullYear(),m0.getMonth()+1,0).getDate(),ev={};
 const put=(d,o)=>{if(d.getMonth()!==m0.getMonth()||d.getFullYear()!==m0.getFullYear())return;(ev[d.getDate()]=ev[d.getDate()]||[]).push(o)};
 PMS.filter(p=>p.on).forEach(p=>{const o=pmOpen(p);if(o)put(o.due,{p,w:o});if(p.trig==='meter'){if(!o){const pr=meterProj(p);pr&&put(pr,{p,proj:1})}return}let d=p.next;for(let i=0;i<40&&d<=add(first,days);i++){put(d,{p});d=nextOf(p,d)}});
 WOS.filter(w=>w.type==='pm'&&w.status==='done').forEach(w=>put(w.due,{p:PMS.find(x=>x.id===w.pm)||{title:w.title},w}));return ev}
const evCls=e=>e.w?e.w.status==='done'?'done':late(e.w)?'late':'open':e.proj?'proj':'';
function vPMCal(){const m0=st.pmMonth,first=new Date(m0.getFullYear(),m0.getMonth(),1),days=new Date(m0.getFullYear(),m0.getMonth()+1,0).getDate(),ev=pmEvents(m0);
 const wd=[...Array(7)].map((_,i)=>new Intl.DateTimeFormat(lc(),{weekday:'short'}).format(D(10,1+i,2026)));const pad=first.getDay();
 return`<div class="fc_daybar">${ibtn('fc_pmMon','chevron_left',tt('prevMonth'),{d:-1})}${ibtn('fc_pmMon','chevron_right',tt('nextMonth'),{d:1})}<div class="t-title-m grow">${esc(fMY(m0))}</div></div>
 <div class="fc_cal7"><div class="fc_wd" aria-hidden="true">${wd.map(x=>`<span>${esc(x)}</span>`).join('')}</div><div class="fc_mg">${[...Array(pad)].map(()=>'<span class="fc_md off"></span>').join('')}${[...Array(days)].map((_,i)=>{const d=i+1,dt=new Date(m0.getFullYear(),m0.getMonth(),d),E=ev[d]||[];
  const lbl=fFull(dt)+(E.length?' · '+tt('nItemsDue',{n:E.length}):'');
  return E.length?`<div class="fc_md st has ${sameDay(dt,TODAY)?'today':''}" role="button" tabindex="0" data-act="fc_pmDay" data-d="${iso(dt)}" aria-label="${esc(lbl)}"><b class="num">${d}</b>${E.slice(0,3).map(e=>`<span class="fc_ev ${evCls(e)}">${esc(tx(e.p.title))}</span>`).join('')}${E.length>3?`<span class="t-body-s muted">+${E.length-3}</span>`:''}</div>`:`<div class="fc_md ${sameDay(dt,TODAY)?'today':''}"><b class="num">${d}</b></div>`}).join('')}</div></div>
 <div class="fc_legend"><span><i class="open"></i>${et('lgOpen')}</span><span><i class="done"></i>${et('s_done')}</span><span><i class="late"></i>${et('f_late')}</span><span><i class="proj"></i>${et('lgProj')}</span><span><i></i>${et('lgSched')}</span></div>`}
function pmDayDlg(s){const dt=pd(s),E=pmEvents(dt)[dt.getDate()]||[];
 openDlg(head(esc(fFull(dt)))+`<div class="dlg-body fc_dlgb"><div class="list">${E.map(e=>row({icon:e.w?TYPE_IC.pm:'event_repeat',tone:{done:'pri',late:'hi',open:'lo',proj:'ter','':'ter'}[evCls(e)],title:tx(e.p.title),sub:e.w?`${code(e.w)} · ${tt('s_'+e.w.status)}`:e.proj?tt('lgProj'):tt('lgSched'),act:e.w?'fc_wo':'fc_pm',data:{id:e.w?e.w.id:e.p.id}})).join('')}</div></div>`)}
function vMeters(){const ms2=ASSETS.filter(a=>a.meter);if(!ms2.length)return MH.emptyView('speed',tt('emMeterT'),tt('emMeterS'));
 return`<p class="t-body-m muted">${et('metersIntro')}</p><div class="list">${ms2.map(a=>{const L2=METERLOG.filter(x=>x.a===a.id).sort((x,y)=>y.at-x.at),r=meterRate(a.id),pms=PMS.filter(p=>p.meterAsset===a.id);
  return`<div class="li"><span class="lead sq ter">${ms('speed')}</span><span class="grow"><div class="t-body-l">${esc(tx(a.name))}</div><div class="t-body-m muted num">${esc(tt('meterRead',{v:nf(a.meter.val),u:tt('u_'+a.meter.unit),d:L2[0]?fDay(L2[0].at):'—'}))}${r?' · '+esc(tt('perDay',{n:r.toFixed(1),u:tt('u_'+a.meter.unit)})):''}</div>${pms.map(p=>`<div class="t-body-s muted">${ms('event_repeat','sm')} ${esc(tx(p.title))}: ${esc(tt('atReading',{n:nf(meterNext(p)),u:tt('u_'+a.meter.unit)}))}</div>`).join('')}</span>${btn('tonal','fc_mRead',tt('addReading'),'add',{id:a.id})}</div>`}).join('')}</div>`}
function readingForm(e={}){st.redraw=readingForm;const a=asset(st.f.a);
 dlgForm(tt('addReading'),`<p class="t-body-m muted">${esc(tx(a.name))} · ${esc(tt('lastReading',{v:nf(a.meter.val),u:tt('u_'+a.meter.unit)}))}</p>${r2(fld(tt('reading')+' *',inp('v','number','min="0" inputmode="decimal" data-autofocus'),e.v),fld(tt('fDate')+' *',inp('at','date'),e.at))}`,'fc_mSave',tt('save'),e)}
function pmDlg(id){const p=PMS.find(x=>x.id===id),o=pmOpen(p),past=WOS.filter(w=>w.pm===p.id&&w.status==='done').slice(0,6),m=meterOf(p);
 const ups=[];if(p.trig==='time'){let d=p.next;if(o)ups.push(o.due);while(ups.length<4){ups.push(d);d=nextOf(p,d)}}
 const onTime=past.filter(w=>diffD(w.due,w.done)<=3).length;
 openDlg(head(et('pmShort'))+`<div class="dlg-body fc_dlgb"><div class="t-title-l fc_wot">${esc(tx(p.title))}</div><div class="btn-row">${priTag(p.pri)}${p.on?'':tag('neutral',tt('paused'))}${tag('neutral',tt(p.trig==='meter'?'trig_meter':'trig_time'),p.trig==='meter'?'speed':'calendar_month')}</div>
 ${kv('autorenew',et('fFreq'),esc(p.trig==='meter'?tt('meterTrig',{n:nf(p.every),u:tt('u_'+m.unit)}):tt('fr_'+p.freq)))}${kv('location_on',et('where'),esc(roomN(p.room)))}${p.asset?kv('inventory',et('asset'),esc(tx(asset(p.asset).name))):''}${kv('person',et('who'),p.who?esc(whoN(p.who)):p.ven?esc(vend(p.ven).name):et('unassigned'))}${p.trig==='time'?kv('notification_add',et('fLeadS'),esc(tt('leadTxt',{n:p.lead}))):kv('speed',et('meterNowL'),esc(tt('meterNow',{a:nf(m.val),b:nf(meterNext(p)),u:tt('u_'+m.unit)})))}
 ${ups.length?`<div class="divider"></div><div class="t-title-m">${et('upcoming')}</div><div class="chips fc_wrap">${ups.map((x,i)=>`<span class="chip ${i===0?'on':''}">${esc(fDay(x))}${x.getFullYear()!==2026?' '+x.getFullYear():''}</span>`).join('')}</div>`:''}
 <div class="divider"></div>${sh(tt('history'),past.length?`<span class="t-label-m muted">${esc(tt('onTimeOf',{a:onTime,b:past.length}))}</span>`:'')}${past.length||o?`<div class="list fc_mini">${o?woRow(o):''}${past.map(w=>woRow(w)).join('')}</div>`:`<p class="muted">${et('noHist')}</p>`}
 ${o?`<p class="t-body-m muted">${esc(tt('alreadyOpen',{c:code(o)}))}</p>`:''}
 </div><div class="dlg-foot">${btn('text','fc_pmOn',tt(p.on?'pause':'resumePM'),'',{id:p.id})}${btn('text','fc_pmEdit',tt('edit'),'edit',{id:p.id})}${btn('filled','fc_pmGen',tt('genNow'),'add_task',{id:p.id},o||!p.on?'disabled':'')}</div>`)}
function pmForm(e={}){st.redraw=pmForm;const f=st.f,meterAssets=ASSETS.filter(a=>a.meter);
 dlgForm(f.id?tt('editPM'):tt('newPM'),
  fld(tt('fPMTitle')+' *',inp('title','text','maxlength="90" data-autofocus'),e.title)+segF('trig',tt('trigger'),[['time',tt('trig_time')],['meter',tt('trig_meter')]])+
  (f.trig==='meter'?r2(fld(tt('meterAsset')+' *',sel('meterAsset',[['',tt('choose')],...meterAssets.map(a=>[a.id,tx(a.name)])]),e.meterAsset),fld(tt('everyN')+' *',inp('every','number','min="1" inputmode="numeric"'),e.every,tt('hEvery'))):
   r2(fld(tt('fFreq'),sel('freq',['week','month','quarter','half','year','ramadan'].map(k=>[k,tt('fr_'+k)]))),fld(tt('fFirst')+' *',inp('next','date'),e.next))+fld(tt('fLead'),inp('lead','number','min="0" max="60" inputmode="numeric"'),e.lead,tt('hLead')))+
  r2(fld(tt('fLoc')+' *',sel('room',roomOpts()),e.room),fld(tt('fAsset'),sel('asset',assetOpts())))+
  r2(fld(tt('fWho'),whoInp('who')),fld(tt('vendor'),sel('ven',venOpts())))+priSeg()+fld(tt('fSteps'),ta('steps',tt('phPM')),null,tt('hSteps')),'fc_pmSave',f.id?tt('save'):tt('create'),e)}

/* ---------- assets: hierarchy, lifecycle, capital forecast (Snipe-IT + Brightly asset essentials) ---------- */
const COND_T={good:'ok',fair:'warn',repair:'bad',out:'bad'};
const condTag=c=>tag(COND_T[c],tt('k_'+c));
const endYear=a=>a.buy.getFullYear()+a.life;
const lifeLeft=a=>endYear(a)-TODAY.getFullYear();
const emptyAssets=()=>MH.emptyView('inventory',tt('emAstT'),tt('emAstS'),canE()?btn('filled','fc_astNew',tt('addAsset'),'add'):'');
const warrSoon=a=>a.warr&&dd(a.warr)>=0&&dd(a.warr)<=90;
const CAT_IC={hvac:'ac_unit',av:'speaker',plumb:'water_drop',safety:'fire_extinguisher',floor:'texture',veh:'airport_shuttle',kitchen:'kitchen',furn:'chair',bldg:'roofing',elec:'lightbulb',sec:'videocam',elev:'accessible'};
const lifeTag=a=>{const n=lifeLeft(a);return n<=0?tag('bad',tt('lifeOver')):n<=2?tag('warn',tt('lifeYears',{n})):tag('neutral',tt('lifeYears',{n}))};
function vAssets(){if(!ASSETS.length)return emptyAssets();return subtabs('fc_astView',st.astView,[['tree',tt('astTree')],['list',tt('astList')],['life',tt('astLife')]])+(st.astView==='life'?vLife():st.astView==='list'?vAstList():vTree())}
function vTree(){const q=(st.q.assets||'').toLowerCase();const am=a=>match(q,a.name,a.tag);
 const node=(id,lvl,ic,label,cnt,inner)=>`<div class="fc_node l${lvl}"><button class="fc_nh st" data-act="fc_tree" data-id="${id}" aria-expanded="${(st.open[id]!==0)||!!q}">${ms(st.open[id]!==0||q?'expand_more':'chevron_right','flip')}${ms(ic)}<span class="grow">${esc(label)}</span><span class="t-label-m muted num">${cnt}</span></button>${st.open[id]!==0||q?`<div class="fc_kids">${inner}</div>`:''}</div>`;
 const aRow=a=>`<button class="fc_leaf st" data-act="fc_asset" data-id="${a.id}">${ms(CAT_IC[a.cat]||'inventory')}<span class="grow"><span class="t-body-m">${esc(tx(a.name))}</span> <span class="t-body-s muted num">${a.tag}</span></span>${condTag(a.cond)}</button>`;
 if(!ASSETS.length)return emptyAssets();
 return`<div class="fc_bar">${searchBox(tt('searchAssets'))}${btn('outlined','fc_print',tt('printTags'),'qr_code_2')}</div><div class="card outlined fc_tree">${node('campus',0,'domain',(MH.org?MH.org.name:''),ASSETS.filter(am).length,BLDG.map(b=>{const fl=FLOORS.filter(f=>f.b===b.id);const bn=ASSETS.filter(a=>am(a)&&room(a.room)&&room(a.room).b===b.id).length;
  return node(b.id,1,'apartment',b.n,bn,fl.map(f=>{const rs=ROOMS.filter(r=>r.f===f.id&&ASSETS.some(a=>a.room===r.id&&am(a)));const fn=ASSETS.filter(a=>am(a)&&room(a.room)&&room(a.room).f===f.id).length;
   return fn?node(f.id,2,'layers',f.n,fn,rs.map(r=>{const as=ASSETS.filter(a=>a.room===r.id&&am(a));return node('r_'+r.id,3,'meeting_room',r.n,as.length,as.map(aRow).join(''))}).join('')):''}).join(''))}).join('')+(()=>{const un=ASSETS.filter(a=>am(a)&&!room(a.room));return un.length?node('none',1,'help',tt('noLocation'),un.length,un.map(aRow).join('')):''})())}</div>`}
function vAstList(){const q=(st.q.assets||'').toLowerCase(),f=st.astF||'all';const list=ASSETS.filter(a=>(f==='all'||(f==='repair'?['repair','out'].includes(a.cond):f==='warr'?warrSoon(a):f==='life'?lifeLeft(a)<=2:a.cat===f))&&match(q,a.name,a.tag,room(a.room)?room(a.room).n:''));
 return`<div class="fc_bar">${searchBox(tt('searchAssets'))}${btn('outlined','fc_print',tt('printTags'),'qr_code_2')}</div>
 <div class="chips">${chip('fc_astF','all',f==='all',tt('all'))}${chip('fc_astF','repair',f==='repair',tt('k_repair'),'build')}${chip('fc_astF','warr',f==='warr',tt('warrEnd'),'verified')}${chip('fc_astF','life',f==='life',tt('lifeEnd'),'hourglass_bottom')}${[...new Set(ASSETS.map(a=>a.cat))].map(c=>chip('fc_astF',c,f===c,tt('c_'+c))).join('')}</div>
 <div class="list fc_top">${list.map(a=>row({icon:CAT_IC[a.cat],sq:1,tone:'ter',title:tx(a.name),sub:`${a.tag} · ${roomN(a.room)}`,act:'fc_asset',data:{id:a.id},trail:condTag(a.cond)})).join('')||empty(tt('noMatch'))}</div>`}
function forecast(){const y0=TODAY.getFullYear()+1,Y=[0,1,2,3,4].map(i=>y0+i);const by={};Y.forEach(y=>by[y]=[]);ASSETS.forEach(a=>{const y=Math.max(endYear(a),y0);if(y<=y0+4)by[y].push(a)});return{Y,by}}
function vLife(){const {Y,by}=forecast(),tot=Y.map(y=>sum(by[y].map(a=>a.repl))),mx=Math.max(...tot,1),all=sum(tot);
 return`<p class="t-body-m muted">${et('lifeIntro')}</p><div class="grid g2">${kpi('payments',money(all),tt('fiveYear'))}${kpi('warning',ASSETS.filter(a=>lifeLeft(a)<=0).length,tt('pastLife'),'','alert')}</div>
 <div class="card outlined fc_mt">${sh(tt('capForecast'))}<div class="fc_vbars">${Y.map((y,i)=>`<div class="fc_vb"><span class="num t-body-s">${tot[i]?money(Math.round(tot[i]/1000))+'k':'—'}</span><div class="fc_vbt"><i style="height:${tot[i]/mx*100}%"></i></div><b class="num">${y}</b></div>`).join('')}</div></div>
 ${Y.map(y=>by[y].length?`<section class="section">${sh(String(y),`<span class="t-label-m num">${money(sum(by[y].map(a=>a.repl)))}</span>`)}<div class="list">${by[y].map(a=>row({icon:CAT_IC[a.cat],sq:1,tone:lifeLeft(a)<=0?'hi':'md',title:tx(a.name),sub:`${tt('boughtLife',{y:a.buy.getFullYear(),n:a.life})} · ${tt('replCost')} ${money(a.repl)}`,act:'fc_asset',data:{id:a.id},trail:lifeTag(a)})).join('')}</div></section>`:'').join('')}`}
function assetDlg(id){const a=asset(id);if(!a)return;const v=vend(a.ven),open=WOS.filter(w=>w.asset===a.id&&isOpen(w)),rep=WOS.filter(w=>w.asset===a.id&&w.status==='done');const spent=sum(rep.map(woCost))+sum(a.hist.filter(h=>!rep.some(w=>w.title===h.t)).map(h=>h.cost||0));
 openDlg(head(esc(tx(a.name)))+`<div class="dlg-body fc_dlgb"><div class="fc_qrbox">${MH.qr(a.tag,120)}<div><div class="t-label-m muted">${et('qrTag')}</div><div class="t-title-l num">${a.tag}</div><div class="t-body-m muted">${et('scanThis')}</div></div></div>
 ${kv('account_tree',et('locPath'),`<button class="fc_link st" data-act="fc_room" data-id="${a.room}">${esc(roomPath(a.room))}</button>`)}${kv('category',et('cat'),esc(tt('c_'+a.cat)))}${kv('health_and_safety',et('cond'),condTag(a.cond))}
 ${kv('storefront',et('vendor'),v?`<button class="fc_link st" data-act="fc_ven" data-id="${v.id}">${esc(v.name)}</button>`:'—')}
 ${kv('verified',et('warranty'),!a.warr?et('noWarr'):dd(a.warr)<0?esc(tt('warrEnded',{d:fFull(a.warr)})):esc(tt('warrUntil',{d:fFull(a.warr)}))+(warrSoon(a)?' '+tag('warn',tt('expSoon')):''))}
 ${kv('shopping_bag',et('purchased'),esc(fFull(a.buy))+' · '+money(a.cost))}
 ${kv('hourglass_bottom',et('lifecycle'),esc(tt('lifeLine',{n:a.life,y:endYear(a),c:money(a.repl)}))+' '+lifeTag(a))}
 ${a.meter?kv('speed',et('meter'),`<span class="num">${esc(nf(a.meter.val))} ${esc(tt('u_'+a.meter.unit))}</span> `+btn('text','fc_mRead',tt('addReading'),'add',{id:a.id})):''}
 ${filesCard('asset',a.id,tt('docs'))}${MH.workflowCard({module:'facility',entity:'asset',entityId:a.id,entityLabel:tx(a.name)+' · '+a.tag})}
 ${open.length?`<div class="divider"></div><div class="t-title-m">${et('openWOs')}</div><div class="list fc_mini">${open.map(w=>woRow(w)).join('')}</div>`:''}
 <div class="divider"></div>${sh(tt('maint'),`<span class="t-label-m muted num">${esc(tt('spentLife',{c:money(Math.round(spent))}))}</span>`)}${a.hist.length?a.hist.slice(0,8).map(h=>`<div class="kv">${ms(h.k==='pm'?'event_repeat':h.k==='insp'?'fact_check':'build_circle')}<div><div class="v">${esc(tx(h.t))}</div><div class="k">${esc(fFull(h.d))} · ${et('h_'+h.k)}${h.cost?' · '+m2(h.cost):''}</div></div></div>`).join(''):`<p class="muted">${et('noHist')}</p>`}
 </div><div class="dlg-foot">${btn('text','fc_astEdit',tt('edit'),'edit',{id:a.id})}${btn('tonal','fc_scan',tt('simScan'),'qr_code_scanner',{id:a.id})}${btn('filled','fc_woNew',tt('wo1'),'add',{asset:a.id})}</div>`)}
function astForm(e={}){st.redraw=astForm;const f=st.f;
 dlgForm(f.id?tt('editAsset'):tt('addAsset'),fld(tt('fName')+' *',inp('name','text','maxlength="70" data-autofocus'),e.name)+
  r2(fld(tt('cat'),sel('cat',Object.keys(CAT_IC).map(c=>[c,tt('c_'+c)]))),fld(tt('fLoc')+' *',sel('room',roomOpts()),e.room))+
  segF('cond',tt('cond'),['good','fair','repair','out'].map(c=>[c,tt('k_'+c)]))+fld(tt('vendor'),sel('ven',venOpts()))+
  r2(fld(tt('purchased')+' *',inp('buy','date'),e.buy),fld(tt('fWarr'),inp('warr','date'),e.warr))+
  r2(fld(tt('fCost'),inp('cost','number','min="0" inputmode="decimal"'),e.cost),fld(tt('fLife')+' *',inp('life','number','min="1" max="60" inputmode="numeric"'),e.life,tt('hLife')))+
  r2(fld(tt('replCost'),inp('repl','number','min="0" inputmode="decimal"'),e.repl),fld(tt('meterUnit'),sel('mu',[['',tt('none')],['h',tt('u_h')],['mi',tt('u_mi')]]))),'fc_astSave',f.id?tt('save'):tt('create'),e)}

/* ---------- locations and floor plan ---------- */
function vLoc(){const fl=st.floor,rs=ROOMS.filter(r=>r.f===fl),sel2=room(st.room);
 const addBtns=canE()?`<div class="btn-row">${ROOMS.length?'':btn('filled','fc_wzCampus',tt('wzCampusT'),'domain_add')}${btn('outlined','fc_bldNew',tt('addBuilding'),'apartment')}${BLDG.length?btn('tonal','fc_roomNew',tt('addRoom'),'add'):''}</div>`:'';
 if(!ROOMS.length)return MH.emptyView('map',tt('emLocT'),tt(BLDG.length?'emLocS2':'emLocS'),addBtns);
 const cnt=r=>openWOs().filter(w=>w.room===r.id).length;
 /* simple auto-laid-out plan: one tile per room on the selected floor, sized by area */
 const cols=Math.min(4,Math.max(1,Math.ceil(Math.sqrt(rs.length)))),rows=Math.ceil(rs.length/cols),G=12,W2=600,cw=(W2-G*(cols+1))/cols,ch=110,H2=rows*ch+G*(rows+1);
 const svg=`<svg class="fc_plan" viewBox="0 0 ${W2} ${H2}" role="group" aria-label="${et('floorPlan')}">${rs.map((r,i)=>{const x=G+(i%cols)*(cw+G),y=G+Math.floor(i/cols)*(ch+G),n=cnt(r),on=st.room===r.id;return`<g class="fc_rm ${n?'has':''} ${on?'on':''}" data-act="fc_room" data-id="${r.id}" aria-label="${esc(r.n+(n?' · '+tt('nOpen',{n}):''))}"><rect x="${x}" y="${y}" width="${cw}" height="${ch}" rx="10"/><foreignObject x="${x+6}" y="${y+6}" width="${cw-12}" height="${ch-12}"><div xmlns="http://www.w3.org/1999/xhtml" class="fc_rl"><b>${esc(r.n)}</b>${r.cap?`<span>${esc(tt('cap',{n:r.cap}))}</span>`:''}${n?`<em>${ms('build','sm')}${n}</em>`:''}</div></foreignObject></g>`}).join('')}</svg>`;
 const panel=sel2?roomPanel(sel2):`<div class="card fc_hint2">${ms('touch_app')}<span class="t-body-m">${et('tapRoom')}</span></div>`;
 return`${addBtns}<div class="chips fc_mt8">${FLOORS.map(f=>chip('fc_floor',f.id,fl===f.id,bldgOf({b:f.b}).n+' · '+f.n)).join('')}</div>
 <div class="fc_locg"><div class="card outlined fc_planw">${svg}<div class="fc_legend"><span><i></i>${et('lgRoom')}</span><span><i class="late"></i>${et('lgOpenWO')}</span><span><i class="open"></i>${et('lgSel')}</span></div></div><div>${panel}</div></div>
 <section class="section">${sh(tt('roomList'),'',tt('roomListS'))}<div class="fc_tablew"><table class="fc_table"><thead><tr><th>${et('room')}</th><th>${et('building')}</th><th class="num">${et('capacity')}</th><th class="num">${et('sqft')}</th><th class="num">${et('assetsN')}</th><th class="num">${et('openN')}</th></tr></thead><tbody>${ROOMS.map(r=>`<tr data-act="fc_room" data-id="${r.id}" class="st" tabindex="0" role="button"><td>${esc(r.n)}</td><td>${esc(bldgOf(r).n)} · ${esc(r.fl)}</td><td class="num">${r.cap||'—'}</td><td class="num">${nf(r.sqft)}</td><td class="num">${ASSETS.filter(a=>a.room===r.id).length}</td><td class="num">${cnt(r)||''}</td></tr>`).join('')}</tbody></table></div></section>`}
function roomForm(e={}){st.redraw=roomForm;const f=st.f;
 dlgForm(f.id?tt('editRoom'):tt('addRoom'),fld(tt('fName')+' *',inp('name','text','maxlength="80" data-autofocus'),e.name)+
  r2(fld(tt('building'),sel('b',BLDG.map(b=>[b.id,b.n]),f.id?'disabled':'')),fld(tt('floor')+' *',inp('floor','text','maxlength="40" list="fc_floors"')+`<datalist id="fc_floors">${[...new Set(ROOMS.map(r=>r.fl))].map(x=>`<option value="${esc(x)}">`).join('')}</datalist>`,e.floor,tt('hFloor')))+
  r2(fld(tt('roomKind'),sel('kind',['prayer','wudu','rest','hall','class','meet','office','kitchen','store','mech','park','roof','out','circ'].map(k=>[k,tt('rk_'+k)]))),fld(tt('capacity'),inp('cap','number','min="0" inputmode="numeric"'),e.cap))+
  r2(fld(tt('sqft'),inp('sqft','number','min="0" inputmode="numeric"'),e.sqft),fld(tt('rateHr'),inp('rate','number','min="0" step="1" inputmode="decimal"'),e.rate))+ckF('bookable',tt('bookableL')),'fc_roomSave',f.id?tt('save'):tt('create'),e)}
function bldForm(e={}){st.redraw=bldForm;dlgForm(tt('addBuilding'),fld(tt('fName')+' *',inp('name','text','maxlength="80" data-autofocus'),e.name,tt('hBuilding')),'fc_bldSave',tt('create'),e)}
function roomPanel(r){const as=ASSETS.filter(a=>a.room===r.id),ws=openWOs().filter(w=>w.room===r.id),bs=BK.filter(b=>b.room===r.id&&b.status!=='declined'&&dd(b.day)>=0).sort((a,b)=>a.day-b.day||a.s-b.s).slice(0,4);
 return`<div class="card outlined fc_rp"><div class="t-title-l">${esc(r.n)}</div><div class="t-body-s muted">${esc(roomPath(r.id))}</div>
 <div class="mini-stats"><div><b class="num">${r.cap||'—'}</b><span>${et('capacity')}</span></div><div><b class="num">${nf(r.sqft)}</b><span>${et('sqft')}</span></div><div><b class="num">${ws.length}</b><span>${et('openN')}</span></div></div>
 ${r.cap>=50&&['prayer','hall'].includes(r.type)?`<div class="t-body-s muted fc_mt8">${ms('groups','sm')} ${et('occPosted')}</div>`:''}
 ${sh(tt('openWOs'))}${ws.length?`<div class="list fc_mini">${ws.map(w=>woRow(w,1)).join('')}</div>`:`<p class="t-body-m muted">${et('noneOpen')}</p>`}
 ${sh(tt('assetsN'))}${as.length?as.map(a=>`<button class="fc_leaf st" data-act="fc_asset" data-id="${a.id}">${ms(CAT_IC[a.cat])}<span class="grow t-body-m">${esc(tx(a.name))}</span>${condTag(a.cond)}</button>`).join(''):`<p class="t-body-m muted">${et('noAssets')}</p>`}
 ${bs.length?sh(tt('nextBookings'))+bs.map(b=>`<button class="fc_leaf st" data-act="fc_bkO" data-id="${b.id}">${ms('event')}<span class="grow t-body-m">${esc(tx(b.title))}</span><span class="t-body-s muted">${esc(fMD(b.day))}</span></button>`).join(''):''}
 <div class="btn-row fc_mt">${btn('tonal','fc_woNew',tt('woHere'),'add',{room:r.id})}${r.bookable?btn('outlined','fc_bkNew',tt('bookRoom'),'event',{room:r.id}):''}${btn('text','fc_roomEdit',tt('edit'),'edit',{id:r.id})}</div></div>`}
