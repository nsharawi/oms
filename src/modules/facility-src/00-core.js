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
const roomN=id=>room(id)?room(id).n:'—';
const floorOf=r=>FLOORS.find(f=>f.id===r.f)||{id:r.f,b:r.b,n:r.fl};
const bldgOf=r=>BLDG.find(b=>b.id===r.b)||{id:r.b,n:'—'};
const roomPath=id=>{const r=room(id);if(!r)return'—';return`${bldgOf(r).n} › ${r.fl} › ${r.n}`};
const asset=id=>ASSETS.find(a=>a.id===id);
const vend=id=>VEND.find(v=>v.id===id);
const part=id=>PARTS.find(p=>p.id===id);
const whoN=x=>x||'—';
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
const assetOpts=()=>[['',tt('none')],...ASSETS.map(a=>[a.id,`${tx(a.name)} · ${a.tag}`])];
const whoOpts=(blank=true)=>[...(blank?[['',tt('unassigned')]]:[]),...people().map(p=>[p,p])];
const peopleDL=()=>`<datalist id="fc_people">${people().map(p=>`<option value="${esc(p)}">`).join('')}</datalist>`;
const whoInp=k=>inp(k,'text','list="fc_people" maxlength="80" autocomplete="off"')+peopleDL();
const venOpts=()=>[['',tt('none')],...VEND.map(v=>[v.id,v.name])];
const teamOpts=()=>TEAMS.map(k=>[k,tt('team_'+k)]);
const priSeg=()=>segF('pri',tt('fPri'),[['low',tt('p_low')],['med',tt('p_med')],['high',tt('p_high')]]);
const stepsOf=s=>String(s||'').split('\n').map(x=>x.trim()).filter(Boolean);
const okEmail=s=>/^\S+@\S+\.\S+$/.test(s),okPhone=s=>String(s).replace(/\D/g,'').length>=7;
