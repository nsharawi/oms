/* ---------- attendance history (daily register, as required for private schools by EC 48222) ---------- */
const ACODES=['P','T','E','U'];/* present, tardy, absent excused, absent unexcused */
st.att={};st.taken={};st.patt={};st.absReq=[];st.chronicPct=10;
(function(){const r=rng(48222);const chronic=new Set(acad().sort((a,b)=>hash(a.id+'c')-hash(b.id+'c')).slice(0,7).map(s=>s.id));
 acad().forEach(s=>{const pa=chronic.has(s.id)?.11+r()*.08:.008+r()*.035;const a=[];
  PASTDAYS.forEach((d,i)=>{if(d<s.since){a.push('-');return}const x=r();a.push(x<pa?(r()<.65?'E':'U'):x<pa+.035?'T':'P')});a[TI]='';st.att[s.id]=a});
 GR.forEach(g=>st.taken[g]=g<=4);acad().filter(s=>s.g<=4).forEach(s=>{const x=r();st.att[s.id][TI]=x<.04?'U':x<.08?'T':'P'})})();
const attCount=(sid,upTo=TI)=>{const a=st.att[sid]||[];const c={P:0,T:0,E:0,U:0,n:0};for(let i=0;i<=upTo;i++){const v=a[i];if(v&&v!=='-'){c[v]++;c.n++}}return c};
const absRate=sid=>{const c=attCount(sid);return c.n?(c.E+c.U)/c.n*100:0};
const chronicList=()=>acad().filter(s=>absRate(s.id)>=st.chronicPct);
const ACL={P:P('Present','حاضر'),T:P('Tardy','متأخر'),E:P('Absent, excused','غائب بعذر'),U:P('Absent, unexcused','غائب بدون عذر')};
const ATONE={P:'ok',T:'warn',E:'info',U:'bad'};
(function(){const k=acad();st.absReq.push({id:'ar1',sid:k[20].id,d:TODAY,to:TODAY,why:P('Fever since last night. Will return when fever-free for 24 hours.','حمى منذ الليلة الماضية. سيعود بعد زوال الحمى بـ24 ساعة.'),by:fam(k[20].fam).g[1]?.n||fam(k[20].fam).g[0].n,at:D(10,26),st:'new'},
 {id:'ar2',sid:k[61].id,d:D(11,1),to:D(11,2),why:P('Family travel for a wedding overseas.','سفر عائلي لحضور حفل زفاف خارج البلاد.'),by:fam(k[61].fam).g[0].n,at:D(10,24),st:'new'},
 {id:'ar3',sid:k[44].id,d:D(10,20),to:D(10,20),why:P('Dentist appointment in the morning.','موعد عند طبيب الأسنان صباحًا.'),by:fam(k[44].fam).g[0].n,at:D(10,19),st:'ok'})})();
/* ---------- gradebook ---------- */
const CATS={QUR:[['rec',40],['mem',40],['par',20]],PEA:[['par',70],['prj',30]],ISL:[['hw',20],['cw',30],['qz',20],['ts',30]],ARB:[['hw',20],['cw',30],['qz',20],['ts',30]],def:[['hw',20],['cw',20],['qz',25],['ts',35]]};
const CATN={rec:P('Recitation','التلاوة'),mem:P('Memorization','الحفظ'),par:P('Participation','المشاركة'),prj:P('Projects','المشاريع'),hw:P('Homework','الواجبات'),cw:P('Classwork','الأعمال الصفية'),qz:P('Quizzes','الاختبارات القصيرة'),ts:P('Tests','الاختبارات')};
const CATP={rec:10,mem:20,par:10,prj:50,hw:10,cw:20,qz:20,ts:100};
const ASN={rec:P('Recitation check {n}','تسميع {n}'),mem:P('Memorization check {n}','اختبار الحفظ {n}'),par:P('Participation, week {n}','المشاركة، الأسبوع {n}'),prj:P('Project {n}','المشروع {n}'),hw:P('Homework {n}','الواجب {n}'),cw:P('Classwork {n}','العمل الصفي {n}'),qz:P('Quiz {n}','الاختبار القصير {n}'),ts:P('Unit test {n}','اختبار الوحدة {n}')};
const GB={};
function gb(id){if(GB[id])return GB[id];const s=sec(id);const r=rng(hash(id));const cats=(CATS[s.c]||CATS.def).map(([k,wt])=>({id:k,n:CATN[k],w:wt}));
 const g={cats,asg:[],sc:{},sbg:s.p==='ac'&&s.g<=2};let n={};
 [['q1',9],['q2',8]].forEach(([term,cnt])=>{const T_=TERMS.find(x=>x.id===term);const span=daysBetween(T_.s,T_.e);
  for(let i=0;i<cnt;i++){const c=cats[i%cats.length];n[c.id]=(n[c.id]||0)+1;const due=addDays(T_.s,Math.round(span*(i+1)/(cnt+(term==='q2'?0:1))));
   const a={id:id+'-'+term+i,term,n:P(ASN[c.id].en.replace('{n}',n[c.id]),ASN[c.id].ar.replace('{n}',n[c.id])),cat:c.id,pts:CATP[c.id],due:due>D(11,18)?D(11,17):due,posted:c.id!=='par'};g.asg.push(a);g.sc[a.id]={}}});
 roster(id).forEach(st_=>{g.asg.forEach(a=>{if(a.due>TODAY)return;const x=r();let sc=Math.round(a.pts*Math.max(.35,Math.min(1,st_.ab+(r()-.55)*.22)));let f='';
  if(x<.025){f='m';sc=0}else if(x<.06)f='l';else if(x<.067){f='x';sc=null}g.sc[a.id][st_.id]={s:sc,f,c:''}})});
 return GB[id]=g}
function grade(id,sid,term){const g=gb(id);let tw=0,tot=0;g.cats.forEach(c=>{let e=0,p=0;g.asg.filter(a=>a.cat===c.id&&(!term||a.term===term)&&a.due<=TODAY).forEach(a=>{const x=g.sc[a.id][sid];if(!x||x.f==='x'||x.s==null)return;e+=x.s;p+=a.pts});if(p){tw+=c.w;tot+=c.w*e/p}});return tw?tot/tw*100:null}
const LETTERS=[[93,'A'],[90,'A-'],[87,'B+'],[83,'B'],[80,'B-'],[77,'C+'],[73,'C'],[70,'C-'],[67,'D+'],[60,'D'],[0,'F']];
const letter=p=>p==null?'—':LETTERS.find(([m])=>p>=m)[1];
const SBG=[[90,4],[75,3],[60,2],[0,1]];const sbgOf=p=>p==null?'—':SBG.find(([m])=>p>=m)[1];
const SBGN={4:P('Exceeds standard','يتجاوز المعيار'),3:P('Meets standard','يحقق المعيار'),2:P('Approaching standard','يقترب من المعيار'),1:P('Beginning','في البداية')};
const mark=(id,sid,term)=>{const p=grade(id,sid,term);const g=gb(id);return g.sbg?String(sbgOf(p)):letter(p)};
const missingOf=sid=>{const s=stu(sid);if(!s||s.g==null)return[];return COURSES.flatMap(c=>{const id=s.g+c.id;const g=gb(id);return g.asg.filter(a=>a.due<=TODAY&&g.sc[a.id][sid]?.f==='m').map(a=>({sec:id,a}))})};
/* ---------- classroom stream ---------- */
st.posts={};
const postsOf=id=>{if(!st.posts[id]){const s=sec(id);const t_=staff(s.tch);st.posts[id]=[{id:id+'p1',d:D(10,23),by:s.tch,txt:P('Assalamu alaikum! Please review this week\'s lesson notes before Friday. Reach out with any questions.','السلام عليكم! يُرجى مراجعة ملخص درس هذا الأسبوع قبل يوم الجمعة، ولا تترددوا في السؤال.'),cm:[{by:P('A parent','أحد أولياء الأمور'),txt:P('JazakAllahu khairan!','جزاكم الله خيرًا!')}]},
 {id:id+'p2',d:D(10,17),by:s.tch,txt:P('Great work on the quiz today, everyone. Grades are posted.','عمل رائع في الاختبار القصير اليوم. نُشرت الدرجات.'),cm:[]}]}return st.posts[id]};
/* ---------- behavior ---------- */
const BCAT={dis:P('Disruption','إخلال بالنظام'),res:P('Disrespect','عدم الاحترام'),uni:P('Uniform','الزي المدرسي'),tec:P('Device misuse','سوء استخدام الأجهزة'),bul:P('Bullying','التنمر'),fig:P('Physical aggression','عدوان جسدي'),tar:P('Repeated tardiness','التأخر المتكرر')};
const BACT={war:P('Verbal warning','تنبيه شفهي'),con:P('Parent conference','اجتماع مع ولي الأمر'),det:P('Lunch detention','حجز وقت الغداء'),ref:P('Counselor referral','إحالة إلى المرشد'),sus:P('One-day suspension','إيقاف ليوم واحد')};
const BLOC={cls:P('Classroom','الفصل'),yrd:P('Playground','الملعب'),lun:P('Lunch area','منطقة الغداء'),mus:P('Musalla','المصلى'),hal:P('Hallway','الممر'),bus:P('Carpool line','طابور السيارات')};
const MCAT={adb:P('Excellent adab','أدب رفيع'),hlp:P('Helping others','مساعدة الآخرين'),eff:P('Outstanding effort','جهد متميز'),lead:P('Leadership','القيادة'),qur:P('Quran excellence','التميز في القرآن'),cln:P('Keeping the masjid clean','المحافظة على نظافة المسجد')};
st.inc=[];st.merits=[];
(function(){const r=rng(911);const k=acad();
 const mk=(i,d,cat,type,loc,act,txt,notified,follow,stt)=>st.inc.push({id:'in'+i,d,sids:[k[(i*17+5)%k.length].id],cat,type,loc,act,by:pick(['h3','h4','me','mm','p1','t2'],r),desc:txt,notified,follow,st:stt});
 mk(1,D(10,25),'dis','minor','cls','war',P('Talking repeatedly during the lesson after two reminders.','التحدث المتكرر أثناء الدرس بعد تذكيرين.'),true,[],'closed');
 mk(2,D(10,24),'res','minor','lun','det',P('Spoke rudely to the lunch volunteer.','تحدث بأسلوب غير لائق مع متطوع الغداء.'),true,[{t:P('Write an apology note','كتابة رسالة اعتذار'),due:D(10,27),done:false}],'open');
 mk(3,D(10,23),'bul','major','yrd','con',P('Excluded and teased a younger student at recess. Witnessed by the duty teacher.','استبعد طالبًا أصغر منه وسخر منه وقت الاستراحة، بحضور المعلم المناوب.'),false,[{t:P('Parent conference with the counselor','اجتماع ولي الأمر مع المرشد'),due:D(10,30),done:false},{t:P('Check in with the younger student','متابعة الطالب الأصغر'),due:D(10,27),done:true}],'open');
 mk(4,D(10,18),'tec','minor','cls','war',P('Using a phone during class.','استخدام الهاتف أثناء الحصة.'),true,[],'closed');
 mk(5,D(10,13),'fig','major','yrd','sus',P('Pushed another student during a soccer game; the other student was not injured.','دفع طالبًا آخر أثناء مباراة كرة القدم، ولم يُصب الطالب الآخر.'),true,[{t:P('Re-entry meeting','اجتماع العودة'),due:D(10,16),done:true}],'closed');
 mk(6,D(10,10),'tar','minor','hal','ref',P('Tardy five times this month.','تأخر خمس مرات هذا الشهر.'),true,[{t:P('Counselor check-in','متابعة مع المرشد'),due:D(10,20),done:true}],'closed');
 mk(7,D(10,26),'uni','minor','cls','war',P('Out of uniform (no school sweater).','عدم الالتزام بالزي المدرسي (دون السترة المدرسية).'),false,[],'open');
 for(let i=0;i<46;i++)st.merits.push({id:'m'+i,d:addDays(TODAY,-rint(0,40,r)),sid:k[Math.floor(r()*k.length)].id,cat:pick(Object.keys(MCAT),r),pts:pick([1,1,2,3],r),by:pick(STAFF.filter(x=>x.role==='teacher'||x.role==='quran'),r).id})})();
/* ---------- admissions ---------- */
const STAGES=['inq','app','asm','dec','con','enr'];
st.apps=[];st.reenr={};st.reOpen=true;
(function(){const r=rng(3301);
 const A=(id,en,ar,g,p,ge,ga,stage,o={})=>st.apps.push({id,child:P(en,ar),g,p,dob:D(rint(0,11,r),rint(1,28,r),2027-5-(g??5)),gname:P(ge,ga),ph:phone(),em:ge.split(' ')[0].toLowerCase()+'@example.com',date:addDays(TODAY,-rint(2,40,r)),stage,src:pick(['web','ref','open','walk'],r),year:YEAR.next,fam:null,dec:null,asm:null,con:{sent:false,signed:false,dep:false},notes:'',...o});
 A('ap1','Maya Odeh','مايا عودة',3,'ac','Rami Odeh','رامي عودة','inq',{year:YEAR.next});
 A('ap2','Yusuf Hijazi','يوسف حجازي',0,'ac','Mona Hijazi','منى حجازي','inq');
 A('ap3','Tamim Sharif','تميم شريف',0,'ac','Dalia Sharif','داليا شريف','app');
 A('ap4','Jana Hamdi','جنى حمدي',4,'ac','Wael Hamdi','وائل حمدي','app');
 A('ap5','Omar Dajani','عمر الدجاني',6,'ac','Hisham Dajani','هشام الدجاني','asm',{asm:{d:D(11,3),by:'t2',score:null,notes:''}});
 A('ap6','Leen Najjar','لين النجار',2,'ac','Rasha Najjar','رشا النجار','asm',{asm:{d:D(10,19),by:'t2',score:84,notes:P('Reads at grade level. Strong Quran recitation.','يقرأ بمستوى صفه. تلاوة قرآنية جيدة.')}});
 A('ap7','Harun Obeid','هارون عبيد',1,'ac','Nabil Obeid','نبيل عبيد','dec',{asm:{d:D(10,12),by:'t2',score:91,notes:P('Ready for grade 1.','جاهز للصف الأول.')}});
 A('ap8','Safiya Osman','صفية عثمان',5,'ac','Amal Osman','أمل عثمان','con',{dec:'acc',asm:{d:D(9,28),by:'t2',score:88,notes:''},con:{sent:true,signed:true,dep:false}});
 A('ap9','Talha Khan','طلحة خان',0,'ac','Majid Khan','ماجد خان','con',{dec:'acc',asm:{d:D(9,22),by:'t2',score:79,notes:''},con:{sent:true,signed:false,dep:false}});
 A('ap10','Huda Saeed','هدى سعيد',null,'hf','Mona Saeed','منى سعيد','dec',{dec:'wl',year:YEAR.name,asm:{d:D(9,30),by:'q2',score:80,notes:P('Has memorized Juz 30.','تحفظ جزء عمّ.')}});
 A('ap11','Ayah Mustafa','آية مصطفى',null,'hf','Kamal Mustafa','كمال مصطفى','dec',{dec:'wl',year:YEAR.name,asm:{d:D(10,2),by:'q2',score:76,notes:''}});
 A('ap12','Ilyas Faraj','إلياس فرج',null,'ss','Adel Faraj','عادل فرج','enr',{dec:'acc',year:YEAR.name,con:{sent:true,signed:true,dep:true}});
 A('ap13','Sami Barghouti','سامي البرغوثي',8,'ac','Nidal Barghouti','نضال البرغوثي','dec',{dec:'dec',asm:{d:D(9,20),by:'t2',score:58,notes:P('Recommended to reapply after summer tutoring.','يُنصح بإعادة التقديم بعد دروس تقوية صيفية.')}});
 A('ap14','Mira Jaafar','ميرا جعفر',3,'ac','Hiba Jaafar','هبة جعفر','app',{fam:FAMS.find(f=>f.kids>=2&&!f.self)?.id||null});
 FAMS.filter(f=>kidsOf(f.id).some(s=>s.g!=null&&s.g<8)).forEach((f,i)=>{const x=(hash(f.id)%100)/100;st.reenr[f.id]=x<.46?'sub':x<.66?'start':x<.95?'not':'leave'})})();
/* ---------- calendar ---------- */
const EVT=[[D(7,19),P('First day of school','أول يوم دراسي'),'acad'],[D(7,27),P('Back-to-school night','أمسية العودة إلى المدرسة'),'event'],[D(8,17),P('Picture day','يوم التصوير'),'event'],
 [D(9,1),P('Private School Affidavit filing opens (Oct 1–15)','بدء فترة تقديم إفادة المدرسة الخاصة (1–15 أكتوبر)'),'admin'],[D(9,16),P('Quarter 1 ends','نهاية الربع الأول'),'acad'],[D(9,22),P('Parent-teacher conferences','لقاءات أولياء الأمور والمعلمين'),'event'],
 [D(10,13),P('Progress reports published','نشر تقارير التقدم'),'acad'],[D(10,16),P('Re-enrollment for 2027–28 opens','فتح إعادة التسجيل لعام 2027–28'),'admin'],[D(11,4),P('Hifz recital night','أمسية تسميع القرآن'),'event'],
 [D(11,11),P('Winter concert of nasheeds','حفل الأناشيد الشتوي'),'event'],[D(11,18),P('Quarter 2 ends · report cards','نهاية الربع الثاني · الشهادات'),'acad'],[D(0,5,2027),P('Classes resume','استئناف الدراسة'),'acad'],
 [D(0,29,2027),P('Re-enrollment deadline','الموعد النهائي لإعادة التسجيل'),'admin'],[D(1,8,2027),P('Ramadan begins (expected)','بداية رمضان (متوقعة)'),'isl'],[D(1,26,2027),P('Science fair','معرض العلوم'),'event'],
 [D(2,26,2027),P('Quran competition','مسابقة القرآن الكريم'),'event'],[D(5,3,2027),P('8th grade graduation','حفل تخرج الصف الثامن'),'event'],[D(5,4,2027),P('Last day of school','آخر يوم دراسي'),'acad']];
st.events=EVT.map(([d,n,k],i)=>({id:'e'+i,d,n,k}));OFF.forEach(([d,n,e],i)=>st.events.push({id:'o'+i,d,e,n,k:'off'}));
/* ---------- communication ---------- */
st.news=[{id:'n1',aud:'all',subj:P('Re-enrollment for 2027–28 is open','إعادة التسجيل لعام 2027–28 مفتوحة'),body:P('Please complete re-enrollment by January 29 to keep your child\'s seat. Families with a balance should contact the business office.','يُرجى إكمال إعادة التسجيل قبل 29 يناير لحجز مقعد طفلكم. على الأسر التي لديها رصيد مستحق التواصل مع مكتب الحسابات.'),ch:['email','app'],d:D(10,16),n:0},
 {id:'n2',aud:'p:hf',subj:P('Hifz recital night on December 4','أمسية تسميع القرآن في 4 ديسمبر'),body:P('Families are invited to hear our students recite. Please arrive by 6:15 PM.','ندعو الأسر للاستماع إلى تلاوة الطلاب. يُرجى الحضور قبل 6:15 م.'),ch:['email','app'],d:D(10,20),n:0},
 {id:'n3',aud:'g:7',subj:P('Grade 7 Tdap reminder','تذكير بجرعة Tdap للصف السابع'),body:P('California requires a Tdap booster for 7th grade. Please upload the record or contact the nurse.','تشترط ولاية كاليفورنيا جرعة Tdap المعززة للصف السابع. يُرجى رفع السجل أو التواصل مع الممرضة.'),ch:['email','sms'],d:D(10,9),n:0}];
st.threads=[];st.alert=null;
/* ---------- services ---------- */
const MENU=[[P('Chicken shawarma wrap','لفافة شاورما دجاج'),P('Lentil soup','شوربة عدس')],[P('Beef lasagna (halal)','لازانيا لحم (حلال)'),P('Garden salad','سلطة خضراء')],[P('Falafel plate with hummus','طبق فلافل مع حمص'),P('Fruit cup','كوب فواكه')],[P('Grilled chicken and rice','دجاج مشوي مع أرز'),P('Cucumber yogurt','لبن بالخيار')],[P('Cheese pizza','بيتزا بالجبن'),P('Apple slices','شرائح تفاح')]];
st.lunch={orders:{}};acad().forEach(s=>{if(hash(s.id+'l')%10<6)st.lunch.orders[s.id]=1});
st.car={queue:[],done:[]};
const BOOKS=[['The Sealed Nectar','الرحيق المختوم'],['Stories of the Prophets','قصص الأنبياء'],['Charlotte\'s Web','شبكة شارلوت'],['Wonder','أعجوبة'],['Holes','الحُفر'],['Hatchet','الفأس'],['Amal Unbound','أمل الطليقة'],['The Proudest Blue','الأزرق الأكثر فخرًا'],['Muslim Girls Rise','فتيات مسلمات ينهضن'],['Number the Stars','عُدّ النجوم'],['A Long Walk to Water','مسيرة طويلة إلى الماء'],['Bilal Cooks Daal','بلال يطبخ العدس'],['Under My Hijab','تحت حجابي'],['Islamic Manners for Kids','الآداب الإسلامية للأطفال'],['The Phantom Tollbooth','الكشك الشبح'],['Arabic Picture Dictionary','القاموس العربي المصور'],['Once Upon an Eid','ذات عيد'],['The Wild Robot','الروبوت البري']];
st.books=BOOKS.map(([en,ar],i)=>({id:'b'+i,n:P(en,ar),code:'AH-'+(1001+i),out:null}));
(function(){const k=acad();[[0,3,D(10,10)],[2,40,D(10,30)],[4,77,D(10,2)],[6,90,D(11,3)],[9,15,D(10,16)],[11,104,D(11,7)]].forEach(([b,s,due])=>st.books[b].out={sid:k[s].id,due})})();
