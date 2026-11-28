/* Board and governance module: roster, terms and committees; meetings with agenda, attendance and quorum, motions, minutes and action items;
   resolutions register; policies and conflict-of-interest disclosures; California compliance calendar; general assembly elections.
   Real data on SQL Connect (dataconnect/connector/board.gql). */
(function(){
const {register,t,esc,ms,deptHead,openDlg,closeDlg,head,snack,render,go,initials,fDay,fFull,fTime,dataAttrs,kv}=MH;
const DAYMS=864e5;
const sod=d=>new Date(d.getFullYear(),d.getMonth(),d.getDate());
const today=()=>sod(new Date());
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const pISO=s=>{const m=/^(\d{4})-(\d\d)-(\d\d)/.exec(s||'');return m?new Date(+m[1],m[2]-1,+m[3]):null};
const hhmm=d=>`${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
const addMonths=(d,n)=>{const r=new Date(d.getFullYear(),d.getMonth()+n,1);r.setDate(Math.min(d.getDate(),new Date(r.getFullYear(),r.getMonth()+1,0).getDate()));return r};
const days=(a,b)=>Math.round((sod(a)-sod(b))/DAYMS);
const fDate=d=>d?new Intl.DateTimeFormat(MH.lang==='ar'?'ar-u-nu-latn':'en-US',{month:'short',day:'numeric',year:'numeric'}).format(d):'';
const monthName=m=>new Intl.DateTimeFormat(MH.lang==='ar'?'ar-u-nu-latn':'en-US',{month:'long'}).format(new Date(2000,m-1,1));
const yearOf=()=>today().getFullYear();

/* ---------- state and data ---------- */
const st=MH.state.board={tab:'roster',page:'main',mtgId:null,elId:null,rchip:'current',mchip:'upcoming',achip:'open',vchip:'reg',coiYear:new Date().getFullYear(),f:{},redraw:null,last:{},wz:null};
let cache=null;
MH.onOrgChange(()=>{Object.assign(st,{tab:'roster',page:'main',mtgId:null,elId:null,rchip:'current',mchip:'upcoming',achip:'open',vchip:'reg',coiYear:new Date().getFullYear(),f:{},redraw:null,last:{},wz:null});cache=null});
const canE=()=>MH.can('board','edit');
const canM=()=>MH.can('board','manage');
const LD=()=>MH.loader('board.data',()=>MH.db.q('BdData',{}));
const LP=()=>canE()?MH.loader('board.private',()=>MH.db.q('BdPrivate',{})):null;
const DEF={fyEndMonth:12,entityType:'religious',churchStatus:true,smallOrg:false,agRegistered:false,incMonth:null,incYear:null,quorumKind:'majority',quorumNumber:null,termYears:2,termLimit:0};
const EMPTY={set:{...DEF},configured:false,members:[],committees:[],meetings:[],items:{},att:{},motions:[],actions:[],policies:[],filings:[],elections:[],cands:[],voters:[],disc:[],priv:false};
let M=EMPTY;
const idOf=x=>x?x.id:null;
function sync(){const a=LD(),p=LP();if(!a.data){M=EMPTY;return null}const pd=p&&p.data;
 if(cache&&cache.a===a.data&&cache.p===pd){M=cache.m;return M}
 const d=a.data,m={};const s=(d.bdSettings||[])[0];
 m.set=s?{...DEF,...Object.fromEntries(Object.entries(s).filter(([,v])=>v!=null))}:{...DEF};m.configured=!!s;
 const con={};if(pd)pd.bdMembers.forEach(x=>con[x.id]=x);
 m.members=d.bdMembers.map(x=>({id:x.id,n:x.name,office:x.office||'',status:x.status,voting:!!x.voting,ts:pISO(x.termStart),te:pISO(x.termEnd),tn:x.termNumber||1,notes:x.notes||'',email:(con[x.id]||{}).email||'',phone:(con[x.id]||{}).phone||''}));
 const cm={};d.bdCommitteeMembers.forEach(x=>{(cm[x.committee.id]=cm[x.committee.id]||[]).push(x.member.id)});
 m.committees=d.bdCommittees.map(x=>({id:x.id,name:x.name,charter:x.charter||'',chair:idOf(x.chair),mem:cm[x.id]||[]}));
 m.meetings=d.bdMeetings.map(x=>({id:x.id,title:x.title,kind:x.kind,at:new Date(x.startsAt),loc:x.location||'',status:x.status,min:x.minutes||'',ms:x.minutesStatus,mapp:pISO(x.minutesApprovedOn),com:idOf(x.committee)}));
 m.items={};d.bdAgendaItems.forEach(x=>{(m.items[x.meeting.id]=m.items[x.meeting.id]||[]).push({id:x.id,pos:x.position,title:x.title,kind:x.kind,who:x.presenter||'',dur:x.durationMin,link:x.link||''})});
 for(const k in m.items)m.items[k].sort((a,b)=>a.pos-b.pos);
 m.att={};d.bdAttendances.forEach(x=>{(m.att[x.meeting.id]=m.att[x.meeting.id]||{})[x.member.id]=x.status});
 m.motions=d.bdMotions.map(x=>({id:x.id,mtg:x.meeting.id,text:x.text,by:idOf(x.movedBy),sec:idOf(x.secondedBy),yes:x.votesFor,no:x.votesAgainst,ab:x.votesAbstain,res:x.result,rno:x.resolutionNo||'',at:new Date(x.createdAt)}));
 m.actions=d.bdActions.map(x=>({id:x.id,title:x.title,owner:idOf(x.owner),due:pISO(x.dueOn),status:x.status,mtg:idOf(x.meeting),doneAt:x.doneAt?new Date(x.doneAt):null}));
 m.policies=d.bdPolicies.map(x=>({id:x.id,kind:x.kind,title:x.title,adopted:pISO(x.adoptedOn),reviewed:pISO(x.reviewedOn),every:x.reviewMonths||0,link:x.link||''}));
 m.filings=d.bdFilings.map(x=>({id:x.id,kind:x.kind,period:x.period,due:pISO(x.dueOn),filed:pISO(x.filedOn),ref:x.reference||''}));
 m.elections=d.bdElections.map(x=>({id:x.id,title:x.title,on:pISO(x.heldOn),seats:x.seats,status:x.status,notes:x.notes||''}));
 m.cands=d.bdCandidates.map(x=>({id:x.id,el:x.election.id,n:x.name,seat:x.seat||'',votes:x.votes,elected:!!x.elected}));
 m.voters=d.bdVoters.map(x=>({id:x.id,el:x.election.id,n:x.name,note:x.note||''}));
 m.disc=pd?pd.bdDisclosures.map(x=>({id:x.id,mem:x.member.id,year:x.year,status:x.status,sent:pISO(x.sentOn),recv:pISO(x.receivedOn),flag:!!x.hasInterest,details:x.details||''})):[];
 m.priv=!!pd;
 const had=!!cache;cache={a:a.data,p:pd,m};M=m;
 /* an open detail dialog (committee, results) re-draws with the fresh data */
 if(had&&st.redraw&&st.live&&MH.$('#dlg').classList.contains('on'))setTimeout(()=>{if(st.redraw&&MH.$('#dlg').classList.contains('on'))st.redraw()},0);
 return m}

/* ---------- derived data ---------- */
const OFFICES=['chair','vice','secretary','treasurer'];
const mem=id=>M.members.find(x=>x.id===id);
const mtg=id=>M.meetings.find(x=>x.id===id);
const com=id=>M.committees.find(x=>x.id===id);
const elc=id=>M.elections.find(x=>x.id===id);
const mn=id=>{const x=mem(id);return x?x.n:''};
const active=()=>M.members.filter(x=>x.status==='active');
const sortRoster=list=>list.slice().sort((a,b)=>{const oa=OFFICES.indexOf(a.office),ob=OFFICES.indexOf(b.office);return (oa<0?9:oa)-(ob<0?9:ob)||a.n.localeCompare(b.n)});
function termState(x){if(x.status!=='active'||!x.te)return'';const d=days(x.te,today());if(d<0)return'expired';if(d<=90)return'ending';return''}
const finalTerm=x=>M.set.termLimit>0&&x.tn>=M.set.termLimit;
function quorumOf(a){const voters=active().filter(x=>x.voting);
 const present=voters.filter(x=>a[x.id]==='present'||a[x.id]==='remote').length;
 const need=M.set.quorumKind==='number'&&M.set.quorumNumber?M.set.quorumNumber:Math.floor(voters.length/2)+1;
 return{n:voters.length,present,need,met:voters.length>0&&present>=need,marked:Object.keys(a).length>0}}
const quorum=g=>quorumOf(M.att[g.id]||{});
const itemsOf=id=>M.items[id]||[];
const motionsOf=id=>M.motions.filter(x=>x.mtg===id);
const upcomingMtg=()=>M.meetings.filter(g=>g.status!=='cancelled'&&g.at>=today()).sort((a,b)=>a.at-b.at);
const needsMinutes=g=>g.status!=='cancelled'&&g.at<new Date()&&g.ms!=='approved';
const overdue=a=>a.status==='open'&&a.due&&a.due<today();
const openActions=()=>M.actions.filter(a=>a.status==='open');
const policyNext=p=>{const base=p.reviewed||p.adopted;return base&&p.every>0?addMonths(base,p.every):null};
const policyDue=p=>{const n=policyNext(p);return n&&n<=today()};
const nextResNo=(extra=[])=>{const y=yearOf();const n=[...M.motions.map(x=>x.rno),...extra].map(r=>(new RegExp('^R-'+y+'-(\\d+)$').exec(r||'')||[])[1]).filter(Boolean).map(Number);return`R-${y}-${String((n.length?Math.max(...n):0)+1).padStart(2,'0')}`};

/* ---------- compliance calendar (California nonprofit corporation) ---------- */
const SRC={
 si100:[['Corporations Code §6210','https://california.public.law/codes/corporations_code_section_6210'],['Secretary of State: Statement of Information','https://www.sos.ca.gov/business-programs/business-entities/forms/corporations-statement-information']],
 rrf1:[['Attorney General: annual renewal','https://www.oag.ca.gov/charities/renewals'],['Government Code §12583','https://california.public.law/codes/government_code_section_12583']],
 ftb199:[['FTB: annual filing requirements','https://www.ftb.ca.gov/file/business/types/charities-nonprofits/annual-and-filing-requirements.html'],['FTB: due dates','https://www.ftb.ca.gov/file/when-to-file/due-dates-business.html']],
 irs990:[['IRS: filing requirements for churches','https://www.irs.gov/charities-non-profits/churches-religious-organizations/filing-requirements'],['IRS: annual return due date','https://www.irs.gov/charities-non-profits/return-due-dates-for-exempt-organizations-annual-return']]};
const KINDS=['si100','rrf1','ftb199','irs990'];
const fyEnd=y=>new Date(y,M.set.fyEndMonth,0);
const due5th15=e=>new Date(e.getFullYear(),e.getMonth()+5,15);
const filedFor=(k,p)=>M.filings.find(x=>x.kind===k&&x.period===p);
function applies(k){const s=M.set;
 if(k==='si100')return{on:true};
 if(k==='rrf1')return s.entityType==='publicBenefit'||s.agRegistered?{on:true}:{on:false,why:'bd_na_rrf1'};
 if(k==='ftb199')return s.churchStatus?{on:false,why:'bd_na_ftb'}:{on:true};
 return s.churchStatus?{on:false,why:'bd_na_irs'}:{on:true}}
const formName=k=>{const s=M.set.smallOrg;return{si100:'SI-100',rrf1:'RRF-1',ftb199:s?'FTB 199N':'FTB 199',irs990:s?'IRS 990-N':'IRS 990 / 990-EZ'}[k]};
function nextDue(k){const now=today();
 if(k==='si100'){const s=M.set;if(!s.incMonth||!s.incYear)return{missing:true};
  for(let y=Math.max(s.incYear+2,now.getFullYear()-3);y<=now.getFullYear()+4;y++){if((y-s.incYear)%2)continue;const due=new Date(y,s.incMonth,0);const opens=new Date(y,s.incMonth-6,1);const p=String(y);
   if(filedFor(k,p))continue;if(days(now,due)>400)continue;return{due,opens,period:p,label:t('bd_per_si',{y})}}return null}
 for(let y=now.getFullYear()-2;y<=now.getFullYear()+1;y++){const e=fyEnd(y),due=due5th15(e),p='FY'+y;if(filedFor(k,p))continue;if(days(now,due)>400)continue;return{due,opens:new Date(e.getTime()+DAYMS),period:p,label:t('bd_per_fy',{d:fDate(e)})}}
 return null}
function dueState(n){if(!n||n.missing)return'';const d=days(n.due,today());if(d<0)return'overdue';if(n.opens&&today()>=n.opens||d<=60)return'open';return'upcoming'}
function calendar(){return KINDS.map(k=>{const ap=applies(k);const n=ap.on?nextDue(k):null;return{k,ap,n,s:ap.on?dueState(n):''}})}

/* ---------- UI helpers ---------- */
const E=x=>esc(x);
const H1=x=>`<span role="heading" aria-level="1">${x}</span>`;
const AV=n=>`<span class="avatar">${esc(initials(n||'?'))}</span>`;
const DB=d=>`<span class="datebox"><b class="num">${d.getDate()}</b><small>${MH.fMon(d)}</small></span>`;
const IB=(act,ic,lbl,data,cls='')=>`<button class="icon-btn st" data-act="${act}" ${dataAttrs(data)} aria-label="${esc(lbl)}" title="${esc(lbl)}">${ms(ic,cls)}</button>`;
const TAG=(tone,txt,ic)=>`<span class="tag ${tone}">${ic?ms(ic):''}${esc(txt)}</span>`;
const CHIPS=(cur,keys,act,pre)=>`<div class="chips" role="group">${keys.map(k=>`<button class="chip st ${cur===k?'on':''}" data-act="${act}" data-v="${k}" aria-pressed="${cur===k}">${cur===k?ms('check'):''}${t(pre+k)}</button>`).join('')}</div>`;
const EV=(icon,tk,sk,btn='')=>MH.emptyView(icon,t(tk),sk?t(sk):'',btn?`<div style="margin-top:12px">${btn}</div>`:'');
const BTN=(act,ic,lk,data,cls='filled')=>`<button class="btn ${cls} has-icon st" data-act="${act}" ${dataAttrs(data||{})}>${ms(ic)}${t(lk)}</button>`;
const SH=(title,btn='')=>`<div class="section-h bd_sh"><h2 class="t-title-m bd_h">${esc(title)}</h2>${btn}</div>`;
const LINK=(href,txt)=>`<a class="bd_link" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(txt)}${ms('open_in_new')}</a>`;
const officeTag=x=>x.office?TAG('info',t('bd_of_'+x.office)):'';
const actTag=a=>a.status==='done'?TAG('ok',t('bd_done'),'check_circle'):overdue(a)?TAG('bad',t('bd_overdue')):a.due&&days(a.due,today())<=7?TAG('warn',t('bd_due_soon')):'';
const resTag=r=>TAG({carried:'ok',failed:'bad',tabled:'neutral',withdrawn:'neutral'}[r]||'neutral',t('bd_res_'+r));

/* ---------- form helpers ---------- */
const help=e=>e?`<span class="help">${esc(e)}</span>`:'';
const fv=k=>st.f[k]??'';
const tf=(k,lbl,o={})=>`<label class="tf ${o.err?'err':''}"><input id="bd_f_${k}" type="${o.type||'text'}" value="${esc(fv(k))}" ${o.a||''}><span class="lbl">${esc(lbl)}</span>${help(o.err||o.help)}</label>`;
const ta=(k,lbl,o={})=>`<label class="tf ${o.err?'err':''}"><textarea id="bd_f_${k}" ${o.a||''}>${esc(fv(k))}</textarea><span class="lbl">${esc(lbl)}</span>${help(o.err||o.help)}</label>`;
const sel=(k,lbl,opts,o={})=>`<label class="tf ${o.err?'err':''}"><select id="bd_f_${k}">${opts.map(([v,l])=>`<option value="${esc(v)}" ${String(fv(k))===String(v)?'selected':''}>${esc(l)}</option>`).join('')}</select><span class="lbl">${esc(lbl)}</span>${ms('arrow_drop_down','trail')}${help(o.err||o.help)}</label>`;
const sw=(k,lbl,sub)=>`<div class="switch-row"><div><div class="t-body-l">${esc(lbl)}</div>${sub?`<div class="t-body-m muted">${esc(sub)}</div>`:''}</div><button type="button" class="switch ${st.f[k]?'on':''}" data-act="bd_fsw" data-g="${k}" role="switch" aria-checked="${!!st.f[k]}" aria-label="${esc(lbl)}"></button></div>`;
const segF=(g,items)=>`<div class="seg full">${items.map(([k,l])=>`<button type="button" class="st ${st.f[g]===k?'on':''}" aria-pressed="${st.f[g]===k}" data-act="bd_fseg" data-g="${g}" data-k="${k}">${st.f[g]===k?ms('check'):''}${esc(l)}</button>`).join('')}</div>`;
const foot=(primary,act,data={},extra='')=>`<div class="dlg-foot">${extra}<button class="btn text st" data-act="closeDlg">${t('bd_cancel')}</button><button class="btn filled st" data-act="${act}" ${dataAttrs(data)}>${esc(primary)}</button></div>`;
const dlg=(title,body,ft)=>{st.live=false;openDlg(head(esc(title))+`<div class="dlg-body"><div class="form bd_form">${body}</div></div>`+ft)};
const emailOk=s=>!s||/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s);
const urlOk=s=>!s||/^https?:\/\/\S+\.\S+/.test(s);
const memOpts=(blank,list)=>[...(blank?[['',blank]]:[]),...sortRoster(list||active()).map(x=>[x.id,x.n])];
const num=v=>v===''||v==null?null:Number(v);
const intOk=(v,min,max)=>v!==''&&v!=null&&/^\d+$/.test(String(v))&&+v>=min&&+v<=max;

/* ---------- views ---------- */
const TABS=()=>['roster','meetings','actions','resolutions','policies',...(canE()?['coi']:[]),'filings','elections'];
const DESK={roster:['person_add','bd_add_member','bd_member_new',1],meetings:['event','bd_new_meeting','bd_mtg_new',1],actions:['add_task','bd_new_action','bd_act_new',1],policies:['note_add','bd_add_policy','bd_pol_new',1],elections:['how_to_vote','bd_new_election','bd_el_new',1]};
const deskAct=k=>{const d=DESK[k];return d&&(!d[3]||canE())?d:null};
const shell=(inner,extra='')=>'<div class="bd_root">'+deptHead(H1(t('mod_board')),'go','departments',extra)+inner+'</div>';
function view(){const a=LD();LP();
 if(a.status==='error'&&!a.data)return shell(MH.errorView(a.error,'bd_retry'));
 if(!a.data)return shell(MH.loadingView());
 sync();
 /* a record just created is not in the old data yet while it reloads (MH.refresh keeps the old data on screen) */
 if(st.page==='mtg'){if(mtg(st.mtgId))return mtgPage();if(a.status==='loading'||a.refreshing)return shell(MH.loadingView())}
 if(st.page==='el'){if(elc(st.elId))return elPage();if(a.status==='loading'||a.refreshing)return shell(MH.loadingView())}
 st.page='main';if(!TABS().includes(st.tab))st.tab='roster';
 const cal=calendar();const cnt={roster:active().length,meetings:upcomingMtg().length,actions:openActions().length,resolutions:M.motions.filter(x=>x.rno).length,policies:M.policies.length,coi:'',filings:cal.filter(c=>c.s==='overdue'||c.s==='open').length,elections:M.elections.length};
 const d=deskAct(st.tab);const btn=d?`<button class="btn filled has-icon st desk-only" data-act="${d[2]}">${ms(d[0])}${t(d[1])}</button>`:'';
 return shell(`<div class="tabs section" role="tablist">${TABS().map(k=>`<button class="tab st ${st.tab===k?'on':''}" role="tab" aria-selected="${st.tab===k}" data-act="bd_tab" data-v="${k}">${t('bd_tab_'+k)}${cnt[k]!==''&&cnt[k]?`<span class="count num">${cnt[k]}</span>`:''}</button>`).join('')}</div>`+
  ({roster:rosterTab,meetings:meetingsTab,actions:actionsTab,resolutions:resTab,policies:policiesTab,coi:coiTab,filings:filingsTab,elections:electionsTab}[st.tab]||rosterTab)(),btn)}

/* ----- roster and committees ----- */
function memberRow(x){const ts=termState(x);const term=x.te?t('bd_term_ends',{n:x.tn,d:fDate(x.te)}):t('bd_term_n',{n:x.tn});
 const tags=[officeTag(x),x.voting?'':TAG('neutral',t('bd_nonvoting')),ts==='expired'?TAG('bad',t('bd_term_expired')):ts==='ending'?TAG('warn',t('bd_term_ending')):'',x.status==='active'&&finalTerm(x)?TAG('warn',t('bd_final_term'),'block'):''].join('');
 return`<button class="li st" data-act="bd_member" data-id="${x.id}">${AV(x.n)}<span class="grow"><div class="t-body-l">${esc(x.n)}</div><div class="t-body-m muted">${esc(x.status==='former'?t('bd_former'):term)}</div>${tags?`<div class="skills">${tags}</div>`:''}</span>${ms('chevron_right','flip muted')}</button>`}
function rosterTab(){if(!M.members.length)return MH.onboardingCard('board')+EV('groups','bd_e_members','bd_e_members_s',canE()?`<div class="btn-row bd_center">${BTN('bd_wz_setup','rocket_launch','bd_wz_setup')}${BTN('bd_member_new','person_add','bd_add_one',{},'text')}</div>`:'');
 const list=sortRoster(M.members.filter(x=>st.rchip==='former'?x.status==='former':x.status==='active'));
 const offs=OFFICES.filter(o=>!active().some(x=>x.office===o));
 const coms=M.committees;
 return`${offs.length&&canE()?`<div class="phone-note bd_note">${ms('badge')}<div class="t-body-m grow">${esc(t('bd_vacant',{o:offs.map(o=>t('bd_of_'+o)).join(MH.lang==='ar'?'، ':', ')}))}</div></div>`:''}
 ${CHIPS(st.rchip,['current','former'],'bd_rchip','bd_rc_')}
 <div class="list" style="margin-top:12px">${list.map(memberRow).join('')||`<div class="empty">${t('bd_no_former')}</div>`}</div>
 <section class="section">${SH(t('bd_committees'),canE()?`<button class="btn text has-icon st" data-act="bd_com_new">${ms('add')}${t('bd_new_committee')}</button>`:'')}
 ${coms.length?`<div class="bd_grid">${coms.map(c=>`<button class="bd_card st" data-act="bd_com" data-id="${c.id}"><div class="bd_ctop"><span class="lead sq pri">${ms('workspaces')}</span><span class="grow"><h3 class="t-title-m bd_h">${esc(c.name)}</h3><div class="t-body-m muted">${esc(t('bd_members_n',{n:c.mem.length}))}${c.chair?' · '+esc(t('bd_chair_x',{n:mn(c.chair)})):''}</div></span></div>${c.charter?`<div class="t-body-m muted bd_clamp">${esc(c.charter)}</div>`:''}</button>`).join('')}</div>`:`<div class="empty">${t('bd_e_coms')}</div>`}</section>`}

/* ----- meetings ----- */
function mtgRow(g){const q=quorum(g);const c=com(g.com);
 const tag=g.status==='cancelled'?TAG('neutral',t('bd_st_cancelled')):g.ms==='approved'?TAG('ok',t('bd_min_approved'),'task_alt'):g.ms==='draft'?TAG('info',t('bd_min_draft')):needsMinutes(g)?TAG('warn',t('bd_min_needed')):'';
 return`<button class="li st" data-act="bd_mtg" data-id="${g.id}">${DB(g.at)}<span class="grow"><div class="t-body-l">${esc(g.title)}</div><div class="t-body-m muted">${esc([t('bd_k_'+g.kind)+(c?' · '+c.name:''),fTime(g.at),g.loc].filter(Boolean).join(' · '))}</div><div class="skills">${tag}${q.marked&&g.at<new Date()?TAG(q.met?'ok':'bad',t(q.met?'bd_q_met':'bd_q_not')):''}</div></span>${ms('chevron_right','flip muted')}</button>`}
function meetingsTab(){if(!M.meetings.length)return MH.onboardingCard('board')+EV('event','bd_e_mtgs','bd_e_mtgs_s',canE()?BTN('bd_mtg_new','event','bd_wz_prep'):'');
 const F={upcoming:g=>g.at>=today()&&g.status!=='cancelled',past:g=>g.at<today()||g.status==='cancelled',all:()=>true};
 let list=M.meetings.filter(F[st.mchip]||F.all);if(st.mchip==='upcoming')list=list.slice().sort((a,b)=>a.at-b.at);
 return`${CHIPS(st.mchip,['upcoming','past','all'],'bd_mchip','bd_mc_')}<div class="list" style="margin-top:12px">${list.map(mtgRow).join('')||`<div class="empty">${t(st.mchip==='upcoming'?'bd_no_upcoming':'bd_no_match')}</div>`}</div>`}
function mtgPage(){const g=mtg(st.mtgId),q=quorum(g),c=com(g.com),ed=canE();const its=itemsOf(g.id);
 const runnable=ed&&g.status!=='cancelled'&&g.ms!=='approved';
 const extra=ed?`<button class="btn tonal has-icon st" data-act="bd_mtg_edit" data-id="${g.id}">${ms('edit')}${t('bd_edit')}</button>${runnable?`<button class="btn filled has-icon st" data-act="bd_wz_run" data-id="${g.id}">${ms('play_circle')}${t('bd_wz_run')}</button>`:''}`:'';
 let clock=g.at.getTime();
 const agenda=its.length?`<div class="list">${its.map((it,i)=>{const at=new Date(clock);clock+=(it.dur||0)*6e4;
  return`<div class="li bd_item"><span class="bd_pos num" aria-hidden="true">${i+1}</span><span class="grow"><div class="t-body-l">${esc(it.title)}</div><div class="t-body-m muted num">${esc([fTime(at),it.who,it.dur?t('bd_min_n',{n:it.dur}):''].filter(Boolean).join(' · '))}</div><div class="skills">${TAG(it.kind==='decision'?'info':'neutral',t('bd_ik_'+it.kind))}${it.link?LINK(it.link,t('bd_attachment')):''}</div></span>
  ${ed?`<span class="bd_act">${i>0?IB('bd_item_mv','arrow_upward',t('bd_move_up'),{id:it.id,d:-1}):''}${i<its.length-1?IB('bd_item_mv','arrow_downward',t('bd_move_down'),{id:it.id,d:1}):''}${IB('bd_item_edit','edit',t('bd_edit_item'),{id:it.id})}</span>`:''}</div>`}).join('')}</div>
  <div class="t-body-m muted bd_total num">${esc(t('bd_total_time',{n:its.reduce((s,it)=>s+(it.dur||0),0)}))}</div>`:`<div class="empty">${t('bd_e_agenda')}</div>`;
 const a=M.att[g.id]||{};
 const att=active().length?`<div class="list">${sortRoster(active()).map(x=>{const s=a[x.id]||'';return`<div class="li bd_arow">${AV(x.n)}<span class="grow"><div class="t-body-l">${esc(x.n)}</div><div class="t-body-m muted">${esc([x.office?t('bd_of_'+x.office):'',x.voting?'':t('bd_nonvoting')].filter(Boolean).join(' · ')||t('bd_director'))}</div></span>
  <span class="chips bd_achips" role="group" aria-label="${esc(t('bd_attendance_for',{n:x.n}))}">${['present','remote','absent','excused'].map(k=>`<button class="chip st ${s===k?'on':''}" ${ed?'':'disabled'} data-act="bd_att" data-m="${x.id}" data-v="${k}" aria-pressed="${s===k}">${s===k?ms('check'):''}${t('bd_at_'+k)}</button>`).join('')}</span></div>`}).join('')}</div>`:`<div class="empty">${t('bd_e_att')}</div>`;
 const mos=motionsOf(g.id);
 const motions=mos.length?`<div class="list">${mos.map(mo=>`<div class="li"><span class="lead sq ${mo.res==='carried'?'pri':'lo'}">${ms('gavel')}</span><span class="grow"><div class="t-body-l bd_wrap">${esc(mo.text)}</div><div class="t-body-m muted">${esc([mo.by?t('bd_moved_x',{n:mn(mo.by)}):'',mo.sec?t('bd_seconded_x',{n:mn(mo.sec)}):''].filter(Boolean).join(' · '))}</div><div class="t-body-m muted num">${esc(t('bd_votes',{y:mo.yes,n:mo.no,a:mo.ab}))}</div><div class="skills">${resTag(mo.res)}${mo.rno?TAG('info',mo.rno,'bookmark'):''}</div></span>${ed?IB('bd_motion_edit','edit',t('bd_edit_motion'),{id:mo.id}):''}</div>`).join('')}</div>`:`<div class="empty">${t('bd_e_motions')}</div>`;
 const minutes=g.min?`<div class="card outlined"><div class="bd_mhead">${g.ms==='approved'?TAG('ok',t('bd_min_approved_on',{d:fDate(g.mapp)}),'task_alt'):TAG('info',t('bd_min_draft'))}</div><div class="t-body-l bd_pre">${esc(g.min)}</div>
  ${ed?`<div class="btn-row" style="margin-top:12px"><button class="btn text has-icon st" data-act="bd_minutes" data-id="${g.id}">${ms('edit_note')}${t('bd_edit_minutes')}</button>${g.ms==='draft'?`<button class="btn tonal has-icon st" data-act="bd_approve" data-id="${g.id}">${ms('task_alt')}${t('bd_approve_minutes')}</button>`:''}</div>`:''}</div>`
  :`<div class="empty">${t('bd_e_minutes')}${ed?`<div style="margin-top:12px">${BTN('bd_minutes','edit_note','bd_write_minutes',{id:g.id},'tonal')}</div>`:''}</div>`;
 const acts=M.actions.filter(x=>x.mtg===g.id);
 return'<div class="bd_root">'+deptHead(H1(esc(g.title)),'bd_back','meetings',extra)+
 `<div class="card outlined bd_info">${kv('event',t('bd_when'),esc(fFull(g.at)+' · '+fTime(g.at)))}${g.loc?kv('location_on',t('bd_where'),esc(g.loc)):''}${kv('category',t('bd_kind'),esc(t('bd_k_'+g.kind)+(c?' · '+c.name:'')))}
  <div class="skills">${g.status==='cancelled'?TAG('neutral',t('bd_st_cancelled')):TAG(q.met?'ok':q.marked?'bad':'neutral',q.n?t('bd_quorum_line',{p:q.present,n:q.n,q:q.need}):t('bd_no_voters'),q.met?'how_to_reg':'group')}</div>
  ${q.marked&&!q.met&&g.status!=='cancelled'?`<div class="t-body-m muted" style="margin-top:8px">${t('bd_q_warn')}</div>`:''}</div>
 <section class="section">${SH(t('bd_agenda'),ed?`<button class="btn text has-icon st" data-act="bd_item_new" data-id="${g.id}">${ms('add')}${t('bd_add_item')}</button>`:'')}${agenda}</section>
 <section class="section">${SH(t('bd_attendance'),ed&&g.status!=='cancelled'&&active().some(x=>!a[x.id])?`<button class="btn text has-icon st" data-act="bd_att_all" data-id="${g.id}">${ms('done_all')}${t(Object.keys(a).length?'bd_rest_present':'bd_all_present')}</button>`:'')}${att}</section>
 <section class="section">${SH(t('bd_motions'),ed?`<button class="btn text has-icon st" data-act="bd_motion_new" data-id="${g.id}">${ms('add')}${t('bd_record_motion')}</button>`:'')}${motions}</section>
 <section class="section">${SH(t('bd_minutes'))}${minutes}</section>
 <section class="section">${SH(t('bd_tab_actions'),ed?`<button class="btn text has-icon st" data-act="bd_act_new" data-mtg="${g.id}">${ms('add')}${t('bd_new_action')}</button>`:'')}${acts.length?`<div class="list">${acts.map(actionRow).join('')}</div>`:`<div class="empty">${t('bd_e_mtg_actions')}</div>`}</section>
 <section class="section bd_cards">${MH.files.attach({module:'board',entity:'meeting',entityId:g.id,title:t('bd_files_mtg')})}${MH.workflowCard({module:'board',entity:'meeting',entityId:g.id,entityLabel:g.title+' · '+fDate(g.at)})}</section></div>`}

/* ----- action items ----- */
function actionRow(a){const ed=canE();const g=mtg(a.mtg);
 const sub=[a.owner?mn(a.owner):t('bd_no_owner'),a.due?t('bd_due_x',{d:fDate(a.due)}):'',g&&st.page!=='mtg'?t('bd_from_x',{d:fDate(g.at)}):''].filter(Boolean).join(' · ');
 return`<div class="li">${ed?`<button class="bd_cbw st" data-act="${a.status==='done'?'bd_act_reopen':'bd_act_done'}" data-id="${a.id}" aria-label="${esc(t(a.status==='done'?'bd_reopen':'bd_mark_done'))}" title="${esc(t(a.status==='done'?'bd_reopen':'bd_mark_done'))}"><span class="cb ${a.status==='done'?'on':''}">${a.status==='done'?ms('check'):''}</span></button>`:`<span class="lead sq lo">${ms('task_alt')}</span>`}
 <span class="grow"><div class="t-body-l ${a.status==='done'?'bd_strike':''}">${esc(a.title)}</div><div class="t-body-m muted">${esc(sub)}</div>${actTag(a)?`<div class="skills">${actTag(a)}</div>`:''}</span>${ed?IB('bd_act_edit','edit',t('bd_edit_action'),{id:a.id}):''}</div>`}
function actionsTab(){if(!M.actions.length)return EV('task_alt','bd_e_actions','bd_e_actions_s',canE()?BTN('bd_act_new','add_task','bd_new_action'):'');
 const F={open:a=>a.status==='open',overdue:overdue,done:a=>a.status==='done',all:()=>true};
 const list=M.actions.filter(F[st.achip]||F.all).slice().sort((a,b)=>(a.status===b.status?0:a.status==='open'?-1:1)||((a.due||new Date(9e15))-(b.due||new Date(9e15))));
 return`${CHIPS(st.achip,['open','overdue','done','all'],'bd_achip','bd_ac_')}<div class="list" style="margin-top:12px">${list.map(actionRow).join('')||`<div class="empty">${t(st.achip==='overdue'?'bd_no_overdue':'bd_no_match')}</div>`}</div>`}

/* ----- resolutions register ----- */
function resTab(){const all=st.vchip==='all';const list=M.motions.filter(x=>all||x.rno).slice().sort((a,b)=>(mtg(b.mtg)||{at:0}).at-(mtg(a.mtg)||{at:0}).at||b.at-a.at);
 if(!M.motions.length)return EV('gavel','bd_e_res','bd_e_res_s');
 return`${CHIPS(st.vchip,['reg','all'],'bd_vchip','bd_vc_')}<div class="list" style="margin-top:12px">${list.map(mo=>{const g=mtg(mo.mtg);return`<button class="li st" data-act="bd_res" data-id="${mo.id}"><span class="lead sq ${mo.rno?'pri':'lo'}">${ms(mo.rno?'bookmark':'gavel')}</span><span class="grow"><div class="t-body-l bd_wrap">${esc(mo.text)}</div><div class="t-body-m muted num">${esc([mo.rno,g?fDate(g.at):'',t('bd_votes',{y:mo.yes,n:mo.no,a:mo.ab})].filter(Boolean).join(' · '))}</div><div class="skills">${resTag(mo.res)}</div></span></button>`}).join('')||`<div class="empty">${t('bd_e_reg')}</div>`}</div>`}

/* ----- policies ----- */
const CORE_POL=['bylaws','coi','whistleblower','retention','compensation'];
function policiesTab(){const ed=canE();const missing=CORE_POL.filter(k=>!M.policies.some(p=>p.kind===k));
 const rows=M.policies.slice().sort((a,b)=>CORE_POL.indexOf(a.kind)-CORE_POL.indexOf(b.kind)||a.title.localeCompare(b.title)).map(p=>{const n=policyNext(p);const due=policyDue(p);
  return`<div class="li"><button class="bd_main st" data-act="bd_pol" data-id="${p.id}"><span class="lead sq ${due?'md':'pri'}">${ms('policy')}</span><span class="grow"><div class="t-body-l">${esc(p.title)}</div><div class="t-body-m muted">${esc([p.adopted?t('bd_adopted_x',{d:fDate(p.adopted)}):t('bd_no_adopted'),p.reviewed?t('bd_reviewed_x',{d:fDate(p.reviewed)}):''].filter(Boolean).join(' · '))}</div>
  <div class="skills">${due?TAG('warn',t('bd_review_due')):n?TAG('neutral',t('bd_next_review',{d:fDate(n)})):''}</div></span></button>
  ${ed?`<span class="bd_act">${due?IB('bd_pol_review','task_alt',t('bd_mark_reviewed'),{id:p.id}):''}${IB('bd_pol_edit','edit',t('bd_edit_policy'),{id:p.id})}</span>`:''}</div>`}).join('');
 return`<div class="phone-note bd_note">${ms('info')}<div class="t-body-m grow">${t('bd_990_note')} ${LINK('https://www.irs.gov/charities-non-profits/exempt-organizations-annual-reporting-requirements-governance-form-990-part-vi',t('bd_src_990vi'))}</div></div>
 ${missing.length?`<div class="t-label-l bd_flbl">${t('bd_missing')}</div><div class="chips bd_wrapc">${missing.map(k=>`<button class="chip st" ${ed?'':'disabled'} data-act="bd_pol_new" data-k="${k}">${ms('add')}${t('bd_pk_'+k)}</button>`).join('')}</div>`:''}
 ${M.policies.length?`<div class="list" style="margin-top:12px">${rows}</div>`:EV('policy','bd_e_pol','bd_e_pol_s',ed?BTN('bd_pol_new','note_add','bd_add_policy'):'')}`}

/* ----- conflict-of-interest disclosures (edit level) ----- */
function coiTab(){const p=LP();if(!p||!p.data)return p&&p.status==='error'?MH.errorView(p.error,'bd_retry'):MH.loadingView();
 const y=st.coiYear;const list=sortRoster(active());if(!list.length)return EV('groups','bd_e_members','bd_e_coi_s');
 const by={};M.disc.filter(d=>d.year===y).forEach(d=>by[d.mem]=d);
 const unsent=list.filter(x=>!by[x.id]);const recv=list.filter(x=>by[x.id]&&by[x.id].status==='received').length;const flags=list.filter(x=>by[x.id]&&by[x.id].flag).length;
 const years=[yearOf()+1,yearOf(),yearOf()-1,yearOf()-2];
 return`<div class="bd_coihead"><div class="seg">${years.map(v=>`<button class="st ${v===y?'on':''}" data-act="bd_coi_year" data-v="${v}" aria-pressed="${v===y}">${v===y?ms('check'):''}<span class="num">${v}</span></button>`).join('')}</div>
 ${unsent.length?`<button class="btn tonal has-icon st" data-act="bd_coi_sendall">${ms('outgoing_mail')}${t('bd_coi_sendall',{n:unsent.length})}</button>`:''}</div>
 <div class="mini-stats"><div><b class="num">${recv}/${list.length}</b><span>${t('bd_coi_recv')}</span></div><div><b class="num">${list.length-unsent.length-recv}</b><span>${t('bd_coi_wait')}</span></div><div><b class="num">${flags}</b><span>${t('bd_coi_flag')}</span></div></div>
 <div class="list">${list.map(x=>{const d=by[x.id];const tag=!d?TAG('neutral',t('bd_coi_none')):d.status==='sent'?TAG('warn',t('bd_coi_sent_x',{d:fDate(d.sent)})):d.flag?TAG('bad',t('bd_coi_flagged'),'flag'):TAG('ok',t('bd_coi_clear'),'check_circle');
  return`<div class="li">${AV(x.n)}<span class="grow"><div class="t-body-l">${esc(x.n)}</div>${d&&d.status==='received'?`<div class="t-body-m muted">${esc(t('bd_coi_recv_x',{d:fDate(d.recv)}))}</div>`:''}${d&&d.flag&&d.details?`<div class="t-body-m bd_wrap">${esc(d.details)}</div>`:''}<div class="skills">${tag}</div></span>
  ${!d?`<button class="btn text st" data-act="bd_coi_send" data-m="${x.id}">${t('bd_coi_mark_sent')}</button>`:`<button class="btn text st" data-act="bd_coi_rec" data-id="${d.id}">${t(d.status==='sent'?'bd_coi_record':'bd_edit')}</button>`}</div>`}).join('')}</div>
 <p class="t-body-s muted">${t('bd_coi_foot')}</p>`}

/* ----- compliance calendar ----- */
function profileCard(){const s=M.set;const mg=canM();
 const rows=[kv('event_repeat',t('bd_fy_end'),esc(t('bd_fy_end_v',{m:monthName(s.fyEndMonth)}))),kv('account_balance',t('bd_entity'),esc(t('bd_et_'+s.entityType))),kv('mosque',t('bd_church'),esc(t(s.churchStatus?'bd_yes':'bd_no'))),kv('payments',t('bd_small'),esc(t(s.smallOrg?'bd_yes':'bd_no'))),kv('history_edu',t('bd_inc'),esc(s.incMonth&&s.incYear?monthName(s.incMonth)+' '+s.incYear:t('bd_not_set')))].join('');
 return`<div class="card outlined">${M.configured?'':`<div class="phone-note bd_note bd_warnnote">${ms('tune')}<div class="t-body-m grow">${t('bd_setup_first')}</div></div>`}<div class="bd_kvgrid">${rows}</div>
 ${mg?`<div class="btn-row" style="margin-top:8px"><button class="btn tonal has-icon st" data-act="bd_settings">${ms('edit')}${t('bd_edit')}</button></div>`:`<p class="t-body-m muted">${t('bd_manage_only')}</p>`}</div>`}
function filingsTab(){const cal=calendar();const ed=canE();
 const card=c=>{const {k,ap,n,s}=c;const src=SRC[k].map(([l,h])=>LINK(h,l)).join(' ');
  let status,body,act='';
  if(!ap.on){status=TAG('neutral',t('bd_not_required'));body=`<div class="t-body-m">${t(ap.why)}</div>`}
  else if(n&&n.missing){status=TAG('warn',t('bd_need_inc'));body=`<div class="t-body-m">${t('bd_rule_'+k)}</div>`}
  else if(!n){status=TAG('ok',t('bd_all_filed'),'check_circle');body=`<div class="t-body-m">${t('bd_rule_'+k)}</div>`}
  else{const d=days(n.due,today());status=s==='overdue'?TAG('bad',t('bd_overdue_d',{n:-d})):s==='open'?TAG('warn',t('bd_due_in',{n:d})):TAG('neutral',t('bd_due_in',{n:d}));
   body=`<div class="t-body-l num">${esc(t('bd_due_on',{d:fDate(n.due)}))}</div><div class="t-body-m muted">${esc(n.label)}${k==='si100'&&n.opens?' · '+esc(t('bd_window',{d:fDate(n.opens)})):''}</div><div class="t-body-m" style="margin-top:6px">${t('bd_rule_'+k)}</div>`;
   if(ed)act=`<button class="btn tonal has-icon st" data-act="bd_file" data-k="${k}" data-p="${esc(n.period)}" data-d="${iso(n.due)}">${ms('task_alt')}${t('bd_mark_filed')}</button>`}
  return`<div class="bd_card bd_fcard"><div class="bd_ctop"><span class="lead sq ${s==='overdue'?'hi':s==='open'?'md':'pri'}">${ms({si100:'badge',rrf1:'volunteer_activism',ftb199:'account_balance',irs990:'receipt_long'}[k])}</span><span class="grow"><h3 class="t-title-m bd_h">${esc(t('bd_fk_'+k))}</h3><div class="t-body-m muted">${esc(formName(k))}</div></span>${status}</div>${body}${act?`<div>${act}</div>`:''}<div class="bd_srcs t-body-s">${src}</div></div>`};
 const hist=M.filings.length?`<div class="list">${M.filings.map(f=>`<div class="li"><span class="lead sq lo">${ms('inventory')}</span><span class="grow"><div class="t-body-l">${esc(t('bd_fk_'+f.kind))} · ${esc(f.period.replace(/^FY/,t('bd_fy_short')+' '))}</div><div class="t-body-m muted">${esc([t('bd_filed_x',{d:fDate(f.filed)}),f.ref].filter(Boolean).join(' · '))}</div></span>${ed?IB('bd_unfile','undo',t('bd_undo_filed'),{id:f.id}):''}</div>`).join('')}</div>`:`<div class="empty">${t('bd_e_filings')}</div>`;
 return`${SH(t('bd_profile'))}${profileCard()}<section class="section">${SH(t('bd_calendar'))}<div class="bd_grid">${cal.map(card).join('')}</div><p class="t-body-s muted">${t('bd_cal_foot')}</p></section>
 <section class="section">${SH(t('bd_history'))}${hist}</section>`}

/* ----- elections ----- */
function electionsTab(){if(!M.elections.length)return EV('how_to_vote','bd_e_els','bd_e_els_s',canE()?BTN('bd_el_new','how_to_vote','bd_new_election'):'');
 return`<div class="list">${M.elections.map(e=>{const c=M.cands.filter(x=>x.el===e.id),v=M.voters.filter(x=>x.el===e.id);return`<button class="li st" data-act="bd_el" data-id="${e.id}">${DB(e.on)}<span class="grow"><div class="t-body-l">${esc(e.title)}</div><div class="t-body-m muted">${esc(t('bd_el_sub',{s:e.seats,c:c.length,v:v.length}))}</div><div class="skills">${TAG(e.status==='closed'?'ok':e.status==='open'?'info':'neutral',t('bd_es_'+e.status))}</div></span>${ms('chevron_right','flip muted')}</button>`}).join('')}</div>`}
function elPage(){const e=elc(st.elId),ed=canE();const c=M.cands.filter(x=>x.el===e.id).sort((a,b)=>b.votes-a.votes||a.n.localeCompare(b.n));const v=M.voters.filter(x=>x.el===e.id);
 const extra=ed?`<button class="btn tonal has-icon st" data-act="bd_el_edit" data-id="${e.id}">${ms('edit')}${t('bd_edit')}</button>`:'';
 const total=c.reduce((s,x)=>s+x.votes,0);
 return'<div class="bd_root">'+deptHead(H1(esc(e.title)),'bd_back','elections',extra)+
 `<div class="card outlined bd_info">${kv('event',t('bd_when'),esc(fFull(e.on)))}${kv('event_seat',t('bd_seats'),esc(String(e.seats)))}${e.notes?kv('notes',t('bd_notes'),`<span class="bd_pre">${esc(e.notes)}</span>`):''}<div class="skills">${TAG(e.status==='closed'?'ok':e.status==='open'?'info':'neutral',t('bd_es_'+e.status))}</div></div>
 <section class="section">${SH(t('bd_candidates'),ed?`<span class="btn-row">${c.length?`<button class="btn tonal has-icon st" data-act="bd_results" data-id="${e.id}">${ms('ballot')}${t('bd_record_results')}</button>`:''}<button class="btn text has-icon st" data-act="bd_cand_new" data-id="${e.id}">${ms('person_add')}${t('bd_add_candidate')}</button></span>`:'')}
 ${c.length?`<div class="list">${c.map(x=>`<div class="li">${AV(x.n)}<span class="grow"><div class="t-body-l">${esc(x.n)}</div><div class="t-body-m muted num">${esc([x.seat,t('bd_votes_n',{n:x.votes})].filter(Boolean).join(' · '))}</div>${total?`<div class="bar" style="max-width:240px;margin-top:6px"><i style="width:${Math.round(x.votes/total*100)}%"></i></div>`:''}${x.elected?`<div class="skills">${TAG('ok',t('bd_elected'),'how_to_reg')}</div>`:''}</span>${ed&&e.status!=='closed'?IB('bd_cand_rm','close',t('bd_remove_x',{n:x.n}),{id:x.id}):''}</div>`).join('')}</div>`:`<div class="empty">${t('bd_e_cands')}</div>`}</section>
 <section class="section">${SH(t('bd_voters_n',{n:v.length}),ed?`<button class="btn text has-icon st" data-act="bd_voter_new" data-id="${e.id}">${ms('group_add')}${t('bd_add_voters')}</button>`:'')}
 <p class="t-body-m muted" style="margin-top:0">${t('bd_voters_sub')}</p>
 ${v.length?`<div class="list">${v.map(x=>`<div class="li bd_vrow">${AV(x.n)}<span class="grow"><div class="t-body-l">${esc(x.n)}</div>${x.note?`<div class="t-body-m muted">${esc(x.note)}</div>`:''}</span>${ed?IB('bd_voter_rm','close',t('bd_remove_x',{n:x.n}),{id:x.id}):''}</div>`).join('')}</div>`:`<div class="empty">${t('bd_e_voters')}</div>`}</section>
 <section class="section bd_cards">${MH.files.attach({module:'board',entity:'election',entityId:e.id,title:t('bd_files_el')})}${MH.workflowCard({module:'board',entity:'election',entityId:e.id,entityLabel:e.title})}</section></div>`}

/* ---------- dialogs ---------- */
function memberDlg(id){const x=mem(id);if(!x)return;st.redraw=null;st.live=false;const coms=M.committees.filter(c=>c.mem.includes(id));const ed=canE();
 openDlg(head(esc(x.n))+`<div class="dlg-body"><div class="skills" style="margin-bottom:8px">${officeTag(x)}${x.status==='former'?TAG('neutral',t('bd_former')):''}${x.voting?'':TAG('neutral',t('bd_nonvoting'))}</div>
 ${kv('date_range',t('bd_term'),esc(x.ts||x.te?[x.ts?fDate(x.ts):'…',x.te?fDate(x.te):'…'].join(' – '):t('bd_not_set')))}${kv('repeat',t('bd_term_number'),esc(t('bd_term_n',{n:x.tn})+(M.set.termLimit?' · '+t('bd_limit_x',{n:M.set.termLimit}):'')))}
 ${M.priv?kv('mail',t('bd_email'),esc(x.email||'—'))+kv('call',t('bd_phone'),esc(x.phone||'—')):''}
 ${coms.length?kv('workspaces',t('bd_committees'),esc(coms.map(c=>c.name).join(', '))):''}${x.notes?kv('notes',t('bd_notes'),esc(x.notes)):''}
 ${finalTerm(x)&&x.status==='active'?`<div class="phone-note bd_note bd_warnnote">${ms('block')}<div class="t-body-m grow">${esc(t('bd_final_note',{n:M.set.termLimit}))}</div></div>`:''}</div>
 <div class="dlg-foot">${ed?`<button class="btn tonal has-icon st" data-act="bd_member_edit" data-id="${id}">${ms('edit')}${t('bd_edit')}</button>`:''}<button class="btn filled st" data-act="closeDlg">${t('bd_done_btn')}</button></div>`)}
function memberFormDlg(id,e={}){st.redraw=()=>memberFormDlg(id,e);const offTaken=o=>active().some(x=>x.office===o&&x.id!==id);
 dlg(t(id?'bd_edit_member':'bd_add_member'),`${tf('name',t('bd_full_name'),{err:e.name,a:'data-autofocus autocomplete="off"'})}
 ${sel('office',t('bd_office'),[['',t('bd_director')],...OFFICES.map(o=>[o,t('bd_of_'+o)+(offTaken(o)?' · '+t('bd_taken'):'')])],{err:e.office})}
 ${sw('voting',t('bd_voting'),t('bd_voting_sub'))}
 <div class="row2">${tf('ts',t('bd_term_start'),{type:'date'})}${tf('te',t('bd_term_end'),{type:'date',err:e.te,help:t('bd_term_end_help',{n:M.set.termYears})})}</div>
 ${tf('tn',t('bd_term_number'),{type:'number',err:e.tn,a:'min="1" max="20" inputmode="numeric"',help:M.set.termLimit?t('bd_limit_x',{n:M.set.termLimit}):t('bd_tn_help')})}
 <div class="row2">${tf('email',t('bd_email'),{type:'email',err:e.email})}${tf('phone',t('bd_phone'),{type:'tel'})}</div>
 ${ta('notes',t('bd_notes'))}
 ${id?`<div><div class="t-label-l bd_flbl">${t('bd_status')}</div>${segF('status',[['active',t('bd_rc_current')],['former',t('bd_former')]])}</div>`:''}`,
 foot(t('bd_save'),'bd_member_save',{id:id||''},id&&canM()?`<button class="btn text st bd_danger" data-act="bd_member_del" data-id="${id}">${t('bd_delete')}</button><span class="grow"></span>`:''))}
function committeeDlg(id){const c=com(id);if(!c)return closeDlg();st.redraw=()=>committeeDlg(id);st.live=true;const ed=canE();const others=active().filter(x=>!c.mem.includes(x.id));
 openDlg(head(esc(c.name))+`<div class="dlg-body">${c.charter?`<div class="t-label-l bd_flbl">${t('bd_charter')}</div><p class="t-body-l bd_pre" style="margin-top:0">${esc(c.charter)}</p>`:''}
 ${kv('person',t('bd_com_chair'),esc(c.chair?mn(c.chair):t('bd_not_set')))}
 <div class="t-label-l bd_flbl">${t('bd_members_n',{n:c.mem.length})}</div>
 <div class="list">${c.mem.map(mid=>`<div class="li">${AV(mn(mid))}<span class="grow t-body-l">${esc(mn(mid))}</span>${ed?IB('bd_com_rm','person_remove',t('bd_remove_x',{n:mn(mid)}),{c:id,m:mid}):''}</div>`).join('')||`<div class="empty">${t('bd_e_com_members')}</div>`}</div>
 ${ed&&others.length?`<div class="bd_addrow">${sel('cm',t('bd_add_to_com'),memOpts(t('bd_choose_member'),others))}<button class="btn tonal st" data-act="bd_com_add" data-id="${id}">${t('bd_add')}</button></div>`:''}</div>
 <div class="dlg-foot">${ed?`<button class="btn text has-icon st" data-act="bd_com_edit" data-id="${id}">${ms('edit')}${t('bd_edit')}</button>`:''}<button class="btn filled st" data-act="closeDlg">${t('bd_done_btn')}</button></div>`)}
function committeeFormDlg(id,e={}){st.redraw=()=>committeeFormDlg(id,e);
 dlg(t(id?'bd_edit_committee':'bd_new_committee'),`${tf('name',t('bd_com_name'),{err:e.name,a:'data-autofocus autocomplete="off"',help:t('bd_com_name_help')})}${ta('charter',t('bd_charter'),{help:t('bd_charter_help')})}${sel('chair',t('bd_com_chair'),memOpts(t('bd_none')))}`,
 foot(t('bd_save'),'bd_com_save',{id:id||''},id&&canM()?`<button class="btn text st bd_danger" data-act="bd_com_del" data-id="${id}">${t('bd_delete')}</button><span class="grow"></span>`:''))}
function meetingFormDlg(id,e={}){st.redraw=()=>meetingFormDlg(id,e);
 dlg(t(id?'bd_edit_meeting':'bd_new_meeting'),`${tf('title',t('bd_mtg_title'),{err:e.title,a:'data-autofocus autocomplete="off"'})}
 ${sel('kind',t('bd_kind'),['regular','special','annual','committee'].map(k=>[k,t('bd_k_'+k)]))}
 ${st.f.kind==='committee'?sel('com',t('bd_committee'),[['',t('bd_choose_com')],...M.committees.map(c=>[c.id,c.name])],{err:e.com}):''}
 <div class="row2">${tf('date',t('bd_date'),{type:'date',err:e.date})}${tf('time',t('bd_time'),{type:'time',err:e.time})}</div>
 ${tf('loc',t('bd_location'),{help:t('bd_loc_help')})}
 ${id?`<div><div class="t-label-l bd_flbl">${t('bd_status')}</div>${segF('status',[['planned',t('bd_st_planned')],['held',t('bd_st_held')],['cancelled',t('bd_st_cancelled')]])}</div>`:''}`,
 foot(t('bd_save'),'bd_mtg_save',{id:id||''},id&&canM()?`<button class="btn text st bd_danger" data-act="bd_mtg_del" data-id="${id}">${t('bd_delete')}</button><span class="grow"></span>`:''))}
function itemFormDlg(mtgId,id,e={}){st.redraw=()=>itemFormDlg(mtgId,id,e);
 dlg(t(id?'bd_edit_item':'bd_add_item'),`${tf('title',t('bd_item_title'),{err:e.title,a:'data-autofocus autocomplete="off"'})}
 ${sel('kind',t('bd_item_kind'),['info','discussion','decision','consent'].map(k=>[k,t('bd_ik_'+k)]),{help:t('bd_ik_help')})}
 <div class="row2">${tf('who',t('bd_presenter'))}${tf('dur',t('bd_minutes_len'),{type:'number',err:e.dur,a:'min="0" max="600" inputmode="numeric"'})}</div>
 ${tf('link',t('bd_link'),{type:'url',err:e.link,help:t('bd_link_help')})}`,
 foot(t('bd_save'),'bd_item_save',{m:mtgId,id:id||''},id?`<button class="btn text st bd_danger" data-act="bd_item_del" data-id="${id}">${t('bd_delete')}</button><span class="grow"></span>`:''))}
function motionFormDlg(mtgId,id,e={}){st.redraw=()=>motionFormDlg(mtgId,id,e);const g=mtg(mtgId);const q=quorum(g);
 const people=memOpts(t('bd_none'));
 dlg(t(id?'bd_edit_motion':'bd_record_motion'),`${q.marked&&!q.met?`<div class="phone-note bd_note bd_warnnote">${ms('warning')}<div class="t-body-m grow">${t('bd_q_warn')}</div></div>`:''}
 ${ta('text',t('bd_motion_text'),{err:e.text,a:'data-autofocus',help:t('bd_motion_help')})}
 <div class="row2">${sel('by',t('bd_moved_by'),people)}${sel('sec',t('bd_seconded_by'),people,{err:e.sec})}</div>
 <div class="bd_row3">${tf('yes',t('bd_for'),{type:'number',err:e.yes,a:'min="0" inputmode="numeric"'})}${tf('no',t('bd_against'),{type:'number',a:'min="0" inputmode="numeric"'})}${tf('ab',t('bd_abstain'),{type:'number',a:'min="0" inputmode="numeric"'})}</div>
 <div class="t-body-s muted" style="margin-top:-12px">${esc(e.votes||t('bd_votes_help'))}</div>
 ${sel('res',t('bd_result'),[['',t('bd_res_auto')],...['carried','failed','tabled','withdrawn'].map(k=>[k,t('bd_res_'+k)])])}
 ${sw('reg',t('bd_add_register'),t('bd_add_register_sub'))}${st.f.reg?tf('rno',t('bd_res_no'),{err:e.rno}):''}`,
 foot(t('bd_save'),'bd_motion_save',{m:mtgId,id:id||''},id&&canM()?`<button class="btn text st bd_danger" data-act="bd_motion_del" data-id="${id}">${t('bd_delete')}</button><span class="grow"></span>`:''))}
function minutesDlg(id,e={}){st.redraw=()=>minutesDlg(id,e);const g=mtg(id);
 dlg(t('bd_minutes_for',{d:fDate(g.at)}),`<p class="t-body-m muted" style="margin:0">${t('bd_minutes_help')}</p>${ta('min',t('bd_minutes'),{err:e.min,a:'data-autofocus rows="14" style="height:320px"'})}`,
 foot(t('bd_save_draft'),'bd_minutes_save',{id}))}
function approveDlg(id,e={}){st.redraw=()=>approveDlg(id,e);
 dlg(t('bd_approve_minutes'),`<p class="t-body-l" style="margin:0">${t('bd_approve_help')}</p>${tf('on',t('bd_approved_on'),{type:'date',err:e.on})}`,foot(t('bd_approve'),'bd_approve_ok',{id}))}
function actionFormDlg(id,e={}){st.redraw=()=>actionFormDlg(id,e);
 dlg(t(id?'bd_edit_action':'bd_new_action'),`${tf('title',t('bd_act_title'),{err:e.title,a:'data-autofocus autocomplete="off"'})}${sel('owner',t('bd_owner'),memOpts(t('bd_no_owner')))}${tf('due',t('bd_due'),{type:'date'})}
 ${!id&&M.meetings.length?sel('mtg',t('bd_from_meeting'),[['',t('bd_none')],...M.meetings.slice(0,30).map(g=>[g.id,fDate(g.at)+' · '+g.title])]):''}`,
 foot(t('bd_save'),'bd_act_save',{id:id||''},id&&canM()?`<button class="btn text st bd_danger" data-act="bd_act_del" data-id="${id}">${t('bd_delete')}</button><span class="grow"></span>`:''))}
function policyFormDlg(id,e={}){st.redraw=()=>policyFormDlg(id,e);
 dlg(t(id?'bd_edit_policy':'bd_add_policy'),`${sel('kind',t('bd_pol_kind'),[...CORE_POL,'other'].map(k=>[k,t('bd_pk_'+k)]))}${tf('title',t('bd_pol_title'),{err:e.title,a:'autocomplete="off"'})}
 <div class="row2">${tf('adopted',t('bd_adopted'),{type:'date',err:e.adopted})}${tf('reviewed',t('bd_last_review'),{type:'date',err:e.reviewed})}</div>
 ${sel('every',t('bd_review_every'),[['0',t('bd_no_schedule')],['12',t('bd_every_m',{n:12})],['24',t('bd_every_m',{n:24})],['36',t('bd_every_m',{n:36})]])}
 ${tf('link',t('bd_doc_link'),{type:'url',err:e.link,help:t('bd_link_help')})}`,
 foot(t('bd_save'),'bd_pol_save',{id:id||''},id&&canM()?`<button class="btn text st bd_danger" data-act="bd_pol_del" data-id="${id}">${t('bd_delete')}</button><span class="grow"></span>`:''))}
function coiRecDlg(id,e={}){st.redraw=()=>coiRecDlg(id,e);const d=M.disc.find(x=>x.id===id);if(!d)return closeDlg();
 dlg(t('bd_coi_record_for',{n:mn(d.mem),y:d.year}),`${tf('recv',t('bd_coi_recv_on'),{type:'date',err:e.recv})}${sw('flag',t('bd_coi_has'),t('bd_coi_has_sub'))}${st.f.flag?ta('details',t('bd_coi_details'),{err:e.details,help:t('bd_coi_details_help')}):''}${MH.files.attach({module:'board',entity:'disclosure',entityId:d.id,title:t('bd_files_coi'),sensitive:true})}`,
 foot(t('bd_save'),'bd_coi_rec_save',{id}))}
function fileDlg(k,p,due,e={}){st.redraw=()=>fileDlg(k,p,due,e);
 dlg(t('bd_mark_filed_x',{f:formName(k)}),`<p class="t-body-m muted" style="margin:0">${esc(t('bd_file_help'))}</p>${tf('on',t('bd_filed_on'),{type:'date',err:e.on})}${tf('ref',t('bd_reference'),{help:t('bd_reference_help')})}`,
 foot(t('bd_save'),'bd_file_save',{k,p,d:due}))}
function settingsDlg(e={}){st.redraw=()=>settingsDlg(e);
 dlg(t('bd_edit_profile'),`${sel('fy',t('bd_fy_end'),Array.from({length:12},(_,i)=>[String(i+1),t('bd_fy_end_v',{m:monthName(i+1)})]))}
 <div><div class="t-label-l bd_flbl">${t('bd_entity')}</div>${segF('et',[['religious',t('bd_et_religious')],['publicBenefit',t('bd_et_publicBenefit')]])}<div class="t-body-s muted" style="margin-top:6px">${t('bd_entity_help')}</div></div>
 ${sw('church',t('bd_church'),t('bd_church_sub'))}${sw('small',t('bd_small'),t('bd_small_sub'))}${sw('ag',t('bd_ag'),t('bd_ag_sub'))}
 <div class="row2">${sel('im',t('bd_inc_month'),[['',t('bd_not_set')],...Array.from({length:12},(_,i)=>[String(i+1),monthName(i+1)])])}${tf('iy',t('bd_inc_year'),{type:'number',err:e.iy,a:'min="1850" inputmode="numeric"'})}</div>
 <div class="t-body-s muted" style="margin-top:-12px">${t('bd_inc_help')}</div>
 <div class="divider"></div>
 <div><div class="t-label-l bd_flbl">${t('bd_quorum_rule')}</div>${segF('qk',[['majority',t('bd_qk_majority')],['number',t('bd_qk_number')]])}</div>
 ${st.f.qk==='number'?tf('qn',t('bd_quorum_n'),{type:'number',err:e.qn,a:'min="1" inputmode="numeric"'}):`<div class="t-body-s muted" style="margin-top:-12px">${t('bd_qk_help')}</div>`}
 <div class="row2">${sel('ty',t('bd_term_len'),['1','2','3','4','5','6'].map(n=>[n,t('bd_years_n',{n})]))}${sel('tl',t('bd_term_limit'),[['0',t('bd_no_limit')],...['1','2','3','4','5','6'].map(n=>[n,t('bd_terms_n',{n})])])}</div>
 <div class="t-body-s muted" style="margin-top:-12px">${t('bd_bylaws_help')}</div>`,foot(t('bd_save'),'bd_settings_save'))}
function electionFormDlg(id,e={}){st.redraw=()=>electionFormDlg(id,e);
 dlg(t(id?'bd_edit_election':'bd_new_election'),`${tf('title',t('bd_el_title'),{err:e.title,a:'data-autofocus autocomplete="off"'})}<div class="row2">${tf('on',t('bd_date'),{type:'date',err:e.on})}${tf('seats',t('bd_seats'),{type:'number',err:e.seats,a:'min="1" max="50" inputmode="numeric"'})}</div>${ta('notes',t('bd_notes'))}
 ${id?`<div><div class="t-label-l bd_flbl">${t('bd_status')}</div>${segF('status',['planned','open','closed'].map(k=>[k,t('bd_es_'+k)]))}</div>`:''}`,
 foot(t('bd_save'),'bd_el_save',{id:id||''},id&&canM()?`<button class="btn text st bd_danger" data-act="bd_el_del" data-id="${id}">${t('bd_delete')}</button><span class="grow"></span>`:''))}
function candDlg(elId,e={}){st.redraw=()=>candDlg(elId,e);
 dlg(t('bd_add_candidate'),`${tf('name',t('bd_full_name'),{err:e.name,a:'data-autofocus autocomplete="off"'})}${tf('seat',t('bd_seat'),{help:t('bd_seat_help')})}`,foot(t('bd_add'),'bd_cand_save',{id:elId}))}
function voterDlg(elId,e={}){st.redraw=()=>voterDlg(elId,e);
 dlg(t('bd_add_voters'),`<p class="t-body-m muted" style="margin:0">${t('bd_voters_help')}</p>${ta('names',t('bd_voter_names'),{err:e.names,a:'data-autofocus rows="8" style="height:200px"'})}${tf('note',t('bd_voter_note'),{help:t('bd_voter_note_help')})}`,foot(t('bd_add'),'bd_voter_save',{id:elId}))}
function resultsDlg(elId,e={}){st.redraw=()=>resultsDlg(elId,e);const el=elc(elId);const c=M.cands.filter(x=>x.el===elId);
 dlg(t('bd_record_results'),`<p class="t-body-m muted" style="margin:0">${esc(t('bd_results_help',{n:el.seats}))}</p>
 ${c.map(x=>`<div class="bd_resrow"><div class="grow"><div class="t-body-l">${esc(x.n)}</div></div>${tf('v_'+x.id,t('bd_votes_lbl'),{type:'number',err:e['v_'+x.id],a:'min="0" inputmode="numeric"'})}<button type="button" class="switch ${st.f['e_'+x.id]?'on':''}" data-act="bd_fsw" data-g="e_${x.id}" role="switch" aria-checked="${!!st.f['e_'+x.id]}" aria-label="${esc(t('bd_elected_x',{n:x.n}))}"></button></div>`).join('')}
 <button class="btn text has-icon st" data-act="bd_top" data-id="${elId}">${ms('leaderboard')}${t('bd_mark_top',{n:el.seats})}</button>`,foot(t('bd_save_results'),'bd_results_save',{id:elId}))}
function confirmDlg(title,body,btn,act,data){st.redraw=null;openDlg(head(esc(title))+`<div class="dlg-body"><p class="t-body-l" style="margin:0">${esc(body)}</p></div><div class="dlg-foot"><button class="btn text st" data-act="closeDlg">${t('bd_cancel')}</button><button class="btn filled st" data-act="${act}" ${dataAttrs(data)}>${esc(btn)}</button></div>`)}

/* ---------- record dialogs with files and workflows ---------- */
const cards=(entity,id,label,title,o={})=>`<div class="bd_cards">${MH.files.attach({module:'board',entity,entityId:id,title,...o})}${MH.workflowCard({module:'board',entity,entityId:id,entityLabel:label})}</div>`;
function polDlg(id){const p=M.policies.find(x=>x.id===id);if(!p)return closeDlg();st.redraw=null;st.live=false;const n=policyNext(p);
 openDlg(head(esc(p.title))+`<div class="dlg-body">${kv('policy',t('bd_pol_kind'),esc(t('bd_pk_'+p.kind)))}${kv('event_available',t('bd_adopted'),esc(p.adopted?fDate(p.adopted):t('bd_not_set')))}${kv('history',t('bd_last_review'),esc(p.reviewed?fDate(p.reviewed):t('bd_not_set')))}${n?kv('event_repeat',t('bd_next_rev_l'),esc(fDate(n))):''}
 ${p.link?`<div class="skills">${LINK(p.link,t('bd_open_doc'))}</div>`:''}${cards('policy',p.id,p.title,t('bd_files_pol'))}</div>
 <div class="dlg-foot">${canE()?`<button class="btn tonal has-icon st" data-act="bd_pol_edit" data-id="${id}">${ms('edit')}${t('bd_edit')}</button>`:''}<button class="btn filled st" data-act="closeDlg">${t('bd_done_btn')}</button></div>`)}
function resDlg(id){const mo=M.motions.find(x=>x.id===id);if(!mo)return closeDlg();st.redraw=null;st.live=false;const g=mtg(mo.mtg);
 openDlg(head(esc(mo.rno||t('bd_s_res')))+`<div class="dlg-body"><p class="t-body-l bd_pre" style="margin-top:0">${esc(mo.text)}</p>
 ${g?kv('event',t('bd_s_meeting'),esc(g.title+' · '+fDate(g.at))):''}${mo.by||mo.sec?kv('record_voice_over',t('bd_moved_by'),esc([mn(mo.by),mo.sec?t('bd_seconded_x',{n:mn(mo.sec)}):''].filter(Boolean).join(' · '))):''}${kv('how_to_vote',t('bd_result'),esc(t('bd_votes',{y:mo.yes,n:mo.no,a:mo.ab})))}
 <div class="skills">${resTag(mo.res)}</div>${cards('resolution',mo.id,mo.rno?mo.rno+' · '+mo.text.slice(0,60):mo.text.slice(0,80),t('bd_files_res'))}</div>
 <div class="dlg-foot">${g?`<button class="btn tonal has-icon st" data-act="bd_mtg" data-id="${g.id}">${ms('event')}${t('bd_open_mtg')}</button>`:''}<button class="btn filled st" data-act="closeDlg">${t('bd_done_btn')}</button></div>`)}

/* ---------- guided flows (MH.wizard), modeled on Boardable's agenda builder and minutes maker and OnBoard's minutes builder ---------- */
const W_=k=>'bd_w_'+k;
const wv=(k,fb)=>{const x=MH.val(W_(k));return x===undefined?fb:x};
const F=o=>MH.field({...o,id:W_(o.id)});
const wsw=(k,on,lbl,sub)=>`<div class="switch-row"><div><div class="t-body-l">${esc(lbl)}</div>${sub?`<div class="t-body-m muted">${esc(sub)}</div>`:''}</div><button type="button" id="${W_(k)}" class="switch st ${on?'on':''}" data-act="bd_wsw" role="switch" aria-checked="${!!on}" aria-label="${esc(lbl)}"></button></div>`;
const wErr=m=>m?`<div class="si-err bd_werr" role="alert">${ms('error')}<span>${esc(m)}</span></div>`:'';
const due14=()=>iso(new Date(today().getTime()+14*DAYMS));
const BLANK={rows:()=>({n:'',o:'',vot:true,em:''}),ag:()=>({t:'',k:'discussion',d:'10',p:'',l:''}),acts:()=>({t:'',o:'',d:due14()})};
const FIRST={rows:'rn',ag:'at',acts:'xt'};
const rowHead=(list,i,n,lbl,move)=>`<div class="bd_wrow_h"><span class="t-label-l muted num">${esc(lbl)}</span><span class="bd_act">${move&&i>0?IB('bd_wz_row','arrow_upward',t('bd_move_up'),{list,op:'up',i}):''}${move&&i<n-1?IB('bd_wz_row','arrow_downward',t('bd_move_down'),{list,op:'down',i}):''}${IB('bd_wz_row','close',t('bd_wz_remove_row'),{list,op:'rm',i})}</span></div>`;
const addRow=(list,ic,lk)=>`<div><button type="button" class="btn text has-icon st" data-act="bd_wz_row" data-list="${list}" data-op="add">${ms(ic)}${t(lk)}</button></div>`;
const yearsOpts=()=>['1','2','3','4','5','6'].map(n=>[n,t('bd_years_n',{n})]);
const limitOpts=()=>[['0',t('bd_no_limit')],...['1','2','3','4','5','6'].map(n=>[n,t('bd_terms_n',{n})])];
const monthOpts=blank=>[...(blank?[['',t('bd_not_set')]]:[]),...Array.from({length:12},(_,i)=>[String(i+1),monthName(i+1)])];
/* open a wizard only once the data is in (the Home checklist can start one before the module has loaded) */
function openWz(make,...a){if(!sync()){LD();snack(t('bd_wait'),'hourglass_empty');return}st.redraw=null;st.live=false;const w=make(...a);if(w){st.wz=w;w.open()}}

/* ----- 1. Set up the board: bylaws rules → members and officers → committees → legal profile → review ----- */
const COMS=['finance','governance','audit','fundraising','facilities','religious'];
const termEndOf=v=>{if(v.te)return pISO(v.te);const s=pISO(v.ts)||today();return new Date(s.getFullYear()+(+v.ty||M.set.termYears||2),s.getMonth(),s.getDate()-1)};
const comNames=v=>{const have=new Set(M.committees.map(c=>c.name.toLowerCase()));const out=[];
 [...Object.keys(v.coms||{}).filter(k=>v.coms[k]).map(k=>t('bd_cm_'+k)),...String(v.cother||'').split('\n').map(s=>s.trim()).filter(s=>s.length>=2)]
  .forEach(n=>{const k=n.toLowerCase();if(!have.has(k)&&!out.some(x=>x.toLowerCase()===k))out.push(n)});return out};
function setupWizard(){const s=M.set;const held=new Set(active().map(x=>x.office).filter(Boolean));const offs=OFFICES.filter(o=>!held.has(o));
 const have=new Set(M.committees.map(c=>c.name.toLowerCase()));const comOpts=COMS.filter(k=>!have.has(t('bd_cm_'+k).toLowerCase()));
 const rows=offs.map(o=>({...BLANK.rows(),o}));if(!M.members.length||!rows.length)rows.push(BLANK.rows());
 return MH.wizard({id:'board.setup',title:t('bd_wz_setup'),finishLabel:t('bd_wz_setup_finish'),
  initial:{qk:s.quorumKind,qn:s.quorumNumber?String(s.quorumNumber):'',ty:String(s.termYears),tl:String(s.termLimit),rows,ts:iso(today()),te:'',
   coms:Object.fromEntries(comOpts.map(k=>[k,k==='finance'||k==='governance'])),cother:'',
   fy:String(s.fyEndMonth),et:s.entityType,church:!!s.churchStatus,small:!!s.smallOrg,ag:!!s.agRegistered,im:s.incMonth?String(s.incMonth):'',iy:s.incYear?String(s.incYear):'',_ds:false,_dm:[],_dc:[]},
  steps:[
   {id:'rules',title:t('bd_wz_rules'),sub:t('bd_wz_rules_sub'),skip:()=>!canM(),
    render:(v,e)=>F({id:'qk',label:t('bd_quorum_rule'),kind:'select',value:v.qk,options:[['majority',t('bd_qk_majority_l')],['number',t('bd_qk_number')]],help:t('bd_wz_qk_help'),autofocus:true})+
     F({id:'qn',label:t('bd_quorum_n'),kind:'number',value:v.qn,err:e.qn,help:t('bd_wz_qn_help'),attrs:'min="1" max="500" inputmode="numeric"'})+
     `<div class="row2">${F({id:'ty',label:t('bd_term_len'),kind:'select',value:v.ty,options:yearsOpts()})}${F({id:'tl',label:t('bd_term_limit'),kind:'select',value:v.tl,options:limitOpts()})}</div>`,
    read:v=>({qk:wv('qk',v.qk),qn:wv('qn',v.qn),ty:wv('ty',v.ty),tl:wv('tl',v.tl)}),
    validate:v=>v.qk==='number'&&!intOk(v.qn,1,500)?{qn:t('bd_err_qn')}:null,
    summary:v=>[[t('bd_quorum_rule'),esc(v.qk==='number'?t('bd_quorum_fixed',{n:v.qn}):t('bd_qk_majority_l'))],[t('bd_term_len'),esc(t('bd_years_n',{n:v.ty}))],[t('bd_term_limit'),esc(v.tl==='0'?t('bd_no_limit'):t('bd_terms_n',{n:v.tl}))]]},
   {id:'members',title:t('bd_wz_members'),sub:t('bd_wz_members_sub'),
    render:(v,e)=>{const ex=active();return`${ex.length?`<div class="phone-note bd_note">${ms('groups')}<div class="t-body-m grow">${esc(t('bd_wz_have',{n:sortRoster(ex).map(x=>x.n).join(MH.lang==='ar'?'، ':', ')}))}</div></div>`:''}${wErr(e.list)}
     ${v.rows.map((r,i)=>`<div class="bd_wrow">${rowHead('rows',i,v.rows.length,t('bd_wz_person_n',{n:i+1}))}
      ${F({id:'rn'+i,label:t('bd_full_name'),value:r.n,err:e['n'+i],autofocus:i===0,attrs:'autocomplete="off"'})}
      <div class="row2">${F({id:'ro'+i,label:t('bd_office'),kind:'select',value:r.o,err:e['o'+i],options:[['',t('bd_director')],...OFFICES.map(o=>[o,t('bd_of_'+o)])]})}${F({id:'re'+i,label:t('bd_email'),kind:'email',value:r.em,err:e['e'+i],optional:true})}</div>
      ${wsw('rv'+i,r.vot,t('bd_voting'),'')}</div>`).join('')}${addRow('rows','person_add','bd_wz_add_person')}
     <div class="row2">${F({id:'ts',label:t('bd_term_start'),kind:'date',value:v.ts,err:e.ts})}${F({id:'te',label:t('bd_term_end'),kind:'date',value:v.te,err:e.te,optional:true,help:t('bd_wz_te_help',{n:v.ty})})}</div>`},
    read:v=>({rows:v.rows.map((r,i)=>({n:wv('rn'+i,r.n),o:wv('ro'+i,r.o),em:wv('re'+i,r.em),vot:wv('rv'+i,r.vot)})),ts:wv('ts',v.ts),te:wv('te',v.te)}),
    validate:v=>{const e={};const named=v.rows.map((r,i)=>[r,i]).filter(([r])=>r.n);if(!named.length&&!active().length)e.n0=e.list=t('bd_wz_err_none');const seen={};
     named.forEach(([r,i])=>{if(r.n.length<2)e['n'+i]=t('bd_err_name');else if(active().some(x=>x.n.toLowerCase()===r.n.toLowerCase())||named.some(([q,j])=>j<i&&q.n.toLowerCase()===r.n.toLowerCase()))e['n'+i]=t('bd_wz_err_dup');
      if(!emailOk(r.em))e['e'+i]=t('bd_err_email');
      if(r.o){const h=active().find(x=>x.office===r.o);if(h)e['o'+i]=t('bd_err_office',{n:h.n});else if(seen[r.o])e['o'+i]=t('bd_wz_err_office2');seen[r.o]=1}});
     if(!pISO(v.ts))e.ts=t('bd_err_date');else if(v.te&&v.te<=v.ts)e.te=t('bd_err_te');return e},
    summary:v=>{const l=v.rows.filter(r=>r.n);return[[t('bd_wz_new_people'),l.length?esc(l.map(r=>r.n+(r.o?' ('+t('bd_of_'+r.o)+')':'')+(r.vot?'':' · '+t('bd_nonvoting'))).join(MH.lang==='ar'?'، ':', ')):''],[t('bd_term'),esc(fDate(pISO(v.ts))+' – '+fDate(termEndOf(v)))]]}},
   {id:'committees',title:t('bd_committees'),sub:t('bd_wz_coms_sub'),
    render:v=>`${M.committees.length?`<div class="phone-note bd_note">${ms('workspaces')}<div class="t-body-m grow">${esc(t('bd_wz_have_coms',{n:M.committees.map(c=>c.name).join(MH.lang==='ar'?'، ':', ')}))}</div></div>`:''}
     <div>${Object.keys(v.coms).map(k=>wsw('c_'+k,v.coms[k],t('bd_cm_'+k),t('bd_cm_'+k+'_s'))).join('')}</div>
     ${F({id:'cother',label:t('bd_wz_other_coms'),kind:'textarea',value:v.cother,optional:true,help:t('bd_wz_other_coms_help'),attrs:'rows="3"'})}`,
    read:v=>({coms:Object.fromEntries(Object.keys(v.coms).map(k=>[k,wv('c_'+k,v.coms[k])])),cother:wv('cother',v.cother)}),
    validate:v=>String(v.cother||'').split('\n').some(s=>s.trim().length>120)?{cother:t('bd_wz_err_com_long')}:null,
    summary:v=>[[t('bd_wz_new_coms'),esc(comNames(v).join(MH.lang==='ar'?'، ':', '))]]},
   {id:'legal',title:t('bd_wz_legal'),sub:t('bd_wz_legal_sub'),skip:()=>!canM(),
    render:(v,e)=>`${F({id:'fy',label:t('bd_fy_end'),kind:'select',value:v.fy,options:Array.from({length:12},(_,i)=>[String(i+1),t('bd_fy_end_v',{m:monthName(i+1)})]),autofocus:true})}
     ${F({id:'et',label:t('bd_entity'),kind:'select',value:v.et,options:[['religious',t('bd_et_religious')],['publicBenefit',t('bd_et_publicBenefit')]],help:t('bd_entity_help')})}
     <div>${wsw('church',v.church,t('bd_church'),t('bd_church_sub'))}${wsw('small',v.small,t('bd_small'),t('bd_small_sub'))}${wsw('ag',v.ag,t('bd_ag'),t('bd_ag_sub'))}</div>
     <div class="row2">${F({id:'im',label:t('bd_inc_month'),kind:'select',value:v.im,options:monthOpts(true)})}${F({id:'iy',label:t('bd_inc_year'),kind:'number',value:v.iy,err:e.iy,attrs:'min="1850" inputmode="numeric"'})}</div>
     <div class="t-body-s muted">${t('bd_inc_help')}</div>`,
    read:v=>({fy:wv('fy',v.fy),et:wv('et',v.et),church:wv('church',v.church),small:wv('small',v.small),ag:wv('ag',v.ag),im:wv('im',v.im),iy:wv('iy',v.iy)}),
    validate:v=>v.iy!==''&&!intOk(v.iy,1850,yearOf())?{iy:t('bd_err_year',{y:yearOf()})}:v.iy!==''&&!v.im?{iy:t('bd_err_inc_month')}:null,
    summary:v=>[[t('bd_fy_end'),esc(t('bd_fy_end_v',{m:monthName(+v.fy)}))],[t('bd_entity'),esc(t('bd_et_'+v.et))],[t('bd_church'),esc(t(v.church?'bd_yes':'bd_no'))],[t('bd_small'),esc(t(v.small?'bd_yes':'bd_no'))],[t('bd_inc'),v.im&&v.iy?esc(monthName(+v.im)+' '+v.iy):'']]}],
  onFinish:async v=>{
   try{if(canM()&&!v._ds){await MH.db.m('BdSaveSettings',{fyEndMonth:+v.fy,entityType:v.et,churchStatus:!!v.church,smallOrg:!!v.small,agRegistered:!!v.ag,incMonth:v.im?+v.im:null,incYear:v.iy?+v.iy:null,quorumKind:v.qk,quorumNumber:v.qk==='number'?+v.qn:null,termYears:+v.ty,termLimit:+v.tl});v._ds=true}
    const te=iso(termEndOf(v));
    for(const r of v.rows.filter(r=>r.n)){if(v._dm.includes(r.n))continue;await MH.db.m('BdCreateMember',{name:r.n,office:r.o||'',voting:!!r.vot,termStart:v.ts,termEnd:te,termNumber:1,email:r.em||null,phone:null,notes:null});v._dm.push(r.n)}
    for(const n of comNames(v)){if(v._dc.includes(n))continue;await MH.db.m('BdCreateCommittee',{name:n,charter:null,chairId:null});v._dc.push(n)}}
   catch(e){MH.refresh('board.');snack(t('bd_wz_partial',{e:e.message||t('bd_err')}),'error');return null}
   await MH.refresh('board.');st.tab='roster';st.page='main';snack(t('bd_wz_setup_done',{m:v._dm.length,c:v._dc.length}),'groups');if(MH.view!=='board')go('board');else render();return true}})}

/* ----- 2. Prepare a meeting: details → agenda → board packet → notice → review ----- */
const STD_AGENDA=[['call','info',5],['minutes','consent',5],['reports','info',20],['committees','info',15],['old','discussion',15],['new','decision',20],['adjourn','info',2]];
const stdAgenda=()=>STD_AGENDA.map(([k,kind,d])=>({t:t('bd_ag_'+k),k:kind,d:String(d),p:'',l:''}));
const lastAgenda=()=>{const g=M.meetings.filter(x=>itemsOf(x.id).length).sort((a,b)=>b.at-a.at)[0];return g?itemsOf(g.id).map(it=>({t:it.title,k:it.kind,d:it.dur==null?'':String(it.dur),p:it.who,l:''})):null};
const wzWhen=v=>{const d=pISO(v.date);if(!d)return null;const [h,mi]=String(v.time||'00:00').split(':').map(Number);d.setHours(h||0,mi||0,0,0);return d};
function noticeText(v){const d=wzWhen(v);const its=v.ag.filter(r=>r.t);
 return[t('bd_nt_head',{t:v.title}),'',d?t('bd_nt_when',{d:fFull(d),tm:fTime(d)}):'',v.loc?t('bd_nt_where',{l:v.loc}):'','',t('bd_agenda')+':',...its.map((r,i)=>`${i+1}. ${r.t}${r.l?' ('+r.l+')':''}`),'',t('bd_nt_foot')].filter((x,i,a)=>x!==''||(a[i-1]!==''&&i>0)).join('\n')}
function prepWizard(){const sec=active().find(x=>x.office==='secretary');const L=st.last||{};
 return MH.wizard({id:'board.prep',title:t('bd_wz_prep'),finishLabel:t('bd_wz_prep_finish'),
  initial:{title:t('bd_default_mtg'),kind:L.kind||'regular',com:'',date:iso(new Date(today().getTime()+7*DAYMS)),time:L.time||'19:00',loc:L.loc||'',ag:stdAgenda(),src:'std',todo:true,owner:sec?sec.id:'',_mid:null,_ni:0,_act:false},
  steps:[
   {id:'details',title:t('bd_wz_details'),
    render:(v,e)=>`${F({id:'title',label:t('bd_mtg_title'),value:v.title,err:e.title,autofocus:true,attrs:'autocomplete="off"'})}
     <div class="row2">${F({id:'kind',label:t('bd_kind'),kind:'select',value:v.kind,err:e.kind,options:['regular','special','annual','committee'].map(k=>[k,t('bd_k_'+k)])})}${M.committees.length?F({id:'com',label:t('bd_committee'),kind:'select',value:v.com,err:e.com,options:[['',t('bd_wz_whole_board')],...M.committees.map(c=>[c.id,c.name])],help:t('bd_wz_com_help')}):''}</div>
     <div class="row2">${F({id:'date',label:t('bd_date'),kind:'date',value:v.date,err:e.date})}${F({id:'time',label:t('bd_time'),kind:'time',value:v.time,err:e.time})}</div>
     ${F({id:'loc',label:t('bd_location'),value:v.loc,optional:true,help:L.loc&&v.loc===L.loc?t('bd_wz_remembered'):''})}`,
    read:v=>({title:wv('title',v.title),kind:wv('kind',v.kind),com:wv('com',v.com)||'',date:wv('date',v.date),time:wv('time',v.time),loc:wv('loc',v.loc)}),
    validate:v=>{const e={};if(String(v.title).length<3)e.title=t('bd_err_title');if(!pISO(v.date))e.date=t('bd_err_date');if(!/^\d\d:\d\d/.test(v.time||''))e.time=t('bd_err_time');
     if(v.kind==='committee'){if(!M.committees.length)e.kind=t('bd_wz_err_no_com');else if(!v.com)e.com=t('bd_err_com_pick')}return e},
    summary:v=>{const d=wzWhen(v);const c=com(v.com);return[[t('bd_mtg_title'),esc(v.title)],[t('bd_kind'),esc(t('bd_k_'+v.kind)+(v.kind==='committee'&&c?' · '+c.name:''))],[t('bd_when'),d?esc(fFull(d)+' · '+fTime(d)):''],[t('bd_where'),esc(v.loc)]]}},
   {id:'agenda',title:t('bd_agenda'),sub:t('bd_wz_agenda_sub'),
    render:(v,e)=>{const last=lastAgenda();const total=v.ag.reduce((s,r)=>s+(r.t&&intOk(r.d,0,600)?+r.d:0),0);
     return`<div class="chips bd_wrapc" role="group" aria-label="${esc(t('bd_wz_start_from'))}">${[['std','bd_wz_src_std'],...(last?[['last','bd_wz_src_last']]:[]),['blank','bd_wz_src_blank']].map(([k,lk])=>`<button type="button" class="chip st ${v.src===k?'on':''}" data-act="bd_wz_src" data-v="${k}" aria-pressed="${v.src===k}">${v.src===k?ms('check'):''}${t(lk)}</button>`).join('')}</div>${wErr(e.list)}
     ${v.ag.map((r,i)=>`<div class="bd_wrow">${rowHead('ag',i,v.ag.length,t('bd_wz_item_n',{n:i+1}),true)}
      ${F({id:'at'+i,label:t('bd_item_title'),value:r.t,err:e['t'+i],attrs:'autocomplete="off"'})}
      <div class="bd_row3">${F({id:'ak'+i,label:t('bd_item_kind'),kind:'select',value:r.k,options:['info','discussion','decision','consent'].map(k=>[k,t('bd_ik_'+k)])})}${F({id:'ad'+i,label:t('bd_minutes_len'),kind:'number',value:r.d,err:e['d'+i],attrs:'min="0" max="600" inputmode="numeric"'})}${F({id:'ap'+i,label:t('bd_presenter'),value:r.p,optional:true})}</div></div>`).join('')}
     ${addRow('ag','playlist_add','bd_add_item')}<div class="t-body-m muted bd_total num">${esc(t('bd_total_time',{n:total}))} · ${esc(t('bd_ik_help'))}</div>`},
    read:v=>({ag:v.ag.map((r,i)=>({...r,t:wv('at'+i,r.t),k:wv('ak'+i,r.k),d:wv('ad'+i,r.d),p:wv('ap'+i,r.p)}))}),
    validate:v=>{const e={};const named=v.ag.map((r,i)=>[r,i]).filter(([r])=>r.t);if(!named.length)e.t0=e.list=t('bd_wz_err_agenda');
     named.forEach(([r,i])=>{if(r.t.length<2)e['t'+i]=t('bd_err_item');if(r.d!==''&&!intOk(r.d,0,600))e['d'+i]=t('bd_err_dur')});return e},
    summary:v=>{const l=v.ag.filter(r=>r.t);return[[t('bd_wz_items'),esc(l.map(r=>r.t).join(' · '))],[t('bd_wz_total'),esc(t('bd_min_n',{n:l.reduce((s,r)=>s+(+r.d||0),0)}))]]}},
   {id:'packet',title:t('bd_wz_packet'),sub:t('bd_wz_packet_sub'),
    render:(v,e)=>v.ag.map((r,i)=>r.t?F({id:'al'+i,label:t('bd_wz_link_for',{n:i+1,t:r.t}),kind:'url',value:r.l,err:e['l'+i],optional:true,autofocus:i===0}):'').join('')+`<div class="phone-note bd_note">${ms('upload_file')}<div class="t-body-m grow">${t('bd_wz_packet_files')}</div></div>`,
    read:v=>({ag:v.ag.map((r,i)=>({...r,l:wv('al'+i,r.l)||''}))}),
    validate:v=>{const e={};v.ag.forEach((r,i)=>{if(r.t&&!urlOk(r.l))e['l'+i]=t('bd_err_link')});return e},
    summary:v=>[[t('bd_wz_links'),esc(String(v.ag.filter(r=>r.t&&r.l).length))]]},
   {id:'notice',title:t('bd_wz_notice'),sub:t('bd_wz_notice_sub'),
    render:v=>{const d=wzWhen(v);const hrs=d?(d-new Date())/36e5:999;
     const warn=v.kind==='special'&&hrs<96?`<div class="phone-note bd_note bd_warnnote">${ms('schedule')}<div class="t-body-m grow">${t('bd_wz_notice_special')} ${LINK('https://california.public.law/codes/corporations_code_section_9211',t('bd_src_9211'))}</div></div>`
      :v.kind==='regular'?`<div class="t-body-s muted">${t('bd_wz_notice_regular')} ${LINK('https://california.public.law/codes/corporations_code_section_9211',t('bd_src_9211'))}</div>`:'';
     return`${warn}${F({id:'notice',label:t('bd_wz_notice_text'),kind:'textarea',value:noticeText(v),attrs:'readonly rows="10" style="height:220px"'})}
      <div><button type="button" class="btn tonal has-icon st" data-act="bd_wz_copy">${ms('content_copy')}${t('bd_wz_copy')}</button></div>
      <div>${wsw('todo',v.todo,t('bd_wz_todo'),t('bd_wz_todo_sub'))}</div>${F({id:'owner',label:t('bd_owner'),kind:'select',value:v.owner,options:memOpts(t('bd_no_owner'))})}`},
    read:v=>({todo:wv('todo',v.todo),owner:wv('owner',v.owner)||''}),
    summary:v=>[[t('bd_wz_todo'),esc(v.todo?t('bd_wz_todo_yes',{n:v.owner?mn(v.owner):t('bd_no_owner')}):t('bd_no'))]]}],
  onFinish:async v=>{const d=wzWhen(v);const its=v.ag.filter(r=>r.t);
   try{if(!v._mid){const r=await MH.db.m('BdCreateMeeting',{title:v.title,kind:v.kind,startsAt:d.toISOString(),location:v.loc||null,committeeId:v.kind==='committee'?v.com||null:null});v._mid=r.bdMeeting_insert.id}
    for(let i=v._ni;i<its.length;i++){const r=its[i];await MH.db.m('BdAddAgendaItem',{meetingId:v._mid,position:i+1,title:r.t,kind:r.k,presenter:r.p||null,durationMin:num(r.d),link:r.l||null});v._ni=i+1}
    if(v.todo&&!v._act){await MH.db.m('BdCreateAction',{title:t('bd_wz_todo_title',{t:v.title}),ownerId:v.owner||null,dueOn:iso(today()),meetingId:v._mid});v._act=true}}
   catch(e){MH.refresh('board.');snack(t('bd_wz_partial',{e:e.message||t('bd_err')}),'error');return null}
   st.last={...st.last,time:v.time,loc:v.loc,kind:v.kind};await MH.refresh('board.');st.page='mtg';st.mtgId=v._mid;go('board');snack(t('bd_wz_prep_done'),'event');return true}})}

/* ----- 3. Run a meeting: attendance and quorum → motions → action items → minutes → review ----- */
function genMinutes(g,v){const q=quorumOf(v.att);const who=k=>sortRoster(active()).filter(x=>v.att[x.id]===k).map(x=>x.n).join(MH.lang==='ar'?'، ':', ');
 const mos=[...motionsOf(g.id),...v.mos.map(m=>({...m}))];const acts=v.acts.filter(a=>a.t);const its=itemsOf(g.id);const L=[];
 L.push(g.title,[fFull(g.at),fTime(g.at),g.loc].filter(Boolean).join(' · '),'');
 ['present','remote','absent','excused'].forEach(k=>{const n=who(k);if(n)L.push(t('bd_mn_'+k,{n}))});
 L.push(t(q.met?'bd_mn_q_met':'bd_mn_q_not',{p:q.present,n:q.n,q:q.need}),'');
 if(its.length)L.push(t('bd_agenda')+':',...its.map((it,i)=>`${i+1}. ${it.title}`),'');
 if(mos.length)L.push(t('bd_motions')+':',...mos.map((m,i)=>`${i+1}. ${m.text} ${[m.by?t('bd_moved_x',{n:mn(m.by)}):'',m.sec?t('bd_seconded_x',{n:mn(m.sec)}):''].filter(Boolean).join(', ')}. ${t('bd_votes',{y:m.yes,n:m.no,a:m.ab})}. ${t('bd_res_'+m.res)}${m.rno?' ('+m.rno+')':''}`),'');
 if(acts.length)L.push(t('bd_tab_actions')+':',...acts.map(a=>`- ${a.t}${a.o?' · '+mn(a.o):''}${pISO(a.d)?' · '+t('bd_due_x',{d:fDate(pISO(a.d))}):''}`),'');
 L.push(t('bd_mn_adjourned'),t('bd_mn_submitted'));return L.join('\n')}
function runWizard(id){const g=mtg(id);if(!g)return null;
 const qLine=v=>{const q=quorumOf(v.att);return TAG(q.met?'ok':q.marked?'bad':'neutral',q.n?t('bd_quorum_line',{p:q.present,n:q.n,q:q.need}):t('bd_no_voters'),q.met?'how_to_reg':'group')};
 return MH.wizard({id:'board.run.'+id,title:t('bd_wz_run_t',{t:g.title}),finishLabel:t('bd_wz_run_finish'),
  initial:{att:{...(M.att[id]||{})},mos:[],mt:'',mby:'',msec:'',my:'',mn:'0',ma:'0',mres:'',mreg:false,acts:[BLANK.acts()],min:g.min||'',minGen:'',_att:false,_m:0,_a:0,_min:false,_held:false},
  steps:[
   {id:'att',title:t('bd_wz_att'),sub:t('bd_wz_att_sub'),
    render:(v,e)=>{const marked=Object.keys(v.att).length;return`<div class="bd_wq">${qLine(v)}</div>${wErr(e.att)}
     <div><button type="button" class="btn tonal has-icon st" data-act="bd_wz_allp">${ms('done_all')}${t(marked?'bd_rest_present':'bd_all_present')}</button></div>
     <div class="list">${sortRoster(active()).map(x=>{const s=v.att[x.id]||'';return`<div class="li bd_arow">${AV(x.n)}<span class="grow"><div class="t-body-l">${esc(x.n)}</div><div class="t-body-m muted">${esc([x.office?t('bd_of_'+x.office):'',x.voting?'':t('bd_nonvoting')].filter(Boolean).join(' · ')||t('bd_director'))}</div></span>
      <span class="chips bd_achips" role="group" aria-label="${esc(t('bd_attendance_for',{n:x.n}))}">${['present','remote','absent','excused'].map(k=>`<button type="button" class="chip st ${s===k?'on':''}" data-act="bd_wz_att" data-m="${x.id}" data-v="${k}" aria-pressed="${s===k}">${s===k?ms('check'):''}${t('bd_at_'+k)}</button>`).join('')}</span></div>`}).join('')||`<div class="empty">${t('bd_e_att')}</div>`}</div>`},
    validate:v=>Object.keys(v.att).length?null:{att:t('bd_wz_err_att')},
    summary:v=>{const c=k=>Object.values(v.att).filter(s=>s===k).length;const q=quorumOf(v.att);return[[t('bd_attendance'),esc(['present','remote','absent','excused'].map(k=>t('bd_at_'+k)+' '+c(k)).join(' · '))],[t('bd_wz_quorum'),esc(t(q.met?'bd_q_met':'bd_q_not'))]]}},
   {id:'motions',title:t('bd_motions'),sub:t('bd_wz_motions_sub'),
    render:(v,e)=>{const q=quorumOf(v.att);const old=motionsOf(id);const people=memOpts(t('bd_none'));
     const row=(m,i,rm)=>`<div class="li"><span class="lead sq ${m.res==='carried'?'pri':'lo'}">${ms('gavel')}</span><span class="grow"><div class="t-body-l bd_wrap">${esc(m.text)}</div><div class="t-body-m muted num">${esc(t('bd_votes',{y:m.yes,n:m.no,a:m.ab}))}</div><div class="skills">${resTag(m.res)}${m.rno?TAG('info',m.rno,'bookmark'):''}</div></span>${rm?IB('bd_wz_motion_rm','close',t('bd_wz_remove_row'),{i}):''}</div>`;
     return`${q.marked&&!q.met?`<div class="phone-note bd_note bd_warnnote">${ms('warning')}<div class="t-body-m grow">${t('bd_q_warn')}</div></div>`:''}
     ${old.length||v.mos.length?`<div class="list">${old.map(m=>row(m,0,false)).join('')}${v.mos.map((m,i)=>row(m,i,true)).join('')}</div>`:`<div class="t-body-m muted">${t('bd_wz_no_motions')}</div>`}
     <div class="bd_wrow"><div class="t-title-s">${t('bd_record_motion')}</div>
     ${F({id:'mt',label:t('bd_motion_text'),kind:'textarea',value:v.mt,err:e.mt,help:t('bd_motion_help'),autofocus:true,attrs:'rows="2"'})}
     <div class="row2">${F({id:'mby',label:t('bd_moved_by'),kind:'select',value:v.mby,options:people})}${F({id:'msec',label:t('bd_seconded_by'),kind:'select',value:v.msec,err:e.msec,options:people})}</div>
     <div class="bd_row3">${F({id:'my',label:t('bd_for'),kind:'number',value:v.my===''?String(q.present||''):v.my,err:e.my,attrs:'min="0" inputmode="numeric"'})}${F({id:'mn',label:t('bd_against'),kind:'number',value:v.mn,attrs:'min="0" inputmode="numeric"'})}${F({id:'ma',label:t('bd_abstain'),kind:'number',value:v.ma,attrs:'min="0" inputmode="numeric"'})}</div>
     ${F({id:'mres',label:t('bd_result'),kind:'select',value:v.mres,err:e.mres,options:[['',t('bd_res_auto')],...['carried','failed','tabled','withdrawn'].map(k=>[k,t('bd_res_'+k)])],help:t('bd_votes_help')})}
     ${wsw('mreg',v.mreg,t('bd_add_register'),t('bd_add_register_sub'))}
     <div><button type="button" class="btn tonal has-icon st" data-act="bd_wz_motion">${ms('gavel')}${t('bd_wz_add_motion')}</button></div></div>`},
    read:v=>({mt:wv('mt',v.mt),mby:wv('mby',v.mby)||'',msec:wv('msec',v.msec)||'',my:wv('my',v.my),mn:wv('mn',v.mn),ma:wv('ma',v.ma),mres:wv('mres',v.mres)||'',mreg:wv('mreg',v.mreg)}),
    validate:v=>v.mt?{mt:t('bd_wz_err_pending')}:null,
    summary:v=>[[t('bd_wz_new_motions'),esc(v.mos.map(m=>m.text+' · '+t('bd_res_'+m.res)+(m.rno?' · '+m.rno:'')).join(' | '))]]},
   {id:'actions',title:t('bd_tab_actions'),sub:t('bd_wz_acts_sub'),
    render:(v,e)=>v.acts.map((a,i)=>`<div class="bd_wrow">${rowHead('acts',i,v.acts.length,t('bd_wz_task_n',{n:i+1}))}
      ${F({id:'xt'+i,label:t('bd_act_title'),value:a.t,err:e['t'+i],autofocus:i===0,attrs:'autocomplete="off"'})}
      <div class="row2">${F({id:'xo'+i,label:t('bd_owner'),kind:'select',value:a.o,options:memOpts(t('bd_no_owner'))})}${F({id:'xd'+i,label:t('bd_due'),kind:'date',value:a.d,optional:true})}</div></div>`).join('')+addRow('acts','add_task','bd_new_action'),
    read:v=>({acts:v.acts.map((a,i)=>({t:wv('xt'+i,a.t),o:wv('xo'+i,a.o)||'',d:wv('xd'+i,a.d)}))}),
    validate:v=>{const e={};v.acts.forEach((a,i)=>{if(a.t&&a.t.length<3)e['t'+i]=t('bd_err_action')});return e},
    summary:v=>[[t('bd_wz_new_acts'),esc(v.acts.filter(a=>a.t).map(a=>a.t+(a.o?' · '+mn(a.o):'')).join(' | '))]]},
   {id:'minutes',title:t('bd_minutes'),sub:t('bd_wz_min_sub'),
    render:(v,e)=>{if(!v.min||v.min===v.minGen){v.min=v.minGen=genMinutes(g,v)}
     return`${F({id:'min',label:t('bd_wz_min_draft'),kind:'textarea',value:v.min,err:e.min,autofocus:true,attrs:'rows="14" style="height:320px"'})}<div><button type="button" class="btn text has-icon st" data-act="bd_wz_regen">${ms('autorenew')}${t('bd_wz_regen')}</button></div>`},
    read:v=>({min:wv('min',v.min)}),
    validate:v=>v.min?null:{min:t('bd_err_minutes')},
    summary:v=>[[t('bd_minutes'),esc(String(v.min).split('\n').filter(Boolean).slice(0,3).join(' · ').slice(0,180))]]}],
  onFinish:async v=>{
   try{if(!v._att){const cur=M.att[id]||{};for(const [m,s] of Object.entries(v.att))if(cur[m]!==s)await MH.db.m('BdSetAttendance',{meetingId:id,memberId:m,status:s});v._att=true}
    for(let i=v._m;i<v.mos.length;i++){const m=v.mos[i];await MH.db.m('BdRecordMotion',{meetingId:id,text:m.text,movedById:m.by||null,secondedById:m.sec||null,votesFor:m.yes,votesAgainst:m.no,votesAbstain:m.ab,result:m.res,resolutionNo:m.rno||null});v._m=i+1}
    const acts=v.acts.filter(a=>a.t);for(let i=v._a;i<acts.length;i++){const a=acts[i];await MH.db.m('BdCreateAction',{title:a.t,ownerId:a.o||null,dueOn:pISO(a.d)?a.d:null,meetingId:id});v._a=i+1}
    if(!v._min){await MH.db.m('BdSaveMinutes',{id,minutes:v.min});v._min=true}
    if(!v._held&&g.status==='planned'){await MH.db.m('BdUpdateMeeting',{id,title:g.title,kind:g.kind,startsAt:g.at.toISOString(),location:g.loc||null,committeeId:g.com||null,status:'held'});v._held=true}}
   catch(e){MH.refresh('board.');snack(t('bd_wz_partial',{e:e.message||t('bd_err')}),'error');return null}
   await MH.refresh('board.');st.page='mtg';st.mtgId=id;go('board');snack(t('bd_wz_run_done'),'task_alt');return true}})}

/* the meeting to run from the Home checklist: today's or the latest past one without approved minutes, else the next one */
function meetingToRun(){const end=new Date(today().getTime()+DAYMS);const ok=g=>g.status!=='cancelled'&&g.ms!=='approved';
 return M.meetings.filter(g=>ok(g)&&g.at<end).sort((a,b)=>b.at-a.at)[0]||upcomingMtg().filter(ok)[0]||null}

const WA={
 bd_wsw:(d,el)=>{el.classList.toggle('on');el.setAttribute('aria-checked',el.classList.contains('on'))},
 bd_wz_setup:()=>openWz(setupWizard),
 bd_wz_prep:()=>openWz(prepWizard),
 bd_wz_run:d=>openWz(runWizard,d.id),
 bd_wz_run_next:()=>{if(!sync()){LD();snack(t('bd_wait'),'hourglass_empty');return}const g=meetingToRun();if(!g){snack(t('bd_wz_run_none'),'event');return openWz(prepWizard)}
  st.page='mtg';st.mtgId=g.id;go('board');openWz(runWizard,g.id)},
 bd_wz_row:d=>{const w=st.wz;if(!w)return;w.read();const L=w.v[d.list];if(!L)return;const i=+d.i;
  if(d.op==='add')L.push(BLANK[d.list]());else if(d.op==='rm'){L.splice(i,1);if(!L.length)L.push(BLANK[d.list]())}else{const j=i+(d.op==='up'?-1:1);if(j>=0&&j<L.length)[L[i],L[j]]=[L[j],L[i]]}
  if(d.list==='ag')w.v.src='';w.errs={};w.draw();if(d.op==='add')setTimeout(()=>{const e=document.getElementById(W_(FIRST[d.list]+(L.length-1)));e&&e.focus()},80)},
 bd_wz_src:d=>{const w=st.wz;if(!w)return;w.read();const r=d.v==='std'?stdAgenda():d.v==='last'?lastAgenda():[BLANK.ag()];if(!r)return;w.v.ag=r;w.v.src=d.v;w.errs={};w.draw()},
 bd_wz_copy:async()=>{const el=document.getElementById(W_('notice'));if(!el)return;try{await navigator.clipboard.writeText(el.value);snack(t('bd_wz_copied'),'content_copy')}catch(e){el.focus();el.select();snack(t('bd_wz_copy_manual'),'content_copy')}},
 bd_wz_att:d=>{const w=st.wz;if(!w)return;w.v.att[d.m]=d.v;w.errs={};w.draw()},
 bd_wz_allp:()=>{const w=st.wz;if(!w)return;active().forEach(x=>{if(!w.v.att[x.id])w.v.att[x.id]='present'});w.errs={};w.draw()},
 bd_wz_motion:()=>{const w=st.wz;if(!w)return;w.read();const v=w.v,e={};const text=String(v.mt||'').trim();if(text.length<3)e.mt=t('bd_err_motion');
  if(v.mby&&v.mby===v.msec)e.msec=t('bd_err_second');
  const q=quorumOf(v.att);const vals=[v.my===''?String(q.present||0):v.my,v.mn,v.ma].map(x=>x===''||x==null?'0':String(x));if(vals.some(x=>!intOk(x,0,10000)))e.my=t('bd_err_votes');
  const [y,n,a]=vals.map(Number);if(!e.my&&q.marked&&y+n+a>q.present)e.my=t('bd_err_votes_present',{n:q.present});
  const res=v.mres||(y>n?'carried':'failed');if(v.mreg&&res!=='carried')e.mres=t('bd_err_reg_carried');
  if(Object.keys(e).length){w.errs=e;return w.draw()}
  v.mos.push({text,by:v.mby||'',sec:v.msec||'',yes:y,no:n,ab:a,res,rno:v.mreg?nextResNo(v.mos.map(m=>m.rno)):''});
  Object.assign(v,{mt:'',mby:'',msec:'',my:'',mn:'0',ma:'0',mres:'',mreg:false});w.errs={};w.draw();snack(t('bd_motion_saved',{r:t('bd_res_'+res)}),'gavel')},
 bd_wz_motion_rm:d=>{const w=st.wz;if(!w)return;w.read();w.v.mos.splice(+d.i,1);w.draw()},
 bd_wz_regen:()=>{const w=st.wz;if(!w)return;w.read();const g=mtg(w.cfg.id.replace('board.run.',''));if(!g)return;w.v.min=w.v.minGen=genMinutes(g,w.v);w.draw()},
 bd_att_all:async(d,el)=>{const a=M.att[d.id]||{};const list=active().filter(x=>!a[x.id]);
  if(await busy(el,async()=>{for(const x of list)await MH.db.m('BdSetAttendance',{meetingId:d.id,memberId:x.id,status:'present'})}))snack(t('bd_marked_present',{n:list.length}),'done_all')},
 bd_pol:d=>polDlg(d.id),
 bd_res:d=>resDlg(d.id)
};

/* ---------- actions ---------- */
const INV=['board.'];
const run=(op,vars,el,success,icon,close=true)=>MH.mutate(op,vars,{btn:el,success,icon,refresh:INV,close:close?'own':false});
/* closes the dialog a bulk save started from, only if it is still the one open */
const closeOwn=g=>{if(MH.dlgIsOpen()&&MH.dlgGen()===g)closeDlg()};
const busy=async(el,fn)=>{if(el)el.disabled=true;try{await fn();return true}catch(e){snack(e.message||t('bd_err'),'error');return false}finally{MH.refresh('board.');render();if(el&&el.isConnected)el.disabled=false}};
const memFill=x=>({name:x?x.n:'',office:x?x.office:'',voting:x?x.voting:true,ts:x&&x.ts?iso(x.ts):'',te:x&&x.te?iso(x.te):'',tn:x?String(x.tn):'1',email:x?x.email:'',phone:x?x.phone:'',notes:x?x.notes:'',status:x?x.status:'active'});
const A={
 bd_retry:()=>{MH.invalidate('board.');render()},
 bd_tab:d=>{closeDlg();st.tab=d.v;st.page='main';if(MH.view!=='board')go('board');else render();const o=MH.$('.bd_root .tab.on');o&&o.scrollIntoView({inline:'center',block:'nearest'})},
 bd_back:d=>{st.page='main';st.tab=d.v;render();window.scrollTo(0,0)},
 bd_rchip:d=>{st.rchip=d.v;render()},bd_mchip:d=>{st.mchip=d.v;render()},bd_achip:d=>{st.achip=d.v;render()},bd_vchip:d=>{st.vchip=d.v;render()},
 bd_fsw:(d,el)=>{st.f[d.g]=!st.f[d.g];if(st.redraw)st.redraw();else{el.classList.toggle('on',!!st.f[d.g]);el.setAttribute('aria-checked',!!st.f[d.g])}},
 bd_fseg:d=>{st.f[d.g]=d.k;st.redraw&&st.redraw()},
 /* members */
 bd_member:d=>{if(MH.view!=='board'){st.tab='roster';st.page='main';go('board')}memberDlg(d.id)},
 bd_member_new:()=>{st.f=memFill(null);const s=today();st.f.ts=iso(s);st.f.te=iso(new Date(s.getFullYear()+M.set.termYears,s.getMonth(),s.getDate()-1));memberFormDlg(null)},
 bd_member_edit:d=>{st.f=memFill(mem(d.id));memberFormDlg(d.id)},
 bd_member_save:async(d,el)=>{const f=st.f,e={};const name=String(f.name||'').trim();
  if(name.length<2)e.name=t('bd_err_name');if(!intOk(f.tn,1,20))e.tn=t('bd_err_tn');if(!emailOk(String(f.email||'').trim()))e.email=t('bd_err_email');
  if(f.ts&&f.te&&f.te<=f.ts)e.te=t('bd_err_te');
  if(f.office&&active().some(x=>x.office===f.office&&x.id!==d.id)&&f.status!=='former')e.office=t('bd_err_office',{n:active().find(x=>x.office===f.office&&x.id!==d.id).n});
  if(Object.keys(e).length)return memberFormDlg(d.id||null,e);
  const v={name,office:f.office||'',voting:!!f.voting,termStart:f.ts||null,termEnd:f.te||null,termNumber:+f.tn,email:String(f.email||'').trim()||null,phone:String(f.phone||'').trim()||null,notes:String(f.notes||'').trim()||null};
  if(d.id)await run('BdUpdateMember',{id:d.id,status:f.status||'active',...v},el,t('bd_saved'));else await run('BdCreateMember',v,el,t('bd_member_added',{n:name}),'person_add')},
 bd_member_del:d=>confirmDlg(t('bd_delete_member'),t('bd_delete_member_body',{n:mn(d.id)}),t('bd_delete'),'bd_member_del_ok',{id:d.id}),
 bd_member_del_ok:async(d,el)=>{await run('BdDeleteMember',{id:d.id},el,t('bd_deleted'),'delete')},
 /* committees */
 bd_com:d=>{if(MH.view!=='board'){st.tab='roster';st.page='main';go('board')}st.f={cm:''};committeeDlg(d.id)},
 bd_com_new:()=>{st.f={name:'',charter:'',chair:''};committeeFormDlg(null)},
 bd_com_edit:d=>{const c=com(d.id);st.f={name:c.name,charter:c.charter,chair:c.chair||''};committeeFormDlg(d.id)},
 bd_com_save:async(d,el)=>{const f=st.f;const name=String(f.name||'').trim();if(name.length<2)return committeeFormDlg(d.id||null,{name:t('bd_err_com')});
  const v={name,charter:String(f.charter||'').trim()||null,chairId:f.chair||null};
  if(d.id)await run('BdUpdateCommittee',{id:d.id,...v},el,t('bd_saved'));else await run('BdCreateCommittee',v,el,t('bd_com_added',{n:name}),'workspaces')},
 bd_com_del:d=>confirmDlg(t('bd_delete_committee'),t('bd_delete_committee_body',{n:(com(d.id)||{}).name||''}),t('bd_delete'),'bd_com_del_ok',{id:d.id}),
 bd_com_del_ok:async(d,el)=>{await run('BdDeleteCommittee',{id:d.id},el,t('bd_deleted'),'delete')},
 bd_com_add:async(d,el)=>{if(!st.f.cm){snack(t('bd_err_pick_member'),'error');return}const m=st.f.cm;st.f.cm='';
  if(await busy(el,()=>MH.db.m('BdAddCommitteeMember',{committeeId:d.id,memberId:m})))snack(t('bd_added_x',{n:mn(m)}),'person_add')},
 bd_com_rm:async(d,el)=>{if(await busy(el,()=>MH.db.m('BdRemoveCommitteeMember',{committeeId:d.c,memberId:d.m})))snack(t('bd_removed'),'person_remove')},
 /* meetings */
 bd_mtg:d=>{closeDlg();st.page='mtg';st.mtgId=d.id;go('board')},
 bd_mtg_new:()=>openWz(prepWizard),
 bd_mtg_edit:d=>{const g=mtg(d.id);st.f={title:g.title,kind:g.kind,com:g.com||'',date:iso(g.at),time:hhmm(g.at),loc:g.loc,status:g.status};meetingFormDlg(d.id)},
 bd_mtg_save:async(d,el)=>{const f=st.f,e={};const title=String(f.title||'').trim();if(title.length<3)e.title=t('bd_err_title');
  if(!pISO(f.date))e.date=t('bd_err_date');if(!/^\d\d:\d\d/.test(f.time||''))e.time=t('bd_err_time');if(f.kind==='committee'&&!f.com)e.com=t('bd_err_com_pick');
  if(Object.keys(e).length)return meetingFormDlg(d.id||null,e);
  const dt=pISO(f.date);const [h,mi]=f.time.split(':').map(Number);dt.setHours(h,mi,0,0);
  const v={title,kind:f.kind,startsAt:dt.toISOString(),location:String(f.loc||'').trim()||null,committeeId:f.kind==='committee'?f.com:null};st.last={...st.last,time:f.time,loc:v.location||''};
  if(d.id)await run('BdUpdateMeeting',{id:d.id,status:f.status||'planned',...v},el,t('bd_saved'));
  else{const r=await run('BdCreateMeeting',v,el,t('bd_mtg_added'),'event');if(r&&r.bdMeeting_insert){st.page='mtg';st.mtgId=r.bdMeeting_insert.id;render()}}},
 bd_mtg_del:d=>confirmDlg(t('bd_delete_meeting'),t('bd_delete_meeting_body'),t('bd_delete'),'bd_mtg_del_ok',{id:d.id}),
 bd_mtg_del_ok:async(d,el)=>{const r=await run('BdDeleteMeeting',{id:d.id},el,t('bd_deleted'),'delete');if(r){st.page='main';st.tab='meetings';render()}},
 bd_item_new:d=>{st.f={title:'',kind:'discussion',who:'',dur:'10',link:''};itemFormDlg(d.id,null)},
 bd_item_edit:d=>{const it=Object.values(M.items).flat().find(x=>x.id===d.id);st.f={title:it.title,kind:it.kind,who:it.who,dur:it.dur==null?'':String(it.dur),link:it.link};itemFormDlg(st.mtgId,d.id)},
 bd_item_save:async(d,el)=>{const f=st.f,e={};const title=String(f.title||'').trim();if(title.length<2)e.title=t('bd_err_item');
  if(f.dur!==''&&f.dur!=null&&!intOk(f.dur,0,600))e.dur=t('bd_err_dur');const link=String(f.link||'').trim();if(!urlOk(link))e.link=t('bd_err_link');
  if(Object.keys(e).length)return itemFormDlg(d.m,d.id||null,e);
  const v={title,kind:f.kind,presenter:String(f.who||'').trim()||null,durationMin:num(f.dur),link:link||null};
  if(d.id)await run('BdUpdateAgendaItem',{id:d.id,...v},el,t('bd_saved'));
  else{const its=itemsOf(d.m);await run('BdAddAgendaItem',{meetingId:d.m,position:its.length?Math.max(...its.map(x=>x.pos))+1:1,...v},el,t('bd_item_added'),'playlist_add')}},
 bd_item_del:async(d,el)=>{await run('BdDeleteAgendaItem',{id:d.id},el,t('bd_deleted'),'delete')},
 bd_item_mv:async(d,el)=>{const its=itemsOf(st.mtgId);const i=its.findIndex(x=>x.id===d.id),j=i+Number(d.d);if(i<0||j<0||j>=its.length)return;
  const a=its[i],b=its[j];const pa=a.pos===b.pos?b.pos+(Number(d.d)>0?1:-1):b.pos;await run('BdMoveAgendaItems',{aId:a.id,aPos:pa,bId:b.id,bPos:a.pos},el,null,null,false)},
 bd_att:async(d,el)=>{if(!canE())return;await run('BdSetAttendance',{meetingId:st.mtgId,memberId:d.m,status:d.v},el,null,null,false)},
 bd_minutes:d=>{st.f={min:(mtg(d.id)||{}).min||''};minutesDlg(d.id)},
 bd_minutes_save:async(d,el)=>{const m=String(st.f.min||'').trim();if(!m)return minutesDlg(d.id,{min:t('bd_err_minutes')});await run('BdSaveMinutes',{id:d.id,minutes:m},el,t('bd_minutes_saved'),'edit_note')},
 bd_approve:d=>{st.f={on:iso(today())};approveDlg(d.id)},
 bd_approve_ok:async(d,el)=>{if(!pISO(st.f.on))return approveDlg(d.id,{on:t('bd_err_date')});await run('BdApproveMinutes',{id:d.id,approvedOn:st.f.on},el,t('bd_minutes_approved'),'task_alt')},
 bd_motion_new:d=>{const q=quorum(mtg(d.id));st.f={text:'',by:'',sec:'',yes:q.present?String(q.present):'',no:'0',ab:'0',res:'',reg:false,rno:nextResNo()};motionFormDlg(d.id,null)},
 bd_motion_edit:d=>{const mo=M.motions.find(x=>x.id===d.id);st.f={text:mo.text,by:mo.by||'',sec:mo.sec||'',yes:String(mo.yes),no:String(mo.no),ab:String(mo.ab),res:mo.res,reg:!!mo.rno,rno:mo.rno||nextResNo()};motionFormDlg(mo.mtg,d.id)},
 bd_motion_save:async(d,el)=>{const f=st.f,e={};const text=String(f.text||'').trim();if(text.length<3)e.text=t('bd_err_motion');
  if(f.by&&f.by===f.sec)e.sec=t('bd_err_second');
  for(const k of ['yes','no','ab'])if(!intOk(f[k]===''?'0':f[k],0,10000))e.yes=t('bd_err_votes');
  const y=+(f.yes||0),n=+(f.no||0),a=+(f.ab||0);const q=quorum(mtg(d.m));
  if(!e.yes&&q.marked&&y+n+a>q.present)e.votes=t('bd_err_votes_present',{n:q.present});
  const res=f.res||(y>n?'carried':'failed');const rno=String(f.rno||'').trim();
  if(f.reg&&res!=='carried')e.rno=t('bd_err_reg_carried');else if(f.reg&&!rno)e.rno=t('bd_err_rno');
  else if(f.reg&&M.motions.some(x=>x.rno===rno&&x.id!==d.id))e.rno=t('bd_err_rno_dup');
  if(Object.keys(e).length)return motionFormDlg(d.m,d.id||null,e);
  const v={text,movedById:f.by||null,secondedById:f.sec||null,votesFor:y,votesAgainst:n,votesAbstain:a,result:res,resolutionNo:f.reg?rno:null};
  if(d.id)await run('BdUpdateMotion',{id:d.id,...v},el,t('bd_saved'));else await run('BdRecordMotion',{meetingId:d.m,...v},el,t('bd_motion_saved',{r:t('bd_res_'+res)}),'gavel')},
 bd_motion_del:d=>confirmDlg(t('bd_delete_motion'),t('bd_delete_motion_body'),t('bd_delete'),'bd_motion_del_ok',{id:d.id}),
 bd_motion_del_ok:async(d,el)=>{await run('BdDeleteMotion',{id:d.id},el,t('bd_deleted'),'delete')},
 /* action items */
 bd_act_new:d=>{st.f={title:'',owner:'',due:iso(new Date(today().getTime()+14*DAYMS)),mtg:d.mtg||''};actionFormDlg(null)},
 bd_act_edit:d=>{const a=M.actions.find(x=>x.id===d.id);st.f={title:a.title,owner:a.owner||'',due:a.due?iso(a.due):''};actionFormDlg(d.id)},
 bd_act_save:async(d,el)=>{const f=st.f;const title=String(f.title||'').trim();if(title.length<3)return actionFormDlg(d.id||null,{title:t('bd_err_action')});
  const v={title,ownerId:f.owner||null,dueOn:f.due||null};
  if(d.id)await run('BdUpdateAction',{id:d.id,...v},el,t('bd_saved'));else await run('BdCreateAction',{...v,meetingId:f.mtg||null},el,t('bd_act_added'),'add_task')},
 bd_act_done:async(d,el)=>{await run('BdCompleteAction',{id:d.id},el,t('bd_act_done_snack'),'task_alt',false)},
 bd_act_reopen:async(d,el)=>{await run('BdReopenAction',{id:d.id},el,t('bd_act_reopened'),'undo',false)},
 bd_act_del:async(d,el)=>{await run('BdDeleteAction',{id:d.id},el,t('bd_deleted'),'delete')},
 bd_actgo:()=>{st.tab='actions';st.achip='open';st.page='main';go('board')},
 /* policies */
 bd_pol_new:d=>{const k=d.k||'other';st.f={kind:k,title:k==='other'?'':t('bd_pk_'+k),adopted:'',reviewed:'',every:k==='coi'?'12':k==='bylaws'?'36':'24',link:''};policyFormDlg(null)},
 bd_pol_edit:d=>{const p=M.policies.find(x=>x.id===d.id);st.f={kind:p.kind,title:p.title,adopted:p.adopted?iso(p.adopted):'',reviewed:p.reviewed?iso(p.reviewed):'',every:String(p.every),link:p.link};policyFormDlg(d.id)},
 bd_pol_save:async(d,el)=>{const f=st.f,e={};const title=String(f.title||'').trim();if(title.length<2)e.title=t('bd_err_pol');const link=String(f.link||'').trim();if(!urlOk(link))e.link=t('bd_err_link');
  if(f.adopted&&pISO(f.adopted)>today())e.adopted=t('bd_err_future');if(f.reviewed&&pISO(f.reviewed)>today())e.reviewed=t('bd_err_future');
  if(Object.keys(e).length)return policyFormDlg(d.id||null,e);
  const v={kind:f.kind,title,adoptedOn:f.adopted||null,reviewedOn:f.reviewed||null,reviewMonths:+f.every||0,link:link||null};
  if(d.id)await run('BdUpdatePolicy',{id:d.id,...v},el,t('bd_saved'));else await run('BdCreatePolicy',v,el,t('bd_pol_added'),'policy')},
 bd_pol_review:async(d,el)=>{await run('BdReviewPolicy',{id:d.id,reviewedOn:iso(today())},el,t('bd_pol_reviewed'),'task_alt',false)},
 bd_pol_del:d=>confirmDlg(t('bd_delete_policy'),t('bd_delete_policy_body'),t('bd_delete'),'bd_pol_del_ok',{id:d.id}),
 bd_pol_del_ok:async(d,el)=>{await run('BdDeletePolicy',{id:d.id},el,t('bd_deleted'),'delete')},
 /* disclosures */
 bd_coi_year:d=>{st.coiYear=+d.v;render()},
 bd_coi_send:async(d,el)=>{await run('BdSendDisclosure',{memberId:d.m,year:st.coiYear,sentOn:iso(today())},el,t('bd_coi_sent_snack'),'outgoing_mail',false)},
 bd_coi_sendall:async(d,el)=>{const have=new Set(M.disc.filter(x=>x.year===st.coiYear).map(x=>x.mem));const list=active().filter(x=>!have.has(x.id));
  const ok=await busy(el,async()=>{for(const x of list)await MH.db.m('BdSendDisclosure',{memberId:x.id,year:st.coiYear,sentOn:iso(today())})});if(ok)snack(t('bd_coi_sentall_snack',{n:list.length}),'outgoing_mail')},
 bd_coi_rec:d=>{const x=M.disc.find(y=>y.id===d.id);st.f={recv:x.recv?iso(x.recv):iso(today()),flag:x.flag,details:x.details};coiRecDlg(d.id)},
 bd_coi_rec_save:async(d,el)=>{const f=st.f,e={};if(!pISO(f.recv))e.recv=t('bd_err_date');else if(pISO(f.recv)>today())e.recv=t('bd_err_future');
  const det=String(f.details||'').trim();if(f.flag&&det.length<3)e.details=t('bd_err_details');if(Object.keys(e).length)return coiRecDlg(d.id,e);
  await run('BdRecordDisclosure',{id:d.id,receivedOn:f.recv,hasInterest:!!f.flag,details:f.flag?det:null},el,t('bd_coi_saved'))},
 /* filings */
 bd_settings:()=>{const s=M.set;st.f={fy:String(s.fyEndMonth),et:s.entityType,church:s.churchStatus,small:s.smallOrg,ag:s.agRegistered,im:s.incMonth?String(s.incMonth):'',iy:s.incYear?String(s.incYear):'',qk:s.quorumKind,qn:s.quorumNumber?String(s.quorumNumber):'',ty:String(s.termYears),tl:String(s.termLimit)};settingsDlg()},
 bd_settings_save:async(d,el)=>{const f=st.f,e={};if(f.iy!==''&&!intOk(f.iy,1850,yearOf()))e.iy=t('bd_err_year',{y:yearOf()});if(f.iy!==''&&!f.im)e.iy=t('bd_err_inc_month');
  if(f.qk==='number'&&!intOk(f.qn,1,500))e.qn=t('bd_err_qn');if(Object.keys(e).length)return settingsDlg(e);
  await run('BdSaveSettings',{fyEndMonth:+f.fy,entityType:f.et,churchStatus:!!f.church,smallOrg:!!f.small,agRegistered:!!f.ag,incMonth:f.im?+f.im:null,incYear:f.iy?+f.iy:null,quorumKind:f.qk,quorumNumber:f.qk==='number'?+f.qn:null,termYears:+f.ty,termLimit:+f.tl},el,t('bd_profile_saved'),'tune')},
 bd_file:d=>{st.f={on:iso(today()),ref:''};fileDlg(d.k,d.p,d.d)},
 bd_file_save:async(d,el)=>{const f=st.f;if(!pISO(f.on))return fileDlg(d.k,d.p,d.d,{on:t('bd_err_date')});if(pISO(f.on)>today())return fileDlg(d.k,d.p,d.d,{on:t('bd_err_future')});
  await run('BdRecordFiling',{kind:d.k,period:d.p,dueOn:d.d||null,filedOn:f.on,reference:String(f.ref||'').trim()||null},el,t('bd_filed_snack'),'task_alt')},
 bd_unfile:async(d,el)=>{await run('BdDeleteFiling',{id:d.id},el,t('bd_unfiled_snack'),'undo',false)},
 bd_filingsgo:()=>{st.tab='filings';st.page='main';go('board')},
 bd_policiesgo:()=>{st.tab='policies';st.page='main';go('board')},
 bd_coigo:()=>{st.tab='coi';st.page='main';go('board')},
 /* elections */
 bd_el:d=>{closeDlg();st.page='el';st.elId=d.id;go('board')},
 bd_el_new:()=>{st.f={title:t('bd_default_el'),on:iso(new Date(today().getTime()+30*DAYMS)),seats:'3',notes:'',status:'planned'};electionFormDlg(null)},
 bd_el_edit:d=>{const x=elc(d.id);st.f={title:x.title,on:iso(x.on),seats:String(x.seats),notes:x.notes,status:x.status};electionFormDlg(d.id)},
 bd_el_save:async(d,el)=>{const f=st.f,e={};const title=String(f.title||'').trim();if(title.length<3)e.title=t('bd_err_title');if(!pISO(f.on))e.on=t('bd_err_date');if(!intOk(f.seats,1,50))e.seats=t('bd_err_seats');
  if(Object.keys(e).length)return electionFormDlg(d.id||null,e);
  const v={title,heldOn:f.on,seats:+f.seats,notes:String(f.notes||'').trim()||null};
  if(d.id)await run('BdUpdateElection',{id:d.id,status:f.status||'planned',...v},el,t('bd_saved'));
  else{const r=await run('BdCreateElection',v,el,t('bd_el_added'),'how_to_vote');if(r&&r.bdElection_insert){st.page='el';st.elId=r.bdElection_insert.id;render()}}},
 bd_el_del:d=>confirmDlg(t('bd_delete_election'),t('bd_delete_election_body'),t('bd_delete'),'bd_el_del_ok',{id:d.id}),
 bd_el_del_ok:async(d,el)=>{const r=await run('BdDeleteElection',{id:d.id},el,t('bd_deleted'),'delete');if(r){st.page='main';st.tab='elections';render()}},
 bd_cand_new:d=>{st.f={name:'',seat:''};candDlg(d.id)},
 bd_cand_save:async(d,el)=>{const name=String(st.f.name||'').trim();if(name.length<2)return candDlg(d.id,{name:t('bd_err_name')});
  if(M.cands.some(x=>x.el===d.id&&x.n.toLowerCase()===name.toLowerCase()))return candDlg(d.id,{name:t('bd_err_dup_cand')});
  await run('BdAddCandidate',{electionId:d.id,name,seat:String(st.f.seat||'').trim()||null},el,t('bd_added_x',{n:name}),'person_add')},
 bd_cand_rm:async(d,el)=>{await run('BdRemoveCandidate',{id:d.id},el,t('bd_removed'),'person_remove',false)},
 bd_voter_new:d=>{st.f={names:'',note:''};voterDlg(d.id)},
 bd_voter_save:async(d,el)=>{const have=new Set(M.voters.filter(x=>x.el===d.id).map(x=>x.n.toLowerCase()));
  const names=[...new Set(String(st.f.names||'').split(/\n|,|،/).map(s=>s.trim()).filter(s=>s.length>=2))].filter(n=>!have.has(n.toLowerCase()));
  if(!names.length)return voterDlg(d.id,{names:t('bd_err_voters')});const note=String(st.f.note||'').trim()||null;const g=MH.dlgGen();
  const ok=await busy(el,async()=>{for(const n of names)await MH.db.m('BdAddVoter',{electionId:d.id,name:n,note})});if(ok){closeOwn(g);snack(t('bd_voters_added',{n:names.length}),'group_add')}},
 bd_voter_rm:async(d,el)=>{await run('BdRemoveVoter',{id:d.id},el,t('bd_removed'),'person_remove',false)},
 bd_results:d=>{st.f={};M.cands.filter(x=>x.el===d.id).forEach(x=>{st.f['v_'+x.id]=String(x.votes);st.f['e_'+x.id]=x.elected});resultsDlg(d.id)},
 bd_top:d=>{const el=elc(d.id);const c=M.cands.filter(x=>x.el===d.id).map(x=>({id:x.id,v:+(st.f['v_'+x.id]||0)})).sort((a,b)=>b.v-a.v);c.forEach((x,i)=>st.f['e_'+x.id]=i<el.seats&&x.v>0);resultsDlg(d.id)},
 bd_results_save:async(d,el)=>{const c=M.cands.filter(x=>x.el===d.id);const e={};c.forEach(x=>{if(!intOk(st.f['v_'+x.id],0,100000))e['v_'+x.id]=t('bd_err_votes')});
  const n=c.filter(x=>st.f['e_'+x.id]).length;const elx=elc(d.id);if(n>elx.seats)e['v_'+c[0].id]=t('bd_err_too_many',{n:elx.seats});
  if(Object.keys(e).length)return resultsDlg(d.id,e);
  const g=MH.dlgGen();const ok=await busy(el,async()=>{for(const x of c)await MH.db.m('BdSetCandidateResult',{id:x.id,votes:+st.f['v_'+x.id],elected:!!st.f['e_'+x.id]});
   await MH.db.m('BdUpdateElection',{id:elx.id,title:elx.title,heldOn:iso(elx.on),seats:elx.seats,notes:elx.notes||null,status:'closed'})});
  if(ok){closeOwn(g);snack(t('bd_results_saved'),'ballot')}}
};
Object.assign(A,WA);

/* ---------- i18n ---------- */
const W={mod_board:['Board and governance','مجلس الإدارة والحوكمة'],mod_board_d:['Directors, meetings, motions, policies and filings','الأعضاء والاجتماعات والقرارات والسياسات والإيداعات النظامية'],
bd_tab_roster:['Board','المجلس'],bd_tab_meetings:['Meetings','الاجتماعات'],bd_tab_actions:['Action items','المهام'],bd_tab_resolutions:['Resolutions','القرارات'],bd_tab_policies:['Policies','السياسات'],bd_tab_coi:['Disclosures','الإفصاحات'],bd_tab_filings:['Compliance','الامتثال'],bd_tab_elections:['Elections','الانتخابات'],
bd_cancel:['Cancel','إلغاء'],bd_save:['Save','حفظ'],bd_edit:['Edit','تعديل'],bd_delete:['Delete','حذف'],bd_add:['Add','إضافة'],bd_done_btn:['Done','تم'],bd_saved:['Changes saved','تم حفظ التغييرات'],bd_deleted:['Deleted','تم الحذف'],bd_removed:['Removed','تمت الإزالة'],bd_err:['Something went wrong. Try again.','حدث خطأ. حاول مرة أخرى.'],
bd_yes:['Yes','نعم'],bd_no:['No','لا'],bd_none:['None','لا أحد'],bd_not_set:['Not set','غير محدد'],bd_notes:['Notes','ملاحظات'],bd_status:['Status','الحالة'],bd_date:['Date','التاريخ'],bd_time:['Start time','وقت البدء'],bd_when:['When','الموعد'],bd_where:['Where','المكان'],bd_kind:['Type','النوع'],
bd_of_chair:['Chair','الرئيس'],bd_of_vice:['Vice-chair','نائب الرئيس'],bd_of_secretary:['Secretary','أمين السر'],bd_of_treasurer:['Treasurer','أمين الصندوق'],bd_director:['Director','عضو مجلس'],bd_office:['Office','المنصب'],bd_taken:['held by someone','مشغول'],
bd_add_member:['Add board member','إضافة عضو للمجلس'],bd_edit_member:['Edit board member','تعديل بيانات العضو'],bd_full_name:['Full name','الاسم الكامل'],bd_voting:['Voting member','عضو له حق التصويت'],bd_voting_sub:['Turn off for advisory or ex officio seats without a vote.','أوقفه للمقاعد الاستشارية أو بحكم المنصب التي لا تصوّت.'],
bd_term:['Term','مدة العضوية'],bd_term_start:['Term starts','بداية المدة'],bd_term_end:['Term ends','نهاية المدة'],bd_term_end_help:['Your bylaws set terms of {n} years','تحدد لائحتك مدة العضوية بـ {n} سنوات'],bd_term_number:['Term number','رقم الدورة'],bd_tn_help:['1 for a first term, 2 for a second term in a row','1 للدورة الأولى، و2 للدورة الثانية المتتالية'],
bd_term_n:['Term {n}','الدورة {n}'],bd_term_ends:['Term {n} · ends {d}','الدورة {n} · تنتهي في {d}'],bd_term_expired:['Term ended','انتهت المدة'],bd_term_ending:['Term ends soon','تنتهي المدة قريبًا'],bd_final_term:['Final term','الدورة الأخيرة'],bd_limit_x:['Limit: {n} terms in a row','الحد: {n} دورات متتالية'],
bd_final_note:['This is the last consecutive term your bylaws allow ({n}). Plan a successor before the term ends.','هذه آخر دورة متتالية تسمح بها لائحتك ({n}). خطّط لمن يخلفه قبل انتهاء المدة.'],
bd_nonvoting:['Non-voting','بلا تصويت'],bd_former:['Former member','عضو سابق'],bd_email:['Email','البريد الإلكتروني'],bd_phone:['Phone','الهاتف'],bd_rc_current:['Current','الحاليون'],bd_rc_former:['Former','السابقون'],bd_no_former:['No former members recorded','لا يوجد أعضاء سابقون مسجلون'],
bd_e_members:['No board members yet','لا يوجد أعضاء في المجلس بعد'],bd_e_members_s:['Add your directors and officers, with the dates of their terms.','أضف أعضاء المجلس والمسؤولين مع تواريخ مددهم.'],bd_vacant:['No one holds these offices: {o}','لا أحد يشغل هذه المناصب: {o}'],
bd_member_added:['{n} added to the board','تمت إضافة {n} إلى المجلس'],bd_delete_member:['Delete board member?','حذف عضو المجلس؟'],bd_delete_member_body:['This removes {n} from the roster, committees, attendance and disclosures. To keep the history, set the status to Former member instead.','سيؤدي ذلك إلى إزالة {n} من القائمة واللجان وسجلات الحضور والإفصاحات. للاحتفاظ بالسجل، اجعل حالته عضوًا سابقًا بدلًا من ذلك.'],
bd_committees:['Committees','اللجان'],bd_new_committee:['New committee','لجنة جديدة'],bd_edit_committee:['Edit committee','تعديل اللجنة'],bd_com_name:['Committee name','اسم اللجنة'],bd_com_name_help:['For example: Finance committee','مثال: اللجنة المالية'],bd_charter:['Charter','الميثاق'],bd_charter_help:['What the committee is responsible for and what it may decide','مسؤوليات اللجنة وما يحق لها البت فيه'],
bd_com_chair:['Committee chair','رئيس اللجنة'],bd_members_n:['Members: {n}','الأعضاء: {n}'],bd_chair_x:['Chair: {n}','الرئيس: {n}'],bd_e_coms:['No committees yet. Add one, such as a finance or nominating committee.','لا توجد لجان بعد. أضف لجنة، مثل اللجنة المالية أو لجنة الترشيحات.'],bd_e_com_members:['No members on this committee yet','لا يوجد أعضاء في هذه اللجنة بعد'],
bd_add_to_com:['Add a member','إضافة عضو'],bd_choose_member:['Choose a board member','اختر عضوًا من المجلس'],bd_com_added:['{n} created','تم إنشاء {n}'],bd_added_x:['{n} added','تمت إضافة {n}'],bd_remove_x:['Remove {n}','إزالة {n}'],
bd_delete_committee:['Delete committee?','حذف اللجنة؟'],bd_delete_committee_body:['{n} and its member list will be deleted. Its past meetings stay on record.','ستُحذف {n} وقائمة أعضائها. تبقى اجتماعاتها السابقة في السجل.'],
bd_k_regular:['Regular meeting','اجتماع دوري'],bd_k_special:['Special meeting','اجتماع استثنائي'],bd_k_annual:['Annual meeting','الاجتماع السنوي'],bd_k_committee:['Committee meeting','اجتماع لجنة'],
bd_st_planned:['Planned','مخطط'],bd_st_held:['Held','عُقد'],bd_st_cancelled:['Cancelled','أُلغي'],bd_mc_upcoming:['Upcoming','القادمة'],bd_mc_past:['Past','السابقة'],bd_mc_all:['All','الكل'],
bd_new_meeting:['New meeting','اجتماع جديد'],bd_edit_meeting:['Edit meeting','تعديل الاجتماع'],bd_mtg_title:['Meeting name','اسم الاجتماع'],bd_default_mtg:['Regular board meeting','اجتماع المجلس الدوري'],bd_committee:['Committee','اللجنة'],bd_choose_com:['Choose a committee','اختر لجنة'],bd_location:['Location or video link','المكان أو رابط الاجتماع المرئي'],bd_loc_help:['Optional','اختياري'],
bd_e_mtgs:['No meetings yet','لا توجد اجتماعات بعد'],bd_e_mtgs_s:['Schedule a board meeting, then build its agenda and record attendance, motions and minutes.','حدّد موعد اجتماع للمجلس، ثم أعدّ جدول أعماله وسجّل الحضور والاقتراحات والمحضر.'],bd_no_upcoming:['No upcoming meetings','لا اجتماعات قادمة'],bd_no_match:['Nothing matches this filter','لا شيء يطابق هذا التصفية'],
bd_mtg_added:['Meeting scheduled. Calendar invitations are not connected yet.','تمت جدولة الاجتماع. دعوات التقويم غير متصلة بعد.'],bd_delete_meeting:['Delete meeting?','حذف الاجتماع؟'],bd_delete_meeting_body:['Its agenda, attendance and motions will be deleted. Action items stay, without the link to this meeting.','سيُحذف جدول أعماله وسجل الحضور والاقتراحات. تبقى المهام دون ربطها بهذا الاجتماع.'],
bd_min_approved:['Minutes approved','المحضر معتمد'],bd_min_approved_on:['Approved {d}','اعتُمد في {d}'],bd_min_draft:['Draft minutes','مسودة المحضر'],bd_min_needed:['Minutes needed','المحضر مطلوب'],bd_q_met:['Quorum met','اكتمل النصاب'],bd_q_not:['No quorum','لم يكتمل النصاب'],
bd_quorum_line:['{p} of {n} voting members present · quorum is {q}','حضر {p} من {n} أعضاء مصوّتين · النصاب {q}'],bd_no_voters:['Add voting members to track quorum','أضف أعضاء مصوّتين لمتابعة النصاب'],
bd_q_warn:["Without a quorum the board cannot take valid votes. Under Robert's Rules it may only adjourn, recess or take steps to get a quorum.",'بدون نصاب لا يحق للمجلس اتخاذ قرارات نافذة. وفق قواعد روبرت يجوز له فقط رفع الجلسة أو تعليقها أو السعي لاستكمال النصاب.'],
bd_agenda:['Agenda','جدول الأعمال'],bd_add_item:['Add item','إضافة بند'],bd_edit_item:['Edit agenda item','تعديل بند الجدول'],bd_item_title:['Item','البند'],bd_item_kind:['Purpose','الغرض'],bd_ik_info:['For information','للعلم'],bd_ik_discussion:['For discussion','للنقاش'],bd_ik_decision:['For decision','للقرار'],bd_ik_consent:['Consent agenda','بنود الموافقة المجمّعة'],
bd_ik_help:['Consent items are routine and approved together with one vote.','بنود الموافقة المجمّعة روتينية وتُعتمد معًا بتصويت واحد.'],bd_presenter:['Presenter','مقدّم البند'],bd_minutes_len:['Minutes','الدقائق'],bd_link:['Attachment link','رابط المرفق'],bd_link_help:['A link to the document, for example in Google Drive','رابط المستند، مثلًا في Google Drive'],bd_attachment:['Attachment','المرفق'],
bd_min_n:['{n} min','{n} د'],bd_total_time:['Total time: {n} min','المدة الإجمالية: {n} د'],bd_move_up:['Move up','نقل لأعلى'],bd_move_down:['Move down','نقل لأسفل'],bd_e_agenda:['No agenda items yet','لا توجد بنود في الجدول بعد'],bd_item_added:['Agenda item added','تمت إضافة البند'],
bd_attendance:['Attendance','الحضور'],bd_attendance_for:['Attendance for {n}','حضور {n}'],bd_at_present:['Present','حاضر'],bd_at_remote:['Remote','عن بُعد'],bd_at_absent:['Absent','غائب'],bd_at_excused:['Excused','معتذر'],bd_e_att:['Add board members to take attendance','أضف أعضاء المجلس لتسجيل الحضور'],
bd_motions:['Motions','الاقتراحات'],bd_record_motion:['Record a motion','تسجيل اقتراح'],bd_edit_motion:['Edit motion','تعديل الاقتراح'],bd_e_motions:['No motions recorded for this meeting','لم تُسجَّل اقتراحات لهذا الاجتماع'],bd_motion_text:['Motion','نص الاقتراح'],bd_motion_help:['Write it as moved, for example: Approve the Ramadan budget of $12,000.','اكتبه كما قُدّم، مثال: اعتماد ميزانية رمضان بمبلغ 12,000 دولار.'],
bd_moved_by:['Moved by','قدّمه'],bd_seconded_by:['Seconded by','ثنّى عليه'],bd_moved_x:['Moved by {n}','قدّمه {n}'],bd_seconded_x:['seconded by {n}','وثنّى عليه {n}'],bd_for:['For','مؤيد'],bd_against:['Against','معارض'],bd_abstain:['Abstain','ممتنع'],
bd_votes_help:["A majority of votes cast carries a motion unless your bylaws say otherwise. Abstentions are not counted as votes (Robert's Rules).",'يُعتمد الاقتراح بأغلبية الأصوات المُدلى بها ما لم تنص اللائحة على غير ذلك. لا يُحتسب الامتناع صوتًا (قواعد روبرت).'],
bd_votes:['For {y} · Against {n} · Abstain {a}','مؤيد {y} · معارض {n} · ممتنع {a}'],bd_result:['Result','النتيجة'],bd_res_auto:['Decide from the vote','تحديدها من التصويت'],bd_res_carried:['Carried','أُقرّ'],bd_res_failed:['Failed','لم يُقرّ'],bd_res_tabled:['Tabled','أُرجئ'],bd_res_withdrawn:['Withdrawn','سُحب'],
bd_add_register:['Enter in the resolutions register','إدراجه في سجل القرارات'],bd_add_register_sub:['For carried motions you want to cite later, such as bank signers or contracts.','للاقتراحات المقرّة التي تحتاج للإشارة إليها لاحقًا، مثل المفوّضين بالتوقيع البنكي أو العقود.'],bd_res_no:['Resolution number','رقم القرار'],
bd_motion_saved:['Motion recorded: {r}','سُجّل الاقتراح: {r}'],bd_delete_motion:['Delete motion?','حذف الاقتراح؟'],bd_delete_motion_body:['The motion and its vote will be removed from the meeting record.','ستُزال الحركة وتصويتها من سجل الاجتماع.'],
bd_minutes:['Minutes','المحضر'],bd_write_minutes:['Write minutes','كتابة المحضر'],bd_edit_minutes:['Edit minutes','تعديل المحضر'],bd_approve_minutes:['Approve minutes','اعتماد المحضر'],bd_approve:['Approve','اعتماد'],bd_approved_on:['Approved by the board on','تاريخ اعتماد المجلس'],bd_save_draft:['Save draft','حفظ المسودة'],
bd_e_minutes:['No minutes yet.','لا يوجد محضر بعد.'],bd_minutes_for:['Minutes · {d}','المحضر · {d}'],bd_minutes_help:['Record who attended, the actions taken and the votes. Keep it short: minutes record what was done, not everything that was said.','سجّل الحاضرين والإجراءات المتخذة ونتائج التصويت. اختصر: المحضر يوثّق ما تقرر لا كل ما قيل.'],
bd_approve_help:['Approve the minutes after the board accepts them, usually at the next meeting. Editing them later returns them to draft.','اعتمد المحضر بعد موافقة المجلس عليه، عادةً في الاجتماع التالي. تعديله لاحقًا يعيده إلى مسودة.'],bd_minutes_saved:['Minutes saved as a draft','حُفظ المحضر كمسودة'],bd_minutes_approved:['Minutes approved','تم اعتماد المحضر'],
bd_e_mtg_actions:['No action items from this meeting','لا مهام من هذا الاجتماع'],
bd_new_action:['New action item','مهمة جديدة'],bd_edit_action:['Edit action item','تعديل المهمة'],bd_act_title:['What needs to be done','المطلوب إنجازه'],bd_owner:['Owner','المسؤول'],bd_no_owner:['No owner','بلا مسؤول'],bd_due:['Due date','تاريخ الاستحقاق'],bd_from_meeting:['From meeting','من اجتماع'],
bd_due_x:['due {d}','يستحق {d}'],bd_from_x:['from meeting on {d}','من اجتماع {d}'],bd_done:['Done','منجزة'],bd_overdue:['Overdue','متأخرة'],bd_due_soon:['Due soon','تستحق قريبًا'],bd_mark_done:['Mark as done','وضع علامة منجزة'],bd_reopen:['Reopen','إعادة فتح'],
bd_ac_open:['Open','المفتوحة'],bd_ac_overdue:['Overdue','المتأخرة'],bd_ac_done:['Done','المنجزة'],bd_ac_all:['All','الكل'],bd_no_overdue:['Nothing is overdue','لا شيء متأخر'],
bd_e_actions:['No action items yet','لا توجد مهام بعد'],bd_e_actions_s:['Track follow-ups from meetings with an owner and a due date. Open items appear on Home.','تابع ما يترتب على الاجتماعات بتحديد مسؤول وموعد. تظهر المهام المفتوحة في الصفحة الرئيسية.'],
bd_act_added:['Action item added','تمت إضافة المهمة'],bd_act_done_snack:['Marked as done','وُضعت علامة الإنجاز'],bd_act_reopened:['Reopened','أُعيد فتحها'],
bd_e_res:['No motions recorded yet','لا توجد اقتراحات مسجلة بعد'],bd_e_res_s:['Motions you record in meetings appear here. Carried motions entered in the register get a resolution number.','تظهر هنا الاقتراحات التي تسجلها في الاجتماعات. والمقرّة منها المُدرجة في السجل تحصل على رقم قرار.'],bd_e_reg:['No resolutions in the register yet','لا قرارات في السجل بعد'],bd_vc_reg:['Register','السجل'],bd_vc_all:['All motions','كل الاقتراحات'],
bd_pk_bylaws:['Bylaws','اللائحة الداخلية'],bd_pk_coi:['Conflict of interest policy','سياسة تضارب المصالح'],bd_pk_whistleblower:['Whistleblower policy','سياسة الإبلاغ عن المخالفات'],bd_pk_retention:['Document retention policy','سياسة حفظ الوثائق وإتلافها'],bd_pk_compensation:['Compensation review process','آلية مراجعة التعويضات'],bd_pk_other:['Other policy','سياسة أخرى'],
bd_990_note:['Form 990 Part VI asks about these governance practices. The tax code does not require them, but the IRS treats them as good governance.','يسأل الجزء السادس من نموذج 990 عن هذه الممارسات. لا يفرضها قانون الضرائب، لكن مصلحة الضرائب تعدّها من الحوكمة الرشيدة.'],bd_src_990vi:['IRS: Form 990 Part VI','مصلحة الضرائب: الجزء السادس من 990'],
bd_missing:['Not recorded yet','لم تُسجَّل بعد'],bd_add_policy:['Add policy','إضافة سياسة'],bd_edit_policy:['Edit policy','تعديل السياسة'],bd_pol_kind:['Kind','النوع'],bd_pol_title:['Title','العنوان'],bd_adopted:['Adopted on','تاريخ الاعتماد'],bd_last_review:['Last reviewed','آخر مراجعة'],bd_review_every:['Review schedule','موعد المراجعة'],bd_no_schedule:['No set schedule','بلا موعد محدد'],bd_every_m:['Every {n} months','كل {n} شهرًا'],bd_doc_link:['Document link','رابط المستند'],
bd_adopted_x:['Adopted {d}','اعتُمدت {d}'],bd_no_adopted:['Adoption date not recorded','تاريخ الاعتماد غير مسجل'],bd_reviewed_x:['reviewed {d}','رُوجعت {d}'],bd_review_due:['Review due','المراجعة مستحقة'],bd_next_review:['Next review {d}','المراجعة التالية {d}'],bd_open_doc:['Open document','فتح المستند'],bd_mark_reviewed:['Mark reviewed today','تسجيل المراجعة اليوم'],
bd_e_pol:['No policies recorded yet','لا سياسات مسجلة بعد'],bd_e_pol_s:['Record your bylaws and governance policies with the dates they were adopted and reviewed.','سجّل لائحتك وسياسات الحوكمة مع تواريخ اعتمادها ومراجعتها.'],bd_pol_added:['Policy added','تمت إضافة السياسة'],bd_pol_reviewed:['Review recorded','سُجّلت المراجعة'],bd_delete_policy:['Delete policy?','حذف السياسة؟'],bd_delete_policy_body:['The policy record will be deleted. The document itself is not affected.','سيُحذف سجل السياسة. لن يتأثر المستند نفسه.'],
bd_coi_sendall:['Record all as sent ({n})','تسجيل الكل كمُرسَل ({n})'],bd_coi_recv:['Returned','مُعادة'],bd_coi_wait:['Waiting','بانتظار الرد'],bd_coi_flag:['Interests disclosed','مصالح مُفصح عنها'],bd_coi_none:['Not sent','لم تُرسل'],bd_coi_sent_x:['Sent {d}','أُرسلت {d}'],bd_coi_flagged:['Interest disclosed','أفصح عن مصلحة'],bd_coi_clear:['No conflicts','لا تضارب'],
bd_coi_recv_x:['Returned {d}','أُعيدت {d}'],bd_coi_mark_sent:['Record as sent','تسجيل كمُرسَل'],bd_coi_record:['Record response','تسجيل الرد'],bd_coi_record_for:['Disclosure · {n} · {y}','إفصاح · {n} · {y}'],bd_coi_recv_on:['Returned on','تاريخ الإعادة'],
bd_coi_has:['Discloses a possible conflict','يُفصح عن تضارب محتمل'],bd_coi_has_sub:['A financial or family interest in a deal or vote before the board','مصلحة مالية أو عائلية في صفقة أو تصويت أمام المجلس'],bd_coi_details:['What was disclosed','ما أُفصح عنه'],bd_coi_details_help:['Summarize it. Do not enter account numbers or ID numbers.','لخّصه. لا تُدخل أرقام حسابات أو أرقام هويات.'],
bd_coi_sent_snack:['Recorded as sent. Email is not connected, so send the form yourself.','سُجّل كمُرسَل. البريد غير متصل، لذا أرسل النموذج بنفسك.'],bd_coi_sentall_snack:['{n} recorded as sent. Email is not connected, so send the forms yourself.','سُجّل {n} كمُرسَل. البريد غير متصل، لذا أرسل النماذج بنفسك.'],bd_coi_saved:['Disclosure recorded','سُجّل الإفصاح'],
bd_coi_foot:['Each year, every director signs a statement that they received and follow the conflict-of-interest policy (Form 990 Part VI, line 12b). Only people with Edit access see this page.','يوقّع كل عضو سنويًا إقرارًا بتسلّم سياسة تضارب المصالح والالتزام بها (نموذج 990، الجزء السادس، السطر 12b). لا يرى هذه الصفحة إلا من لديه صلاحية التعديل.'],bd_e_coi_s:['Add board members first, then record the annual disclosures here.','أضف أعضاء المجلس أولًا، ثم سجّل الإفصاحات السنوية هنا.'],
bd_profile:['Legal profile','الملف القانوني'],bd_calendar:['Filing calendar','تقويم الإيداعات'],bd_history:['Filed','ما تم إيداعه'],bd_fy_end:['Fiscal year ends','نهاية السنة المالية'],bd_fy_end_v:['End of {m}','نهاية {m}'],bd_entity:['California corporation type','نوع الشركة في كاليفورنيا'],bd_et_religious:['Religious corporation','شركة دينية'],bd_et_publicBenefit:['Public benefit corporation','شركة نفع عام'],
bd_entity_help:['As shown on your articles of incorporation.','كما يظهر في عقد التأسيس.'],bd_church:['Treated as a church for federal tax purposes','تُعامَل ككنيسة لأغراض الضرائب الفيدرالية'],bd_church_sub:['The IRS uses "church" for houses of worship, including mosques. Confirm with your tax adviser.','تستخدم مصلحة الضرائب كلمة "كنيسة" لدور العبادة ومنها المساجد. تحقق من ذلك مع مستشارك الضريبي.'],
bd_small:['Gross receipts normally $50,000 or less','الإيرادات الإجمالية عادةً 50,000 دولار أو أقل'],bd_small_sub:['Allows the short e-Postcard forms (990-N and FTB 199N) when a return is required.','يتيح النماذج المختصرة (990-N وFTB 199N) عند وجوب الإيداع.'],bd_ag:["Registered with the Attorney General's Registry",'مسجّلة في سجل المدعي العام للجمعيات الخيرية'],bd_ag_sub:['Turn on if you hold a registration number, even as a religious corporation.','فعّله إن كان لديكم رقم تسجيل، حتى لو كنتم شركة دينية.'],
bd_inc:['Incorporated','تاريخ التأسيس'],bd_inc_month:['Month of incorporation','شهر التأسيس'],bd_inc_year:['Year of incorporation','سنة التأسيس'],bd_inc_help:['The Statement of Information is due every two years in the six months ending with this month.','يُستحق بيان المعلومات كل سنتين خلال الأشهر الستة المنتهية بهذا الشهر.'],
bd_quorum_rule:['Board quorum','نصاب المجلس'],bd_qk_majority:['Majority','الأغلبية'],bd_qk_number:['Fixed number','عدد محدد'],bd_qk_help:["A majority of voting directors in office, the Robert's Rules default. Use your bylaws if they say otherwise.",'أغلبية الأعضاء المصوّتين الحاليين، وهي القاعدة الافتراضية في قواعد روبرت. اتبع لائحتك إن نصّت على غير ذلك.'],bd_quorum_n:['Members needed for quorum','عدد الأعضاء اللازم للنصاب'],
bd_term_len:['Term length','مدة الدورة'],bd_term_limit:['Consecutive term limit','حد الدورات المتتالية'],bd_years_n:['{n} years','{n} سنوات'],bd_terms_n:['{n} terms','{n} دورات'],bd_no_limit:['No limit','بلا حد'],bd_bylaws_help:['Take these from your bylaws. They drive the term warnings on the roster.','خذها من لائحتك الداخلية. تعتمد عليها تنبيهات المدد في قائمة الأعضاء.'],
bd_edit_profile:['Edit legal profile','تعديل الملف القانوني'],bd_manage_only:['Only people with Manage access can change this.','لا يغيّر هذا إلا من لديه صلاحية الإدارة.'],bd_setup_first:['Check these settings first. Due dates below use them.','راجع هذه الإعدادات أولًا، فالمواعيد أدناه تعتمد عليها.'],bd_profile_saved:['Legal profile saved','تم حفظ الملف القانوني'],
bd_fk_si100:['Statement of Information','بيان المعلومات'],bd_fk_rrf1:['Registry renewal (Attorney General)','تجديد التسجيل لدى المدعي العام'],bd_fk_ftb199:['California information return','الإقرار المعلوماتي لولاية كاليفورنيا'],bd_fk_irs990:['Federal annual return','الإقرار السنوي الفيدرالي'],
bd_rule_si100:['Filed with the Secretary of State every two years, during the six months ending with the month you incorporated.','يُودع لدى وزير الخارجية كل سنتين خلال الأشهر الستة المنتهية بشهر التأسيس.'],bd_rule_rrf1:['Due 4 months and 15 days after the fiscal year ends.','يُستحق بعد 4 أشهر و15 يومًا من نهاية السنة المالية.'],
bd_rule_ftb199:['Due on the 15th day of the 5th month after the fiscal year ends.','يُستحق في اليوم الخامس عشر من الشهر الخامس بعد نهاية السنة المالية.'],bd_rule_irs990:['Due on the 15th day of the 5th month after the fiscal year ends.','يُستحق في اليوم الخامس عشر من الشهر الخامس بعد نهاية السنة المالية.'],
bd_na_rrf1:["Government Code §12583 exempts religious corporations from the Attorney General's registration and reporting. Turn on the registry setting if you are registered anyway.",'تُعفي المادة 12583 من قانون الحكومة الشركات الدينية من التسجيل والتقارير لدى المدعي العام. فعّل إعداد السجل إن كنتم مسجلين رغم ذلك.'],
bd_na_ftb:['The Franchise Tax Board lists churches among organizations with no requirement to file Form 199 or 199N.','يُدرج مجلس ضرائب الامتياز الكنائس ضمن الجهات غير الملزمة بإيداع النموذج 199 أو 199N.'],bd_na_irs:['Churches are generally not required to file Form 990 or 990-N. A church with unrelated business income still files Form 990-T.','الكنائس غير ملزمة عمومًا بإيداع النموذج 990 أو 990-N. أما الكنيسة التي لديها دخل من نشاط تجاري غير ذي صلة فتودع النموذج 990-T.'],
bd_not_required:['Not required','غير مطلوب'],bd_need_inc:['Add incorporation date','أضف تاريخ التأسيس'],bd_all_filed:['Up to date','محدّث'],bd_overdue_d:['Overdue by {n} days','متأخر {n} يومًا'],bd_due_in:['Due in {n} days','يستحق خلال {n} يومًا'],bd_due_on:['Due {d}','يستحق في {d}'],bd_window:['filing window opens {d}','تبدأ فترة الإيداع في {d}'],
bd_per_si:['Filing period {y}','فترة الإيداع {y}'],bd_per_fy:['Fiscal year ending {d}','السنة المالية المنتهية في {d}'],bd_fy_short:['FY','س.م'],bd_mark_filed:['Mark as filed','تسجيل الإيداع'],bd_mark_filed_x:['Mark {f} as filed','تسجيل إيداع {f}'],bd_file_help:['Record that you filed it. Masjid Hub does not file anything for you.','سجّل أنك أودعته. لا يُودع Masjid Hub أي شيء نيابةً عنك.'],
bd_filed_on:['Filed on','تاريخ الإيداع'],bd_reference:['Confirmation or reference','رقم التأكيد أو المرجع'],bd_reference_help:['Optional, for example the confirmation number','اختياري، مثل رقم التأكيد'],bd_filed_x:['Filed {d}','أُودع {d}'],bd_undo_filed:['Undo','تراجع'],bd_filed_snack:['Filing recorded','سُجّل الإيداع'],bd_unfiled_snack:['Filing record removed','أُزيل سجل الإيداع'],bd_e_filings:['No filings recorded yet','لا إيداعات مسجلة بعد'],
bd_cal_foot:['If a due date falls on a weekend or legal holiday, it moves to the next business day. Extensions are not shown. This calendar is a reminder, not legal advice: confirm requirements with your accountant or attorney.','إذا وافق موعد الاستحقاق عطلة نهاية أسبوع أو عطلة رسمية، ينتقل إلى يوم العمل التالي. لا تظهر التمديدات هنا. هذا التقويم للتذكير وليس استشارة قانونية: تحقق من المتطلبات مع محاسبك أو محاميك.'],
bd_e_els:['No elections yet','لا انتخابات بعد'],bd_e_els_s:['Set up a general assembly election with its candidates and list of eligible voters, then record the results.','أنشئ انتخابات الجمعية العمومية بمرشحيها وقائمة الناخبين المؤهلين، ثم سجّل النتائج.'],bd_new_election:['New election','انتخابات جديدة'],bd_edit_election:['Edit election','تعديل الانتخابات'],bd_el_title:['Election name','اسم الانتخابات'],bd_default_el:['General assembly board election','انتخابات مجلس الإدارة في الجمعية العمومية'],
bd_seats:['Seats to fill','المقاعد المطلوب شغلها'],bd_es_planned:['Planned','مخطط لها'],bd_es_open:['Voting open','التصويت مفتوح'],bd_es_closed:['Results recorded','النتائج مسجلة'],bd_el_sub:['{s} seats · {c} candidates · {v} eligible voters','{s} مقاعد · {c} مرشحين · {v} ناخبين مؤهلين'],bd_el_added:['Election created','تم إنشاء الانتخابات'],
bd_delete_election:['Delete election?','حذف الانتخابات؟'],bd_delete_election_body:['The election, its candidates and its voter list will be deleted.','ستُحذف الانتخابات ومرشحوها وقائمة ناخبيها.'],
bd_candidates:['Candidates','المرشحون'],bd_add_candidate:['Add candidate','إضافة مرشح'],bd_seat:['Seat or office','المقعد أو المنصب'],bd_seat_help:['Optional, for example Director or Treasurer','اختياري، مثل عضو مجلس أو أمين الصندوق'],bd_e_cands:['No candidates yet','لا مرشحين بعد'],bd_votes_n:['{n} votes','{n} صوتًا'],bd_elected:['Elected','فاز'],bd_elected_x:['{n} elected','فوز {n}'],
bd_voters_n:['Eligible voters ({n})','الناخبون المؤهلون ({n})'],bd_voters_sub:['A list your election committee keeps by hand, following your bylaws on who may vote.','قائمة تعدّها لجنة الانتخابات يدويًا وفق ما تنص عليه لائحتك بشأن من يحق له التصويت.'],bd_add_voters:['Add voters','إضافة ناخبين'],bd_voter_names:['Names, one per line','الأسماء، اسم في كل سطر'],bd_voters_help:['Paste or type the eligible voters. Names already on the list are skipped.','الصق أسماء الناخبين المؤهلين أو اكتبها. تُتجاوز الأسماء الموجودة مسبقًا.'],
bd_voter_note:['Note for all of them','ملاحظة للجميع'],bd_voter_note_help:['Optional, for example: Dues paid for 2026','اختياري، مثل: سدّد الاشتراك لعام 2026'],bd_e_voters:['No voters listed yet','لم تُدرج أسماء ناخبين بعد'],bd_voters_added:['{n} voters added','تمت إضافة {n} ناخبين'],
bd_record_results:['Record results','تسجيل النتائج'],bd_results_help:['Enter the counted votes. Mark who was elected; up to {n} seats.','أدخل الأصوات المحتسبة وحدّد الفائزين؛ حتى {n} مقاعد.'],bd_votes_lbl:['Votes','الأصوات'],bd_mark_top:['Mark the top {n} as elected','تحديد أعلى {n} كفائزين'],bd_save_results:['Save results','حفظ النتائج'],bd_results_saved:['Results recorded','تم تسجيل النتائج'],
bd_err_name:['Enter a full name, at least 2 letters','أدخل اسمًا كاملًا من حرفين على الأقل'],bd_err_tn:['Enter a term number from 1 to 20','أدخل رقم دورة من 1 إلى 20'],bd_err_email:['Enter an email like name@example.org, or leave it empty','أدخل بريدًا مثل name@example.org أو اتركه فارغًا'],bd_err_te:['Pick an end date after the start date','اختر تاريخ نهاية بعد تاريخ البداية'],
bd_err_office:['{n} already holds this office. Change their office first, or choose another.','يشغل {n} هذا المنصب. غيّر منصبه أولًا أو اختر منصبًا آخر.'],bd_err_com:['Enter a committee name','أدخل اسم اللجنة'],bd_err_pick_member:['Choose a board member to add','اختر عضوًا لإضافته'],
bd_err_title:['Enter a name of at least 3 characters','أدخل اسمًا من 3 أحرف على الأقل'],bd_err_date:['Pick a date','اختر تاريخًا'],bd_err_time:['Pick a start time','اختر وقت البدء'],bd_err_com_pick:['Choose which committee is meeting','اختر اللجنة التي ستجتمع'],bd_err_item:['Describe the agenda item','صِف بند الجدول'],
bd_err_dur:['Enter minutes from 0 to 600','أدخل دقائق من 0 إلى 600'],bd_err_link:['Enter a full link starting with https://','أدخل رابطًا كاملًا يبدأ بـ https://'],bd_err_minutes:['Write the minutes before saving','اكتب المحضر قبل الحفظ'],bd_err_motion:['Write the motion as it was moved','اكتب الاقتراح كما قُدّم'],
bd_err_second:['The person who moved cannot also second','لا يجوز لمقدّم الاقتراح أن يثنّي عليه'],bd_err_votes:['Enter whole numbers, 0 or more','أدخل أعدادًا صحيحة، صفرًا أو أكثر'],bd_err_votes_present:['More votes than members present ({n}). Check the counts or the attendance.','عدد الأصوات أكبر من الحاضرين ({n}). راجع الأعداد أو سجل الحضور.'],
bd_err_reg_carried:['Only carried motions can go in the register','لا يُدرج في السجل إلا الاقتراحات المقرّة'],bd_err_rno:['Enter a resolution number','أدخل رقم القرار'],bd_err_rno_dup:['This resolution number is already used','رقم القرار مستخدم من قبل'],bd_err_action:['Describe what needs to be done','صِف المطلوب إنجازه'],
bd_err_pol:['Enter the policy title','أدخل عنوان السياسة'],bd_err_future:['Pick today or an earlier date','اختر تاريخ اليوم أو تاريخًا سابقًا'],bd_err_details:['Summarize what was disclosed','لخّص ما أُفصح عنه'],bd_err_year:['Enter a year from 1850 to {y}','أدخل سنة من 1850 إلى {y}'],bd_err_inc_month:['Pick the month of incorporation too','اختر شهر التأسيس أيضًا'],
bd_err_qn:['Enter how many members make a quorum','أدخل عدد الأعضاء الذي يكتمل به النصاب'],bd_err_seats:['Enter 1 to 50 seats','أدخل من 1 إلى 50 مقعدًا'],bd_err_dup_cand:['This candidate is already listed','هذا المرشح مُدرج بالفعل'],bd_err_voters:['Enter at least one new name','أدخل اسمًا جديدًا واحدًا على الأقل'],bd_err_too_many:['Mark no more than {n} as elected','لا تحدد أكثر من {n} فائزين'],
bd_summary:['{n} directors · {a} open action items','{n} أعضاء · {a} مهام مفتوحة'],bd_s_member:['Board member','عضو مجلس'],bd_s_meeting:['Board meeting','اجتماع مجلس'],bd_s_committee:['Committee','لجنة'],bd_s_policy:['Policy','سياسة'],bd_s_res:['Resolution','قرار'],
bd_att_overdue:['Action item overdue','مهمة متأخرة'],bd_att_filing:['{f} due {d}','{f} يستحق في {d}'],bd_att_filing_late:['{f} overdue','{f} متأخر'],bd_att_term:['Term ends {d}','تنتهي المدة في {d}'],bd_att_minutes:['Minutes not approved','المحضر غير معتمد'],bd_att_policy:['Policy review due','مراجعة السياسة مستحقة'],bd_att_coi:['Disclosures outstanding: {n}','إفصاحات معلّقة: {n}'],bd_review:['Review','مراجعة'],
bd_h_actions:['Open board action items','مهام المجلس المفتوحة'],bd_up_mtg:['Board','المجلس']};
/* wave 3: guided flows, Get started checklist, files and workflows */
Object.assign(W,{
bd_wait:['Loading board data. Try again in a moment.','جارٍ تحميل بيانات المجلس. حاول بعد لحظة.'],
bd_add_one:['Add one member','إضافة عضو واحد'],
bd_all_present:['Mark everyone present','تسجيل الجميع حاضرين'],bd_rest_present:['Mark the rest present','تسجيل الباقين حاضرين'],bd_marked_present:['{n} marked present','سُجّل {n} حاضرين'],
bd_open_mtg:['Open meeting','فتح الاجتماع'],bd_next_rev_l:['Next review','المراجعة القادمة'],
bd_files_mtg:['Board packet and signed minutes','ملف الاجتماع والمحضر الموقّع'],bd_files_el:['Ballots and tally sheets','أوراق الاقتراع وكشوف الفرز'],bd_files_pol:['Policy documents','وثائق السياسة'],bd_files_res:['Signed resolution','القرار الموقّع'],bd_files_coi:['Signed disclosure form','نموذج الإفصاح الموقّع'],
bd_wz_remove_row:['Remove','إزالة'],
/* setup */
bd_wz_setup:['Set up your board','إعداد المجلس'],bd_wz_setup_finish:['Set up board','إعداد المجلس'],
bd_wz_rules:['Bylaws rules','قواعد اللائحة'],bd_wz_rules_sub:['Take these from your bylaws. If you are not sure yet, keep the defaults and change them later on the Compliance tab.','خذها من لائحتك الداخلية. إن لم تكن متأكدًا بعد فأبقِ القيم الافتراضية وغيّرها لاحقًا من تبويب الامتثال.'],
bd_qk_majority_l:['Majority of voting directors','أغلبية الأعضاء المصوّتين'],bd_quorum_fixed:['{n} members','{n} أعضاء'],
bd_wz_qk_help:["California's default is a majority of the authorized number of directors (Corporations Code §9211). Your bylaws may set another number.",'القاعدة الافتراضية في كاليفورنيا هي أغلبية العدد المقرر من الأعضاء (قانون الشركات، المادة 9211). قد تحدد لائحتك عددًا آخر.'],
bd_wz_qn_help:['Only used when the quorum is a fixed number','يُستخدم فقط إذا كان النصاب عددًا محددًا'],
bd_wz_members:['Members and officers','الأعضاء والمسؤولون'],bd_wz_members_sub:['One row per person. Empty rows are skipped. You can add phone numbers and notes later.','صف لكل شخص، وتُتجاهل الصفوف الفارغة. يمكنك إضافة أرقام الهواتف والملاحظات لاحقًا.'],
bd_wz_have:['Already on the board: {n}','أعضاء المجلس الحاليون: {n}'],bd_wz_person_n:['Person {n}','الشخص {n}'],bd_wz_add_person:['Add another person','إضافة شخص آخر'],
bd_wz_te_help:['Leave empty to use your term length ({n} years)','اتركه فارغًا لاستخدام مدة العضوية ({n} سنوات)'],
bd_wz_err_none:['Add at least one board member. You can add more later.','أضف عضوًا واحدًا على الأقل، ويمكنك إضافة المزيد لاحقًا.'],
bd_wz_err_dup:['This person is already listed','هذا الشخص مدرج بالفعل'],bd_wz_err_office2:['Two people cannot hold the same office. Choose another office.','لا يشغل شخصان المنصب نفسه. اختر منصبًا آخر.'],
bd_wz_new_people:['New members','الأعضاء الجدد'],
bd_wz_coms_sub:['Turn on the committees your board uses. Choose chairs and members later from each committee.','فعّل اللجان التي يعتمدها مجلسك. اختر الرؤساء والأعضاء لاحقًا من صفحة كل لجنة.'],
bd_wz_have_coms:['Already set up: {n}','اللجان القائمة: {n}'],
bd_cm_finance:['Finance committee','اللجنة المالية'],bd_cm_finance_s:['Budget, bank accounts and financial reports','الميزانية والحسابات البنكية والتقارير المالية'],
bd_cm_governance:['Governance and nominating committee','لجنة الحوكمة والترشيحات'],bd_cm_governance_s:['Bylaws, board elections and new director orientation','اللائحة وانتخابات المجلس وتهيئة الأعضاء الجدد'],
bd_cm_audit:['Audit committee','لجنة التدقيق'],bd_cm_audit_s:['Reviews the yearly financial statements and controls','تراجع القوائم المالية السنوية والضوابط'],
bd_cm_fundraising:['Fundraising committee','لجنة جمع التبرعات'],bd_cm_fundraising_s:['Campaigns, donors and Ramadan appeals','الحملات والمتبرعون ونداءات رمضان'],
bd_cm_facilities:['Facilities committee','لجنة المرافق'],bd_cm_facilities_s:['Building, repairs and safety','المبنى والصيانة والسلامة'],
bd_cm_religious:['Religious affairs committee','لجنة الشؤون الدينية'],bd_cm_religious_s:['Imam, prayers, classes and religious programs','الإمام والصلوات والدروس والبرامج الدينية'],
bd_wz_other_coms:['Other committees','لجان أخرى'],bd_wz_other_coms_help:['One name per line','اسم واحد في كل سطر'],bd_wz_err_com_long:['Keep each committee name under 120 characters','اجعل اسم كل لجنة أقل من 120 حرفًا'],
bd_wz_new_coms:['New committees','اللجان الجديدة'],
bd_wz_legal:['Legal profile','الملف القانوني'],bd_wz_legal_sub:['These answers decide which California and federal filings appear on the Compliance tab, with their due dates.','تحدد هذه الإجابات الإيداعات المطلوبة في كاليفورنيا وعلى المستوى الفيدرالي ومواعيدها في تبويب الامتثال.'],
bd_wz_partial:['Not everything was saved: {e} Press the button again to finish. Parts already saved will not be repeated.','لم يُحفظ كل شيء: {e} اضغط الزر مرة أخرى للإكمال، ولن تتكرر الأجزاء المحفوظة.'],
bd_wz_setup_done:['Board set up: {m} members and {c} committees added','تم إعداد المجلس: أُضيف {m} أعضاء و{c} لجان'],
/* prepare */
bd_wz_prep:['Prepare a meeting','إعداد اجتماع'],bd_wz_prep_finish:['Create meeting','إنشاء الاجتماع'],bd_wz_details:['Details','التفاصيل'],
bd_wz_whole_board:['Whole board','المجلس كاملًا'],bd_wz_com_help:['Only for committee meetings','لاجتماعات اللجان فقط'],bd_wz_err_no_com:['Create a committee first, or choose another type','أنشئ لجنة أولًا، أو اختر نوعًا آخر'],
bd_wz_remembered:['Same place as your last meeting','المكان نفسه في اجتماعك السابق'],
bd_wz_agenda_sub:["Filled in with the standard order of business from Robert's Rules. Change, reorder or remove items.",'مُعبّأ بالترتيب المعتاد لجدول الأعمال وفق قواعد روبرت. عدّل البنود أو أعد ترتيبها أو احذفها.'],
bd_wz_start_from:['Start from','البدء من'],bd_wz_src_std:['Standard order','الترتيب المعتاد'],bd_wz_src_last:["Last meeting's agenda",'جدول الاجتماع السابق'],bd_wz_src_blank:['Blank','فارغ'],
bd_wz_item_n:['Item {n}','البند {n}'],bd_wz_err_agenda:['Add at least one agenda item','أضف بندًا واحدًا على الأقل'],bd_wz_items:['Items','البنود'],bd_wz_total:['Total time','المدة الإجمالية'],
bd_ag_call:['Call to order','افتتاح الاجتماع'],bd_ag_minutes:['Approve the minutes of the last meeting','اعتماد محضر الاجتماع السابق'],bd_ag_reports:['Reports of officers (chair, treasurer)','تقارير المسؤولين (الرئيس وأمين الصندوق)'],bd_ag_committees:['Committee reports','تقارير اللجان'],bd_ag_old:['Unfinished business','الأعمال المؤجلة'],bd_ag_new:['New business','الأعمال الجديدة'],bd_ag_adjourn:['Adjourn','رفع الاجتماع'],
bd_wz_packet:['Board packet','ملف الاجتماع'],bd_wz_packet_sub:['Add a link to what the board should read before the meeting, such as a report in Google Drive. Leave empty if there is none.','أضف رابطًا لما ينبغي للمجلس قراءته قبل الاجتماع، مثل تقرير في Google Drive. اتركه فارغًا إن لم يوجد.'],
bd_wz_link_for:['{n}. {t}','{n}. {t}'],bd_wz_packet_files:['To upload files instead, open the meeting after you create it and use its Files card.','لرفع ملفات بدلًا من ذلك، افتح الاجتماع بعد إنشائه واستخدم بطاقة الملفات فيه.'],bd_wz_links:['Linked documents','الوثائق المرتبطة'],
bd_wz_notice:['Notice','الإشعار'],bd_wz_notice_sub:['Masjid Hub cannot send email yet. Copy this notice into an email or print it for the board.','لا يستطيع Masjid Hub إرسال البريد بعد. انسخ هذا الإشعار في رسالة بريد أو اطبعه لأعضاء المجلس.'],
bd_wz_notice_special:['Special meetings need four days notice by first-class mail, or 48 hours by phone, email or in person (California Corporations Code §9211), unless your bylaws require more.','يتطلب الاجتماع الاستثنائي إشعارًا قبل أربعة أيام بالبريد من الدرجة الأولى، أو قبل 48 ساعة بالهاتف أو البريد الإلكتروني أو شخصيًا (قانون الشركات في كاليفورنيا، المادة 9211)، ما لم تشترط لائحتك مدة أطول.'],
bd_wz_notice_regular:['Regular meetings need no notice when the bylaws or the board fix their time and place.','لا يحتاج الاجتماع الدوري إلى إشعار إذا حددت اللائحة أو المجلس موعده ومكانه.'],bd_src_9211:['Corporations Code §9211','قانون الشركات، المادة 9211'],
bd_wz_notice_text:['Notice to send','نص الإشعار'],bd_wz_copy:['Copy notice','نسخ الإشعار'],bd_wz_copied:['Notice copied. Paste it into your email.','نُسخ الإشعار. الصقه في رسالتك.'],bd_wz_copy_manual:['Text selected. Press Ctrl+C or Cmd+C to copy it.','حُدّد النص. اضغط Ctrl+C أو Cmd+C لنسخه.'],
bd_wz_todo:['Add a to-do to send the notice','إضافة مهمة لإرسال الإشعار'],bd_wz_todo_sub:['It shows on Action items until someone marks it done.','تظهر في المهام حتى يعلّمها أحد كمنجزة.'],bd_wz_todo_yes:['Yes, for {n}','نعم، يتولاها {n}'],
bd_wz_todo_title:['Send the notice for {t}','إرسال إشعار {t}'],
bd_nt_head:['Notice of meeting: {t}','إشعار باجتماع: {t}'],bd_nt_when:['When: {d} at {tm}','الموعد: {d} الساعة {tm}'],bd_nt_where:['Where: {l}','المكان: {l}'],bd_nt_foot:['Please reply if you cannot attend.','يُرجى الرد إن تعذّر عليك الحضور.'],
bd_wz_prep_done:['Meeting created. Upload the board packet below, then send the notice.','أُنشئ الاجتماع. ارفع ملف الاجتماع أدناه ثم أرسل الإشعار.'],
/* run */
bd_wz_run:['Run meeting','إدارة الاجتماع'],bd_wz_run_t:['Run: {t}','إدارة: {t}'],bd_wz_run_finish:['Save meeting record','حفظ سجل الاجتماع'],bd_wz_run_none:['No meeting to run yet. Prepare one first.','لا يوجد اجتماع لإدارته بعد. أعدّ اجتماعًا أولًا.'],
bd_wz_att:['Attendance and quorum','الحضور والنصاب'],bd_wz_att_sub:['Mark who is here. The board can take valid votes only with a quorum.','سجّل الحاضرين. لا يتخذ المجلس قرارات نافذة إلا بوجود النصاب.'],bd_wz_err_att:['Mark attendance for at least one member','سجّل حضور عضو واحد على الأقل'],bd_wz_quorum:['Quorum','النصاب'],
bd_wz_motions_sub:['Record each motion as it is voted on. Leave this step empty if there were none.','سجّل كل اقتراح عند التصويت عليه. اترك هذه الخطوة فارغة إن لم توجد اقتراحات.'],bd_wz_no_motions:['No motions yet','لا اقتراحات بعد'],
bd_wz_add_motion:['Add motion','إضافة الاقتراح'],bd_wz_err_pending:['Press Add motion to keep it, or clear the text','اضغط «إضافة الاقتراح» لحفظه، أو امسح النص'],bd_wz_new_motions:['Motions','الاقتراحات'],
bd_wz_acts_sub:['Who does what by when. Empty rows are skipped.','من يفعل ماذا ومتى. تُتجاهل الصفوف الفارغة.'],bd_wz_task_n:['Action item {n}','المهمة {n}'],bd_wz_new_acts:['New action items','المهام الجديدة'],
bd_wz_min_sub:["Drafted from the steps before. Under Robert's Rules, minutes record what was done, not what was said.",'مسودة مبنية على الخطوات السابقة. وفق قواعد روبرت يدوّن المحضر ما تقرر لا ما قيل.'],bd_wz_min_draft:['Draft minutes','مسودة المحضر'],bd_wz_regen:['Rebuild the draft','إعادة بناء المسودة'],
bd_mn_present:['Present: {n}','الحاضرون: {n}'],bd_mn_remote:['Attending remotely: {n}','الحاضرون عن بُعد: {n}'],bd_mn_absent:['Absent: {n}','الغائبون: {n}'],bd_mn_excused:['Excused: {n}','المعتذرون: {n}'],
bd_mn_q_met:['{p} of {n} voting members present; quorum is {q}. A quorum was present.','حضر {p} من {n} أعضاء مصوّتين؛ النصاب {q}. اكتمل النصاب.'],bd_mn_q_not:['{p} of {n} voting members present; quorum is {q}. There was no quorum.','حضر {p} من {n} أعضاء مصوّتين؛ النصاب {q}. لم يكتمل النصاب.'],
bd_mn_adjourned:['The meeting was adjourned at ____.','رُفع الاجتماع الساعة ____.'],bd_mn_submitted:['Submitted by ____, Secretary','قدّمه ____، أمين السر'],
bd_wz_run_done:['Meeting recorded. The board approves these minutes at its next meeting.','سُجّل الاجتماع. يعتمد المجلس هذا المحضر في اجتماعه القادم.'],
/* Get started */
bd_ob1:['Add your directors and officers','إضافة أعضاء المجلس والمسؤولين'],bd_ob1s:['Then your committees','ثم اللجان'],
bd_ob2:['Fill in the legal profile','تعبئة الملف القانوني'],bd_ob2s:['It builds your compliance calendar','يُبنى عليه تقويم الامتثال'],
bd_ob3:['Record your bylaws','تسجيل اللائحة الداخلية'],bd_ob3s:['Add the adoption date and upload the signed copy','أضف تاريخ الاعتماد وارفع النسخة الموقّعة'],
bd_ob4:['Plan your first meeting','التخطيط لأول اجتماع'],bd_ob4s:['Agenda, board packet and notice','جدول الأعمال وملف الاجتماع والإشعار'],
bd_ob5:['Run a meeting and record minutes','إدارة اجتماع وتدوين محضره'],bd_ob5s:['Attendance, motions and action items in one pass','الحضور والاقتراحات والمهام في خطوات متتالية'],
bd_ob6:['Collect conflict-of-interest disclosures','جمع إفصاحات تعارض المصالح'],bd_ob6s:['Once a year from every director','مرة كل سنة من كل عضو']
});
const i18n={en:{},ar:{}};for(const k in W){i18n.en[k]=W[k][0];i18n.ar[k]=W[k][1]}

register({key:'board',icon:'gavel',core:false,defaultOn:true,order:75,i18n,seed:'BdSeedDemo',
 css:`.bd_grid{display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(min(300px,100%),1fr))}.bd_card{border:1px solid var(--outline-variant);background:var(--surface-low);border-radius:12px;padding:16px;display:flex;flex-direction:column;gap:10px;text-align:start;color:var(--on-surface);width:100%;min-width:0}.bd_card>*{position:relative;z-index:1}.bd_ctop{display:flex;gap:12px;align-items:flex-start}.bd_ctop .grow{flex:1;min-width:0}.bd_ctop .tag{margin-top:0}.bd_h{margin:0}.bd_sh{margin-bottom:8px;flex-wrap:wrap}.bd_clamp{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.bd_note{margin-bottom:12px}.bd_warnnote{background:var(--warn-container);color:var(--on-warn-container)}.bd_pre{white-space:pre-wrap;overflow-wrap:anywhere}.bd_wrap{white-space:normal!important;overflow-wrap:anywhere}.bd_info{display:grid;gap:0}.bd_info .skills{margin-top:8px}.bd_mhead{margin-bottom:8px}.bd_pos{width:28px;height:28px;border-radius:14px;background:var(--surface-highest);display:grid;place-items:center;font-weight:700;flex:none;font-size:13px}.bd_item{align-items:flex-start}.bd_act{display:flex;align-items:center;gap:0;flex:none;position:relative;z-index:1}.bd_total{margin-top:8px;text-align:end}.bd_arow{flex-wrap:wrap;row-gap:4px}.bd_arow .grow{min-width:140px}.bd_achips{flex-wrap:wrap;overflow:visible;margin-inline-start:auto;position:relative;z-index:1}.bd_achips .chip{height:32px;padding:0 12px}.bd_achips .chip.on{padding-inline-start:8px}.bd_cbw{width:40px;height:40px;display:grid;place-items:center;flex:none;border:0;background:none;border-radius:50%;position:relative;z-index:1}.bd_strike{text-decoration:line-through;color:var(--on-surface-variant)}.bd_link{display:inline-flex;align-items:center;gap:2px;color:var(--primary);font-weight:600;text-decoration:none;position:relative;z-index:1;font-size:12px;line-height:24px}.bd_link .ms{font-size:14px}.bd_link:hover{text-decoration:underline}.bd_srcs{display:flex;flex-wrap:wrap;gap:4px 12px;border-top:1px solid var(--outline-variant);padding-top:8px}.bd_flbl{margin:0 0 8px;color:var(--on-surface-variant)}.bd_wrapc{flex-wrap:wrap;overflow:visible}.bd_coihead{display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap;margin-bottom:4px}.bd_coihead .seg{max-width:100%;overflow-x:auto}.bd_kvgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(240px,100%),1fr));column-gap:16px}.bd_row3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}.bd_addrow{display:flex;gap:12px;align-items:center;margin-top:16px}.bd_addrow .tf{flex:1;min-width:0}.bd_resrow{display:flex;gap:12px;align-items:center}.bd_resrow .grow{flex:1;min-width:0}.bd_resrow .tf{width:110px;flex:none}.bd_danger{color:var(--error)}.dlg-foot .grow{flex:1}.bd_center{justify-content:center}.bd_cards{display:grid;gap:12px;margin-top:16px}.bd_main{display:flex;gap:16px;align-items:center;flex:1;min-width:0;background:none;border:0;padding:0;margin:0;font:inherit;color:inherit;text-align:start;cursor:pointer;position:relative;border-radius:8px}.bd_main .grow{flex:1;min-width:0}.bd_main:focus-visible{outline:2px solid var(--primary);outline-offset:2px}.bd_wrow{border:1px solid var(--outline-variant);border-radius:12px;padding:8px 12px 12px;display:grid;gap:16px}.bd_wrow_h{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:40px;margin-bottom:-8px}.bd_wq{margin-bottom:4px}.bd_werr{margin:0}@media(max-width:599px){.bd_row3{gap:8px}.bd_achips{margin-inline-start:56px}}`,
 view,
 summary(){if(!sync())return'';return t('bd_summary',{n:active().length,a:openActions().length})},
 home(){LD();LP();if(!sync())return{};const att=[];const ed=canE();
  M.actions.filter(overdue).slice(0,3).forEach(a=>att.push({icon:'task_alt',tone:'hi',title:a.title,sub:t('bd_att_overdue')+(a.owner?' · '+mn(a.owner):''),tag:{tone:'bad',label:t('bd_overdue')},act:'bd_actgo'}));
  if(M.configured)calendar().filter(c=>c.s==='overdue'||(c.s==='open'&&c.n&&days(c.n.due,today())<=30)).forEach(c=>att.push({icon:'event_busy',tone:c.s==='overdue'?'hi':'md',title:t('bd_fk_'+c.k),sub:c.s==='overdue'?t('bd_att_filing_late',{f:formName(c.k)}):t('bd_att_filing',{f:formName(c.k),d:fDate(c.n.due)}),tag:{tone:c.s==='overdue'?'bad':'warn',label:t(c.s==='overdue'?'bd_overdue':'bd_due_soon')},act:'bd_filingsgo'}));
  active().filter(x=>x.te&&days(x.te,today())<=60).slice(0,3).forEach(x=>att.push({icon:'event_repeat',tone:'md',title:x.n,sub:t('bd_att_term',{d:fDate(x.te)}),tag:{tone:days(x.te,today())<0?'bad':'warn',label:t(days(x.te,today())<0?'bd_term_expired':'bd_term_ending')},act:'bd_member',data:{id:x.id}}));
  if(ed)M.meetings.filter(g=>needsMinutes(g)&&days(today(),g.at)>=3).slice(0,2).forEach(g=>att.push({icon:'edit_note',tone:'ter',title:g.title+' · '+fDate(g.at),sub:t('bd_att_minutes'),tag:{tone:'info',label:t('bd_review')},act:'bd_mtg',data:{id:g.id}}));
  if(ed)M.policies.filter(policyDue).slice(0,2).forEach(p=>att.push({icon:'policy',tone:'ter',title:p.title,sub:t('bd_att_policy'),tag:{tone:'warn',label:t('bd_review')},act:'bd_policiesgo'}));
  if(ed&&M.priv){const y=yearOf();const wait=M.disc.filter(d=>d.year===y&&d.status==='sent').length;if(wait)att.push({icon:'assignment_ind',tone:'ter',title:t('bd_att_coi',{n:wait}),sub:t('mod_board'),tag:{tone:'info',label:t('bd_review')},act:'bd_coigo'})}
  const up=[...upcomingMtg().filter(g=>days(g.at,today())<=14).slice(0,2).map(g=>({date:g.at,title:g.title,sub:fTime(g.at)+(g.loc?' · '+g.loc:''),act:'bd_mtg',data:{id:g.id}})),
   ...M.actions.filter(a=>a.status==='open'&&a.due&&a.due>=today()&&days(a.due,today())<=7).slice(0,3).map(a=>({date:a.due,title:a.title,sub:t('bd_tab_actions')+(a.owner?' · '+mn(a.owner):''),act:'bd_actgo'}))];
  const oa=openActions().length;
  return{tiles:oa?[{icon:'task_alt',value:oa,label:t('bd_h_actions'),act:'bd_actgo',alert:M.actions.some(overdue)}]:[],upcoming:up,attention:att}},
 search(q){if(!sync())return[];const m=(...a)=>a.join(' ').toLowerCase().includes(q);const R=[];
  M.members.forEach(x=>{if(m(x.n))R.push({icon:'person',title:x.n,sub:t('bd_s_member')+(x.office?' · '+t('bd_of_'+x.office):''),act:'bd_member',data:{id:x.id}})});
  M.meetings.forEach(g=>{if(m(g.title,g.loc))R.push({icon:'event',title:g.title,sub:t('bd_s_meeting')+' · '+fDate(g.at),act:'bd_mtg',data:{id:g.id}})});
  M.committees.forEach(c=>{if(m(c.name))R.push({icon:'workspaces',title:c.name,sub:t('bd_s_committee'),act:'bd_com',data:{id:c.id}})});
  M.motions.filter(x=>x.rno).forEach(x=>{if(m(x.rno,x.text))R.push({icon:'bookmark',title:x.rno+' · '+x.text,sub:t('bd_s_res'),act:'bd_res',data:{id:x.id}})});
  M.policies.forEach(p=>{if(m(p.title))R.push({icon:'policy',title:p.title,sub:t('bd_s_policy'),act:'bd_policiesgo'})});
  return R.slice(0,6)},
 create(){return canE()?[{icon:'event',label:t('bd_new_meeting'),act:'bd_mtg_new'},{icon:'person_add',label:t('bd_add_member'),act:'bd_member_new'},{icon:'add_task',label:t('bd_new_action'),act:'bd_act_new'}]:[]},
 fab(){if(st.page!=='main')return null;const d=deskAct(st.tab);if(!d)return null;return{icon:d[0],label:t(d[1]),act:d[2]}},
 actions:A,
 openRecord(entity,id){closeDlg();
  if(entity==='meeting'){st.page='mtg';st.mtgId=id;go('board')}
  else if(entity==='election'){st.page='el';st.elId=id;go('board')}
  else if(entity==='policy'){st.page='main';st.tab='policies';go('board');setTimeout(()=>{if(sync())polDlg(id)},0)}
  else if(entity==='resolution'){st.page='main';st.tab='resolutions';go('board');setTimeout(()=>{if(sync())resDlg(id)},0)}
  else go('board')},
 onboarding:()=>{const ok=()=>!!sync();const y=yearOf();return[
  {id:'setup',title:t('bd_ob1'),sub:t('bd_ob1s'),done:()=>ok()?M.members.length>0:null,act:'bd_wz_setup'},
  {id:'legal',title:t('bd_ob2'),sub:t('bd_ob2s'),done:()=>ok()?M.configured:null,act:canM()?'bd_settings':'bd_filingsgo'},
  {id:'bylaws',title:t('bd_ob3'),sub:t('bd_ob3s'),done:()=>ok()?M.policies.some(p=>p.kind==='bylaws'):null,act:'bd_pol_new',data:{k:'bylaws'}},
  {id:'prep',title:t('bd_ob4'),sub:t('bd_ob4s'),done:()=>ok()?M.meetings.length>0:null,act:'bd_wz_prep'},
  {id:'run',title:t('bd_ob5'),sub:t('bd_ob5s'),done:()=>ok()?M.meetings.some(g=>!!g.min):null,act:'bd_wz_run_next'},
  {id:'coi',title:t('bd_ob6'),sub:t('bd_ob6s'),done:()=>{if(!ok())return null;const p=LP();if(!p||p.status==='error')return false;if(!p.data)return null;return M.disc.some(x=>x.year===y)},act:'bd_coigo'}]},
 onInput(e){const id=e.target.id||'';if(id.startsWith('bd_f_')){st.f[id.slice(5)]=e.target.value;return true}return false},
 onChange(e){const id=e.target.id||'';if(id.startsWith('bd_f_')){st.f[id.slice(5)]=e.target.value;if(id==='bd_f_kind'&&st.redraw&&MH.$('#bd_f_date'))st.redraw();return true}return false}
});
})();
