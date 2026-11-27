/* Giving: campaigns, online donation intents, offline gifts, donors, monthly plans, pledges, zakat calculator, year-end statements.
   Data: Firebase SQL Connect (dataconnect/connector/giving.gql). Money is stored in cents. */
(function(){
const {register,t,L,esc,ms,fDay,fFull,fMon,initials,listItem,closeDlg,head,snack,render,kv}=MH;
const $=s=>document.querySelector(s);
const openDlg=h=>MH.openDlg(h.split('<div class="dlg-body"').join('<div class="dlg-body gv_pg"'));
const money=n=>MH.lang==='ar'?'⁦'+MH.money(n)+'⁩':MH.money(n);
const B=(c,a,l,i='',x='')=>`<button class="btn ${c}${i?' has-icon':''} st" data-act="${a}"${x}>${i}${l}</button>`;
const tt=(k,v)=>t('gv_'+k,v);
const CANCEL=()=>B('text','closeDlg',tt('cancel')),DONE=()=>B('filled','closeDlg',tt('done'));
const r2=n=>Math.round(n*100)/100,m0=n=>money(Math.round(n)),frac=(a,b)=>'⁦'+money(a)+' / '+money(b)+'⁩';
const sum=(a,f)=>a.reduce((s,x)=>s+f(x),0);
const DESIG=['zakat','sadaqah','general'];
const pad=n=>String(n).padStart(2,'0');
const pd=s=>s?new Date(s+'T12:00:00'):null;
const iso=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const now=()=>new Date();
const cents=n=>Math.round(n*100);
const canE=()=>MH.can('giving','edit'),canM=()=>MH.can('giving','manage');

/* ---------- data ---------- */
const F=()=>MH.loader('giving.funds',()=>MH.db.q('GvFunds',{}));
const M=()=>canE()?MH.loader('giving.manage',()=>MH.db.q('GvManage',{})):null;
let memoF=null,memoFk=null,memoM=null,memoMk=null;
function fdata(){const l=F();if(!l.data)return memoF;if(memoFk===l.data)return memoF;const d=l.data;
 const funds=(d.gvFunds||[]).map(f=>({...f,goal:f.goalCents/100,ends:pd(f.endsOn),active:f.status==='active'}));
 const gifts=[...(d.wall||[]).map(g=>({...g,anon:false,did:g.donor&&g.donor.id,dname:g.donor&&g.donor.name})),...(d.anon||[]).map(g=>({...g,anon:true,did:null,dname:null}))]
  .map(g=>({...g,amt:g.amountCents/100,date:pd(g.receivedOn),fid:g.fund&&g.fund.id})).sort((a,b)=>b.date-a.date);
 memoFk=l.data;return memoF={funds,gifts}}
function mdata(){const l=M();if(!l)return null;if(!l.data)return memoM;if(memoMk===l.data)return memoM;const d=l.data;
 const donors=(d.gvDonors||[]).map(x=>({...x}));const byD={};donors.forEach(x=>byD[x.id]=x);
 const gifts=(d.gvGifts||[]).map(g=>({...g,amt:g.amountCents/100,fee:(g.feeCents||0)/100,date:pd(g.receivedOn),fid:g.fund&&g.fund.id,did:g.donor&&g.donor.id,plid:g.plan&&g.plan.id,pgid:g.pledge&&g.pledge.id}));
 const done=gifts.filter(g=>g.status==='completed');
 const pledges=(d.gvPledges||[]).map(p=>({...p,amt:p.amountCents/100,due:pd(p.dueOn),did:p.donor.id,fid:p.fund.id,paid:sum(done.filter(g=>g.pgid===p.id),g=>g.amt)}));
 const plans=(d.gvPlans||[]).map(p=>({...p,amt:p.amountCents/100,did:p.donor.id,fid:p.fund.id}));
 donors.forEach(x=>{x.gifts=done.filter(g=>g.did===x.id);x.life=sum(x.gifts,g=>g.amt);x.plans=plans.filter(p=>p.did===x.id)});
 memoMk=l.data;return memoM={donors,byD,gifts,done,pledges,plans,batches:d.gvReceiptBatches||[]}}
const fundOf=id=>{const f=fdata();return f&&f.funds.find(x=>x.id===id)||{id,name:'—',goal:0,zakatEligible:false,active:false}};
const fIcon=f=>f.zakatEligible?'volunteer_activism':'campaign';
const raised=f=>sum(fdata().gifts.filter(g=>g.fid===f.id),g=>g.amt);
const donorsN=f=>new Set(fdata().gifts.filter(g=>g.fid===f.id).map(g=>g.did||g.id)).size;
const pct=f=>f.goal?Math.min(100,raised(f)/f.goal*100):0;
const inMonth=(g,y,m)=>g.date.getFullYear()===y&&g.date.getMonth()===m;
const monthTotal=()=>{const d=fdata();if(!d)return 0;const n=now();return sum(d.gifts.filter(g=>inMonth(g,n.getFullYear(),n.getMonth())),g=>g.amt)};
const plOut=p=>p.status==='open'?Math.max(0,p.amt-p.paid):0;
const overdue=p=>plOut(p)>0&&p.due<new Date(now().toDateString());
const daysLeft=f=>f.ends?Math.max(0,Math.ceil((f.ends-now())/864e5)):null;
const dName=id=>{const m=mdata();const d=m&&m.byD[id];return d?d.name:''};
const giftName=g=>g.did?dName(g.did):g.donorName||g.donorEmail||tt('anon');
function ago(d){const n=now(),days=Math.floor((new Date(n.getFullYear(),n.getMonth(),n.getDate())-new Date(d.getFullYear(),d.getMonth(),d.getDate()))/864e5);
 return days<=0?tt('today'):days===1?tt('yday'):days<7?tt('daysAgo',{n:days}):fDay(d)}
const dedTxt=g=>g.dedicationType&&g.dedicationName?tt(g.dedicationType==='honor'?'inHonor':'inMemory',{n:esc(g.dedicationName)}):'';
const bar=(p,cls='')=>`<div class="bar thick ${cls}"><i style="width:${Math.max(0,Math.min(100,p)).toFixed(1)}%"></i></div>`;
const opt=(v,lbl,sel)=>`<option value="${esc(v)}" ${v===sel?'selected':''}>${esc(lbl)}</option>`;
const sel=(id,lbl,opts,errMsg)=>`<label class="tf ${errMsg?'err':''}"><select id="${id}">${opts}</select><span class="lbl">${lbl}</span><span class="trail">${ms('arrow_drop_down')}</span>${errMsg?`<span class="help">${errMsg}</span>`:''}</label>`;
const inp=(id,lbl,val,o={})=>`<label class="tf ${o.err?'err':''}"><input id="${id}" type="${o.type||'text'}" value="${esc(val??'')}" ${o.attrs||''}><span class="lbl">${lbl}</span>${o.err?`<span class="help">${o.err}</span>`:o.help?`<span class="help">${o.help}</span>`:''}</label>`;
const swRow=(act,k,on,title,sub)=>`<div class="switch-row"><div><div class="t-body-l">${title}</div>${sub?`<div class="t-body-m muted">${sub}</div>`:''}</div><button type="button" class="switch ${on?'on':''}" data-act="${act}" data-k="${k}" role="switch" aria-checked="${!!on}" aria-label="${esc(title)}"></button></div>`;
const seg=(act,k,cur,items)=>`<div class="seg full" role="group">${items.map(([v,l,dis])=>`<button type="button" class="st ${cur===v?'on':''}" data-act="${act}" data-k="${k}" data-v="${v}" ${dis?'disabled':''} aria-pressed="${cur===v}">${cur===v?ms('check'):''}${l}</button>`).join('')}</div>`;
const val=id=>{const e=$('#'+id);return e?e.value:undefined};
const num=v=>{const n=parseFloat(String(v??'').replace(/[$,\s]/g,''));return isFinite(n)?n:NaN};
const activeFunds=()=>(fdata()||{funds:[]}).funds.filter(f=>f.active);
const fundOpts=(cur,list)=>(list||activeFunds()).map(f=>opt(f.id,f.name,cur)).join('');
const donorList=()=>{const m=mdata();return `<datalist id="gv_dl">${(m?m.donors:[]).map(d=>`<option value="${esc(d.name)}">`).join('')}</datalist>`};
const findDonor=(name,email)=>{const m=mdata();if(!m)return null;name=(name||'').trim().toLowerCase();email=(email||'').trim().toLowerCase();
 return m.donors.find(d=>(email&&(d.email||'').toLowerCase()===email)||(name&&d.name.toLowerCase()===name))||null};
async function ensureDonor(name,email,btn){const d=findDonor(name,email);if(d)return d.id;
 const r=await MH.mutate('GvCreateDonor',{name:(name||email).trim(),email:(email||'').trim()||null,phone:null,notes:null},{btn});return r&&r.gvDonor_insert?r.gvDonor_insert.id:null}
const st=MH.state.giving={page:'give',tab:'overview',cid:null,tx:{q:'',fund:'all',m:'all',per:'year',des:'all',status:'all',n:30},dn:{q:'',sort:'life'},pl:'open',ye:null};
let co=null,zk=null;
MH.onOrgChange(()=>{Object.assign(st,{page:'give',tab:'overview',cid:null,pl:'open',ye:null});st.tx={q:'',fund:'all',m:'all',per:'year',des:'all',status:'all',n:30};st.dn={q:'',sort:'life'};co=zk=null;memoFk=memoMk=null});
const go=(page,extra)=>{Object.assign(st,{page},extra||{});if(MH.view!=='giving')MH.go('giving');else{render();window.scrollTo(0,0)}};
const fresh=async()=>{MH.invalidate('giving.');const a=F(),b=M();for(let i=0;i<150&&(a.status==='loading'||(b&&b.status==='loading'));i++)await new Promise(r=>setTimeout(r,100));render()};
const ok=(name,vars,el,success,extra={})=>MH.mutate(name,vars,{btn:el,success,invalidate:['giving.'],...extra});
function gate(l){if(!l)return null;if(l.status==='loading'&&!l.data)return MH.loadingView();if(l.status==='error'&&!l.data)return MH.errorView(l.error,'gv_reload');return null}

/* ---------- views ---------- */
function headBar(){return `<div class="page-head"><h1 class="t-headline">${t('mod_giving')}</h1><div class="seg" role="group">${[['give',tt('give')],['manage',tt('manage')]].map(([v,l])=>`<button class="st ${st.page===v?'on':''}" data-act="gv_mode" data-v="${v}" aria-pressed="${st.page===v}">${st.page===v?ms('check'):''}${l}</button>`).join('')}</div></div>`}
function fundCard(f){const dl=daysLeft(f);
 return `<article class="fund-card st" role="button" tabindex="0" data-act="gv_camp" data-id="${f.id}">
 <div class="top"><span class="lead sq pri">${ms(fIcon(f))}</span><div style="min-width:0"><h3 class="t-title-m gv_h">${esc(f.name)}</h3><div class="t-body-s muted gv_clamp">${esc(f.story||'')}</div></div></div>
 ${bar(pct(f))}<div class="gv_row"><span class="t-label-l num">${tt('raisedOf',{a:money(raised(f)),b:money(f.goal)})}</span><span class="t-body-s muted num">${Math.round(pct(f))}%</span></div>
 <div class="fund-foot"><span class="t-body-s muted num">${tt('donorsN',{n:donorsN(f)})}${dl!=null?' · '+tt('daysLeft',{n:dl}):''}</span>${f.zakatEligible?`<span class="tag info">${ms('verified')}${tt('zakatOk')}</span>`:''}${f.active?`<span class="btn tonal" style="margin-inline-start:auto">${tt('donate')}</span>`:`<span class="tag neutral" style="margin-inline-start:auto">${tt('closed')}</span>`}</div></article>`}
function featureCard(f){return `<section class="feature section" style="margin-top:16px"><div class="section-h"><span class="t-label-l muted">${tt('featured')}</span>${ms(fIcon(f),'muted')}</div>
 <h2 class="t-title-l gv_h">${esc(f.name)}</h2><div class="t-body-m muted gv_clamp">${esc(f.story||'')}</div>${bar(pct(f))}
 <div class="feature-foot"><div><div class="t-label-l num">${tt('raisedOf',{a:money(raised(f)),b:money(f.goal)})}</div><div class="t-body-s muted num">${tt('donorsN',{n:donorsN(f)})}</div></div>
 <div class="btn-row">${B('text','gv_camp',tt('learnMore'),'',` data-id="${f.id}"`)}${B('filled','gv_give',tt('donateNow'),ms('favorite'),` data-id="${f.id}"`)}</div></div></section>`}
function giveView(){const fd=fdata(),act=fd.funds.filter(f=>f.active);
 if(!act.length)return headBar()+MH.emptyView('volunteer_activism',tt('noFunds'),canE()?tt('noFundsSub'):tt('noFundsView'),canE()?B('filled','gv_campNew',tt('newCamp'),ms('add')):'');
 const feat=act.find(f=>f.featured)||act[0];
 return headBar()+featureCard(feat)+`
 <section class="section"><div class="section-h"><h2 class="t-title-m">${tt('campaigns')}</h2>${canE()?B('text desk-only','gv_campNew',tt('newCamp'),ms('add')):''}</div><div class="fund-grid">${act.map(fundCard).join('')}</div></section>
 <section class="section"><div class="promo"><div class="ic">${ms('calculate')}</div><div class="txt"><h2 class="t-title-m gv_h">${tt('zkTitle')}</h2><div class="t-body-m">${tt('zkPromo')}</div></div>${B('filled','gv_zakat',tt('zkOpen'))}</div></section>`}
function campView(){const fd=fdata(),f=fd.funds.find(x=>x.id===st.cid);if(!f){st.page='give';return giveView()}
 const dl=daysLeft(f),wall=fd.gifts.filter(g=>g.fid===f.id).slice(0,8);
 const staff=canE()?`<div class="btn-row gv_staff">${B('outlined','gv_campEdit',tt('edit'),ms('edit'),` data-id="${f.id}"`)}${canM()?B('text','gv_campStatus',f.active?tt('closeCamp'):tt('reopen'),ms(f.active?'lock':'lock_open'),` data-id="${f.id}" data-v="${f.active?'closed':'active'}"`):''}</div>`:'';
 return MH.deptHead(esc(f.name),'gv_mode','give').replace('class="t-headline"','class="t-headline" role="heading" aria-level="1"')+`
 <div class="gv_split"><div>
  <div class="ev-art cat-${f.zakatEligible?'youth':'family'} gv_hero"><span class="ev-cat">${f.active?(f.zakatEligible?tt('zakatOk'):tt('campaign')):tt('closed')}</span>${ms(fIcon(f),'gv_heroic')}</div>
  <div class="card gv_prog"><div class="t-display num gv_big">${money(raised(f))}</div><div class="t-body-m muted num">${tt('ofGoal',{b:money(f.goal)})}</div>${bar(pct(f))}
   <div class="mini-stats"><div><b class="num">${Math.round(pct(f))}%</b><span>${tt('funded')}</span></div><div><b class="num">${donorsN(f)}</b><span>${tt('donors')}</span></div><div><b class="num">${dl??'—'}</b><span>${dl==null?tt('ongoing'):tt('daysToGo')}</span></div></div>
   ${f.active?`<div class="btn-row">${B('filled lg','gv_give',tt('donateNow'),ms('favorite','fill'),` style="flex:1" data-id="${f.id}"`)}</div>`:`<div class="t-body-m muted">${tt('closedNote')}</div>`}</div>
  ${staff}
  ${f.story?`<section class="section"><h2 class="t-title-m gv_mb">${tt('story')}</h2><p class="t-body-l" style="margin:0;white-space:pre-line">${esc(f.story)}</p></section>`:''}
 </div><div>
  <section class="section gv_wallsec"><div class="section-h"><h2 class="t-title-m">${tt('wall')}</h2><span class="t-body-s muted num">${tt('donorsN',{n:donorsN(f)})}</span></div>
  <div class="list">${wall.map(g=>`<div class="li"><span class="avatar">${g.dname?esc(initials(g.dname)):ms('favorite')}</span><span class="grow"><div class="t-body-l">${g.dname?esc(g.dname):tt('anon')}</div><div class="t-body-m muted">${ago(g.date)}${g.frequency==='monthly'?' · '+tt('monthly'):''}${dedTxt(g)?'<br>'+dedTxt(g):''}</div></span><span class="t-title-s num">${money(g.amt)}</span></div>`).join('')||`<div class="empty">${tt('beFirst')}</div>`}</div></section>
 </div></div>`}
const TABS=()=>[['overview','tOverview'],...(canE()?[['tx','tTx'],['donors','tDonors'],['pledges','tPledges']]:[])];
const tabs=()=>{const m=mdata(),od=m?m.pledges.filter(overdue).length:0;return `<div class="tabs" role="tablist">${TABS().map(([k,l])=>`<button class="tab st ${st.tab===k?'on':''}" role="tab" aria-selected="${st.tab===k}" data-act="gv_tab" data-v="${k}">${tt(l)}${k==='pledges'&&od?`<span class="count">${od}</span>`:''}</button>`).join('')}</div>`};
function manageView(){if(!TABS().some(x=>x[0]===st.tab))st.tab='overview';
 if(st.tab!=='overview'){const g=gate(M());if(g)return headBar()+tabs()+g}
 return headBar()+tabs()+(st.tab==='tx'?txView():st.tab==='donors'?donorsView():st.tab==='pledges'?pledgesView():overView())}
function overView(){const fd=fdata(),m=mdata(),y=now().getFullYear(),cm=now().getMonth(),yt=fd.gifts.filter(g=>g.date.getFullYear()===y),tot=sum(yt,g=>g.amt);
 const acts=`<div class="btn-row" style="margin-bottom:16px">${canE()?B('filled desk-only','gv_record',tt('recordGift'),ms('add')):''}${canM()?B('tonal','gv_yearEnd',tt('yearEnd'),ms('receipt_long')):''}${canE()?B('outlined','gv_campNew',tt('newCamp'),ms('campaign')):''}</div>`;
 const pending=m?m.gifts.filter(g=>g.status==='pending'):[];
 const pend=pending.length?`<button class="card outlined gv_pend st" data-act="gv_txStatus" data-v="pending"><span class="lead sq md">${ms('hourglass_top')}</span><span class="grow"><span class="t-title-s">${tt('pendingN',{n:pending.length})}</span><span class="t-body-m muted">${tt('pendingSub',{a:money(sum(pending,g=>g.amt))})}</span></span>${ms('chevron_right','flip muted')}</button>`:'';
 const tilesH=`<div class="grid g2 g4">
  <button class="stat st" data-act="gv_txPer" data-v="month">${ms('payments')}<span class="v num">${m0(monthTotal())}</span><span class="t-label-l">${tt('thisMonth')}</span></button>
  <button class="stat st" data-act="gv_txPer" data-v="year">${ms('calendar_month')}<span class="v num">${m0(tot)}</span><span class="t-label-l">${tt('ytd')}</span></button>
  ${m?`<button class="stat st" data-act="gv_dnSortGo" data-v="monthly">${ms('autorenew')}<span class="v num">${m0(sum(m.plans.filter(p=>p.status==='active'),p=>p.amt))}</span><span class="t-label-l">${tt('mrr',{n:m.plans.filter(p=>p.status==='active').length})}</span></button>`:`<div class="stat">${ms('group')}<span class="v num">${new Set(yt.map(g=>g.did||g.id)).size}</span><span class="t-label-l">${tt('donors')}</span></div>`}
  <div class="stat">${ms('equalizer')}<span class="v num">${m0(yt.length?tot/yt.length:0)}</span><span class="t-label-l">${tt('avgGift')}</span></div></div>`;
 if(!fd.gifts.length)return acts+pend+tilesH+`<div class="section">${MH.emptyView('payments',tt('noGiftsYet'),canE()?tt('noGiftsSub'):tt('noGiftsView'),canE()?B('filled','gv_record',tt('recordGift'),ms('add')):'')}</div>`;
 const months=[...Array(cm+1)].map((_,i)=>sum(yt.filter(g=>g.date.getMonth()===i),g=>g.amt)),mx=Math.max(1,...months);
 const byF=fd.funds.map(f=>[f,sum(yt.filter(g=>g.fid===f.id),g=>g.amt)]).filter(x=>x[1]>0||x[0].active).sort((a,b)=>b[1]-a[1]);
 const byD=DESIG.map(k=>[k,sum(yt.filter(g=>g.designation===k),g=>g.amt)]);
 const runs=m&&m.batches.length?`<section class="section"><div class="section-h"><h2 class="t-title-m">${tt('yeRuns')}</h2></div><div class="list">${m.batches.slice(0,5).map(b=>listItem({icon:'receipt_long',tone:'lo',title:tt('yeRunLine',{y:b.year,n:b.donorCount,a:MH.money(b.totalCents/100)}),sub:fFull(new Date(b.createdAt))})).join('')}</div></section>`:'';
 return acts+pend+tilesH+`
 <section class="section"><div class="section-h"><h2 class="t-title-m">${tt('byMonth',{y})}</h2></div><div class="card gv_chart" role="img" aria-label="${esc(tt('byMonth',{y}))}" style="grid-template-columns:repeat(${months.length},minmax(0,1fr))">${months.map((v,i)=>`<div class="gv_col ${i===cm?'cur':''}"><span class="gv_cv num">${v>=1000?'$'+(v/1000).toFixed(v>=1e4?0:1)+'k':MH.money(Math.round(v))}</span><i style="height:${(v/mx*100).toFixed(1)}%"></i><span class="gv_cl">${fMon(new Date(y,i,1))}</span></div>`).join('')}</div></section>
 <div class="cols"><section class="section"><div class="section-h"><h2 class="t-title-m">${tt('byFund')}</h2><span class="t-body-s muted">${tt('ytd')}</span></div>
  <div class="list">${byF.map(([f,v])=>`<button class="li st" data-act="${canE()?'gv_txFund':'gv_camp'}" data-v="${f.id}" data-id="${f.id}"><span class="lead sq pri">${ms(fIcon(f))}</span><span class="grow"><div class="t-body-l">${esc(f.name)}</div>${bar(v/Math.max(1,byF[0][1])*100)}</span><span class="t-title-s num">${money(v)}</span></button>`).join('')}</div></section>
 <section class="section"><div class="section-h"><h2 class="t-title-m">${tt('byDes')}</h2></div>
  <div class="list">${byD.map(([k,v])=>`<button class="li st" data-act="${canE()?'gv_txDesGo':'gv_noop'}" data-v="${k}"><span class="lead ${k==='zakat'?'ter':k==='sadaqah'?'pri':'lo'}">${ms(k==='zakat'?'verified':k==='sadaqah'?'favorite':'mosque')}</span><span class="grow"><div class="t-body-l">${tt('d_'+k)}</div><div class="t-body-m muted num">${Math.round(v/Math.max(1,tot)*100)}%</div></span><span class="t-title-s num">${money(v)}</span></button>`).join('')}</div>
  <p class="t-body-s muted" style="margin:8px 4px 0">${tt('zakatSep')}</p></section></div>${runs}`}
function txFiltered(){const f=st.tx,q=f.q.trim().toLowerCase(),m=mdata(),n=now();
 return m.gifts.filter(g=>(f.fund==='all'||g.fid===f.fund)&&(f.m==='all'||g.method===f.m)&&(f.des==='all'||g.designation===f.des)&&(f.status==='all'||g.status===f.status)&&
  (f.per==='all'||(f.per==='year'?g.date.getFullYear()===n.getFullYear():inMonth(g,n.getFullYear(),n.getMonth())))&&
  (!q||(giftName(g)+' '+(g.donorEmail||'')+' '+fundOf(g.fid).name+' '+g.amt).toLowerCase().includes(q)))}
const stTag=g=>g.status==='pending'?`<span class="tag warn">${ms('hourglass_top')}${tt('pending')}</span>`:g.status==='void'?`<span class="tag neutral">${tt('voidTag')}</span>`:g.frequency==='monthly'?`<span class="tag ok">${ms('autorenew')}${tt('monthly')}</span>`:`<span class="t-body-s muted">${tt('d_'+g.designation)}</span>`;
function txRow(g){const n=giftName(g);
 return `<button class="li st" data-act="gv_txOpen" data-id="${g.id}"><span class="avatar">${g.did||g.donorName?esc(initials(n)):ms(g.method==='box'?'inventory_2':'favorite')}</span><span class="grow"><div class="t-body-l">${esc(n)}${g.anonymous?` <span class="tag neutral">${tt('hidden')}</span>`:''}</div><div class="t-body-m muted">${esc(fundOf(g.fid).name)} · ${tt('m_'+g.method)} · ${fDay(g.date)}</div></span><span class="gv_amt"><span class="t-title-s num ${g.status==='void'?'gv_strike':''}">${money(g.amt)}</span>${stTag(g)}</span></button>`}
function txList(){const L2=txFiltered(),f=st.tx,cnt=L2.filter(g=>g.status==='completed');
 return `<div class="total-row" style="margin-bottom:12px"><span class="t-label-l num">${tt('nGifts',{n:L2.length})}</span><span class="t-title-m num">${money(r2(sum(cnt,g=>g.amt)))}</span></div>
 <div class="list">${L2.slice(0,f.n).map(txRow).join('')||`<div class="empty">${tt('noMatch')}</div>`}</div>
 ${L2.length>f.n?`<div style="text-align:center;margin-top:12px">${B('text','gv_txMore',tt('showMore',{n:L2.length-f.n}))}</div>`:''}`}
function txView(){const f=st.tx,m=mdata(),fd=fdata();
 if(!m.gifts.length)return MH.emptyView('payments',tt('noGiftsYet'),tt('noGiftsSub'),B('filled','gv_record',tt('recordGift'),ms('add')));
 return `<div class="gv_bar"><label class="search" style="flex:1">${ms('search')}<input id="gv_txQ" type="search" aria-label="${tt('txSearch')}" placeholder="${tt('txSearch')}" value="${esc(f.q)}" autocomplete="off"></label>${B('filled desk-only','gv_record',tt('recordGift'),ms('add'))}</div>
 <div class="gv_flt">${sel('gv_fFund',tt('fund'),opt('all',tt('allFunds'),f.fund)+fundOpts(f.fund,fd.funds))}${sel('gv_fM',tt('method'),opt('all',tt('allMethods'),f.m)+['card','bank','cash','check','box'].map(x=>opt(x,tt('m_'+x),f.m)).join(''))}${sel('gv_fPer',tt('period'),[['month','thisMonth'],['year','ytd'],['all','allTime']].map(([v,l])=>opt(v,tt(l),f.per)).join(''))}${sel('gv_fSt',tt('status'),[['all','allStatus'],['completed','completed'],['pending','pending'],['void','voidTag']].map(([v,l])=>opt(v,tt(l),f.status)).join(''))}</div>
 <div class="chips" style="margin:4px 0 12px">${['all',...DESIG].map(k=>`<button class="chip st ${f.des===k?'on':''}" aria-pressed="${f.des===k}" data-act="gv_txDes" data-v="${k}">${f.des===k?ms('check'):''}${k==='all'?tt('allDes'):tt('d_'+k)}</button>`).join('')}</div>
 <div id="gv_txList">${txList()}</div>`}
function donorsSorted(){const q=st.dn.q.trim().toLowerCase(),last=d=>(d.gifts[0]||{date:new Date(0)}).date;
 let a=mdata().donors.filter(d=>!q||(d.name+' '+(d.email||'')).toLowerCase().includes(q));
 if(st.dn.sort==='monthly')a=a.filter(d=>d.plans.some(p=>p.status==='active'));
 return a.sort((x,y)=>st.dn.sort==='recent'?last(y)-last(x):y.life-x.life)}
function donorRows(){const a=donorsSorted();
 return `<div class="list">${a.map(d=>{const g=d.gifts,pl=d.plans.find(p=>p.status==='active');return `<button class="li st" data-act="gv_dnOpen" data-id="${d.id}"><span class="avatar">${esc(initials(d.name))}</span><span class="grow"><div class="t-body-l">${esc(d.name)}</div><div class="t-body-m muted">${g.length?tt('lastGift',{d:fDay(g[0].date)})+' · '+tt('nGifts',{n:g.length}):tt('noGifts')}</div></span><span class="gv_amt"><span class="t-title-s num">${money(d.life)}</span>${pl?`<span class="tag ok">${ms('autorenew')}${money(pl.amt)}${tt('perMo')}</span>`:''}</span></button>`}).join('')||`<div class="empty">${tt('noMatch')}</div>`}</div>`}
function donorsView(){const m=mdata();
 if(!m.donors.length)return MH.emptyView('group',tt('noDonors'),tt('noDonorsSub'),B('filled','gv_record',tt('recordGift'),ms('add')));
 return `<div class="gv_bar"><label class="search" style="flex:1">${ms('search')}<input id="gv_dnQ" type="search" aria-label="${tt('dnSearch')}" placeholder="${tt('dnSearch')}" value="${esc(st.dn.q)}" autocomplete="off"></label>${B('filled desk-only','gv_record',tt('recordGift'),ms('add'))}</div>
 <div class="chips" style="margin:12px 0">${[['life','sLife'],['recent','sRecent'],['monthly','sMonthly']].map(([k,l])=>`<button class="chip st ${st.dn.sort===k?'on':''}" aria-pressed="${st.dn.sort===k}" data-act="gv_dnSort" data-v="${k}">${st.dn.sort===k?ms('check'):''}${tt(l)}</button>`).join('')}</div>
 <div id="gv_dnList">${donorRows()}</div>`}
function pledgesView(){const m=mdata(),open=m.pledges.filter(p=>p.status==='open');
 if(!m.pledges.length)return MH.emptyView('handshake',tt('noPledges'),tt('noPledgesSub'),B('filled','gv_plNew',tt('newPledge'),ms('add')));
 const tot=sum(open,p=>p.amt),paid=sum(open,p=>Math.min(p.paid,p.amt)),out=tot-paid;
 const a=m.pledges.filter(p=>st.pl==='all'||(st.pl==='open'?plOut(p)>0:st.pl==='done'?p.status==='open'&&plOut(p)===0:p.status==='cancelled')).sort((x,y)=>(plOut(y)>0)-(plOut(x)>0)||x.due-y.due);
 return `<div class="btn-row" style="margin-bottom:16px">${B('filled desk-only','gv_plNew',tt('newPledge'),ms('add'))}</div>
 <div class="card gv_plsum"><div class="gv_row"><span class="t-title-m">${tt('fulfilled')}</span><span class="t-title-m num">${frac(paid,tot)}</span></div>${bar(tot?paid/tot*100:0)}
  <div class="mini-stats"><div><b class="num">${tot?Math.round(paid/tot*100):0}%</b><span>${tt('collected')}</span></div><div><b class="num">${m0(out)}</b><span>${tt('outstanding')}</span></div><div><b class="num">${m.pledges.filter(overdue).length}</b><span>${tt('overdue')}</span></div></div></div>
 <div class="chips" style="margin:16px 0 12px">${[['open','outstanding'],['done','fulfilled'],['cancelled','cancelled'],['all','all']].map(([k,l])=>`<button class="chip st ${st.pl===k?'on':''}" aria-pressed="${st.pl===k}" data-act="gv_plF" data-v="${k}">${st.pl===k?ms('check'):''}${tt(l)}</button>`).join('')}</div>
 <div class="list">${a.map(p=>{const o=plOut(p);return `<button class="li st" data-act="gv_plOpen" data-id="${p.id}"><span class="avatar">${esc(initials(dName(p.did)))}</span><span class="grow"><div class="t-body-l">${esc(dName(p.did))}</div><div class="t-body-m muted">${esc(p.event||fundOf(p.fid).name)} · ${tt('due',{d:fDay(p.due)})}</div><div style="margin-top:6px;max-width:280px">${bar(Math.min(p.paid,p.amt)/p.amt*100,overdue(p)?'bad':'')}</div></span><span class="gv_amt"><span class="t-title-s num">${frac(Math.min(p.paid,p.amt),p.amt)}</span>${p.status==='cancelled'?`<span class="tag neutral">${tt('cancelled')}</span>`:o===0?`<span class="tag ok">${ms('check_circle')}${tt('paidFull')}</span>`:overdue(p)?`<span class="tag bad">${tt('overdue')}</span>`:`<span class="tag warn">${tt('left',{a:money(o)})}</span>`}</span></button>`}).join('')||`<div class="empty">${tt('noMatch')}</div>`}</div>`}

/* ---------- checkout (public donation intent) ---------- */
const coAmt=()=>co.custom!==''?num(co.custom):co.amt;
const coFee=()=>co.fees&&coAmt()>0?r2(coAmt()*0.03):0;
const coTotal=()=>r2((coAmt()||0)+coFee());
const coLabel=()=>`${tt('donate')} ${money(coTotal())}${co.freq==='monthly'?tt('perMo'):''}`;
function openCheckout(o={}){const act=activeFunds();if(!act.length){snack(tt('noFundsDonate'),'info');return}
 const f=act.find(x=>x.id===o.fund)||act.find(x=>x.featured)||act[0];
 co={fund:f.id,des:o.des||(f.zakatEligible?'zakat':'general'),freq:'once',amt:100,custom:o.custom!=null?String(o.custom):'',fees:true,anon:false,ded:false,dedT:'honor',dedN:'',name:'',email:(MH.user&&MH.user.email)||''};drawCo()}
function saveCo(){if(!co)return;[['gv_cFund','fund'],['gv_cOther','custom'],['gv_cName','name'],['gv_cEmail','email'],['gv_cDedN','dedN']].forEach(([i,k])=>{const v=val(i);if(v!==undefined)co[k]=k==='custom'?v.trim():v});
 if(co.des==='zakat'&&!fundOf(co.fund).zakatEligible)co.des='sadaqah'}
function drawCo(e={}){const f=fundOf(co.fund);
 openDlg(head(tt('donateTo'))+`<div class="dlg-body"><div class="form gv_f">
 <div class="phone-note gv_nc" style="margin:0">${ms('info')}<span class="t-body-m">${tt('ncNote')}</span></div>
 ${sel('gv_cFund',tt('fund'),fundOpts(co.fund))}
 <div><div class="t-title-s gv_mb">${tt('desQ')}</div>${seg('gv_coSet','des',co.des,DESIG.map(k=>[k,tt('d_'+k),k==='zakat'&&!f.zakatEligible]))}<div class="t-body-s muted" style="padding:6px 4px 0">${f.zakatEligible?tt('desHelpZ'):tt('desHelpNo')}</div></div>
 ${seg('gv_coSet','freq',co.freq,[['once',tt('once')],['monthly',tt('monthly')]])}
 <div><div class="t-title-s gv_mb">${tt('chooseAmt')}</div><div class="amounts">${[25,50,100,250].map(a=>`<button type="button" class="amt st num ${co.custom===''&&co.amt===a?'on':''}" aria-pressed="${co.custom===''&&co.amt===a}" data-act="gv_coAmt" data-v="${a}">$${a}</button>`).join('')}</div></div>
 ${inp('gv_cOther',tt('otherAmt'),co.custom,{attrs:'inputmode="decimal" placeholder="$"',err:e.amt&&tt('errAmtMax')})}
 ${swRow('gv_coTog','fees',co.fees,tt('coverFees'),`<span id="gv_cFeeTxt" class="num">${tt('coverFeesSub',{a:money(r2((coAmt()||0)*.03))})}</span>`)}
 ${swRow('gv_coTog','anon',co.anon,tt('anonQ'),tt('anonSub'))}
 ${swRow('gv_coTog','ded',co.ded,tt('dedQ'),tt('dedSub'))}
 ${co.ded?`${seg('gv_coSet','dedT',co.dedT,[['honor',tt('honor')],['memory',tt('memory')]])}${inp('gv_cDedN',tt('dedName'),co.dedN,{attrs:'maxlength="120"',err:e.ded&&tt('errDed')})}`:''}
 <div class="row2 gv_r2">${inp('gv_cName',tt('yourName'),co.name,{attrs:'autocomplete="name" maxlength="120"',err:e.name&&tt('errName'),help:co.anon?tt('nameOpt'):''})}${inp('gv_cEmail',tt('email'),co.email,{type:'email',attrs:'autocomplete="email" maxlength="200"',err:e.email&&tt('errEmail'),help:tt('emailHelp')})}</div>
 <div class="total-row"><span class="t-label-l">${tt('total')}</span><span class="t-title-l num" id="gv_cTotal">${money(coTotal())}${co.freq==='monthly'?tt('perMo'):''}</span></div>
 </div></div><div class="dlg-foot"><button class="btn filled lg has-icon st" data-act="gv_coPay" id="gv_cPay">${ms('favorite','fill')}<span>${coLabel()}</span></button></div>`)}
function coRefresh(){const a=$('#gv_cTotal');if(a)a.textContent=money(coTotal())+(co.freq==='monthly'?tt('perMo'):'');const b=$('#gv_cPay span:last-child');if(b)b.textContent=coLabel();const c=$('#gv_cFeeTxt');if(c)c.textContent=tt('coverFeesSub',{a:money(r2((coAmt()||0)*.03))});
 document.querySelectorAll('#dlg .amt').forEach(x=>{const on=co.custom===''&&+x.dataset.v===co.amt;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on)})}
function intentDlg(c){const f=fundOf(c.fund);
 openDlg(head(tt('saved'))+`<div class="dlg-body"><div class="success-ic">${ms('hourglass_top')}</div><h2 class="t-headline" style="text-align:center;margin:0">${tt('jazak')}</h2><p class="t-body-m muted" style="text-align:center;margin:4px 0 20px">${tt('intentSub')}</p>
 <div class="ticket"><div class="ticket-top"><div class="t-label-m muted">${esc(MH.org?MH.org.name:'')}</div><div class="t-display num" style="margin-top:4px">${money(c.total)}</div><div class="t-body-m muted">${c.freq==='monthly'?tt('monthly'):tt('once')}${c.fee?' · '+tt('feeIncl',{a:money(c.fee)}):''}</div><span class="tag warn" style="margin-top:8px">${ms('hourglass_top')}${tt('pending')} · ${tt('notConnected')}</span></div>
 <div class="ticket-cut"></div><div style="padding:8px 20px 16px">${kv(fIcon(f),tt('fund'),esc(f.name))}${kv('verified',tt('desig'),tt('d_'+c.des))}${c.ded&&c.dedN.trim()?kv('favorite',tt('dedication'),tt(c.dedT==='honor'?'inHonor':'inMemory',{n:esc(c.dedN.trim())})):''}${kv('person',tt('donor'),esc(c.name.trim()||tt('anon'))+(c.anon?` <span class="tag neutral">${tt('hidden')}</span>`:''))}${kv('event',tt('date'),fFull(now()))}</div></div>
 <p class="t-body-s muted" style="margin-top:16px">${tt('ncReceipt')}</p></div><div class="dlg-foot">${DONE()}</div>`)}

/* ---------- zakat calculator (client-side) ---------- */
const NISAB={gold:10900,silver:620};
const ZKF=[['cash','zkCash'],['gold','zkGold'],['inv','zkInv'],['biz','zkBiz'],['owed','zkOwed']];
const zkCalc=()=>{const a=sum(ZKF,([k])=>Math.max(0,num(zk[k])||0)),dbt=Math.max(0,num(zk.debt)||0),net=Math.max(0,a-dbt),n=NISAB[zk.basis];return{net,n,due:net>=n?r2(net*.025):0}};
function zkOut(){const c=zkCalc();
 return `<div class="total-row"><span class="t-label-l">${tt('zkNet')}</span><span class="t-title-m num">${money(c.net)}</span></div>
 <div class="gv_zkres ${c.due?'due':''}">${c.net===0?`<div class="t-body-m">${tt('zkEnter')}</div>`:c.due?`<div class="t-label-l">${tt('zkDue')}</div><div class="t-display num">${money(c.due)}</div><div class="t-body-s">${tt('zkRule',{n:money(c.n)})}</div>`:`<div class="t-title-m">${tt('zkNone')}</div><div class="t-body-s">${tt('zkBelow',{n:money(c.n)})}</div>`}</div>`}
function drawZk(){const zf=activeFunds().find(f=>f.zakatEligible);
 openDlg(head(tt('zkTitle'))+`<div class="dlg-body"><div class="form gv_f">
 <p class="t-body-m muted" style="margin:0">${tt('zkIntro')}</p>
 <div><div class="t-title-s gv_mb">${tt('zkBasis')}</div>${seg('gv_zkBasis','basis',zk.basis,[['gold',tt('zkGoldB')],['silver',tt('zkSilverB')]])}<div class="t-body-s muted" style="padding:6px 4px 0">${tt('zkNisab',{n:money(NISAB[zk.basis])})}</div></div>
 ${ZKF.map(([k,l])=>inp('gv_zk_'+k,tt(l),zk[k],{attrs:'inputmode="decimal" placeholder="$0"'})).join('')}
 ${inp('gv_zk_debt',tt('zkDebt'),zk.debt,{attrs:'inputmode="decimal" placeholder="$0"',help:tt('zkDebtHelp')})}
 <div id="gv_zkOut" aria-live="polite">${zkOut()}</div>${zf?'':`<p class="t-body-s muted">${tt('zkNoFund')}</p>`}</div></div>
 <div class="dlg-foot">${B('text','closeDlg',tt('close'))}${B('filled','gv_zkGive',tt('zkPay'),ms('volunteer_activism'),zf?' id="gv_zkBtn"':' id="gv_zkBtn" disabled')}</div>`)}

/* ---------- staff dialogs ---------- */
const today=()=>iso(now());
function drawRecord(e={},v){v=v||{name:'',fund:(activeFunds()[0]||{}).id||'',amt:'',m:'cash',chk:'',date:today(),des:'general'};st._rec=v;
 const funds=activeFunds();if(!funds.length){snack(tt('noFundsDonate'),'info');return}
 openDlg(head(tt('recordGift'))+`<div class="dlg-body"><div class="form gv_f">
 <p class="t-body-m muted" style="margin:0">${tt('recIntro')}</p>
 <div class="row2 gv_r2">${inp('gv_gAmt',tt('amount'),v.amt,{attrs:'inputmode="decimal" placeholder="$" data-autofocus',err:e.amt&&tt('errAmt')})}${sel('gv_gM',tt('method'),['cash','check','box','bank','card'].map(x=>opt(x,tt('m_'+x),v.m)).join(''))}</div>
 ${v.m==='check'?inp('gv_gChk',tt('chkNo'),v.chk,{attrs:'inputmode="numeric" maxlength="40"',err:e.chk&&tt('errChk')}):''}
 ${v.m==='box'?`<div class="phone-note" style="margin:0">${ms('inventory_2')}<span class="t-body-m">${tt('boxNote')}</span></div>`:inp('gv_gName',tt('donorOpt'),v.name,{attrs:'list="gv_dl" autocomplete="off" maxlength="120"',help:tt('donorHelp')})+donorList()}
 <div class="row2 gv_r2">${sel('gv_gFund',tt('fund'),fundOpts(v.fund,funds))}${sel('gv_gDes',tt('desig'),DESIG.map(k=>opt(k,tt('d_'+k),v.des)).join(''),e.des&&tt('errDesZ'))}</div>
 ${inp('gv_gDate',tt('date'),v.date,{type:'date',attrs:`max="${today()}"`,err:e.date&&tt('errDate')})}
 </div></div><div class="dlg-foot">${CANCEL()}${B('filled','gv_recSave',tt('saveGift'))}</div>`)}
const grab=(o,map)=>{map.forEach(([i,k])=>{const x=val(i);if(x!==undefined)o[k]=x});return o};
const grabRecord=()=>grab(st._rec,[['gv_gAmt','amt'],['gv_gM','m'],['gv_gChk','chk'],['gv_gName','name'],['gv_gFund','fund'],['gv_gDes','des'],['gv_gDate','date']]);
function txDlg(id){const m=mdata(),g=m.gifts.find(y=>y.id===id);if(!g)return;const f=fundOf(g.fid),d=g.did&&m.byD[g.did];
 const pendNote=g.status==='pending'?`<div class="phone-note" style="margin:0 0 8px">${ms('info')}<span class="t-body-m">${tt('pendingStaff')}</span></div>`:'';
 openDlg(head(tt('gift'))+`<div class="dlg-body">${pendNote}<div style="text-align:center;padding:8px 0 12px"><div class="t-display num ${g.status==='void'?'gv_strike':''}">${money(g.amt)}</div><div class="t-body-m muted">${g.frequency==='monthly'?tt('monthly'):tt('once')} · ${tt('m_'+g.method)}</div><div style="margin-top:6px">${stTag(g)}</div></div>
 ${kv('person',tt('donor'),d?`<button class="btn text st gv_link" data-act="gv_dnOpen" data-id="${d.id}">${esc(d.name)}</button>`:esc(g.donorName||tt('anon')))}${g.donorEmail&&!d?kv('mail',tt('email'),esc(g.donorEmail)):''}${g.anonymous?kv('visibility_off',tt('anonQ'),tt('hidden')):''}
 ${kv(fIcon(f),tt('fund'),esc(f.name))}${kv('verified',tt('desig'),tt('d_'+g.designation))}${dedTxt(g)?kv('favorite',tt('dedication'),dedTxt(g)):''}${g.checkNumber?kv('tag',tt('chkNo'),esc(g.checkNumber)):''}${g.fee?kv('percent',tt('feesCovered'),money(g.fee)):''}${kv('event',tt('date'),fFull(g.date))}${kv('receipt',tt('receiptNo'),`<span class="num">${esc(g.id.slice(0,8).toUpperCase())}</span>`)}</div>
 <div class="dlg-foot">${canM()&&g.status!=='void'?B('text','gv_void',tt('void'),ms('block'),` data-id="${g.id}"`):''}${canM()&&g.status==='pending'?B('filled','gv_confirm',tt('confirm'),ms('check'),` data-id="${g.id}"`):DONE()}</div>`)}
function confirmDlg(id,e={}){const m=mdata(),g=m.gifts.find(y=>y.id===id);const match=findDonor(g.donorName,g.donorEmail);
 openDlg(head(tt('confirm'),'arrow_back','gv_txOpen',{id})+`<div class="dlg-body"><div class="form gv_f"><p class="t-body-m muted" style="margin:0">${tt('confirmSub')}</p>
 ${sel('gv_cfDonor',tt('donor'),(g.donorName||g.donorEmail?opt('__new',tt('newDonorFrom',{n:g.donorName||g.donorEmail}),match?'':'__new'):'')+m.donors.map(d=>opt(d.id,d.name+(d.email?' · '+d.email:''),match?match.id:'')).join(''),e.donor&&tt('errDonorPick'))}
 ${sel('gv_cfM',tt('method'),['card','cash','check','bank'].map(x=>opt(x,tt('m_'+x),g.method)).join(''))}</div></div>
 <div class="dlg-foot">${CANCEL()}${B('filled','gv_confirmSave',tt('confirm'),'',` data-id="${g.id}"`)}</div>`)}
function donorDlg(id){const m=mdata(),d=m.byD[id];if(!d)return;const y=now().getFullYear(),ty=sum(d.gifts.filter(g=>g.date.getFullYear()===y),g=>g.amt),pl=m.pledges.filter(p=>p.did===id);
 const plans=d.plans.map(p=>`<div class="li"><span class="lead sq ${p.status==='active'?'pri':'lo'}">${ms('autorenew')}</span><span class="grow"><div class="t-body-l num">${tt('planLine',{a:money(p.amt),f:esc(fundOf(p.fid).name)})}</div><div class="t-body-m muted">${tt('d_'+p.designation)} · ${tt('dayN',{n:p.dayOfMonth})} · ${tt('ps_'+p.status)}</div></span>${canE()&&p.status!=='cancelled'?`<span class="btn-row">${p.status==='active'?B('tonal','gv_planPay',tt('recMonth'),'',` data-id="${p.id}"`)+B('text','gv_planSet',tt('pause'),'',` data-id="${p.id}" data-v="paused"`):B('text','gv_planSet',tt('resume'),'',` data-id="${p.id}" data-v="active"`)}${B('text','gv_planSet',tt('cancelPlan'),'',` data-id="${p.id}" data-v="cancelled"`)}</span>`:''}</div>`).join('');
 openDlg(head(esc(d.name))+`<div class="dlg-body"><div class="gv_prof"><span class="avatar gv_av">${esc(initials(d.name))}</span><div style="min-width:0"><div class="t-title-l">${esc(d.name)}</div><div class="t-body-m muted">${tt('since',{y:new Date(d.createdAt).getFullYear()})}</div></div></div>
 <div class="mini-stats"><div><b class="num">${m0(d.life)}</b><span>${tt('lifetime')}</span></div><div><b class="num">${m0(ty)}</b><span>${tt('thisYear')}</span></div><div><b class="num">${d.gifts.length}</b><span>${tt('giftsL')}</span></div></div>
 ${kv('mail',tt('email'),d.email?esc(d.email):`<span class="muted">${tt('noEmail')}</span>`)}${d.phone?kv('call',tt('phone'),`<span class="num">${esc(d.phone)}</span>`):''}${d.notes?kv('notes',tt('notes'),esc(d.notes)):''}
 <div class="section-h" style="margin:16px 0 8px"><h3 class="t-title-s" style="margin:0">${tt('plans')}</h3>${canE()?B('text','gv_planNew',tt('newPlan'),ms('add'),` data-id="${d.id}"`):''}</div>${plans?`<div class="list">${plans}</div>`:`<p class="t-body-m muted" style="margin:0">${tt('noPlans')}</p>`}
 ${pl.length?`<h3 class="t-title-s" style="margin:16px 0 8px">${tt('tPledges')}</h3><div class="list">${pl.map(p=>listItem({icon:'handshake',tone:plOut(p)?'md':'pri',title:p.event||fundOf(p.fid).name,sub:frac(Math.min(p.paid,p.amt),p.amt),tag:p.status==='cancelled'?{tone:'neutral',label:tt('cancelled')}:plOut(p)?{tone:overdue(p)?'bad':'warn',label:tt('left',{a:money(plOut(p))})}:{tone:'ok',label:tt('paidFull')},act:'gv_plOpen',data:{id:p.id}})).join('')}</div>`:''}
 <h3 class="t-title-s" style="margin:16px 0 8px">${tt('history')}</h3>
 <div class="list">${d.gifts.slice(0,12).map(g=>`<button class="li st" data-act="gv_txOpen" data-id="${g.id}"><span class="datebox"><b class="num">${g.date.getDate()}</b><small>${fMon(g.date)} ${String(g.date.getFullYear()).slice(2)}</small></span><span class="grow"><div class="t-body-l">${esc(fundOf(g.fid).name)}</div><div class="t-body-m muted">${tt('d_'+g.designation)} · ${tt('m_'+g.method)}</div></span><span class="t-title-s num">${money(g.amt)}</span></button>`).join('')||`<div class="empty">${tt('noGifts')}</div>`}</div>
 ${d.gifts.length>12?`<p class="t-body-s muted" style="text-align:center">${tt('andMore',{n:d.gifts.length-12})}</p>`:''}</div>
 <div class="dlg-foot">${canE()?B('text','gv_dnEdit',tt('edit'),ms('edit'),` data-id="${d.id}"`)+B('tonal','gv_record',tt('recordGift'),ms('add'),` data-name="${esc(d.name)}"`):DONE()}</div>`)}
function drawDonorEdit(id,e={},v){const d=mdata().byD[id];v=v||{name:d.name,email:d.email||'',phone:d.phone||'',notes:d.notes||''};st._dn={id,...v};
 openDlg(head(tt('editDonor'),'arrow_back','gv_dnOpen',{id})+`<div class="dlg-body"><div class="form gv_f">
 ${inp('gv_eName',tt('donorName'),v.name,{attrs:'maxlength="120" data-autofocus',err:e.name&&tt('errName')})}
 ${inp('gv_eEmail',tt('email'),v.email,{type:'email',attrs:'maxlength="200"',err:e.email&&tt('errEmail')})}
 ${inp('gv_ePhone',tt('phone'),v.phone,{type:'tel',attrs:'maxlength="40"'})}
 <label class="tf"><textarea id="gv_eNotes" maxlength="1000">${esc(v.notes)}</textarea><span class="lbl">${tt('notes')}</span></label>
 </div></div><div class="dlg-foot">${CANCEL()}${B('filled','gv_dnSave',tt('save'))}</div>`)}
function drawPlan(did,e={},v){const funds=activeFunds();v=v||{fund:(funds[0]||{}).id,amt:'',des:'general',day:'1'};st._plan={did,...v};
 openDlg(head(tt('newPlan'),'arrow_back','gv_dnOpen',{id:did})+`<div class="dlg-body"><div class="form gv_f">
 <div class="phone-note" style="margin:0">${ms('info')}<span class="t-body-m">${tt('planNote')}</span></div>
 <div class="row2 gv_r2">${inp('gv_pnAmt',tt('amountMo'),v.amt,{attrs:'inputmode="decimal" placeholder="$" data-autofocus',err:e.amt&&tt('errAmt')})}${inp('gv_pnDay',tt('dayOfMonth'),v.day,{type:'number',attrs:'min="1" max="28"',err:e.day&&tt('errDay')})}</div>
 <div class="row2 gv_r2">${sel('gv_pnFund',tt('fund'),fundOpts(v.fund,funds))}${sel('gv_pnDes',tt('desig'),DESIG.map(k=>opt(k,tt('d_'+k),v.des)).join(''),e.des&&tt('errDesZ'))}</div>
 </div></div><div class="dlg-foot">${CANCEL()}${B('filled','gv_planSave',tt('save'))}</div>`)}
function payDlg(kind,id,e={},v){const m=mdata(),x=(kind==='plan'?m.plans:m.pledges).find(y=>y.id===id);if(!x)return;
 v=v||{amt:kind==='plan'?String(x.amt):'',m:'cash',chk:'',date:today()};st._pay={kind,id,...v};const o=kind==='pledge'?plOut(x):null;
 openDlg(head(kind==='plan'?tt('recMonth'):tt('recPay'),'arrow_back',kind==='plan'?'gv_dnOpen':'gv_plOpen',{id:kind==='plan'?x.did:x.id})+`<div class="dlg-body"><div class="form gv_f">
 <p class="t-body-m muted" style="margin:0">${esc(dName(x.did))} · ${esc(fundOf(x.fid).name)}</p>
 <div class="row2 gv_r2">${inp('gv_yAmt',tt('amount'),v.amt,{attrs:'inputmode="decimal" placeholder="$" data-autofocus',err:e.amt&&(o!=null?tt('errPay',{a:money(o)}):tt('errAmt')),help:o!=null?tt('payHelp',{a:money(o)}):''})}${sel('gv_yM',tt('method'),['cash','check','card','bank'].map(k=>opt(k,tt('m_'+k),v.m)).join(''))}</div>
 ${v.m==='check'?inp('gv_yChk',tt('chkNo'),v.chk,{attrs:'maxlength="40"',err:e.chk&&tt('errChk')}):''}
 ${inp('gv_yDate',tt('date'),v.date,{type:'date',attrs:`max="${today()}"`,err:e.date&&tt('errDate')})}
 </div></div><div class="dlg-foot">${CANCEL()}${B('filled','gv_paySave',tt('save'))}</div>`)}
function plDlg(id){const m=mdata(),p=m.pledges.find(x=>x.id===id);if(!p)return;const o=plOut(p);
 openDlg(head(tt('pledge'))+`<div class="dlg-body"><div class="gv_prof"><span class="avatar gv_av">${esc(initials(dName(p.did)))}</span><div style="min-width:0"><div class="t-title-l">${esc(dName(p.did))}</div><div class="t-body-m muted">${esc(p.event||'')}</div></div></div>
 <div class="card" style="margin:12px 0"><div class="gv_row"><span class="t-title-m num">${frac(Math.min(p.paid,p.amt),p.amt)}</span>${p.status==='cancelled'?`<span class="tag neutral">${tt('cancelled')}</span>`:o?`<span class="tag ${overdue(p)?'bad':'warn'}">${overdue(p)?tt('overdue'):tt('left',{a:money(o)})}</span>`:`<span class="tag ok">${tt('paidFull')}</span>`}</div>${bar(Math.min(p.paid,p.amt)/p.amt*100,overdue(p)?'bad':'')}</div>
 ${kv(fIcon(fundOf(p.fid)),tt('fund'),esc(fundOf(p.fid).name))}${kv('event',tt('dueDate'),fFull(p.due))}${kv('notifications',tt('lastRem'),p.lastRemindedAt?fDay(new Date(p.lastRemindedAt)):tt('never'))}</div>
 <div class="dlg-foot">${p.status==='open'&&canM()?B('text','gv_plCancel',tt('cancelPledge'),'',` data-id="${p.id}"`):''}${o?B('text','gv_remind',tt('remind'),ms('notifications'),` data-id="${p.id}"`)+B('filled','gv_plPay',tt('recPay'),'',` data-id="${p.id}"`):DONE()}</div>`)}
function drawPlNew(e={},v){const funds=activeFunds();v=v||{name:'',ev:'',fund:(funds[0]||{}).id,amt:'',due:iso(new Date(now().getFullYear(),11,31))};st._pl=v;
 if(!funds.length){snack(tt('noFundsDonate'),'info');return}
 openDlg(head(tt('newPledge'))+`<div class="dlg-body"><div class="form gv_f">
 ${inp('gv_nName',tt('donorName'),v.name,{attrs:'list="gv_dl" autocomplete="off" maxlength="120" data-autofocus',err:e.name&&tt('errName'),help:tt('donorHelp2')})}${donorList()}
 ${inp('gv_nEv',tt('pledgeEv'),v.ev,{attrs:'maxlength="120"',help:tt('pledgeEvHelp')})}
 <div class="row2 gv_r2">${inp('gv_nAmt',tt('amount'),v.amt,{attrs:'inputmode="decimal" placeholder="$"',err:e.amt&&tt('errAmt')})}${inp('gv_nDue',tt('dueDate'),v.due,{type:'date',err:e.due&&tt('errDue')})}</div>
 ${sel('gv_nFund',tt('fund'),fundOpts(v.fund,funds))}
 </div></div><div class="dlg-foot">${CANCEL()}${B('filled','gv_plSave',tt('savePledge'))}</div>`)}
function drawCamp(e={},v){v=v||{id:'',name:'',goal:'',ends:'',story:'',zk:false,feat:false};st._cp=v;
 openDlg(head(v.id?tt('editCamp'):tt('newCamp'))+`<div class="dlg-body"><div class="form gv_f">
 ${inp('gv_kName',tt('campName'),v.name,{attrs:'maxlength="120" data-autofocus',err:e.name&&tt('errCampName'),help:tt('campNameHelp')})}
 <div class="row2 gv_r2">${inp('gv_kGoal',tt('goal'),v.goal,{attrs:'inputmode="decimal" placeholder="$"',err:e.goal&&tt('errGoal')})}${inp('gv_kEnds',tt('endDate'),v.ends,{type:'date',help:tt('optional'),err:e.ends&&tt('errEnds')})}</div>
 <label class="tf"><textarea id="gv_kStory" maxlength="4000">${esc(v.story)}</textarea><span class="lbl">${tt('story')}</span><span class="help">${tt('storyHelp')}</span></label>
 ${swRow('gv_cpTog','zk',v.zk,tt('zakatOk'),tt('zkElig'))}
 ${swRow('gv_cpTog','feat',v.feat,tt('featuredQ'),tt('featuredSub'))}
 </div></div><div class="dlg-foot">${CANCEL()}${B('filled','gv_campSave',v.id?tt('save'):tt('publish'))}</div>`)}
const grabCamp=()=>grab(st._cp,[['gv_kName','name'],['gv_kGoal','goal'],['gv_kEnds','ends'],['gv_kStory','story']]);
function yeRows(y){const m=mdata();return m.donors.map(d=>[d,d.gifts.filter(g=>g.date.getFullYear()===y)]).filter(r=>r[1].length).map(([d,g])=>[d,g,sum(g,x=>x.amt)]).sort((a,b)=>b[2]-a[2])}
function yearEndDlg(){const y=st.ye||now().getFullYear(),rows=yeRows(y),noMail=rows.filter(r=>!r[0].email).length,tot=sum(rows,r=>r[2]);
 openDlg(head(tt('yearEnd'))+`<div class="dlg-body"><p class="t-body-m muted" style="margin:0 0 12px">${tt('yeIntro',{y})}</p>
 ${seg('gv_yeYear','y',String(y),[[String(now().getFullYear()-1),String(now().getFullYear()-1)],[String(now().getFullYear()),String(now().getFullYear())]])}
 <div class="mini-stats"><div><b class="num">${rows.length}</b><span>${tt('yeDonors')}</span></div><div><b class="num">${m0(tot)}</b><span>${tt('yeTotal')}</span></div><div><b class="num">${noMail}</b><span>${tt('yeNoEmail')}</span></div></div>
 ${rows.length?`<div class="list">${rows.map(([d,g,s])=>`<button class="li st" data-act="gv_stmt" data-id="${d.id}" data-y="${y}"><span class="avatar">${esc(initials(d.name))}</span><span class="grow"><div class="t-body-l">${esc(d.name)}</div><div class="t-body-m muted">${d.email?esc(d.email):tt('noEmail')} · ${tt('nGifts',{n:g.length})}</div></span><span class="t-title-s num">${money(s)}</span></button>`).join('')}</div>`:`<div class="empty">${tt('yeNone',{y})}</div>`}
 <p class="t-body-s muted" style="margin-top:12px">${tt('yeNc')}</p></div>
 <div class="dlg-foot">${CANCEL()}${B('filled','gv_yeSave',tt('yeGenerate'),ms('receipt_long'),` data-y="${y}" data-n="${rows.length}" data-c="${cents(tot)}"${rows.length?'':' disabled'}`)}</div>`)}
function stmtDlg(id,y){const d=mdata().byD[id],g=d.gifts.filter(x=>x.date.getFullYear()===y);
 openDlg(head(tt('statement'),'arrow_back','gv_yearEnd')+`<div class="dlg-body"><div class="ticket gv_stmt"><div style="padding:16px 20px"><div class="t-title-m">${esc(MH.org?MH.org.name:'')}</div><div class="t-body-s muted">${tt('yeStmt',{y})}</div>
 <div class="divider"></div><div class="t-body-l">${esc(d.name)}</div>${d.email?`<div class="t-body-s muted">${esc(d.email)}</div>`:''}
 ${g.slice().sort((a,b)=>a.date-b.date).map(x=>`<div class="gv_row" style="margin-top:6px"><span class="t-body-m">${fDay(x.date)} · ${esc(fundOf(x.fid).name)} · ${tt('d_'+x.designation)}</span><span class="t-body-m num">${money(x.amt)}</span></div>`).join('')}
 <div class="divider"></div>${DESIG.map(k=>{const v=sum(g.filter(x=>x.designation===k),x=>x.amt);return v?`<div class="gv_row"><span class="t-body-m">${tt('d_'+k)}</span><span class="t-body-m num">${money(v)}</span></div>`:''}).join('')}
 <div class="gv_row" style="margin-top:8px"><span class="t-label-l">${tt('total')}</span><span class="t-title-m num">${money(sum(g,x=>x.amt))}</span></div><div class="divider"></div><div class="t-body-s muted">${tt('yeLegal')}</div></div></div></div>
 <div class="dlg-foot">${B('text','gv_yearEnd',tt('back'))}${B('filled','gv_print',tt('print'),ms('print'))}</div>`)}

const ask=(title,body,act,id,back)=>openDlg(head(title,'arrow_back',back,{id})+`<div class="dlg-body"><p class="t-body-l" style="margin:0">${body}</p></div><div class="dlg-foot">${B('text',back,tt('back'),'',` data-id="${id}"`)}${B('filled',act,title,'',` data-id="${id}"`)}</div>`);

/* ---------- register ---------- */
register({
 key:'giving',icon:'volunteer_activism',core:true,order:20,seed:'GvSeedDemo',
 i18n:{en:{mod_giving:'Giving',mod_giving_d:'Campaigns, donations, donors, pledges and zakat',
  gv_give:'Give',gv_manage:'Manage',gv_donate:'Donate',gv_donateNow:'Donate now',gv_donateTo:'Make a donation',gv_featured:'Featured campaign',gv_learnMore:'Learn more',gv_campaigns:'Campaigns and funds',gv_campaign:'Campaign',
  gv_raisedOf:'{a} raised of {b}',gv_ofGoal:'raised of {b} goal',gv_donorsN:'{n} donors',gv_daysLeft:'{n} days left',gv_zakatOk:'Zakat eligible',gv_funded:'funded',gv_donors:'donors',gv_daysToGo:'days to go',gv_ongoing:'ongoing',gv_share:'Share',gv_shareCamp:'Share campaign',gv_story:'Story',gv_wall:'Recent donors',gv_beFirst:'Be the first to give to this campaign.',
  gv_anon:'Anonymous',gv_hidden:'Hidden',gv_monthly:'Monthly',gv_once:'One time',gv_perMo:'/mo',gv_today:'Today',gv_yday:'Yesterday',gv_daysAgo:'{n} days ago',gv_inHonor:'In honor of {n}',gv_inMemory:'In memory of {n}',
  gv_zkTitle:'Zakat calculator',gv_zkPromo:'Work out your zakat in a minute, then pay it.',gv_zkOpen:'Calculate',gv_ramTitle:'Ramadan daily giving',gv_ramPromo:'Give a little every night of Ramadan, automatically.',gv_ramJoined:'{n} people signed up',gv_ramOpen:'Set up',
  gv_ttgTitle:'Text to give',gv_ttgSub:'Text a keyword and amount to {no}, like "BUILD 50".',gv_ttgLine:'Text {kw} and an amount to {no} to give from your phone.',
  gv_tOverview:'Overview',gv_tTx:'Transactions',gv_tDonors:'Donors',gv_tPledges:'Pledges',gv_recordGift:'Record gift',gv_yearEnd:'Year-end receipts',gv_newCamp:'New campaign',
  gv_thisMonth:'This month',gv_ytd:'This year',gv_allTime:'All time',gv_mrr:'Monthly, {n} donors',gv_avgGift:'Average gift',gv_byMonth:'Giving by month, {y}',gv_byFund:'By fund',gv_byDes:'By type of giving',gv_zakatSep:'Zakat is tracked separately and spent only on eligible recipients.',
  gv_d_zakat:'Zakat',gv_d_sadaqah:'Sadaqah',gv_d_general:'General',gv_allDes:'All types',gv_fund:'Fund',gv_allFunds:'All funds',gv_method:'Method',gv_allMethods:'All methods',gv_period:'Period',
  gv_m_card:'Card',gv_m_bank:'Bank transfer',gv_m_text:'Text to give',gv_m_cash:'Cash',gv_m_check:'Check',gv_m_box:'Donation box',
  gv_txSearch:'Search by donor, fund or amount',gv_nGifts:'{n} gifts',gv_noMatch:'Nothing matches these filters.',gv_showMore:'Show {n} more',
  gv_dnSearch:'Search donors by name or email',gv_sLife:'Top lifetime',gv_sRecent:'Recent',gv_sMonthly:'Monthly donors',gv_lastGift:'Last gift {d}',gv_noGifts:'No gifts yet',
  gv_newPledge:'New pledge',gv_remindAll:'Remind all outstanding',gv_fulfilled:'Fulfilled',gv_collected:'collected',gv_outstanding:'Outstanding',gv_overdue:'Overdue',gv_all:'All',gv_due:'Due {d}',gv_paidFull:'Paid in full',gv_left:'{a} left',
  gv_desQ:'Type of giving',gv_desHelpZ:'This fund accepts zakat.',gv_desHelpNo:'Zakat can only go to zakat-eligible funds.',gv_chooseAmt:'Choose an amount',gv_otherAmt:'Other amount',
  gv_coverFees:'Cover processing fees',gv_coverFeesSub:'Add {a} so the masjid gets your full gift',gv_anonQ:'Give anonymously',gv_anonSub:'Hidden from the donor wall',gv_dedQ:'Dedicate this gift',gv_dedSub:'In honor or in memory of someone',gv_honor:'In honor of',gv_memory:'In memory of',gv_dedName:'Their name',
  gv_yourName:'Your name',gv_nameOpt:'Optional when anonymous',gv_email:'Email',gv_emailHelp:'For your receipt',gv_total:'Total',gv_demoPay:'Demo only. No card is charged.',
  gv_errAmt:'Enter an amount greater than zero.',gv_errName:'Enter a name.',gv_errEmail:'Enter a valid email, like name@example.com.',gv_errDed:'Enter their name.',
  gv_receipt:'Receipt',gv_jazak:'JazakAllahu khayran',gv_thanksSub:'May Allah accept it from you. Receipt sent to {e}.',gv_org:'Masjid Al-Huda',gv_monthlyFrom:'Monthly, starting {d}',gv_feeIncl:'includes {a} fees',gv_desig:'Type of giving',gv_dedication:'Dedication',gv_donor:'Donor',gv_date:'Date',gv_receiptNo:'Reference',
  gv_taxNote:'No goods or services were provided in exchange for this gift.',gv_done:'Done',gv_close:'Close',gv_cancel:'Cancel',
  gv_zkIntro:'Enter what you owned on your zakat date. Leave empty what does not apply.',gv_zkBasis:'Nisab based on',gv_zkGoldB:'Gold (85 g)',gv_zkSilverB:'Silver (595 g)',gv_zkNisab:'Nisab: {n} (sample value)',
  gv_zkCash:'Cash and bank balances',gv_zkGold:'Gold and silver you own',gv_zkInv:'Stocks and investments',gv_zkBiz:'Business stock and goods for sale',gv_zkOwed:'Money others owe you',gv_zkDebt:'Debts you must pay now',gv_zkDebtHelp:'Bills due soon, not your full mortgage',
  gv_zkNet:'Zakatable wealth',gv_zkEnter:'Enter your assets to see your zakat.',gv_zkDue:'Your zakat',gv_zkRule:'2.5% of wealth above the nisab of {n}',gv_zkNone:'No zakat is due',gv_zkBelow:'Below the nisab of {n}.',gv_zkPay:'Pay zakat',
  gv_recIntro:'For cash, checks and the donation box.',gv_amount:'Amount',gv_chkNo:'Check number',gv_errChk:'Enter the number printed on the check.',gv_boxNote:'Box gifts are recorded without a donor.',gv_donorOpt:'Donor name (optional)',gv_donorHelp:'Pick a known donor or leave empty.',
  gv_errDesZ:'This fund does not accept zakat.',gv_errDate:'Pick today or an earlier date.',gv_saveGift:'Save gift',gv_giftSaved:'Gift of {a} recorded',
  gv_gift:'Gift',gv_feesCovered:'Fees covered',gv_resend:'Resend receipt',gv_resent:'Receipt sent to {e}',gv_since:'Donor since {y}',gv_planLine:'{a}/mo to {f}',gv_lifetime:'lifetime',gv_thisYear:'this year',gv_giftsL:'gifts',gv_noEmail:'No email on file',gv_phone:'Phone',gv_history:'Gift history',gv_andMore:'and {n} earlier gifts',
  gv_pledge:'Pledge',gv_dueDate:'Due date',gv_lastRem:'Last reminder',gv_never:'Never',gv_recPay:'Record payment',gv_payHelp:'Up to {a}',gv_errPay:'Enter an amount up to {a}.',gv_remind:'Record reminder',gv_reminded:'Reminder sent to {n}',gv_remindedN:'{n} reminders sent',gv_paySaved:'Payment of {a} recorded',
  gv_donorName:'Donor name',gv_pledgeEv:'Event or drive',gv_pledgeEvHelp:'For example, Annual fundraising dinner',gv_errDue:'Pick today or a later date.',gv_savePledge:'Save pledge',gv_pledgeSaved:'Pledge saved',
  gv_campName:'Campaign name',gv_campNameHelp:'Short and clear, like "Winter coat drive"',gv_errCampName:'Enter a campaign name.',gv_goal:'Goal',gv_errGoal:'Enter a goal of $1 or more.',gv_endDate:'End date',gv_optional:'Optional',gv_errEnds:'Pick a date after today.',gv_storyHelp:'Why it matters and what the money does',gv_zkElig:'Only if the zakat committee approved it',gv_publish:'Publish',gv_campSaved:'Campaign published',
  gv_ramIntro:'Given automatically each night after Maghrib.',gv_ramNightly:'Each night',gv_ram30:'All 30 nights',gv_ram10:'Last 10 nights',gv_ramDbl:'Double on the last 10 nights',gv_ramDblSub:'For the nights of Laylat al-Qadr',gv_ramTotal:'Ramadan total',gv_ramNote:'Starts around Feb 8, 2027 (sample date). Cancel any time.',gv_ramJoin:'Sign up',gv_ramSaved:'Signed up for Ramadan daily giving',
  gv_copy:'Copy link',gv_copied:'Link copied',gv_shareTip:'Print the QR code for the entrance or the Jumuah slide.',
  gv_yeIntro:'One statement per donor of all gifts received in {y}, for their taxes.',gv_yeDonors:'donors',gv_yeTotal:'total given',gv_yeNoEmail:'no email',gv_yePreview:'Preview',gv_taxId:'Tax ID 00-0000000 (sample)',gv_yeStmt:'Giving statement, January 1 to December 31, {y}',gv_yeLegal:'No goods or services were provided for these gifts.',gv_yePrint:'{n} donors have no email. Print and mail theirs.',gv_yeSend:'Email {n} statements',gv_yeSent:'{n} statements queued to send (demo)',
  gv_sumLine:'{a} this month · {n} campaigns',gv_raisedMonth:'Raised this month',gv_plOut:'Pledges outstanding',gv_plOverdue:'Overdue pledge: {n}',gv_yeDue:'Year-end giving statements due',gv_plDue:'Dinner pledge payments due',gv_searchFund:'Campaign',gv_searchDonor:'Donor · {a} lifetime',gv_noFunds:'No campaigns yet',gv_noFundsSub:'Create your first campaign or fund so people can start giving.',gv_noFundsView:'This masjid has not opened any campaigns yet.',gv_noFundsDonate:'There are no open campaigns to give to yet.',gv_noGiftsYet:'No gifts recorded yet',gv_noGiftsSub:'Record a cash, check or donation-box gift. Online donations appear here too.',gv_noGiftsView:'Gifts will appear here once the masjid records them.',gv_noDonors:'No donors yet',gv_noDonorsSub:'A donor is added when you record a gift with a name.',gv_noPledges:'No pledges yet',gv_noPledgesSub:'Record promises made at a fundraising dinner or drive, then track payments.',gv_pending:'Pending',gv_notConnected:'Payment not connected',gv_ncNote:'Card payments are not connected yet. Your donation is saved as pending and nothing is charged. The masjid will contact you to complete it.',gv_intentSaved:'Donation saved as pending',gv_saved:'Donation saved',gv_intentSub:'Your donation is saved. Card payments are not connected yet, so nothing was charged.',gv_ncReceipt:'This is not a tax receipt. A receipt is issued once the masjid receives the money. Email sending is not connected yet.',gv_pendingN:'{n} online donations awaiting payment',gv_pendingSub:'{a} pledged online. Card payments are not connected yet.',gv_pendingStaff:'Saved online. Card payments are not connected, so this money has not arrived. Mark it as received only when it does.',gv_confirm:'Mark as received',gv_confirmSub:'Use this when the money actually arrives, for example as cash or a check. Choose the donor record to link it to.',gv_confirmed:'Gift marked as received',gv_newDonorFrom:'New donor: {n}',gv_errDonorPick:'Pick a donor.',gv_void:'Void',gv_voided:'Gift voided',gv_voidQ:'Void this gift? It stays in the change log but no longer counts in any total.',gv_voidTag:'Void',gv_status:'Status',gv_allStatus:'All',gv_completed:'Received',gv_edit:'Edit',gv_editCamp:'Edit campaign',gv_campUpdated:'Campaign updated',gv_closeCamp:'Close campaign',gv_reopen:'Reopen campaign',gv_closed:'Closed',gv_closedNote:'This campaign is closed and no longer takes donations.',gv_campClosed:'Campaign closed',gv_campOpened:'Campaign reopened',gv_featuredQ:'Feature this campaign',gv_featuredSub:'Shown first on the Give page and Home',gv_editDonor:'Edit donor',gv_donorSaved:'Donor saved',gv_notes:'Notes',gv_plans:'Monthly plans',gv_noPlans:'No monthly plan.',gv_newPlan:'Monthly plan',gv_planSaved:'Monthly plan saved',gv_dayOfMonth:'Day of month',gv_errDay:'Pick a day from 1 to 28.',gv_planNote:'Card payments are not connected yet. Record each month\'s payment when it arrives.',gv_amountMo:'Amount per month',gv_dayN:'day {n}',gv_recMonth:'Record payment',gv_pause:'Pause',gv_resume:'Resume',gv_cancelPlan:'Cancel',gv_ps_active:'Active',gv_ps_paused:'Paused',gv_ps_cancelled:'Cancelled',gv_planUpdated:'Plan updated',gv_cancelPledge:'Cancel pledge',gv_cancelPledgeQ:'Cancel this pledge? Payments already recorded stay.',gv_pledgeCancelled:'Pledge cancelled',gv_cancelled:'Cancelled',gv_remindedRec:'Reminder recorded. Email sending is not connected yet.',gv_yeGenerate:'Save statements run',gv_yeSaved:'Statements saved. Email sending is not connected yet, so print each statement.',gv_print:'Print',gv_statement:'Giving statement',gv_yeNone:'No received gifts from named donors in {y}.',gv_yeRuns:'Statement runs',gv_yeRunLine:'{y} · {n} donors · {a}',gv_yeNc:'Open a donor to view and print their statement. Email sending is not connected yet.',gv_back:'Back',gv_save:'Save',gv_errAmtMax:'Enter an amount from $1 to $100,000.',gv_zkNoFund:'No zakat-eligible campaign is open yet, so zakat cannot be paid here.',gv_donorHelp2:'Pick a known donor or type a new name.'},ar:{mod_giving:'التبرعات',mod_giving_d:'الحملات والتبرعات والمتبرعون والتعهدات والزكاة',
  gv_give:'تبرّع',gv_manage:'الإدارة',gv_donate:'تبرّع',gv_donateNow:'تبرّع الآن',gv_donateTo:'تقديم تبرع',gv_featured:'الحملة المميزة',gv_learnMore:'اعرف المزيد',gv_campaigns:'الحملات والصناديق',gv_campaign:'حملة',
  gv_raisedOf:'جُمع {a} من {b}',gv_ofGoal:'جُمعت من هدف {b}',gv_donorsN:'{n} متبرعًا',gv_daysLeft:'بقي {n} يومًا',gv_zakatOk:'تقبل الزكاة',gv_funded:'من الهدف',gv_donors:'متبرعًا',gv_daysToGo:'يومًا متبقيًا',gv_ongoing:'مستمرة',gv_share:'مشاركة',gv_shareCamp:'شارك الحملة',gv_story:'القصة',gv_wall:'أحدث المتبرعين',gv_beFirst:'كن أول من يتبرع لهذه الحملة.',
  gv_anon:'فاعل خير',gv_hidden:'مخفي',gv_monthly:'شهري',gv_once:'مرة واحدة',gv_perMo:'/شهريًا',gv_today:'اليوم',gv_yday:'أمس',gv_daysAgo:'قبل {n} أيام',gv_inHonor:'تكريمًا لـ {n}',gv_inMemory:'صدقة عن {n}',
  gv_zkTitle:'حاسبة الزكاة',gv_zkPromo:'احسب زكاتك في دقيقة ثم ادفعها.',gv_zkOpen:'احسب',gv_ramTitle:'العطاء اليومي في رمضان',gv_ramPromo:'تبرّع بقليل كل ليلة من رمضان تلقائيًا.',gv_ramJoined:'اشترك {n} شخصًا',gv_ramOpen:'اشترك',
  gv_ttgTitle:'التبرع برسالة نصية',gv_ttgSub:'أرسل الكلمة والمبلغ إلى {no}، مثل "BUILD 50".',gv_ttgLine:'أرسل {kw} والمبلغ إلى {no} لتتبرع من هاتفك.',
  gv_tOverview:'نظرة عامة',gv_tTx:'المعاملات',gv_tDonors:'المتبرعون',gv_tPledges:'التعهدات',gv_recordGift:'تسجيل تبرع',gv_yearEnd:'إيصالات نهاية السنة',gv_newCamp:'حملة جديدة',
  gv_thisMonth:'هذا الشهر',gv_ytd:'هذه السنة',gv_allTime:'كل الفترات',gv_mrr:'شهريًا، {n} متبرعين',gv_avgGift:'متوسط التبرع',gv_byMonth:'التبرعات حسب الشهر، {y}',gv_byFund:'حسب الصندوق',gv_byDes:'حسب نوع العطاء',gv_zakatSep:'تُتابَع الزكاة منفصلة ولا تُصرف إلا لمستحقيها.',
  gv_d_zakat:'زكاة',gv_d_sadaqah:'صدقة',gv_d_general:'عام',gv_allDes:'كل الأنواع',gv_fund:'الصندوق',gv_allFunds:'كل الصناديق',gv_method:'طريقة الدفع',gv_allMethods:'كل الطرق',gv_period:'الفترة',
  gv_m_card:'بطاقة',gv_m_bank:'تحويل بنكي',gv_m_text:'رسالة نصية',gv_m_cash:'نقدًا',gv_m_check:'شيك',gv_m_box:'صندوق التبرعات',
  gv_txSearch:'ابحث باسم المتبرع أو الصندوق أو المبلغ',gv_nGifts:'{n} تبرعات',gv_noMatch:'لا نتائج مطابقة.',gv_showMore:'عرض {n} أخرى',
  gv_dnSearch:'ابحث عن متبرع بالاسم أو البريد',gv_sLife:'الأعلى إجمالًا',gv_sRecent:'الأحدث',gv_sMonthly:'المتبرعون الشهريون',gv_lastGift:'آخر تبرع {d}',gv_noGifts:'لا تبرعات بعد',
  gv_newPledge:'تعهد جديد',gv_remindAll:'تذكير كل المتأخرين',gv_fulfilled:'المُوفى',gv_collected:'تم تحصيله',gv_outstanding:'المتبقي',gv_overdue:'متأخر',gv_all:'الكل',gv_due:'يستحق {d}',gv_paidFull:'مدفوع بالكامل',gv_left:'متبقٍ {a}',
  gv_desQ:'نوع العطاء',gv_desHelpZ:'هذا الصندوق يقبل الزكاة.',gv_desHelpNo:'لا تُدفع الزكاة إلا لصندوق يقبلها.',gv_chooseAmt:'اختر المبلغ',gv_otherAmt:'مبلغ آخر',
  gv_coverFees:'تحمّل رسوم المعالجة',gv_coverFeesSub:'أضف {a} ليصل تبرعك كاملًا',gv_anonQ:'تبرّع دون ذكر اسمك',gv_anonSub:'لن يظهر اسمك للعامة',gv_dedQ:'إهداء هذا التبرع',gv_dedSub:'تكريمًا لشخص أو صدقة عن متوفى',gv_honor:'تكريمًا لـ',gv_memory:'صدقة عن',gv_dedName:'اسمه',
  gv_yourName:'اسمك',gv_nameOpt:'اختياري عند إخفاء الاسم',gv_email:'البريد الإلكتروني',gv_emailHelp:'لإرسال الإيصال',gv_total:'الإجمالي',gv_demoPay:'عرض تجريبي فقط، لن تُخصم أي مبالغ.',
  gv_errAmt:'أدخل مبلغًا أكبر من صفر.',gv_errName:'أدخل الاسم.',gv_errEmail:'أدخل بريدًا صحيحًا مثل name@example.com.',gv_errDed:'أدخل اسمه.',
  gv_receipt:'الإيصال',gv_jazak:'جزاك الله خيرًا',gv_thanksSub:'تقبّل الله منك. أُرسل الإيصال إلى {e}.',gv_org:'مسجد الهدى',gv_monthlyFrom:'شهريًا، ابتداءً من {d}',gv_feeIncl:'يشمل رسومًا بقيمة {a}',gv_desig:'نوع العطاء',gv_dedication:'الإهداء',gv_donor:'المتبرع',gv_date:'التاريخ',gv_receiptNo:'المرجع',
  gv_taxNote:'لم يُقدَّم أي مقابل لهذا التبرع.',gv_done:'تم',gv_close:'إغلاق',gv_cancel:'إلغاء',
  gv_zkIntro:'أدخل ما كنت تملكه يوم حولان زكاتك، واترك ما لا ينطبق فارغًا.',gv_zkBasis:'حساب النصاب على أساس',gv_zkGoldB:'الذهب (85 غ)',gv_zkSilverB:'الفضة (595 غ)',gv_zkNisab:'النصاب: {n} (قيمة تجريبية)',
  gv_zkCash:'النقد والأرصدة البنكية',gv_zkGold:'ما تملكه من ذهب وفضة',gv_zkInv:'الأسهم والاستثمارات',gv_zkBiz:'عروض التجارة والبضائع المعدّة للبيع',gv_zkOwed:'ديون لك على الآخرين',gv_zkDebt:'ديون عليك حالّة الآن',gv_zkDebtHelp:'الفواتير المستحقة قريبًا، لا كامل قرض المنزل',
  gv_zkNet:'المال الخاضع للزكاة',gv_zkEnter:'أدخل أموالك لتظهر زكاتك.',gv_zkDue:'زكاتك',gv_zkRule:'2.5% من مالك البالغ نصاب {n}',gv_zkNone:'لا زكاة عليك',gv_zkBelow:'دون النصاب البالغ {n}.',gv_zkPay:'ادفع الزكاة',
  gv_recIntro:'للنقد والشيكات وصندوق التبرعات.',gv_amount:'المبلغ',gv_chkNo:'رقم الشيك',gv_errChk:'أدخل الرقم المطبوع على الشيك.',gv_boxNote:'تُسجَّل تبرعات الصندوق دون اسم.',gv_donorOpt:'اسم المتبرع (اختياري)',gv_donorHelp:'اختر متبرعًا معروفًا أو اتركه فارغًا.',
  gv_errDesZ:'هذا الصندوق لا يقبل الزكاة.',gv_errDate:'اختر اليوم أو تاريخًا سابقًا.',gv_saveGift:'حفظ التبرع',gv_giftSaved:'تم تسجيل تبرع بقيمة {a}',
  gv_gift:'التبرع',gv_feesCovered:'الرسوم المدفوعة',gv_resend:'إعادة إرسال الإيصال',gv_resent:'أُرسل الإيصال إلى {e}',gv_since:'متبرع منذ {y}',gv_planLine:'{a} شهريًا لـ{f}',gv_lifetime:'الإجمالي',gv_thisYear:'هذه السنة',gv_giftsL:'تبرعات',gv_noEmail:'لا يوجد بريد',gv_phone:'الهاتف',gv_history:'سجل التبرعات',gv_andMore:'و{n} تبرعات أقدم',
  gv_pledge:'التعهد',gv_dueDate:'تاريخ الاستحقاق',gv_lastRem:'آخر تذكير',gv_never:'لم يُرسل',gv_recPay:'تسجيل دفعة',gv_payHelp:'حتى {a}',gv_errPay:'أدخل مبلغًا حتى {a}.',gv_remind:'تسجيل تذكير',gv_reminded:'أُرسل التذكير إلى {n}',gv_remindedN:'أُرسل {n} تذكيرات',gv_paySaved:'تم تسجيل دفعة بقيمة {a}',
  gv_donorName:'اسم المتبرع',gv_pledgeEv:'المناسبة أو الحملة',gv_pledgeEvHelp:'مثل: حفل العشاء الخيري السنوي',gv_errDue:'اختر اليوم أو تاريخًا لاحقًا.',gv_savePledge:'حفظ التعهد',gv_pledgeSaved:'تم حفظ التعهد',
  gv_campName:'اسم الحملة',gv_campNameHelp:'قصير وواضح، مثل "معاطف الشتاء"',gv_errCampName:'أدخل اسم الحملة.',gv_goal:'الهدف',gv_errGoal:'أدخل هدفًا لا يقل عن دولار.',gv_endDate:'تاريخ الانتهاء',gv_optional:'اختياري',gv_errEnds:'اختر تاريخًا بعد اليوم.',gv_storyHelp:'لماذا هي مهمة وفيمَ تُصرف الأموال',gv_zkElig:'فقط بموافقة لجنة الزكاة',gv_publish:'نشر',gv_campSaved:'نُشرت الحملة',
  gv_ramIntro:'يُتبرَّع به تلقائيًا كل ليلة بعد المغرب.',gv_ramNightly:'كل ليلة',gv_ram30:'الليالي الثلاثون',gv_ram10:'العشر الأواخر',gv_ramDbl:'ضاعف في العشر الأواخر',gv_ramDblSub:'في الليالي التي تُرجى فيها ليلة القدر',gv_ramTotal:'إجمالي رمضان',gv_ramNote:'يبدأ نحو 8 فبراير 2027 (تاريخ تجريبي). يمكنك الإلغاء متى شئت.',gv_ramJoin:'اشترك',gv_ramSaved:'تم اشتراكك في عطاء رمضان اليومي',
  gv_copy:'نسخ الرابط',gv_copied:'تم نسخ الرابط',gv_shareTip:'اطبع رمز QR للمدخل أو لشريحة الجمعة.',
  gv_yeIntro:'كشف واحد لكل متبرع بكل التبرعات المستلمة في {y} لأغراض الضرائب.',gv_yeDonors:'متبرعًا',gv_yeTotal:'إجمالي التبرعات',gv_yeNoEmail:'بلا بريد',gv_yePreview:'معاينة',gv_taxId:'الرقم الضريبي 00-0000000 (تجريبي)',gv_yeStmt:'كشف التبرعات من 1 يناير إلى 31 ديسمبر {y}',gv_yeLegal:'لم يُقدَّم أي مقابل لهذه التبرعات.',gv_yePrint:'{n} متبرعين بلا بريد. اطبع كشوفهم وأرسلها بالبريد.',gv_yeSend:'إرسال {n} كشفًا بالبريد',gv_yeSent:'أُدرج {n} كشفًا للإرسال (تجريبي)',
  gv_sumLine:'{a} هذا الشهر · {n} حملات',gv_raisedMonth:'تبرعات هذا الشهر',gv_plOut:'تعهدات متبقية',gv_plOverdue:'تعهد متأخر: {n}',gv_yeDue:'موعد كشوف التبرعات السنوية',gv_plDue:'موعد سداد تعهدات حفل العشاء',gv_searchFund:'حملة',gv_searchDonor:'متبرع · {a} إجمالًا',gv_noFunds:'لا توجد حملات بعد',gv_noFundsSub:'أنشئ أول حملة أو صندوق ليبدأ الناس بالتبرع.',gv_noFundsView:'لم يفتح المسجد أي حملة بعد.',gv_noFundsDonate:'لا توجد حملات مفتوحة للتبرع بعد.',gv_noGiftsYet:'لم تُسجَّل تبرعات بعد',gv_noGiftsSub:'سجّل تبرعًا نقديًا أو بشيك أو من صندوق التبرعات. وتظهر هنا التبرعات الإلكترونية أيضًا.',gv_noGiftsView:'ستظهر التبرعات هنا عندما يسجلها المسجد.',gv_noDonors:'لا يوجد متبرعون بعد',gv_noDonorsSub:'يُضاف المتبرع عند تسجيل تبرع باسمه.',gv_noPledges:'لا توجد تعهدات بعد',gv_noPledgesSub:'سجّل التعهدات في حفلات العشاء أو الحملات، ثم تابع سدادها.',gv_pending:'قيد الانتظار',gv_notConnected:'الدفع غير مفعّل',gv_ncNote:'الدفع بالبطاقة غير مفعّل بعد. يُحفظ تبرعك قيد الانتظار ولا يُخصم أي مبلغ، وسيتواصل معك المسجد لإتمامه.',gv_intentSaved:'حُفظ التبرع قيد الانتظار',gv_saved:'حُفظ التبرع',gv_intentSub:'حُفظ تبرعك. الدفع بالبطاقة غير مفعّل بعد، فلم يُخصم أي مبلغ.',gv_ncReceipt:'هذا ليس إيصالًا ضريبيًا. يصدر الإيصال عند استلام المسجد للمبلغ. إرسال البريد غير مفعّل بعد.',gv_pendingN:'{n} تبرعات إلكترونية بانتظار الدفع',gv_pendingSub:'{a} عبر الموقع. الدفع بالبطاقة غير مفعّل بعد.',gv_pendingStaff:'حُفظ عبر الموقع. الدفع بالبطاقة غير مفعّل، فلم يصل هذا المبلغ. علّمه كمستلم فقط عند وصوله.',gv_confirm:'تعليم كمستلم',gv_confirmSub:'استخدم هذا عند وصول المبلغ فعلًا، نقدًا أو بشيك مثلًا. واختر سجل المتبرع لربطه به.',gv_confirmed:'عُلّم التبرع كمستلم',gv_newDonorFrom:'متبرع جديد: {n}',gv_errDonorPick:'اختر متبرعًا.',gv_void:'إلغاء',gv_voided:'أُلغي التبرع',gv_voidQ:'إلغاء هذا التبرع؟ يبقى في سجل التغييرات لكنه لا يُحسب في أي إجمالي.',gv_voidTag:'ملغى',gv_status:'الحالة',gv_allStatus:'الكل',gv_completed:'مستلم',gv_edit:'تعديل',gv_editCamp:'تعديل الحملة',gv_campUpdated:'حُدّثت الحملة',gv_closeCamp:'إغلاق الحملة',gv_reopen:'إعادة فتح الحملة',gv_closed:'مغلقة',gv_closedNote:'هذه الحملة مغلقة ولا تستقبل تبرعات.',gv_campClosed:'أُغلقت الحملة',gv_campOpened:'أُعيد فتح الحملة',gv_featuredQ:'تمييز هذه الحملة',gv_featuredSub:'تظهر أولًا في صفحة التبرع والرئيسية',gv_editDonor:'تعديل المتبرع',gv_donorSaved:'حُفظ المتبرع',gv_notes:'ملاحظات',gv_plans:'الخطط الشهرية',gv_noPlans:'لا توجد خطة شهرية.',gv_newPlan:'خطة شهرية',gv_planSaved:'حُفظت الخطة الشهرية',gv_dayOfMonth:'يوم الشهر',gv_errDay:'اختر يومًا من 1 إلى 28.',gv_planNote:'الدفع بالبطاقة غير مفعّل بعد. سجّل دفعة كل شهر عند وصولها.',gv_amountMo:'المبلغ الشهري',gv_dayN:'اليوم {n}',gv_recMonth:'تسجيل دفعة',gv_pause:'إيقاف مؤقت',gv_resume:'استئناف',gv_cancelPlan:'إلغاء',gv_ps_active:'فعّالة',gv_ps_paused:'موقوفة',gv_ps_cancelled:'ملغاة',gv_planUpdated:'حُدّثت الخطة',gv_cancelPledge:'إلغاء التعهد',gv_cancelPledgeQ:'إلغاء هذا التعهد؟ تبقى الدفعات المسجلة.',gv_pledgeCancelled:'أُلغي التعهد',gv_cancelled:'ملغى',gv_remindedRec:'سُجّل التذكير. إرسال البريد غير مفعّل بعد.',gv_yeGenerate:'حفظ دورة الكشوف',gv_yeSaved:'حُفظت الكشوف. إرسال البريد غير مفعّل بعد، فاطبع كل كشف.',gv_print:'طباعة',gv_statement:'كشف التبرعات',gv_yeNone:'لا تبرعات مستلمة من متبرعين معروفين في {y}.',gv_yeRuns:'دورات الكشوف',gv_yeRunLine:'{y} · {n} متبرعين · {a}',gv_yeNc:'افتح متبرعًا لعرض كشفه وطباعته. إرسال البريد غير مفعّل بعد.',gv_back:'رجوع',gv_save:'حفظ',gv_errAmtMax:'أدخل مبلغًا من دولار إلى 100,000 دولار.',gv_zkNoFund:'لا توجد حملة مفتوحة تقبل الزكاة بعد، فلا يمكن دفع الزكاة هنا.',gv_donorHelp2:'اختر متبرعًا معروفًا أو اكتب اسمًا جديدًا.'}},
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
@media(max-width:479px){.gv_r2{grid-template-columns:1fr}.dlg .mini-stats b{font-size:16px}.gv_prog .mini-stats b{font-size:18px}}
.gv_h{margin:0}.gv_staff{margin-top:12px}.gv_strike{text-decoration:line-through;color:var(--on-surface-variant)}
.gv_pend{display:flex;align-items:center;gap:16px;width:100%;margin-bottom:16px;text-align:start;color:var(--on-surface)}.gv_pend .grow{flex:1;min-width:0;display:flex;flex-direction:column}.gv_pend>*{position:relative;z-index:1}
@media print{body.gv_printing *{visibility:hidden}body.gv_printing #dlg .gv_stmt,body.gv_printing #dlg .gv_stmt *{visibility:visible}body.gv_printing #dlg .gv_stmt{position:fixed;inset:0;border:0}}`,
 view(){if(!MH.can('giving','view'))return MH.noAccessView();const g=gate(F());if(g)return headBar()+g;
  return '<div class="gv_pg">'+(st.page==='camp'?campView():st.page==='manage'?manageView():giveView())+'</div>'},
 summary(){const fd=fdata();return fd?tt('sumLine',{a:m0(monthTotal()),n:fd.funds.filter(f=>f.active).length}):''},
 home(){if(!MH.can('giving','view'))return null;F();M();const fd=fdata();if(!fd)return{};const m=mdata(),act=fd.funds.filter(f=>f.active),f=act.find(x=>x.featured)||act[0];
  const tiles=[{icon:'volunteer_activism',value:m0(monthTotal()),label:tt('raisedMonth'),act:'gv_homeGo',data:{v:'month'}}];
  const att=[];
  if(m){const out=sum(m.pledges,plOut),od=m.pledges.filter(overdue),pend=m.gifts.filter(g=>g.status==='pending');
   if(out>0)tiles.push({icon:'handshake',value:m0(out),label:tt('plOut'),act:'gv_tab',data:{v:'pledges'},alert:od.length>0});
   od.slice(0,2).forEach(p=>att.push({icon:'handshake',tone:'md',title:tt('plOverdue',{n:dName(p.did)}),sub:(p.event||fundOf(p.fid).name)+' · '+tt('due',{d:fDay(p.due)}),tag:{tone:'warn',label:tt('left',{a:MH.money(plOut(p))})},act:'gv_plOpen',data:{id:p.id}}));
   if(pend.length)att.push({icon:'hourglass_top',tone:'md',title:tt('pendingN',{n:pend.length}),sub:tt('notConnected'),tag:{tone:'warn',label:tt('pending')},act:'gv_txStatus',data:{v:'pending'}})}
  return{tiles,cards:f?[featureCard(f)]:[],attention:att}},
 search(q){const R=[],fd=fdata(),m=mdata();
  if(fd)fd.funds.forEach(f=>{if(f.name.toLowerCase().includes(q))R.push({icon:fIcon(f),title:f.name,sub:tt('searchFund')+' · '+tt('raisedOf',{a:MH.money(raised(f)),b:MH.money(f.goal)}),act:'gv_camp',data:{id:f.id}})});
  if(m)m.donors.forEach(d=>{if((d.name+' '+(d.email||'')).toLowerCase().includes(q))R.push({icon:'person',title:d.name,sub:tt('searchDonor',{a:MH.money(d.life)}),act:'gv_dnOpen',data:{id:d.id}})});
  if(('zakat calculator زكاة حاسبة').includes(q))R.unshift({icon:'calculate',title:tt('zkTitle'),sub:t('mod_giving'),act:'gv_zakat'});
  return R.slice(0,5)},
 create(){if(!MH.can('giving','view'))return[];const r=[{icon:'favorite',label:tt('donateTo'),act:'gv_give'},{icon:'calculate',label:tt('zkTitle'),act:'gv_zakat'}];
  if(canE())r.splice(1,0,{icon:'payments',label:tt('recordGift'),act:'gv_record'},{icon:'handshake',label:tt('newPledge'),act:'gv_plNew'},{icon:'campaign',label:tt('newCamp'),act:'gv_campNew'});return r},
 fab(){if(!MH.can('giving','view')||!fdata())return null;
  if(st.page==='camp'){const f=fundOf(st.cid);return f.active?{icon:'favorite',label:tt('donateNow'),act:'gv_give',data:{id:st.cid}}:null}
  if(st.page==='give')return activeFunds().length?{icon:'favorite',label:tt('donate'),act:'gv_give'}:canE()?{icon:'add',label:tt('newCamp'),act:'gv_campNew'}:null;
  if(!canE())return null;
  if(st.tab==='pledges')return{icon:'add',label:tt('newPledge'),act:'gv_plNew'};
  return{icon:'add',label:tt('recordGift'),act:'gv_record'}},
 actions:{
  gv_reload:()=>{MH.invalidate('giving.');render()},
  gv_noop:()=>{},
  gv_mode:d=>go(d.v),
  gv_tab:d=>go('manage',{tab:d.v}),
  gv_homeGo:()=>canE()?(st.tx.per='month',st.tx.status='all',go('manage',{tab:'tx'})):go('manage',{tab:'overview'}),
  gv_camp:d=>{closeDlg();go('camp',{cid:d.id})},
  gv_give:d=>openCheckout({fund:d.id||(st.page==='camp'?st.cid:null)}),
  gv_coSet:d=>{saveCo();co[d.k]=d.v;drawCo()},
  gv_coAmt:d=>{saveCo();co.amt=+d.v;co.custom='';drawCo()},
  gv_coTog:d=>{saveCo();co[d.k]=!co[d.k];drawCo()},
  gv_coPay:async(d,el)=>{saveCo();const a=coAmt(),e={amt:!(a>=1&&a<=100000),name:!co.anon&&!co.name.trim(),email:!/^\S+@\S+\.\S+$/.test(co.email.trim()),ded:co.ded&&!co.dedN.trim()};
   if(Object.values(e).some(Boolean))return drawCo(e);
   const c={...co,total:coTotal(),fee:coFee()};
   const r=await ok('GvDonate',{fundId:co.fund,amountCents:cents(c.total),feeCents:cents(c.fee),designation:co.des,frequency:co.freq,anonymous:co.anon,dedicationType:co.ded?co.dedT:'',dedicationName:co.ded?co.dedN.trim():'',donorName:co.name.trim(),donorEmail:co.email.trim(),receivedOn:today()},el,tt('intentSaved'));
   if(r){co=null;intentDlg(c)}},
  gv_zakat:()=>{zk=zk||{basis:'gold',cash:'',gold:'',inv:'',biz:'',owed:'',debt:''};F();drawZk()},
  gv_zkBasis:d=>{ZKF.concat([['debt']]).forEach(([k])=>{const v=val('gv_zk_'+k);if(v!==undefined)zk[k]=v});zk.basis=d.v;drawZk()},
  gv_zkGive:()=>{const c=zkCalc();if(!c.due){snack(tt('zkNone'),'info');return}const zf=activeFunds().find(f=>f.zakatEligible);if(!zf)return;openCheckout({fund:zf.id,des:'zakat',custom:c.due})},
  gv_record:d=>{if(!canE())return;M();drawRecord({},d&&d.name?{name:d.name,fund:(activeFunds()[0]||{}).id,amt:'',m:'cash',chk:'',date:today(),des:'general'}:undefined)},
  gv_recSave:async(d,el)=>{const v=grabRecord(),a=num(v.amt),f=fundOf(v.fund),dt=v.date?pd(v.date):null;
   const e={amt:!(a>=0.01&&a<=1e6),chk:v.m==='check'&&!String(v.chk).trim(),des:v.des==='zakat'&&!f.zakatEligible,date:!dt||isNaN(dt)||v.date>today()};
   if(Object.values(e).some(Boolean))return drawRecord(e,v);
   const base={fundId:v.fund,amountCents:cents(a),designation:v.des,method:v.m,checkNumber:v.m==='check'?String(v.chk).trim():null,receivedOn:v.date,dedicationType:null,dedicationName:null};
   const nm=v.m==='box'?'':(v.name||'').trim();
   if(!nm)return ok('GvRecordAnonGift',base,el,tt('giftSaved',{a:MH.money(r2(a))}),{close:true});
   const did=await ensureDonor(nm,'',el);if(!did)return;
   return ok('GvRecordGift',{...base,donorId:did},el,tt('giftSaved',{a:MH.money(r2(a))}),{close:true})},
  gv_txOpen:d=>txDlg(d.id),
  gv_void:d=>ask(tt('void'),tt('voidQ'),'gv_voidDo',d.id,'gv_txOpen'),
  gv_voidDo:async(d,el)=>{await ok('GvVoidGift',{id:d.id},el,tt('voided'),{close:true})},
  gv_confirm:d=>confirmDlg(d.id),
  gv_confirmSave:async(d,el)=>{const m=mdata(),g=m.gifts.find(x=>x.id===d.id),pick=val('gv_cfDonor'),meth=val('gv_cfM');
   if(!pick)return confirmDlg(d.id,{donor:true});
   let did=pick;if(pick==='__new'){did=await ensureDonor(g.donorName||g.donorEmail,g.donorEmail,el);if(!did)return}
   await ok('GvConfirmGift',{id:g.id,donorId:did,method:meth},el,tt('confirmed'),{close:true})},
  gv_txPer:d=>{if(!canE())return;Object.assign(st.tx,{per:d.v,fund:'all',des:'all',m:'all',status:'all'});go('manage',{tab:'tx'})},
  gv_txStatus:d=>{Object.assign(st.tx,{per:'all',fund:'all',des:'all',m:'all',status:d.v});go('manage',{tab:'tx'})},
  gv_txFund:d=>{Object.assign(st.tx,{fund:d.v,des:'all',per:'year',status:'all'});go('manage',{tab:'tx'})},
  gv_txDesGo:d=>{Object.assign(st.tx,{des:d.v,fund:'all',per:'year',status:'all'});go('manage',{tab:'tx'})},
  gv_txDes:d=>{st.tx.des=d.v;st.tx.n=30;render()},
  gv_txMore:()=>{st.tx.n+=30;const l=$('#gv_txList');if(l)l.innerHTML=txList()},
  gv_dnOpen:d=>donorDlg(d.id),
  gv_dnEdit:d=>drawDonorEdit(d.id),
  gv_dnSave:async(d,el)=>{const v=grab(st._dn,[['gv_eName','name'],['gv_eEmail','email'],['gv_ePhone','phone'],['gv_eNotes','notes']]);
   const e={name:!v.name.trim(),email:!!v.email.trim()&&!/^\S+@\S+\.\S+$/.test(v.email.trim())};if(e.name||e.email)return drawDonorEdit(v.id,e,v);
   const r=await ok('GvUpdateDonor',{id:v.id,name:v.name.trim(),email:v.email.trim()||null,phone:v.phone.trim()||null,notes:v.notes.trim()||null},el,tt('donorSaved'));if(r){await fresh();donorDlg(v.id)}},
  gv_dnSort:d=>{st.dn.sort=d.v;render()},
  gv_dnSortGo:d=>{st.dn.sort=d.v;go('manage',{tab:'donors'})},
  gv_planNew:d=>drawPlan(d.id),
  gv_planSave:async(d,el)=>{const v=grab(st._plan,[['gv_pnAmt','amt'],['gv_pnDay','day'],['gv_pnFund','fund'],['gv_pnDes','des']]),a=num(v.amt),day=parseInt(v.day,10);
   const e={amt:!(a>=1&&a<=1e6),day:!(day>=1&&day<=28),des:v.des==='zakat'&&!fundOf(v.fund).zakatEligible};if(Object.values(e).some(Boolean))return drawPlan(v.did,e,v);
   const r=await ok('GvCreatePlan',{donorId:v.did,fundId:v.fund,amountCents:cents(a),designation:v.des,dayOfMonth:day},el,tt('planSaved'));if(r){await fresh();donorDlg(v.did)}},
  gv_planSet:async(d,el)=>{const p=mdata().plans.find(x=>x.id===d.id);const r=await ok('GvSetPlanStatus',{id:d.id,status:d.v},el,tt('planUpdated'));if(r&&p){await fresh();donorDlg(p.did)}},
  gv_planPay:d=>payDlg('plan',d.id),
  gv_plPay:d=>payDlg('pledge',d.id),
  gv_paySave:async(d,el)=>{const v=grab(st._pay,[['gv_yAmt','amt'],['gv_yM','m'],['gv_yChk','chk'],['gv_yDate','date']]),a=num(v.amt),m=mdata();
   const x=(v.kind==='plan'?m.plans:m.pledges).find(y=>y.id===v.id);const max=v.kind==='pledge'?plOut(x):1e6;
   const e={amt:!(a>=0.01&&a<=max+0.001),chk:v.m==='check'&&!String(v.chk).trim(),date:!v.date||v.date>today()};if(Object.values(e).some(Boolean))return payDlg(v.kind,v.id,e,v);
   const base={donorId:x.did,fundId:x.fid,amountCents:cents(a),method:v.m,checkNumber:v.m==='check'?String(v.chk).trim():null,receivedOn:v.date};
   const r=v.kind==='plan'?await ok('GvRecordPlanPayment',{...base,planId:x.id,designation:x.designation},el,tt('paySaved',{a:MH.money(a)})):await ok('GvRecordPledgePayment',{...base,pledgeId:x.id,designation:'general'},el,tt('paySaved',{a:MH.money(a)}));
   if(r){await fresh();v.kind==='plan'?donorDlg(x.did):plDlg(x.id)}},
  gv_plF:d=>{st.pl=d.v;render()},
  gv_plOpen:d=>plDlg(d.id),
  gv_remind:async(d,el)=>{const r=await ok('GvRemindPledge',{id:d.id},el,tt('remindedRec'),{icon:'notifications'});if(r){await fresh();plDlg(d.id)}},
  gv_plCancel:d=>ask(tt('cancelPledge'),tt('cancelPledgeQ'),'gv_plCancelDo',d.id,'gv_plOpen'),
  gv_plCancelDo:async(d,el)=>{await ok('GvCancelPledge',{id:d.id},el,tt('pledgeCancelled'),{close:true})},
  gv_plNew:()=>{if(!canE())return;M();drawPlNew()},
  gv_plSave:async(d,el)=>{const v=grab(st._pl,[['gv_nName','name'],['gv_nEv','ev'],['gv_nAmt','amt'],['gv_nDue','due'],['gv_nFund','fund']]),a=num(v.amt);
   const e={name:!v.name.trim(),amt:!(a>=1&&a<=1e7),due:!v.due||v.due<today()};if(Object.values(e).some(Boolean))return drawPlNew(e,v);
   const did=await ensureDonor(v.name,'',el);if(!did)return;
   const r=await ok('GvCreatePledge',{donorId:did,fundId:v.fund,event:v.ev.trim()||null,amountCents:cents(a),dueOn:v.due},el,tt('pledgeSaved'),{close:true,icon:'handshake'});
   if(r){st.pl='open';go('manage',{tab:'pledges'})}},
  gv_campNew:()=>{if(canE())drawCamp()},
  gv_campEdit:d=>{const f=fundOf(d.id);drawCamp({},{id:f.id,name:f.name,goal:String(f.goal),ends:f.endsOn||'',story:f.story||'',zk:f.zakatEligible,feat:f.featured})},
  gv_cpTog:d=>{const v=grabCamp();v[d.k]=!v[d.k];drawCamp({},v)},
  gv_campSave:async(d,el)=>{const v=grabCamp(),g=num(v.goal);
   const e={name:!v.name.trim(),goal:!(g>=1&&g<=1e8),ends:!v.id&&!!v.ends&&v.ends<=today()};if(Object.values(e).some(Boolean))return drawCamp(e,v);
   const vars={name:v.name.trim(),story:v.story.trim()||null,goalCents:cents(g),endsOn:v.ends||null,zakatEligible:!!v.zk,featured:!!v.feat};
   if(v.id){await ok('GvUpdateFund',{id:v.id,...vars},el,tt('campUpdated'),{close:true});return}
   const r=await ok('GvCreateFund',vars,el,tt('campSaved'),{close:true,icon:'campaign'});if(r&&r.gvFund_insert)go('camp',{cid:r.gvFund_insert.id})},
  gv_campStatus:async(d,el)=>{await ok('GvSetFundStatus',{id:d.id,status:d.v},el,d.v==='closed'?tt('campClosed'):tt('campOpened'))},
  gv_yearEnd:()=>{if(canM())yearEndDlg()},
  gv_yeYear:d=>{st.ye=+d.v;yearEndDlg()},
  gv_stmt:d=>stmtDlg(d.id,+d.y),
  gv_print:()=>{document.body.classList.add('gv_printing');const off=()=>{document.body.classList.remove('gv_printing');removeEventListener('afterprint',off)};addEventListener('afterprint',off);window.print()},
  gv_yeSave:async(d,el)=>{await ok('GvIssueReceipts',{year:+d.y,donorCount:+d.n,totalCents:+d.c},el,tt('yeSaved'),{close:true,icon:'receipt_long'})}
 },
 onInput(e){const id=e.target.id||'';if(!id.startsWith('gv_'))return false;
  if(id==='gv_cOther'&&co){co.custom=e.target.value.trim();coRefresh();return true}
  if(id.startsWith('gv_zk_')&&zk){zk[id.slice(6)]=e.target.value;$('#gv_zkOut').innerHTML=zkOut();return true}
  if(id==='gv_txQ'){st.tx.q=e.target.value;st.tx.n=30;$('#gv_txList').innerHTML=txList();return true}
  if(id==='gv_dnQ'){st.dn.q=e.target.value;$('#gv_dnList').innerHTML=donorRows();return true}
  return false},
 onChange(e){const id=e.target.id||'';if(!id.startsWith('gv_'))return false;
  if(id==='gv_cFund'&&co){saveCo();if(fundOf(co.fund).zakatEligible&&co.des!=='zakat')co.des='zakat';drawCo();return true}
  if(id==='gv_gM'){drawRecord({},grabRecord());return true}
  if(id==='gv_yM'){const v=grab(st._pay,[['gv_yAmt','amt'],['gv_yM','m'],['gv_yChk','chk'],['gv_yDate','date']]);payDlg(v.kind,v.id,{},v);return true}
  const m={gv_fFund:'fund',gv_fM:'m',gv_fPer:'per',gv_fSt:'status'}[id];if(m){st.tx[m]=e.target.value;st.tx.n=30;render();return true}
  return false}
});
MH.data.giving={monthTotal:()=>monthTotal()};
})();
