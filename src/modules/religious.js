/* Religious services: Jumuah khatib rotation, iqamah times (synced to Salah OS displays), imam service booking, certificates, Ramadan and Eid. */
(function(){
'use strict';
const {register,t,L,P,esc,ms,listItem,closeDlg,head,snack,fDay,fFull,fTime,kv}=MH;
const openDlg=h=>MH.openDlg(h.replace('class="dlg-body"','class="dlg-body rl_d"'));

/* ---------- strings ---------- */
const EN={
tJum:'Jumuah',tIq:'Iqamah times',tSv:'Imam services',tCert:'Certificates',tRam:'Ramadan & Eid',
schedule:'Schedule',roster:'Khatib roster',j1:'1st Jumuah',j2:'2nd Jumuah',thisFri:'This Friday',nextFri:'Next Friday',inWeeks:'In {n} weeks',
needK:'Needs a khatib',noTopic:'Topic not set yet',s_accepted:'Accepted',s_requested:'Requested',s_declined:'Declined',s_open:'Open',
jSum:'{a} of {b} khutbahs confirmed · {c} waiting for a reply · {d} need a khatib',
khatib:'Khatib',topic:'Khutbah topic',topicHelp:'Optional. The khatib can suggest one.',pickK:'Choose a khatib',kErr:'Choose a khatib to send the request to',kBlk:'{n} is not available this Friday. Choose someone else.',
sendReq:'Send request',save:'Save',cancel:'Cancel',remind:'Send reminder',swap:'Swap',markAcc:'Mark accepted',markDec:'Mark declined',
reqSent:'Request sent to {n}',reminded:'Reminder sent to {n}',saved:'Changes saved',accd:'{n} accepted',decd:'{n} declined. Choose a replacement.',
sentOn:'Request sent {d}',remOn:'Reminder sent {d}',replyNote:"Record the khatib's reply if they answered by phone or in person.",
swapT:'Swap with another khutbah',swapHint:'Both khatibs will be asked to confirm their new dates.',swapped:'Swapped. Both khatibs were asked to confirm.',noSwap:'There are no other assigned khutbahs to swap with.',
blocked:'not available',away:'away',av_ok:'Available',av_limited:'Once a month',av_away:'Away for now',
role_res:'Resident imam',role_asst:'Assistant imam',role_guest:'Guest khatib',role_youth:'Youth speaker',
spoke:'{n} khutbahs this year',last:'last on {d}',never:'none this year yet',rosterSub:'Who gives khutbahs, when they are free, and how often they spoke.',
addK:'Add khatib',kName:'Full name',kNameErr:"Enter the khatib's name",email:'Email',emailErr:'Enter a valid email, like name@example.com',role:'Role',kAdded:'{n} added to the roster',
avail:'Availability',blockouts:'Fridays they cannot give a khutbah',noBlk:'No blocked-out Fridays',addBlk:'Block out',friday:'Friday',blkErr:'Every upcoming Friday is already blocked out',blkAdded:'{d} blocked out',blkWarn:'{d} blocked out. They are scheduled that day, so choose a replacement.',unblk:'Friday available again',
upcomingK:'Upcoming khutbahs',none:'Nothing scheduled',freq:'How often they spoke',avSaved:'Availability updated',
syncT:'Synced to Salah OS displays',syncing:'Sending to Salah OS displays…',syncSub:'{n} displays online · last synced {w}',justNow:'just now',minsAgo:'{n} min ago',syncNow:'Sync now',synced:'All displays are up to date',
adhanAt:'Adhan {t}',iqAfter:'{n} min after adhan',jumSub:'Every Friday',from:'from {d}',
changeIq:'Change iqamah',prayer:'Prayer',mode:'How it is set',fixed:'Fixed time',after:'After adhan',newTime:'New iqamah time',mins:'Minutes after adhan',eff:'Starts on',effHelp:'Displays switch automatically on this day.',
timeErr:'Enter the new time',sameErr:'This is already the current time. Pick a different one.',minsErr:'Enter between 1 and 60 minutes',dateErr:'Pick today or a later date',
preview:'Preview on the displays',annSwitch:'Announce this change',annSwitchSub:'Tell the community before it starts',
scheduled:'Scheduled changes',noChanges:'No upcoming changes',announce:'Announce',announced:'Announced',remove:'Remove',removed:'Change removed',ivSaved:'Saved. {p} iqamah changes on {d}.',
annT:'Announce iqamah change',msg:'Message',ch:'Where to announce',ch_disp:'Ticker on Salah OS displays',ch_app:'Masjid Hub app notification',ch_mail:'Weekly email newsletter',ch_read:'Read out after prayers',chErr:'Pick at least one place to announce',annSent:'Announced in {n} places',annMsg:'Starting {d}, {p} iqamah will be at {t}.',
pubT:'Public booking page',pubSub:'Community members request a nikah, shahada and other services here. You confirm each request.',openForm:'Open booking form',copyLink:'Copy link',linkCopied:'Booking link copied',
requests:'Requests',agenda:'Imam agenda',st_new:'New',st_confirmed:'Confirmed',st_completed:'Completed',st_cancelled:'Cancelled',all:'All',noReq:'No requests here',noAgenda:'No appointments in the next two weeks',
sv_nikah:'Nikah (marriage)',sv_shahada:'Shahada',sv_counsel:'Family counseling',sv_consult:'Question for the imam',sv_visit:'Hospital or home visit',
sd_nikah:'The imam performs your marriage contract at the masjid.',sd_shahada:'Take your shahada with the imam and two witnesses.',sd_counsel:'Private, confidential guidance for couples and families.',sd_consult:'Ask a religious question in person.',sd_visit:'The imam visits a sick or elderly family member.',
min:'{n} min',bookT:'Request an imam service',stepN:'Step {a} of {b}',pickSv:'What do you need?',pickDay:'Pick a day',pickTime:'Pick a time',tz:'Times are in Pacific Time',noSlots:'No open times on this day',next:'Next',
details:'Your details',yName:'Your full name',nameErr:'Enter your name',phone:'Phone (optional)',groom:"Groom's full name",bride:"Bride's full name",groomErr:"Enter the groom's name",brideErr:"Enter the bride's name",note:'Anything the imam should know? (optional)',submit:'Request appointment',slotErr:'Pick a time to continue',
gotIt:'Request received',gotSub:"The imam's office will confirm by email within one day.",addCal:'Add to calendar',calAdded:'Added to your calendar',done:'Done',publicNote:'This is the form community members see on the masjid website.',
when:'When',imam:'Imam',contact:'Contact',couple:'Couple',reqMsg:'Message',notes:'Private notes',addNote:'Add note',noteErr:'Write a note first',noteAdded:'Note added',noNotes:'No notes yet. Only staff can see notes.',
confirm:'Confirm',decline:'Decline',cancelAp:'Cancel appointment',complete:'Mark completed',reopen:'Reopen',viewCert:'View certificate',
stChanged:'Marked {s}',confirmedMsg:'Confirmed. {n} was emailed the details.',imamChanged:'Imam updated',
recT:'Record nikah details',recTS:'Record shahada details',wali:'Wali (guardian of the bride)',mahr:'Mahr',w1:'First witness',w2:'Second witness',mname:'Chosen Muslim name (optional)',reqF:'Needed for the certificate',recSave:'Complete and create certificate',compDone:'Completed. The certificate is ready.',amp:' & ',
certsSub:'A certificate is created when a nikah or shahada is marked completed.',noCerts:'No certificates yet',print:'Print',
cNikah:'Certificate of Marriage',cShahada:'Certificate of Shahada',cCertify:'This certifies that',cMarried:'were joined in marriage according to Islamic law on',cShah:'declared the shahada, bearing witness that there is no god but Allah and that Muhammad is His Messenger, on',cAt:'at Masjid Al-Huda',
cMname:'Muslim name',cOff:'Officiant',cWit:'Witnesses',cNo:'Certificate no.',cSample:'Sample certificate for this demo. It is not a legal document; a civil marriage license is filed separately.',
taraweeh:'Taraweeh',eid:'Eid prayer',ramT:'Ramadan 1448',ramSub:'Expected to begin {d}. Final dates depend on the moon sighting.',nightN:'Night {n}',juz:'Juz {n}',nSum:'{a} of {b} nights fully assigned',needQ:'Needs a qari',q1:'First 10 rakat',q2:'Last 10 rakat',assigned:'Assigned',assignT:'Taraweeh, night {n}',qSaved:'Night {n} updated',nobody:'Not assigned',rng:'Nights {a}–{b}',
eidT:'Eid al-Fitr',eidSub:'Expected {d}. Several prayers so everyone has room.',shiftN:'Prayer {n}',addShift:'Add prayer',editShift:'Edit prayer',time:'Prayer time',loc:'Location',loc_main:'Main prayer hall',loc_gym:'Gym (overflow)',loc_tent:'Parking lot tent',shiftSaved:'Eid prayer saved',shiftRemoved:'Eid prayer removed',shiftDup:'A prayer already starts at this time in this location',
homeNew:'New service requests',hNext:'Jumuah: {n}',hReq:'{n} new imam service requests',hReqSub:'Confirm or decline them',hSlot:'{d}: {j} needs a khatib',hSlotSub:'Choose a khatib and send a request',hIq:'{p} iqamah change not announced',hIqSub:'Starts {d}',review:'Review',
sumL:'Next Jumuah: {n} · {r} new requests',cBook:'Book an imam service',cKhatib:'Schedule a khatib',cIq:'Change an iqamah time',fabAssign:'Assign khatib',srIq:'Iqamah times and Salah OS displays'};
const AR={
tJum:'الجمعة',tIq:'أوقات الإقامة',tSv:'خدمات الإمام',tCert:'الشهادات',tRam:'رمضان والعيد',
schedule:'الجدول',roster:'قائمة الخطباء',j1:'الجمعة الأولى',j2:'الجمعة الثانية',thisFri:'هذه الجمعة',nextFri:'الجمعة القادمة',inWeeks:'بعد {n} أسابيع',
needK:'تحتاج إلى خطيب',noTopic:'لم يُحدَّد الموضوع بعد',s_accepted:'مقبول',s_requested:'بانتظار الرد',s_declined:'معتذر',s_open:'شاغر',
jSum:'{a} من {b} خطبة مؤكدة · {c} بانتظار الرد · {d} تحتاج إلى خطيب',
khatib:'الخطيب',topic:'موضوع الخطبة',topicHelp:'اختياري. يمكن للخطيب اقتراح موضوع.',pickK:'اختر خطيبًا',kErr:'اختر خطيبًا لإرسال الطلب إليه',kBlk:'{n} غير متاح في هذه الجمعة. اختر شخصًا آخر.',
sendReq:'إرسال الطلب',save:'حفظ',cancel:'إلغاء',remind:'إرسال تذكير',swap:'تبديل',markAcc:'تسجيل القبول',markDec:'تسجيل الاعتذار',
reqSent:'أُرسل الطلب إلى {n}',reminded:'أُرسل تذكير إلى {n}',saved:'تم حفظ التغييرات',accd:'قبِل {n} الخطبة',decd:'اعتذر {n}. اختر بديلًا.',
sentOn:'أُرسل الطلب {d}',remOn:'أُرسل التذكير {d}',replyNote:'سجّل رد الخطيب إن أجاب هاتفيًا أو شخصيًا.',
swapT:'تبديل مع خطبة أخرى',swapHint:'سيُطلب من الخطيبين تأكيد موعديهما الجديدين.',swapped:'تم التبديل. طُلب من الخطيبين التأكيد.',noSwap:'لا توجد خطب أخرى مُسندة للتبديل معها.',
blocked:'غير متاح',away:'مسافر',av_ok:'متاح',av_limited:'مرة في الشهر',av_away:'غير متاح حاليًا',
role_res:'الإمام المقيم',role_asst:'الإمام المساعد',role_guest:'خطيب ضيف',role_youth:'متحدث للشباب',
spoke:'{n} خطبة هذا العام',last:'آخرها في {d}',never:'لا خطب هذا العام بعد',rosterSub:'من يخطب، ومتى يكون متاحًا، وكم مرة خطب.',
addK:'إضافة خطيب',kName:'الاسم الكامل',kNameErr:'أدخل اسم الخطيب',email:'البريد الإلكتروني',emailErr:'أدخل بريدًا صحيحًا مثل name@example.com',role:'الصفة',kAdded:'أُضيف {n} إلى قائمة الخطباء',
avail:'التوفّر',blockouts:'جُمَع لا يستطيع الخطابة فيها',noBlk:'لا توجد جُمَع محجوبة',addBlk:'حجب',friday:'الجمعة',blkErr:'جميع الجُمَع القادمة محجوبة بالفعل',blkAdded:'حُجبت جمعة {d}',blkWarn:'حُجبت جمعة {d}. لديه خطبة في ذلك اليوم، فاختر بديلًا.',unblk:'أصبحت الجمعة متاحة مجددًا',
upcomingK:'الخطب القادمة',none:'لا شيء مجدول',freq:'عدد مرات الخطابة',avSaved:'تم تحديث التوفّر',
syncT:'متزامن مع شاشات Salah OS',syncing:'جارٍ الإرسال إلى شاشات Salah OS…',syncSub:'{n} شاشات متصلة · آخر مزامنة {w}',justNow:'الآن',minsAgo:'قبل {n} د',syncNow:'مزامنة الآن',synced:'جميع الشاشات محدَّثة',
adhanAt:'الأذان {t}',iqAfter:'بعد الأذان بـ{n} د',jumSub:'كل يوم جمعة',from:'من {d}',
changeIq:'تغيير الإقامة',prayer:'الصلاة',mode:'طريقة التحديد',fixed:'وقت ثابت',after:'بعد الأذان',newTime:'وقت الإقامة الجديد',mins:'عدد الدقائق بعد الأذان',eff:'يبدأ في',effHelp:'تتغيّر الشاشات تلقائيًا في هذا اليوم.',
timeErr:'أدخل الوقت الجديد',sameErr:'هذا هو الوقت الحالي. اختر وقتًا مختلفًا.',minsErr:'أدخل عددًا بين 1 و60 دقيقة',dateErr:'اختر تاريخ اليوم أو تاريخًا لاحقًا',
preview:'المعاينة على الشاشات',annSwitch:'الإعلان عن هذا التغيير',annSwitchSub:'أبلِغ المصلين قبل بدء التغيير',
scheduled:'تغييرات مجدولة',noChanges:'لا توجد تغييرات قادمة',announce:'إعلان',announced:'تم الإعلان',remove:'إزالة',removed:'أُزيل التغيير',ivSaved:'تم الحفظ. تتغيّر إقامة {p} في {d}.',
annT:'الإعلان عن تغيير الإقامة',msg:'نص الإعلان',ch:'أين يُعلَن',ch_disp:'الشريط الإخباري على شاشات Salah OS',ch_app:'إشعار في تطبيق Masjid Hub',ch_mail:'النشرة البريدية الأسبوعية',ch_read:'يُقرأ بعد الصلوات',chErr:'اختر مكانًا واحدًا على الأقل للإعلان',annSent:'تم الإعلان في {n} أماكن',annMsg:'ابتداءً من {d} ستكون إقامة {p} الساعة {t}.',
pubT:'صفحة الحجز العامة',pubSub:'يطلب أفراد المجتمع من هنا عقد النكاح وإشهار الإسلام وغيرهما، وأنت تؤكد كل طلب.',openForm:'فتح نموذج الحجز',copyLink:'نسخ الرابط',linkCopied:'نُسخ رابط الحجز',
requests:'الطلبات',agenda:'جدول الإمام',st_new:'جديد',st_confirmed:'مؤكد',st_completed:'مكتمل',st_cancelled:'ملغى',all:'الكل',noReq:'لا توجد طلبات هنا',noAgenda:'لا مواعيد في الأسبوعين القادمين',
sv_nikah:'عقد النكاح',sv_shahada:'إشهار الإسلام',sv_counsel:'استشارة أسرية',sv_consult:'سؤال للإمام',sv_visit:'زيارة مستشفى أو منزل',
sd_nikah:'يعقد الإمام عقد زواجكما في المسجد.',sd_shahada:'انطق بالشهادتين مع الإمام بحضور شاهدين.',sd_counsel:'إرشاد خاص وسرّي للأزواج والأسر.',sd_consult:'اسأل سؤالًا شرعيًا وجهًا لوجه.',sd_visit:'يزور الإمام مريضًا أو مسنًّا من الأسرة.',
min:'{n} دقيقة',bookT:'طلب خدمة من الإمام',stepN:'الخطوة {a} من {b}',pickSv:'ماذا تحتاج؟',pickDay:'اختر يومًا',pickTime:'اختر وقتًا',tz:'الأوقات بتوقيت المحيط الهادئ',noSlots:'لا أوقات متاحة في هذا اليوم',next:'التالي',
details:'بياناتك',yName:'اسمك الكامل',nameErr:'أدخل اسمك',phone:'الهاتف (اختياري)',groom:'اسم الزوج الكامل',bride:'اسم الزوجة الكامل',groomErr:'أدخل اسم الزوج',brideErr:'أدخل اسم الزوجة',note:'هل هناك ما ينبغي أن يعرفه الإمام؟ (اختياري)',submit:'طلب الموعد',slotErr:'اختر وقتًا للمتابعة',
gotIt:'تم استلام طلبك',gotSub:'سيؤكد مكتب الإمام الموعد عبر البريد خلال يوم واحد.',addCal:'إضافة إلى التقويم',calAdded:'أُضيف إلى تقويمك',done:'تم',publicNote:'هذا هو النموذج الذي يراه أفراد المجتمع على موقع المسجد.',
when:'الموعد',imam:'الإمام',contact:'التواصل',couple:'الزوجان',reqMsg:'الرسالة',notes:'ملاحظات خاصة',addNote:'إضافة ملاحظة',noteErr:'اكتب الملاحظة أولًا',noteAdded:'أُضيفت الملاحظة',noNotes:'لا ملاحظات بعد. الموظفون فقط يرون الملاحظات.',
confirm:'تأكيد',decline:'اعتذار',cancelAp:'إلغاء الموعد',complete:'تحديده كمكتمل',reopen:'إعادة فتح',viewCert:'عرض الشهادة',
stChanged:'الحالة الآن: {s}',confirmedMsg:'تم التأكيد. أُرسلت التفاصيل إلى {n}.',imamChanged:'تم تغيير الإمام',
recT:'تسجيل بيانات عقد النكاح',recTS:'تسجيل بيانات إشهار الإسلام',wali:'وليّ الزوجة',mahr:'المهر',w1:'الشاهد الأول',w2:'الشاهد الثاني',mname:'الاسم الإسلامي المختار (اختياري)',reqF:'مطلوب للشهادة',recSave:'إكمال وإنشاء الشهادة',compDone:'اكتمل. الشهادة جاهزة.',amp:' و',
certsSub:'تُنشأ الشهادة عند تحديد عقد النكاح أو إشهار الإسلام كمكتمل.',noCerts:'لا توجد شهادات بعد',print:'طباعة',
cNikah:'شهادة عقد زواج',cShahada:'شهادة إشهار الإسلام',cCertify:'نشهد بأنّ',cMarried:'قد عُقد زواجهما وفق الشريعة الإسلامية بتاريخ',cShah:'قد نطق بالشهادتين، شاهدًا أن لا إله إلا الله وأن محمدًا رسول الله، بتاريخ',cAt:'في مسجد الهدى',
cMname:'الاسم الإسلامي',cOff:'العاقد',cWit:'الشهود',cNo:'رقم الشهادة',cSample:'شهادة نموذجية لهذا العرض، وليست وثيقة رسمية. يُسجَّل عقد الزواج المدني بشكل منفصل.',
taraweeh:'التراويح',eid:'صلاة العيد',ramT:'رمضان 1448',ramSub:'يُتوقَّع أن يبدأ {d}. تتحدد المواعيد النهائية برؤية الهلال.',nightN:'الليلة {n}',juz:'الجزء {n}',nSum:'{a} من {b} ليلة مكتملة الإسناد',needQ:'تحتاج إلى قارئ',q1:'الركعات العشر الأولى',q2:'الركعات العشر الأخيرة',assigned:'مكتملة',assignT:'التراويح، الليلة {n}',qSaved:'تم تحديث الليلة {n}',nobody:'غير مُسند',rng:'الليالي {a}–{b}',
eidT:'عيد الفطر',eidSub:'يُتوقَّع {d}. عدة صلوات حتى يجد الجميع مكانًا.',shiftN:'الصلاة {n}',addShift:'إضافة صلاة',editShift:'تعديل الصلاة',time:'وقت الصلاة',loc:'المكان',loc_main:'قاعة الصلاة الرئيسية',loc_gym:'الصالة الرياضية (إضافية)',loc_tent:'خيمة موقف السيارات',shiftSaved:'تم حفظ صلاة العيد',shiftRemoved:'أُزيلت صلاة العيد',shiftDup:'توجد صلاة في هذا الوقت وهذا المكان بالفعل',
homeNew:'طلبات خدمة جديدة',hNext:'خطبة الجمعة: {n}',hReq:'{n} طلبات جديدة لخدمات الإمام',hReqSub:'أكّدها أو اعتذر عنها',hSlot:'{d}: {j} تحتاج إلى خطيب',hSlotSub:'اختر خطيبًا وأرسل له طلبًا',hIq:'لم يُعلَن عن تغيير إقامة {p}',hIqSub:'يبدأ {d}',review:'مراجعة',
sumL:'الجمعة القادمة: {n} · {r} طلبات جديدة',cBook:'حجز خدمة من الإمام',cKhatib:'جدولة خطيب',cIq:'تغيير وقت إقامة',fabAssign:'إسناد خطيب',srIq:'أوقات الإقامة وشاشات Salah OS'};
const pre=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>['rl_'+k,v]));
const r=(k,v)=>t('rl_'+k,v);
const other=k=>(MH.lang==='ar'?EN:AR)[k];

/* ---------- helpers ---------- */
const TODAY=new Date(2026,10,26);
const pad=n=>String(n).padStart(2,'0');
const iso=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const pd=s=>{const[y,m,d]=String(s||'').split('-').map(Number);return y&&m&&d?new Date(y,m-1,d):null};
const addD=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
const same=(a,b)=>iso(a)===iso(b);
const toM=hm=>{const[h,m]=hm.split(':').map(Number);return h*60+m};
const fromM=x=>pad(Math.floor(x/60)%24)+':'+pad(x%60);
const tm=hm=>hm?fTime(new Date(2026,0,1,...hm.split(':').map(Number))):'';
const at=(d,hm)=>new Date(d.getFullYear(),d.getMonth(),d.getDate(),...hm.split(':').map(Number));
const nm=x=>L(x)||'';
const val=id=>{const e=document.getElementById(id);return e?e.value.trim():''};
const EMAIL=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const upd=()=>MH.render();
const tf=(id,lb,v,o={})=>`<label class="tf rl_f ${o.err?'err':''}">${o.area?`<textarea id="${id}">${esc(v??'')}</textarea>`:`<input id="${id}" type="${o.type||'text'}" value="${esc(v??'')}"${o.auto?' data-autofocus':''}${o.err?' aria-invalid="true"':''}>`}<span class="lbl">${esc(lb)}</span>${o.err||o.help?`<span class="help">${esc(o.err||o.help)}</span>`:''}</label>`;
const sel=(id,lb,opts,v,err)=>`<label class="tf rl_f ${err?'err':''}"><select id="${id}">${opts.map(([x,l,dis])=>`<option value="${esc(x)}"${x===v?' selected':''}${dis?' disabled':''}>${esc(l)}</option>`).join('')}</select><span class="lbl">${esc(lb)}</span>${ms('arrow_drop_down','trail')}${err?`<span class="help">${esc(err)}</span>`:''}</label>`;
const seg=(act,cur,opts,full)=>`<div class="seg ${full?'full':''}" role="group">${opts.map(([v,l])=>`<button class="st ${cur===v?'on':''}" data-act="${act}" data-v="${v}" aria-pressed="${cur===v}">${cur===v?ms('check'):''}${esc(l)}</button>`).join('')}</div>`;
const backHead=(title,act,data)=>head(title,'arrow_back',act,data).replace('class="ms ">arrow_back','class="ms flip">arrow_back');
const errLine=m=>`<div class="rl_err" role="alert">${ms('error')}<span>${esc(m)}</span></div>`;
const foot=b=>`<div class="dlg-foot">${b}</div>`;
const btn=(cls,act,label,data='',ic)=>`<button class="btn ${cls} ${ic?'has-icon':''} st" data-act="${act}" ${data}>${ic?ms(ic):''}${esc(label)}</button>`;

/* ---------- sample data (fictional) ---------- */
const K=[
 {id:'k1',n:P('Imam Bilal Hassan','الإمام بلال حسن'),role:'res',email:'imam.bilal@alhuda.example',av:'ok',past:12,last:new Date(2026,10,13),blk:[]},
 {id:'k2',n:P('Sh. Ahmad Karim','الشيخ أحمد كريم'),role:'asst',email:'ahmad.karim@alhuda.example',av:'ok',past:9,last:new Date(2026,10,20),blk:['2026-12-25']},
 {id:'k3',n:P('Dr. Hassan Malik','د. حسن مالك'),role:'guest',email:'hmalik@example.org',av:'limited',past:5,last:new Date(2026,9,30),blk:[]},
 {id:'k4',n:P('Ust. Yusuf Ibrahim','الأستاذ يوسف إبراهيم'),role:'guest',email:'yusuf.i@example.org',av:'ok',past:4,last:new Date(2026,10,6),blk:[]},
 {id:'k5',n:P('Br. Omar Haddad','الأخ عمر حداد'),role:'youth',email:'omar.h@example.org',av:'ok',past:2,last:new Date(2026,8,18),blk:[]},
 {id:'k6',n:P('Sh. Kareem Abdullah','الشيخ كريم عبد الله'),role:'guest',email:'kabdullah@example.org',av:'away',past:3,last:new Date(2026,7,21),blk:['2026-12-18','2026-12-25','2027-01-01']}];
const QR=[{id:'q1',n:P('Hafiz Ibrahim Saeed','الحافظ إبراهيم سعيد')},{id:'q2',n:P('Hafiz Zakariya Noor','الحافظ زكريا نور')}];
const IM=['k1','k2'];
const FRI=[0,1,2,3,4,5].map(i=>addD(new Date(2026,10,27),7*i));
const seed=[[['k1',P('Gratitude in hard times','الشكر في الشدائد'),'accepted'],['k5',P('Youth and the masjid','الشباب والمسجد'),'accepted']],
 [['k2',P('Rights of neighbors','حقوق الجار'),'accepted'],['k4',P('Honesty in trade','الأمانة في التجارة'),'requested']],
 [['k3',P('Raising children with faith','تربية الأبناء على الإيمان'),'requested'],['k1',P('The virtue of patience','فضل الصبر'),'accepted']],
 [['k1',P('Preparing for the new year','الاستعداد للعام الجديد'),'accepted'],['k6',P('Mercy between people','الرحمة بين الناس'),'declined']],
 [[null,'','open'],['k4',P('Keeping family ties','صلة الرحم'),'requested']],
 [[null,'','open'],[null,'','open']]];
const SL=[];FRI.forEach((d,i)=>seed[i].forEach(([k,tp,s],j)=>SL.push({id:'s'+i+j,d,n:j+1,k,tp,st:s,sent:k?addD(TODAY,-8+i):null,rem:null})));
const IQ=[{k:'fajr',ic:'wb_twilight',a:'05:44',i:'06:15'},{k:'dhuhr',ic:'light_mode',a:'12:03',i:'13:30'},{k:'asr',ic:'partly_cloudy_day',a:'14:44',i:'15:15'},
 {k:'maghrib',ic:'wb_twilight',a:'17:01',i:'17:06',rel:5},{k:'isha',ic:'dark_mode',a:'18:20',i:'19:30'},{k:'jum1',ic:'groups',a:null,i:'12:30'},{k:'jum2',ic:'groups',a:null,i:'13:30'}];
const CH=[{id:'c1',k:'fajr',to:'06:30',rel:null,eff:new Date(2026,11,6),ann:false,done:false}];
const DISP=[P('Main prayer hall','قاعة الصلاة الرئيسية'),P("Sisters' hall",'مصلى النساء'),P('Lobby entrance','مدخل البهو')];
const SV=[{id:'nikah',ic:'favorite',dur:60},{id:'shahada',ic:'auto_awesome',dur:30},{id:'counsel',ic:'forum',dur:45},{id:'consult',ic:'help',dur:30},{id:'visit',ic:'local_hospital',dur:60}];
const q=(id,sv,name,email,at,st,im,d={},msg='',notes=[],cert='')=>({id,sv,name,email,phone:'',at,st,imam:im,d,msg,notes,cert});
const RQ=[
 q('r1','nikah',P('Khalid Mansour','خالد منصور'),'khalid.m@example.com',new Date(2026,11,5,11,0),'new','k1',{groom:P('Khalid Mansour','خالد منصور'),bride:P('Huda Nasser','هدى ناصر')},P('We would like a small ceremony with about 30 guests.','نرغب في حفل صغير بحضور نحو 30 ضيفًا.')),
 q('r2','shahada',P('Daniel Brooks','دانيال بروكس'),'dbrooks@example.com',new Date(2026,10,29,12,0),'confirmed','k1',{},P('I have been attending the Sunday open house for a few months.','أحضر يوم الأحد المفتوح منذ عدة أشهر.'),[{t:new Date(2026,10,24),x:P('Br. Yusuf will be one of the witnesses.','سيكون الأخ يوسف أحد الشاهدين.')}]),
 q('r3','counsel',P('Aisha Rahman','عائشة رحمن'),'aisha.r@example.com',new Date(2026,10,30,10,30),'new','k2'),
 q('r4','consult',P('Hamza Ali','حمزة علي'),'hamza.ali@example.com',new Date(2026,11,1,11,0),'confirmed','k2',{},P('Question about zakat on retirement savings.','سؤال عن زكاة مدخرات التقاعد.')),
 q('r5','nikah',P('Omar Haddad','عمر حداد'),'omar.h@example.org',new Date(2026,10,21,13,0),'completed','k1',{groom:P('Omar Haddad','عمر حداد'),bride:P('Zainab Qureshi','زينب قريشي'),wali:P('Ibrahim Qureshi','إبراهيم قريشي'),mahr:P('$5,000 and a copy of the Quran','5000 دولار ونسخة من المصحف'),w1:P('Ahmed Saleh','أحمد صالح'),w2:P('Yusuf Ibrahim','يوسف إبراهيم')},'',[],'AH-2026-031'),
 q('r6','shahada',P('Sarah Mitchell','سارة ميتشل'),'smitchell@example.com',new Date(2026,10,22,12,30),'completed','k2',{mname:P('Sumayyah','سمية'),w1:P('Fatima Noor','فاطمة نور'),w2:P('Mariam Khalil','مريم خليل')},'',[],'AH-2026-032'),
 q('r7','visit',P('Ahmed Saleh','أحمد صالح'),'ahmed.saleh@example.com',new Date(2026,11,2,10,0),'new','k1',{},P('My father is at Valley Medical Center, room 412.','والدي في مركز فالي الطبي، الغرفة 412.'))];
const NT=[...Array(30)].map((_,i)=>{const n=i+1;return{n,d:addD(new Date(2027,1,7),i),a:n<=20?(n%2?'q1':'q2'):(n%2?'q1':null),b:n<=20?(n%3?'k1':'k2'):(n%2?'k1':'q2')}});
const SH=[{id:'e1',time:'07:30',loc:'main',im:'k1'},{id:'e2',time:'09:00',loc:'main',im:'k2'},{id:'e3',time:'09:00',loc:'gym',im:'k4'}];
let certSeq=33;
const st=MH.state.religious={tab:'jumuah',jv:'sched',sv:'req',sf:'new',rv:'tar',rng:0,sync:'ok',syncAt:Date.now()-2*60000,bk:null,iqf:null,chs:{disp:1,app:1,mail:0,read:1},drafts:{}};

/* ---------- lookups ---------- */
const kOf=id=>K.find(k=>k.id===id)||QR.find(k=>k.id===id);
const kName=id=>{const k=kOf(id);return k?nm(k.n):''};
const svOf=id=>SV.find(s=>s.id===id);
const svName=id=>r('sv_'+id);
const pl=k=>k==='jum1'?r('j1'):k==='jum2'?r('j2'):t(k);
const jt=n=>IQ.find(x=>x.k==='jum'+n).i;
const qName=x=>x.sv==='nikah'&&x.d.groom?nm(x.d.groom)+r('amp')+nm(x.d.bride):nm(x.name);
const relFri=d=>{const w=Math.round((d-FRI[0])/6048e5);return w===0?r('thisFri'):w===1?r('nextFri'):r('inWeeks',{n:w})};
const STAG={accepted:['ok','check_circle'],requested:['warn','schedule'],declined:['bad','cancel'],open:['neutral','person_add']};
const RTAG={new:'warn',confirmed:'ok',completed:'info',cancelled:'neutral'};
const AVT={ok:'ok',limited:'info',away:'neutral'};
const unavailable=(k,d)=>k&&(k.av==='away'||k.blk.includes(iso(d)));
const pendingCh=k=>CH.filter(c=>c.k===k&&!c.done).sort((a,b)=>a.eff-b.eff)[0];
const needSlots=()=>SL.filter(s=>s.st==='open'||s.st==='declined');

/* ---------- Jumuah ---------- */
function slotItem(s){const sub=r('j'+s.n)+' · '+tm(jt(s.n))+' · '+(nm(s.tp)||r('noTopic'));const[tone,icon]=STAG[s.st];
 return listItem(s.k?{avatar:kName(s.k),title:kName(s.k),sub,tag:{tone,icon,label:r('s_'+s.st)},act:'rl_slot',data:{id:s.id}}
  :{icon:'person_add',tone:'md',title:r('needK'),sub,tag:{tone,label:r('s_open')},act:'rl_slot',data:{id:s.id}})}
function friCard(d){return `<div class="card outlined rl_fri"><div class="rl_frih"><span class="datebox"><b class="num">${d.getDate()}</b><small>${esc(MH.fMon(d))}</small></span><div><h2 class="t-title-m rl_h">${esc(fFull(d))}</h2><div class="t-body-m muted">${esc(relFri(d))}</div></div></div><div class="list">${SL.filter(s=>s.d===d).map(slotItem).join('')}</div></div>`}
function jumView(){const top=`<div class="rl_bar2">${seg('rl_jv',st.jv,[['sched',r('schedule')],['roster',r('roster')]])}</div>`;
 if(st.jv==='roster')return top+rosterHTML();
 const a=SL.filter(s=>s.st==='accepted').length,c=SL.filter(s=>s.st==='requested').length,d=needSlots().length;
 return top+`<p class="t-body-m muted">${esc(r('jSum',{a,b:SL.length,c,d}))}</p><div class="rl_stack">${FRI.map(friCard).join('')}</div>`}
function rosterHTML(){const mx=Math.max(...K.map(k=>k.past),1);
 return `<div class="section-h"><div class="t-body-m muted">${r('rosterSub')}</div></div><div class="list">${K.map(k=>{const up=SL.filter(s=>s.k===k.id&&s.st!=='declined').length;
  return `<button class="li st" data-act="rl_khatib" data-id="${k.id}"><span class="avatar">${esc(MH.initials(nm(k.n)))}</span><span class="grow"><div class="t-body-l">${esc(nm(k.n))}</div><div class="t-body-m muted">${esc(r('role_'+k.role))} · ${esc(r('spoke',{n:k.past}))}${up?' · '+esc(r('upcomingK'))+' '+up:''}</div><div class="bar rl_fq" aria-hidden="true"><i style="width:${Math.round(k.past/mx*100)}%"></i></div></span><span class="tag ${AVT[k.av]}">${esc(r('av_'+k.av))}</span></button>`}).join('')}</div>`}
function slotDlg(id,dr,e={}){const s=SL.find(x=>x.id===id);const cur=dr?dr.k:(s.k||'');const tp=dr?dr.tp:nm(s.tp);
 const opts=[['',r('pickK')],...K.map(k=>[k.id,nm(k.n)+(unavailable(k,s.d)?' ('+r(k.av==='away'?'away':'blocked')+')':''),unavailable(k,s.d)&&k.id!==cur])];
 const[tone,icon]=STAG[s.st];const assigned=s.st==='accepted'||s.st==='requested';
 const meta=[s.sent&&s.k?r('sentOn',{d:fDay(s.sent)}):'',s.rem?r('remOn',{d:fDay(s.rem)}):''].filter(Boolean).join(' · ');
 openDlg(head(esc(r('j'+s.n)+' · '+fDay(s.d)))+`<div class="dlg-body"><div class="rl_meta"><span class="tag ${tone}">${ms(icon)}${esc(r('s_'+s.st))}</span><span class="t-body-s muted">${esc(tm(jt(s.n)))}${meta?' · '+esc(meta):''}</span></div>
 <div class="form">${sel('rl_sk',r('khatib'),opts,cur,e.k)}${tf('rl_stp',r('topic'),tp,{help:r('topicHelp')})}</div>
 ${s.st==='requested'?`<div class="card outlined rl_reply"><div class="t-body-m muted">${r('replyNote')}</div><div class="btn-row">${btn('outlined','rl_reply',r('markAcc'),`data-id="${id}" data-v="accepted"`,'check')}${btn('outlined','rl_reply',r('markDec'),`data-id="${id}" data-v="declined"`,'close')}</div></div>`:''}</div>`
 +foot(`${s.k?btn('text','rl_swap',r('swap'),`data-id="${id}"`,'swap_horiz'):''}${s.st==='requested'?btn('tonal','rl_remind',r('remind'),`data-id="${id}"`,'notifications'):''}${btn('filled','rl_slotSave',assigned?r('save'):r('sendReq'),`data-id="${id}"`,assigned?'':'send')}`).replace('class="ms ">send','class="ms flip">send'))}
function khatibDlg(id,e){const k=kOf(id);const up=SL.filter(s=>s.k===id&&s.st!=='declined');const free=FRI.filter(d=>!k.blk.includes(iso(d)));
 openDlg(head(esc(nm(k.n)))+`<div class="dlg-body"><div class="rl_meta"><span class="avatar">${esc(MH.initials(nm(k.n)))}</span><div><div class="t-title-m">${esc(nm(k.n))}</div><div class="t-body-m muted">${esc(r('role_'+k.role))}</div></div></div>
 ${kv('mail',r('email'),esc(k.email))}${kv('bar_chart',r('freq'),esc(r('spoke',{n:k.past})+' · '+(k.last?r('last',{d:fDay(k.last)}):r('never'))))}
 <h2 class="t-title-s rl_h rl_lbl">${r('avail')}</h2>${seg('rl_kAv',k.av,['ok','limited','away'].map(a=>[a,r('av_'+a)]),true).replace(/data-act="rl_kAv"/g,`data-act="rl_kAv" data-id="${id}"`)}
 <h2 class="t-title-s rl_h rl_lbl">${r('blockouts')}</h2><div class="rl_chips">${k.blk.length?k.blk.map(b=>`<button class="chip on st" data-act="rl_kUnblk" data-id="${id}" data-v="${b}" aria-label="${esc(r('remove')+' '+fDay(pd(b)))}">${ms('event_busy')}${esc(fDay(pd(b)))}${ms('close')}</button>`).join(''):`<span class="t-body-m muted">${r('noBlk')}</span>`}</div>
 <div class="rl_addrow">${sel('rl_blk',r('friday'),free.map(d=>[iso(d),fDay(d)]),free[0]?iso(free[0]):'',e)}${btn('tonal','rl_kBlk',r('addBlk'),`data-id="${id}"`)}</div>
 <h2 class="t-title-s rl_h rl_lbl">${r('upcomingK')}</h2><div class="list">${up.map(s=>listItem({date:s.d,title:nm(s.tp)||r('noTopic'),sub:r('j'+s.n)+' · '+r('s_'+s.st)})).join('')||`<div class="empty">${r('none')}</div>`}</div></div>`
 +foot(btn('filled','closeDlg',r('done'))))}
function kAddDlg(f={},e={}){openDlg(head(r('addK'))+`<div class="dlg-body"><div class="form">${tf('rl_kn',r('kName'),f.n,{err:e.n,auto:1})}${tf('rl_ke',r('email'),f.e,{type:'email',err:e.e})}${sel('rl_kr',r('role'),['guest','res','asst','youth'].map(x=>[x,r('role_'+x)]),f.r||'guest')}</div></div>`+foot(btn('text','closeDlg',r('cancel'))+btn('filled','rl_kSave',r('save'))))}

/* ---------- Iqamah ---------- */
function syncCard(){const busy=st.sync==='busy';const m=Math.max(0,Math.round((Date.now()-st.syncAt)/60000));
 return `<div class="rl_sync" id="rl_sync"><span class="lead sq">${ms(busy?'sync':'cast_connected')}</span><div class="grow"><h2 class="t-title-m rl_h" aria-live="polite">${r(busy?'syncing':'syncT')}</h2><div class="t-body-m">${esc(r('syncSub',{n:DISP.length,w:m<1?r('justNow'):r('minsAgo',{n:m})}))}</div><div class="rl_chips">${DISP.map(d=>`<span class="tag neutral">${ms('tv')}${esc(nm(d))}</span>`).join('')}</div></div>${btn('outlined','rl_sync',r('syncNow'),busy?'disabled':'','sync')}</div>`}
const chTime=c=>c.to;
function iqView(){const rows=IQ.map(p=>{const c=pendingCh(p.k);
 return `<button class="li st" data-act="rl_iqEdit" data-k="${p.k}"><span class="lead pri">${ms(p.ic)}</span><span class="grow"><div class="t-body-l">${esc(pl(p.k))}</div><div class="t-body-m muted">${esc(p.a?r('adhanAt',{t:tm(p.a)}):r('jumSub'))}${p.rel?' · '+esc(r('iqAfter',{n:p.rel})):''}</div>${c?`<span class="tag info rl_chg">${ms('update')}${esc(tm(chTime(c))+' · '+r('from',{d:fDay(c.eff)}))}</span>`:''}</span><span class="rl_iqt num">${esc(tm(p.i))}</span></button>`}).join('');
 const sch=CH.filter(c=>!c.done).sort((a,b)=>a.eff-b.eff);
 return syncCard()+`<div class="section"><div class="section-h"><h2 class="t-title-m rl_h">${r('tIq')}</h2>${btn('text','rl_iqEdit',r('changeIq'),'','edit')}</div><div class="list">${rows}</div></div>
 <div class="section"><div class="section-h"><h2 class="t-title-m rl_h">${r('scheduled')}</h2></div><div class="list">${sch.map(c=>{const p=IQ.find(x=>x.k===c.k);
  return `<div class="li"><span class="lead ter">${ms('update')}</span><span class="grow"><div class="t-body-l">${esc(pl(c.k))}: <span class="num">${esc(tm(p.i))} → ${esc(tm(c.to))}</span></div><div class="t-body-m muted">${esc(fFull(c.eff))}</div></span><span class="rl_acts">${c.ann?`<span class="tag ok">${ms('campaign')}${r('announced')}</span>`:btn('tonal','rl_ann',r('announce'),`data-id="${c.id}"`)}<button class="icon-btn st" data-act="rl_chDel" data-id="${c.id}" aria-label="${esc(r('remove'))}">${ms('delete')}</button></span></div>`}).join('')||`<div class="empty">${r('noChanges')}</div>`}</div></div>`}
function newTime(f){const p=IQ.find(x=>x.k===f.k);return f.mode==='after'&&p.a?fromM(toM(p.a)+(parseInt(f.rel,10)||0)):f.to}
function prevHTML(f){const nt=newTime(f);const eff=pd(f.eff);
 const cells=IQ.filter(x=>x.k!=='jum2').map(p=>{const ch=p.k===f.k&&nt&&nt!==p.i;return `<div class="rl_dcell ${ch?'on':''}"><div class="rl_dn">${esc(pl(p.k))}</div>${ch?`<s class="num">${esc(tm(p.i))}</s>`:''}<b class="num">${esc(tm(ch?nt:p.i))}</b></div>`}).join('');
 return `<div class="rl_disp" aria-label="${esc(r('preview'))}"><div class="rl_dh"><span>${esc(t('masjid'))}</span><span>Salah OS</span></div><div class="rl_dgrid">${cells}</div><div class="rl_tick">${ms('campaign','sm')}<span>${esc(nt&&eff?r('annMsg',{d:fDay(eff),p:pl(f.k),t:tm(nt)}):'…')}</span></div></div>`}
function iqDefaults(k,keep){const p=IQ.find(x=>x.k===k);return{k,mode:p.rel?'after':'fixed',to:p.i,rel:p.rel||5,eff:keep?keep.eff:iso(addD(TODAY,1)),ann:keep?keep.ann:true}}
function readIq(){const f=st.iqf;if(document.getElementById('rl_iqt'))f.to=val('rl_iqt');if(document.getElementById('rl_iqr'))f.rel=val('rl_iqr');if(document.getElementById('rl_iqd'))f.eff=val('rl_iqd');return f}
function iqDlg(e={}){const f=st.iqf,p=IQ.find(x=>x.k===f.k);const canRel=!!p.a;if(!canRel)f.mode='fixed';
 openDlg(head(r('changeIq'))+`<div class="dlg-body"><div class="form">${sel('rl_iqk',r('prayer'),IQ.map(x=>[x.k,pl(x.k)+' · '+tm(x.i)]),f.k)}
 ${canRel?`<div><div class="t-label-m muted rl_lbl0">${r('mode')}</div>${seg('rl_iqMode',f.mode,[['fixed',r('fixed')],['after',r('after')]],true)}</div>`:''}
 ${f.mode==='after'?tf('rl_iqr',r('mins'),f.rel,{type:'number',err:e.t,help:r('adhanAt',{t:tm(p.a)})}):tf('rl_iqt',r('newTime'),f.to,{type:'time',err:e.t})}
 ${tf('rl_iqd',r('eff'),f.eff,{type:'date',err:e.d,help:r('effHelp')})}
 <div class="switch-row"><div><div class="t-body-l">${r('annSwitch')}</div><div class="t-body-m muted">${r('annSwitchSub')}</div></div><button class="switch ${f.ann?'on':''}" role="switch" aria-checked="${!!f.ann}" aria-label="${esc(r('annSwitch'))}" data-act="rl_iqAnn"></button></div>
 <div><div class="t-label-m muted rl_lbl0">${r('preview')}</div><div id="rl_prev">${prevHTML(f)}</div></div></div></div>`
 +foot(btn('text','closeDlg',r('cancel'))+btn('filled','rl_iqSave',r('save'))))}
function annDlg(id,err){const c=CH.find(x=>x.id===id);const m=r('annMsg',{d:fFull(c.eff),p:pl(c.k),t:tm(c.to)});
 openDlg(head(r('annT'))+`<div class="dlg-body"><div class="card rl_msg"><div class="t-label-m muted">${r('msg')}</div><div class="t-body-l">${esc(m)}</div></div>
 <h2 class="t-title-s rl_h rl_lbl">${r('ch')}</h2>${['disp','app','mail','read'].map(x=>`<button class="check-row st" role="checkbox" aria-checked="${!!st.chs[x]}" data-act="rl_ch" data-id="${id}" data-v="${x}"><span class="cb ${st.chs[x]?'on':''}">${st.chs[x]?ms('check'):''}</span><span class="lbl">${r('ch_'+x)}</span></button>`).join('')}${err?errLine(r('chErr')):''}</div>`
 +foot(btn('text','closeDlg',r('cancel'))+btn('filled','rl_annSend',r('announce'),`data-id="${id}"`,'campaign')))}
function startSync(){st.sync='busy';st.syncAt=Date.now();if(MH.view==='religious')upd();setTimeout(()=>{st.sync='ok';st.syncAt=Date.now();const el=document.getElementById('rl_sync');if(el)el.outerHTML=syncCard()},1400)}

/* ---------- Services ---------- */
const HRS=d=>{const w=d.getDay();return w===5?[]:(w===0||w===6)?[['10:00','14:00']]:[['10:00','12:30'],['15:30','17:00']]};
function slotsFor(day,dur){const out=[];if(day<=TODAY)return out;
 for(const[a,b]of HRS(day))for(let x=toM(a);x+dur<=toM(b);x+=30){const s=at(day,fromM(x)),e=new Date(s.getTime()+dur*6e4);
  if(!RQ.some(q=>(q.st==='new'||q.st==='confirmed')&&q.at<e&&s<new Date(q.at.getTime()+svOf(q.sv).dur*6e4)))out.push(fromM(x))}
 return out}
function svView(){const nNew=n=>RQ.filter(x=>n==='all'||x.st===n).length;
 const pub=`<div class="promo rl_pub"><div class="ic">${ms('event_available')}</div><div class="txt"><h2 class="t-title-m rl_h">${r('pubT')}</h2><div class="t-body-m">${r('pubSub')}</div></div><div class="btn-row">${btn('filled','rl_book',r('openForm'))}${btn('text rl_link','rl_copy',r('copyLink'),'','link')}</div></div>`;
 let body;
 if(st.sv==='agenda'){const days=[...Array(14)].map((_,i)=>addD(TODAY,i));
  body=days.map(day=>{const items=[...RQ.filter(x=>x.st==='confirmed'&&same(x.at,day)).map(x=>({at:x.at,h:listItem({icon:svOf(x.sv).ic,tone:'pri',title:svName(x.sv)+' · '+qName(x),sub:fTime(x.at)+' – '+fTime(new Date(x.at.getTime()+svOf(x.sv).dur*6e4))+' · '+kName(x.imam),act:'rl_rq',data:{id:x.id}})})),
   ...SL.filter(s=>same(s.d,day)&&IM.includes(s.k)&&s.st==='accepted').map(s=>({at:at(s.d,jt(s.n)),h:listItem({icon:'record_voice_over',tone:'ter',title:r('j'+s.n)+' · '+(nm(s.tp)||r('noTopic')),sub:tm(jt(s.n))+' · '+kName(s.k),act:'rl_slot',data:{id:s.id}})}))].sort((a,b)=>a.at-b.at);
   return items.length?`<h2 class="t-title-s rl_h rl_dayh">${esc(fFull(day))}</h2><div class="list">${items.map(i=>i.h).join('')}</div>`:''}).join('')||`<div class="empty">${r('noAgenda')}</div>`}
 else{const list=RQ.filter(x=>st.sf==='all'||x.st===st.sf).sort((a,b)=>st.sf==='completed'||st.sf==='all'?b.at-a.at:a.at-b.at);
  body=`<div class="chips rl_chipbar">${['new','confirmed','completed','all'].map(k=>`<button class="chip st ${st.sf===k?'on':''}" data-act="rl_sf" data-v="${k}" aria-pressed="${st.sf===k}">${st.sf===k?ms('check'):''}${esc(k==='all'?r('all'):r('st_'+k))} <span class="num">${nNew(k)}</span></button>`).join('')}</div>
  <div class="list">${list.map(x=>listItem({icon:svOf(x.sv).ic,tone:x.st==='new'?'md':x.st==='confirmed'?'pri':'lo',title:qName(x),sub:svName(x.sv)+' · '+fDay(x.at)+' · '+fTime(x.at),tag:{tone:RTAG[x.st],label:r('st_'+x.st)},act:'rl_rq',data:{id:x.id}})).join('')||`<div class="empty">${r('noReq')}</div>`}</div>`}
 return pub+`<div class="rl_bar2">${seg('rl_svv',st.sv,[['req',r('requests')],['agenda',r('agenda')]])}</div>`+body}
function rqDlg(id,e){const x=RQ.find(z=>z.id===id);const s=svOf(x.sv);const end=new Date(x.at.getTime()+s.dur*6e4);const d=x.d;
 const certable=x.sv==='nikah'||x.sv==='shahada';
 let det='';if(x.sv==='nikah'&&d.groom)det+=kv('favorite',r('couple'),esc(nm(d.groom))+'<br>'+esc(nm(d.bride)));
 if(x.st==='completed'&&certable){if(d.wali)det+=kv('shield_person',r('wali'),esc(nm(d.wali)));if(d.mahr)det+=kv('redeem',r('mahr'),esc(nm(d.mahr)));if(d.mname)det+=kv('badge',r('cMname'),esc(nm(d.mname)));if(d.w1)det+=kv('groups',r('cWit'),esc(nm(d.w1))+'<br>'+esc(nm(d.w2)))}
 const F={new:btn('text','rl_rqSt',r('decline'),`data-id="${id}" data-v="cancelled"`)+btn('filled','rl_rqSt',r('confirm'),`data-id="${id}" data-v="confirmed"`,'check'),
  confirmed:btn('text','rl_rqSt',r('cancelAp'),`data-id="${id}" data-v="cancelled"`)+btn('filled','rl_rqSt',r('complete'),`data-id="${id}" data-v="completed"`,'task_alt'),
  completed:certable?btn('filled','rl_cert',r('viewCert'),`data-id="${id}"`,'workspace_premium'):btn('filled','closeDlg',r('done')),
  cancelled:btn('text','rl_rqSt',r('reopen'),`data-id="${id}" data-v="new"`)+btn('filled','closeDlg',r('done'))}[x.st];
 st.cur=id;
 openDlg(head(esc(svName(x.sv)))+`<div class="dlg-body"><div class="rl_meta"><span class="lead sq pri">${ms(s.ic)}</span><div><div class="t-title-m">${esc(qName(x))}</div><span class="tag ${RTAG[x.st]}">${esc(r('st_'+x.st))}</span></div></div>
 ${kv('event',r('when'),esc(fFull(x.at))+'<br>'+esc(fTime(x.at)+' – '+fTime(end)))}${kv('person',r('contact'),esc(nm(x.name))+'<br>'+esc(x.email)+(x.phone?'<br>'+esc(x.phone):''))}${det}${nm(x.msg)?kv('chat',r('reqMsg'),esc(nm(x.msg))):''}
 <div class="form rl_mt">${sel('rl_rqim',r('imam'),IM.map(i=>[i,kName(i)]),x.imam)}</div>
 <h2 class="t-title-s rl_h rl_lbl">${r('notes')}</h2>${x.notes.map(n=>`<div class="rl_note"><div class="t-body-m">${esc(nm(n.x))}</div><div class="t-body-s muted">${esc(fDay(n.t))}</div></div>`).join('')||`<div class="t-body-m muted">${r('noNotes')}</div>`}
 <div class="rl_noteform">${tf('rl_note',r('addNote'),st.drafts[id]||'',{area:1,err:e?r('noteErr'):''})}<div>${btn('tonal','rl_noteAdd',r('addNote'),`data-id="${id}"`,'note_add')}</div></div></div>`+foot(F))}
function recDlg(id,f,e={}){const x=RQ.find(z=>z.id===id);const nik=x.sv==='nikah';f=f||{};
 openDlg(backHead(r(nik?'recT':'recTS'),'rl_rq',{id})+`<div class="dlg-body"><p class="t-body-m muted rl_m0">${esc(qName(x))} · ${esc(fFull(x.at))}</p><div class="form">
 ${nik?tf('rl_rwali',r('wali'),f.wali,{err:e.wali,auto:1})+tf('rl_rmahr',r('mahr'),f.mahr,{err:e.mahr}):tf('rl_rmname',r('mname'),f.mname,{auto:1})}
 <div class="row2">${tf('rl_rw1',r('w1'),f.w1,{err:e.w1})}${tf('rl_rw2',r('w2'),f.w2,{err:e.w2})}</div></div></div>`
 +foot(btn('text','rl_rq',r('cancel'),`data-id="${id}"`)+btn('filled','rl_recSave',r('recSave'),`data-id="${id}"`,'workspace_premium')))}
function certHTML(x){const nik=x.sv==='nikah',d=x.d;const ttl=nik?'cNikah':'cShahada';const kvs=nik?[[r('mahr'),nm(d.mahr)],[r('wali'),nm(d.wali)],[r('cWit'),nm(d.w1)+r('amp')+nm(d.w2)],[r('cOff'),kName(x.imam)]]:[[r('cMname'),nm(d.mname)||'—'],[r('cWit'),nm(d.w1)+r('amp')+nm(d.w2)],[r('cOff'),kName(x.imam)],[r('cNo'),x.cert]];
 return `<div class="rl_cert" id="rl_cert"><div class="rl_cin"><span class="rl_clogo">${ms('mosque')}</span><div class="t-label-l">${esc(t('masjid'))}</div><div class="rl_ct">${esc(r(ttl))}</div><div class="t-body-s muted">${esc(other(ttl))}</div>
 <div class="t-body-m">${esc(r('cCertify'))}</div><div class="rl_cn">${nik?esc(nm(d.groom))+'<span class="rl_camp">'+esc(r('amp'))+'</span>'+esc(nm(d.bride)):esc(nm(x.name))}</div>
 <div class="t-body-m">${esc(r(nik?'cMarried':'cShah'))} <b>${esc(fFull(x.at))}</b> ${esc(r('cAt'))}.</div>
 <div class="rl_ckv">${kvs.map(([k,v])=>`<div><div class="t-label-m muted">${esc(k)}</div><div class="t-body-m">${esc(v)}</div></div>`).join('')}</div>
 <div class="rl_sig">${[r('cOff'),r('w1'),r('w2')].map(s=>`<div>${esc(s)}</div>`).join('')}</div>
 <div class="rl_cfoot"><span class="t-body-s muted num">${esc(r('cNo'))} ${esc(x.cert)}</span>${MH.qr(x.cert,56)}</div></div></div>
 <p class="t-body-s muted rl_csm">${esc(r('cSample'))}</p>`}
function certDlg(id){const x=RQ.find(z=>z.id===id);openDlg(head(esc(r(x.sv==='nikah'?'cNikah':'cShahada')))+`<div class="dlg-body">${certHTML(x)}</div>`+foot(btn('text','closeDlg',r('done'))+btn('filled','rl_print',r('print'),'','print')))}
function certView(){const L2=RQ.filter(x=>x.st==='completed'&&(x.sv==='nikah'||x.sv==='shahada')).sort((a,b)=>b.at-a.at);
 return `<p class="t-body-m muted">${r('certsSub')}</p><div class="list">${L2.map(x=>listItem({icon:'workspace_premium',tone:'ter',title:qName(x),sub:r(x.sv==='nikah'?'cNikah':'cShahada')+' · '+fDay(x.at)+' · '+x.cert,trail:'',act:'rl_cert',data:{id:x.id}})).join('')||`<div class="empty">${r('noCerts')}</div>`}</div>`}

/* booking (public form, Calendly-style) */
function bookDlg(e={}){const b=st.bk;const hd=b.step===1||b.step===4?head(r('bookT')):backHead(r('bookT'),'rl_bkBack');
 const prog=b.step<4?`<div class="rl_prog"><span class="t-label-m muted">${r('stepN',{a:b.step,b:3})}</span><div class="bar"><i style="width:${Math.round(b.step/3*100)}%"></i></div></div>`:'';
 let body='',ft='';const s=b.sv&&svOf(b.sv);
 if(b.step===1){body=`<p class="t-body-m muted rl_m0">${r('publicNote')}</p><h2 class="t-title-m rl_h rl_lbl">${r('pickSv')}</h2><div class="list">${SV.map(x=>`<button class="li st" data-act="rl_bkSv" data-v="${x.id}"><span class="lead sq pri">${ms(x.ic)}</span><span class="grow"><div class="t-body-l">${esc(svName(x.id))}</div><div class="t-body-m muted">${esc(r('sd_'+x.id))}</div></span><span class="tag neutral">${esc(r('min',{n:x.dur}))}</span></button>`).join('')}</div>`;ft=btn('text','closeDlg',r('cancel'))}
 else if(b.step===2){const start=addD(TODAY,-TODAY.getDay()),last=addD(TODAY,14);const days=[...Array(21)].map((_,i)=>addD(start,i));
  const dow=days.slice(0,7).map(d=>`<span class="rl_dow">${esc(new Intl.DateTimeFormat(MH.lang==='ar'?'ar-u-nu-latn':'en-US',{weekday:'narrow'}).format(d))}</span>`).join('');
  if(!b.day){const f=days.find(d=>d>TODAY&&d<=last&&slotsFor(d,s.dur).length);b.day=f?iso(f):null}
  const cells=days.map(d=>{const ok=d>TODAY&&d<=last&&slotsFor(d,s.dur).length>0;const on=b.day===iso(d);return `<button class="rl_day ${ok?'av':''} ${on?'on':''} st" ${ok?`data-act="rl_bkDay" data-v="${iso(d)}"`:'disabled'} aria-label="${esc(fFull(d))}" aria-pressed="${on}">${d.getDate()}</button>`}).join('');
  const sl=b.day?slotsFor(pd(b.day),s.dur):[];
  body=`<div class="rl_pick">${ms(s.ic)}<b>${esc(svName(s.id))}</b><span class="muted">${esc(r('min',{n:s.dur}))}</span></div><h2 class="t-title-m rl_h rl_lbl">${r('pickDay')}</h2><div class="rl_days">${dow}${cells}</div>
  <h2 class="t-title-m rl_h rl_lbl">${r('pickTime')}</h2>${b.day?`<div class="t-body-m muted rl_m0">${esc(fFull(pd(b.day)))} · ${r('tz')}</div>`:''}<div class="rl_slots">${sl.map(x=>`<button class="rl_slot st ${b.time===x?'on':''}" data-act="rl_bkTime" data-v="${x}" aria-pressed="${b.time===x}">${esc(tm(x))}</button>`).join('')||`<div class="t-body-m muted">${r('noSlots')}</div>`}</div>${e.time?errLine(r('slotErr')):''}`;
  ft=btn('filled','rl_bkNext',r('next'),'','arrow_forward').replace('class="ms ">arrow_forward','class="ms flip">arrow_forward')}
 else if(b.step===3){const f=b.f;body=`<div class="rl_pick">${ms(s.ic)}<b>${esc(svName(s.id))}</b><span class="muted">${esc(fDay(pd(b.day))+' · '+tm(b.time))}</span></div><h2 class="t-title-m rl_h rl_lbl">${r('details')}</h2><div class="form">
  ${b.sv==='nikah'?`<div class="row2">${tf('rl_bg',r('groom'),f.g,{err:e.g})}${tf('rl_bb',r('bride'),f.b,{err:e.b})}</div>`:''}
  ${tf('rl_bn',r('yName'),f.n,{err:e.n,auto:1})}${tf('rl_be',r('email'),f.e,{type:'email',err:e.e})}${tf('rl_bp',r('phone'),f.p,{type:'tel'})}${tf('rl_bm',r('note'),f.m,{area:1})}</div>`;
  ft=btn('filled','rl_bkSubmit',r('submit'),'','check')}
 else{const x=RQ.find(z=>z.id===b.id);body=`<div class="success-ic">${ms('check')}</div><div class="t-title-l rl_center">${r('gotIt')}</div><p class="t-body-m muted rl_center">${r('gotSub')}</p><div class="card">${kv(s.ic,svName(s.id),esc(qName(x)))}${kv('event',r('when'),esc(fFull(x.at))+'<br>'+esc(fTime(x.at)+' · '+r('tz')))}${kv('mail',r('email'),esc(x.email))}</div>`;
  ft=btn('tonal','rl_cal',r('addCal'),'','event')+btn('filled','closeDlg',r('done'))}
 openDlg(hd+`<div class="dlg-body">${prog}${body}</div>`+foot(ft))}

/* ---------- Ramadan & Eid ---------- */
function ramView(){const top=`<div class="rl_bar2">${seg('rl_rv',st.rv,[['tar',r('taraweeh')],['eid',r('eid')]])}</div>`;
 if(st.rv==='eid'){const L2=[...SH].sort((a,b)=>toM(a.time)-toM(b.time));
  return top+`<div class="card rl_hcard"><span class="lead sq ter">${ms('celebration')}</span><div class="grow"><h2 class="t-title-m rl_h">${r('eidT')}</h2><div class="t-body-m muted">${esc(r('eidSub',{d:fFull(new Date(2027,2,10))}))}</div></div>${btn('tonal','rl_shift',r('addShift'),'','add')}</div>
  <div class="list rl_mt">${L2.map((x,i)=>listItem({icon:'mosque',tone:'ter',title:r('shiftN',{n:i+1})+' · '+tm(x.time),sub:r('loc_'+x.loc)+' · '+kName(x.im),act:'rl_shift',data:{id:x.id}})).join('')}</div>`}
 const full=NT.filter(n=>n.a&&n.b).length;const a=st.rng*10;
 return top+`<div class="card rl_hcard"><span class="lead sq ter">${ms('dark_mode')}</span><div class="grow"><h2 class="t-title-m rl_h">${r('ramT')}</h2><div class="t-body-m muted">${esc(r('ramSub',{d:fFull(new Date(2027,1,8))}))}</div><div class="t-label-m rl_mt8">${esc(r('nSum',{a:full,b:30}))}</div><div class="bar thick rl_mt8"><i style="width:${Math.round(full/30*100)}%"></i></div></div></div>
 <div class="chips rl_chipbar">${[0,1,2].map(i=>`<button class="chip st ${st.rng===i?'on':''}" data-act="rl_rng" data-v="${i}" aria-pressed="${st.rng===i}">${st.rng===i?ms('check'):''}${esc(r('rng',{a:i*10+1,b:i*10+10}))}</button>`).join('')}</div>
 <div class="list">${NT.slice(a,a+10).map(n=>{const names=[n.a,n.b].filter(Boolean).map(kName);return listItem({date:n.d,title:names.join(' · ')||r('needQ'),sub:r('nightN',{n:n.n})+' · '+r('juz',{n:n.n}),tag:n.a&&n.b?{tone:'ok',label:r('assigned')}:{tone:'warn',label:r('needQ')},act:'rl_night',data:{n:n.n}})}).join('')}</div>`}
function qOpts(){return[['',r('nobody')],...[...QR,...K.filter(k=>k.av!=='away')].map(k=>[k.id,nm(k.n)])]}
function nightDlg(n){const x=NT[n-1];openDlg(head(esc(r('assignT',{n})))+`<div class="dlg-body"><p class="t-body-m muted rl_m0">${esc(fFull(x.d))} · ${esc(r('juz',{n}))}</p><div class="form">${sel('rl_na',r('q1'),qOpts(),x.a||'')}${sel('rl_nb',r('q2'),qOpts(),x.b||'')}</div></div>`+foot(btn('text','closeDlg',r('cancel'))+btn('filled','rl_nightSave',r('save'),`data-n="${n}"`)))}
function shiftDlg(id,f,e={}){const x=SH.find(z=>z.id===id);f=f||(x?{...x}:{time:'',loc:'main',im:'k1'});
 openDlg(head(r(x?'editShift':'addShift'))+`<div class="dlg-body"><div class="form">${tf('rl_eT',r('time'),f.time,{type:'time',err:e.t,auto:1})}${sel('rl_eL',r('loc'),['main','gym','tent'].map(l=>[l,r('loc_'+l)]),f.loc)}${sel('rl_eI',r('imam'),K.filter(k=>k.av!=='away').map(k=>[k.id,nm(k.n)]),f.im)}</div></div>`
 +foot((x?btn('text','rl_shiftDel',r('remove'),`data-id="${id}"`):'')+btn('text','closeDlg',r('cancel'))+btn('filled','rl_shiftSave',r('save'),x?`data-id="${id}"`:'')))}

/* ---------- page ---------- */
const TABS=[['jumuah','tJum'],['iqamah','tIq'],['services','tSv'],['certs','tCert'],['ramadan','tRam']];
function mainAct(){switch(st.tab){
 case 'jumuah':return st.jv==='roster'?{icon:'person_add',label:r('addK'),act:'rl_kAdd'}:{icon:'person_add',label:r('fabAssign'),act:'rl_nextOpen'};
 case 'iqamah':return{icon:'edit',label:r('changeIq'),act:'rl_iqEdit'};
 case 'services':return{icon:'event_available',label:r('openForm'),act:'rl_book'};
 case 'ramadan':return st.rv==='eid'?{icon:'add',label:r('addShift'),act:'rl_shift'}:null;
 default:return null}}
function goTab(tab,extra){Object.assign(st,{tab},extra||{});if(MH.view!=='religious')MH.go('religious');else upd()}
const CSS=`.rl_h{margin:0}.rl_root,.rl_d{font-variant-numeric:tabular-nums}.rl_root .li,.rl_d .li{min-height:48px}.rl_day:disabled{opacity:1;color:color-mix(in srgb,var(--on-surface) 38%,transparent)}.rl_day:disabled::after{display:none}.rl_bar2{margin:4px 0 12px}.rl_stack{display:grid;gap:12px}.rl_fri{display:grid;gap:12px;padding:12px}.rl_frih{display:flex;gap:12px;align-items:center;min-width:0}.rl_frih>div{min-width:0}.rl_fq{margin-top:6px;max-width:160px}.rl_meta{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:4px 0 16px}.rl_lbl{margin:20px 0 8px}.rl_lbl0{margin:0 0 8px}.rl_mt{margin-top:16px}.rl_mt8{margin-top:8px}.rl_m0{margin:0 0 8px}.rl_center{text-align:center;margin:0 0 12px}.rl_reply{margin-top:16px;display:grid;gap:10px}.rl_chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}.rl_addrow{display:flex;gap:8px;align-items:center;margin-top:16px}.rl_addrow .tf{flex:1;min-width:0}.rl_err{display:flex;align-items:center;gap:8px;color:var(--error);margin-top:12px;font-weight:600}.rl_f.err select,.rl_f.err textarea{border:2px solid var(--error)}.rl_sync{display:flex;gap:16px;align-items:center;flex-wrap:wrap;border-radius:12px;background:var(--tertiary-container);color:var(--on-tertiary-container);padding:16px}.rl_sync .lead{background:var(--surface-lowest);color:var(--tertiary)}.rl_sync .grow{flex:1;min-width:200px}.rl_sync .btn.outlined{border-color:currentColor;color:inherit}.rl_iqt{font-size:18px;line-height:24px;font-weight:700;white-space:nowrap}.rl_chg{margin-top:4px;white-space:normal;height:auto;min-height:24px}.rl_acts{display:flex;align-items:center;gap:4px;flex:none}.rl_disp{border-radius:12px;background:var(--inverse-surface);color:var(--inverse-on-surface);padding:12px;display:grid;gap:10px}.rl_dh{display:flex;justify-content:space-between;font-size:12px;font-weight:600;opacity:.8}.rl_dgrid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.rl_dcell{border-radius:10px;padding:6px 4px;text-align:center;background:color-mix(in srgb,var(--inverse-on-surface) 10%,transparent);display:grid}.rl_dcell.on{background:var(--inverse-primary);color:var(--inverse-surface)}.rl_dn{font-size:11px;font-weight:600;opacity:.85;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rl_dcell s{font-size:11px}.rl_dcell b{font-size:15px}.rl_tick{display:flex;gap:6px;align-items:center;font-size:12px;border-top:1px solid color-mix(in srgb,var(--inverse-on-surface) 25%,transparent);padding-top:8px}.rl_msg{margin-bottom:4px}.rl_pub{margin-bottom:16px;border-radius:12px}.rl_pub .btn-row{flex-wrap:wrap}.rl_pub .rl_link{color:var(--on-tertiary-container)}.rl_chipbar{margin-bottom:12px}.rl_dayh{margin:16px 4px 8px}.rl_note{border-radius:12px;background:var(--surface-c);padding:10px 12px;margin-bottom:8px}.rl_noteform{display:grid;gap:8px;margin-top:12px}.rl_noteform textarea{height:80px}.rl_prog{display:grid;gap:6px;margin-bottom:12px}.rl_pick{display:flex;align-items:center;gap:8px;flex-wrap:wrap;border-radius:12px;background:var(--surface-c);padding:10px 12px}.rl_pick .ms{color:var(--primary)}.rl_days{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:2px 0;justify-items:center}.rl_dow{font-size:11px;font-weight:600;color:var(--on-surface-variant)}.rl_day{width:100%;max-width:48px;height:48px;border-radius:50%;border:0;background:none;font-size:14px;font-weight:600;color:var(--on-surface-variant);font-family:inherit}.rl_day:disabled{cursor:default;font-weight:400}.rl_day.av{background:var(--primary-container);color:var(--on-primary-container);font-weight:700}.rl_day.on{background:var(--primary);color:var(--on-primary)}.rl_slots{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px;margin-top:8px}.rl_slot{height:48px;border-radius:8px;border:1px solid var(--outline);background:none;color:var(--primary);font-weight:700;font-size:14px;font-family:inherit}.rl_slot.on{background:var(--primary);color:var(--on-primary);border-color:var(--primary)}.rl_hcard{display:flex;gap:16px;align-items:flex-start;flex-wrap:wrap;margin-bottom:12px}.rl_hcard .grow{flex:1;min-width:180px}.rl_cert{background:var(--surface-lowest);color:var(--on-surface);border-radius:8px;padding:8px;border:1px solid var(--outline-variant)}.rl_cin{border:2px solid var(--primary);outline:1px solid var(--primary);outline-offset:-7px;border-radius:4px;padding:28px 20px 20px;text-align:center;display:grid;gap:8px;justify-items:center;background-image:var(--pattern);background-size:56px 56px}.rl_clogo{width:48px;height:48px;border-radius:14px;background:var(--primary);color:var(--on-primary);display:grid;place-items:center}.rl_ct{font-size:22px;line-height:28px;font-weight:700;color:var(--primary)}.rl_cn{font-size:20px;line-height:28px;font-weight:700;margin:4px 0}.rl_camp{color:var(--on-surface-variant);font-weight:500}.rl_ckv{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 16px;text-align:start;width:100%;margin-top:8px}.rl_sig{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;width:100%;margin-top:28px}.rl_sig div{border-top:1px solid var(--outline);padding-top:4px;font-size:11px;color:var(--on-surface-variant)}.rl_cfoot{display:flex;justify-content:space-between;align-items:center;width:100%;margin-top:8px}.rl_cfoot .qr{padding:4px;border-radius:6px}.rl_csm{margin:8px 0 0}@media(max-width:599px){.rl_fri{padding:8px}.rl_fri .li{padding-inline:12px;gap:12px}.rl_cin{padding:24px 12px 16px}.rl_ckv{grid-template-columns:minmax(0,1fr)}}@media print{body *{visibility:hidden!important}#rl_cert,#rl_cert *{visibility:visible!important}#rl_cert{position:fixed;inset:0;border:0}}`;

register({
 key:'religious',icon:'menu_book',core:true,order:40,
 i18n:{en:{mod_religious:'Religious services',mod_religious_d:'Jumuah khatibs, iqamah times, imam services and certificates',...pre(EN)},
       ar:{mod_religious:'الشؤون الدينية',mod_religious_d:'خطباء الجمعة وأوقات الإقامة وخدمات الإمام والشهادات',...pre(AR)}},
 css:CSS,
 view(){const nNew=RQ.filter(x=>x.st==='new').length;const m=mainAct();
  const extra=m&&st.tab!=='services'?`<button class="btn filled has-icon desk-only st" data-act="${m.act}">${ms(m.icon)}${esc(m.label)}</button>`:'';
  const tabs=`<div class="tabs rl_tabs" role="tablist">${TABS.map(([k,l])=>`<button class="tab st ${st.tab===k?'on':''}" role="tab" aria-selected="${st.tab===k}" data-act="rl_tab" data-v="${k}">${esc(r(l))}${k==='services'&&nNew?`<span class="count num">${nNew}</span>`:''}</button>`).join('')}</div>`;
  const body={jumuah:jumView,iqamah:iqView,services:svView,certs:certView,ramadan:ramView}[st.tab]();
  return `<div class="rl_root">`+MH.deptHead(esc(t('mod_religious')),'go','departments',extra)+tabs+body+'</div>'},
 summary(){const s=SL.find(x=>x.d===FRI[0]&&x.n===1);return r('sumL',{n:s&&s.k?kName(s.k):r('needK'),r:RQ.filter(x=>x.st==='new').length})},
 home(){const nNew=RQ.filter(x=>x.st==='new').length;const up=[],att=[];
  SL.filter(s=>s.d===FRI[0]&&s.n===1).forEach(s=>up.push({date:at(s.d,jt(1)),title:r('hNext',{n:s.k?kName(s.k):r('needK')}),sub:r('j1')+' · '+tm(jt(1))+' · '+(nm(s.tp)||r('noTopic')),act:'rl_slot',data:{id:s.id}}));
  RQ.filter(x=>x.st==='confirmed'&&x.at>=TODAY&&x.at<addD(TODAY,8)).sort((a,b)=>a.at-b.at).slice(0,2).forEach(x=>up.push({date:x.at,title:svName(x.sv)+' · '+qName(x),sub:fTime(x.at)+' · '+kName(x.imam),act:'rl_rq',data:{id:x.id}}));
  if(nNew)att.push({icon:'event_available',tone:'md',title:r('hReq',{n:nNew}),sub:r('hReqSub'),tag:{tone:'warn',label:r('review')},act:'rl_goReq'});
  needSlots().filter(s=>s.d<addD(TODAY,29)).slice(0,2).forEach(s=>att.push({icon:'record_voice_over',tone:s.st==='declined'?'hi':'md',title:r('hSlot',{d:fDay(s.d),j:r('j'+s.n)}),sub:r('hSlotSub'),tag:{tone:s.st==='declined'?'bad':'neutral',label:r('s_'+s.st)},act:'rl_slot',data:{id:s.id}}));
  CH.filter(c=>!c.ann&&!c.done).forEach(c=>att.push({icon:'campaign',tone:'pri',title:r('hIq',{p:pl(c.k)}),sub:r('hIqSub',{d:fDay(c.eff)}),tag:{tone:'info',label:r('announce')},act:'rl_ann',data:{id:c.id}}));
  return{tiles:[{icon:'event_available',value:nNew,label:r('homeNew'),act:'rl_goReq',alert:nNew>0}],upcoming:up,attention:att}},
 search(qq){const m=x=>!!x&&(typeof x==='object'?x.en+' '+x.ar:String(x)).toLowerCase().includes(qq);const R=[];
  K.forEach(k=>m(k.n)&&R.push({icon:'record_voice_over',title:nm(k.n),sub:r('role_'+k.role)+' · '+r('roster'),act:'rl_khatib',data:{id:k.id,nav:1}}));
  SL.forEach(s=>m(s.tp)&&R.push({icon:'menu_book',title:nm(s.tp),sub:(s.k?kName(s.k)+' · ':'')+fDay(s.d),act:'rl_slot',data:{id:s.id}}));
  RQ.forEach(x=>(m(x.name)||m(x.d.groom)||m(x.d.bride)||m(EN['sv_'+x.sv]+' '+AR['sv_'+x.sv]))&&R.push({icon:svOf(x.sv).ic,title:qName(x),sub:svName(x.sv)+' · '+fDay(x.at),act:'rl_rq',data:{id:x.id,nav:1}}));
  if(m('iqamah إقامة salah os khatib khutbah خطيب خطبة'))R.push({icon:'schedule',title:r('tIq'),sub:r('srIq'),act:'rl_goTab',data:{v:'iqamah'}});
  return R.slice(0,5)},
 create(){return[{icon:'event_available',label:r('cBook'),act:'rl_book'},{icon:'record_voice_over',label:r('cKhatib'),act:'rl_nextOpen'},{icon:'schedule',label:r('cIq'),act:'rl_iqEdit'}]},
 fab(){return mainAct()},
 actions:{
  rl_tab:d=>{st.tab=d.v;upd()},rl_goTab:d=>goTab(d.v),rl_goReq:()=>goTab('services',{sv:'req',sf:'new'}),
  rl_jv:d=>{st.jv=d.v;upd()},rl_svv:d=>{st.sv=d.v;upd()},rl_sf:d=>{st.sf=d.v;upd()},rl_rv:d=>{st.rv=d.v;upd()},rl_rng:d=>{st.rng=+d.v;upd()},
  /* Jumuah */
  rl_slot:d=>slotDlg(d.id),
  rl_nextOpen:()=>{const s=needSlots()[0];goTab('jumuah',{jv:'sched'});if(s)slotDlg(s.id)},
  rl_slotSave:d=>{const s=SL.find(x=>x.id===d.id);const k=val('rl_sk'),tp=val('rl_stp');const kk=kOf(k);
   if(!k)return slotDlg(d.id,{k,tp},{k:r('kErr')});
   if(unavailable(kk,s.d))return slotDlg(d.id,{k,tp},{k:r('kBlk',{n:nm(kk.n)})});
   if(tp!==nm(s.tp))s.tp=tp;
   if(k!==s.k||s.st==='open'||s.st==='declined'){s.k=k;s.st='requested';s.sent=TODAY;s.rem=null;snack(r('reqSent',{n:nm(kk.n)}),'send')}else snack(r('saved'));
   closeDlg();upd()},
  rl_remind:d=>{const s=SL.find(x=>x.id===d.id);s.rem=TODAY;snack(r('reminded',{n:kName(s.k)}),'notifications');slotDlg(d.id)},
  rl_reply:d=>{const s=SL.find(x=>x.id===d.id);s.st=d.v;upd();if(d.v==='accepted'){closeDlg();snack(r('accd',{n:kName(s.k)}))}else{slotDlg(d.id);snack(r('decd',{n:kName(s.k)}),'info')}},
  rl_swap:d=>{const s=SL.find(x=>x.id===d.id);const o=SL.filter(x=>x.id!==s.id&&x.k&&x.st!=='declined');
   openDlg(backHead(r('swapT'),'rl_slot',{id:s.id})+`<div class="dlg-body"><p class="t-body-m muted rl_m0">${r('swapHint')}</p><div class="list">${o.map(x=>listItem({date:x.d,title:kName(x.k),sub:r('j'+x.n)+' · '+(nm(x.tp)||r('noTopic')),act:'rl_swapDo',data:{a:s.id,b:x.id}})).join('')||`<div class="empty">${r('noSwap')}</div>`}</div></div>`)},
  rl_swapDo:d=>{const a=SL.find(x=>x.id===d.a),b=SL.find(x=>x.id===d.b);[a.k,b.k]=[b.k,a.k];[a.tp,b.tp]=[b.tp,a.tp];[a,b].forEach(x=>{x.st='requested';x.sent=TODAY;x.rem=null});closeDlg();upd();snack(r('swapped'),'swap_horiz')},
  rl_khatib:d=>{if(d.nav)goTab('jumuah',{jv:'roster'});khatibDlg(d.id)},
  rl_kAv:d=>{kOf(d.id).av=d.v;khatibDlg(d.id);upd();snack(r('avSaved'))},
  rl_kBlk:d=>{const k=kOf(d.id),v=val('rl_blk');if(!v)return khatibDlg(d.id,r('blkErr'));k.blk.push(v);k.blk.sort();const dd=pd(v);
   const busy=SL.find(s=>s.k===k.id&&same(s.d,dd)&&s.st!=='declined');if(busy){busy.st='declined'}khatibDlg(d.id);upd();snack(r(busy?'blkWarn':'blkAdded',{d:fDay(dd)}),busy?'info':'event_busy')},
  rl_kUnblk:d=>{const k=kOf(d.id);k.blk=k.blk.filter(b=>b!==d.v);khatibDlg(d.id);upd();snack(r('unblk'))},
  rl_kAdd:()=>kAddDlg(),
  rl_kSave:()=>{const f={n:val('rl_kn'),e:val('rl_ke'),r:val('rl_kr')};const e={};if(!f.n)e.n=r('kNameErr');if(!EMAIL.test(f.e))e.e=r('emailErr');if(e.n||e.e)return kAddDlg(f,e);
   K.push({id:'k'+Date.now(),n:f.n,role:f.r,email:f.e,av:'ok',past:0,last:null,blk:[]});closeDlg();st.tab='jumuah';st.jv='roster';upd();snack(r('kAdded',{n:f.n}),'person_add')},
  /* Iqamah */
  rl_iqEdit:d=>{st.iqf=iqDefaults(d.k||'fajr');iqDlg()},
  rl_iqMode:d=>{readIq().mode=d.v;iqDlg()},
  rl_iqAnn:(d,el)=>{st.iqf.ann=!st.iqf.ann;el.classList.toggle('on',st.iqf.ann);el.setAttribute('aria-checked',st.iqf.ann)},
  rl_iqSave:()=>{const f=readIq(),p=IQ.find(x=>x.k===f.k),e={};const eff=pd(f.eff);
   if(f.mode==='after'){const n=parseInt(f.rel,10);if(!(n>=1&&n<=60))e.t=r('minsErr')}else if(!/^\d{2}:\d{2}$/.test(f.to||''))e.t=r('timeErr');
   const nt=e.t?null:newTime(f);if(nt&&nt===p.i&&(f.mode==='after')===!!p.rel)e.t=r('sameErr');
   if(!eff||eff<TODAY)e.d=r('dateErr');if(e.t||e.d)return iqDlg(e);
   CH.forEach(c=>{if(c.k===f.k&&!c.done&&same(c.eff,eff))c.done=true});
   const c={id:'c'+Date.now(),k:f.k,to:nt,rel:f.mode==='after'?parseInt(f.rel,10):null,eff,ann:false,done:false};CH.push(c);
   if(same(eff,TODAY)){p.i=nt;p.rel=c.rel||undefined;c.done=true}
   startSync();upd();snack(r('ivSaved',{p:pl(f.k),d:fDay(eff)}),'schedule');if(f.ann)annDlg(c.id);else closeDlg()},
  rl_ann:d=>annDlg(d.id),
  rl_ch:d=>{st.chs[d.v]=st.chs[d.v]?0:1;annDlg(d.id)},
  rl_annSend:d=>{const n=Object.values(st.chs).filter(Boolean).length;if(!n)return annDlg(d.id,true);CH.find(x=>x.id===d.id).ann=true;if(st.chs.disp)startSync();closeDlg();upd();snack(r('annSent',{n}),'campaign')},
  rl_chDel:d=>{const i=CH.findIndex(x=>x.id===d.id);if(i>-1)CH.splice(i,1);startSync();upd();snack(r('removed'),'delete')},
  rl_sync:()=>{startSync();setTimeout(()=>snack(r('synced'),'cast_connected'),1450)},
  /* Services */
  rl_copy:()=>snack(r('linkCopied'),'link'),
  rl_book:()=>{st.bk={step:1,sv:null,day:null,time:null,f:{}};bookDlg()},
  rl_bkSv:d=>{Object.assign(st.bk,{sv:d.v,step:2,day:null,time:null});bookDlg()},
  rl_bkDay:d=>{st.bk.day=d.v;st.bk.time=null;bookDlg()},
  rl_bkTime:d=>{st.bk.time=d.v;bookDlg()},
  rl_bkBack:()=>{if(st.bk.step===3)Object.assign(st.bk.f,{g:val('rl_bg'),b:val('rl_bb'),n:val('rl_bn'),e:val('rl_be'),p:val('rl_bp'),m:val('rl_bm')});st.bk.step--;bookDlg()},
  rl_bkNext:()=>{if(!st.bk.time)return bookDlg({time:1});st.bk.step=3;bookDlg()},
  rl_bkSubmit:()=>{const b=st.bk,f=b.f;Object.assign(f,{g:val('rl_bg'),b:val('rl_bb'),n:val('rl_bn'),e:val('rl_be'),p:val('rl_bp'),m:val('rl_bm')});const e={};
   if(b.sv==='nikah'){if(!f.g)e.g=r('groomErr');if(!f.b)e.b=r('brideErr')}if(!f.n)e.n=r('nameErr');if(!EMAIL.test(f.e))e.e=r('emailErr');
   if(Object.keys(e).length)return bookDlg(e);
   const x=q('r'+Date.now(),b.sv,f.n,f.e,at(pd(b.day),b.time),'new','k1',b.sv==='nikah'?{groom:f.g,bride:f.b}:{},f.m);x.phone=f.p;RQ.push(x);b.id=x.id;b.step=4;bookDlg();upd()},
  rl_cal:()=>snack(r('calAdded'),'event'),
  rl_rq:d=>{if(d.nav)goTab('services',{sv:'req'});rqDlg(d.id)},
  rl_rqSt:d=>{const x=RQ.find(z=>z.id===d.id);
   if(d.v==='completed'&&(x.sv==='nikah'||x.sv==='shahada'))return recDlg(d.id,{wali:nm(x.d.wali),mahr:nm(x.d.mahr),w1:nm(x.d.w1),w2:nm(x.d.w2),mname:nm(x.d.mname)});
   x.st=d.v;upd();rqDlg(d.id);snack(d.v==='confirmed'?r('confirmedMsg',{n:nm(x.name)}):r('stChanged',{s:r('st_'+d.v)}))},
  rl_recSave:d=>{const x=RQ.find(z=>z.id===d.id),nik=x.sv==='nikah';const f={wali:val('rl_rwali'),mahr:val('rl_rmahr'),mname:val('rl_rmname'),w1:val('rl_rw1'),w2:val('rl_rw2')},e={};
   if(nik){if(!f.wali)e.wali=r('reqF');if(!f.mahr)e.mahr=r('reqF')}if(!f.w1)e.w1=r('reqF');if(!f.w2)e.w2=r('reqF');if(Object.keys(e).length)return recDlg(d.id,f,e);
   Object.assign(x.d,nik?{wali:f.wali,mahr:f.mahr,w1:f.w1,w2:f.w2}:{mname:f.mname,w1:f.w1,w2:f.w2});x.st='completed';x.cert='AH-2026-0'+(certSeq++);upd();certDlg(d.id);snack(r('compDone'),'workspace_premium')},
  rl_noteAdd:d=>{const v=val('rl_note');if(!v)return rqDlg(d.id,true);RQ.find(z=>z.id===d.id).notes.push({t:TODAY,x:v});delete st.drafts[d.id];rqDlg(d.id);snack(r('noteAdded'),'note_add')},
  rl_cert:d=>certDlg(d.id),
  rl_print:()=>{try{window.print()}catch(e){}},
  /* Ramadan & Eid */
  rl_night:d=>nightDlg(+d.n),
  rl_nightSave:d=>{const x=NT[d.n-1];x.a=val('rl_na')||null;x.b=val('rl_nb')||null;closeDlg();upd();snack(r('qSaved',{n:d.n}))},
  rl_shift:d=>shiftDlg(d.id),
  rl_shiftSave:d=>{const f={time:val('rl_eT'),loc:val('rl_eL'),im:val('rl_eI')},e={};if(!/^\d{2}:\d{2}$/.test(f.time))e.t=r('timeErr');else if(SH.some(x=>x.id!==d.id&&x.time===f.time&&x.loc===f.loc))e.t=r('shiftDup');
   if(e.t)return shiftDlg(d.id,f,e);const x=SH.find(z=>z.id===d.id);if(x)Object.assign(x,f);else SH.push({id:'e'+Date.now(),...f});closeDlg();st.tab='ramadan';st.rv='eid';upd();snack(r('shiftSaved'))},
  rl_shiftDel:d=>{const i=SH.findIndex(x=>x.id===d.id);if(i>-1)SH.splice(i,1);closeDlg();upd();snack(r('shiftRemoved'),'delete')}
 },
 onInput(e){const id=e.target.id||'';
  if(id==='rl_iqt'||id==='rl_iqr'||id==='rl_iqd'){readIq();const p=document.getElementById('rl_prev');if(p)p.innerHTML=prevHTML(st.iqf);return true}
  if(id==='rl_note'){st.drafts[st.cur]=e.target.value;return true}
  return false},
 onChange(e){const id=e.target.id||'';
  if(id==='rl_iqk'){st.iqf=iqDefaults(e.target.value,readIq());iqDlg();return true}
  if(id==='rl_iqd'||id==='rl_iqt'){readIq();const p=document.getElementById('rl_prev');if(p)p.innerHTML=prevHTML(st.iqf);return true}
  if(id==='rl_rqim'){const x=RQ.find(z=>z.id===st.cur);if(x){x.imam=e.target.value;upd();snack(r('imamChanged'))}return true}
  return false}
});
})();
