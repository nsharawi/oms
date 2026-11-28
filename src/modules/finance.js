/* Finance module: nonprofit fund accounting for a masjid. Chart of accounts, funds (ASC 958 net-asset classes, Zakat kept
   separate), double-entry journal, bills and reimbursements with approval, bank reconciliation, budgets and board reports.
   Real data on SQL Connect (dataconnect/connector/finance.gql). Money is integer cents. No donor identities are read. */
(function(){
const {register,t,esc,ms,deptHead,openDlg,closeDlg,head,snack,render,go,dataAttrs,kv}=MH;
const P=MH.P,L=MH.L;

/* ---------- reference lists ---------- */
const TYPES=['asset','liability','netassets','revenue','expense'];
const SUBT={asset:['bank','cash','receivable','prepaid','fixed','contra','investment','other'],liability:['payable','accrued','deferred','loan','other'],netassets:[''],revenue:[''],expense:['']};
const FUNCS=['program','mgmt','fund'];
const KINDS=['general','board','purpose','time','perpetual','zakat','fitr','sadaqah'];
const KIND_NAC={general:'without',board:'without',purpose:'with',time:'with',perpetual:'with',zakat:'with',fitr:'with',sadaqah:'with'};
const ZK=['fuqara','masakin','amilin','muallafah','riqab','gharimin','fisabilillah','ibnsabil'];
const METHODS=['check','ach','card','cash','zelle','other'];
/* IRS Form 990, Part IX (Statement of Functional Expenses) line descriptions */
const L990={'1':P('Grants to domestic organizations and governments','منح لمنظمات وجهات حكومية محلية'),'2':P('Grants and other assistance to domestic individuals','منح ومساعدات لأفراد داخل البلاد'),'3':P('Grants and assistance to foreign organizations and individuals','منح ومساعدات لمنظمات وأفراد في الخارج'),'4':P('Benefits paid to or for members','مزايا مدفوعة للأعضاء أو لصالحهم'),'5':P('Compensation of officers, directors and key employees','تعويضات المسؤولين والمديرين والموظفين الرئيسيين'),'6':P('Compensation of disqualified persons','تعويضات الأشخاص غير المؤهلين'),'7':P('Other salaries and wages','رواتب وأجور أخرى'),'8':P('Pension plan contributions','مساهمات خطط التقاعد'),'9':P('Other employee benefits','مزايا أخرى للموظفين'),'10':P('Payroll taxes','ضرائب الرواتب'),'11a':P('Fees: management','أتعاب: الإدارة'),'11b':P('Fees: legal','أتعاب: قانونية'),'11c':P('Fees: accounting','أتعاب: محاسبية'),'11d':P('Fees: lobbying','أتعاب: كسب التأييد'),'11e':P('Fees: professional fundraising','أتعاب: جمع تبرعات احترافي'),'11f':P('Fees: investment management','أتعاب: إدارة الاستثمار'),'11g':P('Fees: other services','أتعاب: خدمات أخرى'),'12':P('Advertising and promotion','الإعلان والترويج'),'13':P('Office expenses','مصروفات مكتبية'),'14':P('Information technology','تقنية المعلومات'),'15':P('Royalties','حقوق الامتياز'),'16':P('Occupancy','الإشغال (المبنى والمرافق)'),'17':P('Travel','السفر'),'18':P('Travel or entertainment for public officials','سفر أو ضيافة لمسؤولين حكوميين'),'19':P('Conferences, conventions and meetings','المؤتمرات والاجتماعات'),'20':P('Interest','الفوائد والرسوم التمويلية'),'21':P('Payments to affiliates','مدفوعات لجهات تابعة'),'22':P('Depreciation and amortization','الإهلاك والاستهلاك'),'23':P('Insurance','التأمين'),'24':P('Other expenses','مصروفات أخرى')};
const L990K=Object.keys(L990);

/* ---------- state ---------- */
/* st.last remembers the last bank account, payment method and fund chosen in this session (per organization). */
const fresh0=()=>({tab:'overview',page:'main',chip:{txn:'all',bill:'submitted',set:'accounts',bud:'',rep:'sofp'},q:'',f:{},err:{},jl:[],ctx:{},reconId:null,rchip:'all',fy:null,thru:null,rfund:'',csv:null,last:{bank:'',method:'',fund:''}});
const st=MH.state.finance=fresh0();
MH.onOrgChange(()=>{Object.assign(st,fresh0());cache=null;BF.length=0});
const canE=()=>MH.can('finance','edit'),canM=()=>MH.can('finance','manage');
const LD=()=>MH.loader('finance.data',()=>MH.db.q('FiData',{}));
let cache=null,M=null;

/* ---------- money and dates ---------- */
const nf=new Intl.NumberFormat('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const fm=c=>(c<0?'−':'')+'$'+nf.format(Math.abs(c||0)/100);
const fr=c=>c<0?'($'+nf.format(-c/100)+')':'$'+nf.format((c||0)/100);
const inAmt=c=>c==null||c===''?'':(c/100).toFixed(2);
function cents(s,neg){s=String(s??'').replace(/[$,\s]/g,'');if(!s)return NaN;if(!(neg?/^-?\d+(\.\d{1,2})?$/:/^\d+(\.\d{1,2})?$/).test(s))return NaN;const v=Math.round(parseFloat(s)*100);return v}
const pad=n=>String(n).padStart(2,'0');
const isoD=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const today=()=>isoD(new Date());
const pD=s=>{const m=/^(\d{4})-(\d\d)-(\d\d)/.exec(s||'');return m?new Date(+m[1],m[2]-1,+m[3]):null};
const fD=s=>{const d=pD(s);return d?new Intl.DateTimeFormat(MH.lang==='ar'?'ar-u-nu-latn':'en-US',{month:'short',day:'numeric',year:'numeric'}).format(d):''};
const monName=(m,long)=>new Intl.DateTimeFormat(MH.lang==='ar'?'ar-u-nu-latn':'en-US',{month:long?'long':'short'}).format(new Date(2026,m,1));
const addDays=(s,n)=>{const d=pD(s);d.setDate(d.getDate()+n);return isoD(d)};
const dayDiff=(a,b)=>Math.round((pD(a)-pD(b))/864e5);
const fyStartM=()=>((M&&M.cfg&&M.cfg.fyStartMonth)||1)-1;
const fyOf=s=>{const d=pD(s);return d.getMonth()>=fyStartM()?d.getFullYear():d.getFullYear()-1};
const fyRange=y=>{const m=fyStartM();const s=new Date(y,m,1),e=new Date(y+1,m,0);return[isoD(s),isoD(e)]};
const fyLabel=y=>fyStartM()===0?t('fi_fy',{y}):t('fi_fy',{y:`${y}–${String(y+1).slice(2)}`});
const fyMonth=(y,i)=>{const m=fyStartM()+i;return new Date(y+Math.floor(m/12),m%12,1)};
const monthEnd=(y,i)=>{const d=fyMonth(y,i);return isoD(new Date(d.getFullYear(),d.getMonth()+1,0))};

/* ---------- data model ---------- */
const EMPTY={cfg:null,accts:[],funds:[],js:[],lines:[],bills:[],recons:[],budgets:[],blines:[],A:{},F:{},J:{},PL:[]};
function sync(){const l=LD();if(!l.data){M=cache?cache.m:null;return M}
 if(cache&&cache.d===l.data){M=cache.m;return M}
 const d=l.data,m={...EMPTY};
 m.cfg=d.fiConfigs[0]||null;
 m.accts=d.fiAccounts.map(a=>({id:a.id,code:a.code,name:a.name,type:a.acctType,sub:a.subtype||'',fn:a.functional||'',l9:a.irs990Line||'',last4:a.last4||'',active:a.active}));
 m.funds=d.fiFunds.map(f=>({id:f.id,name:f.name,kind:f.kind,nac:f.netAssetClass,desc:f.description||'',active:f.active}));
 m.A={};m.accts.forEach(a=>m.A[a.id]=a);m.F={};m.funds.forEach(f=>m.F[f.id]=f);
 m.js=d.fiJournals.map(j=>({id:j.id,date:j.txnDate,memo:j.memo||'',src:j.source,status:j.status,payee:j.payee||'',method:j.method||'',checkNo:j.checkNo||'',dt:j.debitTotal,ct:j.creditTotal,rev:j.reverses?j.reverses.id:null,revBy:j.reversedBy?j.reversedBy.id:null,by:j.createdBy,lines:[]}));
 m.J={};m.js.forEach(j=>m.J[j.id]=j);
 m.lines=d.fiLines.map(x=>({id:x.id,j:x.journal.id,a:x.account.id,f:x.fund.id,d:x.debit,c:x.credit,fn:x.functional||'',zk:x.zakatCat||'',memo:x.memo||'',posted:x.posted,date:x.txnDate,rec:x.recon?x.recon.id:null}));
 m.lines.forEach(x=>{const j=m.J[x.j];if(j)j.lines.push(x)});
 m.PL=m.lines.filter(x=>x.posted&&x.date&&m.A[x.a]&&m.F[x.f]);
 m.bills=d.fiBills.map(b=>({id:b.id,kind:b.kind,status:b.status,payee:b.payee,ref:b.ref||'',date:b.billDate,due:b.dueDate||'',amt:b.amount,memo:b.memo||'',a:b.expenseAccount.id,f:b.fund.id,fn:b.functional,zk:b.zakatCat||'',receipt:b.hasReceipt,by:b.submittedBy,byEmail:b.submittedEmail||'',apEmail:b.approvedEmail||'',apAt:b.approvedAt,reason:b.rejectReason||'',entry:b.entry?b.entry.id:null,paidOn:b.paidOn||'',method:b.method||'',checkNo:b.checkNo||'',bank:b.bankAccount?b.bankAccount.id:null,payEntry:b.payEntry?b.payEntry.id:null}));
 m.recons=d.fiRecons.map(r=>({id:r.id,a:r.account.id,date:r.statementDate,begin:r.beginBalance,stmt:r.statementBalance,cd:r.clearedDebits,cc:r.clearedCredits,status:r.status,at:r.finishedAt}));
 m.budgets=d.fiBudgets.map(b=>({id:b.id,name:b.name,fy:b.fiscalYear,status:b.status}));
 m.blines=d.fiBudgetLines.map(b=>({id:b.id,b:b.budget.id,a:b.account.id,f:b.fund.id,annual:b.annual,months:b.months||[]}));
 cache={d:l.data,m};M=m;return m}

const acct=id=>M.A[id]||{name:'?',code:'',type:'',sub:'',fn:'',l9:''};
const fund=id=>M.F[id]||{name:'?',kind:'general',nac:'without'};
const aName=id=>{const a=acct(id);return(a.code?a.code+' · ':'')+a.name};
const isBank=a=>a&&(a.sub==='bank'||a.sub==='cash');
const banks=(all)=>M.accts.filter(a=>isBank(a)&&a.type==='asset'&&(all||a.active));
const debitNormal=a=>a.type==='asset'||a.type==='expense';
const lineAmt=(x,a)=>debitNormal(a||acct(x.a))?x.d-x.c:x.c-x.d;
function bal(id,o={}){let s=0;const a=acct(id);for(const x of M.PL){if(x.a!==id)continue;if(o.to&&x.date>o.to)continue;if(o.from&&x.date<o.from)continue;if(o.fund&&x.f!==o.fund)continue;s+=lineAmt(x,a)}return s}
const fundBal=(fid,to)=>M.PL.reduce((s,x)=>{if(x.f!==fid||(to&&x.date>to))return s;const a=acct(x.a);return['netassets','revenue','expense'].includes(a.type)?s+x.c-x.d:s},0);
const isZakatFund=f=>f&&(f.kind==='zakat'||f.kind==='fitr');
const pendingBills=()=>M.bills.filter(b=>b.status==='submitted');
const unpaidBills=()=>M.bills.filter(b=>b.status==='approved');
/* bills this person may approve now: the server enforces the same rules (two-person approval at or above the threshold, closed periods) */
const canApprove=b=>b.status==='submitted'&&(b.amt>=(M.cfg?M.cfg.approvalThreshold:0)?canM()&&b.by!==meUid():canE())&&!(M.cfg&&M.cfg.lockedThrough&&b.date<=M.cfg.lockedThrough);
const approvable=()=>pendingBills().filter(canApprove);
const overdue=b=>b.status==='approved'&&b.due&&b.due<today();
const drafts=()=>M.js.filter(j=>j.status==='draft');
const cashTotal=()=>banks(true).reduce((s,a)=>s+bal(a.id),0);
const zakatAvail=()=>M.funds.filter(isZakatFund).reduce((s,f)=>s+fundBal(f.id),0);
const openRecon=aid=>M.recons.find(r=>r.a===aid&&r.status==='open');
const lastRecon=aid=>M.recons.filter(r=>r.a===aid&&r.status==='done').sort((a,b)=>b.date.localeCompare(a.date))[0];
const needsApproval=b=>b.amt>=(M.cfg?M.cfg.approvalThreshold:0);
const meUid=()=>MH.user&&MH.user.uid;
const jTotal=j=>Math.max(j.dt,j.ct);
const jTitle=j=>j.payee||j.memo||t('fi_src_'+j.src);

/* ---------- small UI helpers ---------- */
const E=x=>esc(L(x));
const H1=x=>`<span role="heading" aria-level="1">${x}</span>`;
const help=e=>e?`<span class="help">${esc(e)}</span>`:'';
const errOf=k=>st.err[k]||'';
const tf=(k,lbl,o={})=>`<label class="tf ${errOf(k)?'err':''}"><input id="fi_f_${k}" type="${o.type||'text'}" value="${esc(st.f[k]??'')}" ${o.a||''}><span class="lbl">${esc(lbl)}</span>${help(errOf(k)||o.help)}</label>`;
const ta=(k,lbl,o={})=>`<label class="tf ${errOf(k)?'err':''}"><textarea id="fi_f_${k}" ${o.a||''}>${esc(st.f[k]??'')}</textarea><span class="lbl">${esc(lbl)}</span>${help(errOf(k)||o.help)}</label>`;
const optHtml=(opts,cur)=>opts.map(o=>o.group?`<optgroup label="${esc(o.group)}">${optHtml(o.items,cur)}</optgroup>`:`<option value="${esc(o[0])}" ${String(cur??'')===String(o[0])?'selected':''}>${esc(o[1])}</option>`).join('');
const sel=(k,lbl,opts,o={})=>`<label class="tf ${errOf(k)?'err':''}"><select id="fi_f_${k}" ${o.a||''}>${optHtml(opts,st.f[k])}</select><span class="lbl">${esc(lbl)}</span>${ms('arrow_drop_down','trail')}${help(errOf(k)||o.help)}</label>`;
const amtF=(k,lbl,o={})=>tf(k,lbl,{...o,a:`inputmode="decimal" placeholder="0.00" autocomplete="off" ${o.a||''}`});
const foot=(primary,act,data={},extra='')=>`<div class="dlg-foot">${extra}<button class="btn text st" data-act="closeDlg">${t('fi_cancel')}</button><button class="btn filled st" data-act="${act}" ${dataAttrs(data)}>${esc(primary)}</button></div>`;
const BTN=(act,ic,lk,data,cls='filled')=>`<button class="btn ${cls} has-icon st" data-act="${act}" ${dataAttrs(data||{})}>${ms(ic)}${t(lk)}</button>`;
const CHIPS=(cur,keys,act,lbl)=>`<div class="chips fi_chips" role="group">${keys.map(k=>`<button class="chip st ${cur===k?'on':''}" data-act="${act}" data-v="${k}" aria-pressed="${cur===k}">${cur===k?ms('check'):''}${esc(lbl(k))}</button>`).join('')}</div>`;
const MINI=a=>`<div class="mini-stats fi_mini">${a.map(([v,l])=>`<div><b class="num">${v}</b><span>${esc(l)}</span></div>`).join('')}</div>`;
const EV=(icon,tk,sk,btn='')=>MH.emptyView(icon,t(tk),sk?t(sk):'',btn?`<div style="margin-top:12px">${btn}</div>`:'');
const tag=(tone,txt,ic)=>`<span class="tag ${tone}">${ic?ms(ic):''}${esc(txt)}</span>`;
const nacTag=f=>f.kind==='board'?tag('info',t('fi_nac_board')):tag(f.nac==='with'?'warn':'neutral',t('fi_nac_'+f.nac));
const acctOpts=(filter,blank)=>{const g=[];if(blank)g.push(['',blank]);for(const ty of TYPES){const items=M.accts.filter(a=>a.type===ty&&(a.active||a.id===st.f._keepA)&&(!filter||filter(a))).map(a=>[a.id,aName(a.id)]);if(items.length)g.push({group:t('fi_type_'+ty),items})}return g};
const fundOpts=blank=>[...(blank?[['',blank]]:[]),...M.funds.filter(f=>f.active).map(f=>[f.id,f.name])];
const bankOpts=blank=>[...(blank?[['',blank]]:[]),...banks().map(a=>[a.id,a.name+(a.last4?' ••'+a.last4:'')])];
const defFund=()=>{const g=M.funds.find(f=>f.active&&f.kind==='general')||M.funds.find(f=>f.active);return g?g.id:''};
const byCode=c=>{const a=M.accts.find(x=>x.code===c&&x.active);return a?a.id:''};
const incomeFor=fid=>{const k=fund(fid).kind;return byCode({zakat:'4020',fitr:'4030',purpose:'4050',perpetual:'4060'}[k]||'4000')};
const srcIcon={manual:'edit_note',deposit:'savings',expense:'payments',opening:'flag',transfer:'swap_horiz',bill:'receipt_long',payment:'outbound',reversal:'undo'};
async function run(fn,btn){if(btn){btn.disabled=true;btn.setAttribute('aria-busy','true')}try{return await fn()}finally{if(btn&&btn.isConnected){btn.disabled=false;btn.removeAttribute('aria-busy')}}}
const reload=()=>{MH.invalidate('finance.');render()};
/* after a write: reload in the background and keep the current data on screen until the new data arrives */
const fresh=()=>MH.refresh('finance.');
const busyData=()=>{const l=LD();return l.status!=='ready'||!!l.refreshing};
/* remembered choices (session only) */
const lastBank=()=>{const b=banks();return(b.find(a=>a.id===st.last.bank)||b[0]||{}).id||''};
const lastMethod=()=>st.last.method||'check';
/* Zakat funds are never offered as the remembered default: spending Zakat must always be a deliberate choice. */
const lastFund=()=>{const f=M.F[st.last.fund];return f&&f.active&&!isZakatFund(f)?f.id:defFund()};
const remember=o=>{for(const k in o)if(o[k])st.last[k]=o[k]};
/* Run an action once fresh data has loaded (deep links from Home, search and notifications). */
function whenReady(fn,tries=60){const l=LD();if(l.status==='ready'&&!l.refreshing&&sync())return fn();if(l.status==='error')return snack(l.error.message,'error');if(tries>0)setTimeout(()=>whenReady(fn,tries-1),150)}

/* ---------- main view ---------- */
const TABS=['overview','txns','bills','banking','budgets','reports','setup'];
const DESK={txns:['edit_note','fi_new_je','fi_je',1],bills:['receipt_long','fi_new_bill','fi_bill_new',1],budgets:['add','fi_new_budget','fi_bud_new',1]};
const deskAct=k=>{const d=DESK[k];return d&&(!d[3]||canE())&&M&&M.cfg?d:null};
function view(){const l=LD();const H=x=>deptHead(H1(t('mod_finance')),'go','departments',x||'');
 if(l.status==='error'&&!l.data)return'<div class="fi_root">'+H()+MH.errorView(l.error,'fi_retry')+'</div>';
 if(!l.data&&!cache)return'<div class="fi_root">'+H()+MH.loadingView()+'</div>';
 sync();
 if(!M.cfg){const ob=canM()?MH.onboardingCard('finance'):'';return'<div class="fi_root">'+H()+EV('account_balance','fi_e_setup',canM()?'fi_e_setup_s':'fi_e_setup_ask',canM()&&!ob?BTN('fi_setup','rocket_launch','fi_setup_btn'):'')+(ob?`<div class="fi_ob">${ob}</div>`:'')+'</div>'}
 if(st.page==='recon'){const r=M.recons.find(x=>x.id===st.reconId);if(r)return'<div class="fi_root">'+reconPage(r)+'</div>';if(busyData())return'<div class="fi_root">'+H()+MH.loadingView()+'</div>';st.page='main'}
 if(!TABS.includes(st.tab))st.tab='overview';
 const d=deskAct(st.tab);const btn=d?`<button class="btn filled has-icon st desk-only" data-act="${d[2]}">${ms(d[0])}${t(d[1])}</button>`:'';
 const cnt={overview:'',txns:drafts().length||'',bills:pendingBills().length||'',banking:'',budgets:'',reports:'',setup:''};
 return'<div class="fi_root">'+H(btn)+
  `<div class="tabs section" role="tablist">${TABS.map(k=>`<button class="tab st ${st.tab===k?'on':''}" role="tab" aria-selected="${st.tab===k}" data-act="fi_tab" data-v="${k}">${t('fi_tab_'+k)}${cnt[k]!==''?`<span class="count num">${cnt[k]}</span>`:''}</button>`).join('')}</div>`+
  ({overview:overviewTab,txns:txnsTab,bills:billsTab,banking:bankingTab,budgets:budgetsTab,reports:reportsTab,setup:setupTab}[st.tab])()+'</div>'}

/* ---------- overview ---------- */
function overviewTab(){
 if(!M.accts.length)return EV('list_alt','fi_e_coa',canM()?'fi_e_coa_s':'fi_e_coa_ask',canM()?BTN('fi_template','auto_awesome','fi_use_template'):'');
 const pb=pendingBills(),ub=unpaidBills();
 const quick=canE()?`<div class="btn-row fi_quick">${BTN('fi_dep','savings','fi_rec_dep',null,'tonal')}${BTN('fi_exp','payments','fi_rec_exp',null,'tonal')}${BTN('fi_bill_new','receipt_long','fi_new_bill',null,'tonal')}${BTN('fi_je','edit_note','fi_new_je',null,'tonal')}</div>`:'';
 const bk=banks(true);
 const bankList=bk.length?`<div class="list">${bk.map(a=>{const lr=lastRecon(a.id),orr=openRecon(a.id);return`<button class="li st" data-act="fi_tab" data-v="banking"><span class="lead sq pri">${ms(a.sub==='cash'?'payments':'account_balance')}</span><span class="grow"><div class="t-body-l">${esc(a.name)}${a.last4?` <span class="muted num">••${esc(a.last4)}</span>`:''}</div><div class="t-body-m muted">${orr?t('fi_recon_inprog'):lr?t('fi_recon_last',{d:fD(lr.date)}):t('fi_recon_never')}</div></span><span class="t-title-s num">${fm(bal(a.id))}</span></button>`}).join('')}</div>`:`<div class="empty">${t('fi_no_banks')}</div>`;
 const fundCards=`<div class="fi_grid">${M.funds.filter(f=>f.active).map(f=>`<div class="fi_card"><div class="fi_ctop"><span class="lead sq ${isZakatFund(f)?'ter':'lo'}">${ms(isZakatFund(f)?'volunteer_activism':f.kind==='perpetual'?'account_balance':f.kind==='board'?'shield':'savings')}</span><span class="grow"><div class="t-title-s">${esc(f.name)}</div><div class="fi_tags">${nacTag(f)}</div></span></div><div class="t-title-l num">${fm(fundBal(f.id))}</div></div>`).join('')}</div>`;
 const att=[];
 pb.forEach(b=>att.push({icon:'approval',tone:'ter',title:b.payee,sub:t('fi_att_approve')+' · '+fm(b.amt),act:'fi_bill',data:{id:b.id}}));
 ub.filter(overdue).forEach(b=>att.push({icon:'event_busy',tone:'hi',title:b.payee,sub:t('fi_att_overdue',{d:fD(b.due)})+' · '+fm(b.amt),act:'fi_bill',data:{id:b.id}}));
 drafts().slice(0,3).forEach(j=>att.push({icon:'edit_note',tone:'md',title:jTitle(j),sub:t('fi_att_draft')+' · '+fD(j.date),act:'fi_jview',data:{id:j.id}}));
 return(canE()?MH.onboardingCard('finance'):'')+MINI([[fm(cashTotal()),t('fi_k_cash')],[pb.length,t('fi_k_approve')],[fm(ub.reduce((s,b)=>s+b.amt,0)),t('fi_k_unpaid')],[fm(zakatAvail()),t('fi_k_zakat')]])+quick+
  `<section class="section"><div class="section-h"><h2 class="t-title-m">${t('fi_h_banks')}</h2></div>${bankList}</section>`+
  `<section class="section"><div class="section-h"><h2 class="t-title-m">${t('fi_h_funds')}</h2></div>${fundCards}</section>`+
  `<section class="section"><div class="section-h"><h2 class="t-title-m">${t('fi_h_att')}</h2></div><div class="list">${att.map(MH.listItem).join('')||`<div class="empty">${t('fi_all_clear')}</div>`}</div></section>`}

/* ---------- transactions ---------- */
const TXF={all:()=>true,draft:j=>j.status==='draft',deposit:j=>j.src==='deposit',expense:j=>j.src==='expense',bills:j=>j.src==='bill'||j.src==='payment',journal:j=>['manual','opening','transfer'].includes(j.src),reversal:j=>j.src==='reversal'||!!j.revBy};
function txnsTab(){if(!M.accts.length)return overviewTab();
 if(!M.js.length)return EV('receipt','fi_e_txns','fi_e_txns_s',canE()?`<div class="btn-row" style="justify-content:center">${BTN('fi_dep','savings','fi_rec_dep',null,'tonal')}${BTN('fi_exp','payments','fi_rec_exp',null,'tonal')}</div>`:'');
 return`<div class="fi_bar"><label class="tf tf-sm fi_search"><input id="fi_q" type="search" value="${esc(st.q)}" placeholder="${esc(t('fi_search_txn'))}" aria-label="${esc(t('fi_search_txn'))}"><span class="trail">${ms('search')}</span></label></div>
 ${CHIPS(st.chip.txn,Object.keys(TXF),'fi_chip_txn',k=>t('fi_tc_'+k))}<div class="list" id="fi_txlist" style="margin-top:12px">${txList()}</div>`}
function txList(){const q=st.q.trim().toLowerCase();const list=M.js.filter(TXF[st.chip.txn]||TXF.all).filter(j=>!q||[j.payee,j.memo,j.checkNo,inAmt(jTotal(j)),fm(jTotal(j)),...j.lines.map(x=>acct(x.a).name)].join(' ').toLowerCase().includes(q));
 if(!list.length)return`<div class="empty">${t('fi_no_match')}</div>`;
 return list.slice(0,300).map(j=>{const st2=j.status==='draft'?tag('warn',t('fi_draft')):j.revBy?tag('neutral',t('fi_reversed')):'';
  const funds=[...new Set(j.lines.map(x=>fund(x.f).name))].join(', ');
  return`<button class="li st" data-act="fi_jview" data-id="${j.id}"><span class="lead sq ${j.status==='draft'?'md':'lo'}">${ms(srcIcon[j.src]||'receipt')}</span><span class="grow"><div class="t-body-l">${esc(jTitle(j))}</div><div class="t-body-m muted">${esc(fD(j.date)+' · '+t('fi_src_'+j.src)+(funds?' · '+funds:''))}</div></span>${st2}<span class="t-title-s num fi_amt">${fm(jTotal(j))}</span></button>`}).join('')}

function jView(id){const j=M.J[id];if(!j)return;const lines=j.lines;
 const rows=lines.map(x=>{const a=acct(x.a);const extra=[a.type==='expense'&&x.fn?t('fi_fn_'+x.fn):'',x.zk?t('fi_zk_'+x.zk):'',x.rec?t('fi_cleared'):''].filter(Boolean).join(' · ');
  return`<tr><td><div>${esc(aName(x.a))}</div><div class="t-body-s muted">${esc(fund(x.f).name)}${extra?' · '+esc(extra):''}</div></td><td class="r num">${x.d?fm(x.d):''}</td><td class="r num">${x.c?fm(x.c):''}</td></tr>`}).join('');
 const ed=canE(),mg=canM();let acts='';
 if(j.status==='draft'){if(mg)acts+=`<button class="btn text st" data-act="fi_jdel" data-id="${j.id}">${t('fi_discard')}</button>`;if(ed&&j.src!=='reversal')acts+=`<button class="btn tonal st" data-act="fi_jedit" data-id="${j.id}">${t('fi_edit')}</button>`;if(ed&&(j.src!=='reversal'||mg))acts+=`<button class="btn filled st" data-act="fi_jpost" data-id="${j.id}">${t('fi_post')}</button>`}
 else if(!j.revBy&&mg&&!['bill','payment','reversal'].includes(j.src))acts+=`<button class="btn tonal has-icon st" data-act="fi_jrev" data-id="${j.id}">${ms('undo')}${t('fi_reverse')}</button>`;
 const note=j.status==='posted'&&['bill','payment'].includes(j.src)&&!j.revBy?`<p class="t-body-s muted">${t('fi_bill_entry_note')}</p>`:'';
 const revNote=j.revBy&&M.J[j.revBy]?`<button class="btn text has-icon st" data-act="fi_jview" data-id="${j.revBy}">${ms('undo')}${esc(t('fi_reversed_on',{d:fD(M.J[j.revBy].date)}))}</button>`:'';
 const revOf=j.rev&&M.J[j.rev]?`<button class="btn text has-icon st" data-act="fi_jview" data-id="${j.rev}">${ms('link')}${t('fi_see_original')}</button>`:'';
 const bal=j.dt===j.ct&&j.dt>0;
 openDlg(head(esc(jTitle(j)))+`<div class="dlg-body"><div class="fi_tags" style="margin-bottom:8px">${tag(j.status==='draft'?'warn':'ok',t(j.status==='draft'?'fi_draft':'fi_posted'))}${tag('neutral',t('fi_src_'+j.src))}${j.status==='draft'&&!bal?tag('bad',t('fi_unbalanced')):''}</div>
  ${kv('event',t('fi_date'),esc(fD(j.date)))}${j.payee?kv('person',t('fi_payee'),esc(j.payee)):''}${j.method?kv('payments',t('fi_method'),esc(t('fi_m_'+j.method)+(j.checkNo?' · '+t('fi_check_no')+' '+j.checkNo:''))):''}${j.memo?kv('notes',t('fi_memo'),esc(j.memo)):''}
  <div class="fi_scroll"><table class="fi_tbl"><thead><tr><th>${t('fi_account')}</th><th class="r">${t('fi_debit')}</th><th class="r">${t('fi_credit')}</th></tr></thead><tbody>${rows||`<tr><td colspan="3" class="muted">${t('fi_no_lines')}</td></tr>`}</tbody><tfoot><tr><td>${t('fi_total')}</td><td class="r num">${fm(j.dt)}</td><td class="r num">${fm(j.ct)}</td></tr></tfoot></table></div>${note}<div class="btn-row">${revNote}${revOf}</div>${filesCard('entry',j.id,t('fi_docs_entry'))}${wfSlot({module:'finance',entity:'entry',entityId:j.id,entityLabel:jTitle(j)+' · '+fm(jTotal(j))})}</div>
  <div class="dlg-foot">${acts||`<button class="btn filled st" data-act="closeDlg">${t('fi_close')}</button>`}</div>`)}

/* ---------- journal composer (manual entries, also used to edit drafts) ---------- */
const blankLine=()=>({a:'',f:defFund(),d:'',c:'',fn:'',zk:''});
function jeOpen(id){const j=id?M.J[id]:null;st.err={};st.ctx={kind:'je',id:j?j.id:null};
 st.f={date:j?j.date:today(),memo:j?j.memo:'',src:j?j.src:'manual'};
 st.jl=j&&j.lines.length?j.lines.map(x=>({a:x.a,f:x.f,d:x.d?inAmt(x.d):'',c:x.c?inAmt(x.c):'',fn:x.fn,zk:x.zk})):[blankLine(),blankLine()];jeDlg()}
const lineTotals=()=>{let d=0,c=0;for(const l of st.jl){const dv=cents(l.d),cv=cents(l.c);if(dv>0)d+=dv;if(cv>0)c+=cv}return{d,c}};
function totalsHtml(){const{d,c}=lineTotals();const diff=d-c;return`<div class="fi_tot"><span>${t('fi_debits')} <b class="num">${fm(d)}</b></span><span>${t('fi_credits')} <b class="num">${fm(c)}</b></span>${diff===0&&d>0?tag('ok',t('fi_balanced'),'check_circle'):tag('bad',t('fi_off_by',{a:fm(Math.abs(diff))}))}</div>`}
function jlRow(l,i){const a=M.A[l.a];const f=M.F[l.f];const isExp=a&&a.type==='expense';const zk=isExp&&isZakatFund(f);const e=st.err['l'+i]||'';
 return`<div class="fi_jl ${e?'err':''}" data-i="${i}">
  <label class="tf tf-sm fi_ja"><select id="fi_l_${i}_a" aria-label="${t('fi_account')}">${optHtml(acctOpts(null,t('fi_pick_account')),l.a)}</select>${ms('arrow_drop_down','trail')}</label>
  <label class="tf tf-sm fi_jf"><select id="fi_l_${i}_f" aria-label="${t('fi_fund')}">${optHtml(fundOpts(),l.f)}</select>${ms('arrow_drop_down','trail')}</label>
  <label class="tf tf-sm fi_jd"><input id="fi_l_${i}_d" inputmode="decimal" placeholder="${t('fi_debit')}" aria-label="${t('fi_debit')}" value="${esc(l.d)}"></label>
  <label class="tf tf-sm fi_jc"><input id="fi_l_${i}_c" inputmode="decimal" placeholder="${t('fi_credit')}" aria-label="${t('fi_credit')}" value="${esc(l.c)}"></label>
  <button class="icon-btn st fi_jx" data-act="fi_jl_del" data-i="${i}" aria-label="${t('fi_remove_line')}" title="${t('fi_remove_line')}">${ms('delete')}</button>
  ${isExp?`<label class="tf tf-sm fi_jfn"><select id="fi_l_${i}_fn" aria-label="${t('fi_functional')}">${optHtml(FUNCS.map(k=>[k,t('fi_fn_'+k)]),l.fn||a.fn||'mgmt')}</select>${ms('arrow_drop_down','trail')}</label>`:''}
  ${zk?`<label class="tf tf-sm fi_jzk"><select id="fi_l_${i}_zk" aria-label="${t('fi_zakat_cat')}">${optHtml([['',t('fi_pick_zk')],...ZK.map(k=>[k,t('fi_zk_'+k)])],l.zk)}</select>${ms('arrow_drop_down','trail')}</label>`:''}
  ${e?`<div class="help fi_jerr">${esc(e)}</div>`:''}</div>`}
function jeDlg(){const isEdit=!!st.ctx.id;
 openDlg(head(t(isEdit?'fi_edit_draft':'fi_new_je'))+`<div class="dlg-body"><div class="form" style="padding-top:8px">
  <div class="row2">${tf('date',t('fi_date'),{type:'date'})}${sel('src',t('fi_entry_type'),['manual','opening','transfer'].map(k=>[k,t('fi_src_'+k)]))}</div>
  ${tf('memo',t('fi_memo'),{help:t('fi_memo_help'),a:'data-autofocus'})}
  <div class="t-label-l">${t('fi_lines')}</div><div id="fi_jls">${st.jl.map(jlRow).join('')}</div>
  <div><button class="btn text has-icon st" data-act="fi_jl_add">${ms('add')}${t('fi_add_line')}</button></div>
  <div id="fi_tot">${totalsHtml()}</div>${st.err._?`<div class="si-err" role="alert">${ms('error')}<span>${esc(st.err._)}</span></div>`:''}
 </div></div><div class="dlg-foot"><button class="btn text st" data-act="closeDlg">${t('fi_cancel')}</button><button class="btn tonal st" data-act="fi_je_save" data-post="0">${t('fi_save_draft')}</button><button class="btn filled st" data-act="fi_je_save" data-post="1">${t('fi_post')}</button></div>`)}
function validLines(lines,needBal){const err={};const out=[];
 lines.forEach((l,i)=>{const d=l.d===''?0:cents(l.d),c=l.c===''?0:cents(l.c);const a=M.A[l.a],f=M.F[l.f];
  if(!a&&!d&&!c&&lines.length>2)return;
  if(!a){err['l'+i]=t('fi_e_line_acct');return}
  if(!f){err['l'+i]=t('fi_e_line_fund');return}
  if(isNaN(d)||isNaN(c)||(d>0)===(c>0)){err['l'+i]=t('fi_e_line_amt');return}
  if(d>1e9||c>1e9){err['l'+i]=t('fi_e_big');return}
  const fn=a.type==='expense'?(l.fn||a.fn||'mgmt'):'';const zk=a.type==='expense'&&isZakatFund(f)?l.zk:'';
  if(a.type==='expense'&&isZakatFund(f)&&!zk){err['l'+i]=t('fi_e_line_zk');return}
  out.push({accountId:a.id,fundId:f.id,debit:d,credit:c,functional:fn,zakatCat:zk||''})});
 if(!Object.keys(err).length){if(out.length<2)err._=t('fi_e_two_lines');else if(needBal){const d=out.reduce((s,x)=>s+x.debit,0),c=out.reduce((s,x)=>s+x.credit,0);if(d!==c)err._=t('fi_e_unbal',{a:fm(Math.abs(d-c))})}}
 return{err,out}}
const lockedThrough=()=>M.cfg&&M.cfg.lockedThrough;
const dateErr=(s,canPast=true)=>{if(!pD(s))return t('fi_e_date');if(lockedThrough()&&s<=lockedThrough())return t('fi_e_locked',{d:fD(lockedThrough())});if(!canPast&&s<today())return t('fi_e_past');return''};
/* Create a draft, add its lines and (optionally) post it. A failure part-way leaves a draft the user can fix:
   the error carries draftId so the caller can say so. */
async function writeJournal(hdr,lines,post,editId){let id=editId||null;
 try{
  if(id){await MH.db.m('FiUpdateEntry',{id,txnDate:hdr.txnDate,memo:hdr.memo||null,payee:hdr.payee||null,method:hdr.method||'',checkNo:hdr.checkNo||''});
   for(const x of M.J[id].lines)await MH.db.m('FiRemoveLine',{id:x.id,journalId:id,debit:x.d,credit:x.c})}
  else if(hdr.reversesId){const r=await MH.db.m('FiCreateReversalDraft',{reversesId:hdr.reversesId,txnDate:hdr.txnDate,memo:hdr.memo||null});id=r.fiJournal_insert.id}
  else{const r=await MH.db.m('FiCreateEntry',{txnDate:hdr.txnDate,memo:hdr.memo||null,source:hdr.source,payee:hdr.payee||null,method:hdr.method||'',checkNo:hdr.checkNo||''});id=r.fiJournal_insert.id}
  for(const x of lines)await MH.db.m('FiAddLine',{journalId:id,...x,memo:null});
  if(post){if(hdr.reversesId)await MH.db.m('FiPostReversal',{id,txnDate:hdr.txnDate,reversesId:hdr.reversesId});else await MH.db.m('FiPostEntry',{id,txnDate:hdr.txnDate})}
  return id}
 catch(e){e.draftId=id;throw e}}
/* Save from a dialog: closes only the dialog the save started from (same rule as close:'own'). */
async function saveJournal(hdr,lines,post,btn,ok){const g=MH.dlgGen();const own=()=>{if(MH.dlgIsOpen()&&MH.dlgGen()===g)closeDlg()};
 return run(async()=>{try{const id=await writeJournal(hdr,lines,post,st.ctx.id||null);fresh();own();snack(ok||t(post?'fi_posted_ok':'fi_draft_ok'));render();return id}
 catch(e){fresh();if(e.draftId){own();snack(t('fi_left_draft',{m:e.message}),'warning')}else snack(e.message,'error');render();return null}},btn)}

/* ---------- deposit and expense (friendly forms that build balanced entries) ---------- */
function depOpen(){st.err={};st.ctx={kind:'dep'};st.f={date:today(),bank:lastBank(),method:lastMethod(),memo:''};const f=lastFund();st.jl=[{f,a:incomeFor(f),amt:''}];depDlg()}
function splitTotal(){return st.jl.reduce((s,l)=>{const v=cents(l.amt);return s+(v>0?v:0)},0)}
function depDlg(){const rows=st.jl.map((l,i)=>`<div class="fi_sp ${st.err['l'+i]?'err':''}"><label class="tf tf-sm"><select id="fi_s_${i}_f" aria-label="${t('fi_fund')}">${optHtml(fundOpts(),l.f)}</select>${ms('arrow_drop_down','trail')}</label>
  <label class="tf tf-sm"><select id="fi_s_${i}_a" aria-label="${t('fi_income_acct')}">${optHtml(acctOpts(a=>a.type==='revenue',t('fi_pick_income')),l.a)}</select>${ms('arrow_drop_down','trail')}</label>
  <label class="tf tf-sm"><input id="fi_s_${i}_amt" inputmode="decimal" placeholder="0.00" aria-label="${t('fi_amount')}" value="${esc(l.amt)}" ${i===0?'data-autofocus':''}></label>
  <button class="icon-btn st" data-act="fi_sp_del" data-i="${i}" aria-label="${t('fi_remove_line')}" title="${t('fi_remove_line')}">${ms('delete')}</button>${st.err['l'+i]?`<div class="help fi_jerr">${esc(st.err['l'+i])}</div>`:''}</div>`).join('');
 openDlg(head(t('fi_rec_dep'))+`<div class="dlg-body"><div class="form" style="padding-top:8px">
  <div class="row2">${tf('date',t('fi_dep_date'),{type:'date'})}${sel('bank',t('fi_dep_to'),bankOpts(t('fi_pick_bank')))}</div>
  <div class="row2">${sel('method',t('fi_method'),METHODS.map(k=>[k,t('fi_m_'+k)]))}${tf('memo',t('fi_memo'),{help:t('fi_dep_memo_help')})}</div>
  <div class="t-label-l">${t('fi_dep_split')}</div><p class="t-body-s muted" style="margin:0">${t('fi_dep_split_help')}</p><div>${rows}</div>
  <div><button class="btn text has-icon st" data-act="fi_sp_add">${ms('add')}${t('fi_add_fund')}</button></div>
  <div class="fi_tot" id="fi_sptot"><span>${t('fi_dep_total')} <b class="num">${fm(splitTotal())}</b></span></div>${st.err._?`<div class="si-err" role="alert">${ms('error')}<span>${esc(st.err._)}</span></div>`:''}
 </div></div>${foot(t('fi_save_dep'),'fi_dep_save')}`)}
function expOpen(){st.err={};st.ctx={kind:'exp'};st.f={date:today(),bank:lastBank(),method:lastMethod(),checkNo:'',payee:'',memo:''};st.jl=[{a:'',f:lastFund(),fn:'',zk:'',amt:''}];expDlg()}
function expDlg(){const rows=st.jl.map((l,i)=>{const a=M.A[l.a],f=M.F[l.f];const zk=isZakatFund(f);return`<div class="fi_sp fi_spx ${st.err['l'+i]?'err':''}">
  <label class="tf tf-sm fi_spa"><select id="fi_s_${i}_a" aria-label="${t('fi_exp_acct')}">${optHtml(acctOpts(x=>x.type==='expense',t('fi_pick_expense')),l.a)}</select>${ms('arrow_drop_down','trail')}</label>
  <label class="tf tf-sm"><select id="fi_s_${i}_f" aria-label="${t('fi_fund')}">${optHtml(fundOpts(),l.f)}</select>${ms('arrow_drop_down','trail')}</label>
  <label class="tf tf-sm"><input id="fi_s_${i}_amt" inputmode="decimal" placeholder="0.00" aria-label="${t('fi_amount')}" value="${esc(l.amt)}"></label>
  <button class="icon-btn st" data-act="fi_sp_del" data-i="${i}" aria-label="${t('fi_remove_line')}" title="${t('fi_remove_line')}">${ms('delete')}</button>
  ${a?`<label class="tf tf-sm"><select id="fi_s_${i}_fn" aria-label="${t('fi_functional')}">${optHtml(FUNCS.map(k=>[k,t('fi_fn_'+k)]),l.fn||a.fn||'mgmt')}</select>${ms('arrow_drop_down','trail')}</label>`:''}
  ${zk?`<label class="tf tf-sm"><select id="fi_s_${i}_zk" aria-label="${t('fi_zakat_cat')}">${optHtml([['',t('fi_pick_zk')],...ZK.map(k=>[k,t('fi_zk_'+k)])],l.zk)}</select>${ms('arrow_drop_down','trail')}</label>`:''}
  ${st.err['l'+i]?`<div class="help fi_jerr">${esc(st.err['l'+i])}</div>`:''}</div>`}).join('');
 openDlg(head(t('fi_rec_exp'))+`<div class="dlg-body"><div class="form" style="padding-top:8px">
  <div class="row2">${tf('date',t('fi_paid_on'),{type:'date'})}${sel('bank',t('fi_paid_from'),bankOpts(t('fi_pick_bank')))}</div>
  ${tf('payee',t('fi_payee'),{help:t('fi_payee_help'),a:'data-autofocus maxlength="120" autocomplete="off"'})}
  <div class="row2">${sel('method',t('fi_method'),METHODS.map(k=>[k,t('fi_m_'+k)]))}${st.f.method==='check'?tf('checkNo',t('fi_check_no'),{a:'inputmode="numeric" maxlength="20"'}):'<span></span>'}</div>
  ${tf('memo',t('fi_memo'))}
  <div class="t-label-l">${t('fi_exp_split')}</div><div>${rows}</div>
  <div><button class="btn text has-icon st" data-act="fi_sp_add">${ms('add')}${t('fi_add_split')}</button></div>
  <div class="fi_tot" id="fi_sptot"><span>${t('fi_exp_total')} <b class="num">${fm(splitTotal())}</b></span></div>${st.err._?`<div class="si-err" role="alert">${ms('error')}<span>${esc(st.err._)}</span></div>`:''}
 </div></div>${foot(t('fi_save_exp'),'fi_exp_save')}`)}

/* ---------- bills and reimbursements ---------- */
const BILLF={submitted:b=>b.status==='submitted',approved:b=>b.status==='approved',paid:b=>b.status==='paid',rejected:b=>b.status==='rejected',all:()=>true};
const billTone={submitted:'info',approved:'warn',paid:'ok',rejected:'bad',void:'neutral'};
function billsTab(){if(!M.accts.length)return overviewTab();
 if(!M.bills.length)return EV('receipt_long','fi_e_bills','fi_e_bills_s',canE()?`<div class="btn-row" style="justify-content:center">${BTN('fi_bill_new','receipt_long','fi_new_bill')}${BTN('fi_reimb_new','request_quote','fi_new_reimb',null,'tonal')}</div>`:'');
 const th=M.cfg.approvalThreshold;const list=M.bills.filter(BILLF[st.chip.bill]||BILLF.all);
 return`<p class="t-body-m muted fi_note">${ms('info')}<span>${esc(th>0?t('fi_threshold_note',{a:fm(th)}):t('fi_threshold_all'))}</span></p>
 ${CHIPS(st.chip.bill,Object.keys(BILLF),'fi_chip_bill',k=>t('fi_bc_'+k)+(k==='submitted'&&pendingBills().length?` (${pendingBills().length})`:''))}
 ${canE()?`<div class="btn-row" style="margin-top:8px">${BTN('fi_reimb_new','request_quote','fi_new_reimb',null,'text')}${st.chip.bill==='submitted'&&approvable().length>1?BTN('fi_bulk','done_all','fi_bulk_btn',null,'tonal'):''}</div>`:''}
 <div class="list" style="margin-top:8px">${list.map(b=>`<button class="li st" data-act="fi_bill" data-id="${b.id}"><span class="lead sq ${overdue(b)?'hi':'lo'}">${ms(b.kind==='reimb'?'request_quote':'receipt_long')}</span><span class="grow"><div class="t-body-l">${esc(b.payee)}</div><div class="t-body-m muted">${esc([b.kind==='reimb'?t('fi_reimb'):'',acct(b.a).name,fund(b.f).name,b.status==='approved'&&b.due?(overdue(b)?t('fi_overdue_since',{d:fD(b.due)}):t('fi_due',{d:fD(b.due)})):fD(b.date)].filter(Boolean).join(' · '))}</div></span>${tag(billTone[b.status],t('fi_bs_'+b.status))}<span class="t-title-s num fi_amt">${fm(b.amt)}</span></button>`).join('')||`<div class="empty">${t('fi_no_match')}</div>`}</div>`}
function billView(id){const b=M.bills.find(x=>x.id===id);if(!b)return;const ed=canE(),mg=canM(),mine=b.by===meUid();const big=needsApproval(b);
 let acts='',note='';
 if(b.status==='submitted'){
  if(mg)acts+=`<button class="btn text st" data-act="fi_bill_cancel" data-id="${b.id}">${t('fi_cancel_bill')}</button><button class="btn text st" data-act="fi_bill_reject" data-id="${b.id}">${t('fi_send_back')}</button>`;
  if(ed)acts+=`<button class="btn tonal st" data-act="fi_bill_edit" data-id="${b.id}">${t('fi_edit')}</button>`;
  const can=big?(mg&&!mine):ed;
  if(can)acts+=`<button class="btn filled st" data-act="fi_bill_approve" data-id="${b.id}">${t('fi_approve')}</button>`;
  else note=big?(mine&&mg?t('fi_need_other'):t('fi_need_manager',{a:fm(M.cfg.approvalThreshold)})):'';}
 else if(b.status==='rejected'){if(mg)acts+=`<button class="btn text st" data-act="fi_bill_cancel" data-id="${b.id}">${t('fi_cancel_bill')}</button>`;if(ed)acts+=`<button class="btn filled st" data-act="fi_bill_edit" data-id="${b.id}">${t('fi_fix_resubmit')}</button>`}
 else if(b.status==='approved'){if(mg)acts+=`<button class="btn text st" data-act="fi_bill_void" data-id="${b.id}">${t('fi_void')}</button>`;if(ed)acts+=`<button class="btn filled has-icon st" data-act="fi_bill_pay" data-id="${b.id}">${ms('payments')}${t('fi_record_pay')}</button>`}
 else if(b.status==='paid'){if(mg)acts+=`<button class="btn text st" data-act="fi_pay_void" data-id="${b.id}">${t('fi_void_pay')}</button>`}
 const steps=[['upload',t('fi_st_submitted',{e:b.byEmail||'—'}),true],['verified',b.apEmail?t('fi_st_approved',{e:b.apEmail}):t('fi_st_wait'),!!b.apEmail],['payments',b.paidOn?t('fi_st_paid',{d:fD(b.paidOn)}):t('fi_st_unpaid'),!!b.paidOn]];
 openDlg(head(esc(b.payee))+`<div class="dlg-body"><div class="fi_tags" style="margin-bottom:8px">${tag(billTone[b.status],t('fi_bs_'+b.status))}${tag('neutral',t(b.kind==='reimb'?'fi_reimb':'fi_bill'))}${big&&b.status==='submitted'?tag('info',t('fi_two_person')):''}</div>
  <div class="t-headline num" style="margin:4px 0 12px">${fm(b.amt)}</div>
  ${b.reason?`<div class="phone-note fi_note">${ms('undo')}<div class="t-body-m">${esc(t('fi_sent_back_why',{r:b.reason}))}</div></div>`:''}
  ${kv('event',t(b.kind==='reimb'?'fi_spent_on':'fi_bill_date'),esc(fD(b.date)))}${b.due?kv('event_upcoming',t('fi_due_date'),esc(fD(b.due))):''}${b.ref?kv('tag',t('fi_ref'),esc(b.ref)):''}
  ${kv('category',t('fi_exp_acct'),esc(aName(b.a)))}${kv('savings',t('fi_fund'),esc(fund(b.f).name+(b.zk?' · '+t('fi_zk_'+b.zk):'')))}${kv('pie_chart',t('fi_functional'),esc(t('fi_fn_'+b.fn)))}
  ${b.memo?kv('notes',t('fi_memo'),esc(b.memo)):''}${kv('receipt',t('fi_receipt'),esc(t(b.receipt?'fi_yes':'fi_no')))}
  ${b.paidOn?kv('account_balance',t('fi_paid_from'),esc((M.A[b.bank]?M.A[b.bank].name:'')+' · '+t('fi_m_'+b.method)+(b.checkNo?' · '+t('fi_check_no')+' '+b.checkNo:''))):''}
  <div class="fi_steps">${steps.map(([ic,tx,on])=>`<div class="fi_step ${on?'on':''}">${ms(on?'check_circle':ic)}<span class="t-body-m">${esc(tx)}</span></div>`).join('')}</div>
  ${note?`<p class="t-body-m muted fi_note">${ms('lock')}<span>${esc(note)}</span></p>`:''}
  ${filesCard('bill',b.id,t(b.kind==='reimb'?'fi_docs_receipt':'fi_docs_bill'))}${wfSlot({module:'finance',entity:'bill',entityId:b.id,entityLabel:b.payee+' · '+fm(b.amt)})}</div>
  <div class="dlg-foot">${acts||`<button class="btn filled st" data-act="closeDlg">${t('fi_close')}</button>`}</div>`)}
function billOpen(kind,id){const b=id?M.bills.find(x=>x.id===id):null;st.err={};st.ctx={kind:'bill',id:b?b.id:null};
 st.f=b?{kind:b.kind,payee:b.payee,ref:b.ref,date:b.date,due:b.due,amt:inAmt(b.amt),a:b.a,f:b.f,fn:b.fn,zk:b.zk,memo:b.memo,receipt:b.receipt}:{kind,payee:'',ref:'',date:today(),due:kind==='bill'?addDays(today(),30):'',amt:'',a:'',f:defFund(),fn:'',zk:'',memo:'',receipt:kind==='reimb'};
 if(b)st.f._keepA=b.a;billDlg()}
function billDlg(){const f=st.f;const a=M.A[f.a];const zk=isZakatFund(M.F[f.f]);const re=f.kind==='reimb';
 openDlg(head(t(st.ctx.id?'fi_edit_bill':re?'fi_new_reimb':'fi_new_bill'))+`<div class="dlg-body"><div class="form" style="padding-top:8px">
  <div class="seg full">${['bill','reimb'].map(k=>`<button type="button" class="st ${f.kind===k?'on':''}" aria-pressed="${f.kind===k}" data-act="fi_bkind" data-v="${k}">${f.kind===k?ms('check'):''}${t(k==='bill'?'fi_bill':'fi_reimb')}</button>`).join('')}</div>
  ${tf('payee',t(re?'fi_reimb_who':'fi_vendor'),{help:re?t('fi_reimb_who_help'):'',a:'data-autofocus maxlength="120"'})}
  <div class="row2">${amtF('amt',t('fi_amount'))}${tf('ref',t(re?'fi_ref_opt':'fi_invoice_no'))}</div>
  <div class="row2">${tf('date',t(re?'fi_spent_on':'fi_bill_date'),{type:'date'})}${re?'<span></span>':tf('due',t('fi_due_date'),{type:'date'})}</div>
  ${sel('a',t('fi_exp_acct'),acctOpts(x=>x.type==='expense',t('fi_pick_expense')))}
  <div class="row2">${sel('f',t('fi_fund'),fundOpts())}${a?sel('fn',t('fi_functional'),FUNCS.map(k=>[k,t('fi_fn_'+k)]),{help:t('fi_fn_help')}):'<span></span>'}</div>
  ${zk?sel('zk',t('fi_zakat_cat'),[['',t('fi_pick_zk')],...ZK.map(k=>[k,t('fi_zk_'+k)])],{help:t('fi_zk_help')}):''}
  ${ta('memo',t(re?'fi_what_for':'fi_memo'))}
  <div class="switch-row"><div><div class="t-body-l">${t(re?'fi_receipt_kept':'fi_bill_kept')}</div><div class="t-body-m muted">${t(re?'fi_receipt_help':'fi_bill_kept_help')}</div></div><button type="button" class="switch ${f.receipt?'on':''}" data-act="fi_receipt" role="switch" aria-checked="${!!f.receipt}" aria-label="${t('fi_receipt')}"></button></div>
 </div></div>${foot(t(st.ctx.id?'fi_resubmit':'fi_submit'),'fi_bill_save')}`)}

/* ---------- banking and reconciliation ---------- */
function bankingTab(){if(!M.accts.length)return overviewTab();const bk=banks(true);
 if(!bk.length)return EV('account_balance','fi_e_banks','fi_e_banks_s',canM()?BTN('fi_acct_new','add','fi_add_bank',{sub:'bank'}):'');
 const hist=M.recons.filter(r=>r.status==='done');
 return`<div class="fi_grid">${bk.map(a=>{const orr=openRecon(a.id),lr=lastRecon(a.id);const unc=M.PL.filter(x=>x.a===a.id&&!x.rec).length;const cl=M.PL.filter(x=>x.a===a.id&&x.rec&&M.recons.find(r=>r.id===x.rec&&r.status==='done')).reduce((s,x)=>s+x.d-x.c,0);
  return`<div class="fi_card"><div class="fi_ctop"><span class="lead sq pri">${ms(a.sub==='cash'?'payments':'account_balance')}</span><span class="grow"><h3 class="t-title-m fi_h">${esc(a.name)}${a.last4?` <span class="muted num">••${esc(a.last4)}</span>`:''}</h3><div class="t-body-m muted">${orr?t('fi_recon_inprog'):lr?t('fi_recon_last',{d:fD(lr.date)}):t('fi_recon_never')}</div></span></div>
  <div class="fi_kv2"><div><span class="t-label-m muted">${t('fi_book_bal')}</span><b class="num">${fm(bal(a.id))}</b></div><div><span class="t-label-m muted">${t('fi_reconciled_bal')}</span><b class="num">${fm(cl)}</b></div><div><span class="t-label-m muted">${t('fi_uncleared')}</span><b class="num">${unc}</b></div></div>
  ${canE()?`<div class="btn-row">${orr?BTN('fi_recon_go','checklist','fi_recon_continue',{id:orr.id},'tonal'):BTN('fi_recon_new','checklist','fi_reconcile',{a:a.id},'tonal')}</div>`:''}</div>`}).join('')}</div>
 ${canM()?`<section class="section fi_card fi_mccard"><div class="fi_ctop"><span class="lead sq ter">${ms('event_available')}</span><span class="grow"><h2 class="t-title-m fi_h">${t('fi_mc_title')}</h2><div class="t-body-m muted">${esc(lockedThrough()?t('fi_mc_now',{d:fD(lockedThrough())}):t('fi_mc_card_s'))}</div></span></div><div class="btn-row">${BTN('fi_close_wz','lock_clock','fi_mc_start',null,'tonal')}</div></section>`:''}
 ${hist.length?`<section class="section"><div class="section-h"><h2 class="t-title-m">${t('fi_h_recon_hist')}</h2></div><div class="list">${hist.map(r=>`<div class="li"><span class="lead sq ok lo">${ms('task_alt')}</span><span class="grow"><div class="t-body-l">${esc(acct(r.a).name)}</div><div class="t-body-m muted num">${esc(t('fi_stmt_of',{d:fD(r.date)})+' · '+fm(r.stmt))}</div></span>${canM()?`<button class="btn text st" data-act="fi_recon_reopen" data-id="${r.id}">${t('fi_reopen')}</button>`:''}</div>`).join('')}</div></section>`:''}`}
/* group bank lines by journal entry so a deposit split across funds clears as one statement item */
function reconGroups(r){const g={};for(const x of M.PL){if(x.a!==r.a)continue;if(x.rec&&x.rec!==r.id)continue;const k=x.j;(g[k]=g[k]||{j:k,lines:[],net:0,date:x.date,rec:true}).lines.push(x);g[k].net+=x.d-x.c;if(!x.rec)g[k].rec=false}
 return Object.values(g).filter(x=>x.net!==0||x.lines.length).sort((a,b)=>a.date.localeCompare(b.date))}
function reconPage(r){const a=acct(r.a);const groups=reconGroups(r);const cleared=r.begin+r.cd-r.cc;const diff=r.stmt-cleared;const ed=canE();
 const F={all:()=>true,in:g=>g.net>0,out:g=>g.net<0};
 const list=groups.filter(F[st.rchip]||F.all);
 const row=g=>{const j=M.J[g.j]||{};const after=g.date>r.date;return`<button class="li st fi_rrow ${g.rec?'on':''} ${after?'later':''}" data-act="fi_rtog" data-j="${g.j}" ${ed?'':'disabled'} role="checkbox" aria-checked="${g.rec}"><span class="fi_cb">${ms(g.rec?'check_box':'check_box_outline_blank',g.rec?'fill':'')}</span><span class="grow"><div class="t-body-l">${esc(jTitle(j))}</div><div class="t-body-m muted">${esc(fD(g.date)+(j.checkNo?' · '+t('fi_check_no')+' '+j.checkNo:'')+(after?' · '+t('fi_after_stmt'):''))}</div></span><span class="t-title-s num ${g.net<0?'fi_neg':''}">${g.net>0?'+':''}${fm(g.net)}</span></button>`};
 return deptHead(H1(esc(t('fi_recon_title',{a:a.name}))),'fi_recon_back','')+
 `<div class="fi_card fi_rsum"><div class="fi_kv2"><div><span class="t-label-m muted">${t('fi_stmt_date')}</span><b>${esc(fD(r.date))}</b></div><div><span class="t-label-m muted">${t('fi_begin_bal')}</span><b class="num">${fm(r.begin)}</b></div><div><span class="t-label-m muted">${t('fi_stmt_bal')}</span><b class="num">${fm(r.stmt)}</b></div><div><span class="t-label-m muted">${t('fi_cleared_bal')}</span><b class="num">${fm(cleared)}</b></div></div>
  <div class="fi_diff ${diff===0?'ok':''}">${diff===0?ms('check_circle')+t('fi_diff_zero'):ms('error')+esc(t('fi_diff',{a:fm(diff)}))}</div>
  ${ed?`<div class="btn-row">${canM()?`<button class="btn text st" data-act="fi_recon_del" data-id="${r.id}">${t('fi_delete')}</button>`:''}<button class="btn text has-icon st" data-act="fi_recon_edit" data-id="${r.id}">${ms('edit')}${t('fi_edit_stmt')}</button><button class="btn tonal has-icon st" data-act="fi_csv" data-id="${r.id}">${ms('upload_file')}${t('fi_import_csv')}</button><button class="btn filled has-icon st" data-act="fi_recon_finish" data-id="${r.id}" ${diff===0?'':'disabled'}>${ms('task_alt')}${t('fi_finish')}</button></div>`:''}</div>
 <p class="t-body-m muted fi_note">${ms('info')}<span>${t('fi_recon_help')}</span></p>
 ${CHIPS(st.rchip,Object.keys(F),'fi_rchip',k=>t('fi_rc_'+k))}
 <div class="list" style="margin-top:8px">${list.map(row).join('')||`<div class="empty">${t('fi_no_bank_txns')}</div>`}</div>
 <div class="fi_cards">${filesCard('recon',r.id,t('fi_docs_stmt'),true)}${MH.workflowCard?MH.workflowCard({module:'finance',entity:'recon',entityId:r.id,entityLabel:t('fi_recon_title',{a:a.name})+' · '+fD(r.date)}):''}</div>`}
function reconStart(aid,open){const lr=lastRecon(aid);if(open){st.err={};st.ctx={kind:'recon',a:aid,begin:lr?lr.stmt:0};st.f={date:today(),stmt:''}}
 openDlg(head(t('fi_reconcile'))+`<div class="dlg-body"><div class="form" style="padding-top:8px"><div class="t-title-m">${esc(acct(aid).name)}</div>
  <p class="t-body-m muted" style="margin:0">${t('fi_recon_start_help')}</p>
  ${tf('date',t('fi_stmt_date'),{type:'date'})}${amtF('stmt',t('fi_stmt_bal'),{a:'data-autofocus',help:t('fi_stmt_bal_help')})}
  ${kv('history',t('fi_begin_bal'),`<span class="num">${fm(st.ctx.begin)}</span> · ${esc(lr?t('fi_from_last',{d:fD(lr.date)}):t('fi_first_recon'))}`)}
 </div></div>${foot(t('fi_start'),'fi_recon_start')}`)}

/* bank statement CSV (parsed in the browser; nothing is uploaded) */
function parseCSV(text){const rows=[];let row=[],cur='',q=false;for(let i=0;i<text.length;i++){const ch=text[i];
  if(q){if(ch==='"'){if(text[i+1]==='"'){cur+='"';i++}else q=false}else cur+=ch}
  else if(ch==='"')q=true;else if(ch===','){row.push(cur);cur=''}else if(ch==='\n'||ch==='\r'){if(ch==='\r'&&text[i+1]==='\n')i++;row.push(cur);rows.push(row);row=[];cur=''}else cur+=ch}
 if(cur||row.length){row.push(cur);rows.push(row)}return rows.filter(r=>r.some(c=>c.trim()))}
function csvDate(s){s=String(s||'').trim();let m=/^(\d{4})-(\d\d?)-(\d\d?)/.exec(s);if(m)return`${m[1]}-${pad(+m[2])}-${pad(+m[3])}`;m=/^(\d\d?)\/(\d\d?)\/(\d{2,4})/.exec(s);if(m){const y=m[3].length===2?2000+ +m[3]:+m[3];return`${y}-${pad(+m[1])}-${pad(+m[2])}`}return null}
const csvAmt=s=>{s=String(s||'').trim();if(!s)return 0;const neg=/^\(.*\)$/.test(s)||/^-/.test(s.replace(/[$\s]/g,''));const v=cents(s.replace(/[()\-$\s]/g,''));return isNaN(v)?NaN:(neg?-v:v)};
function readStatement(text){const rows=parseCSV(text);if(rows.length<2)return{error:t('fi_csv_empty')};
 const h=rows[0].map(x=>x.trim().toLowerCase());const find=re=>h.findIndex(x=>re.test(x));
 const di=find(/date/),de=find(/desc|memo|payee|name|detail|narrative/),ai=find(/^amount$|^amount\b/),wi=find(/debit|withdraw|payment|paid out/),ci=find(/credit|deposit|paid in/);
 if(di<0||(ai<0&&wi<0&&ci<0))return{error:t('fi_csv_cols')};
 const out=[];for(const r of rows.slice(1)){const date=csvDate(r[di]);let amt;
  if(ai>=0)amt=csvAmt(r[ai]);else{const w=csvAmt(r[wi]),c=csvAmt(r[ci]);amt=(isNaN(c)?0:Math.abs(c))-(isNaN(w)?0:Math.abs(w))}
  if(!date||isNaN(amt)||!amt)continue;out.push({date,amt,desc:de>=0?String(r[de]||'').trim():''})}
 if(!out.length)return{error:t('fi_csv_none')};return{rows:out}}
function matchStatement(r,rows){const groups=reconGroups(r).filter(g=>!g.rec);const used=new Set();const matched=[],unmatched=[];
 for(const s of rows){let best=null,bd=99;for(const g of groups){if(used.has(g.j)||g.net!==s.amt)continue;const dd=Math.abs(dayDiff(g.date,s.date));if(dd<=7&&dd<bd){best=g;bd=dd}}
  if(best){used.add(best.j);matched.push({s,g:best})}else{const already=reconGroups(r).some(g=>g.rec&&g.net===s.amt&&Math.abs(dayDiff(g.date,s.date))<=7);if(!already)unmatched.push(s)}}
 return{matched,unmatched}}
function csvDlg(rid){st.ctx={kind:'csv',r:rid};st.csv=null;st.f={csv:''};csvRender()}
function csvRender(){const r=M.recons.find(x=>x.id===st.ctx.r);const res=st.csv;
 let body='';if(res&&res.error)body=`<div class="si-err" role="alert">${ms('error')}<span>${esc(res.error)}</span></div>`;
 else if(res){const m=matchStatement(r,res.rows);st.ctx.matched=m.matched;
  body=`<div class="fi_tot"><span>${esc(t('fi_csv_found',{n:res.rows.length}))}</span>${tag(m.matched.length?'ok':'neutral',t('fi_csv_matched',{n:m.matched.length}))}${m.unmatched.length?tag('warn',t('fi_csv_unmatched',{n:m.unmatched.length})):''}</div>
  ${m.matched.length?`<div class="list">${m.matched.map(x=>`<div class="li"><span class="lead sq lo">${ms('link')}</span><span class="grow"><div class="t-body-l">${esc(x.s.desc||jTitle(M.J[x.g.j]||{}))}</div><div class="t-body-m muted">${esc(fD(x.s.date))}</div></span><span class="num">${fm(x.s.amt)}</span></div>`).join('')}</div>`:''}
  ${m.unmatched.length?`<div class="t-title-s" style="margin-top:12px">${t('fi_csv_missing')}</div><p class="t-body-s muted" style="margin:0 0 4px">${t('fi_csv_missing_help')}</p><div class="list">${m.unmatched.map(s=>`<div class="li"><span class="lead sq md">${ms('help')}</span><span class="grow"><div class="t-body-l">${esc(s.desc||'—')}</div><div class="t-body-m muted">${esc(fD(s.date))}</div></span><span class="num">${fm(s.amt)}</span></div>`).join('')}</div>`:''}`}
 openDlg(head(t('fi_import_csv'))+`<div class="dlg-body"><div class="form" style="padding-top:8px"><p class="t-body-m muted" style="margin:0">${t('fi_csv_help')}</p>
  <label class="btn tonal has-icon st fi_file">${ms('upload_file')}${t('fi_csv_choose')}<input type="file" id="fi_csvfile" accept=".csv,text/csv" hidden></label>
  ${ta('csv',t('fi_csv_paste'),{a:'rows="4" spellcheck="false"'})}<div><button class="btn text st" data-act="fi_csv_read">${t('fi_csv_check')}</button></div>${body}
 </div></div>${foot(t('fi_csv_apply',{n:(st.ctx.matched||[]).length}),'fi_csv_apply')}`)}

/* ---------- budgets ---------- */
function budgetsTab(){if(!M.accts.length)return overviewTab();
 if(!M.budgets.length)return EV('request_page','fi_e_budgets','fi_e_budgets_s',canE()?BTN('fi_bud_new','add','fi_new_budget'):'');
 const b=M.budgets.find(x=>x.id===st.chip.bud)||M.budgets[0];if(!busyData())st.chip.bud=b.id;const lines=M.blines.filter(l=>l.b===b.id);const draft=b.status==='draft';
 const grp=ty=>lines.filter(l=>acct(l.a).type===ty).sort((x,y)=>acct(x.a).code.localeCompare(acct(y.a).code));
 const sum=ty=>grp(ty).reduce((s,l)=>s+l.annual,0);
 const row=l=>`<button class="li st" data-act="fi_bl_edit" data-id="${l.id}" ${canE()&&draft?'':'disabled'}><span class="grow"><div class="t-body-l">${esc(aName(l.a))}</div><div class="t-body-m muted">${esc(fund(l.f).name+(l.months.length?' · '+t('fi_phased'):''))}</div></span><span class="t-title-s num">${fm(l.annual)}</span></button>`;
 const sect=(ty,h)=>grp(ty).length?`<section class="section"><div class="section-h"><h3 class="t-title-s">${t(h)}</h3><span class="num t-title-s">${fm(sum(ty))}</span></div><div class="list">${grp(ty).map(row).join('')}</div></section>`:'';
 return CHIPS(b.id,M.budgets.map(x=>x.id),'fi_chip_bud',id=>{const x=M.budgets.find(y=>y.id===id);return x.name})+
 `<div class="fi_card" style="margin-top:12px"><div class="fi_ctop"><span class="lead sq ter">${ms('request_page')}</span><span class="grow"><h2 class="t-title-m fi_h">${esc(b.name)}</h2><div class="t-body-m muted">${esc(fyLabel(b.fy))}</div></span>${tag(draft?'warn':'ok',t('fi_bud_'+b.status))}</div>
  ${MINI([[fm(sum('revenue')),t('fi_income')],[fm(sum('expense')),t('fi_expenses')],[fm(sum('revenue')-sum('expense')),t('fi_net')]])}
  <div class="btn-row">${canM()?`<button class="btn text st" data-act="fi_bud_status" data-id="${b.id}" data-v="${draft?'adopted':'draft'}">${t(draft?'fi_adopt':'fi_back_draft')}</button>`:''}${canE()&&draft?BTN('fi_bl_new','add','fi_add_bline',{id:b.id},'tonal'):''}<button class="btn text st" data-act="fi_bva" data-id="${b.id}">${t('fi_see_bva')}</button></div>
  ${draft?'':`<p class="t-body-s muted" style="margin:8px 0 0">${t('fi_adopted_note')}</p>`}</div>
 ${lines.length?sect('revenue','fi_income')+sect('expense','fi_expenses'):`<div class="empty">${t('fi_no_blines')}</div>`}
 <div class="fi_cards">${filesCard('budget',b.id,t('fi_docs_budget'))}${MH.workflowCard?MH.workflowCard({module:'finance',entity:'budget',entityId:b.id,entityLabel:b.name}):''}</div>`}
function blOpen(bid,id){const l=id?M.blines.find(x=>x.id===id):null;st.err={};st.ctx={kind:'bl',b:bid,id:l?l.id:null};
 st.f={a:l?l.a:'',f:l?l.f:defFund(),annual:l?inAmt(l.annual):'',phase:l&&l.months.length?'months':'even'};for(let i=0;i<12;i++)st.f['m'+i]=l&&l.months.length?inAmt(l.months[i]):'';blDlg()}
function blDlg(){const b=M.budgets.find(x=>x.id===st.ctx.b);const ph=st.f.phase==='months';
 openDlg(head(t(st.ctx.id?'fi_edit_bline':'fi_add_bline'))+`<div class="dlg-body"><div class="form" style="padding-top:8px">
  ${st.ctx.id?`<div class="t-title-m">${esc(aName(st.f.a))} · ${esc(fund(st.f.f).name)}</div>`:sel('a',t('fi_account'),acctOpts(x=>x.type==='revenue'||x.type==='expense',t('fi_pick_account')))+sel('f',t('fi_fund'),fundOpts())}
  <div class="seg full">${['even','months'].map(k=>`<button type="button" class="st ${st.f.phase===k?'on':''}" aria-pressed="${st.f.phase===k}" data-act="fi_phase" data-v="${k}">${st.f.phase===k?ms('check'):''}${t('fi_ph_'+k)}</button>`).join('')}</div>
  ${ph?`<div class="fi_months">${[...Array(12)].map((_,i)=>amtF('m'+i,monName(fyMonth(b.fy,i).getMonth()))).join('')}</div>${errOf('months')?`<div class="si-err">${ms('error')}<span>${esc(errOf('months'))}</span></div>`:''}`:amtF('annual',t('fi_annual'),{help:t('fi_annual_help')})}
 </div></div>${foot(t('fi_save'),'fi_bl_save',{},st.ctx.id&&canM()?`<button class="btn text st" data-act="fi_bl_del" style="margin-inline-end:auto">${t('fi_delete')}</button>`:'')}`)}

/* ---------- reports ---------- */
const REPS=['sofp','soa','func','bva','funds','zakat','tb'];
function period(){const fyNow=fyOf(today());if(st.fy==null)st.fy=fyNow;if(st.thru==null){st.thru=st.fy===fyNow?Math.max(0,Math.min(11,(new Date().getMonth()-fyStartM()+12)%12)):11}
 const[s]=fyRange(st.fy);const e=monthEnd(st.fy,st.thru);return{s,e,fy:st.fy}}
function reportsTab(){if(!M.accts.length)return overviewTab();const p=period();
 const years=[...new Set([fyOf(today()),...M.PL.map(x=>fyOf(x.date)),...M.budgets.map(b=>b.fy)])].sort((a,b)=>b-a);
 const ctl=`<div class="fi_ctl"><label class="tf tf-sm"><select id="fi_rfy" aria-label="${t('fi_fiscal_year')}">${years.map(y=>`<option value="${y}" ${y===st.fy?'selected':''}>${esc(fyLabel(y))}</option>`).join('')}</select><span class="lbl">${t('fi_fiscal_year')}</span>${ms('arrow_drop_down','trail')}</label>
  <label class="tf tf-sm"><select id="fi_rthru" aria-label="${t('fi_through')}">${[...Array(12)].map((_,i)=>`<option value="${i}" ${i===st.thru?'selected':''}>${esc(fD(monthEnd(st.fy,i)))}</option>`).join('')}</select><span class="lbl">${t('fi_through')}</span>${ms('arrow_drop_down','trail')}</label>
  ${st.chip.rep==='bva'||st.chip.rep==='soa'?`<label class="tf tf-sm"><select id="fi_rfund" aria-label="${t('fi_fund')}">${optHtml([['',t('fi_all_funds')],...M.funds.map(f=>[f.id,f.name])],st.rfund)}</select><span class="lbl">${t('fi_fund')}</span>${ms('arrow_drop_down','trail')}</label>`:''}</div>`;
 const R={sofp:repSOFP,soa:repSOA,func:repFunc,bva:repBVA,funds:repFunds,zakat:repZakat,tb:repTB}[st.chip.rep]||repSOFP;
 return CHIPS(st.chip.rep,REPS,'fi_chip_rep',k=>t('fi_r_'+k))+ctl+R(p)}
function repCard(title,sub,body,foot=''){const o=MH.org||{};return`<article class="fi_rep" aria-label="${esc(title)}"><header class="fi_rhead"><div class="t-label-l muted">${esc(MH.lang==='ar'&&o.nameAr?o.nameAr:o.name||'')}</div><h2 class="t-title-l">${esc(title)}</h2><div class="t-body-m muted">${esc(sub)}</div></header>
 <div class="fi_scroll">${body}</div><footer class="t-body-s muted fi_rfoot">${esc(t('fi_unaudited',{d:fD(today())}))}${foot?'<br>'+esc(foot):''}</footer></article>`}
const tr=(cells,cls='')=>`<tr class="${cls}">${cells.map((c,i)=>`<td class="${i?'r num':''}">${c}</td>`).join('')}</tr>`;
const thd=cols=>`<thead><tr>${cols.map((c,i)=>`<th class="${i?'r':''}">${esc(c)}</th>`).join('')}</tr></thead>`;
const sec=(label,n)=>`<tr class="fi_sec"><td colspan="${n}">${esc(label)}</td></tr>`;
const linesIn=(p,from)=>M.PL.filter(x=>x.date<=p.e&&(!from||x.date>=from));
function naByClass(to){const r={und:0,brd:0,pur:0,per:0};for(const x of M.PL){if(to&&x.date>to)continue;const a=acct(x.a);if(!['netassets','revenue','expense'].includes(a.type))continue;const f=fund(x.f);const v=x.c-x.d;
  if(f.nac==='with')r[f.kind==='perpetual'?'per':'pur']+=v;else r[f.kind==='board'?'brd':'und']+=v}return r}
function repSOFP(p){const lines=linesIn(p);const by={};for(const x of lines){by[x.a]=(by[x.a]||0)+lineAmt(x)}
 const rows=ty=>M.accts.filter(a=>a.type===ty&&by[a.id]).map(a=>[a,by[a.id]]);
 const cur=rows('asset').filter(([a])=>['bank','cash','receivable','prepaid','other',''].includes(a.sub)),lt=rows('asset').filter(([a])=>!['bank','cash','receivable','prepaid','other',''].includes(a.sub));
 const ta=rows('asset').reduce((s,[,v])=>s+v,0),tl=rows('liability').reduce((s,[,v])=>s+v,0);const na=naByClass(p.e);const tna=na.und+na.brd+na.pur+na.per;
 const R=([a,v])=>tr([esc(a.name),fr(v)]);
 const body=`<table class="fi_tbl fi_rtbl">${thd(['',t('fi_amount')])}<tbody>
  ${sec(t('fi_assets'),2)}${cur.length?tr([`<i>${t('fi_current_assets')}</i>`,'']):''}${cur.map(R).join('')}${lt.length?tr([`<i>${t('fi_long_assets')}</i>`,'']):''}${lt.map(R).join('')}${tr([t('fi_total_assets'),fr(ta)],'fi_totrow')}
  ${sec(t('fi_liabilities'),2)}${rows('liability').map(R).join('')||tr([`<span class="muted">${t('fi_none')}</span>`,''])}${tr([t('fi_total_liab'),fr(tl)],'fi_totrow')}
  ${sec(t('fi_net_assets'),2)}${tr([t('fi_na_without'),''],'fi_sub')}${tr(['&emsp;'+t('fi_na_und'),fr(na.und)])}${tr(['&emsp;'+t('fi_na_brd'),fr(na.brd)])}
  ${tr([t('fi_na_with'),''],'fi_sub')}${tr(['&emsp;'+t('fi_na_pur'),fr(na.pur)])}${tr(['&emsp;'+t('fi_na_per'),fr(na.per)])}${tr([t('fi_total_na'),fr(tna)],'fi_totrow')}
  ${tr([t('fi_total_liab_na'),fr(tl+tna)],'fi_grand')}</tbody></table>${ta!==tl+tna?`<p class="si-err">${ms('error')}${t('fi_oob_warn')}</p>`:''}`;
 return repCard(t('fi_r_sofp'),t('fi_as_of',{d:fD(p.e)}),body,t('fi_sofp_note'))}
function activity(p,fundId){const from=p.s;const L2=linesIn(p,from).filter(x=>!fundId||x.f===fundId);
 const rev={},rel={w:0},exp={program:0,mgmt:0,fund:0},tx={wo:0,w:0};
 for(const x of L2){const a=acct(x.a),f=fund(x.f);const w=f.nac==='with';
  if(a.type==='revenue'){const r=rev[a.id]=rev[a.id]||{wo:0,w:0};r[w?'w':'wo']+=x.c-x.d}
  else if(a.type==='expense'){const v=x.d-x.c;exp[x.fn||a.fn||'mgmt']+=v;if(w)rel.w+=v}
  else if(a.type==='netassets'){tx[w?'w':'wo']+=x.c-x.d}}
 return{rev,rel,exp,tx}}
function repSOA(p){const fid=st.rfund||null;const{rev,rel,exp,tx}=activity(p,fid);
 const begin=(()=>{const b={wo:0,w:0};for(const x of M.PL){if(x.date>=p.s)continue;if(fid&&x.f!==fid)continue;const a=acct(x.a);if(!['netassets','revenue','expense'].includes(a.type))continue;b[fund(x.f).nac==='with'?'w':'wo']+=x.c-x.d}return b})();
 const rRows=Object.entries(rev).map(([id,v])=>[acct(id),v]).sort((a,b)=>a[0].code.localeCompare(b[0].code));
 const trw=rRows.reduce((s,[,v])=>s+v.wo,0),trwi=rRows.reduce((s,[,v])=>s+v.w,0);const te=exp.program+exp.mgmt+exp.fund;
 const chWo=trw+rel.w-te+tx.wo,chW=trwi-rel.w+tx.w;
 const C=(a,b)=>[fr(a),fr(b),fr(a+b)];
 const body=`<table class="fi_tbl fi_rtbl">${thd(['',t('fi_col_without'),t('fi_col_with'),t('fi_total')])}<tbody>
  ${sec(t('fi_support_rev'),4)}${rRows.map(([a,v])=>tr([esc(a.name),...C(v.wo,v.w)])).join('')||tr([`<span class="muted">${t('fi_none')}</span>`,'','',''])}
  ${tr([t('fi_released'),...C(rel.w,-rel.w)])}${tr([t('fi_total_rev'),...C(trw+rel.w,trwi-rel.w)],'fi_totrow')}
  ${sec(t('fi_expenses'),4)}${FUNCS.map(k=>tr([t('fi_fn_'+k),fr(exp[k]),'',fr(exp[k])])).join('')}${tr([t('fi_total_exp'),fr(te),'',fr(te)],'fi_totrow')}
  ${tx.wo||tx.w?tr([t('fi_transfers'),...C(tx.wo,tx.w)]):''}
  ${tr([t('fi_change_na'),...C(chWo,chW)],'fi_totrow')}${tr([t('fi_na_begin'),...C(begin.wo,begin.w)])}${tr([t('fi_na_end'),...C(begin.wo+chWo,begin.w+chW)],'fi_grand')}</tbody></table>`;
 return repCard(t('fi_r_soa'),t('fi_period',{a:fD(p.s),b:fD(p.e)})+(fid?' · '+fund(fid).name:''),body,t('fi_soa_note'))}
function repFunc(p){const L2=linesIn(p,p.s);const m={};for(const x of L2){const a=acct(x.a);if(a.type!=='expense')continue;const ln=a.l9||'24';const r=m[ln]=m[ln]||{program:0,mgmt:0,fund:0};r[x.fn||a.fn||'mgmt']+=x.d-x.c}
 const keys=L990K.filter(k=>m[k]);const tot={program:0,mgmt:0,fund:0};keys.forEach(k=>FUNCS.forEach(f=>tot[f]+=m[k][f]));
 const body=`<table class="fi_tbl fi_rtbl">${thd([t('fi_990_line'),t('fi_fn_program'),t('fi_fn_mgmt'),t('fi_fn_fund'),t('fi_total')])}<tbody>
  ${keys.map(k=>tr([`<span class="num">${k}</span> ${E(L990[k])}`,fr(m[k].program),fr(m[k].mgmt),fr(m[k].fund),fr(m[k].program+m[k].mgmt+m[k].fund)])).join('')||tr([`<span class="muted">${t('fi_none')}</span>`,'','','',''])}
  ${tr([t('fi_total_exp'),fr(tot.program),fr(tot.mgmt),fr(tot.fund),fr(tot.program+tot.mgmt+tot.fund)],'fi_grand')}</tbody></table>`;
 const te=tot.program+tot.mgmt+tot.fund;
 return repCard(t('fi_r_func'),t('fi_period',{a:fD(p.s),b:fD(p.e)}),body+(te?MINI([[Math.round(tot.program/te*100)+'%',t('fi_fn_program')],[Math.round(tot.mgmt/te*100)+'%',t('fi_fn_mgmt')],[Math.round(tot.fund/te*100)+'%',t('fi_fn_fund')]]):''),t('fi_func_note'))}
function repBVA(p){const bs=M.budgets.filter(b=>b.fy===p.fy);if(!bs.length)return EV('request_page','fi_no_budget_fy','fi_no_budget_fy_s',canE()?BTN('fi_bud_new','add','fi_new_budget'):'');
 const b=bs.find(x=>x.id===st.chip.bud)||bs.find(x=>x.status==='adopted')||bs[0];const fid=st.rfund||null;const n=st.thru+1;
 const bl=M.blines.filter(l=>l.b===b.id&&(!fid||l.f===fid));const L2=linesIn(p,p.s).filter(x=>!fid||x.f===fid);
 const act={};for(const x of L2){const a=acct(x.a);if(a.type==='revenue'||a.type==='expense')act[x.a]=(act[x.a]||0)+lineAmt(x,a)}
 const bud={},ann={};for(const l of bl){bud[l.a]=(bud[l.a]||0)+(l.months.length?l.months.slice(0,n).reduce((s,v)=>s+v,0):Math.round(l.annual*n/12));ann[l.a]=(ann[l.a]||0)+l.annual}
 const ids=[...new Set([...Object.keys(bud),...Object.keys(act)])];
 const part=ty=>ids.filter(id=>acct(id).type===ty).sort((x,y)=>acct(x).code.localeCompare(acct(y).code));
 const tot=ty=>part(ty).reduce((s,id)=>({b:s.b+(bud[id]||0),a:s.a+(act[id]||0),n:s.n+(ann[id]||0)}),{b:0,a:0,n:0});
 const row=(id,ty)=>{const bb=bud[id]||0,aa=act[id]||0,v=ty==='revenue'?aa-bb:bb-aa;return tr([esc(acct(id).name)+(bud[id]==null?` <span class="tag neutral">${t('fi_not_budgeted')}</span>`:''),fr(bb),fr(aa),`<span class="${v<0?'fi_neg':''}">${fr(v)}</span>`,ann[id]?Math.round(aa/ann[id]*100)+'%':'—'])};
 const T=(ty,lbl)=>{const x=tot(ty),v=ty==='revenue'?x.a-x.b:x.b-x.a;return tr([lbl,fr(x.b),fr(x.a),`<span class="${v<0?'fi_neg':''}">${fr(v)}</span>`,x.n?Math.round(x.a/x.n*100)+'%':'—'],'fi_totrow')};
 const ri=tot('revenue'),ex=tot('expense');
 const body=`<table class="fi_tbl fi_rtbl">${thd(['',t('fi_budget_ytd'),t('fi_actual_ytd'),t('fi_variance'),t('fi_pct_annual')])}<tbody>
  ${sec(t('fi_income'),5)}${part('revenue').map(id=>row(id,'revenue')).join('')}${T('revenue',t('fi_total_income'))}
  ${sec(t('fi_expenses'),5)}${part('expense').map(id=>row(id,'expense')).join('')}${T('expense',t('fi_total_exp'))}
  ${tr([t('fi_net'),fr(ri.b-ex.b),fr(ri.a-ex.a),fr((ri.a-ex.a)-(ri.b-ex.b)),''],'fi_grand')}</tbody></table>`;
 const pick=bs.length>1?CHIPS(b.id,bs.map(x=>x.id),'fi_chip_bud',id=>bs.find(x=>x.id===id).name):'';
 return pick+repCard(t('fi_r_bva')+' · '+b.name,t('fi_period',{a:fD(p.s),b:fD(p.e)})+(fid?' · '+fund(fid).name:''),body,t('fi_bva_note'))}
function repFunds(p){const rows=M.funds.map(f=>{const r={f,begin:0,inc:0,exp:0,tx:0};for(const x of M.PL){if(x.f!==f.id||x.date>p.e)continue;const a=acct(x.a);if(!['netassets','revenue','expense'].includes(a.type))continue;const v=x.c-x.d;
  if(x.date<p.s)r.begin+=v;else if(a.type==='revenue')r.inc+=v;else if(a.type==='expense')r.exp+=-v;else r.tx+=v}r.end=r.begin+r.inc-r.exp+r.tx;return r}).filter(r=>r.begin||r.inc||r.exp||r.tx||r.f.active);
 const S=k=>rows.reduce((s,r)=>s+r[k],0);
 const body=`<table class="fi_tbl fi_rtbl">${thd([t('fi_fund'),t('fi_begin'),t('fi_income'),t('fi_expenses'),t('fi_transfers_short'),t('fi_end')])}<tbody>
  ${rows.map(r=>tr([`${esc(r.f.name)}<div class="t-body-s muted">${esc(t('fi_nac_'+(r.f.kind==='board'?'board':r.f.nac)))}</div>`,fr(r.begin),fr(r.inc),fr(r.exp),fr(r.tx),fr(r.end)])).join('')}
  ${tr([t('fi_total'),fr(S('begin')),fr(S('inc')),fr(S('exp')),fr(S('tx')),fr(S('end'))],'fi_grand')}</tbody></table>`;
 return repCard(t('fi_r_funds'),t('fi_period',{a:fD(p.s),b:fD(p.e)}),body)}
function repZakat(p){const zf=M.funds.filter(isZakatFund);if(!zf.length)return EV('volunteer_activism','fi_no_zakat_fund','fi_no_zakat_fund_s');
 const cards=zf.map(f=>{let rec=0,dist={},un=0,other=0;for(const x of M.PL){if(x.f!==f.id||x.date<p.s||x.date>p.e)continue;const a=acct(x.a);if(a.type==='revenue')rec+=x.c-x.d;else if(a.type==='expense'){const v=x.d-x.c;if(x.zk)dist[x.zk]=(dist[x.zk]||0)+v;else un+=v}else if(a.type==='netassets')other+=x.c-x.d}
  const td=Object.values(dist).reduce((s,v)=>s+v,0)+un;
  const body=`<table class="fi_tbl fi_rtbl">${thd([t('fi_zk_cat_col'),t('fi_amount')])}<tbody>
   ${tr([t('fi_bal_start'),fr(fundBal(f.id,addDays(p.s,-1)))])}${tr([t('fi_received'),fr(rec)],'fi_totrow')}
   ${sec(t('fi_distributed'),2)}${ZK.map(k=>tr([`${t('fi_zk_'+k)} <span class="muted" lang="ar" dir="rtl">${esc(ZK_AR[k])}</span>`,fr(dist[k]||0)])).join('')}${un?tr([`<span class="fi_neg">${t('fi_zk_none')}</span>`,fr(un)]):''}
   ${tr([t('fi_total_dist'),fr(td)],'fi_totrow')}${other?tr([t('fi_transfers'),fr(other)]):''}${tr([t('fi_bal_end'),fr(fundBal(f.id,p.e))],'fi_grand')}</tbody></table>`;
  return repCard(t('fi_r_zakat')+' · '+f.name,t('fi_period',{a:fD(p.s),b:fD(p.e)}),body,t('fi_zakat_note'))}).join('');
 return cards+`<details class="fi_card fi_zkinfo"><summary class="t-title-s">${t('fi_zk_about')}</summary><p class="t-body-m">${t('fi_zk_about_p')}</p><ol class="t-body-m">${ZK.map(k=>`<li><b>${t('fi_zk_'+k)}</b> (<span lang="ar">${esc(ZK_AR[k])}</span>): ${t('fi_zkd_'+k)}</li>`).join('')}</ol><p class="t-body-s muted">${t('fi_zk_scholar')}</p></details>`}
const ZK_AR={fuqara:'الفقراء',masakin:'المساكين',amilin:'العاملين عليها',muallafah:'المؤلفة قلوبهم',riqab:'في الرقاب',gharimin:'الغارمين',fisabilillah:'في سبيل الله',ibnsabil:'ابن السبيل'};
function repTB(p){const lines=linesIn(p);const by={};for(const x of lines)by[x.a]=(by[x.a]||0)+x.d-x.c;
 const rows=M.accts.filter(a=>by[a.id]);let td=0,tc=0;
 const body=`<table class="fi_tbl fi_rtbl">${thd([t('fi_account'),t('fi_debit'),t('fi_credit')])}<tbody>${rows.map(a=>{const v=by[a.id];if(v>0)td+=v;else tc+=-v;return tr([esc(aName(a.id)),v>0?fm(v):'',v<0?fm(-v):''])}).join('')}${tr([t('fi_total'),fm(td),fm(tc)],'fi_grand')}</tbody></table>`;
 return repCard(t('fi_r_tb'),t('fi_as_of',{d:fD(p.e)}),body)}

/* ---------- setup: accounts, funds, settings ---------- */
const SETS=['accounts','funds','settings'];
function setupTab(){const s=st.chip.set;return CHIPS(s,SETS,'fi_chip_set',k=>t('fi_set_'+k))+({accounts:accountsSet,funds:fundsSet,settings:settingsSet}[s]||accountsSet)()}
function accountsSet(){const mg=canM();
 if(!M.accts.length)return EV('list_alt','fi_e_coa',mg?'fi_e_coa_s':'fi_e_coa_ask',mg?`<div class="btn-row" style="justify-content:center">${BTN('fi_template','auto_awesome','fi_use_template')}${BTN('fi_acct_new','add','fi_add_account',null,'tonal')}</div>`:'');
 return`${mg?`<div class="btn-row" style="margin-top:8px">${BTN('fi_acct_new','add','fi_add_account',null,'tonal')}</div>`:''}${TYPES.map(ty=>{const list=M.accts.filter(a=>a.type===ty);if(!list.length)return'';
  return`<section class="section"><div class="section-h"><h2 class="t-title-s">${t('fi_type_'+ty)}</h2></div><div class="list">${list.map(a=>`<button class="li st" data-act="fi_acct_edit" data-id="${a.id}" ${mg?'':'disabled'}><span class="lead sq lo num fi_code">${esc(a.code)}</span><span class="grow"><div class="t-body-l">${esc(a.name)}${a.last4?` <span class="muted num">••${esc(a.last4)}</span>`:''}</div><div class="t-body-m muted">${esc([a.sub?t('fi_sub_'+a.sub):'',a.type==='expense'&&a.fn?t('fi_fn_'+a.fn):'',a.l9?t('fi_990_short',{l:a.l9}):''].filter(Boolean).join(' · '))}</div></span>${a.active?'':tag('neutral',t('fi_inactive'))}${ty==='asset'||ty==='liability'?`<span class="num t-body-m">${fm(bal(a.id))}</span>`:''}</button>`).join('')}</div></section>`}).join('')}`}
function acctOpen(id,sub){const a=id?M.A[id]:null;st.err={};st.ctx={kind:'acct',id:a?a.id:null};
 st.f=a?{code:a.code,name:a.name,type:a.type,sub:a.sub,fn:a.fn,l9:a.l9,last4:a.last4,active:a.active}:{code:'',name:'',type:sub?'asset':'expense',sub:sub||'',fn:'mgmt',l9:'24',last4:'',active:true};acctDlg()}
function acctDlg(){const f=st.f;const isEdit=!!st.ctx.id;const subs=SUBT[f.type]||[''];
 openDlg(head(t(isEdit?'fi_edit_account':'fi_add_account'))+`<div class="dlg-body"><div class="form" style="padding-top:8px">
  ${isEdit?kv('category',t('fi_acct_type'),esc(t('fi_type_'+f.type))):sel('type',t('fi_acct_type'),TYPES.map(k=>[k,t('fi_type_'+k)]),{help:t('fi_type_help')})}
  <div class="row2">${tf('code',t('fi_acct_no'),{a:'maxlength="10" inputmode="numeric"',help:t('fi_acct_no_help')})}${subs.length>1||subs[0]?sel('sub',t('fi_subtype'),subs.map(k=>[k,t('fi_sub_'+k)])):'<span></span>'}</div>
  ${tf('name',t('fi_acct_name'),{a:'maxlength="80"'})}
  ${isBank({sub:f.sub})?tf('last4',t('fi_last4'),{a:'maxlength="4" inputmode="numeric"',help:t('fi_last4_help')}):''}
  ${f.type==='expense'?`<div class="row2">${sel('fn',t('fi_def_functional'),FUNCS.map(k=>[k,t('fi_fn_'+k)]))}${sel('l9',t('fi_990_line'),L990K.map(k=>[k,k+' · '+L(L990[k])]))}</div>`:''}
  ${isEdit?`<div class="switch-row"><div><div class="t-body-l">${t('fi_active')}</div><div class="t-body-m muted">${t('fi_active_help')}</div></div><button type="button" class="switch ${f.active?'on':''}" data-act="fi_fswitch" data-k="active" role="switch" aria-checked="${!!f.active}" aria-label="${t('fi_active')}"></button></div>`:''}
 </div></div>${foot(t('fi_save'),'fi_acct_save')}`)}
function fundsSet(){const mg=canM();
 return`${mg?`<div class="btn-row" style="margin-top:8px">${BTN('fi_fund_new','add','fi_add_fund_btn',null,'tonal')}</div>`:''}<p class="t-body-m muted fi_note">${ms('info')}<span>${t('fi_funds_help')}</span></p>
 <div class="list">${M.funds.map(f=>`<button class="li st" data-act="fi_fund_edit" data-id="${f.id}" ${mg?'':'disabled'}><span class="lead sq ${isZakatFund(f)?'ter':'lo'}">${ms(isZakatFund(f)?'volunteer_activism':'savings')}</span><span class="grow"><div class="t-body-l">${esc(f.name)}</div><div class="t-body-m muted">${esc(t('fi_kind_'+f.kind)+(f.desc?' · '+f.desc:''))}</div></span>${f.active?nacTag(f):tag('neutral',t('fi_inactive'))}<span class="num t-body-m">${fm(fundBal(f.id))}</span></button>`).join('')||`<div class="empty">${t('fi_no_funds')}</div>`}</div>`}
function fundOpen(id){const f=id?M.F[id]:null;st.err={};st.ctx={kind:'fund',id:f?f.id:null};st.f=f?{name:f.name,kind:f.kind,nac:f.nac,desc:f.desc,active:f.active}:{name:'',kind:'purpose',nac:'with',desc:'',active:true};fundDlg()}
function fundDlg(){const f=st.f;
 openDlg(head(t(st.ctx.id?'fi_edit_fund':'fi_add_fund_btn'))+`<div class="dlg-body"><div class="form" style="padding-top:8px">
  ${tf('name',t('fi_fund_name'),{a:'maxlength="80"'})}
  ${sel('kind',t('fi_fund_kind'),KINDS.map(k=>[k,t('fi_kind_'+k)]),{help:t('fi_kindd_'+f.kind)})}
  ${f.kind==='sadaqah'?sel('nac',t('fi_nac'),['without','with'].map(k=>[k,t('fi_nac_'+k)]),{help:t('fi_nac_help')}):kv('gavel',t('fi_nac'),esc(t('fi_nac_'+(f.kind==='board'?'board':KIND_NAC[f.kind]))))}
  ${tf('desc',t('fi_fund_desc'))}
  ${st.ctx.id?`<div class="switch-row"><div><div class="t-body-l">${t('fi_active')}</div><div class="t-body-m muted">${t('fi_active_help')}</div></div><button type="button" class="switch ${f.active?'on':''}" data-act="fi_fswitch" data-k="active" role="switch" aria-checked="${!!f.active}" aria-label="${t('fi_active')}"></button></div>`:''}
 </div></div>${foot(t('fi_save'),'fi_fund_save')}`)}
function settingsSet(){const c=M.cfg,mg=canM();
 return`<div class="fi_card" style="margin-top:12px"><h2 class="t-title-m fi_h">${t('fi_prefs')}</h2>
  ${kv('calendar_month',t('fi_fy_start'),esc(monName(c.fyStartMonth-1,true)))}${kv('approval',t('fi_threshold'),esc(c.approvalThreshold?t('fi_threshold_v',{a:fm(c.approvalThreshold)}):t('fi_threshold_all')))}${kv('account_tree',t('fi_ap_acct'),esc(c.apAccount?aName(c.apAccount.id):t('fi_not_set')))}
  ${mg?`<div class="btn-row">${BTN('fi_cfg_edit','edit','fi_edit',null,'tonal')}</div>`:`<p class="t-body-m muted">${t('fi_manage_only')}</p>`}</div>
 <div class="fi_card" style="margin-top:12px"><h2 class="t-title-m fi_h">${t('fi_close_books')}</h2><p class="t-body-m muted" style="margin:0 0 8px">${t('fi_close_help')}</p>
  ${kv('lock',t('fi_locked_through'),esc(c.lockedThrough?fD(c.lockedThrough):t('fi_all_open')))}
  ${mg?`<div class="btn-row">${c.lockedThrough?`<button class="btn text st" data-act="fi_reopen_all">${t('fi_reopen_all')}</button>`:''}${BTN('fi_close_wz','lock_clock','fi_mc_start',null,'tonal')}</div>`:''}</div>`}
function cfgDlg(open){const c=M.cfg;if(open){st.err={};st.ctx={kind:'cfg'};st.f={fy:String(c.fyStartMonth),th:inAmt(c.approvalThreshold),ap:c.apAccount?c.apAccount.id:''}}
 openDlg(head(t('fi_prefs'))+`<div class="dlg-body"><div class="form" style="padding-top:8px">
  ${sel('fy',t('fi_fy_start'),[...Array(12)].map((_,i)=>[String(i+1),monName(i,true)]),{help:t('fi_fy_help')})}
  ${amtF('th',t('fi_threshold'),{help:t('fi_threshold_help')})}
  ${sel('ap',t('fi_ap_acct'),acctOpts(a=>a.type==='liability',t('fi_pick_account')),{help:t('fi_ap_help')})}
 </div></div>${foot(t('fi_save'),'fi_cfg_save')}`)}
/* ---------- guided wizards (MH.wizard) ----------
   Setup is modeled on the Aplos getting-started checklist and QuickBooks/Xero setup assistants: fiscal year →
   chart of accounts → funds → bank accounts → opening balances → review. Opening balances follow the Aplos and
   QuickBooks rule of entering each bank's balance from a statement date and saying which fund owns the money.
   Entering a bill follows Xero/QuickBooks bills (who, what for, attach the document, submit for approval).
   Month-end close follows the QuickBooks "close the books" routine: reconcile every bank account, clear open
   items, review the reports, then lock the period. */
const WZ_={};
const BF=[];/* receipt files picked in the bill wizard (kept outside the wizard values: Blobs cannot be copied as JSON) */
const MONTHS=()=>[...Array(12)].map((_,i)=>[String(i+1),monName(i,true)]);
const FUND_TPL=[['general',P('General fund','الصندوق العام')],['board',P('Operating reserve','الاحتياطي التشغيلي')],['zakat',P('Zakat al-mal','زكاة المال')],['fitr',P('Zakat al-fitr','زكاة الفطر')],['sadaqah',P('Sadaqah for the needy','صدقات للمحتاجين')],['purpose',P('Building fund','صندوق البناء')],['perpetual',P('Waqf endowment','الوقف')]];
const BANK_TPL=[['1000',P('Operating checking','الحساب الجاري التشغيلي'),'bank',true],['1010',P('Savings','حساب التوفير'),'bank',false],['1050',P('Cash on hand and petty cash','النقد في الصندوق والنثرية'),'cash',true]];
const wsw=(id,on,lbl,sub,dis)=>`<div class="switch-row"><div><div class="t-body-l">${esc(lbl)}</div>${sub?`<div class="t-body-m muted">${esc(sub)}</div>`:''}</div><button type="button" id="${id}" class="switch ${on?'on':''}" data-act="fi_wsw" role="switch" aria-checked="${!!on}" aria-label="${esc(lbl)}" ${dis?'disabled':''}></button></div>`;
const werr=m=>m?`<div class="si-err" role="alert">${ms('error')}<span>${esc(m)}</span></div>`:'';
const amtAttrs='inputmode="decimal" placeholder="0.00" autocomplete="off"';
const lastMonthEnd=()=>{const n=new Date();return isoD(new Date(n.getFullYear(),n.getMonth(),0))};
/* Reopen a wizard on a given step (used when a scan or another dialog replaced it). */
function wzReopenAt(w,stepId){w.discard();w.open(JSON.parse(JSON.stringify(w.v)));const i=w.steps().findIndex(s=>s.id===stepId);if(i>0){w.i=i;w.draw()}}

/* ---- opening balances: shared by the setup wizard and the stand-alone wizard ---- */
const obAmt=s=>s===''||s==null?0:cents(s);
function obTotals(v,bl,fl){const b=bl.reduce((s,x)=>s+(obAmt(v.obB[x.k])||0),0),f=fl.reduce((s,x)=>s+(obAmt(v.obF[x.k])||0),0);return{b,f}}
function obTotHtml(v,bl,fl,part){const{b,f}=obTotals(v,bl,fl);
 return`<span>${t('fi_ob_bank_total')} <b class="num">${fm(b)}</b></span>${part==='banks'?'':`<span>${t('fi_ob_fund_total')} <b class="num">${fm(f)}</b></span>${b===f?(b?tag('ok',t('fi_balanced'),'check_circle'):''):tag('bad',t('fi_off_by',{a:fm(Math.abs(b-f))}))}`}`}
function obBody(v,e,bl,fl,part){let h='';
 if(part!=='funds')h+=MH.field({id:'fi_w_obd',label:t('fi_ob_date'),kind:'date',value:v.obDate,err:e.obDate,help:t('fi_ob_date_help')})+
  `<div class="t-label-l">${t('fi_ob_banks')}</div>`+(bl.length?bl.map(x=>MH.field({id:'fi_ob_b_'+x.k,label:x.label,value:v.obB[x.k]||'',err:e['b'+x.k],attrs:amtAttrs})).join(''):`<div class="empty">${t('fi_no_banks')}</div>`);
 if(part!=='banks')h+=`<div class="t-label-l">${t('fi_ob_funds')}</div><p class="t-body-s muted" style="margin:0">${t('fi_ob_funds_help')}</p>`+fl.map(x=>MH.field({id:'fi_ob_f_'+x.k,label:x.label,value:v.obF[x.k]||'',err:e['f'+x.k],attrs:amtAttrs})).join('');
 return h+`<div class="fi_tot" id="fi_ob_tot" aria-live="polite">${obTotHtml(v,bl,fl,part)}</div>`+werr(e._)}
function obRead(v,bl,fl,part){const o={obB:{...v.obB},obF:{...v.obF}};if(part!=='funds'){o.obDate=MH.val('fi_w_obd');bl.forEach(x=>{const r=MH.val('fi_ob_b_'+x.k);if(r!==undefined)o.obB[x.k]=r})}
 if(part!=='banks')fl.forEach(x=>{const r=MH.val('fi_ob_f_'+x.k);if(r!==undefined)o.obF[x.k]=r});return o}
function obValidate(v,bl,fl,part,dateCheck){const e={};
 if(part!=='funds'){const de=dateCheck(v.obDate);if(de)e.obDate=de;bl.forEach(x=>{const a=obAmt(v.obB[x.k]);if(isNaN(a)||a>1e9)e['b'+x.k]=t('fi_e_ob_amt')})}
 if(part!=='banks'){fl.forEach(x=>{const a=obAmt(v.obF[x.k]);if(isNaN(a)||a>1e9)e['f'+x.k]=t('fi_e_ob_amt')});
  if(!Object.keys(e).length){const{b,f}=obTotals(v,bl,fl);if(b!==f)e._=t('fi_e_ob_match',{b:fm(b),f:fm(f)})}}
 return Object.keys(e).length?e:null}
function obSummary(v,bl,fl,part){const rows=[];if(part!=='funds'){rows.push([t('fi_ob_date'),esc(fD(v.obDate))]);bl.forEach(x=>{const a=obAmt(v.obB[x.k]);if(a)rows.push([x.label,`<span class="num">${fm(a)}</span>`])})}
 if(part!=='banks')fl.forEach(x=>{const a=obAmt(v.obF[x.k]);if(a)rows.push([x.label,`<span class="num">${fm(a)}</span>`])});
 if(rows.length===(part!=='funds'?1:0))rows.push([t('fi_ob_amounts'),esc(t('fi_ob_none'))]);return rows}
/* Split each bank balance across the funds that own the money (greedy), so every line carries a fund.
   Debit the bank, credit net assets (without or with donor restrictions, by the fund's class). */
function obLines(pairsB,pairsF,naFor){const out=[],b=pairsB.map(x=>({...x})),f=pairsF.map(x=>({...x}));let i=0,j=0;
 while(i<b.length&&j<f.length){if(b[i].amt<=0){i++;continue}if(f[j].amt<=0){j++;continue}const m=Math.min(b[i].amt,f[j].amt);
  out.push({accountId:b[i].id,fundId:f[j].id,debit:m,credit:0,functional:'',zakatCat:''});b[i].amt-=m;f[j].amt-=m}
 pairsF.filter(x=>x.amt>0).forEach(x=>out.push({accountId:naFor(x),fundId:x.id,debit:0,credit:x.amt,functional:'',zakatCat:''}));return out}
const naPick=(accts,nac)=>{const want=nac==='with'?'3500':'3000';const a=accts.find(x=>x.code===want&&x.active&&x.acctType==='netassets')||accts.find(x=>x.acctType==='netassets'&&x.active);return a?a.id:''};
let obCtx=null;/* {w, bl, fl, part} of the wizard step showing opening balances, for live totals */

/* ---- 1. First-time setup ---- */
const setupBanks=v=>v.banks.map((b,i)=>({...b,i})).filter(b=>b.on&&String(b.name||'').trim());
const setupFunds=v=>FUND_TPL.filter(([k])=>v.funds[k]);
function setupWizard(){const bl=v=>setupBanks(v).map(b=>({k:b.k,label:b.name})),fl=v=>setupFunds(v).map(([k,n])=>({k,label:L(n)}));
 return WZ_.setup=MH.wizard({id:'finance.setup',title:t('fi_setup_btn'),finishLabel:t('fi_setup_go'),
  initial:{fy:'1',th:'1000.00',tpl:'std',funds:Object.fromEntries(FUND_TPL.map(([k])=>[k,true])),banks:BANK_TPL.map(([k,n,sub,on])=>({k,name:L(n),last4:'',on,sub})),obDate:lastMonthEnd(),obB:{},obF:{}},
  steps:[
   {id:'basics',title:t('fi_wz_basics'),sub:t('fi_wz_basics_s'),
    render:(v,e)=>MH.field({id:'fi_w_fy',label:t('fi_fy_start'),kind:'select',value:v.fy,options:MONTHS(),help:t('fi_fy_help'),autofocus:true})+MH.field({id:'fi_w_th',label:t('fi_threshold'),value:v.th,err:e.th,help:t('fi_threshold_help'),attrs:amtAttrs}),
    read:()=>({fy:MH.val('fi_w_fy'),th:MH.val('fi_w_th')}),
    validate:v=>{const c=cents(v.th);return isNaN(c)||c>1e9?{th:t('fi_e_amount')}:null},
    summary:v=>[[t('fi_fy_start'),esc(monName(+v.fy-1,true))],[t('fi_threshold'),esc(cents(v.th)?t('fi_threshold_v',{a:fm(cents(v.th))}):t('fi_threshold_all'))]]},
   {id:'coa',title:t('fi_wz_coa'),sub:t('fi_wz_coa_s'),
    render:v=>`<div class="fi_opts" role="radiogroup" aria-label="${esc(t('fi_wz_coa'))}">${[['std','auto_awesome','fi_use_template','fi_template_help'],['own','edit_note','fi_wz_own','fi_wz_own_s']].map(([k,ic,l,s2])=>`<button type="button" class="fi_opt st ${v.tpl===k?'on':''}" role="radio" aria-checked="${v.tpl===k}" data-act="fi_wtpl" data-v="${k}"><span class="lead sq ${v.tpl===k?'pri':'lo'}">${ms(ic)}</span><span class="grow"><span class="t-body-l">${t(l)}</span><span class="t-body-s muted">${t(s2)}</span></span>${v.tpl===k?ms('check_circle','fill fi_optck'):''}</button>`).join('')}</div>`,
    summary:v=>[[t('fi_wz_coa'),esc(t(v.tpl==='std'?'fi_use_template':'fi_wz_own'))]]},
   {id:'funds',title:t('fi_wz_funds'),sub:t('fi_wz_funds_s'),
    render:v=>FUND_TPL.map(([k,n])=>wsw('fi_w_fd_'+k,v.funds[k],L(n),t('fi_kindd_'+k)+(k==='general'?' · '+t('fi_wz_required'):''),k==='general')).join('')+`<p class="t-body-s muted">${t('fi_wz_funds_more')}</p>`,
    read:()=>({funds:Object.fromEntries(FUND_TPL.map(([k])=>[k,k==='general'||!!MH.val('fi_w_fd_'+k)]))}),
    summary:v=>[[t('fi_set_funds'),esc(setupFunds(v).map(([,n])=>L(n)).join(', '))]]},
   {id:'banks',title:t('fi_wz_banks'),sub:t('fi_wz_banks_s'),
    render:(v,e)=>v.banks.map((b,i)=>{const tplRow=/^\d+$/.test(b.k);return`<div class="fi_wbank ${b.on?'':'off'}">
      <div class="fi_wbank_h">${tplRow?`<button type="button" id="fi_w_bo_${i}" class="switch ${b.on?'on':''}" data-act="fi_wbank_on" data-i="${i}" role="switch" aria-checked="${!!b.on}" aria-label="${esc(t('fi_wz_use_acct',{n:b.name||''}))}"></button>`:`<button type="button" class="icon-btn st" data-act="fi_wbank_del" data-i="${i}" aria-label="${t('fi_remove_line')}" title="${t('fi_remove_line')}">${ms('delete')}</button>`}<span class="t-label-l muted">${esc(t(b.sub==='cash'?'fi_sub_cash':'fi_sub_bank'))}</span></div>
      ${b.on?`<div class="row2">${MH.field({id:'fi_w_bn_'+i,label:t('fi_acct_name'),value:b.name,err:e['bn'+i],attrs:'maxlength="80"'})}${b.sub==='cash'?'<span></span>':MH.field({id:'fi_w_bl_'+i,label:t('fi_last4'),value:b.last4,err:e['bl'+i],help:t('fi_last4_help'),attrs:'maxlength="4" inputmode="numeric" autocomplete="off"'})}</div>`:''}</div>`}).join('')+
     `<div><button class="btn text has-icon st" data-act="fi_wbank_add">${ms('add')}${t('fi_add_bank')}</button></div>`+werr(e._),
    read:v=>({banks:v.banks.map((b,i)=>({...b,on:/^\d+$/.test(b.k)?!!MH.val('fi_w_bo_'+i):true,name:MH.val('fi_w_bn_'+i)??b.name,last4:MH.val('fi_w_bl_'+i)??b.last4}))}),
    validate:v=>{const e={};v.banks.forEach((b,i)=>{if(!b.on)return;if(String(b.name||'').trim().length<2)e['bn'+i]=t('fi_e_name');if(b.last4&&!/^\d{4}$/.test(b.last4))e['bl'+i]=t('fi_e_last4')});if(!v.banks.some(b=>b.on))e._=t('fi_e_wz_bank');return Object.keys(e).length?e:null},
    summary:v=>setupBanks(v).map(b=>[t(b.sub==='cash'?'fi_sub_cash':'fi_sub_bank'),esc(b.name+(b.last4?' ••'+b.last4:''))])},
   {id:'opening',title:t('fi_wz_opening'),sub:t('fi_wz_opening_s'),skip:v=>v.tpl!=='std',
    render:(v,e,w)=>{obCtx={w,bl:()=>bl(w.v),fl:()=>fl(w.v),part:'both'};return obBody(v,e,bl(v),fl(v),'both')},
    read:v=>obRead(v,bl(v),fl(v),'both'),
    validate:v=>obValidate(v,bl(v),fl(v),'both',s=>pD(s)?'':t('fi_e_date')),
    summary:v=>obSummary(v,bl(v),fl(v),'both')}],
  onFinish:setupFinish})}
async function setupFinish(v){
 await MH.db.m('FiSetup',{fyStartMonth:+v.fy,approvalThreshold:cents(v.th)});/* a failure here keeps the wizard open with its message */
 let warn='';
 try{
  if(v.tpl==='std')await MH.db.m('FiAdoptTemplate',{});
  let d=await MH.db.q('FiData',{});
  for(const[k,n]of FUND_TPL){const f=d.fiFunds.find(x=>x.kind===k);
   if(v.tpl==='std'){if(f&&!v.funds[k])await MH.db.m('FiUpdateFund',{id:f.id,name:f.name,kind:f.kind,netAssetClass:f.netAssetClass,description:f.description||null,active:false})}
   else if(v.funds[k]&&!f)await MH.db.m('FiCreateFund',{name:L(n),kind:k,netAssetClass:KIND_NAC[k],description:null})}
  const used=new Set(d.fiAccounts.map(a=>a.code));const nextCode=()=>{let c=1000;while(used.has(String(c)))c+=10;used.add(String(c));return String(c)};
  for(const b of v.banks){const name=String(b.name||'').trim(),last4=b.sub==='cash'?'':String(b.last4||'');const a=/^\d+$/.test(b.k)?d.fiAccounts.find(x=>x.code===b.k):null;
   if(a){if(!b.on)await MH.db.m('FiUpdateAccount',{id:a.id,code:a.code,name:a.name,subtype:a.subtype,functional:a.functional,irs990Line:a.irs990Line,last4:a.last4||'',active:false});
    else if(name!==a.name||last4!==(a.last4||''))await MH.db.m('FiUpdateAccount',{id:a.id,code:a.code,name,subtype:a.subtype,functional:a.functional,irs990Line:a.irs990Line,last4,active:true})}
   else if(b.on&&name.length>=2){const r=await MH.db.m('FiCreateAccount',{code:nextCode(),name,acctType:'asset',subtype:b.sub||'bank',functional:'',irs990Line:'',last4});b.id=r.fiAccount_insert.id}}
  const {b:tot}=obTotals(v,setupBanks(v).map(x=>({k:x.k})),[]);
  if(v.tpl==='std'&&tot>0){d=await MH.db.q('FiData',{});
   const pb=setupBanks(v).map(b=>({id:b.id||(d.fiAccounts.find(x=>x.code===b.k)||{}).id,amt:obAmt(v.obB[b.k])||0})).filter(x=>x.id);
   const pf=setupFunds(v).map(([k])=>{const f=d.fiFunds.find(x=>x.kind===k);return f?{id:f.id,nac:f.netAssetClass,amt:obAmt(v.obF[k])||0}:null}).filter(Boolean);
   await writeJournal({txnDate:v.obDate,memo:t('fi_ob_memo'),source:'opening'},obLines(pb,pf,x=>naPick(d.fiAccounts,x.nac)),true)}}
 catch(e){warn=e.message||t('genericErr')}
 obCtx=null;MH.invalidate('finance.');st.tab='overview';st.page='main';render();
 snack(warn?t('fi_setup_partial',{m:warn}):t('fi_setup_ok'),warn?'warning':'check_circle');return true}

/* ---- 2. Opening balances (stand-alone, after setup) ---- */
function openingWizard(){const bl=()=>banks().map(a=>({k:a.id,label:a.name+(a.last4?' ••'+a.last4:'')})),fl=()=>M.funds.filter(f=>f.active).map(f=>({k:f.id,label:f.name}));
 const prior=M.js.find(j=>j.src==='opening'&&j.status==='posted');
 const step=(part,id,title,sub)=>({id,title,sub,render:(v,e,w)=>{obCtx={w,bl,fl,part};return(part==='banks'&&prior?`<p class="t-body-m fi_note">${ms('info')}<span>${esc(t('fi_ob_exists',{d:fD(prior.date)}))}</span></p>`:'')+obBody(v,e,bl(),fl(),part)},
  read:v=>obRead(v,bl(),fl(),part),validate:v=>{const e=obValidate(v,bl(),fl(),part,s=>dateErr(s));if(e)return e;
   if(part==='banks'&&!obTotals(v,bl(),[]).b)return{_:t('fi_e_ob_zero')};
   if(part==='funds'&&fl().some(x=>obAmt(v.obF[x.k])>0&&!naPick(M.accts.map(a=>({...a,acctType:a.type})),fund(x.k).nac)))return{_:t('fi_e_ob_na')};return null},
  summary:v=>obSummary(v,bl(),fl(),part)});
 return WZ_.opening=MH.wizard({id:'finance.opening',title:t('fi_wz_opening'),finishLabel:t('fi_ob_save'),initial:{obDate:lastMonthEnd(),obB:{},obF:{}},
  steps:[step('banks','banks',t('fi_ob_banks'),t('fi_wz_opening_s')),step('funds','funds',t('fi_ob_funds'),t('fi_ob_funds_help'))],
  onFinish:async(v,btn)=>{const accts=M.accts.map(a=>({...a,acctType:a.type}));
   const pb=bl().map(x=>({id:x.k,amt:obAmt(v.obB[x.k])||0})),pf=fl().map(x=>({id:x.k,nac:fund(x.k).nac,amt:obAmt(v.obF[x.k])||0}));
   try{await writeJournal({txnDate:v.obDate,memo:t('fi_ob_memo'),source:'opening'},obLines(pb,pf,x=>naPick(accts,x.nac)),true)}
   catch(e){fresh();if(e.draftId){snack(t('fi_left_draft',{m:e.message}),'warning');obCtx=null;return true}throw e}
   obCtx=null;fresh();snack(t('fi_ob_ok',{a:fm(obTotals(v,bl(),[]).b)}));render();return true}})}

/* ---- 3. Enter a bill or a reimbursement request, with the receipt ---- */
const billFiles=v=>v.tok?BF.filter(f=>f.tok===v.tok):[];
const kb=n=>n>=1048576?(n/1048576).toFixed(1)+' MB':Math.max(1,Math.round(n/1024))+' KB';
function billWizard(kind){
 return WZ_.bill=MH.wizard({id:'finance.bill',title:t('fi_bill_wz'),finishLabel:t('fi_submit'),
  initial:{kind,payee:'',amt:'',ref:'',date:today(),due:kind==='bill'?addDays(today(),30):'',a:'',f:lastFund(),fn:'',zk:'',memo:'',paper:false,tok:''},
  steps:[
   {id:'who',title:t('fi_wb_who'),sub:t('fi_wb_who_s'),
    render:(v,e)=>{const re=v.kind==='reimb';return`<div class="seg full" role="group">${['bill','reimb'].map(k=>`<button type="button" class="st ${v.kind===k?'on':''}" aria-pressed="${v.kind===k}" data-act="fi_wbkind" data-v="${k}">${v.kind===k?ms('check'):''}${t(k==='bill'?'fi_bill':'fi_reimb')}</button>`).join('')}</div>
     ${MH.field({id:'fi_wb_payee',label:t(re?'fi_reimb_who':'fi_vendor'),value:v.payee,err:e.payee,help:re?t('fi_reimb_who_help'):t('fi_wb_vendor_help'),autofocus:true,attrs:'maxlength="120" autocomplete="off"'})}
     <div class="row2">${MH.field({id:'fi_wb_amt',label:t('fi_amount'),value:v.amt,err:e.amt,attrs:amtAttrs})}${MH.field({id:'fi_wb_ref',label:t(re?'fi_ref_opt':'fi_invoice_no'),value:v.ref,attrs:'maxlength="60"'})}</div>
     <div class="row2">${MH.field({id:'fi_wb_date',label:t(re?'fi_spent_on':'fi_bill_date'),kind:'date',value:v.date,err:e.date})}${re?'<span></span>':MH.field({id:'fi_wb_due',label:t('fi_due_date'),kind:'date',value:v.due,err:e.due,help:t('fi_wb_due_help')})}</div>`},
    read:v=>({payee:MH.val('fi_wb_payee'),amt:MH.val('fi_wb_amt'),ref:MH.val('fi_wb_ref'),date:MH.val('fi_wb_date'),due:v.kind==='bill'?MH.val('fi_wb_due'):''}),
    validate:v=>{const e={};const a=cents(v.amt);if(String(v.payee||'').length<2)e.payee=t(v.kind==='reimb'?'fi_e_who':'fi_e_vendor');if(!(a>0)||a>1e9)e.amt=t('fi_e_amount');
     if(!pD(v.date))e.date=t('fi_e_date');else if(v.date>today())e.date=t('fi_e_future');if(v.due&&pD(v.date)&&v.due<v.date)e.due=t('fi_e_due');return Object.keys(e).length?e:null},
    summary:v=>[[t('fi_wb_type'),esc(t(v.kind==='reimb'?'fi_reimb':'fi_bill'))],[t(v.kind==='reimb'?'fi_reimb_who':'fi_vendor'),esc(v.payee)],[t('fi_amount'),`<span class="num">${fm(cents(v.amt))}</span>`],v.ref?[t('fi_ref'),esc(v.ref)]:null,[t(v.kind==='reimb'?'fi_spent_on':'fi_bill_date'),esc(fD(v.date))],v.due?[t('fi_due_date'),esc(fD(v.due))]:null]},
   {id:'what',title:t('fi_wb_what'),sub:t('fi_wb_what_s'),
    render:(v,e)=>{const a=M.A[v.a],zk=isZakatFund(M.F[v.f]);const grp=acctOpts(x=>x.type==='expense',t('fi_pick_expense'));
     return`<label class="tf ${e.a?'err':''}"><select id="fi_wb_a" data-autofocus aria-invalid="${!!e.a}">${optHtml(grp,v.a)}</select><span class="lbl">${t('fi_exp_acct')}</span><span class="trail">${ms('arrow_drop_down')}</span>${help(e.a)}</label>
      <div class="row2">${MH.field({id:'fi_wb_f',label:t('fi_fund'),kind:'select',value:v.f,options:fundOpts(),err:e.f})}${a?MH.field({id:'fi_wb_fn',label:t('fi_functional'),kind:'select',value:v.fn||a.fn||'mgmt',options:FUNCS.map(k=>[k,t('fi_fn_'+k)]),help:t('fi_fn_help')}):'<span></span>'}</div>
      ${zk?MH.field({id:'fi_wb_zk',label:t('fi_zakat_cat'),kind:'select',value:v.zk,options:[['',t('fi_pick_zk')],...ZK.map(k=>[k,t('fi_zk_'+k)])],err:e.zk,help:t('fi_zk_help')}):''}
      ${MH.field({id:'fi_wb_memo',label:t(v.kind==='reimb'?'fi_what_for':'fi_memo'),kind:'textarea',value:v.memo,optional:v.kind!=='reimb',err:e.memo,attrs:'maxlength="500"'})}`},
    read:v=>({a:MH.val('fi_wb_a')??v.a,f:MH.val('fi_wb_f')??v.f,fn:MH.val('fi_wb_fn')??v.fn,zk:MH.val('fi_wb_zk')??'',memo:MH.val('fi_wb_memo')??v.memo}),
    validate:v=>{const e={};if(!M.A[v.a])e.a=t('fi_e_line_acct');if(!M.F[v.f])e.f=t('fi_e_line_fund');else if(isZakatFund(M.F[v.f])&&!v.zk)e.zk=t('fi_e_line_zk');if(v.kind==='reimb'&&String(v.memo||'').length<3)e.memo=t('fi_e_what_for');return Object.keys(e).length?e:null},
    summary:v=>[[t('fi_exp_acct'),esc(M.A[v.a]?aName(v.a):'')],[t('fi_fund'),esc(M.F[v.f]?fund(v.f).name+(v.zk?' · '+t('fi_zk_'+v.zk):''):'')],[t('fi_functional'),esc(M.A[v.a]?t('fi_fn_'+(v.fn||acct(v.a).fn||'mgmt')):'')],v.memo?[t(v.kind==='reimb'?'fi_what_for':'fi_memo'),esc(v.memo)]:null]},
   {id:'receipt',title:t('fi_receipt_t'),sub:t('fi_receipt_s'),
    render:(v,e)=>{const fs=billFiles(v);const up=!!(MH.files&&MH.files.upload);
     return`${up?`<div class="btn-row fi_wb_btns"><button type="button" class="btn tonal has-icon st" data-act="fi_wb_pick" data-autofocus>${ms('upload_file')}${t('fi_rcpt_choose')}</button><button type="button" class="btn outlined has-icon st" data-act="fi_wb_scan">${ms('document_scanner')}${t('fi_rcpt_scan')}</button><input type="file" id="fi_wb_file" accept="application/pdf,image/jpeg,image/png,image/gif,image/webp,image/heic" multiple hidden></div>`:''}
      ${fs.length?`<div class="list">${fs.map(f=>`<div class="li"><span class="lead sq lo">${ms(/pdf/.test(f.type)?'picture_as_pdf':'image')}</span><span class="grow"><div class="t-body-l">${esc(f.name)}</div><div class="t-body-m muted num">${esc(kb(f.size)+(f.source==='scan'?' · '+t('fi_rcpt_scanned'):''))}</div></span><button type="button" class="icon-btn st" data-act="fi_wb_rm" data-id="${f.id}" aria-label="${esc(t('fi_rcpt_remove',{n:f.name}))}" title="${esc(t('fi_rcpt_remove',{n:f.name}))}">${ms('close')}</button></div>`).join('')}</div>`:''}
      ${wsw('fi_w_paper',v.paper,t(v.kind==='reimb'?'fi_receipt_kept':'fi_bill_kept'),t(v.kind==='reimb'?'fi_receipt_help':'fi_wb_paper_help'))}${werr(e.rcpt)}`},
    read:()=>({paper:!!MH.val('fi_w_paper')}),
    validate:v=>v.kind==='reimb'&&!v.paper&&!billFiles(v).length?{rcpt:t('fi_e_rcpt')}:null,
    summary:v=>{const fs=billFiles(v);return[[t('fi_receipt_t'),esc([fs.length?t('fi_rcpt_n',{n:fs.length}):'',v.paper?t('fi_paper_yes'):''].filter(Boolean).join(' · ')||t('fi_no'))]]}}],
  review:{render:v=>`<p class="t-body-m fi_note">${ms(cents(v.amt)>=M.cfg.approvalThreshold?'group':'approval')}<span>${esc(cents(v.amt)>=M.cfg.approvalThreshold?t('fi_threshold_note',{a:fm(M.cfg.approvalThreshold)}):t('fi_wb_one_ok'))}</span></p>`},
  onFinish:billFinish})}
async function billFinish(v,btn){const a=M.A[v.a],fd=M.F[v.f];const amt=cents(v.amt);const fs=billFiles(v);
 const vars={kind:v.kind,payee:String(v.payee).trim(),ref:String(v.ref||'').trim()||null,billDate:v.date,dueDate:v.kind==='bill'&&v.due?v.due:null,amount:amt,memo:String(v.memo||'').trim()||null,expenseAccountId:a.id,fundId:fd.id,functional:v.fn||a.fn||'mgmt',zakatCat:isZakatFund(fd)?v.zk:'',hasReceipt:!!(v.paper||fs.length)};
 const r=await MH.mutate('FiSubmitBill',vars,{btn,refresh:['finance.']});if(!r)return null;
 remember({fund:fd.id});st.tab='bills';st.chip.bill='submitted';st.page='main';
 const id=r.fiBill_insert.id;let up=0,fail='';
 for(const f of fs){try{await MH.files.upload({module:'finance',entity:'bill',entityId:id},f.blob,{name:f.name,source:f.source,sensitive:false});up++}catch(e){fail=e.message||t('genericErr')}}
 for(let i=BF.length-1;i>=0;i--)if(BF[i].tok===v.tok)BF.splice(i,1);
 const base=amt>=M.cfg.approvalThreshold?t('fi_bill_sent_big'):t('fi_bill_sent');
 if(fail)snack(t('fi_rcpt_fail',{s:base,m:fail}),'warning');else snack(up?t('fi_rcpt_ok',{s:base,n:up}):base,'check_circle');
 render();return r}
function billAddFiles(list,source){const w=WZ_.bill;if(!w)return;if(!w.v.tok)w.v.tok='b'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
 const max=(MH.files&&MH.files.limits&&MH.files.limits.maxBytes)||20971520;
 for(const f of list){if(f.size>max){snack(t('fi_rcpt_big'),'error');continue}BF.push({id:'f'+Math.random().toString(36).slice(2,9),tok:w.v.tok,blob:f,name:f.name||'receipt.pdf',type:f.type||'',size:f.size,source})}
 if(MH.dlgIsOpen()&&MH.$('#dlg .wz-body[data-step="receipt"]')){w.read();w.draw()}else wzReopenAt(w,'receipt')}

/* ---- 4. Month-end close ---- */
const mcLines=to=>M.PL.filter(x=>x.date<=to);
function mcUnrec(to){return banks(true).filter(a=>mcLines(to).some(x=>x.a===a.id)).filter(a=>{const lr=lastRecon(a.id);return!(lr&&lr.date>=to)})}
function mcOpen(to){return{drafts:drafts().filter(j=>j.date<=to),pend:pendingBills().filter(b=>b.date<=to)}}
function mcMonth(to){const d=pD(to);const from=isoD(new Date(d.getFullYear(),d.getMonth(),1));let inc=0,exp=0;
 for(const x of M.PL){if(x.date<from||x.date>to)continue;const a=acct(x.a);if(a.type==='revenue')inc+=x.c-x.d;else if(a.type==='expense')exp+=x.d-x.c}
 const cash=banks(true).reduce((s,a)=>s+bal(a.id,{to}),0);const zk=M.funds.filter(isZakatFund).reduce((s,f)=>s+fundBal(f.id,to),0);return{from,inc,exp,cash,zk}}
const goBtn=(what,data,lbl,ic,cls='text')=>`<button type="button" class="btn ${cls} has-icon st" data-act="fi_mc_go" ${dataAttrs({w:what,...data})}>${ms(ic)}${esc(lbl)}</button>`;
function closeWizard(){const lt=lockedThrough();
 return WZ_.close=MH.wizard({id:'finance.close',title:t('fi_mc_title'),finishLabel:t('fi_mc_finish'),initial:{date:lastMonthEnd(),ackR:false,ackO:false},
  steps:[
   {id:'period',title:t('fi_mc_period'),sub:t('fi_mc_period_s'),
    render:(v,e)=>MH.field({id:'fi_w_mcd',label:t('fi_close_through'),kind:'date',value:v.date,err:e.date,autofocus:true,help:lt?t('fi_mc_now',{d:fD(lt)}):t('fi_all_open')}),
    read:()=>({date:MH.val('fi_w_mcd')}),
    validate:v=>!pD(v.date)?{date:t('fi_e_date')}:v.date>today()?{date:t('fi_e_future_close')}:null,
    summary:v=>[[t('fi_close_through'),esc(fD(v.date))]]},
   {id:'bank',title:t('fi_mc_bank'),sub:t('fi_mc_bank_s'),
    render:(v,e)=>{const u=mcUnrec(v.date);const bk=banks(true).filter(a=>mcLines(v.date).some(x=>x.a===a.id));
     return`<div class="list">${bk.map(a=>{const ok=!u.includes(a),lr=lastRecon(a.id),orr=openRecon(a.id);return`<div class="li"><span class="lead sq ${ok?'pri':'hi'}">${ms(ok?'task_alt':'pending')}</span><span class="grow"><div class="t-body-l">${esc(a.name)}</div><div class="t-body-m muted">${esc(orr?t('fi_recon_inprog'):lr?t('fi_recon_last',{d:fD(lr.date)}):t('fi_recon_never'))}</div></span>${ok||!canE()?'':goBtn('recon',{a:a.id},t(orr?'fi_recon_continue':'fi_reconcile'),'checklist','tonal')}</div>`}).join('')||`<div class="empty">${t('fi_mc_no_bank')}</div>`}</div>
      ${u.length?wsw('fi_w_ackr',v.ackR,t('fi_mc_ackr'),t('fi_mc_ackr_s'))+werr(e.ackR):`<p class="t-body-m fi_note">${ms('check_circle')}<span>${t('fi_mc_all_rec')}</span></p>`}`},
    read:v=>({ackR:mcUnrec(v.date).length?!!MH.val('fi_w_ackr'):false}),
    validate:v=>mcUnrec(v.date).length&&!v.ackR?{ackR:t('fi_mc_ackr_e')}:null,
    summary:v=>{const u=mcUnrec(v.date);return[[t('fi_mc_bank'),esc(u.length?t('fi_mc_unrec_n',{n:u.length}):t('fi_mc_all_rec'))]]}},
   {id:'open',title:t('fi_mc_open'),sub:t('fi_mc_open_s'),
    render:(v,e)=>{const o=mcOpen(v.date);const n=o.drafts.length+o.pend.length;
     const rows=[...o.drafts.map(j=>`<div class="li"><span class="lead sq md">${ms('edit_note')}</span><span class="grow"><div class="t-body-l">${esc(jTitle(j))}</div><div class="t-body-m muted">${esc(t('fi_att_draft')+' · '+fD(j.date))}</div></span>${goBtn('entry',{id:j.id},t('fi_open'),'open_in_new')}</div>`),
      ...o.pend.map(b=>`<div class="li"><span class="lead sq ter">${ms('approval')}</span><span class="grow"><div class="t-body-l">${esc(b.payee)} · <span class="num">${fm(b.amt)}</span></div><div class="t-body-m muted">${esc(t('fi_att_approve')+' · '+fD(b.date))}</div></span>${goBtn('bill',{id:b.id},t('fi_open'),'open_in_new')}</div>`)].join('');
     return n?`<div class="list">${rows}</div><p class="t-body-s muted">${t('fi_mc_open_why')}</p>${wsw('fi_w_acko',v.ackO,t('fi_mc_acko'),t('fi_mc_acko_s'))}${werr(e.ackO)}`:`<p class="t-body-m fi_note">${ms('check_circle')}<span>${t('fi_mc_open_none')}</span></p>`},
    read:v=>{const o=mcOpen(v.date);return{ackO:o.drafts.length+o.pend.length?!!MH.val('fi_w_acko'):false}},
    validate:v=>{const o=mcOpen(v.date);return o.drafts.length+o.pend.length&&!v.ackO?{ackO:t('fi_mc_acko_e')}:null},
    summary:v=>{const o=mcOpen(v.date);const n=o.drafts.length+o.pend.length;return[[t('fi_mc_open'),esc(n?t('fi_mc_open_n',{n}):t('fi_mc_open_none'))]]}},
   {id:'results',title:t('fi_mc_results'),sub:t('fi_mc_results_s'),
    render:v=>{const r=mcMonth(v.date);return`<div class="t-label-l muted">${esc(t('fi_period',{a:fD(r.from),b:fD(v.date)}))}</div>${MINI([[fm(r.inc),t('fi_income')],[fm(r.exp),t('fi_expenses')],[fm(r.inc-r.exp),t('fi_net')]])}${MINI([[fm(r.cash),t('fi_k_cash')],[fm(r.zk),t('fi_k_zakat')]])}
     <div class="btn-row">${goBtn('report',{r:'soa'},t('fi_r_soa'),'summarize')}${goBtn('report',{r:'bva'},t('fi_r_bva'),'request_page')}${goBtn('report',{r:'zakat'},t('fi_r_zakat'),'volunteer_activism')}</div>`},
    summary:v=>{const r=mcMonth(v.date);return[[t('fi_net'),`<span class="num">${fm(r.inc-r.exp)}</span>`],[t('fi_k_cash'),`<span class="num">${fm(r.cash)}</span>`]]}}],
  review:{render:v=>`<p class="t-body-m fi_note">${ms('lock')}<span>${esc(t('fi_mc_review',{d:fD(v.date)}))}</span></p>`},
  onFinish:async(v,btn)=>MH.mutate('FiClosePeriod',{lockedThrough:v.date},{btn,refresh:['finance.'],success:t('fi_closed_ok',{d:fD(v.date)})})})}

/* ---- workflow card inside a dialog: the card's loaders repaint the page, not dialogs, so poll its slot ---- */
function wfSlot(o){const html=MH.workflowCard?MH.workflowCard(o):'';const id='fi_wf_'+String(o.entityId).replace(/[^\w-]/g,'');
 let n=0,last=html;const tick=()=>{const el=document.getElementById(id);if(!el||n++>40)return;const h=MH.workflowCard(o);if(h!==last){last=h;el.innerHTML=h}if(!h||h.includes(t('loading'))||n<6)setTimeout(tick,400)};
 if(MH.workflowCard)setTimeout(tick,300);return`<div id="${id}" class="fi_slot">${html}</div>`}
const filesCard=(entity,id,title,sensitive)=>MH.files&&MH.files.attach?`<div class="fi_slot">${MH.files.attach({module:'finance',entity,entityId:id,title,sensitive:!!sensitive})}</div>`:'';

/* ---------- actions ---------- */
const readRows=()=>{document.querySelectorAll('#dlg [id^="fi_l_"],#dlg [id^="fi_s_"]').forEach(el=>{const m=/^fi_[ls]_(\d+)_(\w+)$/.exec(el.id);if(m&&st.jl[+m[1]])st.jl[+m[1]][m[2]]=el.value})};
const A={
 fi_retry:reload,
 fi_tab:d=>{st.tab=d.v;st.page='main';if(MH.view!=='finance')go('finance');else render()},
 fi_chip_txn:d=>{st.chip.txn=d.v;render()},fi_chip_bill:d=>{st.chip.bill=d.v;render()},fi_chip_set:d=>{st.chip.set=d.v;render()},fi_chip_bud:d=>{st.chip.bud=d.v;render()},fi_chip_rep:d=>{st.chip.rep=d.v;render()},fi_rchip:d=>{st.rchip=d.v;render()},
 fi_setup:()=>{if(MH.view!=='finance')go('finance');if(!canM())return snack(t('fi_e_setup_ask'),'info');whenReady(()=>{if(M.cfg){st.tab='setup';st.chip.set='accounts';st.page='main';return render()}setupWizard().open()})},
 fi_wsw:(d,el)=>{el.classList.toggle('on');el.setAttribute('aria-checked',el.classList.contains('on'))},
 fi_wtpl:d=>{const w=WZ_.setup;if(!w)return;w.read();w.v.tpl=d.v;w.draw()},
 fi_wbank_on:(d,el)=>{const w=WZ_.setup;if(!w)return;el.classList.toggle('on');w.read();w.draw()},
 fi_wbank_add:()=>{const w=WZ_.setup;if(!w)return;w.read();w.v.banks.push({k:'n'+Date.now().toString(36),name:'',last4:'',on:true,sub:'bank'});w.draw();setTimeout(()=>{const e=MH.$('#fi_w_bn_'+(w.v.banks.length-1));e&&e.focus()},80)},
 fi_wbank_del:d=>{const w=WZ_.setup;if(!w)return;w.read();w.v.banks.splice(+d.i,1);w.draw()},
 fi_opening:()=>{if(MH.view!=='finance')go('finance');whenReady(()=>{if(!M.cfg||!M.accts.length)return snack(t('fi_e_coa'),'info');if(!banks().length)return snack(t('fi_e_need_bank'),'info');if(!canE())return;openingWizard().open()})},
 fi_close_wz:()=>{if(!canM())return;whenReady(()=>closeWizard().open())},
 fi_mc_go:d=>{const w=WZ_.close;const to=w?w.v.date:today();if(w)w.close();
  if(d.w==='recon'){const orr=openRecon(d.a);if(orr)A.fi_recon_go({id:orr.id});else reconStart(d.a,true)}
  else if(d.w==='entry')jView(d.id);else if(d.w==='bill')billView(d.id);
  else if(d.w==='report'){st.page='main';st.tab='reports';st.chip.rep=d.r;st.fy=fyOf(to);st.thru=(pD(to).getMonth()-fyStartM()+12)%12;render();window.scrollTo(0,0)}},
 fi_wbkind:d=>{const w=WZ_.bill;if(!w)return;w.read();w.v.kind=d.v;if(d.v==='reimb')w.v.due='';else if(!w.v.due&&pD(w.v.date))w.v.due=addDays(w.v.date,30);w.draw()},
 fi_wb_pick:()=>{const i=MH.$('#fi_wb_file');if(i)i.click()},
 fi_wb_scan:()=>{const w=WZ_.bill;if(!w||!MH.files||!MH.files.scan)return;w.read();const nm=t('fi_rcpt_name',{p:String(w.v.payee||'').slice(0,40)||t('fi_bill')});
  MH.files.scan({name:nm,onPdf:(blob,name)=>billAddFiles([new File([blob],name,{type:'application/pdf'})],'scan')})},
 fi_wb_rm:d=>{const w=WZ_.bill;if(!w)return;w.read();const i=BF.findIndex(f=>f.id===d.id);if(i>=0)BF.splice(i,1);w.draw()},
 fi_bulk:()=>A.fi_bulk_dlg(true),
 fi_bulk_dlg:open=>{const list=approvable();if(open===true){st.ctx={kind:'bulk'};st.f={sel:Object.fromEntries(list.map(b=>[b.id,true]))}}
  const n=list.filter(b=>st.f.sel[b.id]).length,tot=list.filter(b=>st.f.sel[b.id]).reduce((s,b)=>s+b.amt,0);
  openDlg(head(t('fi_bulk_title'))+`<div class="dlg-body"><p class="t-body-m muted" style="margin:0 0 8px">${t('fi_bulk_help')}</p><div class="list">${list.map(b=>`<button type="button" class="li st fi_rrow ${st.f.sel[b.id]?'on':''}" role="checkbox" aria-checked="${!!st.f.sel[b.id]}" data-act="fi_bulk_tog" data-id="${b.id}"><span class="fi_cb">${ms(st.f.sel[b.id]?'check_box':'check_box_outline_blank',st.f.sel[b.id]?'fill':'')}</span><span class="grow"><div class="t-body-l">${esc(b.payee)}</div><div class="t-body-m muted">${esc([acct(b.a).name,fund(b.f).name,fD(b.date)].join(' · '))}</div></span><span class="t-title-s num">${fm(b.amt)}</span></button>`).join('')}</div>
   <div class="fi_tot"><span>${esc(t('fi_bulk_sel',{n}))}</span><b class="num">${fm(tot)}</b></div></div>${foot(t('fi_bulk_go',{n}),'fi_bulk_ok')}`)},
 fi_bulk_tog:d=>{st.f.sel[d.id]=!st.f.sel[d.id];A.fi_bulk_dlg()},
 fi_bulk_ok:async(d,el)=>{const list=approvable().filter(b=>st.f.sel[b.id]);if(!list.length)return snack(t('fi_bulk_none'),'info');const g=MH.dlgGen();let ok=0;const bad=[];
  await run(async()=>{for(const b of list){try{if(needsApproval(b))await MH.db.m('FiApproveBill',{id:b.id,billDate:b.date});else await MH.db.m('FiApproveSmallBill',{id:b.id,billDate:b.date,amount:b.amt});ok++}catch(e){bad.push(b.payee+': '+e.message)}}},el);
  await fresh();if(MH.dlgIsOpen()&&MH.dlgGen()===g)closeDlg();
  snack(bad.length?t('fi_bulk_some',{n:ok,m:bad[0]}):t('fi_bulk_done',{n:ok}),bad.length?'warning':'check_circle');render()},
 fi_template:async(d,el)=>{await MH.mutate('FiAdoptTemplate',{},{btn:el,success:t('fi_template_ok'),refresh:['finance.']})},
 fi_cfg_edit:()=>cfgDlg(true),
 fi_cfg_save:async(d,el)=>{const th=cents(st.f.th);st.err={};if(isNaN(th))st.err.th=t('fi_e_amount');if(!st.f.ap)st.err.ap=t('fi_e_ap');if(Object.keys(st.err).length)return cfgDlg();
  await MH.mutate('FiSaveConfig',{fyStartMonth:+st.f.fy,approvalThreshold:th,apAccountId:st.f.ap},{btn:el,success:t('fi_saved'),refresh:['finance.'],close:'own'})},
 fi_close_dlg:()=>A.fi_close_wz(),
 fi_reopen_all:async(d,el)=>{await MH.mutate('FiReopenAll',{},{btn:el,success:t('fi_reopened_ok'),refresh:['finance.']})},
 fi_fswitch:(d,el)=>{st.f[d.k]=!st.f[d.k];el.classList.toggle('on',!!st.f[d.k]);el.setAttribute('aria-checked',!!st.f[d.k])},
 /* accounts and funds */
 fi_acct_new:d=>acctOpen(null,d&&d.sub),fi_acct_edit:d=>acctOpen(d.id),
 fi_acct_save:async(d,el)=>{const f=st.f;st.err={};const code=String(f.code||'').trim(),name=String(f.name||'').trim();
  if(!code||code.length>10)st.err.code=t('fi_e_code');else if(M.accts.some(a=>a.code===code&&a.id!==st.ctx.id))st.err.code=t('fi_e_code_dup');
  if(name.length<2)st.err.name=t('fi_e_name');if(f.last4&&!/^\d{4}$/.test(f.last4))st.err.last4=t('fi_e_last4');
  if(Object.keys(st.err).length)return acctDlg();
  const sub=(SUBT[f.type]||['']).includes(f.sub)?f.sub:(SUBT[f.type]||[''])[0];const v={code,name,subtype:sub,functional:f.type==='expense'?f.fn||'mgmt':'',irs990Line:f.type==='expense'?f.l9||'24':'',last4:isBank({sub})?f.last4||'':''};
  if(st.ctx.id)await MH.mutate('FiUpdateAccount',{id:st.ctx.id,...v,active:!!f.active},{btn:el,success:t('fi_saved'),refresh:['finance.'],close:'own'});
  else await MH.mutate('FiCreateAccount',{...v,acctType:f.type},{btn:el,success:t('fi_acct_added',{n:name}),refresh:['finance.'],close:'own'})},
 fi_fund_new:()=>fundOpen(),fi_fund_edit:d=>fundOpen(d.id),
 fi_fund_save:async(d,el)=>{const f=st.f;st.err={};const name=String(f.name||'').trim();if(name.length<2){st.err.name=t('fi_e_name');return fundDlg()}
  const nac=f.kind==='sadaqah'?f.nac:KIND_NAC[f.kind];const v={name,kind:f.kind,netAssetClass:nac,description:String(f.desc||'').trim()||null};
  if(st.ctx.id)await MH.mutate('FiUpdateFund',{id:st.ctx.id,...v,active:!!f.active},{btn:el,success:t('fi_saved'),refresh:['finance.'],close:'own'});
  else await MH.mutate('FiCreateFund',v,{btn:el,success:t('fi_fund_added',{n:name}),refresh:['finance.'],close:'own'})},
 /* journal */
 fi_je:()=>{if(MH.view!=='finance')go('finance');whenReady(()=>{if(!M.accts.length)return snack(t('fi_e_coa'),'info');jeOpen()})},
 fi_jview:d=>{if(MH.view!=='finance'){st.tab='txns';go('finance')}whenReady(()=>jView(d.id))},
 fi_jedit:d=>jeOpen(d.id),
 fi_jl_add:()=>{readRows();st.jl.push(blankLine());jeDlg()},
 fi_jl_del:d=>{readRows();if(st.jl.length<=2){st.jl[+d.i]=blankLine()}else st.jl.splice(+d.i,1);jeDlg()},
 fi_je_save:async(d,el)=>{readRows();st.err={};const post=d.post==='1';const de=dateErr(st.f.date);if(de)st.err.date=de;
  const v=validLines(st.jl,post);Object.assign(st.err,v.err);if(Object.keys(st.err).length)return jeDlg();
  await saveJournal({txnDate:st.f.date,memo:String(st.f.memo||'').trim(),source:st.f.src||'manual'},v.out,post,el)},
 fi_jpost:async(d,el)=>{const j=M.J[d.id];const de=dateErr(j.date);if(de)return snack(de,'error');if(j.dt!==j.ct||!j.dt)return snack(t('fi_e_unbal',{a:fm(Math.abs(j.dt-j.ct))}),'error');
  if(j.src==='reversal')await MH.mutate('FiPostReversal',{id:j.id,txnDate:j.date,reversesId:j.rev},{btn:el,success:t('fi_posted_ok'),refresh:['finance.'],close:'own'});
  else await MH.mutate('FiPostEntry',{id:j.id,txnDate:j.date},{btn:el,success:t('fi_posted_ok'),refresh:['finance.'],close:'own'})},
 fi_jdel:d=>{openDlg(head(t('fi_discard_q'))+`<div class="dlg-body"><p class="t-body-m">${t('fi_discard_help')}</p></div>${foot(t('fi_discard'),'fi_jdel_ok',{id:d.id})}`)},
 fi_jdel_ok:async(d,el)=>{await MH.mutate('FiDeleteDraft',{id:d.id},{btn:el,success:t('fi_discarded'),refresh:['finance.'],close:'own'})},
 fi_jrev:d=>{const j=M.J[d.id];st.err={};st.ctx={kind:'rev',j:j.id};st.f={date:today(),memo:t('fi_rev_memo',{m:jTitle(j)})};
  const rows=j.lines.map(x=>`<tr><td>${esc(aName(x.a))}<div class="t-body-s muted">${esc(fund(x.f).name)}</div></td><td class="r num">${x.c?fm(x.c):''}</td><td class="r num">${x.d?fm(x.d):''}</td></tr>`).join('');
  openDlg(head(t('fi_reverse'))+`<div class="dlg-body"><div class="form" style="padding-top:8px"><p class="t-body-m muted" style="margin:0">${t('fi_rev_help')}</p>${tf('date',t('fi_rev_date'),{type:'date'})}${tf('memo',t('fi_memo'))}
   <div class="fi_scroll"><table class="fi_tbl"><thead><tr><th>${t('fi_account')}</th><th class="r">${t('fi_debit')}</th><th class="r">${t('fi_credit')}</th></tr></thead><tbody>${rows}</tbody></table></div></div></div>${foot(t('fi_reverse'),'fi_jrev_ok')}`)},
 fi_jrev_ok:async(d,el)=>{const j=M.J[st.ctx.j];const de=dateErr(st.f.date);if(de){snack(de,'error');return}
  const lines=j.lines.map(x=>({accountId:x.a,fundId:x.f,debit:x.c,credit:x.d,functional:x.fn,zakatCat:x.zk}));st.ctx.id=null;
  await saveJournal({txnDate:st.f.date,memo:String(st.f.memo||'').trim(),reversesId:j.id},lines,true,el,t('fi_reversed_ok'))},
 /* deposit and expense */
 fi_dep:()=>{if(MH.view!=='finance')go('finance');whenReady(()=>{if(!M.accts.length)return snack(t('fi_e_coa'),'info');if(!banks().length)return snack(t('fi_e_need_bank'),'info');depOpen()})},
 fi_exp:()=>{if(MH.view!=='finance')go('finance');whenReady(()=>{if(!M.accts.length)return snack(t('fi_e_coa'),'info');if(!banks().length)return snack(t('fi_e_need_bank'),'info');expOpen()})},
 fi_ob_recon:()=>{if(MH.view!=='finance')go('finance');whenReady(()=>{st.page='main';st.tab='banking';render();const bk=banks();if(bk.length===1&&canE()){const o=openRecon(bk[0].id);if(o)A.fi_recon_go({id:o.id});else reconStart(bk[0].id,true)}})},
 fi_sp_add:()=>{readRows();const f=defFund();st.jl.push(st.ctx.kind==='dep'?{f,a:incomeFor(f),amt:''}:{a:'',f,fn:'',zk:'',amt:''});(st.ctx.kind==='dep'?depDlg:expDlg)()},
 fi_sp_del:d=>{readRows();if(st.jl.length>1)st.jl.splice(+d.i,1);(st.ctx.kind==='dep'?depDlg:expDlg)()},
 fi_dep_save:async(d,el)=>{readRows();st.err={};const de=dateErr(st.f.date);if(de)st.err.date=de;if(!M.A[st.f.bank])st.err.bank=t('fi_e_bank');const lines=[];
  st.jl.forEach((l,i)=>{const v=cents(l.amt);if(!M.F[l.f])st.err['l'+i]=t('fi_e_line_fund');else if(!M.A[l.a])st.err['l'+i]=t('fi_e_income');else if(!(v>0)||v>1e9)st.err['l'+i]=t('fi_e_amount');else{lines.push({accountId:st.f.bank,fundId:l.f,debit:v,credit:0,functional:'',zakatCat:''});lines.push({accountId:l.a,fundId:l.f,debit:0,credit:v,functional:'',zakatCat:''})}});
  if(Object.keys(st.err).length)return depDlg();
  st.ctx.id=null;remember({bank:st.f.bank,method:st.f.method,fund:st.jl[0]&&st.jl[0].f});await saveJournal({txnDate:st.f.date,memo:String(st.f.memo||'').trim()||t('fi_src_deposit'),source:'deposit',method:st.f.method},lines,true,el,t('fi_dep_ok',{a:fm(splitTotal())}))},
 fi_exp_save:async(d,el)=>{readRows();st.err={};const de=dateErr(st.f.date);if(de)st.err.date=de;if(!M.A[st.f.bank])st.err.bank=t('fi_e_bank');const payee=String(st.f.payee||'').trim();if(payee.length<2)st.err.payee=t('fi_e_payee');const lines=[];
  st.jl.forEach((l,i)=>{const v=cents(l.amt);const a=M.A[l.a],f=M.F[l.f];if(!a)st.err['l'+i]=t('fi_e_line_acct');else if(!f)st.err['l'+i]=t('fi_e_line_fund');else if(!(v>0)||v>1e9)st.err['l'+i]=t('fi_e_amount');else if(isZakatFund(f)&&!l.zk)st.err['l'+i]=t('fi_e_line_zk');
   else{lines.push({accountId:a.id,fundId:f.id,debit:v,credit:0,functional:l.fn||a.fn||'mgmt',zakatCat:isZakatFund(f)?l.zk:''});lines.push({accountId:st.f.bank,fundId:f.id,debit:0,credit:v,functional:'',zakatCat:''})}});
  if(Object.keys(st.err).length)return expDlg();
  st.ctx.id=null;remember({bank:st.f.bank,method:st.f.method,fund:st.jl[0]&&st.jl[0].f});await saveJournal({txnDate:st.f.date,memo:String(st.f.memo||'').trim(),source:'expense',payee,method:st.f.method,checkNo:st.f.method==='check'?String(st.f.checkNo||'').trim():''},lines,true,el,t('fi_exp_ok',{a:fm(splitTotal())}))},
 /* bills */
 fi_bill_new:()=>{if(MH.view!=='finance')go('finance');whenReady(()=>{if(!M.cfg||!M.accts.length)return snack(t('fi_e_coa'),'info');billWizard('bill').open()})},
 fi_reimb_new:()=>{if(MH.view!=='finance')go('finance');whenReady(()=>{if(!M.cfg||!M.accts.length)return snack(t('fi_e_coa'),'info');billWizard('reimb').open()})},
 fi_bill:d=>{if(MH.view!=='finance'){st.tab='bills';go('finance')}whenReady(()=>billView(d.id))},
 fi_bill_edit:d=>billOpen(null,d.id),
 fi_bkind:d=>{st.f.kind=d.v;if(d.v==='reimb'){st.f.due='';st.f.receipt=true}billDlg()},
 fi_receipt:(d,el)=>{st.f.receipt=!st.f.receipt;el.classList.toggle('on',st.f.receipt);el.setAttribute('aria-checked',st.f.receipt)},
 fi_bill_save:async(d,el)=>{const f=st.f;st.err={};const amt=cents(f.amt);const payee=String(f.payee||'').trim();const a=M.A[f.a],fd=M.F[f.f];
  if(payee.length<2)st.err.payee=t(f.kind==='reimb'?'fi_e_who':'fi_e_vendor');if(!(amt>0)||amt>1e9)st.err.amt=t('fi_e_amount');if(!pD(f.date))st.err.date=t('fi_e_date');else if(f.date>today())st.err.date=t('fi_e_future');
  if(f.due&&pD(f.date)&&f.due<f.date)st.err.due=t('fi_e_due');if(!a)st.err.a=t('fi_e_line_acct');if(!fd)st.err.f=t('fi_e_line_fund');if(isZakatFund(fd)&&!f.zk)st.err.zk=t('fi_e_line_zk');
  if(Object.keys(st.err).length)return billDlg();
  const v={kind:f.kind,payee,ref:String(f.ref||'').trim()||null,billDate:f.date,dueDate:f.kind==='bill'&&f.due?f.due:null,amount:amt,memo:String(f.memo||'').trim()||null,expenseAccountId:a.id,fundId:fd.id,functional:f.fn||a.fn||'mgmt',zakatCat:isZakatFund(fd)?f.zk:'',hasReceipt:!!f.receipt};
  const ok=amt>=M.cfg.approvalThreshold?t('fi_bill_sent_big'):t('fi_bill_sent');
  if(st.ctx.id)await MH.mutate('FiUpdateBill',{id:st.ctx.id,...v},{btn:el,success:ok,refresh:['finance.'],close:'own'});
  else{const r=await MH.mutate('FiSubmitBill',v,{btn:el,success:ok,refresh:['finance.'],close:'own'});if(r){st.tab='bills';st.chip.bill='submitted';render()}}},
 fi_bill_approve:async(d,el)=>{const b=M.bills.find(x=>x.id===d.id);const de=dateErr(b.date);if(de)return snack(de,'error');
  if(needsApproval(b))await MH.mutate('FiApproveBill',{id:b.id,billDate:b.date},{btn:el,success:t('fi_approved_ok'),refresh:['finance.'],close:'own'});
  else await MH.mutate('FiApproveSmallBill',{id:b.id,billDate:b.date,amount:b.amt},{btn:el,success:t('fi_approved_ok'),refresh:['finance.'],close:'own'})},
 fi_bill_reject:d=>{st.err={};st.ctx={kind:'rej',id:d.id};st.f={reason:''};A.fi_rej_dlg()},
 fi_rej_dlg:()=>openDlg(head(t('fi_send_back'))+`<div class="dlg-body"><div class="form" style="padding-top:8px"><p class="t-body-m muted" style="margin:0">${t('fi_send_back_help')}</p>${ta('reason',t('fi_reason'),{a:'data-autofocus maxlength="300"'})}</div></div>${foot(t('fi_send_back'),'fi_rej_ok')}`),
 fi_rej_ok:async(d,el)=>{const r=String(st.f.reason||'').trim();if(r.length<3){st.err={reason:t('fi_e_reason')};return A.fi_rej_dlg()}
  await MH.mutate('FiRejectBill',{id:st.ctx.id,reason:r},{btn:el,success:t('fi_sent_back_ok'),refresh:['finance.'],close:'own'})},
 fi_bill_cancel:async(d,el)=>{await MH.mutate('FiCancelBill',{id:d.id},{btn:el,success:t('fi_cancelled_ok'),refresh:['finance.'],close:'own'})},
 fi_bill_pay:d=>{const b=M.bills.find(x=>x.id===d.id);st.err={};st.ctx={kind:'pay',id:b.id};st.f={date:today(),bank:lastBank(),method:lastMethod(),checkNo:''};A.fi_pay_dlg()},
 fi_pay_dlg:()=>{const b=M.bills.find(x=>x.id===st.ctx.id);
  openDlg(head(t('fi_record_pay'))+`<div class="dlg-body"><div class="form" style="padding-top:8px"><div class="t-title-m">${esc(b.payee)} · <span class="num">${fm(b.amt)}</span></div>
   <p class="t-body-m muted" style="margin:0">${t('fi_pay_help')}</p>
   <div class="row2">${tf('date',t('fi_paid_on'),{type:'date'})}${sel('bank',t('fi_paid_from'),bankOpts(t('fi_pick_bank')))}</div>
   <div class="row2">${sel('method',t('fi_method'),METHODS.map(k=>[k,t('fi_m_'+k)]))}${st.f.method==='check'?tf('checkNo',t('fi_check_no'),{a:'inputmode="numeric" maxlength="20"'}):'<span></span>'}</div></div></div>${foot(t('fi_record_pay'),'fi_pay_ok')}`)},
 fi_pay_ok:async(d,el)=>{st.err={};const de=dateErr(st.f.date);if(de)st.err.date=de;if(!M.A[st.f.bank])st.err.bank=t('fi_e_bank');if(st.f.method==='check'&&!String(st.f.checkNo||'').trim())st.err.checkNo=t('fi_e_checkno');if(Object.keys(st.err).length)return A.fi_pay_dlg();
  remember({bank:st.f.bank,method:st.f.method});await MH.mutate('FiPayBill',{id:st.ctx.id,bankAccountId:st.f.bank,paidOn:st.f.date,method:st.f.method,checkNo:st.f.method==='check'?String(st.f.checkNo).trim():''},{btn:el,success:t('fi_paid_ok'),refresh:['finance.'],close:'own'})},
 fi_bill_void:d=>{st.err={};st.ctx={kind:'void',id:d.id,pay:false};st.f={date:today()};A.fi_void_dlg()},
 fi_pay_void:d=>{st.err={};st.ctx={kind:'void',id:d.id,pay:true};st.f={date:today()};A.fi_void_dlg()},
 fi_void_dlg:()=>openDlg(head(t(st.ctx.pay?'fi_void_pay':'fi_void'))+`<div class="dlg-body"><div class="form" style="padding-top:8px"><p class="t-body-m muted" style="margin:0">${t(st.ctx.pay?'fi_void_pay_help':'fi_void_help')}</p>${tf('date',t('fi_rev_date'),{type:'date'})}</div></div>${foot(t(st.ctx.pay?'fi_void_pay':'fi_void'),'fi_void_ok')}`),
 fi_void_ok:async(d,el)=>{const b=M.bills.find(x=>x.id===st.ctx.id);const de=dateErr(st.f.date);if(de){st.err={date:de};return A.fi_void_dlg()}
  if(st.ctx.pay)await MH.mutate('FiVoidPayment',{id:b.id,payEntryId:b.payEntry,txnDate:st.f.date},{btn:el,success:t('fi_pay_voided'),refresh:['finance.'],close:'own'});
  else await MH.mutate('FiVoidApprovedBill',{id:b.id,entryId:b.entry,txnDate:st.f.date},{btn:el,success:t('fi_bill_voided'),refresh:['finance.'],close:'own'})},
 /* banking */
 fi_recon_new:d=>reconStart(d.a,true),
 fi_recon_start:async(d,el)=>{st.err={};const v=cents(st.f.stmt,true);if(!pD(st.f.date))st.err.date=t('fi_e_date');if(isNaN(v))st.err.stmt=t('fi_e_stmt');if(Object.keys(st.err).length)return reconStart(st.ctx.a);
  const r=await MH.mutate('FiStartRecon',{accountId:st.ctx.a,statementDate:st.f.date,beginBalance:st.ctx.begin,statementBalance:v},{btn:el,success:t('fi_recon_started'),refresh:['finance.'],close:'own'});
  if(r){st.reconId=r.fiRecon_insert.id;st.page='recon';st.rchip='all';render()}},
 fi_recon_go:d=>{st.reconId=d.id;st.page='recon';st.rchip='all';render();window.scrollTo(0,0)},
 fi_recon_back:()=>{st.page='main';st.tab='banking';render()},
 fi_rtog:async(d,el)=>{if(busyData())return;const r=M.recons.find(x=>x.id===st.reconId);if(!r||r.status!=='open')return;const g=reconGroups(r).find(x=>x.j===d.j);if(!g)return;
  await run(async()=>{try{for(const x of g.lines){if(g.rec){if(x.rec===r.id)await MH.db.m('FiUnclearLine',{id:x.id,reconId:r.id,debit:x.d,credit:x.c})}else if(!x.rec)await MH.db.m('FiClearLine',{id:x.id,reconId:r.id,accountId:r.a,debit:x.d,credit:x.c})}}catch(e){snack(e.message,'error')}await fresh()},el)},
 fi_recon_edit:d=>{const r=M.recons.find(x=>x.id===d.id);st.err={};st.ctx={kind:'redit',id:r.id};st.f={date:r.date,stmt:inAmt(r.stmt)};A.fi_redit_dlg()},
 fi_redit_dlg:()=>openDlg(head(t('fi_edit_stmt'))+`<div class="dlg-body"><div class="form" style="padding-top:8px">${tf('date',t('fi_stmt_date'),{type:'date'})}${amtF('stmt',t('fi_stmt_bal'),{help:t('fi_stmt_bal_help')})}</div></div>${foot(t('fi_save'),'fi_redit_ok')}`),
 fi_redit_ok:async(d,el)=>{st.err={};const v=cents(st.f.stmt,true);if(!pD(st.f.date))st.err.date=t('fi_e_date');if(isNaN(v))st.err.stmt=t('fi_e_stmt');if(Object.keys(st.err).length)return A.fi_redit_dlg();
  await MH.mutate('FiUpdateRecon',{id:st.ctx.id,statementDate:st.f.date,statementBalance:v},{btn:el,success:t('fi_saved'),refresh:['finance.'],close:'own'})},
 fi_recon_finish:async(d,el)=>{const r=await MH.mutate('FiFinishRecon',{id:d.id},{btn:el,success:t('fi_recon_done'),refresh:['finance.']});if(r){st.page='main';st.tab='banking';render()}},
 fi_recon_reopen:async(d,el)=>{const r=await MH.mutate('FiReopenRecon',{id:d.id},{btn:el,success:t('fi_reopened_recon'),refresh:['finance.']});if(r){st.reconId=d.id;st.page='recon';render()}},
 fi_recon_del:d=>openDlg(head(t('fi_del_recon_q'))+`<div class="dlg-body"><p class="t-body-m">${t('fi_del_recon_help')}</p></div>${foot(t('fi_delete'),'fi_recon_del_ok',{id:d.id})}`),
 fi_recon_del_ok:async(d,el)=>{const r=await MH.mutate('FiDeleteRecon',{id:d.id},{btn:el,success:t('fi_recon_deleted'),refresh:['finance.'],close:'own'});if(r){st.page='main';render()}},
 fi_csv:d=>csvDlg(d.id),
 fi_csv_read:()=>{const tx=MH.$('#fi_f_csv');st.f.csv=tx?tx.value:'';st.csv=readStatement(st.f.csv);csvRender()},
 fi_csv_apply:async(d,el)=>{const m=st.ctx.matched||[];if(!m.length){snack(t('fi_csv_nothing'),'info');return}const r=M.recons.find(x=>x.id===st.ctx.r);const g=MH.dlgGen();
  await run(async()=>{let n=0;try{for(const x of m){for(const ln of x.g.lines){if(!ln.rec){await MH.db.m('FiClearLine',{id:ln.id,reconId:r.id,accountId:r.a,debit:ln.d,credit:ln.c})}}n++}if(MH.dlgIsOpen()&&MH.dlgGen()===g)closeDlg();snack(t('fi_csv_done',{n}))}catch(e){snack(e.message,'error')}await fresh()},el)},
 /* budgets */
 fi_bud_new:()=>{if(MH.view!=='finance')go('finance');st.err={};st.ctx={kind:'bud'};const y=fyOf(today())+(new Date().getMonth()>=9?1:0);st.f={name:t('fi_bud_default',{y:fyLabel(y)}),fy:String(y)};A.fi_bud_dlg()},
 fi_bud_dlg:()=>{const y0=fyOf(today());openDlg(head(t('fi_new_budget'))+`<div class="dlg-body"><div class="form" style="padding-top:8px">${tf('name',t('fi_bud_name'),{a:'maxlength="80"'})}${sel('fy',t('fi_fiscal_year'),[y0-1,y0,y0+1].map(y=>[String(y),fyLabel(y)]))}</div></div>${foot(t('fi_create'),'fi_bud_save')}`)},
 fi_bud_save:async(d,el)=>{const n=String(st.f.name||'').trim();if(n.length<2){st.err={name:t('fi_e_name')};return A.fi_bud_dlg()}
  const r=await MH.mutate('FiCreateBudget',{name:n,fiscalYear:+st.f.fy},{btn:el,success:t('fi_bud_created'),refresh:['finance.'],close:'own'});if(r){st.tab='budgets';st.chip.bud=r.fiBudget_insert.id;render()}},
 fi_bud_status:async(d,el)=>{await MH.mutate('FiSetBudgetStatus',{id:d.id,status:d.v},{btn:el,success:t(d.v==='adopted'?'fi_adopted_ok':'fi_drafted_ok'),refresh:['finance.']})},
 fi_bva:d=>{const b=M.budgets.find(x=>x.id===d.id);st.tab='reports';st.chip.rep='bva';st.chip.bud=b.id;st.fy=b.fy;st.thru=null;render()},
 fi_bl_new:d=>blOpen(d.id),fi_bl_edit:d=>{const l=M.blines.find(x=>x.id===d.id);blOpen(l.b,l.id)},
 fi_phase:d=>{if(d.v==='months'&&st.f.phase!=='months'){const a=cents(st.f.annual);const per=a>0?Math.floor(a/12):0;for(let i=0;i<12;i++)st.f['m'+i]=a>0?inAmt(i===11?a-per*11:per):''}st.f.phase=d.v;blDlg()},
 fi_bl_save:async(d,el)=>{st.err={};const ph=st.f.phase==='months';let annual=0,months=[];
  if(!st.ctx.id){if(!M.A[st.f.a])st.err.a=t('fi_e_line_acct');if(!M.F[st.f.f])st.err.f=t('fi_e_line_fund');else if(M.blines.some(l=>l.b===st.ctx.b&&l.a===st.f.a&&l.f===st.f.f))st.err.a=t('fi_e_bl_dup')}
  if(ph){for(let i=0;i<12;i++){const v=st.f['m'+i]===''?0:cents(st.f['m'+i]);if(isNaN(v)||v<0){st.err.months=t('fi_e_months');break}months.push(v)}annual=months.reduce((s,v)=>s+v,0)}
  else{annual=cents(st.f.annual);if(isNaN(annual)||annual<0)st.err.annual=t('fi_e_amount')}
  if(Object.keys(st.err).length)return blDlg();
  if(st.ctx.id)await MH.mutate('FiUpdateBudgetLine',{id:st.ctx.id,budgetId:st.ctx.b,annual,months},{btn:el,success:t('fi_saved'),refresh:['finance.'],close:'own'});
  else await MH.mutate('FiAddBudgetLine',{budgetId:st.ctx.b,accountId:st.f.a,fundId:st.f.f,annual,months},{btn:el,success:t('fi_saved'),refresh:['finance.'],close:'own'})},
 fi_bl_del:async(d,el)=>{await MH.mutate('FiDeleteBudgetLine',{id:st.ctx.id,budgetId:st.ctx.b},{btn:el,success:t('fi_deleted'),refresh:['finance.'],close:'own'})}
};

/* ---------- i18n ---------- */
const W={
 mod_finance:['Finance','المالية'],mod_finance_d:['Accounts, funds, Zakat, bills, bank reconciliation, budgets and board reports','الحسابات والصناديق والزكاة والفواتير وتسوية البنك والموازنات وتقارير مجلس الإدارة'],
 fi_tab_overview:['Overview','نظرة عامة'],fi_tab_txns:['Transactions','المعاملات'],fi_tab_bills:['Bills','الفواتير'],fi_tab_banking:['Banking','البنوك'],fi_tab_budgets:['Budgets','الموازنات'],fi_tab_reports:['Reports','التقارير'],fi_tab_setup:['Setup','الإعداد'],
 fi_e_setup:['Finance is not set up yet','لم يُعَدّ قسم المالية بعد'],fi_e_setup_s:['Choose when your fiscal year starts and the approval limit for bills. You can start from a standard masjid chart of accounts and funds.','اختر بداية السنة المالية وحدّ الموافقة على الفواتير. يمكنك البدء بدليل حسابات وصناديق نموذجي للمساجد.'],fi_e_setup_ask:['Ask a Finance manager to set up Finance for your organization.','اطلب من مدير المالية إعداد هذا القسم لمؤسستك.'],
 fi_setup_btn:['Set up Finance','إعداد المالية'],fi_setup_intro:['These settings can be changed later in Setup.','يمكن تغيير هذه الإعدادات لاحقًا من تبويب الإعداد.'],fi_setup_go:['Set up','إعداد'],fi_setup_ok:['Finance is ready','أصبح قسم المالية جاهزًا'],
 fi_use_template:['Use the standard masjid chart of accounts','استخدام دليل الحسابات النموذجي للمساجد'],fi_template_help:['60 accounts and 7 funds, including Zakat al-mal, Zakat al-fitr, Sadaqah, Building and Waqf. Rename or add to them anytime.','60 حسابًا و7 صناديق، منها زكاة المال وزكاة الفطر والصدقات والبناء والوقف. يمكنك تعديلها أو الإضافة إليها في أي وقت.'],fi_template_ok:['Standard chart of accounts added','أُضيف دليل الحسابات النموذجي'],
 fi_e_coa:['Your chart of accounts is empty','دليل الحسابات فارغ'],fi_e_coa_s:['Start from the standard masjid chart of accounts, or add your own accounts one at a time.','ابدأ بدليل الحسابات النموذجي للمساجد، أو أضف حساباتك واحدًا تلو الآخر.'],fi_e_coa_ask:['A Finance manager needs to add accounts first.','يجب أن يضيف مدير المالية الحسابات أولًا.'],
 fi_k_cash:['Cash in bank','النقد في البنك'],fi_k_approve:['Bills to approve','فواتير بانتظار الموافقة'],fi_k_unpaid:['Approved, not paid','معتمدة وغير مدفوعة'],fi_k_zakat:['Zakat available','الزكاة المتاحة'],
 fi_rec_dep:['Record deposit','تسجيل إيداع'],fi_rec_exp:['Record expense','تسجيل مصروف'],fi_new_bill:['Enter bill','إدخال فاتورة'],fi_new_reimb:['Request reimbursement','طلب استرداد مصروف'],fi_new_je:['Journal entry','قيد يومية'],
 fi_h_banks:['Bank and cash accounts','الحسابات البنكية والنقدية'],fi_h_funds:['Fund balances','أرصدة الصناديق'],fi_h_att:['Needs attention','يحتاج إلى متابعة'],fi_all_clear:['Nothing needs attention right now','لا شيء يحتاج إلى متابعة الآن'],fi_no_banks:['No bank accounts yet. Add one in Setup.','لا توجد حسابات بنكية بعد. أضف حسابًا من تبويب الإعداد.'],
 fi_recon_last:['Reconciled through {d}','تمت التسوية حتى {d}'],fi_recon_never:['Not reconciled yet','لم تتم التسوية بعد'],fi_recon_inprog:['Reconciliation in progress','التسوية قيد التنفيذ'],
 fi_att_approve:['Waiting for approval','بانتظار الموافقة'],fi_att_overdue:['Payment was due {d}','كان الدفع مستحقًا في {d}'],fi_att_draft:['Draft entry, not posted','قيد مسودة غير مُرحَّل'],
 fi_e_txns:['No transactions yet','لا توجد معاملات بعد'],fi_e_txns_s:['Record a deposit or an expense. Each one becomes a balanced journal entry automatically.','سجّل إيداعًا أو مصروفًا، وسيتحول كلٌّ منهما تلقائيًا إلى قيد يومية متوازن.'],
 fi_search_txn:['Search payee, memo, amount or account','ابحث بالمستفيد أو البيان أو المبلغ أو الحساب'],fi_no_match:['Nothing matches these filters','لا شيء يطابق هذه التصفية'],
 fi_tc_all:['All','الكل'],fi_tc_draft:['Drafts','المسودات'],fi_tc_deposit:['Deposits','الإيداعات'],fi_tc_expense:['Expenses','المصروفات'],fi_tc_bills:['Bills and payments','الفواتير والمدفوعات'],fi_tc_journal:['Journal entries','قيود اليومية'],fi_tc_reversal:['Reversals','القيود العكسية'],
 fi_src_manual:['Journal entry','قيد يومية'],fi_src_deposit:['Deposit','إيداع'],fi_src_expense:['Expense','مصروف'],fi_src_opening:['Opening balances','أرصدة افتتاحية'],fi_src_transfer:['Transfer','تحويل'],fi_src_bill:['Bill','فاتورة'],fi_src_payment:['Bill payment','سداد فاتورة'],fi_src_reversal:['Reversal','قيد عكسي'],
 fi_draft:['Draft','مسودة'],fi_posted:['Posted','مُرحَّل'],fi_reversed:['Reversed','معكوس'],fi_unbalanced:['Not balanced','غير متوازن'],fi_reversed_on:['Reversed on {d}','عُكس في {d}'],fi_see_original:['See the original entry','عرض القيد الأصلي'],
 fi_bill_entry_note:['This entry belongs to a bill. To correct it, void the bill or its payment from Bills.','هذا القيد مرتبط بفاتورة. لتصحيحه، ألغِ الفاتورة أو سدادها من تبويب الفواتير.'],
 fi_date:['Date','التاريخ'],fi_payee:['Payee','المستفيد'],fi_method:['Payment method','طريقة الدفع'],fi_check_no:['Check no.','رقم الشيك'],fi_memo:['Memo','البيان'],fi_account:['Account','الحساب'],fi_fund:['Fund','الصندوق'],fi_debit:['Debit','مدين'],fi_credit:['Credit','دائن'],fi_total:['Total','الإجمالي'],fi_no_lines:['No lines yet','لا توجد بنود بعد'],
 fi_discard:['Discard draft','حذف المسودة'],fi_edit:['Edit','تعديل'],fi_post:['Post','ترحيل'],fi_reverse:['Reverse','عكس القيد'],fi_close:['Close','إغلاق'],fi_cancel:['Cancel','إلغاء'],fi_save:['Save','حفظ'],fi_delete:['Delete','حذف'],fi_create:['Create','إنشاء'],
 fi_m_check:['Check','شيك'],fi_m_ach:['Bank transfer (ACH)','تحويل بنكي (ACH)'],fi_m_card:['Card','بطاقة'],fi_m_cash:['Cash','نقدًا'],fi_m_zelle:['Zelle','Zelle'],fi_m_other:['Other','أخرى'],
 fi_edit_draft:['Edit draft entry','تعديل قيد المسودة'],fi_entry_type:['Entry type','نوع القيد'],fi_memo_help:['What this entry is for, for example October payroll','الغرض من القيد، مثل: رواتب أكتوبر'],fi_lines:['Lines','البنود'],fi_add_line:['Add line','إضافة بند'],fi_remove_line:['Remove line','إزالة البند'],
 fi_pick_account:['Choose an account','اختر حسابًا'],fi_functional:['Functional class','التصنيف الوظيفي'],fi_zakat_cat:['Zakat recipient category','مصرف الزكاة'],fi_pick_zk:['Choose a category','اختر المصرف'],
 fi_debits:['Debits','المدين'],fi_credits:['Credits','الدائن'],fi_balanced:['Balanced','متوازن'],fi_off_by:['Out of balance by {a}','الفرق {a}'],fi_save_draft:['Save as draft','حفظ كمسودة'],
 fi_e_line_acct:['Choose an account','اختر حسابًا'],fi_e_line_fund:['Choose a fund','اختر صندوقًا'],fi_e_line_amt:['Enter a debit or a credit (one of them), like 125.00','أدخل مبلغًا في المدين أو الدائن (أحدهما فقط)، مثل 125.00'],fi_e_big:['Amounts above $10,000,000 per line are not supported','لا تُقبل مبالغ تزيد على 10,000,000 دولار في البند الواحد'],
 fi_e_line_zk:['Zakat spending needs a recipient category','صرف الزكاة يتطلب تحديد المصرف'],fi_e_two_lines:['An entry needs at least two lines','يحتاج القيد إلى بندين على الأقل'],fi_e_unbal:['Debits and credits differ by {a}. Fix the amounts so they are equal.','يختلف المدين عن الدائن بمقدار {a}. عدّل المبالغ حتى يتساويا.'],
 fi_e_date:['Pick a date','اختر تاريخًا'],fi_e_locked:['The books are closed through {d}. Pick a later date.','الدفاتر مغلقة حتى {d}. اختر تاريخًا لاحقًا.'],fi_e_past:['Pick today or a later date','اختر اليوم أو تاريخًا لاحقًا'],fi_e_future:['Pick today or an earlier date','اختر اليوم أو تاريخًا سابقًا'],
 fi_posted_ok:['Entry posted','تم ترحيل القيد'],fi_draft_ok:['Saved as a draft','حُفظ كمسودة'],fi_left_draft:['Saved as a draft but not posted: {m}','حُفظ كمسودة ولم يُرحَّل: {m}'],
 fi_discard_q:['Discard this draft?','حذف هذه المسودة؟'],fi_discard_help:['The draft and its lines are deleted. Posted entries are never deleted; they are reversed instead.','ستُحذف المسودة وبنودها. القيود المُرحّلة لا تُحذف أبدًا، بل تُعكس.'],fi_discarded:['Draft discarded','حُذفت المسودة'],
 fi_rev_help:['A new entry with the same lines in the opposite direction is posted. The original stays in the books, marked as reversed.','يُرحَّل قيد جديد بنفس البنود في الاتجاه المعاكس، ويبقى القيد الأصلي في الدفاتر مع علامة «معكوس».'],fi_rev_date:['Date of the correcting entry','تاريخ القيد التصحيحي'],fi_rev_memo:['Reversal of: {m}','عكس: {m}'],fi_reversed_ok:['Entry reversed','تم عكس القيد'],
 fi_dep_date:['Deposit date','تاريخ الإيداع'],fi_dep_to:['Deposit to','الإيداع في'],fi_pick_bank:['Choose an account','اختر حسابًا'],fi_dep_memo_help:['For example Jumuah collection','مثل: تبرعات الجمعة'],fi_dep_split:['Funds in this deposit','الصناديق في هذا الإيداع'],fi_dep_split_help:['Keep Zakat separate: add a row for each fund the money was given to.','افصل الزكاة: أضف صفًا لكل صندوق خُصص له المال.'],
 fi_income_acct:['Income account','حساب الإيراد'],fi_pick_income:['Choose an income account','اختر حساب إيراد'],fi_amount:['Amount','المبلغ'],fi_add_fund:['Add another fund','إضافة صندوق آخر'],fi_dep_total:['Deposit total','إجمالي الإيداع'],fi_save_dep:['Record deposit','تسجيل الإيداع'],fi_dep_ok:['Deposit of {a} recorded','سُجّل إيداع بمبلغ {a}'],
 fi_paid_on:['Paid on','تاريخ الدفع'],fi_paid_from:['Paid from','مدفوع من'],fi_payee_help:['For Zakat recipients you may write "Zakat recipient" to keep names private','لمستحقي الزكاة يمكنك كتابة «مستحق زكاة» حفاظًا على الخصوصية'],fi_exp_split:['What it was for','الغرض من المصروف'],fi_exp_acct:['Expense account','حساب المصروف'],fi_pick_expense:['Choose an expense account','اختر حساب مصروف'],
 fi_add_split:['Split across another account','توزيع على حساب آخر'],fi_exp_total:['Expense total','إجمالي المصروف'],fi_save_exp:['Record expense','تسجيل المصروف'],fi_exp_ok:['Expense of {a} recorded','سُجّل مصروف بمبلغ {a}'],
 fi_e_bank:['Choose the bank or cash account','اختر الحساب البنكي أو النقدي'],fi_e_income:['Choose an income account','اختر حساب إيراد'],fi_e_amount:['Enter an amount like 125.00','أدخل مبلغًا مثل 125.00'],fi_e_payee:['Enter who was paid (at least 2 letters)','أدخل اسم المستفيد (حرفان على الأقل)'],fi_e_need_bank:['Add a bank or cash account in Setup first','أضف حسابًا بنكيًا أو نقديًا من الإعداد أولًا'],
 fi_e_bills:['No bills yet','لا توجد فواتير بعد'],fi_e_bills_s:['Enter vendor bills and reimbursement requests here. They are approved, then paid, and the books update at each step.','أدخل فواتير الموردين وطلبات استرداد المصروفات هنا. تُعتمد ثم تُدفع، وتُحدَّث الدفاتر في كل خطوة.'],
 fi_threshold_note:['Bills of {a} or more need approval by a second person with Manage access.','الفواتير بقيمة {a} أو أكثر تحتاج موافقة شخص آخر لديه صلاحية الإدارة.'],fi_threshold_all:['Every bill needs approval by a second person with Manage access.','كل فاتورة تحتاج موافقة شخص آخر لديه صلاحية الإدارة.'],
 fi_bc_submitted:['To approve','بانتظار الموافقة'],fi_bc_approved:['To pay','بانتظار الدفع'],fi_bc_paid:['Paid','مدفوعة'],fi_bc_rejected:['Sent back','مُعادة'],fi_bc_all:['All','الكل'],
 fi_bs_submitted:['Waiting for approval','بانتظار الموافقة'],fi_bs_approved:['Approved','معتمدة'],fi_bs_paid:['Paid','مدفوعة'],fi_bs_rejected:['Sent back','مُعادة'],fi_bs_void:['Void','ملغاة'],
 fi_reimb:['Reimbursement','استرداد مصروف'],fi_bill:['Bill','فاتورة'],fi_due:['Due {d}','تستحق في {d}'],fi_overdue_since:['Overdue since {d}','متأخرة منذ {d}'],fi_two_person:['Two-person approval','موافقة شخصين'],
 fi_cancel_bill:['Cancel bill','إلغاء الفاتورة'],fi_send_back:['Send back','إعادة للتصحيح'],fi_approve:['Approve','موافقة'],fi_fix_resubmit:['Fix and resubmit','تصحيح وإعادة الإرسال'],fi_void:['Void bill','إلغاء الفاتورة المعتمدة'],fi_record_pay:['Record payment','تسجيل الدفع'],fi_void_pay:['Void payment','إلغاء الدفع'],
 fi_need_other:['You entered this bill, so someone else with Manage access must approve it.','أنت من أدخل هذه الفاتورة، لذا يجب أن يوافق عليها شخص آخر لديه صلاحية الإدارة.'],fi_need_manager:['Bills of {a} or more are approved by a Finance manager.','الفواتير بقيمة {a} أو أكثر يعتمدها مدير المالية.'],
 fi_st_submitted:['Entered by {e}','أدخلها {e}'],fi_st_approved:['Approved by {e}','اعتمدها {e}'],fi_st_wait:['Approval','الموافقة'],fi_st_paid:['Paid on {d}','دُفعت في {d}'],fi_st_unpaid:['Payment','الدفع'],
 fi_sent_back_why:['Sent back: {r}','أُعيدت: {r}'],fi_spent_on:['Date spent','تاريخ الصرف'],fi_bill_date:['Bill date','تاريخ الفاتورة'],fi_due_date:['Due date','تاريخ الاستحقاق'],fi_ref:['Reference','المرجع'],fi_receipt:['Receipt or bill kept','الإيصال أو الفاتورة محفوظة'],fi_yes:['Yes','نعم'],fi_no:['No','لا'],
 fi_edit_bill:['Edit bill','تعديل الفاتورة'],fi_vendor:['Vendor or payee','المورد أو المستفيد'],fi_reimb_who:['Person to reimburse','الشخص المستحق للاسترداد'],fi_reimb_who_help:['The person who paid with their own money','الشخص الذي دفع من ماله الخاص'],fi_invoice_no:['Invoice number (optional)','رقم الفاتورة (اختياري)'],fi_ref_opt:['Reference (optional)','المرجع (اختياري)'],
 fi_fn_help:['Program services, management and general, or fundraising','الخدمات البرامجية، أو الإدارة العامة، أو جمع التبرعات'],fi_zk_help:['The Quran 9:60 category this payment falls under. Ask your scholar if unsure.','مصرف الزكاة وفق سورة التوبة 60. اسأل أهل العلم عند الشك.'],
 fi_what_for:['What was it for?','ما الغرض منه؟'],fi_receipt_kept:['Receipt attached or kept','الإيصال مرفق أو محفوظ'],fi_receipt_help:['Reimbursements need a receipt under an IRS accountable plan. Keep the paper copy with your records.','تتطلب المبالغ المستردة إيصالًا وفق خطة المحاسبة المعتمدة لدى مصلحة الضرائب. احتفظ بالنسخة الورقية في سجلاتك.'],
 fi_bill_kept:['Bill kept on file','الفاتورة محفوظة في الملف'],fi_bill_kept_help:['Keep the paper bill with your records, or attach a copy under Files on the bill.','احتفظ بالفاتورة الورقية في سجلاتك، أو أرفق نسخة منها في قسم الملفات داخل الفاتورة.'],fi_submit:['Submit for approval','إرسال للموافقة'],fi_resubmit:['Save and resubmit','حفظ وإعادة الإرسال'],
 fi_e_vendor:['Enter the vendor or payee (at least 2 letters)','أدخل اسم المورد أو المستفيد (حرفان على الأقل)'],fi_e_who:['Enter the person to reimburse (at least 2 letters)','أدخل اسم الشخص (حرفان على الأقل)'],fi_e_due:['The due date must be on or after the bill date','يجب أن يكون تاريخ الاستحقاق في يوم الفاتورة أو بعده'],
 fi_bill_sent:['Submitted for approval','أُرسلت للموافقة'],fi_bill_sent_big:['Submitted. A second person with Manage access will approve it.','أُرسلت. سيوافق عليها شخص آخر لديه صلاحية الإدارة.'],fi_approved_ok:['Approved and recorded in the books','تمت الموافقة وسُجّلت في الدفاتر'],
 fi_send_back_help:['Say what needs to change. The person who entered it can fix it and resubmit.','اذكر ما يجب تغييره، ليتمكن مُدخلها من تصحيحها وإعادة إرسالها.'],fi_reason:['Reason','السبب'],fi_e_reason:['Write a short reason (at least 3 letters)','اكتب سببًا مختصرًا (3 أحرف على الأقل)'],fi_sent_back_ok:['Sent back for changes','أُعيدت للتصحيح'],fi_cancelled_ok:['Bill cancelled','أُلغيت الفاتورة'],
 fi_pay_help:['Records that the bill was paid. No money is sent from Masjid Hub; bank payments are not connected.','يسجّل أن الفاتورة دُفعت. لا تُرسَل أموال من Masjid Hub؛ المدفوعات البنكية غير مرتبطة.'],fi_e_checkno:['Enter the check number','أدخل رقم الشيك'],fi_paid_ok:['Payment recorded. No money was sent from Masjid Hub.','سُجّل الدفع. لم تُرسَل أموال من Masjid Hub.'],
 fi_void_help:['A correcting entry reverses the bill in the books. Use this if the bill was entered by mistake.','يعكس قيد تصحيحي الفاتورة في الدفاتر. استخدم هذا إذا أُدخلت الفاتورة خطأً.'],fi_void_pay_help:['A correcting entry reverses the payment, for example a voided check. The bill returns to To pay.','يعكس قيد تصحيحي الدفعة، مثل شيك ملغى. وتعود الفاتورة إلى «بانتظار الدفع».'],fi_pay_voided:['Payment voided','أُلغي الدفع'],fi_bill_voided:['Bill voided','أُلغيت الفاتورة'],
 fi_e_banks:['No bank or cash accounts yet','لا توجد حسابات بنكية أو نقدية بعد'],fi_e_banks_s:['Add your masjid\'s checking account to record deposits and reconcile statements.','أضف الحساب الجاري للمسجد لتسجيل الإيداعات وتسوية الكشوف.'],fi_add_bank:['Add bank account','إضافة حساب بنكي'],
 fi_book_bal:['Balance in books','الرصيد الدفتري'],fi_reconciled_bal:['Reconciled','المُسوّى'],fi_uncleared:['Uncleared items','بنود غير مُسوّاة'],fi_reconcile:['Reconcile','تسوية'],fi_recon_continue:['Continue reconciling','متابعة التسوية'],fi_h_recon_hist:['Finished reconciliations','التسويات المكتملة'],fi_stmt_of:['Statement of {d}','كشف {d}'],fi_reopen:['Reopen','إعادة فتح'],
 fi_recon_title:['Reconcile {a}','تسوية {a}'],fi_stmt_date:['Statement end date','تاريخ نهاية الكشف'],fi_begin_bal:['Beginning balance','الرصيد الافتتاحي'],fi_stmt_bal:['Statement ending balance','الرصيد الختامي في الكشف'],fi_cleared_bal:['Cleared balance','الرصيد المُسوّى'],
 fi_diff_zero:['Difference is $0.00. You can finish.','الفرق 0.00 دولار. يمكنك الإنهاء.'],fi_diff:['Difference: {a}','الفرق: {a}'],fi_edit_stmt:['Edit statement','تعديل بيانات الكشف'],fi_import_csv:['Import statement CSV','استيراد كشف CSV'],fi_finish:['Finish','إنهاء'],
 fi_recon_help:['Tick each item that appears on the bank statement. When the difference is $0.00, finish the reconciliation.','حدّد كل بند يظهر في كشف البنك. عندما يصبح الفرق 0.00 دولار، أنهِ التسوية.'],fi_rc_all:['All','الكل'],fi_rc_in:['Deposits','الإيداعات'],fi_rc_out:['Payments','المدفوعات'],fi_no_bank_txns:['No transactions in this account','لا توجد معاملات في هذا الحساب'],fi_after_stmt:['After statement date','بعد تاريخ الكشف'],fi_cleared:['Cleared','مُسوّى'],
 fi_recon_start_help:['Enter the numbers from your bank statement.','أدخل الأرقام من كشف الحساب البنكي.'],fi_stmt_bal_help:['Use a minus sign if the account is overdrawn','استخدم علامة الطرح إذا كان الحساب مكشوفًا'],fi_from_last:['from the reconciliation of {d}','من تسوية {d}'],fi_first_recon:['first reconciliation for this account','أول تسوية لهذا الحساب'],fi_start:['Start','بدء'],
 fi_e_stmt:['Enter the statement balance like 12500.00','أدخل رصيد الكشف مثل 12500.00'],fi_recon_started:['Reconciliation started','بدأت التسوية'],fi_recon_done:['Reconciliation finished','اكتملت التسوية'],fi_reopened_recon:['Reconciliation reopened','أُعيد فتح التسوية'],
 fi_del_recon_q:['Delete this reconciliation?','حذف هذه التسوية؟'],fi_del_recon_help:['Items you ticked go back to uncleared. Your transactions are not changed.','تعود البنود المحددة إلى غير مُسوّاة، ولا تتغير معاملاتك.'],fi_recon_deleted:['Reconciliation deleted','حُذفت التسوية'],
 fi_csv_help:['Download the statement from your bank as a CSV file. It is read in your browser and is not uploaded. Matching items are ticked for you.','نزّل الكشف من البنك بصيغة CSV. يُقرأ في متصفحك ولا يُرفع إلى الخادم، وتُحدَّد البنود المطابقة تلقائيًا.'],fi_csv_choose:['Choose CSV file','اختيار ملف CSV'],fi_csv_paste:['Or paste the CSV text','أو الصق نص CSV'],fi_csv_check:['Check statement','فحص الكشف'],
 fi_csv_apply:['Tick {n} matched','تحديد {n} مطابقة'],fi_csv_found:['{n} statement items','بنود الكشف: {n}'],fi_csv_matched:['{n} matched','مطابقة: {n}'],fi_csv_unmatched:['{n} not in the books','غير موجودة في الدفاتر: {n}'],
 fi_csv_missing:['On the statement, not in the books','في الكشف وليست في الدفاتر'],fi_csv_missing_help:['Record these, such as bank fees, with Record expense or Record deposit, then import again.','سجّل هذه البنود، مثل رسوم البنك، عبر «تسجيل مصروف» أو «تسجيل إيداع»، ثم استورد مجددًا.'],
 fi_csv_empty:['The file has no rows','الملف لا يحتوي على صفوف'],fi_csv_cols:['Could not find Date and Amount columns. The first row must have column names.','تعذّر العثور على عمودي التاريخ والمبلغ. يجب أن يحتوي الصف الأول على أسماء الأعمدة.'],fi_csv_none:['No usable rows were found','لم يُعثر على صفوف صالحة'],fi_csv_nothing:['Nothing to tick yet','لا شيء لتحديده بعد'],fi_csv_done:['{n} items ticked','حُدّد {n} بندًا'],
 fi_e_budgets:['No budgets yet','لا توجد موازنات بعد'],fi_e_budgets_s:['Plan the year by account and fund, then compare with actual results in Reports.','خطّط للسنة حسب الحساب والصندوق، ثم قارن بالنتائج الفعلية في التقارير.'],fi_new_budget:['New budget','موازنة جديدة'],
 fi_bud_draft:['Draft','مسودة'],fi_bud_adopted:['Adopted','معتمدة'],fi_income:['Income','الإيرادات'],fi_expenses:['Expenses','المصروفات'],fi_net:['Net','الصافي'],fi_adopt:['Adopt budget','اعتماد الموازنة'],fi_back_draft:['Set back to draft','إعادتها إلى مسودة'],fi_add_bline:['Add budget line','إضافة بند للموازنة'],fi_edit_bline:['Edit budget line','تعديل بند الموازنة'],
 fi_see_bva:['Compare with actual','مقارنة بالفعلي'],fi_adopted_note:['Adopted budgets are locked. A Finance manager can set it back to draft to change it.','الموازنات المعتمدة مقفلة. يمكن لمدير المالية إعادتها إلى مسودة لتعديلها.'],fi_no_blines:['No lines yet. Add income and expense accounts with their yearly amounts.','لا توجد بنود بعد. أضف حسابات الإيرادات والمصروفات بمبالغها السنوية.'],fi_phased:['By month','حسب الشهر'],
 fi_ph_even:['Same every month','متساوية كل شهر'],fi_ph_months:['Different by month','مختلفة حسب الشهر'],fi_annual:['Amount for the year','مبلغ السنة'],fi_annual_help:['Spread evenly over 12 months, for example Ramadan programs can use Different by month','يُوزَّع بالتساوي على 12 شهرًا، ويمكن لبرامج رمضان مثلًا استخدام «مختلفة حسب الشهر»'],
 fi_e_months:['Enter each month as an amount like 500.00, or leave it empty for zero','أدخل مبلغ كل شهر مثل 500.00، أو اتركه فارغًا ليكون صفرًا'],fi_e_bl_dup:['This account and fund already has a line. Change that line instead.','لهذا الحساب والصندوق بند بالفعل. عدّل ذلك البند.'],fi_bud_name:['Budget name','اسم الموازنة'],fi_bud_default:['Operating budget {y}','الموازنة التشغيلية {y}'],
 fi_bud_created:['Budget created','أُنشئت الموازنة'],fi_adopted_ok:['Budget adopted','اعتُمدت الموازنة'],fi_drafted_ok:['Budget set back to draft','أُعيدت الموازنة إلى مسودة'],fi_deleted:['Deleted','تم الحذف'],fi_saved:['Saved','تم الحفظ'],
 fi_r_sofp:['Statement of financial position','قائمة المركز المالي'],fi_r_soa:['Statement of activities','قائمة الأنشطة'],fi_r_func:['Functional expenses','المصروفات حسب الوظيفة'],fi_r_bva:['Budget vs actual','الموازنة مقابل الفعلي'],fi_r_funds:['Fund balances','أرصدة الصناديق'],fi_r_zakat:['Zakat received and distributed','الزكاة المستلمة والموزعة'],fi_r_tb:['Trial balance','ميزان المراجعة'],
 fi_fiscal_year:['Fiscal year','السنة المالية'],fi_through:['Through','حتى'],fi_all_funds:['All funds','كل الصناديق'],fi_fy:['FY {y}','السنة المالية {y}'],
 fi_unaudited:['Unaudited. Prepared in Masjid Hub on {d}.','غير مُدقَّقة. أُعدّت في Masjid Hub بتاريخ {d}.'],fi_as_of:['As of {d}','كما في {d}'],fi_period:['{a} to {b}','من {a} إلى {b}'],
 fi_assets:['Assets','الأصول'],fi_current_assets:['Cash and current assets','النقد والأصول المتداولة'],fi_long_assets:['Property, equipment and investments','الممتلكات والمعدات والاستثمارات'],fi_total_assets:['Total assets','إجمالي الأصول'],fi_liabilities:['Liabilities','الالتزامات'],fi_total_liab:['Total liabilities','إجمالي الالتزامات'],fi_none:['None','لا يوجد'],
 fi_net_assets:['Net assets','صافي الأصول'],fi_na_without:['Without donor restrictions','غير المقيدة من المتبرعين'],fi_na_und:['Undesignated','غير مخصصة'],fi_na_brd:['Designated by the board','مخصصة من مجلس الإدارة'],fi_na_with:['With donor restrictions','المقيدة من المتبرعين'],fi_na_pur:['Purpose or time restricted (incl. Zakat)','مقيدة بغرض أو وقت (ومنها الزكاة)'],fi_na_per:['Perpetual (waqf endowment)','دائمة (الوقف)'],
 fi_total_na:['Total net assets','إجمالي صافي الأصول'],fi_total_liab_na:['Total liabilities and net assets','إجمالي الالتزامات وصافي الأصول'],fi_oob_warn:['Assets do not equal liabilities plus net assets. Check for unusual entries.','الأصول لا تساوي الالتزامات مع صافي الأصول. راجع القيود غير المعتادة.'],
 fi_sofp_note:['Net assets are classified by fund, following FASB ASC 958.','صُنّف صافي الأصول حسب الصندوق وفق معيار FASB ASC 958.'],fi_col_without:['Without donor restrictions','غير مقيدة'],fi_col_with:['With donor restrictions','مقيدة'],fi_support_rev:['Support and revenue','الدعم والإيرادات'],fi_released:['Net assets released from restrictions','صافي الأصول المحررة من القيود'],
 fi_total_rev:['Total support and revenue','إجمالي الدعم والإيرادات'],fi_total_exp:['Total expenses','إجمالي المصروفات'],fi_transfers:['Opening balances and transfers','الأرصدة الافتتاحية والتحويلات'],fi_change_na:['Change in net assets','التغير في صافي الأصول'],fi_na_begin:['Net assets, beginning of period','صافي الأصول في بداية الفترة'],fi_na_end:['Net assets, end of period','صافي الأصول في نهاية الفترة'],
 fi_soa_note:['Spending from restricted funds is shown as released from restrictions; all expenses are reported without donor restrictions (ASC 958-205).','يُعرض الصرف من الصناديق المقيدة كأصول محررة من القيود، وتُعرض كل المصروفات ضمن غير المقيدة (ASC 958-205).'],
 fi_990_line:['Form 990 Part IX line','بند النموذج 990، الجزء التاسع'],fi_fn_program:['Program services','الخدمات البرامجية'],fi_fn_mgmt:['Management and general','الإدارة العامة'],fi_fn_fund:['Fundraising','جمع التبرعات'],fi_func_note:['Lines follow IRS Form 990, Part IX. Have your tax preparer review allocations.','البنود وفق النموذج 990، الجزء التاسع. اطلب من مُعِدّ الضرائب مراجعة التوزيع.'],
 fi_no_budget_fy:['No budget for this fiscal year','لا توجد موازنة لهذه السنة المالية'],fi_no_budget_fy_s:['Create a budget in Budgets, then compare it here.','أنشئ موازنة من تبويب الموازنات ثم قارنها هنا.'],fi_budget_ytd:['Budget to date','الموازنة حتى تاريخه'],fi_actual_ytd:['Actual to date','الفعلي حتى تاريخه'],fi_variance:['Over or under','الفرق'],fi_pct_annual:['% of year','% من السنة'],fi_not_budgeted:['Not budgeted','خارج الموازنة'],fi_total_income:['Total income','إجمالي الإيرادات'],
 fi_bva_note:['A positive difference is favorable: more income or less spending than planned.','الفرق الموجب في صالح المسجد: إيرادات أكثر أو صرف أقل من المخطط.'],fi_begin:['Beginning','البداية'],fi_end:['Ending','النهاية'],fi_transfers_short:['Transfers','التحويلات'],
 fi_no_zakat_fund:['No Zakat fund yet','لا يوجد صندوق للزكاة بعد'],fi_no_zakat_fund_s:['Add a fund of type Zakat al-mal or Zakat al-fitr in Setup to keep Zakat separate.','أضف صندوقًا من نوع زكاة المال أو زكاة الفطر من الإعداد لفصل أموال الزكاة.'],fi_zk_cat_col:['Recipient category','المصرف'],fi_bal_start:['Balance at start','الرصيد في البداية'],fi_received:['Received','المستلم'],fi_distributed:['Distributed, by category','الموزَّع حسب المصرف'],fi_zk_none:['No category recorded','بلا مصرف محدد'],fi_total_dist:['Total distributed','إجمالي الموزَّع'],fi_bal_end:['Balance at end','الرصيد في النهاية'],
 fi_zakat_note:['Categories follow Quran 9:60. Eligibility rules differ between schools of fiqh; follow your scholar\'s guidance.','المصارف وفق سورة التوبة 60، وتختلف شروط الاستحقاق بين المذاهب الفقهية؛ اتبع توجيه أهل العلم لديكم.'],
 fi_zk_fuqara:['The poor','الفقراء'],fi_zk_masakin:['The needy','المساكين'],fi_zk_amilin:['Zakat administrators','العاملون عليها'],fi_zk_muallafah:['Those whose hearts are to be reconciled','المؤلفة قلوبهم'],fi_zk_riqab:['Freeing captives','في الرقاب'],fi_zk_gharimin:['People in debt','الغارمون'],fi_zk_fisabilillah:['In the cause of Allah','في سبيل الله'],fi_zk_ibnsabil:['Stranded travelers','ابن السبيل'],
 fi_zk_about:['About the eight categories','عن مصارف الزكاة الثمانية'],fi_zk_about_p:['Quran 9:60 names eight categories of people who may receive Zakat. Record the category with every Zakat payment so the board can report how Zakat was used.','تذكر الآية 60 من سورة التوبة ثمانية مصارف للزكاة. سجّل المصرف مع كل صرف للزكاة ليتمكن المجلس من بيان أوجه صرفها.'],
 fi_zkd_fuqara:['people without enough for their basic needs','من لا يجدون ما يكفي حاجاتهم الأساسية'],fi_zkd_masakin:['people who have some means but not enough','من لديهم بعض المال ولا يكفيهم'],fi_zkd_amilin:['people appointed to collect and distribute Zakat','المكلفون بجمع الزكاة وتوزيعها'],fi_zkd_muallafah:['people whose hearts are inclined toward Islam, or new Muslims','من يُرجى تأليف قلوبهم للإسلام أو حديثو الإسلام'],fi_zkd_riqab:['freeing people from bondage','تحرير الرقاب من الأسر والعبودية'],fi_zkd_gharimin:['people overwhelmed by debt for lawful needs','المثقلون بالديون في حاجات مشروعة'],fi_zkd_fisabilillah:['in the cause of Allah, as your scholars define it','في سبيل الله وفق ما يحدده أهل العلم لديكم'],fi_zkd_ibnsabil:['travelers cut off from their means','المسافر المنقطع عن ماله'],
 fi_zk_scholar:['Masjid Hub records categories only. Whether a payment is eligible, whether the masjid may take an administrator share, and how long Zakat may be held are questions for your scholar.','يسجّل Masjid Hub المصارف فقط. أما استحقاق الصرف، وجواز أخذ المسجد حصة العاملين عليها، ومدة الاحتفاظ بالزكاة، فهي مسائل لأهل العلم لديكم.'],
 fi_set_accounts:['Chart of accounts','دليل الحسابات'],fi_set_funds:['Funds','الصناديق'],fi_set_settings:['Settings','الإعدادات'],fi_add_account:['Add account','إضافة حساب'],fi_edit_account:['Edit account','تعديل الحساب'],fi_inactive:['Inactive','غير نشط'],fi_990_short:['990 line {l}','بند 990: {l}'],
 fi_type_asset:['Assets','الأصول'],fi_type_liability:['Liabilities','الالتزامات'],fi_type_netassets:['Net assets','صافي الأصول'],fi_type_revenue:['Income','الإيرادات'],fi_type_expense:['Expenses','المصروفات'],
 fi_sub_bank:['Bank account','حساب بنكي'],fi_sub_cash:['Cash on hand','نقد في الصندوق'],fi_sub_receivable:['Receivable','مستحقات'],fi_sub_prepaid:['Prepaid','مدفوع مقدمًا'],fi_sub_fixed:['Property and equipment','ممتلكات ومعدات'],fi_sub_contra:['Accumulated depreciation','مجمع الإهلاك'],fi_sub_investment:['Investment','استثمار'],fi_sub_other:['Other','أخرى'],fi_sub_payable:['Payable','دائنون'],fi_sub_accrued:['Accrued','مستحقات متراكمة'],fi_sub_deferred:['Received in advance','مقبوض مقدمًا'],fi_sub_loan:['Loan','قرض'],fi_sub_:['—','—'],
 fi_acct_type:['Account type','نوع الحساب'],fi_type_help:['The type cannot be changed later','لا يمكن تغيير النوع لاحقًا'],fi_acct_no:['Account number','رقم الحساب في الدليل'],fi_acct_no_help:['Like 5230. Up to 10 characters.','مثل 5230، حتى 10 خانات.'],fi_subtype:['Kind','الفئة'],fi_acct_name:['Account name','اسم الحساب'],
 fi_last4:['Last 4 digits of the bank account (optional)','آخر 4 أرقام من الحساب البنكي (اختياري)'],fi_last4_help:['Only the last 4 digits are stored, never the full number','تُحفظ آخر 4 أرقام فقط، ولا يُحفظ الرقم الكامل أبدًا'],fi_def_functional:['Usual functional class','التصنيف الوظيفي المعتاد'],
 fi_active:['Active','نشط'],fi_active_help:['Inactive items stay in reports but cannot be picked for new entries','تبقى العناصر غير النشطة في التقارير ولا يمكن اختيارها في قيود جديدة'],
 fi_e_code:['Enter an account number (1 to 10 characters)','أدخل رقم الحساب (من 1 إلى 10 خانات)'],fi_e_code_dup:['Another account already uses this number','يستخدم حساب آخر هذا الرقم'],fi_e_name:['Enter a name (at least 2 letters)','أدخل اسمًا (حرفان على الأقل)'],fi_e_last4:['Enter exactly 4 digits, or leave it empty','أدخل 4 أرقام بالضبط، أو اتركه فارغًا'],fi_acct_added:['{n} added','تمت إضافة {n}'],
 fi_add_fund_btn:['Add fund','إضافة صندوق'],fi_edit_fund:['Edit fund','تعديل الصندوق'],fi_funds_help:['Every line in the books belongs to a fund, so each fund\'s balance is always known. Zakat stays in its own fund.','كل بند في الدفاتر ينتمي إلى صندوق، فيُعرف رصيد كل صندوق دائمًا، وتبقى الزكاة في صندوقها الخاص.'],fi_no_funds:['No funds yet','لا توجد صناديق بعد'],
 fi_kind_general:['General (unrestricted)','عام (غير مقيد)'],fi_kind_board:['Board-designated','مخصص من مجلس الإدارة'],fi_kind_purpose:['Restricted to a purpose','مقيد بغرض'],fi_kind_time:['Restricted to a time','مقيد بوقت'],fi_kind_perpetual:['Waqf / endowment','وقف'],fi_kind_zakat:['Zakat al-mal','زكاة المال'],fi_kind_fitr:['Zakat al-fitr','زكاة الفطر'],fi_kind_sadaqah:['Sadaqah','صدقات'],
 fi_kindd_general:['Day-to-day money the board can use for any purpose','أموال يومية يمكن للمجلس استخدامها لأي غرض'],fi_kindd_board:['Set aside by the board; the board can release it','يخصصها المجلس ويمكنه رفع التخصيص'],fi_kindd_purpose:['Donors said what it must be used for, like a building','حدد المتبرعون غرض استخدامها، مثل البناء'],fi_kindd_time:['Donors said when it can be used','حدد المتبرعون وقت استخدامها'],fi_kindd_perpetual:['The principal is kept forever; only its income is used','يُحفظ الأصل دائمًا ويُستخدم ريعه فقط'],fi_kindd_zakat:['Given only to eligible recipients (Quran 9:60)','تُصرف للمستحقين فقط (التوبة 60)'],fi_kindd_fitr:['Collected before Eid al-Fitr for those in need','تُجمع قبل عيد الفطر للمحتاجين'],fi_kindd_sadaqah:['Voluntary charity; choose whether donors restricted it','صدقة تطوعية؛ حدد إن كان المتبرعون قيدوها'],
 fi_nac:['Net asset class','فئة صافي الأصول'],fi_nac_without:['Without donor restrictions','غير مقيد من المتبرعين'],fi_nac_with:['With donor restrictions','مقيد من المتبرعين'],fi_nac_board:['Board-designated','مخصص من المجلس'],fi_nac_help:['Choose With if donors gave it for a specific use, such as helping the needy','اختر «مقيد» إذا قدمها المتبرعون لاستخدام محدد، مثل مساعدة المحتاجين'],
 fi_fund_name:['Fund name','اسم الصندوق'],fi_fund_kind:['Type of fund','نوع الصندوق'],fi_fund_desc:['Description (optional)','الوصف (اختياري)'],fi_fund_added:['{n} added','تمت إضافة {n}'],
 fi_prefs:['Preferences','التفضيلات'],fi_fy_start:['Fiscal year starts in','تبدأ السنة المالية في'],fi_fy_help:['Most masjids use January. Match your Form 990 tax year.','تستخدم معظم المساجد شهر يناير. طابِقها مع السنة الضريبية في النموذج 990.'],fi_threshold:['Second approval needed from','تلزم موافقة ثانية ابتداءً من'],fi_threshold_v:['{a} or more','{a} أو أكثر'],
 fi_threshold_help:['Bills of this amount or more must be approved by a second person with Manage access. Enter 0 to require it for every bill.','الفواتير بهذا المبلغ أو أكثر يجب أن يعتمدها شخص آخر لديه صلاحية الإدارة. أدخل 0 لاشتراط ذلك لكل فاتورة.'],fi_ap_acct:['Accounts payable account','حساب الدائنين'],fi_ap_help:['Approved bills wait here until they are paid','تبقى الفواتير المعتمدة هنا حتى تُدفع'],fi_not_set:['Not set','غير محدد'],fi_e_ap:['Choose the accounts payable account','اختر حساب الدائنين'],
 fi_manage_only:['Only Finance managers can change these settings.','يستطيع مديرو المالية فقط تغيير هذه الإعدادات.'],fi_close_books:['Close the books','إقفال الدفاتر'],fi_close_help:['After the monthly or yearly review, close the period so nothing can be posted on or before that date.','بعد المراجعة الشهرية أو السنوية، أقفل الفترة حتى لا يُرحَّل أي قيد في ذلك التاريخ أو قبله.'],
 fi_locked_through:['Closed through','مقفلة حتى'],fi_all_open:['All periods are open','كل الفترات مفتوحة'],fi_reopen_all:['Reopen all periods','إعادة فتح كل الفترات'],fi_close_period:['Close period','إقفال الفترة'],fi_close_dlg_help:['Entries dated on or before this date cannot be posted, reversed or approved. You can reopen later.','لا يمكن ترحيل القيود المؤرخة في هذا التاريخ أو قبله أو عكسها أو اعتمادها، ويمكنك إعادة الفتح لاحقًا.'],
 fi_close_through:['Close through','إقفال حتى'],fi_e_future_close:['Pick today or an earlier date','اختر اليوم أو تاريخًا سابقًا'],fi_closed_ok:['Books closed through {d}','أُقفلت الدفاتر حتى {d}'],fi_reopened_ok:['All periods reopened','أُعيد فتح كل الفترات'],
 fi_wz_basics:['Fiscal year and approvals','السنة المالية والموافقات'],fi_wz_basics_s:['These two settings shape every report and every bill. You can change them later in Setup.','يحدد هذان الإعدادان شكل كل تقرير وكل فاتورة، ويمكنك تغييرهما لاحقًا من الإعداد.'],
 fi_wz_coa:['Chart of accounts','دليل الحسابات'],fi_wz_coa_s:['The list of accounts your money is recorded in. Most masjids start from the standard list.','قائمة الحسابات التي تُسجَّل فيها أموالك. تبدأ معظم المساجد بالقائمة النموذجية.'],
 fi_wz_own:['Start with an empty list','البدء بقائمة فارغة'],fi_wz_own_s:['For bookkeepers bringing their own chart of accounts. You add every account yourself.','لمن لديه دليل حسابات خاص. ستضيف كل حساب بنفسك.'],
 fi_wz_funds:['Funds','الصناديق'],fi_wz_funds_s:['Keep the funds your masjid uses. Zakat stays in its own fund so it is never mixed with general money.','أبقِ الصناديق التي يستخدمها مسجدك. تبقى الزكاة في صندوقها الخاص فلا تختلط بالأموال العامة.'],
 fi_wz_required:['always kept','يبقى دائمًا'],fi_wz_funds_more:['You can add funds, such as a Ramadan fund, at any time in Setup.','يمكنك إضافة صناديق أخرى، مثل صندوق رمضان، في أي وقت من الإعداد.'],
 fi_wz_banks:['Bank accounts','الحسابات البنكية'],fi_wz_banks_s:['Name each bank account and cash box the masjid uses. Only the last 4 digits are kept.','سمِّ كل حساب بنكي وصندوق نقدي يستخدمه المسجد. تُحفظ آخر 4 أرقام فقط.'],
 fi_wz_use_acct:['Use {n}','استخدام {n}'],fi_e_wz_bank:['Keep at least one bank or cash account, so deposits have somewhere to go','أبقِ حسابًا بنكيًا أو نقديًا واحدًا على الأقل حتى تُسجَّل فيه الإيداعات'],
 fi_wz_opening:['Opening balances','الأرصدة الافتتاحية'],fi_wz_opening_s:['Copy each balance from your last bank statement, then say which fund the money belongs to. Leave everything empty to do this later.','انسخ كل رصيد من آخر كشف حساب بنكي، ثم حدّد الصندوق الذي يملك المال. اترك الحقول فارغة لإدخالها لاحقًا.'],
 fi_setup_partial:['Finance is set up, but one step did not finish: {m}. Complete it in Setup.','أُعدّ قسم المالية، لكن خطوة واحدة لم تكتمل: {m}. أكملها من الإعداد.'],
 fi_ob_bank_total:['Bank total','إجمالي البنوك'],fi_ob_fund_total:['Funds total','إجمالي الصناديق'],fi_ob_date:['Balances as of','الأرصدة بتاريخ'],fi_ob_date_help:['Use the end date of your last bank statement','استخدم تاريخ نهاية آخر كشف حساب بنكي'],
 fi_ob_banks:['Balance in each account','الرصيد في كل حساب'],fi_ob_funds:['Which funds own this money','الصناديق المالكة لهذا المال'],fi_ob_funds_help:['For example, Zakat collected but not yet given out belongs to the Zakat fund. The funds must add up to the bank total.','مثلًا: الزكاة التي جُمعت ولم تُوزَّع بعد تخص صندوق الزكاة. يجب أن يساوي مجموع الصناديق إجمالي البنوك.'],
 fi_e_ob_amt:['Enter an amount like 1250.00, or leave it empty','أدخل مبلغًا مثل 1250.00، أو اتركه فارغًا'],fi_e_ob_match:['The banks total {b} but the funds total {f}. Change the amounts so they are equal.','إجمالي البنوك {b} وإجمالي الصناديق {f}. عدّل المبالغ حتى يتساويا.'],
 fi_ob_amounts:['Amounts','المبالغ'],fi_ob_none:['None entered; add them later','لم تُدخل؛ أضفها لاحقًا'],fi_ob_memo:['Opening balances','الأرصدة الافتتاحية'],
 fi_ob_exists:['Opening balances were already entered as of {d}. Entering more adds to them.','أُدخلت الأرصدة الافتتاحية من قبل بتاريخ {d}. أي إدخال جديد يُضاف إليها.'],fi_e_ob_zero:['Enter the balance of at least one account','أدخل رصيد حساب واحد على الأقل'],
 fi_e_ob_na:['Add a Net assets account in Setup first, such as 3000 Net assets without donor restrictions','أضف حساب صافي أصول من الإعداد أولًا، مثل 3000 صافي الأصول غير المقيدة'],fi_ob_save:['Record opening balances','تسجيل الأرصدة الافتتاحية'],fi_ob_ok:['Opening balances of {a} recorded','سُجّلت أرصدة افتتاحية بمبلغ {a}'],
 fi_bill_wz:['New bill or reimbursement','فاتورة أو طلب استرداد جديد'],fi_wb_who:['Who and how much','لمن وكم'],fi_wb_who_s:['Copy these from the bill or the receipt.','انسخها من الفاتورة أو الإيصال.'],
 fi_wb_vendor_help:['The company or person to be paid','الشركة أو الشخص المستحق للدفع'],fi_wb_due_help:['Most vendors give 30 days','يمنح معظم الموردين مهلة 30 يومًا'],fi_wb_type:['Type','النوع'],
 fi_wb_what:['What it was for','الغرض منها'],fi_wb_what_s:['This decides where the cost shows in the reports.','يحدد هذا مكان ظهور التكلفة في التقارير.'],fi_e_what_for:['Say what was bought (at least 3 letters)','اذكر ما تم شراؤه (3 أحرف على الأقل)'],
 fi_receipt_t:['Receipt','الإيصال'],fi_receipt_s:['Attach the bill or receipt: choose a PDF or photo, or scan the paper with your phone camera.','أرفق الفاتورة أو الإيصال: اختر ملف PDF أو صورة، أو امسح الورقة بكاميرا هاتفك.'],
 fi_rcpt_choose:['Choose file','اختيار ملف'],fi_rcpt_scan:['Scan','مسح ضوئي'],fi_rcpt_scanned:['scanned','ممسوح ضوئيًا'],fi_rcpt_remove:['Remove {n}','إزالة {n}'],
 fi_wb_paper_help:['Turn this on if the paper bill is filed at the masjid','فعّل هذا إذا كانت الفاتورة الورقية محفوظة في المسجد'],fi_e_rcpt:['Add a receipt, or confirm the paper receipt is kept. Reimbursements need one under an IRS accountable plan.','أضف إيصالًا، أو أكّد حفظ الإيصال الورقي؛ فطلبات الاسترداد تحتاج إليه وفق خطة المحاسبة لدى مصلحة الضرائب.'],
 fi_rcpt_n:['{n} file(s) to attach','ملفات للإرفاق: {n}'],fi_paper_yes:['Paper copy kept','النسخة الورقية محفوظة'],fi_wb_one_ok:['Anyone with Edit access to Finance can approve this bill.','يستطيع أي شخص لديه صلاحية التعديل في المالية اعتماد هذه الفاتورة.'],
 fi_rcpt_fail:['{s} The receipt was not attached: {m} Keep the paper copy, or attach it later from the bill.','{s} لم يُرفق الإيصال: {m} احتفظ بالنسخة الورقية، أو أرفقه لاحقًا من الفاتورة.'],fi_rcpt_ok:['{s} {n} file(s) attached.','{s} أُرفقت ملفات: {n}.'],
 fi_rcpt_big:['This file is larger than 20 MB. Choose a smaller file or scan fewer pages.','حجم الملف أكبر من 20 ميغابايت. اختر ملفًا أصغر أو امسح صفحات أقل.'],fi_rcpt_name:['Receipt {p}','إيصال {p}'],
 fi_mc_title:['Month-end close','إقفال نهاية الشهر'],fi_mc_finish:['Lock the period','قفل الفترة'],fi_mc_start:['Review and close a month','مراجعة شهر وإقفاله'],fi_mc_card_s:['Reconcile, review, then lock the month so nothing changes after the board sees it.','سوِّ الحسابات وراجعها، ثم أقفل الشهر حتى لا يتغير شيء بعد اطلاع المجلس عليه.'],
 fi_mc_period:['Period','الفترة'],fi_mc_period_s:['Pick the last day to close, usually the end of last month.','اختر آخر يوم يُقفل، وغالبًا نهاية الشهر الماضي.'],fi_mc_now:['Books are closed through {d}','الدفاتر مقفلة حتى {d}'],
 fi_mc_bank:['Bank reconciliation','تسوية البنوك'],fi_mc_bank_s:['Each account with activity should be reconciled through this date.','يجب تسوية كل حساب فيه حركة حتى هذا التاريخ.'],fi_mc_no_bank:['No bank activity up to this date','لا توجد حركة بنكية حتى هذا التاريخ'],
 fi_mc_ackr:['Close without reconciling every account','الإقفال دون تسوية كل الحسابات'],fi_mc_ackr_s:['You can still reconcile later. Reconciling first catches missing or duplicate entries.','يمكنك التسوية لاحقًا، لكن التسوية أولًا تكشف القيود الناقصة أو المكررة.'],
 fi_mc_ackr_e:['Reconcile the accounts above, or turn on Close without reconciling every account','سوِّ الحسابات أعلاه، أو فعّل «الإقفال دون تسوية كل الحسابات»'],fi_mc_all_rec:['Every account is reconciled through this date','كل الحسابات مُسوّاة حتى هذا التاريخ'],fi_mc_unrec_n:['{n} not reconciled','غير مُسوّاة: {n}'],
 fi_mc_open:['Open items','البنود المفتوحة'],fi_mc_open_s:['Drafts and bills dated in this period need to be finished first.','يجب إنهاء المسودات والفواتير المؤرخة في هذه الفترة أولًا.'],fi_open:['Open','فتح'],
 fi_mc_open_why:['After closing, these cannot be posted or approved on their current dates.','بعد الإقفال لا يمكن ترحيلها أو اعتمادها بتواريخها الحالية.'],fi_mc_acko:['Close anyway','الإقفال على أي حال'],fi_mc_acko_s:['They stay as they are. Change their dates later to finish them.','تبقى كما هي، ويمكنك تغيير تواريخها لاحقًا لإنهائها.'],
 fi_mc_acko_e:['Finish the items above, or turn on Close anyway','أنهِ البنود أعلاه، أو فعّل «الإقفال على أي حال»'],fi_mc_open_none:['No drafts or bills waiting in this period','لا مسودات ولا فواتير معلقة في هذه الفترة'],fi_mc_open_n:['{n} left open','بنود متروكة مفتوحة: {n}'],
 fi_mc_results:['Review the month','مراجعة الشهر'],fi_mc_results_s:['Check that these numbers look right. Open a report for the details.','تأكد من صحة هذه الأرقام، وافتح تقريرًا لمعرفة التفاصيل.'],
 fi_mc_review:['Entries dated on or before {d} will be locked. A Finance manager can reopen them later.','ستُقفل القيود المؤرخة في {d} أو قبله، ويمكن لمدير المالية إعادة فتحها لاحقًا.'],
 fi_bulk_btn:['Approve several','اعتماد عدة فواتير'],fi_bulk_title:['Approve bills','اعتماد الفواتير'],fi_bulk_help:['Bills you are allowed to approve are listed. Untick any you want to look at first.','تظهر الفواتير التي يحق لك اعتمادها. ألغِ تحديد ما تريد مراجعته أولًا.'],
 fi_bulk_sel:['{n} selected','المحدد: {n}'],fi_bulk_go:['Approve {n}','اعتماد {n}'],fi_bulk_none:['Select at least one bill','حدد فاتورة واحدة على الأقل'],fi_bulk_some:['{n} approved. One could not be approved: {m}','اعتُمدت {n}. تعذّر اعتماد واحدة: {m}'],fi_bulk_done:['{n} bills approved and recorded in the books','اعتُمدت {n} فواتير وسُجّلت في الدفاتر'],
 fi_docs_bill:['Bill and documents','الفاتورة والمستندات'],fi_docs_receipt:['Receipts','الإيصالات'],fi_docs_entry:['Supporting documents','المستندات المؤيدة'],fi_docs_stmt:['Bank statement','كشف الحساب البنكي'],fi_docs_budget:['Board approval and notes','موافقة المجلس والملاحظات'],
 fi_ob1:['Set up Finance','إعداد المالية'],fi_ob1s:['Fiscal year, chart of accounts, funds and bank accounts','السنة المالية ودليل الحسابات والصناديق والحسابات البنكية'],
 fi_ob2:['Enter opening balances','إدخال الأرصدة الافتتاحية'],fi_ob2s:['From your last bank statement, split by fund','من آخر كشف بنكي، موزعة حسب الصندوق'],
 fi_ob3:['Record your first deposit','تسجيل أول إيداع'],fi_ob3s:['For example a Jumuah collection, with Zakat kept separate','مثل تبرعات الجمعة مع فصل الزكاة'],
 fi_ob4:['Enter your first bill','إدخال أول فاتورة'],fi_ob4s:['Attach the receipt and send it for approval','أرفق الإيصال وأرسلها للموافقة'],
 fi_ob5:['Create this year\'s budget','إنشاء موازنة هذا العام'],fi_ob5s:['So the board can compare plan with actual','ليقارن المجلس الخطة بالفعلي'],
 fi_ob6:['Reconcile a bank account','تسوية حساب بنكي'],fi_ob6s:['Match the books to your bank statement','مطابقة الدفاتر مع كشف البنك'],
 fi_summary:['Cash {c} · {n} bills to approve','النقد {c} · فواتير بانتظار الموافقة: {n}'],fi_s_bill:['Bill','فاتورة'],fi_s_entry:['Transaction','معاملة'],fi_s_account:['Account','حساب'],fi_tile:['Bills to approve','فواتير بانتظار الموافقة']
};
const i18n={en:{},ar:{}};for(const k in W){i18n.en[k]=W[k][0];i18n.ar[k]=W[k][1]}

register({key:'finance',icon:'account_balance',core:false,defaultOn:true,order:75,i18n,seed:'FiSeedDemo',
 css:`.fi_grid{display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(min(260px,100%),1fr))}.fi_card{border:1px solid var(--outline-variant);background:var(--surface-low);border-radius:12px;padding:16px;display:flex;flex-direction:column;gap:10px;min-width:0}
.fi_ctop{display:flex;gap:12px;align-items:flex-start}.fi_ctop .grow{flex:1;min-width:0}.fi_h{margin:0}.fi_tags{display:flex;gap:6px;flex-wrap:wrap}.fi_quick{margin:12px 0 4px;flex-wrap:wrap}.fi_amt{min-width:96px;text-align:end}.fi_neg{color:var(--error)}
.fi_mini{margin:8px 0}.fi_note{display:flex;gap:8px;align-items:flex-start}.fi_note .ms{font-size:20px;flex:none}.fi_chips{flex-wrap:wrap}.fi_bar{display:flex;gap:8px;margin-bottom:8px}.fi_search{flex:1;max-width:480px}
.fi_scroll{overflow-x:auto;max-width:100%}.fi_tbl{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}.fi_tbl th,.fi_tbl td{padding:10px 8px;border-bottom:1px solid var(--outline-variant);text-align:start;vertical-align:top}.fi_tbl th{font-weight:600;font-size:12px;color:var(--on-surface-variant)}.fi_tbl .r{text-align:end;white-space:nowrap}
.fi_tbl tfoot td{font-weight:700;border-bottom:0}.fi_rtbl{min-width:520px}.fi_sec td{font-weight:700;padding-top:18px;color:var(--primary)}.fi_sub td{font-weight:600}.fi_totrow td{font-weight:700}.fi_grand td{font-weight:700;border-top:2px solid var(--on-surface);border-bottom:3px double var(--on-surface)}
.fi_rep{border:1px solid var(--outline-variant);border-radius:12px;background:var(--surface-lowest,var(--panel));padding:20px;margin-top:12px}.fi_rhead{text-align:center;margin-bottom:12px}.fi_rhead h2{margin:4px 0}.fi_rfoot{margin-top:12px}
.fi_ctl{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0 0}.fi_ctl .tf{min-width:160px;flex:1;max-width:260px}
.fi_jl{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1.3fr) minmax(0,1fr) minmax(0,1fr) auto;gap:8px;align-items:center;padding:8px 0;border-bottom:1px solid var(--outline-variant)}.fi_jfn{grid-column:1/3}.fi_jzk{grid-column:3/6}.fi_jerr{grid-column:1/-1;color:var(--error)}
.fi_sp{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1.6fr) minmax(0,1fr) auto;gap:8px;align-items:center;padding:6px 0}.fi_spx{grid-template-columns:minmax(0,1.6fr) minmax(0,1.2fr) minmax(0,1fr) auto}
.fi_tot{display:flex;gap:16px;align-items:center;flex-wrap:wrap;padding:8px 0}.fi_steps{display:grid;gap:8px;margin-top:12px}.fi_step{display:flex;gap:8px;align-items:center;color:var(--on-surface-variant)}.fi_step.on{color:var(--on-surface)}.fi_step.on .ms{color:var(--primary)}
.fi_kv2{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:12px}.fi_kv2>div{display:flex;flex-direction:column;gap:2px}.fi_diff{display:flex;gap:8px;align-items:center;font-weight:600;color:var(--error)}.fi_diff.ok{color:var(--primary)}
.fi_rrow .fi_cb .ms{font-size:24px;color:var(--on-surface-variant)}.fi_rrow.on .fi_cb .ms{color:var(--primary)}.fi_rrow.later{opacity:.7}.fi_code{font-size:12px;width:auto;min-width:48px;padding:0 6px}
.fi_months{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.fi_file{align-self:flex-start;cursor:pointer}.fi_zkinfo summary{cursor:pointer}.fi_zkinfo ol{padding-inline-start:20px;margin:0}
.fi_opts{display:grid;gap:8px}.fi_opt{display:flex;gap:12px;align-items:center;text-align:start;padding:12px;border:1px solid var(--outline-variant);border-radius:12px;background:none;color:inherit;font:inherit;cursor:pointer;width:100%}.fi_opt.on{border-color:var(--primary);background:var(--md-sys-color-secondary-container)}.fi_opt .grow{display:flex;flex-direction:column;gap:2px;flex:1;min-width:0}.fi_optck{color:var(--primary)}
.fi_wbank{border:1px solid var(--outline-variant);border-radius:12px;padding:8px 12px;display:flex;flex-direction:column;gap:8px}.fi_wbank.off{background:var(--surface-low)}.fi_wbank_h{display:flex;gap:12px;align-items:center}.fi_wb_btns{flex-wrap:wrap}
.fi_cards{display:grid;gap:12px;margin-top:16px}.fi_slot{margin-top:12px}.fi_slot:empty{display:none}.fi_ob{margin:16px auto 0;max-width:640px}.fi_mccard{margin-top:16px}
@media (max-width:599px){.fi_jl{grid-template-columns:minmax(0,1fr) minmax(0,1fr) auto}.fi_ja{grid-column:1/3}.fi_jf{grid-column:1/3}.fi_jx{grid-row:1;grid-column:3}.fi_jfn,.fi_jzk{grid-column:1/-1}.fi_sp,.fi_spx{grid-template-columns:minmax(0,1fr) minmax(0,1fr) auto}.fi_sp>label:nth-child(2){grid-column:1/3;grid-row:2}.fi_months{grid-template-columns:repeat(2,minmax(0,1fr))}.fi_rep{padding:12px}.fi_amt{min-width:0}}`,
 view,
 summary(){if(!sync()||!M.cfg)return'';return t('fi_summary',{c:fm(cashTotal()),n:pendingBills().length})},
 home(){LD();if(!sync()||!M.cfg)return{};const att=[];
  if(canM())pendingBills().forEach(b=>att.push({icon:'approval',tone:'ter',title:b.payee+' · '+fm(b.amt),sub:t('fi_att_approve'),tag:{tone:'info',label:t('mod_finance')},act:'fi_bill',data:{id:b.id}}));
  if(canE())unpaidBills().filter(overdue).forEach(b=>att.push({icon:'event_busy',tone:'hi',title:b.payee+' · '+fm(b.amt),sub:t('fi_att_overdue',{d:fD(b.due)}),tag:{tone:'bad',label:t('mod_finance')},act:'fi_bill',data:{id:b.id}}));
  const up=canE()?unpaidBills().filter(b=>b.due&&b.due>=today()&&dayDiff(b.due,today())<=14).map(b=>({date:pD(b.due),title:b.payee,sub:t('fi_due',{d:fD(b.due)})+' · '+fm(b.amt),act:'fi_bill',data:{id:b.id}})):[];
  return{tiles:canM()&&pendingBills().length?[{icon:'approval',value:String(pendingBills().length),label:t('fi_tile'),act:'fi_tab',data:{v:'bills'},alert:true}]:[],attention:att.slice(0,4),upcoming:up}},
 search(q){if(!sync()||!M.cfg)return[];const m=(...a)=>a.join(' ').toLowerCase().includes(q);const R=[];
  M.bills.forEach(b=>{if(m(b.payee,b.ref,b.memo))R.push({icon:'receipt_long',title:b.payee+' · '+fm(b.amt),sub:t('fi_s_bill')+' · '+t('fi_bs_'+b.status),act:'fi_bill',data:{id:b.id}})});
  M.js.forEach(j=>{if(m(j.payee,j.memo,j.checkNo))R.push({icon:srcIcon[j.src]||'receipt',title:jTitle(j)+' · '+fm(jTotal(j)),sub:t('fi_s_entry')+' · '+fD(j.date),act:'fi_jview',data:{id:j.id}})});
  M.accts.forEach(a=>{if(m(a.code,a.name))R.push({icon:'list_alt',title:a.code+' · '+a.name,sub:t('fi_s_account'),act:'fi_tab',data:{v:'setup'}})});
  return R.slice(0,5)},
 create(){if(!canE()||!M||!M.cfg||!M.accts.length)return[];return[{icon:'savings',label:t('fi_rec_dep'),act:'fi_dep'},{icon:'payments',label:t('fi_rec_exp'),act:'fi_exp'},{icon:'receipt_long',label:t('fi_new_bill'),act:'fi_bill_new'},{icon:'request_quote',label:t('fi_new_reimb'),act:'fi_reimb_new'},{icon:'edit_note',label:t('fi_new_je'),act:'fi_je'}]},
 fab(){if(st.page!=='main'||!M||!M.cfg||!canE()||!M.accts.length)return null;if(st.tab==='overview')return{icon:'savings',label:t('fi_rec_dep'),act:'fi_dep'};const d=deskAct(st.tab);return d?{icon:d[0],label:t(d[1]),act:d[2]}:null},
 actions:A,
 /* "Get started" checklist (Home and the Finance empty state): modeled on the Aplos getting-started checklist */
 onboarding:()=>{const R=()=>{const l=LD();if(!l.data)return null;return sync()};const D=f=>()=>{const m=R();return m?!!(m.cfg&&f(m)):null};
  return[{id:'setup',title:t('fi_ob1'),sub:t('fi_ob1s'),done:D(m=>m.accts.length>0),act:'fi_setup'},
   {id:'opening',title:t('fi_ob2'),sub:t('fi_ob2s'),done:D(m=>m.js.some(j=>j.src==='opening'&&j.status==='posted')),act:'fi_opening'},
   {id:'deposit',title:t('fi_ob3'),sub:t('fi_ob3s'),done:D(m=>m.js.some(j=>j.src==='deposit')),act:'fi_dep'},
   {id:'bill',title:t('fi_ob4'),sub:t('fi_ob4s'),done:D(m=>m.bills.length>0),act:'fi_bill_new'},
   {id:'budget',title:t('fi_ob5'),sub:t('fi_ob5s'),done:D(m=>m.budgets.length>0),act:'fi_bud_new'},
   {id:'recon',title:t('fi_ob6'),sub:t('fi_ob6s'),done:D(m=>m.recons.some(r=>r.status==='done')),act:'fi_ob_recon'}]},
 /* Workflows → "Linked to" opens the record */
 openRecord:(entity,id)=>{if(entity==='bill')return A.fi_bill({id});if(entity==='entry')return A.fi_jview({id});
  if(entity==='recon'){st.reconId=id;st.page='recon';st.rchip='all';return MH.view==='finance'?render():go('finance')}
  if(entity==='budget'){st.page='main';st.tab='budgets';st.chip.bud=id;return MH.view==='finance'?render():go('finance')}
  go('finance')},
 onInput(e){const id=e.target.id||'';
  if(id.startsWith('fi_ob_')&&obCtx&&obCtx.w){obCtx.w.read();const el=MH.$('#fi_ob_tot');if(el)el.innerHTML=obTotHtml(obCtx.w.v,obCtx.bl(),obCtx.fl(),obCtx.part);return true}
  if(id.startsWith('fi_f_')){st.f[id.slice(5)]=e.target.value;return true}
  let m=/^fi_l_(\d+)_(\w+)$/.exec(id);if(m&&st.jl[+m[1]]){st.jl[+m[1]][m[2]]=e.target.value;const tot=MH.$('#fi_tot');if(tot)tot.innerHTML=totalsHtml();return true}
  m=/^fi_s_(\d+)_(\w+)$/.exec(id);if(m&&st.jl[+m[1]]){st.jl[+m[1]][m[2]]=e.target.value;const tot=MH.$('#fi_sptot');if(tot)tot.innerHTML=`<span>${t(st.ctx.kind==='dep'?'fi_dep_total':'fi_exp_total')} <b class="num">${fm(splitTotal())}</b></span>`;return true}
  if(id==='fi_q'){st.q=e.target.value;const l=MH.$('#fi_txlist');if(l)l.innerHTML=txList();return true}
  return false},
 onChange(e){const id=e.target.id||'';
  if((id==='fi_wb_a'||id==='fi_wb_f')&&WZ_.bill&&MH.$('#dlg .wz-body[data-step="what"]')){const w=WZ_.bill;w.read();if(id==='fi_wb_a'){const a=M.A[w.v.a];w.v.fn=a?(a.fn||'mgmt'):''}w.draw();setTimeout(()=>{const el=MH.$('#'+id);el&&el.focus()},90);return true}
  if(id==='fi_wb_file'){const fl=[...(e.target.files||[])];e.target.value='';if(fl.length)billAddFiles(fl,'upload');return true}
  if(id.startsWith('fi_f_')){const k=id.slice(5);st.f[k]=e.target.value;
   const redraw={bill:['a','f'],acct:['type','sub'],fund:['kind'],exp:['method'],pay:['method']}[st.ctx.kind];
   if(st.ctx.kind==='bill'&&k==='a'){const a=M.A[st.f.a];if(a)st.f.fn=a.fn||'mgmt'}
   if(st.ctx.kind==='fund'&&k==='kind'&&st.f.kind!=='sadaqah')st.f.nac=KIND_NAC[st.f.kind];
   if(st.ctx.kind==='acct'&&k==='type'){st.f.sub=(SUBT[st.f.type]||[''])[0];if(st.f.type==='expense'){st.f.fn=st.f.fn||'mgmt';st.f.l9=st.f.l9||'24'}}
   if(redraw&&redraw.includes(k)){readRows();({bill:billDlg,acct:acctDlg,fund:fundDlg,exp:expDlg,pay:A.fi_pay_dlg})[st.ctx.kind]()}
   return true}
  let m=/^fi_l_(\d+)_(\w+)$/.exec(id);if(m&&st.jl[+m[1]]){readRows();const l=st.jl[+m[1]];if(m[2]==='a'){const a=M.A[l.a];l.fn=a&&a.type==='expense'?(a.fn||'mgmt'):''}if(m[2]==='a'||m[2]==='f')jeDlg();return true}
  m=/^fi_s_(\d+)_(\w+)$/.exec(id);if(m&&st.jl[+m[1]]){readRows();const l=st.jl[+m[1]];if(st.ctx.kind==='dep'&&m[2]==='f'){l.a=incomeFor(l.f);depDlg()}else if(st.ctx.kind==='exp'&&(m[2]==='a'||m[2]==='f')){const a=M.A[l.a];if(m[2]==='a')l.fn=a?(a.fn||'mgmt'):'';expDlg()}return true}
  if(id==='fi_rfy'){st.fy=+e.target.value;st.thru=null;render();return true}
  if(id==='fi_rthru'){st.thru=+e.target.value;render();return true}
  if(id==='fi_rfund'){st.rfund=e.target.value;render();return true}
  if(id==='fi_csvfile'){const file=e.target.files&&e.target.files[0];if(!file)return true;if(file.size>5e6){snack(t('fi_csv_empty'),'error');return true}
   const rd=new FileReader();rd.onload=()=>{st.f.csv=String(rd.result||'');st.csv=readStatement(st.f.csv);csvRender()};rd.readAsText(file);return true}
  return false}
});
})();
