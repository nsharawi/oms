/* ---------- page shell: section navigation ---------- */
const SECS=[['ops',[['dash','dashboard'],['req','inbox'],['wo','assignment'],['my','engineering'],['pm','event_repeat']]],['places',[['assets','inventory'],['loc','map'],['inv','inventory_2'],['vend','storefront']]],['campus',[['book','meeting_room'],['jan','cleaning_services'],['sec','shield_lock']]],['over',[['safe','health_and_safety'],['util','bolt'],['bud','account_balance']]]];
const ALLSECS=SECS.flatMap(g=>g[1]);
const MAIN={dash:['fc_woNew','add','newWO'],req:['fc_scan','edit_note','openForm'],wo:['fc_woNew','add','newWO'],my:['fc_woNew','add','newWO'],pm:['fc_pmNew','add','newPM'],assets:['fc_astNew','add','addAsset'],loc:['fc_woNew','add','newWO'],inv:['fc_partNew','add','addPart'],vend:['fc_venNew','add','addVendor'],book:['fc_bkNew','add','book'],jan:['fc_inspNew','fact_check','newInsp'],safe:['fc_incNew','report','reportInc'],sec:['fc_visNew','how_to_reg','signIn'],util:['fc_urNew','add','addReading'],bud:['fc_projNew','add','addProject']};
const secBadge=k=>k==='req'?REQS.filter(r=>r.status==='new').length:k==='wo'?openWOs().length:k==='my'?openWOs().filter(w=>w.who===st.as&&dd(w.due)<=0).length:k==='safe'?COMP.filter(c=>compState(c)==='over').length:k==='book'?BK.filter(b=>b.status==='pending'&&dd(b.day)>=0).length:k==='inv'?PARTS.filter(isLow).length:0;
const VIEWS={dash:()=>vDash(),req:()=>vReq(),wo:()=>vWO(),my:()=>vMy(),pm:()=>vPM(),assets:()=>vAssets(),loc:()=>vLoc(),inv:()=>vInv(),vend:()=>vVend(),book:()=>vBook(),jan:()=>vJan(),safe:()=>vSafe(),sec:()=>vSec(),util:()=>vUtil(),bud:()=>vBud()};
function view(){if(!DB)return MH.deptHead(tt('mod'))+(FC_LOAD==='err'?`<div class="fc_errbox" role="alert">${ms('cloud_off')}<div><div>${et('loadErr')}</div>${btn('text','fc_reload',tt('retry'),'refresh')}</div></div>`:`<div class="fc_loading" role="status"><span class="fc_spin"></span>${et('loading')}</div>`);
 const m=MAIN[st.sec];
 const rail=`<nav class="fc_rail" aria-label="${et('sections')}">${SECS.map(([g,items])=>`<div class="fc_rg">${et('g_'+g)}</div>${items.map(([k,ic])=>{const n=secBadge(k);return`<button class="fc_ri st ${st.sec===k?'on':''}" data-act="fc_sec" data-v="${k}" aria-current="${st.sec===k?'page':'false'}">${ms(ic)}<span class="grow">${et('sec_'+k)}</span>${n?`<span class="fc_rb num">${n}</span>`:''}</button>`}).join('')}`).join('')}</nav>`;
 const chips=`<div class="chips fc_secs" role="tablist" aria-label="${et('sections')}">${ALLSECS.map(([k,ic])=>{const n=secBadge(k);return`<button class="chip st ${st.sec===k?'on':''}" role="tab" aria-selected="${st.sec===k}" data-act="fc_sec" data-v="${k}">${ms(ic)}${et('sec_'+k)}${n?` <span class="fc_rb num">${n}</span>`:''}</button>`}).join('')}</div>`;
 let body;try{body=VIEWS[st.sec]()}catch(e){console.error('[facility]',e);body=`<div class="fc_errbox" role="alert">${ms('error')}<span>${et('viewErr')}</span></div>`}
 return MH.deptHead(tt('mod'),'go','departments',`<div class="btn-row">${btn('outlined','fc_scan',tt('report'),'qr_code_scanner',{id:''})}${btn('filled desk-only','fc_main',tt(m[2]),m[1])}</div>`)+chips+`<div class="fc_shell">${rail}<div class="fc_body"><div class="fc_ttl"><h2 class="t-title-l">${et('sec_'+st.sec)}</h2><span class="t-body-m muted">${et('secd_'+st.sec)}</span></div>${body}</div></div>`}
function rr(keepQ){if(MH.view!=='facility'){MH.render();return}MH.render();if(keepQ){const i=$('#fc_q');if(i){i.focus();const n=i.value.length;try{i.setSelectionRange(n,n)}catch(e){}}}const c=document.querySelector('.fc_secs .chip.on');if(c&&c.scrollIntoView&&!keepQ){const p=c.parentElement;p.scrollLeft=c.offsetLeft-p.clientWidth/2+c.clientWidth/2*(document.documentElement.dir==='rtl'?-1:1)}}
const goSec=(sec,patch={})=>{st.sec=sec;Object.assign(st,patch);if(MH.view!=='facility')MH.go('facility');else{rr();window.scrollTo(0,0)}};
const v=id=>{const e=$(id);return e?e.value:''};

/* ---------- actions ---------- */
const A={
 fc_reload:()=>loadParts(),
 fc_sec:d=>goSec(d.v),fc_go:d=>{closeDlg();goSec(d.sec||'dash')},fc_goTab:d=>{closeDlg();const k={book:'bkTab',safe:'safeTab',inv:'invTab',sec:'secTab'}[d.sec];goSec(d.sec,k?{[k]:d.tab}:{})},
 fc_main:()=>{const m=MAIN[st.sec];A[m[0]]({id:''})},
 fc_fset:d=>{grab();st.f[d.k]=d.v;st.redraw({})},
 /* work orders */
 fc_woF:d=>{st.woF=d.v;rr()},fc_woX:d=>{st.woX[d.v]=!st.woX[d.v];rr()},fc_woT:d=>{st.woX.type=st.woX.type===d.v?'':d.v;rr()},
 fc_wo:d=>woDlg(d.id),
 fc_woNew:d=>{const a=d.asset&&asset(d.asset);openWOForm(a?{asset:a.id,room:a.room,ven:a.ven}:d.room?{room:d.room}:d.ven?{ven:d.ven,who:''}:{})},
 fc_woEdit:d=>{const w=wo(d.id);st.f={id:w.id,title:tx(w.title),desc:tx(w.desc),type:w.type,recur:w.recur,pri:w.pri,room:w.room,asset:w.asset,who:w.who,team:w.team,ven:w.ven,due:iso(w.due),steps:w.steps.map(s=>tx(s.t)).join('\n')};woForm()},
 fc_woSave:()=>{grab();const f=st.f,e={},due=pd(f.due);if((f.title||'').trim().length<3)e.title=tt('eTitle');if(!f.room)e.room=tt('eLoc');if(!due)e.due=tt('eDate');else if(!f.id&&dd(due)<0)e.due=tt('ePast');
  if(hasErr(e))return woForm(e);const steps=stepsOf(f.steps);const o={desc:f.desc.trim(),type:f.type,recur:f.recur,pri:f.pri,room:f.room,asset:f.asset,team:f.team,ven:f.ven,due};
  if(f.id){const w=wo(f.id),old=w.steps;if(f.title.trim()!==tx(w.title))w.title=f.title.trim();if(o.desc===tx(w.desc))delete o.desc;Object.assign(w,o);if(w.who!==f.who){w.who=f.who;w.log.push(LG(now(),'me','assign',{u:f.who}))}w.steps=steps.map(s=>old.find(x=>tx(x.t)===s)||{t:s,d:false});rr();woDlg(w.id);snack(tt('saved'));return}
  const w=newWO({title:f.title.trim(),who:f.who,...o,steps:steps.map(s=>({t:s,d:false}))});closeDlg();if(st.sec!=='wo'&&st.sec!=='my'&&st.sec!=='loc')st.sec='wo';st.woF='active';st.woX={};goSec(st.sec);snack(tt('created',{c:code(w)}),'assignment')},
 fc_woSt:d=>setStatus(wo(d.id),d.s),
 fc_done:d=>signDlg(d.id),
 fc_signSave:()=>{grab();const w=wo(st.f.wo),e={};if(w.steps.some(x=>!x.d))e.steps=1;if(!st.f.ok)e.ok=tt('eSafe');if(hasErr(e))return signDlg(w.id,e);
  const n=completeWO(w,st.f.by,st.f.note.trim());st.f={};rr();woDlg(w.id);snack(n?tt('doneNext',{c:code(n)}):tt('doneMsg',{c:code(w)}),'task_alt')},
 fc_ck:d=>{const w=wo(d.id),s=w.steps[+d.i];s.d=!s.d;rr();woDlg(w.id)},
 fc_photo:d=>{const w=wo(d.id);w.photos[d.k]=!w.photos[d.k];woDlg(w.id);if(w.photos[d.k])snack(tt('photoAdded'),'image')},
 fc_cmt:d=>{const w=wo(d.id),x=v('#fc_cm').trim();if(!x){st.cmErr=true;woDlg(w.id);return}w.log.push(LG(now(),'me','comment',{txt:x}));rr();woDlg(w.id);snack(tt('commented'),'chat')},
 fc_tStart:d=>{const w=wo(d.id);startTimer(w,MH.view==='facility'&&st.sec==='my'?st.as:(v('#fc_lab_u')||w.who||st.as));rr();if($('#dlg').classList.contains('on'))woDlg(w.id);snack(tt('timerStarted'),'timer')},
 fc_tStop:d=>{const w=wo(d.id),m=stopTimer(w);rr();if($('#dlg').classList.contains('on'))woDlg(w.id);snack(tt('timeLogged',{n:m}),'timer_off')},
 fc_labAdd:d=>{const w=wo(d.id),m=+v('#fc_lab_m');if(!Number.isInteger(m)||m<1||m>720){st.labErr=true;woDlg(w.id);return}const u=v('#fc_lab_u');w.labor.push({u,mins:m,at:now()});w.log.push(LG(now(),u,'time',{mins:m}));rr();woDlg(w.id);snack(tt('timeLogged',{n:m}),'timer')},
 fc_ptAdd:d=>{const w=wo(d.id),p=part(v('#fc_pt_p')),q=+v('#fc_pt_q');if(!Number.isInteger(q)||q<1){st.ptErr=tt('eQty');woDlg(w.id);return}if(q>qtyOf(p)){st.ptErr=tt('eStock',{n:qtyOf(p),u:tx(p.u)});woDlg(w.id);return}
  let left=q;Object.keys(p.qty).sort((a,b)=>p.qty[b]-p.qty[a]).forEach(k=>{const t2=Math.min(left,p.qty[k]);p.qty[k]-=t2;left-=t2});w.parts.push({p:p.id,q,cost:p.cost});w.log.push(LG(now(),'me','part',{p:p.id,q}));rr();woDlg(w.id);snack(isLow(p)?tt('nowLow',{n:tx(p.name)}):tt('partUsed'),isLow(p)?'warning':'build')},
 fc_procPick:d=>procDlg(d.id),fc_procRetry:()=>{st.procs.status='idle';if(st.procFor&&$('#dlg').classList.contains('on'))procDlg(st.procFor);else loadProcs(rr)},
 fc_procAdd:d=>{const w=wo(d.id),p=st.procs.list.find(x=>x.id===d.p);w.steps.push(...p.steps.map(s=>({t:s,d:false})));w.log.push(LG(now(),'me','comment',{txt:P('Added procedure: '+p.title.en,'أُضيف إجراء: '+p.title.ar)}));rr();woDlg(w.id);snack(tt('procAdded'),'checklist')},
 /* requests */
 fc_reqTab:d=>{st.reqTab=d.v;rr()},
 fc_rqOk:d=>{const r=REQS.find(x=>x.id===d.id),w=approveReq(r);rr();woDlg(w.id);snack(tt('reqApproved',{c:code(w)}))},
 fc_rqNo:d=>declineDlg(d.id),
 fc_rqNoGo:()=>{grab();const f=st.f,e={};if(f.reason==='other'&&!(f.note||'').trim())e.note=tt('eReason');if(hasErr(e))return declineDlg(f.rq,e);const r=REQS.find(x=>x.id===f.rq);r.status='declined';r.reason=f.reason;r.reasonNote=f.note.trim();st.f={};closeDlg();rr();snack(tt('reqDeclined'),'block')},
 fc_rqMerge:d=>mergeDlg(d.id),
 fc_rqMergeGo:d=>{const x=document.querySelector('#dlg input[name="fc_mg"]:checked');if(!x)return mergeDlg(d.id,true);const r=REQS.find(y=>y.id===d.id),w=wo(x.value);r.status='merged';r.wo=w.id;w.log.push(LG(now(),'me','merge',{c:'R-'+String(r.id.slice(2)).padStart(4,'0')}));if(r.urgent&&w.pri!=='high')w.pri='high';closeDlg();rr();snack(tt('merged',{c:code(w)}),'call_merge')},
 fc_scan:d=>{closeDlg();scanStart(d.id||'')},
 fc_scanPick:()=>{openDlg(head(et('simScan'))+`<div class="dlg-body fc_dlgb"><p class="t-body-m muted">${et('pickSticker')}</p><div class="list">${ASSETS.map(a=>row({icon:'qr_code_2',tone:'ter',title:tx(a.name),sub:`${a.tag} · ${roomN(a.room)}`,act:'fc_scan',data:{id:a.id}})).join('')}</div></div>`)},
 fc_sLoc:d=>{grabS();st.s.room=d.v;st.s.item='';st.s.err.room=false;drawScan()},
 fc_sIss:d=>{grabS();st.s.issue=d.v;st.s.err.issue=false;drawScan()},
 fc_sUrg:()=>{grabS();st.s.urgent=!st.s.urgent;drawScan()},
 fc_sSend:()=>{grabS();const s=st.s;s.err={issue:!s.issue,room:!s.asset&&!s.room,contact:s.contact.trim()&&!okEmail(s.contact.trim())&&!okPhone(s.contact)};if(s.err.issue||s.err.room||s.err.contact)return drawScan();
  st.rn++;const r={id:'rq'+st.rn,at:now(),room:s.room,asset:s.asset||s.item,issue:s.issue,urgent:s.urgent,note:s.note.trim(),name:s.name.trim(),contact:s.contact.trim(),photo:s.photo,src:s.asset?'qr':'form',status:'new',wo:'',reason:''};REQS.unshift(r);s.done=r;drawScan();rr()},
 /* PM */
 fc_pmView:d=>{st.pmView=d.v;rr()},fc_pmMon:d=>{st.pmMonth=addM(st.pmMonth,+d.d);rr()},
 fc_pm:d=>pmDlg(d.id),fc_pmDay:d=>pmDayDlg(d.d),
 fc_pmGen:d=>{const p=PMS.find(x=>x.id===d.id);if(pmOpen(p))return;const w=pmGen(p,p.trig==='meter'?add(TODAY,3):undefined);rr();pmDlg(p.id);snack(tt('genDone',{c:code(w)}),'add_task')},
 fc_pmOn:d=>{const p=PMS.find(x=>x.id===d.id);p.on=!p.on;pmTick();rr();pmDlg(p.id);snack(tt(p.on?'pmOn':'pmPaused'),'event_repeat')},
 fc_pmNew:()=>{st.f={title:'',trig:'time',freq:'month',next:iso(add(TODAY,7)),lead:'7',meterAsset:'',every:'',room:'',asset:'',who:'u1',ven:'',pri:'med',steps:''};pmForm()},
 fc_pmEdit:d=>{const p=PMS.find(x=>x.id===d.id);st.f={id:p.id,title:tx(p.title),trig:p.trig,freq:p.freq,next:iso(p.next),lead:String(p.lead),meterAsset:p.meterAsset,every:p.every?String(p.every):'',room:p.room,asset:p.asset,who:p.who,ven:p.ven,pri:p.pri,steps:(p.steps||[]).map(tx).join('\n')};pmForm()},
 fc_pmSave:()=>{grab();const f=st.f,e={};if((f.title||'').trim().length<3)e.title=tt('eTitle');if(!f.room)e.room=tt('eLoc');
  if(f.trig==='time'){const nx=pd(f.next),ld=+f.lead;if(!nx)e.next=tt('eDate');else if(dd(nx)<0)e.next=tt('ePast');if(f.lead===''||!Number.isInteger(ld)||ld<0||ld>60)e.lead=tt('eLead')}else{if(!f.meterAsset)e.meterAsset=tt('eMeter');const ev=+f.every;if(!Number.isInteger(ev)||ev<1)e.every=tt('eEvery')}
  if(hasErr(e))return pmForm(e);const o={trig:f.trig,room:f.room,asset:f.asset||(f.trig==='meter'?f.meterAsset:''),who:f.who,ven:f.ven,pri:f.pri,steps:stepsOf(f.steps)};
  if(f.trig==='time')Object.assign(o,{freq:f.freq,next:pd(f.next),lead:+f.lead});else{const m=asset(f.meterAsset).meter;Object.assign(o,{meterAsset:f.meterAsset,every:+f.every,lastAt:f.id&&PMS.find(x=>x.id===f.id).meterAsset===f.meterAsset?PMS.find(x=>x.id===f.id).lastAt:m.val})}
  let p;if(f.id){p=PMS.find(x=>x.id===f.id);if(f.title.trim()!==tx(p.title))p.title=f.title.trim();Object.assign(p,o)}else{p=Object.assign({id:'pm'+Date.now(),title:f.title.trim(),on:true,team:'maint',cat:'gen',freq:'month',next:TODAY,lead:7,every:0,lastAt:0,meterAsset:''},o);PMS.push(p)}
  const made=pmTick();st.f={};closeDlg();st.pmView='list';goSec('pm');snack(made.length?tt('pmMadeWO',{c:code(made[0])}):tt(f.id?'saved':'pmMade'),'event_repeat')},
 fc_mRead:d=>{const a=asset(d.id);st.f={a:a.id,v:'',at:iso(TODAY)};readingForm()},
 fc_mSave:()=>{grab();const f=st.f,a=asset(f.a),e={},val=+f.v,at=pd(f.at);if(f.v===''||isNaN(val))e.v=tt('eNumber');else if(val<a.meter.val)e.v=tt('eLower',{n:nf(a.meter.val)});if(!at)e.at=tt('eDate');else if(dd(at)>0)e.at=tt('eFuture');if(hasErr(e))return readingForm(e);
  a.meter.val=val;METERLOG.push({a:a.id,at,v:val});const made=pmTick();closeDlg();rr();snack(made.length?tt('meterTriggered',{c:code(made[0])}):tt('readingSaved'),made.length?'notifications_active':'speed')},
 /* assets */
 fc_astView:d=>{st.astView=d.v;rr()},fc_astF:d=>{st.astF=d.v;rr()},fc_tree:d=>{st.open[d.id]=st.open[d.id]===0?1:0;rr()},
 fc_asset:d=>assetDlg(d.id),fc_doc:d=>snack(tt('docDemo',{n:d.n}),'description'),
 fc_print:()=>snack(tt('printed',{n:ASSETS.length}),'print'),
 fc_astNew:()=>{st.f={name:'',cat:'hvac',room:'',cond:'good',ven:'',buy:iso(TODAY),warr:'',cost:'',life:'15',repl:'',mu:''};astForm()},
 fc_astEdit:d=>{const a=asset(d.id);st.f={id:a.id,name:tx(a.name),cat:a.cat,room:a.room,cond:a.cond,ven:a.ven,buy:iso(a.buy),warr:iso(a.warr),cost:String(a.cost||''),life:String(a.life),repl:String(a.repl||''),mu:a.meter?a.meter.unit:''};astForm()},
 fc_astSave:()=>{grab();const f=st.f,e={},b=pd(f.buy),w=pd(f.warr),life=+f.life;if(!(f.name||'').trim())e.name=tt('eName');if(!f.room)e.room=tt('eLoc');if(!b)e.buy=tt('eDate');else if(dd(b)>0)e.buy=tt('eFuture');if(f.cost!==''&&!(+f.cost>=0))e.cost=tt('eCost');if(!Number.isInteger(life)||life<1||life>60)e.life=tt('eLife');if(b&&w&&w<b)e.warr=tt('eWarr');
  if(hasErr(e))return astForm(e);const o={cat:f.cat,room:f.room,cond:f.cond,ven:f.ven,buy:b,warr:w,cost:+f.cost||0,life,repl:+f.repl||+f.cost||0};
  let a;if(f.id){a=asset(f.id);if(f.name.trim()!==tx(a.name))a.name=f.name.trim();Object.assign(a,o);if(f.mu&&!a.meter)a.meter={unit:f.mu,val:0};if(!f.mu)a.meter=null}
  else{const mx=Math.max(...ASSETS.map(x=>+x.tag.slice(3)));a={id:'a'+Date.now(),tag:'MH-'+String(mx+1).padStart(4,'0'),name:f.name.trim(),docs:[],hist:[],meter:f.mu?{unit:f.mu,val:0}:null,...o};ASSETS.push(a)}
  st.f={};rr();assetDlg(a.id);snack(f.id?tt('saved'):tt('assetAdded',{c:a.tag}),'qr_code_2')},
 /* locations */
 fc_floor:d=>{st.floor=d.v;st.room='';rr()},
 fc_room:d=>{const r=room(d.id);if(!r)return;closeDlg();st.floor=r.f;st.room=r.id;goSec('loc');const p=document.querySelector('.fc_rp');if(p&&!MH_isDesk())p.scrollIntoView({block:'start'})},
 /* inventory */
 fc_invTab:d=>{st.invTab=d.v;rr()},fc_invF:d=>{st.invF=d.v;rr()},
 fc_part:d=>partDlg(d.id),
 fc_partNew:()=>{st.f={name:'',cat:'clean',unit:'',min:'5',max:'20',cost:'',ven:'',qty:'0'};partForm()},
 fc_partEdit:d=>{const p=part(d.id);st.f={id:p.id,name:tx(p.name),cat:p.cat,unit:tx(p.u),min:String(p.min),max:String(p.max),cost:String(p.cost),ven:p.ven};partForm()},
 fc_partSave:()=>{grab();const f=st.f,e={},int=x=>x!==''&&Number.isInteger(+x)&&+x>=0;if(!(f.name||'').trim())e.name=tt('eName');if(!(f.unit||'').trim())e.unit=tt('eUnit');if(!int(f.min))e.min=tt('eNum');if(!int(f.max)||+f.max<1)e.max=tt('eNum');else if(int(f.min)&&+f.max<+f.min)e.max=tt('eMax');if(f.cost!==''&&!(+f.cost>=0))e.cost=tt('eCost');if(!f.id&&f.qty!==''&&!int(f.qty))e.qty=tt('eNum');
  if(hasErr(e))return partForm(e);const o={cat:f.cat,min:+f.min,max:+f.max,cost:+f.cost||0,ven:f.ven};let p;
  if(f.id){p=part(f.id);if(f.name.trim()!==tx(p.name))p.name=f.name.trim();if(f.unit.trim()!==tx(p.u))p.u=f.unit.trim();Object.assign(p,o)}else{p={id:'p'+Date.now(),name:f.name.trim(),u:f.unit.trim(),qty:{store:+f.qty||0},...o};PARTS.push(p)}
  st.f={};st.invTab='parts';rr();partDlg(p.id);snack(f.id?tt('saved'):tt('partAdded'))},
 fc_adj:d=>{st.f={p:d.id,loc:'store',d:'',why:'count'};adjForm()},
 fc_adjSave:()=>{grab();const f=st.f,p=part(f.p),e={},n=+f.d,cur=p.qty[f.loc]||0;if(f.d===''||!Number.isInteger(n)||n===0)e.d=tt('eChange');else if(cur+n<0)e.d=tt('eBelow',{n:cur});if(hasErr(e))return adjForm(e);p.qty[f.loc]=cur+n;st.f={};rr();partDlg(p.id);snack(tt('adjusted'),'exposure')},
 fc_lowPO:()=>{const r=lowToDrafts();st.invTab='po';goSec('inv');snack(r.lines?tt('draftsMade',{n:r.lines}):tt('draftsNone'),'receipt_long')},
 fc_po:d=>poDlg(d.id),
 fc_poAdd:d=>{const p=POS.find(x=>x.id===d.id),pid=v('#fc_poAddP');const l=p.lines.find(x=>x.p===pid);if(l)l.q++;else p.lines.push({p:pid,q:1,cost:part(pid).cost});poDlg(p.id)},
 fc_poDel:d=>{const p=POS.find(x=>x.id===d.id);p.lines.splice(+d.k,1);poDlg(p.id)},
 fc_poCancel:d=>{const i=POS.findIndex(x=>x.id===d.id);POS.splice(i,1);closeDlg();rr();snack(tt('poDiscarded'),'delete')},
 fc_poGo:d=>{const p=POS.find(x=>x.id===d.id);
  if(p.status==='draft'){if(!p.lines.length)return poDlg(p.id,tt('eNoLines'));if(p.lines.some(l=>!Number.isInteger(+l.q)||+l.q<1))return poDlg(p.id,tt('eQty'));p.lines.forEach(l=>l.q=+l.q);p.status='approved';snack(tt('poApproved',{c:poCode(p)}))}
  else if(p.status==='approved'){p.status='ordered';p.eta=add(TODAY,5);snack(tt('poOrdered',{c:poCode(p)}),'local_shipping')}
  else if(p.status==='ordered'){const loc=v('#fc_rcvLoc')||'store';p.lines.forEach(l=>{const pt=part(l.p);pt.qty[loc]=(pt.qty[loc]||0)+l.q});p.status='received';p.rcvAt=TODAY;snack(tt('poReceived',{c:poCode(p)}),'inventory')}
  rr();poDlg(p.id)},
 /* vendors */
 fc_vendF:d=>{st.vendF=d.v;rr()},fc_ven:d=>venDlg(d.id),
 fc_coiReq:d=>{const x=vend(d.id);snack(tt('coiRequested',{n:x.name}),'mail')},
 fc_venNew:()=>{st.f={name:'',trade:'',phone:'',email:'',coi:'',sla:'48',end:'',val:''};venForm()},
 fc_venEdit:d=>{const x=vend(d.id);st.f={id:x.id,name:x.name,trade:tx(x.trade),phone:x.phone,email:x.email,coi:iso(x.coi),sla:String(x.sla),end:iso(x.end),val:x.val?String(x.val):''};venForm()},
 fc_venSave:()=>{grab();const f=st.f,e={};if(!(f.name||'').trim())e.name=tt('eName');if(f.phone.trim()&&!okPhone(f.phone))e.phone=tt('ePhone');if(f.email.trim()&&!okEmail(f.email.trim()))e.email=tt('eEmail');if(!pd(f.coi))e.coi=tt('eCOI');if(f.sla!==''&&!(+f.sla>=1))e.sla=tt('eNum');if(f.val!==''&&!(+f.val>=0))e.val=tt('eCost');
  if(hasErr(e))return venForm(e);const o={name:f.name.trim(),phone:f.phone.trim(),email:f.email.trim(),coi:pd(f.coi),sla:+f.sla||48,end:pd(f.end),val:+f.val||0};let x;
  if(f.id){x=vend(f.id);if(f.trade.trim()!==tx(x.trade))x.trade=f.trade.trim();Object.assign(x,o)}else{x={id:'v'+Date.now(),trade:f.trade.trim(),start:o.end?TODAY:null,renew:'manual',rating:0,...o};VEND.push(x)}
  st.f={};rr();venDlg(x.id);snack(f.id?tt('saved'):tt('vendAdded'))},
 /* bookings */
 fc_bkTab:d=>{st.bkTab=d.v;rr()},
 fc_day:d=>{st.day=+d.d?add(st.day,+d.d):TODAY;rr()},
 fc_bkO:d=>bkDlg(d.id),
 fc_bkNew:d=>{const h=+d.h||18;st.f={title:'',room:d.room&&BOOKABLE.includes(d.room)?d.room:'mph',day:iso(d.h?st.day:dd(st.day)<0?TODAY:st.day),s:hm(h*60),e:hm(Math.min(23,h+1)*60),org:'',contact:'',ppl:'20',type:'internal',chairs:'',tables:'',setupMins:'0',tearMins:'0',rep:'none',until:'',notes:'',status:'ok'};bkForm()},
 fc_bkPub:()=>{st.f={pub:1,title:'',room:'mph',day:iso(add(TODAY,14)),s:'12:00',e:'15:00',org:'',contact:'',ppl:'60',etype:'aqiqah',chairs:'60',tables:'8',su_kitchen:'1',notes:'',agree:''};bkForm()},
 fc_bkSave:()=>{grab();const f=st.f,e={},b=formBk(),r=room(f.room),n=+f.ppl;bkValid(f,e,b,r,n);if(!(f.org||'').trim())e.org=tt('eOrg');
  const until=pd(f.until);if(f.rep==='week'){if(!until)e.until=tt('eDate');else if(b&&until<=b.day)e.until=tt('eUntil')}
  let dates=[];if(!hasErr(e)&&b){const is=bkIssues(b);if(is.hard.length&&f.rep!=='week'){e.clash=is.hard.map(issueTxt);e.free=BOOKABLE.filter(id=>id!==f.room&&room(id).cap>=n&&!bkIssues({...b,room:id}).hard.length)}if(is.warn.length&&!f.warnOk){e.warn=is.warn.map(issueTxt);f.warnOk=1;if(!e.clash){return bkForm(e)}}
   if(f.rep==='week'){for(let d=b.day;d<=until&&dates.length<52;d=add(d,7))dates.push(d);const bad=dates.filter(d=>bkIssues({...b,day:d}).hard.length);if(bad.length)f.skipShown=1;if(bad.length&&!f.skip)e.series=tt('seriesClash',{n:bad.length,d:bad.slice(0,4).map(fMD).join(', ')});if(bad.length===dates.length)e.series=tt('seriesAll');dates=dates.filter(d=>!bad.includes(d))}}
  if(hasErr(e)||e.series&&!(f.skip&&dates.length))return bkForm(e);
  const base={room:f.room,s:b.s,e:b.e,title:f.title.trim(),org:f.org.trim(),contact:f.contact.trim(),ppl:n,type:f.type,setup:b.setup,setupMins:b.setupMins,tearMins:b.tearMins,notes:f.notes.trim(),status:f.status,deposit:f.type==='rental'?'due':'none'};
  let sid='';if(f.rep==='week'){sid='s'+Date.now();SERIES.push({id:sid,freq:'week',title:f.title.trim()})}const made=(f.rep==='week'?dates:[b.day]).map(d=>{st.bn++;const x={id:'b'+st.bn,day:d,series:sid,...base};BK.push(x);return x});
  let ws=[];if(f.status==='ok')made.slice(0,1).forEach(x=>ws=genSetupWOs(x));st.day=b.day;st.bkTab='day';st.f={};closeDlg();goSec('book');
  snack(f.rep==='week'?tt('seriesMade',{n:made.length}):f.status==='ok'?(ws.length?tt('bkMadeWO',{n:ws.length}):tt('bkMade')):tt('bkReq'),'event_available')},
 fc_bkPubSave:()=>{grab();const f=st.f,e={},b=formBk(),r=room(f.room),n=+f.ppl;bkValid(f,e,b,r,n);if(!(f.org||'').trim())e.org=tt('eName');const c=(f.contact||'').trim();if(!c)e.contact=tt('eContactReq');else if(!okEmail(c)&&!okPhone(c))e.contact=tt('eContact');if(!f.agree)e.agree=tt('eAgree');
  if(!hasErr(e)&&b){const is=bkIssues(b);if(is.hard.length){e.clash=[tt('notAvail')];e.free=BOOKABLE.filter(id=>id!=='main'&&id!==f.room&&room(id).cap>=n&&!bkIssues({...b,room:id}).hard.length)}}
  if(hasErr(e)||e.clash)return bkForm(e);st.bn++;const x={id:'b'+st.bn,room:f.room,day:b.day,s:b.s,e:b.e,title:f.title.trim(),org:f.org.trim(),contact:c,ppl:n,type:'rental',setup:b.setup,setupMins:b.setupMins,tearMins:b.tearMins,notes:f.notes.trim(),status:'pending',deposit:'due',series:''};BK.push(x);
  st.f={};openDlg(head(et('pubReq'))+`<div class="dlg-body fc_dlgb fc_pub"><div class="success-ic">${ms('event_available')}</div><div class="t-headline" style="text-align:center">${et('thanks')}</div><p class="t-body-l" style="text-align:center">${et('pubSent')}</p><div class="total-row">${et('estFee')}<b class="num">${money(fee(x).total)}</b></div></div><div class="dlg-foot">${btn('filled','closeDlg',tt('close'))}</div>`);rr()},
 fc_bkOk:d=>{const b=BK.find(x=>x.id===d.id),is=bkIssues(b,b.id);if(is.hard.length){bkDlg(b.id);snack(tt('cantAppr'),'event_busy');return}b.status='ok';const ws=genSetupWOs(b);closeDlg();rr();snack(ws.length?tt('bkApprWO',{n:ws.length}):tt('bkApproved'),'event_available')},
 fc_bkNo:d=>{BK.find(x=>x.id===d.id).status='declined';closeDlg();rr();snack(tt('bkDeclined'),'event_busy')},
 fc_bkDel:d=>{const b=BK.find(x=>x.id===d.id);(b.wos||[]).forEach(id=>{const w=wo(id);if(w&&w.status!=='done'){WOS.splice(WOS.indexOf(w),1)}});BK.splice(BK.indexOf(b),1);closeDlg();rr();snack(tt('bkCanceled'),'event_busy')},
 fc_dep:d=>{const b=BK.find(x=>x.id===d.id);b.deposit=d.v;rr();snack(tt('dep_'+d.v),'payments')},
 /* janitorial */
 fc_janTab:d=>{st.janTab=d.v;rr()},fc_shift:d=>{st.shift=d.v;rr()},
 fc_cl:d=>{const a=CLEAN[st.shift][+d.a],x=a.items[+d.i];x.d=!x.d;if(a.items.every(i=>i.d)){a.by=st.as;a.at=now();snack(tt('areaOk'))}else a.by=null;rr()},
 fc_clAll:d=>{const a=CLEAN[st.shift][+d.a];a.items.forEach(i=>i.d=true);a.by=st.as;a.at=now();rr();snack(tt('areaOk'))},
 fc_clReset:()=>{CLEAN[st.shift].forEach(a=>{a.items.forEach(i=>i.d=false);a.by=null});rr();snack(tt('roundReset'),'restart_alt')},
 fc_inspNew:()=>{st.f={area:'wm',note:''};inspForm()},
 fc_inspSave:()=>{grab();const f=st.f,e={};CRIT.forEach(c=>{if(!f['c_'+c])e['c_'+c]=tt('eRate')});if(hasErr(e))return inspForm(e);
  const i={id:'in'+Date.now(),at:now(),area:f.area,by:st.as,sc:CRIT.map(c=>+f['c_'+c]),note:f.note.trim()};INSP.push(i);st.f={};st.janTab='insp';goSec('jan');inspDlg(i.id);snack(tt('inspSaved',{n:inspScore(i)}),'fact_check')},
 fc_inspO:d=>inspDlg(d.id),
 fc_inspWO:d=>{const i=INSP.find(x=>x.id===d.id),low=CRIT.filter((c,k)=>i.sc[k]<=3);openWOForm({title:tt('inspWOTitle',{a:roomN(i.area)}),room:i.area,team:'jan',who:'u2',type:'repair',due:iso(add(TODAY,1)),steps:low.map(c=>tt('cr_'+c)).join('\n'),desc:tx(i.note)})},
 fc_useNew:()=>{st.f={p:'p1',q:'',area:'rrm'};useForm()},
 fc_useSave:()=>{grab();const f=st.f,p=part(f.p),e={},q=+f.q;if(!Number.isInteger(q)||q<1)e.q=tt('eQty');else if(q>qtyOf(p))e.q=tt('eStock',{n:qtyOf(p),u:tx(p.u)});if(hasErr(e))return useForm(e);
  let left=q;['jan','pantry','store'].forEach(k=>{if(p.qty[k]==null)return;const t2=Math.min(left,p.qty[k]);p.qty[k]-=t2;left-=t2});USAGE.push({p:p.id,q,area:f.area,at:TODAY,by:st.as});st.f={};closeDlg();st.janTab='use';goSec('jan');snack(isLow(p)?tt('nowLow',{n:tx(p.name)}):tt('useSaved'),isLow(p)?'warning':'check_circle')},
 fc_rdy:d=>{const r=READY.find(x=>x.id===d.r);r.items[+d.i].d=!r.items[+d.i].d;rr()},
 /* safety */
 fc_safeTab:d=>{st.safeTab=d.v;rr()},
 fc_comp:d=>{st.f={};compDlg(d.id)},
 fc_compSave:d=>{grab();const c=COMP.find(x=>x.id===d.id),dt=pd(st.f.date),e={};if(!dt)e.date=tt('eDate');else if(dd(dt)>0)e.date=tt('eFuture');if(hasErr(e))return compDlg(c.id,e);c.last=dt;if(c.asset){const a=asset(c.asset);a&&a.hist.unshift({d:dt,k:'insp',t:c.title,cost:0})}st.f={};rr();compDlg(c.id);snack(tt('compRecorded',{d:fDay(compNext(c))}),'task_alt')},
 fc_compWO:d=>{const c=COMP.find(x=>x.id===d.id);openWOForm({title:tx(c.title),type:'safety',pri:compState(c)==='over'?'high':'med',room:c.asset?asset(c.asset).room:'mech',asset:c.asset||'',ven:c.ven,who:'u1',due:iso(dd(compNext(c))<0?add(TODAY,7):compNext(c)),desc:c.src})},
 fc_incNew:()=>{const n=now();st.f={date:iso(TODAY),time:hm(n.getHours()*60+n.getMinutes()),type:'injury',room:'',desc:'',person:'',by:st.as,treat:'none',staff:''};incForm()},
 fc_incSave:()=>{grab();const f=st.f,e={},dt=pd(f.date),tm=toM(f.time);if(!dt)e.date=tt('eDate');else if(dd(dt)>0)e.date=tt('eFuture');if(tm==null)e.time=tt('eTimeR');if(!f.room)e.room=tt('eLoc');if((f.desc||'').trim().length<10)e.desc=tt('eDesc');if(hasErr(e))return incForm(e);
  const i={id:'ic'+Date.now(),at:new Date(dt.getFullYear(),dt.getMonth(),dt.getDate(),Math.floor(tm/60),tm%60),type:f.type,room:f.room,person:f.person.trim()||null,desc:f.desc.trim(),treat:f.treat,staff:!!f.staff,status:'open',action:null,by:f.by};INCID.push(i);st.f={};st.safeTab='inc';goSec('safe');incDlg(i.id);snack(tt('incSaved'),'report')},
 fc_incO:d=>{st.f={};incDlg(d.id)},
 fc_incClose:d=>{grab();const i=INCID.find(x=>x.id===d.id);if((st.f.action||'').trim().length<5)return incDlg(i.id,{action:tt('eAction')});i.action=st.f.action.trim();i.status='closed';st.f={};rr();incDlg(i.id);snack(tt('incClosedMsg'),'task_alt')},
 fc_incWO:d=>{const i=INCID.find(x=>x.id===d.id);openWOForm({title:tt('incWOTitle',{a:roomN(i.room)}),type:'safety',pri:'high',room:i.room,desc:tx(i.desc),due:iso(add(TODAY,2))})},
 fc_drillNew:()=>{st.f={type:'fire',date:iso(TODAY),mins:'',ppl:'',note:''};drillForm()},
 fc_drillSave:()=>{grab();const f=st.f,e={},dt=pd(f.date);if(!dt)e.date=tt('eDate');else if(dd(dt)>0)e.date=tt('eFuture');if(!(+f.mins>=1))e.mins=tt('eNum1');if(!(Number.isInteger(+f.ppl)&&+f.ppl>=1))e.ppl=tt('eNum1');if(hasErr(e))return drillForm(e);
  DRILLS.push({id:'dr'+Date.now(),at:dt,type:f.type,mins:+f.mins,ppl:+f.ppl,note:f.note.trim()});if(f.type==='fire'){const c=COMP.find(x=>x.id==='eap');if(c&&dt>c.last)c.last=dt}st.f={};closeDlg();st.safeTab='drill';goSec('safe');snack(tt('drillSaved'),'task_alt')},
 fc_planRev:d=>{const p=PLANS.find(x=>x.id===d.id);p.rev=TODAY;rr();snack(tt('planReviewed'),'task_alt')},
 /* security */
 fc_secTab:d=>{st.secTab=d.v;rr()},
 fc_keyOut:d=>{st.f={k:d.id,kind:'team',u:'u3',name:'',due:'',signed:''};keyForm()},
 fc_keySave:()=>{grab();const f=st.f,k=KEYS.find(x=>x.id===f.k),e={},due=pd(f.due);if(f.kind==='ext'){if(!(f.name||'').trim())e.name=tt('eName');if(!due)e.due=tt('eDueBack')}if(due&&dd(due)<0)e.due=tt('ePast');if(!f.signed)e.signed=tt('eSigned');if(hasErr(e))return keyForm(e);
  k.holder=f.kind==='ext'?'ext:'+f.name.trim():f.u;k.issued=TODAY;k.due=due;k.log.push({k:'out',who:k.holder,at:now()});st.f={};closeDlg();rr();snack(tt('keyIssued',{k:k.id,n:keyHolder(k)}),'key')},
 fc_keyIn:d=>{const k=KEYS.find(x=>x.id===d.id),n=keyHolder(k);k.log.push({k:'in',who:k.holder,at:now()});k.holder='';k.issued=null;k.due=null;rr();snack(tt('keyReturned',{k:k.id,n}),'key')},
 fc_keyLost:d=>{const k=KEYS.find(x=>x.id===d.id);k.lost=true;rr();snack(tt('fobOff',{k:k.id}),'key_off')},
 fc_alNew:()=>{st.f={name:'',u:'',role:'backup'};alForm()},
 fc_alSave:()=>{grab();const f=st.f;if(!f.u&&!(f.name||'').trim())return alForm({name:tt('eHolder')});ALARM.push(f.u?{u:f.u,role:P(...(f.role==='primary'?['Primary','أساسي']:['Backup','احتياطي']))}:{name:f.name.trim(),role:P(...(f.role==='primary'?['Primary','أساسي']:['Backup','احتياطي']))});st.f={};closeDlg();rr();snack(tt('holderAdded'),'person_add')},
 fc_alDel:d=>{ALARM.splice(+d.i,1);rr();snack(tt('holderRemoved'),'person_remove')},
 fc_visNew:()=>{st.f={name:'',co:'',purpose:'meeting',host:'',brief:''};visForm()},
 fc_visSave:()=>{grab();const f=st.f,e={};if(!(f.name||'').trim())e.name=tt('eName');if(!f.host)e.host=tt('eHost');if(f.purpose==='contractor'&&!f.brief)e.brief=tt('eBrief');if(hasErr(e))return visForm(e);
  const n=VIS.filter(x=>sameDay(x.in,TODAY)).length+40;const x={id:'vs'+Date.now(),name:f.name.trim(),co:f.co.trim(),host:f.host,purpose:f.purpose,in:now(),out:null,badge:(f.purpose==='contractor'?'C-':'V-')+n};VIS.push(x);st.f={};closeDlg();st.secTab='vis';goSec('sec');snack(tt('hostNotified',{n:whoN(x.host),b:x.badge}),'notifications_active')},
 fc_visOut:d=>{const x=VIS.find(y=>y.id===d.id);x.out=now();rr();snack(tt('signedOut',{n:x.name}),'logout')},
 fc_lockT:d=>{st.lockNote=v('#fc_lockNote');st.lock[d.k]=!st.lock[d.k];rr()},
 fc_lockSave:()=>{st.lockNote=v('#fc_lockNote');const miss=LOCKITEMS.filter(k=>!st.lock[k]);if(miss.length&&!st.lockNote.trim()){st.lockErr=true;rr();st.lockErr=false;return}
  LOCKUP.push({at:now(),by:st.as,ok:LOCKITEMS.length-miss.length,miss,note:st.lockNote.trim()});st.lock={};st.lockNote='';rr();snack(miss.length?tt('lockedPartial',{n:miss.length}):tt('lockedAll'),'lock')},
 /* utilities */
 fc_util:d=>{st.util=d.v;rr()},
 fc_urNew:()=>{st.f={u:st.util,v:'',at:iso(TODAY)};urForm()},
 fc_urSave:()=>{grab();const f=st.f,e={},val=+f.v,at=pd(f.at),lastR=UREAD.filter(r=>r.u===f.u).sort((a,b)=>b.at-a.at)[0];if(f.v===''||isNaN(val)||val<0)e.v=tt('eNumber');else if(lastR&&val<lastR.v)e.v=tt('eLower',{n:nf(lastR.v)});if(!at)e.at=tt('eDate');else if(dd(at)>0)e.at=tt('eFuture');if(hasErr(e))return urForm(e);
  UREAD.push({u:f.u,at,v:val});st.f={};closeDlg();rr();snack(lastR?tt('urSaved',{n:nf(val-lastR.v),u:tt('u_'+UK[f.u][0])}):tt('readingSaved'),'speed')},
 fc_billNew:()=>{st.f={u:st.util,m:'2026-11',use:'',cost:''};billForm()},
 fc_billSave:()=>{grab();const f=st.f,e={},m=/^(\d{4})-(\d\d)$/.exec(f.m||'');if(!m)e.m=tt('eMonth');else if(new Date(+m[1],+m[2]-1,1)>TODAY)e.m=tt('eFuture');if(!(+f.use>=0)||f.use==='')e.use=tt('eNumber');if(!(+f.cost>=0)||f.cost==='')e.cost=tt('eCost');if(hasErr(e))return billForm(e);
  const d=new Date(+m[1],+m[2]-1,1);let x=UTIL.find(y=>sameDay(y.m,d));if(!x){x={m:d,e:0,g:0,w:0,ec:0,gc:0,wc:0};UTIL.push(x);UTIL.sort((a,b)=>a.m-b.m)}x[f.u]=+f.use;x[UK[f.u][1]]=+f.cost;st.util=f.u;st.f={};closeDlg();rr();snack(tt('billSaved'),'receipt')},
 /* budget */
 fc_projNew:()=>{st.f={name:'',budget:'',fund:'',phases:''};projForm()},
 fc_projSave:()=>{grab();const f=st.f,e={},ph=stepsOf(f.phases);if(!(f.name||'').trim())e.name=tt('eName');if(!(+f.budget>0))e.budget=tt('eBudget');if(ph.length<2)e.phases=tt('ePhases');if(hasErr(e))return projForm(e);
  PROJ.push({id:'cp'+Date.now(),name:f.name.trim(),budget:+f.budget,spent:0,fund:f.fund.trim()||tt('tbd'),phases:ph.map((n,i)=>({n,s:i===0?'active':'next',d:addM(TODAY,i+1)}))});st.f={};closeDlg();rr();snack(tt('projAdded'),'construction')},
 fc_projNext:d=>{const p=PROJ.find(x=>x.id===d.id),i=p.phases.findIndex(x=>x.s==='active');if(i<0)return;p.phases[i].s='done';p.phases[i].d=TODAY;if(p.phases[i+1])p.phases[i+1].s='active';rr();snack(p.phases[i+1]?tt('phaseNow',{p:tx(p.phases[i+1].n)}):tt('projDone'),'flag')}
};
function bkValid(f,e,b,r,n){if((f.title||'').trim().length<3)e.title=tt('eTitle');const day=pd(f.day);if(!day)e.day=tt('eDate');else if(dd(day)<0)e.day=tt('ePast');const s=toM(f.s),en=toM(f.e);if(s==null)e.s=tt('eTimeR');if(en==null)e.e=tt('eTimeR');else if(s!=null&&en<=s)e.e=tt('eTime');
 if(!(Number.isInteger(n)&&n>=1))e.ppl=tt('eNum1');else if(n>r.cap)e.ppl=tt('eCap',{r:L(r.n),n:r.cap});['chairs','tables'].forEach(k=>{if(f[k]!==''&&f[k]!=null&&!(Number.isInteger(+f[k])&&+f[k]>=0))e[k]=tt('eNum')})}
function alForm(e={}){st.redraw=alForm;dlgForm(tt('addHolder'),`<div class="fc_note">${ms('lock')}<span class="t-body-s">${et('alarmNote')}</span></div>`+fld(tt('teamMember'),sel('u',[['',tt('outside')],...whoOpts(false)]))+fld(tt('holderName')+(st.f.u?'':' *'),inp('name','text','maxlength="60"'),e.name,tt('hHolderAl'))+segF('role',tt('role'),[['primary',tt('primary')],['backup',tt('backup')]]),'fc_alSave',tt('save'),e)}
const MH_isDesk=()=>matchMedia('(min-width:840px)').matches;

/* ---------- loader and registration ---------- */
const FC_BASE=(()=>{const s=document.currentScript&&document.currentScript.src||'modules/facility.js';return s.replace(/facility\.js(\?.*)?$/,'')})();
let FC_LOAD='loading',FC_I18N={en:{},ar:{}},booted=false;
function buildI18n(){const W=window.MH_FC_I18N||{};const en={mod_facility:'Facility',mod_facility_d:'Work orders, maintenance, assets, rooms, safety and security'},ar={mod_facility:'المرافق',mod_facility_d:'أوامر العمل والصيانة والأصول والقاعات والسلامة والأمن'};
 for(const k in W){en['fc_'+k]=W[k][0];ar['fc_'+k]=W[k][1]}FC_I18N={en,ar};return FC_I18N}
function init(){const S0=window.MH_FC_SEED();DB=S0;({CAMPUS,BLDG,FLOORS,ROOMS,TEAM,TEAMS,VEND,ASSETS,STOCK,PARTS,POS,PMS,METERLOG,REQS,BK,SERIES,PRAY,CLEAN,CRIT,INSP,USAGE,READY,COMP,INCID,DRILLS,PLANS,KEYS,ALARM,VIS,LOCKITEMS,LOCKUP,UTIL,UREAD,BUD,PROJ}=S0);
 WOS=[...S0.WOS,...S0.HIST];st.n=Math.max(...WOS.map(w=>w.n));
 BK.filter(b=>b.status==='ok'&&hasSetup(b)&&dd(b.day)>=0&&dd(b.day)<=2).forEach(genSetupWOs);pmTick();
 MH.data.facility={openWorkOrders:()=>openWOs().length,rooms:()=>ROOMS.map(r=>({id:r.id,name:L(r.n),cap:r.cap})),isRoomFree:(rid,day,s,e)=>!bkIssues({room:rid,day,s,e,setupMins:0,tearMins:0}).hard.length,lowStock:()=>PARTS.filter(isLow).map(p=>tx(p.name))}}
function homeHook(){if(!DB)return{};const open=openWOs(),urg=open.filter(w=>w.pri==='high');
 const att=attention().slice(0,4).map(a=>({icon:a.icon,tone:a.tone,title:a.title,sub:a.sub,tag:{tone:a.tone==='hi'?'bad':a.tone==='md'?'warn':'info',label:a.tone==='hi'?tt('urgent'):tt('review')},act:a.act,data:a.data}));
 const up=[...PMS.filter(p=>p.on&&dd(pmDue(p))>=0&&dd(pmDue(p))<=14).map(p=>({date:pmDue(p),title:tx(p.title),sub:tt('pmShort')+' · '+roomN(p.room),act:'fc_pm',data:{id:p.id}})),...COMP.filter(c=>dd(compNext(c))>=0&&dd(compNext(c))<=30).map(c=>({date:compNext(c),title:tx(c.title),sub:tt('compliance')+' · '+c.src,act:'fc_comp',data:{id:c.id}}))].sort((a,b)=>a.date-b.date).slice(0,4);
 return{tiles:[{icon:'home_repair_service',value:open.length,label:tt('tileOpen'),act:'fc_go',data:{sec:'wo'},alert:urg.length>0}],upcoming:up,attention:att}}
function search(q){if(!DB)return[];const R=[];
 WOS.forEach(w=>{if(match(q,w.title,code(w)))R.push({icon:'assignment',title:tx(w.title),sub:`${code(w)} · ${tt('s_'+w.status)}`,act:'fc_wo',data:{id:w.id}})});
 ASSETS.forEach(a=>{if(match(q,a.name,a.tag))R.push({icon:CAT_IC[a.cat]||'inventory',title:tx(a.name),sub:`${a.tag} · ${roomN(a.room)}`,act:'fc_asset',data:{id:a.id}})});
 ROOMS.forEach(r=>{if(match(q,r.n))R.push({icon:'meeting_room',title:L(r.n),sub:tt('roomSub',{c:r.cap||'—'}),act:'fc_room',data:{id:r.id}})});
 PARTS.forEach(p=>{if(match(q,p.name))R.push({icon:'inventory_2',title:tx(p.name),sub:tt('stockLine',{q:qtyOf(p),u:tx(p.u),a:p.min,b:p.max}),act:'fc_part',data:{id:p.id}})});
 VEND.forEach(x=>{if(match(q,x.name,x.trade))R.push({icon:'storefront',title:x.name,sub:tx(x.trade),act:'fc_ven',data:{id:x.id}})});
 BK.forEach(b=>{if(b.status!=='declined'&&dd(b.day)>=0&&match(q,b.title))R.push({icon:'event',title:tx(b.title),sub:`${roomN(b.room)} · ${fDay(b.day)}`,act:'fc_bkO',data:{id:b.id}})});
 COMP.forEach(c=>{if(match(q,c.title,c.src))R.push({icon:'gavel',title:tx(c.title),sub:c.src,act:'fc_comp',data:{id:c.id}})});
 const seen=new Set();return R.filter(r=>{const k=r.act+r.data.id;if(seen.has(k))return false;seen.add(k);return true}).slice(0,5)}
function onInput(e){const id=e.target.id||'';
 if(id==='fc_q'){st.q[st.sec]=e.target.value;rr(true);return true}
 if(id.startsWith('fc_pol_')){const p=POS.find(x=>x.id===e.target.dataset.id);p.lines[+e.target.dataset.k].q=e.target.value;const o=$('#fc_potot');if(o)o.textContent=m2(sum(p.lines.map(l=>(+l.q||0)*l.cost)));return true}
 return id.startsWith('fc_')}
function onChange(e){const id=e.target.id||'';
 if(id==='fc_s_photo'){grabS();st.s.photo=!!(e.target.files&&e.target.files.length);drawScan();return true}
 if(/^fc_wo_(who|team|ven)$/.test(id)){const w=wo(e.target.dataset.id),k=id.slice(6);w[k]=e.target.value;if(k==='who')w.log.push(LG(now(),'me','assign',{u:w.who}));rr();woDlg(w.id);snack(k==='who'?(w.who?tt('log_assign',{n:whoN(w.who)}):tt('log_unassign')):tt('saved'),'person');return true}
 if(id==='fc_vc'){const w=wo(e.target.dataset.id);w.vcost=Math.max(0,+e.target.value||0);rr();woDlg(w.id);return true}
 if(id==='fc_f_asset'&&e.target.value){const a=asset(e.target.value),l=$('#fc_f_room');if(a&&l&&!l.value)l.value=a.room;return true}
 if(id==='fc_f_rep'||id==='fc_f_room'&&st.f&&st.f.pub!==undefined){grab();st.redraw({});return true}
 if(id==='fc_as'){st.as=e.target.value;rr();return true}
 if(id==='fc_s_item'){st.s.item=e.target.value;return true}
 return id.startsWith('fc_')}
function boot(){if(booted)return;booted=true;buildI18n();try{init();FC_LOAD='ok'}catch(err){console.error('[facility] init failed',err);FC_LOAD='err';DB=null}
 register({key:'facility',icon:'home_repair_service',core:true,order:50,i18n:FC_I18N,css:CSS,view,
  summary(){return DB?tt('sum',{n:openWOs().length,m:REQS.filter(r=>r.status==='new').length}):''},
  home:homeHook,search,
  create(){return[{icon:'assignment',label:tt('newWO'),act:'fc_woNew'},{icon:'qr_code_scanner',label:tt('report'),act:'fc_scan',data:{id:''}},{icon:'meeting_room',label:tt('book'),act:'fc_bkNew'},{icon:'how_to_reg',label:tt('signIn'),act:'fc_visNew'},{icon:'report',label:tt('reportInc'),act:'fc_incNew'}]},
  fab(){if(!DB)return null;const m=MAIN[st.sec];return{icon:m[1],label:tt(m[2]),act:m[0]}},
  actions:A,onInput,onChange});
 /* parts load async: honour a #facility deep link that arrived before registration */
 if(location.hash.slice(1)==='facility'&&MH.view!=='facility')setTimeout(()=>{if(MH.view!=='facility')MH.go('facility')},0)}
/* the strings and seed data live in modules/facility-parts/ to keep each file well under 250 KB */
function loadParts(){FC_LOAD='loading';const need=[['MH_FC_I18N','i18n.js'],['MH_FC_SEED','data.js']].filter(([g])=>!window[g]);let left=need.length,failed=false;
 if(!left){if(booted){try{init();FC_LOAD='ok'}catch(e){FC_LOAD='err'}MH.render()}else boot();return}
 need.forEach(([g,f])=>{const sc=document.createElement('script');sc.src=FC_BASE+'facility-parts/'+f;sc.onload=()=>{if(--left===0)done()};sc.onerror=()=>{failed=true;console.error('[facility] could not load part',f);if(--left===0)done()};document.head.appendChild(sc)});
 function done(){if(booted){if(window.MH_FC_SEED&&!failed){buildI18n();try{init();FC_LOAD='ok'}catch(e){FC_LOAD='err'}}else FC_LOAD='err';MH.render()}else{if(!window.MH_FC_SEED)FC_LOAD='err';boot();if(FC_LOAD==='err')MH.render()}}}
