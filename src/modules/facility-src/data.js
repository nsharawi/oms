/* Facility v2 seed data for the fictional Masjid Al-Huda campus. Loaded by modules/facility.js. */
window.MH_FC_SEED=function(){
const {P,NM}=MH;
const Q=s=>P(...s.split('|'));
const D=(m,d,y=2026)=>new Date(y,m,d);
const TODAY=D(10,26);
const add=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
const TM=(m,d,h,mi,y=2026)=>new Date(y,m,d,h,mi);
let seed=1448;const R=()=>{seed=seed+0x6D2B79F5|0;let x=Math.imul(seed^seed>>>15,1|seed);x=x+Math.imul(x^x>>>7,61|x)^x;return((x^x>>>14)>>>0)/4294967296};
const ri=(a,b)=>a+Math.floor(R()*(b-a+1));const pick=a=>a[Math.floor(R()*a.length)];

/* ---------- campus hierarchy: campus > building > floor > room ---------- */
const CAMPUS=Q('Masjid Al-Huda campus|حرم مسجد الهدى');
const BLDG=[{id:'b1',n:Q('Main masjid building|مبنى المسجد الرئيسي')},{id:'b2',n:Q('Education and community building|مبنى التعليم والمجتمع')},{id:'gr',n:Q('Grounds|الساحات الخارجية')}];
const FLOORS=[{id:'b1g',b:'b1',n:Q('Ground floor|الطابق الأرضي')},{id:'b1u',b:'b1',n:Q('Upper floor|الطابق العلوي')},{id:'b2g',b:'b2',n:Q('Ground floor|الطابق الأرضي')},{id:'site',b:'gr',n:Q('Site|الموقع')}];
const RM=(id,f,n,type,cap,sqft,x,y,w,h,rate=0)=>({id,f,n:Q(n),type,cap,sqft,x,y,w,h,rate});
const ROOMS=[
 RM('main','b1g','Main prayer hall|المصلى الرئيسي','prayer',400,5200,20,20,360,220,75),
 RM('ent','b1g','Entrance and shoe racks|المدخل ورفوف الأحذية','circ',0,900,20,250,200,90),
 RM('imam','b1g',"Imam's office|مكتب الإمام",'office',4,180,230,250,150,90),
 RM('wm','b1g',"Men's wudu area|ميضأة الرجال",'wudu',24,520,390,20,190,110),
 RM('rrm','b1g',"Men's restrooms|دورات مياه الرجال",'rest',0,380,390,140,190,100),
 RM('mech','b1g','Mechanical and janitor room|غرفة المعدات وعامل النظافة','mech',0,300,390,250,190,90),
 RM('sis','b1u',"Sisters' prayer hall|مصلى النساء",'prayer',150,2100,20,20,380,220,0),
 RM('fam','b1u','Family room|غرفة العائلات','prayer',20,320,20,250,200,90),
 RM('ww','b1u',"Women's wudu area|ميضأة النساء",'wudu',12,300,410,20,170,110),
 RM('rrw','b1u',"Women's restrooms|دورات مياه النساء",'rest',0,260,410,140,170,100),
 RM('ust','b1u','Upper storage|مخزن الطابق العلوي','store',0,240,230,250,350,90),
 RM('mph','b2g','Multipurpose hall and gym|القاعة متعددة الأغراض والصالة الرياضية','hall',180,4000,20,20,300,200,60),
 RM('kit','b2g','Kitchen|المطبخ','kitchen',0,600,330,20,250,110,0),
 RM('cla','b2g','Classroom A|الفصل أ','class',30,620,330,140,120,100,25),
 RM('clb','b2g','Classroom B|الفصل ب','class',30,620,460,140,120,100,25),
 RM('conf','b2g','Conference room|قاعة الاجتماعات','meet',12,300,20,230,150,110,20),
 RM('off','b2g','Admin office|المكتب الإداري','office',5,360,180,230,140,110),
 RM('store','b2g','Main storage|المخزن الرئيسي','store',0,500,330,250,250,90),
 RM('park','site','Parking lot|الموقف','park',120,36000,20,20,400,240),
 RM('roof','site','Roofs and rooftop units|الأسطح ووحدات التكييف','roof',0,9000,430,20,150,110),
 RM('plaza','site','Courtyard and entrance plaza|الساحة والمدخل الخارجي','out',0,2500,430,140,150,120),
 RM('trash','site','Trash and recycling enclosure|منطقة النفايات وإعادة التدوير','out',0,200,20,270,180,70)];

/* ---------- people ---------- */
const TEAM=[['u1',6,'Facility manager|مدير المرافق','maint',32],['u2',8,'Custodian|عامل النظافة','jan',24],['u3',2,'Maintenance volunteer|متطوع صيانة','maint',0],['u4',4,'Maintenance volunteer|متطوع صيانة','maint',0],['u5',7,'Operations coordinator|منسقة العمليات','ops',26],['u6',0,'AV volunteer|متطوع الصوتيات','av',0]].map(([id,i,r,team,rate])=>({id,n:NM(i),r:Q(r),team,rate}));
const TEAMS=['maint','jan','av','ops'];

/* ---------- vendors ---------- */
const V=(id,name,trade,ph,email,coi,cs,ce,val,renew,sla,rating)=>({id,name,trade:Q(trade),phone:'(408) 555-'+ph,email,coi,start:cs,end:ce,val,renew,sla,rating});
const VEND=[
 V('v1','CoolAir HVAC Services','Heating and cooling|التدفئة والتبريد','0141','service@coolair.example',D(5,30,2027),D(0,15,2026),D(0,15,2027),2400,'auto',24,4.5),
 V('v2','Bay Audio Pro','Audio and video|الصوتيات والمرئيات','0187','help@bayaudio.example',D(1,28,2027),D(6,1,2025),D(5,30,2027),600,'manual',48,4.8),
 V('v3','Valley Plumbing','Plumbing|السباكة','0122','dispatch@valleyplumb.example',D(11,10),null,null,0,'none',4,4.1),
 V('v4','SafeGuard Fire Protection','Fire protection|الحماية من الحريق','0166','office@safeguard.example',D(8,1,2027),D(0,1,2026),D(11,31),3150,'manual',8,4.7),
 V('v5','Clean Sweep Supply','Janitorial supplies|مستلزمات النظافة','0109','orders@cleansweep.example',D(3,1,2027),D(2,1,2026),D(1,28,2027),0,'auto',48,4.3),
 V('v6','Golden Carpet Care','Carpet cleaning|تنظيف السجاد','0173','book@goldencarpet.example',D(9,15,2026),D(2,1,2025),D(2,1,2027),3200,'manual',72,4.6),
 V('v7','Mission Auto Care','Vehicles|المركبات','0150','',D(6,1,2027),null,null,0,'none',48,4.0),
 V('v8','Bayline Hood and Duct','Kitchen exhaust cleaning|تنظيف شفاطات المطبخ','0194','jobs@bayline.example',D(0,5,2027),D(5,1,2026),D(4,31,2027),1100,'manual',72,4.4),
 V('v9','Certified Backflow Testers','Backflow testing|فحص مانع الارتداد','0115','test@cbt.example',D(10,20,2026),null,null,0,'none',120,4.2),
 V('v10','Summit Roofing','Roofing|الأسطح','0133','bids@summitroof.example',D(7,1,2027),null,null,0,'none',72,4.5)];

/* ---------- assets ---------- */
const A=(id,tag,cat,n,room,cond,ven,buy,cost,life,repl,warr,docs,meter)=>({id,tag,cat,name:Q(n),room,cond,ven,buy,cost,life,repl,warr,docs:docs||[],meter:meter||null,hist:[]});
const ASSETS=[
 A('a1','MH-0012','av','Sound system|نظام الصوت','main','good','v2',D(2,10,2023),6800,12,8500,D(2,31,2028),['Owner manual|manual','Wiring diagram|drawing']),
 A('a2','MH-0026','hvac','Rooftop unit RTU-1 (main hall)|وحدة السطح RTU-1 (المصلى الرئيسي)','roof','good','v1',D(8,1,2019),14800,15,19500,D(8,1,2024),['Service manual|manual','Startup report|report'],{unit:'h',val:6512}),
 A('a3','MH-0027','hvac',"Rooftop unit RTU-2 (sisters' hall)|وحدة السطح RTU-2 (مصلى النساء)",'roof','repair','v1',D(3,1,2011),9800,15,16200,D(3,1,2016),['Service manual|manual'],{unit:'h',val:21480}),
 A('a4','MH-0028','hvac','Rooftop unit RTU-3 (education building)|وحدة السطح RTU-3 (مبنى التعليم)','roof','good','v1',D(5,15,2021),12600,15,17000,D(5,15,2026),['Service manual|manual'],{unit:'h',val:4130}),
 A('a5','MH-0031','plumb',"Water heater, men's wudu|سخان مياه ميضأة الرجال",'wm','fair','v3',D(0,20,2017),1900,10,2600,D(0,20,2023),['Install sheet|manual']),
 A('a6','MH-0032','plumb',"Water heater, women's wudu|سخان مياه ميضأة النساء",'ww','good','v3',D(4,2,2022),2100,10,2600,D(4,2,2028),[]),
 A('a7','MH-0040','plumb','Backflow preventer, domestic water|مانع الارتداد لمياه الشرب','plaza','good','v9',D(6,1,2012),1800,20,2400,null,['2026 test report|report']),
 A('a8','MH-0044','av','Projector, Classroom A|جهاز العرض، الفصل أ','cla','good','v2',D(6,8,2024),900,6,1100,D(6,8,2027),[]),
 A('a9','MH-0050','veh','Masjid van|حافلة المسجد','park','good','v7',D(5,1,2019),38500,10,46000,D(5,1,2024),['Registration|doc','Insurance card|doc'],{unit:'mi',val:84230}),
 A('a10','MH-0060','safety','Fire alarm control panel|لوحة التحكم بإنذار الحريق','mech','good','v4',D(3,4,2015),7400,15,9800,null,['As-built drawings|drawing']),
 A('a11','MH-0061','safety','Sprinkler riser and valves|صاعد الرشاشات والصمامات','mech','good','v4',D(3,4,2015),5200,30,8000,null,[]),
 A('a12','MH-0062','safety','Portable fire extinguishers (14)|طفايات حريق محمولة (14)','mech','good','v4',D(0,5,2022),1300,12,1600,null,['Tag log|report']),
 A('a13','MH-0063','safety','Emergency lights and exit signs (26)|إنارة الطوارئ ولوحات المخارج (26)','mech','fair','v4',D(3,4,2015),5600,12,7200,null,[]),
 A('a14','MH-0070','kitchen','Kitchen hood and fire suppression|شفاط المطبخ ونظام إطفائه','kit','good','v8',D(8,1,2018),11000,20,15000,null,['Suppression system tag|report']),
 A('a15','MH-0071','kitchen','Commercial refrigerator|ثلاجة تجارية','kit','good','',D(9,1,2024),3600,12,4200,D(9,1,2027),[]),
 A('a16','MH-0072','kitchen','Dishwasher|غسالة الأطباق','kit','fair','',D(1,10,2016),4800,10,6500,null,[]),
 A('a17','MH-0091','floor','Prayer hall carpet|سجاد المصلى الرئيسي','main','fair','v6',D(11,20,2016),24000,10,31000,D(11,20,2021),['Carpet care guide|manual']),
 A('a18','MH-0092','floor',"Sisters' hall carpet|سجاد مصلى النساء",'sis','good','v6',D(4,10,2020),9500,10,12500,D(4,10,2025),[]),
 A('a19','MH-0093','furn','Shoe racks (18)|رفوف الأحذية (18)','ent','fair','',D(7,1,2018),3600,10,5400,null,[]),
 A('a20','MH-0094','furn','Folding partition, multipurpose hall|الحاجز المتحرك في القاعة','mph','good','',D(6,1,2021),8800,20,11000,null,[]),
 A('a21','MH-0100','bldg','Main roof membrane|غشاء سطح المبنى الرئيسي','roof','repair','v10',D(4,1,2004),62000,22,148000,null,['2019 roof survey|report']),
 A('a22','MH-0101','elec','Parking lot lighting (12 poles)|إنارة الموقف (12 عمودًا)','park','fair','',D(8,1,2009),18000,20,26000,null,[]),
 A('a23','MH-0110','sec','Intrusion alarm and cameras|نظام الإنذار والكاميرات','off','good','',D(1,1,2023),9200,10,10500,D(1,1,2026),['User guide|manual']),
 A('a24','MH-0111','elev',"Wheelchair platform lift to sisters' hall|مصعد الكراسي المتحركة إلى مصلى النساء",'ent','good','',D(9,1,2020),21000,20,26000,D(9,1,2025),['Manufacturer manual|manual'])];
const H=(a,d,k,s,cost)=>ASSETS.find(x=>x.id===a).hist.push({d,k,t:Q(s),cost});
H('a1',D(8,14),'pm','Speaker tuning and cable check|ضبط السماعات وفحص الأسلاك',0);
H('a3',D(6,18),'repair','Refrigerant top-up|إعادة تعبئة غاز التبريد',180);H('a3',D(2,2),'repair','Compressor contactor replaced|تغيير مرحّل الضاغط',260);H('a3',D(9,22,2025),'repair','Condenser fan motor replaced|تغيير محرك مروحة المكثف',540);
H('a5',D(1,20),'repair','Thermostat adjusted|ضبط منظم الحرارة',95);
H('a7',D(1,20),'insp','Annual backflow test passed|اجتياز الفحص السنوي لمانع الارتداد',95);
H('a9',D(9,3),'pm','Oil change and tire rotation|تغيير الزيت وتدوير الإطارات',120);
H('a12',D(11,8,2025),'insp','Annual maintenance, all 14 tagged|الصيانة السنوية ووسم الطفايات الـ14',420);
H('a17',D(1,9),'pm','Deep clean before Ramadan|تنظيف عميق قبل رمضان',1600);
H('a21',D(0,12),'repair','Patched leak above mihrab|ترقيع تسريب فوق المحراب',850);H('a21',D(10,4,2025),'repair','Resealed roof drains|إعادة إحكام مصارف السطح',420);

/* ---------- parts and stock ---------- */
const STOCK=[{id:'store',n:Q('Main storage|المخزن الرئيسي')},{id:'jan',n:Q('Janitor closet|خزانة عامل النظافة')},{id:'pantry',n:Q('Kitchen pantry|مخزن المطبخ')}];
const PT=(id,cat,n,u,cost,min,max,ven,qs)=>({id,cat,name:Q(n),u:Q(u),cost,min,max,ven,qty:qs});
const PARTS=[
 PT('p1','rest','Hand soap refills|عبوات صابون اليدين','bottles|عبوة',3.5,12,40,'v5',{store:2,jan:2}),
 PT('p2','rest','Paper towels|مناشف ورقية','rolls|لفة',2.25,24,72,'v5',{store:18,jan:12}),
 PT('p3','rest','Toilet paper|ورق الحمام','rolls|لفة',0.9,48,144,'v5',{store:60,jan:20}),
 PT('p4','prayer','Tissue boxes|علب المناديل','boxes|علبة',1.5,30,90,'v5',{store:30,jan:6}),
 PT('p5','clean','Trash bags, 45 gal|أكياس قمامة 45 غالون','rolls|لفة',6,10,30,'v5',{store:4,jan:2}),
 PT('p6','clean','Carpet cleaner|منظف السجاد','gallons|غالون',18,3,8,'v5',{store:1,jan:0}),
 PT('p7','clean','Floor disinfectant|مطهر الأرضيات','gallons|غالون',14,4,12,'v5',{store:5,jan:2}),
 PT('p8','kitchen','Plates and cups|أطباق وأكواب','packs|عبوة',24,4,12,'',{pantry:2}),
 PT('p9','kitchen','Water bottles|قوارير المياه','cases|كرتونة',5,10,40,'',{pantry:14}),
 PT('p10','prayer','Shoe bags|أكياس الأحذية','bags|كيس',0.05,200,1000,'v5',{store:300,jan:40}),
 PT('p11','maint','AC filters 20x25x2|فلاتر مكيف 20x25x2','filters|فلتر',11,12,36,'v1',{store:6}),
 PT('p12','maint','LED bulbs, A19|لمبات LED من نوع A19','bulbs|لمبة',4,10,30,'',{store:9}),
 PT('p13','maint','LED tubes, 4 ft|أنابيب LED بطول 4 أقدام','tubes|أنبوب',9,6,20,'',{store:8}),
 PT('p14','maint','Faucet cartridges|خراطيش الصنابير','pieces|قطعة',22,4,10,'v3',{store:3}),
 PT('p15','maint','Mic cables, XLR 25 ft|كابلات ميكروفون XLR بطول 25 قدمًا','cables|كابل',18,2,6,'v2',{store:1}),
 PT('p16','maint','Exit sign batteries|بطاريات لوحات المخارج','pieces|قطعة',12,4,12,'v4',{store:5})];
const PO=(n,ven,status,at,lines,eta)=>({id:'po'+n,n,ven,status,at,eta,lines:lines.map(([p,q])=>({p,q,cost:PARTS.find(x=>x.id===p).cost}))});
const POS=[PO(21,'v1','ordered',D(10,20),[['p11',24]],D(11,1)),PO(20,'v5','received',D(10,6),[['p3',96],['p4',48]],D(10,10)),PO(22,'v5','draft',D(10,25),[['p1',30],['p5',20]],null)];

/* ---------- work orders (active) ---------- */
const S=(...a)=>a.map(x=>({t:Q(x),d:false}));
const LG=(at,by,k,x={})=>({at,by,k,...x});
const W=(n,o)=>Object.assign({id:'w'+n,n,desc:'',pri:'med',status:'open',type:'repair',room:'',asset:'',who:'',team:'maint',ven:'',due:TODAY,created:TODAY,done:null,src:'staff',steps:[],labor:[],parts:[],vcost:0,photos:{before:false,after:false},sign:null,recur:'none',log:[]},o,{title:Q(o.title)});
const WOS=[
 W(64,{title:'RTU-2 leaking onto the sisters\' hall carpet|وحدة RTU-2 تسرّب الماء على سجاد مصلى النساء',pri:'high',status:'open',room:'sis',asset:'a3',due:TODAY,created:TODAY,src:'request',req:'rq211',steps:S('Turn off the unit and put down towels|أطفئ الوحدة وضع مناشف','Check the condensate drain line|افحص خط تصريف التكثف','Call CoolAir if the drain is clear|اتصل بـ CoolAir إذا كان التصريف سليمًا'),photos:{before:true,after:false},log:[LG(TM(10,26,8,40),'pub','create',{src:'request'})]}),
 W(65,{title:'Minbar microphone crackles|تشويش في ميكروفون المنبر',pri:'high',status:'prog',room:'main',asset:'a1',who:'u6',team:'av',due:add(TODAY,1),created:add(TODAY,-1),steps:[{t:Q('Test with the spare microphone|جرّب الميكروفون الاحتياطي'),d:true},{t:Q('Replace the XLR cable|استبدل كابل XLR'),d:false},{t:Q('Sound check before Jumuah|اختبار الصوت قبل الجمعة'),d:false}],labor:[{u:'u6',mins:35,at:TM(10,25,16,20)}],log:[LG(TM(10,25,13,5),'u1','create',{src:'staff'}),LG(TM(10,25,13,6),'u6','status',{s:'prog'}),LG(TM(10,25,16,20),'u6','comment',{txt:Q('The spare mic works, so it is the cable. One spare left in storage.|الميكروفون الاحتياطي يعمل، فالمشكلة في الكابل. بقي كابل احتياطي واحد في المخزن.')})]}),
 W(66,{title:'Light out above the wudu sinks|إنارة معطلة فوق مغاسل الوضوء',status:'prog',room:'wm',who:'u3',due:add(TODAY,2),created:add(TODAY,-2),src:'request',steps:S('Turn off the breaker|افصل القاطع الكهربائي','Fit an LED tube|ركّب أنبوب LED','Test the light|اختبر الإنارة'),log:[LG(TM(10,24,19,10),'pub','create',{src:'request'}),LG(TM(10,25,9,0),'u1','assign',{u:'u3'}),LG(TM(10,25,10,0),'u3','status',{s:'prog'})]}),
 W(67,{title:'Stain on carpet, row 4|بقعة على السجاد في الصف الرابع',pri:'low',room:'main',asset:'a17',who:'u2',team:'jan',due:add(TODAY,6),created:add(TODAY,-3),log:[LG(TM(10,23,15,0),'u2','create',{src:'staff'})]}),
 W(68,{title:'Parking gate sticks when opening|بوابة الموقف تعلق عند الفتح',status:'hold',room:'park',who:'u4',due:add(TODAY,-2),created:add(TODAY,-7),log:[LG(TM(10,19,11,0),'u1','create',{src:'staff'}),LG(TM(10,22,12,30),'u4','status',{s:'hold'}),LG(TM(10,22,12,31),'u4','comment',{txt:Q('Waiting on a new hinge. It arrives Monday.|بانتظار مفصلة جديدة تصل يوم الاثنين.')})]}),
 W(69,{title:'Annual fire alarm test is overdue|الفحص السنوي لإنذار الحريق متأخر',pri:'high',type:'safety',room:'mech',asset:'a10',who:'u1',ven:'v4',due:add(TODAY,-16),created:add(TODAY,-30),steps:S('Schedule SafeGuard visit|حدّد موعد زيارة SafeGuard','Notify congregation of alarm testing|أبلغ المصلين بموعد اختبار الإنذار','File the inspection report|احفظ تقرير الفحص'),log:[LG(TM(9,27,9,0),'sys','create',{src:'pm'})]}),
 W(70,{title:'Dishwasher not draining|غسالة الأطباق لا تصرّف الماء',room:'kit',asset:'a16',who:'u4',due:add(TODAY,1),created:add(TODAY,-1),src:'request',log:[LG(TM(10,25,21,10),'pub','create',{src:'request'})]}),
 W(71,{title:'Replace two broken shoe-rack shelves|تبديل رفّين مكسورين في رفوف الأحذية',pri:'low',room:'ent',asset:'a19',who:'u3',due:add(TODAY,4),created:add(TODAY,-1),recur:'none',log:[LG(TM(10,25,14,0),'u1','create',{src:'staff'})]}),
 W(72,{title:'Get quotes for RTU-2 replacement|طلب عروض أسعار لاستبدال وحدة RTU-2',type:'project',room:'roof',asset:'a3',who:'u1',due:add(TODAY,14),created:add(TODAY,-5),steps:S('Request 3 quotes|اطلب 3 عروض أسعار','Present to the board|اعرض على مجلس الإدارة'),log:[LG(TM(10,21,10,0),'u1','create',{src:'staff'})]}),
 W(73,{title:'Weekly walk-through of wudu areas|جولة أسبوعية على أماكن الوضوء',pri:'low',type:'pm',room:'wm',who:'u2',team:'jan',due:add(TODAY,1),created:add(TODAY,-6),recur:'week',steps:S('Check for leaks under sinks|افحص التسريبات تحت المغاسل','Clear foot-wash drains|نظّف مصارف غسل الأقدام','Check grout and slip mats|افحص الفواصل والسجاد المانع للانزلاق'),log:[LG(TM(10,20,7,0),'sys','create',{src:'recur'})]})];

/* ---------- history: done work orders for reports and PM compliance ---------- */
const HT=[['repair','Faucet dripping|تنقيط في الصنبور','wm','a5'],['repair','RTU-2 not cooling|وحدة RTU-2 لا تبرّد','roof','a3'],['repair','Toilet running|السيفون لا يتوقف','rrm',''],['repair','Door closer loose|مغلق الباب مرتخٍ','ent',''],['repair','Projector will not turn on|جهاز العرض لا يعمل','cla','a8'],['repair','Roof leak above mihrab|تسريب في السطح فوق المحراب','main','a21'],['repair','Dishwasher error code|رمز خطأ في غسالة الأطباق','kit','a16'],['repair','RTU-2 tripping breaker|وحدة RTU-2 تفصل القاطع','roof','a3'],['repair','Shoe rack shelf broken|رف أحذية مكسور','ent','a19'],['repair','Hot water slow in wudu|بطء الماء الساخن في الميضأة','wm','a5'],['repair','Parking light out|عمود إنارة الموقف معطل','park','a22'],['repair','Roof drain clogged|انسداد مصرف السطح','roof','a21']];
let hn=0;const HIST=[];
for(let i=0;i<34;i++){const t=HT[i%HT.length];const created=add(TODAY,-ri(4,330));const days=ri(0,9);const done=add(created,days);if(done>=TODAY)continue;
 hn++;const who=pick(['u1','u3','u4','u2']);const mins=ri(20,180);
 HIST.push({id:'h'+hn,n:hn,title:Q(t[1]),desc:'',pri:pick(['low','med','med','high']),status:'done',type:t[0],room:t[2],asset:t[3],who,team:'maint',ven:t[3]==='a3'&&R()<.5?'v1':'',due:add(created,ri(1,5)),created,done,src:pick(['staff','request','request']),steps:[],labor:[{u:who,mins,at:done}],parts:R()<.4?[{p:pick(['p12','p13','p14','p11']),q:ri(1,3)}]:[],vcost:t[3]==='a3'?ri(180,600):0,photos:{before:true,after:true},sign:{by:'u1',at:done,note:''},recur:'none',log:[]});}

/* ---------- preventive maintenance ---------- */
const PM=(id,o)=>Object.assign({id,trig:'time',freq:'month',every:0,meterAsset:'',lastAt:0,lead:7,on:true,pri:'med',team:'maint',who:'u1',ven:'',room:'',asset:'',steps:[],cat:'gen'},o,{title:Q(o.title)});
const PMS=[
 PM('pm1',{title:'Replace rooftop unit filters|تغيير فلاتر وحدات السطح',freq:'quarter',next:D(11,1),room:'roof',asset:'a2',proc:'pr-hvac-filter',cat:'hvac'}),
 PM('pm2',{title:'RTU-1 service every 500 run hours|صيانة RTU-1 كل 500 ساعة تشغيل',trig:'meter',meterAsset:'a2',every:500,lastAt:6100,room:'roof',asset:'a2',ven:'v1',cat:'hvac'}),
 PM('pm3',{title:'Van service every 5,000 miles|صيانة الحافلة كل 5000 ميل',trig:'meter',meterAsset:'a9',every:5000,lastAt:80100,room:'park',asset:'a9',ven:'v7',cat:'veh'}),
 PM('pm4',{title:'Carpet deep clean before Ramadan|تنظيف عميق للسجاد قبل رمضان',freq:'ramadan',next:D(0,18,2027),room:'main',asset:'a17',ven:'v6',lead:21,team:'jan',who:'u2',proc:'pr-carpet',cat:'jan'}),
 PM('pm5',{title:'Test emergency lights and exit signs|اختبار إنارة الطوارئ ولوحات المخارج',freq:'month',next:D(11,5),room:'mech',asset:'a13',who:'u3',lead:3,proc:'pr-emerg',cat:'safety'}),
 PM('pm6',{title:'Monthly fire extinguisher check|الفحص الشهري لطفايات الحريق',freq:'month',next:D(11,2),room:'mech',asset:'a12',who:'u3',lead:3,proc:'pr-ext',cat:'safety'}),
 PM('pm7',{title:'Clean gutters and roof drains|تنظيف المزاريب ومصارف السطح',freq:'half',next:D(11,15),room:'roof',asset:'a21',who:'u4',cat:'bldg'}),
 PM('pm8',{title:'Flush water heaters|غسل سخانات المياه',freq:'year',next:D(0,20,2027),room:'wm',asset:'a5',who:'u3',ven:'v3',cat:'plumb'}),
 PM('pm9',{title:'Shoe rack and entrance deep clean|تنظيف عميق لرفوف الأحذية والمدخل',freq:'month',next:D(10,30),room:'ent',asset:'a19',team:'jan',who:'u2',lead:2,proc:'pr-shoe',cat:'jan'}),
 PM('pm10',{title:'Wudu area descale and grout check|إزالة الترسبات وفحص الفواصل في أماكن الوضوء',freq:'month',next:D(11,8),room:'ww',team:'jan',who:'u2',lead:3,proc:'pr-wudu',cat:'jan'}),
 PM('pm11',{title:'Kitchen hood and duct cleaning|تنظيف شفاط المطبخ ومجاريه',freq:'half',next:D(11,1),room:'kit',asset:'a14',ven:'v8',lead:14,cat:'safety'}),
 PM('pm12',{title:'Platform lift service|صيانة مصعد الكراسي المتحركة',freq:'half',next:D(1,10,2027),room:'ent',asset:'a24',who:'u1',cat:'elev'}),
 PM('pm13',{title:'Check first-aid kits|فحص حقائب الإسعافات الأولية',freq:'month',next:D(10,30),room:'off',who:'u5',team:'ops',lead:1,on:false,cat:'safety'})];
/* past PM work orders: monthly/quarterly occurrences, used for PM compliance */
const PMH=[['pm5',[[5,5,4],[6,5,5],[7,5,5],[8,5,9],[9,5,5],[10,5,6]]],['pm6',[[5,2,2],[6,2,3],[7,2,2],[8,2,2],[9,2,14],[10,2,2]]],['pm9',[[6,30,30],[7,30,31],[8,30,30],[9,30,30]]],['pm10',[[6,8,8],[7,8,8],[8,8,12],[9,8,8],[10,8,8]]],['pm1',[[8,1,3]]],['pm11',[[5,1,2]]]];
PMH.forEach(([pid,occ])=>{const p=PMS.find(x=>x.id===pid);occ.forEach(([m,d,cd])=>{hn++;const due=D(m,d),done=cd===null?null:D(m,cd);
 HIST.push({id:'h'+hn,n:hn,title:p.title,desc:'',pri:p.pri,status:'done',type:'pm',pm:pid,room:p.room,asset:p.asset,who:p.who,team:p.team,ven:p.ven,due,created:add(due,-p.lead),done,src:'pm',steps:[],labor:[{u:p.who,mins:ri(25,90),at:done}],parts:pid==='pm1'?[{p:'p11',q:12}]:[],vcost:pid==='pm11'?550:0,photos:{before:false,after:true},sign:{by:p.who,at:done,note:''},recur:'none',log:[]})})});
/* one missed occurrence still open from last month */
WOS.push(W(74,{title:'Monthly fire extinguisher check|الفحص الشهري لطفايات الحريق',type:'pm',pm:'pm6',room:'mech',asset:'a12',who:'u3',due:D(10,2),created:D(9,30),src:'pm',steps:S('Check each gauge is in the green|تأكد أن كل مؤشر في المنطقة الخضراء','Pin and tamper seal in place|تأكد من وجود المسمار وختم العبث','Initial and date each tag|وقّع وأرّخ كل بطاقة'),log:[LG(TM(9,30,6,0),'sys','create',{src:'pm'})]}));
HIST.sort((a,b)=>b.done-a.done);HIST.forEach((h,i)=>{h.n=i+1;h.id='h'+(i+1)});
const METERLOG=[{a:'a2',at:D(9,1),v:6290},{a:'a2',at:D(10,1),v:6440},{a:'a2',at:D(10,24),v:6512},{a:'a9',at:D(8,1),v:81400},{a:'a9',at:D(9,1),v:82650},{a:'a9',at:D(10,20),v:84230},{a:'a3',at:D(10,1),v:21300},{a:'a3',at:D(10,24),v:21480},{a:'a4',at:D(10,24),v:4130}];

/* ---------- requests ---------- */
const RQ=(id,o)=>Object.assign({id,status:'new',urgent:false,photo:false,asset:'',name:'',contact:'',note:'',src:'qr',wo:'',reason:''},o);
const REQS=[
 RQ('rq214',{at:TM(10,26,7,15),room:'ww',issue:'leaking',note:Q('The middle faucet keeps running.|الصنبور الأوسط لا يتوقف عن الجريان.'),name:'Sr. Mariam',photo:true,src:'qr'}),
 RQ('rq215',{at:TM(10,26,9,5),room:'sis',asset:'a3',issue:'leaking',note:Q('Water dripping near the back rows again.|الماء يتقاطر قرب الصفوف الخلفية مرة أخرى.'),src:'qr'}),
 RQ('rq216',{at:TM(10,25,18,40),room:'cla',asset:'a8',issue:'notWorking',src:'form',name:'Ustadh Bilal',contact:'bilal@example.org'}),
 RQ('rq217',{at:TM(10,25,20,30),room:'park',issue:'unsafe',urgent:true,note:Q('Pothole near the accessible parking spots.|حفرة قرب مواقف ذوي الاحتياجات الخاصة.'),src:'form',name:'Br. Tariq',contact:'(408) 555-0199'}),
 RQ('rq211',{at:TM(10,26,8,40),room:'sis',asset:'a3',issue:'leaking',status:'approved',wo:'w64',src:'qr'}),
 RQ('rq209',{at:TM(10,23,13,0),room:'main',issue:'dirty',status:'declined',reason:'resolved',src:'qr'}),
 RQ('rq208',{at:TM(10,22,19,0),room:'wm',issue:'notWorking',status:'approved',wo:'w66',src:'qr'})];

/* ---------- bookings ---------- */
const PRAY={dhuhr:13*60+30,asr:15*60+15,maghrib:17*60+6,isha:19*60+30};
let bn=0;const BK=[];
const B=(room,o,s,e,title,org,x={})=>{const b=Object.assign({id:'b'+(++bn),room,day:add(TODAY,o),s:Math.round(s*60),e:Math.round(e*60),title:Q(title),org:typeof org==='string'?Q(org):org,status:'ok',ppl:20,type:'internal',contact:'',setup:{chairs:0,tables:0,av:false,partition:false,kitchen:false},setupMins:0,tearMins:0,series:'',deposit:'none',notes:''},x);BK.push(b);return b};
B('mph',0,17.5,20.5,'Thanksgiving community potluck|عشاء مجتمعي في عطلة عيد الشكر','Youth committee|لجنة الشباب',{ppl:140,setup:{chairs:140,tables:18,av:true,partition:true,kitchen:true},setupMins:60,tearMins:60});
B('conf',0,20,21,'Facilities committee meeting|اجتماع لجنة المرافق',NM(6),{ppl:8});
B('main',1,12.25,14.25,'Jumuah prayer|صلاة الجمعة',"Imam's office|مكتب الإمام",{ppl:380});
B('mph',1,12.25,14.25,'Jumuah overflow|استيعاب الفائض لصلاة الجمعة',"Imam's office|مكتب الإمام",{ppl:160,setup:{chairs:0,tables:0,av:true,partition:true,kitchen:false},setupMins:45,tearMins:30});
B('main',1,19.75,21.25,'Tafsir of Surat Al-Kahf|تفسير سورة الكهف','Education team|فريق التعليم',{ppl:120});
B('mph',1,18,20.5,'Youth basketball night|أمسية كرة السلة للشباب','Youth committee|لجنة الشباب',{ppl:40});
B('mph',2,14,17,"Sisters' bazaar|سوق الأخوات",NM(5),{ppl:120,setup:{chairs:40,tables:20,av:false,partition:false,kitchen:false},setupMins:60,tearMins:45});
B('mph',2,11.5,14.5,'Aqiqah lunch, Rahman family|غداء عقيقة، عائلة رحمن',NM(3),{status:'pending',ppl:90,type:'rental',contact:'aisha.r@example.org',setup:{chairs:90,tables:12,av:false,partition:true,kitchen:true},setupMins:60,tearMins:60,deposit:'due'});
B('conf',5,19,20.5,'Board meeting|اجتماع مجلس الإدارة',NM(0),{status:'pending',ppl:9,setup:{chairs:0,tables:0,av:true,partition:false,kitchen:false}});
B('mph',9,16,20,'Nikah and walima, Khalil family|عقد قران ووليمة، عائلة خليل',NM(5),{status:'pending',ppl:170,type:'rental',contact:'(408) 555-0122',setup:{chairs:170,tables:20,av:true,partition:true,kitchen:true},setupMins:90,tearMins:90,deposit:'due'});
B('main',16,10,11.5,'Aqiqah dua, Saleh family|دعاء العقيقة، عائلة صالح',NM(0),{type:'rental',ppl:60,deposit:'held'});
/* recurring series: weekend school every Saturday, Tuesday Quran class */
for(let w=0;w<6;w++){B('cla',2+7*w,10,13,'Weekend school|المدرسة الأسبوعية','Education team|فريق التعليم',{ppl:28,series:'s1'});B('clb',2+7*w,10,13,'Weekend school|المدرسة الأسبوعية','Education team|فريق التعليم',{ppl:26,series:'s1'});B('cla',5+7*w,18.5,20,'Adult Quran class|حلقة القرآن للكبار','Education team|فريق التعليم',{ppl:16,series:'s2'})}
const SERIES=[{id:'s1',freq:'week',title:Q('Weekend school|المدرسة الأسبوعية')},{id:'s2',freq:'week',title:Q('Adult Quran class|حلقة القرآن للكبار')}];

/* ---------- janitorial ---------- */
const CA=(area,...a)=>({area,items:S(...a),by:null,at:null});
const CLEAN={
 open:[CA('main','Vacuum the prayer rows|كنس صفوف المصلى','Straighten the Quran shelves|ترتيب رفوف المصاحف'),CA('wm','Mop and dry the floor|مسح الأرضية وتجفيفها','Refill soap|تعبئة الصابون'),CA('rrm','Clean and restock|التنظيف وإعادة التعبئة','Empty the bins|تفريغ السلال'),CA('ent','Tidy the shoe racks|ترتيب رفوف الأحذية','Sweep the entrance|كنس المدخل')],
 jumuah:[CA('main','Collect lost and found|جمع المفقودات','Vacuum the whole hall|كنس المصلى بالكامل','Return chairs to the back wall|إعادة الكراسي إلى الجدار الخلفي'),CA('mph','Roll up overflow prayer rugs|لفّ سجاد صلاة الفائض','Fold the partition back|إعادة طيّ الحاجز'),CA('wm','Mop and dry the floor|مسح الأرضية وتجفيفها','Check for leaks|التحقق من التسريبات'),CA('ww','Mop and dry the floor|مسح الأرضية وتجفيفها','Refill soap and towels|تعبئة الصابون والمناشف'),CA('park','Pick up litter|جمع المخلفات','Empty the outdoor bins|تفريغ السلال الخارجية')],
 isha:[CA('kit','Wipe the counters|مسح أسطح العمل','Take out trash and organics|إخراج القمامة والنفايات العضوية'),CA('rrw','Quick clean and restock|تنظيف سريع وإعادة تعبئة'),CA('rrm','Quick clean and restock|تنظيف سريع وإعادة تعبئة'),CA('main','Lights and AC off|إطفاء الأنوار والمكيفات')],
 ramadan:[CA('mph','Iftar cleanup: tables wiped and stacked|تنظيف الإفطار: مسح الطاولات ورصّها','Floor swept and mopped|كنس الأرضية ومسحها'),CA('kit','Wash serving trays|غسل صواني التقديم','Organics bin to the enclosure|نقل سلة النفايات العضوية إلى منطقة النفايات'),CA('main','Vacuum after Taraweeh|الكنس بعد التراويح','Collect water bottles|جمع قوارير المياه'),CA('ent','Shoe racks reset|إعادة ترتيب رفوف الأحذية')]};
CLEAN.open.forEach((a,i)=>{if(i<2){a.items.forEach(x=>x.d=true);a.by='u2';a.at=TM(10,26,6,50)}});CLEAN.open[2].items[0].d=true;
const CRIT=['floors','restock','odor','trash','wet'];
const IN=(d,area,by,sc,note='')=>({id:'in'+d.getTime()+area,at:d,area,by,sc,note});
const INSP=[IN(TM(10,25,15,0),'wm','u1',[4,5,4,5,3],Q('Puddles near the foot-wash stools.|تجمع ماء قرب مقاعد غسل الأقدام.')),IN(TM(10,25,15,10),'rrm','u1',[5,4,5,5,5]),IN(TM(10,20,14,30),'main','u5',[5,5,5,4,5]),IN(TM(10,20,14,50),'ww','u5',[4,3,4,4,3],Q('Soap empty in two dispensers.|موزعان للصابون فارغان.')),IN(TM(10,13,15,0),'kit','u1',[3,4,3,2,4],Q('Organics bin overflowing after the dinner.|سلة النفايات العضوية ممتلئة بعد العشاء.')),IN(TM(10,13,15,20),'ent','u1',[4,5,4,4,5]),IN(TM(10,6,15,0),'wm','u5',[4,4,4,5,4]),IN(TM(10,6,15,15),'main','u5',[5,5,5,5,5])];
const USAGE=[{p:'p1',q:6,area:'rrm',at:D(10,24),by:'u2'},{p:'p2',q:8,area:'rrw',at:D(10,24),by:'u2'},{p:'p3',q:24,area:'rrm',at:D(10,20),by:'u2'},{p:'p10',q:120,area:'ent',at:D(10,20),by:'u2'},{p:'p7',q:2,area:'wm',at:D(10,18),by:'u2'},{p:'p5',q:3,area:'kit',at:D(10,13),by:'u2'},{p:'p4',q:10,area:'main',at:D(10,13),by:'u2'}];

/* ---------- readiness ---------- */
const RD=(id,title,items)=>({id,title:Q(title),items:items.map(x=>({t:Q(x[0]),d:!!x[1]}))});
const READY=[
 RD('ramadan','Ramadan readiness (expected around Feb 8, 2027)|الاستعداد لرمضان (متوقع نحو 8 فبراير 2027)',[['Carpet deep clean booked|حجز التنظيف العميق للسجاد',1],['Rooftop units serviced before warm nights|صيانة وحدات السطح قبل الليالي الدافئة'],['Iftar tables and chairs counted|جرد طاولات وكراسي الإفطار',1],['Extra trash and organics pickups arranged|ترتيب جمع إضافي للقمامة والنفايات العضوية'],['Taraweeh sound check in both halls|اختبار الصوت للتراويح في المصليين'],['Parking volunteers scheduled|جدولة متطوعي تنظيم الموقف'],['Kitchen hood cleaned|تنظيف شفاط المطبخ']]),
 RD('eid','Eid prayer readiness|الاستعداد لصلاة العيد',[['Overflow plan for gym and courtyard|خطة الفائض في الصالة والساحة'],['Extra prayer rugs cleaned|تنظيف سجاد الصلاة الإضافي'],['Temporary restrooms quote|عرض سعر لدورات مياه مؤقتة'],['Traffic plan shared with police non-emergency line|مشاركة خطة المرور مع خط الشرطة لغير الطوارئ']]),
 RD('jumuah','Jumuah overflow and parking plan|خطة فائض الجمعة والموقف',[['Overflow in multipurpose hall with partition|الفائض في القاعة متعددة الأغراض مع الحاجز',1],['Audio feed to overflow tested|اختبار نقل الصوت إلى قاعة الفائض',1],['Neighbor school lot agreement (80 spaces)|اتفاقية موقف المدرسة المجاورة (80 موقفًا)',1],['Parking volunteers in vests|متطوعو الموقف بالسترات العاكسة'],['Accessible spots kept clear|إبقاء مواقف ذوي الاحتياجات الخاصة متاحة',1]])];

/* ---------- California safety and compliance ---------- */
const CS=(id,cat,title,months,last,src,url,o={})=>Object.assign({id,cat,title:Q(title),months,last,src,url,verified:true,ven:'',na:false,note:null},o);
const COMP=[
 CS('ext','fire','Portable fire extinguishers: annual maintenance|طفايات الحريق المحمولة: الصيانة السنوية',12,D(11,8,2025),'19 CCR §575.1','https://regulations.justia.com/states/california/title-19/division-1/chapter-3/article-6/section-575-1',{ven:'v4',asset:'a12'}),
 CS('extm','fire','Fire extinguishers: monthly visual check|طفايات الحريق: الفحص البصري الشهري',1,D(9,2),'CFC §906.2 / NFPA 10','https://osfm.fire.ca.gov/what-we-do/fire-engineering-and-investigations/fire-extinguishers',{verified:false,asset:'a12'}),
 CS('spr','fire','Sprinkler system inspection and testing (NFPA 25)|فحص واختبار نظام الرشاشات (NFPA 25)',12,D(2,14),'19 CCR §904','https://regulations.justia.com/states/california/title-19/division-1/chapter-5/article-4/section-904',{ven:'v4',asset:'a11'}),
 CS('spr5','fire','Sprinkler 5-year internal pipe inspection|الفحص الداخلي لأنابيب الرشاشات كل 5 سنوات',60,D(3,20,2022),'19 CCR §904 (NFPA 25)','https://regulations.justia.com/states/california/title-19/division-1/chapter-5/article-4/section-904',{ven:'v4',verified:false,asset:'a11'}),
 CS('alarm','fire','Fire alarm system annual test|الاختبار السنوي لنظام إنذار الحريق',12,D(10,10,2025),'CFC §907.8 / NFPA 72','https://osfm.fire.ca.gov/what-we-do/code-development-and-analysis',{ven:'v4',verified:false,asset:'a10'}),
 CS('hood','kitchen','Kitchen hood and duct cleaning|تنظيف شفاط المطبخ ومجاريه',6,D(5,1),'CFC §606.3.3 (NFPA 96)','https://osfm.fire.ca.gov/what-we-do/code-development-and-analysis',{ven:'v8',verified:false,asset:'a14'}),
 CS('hoodx','kitchen','Kitchen fire-suppression system service|صيانة نظام إطفاء حريق المطبخ',6,D(5,1),'19 CCR Ch. 5 (automatic extinguishing systems)','https://regulations.justia.com/states/california/title-19/division-1/chapter-5',{ven:'v8',verified:false,asset:'a14'}),
 CS('bf','water','Backflow preventer annual test|الفحص السنوي لمانع الارتداد',12,D(1,20),'State Water Board Cross-Connection Control Policy Handbook (in effect July 1, 2024)','https://www.waterboards.ca.gov/drinking_water/certlic/drinkingwater/cccph.html',{ven:'v9',asset:'a7'}),
 CS('lift','elev',"Platform lift to sisters' hall: permit and inspection|مصعد الكراسي إلى مصلى النساء: التصريح والفحص",12,D(9,1,2025),'Cal/OSHA Elevator Unit (Labor Code §7300 et seq.)','https://dir.ca.gov/dosh/ElevatorOwners.html',{verified:false,asset:'a24'}),
 CS('iipp','osha','Injury and Illness Prevention Program: written program and yearly review|برنامج الوقاية من الإصابات والأمراض: البرنامج المكتوب والمراجعة السنوية',12,D(0,15),'8 CCR §3203','https://www.dir.ca.gov/title8/3203.html'),
 CS('eap','osha','Emergency action plan: review and drill|خطة الطوارئ: المراجعة والتمرين',12,D(4,3),'8 CCR §3220','https://www.dir.ca.gov/title8/3220.html'),
 CS('occ','occ','Occupant load signs posted in assembly rooms (50 or more)|لافتات الطاقة الاستيعابية في قاعات التجمع (50 شخصًا فأكثر)',12,D(0,10),'19 CCR §3.30','https://regulations.justia.com/states/california/title-19/division-1/chapter-1/subchapter-1/article-3/section-3-30'),
 CS('ab341','waste','Commercial recycling service (4+ cubic yards a week, nonprofits included)|خدمة إعادة التدوير التجارية (4 ياردات مكعبة أسبوعيًا فأكثر، تشمل غير الربحية)',12,D(1,1),'AB 341 (CalRecycle)','https://calrecycle.ca.gov/Recycle/Commercial/FAQ/'),
 CS('ab1826','waste','Organics recycling service (2+ cubic yards a week)|خدمة إعادة تدوير النفايات العضوية (ياردتان مكعبتان أسبوعيًا فأكثر)',12,D(1,1),'AB 1826 (CalRecycle)','https://calrecycle.ca.gov/recycle/commercial/organics/'),
 CS('sb1383','waste','SB 1383: organics sorting, labeled bins and edible food recovery|SB 1383: فرز النفايات العضوية والحاويات الموسومة واسترداد الطعام الصالح',12,D(1,1),'SB 1383 (CalRecycle SLCP)','https://calrecycle.ca.gov/organics/slcp/education',{verified:false})];
const INCID=[
 {id:'ic12',at:TM(10,14,13,50),type:'injury',room:'wm',person:Q('Congregant (name on the paper form)|أحد المصلين (الاسم في النموذج الورقي)'),desc:Q('Slipped on a wet floor after Jumuah. Bruised wrist, first aid given.|انزلق على أرضية مبللة بعد الجمعة، كدمة في المعصم، قُدمت الإسعافات الأولية.'),treat:'first',staff:false,status:'closed',action:Q('Added slip mats and a wet-floor sign rule after Jumuah.|أضفنا سجادًا مانعًا للانزلاق وقاعدة وضع لافتة الأرضية المبللة بعد الجمعة.'),by:'u1'},
 {id:'ic13',at:TM(10,22,11,0),type:'near',room:'kit',person:null,desc:Q('Grease fire flare-up on the stove, put out with the lid. No injuries.|اشتعال دهون على الموقد أُطفئ بالغطاء، دون إصابات.'),treat:'none',staff:false,status:'open',action:null,by:'u5'},
 {id:'ic11',at:TM(8,3,16,30),type:'injury',room:'mph',person:Q('Volunteer|متطوع'),desc:Q('Pinched finger while folding the partition.|انحشار إصبع أثناء طيّ الحاجز.'),treat:'first',staff:true,status:'closed',action:Q('Two-person rule for the partition, added to IIPP training.|قاعدة الشخصين لطيّ الحاجز وأُضيفت إلى تدريب برنامج الوقاية.'),by:'u1'}];
const DRILLS=[{id:'dr1',at:TM(4,3,11,0),type:'fire',mins:6,ppl:140,note:Q('Sisters\' hall cleared in 4 minutes. Lift users assisted by stairs team.|إخلاء مصلى النساء خلال 4 دقائق، وساعد فريق الدرج مستخدمي المصعد.')},{id:'dr2',at:TM(9,15,10,20),type:'quake',mins:4,ppl:85,note:Q('Great ShakeOut drill with the weekend school.|تمرين الزلزال الكبير مع المدرسة الأسبوعية.')},{id:'dr3',at:TM(7,24,19,0),type:'lockdown',mins:10,ppl:25,note:Q('Evening staff and volunteers only.|موظفو ومتطوعو المساء فقط.')}];
const PLANS=[{id:'pl1',name:Q('Emergency action plan|خطة الطوارئ'),rev:D(4,3),owner:'u1'},{id:'pl2',name:Q('Injury and Illness Prevention Program|برنامج الوقاية من الإصابات والأمراض'),rev:D(0,15),owner:'u1'},{id:'pl3',name:Q('Evacuation maps for both buildings|خرائط الإخلاء للمبنيين'),rev:D(2,1),owner:'u5'},{id:'pl4',name:Q('Jumuah and Eid crowd plan|خطة الحشود للجمعة والعيد'),rev:D(8,20),owner:'u5'}];

/* ---------- security and access ---------- */
const K=(id,type,label,opens,holder,issued,due)=>({id,type,label,opens:Q(opens),holder,issued,due,log:holder?[{k:'out',who:holder,at:issued}]:[]});
const KEYS=[K('K-01','key','Master A1','All doors|جميع الأبواب','u1',D(0,10,2024),null),K('K-02','key','Master A2','All doors|جميع الأبواب','',null,null),K('K-07','key','Mechanical room|غرفة المعدات','Mechanical room|غرفة المعدات','u3',D(5,1),null),K('K-11','key','Kitchen|المطبخ','Kitchen and pantry|المطبخ والمخزن','u5',D(2,1),null),K('F-101','fob','Fob 101','Front doors 5:00 AM to 11:00 PM|الأبواب الأمامية 5:00 ص إلى 11:00 م','u2',D(0,5,2025),null),K('F-102','fob','Fob 102','Front doors 5:00 AM to 11:00 PM|الأبواب الأمامية 5:00 ص إلى 11:00 م','u4',D(3,2),null),K('F-103','fob','Fob 103','Education building|مبنى التعليم','ext:Ustadh Bilal',D(7,20),D(5,30,2027)),K('F-104','fob','Fob 104','Multipurpose hall side door|الباب الجانبي للقاعة متعددة الأغراض','ext:Rahman family (rental)',D(10,25),D(10,28)),K('F-105','fob','Fob 105','Front doors|الأبواب الأمامية','',null,null),K('F-106','fob','Fob 106','Front doors|الأبواب الأمامية','ext:Br. Yasin (lost)',D(1,1),null)];
KEYS.find(k=>k.id==='F-106').lost=true;
const ALARM=[{u:'u1',role:Q('Primary|أساسي')},{u:'u5',role:Q('Primary|أساسي')},{u:'u2',role:Q('Open and close|الفتح والإغلاق')},{name:'Imam Bilal Hassan',role:Q('Backup|احتياطي')},{name:'Br. Omar Farouk',role:Q('Backup|احتياطي')}];
const VIS=[{id:'vs1',name:'Jorge Ramirez',co:'CoolAir HVAC Services',host:'u1',purpose:'contractor',in:TM(10,26,8,10),out:null,badge:'C-14'},{id:'vs2',name:'Sarah Lee',co:'County food program',host:'u5',purpose:'meeting',in:TM(10,26,10,0),out:TM(10,26,11,5),badge:'V-31'},{id:'vs3',name:'David Chen',co:'Bayline Hood and Duct',host:'u1',purpose:'contractor',in:TM(10,25,14,0),out:TM(10,25,16,40),badge:'C-13'}];
const LOCKITEMS=['doors','windows','lights','ac','kitchen','alarm'];
const LOCKUP=[{at:TM(10,25,22,10),by:'u2',ok:6,miss:''},{at:TM(10,24,22,5),by:'u2',ok:6,miss:''},{at:TM(10,23,22,20),by:'u4',ok:5,miss:'windows'},{at:TM(10,22,22,0),by:'u2',ok:6,miss:''},{at:TM(10,21,23,5),by:'u2',ok:6,miss:''}];

/* ---------- utilities: 24 months, Ramadan 2025 (Mar) and 2026 (Feb-Mar) spikes ---------- */
const UTIL=[];const ram={'2025-2':1.28,'2025-1':1.05,'2026-1':1.24,'2026-2':1.18};
for(let i=23;i>=0;i--){const d=new Date(2026,10-i,1),m=d.getMonth(),y=d.getFullYear(),k=y+'-'+m,rf=ram[k]||1;
 const summer=[5,6,7,8].includes(m)?1.35:[11,0,1].includes(m)?0.92:1;const winter=[11,0,1,2].includes(m)?1.6:[5,6,7,8].includes(m)?0.45:0.9;
 const kwh=Math.round(7200*summer*rf*(0.95+R()*0.1)),th=Math.round(420*winter*(rf>1?1.12:1)*(0.93+R()*0.14)),gal=Math.round(48000*(rf>1?1.35:1)*([5,6,7,8].includes(m)?1.2:1)*(0.94+R()*0.12));
 UTIL.push({m:d,e:kwh,g:th,w:gal,ec:Math.round(kwh*0.31),gc:Math.round(th*1.95),wc:Math.round(gal/748*7.4)})}
const UREAD=[{u:'e',at:D(10,24),v:418220},{u:'g',at:D(10,24),v:62810},{u:'w',at:D(10,24),v:3984100}];

/* ---------- budget and capital ---------- */
const BUD=[['hvac',22000,17600],['plumb',8000,5240],['elec',6000,3100],['jan',14000,12650],['safety',9000,6900],['av',4000,1850],['bldg',18000,14900],['grounds',7000,5700],['veh',5000,3020]].map(([c,b,y])=>({c,b,y}));
const PROJ=[
 {id:'cp1',name:Q('Main roof replacement|استبدال سطح المبنى الرئيسي'),budget:148000,spent:9200,fund:Q('Capital campaign 2026|حملة البناء 2026'),phases:[['Roof survey|مسح السطح','done',D(1,15)],['Bids and contractor selection|العروض واختيار المقاول','active',D(11,20)],['Board approval|موافقة مجلس الإدارة','next',D(0,10,2027)],['Construction (after Ramadan)|التنفيذ (بعد رمضان)','next',D(3,1,2027)],['Final inspection|الفحص النهائي','next',D(4,15,2027)]]},
 {id:'cp2',name:Q("Men's wudu area renovation|تجديد ميضأة الرجال"),budget:64000,spent:41500,fund:Q('Sadaqah jariyah fund|صندوق الصدقة الجارية'),phases:[['Design|التصميم','done',D(2,1)],['Permits|التصاريح','done',D(5,10)],['Construction|التنفيذ','active',D(11,18)],['Close-out|الإغلاق','next',D(0,30,2027)]]},
 {id:'cp3',name:Q('Parking lot LED retrofit|تحويل إنارة الموقف إلى LED'),budget:21000,spent:0,fund:Q('Utility rebate and general fund|حافز شركة الكهرباء والصندوق العام'),phases:[['Energy audit|تدقيق الطاقة','done',D(9,1)],['Rebate application|طلب الحافز','active',D(11,5)],['Install|التركيب','next',D(1,15,2027)]]},
 {id:'cp4',name:Q('RTU-2 replacement|استبدال وحدة RTU-2'),budget:16200,spent:0,fund:Q('Reserve fund|صندوق الاحتياط'),phases:[['Quotes|عروض الأسعار','active',D(11,10)],['Order and install|الطلب والتركيب','next',D(1,1,2027)]]}];
PROJ.forEach(p=>p.phases=p.phases.map(([n,s,d])=>({n:Q(n),s,d})));

return {CAMPUS,BLDG,FLOORS,ROOMS,TEAM,TEAMS,VEND,ASSETS,STOCK,PARTS,POS,WOS,HIST,PMS,METERLOG,REQS,BK,SERIES,PRAY,CLEAN,CRIT,INSP,USAGE,READY,COMP,INCID,DRILLS,PLANS,KEYS,ALARM,VIS,LOCKITEMS,LOCKUP,UTIL,UREAD,BUD,PROJ};
};
