/* Facility module v2 (facility management system). Built from src/modules/facility-src by build-fc.py */
(function(){
'use strict';
/* ===== Facility v2: facility management system for the Masjid Al-Huda campus =====
   Patterns: FMX/Brightly (requests, event setup, facility scheduling), MaintainX/UpKeep/Limble/Fiix (work orders, PM, meters, parts),
   Snipe-IT (asset tags, keys checkout), Sortly (stock), Skedda/EMS (space booking + setup), Envoy (visitor log). */
const {register,t,L,P,esc,ms,openDlg:mhOpenDlg,closeDlg,head,snack,kv,fDay,fFull,fTime,fMon,money,NM,dataAttrs}=MH;const $=MH.$;
/* dialogs that set st.dlgRefresh are redrawn when fresh data arrives, but only while they are still the open dialog */
function openDlg(html){const fn=st.dlgRefresh;st.dlgRefresh=null;mhOpenDlg(html);st.dlgMark=$('#dlg').firstElementChild;st.dlgFn=fn||null}
const tt=(k,v)=>t('fc_'+k,v),et=(k,v)=>esc(tt(k,v));
const DAY=864e5;
const day0=d=>new Date(d.getFullYear(),d.getMonth(),d.getDate());
const TODAY=day0(new Date());
const D=(m,d,y=TODAY.getFullYear())=>new Date(y,m,d);
const add=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
const addM=(d,n)=>new Date(d.getFullYear(),d.getMonth()+n,d.getDate());
const dd=d=>Math.round((day0(d)-TODAY)/DAY);
const diffD=(a,b)=>Math.round((day0(b)-day0(a))/DAY);
const iso=d=>d?`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`:'';
const pd=s=>{if(!/^\d{4}-\d\d-\d\d$/.test(s||''))return null;const[y,m,d]=s.split('-').map(Number);const x=new Date(y,m-1,d);return isNaN(x)?null:x};
const tx=v=>v==null?'':typeof v==='string'?v:L(v);
const txAll=v=>v==null?'':typeof v==='string'?v:(v.en+' '+v.ar);
const now=()=>new Date();
const fM=m=>fTime(new Date(2000,0,1,Math.floor(m/60),m%60));
const toM=s=>{const x=/^(\d\d):(\d\d)$/.exec(s||'');return x?+x[1]*60+ +x[2]:null};
const hm=m=>`${String(Math.floor(m/60)).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`;
const lc=()=>MH.lang==='ar'?'ar-u-nu-latn':'en-US';
const fMY=d=>new Intl.DateTimeFormat(lc(),{month:'long',year:'numeric'}).format(d);
const fMs=d=>new Intl.DateTimeFormat(lc(),{month:'short'}).format(d);
const fMD=d=>new Intl.DateTimeFormat(lc(),{month:'short',day:'numeric'}).format(d);
const fDT=d=>fDay(d)+' '+fTime(d);
const nf=n=>Number(n).toLocaleString(lc());
const sum=a=>a.reduce((x,y)=>x+y,0),avg=a=>a.length?sum(a)/a.length:0,pct=(a,b)=>b?Math.round(a/b*100):0;
const m2=n=>money(Math.round(n*100)/100);
const match=(q,...v)=>!q||v.some(x=>txAll(x).toLowerCase().includes(q));
const code=w=>'WO-'+String(w.n).padStart(4,'0');
const sameDay=(a,b)=>iso(a)===iso(b);

/* ---------- data: loaded from Firebase SQL Connect (FcLoad) and shaped for the views ---------- */
let BLDG=[],FLOORS=[],ROOMS=[],VEND=[],ASSETS=[],PARTS=[],POS=[],WOS=[],PMS=[],METERLOG=[],REQS=[],BK=[],SERIES=[],COMP=[];
const TEAMS=['maint','jan','av','ops'];
const PRAY={dhuhr:13*60+30,asr:15*60+15,maghrib:17*60+6,isha:19*60+30};
const st=MH.state.facility={sec:'dash',woF:'active',woX:{},q:{},f:{},redraw:null,s:null,as:'',timers:{},floor:'',room:'',day:TODAY,bkTab:'day',pmView:'list',pmMonth:new Date(TODAY.getFullYear(),TODAY.getMonth(),1),astView:'tree',open:{},safeTab:'comp',invTab:'parts',reqTab:'new',vendF:'all',procs:{status:'idle',list:[]},cmErr:false,dlgRefresh:null,afterLoad:null,last:{},sel:new Set(),fileN:{},wzWo:null};
const canE=()=>MH.can('facility','edit'),canM=()=>MH.can('facility','manage');

const room=id=>ROOMS.find(r=>r.id===id);
const roomN=id=>room(id)?room(id).n:'\u2014';
const floorOf=r=>FLOORS.find(f=>f.id===r.f)||{id:r.f,b:r.b,n:r.fl};
const bldgOf=r=>BLDG.find(b=>b.id===r.b)||{id:r.b,n:'\u2014'};
const roomPath=id=>{const r=room(id);if(!r)return'\u2014';return`${bldgOf(r).n} \u203a ${r.fl} \u203a ${r.n}`};
const asset=id=>ASSETS.find(a=>a.id===id);
const vend=id=>VEND.find(v=>v.id===id);
const part=id=>PARTS.find(p=>p.id===id);
const whoN=x=>x||'\u2014';
const byN=b=>b==='me'?tt('you'):b==='pub'?tt('community'):b==='sys'?tt('system'):(b||tt('system'));
const people=()=>[...new Set([...WOS.map(w=>w.who),...PMS.map(p=>p.who),...WOS.flatMap(w=>w.labor.map(l=>l.u))].filter(Boolean))].sort();
const meName=()=>{const u=MH.user;return u?(u.displayName||u.email||''):''};
const wo=id=>WOS.find(w=>w.id===id);
const isOpen=w=>w.status!=='done';
const openWOs=()=>WOS.filter(isOpen);
const qtyOf=p=>p.qty;
const isLow=p=>qtyOf(p)<=p.min;
const laborMins=w=>sum(w.labor.map(l=>l.mins));
const woCost=w=>sum(w.labor.map(l=>l.mins/60*(l.rate||0)))+sum(w.parts.map(x=>x.q*(x.cost??(part(x.p)?part(x.p).cost:0))))+(w.vcost||0);
const nextWoNumber=()=>Math.max(0,st.lastN||0,...WOS.map(w=>w.n))+1;
const nextTag=()=>'MH-'+String(Math.max(0,...ASSETS.map(a=>+(String(a.tag).match(/\d+/)||[0])[0]))+1).padStart(4,'0');
const cents=n=>Math.round((+n||0)*100);

function hydrate(d){const DT=s=>s?pd(String(s).slice(0,10)):null,TS=s=>s?new Date(s):null,id=o=>o?o.id:'';
 BLDG=d.fcBuildings.map(b=>({id:b.id,n:b.name}));
 ROOMS=d.fcRooms.map(r=>({id:r.id,n:r.name,b:r.building.id,fl:r.floor,f:r.building.id+'|'+r.floor,type:r.kind,cap:r.capacity,sqft:r.sqft,rate:r.rentalRateCents/100,bookable:r.bookable}));
 const fm={};ROOMS.forEach(r=>{if(!fm[r.f])fm[r.f]={id:r.f,b:r.b,n:r.fl}});FLOORS=Object.values(fm).sort((a,b)=>(bldgOf({b:a.b}).n+a.n).localeCompare(bldgOf({b:b.b}).n+b.n));
 VEND=d.fcVendors.map(v=>({id:v.id,name:v.name,trade:v.trade||'',phone:v.phone||'',email:v.email||'',coi:DT(v.coiExpires),start:DT(v.contractStart),end:DT(v.contractEnd),val:v.contractCents/100,renew:v.renew,sla:v.slaHours,rating:0}));
 ASSETS=d.fcAssets.map(a=>({id:a.id,tag:a.tag,cat:a.category,name:a.name,room:id(a.room),cond:a.condition,ven:id(a.vendor),buy:DT(a.purchasedOn)||TODAY,cost:a.costCents/100,life:a.lifeYears,repl:a.replacementCents/100,warr:DT(a.warrantyEnds),docs:[],meter:a.meterUnit?{unit:a.meterUnit,val:a.meterValue||0}:null,hist:[]}));
 METERLOG=d.fcMeterReadings.map(m=>({id:m.id,a:id(m.asset),at:DT(m.readOn),v:m.value}));
 PMS=d.fcPmSchedules.map(p=>({id:p.id,title:p.title,trig:p.trigger,freq:p.frequency||'month',next:DT(p.nextDue)||TODAY,lead:p.leadDays,meterAsset:id(p.meterAsset),every:p.everyUnits||0,lastAt:p.lastAt||0,room:id(p.room),asset:id(p.asset),who:p.assignee||'',ven:id(p.vendor),pri:p.priority,on:p.active,steps:String(p.steps||'').split('\n').map(x=>x.trim()).filter(Boolean),team:'maint'}));
 const by=(list,f)=>{const m={};list.forEach(x=>{const k=id(x.wo);(m[k]=m[k]||[]).push(f(x))});return m};
 const S2=by(d.fcWoSteps,s=>({id:s.id,t:s.text,d:s.done,pos:s.position})),LB=by(d.fcWoLabors,l=>({id:l.id,u:l.person,mins:l.minutes,rate:l.rateCents/100,at:TS(l.createdAt)})),PT=by(d.fcWoParts,x=>({id:x.id,p:id(x.part),q:x.qty,cost:x.unitCostCents/100,at:TS(x.createdAt)})),CM=by(d.fcWoComments,c=>({at:TS(c.createdAt),by:c.authorEmail||'',k:c.kind==='status'?'status':c.kind==='merge'?'merge':'comment',s:c.text,c:c.text,txt:c.text}));
 WOS=d.fcWorkOrders.map(w=>{const created=TS(w.createdAt)||new Date(),src=w.source;return{id:w.id,n:w.number,title:w.title,desc:w.description||'',pri:w.priority,status:w.status,type:w.kind,room:id(w.room),asset:id(w.asset),who:w.assignee||'',team:w.team,ven:id(w.vendor),due:DT(w.dueOn)||TODAY,created:day0(created),done:DT(w.doneOn),src,steps:(S2[w.id]||[]).sort((a,b)=>a.pos-b.pos),labor:LB[w.id]||[],parts:PT[w.id]||[],vcost:w.vendorCostCents/100,photos:{before:w.photoBefore,after:w.photoAfter},sign:w.status==='done'&&w.signedBy?{by:w.signedBy,at:DT(w.doneOn)||created,note:w.signNote||''}:null,recur:w.recur,pm:id(w.pm),bk:id(w.booking),log:[{at:created,by:src==='request'?'pub':src==='staff'?'':'sys',k:'create',src},...(CM[w.id]||[])]}});
 PARTS=d.fcParts.map(p=>({id:p.id,cat:p.category,name:p.name,u:p.unit,cost:p.unitCostCents/100,min:p.minQty,max:p.maxQty,qty:p.qty,loc:p.location||'',ven:id(p.vendor)}));
 const PL={};d.fcPoLines.forEach(l=>{const k=id(l.po);(PL[k]=PL[k]||[]).push({id:l.id,p:id(l.part),q:l.qty,cost:l.unitCostCents/100})});
 POS=d.fcPurchaseOrders.map(p=>({id:p.id,n:p.number,ven:id(p.vendor),status:p.status,at:day0(TS(p.createdAt)||new Date()),eta:DT(p.eta),lines:PL[p.id]||[]}));
 REQS=d.fcRequests.map(r=>{const a=ASSETS.find(x=>r.assetTag&&x.tag.toLowerCase()===String(r.assetTag).toLowerCase());const rm=a?a.room:(ROOMS.find(x=>x.n.toLowerCase()===String(r.location).toLowerCase())||{}).id||'';
  return{id:r.id,status:r.status,issue:r.issue,loc:r.location,room:rm,assetTag:r.assetTag||'',asset:a?a.id:'',urgent:r.urgent,note:r.note||'',name:r.reporterName||'',contact:r.contact||'',src:r.source,wo:id(r.wo),reason:r.reason||'',reasonNote:r.reasonNote||'',at:TS(r.createdAt)||new Date()}});
 BK=d.fcBookings.map(b=>({id:b.id,room:id(b.room),day:DT(b.day),s:b.startMin,e:b.endMin,title:b.title,org:b.organizer,contact:b.contact||'',status:b.status,ppl:b.people,type:b.kind,setup:{chairs:b.chairs,tables:b.tables,av:b.av,partition:b.partition,kitchen:b.kitchen},setupMins:b.setupMins,tearMins:b.teardownMins,deposit:b.deposit,series:b.series||'',notes:b.notes||'',wos:WOS.filter(w=>w.bk===b.id).map(w=>w.id)})).filter(b=>b.status!=='cancelled');
 const sm={};BK.filter(b=>b.series).forEach(b=>{if(!sm[b.series])sm[b.series]={id:b.series,freq:'week',title:b.title}});SERIES=Object.values(sm);
 COMP=d.fcComplianceItems.map(c=>({id:c.id,code:c.code||'',cat:c.category,title:c.title,months:c.months,last:DT(c.lastDone),src:c.source||'',url:c.url||'',verified:c.verified,ven:id(c.vendor),asset:id(c.asset),note:c.note||''}));
 WOS.filter(w=>w.status==='done'&&w.asset).forEach(w=>{const a=asset(w.asset);if(a)a.hist.push({d:w.done||w.due,k:w.type==='pm'?'pm':w.type==='safety'?'insp':'repair',t:w.title,cost:woCost(w)})});ASSETS.forEach(a=>a.hist.sort((x,y)=>y.d-x.d));
 if(!st.floor||!FLOORS.some(f=>f.id===st.floor))st.floor=FLOORS[0]?FLOORS[0].id:'';
 if(!st.as){const ps=people(),m=meName();st.as=ps.find(p=>p===m)||ps[0]||m}}
/* ---------- UI builders ---------- */
const btn=(cls,act,lbl,ic,data={},x='')=>(typeof WRITE!=='undefined'&&(WRITE.has(act)&&!canE()||MANAGE.has(act)&&!canM()))?'':`<button class="btn ${cls}${ic?' has-icon':''} st" data-act="${act}" ${dataAttrs(data)} ${x}>${ic?ms(ic,ic==='send'||ic==='arrow_forward'?'flip':''):''}${esc(lbl)}</button>`;
const ibtn=(act,ic,lbl,data={},cls='')=>`<button class="icon-btn st ${cls}" data-act="${act}" ${dataAttrs(data)} aria-label="${esc(lbl)}" title="${esc(lbl)}">${ms(ic,['chevron_left','chevron_right','arrow_forward','arrow_back'].includes(ic)?'flip':'')}</button>`;
const chip=(act,v,on,lbl,ic,data={})=>`<button class="chip st ${on?'on':''}" data-act="${act}" data-v="${esc(v)}" ${dataAttrs(data)} aria-pressed="${!!on}">${on?ms('check'):ic?ms(ic):''}${esc(lbl)}</button>`;
const tag=(tone,lbl,ic)=>`<span class="tag ${tone}">${ic?ms(ic):''}${esc(lbl)}</span>`;
const empty=s=>`<div class="empty">${ms('inbox','muted')}<div>${esc(s)}</div></div>`;
const sh=(title,extra='',sub='')=>`<div class="section-h fc_sh"><div><h3 class="t-title-m">${esc(title)}</h3>${sub?`<div class="t-body-m muted">${esc(sub)}</div>`:''}</div>${extra}</div>`;
const searchBox=ph=>`<label class="search fc_search">${ms('search')}<input id="fc_q" type="search" placeholder="${esc(ph)}" aria-label="${esc(ph)}" value="${esc(st.q[st.sec]||'')}"></label>`;
const kpi=(ic,val,lbl,sub,tone='',act,data={})=>`<${act?`button data-act="${act}" ${dataAttrs(data)}`:'div'} class="stat fc_kpi ${tone} ${act?'st':''}">${ms(ic)}<span class="v num">${esc(val)}</span><span class="t-label-l">${esc(lbl)}</span>${sub?`<span class="t-body-s muted">${esc(sub)}</span>`:''}</${act?'button':'div'}>`;
const hbar=(label,val,max,right,tone='')=>`<div class="fc_hb"><div class="fc_hbl"><span>${esc(label)}</span><span class="num muted">${esc(right)}</span></div><div class="bar thick ${tone}"><i style="width:${Math.max(0,Math.min(100,max?val/max*100:0))}%"></i></div></div>`;
const subtabs=(act,cur,list)=>`<div class="tabs fc_sub" role="tablist">${list.map(([k,l,n])=>`<button class="tab st ${cur===k?'on':''}" role="tab" aria-selected="${cur===k}" data-act="${act}" data-v="${k}">${esc(l)}${n?`<span class="count num">${n}</span>`:''}</button>`).join('')}</div>`;
const row=(o)=>{const lead=o.date?`<span class="datebox"><b class="num">${o.date.getDate()}</b><small>${esc(fMs(o.date))}</small></span>`:o.avatar?`<span class="avatar">${esc(MH.initials(o.avatar))}</span>`:`<span class="lead ${o.tone||'lo'} ${o.sq?'sq':''}">${ms(o.icon||'chevron_right')}</span>`;
 const inner=`${lead}<span class="grow"><div class="t-body-l">${o.titleHtml||esc(o.title)}</div>${o.sub?`<div class="t-body-m muted">${o.subHtml?o.sub:esc(o.sub)}</div>`:''}${o.extra||''}</span>${o.trail||''}`;
 return o.act?`<button class="li st" data-act="${o.act}" ${dataAttrs(o.data)}>${inner}</button>`:`<div class="li">${inner}</div>`};
const disclaimer=()=>`<div class="fc_note">${ms('gavel')}<span class="t-body-m">${et('legal')}</span></div>`;

/* ---------- forms ---------- */
const fld=(label,ctrl,err,help)=>`<label class="tf${err?' err':''}">${ctrl}<span class="lbl">${esc(label)}</span>${err||help?`<span class="help">${esc(err||help)}</span>`:''}</label>`;
const inp=(k,type='text',x='')=>`<input id="fc_f_${k}" data-f="${k}" type="${type}" value="${esc(st.f[k]??'')}" ${x}>`;
const sel=(k,opts,x='')=>`<select id="fc_f_${k}" data-f="${k}" ${x}>${opts.map(([v,l])=>`<option value="${esc(v)}"${String(st.f[k]??'')===String(v)?' selected':''}>${esc(l)}</option>`).join('')}</select><span class="trail">${ms('arrow_drop_down')}</span>`;
const ta=(k,ph='')=>`<textarea id="fc_f_${k}" data-f="${k}" placeholder="${esc(ph)}">${esc(st.f[k]??'')}</textarea>`;
const segF=(k,label,opts,err)=>`<div><div class="t-label-m muted fc_lbl">${esc(label)}</div><div class="seg full fc_seg" role="group" aria-label="${esc(label)}">${opts.map(([v,l])=>`<button type="button" class="st ${String(st.f[k])===String(v)?'on':''}" data-act="fc_fset" data-k="${k}" data-v="${esc(v)}" aria-pressed="${String(st.f[k])===String(v)}">${String(st.f[k])===String(v)?ms('check'):''}<span>${esc(l)}</span></button>`).join('')}</div>${err?`<div class="fc_ferr" role="alert">${esc(err)}</div>`:''}</div>`;
const ckF=(k,label,err)=>`<button type="button" class="check-row st fc_ck ${st.f[k]?'':''}" data-act="fc_fset" data-k="${k}" data-v="${st.f[k]?'':'1'}" role="checkbox" aria-checked="${!!st.f[k]}"><span class="cb ${st.f[k]?'on':''}">${st.f[k]?ms('check'):''}</span><span class="lbl">${esc(label)}</span></button>${err?`<div class="fc_ferr" role="alert">${esc(err)}</div>`:''}`;
const r2=(a,b)=>`<div class="row2 fc_r2">${a}${b}</div>`;
const grab=()=>document.querySelectorAll('#dlg [data-f]').forEach(el=>st.f[el.dataset.f]=el.value);
const hasErr=e=>Object.keys(e).some(k=>e[k]&&k!=='warn');
function dlgForm(title,body,act,lbl,e={},extraFoot=''){openDlg(head(esc(title))+`<div class="dlg-body fc_dlgb">${hasErr(e)?`<div class="fc_errbox" role="alert">${ms('error')}<span>${et('fix')}</span></div>`:''}<form class="form fc_f" novalidate>${body}</form></div><div class="dlg-foot">${extraFoot}<button class="btn text st" data-act="closeDlg">${et('cancel')}</button><button class="btn filled st" data-act="${act}">${esc(lbl)}</button></div>`)}
const roomOpts=(blank=true,filter)=>[...(blank?[['',tt('choose')]]:[]),...ROOMS.filter(filter||(()=>true)).map(r=>[r.id,L(r.n)])];
const assetOpts=()=>[['',tt('none')],...ASSETS.map(a=>[a.id,`${tx(a.name)} \u00b7 ${a.tag}`])];
const whoOpts=(blank=true)=>[...(blank?[['',tt('unassigned')]]:[]),...people().map(p=>[p,p])];
const peopleDL=()=>`<datalist id="fc_people">${people().map(p=>`<option value="${esc(p)}">`).join('')}</datalist>`;
const whoInp=k=>inp(k,'text','list="fc_people" maxlength="80" autocomplete="off"')+peopleDL();
const venOpts=()=>[['',tt('none')],...VEND.map(v=>[v.id,v.name])];
const teamOpts=()=>TEAMS.map(k=>[k,tt('team_'+k)]);
const priSeg=()=>segF('pri',tt('fPri'),[['low',tt('p_low')],['med',tt('p_med')],['high',tt('p_high')]]);
const stepsOf=s=>String(s||'').split('\n').map(x=>x.trim()).filter(Boolean);
const okEmail=s=>/^\S+@\S+\.\S+$/.test(s),okPhone=s=>String(s).replace(/\D/g,'').length>=7;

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
function woRow(w,mini){return`<button class="li st" data-act="fc_wo" data-id="${w.id}"><span class="lead ${isOpen(w)?PRI_L[w.pri]:'pri'}">${ms(TYPE_IC[w.type]||'build')}</span><span class="grow"><div class="t-body-l">${esc(tx(w.title))}</div><div class="t-body-m muted"><span class="num">${code(w)}</span> \u00b7 ${esc(roomN(w.room))}${w.who?' \u00b7 '+esc(whoN(w.who)):w.ven?' \u00b7 '+esc(vend(w.ven).name):''}</div>${isOpen(w)?dueLine(w):`<div class="t-body-s muted">${esc(tt('doneOn',{d:fDay(w.done||w.due)}))}${woCost(w)?' \u00b7 '+m2(woCost(w)):''}</div>`}</span>${mini?'':stTag(w.status)}</button>`}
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
 const lab=w.labor.map((l,i)=>`<div class="fc_line"><span class="grow">${esc(whoN(l.u))} \u00b7 <span class="muted">${esc(fDay(l.at))}</span></span><span class="num">${esc(tt('mins',{n:l.mins}))}</span>${l.rate?`<span class="num muted">${m2(l.mins/60*l.rate)}</span>`:`<span class="muted t-body-s">${et('volunteer')}</span>`}</div>`).join('');
 const prt=w.parts.map(x=>{const p=part(x.p);return`<div class="fc_line"><span class="grow">${esc(p?tx(p.name):'\u2014')}</span><span class="num">\u00d7 ${x.q}</span><span class="num muted">${m2(x.q*(x.cost??(p?p.cost:0)))}</span></div>`}).join('');
 st.dlgRefresh=()=>woDlg(id);openDlg(head(code(w))+`<div class="dlg-body fc_dlgb">
  <div class="seg full fc_seg ${canE()?'':'fc_ro'}" role="group" aria-label="${et('fStatus')}">${['open','hold','prog','done'].map(s=>`<button class="st ${w.status===s?'on':''}" data-act="fc_woSt" data-id="${w.id}" data-s="${s}" aria-pressed="${w.status===s}">${w.status===s?ms('check'):''}<span>${et('s_'+s)}</span></button>`).join('')}</div>
  <div class="t-title-l fc_wot">${esc(tx(w.title))}</div>
  <div class="btn-row">${priTag(w.pri)}${tag('neutral',tt('type_'+w.type),TYPE_IC[w.type])}${tag('neutral',tt('src_'+w.src))}${late(w)?tag('bad',tt('f_late')):''}${w.recur!=='none'?tag('info',tt('rec_'+w.recur),'repeat'):''}</div>
  ${tx(w.desc)?`<p class="t-body-m">${esc(tx(w.desc))}</p>`:''}
  ${kv('location_on',et('where'),`<button class="fc_link st" data-act="fc_room" data-id="${w.room}">${esc(roomN(w.room))}</button>`)}
  ${a?kv('inventory',et('asset'),`<button class="fc_link st" data-act="fc_asset" data-id="${a.id}">${esc(tx(a.name))} \u00b7 <span class="num">${a.tag}</span></button>`):''}
  ${kv('event',et('due'),esc(fFull(w.due))+(isOpen(w)?` <span class="muted">(${esc(rel(w.due))})</span>`:''))}
  ${w.bk?kv('meeting_room',et('forBooking'),`<button class="fc_link st" data-act="fc_bkO" data-id="${w.bk}">${esc(tx((BK.find(b=>b.id===w.bk)||{}).title))}</button>`):''}
  ${canE()?`<div class="fc_assign"><label class="tf"><input id="fc_wo_who" data-id="${w.id}" value="${esc(w.who)}" list="fc_people" maxlength="80" autocomplete="off">${peopleDL()}<span class="lbl">${et('who')}</span></label>${['team','ven'].map(k=>`<label class="tf"><select id="fc_wo_${k}" data-id="${w.id}">${(k==='team'?teamOpts():venOpts()).map(([v,l])=>`<option value="${esc(v)}"${String(w[k])===String(v)?' selected':''}>${esc(l)}</option>`).join('')}</select><span class="lbl">${et(k==='team'?'team':'vendor')}</span><span class="trail">${ms('arrow_drop_down')}</span></label>`).join('')}</div>`:kv('person',et('who'),esc(whoN(w.who))+' \u00b7 '+et('team_'+w.team)+(w.ven&&vend(w.ven)?' \u00b7 '+esc(vend(w.ven).name):''))}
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
  ${wfBox({module:'facility',entity:'workorder',entityId:w.id,entityLabel:code(w)+' '+tx(w.title)})}
  <div class="divider"></div><div class="t-title-m">${et('activity')}</div>
  <div class="fc_log">${w.log.slice().reverse().map(g=>`<div class="fc_lg"><span class="lead ${g.k==='comment'?'pri':'lo'} fc_smic">${ms({create:'add_circle',status:'sync_alt',assign:'person',comment:'chat',merge:'merge',time:'timer',part:'build'}[g.k]||'info')}</span><div><div class="t-body-m"><b>${esc(byN(g.by))}</b> \u00b7 <span class="muted">${esc(fDT(g.at))}</span></div><div class="t-body-m${g.k==='comment'?'':' muted'}">${esc(logTxt(g))}</div></div></div>`).join('')}</div>
  ${canE()?`<div class="fc_cmt"><label class="tf ${st.cmErr?'err':''}"><textarea id="fc_cm" data-keep rows="2" placeholder=" "></textarea><span class="lbl">${et('comment')}</span>${st.cmErr?`<span class="help">${et('eComment')}</span>`:''}</label>${btn('tonal','fc_cmt',tt('post'),'send',{id:w.id})}</div>`:''}
 </div><div class="dlg-foot">${btn('text','fc_woEdit',tt('edit'),'edit',{id:w.id})}${btn('filled','fc_woSt',tt(nxt[2]),nxt[1],{id:w.id,s:nxt[0]})}</div>`);st.cmErr=false;st.labErr=false;st.ptErr=''}
function logTxt(g){if(g.k==='create')return tt('log_'+(g.src||'staff'));if(g.k==='status')return tt('log_status',{s:tt('s_'+g.s)});if(g.k==='assign')return g.u?tt('log_assign',{n:whoN(g.u)}):tt('log_unassign');
 if(g.k==='time')return tt('log_time',{n:g.mins});if(g.k==='part')return tt('log_part',{q:g.q,p:tx(part(g.p).name)});if(g.k==='merge')return tt('log_merge',{c:g.c});return tx(g.txt)}
async function setStatus(w,s,el){if(w.status===s)return;if(s==='done'){signDlg(w.id);return}
 await seq(el,()=>dbm('FcSetWoStatus',{id:w.id,status:s,note:s}),tt('statusTo',{s:tt('s_'+s)}))}
/* completion sign-off (MaintainX "signature" / FMX "complete" step) */
function signDlg(id,e={}){const w=wo(id),left=w.steps.filter(x=>!x.d).length;st.dlgRefresh=null;st.redraw=x=>signDlg(id,x);if(!st.f||st.f.wo!==id)st.f={wo:id,by:w.who||st.as||meName(),note:'',ok:''};
 dlgForm(tt('signOff')+' \u00b7 '+code(w),`${left?`<div class="fc_errbox" role="alert">${ms('checklist')}<span>${et('finishFirst',{n:left})}</span></div>`:''}${st.fileN[w.id]===0?`<div class="fc_warnbox">${ms('add_a_photo')}<span>${et('noAfter')}</span></div>`:''}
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
 return`<p class="t-body-m muted">${et('procIntro')}</p>${procState()}${ok?`<div class="fc_cgrid">${st.procs.list.map(p=>`<div class="card outlined"><div class="t-title-m">${esc(L(p.title))}</div><div class="t-body-s muted">${esc(tt('procMeta',{n:p.steps.length,m:p.mins}))} \u00b7 ${esc(tt('pcat_'+p.cat))}</div><ol class="fc_ol">${p.steps.map(s=>`<li>${esc(L(s))}</li>`).join('')}</ol></div>`).join('')}</div>`:''}`}

/* ---------- requests portal and triage (UpKeep requests, FMX request forms) ---------- */
const reqTitle=r=>{const a=asset(r.asset);return(a?tx(a.name):r.loc)+': '+tt('i_'+r.issue)};
const reqCode=r=>'R-'+String(r.id).replace(/-/g,'').slice(0,5).toUpperCase();
function vReq(){const n=REQS.filter(r=>r.status==='new'),done=REQS.filter(r=>r.status==='approved'),cl=REQS.filter(r=>['declined','merged'].includes(r.status));
 const list={new:n,approved:done,closed:cl}[st.reqTab];
 return`<div class="fc_portal card"><div class="grow"><div class="t-title-m">${et('portalT')}</div><div class="t-body-m muted">${et('portalS2')}</div><div class="btn-row fc_mt8">${btn('filled','fc_scan',tt('openForm'),'edit_note',{id:''})}${ASSETS.length?btn('outlined','fc_scanPick',tt('forAsset'),'qr_code_scanner'):''}</div></div></div>
 ${subtabs('fc_reqTab',st.reqTab,[['new',tt('rq_new'),n.length],['approved',tt('rq_approved')],['closed',tt('rq_closed')]])}
 ${!list.length?MH.emptyView('inbox',tt('emReqT'),tt(st.reqTab==='new'?'emReqS':'emReqS2')):''}<div class="list">${list.map(r=>{const a=asset(r.asset),dup=r.status==='new'&&WOS.find(w=>isOpen(w)&&((r.asset&&w.asset===r.asset)||(!r.asset&&r.room&&w.room===r.room)));
  return`<div class="li fc_req"><span class="lead ${r.urgent?'hi':'ter'}">${ms((ISSUES.find(i=>i[0]===r.issue)||[0,'help'])[1])}</span><div class="grow"><div class="t-body-l">${esc(reqTitle(r))} ${r.urgent?tag('bad',tt('urgent')):''}</div>
  <div class="t-body-m muted">${reqCode(r)} \u00b7 ${esc(fDT(r.at))} \u00b7 ${et(r.src==='qr'?'viaQR':'viaForm')}${r.name?' \u00b7 '+esc(r.name):''}${r.photo?' \u00b7 '+et('photoOk'):''}</div>
  ${tx(r.note)?`<div class="t-body-m">\u201c${esc(tx(r.note))}\u201d</div>`:''}
  ${dup?`<div class="t-body-s fc_dupl">${ms('call_merge','sm')}<span>${esc(tt('maybeDup',{c:code(dup),t:tx(dup.title)}))}</span></div>`:''}
  ${r.status==='approved'&&r.wo&&wo(r.wo)?`<button class="fc_link st" data-act="fc_wo" data-id="${r.wo}">${code(wo(r.wo))} \u00b7 ${esc(tt('s_'+wo(r.wo).status))}</button>`:''}
  ${r.status==='declined'?`<div class="t-body-s muted">${esc(tt('declinedWhy',{r:tt('dr_'+r.reason)}))}${r.reasonNote?': '+esc(r.reasonNote):''}</div>`:''}${r.status==='merged'&&wo(r.wo)?`<div class="t-body-s muted">${esc(tt('mergedInto',{c:code(wo(r.wo))}))}</div>`:''}</div>
  ${r.status==='new'?`<div class="btn-row fc_reqbtn">${btn('text','fc_rqNo',tt('decline'),'',{id:r.id})}${btn('text','fc_rqMerge',tt('merge'),'call_merge',{id:r.id})}${btn('text','fc_rqEdit',tt('approveEdit'),'edit_note',{id:r.id})}${btn('tonal','fc_rqOk',tt('approve'),'',{id:r.id})}</div>`:''}</div>`}).join('')||empty(tt('noReq'))}</div>`}
function mergeDlg(id,err){const r=REQS.find(x=>x.id===id);const cands=openWOs().sort((a,b)=>((b.asset&&b.asset===r.asset)*2+(b.room===r.room))-((a.asset&&a.asset===r.asset)*2+(a.room===r.room)));
 st.mergeFor=id;openDlg(head(et('mergeT'))+`<div class="dlg-body fc_dlgb"><p class="t-body-m muted">${esc(tt('mergeS',{t:reqTitle(r)}))}</p>${err?`<div class="fc_errbox" role="alert">${ms('error')}<span>${et('ePickWO')}</span></div>`:''}
  <div class="list">${cands.slice(0,8).map((w,i)=>`<label class="li st fc_radio"><input type="radio" name="fc_mg" value="${w.id}" ${i===0&&(w.room===r.room)?'checked':''}><span class="grow"><div class="t-body-l">${esc(tx(w.title))}</div><div class="t-body-m muted">${code(w)} \u00b7 ${esc(roomN(w.room))}${(w.asset&&w.asset===r.asset)||w.room===r.room?' \u00b7 '+et('sameLoc'):''}</div></span></label>`).join('')}</div></div>
  <div class="dlg-foot">${btn('text','closeDlg',tt('cancel'))}${btn('filled','fc_rqMergeGo',tt('merge'),'call_merge',{id})}</div>`)}
function declineDlg(id,e={}){st.redraw=x=>declineDlg(id,x);if(st.f.rq!==id)st.f={rq:id,reason:'dup',note:''};
 dlgForm(tt('declineT'),`<p class="t-body-m muted">${esc(reqTitle(REQS.find(x=>x.id===id)))}</p>${segF('reason',tt('reason'),['dup','resolved','notfac','other'].map(k=>[k,tt('dr_'+k)]))}${fld(tt('noteToReq')+(st.f.reason==='other'?' *':''),ta('note'),e.note,tt('hDecline'))}`,'fc_rqNoGo',tt('decline'),e)}
async function approveReq(r){const a=asset(r.asset);const team=r.issue==='dirty'?'jan':a&&a.cat==='av'?'av':'maint';
 const id=await createWO({title:reqTitle(r),desc:[r.note,r.name&&(tt('reportedBy')+': '+r.name+(r.contact?' \u00b7 '+r.contact:''))].filter(Boolean).join('\n'),pri:r.urgent||r.issue==='unsafe'?'high':'med',room:r.room,asset:r.asset,team,due:r.urgent?TODAY:add(TODAY,2),src:'request',photoBefore:false});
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
  ${a?`<div class="scanned"><span class="lead sq">${ms('qr_code_2')}</span><div><div class="t-label-m">${et('youScanned')}</div><div class="t-title-m">${esc(tx(a.name))}</div><div class="t-body-m">${esc(roomN(a.room))} \u00b7 <span class="num">${a.tag}</span></div></div></div>`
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
 const grp=(title,a)=>a.length?`<section class="section">${sh(title+' \u00b7 '+a.length)}<div class="fc_jobs">${a.map(card).join('')}</div></section>`:'';
 return`<div class="fc_bar"><label class="tf fc_as"><select id="fc_as">${[...new Set([meName(),...people()].filter(Boolean))].map(x=>[x,x]).map(([v,l])=>`<option value="${v}"${v===me?' selected':''}>${esc(l)}</option>`).join('')}</select><span class="lbl">${et('viewAs')}</span><span class="trail">${ms('arrow_drop_down')}</span></label></div>
 <div class="grid g2 fc_kpis3">${kpi('assignment_ind',mine.length,tt('myOpen'))}${kpi('task_alt',doneToday,tt('doneToday'))}${kpi('timer',tt('mins',{n:mins}),tt('loggedToday'))}</div>
 ${grp(tt('running'),running)}${grp(tt('dueToday'),today)}${grp(tt('thisWeek'),week)}${grp(tt('later'),later)}${mine.length?'':`<div class="fc_mt">${empty(tt('myEmpty'))}</div>`}`}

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
 return`${due.length&&canE()?`<div class="fc_alert">${ms('event_repeat')}<div class="grow"><div class="t-title-m">${et('pmDueN',{n:due.length})}</div><div class="t-body-m">${esc(due.map(p=>tx(p.title)).join(' \u00b7 '))}</div></div>${btn('filled','fc_pmGenAll',tt('genDue'),'add_task')}</div>`:''}<div class="grid g2 g4">${kpi('verified',c.pct+'%',tt('pmComp'),tt('pmCompS',{a:c.ok,b:c.total}),c.pct<90?'alert':'')}${kpi('event_repeat',PMS.filter(p=>p.on).length,tt('pmActive'))}${kpi('speed',PMS.filter(p=>p.trig==='meter').length,tt('pmMeter'))}${kpi('pending_actions',WOS.filter(w=>w.type==='pm'&&isOpen(w)).length,tt('pmOpenWO'))}</div>
 ${subtabs('fc_pmView',st.pmView,[['list',tt('pmList')],['cal',tt('pmCal')],['meters',tt('meters')],['procs',tt('procLib')]])}
 ${st.pmView==='cal'?vPMCal():st.pmView==='meters'?vMeters():st.pmView==='procs'?vProcs():vPMList()}`}
function vPMList(){const list=PMS.slice().sort((a,b)=>(b.on-a.on)||pmDue(a)-pmDue(b));
 return`<div class="list">${list.map(p=>{const o=pmOpen(p),d=pmDue(p),n=dd(d),m=meterOf(p);
  const tg=!p.on?tag('neutral',tt('paused')):o&&late(o)?tag('bad',tt('f_late')):o?tag('info',code(o)):tag(n<=14?'warn':'neutral',rel(d));
  const sub=p.trig==='meter'?tt('meterTrig',{n:nf(p.every),u:tt('u_'+m.unit)}):tt('fr_'+p.freq);
  return`<button class="li st" data-act="fc_pm" data-id="${p.id}"><span class="lead sq ${p.on?'pri':'lo'}">${ms(p.trig==='meter'?'speed':p.freq==='ramadan'?'nightlight':'event_repeat')}</span><span class="grow"><div class="t-body-l">${esc(tx(p.title))}</div><div class="t-body-m muted">${esc(sub)} \u00b7 ${esc(roomN(p.room))}</div>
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
  const lbl=fFull(dt)+(E.length?' \u00b7 '+tt('nItemsDue',{n:E.length}):'');
  return E.length?`<div class="fc_md st has ${sameDay(dt,TODAY)?'today':''}" role="button" tabindex="0" data-act="fc_pmDay" data-d="${iso(dt)}" aria-label="${esc(lbl)}"><b class="num">${d}</b>${E.slice(0,3).map(e=>`<span class="fc_ev ${evCls(e)}">${esc(tx(e.p.title))}</span>`).join('')}${E.length>3?`<span class="t-body-s muted">+${E.length-3}</span>`:''}</div>`:`<div class="fc_md ${sameDay(dt,TODAY)?'today':''}"><b class="num">${d}</b></div>`}).join('')}</div></div>
 <div class="fc_legend"><span><i class="open"></i>${et('lgOpen')}</span><span><i class="done"></i>${et('s_done')}</span><span><i class="late"></i>${et('f_late')}</span><span><i class="proj"></i>${et('lgProj')}</span><span><i></i>${et('lgSched')}</span></div>`}
function pmDayDlg(s){const dt=pd(s),E=pmEvents(dt)[dt.getDate()]||[];
 openDlg(head(esc(fFull(dt)))+`<div class="dlg-body fc_dlgb"><div class="list">${E.map(e=>row({icon:e.w?TYPE_IC.pm:'event_repeat',tone:{done:'pri',late:'hi',open:'lo',proj:'ter','':'ter'}[evCls(e)],title:tx(e.p.title),sub:e.w?`${code(e.w)} \u00b7 ${tt('s_'+e.w.status)}`:e.proj?tt('lgProj'):tt('lgSched'),act:e.w?'fc_wo':'fc_pm',data:{id:e.w?e.w.id:e.p.id}})).join('')}</div></div>`)}
function vMeters(){const ms2=ASSETS.filter(a=>a.meter);if(!ms2.length)return MH.emptyView('speed',tt('emMeterT'),tt('emMeterS'));
 return`<p class="t-body-m muted">${et('metersIntro')}</p><div class="list">${ms2.map(a=>{const L2=METERLOG.filter(x=>x.a===a.id).sort((x,y)=>y.at-x.at),r=meterRate(a.id),pms=PMS.filter(p=>p.meterAsset===a.id);
  return`<div class="li"><span class="lead sq ter">${ms('speed')}</span><span class="grow"><div class="t-body-l">${esc(tx(a.name))}</div><div class="t-body-m muted num">${esc(tt('meterRead',{v:nf(a.meter.val),u:tt('u_'+a.meter.unit),d:L2[0]?fDay(L2[0].at):'\u2014'}))}${r?' \u00b7 '+esc(tt('perDay',{n:r.toFixed(1),u:tt('u_'+a.meter.unit)})):''}</div>${pms.map(p=>`<div class="t-body-s muted">${ms('event_repeat','sm')} ${esc(tx(p.title))}: ${esc(tt('atReading',{n:nf(meterNext(p)),u:tt('u_'+a.meter.unit)}))}</div>`).join('')}</span>${btn('tonal','fc_mRead',tt('addReading'),'add',{id:a.id})}</div>`}).join('')}</div>`}
function readingForm(e={}){st.redraw=readingForm;const a=asset(st.f.a);
 dlgForm(tt('addReading'),`<p class="t-body-m muted">${esc(tx(a.name))} \u00b7 ${esc(tt('lastReading',{v:nf(a.meter.val),u:tt('u_'+a.meter.unit)}))}</p>${r2(fld(tt('reading')+' *',inp('v','number','min="0" inputmode="decimal" data-autofocus'),e.v),fld(tt('fDate')+' *',inp('at','date'),e.at))}`,'fc_mSave',tt('save'),e)}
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
 <div class="list fc_top">${list.map(a=>row({icon:CAT_IC[a.cat],sq:1,tone:'ter',title:tx(a.name),sub:`${a.tag} \u00b7 ${roomN(a.room)}`,act:'fc_asset',data:{id:a.id},trail:condTag(a.cond)})).join('')||empty(tt('noMatch'))}</div>`}
function forecast(){const y0=TODAY.getFullYear()+1,Y=[0,1,2,3,4].map(i=>y0+i);const by={};Y.forEach(y=>by[y]=[]);ASSETS.forEach(a=>{const y=Math.max(endYear(a),y0);if(y<=y0+4)by[y].push(a)});return{Y,by}}
function vLife(){const {Y,by}=forecast(),tot=Y.map(y=>sum(by[y].map(a=>a.repl))),mx=Math.max(...tot,1),all=sum(tot);
 return`<p class="t-body-m muted">${et('lifeIntro')}</p><div class="grid g2">${kpi('payments',money(all),tt('fiveYear'))}${kpi('warning',ASSETS.filter(a=>lifeLeft(a)<=0).length,tt('pastLife'),'','alert')}</div>
 <div class="card outlined fc_mt">${sh(tt('capForecast'))}<div class="fc_vbars">${Y.map((y,i)=>`<div class="fc_vb"><span class="num t-body-s">${tot[i]?money(Math.round(tot[i]/1000))+'k':'\u2014'}</span><div class="fc_vbt"><i style="height:${tot[i]/mx*100}%"></i></div><b class="num">${y}</b></div>`).join('')}</div></div>
 ${Y.map(y=>by[y].length?`<section class="section">${sh(String(y),`<span class="t-label-m num">${money(sum(by[y].map(a=>a.repl)))}</span>`)}<div class="list">${by[y].map(a=>row({icon:CAT_IC[a.cat],sq:1,tone:lifeLeft(a)<=0?'hi':'md',title:tx(a.name),sub:`${tt('boughtLife',{y:a.buy.getFullYear(),n:a.life})} \u00b7 ${tt('replCost')} ${money(a.repl)}`,act:'fc_asset',data:{id:a.id},trail:lifeTag(a)})).join('')}</div></section>`:'').join('')}`}
function assetDlg(id){const a=asset(id);if(!a)return;const v=vend(a.ven),open=WOS.filter(w=>w.asset===a.id&&isOpen(w)),rep=WOS.filter(w=>w.asset===a.id&&w.status==='done');const spent=sum(rep.map(woCost))+sum(a.hist.filter(h=>!rep.some(w=>w.title===h.t)).map(h=>h.cost||0));
 openDlg(head(esc(tx(a.name)))+`<div class="dlg-body fc_dlgb"><div class="fc_qrbox">${MH.qr(a.tag,120)}<div><div class="t-label-m muted">${et('qrTag')}</div><div class="t-title-l num">${a.tag}</div><div class="t-body-m muted">${et('scanThis')}</div></div></div>
 ${kv('account_tree',et('locPath'),`<button class="fc_link st" data-act="fc_room" data-id="${a.room}">${esc(roomPath(a.room))}</button>`)}${kv('category',et('cat'),esc(tt('c_'+a.cat)))}${kv('health_and_safety',et('cond'),condTag(a.cond))}
 ${kv('storefront',et('vendor'),v?`<button class="fc_link st" data-act="fc_ven" data-id="${v.id}">${esc(v.name)}</button>`:'\u2014')}
 ${kv('verified',et('warranty'),!a.warr?et('noWarr'):dd(a.warr)<0?esc(tt('warrEnded',{d:fFull(a.warr)})):esc(tt('warrUntil',{d:fFull(a.warr)}))+(warrSoon(a)?' '+tag('warn',tt('expSoon')):''))}
 ${kv('shopping_bag',et('purchased'),esc(fFull(a.buy))+' \u00b7 '+money(a.cost))}
 ${kv('hourglass_bottom',et('lifecycle'),esc(tt('lifeLine',{n:a.life,y:endYear(a),c:money(a.repl)}))+' '+lifeTag(a))}
 ${a.meter?kv('speed',et('meter'),`<span class="num">${esc(nf(a.meter.val))} ${esc(tt('u_'+a.meter.unit))}</span> `+btn('text','fc_mRead',tt('addReading'),'add',{id:a.id})):''}
 ${filesCard('asset',a.id,tt('docs'))}${wfBox({module:'facility',entity:'asset',entityId:a.id,entityLabel:tx(a.name)+' \u00b7 '+a.tag})}
 ${open.length?`<div class="divider"></div><div class="t-title-m">${et('openWOs')}</div><div class="list fc_mini">${open.map(w=>woRow(w)).join('')}</div>`:''}
 <div class="divider"></div>${sh(tt('maint'),`<span class="t-label-m muted num">${esc(tt('spentLife',{c:money(Math.round(spent))}))}</span>`)}${a.hist.length?a.hist.slice(0,8).map(h=>`<div class="kv">${ms(h.k==='pm'?'event_repeat':h.k==='insp'?'fact_check':'build_circle')}<div><div class="v">${esc(tx(h.t))}</div><div class="k">${esc(fFull(h.d))} \u00b7 ${et('h_'+h.k)}${h.cost?' \u00b7 '+m2(h.cost):''}</div></div></div>`).join(''):`<p class="muted">${et('noHist')}</p>`}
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
 const svg=`<svg class="fc_plan" viewBox="0 0 ${W2} ${H2}" role="group" aria-label="${et('floorPlan')}">${rs.map((r,i)=>{const x=G+(i%cols)*(cw+G),y=G+Math.floor(i/cols)*(ch+G),n=cnt(r),on=st.room===r.id;return`<g class="fc_rm ${n?'has':''} ${on?'on':''}" data-act="fc_room" data-id="${r.id}" aria-label="${esc(r.n+(n?' \u00b7 '+tt('nOpen',{n}):''))}"><rect x="${x}" y="${y}" width="${cw}" height="${ch}" rx="10"/><foreignObject x="${x+6}" y="${y+6}" width="${cw-12}" height="${ch-12}"><div xmlns="http://www.w3.org/1999/xhtml" class="fc_rl"><b>${esc(r.n)}</b>${r.cap?`<span>${esc(tt('cap',{n:r.cap}))}</span>`:''}${n?`<em>${ms('build','sm')}${n}</em>`:''}</div></foreignObject></g>`}).join('')}</svg>`;
 const panel=sel2?roomPanel(sel2):`<div class="card fc_hint2">${ms('touch_app')}<span class="t-body-m">${et('tapRoom')}</span></div>`;
 return`${addBtns}<div class="chips fc_mt8">${FLOORS.map(f=>chip('fc_floor',f.id,fl===f.id,bldgOf({b:f.b}).n+' \u00b7 '+f.n)).join('')}</div>
 <div class="fc_locg"><div class="card outlined fc_planw">${svg}<div class="fc_legend"><span><i></i>${et('lgRoom')}</span><span><i class="late"></i>${et('lgOpenWO')}</span><span><i class="open"></i>${et('lgSel')}</span></div></div><div>${panel}</div></div>
 <section class="section">${sh(tt('roomList'),'',tt('roomListS'))}<div class="fc_tablew"><table class="fc_table"><thead><tr><th>${et('room')}</th><th>${et('building')}</th><th class="num">${et('capacity')}</th><th class="num">${et('sqft')}</th><th class="num">${et('assetsN')}</th><th class="num">${et('openN')}</th></tr></thead><tbody>${ROOMS.map(r=>`<tr data-act="fc_room" data-id="${r.id}" class="st" tabindex="0" role="button"><td>${esc(r.n)}</td><td>${esc(bldgOf(r).n)} \u00b7 ${esc(r.fl)}</td><td class="num">${r.cap||'\u2014'}</td><td class="num">${nf(r.sqft)}</td><td class="num">${ASSETS.filter(a=>a.room===r.id).length}</td><td class="num">${cnt(r)||''}</td></tr>`).join('')}</tbody></table></div></section>`}
function roomForm(e={}){st.redraw=roomForm;const f=st.f;
 dlgForm(f.id?tt('editRoom'):tt('addRoom'),fld(tt('fName')+' *',inp('name','text','maxlength="80" data-autofocus'),e.name)+
  r2(fld(tt('building'),sel('b',BLDG.map(b=>[b.id,b.n]),f.id?'disabled':'')),fld(tt('floor')+' *',inp('floor','text','maxlength="40" list="fc_floors"')+`<datalist id="fc_floors">${[...new Set(ROOMS.map(r=>r.fl))].map(x=>`<option value="${esc(x)}">`).join('')}</datalist>`,e.floor,tt('hFloor')))+
  r2(fld(tt('roomKind'),sel('kind',['prayer','wudu','rest','hall','class','meet','office','kitchen','store','mech','park','roof','out','circ'].map(k=>[k,tt('rk_'+k)]))),fld(tt('capacity'),inp('cap','number','min="0" inputmode="numeric"'),e.cap))+
  r2(fld(tt('sqft'),inp('sqft','number','min="0" inputmode="numeric"'),e.sqft),fld(tt('rateHr'),inp('rate','number','min="0" step="1" inputmode="decimal"'),e.rate))+ckF('bookable',tt('bookableL')),'fc_roomSave',f.id?tt('save'):tt('create'),e)}
function bldForm(e={}){st.redraw=bldForm;dlgForm(tt('addBuilding'),fld(tt('fName')+' *',inp('name','text','maxlength="80" data-autofocus'),e.name,tt('hBuilding')),'fc_bldSave',tt('create'),e)}
function roomPanel(r){const as=ASSETS.filter(a=>a.room===r.id),ws=openWOs().filter(w=>w.room===r.id),bs=BK.filter(b=>b.room===r.id&&b.status!=='declined'&&dd(b.day)>=0).sort((a,b)=>a.day-b.day||a.s-b.s).slice(0,4);
 return`<div class="card outlined fc_rp"><div class="t-title-l">${esc(r.n)}</div><div class="t-body-s muted">${esc(roomPath(r.id))}</div>
 <div class="mini-stats"><div><b class="num">${r.cap||'\u2014'}</b><span>${et('capacity')}</span></div><div><b class="num">${nf(r.sqft)}</b><span>${et('sqft')}</span></div><div><b class="num">${ws.length}</b><span>${et('openN')}</span></div></div>
 ${r.cap>=50&&['prayer','hall'].includes(r.type)?`<div class="t-body-s muted fc_mt8">${ms('groups','sm')} ${et('occPosted')}</div>`:''}
 ${sh(tt('openWOs'))}${ws.length?`<div class="list fc_mini">${ws.map(w=>woRow(w,1)).join('')}</div>`:`<p class="t-body-m muted">${et('noneOpen')}</p>`}
 ${sh(tt('assetsN'))}${as.length?as.map(a=>`<button class="fc_leaf st" data-act="fc_asset" data-id="${a.id}">${ms(CAT_IC[a.cat])}<span class="grow t-body-m">${esc(tx(a.name))}</span>${condTag(a.cond)}</button>`).join(''):`<p class="t-body-m muted">${et('noAssets')}</p>`}
 ${bs.length?sh(tt('nextBookings'))+bs.map(b=>`<button class="fc_leaf st" data-act="fc_bkO" data-id="${b.id}">${ms('event')}<span class="grow t-body-m">${esc(tx(b.title))}</span><span class="t-body-s muted">${esc(fMD(b.day))}</span></button>`).join(''):''}
 <div class="btn-row fc_mt">${btn('tonal','fc_woNew',tt('woHere'),'add',{room:r.id})}${r.bookable?btn('outlined','fc_bkNew',tt('bookRoom'),'event',{room:r.id}):''}${btn('text','fc_roomEdit',tt('edit'),'edit',{id:r.id})}</div></div>`}

/* ---------- inventory and parts (Sortly min/max + CMMS purchase orders) ---------- */
const PO_FLOW=['draft','approved','ordered','received'];
const poCode=p=>'PO-'+String(p.n).padStart(4,'0');
const poTotal=p=>sum(p.lines.map(l=>l.q*l.cost));
const PO_T={draft:'neutral',approved:'info',ordered:'warn',received:'ok'};
function vInv(){const low=PARTS.filter(isLow);if(!PARTS.length&&!POS.length)return MH.emptyView('inventory_2',tt('emPartT'),tt('emPartS'),canE()?btn('filled','fc_partNew',tt('addPart'),'add'):'');
 return`${low.length?`<div class="fc_alert">${ms('inventory_2')}<div class="grow"><div class="t-title-m">${et('lowBanner',{n:low.length})}</div><div class="t-body-m">${et('lowBannerS')}</div></div>${btn('filled','fc_lowPO',tt('makeDrafts'),'receipt_long')}</div>`:''}
 ${subtabs('fc_invTab',st.invTab,[['parts',tt('partsTab')],['po',tt('poTab'),POS.filter(p=>p.status!=='received').length],['locs',tt('stockLocs')]])}
 ${st.invTab==='po'?vPO():st.invTab==='locs'?vStockLocs():vParts()}`}
function vParts(){if(!PARTS.length)return MH.emptyView('inventory_2',tt('emPartT'),tt('emPartS'),canE()?btn('filled','fc_partNew',tt('addPart'),'add'):'');const q=(st.q.inv||'').toLowerCase(),f=st.invF||'all';const list=PARTS.filter(p=>(f==='all'||(f==='low'?isLow(p):p.cat===f))&&match(q,p.name));
 return`<div class="fc_bar">${searchBox(tt('searchInv'))}</div><div class="chips">${chip('fc_invF','all',f==='all',tt('all'))}${chip('fc_invF','low',f==='low',tt('lowTag'),'warning')}${['clean','rest','kitchen','prayer','maint'].map(c=>chip('fc_invF',c,f===c,tt('ic_'+c))).join('')}</div>
 <div class="list fc_top">${list.map(p=>{const q2=qtyOf(p),lw=isLow(p);return`<button class="li st" data-act="fc_part" data-id="${p.id}"><span class="lead sq ${lw?'hi':'lo'}">${ms('inventory_2')}</span><span class="grow"><div class="t-body-l">${esc(tx(p.name))} ${lw?tag('bad',tt('lowTag')):''}</div><div class="t-body-m muted num">${esc(tt('stockLine',{q:q2,u:tx(p.u),a:p.min,b:p.max}))}</div>${p.loc?`<div class="fc_locq"><span>${ms('location_on','sm')} ${esc(p.loc)}</span></div>`:''}<div class="bar ${lw?'bad':''} fc_sbar"><i style="width:${Math.min(100,q2/p.max*100)}%"></i></div></span><span class="t-body-s muted num">${m2(p.cost)}</span></button>`}).join('')||empty(tt('noMatch'))}</div>`}
function vPO(){if(!POS.length)return MH.emptyView('receipt_long',tt('emPoT'),tt('emPoS'),canE()&&PARTS.length?btn('filled','fc_poNew',tt('newPO'),'add'):'');return`${canE()&&PARTS.length?`<div class="fc_bar">${btn('tonal','fc_poNew',tt('newPO'),'add')}</div>`:''}<div class="list">${POS.slice().sort((a,b)=>b.n-a.n).map(p=>row({icon:p.status==='received'?'inventory':'receipt_long',tone:p.status==='received'?'pri':p.status==='draft'?'lo':'ter',titleHtml:`<span class="num">${poCode(p)}</span> \u00b7 ${esc(vend(p.ven)?vend(p.ven).name:tt('anyStore'))}`,sub:`${fDay(p.at)} \u00b7 ${tt('poItems',{n:p.lines.length,t:m2(poTotal(p))})}${p.eta&&p.status==='ordered'?' \u00b7 '+tt('eta',{d:fDay(p.eta)}):''}`,act:'fc_po',data:{id:p.id},trail:tag(PO_T[p.status],tt('po_'+p.status))})).join('')}</div>`}
function vStockLocs(){const locs=[...new Set(PARTS.map(p=>p.loc||tt('noLocation')))];return`<div class="fc_cgrid">${locs.map(l=>{const ps=PARTS.filter(p=>(p.loc||tt('noLocation'))===l);return`<div class="card outlined"><div class="t-title-m">${esc(l)}</div><div class="t-body-s muted">${esc(tt('nItems',{n:ps.length}))} \u00b7 ${m2(sum(ps.map(p=>p.qty*p.cost)))}</div>${ps.map(p=>`<div class="fc_line"><span class="grow t-body-m">${esc(p.name)}</span><b class="num">${p.qty}</b></div>`).join('')}</div>`}).join('')}</div>`}
function partDlg(id){const p=PARTS.find(x=>x.id===id),uses=WOS.filter(w=>w.parts.some(x=>x.p===id)).slice(0,5),usage=[];st.dlgRefresh=()=>partDlg(id);
 openDlg(head(esc(tx(p.name)))+`<div class="dlg-body fc_dlgb"><div class="btn-row">${isLow(p)?tag('bad',tt('lowTag')):tag('ok',tt('inStockT'))}${tag('neutral',tt('ic_'+p.cat))}</div>
 ${kv('inventory_2',et('onHand'),`<span class="num">${qtyOf(p)} ${esc(tx(p.u))}</span>`)}${kv('tune',et('minMax'),`<span class="num">${p.min} / ${p.max}</span>`)}${kv('sell',et('unitCost'),m2(p.cost))}${kv('storefront',et('vendor'),p.ven?esc(vend(p.ven).name):et('anyStore'))}
 ${kv('location_on',et('stockLoc'),esc(p.loc||'\u2014'))}
 ${uses.length?`<div class="divider"></div>${sh(tt('usedOn'))}<div class="list fc_mini">${uses.map(w=>woRow(w,1)).join('')}</div>`:''}
 ${usage.length?`<div class="divider"></div>${sh(tt('janUse'))}${usage.map(u=>`<div class="fc_line"><span class="grow">${esc(roomN(u.area))} \u00b7 <span class="muted">${esc(fDay(u.at))}</span></span><span class="num">\u2212 ${u.q}</span></div>`).join('')}`:''}
 </div><div class="dlg-foot">${btn('text','fc_partEdit',tt('edit'),'edit',{id})}${btn('tonal','fc_adj',tt('adjust'),'exposure',{id})}</div>`)}
function adjForm(e={}){st.redraw=adjForm;const p=part(st.f.p);
 dlgForm(tt('adjust')+' \u00b7 '+tx(p.name),`<p class="t-body-m muted">${esc(tt('stockLine',{q:p.qty,u:p.u,a:p.min,b:p.max}))}</p>${fld(tt('change')+' *',inp('d','number','step="1" inputmode="numeric" data-autofocus'),e.d,tt('hChange'))}${segF('why',tt('reason'),[['count',tt('aj_count')],['use',tt('aj_use')],['damage',tt('aj_damage')],['restock',tt('aj_restock')]])}`,'fc_adjSave',tt('save'),e)}
function partForm(e={}){st.redraw=partForm;const f=st.f;
 dlgForm(f.id?tt('editPart'):tt('addPart'),fld(tt('fName')+' *',inp('name','text','maxlength="60" data-autofocus'),e.name)+r2(fld(tt('cat'),sel('cat',['clean','rest','kitchen','prayer','maint'].map(c=>[c,tt('ic_'+c)]))),fld(tt('fUnit')+' *',inp('unit','text','maxlength="20"'),e.unit,tt('hUnit')))+
  r2(fld(tt('fMin')+' *',inp('min','number','min="0" inputmode="numeric"'),e.min,tt('hMin')),fld(tt('fMax')+' *',inp('max','number','min="1" inputmode="numeric"'),e.max,tt('hMax')))+
  r2(fld(tt('unitCost'),inp('cost','number','min="0" step="0.01" inputmode="decimal"'),e.cost),fld(tt('vendor'),sel('ven',venOpts())))+fld(tt('stockLoc'),inp('loc','text','maxlength="60"'),null,tt('hLoc'))+(f.id?'':fld(tt('startQty'),inp('qty','number','min="0" inputmode="numeric"'),e.qty)),'fc_partSave',f.id?tt('save'):tt('create'),e)}
function poDlg(id,err){st.dlgRefresh=()=>poDlg(id);const p=POS.find(x=>x.id===id);if(!p)return closeDlg();const i=PO_FLOW.indexOf(p.status),edit=p.status==='draft';
 openDlg(head(poCode(p))+`<div class="dlg-body fc_dlgb"><div class="fc_steps">${PO_FLOW.map((s,k)=>`<div class="fc_step ${k<=i?'on':''}"><span>${k<i||p.status==='received'?ms('check','sm'):k+1}</span>${et('po_'+s)}</div>`).join('')}</div>
 ${kv('storefront',et('vendor'),esc(vend(p.ven)?vend(p.ven).name:tt('anyStore')))}${kv('event',et('createdL'),esc(fFull(p.at)))}${p.eta?kv('local_shipping',et('etaL'),esc(fFull(p.eta))):''}
 ${err?`<div class="fc_errbox" role="alert">${ms('error')}<span>${esc(err)}</span></div>`:''}
 <div class="divider"></div>${p.lines.map((l,k)=>{const pt=part(l.p);return`<div class="fc_cartrow"><div class="grow"><div class="t-body-l">${esc(tx(pt.name))}</div><div class="t-body-s muted num">${esc(tt('stockLine',{q:qtyOf(pt),u:tx(pt.u),a:pt.min,b:pt.max}))} \u00b7 ${m2(l.cost)}</div></div>${edit?`<label class="tf fc_qtyf"><input id="fc_pol_${k}" data-id="${p.id}" data-k="${k}" type="number" min="1" inputmode="numeric" value="${l.q}"><span class="lbl">${esc(tx(pt.u))}</span></label>${ibtn('fc_poDel','close',tt('remove'),{id:p.id,k})}`:`<b class="num">\u00d7 ${l.q}</b>`}</div>`}).join('')}
 ${edit?`<div class="fc_inl fc_mt8"><label class="tf fc_grow"><select id="fc_poAddP">${PARTS.map(x=>`<option value="${x.id}">${esc(tx(x.name))}</option>`).join('')}</select><span class="lbl">${et('part')}</span><span class="trail">${ms('arrow_drop_down')}</span></label>${btn('text','fc_poAdd',tt('addLine'),'add',{id:p.id})}</div>`:''}
 <div class="total-row fc_mt"><span class="t-title-s">${et('total')}</span><b class="num" id="fc_potot">${m2(poTotal(p))}</b></div>

 </div>${p.status!=='received'?`<div class="dlg-foot">${p.status==='draft'?btn('text','fc_poCancel',tt('discard'),'delete',{id})+btn('filled','fc_poGo',tt('poApprove'),'',{id}):p.status==='approved'?btn('filled','fc_poGo',tt('poOrder'),'local_shipping',{id}):btn('filled','fc_poGo',tt('poReceive'),'inventory',{id})}</div>`:''}`)}
async function lowToDrafts(){const low=PARTS.filter(isLow).filter(p=>!POS.some(o=>o.status!=='received'&&o.lines.some(l=>l.p===p.id)));const made={};let n=0,num=Math.max(0,...POS.map(o=>o.n));
 for(const p of low){let poId=(POS.find(x=>x.status==='draft'&&x.ven===p.ven)||{}).id||made[p.ven||'-'];if(!poId){num++;const r=await dbm('FcCreatePo',{number:num,vendorId:p.ven||null});poId=made[p.ven||'-']=r.fcPurchaseOrder_insert.id}
  await dbm('FcAddPoLine',{poId,partId:p.id,qty:Math.max(1,p.max-p.qty),unitCostCents:cents(p.cost)});n++}return n}

/* ---------- vendors and contracts (COI, renewals, SLA) ---------- */
const coiState=v=>!v.coi?'none':dd(v.coi)<0?'exp':dd(v.coi)<=30?'soon':'ok';
const ctrState=v=>!v.end?'none':dd(v.end)<0?'exp':dd(v.end)<=60?'soon':'ok';
const slaMet=v=>{const ws=WOS.filter(w=>w.ven===v.id&&w.status==='done'&&w.done);if(!ws.length)return null;return pct(ws.filter(w=>diffD(w.created,w.done)*24<=Math.max(v.sla,24)*1.5).length,ws.length)};
function vVend(){if(!VEND.length)return MH.emptyView('storefront',tt('emVenT'),tt('emVenS'),canE()?btn('filled','fc_venNew',tt('addVendor'),'add'):'');const f=st.vendF;const list=VEND.filter(v=>f==='all'||(f==='coi'?['exp','soon'].includes(coiState(v)):f==='renew'?['exp','soon'].includes(ctrState(v)):true));
 return`<div class="chips">${chip('fc_vendF','all',f==='all',tt('all'))}${chip('fc_vendF','coi',f==='coi',tt('coiAttn')+' '+VEND.filter(v=>['exp','soon'].includes(coiState(v))).length,'shield')}${chip('fc_vendF','renew',f==='renew',tt('renewAttn')+' '+VEND.filter(v=>['exp','soon'].includes(ctrState(v))).length,'autorenew')}</div>
 <div class="list fc_top">${list.map(v=>{const c=coiState(v),r=ctrState(v),n=openWOs().filter(w=>w.ven===v.id).length;
  return row({avatar:v.name,title:v.name,sub:`${tx(v.trade)} \u00b7 ${tt('slaH',{n:v.sla})}${n?' \u00b7 '+tt('nOpen',{n}):''}`,act:'fc_ven',data:{id:v.id},trail:`<span class="fc_tags">${c==='exp'?tag('bad',tt('coiExp')):c==='soon'?tag('warn',tt('coiSoon')):''}${r==='soon'?tag('warn',tt('renewSoon')):r==='exp'?tag('bad',tt('ctrExp')):''}${c==='ok'&&!['soon','exp'].includes(r)?tag('ok',tt('inGood')):''}</span>`})}).join('')}</div>`}
function venDlg(id){const v=vend(id);if(!v)return closeDlg();st.dlgRefresh=()=>venDlg(id);const ws=WOS.filter(w=>w.ven===v.id),as=ASSETS.filter(a=>a.ven===v.id),sm=slaMet(v),c=coiState(v);
 openDlg(head(esc(v.name))+`<div class="dlg-body fc_dlgb"><div class="btn-row">${tag('neutral',tx(v.trade))}</div>
 ${kv('call',et('phone'),`<a class="fc_a num" dir="ltr" href="tel:${esc(v.phone.replace(/\D/g,''))}">${esc(v.phone)}</a>`)}${kv('mail',et('email'),v.email?`<a class="fc_a" dir="ltr" href="mailto:${esc(v.email)}">${esc(v.email)}</a>`:'\u2014')}
 ${kv('shield',et('coi'),v.coi?esc(tt(c==='exp'?'coiExpOn':'coiUntil',{d:fFull(v.coi)}))+' '+(c==='exp'?tag('bad',tt('coiExp')):c==='soon'?tag('warn',tt('coiSoon')):tag('ok',tt('inGood'))):et('coiNone'))}
 ${kv('description',et('contract'),v.end?esc(tt('ctrLine',{a:fDay(v.start),b:fFull(v.end),c:money(v.val)}))+' \u00b7 '+esc(tt('renew_'+v.renew)):et('noContract'))}
 ${kv('timer',et('sla'),esc(tt('slaH',{n:v.sla}))+(sm!=null?' \u00b7 '+esc(tt('slaMet',{n:sm})):''))}
 ${as.length?`<div class="divider"></div>${sh(tt('servicesAssets'))}${as.map(a=>`<button class="fc_leaf st" data-act="fc_asset" data-id="${a.id}">${ms(CAT_IC[a.cat])}<span class="grow t-body-m">${esc(tx(a.name))}</span><span class="t-body-s muted num">${a.tag}</span></button>`).join('')}`:''}
 ${filesCard('vendor',v.id,tt('vendDocs'),true)}<div class="divider"></div>${sh(tt('vendWOs'),`<span class="t-label-m muted num">${ws.filter(isOpen).length}</span>`)}${ws.length?`<div class="list fc_mini">${ws.slice(0,6).map(w=>woRow(w)).join('')}</div>`:`<p class="t-body-m muted">${et('noneYet')}</p>`}
 </div><div class="dlg-foot">${btn('text','fc_venEdit',tt('edit'),'edit',{id})}${c!=='ok'?btn('tonal','fc_coiReq',tt('reqCOI'),'mail',{id}):''}${btn('filled','fc_woNew',tt('assignWO'),'add',{ven:id})}</div>`)}
function venForm(e={}){st.redraw=venForm;const f=st.f;
 dlgForm(f.id?tt('editVendor'):tt('addVendor'),fld(tt('fName')+' *',inp('name','text','maxlength="60" data-autofocus'),e.name)+fld(tt('trade'),inp('trade','text','maxlength="40"'))+
  r2(fld(tt('phone'),inp('phone','tel','dir="ltr" autocomplete="tel"'),e.phone),fld(tt('email'),inp('email','email','dir="ltr" autocomplete="email"'),e.email))+
  r2(fld(tt('coiExpiry')+' *',inp('coi','date'),e.coi,tt('hCOI')),fld(tt('slaHours'),inp('sla','number','min="1" inputmode="numeric"'),e.sla))+
  r2(fld(tt('ctrEnd'),inp('end','date'),e.end),fld(tt('ctrValue'),inp('val','number','min="0" inputmode="decimal"'),e.val)),'fc_venSave',f.id?tt('save'):tt('create'),e)}

/* ---------- space booking (Skedda day view, EMS setup requirements, FMX/Brightly rentals and event setup) ---------- */
const bookable=()=>ROOMS.filter(r=>r.bookable).map(r=>r.id);
const isPrayerRoom=id=>room(id)&&room(id).type==='prayer';
const KITCHEN_FEE=150,DEPOSIT=250;
const hasSetup=b=>b.setup.chairs>0||b.setup.tables>0||b.setup.av||b.setup.partition||b.setup.kitchen;
const fee=b=>{if(b.type!=='rental')return{rent:0,kitchen:0,dep:0,total:0};const r=room(b.room)||{},h=(b.e-b.s)/60;const rent=Math.round(h*(r.rate||0)),k=b.setup.kitchen?KITCHEN_FEE:0,dep=DEPOSIT;return{rent,kitchen:k,dep,total:rent+k+dep,h}};
const bkSpan=b=>[b.s-(b.setupMins||0),b.e+(b.tearMins||0)];
/* conflicts: room double-booking including setup/teardown time, iqamah times and Jumuah */
function bkIssues(b,ex){const hard=[],warn=[];const[a1,a2]=bkSpan(b);
 BK.forEach(x=>{if(x.id===ex||x.room!==b.room||x.status==='declined'||!sameDay(x.day,b.day))return;const[c1,c2]=bkSpan(x);if(c1<a2&&a1<c2)hard.push({k:'room',x})});
 const fri=b.day.getDay()===5;const pr=Object.entries(PRAY).filter(([k])=>!(fri&&k==='dhuhr'));
 pr.forEach(([k,m])=>{if(b.s<m+20&&b.e>m){if(isPrayerRoom(b.room))hard.push({k:'prayer',p:k,m});else warn.push({k:'prayer',p:k,m})}});
 if(fri&&b.s<14.5*60&&b.e>12*60){if(isPrayerRoom(b.room))hard.push({k:'jumuah'});else warn.push({k:'jumuahPark'})}
 return{hard,warn}}
const issueTxt=i=>i.k==='room'?tt('cfRoom',{t:tx(i.x.title),a:fM(i.x.s),b:fM(i.x.e)}):i.k==='prayer'?tt('cfPrayer',{p:t(i.p),m:fM(i.m)}):i.k==='jumuah'?tt('cfJumuah'):tt('cfPark');
function setupSteps(b){const s=b.setup,a=[];if(s.chairs)a.push(P(`Set out ${s.chairs} chairs`,`\u062a\u0631\u062a\u064a\u0628 ${s.chairs} \u0643\u0631\u0633\u064a\u064b\u0627`));if(s.tables)a.push(P(`Set out ${s.tables} tables`,`\u062a\u0631\u062a\u064a\u0628 ${s.tables} \u0637\u0627\u0648\u0644\u0629`));if(s.partition)a.push(P("Set the partition for the sisters' section",'\u062a\u0631\u0643\u064a\u0628 \u0627\u0644\u062d\u0627\u062c\u0632 \u0644\u0642\u0633\u0645 \u0627\u0644\u0623\u062e\u0648\u0627\u062a'));if(s.av)a.push(P('Mics, speakers and projector tested','\u0627\u062e\u062a\u0628\u0627\u0631 \u0627\u0644\u0645\u064a\u0643\u0631\u0648\u0641\u0648\u0646\u0627\u062a \u0648\u0627\u0644\u0633\u0645\u0627\u0639\u0627\u062a \u0648\u062c\u0647\u0627\u0632 \u0627\u0644\u0639\u0631\u0636'));if(s.kitchen)a.push(P('Kitchen open, handwash and organics bin ready','\u0641\u062a\u062d \u0627\u0644\u0645\u0637\u0628\u062e \u0648\u062a\u062c\u0647\u064a\u0632 \u063a\u0633\u0644 \u0627\u0644\u064a\u062f\u064a\u0646 \u0648\u0633\u0644\u0629 \u0627\u0644\u0646\u0641\u0627\u064a\u0627\u062a \u0627\u0644\u0639\u0636\u0648\u064a\u0629'));a.push(P('Exits clear and lit','\u0627\u0644\u0645\u062e\u0627\u0631\u062c \u062e\u0627\u0644\u064a\u0629 \u0648\u0645\u0636\u0627\u0621\u0629'));return a.map(t2=>({t:t2,d:false}))}
/* setup and teardown work orders for an approved booking (FMX event setup pattern), saved to the database */
async function genSetupWOs(b){if(!hasSetup(b)||(b.wos&&b.wos.length))return 0;const nm=tx(b.title),r=roomN(b.room),steps=setupSteps(b).map(x=>tx(x.t));
 await createWO({title:tt('setupT',{t:nm}),desc:tt('setupD',{r,t:fM(b.s)}),type:'setup',room:b.room,team:'jan',due:b.day,src:'booking',bk:b.id,steps});
 await createWO({title:tt('teardownT',{t:nm}),type:'setup',room:b.room,team:'jan',due:b.day,src:'booking',bk:b.id,steps:[tt('td1'),tt('td2'),tt('td3'),tt('td4'),tt('td5')]});return 2}
const H0=7,H1=23,HP=48;
function vBook(){if(!bookable().length)return MH.emptyView('meeting_room',tt('emBkT'),tt('emBkS'),canE()?btn('filled','fc_sec',tt('sec_loc'),'map',{v:'loc'}):'');const P2=BK.filter(b=>b.status==='pending'&&dd(b.day)>=0).sort((a,b)=>a.day-b.day);const rent=BK.filter(b=>b.type==='rental'&&b.status!=='declined');
 return`${subtabs('fc_bkTab',st.bkTab,[['day',tt('dayView')],['req',tt('bkReqs'),P2.length],['rent',tt('rentals'),rent.filter(b=>b.deposit==='due').length],['series',tt('recurring')]])}
 ${st.bkTab==='req'?vBkReq(P2):st.bkTab==='rent'?vRent(rent):st.bkTab==='series'?vSeries():vDay()}`}
function vDay(){const d=st.day,fri=d.getDay()===5,bs=BK.filter(b=>sameDay(b.day,d)&&b.status!=='declined');const rooms=bookable().map(room);
 const iq=Object.entries(PRAY).filter(([k])=>!(fri&&k==='dhuhr'));
 const cols=rooms.map(r=>`<div class="fc_col">${Array.from({length:H1-H0},(_,i)=>`<button class="fc_slot st" data-act="fc_bkNew" data-room="${r.id}" data-h="${H0+i}" aria-label="${esc(r.n+' '+fM((H0+i)*60))}"></button>`).join('')}
  ${bs.filter(b=>b.room===r.id).map(b=>{const[a1,a2]=bkSpan(b),top=(a1-H0*60)/60*HP,cl=b.status==='pending'&&bkIssues(b,b.id).hard.length;return`<div class="fc_buf" style="top:${top}px;height:${(a2-a1)/60*HP}px"></div><button class="fc_bk st ${b.status==='pending'?'pend':''} ${cl?'half':''} ${b.type==='rental'?'rent':''}" style="top:${(b.s-H0*60)/60*HP}px;height:${Math.max(20,(b.e-b.s)/60*HP-2)}px" data-act="fc_bkO" data-id="${b.id}"><b>${b.status==='pending'?ms('hourglass_top','sm'):b.series?ms('repeat','sm'):''}${esc(tx(b.title))}</b><span class="num">${esc(fM(b.s))}\u2013${esc(fM(b.e))}</span></button>`}).join('')}</div>`).join('');
 return`<div class="fc_daybar">${ibtn('fc_day','chevron_left',tt('prevDay'),{d:-1})}${ibtn('fc_day','chevron_right',tt('nextDay'),{d:1})}<div class="t-title-m grow">${esc(fFull(d))}</div>${dd(d)?btn('outlined','fc_day',tt('today'),'',{d:0}):''}</div>
 ${fri?`<div class="fc_okbox">${ms('mosque')}<span>${et('jumuahDay')}</span></div>`:''}<p class="t-body-s muted fc_hint">${et('tapSlot')}</p>
 <div class="fc_calw"><div class="fc_calin" style="--fc-n:${rooms.length}"><div class="fc_ch"><span></span>${rooms.map(r=>`<div><div class="t-title-s">${esc(r.n)}</div><div class="t-body-s muted">${esc(tt('cap',{n:r.cap}))}</div></div>`).join('')}</div>
 <div class="fc_cb" style="height:${(H1-H0)*HP}px"><div class="fc_times">${Array.from({length:H1-H0},(_,i)=>`<span class="num" style="top:${i*HP}px">${esc(fM((H0+i)*60))}</span>`).join('')}</div>${cols}
 ${fri?`<div class="fc_jband" style="top:${(12*60-H0*60)/60*HP}px;height:${2.5*HP}px"><span>${et('jumuah')}</span></div>`:''}${iq.map(([k,m])=>`<div class="fc_iq" style="top:${(m-H0*60)/60*HP}px"><span>${esc(t(k))} ${esc(fM(m))}</span></div>`).join('')}</div></div></div>
 <div class="fc_legend"><span><i class="open"></i>${et('confirmed')}</span><span><i class="pend"></i>${et('pending')}</span><span><i class="rent"></i>${et('rental')}</span><span><i class="buf"></i>${et('setupBuf')}</span></div>`}
function vBkReq(P2){return P2.length?`<div class="list">${P2.map(b=>{const is=bkIssues(b,b.id),f=fee(b);return`<div class="li fc_req"><span class="datebox"><b class="num">${b.day.getDate()}</b><small>${esc(fMs(b.day))}</small></span><button class="grow fc_plain st" data-act="fc_bkO" data-id="${b.id}"><div class="t-body-l">${esc(tx(b.title))} ${b.type==='rental'?tag('info',tt('rental')):''}</div><div class="t-body-m muted">${esc(roomN(b.room))} \u00b7 <span class="num">${esc(fM(b.s))}\u2013${esc(fM(b.e))}</span> \u00b7 ${esc(tx(b.org))} \u00b7 ${esc(tt('ppl',{n:b.ppl}))}</div>
 ${hasSetup(b)?`<div class="t-body-s muted">${ms('chair','sm')} ${esc(setupTxt(b))}</div>`:''}${f.total?`<div class="t-body-s muted num">${esc(tt('feeLine',{t:money(f.total)}))}</div>`:''}${is.hard.map(i=>`<span class="tag bad fc_wraptag">${ms('warning')}${esc(issueTxt(i))}</span>`).join('')}${is.warn.map(i=>`<span class="tag warn fc_wraptag">${ms('info')}${esc(issueTxt(i))}</span>`).join('')}</button>
 <div class="btn-row fc_reqbtn">${btn('text','fc_bkNo',tt('decline'),'',{id:b.id})}${btn('tonal','fc_bkOk',tt('approve'),'',{id:b.id})}</div></div>`}).join('')}</div>`:empty(tt('noReqs'))}
const setupTxt=b=>{const s=b.setup,a=[];if(s.chairs)a.push(tt('nChairs',{n:s.chairs}));if(s.tables)a.push(tt('nTables',{n:s.tables}));if(s.av)a.push(tt('su_av'));if(s.partition)a.push(tt('su_partition'));if(s.kitchen)a.push(tt('su_kitchen'));return a.join(' \u00b7 ')};
function vRent(list){return`<p class="t-body-m muted">${esc(tt('rentIntro',{k:money(KITCHEN_FEE),d:money(DEPOSIT)}))}</p><div class="list">${list.sort((a,b)=>a.day-b.day).map(b=>{const f=fee(b);return`<div class="li fc_req"><span class="datebox"><b class="num">${b.day.getDate()}</b><small>${esc(fMs(b.day))}</small></span><button class="grow fc_plain st" data-act="fc_bkO" data-id="${b.id}"><div class="t-body-l">${esc(tx(b.title))}</div><div class="t-body-m muted">${esc(roomN(b.room))} \u00b7 ${esc(tt(b.status==='ok'?'confirmed':'pending'))}</div><div class="t-body-s num">${esc(tt('feeBreak',{r:money(f.rent),h:f.h,k:money(f.kitchen),d:money(f.dep)}))}</div></button>
 <div class="fc_reqbtn">${tag(b.deposit==='held'?'info':b.deposit==='due'?'warn':b.deposit==='refunded'?'ok':'neutral',tt('dep_'+b.deposit))} ${b.deposit==='due'?btn('text','fc_dep',tt('depReceived'),'',{id:b.id,v:'held'}):b.deposit==='held'&&dd(b.day)<0?btn('text','fc_dep',tt('depRefund'),'',{id:b.id,v:'refunded'}):''}</div></div>`}).join('')}</div>`}
function vSeries(){return`<p class="t-body-m muted">${et('seriesIntro')}</p><div class="list">${SERIES.map(s=>{const bs=BK.filter(b=>b.series===s.id&&b.status!=='declined').sort((a,b)=>a.day-b.day),f=bs[0];return row({icon:'repeat',tone:'pri',title:tx(s.title),sub:f?`${tt('rec_'+s.freq)} \u00b7 ${roomN(f.room)} \u00b7 ${fM(f.s)}\u2013${fM(f.e)} \u00b7 ${tt('nDates',{n:bs.length,d:fDay(bs[bs.length-1].day)})}`:'',act:'fc_bkO',data:{id:f?f.id:''}})}).join('')}</div>`}
function bkDlg(id){const b=BK.find(x=>x.id===id);if(!b)return closeDlg();st.dlgRefresh=()=>bkDlg(id);const r=room(b.room),is=bkIssues(b,b.id),f=fee(b),ws=(b.wos||[]).map(wo).filter(Boolean);
 openDlg(head(et('booking'))+`<div class="dlg-body fc_dlgb"><div class="t-title-l fc_wot">${esc(tx(b.title))}</div><div class="btn-row">${tag(b.status==='ok'?'ok':b.status==='pending'?'warn':'neutral',tt(b.status==='ok'?'confirmed':b.status==='pending'?'pending':'declined'))}${b.type==='rental'?tag('info',tt('rental')):''}${b.series?tag('neutral',tt('recurring'),'repeat'):''}</div>
 ${kv('meeting_room',et('fRoom'),esc(r.n)+' \u00b7 '+esc(tt('cap',{n:r.cap})))}${kv('event',et('fDate'),esc(fFull(b.day)))}${kv('schedule',et('time'),`<span class="num">${esc(fM(b.s))}\u2013${esc(fM(b.e))}</span>${b.setupMins||b.tearMins?` <span class="muted">${esc(tt('bufLine',{a:b.setupMins,b:b.tearMins}))}</span>`:''}`)}
 ${kv('person',et('fOrg'),esc(tx(b.org))+(b.contact?` \u00b7 <span dir="ltr">${esc(b.contact)}</span>`:''))}${kv('groups',et('people'),String(b.ppl))}${hasSetup(b)?kv('chair',et('setupReq'),esc(setupTxt(b))):''}${b.notes?kv('notes',et('fSetup'),esc(b.notes)):''}
 ${f.total?kv('payments',et('fees'),esc(tt('feeBreak',{r:money(f.rent),h:f.h,k:money(f.kitchen),d:money(f.dep)}))+' \u00b7 '+tag('neutral',tt('dep_'+b.deposit))):''}
 ${is.hard.map(i=>`<div class="fc_errbox" role="alert">${ms('warning')}<span>${esc(issueTxt(i))}</span></div>`).join('')}${is.warn.map(i=>`<div class="fc_warnbox">${ms('info')}<span>${esc(issueTxt(i))}</span></div>`).join('')}
 ${ws.length?`<div class="divider"></div>${sh(tt('setupWOs'))}<div class="list fc_mini">${ws.map(w=>woRow(w)).join('')}</div>`:hasSetup(b)&&b.status==='pending'?`<p class="t-body-s muted">${ms('auto_awesome','sm')} ${et('autoSetup')}</p>`:''}
 ${filesCard('booking',b.id,tt('bkDocs'),b.type==='rental')}${wfBox({module:'facility',entity:'booking',entityId:b.id,entityLabel:tx(b.title)+' \u00b7 '+fDay(b.day)})}
 </div><div class="dlg-foot">${b.status==='pending'?btn('text','fc_bkNo',tt('decline'),'',{id})+btn('filled','fc_bkOk',tt('approve'),'',{id},is.hard.length?'disabled':''):btn('text','fc_bkDel',tt(b.series?'cancelOne':'bkCancel'),'',{id})+btn('filled','closeDlg',tt('done'))}</div>`)}


/* ---------- safety and compliance (California) ---------- */
const compNext=c=>c.last?addM(c.last,c.months):TODAY;
const compState=c=>{if(c.na)return'na';const n=dd(compNext(c));return n<0?'over':n<=30?'soon':'ok'};
const COMP_T={over:'bad',soon:'warn',ok:'ok',na:'neutral'};
const COMP_IC={fire:'local_fire_department',kitchen:'soup_kitchen',water:'water_drop',elev:'accessible',osha:'health_and_safety',occ:'groups',waste:'recycling'};
function vSafe(){const over=COMP.filter(c=>compState(c)==='over').length;
 return subtabs('fc_safeTab',st.safeTab,[['comp',tt('compliance'),over],['inc',tt('incidents')],['drill',tt('drillsPlans')]])+(st.safeTab==='comp'?vComp():soonView())}
/* California compliance library: reference items with official sources (inserted on request, never as sample data) */
const COMP_LIB=[
 ['ext','fire','Portable fire extinguishers: annual maintenance',12,'19 CCR \u00a7575.1','https://regulations.justia.com/states/california/title-19/division-1/chapter-3/article-6/section-575-1',true],
 ['extm','fire','Fire extinguishers: monthly visual check',1,'CFC \u00a7906.2 / NFPA 10','https://osfm.fire.ca.gov/what-we-do/fire-engineering-and-investigations/fire-extinguishers',false],
 ['spr','fire','Sprinkler system inspection and testing (NFPA 25)',12,'19 CCR \u00a7904','https://regulations.justia.com/states/california/title-19/division-1/chapter-5/article-4/section-904',true],
 ['spr5','fire','Sprinkler 5-year internal pipe inspection',60,'19 CCR \u00a7904 (NFPA 25)','https://regulations.justia.com/states/california/title-19/division-1/chapter-5/article-4/section-904',false],
 ['alarm','fire','Fire alarm system annual test',12,'CFC \u00a7907.8 / NFPA 72','https://osfm.fire.ca.gov/what-we-do/code-development-and-analysis',false],
 ['hood','kitchen','Kitchen hood and duct cleaning',6,'CFC \u00a7606.3.3 (NFPA 96)','https://osfm.fire.ca.gov/what-we-do/code-development-and-analysis',false],
 ['hoodx','kitchen','Kitchen fire-suppression system service',6,'19 CCR Ch. 5 (automatic extinguishing systems)','https://regulations.justia.com/states/california/title-19/division-1/chapter-5',false],
 ['bf','water','Backflow preventer annual test',12,'State Water Board Cross-Connection Control Policy Handbook (in effect July 1, 2024)','https://www.waterboards.ca.gov/drinking_water/certlic/drinkingwater/cccph.html',true],
 ['lift','elev','Elevator or platform lift: permit and annual inspection',12,'Cal/OSHA Elevator Unit (Labor Code \u00a77300 et seq.)','https://dir.ca.gov/dosh/ElevatorOwners.html',false],
 ['iipp','osha','Injury and Illness Prevention Program: written program and yearly review',12,'8 CCR \u00a73203','https://www.dir.ca.gov/title8/3203.html',true],
 ['eap','osha','Emergency action plan: review and drill',12,'8 CCR \u00a73220','https://www.dir.ca.gov/title8/3220.html',true],
 ['occ','occ','Occupant load signs posted in assembly rooms (50 or more)',12,'19 CCR \u00a73.30','https://regulations.justia.com/states/california/title-19/division-1/chapter-1/subchapter-1/article-3/section-3-30',true],
 ['ab341','waste','Commercial recycling service (4+ cubic yards a week, nonprofits included)',12,'AB 341 (CalRecycle)','https://calrecycle.ca.gov/Recycle/Commercial/FAQ/',true],
 ['ab1826','waste','Organics recycling service (2+ cubic yards a week)',12,'AB 1826 (CalRecycle)','https://calrecycle.ca.gov/recycle/commercial/organics/',true],
 ['sb1383','waste','SB 1383: organics sorting, labeled bins and edible food recovery',12,'SB 1383 (CalRecycle SLCP)','https://calrecycle.ca.gov/organics/slcp/education',false]];
const libMissing=()=>COMP_LIB.filter(x=>!COMP.some(c=>c.code===x[0]));
function vComp(){if(!COMP.length)return disclaimer()+MH.emptyView('gavel',tt('emCompT'),tt('emCompS'),canE()?btn('filled','fc_compLib',tt('addCaList'),'library_add'):'');const C=COMP.slice().sort((a,b)=>compNext(a)-compNext(b));const cnt=s=>COMP.filter(c=>compState(c)===s).length;
 return`${disclaimer()}${canE()&&libMissing().length?`<div class="fc_bar">${btn('tonal','fc_compLib',tt('addCaMissing',{n:libMissing().length}),'library_add')}</div>`:''}<div class="grid g2 g4">${kpi('error',cnt('over'),tt('cOver'),'',cnt('over')?'alert':'')}${kpi('schedule',cnt('soon'),tt('cSoon'))}${kpi('check_circle',cnt('ok'),tt('cOk'))}${kpi('help',COMP.filter(c=>!c.verified).length,tt('cVerify'))}</div>
 <div class="list fc_mt">${C.map(c=>{const s=compState(c);return`<div class="li fc_comp"><span class="lead sq ${s==='over'?'hi':s==='soon'?'md':'pri'}">${ms(COMP_IC[c.cat]||'policy')}</span><button class="grow fc_plain st" data-act="fc_comp" data-id="${c.id}"><div class="t-body-l">${esc(tx(c.title))}</div>
  <div class="t-body-m muted">${esc(tt('cNext',{d:fFull(compNext(c))}))} \u00b7 ${esc(c.months===1?tt('cMonthly'):tt('cEvery',{n:c.months}))}</div>${c.verified?'':`<div class="t-body-s fc_verify">${ms('help','sm')}<span>${et('verifyLbl')}</span></div>`}</button>
  <div class="fc_compr">${tag(COMP_T[s],tt('cs_'+s))}<a class="fc_src" href="${esc(c.url)}" target="_blank" rel="noopener noreferrer">${ms('open_in_new','sm')}${esc(c.src)}</a></div></div>`}).join('')}</div>`}
function compDlg(id,e={}){st.dlgRefresh=()=>compDlg(id);const c=COMP.find(x=>x.id===id);if(!c)return closeDlg();const s=compState(c),v=vend(c.ven);st.redraw=x=>compDlg(id,x);if(st.f.comp!==id)st.f={comp:id,date:iso(TODAY),note:''};
 openDlg(head(et('compliance'))+`<div class="dlg-body fc_dlgb"><div class="t-title-l fc_wot">${esc(tx(c.title))}</div><div class="btn-row">${tag(COMP_T[s],tt('cs_'+s))}${c.verified?tag('ok',tt('srcChecked'),'verified'):tag('warn',tt('verifyShort'),'help')}</div>
 ${kv('menu_book',et('source'),`<a class="fc_a" href="${esc(c.url)}" target="_blank" rel="noopener noreferrer">${esc(c.src)}</a>`)}${kv('history',et('lastDone'),c.last?esc(fFull(c.last)):'\u2014')}${kv('event',et('nextDue'),esc(fFull(compNext(c)))+' '+`<span class="muted">(${esc(rel(compNext(c)))})</span>`)}${kv('autorenew',et('interval'),esc(c.months===1?tt('cMonthly'):tt('cEvery',{n:c.months})))}${v?kv('storefront',et('vendor'),`<button class="fc_link st" data-act="fc_ven" data-id="${v.id}">${esc(v.name)}</button>`+(coiState(v)!=='ok'?' '+tag('bad',tt('coiExp')):'')):''}
 ${c.verified?'':`<div class="fc_warnbox">${ms('help')}<span>${et('verifyLong')}</span></div>`}<p class="t-body-s muted">${et('cIntervalNote')}</p>
 ${filesCard('compliance',c.id,tt('compDocs'))}<div class="divider"></div><div class="t-title-m">${et('recordDone')}</div><form class="form fc_f fc_mt8" novalidate>${r2(fld(tt('fDate')+' *',inp('date','date'),e.date),fld(tt('fNote'),inp('note','text','maxlength="80"')))}</form>
 ${disclaimer()}</div><div class="dlg-foot">${btn('text','fc_compWO',tt('makeWO'),'add_task',{id})}${btn('filled','fc_compSave',tt('recordBtn'),'task_alt',{id})}</div>`)}

/* ---------- dashboard and reports ---------- */
function stats(){const open=openWOs(),done90=WOS.filter(w=>w.status==='done'&&w.done&&dd(w.done)>=-90);
 const age=w=>-dd(w.created);const buckets=[open.filter(w=>age(w)<7).length,open.filter(w=>age(w)>=7&&age(w)<=30).length,open.filter(w=>age(w)>30).length];
 const avgDays=avg(done90.map(w=>diffD(w.created,w.done||w.created)));const comp=pmCompliance();const spend=sum(WOS.filter(w=>w.done&&w.done.getFullYear()===TODAY.getFullYear()).map(woCost));
 const byA={};WOS.filter(w=>w.asset&&w.type==='repair'&&dd(w.created)>=-365).forEach(w=>{byA[w.asset]=byA[w.asset]||{n:0,c:0};byA[w.asset].n++;byA[w.asset].c+=woCost(w)});
 const top=Object.entries(byA).sort((a,b)=>b[1].n-a[1].n||b[1].c-a[1].c).slice(0,5);
 const byT={};open.forEach(w=>byT[w.type]=(byT[w.type]||0)+1);
 const months=[...Array(6)].map((_,i)=>addM(new Date(TODAY.getFullYear(),TODAY.getMonth(),1),i-5));const created=months.map(m=>WOS.filter(w=>w.created.getMonth()===m.getMonth()&&w.created.getFullYear()===m.getFullYear()).length),closed=months.map(m=>WOS.filter(w=>w.done&&w.done.getMonth()===m.getMonth()&&w.done.getFullYear()===m.getFullYear()).length);
 return{open,buckets,avgDays,comp,spend,top,byT,months,created,closed}}
function vDash(){if(!WOS.length&&!ASSETS.length&&!ROOMS.length&&!REQS.length)return MH.emptyView('home_repair_service',tt('emDashT'),tt('emDashS'),canE()?`<div class="btn-row">${btn('filled','fc_wzCampus',tt('wzCampusT'),'domain_add')}${btn('tonal','fc_woNew',tt('newWO'),'add')}</div>`:'')+MH.onboardingCard('facility');const S2=stats(),mxB=Math.max(...S2.buckets,1),mxT=Math.max(...Object.values(S2.byT),1),mxM=Math.max(...S2.created,...S2.closed,1);
 const att=attention();
 return`${MH.onboardingCard('facility')}<div class="grid g2 g4">${kpi('assignment',S2.open.length,tt('backlog'),tt('urgentN',{n:S2.open.filter(w=>w.pri==='high').length}),'','fc_go',{sec:'wo'})}${kpi('timelapse',S2.avgDays.toFixed(1),tt('avgDays'),tt('last90'))}${kpi('verified',S2.comp.pct+'%',tt('pmComp'),tt('pmCompS',{a:S2.comp.ok,b:S2.comp.total}),S2.comp.pct<90?'alert':'','fc_go',{sec:'pm'})}${kpi('payments',money(Math.round(S2.spend)),tt('spendYear'),tt('spendYearS'))}</div>
 <div class="fc_cols fc_mt"><section class="card outlined">${sh(tt('needsAttn'))}${att.length?`<div class="list fc_mini">${att.slice(0,7).map(row).join('')}</div>`:empty(tt('allClear'))}</section>
 <section class="card outlined">${sh(tt('backlogAge'))}${[tt('age1'),tt('age2'),tt('age3')].map((l,i)=>hbar(l,S2.buckets[i],mxB,String(S2.buckets[i]),i===2&&S2.buckets[2]?'bad':'')).join('')}<div class="divider"></div>${sh(tt('openByType'))}${Object.entries(S2.byT).sort((a,b)=>b[1]-a[1]).map(([k,n])=>hbar(tt('type_'+k),n,mxT,String(n))).join('')}</section></div>
 <div class="fc_cols fc_mt"><section class="card outlined">${sh(tt('createdClosed'))}<div class="fc_vbars fc_pair">${S2.months.map((m,i)=>`<div class="fc_vb"><div class="fc_vbt2"><i class="a" style="height:${S2.created[i]/mxM*100}%" title="${S2.created[i]}"></i><i class="b" style="height:${S2.closed[i]/mxM*100}%" title="${S2.closed[i]}"></i></div><b class="t-body-s">${esc(fMs(m))}</b><span class="t-body-s muted num">${S2.created[i]}/${S2.closed[i]}</span></div>`).join('')}</div><div class="fc_legend"><span><i class="open"></i>${et('createdL')}</span><span><i class="done"></i>${et('closed')}</span></div></section>
 <section class="card outlined">${sh(tt('topAssets'),'',tt('last12'))}<div class="list fc_mini">${S2.top.map(([id,o])=>{const a=asset(id);return row({icon:CAT_IC[a.cat],tone:o.n>=4?'hi':'md',sq:1,title:tx(a.name),sub:tt('repairsLine',{n:o.n,c:money(Math.round(o.c))}),act:'fc_asset',data:{id},trail:lifeTag(a)})}).join('')}</div></section></div>
 `}
function attention(){const A2=[];
 openWOs().filter(w=>w.pri==='high').forEach(w=>A2.push({icon:'priority_high',tone:'hi',title:tx(w.title),sub:`${code(w)} \u00b7 ${roomN(w.room)}`,act:'fc_wo',data:{id:w.id},trail:tag('bad',tt('urgent'))}));
 COMP.filter(c=>compState(c)==='over').forEach(c=>A2.push({icon:'gavel',tone:'hi',title:tx(c.title),sub:tt('cNext',{d:fDay(compNext(c))}),act:'fc_comp',data:{id:c.id},trail:tag('bad',tt('cs_over'))}));
 const nr=REQS.filter(r=>r.status==='new').length;if(nr)A2.push({icon:'inbox',tone:'ter',title:tt('attReq',{n:nr}),sub:tt('attReqS'),act:'fc_go',data:{sec:'req'},trail:tag('info',tt('review'))});
 VEND.filter(v=>coiState(v)==='exp').forEach(v=>A2.push({icon:'shield',tone:'md',title:tt('coiExpT',{n:v.name}),sub:tt('coiExpOn',{d:fDay(v.coi)}),act:'fc_ven',data:{id:v.id},trail:tag('warn',tt('coiExp'))}));
 const low=PARTS.filter(isLow);if(low.length)A2.push({icon:'inventory_2',tone:'md',title:tt('attLow',{n:low.length}),sub:low.slice(0,3).map(p=>tx(p.name)).join(MH.lang==='ar'?'\u060c ':', '),act:'fc_go',data:{sec:'inv'},trail:tag('warn',tt('lowTag'))});
 const pb=BK.filter(b=>b.status==='pending'&&dd(b.day)>=0).length;if(pb)A2.push({icon:'meeting_room',tone:'pri',title:tt('attBk',{n:pb}),sub:tt('attBkS'),act:'fc_goTab',data:{sec:'book',tab:'req'},trail:tag('info',tt('review'))});
  return A2}

/* ---------- guided flows (MH.wizard): one decision per step, review before saving, draft kept if closed ----------
   Campus setup: Limble / UpKeep "Locations" hierarchy (building > floor > room) created up front.
   New asset + PM plan: Limble "Add asset" \u2192 "Add PM", MaintainX asset + recurring work order.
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
const CAMPUS=[['prayer','prayer',1,0,'Main prayer hall','\u0627\u0644\u0645\u0635\u0644\u0649 \u0627\u0644\u0631\u0626\u064a\u0633\u064a'],['sisters','prayer',1,0,"Sisters' prayer area",'\u0645\u0635\u0644\u0649 \u0627\u0644\u0646\u0633\u0627\u0621'],['wuduM','wudu',1,0,'Wudu area (brothers)','\u0645\u0643\u0627\u0646 \u0627\u0644\u0648\u0636\u0648\u0621 (\u0627\u0644\u0631\u062c\u0627\u0644)'],['wuduW','wudu',1,0,'Wudu area (sisters)','\u0645\u0643\u0627\u0646 \u0627\u0644\u0648\u0636\u0648\u0621 (\u0627\u0644\u0646\u0633\u0627\u0621)'],['rest','rest',1,0,'Restrooms','\u062f\u0648\u0631\u0627\u062a \u0627\u0644\u0645\u064a\u0627\u0647'],['hall','hall',1,1,'Multipurpose hall','\u0627\u0644\u0642\u0627\u0639\u0629 \u0645\u062a\u0639\u062f\u062f\u0629 \u0627\u0644\u0623\u063a\u0631\u0627\u0636'],['class','class',1,1,'Classroom','\u0641\u0635\u0644 \u062f\u0631\u0627\u0633\u064a'],['kitchen','kitchen',0,0,'Kitchen','\u0627\u0644\u0645\u0637\u0628\u062e'],['office','office',1,0,'Office','\u0627\u0644\u0645\u0643\u062a\u0628'],['store','store',0,0,'Storage room','\u0627\u0644\u0645\u062e\u0632\u0646'],['mech','mech',0,0,'Mechanical room','\u063a\u0631\u0641\u0629 \u0627\u0644\u0645\u0639\u062f\u0627\u062a'],['park','park',0,0,'Parking lot','\u0645\u0648\u0642\u0641 \u0627\u0644\u0633\u064a\u0627\u0631\u0627\u062a']];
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
   render:(v,e)=>F({id:'fc_w_bname',label:tt('fName'),value:v.bname,err:e.bname,autofocus:true,help:BLDG.length?tt('hBldExisting',{n:BLDG.map(b=>b.n).join(MH.lang==='ar'?'\u060c ':', ')}):tt('hBuilding'),attrs:'maxlength="80" list="fc_w_blds" autocomplete="off"'})+`<datalist id="fc_w_blds">${BLDG.map(b=>`<option value="${esc(b.n)}">`).join('')}</datalist>`
    +F({id:'fc_w_floor',label:tt('floor'),value:v.floor,err:e.floor,help:tt('hFloor'),attrs:'maxlength="40" list="fc_w_floors" autocomplete="off"'})+`<datalist id="fc_w_floors">${[...new Set(ROOMS.map(r=>r.fl))].map(x=>`<option value="${esc(x)}">`).join('')}</datalist>`,
   read:()=>({bname:VL('fc_w_bname'),floor:VL('fc_w_floor')}),
   validate:v=>{const e={};if(!v.bname)e.bname=tt('eName');if(!v.floor)e.floor=tt('eFloor');return e},
   summary:v=>[[tt('fName'),esc(v.bname)+(campusBldg(v)?` <span class="muted">\u00b7 ${et('existingB')}</span>`:'')],[tt('floor'),esc(v.floor)]]},
  {id:'rooms',title:tt('wzRoomsStep'),sub:tt('wzRoomsSub'),
   render:(v,e)=>`<div class="fc_wpick" role="group" aria-label="${et('wzRoomsStep')}">${CAMPUS.map(x=>wzCheck(x[0],v.pick.includes(x[0]),campusName(x))).join('')}</div>${wzErr(e.pick)}`
    +r2(F({id:'fc_w_cap',kind:'number',label:tt('wzHallCap'),value:v.cap,err:e.cap,optional:true,help:tt('hHallCap'),attrs:'min="0" inputmode="numeric"'}),F({id:'fc_w_classes',kind:'number',label:tt('wzClasses'),value:v.classes,err:e.classes,attrs:'min="1" max="30" inputmode="numeric"'})),
   read:()=>({pick:[...document.querySelectorAll('#dlg [data-act="fc_wzTog"][aria-checked="true"]')].map(b=>b.dataset.k),cap:VL('fc_w_cap'),classes:VL('fc_w_classes')}),
   validate:v=>{const e={};if(!v.pick.length)e.pick=tt('ePickRoom');if(!intOk(v.cap))e.cap=tt('eNum');if(v.pick.includes('class')&&!(Number.isInteger(+v.classes)&&+v.classes>=1&&+v.classes<=30))e.classes=tt('eClasses');if(!e.pick&&!campusRooms(v).length)e.pick=tt('eAllExist');return e},
   summary:v=>{const rs=campusRooms(v);return[[tt('wzRoomsN',{n:rs.length}),esc(rs.map(r=>r.name).join(MH.lang==='ar'?'\u060c ':', '))],[tt('bookableL'),esc(rs.filter(r=>r.bookable).map(r=>r.name).join(MH.lang==='ar'?'\u060c ':', '))]]}}],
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
   summary:v=>[[tt('fTitle'),esc(v.title)],[tt('fDesc'),esc(v.desc)],[tt('fLoc'),v.room?esc(roomPath(v.room)):''],[tt('fAsset'),v.asset&&asset(v.asset)?esc(tx(asset(v.asset).name)+' \u00b7 '+asset(v.asset).tag):''],[tt('fType'),esc(tt('type_'+v.type))]]},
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
   summary:v=>[[tt('fEvent'),esc(v.title)],[tt('fOrg'),esc(v.org)+(v.contact?` \u00b7 <span dir="ltr">${esc(v.contact)}</span>`:'')],[tt('fPeople'),esc(v.ppl)],[tt('bkType'),esc(tt(v.type))]]},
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
    if(v.rep!=='week'&&ds.bad.length){const is=bkIssues(b),free=bkRooms().filter(id=>id!==v.room&&(!room(id).cap||room(id).cap>=n)&&!bkIssues({...b,room:id}).hard.length);e.room=is.hard.map(issueTxt).join(' ')+(free.length?' '+tt('freeRoomsT',{r:free.slice(0,3).map(roomN).join(MH.lang==='ar'?'\u060c ':', ')}):'')}
    else if(v.rep==='week'&&!ds.ok.length)e.until=tt('seriesAll');return e},
   summary:v=>{const b=bkFrom(v),ds=bkDates(v,b);return[[tt('fRoom'),esc(roomN(v.room))],[tt('fDate'),b?esc(fFull(b.day)):''],[tt('time'),b?`<span class="num">${esc(fM(b.s))}\u2013${esc(fM(b.e))}</span>`:''],[tt('repeat'),v.rep==='week'?esc(tt('nDates',{n:ds.ok.length,d:ds.ok.length?fDay(ds.ok[ds.ok.length-1]):''}))+(ds.bad.length?` <span class="muted">\u00b7 ${esc(tt('wzSkipped',{n:ds.bad.length}))}</span>`:''):esc(tt('rec_none'))]]}},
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
  openWoWizard({title:reqTitle(r),desc:[r.note,r.name&&(tt('reportedBy')+': '+r.name+(r.contact?' \u00b7 '+r.contact:''))].filter(Boolean).join('\n'),pri:r.urgent||r.issue==='unsafe'?'high':'med',room:r.room,asset:r.asset,team:r.issue==='dirty'?'jan':a&&a.cat==='av'?'av':'maint',rq:r.id})}
};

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
 fc_scanPick:()=>{if(!ASSETS.length){snack(tt('emAstT'),'info');return}openDlg(head(et('simScan'))+`<div class="dlg-body fc_dlgb"><p class="t-body-m muted">${et('pickSticker')}</p><div class="list">${ASSETS.map(a=>row({icon:'qr_code_2',tone:'ter',title:tx(a.name),sub:`${a.tag} \u00b7 ${roomN(a.room)}`,act:'fc_scan',data:{id:a.id}})).join('')}</div></div>`)},
 fc_sLoc:d=>{grabS();st.s.room=d.v;st.s.loc=roomN(d.v);st.s.item='';st.s.err.room=false;drawScan()},
 fc_sIss:d=>{grabS();st.s.issue=d.v;st.s.err.issue=false;drawScan()},
 fc_sUrg:()=>{grabS();st.s.urgent=!st.s.urgent;drawScan()},
 fc_sSend:async(d,el)=>{grabS();const s=st.s,a=asset(s.asset||s.item),loc=(a?roomN(a.room)!=='\u2014'?roomN(a.room):a.name:(s.loc||'').trim());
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
function buildI18n(){const W=window.MH_FC_I18N||{};const en={mod_facility:'Facility',mod_facility_d:'Work orders, maintenance, assets, rooms and compliance'},ar={mod_facility:'\u0627\u0644\u0645\u0631\u0627\u0641\u0642',mod_facility_d:'\u0623\u0648\u0627\u0645\u0631 \u0627\u0644\u0639\u0645\u0644 \u0648\u0627\u0644\u0635\u064a\u0627\u0646\u0629 \u0648\u0627\u0644\u0623\u0635\u0648\u0644 \u0648\u0627\u0644\u0642\u0627\u0639\u0627\u062a \u0648\u0627\u0644\u0627\u0645\u062a\u062b\u0627\u0644'};
 for(const k in W){en['fc_'+k]=W[k][0];ar['fc_'+k]=W[k][1]}FC_I18N={en,ar};return FC_I18N}
function homeHook(){if(!MH.org)return{};const l=ready();if(!l.data)return{};const open=openWOs(),urg=open.filter(w=>w.pri==='high');
 const att=attention().slice(0,4).map(a=>({icon:a.icon,tone:a.tone,title:a.title,sub:a.sub,tag:{tone:a.tone==='hi'?'bad':a.tone==='md'?'warn':'info',label:a.tone==='hi'?tt('urgent'):tt('review')},act:a.act,data:a.data}));
 const up=[...PMS.filter(p=>p.on&&dd(pmDue(p))>=0&&dd(pmDue(p))<=14).map(p=>({date:pmDue(p),title:tx(p.title),sub:tt('pmShort')+' \u00b7 '+roomN(p.room),act:'fc_pm',data:{id:p.id}})),...COMP.filter(c=>dd(compNext(c))>=0&&dd(compNext(c))<=30).map(c=>({date:compNext(c),title:tx(c.title),sub:tt('compliance')+' \u00b7 '+c.src,act:'fc_comp',data:{id:c.id}}))].sort((a,b)=>a.date-b.date).slice(0,4);
 return{tiles:[{icon:'home_repair_service',value:open.length,label:tt('tileOpen'),act:'fc_go',data:{sec:'wo'},alert:urg.length>0}],upcoming:up,attention:att}}
function search(q){if(!MH.org)return[];const l=ready();if(!l.data)return[];const R=[];
 WOS.forEach(w=>{if(match(q,w.title,code(w)))R.push({icon:'assignment',title:tx(w.title),sub:`${code(w)} \u00b7 ${tt('s_'+w.status)}`,act:'fc_wo',data:{id:w.id}})});
 ASSETS.forEach(a=>{if(match(q,a.name,a.tag))R.push({icon:CAT_IC[a.cat]||'inventory',title:tx(a.name),sub:`${a.tag} \u00b7 ${roomN(a.room)}`,act:'fc_asset',data:{id:a.id}})});
 ROOMS.forEach(r=>{if(match(q,r.n))R.push({icon:'meeting_room',title:r.n,sub:tt('roomSub',{c:r.cap||'\u2014'}),act:'fc_room',data:{id:r.id}})});
 PARTS.forEach(p=>{if(match(q,p.name))R.push({icon:'inventory_2',title:p.name,sub:tt('stockLine',{q:p.qty,u:p.u,a:p.min,b:p.max}),act:'fc_part',data:{id:p.id}})});
 VEND.forEach(x=>{if(match(q,x.name,x.trade))R.push({icon:'storefront',title:x.name,sub:x.trade,act:'fc_ven',data:{id:x.id}})});
 BK.forEach(b=>{if(b.status!=='declined'&&dd(b.day)>=0&&match(q,b.title))R.push({icon:'event',title:b.title,sub:`${roomN(b.room)} \u00b7 ${fDay(b.day)}`,act:'fc_bkO',data:{id:b.id}})});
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

const CSS=`
.fc_secs{margin:0 0 12px}.fc_secs .chip{gap:6px}.fc_rb{min-width:18px;height:18px;padding:0 5px;border-radius:9px;background:var(--primary);color:var(--on-primary);font-size:11px;font-weight:700;display:inline-grid;place-items:center;position:relative;z-index:1}
.fc_shell{display:block}.fc_rail{display:none}
@media(min-width:1200px){.fc_secs{display:none}.fc_shell{display:grid;grid-template-columns:208px minmax(0,1fr);gap:24px;align-items:start}
 .fc_rail{display:flex;flex-direction:column;gap:2px;position:sticky;top:76px}}
.fc_rg{font-size:12px;line-height:16px;font-weight:600;letter-spacing:.3px;color:var(--on-surface-variant);padding:14px 12px 6px}.fc_rg:first-child{padding-top:2px}
.fc_ri{display:flex;align-items:center;gap:12px;height:48px;border-radius:24px;border:0;background:none;padding:0 12px;font-size:14px;font-weight:500;color:var(--on-surface-variant);text-align:start;width:100%}
.fc_ri>*{position:relative;z-index:1}.fc_ri .ms{font-size:20px}.fc_ri.on{background:var(--secondary-container);color:var(--on-secondary-container);font-weight:700}.fc_ri.on .ms{font-variation-settings:'FILL' 1}
.fc_body{min-width:0}.fc_ttl{display:flex;flex-direction:column;gap:2px;margin:0 0 16px}
.fc_sub{margin:16px 0}.fc_sub .tab{flex:0 0 auto}
.fc_bar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:12px}
.fc_search{height:48px;flex:1 1 240px;max-width:440px;background:var(--surface-c)}
.fc_chips2{margin:4px 0 12px;flex-wrap:wrap;overflow:visible}.fc_top{margin-top:8px}
.fc_due{display:flex;align-items:center;gap:4px;color:var(--on-surface-variant);margin-top:2px;flex-wrap:wrap}.fc_due .ms{font-size:16px}
.fc_late,.fc_late .ms{color:var(--error)}
.fc_seg{height:auto;min-height:40px}.fc_seg button{flex:1;justify-content:center;padding:4px 6px;min-height:40px;font-size:13px;line-height:16px;white-space:normal;text-align:center;gap:4px}
.fc_lbl{margin:0 0 6px 4px}.fc_wot{margin:16px 0 8px}.fc_mt{margin-top:16px}.fc_mt8{margin-top:8px}
.fc_f .tf.err select,.fc_f .tf.err textarea{border:2px solid var(--error)}
@media(max-width:520px){.fc_r2{grid-template-columns:minmax(0,1fr)}}
.fc_errbox,.fc_warnbox,.fc_okbox,.fc_note{display:flex;gap:12px;align-items:flex-start;border-radius:12px;padding:12px 16px;margin:8px 0 12px}
.fc_errbox{background:var(--error-container);color:var(--on-error-container)}.fc_warnbox{background:var(--warn-container);color:var(--on-warn-container)}.fc_okbox{background:var(--tertiary-container);color:var(--on-tertiary-container)}.fc_note{background:var(--surface-c);color:var(--on-surface-variant)}
.fc_errbox .btn.text{padding:0;height:32px}
.fc_free{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:8px}.fc_free .chip{background:var(--surface-lowest);color:var(--on-surface)}
.fc_ferr{color:var(--error);font-size:12px;line-height:16px;margin:4px 4px 0}
.fc_ck{padding:0}.fc_ck .lbl{font-size:14px}
.fc_req{flex-wrap:wrap;align-items:flex-start}.fc_req .grow{flex:1 1 240px;min-width:0}.fc_reqbtn{margin-inline-start:auto;align-self:center;display:flex;gap:4px;align-items:center;flex-wrap:wrap}
.fc_dupl{display:flex;gap:4px;align-items:center;color:var(--on-warn-container);background:var(--warn-container);border-radius:6px;padding:2px 8px;margin-top:4px;width:fit-content}
.fc_plain{border:0;background:none;text-align:start;padding:4px;margin:-4px;border-radius:8px;color:inherit;display:block;width:100%}
.fc_plain>*{position:relative;z-index:1}
.fc_link{border:0;background:none;padding:0;color:var(--primary);font:inherit;text-align:start;text-decoration:underline;text-underline-offset:3px}
.fc_a{color:var(--primary)}
.fc_assign{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-top:12px}@media(max-width:600px){.fc_assign{grid-template-columns:minmax(0,1fr)}}
.fc_hrow{display:flex;align-items:center;gap:8px}.fc_hrow .btn{padding:0 8px}
.fc_phs{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.fc_ph{border:1px dashed var(--outline);border-radius:12px;background:none;min-height:96px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;color:var(--on-surface-variant);font-weight:600}
.fc_ph>*{position:relative;z-index:1}.fc_ph small{font-weight:400;font-size:12px}.fc_ph.on{border-style:solid;background:var(--surface-c);color:var(--on-surface)}.fc_ph.on .ms{font-size:32px;color:var(--primary)}
.fc_line{display:flex;gap:12px;align-items:center;min-height:48px;padding:6px 0;border-bottom:1px solid var(--outline-variant)}.fc_line .grow{flex:1;min-width:0}
.fc_inl{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:8px}.fc_inl .tf input,.fc_inl .tf select{height:48px;padding:12px}.fc_inl .tf input:focus,.fc_inl .tf select:focus{padding:11px}.fc_inl .tf .trail{top:12px}
.fc_num{width:110px;flex:none}.fc_sm{flex:1 1 150px;min-width:0}.fc_grow{flex:1 1 200px;min-width:0}
.fc_sign{display:flex;gap:12px;align-items:flex-start;border-radius:12px;background:var(--primary-container);color:var(--on-primary-container);padding:12px 16px;margin-top:12px}
.fc_log{display:grid;gap:12px;margin:8px 0 16px}.fc_lg{display:flex;gap:12px;align-items:flex-start}.fc_smic{width:32px;height:32px}.fc_smic .ms{font-size:18px}
.fc_cmt{display:grid;gap:8px;justify-items:end}.fc_cmt .tf{width:100%}.fc_cmt textarea{height:72px}
.fc_loading{display:flex;gap:12px;align-items:center;padding:24px;color:var(--on-surface-variant)}
.fc_spin{width:24px;height:24px;border-radius:50%;border:3px solid var(--surface-highest);border-top-color:var(--primary);animation:fc_sp 1s linear infinite;flex:none}@keyframes fc_sp{to{transform:rotate(360deg)}}
.fc_ol{margin:8px 0 0;padding-inline-start:20px;display:grid;gap:4px}
.fc_portal{display:flex;gap:16px;align-items:center;flex-wrap:wrap;background:var(--surface-c);border-radius:12px;margin-bottom:8px}.fc_portal .grow{flex:1 1 260px}.fc_qrs .qr{padding:8px}
.fc_radio{cursor:pointer}.fc_radio input{width:20px;height:20px;accent-color:var(--primary);flex:none;position:relative;z-index:1}
.fc_pub .scanned{margin-bottom:8px}.fc_bl{margin:8px 0 4px}
.fc_brand{display:flex;gap:12px;align-items:center;margin-bottom:16px}.fc_brand>.ms{width:40px;height:40px;border-radius:12px;background:var(--primary);color:var(--on-primary);display:grid;place-items:center;font-size:22px}
.fc_q{margin:16px 0 8px}.fc_wrap{flex-wrap:wrap;overflow:visible}
.fc_issues{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:8px}
.fc_iss{border:1px solid var(--outline-variant);background:none;border-radius:16px;padding:12px 6px;display:flex;flex-direction:column;align-items:center;gap:6px;font-size:13px;font-weight:600;color:var(--on-surface);text-align:center}
.fc_iss>*{position:relative;z-index:1}.fc_iss.on{background:var(--secondary-container);color:var(--on-secondary-container);border-color:transparent}
.fc_kpi{gap:4px}.fc_kpi.alert .v{color:var(--error)}.fc_kpis3{grid-template-columns:repeat(3,minmax(0,1fr))}
@media(max-width:520px){.fc_kpis3{grid-template-columns:repeat(2,minmax(0,1fr))}.fc_kpi .v{font-size:24px;line-height:30px}}
.fc_jobs{display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr))}
.fc_job{display:flex;flex-direction:column;gap:8px}.fc_job.run{border-color:var(--primary);box-shadow:inset 0 0 0 1px var(--primary)}
.fc_jobh{display:flex;justify-content:space-between;align-items:center;margin-bottom:4px}.fc_jobb .btn{flex:1 1 130px}.fc_tmr{color:var(--primary);font-weight:600}
.fc_as{max-width:360px;flex:1 1 260px}
.fc_mbar{display:grid;gap:4px;margin-top:4px;max-width:360px}
.fc_daybar{display:flex;align-items:center;gap:4px;margin:4px 0 8px}.fc_daybar .grow{flex:1;min-width:0;padding-inline-start:4px}
.fc_cal7{border:1px solid var(--outline-variant);border-radius:12px;overflow:hidden;background:var(--panel)}
.fc_wd,.fc_mg{display:grid;grid-template-columns:repeat(7,minmax(0,1fr))}.fc_wd span{padding:8px 6px;font-size:12px;font-weight:600;color:var(--on-surface-variant);text-align:center;border-bottom:1px solid var(--outline-variant)}
.fc_md{min-height:96px;border-inline-end:1px solid var(--surface-highest);border-bottom:1px solid var(--surface-highest);padding:4px;display:flex;flex-direction:column;gap:2px;min-width:0}.fc_md.off{background:var(--surface-low)}.fc_md.has{cursor:pointer;border-radius:0}.fc_md b{font-size:12px}.fc_md.today b{background:var(--primary);color:var(--on-primary);border-radius:10px;padding:0 6px;width:fit-content}
.fc_ev{display:block;border-radius:6px;background:var(--surface-highest);color:var(--on-surface);font-size:11px;line-height:15px;padding:2px 4px;text-align:start;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;width:100%}
.fc_ev.open{background:var(--primary-container);color:var(--on-primary-container)}.fc_ev.done{background:var(--tertiary-container);color:var(--on-tertiary-container)}.fc_ev.late{background:var(--error-container);color:var(--on-error-container)}.fc_ev.proj{background:none;border:1px dashed var(--outline)}
@media(max-width:599.98px){.fc_md{min-height:64px;padding:2px}.fc_ev{font-size:0;height:6px;padding:0}}
.fc_legend{display:flex;gap:16px;flex-wrap:wrap;margin-top:8px;font-size:12px;color:var(--on-surface-variant)}.fc_legend span{display:flex;align-items:center;gap:6px}
.fc_legend i{width:12px;height:12px;border-radius:3px;background:var(--surface-highest);display:inline-block}.fc_legend i.open{background:var(--primary-container)}.fc_legend i.done{background:var(--tertiary-container)}.fc_legend i.late{background:var(--error-container)}.fc_legend i.proj,.fc_legend i.pend{background:none;border:1px dashed var(--outline)}.fc_legend i.rent{background:var(--secondary-container)}.fc_legend i.buf{background:repeating-linear-gradient(45deg,var(--surface-highest) 0 3px,transparent 3px 6px)}.fc_legend i.ram{background:var(--tertiary)}
.fc_tree{padding:8px}.fc_node .fc_kids{padding-inline-start:20px;border-inline-start:1px solid var(--outline-variant);margin-inline-start:20px}
.fc_nh,.fc_leaf{display:flex;align-items:center;gap:8px;width:100%;min-height:48px;border:0;background:none;border-radius:8px;padding:8px;color:var(--on-surface);text-align:start;font-size:14px}.fc_nh>*,.fc_leaf>*{position:relative;z-index:1}.fc_nh .grow,.fc_leaf .grow{flex:1;min-width:0}
.fc_nh{font-weight:600}.fc_leaf .ms,.fc_nh .ms{color:var(--on-surface-variant);font-size:20px}
.fc_vbars{display:flex;gap:12px;align-items:flex-end;height:180px;padding-top:8px}.fc_vb{flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;height:100%;min-width:0}
.fc_vbt,.fc_vbt2{flex:1;width:100%;max-width:64px;display:flex;align-items:flex-end;gap:3px}.fc_vbt i{display:block;width:100%;background:var(--primary);border-radius:6px 6px 0 0;min-height:2px}
.fc_vbt2 i{display:block;flex:1;border-radius:4px 4px 0 0;min-height:2px}.fc_vbt2 .a{background:var(--primary-container)}.fc_vbt2 .b{background:var(--tertiary)}
.fc_qrbox{display:flex;gap:16px;align-items:center;flex-wrap:wrap;padding:8px 0 12px}.fc_qrbox>div:last-child{flex:1 1 180px}
.fc_docs{display:flex;flex-wrap:wrap;gap:8px}.fc_doc{display:flex;align-items:center;gap:8px;min-height:48px;border:1px solid var(--outline-variant);background:var(--surface-lowest);border-radius:8px;padding:8px 12px;font-size:13px;font-weight:600;color:var(--on-surface)}.fc_doc>*{position:relative;z-index:1}.fc_doc .ms{color:var(--error)}
.fc_locg{display:grid;gap:16px;margin-top:8px}@media(min-width:1000px){.fc_locg{grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);align-items:start}}
.fc_planw{padding:8px}.fc_plan{width:100%;height:auto;display:block}
.fc_rm{cursor:pointer}.fc_rm rect{fill:var(--surface-c);stroke:var(--outline-variant);stroke-width:2;transition:fill .15s}.fc_rm:hover rect{fill:var(--surface-high)}
.fc_rm.has rect{fill:var(--error-container)}.fc_rm.on rect{fill:var(--primary-container);stroke:var(--primary);stroke-width:3}
.fc_rl{font-family:var(--font);font-size:15px;line-height:19px;color:var(--on-surface);display:flex;flex-direction:column;gap:2px;height:100%;overflow:hidden}.fc_rl b{font-weight:700}.fc_rl span{font-size:13px;color:var(--on-surface-variant)}
.fc_rl em{font-style:normal;font-weight:700;font-size:13px;color:var(--on-error-container);display:flex;align-items:center;gap:2px}.fc_rl em .ms{font-size:15px}
.fc_hint2{display:flex;gap:12px;align-items:center;color:var(--on-surface-variant)}
.fc_rp{display:grid;gap:6px}.fc_rp .section-h{margin:12px 0 4px}
.fc_tablew{overflow-x:auto;border:1px solid var(--outline-variant);border-radius:12px;background:var(--panel)}
.fc_table{width:100%;border-collapse:collapse;font-size:14px}.fc_table th{text-align:start;font-size:12px;font-weight:600;color:var(--on-surface-variant);padding:10px 12px;border-bottom:1px solid var(--outline-variant);white-space:nowrap}
.fc_table td{height:48px;padding:12px;border-bottom:1px solid var(--surface-highest);vertical-align:top}.fc_table tr:last-child td{border-bottom:0}.fc_table th.num,.fc_table td.num{text-align:end}.fc_table tr[data-act]{cursor:pointer}.fc_table tr[data-act]:hover td{background:color-mix(in srgb,var(--on-surface) 8%,transparent)}.fc_table tr[data-act]:focus-visible td{background:color-mix(in srgb,var(--on-surface) 10%,transparent)}.fc_table tr[data-act]:active td{background:color-mix(in srgb,var(--on-surface) 12%,transparent)}
.fc_alert{display:flex;gap:16px;align-items:center;flex-wrap:wrap;border-radius:12px;background:var(--warn-container);color:var(--on-warn-container);padding:16px;margin-bottom:8px}.fc_alert .grow{flex:1 1 220px}
.fc_locq{display:flex;gap:12px;flex-wrap:wrap;font-size:12px;color:var(--on-surface-variant)}.fc_sbar{margin-top:6px;max-width:220px}
.fc_cartrow{display:flex;gap:8px;align-items:center;padding:8px 0;border-bottom:1px solid var(--outline-variant)}.fc_cartrow .grow{flex:1;min-width:0}
.fc_qtyf{width:96px;flex:none}.fc_qtyf input{height:48px;padding:12px}.fc_qtyf input:focus{padding:11px}
.fc_steps{display:flex;gap:8px;margin:4px 0 12px;flex-wrap:wrap}.fc_step{display:flex;align-items:center;gap:6px;font-size:13px;font-weight:600;color:var(--on-surface-variant)}
.fc_step span{width:24px;height:24px;border-radius:50%;display:grid;place-items:center;background:var(--surface-highest);font-size:12px}.fc_step.on{color:var(--on-surface)}.fc_step.on span{background:var(--primary);color:var(--on-primary)}.fc_step+.fc_step::before{content:"";width:12px;height:1px;background:var(--outline)}
.fc_tags{display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end;max-width:180px}
.fc_hint{margin:0 0 8px}.fc_wraptag{white-space:normal;height:auto;min-height:24px;padding:2px 8px;margin-top:4px}
.fc_calw{overflow-x:auto;border:1px solid var(--outline-variant);border-radius:12px;background:var(--panel)}
.fc_calin{min-width:calc(64px + var(--fc-n)*120px)}
.fc_ch,.fc_cb{display:grid;grid-template-columns:64px repeat(var(--fc-n),minmax(120px,1fr))}
.fc_ch{border-bottom:1px solid var(--outline-variant)}.fc_ch>div{padding:8px;border-inline-start:1px solid var(--outline-variant);min-width:0}
.fc_cb{position:relative}.fc_times{position:relative}.fc_times span{position:absolute;inset-inline-end:6px;font-size:11px;color:var(--on-surface-variant);line-height:14px;white-space:nowrap}
.fc_col{position:relative;border-inline-start:1px solid var(--outline-variant)}
.fc_slot{display:block;width:100%;height:${HP}px;border:0;border-top:1px solid var(--surface-highest);background:none;cursor:pointer;padding:0}.fc_slot:hover{background:var(--surface-low)}
.fc_buf{position:absolute;inset-inline:2px;border-radius:8px;background:repeating-linear-gradient(45deg,var(--surface-highest) 0 4px,transparent 4px 8px);pointer-events:none;z-index:1}
.fc_bk{position:absolute;inset-inline:3px;z-index:2;border:0;border-radius:8px;background:var(--primary-container);color:var(--on-primary-container);padding:3px 6px;text-align:start;display:flex;flex-direction:column;overflow:hidden;font-size:12px;line-height:15px}
.fc_bk b{font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:flex;gap:2px;align-items:center}.fc_bk b .ms{font-size:14px}.fc_bk span{opacity:.85}
.fc_bk.rent{background:var(--secondary-container);color:var(--on-secondary-container)}.fc_bk.pend{background:var(--surface-lowest);color:var(--on-surface);border:2px dashed var(--outline)}.fc_bk.half{inset-inline-start:50%;z-index:3}
.fc_iq{position:absolute;inset-inline:64px 0;border-top:1px dashed var(--tertiary);pointer-events:none;z-index:4}
.fc_iq span{position:absolute;inset-inline-end:4px;top:-9px;font-size:10px;line-height:14px;font-weight:700;background:var(--tertiary-container);color:var(--on-tertiary-container);border-radius:4px;padding:0 4px}
.fc_jband{position:absolute;inset-inline:64px 0;background:color-mix(in srgb,var(--tertiary) 10%,transparent);pointer-events:none;z-index:0}.fc_jband span{position:absolute;inset-inline-start:6px;top:2px;font-size:11px;font-weight:700;color:var(--tertiary)}
.fc_prog{display:flex;gap:16px;align-items:center;flex-wrap:wrap;margin:12px 0 16px}.fc_prog .grow{flex:1 1 240px}
.fc_cgrid{display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr))}
.fc_area{display:flex;flex-direction:column;gap:2px}.fc_areaBtn{align-self:flex-start;margin-top:4px}
.fc_hb{margin:10px 0}.fc_hbl{display:flex;justify-content:space-between;gap:12px;font-size:14px;margin-bottom:4px}.fc_hbl span:first-child{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fc_cols{display:grid;gap:16px}@media(min-width:900px){.fc_cols{grid-template-columns:minmax(0,1fr) minmax(0,1fr);align-items:start}}
.fc_comp{flex-wrap:wrap;align-items:flex-start}.fc_comp .grow{flex:1 1 240px;min-width:0}
.fc_compr{display:flex;flex-direction:column;gap:6px;align-items:flex-end;margin-inline-start:auto;max-width:260px}
@media(max-width:520px){.fc_compr{align-items:flex-start;margin-inline-start:56px;max-width:none}}
.fc_src{display:inline-flex;align-items:center;gap:4px;font-size:12px;line-height:16px;color:var(--primary);text-align:end}.fc_src .ms{font-size:14px}
.fc_verify{display:flex;gap:4px;align-items:center;color:var(--on-warn-container);background:var(--warn-container);border-radius:6px;padding:2px 8px;margin-top:4px;width:fit-content}
.fc_kb{display:flex;gap:4px;align-items:center}@media(max-width:520px){.li:has(.fc_kb){flex-wrap:wrap}.li .fc_kb{margin-inline-start:56px}}
.fc_useg{display:flex;width:fit-content;max-width:100%}.fc_useg button .ms{font-size:18px}
.fc_chartw{overflow:hidden}.fc_chart{width:100%;height:auto;display:block}.fc_chart rect{fill:var(--primary-container)}.fc_chart rect.ram{fill:var(--tertiary)}.fc_chart rect.cur{fill:var(--primary)}.fc_chart text{font-size:11px;fill:var(--on-surface-variant);font-family:var(--font)}.fc_gl{stroke:var(--surface-highest);stroke-width:1}
.fc_phase{list-style:none;margin:8px 0 0;padding:0;display:grid;gap:4px}.fc_phase li{display:flex;gap:8px;align-items:center;font-size:14px}.fc_phase li.done{color:var(--on-surface-variant)}.fc_phase li.done .ms{color:var(--tertiary)}.fc_phase li.active{font-weight:700}.fc_phase li.active .ms{color:var(--primary)}
.fc_sh{margin-top:4px}.fc_ttl h2,.fc_sh h3{margin:0}.fc_body,.fc_dlgb{font-variant-numeric:tabular-nums}
`;

/* wave 3: guided flows, selection and bulk bar, files and workflow cards inside Facility dialogs */
const CSS_W=`
.fc_wpick{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:2px 12px}
.fc_wsw{padding:4px 0}.fc_wproc{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px}.fc_wproc>.t-body-s{flex-basis:100%}
.fc_wph{display:grid;gap:8px;padding:12px;border:1px dashed var(--outline-variant);border-radius:12px}.fc_wph .btn-row{flex-wrap:wrap}
.fc_ell{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.fc_wfee{margin:0 0 12px;gap:12px}
.fc_selw{display:flex;align-items:center;gap:0;min-width:0}.fc_selw>.li{flex:1;min-width:0}
.fc_cbb{flex:none;width:48px;height:48px;display:grid;place-items:center;border:0;background:none;border-radius:24px;color:inherit;padding:0}
.fc_bulk{position:sticky;top:64px;z-index:2;display:flex;align-items:center;flex-wrap:wrap;gap:4px 8px;padding:4px 8px;margin:0 0 8px;border-radius:12px;background:var(--secondary-container);color:var(--on-secondary-container)}
.fc_bulk .btn.text{color:inherit}
#dlg .fl-card,#dlg .wf-rec{margin:12px 0 4px}
.fc_wfbox:empty{display:none}
/* the phone scanner is a full-screen layer under dialogs: hide a dialog that holds a Facility file picker while it is open */
body.fl-scan-on #dlg:has(.fl-card,.fc_wph){visibility:hidden}
body.fl-scan-on:has(#dlg .fl-card,#dlg .fc_wph) #scrim{visibility:hidden}
@media(max-width:599.98px){.fc_wpick{grid-template-columns:1fr}.fc_bulk{top:56px}.fc_bulk .btn.has-icon{padding:0 10px}}
`;

loadParts();
})();
