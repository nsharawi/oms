/* Dawah and outreach module: visit and open-house requests (public form), new Muslim care (shahada record, certificate,
   same-gender mentor, follow-up cadence, basics class, needs), outreach events, literature inventory, partners and reports.
   Real data on SQL Connect (dataconnect/connector/dawah.gql). New Muslim records are read with Edit access only. */
(function(){
const {register,t,esc,ms,deptHead,openDlg,closeDlg,head,snack,render,go,initials,fDay,fFull,fTime,dataAttrs,kv}=MH;
const P=MH.P,L=MH.L;
const DAYMS=864e5;
const sod=d=>new Date(d.getFullYear(),d.getMonth(),d.getDate());
const today=()=>sod(new Date());
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const hhmm=d=>`${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
const pISO=s=>{const m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(s||'');return m?new Date(+m[1],m[2]-1,+m[3],12):null};
const atTime=(ds,ts)=>{const d=pISO(ds),m=/^(\d\d):(\d\d)/.exec(ts||'');if(!d||!m)return null;d.setHours(+m[1],+m[2],0,0);return d};
const addM=(d,n)=>new Date(d.getFullYear(),d.getMonth()+n,d.getDate(),12);
const addD=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n,12);
const TS=d=>d?new Date(d):null;
const num=n=>Number(n||0).toLocaleString(MH.lang==='ar'?'ar':'en-US');

/* ---------- reference lists (labels only; records come from the database) ---------- */
const VK={school:['school',P('School group','مجموعة مدرسية')],interfaith:['diversity_1',P('Interfaith group','مجموعة من أديان أخرى')],media:['videocam',P('Media','إعلام')],individual:['person',P('Individual or family','فرد أو عائلة')],group:['groups',P('Community group','مجموعة مجتمعية')],other:['help',P('Other','أخرى')]};
const AGE={children:P('Children','أطفال'),teens:P('Teens','مراهقون'),adults:P('Adults','بالغون'),mixed:P('Mixed ages','أعمار مختلطة')};
const CK={booth:['storefront',P('Dawah booth','طاولة دعوية')],campus:['account_balance',P('Campus outreach','نشاط جامعي')],interfaith:['diversity_1',P('Interfaith dialogue','حوار بين الأديان')],distribution:['menu_book',P('Quran and literature distribution','توزيع المصاحف والكتيبات')],openhouse:['door_open',P('Open house','يوم مفتوح')],online:['language',P('Online','عبر الإنترنت')],other:['campaign',P('Other','أخرى')]};
const IK={quran:['menu_book',P('Quran','مصحف')],book:['book',P('Book','كتاب')],pamphlet:['description',P('Pamphlet','كتيّب')],media:['album',P('Audio or video','صوتيات أو مرئيات')],kit:['redeem',P('Welcome kit','حقيبة ترحيب')],other:['inventory_2',P('Other','أخرى')]};
const PK={church:['church',P('Church','كنيسة')],synagogue:['synagogue',P('Synagogue','كنيس')],temple:['temple_hindu',P('Temple','معبد')],interfaith:['diversity_1',P('Interfaith council','مجلس الأديان')],school:['school',P('School','مدرسة')],university:['account_balance',P('University','جامعة')],civic:['location_city',P('City or civic office','جهة حكومية أو مدنية')],media:['newspaper',P('Media','إعلام')],nonprofit:['volunteer_activism',P('Nonprofit','منظمة غير ربحية')],other:['handshake',P('Other','أخرى')]};
const PM={meeting:P('Meeting','اجتماع'),call:P('Phone call','مكالمة'),email:P('Email','بريد إلكتروني'),event:P('At an event','في فعالية'),visit:P('Visit','زيارة')};
const STEPS={w1:P('1-week check-in','متابعة بعد أسبوع'),m1:P('1-month check-in','متابعة بعد شهر'),m3:P('3-month check-in','متابعة بعد 3 أشهر'),m6:P('6-month check-in','متابعة بعد 6 أشهر'),m12:P('1-year check-in','متابعة بعد سنة'),extra:P('Extra check-in','متابعة إضافية')};
const CADENCE=[['w1',d=>addD(d,7)],['m1',d=>addM(d,1)],['m3',d=>addM(d,3)],['m6',d=>addM(d,6)],['m12',d=>addM(d,12)]];
const LESSONS={tawhid:P('Meaning of the shahada (tawhid)','معنى الشهادتين (التوحيد)'),pillars:P('Pillars of Islam and of faith','أركان الإسلام وأركان الإيمان'),wudu:P('Wudu (ablution)','الوضوء'),salah:P('How to pray','كيفية الصلاة'),fatiha:P('Al-Fatiha','سورة الفاتحة'),surahs:P('Short surahs for prayer','قصار السور للصلاة'),fasting:P('Fasting in Ramadan','صيام رمضان'),halal:P('Halal and haram in daily life','الحلال والحرام في الحياة اليومية'),seerah:P('Life of the Prophet ﷺ','السيرة النبوية'),adab:P('Manners and masjid etiquette','الأخلاق وآداب المسجد')};
const NEEDS={quran:P('Quran with translation','مصحف مع ترجمة'),clothes:P('Prayer clothes','ملابس الصلاة'),rug:P('Prayer rug','سجادة صلاة'),books:P('Beginner books','كتب للمبتدئين'),teacher:P('Someone to teach prayer','من يعلّمه الصلاة'),community:P('Community connection','التعارف مع المجتمع'),counsel:P('Counseling or family support','استشارة أو دعم أسري'),practical:P('Practical help (housing, work)','مساعدة عملية (سكن، عمل)')};
const PRIV=['open','discreet','private'];
const PREF=['any','text','call','email','inperson'];
const SRC=['visit','booth','hotline','walkin','online','friend','other'];
const CST=['active','paused','moved','lost'];

/* ---------- state and data ---------- */
const st=MH.state.dawah={tab:'visits',page:'main',cvId:null,vchip:'new',cchip:'due',ochip:'upcoming',rseg:'year',pq:'',f:{},redraw:null,last:{}};
let cache=null;
/* st.last remembers the last choice in this session (host, event type and place, source, stock reason); cleared on organization switch */
MH.onOrgChange(()=>{Object.assign(st,{tab:'visits',page:'main',cvId:null,vchip:'new',cchip:'due',ochip:'upcoming',pq:'',f:{},redraw:null,last:{}});cache=null;W_=null});
const canE=()=>MH.can('dawah','edit');
const canM=()=>MH.can('dawah','manage');
const LD=()=>MH.loader('dawah.data',()=>MH.db.q('DwData',{}));
const LP=()=>canE()?MH.loader('dawah.private',()=>MH.db.q('DwPrivate',{})):null;
const EMPTY={members:[],visits:[],camps:[],items:[],moves:[],plan:[],partners:[],pcs:[],cv:[],touches:[],priv:false};
let W_=null;/* the wizard currently open (its own controls act on it) */
let M=EMPTY;
function sync(){const a=LD(),p=LP();if(!a.data){M=cache?cache.m:EMPTY;return null}const pd=p&&p.data;
 if(cache&&cache.a===a.data&&cache.p===pd){M=cache.m;return M}
 const d=a.data,m={priv:!!pd};
 m.members=d.dwMembers.map(x=>({id:x.id,n:x.name,g:x.gender,guide:!!x.canGuide,mentor:!!x.canMentor,lang:x.languages||'',email:x.email||'',ph:x.phone||'',active:!!x.active}));
 const vp={};if(pd)pd.dwVisits.forEach(v=>vp[v.id]=v);
 m.visits=d.dwVisits.map(v=>{const q=vp[v.id]||{};return{id:v.id,kind:v.kind,group:v.groupName||'',size:v.groupSize,age:v.ageGroup,pref:TS(v.preferredAt),lang:v.language||'',status:v.status,sched:TS(v.scheduledAt),host:v.host?v.host.id:'',att:v.attended,fuOk:!!v.followUpOk,fuOn:TS(v.followUpOn),fuDone:TS(v.followUpDoneAt),created:TS(v.createdAt),
  contact:q.contactName||'',email:q.email||'',ph:q.phone||'',msg:q.message||'',access:q.accessNeeds||'',outcome:q.outcome||'',fuNote:q.followUpNote||''}});
 m.camps=d.dwCampaigns.map(c=>({id:c.id,name:c.name,kind:c.kind,at:TS(c.startsAt),loc:c.location||'',status:c.status,conv:c.conversations,cont:c.contacts,shah:c.shahadas,notes:c.notes||'',lead:c.lead?c.lead.id:''}));
 m.moves=d.dwStockMoves.map(x=>({id:x.id,item:x.item.id,qty:x.qty,reason:x.reason,at:TS(x.movedAt),note:x.note||'',camp:x.campaign?x.campaign.id:''}));
 const oh={};m.moves.forEach(x=>oh[x.item]=(oh[x.item]||0)+x.qty);
 m.plan=(d.dwCampaignItems||[]).map(x=>({id:x.id,camp:x.campaign.id,item:x.item.id,qty:x.planned}));
 m.items=d.dwItems.map(i=>({id:i.id,name:i.name,kind:i.kind,lang:i.language||'',low:i.lowAt,active:!!i.active,onHand:oh[i.id]||0}));
 m.partners=d.dwPartners.map(x=>({id:x.id,name:x.name,kind:x.kind,contact:x.contactName||'',email:x.email||'',ph:x.phone||'',web:x.website||'',city:x.city||'',notes:x.notes||'',status:x.status}));
 m.pcs=d.dwPartnerContacts.map(x=>({id:x.id,partner:x.partner.id,at:TS(x.contactedAt),method:x.method,summary:x.summary,next:x.nextStep||'',nextAt:TS(x.nextAt),nextDone:!!x.nextDone}));
 m.touches=pd?pd.dwTouches.map(x=>({id:x.id,cv:x.convert.id,step:x.step,due:TS(x.dueAt),status:x.status,done:TS(x.doneAt),method:x.method||'',conn:x.connected||'',note:x.note||''})):[];
 m.cv=pd?pd.dwConverts.map(c=>({id:c.id,name:c.name,pn:c.preferredName||'',g:c.gender,email:c.email||'',ph:c.phone||'',pref:c.contactPref,priv:c.privacy,consentAt:TS(c.consentAt),shahada:TS(c.shahadaAt),w1:c.witness1||'',w2:c.witness2||'',certNo:c.certNo||'',certAt:TS(c.certIssuedAt),src:c.source,status:c.status,mentor:c.mentor?c.mentor.id:'',classAt:TS(c.classStartedAt),lessons:c.lessonsDone||[],needs:c.needs||[],met:c.needsMet||[],notes:c.notes||'',touches:m.touches.filter(x=>x.cv===c.id)})):[];
 cache={a:a.data,p:pd,m};M=m;return m}

/* ---------- derived data ---------- */
const mem=id=>M.members.find(x=>x.id===id);
const visit=id=>M.visits.find(x=>x.id===id);
const camp=id=>M.camps.find(x=>x.id===id);
const item=id=>M.items.find(x=>x.id===id);
const partner=id=>M.partners.find(x=>x.id===id);
const cv=id=>M.cv.find(x=>x.id===id);
const cvName=c=>c?(c.pn||c.name):'';
const mn=id=>(mem(id)||{n:''}).n;
const vTitle=v=>v.group||(M.priv&&v.contact)||L(VK[v.kind][1]);
const vWhen=v=>v.sched||v.pref;
const low=i=>i.active&&i.onHand<=i.low;
const dueTouches=(days=7)=>M.touches.filter(x=>x.status==='due'&&x.due<new Date(+today()+(days+1)*DAYMS)&&(cv(x.cv)||{}).status!=='moved').sort((a,b)=>a.due-b.due);
const overdue=x=>x.status==='due'&&x.due<today();
const menteeN=id=>M.cv.filter(c=>c.mentor===id&&c.status==='active').length;
const visitFU=()=>M.visits.filter(v=>v.status==='done'&&v.fuOk&&!v.fuDone&&v.fuOn&&v.fuOn<new Date(+today()+2*DAYMS));
const nextSteps=()=>M.pcs.filter(c=>c.next&&!c.nextDone&&c.nextAt&&c.nextAt<new Date(+today()+8*DAYMS));
const inP=(d,p)=>{if(!d)return false;const n=new Date();if(p==='all')return d<=n;if(p==='year')return d.getFullYear()===n.getFullYear()&&d<=n;return d.getFullYear()===n.getFullYear()&&d.getMonth()===n.getMonth()&&d<=n};
const OUT_R=['distributed','given'];
const litOut=p=>M.moves.filter(x=>OUT_R.includes(x.reason)&&inP(x.at,p)).reduce((a,x)=>a-x.qty,0);
const visitorsServed=p=>M.visits.filter(v=>v.status==='done'&&inP(vWhen(v),p)).reduce((a,v)=>a+(v.att||0),0);
function retention(){const cut=new Date(+today()-365*DAYMS);const el=M.cv.filter(c=>c.shahada<=cut&&c.status!=='moved');
 const ok=el.filter(c=>c.touches.some(x=>x.step==='m12'&&x.status==='done'&&x.conn==='yes'));return{n:ok.length,of:el.length}}
const classPct=c=>Math.round(c.lessons.filter(k=>LESSONS[k]).length/Object.keys(LESSONS).length*100);

/* ---------- small view helpers ---------- */
const E=x=>esc(L(x));
const H1=x=>`<span role="heading" aria-level="1">${x}</span>`;
const AV=n=>`<span class="avatar">${esc(initials(n||'?'))}</span>`;
const DB=d=>`<span class="datebox"><b class="num">${d.getDate()}</b><small>${MH.fMon(d)}</small></span>`;
const IB=(act,ic,lbl,data,cls='')=>`<button class="icon-btn st" data-act="${act}" ${dataAttrs(data)} aria-label="${esc(lbl)}" title="${esc(lbl)}">${ms(ic,cls)}</button>`;
const CHIPS=(cur,keys,act,pre,cnt={})=>keys.map(k=>`<button class="chip st ${cur===k?'on':''}" data-act="${act}" data-v="${k}" aria-pressed="${cur===k}">${cur===k?ms('check'):''}${t(pre+k)}${cnt[k]?` <span class="num">(${cnt[k]})</span>`:''}</button>`).join('');
const SEG=(cur,keys,act,pre)=>`<div class="seg">${keys.map(k=>`<button class="st ${cur===k?'on':''}" data-act="${act}" data-v="${k}" aria-pressed="${cur===k}">${cur===k?ms('check'):''}${t(pre+k)}</button>`).join('')}</div>`;
const MINI=a=>`<div class="mini-stats dw_mini">${a.map(([v,l])=>`<div><b class="num">${v}</b><span>${esc(l)}</span></div>`).join('')}</div>`;
const bar=(a,b)=>`<div class="bar"><i style="width:${b?Math.min(100,a/b*100):0}%"></i></div>`;
const EV=(icon,tk,sk,btn='')=>MH.emptyView(icon,t(tk),sk?t(sk):'',btn?`<div style="margin-top:12px">${btn}</div>`:'');
/* empty states also show the Get started checklist (it hides itself when done or dismissed) */
const EVO=(...a)=>(canE()?MH.onboardingCard('dawah'):'')+EV(...a);
const BTN=(act,ic,lk,data,cls='filled')=>`<button class="btn ${cls} has-icon st" data-act="${act}" ${dataAttrs(data||{})}>${ms(ic)}${t(lk)}</button>`;
const NOTE=(ic,txt,cls='')=>`<div class="phone-note dw_note ${cls}">${ms(ic)}<div class="t-body-m">${txt}</div></div>`;
const TAG=(tone,txt,ic)=>`<span class="tag ${tone}">${ic?ms(ic):''}${esc(txt)}</span>`;
const vTone={new:'warn',scheduled:'info',done:'ok',declined:'neutral',cancelled:'neutral'};
const cTone={active:'ok',paused:'neutral',moved:'neutral',lost:'bad'};
const privTag=c=>c.priv==='open'?'':TAG(c.priv==='private'?'bad':'warn',t('dw_priv_'+c.priv),'lock');

/* ---------- form helpers ---------- */
const help=e=>e?`<span class="help">${esc(e)}</span>`:'';
const tf=(k,lbl,o={})=>`<label class="tf ${o.err?'err':''}"><input id="dw_f_${k}" type="${o.type||'text'}" value="${esc(st.f[k]??'')}" ${o.a||''}><span class="lbl">${esc(lbl)}</span>${help(o.err||o.help)}</label>`;
const ta=(k,lbl,o={})=>`<label class="tf ${o.err?'err':''}"><textarea id="dw_f_${k}" ${o.a||''}>${esc(st.f[k]??'')}</textarea><span class="lbl">${esc(lbl)}</span>${help(o.err||o.help)}</label>`;
const sel=(k,lbl,opts,err)=>`<label class="tf ${err?'err':''}"><select id="dw_f_${k}">${opts.map(([v,l])=>`<option value="${esc(v)}" ${String(st.f[k]??'')===String(v)?'selected':''}>${esc(l)}</option>`).join('')}</select><span class="lbl">${esc(lbl)}</span>${ms('arrow_drop_down','trail')}${help(err)}</label>`;
const chipSet=(g,items,lbl,err)=>`<div><div class="t-label-l dw_flbl">${esc(lbl)}</div><div class="chips dw_wrap">${items.map(([k,l])=>{const on=(st.f[g]||[]).includes(k);return`<button type="button" class="chip st ${on?'on':''}" data-act="dw_ftog" data-g="${g}" data-k="${k}" aria-pressed="${on}">${on?ms('check'):''}${esc(l)}</button>`}).join('')}</div>${err?`<div class="t-body-s dw_errt">${esc(err)}</div>`:''}</div>`;
const segF=(g,items,lbl)=>`<div>${lbl?`<div class="t-label-l dw_flbl">${esc(lbl)}</div>`:''}<div class="seg full">${items.map(([k,l])=>`<button type="button" class="st ${st.f[g]===k?'on':''}" aria-pressed="${st.f[g]===k}" data-act="dw_fseg" data-g="${g}" data-k="${k}">${st.f[g]===k?ms('check'):''}${esc(l)}</button>`).join('')}</div></div>`;
const sw=(g,lbl,sub)=>`<div class="switch-row"><div><div class="t-body-l">${esc(lbl)}</div>${sub?`<div class="t-body-s muted">${esc(sub)}</div>`:''}</div><button type="button" class="switch ${st.f[g]?'on':''}" role="switch" aria-checked="${!!st.f[g]}" data-act="dw_fsw" data-g="${g}" aria-label="${esc(lbl)}"></button></div>`;
const foot=(primary,act,data={},extra='')=>`<div class="dlg-foot">${extra}<button class="btn text st" data-act="closeDlg">${t('dw_cancel')}</button><button class="btn filled st" data-act="${act}" ${dataAttrs(data)}>${esc(primary)}</button></div>`;
const emailOk=s=>/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s||'');
const phoneOk=s=>!s||String(s).replace(/\D/g,'').length>=10;
const S=k=>String(st.f[k]??'').trim();
const intIn=(k,lo,hi)=>{const s=S(k);if(!/^-?\d+$/.test(s))return null;const n=+s;return n>=lo&&n<=hi?n:null};
const mOpts=(list,blank)=>[...(blank?[['',blank]]:[]),...list.map(x=>[x.id,x.n])];

/* ---------- views ---------- */
const TABS=()=>['visits',...(canE()?['care']:[]),'outreach','lit','partners','team','reports'];
const DESK={visits:['event_available','dw_wz_visit_t','dw_visitnew',1],care:['person_add','dw_cv_new','dw_cvnew',1],outreach:['add','dw_c_new','dw_campnew',1],lit:['add','dw_i_new','dw_itemnew',1],partners:['add_business','dw_p_new','dw_partnew',1],team:['person_add','dw_m_new','dw_memnew',1]};
const deskAct=k=>{const d=DESK[k];return d&&(!d[3]||canE())?d:null};
function view(){const a=LD(),p=LP();setTimeout(repaintWf,0);
 if(a.status==='error'&&!a.data)return'<div class="dw_root">'+deptHead(H1(t('mod_dawah')),'go','departments')+MH.errorView(a.error,'dw_retry')+'</div>';
 if(!a.data||(p&&!p.data&&p.status==='loading'))return'<div class="dw_root">'+deptHead(H1(t('mod_dawah')),'go','departments')+MH.loadingView()+'</div>';
 sync();
 if(st.page==='person'&&canE()&&cv(st.cvId))return personPage();st.page='main';
 if(!TABS().includes(st.tab))st.tab='visits';
 const cnt={visits:M.visits.filter(v=>v.status==='new').length,care:dueTouches().length,outreach:M.camps.filter(c=>c.status==='planned').length,lit:M.items.filter(low).length,partners:M.partners.length,team:M.members.length,reports:''};
 const d=deskAct(st.tab);const btn=d?`<button class="btn filled has-icon st desk-only" data-act="${d[2]}">${ms(d[0])}${t(d[1])}</button>`:'';
 const stats=[[num(visitorsServed('year')),t('dw_t_visitors')],...(M.priv?[[num(M.cv.filter(c=>c.status==='active').length),t('dw_t_incare')]]:[]),[num(litOut('year')),t('dw_t_lit')]];
 return '<div class="dw_root">'+deptHead(H1(t('mod_dawah')),'go','departments',btn)+(st.tab==='reports'?'':MINI(stats))+
 `<div class="tabs section" role="tablist">${TABS().map(k=>`<button class="tab st ${st.tab===k?'on':''}" role="tab" aria-selected="${st.tab===k}" data-act="dw_tab" data-v="${k}">${t('dw_tab_'+k)}${cnt[k]?`<span class="count num">${cnt[k]}</span>`:''}</button>`).join('')}</div>`+
 ({visits:visitsTab,care:careTab,outreach:outreachTab,lit:litTab,partners:partnersTab,team:teamTab,reports:reportsTab}[st.tab]||visitsTab)()+'</div>'}

/* Visits */
function visitsTab(){const portal=`<div class="card dw_portal"><span class="lead sq pri">${ms('public')}</span><div class="grow"><div class="t-title-m">${t('dw_portal_t')}</div><div class="t-body-m muted">${t('dw_portal_s')}</div></div><button class="btn tonal has-icon st" data-act="dw_req">${ms('edit_note')}${t('dw_req_open')}</button></div>`;
 if(!M.visits.length)return portal+EVO('tour','dw_e_visits','dw_e_visits_s',canE()?BTN('dw_visitnew','event_available','dw_wz_visit_t'):'');
 const F={new:v=>v.status==='new',scheduled:v=>v.status==='scheduled',done:v=>v.status==='done',closed:v=>['declined','cancelled'].includes(v.status)};
 const cnt={new:M.visits.filter(F.new).length,scheduled:M.visits.filter(F.scheduled).length};
 let list=M.visits.filter(F[st.vchip]||F.new);
 list=st.vchip==='done'||st.vchip==='closed'?list.sort((a,b)=>vWhen(b)-vWhen(a)):list.sort((a,b)=>vWhen(a)-vWhen(b));
 const fu=canE()?visitFU():[];
 return portal+(fu.length?NOTE('mark_chat_read',esc(t('dw_fu_waiting',{n:fu.length}))):'')+`<div class="chips" role="group" aria-label="${t('dw_filter')}">${CHIPS(st.vchip,Object.keys(F),'dw_vchip','dw_vc_',cnt)}</div>
 <div class="list" style="margin-top:12px">${list.map(visitRow).join('')||`<div class="empty">${t('dw_none_here')}</div>`}</div>`}
function visitRow(v){const w=vWhen(v),ed=canE();const late=v.status==='new'&&v.pref<today();
 let act='';if(ed){if(v.status==='new')act=`<button class="btn tonal st" data-act="dw_vsched" data-id="${v.id}">${t('dw_schedule')}</button>`;else if(v.status==='scheduled')act=`<button class="btn tonal st" data-act="dw_vdone" data-id="${v.id}">${t('dw_mark_done')}</button>`;else if(v.status==='done'&&v.fuOk&&!v.fuDone)act=`<button class="btn text st" data-act="dw_vfu" data-id="${v.id}">${t('dw_followup')}</button>`}
 const sub=[L(VK[v.kind][1]),t('dw_people_n',{n:v.status==='done'&&v.att!=null?v.att:v.size}),fFull(w)+' · '+fTime(w),v.host?t('dw_host_x',{n:mn(v.host)}):''].filter(Boolean).join(' · ');
 return`<div class="li dw_mrow"><button class="dw_rowbtn st" data-act="dw_visit" data-id="${v.id}"><span class="lead sq ter">${ms(VK[v.kind][0])}</span><span class="grow"><div class="t-body-l">${esc(vTitle(v))}</div><div class="t-body-m muted num">${esc(sub)}</div></span></button><span class="dw_act">${late?TAG('bad',t('dw_date_passed')):TAG(vTone[v.status],t('dw_vs_'+v.status))}${act}</span></div>`}

/* New Muslim care */
function careTab(){const banner=NOTE('lock',t('dw_care_priv'));
 if(!M.cv.length)return banner+EVO('volunteer_activism','dw_e_cv','dw_e_cv_s',BTN('dw_cvnew','person_add','dw_cv_new'));
 const F={due:null,active:c=>c.status==='active',nomentor:c=>c.status==='active'&&!c.mentor,all:()=>true};
 const due=dueTouches();const cnt={due:due.length,nomentor:M.cv.filter(F.nomentor).length};
 let body;
 if(st.cchip==='due')body=due.length?`<div class="list">${due.map(x=>touchRow(x,true)).join('')}</div>`:EV('task_alt','dw_e_due','dw_e_due_s');
 else{const q=st.pq.toLowerCase();const list=M.cv.filter(F[st.cchip]||F.all).filter(c=>!q||[c.name,c.pn,c.email].join(' ').toLowerCase().includes(q));
  body=`<label class="search">${ms('search')}<input id="dw_pq" type="search" value="${esc(st.pq)}" placeholder="${t('dw_search_cv')}" aria-label="${t('dw_search_cv')}" autocomplete="off"></label><div id="dw_cvlist" style="margin-top:12px">${cvList(list)}</div>`}
 return banner+`<div class="chips" role="group" aria-label="${t('dw_filter')}">${CHIPS(st.cchip,Object.keys(F),'dw_cchip','dw_cc_',cnt)}</div><div style="margin-top:12px">${body}</div>`}
function cvList(list){return`<div class="list">${list.map(c=>`<button class="li st" data-act="dw_cv" data-id="${c.id}">${AV(cvName(c))}<span class="grow"><div class="t-body-l">${esc(cvName(c))}${c.pn&&c.pn!==c.name?` <span class="muted t-body-m">(${esc(c.name)})</span>`:''}</div><div class="t-body-m muted num">${esc(t('dw_shahada_on',{d:fDay(c.shahada)}))} · ${esc(c.mentor?t('dw_mentor_x',{n:mn(c.mentor)}):t('dw_no_mentor'))}</div><div class="skills">${TAG(cTone[c.status],t('dw_cs_'+c.status))}${privTag(c)}${c.classAt?TAG('info',t('dw_class_pct',{n:classPct(c)})):''}</div></span></button>`).join('')||`<div class="empty">${t('dw_none_here')}</div>`}</div>`}
function touchRow(x,withName){const c=cv(x.cv);const od=overdue(x);
 const right=x.status==='due'?`${TAG(od?'bad':'warn',od?t('dw_overdue'):t('dw_due_d',{d:fDay(x.due)}))}<button class="btn tonal st" data-act="dw_touch" data-id="${x.id}">${t('dw_record')}</button>`
  :TAG(x.status==='done'?'ok':'neutral',x.status==='done'?t('dw_done_d',{d:fDay(x.done||x.due)}):t('dw_skipped'));
 const sub=withName?[L(STEPS[x.step]),c&&c.mentor?t('dw_mentor_x',{n:mn(c.mentor)}):t('dw_no_mentor'),c?t('dw_pref_'+c.pref):''].filter(Boolean).join(' · ')
  :[fFull(x.due),x.method?t('dw_m_'+x.method):'',x.conn?t('dw_conn_'+x.conn):'',x.note].filter(Boolean).join(' · ');
 return`<div class="li dw_mrow">${withName?`<button class="dw_rowbtn st" data-act="dw_cv" data-id="${x.cv}">${AV(cvName(c))}<span class="grow"><div class="t-body-l">${esc(cvName(c))}</div><div class="t-body-m muted">${esc(sub)}</div></span></button>`:`${DB(x.due)}<span class="grow"><div class="t-body-l">${E(STEPS[x.step])}</div><div class="t-body-m muted num">${esc(sub)}</div></span>`}<span class="dw_act">${right}</span></div>`}

function personPage(){const c=cv(st.cvId);const m=mem(c.mentor);const ed=canE();
 const lessonsN=c.lessons.filter(k=>LESSONS[k]).length,lessonsT=Object.keys(LESSONS).length;
 const privTxt={open:'dw_priv_open_h',discreet:'dw_priv_discreet_h',private:'dw_priv_private_h'}[c.priv];
 return '<div class="dw_root">'+deptHead(H1(esc(cvName(c))),'dw_back','',`<button class="btn tonal has-icon st" data-act="dw_cvedit" data-id="${c.id}">${ms('edit')}${t('dw_edit')}</button>`)+
 (c.priv!=='open'?NOTE('lock',`<b>${esc(t('dw_priv_'+c.priv))}.</b> ${esc(t(privTxt))} ${esc(t('dw_pref_is',{p:t('dw_pref_'+c.pref)}))}`,'dw_warn'):'')+
 `<div class="dw_cols"><section class="card outlined dw_info"><h2 class="t-title-m dw_h">${t('dw_sec_record')}</h2>
  ${kv('badge',t('dw_full_name'),esc(c.name)+(c.pn?' · '+esc(c.pn):''))}
  ${kv('event',t('dw_shahada_date'),esc(fFull(c.shahada)))}
  ${kv('groups',t('dw_witnesses'),esc([c.w1,c.w2].filter(Boolean).join(' · ')||t('dw_none_recorded')))}
  ${kv('workspace_premium',t('dw_certificate'),esc(c.certAt?t('dw_cert_issued',{n:c.certNo,d:fDay(c.certAt)}):t('dw_cert_not')))}
  ${kv('call',t('dw_contact'),esc([c.ph,c.email].filter(Boolean).join(' · ')||'—')+' · '+esc(t('dw_pref_'+c.pref)))}
  ${kv('travel_explore',t('dw_source'),esc(t('dw_src_'+c.src)))}
  ${kv('verified',t('dw_consent'),esc(t('dw_consent_on',{d:fDay(c.consentAt)})))}
  ${c.notes?kv('notes',t('dw_notes'),esc(c.notes)):''}
  <div class="dw_tags">${TAG(cTone[c.status],t('dw_cs_'+c.status))}${privTag(c)}</div>
  ${ed?`<div class="btn-row dw_mt">${BTN('dw_cert','workspace_premium','dw_certificate',{id:c.id},'tonal')}${BTN('dw_cvstatus','swap_horiz','dw_change_status',{id:c.id},'text')}</div>`:''}</section>
 <section class="card outlined dw_info"><h2 class="t-title-m dw_h">${t('dw_sec_mentor')}</h2>
  ${m?`<div class="li dw_flat">${AV(m.n)}<span class="grow"><div class="t-body-l">${esc(m.n)}</div><div class="t-body-m muted">${esc([m.ph,m.lang].filter(Boolean).join(' · '))}</div></span></div>`:`<p class="t-body-m muted">${t('dw_no_mentor_s')}</p>`}
  ${ed?`<div class="btn-row">${BTN('dw_match','handshake',m?'dw_change_mentor':'dw_match_mentor',{id:c.id},m?'text':'tonal')}${m?BTN('dw_unmatch','person_remove','dw_unmatch',{id:c.id},'text'):''}</div>`:''}
  <h2 class="t-title-m dw_h dw_mt2">${t('dw_sec_class')}</h2>
  <div class="t-body-m muted num">${c.classAt?esc(t('dw_class_since',{d:fDay(c.classAt),a:lessonsN,b:lessonsT})):t('dw_class_not')}</div>${c.classAt?bar(lessonsN,lessonsT):''}
  <div class="skills dw_mt">${c.lessons.filter(k=>LESSONS[k]).map(k=>TAG('ok',L(LESSONS[k]),'check')).join('')}</div>
  ${ed?`<div class="btn-row">${BTN('dw_class','school','dw_update_class',{id:c.id},'tonal')}</div>`:''}
  <h2 class="t-title-m dw_h dw_mt2">${t('dw_sec_needs')}</h2>
  <div class="skills">${c.needs.filter(k=>NEEDS[k]).map(k=>c.met.includes(k)?TAG('ok',L(NEEDS[k]),'check'):TAG('warn',L(NEEDS[k]))).join('')||`<span class="t-body-m muted">${t('dw_no_needs')}</span>`}</div>
  ${ed?`<div class="btn-row dw_mt">${BTN('dw_needs','checklist','dw_update_needs',{id:c.id},'tonal')}</div>`:''}</section></div>
 <section class="section"><div class="section-h"><h2 class="t-title-m dw_h">${t('dw_sec_follow')}</h2>${ed?BTN('dw_addtouch','add','dw_add_touch',{id:c.id},'text'):''}</div>
  <p class="t-body-m muted">${t('dw_follow_h')}</p><div class="list">${c.touches.slice().sort((a,b)=>a.due-b.due).map(x=>touchRow(x,false)).join('')}</div></section>
 <section class="section">${recCards('convert',c.id,cvLabel(c),{title:t('dw_files_cv'),sensitive:true})}</section>
 ${canM()?`<section class="section"><div class="card outlined"><div class="t-title-s">${t('dw_remove_t')}</div><p class="t-body-m muted">${t('dw_remove_s')}</p>${BTN('dw_cvdel','delete','dw_remove_btn',{id:c.id},'outlined')}</div></section>`:''}</div>`}

/* Outreach events */
function outreachTab(){if(!M.camps.length)return EVO('campaign','dw_e_camps','dw_e_camps_s',canE()?BTN('dw_campnew','add','dw_c_new'):'');
 const F={upcoming:c=>c.status==='planned',past:c=>c.status!=='planned',all:()=>true};
 const list=M.camps.filter(F[st.ochip]||F.all).sort((a,b)=>st.ochip==='upcoming'?a.at-b.at:b.at-a.at);
 return`<div class="chips" role="group" aria-label="${t('dw_filter')}">${CHIPS(st.ochip,Object.keys(F),'dw_ochip','dw_oc_')}</div><div class="dw_grid" style="margin-top:12px">${list.map(campCard).join('')||`<div class="empty">${t('dw_none_here')}</div>`}</div>`}
function campCard(c){const out=M.moves.filter(x=>x.camp===c.id&&OUT_R.includes(x.reason)).reduce((a,x)=>a-x.qty,0);const lead=mem(c.lead);const past=c.status==='planned'&&c.at<today();
 return`<button class="dw_card st" data-act="dw_camp" data-id="${c.id}"><div class="dw_ctop"><span class="lead sq ter">${ms(CK[c.kind][0])}</span><span class="grow"><h2 class="t-title-m dw_h">${esc(c.name)}</h2><div class="t-body-m muted num">${esc(L(CK[c.kind][1]))} · ${esc(fFull(c.at))}</div></span></div>
 ${c.loc?`<div class="meta">${ms('location_on')}${esc(c.loc)}</div>`:''}${lead?`<div class="meta">${ms('person')}${esc(t('dw_lead_x',{n:lead.n}))}</div>`:''}
 ${c.status==='done'?`<div class="dw_res num"><span>${t('dw_conv_n',{n:num(c.conv)})}</span><span>${t('dw_cont_n',{n:num(c.cont)})}</span>${out?`<span>${t('dw_lit_n',{n:num(out)})}</span>`:''}${c.shah?`<span>${t('dw_shah_n',{n:num(c.shah)})}</span>`:''}</div>`:''}
 <div class="dw_tags">${past?TAG('warn',t('dw_add_results')):TAG(c.status==='done'?'ok':c.status==='planned'?'info':'neutral',t('dw_os_'+c.status))}</div></button>`}

/* Literature */
function litTab(){if(!M.items.length)return EVO('menu_book','dw_e_items','dw_e_items_s',canE()?BTN('dw_itemnew','add','dw_i_new'):'');
 const lows=M.items.filter(low);const ed=canE();const act=M.items.filter(i=>i.active);
 return(lows.length?NOTE('warning',esc(t('dw_low_banner',{n:lows.length})),'dw_warn'):'')+(ed&&act.length>1?`<div class="btn-row dw_bar">${BTN('dw_recv','local_shipping','dw_recv_t',{},'tonal')}</div>`:'')+`<div class="list">${act.concat(M.items.filter(i=>!i.active)).map(i=>`<div class="li dw_mrow"><button class="dw_rowbtn st" data-act="dw_item" data-id="${i.id}"><span class="lead sq ter">${ms(IK[i.kind][0])}</span><span class="grow"><div class="t-body-l">${esc(i.name)}</div><div class="t-body-m muted">${esc([L(IK[i.kind][1]),i.lang].filter(Boolean).join(' · '))}</div></span></button>
 <span class="dw_act"><span class="dw_qty num ${low(i)?'bad':''}">${num(i.onHand)}</span>${!i.active?TAG('neutral',t('dw_inactive')):low(i)?TAG('bad',t('dw_low')):''}${ed&&i.active?IB('dw_move','remove',t('dw_stock_out'),{id:i.id,dir:'out'})+IB('dw_move','add',t('dw_stock_in'),{id:i.id,dir:'in'}):''}</span></div>`).join('')}</div>
 <section class="section"><div class="section-h"><h2 class="t-title-m dw_h">${t('dw_recent_moves')}</h2></div>${M.moves.length?`<div class="list">${M.moves.slice(0,15).map(x=>{const i=item(x.item)||{name:''};const c=camp(x.camp);return`<div class="li"><span class="lead ${x.qty>0?'pri':'lo'}">${ms(x.qty>0?'south_west':'north_east')}</span><span class="grow"><div class="t-body-l">${esc(i.name)}</div><div class="t-body-m muted num">${esc([t('dw_r_'+x.reason),fDay(x.at),c?c.name:'',x.note].filter(Boolean).join(' · '))}</div></span><span class="t-label-l num">${x.qty>0?'+':'−'}${num(Math.abs(x.qty))}</span></div>`}).join('')}</div>`:`<div class="empty">${t('dw_no_moves')}</div>`}</section>`}

/* Partners */
function partnersTab(){if(!M.partners.length)return EVO('handshake','dw_e_partners','dw_e_partners_s',canE()?BTN('dw_partnew','add_business','dw_p_new'):'');
 const ns=nextSteps();
 return(ns.length?`<section><div class="section-h"><h2 class="t-title-m dw_h">${t('dw_next_steps')}</h2></div><div class="list">${ns.map(c=>{const p=partner(c.partner)||{name:''};const od=c.nextAt<today();return`<div class="li dw_mrow"><button class="dw_rowbtn st" data-act="dw_partner" data-id="${c.partner}"><span class="lead sq md">${ms('flag')}</span><span class="grow"><div class="t-body-l">${esc(c.next)}</div><div class="t-body-m muted">${esc(p.name)}</div></span></button><span class="dw_act">${TAG(od?'bad':'warn',od?t('dw_overdue'):t('dw_due_d',{d:fDay(c.nextAt)}))}${canE()?`<button class="btn text st" data-act="dw_nsdone" data-id="${c.id}">${t('dw_mark_done')}</button>`:''}</span></div>`}).join('')}</div></section>`:'')+
 `<section class="${ns.length?'section':''}"><div class="list">${M.partners.slice().sort((a,b)=>(a.status>b.status)-(a.status<b.status)||a.name.localeCompare(b.name)).map(p=>{const last=M.pcs.find(c=>c.partner===p.id);return`<button class="li st" data-act="dw_partner" data-id="${p.id}"><span class="lead sq ter">${ms(PK[p.kind][0])}</span><span class="grow"><div class="t-body-l">${esc(p.name)}</div><div class="t-body-m muted">${esc([L(PK[p.kind][1]),p.contact,last?t('dw_last_contact',{d:fDay(last.at)}):t('dw_never_contacted')].filter(Boolean).join(' · '))}</div></span>${p.status==='inactive'?TAG('neutral',t('dw_inactive')):''}</button>`}).join('')}</div></section>`}

/* Team */
function teamTab(){if(!M.members.length)return EVO('badge','dw_e_team','dw_e_team_s',canE()?BTN('dw_memnew','person_add','dw_m_new'):'');
 return`<p class="t-body-m muted" style="margin-top:0">${t('dw_team_h')}</p><div class="list">${M.members.slice().sort((a,b)=>(b.active-a.active)||a.n.localeCompare(b.n)).map(x=>`<button class="li st" data-act="dw_mem" data-id="${x.id}">${AV(x.n)}<span class="grow"><div class="t-body-l">${esc(x.n)}</div><div class="t-body-m muted">${esc([x.lang,x.ph].filter(Boolean).join(' · ')||'—')}</div><div class="skills">${TAG('neutral',t(x.g==='b'?'dw_brother':'dw_sister'))}${x.guide?TAG('info',t('dw_guide')):''}${x.mentor?TAG('info',t('dw_mentor')):''}${x.active?'':TAG('neutral',t('dw_inactive'))}</div></span>${M.priv&&x.mentor?`<span class="t-label-m muted num">${t('dw_mentees_n',{n:menteeN(x.id)})}</span>`:''}</button>`).join('')}</div>`}

/* Reports */
function reportsTab(){const p=st.rseg;const done=M.visits.filter(v=>v.status==='done'&&inP(vWhen(v),p));const cs=M.camps.filter(c=>c.status==='done'&&inP(c.at,p));
 const conv=cs.reduce((a,c)=>a+c.conv,0),shah=cs.reduce((a,c)=>a+c.shah,0);
 const byKind={};done.forEach(v=>byKind[v.kind]=(byKind[v.kind]||0)+(v.att||0));const maxK=Math.max(1,...Object.values(byKind));
 const byItem={};M.moves.filter(x=>OUT_R.includes(x.reason)&&inP(x.at,p)).forEach(x=>byItem[x.item]=(byItem[x.item]||0)-x.qty);const maxI=Math.max(1,...Object.values(byItem));
 const r=retention();const newCv=M.cv.filter(c=>inP(c.shahada,p)).length;const supported=M.cv.filter(c=>c.touches.some(x=>x.status==='done'&&inP(x.done,p))||inP(c.shahada,p)).length;
 const tile=(v,l,s)=>`<div class="card outlined dw_stat"><div class="t-display num">${v}</div><div class="t-title-s">${esc(l)}</div>${s?`<div class="t-body-s muted">${esc(s)}</div>`:''}</div>`;
 return`<div class="dw_modebar">${SEG(p,['month','year','all'],'dw_rseg','dw_rs_')}</div>
 <div class="dw_stats">${tile(num(visitorsServed(p)),t('dw_rp_visitors'),t('dw_rp_visits_n',{n:done.length}))}${tile(num(conv),t('dw_rp_conv'),t('dw_rp_events_n',{n:cs.length}))}${tile(num(litOut(p)),t('dw_rp_lit'))}
 ${M.priv?tile(num(supported),t('dw_rp_supported'),t('dw_rp_new_n',{n:newCv,s:shah}))+tile(r.of?Math.round(r.n/r.of*100)+'%':'—',t('dw_rp_retained'),t('dw_rp_ret_of',{a:r.n,b:r.of})):''}</div>
 ${M.priv?'':NOTE('lock',esc(t('dw_rp_care_locked')))}
 <div class="dw_cols"><section class="section"><div class="section-h"><h2 class="t-title-m dw_h">${t('dw_rp_by_kind')}</h2></div>${Object.keys(byKind).length?`<div class="list">${Object.entries(byKind).sort((a,b)=>b[1]-a[1]).map(([k,n])=>`<div class="li"><span class="lead sq ter">${ms(VK[k][0])}</span><span class="grow"><div class="t-body-l">${E(VK[k][1])}</div>${bar(n,maxK)}</span><span class="t-label-l num">${num(n)}</span></div>`).join('')}</div>`:`<div class="empty">${t('dw_rp_none')}</div>`}</section>
 <section class="section"><div class="section-h"><h2 class="t-title-m dw_h">${t('dw_rp_by_item')}</h2></div>${Object.keys(byItem).length?`<div class="list">${Object.entries(byItem).sort((a,b)=>b[1]-a[1]).map(([k,n])=>{const i=item(k)||{name:'',kind:'other'};return`<div class="li"><span class="lead sq ter">${ms(IK[i.kind][0])}</span><span class="grow"><div class="t-body-l">${esc(i.name)}</div>${bar(n,maxI)}</span><span class="t-label-l num">${num(n)}</span></div>`}).join('')}</div>`:`<div class="empty">${t('dw_rp_none')}</div>`}</section></div>
 <p class="t-body-s muted">${t('dw_rp_def')}</p>`}

/* ---------- dialogs ---------- */
function confirmDlg(title,body,btn,act,data,cancel){st.redraw=null;openDlg(head(esc(title))+`<div class="dlg-body dw_db"><p class="t-body-l" style="margin:0">${esc(body)}</p></div><div class="dlg-foot"><button class="btn text st" data-act="closeDlg">${esc(cancel||t('dw_keep'))}</button><button class="btn filled st" data-act="${act}" ${dataAttrs(data)}>${esc(btn)}</button></div>`)}

/* Public visit request form: the same insert-only operation the masjid's public link uses */
function reqDlg(e={}){st.redraw=()=>reqDlg(e);const f=st.f;
 openDlg(head(t('dw_req_t'))+`<div class="dlg-body dw_db">${NOTE('public',esc(t('dw_req_note')))}<div class="form" style="margin-top:16px">
 ${sel('kind',t('dw_who'),Object.keys(VK).map(k=>[k,L(VK[k][1])]))}
 ${f.kind==='individual'?'':tf('group',t('dw_group_name'),{err:e.group,help:t('dw_group_h')})}
 ${tf('contact',t('dw_your_name'),{err:e.contact,a:'autocomplete="name"'})}
 <div class="row2">${tf('email',t('dw_email'),{type:'email',err:e.email,a:'autocomplete="email"'})}${tf('ph',t('dw_phone_opt'),{type:'tel',err:e.ph,a:'autocomplete="tel"'})}</div>
 <div class="row2">${tf('date',t('dw_pref_date'),{type:'date',err:e.date,a:`min="${iso(addD(today(),1))}"`})}${tf('time',t('dw_pref_time'),{type:'time',err:e.time})}</div>
 <div class="row2">${tf('size',t('dw_group_size'),{type:'number',err:e.size,a:'min="1" max="500" inputmode="numeric"'})}${sel('age',t('dw_ages'),Object.keys(AGE).map(k=>[k,L(AGE[k])]))}</div>
 ${tf('lang',t('dw_language_opt'),{help:t('dw_language_h')})}
 ${ta('access',t('dw_access_opt'),{help:t('dw_access_h')})}
 ${ta('msg',t('dw_msg_opt'),{help:t('dw_msg_h')})}
 </div></div>${foot(t('dw_send_req'),'dw_reqok')}`)}
function reqDoneDlg(){st.redraw=null;openDlg(head(t('dw_req_sent_t'))+`<div class="dlg-body dw_db" style="text-align:center"><div class="success-ic">${ms('mark_email_read')}</div><div class="t-title-l">${t('dw_req_sent')}</div><p class="t-body-m muted">${t('dw_req_sent_s')}</p></div><div class="dlg-foot"><button class="btn filled st" data-act="closeDlg">${t('dw_done')}</button></div>`)}

function visitDlg(id){const v=visit(id);if(!v)return closeDlg();st.redraw=null;const ed=canE();const w=vWhen(v);
 const acts=ed?{new:`<button class="btn text st" data-act="dw_vstat" data-id="${v.id}" data-v="declined">${t('dw_decline')}</button><button class="btn filled st" data-act="dw_vsched" data-id="${v.id}">${t('dw_schedule')}</button>`,
  scheduled:`<button class="btn text st" data-act="dw_vstat" data-id="${v.id}" data-v="cancelled">${t('dw_cancel_visit')}</button><button class="btn tonal st" data-act="dw_vsched" data-id="${v.id}">${t('dw_reschedule')}</button><button class="btn filled st" data-act="dw_vdone" data-id="${v.id}">${t('dw_mark_done')}</button>`,
  done:v.fuOk&&!v.fuDone?`<button class="btn filled st" data-act="dw_vfu" data-id="${v.id}">${t('dw_followup')}</button>`:'',
  declined:`<button class="btn text st" data-act="dw_vstat" data-id="${v.id}" data-v="new">${t('dw_reopen')}</button>`,cancelled:`<button class="btn text st" data-act="dw_vstat" data-id="${v.id}" data-v="new">${t('dw_reopen')}</button>`}[v.status]:'';
 openDlg(head(esc(vTitle(v)))+`<div class="dlg-body dw_db"><div class="dw_tags" style="margin-bottom:8px">${TAG(vTone[v.status],t('dw_vs_'+v.status))}${TAG('neutral',L(VK[v.kind][1]))}</div>
 ${kv('event',t(v.sched?'dw_scheduled_for':'dw_pref_date'),esc(fFull(w)+' · '+fTime(w)))}
 ${kv('groups',t('dw_group_size'),esc(t('dw_people_n',{n:v.size})+' · '+L(AGE[v.age])+(v.att!=null&&v.status==='done'?' · '+t('dw_attended_n',{n:v.att}):'')))}
 ${v.lang?kv('translate',t('dw_language'),esc(v.lang)):''}${v.host?kv('person',t('dw_host'),esc(mn(v.host))):''}
 ${M.priv?kv('contact_mail',t('dw_contact'),esc([v.contact,v.email,v.ph].filter(Boolean).join(' · ')))+(v.access?kv('accessible',t('dw_access'),esc(v.access)):'')+(v.msg?kv('chat',t('dw_message'),esc(v.msg)):'')+(v.outcome?kv('summarize',t('dw_outcome'),esc(v.outcome)):'')
  +(v.fuDone?kv('mark_chat_read',t('dw_followup'),esc(fDay(v.fuDone)+(v.fuNote?' · '+v.fuNote:''))):v.fuOk&&v.fuOn?kv('schedule',t('dw_followup'),esc(t('dw_due_d',{d:fDay(v.fuOn)}))):'')
  :NOTE('lock',esc(t('dw_contact_locked')))}
 <div class="t-body-s muted dw_mt">${esc(t('dw_received_on',{d:fDay(v.created)}))}</div>${recCards('visit',v.id,(v.group||L(VK[v.kind][1]))+' · '+fDay(w),{title:t('dw_files_visit'),sensitive:true})}</div>
 <div class="dlg-foot">${acts||`<button class="btn filled st" data-act="closeDlg">${t('dw_done')}</button>`}</div>`)}
function schedDlg(id,e={}){const v=visit(id);st.redraw=()=>schedDlg(id,e);const guides=M.members.filter(x=>x.active&&x.guide);
 openDlg(head(t('dw_schedule_t'))+`<div class="dlg-body dw_db"><div class="phone-note"><span class="ms">${VK[v.kind][0]}</span><div><div class="t-title-s">${esc(vTitle(v))}</div><div class="t-body-m muted num">${esc(t('dw_people_n',{n:v.size}))} · ${esc(t('dw_asked_for',{d:fFull(v.pref)+' · '+fTime(v.pref)}))}</div></div></div>
 ${guides.length?'':NOTE('info',esc(t('dw_no_guides')),'dw_warn')}
 <div class="form" style="margin-top:16px"><div class="row2">${tf('date',t('dw_date'),{type:'date',err:e.date})}${tf('time',t('dw_time'),{type:'time',err:e.time})}</div>
 ${sel('host',t('dw_host'),mOpts(guides,t('dw_choose')),e.host)}</div>
 ${NOTE('info',esc(t('dw_confirm_manual',{c:[v.contact,v.email,v.ph].filter(Boolean).join(' · ')})))}</div>${foot(t('dw_schedule'),'dw_vschedok',{id})}`)}
function doneDlg(id,e={}){const v=visit(id);st.redraw=()=>doneDlg(id,e);
 openDlg(head(t('dw_done_t'))+`<div class="dlg-body dw_db"><div class="t-title-s" style="margin-bottom:12px">${esc(vTitle(v))}</div><div class="form">
 ${tf('att',t('dw_attended'),{type:'number',err:e.att,a:'min="0" max="1000" inputmode="numeric"'})}${ta('outcome',t('dw_outcome_opt'),{help:t('dw_outcome_h')})}
 ${sw('fuOk',t('dw_fu_ok'),t('dw_fu_ok_h'))}${st.f.fuOk?tf('fuOn',t('dw_fu_on'),{type:'date',err:e.fuOn}):''}</div></div>${foot(t('dw_save'),'dw_vdoneok',{id})}`)}
function fuDlg(id,e={}){const v=visit(id);st.redraw=()=>fuDlg(id,e);
 openDlg(head(t('dw_followup'))+`<div class="dlg-body dw_db"><div class="t-title-s">${esc(vTitle(v))}</div><div class="t-body-m muted" style="margin-bottom:12px">${esc([v.contact,v.email,v.ph].filter(Boolean).join(' · '))}</div>
 ${NOTE('info',esc(t('dw_not_connected')))}<div class="form" style="margin-top:16px">${ta('note',t('dw_fu_note'),{err:e.note,help:t('dw_fu_note_h')})}</div></div>${foot(t('dw_save'),'dw_vfuok',{id})}`)}

/* New Muslim record */
function cvDlg(id,e={}){st.redraw=()=>cvDlg(id,e);const f=st.f;
 openDlg(head(t(id?'dw_cv_edit':'dw_cv_new'))+`<div class="dlg-body dw_db">${id?'':NOTE('lock',esc(t('dw_cv_intro')))}<div class="form" style="margin-top:${id?0:16}px">
 ${tf('name',t('dw_full_name'),{err:e.name,a:'data-autofocus autocomplete="off"'})}${tf('pn',t('dw_pref_name_opt'),{help:t('dw_pref_name_h')})}
 ${segF('g',[['b',t('dw_brother')],['s',t('dw_sister')]],t('dw_gender'))}${e.g?`<div class="t-body-s dw_errt">${esc(e.g)}</div>`:''}${id&&f.g!==f.g0?NOTE('info',esc(t('dw_gender_change'))):''}
 ${tf('sh',t('dw_shahada_date'),{type:'date',err:e.sh,a:`max="${iso(today())}"`})}
 <div class="row2">${tf('w1',t('dw_witness1'))}${tf('w2',t('dw_witness2'))}</div><div class="t-body-s muted">${t('dw_witness_h')}</div>
 <div class="row2">${tf('ph',t('dw_phone_opt'),{type:'tel',err:e.ph})}${tf('email',t('dw_email_opt'),{type:'email',err:e.email})}</div>
 ${sel('pref',t('dw_contact_pref'),PREF.map(k=>[k,t('dw_pref_'+k)]))}
 ${segF('priv',PRIV.map(k=>[k,t('dw_priv_'+k)]),t('dw_privacy'))}<div class="t-body-s muted">${esc(t('dw_priv_'+(f.priv||'open')+'_h'))}</div>
 ${sel('src',t('dw_source'),SRC.map(k=>[k,t('dw_src_'+k)]))}
 ${ta('notes',t('dw_notes_opt'),{help:t('dw_notes_h')})}
 ${id?'':`<div class="dw_consent ${e.consent?'err':''}"><button type="button" class="check-row st" data-act="dw_fsw" data-g="consent" role="checkbox" aria-checked="${!!f.consent}"><span class="cb ${f.consent?'on':''}">${f.consent?ms('check'):''}</span><span class="t-body-m">${t('dw_consent_ok')}</span></button>${e.consent?`<div class="t-body-s dw_errt">${esc(e.consent)}</div>`:''}</div>`}
 </div></div>${foot(t(id?'dw_save':'dw_cv_save'),'dw_cvok',{id:id||''})}`)}
function statusDlg(id){const c=cv(id);st.redraw=()=>statusDlg(id);
 openDlg(head(t('dw_change_status'))+`<div class="dlg-body dw_db"><div class="form">${segF('cst',CST.map(k=>[k,t('dw_cs_'+k)]))}<div class="t-body-s muted">${esc(t('dw_cs_'+(st.f.cst||c.status)+'_h'))}</div></div></div>${foot(t('dw_save'),'dw_cvstatusok',{id})}`)}
function matchDlg(id){const c=cv(id);st.redraw=null;const g=c.g;
 const cand=M.members.filter(x=>x.active&&x.mentor&&x.g===g&&x.id!==c.mentor).map(x=>({x,n:menteeN(x.id)})).sort((a,b)=>a.n-b.n||a.x.n.localeCompare(b.x.n));
 openDlg(head(t('dw_match_mentor'))+`<div class="dlg-body dw_db">${NOTE('wc',esc(t(g==='b'?'dw_match_rule_b':'dw_match_rule_s')))}
 <div class="list" style="margin-top:12px">${cand.map(({x,n})=>`<div class="li dw_mrow">${AV(x.n)}<span class="grow"><div class="t-body-l">${esc(x.n)}</div><div class="t-body-m muted">${esc([x.lang,t('dw_mentees_n',{n})].filter(Boolean).join(' · '))}</div></span><span class="dw_act"><button class="btn tonal st" data-act="dw_matchok" data-id="${c.id}" data-v="${x.id}">${t('dw_match')}</button></span></div>`).join('')||`<div class="empty">${esc(t(g==='b'?'dw_no_mentor_b':'dw_no_mentor_s2'))}</div>`}</div></div>
 <div class="dlg-foot"><button class="btn filled st" data-act="closeDlg">${t('dw_done')}</button></div>`)}
function touchDlg(id,e={}){const x=M.touches.find(y=>y.id===id);if(!x)return closeDlg();const c=cv(x.cv);st.redraw=()=>touchDlg(id,e);
 openDlg(head(esc(L(STEPS[x.step])))+`<div class="dlg-body dw_db"><div class="t-title-s">${esc(cvName(c))}</div><div class="t-body-m muted" style="margin-bottom:12px">${esc(t('dw_pref_is',{p:t('dw_pref_'+c.pref)}))}${c.priv!=='open'?' · '+esc(t('dw_priv_'+c.priv)):''}</div>
 ${x.note?NOTE('sticky_note_2',esc(x.note)):''}<div class="form" style="margin-top:12px">${segF('method',['call','text','meet','visit','email'].map(k=>[k,t('dw_m_'+k)]),t('dw_how_reached'))}${e.method?`<div class="t-body-s dw_errt">${esc(e.method)}</div>`:''}
 ${segF('conn',['yes','unsure','no'].map(k=>[k,t('dw_conn_'+k)]),t('dw_connected_q'))}
 ${ta('note',t('dw_notes_opt'),{help:t('dw_touch_h')})}</div></div>${foot(t('dw_save'),'dw_touchok',{id},`<button class="btn text st" data-act="dw_touchskip" data-id="${id}">${t('dw_skip')}</button>`)}`)}
function addTouchDlg(id,e={}){st.redraw=()=>addTouchDlg(id,e);
 openDlg(head(t('dw_add_touch'))+`<div class="dlg-body dw_db"><div class="form">${tf('due',t('dw_due_on'),{type:'date',err:e.due})}${ta('note',t('dw_purpose_opt'))}</div></div>${foot(t('dw_save'),'dw_addtouchok',{id})}`)}
function classDlg(id){const c=cv(id);st.redraw=()=>classDlg(id);
 openDlg(head(t('dw_update_class'))+`<div class="dlg-body dw_db"><div class="form">${sw('enr',t('dw_enrolled'),t('dw_enrolled_h'))}${st.f.enr?tf('cls',t('dw_class_start'),{type:'date'}):''}
 ${st.f.enr?chipSet('les',Object.keys(LESSONS).map(k=>[k,L(LESSONS[k])]),t('dw_lessons_done')):''}</div></div>${foot(t('dw_save'),'dw_classok',{id})}`)}
function needsDlg(id){st.redraw=()=>needsDlg(id);const f=st.f;
 openDlg(head(t('dw_update_needs'))+`<div class="dlg-body dw_db"><div class="form">${chipSet('needs',Object.keys(NEEDS).map(k=>[k,L(NEEDS[k])]),t('dw_needs_has'))}
 ${(f.needs||[]).length?chipSet('met',(f.needs||[]).map(k=>[k,L(NEEDS[k])]),t('dw_needs_met')):''}${NOTE('info',esc(t('dw_needs_h')))}</div></div>${foot(t('dw_save'),'dw_needsok',{id})}`)}
function certDlg(id,e={}){const c=cv(id);st.redraw=()=>certDlg(id,e);
 openDlg(head(t('dw_certificate'))+`<div class="dlg-body dw_db"><div class="dw_cert"><div class="t-title-m">${t('dw_cert_title_en')} · <span dir="rtl">${t('dw_cert_title_ar')}</span></div><p class="t-body-m">${esc(certText(c,'en'))}</p><p class="t-body-m" dir="rtl" lang="ar">${esc(certText(c,'ar'))}</p></div>
 ${c.certAt?NOTE('workspace_premium',esc(t('dw_cert_issued',{n:c.certNo,d:fDay(c.certAt)}))):`<div class="form" style="margin-top:16px">${tf('cert',t('dw_cert_no'),{err:e.cert,help:t('dw_cert_no_h')})}</div>`}
 ${NOTE('info',esc(t('dw_cert_witness_note')))}</div>
 <div class="dlg-foot"><button class="btn text st" data-act="closeDlg">${t('dw_cancel')}</button><button class="btn tonal has-icon st" data-act="dw_certprint" data-id="${id}">${ms('print')}${t('dw_print')}</button>${c.certAt?'':`<button class="btn filled st" data-act="dw_certok" data-id="${id}">${t('dw_mark_issued')}</button>`}</div>`)}
const org=()=>MH.org||{};
const orgName=l=>l==='ar'&&org().nameAr?org().nameAr:(org().name||'');
const dIn=(d,l)=>new Intl.DateTimeFormat(l==='ar'?'ar':'en-US',{day:'numeric',month:'long',year:'numeric'}).format(d);
function certText(c,l){const n=c.name+(c.pn&&c.pn!==c.name?` (${c.pn})`:'');
 return l==='ar'?`نشهد بأنّ ${n} نطق بالشهادتين: «أشهد أن لا إله إلا الله، وأشهد أن محمدًا رسول الله»، في ${orgName('ar')} بتاريخ ${dIn(c.shahada,'ar')}.`
  :`This is to certify that ${n} declared the testimony of faith (shahada), “I bear witness that there is no god but Allah, and I bear witness that Muhammad is the Messenger of Allah,” at ${orgName('en')} on ${dIn(c.shahada,'en')}.`}
function certHtml(c,no){const w=[c.w1,c.w2].filter(Boolean);const e=esc;
 return`<!doctype html><html><head><meta charset="utf-8"><title>${e(t('dw_cert_title_en'))}</title><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;700&display=swap"><style>@page{size:letter landscape;margin:16mm}body{font-family:Cairo,sans-serif;color:#1f1f1f;margin:0}.b{border:3px double #0B57D0;border-radius:12px;padding:28px 36px;min-height:150mm;display:flex;flex-direction:column;gap:14px}.h{display:flex;justify-content:space-between;align-items:baseline;gap:24px}.h h1{margin:0;font-size:28px;color:#0B57D0}.ar{direction:rtl;text-align:right}p{font-size:16px;line-height:1.7;margin:0}.org{font-size:14px;color:#444}.sig{margin-top:auto;display:grid;grid-template-columns:repeat(3,1fr);gap:24px;font-size:13px}.sig div{border-top:1px solid #444;padding-top:6px}.no{font-size:12px;color:#444}</style></head>
 <body onload="setTimeout(function(){window.print()},400)"><div class="b"><div class="h"><h1>${e(t('dw_cert_title_en'))}</h1><h1 class="ar">${e(t('dw_cert_title_ar'))}</h1></div><div class="h org"><span>${e(orgName('en'))}</span><span class="ar">${e(orgName('ar'))}</span></div>
 <p>${e(certText(c,'en'))}</p><p class="ar" lang="ar">${e(certText(c,'ar'))}</p>
 <div class="sig">${[0,1].map(i=>`<div>${e(t('dw_cert_witness_en'))} / <span class="ar">${e(t('dw_cert_witness_ar'))}</span><br>${e(w[i]||'')}</div>`).join('')}<div>${e(t('dw_cert_sign_en'))} / <span class="ar">${e(t('dw_cert_sign_ar'))}</span></div></div>
 <div class="no">${e(t('dw_cert_no_en'))} / ${e(t('dw_cert_no_ar'))}: ${e(no||'—')}</div></div></body></html>`}

/* Outreach event, literature, partners, team */
function campDlg(id,e={}){const c=camp(id);st.redraw=()=>campDlg(id,e);const ed=canE();
 if(!ed&&c){openDlg(head(esc(c.name))+`<div class="dlg-body dw_db">${kv(CK[c.kind][0],t('dw_kind'),E(CK[c.kind][1]))}${kv('event',t('dw_date'),esc(fFull(c.at)+' · '+fTime(c.at)))}${c.loc?kv('location_on',t('dw_where'),esc(c.loc)):''}${c.lead?kv('person',t('dw_lead'),esc(mn(c.lead))):''}${c.notes?kv('notes',t('dw_notes'),esc(c.notes)):''}
  ${c.status==='done'?`<div class="mini-stats"><div><b class="num">${num(c.conv)}</b><span>${t('dw_conversations')}</span></div><div><b class="num">${num(c.cont)}</b><span>${t('dw_contacts')}</span></div><div><b class="num">${num(c.shah)}</b><span>${t('dw_shahadas')}</span></div></div>`:''}</div><div class="dlg-foot"><button class="btn filled st" data-act="closeDlg">${t('dw_done')}</button></div>`);return}
 const results=id&&(st.f.status==='done'||c.at<new Date());
 openDlg(head(t(id?'dw_c_edit':'dw_c_new'))+`<div class="dlg-body dw_db"><div class="form">${tf('name',t('dw_c_name'),{err:e.name,help:t('dw_c_name_h'),a:'data-autofocus'})}
 ${sel('kind',t('dw_kind'),Object.keys(CK).map(k=>[k,L(CK[k][1])]))}
 <div class="row2">${tf('date',t('dw_date'),{type:'date',err:e.date})}${tf('time',t('dw_time'),{type:'time',err:e.time})}</div>
 ${tf('loc',t('dw_where_opt'))}${M.members.length?sel('lead',t('dw_lead'),mOpts(M.members.filter(x=>x.active||x.id===st.f.lead),t('dw_none_yet'))):''}${ta('notes',t('dw_notes_opt'))}
 ${id?segF('status',['planned','done','cancelled'].map(k=>[k,t('dw_os_'+k)]),t('dw_status')):''}
 ${results?`<div><div class="t-title-s">${t('dw_results')}</div><div class="t-body-s muted">${t('dw_results_h')}</div></div><div class="dw_three">${tf('conv',t('dw_conversations'),{type:'number',err:e.conv,a:'min="0" inputmode="numeric"'})}${tf('cont',t('dw_contacts'),{type:'number',err:e.cont,a:'min="0" inputmode="numeric"'})}${tf('shah',t('dw_shahadas'),{type:'number',err:e.shah,a:'min="0" inputmode="numeric"'})}</div>`:''}
 </div></div>${foot(t(id?'dw_save':'dw_create'),'dw_campok',{id:id||''})}`)}
function itemDlg(id,e={}){const i=item(id);st.redraw=()=>itemDlg(id,e);
 if(!canE()){openDlg(head(esc(i.name))+`<div class="dlg-body dw_db">${kv(IK[i.kind][0],t('dw_kind'),E(IK[i.kind][1]))}${i.lang?kv('translate',t('dw_language'),esc(i.lang)):''}${kv('inventory_2',t('dw_on_hand'),esc(num(i.onHand)))}${kv('warning',t('dw_low_at'),esc(num(i.low)))}</div><div class="dlg-foot"><button class="btn filled st" data-act="closeDlg">${t('dw_done')}</button></div>`);return}
 openDlg(head(t(id?'dw_i_edit':'dw_i_new'))+`<div class="dlg-body dw_db"><div class="form">${tf('name',t('dw_i_name'),{err:e.name,help:t('dw_i_name_h'),a:'data-autofocus'})}
 <div class="row2">${sel('kind',t('dw_kind'),Object.keys(IK).map(k=>[k,L(IK[k][1])]))}${tf('lang',t('dw_language_opt'))}</div>
 <div class="row2">${id?'':tf('qty',t('dw_start_qty'),{type:'number',err:e.qty,a:'min="0" inputmode="numeric"'})}${tf('low',t('dw_low_at'),{type:'number',err:e.low,help:t('dw_low_h'),a:'min="0" inputmode="numeric"'})}</div>
 ${id?sw('active',t('dw_active'),t('dw_item_active_h')):''}</div></div>${foot(t(id?'dw_save':'dw_create'),'dw_itemok',{id:id||''})}`)}
function moveDlg(id,dir,e={}){const i=item(id);st.redraw=()=>moveDlg(id,dir,e);const out=dir==='out';
 const reasons=out?['distributed','given','adjusted']:['received','adjusted'];
 openDlg(head(t(out?'dw_stock_out':'dw_stock_in'))+`<div class="dlg-body dw_db"><div class="phone-note">${ms(IK[i.kind][0])}<div><div class="t-title-s">${esc(i.name)}</div><div class="t-body-m muted num">${esc(t('dw_on_hand_n',{n:num(i.onHand)}))}</div></div></div><div class="form" style="margin-top:16px">
 <div class="row2">${tf('qty',t('dw_quantity'),{type:'number',err:e.qty,a:'min="1" inputmode="numeric" data-autofocus'})}${tf('date',t('dw_date'),{type:'date',err:e.date,a:`max="${iso(today())}"`})}</div>
 ${segF('reason',reasons.map(k=>[k,t('dw_r_'+k)]),t('dw_reason'))}
 ${out&&M.camps.length?sel('camp',t('dw_at_event_opt'),[['',t('dw_none_yet')],...M.camps.slice(0,30).map(c=>[c.id,c.name+' · '+fDay(c.at)])]):''}
 ${tf('note',t('dw_notes_opt'))}</div></div>${foot(t('dw_save'),'dw_moveok',{id,dir})}`)}
function partnerDlg(id){const p=partner(id);if(!p)return closeDlg();st.redraw=null;const log=M.pcs.filter(c=>c.partner===id);const ed=canE();
 openDlg(head(esc(p.name))+`<div class="dlg-body dw_db"><div class="dw_tags" style="margin-bottom:8px">${TAG('neutral',L(PK[p.kind][1]))}${p.status==='inactive'?TAG('neutral',t('dw_inactive')):''}</div>
 ${kv('person',t('dw_contact_person'),esc(p.contact||'—'))}${kv('call',t('dw_phone'),esc(p.ph||'—'))}${kv('mail',t('dw_email'),esc(p.email||'—'))}${p.web?kv('language',t('dw_website'),esc(p.web)):''}${p.city?kv('location_on',t('dw_city'),esc(p.city)):''}${p.notes?kv('notes',t('dw_notes'),esc(p.notes)):''}
 <div class="section-h dw_mt2"><h3 class="t-title-s dw_h">${t('dw_contact_log')}</h3></div>
 <div class="list">${log.map(c=>`<div class="li"><span class="lead sq lo">${ms('history')}</span><span class="grow"><div class="t-body-l">${esc(c.summary)}</div><div class="t-body-m muted num">${esc([L(PM[c.method]),fDay(c.at),c.next?t('dw_next_x',{s:c.next})+(c.nextAt?' · '+fDay(c.nextAt):''):''].filter(Boolean).join(' · '))}</div></span>${c.next?TAG(c.nextDone?'ok':'warn',t(c.nextDone?'dw_done_tag':'dw_open_tag')):''}</div>`).join('')||`<div class="empty">${t('dw_never_contacted')}</div>`}</div>${recCards('partner',id,p.name,{title:t('dw_files_partner')})}</div>
 <div class="dlg-foot">${ed?`<button class="btn text st" data-act="dw_partedit" data-id="${id}">${t('dw_edit')}</button><button class="btn filled has-icon st" data-act="dw_log" data-id="${id}">${ms('add_comment')}${t('dw_log_contact')}</button>`:`<button class="btn filled st" data-act="closeDlg">${t('dw_done')}</button>`}</div>`)}
function partEditDlg(id,e={}){st.redraw=()=>partEditDlg(id,e);
 openDlg(head(t(id?'dw_p_edit':'dw_p_new'))+`<div class="dlg-body dw_db"><div class="form">${tf('name',t('dw_p_name'),{err:e.name,a:'data-autofocus'})}${sel('kind',t('dw_kind'),Object.keys(PK).map(k=>[k,L(PK[k][1])]))}
 ${tf('contact',t('dw_contact_person_opt'))}<div class="row2">${tf('ph',t('dw_phone_opt'),{type:'tel',err:e.ph})}${tf('email',t('dw_email_opt'),{type:'email',err:e.email})}</div>
 <div class="row2">${tf('web',t('dw_website_opt'))}${tf('city',t('dw_city_opt'))}</div>${ta('notes',t('dw_notes_opt'))}${id?sw('active',t('dw_active'),t('dw_partner_active_h')):''}</div></div>${foot(t(id?'dw_save':'dw_create'),'dw_partok',{id:id||''})}`)}
function logDlg(id,e={}){st.redraw=()=>logDlg(id,e);const p=partner(id);
 openDlg(head(t('dw_log_contact'))+`<div class="dlg-body dw_db"><div class="t-title-s" style="margin-bottom:12px">${esc(p.name)}</div><div class="form">
 <div class="row2">${tf('date',t('dw_date'),{type:'date',err:e.date,a:`max="${iso(today())}"`})}${sel('method',t('dw_how'),Object.keys(PM).map(k=>[k,L(PM[k])]))}</div>
 ${ta('summary',t('dw_summary'),{err:e.summary,help:t('dw_summary_h')})}<div class="row2">${tf('next',t('dw_next_opt'))}${tf('nextAt',t('dw_next_on'),{type:'date',err:e.nextAt})}</div></div></div>${foot(t('dw_save'),'dw_logok',{id})}`)}
function memDlg(id,e={}){st.redraw=()=>memDlg(id,e);
 openDlg(head(t(id?'dw_m_edit':'dw_m_new'))+`<div class="dlg-body dw_db"><div class="form">${tf('name',t('dw_full_name'),{err:e.name,a:'data-autofocus'})}
 ${segF('g',[['b',t('dw_brother')],['s',t('dw_sister')]],t('dw_gender'))}${e.g?`<div class="t-body-s dw_errt">${esc(e.g)}</div>`:''}
 <div class="row2">${tf('ph',t('dw_phone_opt'),{type:'tel',err:e.ph})}${tf('email',t('dw_email_opt'),{type:'email',err:e.email})}</div>${tf('lang',t('dw_languages_opt'),{help:t('dw_languages_h')})}
 ${chipSet('roles',[['guide',t('dw_guide_role')],['mentor',t('dw_mentor_role')]],t('dw_roles'),e.roles)}${id?sw('active',t('dw_active'),t('dw_mem_active_h')):''}</div></div>${foot(t(id?'dw_save':'dw_add'),'dw_memok',{id:id||''})}`)}
function memView(id){const x=mem(id);st.redraw=null;const ms_=M.priv?M.cv.filter(c=>c.mentor===id):[];const vs=M.visits.filter(v=>v.host===id&&v.status==='scheduled');
 openDlg(head(esc(x.n))+`<div class="dlg-body dw_db"><div class="dw_tags" style="margin-bottom:8px">${TAG('neutral',t(x.g==='b'?'dw_brother':'dw_sister'))}${x.guide?TAG('info',t('dw_guide')):''}${x.mentor?TAG('info',t('dw_mentor')):''}${x.active?'':TAG('neutral',t('dw_inactive'))}</div>
 ${kv('call',t('dw_phone'),esc(x.ph||'—'))}${kv('mail',t('dw_email'),esc(x.email||'—'))}${kv('translate',t('dw_languages'),esc(x.lang||'—'))}
 ${vs.length?kv('tour',t('dw_upcoming_tours'),esc(vs.map(v=>vTitle(v)+' · '+fDay(vWhen(v))).join(' · '))):''}
 ${M.priv&&x.mentor?kv('volunteer_activism',t('dw_mentees'),esc(ms_.map(cvName).join(' · ')||t('dw_none_yet'))):''}</div>
 <div class="dlg-foot">${canE()?`<button class="btn filled st" data-act="dw_memedit" data-id="${id}">${t('dw_edit')}</button>`:`<button class="btn filled st" data-act="closeDlg">${t('dw_done')}</button>`}</div>`)}

/* ---------- guided flows (MH.wizard) ----------
   New Muslim intake follows the order convert-care programs use (ICNA WhyIslam / New Muslim Care, the Embrace and
   GainPeace mentoring guides): ask consent first, record the shahada, agree privacy and contact, match a same-gender
   mentor, then set the follow-up plan. Book a visit follows tour-booking flows (who, group, time and guide, review).
   Plan an outreach event and Record results follow event-kit check-out and check-in (plan what to take, then
   reconcile what was given). */
const WF_=(id,lbl,o={})=>MH.field({id:'dw_w_'+id,label:lbl,...o});
const wv=id=>MH.val('dw_w_'+id);
const wErr=e=>e?`<div class="t-body-s dw_errt" role="alert">${esc(e)}</div>`:'';
const segW=(g,items,lbl,v,err)=>`<div><div class="t-label-l dw_flbl">${esc(lbl)}</div><div class="seg full" role="radiogroup" aria-label="${esc(lbl)}">${items.map(([k,l])=>`<button type="button" class="st ${v[g]===k?'on':''}" role="radio" aria-checked="${v[g]===k}" data-act="dw_wseg" data-g="${g}" data-k="${k}">${v[g]===k?ms('check'):''}${esc(l)}</button>`).join('')}</div>${wErr(err)}</div>`;
const chipW=(g,items,lbl,v)=>`<div><div class="t-label-l dw_flbl">${esc(lbl)}</div><div class="chips dw_wrap">${items.map(([k,l])=>{const on=(v[g]||[]).includes(k);return`<button type="button" class="chip st ${on?'on':''}" data-act="dw_wtog" data-g="${g}" data-k="${k}" aria-pressed="${on}">${on?ms('check'):''}${esc(l)}</button>`}).join('')}</div></div>`;
const swW=(g,lbl,sub,v)=>`<div class="switch-row"><div><div class="t-body-l">${esc(lbl)}</div>${sub?`<div class="t-body-s muted">${esc(sub)}</div>`:''}</div><button type="button" class="switch ${v[g]?'on':''}" role="switch" aria-checked="${!!v[g]}" data-act="dw_wsw" data-g="${g}" aria-label="${esc(lbl)}"></button></div>`;
const openW=w=>{W_=w;w.open();return w};
const guidesByLoad=()=>M.members.filter(x=>x.active&&x.guide).map(x=>({x,n:M.visits.filter(y=>y.host===x.id&&y.status==='scheduled'&&y.sched>=today()).length})).sort((a,b)=>a.n-b.n||a.x.n.localeCompare(b.x.n));
const planDates=sh=>CADENCE.map(([k,fn])=>({k,d:fn(sh)}));

/* 1. New Muslim intake */
function intakeWizard(){const sid=st.last.src||'visit';
 return MH.wizard({id:'dawah.intake',title:t('dw_cv_new'),finishLabel:t('dw_cv_save'),
  initial:{consent:false,name:'',pn:'',g:'',sh:iso(today()),w1:'',w2:'',src:sid,priv:'discreet',pref:'any',ph:'',email:'',notes:'',mentor:'',needs:[],cls:false,clsAt:iso(today()),skipPast:true},
  steps:[
   {id:'consent',title:t('dw_wz_consent'),sub:t('dw_cv_intro'),
    render:(v,e)=>`${NOTE('lock',esc(t('dw_wz_consent_h')))}<div class="dw_consent ${e.consent?'err':''}"><button type="button" class="check-row st" data-act="dw_wsw" data-g="consent" role="checkbox" aria-checked="${!!v.consent}" data-autofocus><span class="cb ${v.consent?'on':''}">${v.consent?ms('check'):''}</span><span class="t-body-m">${t('dw_consent_ok')}</span></button>${wErr(e.consent)}</div>`,
    validate:v=>v.consent?null:{consent:t('dw_e_consent')},
    summary:v=>[[t('dw_consent'),esc(t('dw_wz_consent_yes'))],[t('dw_wz_consent_note'),esc(t('dw_wz_consent_note_v'))]]},
   {id:'record',title:t('dw_sec_record'),
    render:(v,e)=>WF_('name',t('dw_full_name'),{value:v.name,err:e.name,autofocus:true,attrs:'autocomplete="off" maxlength="100"'})+
     WF_('pn',t('dw_pref_name_opt'),{value:v.pn,help:t('dw_pref_name_h'),attrs:'maxlength="100"'})+
     segW('g',[['b',t('dw_brother')],['s',t('dw_sister')]],t('dw_gender'),v,e.g)+
     WF_('sh',t('dw_shahada_date'),{kind:'date',value:v.sh,err:e.sh,attrs:`max="${iso(today())}"`})+
     `<div class="row2">${WF_('w1',t('dw_witness1'),{value:v.w1,attrs:'maxlength="100"'})}${WF_('w2',t('dw_witness2'),{value:v.w2,attrs:'maxlength="100"'})}</div><div class="t-body-s muted">${t('dw_witness_h')}</div>`+
     WF_('src',t('dw_source'),{kind:'select',value:v.src,options:SRC.map(k=>[k,t('dw_src_'+k)])}),
    read:()=>({name:wv('name'),pn:wv('pn'),sh:wv('sh'),w1:wv('w1'),w2:wv('w2'),src:wv('src')}),
    validate:v=>{const e={};const sh=pISO(v.sh);if((v.name||'').length<2)e.name=t('dw_e_name');if(!['b','s'].includes(v.g))e.g=t('dw_e_gender');if(!sh)e.sh=t('dw_e_date');else if(sh>new Date(+today()+DAYMS))e.sh=t('dw_e_past');return e},
    summary:v=>[[t('dw_full_name'),esc(v.name)+(v.pn?' · '+esc(v.pn):'')],[t('dw_gender'),esc(t(v.g==='b'?'dw_brother':v.g==='s'?'dw_sister':'dw_none_yet'))],[t('dw_shahada_date'),esc(pISO(v.sh)?fFull(pISO(v.sh)):'')],[t('dw_witnesses'),esc([v.w1,v.w2].filter(Boolean).join(' · '))],[t('dw_source'),esc(t('dw_src_'+v.src))]]},
   {id:'privacy',title:t('dw_wz_privacy'),sub:t('dw_wz_privacy_s'),
    render:(v,e)=>segW('priv',PRIV.map(k=>[k,t('dw_priv_'+k)]),t('dw_privacy'),v)+`<div class="t-body-s muted">${esc(t('dw_priv_'+v.priv+'_h'))}</div>`+
     WF_('pref',t('dw_contact_pref'),{kind:'select',value:v.pref,err:e.pref,options:PREF.map(k=>[k,t('dw_pref_'+k)]),help:v.priv==='private'?t('dw_wz_pref_private'):''})+
     `<div class="row2">${WF_('ph',t('dw_phone_opt'),{kind:'tel',value:v.ph,err:e.ph,attrs:'autocomplete="off"'})}${WF_('email',t('dw_email_opt'),{kind:'email',value:v.email,err:e.email,attrs:'autocomplete="off"'})}</div>`+
     WF_('notes',t('dw_notes_opt'),{kind:'textarea',value:v.notes,help:t('dw_notes_h'),attrs:'maxlength="2000"'}),
    read:()=>({pref:wv('pref'),ph:wv('ph'),email:wv('email'),notes:wv('notes')}),
    validate:v=>{const e={};if(v.priv==='private'&&v.pref==='any')e.pref=t('dw_e_pref_private');if(v.email&&!emailOk(v.email))e.email=t('dw_e_email');if(!phoneOk(v.ph))e.ph=t('dw_e_phone');
     if(v.pref==='text'||v.pref==='call'){if(!v.ph)e.ph=t('dw_e_need_phone')}if(v.pref==='email'&&!v.email)e.email=t('dw_e_need_email');return e},
    summary:v=>[[t('dw_privacy'),esc(t('dw_priv_'+v.priv))],[t('dw_contact_pref'),esc(t('dw_pref_'+v.pref))],[t('dw_contact'),esc([v.ph,v.email].filter(Boolean).join(' · '))],[t('dw_notes'),esc(v.notes)]]},
   {id:'mentor',title:t('dw_sec_mentor'),sub:t('dw_wz_mentor_s'),
    render:(v,e)=>{const cand=M.members.filter(x=>x.active&&x.mentor&&x.g===v.g).map(x=>({x,n:menteeN(x.id)})).sort((a,b)=>a.n-b.n||a.x.n.localeCompare(b.x.n));
     const opt=(id,title,sub,av)=>`<button type="button" class="li st dw_pick ${v.mentor===id?'on':''}" role="radio" aria-checked="${v.mentor===id}" data-act="dw_wpick" data-k="${id}">${av}<span class="grow"><div class="t-body-l">${esc(title)}</div><div class="t-body-m muted">${esc(sub)}</div></span>${v.mentor===id?ms('check_circle','fill dw_pickic'):''}</button>`;
     return NOTE('wc',esc(t(v.g==='b'?'dw_match_rule_b':'dw_match_rule_s')))+`<div class="list" role="radiogroup" aria-label="${esc(t('dw_sec_mentor'))}">${cand.map(({x,n})=>opt(x.id,x.n,[x.lang,t('dw_mentees_n',{n})].filter(Boolean).join(' · '),AV(x.n))).join('')}${opt('',t('dw_wz_later'),cand.length?t('dw_wz_later_s'):t(v.g==='b'?'dw_no_mentor_b':'dw_no_mentor_s2'),`<span class="lead sq lo">${ms('schedule')}</span>`)}</div>${wErr(e.mentor)}`},
    validate:v=>{if(!v.mentor)return null;const x=mem(v.mentor);return x&&x.g===v.g&&x.active&&x.mentor?null:{mentor:t('dw_e_mentor')}},
    summary:v=>[[t('dw_wz_matched'),esc(v.mentor?mn(v.mentor):t('dw_wz_later'))]]},
   {id:'plan',title:t('dw_sec_follow'),sub:t('dw_follow_h'),
    render:(v,e)=>{const sh=pISO(v.sh)||today();const ds=planDates(sh);const past=ds.filter(x=>x.d<today()).length;
     return`<div class="list dw_plan">${ds.map(x=>{const p=x.d<today();return`<div class="li dw_flat">${DB(x.d)}<span class="grow"><div class="t-body-l">${E(STEPS[x.k])}</div><div class="t-body-m muted">${esc(p?(v.skipPast?t('dw_wz_will_skip'):t('dw_overdue')):v.mentor?t('dw_mentor_x',{n:mn(v.mentor)}):t('dw_no_mentor'))}</div></span></div>`}).join('')}</div>`+
      (past?swW('skipPast',t('dw_wz_skip_past',{n:past}),t('dw_wz_skip_past_h'),v):'')+
      chipW('needs',Object.keys(NEEDS).map(k=>[k,L(NEEDS[k])]),t('dw_needs_has'),v)+
      swW('cls',t('dw_enrolled'),t('dw_enrolled_h'),v)+(v.cls?WF_('clsAt',t('dw_class_start'),{kind:'date',value:v.clsAt,err:e.clsAt}):'')},
    read:v=>({clsAt:v.cls?(wv('clsAt')??v.clsAt):v.clsAt}),
    validate:v=>v.cls&&!pISO(v.clsAt)?{clsAt:t('dw_e_date')}:null,
    summary:v=>{const sh=pISO(v.sh)||today();const ds=planDates(sh);const nx=ds.find(x=>x.d>=today());const past=ds.filter(x=>x.d<today()).length;
     return[[t('dw_wz_checkins'),esc(t('dw_wz_checkins_n',{n:5-(v.skipPast?past:0)})+(nx?' · '+t('dw_wz_next',{d:fFull(nx.d)}):''))],[t('dw_needs_has'),esc((v.needs||[]).map(k=>L(NEEDS[k])).join(' · '))],[t('dw_sec_class'),esc(v.cls?t('dw_wz_class_from',{d:fFull(pISO(v.clsAt)||today())}):t('dw_class_not'))]]}}],
  review:{render:v=>v.priv!=='open'?NOTE('lock',`<b>${esc(t('dw_priv_'+v.priv))}.</b> ${esc(t('dw_priv_'+v.priv+'_h'))}`,'dw_warn'):''},
  onFinish:async(v,btn)=>{const sh=pISO(v.sh);const ds=planDates(sh);const vars={name:v.name,preferredName:v.pn||'',gender:v.g,email:v.email||'',phone:v.ph||'',contactPref:v.pref,privacy:v.priv,consent:true,shahadaAt:sh.toISOString(),witness1:v.w1||'',witness2:v.w2||'',source:v.src,notes:v.notes||'',needs:(v.needs||[]).filter(k=>NEEDS[k]),classStartedAt:v.cls?(pISO(v.clsAt)||today()).toISOString():null};
   if(v.mentor)vars.mentorId=v.mentor;ds.forEach((x,i)=>{vars['d'+(i+1)]=x.d.toISOString();vars['s'+(i+1)]=v.skipPast&&x.d<today()?'skipped':'due'});
   const r=await MH.mutate('DwIntakeConvert',vars,{btn,success:t('dw_cv_saved'),icon:'volunteer_activism'});
   if(r&&r.dwConvert_insert){st.last.src=v.src;await fresh();sync();st.tab='care';st.page='person';st.cvId=r.dwConvert_insert.id;if(MH.view!=='dawah')go('dawah');else render();window.scrollTo(0,0)}
   return r}})}

/* 2. Book a visit (a call or email from a school, group or family) */
function visitWizard(){const g=guidesByLoad();const host=st.last.host&&g.some(y=>y.x.id===st.last.host)?st.last.host:(g[0]?g[0].x.id:'');
 return MH.wizard({id:'dawah.visit',title:t('dw_wz_visit_t'),finishLabel:t('dw_wz_visit_save'),
  initial:{kind:'school',group:'',contact:'',email:'',ph:'',size:'',age:'adults',lang:'',access:'',msg:'',date:iso(addD(today(),7)),time:'10:00',host},
  steps:[
   {id:'who',title:t('dw_wz_who'),
    render:(v,e)=>WF_('kind',t('dw_who'),{kind:'select',value:v.kind,options:Object.keys(VK).map(k=>[k,L(VK[k][1])])})+
     WF_('group',t('dw_group_name'),{value:v.group,err:e.group,help:t('dw_wz_group_h'),autofocus:true,attrs:'maxlength="120"'})+
     WF_('contact',t('dw_your_name'),{value:v.contact,err:e.contact,attrs:'maxlength="100" autocomplete="off"'})+
     `<div class="row2">${WF_('ph',t('dw_phone_opt'),{kind:'tel',value:v.ph,err:e.ph,attrs:'autocomplete="off"'})}${WF_('email',t('dw_email_opt'),{kind:'email',value:v.email,err:e.email,attrs:'autocomplete="off"'})}</div><div class="t-body-s muted">${t('dw_wz_reach_h')}</div>`,
    read:()=>({kind:wv('kind'),group:wv('group'),contact:wv('contact'),ph:wv('ph'),email:wv('email')}),
    validate:v=>{const e={};if(v.kind!=='individual'&&(v.group||'').length<2)e.group=t('dw_e_group');if((v.contact||'').length<2)e.contact=t('dw_e_name');if(v.email&&!emailOk(v.email))e.email=t('dw_e_email');if(!phoneOk(v.ph))e.ph=t('dw_e_phone');if(!v.email&&!v.ph)e.ph=t('dw_e_reach');return e},
    summary:v=>[[t('dw_who'),esc(L(VK[v.kind][1]))],[t('dw_group_name'),esc(v.group)],[t('dw_contact'),esc([v.contact,v.ph,v.email].filter(Boolean).join(' · '))]]},
   {id:'group',title:t('dw_wz_group'),
    render:(v,e)=>`<div class="row2">${WF_('size',t('dw_group_size'),{kind:'number',value:v.size,err:e.size,autofocus:true,attrs:'min="1" max="500" inputmode="numeric"'})}${WF_('age',t('dw_ages'),{kind:'select',value:v.age,options:Object.keys(AGE).map(k=>[k,L(AGE[k])])})}</div>`+
     WF_('lang',t('dw_language_opt'),{value:v.lang,help:t('dw_language_h'),attrs:'maxlength="40"'})+WF_('access',t('dw_access_opt'),{kind:'textarea',value:v.access,help:t('dw_access_h'),attrs:'maxlength="500"'})+WF_('msg',t('dw_msg_opt'),{kind:'textarea',value:v.msg,help:t('dw_msg_h'),attrs:'maxlength="1000"'}),
    read:()=>({size:wv('size'),age:wv('age'),lang:wv('lang'),access:wv('access'),msg:wv('msg')}),
    validate:v=>{const n=/^\d+$/.test(v.size||'')?+v.size:0;return n>=1&&n<=500?null:{size:t('dw_e_size')}},
    summary:v=>[[t('dw_group_size'),esc(t('dw_people_n',{n:v.size})+' · '+L(AGE[v.age]))],[t('dw_language'),esc(v.lang)],[t('dw_access'),esc(v.access)],[t('dw_message'),esc(v.msg)]]},
   {id:'when',title:t('dw_wz_when'),sub:t('dw_wz_when_s'),
    render:(v,e)=>{const gl=guidesByLoad();return`<div class="row2">${WF_('date',t('dw_date'),{kind:'date',value:v.date,err:e.date,attrs:`min="${iso(today())}"`})}${WF_('time',t('dw_time'),{kind:'time',value:v.time,err:e.time})}</div>`+
     WF_('host',t('dw_host'),{kind:'select',value:v.host,err:e.host,options:[...gl.map(({x,n})=>[x.id,x.n+' · '+t('dw_wz_upcoming_n',{n})]),['',t('dw_wz_host_later')]],help:gl.length?t('dw_wz_host_h'):t('dw_no_guides')})},
    read:()=>({date:wv('date'),time:wv('time'),host:wv('host')}),
    validate:v=>{const e={};const d=pISO(v.date);if(!d)e.date=t('dw_e_date');else if(d<today())e.date=t('dw_e_today');else if(!atTime(v.date,v.time))e.time=t('dw_e_time');if(v.host&&!mem(v.host))e.host=t('dw_e_host');return e},
    summary:v=>{const w=atTime(v.date,v.time);return[[t(v.host?'dw_scheduled_for':'dw_pref_date'),esc(w?fFull(w)+' · '+fTime(w):'')],[t('dw_host'),esc(v.host?mn(v.host):t('dw_wz_host_later'))]]}}],
  review:{render:v=>NOTE('info',esc(t('dw_confirm_manual',{c:[v.contact,v.ph,v.email].filter(Boolean).join(' · ')})))},
  onFinish:async(v,btn)=>{const w=atTime(v.date,v.time);const vars={kind:v.kind,groupName:v.kind==='individual'&&!v.group?'':v.group||'',groupSize:+v.size,ageGroup:v.age,preferredAt:w.toISOString(),language:v.lang||'',accessNeeds:v.access||'',message:v.msg||'',contactName:v.contact,email:v.email||'',phone:v.ph||'',status:v.host?'scheduled':'new'};
   if(v.host){vars.hostId=v.host;vars.scheduledAt=w.toISOString()}
   const r=await MH.mutate('DwBookVisit',vars,{btn,refresh:INV,success:v.host?t('dw_sched_ok',{d:fDay(w)}):t('dw_wz_visit_kept'),icon:'event_available'});
   if(r){if(v.host)st.last.host=v.host;st.tab='visits';st.page='main';st.vchip=v.host?'scheduled':'new';if(MH.view!=='dawah')go('dawah');else render()}return r}})}

/* 3. Plan an outreach event, with the literature to take */
function campWizard(){
 return MH.wizard({id:'dawah.camp',title:t('dw_c_new'),finishLabel:t('dw_create'),
  initial:{name:'',kind:st.last.kind||'booth',date:iso(addD(today(),7)),time:'10:00',loc:st.last.loc||'',lead:'',notes:'',plan:{}},
  steps:[
   {id:'basics',title:t('dw_wz_basics'),
    render:(v,e)=>WF_('name',t('dw_c_name'),{value:v.name,err:e.name,help:t('dw_c_name_h'),autofocus:true,attrs:'maxlength="120"'})+
     WF_('kind',t('dw_kind'),{kind:'select',value:v.kind,options:Object.keys(CK).map(k=>[k,L(CK[k][1])])})+
     `<div class="row2">${WF_('date',t('dw_date'),{kind:'date',value:v.date,err:e.date})}${WF_('time',t('dw_time'),{kind:'time',value:v.time,err:e.time})}</div>`+WF_('loc',t('dw_where_opt'),{value:v.loc,attrs:'maxlength="200"'}),
    read:()=>({name:wv('name'),kind:wv('kind'),date:wv('date'),time:wv('time'),loc:wv('loc')}),
    validate:v=>{const e={};if((v.name||'').length<3)e.name=t('dw_e_cname');if(!pISO(v.date))e.date=t('dw_e_date');else if(!atTime(v.date,v.time))e.time=t('dw_e_time');return e},
    summary:v=>{const w=atTime(v.date,v.time);return[[t('dw_c_name'),esc(v.name)],[t('dw_kind'),esc(L(CK[v.kind][1]))],[t('dw_date'),esc(w?fFull(w)+' · '+fTime(w):'')],[t('dw_where'),esc(v.loc)]]}},
   {id:'team',title:t('dw_wz_team'),sub:t('dw_wz_team_s'),
    render:v=>(M.members.length?WF_('lead',t('dw_lead'),{kind:'select',value:v.lead,options:mOpts(M.members.filter(x=>x.active),t('dw_none_yet'))}):NOTE('info',esc(t('dw_wz_no_team'))))+
     WF_('notes',t('dw_wz_goal'),{kind:'textarea',value:v.notes,help:t('dw_wz_goal_h'),attrs:'maxlength="2000"'})+(v.kind==='openhouse'?NOTE('door_open',esc(t('dw_wz_openhouse_h'))):''),
    read:()=>({lead:wv('lead')??'',notes:wv('notes')}),
    summary:v=>[[t('dw_lead'),esc(v.lead?mn(v.lead):t('dw_none_yet'))],[t('dw_wz_goal'),esc(v.notes)]]},
   {id:'lit',title:t('dw_wz_lit'),sub:t('dw_wz_lit_s'),skip:()=>!M.items.some(i=>i.active),
    render:(v,e)=>`<div class="list">${M.items.filter(i=>i.active).map(i=>`<div class="li dw_flat dw_qrow"><span class="lead sq ter">${ms(IK[i.kind][0])}</span><span class="grow"><div class="t-body-l">${esc(i.name)}</div><div class="t-body-m muted num ${low(i)?'dw_bad':''}">${esc(t('dw_on_hand_n',{n:num(i.onHand)}))}${low(i)?' · '+esc(t('dw_low')):''}</div>${wErr(e['q'+i.id])}</span><span class="dw_qin">${MH.field({id:'dw_w_q_'+i.id,label:t('dw_quantity'),kind:'number',value:v.plan[i.id]||'',attrs:`min="0" max="${i.onHand}" inputmode="numeric" aria-label="${esc(t('dw_wz_take',{n:i.name}))}"`})}</span></div>`).join('')}</div>`,
    read:v=>{const plan={};M.items.filter(i=>i.active).forEach(i=>{const x=wv('q_'+i.id);if(x)plan[i.id]=x});return{plan}},
    validate:v=>{const e={};for(const [id,q] of Object.entries(v.plan||{})){const i=item(id);if(!/^\d+$/.test(q))e['q'+id]=t('dw_e_count');else if(i&&+q>i.onHand)e['q'+id]=t('dw_e_not_enough',{n:num(i.onHand)})}return e},
    summary:v=>{const l=Object.entries(v.plan||{}).filter(([,q])=>+q>0);return[[t('dw_wz_titles'),l.length?esc(l.map(([id,q])=>(item(id)||{name:''}).name+' × '+num(q)).join(' · ')):'']]}}],
  onFinish:async(v,btn)=>{const w=atTime(v.date,v.time);const vars={name:v.name,kind:v.kind,startsAt:w.toISOString(),location:v.loc||'',notes:v.notes||''};if(v.lead)vars.leadId=v.lead;
   const r=await MH.mutate('DwCreateCampaign',vars,{btn});if(!r||!r.dwCampaign_insert)return null;const id=r.dwCampaign_insert.id;
   const fails=[];for(const [iid,q] of Object.entries(v.plan||{})){if(+q>0)try{await MH.db.m('DwAddPlanItem',{campaignId:id,itemId:iid,planned:+q})}catch(e){fails.push((item(iid)||{name:''}).name)}}
   st.last.kind=v.kind;st.last.loc=v.loc||'';await fresh();
   if(fails.length)snack(t('dw_wz_plan_fail',{n:fails.join(', ')}),'error');else snack(t('dw_c_created'),'campaign');
   st.tab='outreach';st.page='main';st.ochip='upcoming';if(MH.view!=='dawah')go('dawah');else render();return r}})}

/* 4. Record the results of an outreach event: counts, then literature given out (stock check-in) */
const givenAt=id=>M.moves.filter(x=>x.camp===id&&OUT_R.includes(x.reason)).reduce((a,x)=>a-x.qty,0);
const givenItem=(id,iid)=>M.moves.filter(x=>x.camp===id&&x.item===iid&&OUT_R.includes(x.reason)).reduce((a,x)=>a-x.qty,0);
function resItems(c){const pl=M.plan.filter(x=>x.camp===c.id);return pl.length?pl.map(x=>({i:item(x.item),qty:x.qty})).filter(x=>x.i):M.items.filter(i=>i.active).map(i=>({i,qty:0}))}
function resultsWizard(id){const c=camp(id);const give={};resItems(c).forEach(({i,qty})=>{const left=Math.max(0,qty-givenItem(id,i.id));give[i.id]=left?String(Math.min(left,i.onHand)):''});
 return MH.wizard({id:'dawah.res.'+id,title:t('dw_wz_res_t',{n:c.name}),finishLabel:t('dw_wz_res_save'),
  initial:{held:'yes',conv:'',cont:'',shah:'0',notes:c.notes,give},
  steps:[
   {id:'held',title:t('dw_wz_held'),
    render:(v,e)=>segW('held',[['yes',t('dw_wz_held_yes')],['cancelled',t('dw_wz_held_no')]],t('dw_wz_held_q'),v)+
     (v.held==='yes'?`<div><div class="t-title-s">${t('dw_results')}</div><div class="t-body-s muted">${t('dw_results_h')}</div></div><div class="dw_three">${WF_('conv',t('dw_conversations'),{kind:'number',value:v.conv,err:e.conv,autofocus:true,attrs:'min="0" inputmode="numeric"'})}${WF_('cont',t('dw_contacts'),{kind:'number',value:v.cont,err:e.cont,attrs:'min="0" inputmode="numeric"'})}${WF_('shah',t('dw_shahadas'),{kind:'number',value:v.shah,err:e.shah,attrs:'min="0" inputmode="numeric"'})}</div>`:'')+
     WF_('notes',t('dw_notes_opt'),{kind:'textarea',value:v.notes,help:t('dw_wz_res_notes_h'),attrs:'maxlength="2000"'}),
    read:v=>v.held==='yes'?{conv:wv('conv'),cont:wv('cont'),shah:wv('shah'),notes:wv('notes')}:{notes:wv('notes')},
    validate:v=>{if(v.held!=='yes')return null;const e={};const ok=(x,hi)=>/^\d+$/.test(x||'')&&+x<=hi;if(!ok(v.conv,100000))e.conv=t('dw_e_count');if(!ok(v.cont,100000))e.cont=t('dw_e_count');if(!ok(v.shah,1000))e.shah=t('dw_e_count');return e},
    summary:v=>v.held==='yes'?[[t('dw_results'),esc([t('dw_conv_n',{n:num(v.conv)}),t('dw_cont_n',{n:num(v.cont)}),t('dw_shah_n',{n:num(v.shah)})].join(' · '))],[t('dw_notes'),esc(v.notes)]]:[[t('dw_status'),esc(t('dw_os_cancelled'))],[t('dw_notes'),esc(v.notes)]]},
   {id:'lit',title:t('dw_wz_given'),sub:t('dw_wz_given_s'),skip:v=>v.held!=='yes'||!resItems(c).length,
    render:(v,e)=>`<div class="list">${resItems(c).map(({i,qty})=>{const g=givenItem(id,i.id);return`<div class="li dw_flat dw_qrow"><span class="lead sq ter">${ms(IK[i.kind][0])}</span><span class="grow"><div class="t-body-l">${esc(i.name)}</div><div class="t-body-m muted num">${esc([qty?t('dw_wz_planned_n',{n:num(qty)}):'',g?t('dw_wz_already_n',{n:num(g)}):'',t('dw_on_hand_n',{n:num(i.onHand)})].filter(Boolean).join(' · '))}</div>${wErr(e['g'+i.id])}</span><span class="dw_qin">${MH.field({id:'dw_w_g_'+i.id,label:t('dw_wz_given_lbl'),kind:'number',value:v.give[i.id]||'',attrs:`min="0" max="${i.onHand}" inputmode="numeric" aria-label="${esc(t('dw_wz_given_of',{n:i.name}))}"`})}</span></div>`}).join('')}</div>`,
    read:v=>{const give={};resItems(c).forEach(({i})=>{const x=wv('g_'+i.id);if(x)give[i.id]=x});return{give}},
    validate:v=>{const e={};for(const [iid,q] of Object.entries(v.give||{})){const i=item(iid);if(!/^\d+$/.test(q))e['g'+iid]=t('dw_e_count');else if(i&&+q>i.onHand)e['g'+iid]=t('dw_e_not_enough',{n:num(i.onHand)})}return e},
    summary:v=>{const l=Object.entries(v.give||{}).filter(([,q])=>+q>0);return[[t('dw_wz_titles'),l.length?esc(l.map(([iid,q])=>(item(iid)||{name:''}).name+' × '+num(q)).join(' · ')):'']]}}],
  onFinish:async(v,btn)=>{const c=camp(id);const yes=v.held==='yes';
   const r=await MH.mutate('DwUpdateCampaign',{id,name:c.name,kind:c.kind,startsAt:c.at.toISOString(),location:c.loc,notes:v.notes||'',status:yes?'done':'cancelled',conversations:yes?+v.conv:0,contacts:yes?+v.cont:0,shahadas:yes?+v.shah:0},{btn});
   if(!r)return null;const at=(c.at<new Date()?c.at:new Date()).toISOString();const fails=[];
   if(yes)for(const [iid,q] of Object.entries(v.give||{})){if(+q>0)try{await MH.db.m('DwMoveStock',{itemId:iid,qty:-(+q),reason:'distributed',campaignId:id,movedAt:at,note:''})}catch(e){fails.push((item(iid)||{name:''}).name)}}
   await fresh();render();
   if(fails.length)snack(t('dw_wz_give_fail',{n:fails.join(', ')}),'error');else snack(yes?t('dw_wz_res_ok'):t('dw_wz_res_cancel'),yes?'task_alt':'event_busy');
   if(yes&&+v.shah>0&&canE())setTimeout(()=>confirmDlg(t('dw_wz_shah_q',{n:num(v.shah)}),t('dw_wz_shah_b'),t('dw_cv_new'),'dw_cvnew',{src:c.kind==='openhouse'?'visit':'booth'},t('dw_later')),50);
   return r}})}

/* ---------- record views with workflows and files ---------- */
/* The workflow card sits in a box that repaints when workflow data arrives, also inside a dialog (see repaintWf) */
const wfSpec=el=>({module:'dawah',entity:el.dataset.we,entityId:el.dataset.wi,entityLabel:el.dataset.wl});
const recCards=(entity,id,label,files)=>{const wf=MH.workflowCard({module:'dawah',entity,entityId:id,entityLabel:label});const fl=files?MH.files.attach({module:'dawah',entity,entityId:id,...files}):'';return`<div class="dw_rec"><div class="dw_wf" ${dataAttrs({we:entity,wi:id,wl:label})}>${wf}</div>${fl}</div>`};
function repaintWf(){document.querySelectorAll('#dlg .dw_wf').forEach(el=>{const h=MH.workflowCard(wfSpec(el));if(el.__h!==h){el.__h=h;el.innerHTML=h}})}
/* a workflow item is visible to everyone with View on Dawah, so a new Muslim's record is never labeled with their name */
const cvLabel=c=>t('dw_wf_cv',{n:String(c.id).slice(0,4).toUpperCase()});
function campView(id){const c=camp(id);if(!c)return closeDlg();st.redraw=null;const ed=canE();const lead=mem(c.lead);
 const pl=M.plan.filter(x=>x.camp===id);const due=c.status==='planned'&&c.at<new Date(+today()+DAYMS);
 const rows=pl.map(x=>{const i=item(x.item)||{name:'',kind:'other'};const g=givenItem(id,x.item);return`<div class="li dw_flat"><span class="lead sq ter">${ms(IK[i.kind][0])}</span><span class="grow"><div class="t-body-l">${esc(i.name)}</div><div class="t-body-m muted num">${esc([t('dw_wz_planned_n',{n:num(x.qty)}),g?t('dw_lit_n',{n:num(g)}):''].filter(Boolean).join(' · '))}</div></span></div>`}).join('');
 openDlg(head(esc(c.name))+`<div class="dlg-body dw_db"><div class="dw_tags" style="margin-bottom:8px">${TAG(c.status==='done'?'ok':c.status==='planned'?(due?'warn':'info'):'neutral',due?t('dw_add_results'):t('dw_os_'+c.status))}${TAG('neutral',L(CK[c.kind][1]))}</div>
 ${kv('event',t('dw_date'),esc(fFull(c.at)+' · '+fTime(c.at)))}${c.loc?kv('location_on',t('dw_where'),esc(c.loc)):''}${lead?kv('person',t('dw_lead'),esc(lead.n)):''}${c.notes?kv('notes',t('dw_notes'),esc(c.notes)):''}
 ${c.status==='done'?`<div class="mini-stats dw_mt"><div><b class="num">${num(c.conv)}</b><span>${t('dw_conversations')}</span></div><div><b class="num">${num(c.cont)}</b><span>${t('dw_contacts')}</span></div><div><b class="num">${num(givenAt(id))}</b><span>${t('dw_wz_given')}</span></div><div><b class="num">${num(c.shah)}</b><span>${t('dw_shahadas')}</span></div></div>`:''}
 <div class="section-h dw_mt2"><h3 class="t-title-s dw_h">${t('dw_wz_lit')}</h3>${ed&&c.status==='planned'&&M.items.some(i=>i.active)?`<button class="btn text st" data-act="dw_plan" data-id="${id}">${t('dw_change_lit')}</button>`:''}</div>
 ${rows?`<div class="list">${rows}</div>`:`<div class="t-body-m muted">${t('dw_no_plan')}</div>`}
 ${recCards('campaign',id,c.name,{title:t('dw_files_camp')})}</div>
 <div class="dlg-foot">${ed?`<button class="btn text st" data-act="dw_campedit" data-id="${id}">${t('dw_edit')}</button>${c.status==='planned'?`<button class="btn ${due?'filled':'tonal'} has-icon st" data-act="dw_results" data-id="${id}">${ms('fact_check')}${t('dw_record_results')}</button>`:''}${c.status!=='planned'||!due?`<button class="btn filled st" data-act="closeDlg">${t('dw_done')}</button>`:''}`:`<button class="btn filled st" data-act="closeDlg">${t('dw_done')}</button>`}</div>`)}
function planDlg(id,e={}){st.redraw=()=>planDlg(id,e);const c=camp(id);
 openDlg(head(t('dw_change_lit'))+`<div class="dlg-body dw_db"><div class="t-title-s">${esc(c.name)}</div><p class="t-body-m muted">${t('dw_wz_lit_s')}</p><div class="list">${M.items.filter(i=>i.active).map(i=>`<div class="li dw_flat dw_qrow"><span class="grow"><div class="t-body-l">${esc(i.name)}</div><div class="t-body-m muted num">${esc(t('dw_on_hand_n',{n:num(i.onHand)}))}</div>${e['q'+i.id]?`<div class="t-body-s dw_errt">${esc(e['q'+i.id])}</div>`:''}</span><span class="dw_qin">${tf('q_'+i.id,t('dw_quantity'),{type:'number',a:`min="0" inputmode="numeric" aria-label="${esc(t('dw_wz_take',{n:i.name}))}"`})}</span></div>`).join('')}</div></div>${foot(t('dw_save'),'dw_planok',{id})}`)}
/* Bulk: receive a shipment of several titles in one step */
function recvDlg(e={}){st.redraw=()=>recvDlg(e);
 openDlg(head(t('dw_recv_t'))+`<div class="dlg-body dw_db"><p class="t-body-m muted" style="margin-top:0">${t('dw_recv_s')}</p><div class="list">${M.items.filter(i=>i.active).map(i=>`<div class="li dw_flat dw_qrow"><span class="grow"><div class="t-body-l">${esc(i.name)}</div><div class="t-body-m muted num">${esc(t('dw_on_hand_n',{n:num(i.onHand)}))}</div>${e['r_'+i.id]?`<div class="t-body-s dw_errt">${esc(e['r_'+i.id])}</div>`:''}</span><span class="dw_qin">${tf('r_'+i.id,t('dw_wz_received'),{type:'number',a:`min="0" inputmode="numeric" aria-label="${esc(t('dw_recv_of',{n:i.name}))}"`})}</span></div>`).join('')}</div>
 <div class="form dw_mt"><div class="row2">${tf('date',t('dw_date'),{type:'date',err:e.date,a:`max="${iso(today())}"`})}${tf('note',t('dw_notes_opt'),{help:t('dw_recv_note_h')})}</div>${e.none?`<div class="t-body-s dw_errt" role="alert">${esc(e.none)}</div>`:''}</div></div>${foot(t('dw_recv_save'),'dw_recvok')}`)}

/* ---------- actions ---------- */
const INV=['dawah.'];
/* Saves: close only the dialog the save started from, and reload without blanking the page */
const run=(op,vars,el,success,icon,close='own')=>MH.mutate(op,vars,{btn:el,success,icon,refresh:INV,close});
const fresh=()=>MH.refresh('dawah.');
const owner=()=>{const g=MH.dlgGen(),open=MH.dlgIsOpen();return()=>{if(open&&MH.dlgIsOpen()&&MH.dlgGen()===g)closeDlg()}};
const busy=async(el,fn)=>{if(el)el.disabled=true;try{await fn();return true}catch(e){snack(e.message||t('dw_err'),'error');return false}finally{await fresh();render();if(el&&el.isConnected)el.disabled=false}};
/* wait for the first load (e.g. a Create shortcut used from Home), then run fn */
const afterLoad=fn=>{const t0=Date.now();const tick=()=>{const a=LD(),p=LP();if(a.data&&(!p||p.data)){sync();fn()}else if(Date.now()-t0<15000)setTimeout(tick,120)};tick()};
const dueVars=sh=>Object.fromEntries(CADENCE.map(([k,fn],i)=>['d'+(i+1),fn(sh).toISOString()]));
const A={
 dw_retry:()=>{MH.invalidate('dawah.');render()},
 dw_tab:d=>{closeDlg();st.tab=d.v;st.page='main';if(MH.view!=='dawah')go('dawah');else render();const o=MH.$('.tab.on');o&&o.scrollIntoView({inline:'center',block:'nearest'})},
 dw_vchip:d=>{st.vchip=d.v;render()},dw_cchip:d=>{st.cchip=d.v;render()},dw_ochip:d=>{st.ochip=d.v;render()},dw_rseg:d=>{st.rseg=d.v;render()},
 dw_back:()=>{st.page='main';render();window.scrollTo(0,0)},
 dw_ftog:d=>{const a=st.f[d.g]=st.f[d.g]||[];const i=a.indexOf(d.k);i<0?a.push(d.k):a.splice(i,1);if(d.g==='needs')st.f.met=(st.f.met||[]).filter(k=>a.includes(k));st.redraw&&st.redraw()},
 dw_fseg:d=>{st.f[d.g]=d.k;st.redraw&&st.redraw()},
 dw_fsw:d=>{st.f[d.g]=!st.f[d.g];st.redraw&&st.redraw()},
 /* controls inside a wizard step: read what was typed, change the value, redraw the step */
 dw_wseg:d=>{const w=W_;if(!w)return;w.read();w.v[d.g]=d.k;if(d.g==='g'&&w.v.mentor&&(mem(w.v.mentor)||{}).g!==d.k)w.v.mentor='';delete w.errs[d.g];w.draw()},
 dw_wtog:d=>{const w=W_;if(!w)return;w.read();const a=w.v[d.g]=(w.v[d.g]||[]).slice();const i=a.indexOf(d.k);i<0?a.push(d.k):a.splice(i,1);w.draw()},
 dw_wsw:d=>{const w=W_;if(!w)return;w.read();w.v[d.g]=!w.v[d.g];delete w.errs[d.g];w.draw()},
 dw_wpick:d=>{const w=W_;if(!w)return;w.v.mentor=d.k;delete w.errs.mentor;w.draw()},
 dw_visitnew:()=>{if(!canE())return A.dw_req();st.tab='visits';st.page='main';if(MH.view!=='dawah')go('dawah');afterLoad(()=>openW(visitWizard()))},
 dw_results:d=>{if(!canE())return;afterLoad(()=>{if(camp(d.id))openW(resultsWizard(d.id))})},
 dw_campedit:d=>{const c=camp(d.id);st.f={name:c.name,kind:c.kind,date:iso(c.at),time:hhmm(c.at),loc:c.loc,lead:c.lead,notes:c.notes,status:c.status==='planned'&&c.at<new Date()?'done':c.status,conv:String(c.conv),cont:String(c.cont),shah:String(c.shah)};campDlg(d.id)},
 dw_plan:d=>{st.f={};M.plan.filter(x=>x.camp===d.id).forEach(x=>st.f['q_'+x.item]=String(x.qty));planDlg(d.id)},
 dw_planok:async(d,el)=>{const e={};const rows=[];M.items.filter(i=>i.active).forEach(i=>{const q=S('q_'+i.id);if(!q)return;if(!/^\d+$/.test(q))e['q'+i.id]=t('dw_e_count');else if(+q>i.onHand)e['q'+i.id]=t('dw_e_not_enough',{n:num(i.onHand)});else if(+q>0)rows.push([i.id,+q])});
  if(Object.keys(e).length)return planDlg(d.id,e);const g=MH.dlgGen();
  const ok=await busy(el,async()=>{await MH.db.m('DwClearPlan',{campaignId:d.id});for(const [itemId,planned] of rows)await MH.db.m('DwAddPlanItem',{campaignId:d.id,itemId,planned})});
  if(ok){snack(t('dw_saved'),'menu_book');sync();if(MH.dlgIsOpen()&&MH.dlgGen()===g)campView(d.id)}},
 dw_recv:()=>{st.f={date:iso(today()),note:''};recvDlg()},
 dw_recvok:async(d,el)=>{const e={};const rows=[];const dt=pISO(S('date'));if(!dt)e.date=t('dw_e_date');
  M.items.filter(i=>i.active).forEach(i=>{const q=S('r_'+i.id);if(!q)return;if(!/^\d+$/.test(q)||+q>100000)e['r_'+i.id]=t('dw_e_count');else if(+q>0)rows.push([i.id,+q])});
  if(!rows.length&&!Object.keys(e).length)e.none=t('dw_e_recv_none');if(Object.keys(e).length)return recvDlg(e);const close=owner();let n=0;
  const ok=await busy(el,async()=>{for(const [itemId,qty] of rows){await MH.db.m('DwMoveStock',{itemId,qty,reason:'received',movedAt:dt.toISOString(),note:S('note')});n++}});
  if(ok){close();snack(t('dw_recv_ok',{n:rows.length}),'inventory_2')}else if(n)snack(t('dw_recv_part',{n}),'error')},
 /* visits */
 dw_req:()=>{st.f={kind:'school',group:'',contact:'',email:'',ph:'',date:'',time:'10:00',size:'',age:'adults',lang:'',access:'',msg:''};reqDlg()},
 dw_reqok:async(d,el)=>{const f=st.f,e={};const when=atTime(S('date'),S('time'));const size=intIn('size',1,500);
  if(f.kind!=='individual'&&S('group').length<2)e.group=t('dw_e_group');if(S('contact').length<2)e.contact=t('dw_e_name');if(!emailOk(S('email')))e.email=t('dw_e_email');if(!phoneOk(S('ph')))e.ph=t('dw_e_phone');
  if(!pISO(S('date')))e.date=t('dw_e_date');else if(pISO(S('date'))<=today())e.date=t('dw_e_future');if(!when&&!e.date)e.time=t('dw_e_time');if(size==null)e.size=t('dw_e_size');
  if(Object.keys(e).length)return reqDlg(e);
  const ok=await busy(el,()=>MH.db.m('DwPublicRequestVisit',{kind:f.kind,groupName:f.kind==='individual'?'':S('group'),groupSize:size,ageGroup:f.age,preferredAt:when.toISOString(),language:S('lang'),accessNeeds:S('access'),message:S('msg'),contactName:S('contact'),email:S('email'),phone:S('ph')}));
  if(ok){st.vchip='new';reqDoneDlg()}},
 dw_visit:d=>visitDlg(d.id),
 dw_vsched:d=>{const v=visit(d.id);const w=v.sched||v.pref;const guides=M.members.filter(x=>x.active&&x.guide).sort((a,b)=>M.visits.filter(y=>y.host===a.id&&y.status==='scheduled').length-M.visits.filter(y=>y.host===b.id&&y.status==='scheduled').length);
  st.f={date:iso(w),time:hhmm(w),host:v.host||(st.last.host&&guides.some(x=>x.id===st.last.host)?st.last.host:(guides[0]||{}).id||'')};schedDlg(d.id)},
 dw_vschedok:async(d,el)=>{const e={};const when=atTime(S('date'),S('time'));if(!pISO(S('date')))e.date=t('dw_e_date');else if(!when)e.time=t('dw_e_time');if(!mem(S('host')))e.host=t('dw_e_host');
  if(Object.keys(e).length)return schedDlg(d.id,e);
  const r=await run('DwScheduleVisit',{id:d.id,scheduledAt:when.toISOString(),hostId:S('host')},el,t('dw_sched_ok',{d:fDay(when)}),'event_available');if(r)st.last.host=S('host')},
 dw_vstat:async(d,el)=>{await run('DwSetVisitStatus',{id:d.id,status:d.v},el,t('dw_vs_ok_'+d.v),d.v==='new'?'undo':'event_busy')},
 dw_vdone:d=>{const v=visit(d.id);st.f={att:String(v.size),outcome:'',fuOk:true,fuOn:iso(addD(today(),7))};doneDlg(d.id)},
 dw_vdoneok:async(d,el)=>{const e={};const att=intIn('att',0,1000);if(att==null)e.att=t('dw_e_att');const fu=st.f.fuOk?pISO(S('fuOn')):null;if(st.f.fuOk&&!fu)e.fuOn=t('dw_e_date');
  if(Object.keys(e).length)return doneDlg(d.id,e);
  const vars={id:d.id,attended:att,outcome:S('outcome'),followUpOk:!!st.f.fuOk};if(fu)vars.followUpOn=fu.toISOString();
  await run('DwCompleteVisit',vars,el,t('dw_done_ok',{n:att}),'task_alt')},
 dw_vfu:d=>{st.f={note:''};fuDlg(d.id)},
 dw_vfuok:async(d,el)=>{if(!S('note'))return fuDlg(d.id,{note:t('dw_e_fu_note')});await run('DwVisitFollowUp',{id:d.id,note:S('note')},el,t('dw_fu_ok_saved'),'mark_chat_read')},
 /* new Muslim care */
 dw_cv:d=>{closeDlg();if(!canE())return;st.page='person';st.cvId=d.id;if(MH.view!=='dawah')go('dawah');else render();window.scrollTo(0,0)},
 dw_cvnew:d=>{if(!canE())return;if(d&&d.src)st.last.src=d.src;afterLoad(()=>openW(intakeWizard()))},
 dw_cvedit:d=>{const c=cv(d.id);st.f={name:c.name,pn:c.pn,g:c.g,g0:c.g,sh:iso(c.shahada),w1:c.w1,w2:c.w2,ph:c.ph,email:c.email,pref:c.pref,priv:c.priv,src:c.src,notes:c.notes};cvDlg(d.id)},
 dw_cvok:async(d,el)=>{const f=st.f,e={};const sh=pISO(S('sh'));const close=owner();
  if(S('name').length<2)e.name=t('dw_e_name');if(!['b','s'].includes(f.g))e.g=t('dw_e_gender');if(!sh)e.sh=t('dw_e_date');else if(sh>new Date(+today()+DAYMS))e.sh=t('dw_e_past');
  if(S('email')&&!emailOk(S('email')))e.email=t('dw_e_email');if(!phoneOk(S('ph')))e.ph=t('dw_e_phone');if(!d.id&&!f.consent)e.consent=t('dw_e_consent');
  if(Object.keys(e).length)return cvDlg(d.id,e);
  const base={name:S('name'),preferredName:S('pn'),email:S('email'),phone:S('ph'),contactPref:f.pref,privacy:f.priv,shahadaAt:sh.toISOString(),witness1:S('w1'),witness2:S('w2'),source:f.src,notes:S('notes'),...dueVars(sh)};
  if(!d.id){const r=await run('DwCreateConvert',{...base,gender:f.g,consent:true},el,t('dw_cv_saved'),'volunteer_activism');if(r&&r.dwConvert_insert){st.tab='care';st.page='person';st.cvId=r.dwConvert_insert.id;render()}return}
  const ok=await busy(el,async()=>{await MH.db.m('DwUpdateConvert',{id:d.id,...base});if(f.g!==f.g0)await MH.db.m('DwSetConvertGender',{id:d.id,gender:f.g})});
  if(ok){close();snack(t('dw_saved'))}},
 dw_cvstatus:d=>{st.f={cst:cv(d.id).status};statusDlg(d.id)},
 dw_cvstatusok:async(d,el)=>{await run('DwSetConvertStatus',{id:d.id,status:st.f.cst},el,t('dw_saved'))},
 dw_match:d=>matchDlg(d.id),
 dw_matchok:async(d,el)=>{const c=cv(d.id);await run('DwAssignMentor',{id:d.id,mentorId:d.v,gender:c.g},el,t('dw_matched',{n:mn(d.v)}),'handshake')},
 dw_unmatch:d=>confirmDlg(t('dw_unmatch_q'),t('dw_unmatch_body',{n:mn(cv(d.id).mentor)}),t('dw_unmatch'),'dw_unmatchok',{id:d.id}),
 dw_unmatchok:async(d,el)=>{await run('DwClearMentor',{id:d.id},el,t('dw_unmatched'),'person_remove')},
 dw_touch:d=>{st.f={method:st.last.method||'',conn:'',note:''};touchDlg(d.id)},
 dw_touchok:async(d,el)=>{if(!st.f.method)return touchDlg(d.id,{method:t('dw_e_method')});
  st.last.method=st.f.method;await run('DwCompleteTouch',{id:d.id,status:'done',method:st.f.method,connected:st.f.conn||'',note:S('note')},el,t('dw_touch_saved'),'task_alt')},
 dw_touchskip:async(d,el)=>{await run('DwCompleteTouch',{id:d.id,status:'skipped',method:st.f.method||'',connected:st.f.conn||'',note:S('note')},el,t('dw_touch_skipped'),'redo')},
 dw_addtouch:d=>{st.f={due:iso(addD(today(),7)),note:''};addTouchDlg(d.id)},
 dw_addtouchok:async(d,el)=>{const due=pISO(S('due'));if(!due)return addTouchDlg(d.id,{due:t('dw_e_date')});await run('DwAddTouch',{convertId:d.id,dueAt:due.toISOString(),note:S('note')},el,t('dw_touch_added',{d:fDay(due)}),'event')},
 dw_class:d=>{const c=cv(d.id);st.f={enr:!!c.classAt,cls:iso(c.classAt||today()),les:c.lessons.slice()};classDlg(d.id)},
 dw_classok:async(d,el)=>{const f=st.f;const v={id:d.id,lessonsDone:f.enr?(f.les||[]).filter(k=>LESSONS[k]):[],classStartedAt:f.enr?(pISO(S('cls'))||new Date()).toISOString():null};await run('DwSetClass',v,el,t('dw_saved'),'school')},
 dw_needs:d=>{const c=cv(d.id);st.f={needs:c.needs.filter(k=>NEEDS[k]),met:c.met.filter(k=>NEEDS[k])};needsDlg(d.id)},
 dw_needsok:async(d,el)=>{const n=st.f.needs||[];await run('DwSetNeeds',{id:d.id,needs:n,needsMet:(st.f.met||[]).filter(k=>n.includes(k))},el,t('dw_saved'),'checklist')},
 dw_cert:d=>{const c=cv(d.id);const y=new Date().getFullYear();const n=M.cv.filter(x=>x.certNo&&x.certNo.startsWith(y+'-')).length+1;st.f={cert:c.certNo||`${y}-${String(n).padStart(3,'0')}`};certDlg(d.id)},
 dw_certok:async(d,el)=>{if(!S('cert'))return certDlg(d.id,{cert:t('dw_e_cert')});await run('DwIssueCertificate',{id:d.id,certNo:S('cert')},el,t('dw_cert_saved'),'workspace_premium')},
 dw_certprint:d=>{const c=cv(d.id);const w=window.open('','_blank');if(!w){snack(t('dw_popup'),'error');return}w.document.open();w.document.write(certHtml(c,c.certNo||S('cert')));w.document.close()},
 dw_cvdel:d=>confirmDlg(t('dw_remove_q'),t('dw_remove_body'),t('dw_remove_btn'),'dw_cvdelok',{id:d.id}),
 dw_cvdelok:async(d,el)=>{const r=await run('DwDeleteConvert',{id:d.id},el,t('dw_removed'),'delete');if(r){st.page='main';st.tab='care';render()}},
 /* outreach events */
 dw_campnew:()=>{if(!canE())return;if(MH.view!=='dawah'){st.tab='outreach';go('dawah')}afterLoad(()=>openW(campWizard()))},
 dw_camp:d=>campView(d.id),
 dw_campok:async(d,el)=>{const e={};const close=owner();const when=atTime(S('date'),S('time'));if(S('name').length<3)e.name=t('dw_e_cname');if(!pISO(S('date')))e.date=t('dw_e_date');else if(!when)e.time=t('dw_e_time');
  const res=d.id&&(st.f.status==='done'||(camp(d.id).at<new Date()));const conv=res?intIn('conv',0,100000):0,cont=res?intIn('cont',0,100000):0,shah=res?intIn('shah',0,1000):0;
  if(res){if(conv==null)e.conv=t('dw_e_count');if(cont==null)e.cont=t('dw_e_count');if(shah==null)e.shah=t('dw_e_count')}
  if(Object.keys(e).length)return campDlg(d.id,e);
  const v={name:S('name'),kind:st.f.kind,startsAt:when.toISOString(),location:S('loc'),notes:S('notes')};if(S('lead'))v.leadId=S('lead');
  if(!d.id)await run('DwCreateCampaign',v,el,t('dw_c_created'),'campaign');
  else{const c=camp(d.id);delete v.leadId;const lead=S('lead');
   const ok=await busy(el,async()=>{await MH.db.m('DwUpdateCampaign',{...v,id:d.id,status:st.f.status||c.status,conversations:conv??c.conv,contacts:cont??c.cont,shahadas:shah??c.shah});
    if(lead!==c.lead)await MH.db.m(lead?'DwSetCampaignLead':'DwClearCampaignLead',lead?{id:d.id,leadId:lead}:{id:d.id})});
   if(ok){close();snack(t('dw_saved'),'campaign')}}},
 /* literature */
 dw_itemnew:()=>{st.f={name:'',kind:'quran',lang:'',qty:'0',low:'10'};if(MH.view!=='dawah'){st.tab='lit';go('dawah')}itemDlg('')},
 dw_item:d=>{const i=item(d.id);st.f={name:i.name,kind:i.kind,lang:i.lang,low:String(i.low),active:i.active};itemDlg(d.id)},
 dw_itemok:async(d,el)=>{const e={};const close=owner();const lowAt=intIn('low',0,100000);const qty=d.id?0:intIn('qty',0,100000);if(S('name').length<2)e.name=t('dw_e_iname');if(lowAt==null)e.low=t('dw_e_count');if(qty==null)e.qty=t('dw_e_count');
  if(Object.keys(e).length)return itemDlg(d.id,e);const v={name:S('name'),kind:st.f.kind,language:S('lang'),lowAt};
  if(d.id)return run('DwUpdateItem',{...v,id:d.id,active:!!st.f.active},el,t('dw_saved'),'menu_book');
  const ok=await busy(el,async()=>{const r=await MH.db.m('DwCreateItem',v);if(qty>0)await MH.db.m('DwMoveStock',{itemId:r.dwItem_insert.id,qty,reason:'received',movedAt:new Date().toISOString(),note:t('dw_start_stock')})});
  if(ok){close();snack(t('dw_i_created'),'menu_book')}},
 dw_move:d=>{const out=d.dir==='out';const lr=st.last.reason;st.f={qty:'',date:iso(today()),reason:out?(['distributed','given','adjusted'].includes(lr)?lr:'distributed'):'received',camp:out?(st.last.camp||''):'',note:''};moveDlg(d.id,d.dir)},
 dw_moveok:async(d,el)=>{const i=item(d.id);const e={};const q=intIn('qty',1,100000);const dt=pISO(S('date'));if(q==null)e.qty=t('dw_e_qty');else if(d.dir==='out'&&q>i.onHand)e.qty=t('dw_e_not_enough',{n:num(i.onHand)});if(!dt)e.date=t('dw_e_date');
  if(Object.keys(e).length)return moveDlg(d.id,d.dir,e);const v={itemId:d.id,qty:d.dir==='out'?-q:q,reason:st.f.reason,movedAt:dt.toISOString(),note:S('note')};if(d.dir==='out'&&S('camp'))v.campaignId=S('camp');
  st.last.reason=st.f.reason;if(d.dir==='out')st.last.camp=S('camp');const after=i.onHand+v.qty;await run('DwMoveStock',v,el,after<=i.low&&d.dir==='out'?t('dw_moved_low',{n:num(after)}):t('dw_moved',{n:num(after)}),after<=i.low&&d.dir==='out'?'warning':'inventory_2')},
 /* partners */
 dw_partnew:()=>{st.f={name:'',kind:'church',contact:'',ph:'',email:'',web:'',city:'',notes:''};if(MH.view!=='dawah'){st.tab='partners';go('dawah')}partEditDlg('')},
 dw_partner:d=>partnerDlg(d.id),
 dw_partedit:d=>{const p=partner(d.id);st.f={name:p.name,kind:p.kind,contact:p.contact,ph:p.ph,email:p.email,web:p.web,city:p.city,notes:p.notes,active:p.status==='active'};partEditDlg(d.id)},
 dw_partok:async(d,el)=>{const e={};if(S('name').length<2)e.name=t('dw_e_pname');if(S('email')&&!emailOk(S('email')))e.email=t('dw_e_email');if(!phoneOk(S('ph')))e.ph=t('dw_e_phone');
  if(Object.keys(e).length)return partEditDlg(d.id,e);const v={name:S('name'),kind:st.f.kind,contactName:S('contact'),email:S('email'),phone:S('ph'),website:S('web'),city:S('city'),notes:S('notes')};
  if(d.id)await run('DwUpdatePartner',{...v,id:d.id,status:st.f.active?'active':'inactive'},el,t('dw_saved'),'handshake');else await run('DwCreatePartner',v,el,t('dw_p_created'),'handshake')},
 dw_log:d=>{st.f={date:iso(today()),method:'meeting',summary:'',next:'',nextAt:''};logDlg(d.id)},
 dw_logok:async(d,el)=>{const e={};const dt=pISO(S('date'));const na=S('nextAt')?pISO(S('nextAt')):null;if(!dt)e.date=t('dw_e_date');if(S('summary').length<2)e.summary=t('dw_e_summary');if(S('nextAt')&&!na)e.nextAt=t('dw_e_date');
  if(Object.keys(e).length)return logDlg(d.id,e);const v={partnerId:d.id,contactedAt:dt.toISOString(),method:st.f.method,summary:S('summary'),nextStep:S('next')};if(na)v.nextAt=na.toISOString();
  const g=MH.dlgGen();const r=await MH.mutate('DwLogContact',v,{btn:el,success:t('dw_logged'),icon:'add_comment'});if(r){await fresh();sync();if(MH.dlgIsOpen()&&MH.dlgGen()===g)partnerDlg(d.id)}},
 dw_nsdone:async(d,el)=>{await run('DwDoneNextStep',{id:d.id},el,t('dw_ns_done'),'flag',false)},
 /* team */
 dw_memnew:d=>{st.f={name:'',g:'',ph:'',email:'',lang:'',roles:[d&&d.r==='mentor'?'mentor':'guide']};if(MH.view!=='dawah'){st.tab='team';go('dawah')}memDlg('')},
 dw_mem:d=>memView(d.id),
 dw_memedit:d=>{const x=mem(d.id);st.f={name:x.n,g:x.g,ph:x.ph,email:x.email,lang:x.lang,roles:[...(x.guide?['guide']:[]),...(x.mentor?['mentor']:[])],active:x.active};memDlg(d.id)},
 dw_memok:async(d,el)=>{const f=st.f,e={};if(S('name').length<2)e.name=t('dw_e_name');if(!['b','s'].includes(f.g))e.g=t('dw_e_gender');if(S('email')&&!emailOk(S('email')))e.email=t('dw_e_email');if(!phoneOk(S('ph')))e.ph=t('dw_e_phone');if(!(f.roles||[]).length)e.roles=t('dw_e_roles');
  if(Object.keys(e).length)return memDlg(d.id,e);const v={name:S('name'),gender:f.g,canGuide:f.roles.includes('guide'),canMentor:f.roles.includes('mentor'),languages:S('lang'),email:S('email'),phone:S('ph')};
  if(d.id)await run('DwUpdateMember',{...v,id:d.id,active:!!f.active},el,t('dw_saved'),'badge');else await run('DwCreateMember',v,el,t('dw_m_added',{n:v.name}),'badge')}
};

/* ---------- i18n ---------- */
const W={
dw_tab_visits:['Visits','الزيارات'],dw_tab_care:['New Muslims','المسلمون الجدد'],dw_tab_outreach:['Outreach','الأنشطة الدعوية'],dw_tab_lit:['Literature','المطبوعات'],dw_tab_partners:['Partners','الشركاء'],dw_tab_team:['Team','الفريق'],dw_tab_reports:['Reports','التقارير'],
dw_t_visitors:['Visitors this year','زوار هذا العام'],dw_t_incare:['New Muslims in care','مسلمون جدد قيد الرعاية'],dw_t_lit:['Literature given this year','مطبوعات وُزّعت هذا العام'],
dw_filter:['Filter','تصفية'],dw_none_here:['Nothing here right now.','لا شيء هنا حاليًا.'],dw_cancel:['Cancel','إلغاء'],dw_keep:['Keep','إبقاء'],dw_save:['Save','حفظ'],dw_done:['Done','تم'],dw_create:['Create','إنشاء'],dw_add:['Add','إضافة'],dw_edit:['Edit','تعديل'],dw_choose:['Choose…','اختر…'],dw_none_yet:['None for now','لا أحد الآن'],dw_err:['Something went wrong. Try again.','حدث خطأ. حاول مرة أخرى.'],dw_saved:['Saved','تم الحفظ'],
dw_portal_t:['Visit request form','نموذج طلب زيارة'],dw_portal_s:['Schools, interfaith groups, media and individuals use this form to ask for a tour or visit. Use it too when someone calls.','تستخدم المدارس ومجموعات الأديان الأخرى ووسائل الإعلام والأفراد هذا النموذج لطلب جولة أو زيارة. استخدمه أيضًا عند تلقي اتصال هاتفي.'],dw_req_open:['Request a visit','طلب زيارة'],
dw_e_visits:['No visit requests yet','لا توجد طلبات زيارة بعد'],dw_e_visits_s:['Requests from the public form appear here, ready to schedule with a guide.','تظهر هنا الطلبات الواردة من النموذج العام، جاهزة للجدولة مع مرشد.'],
dw_vc_new:['Requests','الطلبات'],dw_vc_scheduled:['Scheduled','المجدولة'],dw_vc_done:['Completed','المكتملة'],dw_vc_closed:['Declined or cancelled','المرفوضة أو الملغاة'],
dw_vs_new:['New request','طلب جديد'],dw_vs_scheduled:['Scheduled','مجدولة'],dw_vs_done:['Completed','مكتملة'],dw_vs_declined:['Declined','مرفوضة'],dw_vs_cancelled:['Cancelled','ملغاة'],
dw_vs_ok_declined:['Request declined','رُفض الطلب'],dw_vs_ok_cancelled:['Visit cancelled','أُلغيت الزيارة'],dw_vs_ok_new:['Request reopened','أُعيد فتح الطلب'],
dw_schedule:['Schedule','جدولة'],dw_reschedule:['Change time','تغيير الموعد'],dw_mark_done:['Mark done','وضع علامة تم'],dw_followup:['Follow up','متابعة'],dw_decline:['Decline','رفض'],dw_cancel_visit:['Cancel visit','إلغاء الزيارة'],dw_reopen:['Reopen','إعادة فتح'],
dw_people_n:['{n} people','عدد الأشخاص: {n}'],dw_host_x:['Host: {n}','المضيف: {n}'],dw_date_passed:['Date passed','فات الموعد'],dw_fu_waiting:['Visitors waiting for a follow-up: {n}','زوار بانتظار المتابعة: {n}'],
dw_req_t:['Request a visit','طلب زيارة'],dw_req_note:['This is the same form your public visit link uses. Anyone can send it; it only creates a new request for your team.','هذا هو النموذج نفسه الذي يستخدمه رابط الزيارة العام. يمكن لأي شخص إرساله، وهو ينشئ طلبًا جديدًا لفريقك فقط.'],
dw_who:['Who is visiting?','من الزائر؟'],dw_group_name:['School or group name','اسم المدرسة أو المجموعة'],dw_group_h:['For example: Lincoln Middle School, grade 7','مثال: مدرسة لينكولن المتوسطة، الصف السابع'],dw_your_name:['Contact name','اسم جهة التواصل'],dw_email:['Email','البريد الإلكتروني'],dw_phone:['Phone','الهاتف'],dw_phone_opt:['Phone (optional)','الهاتف (اختياري)'],dw_email_opt:['Email (optional)','البريد الإلكتروني (اختياري)'],
dw_pref_date:['Preferred date','التاريخ المفضل'],dw_pref_time:['Preferred time','الوقت المفضل'],dw_group_size:['Number of people','عدد الأشخاص'],dw_ages:['Ages','الأعمار'],dw_language_opt:['Language (optional)','اللغة (اختياري)'],dw_language_h:['If you would like the tour in a language other than English','إذا رغبتم في جولة بلغة غير الإنجليزية'],dw_language:['Language','اللغة'],
dw_access_opt:['Accessibility needs (optional)','احتياجات إمكانية الوصول (اختياري)'],dw_access_h:['For example: wheelchair access, interpreter','مثال: ممر للكراسي المتحركة، مترجم'],dw_access:['Accessibility','إمكانية الوصول'],dw_msg_opt:['What would you like to learn? (optional)','ما الذي تودّون معرفته؟ (اختياري)'],dw_msg_h:['Topics, questions or the purpose of the visit','موضوعات أو أسئلة أو هدف الزيارة'],dw_message:['Message','الرسالة'],
dw_send_req:['Send request','إرسال الطلب'],dw_req_sent_t:['Request sent','أُرسل الطلب'],dw_req_sent:['Thank you. Your request was received.','شكرًا لكم. استُلم طلبكم.'],dw_req_sent_s:['The outreach team will contact you to confirm a time. Email confirmations are not connected yet.','سيتواصل معكم فريق الدعوة لتأكيد الموعد. رسائل التأكيد عبر البريد غير مفعّلة بعد.'],
dw_scheduled_for:['Scheduled for','موعد الزيارة'],dw_attended_n:['{n} attended','الحضور: {n}'],dw_host:['Host or guide','المضيف أو المرشد'],dw_contact:['Contact','التواصل'],dw_outcome:['How it went','كيف سارت الزيارة'],dw_contact_locked:['Contact details are visible to people with Edit access.','تظهر بيانات التواصل لمن لديهم صلاحية التعديل.'],dw_received_on:['Request received {d}','استُلم الطلب في {d}'],
dw_schedule_t:['Schedule the visit','جدولة الزيارة'],dw_asked_for:['asked for {d}','الموعد المطلوب {d}'],dw_date:['Date','التاريخ'],dw_time:['Time','الوقت'],dw_no_guides:['No active guides yet. Add one in the Team tab and mark them as a tour guide.','لا يوجد مرشدون نشطون بعد. أضف مرشدًا من تبويب الفريق.'],
dw_confirm_manual:['Confirmation emails are not connected yet. Contact the visitor yourself to confirm: {c}','رسائل التأكيد غير مفعّلة بعد. تواصل مع الزائر بنفسك للتأكيد: {c}'],dw_sched_ok:['Visit scheduled for {d}','جُدولت الزيارة في {d}'],
dw_done_t:['Mark the visit done','إتمام الزيارة'],dw_attended:['How many people came?','كم عدد الحضور؟'],dw_outcome_opt:['How it went (optional)','كيف سارت الزيارة (اختياري)'],dw_outcome_h:['Questions asked, materials given, anything to remember','الأسئلة المطروحة والمواد المقدَّمة وما يستحق التذكر'],
dw_fu_ok:['They agreed to a follow-up','وافقوا على المتابعة'],dw_fu_ok_h:['A thank-you call or email, and an invitation to come again','مكالمة أو رسالة شكر ودعوة للعودة'],dw_fu_on:['Follow up by','موعد المتابعة'],dw_done_ok:['Visit completed · {n} visitors','اكتملت الزيارة · عدد الزوار: {n}'],
dw_not_connected:['Email and text sending are not connected yet. Call or write to them yourself, then record it here.','إرسال البريد والرسائل النصية غير مفعّل بعد. اتصل بهم أو راسلهم بنفسك ثم سجّل ذلك هنا.'],dw_fu_note:['What happened?','ماذا جرى؟'],dw_fu_note_h:['For example: thank-you call, invited them to the open house','مثال: مكالمة شكر، ودعوة إلى اليوم المفتوح'],dw_fu_ok_saved:['Follow-up recorded','سُجّلت المتابعة'],
dw_care_priv:['Private records. Only people with Edit access see this tab. Some new Muslims keep their faith private from family or employer: always follow each person\'s contact preference.','سجلات خاصة. يرى هذا التبويب أصحاب صلاحية التعديل فقط. بعض المسلمين الجدد يُخفون إسلامهم عن الأسرة أو جهة العمل: التزم دائمًا بطريقة التواصل التي يفضّلها كل شخص.'],
dw_e_cv:['No new Muslims recorded yet','لا يوجد مسلمون جدد مسجّلون بعد'],dw_e_cv_s:['When someone takes their shahada, record it here to plan a mentor, follow-ups and a basics class.','عندما ينطق أحدهم بالشهادتين، سجّل ذلك هنا لتعيين مرشد وخطة متابعة ودروس للمبتدئين.'],
dw_cc_due:['Follow-ups due','متابعات مستحقة'],dw_cc_active:['In care','قيد الرعاية'],dw_cc_nomentor:['Needs a mentor','بحاجة إلى مرشد'],dw_cc_all:['All','الكل'],dw_e_due:['All caught up','لا متابعات متأخرة'],dw_e_due_s:['Follow-ups due in the next 7 days appear here.','تظهر هنا المتابعات المستحقة خلال الأيام السبعة القادمة.'],
dw_search_cv:['Search by name or email','ابحث بالاسم أو البريد'],dw_shahada_on:['Shahada {d}','الشهادة {d}'],dw_mentor_x:['Mentor: {n}','المرشد: {n}'],dw_no_mentor:['No mentor yet','لا مرشد بعد'],dw_class_pct:['Basics class {n}%','دروس المبتدئين {n}%'],
dw_overdue:['Overdue','متأخرة'],dw_due_d:['Due {d}','مستحقة {d}'],dw_done_d:['Done {d}','تمت {d}'],dw_skipped:['Skipped','تم تخطيها'],dw_record:['Record','تسجيل'],
dw_cs_active:['In care','قيد الرعاية'],dw_cs_paused:['Paused','متوقفة مؤقتًا'],dw_cs_moved:['Moved away','انتقل'],dw_cs_lost:['Out of touch','انقطع التواصل'],
dw_cs_active_h:['Follow-ups and mentoring are ongoing.','المتابعة والإرشاد مستمران.'],dw_cs_paused_h:['They asked for a break; follow-ups stay on the list.','طلب استراحة؛ تبقى المتابعات في القائمة.'],dw_cs_moved_h:['They moved to another city. Their follow-ups leave the due list.','انتقل إلى مدينة أخرى. تُزال متابعاته من قائمة المستحقات.'],dw_cs_lost_h:['Several attempts have not reached them.','لم تنجح عدة محاولات للتواصل معه.'],
dw_priv_open:['Open','علني'],dw_priv_discreet:['Discreet','متحفّظ'],dw_priv_private:['Private','سرّي'],
dw_priv_open_h:['Happy to be welcomed publicly.','لا مانع من الترحيب به علنًا.'],dw_priv_discreet_h:['Do not announce. Contact only the way they chose.','لا يُعلَن عنه. التواصل بالطريقة التي اختارها فقط.'],dw_priv_private_h:['Family or employer do not know. Never call a home number, send mail or share photos.','لا تعلم الأسرة أو جهة العمل. لا اتصال بهاتف المنزل ولا بريد ولا مشاركة صور.'],
dw_pref_any:['Any way','أي وسيلة'],dw_pref_text:['Text only','رسائل نصية فقط'],dw_pref_call:['Phone call','مكالمة هاتفية'],dw_pref_email:['Email only','البريد الإلكتروني فقط'],dw_pref_inperson:['In person only','حضوريًا فقط'],dw_pref_is:['Contact: {p}','التواصل: {p}'],
dw_src_visit:['Masjid visit or tour','زيارة أو جولة في المسجد'],dw_src_booth:['Outreach booth or event','طاولة أو فعالية دعوية'],dw_src_hotline:['Hotline or referral','خط هاتفي أو إحالة'],dw_src_walkin:['Walked in','حضر إلى المسجد'],dw_src_online:['Online','عبر الإنترنت'],dw_src_friend:['Friend or family','صديق أو قريب'],dw_src_other:['Other','أخرى'],
dw_sec_record:['Shahada record','سجل الشهادة'],dw_sec_mentor:['Mentor','المرشد'],dw_sec_class:['Basics class','دروس المبتدئين'],dw_sec_needs:['Needs','الاحتياجات'],dw_sec_follow:['Follow-up plan','خطة المتابعة'],
dw_follow_h:['Check in after 1 week, 1 month, 3, 6 and 12 months. The mentor usually makes these contacts.','تواصل بعد أسبوع وشهر و3 و6 و12 شهرًا. يتولى المرشد عادةً هذه المتابعات.'],
dw_full_name:['Full name','الاسم الكامل'],dw_shahada_date:['Shahada date','تاريخ الشهادة'],dw_witnesses:['Witnesses','الشهود'],dw_none_recorded:['None recorded','لم يُسجَّل أحد'],dw_certificate:['Certificate','الشهادة المكتوبة'],dw_cert_issued:['No. {n}, issued {d}','رقم {n}، صدرت في {d}'],dw_cert_not:['Not issued','لم تصدر'],
dw_source:['How they came to Islam with us','كيف تعرّف على الإسلام عندنا'],dw_consent:['Consent','الموافقة'],dw_consent_on:['Agreed to this record on {d}','وافق على حفظ هذا السجل في {d}'],dw_notes:['Notes','ملاحظات'],dw_change_status:['Change status','تغيير الحالة'],
dw_no_mentor_s:['Match a mentor of the same gender who can check in and help with prayer and community.','عيّن مرشدًا من الجنس نفسه يتابع ويساعد في الصلاة والتعرف على المجتمع.'],dw_match_mentor:['Match a mentor','تعيين مرشد'],dw_change_mentor:['Change mentor','تغيير المرشد'],dw_unmatch:['Unmatch','إلغاء التعيين'],dw_match:['Match','تعيين'],
dw_class_since:['Started {d} · {a} of {b} lessons','بدأ في {d} · {a} من {b} دروس'],dw_class_not:['Not enrolled yet','لم يلتحق بعد'],dw_update_class:['Update class progress','تحديث تقدّم الدروس'],dw_no_needs:['No needs recorded','لا احتياجات مسجّلة'],dw_update_needs:['Update needs','تحديث الاحتياجات'],
dw_add_touch:['Add a check-in','إضافة متابعة'],dw_remove_t:['Remove this record','حذف هذا السجل'],dw_remove_s:['If the person asks you to delete their information, remove the record and its follow-ups. This cannot be undone.','إذا طلب الشخص حذف بياناته، احذف السجل ومتابعاته. لا يمكن التراجع عن ذلك.'],dw_remove_btn:['Remove record','حذف السجل'],
dw_remove_q:['Remove this record?','حذف هذا السجل؟'],dw_remove_body:['The shahada record, follow-ups and notes are deleted for good.','سيُحذف سجل الشهادة والمتابعات والملاحظات نهائيًا.'],dw_removed:['Record removed','حُذف السجل'],
dw_cv_new:['Record a new Muslim','تسجيل مسلم جديد'],dw_cv_edit:['Edit record','تعديل السجل'],dw_cv_save:['Save record','حفظ السجل'],dw_cv_saved:['Record saved · follow-ups planned','حُفظ السجل · وُضعت خطة المتابعة'],
dw_cv_intro:['Ask first. Explain that the masjid keeps this record only to support them, that only the care team sees it, and that they can ask to delete it.','استأذن أولًا. وضّح أن المسجد يحفظ هذا السجل لدعمه فقط، وأن فريق الرعاية وحده يطّلع عليه، وأن له أن يطلب حذفه.'],
dw_pref_name_opt:['Preferred or Muslim name (optional)','الاسم المفضّل أو الاسم الإسلامي (اختياري)'],dw_pref_name_h:['Used in lists and greetings, if they chose one','يُستخدم في القوائم والتحية إن اختاره'],dw_gender:['Gender','الجنس'],dw_brother:['Brother','أخ'],dw_sister:['Sister','أخت'],
dw_gender_change:['Changing this unmatches the current mentor, because mentors are always the same gender.','تغيير هذا يلغي تعيين المرشد الحالي، لأن المرشد يكون دائمًا من الجنس نفسه.'],
dw_witness1:['Witness 1 (optional)','الشاهد الأول (اختياري)'],dw_witness2:['Witness 2 (optional)','الشاهد الثاني (اختياري)'],dw_witness_h:['Recorded for the certificate. Ask your imam what your masjid requires.','تُسجَّل لأجل الشهادة المكتوبة. اسأل إمام المسجد عمّا يشترطه مسجدكم.'],
dw_contact_pref:['How to contact them','طريقة التواصل'],dw_privacy:['Privacy','الخصوصية'],dw_notes_opt:['Notes (optional)','ملاحظات (اختياري)'],dw_notes_h:['Only what helps the care team. Avoid health or family details they did not share for this purpose.','ما يفيد فريق الرعاية فقط. تجنّب تفاصيل صحية أو أسرية لم يشاركها لهذا الغرض.'],
dw_consent_ok:['They agreed that the masjid may keep this record to support them.','وافق على أن يحفظ المسجد هذا السجل لدعمه.'],
dw_unmatch_q:['Unmatch the mentor?','إلغاء تعيين المرشد؟'],dw_unmatch_body:['{n} will no longer be listed as this person\'s mentor.','لن يظهر {n} مرشدًا لهذا الشخص بعد الآن.'],dw_unmatched:['Mentor unmatched','أُلغي تعيين المرشد'],dw_matched:['{n} is now the mentor','أصبح {n} المرشد'],
dw_match_rule_b:['Brothers are matched with brother mentors. The list shows who has the fewest mentees first.','يُعيَّن للأخ مرشد من الإخوة. تظهر في الأعلى الأقل عددًا من المتابَعين.'],dw_match_rule_s:['Sisters are matched with sister mentors. The list shows who has the fewest mentees first.','تُعيَّن للأخت مرشدة من الأخوات. تظهر في الأعلى الأقل عددًا من المتابَعات.'],
dw_no_mentor_b:['No brother on the team can mentor yet. Add one in the Team tab.','لا يوجد أخ في الفريق مؤهَّل للإرشاد بعد. أضف واحدًا من تبويب الفريق.'],dw_no_mentor_s2:['No sister on the team can mentor yet. Add one in the Team tab.','لا توجد أخت في الفريق مؤهَّلة للإرشاد بعد. أضف واحدة من تبويب الفريق.'],
dw_how_reached:['How did you reach them?','كيف تواصلت معه؟'],dw_connected_q:['Still connected to the community?','هل ما زال على صلة بالمجتمع؟'],dw_touch_h:['How they are doing, questions, what they need next','كيف حاله، وأسئلته، وما يحتاجه لاحقًا'],dw_skip:['Skip','تخطٍّ'],
dw_m_call:['Call','مكالمة'],dw_m_text:['Text','رسالة'],dw_m_meet:['Met','لقاء'],dw_m_visit:['Visit','زيارة'],dw_m_email:['Email','بريد'],dw_conn_yes:['Yes','نعم'],dw_conn_no:['No','لا'],dw_conn_unsure:['Not sure','غير متأكد'],
dw_touch_saved:['Check-in recorded','سُجّلت المتابعة'],dw_touch_skipped:['Check-in skipped','تم تخطي المتابعة'],dw_due_on:['Due on','تاريخ الاستحقاق'],dw_purpose_opt:['Purpose (optional)','الغرض (اختياري)'],dw_touch_added:['Check-in added for {d}','أُضيفت متابعة في {d}'],
dw_enrolled:['Enrolled in a basics class','ملتحق بدروس المبتدئين'],dw_enrolled_h:['A beginner course on belief, prayer and daily practice','دورة للمبتدئين في العقيدة والصلاة والعبادات اليومية'],dw_class_start:['Started on','تاريخ البدء'],dw_lessons_done:['Lessons completed','الدروس المكتملة'],
dw_needs_has:['What they need','ما يحتاجه'],dw_needs_met:['Already provided','ما تم توفيره'],dw_needs_h:['Quran and literature you hand out can also be recorded as stock out in the Literature tab.','يمكن أيضًا تسجيل المصاحف والمطبوعات المقدَّمة كصرف من المخزون في تبويب المطبوعات.'],
dw_cert_title_en:['Certificate of Shahada','Certificate of Shahada'],dw_cert_title_ar:['شهادة إسلام','شهادة إسلام'],dw_cert_witness_en:['Witness','Witness'],dw_cert_witness_ar:['الشاهد','الشاهد'],dw_cert_sign_en:['Imam or authorized representative','Imam or authorized representative'],dw_cert_sign_ar:['الإمام أو الممثل المعتمد','الإمام أو الممثل المعتمد'],dw_cert_no_en:['Certificate no.','Certificate no.'],dw_cert_no_ar:['رقم الشهادة','رقم الشهادة'],
dw_cert_no:['Certificate number','رقم الشهادة'],dw_cert_no_h:['Suggested from this year\'s count. Change it to match your register.','مقترح حسب عدد هذا العام. عدّله ليطابق سجلّكم.'],dw_print:['Print','طباعة'],dw_mark_issued:['Mark as issued','تسجيل الإصدار'],dw_cert_saved:['Certificate recorded as issued','سُجّل إصدار الشهادة'],
dw_cert_witness_note:['Check the wording and witness requirements with your imam. Some agencies, for example for Hajj or Umrah visas, ask for a certificate signed by a recognized Islamic center.','راجع الصياغة وشروط الشهود مع إمام المسجد. تطلب بعض الجهات، مثل تأشيرات الحج والعمرة، شهادة موقّعة من مركز إسلامي معتمد.'],dw_popup:['Your browser blocked the print window. Allow pop-ups for this site and try again.','حظر المتصفح نافذة الطباعة. اسمح بالنوافذ المنبثقة لهذا الموقع وحاول مرة أخرى.'],
dw_e_camps:['No outreach events yet','لا توجد أنشطة دعوية بعد'],dw_e_camps_s:['Plan a dawah booth, campus table, interfaith dialogue or Quran distribution, then record how it went.','خطّط لطاولة دعوية أو نشاط جامعي أو حوار بين الأديان أو توزيع مصاحف، ثم سجّل النتائج.'],
dw_oc_upcoming:['Planned','المخطط لها'],dw_oc_past:['Past','السابقة'],dw_oc_all:['All','الكل'],dw_os_planned:['Planned','مخطط له'],dw_os_done:['Done','تم'],dw_os_cancelled:['Cancelled','ملغى'],dw_add_results:['Add results','أضف النتائج'],
dw_lead_x:['Lead: {n}','المسؤول: {n}'],dw_conv_n:['{n} conversations','المحادثات: {n}'],dw_cont_n:['{n} contacts','جهات التواصل: {n}'],dw_lit_n:['{n} items given','المطبوعات الموزعة: {n}'],dw_shah_n:['{n} shahadas','الشهادات: {n}'],
dw_c_new:['New outreach event','نشاط دعوي جديد'],dw_c_edit:['Edit outreach event','تعديل النشاط الدعوي'],dw_c_name:['Name','الاسم'],dw_c_name_h:['For example: Farmers market dawah table','مثال: طاولة دعوية في سوق المزارعين'],dw_kind:['Type','النوع'],dw_where_opt:['Where (optional)','المكان (اختياري)'],dw_where:['Where','المكان'],dw_lead:['Lead','المسؤول'],dw_status:['Status','الحالة'],
dw_results:['Results','النتائج'],dw_results_h:['Rough counts are fine.','تكفي الأعداد التقريبية.'],dw_conversations:['Conversations','المحادثات'],dw_contacts:['Contacts collected','جهات تواصل'],dw_shahadas:['Shahadas','الشهادات'],dw_c_created:['Outreach event created','أُنشئ النشاط الدعوي'],
dw_e_items:['No literature yet','لا توجد مطبوعات بعد'],dw_e_items_s:['Add the Qurans, books and pamphlets you give out to track stock and get low-stock alerts.','أضف المصاحف والكتب والكتيبات التي توزعونها لمتابعة المخزون وتنبيهات النقص.'],
dw_low_banner:['Running low on {n} items. Reorder before your next event.','عدد الأصناف القاربة على النفاد: {n}. اطلب كمية جديدة قبل النشاط القادم.'],dw_low:['Low stock','مخزون منخفض'],dw_inactive:['Inactive','غير نشط'],dw_stock_in:['Stock in','إضافة للمخزون'],dw_stock_out:['Stock out','صرف من المخزون'],dw_recent_moves:['Recent stock changes','آخر حركات المخزون'],dw_no_moves:['No stock changes yet.','لا حركات مخزون بعد.'],
dw_r_received:['Received','استلام'],dw_r_distributed:['Distributed','توزيع'],dw_r_given:['Given to a person','تسليم لشخص'],dw_r_adjusted:['Count correction','تصحيح الجرد'],
dw_i_new:['Add literature','إضافة مطبوعات'],dw_i_edit:['Edit literature','تعديل المطبوعات'],dw_i_name:['Title','العنوان'],dw_i_name_h:['For example: The Clear Quran (English translation)','مثال: ترجمة معاني القرآن الكريم بالإنجليزية'],dw_start_qty:['Copies on hand now','النسخ المتوفرة الآن'],dw_low_at:['Alert when at or below','التنبيه عند الوصول إلى'],dw_low_h:['You get a low-stock alert at this count','يظهر تنبيه النقص عند هذا العدد'],
dw_active:['Active','نشط'],dw_item_active_h:['Turn off to hide an item you no longer stock','أوقفه لإخفاء صنف لم تعد توفّره'],dw_i_created:['Literature added','أُضيفت المطبوعات'],dw_start_stock:['Starting stock','المخزون الافتتاحي'],dw_on_hand:['On hand','المتوفر'],dw_on_hand_n:['On hand: {n}','المتوفر: {n}'],
dw_quantity:['Quantity','الكمية'],dw_reason:['Reason','السبب'],dw_at_event_opt:['At an outreach event (optional)','في نشاط دعوي (اختياري)'],dw_moved:['Stock updated · {n} on hand','حُدّث المخزون · المتوفر {n}'],dw_moved_low:['Stock updated · only {n} left, time to reorder','حُدّث المخزون · تبقّى {n} فقط، حان وقت الطلب'],
dw_e_partners:['No partners yet','لا يوجد شركاء بعد'],dw_e_partners_s:['Keep a directory of churches, synagogues, schools, councils and media contacts, with a log of every conversation.','احتفظ بدليل للكنائس والكنُس والمدارس والمجالس ووسائل الإعلام، مع سجل لكل تواصل.'],
dw_next_steps:['Next steps due','الخطوات التالية المستحقة'],dw_last_contact:['Last contact {d}','آخر تواصل {d}'],dw_never_contacted:['No contact logged yet','لم يُسجَّل تواصل بعد'],dw_ns_done:['Next step done','تمت الخطوة التالية'],
dw_contact_person:['Contact person','الشخص المسؤول'],dw_contact_person_opt:['Contact person (optional)','الشخص المسؤول (اختياري)'],dw_website:['Website','الموقع'],dw_website_opt:['Website (optional)','الموقع (اختياري)'],dw_city:['City','المدينة'],dw_city_opt:['City (optional)','المدينة (اختياري)'],
dw_contact_log:['Contact log','سجل التواصل'],dw_next_x:['Next: {s}','التالي: {s}'],dw_done_tag:['Done','تم'],dw_open_tag:['Open','مفتوح'],dw_log_contact:['Log contact','تسجيل تواصل'],
dw_p_new:['Add partner','إضافة شريك'],dw_p_edit:['Edit partner','تعديل الشريك'],dw_p_name:['Organization name','اسم الجهة'],dw_partner_active_h:['Turn off for partners you no longer work with','أوقفه للشركاء الذين لم تعد تتعامل معهم'],dw_p_created:['Partner added','أُضيف الشريك'],
dw_how:['How','الطريقة'],dw_summary:['What was discussed','ما الذي نوقش'],dw_summary_h:['A sentence or two is enough','تكفي جملة أو جملتان'],dw_next_opt:['Next step (optional)','الخطوة التالية (اختياري)'],dw_next_on:['Next step by','موعد الخطوة التالية'],dw_logged:['Contact logged','سُجّل التواصل'],
dw_e_team:['No outreach team yet','لا يوجد فريق دعوة بعد'],dw_e_team_s:['Add the guides who host visits and the mentors who support new Muslims.','أضف المرشدين الذين يستضيفون الزيارات والمرشدين الذين يدعمون المسلمين الجدد.'],
dw_team_h:['Guides host visits and tours. Mentors support new Muslims of the same gender.','يستضيف المرشدون الزيارات والجولات، ويدعم المرشدون المسلمين الجدد من الجنس نفسه.'],dw_guide:['Tour guide','مرشد جولات'],dw_mentor:['Mentor','مرشد للمسلمين الجدد'],dw_mentees_n:['{n} mentees','المتابَعون: {n}'],
dw_m_new:['Add team member','إضافة عضو للفريق'],dw_m_edit:['Edit team member','تعديل عضو الفريق'],dw_languages_opt:['Languages (optional)','اللغات (اختياري)'],dw_languages_h:['For example: English, Spanish','مثال: الإنجليزية، الإسبانية'],dw_languages:['Languages','اللغات'],
dw_roles:['Roles','الأدوار'],dw_guide_role:['Hosts visits and tours','يستضيف الزيارات والجولات'],dw_mentor_role:['Mentors new Muslims','يرشد المسلمين الجدد'],dw_mem_active_h:['Turn off when someone steps back; their history stays','أوقفه عند تنحّي العضو؛ يبقى سجلّه'],dw_m_added:['{n} added to the team','أُضيف {n} إلى الفريق'],
dw_upcoming_tours:['Upcoming visits','الزيارات القادمة'],dw_mentees:['Mentees','المتابَعون'],
dw_rs_month:['This month','هذا الشهر'],dw_rs_year:['This year','هذا العام'],dw_rs_all:['All time','منذ البداية'],
dw_rp_visitors:['Visitors served','الزوار المستقبَلون'],dw_rp_visits_n:['{n} visits completed','الزيارات المكتملة: {n}'],dw_rp_conv:['Outreach conversations','محادثات دعوية'],dw_rp_events_n:['{n} events with results','أنشطة بنتائج مسجّلة: {n}'],dw_rp_lit:['Literature distributed','المطبوعات الموزّعة'],
dw_rp_supported:['New Muslims supported','المسلمون الجدد المدعومون'],dw_rp_new_n:['{n} new shahadas recorded · {s} at outreach events','شهادات جديدة مسجّلة: {n} · في الأنشطة الدعوية: {s}'],dw_rp_retained:['Retained at 12 months','الثبات بعد 12 شهرًا'],dw_rp_ret_of:['{a} of {b} still connected at the 1-year check-in','{a} من {b} ما زالوا على صلة عند متابعة السنة'],
dw_rp_care_locked:['New Muslim figures are visible to people with Edit access.','تظهر أرقام المسلمين الجدد لأصحاب صلاحية التعديل.'],dw_rp_by_kind:['Visitors by group type','الزوار حسب نوع المجموعة'],dw_rp_by_item:['Literature by title','المطبوعات حسب العنوان'],dw_rp_none:['No data for this period.','لا بيانات لهذه الفترة.'],
dw_rp_def:['Supported: shahada recorded or a follow-up done in the period. Retained: of everyone whose shahada was over a year ago (not moved away), those marked still connected at the 1-year check-in.','المدعومون: من سُجّلت شهادتهم أو تمت متابعتهم خلال الفترة. الثبات: من بين من مضى على شهادتهم أكثر من سنة (عدا من انتقل)، من سُجّل أنهم ما زالوا على صلة عند متابعة السنة.'],
dw_e_group:['Enter the school or group name','أدخل اسم المدرسة أو المجموعة'],dw_e_name:['Enter a full name (at least 2 letters)','أدخل الاسم الكامل (حرفان على الأقل)'],dw_e_email:['Enter an email like name@example.com','أدخل بريدًا مثل name@example.com'],dw_e_phone:['Enter a 10-digit phone number, or leave it empty','أدخل رقم هاتف من 10 أرقام، أو اتركه فارغًا'],
dw_e_date:['Pick a date','اختر تاريخًا'],dw_e_future:['Pick a date after today','اختر تاريخًا بعد اليوم'],dw_e_past:['The shahada date cannot be in the future','لا يمكن أن يكون تاريخ الشهادة في المستقبل'],dw_e_time:['Pick a time','اختر وقتًا'],dw_e_size:['Enter how many people, from 1 to 500','أدخل عدد الأشخاص من 1 إلى 500'],
dw_e_host:['Choose who will host the visit','اختر من سيستضيف الزيارة'],dw_e_att:['Enter a number, 0 or more','أدخل رقمًا، صفرًا أو أكثر'],dw_e_fu_note:['Write a short note about the follow-up','اكتب ملاحظة قصيرة عن المتابعة'],dw_e_gender:['Choose brother or sister','اختر أخ أو أخت'],
dw_e_consent:['Ask for their permission first. Without it, do not keep a record.','استأذنه أولًا. دون موافقته لا تحفظ سجلًا.'],dw_e_method:['Choose how you reached them, or skip this check-in','اختر طريقة التواصل، أو تخطَّ هذه المتابعة'],dw_e_cert:['Enter a certificate number','أدخل رقم الشهادة'],
dw_e_cname:['Enter a name (at least 3 letters)','أدخل اسمًا (3 أحرف على الأقل)'],dw_e_count:['Enter a whole number, 0 or more','أدخل عددًا صحيحًا، صفرًا أو أكثر'],dw_e_iname:['Enter the title','أدخل العنوان'],dw_e_qty:['Enter a quantity of 1 or more','أدخل كمية من 1 فأكثر'],dw_e_not_enough:['Only {n} on hand. Lower the quantity, or record stock in first.','المتوفر {n} فقط. قلّل الكمية أو سجّل إضافة للمخزون أولًا.'],
dw_e_pname:['Enter the organization name','أدخل اسم الجهة'],dw_e_summary:['Write what was discussed','اكتب ما الذي نوقش'],dw_e_roles:['Choose at least one role','اختر دورًا واحدًا على الأقل'],
dw_att_visit:['Visit request: {n}','طلب زيارة: {n}'],dw_att_touch:['{s} due','{s} مستحقة'],dw_private_rec:['Private record · open New Muslims to see','سجل خاص · افتح تبويب المسلمين الجدد للاطلاع'],dw_att_fu:['Follow up with {n}','تابع مع {n}'],dw_att_low:['Low stock: {n}','مخزون منخفض: {n}'],dw_att_low_s:['{n} left','المتبقي {n}'],dw_att_ns:['Partner next step: {s}','خطوة تالية مع شريك: {s}'],
dw_review:['Review','مراجعة'],dw_h_requests:['Visit requests','طلبات الزيارة'],dw_summary_line:['{v} visit requests · {e} planned outreach events','طلبات زيارة: {v} · أنشطة دعوية مخططة: {e}'],
dw_files_cv:['Certificate and documents','الشهادة والمستندات'],dw_files_visit:['Letters and forms','الخطابات والنماذج'],dw_files_partner:['Letters and agreements','الخطابات والاتفاقيات'],dw_files_camp:['Photos, permits and flyers','الصور والتصاريح والإعلانات'],
dw_wz_consent:['Ask first','الاستئذان أولًا'],dw_wz_consent_h:['Only people with Edit access to Dawah see these records. Nothing is announced or shared unless the person agrees.','لا يطّلع على هذه السجلات إلا أصحاب صلاحية التعديل في الدعوة. لا يُعلَن شيء ولا يُشارَك إلا بموافقة الشخص.'],
dw_wz_consent_yes:['Agreed today','وافق اليوم'],dw_wz_consent_note:['Their rights','حقوقه'],dw_wz_consent_note_v:['They can ask to see or delete this record at any time.','له أن يطلب الاطلاع على السجل أو حذفه في أي وقت.'],
dw_wz_privacy:['Privacy and contact','الخصوصية والتواصل'],dw_wz_privacy_s:['Agree together how open they want to be, and the one way the care team may contact them.','اتفقا معًا على مدى العلنية التي يريدها، وعلى طريقة التواصل التي يقبلها مع فريق الرعاية.'],
dw_wz_pref_private:['For a private record, use only the way they agreed to. Never call a shared or home number.','في السجل السرّي استخدم الطريقة التي وافق عليها فقط، ولا تتصل برقم مشترك أو بهاتف المنزل.'],
dw_e_pref_private:['For a private record, choose the one way they agreed to be contacted','في السجل السرّي اختر الطريقة الوحيدة التي وافق عليها للتواصل'],dw_e_need_phone:['Add their phone number, or choose another way to contact them','أضف رقم هاتفه، أو اختر طريقة تواصل أخرى'],dw_e_need_email:['Add their email, or choose another way to contact them','أضف بريده الإلكتروني، أو اختر طريقة تواصل أخرى'],
dw_wz_mentor_s:['A mentor of the same gender checks in, helps with prayer and introduces them to the community.','يتابعه مرشد من الجنس نفسه، ويساعده في الصلاة، ويعرّفه على المجتمع.'],dw_wz_matched:['Matched with','المرشد المعيَّن'],
dw_wz_later:['Match later','التعيين لاحقًا'],dw_wz_later_s:['You can match a mentor from the record at any time.','يمكنك تعيين مرشد من السجل في أي وقت.'],dw_e_mentor:['Choose an active mentor of the same gender, or match later','اختر مرشدًا نشطًا من الجنس نفسه، أو عيّنه لاحقًا'],
dw_wz_will_skip:['Already passed · will be marked skipped','فات موعدها · ستُسجَّل متخطّاة'],dw_wz_skip_past:['Mark the {n} past check-ins as skipped','تسجيل المتابعات الفائتة ({n}) متخطّاة'],dw_wz_skip_past_h:['Use this when recording a shahada from some time ago, so old check-ins do not show as overdue.','استخدم هذا عند تسجيل شهادة مضى عليها وقت، كي لا تظهر المتابعات القديمة متأخرة.'],
dw_wz_checkins:['Check-ins','المتابعات'],dw_wz_checkins_n:['{n} planned','المخطط لها: {n}'],dw_wz_next:['first on {d}','الأولى في {d}'],dw_wz_class_from:['Starting {d}','تبدأ في {d}'],
dw_wz_visit_t:['Book a visit','حجز زيارة'],dw_wz_visit_save:['Save visit','حفظ الزيارة'],dw_wz_who:['Visitor','الزائر'],dw_wz_group_h:['Leave empty for an individual or family. Example: Lincoln Middle School, grade 7','اتركه فارغًا للفرد أو العائلة. مثال: مدرسة لينكولن المتوسطة، الصف السابع'],
dw_wz_reach_h:['Add at least one way to reach them, so you can confirm the time.','أضف وسيلة تواصل واحدة على الأقل لتأكيد الموعد.'],dw_e_reach:['Add a phone number or an email','أضف رقم هاتف أو بريدًا إلكترونيًا'],
dw_wz_group:['Group details','تفاصيل المجموعة'],dw_wz_when:['Time and guide','الموعد والمرشد'],dw_wz_when_s:['Pick the time you agreed on. If it is not settled yet, choose "Decide later" to keep it as a request.','اختر الموعد المتفق عليه. إن لم يُحسم بعد فاختر «لاحقًا» ليبقى طلبًا.'],
dw_wz_upcoming_n:['{n} upcoming','القادمة: {n}'],dw_wz_host_later:['Decide later (keep as a request)','لاحقًا (يبقى طلبًا)'],dw_wz_host_h:['Guides with the fewest upcoming visits are listed first.','يظهر أولًا المرشدون الأقل زيارات قادمة.'],
dw_e_today:['Pick today or a later date','اختر اليوم أو تاريخًا لاحقًا'],dw_wz_visit_kept:['Saved as a visit request','حُفظت كطلب زيارة'],
dw_wz_basics:['Event details','تفاصيل النشاط'],dw_wz_team:['Lead and goal','المسؤول والهدف'],dw_wz_team_s:['Who runs it on the day, and what you hope to achieve.','من يتولاه يوم النشاط، وما الذي تأملون تحقيقه.'],dw_wz_no_team:['No outreach team yet. You can add a lead later from the Team tab.','لا يوجد فريق دعوة بعد. يمكنك إضافة مسؤول لاحقًا من تبويب الفريق.'],
dw_wz_goal:['Goal and talking points (optional)','الهدف ونقاط الحديث (اختياري)'],dw_wz_goal_h:['For example: answer questions about Ramadan; invite people to the open house','مثال: الإجابة عن أسئلة رمضان؛ دعوة الناس إلى اليوم المفتوح'],
dw_wz_openhouse_h:['For an open house, also make sure tour guides are free that day and the prayer hall is ready for guests.','لليوم المفتوح، تأكد أيضًا من تفرّغ مرشدي الجولات ذلك اليوم وتهيئة المصلى للضيوف.'],
dw_wz_lit:['Literature to take','المطبوعات المأخوذة'],dw_wz_lit_s:['Enter how many copies of each title to take. Stock changes only when you record what was given out.','أدخل عدد النسخ من كل عنوان. لا يتغير المخزون إلا عند تسجيل ما وُزّع فعلًا.'],dw_wz_take:['Copies of {n} to take','عدد نسخ {n} المأخوذة'],dw_wz_titles:['Titles','العناوين'],
dw_wz_plan_fail:['Event created, but some literature was not saved: {n}. Open the event and use Change literature.','أُنشئ النشاط، لكن لم تُحفظ بعض المطبوعات: {n}. افتح النشاط واستخدم «تغيير المطبوعات».'],
dw_wz_res_t:['Results: {n}','النتائج: {n}'],dw_wz_res_save:['Save results','حفظ النتائج'],dw_wz_held:['How it went','كيف سار النشاط'],dw_wz_held_q:['Did the event take place?','هل أُقيم النشاط؟'],dw_wz_held_yes:['Yes, it took place','نعم، أُقيم'],dw_wz_held_no:['It was cancelled','أُلغي'],
dw_wz_res_notes_h:['Anything to remember next time','ما يستحق التذكّر للمرة القادمة'],dw_wz_given:['Literature given out','المطبوعات الموزّعة'],dw_wz_given_s:['Count what came back and enter how many copies were given out. This updates your stock.','عُدّ ما رجع وأدخل عدد النسخ التي وُزّعت. يُحدِّث هذا المخزون.'],
dw_wz_planned_n:['Planned {n}','المخطط: {n}'],dw_wz_already_n:['Already recorded {n}','المسجّل سابقًا: {n}'],dw_wz_given_lbl:['Given out','الموزّع'],dw_wz_given_of:['Copies of {n} given out','عدد نسخ {n} الموزّعة'],
dw_wz_give_fail:['Results saved, but stock was not updated for: {n}. Record it in Literature with Stock out.','حُفظت النتائج، لكن لم يُحدَّث المخزون لـ: {n}. سجّله من المطبوعات بخيار الصرف من المخزون.'],
dw_wz_res_ok:['Results saved and stock updated','حُفظت النتائج وحُدّث المخزون'],dw_wz_res_cancel:['Event marked as cancelled','سُجّل النشاط ملغى'],
dw_wz_shah_q:['Record the {n} new Muslims now?','تسجيل المسلمين الجدد ({n}) الآن؟'],dw_wz_shah_b:['Each person needs their own record, with their consent, so a mentor and follow-ups can be planned.','يحتاج كل شخص إلى سجل خاص به وبموافقته، كي يُعيَّن له مرشد وتُخطَّط متابعته.'],dw_later:['Later','لاحقًا'],
dw_wf_cv:['New Muslim record {n}','سجل مسلم جديد {n}'],dw_change_lit:['Change literature','تغيير المطبوعات'],dw_no_plan:['No literature planned.','لا مطبوعات مخطط لها.'],dw_record_results:['Record results','تسجيل النتائج'],
dw_recv_t:['Receive a shipment','استلام شحنة'],dw_recv_s:['Enter the copies received for each title. Leave the rest empty.','أدخل النسخ المستلمة لكل عنوان، واترك الباقي فارغًا.'],dw_wz_received:['Received','المستلم'],dw_recv_of:['Copies of {n} received','عدد نسخ {n} المستلمة'],
dw_recv_note_h:['For example: order number or donor','مثال: رقم الطلب أو اسم المتبرع'],dw_recv_save:['Add to stock','إضافة إلى المخزون'],dw_e_recv_none:['Enter a quantity for at least one title','أدخل كمية لعنوان واحد على الأقل'],
dw_recv_ok:['Stock received for {n} titles','استُلم المخزون لعدد {n} من العناوين'],dw_recv_part:['Only {n} titles were added. Check the list and add the rest.','أُضيف {n} من العناوين فقط. راجع القائمة وأضف الباقي.'],
dw_ob_team:['Add a tour guide','إضافة مرشد جولات'],dw_ob_team_s:['Guides host school groups, interfaith visitors and open houses.','يستضيف المرشدون المجموعات المدرسية وزوار الأديان الأخرى والأيام المفتوحة.'],
dw_ob_mentors:['Add a brother and a sister mentor','إضافة مرشد من الإخوة ومرشدة من الأخوات'],dw_ob_mentors_s:['New Muslims are always matched with a mentor of the same gender.','يُعيَّن للمسلم الجديد دائمًا مرشد من الجنس نفسه.'],
dw_ob_lit:['Add your literature stock','إضافة مخزون المطبوعات'],dw_ob_lit_s:['Qurans, books and pamphlets, with a low-stock alert.','المصاحف والكتب والكتيبات، مع تنبيه عند قرب النفاد.'],
dw_ob_visit:['Book your first visit','حجز أول زيارة'],dw_ob_visit_s:['Record a school or group that called, or share the public request form.','سجّل مدرسة أو مجموعة اتصلت بكم، أو شارك نموذج الطلب العام.'],
dw_ob_camp:['Plan an outreach event','التخطيط لنشاط دعوي'],dw_ob_camp_s:['A booth, campus table, open house or Quran distribution.','طاولة دعوية أو نشاط جامعي أو يوم مفتوح أو توزيع مصاحف.'],
dw_s_visit:['Visit','زيارة'],dw_s_cv:['New Muslim care','رعاية المسلمين الجدد'],dw_s_camp:['Outreach event','نشاط دعوي'],dw_s_item:['Literature','مطبوعات'],dw_s_partner:['Partner','شريك'],dw_s_member:['Outreach team','فريق الدعوة']
};
const i18n={en:{},ar:{}};for(const k in W){i18n.en[k]=W[k][0];i18n.ar[k]=W[k][1]}

/* Keyboard: Enter in a one-line field of a Dawah dialog presses its main button (wizards do this themselves) */
document.addEventListener('keydown',e=>{if(e.key!=='Enter'||e.isComposing||e.shiftKey||!e.target.matches||!e.target.matches('#dlg .dw_db input:not([type=checkbox]):not([type=radio])'))return;if(e.target.closest('.wz-body'))return;
 const b=MH.$('#dlg .dlg-foot .btn.filled:not([data-act="closeDlg"])');if(b&&!b.disabled){e.preventDefault();b.click()}});

register({key:'dawah',icon:'diversity_1',core:false,defaultOn:true,order:75,i18n,seed:'DwSeedDemo',
 css:`.dw_root,.dw_db{font-variant-numeric:tabular-nums}.dw_h{margin:0}.dw_mini{margin:0 0 4px}.dw_mini span{display:block;line-height:16px}.dw_note{margin:0 0 12px}.dw_warn{background:var(--tertiary-container,var(--surface-c));color:var(--on-tertiary-container,var(--on-surface))}.dw_portal{display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:16px;background:var(--surface-low);border:1px solid var(--outline-variant)}.dw_portal .grow{flex:1;min-width:200px}
.li.dw_mrow{flex-wrap:wrap;row-gap:4px;padding-inline-end:12px}.dw_rowbtn{all:unset;box-sizing:border-box;display:flex;gap:16px;align-items:center;flex:1;min-width:200px;cursor:pointer;position:relative;z-index:1;border-radius:8px}.dw_rowbtn:focus-visible{outline:2px solid var(--primary);outline-offset:2px}.dw_rowbtn .grow{flex:1;min-width:0}.dw_act{display:flex;align-items:center;gap:6px;flex:none;margin-inline-start:auto;position:relative;z-index:1;flex-wrap:wrap;justify-content:flex-end}
.dw_grid{display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(min(280px,100%),1fr))}.dw_card{border:1px solid var(--outline-variant);background:var(--surface-low);border-radius:12px;padding:16px;display:flex;flex-direction:column;gap:8px;text-align:start;color:var(--on-surface);width:100%;min-width:0;font:inherit;cursor:pointer}.dw_ctop{display:flex;gap:12px;align-items:flex-start}.dw_ctop .grow{flex:1;min-width:0}.dw_tags{display:flex;gap:6px;flex-wrap:wrap}.dw_tags:empty{display:none}.dw_res{display:flex;gap:12px;flex-wrap:wrap;color:var(--on-surface-variant);font-size:13px}
.dw_cols{display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(min(340px,100%),1fr));align-items:start}.dw_info{display:grid;gap:4px}.dw_mt{margin-top:8px}.dw_mt2{margin-top:20px}.dw_flat{padding:0;min-height:56px}.dw_flat:hover::before{display:none}
.dw_qty{font-size:18px;font-weight:700;min-width:40px;text-align:end}.dw_qty.bad{color:var(--error)}.dw_flbl{margin-bottom:8px}.dw_wrap{flex-wrap:wrap;overflow:visible}.dw_errt{color:var(--error);margin-top:4px}.tf.err select,.tf.err textarea{border:2px solid var(--error)}.dw_consent{border:1px solid var(--outline-variant);border-radius:12px;padding:8px}.dw_consent.err{border:2px solid var(--error)}.dw_three{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
.dw_modebar{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:8px 0 16px}.dw_stats{display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(min(200px,100%),1fr));margin-bottom:12px}.dw_stat{display:grid;gap:2px}.dw_stat .t-display{font-size:36px;line-height:44px;color:var(--primary)}.dw_cert{border:2px solid var(--primary);border-radius:12px;padding:16px;display:grid;gap:8px}.dw_cert p{margin:0}
.dw_rec{display:grid;gap:12px;margin-top:16px;min-width:0}.dw_wf:empty{display:none}.dw_bar{margin:0 0 12px}.dw_pick.on{background:var(--secondary-container,var(--surface-c))}.dw_pickic{color:var(--primary)}.dw_bad{color:var(--error)}
.li.dw_qrow{gap:12px;align-items:center;flex-wrap:wrap}.dw_qrow .grow{flex:1;min-width:160px}.dw_qin{width:120px;flex:none}.dw_qin .tf{margin:0}.dw_plan .li{min-height:56px}
@media(max-width:599px){.dw_three{grid-template-columns:1fr}.dw_act .btn{height:36px}.dw_qin{width:100%}}`,
 view,
 /* Get started: the first things a new masjid sets up for dawah, in the order the work depends on them */
 onboarding:()=>{const a=LD();const R=f=>a.data?(sync(),f()):null;return[
  {id:'team',title:t('dw_ob_team'),sub:t('dw_ob_team_s'),done:()=>R(()=>M.members.some(x=>x.active&&x.guide)),act:'dw_memnew'},
  {id:'mentors',title:t('dw_ob_mentors'),sub:t('dw_ob_mentors_s'),done:()=>R(()=>['b','s'].every(g=>M.members.some(x=>x.active&&x.mentor&&x.g===g))),act:'dw_memnew',data:{r:'mentor'}},
  {id:'lit',title:t('dw_ob_lit'),sub:t('dw_ob_lit_s'),done:()=>R(()=>M.items.length>0),act:'dw_itemnew'},
  {id:'visit',title:t('dw_ob_visit'),sub:t('dw_ob_visit_s'),done:()=>R(()=>M.visits.length>0),act:'dw_visitnew'},
  {id:'camp',title:t('dw_ob_camp'),sub:t('dw_ob_camp_s'),done:()=>R(()=>M.camps.length>0),act:'dw_campnew'}]},
 /* the Workflows page opens a linked record here; new Muslim records only for people with Edit */
 openRecord:(entity,id)=>{st.page='main';if(MH.view!=='dawah')go('dawah');afterLoad(()=>{
  if(entity==='convert'){if(canE()&&cv(id)){closeDlg();st.tab='care';st.page='person';st.cvId=id;render();window.scrollTo(0,0)}}
  else if(entity==='visit'&&visit(id)){st.tab='visits';render();visitDlg(id)}
  else if(entity==='campaign'&&camp(id)){st.tab='outreach';render();campView(id)}
  else if(entity==='partner'&&partner(id)){st.tab='partners';render();partnerDlg(id)}})},
 summary(){if(!sync())return'';return t('dw_summary_line',{v:M.visits.filter(v=>v.status==='new').length,e:M.camps.filter(c=>c.status==='planned').length})},
 home(){LD();LP();if(!sync())return{};const att=[];const ed=canE();
  if(ed){M.visits.filter(v=>v.status==='new').slice(0,3).forEach(v=>att.push({icon:VK[v.kind][0],tone:'pri',title:t('dw_att_visit',{n:vTitle(v)}),sub:t('dw_people_n',{n:v.size})+' · '+fDay(v.pref),tag:{tone:'warn',label:t('dw_vs_new')},act:'dw_visit',data:{id:v.id}}));
   dueTouches(3).slice(0,4).forEach(x=>{const c=cv(x.cv);att.push({icon:'volunteer_activism',tone:overdue(x)?'hi':'md',title:t('dw_att_touch',{s:L(STEPS[x.step])}),sub:c&&c.priv==='open'?cvName(c)+' · '+fDay(x.due):t('dw_private_rec'),tag:{tone:overdue(x)?'bad':'warn',label:overdue(x)?t('dw_overdue'):t('dw_due_d',{d:fDay(x.due)})},act:'dw_cv',data:{id:x.cv}})});
   visitFU().slice(0,2).forEach(v=>att.push({icon:'mark_chat_read',tone:'ter',title:t('dw_att_fu',{n:vTitle(v)}),sub:t('mod_dawah'),tag:{tone:'info',label:t('dw_followup')},act:'dw_visit',data:{id:v.id}}));
   nextSteps().slice(0,2).forEach(c=>att.push({icon:'flag',tone:'ter',title:t('dw_att_ns',{s:c.next}),sub:(partner(c.partner)||{name:''}).name,tag:{tone:c.nextAt<today()?'bad':'warn',label:c.nextAt<today()?t('dw_overdue'):t('dw_due_d',{d:fDay(c.nextAt)})},act:'dw_partner',data:{id:c.partner}}))}
  M.items.filter(low).slice(0,2).forEach(i=>att.push({icon:'inventory_2',tone:'md',title:t('dw_att_low',{n:i.name}),sub:t('dw_att_low_s',{n:num(i.onHand)}),tag:{tone:'bad',label:t('dw_low')},act:'dw_tab',data:{v:'lit'}}));
  const wk=new Date(+today()+8*DAYMS);
  const up=[...M.visits.filter(v=>v.status==='scheduled'&&v.sched>=today()&&v.sched<wk).map(v=>({date:v.sched,title:vTitle(v),sub:fTime(v.sched)+' · '+t('dw_people_n',{n:v.size})+(v.host?' · '+t('dw_host_x',{n:mn(v.host)}):''),act:'dw_visit',data:{id:v.id}})),
   ...M.camps.filter(c=>c.status==='planned'&&c.at>=today()&&c.at<wk).map(c=>({date:c.at,title:c.name,sub:fTime(c.at)+(c.loc?' · '+c.loc:''),act:'dw_camp',data:{id:c.id}}))].sort((a,b)=>a.date-b.date).slice(0,3);
  const nv=M.visits.filter(v=>v.status==='new').length;
  return{tiles:ed&&M.visits.length?[{icon:'tour',value:nv,label:t('dw_h_requests'),act:'dw_tab',data:{v:'visits'},alert:nv>0}]:[],upcoming:up,attention:att}},
 search(q){if(!sync())return[];const m=(...a)=>a.join(' ').toLowerCase().includes(q);const R=[];
  M.visits.forEach(v=>{if(m(v.group,M.priv?v.contact:''))R.push({icon:VK[v.kind][0],title:vTitle(v),sub:t('dw_s_visit')+' · '+fDay(vWhen(v)),act:'dw_visit',data:{id:v.id}})});
  /* New Muslim records only for Edit users, and never the ones marked private */
  if(canE())M.cv.forEach(c=>{if(c.priv!=='private'&&m(c.name,c.pn))R.push({icon:'volunteer_activism',title:cvName(c),sub:t('dw_s_cv'),act:'dw_cv',data:{id:c.id}})});
  M.camps.forEach(c=>{if(m(c.name,c.loc))R.push({icon:CK[c.kind][0],title:c.name,sub:t('dw_s_camp')+' · '+fDay(c.at),act:'dw_campgo',data:{id:c.id}})});
  M.partners.forEach(p=>{if(m(p.name,p.contact))R.push({icon:PK[p.kind][0],title:p.name,sub:t('dw_s_partner'),act:'dw_partnergo',data:{id:p.id}})});
  M.items.forEach(i=>{if(m(i.name))R.push({icon:IK[i.kind][0],title:i.name,sub:t('dw_s_item')+' · '+t('dw_on_hand_n',{n:num(i.onHand)}),act:'dw_tab',data:{v:'lit'}})});
  M.members.forEach(x=>{if(m(x.n))R.push({icon:'badge',title:x.n,sub:t('dw_s_member'),act:'dw_memgo',data:{id:x.id}})});
  return R.slice(0,6)},
 create(){const r=[{icon:'edit_note',label:t('dw_req_open'),act:'dw_reqgo'}];return canE()?[{icon:'volunteer_activism',label:t('dw_cv_new'),act:'dw_cvnewgo'},{icon:'event_available',label:t('dw_wz_visit_t'),act:'dw_visitnew'},{icon:'campaign',label:t('dw_c_new'),act:'dw_campnew'},{icon:'add_business',label:t('dw_p_new'),act:'dw_partnew'}]:r},
 fab(){if(st.page==='person')return null;const d=deskAct(st.tab);if(!d)return null;return{icon:d[0],label:t(d[1]),act:d[2]}},
 actions:Object.assign(A,{
  dw_reqgo:()=>{st.tab='visits';st.page='main';if(MH.view!=='dawah')go('dawah');A.dw_req()},
  dw_cvnewgo:()=>{st.tab='care';st.page='main';if(MH.view!=='dawah')go('dawah');A.dw_cvnew()},
  dw_campgo:d=>{st.tab='outreach';st.page='main';if(MH.view!=='dawah')go('dawah');A.dw_camp(d)},
  dw_partnergo:d=>{st.tab='partners';st.page='main';if(MH.view!=='dawah')go('dawah');partnerDlg(d.id)},
  dw_memgo:d=>{st.tab='team';st.page='main';if(MH.view!=='dawah')go('dawah');memView(d.id)}}),
 onInput(e){const id=e.target.id||'';if(id.startsWith('dw_f_')){st.f[id.slice(5)]=e.target.value;return true}
  if(id==='dw_pq'){st.pq=e.target.value;const l=MH.$('#dw_cvlist');if(l){const q=st.pq.toLowerCase();const F={active:c=>c.status==='active',nomentor:c=>c.status==='active'&&!c.mentor};l.innerHTML=cvList(M.cv.filter(F[st.cchip]||(()=>true)).filter(c=>!q||[c.name,c.pn,c.email].join(' ').toLowerCase().includes(q)))}return true}return false},
 onChange(e){const id=e.target.id||'';if(id.startsWith('dw_f_')){st.f[id.slice(5)]=e.target.value;if(id==='dw_f_kind'&&st.redraw&&MH.$('#dw_f_contact'))st.redraw();return true}return false}
});
})();
