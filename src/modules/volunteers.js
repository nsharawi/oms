/* Volunteers module: opportunities with roles and shifts, sign-up requests, profiles and background checks, teams, check-in, hours and recognition. Real data on SQL Connect (dataconnect/connector/volunteers.gql). */
(function(){
const {register,t,esc,ms,deptHead,openDlg,closeDlg,head,snack,render,go,initials,fDay,fFull,fTime,dataAttrs,kv}=MH;
const DAYMS=864e5;
const sod=d=>new Date(d.getFullYear(),d.getMonth(),d.getDate());
const today=()=>sod(new Date());
const same=(a,b)=>sod(a).getTime()===sod(b).getTime();
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const pISO=s=>{const m=/^(\d{4})-(\d\d)-(\d\d)/.exec(s||'');return m?new Date(+m[1],m[2]-1,+m[3]):null};
const hm=s=>{const m=/^(\d\d):(\d\d)/.exec(s||'');return m?[+m[1],+m[2]]:null};
const tr=sh=>fTime(sh.s)+' – '+fTime(sh.e);
const hrsOf=sh=>Math.min(16,Math.max(.5,Math.round((sh.e-sh.s)/18e5)/2));
const fmtH=n=>String(Math.round(n*10)/10);
const wdLong=d=>new Intl.DateTimeFormat(MH.lang==='ar'?'ar':'en-US',{weekday:'long'}).format(d);

/* ---------- reference lists (labels only; records come from the database) ---------- */
const P=MH.P;
const SK={parking:P('Parking','المواقف'),setup:P('Event setup','تجهيز الفعاليات'),cooking:P('Cooking','الطبخ'),serving:P('Serving food','تقديم الطعام'),cleaning:P('Cleaning','النظافة'),kids:P('Working with children','العمل مع الأطفال'),driving:P('Driving','القيادة'),firstaid:P('First aid','الإسعافات الأولية'),tech:P('Audio and tech','الصوت والتقنية'),design:P('Design and media','التصميم والإعلام'),ghusl:P('Ghusl','الغُسل'),lang:P('Translation','الترجمة')};
const IN={youth:P('Youth','الشباب'),events:P('Events','الفعاليات'),food:P('Food drives','حملات الطعام'),dawah:P('Outreach','الدعوة والتواصل'),funeral:P('Funeral services','خدمات الجنائز'),ramadan:P('Ramadan programs','برامج رمضان')};
const DAYS=[P('Sun','الأحد'),P('Mon','الاثنين'),P('Tue','الثلاثاء'),P('Wed','الأربعاء'),P('Thu','الخميس'),P('Fri','الجمعة'),P('Sat','السبت')];
const REL=['spouse','parent','guardian','sibling','child','friend'];
const ICONS=['groups','local_parking','restaurant','cleaning_services','school','volunteer_activism','celebration','handyman','directions_car','campaign'];
const MILES0=[10,25,50,100,250];let MILES=MILES0;
const REL2=['parent','guardian'];
const L=MH.L;

/* ---------- state and data ---------- */
const st=MH.state.volunteers={tab:'opps',page:'main',oppId:null,mode:'signup',sel:[],chip:'all',pq:'',pf:'all',ciq:'',hseg:'pending',rseg:'month',rp:'hours',f:{},redraw:null,kiosk:false,kq:'',kcode:'',kmsg:''};
let cache=null;
/* choices remembered for this session (cleared on organization switch), used as defaults the next time */
let LAST={};let WZC=null;
MH.onOrgChange(()=>{LAST={};WZC=null;kioskOff();Object.assign(st,{tab:'opps',page:'main',oppId:null,mode:'signup',sel:[],chip:'all',pq:'',pf:'all',ciq:'',f:{},redraw:null,kq:'',kcode:'',kmsg:''});cache=null});
const canM=()=>MH.can('volunteers','manage');
const canE=()=>MH.can('volunteers','edit');
const LD=()=>MH.loader('volunteers.data',()=>MH.db.q('VlData',{}));
const LP=()=>canE()?MH.loader('volunteers.private',()=>MH.db.q('VlPrivate',{})):null;
const LM=()=>MH.loader('volunteers.me',()=>MH.db.q('VlMe',{}));
const CFG0={youth:false,miles:MILES0,signer:'',title:''};
const EMPTY={vols:[],teams:[],opps:[],shifts:[],hours:[],reqs:[],trs:[],letters:[],rec:new Set(),cfg:CFG0};
let M=EMPTY;
function sync(){const a=LD(),p=LP();if(!a.data){/* keep the last data while a save reloads it */if(cache&&a.status==='loading'){M=cache.m;return M}M=EMPTY;return null}const pd=p&&(p.data||(p.status==='loading'&&cache?cache.p:null));
 if(cache&&cache.a===a.data&&cache.p===pd){M=cache.m;return M}
 const d=a.data,m={};
 const c0=d.vlConfig;m.cfg=c0?{youth:!!c0.youthRules,miles:(c0.milestones&&c0.milestones.length?c0.milestones.slice().sort((x,y)=>x-y):MILES0),signer:c0.signerName||'',title:c0.signerTitle||''}:CFG0;MILES=m.cfg.miles;
 m.trs=(d.vlTrainings||[]).map(x=>({id:x.id,name:x.name,months:x.validMonths||null,kids:!!x.kids}));
 const tmOf={};(d.vlTeamMembers||[]).forEach(x=>{(tmOf[x.volunteer.id]=tmOf[x.volunteer.id]||[]).push(x.team.id)});
 const con={},cl={},trOf={};if(pd){pd.vlContacts.forEach(c=>con[c.volunteer.id]=c);pd.vlClearances.forEach(c=>cl[c.volunteer.id]=c);(pd.vlTrainingRecords||[]).forEach(r=>{(trOf[r.volunteer.id]=trOf[r.volunteer.id]||{})[r.training.id]={done:pISO(r.completedOn),exp:pISO(r.expiresOn)}})}
 m.vols=d.vlVolunteers.map(v=>{const c=con[v.id],k=cl[v.id];return{id:v.id,n:v.name,g:v.gender||'',sk:(v.skills||[]).filter(x=>SK[x]),in:(v.interests||[]).filter(x=>IN[x]),av:v.availDays||[],tm:tmOf[v.id]||[],
  priv:!!pd,email:c?c.email:'',ph:c?c.phone||'':'',ec:{n:c&&c.ecName||'',r:c&&c.ecRelation||'',ph:c&&c.ecPhone||''},waiver:!!(c&&c.waiverAt),
  dob:c?pISO(c.birthDate):null,gd:{n:c&&c.guardianName||'',ph:c&&c.guardianPhone||'',em:c&&c.guardianEmail||'',at:c&&c.guardianConsentAt?new Date(c.guardianConsentAt):null,by:c&&c.guardianConsentBy||''},tr:trOf[v.id]||{},
  cl:k?{s:k.status,exp:pISO(k.expiresOn),at:pISO(k.submittedOn)}:{s:pd?'none':'hidden',exp:null,at:null}}});
 m.teams=d.vlTeams.map(x=>({id:x.id,name:x.name,icon:x.icon||'groups',g:x.gender||'',lead:x.lead?x.lead.id:''}));
 const roles={};d.vlRoles.forEach(r=>{(roles[r.opportunity.id]=roles[r.opportunity.id]||[]).push({id:r.id,name:r.name,kids:!!r.kids})});
 m.opps=d.vlOpps.map(o=>({id:o.id,icon:o.icon||'volunteer_activism',name:o.name,loc:o.location||'',rec:o.recurrence||null,team:o.team?o.team.id:'',waiver:!!o.waiver,roles:roles[o.id]||[],g:o.gender||'',min:o.minAge||null,arch:!!o.archived,trn:o.training?o.training.id:''}));
 const sus={};d.vlSignups.forEach(x=>{(sus[x.shift.id]=sus[x.shift.id]||[]).push({id:x.id,v:x.volunteer.id,st:x.status,c:x.createdAt?new Date(x.createdAt):new Date(0),at:x.checkedInAt?new Date(x.checkedInAt):null})});
 m.shifts=d.vlShifts.map(s=>({id:s.id,o:s.opportunity.id,r:s.role.id,s:new Date(s.startsAt),e:new Date(s.endsAt),need:s.need,cx:!!s.cancelled,su:(sus[s.id]||[]).sort((x,y)=>x.c-y.c)}));
 m.hours=d.vlHourLogs.map(h=>({id:h.id,v:h.volunteer.id,o:h.opportunity?h.opportunity.id:null,d:new Date(h.workedAt),h:h.hours,st:h.status,note:h.note||'',src:h.source||'',rby:h.reviewedBy||'',rat:h.reviewedAt?new Date(h.reviewedAt):null}));
 m.rec=new Set((d.vlRecognitions||[]).map(r=>r.volunteer.id+'|'+r.milestone));
 m.reqs=pd?pd.vlSignupRequests.map(q=>({id:q.id,sh:q.shift.id,name:q.name,email:q.email,ph:q.phone||'',waiver:!!q.waiver,minor:!!q.minor,gn:q.guardianName||'',ge:q.guardianEmail||'',at:new Date(q.createdAt)})):[];
 m.letters=pd?(pd.vlLetters||[]).map(l=>({id:l.id,v:l.volunteer.id,from:pISO(l.fromDate),to:pISO(l.toDate),h:l.hours,purpose:l.purpose,by:l.issuedBy||'',at:new Date(l.createdAt)})):[];
 const had=!!cache;cache={a:a.data,p:pd,m};M=m;
 /* fresh data after a save: redraw an open list dialog so it shows the change (form dialogs are never rebuilt under the person typing) */
 if(had&&st.redraw&&st.live&&MH.$('#dlg').classList.contains('on')){const f=st.redraw;setTimeout(()=>{if(st.redraw===f&&MH.$('#dlg').classList.contains('on'))f()},0)}
 return m}
const myIds=()=>{const l=LM();return l.data?l.data.vlContacts.map(c=>c.volunteer.id):[]};

/* ---------- derived data ---------- */
const vol=id=>M.vols.find(v=>v.id===id);
const opp=id=>M.opps.find(o=>o.id===id);
const team=id=>M.teams.find(x=>x.id===id);
const shift=id=>M.shifts.find(s=>s.id===id);
const role=s=>{const o=opp(s.o);return(o&&o.roles.find(r=>r.id===s.r))||{name:'',kids:false}};
const vn=v=>v?v.n:'';
const oName=s=>(opp(s.o)||{name:''}).name;
const filled=s=>s.su.filter(x=>x.st!=='noshow'&&x.st!=='wait').length;
const waitL=s=>s.su.filter(x=>x.st==='wait');
const trn=id=>M.trs.find(x=>x.id===id);
const openN=s=>Math.max(0,s.need-filled(s));
const upcoming=s=>!s.cx&&s.s>=today();
const shiftsOf=o=>M.shifts.filter(s=>s.o===o&&!s.cx);
const inWeek=s=>!s.cx&&s.s>=today()&&s.s<new Date(+today()+7*DAYMS);
const clStat=v=>{const c=v.cl;if(c.s!=='cleared')return c.s;if(!c.exp||c.exp<today())return'expired';return(c.exp-today())<=45*DAYMS?'expiring':'cleared'};
const canKids=v=>['cleared','expiring'].includes(clStat(v));
const clTag=v=>{const s=clStat(v);if(s==='hidden')return'';const m={cleared:['ok','verified_user'],expiring:['warn','schedule'],expired:['bad','gpp_bad'],pending:['info','hourglass_top'],none:['neutral','shield']}[s]||['neutral','shield'];
 return`<span class="tag ${m[0]}">${ms(m[1])}${esc(s==='expiring'?t('vl_cl_expd',{d:fDay(v.cl.exp)}):t('vl_cl_'+s))}</span>`};
const ageOf=v=>{if(!v||!v.dob)return null;const n=today(),b=v.dob;let a=n.getFullYear()-b.getFullYear();if(n.getMonth()<b.getMonth()||(n.getMonth()===b.getMonth()&&n.getDate()<b.getDate()))a--;return a};
const isMinor=v=>{const a=ageOf(v);return a!==null&&a<18};
const trStat=(v,tid)=>{const r=v&&v.tr&&v.tr[tid];if(!r)return'missing';if(!r.exp)return'ok';if(r.exp<today())return'expired';return(r.exp-today())<=45*DAYMS?'expiring':'ok'};
const trOk=(v,tid)=>['ok','expiring'].includes(trStat(v,tid));
const trDue=v=>v.priv&&M.opps.some(o=>!o.arch&&o.trn&&v.tm.includes(o.team)&&!trOk(v,o.trn))||Object.keys(v.tr||{}).some(k=>['expiring','expired'].includes(trStat(v,k)));
/* Reasons a volunteer cannot take a shift. Gender is public; age, guardian consent, checks and training need Edit access (private data). */
function blocks(v,s){const o=opp(s.o)||{},r=role(s),b=[];if(!v)return b;
 if(o.g&&v.g!==o.g)b.push(t(o.g==='b'?'vl_bk_b':'vl_bk_s'));
 if(!v.priv)return b;
 if(r.kids&&!canKids(v))b.push(t('vl_cl_needed'));
 const a=ageOf(v);if(o.min&&(a===null||a<o.min))b.push(t(a===null?'vl_bk_age_unknown':'vl_bk_age',{n:o.min}));
 if(isMinor(v)&&!v.gd.at)b.push(t('vl_bk_guardian'));
 if(o.trn&&!trOk(v,o.trn))b.push(t('vl_bk_training',{n:(trn(o.trn)||{name:''}).name}));
 return b}
const gTag=o=>o.g?`<span class="tag info">${ms(o.g==='b'?'man':'woman')}${t(o.g==='b'?'vl_b_only':'vl_s_only')}</span>`:'';
const appr=v=>M.hours.filter(h=>h.v===v&&h.st==='approved');
const inMonth=d=>{const n=new Date();return d.getMonth()===n.getMonth()&&d.getFullYear()===n.getFullYear()};
const monthH=v=>appr(v).filter(h=>inMonth(h.d)).reduce((a,h)=>a+h.h,0);
const totalH=v=>appr(v).reduce((a,h)=>a+h.h,0);
const nextMile=n=>MILES.find(m=>m>n);
const orgMonth=()=>M.vols.reduce((a,v)=>a+monthH(v.id),0);
const openWeek=()=>M.shifts.filter(inWeek).reduce((a,s)=>a+openN(s),0);
const todayShifts=()=>M.shifts.filter(s=>!s.cx&&same(s.s,new Date())).sort((a,b)=>a.s-b.s);
const pend=()=>M.hours.filter(h=>h.st==='pending');
const mySu=s=>{const me=myIds();return s.su.find(x=>me.includes(x.v))};
const recTxt=o=>{if(o.rec!=='weekly')return'';const f=shiftsOf(o.id)[0];return f?t('vl_every',{d:wdLong(f.s)}):t('vl_recurring')};
function fillTag(list){const need=list.reduce((a,s)=>a+s.need,0),f=list.reduce((a,s)=>a+filled(s),0),open=need-f;
 if(!list.length)return`<span class="tag neutral">${t('vl_past')}</span>`;
 if(open<=0)return`<span class="tag ok">${ms('check_circle')}${t('vl_full')}</span>`;
 const urgent=list.some(s=>s.s-today()<3*DAYMS&&filled(s)/s.need<.5);
 return`<span class="tag ${urgent?'bad':'warn'}">${t(urgent?'vl_urgent':'vl_open_n',{n:open})}</span>`}
const E=x=>esc(L(x));
const H1=x=>`<span role="heading" aria-level="1">${x}</span>`;
const AV=v=>`<span class="avatar">${esc(initials(vn(v)||'?'))}</span>`;
const DB=d=>`<span class="datebox"><b class="num">${d.getDate()}</b><small>${MH.fMon(d)}</small></span>`;
const IB=(act,ic,lbl,data,cls='')=>`<button class="icon-btn st" data-act="${act}" ${dataAttrs(data)} aria-label="${lbl}" title="${lbl}">${ms(ic,cls)}</button>`;
const SEG=(cur,keys,act,pre)=>`<div class="seg">${keys.map(k=>`<button class="st ${cur===k?'on':''}" data-act="${act}" data-v="${k}" aria-pressed="${cur===k}">${cur===k?ms('check'):''}${t(pre+k)}</button>`).join('')}</div>`;
const CHIPS=(cur,keys,act,pre)=>keys.map(k=>`<button class="chip st ${cur===k?'on':''}" data-act="${act}" data-v="${k}" aria-pressed="${cur===k}">${cur===k?ms('check'):''}${t(pre+k)}</button>`).join('');
const MINI=a=>`<div class="mini-stats vl_mini">${a.map(([v,l])=>`<div><b class="num">${v}</b><span>${esc(l)}</span></div>`).join('')}</div>`;
const bar=(a,b)=>`<div class="bar"><i style="width:${b?Math.min(100,a/b*100):0}%"></i></div>`;
const EV=(icon,tk,sk,btn='')=>MH.emptyView(icon,t(tk),sk?t(sk):'',btn?`<div style="margin-top:12px">${btn}</div>`:'');
const BTN=(act,ic,lk,data)=>`<button class="btn filled has-icon st" data-act="${act}" ${dataAttrs(data||{})}>${ms(ic)}${t(lk)}</button>`;
function milestone(v,before){const after=totalH(v);const m=MILES.filter(x=>before<x&&after>=x).pop();if(m)setTimeout(()=>snack(t('vl_ms_hit',{n:vn(vol(v)),h:m}),'military_tech'),900)}

/* ---------- form helpers ---------- */
const help=e=>e?`<span class="help">${esc(e)}</span>`:'';
const tf=(k,lbl,o={})=>`<label class="tf ${o.err?'err':''}"><input id="vl_f_${k}" type="${o.type||'text'}" value="${esc(st.f[k]??'')}" ${o.a||''}><span class="lbl">${esc(lbl)}</span>${help(o.err||o.help)}</label>`;
const ta=(k,lbl,o={})=>`<label class="tf ${o.err?'err':''}"><textarea id="vl_f_${k}">${esc(st.f[k]??'')}</textarea><span class="lbl">${esc(lbl)}</span>${help(o.err)}</label>`;
const sel=(k,lbl,opts,err)=>`<label class="tf ${err?'err':''}"><select id="vl_f_${k}">${opts.map(([v,l])=>`<option value="${esc(v)}" ${String(st.f[k]??'')===String(v)?'selected':''}>${esc(l)}</option>`).join('')}</select><span class="lbl">${esc(lbl)}</span>${ms('arrow_drop_down','trail')}${help(err)}</label>`;
const chipSet=(g,items,lbl)=>`<div><div class="t-label-l vl_flbl">${esc(lbl)}</div><div class="chips vl_wrap">${items.map(([k,l])=>{const on=(st.f[g]||[]).map(String).includes(String(k));return`<button type="button" class="chip st ${on?'on':''}" data-act="vl_ftog" data-g="${g}" data-k="${k}" aria-pressed="${on}">${on?ms('check'):''}${esc(l)}</button>`}).join('')}</div></div>`;
const segF=(g,items)=>`<div class="seg full">${items.map(([k,l])=>`<button type="button" class="st ${st.f[g]===k?'on':''}" aria-pressed="${st.f[g]===k}" data-act="vl_fseg" data-g="${g}" data-k="${k}">${st.f[g]===k?ms('check'):''}${esc(l)}</button>`).join('')}</div>`;
const foot=(primary,act,data={},cancel='closeDlg')=>`<div class="dlg-foot"><button class="btn text st" data-act="${cancel}">${t('vl_cancel')}</button><button class="btn filled st" data-act="${act}" ${dataAttrs(data)}>${esc(primary)}</button></div>`;
const emailOk=s=>/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s||'');
const phoneOk=s=>!s||String(s).replace(/\D/g,'').length>=10;
const vOpts=(blank)=>[...(blank?[['',blank]]:[]),...M.vols.slice().sort((a,b)=>vn(a).localeCompare(vn(b))).map(v=>[v.id,vn(v)])];
const atNoon=d=>new Date(d.getFullYear(),d.getMonth(),d.getDate(),12,0).toISOString();
/* RD(fn, live): the open dialog's redraw. Live (list) dialogs redraw when fresh data arrives; forms redraw only on the person's own actions. */
const RD=(fn,live)=>{st.redraw=fn;st.live=!!live;st.dyn=null};

/* ---------- views ---------- */
const TABS=()=>['opps','mine',...(canE()?['ci']:[]),'people','teams','hours','rec','rep'];
const DESK={opps:['add','vl_new_opp','vl_newopp',1],mine:['search','vl_find','vl_tab',0],ci:['person_add','vl_walkup','vl_walk',1],people:['person_add','vl_add_vol','vl_edit',1],teams:['group_add','vl_new_team','vl_newteam',1],hours:['more_time','vl_log','vl_log',1]};
const deskAct=k=>{const d=DESK[k];return d&&(!d[3]||canE())?d:null};
const PHA=(...a)=>{const h=a.filter(Boolean).join('');return h?`<div class="vl_pha">${h}</div>`:''};
function view(){const a=LD();LP();LM();
 if(a.status==='error'&&!a.data)return'<div class="vl_root">'+deptHead(H1(t('mod_volunteers')),'go','departments')+MH.errorView(a.error,'vl_retry')+'</div>';
 if(!a.data)return'<div class="vl_root">'+deptHead(H1(t('mod_volunteers')),'go','departments')+MH.loadingView()+'</div>';
 sync();if(st.kiosk)setTimeout(kioskPaint,0);
 if(st.dyn&&st.redraw&&MH.dlgIsOpen()){const x=st.dyn();if(x!==st.dynS){st.dynS=x;const f=st.redraw;setTimeout(()=>{if(st.redraw===f&&MH.dlgIsOpen())f()},0)}}
 if(st.page==='opp'){if(opp(st.oppId))return oppPage();if(a.refreshing)return'<div class="vl_root">'+deptHead(H1(t('mod_volunteers')),'go','departments')+MH.loadingView()+'</div>'}st.page='main';
 if(!TABS().includes(st.tab))st.tab='opps';
 const cnt={opps:M.opps.filter(o=>!o.arch).length,mine:M.shifts.filter(s=>upcoming(s)&&mySu(s)).length,ci:todayShifts().length,people:M.vols.length,teams:M.teams.length,hours:pend().length,rec:'',rep:''};
 const d=deskAct(st.tab);const btn=PHA(canM()?IB('vl_cfg','settings',t('vl_settings'),{}):'',d?`<button class="btn filled has-icon st desk-only" data-act="${d[2]}" data-v="opps">${ms(d[0])}${t(d[1])}</button>`:'');
 return '<div class="vl_root">'+deptHead(H1(t('mod_volunteers')),'go','departments',btn)+(st.tab==='rec'||st.tab==='rep'?'':MINI([[M.vols.length,t('vl_t_roster')],[fmtH(orgMonth()),t('vl_t_hours')],[openWeek(),t('vl_t_open')]]))+
 `<div class="tabs section" role="tablist">${TABS().map(k=>`<button class="tab st ${st.tab===k?'on':''}" role="tab" aria-selected="${st.tab===k}" data-act="vl_tab" data-v="${k}">${t('vl_tab_'+k)}${cnt[k]!==''?`<span class="count num">${cnt[k]}</span>`:''}</button>`).join('')}</div>`+
 ({opps:oppsTab,mine:mineTab,ci:ciTab,people:peopleTab,teams:teamsTab,hours:hoursTab,rec:recTab,rep:repTab}[st.tab]||oppsTab)()+'</div>'}

function oppsTab(){if(!M.opps.length)return MH.onboardingCard('volunteers')+EV('volunteer_activism','vl_e_opps','vl_e_opps_s',canE()?BTN('vl_newopp','add','vl_new_opp'):'');
 const act=o=>!o.arch;
 const F={all:act,week:o=>act(o)&&shiftsOf(o.id).some(inWeek),need:o=>act(o)&&shiftsOf(o.id).some(s=>upcoming(s)&&openN(s)>0),rec:o=>act(o)&&!!o.rec,one:o=>act(o)&&!o.rec,...(M.opps.some(o=>o.arch)?{arch:o=>o.arch}:{})};
 if(!F[st.chip])st.chip='all';
 const list=M.opps.filter(F[st.chip]);const rq=M.reqs.length;
 return`${rq?`<div class="phone-note vl_note vl_rqnote">${ms('inbox')}<div class="t-body-m grow">${t('vl_rq_waiting',{n:rq})}</div></div>`:''}<div class="chips" role="group">${CHIPS(st.chip,Object.keys(F),'vl_chip','vl_c_')}</div>
 <div class="vl_grid" style="margin-top:12px">${list.map(oppCard).join('')||`<div class="empty">${t('vl_no_match')}</div>`}</div>`}
function oppCard(o){const up=shiftsOf(o.id).filter(upcoming),nx=up[0];const need=up.reduce((a,s)=>a+s.need,0),f=up.reduce((a,s)=>a+filled(s),0);const kids=o.roles.some(r=>r.kids);const rq=M.reqs.filter(q=>(shift(q.sh)||{}).o===o.id).length;
 return`<button class="vl_card st" data-act="vl_opp" data-id="${o.id}"><div class="vl_ctop"><span class="lead sq ter">${ms(o.icon)}</span><span class="grow"><h2 class="t-title-m vl_h">${esc(o.name)}</h2><div class="t-body-m muted">${nx?esc((o.rec?recTxt(o)+' · '+t('vl_next')+' ':'')+fDay(nx.s)+' · '+fTime(nx.s)):t('vl_past')}</div></span></div>
 ${o.loc?`<div class="meta">${ms('location_on')}${esc(o.loc)}</div>`:''}
 <div class="vl_tags">${o.arch?`<span class="tag neutral">${ms('archive')}${t('vl_archived')}</span>`:''}${o.rec?`<span class="tag info">${ms('repeat')}${t('vl_recurring')}</span>`:''}${gTag(o)}${o.min?`<span class="tag neutral">${t('vl_age_plus',{n:o.min})}</span>`:''}${kids?`<span class="tag neutral">${ms('shield')}${t('vl_needs_check')}</span>`:''}${rq?`<span class="tag warn">${ms('inbox')}${t('vl_rq_n',{n:rq})}</span>`:''}</div>
 ${bar(f,need)}<div class="vl_foot"><span class="t-body-s muted num">${t('vl_filled_of',{a:f,b:need})}</span>${fillTag(up)}</div></button>`}

function oppPage(){const o=opp(st.oppId),up=shiftsOf(o.id).filter(upcoming),tm=team(o.team),ed=canE(),tn=o.trn?trn(o.trn):null;if(!ed)st.mode='signup';
 let body='';
 if(st.mode==='signup'){const days={};up.forEach(s=>{const k=iso(s.s);(days[k]=days[k]||[]).push(s)});
  body=Object.values(days).map(list=>`<div class="section-h vl_dayh"><h2 class="t-title-s vl_h num">${esc(fFull(list[0].s))}</h2></div><div class="list">${list.map(slotRow).join('')}</div>`).join('')||EV('event_busy','vl_e_shifts','vl_e_shifts_s');
  if(st.sel.length)body+=`<div class="vl_bar" role="region" aria-live="polite"><span class="grow t-label-l">${t('vl_sel_n',{n:st.sel.length})}</span><button class="btn text st" data-act="vl_selclr">${t('vl_clear')}</button><button class="btn filled st" data-act="vl_go">${t('vl_continue')}${ms('arrow_forward','flip')}</button></div>`;
 }else{const rqs=M.reqs.filter(q=>(shift(q.sh)||{}).o===o.id);const all=M.shifts.filter(s=>s.o===o.id&&s.s>=today());
  body=(rqs.length?`<div class="section-h"><h2 class="t-title-m vl_h">${t('vl_requests')}</h2>${rqs.length>1?`<button class="btn text has-icon st" data-act="vl_rqall" data-id="${o.id}">${ms('done_all')}${t('vl_rq_all',{n:rqs.length})}</button>`:''}</div><div class="list" style="margin-bottom:16px">${rqs.map(q=>{const s=shift(q.sh);const full=openN(s)<=0;return`<div class="li vl_mrow"><span class="lead sq md">${ms('inbox')}</span><span class="grow"><div class="t-body-l">${esc(q.name)}${q.minor?` <span class="tag warn">${t('vl_under18')}</span>`:''}</div><div class="t-body-m muted num">${E(role(s).name)} · ${esc(fDay(s.s))} · ${esc(q.email)}${q.waiver?' · '+t('vl_waiver_yes'):''}${q.minor&&q.gn?' · '+esc(t('vl_guardian_x',{n:q.gn})):''}</div>${full?`<div class="t-body-s muted">${t('vl_rq_full')}</div>`:''}</span><span class="vl_act">${IB('vl_rqno','close',t('vl_decline'),{id:q.id})}<button class="btn tonal st" data-act="vl_rqok" data-id="${q.id}">${t(full?'vl_to_wait':'vl_accept')}</button></span></div>`}).join('')}</div>`:'')+
  `<div class="vl_modebar"><button class="btn tonal has-icon st" data-act="vl_addd" data-id="${o.id}">${ms('add')}${t('vl_add_dates')}</button></div>`+
  `<div class="list">${all.map(s=>{const r=role(s),w=waitL(s).length;if(s.cx)return`<div class="li vl_mrow vl_cx">${DB(s.s)}<span class="grow"><div class="t-body-l">${esc(r.name)}</div><div class="t-body-m muted num">${esc(tr(s))}</div></span><span class="vl_act"><span class="tag bad">${t('vl_cancelled_t')}</span><button class="btn text st" data-act="vl_shrestore" data-id="${s.id}">${t('vl_restore')}</button></span></div>`;
   return`<div class="li vl_mrow">${DB(s.s)}<span class="grow"><div class="t-body-l">${esc(r.name)}</div><div class="t-body-m muted num">${esc(tr(s))} · ${t('vl_filled_of',{a:filled(s),b:s.need})}${w?' · '+t('vl_wait_n',{n:w}):''}</div>${bar(filled(s),s.need)}${kidsWarn(s)}</span><span class="vl_act">
  ${IB('vl_roster','group',t('vl_roster'),{id:s.id})}${IB('vl_fill','person_add',t('vl_fill'),{id:s.id})}${IB('vl_remind','notifications',t('vl_remind'),{id:s.id})}${IB('vl_shedit','edit_calendar',t('vl_edit_shift'),{id:s.id})}</span></div>`}).join('')||`<div class="empty">${t('vl_e_shifts')}</div>`}</div>`+
  `<div class="vl_cards">${MH.workflowCard({module:'volunteers',entity:'opportunity',entityId:o.id,entityLabel:o.name})}${MH.files.attach({module:'volunteers',entity:'opportunity',entityId:o.id,title:t('vl_opp_docs')})}</div>`}
 return '<div class="vl_root">'+deptHead(H1(esc(o.name)),'vl_back','',PHA(ed?`<button class="btn outlined has-icon st" data-act="vl_oppedit" data-id="${o.id}">${ms('edit')}${t('vl_edit')}</button>`:''))+`<div class="card outlined vl_info">
  ${kv('event_repeat',t('vl_when'),esc(o.rec?recTxt(o):up[0]?fFull(up[0].s):t('vl_past')))}${o.loc?kv('location_on',t('vl_where'),esc(o.loc)):''}${tm?kv(tm.icon,t('vl_team'),esc(tm.name)):''}${tn?kv('school',t('vl_training_req'),esc(tn.name)):''}
  <div class="vl_tags">${o.arch?`<span class="tag neutral">${ms('archive')}${t('vl_archived')}</span>`:''}${fillTag(up)}${gTag(o)}${o.min?`<span class="tag neutral">${t('vl_age_plus',{n:o.min})}</span>`:''}${o.roles.some(r=>r.kids)?`<span class="tag neutral">${ms('shield')}${t('vl_needs_check')}</span>`:''}${o.waiver?`<span class="tag neutral">${ms('draw')}${t('vl_waiver_req')}</span>`:''}</div></div>
  <div class="vl_modebar">${ed?SEG(st.mode,['signup','manage'],'vl_mode','vl_m_'):''}<span class="t-body-m muted">${t(st.mode==='signup'?'vl_pick_help':'vl_manage_help')}</span></div>${body}</div>`}
/* California youth checks (Bus. & Prof. Code §18975): two mandated reporters present when supervising children, to the greatest extent possible. */
function kidsWarn(s){if(!M.cfg.youth||!role(s).kids||!canE())return'';const trained=s.su.filter(x=>x.st!=='wait'&&x.st!=='noshow').map(x=>vol(x.v)).filter(v=>v&&v.priv&&!isMinor(v)&&M.trs.some(k=>k.kids&&trOk(v,k.id))).length;
 return trained<2?`<div class="t-body-s vl_warnt">${ms('warning')}${t('vl_two_adults',{n:trained})}</div>`:''}
function slotRow(s){const r=role(s),mine=mySu(s),full=openN(s)<=0,on=st.sel.includes(s.id);
 const inner=`<span class="grow"><div class="t-body-l">${esc(r.name)}</div><div class="t-body-m muted num">${esc(tr(s))} · ${t('vl_filled_of',{a:filled(s),b:s.need})}${r.kids?' · '+t('vl_needs_check'):''}</div>${bar(filled(s),s.need)}</span>`;
 if(mine)return`<div class="li"><span class="lead pri">${ms(mine.st==='wait'?'hourglass_top':'check')}</span>${inner}<span class="tag ${mine.st==='wait'?'warn':'ok'}">${mine.st==='wait'?t('vl_wait_pos',{n:waitL(s).indexOf(mine)+1}):t('vl_youre_in')}</span></div>`;
 return`<button class="li st" data-act="vl_pick" data-id="${s.id}" aria-pressed="${on}"><span class="vl_cbw"><span class="cb ${on?'on':''}">${on?ms('check'):''}</span></span>${inner}<span class="tag ${on?'ok':full?'neutral':'warn'}">${on?t('vl_selected'):full?t('vl_join_wait'):t('vl_left_n',{n:openN(s)})}</span></button>`}

function mineTab(){const l=LM();if(!l.data)return l.status==='error'?MH.errorView(l.error,'vl_retry'):MH.loadingView();
 const ids=myIds();const me=vol(ids[0]);
 if(!me)return EV('badge','vl_e_me','vl_e_me_s',`<button class="btn tonal st" data-act="vl_tab" data-v="opps">${t('vl_find')}</button>`);
 const list=M.shifts.filter(s=>upcoming(s)&&mySu(s)).sort((a,b)=>a.s-b.s);const tot=totalH(me.id),nm=nextMile(tot);const mine=M.hours.filter(h=>h.v===me.id&&h.st==='pending');
 return`<div class="card vl_me">${AV(me)}<div class="grow"><div class="t-body-s muted">${t('vl_viewing_as')}</div><div class="t-title-m">${esc(vn(me))}</div>
  <div class="t-body-m muted num">${t('vl_me_hours',{m:fmtH(monthH(me.id)),t:fmtH(tot)})}${mine.length?' · '+t('vl_me_pending',{n:fmtH(mine.reduce((a,h)=>a+h.h,0))}):''}</div>${nm?`<div style="margin-top:8px">${bar(tot,nm)}<div class="t-body-s muted num" style="margin-top:4px">${t('vl_to_mile',{n:fmtH(nm-tot),m:nm})}</div></div>`:''}
  <div style="margin-top:12px"><button class="btn tonal has-icon st" data-act="vl_myhours" data-v="${me.id}">${ms('more_time')}${t('vl_report_hours')}</button></div></div></div>
 <div class="section-h section"><h2 class="t-title-m vl_h">${t('vl_upcoming')}</h2></div>
 ${list.length?`<div class="list">${list.map(s=>{const r=role(s),x=mySu(s);return`<div class="li vl_mrow">${DB(s.s)}<span class="grow"><div class="t-body-l">${esc(oName(s))}</div><div class="t-body-m muted num">${esc(r.name)} · ${esc(fDay(s.s))} · ${esc(tr(s))}${x.st==='wait'?' · '+t('vl_wait_pos',{n:waitL(s).indexOf(x)+1}):''}</div></span>${x.st==='signed'||x.st==='wait'?`<button class="btn text st" data-act="vl_cancel" data-id="${x.id}" data-v="${x.v}" data-sh="${s.id}">${t(x.st==='wait'?'vl_leave_wait':'vl_cancel_shift')}</button>`:''}</div>`}).join('')}</div>`:EV('event_available','vl_no_mine','',`<button class="btn tonal st" data-act="vl_tab" data-v="opps">${t('vl_find')}</button>`)}`}

function ciTab(){if(!todayShifts().length)return EV('how_to_reg','vl_no_today','vl_no_today_s');
 return`<div class="vl_kiosk"><div class="vl_kh"><div class="grow"><div class="t-label-l">${t('vl_today')}</div><h2 class="t-title-l vl_h num">${esc(fFull(new Date()))}</h2><div class="t-body-m">${t('vl_ci_help')}</div></div><button class="btn filled has-icon st" data-act="vl_kstart">${ms('tablet')}${t('vl_kiosk')}</button></div>
 <label class="search">${ms('search')}<input id="vl_ciq" type="search" value="${esc(st.ciq)}" placeholder="${t('vl_find_name')}" aria-label="${t('vl_find_name')}" autocomplete="off"></label></div>
 <div id="vl_cilist">${ciList()}</div>`}
function ciList(){const q=st.ciq.toLowerCase();const ts=todayShifts();
 return ts.map(s=>{const r=role(s);const su=s.su.filter(x=>x.st!=='wait');const rows=su.filter(x=>!q||vn(vol(x.v)).toLowerCase().includes(q));const inN=su.filter(x=>x.st==='in'||x.st==='out').length;
  return`<section class="section"><div class="section-h vl_wrapr"><div><h2 class="t-title-m vl_h">${esc(r.name)} · ${esc(oName(s))}</h2><div class="t-body-m muted num">${esc(tr(s))} · ${t('vl_in_of',{a:inN,b:su.length})}</div></div>
  ${su.some(x=>x.st==='signed')?`<button class="btn text st" data-act="vl_nsall" data-id="${s.id}">${t('vl_ns_all')}</button>`:''}</div>
  <div class="list">${rows.map(x=>suRow(s,x)).join('')||`<div class="empty">${t(su.length?'vl_no_match':'vl_nobody')}</div>`}</div></section>`}).join('')}
function suRow(s,x,ctx=''){const v=vol(x.v)||{n:'?',cl:{s:'hidden'},tr:{},gd:{}},bl=blocks(v,s);const da=dataAttrs({id:x.id,sh:s.id,v:x.v,...(ctx?{dlg:ctx}:{})});
 let right;
 if(x.st==='signed')right=bl.length?`<span class="tag bad" title="${esc(bl.join(' · '))}">${ms('block')}${esc(bl[0])}</span>`:`<button class="btn tonal st" data-act="vl_ci" ${da}>${t('vl_checkin')}</button>${IB('vl_ns','person_off',t('vl_noshow'),{id:x.id,sh:s.id,v:x.v})}`;
 else if(x.st==='in')right=`<button class="btn outlined st" data-act="vl_co" ${da}>${t('vl_checkout')}</button>`;
 else if(x.st==='out')right=`<span class="tag ok">${ms('done_all')}${t('vl_done')}</span>`;
 else if(x.st==='wait')right=`<span class="tag warn">${t('vl_wait_pos',{n:waitL(s).indexOf(x)+1})}</span>${canE()?`<button class="btn text st" data-act="vl_promote" ${da}>${t('vl_promote')}</button>`:''}`;
 else right=`<span class="tag bad">${t('vl_noshow')}</span><button class="btn text st" data-act="vl_undo" ${da}>${t('vl_undo')}</button>`;
 const sub=x.st==='in'&&x.at?t('vl_in_at',{t:fTime(x.at)}):x.st==='signed'?t('vl_signed'):'';
 return`<div class="li vl_mrow">${AV(v)}<span class="grow"><div class="t-body-l">${esc(vn(v))}</div>${sub?`<div class="t-body-m muted num">${esc(sub)}</div>`:''}</span><span class="vl_act">${right}</span></div>`}

function peopleTab(){if(!M.vols.length)return EV('diversity_3','vl_e_vols','vl_e_vols_s',canE()?BTN('vl_edit','person_add','vl_add_vol'):'');
 const fs=['all',...(canE()?['kids','exp','trn','youth']:[]),'b','s'];if(!fs.includes(st.pf))st.pf='all';
 return`<label class="search">${ms('search')}<input id="vl_pq" type="search" value="${esc(st.pq)}" placeholder="${t(canE()?'vl_search_vol':'vl_search_vol_v')}" aria-label="${t('vl_search_vol')}" autocomplete="off"></label>
 <div class="chips" style="margin-top:12px">${CHIPS(st.pf,fs,'vl_pf','vl_pf_')}</div>
 <div id="vl_plist" style="margin-top:12px">${peopleList()}</div>`}
function peopleList(){const q=st.pq.toLowerCase();const F={all:()=>true,kids:canKids,exp:v=>['expiring','expired'].includes(clStat(v)),trn:trDue,youth:isMinor,b:v=>v.g==='b',s:v=>v.g==='s'};
 const list=M.vols.filter(F[st.pf]||F.all).filter(v=>!q||[v.n,v.email,...v.sk.map(k=>SK[k].en+' '+SK[k].ar)].join(' ').toLowerCase().includes(q));
 return`<div class="list">${list.map(v=>`<button class="li st" data-act="vl_vol" data-id="${v.id}">${AV(v)}<span class="grow"><div class="t-body-l">${esc(vn(v))}</div><div class="t-body-m muted vl_ell">${esc(v.tm.map(team).filter(Boolean).map(x=>x.name).join(' · ')||t('vl_no_team'))}</div><div class="skills">${clTag(v)}${isMinor(v)?`<span class="tag warn">${t('vl_under18')}</span>`:''}${trDue(v)?`<span class="tag warn">${ms('school')}${t('vl_trn_due')}</span>`:''}${v.sk.slice(0,2).map(k=>`<span class="tag neutral">${E(SK[k])}</span>`).join('')}</div></span><span class="t-label-m muted num">${t('vl_h_n',{n:fmtH(monthH(v.id))})}</span></button>`).join('')||`<div class="empty">${t('vl_no_match')}</div>`}</div>`}

function teamsTab(){if(!M.teams.length)return EV('groups','vl_e_teams','vl_e_teams_s',canE()?BTN('vl_newteam','group_add','vl_new_team'):'');
 return`<div class="team-grid">${M.teams.map(x=>{const mem=M.vols.filter(v=>v.tm.includes(x.id)),ld=vol(x.lead);const op=M.shifts.filter(s=>upcoming(s)&&(opp(s.o)||{}).team===x.id).reduce((a,s)=>a+openN(s),0);
 return`<button class="vl_card st" data-act="vl_team" data-id="${x.id}"><div class="vl_ctop"><span class="lead sq pri">${ms(x.icon)}</span><span class="grow"><h2 class="t-title-m vl_h">${esc(x.name)}</h2><div class="t-body-m muted">${t('vl_members_n',{n:mem.length})}${ld?' · '+esc(t('vl_lead_x',{n:vn(ld)})):''}</div></span></div>
 <div class="vl_foot"><span class="vl_av">${mem.slice(0,5).map(AV).join('')}</span>${x.g?`<span class="tag info">${t(x.g==='b'?'vl_brothers':'vl_sisters')}</span>`:''}</div>
 <div class="t-body-s muted">${op?t('vl_team_open',{n:op}):t('vl_team_ok')}</div></button>`}).join('')}</div>`}

const SRC={checkout:'vl_src_checkout',manual:'vl_src_manual',self:'vl_src_self'};
function hoursTab(){const p=pend();const ap=M.hours.filter(h=>h.st==='approved').slice(0,30);const ed=canE();
 const row=(h,act)=>{const v=vol(h.v),o=h.o?opp(h.o):null;const meta=[o?o.name:(h.note||t('vl_general')),fDay(h.d),h.src?t(SRC[h.src]):'',!act&&h.rby?t('vl_by_x',{n:h.rby}):''].filter(Boolean).join(' · ');
  return`<div class="li vl_mrow">${AV(v)}<span class="grow"><div class="t-body-l">${esc(vn(v))} · <span class="num">${t('vl_h_n',{n:fmtH(h.h)})}</span></div><div class="t-body-m muted vl_ell">${esc(meta)}</div>${act&&o&&h.note?`<div class="t-body-s muted">${esc(h.note)}</div>`:''}</span>${act?(ed?`<span class="vl_act">${IB('vl_rej','close',t('vl_reject'),{id:h.id})}<button class="btn tonal has-icon st" data-act="vl_appr" data-id="${h.id}">${ms('check')}${t('vl_approve')}</button></span>`:`<span class="tag warn">${t('vl_hs_pending')}</span>`):`<span class="tag ok">${t('vl_approved')}</span>`}</div>`};
 const list=st.hseg==='pending'?p:ap;
 return`<div class="vl_modebar">${SEG(st.hseg,['pending','approved'],'vl_hseg','vl_hs_')}${ed&&st.hseg==='pending'&&p.length>1?`<button class="btn text has-icon st" data-act="vl_apprall">${ms('done_all')}${t('vl_appr_all',{n:p.length})}</button>`:''}</div>
 <p class="t-body-m muted">${t(st.hseg==='pending'?'vl_hs_help':'vl_ha_help')}</p>
 ${list.length?`<div class="list">${list.map(h=>row(h,st.hseg==='pending')).join('')}</div>`:EV('schedule',st.hseg==='pending'?'vl_no_pending':'vl_e_hours',st.hseg==='pending'?'':'vl_e_hours_s',ed&&st.hseg!=='pending'?BTN('vl_log','more_time','vl_log'):'')}`}

function recTab(){const m=st.rseg==='month';const rows=M.vols.map(v=>({v,h:m?monthH(v.id):totalH(v.id)})).filter(r=>r.h>0).sort((a,b)=>b.h-a.h).slice(0,10);const top=rows[0]?rows[0].h:1;
 const totals=M.vols.map(v=>({v,t:totalH(v.id),b:totalH(v.id)-monthH(v.id)}));
 const near=totals.filter(x=>{const n=nextMile(x.t);return x.t>0&&n&&n-x.t<=5}).sort((a,b)=>(nextMile(a.t)-a.t)-(nextMile(b.t)-b.t)).slice(0,5);
 const hit=totals.filter(x=>MILES.some(ml=>x.b<ml&&x.t>=ml));
 const due=[];totals.forEach(x=>{const ml=MILES.filter(m=>x.t>=m&&!M.rec.has(x.v.id+'|'+m)).pop();if(ml)due.push([x,ml])});
 return MINI([[fmtH(orgMonth()),t('vl_t_hours')],[M.vols.filter(v=>monthH(v.id)>0).length,t('vl_served')],[hit.length,t('vl_ms_month')]])+
 `<div class="cols"><section class="section"><div class="section-h"><h2 class="t-title-m vl_h">${t('vl_board')}</h2>${SEG(st.rseg,['month','all'],'vl_rseg','vl_rs_')}</div>
 ${rows.length?`<div class="list">${rows.map((r,i)=>`<div class="li"><span class="vl_rank num ${i<3?'top':''}">${i+1}</span>${AV(r.v)}<span class="grow"><div class="t-body-l">${esc(vn(r.v))}</div>${bar(r.h,top)}</span><span class="t-label-l num">${t('vl_h_n',{n:fmtH(r.h)})}</span></div>`).join('')}</div>`:EV('leaderboard','vl_e_board','vl_e_board_s')}</section>
 <section class="section"><div class="section-h"><h2 class="t-title-m vl_h">${t('vl_miles')}</h2></div><div class="vl_badges" style="grid-template-columns:repeat(${Math.min(MILES.length,5)},minmax(0,1fr))">${MILES.map(ml=>{const n=totals.filter(x=>x.t>=ml).length;return`<div class="vl_badge ${n?'on':''}">${ms('military_tech',n?'fill':'')}<b class="num">${ml}</b><span class="t-body-s muted">${t('vl_reached_n',{n})}</span></div>`}).join('')}</div>
 ${due.length?`<div class="section-h" style="margin-top:20px"><h3 class="t-title-s vl_h">${t('vl_due_rec')}</h3></div><div class="list">${due.map(([x,ml])=>`<div class="li vl_mrow">${AV(x.v)}<span class="grow"><div class="t-body-l">${esc(vn(x.v))}</div><div class="t-body-m muted num">${t('vl_reached_h',{m:ml})}</div></span>${canE()?`<span class="vl_act"><button class="btn tonal has-icon st" data-act="vl_thank" data-v="${x.v.id}" data-m="${ml}">${ms('favorite')}${t('vl_mark_thanked')}</button></span>`:''}</div>`).join('')}</div>`:''}
 ${near.length?`<div class="section-h" style="margin-top:20px"><h3 class="t-title-s vl_h">${t('vl_near')}</h3></div><div class="list">${near.map(x=>`<div class="li vl_mrow">${AV(x.v)}<span class="grow"><div class="t-body-l">${esc(vn(x.v))}</div><div class="t-body-m muted num">${t('vl_near_x',{n:fmtH(nextMile(x.t)-x.t),m:nextMile(x.t)})}</div></span></div>`).join('')}</div>`:''}</section></div>`}

/* ---------- reports ---------- */
const mKey=d=>d.getFullYear()*12+d.getMonth();
const lastMonths=n=>{const now=new Date();return Array.from({length:n},(_,i)=>new Date(now.getFullYear(),now.getMonth()-(n-1-i),1))};
const fMonY=d=>new Intl.DateTimeFormat(MH.lang==='ar'?'ar':'en-US',{month:'short',year:'2-digit'}).format(d);
function hoursMatrix(){const ms6=lastMonths(6),keys=ms6.map(mKey);const rows={};const add=(k,name,mk,h)=>{const r=rows[k]=rows[k]||{name,c:keys.map(()=>0)};const i=keys.indexOf(mk);if(i>=0)r.c[i]+=h};
 M.hours.filter(h=>h.st==='approved').forEach(h=>{const o=h.o?opp(h.o):null,tm=o&&o.team?team(o.team):null;add(tm?tm.id:'-',tm?tm.name:t('vl_no_team'),mKey(h.d),h.h)});
 const list=Object.entries(rows).map(([k,r])=>({k,...r,tot:r.c.reduce((a,b)=>a+b,0)})).filter(r=>r.tot>0).sort((a,b)=>b.tot-a.tot);
 return{months:ms6,list,col:keys.map((_,i)=>list.reduce((a,r)=>a+r.c[i],0))}}
function activity(){const act={};const mark=(v,d)=>{(act[v]=act[v]||[]).push(+d)};
 M.hours.filter(h=>h.st==='approved').forEach(h=>mark(h.v,h.d));M.shifts.forEach(s=>s.su.forEach(x=>{if(x.st==='out'||x.st==='in')mark(x.v,s.s)}));return act}
function retention(){const now=Date.now(),W=90*DAYMS,act=activity();const inW=(v,a,b)=>(act[v]||[]).some(t0=>t0>=a&&t0<b);
 const cur=M.vols.filter(v=>inW(v.id,now-W,now+DAYMS)),prev=M.vols.filter(v=>inW(v.id,now-2*W,now-W));
 const kept=prev.filter(v=>cur.includes(v)),fresh=cur.filter(v=>!(act[v.id]||[]).some(t0=>t0<now-W)),lapsed=prev.filter(v=>!cur.includes(v));
 const past=M.shifts.filter(s=>!s.cx&&s.s<new Date()&&s.s>=new Date(now-W));const need=past.reduce((a,s)=>a+s.need,0),f=past.reduce((a,s)=>a+s.su.filter(x=>x.st==='in'||x.st==='out').length,0);
 const done=past.reduce((a,s)=>a+s.su.filter(x=>['in','out','noshow'].includes(x.st)).length,0),ns=past.reduce((a,s)=>a+s.su.filter(x=>x.st==='noshow').length,0);
 return{cur,prev,kept,fresh,lapsed,rate:prev.length?Math.round(kept.length/prev.length*100):null,fill:need?Math.round(f/need*100):null,ns:done?Math.round(ns/done*100):null}}
/* Bus. & Prof. Code §18975: a "regular volunteer" is 18 or older with direct contact with children for more than 16 hours a month or 32 hours a year. */
function youthGaps(){const n=new Date();const kidsOpp=id=>{const o=opp(id);return o&&o.roles.some(r=>r.kids)};
 return M.vols.filter(v=>!isMinor(v)).map(v=>{const hs=appr(v.id).filter(h=>h.o&&kidsOpp(h.o));const mo=hs.filter(h=>inMonth(h.d)).reduce((a,h)=>a+h.h,0),yr=hs.filter(h=>h.d.getFullYear()===n.getFullYear()).reduce((a,h)=>a+h.h,0);
  if(!(mo>16||yr>32))return null;const miss=[];if(!canKids(v))miss.push(t('vl_cl_needed'));if(!M.trs.some(k=>k.kids&&trOk(v,k.id)))miss.push(t('vl_mr_needed'));return{v,mo,yr,miss}}).filter(Boolean)}
function repTab(){const segs=['hours','ret',...(M.cfg.youth&&canE()?['youth']:[])];if(!segs.includes(st.rp))st.rp='hours';let body='';
 if(st.rp==='hours'){const m=hoursMatrix();
  body=m.list.length?`<div class="vl_modebar"><span class="t-body-m muted grow">${t('vl_rep_hours_h')}</span><button class="btn text has-icon st" data-act="vl_csv">${ms('download')}${t('vl_csv')}</button></div>
  <div class="vl_tblw"><table class="vl_tbl"><thead><tr><th scope="col">${t('vl_team')}</th>${m.months.map(d=>`<th scope="col" class="num">${esc(fMonY(d))}</th>`).join('')}<th scope="col" class="num">${t('vl_total_c')}</th></tr></thead>
  <tbody>${m.list.map(r=>`<tr><th scope="row">${esc(r.name)}</th>${r.c.map(x=>`<td class="num">${x?fmtH(x):'–'}</td>`).join('')}<td class="num"><b>${fmtH(r.tot)}</b></td></tr>`).join('')}</tbody>
  <tfoot><tr><th scope="row">${t('vl_total_c')}</th>${m.col.map(x=>`<td class="num">${fmtH(x)}</td>`).join('')}<td class="num"><b>${fmtH(m.col.reduce((a,b)=>a+b,0))}</b></td></tr></tfoot></table></div>`:EV('table_chart','vl_e_rep','vl_e_rep_s');
 }else if(st.rp==='ret'){const r=retention();const pc=x=>x===null?'–':x+'%';
  body=MINI([[pc(r.rate),t('vl_r_rate')],[r.cur.length,t('vl_r_active')],[r.fresh.length,t('vl_r_new')]])+MINI([[r.lapsed.length,t('vl_r_lapsed')],[pc(r.fill),t('vl_r_fill')],[pc(r.ns),t('vl_r_ns')]])+
  `<p class="t-body-m muted">${t('vl_r_help')}</p>${r.lapsed.length?`<div class="section-h"><h2 class="t-title-m vl_h">${t('vl_r_reach')}</h2></div><div class="list">${r.lapsed.map(v=>`<button class="li st" data-act="vl_vol" data-id="${v.id}">${AV(v)}<span class="grow"><div class="t-body-l">${esc(vn(v))}</div><div class="t-body-m muted num">${t('vl_total_x',{n:fmtH(totalH(v.id))})}</div></span>${ms('chevron_right','flip')}</button>`).join('')}</div>`:''}`;
 }else{const g=youthGaps();
  body=`<div class="phone-note vl_note">${ms('gavel')}<div class="t-body-m">${t('vl_y_law')}</div></div>
  <div class="section-h section"><h2 class="t-title-m vl_h">${t('vl_y_regular')}</h2></div>${g.length?`<div class="list">${g.map(x=>`<button class="li st" data-act="vl_vol" data-id="${x.v.id}">${AV(x.v)}<span class="grow"><div class="t-body-l">${esc(vn(x.v))}</div><div class="t-body-m muted num">${t('vl_y_hours',{m:fmtH(x.mo),y:fmtH(x.yr)})}</div><div class="skills">${x.miss.length?x.miss.map(m=>`<span class="tag bad">${esc(m)}</span>`).join(''):`<span class="tag ok">${t('vl_y_ok')}</span>`}</div></span></button>`).join('')}</div>`:`<div class="empty">${t('vl_y_none')}</div>`}`}
 return`<div class="vl_modebar">${SEG(st.rp,segs,'vl_rp','vl_rp_')}</div>${body}`}

/* ---------- dialogs ---------- */
function signupDlg(e={}){RD(()=>signupDlg(e));const list=st.sel.map(shift).filter(Boolean);const needW=list.some(s=>(opp(s.o)||{}).waiver);const kids=list.some(s=>role(s).kids);const full=list.some(s=>openN(s)<=0);
 const gs=[...new Set(list.map(s=>(opp(s.o)||{}).g).filter(Boolean))];const mins=list.map(s=>(opp(s.o)||{}).min||0);const minAge=Math.max(0,...mins);
 openDlg(head(t('vl_su_title'))+`<div class="dlg-body vl_db"><div class="t-label-l vl_flbl">${t('vl_su_slots',{n:list.length})}</div>
 <div class="list vl_sum">${list.map(s=>`<div class="li"><span class="lead sq ter">${ms((opp(s.o)||{icon:"event"}).icon)}</span><span class="grow"><div class="t-body-l">${esc(role(s).name)}</div><div class="t-body-m muted num">${esc(oName(s))} · ${esc(fDay(s.s))} · ${esc(tr(s))}</div></span>${openN(s)<=0?`<span class="tag neutral">${t('vl_join_wait')}</span>`:''}</div>`).join('')}</div>
 <div class="form" style="margin-top:20px">${tf('name',t('vl_name'),{err:e.name,a:'autocomplete="name" data-autofocus'})}${tf('email',t('vl_email'),{type:'email',err:e.email,help:t('vl_email_help'),a:'autocomplete="email"'})}${tf('ph',t('vl_phone_opt'),{type:'tel',err:e.ph,a:'autocomplete="tel"'})}
 ${full?`<div class="phone-note vl_note">${ms('hourglass_top')}<div class="t-body-m">${t('vl_wait_note')}</div></div>`:''}
 ${gs.length?`<div class="phone-note vl_note">${ms('info')}<div class="t-body-m">${t(gs[0]==='b'?'vl_b_only_note':'vl_s_only_note')}</div></div>`:''}
 ${minAge?`<div class="phone-note vl_note">${ms('info')}<div class="t-body-m">${t('vl_min_note',{n:minAge})}</div></div>`:''}
 ${kids?`<div class="phone-note vl_note">${ms('shield')}<div class="t-body-m">${t('vl_kids_warn')}</div></div>`:''}
 <button type="button" class="check-row st" data-act="vl_minor" role="checkbox" aria-checked="${!!st.f.minor}"><span class="cb ${st.f.minor?'on':''}">${st.f.minor?ms('check'):''}</span><span class="t-body-m">${t('vl_im_minor')}</span></button>
 ${st.f.minor?`<div class="t-body-s muted">${t('vl_minor_help')}</div>${tf('gn',t('vl_gname'),{err:e.gn})}${tf('ge',t('vl_gemail'),{type:'email',err:e.ge})}`:''}
 ${needW?`<div class="vl_waiver ${e.waiver?'err':''}"><div class="t-body-s muted">${t('vl_waiver_txt')}</div><button type="button" class="check-row st" data-act="vl_waiver" role="checkbox" aria-checked="${!!st.f.waiver}"><span class="cb ${st.f.waiver?'on':''}">${st.f.waiver?ms('check'):''}</span><span class="t-body-m">${t(st.f.minor?'vl_waiver_ok_g':'vl_waiver_ok')}</span></button>${e.waiver?`<div class="t-body-s vl_errt">${esc(e.waiver)}</div>`:''}</div>`:''}
 </div></div><div class="dlg-foot"><button class="btn text st" data-act="closeDlg">${t('vl_back')}</button><button class="btn filled st" data-act="vl_submit">${t('vl_confirm_su')}</button></div>`)}
function doneDlg(added){RD(null);openDlg(head(t('vl_su_done_t'))+`<div class="dlg-body vl_db" style="text-align:center"><div class="success-ic">${ms('mark_email_read')}</div><div class="t-title-l">${t('vl_su_done',{n:added.length})}</div><p class="t-body-m muted">${t('vl_su_remind')}</p>
 <div class="list vl_sum" style="text-align:start">${added.map(s=>`<div class="li">${DB(s.s)}<span class="grow"><div class="t-body-l">${esc(role(s).name)}</div><div class="t-body-m muted num">${esc(oName(s))} · ${esc(tr(s))}</div></span></div>`).join('')}</div></div>
 <div class="dlg-foot"><button class="btn filled st" data-act="closeDlg">${t('vl_done')}</button></div>`)}
function confirmDlg(title,body,btn,act,data){RD(null);openDlg(head(esc(title))+`<div class="dlg-body vl_db"><p class="t-body-l" style="margin:0">${esc(body)}</p></div><div class="dlg-foot"><button class="btn text st" data-act="closeDlg">${t('vl_keep')}</button><button class="btn filled st" data-act="${act}" ${dataAttrs(data)}>${esc(btn)}</button></div>`)}
function rosterDlg(id){const s=shift(id);if(!s)return closeDlg();RD(()=>rosterDlg(id),1);const soon=s.s<=new Date(Date.now()+12*36e5);const on=s.su.filter(x=>x.st!=='wait'),w=waitL(s);
 const row=x=>soon?suRow(s,x,'roster'):`<div class="li vl_mrow">${AV(vol(x.v))}<span class="grow"><div class="t-body-l">${esc(vn(vol(x.v)))}</div><div class="t-body-m muted">${esc((vol(x.v)||{}).ph||'')}</div></span>${IB('vl_surm','person_remove',t('vl_remove'),{id:x.id,sh:s.id})}</div>`;
 openDlg(head(esc(role(s).name)+' · '+esc(fDay(s.s)))+`<div class="dlg-body vl_db"><p class="t-body-m muted" style="margin-top:0">${esc(oName(s))} · ${esc(tr(s))} · ${t('vl_filled_of',{a:filled(s),b:s.need})}</p>
 <div class="list">${on.map(row).join('')||`<div class="empty">${t('vl_nobody')}</div>`}</div>
 ${w.length?`<div class="section-h" style="margin-top:16px"><h3 class="t-title-s vl_h">${t('vl_waitlist')}</h3></div><div class="list">${w.map((x,i)=>`<div class="li vl_mrow"><span class="vl_rank num">${i+1}</span>${AV(vol(x.v))}<span class="grow"><div class="t-body-l">${esc(vn(vol(x.v)))}</div></span><span class="vl_act">${IB('vl_surm','person_remove',t('vl_remove'),{id:x.id,sh:s.id})}<button class="btn tonal st" data-act="vl_promote" data-id="${x.id}" data-sh="${s.id}" data-v="${x.v}">${t('vl_promote')}</button></span></div>`).join('')}</div>`:''}</div>
 <div class="dlg-foot"><button class="btn text st" data-act="vl_fill" data-id="${s.id}">${t(openN(s)?'vl_fill':'vl_add_wait')}</button><button class="btn filled st" data-act="closeDlg">${t('vl_done')}</button></div>`)}
function fillDlg(id){const s=shift(id);if(!s)return closeDlg();const o=opp(s.o)||{};RD(()=>fillDlg(id),1);const wd=s.s.getDay();const full=openN(s)<=0;
 const cand=M.vols.filter(v=>!s.su.some(x=>x.v===v.id)&&(!o.g||v.g===o.g)).map(v=>{const bl=blocks(v,s);return{v,bl,sc:(v.tm.includes(o.team)?2:0)+(v.av.includes(wd)?1:0),ok:!bl.length}}).sort((a,b)=>(b.ok-a.ok)||(b.sc-a.sc)).slice(0,12);
 openDlg(head(t(full?'vl_add_wait':'vl_fill'))+`<div class="dlg-body vl_db"><div class="phone-note">${ms(full?'hourglass_top':'person_search')}<div><div class="t-title-s">${esc(role(s).name)} · ${esc(fDay(s.s))}</div><div class="t-body-m muted num">${full?t('vl_full_wait'):t('vl_open_n',{n:openN(s)})} · ${t('vl_fill_help')}</div></div></div>
 <div class="list">${cand.map(c=>`<div class="li vl_mrow">${AV(c.v)}<span class="grow"><div class="t-body-l">${esc(vn(c.v))}</div><div class="skills">${c.v.tm.includes(o.team)?`<span class="tag info">${t('vl_on_team')}</span>`:''}${c.v.av.includes(wd)?`<span class="tag neutral">${t('vl_avail_day')}</span>`:''}${c.bl.map(b=>`<span class="tag bad">${esc(b)}</span>`).join('')}</div></span><span class="vl_act">${c.ok?`<button class="btn tonal st" data-act="${full?'vl_waitadd':'vl_assign'}" data-v="${c.v.id}" data-sh="${s.id}">${t(full?'vl_to_wait':'vl_assign')}</button>`:''}</span></div>`).join('')||`<div class="empty">${t('vl_no_cand')}</div>`}</div></div>
 <div class="dlg-foot"><button class="btn filled st" data-act="closeDlg">${t('vl_done')}</button></div>`)}
function remindDlg(id,e={}){const s=shift(id);RD(()=>remindDlg(id,e));
 openDlg(head(t('vl_remind'))+`<div class="dlg-body vl_db"><div class="phone-note">${ms('notifications')}<div><div class="t-title-s">${esc(role(s).name)} · ${esc(fDay(s.s))}</div><div class="t-body-m muted">${t('vl_rem_to',{n:s.su.filter(x=>x.st!=='noshow'&&x.st!=='wait').length})}</div></div></div>
 <div class="phone-note vl_note" style="margin-bottom:16px">${ms('info')}<div class="t-body-m">${t('vl_not_connected')}</div></div>
 <div class="form">${chipSet('ch',[['email',t('vl_ch_email')],['sms',t('vl_ch_sms')]],t('vl_send_by'))}${e.ch?`<div class="t-body-s vl_errt">${esc(e.ch)}</div>`:''}${ta('msg',t('vl_message'),{err:e.msg})}</div></div>${foot(t('vl_save_rem'),'vl_remindok',{id})}`)}
const trLabel=s=>({ok:'vl_tr_ok',expiring:'vl_tr_expiring',expired:'vl_tr_expired',missing:'vl_tr_missing'})[s];
const trTone=s=>({ok:'ok',expiring:'warn',expired:'bad',missing:'neutral'})[s];
function volDlg(id){const v=vol(id);if(!v)return;RD(()=>volDlg(id),1);const tot=totalH(id);const pv=v.priv,ed=canE()&&pv;
 /* the workflow card loads on its own; redraw this dialog when what it shows changes */
 const wfo={module:'volunteers',entity:'volunteer',entityId:id,entityLabel:vn(v)};const wfc=ed?MH.workflowCard(wfo):'';if(ed){st.dyn=()=>MH.workflowCard(wfo);st.dynS=wfc}const a=ageOf(v);const lt=M.letters.filter(l=>l.v===id);
 const trRows=M.trs.map(k=>{const s=trStat(v,k.id),r=v.tr[k.id];return`<div class="li vl_mrow vl_tight"><span class="grow"><div class="t-body-m">${esc(k.name)}</div><div class="t-body-s muted num">${r?esc(t('vl_tr_done',{d:fDay(r.done)})+(r.exp?' · '+t('vl_exp_on',{d:fDay(r.exp)}):'')):''}</div></span><span class="tag ${trTone(s)}">${t(trLabel(s))}</span>${ed?IB('vl_trrec','edit',t('vl_tr_record'),{v:id,k:k.id}):''}</div>`}).join('');
 openDlg(head(esc(vn(v)))+`<div class="dlg-body vl_db"><div class="vl_ph">${AV(v)}<div><div class="t-title-l">${esc(vn(v))}</div><div class="vl_tags">${clTag(v)}${v.g?`<span class="tag neutral">${t(v.g==='b'?'vl_brother':'vl_sister')}</span>`:''}${isMinor(v)?`<span class="tag warn">${t('vl_under18')}</span>`:''}</div></div></div>
 ${pv?kv('mail',t('vl_email'),esc(v.email||'—'))+kv('call',t('vl_phone'),esc(v.ph||'—'))+(a!==null?kv('cake',t('vl_age'),esc(t('vl_age_x',{n:a,d:fDay(v.dob)}))):''):''}
 ${kv('calendar_month',t('vl_avail'),esc(v.av.map(d=>L(DAYS[d])).join(' · ')||'—'))}
 ${kv('construction',t('vl_skills'),`<div class="skills">${v.sk.map(k=>`<span class="tag neutral">${E(SK[k])}</span>`).join('')||'—'}</div>`)}
 ${kv('interests',t('vl_interests'),`<div class="skills">${v.in.map(k=>`<span class="tag neutral">${E(IN[k])}</span>`).join('')||'—'}</div>`)}
 ${kv('groups',t('vl_teams'),esc(v.tm.map(team).filter(Boolean).map(x=>x.name).join(' · ')||t('vl_no_team')))}
 ${pv?kv('emergency',t('vl_ec'),esc(v.ec.n?[v.ec.n,v.ec.r?t('vl_rel_'+v.ec.r):'',v.ec.ph].filter(Boolean).join(' · '):'—'))
  +(isMinor(v)||v.gd.n?kv('family_restroom',t('vl_guardian'),esc([v.gd.n,v.gd.ph,v.gd.em].filter(Boolean).join(' · ')||'—')+`<div class="t-body-s ${v.gd.at?'muted':'vl_errt'}">${esc(v.gd.at?t('vl_gc_on',{d:fDay(v.gd.at),b:v.gd.by}):t('vl_gc_none'))}</div>`+(ed&&!v.gd.at?`<button class="btn text st vl_inl" data-act="vl_gc" data-id="${id}">${t('vl_gc_record')}</button>`:'')):'')
  +kv('shield',t('vl_clearance'),esc(t('vl_cl_'+clStat(v)))+(v.cl.exp?' · '+esc(t('vl_exp_on',{d:fFull(v.cl.exp)})):v.cl.at?' · '+esc(t('vl_sub_on',{d:fDay(v.cl.at)})):''))
  +kv('draw',t('vl_waiver'),esc(t(v.waiver?'vl_waiver_yes':'vl_waiver_no'))):`<div class="phone-note vl_note">${ms('lock')}<div class="t-body-m">${t('vl_private_note')}</div></div>`}
 ${pv&&M.trs.length?`<div class="section-h" style="margin-top:12px"><h3 class="t-title-s vl_h">${t('vl_training')}</h3></div><div class="list">${trRows}</div>`:''}
 <div class="mini-stats"><div><b class="num">${fmtH(monthH(id))}</b><span>${t('vl_t_hours')}</span></div><div><b class="num">${fmtH(tot)}</b><span>${t('vl_total')}</span></div><div><b class="num">${MILES.filter(m=>tot>=m).pop()||0}</b><span>${t('vl_mile')}</span></div></div>
 ${pv&&lt.length?`<div class="t-body-s muted" style="margin-top:8px">${esc(t('vl_letters_n',{n:lt.length,d:fDay(lt[0].at)}))}</div>`:''}
 ${ed?`<div class="vl_cards">${wfc}${MH.files.attach({module:'volunteers',entity:'volunteer',entityId:id,title:t('vl_vol_docs'),sensitive:true})}</div>`:''}</div>
 ${ed?`<div class="dlg-foot vl_wrapf"><button class="btn text st" data-act="vl_letter" data-id="${id}">${t('vl_letter')}</button><button class="btn tonal st" data-act="vl_clr" data-id="${id}">${t('vl_upd_cl')}</button><button class="btn filled st" data-act="vl_edit" data-id="${id}">${t('vl_edit')}</button></div>`:''}`)}
function editDlg(id,e={}){RD(()=>editDlg(id,e));
 openDlg(head(t(id?'vl_edit_vol':'vl_add_vol'))+`<div class="dlg-body vl_db"><div class="form">${tf('name',t('vl_name'),{err:e.name,a:'data-autofocus'})}${tf('email',t('vl_email'),{type:'email',err:e.email})}${tf('ph',t('vl_phone_opt'),{type:'tel',err:e.ph})}
 <div><div class="t-label-l vl_flbl">${t('vl_gender_opt')}</div>${segF('g',[['b',t('vl_brother')],['s',t('vl_sister')]])}</div>
 ${tf('dob',t('vl_dob'),{type:'date',err:e.dob,help:t('vl_dob_h'),a:`max="${iso(new Date())}"`})}
 ${chipSet('sk',Object.keys(SK).map(k=>[k,L(SK[k])]),t('vl_skills'))}${chipSet('in',Object.keys(IN).map(k=>[k,L(IN[k])]),t('vl_interests'))}${chipSet('av',DAYS.map((d,i)=>[i,L(d)]),t('vl_avail'))}${M.teams.length?chipSet('tm',M.teams.map(x=>[x.id,x.name]),t('vl_teams')):''}
 <div class="t-title-s">${t('vl_ec')}</div>${tf('ecn',t('vl_ec_name'),{err:e.ecn})}<div class="row2">${tf('ecp',t('vl_phone'),{type:'tel',err:e.ecp})}${sel('ecr',t('vl_rel'),REL.map(r=>[r,t('vl_rel_'+r)]))}</div>
 <div><div class="t-title-s">${t('vl_guardian')}</div><div class="t-body-s muted">${t('vl_guardian_h')}</div></div>${tf('gn',t('vl_gname'),{err:e.gn})}<div class="row2">${tf('gp',t('vl_phone'),{type:'tel',err:e.gp})}${tf('ge',t('vl_email'),{type:'email',err:e.ge})}</div></div></div>${foot(t('vl_save'),'vl_save',{id:id||''})}`)}
function clrDlg(id,e={}){const v=vol(id);RD(()=>clrDlg(id,e));const s=st.f.cls;
 openDlg(head(t('vl_upd_cl'))+`<div class="dlg-body vl_db"><div class="phone-note">${ms('shield')}<div class="t-body-m">${t('vl_cl_info')}</div></div><div class="form">
 <div class="t-title-s">${esc(vn(v))}</div>${sel('cls',t('vl_status'),[['none',t('vl_cl_none')],['pending',t('vl_cl_pending')],['cleared',t('vl_cl_cleared')]])}
 ${s==='cleared'?tf('exp',t('vl_exp_date'),{type:'date',err:e.exp,help:t('vl_exp_help')}):s==='pending'?tf('at',t('vl_sub_date'),{type:'date',err:e.at}):''}</div></div>${foot(t('vl_save'),'vl_clrok',{id})}`)}
function trRecDlg(vid,e={}){const v=vol(vid);RD(()=>trRecDlg(vid,e));const k=trn(st.f.tk);
 openDlg(head(t('vl_tr_record'))+`<div class="dlg-body vl_db"><div class="form"><div class="t-title-s">${esc(vn(v))}</div>
 ${sel('tk',t('vl_course'),M.trs.map(x=>[x.id,x.name]),e.tk)}
 <div class="row2">${tf('tdone',t('vl_tr_done_l'),{type:'date',err:e.tdone,a:`max="${iso(new Date())}"`})}${tf('texp',t('vl_exp_date'),{type:'date',err:e.texp,help:k&&k.months?t('vl_tr_auto',{n:k.months}):t('vl_tr_never')})}</div></div></div>
 <div class="dlg-foot">${canM()&&v.tr[st.f.tk]?`<button class="btn text st vl_lft" data-act="vl_trdel" data-v="${vid}" data-k="${st.f.tk}">${t('vl_remove')}</button>`:''}<button class="btn text st" data-act="closeDlg">${t('vl_cancel')}</button><button class="btn filled st" data-act="vl_trok" data-v="${vid}">${t('vl_save')}</button></div>`)}
function teamDlg(id){const x=team(id);if(!x)return closeDlg();RD(()=>teamDlg(id),1);const mem=M.vols.filter(v=>v.tm.includes(id));const others=M.vols.filter(v=>!v.tm.includes(id)&&(!x.g||!v.g||v.g===x.g));const ed=canE();
 openDlg(head(esc(x.name))+`<div class="dlg-body vl_db"><div class="vl_tags" style="margin-bottom:12px">${x.g?`<span class="tag info">${t(x.g==='b'?'vl_brothers':'vl_sisters')}</span>`:''}<span class="tag neutral">${t('vl_members_n',{n:mem.length})}</span></div>
 <div class="list">${mem.map(v=>`<div class="li vl_mrow">${AV(v)}<span class="grow"><div class="t-body-l">${esc(vn(v))}${x.lead===v.id?` <span class="tag ok">${t('vl_lead')}</span>`:''}</div></span>${ed?`<span class="vl_act">${x.lead!==v.id?IB('vl_tmlead','star',t('vl_make_lead'),{t:id,v:v.id}):''}${IB('vl_tmrm','person_remove',t('vl_remove'),{t:id,v:v.id})}</span>`:''}</div>`).join('')||`<div class="empty">${t('vl_nobody')}</div>`}</div>
 ${ed&&others.length?`<div class="vl_addrow">${sel('tmv',t('vl_add_member'),[['',t('vl_choose')],...others.map(v=>[v.id,vn(v)])])}<button class="btn tonal st" data-act="vl_tmadd" data-t="${id}">${t('vl_add')}</button></div>`:''}</div>
 <div class="dlg-foot"><button class="btn filled st" data-act="closeDlg">${t('vl_done')}</button></div>`)}
function newTeamDlg(e={}){RD(()=>newTeamDlg(e));
 openDlg(head(t('vl_new_team'))+`<div class="dlg-body vl_db"><div class="form">${tf('tn',t('vl_team_name'),{err:e.tn,help:t('vl_team_name_h'),a:'data-autofocus'})}${segF('tg',[['',t('vl_everyone')],['b',t('vl_brothers')],['s',t('vl_sisters')]])}
 <div><div class="t-label-l vl_flbl">${t('vl_icon')}</div><div class="chips vl_wrap">${ICONS.map(i=>`<button type="button" class="chip st vl_ic ${st.f.ti===i?'on':''}" data-act="vl_fseg" data-g="ti" data-k="${i}" aria-pressed="${st.f.ti===i}" aria-label="${t('vl_icon')}">${ms(i)}</button>`).join('')}</div></div>
 ${M.vols.length?sel('tl',t('vl_lead'),vOpts(t('vl_none_yet'))):''}</div></div>${foot(t('vl_create'),'vl_teamok')}`)}
function logDlg(e={}){RD(()=>logDlg(e));
 openDlg(head(t('vl_log'))+`<div class="dlg-body vl_db"><div class="form">${sel('lv',t('vl_volunteer'),vOpts(t('vl_choose')),e.lv)}${sel('lo',t('vl_opportunity'),[['',t('vl_general')],...M.opps.filter(o=>!o.arch).map(o=>[o.id,o.name])])}
 <div class="row2">${tf('ld',t('vl_date'),{type:'date',err:e.ld,a:`max="${iso(new Date())}"`})}${tf('lh',t('vl_hours'),{type:'number',err:e.lh,help:e.lh?'':t('vl_hours_h'),a:'min="0.5" max="16" step="0.5" inputmode="decimal"'})}</div>${ta('ln',t('vl_notes_opt'))}</div></div>${foot(t('vl_save'),'vl_logok')}`)}
function myHoursDlg(vid,e={}){RD(()=>myHoursDlg(vid,e));
 openDlg(head(t('vl_report_hours'))+`<div class="dlg-body vl_db"><p class="t-body-m muted" style="margin-top:0">${t('vl_myh_help')}</p><div class="form">
 <div class="row2">${tf('ld',t('vl_date'),{type:'date',err:e.ld,a:`max="${iso(new Date())}"`})}${tf('lh',t('vl_hours'),{type:'number',err:e.lh,help:e.lh?'':t('vl_hours_h'),a:'min="0.5" max="16" step="0.5" inputmode="decimal"'})}</div>${ta('ln',t('vl_myh_what'),{err:e.ln})}</div></div>${foot(t('vl_send_appr'),'vl_myhok',{v:vid})}`)}
function walkDlg(e={}){RD(()=>walkDlg(e));const ts=todayShifts();
 openDlg(head(t('vl_walkup'))+`<div class="dlg-body vl_db"><p class="t-body-m muted" style="margin-top:0">${t('vl_walk_help')}</p><div class="form">${sel('wv',t('vl_volunteer'),vOpts(t('vl_choose')),e.wv)}${sel('ws',t('vl_shift'),[['',t('vl_choose')],...ts.map(s=>[s.id,role(s).name+' · '+tr(s)])],e.ws)}</div></div>${foot(t('vl_checkin'),'vl_walkok')}`)}
const trOpts=()=>[['',t('vl_none_yet')],...M.trs.map(k=>[k.id,k.name])];
/* Fields of the edit opportunity dialog: who may serve, and safety rules (the new-opportunity wizard asks the same in its own step). */
function oppRules(e){const f=st.f;return`<div><div class="t-title-s">${t('vl_who')}</div><div class="t-body-s muted">${t('vl_who_h')}</div></div>
 ${segF('og',[['',t('vl_everyone')],['b',t('vl_brothers')],['s',t('vl_sisters')]])}
 <div class="row2">${tf('omin',t('vl_min_age'),{type:'number',err:e.omin,help:e.omin?'':t('vl_min_age_h'),a:'min="5" max="21" inputmode="numeric"'})}${M.trs.length?sel('otr',t('vl_training_req'),trOpts()):'<span></span>'}</div>
 <div class="switch-row"><div><div class="t-body-l">${t('vl_kids_sw')}</div><div class="t-body-s muted">${t('vl_kids_sw_h')}</div></div><button type="button" class="switch ${f.kids?'on':''}" role="switch" aria-checked="${!!f.kids}" data-act="vl_fsw" data-g="kids" aria-label="${t('vl_kids_sw')}"></button></div>
 <div class="switch-row"><div><div class="t-body-l">${t('vl_waiver_sw')}</div><div class="t-body-s muted">${t('vl_waiver_sw_h')}</div></div><button type="button" class="switch ${f.wv?'on':''}" role="switch" aria-checked="${!!f.wv}" data-act="vl_fsw" data-g="wv" aria-label="${t('vl_waiver_sw')}"></button></div>`}
function oppEditDlg(id,e={}){const o=opp(id);if(!o)return closeDlg();RD(()=>oppEditDlg(id,e));
 openDlg(head(t('vl_edit_opp'))+`<div class="dlg-body vl_db"><div class="form">${tf('on',t('vl_opp_name'),{err:e.on,a:'data-autofocus'})}${tf('oloc',t('vl_where'))}
 ${M.teams.length?sel('otm',t('vl_team'),[['',t('vl_none_yet')],...M.teams.map(x=>[x.id,x.name])]):''}${oppRules(e)}</div></div>
 <div class="dlg-foot"><button class="btn text st vl_lft" data-act="vl_opparch" data-id="${id}">${t(o.arch?'vl_unarchive':'vl_archive')}</button><button class="btn text st" data-act="closeDlg">${t('vl_cancel')}</button><button class="btn filled st" data-act="vl_oppsave" data-id="${id}">${t('vl_save')}</button></div>`)}
function shiftDlg(id,e={}){const s=shift(id);if(!s)return closeDlg();RD(()=>shiftDlg(id,e));const later=M.shifts.filter(x=>x.o===s.o&&x.r===s.r&&!x.cx&&x.s>s.s).length;const ser=st.f.sc==='fwd';
 openDlg(head(t('vl_edit_shift'))+`<div class="dlg-body vl_db"><div class="phone-note">${ms('event')}<div><div class="t-title-s">${esc(role(s).name)} · ${esc(oName(s))}</div><div class="t-body-m muted num">${esc(fFull(s.s))} · ${esc(tr(s))}</div></div></div><div class="form">
 ${later?`<div><div class="t-label-l vl_flbl">${t('vl_apply_to')}</div>${segF('sc',[['one',t('vl_sc_one')],['fwd',t('vl_sc_fwd',{n:later+1})]])}</div>`:''}
 ${ser?'':tf('sd',t('vl_date'),{type:'date',err:e.sd})}
 <div class="row2">${tf('ss',t('vl_start'),{type:'time',err:e.ss})}${tf('se',t('vl_end'),{type:'time',err:e.se})}</div>
 ${tf('sn',t('vl_spots'),{type:'number',err:e.sn,help:e.sn?'':t('vl_spots_h'),a:'min="1" max="99"'})}${ser?`<div class="t-body-s muted">${t('vl_series_h')}</div>`:''}</div></div>
 <div class="dlg-foot"><button class="btn text st vl_lft vl_dang" data-act="vl_shcx" data-id="${id}">${t(ser?'vl_cancel_these':'vl_cancel_date')}</button><button class="btn text st" data-act="closeDlg">${t('vl_keep')}</button><button class="btn filled st" data-act="vl_shok" data-id="${id}">${t('vl_save')}</button></div>`)}
function addDatesDlg(oid,e={}){const o=opp(oid);RD(()=>addDatesDlg(oid,e));
 openDlg(head(t('vl_add_dates'))+`<div class="dlg-body vl_db"><div class="form">${sel('ar',t('vl_role'),[['*',t('vl_all_roles')],...o.roles.map(r=>[r.id,r.name])])}
 <div class="row2">${tf('ad',t('vl_first_date'),{type:'date',err:e.ad})}${tf('aw',t('vl_weeks_n'),{type:'number',err:e.aw,help:t('vl_weeks_h'),a:'min="1" max="12"'})}</div>
 <div class="row2">${tf('as',t('vl_start'),{type:'time',err:e.as})}${tf('ae',t('vl_end'),{type:'time',err:e.ae})}</div>${tf('an',t('vl_spots'),{type:'number',err:e.an,a:'min="1" max="99"'})}</div></div>${foot(t('vl_add'),'vl_adddok',{id:oid})}`)}
function gcDlg(id){const v=vol(id);RD(null);
 openDlg(head(t('vl_gc_record'))+`<div class="dlg-body vl_db"><div class="phone-note">${ms('family_restroom')}<div class="t-body-m">${t('vl_gc_body',{n:vn(v),g:v.gd.n||t('vl_guardian_l')})}</div></div><p class="t-body-s muted">${t('vl_gc_why')}</p></div>
 <div class="dlg-foot"><button class="btn text st" data-act="closeDlg">${t('vl_cancel')}</button><button class="btn filled st" data-act="vl_gcok" data-id="${id}">${t('vl_gc_confirm')}</button></div>`)}
function lettersFor(v,from,to){const hs=appr(v).filter(h=>h.d>=from&&h.d<new Date(+to+DAYMS));const by={};hs.forEach(h=>{const k=h.o||'-';const r=by[k]=by[k]||{name:h.o?(opp(h.o)||{name:t('vl_general')}).name:t('vl_general'),h:0,d:new Set()};r.h+=h.h;r.d.add(iso(h.d))});
 return{hs,rows:Object.values(by).sort((a,b)=>b.h-a.h),total:hs.reduce((a,h)=>a+h.h,0),by:[...new Set(hs.map(h=>h.rby).filter(Boolean))]}}
function letterDlg(id,e={}){const v=vol(id);RD(()=>letterDlg(id,e));const f=st.f,from=pISO(f.lf),to=pISO(f.lt);const L2=from&&to&&from<=to?lettersFor(id,from,to):null;
 openDlg(head(t('vl_letter'))+`<div class="dlg-body vl_db"><p class="t-body-m muted" style="margin-top:0">${t('vl_letter_help')}</p><div class="form">
 <div class="row2">${tf('lf',t('vl_from'),{type:'date',err:e.lf})}${tf('lt',t('vl_to'),{type:'date',err:e.lt,a:`max="${iso(new Date())}"`})}</div>${tf('lp',t('vl_purpose'),{err:e.lp,help:t('vl_purpose_h')})}
 <div class="phone-note">${ms('fact_check')}<div class="t-body-m num">${L2?t('vl_letter_sum',{h:fmtH(L2.total),n:L2.hs.length}):t('vl_e_range')}</div></div>
 ${M.cfg.signer?'':`<div class="t-body-s muted">${t('vl_no_signer')}</div>`}</div></div>${foot(t('vl_issue'),'vl_letterok',{id})}`)}
function letterView(id,l){const v=vol(id),r=lettersFor(id,l.from,l.to),org=MH.org||{};RD(null);
 openDlg(head(t('vl_letter'))+`<div class="dlg-body vl_db"><div class="vl_letterdoc"><div class="t-title-l">${esc(org.name||'')}</div><div class="t-body-s muted">${esc([org.city,org.region].filter(Boolean).join(', '))}</div>
 <p class="num">${esc(fFull(new Date()))} · ${t('vl_ref',{n:String(l.id||'').slice(0,8).toUpperCase()})}</p><p>${t('vl_twimc')}</p>
 <p>${esc(t('vl_letter_body',{n:vn(v),h:fmtH(r.total),o:org.name||'',a:fFull(l.from),b:fFull(l.to)}))}</p>
 <table class="vl_tbl"><thead><tr><th scope="col">${t('vl_opportunity')}</th><th scope="col" class="num">${t('vl_days')}</th><th scope="col" class="num">${t('vl_hours')}</th></tr></thead><tbody>${r.rows.map(x=>`<tr><th scope="row">${esc(x.name)}</th><td class="num">${x.d.size}</td><td class="num">${fmtH(x.h)}</td></tr>`).join('')}</tbody><tfoot><tr><th scope="row">${t('vl_total_c')}</th><td></td><td class="num"><b>${fmtH(r.total)}</b></td></tr></tfoot></table>
 <p class="t-body-s">${esc(t('vl_letter_verify',{p:l.purpose}))}${r.by.length?' '+esc(t('vl_letter_by',{n:r.by.join(', ')})):''}</p>
 <div class="vl_sign"><div class="vl_signl"></div><div>${esc(M.cfg.signer||t('vl_signer_blank'))}</div><div class="t-body-s muted">${esc(M.cfg.title||'')}</div></div></div>
 <div class="phone-note vl_note">${ms('info')}<div class="t-body-m">${t('vl_letter_nc')}</div></div></div>
 <div class="dlg-foot"><button class="btn text st" data-act="closeDlg">${t('vl_done')}</button><button class="btn filled has-icon st" data-act="vl_print">${ms('print')}${t('vl_print')}</button></div>`)}
function cfgDlg(e={}){RD(()=>cfgDlg(e));const f=st.f;
 openDlg(head(t('vl_settings'))+`<div class="dlg-body vl_db"><div class="form">
 <div class="switch-row"><div><div class="t-body-l">${t('vl_youth_sw')}</div><div class="t-body-s muted">${t('vl_youth_sw_h')}</div></div><button type="button" class="switch ${f.cy?'on':''}" role="switch" aria-checked="${!!f.cy}" data-act="vl_fsw" data-g="cy" aria-label="${t('vl_youth_sw')}"></button></div>
 ${tf('cm',t('vl_miles_f'),{err:e.cm,help:e.cm?'':t('vl_miles_h')})}
 <div class="row2">${tf('csn',t('vl_signer'))}${tf('cst',t('vl_signer_t'))}</div>
 <div><div class="t-title-s">${t('vl_courses')}</div><div class="t-body-s muted">${t('vl_courses_h')}</div></div>
 <div class="list">${M.trs.map(k=>`<div class="li vl_mrow vl_tight"><span class="lead sq md">${ms(k.kids?'child_care':'school')}</span><span class="grow"><div class="t-body-m">${esc(k.name)}</div><div class="t-body-s muted">${esc(k.months?t('vl_valid_m',{n:k.months}):t('vl_tr_never'))}${k.kids?' · '+t('vl_counts_mr'):''}</div></span>${IB('vl_tredit','edit',t('vl_edit'),{id:k.id})}</div>`).join('')||`<div class="empty">${t('vl_e_courses')}</div>`}</div>
 <button class="btn tonal has-icon st" data-act="vl_tredit" data-id="">${ms('add')}${t('vl_add_course')}</button></div></div>${foot(t('vl_save'),'vl_cfgok')}`)}
function courseDlg(id,e={}){RD(()=>courseDlg(id,e));const f=st.f;
 openDlg(head(t(id?'vl_edit_course':'vl_add_course'),'arrow_back','vl_cfgback')+`<div class="dlg-body vl_db"><div class="form">${tf('kn',t('vl_course_name'),{err:e.kn,help:t('vl_course_name_h'),a:'data-autofocus'})}
 ${tf('km',t('vl_valid_f'),{type:'number',err:e.km,help:e.km?'':t('vl_valid_h'),a:'min="1" max="120"'})}
 <div class="switch-row"><div><div class="t-body-l">${t('vl_mr_sw')}</div><div class="t-body-s muted">${t('vl_mr_sw_h')}</div></div><button type="button" class="switch ${f.kk?'on':''}" role="switch" aria-checked="${!!f.kk}" data-act="vl_fsw" data-g="kk" aria-label="${t('vl_mr_sw')}"></button></div></div></div>
 ${foot(t('vl_save'),'vl_courseok',{id:id||''},'vl_cfgback')}`)}
function kStartDlg(e={}){RD(()=>kStartDlg(e));
 openDlg(head(t('vl_kiosk'))+`<div class="dlg-body vl_db"><div class="phone-note">${ms('tablet')}<div class="t-body-m">${t('vl_k_intro')}</div></div><div class="form" style="margin-top:16px">${tf('kc',t('vl_k_code'),{type:'password',err:e.kc,help:e.kc?'':t('vl_k_code_h'),a:'inputmode="numeric" maxlength="4" autocomplete="off" data-autofocus'})}</div></div>${foot(t('vl_k_start'),'vl_kgo')}`)}
function kExitDlg(e={}){RD(()=>kExitDlg(e));
 openDlg(head(t('vl_k_exit'))+`<div class="dlg-body vl_db"><div class="form">${tf('kx',t('vl_k_code'),{type:'password',err:e.kx,a:'inputmode="numeric" maxlength="4" autocomplete="off" data-autofocus'})}</div></div>${foot(t('vl_k_exit'),'vl_kexitok')}`)}

/* ---------- kiosk: a shared tablet at the door. Shows today's shifts only, first name and last initial, no contact details or hours. ---------- */
const kName=v=>{const p=vn(v).trim().split(/\s+/);return p.length>1?p[0]+' '+p[p.length-1][0]+'.':p[0]||''};
let kTimer=null;
function kioskOn(){let k=document.getElementById('vl_kiosk');if(!k){k=document.createElement('div');k.id='vl_kiosk';k.className='vl_ko';k.setAttribute('role','dialog');k.setAttribute('aria-modal','true');k.setAttribute('aria-label',t('vl_kiosk'));
  k.innerHTML=`<div class="vl_kin"><div class="vl_ktop"><span class="lead sq pri">${ms('volunteer_activism')}</span><div class="grow"><div class="t-title-l" id="vl_kt"></div><div class="t-body-m muted num" id="vl_kd"></div></div><button class="btn text st" data-act="vl_kexit">${t('vl_k_exit')}</button></div>
  <h1 class="vl_kh1">${t('vl_k_hello')}</h1><p class="t-body-l muted">${t('vl_k_help')}</p>
  <label class="search vl_ksearch">${ms('search')}<input id="vl_kq" type="search" placeholder="${t('vl_k_type')}" aria-label="${t('vl_k_type')}" autocomplete="off" autocapitalize="words" spellcheck="false"></label>
  <div id="vl_kmsg" class="vl_kmsg" aria-live="polite"></div><div id="vl_klist" class="vl_klist" aria-live="polite"></div></div>`;document.body.appendChild(k)}
 document.body.classList.add('vl_kiosk_on');st.kiosk=true;st.kq='';kioskPaint();setTimeout(()=>{const i=document.getElementById('vl_kq');i&&i.focus()},50);
 try{if(document.documentElement.requestFullscreen&&!document.fullscreenElement)document.documentElement.requestFullscreen().catch(()=>{})}catch(e){}}
function kioskOff(){st.kiosk=false;st.kcode='';st.kq='';clearTimeout(kTimer);const k=document.getElementById('vl_kiosk');if(k)k.remove();document.body.classList.remove('vl_kiosk_on');try{if(document.fullscreenElement&&document.exitFullscreen)document.exitFullscreen().catch(()=>{})}catch(e){}}
function kioskPaint(){const k=document.getElementById('vl_kiosk');if(!k||!st.kiosk)return;if(LD().data)sync();const org=MH.org||{};
 k.querySelector('#vl_kt').textContent=org.name||t('mod_volunteers');k.querySelector('#vl_kd').textContent=fFull(new Date());
 const i=k.querySelector('#vl_kq');if(i&&i.value!==st.kq&&document.activeElement!==i)i.value=st.kq;
 k.querySelector('#vl_kmsg').innerHTML=st.kmsg?`<div class="vl_kok">${ms('check_circle','fill')}<span>${esc(st.kmsg)}</span></div>`:'';
 k.querySelector('#vl_klist').innerHTML=kioskList()}
function kioskList(){const q=st.kq.trim().toLowerCase();const ts=todayShifts();
 if(!ts.length)return`<div class="vl_kempty">${t('vl_no_today')}</div>`;
 if(q.length<2)return`<div class="vl_kempty">${t('vl_k_min')}</div>`;
 const rows=[];ts.forEach(s=>s.su.filter(x=>x.st!=='wait'&&x.st!=='noshow').forEach(x=>{const v=vol(x.v);if(v&&vn(v).toLowerCase().split(/\s+/).some(p=>p.startsWith(q)))rows.push([s,x,v])}));
 if(!rows.length)return`<div class="vl_kempty">${ms('support_agent')}<div>${t('vl_k_none')}</div></div>`;
 return rows.slice(0,8).map(([s,x,v])=>{const bl=blocks(v,s);let right;
  if(x.st==='signed')right=bl.length?`<span class="tag warn">${t('vl_k_see')}</span>`:`<button class="btn filled vl_kbtn st" data-act="vl_kci" data-id="${x.id}" data-sh="${s.id}" data-v="${x.v}">${t('vl_checkin')}</button>`;
  else if(x.st==='in')right=`<button class="btn outlined vl_kbtn st" data-act="vl_kco" data-id="${x.id}" data-sh="${s.id}" data-v="${x.v}">${t('vl_checkout')}</button>`;
  else right=`<span class="tag ok">${ms('done_all')}${t('vl_done')}</span>`;
  return`<div class="vl_krow"><span class="avatar">${esc(initials(vn(v)))}</span><div class="grow"><div class="t-title-m">${esc(kName(v))}</div><div class="t-body-m muted num">${esc(role(s).name)} · ${esc(tr(s))}</div></div>${right}</div>`}).join('')}
function kioskIdle(){clearTimeout(kTimer);kTimer=setTimeout(()=>{st.kq='';st.kmsg='';const i=document.getElementById('vl_kq');if(i)i.value='';kioskPaint()},45000)}

/* ---------- guided flows (MH.wizard) ----------
   New opportunity: modeled on VolunteerHub's event wizard and SignUpGenius' create flow (what → slots → dates → settings → review).
   Onboard a volunteer: modeled on Better Impact's application → screening → training sequence. */
const FLD=(k,lbl,o={})=>MH.field({id:'vlw_'+k,label:lbl,...o});
const WV=k=>MH.val('vlw_'+k);
const wSeg=(g,v,items,lbl)=>`<div><div class="t-label-l vl_flbl">${esc(lbl)}</div><div class="seg full" role="radiogroup" aria-label="${esc(lbl)}">${items.map(([k,l])=>`<button type="button" class="st ${v[g]===k?'on':''}" role="radio" aria-checked="${v[g]===k}" data-act="vl_wseg" data-g="${g}" data-k="${k}">${v[g]===k?ms('check'):''}${esc(l)}</button>`).join('')}</div></div>`;
const wSw=(g,on,lbl,sub)=>`<div class="switch-row"><div><div class="t-body-l">${esc(lbl)}</div>${sub?`<div class="t-body-s muted">${esc(sub)}</div>`:''}</div><button type="button" id="vlw_${g}" class="switch ${on?'on':''}" role="switch" aria-checked="${!!on}" data-act="vl_wsw" aria-label="${esc(lbl)}"></button></div>`;
const wChips=(g,v,items,lbl,help)=>`<div><div class="t-label-l vl_flbl">${esc(lbl)}</div>${help?`<div class="t-body-s muted">${esc(help)}</div>`:''}<div class="chips vl_wrap" role="group" aria-label="${esc(lbl)}">${items.map(([k,l])=>{const on=(v[g]||[]).map(String).includes(String(k));return`<button type="button" class="chip st ${on?'on':''}" data-act="vl_wchip" data-g="${g}" data-k="${k}" data-l="${esc(l)}" aria-pressed="${on}">${on?ms('check'):''}${esc(l)}</button>`}).join('')}</div></div>`;
const wChipsRead=(g,num)=>[...document.querySelectorAll(`#dlg .chip[data-g="${g}"].on`)].map(b=>num?+b.dataset.k:b.dataset.k);
const tmName=id=>(team(id)||{name:''}).name;
/* the dates a new opportunity creates: one, or one per week */
function wDates(v){const d=pISO(v.od);if(!d)return[];const n=v.ot==='rec'?intOr(v.ow,0):1;const out=[];for(let k=0;k<Math.min(Math.max(n,0),12);k++)out.push(new Date(d.getFullYear(),d.getMonth(),d.getDate()+k*7));return out}
const wRoles=v=>(v.roles||[]).filter(r=>r.n);
function oppWizard(){RD(null);const nx=new Date(Date.now()+7*DAYMS);
 return MH.wizard({id:'volunteers.newopp',title:t('vl_new_opp'),finishLabel:t('vl_publish'),
  initial:{on:'',oloc:LAST.oloc||'',otm:LAST.otm&&team(LAST.otm)?LAST.otm:'',ot:LAST.ot||'one',od:iso(nx),ow:LAST.ow||'4',os:LAST.os||'10:00',oe:LAST.oe||'13:00',roles:[{n:'',s:'4'},{n:'',s:''}],og:'',omin:'',otr:'',kids:false,wv:true},
  steps:[
   {id:'what',title:t('vl_wz_what'),sub:t('vl_wz_what_s'),
    render:(v,e,w)=>{WZC=w;return FLD('on',t('vl_opp_name'),{value:v.on,err:e.on,help:t('vl_opp_name_h'),autofocus:true,attrs:'maxlength="120"'})+FLD('oloc',t('vl_where'),{value:v.oloc,optional:true,help:t('vl_wz_loc_h'),attrs:'maxlength="120"'})+(M.teams.length?FLD('otm',t('vl_team'),{kind:'select',value:v.otm,options:[['',t('vl_none_yet')],...M.teams.map(x=>[x.id,x.name])],help:t('vl_wz_team_h')}):'')},
    read:()=>({on:WV('on'),oloc:WV('oloc'),...(M.teams.length?{otm:WV('otm')}:{})}),
    validate:v=>{const e={};oppVars(v,e);return e},
    summary:v=>[[t('vl_opp_name'),esc(v.on)],[t('vl_where'),esc(v.oloc)],...(M.teams.length?[[t('vl_team'),esc(tmName(v.otm))]]:[])]},
   {id:'roles',title:t('vl_roles'),sub:t('vl_wz_roles_s'),
    render:(v,e,w)=>{WZC=w;return v.roles.map((r,i)=>`<div class="vl_rolerow">${FLD('rn'+i,t('vl_role_n',{n:i+1}),{value:r.n,err:i===0?e.rn:(e['rn'+i]||''),autofocus:i===0,attrs:'maxlength="80"'})}${FLD('rs'+i,t('vl_spots'),{kind:'number',value:r.s,err:e['rs'+i]||'',attrs:'min="1" max="99" inputmode="numeric"'})}</div>`).join('')+(v.roles.length<6?`<div><button type="button" class="btn text has-icon st" data-act="vl_wrole">${ms('add')}${t('vl_wz_add_role')}</button></div>`:'')},
    read:v=>({roles:v.roles.map((r,i)=>({n:WV('rn'+i)||'',s:WV('rs'+i)||''}))}),
    validate:v=>{const e={};if(!wRoles(v).length)e.rn=t('vl_e_role');v.roles.forEach((r,i)=>{const n=parseInt(r.s,10);if(r.n&&!(n>=1&&n<=99))e['rs'+i]=t('vl_e_spots');if(!r.n&&r.s&&i>0)e['rn'+i]=t('vl_wz_e_rname')});
     const names=wRoles(v).map(r=>r.n.toLowerCase());if(new Set(names).size!==names.length)e.rn=t('vl_wz_e_rdup');return e},
    summary:v=>wRoles(v).map(r=>[r.n,esc(t('vl_wz_spots_n',{n:r.s}))])},
   {id:'when',title:t('vl_wz_when'),sub:t('vl_wz_when_s'),
    render:(v,e,w)=>{WZC=w;return wSeg('ot',v,[['one',t('vl_one')],['rec',t('vl_weekly')]],t('vl_wz_repeat'))+
     `<div class="row2">${FLD('od',t(v.ot==='rec'?'vl_first_date':'vl_date'),{kind:'date',value:v.od,err:e.od,attrs:`min="${iso(new Date())}"`})}${v.ot==='rec'?FLD('ow',t('vl_weeks'),{kind:'number',value:v.ow,err:e.ow,help:t('vl_wz_weeks_h'),attrs:'min="2" max="12" inputmode="numeric"'}):'<span></span>'}</div>
     <div class="row2">${FLD('os',t('vl_start'),{kind:'time',value:v.os,err:e.os})}${FLD('oe',t('vl_end'),{kind:'time',value:v.oe,err:e.oe})}</div>`},
    read:v=>({od:WV('od'),os:WV('os'),oe:WV('oe'),...(v.ot==='rec'?{ow:WV('ow')}:{})}),
    validate:v=>{const e={};const dt=pISO(v.od),s=hm(v.os),en=hm(v.oe),w=parseInt(v.ow,10);
     if(!dt)e.od=t('vl_e_date');else if(dt<today())e.od=t('vl_e_future_or');if(!s)e.os=t('vl_e_time');if(!en)e.oe=t('vl_e_time');else if(s&&en[0]*60+en[1]<=s[0]*60+s[1])e.oe=t('vl_e_end');
     if(v.ot==='rec'&&!(w>=2&&w<=12))e.ow=t('vl_e_weeks');return e},
    summary:v=>{const ds=wDates(v),s=hm(v.os),en=hm(v.oe);const tm=s&&en&&ds[0]?fTime(new Date(at(ds[0],s)))+' – '+fTime(new Date(at(ds[0],en))):'';
     return[[t('vl_wz_repeat'),esc(v.ot==='rec'?(ds[0]?t('vl_every',{d:wdLong(ds[0])}):t('vl_weekly')):t('vl_one'))],[t('vl_wz_dates'),esc(ds.map(d=>fDay(d)).join(' · '))],[t('vl_wz_time'),esc(tm)]]}},
   {id:'who',title:t('vl_who'),sub:t('vl_wz_who_s'),
    render:(v,e,w)=>{WZC=w;return wSeg('og',v,[['',t('vl_everyone')],['b',t('vl_brothers')],['s',t('vl_sisters')]],t('vl_wz_who_l'))+`<div class="t-body-s muted">${t('vl_who_h')}</div>`+
     `<div class="row2">${FLD('omin',t('vl_min_age'),{kind:'number',value:v.omin,err:e.omin,optional:true,help:t('vl_min_age_h'),attrs:'min="5" max="21" inputmode="numeric"'})}${M.trs.length?FLD('otr',t('vl_training_req'),{kind:'select',value:v.otr,options:trOpts()}):'<span></span>'}</div>`+
     wSw('kids',v.kids,t('vl_kids_sw'),t('vl_kids_sw_h'))+wSw('wv',v.wv,t('vl_waiver_sw'),t('vl_waiver_sw_h'))},
    read:()=>({omin:WV('omin')||'',...(M.trs.length?{otr:WV('otr')}:{}),kids:!!WV('kids'),wv:!!WV('wv')}),
    validate:v=>{const e={};oppVars({on:'xxx',omin:v.omin},e);return e},
    summary:v=>[[t('vl_wz_who_l'),esc(t(v.og==='b'?'vl_b_only':v.og==='s'?'vl_s_only':'vl_everyone'))],[t('vl_min_age'),esc(v.omin?t('vl_age_plus',{n:v.omin}):'')],...(M.trs.length?[[t('vl_training_req'),esc((trn(v.otr)||{name:''}).name)]]:[]),[t('vl_kids_sw'),esc(t(v.kids?'vl_yes':'vl_no'))],[t('vl_waiver_sw'),esc(t(v.wv?'vl_yes':'vl_no'))]]}],
  review:{render:v=>{const n=wDates(v).length*wRoles(v).length;return`<div class="phone-note vl_note" style="margin-bottom:12px">${ms('event_available')}<div class="t-body-m num">${esc(t('vl_wz_creates',{n,r:wRoles(v).length,d:wDates(v).length}))}</div></div>`}},
  onFinish:async(v,btn)=>{const e={};const{n,min}=oppVars(v,e);const dt=pISO(v.od),s=hm(v.os),en=hm(v.oe);
   Object.assign(LAST,{oloc:v.oloc,otm:v.otm,ot:v.ot,ow:v.ow,os:v.os,oe:v.oe});
   let oid=null;try{const r=await MH.db.m('VlCreateOpp',{name:n,location:v.oloc||null,recurrence:v.ot==='rec'?'weekly':null,icon:'volunteer_activism',waiver:!!v.wv,gender:v.og||'',minAge:min});oid=r.vlOpp_insert.id;
    if(v.otm)await MH.db.m('VlSetOppTeam',{oppId:oid,teamId:v.otm});if(v.otr)await MH.db.m('VlSetOppTraining',{oppId:oid,trainingId:v.otr});
    for(const ro of wRoles(v)){const rr=await MH.db.m('VlAddRole',{oppId:oid,name:ro.n,kids:!!v.kids});
     for(const day of wDates(v))await MH.db.m('VlAddShift',{oppId:oid,roleId:rr.vlRole_insert.id,startsAt:at(day,s),endsAt:at(day,en),need:parseInt(ro.s,10)})}
    snack(t('vl_opp_added',{n}),'campaign')}
   catch(x){snack(x.message||t('vl_err'),'error');if(!oid)return null}
   await MH.refresh('volunteers.');st.page='opp';st.oppId=oid;st.mode='manage';st.sel=[];st.tab='opps';go('volunteers');return true}})}

function onboardWizard(){RD(null);
 const minor=v=>{const d=pISO(v.dob);return!!d&&ageOf({dob:d})<18};
 return MH.wizard({id:'volunteers.onboard',title:t('vl_add_vol'),finishLabel:t('vl_wz_add'),
  initial:{name:'',email:'',ph:'',g:'',dob:'',ecn:'',ecp:'',ecr:'spouse',gn:'',gp:'',ge:'',sk:[],in:[],av:[],tm:[],cls:'none',exp:'',at:iso(new Date()),wv:false,trs:[],trd:iso(new Date())},
  steps:[
   {id:'profile',title:t('vl_wz_profile'),sub:t('vl_wz_profile_s'),
    render:(v,e,w)=>{WZC=w;return FLD('name',t('vl_name'),{value:v.name,err:e.name,autofocus:true,attrs:'autocomplete="off" maxlength="100"'})+FLD('email',t('vl_email'),{kind:'email',value:v.email,err:e.email,attrs:'autocomplete="off"'})+FLD('ph',t('vl_phone_opt'),{kind:'tel',value:v.ph,err:e.ph,attrs:'inputmode="tel"'})+
     wSeg('g',v,[['',t('vl_wz_unsaid')],['b',t('vl_brother')],['s',t('vl_sister')]],t('vl_gender_opt'))+FLD('dob',t('vl_dob'),{kind:'date',value:v.dob,err:e.dob,optional:true,help:t('vl_dob_h'),attrs:`max="${iso(new Date())}"`})},
    read:()=>({name:WV('name'),email:WV('email'),ph:WV('ph'),dob:WV('dob')}),
    validate:v=>{const e={};const dob=v.dob?pISO(v.dob):null;if(String(v.name||'').length<2)e.name=t('vl_e_name');if(!emailOk(v.email))e.email=t('vl_e_email');else if(M.vols.some(x=>x.email&&x.email.toLowerCase()===v.email.toLowerCase()))e.email=t('vl_e_dup');
     if(!phoneOk(v.ph))e.ph=t('vl_e_phone');if(v.dob&&(!dob||dob>today()||dob.getFullYear()<1900))e.dob=t('vl_e_dob');return e},
    summary:v=>[[t('vl_name'),esc(v.name)],[t('vl_email'),esc(v.email)],[t('vl_phone'),esc(v.ph)],[t('vl_gender_opt'),esc(v.g?t(v.g==='b'?'vl_brother':'vl_sister'):'')],[t('vl_dob'),esc(v.dob?fDay(pISO(v.dob)):'')]]},
   {id:'contact',title:t('vl_ec'),sub:t('vl_wz_ec_s'),
    render:(v,e,w)=>{WZC=w;return FLD('ecn',t('vl_ec_name'),{value:v.ecn,err:e.ecn,autofocus:true,attrs:'maxlength="100"'})+`<div class="row2">${FLD('ecp',t('vl_phone'),{kind:'tel',value:v.ecp,err:e.ecp,attrs:'inputmode="tel"'})}${FLD('ecr',t('vl_rel'),{kind:'select',value:v.ecr,options:REL.map(r=>[r,t('vl_rel_'+r)])})}</div>`+
     (minor(v)?`<div><div class="t-title-s">${t('vl_guardian')}</div><div class="t-body-s muted">${t('vl_wz_minor_h')}</div></div>${FLD('gn',t('vl_gname'),{value:v.gn,err:e.gn})}<div class="row2">${FLD('gp',t('vl_phone'),{kind:'tel',value:v.gp,err:e.gp})}${FLD('ge',t('vl_email'),{kind:'email',value:v.ge,err:e.ge})}</div>`:'')},
    read:v=>({ecn:WV('ecn'),ecp:WV('ecp'),ecr:WV('ecr'),...(minor(v)?{gn:WV('gn'),gp:WV('gp'),ge:WV('ge')}:{gn:'',gp:'',ge:''})}),
    validate:v=>{const e={};if(String(v.ecn||'').length<2)e.ecn=t('vl_e_ecn');if(!v.ecp||!phoneOk(v.ecp))e.ecp=t('vl_e_ecp');
     if(minor(v)){if(String(v.gn||'').length<2)e.gn=t('vl_e_gname');if(v.gp&&!phoneOk(v.gp))e.gp=t('vl_e_phone');if(v.ge&&!emailOk(v.ge))e.ge=t('vl_e_email');if(!v.gp&&!v.ge)e.gp=t('vl_e_gcontact')}return e},
    summary:v=>[[t('vl_ec'),esc([v.ecn,t('vl_rel_'+v.ecr),v.ecp].filter(Boolean).join(' · '))],...(minor(v)?[[t('vl_guardian'),esc([v.gn,v.gp,v.ge].filter(Boolean).join(' · '))]]:[])]},
   {id:'match',title:t('vl_wz_match'),sub:t('vl_wz_match_s'),
    render:(v,e,w)=>{WZC=w;return wChips('sk',v,Object.keys(SK).map(k=>[k,L(SK[k])]),t('vl_skills'))+wChips('in',v,Object.keys(IN).map(k=>[k,L(IN[k])]),t('vl_interests'))+wChips('av',v,DAYS.map((d,i)=>[i,L(d)]),t('vl_avail'))+(M.teams.length?wChips('tm',v,M.teams.map(x=>[x.id,x.name]),t('vl_teams')):'')},
    read:()=>({sk:wChipsRead('sk'),in:wChipsRead('in'),av:wChipsRead('av',1),...(M.teams.length?{tm:wChipsRead('tm')}:{})}),
    summary:v=>[[t('vl_skills'),esc(v.sk.map(k=>L(SK[k])).join(' · '))],[t('vl_interests'),esc(v.in.map(k=>L(IN[k])).join(' · '))],[t('vl_avail'),esc(v.av.map(d=>L(DAYS[d])).join(' · '))],...(M.teams.length?[[t('vl_teams'),esc(v.tm.map(tmName).join(' · '))]]:[])]},
   {id:'checks',title:t('vl_wz_checks'),sub:t('vl_wz_checks_s'),
    render:(v,e,w)=>{WZC=w;return FLD('cls',t('vl_clearance'),{kind:'select',value:v.cls,options:[['none',t('vl_cl_none')],['pending',t('vl_cl_pending')],['cleared',t('vl_cl_cleared')]],help:t('vl_cl_info')})+
     (v.cls==='cleared'?FLD('exp',t('vl_exp_date'),{kind:'date',value:v.exp,err:e.exp,help:t('vl_exp_help')}):v.cls==='pending'?FLD('at',t('vl_sub_date'),{kind:'date',value:v.at,err:e.at,attrs:`max="${iso(new Date())}"`}):'')+
     wSw('wv',v.wv,t('vl_wz_waiver'),t('vl_wz_waiver_h'))+
     (M.trs.length?wChips('trs',v,M.trs.map(k=>[k.id,k.name]),t('vl_wz_trained'),t('vl_wz_trained_h'))+FLD('trd',t('vl_tr_done_l'),{kind:'date',value:v.trd,err:e.trd,attrs:`max="${iso(new Date())}"`}):'')+
     `<div class="phone-note vl_note">${ms('attach_file')}<div class="t-body-m">${t('vl_wz_files_h')}</div></div>`},
    read:v=>({cls:WV('cls'),...(v.cls==='cleared'?{exp:WV('exp')}:{}),...(v.cls==='pending'?{at:WV('at')}:{}),wv:!!WV('wv'),...(M.trs.length?{trs:wChipsRead('trs'),trd:WV('trd')}:{})}),
    validate:v=>{const e={};if(v.cls==='cleared'){const x=pISO(v.exp);if(!x)e.exp=t('vl_e_date');else if(x<=today())e.exp=t('vl_e_future')}
     if(v.cls==='pending'){const x=pISO(v.at);if(!x)e.at=t('vl_e_date');else if(x>today())e.at=t('vl_e_past')}
     if((v.trs||[]).length){const x=pISO(v.trd);if(!x)e.trd=t('vl_e_date');else if(x>today())e.trd=t('vl_e_past')}return e},
    summary:v=>[[t('vl_clearance'),esc(t('vl_cl_'+v.cls)+(v.cls==='cleared'&&v.exp?' · '+t('vl_exp_on',{d:fDay(pISO(v.exp))}):''))],[t('vl_waiver'),esc(t(v.wv?'vl_waiver_yes':'vl_waiver_no'))],...(M.trs.length?[[t('vl_training'),esc((v.trs||[]).map(id=>(trn(id)||{name:''}).name).join(' · '))]]:[])]}],
  onFinish:async v=>{const dob=v.dob?pISO(v.dob):null;let id=null;
   try{const r=await MH.db.m('VlCreateVolunteer',{name:v.name,gender:v.g||'',skills:v.sk,interests:v.in,availDays:v.av.map(Number),email:v.email,phone:v.ph||null,ecName:v.ecn,ecPhone:v.ecp,ecRelation:v.ecr||null,birthDate:dob?iso(dob):null,guardianName:v.gn||null,guardianPhone:v.gp||null,guardianEmail:v.ge||null,waiverAt:v.wv?new Date().toISOString():null});id=r.vlVolunteer_insert.id;
    for(const tid of v.tm)await MH.db.m('VlAddTeamMember',{teamId:tid,volunteerId:id});
    if(v.cls!=='none')await MH.db.m('VlSetClearance',{volunteerId:id,status:v.cls,expiresOn:v.cls==='cleared'?v.exp:null,submittedOn:v.cls==='pending'?v.at:null});
    const done=pISO(v.trd);for(const kid of v.trs||[]){const k=trn(kid);if(!k)continue;await MH.db.m('VlRecordTraining',{volunteerId:id,trainingId:k.id,completedOn:iso(done),expiresOn:k.months?iso(addMonths(done,k.months)):null})}
    snack(t('vl_vol_added',{n:v.name}),'person_add')}
   catch(x){snack(x.message||t('vl_err'),'error');if(!id)return null}
   await MH.refresh('volunteers.');st.tab='people';st.page='main';st.pq='';st.pf='all';if(MH.view!=='volunteers')go('volunteers');else render();
   /* open the new profile once the wizard has closed: files and the onboarding workflow live there */
   setTimeout(()=>{sync();if(!MH.dlgIsOpen()&&vol(id))volDlg(id)},0);return true}})}

/* Accept one sign-up request: creates the volunteer if new, then puts them on the shift (or its waitlist if full). */
async function acceptReq(q){const s=shift(q.sh);const ex=M.vols.find(v=>v.email&&v.email.toLowerCase()===q.email.toLowerCase());const full=!s||openN(s)<=0;let vid=ex&&ex.id;
 if(!vid){const r=await MH.db.m('VlCreateVolunteer',{name:q.name,gender:'',skills:[],interests:[],availDays:[],email:q.email,phone:q.ph||null,ecName:q.minor&&q.gn?q.gn:null,ecPhone:null,ecRelation:q.minor&&q.gn?'guardian':null,waiverAt:q.waiver&&!q.minor?new Date().toISOString():null,...(q.minor?{guardianName:q.gn||null,guardianEmail:q.ge||null}:{})});vid=r.vlVolunteer_insert.id}
 else if(q.waiver&&!q.minor&&!ex.waiver)await MH.db.m('VlRecordWaiver',{volunteerId:vid});
 await MH.db.m(full?'VlAcceptRequestWait':'VlAcceptRequest',{id:q.id,volunteerId:vid,shiftId:q.sh});return full}

/* Enter in a one-line field of a Volunteers dialog presses its main button (wizards handle Enter themselves). */
document.addEventListener('keydown',e=>{if(e.key!=='Enter'||e.isComposing||!e.target.matches||!e.target.matches('#dlg .vl_db input:not([type=search]):not([type=checkbox])'))return;const b=document.querySelector('#dlg .dlg-foot .btn.filled');if(b&&!b.disabled){e.preventDefault();b.click()}});

/* ---------- actions ---------- */
const INV=['volunteers.'];
/* run(..., close): close=1 closes the dialog the save started from, and only that one (close:'own'). Data reloads in place (refresh). */
const run=(op,vars,el,success,icon,close)=>MH.mutate(op,vars,{btn:el,success,icon,refresh:INV,...(close?{close:'own'}:{})});
/* runR: save, then wait for the fresh data (for a follow-up dialog that must show the change). */
const runR=async(op,vars,el,success,icon)=>{const r=await MH.mutate(op,vars,{btn:el,success,icon});if(r){await MH.refresh('volunteers.');sync()}return r};
/* own(): remembers the open dialog; the returned check is true only while that same dialog is still open. */
const own=()=>{const g=MH.dlgGen(),on=MH.dlgIsOpen();return()=>on&&MH.dlgIsOpen()&&MH.dlgGen()===g};
const closeOwn=k=>{if(k())closeDlg()};
const after=()=>{st.redraw&&MH.$('#dlg').classList.contains('on')&&st.redraw()};
const busy=async(el,fn)=>{if(el){el.disabled=true;el.setAttribute('aria-busy','true')}try{await fn();return true}catch(e){snack(e.message||t('vl_err'),'error');return false}finally{await MH.refresh('volunteers.');render();if(el&&el.isConnected){el.disabled=false;el.removeAttribute('aria-busy')}}};
const at=(d,h)=>new Date(d.getFullYear(),d.getMonth(),d.getDate(),h[0],h[1]).toISOString();
const hhmm=d=>`${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
const intOr=(x,n)=>{const v=parseInt(x,10);return isNaN(v)?n:v};
const addMonths=(d,n)=>new Date(d.getFullYear(),d.getMonth()+n,d.getDate());
/* Hours from the real check-in time, in quarter hours (0.25 to 16); the scheduled length if the check-in time is unknown. */
const workedH=(s,x)=>x&&x.at?Math.min(16,Math.max(.25,Math.round((Date.now()-x.at)/9e5)/4)):hrsOf(s);
/* Moves the first person on the waitlist into a place that just opened. */
async function promoteNext(sid){const s=shift(sid);if(!s)return;const w=waitL(s);if(w.length&&openN(s)>0){await MH.db.m('VlPromote',{id:w[0].id});snack(t('vl_promoted',{n:vn(vol(w[0].v))}),'arrow_upward')}}
function oppVars(f,e){const n=String(f.on||'').trim();if(n.length<3)e.on=t('vl_e_opp');const mn=String(f.omin||'').trim();let min=null;if(mn){min=parseInt(mn,10);if(!(min>=5&&min<=21))e.omin=t('vl_e_min')}return{n,min}}
const A={
 vl_retry:()=>{MH.invalidate('volunteers.');render()},
 vl_wseg:d=>{const w=WZC;if(!w)return;w.read();w.v[d.g]=d.k;w.draw()},
 vl_wsw:(d,el)=>{const on=!el.classList.contains('on');el.classList.toggle('on',on);el.setAttribute('aria-checked',String(on))},
 vl_wchip:(d,el)=>{const on=!el.classList.contains('on');el.classList.toggle('on',on);el.setAttribute('aria-pressed',String(on));el.innerHTML=(on?ms('check'):'')+esc(el.dataset.l||'')},
 vl_wrole:()=>{const w=WZC;if(!w)return;w.read();w.v.roles.push({n:'',s:''});w.draw();setTimeout(()=>{const i=document.getElementById('vlw_rn'+(w.v.roles.length-1));i&&i.focus()},80)},
 vl_tab:d=>{closeDlg();st.tab=d.v;st.page='main';if(MH.view!=='volunteers')go('volunteers');else render();const o=MH.$('.tab.on');o&&o.scrollIntoView({inline:'center',block:'nearest'})},
 vl_chip:d=>{st.chip=d.v;render()},
 vl_opp:d=>{closeDlg();st.page='opp';st.oppId=d.id;st.sel=[];st.mode='signup';go('volunteers')},
 vl_back:()=>{st.page='main';st.sel=[];render();window.scrollTo(0,0)},
 vl_mode:d=>{st.mode=d.v;render()},
 vl_pick:d=>{const i=st.sel.indexOf(d.id);i<0?st.sel.push(d.id):st.sel.splice(i,1);render()},
 vl_selclr:()=>{st.sel=[];render()},
 vl_go:()=>{const u=MH.user||{};st.f={name:u.displayName||'',email:u.email||'',ph:'',waiver:false,minor:false,gn:'',ge:''};signupDlg()},
 vl_waiver:()=>{st.f.waiver=!st.f.waiver;st.redraw()},
 vl_minor:()=>{st.f.minor=!st.f.minor;st.redraw()},
 vl_submit:async(d,el)=>{const f=st.f,e={};const list=st.sel.map(shift).filter(Boolean);const name=String(f.name||'').trim(),email=String(f.email||'').trim(),gn=String(f.gn||'').trim(),ge=String(f.ge||'').trim();
  if(name.length<2)e.name=t('vl_e_name');if(!emailOk(email))e.email=t('vl_e_email');if(!phoneOk(f.ph))e.ph=t('vl_e_phone');
  if(f.minor){if(gn.length<2)e.gn=t('vl_e_gname');if(!emailOk(ge))e.ge=t('vl_e_email')}
  if(list.some(s=>(opp(s.o)||{}).waiver)&&!f.waiver)e.waiver=t('vl_e_waiver');
  if(Object.keys(e).length)return signupDlg(e);
  const k=own();const added=[];const ok=await busy(el,async()=>{for(const s of list){await MH.db.m('VlPublicSignUp',{shiftId:s.id,name,email,phone:String(f.ph||'').trim(),waiver:!!f.waiver,...(f.minor?{minor:true,guardianName:gn,guardianEmail:ge}:{})});added.push(s)}});
  st.sel=[];if(ok&&k())doneDlg(added)},
 vl_cancel:d=>{const s=shift(d.sh);if(!s)return;const x=s.su.find(y=>y.id===d.id);const w=x&&x.st==='wait';confirmDlg(t(w?'vl_leave_wait_q':'vl_cancel_q'),t('vl_cancel_body',{r:role(s).name,d:fDay(s.s)}),t(w?'vl_leave_wait':'vl_cancel_shift'),'vl_cancelok',{id:d.id,v:d.v,sh:d.sh})},
 vl_cancelok:async(d,el)=>{const s=shift(d.sh),x=s&&s.su.find(y=>y.id===d.id);const next=x&&x.st==='signed'?waitL(s)[0]:null;
  next?await run('VlCancelMyShiftPromote',{id:d.id,volunteerId:d.v,shiftId:d.sh,promoteId:next.id},el,t('vl_cancelled_next'),'event_busy',1):await run('VlCancelMyShift',{id:d.id,volunteerId:d.v},el,t('vl_cancelled'),'event_busy',1)},
 vl_ci:async(d,el)=>{const s=shift(d.sh),v=vol(d.v);const bl=s&&v?blocks(v,s):[];if(bl.length)return snack(bl[0],'error');if(await run('VlCheckIn',{id:d.id},el,t('vl_ci_ok',{n:vn(v)}),'how_to_reg'))after()},
 vl_co:async(d,el)=>{const s=shift(d.sh);const x=s.su.find(y=>y.id===d.id);const h=workedH(s,x);if(await run('VlCheckOut',{id:d.id,volunteerId:d.v,oppId:s.o,hours:h},el,t('vl_co_ok',{n:vn(vol(d.v)),h:fmtH(h)}),'logout'))after()},
 vl_ns:async(d,el)=>{if(await run('VlSetSignupStatus',{id:d.id,status:'noshow'},el,t('vl_ns_ok',{n:vn(vol(d.v))}),'person_off'))after()},
 vl_undo:async(d,el)=>{if(await run('VlSetSignupStatus',{id:d.id,status:'signed'},el,t('vl_undone'),'undo'))after()},
 vl_nsall:async(d,el)=>{const s=shift(d.id);const n=s.su.filter(x=>x.st==='signed').length;await run('VlNoShowAll',{shiftId:d.id},el,t('vl_ns_all_ok',{n}),'person_off')},
 vl_surm:async(d,el)=>{const s=shift(d.sh),x=s&&s.su.find(y=>y.id===d.id);const opened=x&&x.st!=='wait'&&x.st!=='noshow';
  if(await busy(el,async()=>{await MH.db.m('VlRemoveSignup',{id:d.id});snack(t('vl_removed'),'person_remove');if(opened&&s){const w=waitL(s).filter(y=>y.id!==d.id);if(w.length&&s.need-(filled(s)-1)>0){await MH.db.m('VlPromote',{id:w[0].id});snack(t('vl_promoted',{n:vn(vol(w[0].v))}),'arrow_upward')}}}))after()},
 vl_promote:async(d,el)=>{const s=shift(d.sh);if(s&&openN(s)<=0)return snack(t('vl_e_full'),'error');if(await run('VlPromote',{id:d.id},el,t('vl_promoted',{n:vn(vol(d.v))}),'arrow_upward'))after()},
 vl_walk:()=>{st.f={wv:'',ws:(todayShifts()[0]||{}).id||''};walkDlg()},
 vl_walkok:async(d,el)=>{const e={};const s=shift(st.f.ws),v=vol(st.f.wv);if(!v)e.wv=t('vl_e_pick_vol');if(!s)e.ws=t('vl_e_pick_shift');
  const bl=v&&s?blocks(v,s):[];if(bl.length)e.wv=bl[0];const x=v&&s&&s.su.find(y=>y.v===v.id);if(x&&x.st!=='signed'&&x.st!=='wait')e.wv=t('vl_e_already');
  if(Object.keys(e).length)return walkDlg(e);
  const k=own();const ok=await busy(el,async()=>{let id=x&&x.id;if(x&&x.st==='wait')await MH.db.m('VlPromote',{id});if(!id){const r=await MH.db.m('VlAssign',{shiftId:s.id,volunteerId:v.id,gender:v.g});id=r.vlSignup_insert.id}await MH.db.m('VlCheckIn',{id})});
  if(ok){closeOwn(k);st.tab='ci';render();snack(t('vl_ci_ok',{n:vn(v)}),'how_to_reg')}},
 vl_roster:d=>rosterDlg(d.id),
 vl_fill:d=>fillDlg(d.id),
 vl_assign:async(d,el)=>{const s=shift(d.sh),v=vol(d.v);if(!s||!v||openN(s)<=0||s.su.some(x=>x.v===d.v))return;if(await run('VlAssign',{shiftId:d.sh,volunteerId:d.v,gender:v.g},el,t('vl_assigned',{n:vn(v)}),'person_add'))after()},
 vl_waitadd:async(d,el)=>{const s=shift(d.sh),v=vol(d.v);if(!s||!v||s.su.some(x=>x.v===d.v))return;if(await run('VlJoinWaitlist',{shiftId:d.sh,volunteerId:d.v,gender:v.g},el,t('vl_waited',{n:vn(v)}),'hourglass_top'))after()},
 vl_remind:d=>{const s=shift(d.id);st.f={ch:['email'],msg:t('vl_rem_tpl',{r:role(s).name,o:oName(s),d:fDay(s.s),t:fTime(s.s)})};remindDlg(d.id)},
 vl_remindok:async(d,el)=>{const e={};const ch=(st.f.ch||[]).slice().sort();if(!ch.length)e.ch=t('vl_e_channel');const msg=String(st.f.msg||'').trim();if(!msg)e.msg=t('vl_e_msg');else if(msg.length>1000)e.msg=t('vl_e_msg_long');if(Object.keys(e).length)return remindDlg(d.id,e);
  const s=shift(d.id);await run('VlRecordReminder',{shiftId:d.id,channels:ch.join(','),message:msg,recipients:s.su.filter(x=>x.st!=='noshow'&&x.st!=='wait').length},el,t('vl_rem_saved'),'notifications',1)},
 vl_rqok:async(d,el)=>{const q=M.reqs.find(x=>x.id===d.id);if(!q)return;await busy(el,async()=>{const w=await acceptReq(q);snack(t(w?'vl_rq_waited':'vl_rq_accepted',{n:q.name}),'how_to_reg')})},
 vl_rqall:async(d,el)=>{const list=M.reqs.filter(q=>(shift(q.sh)||{}).o===d.id).sort((a,b)=>a.at-b.at);let n=0,w=0;
  await busy(el,async()=>{for(const q of list){/* fresh counts after each one, so a full shift sends the rest to its waitlist */const r=await acceptReq(q);r?w++:n++;await MH.refresh('volunteers.');sync()}});
  if(n+w)snack(t('vl_rq_all_ok',{n,w}),'done_all')},
 vl_rqno:async(d,el)=>{await run('VlDeclineRequest',{id:d.id},el,t('vl_rq_declined'),'block')},
 vl_pf:d=>{st.pf=d.v;render()},
 vl_vol:d=>{if(MH.view!=='volunteers'||st.page!=='main'){st.tab='people';st.page='main';go('volunteers')}volDlg(d.id)},
 vl_edit:d=>{if(!d.id)return onboardWizard().open();const v=vol(d.id);st.f=v?{name:vn(v),email:v.email,ph:v.ph,g:v.g,dob:v.dob?iso(v.dob):'',sk:[...v.sk],in:[...v.in],av:[...v.av],tm:[...v.tm],ecn:v.ec.n,ecp:v.ec.ph,ecr:v.ec.r||'spouse',gn:v.gd.n,gp:v.gd.ph,ge:v.gd.em}:{g:'',dob:'',sk:[],in:[],av:[],tm:[],ecr:'spouse',gn:'',gp:'',ge:''};editDlg(d.id||'')},
 vl_ftog:d=>{const a=st.f[d.g]=st.f[d.g]||[];const k=d.g==='av'?+d.k:d.k;const i=a.indexOf(k);i<0?a.push(k):a.splice(i,1);st.redraw&&st.redraw()},
 vl_fseg:d=>{st.f[d.g]=d.g==='g'&&st.f.g===d.k?'':d.k;st.redraw&&st.redraw()},
 vl_fsw:d=>{st.f[d.g]=!st.f[d.g];st.redraw&&st.redraw()},
 vl_save:async(d,el)=>{const f=st.f,e={};const em=String(f.email||'').trim();const dob=f.dob?pISO(f.dob):null;const gn=String(f.gn||'').trim(),gp=String(f.gp||'').trim(),ge=String(f.ge||'').trim();
  if(String(f.name||'').trim().length<2)e.name=t('vl_e_name');if(!emailOk(em))e.email=t('vl_e_email');else if(M.vols.some(v=>v.email&&v.email.toLowerCase()===em.toLowerCase()&&v.id!==d.id))e.email=t('vl_e_dup');
  if(!phoneOk(f.ph))e.ph=t('vl_e_phone');if(String(f.ecn||'').trim().length<2)e.ecn=t('vl_e_ecn');if(!f.ecp||!phoneOk(f.ecp))e.ecp=t('vl_e_ecp');
  if(f.dob&&(!dob||dob>today()||dob.getFullYear()<1900))e.dob=t('vl_e_dob');
  const minor=dob&&ageOf({dob})<18;if(minor&&gn.length<2)e.gn=t('vl_e_gname');if(gp&&!phoneOk(gp))e.gp=t('vl_e_phone');if(ge&&!emailOk(ge))e.ge=t('vl_e_email');if(minor&&!gp&&!ge)e.gp=t('vl_e_gcontact');
  if(Object.keys(e).length)return editDlg(d.id,e);
  const nm=f.name.trim();const vars={name:nm,gender:f.g||'',skills:f.sk,interests:f.in,availDays:f.av.map(Number),email:em,phone:String(f.ph||'').trim()||null,ecName:f.ecn.trim(),ecPhone:f.ecp.trim(),ecRelation:f.ecr||null,birthDate:dob?iso(dob):null,guardianName:gn||null,guardianPhone:gp||null,guardianEmail:ge||null};
  const k=own();const ok=await busy(el,async()=>{let id=d.id;const old=id?vol(id).tm:[];
   if(id)await MH.db.m('VlUpdateVolunteer',{id,...vars});else{const r=await MH.db.m('VlCreateVolunteer',{...vars,waiverAt:null});id=r.vlVolunteer_insert.id}
   for(const tid of f.tm.filter(x=>!old.includes(x)))await MH.db.m('VlAddTeamMember',{teamId:tid,volunteerId:id});
   for(const tid of old.filter(x=>!f.tm.includes(x)))await MH.db.m('VlRemoveTeamMember',{teamId:tid,volunteerId:id})});
  if(ok){closeOwn(k);if(!d.id){st.tab='people';st.pq='';st.pf='all'}snack(t(d.id?'vl_saved':'vl_vol_added',{n:nm}))}},
 vl_clr:d=>{const v=vol(d.id);st.f={cls:v.cl.s==='hidden'?'none':v.cl.s,exp:v.cl.exp?iso(v.cl.exp):'',at:v.cl.at?iso(v.cl.at):iso(new Date())};clrDlg(d.id)},
 vl_clrok:async(d,el)=>{const f=st.f,e={};let exp=null,at=null;
  if(f.cls==='cleared'){exp=pISO(f.exp);if(!exp)e.exp=t('vl_e_date');else if(exp<=today())e.exp=t('vl_e_future')}
  if(f.cls==='pending'){at=pISO(f.at);if(!at)e.at=t('vl_e_date');else if(at>today())e.at=t('vl_e_past')}
  if(Object.keys(e).length)return clrDlg(d.id,e);
  await run('VlSetClearance',{volunteerId:d.id,status:f.cls,expiresOn:exp?iso(exp):null,submittedOn:at?iso(at):null},el,t('vl_cl_saved',{n:vn(vol(d.id))}),'verified_user',1)},
 vl_gc:d=>gcDlg(d.id),
 vl_gcok:async(d,el)=>{const k=own();const r=await runR('VlRecordGuardianConsent',{volunteerId:d.id},el,t('vl_gc_saved'),'family_restroom');if(r&&k())volDlg(d.id)},
 vl_trrec:d=>{const v=vol(d.v),r=v.tr[d.k];const k=trn(d.k);st.f={tk:d.k,tdone:r?iso(r.done):iso(new Date()),texp:r&&r.exp?iso(r.exp):(k&&k.months?iso(addMonths(new Date(),k.months)):'')};trRecDlg(d.v)},
 vl_trok:async(d,el)=>{const f=st.f,e={};const k=trn(f.tk),done=pISO(f.tdone);let exp=f.texp?pISO(f.texp):null;
  if(!k)e.tk=t('vl_e_course');if(!done)e.tdone=t('vl_e_date');else if(done>today())e.tdone=t('vl_e_past');
  if(done&&k&&k.months&&!f.texp)exp=addMonths(done,k.months);if(f.texp&&!exp)e.texp=t('vl_e_date');else if(exp&&done&&exp<=done)e.texp=t('vl_e_after_done');
  if(Object.keys(e).length)return trRecDlg(d.v,e);
  const mine=own();const r=await runR('VlRecordTraining',{volunteerId:d.v,trainingId:k.id,completedOn:iso(done),expiresOn:exp?iso(exp):null},el,t('vl_tr_saved',{n:k.name}),'school');if(r&&mine())volDlg(d.v)},
 vl_trdel:async(d,el)=>{const k=own();const r=await runR('VlRemoveTrainingRecord',{volunteerId:d.v,trainingId:d.k},el,t('vl_removed'),'delete');if(r&&k())volDlg(d.v)},
 vl_team:d=>{st.f={tmv:''};teamDlg(d.id)},
 vl_tmrm:async(d,el)=>{if(await run('VlRemoveTeamMember',{teamId:d.t,volunteerId:d.v},el,t('vl_removed'),'person_remove'))after()},
 vl_tmlead:async(d,el)=>{if(await run('VlSetTeamLead',{teamId:d.t,volunteerId:d.v},el,t('vl_lead_set',{n:vn(vol(d.v))}),'star'))after()},
 vl_tmadd:async(d,el)=>{const v=vol(st.f.tmv);if(!v)return snack(t('vl_e_pick_vol'),'error');st.f.tmv='';if(await run('VlAddTeamMember',{teamId:d.t,volunteerId:v.id},el,t('vl_added_x',{n:vn(v)}),'person_add'))after()},
 vl_newteam:()=>{st.f={tn:'',tg:'',ti:'groups',tl:''};newTeamDlg()},
 vl_teamok:async(d,el)=>{const f=st.f;const n=String(f.tn||'').trim();if(n.length<3)return newTeamDlg({tn:t('vl_e_team')});if(M.teams.some(x=>x.name.toLowerCase()===n.toLowerCase()))return newTeamDlg({tn:t('vl_e_team_dup')});
  const k=own();const ok=await busy(el,async()=>{const r=await MH.db.m('VlCreateTeam',{name:n,icon:f.ti||'groups',gender:f.tg||''});const id=r.vlTeam_insert.id;
   if(f.tl){await MH.db.m('VlAddTeamMember',{teamId:id,volunteerId:f.tl});await MH.db.m('VlSetTeamLead',{teamId:id,volunteerId:f.tl})}});
  if(ok){closeOwn(k);st.tab='teams';snack(t('vl_team_added',{n}),'group_add')}},
 vl_hseg:d=>{st.hseg=d.v;render()},
 vl_appr:async(d,el)=>{const h=M.hours.find(x=>x.id===d.id);const b=totalH(h.v);if(await run('VlReviewHours',{id:d.id,status:'approved'},el,t('vl_appr_ok',{n:vn(vol(h.v)),h:fmtH(h.h)})))setTimeout(()=>{sync();milestone(h.v,b)},1200)},
 vl_rej:async(d,el)=>{await run('VlReviewHours',{id:d.id,status:'rejected'},el,t('vl_rej_ok'),'block')},
 vl_apprall:async(d,el)=>{const p=pend();await run('VlApproveAllHours',{},el,t('vl_appr_all_ok',{n:p.length}),'done_all')},
 vl_log:()=>{st.f={lv:'',lo:LAST.lo&&opp(LAST.lo)?LAST.lo:'',ld:LAST.ld||iso(new Date()),lh:'',ln:''};logDlg()},
 vl_logok:async(d,el)=>{const f=st.f,e={};const v=vol(f.lv),dt=pISO(f.ld),h=parseFloat(f.lh);
  if(!v)e.lv=t('vl_e_pick_vol');if(!dt)e.ld=t('vl_e_date');else if(dt>today())e.ld=t('vl_e_past');if(!(h>=.5&&h<=16))e.lh=t('vl_e_hrs');
  if(Object.keys(e).length)return logDlg(e);const n=String(f.ln||'').trim().slice(0,500)||null;const hh=Math.round(h*2)/2;
  const vars={volunteerId:v.id,workedAt:atNoon(dt),hours:hh,note:n};
  LAST.lo=f.lo||'';LAST.ld=f.ld;
  const r=f.lo?await run('VlLogOppHours',{...vars,oppId:f.lo},el,t('vl_logged',{n:vn(v),h:fmtH(hh)}),'more_time',1):await run('VlLogHours',vars,el,t('vl_logged',{n:vn(v),h:fmtH(hh)}),'more_time',1);
  if(r){st.tab='hours';st.hseg='approved';render()}},
 vl_myhours:d=>{st.f={ld:iso(new Date()),lh:'',ln:''};myHoursDlg(d.v)},
 vl_myhok:async(d,el)=>{const f=st.f,e={};const dt=pISO(f.ld),h=parseFloat(f.lh),n=String(f.ln||'').trim();
  if(!dt)e.ld=t('vl_e_date');else if(dt>today())e.ld=t('vl_e_past');else if(dt<new Date(+today()-365*DAYMS))e.ld=t('vl_e_year');if(!(h>=.5&&h<=16))e.lh=t('vl_e_hrs');if(n.length<3)e.ln=t('vl_e_what');else if(n.length>500)e.ln=t('vl_e_msg_long');
  if(Object.keys(e).length)return myHoursDlg(d.v,e);const hh=Math.round(h*2)/2;
  await run('VlReportMyHours',{volunteerId:d.v,workedAt:atNoon(dt),hours:hh,note:n},el,t('vl_myh_ok',{h:fmtH(hh)}),'more_time',1)},
 vl_rseg:d=>{st.rseg=d.v;render()},
 vl_rp:d=>{st.rp=d.v;render()},
 vl_thank:async(d,el)=>{const v=vol(d.v);await run('VlRecognize',{volunteerId:d.v,milestone:+d.m,note:null},el,t('vl_thanked_x',{n:vn(v),m:d.m}),'favorite')},
 vl_csv:()=>{const m=hoursMatrix();const q=x=>'"'+String(x).replace(/"/g,'""')+'"';const lines=[[t('vl_team'),...m.months.map(fMonY),t('vl_total_c')].map(q).join(','),...m.list.map(r=>[q(r.name),...r.c.map(fmtH),fmtH(r.tot)].join(','))];
  const b=new Blob(['﻿'+lines.join('\r\n')],{type:'text/csv;charset=utf-8'});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=`volunteer-hours-${iso(new Date())}.csv`;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)},
 vl_newopp:()=>oppWizard().open(),
 vl_oppedit:d=>{const o=opp(d.id);st.f={on:o.name,oloc:o.loc,otm:o.team,og:o.g,omin:o.min?String(o.min):'',otr:o.trn,kids:o.roles.some(r=>r.kids),wv:o.waiver};oppEditDlg(d.id)},
 vl_oppsave:async(d,el)=>{const o=opp(d.id),f=st.f,e={};const{n,min}=oppVars(f,e);if(Object.keys(e).length)return oppEditDlg(d.id,e);
  const k=own();const ok=await busy(el,async()=>{await MH.db.m('VlUpdateOpp',{id:o.id,name:n,location:String(f.oloc||'').trim()||null,waiver:!!f.wv,gender:f.og||'',minAge:min});
   if((f.otm||'')!==o.team)await MH.db.m(f.otm?'VlSetOppTeam':'VlClearOppTeam',f.otm?{oppId:o.id,teamId:f.otm}:{oppId:o.id});
   if((f.otr||'')!==o.trn)await MH.db.m(f.otr?'VlSetOppTraining':'VlClearOppTraining',f.otr?{oppId:o.id,trainingId:f.otr}:{oppId:o.id});
   if(!!f.kids!==o.roles.some(r=>r.kids))await MH.db.m('VlSetOppKids',{oppId:o.id,kids:!!f.kids})});
  if(ok){closeOwn(k);snack(t('vl_saved'))}},
 vl_opparch:async(d,el)=>{const o=opp(d.id);const r=await run('VlArchiveOpp',{id:d.id,archived:!o.arch},el,t(o.arch?'vl_unarchived':'vl_archived_ok',{n:o.name}),'archive',1);if(r){if(!o.arch){st.page='main';st.tab='opps';render()}}},
 vl_shedit:d=>{const s=shift(d.id);st.f={sc:'one',sd:iso(s.s),ss:hhmm(s.s),se:hhmm(s.e),sn:String(s.need)};shiftDlg(d.id)},
 vl_shok:async(d,el)=>{const s=shift(d.id),f=st.f,e={};const ser=f.sc==='fwd';const day=ser?s.s:pISO(f.sd),a=hm(f.ss),b=hm(f.se),n=parseInt(f.sn,10);
  if(!day)e.sd=t('vl_e_date');else if(!ser&&day<today())e.sd=t('vl_e_future_or');if(!a)e.ss=t('vl_e_time');if(!b)e.se=t('vl_e_time');else if(a&&b[0]*60+b[1]<=a[0]*60+a[1])e.se=t('vl_e_end');if(!(n>=1&&n<=99))e.sn=t('vl_e_spots');
  if(Object.keys(e).length)return shiftDlg(d.id,e);
  const k=own();const ok=await busy(el,async()=>{if(!ser)return MH.db.m('VlUpdateShift',{id:s.id,startsAt:at(day,a),endsAt:at(day,b),need:n});
   const list=M.shifts.filter(x=>x.o===s.o&&x.r===s.r&&!x.cx&&x.s>=s.s);const timeSame=hhmm(s.s)===f.ss&&hhmm(s.e)===f.se;
   if(timeSame)return MH.db.m('VlSetSeriesNeed',{oppId:s.o,roleId:s.r,from:s.s.toISOString(),need:n});
   for(const x of list)await MH.db.m('VlUpdateShift',{id:x.id,startsAt:at(x.s,a),endsAt:at(x.s,b),need:n})});
  if(ok){closeOwn(k);snack(t(ser?'vl_series_saved':'vl_saved'),'edit_calendar')}},
 vl_shcx:d=>{const s=shift(d.id);const ser=st.f.sc==='fwd';const n=ser?M.shifts.filter(x=>x.o===s.o&&x.r===s.r&&!x.cx&&x.s>=s.s).length:1;const p=M.shifts.filter(x=>x.o===s.o&&x.r===s.r&&!x.cx&&x.s>=s.s&&(ser||x.id===s.id)).reduce((a,x)=>a+x.su.length,0);
  confirmDlg(t(ser?'vl_cx_series_q':'vl_cx_q',{n}),t('vl_cx_body',{p}),t(ser?'vl_cancel_these':'vl_cancel_date'),'vl_shcxok',{id:d.id,ser:ser?'1':''})},
 vl_shcxok:async(d,el)=>{const s=shift(d.id);d.ser?await run('VlCancelSeries',{oppId:s.o,roleId:s.r,from:s.s.toISOString()},el,t('vl_cx_done'),'event_busy',1):await run('VlCancelShift',{id:s.id,cancelled:true},el,t('vl_cx_done'),'event_busy',1)},
 vl_shrestore:async(d,el)=>{await run('VlCancelShift',{id:d.id,cancelled:false},el,t('vl_restored'),'event_available')},
 vl_addd:d=>{const o=opp(d.id);const last=M.shifts.filter(x=>x.o===o.id).sort((a,b)=>b.s-a.s)[0];const nx=last?new Date(last.s.getFullYear(),last.s.getMonth(),last.s.getDate()+7):new Date(Date.now()+7*DAYMS);
  st.f={ar:'*',ad:iso(nx<today()?new Date(Date.now()+DAYMS):nx),aw:o.rec?'4':'1',as:last?hhmm(last.s):'10:00',ae:last?hhmm(last.e):'13:00',an:String(last?last.need:4)};addDatesDlg(d.id)},
 vl_adddok:async(d,el)=>{const o=opp(d.id),f=st.f,e={};const day=pISO(f.ad),a=hm(f.as),b=hm(f.ae),w=parseInt(f.aw,10),n=parseInt(f.an,10);
  if(!day)e.ad=t('vl_e_date');else if(day<today())e.ad=t('vl_e_future_or');if(!(w>=1&&w<=12))e.aw=t('vl_e_weeks1');if(!a)e.as=t('vl_e_time');if(!b)e.ae=t('vl_e_time');else if(a&&b[0]*60+b[1]<=a[0]*60+a[1])e.ae=t('vl_e_end');if(!(n>=1&&n<=99))e.an=t('vl_e_spots');
  if(!o.roles.length)e.ar=t('vl_e_role');if(Object.keys(e).length)return addDatesDlg(d.id,e);
  const roles=f.ar==='*'?o.roles:o.roles.filter(r=>r.id===f.ar);let c=0;
  const k=own();const ok=await busy(el,async()=>{for(const r of roles)for(let k=0;k<w;k++){const x=new Date(day.getFullYear(),day.getMonth(),day.getDate()+k*7);await MH.db.m('VlAddShift',{oppId:o.id,roleId:r.id,startsAt:at(x,a),endsAt:at(x,b),need:n});c++}});
  if(ok){closeOwn(k);snack(t('vl_dates_added',{n:c}),'event_available')}},
 vl_letter:d=>{const n=new Date();st.f={lf:iso(new Date(n.getFullYear(),0,1)),lt:iso(n),lp:t('vl_purpose_def')};letterDlg(d.id)},
 vl_letterok:async(d,el)=>{const f=st.f,e={};const a=pISO(f.lf),b=pISO(f.lt),p=String(f.lp||'').trim();
  if(!a)e.lf=t('vl_e_date');if(!b)e.lt=t('vl_e_date');else if(b>today())e.lt=t('vl_e_past');else if(a&&a>b)e.lt=t('vl_e_range');if(p.length<3)e.lp=t('vl_e_purpose');
  if(Object.keys(e).length)return letterDlg(d.id,e);const r0=lettersFor(d.id,a,b);
  const k=own();const r=await run('VlIssueLetter',{volunteerId:d.id,fromDate:iso(a),toDate:iso(b),hours:Math.round(r0.total*100)/100,purpose:p.slice(0,200)},el,t('vl_letter_saved'),'description');
  if(r&&k())letterView(d.id,{id:r.vlLetter_insert&&r.vlLetter_insert.id,from:a,to:b,purpose:p})},
 vl_print:()=>{document.body.classList.add('vl_printing');const off=()=>{document.body.classList.remove('vl_printing');removeEventListener('afterprint',off)};addEventListener('afterprint',off);try{window.print()}catch(e){off()}},
 vl_cfg:()=>{const c=M.cfg;st.f={cy:c.youth,cm:MILES.join(', '),csn:c.signer,cst:c.title};cfgDlg()},
 vl_cfgok:async(d,el)=>{const f=st.f,e={};const ms0=String(f.cm||'').split(/[\s,،]+/).filter(Boolean).map(Number);const mls=[...new Set(ms0)].sort((a,b)=>a-b);
  if(!mls.length||mls.length>8||mls.some(x=>!Number.isInteger(x)||x<1||x>10000))e.cm=t('vl_e_miles');if(Object.keys(e).length)return cfgDlg(e);
  await run('VlSaveConfig',{youthRules:!!f.cy,milestones:mls,signerName:String(f.csn||'').trim().slice(0,100)||null,signerTitle:String(f.cst||'').trim().slice(0,100)||null},el,t('vl_cfg_saved'),'settings',1)},
 vl_cfgback:()=>{st.f=st.cfgF||st.f;cfgDlg()},
 vl_tredit:d=>{st.cfgF={...st.f};const k=d.id?trn(d.id):null;st.f={kn:k?k.name:'',km:k&&k.months?String(k.months):'',kk:k?k.kids:false};courseDlg(d.id||'')},
 vl_courseok:async(d,el)=>{const f=st.f,e={};const n=String(f.kn||'').trim();const m=String(f.km||'').trim();let mo=null;
  if(n.length<3)e.kn=t('vl_e_course_n');else if(M.trs.some(k=>k.id!==d.id&&k.name.toLowerCase()===n.toLowerCase()))e.kn=t('vl_e_course_dup');if(m){mo=parseInt(m,10);if(!(mo>=1&&mo<=120))e.km=t('vl_e_months')}
  if(Object.keys(e).length)return courseDlg(d.id,e);
  const k=own();const r=await runR(d.id?'VlUpdateTraining':'VlCreateTraining',{...(d.id?{id:d.id}:{}),name:n,validMonths:mo,kids:!!f.kk},el,t('vl_course_saved',{n}),'school');if(r&&k()){st.f=st.cfgF||st.f;cfgDlg()}},
 vl_kstart:()=>{st.f={kc:''};kStartDlg()},
 vl_kgo:()=>{const c=String(st.f.kc||'').trim();if(!/^\d{4}$/.test(c))return kStartDlg({kc:t('vl_e_kcode')});st.kcode=c;st.kmsg='';closeDlg();kioskOn()},
 vl_kexit:()=>{st.f={kx:''};kExitDlg()},
 vl_kexitok:()=>{if(String(st.f.kx||'').trim()!==st.kcode)return kExitDlg({kx:t('vl_e_kx')});closeDlg();kioskOff();render()},
 vl_kci:async(d,el)=>{const s=shift(d.sh),v=vol(d.v);if(!s||!v||blocks(v,s).length)return;if(await run('VlCheckIn',{id:d.id},el,'','how_to_reg')){st.kq='';st.kmsg=t('vl_k_in',{n:kName(v).split(' ')[0]});const i=document.getElementById('vl_kq');if(i){i.value='';i.focus()}kioskPaint();kioskIdle()}},
 vl_kco:async(d,el)=>{const s=shift(d.sh),v=vol(d.v);const x=s&&s.su.find(y=>y.id===d.id);const h=workedH(s,x);if(await run('VlCheckOut',{id:d.id,volunteerId:d.v,oppId:s.o,hours:h},el,'','logout')){st.kq='';st.kmsg=t('vl_k_out',{n:kName(v).split(' ')[0],h:fmtH(h)});const i=document.getElementById('vl_kq');if(i){i.value='';i.focus()}kioskPaint();kioskIdle()}}
};

/* ---------- i18n ---------- */
const W={mod_volunteers:['Volunteers','المتطوعون'],mod_volunteers_d:['Opportunities, sign-ups, check-in, hours and clearances','الفرص والتسجيل والحضور والساعات والتصاريح الأمنية'],
vl_wz_what:['What and where','الفرصة ومكانها'],vl_wz_what_s:['Use a name people will recognize on the sign-up sheet.','اختر اسمًا يعرفه الناس في قائمة التسجيل.'],
vl_wz_loc_h:['For example: Main hall or North parking lot','مثال: القاعة الرئيسية أو الموقف الشمالي'],vl_wz_team_h:['Its members are suggested first when you fill open spots.','يُقترح أعضاؤه أولًا عند ملء الأماكن الشاغرة.'],
vl_wz_roles_s:['Each role is its own slot on the sign-up sheet, with the number of people it needs.','لكل دور خانته في قائمة التسجيل مع عدد الأشخاص الذين يحتاجهم.'],vl_wz_add_role:['Add another role','إضافة دور آخر'],
vl_wz_e_rname:['Name this role, or clear its spots','سمِّ هذا الدور أو امسح عدد أماكنه'],vl_wz_e_rdup:['Give each role a different name','أعطِ كل دور اسمًا مختلفًا'],vl_wz_spots_n:['{n} spots','الأماكن: {n}'],
vl_wz_when:['Schedule','الجدول'],vl_wz_when_s:['A weekly opportunity gets one shift per role on the same weekday.','الفرصة الأسبوعية تحصل على مناوبة لكل دور في اليوم نفسه من كل أسبوع.'],vl_wz_repeat:['How often','التكرار'],
vl_wz_weeks_h:['You can add more dates later','يمكنك إضافة مواعيد أخرى لاحقًا'],vl_wz_dates:['Dates','التواريخ'],vl_wz_time:['Time','الوقت'],
vl_wz_who_s:['These rules are checked at sign-up and again at check-in.','تُطبَّق هذه الشروط عند التسجيل ومرة أخرى عند تسجيل الحضور.'],vl_wz_who_l:['Open to','متاحة لـ'],vl_yes:['Yes','نعم'],vl_no:['No','لا'],
vl_wz_creates:['Shifts to create: {n} ({r} roles × {d} dates)','المناوبات التي ستُنشأ: {n} (الأدوار: {r} × التواريخ: {d})'],
vl_wz_add:['Save volunteer','حفظ المتطوع'],vl_wz_profile:['Profile','الملف الشخصي'],vl_wz_profile_s:['Contact details are visible only to coordinators with Edit access.','لا يرى بيانات التواصل إلا المنسقون الذين لديهم صلاحية التعديل.'],vl_wz_unsaid:['Not set','غير محدد'],
vl_wz_ec_s:['Who to call if something happens during a shift.','من نتصل به إذا حدث شيء أثناء المناوبة.'],vl_wz_minor_h:['This volunteer is under 18. Add a parent or guardian with a phone or email.','هذا المتطوع دون 18 عامًا. أضف أحد الوالدين أو ولي الأمر مع هاتف أو بريد إلكتروني.'],
vl_wz_match:['Skills and availability','المهارات والأوقات المتاحة'],vl_wz_match_s:['Optional. Used to suggest the right people when you fill open spots.','اختياري. يساعد على اقتراح الأشخاص المناسبين عند ملء الأماكن الشاغرة.'],
vl_wz_checks:['Checks and training','الفحص والتدريب'],vl_wz_checks_s:['Record what is already done. You can update it later from the profile.','سجّل ما أُنجز فقط، ويمكنك تحديثه لاحقًا من الملف الشخصي.'],
vl_wz_waiver:['Signed waiver received','استُلم الإقرار موقّعًا'],vl_wz_waiver_h:['Turn on if they signed the masjid’s waiver on paper or online.','فعّله إذا وقّع إقرار المسجد ورقيًا أو إلكترونيًا.'],
vl_wz_trained:['Training completed','التدريب المكتمل'],vl_wz_trained_h:['Choose the courses they have finished.','اختر الدورات التي أكملها.'],
vl_wz_files_h:['After saving, attach the clearance letter, waiver or consent form on the profile. Upload the file only; never type ID numbers.','بعد الحفظ، أرفق خطاب التصريح أو الإقرار أو نموذج الموافقة في الملف الشخصي. ارفع الملف فقط، ولا تكتب أرقام الهوية أبدًا.'],
vl_rq_all:['Accept all ({n})','قبول الكل ({n})'],vl_rq_all_ok:['Accepted. On shifts: {n} · On waitlists: {w}','تم القبول. في المناوبات: {n} · في قوائم الانتظار: {w}'],
vl_opp_docs:['Flyers and forms','الإعلانات والنماذج'],vl_vol_docs:['Documents','المستندات'],
vl_ob_vol:['Add your first volunteer','أضف أول متطوع'],vl_ob_vol_s:['A short guided form: profile, emergency contact, checks.','نموذج قصير موجَّه: الملف الشخصي وجهة الطوارئ والفحص.'],
vl_ob_team:['Create a team','أنشئ فريقًا'],vl_ob_team_s:['Group regulars, like the parking crew, under a team lead.','اجمع المتطوعين الدائمين، مثل فريق المواقف، تحت قائد فريق.'],
vl_ob_opp:['Post an opportunity','انشر فرصة تطوع'],vl_ob_opp_s:['Roles, dates and rules in a few steps.','الأدوار والمواعيد والشروط في خطوات قليلة.'],
vl_ob_safe:['Set training and safety rules','اضبط التدريب وقواعد السلامة'],vl_ob_safe_s:['Add courses such as youth protection, and turn on youth rules if you serve children.','أضف دورات مثل حماية الأطفال، وفعّل قواعد الشباب إذا كنتم تخدمون الأطفال.'],
vl_ob_ci:['Check volunteers in on the day','سجّل حضور المتطوعين يوم المناوبة'],vl_ob_ci_s:['Use Check-in or the kiosk; hours go to approval on their own.','استخدم تسجيل الحضور أو وضع الكشك، وتُرسل الساعات للاعتماد تلقائيًا.'],
vl_tab_opps:['Opportunities','الفرص'],vl_tab_mine:['My shifts','مناوباتي'],vl_tab_ci:['Check-in','تسجيل الحضور'],vl_tab_teams:['Teams','الفرق'],vl_tab_hours:['Hours','الساعات'],vl_tab_rec:['Recognition','التقدير'],
vl_t_active:['Volunteers','متطوعون'],vl_t_hours:['Hours this month','ساعات هذا الشهر'],vl_t_open:['Open spots this week','أماكن شاغرة هذا الأسبوع'],
vl_c_all:['All','الكل'],vl_c_week:['This week','هذا الأسبوع'],vl_c_rec:['Recurring','متكررة'],vl_c_one:['One-time','لمرة واحدة'],vl_c_need:['Needs volunteers','تحتاج متطوعين'],
vl_none:['Nothing here yet','لا يوجد شيء هنا بعد'],vl_next:['next','التالي'],vl_past:['No upcoming dates','لا مواعيد قادمة'],vl_recurring:['Recurring','متكررة'],vl_needs_check:['Background check required','يتطلب فحصًا أمنيًا'],
vl_filled_of:['{a} of {b} spots filled','المشغول {a} من {b}'],vl_full:['Full','مكتمل'],vl_urgent:['Urgent · {n} open','عاجل · شاغر: {n}'],vl_open_n:['{n} open spots','أماكن شاغرة: {n}'],vl_left_n:['{n} left','المتبقي: {n}'],
vl_when:['When','الموعد'],vl_where:['Location','المكان'],vl_team:['Team','الفريق'],vl_waiver_req:['Waiver required','يتطلب إقرارًا'],vl_m_signup:['Sign up','التسجيل'],vl_m_manage:['Manage','الإدارة'],
vl_pick_help:['Choose one or more slots, then continue.','اختر مكانًا أو أكثر ثم تابع.'],vl_manage_help:['See who is coming, fill gaps and send reminders.','اطّلع على الحضور واملأ الشواغر وأرسل التذكيرات.'],
vl_sel_n:['{n} selected','المختار: {n}'],vl_clear:['Clear','مسح'],vl_continue:['Continue','متابعة'],vl_youre_in:["You're signed up",'أنت مسجّل'],vl_selected:['Selected','مختار'],
vl_roster:['Who is coming','قائمة الحضور'],vl_fill:['Fill open spots','ملء الأماكن الشاغرة'],vl_remind:['Send reminder','إرسال تذكير'],
vl_viewing_as:['Your volunteer profile','ملف التطوع الخاص بك'],vl_me_hours:['{m} hours this month · {t} total','{m} ساعة هذا الشهر · {t} إجمالًا'],vl_to_mile:['{n} hours to your {m}-hour milestone','{n} ساعة حتى تبلغ إنجاز {m} ساعة'],
vl_upcoming:['Upcoming shifts','المناوبات القادمة'],vl_cl_needed:['Background check needed','يلزم فحص أمني'],vl_cancel_shift:['Cancel shift','إلغاء المناوبة'],vl_no_mine:['You have no upcoming shifts','ليست لديك مناوبات قادمة'],vl_find:['Find a shift','ابحث عن مناوبة'],
vl_today:['Today','اليوم'],vl_find_name:['Type a name','اكتب الاسم'],vl_no_today:['No shifts today','لا مناوبات اليوم'],
vl_in_of:['{a} of {b} checked in','الحاضرون {a} من {b}'],vl_ns_all:['Mark rest as no-show','تسجيل الباقين كغائبين'],vl_no_match:['No matches','لا نتائج مطابقة'],vl_checkin:['Check in','تسجيل الحضور'],vl_checkout:['Check out','تسجيل الانصراف'],
vl_noshow:['No-show','لم يحضر'],vl_done_h:['Done · {h} h','انتهى · {h} س'],vl_undo:['Undo','تراجع'],vl_in_at:['Checked in at {t}','حضر الساعة {t}'],vl_signed:['Signed up','مسجّل'],
vl_search_vol:['Search name, email or skill','ابحث بالاسم أو البريد أو المهارة'],vl_pf_all:['All','الكل'],vl_pf_kids:['Cleared for children','مصرّح للعمل مع الأطفال'],vl_pf_exp:['Check expiring','فحص قارب الانتهاء'],vl_pf_b:['Brothers','الإخوة'],vl_pf_s:['Sisters','الأخوات'],
vl_no_team:['No team yet','لا فريق بعد'],vl_h_n:['{n} h','{n} س'],vl_cl_cleared:['Cleared','مصرّح'],vl_cl_expd:['Expires {d}','ينتهي {d}'],vl_cl_expiring:['Expiring soon','ينتهي قريبًا'],vl_cl_expired:['Check expired','انتهى الفحص'],vl_cl_pending:['Check pending','الفحص قيد المراجعة'],vl_cl_none:['No check','بلا فحص'],
vl_members_n:['{n} members','الأعضاء: {n}'],vl_lead_x:['Lead: {n}','المسؤول: {n}'],vl_brothers:['Brothers','الإخوة'],vl_sisters:['Sisters','الأخوات'],vl_team_open:['{n} open spots in upcoming shifts','أماكن شاغرة في المناوبات القادمة: {n}'],vl_team_ok:['All upcoming shifts are covered','كل المناوبات القادمة مغطاة'],
vl_reject:['Reject','رفض'],vl_approve:['Approve','اعتماد'],vl_approved:['Approved','معتمد'],vl_hs_pending:['To approve','بانتظار الاعتماد'],vl_hs_approved:['Approved','المعتمدة'],vl_appr_all:['Approve all ({n})','اعتماد الكل ({n})'],
vl_hs_help:['Hours from check-outs and self-reports wait here until a coordinator approves them.','تنتظر هنا الساعات المسجّلة عند الانصراف أو من المتطوعين حتى يعتمدها المنسق.'],vl_ha_help:['Recently approved hours.','الساعات المعتمدة مؤخرًا.'],vl_no_pending:['All caught up','لا شيء معلّق'],
vl_served:['Served this month','شاركوا هذا الشهر'],vl_ms_month:['Milestones this month','إنجازات هذا الشهر'],vl_board:['Leaderboard','لوحة الصدارة'],vl_rs_month:['This month','هذا الشهر'],vl_rs_all:['All time','كل الأوقات'],
vl_miles:['Milestones','الإنجازات'],vl_reached_n:['{n} reached','بلغه: {n}'],vl_near:['Celebrate and encourage','احتفِ وشجّع'],vl_hit_x:['Reached {m} hours this month','بلغ {m} ساعة هذا الشهر'],vl_near_x:['{n} hours from {m}','باقي {n} ساعة على {m}'],vl_thank:['Thank','شكر'],
vl_su_title:['Your details','بياناتك'],vl_su_slots:['{n} slots','الأماكن المختارة: {n}'],vl_name:['Full name','الاسم الكامل'],vl_email:['Email','البريد الإلكتروني'],vl_email_help:['We send your confirmation and reminders here','نرسل التأكيد والتذكيرات إلى هذا البريد'],
vl_phone_opt:['Mobile phone (optional)','الجوال (اختياري)'],vl_phone:['Phone','الهاتف'],vl_kids_warn:['Some of these shifts work with children. You need a current background check before your shift; the coordinator will email you the steps.','بعض هذه المناوبات تتضمن العمل مع الأطفال، ويلزمك فحص أمني ساري المفعول قبل المناوبة، وسيراسلك المنسق بالخطوات.'],
vl_waiver_file:['Your signed waiver is on file.','إقرارك الموقّع محفوظ لدينا.'],vl_waiver_txt:['Volunteer waiver: I will follow the safety instructions of the shift lead, I take part at my own risk, and I agree the masjid may use event photos.','إقرار التطوع: ألتزم بتعليمات السلامة من مسؤول المناوبة، وأشارك على مسؤوليتي، وأوافق على استخدام المسجد لصور الفعالية.'],
vl_waiver_ok:['I have read and accept the waiver','قرأت الإقرار وأوافق عليه'],vl_back:['Back','رجوع'],vl_confirm_su:['Send request','إرسال الطلب'],vl_su_done_t:['Request sent','أُرسل الطلب'],vl_su_done:['Request sent for {n} shifts','أُرسل طلب التسجيل (المناوبات: {n})'],
vl_su_remind:['A coordinator will confirm your place. Thank you for serving the community.','سيؤكد المنسق مكانك. جزاك الله خيرًا على خدمة المجتمع.'],vl_su_skip:['{n} slots filled up before you confirmed.','امتلأت بعض الأماكن قبل تأكيدك (العدد: {n})'],vl_done:['Done','تم'],vl_view_mine:['View my shifts','عرض مناوباتي'],
vl_keep:['Keep it','إبقاء'],vl_cancel_q:['Cancel this shift?','إلغاء هذه المناوبة؟'],vl_cancel_body:['{r} · {d}. The coordinator will be told so they can find someone else.','{r} · {d}. سيُبلَّغ المنسق ليبحث عن بديل.'],vl_cancelled:['Shift cancelled','أُلغيت المناوبة'],
vl_nobody:['Nobody yet','لا أحد بعد'],vl_remove:['Remove','إزالة'],vl_removed:['Removed','تمت الإزالة'],vl_fill_help:['Best matches first','الأنسب أولًا'],vl_on_team:['On this team','في هذا الفريق'],vl_avail_day:['Available that day','متاح في ذلك اليوم'],vl_invite:['Invite','دعوة'],vl_assign:['Assign','تعيين'],
vl_rem_to:['Goes to {n} volunteers','عدد المستلمين: {n}'],vl_ch_email:['Email','البريد'],vl_ch_sms:['Text message','رسالة نصية'],vl_send_by:['Send by','الإرسال عبر'],vl_message:['Message','الرسالة'],vl_send:['Send','إرسال'],vl_cancel:['Cancel','إلغاء'],
vl_rem_tpl:['Assalamu alaikum! Reminder: you are signed up for {r} ({o}) on {d} at {t}. If you cannot come, please cancel in My shifts. JazakAllahu khayran.','السلام عليكم! تذكير: أنت مسجّل في {r} ({o}) يوم {d} الساعة {t}. إن تعذّر حضورك فألغِ من «مناوباتي». جزاك الله خيرًا.'],
vl_brother:['Brother','أخ'],vl_sister:['Sister','أخت'],vl_avail:['Availability','الأيام المتاحة'],vl_skills:['Skills','المهارات'],vl_interests:['Interests','الاهتمامات'],vl_teams:['Teams','الفرق'],vl_ec:['Emergency contact','جهة اتصال للطوارئ'],
vl_clearance:['Background check','الفحص الأمني'],vl_exp_on:['valid until {d}','ساري حتى {d}'],vl_sub_on:['submitted {d}','قُدّم في {d}'],vl_waiver:['Waiver','الإقرار'],vl_waiver_yes:['Signed','موقّع'],vl_waiver_no:['Not signed yet','لم يُوقّع بعد'],vl_total:['Total hours','إجمالي الساعات'],vl_mile:['Latest milestone','آخر إنجاز'],
vl_upd_cl:['Update background check','تحديث الفحص الأمني'],vl_edit:['Edit','تعديل'],vl_edit_vol:['Edit volunteer','تعديل المتطوع'],vl_add_vol:['Add volunteer','إضافة متطوع'],vl_ec_name:['Contact name','اسم جهة الاتصال'],vl_rel:['Relationship','صلة القرابة'],vl_save:['Save','حفظ'],
vl_rel_spouse:['Spouse','الزوج/الزوجة'],vl_rel_parent:['Parent','أحد الوالدين'],vl_rel_sibling:['Sibling','أخ/أخت'],vl_rel_child:['Child','ابن/ابنة'],vl_rel_friend:['Friend','صديق'],
vl_cl_info:['Required for anyone who works with children (Sunday school, youth, kids’ zone). A check is valid for 2 years.','مطلوب لكل من يعمل مع الأطفال (مدرسة الأحد والشباب وركن الأطفال)، ويسري الفحص لمدة سنتين.'],vl_status:['Status','الحالة'],vl_exp_date:['Valid until','ساري حتى'],vl_exp_help:['Date printed on the clearance letter','التاريخ المطبوع على خطاب التصريح'],vl_sub_date:['Submitted on','تاريخ التقديم'],
vl_lead:['Lead','المسؤول'],vl_add_member:['Add a member','إضافة عضو'],vl_choose:['Choose…','اختر…'],vl_add:['Add','إضافة'],vl_msg_team:['Message team','مراسلة الفريق'],vl_new_team:['New team','فريق جديد'],vl_team_name:['Team name','اسم الفريق'],vl_team_name_h:['For example: Janazah parking team','مثال: فريق مواقف الجنازة'],
vl_everyone:['Everyone','الجميع'],vl_icon:['Icon','الأيقونة'],vl_none_yet:['None for now','لا شيء الآن'],vl_create:['Create','إنشاء'],vl_log:['Log hours','تسجيل ساعات'],vl_volunteer:['Volunteer','المتطوع'],vl_opportunity:['Opportunity','الفرصة'],vl_date:['Date','التاريخ'],vl_hours:['Hours','الساعات'],
vl_hours_h:['0.5 to 16','من 0.5 إلى 16'],vl_notes_opt:['What did they do? (optional)','ماذا أنجز؟ (اختياري)'],vl_walkup:['Add walk-up','إضافة متطوع حاضر'],vl_walk_help:['For someone who came without signing up. They are checked in right away.','لمن حضر دون تسجيل مسبق، ويُسجّل حضوره فورًا.'],vl_shift:['Shift','المناوبة'],
vl_new_opp:['New opportunity','فرصة جديدة'],vl_opp_name:['Opportunity name','اسم الفرصة'],vl_opp_name_h:['For example: Eid prayer parking','مثال: مواقف صلاة العيد'],vl_one:['One-time','لمرة واحدة'],vl_weekly:['Repeats weekly','أسبوعية'],vl_first_date:['First date','أول موعد'],vl_weeks:['Number of weeks','عدد الأسابيع'],
vl_start:['Start time','وقت البدء'],vl_end:['End time','وقت الانتهاء'],vl_roles:['Roles','الأدوار'],vl_roles_h:['Each role gets its own slots. Role 1 is required.','لكل دور أماكنه الخاصة، والدور الأول مطلوب.'],vl_role_n:['Role {n}','الدور {n}'],vl_spots:['Spots','الأماكن'],
vl_kids_sw:['Works with children','العمل مع الأطفال'],vl_kids_sw_h:['Only volunteers with a valid background check can check in','لا يسجّل الحضور إلا من لديه فحص أمني ساري'],vl_waiver_sw:['Ask for waiver at sign-up','طلب الإقرار عند التسجيل'],vl_waiver_sw_h:['Volunteers accept it once; it stays on file','يوافق المتطوع مرة واحدة ويُحفظ'],vl_publish:['Publish','نشر'],
vl_e_name:['Enter a full name (at least 2 letters)','أدخل الاسم الكامل (حرفان على الأقل)'],vl_e_email:['Enter an email like name@example.com','أدخل بريدًا مثل name@example.com'],vl_e_phone:['Enter a 10-digit phone number, or leave it empty','أدخل رقمًا من 10 خانات أو اتركه فارغًا'],vl_e_waiver:['Please accept the waiver to continue','يُرجى الموافقة على الإقرار للمتابعة'],
vl_e_dup:['Another volunteer already uses this email','هذا البريد مستخدم لمتطوع آخر'],vl_e_ecn:['Add who we should call in an emergency','أضف من نتصل به في حالات الطوارئ'],vl_e_ecp:['Enter a 10-digit phone number','أدخل رقمًا من 10 خانات'],vl_e_date:['Pick a date','اختر تاريخًا'],vl_e_future:['Pick a date after today','اختر تاريخًا بعد اليوم'],vl_e_future_or:['Pick today or a later date','اختر اليوم أو تاريخًا لاحقًا'],
vl_e_past:['Pick today or an earlier date','اختر اليوم أو تاريخًا سابقًا'],vl_e_pick_vol:['Choose a volunteer','اختر متطوعًا'],vl_e_pick_shift:['Choose a shift','اختر مناوبة'],vl_e_kids:['This shift works with children and this volunteer has no valid background check','هذه المناوبة مع الأطفال وليس لدى المتطوع فحص أمني ساري'],vl_e_already:['Already checked in for this shift','سجّل حضوره لهذه المناوبة مسبقًا'],
vl_e_channel:['Choose at least one way to send','اختر وسيلة إرسال واحدة على الأقل'],vl_e_msg:['Write a short message','اكتب رسالة قصيرة'],vl_e_team:['Enter a team name (at least 3 letters)','أدخل اسم الفريق (3 أحرف على الأقل)'],vl_e_team_dup:['A team with this name already exists','يوجد فريق بهذا الاسم'],vl_e_hrs:['Enter hours between 0.5 and 16','أدخل ساعات بين 0.5 و16'],
vl_e_opp:['Enter a name (at least 3 letters)','أدخل اسمًا (3 أحرف على الأقل)'],vl_e_time:['Pick a time','اختر وقتًا'],vl_e_end:['End time must be after the start time','يجب أن يكون وقت الانتهاء بعد وقت البدء'],vl_e_weeks:['Enter 2 to 12 weeks','أدخل من 2 إلى 12 أسبوعًا'],vl_e_role:['Name at least one role, for example Greeter','سمِّ دورًا واحدًا على الأقل، مثل: الاستقبال'],vl_e_spots:['Spots must be 1 to 99','الأماكن من 1 إلى 99'],
vl_ci_ok:['{n} checked in','سُجّل حضور {n}'],vl_co_ok:['{n} checked out · {h} h waiting for approval','انصرف {n} · {h} س بانتظار الاعتماد'],vl_ns_ok:['{n} marked as no-show','سُجّل {n} كغائب'],vl_ns_all_ok:['{n} marked as no-show','سُجّل الغياب (العدد: {n})'],vl_assigned:['{n} assigned','تم تعيين {n}'],vl_invited:['Invitation sent to {n}','أُرسلت الدعوة إلى {n}'],
vl_rem_sent:['Reminder sent to {n} volunteers','أُرسل التذكير (المستلمون: {n})'],vl_saved:['Saved','تم الحفظ'],vl_vol_added:['{n} added','تمت إضافة {n}'],vl_cl_saved:['Background check updated for {n}','تم تحديث الفحص الأمني لـ{n}'],vl_added_x:['{n} added to the team','أُضيف {n} إلى الفريق'],vl_msg_sent:['Message sent to {n} members','أُرسلت الرسالة (المستلمون: {n})'],
vl_team_added:['Team "{n}" created','تم إنشاء فريق «{n}»'],vl_appr_ok:['Approved {h} h for {n}','اعتُمدت {h} س لـ{n}'],vl_rej_ok:['Hours rejected','رُفضت الساعات'],vl_appr_all_ok:['{n} entries approved','اعتُمدت السجلات (العدد: {n})'],vl_logged:['Logged {h} h for {n}','سُجّلت {h} س لـ{n}'],vl_thanked:['Thank-you note sent to {n}','أُرسلت رسالة شكر إلى {n}'],
vl_opp_added:['"{n}" is published','تم نشر «{n}»'],vl_ms_hit:['{n} reached {h} volunteer hours. MashaAllah!','بلغ {n} {h} ساعة تطوع. ما شاء الله!'],
vl_h_week:['Volunteer spots open this week','أماكن تطوع شاغرة هذا الأسبوع'],vl_att_exp:['Background check expires {d}','ينتهي الفحص الأمني {d}'],vl_att_expd:['Background check expired','انتهى الفحص الأمني'],vl_att_pend:['{n} hour entries to approve','سجلات ساعات بانتظار الاعتماد: {n}'],vl_att_low:['{r} needs {n} more','{r}: يلزم {n} بعد'],vl_soon:['Soon','قريبًا'],vl_review:['Review','مراجعة'],
vl_summary:['{n} volunteers · {s} open spots this week','المتطوعون: {n} · شواغر هذا الأسبوع: {s}'],vl_s_opp:['Volunteer opportunity','فرصة تطوع'],vl_s_vol:['Volunteer','متطوع'],vl_s_team:['Volunteer team','فريق تطوع'],
vl_every:['Every {d}','كل {d}'],vl_e_opps:['No volunteer opportunities yet','لا توجد فرص تطوع بعد'],vl_e_opps_s:['Create an opportunity, such as Jumuah parking, with roles and shifts people can sign up for.','أنشئ فرصة، مثل تنظيم المواقف يوم الجمعة، بأدوار ومناوبات يسجّل فيها المتطوعون.'],vl_rq_waiting:['Sign-up requests waiting: {n}','طلبات تسجيل بانتظار المراجعة: {n}'],vl_rq_n:['Requests: {n}','الطلبات: {n}'],vl_e_shifts:['No upcoming shifts','لا مناوبات قادمة'],vl_e_shifts_s:['Shifts appear here once a coordinator adds dates.','تظهر المناوبات هنا بعد أن يضيف المنسق مواعيدها.'],vl_requests:['Sign-up requests','طلبات التسجيل'],vl_decline:['Decline','رفض'],vl_accept:['Accept','قبول'],vl_e_me:['No volunteer profile for you yet','لا يوجد ملف تطوع لك بعد'],vl_e_me_s:['Your shifts appear here once a coordinator adds a volunteer profile with your sign-in email.','تظهر مناوباتك هنا بعد أن يضيف المنسق ملف تطوع ببريد تسجيل دخولك.'],vl_no_today_s:['Shifts scheduled for today appear here for check-in.','تظهر هنا مناوبات اليوم لتسجيل الحضور.'],vl_e_vols:['No volunteers yet','لا يوجد متطوعون بعد'],vl_e_vols_s:['Add your first volunteer, or accept a sign-up request to create a profile.','أضف أول متطوع، أو اقبل طلب تسجيل لإنشاء ملفه.'],vl_search_vol_v:['Search name or skill','ابحث بالاسم أو المهارة'],vl_e_teams:['No teams yet','لا توجد فرق بعد'],vl_e_teams_s:['Group volunteers into teams, such as a parking team or an iftar crew.','نظّم المتطوعين في فرق، مثل فريق المواقف أو فريق الإفطار.'],vl_general:['General help','مساعدة عامة'],vl_e_hours:['No approved hours yet','لا ساعات معتمدة بعد'],vl_e_hours_s:['Hours appear after check-out and approval, or when you log them.','تظهر الساعات بعد الانصراف واعتمادها، أو عند تسجيلها يدويًا.'],vl_e_board:['No hours this period','لا ساعات في هذه الفترة'],vl_e_board_s:['The leaderboard fills as approved hours come in.','تمتلئ لوحة الصدارة مع اعتماد الساعات.'],vl_no_cand:['Everyone is already on this shift','كل المتطوعين مسجّلون في هذه المناوبة'],vl_not_connected:['Email and text sending are not connected yet. The reminder is saved so you can send it yourself.','إرسال البريد والرسائل النصية غير متصل بعد. يُحفظ التذكير لترسله بنفسك.'],vl_save_rem:['Save reminder','حفظ التذكير'],vl_private_note:['Contact details and background checks are visible with Edit access.','تظهر بيانات التواصل والفحص الأمني لمن لديه صلاحية التعديل.'],vl_make_lead:['Make team lead','تعيين مسؤولًا للفريق'],vl_err:['Something went wrong. Please try again.','حدث خطأ. حاول مرة أخرى.'],vl_undone:['Back to signed up','أُعيد إلى «مسجّل»'],vl_e_msg_long:['Keep the message under 1,000 characters','اجعل الرسالة أقل من 1000 حرف'],vl_rem_saved:['Reminder saved. Sending is not connected yet.','حُفظ التذكير. الإرسال غير متصل بعد.'],vl_rq_accepted:['{n} is on the shift','أُضيف {n} إلى المناوبة'],vl_rq_declined:['Request declined','رُفض الطلب'],vl_lead_set:['{n} now leads the team','أصبح {n} مسؤول الفريق'],vl_tab_people:['People','الأشخاص'],vl_tab_rep:['Reports','التقارير'],vl_t_roster:['On the roster','في السجل'],vl_ci_help:['Check people in as they arrive. On a shared tablet, use kiosk mode so volunteers check themselves in.','سجّل حضور المتطوعين عند وصولهم. وعلى جهاز لوحي مشترك استخدم وضع الكشك ليسجّلوا حضورهم بأنفسهم.'],vl_c_arch:['Archived','المؤرشفة'],vl_rp_hours:['Hours by team','الساعات حسب الفريق'],vl_rp_ret:['Retention','الاستمرارية'],vl_rp_youth:['Youth safety','سلامة الأطفال'],vl_pf_trn:['Training due','تدريب مستحق'],vl_pf_youth:['Under 18','دون 18 عامًا'],vl_rel_guardian:['Guardian','ولي الأمر'],vl_bk_b:['Brothers only','للإخوة فقط'],vl_bk_s:['Sisters only','للأخوات فقط'],vl_b_only:['Brothers only','للإخوة فقط'],vl_s_only:['Sisters only','للأخوات فقط'],vl_bk_age:['Must be {n} or older','يجب أن يكون العمر {n} أو أكثر'],vl_bk_age_unknown:['Add date of birth (age {n}+)','أضف تاريخ الميلاد (العمر {n}+)'],vl_bk_guardian:['Guardian consent needed','تلزم موافقة ولي الأمر'],vl_bk_training:['Needs: {n}','يلزم: {n}'],vl_settings:['Volunteer settings','إعدادات التطوع'],vl_archived:['Archived','مؤرشفة'],vl_age_plus:['Age {n}+','العمر {n}+'],vl_under18:['Under 18','دون 18'],vl_guardian_x:['Guardian: {n}','ولي الأمر: {n}'],vl_rq_full:['This shift is full. Accepting adds them to the waitlist.','هذه المناوبة مكتملة، والقبول يضيفه إلى قائمة الانتظار.'],vl_to_wait:['Add to waitlist','إضافة إلى الانتظار'],vl_add_dates:['Add dates','إضافة مواعيد'],vl_cancelled_t:['Cancelled','ملغاة'],vl_restore:['Restore','استعادة'],vl_wait_n:['{n} waiting','في الانتظار: {n}'],vl_edit_shift:['Edit or cancel','تعديل أو إلغاء'],vl_training_req:['Required training','التدريب المطلوب'],vl_two_adults:['Fewer than two trained adults signed up ({n}). California asks for two mandated reporters with children where possible.','عدد البالغين المدرَّبين المسجّلين أقل من اثنين ({n}). تطلب كاليفورنيا وجود مُبلِّغَين إلزاميَّين مع الأطفال قدر الإمكان.'],vl_wait_pos:['Waitlist #{n}','قائمة الانتظار رقم {n}'],vl_join_wait:['Full · join waitlist','مكتمل · انضم للانتظار'],vl_me_pending:['{n} h waiting for approval','{n} س بانتظار الاعتماد'],vl_report_hours:['Report hours','الإبلاغ عن ساعات'],vl_kiosk:['Kiosk mode','وضع الكشك'],vl_promote:['Move up','نقل إلى المناوبة'],vl_trn_due:['Training due','تدريب مستحق'],vl_by_x:['approved by {n}','اعتمدها {n}'],vl_src_checkout:['From check-out','من الانصراف'],vl_src_manual:['Logged by coordinator','سجّلها المنسق'],vl_src_self:['Reported by volunteer','أبلغ عنها المتطوع'],vl_due_rec:['Due for recognition','يستحقون التقدير'],vl_reached_h:['Reached {m} hours','بلغ {m} ساعة'],vl_mark_thanked:['Mark as thanked','تسجيل الشكر'],vl_thanked_x:['Thank-you recorded for {n} ({m} h)','سُجّل شكر {n} ({m} س)'],vl_mr_needed:['Mandated reporter training needed','يلزم تدريب المُبلِّغ الإلزامي'],vl_rep_hours_h:['Approved hours for the last six months.','الساعات المعتمدة في الأشهر الستة الأخيرة.'],vl_csv:['Download CSV','تنزيل CSV'],vl_total_c:['Total','الإجمالي'],vl_e_rep:['No approved hours yet','لا ساعات معتمدة بعد'],vl_e_rep_s:['This table fills as hours are approved.','يمتلئ هذا الجدول مع اعتماد الساعات.'],vl_r_rate:['Came back','عادوا'],vl_r_active:['Active now','نشطون الآن'],vl_r_new:['New','جدد'],vl_r_lapsed:['Lapsed','انقطعوا'],vl_r_fill:['Spots filled','الأماكن المشغولة'],vl_r_ns:['No-show rate','نسبة الغياب'],vl_r_help:['Active means approved hours or a check-in in the last 90 days. Came back = share of people active in the 90 days before who are active again now. Spots and no-shows cover past shifts in the last 90 days.','النشط من له ساعات معتمدة أو حضور خلال آخر 90 يومًا. «عادوا» = نسبة من كانوا نشطين في الـ90 يومًا السابقة ونشطوا مجددًا. وتشمل الأماكن والغياب المناوبات الماضية خلال آخر 90 يومًا.'],vl_r_reach:['Consider reaching out','يحسن التواصل معهم'],vl_total_x:['{n} hours in total','{n} ساعة إجمالًا'],vl_y_law:['California Business and Professions Code section 18975 (AB 506) applies to youth service organizations. Adults who have direct contact with children for more than 16 hours a month or 32 hours a year are regular volunteers and need a background check and child-abuse mandated reporter training. Ask your legal adviser whether your programs are covered.','تنطبق المادة 18975 من قانون الأعمال والمهن في كاليفورنيا (AB 506) على منظمات خدمة الشباب. البالغ الذي يتعامل مباشرة مع الأطفال أكثر من 16 ساعة شهريًا أو 32 ساعة سنويًا يُعدّ متطوعًا منتظمًا، ويلزمه فحص أمني وتدريب المُبلِّغ الإلزامي عن إساءة معاملة الأطفال. استشر مستشارك القانوني لمعرفة إن كانت برامجكم مشمولة.'],vl_y_regular:['Regular volunteers with children','المتطوعون المنتظمون مع الأطفال'],vl_y_hours:['{m} h this month · {y} h this year with children','{m} س هذا الشهر · {y} س هذا العام مع الأطفال'],vl_y_ok:['Check and training on file','الفحص والتدريب مسجّلان'],vl_y_none:['No adult has passed 16 hours a month or 32 hours a year with children.','لم يتجاوز أي بالغ 16 ساعة شهريًا أو 32 ساعة سنويًا مع الأطفال.'],vl_wait_note:['Some slots are full. You will join the waitlist and move up if a place opens.','بعض الأماكن مكتملة، وستنضم إلى قائمة الانتظار وتنتقل إلى المناوبة إن شغر مكان.'],vl_b_only_note:['This opportunity is for brothers only.','هذه الفرصة للإخوة فقط.'],vl_s_only_note:['This opportunity is for sisters only.','هذه الفرصة للأخوات فقط.'],vl_min_note:['Volunteers must be at least {n} years old.','يجب ألا يقل عمر المتطوع عن {n} عامًا.'],vl_im_minor:['I am under 18','عمري أقل من 18 عامًا'],vl_minor_help:['A parent or guardian must agree before you serve. The coordinator will contact them.','يجب أن يوافق أحد الوالدين أو ولي الأمر قبل أن تبدأ، وسيتواصل معه المنسق.'],vl_gname:['Parent or guardian name','اسم الوالد أو ولي الأمر'],vl_gemail:['Parent or guardian email','بريد الوالد أو ولي الأمر'],vl_waiver_ok_g:['My parent or guardian has read and accepts the waiver','قرأ والدي أو ولي أمري الإقرار ووافق عليه'],vl_waitlist:['Waitlist','قائمة الانتظار'],vl_add_wait:['Add to waitlist','إضافة إلى الانتظار'],vl_full_wait:['Full · people you add join the waitlist','مكتملة · من تضيفه ينضم إلى الانتظار'],vl_tr_ok:['Current','ساري'],vl_tr_expiring:['Expires soon','ينتهي قريبًا'],vl_tr_expired:['Expired','منتهٍ'],vl_tr_missing:['Not done','لم يُنجز'],vl_tr_done:['Done {d}','أُنجز {d}'],vl_tr_record:['Record training','تسجيل تدريب'],vl_age:['Age','العمر'],vl_age_x:['{n} (born {d})','{n} (مواليد {d})'],vl_guardian:['Parent or guardian','الوالد أو ولي الأمر'],vl_guardian_l:['their parent or guardian','والده أو ولي أمره'],vl_gc_on:['Consent recorded {d} by {b}','سُجّلت الموافقة {d} بواسطة {b}'],vl_gc_none:['No consent on file','لا توجد موافقة مسجّلة'],vl_gc_record:['Record guardian consent','تسجيل موافقة ولي الأمر'],vl_training:['Training','التدريب'],vl_letters_n:['Service letters issued: {n} · latest {d}','خطابات الخدمة الصادرة: {n} · آخرها {d}'],vl_letter:['Service letter','خطاب خدمة'],vl_gender_opt:['Brother or sister (optional)','أخ أو أخت (اختياري)'],vl_dob:['Date of birth (optional)','تاريخ الميلاد (اختياري)'],vl_dob_h:['Needed for youth volunteers and minimum ages','مطلوب للمتطوعين الصغار والحد الأدنى للعمر'],vl_guardian_h:['Required for volunteers under 18','مطلوب لمن هم دون 18 عامًا'],vl_course:['Course','الدورة'],vl_tr_done_l:['Completed on','تاريخ الإنجاز'],vl_tr_auto:['Filled in from the {n}-month validity','يُحسب من صلاحية {n} شهرًا'],vl_tr_never:['Does not expire','لا تنتهي صلاحيته'],vl_myh_help:['For volunteering that was not checked in, such as helping from home. A coordinator approves it.','للتطوع الذي لم يُسجَّل فيه حضور، كالمساعدة من المنزل. ويعتمده المنسق.'],vl_myh_what:['What did you do?','ماذا فعلت؟'],vl_send_appr:['Send for approval','إرسال للاعتماد'],vl_who:['Who can serve','من يمكنه المشاركة'],vl_who_h:['Leave as Everyone unless the masjid separates this duty.','اترك «الجميع» إلا إذا كان المسجد يفصل هذه المهمة.'],vl_min_age:['Minimum age (optional)','الحد الأدنى للعمر (اختياري)'],vl_min_age_h:['5 to 21','من 5 إلى 21'],vl_edit_opp:['Edit opportunity','تعديل الفرصة'],vl_apply_to:['Apply changes to','تطبيق التغييرات على'],vl_sc_one:['This date only','هذا الموعد فقط'],vl_sc_fwd:['This and following ({n})','هذا وما بعده ({n})'],vl_spots_h:['People needed, 1 to 99','العدد المطلوب، من 1 إلى 99'],vl_series_h:['Dates stay the same. To move a date, edit that date alone.','تبقى التواريخ كما هي. لتغيير تاريخ عدّل ذلك الموعد وحده.'],vl_role:['Role','الدور'],vl_all_roles:['All roles','كل الأدوار'],vl_weeks_n:['Weeks','الأسابيع'],vl_weeks_h:['1 adds a single date','القيمة 1 تضيف موعدًا واحدًا'],vl_gc_body:['Confirm that {g} has agreed in writing that {n} may volunteer, and has signed the waiver for them.','أكّد أن {g} وافق كتابيًا على تطوع {n} ووقّع الإقرار نيابةً عنه.'],vl_gc_why:['A minor can cancel a contract they signed (California Family Code section 6710), so the parent or guardian signs the waiver. Keep the signed form on file.','يحق للقاصر إبطال العقد الذي وقّعه (المادة 6710 من قانون الأسرة في كاليفورنيا)، لذا يوقّع الوالد أو ولي الأمر الإقرار. احتفظ بالنموذج الموقّع.'],vl_gc_confirm:['Confirm consent','تأكيد الموافقة'],vl_letter_help:['A printable letter of approved hours, for a school or employer.','خطاب قابل للطباعة بالساعات المعتمدة، للمدرسة أو جهة العمل.'],vl_from:['From','من'],vl_to:['To','إلى'],vl_purpose:['Purpose','الغرض'],vl_purpose_h:['For example: High school community service','مثال: خدمة مجتمعية للمدرسة الثانوية'],vl_purpose_def:['Community service hours','ساعات خدمة مجتمعية'],vl_letter_sum:['{h} approved hours from {n} entries in this period','{h} ساعة معتمدة من {n} سجلات في هذه الفترة'],vl_e_range:['Pick a start date on or before the end date','اختر تاريخ بداية لا يتجاوز تاريخ النهاية'],vl_no_signer:['Tip: add the signer name in Volunteer settings.','تلميح: أضف اسم الموقِّع في إعدادات التطوع.'],vl_issue:['Issue letter','إصدار الخطاب'],vl_ref:['Reference {n}','المرجع {n}'],vl_twimc:['To whom it may concern,','إلى من يهمه الأمر،'],vl_letter_body:['This letter confirms that {n} completed {h} hours of volunteer service with {o} between {a} and {b}.','يؤكد هذا الخطاب أن {n} أتمّ {h} ساعة من العمل التطوعي مع {o} في الفترة من {a} إلى {b}.'],vl_days:['Days','الأيام'],vl_letter_verify:['Purpose: {p}. Hours were recorded at check-in and check-out or by a coordinator, and approved before counting.','الغرض: {p}. سُجّلت الساعات عند الحضور والانصراف أو بواسطة المنسق، واعتُمدت قبل احتسابها.'],vl_letter_by:['Approved by: {n}.','اعتمدها: {n}.'],vl_signer_blank:['Volunteer coordinator','منسق التطوع'],vl_letter_nc:['Saved to the record. Email sending is not connected yet, so print it or save it as a PDF.','حُفظ في السجل. إرسال البريد غير متصل بعد، فاطبعه أو احفظه بصيغة PDF.'],vl_print:['Print','طباعة'],vl_letter_saved:['Service letter issued','صدر خطاب الخدمة'],vl_e_purpose:['Write what the letter is for','اكتب الغرض من الخطاب'],vl_youth_sw:['California youth-safety checks','فحوص سلامة الأطفال في كاليفورنيا'],vl_youth_sw_h:['Flags adults who pass 16 hours a month or 32 a year with children without a check and training (AB 506), and shifts with fewer than two trained adults.','ينبّه إلى البالغين الذين تجاوزوا 16 ساعة شهريًا أو 32 سنويًا مع الأطفال دون فحص وتدريب (AB 506)، وإلى المناوبات التي فيها أقل من بالغَين مدرَّبَين.'],vl_miles_f:['Hour milestones','إنجازات الساعات'],vl_miles_h:['Up to 8 numbers, for example 10, 25, 50, 100','حتى 8 أرقام، مثل 10، 25، 50، 100'],vl_signer:['Letter signer','موقِّع الخطابات'],vl_signer_t:['Signer title','صفة الموقِّع'],vl_courses:['Training courses','دورات التدريب'],vl_courses_h:['Orientation, child safety, first aid and so on. Set how long each stays valid.','التعريف والسلامة مع الأطفال والإسعافات الأولية وغيرها، وحدِّد مدة صلاحية كل منها.'],vl_valid_m:['Valid {n} months','صالحة {n} شهرًا'],vl_counts_mr:['Counts as mandated reporter training','تُحتسب تدريبًا للمُبلِّغ الإلزامي'],vl_e_courses:['No courses yet','لا توجد دورات بعد'],vl_add_course:['Add course','إضافة دورة'],vl_edit_course:['Edit course','تعديل الدورة'],vl_course_name:['Course name','اسم الدورة'],vl_course_name_h:['For example: New volunteer orientation','مثال: تعريف المتطوعين الجدد'],vl_valid_f:['Valid for months (optional)','الصلاحية بالأشهر (اختياري)'],vl_valid_h:['Leave empty if it never expires','اتركه فارغًا إن لم تنتهِ صلاحيتها'],vl_mr_sw:['Child-abuse mandated reporter training','تدريب المُبلِّغ الإلزامي عن إساءة معاملة الأطفال'],vl_mr_sw_h:['Used by the youth-safety checks','تستخدمه فحوص سلامة الأطفال'],vl_course_saved:['Course "{n}" saved','حُفظت دورة «{n}»'],vl_cfg_saved:['Settings saved','حُفظت الإعدادات'],vl_k_intro:['Turns this device into a check-in station for today. Volunteers see only first names and today’s shifts: no contact details, hours or notes. Set a 4-digit code that you will need to leave kiosk mode.','يحوّل هذا الجهاز إلى محطة تسجيل حضور لليوم. لا يرى المتطوعون إلا الأسماء الأولى ومناوبات اليوم، دون بيانات تواصل أو ساعات أو ملاحظات. اختر رمزًا من 4 أرقام تحتاجه للخروج من وضع الكشك.'],vl_k_code:['Exit code','رمز الخروج'],vl_k_code_h:['4 digits','4 أرقام'],vl_k_start:['Start kiosk','بدء الكشك'],vl_k_exit:['Exit kiosk','الخروج من الكشك'],vl_k_hello:['Assalamu alaikum! Welcome','السلام عليكم! أهلًا بك'],vl_k_help:['Type your first name, then tap Check in. Tap Check out when you leave.','اكتب اسمك الأول ثم اضغط «تسجيل الحضور»، واضغط «تسجيل الانصراف» عند المغادرة.'],vl_k_type:['Your first name','اسمك الأول'],vl_k_min:['Type at least 2 letters of your name.','اكتب حرفين على الأقل من اسمك.'],vl_k_none:['We could not find you on today’s list. Please see a coordinator.','لم نجدك في قائمة اليوم. يُرجى مراجعة المنسق.'],vl_k_see:['Please see a coordinator','يُرجى مراجعة المنسق'],vl_k_in:['Thank you, {n}! You are checked in.','شكرًا يا {n}! سُجّل حضورك.'],vl_k_out:['JazakAllahu khayran, {n}! {h} hours recorded.','جزاك الله خيرًا يا {n}! سُجّلت {h} ساعة.'],vl_e_kcode:['Enter 4 digits','أدخل 4 أرقام'],vl_e_kx:['That code is not right','الرمز غير صحيح'],vl_promoted:['{n} moved from the waitlist to the shift','نُقل {n} من الانتظار إلى المناوبة'],vl_waited:['{n} added to the waitlist','أُضيف {n} إلى قائمة الانتظار'],vl_rq_waited:['{n} is on the waitlist','{n} في قائمة الانتظار'],vl_e_full:['The shift is full. Raise the spots or remove someone first.','المناوبة مكتملة. زِد الأماكن أو أزل أحدًا أولًا.'],vl_cancelled_next:['Shift cancelled. The next person on the waitlist has your place.','أُلغيت المناوبة، وانتقل مكانك إلى التالي في قائمة الانتظار.'],vl_leave_wait:['Leave waitlist','مغادرة الانتظار'],vl_leave_wait_q:['Leave the waitlist?','مغادرة قائمة الانتظار؟'],vl_e_min:['Enter an age from 5 to 21, or leave it empty','أدخل عمرًا من 5 إلى 21 أو اتركه فارغًا'],vl_e_gname:['Enter the parent or guardian name','أدخل اسم الوالد أو ولي الأمر'],vl_e_gcontact:['Add a phone or email for the parent or guardian','أضف هاتفًا أو بريدًا للوالد أو ولي الأمر'],vl_e_dob:['Pick a real date of birth in the past','اختر تاريخ ميلاد صحيحًا في الماضي'],vl_gc_saved:['Guardian consent recorded','سُجّلت موافقة ولي الأمر'],vl_e_course:['Choose a course','اختر دورة'],vl_e_after_done:['Pick an expiry date after the completion date','اختر تاريخ انتهاء بعد تاريخ الإنجاز'],vl_tr_saved:['Saved: {n}','حُفظ: {n}'],vl_e_year:['Pick a date within the last 12 months','اختر تاريخًا خلال آخر 12 شهرًا'],vl_e_what:['Describe what you did in a few words','صف ما فعلته في كلمات قليلة'],vl_myh_ok:['{h} h sent for approval','أُرسلت {h} س للاعتماد'],vl_unarchive:['Restore opportunity','استعادة الفرصة'],vl_archive:['Archive','أرشفة'],vl_unarchived:['"{n}" restored','استُعيدت «{n}»'],vl_archived_ok:['"{n}" archived','أُرشفت «{n}»'],vl_cancel_these:['Cancel these dates','إلغاء هذه المواعيد'],vl_cancel_date:['Cancel this date','إلغاء هذا الموعد'],vl_series_saved:['All following dates updated','حُدّثت كل المواعيد التالية'],vl_cx_q:['Cancel this date?','إلغاء هذا الموعد؟'],vl_cx_series_q:['Cancel {n} dates?','إلغاء المواعيد ({n})؟'],vl_cx_body:['{p} people are signed up. They stay on the record; tell them yourself, because messages are not connected yet. You can restore a date later.','عدد المسجّلين: {p}. يبقون في السجل، فأبلغهم بنفسك لأن الرسائل غير متصلة بعد. ويمكنك استعادة الموعد لاحقًا.'],vl_cx_done:['Cancelled','أُلغي'],vl_restored:['Date restored','استُعيد الموعد'],vl_e_weeks1:['Enter 1 to 12 weeks','أدخل من 1 إلى 12 أسبوعًا'],vl_dates_added:['{n} shifts added','أُضيفت مناوبات: {n}'],vl_e_miles:['Enter 1 to 8 whole numbers between 1 and 10,000','أدخل من 1 إلى 8 أعداد صحيحة بين 1 و10000'],vl_e_course_n:['Enter a course name (at least 3 letters)','أدخل اسم الدورة (3 أحرف على الأقل)'],vl_e_course_dup:['A course with this name already exists','توجد دورة بهذا الاسم'],vl_e_months:['Enter 1 to 120 months, or leave it empty','أدخل من 1 إلى 120 شهرًا أو اتركه فارغًا'],vl_att_wait:['{r}: a place is open and {n} are waiting','{r}: يوجد مكان شاغر وفي الانتظار {n}'],vl_att_trn:['{n} volunteers have training due','متطوعون عليهم تدريب مستحق: {n}']};

const i18n={en:{},ar:{}};for(const k in W){i18n.en[k]=W[k][0];i18n.ar[k]=W[k][1]}

/* "Get started": the first things a new masjid does, in the order VolunteerHub and Better Impact set up a new account. */
const ready=()=>{LD();return sync()?true:null};
const onboarding=()=>[
 {id:'vol',title:t('vl_ob_vol'),sub:t('vl_ob_vol_s'),done:()=>ready()&&M.vols.length>0,act:'vl_edit'},
 {id:'team',title:t('vl_ob_team'),sub:t('vl_ob_team_s'),done:()=>ready()&&M.teams.length>0,act:'vl_newteam'},
 {id:'opp',title:t('vl_ob_opp'),sub:t('vl_ob_opp_s'),done:()=>ready()&&M.opps.length>0,act:'vl_newopp'},
 ...(canM()?[{id:'safe',title:t('vl_ob_safe'),sub:t('vl_ob_safe_s'),done:()=>ready()&&(M.trs.length>0||M.cfg.youth),act:'vl_cfg'}]:[]),
 {id:'ci',title:t('vl_ob_ci'),sub:t('vl_ob_ci_s'),done:()=>ready()&&M.shifts.some(s=>s.su.some(x=>x.st==='in'||x.st==='out')),act:'vl_tab',data:{v:'ci'}}];
const openRecord=(entity,id)=>{if(entity==='opportunity'){st.page='opp';st.oppId=id;st.sel=[];st.mode=canE()?'manage':'signup';go('volunteers')}else if(entity==='volunteer')A.vl_vol({id})};
register({key:'volunteers',icon:'diversity_3',core:false,defaultOn:true,order:70,i18n,seed:'VlSeedDemo',onboarding,openRecord,
 css:`.vl_cards{display:flex;flex-direction:column;gap:12px;margin-top:16px}.vl_cards:empty{display:none}.vl_grid{display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(min(280px,100%),1fr))}.vl_card{border:1px solid var(--outline-variant);background:var(--surface-low);border-radius:12px;padding:16px;display:flex;flex-direction:column;gap:10px;text-align:start;color:var(--on-surface);width:100%;min-width:0}.vl_card>*{position:relative;z-index:1}.vl_ctop{display:flex;gap:12px;align-items:flex-start}.vl_ctop .grow{flex:1;min-width:0}.vl_foot{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}.vl_tags{display:flex;gap:6px;flex-wrap:wrap}.vl_tags:empty{display:none}.vl_info{display:grid;gap:0;margin-bottom:16px}.vl_info .vl_tags{margin-top:8px}.vl_modebar{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:8px 0 12px}.vl_dayh{margin-top:20px}.li>.vl_act,.vl_act{display:flex;align-items:center;gap:4px;flex:none;position:relative;z-index:1}.vl_mrow{flex-wrap:wrap;row-gap:4px}.vl_mrow .vl_act{margin-inline-start:auto}.vl_mrow .grow{min-width:140px}.li .bar{margin-top:6px;max-width:240px}.vl_cbw{width:40px;display:grid;place-items:center;flex:none;position:relative;z-index:1}.vl_bar{position:sticky;bottom:calc(96px + env(safe-area-inset-bottom,0px));z-index:5;margin-top:16px;display:flex;align-items:center;gap:4px;padding:8px;padding-inline-start:20px;border-radius:28px;background:var(--inverse-surface);color:var(--inverse-on-surface);box-shadow:var(--elev3)}.vl_bar .grow{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.vl_bar .btn.text{color:var(--inverse-primary)}@media(min-width:600px){.vl_bar{bottom:16px}}.vl_me{display:flex;gap:16px;align-items:flex-start}.vl_me .grow{flex:1;min-width:0}.vl_kiosk{border-radius:12px;background:var(--primary-container);color:var(--on-primary-container);padding:20px;display:grid;gap:16px}.vl_kiosk{grid-template-columns:minmax(0,1fr)}.vl_kiosk .search{background:var(--surface-lowest)}.vl_wrapr{flex-wrap:wrap}.vl_mini{margin:0 0 4px}.vl_mini span{display:block;line-height:16px}.vl_ell{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.vl_av{display:flex;padding-inline-start:6px}.vl_av .avatar{width:28px;height:28px;font-size:11px;border:2px solid var(--surface-low);margin-inline-start:-6px}.vl_rank{width:24px;text-align:center;font-weight:700;color:var(--on-surface-variant);flex:none}.vl_rank.top{color:var(--primary)}.vl_badges{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px}.vl_badge{min-width:0;overflow:hidden;border-radius:12px;background:var(--surface-c);padding:12px 4px;text-align:center;display:grid;gap:2px;justify-items:center;color:var(--on-surface-variant)}.vl_badge b{font-size:18px;line-height:24px;color:var(--on-surface)}.vl_badge.on .ms{color:var(--primary)}.vl_flbl{margin-bottom:8px}.vl_wrap{flex-wrap:wrap;overflow:visible}.vl_sum .li{min-height:60px}.vl_note{margin:0}.vl_waiver{border:1px solid var(--outline-variant);border-radius:12px;padding:12px}.vl_waiver.err{border:2px solid var(--error)}.vl_waiver .check-row{margin-top:8px;padding:0 8px}.vl_errt{color:var(--error)}.tf.err select,.tf.err textarea{border:2px solid var(--error)}.vl_ph{display:flex;gap:16px;align-items:center;margin-bottom:8px}.vl_ph .avatar{width:56px;height:56px;font-size:20px}.vl_ph .vl_tags{margin-top:4px}.vl_addrow{display:flex;gap:8px;align-items:center;margin-top:16px}.vl_addrow .tf{flex:1;min-width:0}.vl_root,.vl_db{font-variant-numeric:tabular-nums}.vl_h{margin:0}.vl_ic{padding:0 10px}.vl_ic.on{padding-inline-start:10px}.vl_rolerow{display:grid;grid-template-columns:minmax(0,1fr) 96px;gap:12px}.vl_pha{display:flex;align-items:center;gap:8px}.vl_kh{display:flex;gap:16px;align-items:flex-start;flex-wrap:wrap}.vl_kh .grow{flex:1;min-width:200px}.vl_warnt{color:var(--error);display:flex;gap:4px;align-items:flex-start;margin-top:6px}.vl_warnt .ms{font-size:16px}.vl_cx .t-body-l{text-decoration:line-through;color:var(--on-surface-variant)}.vl_tight{min-height:56px}.vl_inl{margin-inline-start:-12px}.dlg-foot .vl_lft{margin-inline-end:auto}.vl_dang{color:var(--error)}.vl_wrapf{flex-wrap:wrap}.vl_tblw{overflow-x:auto;border:1px solid var(--outline-variant);border-radius:12px}.vl_tbl{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}.vl_tbl th,.vl_tbl td{padding:0 12px;height:48px;text-align:start;border-bottom:1px solid var(--outline-variant);white-space:nowrap;font-weight:400}.vl_tbl thead th{font-weight:600;color:var(--on-surface-variant);font-size:12px}.vl_tbl .num{text-align:end}.vl_tbl tfoot th,.vl_tbl tfoot td{border-bottom:0;font-weight:600}.vl_tbl tbody tr:hover{background:color-mix(in srgb,var(--on-surface) 8%,transparent)}.vl_ko{position:fixed;inset:0;z-index:35;background:var(--surface);color:var(--on-surface);overflow:auto;padding:max(16px,env(safe-area-inset-top,0px)) 16px max(16px,env(safe-area-inset-bottom,0px))}body.vl_kiosk_on{overflow:hidden}.vl_kin{max-width:720px;margin:0 auto;display:flex;flex-direction:column;gap:12px}.vl_ktop{display:flex;gap:12px;align-items:center}.vl_ktop .grow{flex:1;min-width:0}.vl_kh1{font-size:32px;line-height:40px;font-weight:400;margin:24px 0 0}.vl_ksearch{height:64px;border-radius:32px;font-size:20px}.vl_ksearch input{font-size:20px}.vl_klist{display:grid;gap:8px}.vl_krow{display:flex;gap:16px;align-items:center;padding:12px 16px;border-radius:16px;background:var(--surface-c);min-height:80px;flex-wrap:wrap}.vl_krow .grow{flex:1;min-width:160px}.vl_krow .avatar{width:48px;height:48px;font-size:18px}.vl_kbtn{height:56px;padding:0 28px;font-size:16px;border-radius:28px}.vl_kempty{padding:32px 16px;text-align:center;color:var(--on-surface-variant);display:grid;gap:8px;justify-items:center;font-size:16px}.vl_kok{display:flex;gap:12px;align-items:center;padding:16px;border-radius:16px;background:var(--primary-container);color:var(--on-primary-container);font-size:18px}.vl_letterdoc{border:1px solid var(--outline-variant);border-radius:12px;padding:24px;margin-bottom:12px;background:var(--surface);color:var(--on-surface)}.vl_letterdoc p{line-height:1.6}.vl_sign{margin-top:32px;display:grid;gap:2px;max-width:280px}.vl_signl{border-bottom:1px solid var(--on-surface);height:40px;margin-bottom:6px}@media print{body.vl_printing *{visibility:hidden}body.vl_printing #dlg .vl_letterdoc,body.vl_printing #dlg .vl_letterdoc *{visibility:visible}body.vl_printing #dlg .vl_letterdoc{position:fixed;inset:0;border:0;background:#fff;color:#000}}`,
 view,
 summary(){if(!sync())return'';return t('vl_summary',{n:M.vols.length,s:openWeek()})},
 home(){LD();LP();if(!sync())return{};const att=[];const ed=canE();
  if(ed)M.vols.forEach(v=>{const s=clStat(v);if(s==='expiring'||s==='expired')att.push({icon:'shield',tone:s==='expired'?'hi':'md',title:vn(v),sub:s==='expired'?t('vl_att_expd'):t('vl_att_exp',{d:fDay(v.cl.exp)}),tag:{tone:s==='expired'?'bad':'warn',label:t(s==='expired'?'vl_cl_expired':'vl_cl_expiring')},act:'vl_vol',data:{id:v.id}})});
  M.shifts.filter(s=>upcoming(s)&&s.s-today()<3*DAYMS&&filled(s)/s.need<.75&&openN(s)>0).slice(0,2).forEach(s=>att.push({icon:'person_add',tone:'pri',title:oName(s),sub:t('vl_att_low',{r:role(s).name,n:openN(s)})+' · '+fDay(s.s),tag:{tone:'warn',label:t('vl_soon')},act:'vl_opp',data:{id:s.o}}));
  if(ed&&pend().length)att.push({icon:'pending_actions',tone:'ter',title:t('vl_att_pend',{n:pend().length}),sub:t('mod_volunteers'),tag:{tone:'info',label:t('vl_review')},act:'vl_tab',data:{v:'hours'}});
  if(ed)M.shifts.filter(s=>upcoming(s)&&openN(s)>0&&waitL(s).length).slice(0,2).forEach(s=>att.push({icon:'hourglass_top',tone:'pri',title:oName(s),sub:t('vl_att_wait',{r:role(s).name,n:waitL(s).length})+' · '+fDay(s.s),tag:{tone:'warn',label:t('vl_review')},act:'vl_roster',data:{id:s.id}}));
  if(ed){const n=M.vols.filter(trDue).length;if(n)att.push({icon:'school',tone:'md',title:t('vl_att_trn',{n}),sub:t('mod_volunteers'),tag:{tone:'warn',label:t('vl_review')},act:'vl_pfgo',data:{v:'trn'}})}
  if(ed&&M.reqs.length)att.push({icon:'inbox',tone:'ter',title:t('vl_rq_waiting',{n:M.reqs.length}),sub:t('mod_volunteers'),tag:{tone:'info',label:t('vl_review')},act:'vl_opp',data:{id:(shift(M.reqs[0].sh)||{}).o||''}});
  const up=M.shifts.filter(s=>inWeek(s)&&openN(s)>0).sort((a,b)=>a.s-b.s).slice(0,3).map(s=>({date:s.s,title:oName(s),sub:role(s).name+' · '+fTime(s.s)+' · '+t('vl_open_n',{n:openN(s)}),act:'vl_opp',data:{id:s.o}}));
  return{tiles:M.opps.length?[{icon:'diversity_3',value:openWeek(),label:t('vl_h_week'),act:'vl_tab',data:{v:'opps'},alert:false}]:[],upcoming:up,attention:att}},
 search(q){if(!sync())return[];const m=(...a)=>a.join(' ').toLowerCase().includes(q);const R=[];
  M.opps.forEach(o=>{if(m(o.name,...o.roles.map(r=>r.name)))R.push({icon:o.icon,title:o.name,sub:t('vl_s_opp'),act:'vl_opp',data:{id:o.id}})});
  M.vols.forEach(v=>{if(m(v.n,v.email))R.push({icon:'person',title:vn(v),sub:t('vl_s_vol'),act:'vl_vol',data:{id:v.id}})});
  M.teams.forEach(x=>{if(m(x.name))R.push({icon:x.icon,title:x.name,sub:t('vl_s_team'),act:'vl_teamgo',data:{id:x.id}})});
  return R.slice(0,5)},
 create(){return canE()?[{icon:'volunteer_activism',label:t('vl_new_opp'),act:'vl_newopp'},{icon:'person_add',label:t('vl_add_vol'),act:'vl_edit'},{icon:'more_time',label:t('vl_log'),act:'vl_log'}]:[]},
 fab(){if(st.page==='opp')return null;const d=deskAct(st.tab);if(!d)return null;return{icon:d[0],label:t(d[1]),act:d[2],data:{v:'opps'}}},
 actions:Object.assign(A,{vl_teamgo:d=>{st.tab='teams';st.page='main';go('volunteers');st.f={tmv:''};teamDlg(d.id)},vl_pfgo:d=>{st.tab='people';st.page='main';st.pf=d.v;go('volunteers')}}),
 onInput(e){const id=e.target.id||'';if(id.startsWith('vl_f_')){st.f[id.slice(5)]=e.target.value;return true}
  if(id==='vl_pq'){st.pq=e.target.value;const l=MH.$('#vl_plist');if(l)l.innerHTML=peopleList();return true}
  if(id==='vl_ciq'){st.ciq=e.target.value;const l=MH.$('#vl_cilist');if(l)l.innerHTML=ciList();return true}
  if(id==='vl_kq'){st.kq=e.target.value;st.kmsg='';kioskPaint();kioskIdle();return true}return false},
 onChange(e){const id=e.target.id||'';if(id==='vlw_cls'&&WZC){WZC.read();WZC.draw();return true}if(id.startsWith('vl_f_')){st.f[id.slice(5)]=e.target.value;if(id==='vl_f_cls'&&st.redraw)st.redraw();
   if((id==='vl_f_tk'||id==='vl_f_tdone')&&st.redraw){const k=trn(st.f.tk),dn=pISO(st.f.tdone);st.f.texp=k&&k.months&&dn?iso(addMonths(dn,k.months)):'';st.redraw()}return true}return false}
});
})();
