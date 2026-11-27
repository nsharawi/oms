/* People: community directory, households, membership and dues, smart lists, leadership, messages. Prefix pp_ */
(function(){
const {register,t,L,P,esc,ms,openDlg,closeDlg,head,snack,render}=MH;
const T=(k,v)=>t('pp_'+k,v);
const D=(y,m,d)=>new Date(y,m-1,d),DAY=864e5,TODAY=D(2026,11,26),GA=D(2027,1,17);
const PRICE={individual:120,family:200,student:40,senior:60};
const PLANS=Object.keys(PRICE);
const TAGS=['volunteer','donor','teacher','parent','youth','newcomer','followup'];
const COMS=['finance','education','events','facility','outreach'];
const ROLESET={board:['chair','vice','treasurer','secretary','director'],staff:['imam','facmgr','office','youthdir','staffm'],com:['chair','member']};
const iso=d=>d?`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`:'';
const pd=s=>{if(!s)return null;const[a,b,c]=s.split('-').map(Number);return a&&b&&c?D(a,b,c):null};
const loc=()=>MH.lang==='ar'?'ar-u-nu-latn':'en-US';
const fD=d=>d?new Intl.DateTimeFormat(loc(),{month:'short',day:'numeric',year:'numeric'}).format(d):'—';
const fMY=d=>d?new Intl.DateTimeFormat(loc(),{month:'short',year:'numeric'}).format(d):'—';
const addY=d=>new Date(d.getFullYear()+1,d.getMonth(),d.getDate());
const days=d=>Math.round((d-TODAY)/DAY);
let seq=500;const nid=x=>x+(++seq);

/* ---------- sample data (fictional) ---------- */
const HHS=[['h1','Malik','مالك','1420 Crescent Ave, San Jose'],['h2','Yousef','يوسف','88 Olive St, Santa Clara'],['h3','Aziz','عزيز','310 Palm Ct, San Jose'],['h4','Haddad (Samira)','حداد (سميرة)','52 Cedar Ln, Sunnyvale'],['h5','Hassan','حسن','17 Minaret Way, San Jose'],['h6','Ali','علي','905 Elm St, Santa Clara'],['h7','Saleh','صالح','2231 Garden Dr, San Jose'],['h8','Farouk','فاروق','64 Bay View Rd, Milpitas'],['h9','Noor','نور','11 Lantern Pl, Cupertino'],['h10','Haddad (Omar)','حداد (عمر)','740 Willow Ave, San Jose'],['h11','Rahman','رحمن','19 Rose Ct, Santa Clara'],['h12','Ibrahim','إبراهيم','402 Harbor St, San Jose'],['h13','Khalil','خليل','3 College Ave, San Jose'],['h14','Ali (Hamza)','علي (حمزة)','58 Pine St, Campbell'],['h15','Qureshi','قريشي','1200 Meadow Ln, San Jose'],['h16','Mansour','منصور','77 Sunset Blvd, Milpitas'],['h17','Siddiqui','صديقي','230 Oak Ridge, Santa Clara'],['h18','Farah','فرح','15 River Rd, San Jose'],['h19','Chaudhry','شودري','600 Hill St, Sunnyvale']]
 .map(([id,en,ar,addr])=>({id,n:P(en+' household','عائلة '+ar),addr}));
const RAW=`p1|Dr. Hassan Malik|د. حسن مالك|h1|active|family|2014-03-01|2027-06-30|donor
p2|Layla Malik|ليلى مالك|h1|active|family|2014-03-01|2027-06-30|volunteer,teacher
p3|Adam Malik|آدم مالك|h1|none||||youth
p4|Nadia Yousef|نادية يوسف|h2|active|individual|2016-05-10|2027-02-10|teacher
p5|Tariq Aziz|طارق عزيز|h3|active|family|2015-12-15|2026-12-15|donor
p6|Sara Aziz|سارة عزيز|h3|active|family|2015-12-15|2026-12-15|volunteer,parent
p7|Samira Haddad|سميرة حداد|h4|active|individual|2018-04-01|2027-04-01|
p8|Imam Bilal Hassan|الإمام بلال حسن|h5|active|family|2020-09-01|2027-09-01|teacher
p9|Yusuf Ali|يوسف علي|h6|active|individual|2019-12-05|2026-12-05|volunteer
p10|Maryam Saleh|مريم صالح|h7|active|family|2017-01-20|2027-01-20|
p11|Ahmed Saleh|أحمد صالح|h7|active|family|2017-01-20|2027-01-20|donor,volunteer
p12|Omar Farouk|عمر فاروق|h8|active|individual|2021-05-12|2027-05-12|volunteer
p13|Fatima Noor|فاطمة نور|h9|expired|individual|2022-09-30|2026-09-30|teacher
p14|Omar Haddad|عمر حداد|h10|expired|family|2019-10-31|2026-10-31|volunteer
p15|Huda Haddad|هدى حداد|h10|expired|family|2019-10-31|2026-10-31|parent
p16|Aisha Rahman|عائشة رحمن|h11|pending|individual|2026-11-20||newcomer
p17|Yusuf Ibrahim|يوسف إبراهيم|h12|pending|family|2026-11-18||newcomer,parent
p18|Mariam Khalil|مريم خليل|h13|active|student|2025-08-31|2027-08-31|volunteer
p19|Hamza Ali|حمزة علي|h14|active|individual|2020-12-20|2026-12-20|volunteer
p20|Zainab Qureshi|زينب قريشي|h15|active|senior|2010-03-01|2027-03-01|teacher,donor
p21|Khalid Mansour|خالد منصور|h16|none||||newcomer,followup
p22|Rania Mansour|رانيا منصور|h16|none||||parent
p23|Ibrahim Siddiqui|إبراهيم صديقي|h17|expired|individual|2021-06-30|2026-06-30|donor
p24|Amina Farah|أمينة فرح|h18|active|family|2026-11-01|2027-11-01|volunteer
p25|Bilal Chaudhry|بلال شودري|h19|active|individual|2018-07-01|2027-07-01|volunteer
p26|Omar Hadad|عمر حداد|||none||||`;
const PE=RAW.split('\n').map((l,i)=>{const[id,en,ar,hh,s,plan,since,exp,tags]=l.split('|');const base=en.replace(/^(Dr\.|Imam)\s+/,'').toLowerCase().replace(' ','.');
 return{id,n:P(en,ar),hh,st:s,plan,since:pd(since),exp:pd(exp),tags:tags?tags.split(','):[],email:id==='p26'?'':base+'@example.com',ph:'(408) 555-'+String(id==='p26'?114:100+i+1).padStart(4,'0'),star:['p1','p10','p8'].includes(id),notes:[]}});
const PID=id=>PE.find(p=>p.id===id);
PID('p21').notes.push({d:D(2026,11,21),txt:P('Visited after Jumuah with his family. Interested in the weekend school for his kids.','زار المسجد بعد الجمعة مع أسرته. مهتم بالمدرسة الأسبوعية لأطفاله.')});
PID('p14').notes.push({d:D(2026,11,2),txt:P('Said he will renew after Thanksgiving. Call again early December.','قال إنه سيجدد بعد عطلة الشكر. نتصل به مجددًا أوائل ديسمبر.')});
PID('p16').notes.push({d:D(2026,11,20),txt:P('Application received online. Needs board approval and dues.','وصل الطلب إلكترونيًا. بانتظار موافقة المجلس ودفع الرسوم.')});
let rseq=0;
const ROLES=[['p1','board','chair','2025-01-01','2026-12-31'],['p4','board','vice','2025-01-01','2026-12-31'],['p5','board','treasurer','2026-01-01','2027-12-31'],['p7','board','secretary','2026-01-01','2027-12-31'],['p11','board','director','2025-01-01','2026-12-31'],
 ['p8','staff','imam','2020-09-01',''],['p9','staff','facmgr','2019-03-01',''],['p10','staff','office','2021-02-01',''],['p12','staff','youthdir','2023-08-15',''],
 ['p5','finance','chair','2026-01-01','2027-12-31'],['p11','finance','member','2026-01-01','2027-12-31'],['p4','education','chair','2025-09-01','2027-08-31'],['p2','education','member','2025-09-01','2027-08-31'],['p20','education','member','2025-09-01','2027-08-31'],
 ['p11','events','chair','2026-01-01','2026-12-31'],['p6','events','member','2026-01-01','2026-12-31'],['p18','events','member','2026-01-01','2026-12-31'],['p19','facility','chair','2026-01-01','2027-12-31'],['p9','facility','member','2026-01-01','2027-12-31'],
 ['p25','outreach','chair','2026-01-01','2027-12-31'],['p13','outreach','member','2026-01-01','2027-12-31']].map(([pid,g,r,s,e])=>({id:'r'+(++rseq),pid,g,r,s:pd(s),e:pd(e)}));
const STAFFX={p8:'101',p9:'104',p10:'100',p12:'103'};
const PAY=[];{const seen={};PE.filter(p=>p.st==='active'&&p.exp).forEach(p=>{const k=(p.plan==='family'?p.hh:p.id)+iso(p.exp);if(seen[k])return;seen[k]=1;const d=new Date(p.exp.getFullYear()-1,p.exp.getMonth(),p.exp.getDate());if(d<=TODAY)PAY.push({pid:p.id,amt:PRICE[p.plan],d,plan:p.plan})})}
const LISTS=[['l1','expired',[['status','expired']]],['l2','due',[['flag','due']]],['l3','board',[['group','board']]],['l4','coms',[['group','committee']]],['l5','staff',[['group','staff']]],['l6','voters',[['flag','voter']]],['l7','vols',[['tag','volunteer']]],['l8','pending',[['status','pending']]]]
 .map(([id,k,conds])=>({id,k,match:'all',conds,sys:true}));
const MSGS=[{id:'m2',ch:'sms',to:'l7',subj:'',body:P('Assalamu alaikum {first}, Family Night setup starts Friday at 5 PM. Reply YES if you can help.','السلام عليكم {first}، يبدأ تجهيز ليلة العائلة يوم الجمعة الساعة 5 مساءً. أرسل "نعم" إن كنت تستطيع المساعدة.'),n:11,d:D(2026,11,20)},
 {id:'m1',ch:'email',to:'l1',subj:P('Your membership has expired','انتهت عضويتك'),body:P('Dear {first},\n\nYour Masjid Al-Huda membership has expired. Renew online or at the office to keep your voting rights for the General Assembly.\n\nJazakum Allahu khayran.','عزيزي {first}،\n\nانتهت عضويتك في مسجد الهدى. جدّد عبر الإنترنت أو في المكتب للحفاظ على حق التصويت في الجمعية العمومية.\n\nجزاكم الله خيرًا.'),n:4,d:D(2026,11,10)}];
const st=MH.state.people={tab:'dir',pid:null,lid:null,q:'',fs:'all',ft:'',form:null,cm:null,lb:null,rf:null,im:null,ga:new Set(['p1','p4','p7']),dis:new Set()};

/* ---------- helpers ---------- */
const nm=p=>L(p.n);
const first=p=>nm(p).replace(/^(Dr\.|Imam|د\.|الإمام)\s+/,'').split(' ')[0];
const hhOf=p=>HHS.find(h=>h.id===p.hh);
const hhPeople=id=>PE.filter(p=>p.hh===id);
const due=p=>p.st==='active'&&p.exp&&days(p.exp)>=0&&days(p.exp)<=30;
const rolesOf=pid=>ROLES.filter(r=>r.pid===pid);
const gName=g=>g==='committee'?T('g_anycom'):T('g_'+g);
const inG=(p,g)=>rolesOf(p.id).some(r=>g==='committee'?COMS.includes(r.g):r.g===g);
const voteWhy=p=>p.st!=='active'?'pp_vr_na':p.since>new Date(GA-90*DAY)?'pp_vr_new':p.exp<GA?'pp_vr_exp':'';
const elig=p=>!voteWhy(p);
const voters=()=>PE.filter(elig);
const quorum=()=>Math.max(3,Math.ceil(voters().length*0.25));
const roleName=r=>T('r_'+r.r)+(r.g==='staff'?'':' · '+gName(r.g));
const term=r=>r.e?`${fMY(r.s)} – ${fMY(r.e)}`:T('since',{d:fMY(r.s)});
const norm=s=>s.toLowerCase().replace(/^(dr\.|imam)\s+/,'').replace(/[^a-z]/g,'').replace(/(.)\1+/g,'$1');
function dups(){const R=[];for(let i=0;i<PE.length;i++)for(let j=i+1;j<PE.length;j++){const a=PE[i],b=PE[j],k=a.id+'-'+b.id;if(st.dis.has(k))continue;if((a.email&&a.email===b.email)||(a.ph&&a.ph===b.ph)||norm(a.n.en)===norm(b.n.en))R.push([a,b,k])}return R}
const av=(p,c='')=>`<span class="avatar pp_c${MH.hash(p.n.en)%6} ${c}" aria-hidden="true">${esc(MH.initials(nm(p)))}</span>`;
const sTag=p=>{if(due(p))return`<span class="tag warn">${ms('schedule')}${T('due_s')}</span>`;return`<span class="tag ${{active:'ok',pending:'warn',expired:'bad',none:'neutral'}[p.st]}">${T('s_'+p.st)}</span>`};
const subOf=p=>{const r=rolesOf(p.id)[0];return[r?roleName(r):(hhOf(p)?L(hhOf(p).n):''),p.email||p.ph].filter(Boolean).join(' · ')};
const chip=(act,v,on,lbl)=>`<button class="chip st ${on?'on':''}" data-act="${act}" data-v="${v}" aria-pressed="${on}">${on?ms('check'):''}${lbl}</button>`;
const card=(title,body,extra='')=>`<section class="card outlined pp_card"><div class="pp_ch"><h2 class="t-title-m pp_h">${title}</h2>${extra}</div>${body}</section>`;
const tf=(id,lbl,val,o={})=>`<label class="tf ${o.err?'err':''}"><input id="${id}" type="${o.type||'text'}" value="${esc(val??'')}" ${o.attrs||''} ${o.err?'aria-invalid="true"':''}><span class="lbl">${lbl}${o.req?' *':''}</span>${o.err||o.help?`<span class="help">${o.err||o.help}</span>`:''}</label>`;
const sel=(id,lbl,opts,val,err)=>`<label class="tf ${err?'err':''}"><select id="${id}">${opts.map(([v,l])=>`<option value="${esc(v)}" ${v===val?'selected':''}>${esc(l)}</option>`).join('')}</select><span class="lbl">${lbl}</span><span class="trail">${ms('arrow_drop_down')}</span>${err?`<span class="help">${err}</span>`:''}</label>`;
const seg=(act,opts,val)=>`<div class="seg full" role="group">${opts.map(([v,l,ic])=>`<button type="button" class="st ${v===val?'on':''}" data-act="${act}" data-v="${v}" aria-pressed="${v===val}">${v===val?ms('check'):ic?ms(ic):''}${l}</button>`).join('')}</div>`;
const val=id=>{const e=document.getElementById(id);return e?e.value.trim():''};
const foot=b=>`<div class="dlg-foot">${b}</div>`;
const B=(c,a,l,d,i)=>{const[ic,f]=(i||'').split('|');return`<button class="btn ${c}${i?' has-icon':''} st" data-act="${a}" ${d?MH.dataAttrs(d):''}>${i?ms(ic,f?'flip':''):''}${l}</button>`};
const cancelBtn=()=>`${B('text','closeDlg',T('cancel'),0)}`;
const lnk=(p,sub,trail='')=>`<div class="li pp_li2"><button class="pp_lnk st" data-act="pp_open" data-id="${p.id}">${av(p)}<span class="grow"><div class="t-body-l pp_ell">${esc(nm(p))}</div><div class="t-body-m muted pp_ell">${esc(sub)}</div></span></button>${trail}</div>`;

/* ---------- lists ---------- */
const listName=l=>l.sys?T('l_'+l.k):l.name;
const evalC=(p,[f,v])=>f==='status'?p.st===v:f==='tag'?p.tags.includes(v):f==='group'?inG(p,v):v==='due'?due(p):elig(p);
const members=l=>PE.filter(p=>l.match==='any'?l.conds.some(c=>evalC(p,c)):l.conds.every(c=>evalC(p,c)));
const FIELDS={status:['active','pending','expired','none'],tag:TAGS,group:['board','staff','committee',...COMS],flag:['due','voter']};
const vName=(f,v)=>f==='status'?T('s_'+v):f==='tag'?T('t_'+v):f==='group'?gName(v):T('fl_'+v);
const rules=l=>l.conds.map(([f,v])=>T('lf_'+f)+': '+vName(f,v)).join(l.match==='any'?T('or'):T('and'));
const recips=to=>{if(!to)return[];if(to.startsWith('p:')){const p=PID(to.slice(2));return p?[p]:[]}const l=LISTS.find(x=>x.id===to);return l?members(l):[]};
const toName=to=>to&&to.startsWith('p:')?(PID(to.slice(2))?nm(PID(to.slice(2))):''):(LISTS.find(x=>x.id===to)?listName(LISTS.find(x=>x.id===to)):T('deleted'));

/* ---------- views ---------- */
function primary(){if(st.pid)return null;if(st.lid)return{icon:'send',label:T('msg_list'),act:'pp_compose',data:{to:st.lid}};
 return st.tab==='lists'?{icon:'playlist_add',label:T('newlist'),act:'pp_newlist'}:st.tab==='msg'?{icon:'edit',label:T('newmsg'),act:'pp_compose'}:{icon:'person_add',label:T('add'),act:'pp_add'}}
function mainView(){const pr=primary();const dueN=PE.filter(due).length;
 const tabs=[['dir',PE.length],['hh',null],['mem',dueN||null],['lists',null],['lead',null],['msg',null]];
 const body={dir:dirView,hh:hhView,mem:memView,lists:listsView,lead:leadView,msg:msgView}[st.tab]();
 return`<div class="page-head"><h1 class="t-headline pp_h">${t('mod_people')}</h1><button class="btn filled has-icon st desk-only" data-act="${pr.act}" ${MH.dataAttrs(pr.data)}>${ms(pr.icon)}${pr.label}</button></div>`+
 `<div class="tabs" role="tablist">${tabs.map(([k,c])=>`<button class="tab st ${st.tab===k?'on':''}" role="tab" aria-selected="${st.tab===k}" data-act="pp_tab" data-v="${k}">${T('tab_'+k)}${c!=null?`<span class="count">${c}</span>`:''}</button>`).join('')}</div>`+body}
function dirRows(){const q=st.q.trim().toLowerCase();
 const R=PE.filter(p=>(st.fs==='all'||(st.fs==='due'?due(p):st.fs==='star'?p.star:p.st===st.fs))&&(!st.ft||p.tags.includes(st.ft))&&(!q||(p.n.en+' '+p.n.ar+' '+p.email+' '+p.ph.replace(/\D/g,'')+' '+p.ph).toLowerCase().includes(q)))
  .sort((a,b)=>first(a).localeCompare(first(b),loc()));
 return{n:R.length,html:R.map(p=>`<button class="li st pp_row" data-act="pp_open" data-id="${p.id}">${av(p)}<span class="grow"><div class="t-body-l pp_ell">${esc(nm(p))}${p.star?ms('star','sm fill pp_star'):''}</div><div class="t-body-m muted pp_ell">${esc(subOf(p))}</div></span>${sTag(p)}</button>`).join('')||`<div class="empty">${ms('person_search')}<div>${T('none')}</div>${B('text','pp_clear',T('clear'),0)}</div>`}}
function dirView(){const dn=dups().length,r=dirRows();
 return`<div class="pp_bar"><label class="search pp_search">${ms('search')}<input id="pp_q" type="search" autocomplete="off" value="${esc(st.q)}" placeholder="${T('q_ph')}" aria-label="${T('q_ph')}"></label>
 <div class="btn-row">${B('outlined','pp_import',T('import'),0,'upload_file')}${dn?`<button class="btn tonal has-icon st" data-act="pp_merge">${ms('cleaning_services')}${T('mergefix')}<span class="badge">${dn}</span></button>`:''}</div></div>
 <div class="chips pp_chips" aria-label="${T('tab_mem')}">${['all','active','due','pending','expired','none','star'].map(k=>chip('pp_fs',k,st.fs===k,T('f_'+k))).join('')}</div>
 <div class="chips pp_chips" aria-label="${T('tags')}">${TAGS.map(k=>chip('pp_ft',k,st.ft===k,T('t_'+k))).join('')}</div>
 <div class="t-label-m muted pp_cnt" id="pp_cnt">${T('n_people',{n:r.n})}</div><div class="list" id="pp_rows">${r.html}</div>`}
function hhView(){return`<p class="t-body-m muted pp_lead">${T('hh_intro')}</p><div class="pp_hgrid">${HHS.filter(h=>hhPeople(h.id).length).map(h=>{const m=hhPeople(h.id),fam=m.find(p=>p.plan==='family'&&p.st!=='none');
 return`<button class="card outlined st pp_hcard" data-act="pp_hh" data-id="${h.id}"><span class="pp_top"><span class="lead sq pri">${ms('home')}</span><span class="grow"><span class="t-title-m pp_ell" style="display:block">${esc(L(h.n))}</span><span class="t-body-s muted pp_ell" style="display:block">${esc(h.addr)}</span></span></span><span class="pp_avs">${m.map(p=>av(p,'sm')).join('')}</span><span class="t-body-m muted">${T('n_people',{n:m.length})}${fam?' · '+T('p_family')+' · '+T('s_'+fam.st):''}</span></button>`}).join('')}</div>`}
function memView(){const A=PE.filter(p=>p.st==='active'),PN=PE.filter(p=>p.st==='pending'),EX=PE.filter(p=>p.st==='expired'),DU=PE.filter(due).sort((a,b)=>a.exp-b.exp);
 const V=voters(),q=quorum(),here=[...st.ga].filter(id=>PID(id)&&elig(PID(id))).length;
 const yr=PAY.filter(x=>x.d.getFullYear()===2026).reduce((s,x)=>s+x.amt,0);
 const tile=(ic,v,l,fs,alert)=>`<button class="stat st ${alert?'alert':''}" data-act="pp_fsgo" data-v="${fs}">${ms(ic)}<span class="v num">${v}</span><span class="t-label-l">${l}</span></button>`;
 const btn=(act,id,lbl,cls='tonal')=>`<button class="btn ${cls} st" data-act="${act}" data-id="${id}">${lbl}</button>`;
 return`<div class="grid g2 g4">${tile('verified',A.length,T('f_active'),'active')}${tile('autorenew',DU.length,T('f_due'),'due',DU.length>0)}${tile('hourglass_top',PN.length,T('f_pending'),'pending')}${tile('event_busy',EX.length,T('f_expired'),'expired')}</div>
 <div class="cols">
 <div class="pp_stack section">
  ${card(T('due_t'),DU.length?`<div class="list">${DU.map(p=>lnk(p,T('exp_on',{d:fD(p.exp)})+' · '+T('p_'+p.plan),btn('pp_renew',p.id,T('renew')))).join('')}</div>`:`<div class="empty">${T('due_none')}</div>`,`${B('text','pp_compose',T('remind'),{to:'l2'})}`)}
  ${card(T('pend_t'),PN.length?`<div class="list">${PN.map(p=>lnk(p,T('applied',{d:fD(p.since)})+' · '+T('p_'+p.plan),btn('pp_approve',p.id,T('approve')))).join('')}</div>`:`<div class="empty">${T('pend_none')}</div>`)}
  ${card(T('exp_t'),EX.length?`<div class="list">${EX.map(p=>lnk(p,T('expd',{d:fD(p.exp)}),btn('pp_renew',p.id,T('renew'),'outlined'))).join('')}</div>`:'',`${B('text','pp_compose',T('remind'),{to:'l1'})}`)}
 </div>
 <div class="pp_stack section">
  <section class="pp_ga"><div class="pp_ch"><div><h2 class="t-label-l pp_h">${T('ga')}</h2><div class="t-title-l">${fD(GA)}</div></div><span class="lead sq pri">${ms('how_to_vote')}</span></div>
  <div class="mini-stats"><div><b class="num">${V.length}</b><span>${T('voters')}</span></div><div><b class="num">${q}</b><span>${T('quorum')}</span></div><div><b class="num">${here}</b><span>${T('present')}</span></div></div>
  <div class="bar thick" role="progressbar" aria-valuenow="${here}" aria-valuemax="${q}"><i style="width:${Math.min(100,here/q*100)}%"></i></div>
  <div class="t-body-s pp_gan">${T('vote_rule')}</div>
  <div class="btn-row">${B('tonal','pp_ga',T('checkin'),0,'how_to_reg')}${B('text','pp_openlist',T('see_voters'),{id:'l6'})}</div></section>
  ${card(T('dues_t'),`<div class="t-display num">${MH.money(yr)}</div><div class="t-body-m muted">${T('dues_sub',{n:PAY.filter(x=>x.d.getFullYear()===2026).length})}</div><div class="divider"></div>${PLANS.map(k=>`<div class="pp_plan"><span>${T('p_'+k)}</span><span class="muted num">${MH.money(PRICE[k])} / ${T('yr')}</span><b class="num">${PE.filter(p=>p.st==='active'&&p.plan===k).length}</b></div>`).join('')}`)}
 </div></div>`}
function listsView(){return`<p class="t-body-m muted pp_lead">${T('lists_intro')}</p><div class="list">${LISTS.map(l=>{const n=members(l).length;return`<button class="li st" data-act="pp_openlist" data-id="${l.id}"><span class="lead sq ${l.sys?'pri':'ter'}">${ms(l.sys?'filter_alt':'playlist_add_check')}</span><span class="grow"><div class="t-body-l pp_ell">${esc(listName(l))}</div><div class="t-body-m muted pp_ell">${esc(rules(l))}</div></span><span class="t-label-l num">${n}</span></button>`}).join('')}</div>`}
function listView(){const l=LISTS.find(x=>x.id===st.lid),M=members(l);
 return`<div class="page-head"><div class="ph-back"><button class="icon-btn st" data-act="pp_back" aria-label="${t('back')}">${ms('arrow_back','flip')}</button><h1 class="t-headline pp_h">${esc(listName(l))}</h1></div>
 <div class="btn-row">${l.sys?'':`${B('text','pp_dellist',T('delete'),0,'delete')}`}<button class="btn filled has-icon st desk-only" data-act="pp_compose" data-to="${l.id}">${ms('send','flip')}${T('msg_list')}</button></div></div>
 <div class="pp_info">${ms('filter_alt')}<div><div class="t-body-m">${esc(rules(l))}</div><div class="t-body-s muted">${T('auto')}</div></div></div>
 <div class="t-label-m muted pp_cnt">${T('n_people',{n:M.length})}</div><div class="list">${M.map(p=>`<button class="li st pp_row" data-act="pp_open" data-id="${p.id}">${av(p)}<span class="grow"><div class="t-body-l pp_ell">${esc(nm(p))}</div><div class="t-body-m muted pp_ell">${esc(subOf(p))}</div></span>${sTag(p)}</button>`).join('')||`<div class="empty">${T('none')}</div>`}</div>`}
function leadView(){const board=ROLES.filter(r=>r.g==='board'),staff=ROLES.filter(r=>r.g==='staff');
 const rrow=(r,sub,trail)=>{const p=PID(r.pid);return p?lnk(p,sub,trail):''};
 const soon=r=>r.e&&days(r.e)<=60?`<span class="tag warn">${T('term_end',{d:fD(r.e)})}</span>`:'';
 return`<div class="cols pp_nt"><div class="pp_stack section">${card(T('g_board'),`<div class="list">${board.map(r=>rrow(r,T('r_'+r.r)+' · '+term(r),soon(r))).join('')}</div>`,`<span class="t-body-s muted">${T('board_note')}</span>`)}
 ${card(T('staff_dir'),`<div class="list">${staff.map(r=>{const p=PID(r.pid);return p?rrow(r,T('r_'+r.r)+' · '+T('ext',{n:STAFFX[p.id]||'—'}),`<button class="icon-btn st" aria-label="${T('email')}" title="${T('email')}" data-act="pp_compose" data-to="p:${p.id}">${ms('mail')}</button>`):''}).join('')}</div>`)}</div>
 <div class="section">${card(T('coms'),`<div class="pp_cgrid">${COMS.map(c=>{const rs=ROLES.filter(r=>r.g===c),ch=rs.find(r=>r.r==='chair'),cp=ch&&PID(ch.pid);
  return`<div class="pp_com"><h3 class="t-title-s pp_h">${T('g_'+c)}</h3><div class="t-body-s muted">${cp?T('chair_is',{n:esc(nm(cp))}):T('nochair')}</div><div class="pp_avs">${rs.map(r=>PID(r.pid)).filter(Boolean).map(p=>`<button class="pp_avb st" data-act="pp_open" data-id="${p.id}" title="${esc(nm(p))}" aria-label="${esc(nm(p))}">${av(p,'sm')}</button>`).join('')}</div><div class="t-body-s muted">${T('n_people',{n:rs.length})} · ${rs[0]&&rs[0].e?T('until',{d:fMY(rs[0].e)}):''}</div></div>`}).join('')}</div>`)}</div></div>`}
function msgView(){return`<p class="t-body-m muted pp_lead">${T('msg_intro')}</p><div class="list">${MSGS.map(m=>`<button class="li st" data-act="pp_msgopen" data-id="${m.id}"><span class="lead ${m.ch==='sms'?'ter':'pri'}">${ms(m.ch==='sms'?'sms':'mail')}</span><span class="grow"><div class="t-body-l pp_ell">${esc(m.ch==='sms'?L(m.body).slice(0,60):L(m.subj))}</div><div class="t-body-m muted pp_ell">${esc(toName(m.to))} · ${T('n_sent',{n:m.n})} · ${fD(m.d)}</div></span><span class="tag ok">${ms('done')}${T('sent')}</span></button>`).join('')||`<div class="empty">${T('nomsg')}</div>`}</div>`}
function profView(){const p=PID(st.pid),h=hhOf(p),hm=h?hhPeople(h.id).filter(x=>x.id!==p.id):[],R=rolesOf(p.id),why=voteWhy(p);
 const memAct=p.st==='pending'?`${B('filled','pp_approve',T('approve'),{id:p.id},'how_to_reg')}`:`<button class="btn ${p.st==='active'&&!due(p)?'outlined':'filled'} has-icon st" data-act="pp_renew" data-id="${p.id}">${ms('autorenew')}${p.st==='none'?T('start_mem'):T('renew')}</button>`;
 return`<div class="page-head"><div class="ph-back"><button class="icon-btn st" data-act="pp_back" aria-label="${t('back')}">${ms('arrow_back','flip')}</button><div class="t-title-l">${st.lid?esc(listName(LISTS.find(x=>x.id===st.lid))):t('mod_people')}</div></div>
 <div class="btn-row"><button class="icon-btn st" data-act="pp_star" data-id="${p.id}" aria-pressed="${p.star}" aria-label="${T('star')}" title="${T('star')}">${ms('star',p.star?'fill pp_star':'')}</button><button class="icon-btn st" data-act="pp_edit" data-id="${p.id}" aria-label="${T('edit')}" title="${T('edit')}">${ms('edit')}</button></div></div>
 <section class="pp_hero">${av(p,'lg')}<div class="grow"><h1 class="t-headline pp_h">${esc(nm(p))}</h1><div class="t-body-m muted">${esc(R[0]?roleName(R[0]):h?L(h.n):'')}</div><div class="pp_tags" style="margin-top:8px">${sTag(p)}${elig(p)?`<span class="tag info">${ms('how_to_vote')}${T('can_vote')}</span>`:''}</div></div>
 <div class="btn-row">${p.email?`${B('tonal','pp_compose',T('email'),{to:`p:${p.id}`,ch:'email'},'mail')}`:''}${B('tonal','pp_compose',T('text'),{to:`p:${p.id}`,ch:'sms'},'sms')}</div></section>
 <div class="cols"><div class="pp_stack section">
 ${card(T('contact'),MH.kv('mail',T('email'),p.email?esc(p.email):`<span class="muted">${T('missing')}</span>`)+MH.kv('call',T('phone'),esc(p.ph||'—'))+MH.kv('home',T('address'),esc(h?h.addr:'—')),`${B('text','pp_edit',T('edit'),{id:p.id})}`)}
 ${card(T('household'),h?`<div class="t-body-m muted" style="margin-bottom:8px">${esc(L(h.n))}</div><div class="list">${hm.map(x=>lnk(x,x.st==='none'?T('s_none'):T('s_'+x.st))).join('')||`<div class="empty">${T('hh_alone')}</div>`}</div>`:`<div class="empty">${T('no_hh')}</div>`,h?`${B('text','pp_hh',T('open'),{id:h.id})}`:'')}
 ${card(T('notes'),`<textarea id="pp_note" class="pp_ta" placeholder="${T('note_ph')}" aria-label="${T('note_ph')}"></textarea><div class="btn-row" style="justify-content:flex-end;margin:8px 0">${B('tonal','pp_noteadd',T('note_add'),{id:p.id})}</div><div class="pp_stack" style="gap:8px">${p.notes.map(n=>`<div class="pp_note"><div class="t-label-m muted">${fD(n.d)} · ${T('office')}</div><div class="t-body-m">${esc(L(n.txt))}</div></div>`).join('')}</div>`)}
 </div><div class="pp_stack section">
 ${card(T('membership'),MH.kv('card_membership',T('plan'),p.plan?esc(T('p_'+p.plan))+` <span class="muted num">(${MH.money(PRICE[p.plan])}/${T('yr')})</span>`:T('s_none'))+MH.kv('verified',T('status'),sTag(p))+(p.since?MH.kv('event',p.st==='pending'?T('applied_l'):T('member_since'),fD(p.since)):'')+(p.exp?MH.kv('event_repeat',T('expires'),fD(p.exp)+(p.exp>=TODAY?` <span class="muted">(${T('in_days',{n:days(p.exp)})})</span>`:'')):'')+
  MH.kv('how_to_vote',T('voting'),why?`<span class="tag bad">${T('not_elig')}</span><div class="t-body-s muted">${t(why,{d:fD(GA)})}</div>`:`<span class="tag ok">${T('elig')}</span>`)+`<div class="btn-row" style="margin-top:8px">${memAct}</div>`)}
 ${card(T('involve'),R.length?`<div class="list">${R.map(r=>`<div class="li pp_li2"><span class="lead sq ${r.g==='board'?'pri':r.g==='staff'?'ter':'lo'}">${ms(r.g==='board'?'gavel':r.g==='staff'?'badge':'diversity_3')}</span><span class="grow"><div class="t-body-l">${esc(roleName(r))}</div><div class="t-body-m muted">${esc(term(r))}</div></span><button class="icon-btn st" data-act="pp_rmrole" data-id="${r.id}" aria-label="${T('rmrole')}" title="${T('rmrole')}">${ms('close')}</button></div>`).join('')}</div>`:`<div class="empty">${T('no_roles')}</div>`,`${B('text','pp_role',T('assign'),{id:p.id},'add')}`)}
 ${card(T('tags'),`<div class="pp_tags">${p.tags.map(k=>`<span class="tag neutral">${ms('sell')}${T('t_'+k)}</span>`).join('')||`<span class="muted">${T('no_tags')}</span>`}</div>`,`${B('text','pp_tags',T('edit'),{id:p.id})}`)}
 </div></div>`}

/* ---------- dialogs ---------- */
function personDlg(){const f=st.form,e=f.err||{},edit=!!f.id;
 const hhOpts=[['',T('hh_none')],['new',T('hh_new')],...HHS.map(h=>[h.id,L(h.n)])];
 openDlg(head(edit?T('edit_t'):T('add'))+`<div class="dlg-body"><div class="form">
 <div class="row2">${tf('pp_f_first',T('first'),f.first,{req:1,err:e.first,attrs:'data-autofocus autocomplete="off"'})}${tf('pp_f_last',T('last'),f.last,{req:1,err:e.last,attrs:'autocomplete="off"'})}</div>
 ${tf('pp_f_email',T('email'),f.email,{type:'email',err:e.email,help:T('contact_help'),attrs:'autocomplete="off"'})}
 ${tf('pp_f_phone',T('phone'),f.ph,{type:'tel',err:e.ph,help:T('phone_help'),attrs:'autocomplete="off"'})}
 ${sel('pp_f_hh',T('household'),hhOpts,f.hh)}
 ${f.hh==='new'?tf('pp_f_addr',T('address'),f.addr,{err:e.addr,req:1}):''}
 ${edit?'':sel('pp_f_plan',T('plan'),[['',T('plan_none')],...PLANS.map(k=>[k,T('p_'+k)+' · '+MH.money(PRICE[k])+'/'+T('yr')])],f.plan)}
 ${!edit&&f.plan?`<div class="switch-row"><div><div class="t-body-l">${T('paid_now')}</div><div class="t-body-s muted">${t(f.paid?'pp_paid_on':'pp_paid_off')}</div></div><button type="button" class="switch st ${f.paid?'on':''}" role="switch" aria-checked="${!!f.paid}" aria-label="${T('paid_now')}" data-act="pp_f_paid"></button></div>`:''}
 <div><div class="t-label-l" style="margin-bottom:8px">${T('tags')}</div><div class="pp_tags">${TAGS.map(k=>chip('pp_f_tag',k,f.tags.includes(k),T('t_'+k))).join('')}</div></div>
 </div></div>`+foot(cancelBtn()+`<button class="btn filled st" data-act="pp_f_save">${edit?t('save'):T('add')}</button>`))}
function collectForm(){const f=st.form;if(!f)return;const g=id=>document.getElementById(id);
 if(g('pp_f_first'))f.first=g('pp_f_first').value;if(g('pp_f_last'))f.last=g('pp_f_last').value;if(g('pp_f_email'))f.email=g('pp_f_email').value;if(g('pp_f_phone'))f.ph=g('pp_f_phone').value;
 if(g('pp_f_hh'))f.hh=g('pp_f_hh').value;if(g('pp_f_addr'))f.addr=g('pp_f_addr').value;if(g('pp_f_plan'))f.plan=g('pp_f_plan').value}
const EMRE=/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const phFmt=s=>{const d=s.replace(/\D/g,'').replace(/^1(?=\d{10}$)/,'');return d.length===10?`(${d.slice(0,3)}) ${d.slice(3,6)}-${d.slice(6)}`:null};
function renewDlg(id,approve){const p=PID(id),f=st.rn;const amt=PRICE[f.plan];const base=p.exp&&p.exp>TODAY?p.exp:TODAY;
 const fam=f.plan==='family'&&p.hh?hhPeople(p.hh).filter(x=>x.id!==p.id&&x.st!=='none'&&x.plan==='family'):[];
 openDlg(head(approve?T('approve_t'):T('renew_t'))+`<div class="dlg-body"><div class="form">
 <div class="pp_top">${av(p)}<div class="grow"><div class="t-title-m">${esc(nm(p))}</div><div class="t-body-m muted">${sTag(p)}</div></div></div>
 ${sel('pp_rn_plan',T('plan'),PLANS.map(k=>[k,T('p_'+k)+' · '+MH.money(PRICE[k])+'/'+T('yr')]),f.plan)}
 <div><div class="t-label-l" style="margin-bottom:8px">${T('method')}</div>${seg('pp_rn_m',[['cash',T('m_cash'),'payments'],['card',T('m_card'),'credit_card'],['check',T('m_check'),'receipt_long']],f.m)}</div>
 <div class="total-row"><span>${T('total')}</span><b class="t-title-l num">${MH.money(amt)}</b></div>
 ${MH.kv('event_repeat',T('new_exp'),fD(addY(base)))}
 ${fam.length?`<div class="pp_info">${ms('family_restroom')}<div class="t-body-m">${T('fam_cov',{n:fam.map(nm).map(esc).join(MH.lang==='ar'?'، ':', ')})}</div></div>`:''}
 ${p.st==='expired'?`<div class="pp_info">${ms('info')}<div class="t-body-m">${T('lapsed')}</div></div>`:''}
 </div></div>`+foot(cancelBtn()+`<button class="btn filled st" data-act="pp_rn_save" data-id="${id}">${T('record',{a:MH.money(amt)})}</button>`))}
function composeDlg(){const c=st.cm,R=recips(c.to),ok=R.filter(p=>c.ch==='email'?p.email:p.ph),skip=R.length-ok.length,e=c.err||{};
 const opts=[...(c.to&&c.to.startsWith('p:')?[[c.to,toName(c.to)]]:[]),...LISTS.map(l=>[l.id,listName(l)+' ('+members(l).length+')'])];
 if(c.step===2){const r0=ok[0],fill=s=>s.split('{first}').join(r0?first(r0):'');
  openDlg(head(T('preview'),'arrow_back','pp_cm_back')+`<div class="dlg-body">
  ${MH.kv(c.ch==='sms'?'sms':'mail',T('to'),esc(toName(c.to))+` <span class="muted">· ${T('n_people',{n:ok.length})}</span>`)}
  ${skip?`<div class="pp_info">${ms('info')}<div class="t-body-m">${t(c.ch==='sms'?'pp_skip_ph':'pp_skip_em',{n:skip})}</div></div>`:''}
  <div class="t-label-m muted" style="margin:12px 0 8px">${T('as_seen',{n:r0?esc(nm(r0)):''})}</div>
  ${c.ch==='email'?`<div class="pp_mail"><div class="t-body-s muted">${T('from')}</div><div class="t-title-m" style="margin:4px 0 12px">${esc(fill(c.subj))}</div><div class="t-body-m">${esc(fill(c.body))}</div><div class="divider"></div><div class="t-body-s muted">${T('unsub')}</div></div>`
   :`<div class="pp_phone"><div class="t-label-m muted" style="text-align:center;margin-bottom:8px">${t('masjid')}</div><div class="pp_bub">${esc(fill(c.body))}</div><div class="t-body-s muted" style="text-align:center;margin-top:8px">${T('stop')}</div></div>`}
  <p class="t-body-s muted">${ms('science','sm')} ${T('demo_send')}</p></div>`+foot(`${B('text','pp_cm_back',T('edit'),0)}<button class="btn filled has-icon st" data-act="pp_cm_send">${ms('send','flip')}${T('send_n',{n:ok.length})}</button>`));return}
 openDlg(head(T('newmsg'))+`<div class="dlg-body"><div class="form">
 ${seg('pp_cm_ch',[['email',T('email'),'mail'],['sms',T('text'),'sms']],c.ch)}
 ${sel('pp_c_to',T('to'),opts,c.to,e.to)}
 <div class="t-body-s muted" id="pp_c_n" style="margin-top:-12px">${T('reach',{n:ok.length})}${skip?' · '+t(c.ch==='sms'?'pp_skip_ph':'pp_skip_em',{n:skip}):''}</div>
 ${c.ch==='email'?tf('pp_c_subj',T('subject'),c.subj,{req:1,err:e.subj,attrs:'autocomplete="off"'}):''}
 <label class="tf ${e.body?'err':''}"><textarea id="pp_c_body" ${e.body?'aria-invalid="true"':''}>${esc(c.body)}</textarea><span class="lbl">${T('message')} *</span><span class="help" id="pp_c_cnt">${e.body||(c.ch==='sms'?T('sms_cnt',{n:c.body.length}):T('merge_help'))}</span></label>
 <div class="pp_tags">${chip('pp_cm_ins','first',false,ms('person_add')+T('ins_first'))}${chip('pp_cm_tpl','renew',false,ms('description')+T('tpl_use'))}</div>
 </div></div>`+foot(cancelBtn()+`${B('filled','pp_cm_next',T('preview'),0)}`))}
function listDlg(){const b=st.lb,n=members(b).length;
 openDlg(head(T('newlist'))+`<div class="dlg-body"><div class="form">
 ${tf('pp_lb_name',T('list_name'),b.name,{req:1,err:b.err,attrs:'data-autofocus autocomplete="off"'})}
 <div><div class="t-label-l" style="margin-bottom:8px">${T('match')}</div>${seg('pp_lb_m',[['all',T('m_all')],['any',T('m_any')]],b.match)}</div>
 ${b.conds.map(([f,v],i)=>`<div class="pp_cond">${sel('pp_lb_f'+i,T('field'),Object.keys(FIELDS).map(k=>[k,T('lf_'+k)]),f)}${sel('pp_lb_v'+i,T('value'),FIELDS[f].map(x=>[x,vName(f,x)]),v)}<button class="icon-btn st" data-act="pp_lb_rm" data-i="${i}" aria-label="${T('rm_cond')}" ${b.conds.length<2?'disabled':''}>${ms('close')}</button></div>`).join('')}
 ${b.conds.length<4?`<div>${B('text','pp_lb_add',T('add_cond'),0,'add')}</div>`:''}
 <div class="total-row"><span>${T('matches')}</span><b class="t-title-l num">${n}</b></div>
 </div></div>`+foot(cancelBtn()+`${B('filled','pp_lb_save',T('save_list'),0)}`))}
const SAMPLE='name,email,phone,tags\nSumaya Karim,sumaya.karim@example.com,(408) 555-0190,volunteer\nIdris Bakr,idris.bakr@example.com,408-555-0191,parent;newcomer\nNoura Salem,noura.salem@example,(408) 555-0192,\nLayla Malik,layla.malik@example.com,(408) 555-0102,teacher\n,amir@example.com,,';
function parseCSV(txt){const ls=txt.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);if(ls.length&&/^name\s*,/i.test(ls[0]))ls.shift();
 const seen=new Set();return ls.map(l=>{const[name='',email='',ph='',tags='']=l.split(',').map(s=>s.trim());let err='';const pf=ph?phFmt(ph):'';
  const dupe=PE.find(p=>(email&&p.email===email.toLowerCase())||(pf&&p.ph===pf));
  if(!name)err=T('im_noname');else if(!email&&!ph)err=T('e_contact');else if(email&&!EMRE.test(email))err=T('e_email');else if(ph&&!pf)err=T('e_phone');else if(dupe)err=T('im_dupe',{n:nm(dupe)});else if(seen.has(email+pf))err=T('im_twice');
  seen.add(email+pf);return{name,email:email.toLowerCase(),ph:pf||'',tags:tags.split(/[;|]/).map(s=>s.trim().toLowerCase()).filter(x=>TAGS.includes(x)),err}})}
function importDlg(){const m=st.im;
 if(m.rows){const ok=m.rows.filter(r=>!r.err).length;
  openDlg(head(T('im_review'),'arrow_back','pp_im_back')+`<div class="dlg-body"><div class="pp_info">${ms('fact_check')}<div class="t-body-m">${T('im_sum',{a:ok,b:m.rows.length-ok})}</div></div>
  <div class="list" style="margin-top:12px">${m.rows.map(r=>`<div class="li pp_li2"><span class="lead ${r.err?'hi':'pri'}">${ms(r.err?'error':'check')}</span><span class="grow"><div class="t-body-l pp_ell">${esc(r.name||'—')}</div><div class="t-body-m ${r.err?'pp_bad':'muted'}">${esc(r.err||[r.email,r.ph].filter(Boolean).join(' · '))}</div></span></div>`).join('')}</div></div>`+
  foot(`${B('text','pp_im_back',T('back_edit'),0)}<button class="btn filled st" data-act="pp_im_go" ${ok?'':'disabled'}>${T('im_n',{n:ok})}</button>`));return}
 openDlg(head(T('import_t'))+`<div class="dlg-body"><div class="form"><p class="t-body-m muted" style="margin:0">${T('im_help')}</p>
 <button class="photo-btn st" data-act="pp_im_file" style="width:100%;background:none">${ms('upload_file')}<span>${T('im_choose')}</span></button>
 <label class="tf ${m.err?'err':''}"><textarea id="pp_im_text" spellcheck="false" style="height:160px;font-family:monospace;font-size:13px">${esc(m.text)}</textarea><span class="lbl">${T('im_paste')}</span><span class="help">${m.err||T('im_cols')}</span></label></div></div>`+
 foot(cancelBtn()+`${B('filled','pp_im_prev',T('im_check'),0)}`))}
function mergeDlg(){const R=dups();
 openDlg(head(T('mergefix'))+`<div class="dlg-body"><p class="t-body-m muted" style="margin-top:0">${T('merge_help2')}</p>${R.map(([a,b,k])=>`<div class="card outlined" style="margin-bottom:12px"><div class="t-label-m muted" style="margin-bottom:4px">${t(a.ph===b.ph?'pp_same_ph':a.email&&a.email===b.email?'pp_same_em':'pp_same_nm')}</div>
 ${[a,b].map(p=>`<div class="pp_top" style="padding:6px 0">${av(p)}<div class="grow"><div class="t-body-l">${esc(nm(p))}</div><div class="t-body-s muted">${esc([p.email||T('missing'),p.ph,T('s_'+p.st)].join(' · '))}</div></div></div>`).join('')}
 <div class="btn-row" style="justify-content:flex-end;margin-top:8px">${B('text','pp_mg_skip',T('notdup'),{k:k})}${B('tonal','pp_mg_do',T('merge'),{k:k})}</div></div>`).join('')||`<div class="empty">${ms('task_alt')}<div>${T('nodups')}</div></div>`}</div>`+foot(`${B('tonal','closeDlg',T('done'),0)}`))}
function gaDlg(){const V=voters(),q=quorum(),here=V.filter(p=>st.ga.has(p.id)).length,need=q-here;
 openDlg(head(T('ga_checkin'))+`<div class="dlg-body"><div class="pp_ga" style="margin-bottom:12px"><div class="pp_ch"><div class="t-title-m">${T('present_of',{a:here,b:V.length})}</div>${need>0?`<span class="tag warn">${T('need',{n:need})}</span>`:`<span class="tag ok">${ms('check')}${T('quorum_ok')}</span>`}</div>
 <div class="bar thick"><i style="width:${Math.min(100,here/q*100)}%"></i></div><div class="t-body-s pp_gan" style="margin-top:6px">${T('quorum_rule',{n:q})}</div></div>
 ${V.map(p=>{const on=st.ga.has(p.id);return`<button class="check-row st" data-act="pp_ga_t" data-id="${p.id}" role="checkbox" aria-checked="${on}"><span class="cb ${on?'on':''}">${on?ms('check'):''}</span><span class="lbl" style="flex:1">${esc(nm(p))}</span><span class="t-body-s muted">${esc(T('p_'+p.plan))}</span></button>`}).join('')}
 <p class="t-body-s muted">${T('ga_note')}</p></div>`+foot(`${B('filled','pp_ga_done',T('done'),0)}`))}
function hhDlg(id){const h=HHS.find(x=>x.id===id),M=hhPeople(id),others=PE.filter(p=>p.hh!==id).sort((a,b)=>nm(a).localeCompare(nm(b),loc()));
 openDlg(head(esc(L(h.n)))+`<div class="dlg-body">${MH.kv('home',T('address'),esc(h.addr))}<div class="t-title-s" style="margin:8px 0">${T('members_n',{n:M.length})}</div>
 <div class="list">${M.map(p=>lnk(p,p.st==='none'?T('s_none'):T('s_'+p.st)+(p.plan?' · '+T('p_'+p.plan):''))).join('')}</div>
 <div class="divider"></div><div class="t-title-s" style="margin:8px 0">${T('hh_addp')}</div>
 <div class="pp_cond" style="grid-template-columns:minmax(0,1fr) auto">${sel('pp_hh_sel',T('person'),others.map(p=>[p.id,nm(p)]),others[0]&&others[0].id)}${B('tonal','pp_hh_add',T('add_short'),{id:id})}</div></div>`+foot(`${B('tonal','closeDlg',T('done'),0)}`))}
function roleDlg(){const f=st.rf,set=f.g==='board'?ROLESET.board:f.g==='staff'?ROLESET.staff:ROLESET.com;if(!set.includes(f.r))f.r=set[set.length-1];
 openDlg(head(T('assign'))+`<div class="dlg-body"><div class="form">
 ${sel('pp_rf_g',T('group'),['board','staff',...COMS].map(g=>[g,T('g_'+g)]),f.g)}
 ${sel('pp_rf_r',T('role'),set.map(r=>[r,T('r_'+r)]),f.r)}
 <div class="row2">${tf('pp_rf_s',T('start'),f.s,{type:'date',err:f.es,req:1})}${tf('pp_rf_e',T('end'),f.e,{type:'date',err:f.ee,help:f.g==='staff'?T('end_help'):''})}</div>
 </div></div>`+foot(cancelBtn()+`${B('filled','pp_rf_save',t('save'),0)}`))}
function tagsDlg(id){const p=PID(id);
 openDlg(head(T('tags_t',{n:esc(nm(p))}))+`<div class="dlg-body">${TAGS.map(k=>{const on=p.tags.includes(k);return`<button class="check-row st" data-act="pp_tg_t" data-id="${id}" data-v="${k}" role="checkbox" aria-checked="${on}"><span class="cb ${on?'on':''}">${on?ms('check'):''}</span><span class="lbl">${T('t_'+k)}</span></button>`}).join('')}</div>`+foot(`${B('filled','pp_tg_done',T('done'),0)}`))}
const PX=o=>{const r={};for(const k in o)r[k.startsWith('mod_')?k:'pp_'+k]=o[k];return r};
const rerender=()=>{render();window.scrollTo(0,0)};

register({
 key:'people',icon:'groups',core:true,order:30,
 i18n:{en:PX({mod_people:'People',mod_people_d:'Community directory, membership, board and messages',
  tab_dir:'Directory',tab_hh:'Households',tab_mem:'Membership',tab_lists:'Lists',tab_lead:'Leadership',tab_msg:'Messages',
  add:'Add person',add_short:'Add',import:'Import',import_t:'Import people from CSV',mergefix:'Merge & fix',q_ph:'Search name, email or phone',n_people:'{n} people',none:'No one matches these filters',clear:'Clear filters',
  f_all:'Everyone',f_active:'Active members',f_due:'Renewal due',f_pending:'Pending',f_expired:'Expired',f_none:'Not members',f_star:'Starred',
  s_active:'Active',s_pending:'Pending',s_expired:'Expired',s_none:'Not a member',due_s:'Renew soon',
  t_volunteer:'Volunteer',t_donor:'Donor',t_teacher:'Teacher',t_parent:'Parent',t_youth:'Youth',t_newcomer:'New to community',t_followup:'Needs follow-up',
  g_board:'Board of directors',g_staff:'Staff',g_anycom:'Any committee',g_finance:'Finance committee',g_education:'Education committee',g_events:'Events committee',g_facility:'Facility committee',g_outreach:'Outreach committee',
  r_chair:'Chair',r_vice:'Vice chair',r_treasurer:'Treasurer',r_secretary:'Secretary',r_director:'Director',r_member:'Member',r_imam:'Resident imam',r_facmgr:'Facility manager',r_office:'Office administrator',r_youthdir:'Youth director',r_staffm:'Staff member',
  p_individual:'Individual',p_family:'Family',p_student:'Student',p_senior:'Senior',yr:'year',
  hh_intro:'A household groups people who live together. A family membership covers every adult in the household.',
  due_t:'Renewals due in the next 30 days',due_none:'No renewals due this month',pend_t:'Applications waiting for approval',pend_none:'No applications waiting',exp_t:'Expired memberships',
  exp_on:'Expires {d}',expd:'Expired {d}',applied:'Applied {d}',renew:'Renew',approve:'Approve',remind:'Send reminder',
  ga:'General Assembly',voters:'Eligible voters',quorum:'Needed for quorum',present:'Checked in',vote_rule:'To vote, a member must be active, have joined at least 90 days before the meeting, and have dues paid through the meeting date.',checkin:'Open check-in',see_voters:'See voter list',
  dues_t:'Dues collected in 2026',dues_sub:'{n} payments this year',
  lists_intro:'Lists update themselves. Anyone who matches the rules is added automatically, so you can message a list at any time.',
  l_expired:'Expired members',l_due:'Renewals due in 30 days',l_board:'Board',l_coms:'Committees',l_staff:'Staff',l_voters:'Eligible voters',l_vols:'Volunteers',l_pending:'Pending applications',
  lf_status:'Membership',lf_tag:'Tag',lf_group:'Group',lf_flag:'Special',fl_due:'Renewal due in 30 days',fl_voter:'Can vote at the General Assembly',and:' and ',or:' or ',
  auto:'This list updates automatically.',msg_list:'Message this list',delete:'Delete',newlist:'New list',deleted:'Deleted list',
  board_note:'Elected by the General Assembly',staff_dir:'Staff directory',ext:'Ext. {n}',coms:'Committees',chair_is:'Chair: {n}',nochair:'No chair yet',until:'Term until {d}',term_end:'Term ends {d}',since:'Since {d}',
  msg_intro:'Messages you sent to lists and people. Each message is personalized with the person’s first name.',n_sent:'{n} recipients',sent:'Sent',nomsg:'No messages yet',newmsg:'New message',
  star:'Star',edit:'Edit',email:'Email',text:'Text',phone:'Phone',address:'Address',contact:'Contact',missing:'Not added',household:'Household',open:'Open',hh_alone:'No one else in this household',no_hh:'Not part of a household yet',
  notes:'Notes',note_ph:'Add a private note, e.g. a pastoral visit or call',note_add:'Add note',office:'Office',note_empty:'Write a note first',note_ok:'Note added',
  membership:'Membership',plan:'Membership plan',status:'Status',member_since:'Member since',applied_l:'Applied',expires:'Expires',in_days:'in {n} days',voting:'General Assembly vote',elig:'Can vote',not_elig:'Cannot vote yet',can_vote:'Voter',
  vr_na:'Only active members can vote.',vr_new:'Joined less than 90 days before the meeting on {d}.',vr_exp:'Membership expires before the meeting on {d}. Renew to vote.',
  start_mem:'Start membership',involve:'Groups and roles',rmrole:'Remove role',no_roles:'No groups or roles yet',assign:'Assign a role',tags:'Tags',no_tags:'No tags',tags_t:'Tags for {n}',
  edit_t:'Edit person',first:'First name',last:'Last name',contact_help:'Add an email or a phone number so we can reach them',phone_help:'10-digit US number, e.g. (408) 555-0123',hh_none:'No household',hh_new:'Create a new household',plan_none:'Not a member',paid_now:'Dues paid today',paid_on:'Membership starts as active',paid_off:'Saved as a pending application',
  e_first:'Enter a first name',e_last:'Enter a last name',e_contact:'Add an email or a phone number',e_email:'Check the email, e.g. name@example.com',e_phone:'Use a 10-digit phone number',e_dupe:'{n} already uses this. Open their profile instead.',e_addr:'Enter the household address',
  added:'{n} added to the directory',saved:'Changes saved',cancel:'Cancel',done:'Done',
  renew_t:'Renew membership',approve_t:'Approve membership',method:'Payment method',m_cash:'Cash',m_card:'Card',m_check:'Check',total:'Annual dues',new_exp:'New expiry date',fam_cov:'The family plan also renews: {n}',lapsed:'This membership had lapsed. The 90-day wait for voting starts again today.',record:'Record {a} payment',renewed:'{n} is now active until {d}',
  preview:'Preview',to:'To',reach:'{n} people will get this',skip_em:'{n} have no email and will be skipped',skip_ph:'{n} have no phone and will be skipped',subject:'Subject',message:'Message',sms_cnt:'{n} / 160 characters',merge_help:'Tip: {first} becomes each person’s first name',
  ins_first:'Insert first name',tpl_use:'Use renewal template',tpl_subj:'Time to renew your membership',tpl_body:'Assalamu alaikum {first},\n\nYour Masjid Al-Huda membership is due for renewal. Renew before the General Assembly so you can vote.\n\nJazakum Allahu khayran.',
  e_subj:'Add a subject',e_body:'Write a message',e_to:'This list has no one to send to',as_seen:'How {n} will see it',from:'From: Masjid Al-Huda office',unsub:'You get this because you are on a Masjid Al-Huda list. Unsubscribe.',stop:'Reply STOP to opt out',demo_send:'Demo: nothing is actually sent.',send_n:'Send to {n}',msg_sent:'Message sent to {n} people (demo)',
  list_name:'List name',match:'People must match',m_all:'All rules',m_any:'Any rule',field:'Field',value:'Value',rm_cond:'Remove rule',add_cond:'Add a rule',matches:'People who match now',save_list:'Save list',e_lname:'Give the list a name',list_saved:'List saved',list_del:'List deleted',
  im_help:'Upload a spreadsheet saved as CSV. We check every row before anything is added.',im_choose:'Choose a CSV file (demo loads a sample)',im_paste:'Or paste CSV here',im_cols:'Columns: name, email, phone, tags',im_check:'Check rows',im_review:'Review import',im_empty:'Choose a file or paste at least one row',
  im_sum:'{a} ready to import. {b} need fixing and will be skipped.',im_noname:'Name is missing',im_dupe:'Already in the directory as {n}',im_twice:'Listed twice in this file',back_edit:'Back',im_n:'Import {n} people',im_done:'{n} people imported',
  merge_help2:'These records look like the same person. Merging keeps all contact details, tags, notes and roles in one profile.',same_ph:'Same phone number',same_em:'Same email',same_nm:'Similar name',notdup:'Not a duplicate',merge:'Merge',merged:'Records merged into {n}',nodups:'No duplicates found',
  ga_checkin:'General Assembly check-in',present_of:'{a} of {b} voters checked in',need:'{n} more for quorum',quorum_ok:'Quorum reached',quorum_rule:'Quorum is one quarter of eligible voters ({n}).',ga_note:'Only eligible voters appear here. Guests can attend but cannot vote.',ga_saved:'Check-in saved',
  members_n:'Members ({n})',hh_addp:'Add someone to this household',person:'Person',hh_moved:'{n} added to the household',
  group:'Group',role:'Role',start:'Start date',end:'End date',end_help:'Leave empty for ongoing staff',e_start:'Pick a start date',e_end:'End date must be after the start date',role_ok:'Role assigned',role_rm:'Role removed',
  h_active:'Active members',h_due:'{n} memberships due for renewal',h_due_tag:'This month',h_pend:'{n} membership applications to approve',review:'Review',h_dup:'{n} possible duplicate records',h_terms:'{n} board terms end',sum:'{n} people · {a} active members'}),
 ar:PX({mod_people:'الأشخاص',mod_people_d:'دليل المجتمع والعضوية ومجلس الإدارة والرسائل',
  tab_dir:'الدليل',tab_hh:'الأسر',tab_mem:'العضوية',tab_lists:'القوائم',tab_lead:'القيادة',tab_msg:'الرسائل',
  add:'إضافة شخص',add_short:'إضافة',import:'استيراد',import_t:'استيراد أشخاص من ملف CSV',mergefix:'الدمج والإصلاح',q_ph:'ابحث بالاسم أو البريد أو الهاتف',n_people:'الأشخاص: {n}',none:'لا أحد يطابق هذه التصفية',clear:'مسح التصفية',
  f_all:'الجميع',f_active:'الأعضاء الفاعلون',f_due:'مستحق التجديد',f_pending:'قيد المراجعة',f_expired:'منتهية',f_none:'غير الأعضاء',f_star:'المميّزون بنجمة',
  s_active:'فاعلة',s_pending:'قيد المراجعة',s_expired:'منتهية',s_none:'غير عضو',due_s:'التجديد قريب',
  t_volunteer:'متطوع',t_donor:'متبرع',t_teacher:'معلّم',t_parent:'وليّ أمر',t_youth:'شباب',t_newcomer:'جديد في المجتمع',t_followup:'يحتاج متابعة',
  g_board:'مجلس الإدارة',g_staff:'الموظفون',g_anycom:'أي لجنة',g_finance:'اللجنة المالية',g_education:'لجنة التعليم',g_events:'لجنة الفعاليات',g_facility:'لجنة المرافق',g_outreach:'لجنة التواصل',
  r_chair:'الرئيس',r_vice:'نائب الرئيس',r_treasurer:'أمين الصندوق',r_secretary:'أمين السر',r_director:'عضو مجلس',r_member:'عضو',r_imam:'الإمام المقيم',r_facmgr:'مدير المرافق',r_office:'مدير المكتب',r_youthdir:'مدير الشباب',r_staffm:'موظف',
  p_individual:'فردية',p_family:'عائلية',p_student:'طالب',p_senior:'كبار السن',yr:'سنة',
  hh_intro:'تضم الأسرة الأشخاص الذين يعيشون معًا. العضوية العائلية تشمل جميع البالغين في الأسرة.',
  due_t:'تجديدات مستحقة خلال 30 يومًا',due_none:'لا تجديدات مستحقة هذا الشهر',pend_t:'طلبات بانتظار الموافقة',pend_none:'لا طلبات بانتظار الموافقة',exp_t:'عضويات منتهية',
  exp_on:'تنتهي في {d}',expd:'انتهت في {d}',applied:'قدّم الطلب في {d}',renew:'تجديد',approve:'موافقة',remind:'إرسال تذكير',
  ga:'الجمعية العمومية',voters:'يحق لهم التصويت',quorum:'المطلوب للنصاب',present:'سجّلوا الحضور',vote_rule:'يحق التصويت للعضو الفاعل الذي انضم قبل الاجتماع بـ90 يومًا على الأقل وسدّد رسومه حتى موعد الاجتماع.',checkin:'فتح تسجيل الحضور',see_voters:'عرض قائمة المصوّتين',
  dues_t:'الرسوم المحصّلة في 2026',dues_sub:'عدد الدفعات هذا العام: {n}',
  lists_intro:'تتحدّث القوائم تلقائيًا. كل من يطابق الشروط يُضاف إليها، فيمكنك مراسلة القائمة في أي وقت.',
  l_expired:'أعضاء انتهت عضويتهم',l_due:'تجديدات خلال 30 يومًا',l_board:'مجلس الإدارة',l_coms:'اللجان',l_staff:'الموظفون',l_voters:'من يحق لهم التصويت',l_vols:'المتطوعون',l_pending:'طلبات العضوية المعلّقة',
  lf_status:'العضوية',lf_tag:'وسم',lf_group:'مجموعة',lf_flag:'خاص',fl_due:'التجديد مستحق خلال 30 يومًا',fl_voter:'يحق له التصويت في الجمعية العمومية',and:' و',or:' أو ',
  auto:'تتحدّث هذه القائمة تلقائيًا.',msg_list:'مراسلة هذه القائمة',delete:'حذف',newlist:'قائمة جديدة',deleted:'قائمة محذوفة',
  board_note:'تنتخبه الجمعية العمومية',staff_dir:'دليل الموظفين',ext:'تحويلة {n}',coms:'اللجان',chair_is:'الرئيس: {n}',nochair:'لا يوجد رئيس بعد',until:'المدة حتى {d}',term_end:'تنتهي المدة {d}',since:'منذ {d}',
  msg_intro:'الرسائل التي أرسلتها إلى القوائم والأشخاص. تُخصَّص كل رسالة بالاسم الأول للمستلم.',n_sent:'المستلمون: {n}',sent:'أُرسلت',nomsg:'لا رسائل بعد',newmsg:'رسالة جديدة',
  star:'تمييز بنجمة',edit:'تعديل',email:'البريد الإلكتروني',text:'رسالة نصية',phone:'الهاتف',address:'العنوان',contact:'معلومات التواصل',missing:'غير مضاف',household:'الأسرة',open:'فتح',hh_alone:'لا أحد غيره في هذه الأسرة',no_hh:'غير مرتبط بأسرة بعد',
  notes:'الملاحظات',note_ph:'أضف ملاحظة خاصة، مثل زيارة أو مكالمة',note_add:'إضافة ملاحظة',office:'المكتب',note_empty:'اكتب الملاحظة أولًا',note_ok:'أُضيفت الملاحظة',
  membership:'العضوية',plan:'نوع العضوية',status:'الحالة',member_since:'عضو منذ',applied_l:'تاريخ الطلب',expires:'تاريخ الانتهاء',in_days:'بعد {n} يومًا',voting:'التصويت في الجمعية العمومية',elig:'يحق له التصويت',not_elig:'لا يحق له التصويت بعد',can_vote:'مصوّت',
  vr_na:'التصويت للأعضاء الفاعلين فقط.',vr_new:'انضم قبل اجتماع {d} بأقل من 90 يومًا.',vr_exp:'تنتهي العضوية قبل اجتماع {d}. جدّد لتتمكن من التصويت.',
  start_mem:'بدء العضوية',involve:'المجموعات والأدوار',rmrole:'إزالة الدور',no_roles:'لا مجموعات أو أدوار بعد',assign:'تعيين دور',tags:'الوسوم',no_tags:'لا وسوم',tags_t:'وسوم {n}',
  edit_t:'تعديل بيانات الشخص',first:'الاسم الأول',last:'اسم العائلة',contact_help:'أضف بريدًا إلكترونيًا أو رقم هاتف للتواصل',phone_help:'رقم أمريكي من 10 أرقام، مثل (408) 555-0123',hh_none:'بدون أسرة',hh_new:'إنشاء أسرة جديدة',plan_none:'غير عضو',paid_now:'دُفعت الرسوم اليوم',paid_on:'تبدأ العضوية فاعلة',paid_off:'تُحفظ كطلب قيد المراجعة',
  e_first:'أدخل الاسم الأول',e_last:'أدخل اسم العائلة',e_contact:'أضف بريدًا إلكترونيًا أو رقم هاتف',e_email:'تحقق من البريد، مثل name@example.com',e_phone:'استخدم رقم هاتف من 10 أرقام',e_dupe:'{n} يستخدم هذا بالفعل. افتح ملفه بدلًا من ذلك.',e_addr:'أدخل عنوان الأسرة',
  added:'أُضيف {n} إلى الدليل',saved:'حُفظت التغييرات',cancel:'إلغاء',done:'تم',
  renew_t:'تجديد العضوية',approve_t:'الموافقة على العضوية',method:'طريقة الدفع',m_cash:'نقدًا',m_card:'بطاقة',m_check:'شيك',total:'الرسوم السنوية',new_exp:'تاريخ الانتهاء الجديد',fam_cov:'تجدّد العضوية العائلية أيضًا: {n}',lapsed:'كانت هذه العضوية منتهية. تبدأ مهلة الـ90 يومًا للتصويت من اليوم.',record:'تسجيل دفعة {a}',renewed:'أصبحت عضوية {n} فاعلة حتى {d}',
  preview:'معاينة',to:'إلى',reach:'عدد المستلمين: {n}',skip_em:'سيتم تخطي {n} لعدم وجود بريد إلكتروني',skip_ph:'سيتم تخطي {n} لعدم وجود رقم هاتف',subject:'الموضوع',message:'الرسالة',sms_cnt:'{n} / 160 حرفًا',merge_help:'تلميح: يُستبدل {first} بالاسم الأول لكل شخص',
  ins_first:'إدراج الاسم الأول',tpl_use:'استخدام قالب التجديد',tpl_subj:'حان وقت تجديد عضويتك',tpl_body:'السلام عليكم {first}،\n\nحان موعد تجديد عضويتك في مسجد الهدى. جدّد قبل الجمعية العمومية لتتمكن من التصويت.\n\nجزاكم الله خيرًا.',
  e_subj:'أضف موضوعًا',e_body:'اكتب الرسالة',e_to:'لا يوجد في هذه القائمة من يمكن مراسلته',as_seen:'كيف سيراها {n}',from:'من: مكتب مسجد الهدى',unsub:'تصلك هذه الرسالة لأنك ضمن قائمة لمسجد الهدى. إلغاء الاشتراك.',stop:'أرسل STOP لإيقاف الرسائل',demo_send:'نسخة تجريبية: لا يُرسل شيء فعليًا.',send_n:'إرسال إلى {n}',msg_sent:'أُرسلت الرسالة إلى {n} (تجريبي)',
  list_name:'اسم القائمة',match:'يجب أن يطابق الأشخاص',m_all:'كل الشروط',m_any:'أي شرط',field:'الحقل',value:'القيمة',rm_cond:'إزالة الشرط',add_cond:'إضافة شرط',matches:'المطابقون الآن',save_list:'حفظ القائمة',e_lname:'اكتب اسمًا للقائمة',list_saved:'حُفظت القائمة',list_del:'حُذفت القائمة',
  im_help:'ارفع جدولًا محفوظًا بصيغة CSV. نتحقق من كل صف قبل إضافة أي شيء.',im_choose:'اختر ملف CSV (يحمّل نموذجًا في النسخة التجريبية)',im_paste:'أو الصق بيانات CSV هنا',im_cols:'الأعمدة: name, email, phone, tags',im_check:'فحص الصفوف',im_review:'مراجعة الاستيراد',im_empty:'اختر ملفًا أو الصق صفًا واحدًا على الأقل',
  im_sum:'{a} جاهزة للاستيراد. {b} تحتاج تصحيحًا وسيتم تخطيها.',im_noname:'الاسم مفقود',im_dupe:'موجود في الدليل باسم {n}',im_twice:'مكرر في هذا الملف',back_edit:'رجوع',im_n:'استيراد ({n})',im_done:'تم استيراد {n}',
  merge_help2:'تبدو هذه السجلات لنفس الشخص. الدمج يجمع بيانات التواصل والوسوم والملاحظات والأدوار في ملف واحد.',same_ph:'رقم الهاتف نفسه',same_em:'البريد نفسه',same_nm:'اسم متشابه',notdup:'ليس مكررًا',merge:'دمج',merged:'دُمجت السجلات في ملف {n}',nodups:'لا توجد سجلات مكررة',
  ga_checkin:'تسجيل حضور الجمعية العمومية',present_of:'سجّل {a} من {b} مصوّتين',need:'ينقص {n} لاكتمال النصاب',quorum_ok:'اكتمل النصاب',quorum_rule:'النصاب ربع من يحق لهم التصويت ({n}).',ga_note:'يظهر هنا من يحق لهم التصويت فقط. يمكن للضيوف الحضور دون تصويت.',ga_saved:'حُفظ تسجيل الحضور',
  members_n:'الأفراد ({n})',hh_addp:'إضافة شخص إلى هذه الأسرة',person:'الشخص',hh_moved:'أُضيف {n} إلى الأسرة',
  group:'المجموعة',role:'الدور',start:'تاريخ البدء',end:'تاريخ الانتهاء',end_help:'اتركه فارغًا للموظف الدائم',e_start:'اختر تاريخ البدء',e_end:'يجب أن يكون تاريخ الانتهاء بعد البدء',role_ok:'عُيّن الدور',role_rm:'أُزيل الدور',
  h_active:'الأعضاء الفاعلون',h_due:'عضويات مستحقة التجديد: {n}',h_due_tag:'هذا الشهر',h_pend:'طلبات عضوية بانتظار الموافقة: {n}',review:'مراجعة',h_dup:'سجلات قد تكون مكررة: {n}',h_terms:'انتهاء مدة أعضاء في المجلس: {n}',sum:'الأشخاص: {n} · الأعضاء الفاعلون: {a}'})},
 css:`.pp_bar{display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:12px}.pp_search{flex:1 1 300px;min-width:0;height:48px;border-radius:24px;background:var(--surface-c)}.pp_chips{margin-bottom:8px}.pp_cnt{margin:8px 4px}.pp_lead{margin:0 0 16px}.pp_ell{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pp_row .tag{flex:none}.pp_star{color:var(--primary);vertical-align:-3px;margin-inline-start:6px}.avatar.pp_c0{background:var(--primary-container);color:var(--on-primary-container)}.avatar.pp_c1{background:var(--secondary-container);color:var(--on-secondary-container)}.avatar.pp_c2{background:var(--tertiary-container);color:var(--on-tertiary-container)}.avatar.pp_c3{background:var(--cat-sisters);color:var(--on-cat-sisters)}.avatar.pp_c4{background:var(--cat-fundraiser);color:var(--on-cat-fundraiser)}.avatar.pp_c5{background:var(--cat-dawah);color:var(--on-cat-dawah)}.avatar.sm{width:32px;height:32px;font-size:12px}.avatar.lg{width:72px;height:72px;font-size:26px}.pp_avs{display:flex;flex-wrap:wrap;padding-inline-start:2px}.pp_avs .avatar{box-shadow:0 0 0 2px var(--panel);margin-inline-end:-6px}.pp_avb{border:0;background:none;padding:0;border-radius:50%;width:48px;height:48px;display:grid;place-items:center}.pp_avb .avatar{margin:0;box-shadow:none}.pp_avs:has(.pp_avb){margin-inline-start:-8px;padding:0}.pp_hgrid{display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(260px,1fr))}.pp_hcard{display:flex;flex-direction:column;gap:12px;text-align:start;color:var(--on-surface);font:inherit;min-width:0}.pp_hcard>*{position:relative;z-index:1}.pp_top{display:flex;gap:12px;align-items:center;min-width:0}.pp_top .grow{flex:1;min-width:0}.pp_hero{display:flex;gap:20px;align-items:center;flex-wrap:wrap;border-radius:12px;background:var(--surface-c);padding:20px}.pp_hero .grow{flex:1 1 200px;min-width:0}.pp_stack{display:grid;gap:16px;align-content:start;min-width:0}.pp_card{min-width:0}.pp_card .list{background:var(--surface-low)}.pp_ch{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;flex-wrap:wrap}.pp_tags{display:flex;flex-wrap:wrap;gap:6px}.pp_li2{min-height:64px;gap:12px}.pp_lnk{display:flex;align-items:center;gap:16px;flex:1;min-width:0;border:0;background:none;padding:4px;margin:-4px;text-align:start;color:inherit;font:inherit;border-radius:12px}.pp_lnk>*{position:relative;z-index:1}.pp_lnk .grow{flex:1;min-width:0}.pp_li2 .btn{flex:none;padding-inline:16px}.pp_note{border-radius:12px;background:var(--surface-c);padding:10px 12px}.pp_ta{width:100%;min-height:72px;border:1px solid var(--outline);border-radius:8px;background:transparent;padding:10px 12px;font:inherit;color:var(--on-surface);resize:vertical;display:block}.pp_ta:focus{outline:2px solid var(--primary);outline-offset:-1px}.pp_ga{border-radius:12px;background:var(--primary-container);color:var(--on-primary-container);padding:20px;display:grid;gap:12px}.pp_ga .mini-stats{margin:0}.pp_ga .mini-stats div{background:color-mix(in srgb,var(--on-primary-container) 8%,transparent)}.pp_ga .mini-stats span{color:inherit}.pp_ga .lead{background:var(--primary);color:var(--on-primary)}.pp_gan{opacity:1}.pp_ga .btn.text{color:var(--on-primary-container)}.pp_plan{display:grid;grid-template-columns:1fr auto 40px;gap:8px;padding:6px 0;align-items:center}.pp_plan b{text-align:end}.pp_cgrid{display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(220px,1fr))}.pp_com{border-radius:12px;background:var(--surface-low);padding:12px;display:grid;gap:6px;min-width:0}.pp_info{display:flex;gap:12px;align-items:flex-start;border-radius:12px;background:var(--surface-c);padding:12px 16px;margin-top:8px}.pp_info .ms{color:var(--primary)}.pp_mail{border:1px solid var(--outline-variant);border-radius:12px;background:var(--surface-lowest);padding:16px;white-space:pre-wrap;overflow-wrap:anywhere}.pp_phone{border-radius:12px;background:var(--surface-c);padding:16px}.pp_bub{max-width:85%;width:fit-content;background:var(--primary-container);color:var(--on-primary-container);border-radius:18px 18px 18px 4px;padding:10px 14px;white-space:pre-wrap;overflow-wrap:anywhere}[dir="rtl"] .pp_bub{border-radius:18px 18px 4px 18px}.pp_cond{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) 48px;gap:8px;align-items:center}.pp_nt>.section:first-child{margin-top:0!important}@media(min-width:840px){.pp_nt>.section{margin-top:0!important}}.pp_h{margin:0}.pp_root,#dlg:has([data-act^="pp_"]){font-variant-numeric:tabular-nums}.pp_cond .icon-btn:disabled{color:color-mix(in srgb,var(--on-surface) 38%,transparent);cursor:default;pointer-events:none}.pp_bad{color:var(--error)}.pp_card .empty .ms,.empty>.ms{font-size:32px;display:block;margin:0 auto 8px}@media(max-width:600px){.pp_li2:has(>.tag){flex-wrap:wrap;row-gap:4px;padding-block:10px}.pp_li2:has(>.tag)>.pp_lnk{flex-basis:100%}.pp_li2>.tag{margin-inline-start:56px}.pp_cond{grid-template-columns:minmax(0,1fr) 48px}.pp_cond .tf:nth-child(2){grid-column:1}.pp_cond>.icon-btn{grid-row:1/3;grid-column:2}.pp_hero{padding:16px;gap:16px}.pp_li2 .btn{padding-inline:12px}}`,
 view(){if(st.pid&&!PID(st.pid))st.pid=null;if(st.lid&&!LISTS.find(l=>l.id===st.lid))st.lid=null;return'<div class="pp_root">'+(st.pid?profView():st.lid?listView():mainView())+'</div>'},
 summary(){return T('sum',{n:PE.length,a:PE.filter(p=>p.st==='active').length})},
 home(){const DU=PE.filter(due),PN=PE.filter(p=>p.st==='pending'),dn=dups().length,ends=ROLES.filter(r=>r.g==='board'&&r.e&&days(r.e)>=0&&days(r.e)<=60);
  return{tiles:[{icon:'card_membership',value:PE.filter(p=>p.st==='active').length,label:T('h_active'),act:'pp_go',data:{v:'mem'}}],
  upcoming:[{date:GA,title:T('ga'),sub:T('voters')+': '+voters().length,act:'pp_go',data:{v:'mem'}},...(ends.length?[{date:ends[0].e,title:T('h_terms',{n:ends.length}),sub:T('g_board'),act:'pp_go',data:{v:'lead'}}]:[])],
  attention:[DU.length&&{icon:'autorenew',tone:'md',title:T('h_due',{n:DU.length}),sub:DU.map(nm).join(MH.lang==='ar'?'، ':', '),tag:{tone:'warn',label:T('h_due_tag')},act:'pp_fsgo',data:{v:'due'}},
   PN.length&&{icon:'how_to_reg',tone:'pri',title:T('h_pend',{n:PN.length}),sub:PN.map(nm).join(MH.lang==='ar'?'، ':', '),tag:{tone:'info',label:T('review')},act:'pp_go',data:{v:'mem'}},
   dn&&{icon:'cleaning_services',tone:'lo',title:T('h_dup',{n:dn}),sub:T('mergefix'),act:'pp_merge'}].filter(Boolean)}},
 search(q){const R=PE.filter(p=>(p.n.en+' '+p.n.ar+' '+p.email+' '+p.ph.replace(/\D/g,'')).toLowerCase().includes(q)).slice(0,4).map(p=>({icon:'person',title:nm(p),sub:t('mod_people')+' · '+T('s_'+p.st),act:'pp_open',data:{id:p.id}}));
  const Ls=LISTS.filter(l=>listName(l).toLowerCase().includes(q)).slice(0,5-R.length).map(l=>({icon:'filter_alt',title:listName(l),sub:T('tab_lists')+' · '+T('n_people',{n:members(l).length}),act:'pp_openlist',data:{id:l.id}}));return[...R,...Ls]},
 create(){return[{icon:'person_add',label:T('add'),act:'pp_add'},{icon:'forward_to_inbox',label:T('newmsg'),act:'pp_compose'},{icon:'upload_file',label:T('import_t'),act:'pp_import'}]},
 fab(){return primary()},
 actions:{
  pp_tab:d=>{st.tab=d.v;st.pid=st.lid=null;render();const a=MH.$('#main .tab.on');a&&a.scrollIntoView({inline:'nearest',block:'nearest'})},
  pp_go:d=>{st.tab=d.v;st.pid=st.lid=null;MH.go('people')},
  pp_fs:d=>{st.fs=d.v;render()},pp_ft:d=>{st.ft=st.ft===d.v?'':d.v;render()},
  pp_fsgo:d=>{st.tab='dir';st.fs=d.v;st.ft='';st.q='';st.pid=st.lid=null;closeDlg();MH.go('people')},
  pp_clear:()=>{st.fs='all';st.ft='';st.q='';render()},
  pp_open:d=>{if(!PID(d.id))return;const fromDlg=MH.$('#dlg').classList.contains('on');if(fromDlg)closeDlg();st.pid=d.id;if(MH.view!=='people')MH.go('people');else rerender()},
  pp_back:()=>{if(st.pid)st.pid=null;else st.lid=null;rerender()},
  pp_openlist:d=>{st.lid=d.id;st.pid=null;st.tab='lists';if(MH.view!=='people')MH.go('people');else rerender()},
  pp_star:d=>{const p=PID(d.id);p.star=!p.star;render()},
  pp_add:()=>{st.form={first:'',last:'',email:'',ph:'',hh:'',addr:'',plan:'',paid:true,tags:[],err:{}};personDlg()},
  pp_edit:d=>{const p=PID(d.id),parts=p.n.en.split(' ');const pre=/^(Dr\.|Imam)$/.test(parts[0])?parts.shift()+' ':'';st.form={id:p.id,first:pre+parts[0],last:parts.slice(1).join(' '),email:p.email,ph:p.ph,hh:p.hh||'',addr:'',plan:'',tags:[...p.tags],err:{}};personDlg()},
  pp_f_tag:d=>{collectForm();const f=st.form;f.tags=f.tags.includes(d.v)?f.tags.filter(x=>x!==d.v):[...f.tags,d.v];personDlg()},
  pp_f_paid:()=>{collectForm();st.form.paid=!st.form.paid;personDlg()},
  pp_f_save:()=>{collectForm();const f=st.form,e={};const em=f.email.trim().toLowerCase(),phr=f.ph.trim(),pf=phr?phFmt(phr):'';
   if(!f.first.trim())e.first=T('e_first');if(!f.last.trim())e.last=T('e_last');
   if(!em&&!phr)e.email=T('e_contact');else if(em&&!EMRE.test(em))e.email=T('e_email');
   if(phr&&!pf)e.ph=T('e_phone');if(f.hh==='new'&&!f.addr.trim())e.addr=T('e_addr');
   const dupE=em&&PE.find(p=>p.id!==f.id&&p.email===em),dupP=pf&&PE.find(p=>p.id!==f.id&&p.ph===pf);
   if(!e.email&&dupE)e.email=T('e_dupe',{n:nm(dupE)});if(!e.ph&&dupP)e.ph=T('e_dupe',{n:nm(dupP)});
   f.err=e;if(Object.keys(e).length){personDlg();setTimeout(()=>{const x=MH.$('#dlg [aria-invalid="true"]');x&&x.focus()},60);return}
   const full=(f.first.trim()+' '+f.last.trim()).replace(/\s+/g,' ');let hh=f.hh;
   if(hh==='new'){hh=nid('h');HHS.push({id:hh,n:P(f.last.trim()+' household','عائلة '+f.last.trim()),addr:f.addr.trim()})}
   if(f.id){const p=PID(f.id);const changed=p.n.en!==full;if(changed)p.n=P(full,full);Object.assign(p,{email:em,ph:pf||'',hh,tags:f.tags});closeDlg();render();snack(T('saved'));return}
   const p={id:nid('p'),n:P(full,full),hh,st:'none',plan:'',since:null,exp:null,tags:f.tags,email:em,ph:pf||'',star:false,notes:[]};
   if(f.plan){p.plan=f.plan;p.since=TODAY;if(f.paid){p.st='active';p.exp=addY(TODAY);PAY.push({pid:p.id,amt:PRICE[f.plan],d:TODAY,plan:f.plan})}else p.st='pending'}
   PE.push(p);st.form=null;closeDlg();st.pid=p.id;if(MH.view!=='people')MH.go('people');else rerender();snack(T('added',{n:full}),'person_add')},
  pp_renew:d=>{const p=PID(d.id);st.rn={plan:p.plan||'individual',m:'cash',ap:false};renewDlg(d.id,false)},
  pp_approve:d=>{const p=PID(d.id);st.rn={plan:p.plan||'individual',m:'cash',ap:true};renewDlg(d.id,true)},
  pp_rn_m:(d,el)=>{st.rn.m=d.v;const b=el.closest('.seg');b.querySelectorAll('button').forEach(x=>{const on=x.dataset.v===d.v;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on)});},
  pp_rn_save:d=>{const p=PID(d.id),f=st.rn;const base=p.exp&&p.exp>TODAY?p.exp:TODAY,exp=addY(base);
   const group=f.plan==='family'&&p.hh?hhPeople(p.hh).filter(x=>x.id===p.id||(x.st!=='none'&&x.plan==='family')):[p];
   group.forEach(x=>{if(x.st!=='active')x.since=TODAY;x.st='active';x.plan=f.plan;x.exp=exp});
   PAY.push({pid:p.id,amt:PRICE[f.plan],d:TODAY,plan:f.plan,m:f.m});closeDlg();render();snack(T('renewed',{n:nm(p),d:fD(exp)}),'verified')},
  pp_compose:d=>{const to=d.to||(st.lid)||'l1';st.cm={ch:d.ch||(to.startsWith('p:')&&!PID(to.slice(2)).email?'sms':'email'),to,subj:'',body:'',step:1,err:{}};composeDlg()},
  pp_cm_ch:d=>{st.cm.ch=d.v;st.cm.err={};composeDlg()},
  pp_cm_ins:()=>{const el=document.getElementById('pp_c_body');const c=st.cm;const pos=Math.min(c.caret??c.body.length,c.body.length);c.caret=pos+7;c.body=c.body.slice(0,pos)+'{first}'+c.body.slice(pos);composeDlg();const n=document.getElementById('pp_c_body');if(n){n.focus();n.selectionStart=n.selectionEnd=pos+7}},
  pp_cm_tpl:()=>{const c=st.cm;c.subj=T('tpl_subj');c.caret=null;c.body=c.ch==='sms'?T('tpl_body').split('\n\n').slice(0,2).join(' '):T('tpl_body');c.err={};composeDlg()},
  pp_cm_next:()=>{const c=st.cm,e={};const ok=recips(c.to).filter(p=>c.ch==='email'?p.email:p.ph);
   if(!ok.length)e.to=T('e_to');if(c.ch==='email'&&!c.subj.trim())e.subj=T('e_subj');if(!c.body.trim())e.body=T('e_body');
   c.err=e;if(Object.keys(e).length){composeDlg();return}c.step=2;composeDlg()},
  pp_cm_back:()=>{st.cm.step=1;composeDlg()},
  pp_cm_send:()=>{const c=st.cm,ok=recips(c.to).filter(p=>c.ch==='email'?p.email:p.ph);MSGS.unshift({id:nid('m'),ch:c.ch,to:c.to,subj:P(c.subj,c.subj),body:P(c.body,c.body),n:ok.length,d:TODAY});st.cm=null;closeDlg();render();snack(T('msg_sent',{n:ok.length}),'send')},
  pp_msgopen:d=>{const m=MSGS.find(x=>x.id===d.id);openDlg(head(m.ch==='sms'?T('text'):esc(L(m.subj)))+`<div class="dlg-body">${MH.kv(m.ch==='sms'?'sms':'mail',T('to'),esc(toName(m.to))+' · '+T('n_sent',{n:m.n}))}${MH.kv('schedule',T('sent'),fD(m.d))}<div class="${m.ch==='sms'?'pp_phone':'pp_mail'}">${m.ch==='sms'?`<div class="pp_bub">${esc(L(m.body))}</div>`:`<div class="t-body-m">${esc(L(m.body))}</div>`}</div></div>`+foot(`${B('tonal','closeDlg',t('close'),0)}`))},
  pp_newlist:()=>{st.lb={name:'',match:'all',conds:[['status','active'],['tag','volunteer']],err:''};listDlg()},
  pp_lb_m:d=>{st.lb.match=d.v;listDlg()},
  pp_lb_add:()=>{st.lb.conds.push(['tag','volunteer']);listDlg()},
  pp_lb_rm:d=>{if(st.lb.conds.length>1)st.lb.conds.splice(+d.i,1);listDlg()},
  pp_lb_save:()=>{const b=st.lb;if(!b.name.trim()){b.err=T('e_lname');listDlg();return}const l={id:nid('l'),name:b.name.trim(),match:b.match,conds:b.conds.map(c=>[...c]),sys:false};LISTS.push(l);st.lb=null;closeDlg();st.tab='lists';st.lid=l.id;st.pid=null;if(MH.view!=='people')MH.go('people');else rerender();snack(T('list_saved'),'playlist_add_check')},
  pp_dellist:()=>{const i=LISTS.findIndex(l=>l.id===st.lid);if(i>=0&&!LISTS[i].sys)LISTS.splice(i,1);st.lid=null;rerender();snack(T('list_del'),'delete')},
  pp_import:()=>{st.im={text:'',rows:null,err:''};importDlg()},
  pp_im_file:()=>{st.im.text=SAMPLE;st.im.err='';importDlg()},
  pp_im_prev:()=>{const m=st.im;m.text=val('pp_im_text')||m.text;if(!m.text.trim()){m.err=T('im_empty');importDlg();return}m.err='';m.rows=parseCSV(m.text);if(!m.rows.length){m.rows=null;m.err=T('im_empty')}importDlg()},
  pp_im_back:()=>{st.im.rows=null;importDlg()},
  pp_im_go:()=>{const R=st.im.rows.filter(r=>!r.err);R.forEach(r=>PE.push({id:nid('p'),n:P(r.name,r.name),hh:'',st:'none',plan:'',since:null,exp:null,tags:r.tags,email:r.email,ph:r.ph,star:false,notes:[]}));st.im=null;closeDlg();st.tab='dir';st.fs='none';st.pid=st.lid=null;if(MH.view!=='people')MH.go('people');else rerender();snack(T('im_done',{n:R.length}),'upload_file')},
  pp_merge:()=>mergeDlg(),
  pp_mg_skip:d=>{st.dis.add(d.k);mergeDlg();render()},
  pp_mg_do:d=>{const[ia,ib]=d.k.split('-'),a=PID(ia),b=PID(ib);if(!a||!b)return;const sc=p=>(p.st!=='none'?4:0)+(p.email?1:0)+(p.hh?1:0)+rolesOf(p.id).length;const[keep,drop]=sc(a)>=sc(b)?[a,b]:[b,a];
   keep.email=keep.email||drop.email;keep.ph=keep.ph||drop.ph;keep.hh=keep.hh||drop.hh;keep.tags=[...new Set([...keep.tags,...drop.tags])];keep.notes=[...keep.notes,...drop.notes].sort((x,y)=>y.d-x.d);
   ROLES.forEach(r=>{if(r.pid===drop.id)r.pid=keep.id});PE.splice(PE.indexOf(drop),1);if(st.pid===drop.id)st.pid=keep.id;mergeDlg();render();snack(T('merged',{n:nm(keep)}),'cleaning_services')},
  pp_ga:()=>gaDlg(),
  pp_ga_t:d=>{st.ga.has(d.id)?st.ga.delete(d.id):st.ga.add(d.id);gaDlg()},
  pp_ga_done:()=>{closeDlg();render();snack(T('ga_saved'),'how_to_reg')},
  pp_hh:d=>hhDlg(d.id),
  pp_hh_add:d=>{const pid=val('pp_hh_sel'),p=PID(pid);if(!p)return;p.hh=d.id;hhDlg(d.id);render();snack(T('hh_moved',{n:nm(p)}),'home')},
  pp_noteadd:d=>{const v=val('pp_note');if(!v){snack(T('note_empty'),'error');MH.$('#pp_note').focus();return}PID(d.id).notes.unshift({d:TODAY,txt:P(v,v)});render();snack(T('note_ok'),'sticky_note_2')},
  pp_tags:d=>tagsDlg(d.id),
  pp_tg_t:d=>{const p=PID(d.id);p.tags=p.tags.includes(d.v)?p.tags.filter(x=>x!==d.v):[...p.tags,d.v];tagsDlg(d.id)},
  pp_tg_done:()=>{closeDlg();render();snack(T('saved'))},
  pp_role:d=>{st.rf={pid:d.id,g:'board',r:'director',s:'2027-01-01',e:'2028-12-31'};roleDlg()},
  pp_rf_save:()=>{const f=st.rf;f.s=val('pp_rf_s');f.e=val('pp_rf_e');f.es=f.ee='';const s=pd(f.s),e=pd(f.e);
   if(!s)f.es=T('e_start');if(s&&f.e&&(!e||e<=s))f.ee=T('e_end');if(f.es||f.ee){roleDlg();return}
   ROLES.push({id:'r'+(++rseq),pid:f.pid,g:f.g,r:f.r,s,e:e||null});st.rf=null;closeDlg();render();snack(T('role_ok'),'badge')},
  pp_rmrole:d=>{const i=ROLES.findIndex(r=>r.id===d.id);if(i>=0)ROLES.splice(i,1);render();snack(T('role_rm'),'delete')}
 },
 onInput(e){const id=e.target.id||'';if(!id.startsWith('pp_'))return false;const er=e.target.closest('.tf.err');if(er&&id!=='pp_q'){er.classList.remove('err');e.target.removeAttribute('aria-invalid');const h=er.querySelector('.help');if(h&&id!=='pp_c_body')h.textContent='';if(st.cm&&st.cm.err)delete st.cm.err[id==='pp_c_subj'?'subj':'body'];}
  if(id==='pp_q'){st.q=e.target.value;const r=dirRows();const a=document.getElementById('pp_rows'),c=document.getElementById('pp_cnt');if(a)a.innerHTML=r.html;if(c)c.textContent=T('n_people',{n:r.n});return true}
  if(id==='pp_c_subj'&&st.cm){st.cm.subj=e.target.value;return true}
  if(id==='pp_c_body'&&st.cm){st.cm.body=e.target.value;st.cm.caret=e.target.selectionStart;const c=document.getElementById('pp_c_cnt');if(c&&!(st.cm.err||{}).body)c.textContent=st.cm.ch==='sms'?T('sms_cnt',{n:st.cm.body.length}):T('merge_help');return true}
  if(id==='pp_lb_name'&&st.lb){st.lb.name=e.target.value;return true}
  if(id==='pp_im_text'&&st.im){st.im.text=e.target.value;return true}
  return true},
 onChange(e){const id=e.target.id||'';if(!id.startsWith('pp_'))return false;const v=e.target.value;
  if(id==='pp_c_to'&&st.cm){st.cm.to=v;st.cm.err={};composeDlg();return true}
  if(id==='pp_f_hh'||id==='pp_f_plan'){collectForm();personDlg();return true}
  if(id==='pp_rn_plan'&&st.rn){st.rn.plan=v;const p=MH.$('#dlg [data-act="pp_rn_save"]');renewDlg(p.dataset.id,st.rn.ap);return true}
  if(st.lb&&/^pp_lb_[fv]\d$/.test(id)){const i=+id.slice(-1);if(id[6]==='f'){st.lb.conds[i]=[v,FIELDS[v][0]]}else st.lb.conds[i][1]=v;listDlg();return true}
  if(id==='pp_rf_g'&&st.rf){st.rf.s=val('pp_rf_s');st.rf.e=val('pp_rf_e');st.rf.g=v;if(v==='staff')st.rf.e='';roleDlg();return true}
  if(id==='pp_rf_r'&&st.rf){st.rf.r=v;return true}
  return true}
});
})();
