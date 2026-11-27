/* Giving: campaigns, checkout, donors, transactions, pledges, zakat calculator, year-end receipts. */
(function(){
const {register,t,L,P,esc,ms,fDay,fFull,fMon,initials,listItem,closeDlg,head,snack,render,kv,dataAttrs}=MH;
const $=s=>document.querySelector(s);
const openDlg=h=>MH.openDlg(h.split('<div class="dlg-body"').join('<div class="dlg-body gv_pg"'));
const money=n=>MH.lang==='ar'?'\u2066'+MH.money(n)+'\u2069':MH.money(n);
const B=(c,a,l,i='',x='')=>`<button class="btn ${c}${i?' has-icon':''} st" data-act="${a}"${x}>${i}${l}</button>`;
const TODAY=new Date(2026,10,26,11,0);
const D=(y,m,d,h=12)=>new Date(y,m,d,h);
const tt=(k,v)=>t('gv_'+k,v);
const CANCEL=()=>B('text','closeDlg',tt('cancel')),DONE=()=>B('filled','closeDlg',tt('done'));
const r2=n=>Math.round(n*100)/100,m0=n=>money(Math.round(n)),frac=(a,b)=>'\u2066'+money(a)+' / '+money(b)+'\u2069';
const sum=(a,f)=>a.reduce((s,x)=>s+f(x),0);
let seed=20261126;const rnd=()=>{seed=seed+0x6D2B79F5|0;let x=Math.imul(seed^seed>>>15,1|seed);x=x+Math.imul(x^x>>>7,61|x)^x;return((x^x>>>14)>>>0)/4294967296};
const pick=a=>a[Math.floor(rnd()*a.length)];
const DESIG=['zakat','sadaqah','general'];
const TEXTNO='(408) 555-0142';

/* ---------- sample data (fictional) ---------- */
const EXTRA=[['Bilal Rashid','بلال راشد'],['Sara Mahmoud','سارة محمود'],['Idris Bakr','إدريس بكر'],['Noor Hassan','نور حسن'],['Tariq Hamdan','طارق حمدان'],['Layla Farouk','ليلى فاروق'],['Mustafa Karim','مصطفى كريم'],['Amina Siddiqui','آمنة صديقي'],['Ibrahim Yousef','إبراهيم يوسف'],['Rania Odeh','رانيا عودة'],['Samir Haddad','سمير حداد'],['Hana Malik','هنا مالك'],['Jamal Saeed','جمال سعيد'],['Salma Awad','سلمى عوض']];
const ALLN=[...MH.NAMES,...EXTRA];
const DONORS=ALLN.map((n,i)=>({id:'d'+i,name:P(n[0],n[1]),email:(i===7||i===19)?'':n[0].toLowerCase().replace(/[^a-z ]/g,'').split(' ').map((w,j)=>j?w[0]:w).join('.')+'@example.com',phone:'(408) 555-01'+String(10+i).padStart(2,'0'),since:2014+(i*3%11),plan:null}));
const FUNDS=[
 {id:'f1',icon:'school',cat:'family',kw:'BUILD',name:P('New classroom wing','جناح الفصول الجديد'),story:P('Over 300 children learn Quran, Arabic and Islamic studies in hallways and the prayer hall. The new wing adds six classrooms and a small library. Building starts in spring, in sha Allah.','أكثر من 300 طفل يتعلمون القرآن والعربية والعلوم الإسلامية في الممرات وقاعة الصلاة. يضيف الجناح الجديد ستة فصول ومكتبة صغيرة. يبدأ البناء في الربيع إن شاء الله.'),goal:250000,prior:143000,priorN:330,ends:D(2027,2,31),zakatOk:false,featured:true},
 {id:'f2',icon:'volunteer_activism',cat:'youth',kw:'ZAKAT',name:P('Zakat fund','صندوق الزكاة'),story:P('Your zakat reaches eligible local families through our zakat committee: rent, groceries and emergency needs. Zakat is kept separate and given only to those who qualify.','تصل زكاتك إلى الأسر المستحقة في منطقتنا عبر لجنة الزكاة: الإيجار والطعام والحالات الطارئة. تُحفظ الزكاة منفصلة ولا تُصرف إلا لمستحقيها.'),goal:60000,prior:21000,priorN:110,ends:null,zakatOk:true},
 {id:'f3',icon:'mosque',cat:'lectures',kw:'HUDA',name:P('General masjid fund','الصندوق العام للمسجد'),story:P('Keeps the masjid open every day: utilities, cleaning, staff, repairs and programs.','يبقي المسجد مفتوحًا كل يوم: الخدمات والنظافة والموظفون والصيانة والبرامج.'),goal:120000,prior:61000,priorN:160,ends:D(2026,11,31),zakatOk:false},
 {id:'f4',icon:'restaurant',cat:'fundraiser',kw:'IFTAR',name:P('Ramadan iftar 2027','إفطار رمضان 2027'),story:P('A free iftar on all 30 nights of Ramadan for families, students and guests. $8 feeds one fasting person.','إفطار مجاني طوال ليالي رمضان للأسر والطلاب والضيوف. ثمانية دولارات تفطّر صائمًا.'),goal:40000,prior:4500,priorN:38,ends:D(2027,1,7),zakatOk:false},
 {id:'f5',icon:'water_drop',cat:'dawah',kw:'WELL',name:P('Water well, sadaqah jariyah','بئر ماء، صدقة جارية'),story:P('A well for a village, with a registered relief charity. Clean water for about 400 people.','بئر لقرية بالشراكة مع جمعية إغاثية مسجلة. ماء نظيف لنحو 400 شخص.'),goal:8000,prior:3600,priorN:44,ends:D(2027,0,15),zakatOk:false}
];
const TX=[];let txN=0;
const addTx=o=>{const x={id:'t'+(++txN),fee:0,ded:null,anon:false,freq:'once',...o};TX.push(x);return x};
[[0,100,'f3'],[3,50,'f2'],[5,25,'f3'],[8,250,'f3'],[11,50,'f2'],[14,30,'f3'],[17,100,'f1'],[21,20,'f3']].forEach(([i,a,f],k)=>{const d=DONORS[i];d.plan={amt:a,fund:f,day:1+(k*7%25)};
 for(let m=0;m<=10;m++){const dt=D(2026,m,d.plan.day,9);if(dt<=TODAY)addTx({did:d.id,fund:f,amt:a,date:dt,m:'card',freq:'monthly',des:f==='f2'?'zakat':'general'})}});
const DEDN=[P('my mother, Umm Khalid','والدتي أم خالد'),P('my late father','والدي رحمه الله'),P('our grandparents','أجدادنا'),P('the Rahman family','عائلة رحمن')];
for(let k=0;k<78;k++){const r=rnd();let dt;
 if(r<.22)dt=D(2026,1,18+Math.floor(rnd()*29),20);else if(r<.6)dt=new Date(TODAY-Math.floor(rnd()*45)*864e5-3600e3*Math.floor(rnd()*8));else dt=D(2026,0,1+Math.floor(rnd()*320));
 if(dt>TODAY)dt=new Date(TODAY-864e5);
 const fr=rnd(),f=fr<.3?'f1':fr<.5?'f2':fr<.8?'f3':fr<.9?'f4':'f5';
 const m=pick(['card','card','card','card','card','bank','cash','check','box','text']);
 const did=m==='box'?null:DONORS[Math.floor(rnd()*DONORS.length)].id;
 const ded=rnd()<.09?{type:rnd()<.5?'honor':'memory',name:pick(DEDN)}:null;
 addTx({did,fund:f,amt:m==='box'?pick([40,65,120,210]):m==='text'?pick([25,50,100]):pick([25,50,50,100,100,100,150,200,250,250,500,500,1000,2000]),date:dt,m,des:f==='f2'?'zakat':f==='f5'?'sadaqah':rnd()<.5?'general':'sadaqah',anon:did&&rnd()<.1,ded})}
for(let k=0;k<6;k++)addTx({did:DONORS[k*3].id,fund:pick(['f1','f3']),amt:pick([100,250,500]),date:D(2025,11,4+k*4),m:'card',des:'general'});
[[1,5000],[4,2500],[9,1000]].forEach(([i,a])=>addTx({did:DONORS[i].id,fund:'f1',amt:a,date:D(2026,10,14,21),m:'check',des:'general'}));
const PL=[[1,5000,5000,0],[2,2500,1000,0],[4,1000,0,1],[6,10000,4000,0],[9,1500,1500,0],[10,3000,0,1],[12,2000,2000,0],[15,500,250,0],[22,1200,0,0],[13,750,0,2],[20,1000,300,2]]
 .map(([i,a,p,dk],k)=>({id:'p'+k,did:DONORS[i].id,fund:dk===2?'f4':'f1',ev:dk===2?P('Ramadan pledge drive','حملة تعهدات رمضان'):P('Annual fundraising dinner','حفل العشاء الخيري السنوي'),amt:a,paid:p,due:dk===1?D(2026,10,20):dk===2?D(2027,1,1):D(2026,11,31),reminded:null}));

const st=MH.state.giving={page:'give',tab:'overview',cid:null,tx:{q:'',fund:'all',m:'all',per:'ytd',des:'all',n:30},dn:{q:'',sort:'life'},pl:'all',ramadan:47,rec:1042};
let co=null,zk=null,rm=null;

/* ---------- helpers ---------- */
const fundOf=id=>FUNDS.find(f=>f.id===id)||FUNDS[0];
const donorOf=id=>DONORS.find(d=>d.id===id);
const dName=x=>{const d=donorOf(x.did);return x.anon||!d?null:L(d.name)};
const adminName=x=>{const d=donorOf(x.did);return d?L(d.name):tt('anon')};
const sorted=()=>TX.slice().sort((a,b)=>b.date-a.date);
const raised=f=>r2(f.prior+sum(TX.filter(x=>x.fund===f.id),x=>x.amt));
const donorsN=f=>f.priorN+new Set(TX.filter(x=>x.fund===f.id).map(x=>x.did||x.id)).size;
const pct=f=>Math.min(100,raised(f)/f.goal*100);
const inMonth=(x,y=2026,m=10)=>x.date.getFullYear()===y&&x.date.getMonth()===m;
const yr=(x,y=2026)=>x.date.getFullYear()===y;
const monthTotal=()=>sum(TX.filter(x=>inMonth(x)),x=>x.amt);
const ytd=()=>sum(TX.filter(x=>yr(x)),x=>x.amt);
const lifetime=d=>sum(TX.filter(x=>x.did===d.id),x=>x.amt);
const giftsOf=d=>sorted().filter(x=>x.did===d.id);
const plans=()=>DONORS.filter(d=>d.plan);
const mrr=()=>sum(plans(),d=>d.plan.amt);
const plOut=p=>Math.max(0,p.amt-p.paid);
const overdue=p=>plOut(p)>0&&p.due<TODAY;
const daysLeft=f=>f.ends?Math.max(0,Math.ceil((f.ends-TODAY)/864e5)):null;
function ago(d){const days=Math.floor((new Date(TODAY.getFullYear(),TODAY.getMonth(),TODAY.getDate())-new Date(d.getFullYear(),d.getMonth(),d.getDate()))/864e5);
 return days<=0?tt('today'):days===1?tt('yday'):days<7?tt('daysAgo',{n:days}):fDay(d)}
const dedTxt=x=>x.ded?t(x.ded.type==='honor'?'gv_inHonor':'gv_inMemory',{n:esc(L(x.ded.name))}):'';
const bar=(p,cls='')=>`<div class="bar thick ${cls}"><i style="width:${Math.max(0,Math.min(100,p)).toFixed(1)}%"></i></div>`;
const opt=(v,lbl,sel)=>`<option value="${esc(v)}" ${v===sel?'selected':''}>${esc(lbl)}</option>`;
const sel=(id,lbl,opts,errMsg)=>`<label class="tf ${errMsg?'err':''}"><select id="${id}">${opts}</select><span class="lbl">${lbl}</span><span class="trail">${ms('arrow_drop_down')}</span>${errMsg?`<span class="help">${errMsg}</span>`:''}</label>`;
const inp=(id,lbl,val,o={})=>`<label class="tf ${o.err?'err':''}"><input id="${id}" type="${o.type||'text'}" value="${esc(val??'')}" ${o.attrs||''}><span class="lbl">${lbl}</span>${o.err?`<span class="help">${o.err}</span>`:o.help?`<span class="help">${o.help}</span>`:''}</label>`;
const swRow=(act,k,on,title,sub,extra='')=>`<div class="switch-row"><div><div class="t-body-l">${title}</div>${sub?`<div class="t-body-m muted">${sub}</div>`:''}</div><button type="button" class="switch ${on?'on':''}" data-act="${act}" data-k="${k}" ${extra} role="switch" aria-checked="${!!on}" aria-label="${esc(title)}"></button></div>`;
const seg=(act,k,cur,items)=>`<div class="seg full" role="group">${items.map(([v,l,dis])=>`<button type="button" class="st ${cur===v?'on':''}" data-act="${act}" data-k="${k}" data-v="${v}" ${dis?'disabled':''} aria-pressed="${cur===v}">${cur===v?ms('check'):''}${l}</button>`).join('')}</div>`;
const val=id=>{const e=$('#'+id);return e?e.value:undefined};
const num=v=>{const n=parseFloat(String(v??'').replace(/[$,\s]/g,''));return isFinite(n)?n:NaN};
const fundOpts=cur=>FUNDS.map(f=>opt(f.id,L(f.name),cur)).join('');
const donorList=()=>`<datalist id="gv_dl">${DONORS.map(d=>`<option value="${esc(L(d.name))}">`).join('')}</datalist>`;
function findOrMakeDonor(name,email){name=name.trim();email=(email||'').trim().toLowerCase();
 let d=DONORS.find(x=>(email&&x.email===email)||(name&&(x.name.en.toLowerCase()===name.toLowerCase()||x.name.ar===name)));
 if(!d){d={id:'d'+DONORS.length+'_'+txN,name:P(name||email,name||email),email,phone:'',since:2026,plan:null};DONORS.push(d)}
 else if(email&&!d.email)d.email=email;return d}
const recNo=()=>'MH-26-'+String(++st.rec).padStart(5,'0');
const go=(page,extra)=>{Object.assign(st,{page},extra||{});if(MH.view!=='giving')MH.go('giving');else{render();window.scrollTo(0,0)}};

/* ---------- views ---------- */
function headBar(){return `<div class="page-head"><div class="t-headline" role="heading" aria-level="1">${t('mod_giving')}</div><div class="seg" role="group">${[['give',tt('give'),'favorite'],['manage',tt('manage'),'insights']].map(([v,l])=>`<button class="st ${st.page===v?'on':''}" data-act="gv_mode" data-v="${v}" aria-pressed="${st.page===v}">${st.page===v?ms('check'):''}${l}</button>`).join('')}</div></div>`}
function fundCard(f){const dl=daysLeft(f);
 return `<article class="fund-card st" role="button" tabindex="0" data-act="gv_camp" data-id="${f.id}">
 <div class="top"><span class="lead sq pri">${ms(f.icon)}</span><div style="min-width:0"><div class="t-title-m">${esc(L(f.name))}</div><div class="t-body-s muted gv_clamp">${esc(L(f.story))}</div></div></div>
 ${bar(pct(f))}<div class="gv_row"><span class="t-label-l num">${tt('raisedOf',{a:money(raised(f)),b:money(f.goal)})}</span><span class="t-body-s muted num">${Math.round(pct(f))}%</span></div>
 <div class="fund-foot"><span class="t-body-s muted num">${tt('donorsN',{n:donorsN(f)})}${dl!=null?' · '+tt('daysLeft',{n:dl}):''}</span>${f.zakatOk?`<span class="tag info">${ms('verified')}${tt('zakatOk')}</span>`:''}<span class="btn tonal" style="margin-inline-start:auto">${tt('donate')}</span></div></article>`}
function featureCard(f){return `<section class="feature section" style="margin-top:16px"><div class="section-h"><span class="t-label-l muted">${tt('featured')}</span>${ms(f.icon,'muted')}</div>
 <div class="t-title-l">${esc(L(f.name))}</div><div class="t-body-m muted gv_clamp">${esc(L(f.story))}</div>${bar(pct(f))}
 <div class="feature-foot"><div><div class="t-label-l num">${tt('raisedOf',{a:money(raised(f)),b:money(f.goal)})}</div><div class="t-body-s muted num">${tt('donorsN',{n:donorsN(f)})}</div></div>
 <div class="btn-row">${B('text','gv_camp',tt('learnMore'),'',` data-id="${f.id}"`)}${B('filled','gv_give',tt('donateNow'),ms('favorite'),` data-id="${f.id}"`)}</div></div></section>`}
function giveView(){const feat=FUNDS.find(f=>f.featured)||FUNDS[0];
 return headBar()+featureCard(feat)+`
 <section class="section"><div class="section-h"><div class="t-title-m" role="heading" aria-level="2">${tt('campaigns')}</div></div><div class="fund-grid">${FUNDS.map(fundCard).join('')}</div></section>
 <section class="section"><div class="gv_tools">
  <div class="promo"><div class="ic">${ms('calculate')}</div><div class="txt"><div class="t-title-m">${tt('zkTitle')}</div><div class="t-body-m">${tt('zkPromo')}</div></div>${B('filled','gv_zakat',tt('zkOpen'))}</div>
  <div class="card outlined gv_ram"><div class="gv_rowtop"><span class="lead sq ter">${ms('dark_mode')}</span><div style="flex:1;min-width:0"><div class="t-title-m">${tt('ramTitle')}</div><div class="t-body-m muted">${tt('ramPromo')}</div><div class="t-label-m num" style="margin-top:6px;color:var(--primary)">${tt('ramJoined',{n:st.ramadan})}</div></div></div>${B('tonal','gv_ram',tt('ramOpen'))}</div>
  <div class="card outlined gv_ttg"><div class="gv_rowtop"><span class="lead sq lo">${ms('sms')}</span><div style="flex:1;min-width:0"><div class="t-title-m">${tt('ttgTitle')}</div><div class="t-body-m muted">${tt('ttgSub',{no:TEXTNO})}</div></div></div>
   <div class="gv_kws">${FUNDS.map(f=>`<span class="gv_kw"><b class="num">${f.kw}</b><span class="t-body-s muted">${esc(L(f.name))}</span></span>`).join('')}</div></div>
 </div></section>`}
function campView(){const f=fundOf(st.cid),dl=daysLeft(f),wall=sorted().filter(x=>x.fund===f.id).slice(0,8);
 return MH.deptHead(esc(L(f.name)),'gv_mode','give').replace('class="t-headline"','class="t-headline" role="heading" aria-level="1"')+`
 <div class="gv_split"><div>
  <div class="ev-art cat-${f.cat} gv_hero"><span class="ev-cat">${f.zakatOk?tt('zakatOk'):tt('campaign')}</span>${ms(f.icon,'gv_heroic')}</div>
  <div class="card gv_prog"><div class="t-display num gv_big">${money(raised(f))}</div><div class="t-body-m muted num">${tt('ofGoal',{b:money(f.goal)})}</div>${bar(pct(f))}
   <div class="mini-stats"><div><b class="num">${Math.round(pct(f))}%</b><span>${tt('funded')}</span></div><div><b class="num">${donorsN(f)}</b><span>${tt('donors')}</span></div><div><b class="num">${dl??'—'}</b><span>${dl==null?tt('ongoing'):tt('daysToGo')}</span></div></div>
   <div class="btn-row">${B('filled lg','gv_give',tt('donateNow'),ms('favorite','fill'),` style="flex:1" data-id="${f.id}"`)}${B('outlined lg','gv_share',tt('share'),ms('share'),` data-id="${f.id}"`)}</div></div>
  <section class="section"><div class="t-title-m gv_mb" role="heading" aria-level="2">${tt('story')}</div><p class="t-body-l" style="margin:0">${esc(L(f.story))}</p>
   <div class="phone-note" style="margin:16px 0 0">${ms('sms')}<span class="t-body-m">${tt('ttgLine',{kw:`<b>${f.kw}</b>`,no:TEXTNO})}</span></div></section>
 </div><div>
  <section class="section gv_wallsec"><div class="section-h"><div class="t-title-m" role="heading" aria-level="2">${tt('wall')}</div><span class="t-body-s muted num">${tt('donorsN',{n:donorsN(f)})}</span></div>
  <div class="list">${wall.map(x=>{const n=dName(x);return `<div class="li"><span class="avatar">${n?esc(initials(n)):ms('favorite')}</span><span class="grow"><div class="t-body-l">${n?esc(n):tt('anon')}</div><div class="t-body-m muted">${ago(x.date)}${x.freq==='monthly'?' · '+tt('monthly'):''}${x.ded?'<br>'+dedTxt(x):''}</div></span><span class="t-title-s num">${money(x.amt)}</span></div>`}).join('')||`<div class="empty">${tt('beFirst')}</div>`}</div></section>
 </div></div>`}
const tabs=()=>`<div class="tabs" role="tablist">${[['overview','gv_tOverview'],['tx','gv_tTx'],['donors','gv_tDonors'],['pledges','gv_tPledges']].map(([k,l])=>`<button class="tab st ${st.tab===k?'on':''}" role="tab" aria-selected="${st.tab===k}" data-act="gv_tab" data-v="${k}">${t(l)}${k==='pledges'&&PL.some(overdue)?`<span class="count">${PL.filter(overdue).length}</span>`:''}</button>`).join('')}</div>`;
function manageView(){return headBar()+tabs()+(st.tab==='tx'?txView():st.tab==='donors'?donorsView():st.tab==='pledges'?pledgesView():overView())}
function overView(){const yt=TX.filter(x=>yr(x)),tot=ytd();
 const months=[...Array(11)].map((_,m)=>sum(TX.filter(x=>inMonth(x,2026,m)),x=>x.amt)),mx=Math.max(...months);
 const byF=FUNDS.map(f=>[f,sum(yt.filter(x=>x.fund===f.id),x=>x.amt)]).sort((a,b)=>b[1]-a[1]);
 const byD=DESIG.map(k=>[k,sum(yt.filter(x=>x.des===k),x=>x.amt)]);
 return `<div class="btn-row" style="margin-bottom:16px">${B('filled desk-only','gv_record',tt('recordGift'),ms('add'))}${B('tonal','gv_yearEnd',tt('yearEnd'),ms('receipt_long'))}${B('outlined','gv_campNew',tt('newCamp'),ms('campaign'))}</div>
 <div class="grid g2 g4">
  <button class="stat st" data-act="gv_txPer" data-v="month">${ms('payments')}<span class="v num">${m0(monthTotal())}</span><span class="t-label-l">${tt('thisMonth')}</span></button>
  <button class="stat st" data-act="gv_txPer" data-v="ytd">${ms('calendar_month')}<span class="v num">${m0(tot)}</span><span class="t-label-l">${tt('ytd')}</span></button>
  <button class="stat st" data-act="gv_dnSortGo" data-v="monthly">${ms('autorenew')}<span class="v num">${m0(mrr())}</span><span class="t-label-l">${tt('mrr',{n:plans().length})}</span></button>
  <div class="stat">${ms('equalizer')}<span class="v num">${money(Math.round(tot/Math.max(1,yt.length)))}</span><span class="t-label-l">${tt('avgGift')}</span></div></div>
 <section class="section"><div class="section-h"><div class="t-title-m" role="heading" aria-level="2">${tt('byMonth')}</div></div><div class="card gv_chart" role="img" aria-label="${tt('byMonth')}">${months.map((v,m)=>`<div class="gv_col ${m===10?'cur':''}"><span class="gv_cv num">${v>=1000?'$'+(v/1000).toFixed(v>=1e4?0:1)+'k':money(v)}</span><i style="height:${(v/mx*100).toFixed(1)}%"></i><span class="gv_cl">${fMon(D(2026,m,1))}</span></div>`).join('')}</div></section>
 <div class="cols"><section class="section"><div class="section-h"><div class="t-title-m" role="heading" aria-level="2">${tt('byFund')}</div><span class="t-body-s muted">${tt('ytd')}</span></div>
  <div class="list">${byF.map(([f,v])=>`<button class="li st" data-act="gv_txFund" data-v="${f.id}"><span class="lead sq pri">${ms(f.icon)}</span><span class="grow"><div class="t-body-l">${esc(L(f.name))}</div>${bar(v/Math.max(1,byF[0][1])*100)}</span><span class="t-title-s num">${money(v)}</span></button>`).join('')}</div></section>
 <section class="section"><div class="section-h"><div class="t-title-m" role="heading" aria-level="2">${tt('byDes')}</div></div>
  <div class="list">${byD.map(([k,v])=>`<button class="li st" data-act="gv_txDesGo" data-v="${k}"><span class="lead ${k==='zakat'?'ter':k==='sadaqah'?'pri':'lo'}">${ms(k==='zakat'?'verified':k==='sadaqah'?'favorite':'mosque')}</span><span class="grow"><div class="t-body-l">${tt('d_'+k)}</div><div class="t-body-m muted num">${Math.round(v/Math.max(1,tot)*100)}%</div></span><span class="t-title-s num">${money(v)}</span></button>`).join('')}</div>
  <p class="t-body-s muted" style="margin:8px 4px 0">${tt('zakatSep')}</p></section></div>`}
function txFiltered(){const f=st.tx,q=f.q.trim().toLowerCase();
 return sorted().filter(x=>(f.fund==='all'||x.fund===f.fund)&&(f.m==='all'||x.m===f.m)&&(f.des==='all'||x.des===f.des)&&(f.per==='all'||(f.per==='ytd'?yr(x):inMonth(x)))&&
  (!q||(adminName(x)+' '+(donorOf(x.did)||{name:{en:'',ar:''}}).name.en+' '+(donorOf(x.did)||{name:{ar:''}}).name.ar+' '+L(fundOf(x.fund).name)+' '+x.amt).toLowerCase().includes(q)))}
function txRow(x){const f=fundOf(x.fund),n=adminName(x);
 return `<button class="li st" data-act="gv_txOpen" data-id="${x.id}"><span class="avatar">${x.did?esc(initials(n)):ms(x.m==='box'?'inventory_2':'favorite')}</span><span class="grow"><div class="t-body-l">${esc(n)}${x.anon?` <span class="tag neutral">${tt('hidden')}</span>`:''}</div><div class="t-body-m muted">${esc(L(f.name))} · ${tt('m_'+x.m)} · ${fDay(x.date)}</div></span><span class="gv_amt"><span class="t-title-s num">${money(x.amt)}</span>${x.freq==='monthly'?`<span class="tag ok">${ms('autorenew')}${tt('monthly')}</span>`:`<span class="t-body-s muted">${tt('d_'+x.des)}</span>`}</span></button>`}
function txList(){const L2=txFiltered(),f=st.tx;
 return `<div class="total-row" style="margin-bottom:12px"><span class="t-label-l num">${tt('nGifts',{n:L2.length})}</span><span class="t-title-m num">${money(r2(sum(L2,x=>x.amt)))}</span></div>
 <div class="list">${L2.slice(0,f.n).map(txRow).join('')||`<div class="empty">${tt('noMatch')}</div>`}</div>
 ${L2.length>f.n?`<div style="text-align:center;margin-top:12px">${B('text','gv_txMore',tt('showMore',{n:L2.length-f.n}))}</div>`:''}`}
function txView(){const f=st.tx;
 return `<div class="gv_bar"><label class="search" style="flex:1">${ms('search')}<input id="gv_txQ" type="search" aria-label="${tt('txSearch')}" placeholder="${tt('txSearch')}" value="${esc(f.q)}" autocomplete="off"></label>${B('filled desk-only','gv_record',tt('recordGift'),ms('add'))}</div>
 <div class="gv_flt">${sel('gv_fFund',tt('fund'),opt('all',tt('allFunds'),f.fund)+fundOpts(f.fund))}${sel('gv_fM',tt('method'),opt('all',tt('allMethods'),f.m)+['card','bank','text','cash','check','box'].map(m=>opt(m,tt('m_'+m),f.m)).join(''))}${sel('gv_fPer',tt('period'),[['month','gv_thisMonth'],['ytd','gv_ytd'],['all','gv_allTime']].map(([v,l])=>opt(v,t(l),f.per)).join(''))}</div>
 <div class="chips" style="margin:4px 0 12px">${['all',...DESIG].map(k=>`<button class="chip st ${f.des===k?'on':''}" aria-pressed="${f.des===k}" data-act="gv_txDes" data-v="${k}">${f.des===k?ms('check'):''}${k==='all'?tt('allDes'):tt('d_'+k)}</button>`).join('')}</div>
 <div id="gv_txList">${txList()}</div>`}
function donorsSorted(){const q=st.dn.q.trim().toLowerCase(),last=d=>(giftsOf(d)[0]||{date:new Date(0)}).date;
 let a=DONORS.filter(d=>!q||(d.name.en+' '+d.name.ar+' '+d.email).toLowerCase().includes(q));
 if(st.dn.sort==='monthly')a=a.filter(d=>d.plan);
 return a.sort((x,y)=>st.dn.sort==='recent'?last(y)-last(x):lifetime(y)-lifetime(x))}
function donorRows(){const a=donorsSorted();
 return `<div class="list">${a.map(d=>{const g=giftsOf(d);return `<button class="li st" data-act="gv_dnOpen" data-id="${d.id}"><span class="avatar">${esc(initials(L(d.name)))}</span><span class="grow"><div class="t-body-l">${esc(L(d.name))}</div><div class="t-body-m muted">${g.length?tt('lastGift',{d:fDay(g[0].date)})+' · '+tt('nGifts',{n:g.length}):tt('noGifts')}</div></span><span class="gv_amt"><span class="t-title-s num">${money(lifetime(d))}</span>${d.plan?`<span class="tag ok">${ms('autorenew')}${money(d.plan.amt)}${tt('perMo')}</span>`:''}</span></button>`}).join('')||`<div class="empty">${tt('noMatch')}</div>`}</div>`}
function donorsView(){return `<div class="gv_bar"><label class="search" style="flex:1">${ms('search')}<input id="gv_dnQ" type="search" aria-label="${tt('dnSearch')}" placeholder="${tt('dnSearch')}" value="${esc(st.dn.q)}" autocomplete="off"></label>${B('filled desk-only','gv_record',tt('recordGift'),ms('add'))}</div>
 <div class="chips" style="margin:12px 0">${[['life','gv_sLife'],['recent','gv_sRecent'],['monthly','gv_sMonthly']].map(([k,l])=>`<button class="chip st ${st.dn.sort===k?'on':''}" aria-pressed="${st.dn.sort===k}" data-act="gv_dnSort" data-v="${k}">${st.dn.sort===k?ms('check'):''}${t(l)}</button>`).join('')}</div>
 <div id="gv_dnList">${donorRows()}</div>`}
function pledgesView(){const tot=sum(PL,p=>p.amt),paid=sum(PL,p=>Math.min(p.paid,p.amt)),out=tot-paid;
 const a=PL.filter(p=>st.pl==='all'||(st.pl==='open'?plOut(p)>0:plOut(p)===0)).sort((x,y)=>(plOut(y)>0)-(plOut(x)>0)||x.due-y.due);
 return `<div class="btn-row" style="margin-bottom:16px">${B('filled desk-only','gv_plNew',tt('newPledge'),ms('add'))}<button class="btn tonal has-icon st" data-act="gv_remindAll" ${PL.some(p=>plOut(p)>0)?'':'disabled'}>${ms('notifications')}${tt('remindAll')}</button></div>
 <div class="card gv_plsum"><div class="gv_row"><span class="t-title-m">${tt('fulfilled')}</span><span class="t-title-m num">${frac(paid,tot)}</span></div>${bar(paid/tot*100)}
  <div class="mini-stats"><div><b class="num">${Math.round(paid/tot*100)}%</b><span>${tt('collected')}</span></div><div><b class="num">${m0(out)}</b><span>${tt('outstanding')}</span></div><div><b class="num">${PL.filter(overdue).length}</b><span>${tt('overdue')}</span></div></div></div>
 <div class="chips" style="margin:16px 0 12px">${[['all','gv_all'],['open','gv_outstanding'],['done','gv_fulfilled']].map(([k,l])=>`<button class="chip st ${st.pl===k?'on':''}" aria-pressed="${st.pl===k}" data-act="gv_plF" data-v="${k}">${st.pl===k?ms('check'):''}${t(l)}</button>`).join('')}</div>
 <div class="list">${a.map(p=>{const d=donorOf(p.did),o=plOut(p);return `<button class="li st" data-act="gv_plOpen" data-id="${p.id}"><span class="avatar">${esc(initials(L(d.name)))}</span><span class="grow"><div class="t-body-l">${esc(L(d.name))}</div><div class="t-body-m muted">${esc(L(p.ev))} · ${tt('due',{d:fDay(p.due)})}</div><div style="margin-top:6px;max-width:280px">${bar(Math.min(p.paid,p.amt)/p.amt*100,overdue(p)?'bad':'')}</div></span><span class="gv_amt"><span class="t-title-s num">${frac(Math.min(p.paid,p.amt),p.amt)}</span>${o===0?`<span class="tag ok">${ms('check_circle')}${tt('paidFull')}</span>`:overdue(p)?`<span class="tag bad">${tt('overdue')}</span>`:`<span class="tag warn">${tt('left',{a:money(o)})}</span>`}</span></button>`}).join('')||`<div class="empty">${tt('noMatch')}</div>`}</div>`}

/* ---------- checkout ---------- */
const coAmt=()=>co.custom!==''?num(co.custom):co.amt;
const coFee=()=>co.fees&&coAmt()>0?r2(coAmt()*0.03):0;
const coTotal=()=>r2((coAmt()||0)+coFee());
const coLabel=()=>`${tt('donate')} ${money(coTotal())}${co.freq==='monthly'?tt('perMo'):''}`;
function openCheckout(o={}){const f=fundOf(o.fund||'f3');co={fund:f.id,des:o.des||(f.zakatOk?'zakat':f.id==='f5'?'sadaqah':'general'),freq:'once',amt:100,custom:o.custom!=null?String(o.custom):'',fees:true,anon:false,ded:false,dedT:'honor',dedN:'',name:'',email:''};drawCo()}
function saveCo(){if(!co)return;[['gv_cFund','fund'],['gv_cOther','custom'],['gv_cName','name'],['gv_cEmail','email'],['gv_cDedN','dedN']].forEach(([i,k])=>{const v=val(i);if(v!==undefined)co[k]=k==='custom'?v.trim():v});
 const f=fundOf(co.fund);if(co.des==='zakat'&&!f.zakatOk)co.des='sadaqah'}
function drawCo(e={}){const f=fundOf(co.fund);
 openDlg(head(tt('donateTo'))+`<div class="dlg-body"><div class="form gv_f">
 ${sel('gv_cFund',tt('fund'),fundOpts(co.fund))}
 <div><div class="t-title-s gv_mb">${tt('desQ')}</div>${seg('gv_coSet','des',co.des,DESIG.map(k=>[k,tt('d_'+k),k==='zakat'&&!f.zakatOk]))}<div class="t-body-s muted" style="padding:6px 4px 0">${f.zakatOk?tt('desHelpZ'):tt('desHelpNo')}</div></div>
 ${seg('gv_coSet','freq',co.freq,[['once',tt('once')],['monthly',tt('monthly')]])}
 <div><div class="t-title-s gv_mb">${tt('chooseAmt')}</div><div class="amounts">${[25,50,100,250].map(a=>`<button type="button" class="amt st num ${co.custom===''&&co.amt===a?'on':''}" aria-pressed="${co.custom===''&&co.amt===a}" data-act="gv_coAmt" data-v="${a}">$${a}</button>`).join('')}</div></div>
 ${inp('gv_cOther',tt('otherAmt'),co.custom,{type:'text',attrs:'inputmode="decimal" placeholder="$"',err:e.amt&&tt('errAmt')})}
 ${swRow('gv_coTog','fees',co.fees,tt('coverFees'),`<span id="gv_cFeeTxt" class="num">${tt('coverFeesSub',{a:money(coFee()||r2((coAmt()||0)*.03))})}</span>`)}
 ${swRow('gv_coTog','anon',co.anon,tt('anonQ'),tt('anonSub'))}
 ${swRow('gv_coTog','ded',co.ded,tt('dedQ'),tt('dedSub'))}
 ${co.ded?`${seg('gv_coSet','dedT',co.dedT,[['honor',tt('honor')],['memory',tt('memory')]])}${inp('gv_cDedN',tt('dedName'),co.dedN,{err:e.ded&&tt('errDed')})}`:''}
 <div class="row2 gv_r2">${inp('gv_cName',tt('yourName'),co.name,{attrs:'autocomplete="name"',err:e.name&&tt('errName'),help:co.anon?tt('nameOpt'):''})}${inp('gv_cEmail',tt('email'),co.email,{type:'email',attrs:'autocomplete="email"',err:e.email&&tt('errEmail'),help:tt('emailHelp')})}</div>
 <div class="total-row"><span class="t-label-l">${tt('total')}</span><span class="t-title-l num" id="gv_cTotal">${money(coTotal())}${co.freq==='monthly'?tt('perMo'):''}</span></div>
 <div class="t-body-s muted" style="display:flex;gap:8px;align-items:center">${ms('lock','sm')}${tt('demoPay')}</div>
 </div></div><div class="dlg-foot"><button class="btn filled lg has-icon st" data-act="gv_coPay" id="gv_cPay">${ms('favorite','fill')}<span>${coLabel()}</span></button></div>`)}
function coRefresh(){const a=$('#gv_cTotal');if(a)a.textContent=money(coTotal())+(co.freq==='monthly'?tt('perMo'):'');const b=$('#gv_cPay span:last-child');if(b)b.textContent=coLabel();const c=$('#gv_cFeeTxt');if(c)c.textContent=tt('coverFeesSub',{a:money(r2((coAmt()||0)*.03))});
 document.querySelectorAll('#dlg .amt').forEach(x=>x.classList.toggle('on',co.custom===''&&+x.dataset.v===co.amt))}
function receiptDlg(x,no){const f=fundOf(x.fund),d=donorOf(x.did);
 openDlg(head(tt('receipt'))+`<div class="dlg-body"><div class="success-ic">${ms('favorite','fill')}</div><div class="t-headline" style="text-align:center">${tt('jazak')}</div><p class="t-body-m muted" style="text-align:center;margin:4px 0 20px">${tt('thanksSub',{e:esc(d&&d.email||'')})}</p>
 <div class="ticket"><div class="ticket-top"><div class="t-label-m muted">${tt('org')}</div><div class="t-display num" style="margin-top:4px">${money(x.amt)}</div><div class="t-body-m muted">${x.freq==='monthly'?tt('monthlyFrom',{d:fDay(x.date)}):tt('once')}${x.fee?' · '+tt('feeIncl',{a:money(x.fee)}):''}</div></div>
 <div class="ticket-cut"></div><div style="padding:8px 20px 16px">${kv(f.icon,tt('fund'),esc(L(f.name)))}${kv('verified',tt('desig'),tt('d_'+x.des))}${x.ded?kv('favorite',tt('dedication'),dedTxt(x)):''}${kv('person',tt('donor'),esc(d?L(d.name):tt('anon'))+(x.anon?` <span class="tag neutral">${tt('hidden')}</span>`:''))}${kv('event',tt('date'),fFull(x.date))}${kv('tag',tt('receiptNo'),`<span class="num">${no}</span>`)}</div></div>
 <p class="t-body-s muted" style="margin-top:16px">${tt('taxNote')}</p></div><div class="dlg-foot">${B('text','gv_share',tt('shareCamp'),ms('share'),` data-id="${f.id}"`)}${DONE()}</div>`)}

/* ---------- zakat calculator ---------- */
const NISAB={gold:10900,silver:620};
const ZKF=[['cash','gv_zkCash','account_balance_wallet'],['gold','gv_zkGold','diamond'],['inv','gv_zkInv','trending_up'],['biz','gv_zkBiz','storefront'],['owed','gv_zkOwed','request_quote']];
const zkCalc=()=>{const a=sum(ZKF,([k])=>Math.max(0,num(zk[k])||0)),dbt=Math.max(0,num(zk.debt)||0),net=Math.max(0,a-dbt),n=NISAB[zk.basis];return{a,dbt,net,n,due:net>=n?r2(net*.025):0}};
function zkOut(){const c=zkCalc();
 return `<div class="total-row"><span class="t-label-l">${tt('zkNet')}</span><span class="t-title-m num">${money(c.net)}</span></div>
 <div class="gv_zkres ${c.due?'due':''}">${c.net===0?`<div class="t-body-m">${tt('zkEnter')}</div>`:c.due?`<div class="t-label-l">${tt('zkDue')}</div><div class="t-display num">${money(c.due)}</div><div class="t-body-s">${tt('zkRule',{n:money(c.n)})}</div>`:`<div class="t-title-m">${tt('zkNone')}</div><div class="t-body-s">${tt('zkBelow',{n:money(c.n)})}</div>`}</div>`}
function drawZk(){openDlg(head(tt('zkTitle'))+`<div class="dlg-body"><div class="form gv_f">
 <p class="t-body-m muted" style="margin:0">${tt('zkIntro')}</p>
 <div><div class="t-title-s gv_mb">${tt('zkBasis')}</div>${seg('gv_zkBasis','basis',zk.basis,[['gold',tt('zkGoldB')],['silver',tt('zkSilverB')]])}<div class="t-body-s muted" style="padding:6px 4px 0">${tt('zkNisab',{n:money(NISAB[zk.basis])})}</div></div>
 ${ZKF.map(([k,l])=>inp('gv_zk_'+k,t(l),zk[k],{attrs:'inputmode="decimal" placeholder="$0"'})).join('')}
 ${inp('gv_zk_debt',tt('zkDebt'),zk.debt,{attrs:'inputmode="decimal" placeholder="$0"',help:tt('zkDebtHelp')})}
 <div id="gv_zkOut" aria-live="polite">${zkOut()}</div></div></div>
 <div class="dlg-foot">${B('text','closeDlg',tt('close'))}${B('filled','gv_zkGive',tt('zkPay'),ms('volunteer_activism'),` id="gv_zkBtn"`)}</div>`)}

/* ---------- offline gift, pledges, campaigns, ramadan ---------- */
function drawRecord(e={},v){v=v||{did:'',name:'',fund:'f3',amt:'',m:'cash',chk:'',date:'2026-11-26',des:'general'};st._rec=v;
 openDlg(head(tt('recordGift'))+`<div class="dlg-body"><div class="form gv_f">
 <p class="t-body-m muted" style="margin:0">${tt('recIntro')}</p>
 <div class="row2 gv_r2">${inp('gv_gAmt',tt('amount'),v.amt,{attrs:'inputmode="decimal" placeholder="$" data-autofocus',err:e.amt&&tt('errAmt')})}${sel('gv_gM',tt('method'),['cash','check','box'].map(m=>opt(m,tt('m_'+m),v.m)).join(''))}</div>
 ${v.m==='check'?inp('gv_gChk',tt('chkNo'),v.chk,{attrs:'inputmode="numeric"',err:e.chk&&tt('errChk')}):''}
 ${v.m==='box'?`<div class="phone-note" style="margin:0">${ms('inventory_2')}<span class="t-body-m">${tt('boxNote')}</span></div>`:inp('gv_gName',tt('donorOpt'),v.name,{attrs:'list="gv_dl" autocomplete="off"',help:tt('donorHelp')})+donorList()}
 <div class="row2 gv_r2">${sel('gv_gFund',tt('fund'),fundOpts(v.fund))}${sel('gv_gDes',tt('desig'),DESIG.map(k=>opt(k,tt('d_'+k),v.des)).join(''),e.des&&tt('errDesZ'))}</div>
 ${inp('gv_gDate',tt('date'),v.date,{type:'date',attrs:'max="2026-11-26"',err:e.date&&tt('errDate')})}
 </div></div><div class="dlg-foot">${CANCEL()}${B('filled','gv_recSave',tt('saveGift'))}</div>`)}
function grabRecord(){const v=st._rec;[['gv_gAmt','amt'],['gv_gM','m'],['gv_gChk','chk'],['gv_gName','name'],['gv_gFund','fund'],['gv_gDes','des'],['gv_gDate','date']].forEach(([i,k])=>{const x=val(i);if(x!==undefined)v[k]=x});return v}
function txDlg(id){const x=TX.find(y=>y.id===id),f=fundOf(x.fund),d=donorOf(x.did);
 openDlg(head(tt('gift'))+`<div class="dlg-body"><div style="text-align:center;padding:8px 0 12px"><div class="t-display num">${money(x.amt)}</div><div class="t-body-m muted">${x.freq==='monthly'?tt('monthly'):tt('once')} · ${tt('m_'+x.m)}</div></div>
 ${kv('person',tt('donor'),d?`${B('text gv_link','gv_dnOpen',esc(L(d.name)),'',` data-id="${d.id}"`)}${x.anon?` <span class="tag neutral">${tt('hidden')}</span>`:''}`:tt('anon'))}
 ${kv(f.icon,tt('fund'),esc(L(f.name)))}${kv('verified',tt('desig'),tt('d_'+x.des))}${x.ded?kv('favorite',tt('dedication'),dedTxt(x)):''}${x.chk?kv('tag',tt('chkNo'),esc(x.chk)):''}${x.fee?kv('percent',tt('feesCovered'),money(x.fee)):''}${kv('event',tt('date'),fFull(x.date))}</div>
 <div class="dlg-foot">${d&&d.email?`${B('tonal','gv_resend',tt('resend'),ms('forward_to_inbox'),` data-id="${x.id}"`)}`:''}${DONE()}</div>`)}
function donorDlg(id){const d=donorOf(id),g=giftsOf(d),ty=sum(g.filter(x=>yr(x)),x=>x.amt),pl=PL.filter(p=>p.did===id);
 openDlg(head(esc(L(d.name)))+`<div class="dlg-body"><div class="gv_prof"><span class="avatar gv_av">${esc(initials(L(d.name)))}</span><div style="min-width:0"><div class="t-title-l">${esc(L(d.name))}</div><div class="t-body-m muted">${tt('since',{y:d.since})}</div>${d.plan?`<span class="tag ok" style="margin-top:6px">${ms('autorenew')}${tt('planLine',{a:money(d.plan.amt),f:esc(L(fundOf(d.plan.fund).name))})}</span>`:''}</div></div>
 <div class="mini-stats"><div><b class="num">${m0(lifetime(d))}</b><span>${tt('lifetime')}</span></div><div><b class="num">${m0(ty)}</b><span>${tt('thisYear')}</span></div><div><b class="num">${g.length}</b><span>${tt('giftsL')}</span></div></div>
 ${kv('mail',tt('email'),d.email?esc(d.email):`<span class="muted">${tt('noEmail')}</span>`)}${d.phone?kv('call',tt('phone'),`<span class="num">${esc(d.phone)}</span>`):''}
 ${pl.length?`<div class="t-title-s" style="margin:12px 0 8px">${tt('tPledges')}</div><div class="list">${pl.map(p=>listItem({icon:'handshake',tone:plOut(p)?'md':'pri',title:L(p.ev),sub:frac(Math.min(p.paid,p.amt),p.amt),tag:plOut(p)?{tone:overdue(p)?'bad':'warn',label:tt('left',{a:money(plOut(p))})}:{tone:'ok',label:tt('paidFull')},act:'gv_plOpen',data:{id:p.id}})).join('')}</div>`:''}
 <div class="t-title-s" style="margin:16px 0 8px">${tt('history')}</div>
 <div class="list">${g.slice(0,12).map(x=>`<button class="li st" data-act="gv_txOpen" data-id="${x.id}"><span class="datebox"><b class="num">${x.date.getDate()}</b><small>${fMon(x.date)} ${String(x.date.getFullYear()).slice(2)}</small></span><span class="grow"><div class="t-body-l">${esc(L(fundOf(x.fund).name))}</div><div class="t-body-m muted">${tt('d_'+x.des)} · ${tt('m_'+x.m)}</div></span><span class="t-title-s num">${money(x.amt)}</span></button>`).join('')||`<div class="empty">${tt('noGifts')}</div>`}</div>
 ${g.length>12?`<p class="t-body-s muted" style="text-align:center">${tt('andMore',{n:g.length-12})}</p>`:''}</div>
 <div class="dlg-foot">${B('text','closeDlg',tt('close'))}${B('tonal','gv_record',tt('recordGift'),ms('add'),` data-name="${esc(L(d.name))}"`)}</div>`)}
function plDlg(id,payErr,payVal){const p=PL.find(x=>x.id===id),d=donorOf(p.did),o=plOut(p);
 openDlg(head(tt('pledge'))+`<div class="dlg-body"><div class="gv_prof"><span class="avatar gv_av">${esc(initials(L(d.name)))}</span><div style="min-width:0"><div class="t-title-l">${esc(L(d.name))}</div><div class="t-body-m muted">${esc(L(p.ev))}</div></div></div>
 <div class="card" style="margin:12px 0"><div class="gv_row"><span class="t-title-m num">${frac(Math.min(p.paid,p.amt),p.amt)}</span>${o?`<span class="tag ${overdue(p)?'bad':'warn'}">${overdue(p)?tt('overdue'):tt('left',{a:money(o)})}</span>`:`<span class="tag ok">${tt('paidFull')}</span>`}</div>${bar(Math.min(p.paid,p.amt)/p.amt*100,overdue(p)?'bad':'')}</div>
 ${kv(fundOf(p.fund).icon,tt('fund'),esc(L(fundOf(p.fund).name)))}${kv('event',tt('dueDate'),fFull(p.due))}${kv('notifications',tt('lastRem'),p.reminded?fDay(p.reminded):tt('never'))}
 ${o?`<div class="divider"></div><div class="t-title-s" style="margin:8px 0 12px">${tt('recPay')}</div>${inp('gv_pAmt',tt('amount'),payVal??'',{attrs:'inputmode="decimal" placeholder="$"',err:payErr&&tt('errPay',{a:money(o)}),help:tt('payHelp',{a:money(o)})})}`:''}</div>
 <div class="dlg-foot">${o?`${B('text','gv_remind',tt('remind'),ms('notifications'),` data-id="${p.id}" ${d.email?'':'disabled'}`)}${B('filled','gv_plPay',tt('recPay'),'',` data-id="${p.id}"`)}`:`${DONE()}`}</div>`)}
function drawPlNew(e={},v={name:'',ev:'',fund:'f1',amt:'',due:'2026-12-31'}){st._pl=v;
 openDlg(head(tt('newPledge'))+`<div class="dlg-body"><div class="form gv_f">
 ${inp('gv_nName',tt('donorName'),v.name,{attrs:'list="gv_dl" autocomplete="off" data-autofocus',err:e.name&&tt('errName')})}${donorList()}
 ${inp('gv_nEv',tt('pledgeEv'),v.ev,{help:tt('pledgeEvHelp')})}
 <div class="row2 gv_r2">${inp('gv_nAmt',tt('amount'),v.amt,{attrs:'inputmode="decimal" placeholder="$"',err:e.amt&&tt('errAmt')})}${inp('gv_nDue',tt('dueDate'),v.due,{type:'date',err:e.due&&tt('errDue')})}</div>
 ${sel('gv_nFund',tt('fund'),fundOpts(v.fund))}
 </div></div><div class="dlg-foot">${CANCEL()}${B('filled','gv_plSave',tt('savePledge'))}</div>`)}
function drawCampNew(e={},v={name:'',goal:'',ends:'',story:'',zk:false}){st._cp=v;
 openDlg(head(tt('newCamp'))+`<div class="dlg-body"><div class="form gv_f">
 ${inp('gv_kName',tt('campName'),v.name,{attrs:'data-autofocus',err:e.name&&tt('errCampName'),help:tt('campNameHelp')})}
 <div class="row2 gv_r2">${inp('gv_kGoal',tt('goal'),v.goal,{attrs:'inputmode="decimal" placeholder="$"',err:e.goal&&tt('errGoal')})}${inp('gv_kEnds',tt('endDate'),v.ends,{type:'date',attrs:'min="2026-11-27"',help:tt('optional'),err:e.ends&&tt('errEnds')})}</div>
 <label class="tf"><textarea id="gv_kStory">${esc(v.story)}</textarea><span class="lbl">${tt('story')}</span><span class="help">${tt('storyHelp')}</span></label>
 ${swRow('gv_cpTog','zk',v.zk,tt('zakatOk'),tt('zkElig'))}
 </div></div><div class="dlg-foot">${CANCEL()}${B('filled','gv_campSave',tt('publish'))}</div>`)}
const grab=(o,map)=>{map.forEach(([i,k])=>{const x=val(i);if(x!==undefined)o[k]=x});return o};
const rmTotal=()=>{const a=rm.custom!==''?num(rm.custom):rm.amt;if(!(a>0))return 0;return rm.plan==='last10'?a*10:a*30+(rm.dbl?a*10:0)};
function drawRam(e={}){openDlg(head(tt('ramTitle'))+`<div class="dlg-body"><div class="form gv_f">
 <p class="t-body-m muted" style="margin:0">${tt('ramIntro')}</p>
 <div><div class="t-title-s gv_mb">${tt('ramNightly')}</div><div class="amounts">${[5,10,25,50].map(a=>`<button type="button" class="amt st num ${rm.custom===''&&rm.amt===a?'on':''}" data-act="gv_ramSet" data-k="amt" data-v="${a}">$${a}</button>`).join('')}</div></div>
 ${inp('gv_rOther',tt('otherAmt'),rm.custom,{attrs:'inputmode="decimal" placeholder="$"',err:e.amt&&tt('errAmt')})}
 ${seg('gv_ramSet','plan',rm.plan,[['all30',tt('ram30')],['last10',tt('ram10')]])}
 ${rm.plan==='all30'?swRow('gv_ramTog','dbl',rm.dbl,tt('ramDbl'),tt('ramDblSub')):''}
 ${sel('gv_rFund',tt('fund'),fundOpts(rm.fund))}
 <div class="row2 gv_r2">${inp('gv_rName',tt('yourName'),rm.name,{err:e.name&&tt('errName')})}${inp('gv_rEmail',tt('email'),rm.email,{type:'email',err:e.email&&tt('errEmail')})}</div>
 <div class="total-row"><span class="t-label-l">${tt('ramTotal')}</span><span class="t-title-l num" id="gv_rTotal">${money(rmTotal())}</span></div>
 <div class="t-body-s muted">${tt('ramNote')}</div></div></div>
 <div class="dlg-foot">${CANCEL()}${B('filled','gv_ramSave',tt('ramJoin'))}</div>`)}
const saveRm=()=>grab(rm,[['gv_rOther','custom'],['gv_rFund','fund'],['gv_rName','name'],['gv_rEmail','email']]);
function shareDlg(id){const f=fundOf(id),url='alhuda.example/give/'+f.kw.toLowerCase();
 openDlg(head(tt('share'))+`<div class="dlg-body" style="text-align:center"><div class="t-title-m" style="margin:4px 0 12px">${esc(L(f.name))}</div>${MH.qr(url,168)}
 <div class="gv_link2"><span class="num" style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" dir="ltr">${url}</span>${B('tonal','gv_copy',tt('copy'),ms('content_copy'))}</div>
 <div class="phone-note" style="text-align:start;margin:16px 0 0">${ms('sms')}<span class="t-body-m">${tt('ttgLine',{kw:`<b>${f.kw}</b>`,no:TEXTNO})}</span></div>
 <p class="t-body-s muted">${tt('shareTip')}</p></div><div class="dlg-foot">${DONE()}</div>`)}
function yearEndDlg(){const y=2026,rows=DONORS.map(d=>[d,sum(TX.filter(x=>x.did===d.id&&yr(x,y)),x=>x.amt)]).filter(r=>r[1]>0).sort((a,b)=>b[1]-a[1]),noMail=rows.filter(r=>!r[0].email).length,d0=rows[0];
 openDlg(head(tt('yearEnd'))+`<div class="dlg-body"><p class="t-body-m muted" style="margin:0 0 12px">${tt('yeIntro',{y})}</p>
 <div class="mini-stats"><div><b class="num">${rows.length}</b><span>${tt('yeDonors')}</span></div><div><b class="num">${m0(sum(rows,r=>r[1]))}</b><span>${tt('yeTotal')}</span></div><div><b class="num">${noMail}</b><span>${tt('yeNoEmail')}</span></div></div>
 <div class="t-title-s" style="margin:16px 0 8px">${tt('yePreview')}</div>
 <div class="ticket gv_stmt"><div style="padding:16px 20px"><div class="gv_row"><span class="t-title-m">${tt('org')}</span><span class="t-body-s muted num">${tt('taxId')}</span></div><div class="t-body-s muted">${tt('yeStmt',{y})}</div>
 <div class="divider"></div><div class="t-body-l">${esc(L(d0[0].name))}</div><div class="t-body-s muted">${esc(d0[0].email)}</div>
 ${DESIG.map(k=>{const v=sum(TX.filter(x=>x.did===d0[0].id&&yr(x,y)&&x.des===k),x=>x.amt);return v?`<div class="gv_row" style="margin-top:6px"><span class="t-body-m">${tt('d_'+k)}</span><span class="t-body-m num">${money(v)}</span></div>`:''}).join('')}
 <div class="gv_row" style="margin-top:8px"><span class="t-label-l">${tt('total')}</span><span class="t-title-m num">${money(d0[1])}</span></div><div class="divider"></div><div class="t-body-s muted">${tt('yeLegal')}</div></div></div>
 ${noMail?`<div class="phone-note" style="margin:16px 0 0">${ms('print')}<span class="t-body-m">${tt('yePrint',{n:noMail})}</span></div>`:''}</div>
 <div class="dlg-foot">${CANCEL()}${B('filled','gv_yeSend',tt('yeSend',{n:rows.length-noMail}),ms('send','flip'),` data-n="${rows.length-noMail}"`)}</div>`)}

/* ---------- register ---------- */
register({
 key:'giving',icon:'volunteer_activism',core:true,order:20,
 i18n:{en:{mod_giving:'Giving',mod_giving_d:'Campaigns, donations, donors, pledges and zakat',
  gv_give:'Give',gv_manage:'Manage',gv_donate:'Donate',gv_donateNow:'Donate now',gv_donateTo:'Make a donation',gv_featured:'Featured campaign',gv_learnMore:'Learn more',gv_campaigns:'Campaigns and funds',gv_campaign:'Campaign',
  gv_raisedOf:'{a} raised of {b}',gv_ofGoal:'raised of {b} goal',gv_donorsN:'{n} donors',gv_daysLeft:'{n} days left',gv_zakatOk:'Zakat eligible',gv_funded:'funded',gv_donors:'donors',gv_daysToGo:'days to go',gv_ongoing:'ongoing',gv_share:'Share',gv_shareCamp:'Share campaign',gv_story:'Story',gv_wall:'Recent donors',gv_beFirst:'Be the first to give to this campaign.',
  gv_anon:'Anonymous',gv_hidden:'Hidden',gv_monthly:'Monthly',gv_once:'One time',gv_perMo:'/mo',gv_today:'Today',gv_yday:'Yesterday',gv_daysAgo:'{n} days ago',gv_inHonor:'In honor of {n}',gv_inMemory:'In memory of {n}',
  gv_zkTitle:'Zakat calculator',gv_zkPromo:'Work out your zakat in a minute, then pay it.',gv_zkOpen:'Calculate',gv_ramTitle:'Ramadan daily giving',gv_ramPromo:'Give a little every night of Ramadan, automatically.',gv_ramJoined:'{n} people signed up',gv_ramOpen:'Set up',
  gv_ttgTitle:'Text to give',gv_ttgSub:'Text a keyword and amount to {no}, like "BUILD 50".',gv_ttgLine:'Text {kw} and an amount to {no} to give from your phone.',
  gv_tOverview:'Overview',gv_tTx:'Transactions',gv_tDonors:'Donors',gv_tPledges:'Pledges',gv_recordGift:'Record gift',gv_yearEnd:'Year-end receipts',gv_newCamp:'New campaign',
  gv_thisMonth:'This month',gv_ytd:'This year',gv_allTime:'All time',gv_mrr:'Monthly, {n} donors',gv_avgGift:'Average gift',gv_byMonth:'Giving by month, 2026',gv_byFund:'By fund',gv_byDes:'By type of giving',gv_zakatSep:'Zakat is tracked separately and spent only on eligible recipients.',
  gv_d_zakat:'Zakat',gv_d_sadaqah:'Sadaqah',gv_d_general:'General',gv_allDes:'All types',gv_fund:'Fund',gv_allFunds:'All funds',gv_method:'Method',gv_allMethods:'All methods',gv_period:'Period',
  gv_m_card:'Card',gv_m_bank:'Bank transfer',gv_m_text:'Text to give',gv_m_cash:'Cash',gv_m_check:'Check',gv_m_box:'Donation box',
  gv_txSearch:'Search by donor, fund or amount',gv_nGifts:'{n} gifts',gv_noMatch:'Nothing matches these filters.',gv_showMore:'Show {n} more',
  gv_dnSearch:'Search donors by name or email',gv_sLife:'Top lifetime',gv_sRecent:'Recent',gv_sMonthly:'Monthly donors',gv_lastGift:'Last gift {d}',gv_noGifts:'No gifts yet',
  gv_newPledge:'New pledge',gv_remindAll:'Remind all outstanding',gv_fulfilled:'Fulfilled',gv_collected:'collected',gv_outstanding:'Outstanding',gv_overdue:'Overdue',gv_all:'All',gv_due:'Due {d}',gv_paidFull:'Paid in full',gv_left:'{a} left',
  gv_desQ:'Type of giving',gv_desHelpZ:'This fund accepts zakat.',gv_desHelpNo:'Zakat can only go to zakat-eligible funds.',gv_chooseAmt:'Choose an amount',gv_otherAmt:'Other amount',
  gv_coverFees:'Cover processing fees',gv_coverFeesSub:'Add {a} so the masjid gets your full gift',gv_anonQ:'Give anonymously',gv_anonSub:'Hidden from the donor wall',gv_dedQ:'Dedicate this gift',gv_dedSub:'In honor or in memory of someone',gv_honor:'In honor of',gv_memory:'In memory of',gv_dedName:'Their name',
  gv_yourName:'Your name',gv_nameOpt:'Optional when anonymous',gv_email:'Email',gv_emailHelp:'For your receipt',gv_total:'Total',gv_demoPay:'Demo only. No card is charged.',
  gv_errAmt:'Enter an amount of $1 or more.',gv_errName:'Enter a name.',gv_errEmail:'Enter a valid email, like name@example.com.',gv_errDed:'Enter their name.',
  gv_receipt:'Receipt',gv_jazak:'JazakAllahu khayran',gv_thanksSub:'May Allah accept it from you. Receipt sent to {e}.',gv_org:'Masjid Al-Huda',gv_monthlyFrom:'Monthly, starting {d}',gv_feeIncl:'includes {a} fees',gv_desig:'Type of giving',gv_dedication:'Dedication',gv_donor:'Donor',gv_date:'Date',gv_receiptNo:'Receipt number',
  gv_taxNote:'Sample 501(c)(3). No goods or services were given for this gift.',gv_done:'Done',gv_close:'Close',gv_cancel:'Cancel',
  gv_zkIntro:'Enter what you owned on your zakat date. Leave empty what does not apply.',gv_zkBasis:'Nisab based on',gv_zkGoldB:'Gold (85 g)',gv_zkSilverB:'Silver (595 g)',gv_zkNisab:'Nisab: {n} (sample value)',
  gv_zkCash:'Cash and bank balances',gv_zkGold:'Gold and silver you own',gv_zkInv:'Stocks and investments',gv_zkBiz:'Business stock and goods for sale',gv_zkOwed:'Money others owe you',gv_zkDebt:'Debts you must pay now',gv_zkDebtHelp:'Bills due soon, not your full mortgage',
  gv_zkNet:'Zakatable wealth',gv_zkEnter:'Enter your assets to see your zakat.',gv_zkDue:'Your zakat',gv_zkRule:'2.5% of wealth above the nisab of {n}',gv_zkNone:'No zakat is due',gv_zkBelow:'Below the nisab of {n}.',gv_zkPay:'Pay zakat',
  gv_recIntro:'For cash, checks and the donation box.',gv_amount:'Amount',gv_chkNo:'Check number',gv_errChk:'Enter the number printed on the check.',gv_boxNote:'Box gifts are recorded without a donor.',gv_donorOpt:'Donor name (optional)',gv_donorHelp:'Pick a known donor or leave empty.',
  gv_errDesZ:'This fund does not accept zakat.',gv_errDate:'Pick today or an earlier date.',gv_saveGift:'Save gift',gv_giftSaved:'Gift of {a} recorded',
  gv_gift:'Gift',gv_feesCovered:'Fees covered',gv_resend:'Resend receipt',gv_resent:'Receipt sent to {e}',gv_since:'Donor since {y}',gv_planLine:'{a}/mo to {f}',gv_lifetime:'lifetime',gv_thisYear:'this year',gv_giftsL:'gifts',gv_noEmail:'No email on file',gv_phone:'Phone',gv_history:'Gift history',gv_andMore:'and {n} earlier gifts',
  gv_pledge:'Pledge',gv_dueDate:'Due date',gv_lastRem:'Last reminder',gv_never:'Never',gv_recPay:'Record payment',gv_payHelp:'Up to {a}',gv_errPay:'Enter $1 to {a}.',gv_remind:'Send reminder',gv_reminded:'Reminder sent to {n}',gv_remindedN:'{n} reminders sent',gv_paySaved:'Payment of {a} recorded',
  gv_donorName:'Donor name',gv_pledgeEv:'Event or drive',gv_pledgeEvHelp:'For example, Annual fundraising dinner',gv_errDue:'Pick a due date after today.',gv_savePledge:'Save pledge',gv_pledgeSaved:'Pledge saved',
  gv_campName:'Campaign name',gv_campNameHelp:'Short and clear, like "Winter coat drive"',gv_errCampName:'Enter a campaign name.',gv_goal:'Goal',gv_errGoal:'Enter a goal of $100 or more.',gv_endDate:'End date',gv_optional:'Optional',gv_errEnds:'Pick a date after today.',gv_storyHelp:'Why it matters and what the money does',gv_zkElig:'Only if the zakat committee approved it',gv_publish:'Publish',gv_campSaved:'Campaign published',
  gv_ramIntro:'Given automatically each night after Maghrib.',gv_ramNightly:'Each night',gv_ram30:'All 30 nights',gv_ram10:'Last 10 nights',gv_ramDbl:'Double on the last 10 nights',gv_ramDblSub:'For the nights of Laylat al-Qadr',gv_ramTotal:'Ramadan total',gv_ramNote:'Starts around Feb 8, 2027 (sample date). Cancel any time.',gv_ramJoin:'Sign up',gv_ramSaved:'Signed up for Ramadan daily giving',
  gv_copy:'Copy link',gv_copied:'Link copied',gv_shareTip:'Print the QR code for the entrance or the Jumuah slide.',
  gv_yeIntro:'One statement per donor of all their {y} gifts, for taxes.',gv_yeDonors:'donors',gv_yeTotal:'total given',gv_yeNoEmail:'no email',gv_yePreview:'Preview',gv_taxId:'Tax ID 00-0000000 (sample)',gv_yeStmt:'Giving statement, January 1 to December 31, {y}',gv_yeLegal:'No goods or services were provided for these gifts.',gv_yePrint:'{n} donors have no email. Print and mail theirs.',gv_yeSend:'Email {n} statements',gv_yeSent:'{n} statements queued to send (demo)',
  gv_sumLine:'{a} this month · {n} campaigns',gv_raisedMonth:'Raised this month',gv_plOut:'Pledges outstanding',gv_plOverdue:'Overdue pledge: {n}',gv_yeDue:'Year-end giving statements due',gv_plDue:'Dinner pledge payments due',gv_searchFund:'Campaign',gv_searchDonor:'Donor · {a} lifetime'},
 ar:{mod_giving:'التبرعات',mod_giving_d:'الحملات والتبرعات والمتبرعون والتعهدات والزكاة',
  gv_give:'تبرّع',gv_manage:'الإدارة',gv_donate:'تبرّع',gv_donateNow:'تبرّع الآن',gv_donateTo:'تقديم تبرع',gv_featured:'الحملة المميزة',gv_learnMore:'اعرف المزيد',gv_campaigns:'الحملات والصناديق',gv_campaign:'حملة',
  gv_raisedOf:'جُمع {a} من {b}',gv_ofGoal:'جُمعت من هدف {b}',gv_donorsN:'{n} متبرعًا',gv_daysLeft:'بقي {n} يومًا',gv_zakatOk:'تقبل الزكاة',gv_funded:'من الهدف',gv_donors:'متبرعًا',gv_daysToGo:'يومًا متبقيًا',gv_ongoing:'مستمرة',gv_share:'مشاركة',gv_shareCamp:'شارك الحملة',gv_story:'القصة',gv_wall:'أحدث المتبرعين',gv_beFirst:'كن أول من يتبرع لهذه الحملة.',
  gv_anon:'فاعل خير',gv_hidden:'مخفي',gv_monthly:'شهري',gv_once:'مرة واحدة',gv_perMo:'/شهريًا',gv_today:'اليوم',gv_yday:'أمس',gv_daysAgo:'قبل {n} أيام',gv_inHonor:'تكريمًا لـ {n}',gv_inMemory:'صدقة عن {n}',
  gv_zkTitle:'حاسبة الزكاة',gv_zkPromo:'احسب زكاتك في دقيقة ثم ادفعها.',gv_zkOpen:'احسب',gv_ramTitle:'العطاء اليومي في رمضان',gv_ramPromo:'تبرّع بقليل كل ليلة من رمضان تلقائيًا.',gv_ramJoined:'اشترك {n} شخصًا',gv_ramOpen:'اشترك',
  gv_ttgTitle:'التبرع برسالة نصية',gv_ttgSub:'أرسل الكلمة والمبلغ إلى {no}، مثل "BUILD 50".',gv_ttgLine:'أرسل {kw} والمبلغ إلى {no} لتتبرع من هاتفك.',
  gv_tOverview:'نظرة عامة',gv_tTx:'المعاملات',gv_tDonors:'المتبرعون',gv_tPledges:'التعهدات',gv_recordGift:'تسجيل تبرع',gv_yearEnd:'إيصالات نهاية السنة',gv_newCamp:'حملة جديدة',
  gv_thisMonth:'هذا الشهر',gv_ytd:'هذه السنة',gv_allTime:'كل الفترات',gv_mrr:'شهريًا، {n} متبرعين',gv_avgGift:'متوسط التبرع',gv_byMonth:'التبرعات حسب الشهر، 2026',gv_byFund:'حسب الصندوق',gv_byDes:'حسب نوع العطاء',gv_zakatSep:'تُتابَع الزكاة منفصلة ولا تُصرف إلا لمستحقيها.',
  gv_d_zakat:'زكاة',gv_d_sadaqah:'صدقة',gv_d_general:'عام',gv_allDes:'كل الأنواع',gv_fund:'الصندوق',gv_allFunds:'كل الصناديق',gv_method:'طريقة الدفع',gv_allMethods:'كل الطرق',gv_period:'الفترة',
  gv_m_card:'بطاقة',gv_m_bank:'تحويل بنكي',gv_m_text:'رسالة نصية',gv_m_cash:'نقدًا',gv_m_check:'شيك',gv_m_box:'صندوق التبرعات',
  gv_txSearch:'ابحث باسم المتبرع أو الصندوق أو المبلغ',gv_nGifts:'{n} تبرعات',gv_noMatch:'لا نتائج مطابقة.',gv_showMore:'عرض {n} أخرى',
  gv_dnSearch:'ابحث عن متبرع بالاسم أو البريد',gv_sLife:'الأعلى إجمالًا',gv_sRecent:'الأحدث',gv_sMonthly:'المتبرعون الشهريون',gv_lastGift:'آخر تبرع {d}',gv_noGifts:'لا تبرعات بعد',
  gv_newPledge:'تعهد جديد',gv_remindAll:'تذكير كل المتأخرين',gv_fulfilled:'المُوفى',gv_collected:'تم تحصيله',gv_outstanding:'المتبقي',gv_overdue:'متأخر',gv_all:'الكل',gv_due:'يستحق {d}',gv_paidFull:'مدفوع بالكامل',gv_left:'متبقٍ {a}',
  gv_desQ:'نوع العطاء',gv_desHelpZ:'هذا الصندوق يقبل الزكاة.',gv_desHelpNo:'لا تُدفع الزكاة إلا لصندوق يقبلها.',gv_chooseAmt:'اختر المبلغ',gv_otherAmt:'مبلغ آخر',
  gv_coverFees:'تحمّل رسوم المعالجة',gv_coverFeesSub:'أضف {a} ليصل تبرعك كاملًا',gv_anonQ:'تبرّع دون ذكر اسمك',gv_anonSub:'لن يظهر اسمك للعامة',gv_dedQ:'إهداء هذا التبرع',gv_dedSub:'تكريمًا لشخص أو صدقة عن متوفى',gv_honor:'تكريمًا لـ',gv_memory:'صدقة عن',gv_dedName:'اسمه',
  gv_yourName:'اسمك',gv_nameOpt:'اختياري عند إخفاء الاسم',gv_email:'البريد الإلكتروني',gv_emailHelp:'لإرسال الإيصال',gv_total:'الإجمالي',gv_demoPay:'عرض تجريبي فقط، لن تُخصم أي مبالغ.',
  gv_errAmt:'أدخل مبلغًا لا يقل عن دولار.',gv_errName:'أدخل الاسم.',gv_errEmail:'أدخل بريدًا صحيحًا مثل name@example.com.',gv_errDed:'أدخل اسمه.',
  gv_receipt:'الإيصال',gv_jazak:'جزاك الله خيرًا',gv_thanksSub:'تقبّل الله منك. أُرسل الإيصال إلى {e}.',gv_org:'مسجد الهدى',gv_monthlyFrom:'شهريًا، ابتداءً من {d}',gv_feeIncl:'يشمل رسومًا بقيمة {a}',gv_desig:'نوع العطاء',gv_dedication:'الإهداء',gv_donor:'المتبرع',gv_date:'التاريخ',gv_receiptNo:'رقم الإيصال',
  gv_taxNote:'منظمة تجريبية معفاة ضريبيًا. لم يُقدَّم مقابل لهذا التبرع.',gv_done:'تم',gv_close:'إغلاق',gv_cancel:'إلغاء',
  gv_zkIntro:'أدخل ما كنت تملكه يوم حولان زكاتك، واترك ما لا ينطبق فارغًا.',gv_zkBasis:'حساب النصاب على أساس',gv_zkGoldB:'الذهب (85 غ)',gv_zkSilverB:'الفضة (595 غ)',gv_zkNisab:'النصاب: {n} (قيمة تجريبية)',
  gv_zkCash:'النقد والأرصدة البنكية',gv_zkGold:'ما تملكه من ذهب وفضة',gv_zkInv:'الأسهم والاستثمارات',gv_zkBiz:'عروض التجارة والبضائع المعدّة للبيع',gv_zkOwed:'ديون لك على الآخرين',gv_zkDebt:'ديون عليك حالّة الآن',gv_zkDebtHelp:'الفواتير المستحقة قريبًا، لا كامل قرض المنزل',
  gv_zkNet:'المال الخاضع للزكاة',gv_zkEnter:'أدخل أموالك لتظهر زكاتك.',gv_zkDue:'زكاتك',gv_zkRule:'2.5% من مالك البالغ نصاب {n}',gv_zkNone:'لا زكاة عليك',gv_zkBelow:'دون النصاب البالغ {n}.',gv_zkPay:'ادفع الزكاة',
  gv_recIntro:'للنقد والشيكات وصندوق التبرعات.',gv_amount:'المبلغ',gv_chkNo:'رقم الشيك',gv_errChk:'أدخل الرقم المطبوع على الشيك.',gv_boxNote:'تُسجَّل تبرعات الصندوق دون اسم.',gv_donorOpt:'اسم المتبرع (اختياري)',gv_donorHelp:'اختر متبرعًا معروفًا أو اتركه فارغًا.',
  gv_errDesZ:'هذا الصندوق لا يقبل الزكاة.',gv_errDate:'اختر اليوم أو تاريخًا سابقًا.',gv_saveGift:'حفظ التبرع',gv_giftSaved:'تم تسجيل تبرع بقيمة {a}',
  gv_gift:'التبرع',gv_feesCovered:'الرسوم المدفوعة',gv_resend:'إعادة إرسال الإيصال',gv_resent:'أُرسل الإيصال إلى {e}',gv_since:'متبرع منذ {y}',gv_planLine:'{a} شهريًا لـ{f}',gv_lifetime:'الإجمالي',gv_thisYear:'هذه السنة',gv_giftsL:'تبرعات',gv_noEmail:'لا يوجد بريد',gv_phone:'الهاتف',gv_history:'سجل التبرعات',gv_andMore:'و{n} تبرعات أقدم',
  gv_pledge:'التعهد',gv_dueDate:'تاريخ الاستحقاق',gv_lastRem:'آخر تذكير',gv_never:'لم يُرسل',gv_recPay:'تسجيل دفعة',gv_payHelp:'حتى {a}',gv_errPay:'أدخل من دولار إلى {a}.',gv_remind:'إرسال تذكير',gv_reminded:'أُرسل التذكير إلى {n}',gv_remindedN:'أُرسل {n} تذكيرات',gv_paySaved:'تم تسجيل دفعة بقيمة {a}',
  gv_donorName:'اسم المتبرع',gv_pledgeEv:'المناسبة أو الحملة',gv_pledgeEvHelp:'مثل: حفل العشاء الخيري السنوي',gv_errDue:'اختر تاريخ استحقاق بعد اليوم.',gv_savePledge:'حفظ التعهد',gv_pledgeSaved:'تم حفظ التعهد',
  gv_campName:'اسم الحملة',gv_campNameHelp:'قصير وواضح، مثل "معاطف الشتاء"',gv_errCampName:'أدخل اسم الحملة.',gv_goal:'الهدف',gv_errGoal:'أدخل هدفًا لا يقل عن 100 دولار.',gv_endDate:'تاريخ الانتهاء',gv_optional:'اختياري',gv_errEnds:'اختر تاريخًا بعد اليوم.',gv_storyHelp:'لماذا هي مهمة وفيمَ تُصرف الأموال',gv_zkElig:'فقط بموافقة لجنة الزكاة',gv_publish:'نشر',gv_campSaved:'تم نشر الحملة',
  gv_ramIntro:'يُتبرَّع به تلقائيًا كل ليلة بعد المغرب.',gv_ramNightly:'كل ليلة',gv_ram30:'الليالي الثلاثون',gv_ram10:'العشر الأواخر',gv_ramDbl:'ضاعف في العشر الأواخر',gv_ramDblSub:'في الليالي التي تُرجى فيها ليلة القدر',gv_ramTotal:'إجمالي رمضان',gv_ramNote:'يبدأ نحو 8 فبراير 2027 (تاريخ تجريبي). يمكنك الإلغاء متى شئت.',gv_ramJoin:'اشترك',gv_ramSaved:'تم اشتراكك في عطاء رمضان اليومي',
  gv_copy:'نسخ الرابط',gv_copied:'تم نسخ الرابط',gv_shareTip:'اطبع رمز QR للمدخل أو لشريحة الجمعة.',
  gv_yeIntro:'كشف واحد لكل متبرع بتبرعاته في {y} لأغراض الضرائب.',gv_yeDonors:'متبرعًا',gv_yeTotal:'إجمالي التبرعات',gv_yeNoEmail:'بلا بريد',gv_yePreview:'معاينة',gv_taxId:'الرقم الضريبي 00-0000000 (تجريبي)',gv_yeStmt:'كشف التبرعات من 1 يناير إلى 31 ديسمبر {y}',gv_yeLegal:'لم يُقدَّم أي مقابل لهذه التبرعات.',gv_yePrint:'{n} متبرعين بلا بريد. اطبع كشوفهم وأرسلها بالبريد.',gv_yeSend:'إرسال {n} كشفًا بالبريد',gv_yeSent:'أُدرج {n} كشفًا للإرسال (تجريبي)',
  gv_sumLine:'{a} هذا الشهر · {n} حملات',gv_raisedMonth:'تبرعات هذا الشهر',gv_plOut:'تعهدات متبقية',gv_plOverdue:'تعهد متأخر: {n}',gv_yeDue:'موعد كشوف التبرعات السنوية',gv_plDue:'موعد سداد تعهدات حفل العشاء',gv_searchFund:'حملة',gv_searchDonor:'متبرع · {a} إجمالًا'}},
 css:`.gv_pg{font-variant-numeric:tabular-nums}.gv_f{padding-top:8px}.gv_mb{margin-bottom:8px}
.gv_clamp{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.gv_row{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}
.gv_rowtop{display:flex;gap:16px;align-items:flex-start}
.gv_tools{display:grid;gap:16px}
@media(min-width:840px){.gv_tools{grid-template-columns:1fr 1fr}.gv_tools .promo{grid-column:1/-1}}
.gv_ram,.gv_ttg{display:flex;flex-direction:column;gap:12px;justify-content:space-between}
.gv_ram>.btn{align-self:flex-start}
.gv_kws{display:flex;flex-wrap:wrap;gap:8px}
.gv_kw{display:inline-flex;flex-direction:column;border-radius:8px;background:var(--surface-c);padding:6px 10px;min-width:0;max-width:100%}
.gv_kw b{letter-spacing:.5px;color:var(--primary)}
.gv_hero{height:160px;border-radius:12px;align-items:flex-start;overflow:hidden}
.gv_heroic{font-size:72px;opacity:.55;align-self:flex-end}
.gv_prog{margin-top:16px;display:grid;gap:8px;border-radius:12px;padding:20px}
.gv_big{color:var(--primary)}
.gv_prog .mini-stats{margin:8px 0}
.gv_split{display:grid;grid-template-columns:minmax(0,1fr)}
@media(min-width:960px){.gv_split{grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);gap:24px;align-items:start}.gv_wallsec{margin-top:0}}
.gv_split .li{min-height:64px}
.gv_amt{display:flex;flex-direction:column;align-items:flex-end;gap:4px;text-align:end;flex:none;max-width:45%}
.gv_amt .tag{max-width:100%;overflow:hidden}
.gv_bar{display:flex;gap:12px;align-items:center}
.gv_flt{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-top:20px}
.gv_flt .tf select{height:48px;padding-block:12px;font-size:14px}.gv_flt .tf select:focus{padding-block:11px}.gv_flt .tf .trail{top:12px}
.gv_flt .tf .lbl{background:var(--bg)}
@media(min-width:600px){.gv_flt .tf .lbl{background:var(--panel)}}
@media(max-width:599px){.gv_flt{grid-template-columns:1fr 1fr}.gv_flt>:first-child{grid-column:1/-1}}
.gv_chart{display:grid;grid-template-columns:repeat(11,minmax(0,1fr));gap:6px;height:200px;align-items:end;padding:16px 12px 12px}
.gv_col{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;gap:4px;min-width:0}
.gv_col i{display:block;width:100%;max-width:36px;min-height:2px;border-radius:6px 6px 2px 2px;background:var(--outline)}
.gv_col.cur i{background:var(--primary)}
.gv_cv{font-size:10px;line-height:12px;font-weight:600;color:var(--on-surface-variant);white-space:nowrap}
.gv_cl{font-size:11px;line-height:14px;color:var(--on-surface-variant);white-space:nowrap}
@media(max-width:599px){.gv_cv{display:none}.gv_cl{font-size:10px}}
.gv_plsum{display:grid;gap:8px}.gv_plsum .mini-stats{margin:8px 0 0}
.gv_prof{display:flex;gap:16px;align-items:center;margin-bottom:8px}
.gv_av{width:56px;height:56px;font-size:20px}
.gv_link{min-height:48px;padding-inline:12px;margin-inline-start:-12px;font-size:16px}
.gv_link2{display:flex;gap:8px;align-items:center;border-radius:12px;background:var(--surface-c);padding-block:4px;padding-inline:16px 4px;margin-top:16px;text-align:start}
.gv_zkres{border-radius:16px;padding:16px;background:var(--surface-c);text-align:center;display:grid;gap:4px;margin-top:12px}
.gv_zkres.due{background:var(--tertiary-container);color:var(--on-tertiary-container)}
.gv_stmt .divider{margin:10px 0}
.seg button:disabled{cursor:default;color:color-mix(in srgb,var(--on-surface) 38%,transparent);background:color-mix(in srgb,var(--on-surface) 12%,transparent)}.seg button:disabled::after{display:none}
.dlg .mini-stats b{font-size:18px;overflow-wrap:anywhere}
@media(max-width:479px){.gv_r2{grid-template-columns:1fr}.dlg .mini-stats b{font-size:16px}.gv_prog .mini-stats b{font-size:18px}}`,
 view(){return '<div class="gv_pg">'+(st.page==='camp'?campView():st.page==='manage'?manageView():giveView())+'</div>'},
 summary(){return tt('sumLine',{a:m0(monthTotal()),n:FUNDS.length})},
 home(){const f=FUNDS.find(x=>x.featured)||FUNDS[0],out=sum(PL,plOut),od=PL.filter(overdue);
  return{tiles:[{icon:'volunteer_activism',value:m0(monthTotal()),label:tt('raisedMonth'),act:'gv_txPer',data:{v:'month'}},{icon:'handshake',value:money(out),label:tt('plOut'),act:'gv_tab',data:{v:'pledges'},alert:od.length>0}],
   cards:[featureCard(f)],
   upcoming:[{date:D(2026,11,31),title:tt('plDue'),sub:tt('left',{a:money(sum(PL.filter(p=>p.due.getMonth()===11),plOut))}),act:'gv_tab',data:{v:'pledges'}},{date:D(2027,0,31),title:tt('yeDue'),sub:t('mod_giving'),act:'gv_yearEnd'}],
   attention:od.slice(0,2).map(p=>({icon:'handshake',tone:'md',title:tt('plOverdue',{n:L(donorOf(p.did).name)}),sub:L(p.ev)+' · '+tt('due',{d:fDay(p.due)}),tag:{tone:'warn',label:tt('left',{a:money(plOut(p))})},act:'gv_plOpen',data:{id:p.id}}))}},
 search(q){const R=[];
  FUNDS.forEach(f=>{if((f.name.en+' '+f.name.ar+' '+f.kw).toLowerCase().includes(q))R.push({icon:f.icon,title:L(f.name),sub:tt('searchFund')+' · '+tt('raisedOf',{a:money(raised(f)),b:money(f.goal)}),act:'gv_camp',data:{id:f.id}})});
  DONORS.forEach(d=>{if((d.name.en+' '+d.name.ar+' '+d.email).toLowerCase().includes(q))R.push({icon:'person',title:L(d.name),sub:tt('searchDonor',{a:money(lifetime(d))}),act:'gv_dnOpen',data:{id:d.id}})});
  if(('zakat calculator زكاة حاسبة').includes(q))R.unshift({icon:'calculate',title:tt('zkTitle'),sub:t('mod_giving'),act:'gv_zakat'});
  return R.slice(0,5)},
 create(){return[{icon:'favorite',label:tt('donateTo'),act:'gv_give'},{icon:'payments',label:tt('recordGift'),act:'gv_record'},{icon:'handshake',label:tt('newPledge'),act:'gv_plNew'},{icon:'campaign',label:tt('newCamp'),act:'gv_campNew'},{icon:'calculate',label:tt('zkTitle'),act:'gv_zakat'}]},
 fab(){if(st.page==='camp')return{icon:'favorite',label:tt('donateNow'),act:'gv_give',data:{id:st.cid}};
  if(st.page==='give')return{icon:'favorite',label:tt('donate'),act:'gv_give'};
  if(st.tab==='pledges')return{icon:'add',label:tt('newPledge'),act:'gv_plNew'};
  return{icon:'add',label:tt('recordGift'),act:'gv_record'}},
 actions:{
  gv_mode:d=>go(d.v),
  gv_tab:d=>go('manage',{tab:d.v}),
  gv_camp:d=>{closeDlg();go('camp',{cid:d.id})},
  gv_give:d=>openCheckout({fund:d.id||(st.page==='camp'?st.cid:'f3')}),
  gv_coSet:d=>{saveCo();co[d.k]=d.v;drawCo()},
  gv_coAmt:d=>{saveCo();co.amt=+d.v;co.custom='';drawCo()},
  gv_coTog:d=>{saveCo();co[d.k]=!co[d.k];drawCo()},
  gv_coPay:()=>{saveCo();const a=coAmt(),e={amt:!(a>=1&&a<=1e6),name:!co.anon&&!co.name.trim(),email:!/^\S+@\S+\.\S+$/.test(co.email.trim()),ded:co.ded&&!co.dedN.trim()};
   if(Object.values(e).some(Boolean))return drawCo(e);
   const dn=findOrMakeDonor(co.name,co.email);const x=addTx({did:dn.id,fund:co.fund,amt:coTotal(),fee:coFee(),date:new Date(),m:'card',freq:co.freq,des:co.des,anon:co.anon,ded:co.ded?{type:co.dedT,name:P(co.dedN.trim(),co.dedN.trim())}:null});
   x.date=new Date(TODAY.getTime()+txN*1000);if(co.freq==='monthly')dn.plan={amt:coTotal(),fund:co.fund,day:26};
   receiptDlg(x,recNo());co=null;render()},
  gv_share:d=>shareDlg(d.id),
  gv_copy:()=>snack(tt('copied'),'link'),
  gv_zakat:()=>{zk=zk||{basis:'gold',cash:'',gold:'',inv:'',biz:'',owed:'',debt:''};drawZk()},
  gv_zkBasis:d=>{ZKF.concat([['debt']]).forEach(([k])=>{const v=val('gv_zk_'+k);if(v!==undefined)zk[k]=v});zk.basis=d.v;drawZk()},
  gv_zkGive:()=>{const c=zkCalc();if(!c.due){snack(tt('zkNone'),'info');return}openCheckout({fund:'f2',des:'zakat',custom:c.due})},
  gv_record:d=>drawRecord({},d&&d.name?{did:'',name:d.name,fund:'f3',amt:'',m:'check',chk:'',date:'2026-11-26',des:'general'}:undefined),
  gv_recSave:()=>{const v=grabRecord(),a=num(v.amt),f=fundOf(v.fund),dt=v.date?new Date(v.date+'T12:00'):null;
   const e={amt:!(a>=1&&a<=1e6),chk:v.m==='check'&&!String(v.chk).trim(),des:v.des==='zakat'&&!f.zakatOk,date:!dt||isNaN(dt)||dt>D(2026,10,26,23)};
   if(Object.values(e).some(Boolean))return drawRecord(e,v);
   const dn=v.m!=='box'&&v.name.trim()?findOrMakeDonor(v.name,''):null;
   addTx({did:dn?dn.id:null,fund:v.fund,amt:r2(a),date:dt,m:v.m,des:v.des,chk:v.m==='check'?String(v.chk).trim():''});closeDlg();render();snack(tt('giftSaved',{a:money(r2(a))}),'payments')},
  gv_txOpen:d=>txDlg(d.id),
  gv_resend:d=>{const x=TX.find(y=>y.id===d.id);snack(tt('resent',{e:donorOf(x.did).email}),'forward_to_inbox')},
  gv_txPer:d=>{st.tx.per=d.v;st.tx.fund='all';st.tx.des='all';st.tx.m='all';go('manage',{tab:'tx'})},
  gv_txFund:d=>{st.tx.fund=d.v;st.tx.des='all';st.tx.per='ytd';go('manage',{tab:'tx'})},
  gv_txDesGo:d=>{st.tx.des=d.v;st.tx.fund='all';st.tx.per='ytd';go('manage',{tab:'tx'})},
  gv_txDes:d=>{st.tx.des=d.v;st.tx.n=30;render()},
  gv_txMore:()=>{st.tx.n+=30;const l=$('#gv_txList');if(l)l.innerHTML=txList()},
  gv_dnOpen:d=>donorDlg(d.id),
  gv_dnSort:d=>{st.dn.sort=d.v;render()},
  gv_dnSortGo:d=>{st.dn.sort=d.v;go('manage',{tab:'donors'})},
  gv_plF:d=>{st.pl=d.v;render()},
  gv_plOpen:d=>plDlg(d.id),
  gv_plPay:d=>{const p=PL.find(x=>x.id===d.id),raw=val('gv_pAmt'),a=num(raw),o=plOut(p);if(!(a>=1&&a<=o))return plDlg(p.id,true,raw);
   p.paid=r2(p.paid+a);addTx({did:p.did,fund:p.fund,amt:r2(a),date:new Date(TODAY.getTime()+txN*1000),m:'check',des:'general'});render();plDlg(p.id);snack(tt('paySaved',{a:money(a)}),'payments')},
  gv_remind:d=>{const p=PL.find(x=>x.id===d.id);p.reminded=new Date(TODAY);plDlg(p.id);snack(tt('reminded',{n:L(donorOf(p.did).name)}),'notifications')},
  gv_remindAll:()=>{const a=PL.filter(p=>plOut(p)>0&&donorOf(p.did).email);a.forEach(p=>p.reminded=new Date(TODAY));render();snack(tt('remindedN',{n:a.length}),'notifications')},
  gv_plNew:()=>drawPlNew(),
  gv_plSave:()=>{const v=grab(st._pl,[['gv_nName','name'],['gv_nEv','ev'],['gv_nAmt','amt'],['gv_nDue','due'],['gv_nFund','fund']]),a=num(v.amt),due=v.due?new Date(v.due+'T12:00'):null;
   const e={name:!v.name.trim(),amt:!(a>=1&&a<=1e7),due:!due||isNaN(due)||due<=TODAY};if(Object.values(e).some(Boolean))return drawPlNew(e,v);
   const dn=findOrMakeDonor(v.name,''),ev=v.ev.trim()||tt('pledge');PL.push({id:'p'+PL.length+'_'+txN,did:dn.id,fund:v.fund,ev:P(ev,ev),amt:r2(a),paid:0,due,reminded:null});
   closeDlg();st.pl='all';go('manage',{tab:'pledges'});snack(tt('pledgeSaved'),'handshake')},
  gv_campNew:()=>drawCampNew(),
  gv_cpTog:()=>{const v=grab(st._cp,[['gv_kName','name'],['gv_kGoal','goal'],['gv_kEnds','ends'],['gv_kStory','story']]);v.zk=!v.zk;drawCampNew({},v)},
  gv_campSave:()=>{const v=grab(st._cp,[['gv_kName','name'],['gv_kGoal','goal'],['gv_kEnds','ends'],['gv_kStory','story']]),g=num(v.goal),en=v.ends?new Date(v.ends+'T12:00'):null;
   const e={name:!v.name.trim(),goal:!(g>=100&&g<=1e8),ends:!!en&&(isNaN(en)||en<=TODAY)};if(Object.values(e).some(Boolean))return drawCampNew(e,v);
   const n=v.name.trim(),s=v.story.trim(),id='f'+(FUNDS.length+1)+'_'+txN;
   FUNDS.push({id,icon:v.zk?'volunteer_activism':'campaign',cat:'sisters',kw:n.replace(/[^A-Za-z]/g,'').slice(0,6).toUpperCase()||'GIVE'+FUNDS.length,name:P(n,n),story:P(s,s),goal:r2(g),prior:0,priorN:0,ends:en,zakatOk:v.zk});
   closeDlg();go('camp',{cid:id});snack(tt('campSaved'),'campaign')},
  gv_ram:()=>{rm=rm||{amt:10,custom:'',plan:'all30',dbl:true,fund:'f4',name:'',email:''};drawRam()},
  gv_ramSet:d=>{saveRm();if(d.k==='amt'){rm.amt=+d.v;rm.custom=''}else rm[d.k]=d.v;drawRam()},
  gv_ramTog:d=>{saveRm();rm[d.k]=!rm[d.k];drawRam()},
  gv_ramSave:()=>{saveRm();const e={amt:!(rmTotal()>0&&(rm.custom===''||num(rm.custom)>=1)),name:!rm.name.trim(),email:!/^\S+@\S+\.\S+$/.test(rm.email.trim())};if(Object.values(e).some(Boolean))return drawRam(e);
   findOrMakeDonor(rm.name,rm.email);st.ramadan++;rm=null;closeDlg();render();snack(tt('ramSaved'),'dark_mode')},
  gv_yearEnd:()=>yearEndDlg(),
  gv_yeSend:d=>{closeDlg();snack(tt('yeSent',{n:d.n}),'send')}
 },
 onInput(e){const id=e.target.id||'';if(!id.startsWith('gv_'))return false;
  if(id==='gv_cOther'&&co){co.custom=e.target.value.trim();coRefresh();return true}
  if(id.startsWith('gv_zk_')&&zk){zk[id.slice(6)]=e.target.value;$('#gv_zkOut').innerHTML=zkOut();return true}
  if(id==='gv_rOther'&&rm){rm.custom=e.target.value.trim();const x=$('#gv_rTotal');if(x)x.textContent=money(rmTotal());return true}
  if(id==='gv_txQ'){st.tx.q=e.target.value;st.tx.n=30;$('#gv_txList').innerHTML=txList();return true}
  if(id==='gv_dnQ'){st.dn.q=e.target.value;$('#gv_dnList').innerHTML=donorRows();return true}
  return false},
 onChange(e){const id=e.target.id||'';if(!id.startsWith('gv_'))return false;
  if(id==='gv_cFund'&&co){saveCo();const f=fundOf(co.fund);if(f.zakatOk&&co.des!=='zakat')co.des='zakat';drawCo();return true}
  if(id==='gv_gM'){const v=grabRecord();drawRecord({},v);return true}
  if(id==='gv_rFund'&&rm){rm.fund=e.target.value;return true}
  const m={gv_fFund:'fund',gv_fM:'m',gv_fPer:'per'}[id];if(m){st.tx[m]=e.target.value;st.tx.n=30;render();return true}
  return false}
});
MH.data.giving={monthTotal,funds:()=>FUNDS.map(f=>({id:f.id,name:f.name,goal:f.goal,raised:raised(f)}))};
})();
