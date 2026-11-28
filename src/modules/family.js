/* Family Services: marriage files and divorce/separation files. Real data on SQL Connect (dataconnect/connector/family.gql).
   Case data needs Edit; confidential notes need Manage and an audited unlock. The imam's calendar and nikah bookings stay in Religious services. */
(function(){
const {register,t,esc,ms,deptHead,openDlg,closeDlg,head,snack,render,go,fDay,fFull,fTime,dataAttrs,kv,money}=MH;
const DAY=864e5;
const sod=d=>new Date(d.getFullYear(),d.getMonth(),d.getDate());
const today=()=>sod(new Date());
const iso=d=>d?`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`:'';
const pISO=s=>{const m=/^(\d{4})-(\d\d)-(\d\d)/.exec(s||'');return m?new Date(+m[1],m[2]-1,+m[3]):null};
const addD=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
const daysTo=d=>Math.round((sod(d)-today())/DAY);
const nn=s=>{s=String(s??'').trim();return s?s:null};
const canE=()=>MH.can('family','edit'),canM=()=>MH.can('family','manage');

/* ---------- Hijri calendar (Umm al-Qura) for "three months" ---------- */
let HF=null;
function hParts(d){try{if(!HF){HF=new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn',{year:'numeric',month:'numeric',day:'numeric',timeZone:'UTC'});if(!/islamic/.test(HF.resolvedOptions().calendar))return null}
 const p={};for(const x of HF.formatToParts(new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate(),12))))p[x.type]=x.value;return{y:parseInt(p.year,10),m:+p.month,d:+p.day}}catch(e){return null}}
function addHijriMonths(start,n){const s=hParts(start);if(!s)return null;let ty=s.y,tm=s.m+n;while(tm>12){tm-=12;ty++}let last=null;
 for(let i=n*29-2;i<=n*30+2;i++){const d=addD(start,i),p=hParts(d);if(!p)return null;if(p.y===ty&&p.m===tm){if(p.d===s.d)return d;last=d}else if(last)return last}return last}
const fH=d=>{try{return new Intl.DateTimeFormat(MH.lang==='ar'?'ar-u-ca-islamic-umalqura-nu-latn':'en-u-ca-islamic-umalqura',{day:'numeric',month:'long',year:'numeric'}).format(d)}catch(e){return''}};

/* ---------- settings (defaults when the masjid has not saved any) ---------- */
const DEF={civilPolicy:'before',khulMode:'refer',faskhMode:'refer',referCouncil:'',labelTalaq:'',labelKhul:'',labelFaskh:'',iddahTalaq:'cycles3',iddahKhul:'cycles3',iddahFaskh:'cycles3',monthsCount:'hijri',witnessRule:'twoMen',waliRule:'required',requireLicense:true,localResources:'',updatedAt:null};
const RULES=['months3','cycles3','cycle1','pregnancy','none'];
const DTYPES=['talaq','khul','faskh'];
const MCHK=['ids','license','prior','shahada','wali','course'],DCHK=['ids','nikah','civil','statement'];
const LIC=['lmft','lcsw','lpcc','psych','other'];

/* ---------- state and data ---------- */
/* st.last remembers the last coordinator, county and officiant typed in this session (sensible defaults for the next file) */
const st=MH.state.family={tab:'marriage',chip:'open',page:'list',caseId:null,f:{},redraw:null,conf:null,last:{coord:'',county:'',off:''}};
let confTimer=null;
function lockConf(send){const c=st.conf;st.conf=null;clearTimeout(confTimer);if(send&&c)MH.db.m('FmLockNotes',{caseId:c.caseId}).catch(()=>{})}
MH.onOrgChange(()=>{lockConf(false);Object.assign(st,{tab:'marriage',chip:'open',page:'list',caseId:null,f:{},redraw:null,last:{coord:'',county:'',off:''}});cache=null;WZC=null});
const remember=o=>{for(const k in o)if(o[k])st.last[k]=String(o[k]).trim()};
const LI=()=>MH.loader('family.info',()=>MH.db.q('FmInfo',{}));
const LC=()=>canE()?MH.loader('family.cases',()=>MH.db.q('FmCases',{})):null;
const LCC=()=>canM()?MH.loader('family.ccount',()=>MH.db.q('FmConfidentialCounts',{})):null;
const cfg=()=>{const l=LI();return Object.assign({},DEF,(l.data&&l.data.fmConfig)||{})};
let cache=null,CASES=[];
function sync(){const l=LC();if(!l||!l.data){CASES=[];return null}if(cache===l.data)return CASES;const d=l.data;
 const by={};const cs=d.fmCases.map(c=>by[c.id]={id:c.id,kind:c.kind,status:c.status,opened:pISO(c.openedOn),coord:c.coordinator||'',a:c.partyA,aPh:c.partyAPhone||'',aEm:c.partyAEmail||'',b:c.partyB,bPh:c.partyBPhone||'',bEm:c.partyBEmail||'',
  screenedAt:c.screenedAt?new Date(c.screenedAt):null,screenedBy:c.screenedByEmail||'',paused:!!c.mediationPaused,closed:pISO(c.closedOn),m:null,dv:null,chk:{},sess:[],refs:[],notes:[]});
 d.fmMarriages.forEach(m=>{const c=by[m.fmCase.id];if(c)c.m={...m,courseDone:pISO(m.courseDoneOn),issued:pISO(m.licenseIssuedOn),cer:pISO(m.ceremonyOn),returned:pISO(m.licenseReturnedOn),certOn:pISO(m.certIssuedOn)}});
 d.fmDivorces.forEach(x=>{const c=by[x.fmCase.id];if(c)c.dv={...x,married:pISO(x.marriedOn),filed:pISO(x.civilFiledOn),judg:pISO(x.civilJudgmentOn),dec:pISO(x.decisionOn),iStart:pISO(x.iddahStart),iEnd:pISO(x.iddahEnd),certOn:pISO(x.certIssuedOn)}});
 d.fmChecks.forEach(x=>{const c=by[x.fmCase.id];if(c)c.chk[x.item]=x.status});
 d.fmSessions.forEach(x=>{const c=by[x.fmCase.id];if(c)c.sess.push({...x,at:new Date(x.at)})});
 d.fmReferrals.forEach(x=>{const c=by[x.fmCase.id];if(c)c.refs.push({...x,on:pISO(x.referredOn)})});
 d.fmNotes.forEach(x=>{const c=by[x.fmCase.id];if(c)c.notes.push({...x,at:new Date(x.createdAt)})});
 cache=l.data;CASES=cs;return cs}
const byId=id=>CASES.find(c=>c.id===id);
const title=c=>c.a+t('fm_amp')+c.b;
const confCount=id=>{const l=LCC();return l&&l.data?l.data.fmNotes.filter(n=>n.fmCase.id===id).length:0};

/* ---------- derived ---------- */
const dLabel=k=>{const c=cfg();const v={talaq:c.labelTalaq,khul:c.labelKhul,faskh:c.labelFaskh}[k];return v||t('fm_dt_'+k)};
const modeOf=k=>k==='talaq'?'handle':cfg()[k+'Mode'];
const ruleDefault=k=>cfg()['iddah'+k[0].toUpperCase()+k.slice(1)];
function iddahCalc(rule,start){if(!start)return null;if(rule==='none')return start;if(rule!=='months3')return null;return cfg().monthsCount==='days90'?addD(start,90):addHijriMonths(start,3)}
const licExpires=m=>m&&m.issued?addD(m.issued,90):null;
const retDue=m=>m&&m.cer?addD(m.cer,10):null;
const civilDone=dv=>dv&&(dv.civilStatus==='judgment'||dv.civilStatus==='noCivil');
const isOpen=c=>c.status==='open';
function next(c){const P=(tone,icon,key,v)=>({tone,icon,text:t(key,v)});
 if(c.status==='closed')return P('neutral','task_alt','fm_n_closed');if(c.status==='withdrawn')return P('neutral','block','fm_n_withdrawn');
 if(c.paused)return P('bad','health_and_safety','fm_n_paused');
 if(!c.screenedAt)return P('warn','health_and_safety','fm_n_screen');
 if(c.kind==='marriage'){const m=c.m||{};const cf=cfg();
  if(m.issued&&m.cer&&m.cer>licExpires(m))return P('bad','event_busy','fm_n_expires',{d:fDay(licExpires(m))});
  if(m.cer&&m.licenseType&&!m.returned){const due=retDue(m),n=daysTo(due);if(daysTo(m.cer)>0)return P('info','event','fm_n_ceremony',{d:fDay(m.cer)});
   return n<0?P('bad','assignment_late','fm_n_late',{n:-n}):P(n<=3?'bad':'warn','assignment_return','fm_n_return',{d:fDay(due),n})}
  if(!m.licenseType&&cf.requireLicense)return P('info','description','fm_n_license');
  if(!m.cer)return P('info','event','fm_n_date');
  if(!m.certNumber)return P('info','workspace_premium','fm_n_cert');
  return P('ok','check_circle','fm_n_done')}
 const dv=c.dv||{};
 if(cfg().civilPolicy==='before'&&!civilDone(dv))return P('info','gavel','fm_n_civil');
 if(!dv.dec)return P('info','handshake','fm_n_decision');
 const end=dv.iEnd||iddahCalc(dv.iddahRule,dv.iStart);
 if(end&&daysTo(end)>0)return P('info','hourglass_top','fm_n_iddah',{d:fDay(end)});
 if(!end&&dv.iddahRule!=='none'&&dv.iStart)return P('info','hourglass_top','fm_n_iddahOpen');
 if(!dv.certNumber)return P('info','workspace_premium','fm_n_cert');
 return P('ok','check_circle','fm_n_done')}
const needsAction=c=>isOpen(c)&&['bad','warn'].includes(next(c).tone);

/* ---------- small UI helpers ---------- */
const H1=x=>`<span role="heading" aria-level="1">${x}</span>`;
const IB=(act,ic,lbl,data)=>`<button class="icon-btn st" data-act="${act}" ${dataAttrs(data)} aria-label="${esc(lbl)}" title="${esc(lbl)}">${ms(ic)}</button>`;
const BT=(cls,act,lbl,data,ic)=>`<button class="btn ${cls} ${ic?'has-icon':''} st" data-act="${act}" ${dataAttrs(data||{})}>${ic?ms(ic):''}${esc(lbl)}</button>`;
const TAG=(tone,lbl,ic)=>`<span class="tag ${tone}">${ic?ms(ic):''}${esc(lbl)}</span>`;
const NOTE=(tone,ic,html)=>`<div class="phone-note fm_note ${tone?'fm_'+tone:''}">${ms(ic)}<div class="t-body-m grow">${html}</div></div>`;
const V=x=>x?esc(x):`<span class="muted">${t('fm_notSet')}</span>`;
const DV=d=>d?esc(fFull(d)):`<span class="muted">${t('fm_notSet')}</span>`;
const CARD=(ic,ttl,body,act)=>`<section class="card outlined fm_card"><div class="fm_ch"><span class="lead sq ter">${ms(ic)}</span><h2 class="t-title-m fm_h grow">${esc(ttl)}</h2>${act||''}</div>${body}</section>`;
const EDIT=(act,id,lbl)=>canE()?BT('text',act,lbl||t('fm_edit'),{id}):'';

/* form helpers: every field id is fm_f_<key>, mirrored into st.f */
const help=e=>e?`<span class="help">${esc(e)}</span>`:'';
const tf=(k,lbl,o={})=>`<label class="tf ${o.err?'err':''}"><input id="fm_f_${k}" type="${o.type||'text'}" value="${esc(st.f[k]??'')}" ${o.a||''} ${o.auto?'data-autofocus':''}><span class="lbl">${esc(lbl)}</span>${help(o.err||o.help)}</label>`;
const ta=(k,lbl,o={})=>`<label class="tf ${o.err?'err':''}"><textarea id="fm_f_${k}" ${o.auto?'data-autofocus':''} maxlength="${o.max||2000}">${esc(st.f[k]??'')}</textarea><span class="lbl">${esc(lbl)}</span>${help(o.err||o.help)}</label>`;
const sel=(k,lbl,opts,o={})=>`<label class="tf ${o.err?'err':''}"><select id="fm_f_${k}">${opts.map(([v,l])=>`<option value="${esc(v)}" ${String(st.f[k]??'')===String(v)?'selected':''}>${esc(l)}</option>`).join('')}</select><span class="lbl">${esc(lbl)}</span>${ms('arrow_drop_down','trail')}${help(o.err||o.help)}</label>`;
const segF=(g,items)=>`<div class="seg full" role="group">${items.map(([k,l])=>`<button type="button" class="st ${st.f[g]===k?'on':''}" aria-pressed="${st.f[g]===k}" data-act="fm_fseg" data-g="${g}" data-k="${k}">${st.f[g]===k?ms('check'):''}${esc(l)}</button>`).join('')}</div>`;
const chk=(g,lbl,sub)=>`<button type="button" class="check-row st" data-act="fm_ftog" data-g="${g}" aria-pressed="${!!st.f[g]}"><span class="cb ${st.f[g]?'on':''}">${st.f[g]?ms('check'):''}</span><span class="grow"><span class="lbl t-body-l">${esc(lbl)}</span>${sub?`<span class="t-body-s muted fm_block">${esc(sub)}</span>`:''}</span></button>`;
const foot=(lbl,act,data={})=>`<div class="dlg-foot"><button class="btn text st" data-act="closeDlg">${t('fm_cancel')}</button><button class="btn filled st" data-act="${act}" ${dataAttrs(data)}>${esc(lbl)}</button></div>`;
const dlg=(ttl,body,ft)=>openDlg(head(esc(ttl))+`<div class="dlg-body"><div class="form fm_form">${body}</div></div>`+ft);
const emailOk=s=>!s||/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s);
const phoneOk=s=>!s||String(s).replace(/\D/g,'').length>=10;
const centsOf=s=>{s=String(s??'').trim();if(!s)return null;const n=Math.round(parseFloat(s)*100);return isFinite(n)&&n>=0?n:NaN};

/* ---------- views ---------- */
function view(){const li=LI();
 if(li.status==='error'&&!li.data)return wrap(MH.errorView(li.error,'fm_retry'));
 if(!canE())return wrap(li.data?privacyView():MH.loadingView());
 const l=LC();LCC();
 if(l.status==='error'&&!l.data)return wrap(MH.errorView(l.error,'fm_retry'));
 if(!l.data||!li.data)return wrap(MH.loadingView());
 sync();
 if(st.page==='case'){const c=byId(st.caseId);if(c)return casePage(c);if(l.refreshing)return wrap(MH.loadingView());st.page='list'}
 const tabs=['marriage','divorce','guide'];if(!tabs.includes(st.tab))st.tab='marriage';
 const cnt=k=>CASES.filter(c=>c.kind===k&&isOpen(c)).length;
 return wrap(`<div class="tabs" role="tablist">${tabs.map(k=>`<button class="tab st ${st.tab===k?'on':''}" role="tab" aria-selected="${st.tab===k}" data-act="fm_tab" data-v="${k}">${t('fm_tab_'+k)}${k==='guide'?'':`<span class="count num">${cnt(k)}</span>`}</button>`).join('')}</div>`+
  (st.tab==='guide'?guideView():listView(st.tab)))}
function wrap(body){const b=st.page!=='case'&&canE()&&st.tab!=='guide'?`<button class="btn filled has-icon st desk-only" data-act="fm_new" data-v="${st.tab}">${ms('add')}${t(st.tab==='divorce'?'fm_newD':'fm_newM')}</button>`:'';
 return `<div class="fm_root">${deptHead(H1(t('mod_family')),'go','departments',b)}${body}</div>`}

function privacyView(){return `${NOTE('','lock',esc(t('fm_privSub')))}${guideView()}`}

function listView(kind){const all=CASES.filter(c=>c.kind===kind);
 const legal=kind==='divorce'?NOTE('info','gavel',esc(t('fm_legalD'))):NOTE('','description',esc(t('fm_legalM')));
 if(!all.length)return legal+MH.onboardingCard('family')+MH.emptyView(kind==='divorce'?'diversity_2':'diversity_1',t(kind==='divorce'?'fm_e_div':'fm_e_mar'),t(kind==='divorce'?'fm_e_divS':'fm_e_marS'),`<div style="margin-top:12px">${BT('filled','fm_new',t(kind==='divorce'?'fm_newD':'fm_newM'),{v:kind},'add')}</div>`);
 const F={open:isOpen,action:needsAction,closed:c=>!isOpen(c),all:()=>true};if(!F[st.chip])st.chip='open';
 const list=all.filter(F[st.chip]);
 return legal+`<div class="chips" role="group" aria-label="${t('fm_filter')}">${Object.keys(F).map(k=>`<button class="chip st ${st.chip===k?'on':''}" data-act="fm_chip" data-v="${k}" aria-pressed="${st.chip===k}">${st.chip===k?ms('check'):''}${t('fm_c_'+k)}</button>`).join('')}</div>
 <div class="list fm_list">${list.map(c=>{const n=next(c);return `<button class="li st" data-act="fm_open" data-id="${c.id}"><span class="lead sq ${n.tone==='bad'?'hi':n.tone==='warn'?'md':'lo'}">${ms(n.icon)}</span><span class="grow"><div class="t-body-l">${esc(title(c))}</div><div class="t-body-m muted">${esc(n.text)}</div></span><span class="t-label-m muted num">${esc(c.opened?fDay(c.opened):'')}</span></button>`}).join('')||`<div class="empty">${t('fm_noMatch')}</div>`}</div>`}

function resourcesHtml(){const c=cfg();return `<div class="fm_res"><div class="kv">${ms('call')}<div><div class="k">${t('fm_hotline')}</div><div class="v num"><a href="tel:18007997233">1-800-799-7233</a> · ${t('fm_text')} START ${t('fm_to')} 88788</div><div class="t-body-s muted"><a href="https://www.thehotline.org/" target="_blank" rel="noopener">thehotline.org</a> · ${t('fm_hotlineSub')}</div></div></div>
 <div class="kv">${ms('emergency')}<div><div class="k">${t('fm_danger')}</div><div class="v num">911</div></div></div>
 ${c.localResources?`<div class="kv">${ms('location_on')}<div><div class="k">${t('fm_local')}</div><div class="v fm_pre">${esc(c.localResources)}</div></div></div>`:''}</div>`}

function guideView(){const c=cfg();const mg=canM();
 const pol=[[ 'gavel',t('fm_s_civil'),t('fm_cp_'+c.civilPolicy)],['balance',t('fm_s_khul'),t('fm_mode_'+c.khulMode)+(c.khulMode==='refer'&&c.referCouncil?' · '+c.referCouncil:'')],['balance',t('fm_s_faskh'),t('fm_mode_'+c.faskhMode)+(c.faskhMode==='refer'&&c.referCouncil?' · '+c.referCouncil:'')],
  ['hourglass_top',t('fm_s_iddah'),DTYPES.map(k=>dLabel(k)+': '+t('fm_r_'+ruleDefault(k))).join(' · ')],['calendar_month',t('fm_s_months'),t('fm_mc_'+c.monthsCount)],['groups',t('fm_s_witness'),t('fm_wr_'+c.witnessRule)],['shield_person',t('fm_s_wali'),t('fm_wl_'+c.waliRule)],['description',t('fm_s_license'),t(c.requireLicense?'fm_yes':'fm_no')]];
 return `<div class="fm_grid">
 ${CARD('health_and_safety',t('fm_g_safety'),`<p class="t-body-m fm_p">${esc(t('fm_safetyIntro'))}</p>${resourcesHtml()}`)}
 ${CARD('gavel',t('fm_g_law'),`<p class="t-body-m fm_p">${esc(t('fm_lawM'))}</p><p class="t-body-m fm_p">${esc(t('fm_lawD'))}</p><p class="t-body-s muted fm_p">${esc(t('fm_lawNo'))}</p>`)}
 ${CARD('tune',t('fm_g_policy'),pol.map(([i,k,v])=>kv(i,esc(k),esc(v))).join('')+(c.updatedAt?'':`<p class="t-body-s muted fm_p">${t('fm_defaults')}</p>`),mg?BT('text','fm_cfg',t('fm_edit')):'')}
 </div>`}

/* ---------- case page ---------- */
function casePage(c){const n=next(c);const mar=c.kind==='marriage';
 const statusBtns=canE()?(isOpen(c)?BT('tonal','fm_status',t('fm_close'),{id:c.id,v:'closed'},'task_alt'):BT('tonal','fm_status',t('fm_reopen'),{id:c.id,v:'open'},'undo')):'';
 let top=mar?'':NOTE('info','gavel',esc(t('fm_legalD')));
 if(!c.paused)top+=NOTE(n.tone==='bad'?'bad':n.tone==='warn'?'warn':'',n.icon,`<b>${esc(n.text)}</b>`+(canFinish(c)?`<div class="btn-row fm_noteact">${BT('filled','fm_wzDone',t('fm_wz_doneBtn'),{id:c.id},'task_alt')}</div>`:''));
 if(c.paused)top+=`<section class="card fm_card fm_badcard">${`<div class="fm_ch"><span class="lead sq hi">${ms('health_and_safety')}</span><h2 class="t-title-m fm_h grow">${t('fm_pausedT')}</h2>${canM()?BT('text','fm_lift',t('fm_lift'),{id:c.id}):''}</div>`}<p class="t-body-m fm_p">${esc(t('fm_pausedS'))}</p>${resourcesHtml()}</section>`;
 else if(!c.screenedAt&&isOpen(c))top+=CARD('health_and_safety',t('fm_scrT'),`<p class="t-body-m fm_p">${esc(t('fm_scrS'))}</p>`,canE()?BT('filled','fm_screen',t('fm_scrBtn'),{id:c.id}):'');
 const cards=mar?marriageCards(c):divorceCards(c);
 return `<div class="fm_root">${deptHead(H1(esc(title(c))),'fm_back','')}
 <div class="t-body-m muted fm_meta">${esc(t(mar?'fm_kindM':'fm_kindD'))} · ${esc(t('fm_openedOn',{d:fDay(c.opened)}))}${c.coord?' · '+esc(t('fm_coordX',{n:c.coord})):''}${c.screenedAt?' · '+esc(t('fm_screenedOn',{d:fDay(c.screenedAt)})):''}</div>
 ${top}<div class="fm_grid">${cards}${apptCard(c)}${refCard(c)}${notesCard(c)}${filesCard(c)}${MH.workflowCard({module:'family',entity:c.kind,entityId:c.id,entityLabel:wfLabel(c),sensitive:true})}</div>
 <div class="btn-row fm_end">${statusBtns}${canE()&&isOpen(c)?BT('text','fm_status',t('fm_withdraw'),{id:c.id,v:'withdrawn'}):''}${canM()?BT('text','fm_del',t('fm_delete'),{id:c.id},'delete'):''}</div></div>`}

/* "Finish the nikah" wizard is offered once the file is screened and, where the masjid requires it, the license is recorded */
function canFinish(c){if(!canE()||!isOpen(c)||c.kind!=='marriage'||c.paused||!c.screenedAt)return false;const m=c.m||{};
 if(!m.licenseType&&cfg().requireLicense)return false;return !m.certNumber||(!!m.licenseType&&!m.returned)}
/* Workflow items follow the module's View access, so their label never carries the couple's names */
const wfLabel=c=>t(c.kind==='marriage'?'fm_kindM':'fm_kindD')+' · '+fDay(c.opened);
/* Scans of documents the masjid keeps. Every upload is sensitive (Edit to open). By design, court papers and the
   county license are never uploaded: the file records only that staff saw them. */
function filesCard(c){return `<div class="fm_files">${MH.files.attach({module:'family',entity:'case',entityId:c.id,title:t('fm_filesT'),sensitive:true})}<p class="t-body-s muted fm_p fm_fileshelp">${esc(t(c.kind==='marriage'?'fm_filesHM':'fm_filesHD'))}</p></div>`}
function partiesCard(c,aK,bK){const p=(nm,ph,em)=>esc(nm)+(ph||em?`<div class="t-body-s muted num">${esc([ph,em].filter(Boolean).join(' · '))}</div>`:'');
 return CARD('group',t('fm_partiesT'),kv('person',t(aK),p(c.a,c.aPh,c.aEm))+kv('person',t(bK),p(c.b,c.bPh,c.bEm))+kv('support_agent',t('fm_coord'),V(c.coord)),EDIT('fm_parties',c.id))}
function checklistCard(c,items){const cf=cfg();
 const done=items.filter(i=>c.chk[i]==='received'||c.chk[i]==='na').length;
 return CARD('checklist',t('fm_docsT'),`<div class="t-body-s muted fm_p num">${esc(t('fm_docsN',{a:done,b:items.length}))}</div><div class="list fm_flat">${items.map(i=>{const s=c.chk[i]||'pending';const req=i==='wali'&&cf.waliRule==='recommended'?t('fm_optional'):'';
  return `<div class="li fm_row"><span class="lead ${s==='received'?'pri':s==='na'?'lo':'md'}">${ms(s==='received'?'check':s==='na'?'remove':'schedule')}</span><span class="grow"><div class="t-body-l">${esc(t('fm_ck_'+i))}</div>${req?`<div class="t-body-s muted">${esc(req)}</div>`:''}</span>
  ${canE()?`<label class="tf tf-sm"><select data-fmchk="${i}" data-id="${c.id}" aria-label="${esc(t('fm_ck_'+i))}">${['pending','received','na'].map(v=>`<option value="${v}" ${v===s?'selected':''}>${t('fm_cs_'+v)}</option>`).join('')}</select><span class="trail">${ms('arrow_drop_down')}</span></label>`:TAG('neutral',t('fm_cs_'+s))}</div>`}).join('')}</div>`,canE()?BT('text','fm_docs',t('fm_docsUpd'),{id:c.id}):'')}

function marriageCards(c){const m=c.m||{};const cf=cfg();
 const wit=[m.witness1,m.witness2,m.witness3].filter(Boolean);
 const mahr=(txt,cents)=>{const a=cents!=null?money(cents/100):'';return txt||a?esc([txt,a&&!(txt||'').includes(a)?a:''].filter(Boolean).join(' · ')):`<span class="muted">${t('fm_notSet')}</span>`};
 const exp=licExpires(m),due=retDue(m);
 let ret='';if(m.returned)ret=kv('assignment_turned_in',t('fm_returned'),esc(fFull(m.returned))+(m.licenseReturnedBy?` · ${esc(m.licenseReturnedBy)}`:''));
 else if(due){const n=daysTo(due);ret=kv('assignment_return',t('fm_returnBy'),`${esc(fFull(due))} ${daysTo(m.cer)>0?'':n<0?TAG('bad',t('fm_lateN',{n:-n})):TAG(n<=3?'bad':'warn',t('fm_daysLeft',{n}))}`)}
 const relOn=MH.isOn('religious');
 return partiesCard(c,'fm_groom','fm_bride')+
 CARD('shield_person',t('fm_waliT'),kv('verified',t('fm_adults'),m.bothAdults?esc(t('fm_adultsYes')):TAG('warn',t('fm_adultsNo')))+kv('shield_person',t('fm_wali'),m.waliName?esc(m.waliName)+(m.waliRelation?` · ${esc(m.waliRelation)}`:'')+(m.waliPhone?`<div class="t-body-s muted num">${esc(m.waliPhone)}</div>`:''):`<span class="muted">${t(cf.waliRule==='required'?'fm_notSet':'fm_waliOpt')}</span>`)+
  kv('groups',t('fm_witnesses'),wit.length?esc(wit.join(t('fm_amp'))):`<span class="muted">${t('fm_notSet')}</span>`)+`<div class="t-body-s muted fm_p">${esc(t('fm_wr_'+cf.witnessRule))}</div>`,EDIT('fm_wali',c.id))+
 CARD('redeem',t('fm_mahrT'),kv('payments',t('fm_mahrP'),mahr(m.mahrPromptText,m.mahrPromptCents))+kv('schedule',t('fm_mahrD'),mahr(m.mahrDeferredText,m.mahrDeferredCents)),EDIT('fm_mahr',c.id))+
 CARD('school',t('fm_courseT'),kv('menu_book',t('fm_course'),V(m.courseName))+kv('event_available',t('fm_courseDone'),m.courseDone?esc(fFull(m.courseDone)):`<span class="muted">${t('fm_notYet')}</span>`)+`<div class="t-body-s muted fm_p num">${esc(t('fm_preN',{n:c.sess.filter(s=>s.kind==='premarital'&&s.status==='held').length}))}</div>`,EDIT('fm_course',c.id))+
 checklistCard(c,MCHK)+
 CARD('description',t('fm_licT'),(m.licenseType?kv('badge',t('fm_licType'),esc(t('fm_lt_'+m.licenseType))+` · ${esc(t('fm_countyX',{c:m.licenseCounty||''}))}`)+kv('event',t('fm_issued'),m.issued?esc(fFull(m.issued))+`<div class="t-body-s muted">${esc(t('fm_expires',{d:fFull(exp)}))}</div>`:`<span class="muted">${t('fm_notSet')}</span>`):`<p class="t-body-m muted fm_p">${esc(t(cf.requireLicense?'fm_licNeed':'fm_licNone'))}</p>`)+
  kv('celebration',t('fm_ceremony'),m.cer?esc(fFull(m.cer))+(m.ceremonyPlace?` · ${esc(m.ceremonyPlace)}`:'')+(m.officiant?`<div class="t-body-s muted">${esc(t('fm_offX',{n:m.officiant}))}</div>`:''):`<span class="muted">${t('fm_notSet')}</span>`)+ret+
  (m.licenseType?`<div class="t-body-s muted fm_p">${esc(t(m.licenseType==='confidential'?'fm_retConf':'fm_retPub'))}</div>`:'')+
  `<div class="t-body-s muted fm_p">${esc(t('fm_bookImam'))}</div><div class="btn-row">${canE()&&m.licenseType&&m.cer&&!m.returned?BT('tonal','fm_ret',t('fm_retBtn'),{id:c.id},'assignment_turned_in'):''}${relOn?BT('text','fm_rel',t('fm_openRel'),{},'mosque'):''}</div>`,EDIT('fm_lic',c.id))+
 CARD('workspace_premium',t('fm_certMT'),m.certNumber?kv('tag',t('fm_certNo'),esc(m.certNumber))+kv('event',t('fm_certOn'),DV(m.certOn)):`<p class="t-body-m muted fm_p">${esc(t('fm_certNone'))}</p>`,canE()?BT('text','fm_cert',t(m.certNumber?'fm_edit':'fm_certRec'),{id:c.id}):'')}

function divorceCards(c){const d=c.dv||{};const cf=cfg();const mode=modeOf(d.divType);
 const end=d.iEnd||iddahCalc(d.iddahRule,d.iStart);
 const civBlock=cf.civilPolicy==='before'&&!civilDone(d);
 return partiesCard(c,'fm_husband','fm_wife')+
 CARD('balance',t('fm_divT'),kv('category',t('fm_type'),esc(dLabel(d.divType))+(mode==='refer'?' '+TAG('info',t('fm_referTag')):''))+kv('person',t('fm_initBy'),esc(t('fm_ib_'+d.initiatedBy)))+
  (d.divType==='talaq'?kv('looks_one',t('fm_talaqN'),d.talaqNumber?esc(t('fm_tn_'+d.talaqNumber)):`<span class="muted">${t('fm_notStated')}</span>`):'')+(d.divType==='khul'?kv('redeem',t('fm_khulTerms'),V(d.khulTerms)):'')+
  kv('favorite',t('fm_marriedOn'),DV(d.married))+kv('workspace_premium',t('fm_nikahRef'),V(d.nikahRef))+
  (mode==='refer'?`<p class="t-body-s muted fm_p">${esc(t('fm_referS',{c:cf.referCouncil||t('fm_outside')}))}</p>`:''),EDIT('fm_div',c.id))+
 CARD('gavel',t('fm_civT'),kv('gavel',t('fm_civStatus'),esc(t('fm_cv_'+d.civilStatus)))+(d.civilCounty?kv('location_on',t('fm_county'),esc(d.civilCounty)):'')+(d.filed?kv('event',t('fm_filed'),esc(fFull(d.filed))):'')+(d.judg?kv('event_available',t('fm_judg'),esc(fFull(d.judg))):'')+
  (d.civilStatus==='judgment'?kv('visibility',t('fm_copySeen'),esc(t(d.civilCopySeen?'fm_yes':'fm_no'))):'')+`<p class="t-body-s muted fm_p">${esc(t('fm_cp_'+cf.civilPolicy))}</p>`,EDIT('fm_civ',c.id))+
 CARD('handshake',t('fm_arbT'),`<p class="t-body-s muted fm_p">${esc(t('fm_arbS'))}</p>`+(c.paused?`<p class="t-body-m fm_p fm_errt">${esc(t('fm_arbPaused'))}</p>`:
  kv('person',t('fm_hakamA'),d.hakamA?esc(d.hakamA)+(d.hakamARelation?` · ${esc(d.hakamARelation)}`:''):`<span class="muted">${t('fm_notSet')}</span>`)+kv('person',t('fm_hakamB'),d.hakamB?esc(d.hakamB)+(d.hakamBRelation?` · ${esc(d.hakamBRelation)}`:''):`<span class="muted">${t('fm_notSet')}</span>`)+
  `<div class="t-body-s muted fm_p num">${esc(t('fm_recN',{n:c.sess.filter(s=>(s.kind==='reconcile'||s.kind==='arbitration')&&s.status==='held').length}))}</div>`+
  (!c.screenedAt?`<p class="t-body-s fm_p fm_warnt">${esc(t('fm_arbNeedScr'))}</p>`:canE()&&isOpen(c)?`<div class="btn-row">${BT('tonal','fm_sess',t('fm_addMeet'),{id:c.id,v:'med'},'add')}</div>`:'')),c.paused||!c.screenedAt?'':EDIT('fm_arb',c.id))+
 CARD('hourglass_top',t('fm_iddahT'),kv('event',t('fm_decision'),DV(d.dec))+kv('rule',t('fm_rule'),d.iddahRule?esc(t('fm_r_'+d.iddahRule)):`<span class="muted">${t('fm_notSet')}</span>`)+kv('play_arrow',t('fm_iStart'),DV(d.iStart))+
  kv('stop',t('fm_iEnd'),end?esc(fFull(end))+(fH(end)?`<div class="t-body-s muted">${esc(fH(end))}</div>`:'')+(daysTo(end)>0?' '+TAG('info',t('fm_daysLeft',{n:daysTo(end)})):''):`<span class="muted">${esc(t(d.iStart&&d.iddahRule!=='none'?'fm_iManual':'fm_notSet'))}</span>`)+`<p class="t-body-s muted fm_p">${esc(t('fm_iddahNote'))}</p>`,EDIT('fm_iddah',c.id))+
 checklistCard(c,DCHK)+
 CARD('workspace_premium',t('fm_certDT'),(d.certNumber?kv('tag',t('fm_certNo'),esc(d.certNumber))+kv('event',t('fm_certOn'),DV(d.certOn)):`<p class="t-body-m muted fm_p">${esc(t(mode==='refer'?'fm_certRefer':civBlock?'fm_certCivil':'fm_certNone'))}</p>`)+`<p class="t-body-s muted fm_p">${esc(t('fm_certLegal'))}</p>`,
  canE()&&mode!=='refer'&&!civBlock?BT('text','fm_cert',t(d.certNumber?'fm_edit':'fm_certRec'),{id:c.id}):'')}

function apptCard(c){const L=c.sess.slice().sort((a,b)=>b.at-a.at);
 return CARD('event_note',t('fm_apptT'),L.length?`<div class="list fm_flat">${L.map(s=>`<div class="li fm_row"><span class="datebox"><b class="num">${s.at.getDate()}</b><small>${MH.fMon(s.at)}</small></span><span class="grow"><div class="t-body-l">${esc(t('fm_k_'+s.kind))}${s.withWhom?' · '+esc(s.withWhom):''}</div><div class="t-body-m muted num">${esc(fTime(s.at))}${s.summary?' · '+esc(s.summary):''}</div></span>
  ${canE()?`<label class="tf tf-sm"><select data-fmsess="${s.id}" aria-label="${esc(t('fm_status'))}">${['scheduled','held','missed','cancelled'].map(v=>`<option value="${v}" ${v===s.status?'selected':''}>${t('fm_ss_'+v)}</option>`).join('')}</select><span class="trail">${ms('arrow_drop_down')}</span></label>`:TAG('neutral',t('fm_ss_'+s.status))}</div>`).join('')}</div>`:`<p class="t-body-m muted fm_p">${t('fm_noAppt')}</p>`,
  canE()&&isOpen(c)?BT('text','fm_sess',t('fm_add'),{id:c.id,v:'gen'}):'')}
function refCard(c){return CARD('psychology',t('fm_refT'),`<p class="t-body-s muted fm_p">${esc(t('fm_refS'))}</p>`+(c.refs.length?`<div class="list fm_flat">${c.refs.map(r=>`<div class="li fm_row"><span class="lead lo">${ms('psychology')}</span><span class="grow"><div class="t-body-l">${esc(r.counselor)} · ${esc(t('fm_lic_'+r.licenseType))}</div><div class="t-body-m muted num">${esc([r.practice,r.phone,r.on?fDay(r.on):''].filter(Boolean).join(' · '))}</div></span>
  ${canE()?`<label class="tf tf-sm"><select data-fmref="${r.id}" aria-label="${esc(t('fm_status'))}">${['referred','accepted','declined','completed'].map(v=>`<option value="${v}" ${v===r.status?'selected':''}>${t('fm_rs_'+v)}</option>`).join('')}</select><span class="trail">${ms('arrow_drop_down')}</span></label>`:''}</div>`).join('')}</div>`:''),
  canE()&&isOpen(c)?BT('text','fm_ref',t('fm_add'),{id:c.id}):'')}
function notesCard(c){const cc=confCount(c.id);const open=st.conf&&st.conf.caseId===c.id;
 let conf='';
 if(canM()){conf=`<div class="divider fm_div"></div><div class="fm_ch"><span class="lead sq hi">${ms('lock')}</span><div class="grow"><div class="t-title-s">${t('fm_confT')}</div><div class="t-body-s muted">${esc(open?t('fm_confOpen',{t:fTime(st.conf.at)}):t('fm_confN',{n:cc}))}</div></div>${open?BT('text','fm_lock',t('fm_lockBtn'),{id:c.id}):BT('tonal','fm_unlock',t('fm_unlockBtn'),{id:c.id},'lock_open')}</div>`;
  if(open)conf+=(st.conf.notes.length?`<div class="list fm_flat">${st.conf.notes.map(n=>noteRow(n)).join('')}</div>`:`<p class="t-body-m muted fm_p">${t('fm_confNone')}</p>`)+`<div class="btn-row">${BT('text','fm_note',t('fm_addConf'),{id:c.id,v:'conf'},'add')}</div>`}
 return CARD('sticky_note_2',t('fm_notesT'),(c.notes.length?`<div class="list fm_flat">${c.notes.map(noteRow).join('')}</div>`:`<p class="t-body-m muted fm_p">${t('fm_noNotes')}</p>`)+conf,canE()?BT('text','fm_note',t('fm_add'),{id:c.id,v:'std'}):'')}
const noteRow=n=>`<div class="li fm_row fm_noterow"><span class="grow"><div class="t-body-m fm_pre">${esc(n.body)}</div><div class="t-body-s muted num">${esc((n.authorEmail||'')+' · '+fDay(new Date(n.createdAt))+' '+fTime(new Date(n.createdAt)))}</div></span></div>`;

/* ---------- dialogs ---------- */
const F=()=>st.f;
/* ---------- guided wizards (MH.wizard) ----------
   Opening a file and finishing a nikah follow a fixed order, so they are wizards: one topic per step, a review step,
   a draft kept if the dialog is closed. The private safety screening is always the first step, because counseling,
   reconciliation and mediation must not start before it (Model Standards of Practice for Family and Divorce Mediation,
   AFCC/ABA, Standard X: screen for domestic abuse before and during mediation). */
let WZC=null;
const WF_=(id,o)=>MH.field({id:'fm_w_'+id,...o});
const rd=keys=>v=>{const o={};keys.forEach(k=>{const x=MH.val('fm_w_'+k);if(x!==undefined)o[k]=x});return o};
const wseg=(g,v,items)=>`<div class="seg full" role="group">${items.map(([k,l])=>`<button type="button" class="st ${v[g]===k?'on':''}" aria-pressed="${v[g]===k}" data-act="fm_wseg" data-g="${g}" data-k="${k}">${v[g]===k?ms('check'):''}${esc(l)}</button>`).join('')}</div>`;
const wchk=(g,v,lbl,sub)=>`<button type="button" class="check-row st" data-act="fm_wtog" data-g="${g}" aria-pressed="${!!v[g]}"><span class="cb ${v[g]?'on':''}">${v[g]?ms('check'):''}</span><span class="grow"><span class="lbl t-body-l">${esc(lbl)}</span>${sub?`<span class="t-body-s muted fm_block">${esc(sub)}</span>`:''}</span></button>`;
const werr=m=>m?`<div class="t-body-s fm_errt" role="alert">${esc(m)}</div>`:'';
const QS=['q1','q2','q3'];
const risk=v=>v.scr==='now'&&QS.some(k=>v[k]==='yes');
const scrInit={scr:'now',q1:'',q2:'',q3:'',sep:false};
function safetyStep(kind){return {id:'safety',title:t('fm_wz_safety'),sub:t('fm_scrS'),
 render:(v,e)=>wseg('scr',v,[['now',t('fm_wz_scrNow')],['later',t('fm_wz_scrLater')]])+(v.scr==='now'?
  NOTE('','privacy_tip',esc(t('fm_scrHow')))+QS.map(k=>`<div><div class="t-body-l fm_q">${esc(t('fm_'+k))}</div>${wseg(k,v,[['no',t('fm_no')],['yes',t('fm_yes')]])}</div>`).join('')+wchk('sep',v,t('fm_scrSep'))+werr(e.x)+`<p class="t-body-s muted fm_p">${esc(t('fm_scrPriv'))}</p>`
  :NOTE('warn','schedule',esc(t(kind==='divorce'?'fm_wz_laterD':'fm_wz_laterM')))),
 validate:v=>v.scr==='now'&&(!QS.every(k=>v[k])||!v.sep)?{x:t('fm_scrErr')}:null,
 summary:v=>[[t('fm_scrT'),risk(v)?TAG('bad',t('fm_wz_scrRisk'),'health_and_safety'):esc(t(v.scr==='now'?'fm_wz_scrClear':'fm_wz_scrLaterS'))]]}}
function coupleStep(kind){const A=kind==='divorce'?'fm_husband':'fm_groom',B=kind==='divorce'?'fm_wife':'fm_bride';
 return {id:'couple',title:t('fm_partiesT'),sub:t('fm_newSub'),
 render:(v,e)=>WF_('a',{label:t(A),value:v.a,err:e.a,autofocus:true,attrs:'maxlength="120" autocomplete="off"'})+`<div class="row2">${WF_('aPh',{label:t('fm_phone'),kind:'tel',value:v.aPh,err:e.aPh,optional:true,attrs:'maxlength="40"'})}${WF_('aEm',{label:t('fm_email'),kind:'email',value:v.aEm,err:e.aEm,optional:true,attrs:'maxlength="160"'})}</div>`+
  WF_('b',{label:t(B),value:v.b,err:e.b,attrs:'maxlength="120" autocomplete="off"'})+`<div class="row2">${WF_('bPh',{label:t('fm_phone'),kind:'tel',value:v.bPh,err:e.bPh,optional:true,attrs:'maxlength="40"'})}${WF_('bEm',{label:t('fm_email'),kind:'email',value:v.bEm,err:e.bEm,optional:true,attrs:'maxlength="160"'})}</div>`+
  `<div class="row2">${WF_('opened',{label:t('fm_opened'),kind:'date',value:v.opened,err:e.opened})}${WF_('coord',{label:t('fm_coord'),value:v.coord,help:t('fm_coordH'),optional:true,attrs:'maxlength="120"'})}</div>`+
  (kind==='marriage'?wchk('adults',v,t('fm_adultsQ'),t('fm_adultsH'))+werr(e.adults):''),
 read:rd(['a','aPh','aEm','b','bPh','bEm','opened','coord']),
 validate:v=>{const e=partyErrs(v);if(!pISO(v.opened))e.opened=t('fm_dateErr');else if(pISO(v.opened)>today())e.opened=t('fm_futureErr');if(kind==='marriage'&&!v.adults)e.adults=t('fm_adultsErr');return e},
 summary:v=>[[t(A),esc([v.a,v.aPh,v.aEm].filter(Boolean).join(' · '))],[t(B),esc([v.b,v.bPh,v.bEm].filter(Boolean).join(' · '))],[t('fm_opened'),esc(v.opened?fFull(pISO(v.opened)):'')],[t('fm_coord'),esc(v.coord)]].concat(kind==='marriage'?[[t('fm_adults'),esc(t(v.adults?'fm_adultsYes':'fm_adultsNo'))]]:[])}}

/* 1. Open a marriage file: safety → couple → wali and witnesses → mahr → counseling → license → review.
   The parts of the nikah come first, the civil license last (it may not exist yet at intake and expires 90 days after
   issue: California Family Code §§ 350, 356, 500). Every step but the couple can be filled in later on the file. */
function marriageWizard(){const cf=cfg();const skipRisk=v=>risk(v);const money2=c=>c==null||Number.isNaN(c)?'':money(c/100);
 return WZC=MH.wizard({id:'family.marriage',title:t('fm_newM'),finishLabel:t('fm_create'),
 initial:{...scrInit,a:'',aPh:'',aEm:'',b:'',bPh:'',bEm:'',opened:iso(today()),coord:st.last.coord,adults:false,wn:'',wr:'',wp:'',w1:'',w2:'',w3:'',mpt:'',mpc:'',mdt:'',mdc:'',cn:'',cd:'',lic:'later',lt:'',lc:st.last.county,li:'',cer:'',cp:'',off:st.last.off},
 review:{render:v=>risk(v)?NOTE('bad','health_and_safety',esc(t('fm_wz_riskRevM'))):''},
 steps:[safetyStep('marriage'),coupleStep('marriage'),
  {id:'wali',title:t('fm_waliT'),sub:t('fm_wl_'+cf.waliRule),skip:skipRisk,
   render:(v,e)=>WF_('wn',{label:t('fm_wali'),value:v.wn,autofocus:true,optional:cf.waliRule!=='required',attrs:'maxlength="120"'})+`<div class="row2">${WF_('wr',{label:t('fm_relation'),value:v.wr,optional:true,attrs:'maxlength="120"'})}${WF_('wp',{label:t('fm_phone'),kind:'tel',value:v.wp,err:e.wp,optional:true,attrs:'maxlength="40"'})}</div>`+
    `<div class="t-title-s">${t('fm_witnesses')}</div><p class="t-body-s muted fm_p">${esc(t('fm_wr_'+cf.witnessRule))} ${esc(t('fm_wz_witLater'))}</p>`+
    WF_('w1',{label:t('fm_w1'),value:v.w1,err:e.w1,optional:true,attrs:'maxlength="120"'})+WF_('w2',{label:t('fm_w2'),value:v.w2,optional:true,attrs:'maxlength="120"'})+WF_('w3',{label:t('fm_w3'),value:v.w3,optional:true,help:t('fm_w3H'),attrs:'maxlength="120"'}),
   read:rd(['wn','wr','wp','w1','w2','w3']),
   validate:v=>{const e={};if(!phoneOk(v.wp))e.wp=t('fm_phoneErr');if(v.w2&&!v.w1)e.w1=t('fm_w1Err');return e},
   summary:v=>[[t('fm_wali'),esc([v.wn,v.wr,v.wp].filter(Boolean).join(' · '))],[t('fm_witnesses'),esc([v.w1,v.w2,v.w3].filter(Boolean).join(t('fm_amp')))]]},
  {id:'mahr',title:t('fm_mahrT'),sub:t('fm_mahrSub'),skip:skipRisk,
   render:(v,e)=>WF_('mpt',{label:t('fm_mahrP'),kind:'textarea',value:v.mpt,help:t('fm_mahrPH'),optional:true,autofocus:true,attrs:'maxlength="500"'})+WF_('mpc',{label:t('fm_amount'),kind:'number',value:v.mpc,err:e.mpc,attrs:'min="0" step="0.01" inputmode="decimal"'})+
    WF_('mdt',{label:t('fm_mahrD'),kind:'textarea',value:v.mdt,help:t('fm_mahrDH'),optional:true,attrs:'maxlength="500"'})+WF_('mdc',{label:t('fm_amount'),kind:'number',value:v.mdc,err:e.mdc,attrs:'min="0" step="0.01" inputmode="decimal"'}),
   read:rd(['mpt','mpc','mdt','mdc']),
   validate:v=>{const e={};if(Number.isNaN(centsOf(v.mpc)))e.mpc=t('fm_amtErr');if(Number.isNaN(centsOf(v.mdc)))e.mdc=t('fm_amtErr');return e},
   summary:v=>[[t('fm_mahrP'),esc([v.mpt,money2(centsOf(v.mpc))].filter(Boolean).join(' · '))],[t('fm_mahrD'),esc([v.mdt,money2(centsOf(v.mdc))].filter(Boolean).join(' · '))]]},
  {id:'course',title:t('fm_courseT'),sub:t('fm_wz_courseSub'),skip:skipRisk,
   render:(v,e)=>WF_('cn',{label:t('fm_course'),value:v.cn,help:t('fm_courseH'),optional:true,autofocus:true,attrs:'maxlength="160"'})+WF_('cd',{label:t('fm_courseDone'),kind:'date',value:v.cd,err:e.cd,optional:true,help:t('fm_wz_cdH')}),
   read:rd(['cn','cd']),
   validate:v=>v.cd&&pISO(v.cd)>today()?{cd:t('fm_futureErr')}:null,
   summary:v=>[[t('fm_course'),esc(v.cn)],[t('fm_courseDone'),esc(v.cd?fFull(pISO(v.cd)):'')]]},
  {id:'license',title:t('fm_licT'),sub:t(cf.requireLicense?'fm_licNeed':'fm_wz_licSub'),skip:skipRisk,
   render:(v,e)=>wseg('lic',v,[['later',t('fm_wz_licLater')],['have',t('fm_wz_licHave')]])+(v.lic!=='have'?`<p class="t-body-s muted fm_p">${esc(t('fm_wz_licLaterH'))}</p>`:
    `<div class="t-label-l">${t('fm_licType')}</div>${wseg('lt',v,[['public',t('fm_lt_public')],['confidential',t('fm_lt_confidential')]])}${werr(e.lt)}<p class="t-body-s muted fm_p">${esc(t(v.lt==='confidential'?'fm_ltConfH':'fm_ltPubH'))}</p>`+
    `<div class="row2">${WF_('lc',{label:t('fm_county'),value:v.lc,err:e.lc,attrs:'maxlength="60"'})}${WF_('li',{label:t('fm_issued'),kind:'date',value:v.li,err:e.li,help:t('fm_issuedH'),optional:true})}</div>`+
    `<div class="row2">${WF_('cer',{label:t('fm_ceremony'),kind:'date',value:v.cer,err:e.cer,optional:true})}${WF_('cp',{label:t('fm_place'),value:v.cp,optional:true,attrs:'maxlength="160"'})}</div>`+WF_('off',{label:t('fm_officiant'),value:v.off,help:t('fm_offH'),optional:true,attrs:'maxlength="120"'})),
   read:rd(['lc','li','cer','cp','off']),
   validate:v=>v.lic==='have'?licErrs(v):null,
   summary:v=>v.lic!=='have'?[[t('fm_licT'),esc(t('fm_wz_licLaterS'))]]:[[t('fm_licType'),esc(v.lt?t('fm_lt_'+v.lt)+' · '+t('fm_countyX',{c:v.lc}):'')],[t('fm_issued'),esc(v.li?fFull(pISO(v.li)):'')],[t('fm_ceremony'),esc([v.cer?fFull(pISO(v.cer)):'',v.cp].filter(Boolean).join(' · '))],[t('fm_officiant'),esc(v.off)]]}],
 onFinish:async(v,btn)=>{const sc=v.scr==='now',pz=risk(v),have=!pz&&v.lic==='have',keep=!pz;
  const vars={openedOn:v.opened,...partyVars(v),bothAdults:!!v.adults,
   waliName:keep?nn(v.wn):null,waliRelation:keep?nn(v.wr):null,waliPhone:keep?nn(v.wp):null,witness1:keep?nn(v.w1):null,witness2:keep?nn(v.w2):null,witness3:keep?nn(v.w3):null,
   mahrPromptText:keep?nn(v.mpt):null,mahrPromptCents:keep?centsOf(v.mpc):null,mahrDeferredText:keep?nn(v.mdt):null,mahrDeferredCents:keep?centsOf(v.mdc):null,courseName:keep?nn(v.cn):null,courseDoneOn:keep?nn(v.cd):null,
   licenseType:have?v.lt:null,licenseCounty:have?v.lc:null,licenseIssuedOn:have?nn(v.li):null,ceremonyOn:have?nn(v.cer):null,ceremonyPlace:have?nn(v.cp):null,officiant:have?nn(v.off):null};
  if(sc)vars.paused=pz;
  const r=await MH.mutate(sc?'FmOpenMarriageScreened':'FmOpenMarriage',vars,{btn,success:t(pz?'fm_wz_openedPaused':'fm_createdM')});
  if(!r)return null;remember({coord:v.coord,county:have?v.lc:'',off:have?v.off:''});return openCase('marriage',r.fmCase_insert.id)}})}
function licErrs(v){const e={};if(!v.lt)e.lt=t('fm_ltErr');if(String(v.lc||'').trim().length<2)e.lc=t('fm_countyErr');
 const li=pISO(v.li),cer=pISO(v.cer);if(li&&li>today())e.li=t('fm_futureErr');
 if(li&&cer){if(cer<li)e.cer=t('fm_cerBefore');else if(cer>addD(li,90))e.cer=t('fm_cerAfter',{d:fFull(addD(li,90))})}return e}
async function openCase(kind,id){try{await MH.refresh('family.')}catch(e){}st.tab=kind;st.page='case';st.caseId=id;if(MH.view!=='family')go('family');else render();window.scrollTo(0,0);return true}

/* 2. Open a divorce or separation file: safety → couple → divorce details → civil divorce → review.
   Safety first, then the type and who asked, then the civil case, because a religious divorce does not end a civil
   marriage in California (Family Code § 310). Court papers are never stored (owner decision, wave 2). */
function divorceWizard(){const cf=cfg();
 return WZC=MH.wizard({id:'family.divorce',title:t('fm_newD'),finishLabel:t('fm_create'),
 initial:{...scrInit,a:'',aPh:'',aEm:'',b:'',bPh:'',bEm:'',opened:iso(today()),coord:st.last.coord,type:'talaq',ib:'husband',tn:'0',kt:'',married:'',nref:'',cs:'unknown',cc:st.last.county,cf:'',cj:'',seen:false},
 review:{render:v=>risk(v)?NOTE('bad','health_and_safety',esc(t('fm_wz_riskRevD'))):''},
 steps:[safetyStep('divorce'),coupleStep('divorce'),
  {id:'details',title:t('fm_divT'),
   render:(v,e)=>`<div class="row2">${WF_('type',{label:t('fm_type'),kind:'select',value:v.type,options:DTYPES.map(k=>[k,dLabel(k)])})}${WF_('ib',{label:t('fm_initBy'),kind:'select',value:v.ib,options:['husband','wife','both'].map(k=>[k,t('fm_ib_'+k)])})}</div>`+
    (modeOf(v.type)==='refer'?NOTE('info','forward',esc(t('fm_referS',{c:cf.referCouncil||t('fm_outside')}))):'')+
    (v.type==='talaq'?WF_('tn',{label:t('fm_talaqN'),kind:'select',value:v.tn,options:[['0',t('fm_notStated')],['1',t('fm_tn_1')],['2',t('fm_tn_2')],['3',t('fm_tn_3')]],help:t('fm_tnH')}):'')+
    (v.type==='khul'?WF_('kt',{label:t('fm_khulTerms'),kind:'textarea',value:v.kt,help:t('fm_khulH'),optional:true,attrs:'maxlength="500"'}):'')+
    `<div class="row2">${WF_('married',{label:t('fm_marriedOn'),kind:'date',value:v.married,err:e.married,optional:true})}${WF_('nref',{label:t('fm_nikahRef'),value:v.nref,optional:true,attrs:'maxlength="80"'})}</div>`,
   read:rd(['type','ib','tn','kt','married','nref']),
   validate:v=>v.married&&pISO(v.married)>today()?{married:t('fm_futureErr')}:null,
   summary:v=>[[t('fm_type'),esc(dLabel(v.type))+(modeOf(v.type)==='refer'?' '+TAG('info',t('fm_referTag')):'')],[t('fm_initBy'),esc(t('fm_ib_'+v.ib))],v.type==='talaq'?[t('fm_talaqN'),esc(+v.tn?t('fm_tn_'+v.tn):t('fm_notStated'))]:null,v.type==='khul'?[t('fm_khulTerms'),esc(v.kt)]:null,[t('fm_marriedOn'),esc(v.married?fFull(pISO(v.married)):'')],[t('fm_nikahRef'),esc(v.nref)]]},
  {id:'civil',title:t('fm_civT'),sub:t('fm_cp_'+cf.civilPolicy),
   render:(v,e)=>WF_('cs',{label:t('fm_civStatus'),kind:'select',value:v.cs,options:['unknown','none','filed','judgment','noCivil'].map(k=>[k,t('fm_cv_'+k)])})+
    (['filed','judgment'].includes(v.cs)?`<div class="row2">${WF_('cc',{label:t('fm_county'),value:v.cc,optional:true,attrs:'maxlength="60"'})}${WF_('cf',{label:t('fm_filed'),kind:'date',value:v.cf,err:e.cf,optional:true})}</div>`:'')+
    (v.cs==='judgment'?WF_('cj',{label:t('fm_judg'),kind:'date',value:v.cj,err:e.cj})+wchk('seen',v,t('fm_copySeen'),t('fm_copySeenH')):'')+
    NOTE('','folder_off',esc(t('fm_wz_courtOut'))),
   read:rd(['cs','cc','cf','cj']),
   validate:v=>{const e={};const cf_=pISO(v.cf),cj=pISO(v.cj);if(cf_&&cf_>today())e.cf=t('fm_futureErr');if(v.cs==='judgment'){if(!cj)e.cj=t('fm_judgErr');else if(cj>today())e.cj=t('fm_futureErr');else if(cf_&&cj<cf_)e.cj=t('fm_wz_judgBefore')}return e},
   summary:v=>[[t('fm_civStatus'),esc(t('fm_cv_'+v.cs))],['filed','judgment'].includes(v.cs)?[t('fm_county'),esc(v.cc)]:null,['filed','judgment'].includes(v.cs)&&v.cf?[t('fm_filed'),esc(fFull(pISO(v.cf)))]:null,v.cs==='judgment'?[t('fm_judg'),esc(v.cj?fFull(pISO(v.cj)):'')]:null,v.cs==='judgment'?[t('fm_copySeen'),esc(t(v.seen?'fm_yes':'fm_no'))]:null]}],
 onFinish:async(v,btn)=>{const sc=v.scr==='now',pz=risk(v);const fl=['filed','judgment'].includes(v.cs),j=v.cs==='judgment';
  const vars={openedOn:v.opened,...partyVars(v),divType:v.type,initiatedBy:v.ib,talaqNumber:v.type==='talaq'?+v.tn||0:0,khulTerms:v.type==='khul'?nn(v.kt):null,marriedOn:nn(v.married),nikahRef:nn(v.nref),iddahRule:ruleDefault(v.type),
   civilStatus:v.cs,civilCounty:fl?nn(v.cc):null,civilFiledOn:fl?nn(v.cf):null,civilJudgmentOn:j?v.cj:null,civilCopySeen:j&&!!v.seen};
  if(sc)vars.paused=pz;
  const r=await MH.mutate(sc?'FmOpenDivorceScreened':'FmOpenDivorce',vars,{btn,success:t(pz?'fm_wz_openedPaused':'fm_createdD')});
  if(!r)return null;remember({coord:v.coord,county:fl?v.cc:''});return openCase('divorce',r.fmCase_insert.id)}})}

/* 3. Finish the nikah (after the ceremony): ceremony → license returned → certificate → review.
   The order is the legal one: the person who solemnizes returns the license within 10 days (Family Code §§ 359(e),
   423, 506); the masjid's own Islamic certificate comes last. Saved in one transaction (FmCompleteNikah). */
function completeWizard(c){const m=c.m||{};const cf=cfg();const hasLic=!!m.licenseType;
 const yr=today().getFullYear();const n=CASES.filter(z=>z.kind==='marriage'&&z.m&&z.m.certNumber).length+1;
 return WZC=MH.wizard({id:'family.complete.'+c.id,title:t('fm_wz_doneT'),finishLabel:t('fm_save'),
 initial:{cer:m.ceremonyOn||iso(today()),cp:m.ceremonyPlace||'',off:m.officiant||st.last.off,ret:m.licenseReturnedOn?'yes':'no',rd:m.licenseReturnedOn||iso(today()),rb:m.licenseReturnedBy||m.officiant||st.last.off,
  cert:'now',cno:m.certNumber||`NK-${yr}-${String(n).padStart(3,'0')}`,con:m.certIssuedOn||iso(today())},
 steps:[
  {id:'cer',title:t('fm_ceremony'),sub:t('fm_wz_cerSub'),
   render:(v,e)=>WF_('cer',{label:t('fm_wz_cerOn'),kind:'date',value:v.cer,err:e.cer,autofocus:true,help:m.issued?t('fm_expires',{d:fFull(licExpires(m))}):''})+WF_('cp',{label:t('fm_place'),value:v.cp,optional:true,attrs:'maxlength="160"'})+WF_('off',{label:t('fm_officiant'),value:v.off,help:t('fm_offH'),optional:true,attrs:'maxlength="120"'}),
   read:rd(['cer','cp','off']),
   validate:v=>{const d=pISO(v.cer);if(!d)return {cer:t('fm_dateErr')};if(d>today())return {cer:t('fm_wz_cerFuture')};
    if(m.issued){if(d<m.issued)return {cer:t('fm_cerBefore')};if(d>licExpires(m))return {cer:t('fm_cerAfter',{d:fFull(licExpires(m))})}}return null},
   summary:v=>[[t('fm_wz_cerOn'),esc(v.cer?fFull(pISO(v.cer)):'')],[t('fm_place'),esc(v.cp)],[t('fm_officiant'),esc(v.off)]]},
  {id:'ret',title:t('fm_wz_retT'),sub:t(m.licenseType==='confidential'?'fm_retConf':'fm_retPub'),skip:()=>!hasLic,
   render:(v,e)=>wseg('ret',v,[['yes',t('fm_wz_retYes')],['no',t('fm_wz_retNo')]])+(v.ret==='yes'?`<div class="row2">${WF_('rd',{label:t('fm_retOn'),kind:'date',value:v.rd,err:e.rd})}${WF_('rb',{label:t('fm_retByWho'),value:v.rb,optional:true,attrs:'maxlength="120"'})}</div>`:
    `<p class="t-body-s muted fm_p">${esc(v.cer?t('fm_wz_retDue',{d:fFull(addD(pISO(v.cer)||today(),10))}):'')}</p>`),
   read:rd(['rd','rb']),
   validate:v=>{if(v.ret!=='yes')return null;const d=pISO(v.rd),cer=pISO(v.cer);if(!d)return {rd:t('fm_dateErr')};if(d>today())return {rd:t('fm_futureErr')};if(cer&&d<cer)return {rd:t('fm_retBefore')};return null},
   summary:v=>[[t('fm_wz_retT'),esc(v.ret==='yes'?[fFull(pISO(v.rd)),v.rb].filter(Boolean).join(' · '):t('fm_wz_retNo'))]]},
  {id:'cert',title:t('fm_certMT'),sub:t('fm_wz_certSub'),
   render:(v,e)=>wseg('cert',v,[['now',t('fm_wz_certNow')],['later',t('fm_wz_certLater')]])+(v.cert==='now'?WF_('cno',{label:t('fm_certNo'),value:v.cno,err:e.cno,help:t('fm_certNoH'),attrs:'maxlength="40"'})+WF_('con',{label:t('fm_certOn'),kind:'date',value:v.con,err:e.con}):''),
   read:rd(['cno','con']),
   validate:v=>{if(v.cert!=='now')return null;const e={};if(!v.cno)e.cno=t('fm_certNoErr');if(!pISO(v.con))e.con=t('fm_dateErr');return e},
   summary:v=>v.cert==='now'?[[t('fm_certNo'),esc(v.cno)],[t('fm_certOn'),esc(v.con?fFull(pISO(v.con)):'')]]:[[t('fm_certMT'),esc(t('fm_wz_certLater'))]]}],
 onFinish:async(v,btn)=>{const ret=hasLic&&v.ret==='yes',cert=v.cert==='now';
  const r=await MH.mutate('FmCompleteNikah',{caseId:c.id,ceremonyOn:v.cer,ceremonyPlace:nn(v.cp),officiant:nn(v.off),returnedOn:ret?v.rd:null,returnedBy:ret?nn(v.rb):null,certNumber:cert?v.cno:null,certIssuedOn:cert?v.con:null},{btn,refresh:['family.'],success:t('fm_wz_doneSaved')});
  if(r)remember({off:v.off});return r}})}
function partyErrs(f){const e={};if(String(f.a||'').trim().length<2)e.a=t('fm_nameErr');if(String(f.b||'').trim().length<2)e.b=t('fm_nameErr');
 if(!phoneOk(f.aPh))e.aPh=t('fm_phoneErr');if(!phoneOk(f.bPh))e.bPh=t('fm_phoneErr');if(!emailOk(f.aEm))e.aEm=t('fm_emailErr');if(!emailOk(f.bEm))e.bEm=t('fm_emailErr');return e}
const partyVars=f=>({coordinator:nn(f.coord),partyA:f.a.trim(),partyAPhone:nn(f.aPh),partyAEmail:nn(f.aEm),partyB:f.b.trim(),partyBPhone:nn(f.bPh),partyBEmail:nn(f.bEm)});
function partiesDlg(c,e={}){st.redraw=()=>partiesDlg(c,e);const mar=c.kind==='marriage';
 dlg(t('fm_partiesT'),`${tf('a',t(mar?'fm_groom':'fm_husband'),{err:e.a,auto:true,a:'maxlength="120"'})}<div class="row2">${tf('aPh',t('fm_phone'),{type:'tel',err:e.aPh})}${tf('aEm',t('fm_email'),{type:'email',err:e.aEm})}</div>
  ${tf('b',t(mar?'fm_bride':'fm_wife'),{err:e.b,a:'maxlength="120"'})}<div class="row2">${tf('bPh',t('fm_phone'),{type:'tel',err:e.bPh})}${tf('bEm',t('fm_email'),{type:'email',err:e.bEm})}</div>${tf('coord',t('fm_coord'),{a:'maxlength="120"'})}`,foot(t('fm_save'),'fm_partiesok',{id:c.id}))}
function waliDlg(c,e={}){st.redraw=()=>waliDlg(c,e);const cf=cfg();
 dlg(t('fm_waliT'),`${chk('adults',t('fm_adultsQ'),t('fm_adultsH'))}
  <div class="t-title-s">${t('fm_wali')}</div><p class="t-body-s muted fm_p">${esc(t('fm_wl_'+cf.waliRule))}</p>
  ${tf('wn',t('fm_name'),{err:e.wn,a:'maxlength="120"'})}<div class="row2">${tf('wr',t('fm_relation'),{a:'maxlength="120"'})}${tf('wp',t('fm_phone'),{type:'tel',err:e.wp})}</div>
  <div class="t-title-s">${t('fm_witnesses')}</div><p class="t-body-s muted fm_p">${esc(t('fm_wr_'+cf.witnessRule))} ${esc(t('fm_witConf'))}</p>
  ${tf('w1',t('fm_w1'),{err:e.w1,a:'maxlength="120"'})}${tf('w2',t('fm_w2'),{err:e.w2,a:'maxlength="120"'})}${tf('w3',t('fm_w3'),{a:'maxlength="120"',help:t('fm_w3H')})}`,foot(t('fm_save'),'fm_waliok',{id:c.id}))}
function mahrDlg(c,e={}){st.redraw=()=>mahrDlg(c,e);
 dlg(t('fm_mahrT'),`<p class="t-body-m muted fm_p">${esc(t('fm_mahrSub'))}</p>${ta('mpt',t('fm_mahrP'),{auto:true,max:500,help:t('fm_mahrPH')})}${tf('mpc',t('fm_amount'),{type:'number',err:e.mpc,a:'min="0" step="0.01" inputmode="decimal"'})}
  ${ta('mdt',t('fm_mahrD'),{max:500,help:t('fm_mahrDH')})}${tf('mdc',t('fm_amount'),{type:'number',err:e.mdc,a:'min="0" step="0.01" inputmode="decimal"'})}`,foot(t('fm_save'),'fm_mahrok',{id:c.id}))}
function courseDlg(c,e={}){st.redraw=()=>courseDlg(c,e);
 dlg(t('fm_courseT'),`${tf('cn',t('fm_course'),{auto:true,a:'maxlength="160"',help:t('fm_courseH')})}${tf('cd',t('fm_courseDone'),{type:'date',err:e.cd})}<p class="t-body-s muted fm_p">${esc(t('fm_courseSess'))}</p>`,foot(t('fm_save'),'fm_courseok',{id:c.id}))}
function licDlg(c,e={}){st.redraw=()=>licDlg(c,e);const f=F();
 dlg(t('fm_licT'),`<div class="t-label-l">${t('fm_licType')}</div>${segF('lt',[['public',t('fm_lt_public')],['confidential',t('fm_lt_confidential')]])}${e.lt?`<div class="t-body-s fm_errt">${esc(e.lt)}</div>`:''}
  <p class="t-body-s muted fm_p">${esc(t(f.lt==='confidential'?'fm_ltConfH':'fm_ltPubH'))}</p>
  <div class="row2">${tf('lc',t('fm_county'),{err:e.lc,a:'maxlength="60"'})}${tf('li',t('fm_issued'),{type:'date',err:e.li,help:t('fm_issuedH')})}</div>
  <div class="row2">${tf('cer',t('fm_ceremony'),{type:'date',err:e.cer})}${tf('cp',t('fm_place'),{a:'maxlength="160"'})}</div>${tf('off',t('fm_officiant'),{a:'maxlength="120"',help:t('fm_offH')})}`,foot(t('fm_save'),'fm_licok',{id:c.id}))}
function retDlg(c,e={}){st.redraw=()=>retDlg(c,e);const m=c.m;
 dlg(t('fm_retBtn'),`<p class="t-body-m fm_p">${esc(t(m.licenseType==='confidential'?'fm_retConf':'fm_retPub'))}</p>${tf('rd',t('fm_retOn'),{type:'date',err:e.rd,auto:true})}${tf('rb',t('fm_retByWho'),{a:'maxlength="120"'})}`,foot(t('fm_confirm'),'fm_retok',{id:c.id}))}
function certDlg(c,e={}){st.redraw=()=>certDlg(c,e);
 dlg(t(c.kind==='marriage'?'fm_certMT':'fm_certDT'),`${c.kind==='divorce'?NOTE('info','gavel',esc(t('fm_certLegal'))):''}${tf('cno',t('fm_certNo'),{err:e.cno,auto:true,a:'maxlength="40"',help:t('fm_certNoH')})}${tf('con',t('fm_certOn'),{type:'date',err:e.con})}`,foot(t('fm_save'),'fm_certok',{id:c.id}))}
function screenDlg(c,e={}){st.redraw=()=>screenDlg(c,e);const q=['q1','q2','q3'];
 dlg(t('fm_scrT'),`${NOTE('','privacy_tip',esc(t('fm_scrHow')))}${q.map(k=>`<div><div class="t-body-l fm_q">${esc(t('fm_'+k))}</div>${segF(k,[['no',t('fm_no')],['yes',t('fm_yes')]])}</div>`).join('')}
  ${chk('sep',t('fm_scrSep'))}${e.x?`<div class="t-body-s fm_errt">${esc(e.x)}</div>`:''}<p class="t-body-s muted fm_p">${esc(t('fm_scrPriv'))}</p>`,foot(t('fm_save'),'fm_screenok',{id:c.id}))}
function resDlg(){openDlg(head(esc(t('fm_pausedT')))+`<div class="dlg-body">${NOTE('bad','health_and_safety',esc(t('fm_riskNow')))}${resourcesHtml()}<p class="t-body-m fm_p">${esc(t('fm_pausedS'))}</p></div><div class="dlg-foot"><button class="btn filled st" data-act="closeDlg">${t('fm_done')}</button></div>`)}
function divDlg(c,e={}){st.redraw=()=>divDlg(c,e);const f=F();
 dlg(t('fm_divT'),`<div class="row2">${sel('type',t('fm_type'),DTYPES.map(k=>[k,dLabel(k)]))}${sel('ib',t('fm_initBy'),['husband','wife','both'].map(k=>[k,t('fm_ib_'+k)]))}</div>
  ${f.type==='talaq'?sel('tn',t('fm_talaqN'),[['0',t('fm_notStated')],['1',t('fm_tn_1')],['2',t('fm_tn_2')],['3',t('fm_tn_3')]],{help:t('fm_tnH')}):''}${f.type==='khul'?ta('kt',t('fm_khulTerms'),{max:500,help:t('fm_khulH')}):''}
  <div class="row2">${tf('married',t('fm_marriedOn'),{type:'date'})}${tf('nref',t('fm_nikahRef'),{a:'maxlength="80"'})}</div>`,foot(t('fm_save'),'fm_divok',{id:c.id}))}
function civDlg(c,e={}){st.redraw=()=>civDlg(c,e);const f=F();
 dlg(t('fm_civT'),`${NOTE('info','gavel',esc(t('fm_legalD')))}${sel('cs',t('fm_civStatus'),['unknown','none','filed','judgment','noCivil'].map(k=>[k,t('fm_cv_'+k)]))}
  ${['filed','judgment'].includes(f.cs)?`<div class="row2">${tf('cc',t('fm_county'),{a:'maxlength="60"'})}${tf('cf',t('fm_filed'),{type:'date'})}</div>`:''}
  ${f.cs==='judgment'?tf('cj',t('fm_judg'),{type:'date',err:e.cj})+chk('seen',t('fm_copySeen'),t('fm_copySeenH')):''}`,foot(t('fm_save'),'fm_civok',{id:c.id}))}
function arbDlg(c,e={}){st.redraw=()=>arbDlg(c,e);
 dlg(t('fm_arbT'),`<p class="t-body-m muted fm_p">${esc(t('fm_arbS'))}</p><div class="row2">${tf('ha',t('fm_hakamA'),{auto:true,a:'maxlength="120"'})}${tf('har',t('fm_relation'),{a:'maxlength="120"'})}</div>
  <div class="row2">${tf('hb',t('fm_hakamB'),{a:'maxlength="120"'})}${tf('hbr',t('fm_relation'),{a:'maxlength="120"'})}</div>`,foot(t('fm_save'),'fm_arbok',{id:c.id}))}
function iddahDlg(c,e={}){st.redraw=()=>iddahDlg(c,e);const f=F();const calc=iddahCalc(f.rule,pISO(f.is));
 dlg(t('fm_iddahT'),`<p class="t-body-s muted fm_p">${esc(t('fm_iddahNote'))}</p>${tf('dec',t('fm_decision'),{type:'date',err:e.dec,help:t('fm_decH')})}
  ${sel('rule',t('fm_rule'),RULES.map(k=>[k,t('fm_r_'+k)]),{help:t('fm_ruleH',{d:t('fm_r_'+ruleDefault((byId(c.id).dv||{}).divType||'talaq'))})})}
  ${tf('is',t('fm_iStart'),{type:'date',err:e.is,help:t('fm_isH')})}
  ${calc?NOTE('','calculate',esc(t('fm_calc',{d:fFull(calc)}))+(fH(calc)?` · ${esc(fH(calc))}`:'')):tf('ie',t('fm_iEnd'),{type:'date',err:e.ie,help:t(f.rule==='months3'?'fm_ieNoCal':'fm_ieH')})}`,foot(t('fm_save'),'fm_iddahok',{id:c.id}))}
function sessDlg(c,grp,e={}){st.redraw=()=>sessDlg(c,grp,e);const mar=c.kind==='marriage';
 const kinds=grp==='med'?['reconcile','arbitration']:mar?['premarital','counsel','meeting']:['counsel','meeting',...(c.paused||!c.screenedAt?[]:['reconcile','arbitration'])];
 if(!kinds.includes(F().kind))F().kind=kinds[0];
 dlg(t('fm_apptNew'),`${sel('kind',t('fm_kind'),kinds.map(k=>[k,t('fm_k_'+k)]))}<div class="row2">${tf('sd',t('fm_date'),{type:'date',err:e.sd})}${tf('stime',t('fm_time'),{type:'time',err:e.stime})}</div>
  ${tf('sw',t('fm_with'),{a:'maxlength="120"',help:t('fm_withH')})}${sel('sst',t('fm_status'),['scheduled','held','missed','cancelled'].map(k=>[k,t('fm_ss_'+k)]))}${ta('ssum',t('fm_summary'),{max:500,help:t('fm_summaryH')})}`,foot(t('fm_save'),'fm_sessok',{id:c.id,v:grp}))}
function refDlg(c,e={}){st.redraw=()=>refDlg(c,e);
 dlg(t('fm_refNew'),`<p class="t-body-s muted fm_p">${esc(t('fm_refS'))}</p>${tf('rc',t('fm_counselor'),{err:e.rc,auto:true,a:'maxlength="120"'})}${sel('rl',t('fm_licensed'),LIC.map(k=>[k,t('fm_lic_'+k)]))}
  <div class="row2">${tf('rp',t('fm_practice'),{a:'maxlength="160"'})}${tf('rph',t('fm_phone'),{type:'tel',err:e.rph})}</div>${tf('ro',t('fm_refOn'),{type:'date',err:e.ro})}<p class="t-body-s muted fm_p">${esc(t('fm_refNotSent'))}</p>`,foot(t('fm_save'),'fm_refok',{id:c.id}))}
function noteDlg(c,conf,e={}){st.redraw=()=>noteDlg(c,conf,e);
 dlg(t(conf?'fm_addConf':'fm_noteNew'),`${conf?NOTE('bad','lock',esc(t('fm_confH'))):NOTE('','visibility',esc(t('fm_noteH')))}${ta('nb',t('fm_note'),{err:e.nb,auto:true,max:4000})}`,foot(t('fm_save'),'fm_noteok',{id:c.id,v:conf?'conf':'std'}))}
function cfgDlg(e={}){st.redraw=()=>cfgDlg(e);
 const iddSel=k=>sel('id_'+k,dLabel(k),RULES.map(r=>[r,t('fm_r_'+r)]));
 dlg(t('fm_cfgT'),`${NOTE('info','menu_book',esc(t('fm_cfgFiqh')))}
  <div class="t-title-s">${t('fm_s_civil')}</div>${sel('civ',t('fm_s_civil'),['before','record'].map(k=>[k,t('fm_cp_'+k)]))}
  <div class="t-title-s">${t('fm_cfgTypes')}</div><div class="row2">${sel('km',t('fm_s_khul'),['handle','refer'].map(k=>[k,t('fm_mode_'+k)]))}${sel('fk',t('fm_s_faskh'),['handle','refer'].map(k=>[k,t('fm_mode_'+k)]))}</div>
  ${tf('rcn',t('fm_council'),{a:'maxlength="200"',help:t('fm_councilH')})}
  <div class="t-label-l">${t('fm_labels')}</div><div class="row2">${tf('lt1',t('fm_dt_talaq'),{a:'maxlength="60"'})}${tf('lt2',t('fm_dt_khul'),{a:'maxlength="60"'})}</div>${tf('lt3',t('fm_dt_faskh'),{a:'maxlength="60"',help:t('fm_labelsH')})}
  <div class="t-title-s">${t('fm_s_iddah')}</div>${iddSel('talaq')}${iddSel('khul')}${iddSel('faskh')}${sel('mc',t('fm_s_months'),['hijri','days90'].map(k=>[k,t('fm_mc_'+k)]))}
  <div class="t-title-s">${t('fm_cfgNikah')}</div>${sel('wr',t('fm_s_witness'),['twoMen','manTwoWomen','either'].map(k=>[k,t('fm_wr_'+k)]))}${sel('wl',t('fm_s_wali'),['required','recommended'].map(k=>[k,t('fm_wl_'+k)]))}
  ${chk('rl',t('fm_s_license'),t('fm_rlH'))}
  <div class="t-title-s">${t('fm_local')}</div>${ta('res',t('fm_localL'),{max:2000,help:t('fm_localH')})}`,foot(t('fm_save'),'fm_cfgok'))}
/* Bulk update of the document checklist: every item on one screen, with one "mark the rest received" shortcut */
function docsDlg(c){st.redraw=()=>docsDlg(c);const items=c.kind==='marriage'?MCHK:DCHK;const f=F();const left=items.some(i=>f[i]==='pending');
 dlg(t('fm_docsT'),`<p class="t-body-m muted fm_p">${esc(t('fm_docsSub'))}</p>${items.map(i=>`<div><div class="t-body-l fm_q">${esc(t('fm_ck_'+i))}</div>${segF(i,['pending','received','na'].map(v=>[v,t('fm_cs_'+v)]))}</div>`).join('')}
  ${left?`<div class="btn-row">${BT('text','fm_docsAll',t('fm_docsRest'),{id:c.id},'done_all')}</div>`:''}`,foot(t('fm_save'),'fm_docsok',{id:c.id}))}
function delDlg(c){openDlg(head(esc(t('fm_delT')))+`<div class="dlg-body"><p class="t-body-m">${esc(t('fm_delS',{n:title(c)}))}</p></div><div class="dlg-foot"><button class="btn text st" data-act="closeDlg">${t('fm_cancel')}</button><button class="btn filled st fm_danger" data-act="fm_delok" data-id="${c.id}">${t('fm_delete')}</button></div>`)}

/* ---------- actions ---------- */
const ok=(name,vars,el,msg,o={})=>MH.mutate(name,vars,{btn:el,success:msg||t('fm_saved'),refresh:['family.'],close:o.close===false?false:'own'});
const errOr=(e,fn)=>{if(Object.keys(e).length){fn(e);return true}return false};
const cOf=d=>byId(d.id);
const A={
 fm_retry:()=>{MH.invalidate('family.');render()},
 fm_tab:d=>{st.tab=d.v;st.chip='open';render()},
 fm_chip:d=>{st.chip=d.v;render()},
 fm_open:d=>{if(st.conf&&st.conf.caseId!==d.id)lockConf(true);st.page='case';st.caseId=d.id;render();window.scrollTo(0,0)},
 fm_back:()=>{lockConf(true);st.page='list';render()},
 fm_rel:()=>go('religious'),
 fm_new:d=>{(d.v==='divorce'?divorceWizard():marriageWizard()).open()},
 fm_guide:()=>{st.tab='guide';st.page='list';if(MH.view!=='family')go('family');else render()},
 fm_wzDone:d=>{const c=cOf(d);if(c)completeWizard(c).open()},
 fm_wseg:d=>{const w=WZC;if(!w)return;w.read();w.v[d.g]=d.k;delete w.errs[d.g];if(QS.includes(d.g)||d.g==='scr')delete w.errs.x;w.draw()},
 fm_wtog:d=>{const w=WZC;if(!w)return;w.read();w.v[d.g]=!w.v[d.g];delete w.errs[d.g];if(d.g==='sep')delete w.errs.x;w.draw()},
 fm_docs:d=>{const c=cOf(d);const items=c.kind==='marriage'?MCHK:DCHK;st.f={};items.forEach(i=>st.f[i]=c.chk[i]||'pending');docsDlg(c)},
 fm_docsAll:d=>{const c=cOf(d);(c.kind==='marriage'?MCHK:DCHK).forEach(i=>{if(st.f[i]==='pending')st.f[i]='received'});docsDlg(c)},
 fm_docsok:async(d,el)=>{const c=cOf(d),f=F();const ch=(c.kind==='marriage'?MCHK:DCHK).filter(i=>(f[i]||'pending')!==(c.chk[i]||'pending'));const g=MH.dlgGen();if(!ch.length){closeDlg();return}
  el.disabled=true;let n=0;try{for(const i of ch){await MH.db.m('FmSetCheck',{caseId:c.id,item:i,status:f[i]});n++}snack(t('fm_docsSaved',{n}),'check_circle');if(MH.dlgIsOpen()&&MH.dlgGen()===g)closeDlg()}
  catch(e){snack(t('fm_docsPart',{n,m:e.message}),'error')}finally{if(el.isConnected)el.disabled=false;MH.refresh('family.')}},
 fm_parties:d=>{const c=cOf(d);st.f={a:c.a,aPh:c.aPh,aEm:c.aEm,b:c.b,bPh:c.bPh,bEm:c.bEm,coord:c.coord};partiesDlg(c)},
 fm_partiesok:async(d,el)=>{const c=cOf(d),f=F();if(errOr(partyErrs(f),x=>partiesDlg(c,x)))return;ok('FmUpdateParties',{caseId:c.id,...partyVars(f)},el)},
 fm_status:async(d,el)=>{const r=await ok('FmSetStatus',{caseId:d.id,status:d.v,closedOn:d.v==='open'?null:iso(today())},el,t('fm_st_'+d.v),{close:false});if(r&&d.v!=='open'){lockConf(true);st.page='list';render()}},
 fm_del:d=>delDlg(cOf(d)),
 fm_delok:async(d,el)=>{const r=await ok('FmDeleteCase',{caseId:d.id},el,t('fm_deleted'));if(r){st.conf=null;st.page='list';render()}},
 fm_screen:d=>{st.f={};screenDlg(cOf(d))},
 fm_screenok:async(d,el)=>{const c=cOf(d),f=F();if(!['q1','q2','q3'].every(k=>f[k])||!f.sep)return screenDlg(c,{x:t('fm_scrErr')});
  const risk=['q1','q2','q3'].some(k=>f[k]==='yes');st.f={};
  const r=await ok(risk?'FmPauseForSafety':'FmRecordScreening',{caseId:c.id},el,t('fm_scrSaved'));if(r&&risk)resDlg()},
 fm_lift:async(d,el)=>{ok('FmLiftSafetyPause',{caseId:d.id},el,t('fm_lifted'),{close:false})},
 fm_wali:d=>{const c=cOf(d),m=c.m||{};st.f={adults:!!m.bothAdults,wn:m.waliName||'',wr:m.waliRelation||'',wp:m.waliPhone||'',w1:m.witness1||'',w2:m.witness2||'',w3:m.witness3||''};waliDlg(c)},
 fm_waliok:async(d,el)=>{const c=cOf(d),f=F();const e={};if(!phoneOk(f.wp))e.wp=t('fm_phoneErr');if(nn(f.w2)&&!nn(f.w1))e.w1=t('fm_w1Err');if(errOr(e,x=>waliDlg(c,x)))return;
  ok('FmSaveWali',{caseId:c.id,bothAdults:!!f.adults,waliName:nn(f.wn),waliRelation:nn(f.wr),waliPhone:nn(f.wp),witness1:nn(f.w1),witness2:nn(f.w2),witness3:nn(f.w3)},el)},
 fm_mahr:d=>{const c=cOf(d),m=c.m||{};st.f={mpt:m.mahrPromptText||'',mpc:m.mahrPromptCents!=null?String(m.mahrPromptCents/100):'',mdt:m.mahrDeferredText||'',mdc:m.mahrDeferredCents!=null?String(m.mahrDeferredCents/100):''};mahrDlg(c)},
 fm_mahrok:async(d,el)=>{const c=cOf(d),f=F();const p=centsOf(f.mpc),q=centsOf(f.mdc);const e={};if(Number.isNaN(p))e.mpc=t('fm_amtErr');if(Number.isNaN(q))e.mdc=t('fm_amtErr');if(errOr(e,x=>mahrDlg(c,x)))return;
  ok('FmSaveMahr',{caseId:c.id,mahrPromptText:nn(f.mpt),mahrPromptCents:p,mahrDeferredText:nn(f.mdt),mahrDeferredCents:q},el)},
 fm_course:d=>{const c=cOf(d),m=c.m||{};st.f={cn:m.courseName||'',cd:m.courseDoneOn||''};courseDlg(c)},
 fm_courseok:async(d,el)=>{const c=cOf(d),f=F();if(f.cd&&pISO(f.cd)>today())return courseDlg(c,{cd:t('fm_futureErr')});ok('FmSaveCourse',{caseId:c.id,courseName:nn(f.cn),courseDoneOn:nn(f.cd)},el)},
 fm_lic:d=>{const c=cOf(d),m=c.m||{};st.f={lt:m.licenseType||'',lc:m.licenseCounty||st.last.county,li:m.licenseIssuedOn||'',cer:m.ceremonyOn||'',cp:m.ceremonyPlace||'',off:m.officiant||st.last.off};licDlg(c)},
 fm_licok:async(d,el)=>{const c=cOf(d),f=F();const e={};if(!f.lt)e.lt=t('fm_ltErr');if(String(f.lc||'').trim().length<2)e.lc=t('fm_countyErr');
  const li=pISO(f.li),cer=pISO(f.cer);if(li&&li>today())e.li=t('fm_futureErr');
  if(li&&cer){if(cer<li)e.cer=t('fm_cerBefore');else if(cer>addD(li,90))e.cer=t('fm_cerAfter',{d:fFull(addD(li,90))})}
  if(errOr(e,x=>licDlg(c,x)))return;remember({county:f.lc,off:f.off});ok('FmSaveLicense',{caseId:c.id,licenseType:f.lt,licenseCounty:f.lc.trim(),licenseIssuedOn:nn(f.li),ceremonyOn:nn(f.cer),ceremonyPlace:nn(f.cp),officiant:nn(f.off)},el)},
 fm_ret:d=>{const c=cOf(d);st.f={rd:iso(today()),rb:(c.m&&c.m.officiant)||''};retDlg(c)},
 fm_retok:async(d,el)=>{const c=cOf(d),f=F();const rd=pISO(f.rd);const e={};if(!rd)e.rd=t('fm_dateErr');else if(rd>today())e.rd=t('fm_futureErr');else if(c.m.cer&&rd<c.m.cer)e.rd=t('fm_retBefore');if(errOr(e,x=>retDlg(c,x)))return;
  ok('FmLicenseReturned',{caseId:c.id,returnedOn:f.rd,returnedBy:nn(f.rb)},el,t('fm_retSaved'))},
 fm_cert:d=>{const c=cOf(d);const x=c.kind==='marriage'?c.m||{}:c.dv||{};const cf=cfg();
  if(c.kind==='marriage'){if(cf.requireLicense&&!x.licenseType){snack(t('fm_certNeedLic'),'error');return}if(!x.cer){snack(t('fm_certNeedDate'),'error');return}}
  else{if(!x.dec){snack(t('fm_certNeedDec'),'error');return}}
  const yr=today().getFullYear(),pre=c.kind==='marriage'?'NK':'TD';const n=CASES.filter(z=>z.kind===c.kind&&((z.m&&z.m.certNumber)||(z.dv&&z.dv.certNumber))).length+1;
  st.f={cno:x.certNumber||`${pre}-${yr}-${String(n).padStart(3,'0')}`,con:x.certIssuedOn||iso(today())};certDlg(c)},
 fm_certok:async(d,el)=>{const c=cOf(d),f=F();const e={};if(!nn(f.cno))e.cno=t('fm_certNoErr');if(!pISO(f.con))e.con=t('fm_dateErr');if(errOr(e,x=>certDlg(c,x)))return;
  if(c.kind==='marriage')ok('FmIssueMarriageCert',{caseId:c.id,certNumber:f.cno.trim(),certIssuedOn:f.con},el,t('fm_certSaved'));
  else ok('FmIssueDivorceCert',{caseId:c.id,divType:c.dv.divType,civilPolicy:cfg().civilPolicy,certNumber:f.cno.trim(),certIssuedOn:f.con},el,t('fm_certSaved'))},
 fm_div:d=>{const c=cOf(d),x=c.dv||{};st.f={type:x.divType||'talaq',ib:x.initiatedBy||'husband',tn:String(x.talaqNumber||0),kt:x.khulTerms||'',married:x.marriedOn||'',nref:x.nikahRef||''};divDlg(c)},
 fm_divok:async(d,el)=>{const c=cOf(d),f=F();ok('FmSaveDivorce',{caseId:c.id,divType:f.type,initiatedBy:f.ib,talaqNumber:f.type==='talaq'?+f.tn||0:0,khulTerms:f.type==='khul'?nn(f.kt):null,marriedOn:nn(f.married),nikahRef:nn(f.nref)},el)},
 fm_civ:d=>{const c=cOf(d),x=c.dv||{};st.f={cs:x.civilStatus||'unknown',cc:x.civilCounty||'',cf:x.civilFiledOn||'',cj:x.civilJudgmentOn||'',seen:!!x.civilCopySeen};civDlg(c)},
 fm_civok:async(d,el)=>{const c=cOf(d),f=F();const j=f.cs==='judgment';if(j&&!pISO(f.cj))return civDlg(c,{cj:t('fm_judgErr')});const fl=['filed','judgment'].includes(f.cs);
  ok('FmSaveCivil',{caseId:c.id,civilStatus:f.cs,civilCounty:fl?nn(f.cc):null,civilFiledOn:fl?nn(f.cf):null,civilJudgmentOn:j?f.cj:null,civilCopySeen:j&&!!f.seen},el)},
 fm_arb:d=>{const c=cOf(d),x=c.dv||{};st.f={ha:x.hakamA||'',har:x.hakamARelation||'',hb:x.hakamB||'',hbr:x.hakamBRelation||''};arbDlg(c)},
 fm_arbok:async(d,el)=>{const c=cOf(d),f=F();ok('FmSaveArbitration',{caseId:c.id,hakamA:nn(f.ha),hakamARelation:nn(f.har),hakamB:nn(f.hb),hakamBRelation:nn(f.hbr)},el)},
 fm_iddah:d=>{const c=cOf(d),x=c.dv||{};st.f={dec:x.decisionOn||'',rule:x.iddahRule||ruleDefault(x.divType||'talaq'),is:x.iddahStart||x.decisionOn||'',ie:x.iddahEnd||''};iddahDlg(c)},
 fm_iddahok:async(d,el)=>{const c=cOf(d),f=F();const e={};const dec=pISO(f.dec),is=pISO(f.is),ie=pISO(f.ie);
  if(dec&&dec>today())e.dec=t('fm_futureErr');if(f.is&&!is)e.is=t('fm_dateErr');if(!is&&dec)e.is=t('fm_isErr');if(ie&&is&&ie<is)e.ie=t('fm_ieErr');if(errOr(e,x=>iddahDlg(c,x)))return;
  const calc=iddahCalc(f.rule,is);ok('FmSaveIddah',{caseId:c.id,decisionOn:nn(f.dec),iddahRule:f.rule,iddahStart:nn(f.is),iddahEnd:calc?iso(calc):nn(f.ie)},el)},
 fm_sess:d=>{const c=cOf(d);st.f={sd:iso(today()),stime:'18:00',sst:'scheduled'};sessDlg(c,d.v)},
 fm_sessok:async(d,el)=>{const c=cOf(d),f=F();const e={};const day=pISO(f.sd),tm=/^(\d\d):(\d\d)/.exec(f.stime||'');if(!day)e.sd=t('fm_dateErr');if(!tm)e.stime=t('fm_timeErr');if(errOr(e,x=>sessDlg(c,d.v,x)))return;
  const at=new Date(day.getFullYear(),day.getMonth(),day.getDate(),+tm[1],+tm[2]).toISOString();const med=['reconcile','arbitration'].includes(f.kind);
  ok(med?'FmAddMediationSession':'FmAddSession',{caseId:c.id,kind:f.kind,at,withWhom:nn(f.sw),status:f.sst,summary:nn(f.ssum)},el,t('fm_apptSaved'))},
 fm_ref:d=>{const c=cOf(d);st.f={rl:'lmft',ro:iso(today())};refDlg(c)},
 fm_refok:async(d,el)=>{const c=cOf(d),f=F();const e={};if(String(f.rc||'').trim().length<2)e.rc=t('fm_nameErr');if(!phoneOk(f.rph))e.rph=t('fm_phoneErr');if(!pISO(f.ro))e.ro=t('fm_dateErr');if(errOr(e,x=>refDlg(c,x)))return;
  ok('FmAddReferral',{caseId:c.id,counselor:f.rc.trim(),practice:nn(f.rp),phone:nn(f.rph),licenseType:f.rl,referredOn:f.ro},el,t('fm_refSaved'))},
 fm_note:d=>{st.f={};noteDlg(cOf(d),d.v==='conf')},
 fm_noteok:async(d,el)=>{const c=cOf(d),f=F();if(!nn(f.nb))return noteDlg(c,d.v==='conf',{nb:t('fm_noteErr')});
  if(d.v==='conf'){const r=await ok('FmAddConfidentialNote',{caseId:c.id,body:f.nb.trim()},el,t('fm_noteSaved'));if(r)await loadConf(c.id)}
  else ok('FmAddNote',{caseId:c.id,body:f.nb.trim()},el,t('fm_noteSaved'))},
 fm_unlock:async(d,el)=>{const r=await MH.mutate('FmUnlockNotes',{caseId:d.id},{btn:el});if(r)await loadConf(d.id)},
 fm_lock:()=>{lockConf(true);snack(t('fm_locked'),'lock');render()},
 fm_cfg:()=>{const c=cfg();st.f={civ:c.civilPolicy,km:c.khulMode,fk:c.faskhMode,rcn:c.referCouncil||'',lt1:c.labelTalaq||'',lt2:c.labelKhul||'',lt3:c.labelFaskh||'',id_talaq:c.iddahTalaq,id_khul:c.iddahKhul,id_faskh:c.iddahFaskh,mc:c.monthsCount,wr:c.witnessRule,wl:c.waliRule,rl:!!c.requireLicense,res:c.localResources||''};cfgDlg()},
 fm_cfgok:async(d,el)=>{const f=F();ok('FmSaveConfig',{civilPolicy:f.civ,khulMode:f.km,faskhMode:f.fk,referCouncil:nn(f.rcn),labelTalaq:nn(f.lt1),labelKhul:nn(f.lt2),labelFaskh:nn(f.lt3),iddahTalaq:f.id_talaq,iddahKhul:f.id_khul,iddahFaskh:f.id_faskh,monthsCount:f.mc,witnessRule:f.wr,waliRule:f.wl,requireLicense:!!f.rl,localResources:nn(f.res)},el,t('fm_cfgSaved'))},
 fm_fseg:d=>{st.f[d.g]=d.k;st.redraw&&st.redraw()},
 fm_ftog:d=>{st.f[d.g]=!st.f[d.g];st.redraw&&st.redraw()}
};
async function loadConf(caseId){try{const r=await MH.db.q('FmConfidentialNotes',{caseId});st.conf={caseId,notes:r.fmNotes,at:new Date()};clearTimeout(confTimer);confTimer=setTimeout(()=>{st.conf=null;if(MH.view==='family')render()},15*60*1000);MH.refresh('family.ccount');render()}catch(e){snack(e.message,'error')}}
async function quickSave(el,name,vars){el.disabled=true;try{await MH.db.m(name,vars);MH.refresh('family.cases');snack(t('fm_saved'));render()}catch(e){snack(e.message,'error');render()}}

/* ---------- i18n ---------- */
const W={
mod_family:['Family Services','الشؤون الأسرية'],mod_family_d:['Marriage and divorce files, premarital counseling and referrals','ملفات الزواج والطلاق والإرشاد قبل الزواج والإحالات'],
fm_amp:[' & ',' و'],fm_tab_marriage:['Marriage','الزواج'],fm_tab_divorce:['Divorce','الطلاق'],fm_tab_guide:['Help and policies','الإرشادات والسياسات'],
fm_newM:['New marriage file','ملف زواج جديد'],fm_newD:['New divorce file','ملف طلاق جديد'],fm_filter:['Filter files','تصفية الملفات'],
fm_c_open:['Open','مفتوحة'],fm_c_action:['Needs action','تحتاج إجراء'],fm_c_closed:['Closed','مغلقة'],fm_c_all:['All','الكل'],fm_noMatch:['No files match this filter','لا توجد ملفات تطابق هذا التصفية'],
fm_e_mar:['No marriage files yet','لا توجد ملفات زواج بعد'],fm_e_marS:['Open a file when a couple asks the masjid to perform their nikah. It tracks the wali, witnesses, mahr, counseling, documents and the county license.','افتح ملفًا عندما يطلب زوجان من المسجد عقد نكاحهما. يتابع الملف الولي والشهود والمهر والإرشاد والمستندات ورخصة المقاطعة.'],
fm_e_div:['No divorce files yet','لا توجد ملفات طلاق بعد'],fm_e_divS:['Open a file when a couple asks the masjid for help with a separation. It tracks reconciliation, the civil divorce, iddah and the certificate.','افتح ملفًا عندما يطلب زوجان مساعدة المسجد في الانفصال. يتابع الملف الصلح والطلاق المدني والعدة والشهادة.'],
fm_legalM:['In California a marriage needs a county marriage license before the ceremony (Family Code §350). The masjid records the license here and does not give legal advice.','في كاليفورنيا يلزم الحصول على رخصة زواج من المقاطعة قبل العقد (قانون الأسرة، المادة 350). يسجّل المسجد الرخصة هنا ولا يقدّم استشارات قانونية.'],
fm_legalD:['A religious divorce is not a civil divorce. Under California Family Code §310 a marriage ends only by death or a court judgment of dissolution or nullity. The masjid does not give legal advice. Talk to a family law attorney or your county court self-help center.','الطلاق الشرعي ليس طلاقًا مدنيًا. وفق المادة 310 من قانون الأسرة في كاليفورنيا لا ينتهي الزواج إلا بالوفاة أو بحكم قضائي بالطلاق أو البطلان. لا يقدّم المسجد استشارات قانونية، فاستشر محاميًا في قانون الأسرة أو مركز المساعدة الذاتية في محكمة مقاطعتك.'],
fm_privSub:['Case files are private. You need Edit access to Family Services to open them. Safety resources and the masjid’s policies are below.','ملفات الحالات خاصة، ويلزم صلاحية التعديل في الشؤون الأسرية لفتحها. تجد أدناه موارد السلامة وسياسات المسجد.'],
fm_n_closed:['File closed','الملف مغلق'],fm_n_withdrawn:['Withdrawn','مسحوب'],fm_n_paused:['Paused for safety','موقوف حفاظًا على السلامة'],fm_n_screen:['Safety screening not recorded yet','لم يُسجَّل فحص السلامة بعد'],
fm_n_expires:['License expires {d}, before the ceremony','تنتهي الرخصة في {d} قبل موعد العقد'],fm_n_ceremony:['Ceremony on {d}','العقد في {d}'],fm_n_late:['License return is {n} days late','تأخرت إعادة الرخصة {n} يومًا'],
fm_n_return:['Return the license by {d} ({n} days left)','أعِد الرخصة قبل {d} (بقي {n} يومًا)'],fm_n_license:['County license not recorded yet','لم تُسجَّل رخصة المقاطعة بعد'],fm_n_date:['Ceremony date not set','لم يُحدَّد موعد العقد'],
fm_n_cert:['Record the certificate','سجّل الشهادة'],fm_n_done:['Complete','مكتمل'],fm_n_civil:['Waiting for the civil divorce judgment','بانتظار حكم الطلاق المدني'],fm_n_decision:['Reconciliation, or record when the divorce took effect','الصلح، أو سجّل تاريخ وقوع الطلاق'],
fm_n_iddah:['Iddah ends {d}','تنتهي العدة في {d}'],fm_n_iddahOpen:['Iddah in progress, end date not entered','العدة جارية ولم يُدخَل تاريخ انتهائها'],
fm_kindM:['Marriage file','ملف زواج'],fm_kindD:['Divorce file','ملف طلاق'],fm_openedOn:['Opened {d}','فُتح في {d}'],fm_coordX:['Coordinator: {n}','المنسّق: {n}'],fm_screenedOn:['Safety screening recorded {d}','سُجّل فحص السلامة في {d}'],
fm_close:['Close file','إغلاق الملف'],fm_reopen:['Reopen','إعادة الفتح'],fm_withdraw:['Mark withdrawn','تحديد كمسحوب'],fm_delete:['Delete','حذف'],fm_st_closed:['File closed','أُغلق الملف'],fm_st_open:['File reopened','أُعيد فتح الملف'],fm_st_withdrawn:['File marked withdrawn','حُدِّد الملف كمسحوب'],
fm_pausedT:['Mediation paused for safety','الوساطة موقوفة حفاظًا على السلامة'],fm_pausedS:['Reconciliation meetings and the arbitration panel are stopped on this file. Do not bring the spouses together. Offer the resources below, and refer to a licensed counselor or domestic violence advocate.','أُوقفت جلسات الصلح وهيئة التحكيم في هذا الملف. لا تجمع الزوجين معًا. قدّم الموارد أدناه وأحِل الحالة إلى مستشار مرخّص أو مختص في العنف الأسري.'],
fm_lift:['Lift pause','رفع الإيقاف'],fm_lifted:['Safety pause lifted','رُفع إيقاف السلامة'],fm_riskNow:['You marked a safety concern. Share these numbers privately.','أشرت إلى خطر على السلامة. شارك هذه الأرقام بشكل خاص.'],
fm_scrT:['Safety screening','فحص السلامة'],fm_scrS:['Before any counseling, reconciliation or mediation, ask each person privately about safety. Only the fact that you asked is saved.','قبل أي إرشاد أو صلح أو وساطة، اسأل كل طرف على انفراد عن سلامته. لا يُحفظ إلا أنك سألت.'],fm_scrBtn:['Start screening','بدء الفحص'],
fm_scrHow:['Ask each person alone, never in front of the spouse or family. Read each question and choose the answer.','اسأل كل طرف وحده، ولا تسأل أمام الزوج أو العائلة. اقرأ كل سؤال واختر الإجابة.'],
fm_q1:['Are you afraid of your spouse or of anyone in the family?','هل تخاف من زوجك أو من أحد أفراد العائلة؟'],fm_q2:['Has anyone hurt, threatened or forced you, or controlled your money, phone or movements?','هل آذاك أحد أو هدّدك أو أجبرك، أو تحكّم في مالك أو هاتفك أو تنقّلك؟'],
fm_q3:['Is there a restraining order or police report involving either of you?','هل هناك أمر حماية أو بلاغ للشرطة يخصّ أحدكما؟'],fm_scrSep:['I asked each person separately and privately','سألت كل طرف على انفراد'],
fm_scrPriv:['The answers are not saved. If any answer is yes, mediation and reconciliation stop on this file and the safety resources appear.','لا تُحفظ الإجابات. إذا كانت أي إجابة بنعم تتوقف الوساطة والصلح في هذا الملف وتظهر موارد السلامة.'],
fm_scrErr:['Answer all three questions and confirm you asked each person separately','أجب عن الأسئلة الثلاثة وأكّد أنك سألت كل طرف على انفراد'],fm_scrSaved:['Screening recorded. The answers were not saved.','سُجّل الفحص، ولم تُحفظ الإجابات.'],
fm_hotline:['National Domestic Violence Hotline (24/7)','الخط الوطني للعنف الأسري (على مدار الساعة)'],fm_text:['or text','أو أرسل'],fm_to:['to','إلى'],fm_hotlineSub:['Free and confidential, in English, Spanish and other languages','مجاني وسرّي، بالإنجليزية والإسبانية ولغات أخرى'],fm_danger:['In immediate danger','في حالة الخطر الداهم'],fm_local:['Local resources','موارد محلية'],
fm_safetyIntro:['Safety comes first. Screen every couple privately before counseling or reconciliation. When there is any risk, the file stops mediation and shows these resources.','السلامة أولًا. افحص كل زوجين على انفراد قبل الإرشاد أو الصلح. عند وجود أي خطر يوقف الملف الوساطة ويعرض هذه الموارد.'],
fm_g_safety:['Safety resources','موارد السلامة'],fm_g_law:['California law and the masjid','قانون كاليفورنيا والمسجد'],fm_g_policy:['This masjid’s choices','اختيارات هذا المسجد'],
fm_lawM:['Marriage: the couple gets a public or confidential license from the county clerk (Family Code §§350, 500). It expires 90 days after it is issued (§356). The person who performs the ceremony must return a public license to the county recorder within 10 days (§359(e), §423) and a confidential license to the county clerk within 10 days (§506). A clergy member of any religious denomination may perform it (§400).','الزواج: يحصل الزوجان على رخصة عامة أو سرّية من كاتب المقاطعة (قانون الأسرة، المادتان 350 و500)، وتنتهي بعد 90 يومًا من إصدارها (المادة 356). على من يعقد الزواج إعادة الرخصة العامة إلى مسجّل المقاطعة خلال 10 أيام (المادة 359(هـ) والمادة 423)، والرخصة السرّية إلى كاتب المقاطعة خلال 10 أيام (المادة 506). ويجوز لرجل الدين من أي طائفة أن يعقده (المادة 400).'],
fm_lawD:['Divorce: a talaq, khul’ or faskh at the masjid does not end a civil marriage. Only a court judgment does (§310).','الطلاق: الطلاق أو الخلع أو الفسخ في المسجد لا ينهي الزواج المدني، ولا ينهيه إلا حكم قضائي (المادة 310).'],
fm_lawNo:['This is general information, not legal advice.','هذه معلومات عامة وليست استشارة قانونية.'],fm_defaults:['These are the starting settings. A manager can change them.','هذه الإعدادات الافتراضية، ويستطيع المدير تغييرها.'],
fm_s_civil:['Civil divorce','الطلاق المدني'],fm_cp_before:['A civil divorce judgment is required before the masjid records a religious divorce certificate','يلزم حكم الطلاق المدني قبل أن يسجّل المسجد شهادة الطلاق الشرعي'],fm_cp_record:['The civil divorce status is recorded but does not block the certificate','تُسجَّل حالة الطلاق المدني دون أن تمنع إصدار الشهادة'],
fm_s_khul:['Khul’ cases','حالات الخلع'],fm_s_faskh:['Faskh cases','حالات الفسخ'],fm_mode_handle:['Handled by the masjid’s imam or council','يتولاها إمام المسجد أو مجلسه'],fm_mode_refer:['Referred to an outside council','تُحال إلى مجلس خارجي'],
fm_s_iddah:['Starting iddah rule','قاعدة العدة الافتراضية'],fm_s_months:['Counting three months','احتساب الأشهر الثلاثة'],fm_mc_hijri:['Three lunar months (Umm al-Qura calendar)','ثلاثة أشهر قمرية (تقويم أم القرى)'],fm_mc_days90:['90 days','90 يومًا'],
fm_s_witness:['Nikah witnesses','شهود النكاح'],fm_wr_twoMen:['Two adult Muslim men witness the nikah','يشهد النكاح رجلان مسلمان بالغان'],fm_wr_manTwoWomen:['One man and two women witness the nikah','يشهد النكاح رجل وامرأتان'],fm_wr_either:['Two men, or one man and two women, witness the nikah','يشهد النكاح رجلان أو رجل وامرأتان'],
fm_s_wali:['Wali','الولي'],fm_wl_required:['The bride’s wali is required','وجود ولي العروس شرط'],fm_wl_recommended:['The bride’s wali is recommended, not required','وجود ولي العروس مستحب وليس شرطًا'],fm_waliOpt:['Not recorded (recommended)','غير مسجّل (مستحب)'],
fm_s_license:['Nikah only with a California license','لا عقد إلا برخصة من كاليفورنيا'],fm_yes:['Yes','نعم'],fm_no:['No','لا'],
fm_r_months3:['Three months (Quran 65:4)','ثلاثة أشهر (الطلاق: 4)'],fm_r_cycles3:['Three cycles, quru’ (Quran 2:228)','ثلاثة قروء (البقرة: 228)'],fm_r_cycle1:['One cycle (an opinion for khul’)','حيضة واحدة (قول في الخلع)'],fm_r_pregnancy:['Until the birth (Quran 65:4)','حتى وضع الحمل (الطلاق: 4)'],fm_r_none:['No iddah: marriage not consummated (Quran 33:49)','لا عدة: لم يقع الدخول (الأحزاب: 49)'],
fm_dt_talaq:['Talaq','طلاق'],fm_dt_khul:['Khul’','خلع'],fm_dt_faskh:['Faskh (annulment by the imam or council)','فسخ (من الإمام أو المجلس)'],
fm_partiesT:['The couple','الزوجان'],fm_groom:['Groom','العريس'],fm_bride:['Bride','العروس'],fm_husband:['Husband','الزوج'],fm_wife:['Wife','الزوجة'],fm_coord:['Coordinator','المنسّق'],fm_coordH:['The staff member or imam following this file','الموظف أو الإمام الذي يتابع الملف'],
fm_phone:['Phone','الهاتف'],fm_email:['Email','البريد الإلكتروني'],fm_opened:['Opened on','تاريخ الفتح'],fm_name:['Name','الاسم'],fm_relation:['Relation','صلة القرابة'],
fm_newSub:['Only people with Edit access to Family Services can see this file.','لا يرى هذا الملف إلا من لديه صلاحية التعديل في الشؤون الأسرية.'],fm_create:['Open file','فتح الملف'],fm_createdM:['Marriage file opened','فُتح ملف الزواج'],fm_createdD:['Divorce file opened','فُتح ملف الطلاق'],
fm_adultsQ:['Both are 18 or older','كلاهما بلغ 18 عامًا أو أكثر'],fm_adultsH:['Under 18 needs a court order in California (Family Code §302). Check photo ID.','من هو دون 18 يحتاج أمرًا من المحكمة في كاليفورنيا (قانون الأسرة، المادة 302). تحقّق من بطاقة الهوية.'],
fm_adultsErr:['Confirm both are 18 or older. Minors need a court order, which the masjid does not handle.','أكّد أن كليهما بلغ 18 عامًا. يحتاج القاصرون أمرًا من المحكمة، وهذا ليس من اختصاص المسجد.'],fm_adults:['Age','العمر'],fm_adultsYes:['Both confirmed 18 or older','تأكّد بلوغ كليهما 18 عامًا'],fm_adultsNo:['Not confirmed','لم يُؤكَّد'],
fm_nameErr:['Enter a full name (at least 2 letters)','أدخل الاسم الكامل (حرفان على الأقل)'],fm_phoneErr:['Enter a phone number with at least 10 digits, or leave it empty','أدخل رقم هاتف من 10 أرقام على الأقل أو اتركه فارغًا'],fm_emailErr:['Enter an email like name@example.com, or leave it empty','أدخل بريدًا مثل name@example.com أو اتركه فارغًا'],
fm_dateErr:['Pick a date','اختر تاريخًا'],fm_futureErr:['Pick today or an earlier date','اختر تاريخ اليوم أو تاريخًا سابقًا'],fm_timeErr:['Pick a time','اختر وقتًا'],fm_amtErr:['Enter an amount like 2500, or leave it empty','أدخل مبلغًا مثل 2500 أو اتركه فارغًا'],
fm_waliT:['Wali and witnesses','الولي والشهود'],fm_wali:['Wali','الولي'],fm_witnesses:['Witnesses','الشهود'],fm_w1:['First witness','الشاهد الأول'],fm_w2:['Second witness','الشاهد الثاني'],fm_w3:['Third witness','الشاهد الثالث'],fm_w3H:['Only if a man and two women witness','فقط إذا شهد رجل وامرأتان'],
fm_witConf:['A confidential county license has no witness lines, but the nikah witnesses are still recorded here.','لا توجد خانات للشهود في الرخصة السرّية، لكن شهود النكاح يُسجَّلون هنا.'],fm_w1Err:['Enter the first witness before the second','أدخل الشاهد الأول قبل الثاني'],
fm_mahrT:['Mahr','المهر'],fm_mahrSub:['Write the mahr exactly as the couple agreed. Amounts are optional and help when the mahr is money.','اكتب المهر كما اتفق عليه الزوجان تمامًا. المبالغ اختيارية وتفيد عندما يكون المهر مالًا.'],fm_mahrP:['Prompt mahr (mu’ajjal)','المهر المعجّل'],fm_mahrD:['Deferred mahr (mu’akhkhar)','المهر المؤخّر'],
fm_mahrPH:['Given at the time of the nikah','يُدفع عند العقد'],fm_mahrDH:['Owed later, as agreed','يُستحق لاحقًا حسب الاتفاق'],fm_amount:['Amount in US dollars (optional)','المبلغ بالدولار الأمريكي (اختياري)'],
fm_courseT:['Premarital counseling','الإرشاد قبل الزواج'],fm_course:['Course or program','الدورة أو البرنامج'],fm_courseH:['For example, the masjid’s six-session course','مثل دورة المسجد ذات الجلسات الست'],fm_courseDone:['Completed on','تاريخ الإتمام'],fm_notYet:['Not completed yet','لم تكتمل بعد'],
fm_preN:['Premarital sessions held: {n}','عدد جلسات ما قبل الزواج المنعقدة: {n}'],fm_courseSess:['Log each session under Appointments.','سجّل كل جلسة في المواعيد.'],
fm_docsT:['Documents','المستندات'],fm_docsN:['{a} of {b} done','تم {a} من {b}'],fm_optional:['Optional at this masjid','اختياري في هذا المسجد'],
fm_ck_ids:['Photo ID for both','بطاقة هوية بصورة لكليهما'],fm_ck_license:['County marriage license (seen before the ceremony)','رخصة الزواج من المقاطعة (تُراجَع قبل العقد)'],fm_ck_prior:['Proof a previous marriage ended, if either was married','ما يثبت انتهاء زواج سابق إن وُجد'],fm_ck_shahada:['Shahada certificate, if either embraced Islam','شهادة إشهار الإسلام إن وُجدت'],
fm_ck_wali:['Wali’s consent','موافقة الولي'],fm_ck_course:['Premarital course certificate','شهادة دورة ما قبل الزواج'],fm_ck_nikah:['Copy of the Islamic marriage certificate','نسخة من عقد النكاح'],fm_ck_civil:['Copy of the civil divorce judgment','نسخة من حكم الطلاق المدني'],fm_ck_statement:['Written statement of reasons','بيان مكتوب بالأسباب'],
fm_cs_pending:['Waiting','بالانتظار'],fm_cs_received:['Received','تم الاستلام'],fm_cs_na:['Not needed','غير مطلوب'],
fm_licT:['County marriage license','رخصة الزواج من المقاطعة'],fm_licType:['License type','نوع الرخصة'],fm_lt_public:['Public','عامة'],fm_lt_confidential:['Confidential','سرّية'],
fm_ltPubH:['Public license: one or two witnesses sign it, and the record is public. Return it to the county recorder within 10 days of the ceremony.','الرخصة العامة: يوقّعها شاهد أو شاهدان، والسجل علني. تُعاد إلى مسجّل المقاطعة خلال 10 أيام من العقد.'],
fm_ltConfH:['Confidential license: only for a couple already living together as spouses (Family Code §500). No witnesses sign it. Return it to the county clerk within 10 days of the ceremony.','الرخصة السرّية: فقط لزوجين يعيشان معًا كزوجين (قانون الأسرة، المادة 500)، ولا يوقّعها شهود. تُعاد إلى كاتب المقاطعة خلال 10 أيام من العقد.'],
fm_county:['County','المقاطعة'],fm_countyX:['{c} County','مقاطعة {c}'],fm_issued:['Issued on','تاريخ الإصدار'],fm_issuedH:['The license expires 90 days after this date','تنتهي الرخصة بعد 90 يومًا من هذا التاريخ'],fm_expires:['Expires {d}','تنتهي في {d}'],
fm_ceremony:['Ceremony','العقد'],fm_place:['Place','المكان'],fm_officiant:['Officiant','العاقد'],fm_offH:['The imam who performs the nikah and signs the license','الإمام الذي يعقد النكاح ويوقّع الرخصة'],fm_offX:['Officiant: {n}','العاقد: {n}'],
fm_licNeed:['This masjid performs a nikah only with a California marriage license. Record it when the couple brings it.','لا يعقد هذا المسجد النكاح إلا برخصة زواج من كاليفورنيا. سجّلها عندما يحضرها الزوجان.'],fm_licNone:['No license recorded.','لم تُسجَّل رخصة.'],
fm_returnBy:['Return by','آخر موعد للإعادة'],fm_returned:['Returned','أُعيدت'],fm_daysLeft:['{n} days left','بقي {n} يومًا'],fm_lateN:['{n} days late','متأخرة {n} يومًا'],
fm_retPub:['Return the signed public license to the county recorder of the county that issued it, within 10 days after the ceremony (Family Code §359(e), §423).','أعِد الرخصة العامة الموقّعة إلى مسجّل المقاطعة التي أصدرتها خلال 10 أيام من العقد (قانون الأسرة، المادة 359(هـ) والمادة 423).'],
fm_retConf:['Return the signed confidential license to the county clerk of the county that issued it, within 10 days after the ceremony (Family Code §506).','أعِد الرخصة السرّية الموقّعة إلى كاتب المقاطعة التي أصدرتها خلال 10 أيام من العقد (قانون الأسرة، المادة 506).'],
fm_bookImam:['Book the imam for the ceremony in Religious services. This file keeps the date for the license deadline only.','احجز الإمام للعقد من الشؤون الدينية. يحتفظ هذا الملف بالتاريخ لحساب موعد الرخصة فقط.'],fm_openRel:['Open Religious services','فتح الشؤون الدينية'],
fm_retBtn:['Confirm license returned','تأكيد إعادة الرخصة'],fm_retOn:['Returned on','تاريخ الإعادة'],fm_retByWho:['Returned by','أعادها'],fm_confirm:['Confirm','تأكيد'],fm_retSaved:['License return confirmed','تأكدت إعادة الرخصة'],fm_retBefore:['The return date cannot be before the ceremony','لا يمكن أن يسبق تاريخ الإعادة موعد العقد'],
fm_ltErr:['Choose public or confidential','اختر عامة أو سرّية'],fm_countyErr:['Enter the county that issued the license','أدخل المقاطعة التي أصدرت الرخصة'],fm_cerBefore:['The ceremony cannot be before the license was issued','لا يمكن أن يسبق العقد تاريخ إصدار الرخصة'],fm_cerAfter:['The license expires {d}. Pick a ceremony date on or before it.','تنتهي الرخصة في {d}. اختر موعدًا للعقد في هذا التاريخ أو قبله.'],
fm_certMT:['Islamic marriage certificate','شهادة عقد النكاح'],fm_certDT:['Religious divorce certificate','شهادة الطلاق الشرعي'],fm_certNo:['Certificate number','رقم الشهادة'],fm_certNoH:['Use the number printed on the certificate','استخدم الرقم المطبوع على الشهادة'],fm_certOn:['Issued on','تاريخ الإصدار'],
fm_certNone:['No certificate recorded yet.','لم تُسجَّل شهادة بعد.'],fm_certRec:['Record','تسجيل'],fm_certSaved:['Certificate recorded','سُجّلت الشهادة'],fm_certNoErr:['Enter the certificate number','أدخل رقم الشهادة'],
fm_certNeedLic:['Record the county license first. This masjid performs a nikah only with a California license.','سجّل رخصة المقاطعة أولًا، فلا يعقد هذا المسجد النكاح إلا برخصة من كاليفورنيا.'],fm_certNeedDate:['Enter the ceremony date first','أدخل موعد العقد أولًا'],fm_certNeedDec:['Record the date the divorce took effect first','سجّل تاريخ وقوع الطلاق أولًا'],
fm_certRefer:['This masjid refers this type of case to an outside council, so it does not record the certificate here.','يحيل هذا المسجد هذا النوع من الحالات إلى مجلس خارجي، فلا تُسجَّل الشهادة هنا.'],fm_certCivil:['The masjid requires the civil divorce judgment before this certificate. Record it under Civil divorce.','يشترط المسجد حكم الطلاق المدني قبل هذه الشهادة. سجّله في قسم الطلاق المدني.'],
fm_certLegal:['This certificate is religious only. It does not end a civil marriage in California.','هذه الشهادة شرعية فقط، ولا تُنهي الزواج المدني في كاليفورنيا.'],
fm_divT:['Divorce details','تفاصيل الطلاق'],fm_type:['Type','النوع'],fm_initBy:['Requested by','بطلب من'],fm_ib_husband:['Husband','الزوج'],fm_ib_wife:['Wife','الزوجة'],fm_ib_both:['Both','كلاهما'],
fm_talaqN:['Which talaq, as stated by the parties','رقم الطلقة كما ذكرها الطرفان'],fm_tnH:['Recorded as stated. Questions about its ruling go to the imam.','تُسجَّل كما ذُكرت، ويُرجع في حكمها إلى الإمام.'],fm_tn_1:['First','الأولى'],fm_tn_2:['Second','الثانية'],fm_tn_3:['Third','الثالثة'],fm_notStated:['Not stated','لم تُذكر'],
fm_khulTerms:['Khul’ compensation agreed','العوض المتفق عليه في الخلع'],fm_khulH:['For example, return of the mahr, as both agreed','مثل إعادة المهر حسب اتفاقهما'],fm_marriedOn:['Married on','تاريخ الزواج'],fm_nikahRef:['Islamic marriage certificate number','رقم عقد النكاح'],
fm_referTag:['Referred','محالة'],fm_referS:['This masjid refers this type of case to {c}. Keep the file to track the referral, the civil divorce and the iddah.','يحيل هذا المسجد هذا النوع من الحالات إلى {c}. احتفظ بالملف لمتابعة الإحالة والطلاق المدني والعدة.'],fm_outside:['an outside council','مجلس خارجي'],
fm_civT:['Civil divorce','الطلاق المدني'],fm_civStatus:['Court case','القضية في المحكمة'],fm_cv_unknown:['Not asked yet','لم يُسأل بعد'],fm_cv_none:['Not filed','لم تُرفع'],fm_cv_filed:['Filed, waiting for judgment','رُفعت وبانتظار الحكم'],fm_cv_judgment:['Judgment entered','صدر الحكم'],fm_cv_noCivil:['No civil marriage to end','لا يوجد زواج مدني لإنهائه'],
fm_filed:['Filed on','تاريخ الرفع'],fm_judg:['Judgment date','تاريخ الحكم'],fm_judgErr:['Enter the date of the judgment','أدخل تاريخ الحكم'],fm_copySeen:['Staff saw a copy of the judgment','اطّلع الموظفون على نسخة من الحكم'],fm_copySeenH:['Do not upload or store the court papers here','لا ترفع أوراق المحكمة ولا تحفظها هنا'],
fm_arbT:['Reconciliation and arbitration','الصلح والتحكيم'],fm_arbS:['Quran 4:35: appoint an arbiter (hakam) from his family and an arbiter from hers. Log each meeting under Appointments.','{فَابْعَثُوا حَكَمًا مِّنْ أَهْلِهِ وَحَكَمًا مِّنْ أَهْلِهَا} (النساء: 35). سجّل كل لقاء في المواعيد.'],
fm_hakamA:['Arbiter from the husband’s family','حَكَم من أهل الزوج'],fm_hakamB:['Arbiter from the wife’s family','حَكَم من أهل الزوجة'],fm_recN:['Reconciliation meetings held: {n}','عدد لقاءات الصلح المنعقدة: {n}'],fm_addMeet:['Add meeting','إضافة لقاء'],
fm_arbPaused:['Paused for safety. Do not hold joint meetings on this file.','موقوف حفاظًا على السلامة. لا تعقد لقاءات مشتركة في هذا الملف.'],
fm_iddahT:['Iddah','العدة'],fm_decision:['Divorce took effect on','تاريخ وقوع الطلاق'],fm_decH:['The date of the talaq, the khul’ agreement or the faskh decision','تاريخ الطلاق أو اتفاق الخلع أو قرار الفسخ'],fm_rule:['Rule','القاعدة'],fm_ruleH:['This masjid’s starting rule for this type: {d}. Ask the imam when unsure.','القاعدة الافتراضية لهذا النوع في المسجد: {d}. اسأل الإمام عند الشك.'],
fm_iStart:['Starts on','تبدأ في'],fm_isH:['Usually the date the divorce took effect','غالبًا تاريخ وقوع الطلاق'],fm_iEnd:['Ends on','تنتهي في'],fm_ieH:['Enter when she confirms the iddah has ended','أدخله عندما تؤكّد انتهاء عدتها'],fm_ieNoCal:['This browser cannot count Hijri months. Enter the end date.','لا يستطيع هذا المتصفح احتساب الأشهر الهجرية. أدخل تاريخ الانتهاء.'],
fm_iManual:['Ends when she confirms','تنتهي عندما تؤكّد ذلك'],fm_calc:['Calculated end: {d}','الانتهاء المحسوب: {d}'],fm_isErr:['Enter when the iddah starts','أدخل تاريخ بدء العدة'],fm_ieErr:['The end cannot be before the start','لا يمكن أن يسبق الانتهاء البداية'],
fm_iddahNote:['The rule follows this masjid’s settings and the imam’s guidance. The software does not give a ruling.','تتبع القاعدة إعدادات المسجد وتوجيه الإمام، ولا يُصدر البرنامج حكمًا.'],
fm_apptT:['Appointments','المواعيد'],fm_noAppt:['No appointments yet','لا توجد مواعيد بعد'],fm_apptNew:['New appointment','موعد جديد'],fm_kind:['Kind','النوع'],fm_date:['Date','التاريخ'],fm_time:['Time','الوقت'],fm_with:['With','مع'],fm_withH:['The imam, counselor or families attending','الإمام أو المستشار أو العائلات الحاضرة'],
fm_summary:['Short summary','ملخص قصير'],fm_summaryH:['Do not write private details here. Use a confidential note.','لا تكتب تفاصيل خاصة هنا، واستخدم ملاحظة سرّية.'],fm_apptSaved:['Appointment saved. Calendar invitations are not connected yet.','حُفظ الموعد. دعوات التقويم غير مفعّلة بعد.'],
fm_k_premarital:['Premarital session','جلسة ما قبل الزواج'],fm_k_counsel:['Counseling with the imam','إرشاد مع الإمام'],fm_k_meeting:['Meeting','اجتماع'],fm_k_reconcile:['Reconciliation meeting','لقاء صلح'],fm_k_arbitration:['Arbitration panel','هيئة التحكيم'],
fm_ss_scheduled:['Scheduled','مجدول'],fm_ss_held:['Held','انعقد'],fm_ss_missed:['Missed','لم يحضر'],fm_ss_cancelled:['Cancelled','أُلغي'],fm_status:['Status','الحالة'],
fm_refT:['Counselor referrals','الإحالة إلى مستشارين'],fm_refS:['Refer to a licensed counselor for therapy. Imams and volunteers give religious guidance only.','أحِل إلى مستشار مرخّص للعلاج النفسي، فالأئمة والمتطوعون يقدّمون التوجيه الشرعي فقط.'],fm_refNew:['New referral','إحالة جديدة'],
fm_counselor:['Counselor name','اسم المستشار'],fm_licensed:['California license','الترخيص في كاليفورنيا'],fm_practice:['Practice or agency','العيادة أو الجهة'],fm_refOn:['Referred on','تاريخ الإحالة'],fm_refSaved:['Referral recorded','سُجّلت الإحالة'],
fm_refNotSent:['Saved here only. Nothing is sent to the counselor.','يُحفظ هنا فقط، ولا يُرسل شيء إلى المستشار.'],
fm_lic_lmft:['Marriage and family therapist (LMFT)','معالج زواج وأسرة (LMFT)'],fm_lic_lcsw:['Clinical social worker (LCSW)','أخصائي اجتماعي سريري (LCSW)'],fm_lic_lpcc:['Professional clinical counselor (LPCC)','مستشار سريري مهني (LPCC)'],fm_lic_psych:['Psychologist','أخصائي نفسي'],fm_lic_other:['Other licensed professional','مختص مرخّص آخر'],
fm_rs_referred:['Referred','أُحيل'],fm_rs_accepted:['Accepted','قُبلت'],fm_rs_declined:['Declined','رُفضت'],fm_rs_completed:['Completed','اكتملت'],
fm_notesT:['Notes','الملاحظات'],fm_noNotes:['No notes yet','لا توجد ملاحظات بعد'],fm_noteNew:['New note','ملاحظة جديدة'],fm_note:['Note','الملاحظة'],fm_noteErr:['Write the note first','اكتب الملاحظة أولًا'],fm_noteSaved:['Note saved','حُفظت الملاحظة'],
fm_noteH:['Everyone with Edit access to Family Services can read this note.','يقرأ هذه الملاحظة كل من لديه صلاحية التعديل في الشؤون الأسرية.'],
fm_confT:['Confidential notes','ملاحظات سرّية'],fm_confN:['Notes: {n}. Managers only. Each opening is recorded.','عدد الملاحظات: {n}. للمديرين فقط، وتُسجَّل كل مرة تُفتح فيها.'],fm_confOpen:['Opened at {t}. Closes after 15 minutes.','فُتحت في {t}، وتُغلق بعد 15 دقيقة.'],
fm_unlockBtn:['Open','فتح'],fm_lockBtn:['Close','إغلاق'],fm_locked:['Confidential notes closed','أُغلقت الملاحظات السرّية'],fm_confNone:['No confidential notes yet','لا توجد ملاحظات سرّية بعد'],fm_addConf:['Add confidential note','إضافة ملاحظة سرّية'],
fm_confH:['Only managers can read this note, and every opening is recorded in the change log.','لا يقرأ هذه الملاحظة إلا المديرون، وتُسجَّل كل مرة تُفتح فيها في سجل التغييرات.'],
fm_cfgT:['Family Services settings','إعدادات الشؤون الأسرية'],fm_cfgFiqh:['These choices differ between schools of fiqh and between masjids. Set them with your imam or a qualified scholar.','تختلف هذه الاختيارات بين المذاهب الفقهية وبين المساجد، فاضبطها مع إمامك أو عالم مؤهّل.'],
fm_cfgTypes:['Khul’ and faskh','الخلع والفسخ'],fm_council:['Outside council','المجلس الخارجي'],fm_councilH:['Where the masjid refers khul’ or faskh cases','الجهة التي يحيل إليها المسجد حالات الخلع أو الفسخ'],fm_labels:['Names for the divorce types (optional)','أسماء أنواع الطلاق (اختياري)'],fm_labelsH:['Leave empty to use the built-in names','اتركها فارغة لاستخدام الأسماء الافتراضية'],
fm_cfgNikah:['Nikah','النكاح'],fm_rlH:['When on, the Islamic certificate needs a recorded county license','عند التفعيل تحتاج شهادة النكاح إلى رخصة مقاطعة مسجّلة'],fm_localL:['Shelters, advocates and phone numbers','دور الإيواء والمختصون وأرقام الهواتف'],fm_localH:['Shown with the national hotline on every safety screen','تظهر مع الخط الوطني في كل شاشات السلامة'],fm_cfgSaved:['Settings saved','حُفظت الإعدادات'],
fm_delT:['Delete this file?','حذف هذا الملف؟'],fm_delS:['The file for {n}, with its appointments, referrals and notes, will be deleted. This cannot be undone. Closing the file keeps the record instead.','سيُحذف ملف {n} مع مواعيده وإحالاته وملاحظاته، ولا يمكن التراجع عن ذلك. إغلاق الملف يحتفظ بالسجل بدلًا من حذفه.'],fm_deleted:['File deleted','حُذف الملف'],
fm_notSet:['Not set','غير محدد'],fm_edit:['Edit','تعديل'],fm_add:['Add','إضافة'],fm_save:['Save','حفظ'],fm_cancel:['Cancel','إلغاء'],fm_done:['Done','تم'],fm_saved:['Saved','تم الحفظ'],
fm_summaryN:['Open files: {n}','الملفات المفتوحة: {n}'],fm_private:['Private case files','ملفات حالات خاصة'],fm_s_file:['Marriage file','ملف زواج'],fm_s_fileD:['Divorce file','ملف طلاق'],
fm_att_ret:['Return the marriage license by {d}','أعِد رخصة الزواج قبل {d}'],fm_att_late:['Marriage license return is late','تأخرت إعادة رخصة الزواج'],fm_att_exp:['License expires before the ceremony','تنتهي الرخصة قبل العقد'],fm_due:['Due','مستحق'],fm_late:['Late','متأخر'],
fm_wz_safety:['Safety first','السلامة أولًا'],fm_wz_scrNow:['Screen now','الفحص الآن'],fm_wz_scrLater:['Not yet','ليس الآن'],
fm_wz_laterM:['Ask each person privately before any counseling. The file will show the screening as the first next step.','اسأل كل طرف على انفراد قبل أي إرشاد. سيعرض الملف الفحص كأول خطوة تالية.'],
fm_wz_laterD:['Ask each person privately as soon as you can. Reconciliation and arbitration stay locked on this file until the screening is recorded.','اسأل كل طرف على انفراد في أقرب وقت. يبقى الصلح والتحكيم مقفلين في هذا الملف حتى يُسجَّل الفحص.'],
fm_wz_scrRisk:['Concern noted: mediation will be paused','أُشير إلى خطر: ستتوقف الوساطة'],fm_wz_scrClear:['Done privately. No concern noted.','تم على انفراد، ولم يُشر إلى خطر.'],fm_wz_scrLaterS:['To be done before any counseling','يُجرى قبل أي إرشاد'],
fm_wz_riskRevM:['A safety concern was noted. The file opens with mediation paused and shows the hotline. The nikah steps were left out; add them later only if it is safe.','أُشير إلى خطر على السلامة. يُفتح الملف والوساطة موقوفة مع عرض الخط الساخن. أُغفلت خطوات النكاح، فأضفها لاحقًا إن كان ذلك آمنًا.'],
fm_wz_riskRevD:['A safety concern was noted. The file opens with reconciliation and arbitration paused and shows the hotline. Do not bring the spouses together.','أُشير إلى خطر على السلامة. يُفتح الملف والصلح والتحكيم موقوفان مع عرض الخط الساخن. لا تجمع الزوجين معًا.'],
fm_wz_openedPaused:['File opened with mediation paused for safety','فُتح الملف والوساطة موقوفة حفاظًا على السلامة'],
fm_wz_witLater:['You can add them later.','يمكنك إضافتهم لاحقًا.'],fm_wz_courseSub:['Log each session under Appointments once the file is open.','سجّل كل جلسة في المواعيد بعد فتح الملف.'],fm_wz_cdH:['Leave empty until the course is finished','اتركه فارغًا حتى تكتمل الدورة'],
fm_wz_licSub:['Record the county license when the couple brings it.','سجّل رخصة المقاطعة عندما يحضرها الزوجان.'],fm_wz_licLater:['Not yet','ليس بعد'],fm_wz_licHave:['The couple has it','لدى الزوجين رخصة'],
fm_wz_licLaterH:['You can record it on the file later. The ceremony date is set then too.','يمكنك تسجيلها في الملف لاحقًا، ويُحدَّد موعد العقد حينها.'],fm_wz_licLaterS:['To be recorded later','تُسجَّل لاحقًا'],
fm_wz_courtOut:['Court papers stay out of Masjid Hub by design. Record only the status and dates here.','أوراق المحكمة لا تُحفظ في النظام عن قصد. سجّل هنا الحالة والتواريخ فقط.'],fm_wz_judgBefore:['The judgment cannot be before the filing date','لا يمكن أن يسبق الحكم تاريخ رفع الدعوى'],
fm_wz_doneBtn:['Finish the nikah','إتمام النكاح'],fm_wz_doneT:['After the ceremony','بعد العقد'],fm_wz_cerSub:['Confirm when and where the nikah took place.','أكّد متى وأين عُقد النكاح.'],fm_wz_cerOn:['Ceremony date','تاريخ العقد'],
fm_wz_cerFuture:['Pick the day the ceremony took place. To plan a future date, use Edit on the license card.','اختر يوم انعقاد العقد. لتحديد موعد قادم استخدم «تعديل» في بطاقة الرخصة.'],
fm_wz_retT:['License return','إعادة الرخصة'],fm_wz_retYes:['Returned','أُعيدت'],fm_wz_retNo:['Not yet','ليس بعد'],fm_wz_retDue:['Return it by {d}. The file will count down the days.','أعِدها قبل {d}، وسيعدّ الملف الأيام المتبقية.'],
fm_wz_certSub:['The masjid’s own certificate. It is religious and does not replace the county record.','شهادة المسجد نفسه، وهي شرعية ولا تُغني عن سجل المقاطعة.'],fm_wz_certNow:['Record now','التسجيل الآن'],fm_wz_certLater:['Later','لاحقًا'],
fm_wz_doneSaved:['Nikah details saved','حُفظت بيانات النكاح'],
fm_filesT:['Scans and signed copies','النسخ الممسوحة والموقّعة'],
fm_filesHM:['For the signed Islamic certificate, the wali’s consent and course certificates. Never upload the county license or court papers; mark them as seen under Documents.','للشهادة الشرعية الموقّعة وموافقة الولي وشهادات الدورات. لا ترفع رخصة المقاطعة ولا أوراق المحكمة، بل حدّدها كمُطَّلع عليها في المستندات.'],
fm_filesHD:['For the signed religious divorce certificate and the written statement. Never upload court papers; record the civil case status instead.','لشهادة الطلاق الشرعي الموقّعة والبيان المكتوب. لا ترفع أوراق المحكمة، بل سجّل حالة القضية المدنية.'],
fm_arbNeedScr:['Record the private safety screening first. Reconciliation and arbitration open after it.','سجّل فحص السلامة على انفراد أولًا، ثم يُتاح الصلح والتحكيم.'],
fm_docsUpd:['Update all','تحديث الكل'],fm_docsSub:['Set each item, then save once.','حدّد حالة كل بند ثم احفظ مرة واحدة.'],fm_docsRest:['Mark the rest received','تحديد الباقي كمُستلَم'],
fm_docsSaved:['Documents updated: {n}','حُدِّثت المستندات: {n}'],fm_docsPart:['{n} saved, then this failed: {m}','حُفظ {n} ثم فشل التالي: {m}'],
ob_fm1:['Review this masjid’s choices with your imam','راجع اختيارات المسجد مع الإمام'],ob_fm1s:['Civil divorce, khul’ and faskh, iddah, witnesses and wali','الطلاق المدني والخلع والفسخ والعدة والشهود والولي'],ob_fm1v:['A manager saves them under Help and policies','يحفظها المدير في الإرشادات والسياسات'],
ob_fm2:['Add local safety resources','أضف موارد السلامة المحلية'],ob_fm2s:['Shelters and advocates near you, shown on every safety screen','دور الإيواء والمختصون القريبون، وتظهر في كل شاشات السلامة'],
ob_fm3:['Open the first file','افتح أول ملف'],ob_fm3s:['A guided form walks you through it step by step','يرشدك نموذج موجّه خطوة بخطوة'],
ob_fm4:['Record a private safety screening','سجّل فحص سلامة على انفراد'],ob_fm4s:['Always before counseling or reconciliation','دائمًا قبل الإرشاد أو الصلح'],
fm_up_cer:['Nikah ceremony','عقد النكاح'],fm_up_iddah:['Iddah ends','انتهاء العدة'],fm_tile:['Open family files','ملفات أسرية مفتوحة']
};
const i18n={en:{},ar:{}};for(const k in W){i18n.en[k]=W[k][0];i18n.ar[k]=W[k][1]}

register({key:'family',icon:'family_restroom',core:false,defaultOn:false,order:75,i18n,seed:'FmSeedDemo',
 css:`.fm_root{font-variant-numeric:tabular-nums}.fm_grid{display:grid;gap:16px;grid-template-columns:repeat(auto-fill,minmax(min(380px,100%),1fr));align-items:start;margin-top:16px}
.fm_card{display:grid;gap:4px;min-width:0}.fm_ch{display:flex;align-items:center;gap:12px;margin-bottom:4px}.fm_h{margin:0;flex:1;min-width:0}.fm_p{margin:4px 0}.fm_block{display:block}.fm_pre{white-space:pre-wrap;overflow-wrap:anywhere}
.fm_note{margin:12px 0 0}.fm_note b{font-weight:600}.fm_bad{background:var(--error-container);color:var(--on-error-container)}.fm_warn{background:var(--warn-container);color:var(--on-warn-container)}.fm_info{background:var(--tertiary-container);color:var(--on-tertiary-container)}
.fm_badcard{margin-top:12px;border:1px solid var(--error);background:var(--panel)}.fm_errt{color:var(--error)}.fm_list{margin-top:12px}.fm_flat{background:none}.fm_flat .li{padding-inline:0}.fm_row{flex-wrap:wrap;row-gap:4px}.fm_row .grow{min-width:160px}
.fm_meta{margin:-8px 0 4px}.fm_end{margin-top:24px;flex-wrap:wrap}.fm_div{margin:12px 0}.fm_q{margin:8px 0}.fm_form{padding-top:8px}.fm_res .kv a{color:var(--primary)}.fm_danger{background:var(--error);color:var(--on-error)}
.fm_root .chips{margin-top:16px}.fm_warnt{color:var(--on-warn-container)}.fm_noteact{margin-top:8px}.fm_files{display:grid;gap:4px;min-width:0}.fm_fileshelp{padding-inline:4px}.fm_root .ob-card{margin-top:16px}.fm_noterow .grow{min-width:0}`,
 view,
 onboarding:()=>{const li=LI(),l=LC();const cs=()=>l&&l.data?(sync(),CASES):null;const pol=canM()?'fm_cfg':'fm_guide';
  const unscreened=()=>{const x=cs();return x&&x.find(c=>isOpen(c)&&!c.screenedAt)};
  return [
   {id:'policy',title:t('ob_fm1'),sub:t(canM()?'ob_fm1s':'ob_fm1v'),done:()=>li.data?!!(li.data.fmConfig&&li.data.fmConfig.updatedAt):null,act:pol},
   {id:'res',title:t('ob_fm2'),sub:t('ob_fm2s'),done:()=>li.data?!!cfg().localResources:null,act:pol},
   {id:'first',title:t('ob_fm3'),sub:t('ob_fm3s'),done:()=>{const x=cs();return x?x.length>0:null},act:'fm_cnew',data:{v:'marriage'}},
   {id:'screen',title:t('ob_fm4'),sub:t('ob_fm4s'),done:()=>{const x=cs();return x?x.some(c=>c.screenedAt):null},act:unscreened()?'fm_go':'fm_cnew',data:unscreened()?{id:unscreened().id}:{v:'marriage'}}]},
 openRecord:(entity,id)=>{lockConf(true);st.page='case';st.caseId=id;go('family')},
 summary(){if(!canE())return t('fm_private');if(!sync())return'';return t('fm_summaryN',{n:CASES.filter(isOpen).length})},
 home(){LI();if(!canE())return{};LC();if(!sync())return{};const att=[],up=[];
  CASES.filter(isOpen).forEach(c=>{if(c.kind==='marriage'&&c.m){const m=c.m;
    if(m.issued&&m.cer&&m.cer>licExpires(m))att.push({icon:'event_busy',tone:'hi',title:title(c),sub:t('fm_att_exp'),tag:{tone:'bad',label:t('fm_late')},act:'fm_open',data:{id:c.id}});
    else if(m.cer&&m.licenseType&&!m.returned&&daysTo(m.cer)<=0){const due=retDue(m),n=daysTo(due);if(n<=3)att.push({icon:'assignment_return',tone:n<0?'hi':'md',title:title(c),sub:n<0?t('fm_att_late'):t('fm_att_ret',{d:fDay(due)}),tag:{tone:n<0?'bad':'warn',label:t(n<0?'fm_late':'fm_due')},act:'fm_open',data:{id:c.id}})}
    if(m.cer&&daysTo(m.cer)>=0&&daysTo(m.cer)<=14)up.push({date:m.cer,title:title(c),sub:t('fm_up_cer'),act:'fm_open',data:{id:c.id}})}
   if(c.kind==='divorce'&&c.dv){const e=c.dv.iEnd||iddahCalc(c.dv.iddahRule,c.dv.iStart);if(e&&daysTo(e)>=0&&daysTo(e)<=14)up.push({date:e,title:title(c),sub:t('fm_up_iddah'),act:'fm_open',data:{id:c.id}})}
   c.sess.forEach(s=>{if(s.status==='scheduled'&&s.at>=new Date()&&s.at-new Date()<7*DAY)up.push({date:s.at,title:title(c),sub:t('fm_k_'+s.kind)+' · '+fTime(s.at),act:'fm_open',data:{id:c.id}})})});
  return{upcoming:up,attention:att}},
 search(q){if(!canE()||!sync())return[];return CASES.filter(c=>[c.a,c.b].join(' ').toLowerCase().includes(q)).slice(0,5).map(c=>({icon:c.kind==='marriage'?'diversity_1':'diversity_2',title:title(c),sub:t(c.kind==='marriage'?'fm_s_file':'fm_s_fileD'),act:'fm_go',data:{id:c.id}}))},
 create(){return canE()?[{icon:'diversity_1',label:t('fm_newM'),act:'fm_cnew',data:{v:'marriage'}},{icon:'diversity_2',label:t('fm_newD'),act:'fm_cnew',data:{v:'divorce'}}]:[]},
 fab(){if(st.page==='case'||!canE()||st.tab==='guide')return null;return{icon:'add',label:t(st.tab==='divorce'?'fm_newD':'fm_newM'),act:'fm_new',data:{v:st.tab}}},
 actions:Object.assign(A,{fm_go:d=>{lockConf(true);st.page='case';st.caseId=d.id;go('family')},fm_cnew:d=>{if(MH.view!=='family')go('family');st.tab=d.v;st.page='list';render();A.fm_new(d)}}),
 onInput(e){const id=e.target.id||'';if(id.startsWith('fm_f_')){st.f[id.slice(5)]=e.target.value;return true}return false},
 onChange(e){const el=e.target,id=el.id||'';
  if(id.startsWith('fm_f_')){st.f[id.slice(5)]=el.value;if(['type','cs','rule','is','kind'].includes(id.slice(5))&&st.redraw)st.redraw();return true}
  if(id.startsWith('fm_w_')){if(['type','cs'].includes(id.slice(5))&&WZC&&MH.dlgIsOpen()){WZC.read();WZC.draw()}return true}
  if(el.dataset.fmchk){quickSave(el,'FmSetCheck',{caseId:el.dataset.id,item:el.dataset.fmchk,status:el.value});return true}
  if(el.dataset.fmsess){quickSave(el,'FmSetSessionStatus',{id:el.dataset.fmsess,status:el.value});return true}
  if(el.dataset.fmref){quickSave(el,'FmSetReferralStatus',{id:el.dataset.fmref,status:el.value});return true}
  return false}
});
})();
