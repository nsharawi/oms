/* ---------- guided flows (MH.wizard): one decision per step, review before saving, draft kept if closed ----------
   Campus setup: Limble / UpKeep "Locations" hierarchy (building > floor > room) created up front.
   New asset + PM plan: Limble "Add asset" → "Add PM", MaintainX asset + recurring work order.
   Work order: MaintainX / UpKeep create-work-order form (what, where, priority, assignee, checklist, photos).
   Room booking: Skedda / EMS / FMX space request (event, room and time with conflict check, setup, review). */
const F=o=>MH.field(o),VL=id=>MH.val(id);
const remember=o=>Object.assign(st.last,o);
const PEND={};let pendSeq=0;
/* after a guided save: say so, reload the module data (old data stays on screen) and optionally open the new record */
function afterSave(msg,icon,then){snack(msg,icon||'check_circle');if(then)st.afterLoad=then;MH.refresh('facility.');}
const wzSw=(id,on,label,sub,show)=>`<div class="switch-row fc_wsw"><div><div class="t-body-l">${esc(label)}</div>${sub?`<div class="t-body-s muted">${esc(sub)}</div>`:''}</div><button type="button" id="${id}" class="switch st ${on?'on':''}" data-act="fc_wzSw" ${show?`data-show="${show}"`:''} role="switch" aria-checked="${!!on}" aria-label="${esc(label)}"></button></div>`;
const wzCheck=(k,on,label)=>`<button type="button" class="check-row st" data-act="fc_wzTog" data-k="${esc(k)}" role="checkbox" aria-checked="${!!on}"><span class="cb ${on?'on':''}">${on?ms('check'):''}</span><span class="lbl">${esc(label)}</span></button>`;
const wzErr=m=>m?`<div class="fc_ferr" role="alert">${esc(m)}</div>`:'';
const catOpts=()=>Object.keys(CAT_IC).map(c=>[c,tt('c_'+c)]);
const fieldDL=()=>peopleDL().replace('id="fc_people"','id="fc_w_people"');
const optOf=(opts,v)=>{const o=opts.find(x=>String(x[0])===String(v));return o?o[1]:''};

/* ===== 1. Set up buildings and rooms ===== */
/* [key, room kind, ticked by default, bookable, English, Arabic]: the rooms most masjids have */
const CAMPUS=[['prayer','prayer',1,0,'Main prayer hall','المصلى الرئيسي'],['sisters','prayer',1,0,"Sisters' prayer area",'مصلى النساء'],['wuduM','wudu',1,0,'Wudu area (brothers)','مكان الوضوء (الرجال)'],['wuduW','wudu',1,0,'Wudu area (sisters)','مكان الوضوء (النساء)'],['rest','rest',1,0,'Restrooms','دورات المياه'],['hall','hall',1,1,'Multipurpose hall','القاعة متعددة الأغراض'],['class','class',1,1,'Classroom','فصل دراسي'],['kitchen','kitchen',0,0,'Kitchen','المطبخ'],['office','office',1,0,'Office','المكتب'],['store','store',0,0,'Storage room','المخزن'],['mech','mech',0,0,'Mechanical room','غرفة المعدات'],['park','park',0,0,'Parking lot','موقف السيارات']];
const campusName=x=>MH.lang==='ar'?x[5]:x[4];
const campusBldg=v=>BLDG.find(b=>b.n.trim().toLowerCase()===String(v.bname||'').trim().toLowerCase());
function campusRooms(v){const out=[];CAMPUS.filter(x=>v.pick.includes(x[0])).forEach(x=>{
 if(x[0]==='class'){const n=Math.max(1,+v.classes||1);for(let i=1;i<=n;i++)out.push({name:n>1?campusName(x)+' '+i:campusName(x),kind:x[1],bookable:!!x[3],cap:0})}
 else out.push({name:campusName(x),kind:x[1],bookable:!!x[3],cap:x[0]==='prayer'?(+v.cap||0):0})});
 const have=new Set(ROOMS.filter(r=>campusBldg(v)&&r.b===campusBldg(v).id).map(r=>r.n.toLowerCase()));return out.filter(r=>!have.has(r.name.toLowerCase()))}
function campusWizard(){return MH.wizard({id:'facility.campus',title:tt('wzCampusT'),finishLabel:tt('wzCampusGo'),
 initial:{bname:BLDG.length?'':tt('defBldg'),floor:tt('defFloor'),pick:CAMPUS.filter(x=>x[2]).map(x=>x[0]),cap:'',classes:'2'},
 steps:[
  {id:'bld',title:tt('building'),sub:tt('wzBldSub'),
   render:(v,e)=>F({id:'fc_w_bname',label:tt('fName'),value:v.bname,err:e.bname,autofocus:true,help:BLDG.length?tt('hBldExisting',{n:BLDG.map(b=>b.n).join(MH.lang==='ar'?'، ':', ')}):tt('hBuilding'),attrs:'maxlength="80" list="fc_w_blds" autocomplete="off"'})+`<datalist id="fc_w_blds">${BLDG.map(b=>`<option value="${esc(b.n)}">`).join('')}</datalist>`
    +F({id:'fc_w_floor',label:tt('floor'),value:v.floor,err:e.floor,help:tt('hFloor'),attrs:'maxlength="40" list="fc_w_floors" autocomplete="off"'})+`<datalist id="fc_w_floors">${[...new Set(ROOMS.map(r=>r.fl))].map(x=>`<option value="${esc(x)}">`).join('')}</datalist>`,
   read:()=>({bname:VL('fc_w_bname'),floor:VL('fc_w_floor')}),
   validate:v=>{const e={};if(!v.bname)e.bname=tt('eName');if(!v.floor)e.floor=tt('eFloor');return e},
   summary:v=>[[tt('fName'),esc(v.bname)+(campusBldg(v)?` <span class="muted">· ${et('existingB')}</span>`:'')],[tt('floor'),esc(v.floor)]]},
  {id:'rooms',title:tt('wzRoomsStep'),sub:tt('wzRoomsSub'),
   render:(v,e)=>`<div class="fc_wpick" role="group" aria-label="${et('wzRoomsStep')}">${CAMPUS.map(x=>wzCheck(x[0],v.pick.includes(x[0]),campusName(x))).join('')}</div>${wzErr(e.pick)}`
    +r2(F({id:'fc_w_cap',kind:'number',label:tt('wzHallCap'),value:v.cap,err:e.cap,optional:true,help:tt('hHallCap'),attrs:'min="0" inputmode="numeric"'}),F({id:'fc_w_classes',kind:'number',label:tt('wzClasses'),value:v.classes,err:e.classes,attrs:'min="1" max="30" inputmode="numeric"'})),
   read:()=>({pick:[...document.querySelectorAll('#dlg [data-act="fc_wzTog"][aria-checked="true"]')].map(b=>b.dataset.k),cap:VL('fc_w_cap'),classes:VL('fc_w_classes')}),
   validate:v=>{const e={};if(!v.pick.length)e.pick=tt('ePickRoom');if(!intOk(v.cap))e.cap=tt('eNum');if(v.pick.includes('class')&&!(Number.isInteger(+v.classes)&&+v.classes>=1&&+v.classes<=30))e.classes=tt('eClasses');if(!e.pick&&!campusRooms(v).length)e.pick=tt('eAllExist');return e},
   summary:v=>{const rs=campusRooms(v);return[[tt('wzRoomsN',{n:rs.length}),esc(rs.map(r=>r.name).join(MH.lang==='ar'?'، ':', '))],[tt('bookableL'),esc(rs.filter(r=>r.bookable).map(r=>r.name).join(MH.lang==='ar'?'، ':', '))]]}}],
 onFinish:async v=>{const rooms=campusRooms(v);let bid=v._bid||(campusBldg(v)||{}).id;
  if(!bid){const r=await dbm('FcAddBuilding',{name:v.bname});bid=v._bid=r.fcBuilding_insert.id}
  v._made=v._made||[];
  for(const r of rooms){if(v._made.includes(r.name))continue;await dbm('FcAddRoom',{buildingId:bid,floor:v.floor,name:r.name,kind:r.kind,capacity:r.cap,sqft:0,bookable:r.bookable,rentalRateCents:0});v._made.push(r.name)}
  st.floor=bid+'|'+v.floor;st.room='';afterSave(tt('wzCampusDone',{n:v._made.length}),'meeting_room');goSec('loc');return true}})}
const intOk=(x,min=0)=>x===''||x==null||(Number.isInteger(+x)&&+x>=min);

/* ===== 2. New asset, with its preventive maintenance schedule ===== */
const PROC_CAT={hvac:'hvac',safety:'safety',plumb:'plumb',veh:'veh',bldg:'bldg',sec:'sec',floor:'jan'};
function astWizard(){loadProcs(()=>{});return MH.wizard({id:'facility.asset',title:tt('addAsset'),finishLabel:tt('wzAssetGo'),
 initial:{name:'',cat:st.last.cat||'hvac',room:st.last.room&&room(st.last.room)?st.last.room:'',ven:'',cond:'good',buy:iso(TODAY),warr:'',cost:'',life:'15',repl:'',mu:'',pm:true,pmTitle:'',freq:'quarter',next:iso(add(TODAY,30)),lead:'7',who:'',steps:''},
 steps:[
  {id:'what',title:tt('wzWhat'),sub:tt('wzAssetSub'),
   render:(v,e)=>F({id:'fc_w_name',label:tt('fName'),value:v.name,err:e.name,autofocus:true,help:tt('hAssetName'),attrs:'maxlength="70"'})
    +r2(F({id:'fc_w_cat',kind:'select',label:tt('cat'),value:v.cat,options:catOpts()}),F({id:'fc_w_room',kind:'select',label:tt('fLoc'),value:v.room,options:roomOpts(),err:e.room,optional:!ROOMS.length}))
    +F({id:'fc_w_ven',kind:'select',label:tt('vendor'),value:v.ven,options:venOpts(),optional:true,help:tt('hAssetVen')}),
   read:()=>({name:VL('fc_w_name'),cat:VL('fc_w_cat'),room:VL('fc_w_room'),ven:VL('fc_w_ven')}),
   validate:v=>{const e={};if(!v.name)e.name=tt('eName');if(!v.room&&ROOMS.length)e.room=tt('eLoc');return e},
   summary:v=>[[tt('fName'),esc(v.name)],[tt('cat'),esc(tt('c_'+v.cat))],[tt('fLoc'),v.room?esc(roomPath(v.room)):''],[tt('vendor'),v.ven&&vend(v.ven)?esc(vend(v.ven).name):'']]},
  {id:'buy',title:tt('wzBuyStep'),sub:tt('wzBuySub'),
   render:(v,e)=>r2(F({id:'fc_w_cond',kind:'select',label:tt('cond'),value:v.cond,options:['good','fair','repair','out'].map(c=>[c,tt('k_'+c)])}),F({id:'fc_w_buy',kind:'date',label:tt('purchased'),value:v.buy,err:e.buy,help:tt('hBuy')}))
    +r2(F({id:'fc_w_warr',kind:'date',label:tt('fWarr'),value:v.warr,err:e.warr,optional:true}),F({id:'fc_w_cost',kind:'number',label:tt('fCost'),value:v.cost,err:e.cost,optional:true,attrs:'min="0" step="0.01" inputmode="decimal"'}))
    +r2(F({id:'fc_w_life',kind:'number',label:tt('fLife'),value:v.life,err:e.life,help:tt('hLife'),attrs:'min="1" max="60" inputmode="numeric"'}),F({id:'fc_w_repl',kind:'number',label:tt('replCost'),value:v.repl,err:e.repl,optional:true,help:tt('hRepl'),attrs:'min="0" step="0.01" inputmode="decimal"'}))
    +F({id:'fc_w_mu',kind:'select',label:tt('meterUnit'),value:v.mu,options:[['',tt('none')],['h',tt('u_h')],['mi',tt('u_mi')]],help:tt('hMeter')}),
   read:()=>({cond:VL('fc_w_cond'),buy:VL('fc_w_buy'),warr:VL('fc_w_warr'),cost:VL('fc_w_cost'),life:VL('fc_w_life'),repl:VL('fc_w_repl'),mu:VL('fc_w_mu')}),
   validate:v=>{const e={},b=pd(v.buy),w=pd(v.warr),life=+v.life;if(!b)e.buy=tt('eDate');else if(dd(b)>0)e.buy=tt('eFuture');if(v.warr&&!w)e.warr=tt('eDate');else if(b&&w&&w<b)e.warr=tt('eWarr');if(v.cost!==''&&!(+v.cost>=0))e.cost=tt('eCost');if(v.repl!==''&&!(+v.repl>=0))e.repl=tt('eCost');if(!Number.isInteger(life)||life<1||life>60)e.life=tt('eLife');return e},
   summary:v=>[[tt('cond'),esc(tt('k_'+v.cond))],[tt('purchased'),pd(v.buy)?esc(fFull(pd(v.buy))):''],[tt('fWarr'),pd(v.warr)?esc(fFull(pd(v.warr))):''],[tt('fCost'),v.cost!==''?esc(m2(+v.cost)):''],[tt('fLife'),esc(tt('lifeYears',{n:v.life}))],[tt('meterUnit'),v.mu?esc(tt('u_'+v.mu)):'']]},
  {id:'pm',title:tt('wzPmStep'),sub:tt('wzPmSub'),
   render:(v,e)=>{const pc=PROC_CAT[v.cat],procs=st.procs.status==='ok'&&pc?st.procs.list.filter(p=>p.cat===pc):[];
    return wzSw('fc_w_pm',v.pm,tt('wzPmOn'),tt('wzPmOnS'),'fc_w_pmbox')+`<div id="fc_w_pmbox" class="form" ${v.pm?'':'hidden'}>`
    +F({id:'fc_w_pmt',label:tt('fPMTitle'),value:v.pmTitle||tt('pmDefT',{n:v.name}),err:e.pmTitle,attrs:'maxlength="90"'})
    +r2(F({id:'fc_w_freq',kind:'select',label:tt('fFreq'),value:v.freq,options:['week','month','quarter','half','year','ramadan'].map(k=>[k,tt('fr_'+k)])}),F({id:'fc_w_next',kind:'date',label:tt('fFirst'),value:v.next,err:e.next}))
    +r2(F({id:'fc_w_lead',kind:'number',label:tt('fLead'),value:v.lead,err:e.lead,help:tt('hLead'),attrs:'min="0" max="60" inputmode="numeric"'}),F({id:'fc_w_who',label:tt('fWho'),value:v.who,optional:true,attrs:'list="fc_w_people" maxlength="80" autocomplete="off"'})+fieldDL())
    +(procs.length?`<div class="fc_wproc"><span class="t-body-s muted">${et('wzProcHint')}</span>${procs.map(p=>btn('text','fc_wzProc',tt('useProc',{t:L(p.title)}),'checklist',{p:p.id})).join('')}</div>`:'')
    +F({id:'fc_w_steps',kind:'textarea',label:tt('fSteps'),value:v.steps,help:tt('hSteps')})+'</div>'},
   read:()=>({pm:VL('fc_w_pm'),pmTitle:VL('fc_w_pmt'),freq:VL('fc_w_freq'),next:VL('fc_w_next'),lead:VL('fc_w_lead'),who:VL('fc_w_who'),steps:VL('fc_w_steps')}),
   validate:v=>{if(!v.pm)return null;const e={},nx=pd(v.next),ld=+v.lead;if((v.pmTitle||'').length<3)e.pmTitle=tt('eTitle');if(!nx)e.next=tt('eDate');else if(dd(nx)<0)e.next=tt('ePast');if(v.lead===''||!Number.isInteger(ld)||ld<0||ld>60)e.lead=tt('eLead');return e},
   summary:v=>v.pm?[[tt('fPMTitle'),esc(v.pmTitle)],[tt('fFreq'),esc(tt('fr_'+v.freq))],[tt('fFirst'),pd(v.next)?esc(fFull(pd(v.next))):''],[tt('fWho'),esc(v.who)],[tt('fSteps'),stepsOf(v.steps).length?esc(tt('nSteps',{n:stepsOf(v.steps).length})):'']]:[[tt('wzPmStep'),et('wzPmNone')]]}],
 onFinish:async v=>{remember({cat:v.cat,room:v.room});let id=v._aid;
  if(!id){v._tag=nextTag();const r=await dbm('FcAddAsset',{tag:v._tag,name:v.name,category:v.cat,roomId:v.room||null,condition:v.cond,vendorId:v.ven||null,purchasedOn:v.buy,costCents:cents(v.cost),lifeYears:+v.life,replacementCents:cents(v.repl||v.cost),warrantyEnds:v.warr||null,meterUnit:v.mu||null});id=v._aid=r.fcAsset_insert.id}
  if(v.pm&&!v._pm){await dbm('FcAddPm',{title:v.pmTitle,trigger:'time',frequency:v.freq,nextDue:v.next,leadDays:+v.lead,meterAssetId:null,everyUnits:null,lastAt:null,roomId:v.room||null,assetId:id,assignee:v.who||null,vendorId:null,priority:'med',steps:stepsOf(v.steps).join('\n')||null});v._pm=1}
  afterSave(v.pm?tt('wzAssetDonePm',{c:v._tag}):tt('assetAdded',{c:v._tag}),'qr_code_2',()=>assetDlg(id));return true}})}

/* ===== 3. New work order (also "edit, then approve" for a problem report) ===== */
const PRI_DUE={high:0,med:3,low:7};
const dueFor=p=>iso(add(TODAY,PRI_DUE[p]??3));
function woWizard(){const w=MH.wizard({id:'facility.wo',title:tt('newWO'),finishLabel:tt('create'),
 initial:{title:'',desc:'',type:'repair',recur:'none',pri:'med',room:st.last.room&&room(st.last.room)?st.last.room:'',asset:'',who:'',team:st.last.team||'maint',ven:'',due:'',dueAuto:true,steps:'',ph:[],rq:''},
 steps:[
  {id:'what',title:tt('wzWoWhat'),sub:tt('wzWoWhatS'),
   render:(v,e)=>`${v.rq?`<div class="fc_okbox">${ms('inbox')}<span>${et('wzFromReq')}</span></div>`:''}`+F({id:'fc_w_title',label:tt('fTitle'),value:v.title,err:e.title,autofocus:true,help:tt('hTitle'),attrs:'maxlength="90"'})
    +F({id:'fc_w_desc',kind:'textarea',label:tt('fDesc'),value:v.desc,attrs:'maxlength="1000"'})
    +r2(F({id:'fc_w_room',kind:'select',label:tt('fLoc'),value:v.room,options:roomOpts(),err:e.room,optional:!ROOMS.length}),F({id:'fc_w_asset',kind:'select',label:tt('fAsset'),value:v.asset,options:assetOpts(),help:ASSETS.length?tt('hWoAsset'):''}))
    +F({id:'fc_w_type',kind:'select',label:tt('fType'),value:v.type,options:['repair','pm','setup','safety','project'].map(k=>[k,tt('type_'+k)])}),
   read:()=>({title:VL('fc_w_title'),desc:VL('fc_w_desc'),room:VL('fc_w_room'),asset:VL('fc_w_asset'),type:VL('fc_w_type')}),
   validate:v=>{const e={};if((v.title||'').length<3)e.title=tt('eTitle');if(!v.room&&ROOMS.length)e.room=tt('eLoc');return e},
   summary:v=>[[tt('fTitle'),esc(v.title)],[tt('fDesc'),esc(v.desc)],[tt('fLoc'),v.room?esc(roomPath(v.room)):''],[tt('fAsset'),v.asset&&asset(v.asset)?esc(tx(asset(v.asset).name)+' · '+asset(v.asset).tag):''],[tt('fType'),esc(tt('type_'+v.type))]]},
  {id:'who',title:tt('wzWoWho'),sub:tt('wzWoWhoS'),
   render:(v,e)=>{const due=v.dueAuto||!v.due?dueFor(v.pri):v.due;
    return F({id:'fc_w_pri',kind:'select',label:tt('fPri'),value:v.pri,options:['high','med','low'].map(k=>[k,tt('p_'+k)]),help:tt('hPri')})
    +r2(F({id:'fc_w_due',kind:'date',label:tt('fDue'),value:due,err:e.due,help:tt('hDue'),attrs:`data-auto="${v.dueAuto||!v.due?1:0}"`}),F({id:'fc_w_recur',kind:'select',label:tt('fRecur'),value:v.recur,options:['none','week','month'].map(k=>[k,tt('rec_'+k)])}))
    +r2(F({id:'fc_w_who',label:tt('fWho'),value:v.who,optional:true,help:tt('hWho'),attrs:'list="fc_w_people" maxlength="80" autocomplete="off"'})+fieldDL(),F({id:'fc_w_team',kind:'select',label:tt('team'),value:v.team,options:teamOpts()}))
    +F({id:'fc_w_ven',kind:'select',label:tt('vendor'),value:v.ven,options:venOpts(),optional:true,help:tt('hWoVen')})},
   read:()=>{const d=$('#fc_w_due');return{pri:VL('fc_w_pri'),due:VL('fc_w_due'),dueAuto:!!(d&&d.dataset.auto==='1'),recur:VL('fc_w_recur'),who:VL('fc_w_who'),team:VL('fc_w_team'),ven:VL('fc_w_ven')}},
   validate:v=>{const e={},d=pd(v.due);if(!d)e.due=tt('eDate');else if(dd(d)<0)e.due=tt('ePast');return e},
   summary:v=>[[tt('fPri'),esc(tt('p_'+v.pri))],[tt('fDue'),pd(v.due)?esc(fFull(pd(v.due))):''],[tt('fRecur'),v.recur!=='none'?esc(tt('rec_'+v.recur)):''],[tt('fWho'),esc(v.who)],[tt('team'),esc(tt('team_'+v.team))],[tt('vendor'),v.ven&&vend(v.ven)?esc(vend(v.ven).name):'']]},
  {id:'list',title:tt('wzWoList'),sub:tt('wzWoListS'),
   render:v=>{const ok=st.procs.status==='ok';const ph=v.ph.filter(k=>PEND[k]);
    return F({id:'fc_w_steps',kind:'textarea',label:tt('fSteps'),value:v.steps,help:tt('hSteps'),attrs:`placeholder="${et('phSteps')}"`})
    +(ok&&st.procs.list.length?`<div class="fc_wproc"><span class="t-body-s muted">${et('wzProcAny')}</span><div class="chips fc_wrap">${st.procs.list.map(p=>`<button type="button" class="chip st" data-act="fc_wzProc" data-p="${esc(p.id)}">${ms('add')}${esc(L(p.title))}</button>`).join('')}</div></div>`:'')
    +`<div class="fc_wph"><div class="t-title-s">${et('photosDocs')}</div><div class="t-body-s muted">${et('wzPhHelp')}</div>
     <div class="btn-row">${btn('tonal','fc_wzPick',tt('wzAddPhoto'),'add_a_photo')}${btn('outlined','fc_wzScan',tt('scanDoc'),'document_scanner')}<input type="file" id="fc_w_file" accept="image/*,.heic,.pdf,application/pdf" multiple hidden></div>
     ${ph.length?`<div class="list fc_mini">${ph.map(k=>{const f=PEND[k];return`<div class="li"><span class="lead sq lo">${ms(/pdf/.test(f.type)?'picture_as_pdf':'image')}</span><span class="grow"><div class="t-body-l fc_ell">${esc(f.name)}</div><div class="t-body-s muted">${esc(tt('wzPhLater'))}</div></span>${ibtn('fc_wzPhDel','close',tt('remove'),{k})}</div>`}).join('')}</div>`:''}</div>`},
   read:()=>({steps:VL('fc_w_steps')}),
   summary:v=>{const n=stepsOf(v.steps).length,p=v.ph.filter(k=>PEND[k]).length;return[[tt('fSteps'),n?esc(tt('nSteps',{n})):''],[tt('photosDocs'),p?esc(tt('nFiles',{n:p})):'']]}}],
 onFinish:async v=>{remember({room:v.room,team:v.team});let id=v._id;
  if(!id){id=await createWO({title:v.title,desc:v.desc,pri:v.pri,type:v.type,room:v.room,asset:v.asset,who:v.who,team:v.team,ven:v.ven,due:pd(v.due),recur:v.recur,steps:stepsOf(v.steps),src:v.rq?'request':'staff',photoBefore:v.ph.some(k=>PEND[k])});v._id=id;v._n=st.lastN}
  if(v.rq&&!v._rqDone){await dbm('FcApproveRequest',{id:v.rq,woId:id});v._rqDone=1}
  const c='WO-'+String(v._n).padStart(4,'0');let failed='';
  for(const k of v.ph){const f=PEND[k];if(!f)continue;try{await MH.files.upload({module:'facility',entity:'workorder',entityId:id},f,{name:f.name,source:f.fcScan?'scan':'upload'});delete PEND[k]}catch(e){failed=(e&&e.message)||t('genericErr')}}
  v.ph.forEach(k=>delete PEND[k]);v.ph=[];
  afterSave(failed?tt('wzWoDoneNoPh',{c,m:failed}):v.rq?tt('reqApproved',{c}):tt('created',{c}),failed?'warning':'assignment',()=>woDlg(id));
  if(!['wo','my','loc','dash','req'].includes(st.sec))st.sec=v.rq?'req':'wo';st.woF='active';st.woX={};goSec(st.sec);return true}});
 st.wzWo=w;return w}
/* the wizard keeps the photos it was given until the work order exists, then uploads them to it */
function wzAddFiles(files,scan){const w=st.wzWo;if(!w)return;w.read();files.forEach(f=>{if(f.size>MH.files.limits.maxBytes){snack(t('fl_tooBig'),'error');return}const k='p'+(++pendSeq);if(scan)f.fcScan=1;PEND[k]=f;w.v.ph.push(k)});w.draw()}
function openWoWizard(prefill){loadProcs(()=>{const w=st.wzWo;if(w&&MH.dlgIsOpen()&&$('#dlg [data-step="list"]')){w.read();w.draw()}});
 const w=woWizard();if(prefill)w.open({...prefill,due:prefill.due||'',dueAuto:!prefill.due,ph:[]});else w.open()}

/* ===== 4. Book a room ===== */
const bkRooms=()=>{const b=bookable();return b.length?b:ROOMS.filter(r=>!['mech','store','roof','park','circ','wudu','rest'].includes(r.type)).map(r=>r.id)};
function bkFrom(v){const day=pd(v.day),s=toM(v.s),e=toM(v.e);if(!day||s==null||e==null)return null;return{room:v.room,day,s,e,ppl:+v.ppl||0,type:v.type,setup:{chairs:+v.chairs||0,tables:+v.tables||0,av:!!v.av,partition:!!v.partition,kitchen:!!v.kitchen},setupMins:+v.setupMins||0,tearMins:+v.tearMins||0}}
/* dates of the booking (one, or weekly until the end date, at most 52) and the ones that clash and will be skipped */
function bkDates(v,b){if(!b)return{ok:[],bad:[]};if(v.rep!=='week'){return bkIssues(b).hard.length?{ok:[],bad:[b.day]}:{ok:[b.day],bad:[]}}
 const until=pd(v.until),all=[];if(until)for(let x=b.day;x<=until&&all.length<52;x=add(x,7))all.push(x);const bad=all.filter(x=>bkIssues({...b,day:x}).hard.length);return{ok:all.filter(x=>!bad.includes(x)),bad}}
function bkWizard(){return MH.wizard({id:'facility.book',title:tt('book'),finishLabel:tt('bookBtn'),
 initial:{title:'',org:st.last.org||'',contact:'',ppl:'20',type:'internal',room:'',day:iso(dd(st.day)<0?TODAY:st.day),s:'18:00',e:'19:00',rep:'none',until:'',chairs:'',tables:'',av:false,partition:false,kitchen:false,setupMins:'0',tearMins:'0',notes:'',status:'ok'},
 steps:[
  {id:'ev',title:tt('wzBkEv'),sub:tt('wzBkEvS'),
   render:(v,e)=>F({id:'fc_w_title',label:tt('fEvent'),value:v.title,err:e.title,autofocus:true,help:tt('hEvent'),attrs:'maxlength="80"'})
    +r2(F({id:'fc_w_org',label:tt('fOrg'),value:v.org,err:e.org,attrs:'maxlength="60"'}),F({id:'fc_w_contact',label:tt('contact'),value:v.contact,optional:true,dir:'ltr',help:tt('hBkContact'),attrs:'maxlength="120"'}))
    +r2(F({id:'fc_w_ppl',kind:'number',label:tt('fPeople'),value:v.ppl,err:e.ppl,attrs:'min="1" inputmode="numeric"'}),F({id:'fc_w_type',kind:'select',label:tt('bkType'),value:v.type,options:[['internal',tt('internal')],['rental',tt('rental')]],help:tt('hRental')})),
   read:()=>({title:VL('fc_w_title'),org:VL('fc_w_org'),contact:VL('fc_w_contact'),ppl:VL('fc_w_ppl'),type:VL('fc_w_type')}),
   validate:v=>{const e={};if((v.title||'').length<3)e.title=tt('eTitle');if(!v.org)e.org=tt('eOrg');if(!(Number.isInteger(+v.ppl)&&+v.ppl>=1))e.ppl=tt('eNum1');return e},
   summary:v=>[[tt('fEvent'),esc(v.title)],[tt('fOrg'),esc(v.org)+(v.contact?` · <span dir="ltr">${esc(v.contact)}</span>`:'')],[tt('fPeople'),esc(v.ppl)],[tt('bkType'),esc(tt(v.type))]]},
  {id:'when',title:tt('wzBkWhen'),sub:tt('wzBkWhenS'),
   render:(v,e)=>{const ids=bkRooms(),rid=ids.includes(v.room)?v.room:ids.includes(st.last.bkRoom)?st.last.bkRoom:ids[0]||'';const nb=!bookable().length;
    return F({id:'fc_w_room',kind:'select',label:tt('fRoom'),value:rid,options:ids.map(id=>[id,`${roomN(id)}${room(id).cap?' ('+tt('cap',{n:room(id).cap})+')':''}`]),err:e.room,help:nb?tt('hMakeBookable'):''})
    +r2(F({id:'fc_w_day',kind:'date',label:tt('fDate'),value:v.day,err:e.day}),F({id:'fc_w_rep',kind:'select',label:tt('repeat'),value:v.rep,options:[['none',tt('rec_none')],['week',tt('rec_week')]]}))
    +r2(F({id:'fc_w_s',kind:'time',label:tt('fStart'),value:v.s,err:e.s,attrs:'step="900"'}),F({id:'fc_w_e',kind:'time',label:tt('fEnd'),value:v.e,err:e.e,attrs:'step="900"'}))
    +F({id:'fc_w_until',kind:'date',label:tt('until'),value:v.until,err:e.until,optional:true,help:tt('hUntil')})},
   read:()=>({room:VL('fc_w_room'),day:VL('fc_w_day'),rep:VL('fc_w_rep'),s:VL('fc_w_s'),e:VL('fc_w_e'),until:VL('fc_w_until')}),
   validate:v=>{const e={},r=room(v.room),day=pd(v.day),s=toM(v.s),en=toM(v.e),n=+v.ppl;if(!r)e.room=tt('eLoc');if(!day)e.day=tt('eDate');else if(dd(day)<0)e.day=tt('ePast');if(s==null)e.s=tt('eTimeR');if(en==null)e.e=tt('eTimeR');else if(s!=null&&en<=s)e.e=tt('eTime');
    if(r&&r.cap&&n>r.cap)e.room=tt('eCap',{r:r.n,n:r.cap});
    if(v.rep==='week'){const u=pd(v.until);if(!u)e.until=tt('eUntilReq');else if(day&&u<=day)e.until=tt('eUntil')}
    if(Object.keys(e).length)return e;
    const b=bkFrom(v),ds=bkDates(v,b);
    if(v.rep!=='week'&&ds.bad.length){const is=bkIssues(b),free=bkRooms().filter(id=>id!==v.room&&(!room(id).cap||room(id).cap>=n)&&!bkIssues({...b,room:id}).hard.length);e.room=is.hard.map(issueTxt).join(' ')+(free.length?' '+tt('freeRoomsT',{r:free.slice(0,3).map(roomN).join(MH.lang==='ar'?'، ':', ')}):'')}
    else if(v.rep==='week'&&!ds.ok.length)e.until=tt('seriesAll');return e},
   summary:v=>{const b=bkFrom(v),ds=bkDates(v,b);return[[tt('fRoom'),esc(roomN(v.room))],[tt('fDate'),b?esc(fFull(b.day)):''],[tt('time'),b?`<span class="num">${esc(fM(b.s))}–${esc(fM(b.e))}</span>`:''],[tt('repeat'),v.rep==='week'?esc(tt('nDates',{n:ds.ok.length,d:ds.ok.length?fDay(ds.ok[ds.ok.length-1]):''}))+(ds.bad.length?` <span class="muted">· ${esc(tt('wzSkipped',{n:ds.bad.length}))}</span>`:''):esc(tt('rec_none'))]]}},
  {id:'setup',title:tt('setupReq'),sub:tt('wzBkSetupS'),
   render:(v,e)=>{const b=bkFrom(v),is=b?bkIssues(b):{warn:[]},ds=bkDates(v,b);
    return(is.warn.length?`<div class="fc_warnbox">${ms('info')}<div>${is.warn.map(x=>`<div>${esc(issueTxt(x))}</div>`).join('')}</div></div>`:'')
    +(ds.bad.length&&v.rep==='week'?`<div class="fc_warnbox">${ms('event_busy')}<div>${esc(tt('seriesSkip',{n:ds.bad.length,d:ds.bad.slice(0,4).map(fMD).join(', ')}))}</div></div>`:'')
    +r2(F({id:'fc_w_chairs',kind:'number',label:tt('nChairsL'),value:v.chairs,err:e.chairs,optional:true,attrs:'min="0" inputmode="numeric"'}),F({id:'fc_w_tables',kind:'number',label:tt('nTablesL'),value:v.tables,err:e.tables,optional:true,attrs:'min="0" inputmode="numeric"'}))
    +wzSw('fc_w_av',v.av,tt('su_av'))+wzSw('fc_w_partition',v.partition,tt('su_partition'))+wzSw('fc_w_kitchen',v.kitchen,tt('su_kitchen'),v.type==='rental'?tt('kitchenFee',{k:money(KITCHEN_FEE)}):'')
    +r2(F({id:'fc_w_sum',kind:'select',label:tt('setupMins'),value:v.setupMins,err:e.setupMins,options:[0,30,45,60,90,120].map(n=>[String(n),tt('mins',{n})]),help:tt('hBuffer')}),F({id:'fc_w_tm',kind:'select',label:tt('tearMins'),value:v.tearMins,options:[0,30,45,60,90].map(n=>[String(n),tt('mins',{n})])}))
    +F({id:'fc_w_notes',kind:'textarea',label:tt('fSetup'),value:v.notes,attrs:`maxlength="500" placeholder="${et('phSetup')}"`})
    +F({id:'fc_w_status',kind:'select',label:tt('fStatus'),value:v.status,options:[['ok',tt('confirmed')],['pending',tt('pendingReq')]],help:tt('hBkStatus')})},
   read:()=>({chairs:VL('fc_w_chairs'),tables:VL('fc_w_tables'),av:VL('fc_w_av'),partition:VL('fc_w_partition'),kitchen:VL('fc_w_kitchen'),setupMins:VL('fc_w_sum'),tearMins:VL('fc_w_tm'),notes:VL('fc_w_notes'),status:VL('fc_w_status')}),
   validate:v=>{const e={};['chairs','tables'].forEach(k=>{if(!intOk(v[k]))e[k]=tt('eNum')});if(!Object.keys(e).length){const b=bkFrom(v);if(b&&v.rep!=='week'&&bkIssues(b).hard.length)e.setupMins=tt('eBufClash')}return e},
   summary:v=>{const b=bkFrom(v);return[[tt('setupReq'),b&&hasSetup(b)?esc(setupTxt(b)):''],[tt('setupBuf'),esc(tt('bufLine',{a:v.setupMins,b:v.tearMins}))],[tt('fSetup'),esc(v.notes)],[tt('fStatus'),esc(tt(v.status==='ok'?'confirmed':'pendingReq'))]]}}],
 review:{render:v=>{const b=bkFrom(v);if(!b||v.type!=='rental')return'';const f=fee(b);return`<div class="total-row fc_wfee"><span>${esc(tt('feeBreak',{r:money(f.rent),h:f.h,k:money(f.kitchen),d:money(f.dep)}))}</span><b class="num">${money(f.total)}</b></div>`}},
 onFinish:async v=>{const b=bkFrom(v),r=room(v.room);remember({org:v.org,bkRoom:v.room});
  if(r&&!r.bookable&&!v._rb){await dbm('FcUpdateRoom',{id:r.id,floor:r.fl,name:r.n,kind:r.type,capacity:r.cap||0,sqft:r.sqft||0,bookable:true,rentalRateCents:cents(r.rate)});v._rb=1}
  const days=bkDates(v,b).ok,sid=v.rep==='week'?(v._sid=v._sid||'s'+Date.now().toString(36)):null;v._done=v._done||[];
  const base={roomId:v.room,title:v.title,organizer:v.org,contact:v.contact||null,startMin:b.s,endMin:b.e,status:v.status,kind:v.type,people:+v.ppl,chairs:b.setup.chairs,tables:b.setup.tables,av:b.setup.av,partition:b.setup.partition,kitchen:b.setup.kitchen,setupMins:b.setupMins,teardownMins:b.tearMins,series:sid,notes:v.notes||null};
  for(const x of days){const k=iso(x);if(v._done.includes(k))continue;const res=await dbm('FcAddBooking',{...base,day:k});v._done.push(k);if(!v._first)v._first={id:res.fcBooking_insert.id,day:k}}
  let nWo=0;if(v.status==='ok'&&v._first&&!v._wo){nWo=await genSetupWOs({...b,id:v._first.id,title:v.title,day:pd(v._first.day),wos:[]});v._wo=1}
  st.day=b.day;st.bkTab='day';afterSave(v.rep==='week'?tt('seriesMade',{n:days.length}):v.status==='ok'?(nWo?tt('bkMadeWO',{n:nWo}):tt('bkMade')):tt('bkReq'),'event_available');goSec('book');return true}})}

/* ===== wizard actions ===== */
const WZA={
 fc_wzCampus:()=>campusWizard().open(),
 fc_wzSw:(d,el)=>{const on=!el.classList.contains('on');el.classList.toggle('on',on);el.setAttribute('aria-checked',String(on));if(d.show){const b=document.getElementById(d.show);if(b)b.hidden=!on}},
 fc_wzTog:(d,el)=>{const on=el.getAttribute('aria-checked')!=='true';el.setAttribute('aria-checked',String(on));const cb=el.querySelector('.cb');if(cb){cb.classList.toggle('on',on);cb.innerHTML=on?ms('check'):''}},
 fc_wzProc:d=>{const p=st.procs.list.find(x=>x.id===d.p),ta=$('#fc_w_steps');if(!p||!ta)return;const cur=stepsOf(ta.value),add2=p.steps.map(s=>L(s)).filter(s=>!cur.includes(s));ta.value=[...cur,...add2].join('\n');ta.focus();snack(tt('procAddedN',{n:add2.length}),'checklist')},
 fc_wzPick:()=>{const i=$('#fc_w_file');if(i)i.click()},
 fc_wzScan:()=>MH.files.scan({name:tt('wzScanName'),onPdf:(blob,name)=>wzAddFiles([new File([blob],(name||tt('wzScanName')).replace(/\.pdf$/i,'')+'.pdf',{type:'application/pdf'})],true)}),
 fc_wzPhDel:d=>{const w=st.wzWo;if(!w)return;w.read();delete PEND[d.k];w.v.ph=w.v.ph.filter(k=>k!==d.k);w.draw()},
 fc_rqEdit:d=>{const r=REQS.find(x=>x.id===d.id);if(!r)return;const a=asset(r.asset);
  openWoWizard({title:reqTitle(r),desc:[r.note,r.name&&(tt('reportedBy')+': '+r.name+(r.contact?' · '+r.contact:''))].filter(Boolean).join('\n'),pri:r.urgent||r.issue==='unsafe'?'high':'med',room:r.room,asset:r.asset,team:r.issue==='dirty'?'jan':a&&a.cat==='av'?'av':'maint',rq:r.id})}
};
