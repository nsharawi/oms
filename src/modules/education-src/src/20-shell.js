/* ---------- navigation shell ---------- */
const AREAS=[['dash','space_dashboard'],['adm','how_to_reg'],['stu','groups'],['acad','account_tree'],['sch','calendar_view_week'],['att','fact_check'],['gb','grading'],['rc','workspace_premium'],
 ['beh','emoji_events'],['hz','auto_stories'],['stf','badge'],['bill','payments'],['com','campaign'],['cal','calendar_month'],['dis','directions_car'],['rep','bar_chart'],['ca','gavel']];
const SOON=new Set();
const AV={},PG={},ACT={},SEGH={};
const top=()=>st.stack[st.stack.length-1];
const areaBadge=k=>{try{if(k==='adm'&&ready('adm'))return ready('adm').edApplications.filter(a=>a.stage==='new').length}catch(e){}return 0};
function navSide(){return `<nav class="ed_side" aria-label="${et('sections')}">${AREAS.map(([k,ic])=>{const n=areaBadge(k);return `<button class="ed_sn st ${st.area===k?'on':''}" data-act="ed_area" data-v="${k}" aria-current="${st.area===k?'page':'false'}">${ms(ic)}<span class="l">${et('a_'+k)}</span>${n?`<span class="badge num">${n}</span>`:''}</button>`}).join('')}</nav>`}
function navChips(){return `<div class="chips ed_navchips" role="navigation" aria-label="${et('sections')}">${AREAS.map(([k,ic])=>`<button class="chip st ${st.area===k?'on':''}" data-act="ed_area" data-v="${k}" id="ed_nav_${k}">${ms(ic)}${et('a_'+k)}</button>`).join('')}</div>`}
const backBar=(title,sub='',extra='')=>`<div class="ed_backbar"><button class="icon-btn st" data-act="ed_back" aria-label="${et('back')}">${ms('arrow_back','flip')}</button><div class="ed_bt"><h2 class="t-title-l ed_h">${title}</h2>${sub?`<div class="t-body-m muted">${sub}</div>`:''}</div>${extra?`<div class="btn-row">${extra}</div>`:''}</div>`;
const areaHead=(k,extra='',sub='')=>`<div class="ed_ah"><div><h2 class="t-headline ed_h">${et('a_'+k)}</h2>${sub?`<div class="t-body-m muted">${sub}</div>`:''}</div>${extra?`<div class="btn-row">${extra}</div>`:''}</div>`;
const E=(c,...a)=>c?a.join(''):'';/* render actions only when the user may perform them */
function shellView(){if(!MH.can('education','view'))return MH.noAccessView();
 const pg=top();let body=need('base');
 if(!body){try{body=pg?PG[pg.k](pg):SOON.has(st.area)?areaHead(st.area)+soon():AV[st.area]()}catch(e){console.error(e);body=MH.errorView({message:tt('err')},'ed_retry')}}
 return `<div class="ed_wrap"><div class="ed_top"><div class="ph-back"><button class="icon-btn st" data-act="go" data-v="departments" aria-label="${et('back')}">${ms('arrow_back','flip')}</button><h1 class="t-headline ed_h">${esc(t('mod_education'))}</h1></div>
 <div class="btn-row ed_topr">${curYearTag()}</div></div>
 <div class="ed_shell">${navSide()}<div class="ed_main">${navChips()}${body}</div></div></div>`}
const curYearTag=()=>{const x=X();const tm=x&&curTerm();return tm?`<span class="tag neutral">${ms('event')}${esc(tm.schoolYear)} · ${esc(tm.name)}</span>`:''};
ACT.ed_area=d=>{st.area=d.v;st.stack=[];if(MH.view!=='education')go('education');else{render();window.scrollTo(0,0)}};
ACT.ed_go=d=>{closeDlg();st.area=d.v;st.stack=[];if(d.t)st.ui[d.v]=d.t;go('education')};
ACT.ed_back=()=>{st.stack.pop();render();window.scrollTo(0,0)};
ACT.ed_open=d=>{closeDlg();if(d.r==='1')st.stack=[];if(d.a)st.area=d.a;st.stack.push({k:d.k,id:d.id,x:d.x});if(MH.view!=='education')go('education');else{render();window.scrollTo(0,0)}};
ACT.ed_ui=d=>{st.ui[d.k]=d.v;render()};
ACT.ed_retry=()=>{MH.invalidate('education.');render()};
const ui=(k,def)=>st.ui[k]??def;
const tabsK=(k,opts,v)=>tabsH('ed_ui',opts,v).replace(/data-act="ed_ui"/g,`data-act="ed_ui" data-k="${k}"`);
const chipsK=(k,opts,v)=>chips('ed_ui',opts,v).replace(/data-act="ed_ui"/g,`data-act="ed_ui" data-k="${k}"`);
ACT.ed_seg=(d,el)=>{el.parentNode.querySelectorAll('button').forEach(b=>{b.classList.toggle('on',b===el);b.setAttribute('aria-checked',b===el)});if(el.closest('#ed_attList'))attSum();const f=el.parentNode.dataset.f;if(SEGH[f])SEGH[f](d.v)};
ACT.ed_ck=(d,el)=>{const on=el.getAttribute('aria-checked')!=='true';el.setAttribute('aria-checked',on);const c=el.querySelector('.cb');c.classList.toggle('on',on);c.innerHTML=on?ms('check'):''};
ACT.ed_print=()=>{try{window.print()}catch(e){}};
/* ---------- dashboard ---------- */
function attnItems(){const A_=[];const x=X();if(!x)return A_;const schoolDay=!isOffDay(today());
 const AXd=AX();if(AXd&&schoolDay){const nt=grades().filter(g=>inGrade(g).length&&!inGrade(g).some(s=>(AXd.day[s.id]||{})[iso(today())]));if(nt.length)A_.push({icon:'fact_check',tone:'md',title:tt('attNotTaken',{n:nt.length}),sub:nt.map(gName).join(' · '),tag:{tone:'warn',label:tt('today')},act:'ed_go',data:{v:'att'}})}
 const R_=RX();if(R_){const oc=R_.cov.filter(c=>c.day===iso(today())&&c.status==='open');if(oc.length)A_.push({icon:'person_alert',tone:'hi',title:tt('subsNeededN',{n:oc.length}),sub:oc.map(c=>sec(c.sec)?sec(c.sec).name:'').filter(Boolean).join(' · '),tag:{tone:'bad',label:tt('today')},act:'ed_go',data:{v:'stf',t:'subs'}})}
 const ch=chronicList();if(ch.length)A_.push({icon:'trending_down',tone:'hi',title:tt('chronicN',{n:ch.length}),sub:tt('chronicSub',{p:x.set.chronicPct}),tag:{tone:'bad',label:tt('alert')},act:'ed_go',data:{v:'att',t:'chronic'}});
 if(SX()){const im=acad().filter(s=>!immStatus(s).ok);if(im.length)A_.push({icon:'vaccines',tone:'hi',title:tt('immN',{n:im.length}),sub:tt('immSub'),tag:{tone:'bad',label:tt('health')},act:'ed_go',data:{v:'stu',t:'health'}});
  const sc=x.staff.filter(s=>s.active&&staffIssues(s).length);if(sc.length)A_.push({icon:'badge',tone:'md',title:tt('staffCompN',{n:sc.length}),sub:tt('staffCompSub'),tag:{tone:'warn',label:tt('a_ca')},act:'ed_go',data:{v:'stf',t:'comp'}})}
 const ad=ready('adm');if(ad){const n=ad.edApplications.filter(a=>a.stage==='new').length;if(n)A_.push({icon:'how_to_reg',tone:'pri',title:tt('appsN',{n}),sub:tt('a_adm'),tag:{tone:'info',label:tt('review')},act:'ed_go',data:{v:'adm'}})}
 if(BX()){const col=BX().fams.filter(f=>['d60','d90'].includes(collStage(f)));if(col.length)A_.push({icon:'receipt_long',tone:'hi',title:tt('collN',{n:col.length}),sub:usd(sum(col.map(f=>BX().acct(f).bal))),tag:{tone:'bad',label:tt('pastDue')},act:'ed_go',data:{v:'bill',t:'coll'}})}
 return A_}
const bellName=k=>/^p\d/.test(k)?tt('periodN',{n:k.slice(1)}):tt('bell_'+k);
const setupSteps=()=>{const x=X();return[['prog',x.programs.length,'account_tree','acad','prog',canM()],['sec',x.sections.length,'class','acad','sec',canE()],['term',x.terms.length,'date_range','acad','yr',canM()],['stu',x.students.length,'groups','stu','dir',canE()],['stf',x.staff.length,'badge','stf','dir',canE()]]};
AV.dash=()=>{['att','adm','bill','com','rec','sens'].forEach(k=>LD[k]());const x=X();const ac=acad();const steps=setupSteps();const fresh=steps.some(s=>!s[1]);
 const AXd=AX();const td=iso(today());const tk=AXd?ac.filter(s=>(AXd.day[s.id]||{})[td]):[];const pres=tk.filter(s=>'PT'.includes(AXd.day[s.id][td])).length;
 const ar=BX()?sum(BX().fams.map(f=>Math.max(0,BX().acct(f).bal))):null;const ad=ready('adm');const ev=ready('com')?ready('com').edEvents.filter(e=>pd(e.endsOn||e.startsOn)>=today()).slice(0,5):[];
 return areaHead('dash','',esc(fFull(today())))+
 (fresh?card(`<div class="t-title-m">${et('setupT')}</div><div class="t-body-m muted" style="margin:4px 0 12px">${et('setupSub')}</div>${list(steps.map(([k,n,ic,a,tab,can_])=>row(lead(n?'check_circle':ic,n?'pri':'lo'),et('step_'+k),n?et('stepDone',{n}):et('stepTodo'),n?tg('ok',tt('done')):(can_?btn('tonal','ed_go',null,tt('start'),{v:a,t:tab}):tg('neutral',tt('askAdmin'))))))}`)+'<div style="height:16px"></div>':'')+
 statTiles([['groups',active().length,tt('activeStu')],['fact_check',tk.length?pct(pres,tk.length)+'%':'—',tt('presentToday')],['account_balance_wallet',ar==null?'—':usd(ar),tt('arTotal')],['how_to_reg',ad?ad.edApplications.filter(a=>!['enrolled'].includes(a.stage)&&a.decision!=='declined').length:'—',tt('inPipeline')]])+`
 <div class="cols"><section class="section">${secH(et('needsAttn'))}${list(attnItems().map(li))||MH.emptyView('task_alt',tt('allClear'),tt('allClearSub'))}</section>
 ${hasAcademy()?`<section class="section">${secH(et('bellToday'),btn('text','ed_area','calendar_view_week',tt('a_sch'),{v:'sch'}))}<div class="list ed_bell">${BELL.map(b=>`<div class="li ed_bl ${b[0]==='dh'?'dh':''}"><span class="num t-label-l ed_bt1">${b[1]}${b[2]?'–'+b[2]:''}</span><span class="grow t-body-m">${b[0]==='dh'?ms('mosque','sm')+' ':''}${esc(bellName(b[0]))}</span></div>`).join('')}</div></section>`:''}</div>
 <section class="section">${secH(et('upcoming'),btn('text','ed_area','calendar_month',tt('a_cal'),{v:'cal'}))}${list(ev.map(e=>li({date:pd(e.startsOn),title:e.title,sub:tt('ek_'+e.kind)})))||MH.emptyView('event',tt('noEvents'),tt('noEventsSub'),E(canE(),btn('tonal','ed_evDlg','add',tt('addEvent'))))}</section>
 ${canE()?`<section class="section">${secH(et('quick'))}<div class="ed_qa">${[['ed_take','fact_check','takeAtt'],['ed_newApp','person_add','newApp'],['ed_payDlg','add_card','recordPay'],['ed_incDlg','report','logInc'],['ed_annDlg','campaign','newAnn'],['ed_stuDlg','person_add','addStu']].map(([a,i,k])=>`<button class="ed_qb st" data-act="${a}">${ms(i)}<span>${et(k)}</span></button>`).join('')}</div></section>`:''}`};
w({sections:['Education sections','أقسام التعليم'],back:['Back','رجوع'],err:['This page could not load.','تعذر تحميل هذه الصفحة.'],
 a_dash:['Dashboard','لوحة المتابعة'],a_adm:['Admissions','القبول والتسجيل'],a_stu:['Students','الطلاب'],a_acad:['Academics','الشؤون الأكاديمية'],a_sch:['Master schedule','الجدول الرئيسي'],a_att:['Attendance','الحضور والغياب'],a_gb:['Gradebook','سجل الدرجات'],
 a_rc:['Academic records','السجلات الأكاديمية'],a_beh:['Behavior','السلوك'],a_hz:['Hifz','التحفيظ'],a_stf:['Staff','الموظفون'],a_bill:['Billing','الرسوم والفواتير'],a_com:['Communication','التواصل'],
 a_cal:['Calendar','التقويم'],a_dis:['Dismissal','الانصراف'],subsNeededN:['{n} classes need a substitute today','{n} حصص تحتاج إلى معلم بديل اليوم'],a_rep:['Reports','التقارير'],a_ca:['California compliance','الامتثال لقوانين كاليفورنيا'],
 attNotTaken:['Daily attendance not taken for {n} grades','لم يُسجَّل الحضور اليومي في {n} صفوف'],review:['Review','مراجعة'],
 chronicN:['{n} students chronically absent','{n} طلاب غيابهم مزمن'],chronicSub:['Absent {p}% or more of recorded school days','غابوا {p}% أو أكثر من أيام الدراسة المسجلة'],alert:['Alert','تنبيه'],immN:['{n} students with incomplete immunizations','{n} طلاب سجلات تطعيمهم غير مكتملة'],immSub:['Follow up before the due date','تجب المتابعة قبل الموعد المحدد'],health:['Health','الصحة'],
 appsN:['{n} new applications to review','{n} طلبات التحاق جديدة للمراجعة'],collN:['{n} families 31+ days past due','{n} أسر متأخرة أكثر من 30 يومًا'],pastDue:['Past due','متأخر السداد'],staffCompN:['{n} staff with compliance items','{n} موظفين لديهم متطلبات امتثال'],staffCompSub:['Fingerprints, training or TB screening','البصمات أو التدريب أو فحص السل'],
 activeStu:['Active students','الطلاب النشطون'],presentToday:['Present today','الحضور اليوم'],arTotal:['Tuition outstanding','الرسوم المستحقة'],inPipeline:['Applications in progress','طلبات قيد المعالجة'],
 needsAttn:['Needs attention','يحتاج إلى متابعة'],allClear:['Nothing needs attention','لا شيء يحتاج إلى متابعة'],allClearSub:['Attendance, health, admissions and billing are up to date.','الحضور والصحة والقبول والرسوم كلها محدّثة.'],bellToday:['Bell schedule','جدول الأجراس'],upcoming:['Coming up','قادم'],quick:['Quick actions','إجراءات سريعة'],periodN:['Period {n}','الحصة {n}'],
 bell_rec:['Recess','الاستراحة'],bell_lun:['Lunch','الغداء'],bell_dh:['Dhuhr prayer in congregation','صلاة الظهر جماعة'],bell_dis:['Dismissal and carpool','الانصراف وطابور السيارات'],
 ek_acad:['Academic','أكاديمي'],ek_event:['School event','فعالية مدرسية'],ek_admin:['Administration','إداري'],ek_isl:['Islamic calendar','التقويم الهجري'],ek_off:['No school','لا دراسة'],
 setupT:['Set up your school','إعداد مدرستك'],setupSub:['Education starts empty for a new organization. Add these in order; each list explains what goes there.','يبدأ قسم التعليم فارغًا للمؤسسة الجديدة. أضف هذه بالترتيب؛ وكل قائمة توضح ما يوضع فيها.'],
 step_prog:['Programs (Academy, Sunday School, Hifz…)','البرامج (الأكاديمية، مدرسة الأحد، التحفيظ…)'],step_sec:['Classes with teachers and periods','الفصول مع المعلمين والحصص'],step_term:['Grading periods','فترات التقييم'],step_stu:['Families and students','الأسر والطلاب'],step_stf:['Staff','الموظفون'],
 stepDone:['{n} added','أُضيف {n}'],stepTodo:['Not added yet','لم يُضف بعد'],start:['Start','ابدأ'],askAdmin:['Ask an Education manager','اطلب من مدير التعليم'],done:['Done','تم'],
 noEvents:['No upcoming events','لا فعاليات قادمة'],noEventsSub:['Add holidays, Eid breaks and school events to the calendar.','أضف العطل وإجازات العيد والفعاليات المدرسية إلى التقويم.']});
