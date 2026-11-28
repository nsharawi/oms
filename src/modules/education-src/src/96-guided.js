/* ---------- guided work (wave 3): wizards, the Get started checklist, workflows and files on records ----------
   Wizards follow the setup assistants of proven school systems:
   - Set up a school year: PowerSchool "Start of year" setup (school year → terms → courses/sections), FACTS SIS "School year
     setup" and Gradelink's setup checklist (terms, classes, tuition), one decision per step with a review before anything is saved.
   - Enroll an applicant: FACTS / Gradelink Admissions "Enroll" (student details → household → classes → contract and deposit).
   - Close a grading period: Gradelink "End of term" and FACTS "Lock grades" / PowerSchool "Store grades": check missing scores,
     comments and attendance, then finalize so grades and report cards stop changing. A manager can reopen it. */
const WZK=['academy','weekend','hifz','adult'];
const PATS={sem:2,tri:3,qtr:4};
const sameTxt=(a,b)=>String(a||'').trim().toLowerCase()===String(b||'').trim().toLowerCase();
/* split [s, e] into n periods of about equal length */
function splitYear(s,e,n){const a=pd(s),b=pd(e);const days=daysBetween(a,b)+1;const out=[];
 for(let i=0;i<n;i++){const s_=addDays(a,Math.round(days*i/n));const e_=i===n-1?b:addDays(a,Math.round(days*(i+1)/n)-1);out.push({s:iso(s_),e:iso(e_)})}return out}
const yearDates=y=>{const a=+String(y).slice(0,4);return{s:a+'-08-24',e:(a+1)+'-06-05'}};
const wzChip=(f,lbl,on)=>`<button type="button" class="chip st ed_wzc ${on?'on':''}" data-act="ed_wzChip" data-f="${f}" data-l="${esc(lbl)}" aria-pressed="${!!on}">${on?ms('check'):''}${esc(lbl)}</button>`;
const chipV=f=>{const e=document.querySelector(`#dlg .ed_wzc[data-f="${f}"]`);return e?e.getAttribute('aria-pressed')==='true':null};
ACT.ed_wzChip=(d,el)=>{const on=el.getAttribute('aria-pressed')!=='true';el.setAttribute('aria-pressed',on);el.classList.toggle('on',on);el.innerHTML=(on?ms('check'):'')+esc(el.dataset.l||'');if(YW&&el.closest('#ed_ywCls'))ywCount()};
const needM=()=>{if(!canM()){snack(tt('askAdmin'),'lock');return false}return true};

/* ===== 1. set up a school year ===== */
let YW=null;
function ywInit(){const x=X();const cur=schoolYearOf(today());const y=x.terms.some(t_=>t_.schoolYear===cur)?nextYear():cur;const dt=yearDates(y);const has=k=>x.programs.some(p=>p.kind===k);
 return{y,s:dt.s,e:dt.e,pat:x.terms.some(t_=>t_.schoolYear===y)?'keep':'sem',per:[],pk:'',
  pg:Object.fromEntries(WZK.map(k=>[k,{on:!has(k)&&k==='academy'&&!x.programs.length,name:tt('pk_'+k),fee:k==='academy'?0:k==='weekend'?40:k==='hifz'?80:30}])),
  grades:GR.slice(),subj:['QUR','ARB','ISL','ELA','MTH','SCI'],cap:16,grp:{weekend:1,hifz:1,adult:1},
  k5:x.set.tuitionK5Cents/100,m68:x.set.tuition68Cents/100,s2:x.set.sibling2Pct,s3:x.set.sibling3Pct,made:{terms:[],prog:{},secs:[]}}}
const ywTermsIn=y=>X().terms.filter(t_=>t_.schoolYear===y);
function ywPer(v){if(v.pat==='keep')return[];const k=v.pat+'|'+v.s+'|'+v.e;if(v.pk!==k||!v.per.length){const n=PATS[v.pat]||2;v.per=v.s&&v.e&&v.e>v.s?splitYear(v.s,v.e,n).map((p,i)=>({n:tt('pn_'+v.pat,{n:i+1}),...p})):[];v.pk=k}return v.per}
const ywHasAcad=v=>X().programs.some(p=>p.kind==='academy')||v.pg.academy.on;
const ywKindOn=(v,k)=>X().programs.some(p=>p.kind===k)||v.pg[k].on;
/* the classes the wizard will create: academy grade × subject, plus numbered groups for each other program; existing names are skipped */
function ywPlan(v){const out=[];const has=n=>X().sections.some(s=>sameTxt(s.name,n))||v.made.secs.some(m=>sameTxt(m,n));
 if(ywHasAcad(v))v.grades.forEach(g=>v.subj.forEach(su=>{const n=L(course(su).name)+' · '+gName(g);if(!has(n))out.push({kind:'academy',name:n,subject:su,g})}));
 ['weekend','hifz','adult'].forEach(k=>{if(!ywKindOn(v,k))return;const p=X().programs.find(x=>x.kind===k);const base=p?p.name:v.pg[k].name;const n0=Math.max(0,Math.min(20,+v.grp[k]||0));
  for(let i=1;i<=n0;i++){const n=base+' · '+tt('grpN',{n:i});if(!has(n))out.push({kind:k,name:n,subject:k==='hifz'?'QUR':k==='weekend'?'ISL':'OTH',g:null})}});return out}
function ywCount(){const w=YW;if(!w)return;w.read();const e=$('#ed_ywN');if(e)e.textContent=tt('ywClsN',{n:ywPlan(w.v).length})}
/* a new wizard object per open keeps labels in the current language; the draft lives in the core under the same id */
function yearWz(){YW=MH.wizard({id:'education.year',title:tt('yearWz'),finishLabel:tt('ywFinish'),get initial(){return X()?ywInit():{}},
 steps:[
  {id:'yr',title:tt('ywYear'),sub:tt('ywYearSub'),
   render:(v,e)=>{const ex=ywTermsIn(v.y);return `${sel('ed_ywY',tt('schoolYear'),[[schoolYearOf(today()),schoolYearOf(today())],[nextYear(),nextYear()]],v.y,{help:tt('ywYearHelp')})}
    <div class="row2">${MH.field({id:'ed_ywS',label:tt('firstDay'),kind:'date',value:v.s,err:e.s,autofocus:true})}${MH.field({id:'ed_ywE',label:tt('lastDay'),kind:'date',value:v.e,err:e.e})}</div>
    ${ex.length?note('info',et('ywHasTerms',{n:ex.length,y:v.y})):''}`},
   read:()=>({y:MH.val('ed_ywY'),s:MH.val('ed_ywS'),e:MH.val('ed_ywE')}),
   validate:v=>{const e={};if(!v.s)e.s=tt('e_date');if(!v.e)e.e=tt('e_date');else if(v.s&&v.e<=v.s)e.e=tt('e_end');else if(v.s&&daysBetween(pd(v.s),pd(v.e))>400)e.e=tt('e_yearLong');return e},
   summary:v=>[[tt('schoolYear'),esc(v.y)],[tt('ywDates'),esc(fMDY(pd(v.s)))+' – '+esc(fMDY(pd(v.e)))]]},
  {id:'gp',title:tt('gradingPeriods'),sub:tt('ywGpSub'),
   render:(v,e)=>{const ex=ywTermsIn(v.y);const opts=[...(ex.length?[['keep',tt('ywKeep',{n:ex.length})]]:[]),['sem',tt('pat_sem')],['tri',tt('pat_tri')],['qtr',tt('pat_qtr')]];
    const per=ywPer(v);return `<div><div class="t-label-l" style="margin-bottom:6px">${et('ywPattern')}</div>${seg('ywPat',opts,v.pat)}</div>
    ${v.pat==='keep'?list(ex.map(t_=>row(lead('date_range','lo'),esc(t_.name),esc(fMD(pd(t_.startsOn)))+' – '+esc(fMDY(pd(t_.endsOn))),''))):
    per.map((p,i)=>`<div class="ed_wzper"><div class="t-label-l num">${i+1}</div>${MH.field({id:'ed_ywPn'+i,label:tt('termName'),value:p.n,err:e['n'+i]})}<div class="row2">${MH.field({id:'ed_ywPs'+i,label:tt('startDate'),kind:'date',value:p.s,err:e['s'+i]})}${MH.field({id:'ed_ywPe'+i,label:tt('endDate'),kind:'date',value:p.e,err:e['e'+i]})}</div></div>`).join('')}
    ${v.pat==='keep'?'':`<div class="t-body-s muted">${et('ywGpHelp')}</div>`}`},
   read:v=>{if(v.pat==='keep')return{};return{per:v.per.map((p,i)=>({n:MH.val('ed_ywPn'+i)??p.n,s:MH.val('ed_ywPs'+i)??p.s,e:MH.val('ed_ywPe'+i)??p.e}))}},
   validate:v=>{const e={};if(v.pat==='keep')return e;v.per.forEach((p,i)=>{if(!p.n)e['n'+i]=tt('e_name');if(!p.s)e['s'+i]=tt('e_date');if(!p.e)e['e'+i]=tt('e_date');else if(p.s&&p.e<p.s)e['e'+i]=tt('e_end');
     if(i&&p.s&&v.per[i-1].e&&p.s<=v.per[i-1].e)e['s'+i]=tt('e_overlap');if(ywTermsIn(v.y).some(t_=>sameTxt(t_.name,p.n))&&!v.made.terms.includes(p.n))e['n'+i]=tt('e_termDup',{y:v.y})});return e},
   summary:v=>v.pat==='keep'?[[tt('gradingPeriods'),et('ywKeep',{n:ywTermsIn(v.y).length})]]:v.per.map(p=>[p.n,esc(fMD(pd(p.s)))+' – '+esc(fMDY(pd(p.e)))])},
  {id:'pg',title:tt('programs'),sub:tt('ywPgSub'),
   render:(v,e)=>`${X().programs.length?`<div class="t-label-l">${et('ywHave')}</div>${list(X().programs.map(p=>row(lead(PKICON[p.kind]||'category','pri'),esc(p.name),et('pk_'+p.kind),tg('ok',tt('done')))))}`:''}
    ${WZK.filter(k=>!X().programs.some(p=>p.kind===k)).map(k=>{const g=v.pg[k];return `<div class="ed_wzpg">${ck('ywOn_'+k,tt('pk_'+k)+' · '+tt('pkd_'+k),g.on)}<div class="row2">${MH.field({id:'ed_ywPgN_'+k,label:tt('progName'),value:g.name,err:e['n_'+k]})}${MH.field({id:'ed_ywPgF_'+k,label:tt('monthlyFee'),kind:'number',value:g.fee,err:e['f_'+k],attrs:'inputmode="decimal" min="0"',help:tt('feeHelp')})}</div></div>`}).join('')}`,
   read:v=>{const pg=JSON.parse(JSON.stringify(v.pg));WZK.forEach(k=>{if(!$('#ed_ywPgN_'+k))return;pg[k]={on:ckV('ywOn_'+k),name:MH.val('ed_ywPgN_'+k),fee:MH.val('ed_ywPgF_'+k)}});return{pg}},
   validate:v=>{const e={};WZK.forEach(k=>{const g=v.pg[k];if(!g.on||X().programs.some(p=>p.kind===k))return;if(!g.name)e['n_'+k]=tt('e_name');if(g.fee===''||!(+g.fee>=0))e['f_'+k]=tt('e_amount0')});
    if(!X().programs.length&&!WZK.some(k=>v.pg[k].on))e.none=tt('e_oneProg');if(e.none)snack(e.none,'error');return e},
   summary:v=>{const n=WZK.filter(k=>v.pg[k].on&&!X().programs.some(p=>p.kind===k));return[[tt('ywNewProgs'),n.length?n.map(k=>esc(v.pg[k].name)+(+v.pg[k].fee?' · '+esc(usd(cents(+v.pg[k].fee)))+et('perMonth'):'')).join('<br>'):et('none')]]}},
  {id:'cl',title:tt('sectionsT'),sub:tt('ywClSub'),
   render:(v,e)=>`<div id="ed_ywCls">${ywHasAcad(v)?`<div class="t-label-l">${et('ywGrades')}</div><div class="chips">${GR.map(g=>wzChip('yg_'+g,gName(g),v.grades.includes(g))).join('')}</div>
    <div class="t-label-l" style="margin-top:8px">${et('ywSubjects')}</div><div class="chips">${COURSES.filter(c=>c.id!=='OTH').map(c=>wzChip('ys_'+c.id,L(c.name),v.subj.includes(c.id))).join('')}</div>
    ${MH.field({id:'ed_ywCap',label:tt('capacity'),kind:'number',value:v.cap,err:e.cap,attrs:'inputmode="numeric" min="1" max="200"',help:tt('ywCapHelp')})}`:''}
    ${['weekend','hifz','adult'].filter(k=>ywKindOn(v,k)).map(k=>MH.field({id:'ed_ywG_'+k,label:tt('ywGroups',{p:(X().programs.find(p=>p.kind===k)||{name:v.pg[k].name}).name}),kind:'number',value:v.grp[k],err:e['g_'+k],attrs:'inputmode="numeric" min="0" max="20"'})).join('')}
    ${note('class','<span id="ed_ywN">'+et('ywClsN',{n:ywPlan(v).length})+'</span>')}<div class="t-body-s muted">${et('ywClHelp')}</div></div>`,
   read:v=>{const r={grp:{...v.grp}};if(chipV('yg_0')!=null){r.grades=GR.filter(g=>chipV('yg_'+g));r.subj=COURSES.map(c=>c.id).filter(id=>chipV('ys_'+id));r.cap=MH.val('ed_ywCap')}
    ['weekend','hifz','adult'].forEach(k=>{const x=MH.val('ed_ywG_'+k);if(x!=null)r.grp[k]=x});return r},
   validate:v=>{const e={};if(ywHasAcad(v)&&!(+v.cap>=1&&+v.cap<=200))e.cap=tt('e_cap');['weekend','hifz','adult'].forEach(k=>{const n=v.grp[k];if(ywKindOn(v,k)&&(n===''||!(+n>=0&&+n<=20)))e['g_'+k]=tt('e_groups')});return e},
   summary:v=>{const P_=ywPlan(v);return[[tt('ywClsNew'),P_.length?esc(P_.slice(0,8).map(c=>c.name).join(', ')+(P_.length>8?' '+tt('andMore',{n:P_.length-8}):'')):et('none')]]}},
  {id:'tu',title:tt('ywTuition'),sub:tt('ywTuSub'),
   render:(v,e)=>`${ywHasAcad(v)?`<div class="row2">${MH.field({id:'ed_ywK5',label:tt('tuK5'),kind:'number',value:v.k5,err:e.k5,attrs:'inputmode="decimal" min="0"',help:tt('perStuYear')})}${MH.field({id:'ed_ywM68',label:tt('tu68'),kind:'number',value:v.m68,err:e.m68,attrs:'inputmode="decimal" min="0"',help:tt('perStuYear')})}</div>`:''}
    <div class="row2">${MH.field({id:'ed_ywS2',label:tt('sib2'),kind:'number',value:v.s2,err:e.s2,attrs:'inputmode="numeric" min="0" max="100"',help:'%'})}${MH.field({id:'ed_ywS3',label:tt('sib3'),kind:'number',value:v.s3,err:e.s3,attrs:'inputmode="numeric" min="0" max="100"',help:'%'})}</div>
    <div class="t-body-s muted">${et('ywTuHelp')}</div>`,
   read:v=>{const r={s2:MH.val('ed_ywS2'),s3:MH.val('ed_ywS3')};if($('#ed_ywK5')){r.k5=MH.val('ed_ywK5');r.m68=MH.val('ed_ywM68')}return r},
   validate:v=>{const e={};['k5','m68'].forEach(k=>{if(v[k]===''||!(+v[k]>=0))e[k]=tt('e_amount0')});['s2','s3'].forEach(k=>{if(v[k]===''||!(+v[k]>=0&&+v[k]<=100))e[k]=tt('e_pct')});return e},
   summary:v=>[ywHasAcad(v)?[tt('tuK5'),esc(usd(cents(+v.k5)))]:null,ywHasAcad(v)?[tt('tu68'),esc(usd(cents(+v.m68)))]:null,[tt('sib2'),esc(v.s2+'%')],[tt('sib3'),esc(v.s3+'%')]]}],
 review:{render:v=>note('info',et('ywReview'))},
 onFinish:async v=>{const x=X();const M=v.made;let n=0;
  try{
   if(v.pat!=='keep')for(const p of v.per){if(M.terms.includes(p.n)||ywTermsIn(v.y).some(t_=>sameTxt(t_.name,p.n)))continue;await MH.db.m('EdCreateTerm',{name:p.n,schoolYear:v.y,startsOn:p.s,endsOn:p.e});M.terms.push(p.n);n++}
   const pid={...M.prog};x.programs.forEach(p=>{if(!pid[p.kind])pid[p.kind]=p.id});
   for(const k of WZK){const g=v.pg[k];if(!g.on||pid[k])continue;const r=await MH.db.m('EdCreateProgram',{name:g.name,kind:k,schedule:null,monthlyFeeCents:cents(+g.fee||0)});pid[k]=M.prog[k]=r.edProgram_insert.id;n++}
   for(const c of ywPlan(v)){if(!pid[c.kind])continue;await MH.db.m('EdCreateSection',{programId:pid[c.kind],name:c.name,subject:c.subject,gradeLevel:c.g,teacherId:null,room:null,period:null,capacity:Math.round(+v.cap||16)});M.secs.push(c.name);n++}
   const s0=x.set,nw={tuitionK5Cents:cents(+v.k5),tuition68Cents:cents(+v.m68),sibling2Pct:Math.round(+v.s2),sibling3Pct:Math.round(+v.s3)};
   if(Object.keys(nw).some(k=>nw[k]!==s0[k]))await MH.db.m('EdSaveSettings',{...nw,chronicPct:s0.chronicPct});
  }catch(e){MH.refresh('education.');snack(tt('wzPart',{n,e:e.message||tt('err')}),'error');return null}
  await MH.refresh('education.');st.area='acad';st.ui.acad='sec';st.stack=[];snack(tt('ywDone',{y:v.y}),'event_available');if(MH.view==='education')render();return true}});return YW}
SEGH.ywPat=p=>{const w=YW;if(!w)return;w.read();w.v.pat=p;w.v.pk='';w.errs={};w.draw()};
ACT.ed_yearWz=()=>{if(!needM())return;yearWz().open()};

/* ===== 2. enroll an accepted applicant ===== */
const digits=p=>String(p||'').replace(/\D/g,'').slice(-10);
function enrollWz(a){const id=a.id;const parts=a.childName.trim().split(/\s+/);const acad_=a.programKind==='academy';
 const match=X().families.find(f=>digits(a.phone)&&f.g.some(g=>digits(g.phone)===digits(a.phone)));
 return MH.wizard({id:'education.enroll.'+id,title:tt('enrollT',{c:a.childName}),finishLabel:tt('enroll'),
  initial:{first:parts[0],last:parts.slice(1).join(' ')||parts[0],dob:a.birthDate||'',g:acad_&&a.gradeLevel!=null?a.gradeLevel:'',status:a.schoolYear===schoolYearOf(today())?'active':'incoming',
   fam:match?match.id:'new',fname:parts.length>1?parts[parts.length-1]:a.guardianName.trim().split(/\s+/).pop(),gn:a.guardianName,rel:'guardian',ph:a.phone,em:a.email||'',plan:acad_?'p10':'none',
   secs:X().sections.filter(s=>!isAcad(s)&&prog(s.prog)&&prog(s.prog).kind===a.programKind).slice(0,1).map(s=>s.id),con:!!a.contractSigned,dep:!!a.depositPaid,fid:null,sid:null},
  steps:[
   {id:'stu',title:tt('student'),sub:tt('ewStuSub'),
    render:(v,e)=>`<div class="row2">${MH.field({id:'ed_ewF',label:tt('firstName'),value:v.first,err:e.first,autofocus:true})}${MH.field({id:'ed_ewL',label:tt('lastName'),value:v.last,err:e.last})}</div>
     <div class="row2">${MH.field({id:'ed_ewD',label:tt('dob'),kind:'date',value:v.dob,optional:true})}${acad_?MH.field({id:'ed_ewG',label:tt('grade'),kind:'select',value:v.g,options:GR.map(g=>[g,gName(g)])}):''}</div>
     ${MH.field({id:'ed_ewS',label:tt('status'),kind:'select',value:v.status,options:[['active',tt('st_active')],['incoming',tt('st_incoming')]],help:tt('ewStatusHelp',{y:a.schoolYear})})}`,
    read:()=>({first:MH.val('ed_ewF'),last:MH.val('ed_ewL'),dob:MH.val('ed_ewD'),g:acad_?MH.val('ed_ewG'):'',status:MH.val('ed_ewS')}),
    validate:v=>{const e={};if(!v.first)e.first=tt('e_name');if(!v.last)e.last=tt('e_name');return e},
    summary:v=>[[tt('student'),esc(v.first+' '+v.last)],v.dob?[tt('dob'),esc(fMDY(pd(v.dob)))]:null,acad_?[tt('grade'),esc(gName(+v.g))]:[tt('program'),et('pk_'+a.programKind)],[tt('status'),et('st_'+v.status)]]},
   {id:'fam',title:tt('family'),sub:tt('ewFamSub'),
    render:(v,e)=>`${v.fid?note('check_circle',et('ewFamMade')):''}${MH.field({id:'ed_ewFam',label:tt('family'),kind:'select',value:v.fam,options:[['new',tt('newFamilyT')],...X().families.map(f=>[f.id,famName(f)])],help:match&&v.fam===match.id?tt('ewMatch',{f:famName(match)}):tt('famHelp')})}
     ${v.fam==='new'&&!v.fid?`${MH.field({id:'ed_ewFn',label:tt('famName'),value:v.fname,err:e.fname,help:tt('ewFnHelp')})}
     <div class="row2">${MH.field({id:'ed_ewGn',label:tt('gName'),value:v.gn,err:e.gn})}${MH.field({id:'ed_ewRel',label:tt('relation'),kind:'select',value:v.rel,options:['mother','father','guardian','other'].map(r=>[r,relL(r)])})}</div>
     <div class="row2">${MH.field({id:'ed_ewPh',label:tt('phone'),kind:'tel',value:v.ph,err:e.ph,dir:'ltr'})}${MH.field({id:'ed_ewEm',label:tt('email'),kind:'email',value:v.em,err:e.em,optional:true,dir:'ltr'})}</div>
     ${MH.field({id:'ed_ewPl',label:tt('tuitionPlan'),kind:'select',value:v.plan,options:PLANS.map(p=>[p,tt('plan_'+p)])})}`:''}`,
    read:v=>{const r={fam:MH.val('ed_ewFam')??v.fam};if($('#ed_ewFn'))Object.assign(r,{fname:MH.val('ed_ewFn'),gn:MH.val('ed_ewGn'),rel:MH.val('ed_ewRel'),ph:MH.val('ed_ewPh'),em:MH.val('ed_ewEm'),plan:MH.val('ed_ewPl')});return r},
    validate:v=>{const e={};if(v.fam!=='new'||v.fid)return e;if(!v.fname)e.fname=tt('e_name');if(v.gn.length<2)e.gn=tt('e_g');if(!phoneOk(v.ph))e.ph=tt('e_ph');if(!emailOk(v.em))e.em=tt('e_em');return e},
    summary:v=>v.fam==='new'&&!v.fid?[[tt('family'),et('newFam',{n:v.fname})],[tt('guardian'),esc(v.gn)+' · '+esc(relL(v.rel))],[tt('phone'),`<span dir="ltr">${esc(v.ph)}</span>`],[tt('tuitionPlan'),et('plan_'+v.plan)]]:[[tt('family'),esc(famName(fam(v.fid||v.fam)))]]},
   {id:'cls',title:tt('st_cls'),sub:acad_?tt('ewClsAcad',{g:gName(+(a.gradeLevel||0))}):tt('ewClsSub'),
    render:v=>{const ss=X().sections.filter(s=>!isAcad(s));return ss.length?ss.map(s=>ck('ewc_'+s.id,s.name+' · '+((prog(s.prog)||{}).name||'')+' · '+tt('stuOf',{a:roster(s.id).length,b:s.capacity}),v.secs.includes(s.id))).join(''):MH.emptyView('class',tt('ewNoCls'),tt('ewNoClsSub'))},
    read:()=>({secs:X().sections.filter(s=>!isAcad(s)&&ckV('ewc_'+s.id)).map(s=>s.id)}),
    summary:v=>[[tt('st_cls'),[acad_?esc(gName(+v.g)):'',...v.secs.map(id=>sec(id)?esc(sec(id).name):'')].filter(Boolean).join('<br>')||et('noneYet')]]},
   {id:'con',title:tt('ewCon'),sub:tt('ewConSub'),
    render:(v,e)=>`${ck('ew_con',tt('conSigned'),v.con,e.con)}${ck('ew_dep',tt('conDep'),v.dep,e.dep)}${e.con||e.dep?`<div class="ed_err">${et('needContract')}</div>`:''}
     <div class="t-body-s muted" style="margin:4px 0 12px">${et('ewDepHelp')}</div>${MH.files.attach({module:'education',entity:'application',entityId:id,title:tt('appDocs'),sensitive:true})}`,
    read:()=>({con:ckV('ew_con'),dep:ckV('ew_dep')}),
    validate:v=>{const e={};if(!v.con)e.con=tt('needContract');if(!v.dep)e.dep=tt('needContract');return e},
    summary:v=>[[tt('conSigned'),v.con?et('yes'):et('no')],[tt('conDep'),v.dep?et('yes'):et('no')]]}],
  onFinish:async v=>{const a2=appById(id)||a;
   try{if(!a2.contractSigned||!a2.depositPaid)await MH.db.m('EdUpdateApplication',appVars(a2,{contractSigned:true,depositPaid:true}));
    if(!v.fid){if(v.fam==='new'){const r=await MH.db.m('EdCreateFamily',{name:v.fname,address:null,carTag:null,plan:v.plan,guardianName:v.gn,relation:v.rel,phone:v.ph,email:v.em||null});v.fid=r.edFamily_insert.id}else v.fid=v.fam}
    if(!v.sid){const r=await MH.db.m('EdEnrollApplication',{id,familyId:v.fid,firstName:v.first,lastName:v.last,gradeLevel:acad_&&v.g!==''?+v.g:null,birthDate:v.dob||null,status:v.status,enrolledOn:iso(today())});v.sid=r.edStudent_insert.id}
    for(const s of v.secs){if(isAcad(sec(s)))continue;await MH.db.m('EdAddToSection',{sectionId:s,studentId:v.sid})}
   }catch(e){MH.refresh('education.');snack((e.message||tt('err'))+' '+tt('ewRetry'),'error');return null}
   await MH.refresh('education.');snack(tt('enrolledMsg',{c:v.first+' '+v.last}),'how_to_reg');return true}})}
let EW=null;
ACT.ed_enrollWz=d=>{const a=appById(d.id);if(!a)return;const w=EW=enrollWz(a);if(w.hasDraft())return w.open();const o={};const c=document.querySelector('.ed_ck[data-f="con_signed"]');if(c){o.con=ckV('con_signed');o.dep=ckV('con_dep')}w.open(o)};

/* ===== 3. close (finalize) a grading period ===== */
function cwCheck(term){const out={gr:[],com:[],att:[],attFrom:null};if(!term)return out;const t0=pd(term.startsOn),t1=pd(term.endsOn);
 gbSecs().forEach(s=>{const r=roster(s.id);if(!r.length)return;const A=asgIn(s.id,term);let miss=0;A.forEach(a=>r.forEach(x=>{if(!(GX().sc[a.id]||{})[x.id])miss++}));
  const noA=!A.length;if(miss||noA)out.gr.push({s,miss,noA});const R_=RX();const nc=r.filter(x=>{const e=R_&&R_.entry(x.id,s.id,term.id);return !(e&&e.comment)}).length;if(nc)out.com.push({s,nc,n:r.length})});
 if(acad().length&&AX()){const days=new Set(AX().days);const from=pd(attFrom());const end=t1<today()?t1:today();out.attFrom=t0<from?from:null;
  for(let d=t0<from?from:t0;d<=end;d=addDays(d,1)){if(isOffDay(d))continue;if(!days.has(iso(d)))out.att.push(d)}}
 return out}
const cwTerm=v=>X().terms.find(t_=>t_.id===v.term);
const cwAck=(k,n)=>n?`<div style="margin-top:8px">${ck('cw_'+k,tt('cwAck_'+k),false)}</div>`:'';
function closeWz(){return MH.wizard({id:'education.close',title:tt('closePeriod'),finishLabel:tt('cwFinish'),initial:{},
 steps:[
  {id:'per',title:tt('cwPeriod'),sub:tt('cwPeriodSub'),
   render:(v,e)=>{const T_=X().terms.filter(t_=>!t_.finalizedAt);return T_.length?MH.field({id:'ed_cwT',label:tt('gradingPeriod'),kind:'select',value:v.term,err:e.term,options:T_.map(t_=>[t_.id,t_.name+' · '+t_.schoolYear+' · '+fMD(pd(t_.startsOn))+' – '+fMDY(pd(t_.endsOn))]),autofocus:true})+
    (cwTerm(v)&&pd(cwTerm(v).endsOn)>today()?note('info',et('cwEarly',{d:fMDY(pd(cwTerm(v).endsOn))})):''):MH.emptyView('task_alt',tt('cwNone'),tt('cwNoneSub'))},
   read:v=>({term:MH.val('ed_cwT')??v.term}),
   validate:v=>cwTerm(v)&&!cwTerm(v).finalizedAt?{}:{term:tt('e_pickTerm')},
   summary:v=>{const t_=cwTerm(v);return t_?[[tt('gradingPeriod'),esc(t_.name+' · '+t_.schoolYear)],[tt('ywDates'),esc(fMD(pd(t_.startsOn)))+' – '+esc(fMDY(pd(t_.endsOn)))]]:[]}},
  {id:'gr',title:tt('cwGrades'),sub:tt('cwGradesSub'),
   render:(v,e)=>{const C=cwCheck(cwTerm(v)).gr;return (C.length?list(C.map(c=>row(lead('grading','hi'),esc(c.s.name),c.noA?et('cwNoAsg'):et('cwMiss',{n:c.miss}),'','ed_open',{k:'gb',id:c.s.id,a:'gb'}))):note('check_circle',et('cwGrOk')))+cwAck('gr',C.length)+(e.ack?`<div class="ed_err">${esc(e.ack)}</div>`:'')},
   read:()=>({ackGr:ckV('cw_gr')}),
   validate:v=>cwCheck(cwTerm(v)).gr.length&&!v.ackGr?{ack:tt('e_ack')}:{},
   summary:v=>{const C=cwCheck(cwTerm(v)).gr;return[[tt('cwGrades'),C.length?et('cwIssues',{n:C.length}):et('cwAllGood')]]}},
  {id:'com',title:tt('rcComments'),sub:tt('cwComSub'),
   render:(v,e)=>{const C=cwCheck(cwTerm(v)).com;return (C.length?list(C.map(c=>row(lead('edit_note','md'),esc(c.s.name),et('commentsN',{a:c.n-c.nc,b:c.n}),'','ed_open',{k:'gb',id:c.s.id,a:'gb'}))):note('check_circle',et('cwComOk')))+cwAck('com',C.length)+(e.ack?`<div class="ed_err">${esc(e.ack)}</div>`:'')},
   read:()=>({ackCom:ckV('cw_com')}),
   validate:v=>cwCheck(cwTerm(v)).com.length&&!v.ackCom?{ack:tt('e_ack')}:{},
   summary:v=>{const C=cwCheck(cwTerm(v)).com;return[[tt('rcComments'),C.length?et('cwIssues',{n:C.length}):et('cwAllGood')]]}},
  {id:'att',title:tt('a_att'),sub:tt('cwAttSub'),
   render:(v,e)=>{const C=cwCheck(cwTerm(v));const A=C.att;return (A.length?note('event_busy',et('cwAttMiss',{n:A.length}),'ed_warnn')+`<div class="t-body-m">${esc(A.slice(0,12).map(fMD).join(' · '))}${A.length>12?' '+esc(tt('andMore',{n:A.length-12})):''}</div>`:note('check_circle',et('cwAttOk')))+
    (C.attFrom?`<div class="t-body-s muted" style="margin-top:8px">${et('cwAttWindow',{d:fMDY(C.attFrom)})}</div>`:'')+cwAck('att',A.length)+(e.ack?`<div class="ed_err">${esc(e.ack)}</div>`:'')},
   read:()=>({ackAtt:ckV('cw_att')}),
   validate:v=>cwCheck(cwTerm(v)).att.length&&!v.ackAtt?{ack:tt('e_ack')}:{},
   summary:v=>{const A=cwCheck(cwTerm(v)).att;return[[tt('a_att'),A.length?et('cwAttMiss',{n:A.length}):et('cwAllGood')]]}}],
 review:{render:()=>note('lock',et('cwReview'))},
 onFinish:async v=>{const t_=cwTerm(v);const r=await MH.mutate('EdFinalizeTerm',{id:t_.id},{refresh:['education.'],success:tt('cwDone',{t:t_.name}),icon:'lock'});return r}})}
ACT.ed_closeWz=d=>{if(!needM())return;const miss=['gr','rec','att','com'].filter(k=>!ready(k));if(miss.length){miss.forEach(k=>LD[k]());snack(tt('loadingData'),'hourglass_empty');return}
 const w=closeWz();if(w.hasDraft()&&!d.id)return w.open();const T_=X().terms.filter(t_=>!t_.finalizedAt);const def=T_.find(t_=>t_.id===d.id)||T_.filter(t_=>pd(t_.startsOn)<=today()).pop()||T_[0];w.discard();w.open({term:def?def.id:''})};
ACT.ed_reopen=async(d,el)=>{const t_=X().terms.find(x=>x.id===d.id);if(!t_)return;
 openDlg(head(et('reopenT',{t:t_.name}))+`<div class="dlg-body ed_dlg"><p class="t-body-m">${et('reopenSub')}</p></div>${foot(cancelB()+btn('filled','ed_reopenGo',null,tt('reopen'),{id:t_.id}))}`)};
ACT.ed_reopenGo=(d,el)=>save('EdReopenTerm',{id:d.id},el,tt('reopened'),{icon:'lock_open'});

/* ===== Get started checklist (MH.register onboarding) ===== */
function edOnboarding(){const ok=f=>()=>{const x=X();if(!x){if(MH.can('education','view'))LD.base();return null}return f(x)};
 return[{id:'year',title:tt('ob1'),sub:tt('ob1s'),done:ok(x=>x.terms.length>0),act:'ed_yearWz'},
  {id:'prog',title:tt('ob2'),sub:tt('ob2s'),done:ok(x=>x.programs.length>0),act:'ed_progDlg'},
  {id:'sec',title:tt('ob3'),sub:tt('ob3s'),done:ok(x=>x.sections.length>0),act:'ed_secDlg'},
  {id:'stf',title:tt('ob4'),sub:tt('ob4s'),done:ok(x=>x.staff.length>0),act:'ed_stfDlg'},
  {id:'stu',title:tt('ob5'),sub:tt('ob5s'),done:ok(x=>x.students.length>0),act:'ed_stuDlg'}]}

/* ===== workflows and files on records ===== */
const wfCard=(entity,id,label)=>MH.workflowCard({module:'education',entity,entityId:id,entityLabel:label});
const docs=(entity,id,title,sens,help)=>`<section class="section">${help?`<div class="t-body-s muted" style="margin-bottom:8px">${esc(help)}</div>`:''}${MH.files.attach({module:'education',entity,entityId:id,title,sensitive:!!sens})}</section>`;
const OPENREC={student:['stu','stu'],family:['fam','stu'],class:['sec','acad'],staff:['staff','stf']};
function edOpenRecord(entity,id){if(entity==='application'){st.area='adm';st.stack=[];st.ui.adm='pipe';st.ui.openApp=id;go('education');return}
 const o=OPENREC[entity];if(!o)return;st.area=o[1];st.stack=[{k:o[0],id}];go('education')}
/* an application opened from a workflow item opens once its data is in */
function pendingApp(){const id=st.ui.openApp;if(!id||!ready('adm'))return;st.ui.openApp=null;if(apps().some(a=>a.id===id))setTimeout(()=>appDlg(id),0)}

w({yearWz:['Set up a school year','إعداد عام دراسي'],ywFinish:['Create school year','إنشاء العام الدراسي'],ywYear:['School year','العام الدراسي'],ywYearSub:['Choose the year and its first and last day of school.','اختر العام وأول يوم وآخر يوم دراسي فيه.'],
 ywYearHelp:['School years run July to June','يمتد العام الدراسي من يوليو إلى يونيو'],firstDay:['First day of school','أول يوم دراسي'],lastDay:['Last day of school','آخر يوم دراسي'],ywDates:['Dates','التواريخ'],
 ywHasTerms:['{y} already has {n} grading periods. They are kept, and the next step lets you keep them as they are.','لدى العام {y} بالفعل {n} فترات تقييم. ستبقى كما هي، ويمكنك في الخطوة التالية الإبقاء عليها.'],
 e_yearLong:['A school year can be at most about 13 months long','لا يزيد العام الدراسي على 13 شهرًا تقريبًا'],ywGpSub:['Grades and report cards are worked out for each period.','تُحسب الدرجات والشهادات لكل فترة.'],ywPattern:['How is the year divided?','كيف يُقسَّم العام؟'],
 pat_sem:['2 semesters','فصلان دراسيان'],pat_tri:['3 trimesters','ثلاثة فصول'],pat_qtr:['4 quarters','أربعة أرباع'],ywKeep:['Keep the {n} already set up','الإبقاء على الفترات الـ{n} الحالية'],
 pn_sem:['Semester {n}','الفصل الدراسي {n}'],pn_tri:['Trimester {n}','الفصل {n}'],pn_qtr:['Quarter {n}','الربع {n}'],ywGpHelp:['Dates are split evenly. Move them to fit breaks and Eid holidays.','قُسّمت التواريخ بالتساوي. عدّلها لتناسب العطل وإجازات العيد.'],
 e_overlap:['Start after the previous period ends','ابدأ بعد انتهاء الفترة السابقة'],e_termDup:['{y} already has a period with this name','لدى العام {y} فترة بهذا الاسم'],
 ywPgSub:['Tick each program your masjid runs. You can add more later in Academics.','حدد كل برنامج يقدمه مسجدك. يمكنك إضافة المزيد لاحقًا من الشؤون الأكاديمية.'],ywHave:['Already set up','مُعدّ مسبقًا'],
 pkd_academy:['full-time school, Kindergarten to Grade 8','مدرسة بدوام كامل من الروضة إلى الصف الثامن'],pkd_weekend:['weekend or Sunday school','مدرسة نهاية الأسبوع أو الأحد'],pkd_hifz:['Quran memorization circles','حلقات تحفيظ القرآن'],pkd_adult:['classes for adults','فصول للكبار'],
 e_oneProg:['Tick at least one program to continue','حدد برنامجًا واحدًا على الأقل للمتابعة'],ywNewProgs:['New programs','برامج جديدة'],
 ywClSub:['Classes are made for you. Add teachers, rooms and periods afterwards.','تُنشأ الفصول لك، ثم أضف المعلمين والقاعات والحصص بعد ذلك.'],ywGrades:['Academy grades','صفوف الأكاديمية'],ywSubjects:['Subjects taught in each grade','المواد المقررة في كل صف'],
 ywCapHelp:['Seats per class. Admissions uses this to show open seats.','عدد المقاعد في كل فصل، ويُستخدم في القبول لعرض المقاعد المتاحة.'],ywGroups:['{p}: number of classes','{p}: عدد الفصول'],grpN:['Class {n}','الفصل {n}'],
 ywClsN:['This creates {n} classes. Classes that already exist are skipped.','سيُنشئ هذا {n} فصلًا، وتُتخطّى الفصول الموجودة.'],ywClHelp:['Untick a chip to leave it out.','ألغِ تحديد أي خيار لاستبعاده.'],e_groups:['Enter a number from 0 to 20','أدخل رقمًا من 0 إلى 20'],
 ywClsNew:['New classes','فصول جديدة'],andMore:['and {n} more','و{n} أخرى'],ywTuition:['Tuition','الرسوم الدراسية'],ywTuSub:['Used to suggest invoices in Billing. You can change it any time in Billing settings.','تُستخدم لاقتراح الفواتير في قسم الرسوم، ويمكنك تغييرها في أي وقت من إعداداته.'],
 tuK5:['Annual tuition, K to Grade 5','الرسوم السنوية من الروضة إلى الصف الخامس'],tu68:['Annual tuition, Grades 6 to 8','الرسوم السنوية للصفوف 6 إلى 8'],perStuYear:['Per student, per year','لكل طالب في السنة'],loadingData:['Loading, try again in a moment','جارٍ التحميل، حاول بعد لحظة'],sib2:['Second child discount','خصم الطفل الثاني'],sib3:['Third child and more','خصم الطفل الثالث فأكثر'],
 ywTuHelp:['Discounts apply to each family automatically when invoices are suggested.','تُطبَّق الخصومات على كل أسرة تلقائيًا عند اقتراح الفواتير.'],
 ywReview:['Nothing is saved until you select Create school year. Running it again skips what already exists.','لا يُحفظ شيء حتى تختار «إنشاء العام الدراسي». وعند تشغيله مرة أخرى يتخطى ما هو موجود.'],
 wzPart:['Saved {n} items, then stopped: {e} Select the button again to finish; saved items are skipped.','حُفظ {n} عنصرًا ثم توقف: {e} اختر الزر مرة أخرى للإكمال، وستُتخطّى العناصر المحفوظة.'],
 ywDone:['School year {y} is set up. Next, add teachers and periods to the classes.','أُعدّ العام الدراسي {y}. الخطوة التالية: أضف المعلمين والحصص إلى الفصول.'],
 partSaved:['Saved {n} of {m}, then stopped: {e} Try again to save the rest.','حُفظ {n} من {m} ثم توقف: {e} حاول مرة أخرى لحفظ الباقي.'],
 enrollT:['Enroll {c}','تسجيل {c}'],ewStuSub:['Check the details from the application. They go on the student record.','تحقق من بيانات الطلب، فهي تُنقل إلى سجل الطالب.'],
 ewStatusHelp:['Use Incoming when the student starts in {y} and that year has not begun yet.','اختر «قادم» إذا كان الطالب سيبدأ في {y} ولم يبدأ ذلك العام بعد.'],
 ewFamSub:['Siblings share one family, so billing and pickup stay together.','يتشارك الإخوة أسرة واحدة، فتبقى الرسوم والاستلام معًا.'],newFamilyT:['A new family','أسرة جديدة'],ewFnHelp:['Usually the last name, for example Saleh','عادةً اسم العائلة، مثل صالح'],
 ewMatch:['Suggested: {f} has the same phone number','مقترح: لدى {f} رقم الهاتف نفسه'],relation:['Relationship','صلة القرابة'],tuitionPlan:['Tuition plan','خطة الرسوم'],newFam:['New: {n} family','جديدة: عائلة {n}'],
 ewFamMade:['The family was already created on the last try and will be used.','أُنشئت الأسرة في المحاولة السابقة وستُستخدم.'],ewClsAcad:['{g} classes include the student automatically. Add any weekend, Hifz or other classes here.','تشمل فصول {g} الطالب تلقائيًا. أضف هنا أي فصول لنهاية الأسبوع أو التحفيظ أو غيرها.'],
 ewClsSub:['Choose the classes the student joins.','اختر الفصول التي ينضم إليها الطالب.'],ewNoCls:['No program classes yet','لا فصول للبرامج بعد'],ewNoClsSub:['You can add the student to a class later from the class page.','يمكنك إضافة الطالب إلى فصل لاحقًا من صفحة الفصل.'],
 ewCon:['Contract and deposit','العقد والعربون'],ewConSub:['Enrollment is final once the family has signed and paid the deposit.','يكتمل التسجيل بعد توقيع الأسرة ودفع العربون.'],
 ewDepHelp:['Record the deposit itself in Billing. Upload the signed contract below; no card or bank numbers.','سجّل مبلغ العربون في قسم الرسوم، وارفع العقد الموقّع أدناه دون أرقام بطاقات أو حسابات بنكية.'],appDocs:['Application documents','مستندات الطلب'],
 ewRetry:['Select Enroll again to finish; nothing is created twice.','اختر «تسجيل» مرة أخرى للإكمال، ولن يُنشأ شيء مرتين.'],
 closePeriod:['Close grading period','إغلاق فترة التقييم'],closeShort:['Close','إغلاق'],cwFinish:['Finalize grading period','اعتماد فترة التقييم'],cwPeriod:['Grading period','فترة التقييم'],gradingPeriod:['Grading period','فترة التقييم'],
 cwPeriodSub:['Check that grades, comments and attendance are complete, then finalize so report cards stop changing.','تحقق من اكتمال الدرجات والملاحظات والحضور، ثم اعتمد الفترة حتى لا تتغير الشهادات.'],
 cwEarly:['This period ends on {d}. Finalizing early locks grades now.','تنتهي هذه الفترة في {d}، والاعتماد المبكر يقفل الدرجات الآن.'],cwNone:['Every grading period is finalized','اعتُمدت كل فترات التقييم'],cwNoneSub:['Reopen one in Academics if a grade must change.','أعد فتح فترة من الشؤون الأكاديمية إذا لزم تغيير درجة.'],
 e_pickTerm:['Choose a grading period that is not finalized','اختر فترة تقييم لم تُعتمد'],cwGrades:['Grades','الدرجات'],cwGradesSub:['Classes with scores not entered for this period. Select a class to open its gradebook; your answers here are kept.','الفصول التي لم تُدخل كل درجاتها في هذه الفترة. اختر فصلًا لفتح سجل درجاته، وتبقى إجاباتك هنا محفوظة.'],
 cwNoAsg:['No assignments in this period','لا واجبات في هذه الفترة'],cwMiss:['{n} scores not entered','{n} درجات لم تُدخل'],cwGrOk:['Every class has its scores entered.','أُدخلت درجات كل الفصول.'],
 cwAck_gr:['Finalize anyway. Scores not entered do not count toward the grade.','الاعتماد على أي حال، فالدرجات غير المدخلة لا تُحتسب.'],cwAck_com:['Finalize anyway. Report cards print without those comments.','الاعتماد على أي حال، وتُطبع الشهادات دون تلك الملاحظات.'],
 cwAck_att:['Finalize anyway. Those days stay without attendance.','الاعتماد على أي حال، وتبقى تلك الأيام دون حضور.'],e_ack:['Fix these first, or tick the box to finalize anyway','أصلح هذه أولًا، أو حدد المربع للاعتماد على أي حال'],
 cwIssues:['{n} classes to check','{n} فصول تحتاج إلى مراجعة'],cwAllGood:['Complete','مكتمل'],cwComSub:['Students still waiting for a report card comment.','الطلاب الذين لم تُكتب ملاحظات شهاداتهم بعد.'],cwComOk:['Every student has a comment in every class.','لكل طالب ملاحظة في كل فصل.'],
 cwAttSub:['School days in this period with no daily attendance for the Academy.','أيام الدراسة في هذه الفترة التي لم يُسجَّل فيها الحضور اليومي للأكاديمية.'],cwAttMiss:['{n} school days without attendance','{n} أيام دراسية دون حضور'],cwAttOk:['Daily attendance was taken every school day.','سُجّل الحضور اليومي في كل أيام الدراسة.'],
 cwAttWindow:['Days before {d} are not checked here; review them in Attendance reports.','لا تُفحص هنا الأيام قبل {d}، فراجعها في تقارير الحضور.'],
 cwReview:['Finalizing locks scores, assignments and report card comments for these dates. An Education manager can reopen the period.','يقفل الاعتماد الدرجات والواجبات وملاحظات الشهادات لهذه التواريخ، ويمكن لمدير التعليم إعادة فتح الفترة.'],
 cwDone:['{t} is finalized. Report cards are ready to print.','اعتُمدت {t}، والشهادات جاهزة للطباعة.'],finalized:['Finalized','معتمدة'],finalizedOn:['Finalized {d}','اعتُمدت {d}'],reopenT:['Reopen {t}?','إعادة فتح {t}؟'],
 reopenSub:['Teachers can change scores and comments again. Report cards already printed may no longer match.','سيتمكن المعلمون من تغيير الدرجات والملاحظات مجددًا، وقد لا تطابق الشهادات المطبوعة سابقًا.'],reopened:['Grading period reopened','أُعيد فتح فترة التقييم'],
 lockedNote:['{t} is finalized, so its grades and comments are locked. An Education manager can reopen it in Academics.','اعتُمدت {t}، لذا قُفلت درجاتها وملاحظاتها. يمكن لمدير التعليم إعادة فتحها من الشؤون الأكاديمية.'],
 e_dueLocked:['{t} is finalized. Pick a due date outside it, or ask a manager to reopen it.','اعتُمدت {t}. اختر تاريخ تسليم خارجها أو اطلب من المدير إعادة فتحها.'],
 ob1:['Set up the school year','إعداد العام الدراسي'],ob1s:['Grading periods, programs, classes and tuition in one guided flow','فترات التقييم والبرامج والفصول والرسوم في خطوات موجّهة'],ob2:['Add your programs','إضافة برامجك'],ob2s:['Academy, weekend school, Hifz or adult classes','الأكاديمية أو مدرسة نهاية الأسبوع أو التحفيظ أو فصول الكبار'],
 ob3:['Add classes','إضافة الفصول'],ob3s:['Each class has a teacher, room and period','لكل فصل معلم وقاعة وحصة'],ob4:['Add teachers and staff','إضافة المعلمين والموظفين'],ob4s:['Teachers can then be assigned to classes','ليمكن بعد ذلك إسنادهم إلى الفصول'],
 ob5:['Add the first family and student','إضافة أول أسرة وطالب'],ob5s:['Or enroll an accepted applicant from Admissions','أو سجّل متقدمًا مقبولًا من القبول'],
 stuDocs:['Student documents','مستندات الطالب'],stuDocsHelp:['Birth certificate, immunization record, previous report cards, IEP or 504 plan. Upload the file; never type ID numbers.','شهادة الميلاد وسجل التطعيم والشهادات السابقة وخطة الدعم الفردية. ارفع الملف ولا تكتب أرقام الهوية.'],
 famDocs:['Family documents','مستندات الأسرة'],famDocsHelp:['Enrollment contract, tuition agreement, custody order. Never card or bank numbers.','عقد التسجيل واتفاقية الرسوم وأمر الحضانة، دون أرقام بطاقات أو حسابات بنكية.'],
 stfDocs:['Staff documents','مستندات الموظف'],stfDocsHelp:['Teaching credential, fingerprint clearance letter, TB result, training certificates.','رخصة التدريس وخطاب التصريح بالبصمات ونتيجة فحص السل وشهادات التدريب.'],
 secDocs:['Class files','ملفات الفصل'],secDocsHelp:['Syllabus, reading list, seating chart.','الخطة الدراسية وقائمة القراءة ومخطط الجلوس.'],st_docs:['Documents','المستندات']});
