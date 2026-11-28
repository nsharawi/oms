/* ---------- reference lists (configuration, not sample data) ---------- */
const st=MH.state.education={area:'dash',stack:[],ui:{}};
MH.onOrgChange(()=>{st.area='dash';st.stack=[];st.ui={}});
const ORD=['الروضة','الصف الأول','الصف الثاني','الصف الثالث','الصف الرابع','الصف الخامس','الصف السادس','الصف السابع','الصف الثامن'];
const GR=[0,1,2,3,4,5,6,7,8];
const gName=g=>g==null?'':L(g===0?P('Kindergarten',ORD[0]):P('Grade '+g,ORD[g]||'الصف '+g));
const gShort=g=>g===0?(MH.lang==='ar'?'روضة':'K'):String(g);
const COURSES=[['QUR','Quran','القرآن الكريم','menu_book',1],['ARB','Arabic','اللغة العربية','translate',1],['ISL','Islamic Studies','التربية الإسلامية','mosque',1],['ELA','English Language Arts','اللغة الإنجليزية','auto_stories'],
 ['MTH','Math','الرياضيات','calculate'],['SCI','Science','العلوم','science'],['SST','Social Studies','الدراسات الاجتماعية','public'],['PEA','PE and Art','التربية البدنية والفنية','sports_soccer'],['OTH','Other','أخرى','category']].map(([id,en,ar,icon,isl])=>({id,name:P(en,ar),icon,isl:!!isl}));
const course=id=>COURSES.find(c=>c.id===id)||COURSES[COURSES.length-1];
const PKINDS=['academy','weekend','hifz','adult','other'];
const PKICON={academy:'school',weekend:'wb_sunny',hifz:'auto_stories',adult:'local_library',other:'category'};
const BELL=[['p1','8:00','8:40'],['p2','8:45','9:25'],['p3','9:30','10:10'],['rec','10:10','10:25'],['p4','10:25','11:05'],['p5','11:10','11:50'],['lun','11:50','12:20'],['dh','12:20','12:40'],['p6','12:45','1:25'],['p7','1:30','2:10'],['p8','2:15','2:55'],['dis','3:00','']];
const PER=[1,2,3,4,5,6,7,8];
const ACODES=['P','T','E','U'];const ATONE={P:'ok',T:'warn',E:'info',U:'bad'};
const CATN={rec:P('Recitation','التلاوة'),mem:P('Memorization','الحفظ'),par:P('Participation','المشاركة'),prj:P('Projects','المشاريع'),hw:P('Homework','الواجبات'),cw:P('Classwork','الأعمال الصفية'),qz:P('Quizzes','الاختبارات القصيرة'),ts:P('Tests','الاختبارات')};
const DEFW={QUR:{rec:40,mem:40,par:20},PEA:{par:70,prj:30},ISL:{hw:20,cw:30,qz:20,ts:30},ARB:{hw:20,cw:30,qz:20,ts:30},def:{hw:20,cw:20,qz:25,ts:35}};
const weightsOf=s=>{const w0=s&&s.weights&&typeof s.weights==='object'?s.weights:null;return w0&&Object.keys(w0).length?w0:(DEFW[s&&s.subject]||DEFW.def)};
const LETTERS=[[93,'A'],[90,'A-'],[87,'B+'],[83,'B'],[80,'B-'],[77,'C+'],[73,'C'],[70,'C-'],[67,'D+'],[60,'D'],[0,'F']];
const letter=p=>p==null?'—':LETTERS.find(([m])=>p>=m)[1];
const SBG=[[90,4],[75,3],[60,2],[0,1]];const sbgOf=p=>p==null?'—':SBG.find(([m])=>p>=m)[1];
const SBGN={4:P('Exceeds standard','يتجاوز المعيار'),3:P('Meets standard','يحقق المعيار'),2:P('Approaching standard','يقترب من المعيار'),1:P('Beginning','في البداية')};
const IMMS=[['dtap',5,P('DTaP / Tdap / Td','الخناق والكزاز والسعال الديكي')],['polio',4,P('Polio','شلل الأطفال')],['hepb',3,P('Hepatitis B','التهاب الكبد B')],['mmr',2,P('MMR (measles, mumps, rubella)','الحصبة والنكاف والحصبة الألمانية')],['var',2,P('Varicella (chickenpox)','الحماق (جدري الماء)')],['tdap',1,P('Tdap booster (7th grade)','جرعة Tdap المعززة (الصف السابع)')]];
const BCAT={dis:P('Disruption','إخلال بالنظام'),res:P('Disrespect','عدم الاحترام'),uni:P('Uniform','الزي المدرسي'),tec:P('Device misuse','سوء استخدام الأجهزة'),bul:P('Bullying','التنمر'),fig:P('Physical aggression','عدوان جسدي'),tar:P('Repeated tardiness','التأخر المتكرر')};
const BACT={war:P('Verbal warning','تنبيه شفهي'),con:P('Parent conference','اجتماع مع ولي الأمر'),det:P('Lunch detention','حجز وقت الغداء'),ref:P('Counselor referral','إحالة إلى المرشد'),sus:P('One-day suspension','إيقاف ليوم واحد')};
const BLOC={cls:P('Classroom','الفصل'),yrd:P('Playground','الملعب'),lun:P('Lunch area','منطقة الغداء'),mus:P('Musalla','المصلى'),hal:P('Hallway','الممر'),bus:P('Carpool line','طابور السيارات')};
const MCAT={adb:P('Excellent adab','أدب رفيع'),hlp:P('Helping others','مساعدة الآخرين'),eff:P('Outstanding effort','جهد متميز'),lead:P('Leadership','القيادة'),qur:P('Quran excellence','التميز في القرآن'),cln:P('Keeping the masjid clean','المحافظة على نظافة المسجد')};
const QUAL={ex:P('Excellent','ممتاز'),gd:P('Good','جيد'),nw:P('Needs review','يحتاج مراجعة')};
const MILES=[[1,P('First juz completed','إتمام أول جزء')],[3,P('Three juz','ثلاثة أجزاء')],[5,P('Five juz','خمسة أجزاء')],[10,P('Ten juz (one third)','عشرة أجزاء (الثلث)')],[15,P('Fifteen juz (half)','خمسة عشر جزءًا (النصف)')],[20,P('Twenty juz','عشرون جزءًا')],[30,P('Khatm: whole Quran memorized','الختمة: حفظ القرآن كاملًا')]];
const PLANS=['annual','p10','p12','none'];
const DEF_SET={tuitionK5Cents:780000,tuition68Cents:840000,sibling2Pct:10,sibling3Pct:15,chronicPct:10};
const schoolYearOf=d=>{const y=d.getFullYear(),m=d.getMonth();const a=m>=6?y:y-1;return a+'-'+String(a+1).slice(2)};
const nextYear=()=>{const a=+schoolYearOf(today()).slice(0,4)+1;return a+'-'+String(a+1).slice(2)};
/* ---------- data access: every read goes through a loader, every write through MH.mutate ---------- */
const canE=()=>MH.can('education','edit'),canM=()=>MH.can('education','manage');
const attFrom=()=>iso(addDays(today(),-180));
const QY={base:()=>MH.db.q('EdBase',{}),adm:()=>MH.db.q('EdAdmissions',{}),att:()=>MH.db.q('EdAttendance',{from:attFrom(),to:iso(addDays(today(),60))}),gr:()=>MH.db.q('EdGrades',{}),hz:()=>MH.db.q('EdHifz',{}),
 bill:()=>MH.db.q('EdBilling',{}),com:()=>MH.db.q('EdComms',{}),rec:()=>MH.db.q('EdRecords',{}),sens:()=>MH.db.q('EdSensitive',{})};
/* After a write, reload the reads already in use but keep showing their current data until the new data arrives.
   Throwing the cache away instead blanks the whole page with a spinner and makes buttons disappear under the user's finger. */
const USED=new Set();const LD={};
Object.keys(QY).forEach(k=>LD[k]=o=>{if(k==='sens'&&!canE())return null;USED.add(k);return MH.loader('education.'+k,QY[k],o)});
MH.onOrgChange(()=>USED.clear());
/* the core MH.refresh does exactly this now (keeps data on screen, re-renders when the new data is in); keys narrow it to some reads */
function refresh(keys){if(!keys)return MH.refresh('education.');return Promise.all(keys.filter(k=>USED.has(k)).map(k=>MH.refresh('education.'+k)))}
/* returns a loading / error view while any of the named reads is not ready, otherwise '' */
function need(...ks){for(const k of ks){const l=LD[k]();if(!l)continue;if(l.status==='error'&&!l.data)return MH.errorView(l.error,'ed_retry');if(!l.data)return MH.loadingView()}return ''}
const ready=k=>{const l=LD[k]();return l&&l.data?l.data:null};
const MEMO={};const memo=(k,src,fn)=>{if(!src)return null;const m=MEMO[k];if(m&&m.src===src)return m.v;const v=fn(src);MEMO[k]={src,v};return v};
/* indexes over the base data */
function X(){return memo('x',ready('base'),b=>{
 const by=a=>Object.fromEntries(a.map(x=>[x.id,x]));
 const families=b.edFamilies.map(f=>({...f}));const F=by(families);
 const guardians=b.edGuardians.map(g=>({...g,fam:g.family.id}));
 const students=b.edStudents.map(s=>({...s,fam:s.family.id,name:s.firstName+' '+s.lastName}));const S=by(students);
 const programs=b.edPrograms;const PR=by(programs);
 const staff=b.edStaffMembers;const SF=by(staff);
 const sections=b.edSections.map(s=>({...s,prog:s.program.id,tch:s.teacher?s.teacher.id:null}));const SE=by(sections);
 const links=b.edSectionStudents.map(x=>({sec:x.section.id,stu:x.student.id}));
 families.forEach(f=>{f.g=guardians.filter(g=>g.fam===f.id);f.kids=students.filter(s=>s.fam===f.id)});
 return {set:{...DEF_SET,...(b.edSettings[0]||{})},terms:b.edTerms,programs,PR,staff,SF,sections,SE,links,families,F,guardians,students,S}})}
const stu=id=>(X()||{S:{}}).S[id];const fam=id=>(X()||{F:{}}).F[id];const sec=id=>(X()||{SE:{}}).SE[id];const prog=id=>(X()||{PR:{}}).PR[id];const staffBy=id=>id?(X()||{SF:{}}).SF[id]:null;
const isAcad=s=>s&&s.prog&&prog(s.prog)&&prog(s.prog).kind==='academy'&&s.gradeLevel!=null;
const active=()=>X().students.filter(s=>s.status==='active');
const acad=()=>active().filter(s=>s.gradeLevel!=null);
const inGrade=g=>acad().filter(s=>s.gradeLevel===g);
const grades=()=>GR.filter(g=>inGrade(g).length||X().sections.some(s=>s.gradeLevel===g));
const roster=id=>{const s=sec(id);if(!s)return[];if(isAcad(s))return inGrade(s.gradeLevel);const ids=new Set(X().links.filter(l=>l.sec===id).map(l=>l.stu));return active().filter(x=>ids.has(x.id))};
const stuSecs=sid=>X().links.filter(l=>l.stu===sid).map(l=>sec(l.sec)).filter(Boolean);
const stuProgs=s=>{const ps=new Set(stuSecs(s.id).map(x=>x.prog));if(s.gradeLevel!=null)X().programs.filter(p=>p.kind==='academy').forEach(p=>ps.add(p.id));return[...ps].map(prog).filter(Boolean)};
const stuLine=s=>[s.gradeLevel!=null?gName(s.gradeLevel):'',...stuSecs(s.id).map(x=>x.name)].filter(Boolean).join(' · ')||tt('noClass');
const famName=f=>f?tt('famOf',{n:f.name}):'';
const hzSections=()=>X().sections.filter(s=>prog(s.prog)&&prog(s.prog).kind==='hifz');
const hzStu=()=>{const ids=new Set(X().links.filter(l=>hzSections().some(s=>s.id===l.sec)).map(l=>l.stu));return active().filter(s=>ids.has(s.id))};
/* attendance index: by student → {day → code} for the daily register; by section → {day → {student → code}} */
function AX(){return memo('att',ready('att'),a=>{const day={},ses={};a.edAttendanceRows.forEach(r=>{const sid=r.student.id;if(r.scope==='day')(day[sid]=day[sid]||{})[r.day]=r.code;else{((ses[r.scope]=ses[r.scope]||{})[r.day]=ses[r.scope][r.day]||{})[sid]=r.code}});
 const days=[...new Set(a.edAttendanceRows.filter(r=>r.scope==='day').map(r=>r.day))].sort();return{day,ses,days}})}
const attCount=sid=>{const A=AX();const c={P:0,T:0,E:0,U:0,n:0};if(!A)return c;const m=A.day[sid]||{};for(const d in m){c[m[d]]++;c.n++}return c};
const absRate=sid=>{const c=attCount(sid);return c.n?(c.E+c.U)/c.n*100:0};
const chronicList=()=>AX()?acad().filter(s=>attCount(s.id).n>=5&&absRate(s.id)>=X().set.chronicPct):[];
/* gradebook index */
function GX(){return memo('gr',ready('gr'),g=>{const asg=g.edAssignments.map(a=>({...a,sec:a.section.id,due:pd(a.dueOn)}));const sc={};g.edScores.forEach(x=>{(sc[x.assignment.id]=sc[x.assignment.id]||{})[x.student.id]=x});return{asg,sc}})}
const termOf=d=>X().terms.find(x=>d>=pd(x.startsOn)&&d<=pd(x.endsOn));
const curTerm=()=>termOf(today())||X().terms.filter(x=>pd(x.endsOn)<today()).pop()||X().terms[0]||null;
const asgIn=(secId,term)=>GX().asg.filter(a=>a.sec===secId&&(!term||(a.due>=pd(term.startsOn)&&a.due<=pd(term.endsOn))));
function grade(secId,sid,term){const s=sec(secId);const W_=weightsOf(s);let tw=0,tot=0;const A=asgIn(secId,term).filter(a=>a.due<=today());
 Object.keys(W_).forEach(c=>{let e=0,p=0;A.filter(a=>a.category===c).forEach(a=>{const x=(GX().sc[a.id]||{})[sid];if(!x||x.flag==='exempt'||x.score==null)return;e+=x.score;p+=a.points});if(p){tw+=W_[c];tot+=W_[c]*e/p}});return tw?tot/tw*100:null}
const mark=(secId,sid,term)=>{const s=sec(secId);const p=grade(secId,sid,term);return s&&s.gradeLevel!=null&&s.gradeLevel<=2?String(sbgOf(p)):letter(p)};
/* billing index */
function BX(){return memo('bill',ready('bill'),b=>{const inv=b.edInvoices.filter(i=>i.status!=='void').map(i=>({...i,fam:i.family.id,net:i.amountCents-i.discountCents-i.aidCents,due:pd(i.dueOn)}));const pay=b.edPayments.map(p=>({...p,fam:p.family.id}));
 const by={};inv.forEach(i=>(by[i.fam]=by[i.fam]||{inv:[],pay:[]}).inv.push(i));pay.forEach(p=>(by[p.fam]=by[p.fam]||{inv:[],pay:[]}).pay.push(p));
 const acct=fid=>{const a=by[fid]||{inv:[],pay:[]};const billed=sum(a.inv.map(i=>i.net)),paid=sum(a.pay.map(p=>p.amountCents));let credit=paid;const ag={cur:0,d30:0,d60:0,d90:0};
  [...a.inv].sort((x,y)=>x.due-y.due).forEach(i=>{const use=Math.min(credit,i.net);credit-=use;const rem=i.net-use;if(rem<=0)return;const dd=daysBetween(i.due,today());ag[dd<=0?'cur':dd<=30?'d30':dd<=60?'d60':'d90']+=rem});
  return{inv:a.inv,pay:a.pay,billed,paid,bal:billed-paid,ag}};
 const accts={};Object.keys(by).forEach(f=>accts[f]=acct(f));return{inv,pay,aid:b.edAidRequests.map(a=>({...a,fam:a.family.id})),acct:f=>accts[f]||acct(f),fams:Object.keys(by)}})}
/* report card entries, re-enrollment and substitute coverage */
function RX(){return memo('rec',ready('rec'),r=>{const RE={},RN={};r.edReportEntries.forEach(e=>RE[e.student.id+'|'+e.section.id+'|'+e.term.id]=e);r.edReenrollments.forEach(x=>RN[x.student.id+'|'+x.schoolYear]=x);
 return{entry:(sid,sec_,tm)=>RE[sid+'|'+sec_+'|'+tm]||null,reen:(sid,y)=>RN[sid+'|'+y]||null,cov:r.edCoverages.map(c=>({...c,abs:c.absent.id,sec:c.section.id,sub:c.sub?c.sub.id:null}))}})}
/* a day with a "No school" calendar event, or a weekend */
const isOffDay=d=>{if(d.getDay()===0||d.getDay()===6)return true;const c=ready('com');return !!c&&c.edEvents.some(e=>e.kind==='off'&&d>=pd(e.startsOn)&&d<=pd(e.endsOn||e.startsOn))};
const hasAcademy=()=>X().programs.some(p=>p.kind==='academy');
const collStage=fid=>{const a=BX().acct(fid);return a.ag.d90>0?'d90':a.ag.d60>0?'d60':a.ag.d30>0?'d30':a.bal>0?'cur':'paid'};
/* sensitive index (Edit and above only) */
function SX(){return memo('sens',ready('sens'),s=>{const H={},I={},PK={},CU={};s.edHealthRecords.forEach(h=>H[h.student.id]=h);s.edImmunizations.forEach(i=>(I[i.student.id]=I[i.student.id]||{})[i.vaccine]=i);
 s.edPickups.forEach(p=>(PK[p.student.id]=PK[p.student.id]||[]).push(p));s.edCustodyNotes.forEach(c=>CU[c.student.id]=c.note);const CK={};s.edStaffChecks.forEach(c=>CK[c.staff.id]=c);return{H,I,PK,CU,CK,inc:s.edIncidents.map(i=>({...i,sid:i.student.id}))}})}
const immReq=s=>IMMS.filter(([k])=>k!=='tdap'||(s.gradeLevel!=null&&s.gradeLevel>=7));
const immStatus=s=>{const I=(SX()||{I:{}}).I[s.id]||{};const miss=immReq(s).filter(([k,n])=>!I[k]||I[k].doses<n);const due=Object.values(I).map(x=>x.dueOn).filter(Boolean).sort()[0];return{ok:!miss.length,miss,due,recorded:Object.keys(I).length>0}};
const staffIssues=s=>{const c=(SX()||{CK:{}}).CK[s.id];const out=[];if(!c||c.fingerprintStatus!=='cleared')out.push('fp');if(!c||!c.reporterTrainedOn||daysBetween(pd(c.reporterTrainedOn),today())>365)out.push('mr');if(c&&c.tbScreenedOn&&daysBetween(pd(c.tbScreenedOn),today())>365*4)out.push('tb');return out};
/* writes */
/* close a dialog only if it is still the one the action came from: same dialog generation (a dialog redrawing itself keeps it).
   dg() is taken when a save starts; closeOwn(g) runs when it ends. Single saves use MH.mutate(..., {close:'own'}) for the same rule. */
const dg=()=>MH.dlgIsOpen()?MH.dlgGen():null;
const closeOwn=g=>{if(g!=null&&MH.dlgIsOpen()&&MH.dlgGen()===g)closeDlg()};
async function save(op,vars,el,msg,o={}){return MH.mutate(op,vars,{btn:el,success:msg,icon:o.icon,refresh:['education.'],close:o.close===false?false:'own'})}
/* a finalized grading period locks the gradebook and report cards for its dates (the server enforces it too) */
const lockTerm=d=>{const x=X();if(!x||!d)return null;return x.terms.find(t_=>t_.finalizedAt&&d>=pd(t_.startsOn)&&d<=pd(t_.endsOn))||null};
const soon=(k)=>MH.emptyView('construction',tt('soonT'),tt(k||'soonSub'));
w({famOf:['{n} family','عائلة {n}'],noClass:['No class yet','لا فصل بعد'],soonT:['Coming soon','قريبًا'],soonSub:['This part of Education is not connected to the database yet, so it is hidden instead of showing sample data.','هذا الجزء من التعليم غير متصل بقاعدة البيانات بعد، لذا أُخفي بدلًا من عرض بيانات افتراضية.']});
