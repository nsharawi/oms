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
const REL=['spouse','parent','sibling','child','friend'];
const ICONS=['groups','local_parking','restaurant','cleaning_services','school','volunteer_activism','celebration','handyman','directions_car','campaign'];
const MILES=[10,25,50,100,250];
const L=MH.L;

/* ---------- state and data ---------- */
const st=MH.state.volunteers={tab:'opps',page:'main',oppId:null,mode:'signup',sel:[],chip:'all',pq:'',pf:'all',ciq:'',hseg:'pending',rseg:'month',f:{},redraw:null};
let cache=null;
MH.onOrgChange(()=>{Object.assign(st,{tab:'opps',page:'main',oppId:null,mode:'signup',sel:[],chip:'all',pq:'',pf:'all',ciq:'',f:{},redraw:null});cache=null});
const canE=()=>MH.can('volunteers','edit');
const LD=()=>MH.loader('volunteers.data',()=>MH.db.q('VlData',{}));
const LP=()=>canE()?MH.loader('volunteers.private',()=>MH.db.q('VlPrivate',{})):null;
const LM=()=>MH.loader('volunteers.me',()=>MH.db.q('VlMe',{}));
const EMPTY={vols:[],teams:[],opps:[],shifts:[],hours:[],reqs:[]};
let M=EMPTY;
function sync(){const a=LD(),p=LP();if(!a.data){M=EMPTY;return null}const pd=p&&p.data;
 if(cache&&cache.a===a.data&&cache.p===pd){M=cache.m;return M}
 const d=a.data,m={};
 const tmOf={};(d.vlTeamMembers||[]).forEach(x=>{(tmOf[x.volunteer.id]=tmOf[x.volunteer.id]||[]).push(x.team.id)});
 const con={},cl={};if(pd){pd.vlContacts.forEach(c=>con[c.volunteer.id]=c);pd.vlClearances.forEach(c=>cl[c.volunteer.id]=c)}
 m.vols=d.vlVolunteers.map(v=>{const c=con[v.id],k=cl[v.id];return{id:v.id,n:v.name,g:v.gender||'',sk:(v.skills||[]).filter(x=>SK[x]),in:(v.interests||[]).filter(x=>IN[x]),av:v.availDays||[],tm:tmOf[v.id]||[],
  priv:!!pd,email:c?c.email:'',ph:c?c.phone||'':'',ec:{n:c&&c.ecName||'',r:c&&c.ecRelation||'',ph:c&&c.ecPhone||''},waiver:!!(c&&c.waiverAt),
  cl:k?{s:k.status,exp:pISO(k.expiresOn),at:pISO(k.submittedOn)}:{s:pd?'none':'hidden',exp:null,at:null}}});
 m.teams=d.vlTeams.map(x=>({id:x.id,name:x.name,icon:x.icon||'groups',g:x.gender||'',lead:x.lead?x.lead.id:''}));
 const roles={};d.vlRoles.forEach(r=>{(roles[r.opportunity.id]=roles[r.opportunity.id]||[]).push({id:r.id,name:r.name,kids:!!r.kids})});
 m.opps=d.vlOpps.map(o=>({id:o.id,icon:o.icon||'volunteer_activism',name:o.name,loc:o.location||'',rec:o.recurrence||null,team:o.team?o.team.id:'',waiver:!!o.waiver,roles:roles[o.id]||[]}));
 const sus={};d.vlSignups.forEach(x=>{(sus[x.shift.id]=sus[x.shift.id]||[]).push({id:x.id,v:x.volunteer.id,st:x.status,at:x.checkedInAt?new Date(x.checkedInAt):null})});
 m.shifts=d.vlShifts.map(s=>({id:s.id,o:s.opportunity.id,r:s.role.id,s:new Date(s.startsAt),e:new Date(s.endsAt),need:s.need,su:sus[s.id]||[]}));
 m.hours=d.vlHourLogs.map(h=>({id:h.id,v:h.volunteer.id,o:h.opportunity?h.opportunity.id:null,d:new Date(h.workedAt),h:h.hours,st:h.status,note:h.note||''}));
 m.reqs=pd?pd.vlSignupRequests.map(q=>({id:q.id,sh:q.shift.id,name:q.name,email:q.email,ph:q.phone||'',waiver:!!q.waiver,at:new Date(q.createdAt)})):[];
 cache={a:a.data,p:pd,m};M=m;return m}
const myIds=()=>{const l=LM();return l.data?l.data.vlContacts.map(c=>c.volunteer.id):[]};

/* ---------- derived data ---------- */
const vol=id=>M.vols.find(v=>v.id===id);
const opp=id=>M.opps.find(o=>o.id===id);
const team=id=>M.teams.find(x=>x.id===id);
const shift=id=>M.shifts.find(s=>s.id===id);
const role=s=>{const o=opp(s.o);return(o&&o.roles.find(r=>r.id===s.r))||{name:'',kids:false}};
const vn=v=>v?v.n:'';
const oName=s=>(opp(s.o)||{name:''}).name;
const filled=s=>s.su.filter(x=>x.st!=='noshow').length;
const openN=s=>Math.max(0,s.need-filled(s));
const upcoming=s=>s.s>=today();
const shiftsOf=o=>M.shifts.filter(s=>s.o===o);
const inWeek=s=>s.s>=today()&&s.s<new Date(+today()+7*DAYMS);
const clStat=v=>{const c=v.cl;if(c.s!=='cleared')return c.s;if(!c.exp||c.exp<today())return'expired';return(c.exp-today())<=45*DAYMS?'expiring':'cleared'};
const canKids=v=>['cleared','expiring'].includes(clStat(v));
const clTag=v=>{const s=clStat(v);if(s==='hidden')return'';const m={cleared:['ok','verified_user'],expiring:['warn','schedule'],expired:['bad','gpp_bad'],pending:['info','hourglass_top'],none:['neutral','shield']}[s]||['neutral','shield'];
 return`<span class="tag ${m[0]}">${ms(m[1])}${esc(s==='expiring'?t('vl_cl_expd',{d:fDay(v.cl.exp)}):t('vl_cl_'+s))}</span>`};
const appr=v=>M.hours.filter(h=>h.v===v&&h.st==='approved');
const inMonth=d=>{const n=new Date();return d.getMonth()===n.getMonth()&&d.getFullYear()===n.getFullYear()};
const monthH=v=>appr(v).filter(h=>inMonth(h.d)).reduce((a,h)=>a+h.h,0);
const totalH=v=>appr(v).reduce((a,h)=>a+h.h,0);
const nextMile=n=>MILES.find(m=>m>n);
const orgMonth=()=>M.vols.reduce((a,v)=>a+monthH(v.id),0);
const openWeek=()=>M.shifts.filter(inWeek).reduce((a,s)=>a+openN(s),0);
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

/* ---------- views ---------- */
const TABS=()=>['opps','mine',...(canE()?['ci']:[]),'people','teams','hours','rec'];
const DESK={opps:['add','vl_new_opp','vl_newopp',1],mine:['search','vl_find','vl_tab',0],ci:['person_add','vl_walkup','vl_walk',1],people:['person_add','vl_add_vol','vl_edit',1],teams:['group_add','vl_new_team','vl_newteam',1],hours:['more_time','vl_log','vl_log',1]};
const deskAct=k=>{const d=DESK[k];return d&&(!d[3]||canE())?d:null};
function view(){const a=LD();LP();LM();
 if(a.status==='error'&&!a.data)return'<div class="vl_root">'+deptHead(H1(t('mod_volunteers')),'go','departments')+MH.errorView(a.error,'vl_retry')+'</div>';
 if(!a.data)return'<div class="vl_root">'+deptHead(H1(t('mod_volunteers')),'go','departments')+MH.loadingView()+'</div>';
 sync();
 if(st.page==='opp'&&opp(st.oppId))return oppPage();st.page='main';
 if(!TABS().includes(st.tab))st.tab='opps';
 const cnt={opps:M.opps.length,mine:M.shifts.filter(s=>upcoming(s)&&mySu(s)).length,ci:todayShifts().length,people:M.vols.length,teams:M.teams.length,hours:pend().length,rec:''};
 const d=deskAct(st.tab);const btn=d?`<button class="btn filled has-icon st desk-only" data-act="${d[2]}" data-v="opps">${ms(d[0])}${t(d[1])}</button>`:'';
 return '<div class="vl_root">'+deptHead(H1(t('mod_volunteers')),'go','departments',btn)+(st.tab==='rec'?'':MINI([[M.vols.length,t('vl_t_active')],[fmtH(orgMonth()),t('vl_t_hours')],[openWeek(),t('vl_t_open')]]))+
 `<div class="tabs section" role="tablist">${TABS().map(k=>`<button class="tab st ${st.tab===k?'on':''}" role="tab" aria-selected="${st.tab===k}" data-act="vl_tab" data-v="${k}">${t('vl_tab_'+k)}${cnt[k]!==''?`<span class="count num">${cnt[k]}</span>`:''}</button>`).join('')}</div>`+
 ({opps:oppsTab,mine:mineTab,ci:ciTab,people:peopleTab,teams:teamsTab,hours:hoursTab,rec:recTab}[st.tab]||oppsTab)()+'</div>'}

function oppsTab(){if(!M.opps.length)return EV('volunteer_activism','vl_e_opps','vl_e_opps_s',canE()?BTN('vl_newopp','add','vl_new_opp'):'');
 const F={all:()=>true,week:o=>shiftsOf(o.id).some(inWeek),rec:o=>!!o.rec,one:o=>!o.rec,need:o=>shiftsOf(o.id).some(s=>upcoming(s)&&openN(s)>0)};
 const list=M.opps.filter(F[st.chip]||F.all);const rq=M.reqs.length;
 return`${rq?`<div class="phone-note vl_note vl_rqnote">${ms('inbox')}<div class="t-body-m grow">${t('vl_rq_waiting',{n:rq})}</div></div>`:''}<div class="chips" role="group">${CHIPS(st.chip,Object.keys(F),'vl_chip','vl_c_')}</div>
 <div class="vl_grid" style="margin-top:12px">${list.map(oppCard).join('')||`<div class="empty">${t('vl_no_match')}</div>`}</div>`}
function oppCard(o){const up=shiftsOf(o.id).filter(upcoming),nx=up[0];const need=up.reduce((a,s)=>a+s.need,0),f=up.reduce((a,s)=>a+filled(s),0);const kids=o.roles.some(r=>r.kids);const rq=M.reqs.filter(q=>(shift(q.sh)||{}).o===o.id).length;
 return`<button class="vl_card st" data-act="vl_opp" data-id="${o.id}"><div class="vl_ctop"><span class="lead sq ter">${ms(o.icon)}</span><span class="grow"><h2 class="t-title-m vl_h">${esc(o.name)}</h2><div class="t-body-m muted">${nx?esc((o.rec?recTxt(o)+' · '+t('vl_next')+' ':'')+fDay(nx.s)+' · '+fTime(nx.s)):t('vl_past')}</div></span></div>
 ${o.loc?`<div class="meta">${ms('location_on')}${esc(o.loc)}</div>`:''}
 <div class="vl_tags">${o.rec?`<span class="tag info">${ms('repeat')}${t('vl_recurring')}</span>`:''}${kids?`<span class="tag neutral">${ms('shield')}${t('vl_needs_check')}</span>`:''}${rq?`<span class="tag warn">${ms('inbox')}${t('vl_rq_n',{n:rq})}</span>`:''}</div>
 ${bar(f,need)}<div class="vl_foot"><span class="t-body-s muted num">${t('vl_filled_of',{a:f,b:need})}</span>${fillTag(up)}</div></button>`}

function oppPage(){const o=opp(st.oppId),up=shiftsOf(o.id).filter(upcoming),tm=team(o.team);if(!canE())st.mode='signup';
 let body='';
 if(st.mode==='signup'){const days={};up.forEach(s=>{const k=iso(s.s);(days[k]=days[k]||[]).push(s)});
  body=Object.values(days).map(list=>`<div class="section-h vl_dayh"><h2 class="t-title-s vl_h num">${esc(fFull(list[0].s))}</h2></div><div class="list">${list.map(slotRow).join('')}</div>`).join('')||EV('event_busy','vl_e_shifts','vl_e_shifts_s');
  if(st.sel.length)body+=`<div class="vl_bar" role="region" aria-live="polite"><span class="grow t-label-l">${t('vl_sel_n',{n:st.sel.length})}</span><button class="btn text st" data-act="vl_selclr">${t('vl_clear')}</button><button class="btn filled st" data-act="vl_go">${t('vl_continue')}${ms('arrow_forward','flip')}</button></div>`;
 }else{const rqs=M.reqs.filter(q=>(shift(q.sh)||{}).o===o.id);
  body=(rqs.length?`<div class="section-h"><h2 class="t-title-m vl_h">${t('vl_requests')}</h2></div><div class="list" style="margin-bottom:16px">${rqs.map(q=>{const s=shift(q.sh);return`<div class="li vl_mrow"><span class="lead sq md">${ms('inbox')}</span><span class="grow"><div class="t-body-l">${esc(q.name)}</div><div class="t-body-m muted num">${E(role(s).name)} · ${esc(fDay(s.s))} · ${esc(q.email)}${q.waiver?' · '+t('vl_waiver_yes'):''}</div></span><span class="vl_act">${IB('vl_rqno','close',t('vl_decline'),{id:q.id})}<button class="btn tonal st" data-act="vl_rqok" data-id="${q.id}">${t('vl_accept')}</button></span></div>`}).join('')}</div>`:'')+
  `<div class="list">${up.map(s=>{const r=role(s);return`<div class="li vl_mrow">${DB(s.s)}<span class="grow"><div class="t-body-l">${esc(r.name)}</div><div class="t-body-m muted num">${esc(tr(s))} · ${t('vl_filled_of',{a:filled(s),b:s.need})}</div>${bar(filled(s),s.need)}</span><span class="vl_act">
  ${IB('vl_roster','group',t('vl_roster'),{id:s.id})}${openN(s)?IB('vl_fill','person_add',t('vl_fill'),{id:s.id}):''}${IB('vl_remind','notifications',t('vl_remind'),{id:s.id})}</span></div>`}).join('')||`<div class="empty">${t('vl_e_shifts')}</div>`}</div>`}
 return '<div class="vl_root">'+deptHead(H1(esc(o.name)),'vl_back')+`<div class="card outlined vl_info">
  ${kv('event_repeat',t('vl_when'),esc(o.rec?recTxt(o):up[0]?fFull(up[0].s):t('vl_past')))}${o.loc?kv('location_on',t('vl_where'),esc(o.loc)):''}${tm?kv(tm.icon,t('vl_team'),esc(tm.name)):''}
  <div class="vl_tags">${fillTag(up)}${o.roles.some(r=>r.kids)?`<span class="tag neutral">${ms('shield')}${t('vl_needs_check')}</span>`:''}${o.waiver?`<span class="tag neutral">${ms('draw')}${t('vl_waiver_req')}</span>`:''}</div></div>
  <div class="vl_modebar">${canE()?SEG(st.mode,['signup','manage'],'vl_mode','vl_m_'):''}<span class="t-body-m muted">${t(st.mode==='signup'?'vl_pick_help':'vl_manage_help')}</span></div>${body}</div>`}
function slotRow(s){const r=role(s),mine=mySu(s),full=openN(s)<=0,on=st.sel.includes(s.id);
 const inner=`<span class="grow"><div class="t-body-l">${esc(r.name)}</div><div class="t-body-m muted num">${esc(tr(s))} · ${t('vl_filled_of',{a:filled(s),b:s.need})}${r.kids?' · '+t('vl_needs_check'):''}</div>${bar(filled(s),s.need)}</span>`;
 if(mine)return`<div class="li"><span class="lead pri">${ms('check')}</span>${inner}<span class="tag ok">${t('vl_youre_in')}</span></div>`;
 if(full)return`<div class="li"><span class="lead lo">${ms('block')}</span>${inner}<span class="tag neutral">${t('vl_full')}</span></div>`;
 return`<button class="li st" data-act="vl_pick" data-id="${s.id}" aria-pressed="${on}"><span class="vl_cbw"><span class="cb ${on?'on':''}">${on?ms('check'):''}</span></span>${inner}<span class="tag ${on?'ok':'warn'}">${on?t('vl_selected'):t('vl_left_n',{n:openN(s)})}</span></button>`}

function mineTab(){const l=LM();if(!l.data)return l.status==='error'?MH.errorView(l.error,'vl_retry'):MH.loadingView();
 const ids=myIds();const me=vol(ids[0]);
 if(!me)return EV('badge','vl_e_me','vl_e_me_s',`<button class="btn tonal st" data-act="vl_tab" data-v="opps">${t('vl_find')}</button>`);
 const list=M.shifts.filter(s=>upcoming(s)&&mySu(s)).sort((a,b)=>a.s-b.s);const tot=totalH(me.id),nm=nextMile(tot);
 return`<div class="card vl_me">${AV(me)}<div class="grow"><div class="t-body-s muted">${t('vl_viewing_as')}</div><div class="t-title-m">${esc(vn(me))}</div>
  <div class="t-body-m muted num">${t('vl_me_hours',{m:fmtH(monthH(me.id)),t:fmtH(tot)})}</div>${nm?`<div style="margin-top:8px">${bar(tot,nm)}<div class="t-body-s muted num" style="margin-top:4px">${t('vl_to_mile',{n:fmtH(nm-tot),m:nm})}</div></div>`:''}</div></div>
 <div class="section-h section"><h2 class="t-title-m vl_h">${t('vl_upcoming')}</h2></div>
 ${list.length?`<div class="list">${list.map(s=>{const r=role(s),x=mySu(s);return`<div class="li vl_mrow">${DB(s.s)}<span class="grow"><div class="t-body-l">${esc(oName(s))}</div><div class="t-body-m muted num">${esc(r.name)} · ${esc(fDay(s.s))} · ${esc(tr(s))}</div></span>${x.st==='signed'?`<button class="btn text st" data-act="vl_cancel" data-id="${x.id}" data-v="${x.v}" data-sh="${s.id}">${t('vl_cancel_shift')}</button>`:''}</div>`}).join('')}</div>`:EV('event_available','vl_no_mine','',`<button class="btn tonal st" data-act="vl_tab" data-v="opps">${t('vl_find')}</button>`)}`}

const todayShifts=()=>M.shifts.filter(s=>same(s.s,new Date())).sort((a,b)=>a.s-b.s);
function ciTab(){if(!todayShifts().length)return EV('how_to_reg','vl_no_today','vl_no_today_s');
 return`<div class="vl_kiosk"><div><div class="t-label-l">${t('vl_today')}</div><h2 class="t-title-l vl_h num">${esc(fFull(new Date()))}</h2><div class="t-body-m">${t('vl_ci_help')}</div></div>
 <label class="search">${ms('search')}<input id="vl_ciq" type="search" value="${esc(st.ciq)}" placeholder="${t('vl_find_name')}" aria-label="${t('vl_find_name')}" autocomplete="off"></label></div>
 <div id="vl_cilist">${ciList()}</div>`}
function ciList(){const q=st.ciq.toLowerCase();const ts=todayShifts();
 return ts.map(s=>{const r=role(s);const rows=s.su.filter(x=>!q||vn(vol(x.v)).toLowerCase().includes(q));const inN=s.su.filter(x=>x.st==='in'||x.st==='out').length;
  return`<section class="section"><div class="section-h vl_wrapr"><div><h2 class="t-title-m vl_h">${esc(r.name)} · ${esc(oName(s))}</h2><div class="t-body-m muted num">${esc(tr(s))} · ${t('vl_in_of',{a:inN,b:s.su.length})}</div></div>
  ${s.su.some(x=>x.st==='signed')?`<button class="btn text st" data-act="vl_nsall" data-id="${s.id}">${t('vl_ns_all')}</button>`:''}</div>
  <div class="list">${rows.map(x=>suRow(s,x)).join('')||`<div class="empty">${t(s.su.length?'vl_no_match':'vl_nobody')}</div>`}</div></section>`}).join('')}
function suRow(s,x,ctx=''){const v=vol(x.v)||{n:'?',cl:{s:'hidden'}},r=role(s),block=r.kids&&!canKids(v);const da=dataAttrs({id:x.id,sh:s.id,v:x.v,...(ctx?{dlg:ctx}:{})});
 let right;
 if(x.st==='signed')right=block?`<span class="tag bad">${ms('gpp_bad')}${t('vl_cl_needed')}</span>`:`<button class="btn tonal st" data-act="vl_ci" ${da}>${t('vl_checkin')}</button>${IB('vl_ns','person_off',t('vl_noshow'),{id:x.id,sh:s.id,v:x.v})}`;
 else if(x.st==='in')right=`<button class="btn outlined st" data-act="vl_co" ${da}>${t('vl_checkout')}</button>`;
 else if(x.st==='out')right=`<span class="tag ok">${ms('done_all')}${t('vl_done_h',{h:fmtH(hrsOf(s))})}</span>`;
 else right=`<span class="tag bad">${t('vl_noshow')}</span><button class="btn text st" data-act="vl_undo" ${da}>${t('vl_undo')}</button>`;
 const sub=x.st==='in'&&x.at?t('vl_in_at',{t:fTime(x.at)}):x.st==='signed'?t('vl_signed'):'';
 return`<div class="li vl_mrow">${AV(v)}<span class="grow"><div class="t-body-l">${esc(vn(v))}</div>${sub?`<div class="t-body-m muted num">${esc(sub)}</div>`:''}</span><span class="vl_act">${right}</span></div>`}

function peopleTab(){if(!M.vols.length)return EV('diversity_3','vl_e_vols','vl_e_vols_s',canE()?BTN('vl_edit','person_add','vl_add_vol'):'');
 const fs=['all',...(canE()?['kids','exp']:[]),'b','s'];if(!fs.includes(st.pf))st.pf='all';
 return`<label class="search">${ms('search')}<input id="vl_pq" type="search" value="${esc(st.pq)}" placeholder="${t(canE()?'vl_search_vol':'vl_search_vol_v')}" aria-label="${t('vl_search_vol')}" autocomplete="off"></label>
 <div class="chips" style="margin-top:12px">${CHIPS(st.pf,fs,'vl_pf','vl_pf_')}</div>
 <div id="vl_plist" style="margin-top:12px">${peopleList()}</div>`}
function peopleList(){const q=st.pq.toLowerCase();const F={all:()=>true,kids:canKids,exp:v=>['expiring','expired'].includes(clStat(v)),b:v=>v.g==='b',s:v=>v.g==='s'};
 const list=M.vols.filter(F[st.pf]||F.all).filter(v=>!q||[v.n,v.email,...v.sk.map(k=>SK[k].en+' '+SK[k].ar)].join(' ').toLowerCase().includes(q));
 return`<div class="list">${list.map(v=>`<button class="li st" data-act="vl_vol" data-id="${v.id}">${AV(v)}<span class="grow"><div class="t-body-l">${esc(vn(v))}</div><div class="t-body-m muted vl_ell">${esc(v.tm.map(team).filter(Boolean).map(x=>x.name).join(' · ')||t('vl_no_team'))}</div><div class="skills">${clTag(v)}${v.sk.slice(0,2).map(k=>`<span class="tag neutral">${E(SK[k])}</span>`).join('')}</div></span><span class="t-label-m muted num">${t('vl_h_n',{n:fmtH(monthH(v.id))})}</span></button>`).join('')||`<div class="empty">${t('vl_no_match')}</div>`}</div>`}

function teamsTab(){if(!M.teams.length)return EV('groups','vl_e_teams','vl_e_teams_s',canE()?BTN('vl_newteam','group_add','vl_new_team'):'');
 return`<div class="team-grid">${M.teams.map(x=>{const mem=M.vols.filter(v=>v.tm.includes(x.id)),ld=vol(x.lead);const op=M.shifts.filter(s=>upcoming(s)&&(opp(s.o)||{}).team===x.id).reduce((a,s)=>a+openN(s),0);
 return`<button class="vl_card st" data-act="vl_team" data-id="${x.id}"><div class="vl_ctop"><span class="lead sq pri">${ms(x.icon)}</span><span class="grow"><h2 class="t-title-m vl_h">${esc(x.name)}</h2><div class="t-body-m muted">${t('vl_members_n',{n:mem.length})}${ld?' · '+esc(t('vl_lead_x',{n:vn(ld)})):''}</div></span></div>
 <div class="vl_foot"><span class="vl_av">${mem.slice(0,5).map(AV).join('')}</span>${x.g?`<span class="tag info">${t(x.g==='b'?'vl_brothers':'vl_sisters')}</span>`:''}</div>
 <div class="t-body-s muted">${op?t('vl_team_open',{n:op}):t('vl_team_ok')}</div></button>`}).join('')}</div>`}

function hoursTab(){const p=pend();const ap=M.hours.filter(h=>h.st==='approved').slice(0,30);const ed=canE();
 const row=(h,act)=>{const v=vol(h.v),o=h.o?opp(h.o):null;return`<div class="li vl_mrow">${AV(v)}<span class="grow"><div class="t-body-l">${esc(vn(v))} · <span class="num">${t('vl_h_n',{n:fmtH(h.h)})}</span></div><div class="t-body-m muted vl_ell">${esc(o?o.name:(h.note||t('vl_general')))} · ${esc(fDay(h.d))}</div></span>${act?(ed?`<span class="vl_act">${IB('vl_rej','close',t('vl_reject'),{id:h.id})}<button class="btn tonal has-icon st" data-act="vl_appr" data-id="${h.id}">${ms('check')}${t('vl_approve')}</button></span>`:`<span class="tag warn">${t('vl_hs_pending')}</span>`):`<span class="tag ok">${t('vl_approved')}</span>`}</div>`};
 const list=st.hseg==='pending'?p:ap;
 return`<div class="vl_modebar">${SEG(st.hseg,['pending','approved'],'vl_hseg','vl_hs_')}${ed&&st.hseg==='pending'&&p.length>1?`<button class="btn text has-icon st" data-act="vl_apprall">${ms('done_all')}${t('vl_appr_all',{n:p.length})}</button>`:''}</div>
 <p class="t-body-m muted">${t(st.hseg==='pending'?'vl_hs_help':'vl_ha_help')}</p>
 ${list.length?`<div class="list">${list.map(h=>row(h,st.hseg==='pending')).join('')}</div>`:EV('schedule',st.hseg==='pending'?'vl_no_pending':'vl_e_hours',st.hseg==='pending'?'':'vl_e_hours_s',ed&&st.hseg!=='pending'?BTN('vl_log','more_time','vl_log'):'')}`}

function recTab(){const m=st.rseg==='month';const rows=M.vols.map(v=>({v,h:m?monthH(v.id):totalH(v.id)})).filter(r=>r.h>0).sort((a,b)=>b.h-a.h).slice(0,10);const top=rows[0]?rows[0].h:1;
 const totals=M.vols.map(v=>({v,t:totalH(v.id),b:totalH(v.id)-monthH(v.id)}));
 const near=totals.filter(x=>{const n=nextMile(x.t);return x.t>0&&n&&n-x.t<=5}).sort((a,b)=>(nextMile(a.t)-a.t)-(nextMile(b.t)-b.t));
 const hit=totals.filter(x=>MILES.some(ml=>x.b<ml&&x.t>=ml));
 const recent=[...hit.map(x=>[x,1]),...near.map(x=>[x,0])].slice(0,6);
 return MINI([[fmtH(orgMonth()),t('vl_t_hours')],[M.vols.filter(v=>monthH(v.id)>0).length,t('vl_served')],[hit.length,t('vl_ms_month')]])+
 `<div class="cols"><section class="section"><div class="section-h"><h2 class="t-title-m vl_h">${t('vl_board')}</h2>${SEG(st.rseg,['month','all'],'vl_rseg','vl_rs_')}</div>
 ${rows.length?`<div class="list">${rows.map((r,i)=>`<div class="li"><span class="vl_rank num ${i<3?'top':''}">${i+1}</span>${AV(r.v)}<span class="grow"><div class="t-body-l">${esc(vn(r.v))}</div>${bar(r.h,top)}</span><span class="t-label-l num">${t('vl_h_n',{n:fmtH(r.h)})}</span></div>`).join('')}</div>`:EV('leaderboard','vl_e_board','vl_e_board_s')}</section>
 <section class="section"><div class="section-h"><h2 class="t-title-m vl_h">${t('vl_miles')}</h2></div><div class="vl_badges">${MILES.map(ml=>{const n=totals.filter(x=>x.t>=ml).length;return`<div class="vl_badge ${n?'on':''}">${ms('military_tech',n?'fill':'')}<b class="num">${ml}</b><span class="t-body-s muted">${t('vl_reached_n',{n})}</span></div>`}).join('')}</div>
 ${recent.length?`<div class="section-h" style="margin-top:20px"><h3 class="t-title-s vl_h">${t('vl_near')}</h3></div><div class="list">${recent.map(([x,h])=>`<div class="li vl_mrow">${AV(x.v)}<span class="grow"><div class="t-body-l">${esc(vn(x.v))}</div><div class="t-body-m muted num">${h?t('vl_hit_x',{m:MILES.filter(ml=>x.b<ml&&x.t>=ml).pop()}):t('vl_near_x',{n:fmtH(nextMile(x.t)-x.t),m:nextMile(x.t)})}</div></span></div>`).join('')}</div>`:''}</section></div>`}

/* ---------- dialogs ---------- */
function signupDlg(e={}){st.redraw=()=>signupDlg(e);const list=st.sel.map(shift).filter(Boolean);const needW=list.some(s=>(opp(s.o)||{}).waiver);const kids=list.some(s=>role(s).kids);
 openDlg(head(t('vl_su_title'))+`<div class="dlg-body vl_db"><div class="t-label-l vl_flbl">${t('vl_su_slots',{n:list.length})}</div>
 <div class="list vl_sum">${list.map(s=>`<div class="li"><span class="lead sq ter">${ms((opp(s.o)||{icon:"event"}).icon)}</span><span class="grow"><div class="t-body-l">${esc(role(s).name)}</div><div class="t-body-m muted num">${esc(oName(s))} · ${esc(fDay(s.s))} · ${esc(tr(s))}</div></span></div>`).join('')}</div>
 <div class="form" style="margin-top:20px">${tf('name',t('vl_name'),{err:e.name,a:'autocomplete="name" data-autofocus'})}${tf('email',t('vl_email'),{type:'email',err:e.email,help:t('vl_email_help'),a:'autocomplete="email"'})}${tf('ph',t('vl_phone_opt'),{type:'tel',err:e.ph,a:'autocomplete="tel"'})}
 ${kids?`<div class="phone-note vl_note">${ms('shield')}<div class="t-body-m">${t('vl_kids_warn')}</div></div>`:''}
 ${needW?`<div class="vl_waiver ${e.waiver?'err':''}"><div class="t-body-s muted">${t('vl_waiver_txt')}</div><button type="button" class="check-row st" data-act="vl_waiver" role="checkbox" aria-checked="${!!st.f.waiver}"><span class="cb ${st.f.waiver?'on':''}">${st.f.waiver?ms('check'):''}</span><span class="t-body-m">${t('vl_waiver_ok')}</span></button>${e.waiver?`<div class="t-body-s vl_errt">${esc(e.waiver)}</div>`:''}</div>`:''}
 </div></div><div class="dlg-foot"><button class="btn text st" data-act="closeDlg">${t('vl_back')}</button><button class="btn filled st" data-act="vl_submit">${t('vl_confirm_su')}</button></div>`)}
function doneDlg(added){st.redraw=null;openDlg(head(t('vl_su_done_t'))+`<div class="dlg-body vl_db" style="text-align:center"><div class="success-ic">${ms('mark_email_read')}</div><div class="t-title-l">${t('vl_su_done',{n:added.length})}</div><p class="t-body-m muted">${t('vl_su_remind')}</p>
 <div class="list vl_sum" style="text-align:start">${added.map(s=>`<div class="li">${DB(s.s)}<span class="grow"><div class="t-body-l">${esc(role(s).name)}</div><div class="t-body-m muted num">${esc(oName(s))} · ${esc(tr(s))}</div></span></div>`).join('')}</div></div>
 <div class="dlg-foot"><button class="btn filled st" data-act="closeDlg">${t('vl_done')}</button></div>`)}
function confirmDlg(title,body,btn,act,data){st.redraw=null;openDlg(head(esc(title))+`<div class="dlg-body vl_db"><p class="t-body-l" style="margin:0">${esc(body)}</p></div><div class="dlg-foot"><button class="btn text st" data-act="closeDlg">${t('vl_keep')}</button><button class="btn filled st" data-act="${act}" ${dataAttrs(data)}>${esc(btn)}</button></div>`)}
function rosterDlg(id){const s=shift(id);if(!s)return closeDlg();st.redraw=()=>rosterDlg(id);const soon=s.s<=new Date(Date.now()+12*36e5);
 openDlg(head(esc(role(s).name)+' · '+esc(fDay(s.s)))+`<div class="dlg-body vl_db"><p class="t-body-m muted" style="margin-top:0">${esc(oName(s))} · ${esc(tr(s))} · ${t('vl_filled_of',{a:filled(s),b:s.need})}</p>
 <div class="list">${s.su.map(x=>soon?suRow(s,x,'roster'):`<div class="li vl_mrow">${AV(vol(x.v))}<span class="grow"><div class="t-body-l">${esc(vn(vol(x.v)))}</div><div class="t-body-m muted">${esc((vol(x.v)||{}).ph||'')}</div></span>${IB('vl_surm','person_remove',t('vl_remove'),{id:x.id})}</div>`).join('')||`<div class="empty">${t('vl_nobody')}</div>`}</div></div>
 <div class="dlg-foot">${openN(s)?`<button class="btn text st" data-act="vl_fill" data-id="${s.id}">${t('vl_fill')}</button>`:''}<button class="btn filled st" data-act="closeDlg">${t('vl_done')}</button></div>`)}
function fillDlg(id){const s=shift(id);if(!s)return closeDlg();const o=opp(s.o)||{},r=role(s);st.redraw=()=>fillDlg(id);const wd=s.s.getDay();
 const cand=M.vols.filter(v=>!s.su.some(x=>x.v===v.id)).map(v=>({v,sc:(v.tm.includes(o.team)?2:0)+(v.av.includes(wd)?1:0),ok:!r.kids||canKids(v)})).sort((a,b)=>(b.ok-a.ok)||(b.sc-a.sc)).slice(0,10);
 openDlg(head(t('vl_fill'))+`<div class="dlg-body vl_db"><div class="phone-note">${ms('person_search')}<div><div class="t-title-s">${esc(r.name)} · ${esc(fDay(s.s))}</div><div class="t-body-m muted num">${t('vl_open_n',{n:openN(s)})} · ${t('vl_fill_help')}</div></div></div>
 <div class="list">${cand.map(c=>`<div class="li vl_mrow">${AV(c.v)}<span class="grow"><div class="t-body-l">${esc(vn(c.v))}</div><div class="skills">${c.v.tm.includes(o.team)?`<span class="tag info">${t('vl_on_team')}</span>`:''}${c.v.av.includes(wd)?`<span class="tag neutral">${t('vl_avail_day')}</span>`:''}${c.ok?'':`<span class="tag bad">${t('vl_cl_needed')}</span>`}</div></span><span class="vl_act">${c.ok&&openN(s)?`<button class="btn tonal st" data-act="vl_assign" data-v="${c.v.id}" data-sh="${s.id}">${t('vl_assign')}</button>`:''}</span></div>`).join('')||`<div class="empty">${t('vl_no_cand')}</div>`}</div></div>
 <div class="dlg-foot"><button class="btn filled st" data-act="closeDlg">${t('vl_done')}</button></div>`)}
function remindDlg(id,e={}){const s=shift(id);st.redraw=()=>remindDlg(id,e);
 openDlg(head(t('vl_remind'))+`<div class="dlg-body vl_db"><div class="phone-note">${ms('notifications')}<div><div class="t-title-s">${esc(role(s).name)} · ${esc(fDay(s.s))}</div><div class="t-body-m muted">${t('vl_rem_to',{n:s.su.filter(x=>x.st!=='noshow').length})}</div></div></div>
 <div class="phone-note vl_note" style="margin-bottom:16px">${ms('info')}<div class="t-body-m">${t('vl_not_connected')}</div></div>
 <div class="form">${chipSet('ch',[['email',t('vl_ch_email')],['sms',t('vl_ch_sms')]],t('vl_send_by'))}${e.ch?`<div class="t-body-s vl_errt">${esc(e.ch)}</div>`:''}${ta('msg',t('vl_message'),{err:e.msg})}</div></div>${foot(t('vl_save_rem'),'vl_remindok',{id})}`)}
function volDlg(id){const v=vol(id);if(!v)return;st.redraw=null;const tot=totalH(id);const pv=v.priv;
 openDlg(head(esc(vn(v)))+`<div class="dlg-body vl_db"><div class="vl_ph">${AV(v)}<div><div class="t-title-l">${esc(vn(v))}</div><div class="vl_tags">${clTag(v)}${v.g?`<span class="tag neutral">${t(v.g==='b'?'vl_brother':'vl_sister')}</span>`:''}</div></div></div>
 ${pv?kv('mail',t('vl_email'),esc(v.email||'—'))+kv('call',t('vl_phone'),esc(v.ph||'—')):''}
 ${kv('calendar_month',t('vl_avail'),esc(v.av.map(d=>L(DAYS[d])).join(' · ')||'—'))}
 ${kv('construction',t('vl_skills'),`<div class="skills">${v.sk.map(k=>`<span class="tag neutral">${E(SK[k])}</span>`).join('')||'—'}</div>`)}
 ${kv('interests',t('vl_interests'),`<div class="skills">${v.in.map(k=>`<span class="tag neutral">${E(IN[k])}</span>`).join('')||'—'}</div>`)}
 ${kv('groups',t('vl_teams'),esc(v.tm.map(team).filter(Boolean).map(x=>x.name).join(' · ')||t('vl_no_team')))}
 ${pv?kv('emergency',t('vl_ec'),esc(v.ec.n?[v.ec.n,v.ec.r?t('vl_rel_'+v.ec.r):'',v.ec.ph].filter(Boolean).join(' · '):'—'))
  +kv('shield',t('vl_clearance'),esc(t('vl_cl_'+clStat(v)))+(v.cl.exp?' · '+esc(t('vl_exp_on',{d:fFull(v.cl.exp)})):v.cl.at?' · '+esc(t('vl_sub_on',{d:fDay(v.cl.at)})):''))
  +kv('draw',t('vl_waiver'),esc(t(v.waiver?'vl_waiver_yes':'vl_waiver_no'))):`<div class="phone-note vl_note">${ms('lock')}<div class="t-body-m">${t('vl_private_note')}</div></div>`}
 <div class="mini-stats"><div><b class="num">${fmtH(monthH(id))}</b><span>${t('vl_t_hours')}</span></div><div><b class="num">${fmtH(tot)}</b><span>${t('vl_total')}</span></div><div><b class="num">${MILES.filter(m=>tot>=m).pop()||0}</b><span>${t('vl_mile')}</span></div></div></div>
 ${canE()&&pv?`<div class="dlg-foot"><button class="btn tonal st" data-act="vl_clr" data-id="${id}">${t('vl_upd_cl')}</button><button class="btn filled st" data-act="vl_edit" data-id="${id}">${t('vl_edit')}</button></div>`:''}`)}
function editDlg(id,e={}){st.redraw=()=>editDlg(id,e);
 openDlg(head(t(id?'vl_edit_vol':'vl_add_vol'))+`<div class="dlg-body vl_db"><div class="form">${tf('name',t('vl_name'),{err:e.name,a:'data-autofocus'})}${tf('email',t('vl_email'),{type:'email',err:e.email})}${tf('ph',t('vl_phone_opt'),{type:'tel',err:e.ph})}
 ${segF('g',[['b',t('vl_brother')],['s',t('vl_sister')]])}
 ${chipSet('sk',Object.keys(SK).map(k=>[k,L(SK[k])]),t('vl_skills'))}${chipSet('in',Object.keys(IN).map(k=>[k,L(IN[k])]),t('vl_interests'))}${chipSet('av',DAYS.map((d,i)=>[i,L(d)]),t('vl_avail'))}${M.teams.length?chipSet('tm',M.teams.map(x=>[x.id,x.name]),t('vl_teams')):''}
 <div class="t-title-s">${t('vl_ec')}</div>${tf('ecn',t('vl_ec_name'),{err:e.ecn})}<div class="row2">${tf('ecp',t('vl_phone'),{type:'tel',err:e.ecp})}${sel('ecr',t('vl_rel'),REL.map(r=>[r,t('vl_rel_'+r)]))}</div></div></div>${foot(t('vl_save'),'vl_save',{id:id||''})}`)}
function clrDlg(id,e={}){const v=vol(id);st.redraw=()=>clrDlg(id,e);const s=st.f.cls;
 openDlg(head(t('vl_upd_cl'))+`<div class="dlg-body vl_db"><div class="phone-note">${ms('shield')}<div class="t-body-m">${t('vl_cl_info')}</div></div><div class="form">
 <div class="t-title-s">${esc(vn(v))}</div>${sel('cls',t('vl_status'),[['none',t('vl_cl_none')],['pending',t('vl_cl_pending')],['cleared',t('vl_cl_cleared')]])}
 ${s==='cleared'?tf('exp',t('vl_exp_date'),{type:'date',err:e.exp,help:t('vl_exp_help')}):s==='pending'?tf('at',t('vl_sub_date'),{type:'date',err:e.at}):''}</div></div>${foot(t('vl_save'),'vl_clrok',{id})}`)}
function teamDlg(id){const x=team(id);if(!x)return closeDlg();st.redraw=()=>teamDlg(id);const mem=M.vols.filter(v=>v.tm.includes(id));const others=M.vols.filter(v=>!v.tm.includes(id)&&(!x.g||!v.g||v.g===x.g));const ed=canE();
 openDlg(head(esc(x.name))+`<div class="dlg-body vl_db"><div class="vl_tags" style="margin-bottom:12px">${x.g?`<span class="tag info">${t(x.g==='b'?'vl_brothers':'vl_sisters')}</span>`:''}<span class="tag neutral">${t('vl_members_n',{n:mem.length})}</span></div>
 <div class="list">${mem.map(v=>`<div class="li vl_mrow">${AV(v)}<span class="grow"><div class="t-body-l">${esc(vn(v))}${x.lead===v.id?` <span class="tag ok">${t('vl_lead')}</span>`:''}</div></span>${ed?`<span class="vl_act">${x.lead!==v.id?IB('vl_tmlead','star',t('vl_make_lead'),{t:id,v:v.id}):''}${IB('vl_tmrm','person_remove',t('vl_remove'),{t:id,v:v.id})}</span>`:''}</div>`).join('')||`<div class="empty">${t('vl_nobody')}</div>`}</div>
 ${ed&&others.length?`<div class="vl_addrow">${sel('tmv',t('vl_add_member'),[['',t('vl_choose')],...others.map(v=>[v.id,vn(v)])])}<button class="btn tonal st" data-act="vl_tmadd" data-t="${id}">${t('vl_add')}</button></div>`:''}</div>
 <div class="dlg-foot"><button class="btn filled st" data-act="closeDlg">${t('vl_done')}</button></div>`)}
function newTeamDlg(e={}){st.redraw=()=>newTeamDlg(e);
 openDlg(head(t('vl_new_team'))+`<div class="dlg-body vl_db"><div class="form">${tf('tn',t('vl_team_name'),{err:e.tn,help:t('vl_team_name_h'),a:'data-autofocus'})}${segF('tg',[['',t('vl_everyone')],['b',t('vl_brothers')],['s',t('vl_sisters')]])}
 <div><div class="t-label-l vl_flbl">${t('vl_icon')}</div><div class="chips vl_wrap">${ICONS.map(i=>`<button type="button" class="chip st vl_ic ${st.f.ti===i?'on':''}" data-act="vl_fseg" data-g="ti" data-k="${i}" aria-pressed="${st.f.ti===i}" aria-label="${t('vl_icon')}">${ms(i)}</button>`).join('')}</div></div>
 ${M.vols.length?sel('tl',t('vl_lead'),vOpts(t('vl_none_yet'))):''}</div></div>${foot(t('vl_create'),'vl_teamok')}`)}
function logDlg(e={}){st.redraw=()=>logDlg(e);
 openDlg(head(t('vl_log'))+`<div class="dlg-body vl_db"><div class="form">${sel('lv',t('vl_volunteer'),vOpts(t('vl_choose')),e.lv)}${sel('lo',t('vl_opportunity'),[['',t('vl_general')],...M.opps.map(o=>[o.id,o.name])])}
 <div class="row2">${tf('ld',t('vl_date'),{type:'date',err:e.ld,a:`max="${iso(new Date())}"`})}${tf('lh',t('vl_hours'),{type:'number',err:e.lh,help:e.lh?'':t('vl_hours_h'),a:'min="0.5" max="16" step="0.5" inputmode="decimal"'})}</div>${ta('ln',t('vl_notes_opt'))}</div></div>${foot(t('vl_save'),'vl_logok')}`)}
function walkDlg(e={}){st.redraw=()=>walkDlg(e);const ts=todayShifts();
 openDlg(head(t('vl_walkup'))+`<div class="dlg-body vl_db"><p class="t-body-m muted" style="margin-top:0">${t('vl_walk_help')}</p><div class="form">${sel('wv',t('vl_volunteer'),vOpts(t('vl_choose')),e.wv)}${sel('ws',t('vl_shift'),[['',t('vl_choose')],...ts.map(s=>[s.id,role(s).name+' · '+tr(s)])],e.ws)}</div></div>${foot(t('vl_checkin'),'vl_walkok')}`)}
function oppDlg(e={}){st.redraw=()=>oppDlg(e);const f=st.f;
 openDlg(head(t('vl_new_opp'))+`<div class="dlg-body vl_db"><div class="form">${tf('on',t('vl_opp_name'),{err:e.on,help:t('vl_opp_name_h'),a:'data-autofocus'})}
 ${segF('ot',[['one',t('vl_one')],['rec',t('vl_weekly')]])}
 <div class="row2">${tf('od',t(f.ot==='rec'?'vl_first_date':'vl_date'),{type:'date',err:e.od})}${f.ot==='rec'?tf('ow',t('vl_weeks'),{type:'number',err:e.ow,a:'min="2" max="12"'}):tf('oloc',t('vl_where'))}</div>
 <div class="row2">${tf('os',t('vl_start'),{type:'time',err:e.os})}${tf('oe',t('vl_end'),{type:'time',err:e.oe})}</div>
 ${f.ot==='rec'?tf('oloc',t('vl_where')):''}${M.teams.length?sel('otm',t('vl_team'),[['',t('vl_none_yet')],...M.teams.map(x=>[x.id,x.name])]):''}
 <div><div class="t-title-s">${t('vl_roles')}</div><div class="t-body-s muted">${t('vl_roles_h')}</div></div>
 ${[1,2,3].map(i=>`<div class="vl_rolerow">${tf('rn'+i,t('vl_role_n',{n:i}),{err:i===1?e.rn:null})}${tf('rs'+i,t('vl_spots'),{type:'number',err:i===1?e.rs:null,a:'min="1" max="99"'})}</div>`).join('')}
 <div class="switch-row"><div><div class="t-body-l">${t('vl_kids_sw')}</div><div class="t-body-s muted">${t('vl_kids_sw_h')}</div></div><button type="button" class="switch ${f.kids?'on':''}" role="switch" aria-checked="${!!f.kids}" data-act="vl_fsw" data-g="kids" aria-label="${t('vl_kids_sw')}"></button></div>
 <div class="switch-row"><div><div class="t-body-l">${t('vl_waiver_sw')}</div><div class="t-body-s muted">${t('vl_waiver_sw_h')}</div></div><button type="button" class="switch ${f.wv?'on':''}" role="switch" aria-checked="${!!f.wv}" data-act="vl_fsw" data-g="wv" aria-label="${t('vl_waiver_sw')}"></button></div>
 </div></div>${foot(t('vl_publish'),'vl_oppok')}`)}

/* ---------- actions ---------- */
const INV=['volunteers.'];
const run=(op,vars,el,success,icon)=>MH.mutate(op,vars,{btn:el,success,icon,invalidate:INV});
const after=()=>{st.redraw&&MH.$('#dlg').classList.contains('on')&&st.redraw()};
const busy=async(el,fn)=>{if(el)el.disabled=true;try{await fn();return true}catch(e){snack(e.message||t('vl_err'),'error');return false}finally{MH.invalidate('volunteers.');render();if(el&&el.isConnected)el.disabled=false}};
const A={
 vl_retry:()=>{MH.invalidate('volunteers.');render()},
 vl_tab:d=>{closeDlg();st.tab=d.v;st.page='main';if(MH.view!=='volunteers')go('volunteers');else render();const o=MH.$('.tab.on');o&&o.scrollIntoView({inline:'center',block:'nearest'})},
 vl_chip:d=>{st.chip=d.v;render()},
 vl_opp:d=>{closeDlg();st.page='opp';st.oppId=d.id;st.sel=[];st.mode='signup';go('volunteers')},
 vl_back:()=>{st.page='main';st.sel=[];render();window.scrollTo(0,0)},
 vl_mode:d=>{st.mode=d.v;render()},
 vl_pick:d=>{const i=st.sel.indexOf(d.id);i<0?st.sel.push(d.id):st.sel.splice(i,1);render()},
 vl_selclr:()=>{st.sel=[];render()},
 vl_go:()=>{const u=MH.user||{};st.f={name:u.displayName||'',email:u.email||'',ph:'',waiver:false};signupDlg()},
 vl_waiver:()=>{st.f.waiver=!st.f.waiver;st.redraw()},
 vl_submit:async(d,el)=>{const f=st.f,e={};const list=st.sel.map(shift).filter(Boolean);const name=String(f.name||'').trim(),email=String(f.email||'').trim();
  if(name.length<2)e.name=t('vl_e_name');if(!emailOk(email))e.email=t('vl_e_email');if(!phoneOk(f.ph))e.ph=t('vl_e_phone');
  if(list.some(s=>(opp(s.o)||{}).waiver)&&!f.waiver)e.waiver=t('vl_e_waiver');
  if(Object.keys(e).length)return signupDlg(e);
  const added=[];const ok=await busy(el,async()=>{for(const s of list){await MH.db.m('VlPublicSignUp',{shiftId:s.id,name,email,phone:String(f.ph||'').trim(),waiver:!!f.waiver});added.push(s)}});
  st.sel=[];if(ok)doneDlg(added)},
 vl_cancel:d=>{const s=shift(d.sh);if(!s)return;confirmDlg(t('vl_cancel_q'),t('vl_cancel_body',{r:role(s).name,d:fDay(s.s)}),t('vl_cancel_shift'),'vl_cancelok',{id:d.id,v:d.v})},
 vl_cancelok:async(d,el)=>{const r=await run('VlCancelMyShift',{id:d.id,volunteerId:d.v},el,t('vl_cancelled'),'event_busy');if(r)closeDlg()},
 vl_ci:async(d,el)=>{const s=shift(d.sh),v=vol(d.v);if(s&&v&&role(s).kids&&!canKids(v))return snack(t('vl_e_kids'),'error');if(await run('VlCheckIn',{id:d.id},el,t('vl_ci_ok',{n:vn(v)}),'how_to_reg'))after()},
 vl_co:async(d,el)=>{const s=shift(d.sh);const h=hrsOf(s);if(await run('VlCheckOut',{id:d.id,volunteerId:d.v,oppId:s.o,hours:h},el,t('vl_co_ok',{n:vn(vol(d.v)),h:fmtH(h)}),'logout'))after()},
 vl_ns:async(d,el)=>{if(await run('VlSetSignupStatus',{id:d.id,status:'noshow'},el,t('vl_ns_ok',{n:vn(vol(d.v))}),'person_off'))after()},
 vl_undo:async(d,el)=>{if(await run('VlSetSignupStatus',{id:d.id,status:'signed'},el,t('vl_undone'),'undo'))after()},
 vl_nsall:async(d,el)=>{const s=shift(d.id);const n=s.su.filter(x=>x.st==='signed').length;await run('VlNoShowAll',{shiftId:d.id},el,t('vl_ns_all_ok',{n}),'person_off')},
 vl_surm:async(d,el)=>{if(await run('VlRemoveSignup',{id:d.id},el,t('vl_removed'),'person_remove'))after()},
 vl_walk:()=>{st.f={wv:'',ws:(todayShifts()[0]||{}).id||''};walkDlg()},
 vl_walkok:async(d,el)=>{const e={};const s=shift(st.f.ws),v=vol(st.f.wv);if(!v)e.wv=t('vl_e_pick_vol');if(!s)e.ws=t('vl_e_pick_shift');
  if(v&&s&&role(s).kids&&!canKids(v))e.wv=t('vl_e_kids');const x=v&&s&&s.su.find(y=>y.v===v.id);if(x&&x.st!=='signed')e.wv=t('vl_e_already');
  if(Object.keys(e).length)return walkDlg(e);
  const ok=await busy(el,async()=>{let id=x&&x.id;if(!id){const r=await MH.db.m('VlAssign',{shiftId:s.id,volunteerId:v.id});id=r.vlSignup_insert.id}await MH.db.m('VlCheckIn',{id})});
  if(ok){closeDlg();st.tab='ci';render();snack(t('vl_ci_ok',{n:vn(v)}),'how_to_reg')}},
 vl_roster:d=>rosterDlg(d.id),
 vl_fill:d=>fillDlg(d.id),
 vl_assign:async(d,el)=>{const s=shift(d.sh);if(!s||openN(s)<=0||s.su.some(x=>x.v===d.v))return;if(await run('VlAssign',{shiftId:d.sh,volunteerId:d.v},el,t('vl_assigned',{n:vn(vol(d.v))}),'person_add'))after()},
 vl_remind:d=>{const s=shift(d.id);st.f={ch:['email'],msg:t('vl_rem_tpl',{r:role(s).name,o:oName(s),d:fDay(s.s),t:fTime(s.s)})};remindDlg(d.id)},
 vl_remindok:async(d,el)=>{const e={};const ch=(st.f.ch||[]).slice().sort();if(!ch.length)e.ch=t('vl_e_channel');const msg=String(st.f.msg||'').trim();if(!msg)e.msg=t('vl_e_msg');else if(msg.length>1000)e.msg=t('vl_e_msg_long');if(Object.keys(e).length)return remindDlg(d.id,e);
  const s=shift(d.id);const r=await run('VlRecordReminder',{shiftId:d.id,channels:ch.join(','),message:msg,recipients:s.su.filter(x=>x.st!=='noshow').length},el,t('vl_rem_saved'),'notifications');if(r)closeDlg()},
 vl_rqok:async(d,el)=>{const q=M.reqs.find(x=>x.id===d.id);if(!q)return;const ex=M.vols.find(v=>v.email&&v.email.toLowerCase()===q.email.toLowerCase());
  await busy(el,async()=>{let vid=ex&&ex.id;
   if(!vid){const r=await MH.db.m('VlCreateVolunteer',{name:q.name,gender:'',skills:[],interests:[],availDays:[],email:q.email,phone:q.ph||null,ecName:null,ecPhone:null,ecRelation:null,waiverAt:q.waiver?new Date().toISOString():null});vid=r.vlVolunteer_insert.id}
   else if(q.waiver&&!ex.waiver)await MH.db.m('VlRecordWaiver',{volunteerId:vid});
   await MH.db.m('VlAcceptRequest',{id:q.id,volunteerId:vid,shiftId:q.sh});snack(t('vl_rq_accepted',{n:q.name}),'how_to_reg')})},
 vl_rqno:async(d,el)=>{await run('VlDeclineRequest',{id:d.id},el,t('vl_rq_declined'),'block')},
 vl_pf:d=>{st.pf=d.v;render()},
 vl_vol:d=>{if(MH.view!=='volunteers'||st.page!=='main'){st.tab='people';st.page='main';go('volunteers')}volDlg(d.id)},
 vl_edit:d=>{const v=d.id?vol(d.id):null;st.f=v?{name:vn(v),email:v.email,ph:v.ph,g:v.g,sk:[...v.sk],in:[...v.in],av:[...v.av],tm:[...v.tm],ecn:v.ec.n,ecp:v.ec.ph,ecr:v.ec.r||'spouse'}:{g:'b',sk:[],in:[],av:[],tm:[],ecr:'spouse'};editDlg(d.id||'')},
 vl_ftog:d=>{const a=st.f[d.g]=st.f[d.g]||[];const k=d.g==='av'?+d.k:d.k;const i=a.indexOf(k);i<0?a.push(k):a.splice(i,1);st.redraw&&st.redraw()},
 vl_fseg:d=>{st.f[d.g]=d.k;st.redraw&&st.redraw()},
 vl_fsw:d=>{st.f[d.g]=!st.f[d.g];st.redraw&&st.redraw()},
 vl_save:async(d,el)=>{const f=st.f,e={};const em=String(f.email||'').trim();
  if(String(f.name||'').trim().length<2)e.name=t('vl_e_name');if(!emailOk(em))e.email=t('vl_e_email');else if(M.vols.some(v=>v.email&&v.email.toLowerCase()===em.toLowerCase()&&v.id!==d.id))e.email=t('vl_e_dup');
  if(!phoneOk(f.ph))e.ph=t('vl_e_phone');if(String(f.ecn||'').trim().length<2)e.ecn=t('vl_e_ecn');if(!f.ecp||!phoneOk(f.ecp))e.ecp=t('vl_e_ecp');
  if(Object.keys(e).length)return editDlg(d.id,e);
  const nm=f.name.trim();const vars={name:nm,gender:f.g||'',skills:f.sk,interests:f.in,availDays:f.av.map(Number),email:em,phone:String(f.ph||'').trim()||null,ecName:f.ecn.trim(),ecPhone:f.ecp.trim(),ecRelation:f.ecr||null};
  const ok=await busy(el,async()=>{let id=d.id;const old=id?vol(id).tm:[];
   if(id)await MH.db.m('VlUpdateVolunteer',{id,...vars});else{const r=await MH.db.m('VlCreateVolunteer',{...vars,waiverAt:null});id=r.vlVolunteer_insert.id}
   for(const tid of f.tm.filter(x=>!old.includes(x)))await MH.db.m('VlAddTeamMember',{teamId:tid,volunteerId:id});
   for(const tid of old.filter(x=>!f.tm.includes(x)))await MH.db.m('VlRemoveTeamMember',{teamId:tid,volunteerId:id})});
  if(ok){closeDlg();if(!d.id){st.tab='people';st.pq='';st.pf='all'}snack(t(d.id?'vl_saved':'vl_vol_added',{n:nm}))}},
 vl_clr:d=>{const v=vol(d.id);st.f={cls:v.cl.s==='hidden'?'none':v.cl.s,exp:v.cl.exp?iso(v.cl.exp):'',at:v.cl.at?iso(v.cl.at):iso(new Date())};clrDlg(d.id)},
 vl_clrok:async(d,el)=>{const f=st.f,e={};let exp=null,at=null;
  if(f.cls==='cleared'){exp=pISO(f.exp);if(!exp)e.exp=t('vl_e_date');else if(exp<=today())e.exp=t('vl_e_future')}
  if(f.cls==='pending'){at=pISO(f.at);if(!at)e.at=t('vl_e_date');else if(at>today())e.at=t('vl_e_past')}
  if(Object.keys(e).length)return clrDlg(d.id,e);
  const r=await run('VlSetClearance',{volunteerId:d.id,status:f.cls,expiresOn:exp?iso(exp):null,submittedOn:at?iso(at):null},el,t('vl_cl_saved',{n:vn(vol(d.id))}),'verified_user');if(r)closeDlg()},
 vl_team:d=>{st.f={tmv:''};teamDlg(d.id)},
 vl_tmrm:async(d,el)=>{if(await run('VlRemoveTeamMember',{teamId:d.t,volunteerId:d.v},el,t('vl_removed'),'person_remove'))after()},
 vl_tmlead:async(d,el)=>{if(await run('VlSetTeamLead',{teamId:d.t,volunteerId:d.v},el,t('vl_lead_set',{n:vn(vol(d.v))}),'star'))after()},
 vl_tmadd:async(d,el)=>{const v=vol(st.f.tmv);if(!v)return snack(t('vl_e_pick_vol'),'error');st.f.tmv='';if(await run('VlAddTeamMember',{teamId:d.t,volunteerId:v.id},el,t('vl_added_x',{n:vn(v)}),'person_add'))after()},
 vl_newteam:()=>{st.f={tn:'',tg:'',ti:'groups',tl:''};newTeamDlg()},
 vl_teamok:async(d,el)=>{const f=st.f;const n=String(f.tn||'').trim();if(n.length<3)return newTeamDlg({tn:t('vl_e_team')});if(M.teams.some(x=>x.name.toLowerCase()===n.toLowerCase()))return newTeamDlg({tn:t('vl_e_team_dup')});
  const ok=await busy(el,async()=>{const r=await MH.db.m('VlCreateTeam',{name:n,icon:f.ti||'groups',gender:f.tg||''});const id=r.vlTeam_insert.id;
   if(f.tl){await MH.db.m('VlAddTeamMember',{teamId:id,volunteerId:f.tl});await MH.db.m('VlSetTeamLead',{teamId:id,volunteerId:f.tl})}});
  if(ok){closeDlg();st.tab='teams';snack(t('vl_team_added',{n}),'group_add')}},
 vl_hseg:d=>{st.hseg=d.v;render()},
 vl_appr:async(d,el)=>{const h=M.hours.find(x=>x.id===d.id);const b=totalH(h.v);if(await run('VlReviewHours',{id:d.id,status:'approved'},el,t('vl_appr_ok',{n:vn(vol(h.v)),h:fmtH(h.h)})))setTimeout(()=>{sync();milestone(h.v,b)},1200)},
 vl_rej:async(d,el)=>{await run('VlReviewHours',{id:d.id,status:'rejected'},el,t('vl_rej_ok'),'block')},
 vl_apprall:async(d,el)=>{const p=pend();await run('VlApproveAllHours',{},el,t('vl_appr_all_ok',{n:p.length}),'done_all')},
 vl_log:()=>{st.f={lv:'',lo:'',ld:iso(new Date()),lh:'',ln:''};logDlg()},
 vl_logok:async(d,el)=>{const f=st.f,e={};const v=vol(f.lv),dt=pISO(f.ld),h=parseFloat(f.lh);
  if(!v)e.lv=t('vl_e_pick_vol');if(!dt)e.ld=t('vl_e_date');else if(dt>today())e.ld=t('vl_e_past');if(!(h>=.5&&h<=16))e.lh=t('vl_e_hours');
  if(Object.keys(e).length)return logDlg(e);const n=String(f.ln||'').trim().slice(0,500)||null;const hh=Math.round(h*2)/2;
  const vars={volunteerId:v.id,workedAt:atNoon(dt),hours:hh,note:n};
  const r=f.lo?await run('VlLogOppHours',{...vars,oppId:f.lo},el,t('vl_logged',{n:vn(v),h:fmtH(hh)}),'more_time'):await run('VlLogHours',vars,el,t('vl_logged',{n:vn(v),h:fmtH(hh)}),'more_time');
  if(r){closeDlg();st.tab='hours';st.hseg='approved';render()}},
 vl_rseg:d=>{st.rseg=d.v;render()},
 vl_newopp:()=>{const nx=new Date(Date.now()+7*DAYMS);st.f={on:'',ot:'one',od:iso(nx),ow:'4',os:'10:00',oe:'13:00',oloc:'',otm:'',rn1:'',rs1:'4',rn2:'',rs2:'',rn3:'',rs3:'',kids:false,wv:true};oppDlg()},
 vl_oppok:async(d,el)=>{const f=st.f,e={};const n=String(f.on||'').trim(),dt=pISO(f.od),s=hm(f.os),en=hm(f.oe),w=parseInt(f.ow,10);
  if(n.length<3)e.on=t('vl_e_opp');if(!dt)e.od=t('vl_e_date');else if(dt<today())e.od=t('vl_e_future_or');if(!s)e.os=t('vl_e_time');if(!en)e.oe=t('vl_e_time');else if(s&&en[0]*60+en[1]<=s[0]*60+s[1])e.oe=t('vl_e_end');
  if(f.ot==='rec'&&!(w>=2&&w<=12))e.ow=t('vl_e_weeks');
  const roles=[1,2,3].map(i=>({n:String(f['rn'+i]||'').trim(),s:parseInt(f['rs'+i],10),i})).filter(r=>r.n||r.i===1);
  if(!roles[0].n)e.rn=t('vl_e_role');if(roles.some(r=>r.n&&!(r.s>=1&&r.s<=99)))e.rs=t('vl_e_spots');
  if(Object.keys(e).length)return oppDlg(e);
  let oid=null;const ok=await busy(el,async()=>{const r=await MH.db.m('VlCreateOpp',{name:n,location:String(f.oloc||'').trim()||null,recurrence:f.ot==='rec'?'weekly':null,icon:'volunteer_activism',waiver:!!f.wv});oid=r.vlOpp_insert.id;
   if(f.otm)await MH.db.m('VlSetOppTeam',{oppId:oid,teamId:f.otm});
   for(const ro of roles.filter(r=>r.n)){const rr=await MH.db.m('VlAddRole',{oppId:oid,name:ro.n,kids:!!f.kids});
    for(let k=0;k<(f.ot==='rec'?w:1);k++){const day=new Date(dt.getFullYear(),dt.getMonth(),dt.getDate()+k*7);
     await MH.db.m('VlAddShift',{oppId:oid,roleId:rr.vlRole_insert.id,startsAt:new Date(day.getFullYear(),day.getMonth(),day.getDate(),s[0],s[1]).toISOString(),endsAt:new Date(day.getFullYear(),day.getMonth(),day.getDate(),en[0],en[1]).toISOString(),need:ro.s})}}});
  if(oid){closeDlg();st.page='opp';st.oppId=oid;st.mode='manage';st.sel=[];go('volunteers');if(ok)snack(t('vl_opp_added',{n}),'campaign')}}
};

/* ---------- i18n ---------- */
const W={mod_volunteers:['Volunteers','المتطوعون'],mod_volunteers_d:['Opportunities, sign-ups, check-in, hours and clearances','الفرص والتسجيل والحضور والساعات والتصاريح الأمنية'],
vl_tab_opps:['Opportunities','الفرص'],vl_tab_mine:['My shifts','مناوباتي'],vl_tab_ci:['Check-in','تسجيل الحضور'],vl_tab_people:['Volunteers','المتطوعون'],vl_tab_teams:['Teams','الفرق'],vl_tab_hours:['Hours','الساعات'],vl_tab_rec:['Recognition','التقدير'],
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
vl_today:['Today','اليوم'],vl_ci_help:['Find your name and tap Check in. Tap Check out when you leave.','ابحث عن اسمك واضغط «تسجيل الحضور»، واضغط «تسجيل الانصراف» عند المغادرة.'],vl_find_name:['Type a name','اكتب الاسم'],vl_no_today:['No shifts today','لا مناوبات اليوم'],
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
vl_e_channel:['Choose at least one way to send','اختر وسيلة إرسال واحدة على الأقل'],vl_e_msg:['Write a short message','اكتب رسالة قصيرة'],vl_e_team:['Enter a team name (at least 3 letters)','أدخل اسم الفريق (3 أحرف على الأقل)'],vl_e_team_dup:['A team with this name already exists','يوجد فريق بهذا الاسم'],vl_e_hours:['Enter hours between 0.5 and 16','أدخل ساعات بين 0.5 و16'],
vl_e_opp:['Enter a name (at least 3 letters)','أدخل اسمًا (3 أحرف على الأقل)'],vl_e_time:['Pick a time','اختر وقتًا'],vl_e_end:['End time must be after the start time','يجب أن يكون وقت الانتهاء بعد وقت البدء'],vl_e_weeks:['Enter 2 to 12 weeks','أدخل من 2 إلى 12 أسبوعًا'],vl_e_role:['Name at least one role, for example Greeter','سمِّ دورًا واحدًا على الأقل، مثل: الاستقبال'],vl_e_spots:['Spots must be 1 to 99','الأماكن من 1 إلى 99'],
vl_ci_ok:['{n} checked in','سُجّل حضور {n}'],vl_co_ok:['{n} checked out · {h} h waiting for approval','انصرف {n} · {h} س بانتظار الاعتماد'],vl_ns_ok:['{n} marked as no-show','سُجّل {n} كغائب'],vl_ns_all_ok:['{n} marked as no-show','سُجّل الغياب (العدد: {n})'],vl_assigned:['{n} assigned','تم تعيين {n}'],vl_invited:['Invitation sent to {n}','أُرسلت الدعوة إلى {n}'],
vl_rem_sent:['Reminder sent to {n} volunteers','أُرسل التذكير (المستلمون: {n})'],vl_saved:['Saved','تم الحفظ'],vl_vol_added:['{n} added','تمت إضافة {n}'],vl_cl_saved:['Background check updated for {n}','تم تحديث الفحص الأمني لـ{n}'],vl_added_x:['{n} added to the team','أُضيف {n} إلى الفريق'],vl_msg_sent:['Message sent to {n} members','أُرسلت الرسالة (المستلمون: {n})'],
vl_team_added:['Team "{n}" created','تم إنشاء فريق «{n}»'],vl_appr_ok:['Approved {h} h for {n}','اعتُمدت {h} س لـ{n}'],vl_rej_ok:['Hours rejected','رُفضت الساعات'],vl_appr_all_ok:['{n} entries approved','اعتُمدت السجلات (العدد: {n})'],vl_logged:['Logged {h} h for {n}','سُجّلت {h} س لـ{n}'],vl_thanked:['Thank-you note sent to {n}','أُرسلت رسالة شكر إلى {n}'],
vl_opp_added:['"{n}" is published','تم نشر «{n}»'],vl_ms_hit:['{n} reached {h} volunteer hours. MashaAllah!','بلغ {n} {h} ساعة تطوع. ما شاء الله!'],
vl_h_week:['Volunteer spots open this week','أماكن تطوع شاغرة هذا الأسبوع'],vl_att_exp:['Background check expires {d}','ينتهي الفحص الأمني {d}'],vl_att_expd:['Background check expired','انتهى الفحص الأمني'],vl_att_pend:['{n} hour entries to approve','سجلات ساعات بانتظار الاعتماد: {n}'],vl_att_low:['{r} needs {n} more','{r}: يلزم {n} بعد'],vl_soon:['Soon','قريبًا'],vl_review:['Review','مراجعة'],
vl_summary:['{n} volunteers · {s} open spots this week','المتطوعون: {n} · شواغر هذا الأسبوع: {s}'],vl_s_opp:['Volunteer opportunity','فرصة تطوع'],vl_s_vol:['Volunteer','متطوع'],vl_s_team:['Volunteer team','فريق تطوع'],
vl_every:['Every {d}','كل {d}'],vl_e_opps:['No volunteer opportunities yet','لا توجد فرص تطوع بعد'],vl_e_opps_s:['Create an opportunity, such as Jumuah parking, with roles and shifts people can sign up for.','أنشئ فرصة، مثل تنظيم المواقف يوم الجمعة، بأدوار ومناوبات يسجّل فيها المتطوعون.'],vl_rq_waiting:['Sign-up requests waiting: {n}','طلبات تسجيل بانتظار المراجعة: {n}'],vl_rq_n:['Requests: {n}','الطلبات: {n}'],vl_e_shifts:['No upcoming shifts','لا مناوبات قادمة'],vl_e_shifts_s:['Shifts appear here once a coordinator adds dates.','تظهر المناوبات هنا بعد أن يضيف المنسق مواعيدها.'],vl_requests:['Sign-up requests','طلبات التسجيل'],vl_decline:['Decline','رفض'],vl_accept:['Accept','قبول'],vl_e_me:['No volunteer profile for you yet','لا يوجد ملف تطوع لك بعد'],vl_e_me_s:['Your shifts appear here once a coordinator adds a volunteer profile with your sign-in email.','تظهر مناوباتك هنا بعد أن يضيف المنسق ملف تطوع ببريد تسجيل دخولك.'],vl_no_today_s:['Shifts scheduled for today appear here for check-in.','تظهر هنا مناوبات اليوم لتسجيل الحضور.'],vl_e_vols:['No volunteers yet','لا يوجد متطوعون بعد'],vl_e_vols_s:['Add your first volunteer, or accept a sign-up request to create a profile.','أضف أول متطوع، أو اقبل طلب تسجيل لإنشاء ملفه.'],vl_search_vol_v:['Search name or skill','ابحث بالاسم أو المهارة'],vl_e_teams:['No teams yet','لا توجد فرق بعد'],vl_e_teams_s:['Group volunteers into teams, such as a parking team or an iftar crew.','نظّم المتطوعين في فرق، مثل فريق المواقف أو فريق الإفطار.'],vl_general:['General help','مساعدة عامة'],vl_e_hours:['No approved hours yet','لا ساعات معتمدة بعد'],vl_e_hours_s:['Hours appear after check-out and approval, or when you log them.','تظهر الساعات بعد الانصراف واعتمادها، أو عند تسجيلها يدويًا.'],vl_e_board:['No hours this period','لا ساعات في هذه الفترة'],vl_e_board_s:['The leaderboard fills as approved hours come in.','تمتلئ لوحة الصدارة مع اعتماد الساعات.'],vl_no_cand:['Everyone is already on this shift','كل المتطوعين مسجّلون في هذه المناوبة'],vl_not_connected:['Email and text sending are not connected yet. The reminder is saved so you can send it yourself.','إرسال البريد والرسائل النصية غير متصل بعد. يُحفظ التذكير لترسله بنفسك.'],vl_save_rem:['Save reminder','حفظ التذكير'],vl_private_note:['Contact details and background checks are visible with Edit access.','تظهر بيانات التواصل والفحص الأمني لمن لديه صلاحية التعديل.'],vl_make_lead:['Make team lead','تعيين مسؤولًا للفريق'],vl_err:['Something went wrong. Please try again.','حدث خطأ. حاول مرة أخرى.'],vl_undone:['Back to signed up','أُعيد إلى «مسجّل»'],vl_e_msg_long:['Keep the message under 1,000 characters','اجعل الرسالة أقل من 1000 حرف'],vl_rem_saved:['Reminder saved. Sending is not connected yet.','حُفظ التذكير. الإرسال غير متصل بعد.'],vl_rq_accepted:['{n} is on the shift','أُضيف {n} إلى المناوبة'],vl_rq_declined:['Request declined','رُفض الطلب'],vl_lead_set:['{n} now leads the team','أصبح {n} مسؤول الفريق']};

const i18n={en:{},ar:{}};for(const k in W){i18n.en[k]=W[k][0];i18n.ar[k]=W[k][1]}

register({key:'volunteers',icon:'diversity_3',core:false,defaultOn:true,order:70,i18n,seed:'VlSeedDemo',
 css:`.vl_grid{display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(min(280px,100%),1fr))}.vl_card{border:1px solid var(--outline-variant);background:var(--surface-low);border-radius:12px;padding:16px;display:flex;flex-direction:column;gap:10px;text-align:start;color:var(--on-surface);width:100%;min-width:0}.vl_card>*{position:relative;z-index:1}.vl_ctop{display:flex;gap:12px;align-items:flex-start}.vl_ctop .grow{flex:1;min-width:0}.vl_foot{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}.vl_tags{display:flex;gap:6px;flex-wrap:wrap}.vl_tags:empty{display:none}.vl_info{display:grid;gap:0;margin-bottom:16px}.vl_info .vl_tags{margin-top:8px}.vl_modebar{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:8px 0 12px}.vl_dayh{margin-top:20px}.li>.vl_act,.vl_act{display:flex;align-items:center;gap:4px;flex:none;position:relative;z-index:1}.vl_mrow{flex-wrap:wrap;row-gap:4px}.vl_mrow .vl_act{margin-inline-start:auto}.vl_mrow .grow{min-width:140px}.li .bar{margin-top:6px;max-width:240px}.vl_cbw{width:40px;display:grid;place-items:center;flex:none;position:relative;z-index:1}.vl_bar{position:sticky;bottom:calc(96px + env(safe-area-inset-bottom,0px));z-index:5;margin-top:16px;display:flex;align-items:center;gap:4px;padding:8px;padding-inline-start:20px;border-radius:28px;background:var(--inverse-surface);color:var(--inverse-on-surface);box-shadow:var(--elev3)}.vl_bar .grow{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.vl_bar .btn.text{color:var(--inverse-primary)}@media(min-width:600px){.vl_bar{bottom:16px}}.vl_me{display:flex;gap:16px;align-items:flex-start}.vl_me .grow{flex:1;min-width:0}.vl_kiosk{border-radius:12px;background:var(--primary-container);color:var(--on-primary-container);padding:20px;display:grid;gap:16px}.vl_kiosk{grid-template-columns:minmax(0,1fr)}.vl_kiosk .search{background:var(--surface-lowest)}.vl_wrapr{flex-wrap:wrap}.vl_mini{margin:0 0 4px}.vl_mini span{display:block;line-height:16px}.vl_ell{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.vl_av{display:flex;padding-inline-start:6px}.vl_av .avatar{width:28px;height:28px;font-size:11px;border:2px solid var(--surface-low);margin-inline-start:-6px}.vl_rank{width:24px;text-align:center;font-weight:700;color:var(--on-surface-variant);flex:none}.vl_rank.top{color:var(--primary)}.vl_badges{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px}.vl_badge{min-width:0;overflow:hidden;border-radius:12px;background:var(--surface-c);padding:12px 4px;text-align:center;display:grid;gap:2px;justify-items:center;color:var(--on-surface-variant)}.vl_badge b{font-size:18px;line-height:24px;color:var(--on-surface)}.vl_badge.on .ms{color:var(--primary)}.vl_flbl{margin-bottom:8px}.vl_wrap{flex-wrap:wrap;overflow:visible}.vl_sum .li{min-height:60px}.vl_note{margin:0}.vl_waiver{border:1px solid var(--outline-variant);border-radius:12px;padding:12px}.vl_waiver.err{border:2px solid var(--error)}.vl_waiver .check-row{margin-top:8px;padding:0 8px}.vl_errt{color:var(--error)}.tf.err select,.tf.err textarea{border:2px solid var(--error)}.vl_ph{display:flex;gap:16px;align-items:center;margin-bottom:8px}.vl_ph .avatar{width:56px;height:56px;font-size:20px}.vl_ph .vl_tags{margin-top:4px}.vl_addrow{display:flex;gap:8px;align-items:center;margin-top:16px}.vl_addrow .tf{flex:1;min-width:0}.vl_root,.vl_db{font-variant-numeric:tabular-nums}.vl_h{margin:0}.vl_ic{padding:0 10px}.vl_ic.on{padding-inline-start:10px}.vl_rolerow{display:grid;grid-template-columns:minmax(0,1fr) 96px;gap:12px}`,
 view,
 summary(){if(!sync())return'';return t('vl_summary',{n:M.vols.length,s:openWeek()})},
 home(){LD();LP();if(!sync())return{};const att=[];const ed=canE();
  if(ed)M.vols.forEach(v=>{const s=clStat(v);if(s==='expiring'||s==='expired')att.push({icon:'shield',tone:s==='expired'?'hi':'md',title:vn(v),sub:s==='expired'?t('vl_att_expd'):t('vl_att_exp',{d:fDay(v.cl.exp)}),tag:{tone:s==='expired'?'bad':'warn',label:t(s==='expired'?'vl_cl_expired':'vl_cl_expiring')},act:'vl_vol',data:{id:v.id}})});
  M.shifts.filter(s=>upcoming(s)&&s.s-today()<3*DAYMS&&filled(s)/s.need<.75&&openN(s)>0).slice(0,2).forEach(s=>att.push({icon:'person_add',tone:'pri',title:oName(s),sub:t('vl_att_low',{r:role(s).name,n:openN(s)})+' · '+fDay(s.s),tag:{tone:'warn',label:t('vl_soon')},act:'vl_opp',data:{id:s.o}}));
  if(ed&&pend().length)att.push({icon:'pending_actions',tone:'ter',title:t('vl_att_pend',{n:pend().length}),sub:t('mod_volunteers'),tag:{tone:'info',label:t('vl_review')},act:'vl_tab',data:{v:'hours'}});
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
 actions:Object.assign(A,{vl_teamgo:d=>{st.tab='teams';st.page='main';go('volunteers');st.f={tmv:''};teamDlg(d.id)}}),
 onInput(e){const id=e.target.id||'';if(id.startsWith('vl_f_')){st.f[id.slice(5)]=e.target.value;return true}
  if(id==='vl_pq'){st.pq=e.target.value;const l=MH.$('#vl_plist');if(l)l.innerHTML=peopleList();return true}
  if(id==='vl_ciq'){st.ciq=e.target.value;const l=MH.$('#vl_cilist');if(l)l.innerHTML=ciList();return true}return false},
 onChange(e){const id=e.target.id||'';if(id.startsWith('vl_f_')){st.f[id.slice(5)]=e.target.value;if(id==='vl_f_cls'&&st.redraw)st.redraw();return true}return false}
});
})();
