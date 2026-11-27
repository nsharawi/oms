/* ---------- school setup ---------- */
const st=MH.state.education={area:'dash',stack:[],portal:false,pfam:null,ui:{},seq:0};
const PROGS=[
 {id:'ac',icon:'school',name:P('Al-Huda Academy','أكاديمية الهدى'),type:P('Full-time private school, K–8','مدرسة خاصة نظامية من الروضة حتى الصف الثامن'),sched:P('Monday – Friday, 8:00 AM – 3:00 PM','الاثنين – الجمعة، 8:00 ص – 3:00 م'),days:[1,2,3,4,5]},
 {id:'ss',icon:'wb_sunny',name:P('Sunday School','مدرسة الأحد'),type:P('Weekend Islamic school, ages 5–14','مدرسة إسلامية لنهاية الأسبوع، من 5 إلى 14 سنة'),sched:P('Sundays, 10:00 AM – 1:00 PM','الأحد، 10:00 ص – 1:00 م'),days:[0]},
 {id:'hf',icon:'auto_stories',name:P('Hifz Program','برنامج تحفيظ القرآن'),type:P('Quran memorization circles','حلقات حفظ القرآن الكريم'),sched:P('Monday – Thursday, 4:00 – 6:00 PM','الاثنين – الخميس، 4:00 – 6:00 م'),days:[1,2,3,4]},
 {id:'ad',icon:'local_library',name:P('Adult Classes','دروس الكبار'),type:P('Evening classes for adults','دروس مسائية للكبار'),sched:P('Tuesday and Thursday, 7:30 – 9:00 PM','الثلاثاء والخميس، 7:30 – 9:00 م'),days:[2,4]}];
const prog=id=>PROGS.find(p=>p.id===id);
const ORD=['الروضة','الصف الأول','الصف الثاني','الصف الثالث','الصف الرابع','الصف الخامس','الصف السادس','الصف السابع','الصف الثامن'];
const GR=[0,1,2,3,4,5,6,7,8];
const gName=g=>L(g===0?P('Kindergarten',ORD[0]):P('Grade '+g,ORD[g]));
const gShort=g=>g===0?(MH.lang==='ar'?'روضة':'K'):String(g);
const YEAR={name:'2026–27',next:'2027–28',start:D(7,19),end:D(5,4,2027)};
const TERMS=[{id:'q1',n:P('Quarter 1','الربع الأول'),s:D(7,19),e:D(9,16),prog:D(8,18)},{id:'q2',n:P('Quarter 2','الربع الثاني'),s:D(9,19),e:D(11,18),prog:D(10,13)},
 {id:'q3',n:P('Quarter 3','الربع الثالث'),s:D(0,5,2027),e:D(2,12,2027),prog:D(1,5,2027)},{id:'q4',n:P('Quarter 4','الربع الرابع'),s:D(2,15,2027),e:D(5,4,2027),prog:D(3,23,2027)}];
const SEMS=[{id:'s1',n:P('Semester 1','الفصل الدراسي الأول'),q:['q1','q2']},{id:'s2',n:P('Semester 2','الفصل الدراسي الثاني'),q:['q3','q4']}];
const curTerm=()=>TERMS.find(x=>TODAY>=x.s&&TODAY<=x.e)||TERMS[1];
/* no-school days; Islamic dates are expected dates and depend on moon sighting */
const OFF=[[D(8,7),P('Labor Day','عيد العمال')],[D(10,11),P('Veterans Day','يوم المحاربين القدامى')],[D(10,27),P('Staff development day','يوم التطوير المهني للموظفين')],
 [D(11,21),P('Winter break','العطلة الشتوية'),D(0,1,2027)],[D(0,18,2027),P('Martin Luther King Jr. Day','يوم مارتن لوثر كينغ')],[D(1,15,2027),P("Presidents' Day",'يوم الرؤساء')],
 [D(2,9,2027),P('Eid al-Fitr break (expected)','عطلة عيد الفطر (متوقعة)'),D(2,11,2027)],[D(3,5,2027),P('Spring break','عطلة الربيع'),D(3,9,2027)],[D(4,17,2027),P('Eid al-Adha (expected)','عيد الأضحى (متوقع)')],[D(4,31,2027),P('Memorial Day','يوم الذكرى')]];
const isOff=d=>OFF.some(([a,,b])=>d>=a&&d<=(b||a));
const SCHOOLDAYS=[];for(let d=new Date(YEAR.start);d<=YEAR.end;d=addDays(d,1))if(d.getDay()>0&&d.getDay()<6&&!isOff(d))SCHOOLDAYS.push(d);
const PASTDAYS=SCHOOLDAYS.filter(d=>d<=TODAY);const TI=PASTDAYS.length-1;/* index of today */
const COURSES=[['QUR','Quran','القرآن الكريم','menu_book',1],['ARB','Arabic','اللغة العربية','translate',1],['ISL','Islamic Studies','التربية الإسلامية','mosque',1],['ELA','English Language Arts','اللغة الإنجليزية','auto_stories'],
 ['MTH','Math','الرياضيات','calculate'],['SCI','Science','العلوم','science'],['SST','Social Studies','الدراسات الاجتماعية','public'],['PEA','PE and Art','التربية البدنية والفنية','sports_soccer']].map(([id,en,ar,icon,isl])=>({id,name:P(en,ar),icon,isl:!!isl}));
const course=id=>COURSES.find(c=>c.id===id);
/* ---------- staff ---------- */
const SR=(id,en,ar,role,o={})=>({id,n:P(en,ar),role,...o});
const STAFF=[SR('t0','Dr. Amal Siddiqui','د. أمل صديقي','principal'),SR('t1','Sr. Nadia Rahim','الأخت نادية رحيم','office'),SR('t2','Br. Yasir Hamid','الأخ ياسر حامد','vp'),
 SR('k','Ms. Sumayyah Patel','أ. سمية باتل','teacher'),SR('h1','Ms. Hiba Darwish','أ. هبة درويش','teacher'),SR('h2','Ms. Reem Awad','أ. ريم عوض','teacher'),SR('h3','Ms. Lubna Hamdan','أ. لبنى حمدان','teacher'),
 SR('h4','Mr. Hamza Ali','أ. حمزة علي','teacher'),SR('h5','Ms. Sawsan Bakr','أ. سوسن بكر','teacher'),SR('me','Ms. Rasha Sabbagh','أ. رشا الصباغ','teacher'),SR('mm','Mr. Kareem Abdelaziz','أ. كريم عبد العزيز','teacher'),
 SR('ms','Dr. Faisal Omari','د. فيصل العمري','teacher'),SR('mt','Mr. Anas Jaber','أ. أنس جابر','teacher'),SR('q1','Sh. Mahmoud Qasem','الشيخ محمود قاسم','quran'),SR('q2','Ust. Asmaa Barakat','الأستاذة أسماء بركات','quran'),
 SR('q3','Ust. Maryam Tahir','الأستاذة مريم طاهر','quran'),SR('a1','Ust. Waleed Fakhoury','الأستاذ وليد فاخوري','teacher'),SR('a2','Ust. Dina Khoury','الأستاذة دينا خوري','teacher'),
 SR('i1','Imam Suhaib Rashid','الإمام صهيب راشد','teacher'),SR('i2','Ust. Iman Suleiman','الأستاذة إيمان سليمان','teacher'),SR('p1','Coach Ziad Malik','المدرب زياد مالك','teacher'),SR('p2','Coach Lina Awad','المدربة لينا عوض','teacher'),
 SR('v1','Sr. Layla Bashir','الأخت ليلى بشير','volunteer'),SR('v2','Br. Omar Shami','الأخ عمر الشامي','volunteer'),SR('v3','Sr. Noor Zaidi','الأخت نور زيدي','volunteer'),SR('v4','Br. Adel Rashid','الأخ عادل راشد','volunteer'),
 SR('s1','Sr. Hala Nimer','الأخت هالة نمر','sub'),SR('s2','Br. Saad Ayoub','الأخ سعد أيوب','sub'),SR('s3','Ms. Jenna Carter','أ. جينا كارتر','sub')];
const CRED={principal:[P('Ed.D., Educational Leadership','دكتوراه في القيادة التربوية'),P('California administrative credential (demo)','رخصة إدارية من كاليفورنيا (تجريبي)')],teacher:[P('B.A. and teaching credential','بكالوريوس ورخصة تدريس')],
 quran:[P('Ijazah in Hafs ʿan ʿAsim','إجازة برواية حفص عن عاصم'),P('Hafiz of the Quran','حافظ للقرآن الكريم')],volunteer:[P('Sunday School volunteer training','تدريب متطوعي مدرسة الأحد')],sub:[P('Substitute permit (demo)','تصريح معلم بديل (تجريبي)')],office:[P('Office administration','إدارة مكتبية')],vp:[P('M.A., School Counseling','ماجستير في الإرشاد المدرسي')]};
STAFF.forEach((s,i)=>{const r=rng(i+77);s.em=s.n.en.replace(/^(Dr\.|Sr\.|Br\.|Ms\.|Mr\.|Sh\.|Ust\.|Imam|Coach)\s+/,'').toLowerCase().replace(/ /g,'.')+'@alhuda-academy.example';s.ph=`(408) 555-01${String(40+i).padStart(2,'0')}`;
 s.cred=CRED[s.role]||[];s.hired=D(rint(5,8,r),rint(1,28,r),rint(2012,2025,r));s.fp={st:'cleared',d:addDays(s.hired,-14)};s.mr=D(7,rint(3,14,r));s.tb=D(rint(0,11,r),rint(1,28,r),2025);s.absent=[]});
const staff=id=>STAFF.find(s=>s.id===id);
Object.assign(staff('s3'),{hired:D(10,20),fp:{st:'pending',d:D(10,18)},mr:null});staff('p1').mr=D(7,10,2025);staff('v4').mr=null;staff('q3').tb=D(10,2,2022);
const HR=['k','h1','h2','h3','h4','h5'];const MS={ELA:'me',MTH:'mm',SCI:'ms',SST:'mt'};
const ROOMS=[...GR.map(g=>'R'+(101+g)),'Gym','Yard','Lab','Library','Musalla','Hall'];
const RNM={Gym:P('Gym','الصالة الرياضية'),Yard:P('Playground','الملعب'),Lab:P('Science lab','مختبر العلوم'),Library:P('Library','المكتبة'),Musalla:P('Musalla','المصلى'),Hall:P('Community hall','القاعة')};
const roomL=r=>RNM[r]?L(RNM[r]):tt('room',{n:r.slice(1)});
function tchFor(g,c){if(MS[c]&&g>=6)return MS[c];if(['ELA','MTH','SCI','SST'].includes(c))return HR[g];if(c==='QUR')return g<=2?'q3':g<=5?'q2':'q1';if(c==='ARB')return g<=4?'a2':'a1';if(c==='ISL')return g<=4?'i2':'i1';return g<=2?'p2':'p1'}
/* sections: academy course sections + program classes */
const SECS=[];
GR.forEach(g=>COURSES.forEach(c=>SECS.push({id:g+c.id,p:'ac',g,c:c.id,name:P(`${c.name.en} · ${g?'Grade '+g:'K'}`,`${c.name.ar} · ${ORD[g]}`),tch:tchFor(g,c.id),room:c.id==='PEA'?(g<=2?'Yard':'Gym'):(c.id==='SCI'&&g>=6)?'Lab':'R'+(101+g),cap:16})));
[['ss1','ss','Level 1 · ages 5–6','المستوى 1 · 5–6 سنوات','v1','R101',12],['ss2','ss','Level 2 · ages 7–8','المستوى 2 · 7–8 سنوات','v2','R102',12],['ss3','ss','Level 3 · ages 9–11','المستوى 3 · 9–11 سنة','v3','R103',12],['ss4','ss','Youth · ages 12–14','الشباب · 12–14 سنة','v4','R104',12],
 ['hb','hf',"Hifz · boys' circle",'التحفيظ · حلقة البنين','q1','Musalla',10],['hg','hf',"Hifz · girls' circle",'التحفيظ · حلقة البنات','q2','Library',8],
 ['ar1','ad','Arabic for beginners','العربية للمبتدئين','a1','Hall',20],['fq','ad','Fiqh of worship','فقه العبادات','i1','Musalla',30],['tj','ad',"Sisters' tajweed",'التجويد للأخوات','q2','Library',12]]
 .forEach(([id,p,en,ar,tch,room,cap])=>SECS.push({id,p,g:null,c:p==='hf'?'QUR':p==='ad'?(id==='ar1'?'ARB':id==='tj'?'QUR':'ISL'):'ISL',name:P(en,ar),tch,room,cap}));
const sec=id=>SECS.find(s=>s.id===id);
const secName=s=>L(s.name);
/* ---------- bell schedule and timetable ---------- */
const BELL=[['p1','8:00','8:40'],['p2','8:45','9:25'],['p3','9:30','10:10'],['rec','10:10','10:25'],['p4','10:25','11:05'],['p5','11:10','11:50'],['lun','11:50','12:20'],['dh','12:20','12:40'],['p6','12:45','1:25'],['p7','1:30','2:10'],['p8','2:15','2:55'],['dis','3:00','']];
const PER=BELL.filter(b=>/^p\d/.test(b[0])).map(b=>+b[0].slice(1));
const TT={};
function buildTT(){const busyT={},busyR={};const key=(p,x)=>p+'|'+x;const order0=['PEA','QUR','ARB','ISL','SCI','ELA','MTH','SST'];
 GR.forEach(g=>{let best=null;
  for(let at=0;at<64&&!best;at++){const order=[...order0.slice(0,4),...order0.slice(4).map((x,i,a)=>a[(i+(at>>3))%a.length])];const row=Array(8).fill(null),bt={},br={};let ok=true;
   for(const c of order){const s=sec(g+c);const shared=s.room==='Gym'||s.room==='Lab'||s.room==='Yard';let placed=false;
    for(let k=0;k<8;k++){const p=(k+g*3+at)%8;if(row[p]||busyT[key(p,s.tch)]||bt[key(p,s.tch)]||(shared&&(busyR[key(p,s.room)]||br[key(p,s.room)])))continue;row[p]=s.id;bt[key(p,s.tch)]=1;if(shared)br[key(p,s.room)]=1;placed=true;break}
    if(!placed){ok=false;break}}
   if(ok)best={row,bt,br}}
  if(!best){TT[g]=order0.map(c=>g+c);return}TT[g]=best.row;Object.assign(busyT,best.bt);Object.assign(busyR,best.br)});
 /* a realistic mistake to show conflict detection: grade 7 PE moved onto grade 6's PE period */
 for(const [a,b2] of [[6,7],[5,6],[7,8],[4,5],[3,4],[6,8],[5,7]]){const pa=TT[a].indexOf(a+'PEA'),pb=TT[b2].indexOf(b2+'PEA');[TT[b2][pa],TT[b2][pb]]=[TT[b2][pb],TT[b2][pa]];if(conflicts().length===2)break;[TT[b2][pa],TT[b2][pb]]=[TT[b2][pb],TT[b2][pa]]}}
function conflicts(){const out=[];for(let p=0;p<8;p++){const bt={},br={};GR.forEach(g=>{const s=sec(TT[g][p]);(bt[s.tch]=bt[s.tch]||[]).push(g);if(['Gym','Lab','Yard'].includes(s.room))(br[s.room]=br[s.room]||[]).push(g)});
 for(const k in bt)if(bt[k].length>1)out.push({p,kind:'t',who:k,g:bt[k]});for(const k in br)if(br[k].length>1)out.push({p,kind:'r',who:k,g:br[k]})}return out}
buildTT();
const periodOf=id=>{const s=sec(id);if(!s||s.g==null)return -1;return TT[s.g].indexOf(id)};
const secTime=id=>{const p=periodOf(id);if(p<0)return '';const b=BELL.find(x=>x[0]==='p'+(p+1));return b[1]+'–'+b[2]};
/* ---------- people ---------- */
const BOY='Adam آدم|Yahya يحيى|Ibrahim إبراهيم|Musa موسى|Zayd زيد|Idris إدريس|Ismail إسماعيل|Bilal بلال|Hamza حمزة|Yusuf يوسف|Omar عمر|Ali علي|Khalid خالد|Hasan حسن|Husayn حسين|Ayman أيمن|Tariq طارق|Sami سامي|Zakariya زكريا|Ilyas إلياس|Anas أنس|Mustafa مصطفى|Nuh نوح|Harun هارون|Salim سليم|Amir أمير|Faris فارس|Rayan ريان|Jibril جبريل|Talha طلحة'.split('|').map(x=>x.split(' '));
const GIRL='Sara سارة|Maryam مريم|Layla ليلى|Amina آمنة|Hana هناء|Noura نورة|Ruqayya رقية|Safiya صفية|Khadija خديجة|Asma أسماء|Zahra زهراء|Sumaya سمية|Aisha عائشة|Fatima فاطمة|Huda هدى|Yasmin ياسمين|Jana جنى|Lina لينا|Dalia داليا|Reem ريم|Malak ملك|Salma سلمى|Mira ميرا|Ayah آية|Hafsa حفصة|Zainab زينب|Leen لين|Iman إيمان|Rahma رحمة|Nour نور'.split('|').map(x=>x.split(' '));
const SUR='Saleh صالح|Haddad حداد|Rahman رحمن|Ibrahim إبراهيم|Khalil خليل|Qureshi قريشي|Mansour منصور|Nasser ناصر|Hassan حسن|Aziz عزيز|Farouk فاروق|Karim كريم|Odeh عودة|Sharif شريف|Hamdi حمدي|Saeed سعيد|Mustafa مصطفى|Abdi عبدي|Chowdhury تشودري|Yilmaz يلماز|Siddiqui صديقي|Ahmed أحمد|Malik مالك|Tahir طاهر|Amin أمين|Rashid راشد|Suleiman سليمان|Bashir بشير|Awad عوض|Khoury خوري|Zaidi زيدي|Shami الشامي|Hijazi حجازي|Mahmoud محمود|Jaafar جعفر|Najjar النجار|Hussein حسين|Kassab قصاب|Dajani الدجاني|Faraj فرج|Obeid عبيد|Khan خان|Ali علي|Osman عثمان'.split('|').map(x=>x.split(' '));
const DAD='Ahmed أحمد|Omar عمر|Yusuf يوسف|Khalid خالد|Sami سامي|Imran عمران|Fadi فادي|Bilal بلال|Tariq طارق|Hani هاني|Rami رامي|Wael وائل|Kamal كمال|Nidal نضال|Ziad زياد|Majid ماجد|Walid وليد|Adel عادل|Nabil نبيل|Hisham هشام'.split('|').map(x=>x.split(' '));
const MOM='Fatima فاطمة|Leena لينا|Aisha عائشة|Samira سميرة|Mariam مريم|Zainab زينب|Rania رانيا|Huda هدى|Noor نور|Dina دينا|Salma سلمى|Reem ريم|Mona منى|Dalia داليا|Hiba هبة|Lubna لبنى|Rasha رشا|Nadia نادية|Sawsan سوسن|Amal أمل'.split('|').map(x=>x.split(' '));
const STREETS=['Homestead Rd','El Camino Real','Monroe St','Benton St','Lawrence Expy','Pruneridge Ave','Saratoga Ave','Kiely Blvd','Bowers Ave','Lafayette St'];
const CITIES=['Santa Clara','San Jose','Sunnyvale','Milpitas','Cupertino'];
const FAMS=[],STU=[];let phoneN=0;
const phone=()=>{phoneN++;return `(${['408','669','650'][phoneN%3]}) 555-0${String(100+phoneN%100).padStart(3,'0')}`};
function newFam(sur,self){const r=R;const id='f'+FAMS.length;const f={id,sur:P(sur[0],sur[1]),addr:`${rint(100,4999)} ${pick(STREETS)}, ${pick(CITIES)}, CA`,g:[],em:[],car:100+FAMS.length,plan:null};
 if(self){f.g.push({id:id+'g0',n:P(self[0]+' '+sur[0],self[1]+' '+sur[1]),rel:'s',ph:phone(),em:`${self[0].toLowerCase()}.${sur[0].toLowerCase()}@example.com`,custody:true,pickup:true,portal:true,lives:true})}
 else{const d=pick(DAD),m=pick(MOM);f.g.push({id:id+'g0',n:P(d[0]+' '+sur[0],d[1]+' '+sur[1]),rel:'f',ph:phone(),em:`${d[0].toLowerCase()}.${sur[0].toLowerCase()}@example.com`,custody:true,pickup:true,portal:true,lives:true});
  f.g.push({id:id+'g1',n:P(m[0]+' '+sur[0],m[1]+' '+sur[1]),rel:'m',ph:phone(),em:`${m[0].toLowerCase()}.${sur[0].toLowerCase()}@example.com`,custody:true,pickup:true,portal:true,lives:true});
  const e=pick([['Grandmother','الجدة'],['Uncle','العم'],['Aunt','الخالة'],['Family friend','صديق العائلة']]);const en=pick(r()<.5?DAD:MOM);
  f.em.push({n:P(en[0]+' '+pick(SUR)[0],en[1]+' '+pick(SUR)[1]),rel:P(e[0],e[1]),ph:phone(),pickup:r()<.6})}
 FAMS.push(f);return f}
const IMMS=[['dtap',5,P('DTaP / Tdap / Td','الخناق والكزاز والسعال الديكي')],['polio',4,P('Polio','شلل الأطفال')],['hepb',3,P('Hepatitis B','التهاب الكبد B')],['mmr',2,P('MMR (measles, mumps, rubella)','الحصبة والنكاف والحصبة الألمانية')],['var',2,P('Varicella (chickenpox)','الحماق (جدري الماء)')],['tdap',1,P('Tdap booster (7th grade)','جرعة Tdap المعززة (الصف السابع)')]];
const ALLERG=[P('Peanuts','الفول السوداني'),P('Tree nuts','المكسرات'),P('Eggs','البيض'),P('Dairy','الألبان'),P('Bee stings','لسعات النحل'),P('Penicillin','البنسلين')];
function newStu(f,gender,o){const r=R;const fn=pick(gender==='m'?BOY:GIRL);const id='s'+STU.length;const age=o.age;
 const s={id,first:P(fn[0],fn[1]),fam:f.id,name:P(fn[0]+' '+f.sur.en,fn[1]+' '+f.sur.ar),gender,g:o.g??null,progs:o.progs,secs:o.secs||[],dob:D(rint(0,11,r),rint(1,28,r),2026-age-(o.g!=null?0:0)),age,
  since:o.since||D(7,rint(10,19,r),2026-rint(0,Math.min(age-4,4),r)),status:'active',notes:[],ab:.74+r()*.24,beh:r(),
  health:{allergies:[],meds:[],conds:[],imm:{}},docs:{bc:true,imm:true,contract:true,photo:r()<.85,emerg:r()<.93},custody:null,lunch:r2(rint(0,60,r)+r()),lib:[]};
 IMMS.forEach(([k,n])=>s.health.imm[k]=k==='tdap'?(age>=11?1:0):n);
 if(r()<.12){const a=pick(ALLERG);s.health.allergies.push({n:a,sev:r()<.4?'severe':'mild'});if(s.health.allergies[0].sev==='severe')s.health.meds.push({n:P('EpiPen (epinephrine auto-injector)','حقنة الإبينفرين (إبي بن)'),when:P('Emergency use, kept in the nurse office','للطوارئ، محفوظة في مكتب الممرضة')})}
 if(r()<.06){s.health.conds.push(P('Asthma','الربو'));s.health.meds.push({n:P('Albuterol inhaler','بخاخ ألبوتيرول'),when:P('As needed before PE','عند الحاجة قبل الرياضة')})}
 STU.push(s);return s}
/* academy: ~120 students in K–8 with siblings sharing families */
const COUNTS=[12,14,14,14,13,14,13,13,13];const surPool=[...SUR];
GR.forEach(g=>{for(let i=0;i<COUNTS[g];i++){let f=null;if(R()<.38){const c=FAMS.filter(x=>x.kids<3&&!x.self&&x.grades&&!x.grades.includes(g));f=c.length?pick(c):null}
 if(!f){f=newFam(surPool.length?surPool.splice(rint(0,surPool.length-1),1)[0]:pick(SUR));f.kids=0;f.grades=[]}
 f.kids++;f.grades.push(g);newStu(f,R()<.5?'m':'f',{g,age:g+5,progs:['ac']})}});
/* hifz: 14 academy students in grades 3–8 + 4 from public schools */
STU.filter(s=>s.g>=3).sort((a,b)=>hash(a.id)-hash(b.id)).slice(0,14).forEach(s=>{s.progs.push('hf');s.secs.push(s.gender==='m'?'hb':'hg')});
for(let i=0;i<4;i++){const f=newFam(pick(SUR));const s=newStu(f,i%2?'f':'m',{age:10+i,progs:['hf'],secs:[i%2?'hg':'hb']});}
/* sunday school: 40 children from public schools */
for(let i=0;i<40;i++){let f=i%4===1?FAMS[FAMS.length-1]:newFam(pick(SUR));const age=5+(i*7)%10;newStu(f,i%2?'m':'f',{age,progs:['ss'],secs:[age<=6?'ss1':age<=8?'ss2':age<=11?'ss3':'ss4']})}
/* adult classes */
[['Hodan','هودان','Abdi','عبدي','f','ar1'],['Daniel','دانيال','Lopez','لوبيز','m','ar1 fq'],['Emre','أمره','Yilmaz','يلماز','m','fq'],['Nadia','نادية','Chowdhury','تشودري','f','ar1 tj'],['Kevin','كيفن','Brooks','بروكس','m','ar1'],['Samira','سميرة','Haddad','حداد','f','tj'],
 ['Tariq','طارق','Malik','مالك','m','fq'],['Ruth','روث','Ellison','إليسون','f','ar1 fq'],['Bilal','بلال','Kassab','قصاب','m','fq'],['Amina','آمنة','Diallo','ديالو','f','tj'],['Marcus','ماركوس','Reed','ريد','m','ar1'],['Huda','هدى','Faraj','فرج','f','tj fq']].forEach(([fe,fa,se,sa,g,secs])=>{
 const f=newFam([se,sa],[fe,fa]);f.self=true;const s=newStu(f,g,{age:rint(24,58),progs:['ad'],secs:secs.split(' ')});s.first=P(fe,fa);s.name=P(fe+' '+se,fa+' '+sa);s.adult=true});
/* specific health, custody and document cases */
(function(){const ac=STU.filter(s=>s.g!=null);
 const k=ac.find(s=>s.g===0);k.health.imm.mmr=1;k.health.cond={due:D(11,10),txt:P('Conditional entrant: 2nd MMR dose due','قبول مشروط: الجرعة الثانية من MMR مستحقة')};
 const s7=ac.filter(s=>s.g===7);s7[0].health.imm.tdap=0;s7[1].health.imm.tdap=0;s7[1].health.cond={due:D(11,4),txt:P('Tdap booster required for 7th grade','جرعة Tdap المعززة مطلوبة للصف السابع')};
 const s2=ac.find(s=>s.g===2);s2.health.imm.var=1;const s4=ac.find(s=>s.g===4);s4.health.imm.polio=3;
 const c=ac.find(s=>s.g===3);c.custody=P('Court order on file: only the mother may pick up. Call the office if the father arrives.','أمر محكمة في الملف: يحق للأم فقط استلام الطالب. يُتصل بالمكتب إذا حضر الأب.');fam(c.fam).g[0].pickup=false;fam(c.fam).g[0].custody=false;fam(c.fam).g[0].lives=false;
 ac.filter(s=>s.g===5).slice(0,2).forEach(s=>s.docs.bc=false);ac.find(s=>s.g===1).docs.imm=false;
 ac[3].notes.push({d:D(8,2),txt:P('Peanut allergy. Nut-free table at lunch.','حساسية من الفول السوداني. طاولة خالية من المكسرات وقت الغداء.'),by:P('Nurse','الممرضة')});})();
function fam(id){return FAMS.find(f=>f.id===id)}
const stu=id=>STU.find(s=>s.id===id);
const acad=()=>STU.filter(s=>s.g!=null&&s.status==='active');
const inGrade=g=>acad().filter(s=>s.g===g);
const roster=id=>{const s=sec(id);if(!s)return[];return s.p==='ac'?inGrade(s.g):STU.filter(x=>x.status==='active'&&x.secs.includes(id))};
const famName=f=>f.self?L(f.g[0].n):tt('famOf',{n:L(f.sur)});
const kidsOf=fid=>STU.filter(s=>s.fam===fid&&s.status==='active');
const stuLine=s=>s.g!=null?gName(s.g):s.secs.map(x=>secName(sec(x))).join(' · ');
const immStatus=s=>{const miss=IMMS.filter(([k,n])=>!(k==='tdap'&&s.g!=null&&s.g<7)&&!(k==='tdap'&&s.g==null&&s.age<12)&&s.health.imm[k]<n&&!(s.adult));return{ok:!miss.length,miss,cond:s.health.cond}};
w({room:['Room {n}','الغرفة {n}'],famOf:['{n} family','عائلة {n}']});
