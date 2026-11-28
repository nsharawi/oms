/* Vendors and purchasing: organization-wide vendor directory (contacts, W-9 status, insurance certificates, contracts,
   ratings) and procure-to-receive (purchase request → approval → purchase order → receiving → closed), with spend by
   vendor and category. Real data on SQL Connect (dataconnect/connector/vendors.gql). Accounts payable is Finance's. */
(function(){
const {register,t,esc,ms,deptHead,openDlg,closeDlg,head,snack,render,go,fDay,dataAttrs,kv}=MH;
const DAYMS=864e5;
const sod=d=>new Date(d.getFullYear(),d.getMonth(),d.getDate());
const today=()=>sod(new Date());
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const pISO=s=>{const m=/^(\d{4})-(\d\d)-(\d\d)/.exec(s||'');return m?new Date(+m[1],m[2]-1,+m[3]):null};
const addD=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
const fm=c=>(c<0?'-':'')+'$'+(Math.abs(c)/100).toLocaleString('en-US',{minimumFractionDigits:c%100?2:0,maximumFractionDigits:2});
const pc=s=>{const x=String(s??'').replace(/[$,\s]/g,'');if(!/^\d+(\.\d{1,2})?$/.test(x))return NaN;return Math.round(parseFloat(x)*100)};
const c2s=c=>c==null?'':(c%100?(c/100).toFixed(2):String(c/100));
const P=MH.P,L=MH.L;
const DEF={quote:500000,mgr:100000,dual:1000000,prefix:'PO-',start:1001,saved:false};

/* ---------- reference lists (labels only) ---------- */
const CAT={facilities:['handyman',P('Facilities and maintenance','المرافق والصيانة')],cleaning:['cleaning_services',P('Cleaning and janitorial','النظافة')],food:['restaurant',P('Food and catering','الطعام والتموين')],
 av:['speaker',P('Audio and video','الصوت والصورة')],it:['computer',P('Computers and internet','الحاسوب والإنترنت')],printing:['print',P('Printing and signs','الطباعة واللافتات')],office:['inventory_2',P('Office supplies','اللوازم المكتبية')],
 security:['shield',P('Security','الأمن')],construction:['construction',P('Construction and roofing','البناء والأسقف')],landscaping:['yard',P('Landscaping','تنسيق الحدائق')],professional:['work',P('Professional services','الخدمات المهنية')],
 events:['celebration',P('Events and rentals','الفعاليات والتأجير')],education:['school',P('Books and education','الكتب والتعليم')],transport:['directions_bus',P('Transport','النقل')],utilities:['bolt',P('Utilities','المرافق العامة')],other:['category',P('Other','أخرى')]};
const KIND={gl:P('General liability','المسؤولية العامة'),auto:P('Auto liability','مسؤولية المركبات'),wc:P("Workers' compensation",'تعويض العمال'),professional:P('Professional liability','المسؤولية المهنية'),umbrella:P('Umbrella or excess','التغطية الإضافية'),property:P('Property','الممتلكات'),other:P('Other','أخرى')};
const catIc=k=>(CAT[k]||CAT.other)[0];
const catN=k=>L((CAT[k]||CAT.other)[1]);

/* ---------- state and data ---------- */
const st=MH.state.vendors={tab:'dir',page:'main',id:null,q:'',dchip:'all',rchip:null,ochip:'open',kchip:'active',sper:'year',sgrp:'vendor',f:{},redraw:null,pick:[],last:{}};
let cache=null;
/* files picked inside a wizard, by "<wizard>:<slot>": kept in memory only until the wizard finishes (never in the draft) */
const FILES={};
MH.onOrgChange(()=>{Object.assign(st,{tab:'dir',page:'main',id:null,q:'',dchip:'all',rchip:null,ochip:'open',kchip:'active',f:{},redraw:null,pick:[],last:{}});cache=null;for(const k in FILES)delete FILES[k]});
const canE=()=>MH.can('vendors','edit');
const canM=()=>MH.can('vendors','manage');
const me=()=>(MH.user&&MH.user.uid)||'';
const LD=()=>MH.loader('vendors.data',()=>MH.db.q('VnData',{}));
const EMPTY={s:DEF,vendors:[],contacts:[],ins:[],cons:[],reqs:[],orders:[],reviews:[]};
let M=EMPTY;
function sync(){const l=LD();if(!l.data){M=EMPTY;return null}if(cache&&cache.d===l.data){M=cache.m;return M}
 const d=l.data,m={};const s0=d.vnSettings[0];
 m.s=s0?{quote:s0.quoteCents,mgr:s0.managerCents,dual:s0.dualCents,prefix:s0.poPrefix,start:s0.poStart,saved:true}:DEF;
 m.vendors=d.vnVendors.map(v=>({id:v.id,name:v.name,cat:v.category,status:v.status,web:v.website||'',ph:v.phone||'',email:v.email||'',addr:v.address||'',notes:v.notes||'',block:v.blockReason||'',w9:v.w9Status,w9On:pISO(v.w9On)}));
 m.contacts=d.vnContacts.map(c=>({id:c.id,v:c.vendor.id,name:c.name,role:c.role||'',email:c.email||'',ph:c.phone||'',pri:!!c.isPrimary}));
 m.ins=d.vnInsurances.map(i=>({id:i.id,v:i.vendor.id,kind:i.kind,insurer:i.insurer,limits:i.limits||'',start:pISO(i.startsOn),exp:pISO(i.expiresOn),ai:!!i.additionalInsured}));
 m.cons=d.vnContracts.map(k=>({id:k.id,v:k.vendor.id,title:k.title,start:pISO(k.startsOn),end:pISO(k.endsOn),auto:!!k.autoRenew,months:k.renewMonths,notice:k.noticeDays,value:k.valueCents,status:k.status,notes:k.notes||''}));
 const lines={},quotes={},apps={};
 d.vnRequestLines.forEach(x=>(lines[x.request.id]=lines[x.request.id]||[]).push({id:x.id,desc:x.description,qty:x.qty,unit:x.unitCents,cents:x.lineCents,got:x.receivedQty}));
 d.vnQuotes.forEach(x=>(quotes[x.request.id]=quotes[x.request.id]||[]).push({id:x.id,v:x.vendor.id,amt:x.amountCents,valid:pISO(x.validUntil),notes:x.notes||'',chosen:!!x.chosen}));
 d.vnApprovals.forEach(x=>(apps[x.request.id]=apps[x.request.id]||[]).push({id:x.id,round:x.round,dec:x.decision,note:x.note||'',uid:x.approverUid,email:x.approverEmail||'',at:new Date(x.createdAt)}));
 m.reqs=d.vnRequests.map(r=>({id:r.id,no:r.number,title:r.title,cat:r.category,v:r.vendor?r.vendor.id:'',need:pISO(r.neededBy),why:r.justification||'',status:r.status,total:r.totalCents,qty:r.qtyTotal,
  nq:r.quoteCount,chosen:r.quoteChosen,chosenAmt:r.chosenCents,reason:r.chooseReason||'',qNeeded:r.quotesNeeded,sole:r.soleSource||'',level:r.approverLevel,needN:r.approvalsNeeded,gotN:r.approvalsCount,round:r.round,
  by:r.createdBy,byEmail:r.requesterEmail||'',sub:r.submittedAt?new Date(r.submittedAt):null,at:new Date(r.createdAt),lines:lines[r.id]||[],quotes:quotes[r.id]||[],apps:apps[r.id]||[]}));
 const rc={};d.vnReceipts.forEach(x=>(rc[x.po.id]=rc[x.po.id]||[]).push({id:x.id,line:x.line.id,qty:x.qty,on:pISO(x.receivedOn),note:x.note||'',by:x.receivedByEmail||''}));
 m.orders=d.vnOrders.map(o=>({id:o.id,no:o.number,title:o.title,status:o.status,total:o.totalCents,qo:o.qtyOrdered,qr:o.qtyReceived,exp:pISO(o.expectedOn),ship:o.shipTo||'',notes:o.notes||'',sent:o.sentAt?new Date(o.sentAt):null,
  closed:o.closedAt?new Date(o.closedAt):null,closeNote:o.closeNote||'',at:new Date(o.createdAt),r:o.request.id,v:o.vendor.id,rcpts:rc[o.id]||[]}));
 m.reviews=d.vnReviews.map(x=>({id:x.id,v:x.vendor.id,o:x.po.id,rating:x.rating,onTime:!!x.onTime,note:x.note||'',by:x.reviewerEmail||'',at:new Date(x.createdAt)}));
 cache={d:l.data,m};M=m;return m}

/* ---------- derived data ---------- */
const ven=id=>M.vendors.find(v=>v.id===id);
const req=id=>M.reqs.find(r=>r.id===id);
const ord=id=>M.orders.find(o=>o.id===id);
const vName=id=>(ven(id)||{name:''}).name;
const poNo=o=>(M.s.prefix||'')+o.no;
const reqNo=r=>'#'+r.no;
const orderOf=r=>M.orders.find(o=>o.r===r.id);
const contactsOf=v=>M.contacts.filter(c=>c.v===v).sort((a,b)=>b.pri-a.pri);
const insOf=v=>M.ins.filter(i=>i.v===v);
const consOf=v=>M.cons.filter(k=>k.v===v);
const ordersOf=v=>M.orders.filter(o=>o.v===v);
const reviewsOf=v=>M.reviews.filter(x=>x.v===v);
const avgRating=v=>{const r=reviewsOf(v);return r.length?r.reduce((a,x)=>a+x.rating,0)/r.length:0};
const daysTo=d=>Math.round((sod(d)-today())/DAYMS);
/* insurance: the newest certificate of each kind decides */
function coiState(v){const by={};insOf(v).forEach(i=>{if(!by[i.kind]||i.exp>by[i.kind].exp)by[i.kind]=i});const cur=Object.values(by);
 if(!cur.length)return{s:'none',d:null};const exp=cur.filter(i=>i.exp<today());if(exp.length)return{s:'expired',d:exp[0].exp};
 const soon=cur.filter(i=>daysTo(i.exp)<=30).sort((a,b)=>a.exp-b.exp);if(soon.length)return{s:'expiring',d:soon[0].exp};return{s:'ok',d:null}}
const insTag=i=>{const n=daysTo(i.exp);if(n<0)return`<span class="tag bad">${ms('gpp_bad')}${t('vn_expired_on',{d:fDay(i.exp)})}</span>`;
 if(n<=30)return`<span class="tag warn">${ms('schedule')}${t('vn_expires_on',{d:fDay(i.exp)})}</span>`;return`<span class="tag ok">${ms('verified_user')}${t('vn_valid_to',{d:fDay(i.exp)})}</span>`};
const noticeOn=k=>k.end?addD(k.end,-k.notice):null;
function conState(k){if(k.status==='ended')return'ended';if(!k.end)return'open';const n=daysTo(k.end);if(n<0)return'lapsed';
 if(k.auto){const nd=daysTo(noticeOn(k));return nd<=30?'notice':'active'}return n<=30?'ending':'active'}
const conTag=k=>{const s=conState(k);const m={ended:['neutral','event_busy',t('vn_k_ended')],open:['info','all_inclusive',t('vn_k_open')],lapsed:['bad','error',t('vn_k_lapsed')],
 notice:['warn','notifications_active',daysTo(noticeOn(k))<0?t('vn_k_notice_past'):t('vn_k_notice',{d:fDay(noticeOn(k))})],ending:['warn','schedule',t('vn_k_ending',{d:fDay(k.end)})],active:['ok','check_circle',k.auto?t('vn_k_auto'):t('vn_k_active')]}[s];
 return`<span class="tag ${m[0]}">${ms(m[1])}${esc(m[2])}</span>`};
const w9Ok=v=>v&&(v.w9==='received'||v.w9==='notneeded');
const rulesOf=total=>({quotes:total>M.s.quote,mgr:total>M.s.mgr,dual:total>M.s.dual});
const curApps=r=>r.apps.filter(a=>a.round===r.round);
function canDecide(r){if(r.status!=='pending'||r.by===me())return false;if(curApps(r).some(a=>a.uid===me()))return false;return r.level==='manage'?canM():canE()}
const quoteOk=r=>!rulesOf(r.total).quotes||(r.chosen&&r.nq>=3);
const openOrd=o=>o.status==='issued'||o.status==='partial';
const late=o=>openOrd(o)&&o.exp&&o.exp<today();
const yearStart=()=>new Date(new Date().getFullYear(),0,1);
const inPer=(d,p)=>p==='all'||(p==='year'?d>=yearStart():d>=addD(today(),-365));
const spendOrders=p=>M.orders.filter(o=>o.status!=='cancelled'&&inPer(o.at,p));
const todo=()=>M.reqs.filter(canDecide);

/* ---------- small UI pieces ---------- */
const H1=x=>`<span role="heading" aria-level="1">${x}</span>`;
const H2=k=>`<h2 class="t-title-m vn_h">${t(k)}</h2>`;
const wfCard=(entity,id,label)=>{const h=MH.workflowCard({module:'vendors',entity,entityId:id,entityLabel:label});return h?`<div class="vn_wf">${h}</div>`:''};
const IB=(act,ic,lbl,data)=>`<button class="icon-btn st" data-act="${act}" ${dataAttrs(data||{})} aria-label="${esc(lbl)}" title="${esc(lbl)}">${ms(ic)}</button>`;
const BTN=(act,ic,lk,data,cls='filled')=>`<button class="btn ${cls} has-icon st" data-act="${act}" ${dataAttrs(data||{})}>${ms(ic)}${t(lk)}</button>`;
const CHIPS=(cur,keys,act,pre,cnt={})=>`<div class="chips vn_chips" role="group">${keys.map(k=>`<button class="chip st ${cur===k?'on':''}" data-act="${act}" data-v="${k}" aria-pressed="${cur===k}">${cur===k?ms('check'):''}${t(pre+k)}${cnt[k]?` <span class="num">(${cnt[k]})</span>`:''}</button>`).join('')}</div>`;
const SEG=(cur,keys,act,pre)=>`<div class="seg">${keys.map(k=>`<button class="st ${cur===k?'on':''}" data-act="${act}" data-v="${k}" aria-pressed="${cur===k}">${cur===k?ms('check'):''}${t(pre+k)}</button>`).join('')}</div>`;
const EV=(icon,tk,sk,btn='')=>MH.emptyView(icon,t(tk),sk?t(sk):'',btn?`<div style="margin-top:12px">${btn}</div>`:'');
const MINI=a=>`<div class="mini-stats vn_mini">${a.map(([v,l])=>`<div><b class="num">${v}</b><span>${esc(l)}</span></div>`).join('')}</div>`;
const bar=(a,b)=>`<div class="bar"><i style="width:${b?Math.min(100,a/b*100):0}%"></i></div>`;
const stars=n=>`<span class="vn_stars" aria-label="${t('vn_rating_n',{n:Math.round(n*10)/10})}">${[1,2,3,4,5].map(i=>ms('star',i<=Math.round(n)?'fill':'')).join('')}</span>`;
const RST={draft:['neutral','edit_note'],pending:['warn','hourglass_top'],returned:['info','undo'],approved:['ok','thumb_up'],rejected:['bad','block'],ordered:['ok','receipt_long'],cancelled:['neutral','cancel']};
const rTag=r=>{const m=RST[r.status]||RST.draft;return`<span class="tag ${m[0]}">${ms(m[1])}${t('vn_rs_'+r.status)}</span>`};
const OST={issued:['info','send'],partial:['warn','inventory'],received:['ok','inventory_2'],closed:['neutral','task_alt'],cancelled:['neutral','cancel']};
const oTag=o=>{const m=OST[o.status]||OST.issued;return`<span class="tag ${m[0]}">${ms(m[1])}${t('vn_os_'+o.status)}</span>`};
const VST={preferred:['ok','star'],blocked:['bad','block']};
const vTag=v=>VST[v.status]?`<span class="tag ${VST[v.status][0]}">${ms(VST[v.status][1])}${t('vn_vs_'+v.status)}</span>`:'';
const help=e=>e?`<span class="help">${esc(e)}</span>`:'';
const tf=(k,lbl,o={})=>`<label class="tf ${o.err?'err':''}"><input id="vn_f_${k}" type="${o.type||'text'}" value="${esc(st.f[k]??'')}" ${o.a||''}><span class="lbl">${esc(lbl)}</span>${help(o.err||o.help)}</label>`;
const ta=(k,lbl,o={})=>`<label class="tf ${o.err?'err':''}"><textarea id="vn_f_${k}" ${o.a||''}>${esc(st.f[k]??'')}</textarea><span class="lbl">${esc(lbl)}</span>${help(o.err||o.help)}</label>`;
const sel=(k,lbl,opts,o={})=>`<label class="tf ${o.err?'err':''}"><select id="vn_f_${k}">${opts.map(([v,l])=>`<option value="${esc(v)}" ${String(st.f[k]??'')===String(v)?'selected':''}>${esc(l)}</option>`).join('')}</select><span class="lbl">${esc(lbl)}</span>${ms('arrow_drop_down','trail')}${help(o.err||o.help)}</label>`;
const sw=(k,lbl)=>`<div class="switch-row"><span class="t-body-l">${esc(lbl)}</span><button type="button" class="switch ${st.f[k]?'on':''}" role="switch" aria-checked="${!!st.f[k]}" aria-label="${esc(lbl)}" data-act="vn_fsw" data-k="${k}"></button></div>`;
const foot=(primary,act,data={},cancel)=>`<div class="dlg-foot"><button class="btn text st" data-act="closeDlg">${cancel||t('vn_cancel')}</button><button class="btn filled st" data-act="${act}" ${dataAttrs(data)}>${esc(primary)}</button></div>`;
const emailOk=s=>!s||/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s);
const phoneOk=s=>!s||String(s).replace(/\D/g,'').length>=7;
const trim=k=>String(st.f[k]??'').trim();
const orNull=k=>trim(k)||null;
const catOpts=()=>Object.keys(CAT).map(k=>[k,catN(k)]);
const venOpts=(blank,allowBlocked)=>[...(blank?[['',blank]]:[]),...M.vendors.filter(v=>allowBlocked||v.status!=='blocked').map(v=>[v.id,v.name])];

/* ---------- views ---------- */
const TABS=['dir','req','po','con','spend'];
const DESK={dir:['add_business','vn_add_vendor','vn_newvendor',1],req:['add_shopping_cart','vn_new_req','vn_newreq',1],con:['post_add','vn_add_con','vn_newcon',1]};
const deskAct=k=>{const d=DESK[k];return d&&canE()?d:null};
function shell(inner,extra=''){return'<div class="vn_root">'+deptHead(H1(t('mod_vendors')),'go','departments',extra)+inner+'</div>'}
function view(){const l=LD();
 if(l.status==='error'&&!l.data)return shell(MH.errorView(l.error,'vn_retry'));
 if(!l.data)return shell(MH.loadingView());
 sync();
 const PG={vendor:[ven,vendorPage],req:[req,reqPage],order:[ord,orderPage]}[st.page];
 if(PG){if(PG[0](st.id))return PG[1]();if(st.retry!==st.id){st.retry=st.id;MH.invalidate('vendors.');LD();return shell(MH.loadingView())}}st.page='main';
 if(!TABS.includes(st.tab))st.tab='dir';
 const d=deskAct(st.tab);const btns=(d?`<button class="btn filled has-icon st desk-only" data-act="${d[2]}">${ms(d[0])}${t(d[1])}</button>`:'')+(canM()?IB('vn_settings','tune',t('vn_rules')):'');
 const cnt={dir:M.vendors.length,req:todo().length||'',po:M.orders.filter(openOrd).length||'',con:M.cons.filter(k=>['notice','ending','lapsed'].includes(conState(k))).length||'',spend:''};
 const committed=spendOrders('year').reduce((a,o)=>a+o.total,0);
 return shell(MINI([[M.reqs.filter(r=>r.status==='pending').length,t('vn_m_pending')],[M.orders.filter(openOrd).length,t('vn_m_open')],[fm(committed),t('vn_m_spend')]])+
 `<div class="tabs section" role="tablist">${TABS.map(k=>`<button class="tab st ${st.tab===k?'on':''}" role="tab" aria-selected="${st.tab===k}" data-act="vn_tab" data-v="${k}">${t('vn_tab_'+k)}${cnt[k]!==''?`<span class="count num">${cnt[k]}</span>`:''}</button>`).join('')}</div>`+
 ({dir:dirTab,req:reqTab,po:poTab,con:conTab,spend:spendTab}[st.tab])(),`<span class="vn_hbtns">${btns}</span>`)}

/* directory */
function dirTab(){if(!M.vendors.length){const ob=MH.onboardingCard('vendors');return ob+EV('storefront','vn_e_ven','vn_e_ven_s',canE()&&!ob?BTN('vn_newvendor','add_business','vn_add_vendor'):'')}
 return`<label class="search">${ms('search')}<input id="vn_q" type="search" value="${esc(st.q)}" placeholder="${t('vn_find_ven')}" aria-label="${t('vn_find_ven')}" autocomplete="off"></label>
 <div style="margin-top:12px">${CHIPS(st.dchip,['all','preferred','attn','blocked'],'vn_dchip','vn_dc_')}</div><div id="vn_vlist" style="margin-top:12px">${venList()}</div>`}
const attnV=v=>v.status!=='blocked'&&(['expired','expiring'].includes(coiState(v.id).s)||(!w9Ok(v)&&ordersOf(v.id).some(o=>o.status!=='cancelled')));
function venList(){const q=st.q.toLowerCase();const F={all:v=>v.status!=='blocked',preferred:v=>v.status==='preferred',attn:attnV,blocked:v=>v.status==='blocked'};
 const list=M.vendors.filter(F[st.dchip]||F.all).filter(v=>!q||[v.name,v.email,v.ph,catN(v.cat),...contactsOf(v.id).map(c=>c.name)].join(' ').toLowerCase().includes(q));
 return`<div class="list">${list.map(v=>{const c=contactsOf(v.id)[0],cs=coiState(v.id),av=avgRating(v.id);
  const tags=vTag(v)+(cs.s==='expired'?`<span class="tag bad">${ms('gpp_bad')}${t('vn_coi_expired')}</span>`:cs.s==='expiring'?`<span class="tag warn">${ms('schedule')}${t('vn_coi_soon')}</span>`:'')+(!w9Ok(v)&&v.status!=='blocked'?`<span class="tag neutral">${ms('description')}${t('vn_w9_missing')}</span>`:'');
  return`<button class="li st" data-act="vn_ven" data-id="${v.id}"><span class="lead sq ter">${ms(catIc(v.cat))}</span><span class="grow"><div class="t-body-l">${esc(v.name)}</div><div class="t-body-m muted vn_ell">${esc(catN(v.cat)+(c?' · '+c.name:''))}</div>${tags?`<div class="vn_tags">${tags}</div>`:''}</span>${av?`<span class="t-label-m muted num vn_rt">${ms('star','fill')}${av.toFixed(1)}</span>`:''}</button>`}).join('')||`<div class="empty">${t('vn_no_match')}</div>`}</div>`}

function vendorPage(){const v=ven(st.id),ed=canE(),cs=contactsOf(v.id),is=insOf(v.id).slice().sort((a,b)=>b.exp-a.exp),ks=consOf(v.id),os=ordersOf(v.id),rv=reviewsOf(v.id),av=avgRating(v.id);
 const w9=v.w9==='received'?t('vn_w9_recv_on',{d:v.w9On?fDay(v.w9On):'—'}):t('vn_w9_'+v.w9);
 const acts=ed?`<span class="vn_hbtns">${v.status!=='blocked'?IB('vn_newreq','add_shopping_cart',t('vn_req_for'),{v:v.id}):''}${IB('vn_editvendor','edit',t('vn_edit_vendor'),{id:v.id})}${v.status!=='preferred'&&v.status!=='blocked'?IB('vn_vstatus','star',t('vn_mark_pref'),{id:v.id,v:'preferred'}):''}${v.status==='preferred'?IB('vn_vstatus','star_half',t('vn_unmark_pref'),{id:v.id,v:'active'}):''}${v.status==='blocked'?BTN('vn_vstatus','lock_open','vn_unblock',{id:v.id,v:'active'},'tonal'):IB('vn_block','block',t('vn_block'),{id:v.id})}</span>`:'';
 const spend=os.filter(o=>o.status!=='cancelled').reduce((a,o)=>a+o.total,0);
 return'<div class="vn_root">'+deptHead(H1(esc(v.name)),'vn_back','',acts)+
 (v.status==='blocked'?`<div class="phone-note vn_note vn_bad">${ms('block')}<div class="t-body-m"><b>${t('vn_blocked_t')}</b> ${esc(v.block)}</div></div>`:'')+
 `<div class="card outlined vn_info">${kv(catIc(v.cat),t('vn_category'),esc(catN(v.cat)))}${v.ph?kv('call',t('vn_phone'),`<a href="tel:${esc(v.ph.replace(/[^\d+]/g,''))}">${esc(v.ph)}</a>`):''}${v.email?kv('mail',t('vn_email'),`<a href="mailto:${esc(v.email)}">${esc(v.email)}</a>`):''}
 ${v.web?kv('language',t('vn_website'),esc(v.web)):''}${v.addr?kv('location_on',t('vn_address'),esc(v.addr)):''}${kv('description',t('vn_w9'),esc(w9))}${kv('payments',t('vn_spend_all'),`<span class="num">${fm(spend)}</span>`)}${v.notes?kv('notes',t('vn_notes'),esc(v.notes)):''}
 <div class="vn_tags" style="margin-top:8px">${vTag(v)}${av?`<span class="tag neutral">${stars(av)} <span class="num">${av.toFixed(1)}</span></span>`:''}</div></div>
 ${wfCard('vendor',v.id,v.name)}
 <div class="cols vn_cols"><section class="section"><div class="section-h">${H2('vn_contacts')}${ed?IB('vn_newcontact','person_add',t('vn_add_contact'),{v:v.id}):''}</div>
 ${cs.length?`<div class="list">${cs.map(c=>`<${ed?'button':'div'} class="li ${ed?'st':''}" ${ed?`data-act="vn_editcontact" data-id="${c.id}"`:''}><span class="avatar">${esc(MH.initials(c.name)||'?')}</span><span class="grow"><div class="t-body-l">${esc(c.name)}${c.pri?` <span class="tag ok">${t('vn_primary')}</span>`:''}</div><div class="t-body-m muted vn_ell">${esc([c.role,c.ph,c.email].filter(Boolean).join(' · '))}</div></span></${ed?'button':'div'}>`).join('')}</div>`:`<div class="empty">${t('vn_e_contacts')}</div>`}</section>
 <section class="section"><div class="section-h">${H2('vn_coi')}${ed?IB('vn_newins','add_moderator',t('vn_add_coi'),{v:v.id}):''}</div>
 ${is.length?`<div class="list">${is.map(i=>`<${ed?'button':'div'} class="li ${ed?'st':''}" ${ed?`data-act="vn_editins" data-id="${i.id}"`:''}><span class="lead sq md">${ms('shield')}</span><span class="grow"><div class="t-body-l">${esc(L(KIND[i.kind]||KIND.other))}</div><div class="t-body-m muted">${esc([i.insurer,i.limits].filter(Boolean).join(' · '))}</div><div class="vn_tags">${insTag(i)}${i.ai?`<span class="tag neutral">${t('vn_ai_yes')}</span>`:''}</div></span></${ed?'button':'div'}>`).join('')}</div>`:`<div class="empty">${t('vn_e_coi')}</div>`}</section></div>
 <section class="section"><div class="section-h">${H2('vn_contracts')}${ed?IB('vn_newcon','post_add',t('vn_add_con'),{v:v.id}):''}</div>${ks.length?`<div class="list">${ks.map(conRow).join('')}</div>`:`<div class="empty">${t('vn_e_con_v')}</div>`}</section>
 <div class="vn_files ${ed?'vn_files2':''}">${ed?MH.files.attach({module:'vendors',entity:'w9',entityId:v.id,title:t('vn_f_w9'),sensitive:true}):''}${MH.files.attach({module:'vendors',entity:'vendor',entityId:v.id,title:t('vn_f_docs')})}</div>
 <section class="section"><div class="section-h">${H2('vn_orders_v')}</div>${os.length?`<div class="list">${os.map(o=>poRow(o,true)).join('')}</div>`:`<div class="empty">${t('vn_e_po_v')}</div>`}</section>
 <section class="section"><div class="section-h">${H2('vn_perf')}</div>${rv.length?`<div class="list">${rv.map(x=>{const o=ord(x.o);return`<div class="li vn_mrow"><span class="lead sq pri">${ms('reviews')}</span><span class="grow"><div class="t-body-l">${stars(x.rating)} ${x.onTime?`<span class="tag ok">${t('vn_on_time')}</span>`:`<span class="tag warn">${t('vn_late')}</span>`}</div><div class="t-body-m muted">${esc([o?poNo(o):'',x.note,x.by].filter(Boolean).join(' · '))}</div></span>${canM()?IB('vn_rmreview','delete',t('vn_remove'),{id:x.id}):''}</div>`}).join('')}</div>`:`<div class="empty">${t('vn_e_perf')}</div>`}</section>
 ${canM()?`<div class="vn_danger"><button class="btn text has-icon st" data-act="vn_delvendor" data-id="${v.id}">${ms('delete')}${t('vn_del_vendor')}</button></div>`:''}</div>`}

/* requests */
function reqTab(){if(!M.reqs.length)return EV('shopping_cart','vn_e_req','vn_e_req_s',canE()?BTN('vn_newreq','add_shopping_cart','vn_new_req'):'');
 const td=todo();if(!st.rchip)st.rchip=td.length?'todo':'open';
 const F={todo:canDecide,mine:r=>r.by===me(),open:r=>['draft','pending','returned','approved'].includes(r.status),all:()=>true};
 const list=M.reqs.filter(F[st.rchip]||F.all);
 /* bulk approval (Procurify-style): approvers tick several requests and approve them in one step */
 const bulk=st.rchip==='todo'&&list.length>1;st.pick=st.pick.filter(id=>list.some(r=>r.id===id));const n=st.pick.length;
 const bar=bulk?`<div class="vn_bulk"><button class="btn text st" data-act="vn_pickall">${t(n===list.length?'vn_pick_none':'vn_pick_all')}</button><span class="grow t-body-m num" aria-live="polite">${n?t('vn_n_sel',{n}):t('vn_pick_help')}</span><button class="btn filled has-icon st" data-act="vn_bulkappr" ${n?'':'disabled'}>${ms('thumb_up')}${t('vn_appr_sel')}</button></div>`:'';
 const rows=list.map(r=>bulk?`<div class="li vn_pickrow">${pickBox(r)}${reqRow(r,true)}</div>`:reqRow(r)).join('');
 return CHIPS(st.rchip,['todo','mine','open','all'],'vn_rchip','vn_rc_',{todo:td.length})+bar+`<div class="list" style="margin-top:12px">${rows||`<div class="empty">${t(st.rchip==='todo'?'vn_none_todo':'vn_no_match')}</div>`}</div>`}
const pickBox=r=>{const on=st.pick.includes(r.id);return`<button class="icon-btn st vn_chk" role="checkbox" aria-checked="${on}" data-act="vn_pick" data-id="${r.id}" aria-label="${esc(t('vn_pick_x',{n:r.title}))}">${ms(on?'check_box':'check_box_outline_blank',on?'fill':'')}</button>`};
function reqRow(r,inner){const o=orderOf(r);return`<button class="${inner?'vn_hit':'li'} st" data-act="vn_req" data-id="${r.id}"><span class="lead sq ${r.status==='pending'?'pri':'md'}">${ms(catIc(r.cat))}</span><span class="grow"><div class="t-body-l">${esc(r.title)}</div><div class="t-body-m muted vn_ell num">${esc([reqNo(r),vName(r.v),r.need?t('vn_needed_by',{d:fDay(r.need)}):'',o?poNo(o):''].filter(Boolean).join(' · '))}</div><div class="vn_tags">${rTag(r)}${canDecide(r)?`<span class="tag warn">${ms('how_to_vote')}${t('vn_your_turn')}</span>`:''}</div></span><span class="t-label-l num">${fm(r.total)}</span></button>`}

function rulesCard(r){const ru=rulesOf(r.total),draft=['draft','returned'].includes(r.status);
 const lvl=draft?(ru.mgr?'manage':'edit'):r.level,n=draft?(ru.dual?2:1):r.needN,qn=draft?ru.quotes:r.qNeeded;
 const qState=!qn?t('vn_ru_q_no',{a:fm(M.s.quote)}):r.sole?t('vn_ru_q_sole'):r.chosen&&r.nq>=3?t('vn_ru_q_ok',{n:r.nq}):t('vn_ru_q_need',{n:r.nq,a:fm(M.s.quote)});
 return`<div class="card vn_rules"><div class="t-title-s">${t('vn_ru_t')}</div>
 <div class="vn_rl">${ms(lvl==='manage'?'admin_panel_settings':'person_check')}<span>${t(lvl==='manage'?'vn_ru_mgr':'vn_ru_edit')}${n>1?' · '+t('vn_ru_two'):''}</span></div>
 <div class="vn_rl">${ms(qn&&!(r.sole||(r.chosen&&r.nq>=3))?'error':'request_quote')}<span>${esc(qState)}</span></div>
 <div class="vn_rl">${ms('group_off')}<span>${t('vn_ru_sod')}</span></div></div>`}
function reqPage(){const r=req(st.id),ed=canE(),draft=['draft','returned'].includes(r.status)&&ed,o=orderOf(r),ru=rulesOf(r.total);
 const lines=r.lines.map(x=>`<div class="li vn_mrow vn_line"><span class="grow"><div class="t-body-l">${esc(x.desc)}</div><div class="t-body-m muted num">${t('vn_qty_x',{q:x.qty,u:fm(x.unit)})}</div></span><span class="t-label-l num">${fm(x.cents)}</span>${draft?IB('vn_rmline','delete',t('vn_remove_line'),{id:x.id}):''}</div>`).join('');
 const addRow=draft?`<div class="vn_addline"><label class="tf"><input id="vn_f_ld" type="text" value="${esc(st.f.ld??'')}" maxlength="200"><span class="lbl">${t('vn_item')}</span></label><label class="tf vn_n"><input id="vn_f_lq" type="number" min="1" step="1" inputmode="numeric" value="${esc(st.f.lq??'1')}"><span class="lbl">${t('vn_qty')}</span></label><label class="tf vn_n"><input id="vn_f_lu" type="text" inputmode="decimal" value="${esc(st.f.lu??'')}"><span class="lbl">${t('vn_unit')}</span></label><button class="btn tonal st" data-act="vn_addline">${t('vn_add')}</button></div>`:'';
 const low=r.quotes.length?Math.min(...r.quotes.map(q=>q.amt)):0;
 const showQ=r.quotes.length||(draft&&ru.quotes);
 const quotes=showQ?`<section class="section"><div class="section-h">${H2('vn_quotes')}${draft&&r.quotes.length<10?BTN('vn_newquote','request_quote','vn_add_quote',{},'text'):''}</div>
  ${draft&&ru.quotes?`<p class="t-body-m muted vn_p">${t('vn_quotes_help',{a:fm(M.s.quote)})}</p>`:''}
  ${r.quotes.length?`<div class="list">${r.quotes.map(q=>`<div class="li vn_mrow ${q.chosen?'vn_chosen':''}"><span class="lead sq ${q.chosen?'pri':'md'}">${ms(q.chosen?'check_circle':'request_quote')}</span><span class="grow"><div class="t-body-l">${esc(vName(q.v))}</div><div class="t-body-m muted">${esc([q.valid?t('vn_valid_until',{d:fDay(q.valid)}):'',q.notes].filter(Boolean).join(' · '))}</div><div class="vn_tags">${q.amt===low&&r.quotes.length>1?`<span class="tag info">${t('vn_lowest')}</span>`:''}${q.chosen?`<span class="tag ok">${t('vn_chosen')}</span>`:''}</div></span><span class="t-label-l num">${fm(q.amt)}</span>${draft?`<span class="vn_act">${q.chosen?'':`<button class="btn text st" data-act="vn_choose" data-id="${q.id}">${t('vn_choose')}</button>`}${q.chosen?'':IB('vn_rmquote','delete',t('vn_remove'),{id:q.id})}</span>`:''}</div>`).join('')}</div>`:`<div class="empty">${t('vn_e_quotes')}</div>`}
  ${r.reason&&r.chosen?`<p class="t-body-m vn_p">${ms('format_quote')} ${esc(t('vn_reason_x',{r:r.reason}))}</p>`:''}${r.chosen&&r.chosenAmt!==r.total?`<div class="phone-note vn_note">${ms('info')}<div class="t-body-m">${t('vn_q_diff',{q:fm(r.chosenAmt),t:fm(r.total)})}</div></div>`:''}</section>`:'';
 const hist=r.apps.length?`<section class="section"><div class="section-h">${H2('vn_history')}</div><div class="list">${r.apps.slice().reverse().map(a=>`<div class="li"><span class="lead sq ${a.dec==='approved'?'pri':'md'}">${ms(a.dec==='approved'?'thumb_up':a.dec==='returned'?'undo':'block')}</span><span class="grow"><div class="t-body-l">${t('vn_dec_'+a.dec)} · ${esc(a.email||t('vn_someone'))}</div><div class="t-body-m muted">${esc([fDay(a.at),a.note].filter(Boolean).join(' · '))}</div></span></div>`).join('')}</div></section>`:'';
 let acts='';
 if(draft)acts=`<button class="btn text st" data-act="vn_cancelreq" data-id="${r.id}">${t('vn_cancel_req')}</button><button class="btn filled has-icon st" data-act="vn_submit" data-id="${r.id}">${ms('send')}${t('vn_submit')}</button>`;
 else if(r.status==='pending'){const left=Math.max(0,r.needN-r.gotN);
  acts=canDecide(r)?`<button class="btn text st" data-act="vn_decide" data-id="${r.id}" data-v="rejected">${t('vn_decline')}</button><button class="btn outlined st" data-act="vn_decide" data-id="${r.id}" data-v="returned">${t('vn_return')}</button><button class="btn filled has-icon st" data-act="vn_decide" data-id="${r.id}" data-v="approved">${ms('thumb_up')}${t('vn_approve')}</button>`:
  `<span class="t-body-m muted grow">${esc(r.by===me()?t('vn_wait_other',{n:left}):curApps(r).some(a=>a.uid===me())?t('vn_wait_second'):r.level==='manage'&&!canM()?t('vn_wait_mgr'):t('vn_wait_n',{n:left}))}</span>${ed?`<button class="btn text st" data-act="vn_cancelreq" data-id="${r.id}">${t('vn_cancel_req')}</button>`:''}`}
 else if(r.status==='approved'&&ed)acts=`<button class="btn text st" data-act="vn_cancelreq" data-id="${r.id}">${t('vn_cancel_req')}</button><button class="btn filled has-icon st" data-act="vn_issue" data-id="${r.id}">${ms('receipt_long')}${t('vn_issue')}</button>`;
 else if(o)acts=`<button class="btn tonal has-icon st" data-act="vn_order" data-id="${o.id}">${ms('receipt_long')}${t('vn_open_po',{n:poNo(o)})}</button>`;
 const retNote=r.status==='returned'?(curApps(r).filter(a=>a.dec==='returned').pop()):null;
 return'<div class="vn_root">'+deptHead(H1(esc(r.title)),'vn_back','',draft?IB('vn_editreq','edit',t('vn_edit_req'),{id:r.id}):'')+
 (retNote?`<div class="phone-note vn_note">${ms('undo')}<div class="t-body-m"><b>${t('vn_returned_t')}</b> ${esc(retNote.note)}</div></div>`:'')+
 `<div class="vn_two"><div class="card outlined vn_info"><div class="vn_tags" style="margin-bottom:8px">${rTag(r)}<span class="tag neutral num">${esc(reqNo(r))}</span></div>
 ${kv('storefront',t('vn_vendor'),r.v?`<button class="vn_link st" data-act="vn_ven" data-id="${r.v}">${esc(vName(r.v))}</button>`:esc(t('vn_no_vendor')))}${kv(catIc(r.cat),t('vn_category'),esc(catN(r.cat)))}
 ${kv('person',t('vn_requester'),esc(r.byEmail||t('vn_someone')))}${r.need?kv('event',t('vn_needed'),esc(fDay(r.need))):''}${r.why?kv('notes',t('vn_why'),esc(r.why)):''}${r.sole?kv('front_hand',t('vn_sole'),esc(r.sole)):''}</div>${rulesCard(r)}</div>
 <section class="section"><div class="section-h">${H2('vn_items')}</div>${lines?`<div class="list">${lines}<div class="li vn_total"><span class="grow t-title-s">${t('vn_total')}</span><span class="t-title-m num">${fm(r.total)}</span>${draft?'<span class="vn_sp"></span>':''}</div></div>`:`<div class="empty">${t('vn_e_lines')}</div>`}${addRow}</section>
 ${quotes}<div class="vn_files">${MH.files.attach({module:'vendors',entity:'request',entityId:r.id,title:t('vn_f_quotes')})}</div>${wfCard('request',r.id,reqNo(r)+' '+r.title)}${hist}${acts?`<div class="vn_actbar">${acts}</div>`:''}</div>`}

/* purchase orders */
function poTab(){if(!M.orders.length)return EV('receipt_long','vn_e_po','vn_e_po_s',canE()&&M.reqs.some(r=>r.status==='approved')?`<button class="btn tonal st" data-act="vn_tab" data-v="req">${t('vn_see_approved')}</button>`:'');
 const F={open:openOrd,received:o=>o.status==='received',closed:o=>o.status==='closed'||o.status==='cancelled',all:()=>true};
 const list=M.orders.filter(F[st.ochip]||F.all);
 return CHIPS(st.ochip,['open','received','closed','all'],'vn_ochip','vn_oc_')+`<div class="list" style="margin-top:12px">${list.map(o=>poRow(o)).join('')||`<div class="empty">${t('vn_no_match')}</div>`}</div>`}
function poRow(o,inVendor){return`<button class="li st" data-act="vn_order" data-id="${o.id}"><span class="lead sq ${openOrd(o)?'pri':'md'}">${ms('receipt_long')}</span><span class="grow"><div class="t-body-l"><span class="num">${esc(poNo(o))}</span> · ${esc(inVendor?o.title:vName(o.v))}</div><div class="t-body-m muted vn_ell">${esc(inVendor?fDay(o.at):o.title)}</div><div class="vn_tags">${oTag(o)}${late(o)?`<span class="tag bad">${ms('schedule')}${t('vn_late_since',{d:fDay(o.exp)})}</span>`:openOrd(o)&&o.exp?`<span class="tag neutral">${t('vn_expected',{d:fDay(o.exp)})}</span>`:''}</div></span><span class="t-label-l num">${fm(o.total)}</span></button>`}
function orderPage(){const o=ord(st.id),r=req(o.r)||{lines:[]},v=ven(o.v),ed=canE(),open=openOrd(o),rv=M.reviews.find(x=>x.o===o.id);
 const lines=r.lines.map(x=>`<div class="li vn_mrow"><span class="grow"><div class="t-body-l">${esc(x.desc)}</div><div class="t-body-m muted num">${t('vn_got_of',{a:x.got,b:x.qty})} · ${t('vn_qty_x',{q:x.qty,u:fm(x.unit)})}</div>${bar(x.got,x.qty)}</span><span class="t-label-l num">${fm(x.cents)}</span></div>`).join('');
 const rc=o.rcpts.slice().reverse().map(x=>{const ln=r.lines.find(l=>l.id===x.line);return`<div class="li"><span class="lead sq md">${ms('inventory')}</span><span class="grow"><div class="t-body-l">${esc(t('vn_rcv_x',{q:x.qty,d:ln?ln.desc:''}))}</div><div class="t-body-m muted">${esc([x.on?fDay(x.on):'',x.by,x.note].filter(Boolean).join(' · '))}</div></span></div>`}).join('');
 let acts='';
 if(ed&&open)acts+=`${o.status==='issued'&&canM()?`<button class="btn text st" data-act="vn_cancelpo" data-id="${o.id}">${t('vn_cancel_po')}</button>`:''}${o.status==='partial'?`<button class="btn text st" data-act="vn_closepo" data-id="${o.id}">${t('vn_close_short')}</button>`:''}<button class="btn filled has-icon st" data-act="vn_receive" data-id="${o.id}">${ms('inventory')}${t('vn_receive')}</button>`;
 if(ed&&o.status==='received')acts+=`<button class="btn filled has-icon st" data-act="vn_closepo" data-id="${o.id}">${ms('task_alt')}${t('vn_close_po')}</button>`;
 if(ed&&!rv&&['partial','received','closed'].includes(o.status))acts=`<button class="btn outlined has-icon st" data-act="vn_review" data-id="${o.id}">${ms('reviews')}${t('vn_rate')}</button>`+acts;
 const tools=`<span class="vn_hbtns">${IB('vn_print','print',t('vn_print'),{id:o.id})}${ed&&open?IB('vn_editpo','edit',t('vn_edit_po'),{id:o.id}):''}</span>`;
 return'<div class="vn_root">'+deptHead(H1(`<span class="num">${esc(poNo(o))}</span>`),'vn_back','',tools)+
 (v&&!w9Ok(v)?`<div class="phone-note vn_note">${ms('description')}<div class="t-body-m">${t('vn_w9_warn')}</div></div>`:'')+
 `<div class="card outlined vn_info"><div class="vn_tags" style="margin-bottom:8px">${oTag(o)}${late(o)?`<span class="tag bad">${ms('schedule')}${t('vn_late_since',{d:fDay(o.exp)})}</span>`:''}</div>
 ${kv('storefront',t('vn_vendor'),`<button class="vn_link st" data-act="vn_ven" data-id="${o.v}">${esc(vName(o.v))}</button>`)}${kv('shopping_cart',t('vn_from_req'),`<button class="vn_link st" data-act="vn_req" data-id="${o.r}">${esc(reqNo(r)+' · '+o.title)}</button>`)}
 ${kv('payments',t('vn_total'),`<span class="num">${fm(o.total)}</span>`)}${kv('event',t('vn_issued_on'),esc(fDay(o.at)))}${o.exp?kv('local_shipping',t('vn_expected_l'),esc(fDay(o.exp))):''}${o.ship?kv('location_on',t('vn_ship_to'),esc(o.ship)):''}${o.notes?kv('notes',t('vn_notes'),esc(o.notes)):''}
 ${kv('outgoing_mail',t('vn_sent'),o.sent?esc(t('vn_sent_on',{d:fDay(o.sent)})):`${esc(t('vn_not_sent'))}${ed&&open?` <button class="btn text st vn_inl" data-act="vn_sent" data-id="${o.id}">${t('vn_mark_sent')}</button>`:''}`)}
 ${o.closeNote?kv('sticky_note_2',t(o.status==='cancelled'?'vn_cancel_reason':'vn_close_reason'),esc(o.closeNote)):''}</div>
 <section class="section"><div class="section-h">${H2('vn_lines')}<span class="t-body-m muted num">${t('vn_got_of',{a:o.qr,b:o.qo})}</span></div><div class="list">${lines}</div></section>
 <section class="section"><div class="section-h">${H2('vn_deliveries')}</div>${rc?`<div class="list">${rc}</div>`:`<div class="empty">${t('vn_e_rcv')}</div>`}</section>
 ${rv?`<section class="section"><div class="section-h">${H2('vn_rating')}</div><div class="li"><span class="lead sq pri">${ms('reviews')}</span><span class="grow"><div class="t-body-l">${stars(rv.rating)} ${rv.onTime?`<span class="tag ok">${t('vn_on_time')}</span>`:`<span class="tag warn">${t('vn_late')}</span>`}</div><div class="t-body-m muted">${esc([rv.note,rv.by].filter(Boolean).join(' · '))}</div></span></div></section>`:''}
 <div class="vn_files">${MH.files.attach({module:'vendors',entity:'order',entityId:o.id,title:t('vn_f_slips')})}</div>${wfCard('order',o.id,poNo(o)+' '+o.title)}
 <p class="t-body-s muted vn_p">${t('vn_ap_note')}</p>${acts?`<div class="vn_actbar">${acts}</div>`:''}</div>`}

/* contracts */
function conTab(){if(!M.cons.length)return EV('contract','vn_e_con','vn_e_con_s',canE()&&M.vendors.length?BTN('vn_newcon','post_add','vn_add_con'):'');
 const F={active:k=>k.status==='active',attn:k=>['notice','ending','lapsed'].includes(conState(k)),ended:k=>k.status==='ended',all:()=>true};
 const list=M.cons.filter(F[st.kchip]||F.all).sort((a,b)=>(noticeOn(a)||a.end||new Date(8e15))-(noticeOn(b)||b.end||new Date(8e15)));
 return CHIPS(st.kchip,['active','attn','ended','all'],'vn_kchip','vn_kc_')+`<div class="list" style="margin-top:12px">${list.map(k=>conRow(k,true)).join('')||`<div class="empty">${t('vn_no_match')}</div>`}</div>`}
function conRow(k,withVendor){const ed=canE();const sub=[withVendor?vName(k.v):'',k.end?t('vn_term',{a:fDay(k.start),b:fDay(k.end)}):t('vn_since',{d:fDay(k.start)}),k.value?fm(k.value):''].filter(Boolean).join(' · ');
 return`<${ed?'button':'div'} class="li ${ed?'st':''}" ${ed?`data-act="vn_editcon" data-id="${k.id}"`:''}><span class="lead sq md">${ms('contract')}</span><span class="grow"><div class="t-body-l">${esc(k.title)}</div><div class="t-body-m muted vn_ell num">${esc(sub)}</div><div class="vn_tags">${conTag(k)}</div></span></${ed?'button':'div'}>`}

/* spending */
function spendTab(){const os=spendOrders(st.sper);const tot=os.reduce((a,o)=>a+o.total,0);
 const g={};os.forEach(o=>{const v=ven(o.v);const k=st.sgrp==='vendor'?o.v:(v?v.cat:'other');(g[k]=g[k]||{c:0,n:0}).c+=o.total;g[k].n++});
 const rows=Object.entries(g).sort((a,b)=>b[1].c-a[1].c);const top=rows[0]?rows[0][1].c:1;
 return`<div class="vn_modebar">${SEG(st.sper,['year','12m','all'],'vn_sper','vn_sp_')}${SEG(st.sgrp,['vendor','cat'],'vn_sgrp','vn_sg_')}</div>
 <div class="card vn_sum"><div class="t-label-l">${t('vn_committed')}</div><div class="t-display num vn_big">${fm(tot)}</div><div class="t-body-m muted">${t('vn_po_n',{n:os.length})}</div></div>
 ${rows.length?`<div class="list" style="margin-top:12px">${rows.map(([k,x])=>{const isV=st.sgrp==='vendor';return`<${isV?'button':'div'} class="li ${isV?'st':''}" ${isV?`data-act="vn_ven" data-id="${k}"`:''}><span class="lead sq ter">${ms(isV?catIc((ven(k)||{}).cat):catIc(k))}</span><span class="grow"><div class="t-body-l">${esc(isV?vName(k):catN(k))}</div>${bar(x.c,top)}<div class="t-body-s muted num">${t('vn_po_n',{n:x.n})} · ${Math.round(x.c/(tot||1)*100)}%</div></span><span class="t-label-l num">${fm(x.c)}</span></${isV?'button':'div'}>`}).join('')}</div>`:EV('insights','vn_e_spend','vn_e_spend_s')}
 <p class="t-body-s muted vn_p">${t('vn_spend_note')}</p>`}

/* ---------- dialogs ---------- */
function confirmDlg(title,body,btn,act,data){st.redraw=null;openDlg(head(esc(title))+`<div class="dlg-body vn_db"><p class="t-body-l" style="margin:0">${esc(body)}</p></div>${foot(btn,act,data,t('vn_keep'))}`)}
/* editing a vendor (adding one is the onboarding wizard) */
function vendorDlg(id,e={}){st.redraw=()=>vendorDlg(id,e);const w=st.f.w9;
 openDlg(head(t('vn_edit_vendor'))+`<div class="dlg-body vn_db"><div class="form">${tf('name',t('vn_vname'),{err:e.name,a:'data-autofocus maxlength="120"'})}${sel('cat',t('vn_category'),catOpts())}
 <div class="row2">${tf('ph',t('vn_phone_opt'),{type:'tel',err:e.ph,a:'autocomplete="off" maxlength="40"'})}${tf('email',t('vn_email_opt'),{type:'email',err:e.email,a:'autocomplete="off" maxlength="200"'})}</div>
 ${tf('web',t('vn_website_opt'),{a:'maxlength="200"'})}${tf('addr',t('vn_address_opt'),{a:'maxlength="300"'})}
 <div class="t-title-s">${t('vn_w9')}</div><p class="t-body-s muted vn_p0">${t('vn_w9_help')}</p>
 <div class="row2">${sel('w9',t('vn_w9_status'),['none','requested','received','notneeded'].map(k=>[k,t('vn_w9_'+k)]))}${w==='received'?tf('w9on',t('vn_w9_date'),{type:'date',err:e.w9on,a:`max="${iso(new Date())}"`}):'<span></span>'}</div>
 ${ta('notes',t('vn_notes_opt'),{a:'maxlength="2000"'})}</div></div>${foot(t('vn_save'),'vn_savevendor',{id})}`)}
function blockDlg(id,e={}){st.redraw=()=>blockDlg(id,e);const v=ven(id);
 openDlg(head(t('vn_block_t',{n:v.name}))+`<div class="dlg-body vn_db"><p class="t-body-m muted" style="margin-top:0">${t('vn_block_help')}</p><div class="form">${ta('reason',t('vn_block_reason'),{err:e.reason,a:'data-autofocus maxlength="500"'})}</div></div>${foot(t('vn_block'),'vn_blockok',{id})}`)}
function contactDlg(vid,id,e={}){st.redraw=()=>contactDlg(vid,id,e);
 openDlg(head(t(id?'vn_edit_contact':'vn_add_contact'))+`<div class="dlg-body vn_db"><div class="form">${tf('cn',t('vn_cname'),{err:e.cn,a:'data-autofocus maxlength="120"'})}${tf('cr',t('vn_role_opt'),{a:'maxlength="80"'})}
 <div class="row2">${tf('cp',t('vn_phone_opt'),{type:'tel',err:e.cp,a:'maxlength="40"'})}${tf('ce',t('vn_email_opt'),{type:'email',err:e.ce,a:'maxlength="200"'})}</div>${sw('cpri',t('vn_primary_q'))}</div></div>
 <div class="dlg-foot">${id?`<button class="btn text st vn_left" data-act="vn_rmcontact" data-id="${id}">${t('vn_remove')}</button>`:''}<button class="btn text st" data-act="closeDlg">${t('vn_cancel')}</button><button class="btn filled st" data-act="vn_savecontact" data-v="${vid}" data-id="${id||''}">${t('vn_save')}</button></div>`)}
function insDlg(vid,id,e={}){st.redraw=()=>insDlg(vid,id,e);
 openDlg(head(t(id?'vn_edit_coi':'vn_add_coi'))+`<div class="dlg-body vn_db"><p class="t-body-m muted" style="margin-top:0">${t('vn_coi_help')}</p><div class="form">${sel('ik',t('vn_coverage'),Object.keys(KIND).map(k=>[k,L(KIND[k])]))}
 ${tf('ii',t('vn_insurer'),{err:e.ii,a:'data-autofocus maxlength="120"'})}${tf('il',t('vn_limits_opt'),{help:t('vn_limits_help'),a:'maxlength="200"'})}
 <div class="row2">${tf('is',t('vn_eff_opt'),{type:'date'})}${tf('ie',t('vn_exp'),{type:'date',err:e.ie})}</div>${sw('iai',t('vn_ai_q'))}</div></div>
 <div class="dlg-foot">${id?`<button class="btn text st vn_left" data-act="vn_rmins" data-id="${id}">${t('vn_remove')}</button>`:''}<button class="btn text st" data-act="closeDlg">${t('vn_cancel')}</button><button class="btn filled st" data-act="vn_saveins" data-v="${vid}" data-id="${id||''}">${t('vn_save')}</button></div>`)}
function conDlg(id,e={}){st.redraw=()=>conDlg(id,e);const k=id?M.cons.find(x=>x.id===id):null;
 openDlg(head(t(id?'vn_edit_con':'vn_add_con'))+`<div class="dlg-body vn_db"><div class="form">${id?`<div class="t-body-m muted">${esc(vName(k.v))}</div>`:sel('kv',t('vn_vendor'),venOpts(t('vn_choose'),false),{err:e.kv})}
 ${tf('kt',t('vn_con_title'),{err:e.kt,a:'data-autofocus maxlength="160"',help:t('vn_con_title_h')})}<div class="row2">${tf('ks',t('vn_start'),{type:'date',err:e.ks})}${tf('ke',t('vn_end_opt'),{type:'date',err:e.ke})}</div>
 ${tf('kval',t('vn_value_opt'),{err:e.kval,a:'inputmode="decimal"',help:t('vn_money_h')})}${sw('kauto',t('vn_auto_q'))}
 ${st.f.kauto?`<div class="row2">${tf('km',t('vn_renew_m'),{type:'number',err:e.km,a:'min="1" max="120" inputmode="numeric"'})}${tf('kn',t('vn_notice_d'),{type:'number',err:e.kn,a:'min="0" max="365" inputmode="numeric"',help:t('vn_notice_h')})}</div>`:''}
 ${id?sel('kst',t('vn_status'),[['active',t('vn_k_active')],['ended',t('vn_k_ended')]]):''}${ta('kno',t('vn_notes_opt'),{a:'maxlength="2000"'})}</div></div>
 <div class="dlg-foot">${id&&canM()?`<button class="btn text st vn_left" data-act="vn_rmcon" data-id="${id}">${t('vn_remove')}</button>`:''}<button class="btn text st" data-act="closeDlg">${t('vn_cancel')}</button><button class="btn filled st" data-act="vn_savecon" data-id="${id||''}">${t('vn_save')}</button></div>`)}
/* editing a draft or returned request (creating one is the purchase request wizard) */
function reqDlg(id,e={}){st.redraw=()=>reqDlg(id,e);
 openDlg(head(t('vn_edit_req'))+`<div class="dlg-body vn_db"><div class="form">${tf('rt',t('vn_req_title'),{err:e.rt,help:t('vn_req_title_h'),a:'data-autofocus maxlength="160"'})}
 <div class="row2">${sel('rc',t('vn_category'),catOpts())}${tf('rn',t('vn_needed_opt'),{type:'date',err:e.rn})}</div>
 ${sel('rv',t('vn_vendor_opt'),venOpts(st.f.rv?'':t('vn_vendor_later'),false),{help:t('vn_vendor_h')})}${ta('rw',t('vn_why_opt'),{a:'maxlength="2000"'})}</div></div>${foot(t('vn_save'),'vn_savereq',{id})}`)}
function bulkDlg(e={}){st.redraw=()=>bulkDlg(e);const rs=st.pick.map(req).filter(Boolean);const tot=rs.reduce((a,r)=>a+r.total,0);
 openDlg(head(t('vn_bulk_t',{n:rs.length}))+`<div class="dlg-body vn_db"><div class="list vn_sum">${rs.map(r=>`<div class="li"><span class="grow"><div class="t-body-l">${esc(r.title)}</div><div class="t-body-m muted">${esc([reqNo(r),vName(r.v),r.byEmail].filter(Boolean).join(' · '))}</div></span><span class="t-label-l num">${fm(r.total)}</span></div>`).join('')}
 <div class="li vn_total"><span class="grow t-title-s">${t('vn_total')}</span><span class="t-title-m num">${fm(tot)}</span></div></div>
 <div class="form" style="margin-top:12px">${ta('dn',t('vn_note_opt'),{a:'maxlength="1000"',help:t('vn_bulk_help')})}</div></div>${foot(t('vn_bulk_btn',{n:rs.length}),'vn_bulkok')}`)}
function quoteDlg(rid,e={}){st.redraw=()=>quoteDlg(rid,e);const r=req(rid);const used=r.quotes.map(q=>q.v);const nv=st.f.qv==='__new';
 openDlg(head(t('vn_add_quote'))+`<div class="dlg-body vn_db"><div class="form">${sel('qv',t('vn_vendor'),[['',t('vn_choose')],...venOpts('',false).filter(([id])=>!used.includes(id)),['__new',t('vn_new_vendor_opt')]],{err:e.qv})}
 ${nv?`<div class="row2">${tf('qvn',t('vn_vname'),{err:e.qvn,a:'maxlength="120"'})}${sel('qvc',t('vn_category'),catOpts())}</div>`:''}
 <div class="row2">${tf('qa',t('vn_quote_amt'),{err:e.qa,a:'inputmode="decimal" data-autofocus',help:t('vn_money_h')})}${tf('qd',t('vn_valid_opt'),{type:'date'})}</div>${ta('qn',t('vn_notes_opt'),{a:'maxlength="1000"'})}</div></div>${foot(t('vn_add_quote'),'vn_savequote',{id:rid})}`)}
function chooseDlg(qid,e={}){st.redraw=()=>chooseDlg(qid,e);const r=req(st.id);const q=r.quotes.find(x=>x.id===qid);
 openDlg(head(t('vn_choose_t'))+`<div class="dlg-body vn_db"><div class="phone-note">${ms('request_quote')}<div><div class="t-title-s">${esc(vName(q.v))}</div><div class="t-body-m muted num">${fm(q.amt)}</div></div></div><div class="form" style="margin-top:16px">${ta('why',t('vn_choose_why'),{err:e.why,a:'data-autofocus maxlength="500"',help:t('vn_choose_help')})}</div></div>${foot(t('vn_choose'),'vn_chooseok',{id:qid})}`)}
function submitDlg(rid,e={}){st.redraw=()=>submitDlg(rid,e);const r=req(rid),ru=rulesOf(r.total),qOk=quoteOk(r);
 openDlg(head(t('vn_submit_t'))+`<div class="dlg-body vn_db"><div class="list vn_sum"><div class="li"><span class="grow"><div class="t-body-l">${esc(r.title)}</div><div class="t-body-m muted">${esc(vName(r.v)||t('vn_no_vendor'))}</div></span><span class="t-title-m num">${fm(r.total)}</span></div></div>
 <div class="form" style="margin-top:12px"><div class="vn_rl">${ms(ru.mgr?'admin_panel_settings':'person_check')}<span>${t(ru.mgr?'vn_ru_mgr':'vn_ru_edit')}${ru.dual?' · '+t('vn_ru_two'):''}</span></div>
 ${ru.quotes&&!qOk?`<div class="phone-note vn_note">${ms('request_quote')}<div class="t-body-m">${t('vn_sole_help',{n:r.nq,a:fm(M.s.quote)})}</div></div>${ta('sole',t('vn_sole_reason'),{err:e.sole,a:'maxlength="1000"'})}`:''}
 ${e.gen?`<div class="t-body-s vn_errt">${esc(e.gen)}</div>`:''}</div></div>${foot(t('vn_submit'),'vn_submitok',{id:rid})}`)}
function decideDlg(rid,dec,e={}){st.redraw=()=>decideDlg(rid,dec,e);const r=req(rid);
 openDlg(head(t('vn_dt_'+dec))+`<div class="dlg-body vn_db"><div class="list vn_sum"><div class="li"><span class="grow"><div class="t-body-l">${esc(r.title)}</div><div class="t-body-m muted">${esc([vName(r.v),r.byEmail].filter(Boolean).join(' · '))}</div></span><span class="t-title-m num">${fm(r.total)}</span></div></div>
 ${dec==='approved'&&r.needN>1?`<p class="t-body-m muted">${t(r.gotN+1>=r.needN?'vn_final_appr':'vn_first_appr')}</p>`:''}
 <div class="form" style="margin-top:12px">${ta('dn',t(dec==='approved'?'vn_note_opt':'vn_note_req'),{err:e.dn,a:'data-autofocus maxlength="1000"',help:dec==='returned'?t('vn_return_help'):''})}</div></div>${foot(t('vn_db_'+dec),'vn_decideok',{id:rid,v:dec})}`)}
function issueDlg(rid,e={}){st.redraw=()=>issueDlg(rid,e);const r=req(rid),v=ven(r.v);
 openDlg(head(t('vn_issue'))+`<div class="dlg-body vn_db"><div class="list vn_sum"><div class="li"><span class="grow"><div class="t-body-l">${esc(vName(r.v))}</div><div class="t-body-m muted">${esc(r.title)}</div></span><span class="t-title-m num">${fm(r.total)}</span></div></div>
 ${v&&!w9Ok(v)?`<div class="phone-note vn_note">${ms('description')}<div class="t-body-m">${t('vn_w9_warn')}</div></div>`:''}${v&&coiState(v.id).s==='expired'?`<div class="phone-note vn_note">${ms('gpp_bad')}<div class="t-body-m">${t('vn_coi_warn')}</div></div>`:''}
 <div class="form" style="margin-top:12px">${tf('oe',t('vn_expected_opt'),{type:'date',err:e.oe,a:`min="${iso(new Date())}"`})}${tf('os',t('vn_ship_opt'),{a:'maxlength="300"'})}${ta('on',t('vn_po_notes_opt'),{a:'maxlength="1000"'})}
 <p class="t-body-s muted vn_p0">${t('vn_po_num_help',{n:M.s.prefix})}</p></div></div>${foot(t('vn_issue'),'vn_issueok',{id:rid})}`)}
function editPoDlg(oid,e={}){st.redraw=()=>editPoDlg(oid,e);
 openDlg(head(t('vn_edit_po'))+`<div class="dlg-body vn_db"><div class="form">${tf('oe',t('vn_expected_opt'),{type:'date',err:e.oe})}${tf('os',t('vn_ship_opt'),{a:'maxlength="300"'})}${ta('on',t('vn_po_notes_opt'),{a:'maxlength="1000"'})}</div></div>${foot(t('vn_save'),'vn_savepo',{id:oid})}`)}
function receiveDlg(oid,e={}){st.redraw=()=>receiveDlg(oid,e);const o=ord(oid),r=req(o.r);const left=r.lines.filter(x=>x.qty>x.got);
 openDlg(head(t('vn_receive'))+`<div class="dlg-body vn_db"><p class="t-body-m muted" style="margin-top:0">${t('vn_rcv_help')}</p><div class="list">${left.map(x=>`<div class="li vn_mrow"><span class="grow"><div class="t-body-l">${esc(x.desc)}</div><div class="t-body-m muted num">${t('vn_left_n',{n:x.qty-x.got})}</div></span><label class="tf vn_n"><input id="vn_f_rq_${x.id}" type="number" min="0" max="${x.qty-x.got}" step="1" inputmode="numeric" value="${esc(st.f['rq_'+x.id]??'')}" aria-label="${esc(t('vn_rcv_now')+': '+x.desc)}"><span class="lbl">${t('vn_rcv_now')}</span></label></div>`).join('')}</div>
 ${e.rq?`<div class="t-body-s vn_errt">${esc(e.rq)}</div>`:''}<div class="form" style="margin-top:12px">${tf('rd',t('vn_rcv_date'),{type:'date',err:e.rd,a:`max="${iso(new Date())}"`})}${tf('rn',t('vn_note_opt'),{a:'maxlength="500"',help:t('vn_rcv_note_h')})}</div></div>${foot(t('vn_rcv_save'),'vn_receiveok',{id:oid})}`)}
function closePoDlg(oid,e={}){st.redraw=()=>closePoDlg(oid,e);const o=ord(oid),short=o.status==='partial';
 openDlg(head(t(short?'vn_close_short':'vn_close_po'))+`<div class="dlg-body vn_db"><p class="t-body-m muted" style="margin-top:0">${t(short?'vn_short_help':'vn_close_help',{a:o.qr,b:o.qo})}</p><div class="form">${ta('cn',t(short?'vn_close_why':'vn_note_opt'),{err:e.cn,a:'data-autofocus maxlength="500"'})}</div></div>${foot(t('vn_close_po'),'vn_closeok',{id:oid})}`)}
function cancelPoDlg(oid,e={}){st.redraw=()=>cancelPoDlg(oid,e);
 openDlg(head(t('vn_cancel_po'))+`<div class="dlg-body vn_db"><p class="t-body-m muted" style="margin-top:0">${t('vn_cancel_po_help')}</p><div class="form">${ta('cx',t('vn_cancel_reason'),{err:e.cx,a:'data-autofocus maxlength="500"'})}</div></div>${foot(t('vn_cancel_po'),'vn_cancelpook',{id:oid},t('vn_keep'))}`)}
function reviewDlg(oid,e={}){st.redraw=()=>reviewDlg(oid,e);const o=ord(oid);const r=+st.f.stars||0;
 openDlg(head(t('vn_rate_t',{n:vName(o.v)}))+`<div class="dlg-body vn_db"><div class="t-label-l vn_flbl">${t('vn_overall')}</div><div class="vn_starpick" role="radiogroup" aria-label="${t('vn_overall')}">${[1,2,3,4,5].map(i=>`<button type="button" class="icon-btn st" role="radio" aria-checked="${r===i}" aria-label="${t('vn_rating_n',{n:i})}" data-act="vn_star" data-v="${i}">${ms('star',i<=r?'fill':'')}</button>`).join('')}</div>
 ${e.stars?`<div class="t-body-s vn_errt">${esc(e.stars)}</div>`:''}<div class="form" style="margin-top:12px">${sw('ontime',t('vn_ontime_q'))}${ta('rvn',t('vn_review_note'),{a:'maxlength="1000"',help:t('vn_review_help')})}</div></div>${foot(t('vn_save'),'vn_reviewok',{id:oid})}`)}
function settingsDlg(e={}){st.redraw=()=>settingsDlg(e);
 openDlg(head(t('vn_rules'))+`<div class="dlg-body vn_db"><p class="t-body-m muted" style="margin-top:0">${t('vn_rules_help')}</p><div class="form">
 ${tf('sq',t('vn_s_quote'),{err:e.sq,a:'inputmode="decimal"',help:t('vn_s_quote_h')})}${tf('sm',t('vn_s_mgr'),{err:e.sm,a:'inputmode="decimal"',help:t('vn_s_mgr_h')})}${tf('sd',t('vn_s_dual'),{err:e.sd,a:'inputmode="decimal"',help:t('vn_s_dual_h')})}
 <div class="row2">${tf('sp',t('vn_s_prefix'),{err:e.sp,a:'maxlength="10"'})}${tf('ss',t('vn_s_start'),{type:'number',err:e.ss,a:'min="1" max="999999" inputmode="numeric"'})}</div></div></div>${foot(t('vn_save'),'vn_savesettings')}`)}

function printPo(o){const r=req(o.r)||{lines:[]},v=ven(o.v)||{},c=contactsOf(o.v)[0],org=MH.org||{};const rtl=MH.lang==='ar';
 const rows=r.lines.map(x=>`<tr><td>${esc(x.desc)}</td><td class="n">${x.qty}</td><td class="n">${fm(x.unit)}</td><td class="n">${fm(x.cents)}</td></tr>`).join('');
 const html=`<!doctype html><html lang="${MH.lang}" dir="${rtl?'rtl':'ltr'}"><head><meta charset="utf-8"><title>${esc(poNo(o))}</title><style>body{font-family:Cairo,system-ui,sans-serif;margin:40px;color:#1f1f1f}h1{font-size:22px;margin:0 0 4px}table{width:100%;border-collapse:collapse;margin-top:24px}th,td{border-bottom:1px solid #ccc;padding:8px;text-align:start}.n{text-align:end;font-variant-numeric:tabular-nums}.g{display:flex;gap:48px;margin-top:24px}.m{color:#555;font-size:13px}tfoot td{font-weight:700}</style></head><body>
 <h1>${t('vn_po_doc')} ${esc(poNo(o))}</h1><div class="m">${esc(org.name||'')}${org.city?' · '+esc(org.city):''} · ${esc(fDay(o.at))}</div>
 <div class="g"><div><b>${t('vn_vendor')}</b><br>${esc(v.name||'')}${v.addr?'<br>'+esc(v.addr):''}${c?'<br>'+esc(c.name):''}${v.email?'<br>'+esc(v.email):''}</div><div><b>${t('vn_ship_to')}</b><br>${esc(o.ship||org.name||'')}${o.exp?`<br>${t('vn_expected',{d:fDay(o.exp)})}`:''}</div></div>
 <table><thead><tr><th>${t('vn_item')}</th><th class="n">${t('vn_qty')}</th><th class="n">${t('vn_unit')}</th><th class="n">${t('vn_amount')}</th></tr></thead><tbody>${rows}</tbody><tfoot><tr><td colspan="3">${t('vn_total')}</td><td class="n">${fm(o.total)}</td></tr></tfoot></table>
 ${o.notes?`<p>${esc(o.notes)}</p>`:''}<p class="m">${t('vn_po_ref',{n:reqNo(r)})}</p><script>print()<\/script></body></html>`;
 const w=window.open(URL.createObjectURL(new Blob([html],{type:'text/html'})),'_blank');if(!w)snack(t('vn_popup'),'error')}

/* ---------- guided flows (MH.wizard) ----------
   Onboard a vendor: modeled on Ramp's and Procurify's vendor onboarding (details, then tax form, insurance and contract
   collected in order, reviewed before saving). Purchase request: modeled on Procurify's requisition flow and Ramp
   Procurement intake (items first, then quotes when the amount needs them, then the business reason, then a review that
   shows who must approve). Purchasing rules: first-time policy setup, one decision per step. */
const decideOp=r=>r.level==='manage'||canM()?'VnDecideRequestMgr':'VnDecideRequest';
const ensureRules=async()=>{if(M.s.saved)return;try{await MH.db.m('VnEnsureSettings',{})}catch(e){if(!/already set up/.test(e.message||''))throw e}};
const WZ={};
const fkey=(w,k)=>w+':'+k;
const fileOf=(w,v,k)=>v.files&&v.files[k]&&FILES[fkey(w,k)]&&FILES[fkey(w,k)].f.name===v.files[k]?FILES[fkey(w,k)]:null;
const dropFiles=w=>{for(const k in FILES)if(k.startsWith(w+':'))delete FILES[k]};
/* read only the inputs that exist on the current step */
const rd=map=>{const o={};for(const k in map){const x=MH.val(map[k]);if(x!==undefined)o[k]=x}return o};
const F=(o)=>MH.field(o);
const wsw=(w,id,on,lbl)=>`<div class="switch-row"><span class="t-body-l">${esc(lbl)}</span><button type="button" id="${id}" class="switch ${on?'on':''}" role="switch" aria-checked="${!!on}" aria-label="${esc(lbl)}" data-act="vn_wsw" data-w="${w}"></button></div>`;
const choice=(w,f,cur,opts)=>`<div class="vn_choice" role="radiogroup">${opts.map(([v,ic,lk,sk])=>`<button type="button" class="vn_ch st ${cur===v?'on':''}" role="radio" aria-checked="${cur===v}" data-act="vn_wpick" data-w="${w}" data-f="${f}" data-v="${v}"><span class="lead sq ${cur===v?'pri':'ter'}">${ms(ic)}</span><span class="grow"><span class="t-body-l">${t(lk)}</span>${sk?`<span class="t-body-s muted">${t(sk)}</span>`:''}</span>${cur===v?ms('check_circle','fill vn_chk2'):''}</button>`).join('')}</div>`;
function filePick(w,v,slot,lk,hk,sens){const f=fileOf(w,v,slot);
 return`<div class="vn_fpick"><div class="t-label-l">${t(lk)}</div>${f?`<div class="vn_fchip">${ms(f.src==='scan'?'document_scanner':'attach_file')}<span class="grow vn_ell t-body-m">${esc(f.f.name)}</span>${sens?`<span class="tag warn">${ms('lock')}${t('vn_sens')}</span>`:''}<button type="button" class="icon-btn st" data-act="vn_wfrm" data-w="${w}" data-k="${slot}" aria-label="${esc(t('vn_file_rm',{n:f.f.name}))}" title="${esc(t('vn_file_rm',{n:f.f.name}))}">${ms('close')}</button></div>`
  :`<div class="vn_facts"><label class="btn tonal has-icon st vn_flab" tabindex="0" role="button">${ms('upload_file')}<span>${t('vn_file_choose')}</span><input type="file" id="vw_file_${slot}" data-w="${w}" accept="${esc(MH.files.limits.accept)}" hidden></label><button type="button" class="btn outlined has-icon st" data-act="vn_wscan" data-w="${w}" data-k="${slot}">${ms('document_scanner')}${t('vn_file_scan')}</button></div>`}
 <div class="t-body-s muted">${t(hk)}</div></div>`}
const fileRow=(w,v,slot)=>{const f=fileOf(w,v,slot);return f?[t('vn_file'),esc(f.f.name)]:null};
/* upload the files picked in a wizard; uploads are not switched on everywhere yet, so failures are reported, not fatal */
async function uploadPicked(w,v,list){let err=null,n=0;for(const [slot,entity,id,sens,pre] of list){const x=fileOf(w,v,slot);if(!x)continue;
  try{await MH.files.upload({module:'vendors',entity,entityId:id},x.f,{name:(pre?pre+' · ':'')+x.f.name,sensitive:!!sens,source:x.src});n++}catch(e){err=err||e.message||t('vn_err')}}
 dropFiles(w);return{err,n}}
function openWz(k,initial,force){const w=WZ[k]||(WZ[k]=MH.wizard(WZC[k]()));if(w.hasDraft()&&!force)w.open();else{dropFiles(k);w.open(initial)}return w}
const redrawWz=k=>{const w=WZ[k];if(w){w.read();w.draw()}};
const dateIn=s=>!!pISO(s);

/* --- onboard a vendor --- */
const coiKinds=()=>Object.keys(KIND).map(k=>[k,L(KIND[k])]);
const WZC={};
WZC.v=()=>({id:'vendors.onboard',get title(){return t('vn_add_vendor')},get finishLabel(){return t('vn_wv_finish')},
 initial:{name:'',cat:'facilities',ph:'',email:'',web:'',addr:'',cn:'',w9:'none',w9on:'',ins:'later',ik:'gl',ii:'',il:'',is:'',ie:'',iai:false,con:'none',kt:'',ks:'',ke:'',kauto:false,km:'12',kn:'30',kval:'',files:{}},
 steps:[
  {id:'details',get title(){return t('vn_wv_details')},get sub(){return t('vn_wv_details_s')},
   render:(v,e)=>F({id:'vw_name',label:t('vn_vname'),value:v.name,err:e.name,autofocus:true,attrs:'maxlength="120" autocomplete="organization"'})+F({id:'vw_cat',label:t('vn_category'),kind:'select',value:v.cat,options:catOpts(),help:t('vn_wv_cat_h')})
    +F({id:'vw_cn',label:t('vn_wv_contact'),value:v.cn,optional:true,attrs:'maxlength="120" autocomplete="off"',help:t('vn_wv_contact_h')})
    +`<div class="row2">${F({id:'vw_ph',label:t('vn_phone'),kind:'tel',value:v.ph,err:e.ph,optional:true,attrs:'maxlength="40" autocomplete="off" inputmode="tel"'})}${F({id:'vw_email',label:t('vn_email'),kind:'email',value:v.email,err:e.email,optional:true,attrs:'maxlength="200" autocomplete="off"'})}</div>`
    +F({id:'vw_web',label:t('vn_website'),value:v.web,optional:true,attrs:'maxlength="200" autocomplete="off"'})+F({id:'vw_addr',label:t('vn_address'),value:v.addr,optional:true,attrs:'maxlength="300"'}),
   read:()=>rd({name:'vw_name',cat:'vw_cat',cn:'vw_cn',ph:'vw_ph',email:'vw_email',web:'vw_web',addr:'vw_addr'}),
   validate:v=>{const e={};if((v.name||'').length<2)e.name=t('vn_e_vname');else if(M.vendors.some(x=>x.name.toLowerCase()===v.name.toLowerCase()))e.name=t('vn_e_vdup');
    if(!phoneOk(v.ph))e.ph=t('vn_e_phone');if(!emailOk(v.email))e.email=t('vn_e_email');return e},
   summary:v=>[[t('vn_vname'),esc(v.name)],[t('vn_category'),esc(catN(v.cat))],[t('vn_wv_contact'),esc(v.cn)],[t('vn_phone'),esc(v.ph)],[t('vn_email'),esc(v.email)],v.web?[t('vn_website'),esc(v.web)]:null,v.addr?[t('vn_address'),esc(v.addr)]:null]},
  {id:'w9',get title(){return t('vn_w9')},get sub(){return t('vn_wv_w9_s')},
   render:(v,e)=>F({id:'vw_w9',label:t('vn_w9_status'),kind:'select',value:v.w9,options:['none','requested','received','notneeded'].map(k=>[k,t('vn_w9_'+k)]),help:t('vn_wv_w9h_'+v.w9),attrs:'data-w="v" data-redraw="1"'})
    +(v.w9==='received'?F({id:'vw_w9on',label:t('vn_w9_date'),kind:'date',value:v.w9on,err:e.w9on,attrs:`max="${iso(new Date())}"`})+filePick('v',v,'w9','vn_wv_w9file','vn_wv_w9file_h',true):'')
    +`<div class="phone-note vn_note0">${ms('lock')}<div class="t-body-s">${t('vn_w9_help')}</div></div>`,
   read:()=>rd({w9:'vw_w9',w9on:'vw_w9on'}),
   validate:v=>{const e={};if(v.w9==='received'){const d=pISO(v.w9on);if(!d)e.w9on=t('vn_e_w9date');else if(d>today())e.w9on=t('vn_e_past')}return e},
   summary:v=>[[t('vn_w9_status'),esc(t('vn_w9_'+v.w9))],v.w9==='received'?[t('vn_w9_date'),esc(fDay(pISO(v.w9on)))]:null,v.w9==='received'?fileRow('v',v,'w9'):null]},
  {id:'ins',get title(){return t('vn_wv_ins')},get sub(){return t('vn_wv_ins_s')},
   render:(v,e)=>choice('v','ins',v.ins,[['now','verified_user','vn_wv_ins_now','vn_wv_ins_now_s'],['later','schedule','vn_wv_later','vn_wv_ins_later_s']])
    +(v.ins==='now'?F({id:'vw_ik',label:t('vn_coverage'),kind:'select',value:v.ik,options:coiKinds()})+F({id:'vw_ii',label:t('vn_insurer'),value:v.ii,err:e.ii,attrs:'maxlength="120"'})
     +F({id:'vw_il',label:t('vn_limits_opt'),value:v.il,help:t('vn_limits_help'),attrs:'maxlength="200"'})
     +`<div class="row2">${F({id:'vw_is',label:t('vn_eff_opt'),kind:'date',value:v.is})}${F({id:'vw_ie',label:t('vn_exp'),kind:'date',value:v.ie,err:e.ie})}</div>`
     +wsw('v','vw_iai',v.iai,t('vn_ai_q'))+filePick('v',v,'coi','vn_wv_coifile','vn_wv_coifile_h',false):''),
   read:()=>rd({ik:'vw_ik',ii:'vw_ii',il:'vw_il',is:'vw_is',ie:'vw_ie',iai:'vw_iai'}),
   validate:v=>{if(v.ins!=='now')return null;const e={},ex=pISO(v.ie),sd=pISO(v.is);if((v.ii||'').length<2)e.ii=t('vn_e_insurer');if(!ex)e.ie=t('vn_e_exp');else if(sd&&ex<=sd)e.ie=t('vn_e_after_start');return e},
   summary:v=>v.ins!=='now'?[[t('vn_wv_ins'),esc(t('vn_wv_later'))]]:[[t('vn_coverage'),esc(L(KIND[v.ik]||KIND.other))],[t('vn_insurer'),esc(v.ii)],v.il?[t('vn_limits_opt'),esc(v.il)]:null,[t('vn_exp'),esc(fDay(pISO(v.ie)))],[t('vn_ai_q'),esc(t(v.iai?'vn_yes':'vn_no'))],fileRow('v',v,'coi')]},
  {id:'con',get title(){return t('vn_wv_con')},get sub(){return t('vn_wv_con_s')},
   render:(v,e)=>choice('v','con',v.con,[['none','handshake','vn_wv_con_none','vn_wv_con_none_s'],['now','contract','vn_wv_con_now','vn_wv_con_now_s']])
    +(v.con==='now'?F({id:'vw_kt',label:t('vn_con_title'),value:v.kt,err:e.kt,help:t('vn_con_title_h'),attrs:'maxlength="160"'})
     +`<div class="row2">${F({id:'vw_ks',label:t('vn_start'),kind:'date',value:v.ks,err:e.ks})}${F({id:'vw_ke',label:t('vn_end'),kind:'date',value:v.ke,err:e.ke,optional:!v.kauto})}</div>`
     +F({id:'vw_kval',label:t('vn_value_opt'),value:v.kval,err:e.kval,help:t('vn_money_h'),attrs:'inputmode="decimal"'})+wsw('v','vw_kauto',v.kauto,t('vn_auto_q'))
     +(v.kauto?`<div class="row2">${F({id:'vw_km',label:t('vn_renew_m'),kind:'number',value:v.km,err:e.km,attrs:'min="1" max="120" inputmode="numeric"'})}${F({id:'vw_kn',label:t('vn_notice_d'),kind:'number',value:v.kn,err:e.kn,help:t('vn_notice_h'),attrs:'min="0" max="365" inputmode="numeric"'})}</div>`:'')
     +filePick('v',v,'con','vn_wv_confile','vn_wv_confile_h',false):''),
   read:()=>rd({kt:'vw_kt',ks:'vw_ks',ke:'vw_ke',kval:'vw_kval',kauto:'vw_kauto',km:'vw_km',kn:'vw_kn'}),
   validate:v=>{if(v.con!=='now')return null;const e={},s=pISO(v.ks),en=v.ke?pISO(v.ke):null,m=parseInt(v.km,10),n=parseInt(v.kn,10);
    if((v.kt||'').length<3)e.kt=t('vn_e_ctitle');if(!s)e.ks=t('vn_e_date');if(v.ke&&!en)e.ke=t('vn_e_date');else if(en&&s&&en<=s)e.ke=t('vn_e_after_start');
    if(v.kval&&isNaN(pc(v.kval)))e.kval=t('vn_e_money');if(v.kauto&&!en)e.ke=t('vn_e_end_auto');if(v.kauto&&!(m>=1&&m<=120))e.km=t('vn_e_months');if(v.kauto&&!(n>=0&&n<=365))e.kn=t('vn_e_days');return e},
   summary:v=>v.con!=='now'?[[t('vn_wv_con'),esc(t('vn_wv_con_none'))]]:[[t('vn_con_title'),esc(v.kt)],[t('vn_start'),esc(fDay(pISO(v.ks)))],v.ke?[t('vn_end'),esc(fDay(pISO(v.ke)))]:null,v.kval?[t('vn_value_opt'),`<span class="num">${fm(pc(v.kval))}</span>`]:null,[t('vn_auto_q'),esc(v.kauto?t('vn_wv_renews',{m:v.km,n:v.kn}):t('vn_no'))],fileRow('v',v,'con')]}],
 onFinish:async v=>{let vid;
  try{vid=(await MH.db.m('VnCreateVendor',{name:v.name,category:v.cat,status:'active',website:v.web||null,phone:v.ph||null,email:v.email||null,address:v.addr||null,notes:null,w9Status:v.w9,w9On:v.w9==='received'?iso(pISO(v.w9on)):null})).vnVendor_insert.id}
  catch(e){snack(e.message||t('vn_err'),'error');return null}
  st.last.vcat=v.cat;let err=null;const step=async fn=>{try{await fn()}catch(e){err=err||e.message||t('vn_err')}};
  if(v.cn&&v.cn.length>=2)await step(()=>MH.db.m('VnAddContact',{vendorId:vid,name:v.cn,role:null,phone:v.ph||null,email:v.email||null,isPrimary:true}));
  if(v.ins==='now')await step(()=>MH.db.m('VnAddInsurance',{vendorId:vid,kind:v.ik,insurer:v.ii,limits:v.il||null,startsOn:pISO(v.is)?iso(pISO(v.is)):null,expiresOn:iso(pISO(v.ie)),additionalInsured:!!v.iai}));
  if(v.con==='now')await step(()=>MH.db.m('VnAddContract',{vendorId:vid,title:v.kt,startsOn:iso(pISO(v.ks)),endsOn:v.ke?iso(pISO(v.ke)):null,autoRenew:!!v.kauto,renewMonths:v.kauto?parseInt(v.km,10):12,noticeDays:v.kauto?parseInt(v.kn,10):30,valueCents:v.kval?pc(v.kval):0,notes:null}));
  const up=await uploadPicked('v',v,[...(v.w9==='received'?[['w9','w9',vid,true,'W-9']]:[]),...(v.ins==='now'?[['coi','vendor',vid,false,t('vn_coi_short')]]:[]),...(v.con==='now'?[['con','vendor',vid,false,t('vn_con_short')]]:[])]);
  await MH.refresh('vendors.');st.tab='dir';st.q='';st.dchip='all';show('vendor',vid);
  if(err)snack(t('vn_wv_partial',{e:err}),'error');else if(up.err)snack(t('vn_saved_nofile',{e:up.err}),'error');else snack(t('vn_vendor_added',{n:v.name}),'add_business');
  return true}});

/* --- purchase request --- */
const QN=3;
const rowsOf=v=>(v.rows||[]).filter(r=>(r.d||'').trim()||String(r.u||'').trim()).map(r=>{const q=parseInt(r.q,10),u=pc(r.u);return{description:(r.d||'').trim(),qty:q,unitCents:u,lineCents:q*u}});
const wTotal=v=>rowsOf(v).reduce((a,x)=>a+(isNaN(x.lineCents)?0:x.lineCents),0);
const overQ=v=>wTotal(v)>M.s.quote;
const quotesOf=v=>(v.quotes||[]).map((q,i)=>({...q,i})).filter(q=>q.v||String(q.amt||'').trim());
const vSel=(id,val,err,exclude=[])=>F({id,label:t('vn_vendor'),kind:'select',value:val,err,options:[['',t('vn_choose')],...venOpts('',false).filter(([x])=>!exclude.includes(x)),['__new',t('vn_new_vendor_opt')]],attrs:'data-w="r" data-redraw="1"'});
const vLabel=(id,nn)=>id==='__new'?nn:vName(id);
function canSend(v){if(!rowsOf(v).length)return'vn_wr_ns_items';if(overQ(v)){if(v.mode==='sole')return v.vendor?null:'vn_wr_ns_vendor';const q=quotesOf(v);return q.length>=QN&&v.chosen>=0&&q.some(x=>x.i===v.chosen)?null:'vn_wr_ns_quotes'}return v.vendor?null:'vn_wr_ns_vendor'}
WZC.r=()=>({id:'vendors.request',get title(){return t('vn_new_req')},get finishLabel(){return t('vn_wr_finish')},
 initial:{title:'',cat:'facilities',need:'',rows:[{d:'',q:'1',u:''},{d:'',q:'1',u:''}],vendor:'',nvn:'',mode:'quotes',quotes:Array.from({length:QN},()=>({v:'',nvn:'',amt:''})),chosen:-1,reason:'',sole:'',why:'',send:true,files:{}},
 steps:[
  {id:'items',get title(){return t('vn_wr_items')},get sub(){return t('vn_wr_items_s')},
   render:(v,e)=>F({id:'vr_title',label:t('vn_req_title'),value:v.title,err:e.title,help:t('vn_req_title_h'),autofocus:true,attrs:'maxlength="160"'})
    +`<div class="row2">${F({id:'vr_cat',label:t('vn_category'),kind:'select',value:v.cat,options:catOpts()})}${F({id:'vr_need',label:t('vn_needed'),kind:'date',value:v.need,err:e.need,optional:true,attrs:`min="${iso(new Date())}"`})}</div>`
    +`<div class="t-title-s">${t('vn_items')}</div>`+v.rows.map((r,i)=>`<div class="vn_rrow">${F({id:'vr_d'+i,label:t('vn_item'),value:r.d,err:e['r'+i],attrs:'maxlength="200"'})}${F({id:'vr_q'+i,label:t('vn_qty'),kind:'number',value:r.q,attrs:'min="1" step="1" inputmode="numeric"'})}${F({id:'vr_u'+i,label:t('vn_unit'),value:r.u,attrs:'inputmode="decimal"',help:i===0?t('vn_money_h'):''})}</div>`).join('')
    +(e.rows?`<div class="t-body-s vn_errt" role="alert">${esc(e.rows)}</div>`:'')+(v.rows.length<12?`<button type="button" class="btn text has-icon st" data-act="vn_wrow">${ms('add')}${t('vn_more_row')}</button>`:''),
   read:v=>{const o=rd({title:'vr_title',cat:'vr_cat',need:'vr_need'});o.rows=v.rows.map((r,i)=>({d:MH.val('vr_d'+i)??r.d,q:MH.val('vr_q'+i)??r.q,u:MH.val('vr_u'+i)??r.u}));return o},
   validate:v=>{const e={};if((v.title||'').length<3)e.title=t('vn_e_rtitle');if(v.need){const d=pISO(v.need);if(!d)e.need=t('vn_e_date');else if(d<today())e.need=t('vn_e_future')}
    v.rows.forEach((r,i)=>{const ds=(r.d||'').trim(),u=String(r.u||'').trim();if(!ds&&!u)return;const q=parseInt(r.q,10),uc=pc(u);if(ds.length<2||!(q>=1&&q<=100000)||isNaN(uc)||q*uc>100000000)e['r'+i]=t('vn_e_row',{n:i+1})});
    if(!Object.keys(e).some(k=>k[0]==='r'&&k!=='rows')&&!rowsOf(v).length)e.rows=t('vn_e_norows');return e},
   summary:v=>[[t('vn_req_title'),esc(v.title)],[t('vn_category'),esc(catN(v.cat))],[t('vn_needed'),v.need?esc(fDay(pISO(v.need))):''],
    [t('vn_items'),rowsOf(v).map(x=>`<div class="num">${esc(x.description)} · ${esc(t('vn_qty_x',{q:x.qty,u:fm(x.unitCents)}))}</div>`).join('')],[t('vn_total'),`<b class="num">${fm(wTotal(v))}</b>`]]},
  {id:'vendor',get title(){const w=WZ.r;return t(w&&overQ(w.v)?'vn_quotes':'vn_vendor')},
   render:(v,e)=>{const tot=fm(wTotal(v));
    if(!overQ(v))return`<p class="t-body-m muted vn_p0">${esc(t('vn_wr_v_s',{t:tot}))}</p>`+F({id:'vr_v',label:t('vn_vendor'),kind:'select',value:v.vendor,err:e.vendor,options:[['',t('vn_vendor_later')],...venOpts('',false),['__new',t('vn_new_vendor_opt')]],help:t('vn_wr_v_h'),attrs:'data-w="r" data-redraw="1"'})
     +(v.vendor==='__new'?F({id:'vr_nvn',label:t('vn_vname'),value:v.nvn,err:e.nvn,attrs:'maxlength="120"'}):'');
    const qs=v.quotes.map((q,i)=>{const others=v.quotes.filter((x,j)=>j!==i&&x.v&&x.v!=='__new').map(x=>x.v);const on=v.chosen===i;
     return`<div class="vn_qrow ${on?'on':''}"><div class="vn_qh"><span class="t-title-s">${t('vn_wr_quote_n',{n:i+1})}</span><button type="button" class="btn ${on?'tonal':'text'} has-icon st" role="radio" aria-checked="${on}" data-act="vn_wchoose" data-i="${i}">${ms(on?'radio_button_checked':'radio_button_unchecked')}${t(on?'vn_chosen':'vn_choose')}</button></div>
      <div class="row2">${vSel('vr_qv'+i,q.v,e['qv'+i],others)}${F({id:'vr_qa'+i,label:t('vn_quote_amt'),value:q.amt,err:e['qa'+i],attrs:'inputmode="decimal"'})}</div>${q.v==='__new'?F({id:'vr_qn'+i,label:t('vn_vname'),value:q.nvn,err:e['qn'+i],attrs:'maxlength="120"'}):''}${filePick('r',v,'q'+i,'vn_wr_qfile','vn_wr_qfile_h',false)}</div>`}).join('');
    return`<div class="phone-note vn_note0">${ms('request_quote')}<div class="t-body-m">${esc(t('vn_wr_q_s',{t:tot,a:fm(M.s.quote)}))}</div></div>`
     +choice('r','mode',v.mode,[['quotes','request_quote','vn_wr_m_quotes','vn_wr_m_quotes_s'],['sole','front_hand','vn_wr_m_sole','vn_wr_m_sole_s']])
     +(v.mode==='sole'?vSel('vr_v',v.vendor,e.vendor)+(v.vendor==='__new'?F({id:'vr_nvn',label:t('vn_vname'),value:v.nvn,err:e.nvn,attrs:'maxlength="120"'}):'')+F({id:'vr_sole',label:t('vn_sole_reason'),kind:'textarea',value:v.sole,err:e.sole,help:t('vn_wr_sole_h'),attrs:'maxlength="1000"'})
      :qs+(e.chosen?`<div class="t-body-s vn_errt" role="alert">${esc(e.chosen)}</div>`:'')+F({id:'vr_reason',label:t('vn_choose_why'),value:v.reason,err:e.reason,optional:v.chosen<0,help:t('vn_choose_help'),attrs:'maxlength="500"'}))},
   read:v=>{const o=rd({vendor:'vr_v',nvn:'vr_nvn',sole:'vr_sole',reason:'vr_reason'});o.quotes=v.quotes.map((q,i)=>({v:MH.val('vr_qv'+i)??q.v,amt:MH.val('vr_qa'+i)??q.amt,nvn:MH.val('vr_qn'+i)??q.nvn}));return o},
   validate:v=>{const e={};const newOk=(nm,k)=>{if((nm||'').length<2)e[k]=t('vn_e_vname');else if(M.vendors.some(x=>x.name.toLowerCase()===nm.toLowerCase()))e[k]=t('vn_e_vdup_pick')};
    if(!overQ(v)||v.mode==='sole'){if(v.vendor==='__new')newOk(v.nvn,'nvn');if(overQ(v)){if(!v.vendor)e.vendor=t('vn_e_vendor');if((v.sole||'').length<10)e.sole=t('vn_e_sole')}return e}
    const names=[];quotesOf(v).forEach(q=>{if(!q.v)e['qv'+q.i]=t('vn_e_vendor');else if(q.v==='__new'){newOk(q.nvn,'qn'+q.i);const n=(q.nvn||'').toLowerCase();if(names.includes(n))e['qn'+q.i]=t('vn_e_qdup');names.push(n)}if(isNaN(pc(q.amt)))e['qa'+q.i]=t('vn_e_money')});
    if(v.chosen>=0&&!quotesOf(v).some(q=>q.i===v.chosen))e.chosen=t('vn_e_chosen_empty');if(v.chosen>=0&&(v.reason||'').length<3)e.reason=t('vn_e_why');return e},
   summary:v=>{if(!overQ(v))return[[t('vn_vendor'),v.vendor?esc(vLabel(v.vendor,v.nvn)):esc(t('vn_vendor_later'))]];
    if(v.mode==='sole')return[[t('vn_vendor'),esc(vLabel(v.vendor,v.nvn))],[t('vn_sole_reason'),esc(v.sole)]];
    return[...quotesOf(v).map(q=>[t('vn_wr_quote_n',{n:q.i+1}),`${esc(vLabel(q.v,q.nvn))} · <span class="num">${fm(pc(q.amt)||0)}</span>${q.i===v.chosen?` <span class="tag ok">${t('vn_chosen')}</span>`:''}${fileOf('r',v,'q'+q.i)?`<div class="t-body-s muted">${ms('attach_file','vn_ic16')} ${esc(fileOf('r',v,'q'+q.i).f.name)}</div>`:''}`]),v.chosen>=0?[t('vn_choose_why'),esc(v.reason)]:null]}},
  {id:'why',get title(){return t('vn_why')},get sub(){return t('vn_wr_why_s')},
   render:(v,e)=>F({id:'vr_why',label:t('vn_why'),kind:'textarea',value:v.why,err:e.why,autofocus:true,help:t('vn_wr_why_h'),attrs:'maxlength="2000"'}),
   read:()=>rd({why:'vr_why'}),validate:v=>(v.why||'').length<5?{why:t('vn_e_why_req')}:null,summary:v=>[[t('vn_why'),esc(v.why)]]}],
 review:{render:v=>{const tot=wTotal(v),ru=rulesOf(tot),miss=canSend(v);
  return`<div class="card vn_rules" style="margin-bottom:12px"><div class="t-title-s">${t('vn_ru_t')}</div><div class="vn_rl">${ms(ru.mgr?'admin_panel_settings':'person_check')}<span>${t(ru.mgr?'vn_ru_mgr':'vn_ru_edit')}${ru.dual?' · '+t('vn_ru_two'):''}</span></div><div class="vn_rl">${ms('group_off')}<span>${t('vn_ru_sod')}</span></div></div>
   ${miss?`<div class="phone-note vn_note0">${ms('edit_note')}<div class="t-body-m">${t('vn_wr_draft_only',{x:t(miss)})}</div></div>`:wsw('r','vr_send',v.send!==false,t('vn_wr_send'))}`}},
 onFinish:async v=>{const rows=rowsOf(v),tot=wTotal(v),ru=rulesOf(tot),over=overQ(v),send=!canSend(v)&&MH.val('vr_send')!==false;let rid,err=null;
  const newV=async(nm)=>(await MH.db.m('VnCreateVendor',{name:nm,category:v.cat,status:'active',w9Status:'none'})).vnVendor_insert.id;
  try{rid=(await MH.db.m('VnCreateRequest',{title:v.title,category:v.cat,neededBy:v.need?iso(pISO(v.need)):null,justification:v.why||null})).vnRequest_insert.id}
  catch(e){snack(e.message||t('vn_err'),'error');return null}
  st.last.rcat=v.cat;const ups=[];
  try{for(const x of rows)await MH.db.m('VnAddLine',{requestId:rid,...x});
   if(over&&v.mode==='quotes'){let chosenId=null;for(const q of quotesOf(v)){const vid=q.v==='__new'?await newV(q.nvn):q.v;const r=await MH.db.m('VnAddQuote',{requestId:rid,vendorId:vid,amountCents:pc(q.amt),validUntil:null,notes:null});if(q.i===v.chosen)chosenId=r.vnQuote_insert.id;ups.push(['q'+q.i,'request',rid,false,t('vn_quote_short')+' · '+vLabel(q.v,q.nvn)])}
    if(chosenId)await MH.db.m('VnChooseQuote',{requestId:rid,id:chosenId,reason:v.reason})}
   else if(v.vendor){const vid=v.vendor==='__new'?await newV(v.nvn):v.vendor;await MH.db.m('VnSetRequestVendor',{id:rid,vendorId:vid})}
   if(send){await ensureRules();await MH.db.m('VnSubmitRequest',{id:rid,total:tot,quotesNeeded:ru.quotes,manager:ru.mgr,dual:ru.dual,soleSource:over&&v.mode==='sole'?v.sole:null})}}
  catch(e){err=e.message||t('vn_err')}
  const up=await uploadPicked('r',v,ups);
  await MH.refresh('vendors.');st.tab='req';show('req',rid);
  if(err)snack(t('vn_wr_partial',{e:err}),'error');else if(up.err)snack(t('vn_saved_nofile',{e:up.err}),'error');else snack(t(send?'vn_submitted':'vn_draft_saved'),send?'send':'edit_note');
  return true}});

/* --- purchasing rules (first-time setup) --- */
WZC.s=()=>({id:'vendors.rules',get title(){return t('vn_rules')},get finishLabel(){return t('vn_ws_finish')},
 initial:{sq:'5000',sm:'1000',sd:'10000',sp:'PO-',ss:'1001'},
 steps:[
  {id:'quotes',get title(){return t('vn_quotes')},get sub(){return t('vn_ws_q_s')},
   render:(v,e)=>F({id:'vs_sq',label:t('vn_s_quote'),value:v.sq,err:e.sq,autofocus:true,help:t('vn_ws_q_h'),attrs:'inputmode="decimal"'})+`<p class="t-body-s muted">${t('vn_ws_q_ref')}</p>`,
   read:()=>rd({sq:'vs_sq'}),validate:v=>isNaN(pc(v.sq))?{sq:t('vn_e_money')}:null,summary:v=>[[t('vn_s_quote'),`<span class="num">${fm(pc(v.sq))}</span>`]]},
  {id:'appr',get title(){return t('vn_ws_appr')},get sub(){return t('vn_ws_appr_s')},
   render:(v,e)=>F({id:'vs_sm',label:t('vn_s_mgr'),value:v.sm,err:e.sm,autofocus:true,help:t('vn_s_mgr_h'),attrs:'inputmode="decimal"'})+F({id:'vs_sd',label:t('vn_s_dual'),value:v.sd,err:e.sd,help:t('vn_s_dual_h'),attrs:'inputmode="decimal"'})+`<p class="t-body-s muted">${t('vn_ru_sod')}</p>`,
   read:()=>rd({sm:'vs_sm',sd:'vs_sd'}),validate:v=>{const e={},m=pc(v.sm),d=pc(v.sd);if(isNaN(m))e.sm=t('vn_e_money');if(isNaN(d))e.sd=t('vn_e_money');else if(!isNaN(m)&&d<m)e.sd=t('vn_e_dual');return e},
   summary:v=>[[t('vn_s_mgr'),`<span class="num">${fm(pc(v.sm))}</span>`],[t('vn_s_dual'),`<span class="num">${fm(pc(v.sd))}</span>`]]},
  {id:'num',get title(){return t('vn_ws_num')},get sub(){return t('vn_ws_num_s')},
   render:(v,e)=>`<div class="row2">${F({id:'vs_sp',label:t('vn_s_prefix'),value:v.sp,err:e.sp,autofocus:true,attrs:'maxlength="10"'})}${F({id:'vs_ss',label:t('vn_s_start'),kind:'number',value:v.ss,err:e.ss,attrs:'min="1" max="999999" inputmode="numeric"'})}</div>`,
   read:()=>rd({sp:'vs_sp',ss:'vs_ss'}),validate:v=>{const e={},s=parseInt(v.ss,10);if((v.sp||'').length>10)e.sp=t('vn_e_prefix');if(!(s>=1&&s<=999999))e.ss=t('vn_e_start');return e},
   summary:v=>[[t('vn_ws_first'),`<b class="num">${esc((v.sp||'')+parseInt(v.ss,10))}</b>`]]}],
 onFinish:async(v,btn)=>MH.mutate('VnSaveSettings',{quoteCents:pc(v.sq),managerCents:pc(v.sm),dualCents:pc(v.sd),poPrefix:(v.sp||'').trim(),poStart:parseInt(v.ss,10)},{btn,refresh:REF,success:t('vn_rules_saved'),icon:'tune'})});

/* wizard controls of this module */
const WZA={
 vn_wsw:(d,el)=>{const on=!el.classList.contains('on');el.classList.toggle('on',on);el.setAttribute('aria-checked',on);if(d.w&&WZ[d.w]&&['vw_kauto'].includes(el.id))redrawWz(d.w);if(el.id==='vr_send'&&WZ.r)WZ.r.v.send=on},
 vn_wpick:d=>{const w=WZ[d.w];if(!w)return;w.read();w.v[d.f]=d.v;w.errs={};w.draw()},
 vn_wrow:()=>{const w=WZ.r;if(!w)return;w.read();if(w.v.rows.length<12)w.v.rows.push({d:'',q:'1',u:''});w.draw();setTimeout(()=>{const i=MH.$('#vr_d'+(w.v.rows.length-1));i&&i.focus()},80)},
 vn_wchoose:d=>{const w=WZ.r;if(!w)return;w.read();const i=+d.i;w.v.chosen=w.v.chosen===i?-1:i;
  const qs=quotesOf(w.v).filter(q=>!isNaN(pc(q.amt)));if(w.v.chosen>=0&&!w.v.reason&&qs.length>1&&qs.every(q=>pc(q.amt)>=pc(w.v.quotes[i].amt)))w.v.reason=t('vn_lowest_reason');w.draw()},
 vn_wfrm:d=>{const w=WZ[d.w];if(!w)return;w.read();delete FILES[fkey(d.w,d.k)];const f={...w.v.files};delete f[d.k];w.v.files=f;w.draw()},
 vn_wscan:d=>{const w=WZ[d.w];if(!w)return;w.read();const back=()=>{w.open();if(w.mode==='resume')w.draw()};MH.closeDlg();
  MH.files.scan({name:t('vn_scan_name')+' '+iso(new Date()),onPdf:(blob,name)=>{FILES[fkey(d.w,d.k)]={f:new File([blob],name,{type:'application/pdf'}),src:'scan'};w.open();w.v.files={...w.v.files,[d.k]:name};w.draw()},onCancel:back})}};

/* ---------- actions ---------- */
const REF=['vendors.'];
/* one save: busy button, snackbar, reload keeping the page on screen, and close only the dialog the save started from */
const run=(op,vars,el,success,icon)=>MH.mutate(op,vars,{btn:el,success,icon,refresh:REF,close:'own'});
/* several saves in a row (fn throws on the first failure); same rules as run() */
const busy=async(el,fn)=>{const gen=MH.dlgGen(),fromDlg=MH.dlgIsOpen()&&!!(el&&el.closest&&el.closest('#dlg'));if(el){el.disabled=true;el.setAttribute('aria-busy','true')}
 let ok=false;try{await fn();ok=true}catch(e){snack(e.message||t('vn_err'),'error')}
 finally{await MH.refresh('vendors.');if(el&&el.isConnected){el.disabled=false;el.removeAttribute('aria-busy')}}
 if(ok&&fromDlg&&MH.dlgIsOpen()&&MH.dlgGen()===gen)closeDlg();render();return ok};
/* show a record page; open() is for a person's own click, show() for moving on after a save */
const show=(page,id)=>{st.page=page;st.id=id;st.f={};st.retry=null;if(MH.view!=='vendors')go('vendors');else render();window.scrollTo(0,0)};
const open=(page,id)=>{closeDlg();show(page,id)};
const errs=e=>Object.keys(e).length>0;
const dateOk=s=>!s||!!pISO(s);
const A={
 vn_retry:()=>{MH.invalidate('vendors.');render()},
 vn_tab:d=>{closeDlg();st.tab=d.v;st.page='main';if(MH.view!=='vendors')go('vendors');else render()},
 vn_back:()=>{st.page='main';st.f={};render();window.scrollTo(0,0)},
 vn_dchip:d=>{st.dchip=d.v;render()},vn_rchip:d=>{st.rchip=d.v;render()},vn_ochip:d=>{st.ochip=d.v;render()},vn_kchip:d=>{st.kchip=d.v;render()},
 vn_sper:d=>{st.sper=d.v;render()},vn_sgrp:d=>{st.sgrp=d.v;render()},
 vn_fsw:d=>{st.f[d.k]=!st.f[d.k];st.redraw&&st.redraw()},
 vn_ven:d=>open('vendor',d.id),vn_req:d=>open('req',d.id),vn_order:d=>open('order',d.id),
 /* vendors */
 vn_newvendor:()=>{closeDlg();openWz('v',{cat:st.last.vcat||'facilities',ks:iso(new Date())})},
 vn_editvendor:d=>{const v=ven(d.id);st.f={name:v.name,cat:v.cat,ph:v.ph,email:v.email,web:v.web,addr:v.addr,notes:v.notes,w9:v.w9,w9on:v.w9On?iso(v.w9On):''};vendorDlg(d.id)},
 vn_savevendor:async(d,el)=>{const e={},nm=trim('name');if(nm.length<2)e.name=t('vn_e_vname');else if(M.vendors.some(v=>v.name.toLowerCase()===nm.toLowerCase()&&v.id!==d.id))e.name=t('vn_e_vdup');
  if(!phoneOk(trim('ph')))e.ph=t('vn_e_phone');if(!emailOk(trim('email')))e.email=t('vn_e_email');
  const w9on=st.f.w9==='received'?pISO(st.f.w9on):null;if(st.f.w9==='received'&&!w9on)e.w9on=t('vn_e_w9date');else if(w9on&&w9on>today())e.w9on=t('vn_e_past');
  if(errs(e))return vendorDlg(d.id,e);
  const vars={name:nm,category:st.f.cat,website:orNull('web'),phone:orNull('ph'),email:orNull('email'),address:orNull('addr'),notes:orNull('notes'),w9Status:st.f.w9,w9On:w9on?iso(w9on):null};
  await run('VnUpdateVendor',{id:d.id,...vars},el,t('vn_saved'))},
 vn_vstatus:async(d,el)=>{await run('VnSetVendorStatus',{id:d.id,status:d.v,reason:null},el,t('vn_vs_saved_'+d.v),d.v==='preferred'?'star':'check_circle')},
 vn_block:d=>{st.f={reason:''};blockDlg(d.id)},
 vn_blockok:async(d,el)=>{const r=trim('reason');if(r.length<3)return blockDlg(d.id,{reason:t('vn_e_reason')});await run('VnSetVendorStatus',{id:d.id,status:'blocked',reason:r},el,t('vn_vs_saved_blocked'),'block')},
 vn_delvendor:d=>confirmDlg(t('vn_del_vendor'),t('vn_del_vendor_q',{n:vName(d.id)}),t('vn_delete'),'vn_delvendorok',{id:d.id}),
 vn_delvendorok:async(d,el)=>{if(await run('VnDeleteVendor',{id:d.id},el,t('vn_vendor_deleted'),'delete')){st.page='main';render()}},
 vn_newcontact:d=>{st.f={cpri:!contactsOf(d.v).length};contactDlg(d.v,'')},
 vn_editcontact:d=>{const c=M.contacts.find(x=>x.id===d.id);st.f={cn:c.name,cr:c.role,cp:c.ph,ce:c.email,cpri:c.pri};contactDlg(c.v,d.id)},
 vn_savecontact:async(d,el)=>{const e={},nm=trim('cn');if(nm.length<2)e.cn=t('vn_e_cname');if(!phoneOk(trim('cp')))e.cp=t('vn_e_phone');if(!emailOk(trim('ce')))e.ce=t('vn_e_email');if(errs(e))return contactDlg(d.v,d.id,e);
  const vars={name:nm,role:orNull('cr'),phone:orNull('cp'),email:orNull('ce'),isPrimary:!!st.f.cpri};
  if(d.id)await run('VnUpdateContact',{id:d.id,...vars},el,t('vn_saved'));else await run('VnAddContact',{vendorId:d.v,...vars},el,t('vn_contact_added'),'person_add')},
 vn_rmcontact:async(d,el)=>{await run('VnRemoveContact',{id:d.id},el,t('vn_removed'),'person_remove')},
 vn_newins:d=>{st.f={ik:st.last.ik||'gl',iai:false};insDlg(d.v,'')},
 vn_editins:d=>{const i=M.ins.find(x=>x.id===d.id);st.f={ik:i.kind,ii:i.insurer,il:i.limits,is:i.start?iso(i.start):'',ie:iso(i.exp),iai:i.ai};insDlg(i.v,d.id)},
 vn_saveins:async(d,el)=>{const e={},ins=trim('ii'),ex=pISO(st.f.ie),sd=pISO(st.f.is);if(ins.length<2)e.ii=t('vn_e_insurer');if(!ex)e.ie=t('vn_e_exp');else if(sd&&ex<=sd)e.ie=t('vn_e_after_start');if(errs(e))return insDlg(d.v,d.id,e);
  const vars={kind:st.f.ik,insurer:ins,limits:orNull('il'),startsOn:sd?iso(sd):null,expiresOn:iso(ex),additionalInsured:!!st.f.iai};
  st.last.ik=vars.kind;if(d.id)await run('VnUpdateInsurance',{id:d.id,...vars},el,t('vn_saved'));else await run('VnAddInsurance',{vendorId:d.v,...vars},el,t('vn_coi_added'),'add_moderator')},
 vn_rmins:async(d,el)=>{await run('VnRemoveInsurance',{id:d.id},el,t('vn_removed'),'delete')},
 vn_newcon:d=>{if(!M.vendors.length){snack(t('vn_e_vendor_first'),'info');return A.vn_newvendor()}st.f={kv:d.v||(st.page==='vendor'?st.id:(M.vendors.length===1?M.vendors[0].id:'')),ks:iso(new Date()),kauto:false,km:'12',kn:'30'};conDlg('')},
 vn_editcon:d=>{const k=M.cons.find(x=>x.id===d.id);st.f={kt:k.title,ks:iso(k.start),ke:k.end?iso(k.end):'',kval:k.value?c2s(k.value):'',kauto:k.auto,km:String(k.months),kn:String(k.notice),kst:k.status,kno:k.notes};conDlg(d.id)},
 vn_savecon:async(d,el)=>{const f=st.f,e={},ti=trim('kt'),s=pISO(f.ks),en=f.ke?pISO(f.ke):null,val=trim('kval')?pc(f.kval):0,m=parseInt(f.km,10),n=parseInt(f.kn,10);
  if(!d.id&&!ven(f.kv))e.kv=t('vn_e_vendor');if(ti.length<3)e.kt=t('vn_e_ctitle');if(!s)e.ks=t('vn_e_date');if(f.ke&&!en)e.ke=t('vn_e_date');else if(en&&s&&en<=s)e.ke=t('vn_e_after_start');
  if(isNaN(val))e.kval=t('vn_e_money');if(f.kauto&&!en)e.ke=t('vn_e_end_auto');if(f.kauto&&!(m>=1&&m<=120))e.km=t('vn_e_months');if(f.kauto&&!(n>=0&&n<=365))e.kn=t('vn_e_days');
  if(errs(e))return conDlg(d.id,e);
  const vars={title:ti,startsOn:iso(s),endsOn:en?iso(en):null,autoRenew:!!f.kauto,renewMonths:f.kauto?m:12,noticeDays:f.kauto?n:30,valueCents:val,notes:orNull('kno')};
  if(d.id)await run('VnUpdateContract',{id:d.id,...vars,status:f.kst||'active'},el,t('vn_saved'));else await run('VnAddContract',{vendorId:f.kv,...vars},el,t('vn_con_added'),'post_add')},
 vn_rmcon:d=>confirmDlg(t('vn_rm_con'),t('vn_rm_con_q'),t('vn_remove'),'vn_rmconok',{id:d.id}),
 vn_rmconok:async(d,el)=>{await run('VnRemoveContract',{id:d.id},el,t('vn_removed'),'delete')},
 vn_rmreview:async(d,el)=>{await run('VnRemoveReview',{id:d.id},el,t('vn_removed'),'delete')},
 /* requests */
 vn_newreq:d=>{closeDlg();const v=d&&d.v?ven(d.v):null;openWz('r',v?{vendor:v.id,cat:v.cat}:{cat:st.last.rcat||'facilities'},!!v)},
 vn_editreq:d=>{const r=req(d.id);st.f={rt:r.title,rc:r.cat,rv:r.v,rn:r.need?iso(r.need):'',rw:r.why};reqDlg(d.id)},
 vn_savereq:async(d,el)=>{const f=st.f,e={},ti=trim('rt'),need=f.rn?pISO(f.rn):null;if(ti.length<3)e.rt=t('vn_e_rtitle');if(f.rn&&!need)e.rn=t('vn_e_date');
  if(errs(e))return reqDlg(d.id,e);
  const vars={title:ti,category:f.rc,neededBy:need?iso(need):null,justification:orNull('rw')};
  const old=req(d.id);await busy(el,async()=>{await MH.db.m('VnUpdateRequest',{id:d.id,...vars});if(f.rv&&f.rv!==old.v)await MH.db.m('VnSetRequestVendor',{id:d.id,vendorId:f.rv});snack(t('vn_saved'))})},
 vn_addline:async(d,el)=>{const ds=trim('ld'),q=parseInt(st.f.lq??'1',10),u=pc(st.f.lu);
  if(ds.length<2)return snack(t('vn_e_item'),'error');if(!(q>=1&&q<=100000))return snack(t('vn_e_qty'),'error');if(isNaN(u))return snack(t('vn_e_money'),'error');if(q*u>100000000)return snack(t('vn_e_line_big'),'error');
  if(await run('VnAddLine',{requestId:st.id,description:ds,qty:q,unitCents:u,lineCents:q*u},el,t('vn_line_added'),'add')){st.f.ld='';st.f.lq='1';st.f.lu='';render();const i=MH.$('#vn_f_ld');i&&i.focus()}},
 vn_rmline:async(d,el)=>{const r=req(st.id),x=r.lines.find(l=>l.id===d.id);await run('VnRemoveLine',{requestId:st.id,id:d.id,qty:x.qty,lineCents:x.cents},el,t('vn_line_removed'),'delete')},
 vn_newquote:()=>{st.f={qv:'',qvc:req(st.id).cat};quoteDlg(st.id)},
 vn_savequote:async(d,el)=>{const f=st.f,e={},amt=pc(f.qa),nv=f.qv==='__new',nm=trim('qvn');
  if(!f.qv)e.qv=t('vn_e_vendor');if(nv&&nm.length<2)e.qvn=t('vn_e_vname');else if(nv&&M.vendors.some(v=>v.name.toLowerCase()===nm.toLowerCase()))e.qvn=t('vn_e_vdup_pick');
  if(isNaN(amt))e.qa=t('vn_e_money');if(errs(e))return quoteDlg(d.id,e);
  await busy(el,async()=>{let vid=f.qv;if(nv){const r=await MH.db.m('VnCreateVendor',{name:nm,category:f.qvc||'other',status:'active',w9Status:'none'});vid=r.vnVendor_insert.id}
   await MH.db.m('VnAddQuote',{requestId:d.id,vendorId:vid,amountCents:amt,validUntil:f.qd&&pISO(f.qd)?f.qd:null,notes:orNull('qn')});snack(t('vn_quote_added'),'request_quote')})},
 vn_rmquote:async(d,el)=>{await run('VnRemoveQuote',{requestId:st.id,id:d.id},el,t('vn_removed'),'delete')},
 vn_choose:d=>{const r=req(st.id),q=r.quotes.find(x=>x.id===d.id);const low=Math.min(...r.quotes.map(x=>x.amt));st.f={why:q.amt===low?t('vn_lowest_reason'):''};chooseDlg(d.id)},
 vn_chooseok:async(d,el)=>{const w=trim('why');if(w.length<3)return chooseDlg(d.id,{why:t('vn_e_why')});await run('VnChooseQuote',{requestId:st.id,id:d.id,reason:w},el,t('vn_chosen_ok'),'check_circle')},
 vn_submit:d=>{const r=req(d.id);if(!r.lines.length)return snack(t('vn_e_nolines'),'error');if(!r.v)return snack(t('vn_e_novendor'),'error');if(ven(r.v)&&ven(r.v).status==='blocked')return snack(t('vn_e_blocked'),'error');st.f={sole:r.sole};submitDlg(d.id)},
 vn_submitok:async(d,el)=>{const r=req(d.id),ru=rulesOf(r.total),need=ru.quotes&&!quoteOk(r);const sole=trim('sole');
  if(need&&sole.length<10)return submitDlg(d.id,{sole:t('vn_e_sole')});
  await busy(el,async()=>{await ensureRules();
   await MH.db.m('VnSubmitRequest',{id:d.id,total:r.total,quotesNeeded:ru.quotes,manager:ru.mgr,dual:ru.dual,soleSource:need?sole:null});snack(t('vn_submitted'),'send')})},
 vn_decide:d=>{st.f={dn:''};decideDlg(d.id,d.v)},
 vn_decideok:async(d,el)=>{const r=req(d.id),n=trim('dn');if(d.v!=='approved'&&n.length<3)return decideDlg(d.id,d.v,{dn:t('vn_e_note')});
  await run(decideOp(r),{id:d.id,round:r.round,decision:d.v,note:n},el,t('vn_dok_'+d.v),d.v==='approved'?'thumb_up':'undo')},
 vn_pick:d=>{const i=st.pick.indexOf(d.id);if(i<0)st.pick.push(d.id);else st.pick.splice(i,1);render()},
 vn_pickall:()=>{const all=M.reqs.filter(canDecide).map(r=>r.id);st.pick=st.pick.length===all.length?[]:all;render()},
 vn_bulkappr:()=>{st.pick=st.pick.filter(id=>{const r=req(id);return r&&canDecide(r)});if(!st.pick.length)return snack(t('vn_pick_help'),'info');st.f={dn:''};bulkDlg()},
 vn_bulkok:async(d,el)=>{const ids=st.pick.slice(),n=trim('dn');let done=0,err=null;
  await busy(el,async()=>{for(const id of ids){const r=req(id);if(!r||!canDecide(r))continue;try{await MH.db.m(decideOp(r),{id,round:r.round,decision:'approved',note:n});done++}catch(e){err=err||e}}
   st.pick=[];if(err&&!done)throw err;snack(err?t('vn_bulk_part',{a:done,b:ids.length,e:err.message}):t('vn_bulk_ok',{n:done}),err?'error':'thumb_up')})},
 vn_cancelreq:d=>confirmDlg(t('vn_cancel_req'),t('vn_cancel_req_q'),t('vn_cancel_req'),'vn_cancelreqok',{id:d.id}),
 vn_cancelreqok:async(d,el)=>{await run('VnCancelRequest',{id:d.id},el,t('vn_req_cancelled'),'cancel')},
 vn_issue:d=>{st.f={oe:'',os:st.last.ship||'',on:''};issueDlg(d.id)},
 vn_issueok:async(d,el)=>{const oe=st.f.oe?pISO(st.f.oe):null;if(st.f.oe&&!oe)return issueDlg(d.id,{oe:t('vn_e_date')});
  if(trim('os'))st.last.ship=trim('os');
  const r=await run('VnIssueOrder',{requestId:d.id,expectedOn:oe?iso(oe):null,shipTo:orNull('os'),notes:orNull('on')},el,t('vn_po_issued'),'receipt_long');
  if(r){await MH.refresh('vendors.');show('order',r.vnOrder_insert.id)}},
 /* orders */
 vn_sent:async(d,el)=>{await run('VnMarkOrderSent',{id:d.id},el,t('vn_sent_ok'),'outgoing_mail')},
 vn_editpo:d=>{const o=ord(d.id);st.f={oe:o.exp?iso(o.exp):'',os:o.ship,on:o.notes};editPoDlg(d.id)},
 vn_savepo:async(d,el)=>{const oe=st.f.oe?pISO(st.f.oe):null;if(st.f.oe&&!oe)return editPoDlg(d.id,{oe:t('vn_e_date')});await run('VnUpdateOrder',{id:d.id,expectedOn:oe?iso(oe):null,shipTo:orNull('os'),notes:orNull('on')},el,t('vn_saved'))},
 vn_print:d=>printPo(ord(d.id)),
 vn_receive:d=>{const o=ord(d.id),r=req(o.r);st.f={rd:iso(new Date()),rn:''};r.lines.forEach(x=>{if(x.qty>x.got)st.f['rq_'+x.id]=String(x.qty-x.got)});receiveDlg(d.id)},
 vn_receiveok:async(d,el)=>{const o=ord(d.id),r=req(o.r),e={};const rd=pISO(st.f.rd);if(!rd)e.rd=t('vn_e_date');else if(rd>today())e.rd=t('vn_e_past');
  const todo=[];for(const x of r.lines.filter(l=>l.qty>l.got)){const s=String(st.f['rq_'+x.id]??'').trim();if(!s||s==='0')continue;const q=parseInt(s,10);if(!(q>=1&&q<=x.qty-x.got)){e.rq=t('vn_e_rq',{d:x.desc,n:x.qty-x.got});break}todo.push([x,q])}
  if(!todo.length&&!e.rq)e.rq=t('vn_e_rq_none');if(errs(e))return receiveDlg(d.id,e);
  await busy(el,async()=>{for(const [x,q] of todo)await MH.db.m('VnReceive',{orderId:o.id,requestId:o.r,lineId:x.id,qty:q,receivedOn:iso(rd),note:orNull('rn')});snack(t('vn_rcv_ok',{n:todo.reduce((a,[,q])=>a+q,0)}),'inventory')})},
 vn_closepo:d=>{st.f={cn:''};closePoDlg(d.id)},
 vn_closeok:async(d,el)=>{const o=ord(d.id),n=trim('cn');if(o.status==='partial'&&n.length<3)return closePoDlg(d.id,{cn:t('vn_e_close')});await run('VnCloseOrder',{id:d.id,note:n||null},el,t('vn_closed_ok'),'task_alt')},
 vn_cancelpo:d=>{st.f={cx:''};cancelPoDlg(d.id)},
 vn_cancelpook:async(d,el)=>{const o=ord(d.id),n=trim('cx');if(n.length<3)return cancelPoDlg(d.id,{cx:t('vn_e_cancel')});await run('VnCancelOrder',{id:d.id,requestId:o.r,note:n},el,t('vn_po_cancelled'),'cancel')},
 vn_review:d=>{const o=ord(d.id);st.f={stars:0,ontime:!o.exp||!o.rcpts.length||o.rcpts.every(x=>!x.on||x.on<=o.exp),rvn:''};reviewDlg(d.id)},
 vn_star:d=>{st.f.stars=+d.v;st.redraw&&st.redraw()},
 vn_reviewok:async(d,el)=>{const o=ord(d.id);if(!(st.f.stars>=1))return reviewDlg(d.id,{stars:t('vn_e_stars')});await run('VnAddReview',{orderId:o.id,vendorId:o.v,rating:st.f.stars,onTime:!!st.f.ontime,note:orNull('rvn')},el,t('vn_review_ok'),'reviews')},
 /* settings */
 vn_settings:()=>{if(!M.s.saved)return A.vn_rulesWiz();const s=M.s;st.f={sq:c2s(s.quote),sm:c2s(s.mgr),sd:c2s(s.dual),sp:s.prefix,ss:String(s.start)};settingsDlg()},
 vn_rulesWiz:()=>{if(!canM())return snack(t('vn_ob_rules_ask'),'info');closeDlg();const s=M.s;openWz('s',{sq:c2s(s.quote),sm:c2s(s.mgr),sd:c2s(s.dual),sp:s.prefix,ss:String(s.start)})},
 vn_obpo:()=>{const r=M.reqs.find(x=>x.status==='approved');if(r)return open('req',r.id);snack(t('vn_ob_po_wait'),'info');st.rchip='open';A.vn_tab({v:'req'})},
 vn_savesettings:async(d,el)=>{const f=st.f,e={},q=pc(f.sq),m=pc(f.sm),du=pc(f.sd),s=parseInt(f.ss,10),p=String(f.sp??'').trim();
  if(isNaN(q))e.sq=t('vn_e_money');if(isNaN(m))e.sm=t('vn_e_money');if(isNaN(du))e.sd=t('vn_e_money');else if(!isNaN(m)&&du<m)e.sd=t('vn_e_dual');
  if(p.length>10)e.sp=t('vn_e_prefix');if(!(s>=1&&s<=999999))e.ss=t('vn_e_start');if(errs(e))return settingsDlg(e);
  await run('VnSaveSettings',{quoteCents:q,managerCents:m,dualCents:du,poPrefix:p,poStart:s},el,t('vn_rules_saved'),'tune')},
 ...WZA
};

/* ---------- i18n ---------- */
const W={mod_vendors:['Vendors and purchasing','الموردون والمشتريات'],mod_vendors_d:['Vendor directory, purchase requests, approvals, purchase orders and receiving','دليل الموردين وطلبات الشراء والموافقات وأوامر الشراء والاستلام'],
vn_tab_dir:['Directory','الدليل'],vn_tab_req:['Requests','الطلبات'],vn_tab_po:['Purchase orders','أوامر الشراء'],vn_tab_con:['Contracts','العقود'],vn_tab_spend:['Spending','الإنفاق'],
vn_m_pending:['Waiting for approval','بانتظار الموافقة'],vn_m_open:['Open orders','أوامر مفتوحة'],vn_m_spend:['Ordered this year','المطلوب هذا العام'],
vn_rules:['Purchasing rules','قواعد الشراء'],vn_add_vendor:['Add vendor','إضافة مورد'],vn_new_req:['New purchase request','طلب شراء جديد'],vn_add_con:['Add contract','إضافة عقد'],
vn_e_ven:['No vendors yet','لا يوجد موردون بعد'],vn_e_ven_s:['Add the companies you buy from to keep their contacts, insurance and contracts in one place.','أضف الشركات التي تشتري منها لتحفظ جهات الاتصال والتأمين والعقود في مكان واحد.'],
vn_find_ven:['Search vendors, categories or contacts','ابحث عن مورد أو فئة أو جهة اتصال'],vn_dc_all:['Active','النشطون'],vn_dc_preferred:['Preferred','المفضّلون'],vn_dc_attn:['Needs attention','تحتاج متابعة'],vn_dc_blocked:['Blocked','المحظورون'],
vn_no_match:['Nothing matches. Try another filter or search.','لا نتائج. جرّب تصفية أو بحثًا آخر.'],vn_coi_expired:['Insurance expired','انتهى التأمين'],vn_coi_soon:['Insurance expiring','التأمين قارب على الانتهاء'],vn_w9_missing:['No W-9','لا يوجد W-9'],
vn_vs_active:['Active','نشط'],vn_vs_preferred:['Preferred','مفضّل'],vn_vs_blocked:['Blocked','محظور'],
vn_edit_vendor:['Edit vendor','تعديل المورد'],vn_mark_pref:['Mark as preferred','تعيين كمفضّل'],vn_unmark_pref:['Remove preferred','إلغاء التفضيل'],vn_block:['Block vendor','حظر المورد'],vn_unblock:['Unblock','إلغاء الحظر'],
vn_blocked_t:['Blocked:','محظور:'],vn_category:['Category','الفئة'],vn_phone:['Phone','الهاتف'],vn_email:['Email','البريد الإلكتروني'],vn_website:['Website','الموقع الإلكتروني'],vn_address:['Address','العنوان'],
vn_w9:['Form W-9','نموذج W-9'],vn_w9_none:['Not on file','غير موجود'],vn_w9_requested:['Requested','مطلوب من المورد'],vn_w9_received:['On file','موجود'],vn_w9_notneeded:['Not needed','غير مطلوب'],vn_w9_recv_on:['On file since {d}','موجود منذ {d}'],
vn_spend_all:['Ordered to date','إجمالي المطلوب حتى الآن'],vn_notes:['Notes','ملاحظات'],vn_contacts:['Contacts','جهات الاتصال'],vn_add_contact:['Add contact','إضافة جهة اتصال'],vn_edit_contact:['Edit contact','تعديل جهة الاتصال'],vn_primary:['Primary','الرئيسية'],
vn_e_contacts:['No contacts yet.','لا توجد جهات اتصال بعد.'],vn_coi:['Insurance certificates','شهادات التأمين'],vn_add_coi:['Add certificate','إضافة شهادة'],vn_edit_coi:['Edit certificate','تعديل الشهادة'],vn_e_coi:['No certificate on file.','لا توجد شهادة محفوظة.'],
vn_expired_on:['Expired {d}','انتهت في {d}'],vn_expires_on:['Expires {d}','تنتهي في {d}'],vn_valid_to:['Valid to {d}','سارية حتى {d}'],vn_ai_yes:['Masjid is additional insured','المسجد مؤمَّن إضافي'],
vn_contracts:['Contracts','العقود'],vn_e_con_v:['No contracts with this vendor.','لا عقود مع هذا المورد.'],vn_orders_v:['Orders','الطلبيات'],vn_e_po_v:['No purchase orders yet.','لا أوامر شراء بعد.'],
vn_perf:['Ratings','التقييمات'],vn_e_perf:['Rate the vendor after a delivery to build a track record.','قيّم المورد بعد كل استلام لبناء سجل أدائه.'],vn_on_time:['On time','في الموعد'],vn_late:['Late','متأخر'],vn_remove:['Remove','إزالة'],
vn_del_vendor:['Delete vendor','حذف المورد'],vn_del_vendor_q:['Delete {n}? Their contacts, certificates and contracts are deleted too. This cannot be undone.','حذف {n}؟ ستُحذف جهات الاتصال والشهادات والعقود أيضًا، ولا يمكن التراجع.'],vn_delete:['Delete','حذف'],vn_vendor_deleted:['Vendor deleted','حُذف المورد'],
vn_rating_n:['{n} of 5 stars','{n} من 5 نجوم'],
vn_e_req:['No purchase requests yet','لا توجد طلبات شراء بعد'],vn_e_req_s:['Anyone with Edit access can ask to buy something. An approver reviews it before a purchase order is issued.','يمكن لمن لديه صلاحية التعديل طلب شراء، ويراجعه معتمِد قبل إصدار أمر الشراء.'],
vn_rc_todo:['Needs your approval','بانتظار موافقتك'],vn_rc_mine:['Mine','طلباتي'],vn_rc_open:['In progress','قيد الإجراء'],vn_rc_all:['All','الكل'],vn_none_todo:['Nothing is waiting for your approval.','لا شيء بانتظار موافقتك.'],
vn_needed_by:['Needed by {d}','مطلوب قبل {d}'],vn_your_turn:['Your approval','موافقتك'],
vn_rs_draft:['Draft','مسودة'],vn_rs_pending:['Waiting for approval','بانتظار الموافقة'],vn_rs_returned:['Returned for changes','أُعيد للتعديل'],vn_rs_approved:['Approved','معتمد'],vn_rs_rejected:['Declined','مرفوض'],vn_rs_ordered:['Ordered','صدر أمر شراء'],vn_rs_cancelled:['Cancelled','ملغى'],
vn_ru_t:['What this request needs','ما يحتاجه هذا الطلب'],vn_ru_edit:['Approval by someone with Edit access','موافقة شخص لديه صلاحية التعديل'],vn_ru_mgr:['Approval by a purchasing manager','موافقة مدير المشتريات'],vn_ru_two:['two different approvers','معتمِدان مختلفان'],
vn_ru_q_no:['No quotes needed at or below {a}','لا حاجة لعروض أسعار حتى {a}'],vn_ru_q_sole:['Sole source: reason given instead of quotes','مصدر وحيد: ذُكر السبب بدل العروض'],vn_ru_q_ok:['{n} quotes, one chosen','{n} عروض أسعار، واختير أحدها'],
vn_ru_q_need:['Above {a}: 3 quotes with one chosen ({n} so far)','فوق {a}: ثلاثة عروض أسعار مع اختيار أحدها (حتى الآن {n})'],vn_ru_sod:['The requester cannot approve their own request','لا يجوز لصاحب الطلب اعتماد طلبه'],
vn_qty_x:['{q} × {u}','{q} × {u}'],vn_remove_line:['Remove line','إزالة البند'],vn_item:['Item','البند'],vn_qty:['Qty','الكمية'],vn_unit:['Unit price','سعر الوحدة'],vn_add:['Add','إضافة'],vn_amount:['Amount','المبلغ'],
vn_quotes:['Quotes','عروض الأسعار'],vn_add_quote:['Add quote','إضافة عرض سعر'],vn_quotes_help:['Above {a}, get at least 3 quotes and choose one, or give a sole-source reason when you submit.','فوق {a} اجمع ثلاثة عروض على الأقل واختر أحدها، أو اذكر سبب المصدر الوحيد عند الإرسال.'],
vn_valid_until:['Valid until {d}','ساري حتى {d}'],vn_lowest:['Lowest','الأقل سعرًا'],vn_chosen:['Chosen','المختار'],vn_choose:['Choose','اختيار'],vn_e_quotes:['No quotes yet.','لا عروض بعد.'],vn_reason_x:['Reason: {r}','السبب: {r}'],
vn_q_diff:['The chosen quote is {q} and the items add up to {t}. Adjust the items so the approver sees the real amount.','العرض المختار {q} ومجموع البنود {t}. عدّل البنود ليرى المعتمِد المبلغ الحقيقي.'],
vn_history:['Decisions','القرارات'],vn_dec_approved:['Approved','وافق'],vn_dec_returned:['Returned','أعاده للتعديل'],vn_dec_rejected:['Declined','رفض'],vn_someone:['Unknown','غير معروف'],
vn_cancel_req:['Cancel request','إلغاء الطلب'],vn_submit:['Submit for approval','إرسال للموافقة'],vn_decline:['Decline','رفض'],vn_return:['Return for changes','إعادة للتعديل'],vn_approve:['Approve','موافقة'],
vn_wait_other:['Waiting for another approver ({n} needed). You cannot approve your own request.','بانتظار معتمِد آخر (المطلوب {n}). لا يمكنك اعتماد طلبك.'],vn_wait_second:['You approved. Waiting for a second approver.','وافقتَ. بانتظار معتمِد ثانٍ.'],
vn_wait_mgr:['Waiting for a purchasing manager to approve.','بانتظار موافقة مدير المشتريات.'],vn_wait_n:['Waiting for approval ({n} needed).','بانتظار الموافقة (المطلوب {n}).'],vn_issue:['Create purchase order','إنشاء أمر شراء'],vn_open_po:['Open {n}','فتح {n}'],
vn_returned_t:['Returned for changes:','أُعيد للتعديل:'],vn_vendor:['Vendor','المورد'],vn_no_vendor:['Not chosen yet','لم يُختر بعد'],vn_requester:['Requested by','مقدّم الطلب'],vn_needed:['Needed by','مطلوب قبل'],vn_why:['Reason for purchase','سبب الشراء'],vn_sole:['Sole-source reason','سبب المصدر الوحيد'],
vn_edit_req:['Edit request','تعديل الطلب'],vn_items:['Items','البنود'],vn_total:['Total','الإجمالي'],vn_e_lines:['Add the items you need below.','أضف البنود المطلوبة أدناه.'],
vn_e_po:['No purchase orders yet','لا توجد أوامر شراء بعد'],vn_e_po_s:['A purchase order is created from an approved request. It gets the next PO number.','يُنشأ أمر الشراء من طلب معتمد، ويأخذ الرقم التالي في التسلسل.'],vn_see_approved:['See approved requests','عرض الطلبات المعتمدة'],
vn_oc_open:['Open','مفتوحة'],vn_oc_received:['Received','مستلمة'],vn_oc_closed:['Closed','مغلقة'],vn_oc_all:['All','الكل'],
vn_os_issued:['Issued','صادر'],vn_os_partial:['Partly received','مستلم جزئيًا'],vn_os_received:['Received','مستلم'],vn_os_closed:['Closed','مغلق'],vn_os_cancelled:['Cancelled','ملغى'],
vn_late_since:['Late since {d}','متأخر منذ {d}'],vn_expected:['Expected {d}','متوقع في {d}'],vn_got_of:['{a} of {b} received','استُلم {a} من {b}'],vn_rcv_x:['Received {q}: {d}','استُلم {q}: {d}'],
vn_cancel_po:['Cancel order','إلغاء الأمر'],vn_close_short:['Close short','إغلاق دون اكتمال'],vn_receive:['Receive items','استلام البنود'],vn_close_po:['Close order','إغلاق الأمر'],vn_rate:['Rate vendor','تقييم المورد'],
vn_print:['Print or save as PDF','طباعة أو حفظ PDF'],vn_edit_po:['Edit delivery details','تعديل تفاصيل التسليم'],
vn_w9_warn:['No W-9 on file for this vendor. Ask for one before Finance pays them.','لا يوجد نموذج W-9 لهذا المورد. اطلبه قبل أن يدفع له قسم المالية.'],
vn_from_req:['Request','الطلب'],vn_issued_on:['Issued','تاريخ الإصدار'],vn_expected_l:['Expected delivery','موعد التسليم المتوقع'],vn_ship_to:['Deliver to','التسليم إلى'],vn_sent:['Sent to vendor','الإرسال إلى المورد'],
vn_sent_on:['Marked as sent on {d}','عُلِّم كمُرسَل في {d}'],vn_not_sent:['Not marked as sent','لم يُعلَّم كمُرسَل'],vn_mark_sent:['Mark as sent','تعليم كمُرسَل'],vn_cancel_reason:['Reason for cancelling','سبب الإلغاء'],vn_close_reason:['Closing note','ملاحظة الإغلاق'],
vn_lines:['Order lines','بنود الأمر'],vn_deliveries:['Deliveries','عمليات الاستلام'],vn_e_rcv:['Nothing received yet.','لم يُستلم شيء بعد.'],vn_rating:['Rating','التقييم'],
vn_ap_note:['Bills and payments for this order are handled in Finance.','الفواتير والدفعات لهذا الأمر تُدار في قسم المالية.'],
vn_e_con:['No contracts yet','لا توجد عقود بعد'],vn_e_con_s:['Track service agreements so you can cancel or renegotiate before they renew on their own.','تابع عقود الخدمة لتتمكن من إلغائها أو التفاوض قبل تجديدها التلقائي.'],
vn_kc_active:['Active','السارية'],vn_kc_attn:['Action needed','تحتاج إجراء'],vn_kc_ended:['Ended','المنتهية'],vn_kc_all:['All','الكل'],
vn_k_ended:['Ended','منتهٍ'],vn_k_open:['No end date','بلا تاريخ انتهاء'],vn_k_lapsed:['End date passed: update or end it','انقضى تاريخ الانتهاء: حدّثه أو أنهِ العقد'],vn_k_notice:['Give notice by {d} or it renews','أرسل الإشعار قبل {d} وإلا يتجدد'],
vn_k_notice_past:['Notice date passed: it will renew','فات موعد الإشعار: سيتجدد العقد'],vn_k_ending:['Ends {d}','ينتهي في {d}'],vn_k_auto:['Renews automatically','يتجدد تلقائيًا'],vn_k_active:['Active','ساري'],
vn_term:['{a} to {b}','من {a} إلى {b}'],vn_since:['Since {d}','منذ {d}'],
vn_sp_year:['This year','هذا العام'],vn_sp_12m:['Last 12 months','آخر 12 شهرًا'],vn_sp_all:['All time','كل الفترات'],vn_sg_vendor:['By vendor','حسب المورد'],vn_sg_cat:['By category','حسب الفئة'],
vn_committed:['Ordered on purchase orders','المطلوب بأوامر الشراء'],vn_po_n:['{n} orders','عدد الأوامر: {n}'],vn_e_spend:['No orders in this period','لا أوامر في هذه الفترة'],vn_e_spend_s:['Spending appears here once purchase orders are issued.','يظهر الإنفاق هنا بعد إصدار أوامر الشراء.'],
vn_spend_note:['Based on purchase orders issued (cancelled orders excluded). Actual payments are recorded in Finance.','مبني على أوامر الشراء الصادرة (دون الملغاة). الدفعات الفعلية تُسجَّل في المالية.'],
vn_keep:['Keep','إبقاء'],vn_cancel:['Cancel','إلغاء'],vn_save:['Save','حفظ'],vn_vname:['Vendor name','اسم المورد'],vn_status:['Status','الحالة'],vn_phone_opt:['Phone (optional)','الهاتف (اختياري)'],vn_email_opt:['Email (optional)','البريد الإلكتروني (اختياري)'],
vn_website_opt:['Website (optional)','الموقع الإلكتروني (اختياري)'],vn_address_opt:['Address (optional)','العنوان (اختياري)'],vn_notes_opt:['Notes (optional)','ملاحظات (اختياري)'],
vn_w9_help:['Record only whether the form is on file and when. Never type the tax ID number here.','سجّل فقط وجود النموذج وتاريخه. لا تكتب الرقم الضريبي هنا أبدًا.'],vn_w9_status:['W-9 status','حالة W-9'],vn_w9_date:['Date received','تاريخ الاستلام'],
vn_block_t:['Block {n}?','حظر {n}؟'],vn_block_help:['A blocked vendor cannot be quoted on new requests or sent purchase orders. Its history stays.','لا يمكن طلب عروض من المورد المحظور ولا إصدار أوامر شراء له، ويبقى سجله محفوظًا.'],vn_block_reason:['Why are you blocking this vendor?','لماذا تحظر هذا المورد؟'],
vn_cname:['Name','الاسم'],vn_role_opt:['Role (optional)','الدور (اختياري)'],vn_primary_q:['Primary contact','جهة الاتصال الرئيسية'],
vn_coi_help:['Copy the details from the vendor’s certificate of insurance (for example an ACORD 25).','انسخ البيانات من شهادة تأمين المورد (مثل نموذج ACORD 25).'],vn_coverage:['Coverage','نوع التغطية'],vn_insurer:['Insurance company','شركة التأمين'],
vn_limits_opt:['Limits (optional)','حدود التغطية (اختياري)'],vn_limits_help:['As written, for example $1,000,000 each occurrence','كما وردت، مثل 1,000,000 دولار لكل حادث'],vn_eff_opt:['Effective date (optional)','تاريخ السريان (اختياري)'],vn_exp:['Expiration date','تاريخ الانتهاء'],
vn_ai_q:['The masjid is named as additional insured','المسجد مذكور كمؤمَّن إضافي'],
vn_edit_con:['Edit contract','تعديل العقد'],vn_con_title:['What the contract covers','موضوع العقد'],vn_con_title_h:['For example: Weekly janitorial service','مثال: خدمة النظافة الأسبوعية'],vn_start:['Start date','تاريخ البدء'],vn_end_opt:['End date (optional)','تاريخ الانتهاء (اختياري)'],
vn_value_opt:['Contract value (optional)','قيمة العقد (اختياري)'],vn_money_h:['In dollars, for example 1250.00','بالدولار، مثل 1250.00'],vn_auto_q:['Renews automatically','يتجدد تلقائيًا'],vn_renew_m:['Renews for (months)','مدة التجديد (بالأشهر)'],
vn_notice_d:['Notice needed (days)','مهلة الإشعار (بالأيام)'],vn_notice_h:['Days before the end date to cancel','عدد الأيام قبل الانتهاء لإلغاء العقد'],vn_rm_con:['Remove contract','إزالة العقد'],vn_rm_con_q:['Remove this contract record? This cannot be undone.','إزالة سجل هذا العقد؟ لا يمكن التراجع.'],
vn_req_title:['What do you need?','ما الذي تحتاجه؟'],vn_req_title_h:['A short name, for example Folding tables for the hall','اسم قصير، مثل طاولات قابلة للطي للقاعة'],vn_needed_opt:['Needed by (optional)','مطلوب قبل (اختياري)'],
vn_vendor_opt:['Vendor (optional)','المورد (اختياري)'],vn_vendor_later:['Decide later or from quotes','يُحدَّد لاحقًا أو من العروض'],vn_vendor_h:['Above the quote limit, the chosen quote sets the vendor','فوق حد العروض يُحدَّد المورد من العرض المختار'],vn_why_opt:['Reason for purchase (optional)','سبب الشراء (اختياري)'],
vn_items_help:['One line per item. You can add more lines later.','بند لكل صنف، ويمكنك إضافة المزيد لاحقًا.'],vn_more_row:['Another item','بند آخر'],vn_save_draft:['Save draft','حفظ المسودة'],
vn_new_vendor_opt:['New vendor…','مورد جديد…'],vn_quote_amt:['Quoted total','إجمالي العرض'],vn_valid_opt:['Valid until (optional)','ساري حتى (اختياري)'],
vn_choose_t:['Choose this quote','اختيار هذا العرض'],vn_choose_why:['Why this quote?','لماذا هذا العرض؟'],vn_choose_help:['Approvers see this reason','يرى المعتمِدون هذا السبب'],vn_lowest_reason:['Lowest price','السعر الأقل'],
vn_submit_t:['Submit for approval?','إرسال للموافقة؟'],vn_sole_help:['This amount is above {a} and has {n} quotes with none chosen or fewer than 3. Add quotes, or explain why only this vendor can supply it.','المبلغ فوق {a} وعدد العروض {n} دون اختيار أو أقل من ثلاثة. أضف عروضًا، أو اشرح لماذا لا يوفّره إلا هذا المورد.'],
vn_sole_reason:['Sole-source reason','سبب المصدر الوحيد'],
vn_dt_approved:['Approve request','الموافقة على الطلب'],vn_dt_returned:['Return for changes','إعادة للتعديل'],vn_dt_rejected:['Decline request','رفض الطلب'],vn_db_approved:['Approve','موافقة'],vn_db_returned:['Return','إعادة'],vn_db_rejected:['Decline','رفض'],
vn_first_appr:['This is the first of two approvals.','هذه الموافقة الأولى من اثنتين.'],vn_final_appr:['This is the second and final approval.','هذه الموافقة الثانية والأخيرة.'],vn_note_opt:['Note (optional)','ملاحظة (اختياري)'],vn_note_req:['Note to the requester','ملاحظة لمقدّم الطلب'],
vn_return_help:['Say what to change','وضّح المطلوب تعديله'],vn_coi_warn:['This vendor’s insurance certificate has expired. Ask for a current one before work starts.','انتهت شهادة تأمين هذا المورد. اطلب شهادة سارية قبل بدء العمل.'],
vn_expected_opt:['Expected delivery (optional)','موعد التسليم المتوقع (اختياري)'],vn_ship_opt:['Deliver to (optional)','التسليم إلى (اختياري)'],vn_po_notes_opt:['Notes for the vendor (optional)','ملاحظات للمورد (اختياري)'],
vn_po_num_help:['The order gets the next number in sequence, starting with {n}.','يأخذ الأمر الرقم التالي في التسلسل ويبدأ بـ {n}.'],
vn_rcv_help:['Enter what arrived today. Leave a line at 0 if nothing came for it.','أدخل ما وصل اليوم، واترك البند صفرًا إن لم يصل منه شيء.'],vn_left_n:['{n} left to receive','المتبقي للاستلام: {n}'],vn_rcv_now:['Received','المستلم'],vn_rcv_date:['Date received','تاريخ الاستلام'],
vn_rcv_note_h:['For example: packing slip number, damage','مثل: رقم إيصال التسليم أو وجود تلف'],vn_rcv_save:['Save delivery','حفظ الاستلام'],
vn_short_help:['{a} of {b} were received. Closing now means the rest will not be delivered.','استُلم {a} من {b}. الإغلاق الآن يعني أن الباقي لن يُسلَّم.'],vn_close_help:['All {b} items were received.','استُلمت جميع البنود ({b}).'],vn_close_why:['Why close it now?','لماذا تغلقه الآن؟'],
vn_cancel_po_help:['Cancel only if the vendor has not shipped anything. Tell the vendor yourself; email is not connected yet.','ألغِ فقط إن لم يشحن المورد شيئًا، وأبلغه بنفسك؛ البريد غير مربوط بعد.'],
vn_rate_t:['Rate {n}','تقييم {n}'],vn_overall:['Overall','التقييم العام'],vn_ontime_q:['Delivered on time','سُلِّم في الموعد'],vn_review_note:['Comments (optional)','تعليقات (اختياري)'],vn_review_help:['Quality, service, any problems','الجودة والخدمة وأي مشكلات'],
vn_rules_help:['These limits decide who approves a request and when quotes are needed. Set them to match your board-approved purchasing policy.','تحدد هذه الحدود من يعتمد الطلب ومتى تلزم عروض الأسعار. اضبطها وفق سياسة الشراء المعتمدة من مجلس الإدارة.'],
vn_s_quote:['Quotes needed above','تلزم عروض الأسعار فوق'],vn_s_quote_h:['3 quotes or a sole-source reason','ثلاثة عروض أو سبب مصدر وحيد'],vn_s_mgr:['Manager approval above','موافقة المدير فوق'],vn_s_mgr_h:['Only people with Manage access can approve','لا يعتمد إلا من لديه صلاحية الإدارة'],
vn_s_dual:['Two approvers above','معتمِدان فوق'],vn_s_dual_h:['Two different people must approve','يجب أن يوافق شخصان مختلفان'],vn_s_prefix:['PO number prefix','بادئة رقم أمر الشراء'],vn_s_start:['First PO number','أول رقم لأمر الشراء'],
vn_po_doc:['Purchase order','أمر شراء'],vn_po_ref:['Request {n}','الطلب {n}'],vn_popup:['Allow pop-ups for this site to print the order.','اسمح بالنوافذ المنبثقة لهذا الموقع لطباعة الأمر.'],vn_err:['Something went wrong. Try again.','حدث خطأ. حاول مرة أخرى.'],
vn_e_vname:['Enter the vendor’s name','أدخل اسم المورد'],vn_e_vdup:['A vendor with this name already exists','يوجد مورد بهذا الاسم'],vn_e_vdup_pick:['This vendor already exists. Pick it from the list.','هذا المورد موجود. اختره من القائمة.'],
vn_e_phone:['Enter a phone number with at least 7 digits, or leave it empty','أدخل هاتفًا من 7 أرقام على الأقل أو اتركه فارغًا'],vn_e_email:['Enter an email like name@example.com, or leave it empty','أدخل بريدًا مثل name@example.com أو اتركه فارغًا'],
vn_e_w9date:['Enter the date the W-9 was received','أدخل تاريخ استلام W-9'],vn_e_past:['Pick today or an earlier date','اختر اليوم أو تاريخًا سابقًا'],vn_e_future:['Pick today or a later date','اختر اليوم أو تاريخًا لاحقًا'],vn_e_reason:['Write a short reason so others know why','اكتب سببًا قصيرًا ليعرفه الآخرون'],
vn_e_cname:['Enter the contact’s name','أدخل اسم جهة الاتصال'],vn_e_insurer:['Enter the insurance company','أدخل شركة التأمين'],vn_e_exp:['Enter the expiration date from the certificate','أدخل تاريخ الانتهاء من الشهادة'],vn_e_after_start:['Pick a date after the start date','اختر تاريخًا بعد تاريخ البدء'],
vn_e_vendor:['Choose a vendor','اختر موردًا'],vn_e_ctitle:['Describe the contract in a few words','صف العقد في كلمات قليلة'],vn_e_date:['Enter a valid date','أدخل تاريخًا صحيحًا'],vn_e_money:['Enter an amount in dollars, like 250 or 99.50','أدخل مبلغًا بالدولار مثل 250 أو 99.50'],
vn_e_end_auto:['A contract that renews needs an end date','العقد المتجدد يحتاج تاريخ انتهاء'],vn_e_months:['Enter 1 to 120 months','أدخل من 1 إلى 120 شهرًا'],vn_e_days:['Enter 0 to 365 days','أدخل من 0 إلى 365 يومًا'],
vn_e_rtitle:['Say what you need in a few words','اذكر ما تحتاجه في كلمات قليلة'],vn_e_row:['Check item {n}: add a description, a quantity of 1 or more, and a price','راجع البند {n}: أضف وصفًا وكمية 1 أو أكثر وسعرًا'],vn_e_norows:['Add at least one item','أضف بندًا واحدًا على الأقل'],
vn_e_item:['Describe the item','صف البند'],vn_e_qty:['Enter a quantity of 1 or more','أدخل كمية 1 أو أكثر'],vn_e_line_big:['One line can be up to $1,000,000. Split it into more lines.','الحد الأقصى للبند 1,000,000 دولار. قسّمه إلى بنود.'],
vn_e_why:['Write why you chose this quote','اكتب سبب اختيار هذا العرض'],vn_e_nolines:['Add at least one item before submitting','أضف بندًا واحدًا على الأقل قبل الإرسال'],vn_e_novendor:['Choose a vendor or a quote before submitting','اختر موردًا أو عرضًا قبل الإرسال'],
vn_e_blocked:['This vendor is blocked. Choose another vendor.','هذا المورد محظور. اختر موردًا آخر.'],vn_e_sole:['Explain in at least 10 characters why only this vendor can supply it','اشرح في 10 أحرف على الأقل لماذا لا يوفّره إلا هذا المورد'],
vn_e_note:['Write a short note for the requester','اكتب ملاحظة قصيرة لمقدّم الطلب'],vn_e_rq:['For {d}, enter 0 to {n}','للبند {d} أدخل من 0 إلى {n}'],vn_e_rq_none:['Enter how many arrived for at least one line','أدخل الكمية الواصلة لبند واحد على الأقل'],
vn_e_close:['Write why the rest will not be delivered','اكتب لماذا لن يُسلَّم الباقي'],vn_e_cancel:['Write why the order is cancelled','اكتب سبب إلغاء الأمر'],vn_e_stars:['Pick 1 to 5 stars','اختر من نجمة إلى خمس'],
vn_e_dual:['Must be at least the manager approval amount','يجب ألا يقل عن حد موافقة المدير'],vn_e_prefix:['Use up to 10 characters','استخدم 10 أحرف كحد أقصى'],vn_e_start:['Enter a number from 1 to 999999','أدخل رقمًا من 1 إلى 999999'],
vn_saved:['Saved','تم الحفظ'],vn_vendor_added:['{n} added','أُضيف {n}'],vn_vs_saved_preferred:['Marked as preferred','عُيّن كمفضّل'],vn_vs_saved_active:['Vendor is active','المورد نشط'],vn_vs_saved_blocked:['Vendor blocked','حُظر المورد'],
vn_contact_added:['Contact added','أُضيفت جهة الاتصال'],vn_removed:['Removed','أُزيل'],vn_coi_added:['Certificate added','أُضيفت الشهادة'],vn_con_added:['Contract added','أُضيف العقد'],vn_draft_saved:['Draft saved. Review it and submit for approval.','حُفظت المسودة. راجعها وأرسلها للموافقة.'],
vn_line_added:['Item added','أُضيف البند'],vn_line_removed:['Item removed','أُزيل البند'],vn_quote_added:['Quote added','أُضيف العرض'],vn_chosen_ok:['Quote chosen and vendor set','اختير العرض وحُدّد المورد'],
vn_submitted:['Submitted. Approvers see it now. Email alerts are not connected yet.','أُرسل الطلب ويراه المعتمِدون الآن. تنبيهات البريد غير مربوطة بعد.'],vn_dok_approved:['Approved','تمت الموافقة'],vn_dok_returned:['Returned to the requester','أُعيد إلى مقدّم الطلب'],vn_dok_rejected:['Request declined','رُفض الطلب'],
vn_cancel_req_q:['Cancel this request? It stays in the history but cannot be submitted again.','إلغاء هذا الطلب؟ يبقى في السجل ولا يمكن إرساله مجددًا.'],vn_req_cancelled:['Request cancelled','أُلغي الطلب'],
vn_po_issued:['Purchase order created. Send it to the vendor yourself; email is not connected yet.','أُنشئ أمر الشراء. أرسله إلى المورد بنفسك؛ البريد غير مربوط بعد.'],vn_sent_ok:['Marked as sent','عُلِّم كمُرسَل'],
vn_rcv_ok:['{n} received','استُلم {n}'],vn_closed_ok:['Order closed','أُغلق الأمر'],vn_po_cancelled:['Order cancelled','أُلغي الأمر'],vn_review_ok:['Rating saved','حُفظ التقييم'],vn_rules_saved:['Purchasing rules saved','حُفظت قواعد الشراء'],
vn_att_appr:['{n} waiting for your approval','بانتظار موافقتك: {n}'],vn_att_coi:['Insurance expired {d}','انتهى التأمين في {d}'],vn_att_coi_soon:['Insurance expires {d}','ينتهي التأمين في {d}'],vn_att_notice:['Give notice by {d} or it renews','أرسل الإشعار قبل {d} وإلا يتجدد'],
vn_att_late:['{n} delivery late since {d}','تأخر تسليم {n} منذ {d}'],vn_att_w9:['No W-9 on file, open order {n}','لا يوجد W-9، أمر مفتوح {n}'],vn_review:['Review','مراجعة'],vn_renewal:['Renewal','تجديد'],vn_tile:['Awaiting approval','بانتظار الاعتماد'],
vn_req_for:['New purchase request from this vendor','طلب شراء جديد من هذا المورد'],vn_f_w9:['Signed W-9','نموذج W-9 الموقّع'],vn_f_docs:['Certificates and contracts','الشهادات والعقود'],vn_f_quotes:['Quotes and documents','عروض الأسعار والمستندات'],vn_f_slips:['Packing slips and invoices','إيصالات التسليم والفواتير'],
vn_pick_all:['Select all','تحديد الكل'],vn_pick_none:['Clear selection','إلغاء التحديد'],vn_n_sel:['{n} selected','المحدد: {n}'],vn_pick_help:['Tick requests to approve several at once','حدّد الطلبات لاعتماد عدة طلبات دفعة واحدة'],vn_appr_sel:['Approve selected','اعتماد المحدد'],vn_pick_x:['Select {n}','تحديد {n}'],
vn_bulk_t:['Approve {n} requests?','اعتماد {n} من الطلبات؟'],vn_bulk_help:['The same note is saved on each request','تُحفظ الملاحظة نفسها في كل طلب'],vn_bulk_btn:['Approve {n}','اعتماد {n}'],vn_bulk_ok:['{n} approved','اعتُمد {n}'],vn_bulk_part:['{a} of {b} approved. {e}','اعتُمد {a} من {b}. {e}'],
vn_sens:['Sensitive','حساس'],vn_file:['File','الملف'],vn_file_choose:['Choose file','اختيار ملف'],vn_file_scan:['Scan','مسح ضوئي'],vn_file_rm:['Remove {n}','إزالة {n}'],vn_file_big:['This file is larger than 20 MB. Choose a smaller file or scan fewer pages.','حجم الملف أكبر من 20 ميغابايت. اختر ملفًا أصغر أو امسح صفحات أقل.'],vn_scan_name:['Scan','مسح ضوئي'],
vn_yes:['Yes','نعم'],vn_no:['No','لا'],vn_end:['End date','تاريخ الانتهاء'],vn_coi_short:['Certificate of insurance','شهادة التأمين'],vn_con_short:['Contract','العقد'],vn_quote_short:['Quote','عرض سعر'],
vn_saved_nofile:['Saved, but the file was not uploaded: {e} Add it later from the Files card.','تم الحفظ، لكن الملف لم يُرفع: {e} أضفه لاحقًا من بطاقة الملفات.'],
vn_wv_finish:['Add vendor','إضافة المورد'],vn_wv_details:['Details','البيانات'],vn_wv_details_s:['Who the vendor is and how to reach them.','من هو المورد وكيف تتواصل معه.'],vn_wv_cat_h:['Used to group spending','تُستخدم لتجميع الإنفاق'],
vn_wv_contact:['Contact person','جهة الاتصال'],vn_wv_contact_h:['Saved as the primary contact','تُحفظ كجهة الاتصال الرئيسية'],
vn_wv_w9_s:['US vendors give you a signed Form W-9 with their taxpayer ID. Finance needs it to file Form 1099 where required, so ask for it before the first payment.','يقدّم المورد في الولايات المتحدة نموذج W-9 موقّعًا يتضمن رقمه الضريبي، ويحتاجه قسم المالية لتقديم نموذج 1099 عند اللزوم، فاطلبه قبل أول دفعة.'],
vn_wv_w9h_none:['Not asked for yet','لم يُطلب بعد'],vn_wv_w9h_requested:['You asked the vendor and are waiting for it','طلبته من المورد وتنتظره'],vn_wv_w9h_received:['The signed form is in hand','النموذج الموقّع موجود لديك'],vn_wv_w9h_notneeded:['For example a utility company. Ask your treasurer if you are unsure.','مثل شركات المرافق العامة. اسأل أمين الصندوق إن لم تكن متأكدًا.'],
vn_wv_w9file:['Signed W-9','نموذج W-9 الموقّع'],vn_wv_w9file_h:['Saved as a sensitive file: only people with Edit access can open it.','يُحفظ كملف حساس لا يفتحه إلا من لديه صلاحية التعديل.'],
vn_wv_ins:['Insurance','التأمين'],vn_wv_ins_s:['Vendors who work on site should carry liability insurance. Ask for a certificate of insurance (often an ACORD 25) that names the masjid as additional insured.','ينبغي أن يكون لدى المورد الذي يعمل في الموقع تأمين مسؤولية. اطلب شهادة تأمين (غالبًا نموذج ACORD 25) تذكر المسجد كمؤمَّن إضافي.'],
vn_wv_ins_now:['Add the certificate now','إضافة الشهادة الآن'],vn_wv_ins_now_s:['Copy the dates and limits from the certificate','انسخ التواريخ والحدود من الشهادة'],vn_wv_later:['Add it later','إضافتها لاحقًا'],vn_wv_ins_later_s:['For example a supplier who only delivers goods','مثل مورد يكتفي بتوصيل البضائع'],
vn_wv_coifile:['Certificate of insurance','شهادة التأمين'],vn_wv_coifile_h:['A PDF or a photo of the certificate','ملف PDF أو صورة للشهادة'],
vn_wv_con:['Contract','العقد'],vn_wv_con_s:['Record a service agreement so you are reminded before it renews on its own.','سجّل عقد الخدمة ليصلك تنبيه قبل أن يتجدد تلقائيًا.'],
vn_wv_con_none:['No written contract','لا يوجد عقد مكتوب'],vn_wv_con_none_s:['One-off purchases use purchase orders instead','المشتريات لمرة واحدة تتم بأوامر الشراء'],vn_wv_con_now:['Add contract','إضافة عقد'],vn_wv_con_now_s:['Ongoing services like cleaning or maintenance','الخدمات المستمرة كالنظافة أو الصيانة'],
vn_wv_confile:['Signed contract','العقد الموقّع'],vn_wv_confile_h:['A PDF or a scan of the signed agreement','ملف PDF أو صورة ممسوحة للعقد الموقّع'],vn_wv_renews:['Yes, for {m} months, notice {n} days before','نعم، لمدة {m} شهرًا، والإشعار قبل {n} يومًا'],
vn_wv_partial:['The vendor was added, but one part was not saved: {e} Add it from this page.','أُضيف المورد، لكن جزءًا لم يُحفظ: {e} أضفه من هذه الصفحة.'],
vn_wr_finish:['Create request','إنشاء الطلب'],vn_wr_items:['Items','البنود'],vn_wr_items_s:['What you want to buy. One line per item.','ما تريد شراءه، بند لكل صنف.'],
vn_wr_v_s:['Total {t}. Choose who you will buy from.','الإجمالي {t}. اختر المورد الذي ستشتري منه.'],vn_wr_v_h:['You can save without a vendor, but you need one to send the request for approval','يمكنك الحفظ دون مورد، لكنك تحتاجه لإرسال الطلب للموافقة'],
vn_wr_q_s:['The total of {t} is above {a}. Your purchasing rules ask for 3 written quotes with one chosen, or a reason why only one vendor can supply it.','الإجمالي {t} يتجاوز {a}. تطلب قواعد الشراء ثلاثة عروض أسعار مكتوبة مع اختيار أحدها، أو سببًا يبيّن أنه لا يوفّره إلا مورد واحد.'],
vn_wr_m_quotes:['Compare quotes','مقارنة العروض'],vn_wr_m_quotes_s:['Enter each quote and choose one','أدخل كل عرض واختر أحدها'],vn_wr_m_sole:['Only one vendor can supply it','لا يوفّره إلا مورد واحد'],vn_wr_m_sole_s:['Sole source: explain why','مصدر وحيد: اشرح السبب'],
vn_wr_quote_n:['Quote {n}','العرض {n}'],vn_wr_qfile:['Quote document','مستند العرض'],vn_wr_qfile_h:['Optional: the written quote as a PDF or photo','اختياري: العرض المكتوب كملف PDF أو صورة'],
vn_wr_sole_h:['For example: the only authorized dealer for our sound system','مثل: الوكيل الوحيد المعتمد لنظام الصوت لدينا'],
vn_wr_why_s:['Approvers read this first.','يقرأ المعتمِدون هذا أولًا.'],vn_wr_why_h:['Say what it is for and why it is needed now','اذكر الغرض منه ولماذا يلزم الآن'],
vn_wr_send:['Send for approval now','الإرسال للموافقة الآن'],vn_wr_draft_only:['This request will be saved as a draft. To send it for approval, {x}.','سيُحفظ الطلب كمسودة. لإرساله للموافقة، {x}.'],
vn_wr_ns_items:['add at least one item','أضف بندًا واحدًا على الأقل'],vn_wr_ns_vendor:['choose a vendor','اختر موردًا'],vn_wr_ns_quotes:['enter 3 quotes and choose one, or give a sole-source reason','أدخل ثلاثة عروض واختر أحدها، أو اذكر سبب المصدر الوحيد'],
vn_wr_partial:['The request was saved, but one step did not finish: {e} Finish it on this page.','حُفظ الطلب، لكن خطوة لم تكتمل: {e} أكملها في هذه الصفحة.'],
vn_e_qdup:['Two quotes name the same new vendor. Use one row per vendor.','عرضان باسم المورد الجديد نفسه. استخدم صفًا لكل مورد.'],vn_e_chosen_empty:['The chosen quote is empty. Fill it in or choose another.','العرض المختار فارغ. املأه أو اختر عرضًا آخر.'],vn_e_why_req:['Write a few words so approvers know why it is needed','اكتب بضع كلمات ليعرف المعتمِدون سبب الحاجة'],
vn_e_vendor_first:['Add a vendor first','أضف موردًا أولًا'],
vn_ws_finish:['Save rules','حفظ القواعد'],vn_ws_q_s:['Above this amount, a request needs 3 written quotes, or a reason why only one vendor can supply it.','فوق هذا المبلغ يحتاج الطلب إلى ثلاثة عروض مكتوبة، أو سبب يبيّن أنه لا يوفّره إلا مورد واحد.'],vn_ws_q_h:['In dollars. Use the amount in your board-approved purchasing policy.','بالدولار. استخدم المبلغ الوارد في سياسة الشراء المعتمدة من مجلس الإدارة.'],
vn_ws_q_ref:['If the masjid spends federal grant money, that money must also follow the federal procurement rules (2 CFR 200.318 to 200.320).','إن كان المسجد ينفق من منحة فيدرالية، فيجب أن يتبع إنفاقها أيضًا قواعد الشراء الفيدرالية (2 CFR 200.318 إلى 200.320).'],
vn_ws_appr:['Approvals','الموافقات'],vn_ws_appr_s:['Who may approve, by amount.','من يحق له الاعتماد بحسب المبلغ.'],vn_ws_num:['Order numbers','أرقام الأوامر'],vn_ws_num_s:['Purchase orders are numbered in sequence.','تُرقَّم أوامر الشراء بالتسلسل.'],vn_ws_first:['First purchase order','أول أمر شراء'],
vn_ob_rules:['Set your purchasing rules','اضبط قواعد الشراء'],vn_ob_rules_s:['Who approves, and when quotes are needed','من يعتمد ومتى تلزم عروض الأسعار'],vn_ob_rules_ask:['Only a purchasing manager can set the rules. Ask someone with Manage access.','لا يضبط القواعد إلا مدير المشتريات. اطلب ذلك ممن لديه صلاحية الإدارة.'],
vn_ob_vendor:['Add your first vendor','أضف أول مورد'],vn_ob_vendor_s:['With their W-9 and insurance certificate','مع نموذج W-9 وشهادة التأمين'],vn_ob_req:['Create a purchase request','أنشئ طلب شراء'],vn_ob_req_s:['Items, quotes and the reason, then approval','البنود والعروض والسبب ثم الموافقة'],
vn_ob_po:['Issue a purchase order','أصدر أمر شراء'],vn_ob_po_s:['From an approved request','من طلب معتمد'],vn_ob_po_wait:['A request must be approved before its purchase order can be issued.','يجب اعتماد الطلب قبل إصدار أمر الشراء.'],
vn_ob_con:['Track a service contract','تابع عقد خدمة'],vn_ob_con_s:['Get reminded before it renews','ليصلك تنبيه قبل التجديد'],
vn_summary:['{v} vendors · {p} requests waiting · {o} open orders','الموردون: {v} · طلبات بانتظار الاعتماد: {p} · أوامر مفتوحة: {o}'],vn_s_vendor:['Vendor','مورد'],vn_s_req:['Purchase request','طلب شراء'],vn_s_po:['Purchase order','أمر شراء']};
const i18n={en:{},ar:{}};for(const k in W){i18n.en[k]=W[k][0];i18n.ar[k]=W[k][1]}

/* Enter in a one-line field of this module's dialogs saves (wizards handle Enter themselves); Enter in the add-item row adds the item */
document.addEventListener('keydown',e=>{
 if((e.key==='Enter'||e.key===' ')&&e.target.classList&&e.target.classList.contains('vn_flab')){e.preventDefault();const i=e.target.querySelector('input');i&&i.click();return}
 if(e.key!=='Enter'||e.isComposing||e.shiftKey||!e.target.matches||!e.target.matches('input:not([type=checkbox]):not([type=file])'))return;
 if(e.target.closest('#dlg .vn_db')){const b=MH.$('#dlg .dlg-foot .btn.filled');if(b&&!b.disabled){e.preventDefault();b.click()}return}
 if(/^vn_f_l[dqu]$/.test(e.target.id)){const b=MH.$('[data-act="vn_addline"]');if(b&&!b.disabled){e.preventDefault();b.click()}}});

/* "Get started" checklist: the first things a new masjid sets up in purchasing (Procurify and Ramp both open with
   approval rules, then vendors, then the first request) */
function onboarding(){const ok=!!LD().data&&!!sync();const k=f=>ok?!!f():null;return[
 {id:'rules',title:t('vn_ob_rules'),sub:t('vn_ob_rules_s'),done:()=>k(()=>M.s.saved),act:'vn_rulesWiz'},
 {id:'vendor',title:t('vn_ob_vendor'),sub:t('vn_ob_vendor_s'),done:()=>k(()=>M.vendors.length),act:'vn_newvendor'},
 {id:'request',title:t('vn_ob_req'),sub:t('vn_ob_req_s'),done:()=>k(()=>M.reqs.length),act:'vn_newreq'},
 {id:'po',title:t('vn_ob_po'),sub:t('vn_ob_po_s'),done:()=>k(()=>M.orders.length),act:'vn_obpo'},
 {id:'contract',title:t('vn_ob_con'),sub:t('vn_ob_con_s'),done:()=>k(()=>M.cons.length),act:'vn_newcon'}]}

register({key:'vendors',icon:'storefront',core:false,defaultOn:true,order:75,i18n,seed:'VnSeedDemo',onboarding,
 openRecord:(entity,id)=>{const p={vendor:'vendor',request:'req',order:'order'}[entity];if(!p){st.page='main';return go('vendors')}open(p,id)},
 css:`.vn_root,.vn_db{font-variant-numeric:tabular-nums}.vn_h{margin:0}.vn_hbtns{display:flex;align-items:center;gap:4px;flex-wrap:wrap}.vn_mini{margin:0 0 4px}.vn_mini span{display:block;line-height:16px}
.vn_chips{flex-wrap:wrap;overflow:visible}.vn_tags{display:flex;gap:6px;flex-wrap:wrap;margin-top:4px}.vn_tags:empty{display:none}.vn_ell{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.vn_rt{display:flex;align-items:center;gap:2px}.vn_rt .ms{font-size:16px;color:var(--primary)}
.vn_info{display:grid;gap:0;margin-bottom:16px;min-width:0}.vn_info a{color:var(--primary)}.vn_link{background:none;border:0;padding:0;color:var(--primary);font:inherit;text-align:start;cursor:pointer}.vn_inl{height:32px;padding:0 8px;margin-inline-start:4px}
.vn_note{margin:0 0 16px}.vn_bad{background:var(--error-container,#f9dedc);color:var(--on-error-container,#410e0b)}.vn_mrow{flex-wrap:wrap;row-gap:4px}.vn_mrow .grow{min-width:140px}.vn_act{display:flex;align-items:center;gap:4px;flex:none;margin-inline-start:auto;position:relative;z-index:1}
.vn_cols{align-items:start}.vn_danger{margin-top:24px;display:flex;justify-content:flex-end}.vn_danger .btn{color:var(--error)}.vn_stars{display:inline-flex;vertical-align:middle}.vn_stars .ms{font-size:18px;color:var(--primary)}
.vn_two{display:grid;gap:12px;grid-template-columns:minmax(0,1fr)}@media(min-width:840px){.vn_two{grid-template-columns:minmax(0,3fr) minmax(0,2fr)}}.vn_two .vn_info{margin-bottom:0}
.vn_rules{background:var(--surface-c);border-radius:12px;padding:16px;display:grid;gap:10px;align-content:start}.vn_rl{display:flex;gap:10px;align-items:flex-start}.vn_rl .ms{color:var(--on-surface-variant);flex:none}
.vn_line .grow{min-width:120px}.vn_total{border-top:1px solid var(--outline-variant)}.vn_sp{width:40px;flex:none}.vn_addline{display:grid;grid-template-columns:minmax(0,1fr) 80px 120px auto;gap:8px;align-items:start;margin-top:12px}
@media(max-width:599px){.vn_addline{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.vn_addline>.tf:first-child{grid-column:1/-1}.vn_addline>.btn{grid-column:1/-1}}
.vn_rrow{display:grid;grid-template-columns:minmax(0,1fr) 72px 110px;gap:8px}@media(max-width:599px){.vn_rrow{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.vn_rrow>.tf:first-child{grid-column:1/-1}}
.vn_chosen{background:var(--secondary-container);border-radius:12px}.vn_p{margin:8px 0}.vn_p0{margin:-4px 0 0}.vn_actbar{position:sticky;bottom:calc(96px + env(safe-area-inset-bottom,0px));z-index:5;margin-top:20px;display:flex;align-items:center;justify-content:flex-end;gap:8px;flex-wrap:wrap;padding:12px;border-radius:16px;background:var(--surface-c);box-shadow:var(--elev2)}
@media(min-width:600px){.vn_actbar{bottom:16px}}.vn_actbar .grow{flex:1;min-width:180px}.vn_n{width:100px;flex:none}.vn_modebar{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:0 0 12px}
.vn_sum .li{min-height:60px}.vn_big{font-size:36px;line-height:44px;margin:4px 0}.card.vn_sum{padding:16px}.vn_flbl{margin-bottom:8px}.vn_errt{color:var(--error);margin-top:4px}.vn_starpick{display:flex;gap:4px}.vn_starpick .ms{font-size:32px;color:var(--primary)}.vn_left{margin-inline-end:auto;color:var(--error)}
.tf.err select,.tf.err textarea{border:2px solid var(--error)}
.vn_hit{display:flex;align-items:center;gap:16px;flex:1;min-width:0;border:0;background:none;color:inherit;font:inherit;text-align:start;padding:8px 0;cursor:pointer;border-radius:12px}
.vn_pickrow{gap:4px;padding-inline-start:4px}.vn_chk{flex:none}.vn_chk .ms{color:var(--primary)}
.vn_bulk{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:12px;padding:4px 8px;border-radius:12px;background:var(--surface-c)}.vn_bulk .grow{flex:1;min-width:120px}
.vn_files{display:grid;gap:12px;margin-top:16px;grid-template-columns:minmax(0,1fr)}@media(min-width:840px){.vn_files2{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}}.vn_wf{margin-top:16px}
.vn_choice{display:grid;gap:8px}.vn_ch{display:flex;align-items:center;gap:12px;width:100%;padding:12px;border:1px solid var(--outline-variant);border-radius:12px;background:none;color:inherit;font:inherit;text-align:start;cursor:pointer}
.vn_ch.on{border-color:var(--primary);background:var(--secondary-container)}.vn_ch .grow{display:grid;gap:2px;min-width:0}.vn_chk2{color:var(--primary);flex:none}
.vn_fpick{display:grid;gap:6px}.vn_facts{display:flex;gap:8px;flex-wrap:wrap}.vn_flab{cursor:pointer}.vn_fchip{display:flex;align-items:center;gap:8px;padding:4px 4px 4px 12px;border:1px solid var(--outline-variant);border-radius:8px;min-height:48px}.vn_fchip .grow{min-width:0}
.vn_qrow{display:grid;gap:8px;padding:12px;border:1px solid var(--outline-variant);border-radius:12px}.vn_qrow.on{border-color:var(--primary)}.vn_qh{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.vn_note0{margin:0}.vn_ic16{font-size:16px;vertical-align:middle}`,
 view,
 home(){LD();if(!sync())return{};const att=[];const ed=canE();
  const td=todo();if(td.length)att.push({icon:'how_to_vote',tone:'pri',title:t('vn_att_appr',{n:td.length}),sub:td.slice(0,2).map(r=>r.title).join(' · '),tag:{tone:'warn',label:t('vn_review')},act:td.length===1?'vn_req':'vn_tab',data:td.length===1?{id:td[0].id}:{v:'req'}});
  M.vendors.filter(v=>v.status!=='blocked').forEach(v=>{const c=coiState(v.id);if(c.s==='expired'||c.s==='expiring')att.push({icon:'shield',tone:c.s==='expired'?'hi':'md',title:v.name,sub:t(c.s==='expired'?'vn_att_coi':'vn_att_coi_soon',{d:fDay(c.d)}),tag:{tone:c.s==='expired'?'bad':'warn',label:t(c.s==='expired'?'vn_coi_expired':'vn_coi_soon')},act:'vn_ven',data:{id:v.id}})});
  M.cons.filter(k=>conState(k)==='notice'&&daysTo(noticeOn(k))>=0).forEach(k=>att.push({icon:'contract',tone:'md',title:k.title+' · '+vName(k.v),sub:t('vn_att_notice',{d:fDay(noticeOn(k))}),tag:{tone:'warn',label:t('vn_renewal')},act:'vn_ven',data:{id:k.v}}));
  M.orders.filter(late).forEach(o=>att.push({icon:'local_shipping',tone:'md',title:o.title,sub:t('vn_att_late',{n:poNo(o),d:fDay(o.exp)}),tag:{tone:'bad',label:t('vn_late')},act:'vn_order',data:{id:o.id}}));
  if(ed)M.orders.filter(o=>openOrd(o)&&!w9Ok(ven(o.v))).slice(0,3).forEach(o=>att.push({icon:'description',tone:'ter',title:vName(o.v),sub:t('vn_att_w9',{n:poNo(o)}),tag:{tone:'neutral',label:t('vn_w9_missing')},act:'vn_ven',data:{id:o.v}}));
  const wk=addD(today(),7);const up=M.orders.filter(o=>openOrd(o)&&o.exp&&o.exp>=today()&&o.exp<=wk).sort((a,b)=>a.exp-b.exp).slice(0,3).map(o=>({date:o.exp,title:o.title,sub:poNo(o)+' · '+vName(o.v),act:'vn_order',data:{id:o.id}}));
  return{tiles:td.length?[{icon:'how_to_vote',value:td.length,label:t('vn_tile'),act:'vn_tab',data:{v:'req'},alert:true}]:[],upcoming:up,attention:att.slice(0,8)}},
 summary(){if(!sync())return'';return t('vn_summary',{v:M.vendors.length,p:M.reqs.filter(r=>r.status==='pending').length,o:M.orders.filter(openOrd).length})},
 search(q){if(!sync())return[];const m=(...a)=>a.join(' ').toLowerCase().includes(q);const R=[];
  M.vendors.forEach(v=>{if(m(v.name,catN(v.cat),...contactsOf(v.id).map(c=>c.name)))R.push({icon:catIc(v.cat),title:v.name,sub:t('vn_s_vendor'),act:'vn_ven',data:{id:v.id}})});
  M.reqs.forEach(r=>{if(m(r.title,reqNo(r)))R.push({icon:'shopping_cart',title:r.title,sub:t('vn_s_req')+' '+reqNo(r),act:'vn_req',data:{id:r.id}})});
  M.orders.forEach(o=>{if(m(o.title,poNo(o)))R.push({icon:'receipt_long',title:poNo(o)+' · '+o.title,sub:t('vn_s_po'),act:'vn_order',data:{id:o.id}})});
  return R.slice(0,6)},
 create(){return canE()?[{icon:'add_shopping_cart',label:t('vn_new_req'),act:'vn_newreq'},{icon:'add_business',label:t('vn_add_vendor'),act:'vn_newvendor'}]:[]},
 fab(){if(st.page!=='main')return null;const d=deskAct(st.tab);if(!d)return null;return{icon:d[0],label:t(d[1]),act:d[2]}},
 actions:A,
 onInput(e){const id=e.target.id||'';if(id.startsWith('vn_f_')){st.f[id.slice(5)]=e.target.value;return true}
  if(id==='vn_q'){st.q=e.target.value;const l=MH.$('#vn_vlist');if(l)l.innerHTML=venList();return true}return false},
 onChange(e){const el=e.target,id=el.id||'';if(id.startsWith('vn_f_')){st.f[id.slice(5)]=el.value;if((id==='vn_f_w9'||id==='vn_f_qv')&&st.redraw)st.redraw();return true}
  if(id.startsWith('vw_file_')&&WZ[el.dataset.w]){const f=el.files&&el.files[0],k=el.dataset.w,slot=id.slice(8);el.value='';if(!f)return true;
   if(f.size>MH.files.limits.maxBytes){snack(t('vn_file_big'),'error');return true}const w=WZ[k];w.read();FILES[fkey(k,slot)]={f,src:'upload'};w.v.files={...w.v.files,[slot]:f.name};w.draw();return true}
  if(el.dataset&&el.dataset.redraw&&WZ[el.dataset.w]){redrawWz(el.dataset.w);return true}return false}
});
})();
