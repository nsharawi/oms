/* ---------- re-enrollment (intent to return) and year-end rollover, modeled on FACTS SIS re-enrollment and the PowerSchool end-of-year process ---------- */
const RE_INT=['returning','undecided','not_returning'];
const reTone={returning:'ok',undecided:'warn',not_returning:'bad',none:'neutral'};
const nextGradeDef=s=>s.gradeLevel==null?null:s.gradeLevel>=GR[GR.length-1]?null:s.gradeLevel+1;
const reYear=()=>{const y=ui('reY',nextYear());return [schoolYearOf(today()),nextYear()].includes(y)?y:nextYear()};
const reOf=(s,y)=>{const R_=RX();return R_?R_.reen(s.id,y):null};
const reInt=(s,y)=>{const r=reOf(s,y);return r?r.intent:'none'};
const nextL=(s,r)=>{if(s.gradeLevel==null)return tt('progOnlyNext');if(r&&r.intent==='not_returning')return gName(s.gradeLevel);const ng=r?r.nextGrade:nextGradeDef(s);return ng==null?tt('graduating'):gName(s.gradeLevel)+' → '+gName(ng)};
function admRe(){const w_=need('rec');if(w_)return w_;const y=reYear();const S=active();
 const yrSeg=`<div class="ed_tools" style="margin-bottom:12px">${seg('reY',[[schoolYearOf(today()),schoolYearOf(today())],[nextYear(),nextYear()]],y)}${E(canM()&&S.length,btn('outlined','ed_rollDlg','event_repeat',tt('rollover')))}</div>`;
 if(!S.length)return yrSeg+MH.emptyView('event_repeat',tt('noStuYet'),tt('reEmptySub'));
 const n=k=>S.filter(s=>reInt(s,y)===k).length;const f=ui('ref','all');
 const rows=S.filter(s=>f==='all'||reInt(s,y)===f).sort((a,b)=>(a.gradeLevel??99)-(b.gradeLevel??99)||a.name.localeCompare(b.name));
 return yrSeg+note('info',et('reHelp',{y}))+statTiles([['how_to_reg',n('returning'),tt('ri_returning')],['help',n('undecided'),tt('ri_undecided')],['logout',n('not_returning'),tt('ri_not_returning')],['mark_email_unread',n('none'),tt('ri_none')]])+
 `<div style="margin:12px 0">${chipsK('ref',[['all',tt('all')],['none',tt('ri_none')],...RE_INT.map(k=>[k,tt('ri_'+k)])],f)}</div>`+
 (list(rows.map(s=>{const r=reOf(s,y);const k=reInt(s,y);return row(av(s.name),esc(s.name),esc(nextL(s,r))+(r&&r.note?' · '+esc(r.note):''),tg(reTone[k],tt('ri_'+k))+(r&&k==='returning'?`<span class="t-label-m muted">${r.contractSigned?et('conShort'):et('noConShort')} · ${r.feePaid?et('feeShort'):et('noFeeShort')}</span>`:''),canE()?'ed_reDlg':'',{id:s.id})}))||MH.emptyView('filter_alt_off',tt('noReMatch'),''))}
SEGH.reY=v=>{st.ui.reY=v;render()};
function reDlg(sid,v){const s=stu(sid);const y=reYear();const r=reOf(s,y)||{};v=v||{i:r.intent||'returning',g:r.intent?r.nextGrade:nextGradeDef(s),fee:!!r.feePaid,con:!!r.contractSigned,note:r.note||''};
 openDlg(head(et('reenroll'))+`<div class="dlg-body ed_dlg"><div class="t-title-m">${esc(s.name)}</div><div class="t-body-m muted">${esc(stuLine(s))} · ${esc(y)}</div><div class="form ed_form" style="padding-top:12px">
 <div><div class="t-label-l" style="margin-bottom:6px">${et('reIntent')}</div>${seg('reI',RE_INT.map(k=>[k,tt('ri_'+k)]),v.i)}</div>
 ${s.gradeLevel!=null?sel('ed_reG',tt('nextGrade'),[['',tt('graduating')],...GR.map(g=>[g,gName(g)])],v.g??'',{help:tt('nextGradeHelp')}):''}
 ${ck('re_con',tt('reCon'),v.con)}${ck('re_fee',tt('reFee'),v.fee)}${ta('ed_reN',tt('notesOpt'),v.note,{help:tt('optional')})}</div></div>${foot(cancelB()+btn('filled','ed_reSave',null,tt('save'),{id:sid}))}`)}
ACT.ed_reDlg=d=>reDlg(d.id);
ACT.ed_reSave=(d,el)=>{const s=stu(d.id);const g=s.gradeLevel!=null?val('ed_reG'):'';return save('EdSaveReenrollment',{studentId:d.id,schoolYear:reYear(),intent:segV('reI')||'returning',nextGrade:g===''?null:+g,feePaid:ckV('re_fee'),contractSigned:ckV('re_con'),note:val('ed_reN')||null},el,tt('reSaved',{n:s.firstName}),{icon:'how_to_reg'})};
/* the rollover plan: absolute values, so running it again changes nothing */
function rollPlan(){const y=reYear();const ch=[],skip=[];
 X().students.forEach(s=>{if(s.status==='incoming'){ch.push({s,g:s.gradeLevel,st:'active',why:'inc'});return}if(s.status!=='active')return;const r=reOf(s,y);const k=r?r.intent:'none';
  if(k==='not_returning')ch.push({s,g:s.gradeLevel,st:'withdrawn',why:'wd'});
  else if(k==='returning'&&s.gradeLevel!=null){if(r.nextGrade==null)ch.push({s,g:s.gradeLevel,st:'graduated',why:'grad'});else if(r.nextGrade!==s.gradeLevel)ch.push({s,g:r.nextGrade,st:'active',why:'up'})}
  else if(k!=='returning')skip.push(s)});return{ch,skip,y}}
function rollDlg(){const P_=rollPlan();const c=k=>P_.ch.filter(x=>x.why===k).length;
 openDlg(head(et('rollover'))+`<div class="dlg-body ed_dlg">${note('warning',et('rollWarn'),'ed_warnn')}<p class="t-body-m">${et('rollHelp',{y:P_.y})}</p>
 ${kvs([['trending_up',tt('rollUp'),String(c('up'))],['school',tt('rollGrad'),String(c('grad'))],['logout',tt('rollWd'),String(c('wd'))],['person_add',tt('rollInc'),String(c('inc'))]])}
 ${P_.skip.length?note('help',esc(tt('rollSkip',{n:P_.skip.length,s:P_.skip.slice(0,6).map(s=>s.name).join(', ')+(P_.skip.length>6?'…':'')}))):''}</div>
 ${foot(cancelB()+btn('filled','ed_rollRun','event_repeat',tt('rollRun',{n:P_.ch.length}),{},!P_.ch.length))}`)}
ACT.ed_rollDlg=()=>rollDlg();
ACT.ed_rollRun=async(d,el)=>{const P_=rollPlan();const g=dg();el.disabled=true;let n=0,err=null;
 for(const x of P_.ch){try{await MH.db.m('EdPromoteStudent',{id:x.s.id,gradeLevel:x.g??null,status:x.st});n++}catch(e){err=e;break}}
 refresh();if(err){el.disabled=false;snack(err.message||tt('err'),'error');render();return}closeOwn(g);snack(tt('rollDone',{n}),'event_repeat');render()};

/* ---------- substitute coverage: record a teacher absence, cover each class, track the fill rate (modeled on Frontline Absence Management) ---------- */
const REASONS=['sick','personal','training','other'];
const covDay=()=>ui('covDay',iso(today()));
const secWhen=s=>s.period?tt('periodN',{n:s.period})+' · '+periodTime(s.period):(prog(s.prog)&&prog(s.prog).schedule)||'';
const teaches=id=>X().sections.filter(x=>x.tch===id);
/* reasons a person is a poor choice to cover a class: teaching at that period, already covering then, or fingerprints not cleared */
function subIssues(cand,secIds,day,exceptCov){const out=[];const per=secIds.map(sec).filter(x=>x&&x.period).map(x=>x.period);
 if(per.length&&gridSecs().some(x=>x.tch===cand&&per.includes(x.period)))out.push(tt('teachesThen'));
 const R_=RX();if(R_&&R_.cov.some(c=>c.id!==exceptCov&&c.day===day&&c.sub===cand&&sec(c.sec)&&per.includes(sec(c.sec).period)))out.push(tt('coveringThen'));
 if(SX()&&staffIssues(staffBy(cand)).includes('fp'))out.push(tt('fpNotCleared'));return out}
const subOpts=(absent,secIds,day,exceptCov)=>[['',tt('findLater')],...X().staff.filter(s=>s.active&&s.id!==absent).sort((a,b)=>(b.role==='sub')-(a.role==='sub')||a.name.localeCompare(b.name)).map(s=>{const i=subIssues(s.id,secIds,day,exceptCov);return[s.id,s.name+' · '+roleL(s.role)+(i.length?' · '+i.join(', '):'')]})];
function stfSubs(){const w_=need('rec');if(w_)return w_;if(canE())LD.sens();const day=covDay();const C=RX().cov;const D=C.filter(c=>c.day===day);
 const from=iso(addDays(today(),-30));const past=C.filter(c=>c.day>=from&&c.day<=iso(today()));const fill=past.length?pct(past.filter(c=>c.status==='covered').length,past.length)+'%':'—';
 const up=C.filter(c=>c.status==='open'&&c.day>=iso(today())&&c.day!==day).sort((a,b)=>a.day.localeCompare(b.day));
 const covRow=(c,dt)=>{const x=sec(c.sec);const a=staffBy(c.abs);const sb=c.sub?staffBy(c.sub):null;return row(lead(c.status==='covered'?'how_to_reg':'person_alert',c.status==='covered'?'pri':'hi'),esc(x?x.name:'—'),[dt?esc(fMD(pd(c.day))):'',x?esc(secWhen(x)):'',a?et('outL',{n:a.name}):'',et('rs_'+c.reason)].filter(Boolean).join(' · '),c.status==='covered'&&sb?tg('ok',tt('coveredBy',{n:sb.name})):tg('bad',tt('needsSub')),canE()?'ed_covDlg':'',{id:c.id})};
 return `<div class="ed_tools" style="margin-bottom:12px"><label class="tf ed_gsel"><input id="ed_covDay" type="date" value="${esc(day)}"><span class="lbl">${et('date')}</span></label><span class="t-body-m muted">${esc(fFull(pd(day)))}</span>${E(canE()&&X().staff.length,btn('filled','ed_absDlg','person_off',tt('recAbs')))}</div>`+
 statTiles([['event_busy',D.length,tt('toCover')],['how_to_reg',D.filter(c=>c.status==='covered').length,tt('coveredL')],['percent',fill,tt('fillRate')]])+
 `<section class="section">${secH(esc(fDay(pd(day))))}${list(D.map(c=>covRow(c)))||MH.emptyView('event_available',tt('noAbs2'),tt('noAbs2Sub'))}</section>`+
 (up.length?`<section class="section">${secH(et('stillOpen'))}${list(up.map(c=>covRow(c,1)))}</section>`:'')}
function absDlg(v={},e={}){const T_=X().staff.filter(s=>s.active&&teaches(s.id).length);if(!T_.length){snack(tt('noTeachersYet'),'error');return}
 v.t=T_.some(s=>s.id===v.t)?v.t:T_[0].id;v.d=v.d||covDay();v.r=v.r||'sick';const ss=teaches(v.t);const chosen=v.secs||ss.map(x=>x.id);
 openDlg(head(et('recAbs'))+`<div class="dlg-body ed_dlg"><div class="form ed_form" style="padding-top:8px"><div class="row2">${sel('ed_abT',tt('teacher'),T_.map(s=>[s.id,s.name]),v.t)}${tf('ed_abD',tt('date'),v.d,{type:'date',err:e.d})}</div>
 <div><div class="t-label-l" style="margin-bottom:6px">${et('reason')}</div>${seg('abR',REASONS.map(k=>[k,tt('rs_'+k)]),v.r)}</div>
 <div><div class="t-label-l">${et('clsToCover')}</div>${ss.map(x=>ck('cs_'+x.id,x.name+(secWhen(x)?' · '+secWhen(x):''),chosen.includes(x.id))).join('')}${e.s?`<div class="ed_err">${esc(e.s)}</div>`:''}</div>
 ${sel('ed_abS',tt('substitute'),subOpts(v.t,chosen,v.d),v.sub||'',{help:tt('subHelp')})}${tf('ed_abN',tt('noteSub'),v.n,{help:tt('noteSubHelp')})}</div></div>${foot(cancelB()+btn('filled','ed_absSave',null,tt('save')))}`)}
const absVals=()=>{const t_=val('ed_abT');return{t:t_,d:val('ed_abD'),r:segV('abR'),secs:teaches(t_).filter(x=>ckV('cs_'+x.id)).map(x=>x.id),sub:val('ed_abS'),n:val('ed_abN')}};
ACT.ed_absDlg=()=>{if(!ready('rec')){LD.rec();snack(tt('loadingAtt'),'hourglass_empty');return}absDlg()};
ACT.ed_absSave=async(d,el)=>{const v=absVals(),e={};if(!v.d)e.d=tt('e_date');if(!v.secs.length)e.s=tt('e_secs');if(Object.keys(e).length)return absDlg(v,e);const g=dg();el.disabled=true;let n=0,err=null;
 for(const id of v.secs){try{await MH.db.m('EdCreateCoverage',{day:v.d,absentId:v.t,sectionId:id,subId:v.sub||null,reason:v.r||'other',status:v.sub?'covered':'open',note:v.n||null});n++}catch(x){err=x;break}}
 refresh();if(err){el.disabled=false;snack(err.message||tt('err'),'error');render();return}st.ui.covDay=v.d;closeOwn(g);snack(tt('absSaved',{n}),'person_off');render()};
function covDlg(id){const c=RX().cov.find(x=>x.id===id);if(!c)return;const x=sec(c.sec);const a=staffBy(c.abs);const iss=c.sub?subIssues(c.sub,[c.sec],c.day,c.id):[];
 openDlg(head(et('coverClass'))+`<div class="dlg-body ed_dlg"><div class="t-title-m">${esc(x?x.name:'')}</div><div class="t-body-m muted">${esc(fDay(pd(c.day)))}${x&&secWhen(x)?' · '+esc(secWhen(x)):''}</div>
 ${kvs([['person_off',tt('absentT'),esc(a?a.name:'—')],['info',tt('reason'),et('rs_'+c.reason)],c.note?['notes',tt('noteSub'),esc(c.note)]:null])}${iss.length?note('warning',esc(iss.join(' · ')),'ed_warnn'):''}
 <div class="form ed_form" style="padding-top:8px">${sel('ed_cvS',tt('substitute'),subOpts(c.abs,[c.sec],c.day,c.id),c.sub||'',{help:tt('subHelp')})}</div></div>
 ${foot(btn('text','ed_covDel',null,tt('remove'),{id})+cancelB()+btn('filled','ed_covSave',null,tt('save'),{id}))}`)}
ACT.ed_covDlg=d=>covDlg(d.id);
ACT.ed_covSave=(d,el)=>{const s_=val('ed_cvS');return save('EdAssignSub',{id:d.id,subId:s_||null,status:s_?'covered':'open'},el,s_?tt('subAssigned',{n:staffBy(s_).name}):tt('saved'),{icon:'how_to_reg'})};
ACT.ed_covDel=(d,el)=>save('EdDeleteCoverage',{id:d.id},el,tt('removed'));

/* ---------- dismissal: carpool tag lookup with authorized pickups and custody alerts (modeled on PikMyKid dismissal) ---------- */
AV.dis=()=>{const head_=areaHead('dis','',tt('disSub'));if(!canE())return head_+note('lock',et('disNeedEdit'));const w_=need('sens','att');if(w_)return head_+w_;
 if(!X().families.length)return head_+MH.emptyView('directions_car',tt('noFam'),tt('noFamSub'));
 return head_+note('badge',et('disHelp'))+`<label class="search ed_search" style="margin-bottom:12px">${ms('search')}<input id="ed_dq" type="search" inputmode="search" value="${esc(ui('dq',''))}" placeholder="${et('findTag')}" aria-label="${et('findTag')}"></label><div id="ed_dList">${disListH()}</div>`};
function disListH(){const q=ui('dq','').trim().toLowerCase();const S_=SX();const td=iso(today());const A=AX();
 const F=X().families.filter(f=>f.kids.some(k=>k.status==='active')).filter(f=>!q||String(f.carTag||'').toLowerCase()===q.replace(/^#/,'')||(f.name+' '+f.kids.map(k=>k.name).join(' ')+' '+f.g.map(g=>g.name).join(' ')).toLowerCase().includes(q))
  .sort((a,b)=>(+a.carTag||1e9)-(+b.carTag||1e9)||a.name.localeCompare(b.name));
 if(!F.length)return MH.emptyView('search_off',tt('noFamMatch'),tt('disNoMatch'));
 return F.slice(0,q?20:60).map(f=>{const kids=f.kids.filter(k=>k.status==='active');const pk=kids.flatMap(k=>(S_.PK[k.id]||[]).map(p=>({...p,kid:k.firstName})));
  const may=[...f.g.map(g=>esc(g.name)+' · '+esc(relL(g.relation))),...pk.filter(p=>p.canPickUp).map(p=>esc(p.name)+' · '+esc(p.relation)+' ('+esc(p.kid)+')')];const emo=pk.filter(p=>!p.canPickUp);
  return `<article class="card outlined ed_post"><div class="ed_posth"><span class="ed_tagno num">${f.carTag?'#'+esc(f.carTag):'—'}</span><div class="grow"><div class="t-title-m">${esc(famName(f))}</div><div class="t-body-s muted">${et('nStu',{n:kids.length})}</div></div></div>
  ${list(kids.map(k=>{const code=A&&(A.day[k.id]||{})[td];return row(av(k.name),esc(k.name),esc(stuLine(k)),(code&&'EU'.includes(code)?tg('warn',tt('absentToday')):'')+(S_.H[k.id]&&S_.H[k.id].severe?tg('bad',tt('allergy'),'warning'):''),'ed_open',{k:'stu',id:k.id,x:'fam',a:'stu'})}))}
  ${kids.filter(k=>S_.CU[k.id]).map(k=>note('gavel',esc(k.firstName)+': '+esc(S_.CU[k.id]),'ed_warnn')).join('')}
  <div class="t-label-l" style="margin-top:10px">${et('mayPick')}</div><div class="t-body-m">${may.join('<br>')||et('noneListed')}</div>${emo.length?`<div class="t-body-s muted" style="margin-top:6px">${et('emOnly')}: ${emo.map(p=>esc(p.name)).join(', ')}</div>`:''}</article>`}).join('')}

/* ---------- Hifz progress chart: new ayahs per week (sabaq), last 12 weeks ---------- */
function hzChart(sid){const L_=HX().les(sid);if(!L_.length)return '';const w0=addDays(today(),-today().getDay());const W_=Array.from({length:12},(_,i)=>addDays(w0,-7*(11-i)));
 const v=W_.map(a=>{const b=addDays(a,7);return sum(L_.filter(l=>{const d=pd(l.day);return d>=a&&d<b}).map(l=>Math.max(0,l.sabaqTo-l.sabaqFrom+1)))});const mx=Math.max(1,...v);const tot=sum(v);
 return `<section class="section">${secH(et('hzTrend'))}<div class="t-body-m muted" style="margin:-4px 0 8px">${et('hzTrendSub',{n:tot})}</div><div class="card outlined"><div class="ed_colc" role="img" aria-label="${esc(tt('hzTrendAria',{v:W_.map((a,i)=>fMD(a)+': '+v[i]).join(', ')}))}">${W_.map((a,i)=>`<div class="ed_cl" title="${esc(tt('weekOf',{d:fMD(a)})+': '+tt('ayahsN',{n:v[i]}))}"><span class="ed_clv num">${v[i]&&(v[i]===mx||i===11)?v[i]:''}</span><i style="height:${v[i]?Math.max(4,v[i]/mx*100):0}%"></i><span class="ed_clx">${i%3===2||i===11?esc(fMD(a)):''}</span></div>`).join('')}</div></div></section>`}

/* ---------- billing: bill every family at once (batch tuition invoices, as in FACTS and Gradelink billing) ---------- */
/* skip reasons: same title already billed; annual plan already billed this school year; 10-payment plans are not billed for June or July */
function batchRows(title,due){const B=BX();const dd=pd(due||iso(addDays(today(),14)));const y0=iso(new Date(+schoolYearOf(dd).slice(0,4),6,1));
 return X().families.filter(f=>f.plan!=='none').map(f=>{const sg=suggest(f.id);const dup=B.inv.some(i=>i.fam===f.id&&i.title.trim().toLowerCase()===title.trim().toLowerCase())?'alreadyBilled':f.plan==='annual'&&B.inv.some(i=>i.fam===f.id&&i.issuedOn>=y0)?'billedYear':f.plan==='p10'&&[5,6].includes(dd.getMonth())?'offMonth':'';return{f,sg,dup}}).filter(r=>r.sg.amount>0)}
function batchDlg(v={},e={}){const mo=new Intl.DateTimeFormat('en-US',{month:'long',year:'numeric'}).format(addDays(today(),20));v.t=v.t??tt('tuitionFor',{m:mo});const R_=batchRows(v.t,v.d);const go_=R_.filter(r=>!r.dup);
 openDlg(head(et('batchInv'))+`<div class="dlg-body ed_dlg"><p class="t-body-m muted" style="margin-top:0">${et('batchHelp')}</p><div class="form ed_form">${tf('ed_btT',tt('title'),v.t,{err:e.t,help:tt('batchTitleHelp')})}
 <div class="row2">${tf('ed_btI',tt('issued'),v.i||iso(today()),{type:'date'})}${tf('ed_btD',tt('dueDate'),v.d||iso(addDays(today(),14)),{type:'date',err:e.d})}</div></div>
 <div class="section-h" style="margin-top:12px"><span class="t-title-s">${et('batchN',{n:go_.length})}</span><b class="num">${usd(sum(go_.map(r=>r.sg.amount-r.sg.disc-r.sg.aid)))}</b></div>
 ${list(R_.map(r=>row(av(r.f.name),esc(famName(r.f)),et('plan_'+r.f.plan)+(r.sg.disc?' · '+et('sibDiscN',{n:usd(r.sg.disc)}):'')+(r.sg.aid?' · '+et('aidN',{n:usd(r.sg.aid)}):''),r.dup?tg('neutral',tt(r.dup)):`<b class="num">${usd(r.sg.amount-r.sg.disc-r.sg.aid)}</b>`)))||MH.emptyView('receipt_long',tt('noBatch'),tt('noBatchSub'))}</div>
 ${foot(cancelB()+btn('filled','ed_batchSave',null,tt('createN',{n:go_.length}),{},!go_.length))}`)}
ACT.ed_batchDlg=()=>{if(!ready('bill')){LD.bill();snack(tt('loadingAtt'),'hourglass_empty');return}if(!X().families.length){snack(tt('noFam'),'error');return}batchDlg()};
ACT.ed_batchSave=async(d,el)=>{const v={t:val('ed_btT'),i:val('ed_btI'),d:val('ed_btD')},e={};if(!v.t)e.t=tt('e_title');if(!v.d)e.d=tt('e_date');if(Object.keys(e).length)return batchDlg(v,e);
 const go_=batchRows(v.t,v.d).filter(r=>!r.dup);const g=dg();el.disabled=true;let n=0,err=null;
 for(const r of go_){try{await MH.db.m('EdCreateInvoice',{familyId:r.f.id,title:v.t,issuedOn:v.i||iso(today()),dueOn:v.d,amountCents:r.sg.amount,discountCents:r.sg.disc,aidCents:r.sg.aid});n++}catch(x){err=x;break}}
 refresh();if(err){el.disabled=false;snack(tt('partSaved',{n,m:go_.length,e:err.message||tt('err')}),'error');render();return}closeOwn(g);snack(tt('batchDone',{n}),'receipt_long');render()};

w({reHelp:['Record each family\'s answer for {y}: returning, undecided or not returning. Parents cannot answer online yet; the office records answers from the paper or emailed form.','سجّل جواب كل أسرة للعام {y}: عائدة أو مترددة أو غير عائدة. لا يمكن لأولياء الأمور الإجابة عبر الإنترنت بعد؛ يسجل المكتب الإجابات من النموذج الورقي أو المرسل بالبريد.'],
 reEmptySub:['Re-enrollment lists your active students once they are added.','تعرض إعادة التسجيل طلابك النشطين بعد إضافتهم.'],ri_returning:['Returning','عائد'],ri_undecided:['Undecided','متردد'],ri_not_returning:['Not returning','غير عائد'],ri_none:['No answer yet','لم يُجب بعد'],
 progOnlyNext:['Program student','طالب برنامج'],graduating:['Graduating','يتخرج'],conShort:['Contract signed','العقد موقّع'],noConShort:['No contract','بلا عقد'],feeShort:['Fee paid','الرسوم مدفوعة'],noFeeShort:['Fee due','الرسوم مستحقة'],noReMatch:['No students with this answer','لا طلاب بهذا الجواب'],
 reIntent:['Answer','الجواب'],nextGrade:['Grade next year','الصف في العام القادم'],nextGradeHelp:['Change it to repeat a grade or skip one.','غيّره لإعادة صف أو تخطيه.'],reCon:['Re-enrollment contract signed','وُقّع عقد إعادة التسجيل'],reFee:['Re-enrollment fee received','استُلمت رسوم إعادة التسجيل'],reSaved:['Re-enrollment saved for {n}','حُفظت إعادة تسجيل {n}'],
 rollover:['Year-end rollover','ترحيل نهاية العام'],rollWarn:['Run this once, after the last day of school. It changes grades and statuses for many students.','نفّذ هذا مرة واحدة بعد آخر يوم دراسي، فهو يغيّر صفوف وحالات عدد كبير من الطلاب.'],
 rollHelp:['Uses the re-enrollment answers for {y}. Returning students move to their next grade, students finishing the last grade are marked graduated, students not returning are withdrawn and incoming students become active. Their records stay.','يعتمد على إجابات إعادة التسجيل للعام {y}: ينتقل العائدون إلى صفهم التالي، ويُسجَّل المنهون لآخر صف خريجين، ويُسحب غير العائدين، ويصبح القادمون نشطين. وتبقى سجلاتهم محفوظة.'],
 rollUp:['Move up a grade','ينتقلون إلى الصف التالي'],rollGrad:['Graduate','يتخرجون'],rollWd:['Withdraw','يُسحبون'],rollInc:['Incoming become active','يصبح القادمون نشطين'],rollSkip:['{n} students have no answer or are undecided and will not change: {s}','{n} طلاب بلا جواب أو مترددون ولن تتغير بياناتهم: {s}'],
 rollRun:['Update {n} students','تحديث {n} طالبًا'],rollDone:['Rollover done. {n} students updated.','اكتمل الترحيل، وحُدّث {n} طالبًا.'],
 recAbs:['Record teacher absence','تسجيل غياب معلم'],toCover:['Classes to cover','حصص تحتاج تغطية'],coveredL:['Covered','مغطاة'],fillRate:['Fill rate, last 30 days','نسبة التغطية، آخر 30 يومًا'],noAbs2:['No teacher absences on this day','لا غياب للمعلمين في هذا اليوم'],
 noAbs2Sub:['Record an absence to find a substitute for each class.','سجّل الغياب لإيجاد معلم بديل لكل حصة.'],stillOpen:['Still needs a substitute','ما زالت تحتاج إلى بديل'],outL:['{n} out','{n} غائب'],coveredBy:['{n}','{n}'],needsSub:['Needs a substitute','تحتاج إلى بديل'],
 rs_sick:['Sick','مرض'],rs_personal:['Personal','ظرف شخصي'],rs_training:['Training','تدريب'],rs_other:['Other','أخرى'],noTeachersYet:['Assign teachers to classes first.','عيّن المعلمين للفصول أولًا.'],clsToCover:['Classes to cover','الحصص المطلوب تغطيتها'],substitute:['Substitute','المعلم البديل'],
 subHelp:['Choose later if nobody is confirmed yet. Notifying the substitute is not connected yet.','اختر لاحقًا إن لم يتأكد أحد بعد. إشعار البديل غير مفعّل بعد.'],noteSub:['Plans for the substitute','تعليمات للبديل'],noteSubHelp:['Optional. For example: lesson plans are on the desk.','اختياري. مثل: خطة الدرس على المكتب.'],
 e_secs:['Choose at least one class','اختر حصة واحدة على الأقل'],absSaved:['Absence recorded for {n} classes. The substitute is not notified automatically.','سُجّل الغياب لـ{n} حصص. لا يُبلَّغ البديل تلقائيًا.'],findLater:['Find a substitute later','إيجاد بديل لاحقًا'],
 teachesThen:['teaches then','لديه حصة في الوقت نفسه'],coveringThen:['already covering then','يغطي حصة أخرى في الوقت نفسه'],fpNotCleared:['fingerprints not cleared','لم يصدر تصريح البصمات'],coverClass:['Cover class','تغطية الحصة'],absentT:['Absent teacher','المعلم الغائب'],subAssigned:['{n} is covering this class','يغطي {n} هذه الحصة'],
 disSub:['Carpool tags, authorized pickups and custody alerts','أرقام السيارات والمصرح لهم بالاستلام وتنبيهات الحضانة'],disNeedEdit:['Dismissal shows pickup permissions and custody notes, so it is visible to staff with Edit access.','تعرض صفحة الانصراف صلاحيات الاستلام وملاحظات الحضانة، لذا تظهر للموظفين الذين لديهم صلاحية التعديل.'],
 disHelp:['Type the car tag or a name. Release a child only to a person listed under "May pick up", and check their ID if you do not know them.','اكتب رقم السيارة أو الاسم. لا تسلّم الطفل إلا لشخص مذكور تحت «مسموح لهم بالاستلام»، وتحقق من هويته إن لم تعرفه.'],findTag:['Car tag, family or student','رقم السيارة أو الأسرة أو الطالب'],disNoMatch:['Check the tag number or try the family name.','تحقق من رقم السيارة أو جرّب اسم الأسرة.'],
 absentToday:['Absent today','غائب اليوم'],mayPick:['May pick up','مسموح لهم بالاستلام'],noneListed:['Nobody listed. Call the office.','لا أحد مذكور. اتصل بالمكتب.'],
 hzTrend:['New memorization per week','الحفظ الجديد أسبوعيًا'],hzTrendSub:['Ayahs of new sabaq, last 12 weeks: {n} in total','آيات السبق الجديد في آخر 12 أسبوعًا: {n} إجمالًا'],hzTrendAria:['Ayahs per week. {v}','الآيات أسبوعيًا. {v}'],weekOf:['Week of {d}','أسبوع {d}'],ayahsN:['{n} ayahs','{n} آية'],
 batchInv:['Bill all families','فوترة جميع الأسر'],batchHelp:['Creates one invoice per family from tuition, the payment plan, sibling discounts, awarded aid and program fees. Families already billed with the same title are skipped.','ينشئ فاتورة لكل أسرة من الرسوم وخطة السداد وخصم الإخوة والمساعدات الممنوحة ورسوم البرامج، ويتخطى الأسر التي فُوترت بالعنوان نفسه.'],
 batchTitleHelp:['Families see this title on their statement.','تظهر هذه التسمية في كشف حساب الأسرة.'],batchN:['{n} invoices','{n} فواتير'],alreadyBilled:['Already billed','مفوترة مسبقًا'],billedYear:['Annual plan, already billed this year','خطة سنوية، فُوترت هذا العام'],offMonth:['No payment due this month (10-payment plan)','لا دفعة هذا الشهر (خطة 10 دفعات)'],noBatch:['Nothing to bill','لا شيء للفوترة'],noBatchSub:['Families need a tuition plan and students with tuition or program fees.','تحتاج الأسر إلى خطة رسوم وطلاب عليهم رسوم أو رسوم برامج.'],
 createN:['Create {n} invoices','إنشاء {n} فواتير'],batchDone:['{n} invoices created. Emailing invoices is not connected yet.','أُنشئت {n} فواتير. إرسال الفواتير بالبريد غير مفعّل بعد.']});
