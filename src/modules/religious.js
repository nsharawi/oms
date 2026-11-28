/* Religious services: Jumuah khatib rotation, iqamah times, imam service booking (public form and staff intake), certificates,
   Ramadan and Eid. Wizards: plan a month of Jumuah, set up iqamah times, book or record a service, issue a certificate.
   Data: Firebase SQL Connect (dataconnect/schema/religious.gql, dataconnect/connectors/religious/religious.gql). */
(function(){
'use strict';
const {register,t,esc,ms,listItem,closeDlg,head,snack,fDay,fFull,fTime,kv,deptHead}=MH;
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
const EN2={
e_kTitle:'No khatibs yet',e_kSub:'Add the people who give khutbahs, then assign them to Fridays.',
e_iqTitle:'No iqamah times yet',e_iqSub:'Set the iqamah for each prayer. A change can start on a future date.',setIq:'Set iqamah time',notSet:'Not set',
e_rqTitle:'No service requests yet',e_rqSub:'Requests made on the booking form appear here for you to confirm.',
e_ramTitle:'Ramadan is not set up yet',e_ramSub:'Add the expected dates to plan taraweeh readers and Eid prayers.',setupRam:'Set up Ramadan',editRam:'Edit dates',
hijri:'Hijri year',ramStart:'First day of Ramadan',eidOn:'Day of Eid al-Fitr',ramSaved:'Ramadan dates saved',yearErr:'Enter a Hijri year such as 1448',eidErr:'Eid must come after the start of Ramadan',dErr:'Pick a date',
e_eidTitle:'No Eid prayers yet',e_eidSub:'Add one or more prayer times so everyone has room.',
syncOff:'Salah OS displays are not connected yet',syncOffSub:'Iqamah times are saved here. They will appear on the masjid displays once the connection is ready.',
reqRec:'Request recorded for {n}. Email sending is not connected yet.',remRec:'Reminder recorded. Email sending is not connected yet.',annRec:'Announcement recorded. Sending to displays, the app and email is not connected yet.',
needEdit:'Only staff with Edit access can see service requests.',prior:'Khutbahs given earlier this year',role_qari:'Qari',
confirmedMsg:'Confirmed. Let {n} know; email sending is not connected yet.',gotSub:"The imam's office will contact you to confirm.",
priorErr:'Enter a number from 0 to 200',noImam:'Not assigned',cNoShort:'No.',saving:'Saving…'};
const AR2={
e_kTitle:'لا يوجد خطباء بعد',e_kSub:'أضف من يلقون الخطب، ثم أسند إليهم أيام الجمعة.',
e_iqTitle:'لا توجد أوقات إقامة بعد',e_iqSub:'حدّد وقت الإقامة لكل صلاة. يمكن أن يبدأ التغيير في تاريخ لاحق.',setIq:'تحديد وقت الإقامة',notSet:'غير محدد',
e_rqTitle:'لا توجد طلبات خدمة بعد',e_rqSub:'تظهر هنا الطلبات المرسلة من نموذج الحجز لتؤكدها.',
e_ramTitle:'لم يُعدّ رمضان بعد',e_ramSub:'أضف التواريخ المتوقعة لتخطيط قرّاء التراويح وصلوات العيد.',setupRam:'إعداد رمضان',editRam:'تعديل التواريخ',
hijri:'السنة الهجرية',ramStart:'أول أيام رمضان',eidOn:'يوم عيد الفطر',ramSaved:'تم حفظ تواريخ رمضان',yearErr:'أدخل سنة هجرية مثل 1448',eidErr:'يجب أن يأتي العيد بعد بداية رمضان',dErr:'اختر تاريخًا',
e_eidTitle:'لا توجد صلوات عيد بعد',e_eidSub:'أضف وقتًا أو أكثر للصلاة حتى يجد الجميع مكانًا.',
syncOff:'شاشات Salah OS غير متصلة بعد',syncOffSub:'تُحفظ أوقات الإقامة هنا، وستظهر على شاشات المسجد عند جاهزية الاتصال.',
reqRec:'سُجّل الطلب لـ{n}. إرسال البريد غير متصل بعد.',remRec:'سُجّل التذكير. إرسال البريد غير متصل بعد.',annRec:'سُجّل الإعلان. الإرسال إلى الشاشات والتطبيق والبريد غير متصل بعد.',
needEdit:'يرى طلبات الخدمة الموظفون الذين لديهم صلاحية التعديل فقط.',prior:'الخطب السابقة هذا العام',role_qari:'قارئ',
confirmedMsg:'تم التأكيد. أبلغ {n}؛ إرسال البريد غير متصل بعد.',gotSub:'سيتواصل معك مكتب الإمام لتأكيد الموعد.',
priorErr:'أدخل عددًا من 0 إلى 200',noImam:'غير مُسند',cNoShort:'رقم',saving:'جارٍ الحفظ…'};
const EN3={
set:'Settings',setT:'Religious services settings',jCount:'Jumuah prayers each Friday',jCountHelp:'Used by the Jumuah roster and the iqamah times.',one:'One',two:'Two',jSingle:'Jumuah',
rqWali:'Name the wali on nikah certificates',rqWaliSub:'Whether a wali must be named depends on your imam and school of fiqh.',rqMahr:'Record the mahr on nikah certificates',rqMahrSub:'Turn off if your imam records the mahr somewhere else.',cfgSaved:'Settings saved',
ob1:'Add your khatibs and imams',ob1s:'Everyone who gives khutbahs, leads prayers or reads in taraweeh',ob2:'Set your iqamah times',ob2s:'All prayers at once, and the day they start',ob3:'Plan a month of Jumuah',ob3s:'The roster suggests a fair rotation you can change',ob4:'Record your first service request',ob4s:'A nikah, shahada or counseling request taken by phone or in person',ob5:'Review the settings',ob5s:'How many Jumuah prayers, and what nikah certificates must show',
roT:'Plan the Jumuah roster',roMonth:'Month',roMonthSub:'Pick the month to plan. Khutbahs that already have a khatib keep them unless you change it.',roMonthL:'Month to plan',roFris:'{m} · {n} Fridays left',roKh:'Khatibs',roKhSub:'Choose a khatib for each khutbah, or let Suggest fill the open ones.',roAuto:'Suggest khatibs',roAutoSub:'Fills only empty choices: fewest khutbahs this year first, skipping blocked-out Fridays and anyone away.',roAutoDone:'Suggested {n} khatibs. Change any you like.',roAutoNone:'No one is free for the open khutbahs. Add khatibs or remove blocked-out Fridays.',roLeave:'Leave open for now',
roTopics:'Topics',roTopicsSub:'Optional. Leave a topic blank and the khatib can choose.',roNeedOne:'Choose a khatib for at least one khutbah',roNothing:'Nothing has changed yet. Choose a different khatib or add a topic, or close this.',roNew:'New request',roSame:'No change',roChanged:'New khatib, new request',roTopicOnly:'Topic updated',roSave:'Save roster',
roSaved:'Roster saved: {n} changes. Email sending is not connected yet, so let each khatib know.',roPartial:'Saved {a} of {b} changes. {e} Open the roster again to finish.',roRevNote:'A request is recorded for each new khatib. Email sending is not connected yet.',roNoK:'Add a khatib before planning the roster.',planRoster:'Plan roster',remindAll:'Remind {n} waiting',remindedAll:'Reminders recorded for {n} khutbahs. Email sending is not connected yet.',
iwT:'Set up iqamah times',iwDaily:'Daily prayers',iwDailySub:'For each prayer, set a fixed time or minutes after the adhan. Leave one blank to set it later.',iwMode:'{p}: how it is set',iwVal:'{p}: iqamah',iwJumSub:'The time each Jumuah prayer starts.',iwStart:'Start date',iwStartSub:'Displays switch to these times on this day.',iwNeedOne:'Change or set at least one iqamah time to save',iwSaved:'Saved {n} iqamah times, starting {d}.',setAll:'Set all times',iwRelErr:'Enter 1 to 60 minutes',iwTimeErr:'Enter a time like 1:30 PM, or leave it blank',
bwSv:'Service',bwWhen:'Day and time',bwWho:'Contact',bwOffice:'Imam and status',bwOfficeSub:'Assign an imam, and confirm now if you already agreed on the time.',confirmNow:'Confirm this appointment now',confirmNowSub:'Turn off to keep it as a new request for the imam to review.',svErr:'Choose a service to continue',contactErr:'Enter an email or a phone number so the office can reach them',
intakeT:'Record a service request',intake:'Record a request',intakeSave:'Save request',intakeSaved:'Request saved for {n}.',intakeConfirmed:'Confirmed for {n}. Email sending is not connected yet, so let them know.',notYet:'Not assigned yet',
cwT:'Complete and issue certificate',cwOff:'Officiant',cwOffSub:'The imam who performed the ceremony is named on the certificate.',offErr:'Choose the officiant',cwNew:'New Muslim',cwWit:'Witnesses',cwWitSub:'Who may serve as a witness follows your imam and school of fiqh.',cwIssue:'Issue certificate',cwRevNote:'The certificate number is created when you finish. You can print it right away.',reqWali:'Enter the wali, or turn this off in Settings if your imam does not require it',reqMahr:'Enter the mahr, or turn this off in Settings',
docsT:'Documents',docsHelp:'Marriage license, IDs and signed certificates, as files only. Never type ID numbers.',khFiles:'Files',editK:'Edit details',editKT:'Edit khatib',
gone:'This record is no longer available.',bulkHint:'Waiting for a reply'};
const AR3={
set:'الإعدادات',setT:'إعدادات الشؤون الدينية',jCount:'عدد صلوات الجمعة كل أسبوع',jCountHelp:'يُستخدم في جدول الخطباء وأوقات الإقامة.',one:'واحدة',two:'اثنتان',jSingle:'الجمعة',
rqWali:'ذكر الولي في شهادات عقد النكاح',rqWaliSub:'اشتراط ذكر الولي يرجع إلى إمامكم ومذهبكم الفقهي.',rqMahr:'تدوين المهر في شهادات عقد النكاح',rqMahrSub:'أوقفه إن كان إمامكم يدوّن المهر في مكان آخر.',cfgSaved:'تم حفظ الإعدادات',
ob1:'أضف الخطباء والأئمة',ob1s:'كل من يخطب أو يؤم الصلاة أو يقرأ في التراويح',ob2:'حدّد أوقات الإقامة',ob2s:'جميع الصلوات مرة واحدة، مع يوم بدء العمل بها',ob3:'خطّط جُمَع شهر كامل',ob3s:'يقترح الجدول توزيعًا عادلًا يمكنك تعديله',ob4:'سجّل أول طلب خدمة',ob4s:'طلب عقد نكاح أو إشهار إسلام أو استشارة وصل هاتفيًا أو حضوريًا',ob5:'راجع الإعدادات',ob5s:'عدد صلوات الجمعة، وما يجب أن تتضمنه شهادات النكاح',
roT:'تخطيط جدول خطباء الجمعة',roMonth:'الشهر',roMonthSub:'اختر الشهر الذي تريد تخطيطه. تبقى الخطب المُسندة كما هي ما لم تغيّرها.',roMonthL:'الشهر المراد تخطيطه',roFris:'{m} · بقي {n} جُمَع',roKh:'الخطباء',roKhSub:'اختر خطيبًا لكل خطبة، أو دع «اقتراح» يملأ الخطب الشاغرة.',roAuto:'اقتراح خطباء',roAutoSub:'يملأ الخانات الفارغة فقط: الأقل خطبًا هذا العام أولًا، مع تجاوز الجُمَع المحجوبة ومن هو غير متاح.',roAutoDone:'اقتُرح {n} خطباء. غيّر ما شئت.',roAutoNone:'لا يوجد خطيب متاح للخطب الشاغرة. أضف خطباء أو أزل الجُمَع المحجوبة.',roLeave:'تُترك شاغرة الآن',
roTopics:'المواضيع',roTopicsSub:'اختياري. اترك الموضوع فارغًا ليختاره الخطيب.',roNeedOne:'اختر خطيبًا لخطبة واحدة على الأقل',roNothing:'لم يتغيّر شيء بعد. اختر خطيبًا آخر أو أضف موضوعًا، أو أغلق النافذة.',roNew:'طلب جديد',roSame:'دون تغيير',roChanged:'خطيب جديد وطلب جديد',roTopicOnly:'تحديث الموضوع',roSave:'حفظ الجدول',
roSaved:'حُفظ الجدول: {n} تغييرات. إرسال البريد غير متصل بعد، فأبلغ كل خطيب بنفسك.',roPartial:'حُفظ {a} من {b} تغييرات. {e} افتح الجدول مرة أخرى للإكمال.',roRevNote:'يُسجَّل طلب لكل خطيب جديد. إرسال البريد غير متصل بعد.',roNoK:'أضف خطيبًا قبل تخطيط الجدول.',planRoster:'تخطيط الجدول',remindAll:'تذكير {n} بانتظار الرد',remindedAll:'سُجّلت تذكيرات لـ{n} خطب. إرسال البريد غير متصل بعد.',
iwT:'إعداد أوقات الإقامة',iwDaily:'الصلوات اليومية',iwDailySub:'لكل صلاة، حدّد وقتًا ثابتًا أو عدد دقائق بعد الأذان. اترك الصلاة فارغة لتحديدها لاحقًا.',iwMode:'{p}: طريقة التحديد',iwVal:'{p}: الإقامة',iwJumSub:'وقت بدء كل صلاة جمعة.',iwStart:'تاريخ البدء',iwStartSub:'تتحول الشاشات إلى هذه الأوقات في هذا اليوم.',iwNeedOne:'غيّر وقت إقامة واحدًا على الأقل أو حدّده للحفظ',iwSaved:'حُفظت {n} أوقات إقامة، تبدأ في {d}.',setAll:'تحديد كل الأوقات',iwRelErr:'أدخل من 1 إلى 60 دقيقة',iwTimeErr:'أدخل وقتًا مثل 1:30 م، أو اتركه فارغًا',
bwSv:'الخدمة',bwWhen:'اليوم والوقت',bwWho:'التواصل',bwOffice:'الإمام والحالة',bwOfficeSub:'أسند الطلب إلى إمام، وأكّده الآن إن اتفقتم على الموعد.',confirmNow:'تأكيد الموعد الآن',confirmNowSub:'أوقفه ليبقى طلبًا جديدًا يراجعه الإمام.',svErr:'اختر خدمة للمتابعة',contactErr:'أدخل بريدًا إلكترونيًا أو رقم هاتف ليتمكن المكتب من التواصل',
intakeT:'تسجيل طلب خدمة',intake:'تسجيل طلب',intakeSave:'حفظ الطلب',intakeSaved:'حُفظ الطلب لـ{n}.',intakeConfirmed:'تم التأكيد لـ{n}. إرسال البريد غير متصل بعد، فأبلغه بنفسك.',notYet:'لم يُسند بعد',
cwT:'إكمال الخدمة وإصدار الشهادة',cwOff:'العاقد',cwOffSub:'يُذكر في الشهادة اسم الإمام الذي أجرى العقد.',offErr:'اختر العاقد',cwNew:'المسلم الجديد',cwWit:'الشهود',cwWitSub:'من يصح أن يكون شاهدًا يرجع إلى إمامكم ومذهبكم الفقهي.',cwIssue:'إصدار الشهادة',cwRevNote:'يُنشأ رقم الشهادة عند الإنهاء، ويمكنك طباعتها فورًا.',reqWali:'أدخل اسم الولي، أو أوقف هذا الشرط من الإعدادات إن لم يشترطه إمامكم',reqMahr:'أدخل المهر، أو أوقف هذا الشرط من الإعدادات',
docsT:'المستندات',docsHelp:'رخصة الزواج والهويات والشهادات الموقّعة، كملفات فقط. لا تكتب أرقام الهويات أبدًا.',khFiles:'الملفات',editK:'تعديل البيانات',editKT:'تعديل بيانات الخطيب',
gone:'لم يعد هذا السجل متاحًا.',bulkHint:'بانتظار الرد'};
Object.assign(EN,EN2,EN3);Object.assign(AR,AR2,AR3);
const pre=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>['rl_'+k,v]));
const r=(k,v)=>t('rl_'+k,v);
const other=k=>(MH.lang==='ar'?EN:AR)[k];

/* ---------- helpers ---------- */
const pad=n=>String(n).padStart(2,'0');
const iso=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const pd=s=>{const[y,m,d]=String(s||'').slice(0,10).split('-').map(Number);return y&&m&&d?new Date(y,m-1,d):null};
const today=()=>{const n=new Date();return new Date(n.getFullYear(),n.getMonth(),n.getDate())};
const addD=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
const same=(a,b)=>iso(a)===iso(b);
const toM=hm=>{const[h,m]=hm.split(':').map(Number);return h*60+m};
const fromM=x=>pad(Math.floor(x/60)%24)+':'+pad(x%60);
const tm=hm=>hm?fTime(new Date(2026,0,1,...hm.split(':').map(Number))):'';
const at=(d,hm)=>new Date(d.getFullYear(),d.getMonth(),d.getDate(),...hm.split(':').map(Number));
const val=id=>{const e=document.getElementById(id);return e?e.value.trim():''};
const fv=id=>{const x=MH.val(id);return x==null?'':x};
const EMAIL=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const HM=/^[0-2][0-9]:[0-5][0-9]$/;
const canEdit=()=>MH.can('religious','edit');
const canManage=()=>MH.can('religious','manage');
const tf=(id,lb,v,o={})=>`<label class="tf rl_f ${o.err?'err':''}">${o.area?`<textarea id="${id}" maxlength="${o.max||2000}">${esc(v??'')}</textarea>`:`<input id="${id}" type="${o.type||'text'}" value="${esc(v??'')}"${o.auto?' data-autofocus':''}${o.err?' aria-invalid="true"':''}${o.max?` maxlength="${o.max}"`:''}>`}<span class="lbl">${esc(lb)}</span>${o.err||o.help?`<span class="help">${esc(o.err||o.help)}</span>`:''}</label>`;
const sel=(id,lb,opts,v,err)=>`<label class="tf rl_f ${err?'err':''}"><select id="${id}">${opts.map(([x,l,dis])=>`<option value="${esc(x)}"${x===v?' selected':''}${dis?' disabled':''}>${esc(l)}</option>`).join('')}</select><span class="lbl">${esc(lb)}</span>${ms('arrow_drop_down','trail')}${err?`<span class="help">${esc(err)}</span>`:''}</label>`;
const seg=(act,cur,opts,full,extra='')=>`<div class="seg ${full?'full':''}" role="group">${opts.map(([v,l])=>`<button class="st ${cur===v?'on':''}" data-act="${act}" data-v="${v}" ${extra} aria-pressed="${cur===v}">${cur===v?ms('check'):''}${esc(l)}</button>`).join('')}</div>`;
const sw=(id,on,label,sub)=>`<div class="switch-row"><div><div class="t-body-l">${esc(label)}</div>${sub?`<div class="t-body-m muted">${esc(sub)}</div>`:''}</div><button class="switch st ${on?'on':''}" id="${id}" role="switch" aria-checked="${!!on}" aria-label="${esc(label)}" data-act="rl_sw"></button></div>`;
const errLine=m=>`<div class="rl_err" role="alert">${ms('error')}<span>${esc(m)}</span></div>`;
const foot=b=>`<div class="dlg-foot">${b}</div>`;
const btn=(cls,act,label,data='',ic)=>`<button class="btn ${cls} ${ic?'has-icon':''} st" data-act="${act}" ${data}>${ic?ms(ic):''}${esc(label)}</button>`;
const fixIc=(h,ic)=>h.replace(`class="ms ">${ic}`,`class="ms flip">${ic}`);

/* ---------- data ---------- */
const boardL=()=>MH.loader('religious.board',()=>MH.db.q('RlBoard',{}));
const reqL=()=>canEdit()?MH.loader('religious.req',()=>MH.db.q('RlRequests',{})):null;
let MEMO={b:null,q:null,d:null};
function D(){const bl=boardL(),ql=reqL();const b=bl.data,q=ql&&ql.data;
 if(MEMO.b===b&&MEMO.q===q&&MEMO.d)return MEMO.d;
 const T0=today();const d={ready:!!b,K:[],blk:{},SL:[],IQ:{},CH:[],RQ:[],notes:{},season:null,readers:{},eid:[],reqReady:!!q,cfgRow:null};
 if(b){d.K=b.rlKhatibs||[];for(const x of b.rlBlockouts||[])(d.blk[x.khatib.id]=d.blk[x.khatib.id]||[]).push(x);
  d.SL=(b.rlKhutbahs||[]).map(x=>({...x,d:pd(x.day),k:x.khatib&&x.khatib.id}));
  for(const c of b.rlIqamahChanges||[]){const e=pd(c.effectiveOn);const o={...c,eff:e};if(e<=T0)d.IQ[c.prayer]=o;else d.CH.push(o)}
  d.season=(b.rlSeasons||[])[0]||null;d.cfgRow=b.rlConfig||null;
  for(const x of b.rlTaraweehReaders||[])if(d.season&&x.season.id===d.season.id)(d.readers[x.night]=d.readers[x.night]||{})[x.part]=x.reader;
  d.eid=(b.rlEidPrayers||[]).filter(x=>d.season&&x.season.id===d.season.id)}
 if(q){d.RQ=(q.rlServiceRequests||[]).map(x=>({...x,at:new Date(x.startsAt)}));for(const n of q.rlRequestNotes||[])(d.notes[n.request.id]=d.notes[n.request.id]||[]).push(n)}
 MEMO={b,q,d};return d}
/* Settings with the masjid's choices; defaults match what the module did before settings existed. */
const cfg=()=>({jumuahCount:2,requireWali:true,requireMahr:true,...(D().cfgRow||{})});
const SLOTS=()=>cfg().jumuahCount===1?[1]:[1,2];
/* Save, then reload the module's data while keeping it on screen (MH.refresh). A dialog the save started from is
   closed only if it is still the one open; `after` redraws it with fresh data only in that case. */
async function save(op,vars,o={}){const inDlg=MH.dlgIsOpen(),g=MH.dlgGen();
 const res=await MH.mutate(op,vars,{btn:o.btn,success:o.success,icon:o.icon,close:o.after?undefined:'own'});if(res===null)return null;
 await MH.refresh('religious.');
 if(o.after&&(!inDlg||(MH.dlgIsOpen()&&MH.dlgGen()===g)))o.after(res);
 return res}
/* Several writes in order (a roster, a set of iqamah times): stops at the first error and says how far it got. */
async function runAll(ops,btn){let n=0;if(btn){btn.disabled=true;btn.setAttribute('aria-busy','true')}
 try{for(const o of ops){await MH.db.m(o.op,o.vars);n++}return {n,err:null}}
 catch(e){return {n,err:(e&&e.message)||t('genericErr')}}
 finally{if(btn&&btn.isConnected){btn.disabled=false;btn.removeAttribute('aria-busy')}await MH.refresh('religious.')}}

/* ---------- lookups ---------- */
const kOf=id=>D().K.find(k=>k.id===id);
const kName=id=>{const k=kOf(id);return k?k.name:''};
const SV=[{id:'nikah',ic:'favorite',dur:60},{id:'shahada',ic:'auto_awesome',dur:30},{id:'counsel',ic:'forum',dur:45},{id:'consult',ic:'help',dur:30},{id:'visit',ic:'local_hospital',dur:60}];
const svOf=id=>SV.find(s=>s.id===id)||SV[3];
const svName=id=>r('sv_'+id);
const PRAYERS=['fajr','dhuhr','asr','maghrib','isha','jum1','jum2'];
const DAILY=['fajr','dhuhr','asr','maghrib','isha'];
const PIC={fajr:'wb_twilight',dhuhr:'light_mode',asr:'partly_cloudy_day',maghrib:'wb_twilight',isha:'dark_mode',jum1:'groups',jum2:'groups'};
const pl=k=>k==='jum1'?(cfg().jumuahCount===1?r('jSingle'):r('j1')):k==='jum2'?r('j2'):t(k);
const slotName=n=>cfg().jumuahCount===1?r('jSingle'):r('j'+n);
const iqText=c=>!c?'':c.iqamahTime?tm(c.iqamahTime):r('iqAfter',{n:c.minutesAfterAdhan});
const jt=n=>{const c=D().IQ['jum'+n];return c&&c.iqamahTime?c.iqamahTime:''};
const qName=x=>x.service==='nikah'&&x.groomName?x.groomName+r('amp')+x.brideName:x.name;
const fridays=()=>{const T0=today();const f=addD(T0,(5-T0.getDay()+7)%7);return[0,1,2,3,4,5].map(i=>addD(f,7*i))};
const relFri=d=>{const w=Math.round((d-fridays()[0])/6048e5);return w===0?r('thisFri'):w===1?r('nextFri'):r('inWeeks',{n:w})};
const slotAt=(d,n)=>D().SL.find(s=>same(s.d,d)&&s.slot===n);
const STAG={accepted:['ok','check_circle'],requested:['warn','schedule'],declined:['bad','cancel'],open:['neutral','person_add']};
const RTAG={new:'warn',confirmed:'ok',completed:'info',cancelled:'neutral'};
const AVT={ok:'ok',limited:'info',away:'neutral'};
const blocked=(k,d)=>!!k&&(k.availability==='away'||(D().blk[k.id]||[]).some(b=>b.day.slice(0,10)===iso(d)));
const needSlots=()=>{const out=[];for(const d of fridays())for(const n of SLOTS()){const s=slotAt(d,n);if(!s||s.status==='declined')out.push({d,n,s})}return out};
const spoke=k=>{const T0=today();const y=T0.getFullYear();const past=D().SL.filter(s=>s.k===k.id&&s.status==='accepted'&&s.d<=T0&&s.d.getFullYear()===y);return{n:(k.priorCount||0)+past.length,last:past.length?past[past.length-1].d:null}};
const certNo=x=>'RL-'+(x.completedAt||x.startsAt).slice(0,4)+'-'+x.id.slice(0,6).toUpperCase();
const certable=x=>x.service==='nikah'||x.service==='shahada';
const imams=()=>{const K=D().K.filter(k=>k.active);const i=K.filter(k=>k.role==='res'||k.role==='asst');return i.length?i:K};
const st=MH.state.religious={tab:'jumuah',jv:'sched',sv:'req',sf:'new',rv:'tar',rng:0,iqf:null,chs:{disp:1,app:1,mail:0,read:1},drafts:{},cur:null,rq:null,kh:null,cf:null,last:{}};
MH.onOrgChange(()=>{Object.assign(st,{tab:'jumuah',jv:'sched',sv:'req',sf:'new',rv:'tar',rng:0,iqf:null,drafts:{},cur:null,rq:null,kh:null,cf:null,last:{}});MEMO={b:null,q:null,d:null};CUR=null});
/* The wizard on screen, so its own buttons (Suggest, pick a day, a switch) can update its values and redraw it. */
let CUR=null;
const openWz=w=>{CUR=w;w.open();return w};

/* ---------- Jumuah ---------- */
function slotItem(d,n){const s=slotAt(d,n);const status=s?s.status:'open';const time=jt(n);
 const sub=[slotName(n),time?tm(time):'',s&&s.topic||r('noTopic')].filter(Boolean).join(' · ');const[tone,icon]=STAG[status];
 const data={day:iso(d),n};const act=canEdit()?'rl_slot':'';
 return listItem(s&&s.k?{avatar:kName(s.k),title:kName(s.k),sub,tag:{tone,icon,label:r('s_'+status)},act,data}
  :{icon:'person_add',tone:'md',title:r('needK'),sub,tag:{tone,label:r('s_'+status)},act,data})}
function friCard(d){return `<div class="card outlined rl_fri"><div class="rl_frih"><span class="datebox"><b class="num">${d.getDate()}</b><small>${esc(MH.fMon(d))}</small></span><div><h2 class="t-title-m rl_h">${esc(fFull(d))}</h2><div class="t-body-m muted">${esc(relFri(d))}</div></div></div><div class="list">${SLOTS().map(n=>slotItem(d,n)).join('')}</div></div>`}
const addKBtn=()=>canEdit()?btn('filled','rl_kAdd',r('addK'),'','person_add'):'';
function jumView(){const top=`<div class="rl_bar2">${seg('rl_jv',st.jv,[['sched',r('schedule')],['roster',r('roster')]])}</div>`;const d=D();
 if(st.jv==='roster')return top+rosterHTML();
 if(!d.K.length)return top+MH.onboardingCard('religious')+MH.emptyView('record_voice_over',r('e_kTitle'),r('e_kSub'),addKBtn());
 const F=fridays();const all=F.flatMap(f=>SLOTS().map(n=>slotAt(f,n)));
 const a=all.filter(s=>s&&s.status==='accepted').length,c=all.filter(s=>s&&s.status==='requested').length,n=all.filter(s=>!s||s.status==='declined').length;
 const tools=canEdit()?`<div class="btn-row rl_tools">${btn('tonal','rl_roster',r('planRoster'),'','calendar_month')}${c?btn('text','rl_remindAll',r('remindAll',{n:c}),'','notifications'):''}</div>`:'';
 return top+MH.onboardingCard('religious')+`<p class="t-body-m muted">${esc(r('jSum',{a,b:all.length,c,d:n}))}</p>${tools}<div class="rl_stack">${F.map(friCard).join('')}</div>`}
function rosterHTML(){const K=D().K;if(!K.length)return MH.emptyView('record_voice_over',r('e_kTitle'),r('e_kSub'),addKBtn());
 const S=K.map(k=>spoke(k));const mx=Math.max(...S.map(s=>s.n),1);
 return `<div class="section-h"><div class="t-body-m muted">${r('rosterSub')}</div></div><div class="list">${K.map((k,i)=>`<button class="li st" data-act="rl_khatib" data-id="${k.id}"><span class="avatar">${esc(MH.initials(k.name))}</span><span class="grow"><div class="t-body-l">${esc(k.name)}</div><div class="t-body-m muted">${esc(r('role_'+k.role))} · ${esc(r('spoke',{n:S[i].n}))}</div><div class="bar rl_fq" aria-hidden="true"><i style="width:${Math.round(S[i].n/mx*100)}%"></i></div></span><span class="tag ${AVT[k.availability]||'neutral'}">${esc(r('av_'+k.availability))}</span></button>`).join('')}</div>`}
function slotDlg(day,n,dr,e={}){const d=pd(day);const s=slotAt(d,n);const K=D().K;const cur=dr?dr.k:(s&&s.k||'');const tp=dr?dr.tp:(s&&s.topic||'');
 const opts=[['',r('pickK')],...K.filter(k=>k.active).map(k=>[k.id,k.name+(blocked(k,d)?' ('+r(k.availability==='away'?'away':'blocked')+')':''),blocked(k,d)&&k.id!==cur])];
 const status=s?s.status:'open';const[tone,icon]=STAG[status];const assigned=status==='accepted'||status==='requested';const data=`data-day="${day}" data-n="${n}"`;
 const meta=[s&&s.requestedAt?r('sentOn',{d:fDay(new Date(s.requestedAt))}):'',s&&s.remindedAt?r('remOn',{d:fDay(new Date(s.remindedAt))}):''].filter(Boolean).join(' · ');
 openDlg(head(esc(slotName(n)+' · '+fDay(d)))+`<div class="dlg-body"><div class="rl_meta"><span class="tag ${tone}">${ms(icon)}${esc(r('s_'+status))}</span><span class="t-body-s muted">${esc([tm(jt(n)),meta].filter(Boolean).join(' · '))}</span></div>
 <div class="form">${sel('rl_sk',r('khatib'),opts,cur,e.k)}${tf('rl_stp',r('topic'),tp,{help:r('topicHelp'),max:200})}</div>
 ${status==='requested'?`<div class="card outlined rl_reply"><div class="t-body-m muted">${r('replyNote')}</div><div class="btn-row">${btn('outlined','rl_reply',r('markAcc'),data+' data-v="accepted"','check')}${btn('outlined','rl_reply',r('markDec'),data+' data-v="declined"','close')}</div></div>`:''}</div>`
 +foot(`${s&&s.k&&status!=='declined'?btn('text','rl_swap',r('swap'),data,'swap_horiz'):''}${status==='requested'?btn('tonal','rl_remind',r('remind'),data,'notifications'):''}${fixIc(btn('filled','rl_slotSave',assigned?r('save'):r('sendReq'),data,assigned?'':'send'),'send')}`))}
/* Khatib record page: details, availability, blocked-out Fridays, upcoming khutbahs, files and workflows. */
function khPage(k){const ed=canEdit();const sp=spoke(k);const T0=today();const id=k.id;
 const up=D().SL.filter(s=>s.k===id&&s.status!=='declined'&&s.d>=T0);const blk=(D().blk[id]||[]).filter(b=>pd(b.day)>=T0);
 const free=fridays().filter(d=>!blk.some(b=>b.day.slice(0,10)===iso(d)));
 const extra=ed?`<button class="btn outlined has-icon st" data-act="rl_kEdit" data-id="${id}">${ms('edit')}${esc(r('editK'))}</button>`:'';
 return deptHead(esc(k.name),'rl_back','',extra)+`<div class="rl_page"><div class="card outlined rl_rec"><div class="rl_meta"><span class="avatar">${esc(MH.initials(k.name))}</span><div><div class="t-title-m">${esc(r('role_'+k.role))}</div><span class="tag ${AVT[k.availability]||'neutral'}">${esc(r('av_'+k.availability))}</span></div></div>
 ${k.email?kv('mail',r('email'),esc(k.email)):''}${kv('bar_chart',r('freq'),esc(r('spoke',{n:sp.n})+' · '+(sp.last?r('last',{d:fDay(sp.last)}):r('never'))))}
 <h2 class="t-title-s rl_h rl_lbl">${r('avail')}</h2>${ed?seg('rl_kAv',k.availability,['ok','limited','away'].map(a=>[a,r('av_'+a)]),true,`data-id="${id}"`):`<span class="tag ${AVT[k.availability]}">${esc(r('av_'+k.availability))}</span>`}
 <h2 class="t-title-s rl_h rl_lbl">${r('blockouts')}</h2><div class="rl_chips">${blk.length?blk.map(b=>ed?`<button class="chip on st" data-act="rl_kUnblk" data-id="${id}" data-v="${b.id}" aria-label="${esc(r('remove')+' '+fDay(pd(b.day)))}">${ms('event_busy')}${esc(fDay(pd(b.day)))}${ms('close')}</button>`:`<span class="chip on">${esc(fDay(pd(b.day)))}</span>`).join(''):`<span class="t-body-m muted">${r('noBlk')}</span>`}</div>
 ${ed&&free.length?`<div class="rl_addrow">${sel('rl_blk',r('friday'),free.map(d=>[iso(d),fDay(d)]),iso(free[0]))}${btn('tonal','rl_kBlk',r('addBlk'),`data-id="${id}"`)}</div>`:''}
 <h2 class="t-title-s rl_h rl_lbl">${r('upcomingK')}</h2><div class="list">${up.map(s=>listItem({date:s.d,title:s.topic||r('noTopic'),sub:slotName(s.slot)+' · '+r('s_'+s.status),act:ed?'rl_slot':'',data:{day:iso(s.d),n:s.slot}})).join('')||`<div class="empty">${r('none')}</div>`}</div></div>
 ${MH.files?MH.files.attach({module:'religious',entity:'khatib',entityId:id,title:r('khFiles')}):''}
 ${MH.workflowCard({module:'religious',entity:'khatib',entityId:id,entityLabel:k.name})}</div>`}
function kAddDlg(f={},e={},id){const ed=!!id;
 openDlg(head(r(ed?'editKT':'addK'))+`<div class="dlg-body"><div class="form">${tf('rl_kn',r('kName'),f.n,{err:e.n,auto:1,max:120})}${tf('rl_ke',r('email'),f.e,{type:'email',err:e.e,max:200})}${sel('rl_kr',r('role'),['guest','res','asst','youth','qari'].map(x=>[x,r('role_'+x)]),f.r||st.last.role||'guest')}${ed?'':tf('rl_kp',r('prior'),f.p??'0',{type:'number',err:e.p})}</div></div>`
 +foot(btn('text','closeDlg',r('cancel'))+btn('filled','rl_kSave',r('save'),ed?`data-id="${id}"`:'')))}

/* Roster wizard: plan a month of Jumuah (modeled on Planning Center Services' scheduling matrix and auto-scheduler:
   one row per date, blockouts respected, fewest-scheduled first, every suggestion editable before anything is sent). */
const mKey=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}`;
const frisIn=key=>{const[y,mo]=key.split('-').map(Number);const T0=today();const out=[];let d=new Date(y,mo-1,1);while(d.getDay()!==5)d=addD(d,1);for(;d.getMonth()===mo-1;d=addD(d,7))if(d>=T0)out.push(d);return out};
const monthName=key=>{const[y,mo]=key.split('-').map(Number);return new Intl.DateTimeFormat(MH.lang==='ar'?'ar-u-nu-latn':'en-US',{month:'long',year:'numeric'}).format(new Date(y,mo-1,1))};
const monthKeys=()=>{const T0=today();return[0,1,2].map(i=>mKey(new Date(T0.getFullYear(),T0.getMonth()+i,1))).filter(k=>frisIn(k).length)};
const roKeys=v=>frisIn(v.month).flatMap(d=>SLOTS().map(n=>({d,n,key:iso(d)+'_'+n,s:slotAt(d,n)})));
const live=s=>s&&s.status!=='declined'&&s.k;
function roEnsure(v){for(const x of roKeys(v)){if(v.assign[x.key]===undefined)v.assign[x.key]=live(x.s)?x.s.k:'';if(v.topic[x.key]===undefined)v.topic[x.key]=x.s&&x.s.topic||''}}
function roOps(v){const out=[];for(const x of roKeys(v)){const k=v.assign[x.key],tp=(v.topic[x.key]||'').trim()||null;if(!k)continue;const s=x.s;
  if(!s)out.push({op:'RlRequestKhutbah',vars:{day:iso(x.d),slot:x.n,khatibId:k,topic:tp},kind:'roNew',x});
  else if(s.k!==k||s.status==='declined')out.push({op:'RlResendKhutbah',vars:{id:s.id,khatibId:k,topic:tp},kind:'roChanged',x});
  else if((s.topic||null)!==tp)out.push({op:'RlSaveKhutbahTopic',vars:{id:s.id,topic:tp},kind:'roTopicOnly',x})}
 return out}
function roSuggest(v){const K=D().K.filter(k=>k.active&&k.availability!=='away'&&k.role!=='qari');const cnt={},lim={};K.forEach(k=>{cnt[k.id]=spoke(k).n});
 for(const x of roKeys(v))if(v.assign[x.key]){cnt[v.assign[x.key]]=(cnt[v.assign[x.key]]||0)+1;lim[v.assign[x.key]]=(lim[v.assign[x.key]]||0)+1}
 let n=0;for(const x of roKeys(v)){if(v.assign[x.key])continue;const sameDay=SLOTS().map(m=>v.assign[iso(x.d)+'_'+m]).filter(Boolean);
  const c=K.filter(k=>!blocked(k,x.d)&&!sameDay.includes(k.id)&&!(k.availability==='limited'&&lim[k.id]>=1)).sort((a,b)=>(cnt[a.id]-cnt[b.id])||((spoke(a).last||0)-(spoke(b).last||0))||a.name.localeCompare(b.name))[0];
  if(c){v.assign[x.key]=c.id;cnt[c.id]=(cnt[c.id]||0)+1;lim[c.id]=(lim[c.id]||0)+1;n++}}
 return n}
function rosterWizard(){const keys=monthKeys();const first=keys.find(k=>frisIn(k).some(d=>SLOTS().some(n=>!live(slotAt(d,n)))))||keys[0]||mKey(today());
 return MH.wizard({id:'religious.roster',title:r('roT'),finishLabel:r('roSave'),initial:{month:first,assign:{},topic:{}},
  steps:[
   {id:'month',title:r('roMonth'),sub:r('roMonthSub'),
    render:v=>MH.field({id:'rl_rom',label:r('roMonthL'),kind:'select',value:v.month,options:keys.map(k=>[k,r('roFris',{m:monthName(k),n:frisIn(k).length})]),autofocus:true})
     +`<div class="rl_chips">${frisIn(v.month).map(d=>`<span class="chip">${ms('event')}${esc(fDay(d))}</span>`).join('')}</div>`,
    read:()=>({month:fv('rl_rom')||first}),
    summary:v=>[[r('roMonthL'),esc(monthName(v.month))]]},
   {id:'khatibs',title:r('roKh'),sub:r('roKhSub'),
    render:(v,e)=>{roEnsure(v);const K=D().K.filter(k=>k.active);
     return `<div class="rl_auto">${btn('tonal','rl_roAuto',r('roAuto'),'','auto_awesome')}<span class="t-body-s muted">${esc(r('roAutoSub'))}</span></div>${e._?errLine(e._):''}`
      +frisIn(v.month).map(d=>`<div class="rl_rof"><div class="t-title-s">${esc(fFull(d))}</div>${SLOTS().map(n=>{const key=iso(d)+'_'+n,s=slotAt(d,n),cur=v.assign[key];
       const opts=[...(live(s)?[]:[['',r('roLeave')]]),...K.map(k=>[k.id,k.name+(blocked(k,d)?' ('+r(k.availability==='away'?'away':'blocked')+')':'')])];
       const tag=s?`<span class="tag ${STAG[s.status][0]}">${esc(r('s_'+s.status))}</span>`:'';
       return `<div class="rl_rorow">${MH.field({id:'rl_ro_'+key,label:slotName(n),kind:'select',value:cur,options:opts,err:e[key]})}${tag}</div>`}).join('')}</div>`).join('')},
    read:v=>{const a={...v.assign};for(const x of roKeys(v)){const el=document.getElementById('rl_ro_'+x.key);if(el)a[x.key]=el.value}return {assign:a}},
    validate:v=>{const e={};const ks=roKeys(v);for(const x of ks){const k=kOf(v.assign[x.key]);if(k&&blocked(k,x.d)&&!(x.s&&x.s.k===k.id))e[x.key]=r('kBlk',{n:k.name})}
     if(!ks.some(x=>v.assign[x.key]))e._=r('roNeedOne');return e},
    summary:v=>{const ops=roOps(v);return roKeys(v).filter(x=>v.assign[x.key]).map(x=>{const o=ops.find(y=>y.x.key===x.key);return[fDay(x.d)+' · '+slotName(x.n),esc(kName(v.assign[x.key]))+' · <span class="muted">'+esc(r(o?o.kind:'roSame'))+'</span>']})}},
   {id:'topics',title:r('roTopics'),sub:r('roTopicsSub'),skip:v=>!roKeys(v).some(x=>v.assign[x.key]),
    render:(v,e)=>(e._?errLine(e._):'')+roKeys(v).filter(x=>v.assign[x.key]).map(x=>MH.field({id:'rl_rt_'+x.key,label:fDay(x.d)+' · '+slotName(x.n)+' · '+kName(v.assign[x.key]),value:v.topic[x.key],optional:true,attrs:'maxlength="200"'})).join(''),
    read:v=>{const tp={...v.topic};for(const x of roKeys(v)){const el=document.getElementById('rl_rt_'+x.key);if(el)tp[x.key]=el.value.trim()}return {topic:tp}},
    validate:v=>roOps(v).length?null:{_:r('roNothing')},
    summary:v=>roKeys(v).filter(x=>v.assign[x.key]&&v.topic[x.key]).map(x=>[fDay(x.d)+' · '+slotName(x.n),esc(v.topic[x.key])])}],
  review:{render:()=>`<p class="t-body-s muted rl_m0">${esc(r('roRevNote'))}</p>`},
  onFinish:async(v,b)=>{const ops=roOps(v);if(!ops.length){snack(r('roNothing'),'info');return null}
   const res=await runAll(ops,b);if(res.err){snack(r('roPartial',{a:res.n,b:ops.length,e:res.err}),'error');return null}
   snack(r('roSaved',{n:res.n}),'send');st.tab='jumuah';st.jv='sched';st.kh=null;MH.render();return true}})}

/* ---------- Iqamah ---------- */
function syncCard(){return `<div class="rl_sync"><span class="lead sq">${ms('cast')}</span><div class="grow"><h2 class="t-title-m rl_h">${r('syncOff')}</h2><div class="t-body-m">${r('syncOffSub')}</div></div></div>`}
const shownPrayers=()=>PRAYERS.filter(p=>p!=='jum2'||cfg().jumuahCount===2||D().IQ.jum2);
function iqView(){const d=D();const any=PRAYERS.some(p=>d.IQ[p]);const ed=canEdit();
 if(!any&&!d.CH.length)return syncCard()+`<div class="section">${MH.emptyView('schedule',r('e_iqTitle'),r('e_iqSub'),ed?btn('filled','rl_iqSetup',r('iwT'),'','schedule'):'')}</div>`;
 const rows=shownPrayers().map(p=>{const c=d.IQ[p];const n=d.CH.filter(x=>x.prayer===p).sort((a,b)=>a.eff-b.eff)[0];
  const inner=`<span class="lead pri">${ms(PIC[p])}</span><span class="grow"><div class="t-body-l">${esc(pl(p))}</div>${c&&c.minutesAfterAdhan?`<div class="t-body-m muted">${esc(r('iqAfter',{n:c.minutesAfterAdhan}))}</div>`:''}${n?`<span class="tag info rl_chg">${ms('update')}${esc(iqText(n)+' · '+r('from',{d:fDay(n.eff)}))}</span>`:''}</span><span class="rl_iqt num">${esc(c&&c.iqamahTime?tm(c.iqamahTime):c?'':r('notSet'))}</span>`;
  return ed?`<button class="li st" data-act="rl_iqEdit" data-k="${p}">${inner}</button>`:`<div class="li">${inner}</div>`}).join('');
 const sch=[...d.CH].sort((a,b)=>a.eff-b.eff);
 return syncCard()+`<div class="section"><div class="section-h"><h2 class="t-title-m rl_h">${r('tIq')}</h2>${ed?btn('text','rl_iqSetup',r('setAll'),'','edit_calendar'):''}</div><div class="list">${rows}</div></div>
 <div class="section"><div class="section-h"><h2 class="t-title-m rl_h">${r('scheduled')}</h2></div><div class="list">${sch.map(c=>{const cur=d.IQ[c.prayer];
  return `<div class="li"><span class="lead ter">${ms('update')}</span><span class="grow"><div class="t-body-l">${esc(pl(c.prayer))}: <span class="num">${esc((cur?iqText(cur)+' → ':'')+iqText(c))}</span></div><div class="t-body-m muted">${esc(fFull(c.eff))}</div></span><span class="rl_acts">${c.announcedAt?`<span class="tag ok">${ms('campaign')}${r('announced')}</span>`:ed?btn('tonal','rl_ann',r('announce'),`data-id="${c.id}"`):''}${ed?`<button class="icon-btn st" data-act="rl_chDel" data-id="${c.id}" aria-label="${esc(r('remove'))}">${ms('delete')}</button>`:''}</span></div>`}).join('')||`<div class="empty">${r('noChanges')}</div>`}</div></div>`}
function prevHTML(f){const d=D();const eff=pd(f.eff);const nt=f.mode==='after'?r('iqAfter',{n:f.rel||'…'}):tm(f.to);
 const cells=PRAYERS.filter(x=>x!=='jum2').map(p=>{const ch=p===f.k;const cur=iqText(d.IQ[p])||'—';return `<div class="rl_dcell ${ch?'on':''}"><div class="rl_dn">${esc(pl(p))}</div>${ch&&d.IQ[p]?`<s class="num">${esc(cur)}</s>`:''}<b class="num">${esc(ch?nt:cur)}</b></div>`}).join('');
 return `<div class="rl_disp" aria-label="${esc(r('preview'))}"><div class="rl_dh"><span>${esc((MH.org&&MH.org.name)||'')}</span><span>Salah OS</span></div><div class="rl_dgrid">${cells}</div><div class="rl_tick">${ms('campaign','sm')}<span>${esc(eff&&(f.to||f.mode==='after')?r('annMsg',{d:fDay(eff),p:pl(f.k),t:nt}):'…')}</span></div></div>`}
function iqDefaults(k,keep){const c=D().IQ[k];return{k,mode:c&&c.minutesAfterAdhan?'after':(k==='maghrib'&&!c?'after':'fixed'),to:c&&c.iqamahTime||'',rel:c&&c.minutesAfterAdhan||5,eff:keep?keep.eff:iso(addD(today(),1)),ann:keep?keep.ann:true}}
function readIq(){const f=st.iqf;if(document.getElementById('rl_iqt'))f.to=val('rl_iqt');if(document.getElementById('rl_iqr'))f.rel=val('rl_iqr');if(document.getElementById('rl_iqd'))f.eff=val('rl_iqd');return f}
function iqDlg(e={}){const f=st.iqf;const canRel=!f.k.startsWith('jum');if(!canRel)f.mode='fixed';
 openDlg(head(r('changeIq'))+`<div class="dlg-body"><div class="form">${sel('rl_iqk',r('prayer'),shownPrayers().map(x=>[x,pl(x)+(D().IQ[x]?' · '+iqText(D().IQ[x]):'')]),f.k)}
 ${canRel?`<div><div class="t-label-m muted rl_lbl0">${r('mode')}</div>${seg('rl_iqMode',f.mode,[['fixed',r('fixed')],['after',r('after')]],true)}</div>`:''}
 ${f.mode==='after'?tf('rl_iqr',r('mins'),f.rel,{type:'number',err:e.t}):tf('rl_iqt',r('newTime'),f.to,{type:'time',err:e.t})}
 ${tf('rl_iqd',r('eff'),f.eff,{type:'date',err:e.d,help:r('effHelp')})}
 <div class="switch-row"><div><div class="t-body-l">${r('annSwitch')}</div><div class="t-body-m muted">${r('annSwitchSub')}</div></div><button class="switch ${f.ann?'on':''}" role="switch" aria-checked="${!!f.ann}" aria-label="${esc(r('annSwitch'))}" data-act="rl_iqAnn"></button></div>
 <div><div class="t-label-m muted rl_lbl0">${r('preview')}</div><div id="rl_prev">${prevHTML(f)}</div></div></div></div>`
 +foot(btn('text','closeDlg',r('cancel'))+btn('filled','rl_iqSave',r('save'))))}
function annDlg(id,err){const c=D().CH.find(x=>x.id===id)||Object.values(D().IQ).find(x=>x.id===id);if(!c)return closeDlg();const m=r('annMsg',{d:fFull(c.eff),p:pl(c.prayer),t:iqText(c)});
 openDlg(head(r('annT'))+`<div class="dlg-body"><div class="card rl_msg"><div class="t-label-m muted">${r('msg')}</div><div class="t-body-l">${esc(m)}</div></div>
 <h2 class="t-title-s rl_h rl_lbl">${r('ch')}</h2>${['disp','app','mail','read'].map(x=>`<button class="check-row st" role="checkbox" aria-checked="${!!st.chs[x]}" data-act="rl_ch" data-id="${id}" data-v="${x}"><span class="cb ${st.chs[x]?'on':''}">${st.chs[x]?ms('check'):''}</span><span class="lbl">${r('ch_'+x)}</span></button>`).join('')}${err?errLine(r('chErr')):''}</div>`
 +foot(btn('text','closeDlg',r('cancel'))+btn('filled','rl_annSend',r('announce'),`data-id="${id}"`,'campaign')))}
/* Iqamah setup wizard: every prayer on one screen, a fixed time or minutes after the adhan (the two modes Mawaqit and
   MasjidBox offer), then the day it starts. Blank prayers are left for later. */
function iwInitial(){const I=D().IQ;const m={},v={};for(const p of PRAYERS){const c=I[p];m[p]=c&&c.minutesAfterAdhan?'after':(p==='maghrib'&&!c?'after':'fixed');v[p]=c?(c.minutesAfterAdhan?String(c.minutesAfterAdhan):c.iqamahTime||''):''}return {m,v,eff:iso(today())}}
const iwJum=()=>SLOTS().map(n=>'jum'+n);
function iwOps(v){const I=D().IQ;const out=[];for(const p of[...DAILY,...iwJum()]){const x=(v.v[p]||'').trim();if(!x)continue;const mode=p.startsWith('jum')?'fixed':v.m[p];const c=I[p];
  if(mode==='after'){const n=Number(x);if(c&&c.minutesAfterAdhan===n)continue;out.push({op:'RlScheduleIqamah',vars:{prayer:p,minutesAfterAdhan:n,effectiveOn:v.eff}})}
  else{if(c&&c.iqamahTime===x)continue;out.push({op:'RlScheduleIqamah',vars:{prayer:p,iqamahTime:x,effectiveOn:v.eff}})}}
 return out}
function iwCheck(v,ps){const e={};for(const p of ps){const x=(v.v[p]||'').trim();if(!x)continue;const mode=p.startsWith('jum')?'fixed':v.m[p];
  if(mode==='after'){const n=Number(x);if(!(Number.isInteger(n)&&n>=1&&n<=60))e[p]=r('iwRelErr')}else if(!HM.test(x))e[p]=r('iwTimeErr')}return e}
const iwSum=(v,ps)=>ps.map(p=>{const x=(v.v[p]||'').trim();return[pl(p),x?esc((p.startsWith('jum')||v.m[p]==='fixed')?tm(x):r('iqAfter',{n:x})):'']});
function iqWizard(){return MH.wizard({id:'religious.iqsetup',title:r('iwT'),finishLabel:r('save'),initial:iwInitial(),
 steps:[
  {id:'daily',title:r('iwDaily'),sub:r('iwDailySub'),
   render:(v,e)=>DAILY.map((p,i)=>`<div class="rl_iwr">${MH.field({id:'rl_iwm_'+p,label:r('iwMode',{p:pl(p)}),kind:'select',value:v.m[p],options:[['fixed',r('fixed')],['after',r('after')]],autofocus:i===0})}${v.m[p]==='after'
     ?MH.field({id:'rl_iwv_'+p,label:r('mins'),kind:'number',value:v.v[p],err:e[p],optional:true,attrs:'min="1" max="60"'})
     :MH.field({id:'rl_iwv_'+p,label:r('iwVal',{p:pl(p)}),kind:'time',value:v.v[p],err:e[p],optional:true})}</div>`).join(''),
   read:v=>{const m={...v.m},x={...v.v};for(const p of DAILY){const a=MH.val('rl_iwm_'+p),b=MH.val('rl_iwv_'+p);if(a!=null){if(a!==m[p])x[p]='';m[p]=a}if(b!=null&&a===v.m[p])x[p]=b}return {m,v:x}},
   validate:v=>iwCheck(v,DAILY),summary:v=>iwSum(v,DAILY)},
  {id:'jum',title:r('tJum'),sub:r('iwJumSub'),
   render:(v,e)=>iwJum().map((p,i)=>MH.field({id:'rl_iwv_'+p,label:pl(p),kind:'time',value:v.v[p],err:e[p],optional:true,autofocus:i===0})).join(''),
   read:v=>{const x={...v.v};for(const p of iwJum()){const b=MH.val('rl_iwv_'+p);if(b!=null)x[p]=b}return {v:x}},
   validate:v=>iwCheck(v,iwJum()),summary:v=>iwSum(v,iwJum())},
  {id:'start',title:r('iwStart'),sub:r('iwStartSub'),
   render:(v,e)=>(e._?errLine(e._):'')+MH.field({id:'rl_iwd',label:r('eff'),kind:'date',value:v.eff,err:e.eff,autofocus:true}),
   read:()=>({eff:fv('rl_iwd')}),
   validate:v=>{const d=pd(v.eff);if(!d||d<today())return {eff:r('dateErr')};return iwOps(v).length?null:{_:r('iwNeedOne')}},
   summary:v=>[[r('eff'),esc(pd(v.eff)?fFull(pd(v.eff)):'')]]}],
 review:{render:()=>`<p class="t-body-s muted rl_m0">${esc(r('syncOffSub'))}</p>`},
 onFinish:async(v,b)=>{const ops=iwOps(v);const res=await runAll(ops,b);if(res.err){snack(r('roPartial',{a:res.n,b:ops.length,e:res.err}),'error');return null}
  snack(r('iwSaved',{n:res.n,d:fDay(pd(v.eff))}),'schedule');st.tab='iqamah';MH.render();return true}})}

/* ---------- Services ---------- */
const HRS=d=>{const w=d.getDay();return w===5?[]:(w===0||w===6)?[['10:00','14:00']]:[['10:00','12:30'],['15:30','17:00']]};
function slotsFor(day,dur){const out=[];if(day<=today())return out;const RQ=D().RQ;
 for(const[a,b]of HRS(day))for(let x=toM(a);x+dur<=toM(b);x+=30){const s=at(day,fromM(x)),e=new Date(s.getTime()+dur*6e4);
  if(!RQ.some(q=>(q.status==='new'||q.status==='confirmed')&&q.at<e&&s<new Date(q.at.getTime()+q.durationMin*6e4)))out.push(fromM(x))}
 return out}
const pubCard=()=>`<div class="promo rl_pub"><div class="ic">${ms('event_available')}</div><div class="txt"><h2 class="t-title-m rl_h">${r('pubT')}</h2><div class="t-body-m">${r('pubSub')}</div></div><div class="btn-row">${canEdit()?btn('filled','rl_intake',r('intake'),'','add_call')+btn('outlined','rl_book',r('openForm')):btn('filled','rl_book',r('openForm'))}</div></div>`;
function reqGate(){if(!canEdit())return MH.emptyView('lock',r('needEdit'),'');const l=reqL();if(!l.data&&l.status==='loading')return MH.loadingView();if(l.status==='error'&&!l.data)return MH.errorView(l.error,'rl_retry');return ''}
function svView(){const g=reqGate();if(g)return pubCard()+g;const RQ=D().RQ;const cnt=n=>RQ.filter(x=>n==='all'||x.status===n).length;
 if(!RQ.length)return pubCard()+MH.emptyView('event_available',r('e_rqTitle'),r('e_rqSub'));
 let body;
 if(st.sv==='agenda'){const T0=today();const days=[...Array(14)].map((_,i)=>addD(T0,i));
  body=days.map(day=>{const items=[...RQ.filter(x=>x.status==='confirmed'&&same(x.at,day)).map(x=>({at:x.at,h:listItem({icon:svOf(x.service).ic,tone:'pri',title:svName(x.service)+' · '+qName(x),sub:fTime(x.at)+' – '+fTime(new Date(x.at.getTime()+x.durationMin*6e4))+(x.imam?' · '+x.imam.name:''),act:'rl_rq',data:{id:x.id}})})),
   ...D().SL.filter(s=>same(s.d,day)&&s.status==='accepted'&&kOf(s.k)&&['res','asst'].includes(kOf(s.k).role)).map(s=>({at:at(s.d,jt(s.slot)||'12:00'),h:listItem({icon:'record_voice_over',tone:'ter',title:slotName(s.slot)+' · '+(s.topic||r('noTopic')),sub:[tm(jt(s.slot)),kName(s.k)].filter(Boolean).join(' · '),act:'rl_slot',data:{day:iso(s.d),n:s.slot}})}))].sort((a,b)=>a.at-b.at);
   return items.length?`<h2 class="t-title-s rl_h rl_dayh">${esc(fFull(day))}</h2><div class="list">${items.map(i=>i.h).join('')}</div>`:''}).join('')||`<div class="empty">${r('noAgenda')}</div>`}
 else{const list=RQ.filter(x=>st.sf==='all'||x.status===st.sf).sort((a,b)=>st.sf==='completed'||st.sf==='all'?b.at-a.at:a.at-b.at);
  body=`<div class="chips rl_chipbar">${['new','confirmed','completed','all'].map(k=>`<button class="chip st ${st.sf===k?'on':''}" data-act="rl_sf" data-v="${k}" aria-pressed="${st.sf===k}">${st.sf===k?ms('check'):''}${esc(k==='all'?r('all'):r('st_'+k))} <span class="num">${cnt(k)}</span></button>`).join('')}</div>
  <div class="list">${list.map(x=>listItem({icon:svOf(x.service).ic,tone:x.status==='new'?'md':x.status==='confirmed'?'pri':'lo',title:qName(x),sub:svName(x.service)+' · '+fDay(x.at)+' · '+fTime(x.at),tag:{tone:RTAG[x.status],label:r('st_'+x.status)},act:'rl_rq',data:{id:x.id}})).join('')||`<div class="empty">${r('noReq')}</div>`}</div>`}
 return pubCard()+`<div class="rl_bar2">${seg('rl_svv',st.sv,[['req',r('requests')],['agenda',r('agenda')]])}</div>`+body}
/* Service request record page (was a dialog): details, status actions, imam, notes, documents and workflows. */
function rqPage(x){const s=svOf(x.service);const end=new Date(x.at.getTime()+x.durationMin*6e4);const id=x.id;const cert=certable(x);
 let det='';if(x.service==='nikah'&&x.groomName)det+=kv('favorite',r('couple'),esc(x.groomName)+'<br>'+esc(x.brideName));
 if(x.status==='completed'&&cert){if(x.waliName)det+=kv('shield_person',r('wali'),esc(x.waliName));if(x.mahr)det+=kv('redeem',r('mahr'),esc(x.mahr));if(x.muslimName)det+=kv('badge',r('cMname'),esc(x.muslimName));if(x.witness1)det+=kv('groups',r('cWit'),esc(x.witness1)+'<br>'+esc(x.witness2||''))}
 const A={new:btn('text','rl_rqSt',r('decline'),`data-id="${id}" data-v="cancelled"`)+btn('filled','rl_rqSt',r('confirm'),`data-id="${id}" data-v="confirmed"`,'check'),
  confirmed:btn('text','rl_rqSt',r('cancelAp'),`data-id="${id}" data-v="cancelled"`)+btn('filled','rl_rqSt',r(cert?'cwT':'complete'),`data-id="${id}" data-v="completed"`,cert?'workspace_premium':'task_alt'),
  completed:cert?btn('filled','rl_cert',r('viewCert'),`data-id="${id}"`,'workspace_premium'):'',
  cancelled:btn('text','rl_rqSt',r('reopen'),`data-id="${id}" data-v="new"`)}[x.status]||'';
 st.cur=id;const im=imams();const notes=D().notes[id]||[];
 const contact=[esc(x.name),x.email?esc(x.email):'',x.phone?esc(x.phone):''].filter(Boolean).join('<br>');
 return deptHead(esc(qName(x)),'rl_back','')+`<div class="rl_page"><div class="card outlined rl_rec"><div class="rl_meta"><span class="lead sq pri">${ms(s.ic)}</span><div><div class="t-title-m">${esc(svName(x.service))}</div><span class="tag ${RTAG[x.status]}">${esc(r('st_'+x.status))}</span></div></div>
 ${kv('event',r('when'),esc(fFull(x.at))+'<br>'+esc(fTime(x.at)+' – '+fTime(end)))}${kv('person',r('contact'),contact)}${det}${x.message?kv('chat',r('reqMsg'),esc(x.message)):''}
 ${im.length?`<div class="form rl_mt">${sel('rl_rqim',r('imam'),[...(x.imam?[]:[['',r('noImam')]]),...im.map(k=>[k.id,k.name])],x.imam?x.imam.id:'')}</div>`:''}
 ${A?`<div class="btn-row rl_acts2">${A}</div>`:''}</div>
 <div class="card outlined rl_rec"><h2 class="t-title-m rl_h">${r('notes')}</h2>${notes.map(n=>`<div class="rl_note"><div class="t-body-m">${esc(n.body)}</div><div class="t-body-s muted">${esc(fDay(new Date(n.createdAt)))}</div></div>`).join('')||`<div class="t-body-m muted">${r('noNotes')}</div>`}
 <div class="rl_noteform">${tf('rl_note',r('addNote'),st.drafts[id]||'',{area:1,max:4000})}<div>${btn('tonal','rl_noteAdd',r('addNote'),`data-id="${id}"`,'note_add')}</div></div></div>
 ${MH.files?MH.files.attach({module:'religious',entity:'request',entityId:id,title:r('docsT'),sensitive:true}):''}<p class="t-body-s muted rl_m0">${esc(r('docsHelp'))}</p>
 ${MH.workflowCard({module:'religious',entity:'request',entityId:id,entityLabel:svName(x.service)+' · '+qName(x)})}</div>`}
function certHTML(x){const nik=x.service==='nikah';const ttl=nik?'cNikah':'cShahada';const no=certNo(x);const wit=[x.witness1,x.witness2].filter(Boolean).join(r('amp'));const off=x.imam?x.imam.name:'—';
 const kvs=nik?[[r('mahr'),x.mahr],[r('wali'),x.waliName],[r('cWit'),wit||'—'],[r('cOff'),off]].filter(([,v])=>v):[[r('cMname'),x.muslimName||'—'],[r('cWit'),wit||'—'],[r('cOff'),off],[r('cNo'),no]];
 const org=MH.org||{};const place=MH.lang==='ar'&&org.nameAr?org.nameAr:org.name||'';
 return `<div class="rl_cert" id="rl_cert"><div class="rl_cin"><span class="rl_clogo">${ms('mosque')}</span><div class="t-label-l">${esc(place)}</div><div class="rl_ct">${esc(r(ttl))}</div><div class="t-body-s muted">${esc(other(ttl))}</div>
 <div class="t-body-m">${esc(r('cCertify'))}</div><div class="rl_cn">${nik?esc(x.groomName||'')+'<span class="rl_camp">'+esc(r('amp'))+'</span>'+esc(x.brideName||''):esc(x.name)}</div>
 <div class="t-body-m">${esc(r(nik?'cMarried':'cShah'))} <b>${esc(fFull(x.at))}</b> · ${esc(place)}.</div>
 <div class="rl_ckv">${kvs.map(([k,v])=>`<div><div class="t-label-m muted">${esc(k)}</div><div class="t-body-m">${esc(v)}</div></div>`).join('')}</div>
 <div class="rl_sig">${[r('cOff'),r('w1'),r('w2')].map(s=>`<div>${esc(s)}</div>`).join('')}</div>
 <div class="rl_cfoot"><span class="t-body-s muted num">${esc(r('cNo'))} ${esc(no)}</span>${MH.qr(no,56)}</div></div></div>
 <p class="t-body-s muted rl_csm">${esc(r('cSample'))}</p>`}
function certDlg(id){const x=D().RQ.find(z=>z.id===id);if(!x)return;openDlg(head(esc(r(x.service==='nikah'?'cNikah':'cShahada')))+`<div class="dlg-body">${certHTML(x)}</div>`+foot(btn('text','closeDlg',r('done'))+btn('filled','rl_print',r('print'),'','print')))}
function certView(){const g=reqGate();if(g)return g;const L2=D().RQ.filter(x=>x.status==='completed'&&certable(x)).sort((a,b)=>b.at-a.at);
 if(!L2.length)return MH.emptyView('workspace_premium',r('noCerts'),r('certsSub'));
 return `<p class="t-body-m muted">${r('certsSub')}</p><div class="list">${L2.map(x=>listItem({icon:'workspace_premium',tone:'ter',title:qName(x),sub:r(x.service==='nikah'?'cNikah':'cShahada')+' · '+fDay(x.at)+' · '+certNo(x),act:'rl_cert',data:{id:x.id}})).join('')}</div>`}
/* Certificate wizard: officiant, then the parties, then witnesses, then review (modeled on ParishSOFT and
   MinistryPlatform sacramental records: record the ceremony's facts first, the certificate is generated from them). */
function certWizard(x){const nik=x.service==='nikah';const c=cfg();const im=imams();
 return MH.wizard({id:'religious.cert.'+x.id,title:r('cwT'),finishLabel:r('cwIssue'),
  initial:{imam:x.imam?x.imam.id:(im[0]||{}).id||'',wali:x.waliName||'',mahr:x.mahr||'',mname:x.muslimName||'',w1:x.witness1||'',w2:x.witness2||''},
  steps:[
   {id:'off',title:r('cwOff'),sub:r('cwOffSub'),
    render:(v,e)=>`<p class="t-body-m rl_m0">${esc(qName(x))} · ${esc(fFull(x.at))}</p>`+MH.field({id:'rl_cwim',label:r('cOff'),kind:'select',value:v.imam,options:[['',r('noImam')],...im.map(k=>[k.id,k.name])],err:e.imam,autofocus:true}),
    read:()=>({imam:fv('rl_cwim')}),validate:v=>v.imam?null:{imam:r('offErr')},summary:v=>[[r('cOff'),esc(kName(v.imam))]]},
   {id:'det',title:r(nik?'couple':'cwNew'),
    render:(v,e)=>nik?`<p class="t-body-m rl_m0">${esc(x.groomName||'')}${esc(r('amp'))}${esc(x.brideName||'')}</p>`
      +MH.field({id:'rl_rwali',label:r('wali'),value:v.wali,err:e.wali,optional:!c.requireWali,help:c.requireWali?r('reqF'):r('rqWaliSub'),autofocus:true,attrs:'maxlength="120"'})
      +MH.field({id:'rl_rmahr',label:r('mahr'),value:v.mahr,err:e.mahr,optional:!c.requireMahr,help:c.requireMahr?r('reqF'):'',attrs:'maxlength="200"'})
     :`<p class="t-body-m rl_m0">${esc(x.name)}</p>`+MH.field({id:'rl_rmname',label:r('mname'),value:v.mname,autofocus:true,attrs:'maxlength="120"'}),
    read:()=>nik?{wali:fv('rl_rwali'),mahr:fv('rl_rmahr')}:{mname:fv('rl_rmname')},
    validate:v=>{const e={};if(nik&&c.requireWali&&!v.wali)e.wali=r('reqWali');if(nik&&c.requireMahr&&!v.mahr)e.mahr=r('reqMahr');return e},
    summary:v=>nik?[[r('couple'),esc(qName(x))],[r('wali'),esc(v.wali)],[r('mahr'),esc(v.mahr)]]:[[r('cMname'),esc(v.mname)]]},
   {id:'wit',title:r('cwWit'),sub:r('cwWitSub'),
    render:(v,e)=>`<div class="row2">${MH.field({id:'rl_rw1',label:r('w1'),value:v.w1,err:e.w1,autofocus:true,attrs:'maxlength="120"'})}${MH.field({id:'rl_rw2',label:r('w2'),value:v.w2,err:e.w2,attrs:'maxlength="120"'})}</div>`,
    read:()=>({w1:fv('rl_rw1'),w2:fv('rl_rw2')}),
    validate:v=>{const e={};if(!v.w1)e.w1=r('reqF');if(!v.w2)e.w2=r('reqF');return e},
    summary:v=>[[r('w1'),esc(v.w1)],[r('w2'),esc(v.w2)]]}],
  review:{render:()=>`<p class="t-body-s muted rl_m0">${esc(r('cwRevNote'))}</p>`},
  onFinish:async(v,b)=>{if(v.imam!==(x.imam&&x.imam.id)){const a=await MH.mutate('RlSetRequestImam',{id:x.id,imamId:v.imam},{btn:b});if(a===null)return null}
   const res=await MH.mutate('RlCompleteRequest',{id:x.id,waliName:nik?(v.wali||null):null,mahr:nik?(v.mahr||null):null,witness1:v.w1,witness2:v.w2,muslimName:nik?null:(v.mname||null)},{btn:b,success:r('compDone'),icon:'workspace_premium'});
   if(res===null)return null;await MH.refresh('religious.');setTimeout(()=>certDlg(x.id),0);return res}})}

/* Booking wizard: the public form (Calendly-style: service, then a day and time, then details) and staff intake
   for phone or walk-in requests, which adds an imam-and-status step (Acuity "book on behalf of a client"). */
function svPickHTML(v){return `<div class="list" role="radiogroup" aria-label="${esc(r('pickSv'))}">${SV.map(x=>`<button class="li st ${v.sv===x.id?'rl_on':''}" role="radio" aria-checked="${v.sv===x.id}" data-act="rl_bwSv" data-v="${x.id}"><span class="lead sq pri">${ms(x.ic)}</span><span class="grow"><div class="t-body-l">${esc(svName(x.id))}</div><div class="t-body-m muted">${esc(r('sd_'+x.id))}</div></span>${v.sv===x.id?ms('check_circle','fill rl_pk'):`<span class="tag neutral">${esc(r('min',{n:x.dur}))}</span>`}</button>`).join('')}</div>`}
function whenHTML(v){const s=svOf(v.sv);const T0=today();const start=addD(T0,-T0.getDay()),last=addD(T0,14);const days=[...Array(21)].map((_,i)=>addD(start,i));
 const dow=days.slice(0,7).map(d=>`<span class="rl_dow">${esc(new Intl.DateTimeFormat(MH.lang==='ar'?'ar-u-nu-latn':'en-US',{weekday:'narrow'}).format(d))}</span>`).join('');
 if(!v.day){const f=days.find(d=>d>T0&&d<=last&&slotsFor(d,s.dur).length);v.day=f?iso(f):''}
 const cells=days.map(d=>{const ok=d>T0&&d<=last&&slotsFor(d,s.dur).length>0;const on=v.day===iso(d);return `<button class="rl_day ${ok?'av':''} ${on?'on':''} st" ${ok?`data-act="rl_bwDay" data-v="${iso(d)}"`:'disabled'} aria-label="${esc(fFull(d))}" aria-pressed="${on}">${d.getDate()}</button>`}).join('');
 const sl=v.day?slotsFor(pd(v.day),s.dur):[];
 return `<div class="rl_pick">${ms(s.ic)}<b>${esc(svName(s.id))}</b><span class="muted">${esc(r('min',{n:s.dur}))}</span></div><h3 class="t-title-s rl_h rl_lbl">${r('pickDay')}</h3><div class="rl_days">${dow}${cells}</div>
 <h3 class="t-title-s rl_h rl_lbl">${r('pickTime')}</h3>${v.day?`<div class="t-body-m muted rl_m0">${esc(fFull(pd(v.day)))}</div>`:''}<div class="rl_slots">${sl.map(x=>`<button class="rl_slot st ${v.time===x?'on':''}" data-act="rl_bwTime" data-v="${x}" aria-pressed="${v.time===x}">${esc(tm(x))}</button>`).join('')||`<div class="t-body-m muted">${r('noSlots')}</div>`}</div>`}
function bookWizard(staff){const im=imams();
 return MH.wizard({id:staff?'religious.intake':'religious.book',title:r(staff?'intakeT':'bookT'),finishLabel:r(staff?'intakeSave':'submit'),
  initial:{sv:'',day:'',time:'',g:'',b:'',n:'',e:'',p:'',m:'',imam:st.last.imam||((im[0]||{}).id||''),conf:true},
  steps:[
   {id:'sv',title:r('bwSv'),sub:staff?r('pickSv'):r('publicNote'),render:(v,e)=>(e.sv?errLine(e.sv):'')+svPickHTML(v),validate:v=>v.sv?null:{sv:r('svErr')},
    summary:v=>[[r('bwSv'),esc(svName(v.sv)+' · '+r('min',{n:svOf(v.sv).dur}))]]},
   {id:'when',title:r('bwWhen'),sub:r('tz'),render:(v,e)=>whenHTML(v)+(e.time?errLine(e.time):''),validate:v=>v.day&&v.time?null:{time:r('slotErr')},
    summary:v=>[[r('when'),esc(v.day?fFull(pd(v.day))+' · '+tm(v.time):'')]]},
   {id:'who',title:r(staff?'bwWho':'details'),
    render:(v,e)=>(v.sv==='nikah'?`<div class="row2">${MH.field({id:'rl_bg',label:r('groom'),value:v.g,err:e.g,autofocus:true,attrs:'maxlength="120"'})}${MH.field({id:'rl_bb',label:r('bride'),value:v.b,err:e.b,attrs:'maxlength="120"'})}</div>`:'')
     +MH.field({id:'rl_bn',label:r('yName'),value:v.n,err:e.n,autofocus:v.sv!=='nikah',attrs:'maxlength="120" autocomplete="name"'})
     +MH.field({id:'rl_be',label:r('email'),kind:'email',value:v.e,err:e.e,optional:staff,attrs:'maxlength="200" autocomplete="email"'})
     +MH.field({id:'rl_bp',label:staff?r('phone').replace(/\s*\(.*\)$/,''):r('phone'),kind:'tel',value:v.p,optional:staff,attrs:'maxlength="40" autocomplete="tel"'})
     +MH.field({id:'rl_bm',label:r('note'),kind:'textarea',value:v.m,attrs:'maxlength="2000"'}),
    read:()=>({g:fv('rl_bg'),b:fv('rl_bb'),n:fv('rl_bn'),e:fv('rl_be'),p:fv('rl_bp'),m:fv('rl_bm')}),
    validate:v=>{const e={};if(v.sv==='nikah'){if(!v.g)e.g=r('groomErr');if(!v.b)e.b=r('brideErr')}if(v.n.length<2)e.n=r('nameErr');
     if(v.e&&!EMAIL.test(v.e))e.e=r('emailErr');else if(!v.e&&!staff)e.e=r('emailErr');else if(!v.e&&!v.p)e.e=r('contactErr');return e},
    summary:v=>[...(v.sv==='nikah'?[[r('couple'),esc(v.g+r('amp')+v.b)]]:[]),[r('yName'),esc(v.n)],[r('email'),esc(v.e)],[r('phone'),esc(v.p)],[r('reqMsg'),esc(v.m)]]},
   {id:'office',title:r('bwOffice'),sub:r('bwOfficeSub'),skip:()=>!staff,
    render:v=>(im.length?MH.field({id:'rl_bim',label:r('imam'),kind:'select',value:v.imam,options:[['',r('notYet')],...im.map(k=>[k.id,k.name])],autofocus:true}):'')+sw('rl_bconf',v.conf,r('confirmNow'),r('confirmNowSub')),
    read:()=>({imam:fv('rl_bim'),conf:!!MH.val('rl_bconf')}),
    summary:v=>[[r('imam'),esc(v.imam?kName(v.imam):r('notYet'))],[r('confirmNow'),esc(v.conf?r('st_confirmed'):r('st_new'))]]}],
  onFinish:async(v,b)=>{const vars={service:v.sv,startsAt:at(pd(v.day),v.time).toISOString(),durationMin:svOf(v.sv).dur,name:v.n,email:v.e};
   if(v.p)vars.phone=v.p;if(v.m)vars.message=v.m;if(v.sv==='nikah'){vars.groomName=v.g;vars.brideName=v.b}
   const who=v.sv==='nikah'?v.g+r('amp')+v.b:v.n;
   if(!staff){const res=await MH.mutate('RlRequestService',vars,{btn:b});if(res===null)return null;setTimeout(()=>doneDlg(v,who),0);if(canEdit())MH.refresh('religious.');return res}
   vars.status=v.conf?'confirmed':'new';if(v.imam)vars.imamId=v.imam;
   const res=await MH.mutate(v.imam?'RlIntakeRequestImam':'RlIntakeRequest',vars,{btn:b,success:r(v.conf?'intakeConfirmed':'intakeSaved',{n:who}),icon:'event_available'});if(res===null)return null;
   st.last.imam=v.imam;await MH.refresh('religious.');Object.assign(st,{tab:'services',rq:res.rlServiceRequest_insert.id,kh:null});if(MH.view!=='religious')MH.go('religious');else MH.render();return res}})}
function doneDlg(v,who){const s=svOf(v.sv);openDlg(head(r('bookT'))+`<div class="dlg-body"><div class="success-ic">${ms('check')}</div><div class="t-title-l rl_center">${r('gotIt')}</div><p class="t-body-m muted rl_center">${r('gotSub')}</p><div class="card">${kv(s.ic,svName(s.id),esc(who))}${kv('event',r('when'),esc(fFull(pd(v.day)))+'<br>'+esc(tm(v.time)))}${kv('mail',r('email'),esc(v.e))}</div></div>`+foot(btn('filled','closeDlg',r('done'))))}

/* ---------- settings ---------- */
function cfgDlg(){const f=st.cf;openDlg(head(r('setT'))+`<div class="dlg-body"><div class="form"><div><div class="t-label-m muted rl_lbl0">${r('jCount')}</div>${seg('rl_cfgJ',String(f.jumuahCount),[['1',r('one')],['2',r('two')]],true)}<div class="t-body-s muted rl_mt8">${r('jCountHelp')}</div></div>
 ${sw('rl_cfw',f.requireWali,r('rqWali'),r('rqWaliSub'))}${sw('rl_cfm',f.requireMahr,r('rqMahr'),r('rqMahrSub'))}</div></div>`+foot(btn('text','closeDlg',r('cancel'))+btn('filled','rl_cfgSave',r('save'))))}

/* ---------- Ramadan & Eid ---------- */
const seasonForm=(f,e={})=>openDlg(head(r(D().season?'editRam':'setupRam'))+`<div class="dlg-body"><div class="form">${tf('rl_sy',r('hijri'),f.y,{type:'number',err:e.y,auto:1})}${tf('rl_ss',r('ramStart'),f.s,{type:'date',err:e.s})}${tf('rl_se',r('eidOn'),f.e,{type:'date',err:e.e})}</div><p class="t-body-s muted">${esc(r('ramSub',{d:''}).replace(/^[^.]*\.\s*/,''))}</p></div>`+foot(btn('text','closeDlg',r('cancel'))+btn('filled','rl_seasonSave',r('save'))));
function ramView(){const d=D();const ed=canEdit();const top=`<div class="rl_bar2">${seg('rl_rv',st.rv,[['tar',r('taraweeh')],['eid',r('eid')]])}</div>`;
 if(!d.season)return top+MH.emptyView('dark_mode',r('e_ramTitle'),r('e_ramSub'),ed?btn('filled','rl_season',r('setupRam'),'','add'):'');
 const S=d.season;const start=pd(S.ramadanStartsOn);
 if(st.rv==='eid'){const L2=[...d.eid].sort((a,b)=>toM(a.startTime)-toM(b.startTime));
  return top+`<div class="card rl_hcard"><span class="lead sq ter">${ms('celebration')}</span><div class="grow"><h2 class="t-title-m rl_h">${r('eidT')}</h2><div class="t-body-m muted">${esc(r('eidSub',{d:fFull(pd(S.eidOn))}))}</div></div>${ed?btn('tonal','rl_season',r('editRam'),'','edit'):''}</div>
  ${L2.length?`<div class="list rl_mt">${L2.map((x,i)=>listItem({icon:'mosque',tone:'ter',title:r('shiftN',{n:i+1})+' · '+tm(x.startTime),sub:r('loc_'+x.location)+' · '+x.imam.name,act:ed?'rl_shift':'',data:{id:x.id}})).join('')}</div>`:MH.emptyView('mosque',r('e_eidTitle'),r('e_eidSub'),ed&&d.K.length?btn('filled','rl_shift',r('addShift'),'','add'):'')}`}
 const full=[...Array(30)].filter((_,i)=>{const x=d.readers[i+1];return x&&x[1]&&x[2]}).length;const a=st.rng*10;
 return top+`<div class="card rl_hcard"><span class="lead sq ter">${ms('dark_mode')}</span><div class="grow"><h2 class="t-title-m rl_h">${esc(r('ramT').replace(/\d+/,S.hijriYear))}</h2><div class="t-body-m muted">${esc(r('ramSub',{d:fFull(start)}))}</div><div class="t-label-m rl_mt8">${esc(r('nSum',{a:full,b:30}))}</div><div class="bar thick rl_mt8"><i style="width:${Math.round(full/30*100)}%"></i></div></div>${ed?btn('tonal','rl_season',r('editRam'),'','edit'):''}</div>
 ${d.K.length?'':MH.emptyView('record_voice_over',r('e_kTitle'),r('e_kSub'),'')}
 <div class="chips rl_chipbar">${[0,1,2].map(i=>`<button class="chip st ${st.rng===i?'on':''}" data-act="rl_rng" data-v="${i}" aria-pressed="${st.rng===i}">${st.rng===i?ms('check'):''}${esc(r('rng',{a:i*10+1,b:i*10+10}))}</button>`).join('')}</div>
 <div class="list">${[...Array(10)].map((_,i)=>{const n=a+i+1;const x=d.readers[n]||{};const names=[x[1],x[2]].filter(Boolean).map(k=>k.name);return listItem({date:addD(start,n-2),title:names.join(' · ')||r('needQ'),sub:r('nightN',{n})+' · '+r('juz',{n}),tag:x[1]&&x[2]?{tone:'ok',label:r('assigned')}:{tone:'warn',label:r('needQ')},act:ed&&d.K.length?'rl_night':'',data:{n}})}).join('')}</div>`}
function nightDlg(n){const x=D().readers[n]||{};const opts=[['',r('nobody')],...D().K.filter(k=>k.active&&k.availability!=='away').map(k=>[k.id,k.name])];
 openDlg(head(esc(r('assignT',{n})))+`<div class="dlg-body"><p class="t-body-m muted rl_m0">${esc(fFull(addD(pd(D().season.ramadanStartsOn),n-2)))} · ${esc(r('juz',{n}))}</p><div class="form">${sel('rl_na',r('q1'),opts,x[1]?x[1].id:'')}${sel('rl_nb',r('q2'),opts,x[2]?x[2].id:'')}</div></div>`+foot(btn('text','closeDlg',r('cancel'))+btn('filled','rl_nightSave',r('save'),`data-n="${n}"`)))}
function shiftDlg(id,f,e={}){const x=D().eid.find(z=>z.id===id);const K=D().K.filter(k=>k.active&&k.availability!=='away');f=f||(x?{time:x.startTime,loc:x.location,im:x.imam.id}:{time:'',loc:st.last.loc||'main',im:st.last.eidImam||(K[0]||{}).id});
 openDlg(head(r(x?'editShift':'addShift'))+`<div class="dlg-body"><div class="form">${tf('rl_eT',r('time'),f.time,{type:'time',err:e.t,auto:1})}${sel('rl_eL',r('loc'),['main','gym','tent'].map(l=>[l,r('loc_'+l)]),f.loc)}${sel('rl_eI',r('imam'),K.map(k=>[k.id,k.name]),f.im,e.i)}</div></div>`
 +foot((x?btn('text','rl_shiftDel',r('remove'),`data-id="${id}"`):'')+btn('text','closeDlg',r('cancel'))+btn('filled','rl_shiftSave',r('save'),x?`data-id="${id}"`:'')))}

/* ---------- page ---------- */
const TABS=[['jumuah','tJum'],['iqamah','tIq'],['services','tSv'],['certs','tCert'],['ramadan','tRam']];
function mainAct(){if(!canEdit())return st.tab==='services'?{icon:'event_available',label:r('openForm'),act:'rl_book'}:null;const d=D();switch(st.tab){
 case 'jumuah':return st.jv==='roster'||!d.K.length?{icon:'person_add',label:r('addK'),act:'rl_kAdd'}:{icon:'calendar_month',label:r('planRoster'),act:'rl_roster'};
 case 'iqamah':return PRAYERS.some(p=>d.IQ[p])||d.CH.length?{icon:'edit',label:r('changeIq'),act:'rl_iqEdit'}:{icon:'schedule',label:r('iwT'),act:'rl_iqSetup'};
 case 'services':return{icon:'add_call',label:r('intake'),act:'rl_intake'};
 case 'ramadan':return !d.season?{icon:'add',label:r('setupRam'),act:'rl_season'}:st.rv==='eid'&&d.K.length?{icon:'add',label:r('addShift'),act:'rl_shift'}:null;
 default:return null}}
function goTab(tab,extra){Object.assign(st,{tab,rq:null,kh:null},extra||{});if(MH.view!=='religious')MH.go('religious');else MH.render()}
const curRq=()=>st.rq&&D().RQ.find(x=>x.id===st.rq);
const curKh=()=>st.kh&&kOf(st.kh);
/* Get started checklist (Home and the empty Jumuah screen): the first things a new masjid sets up here. */
function onboarding(){const bl=boardL();const ready=!!bl.data;const ql=reqL();const d=ready?D():null;
 const items=[
  {id:'khatibs',title:r('ob1'),sub:r('ob1s'),done:()=>ready?d.K.length>0:null,act:'rl_kAdd'},
  {id:'iqamah',title:r('ob2'),sub:r('ob2s'),done:()=>ready?(PRAYERS.some(p=>d.IQ[p])||d.CH.length>0):null,act:'rl_iqSetup'},
  {id:'roster',title:r('ob3'),sub:r('ob3s'),done:()=>ready?d.SL.some(s=>s.d>=today()):null,act:'rl_roster'},
  {id:'request',title:r('ob4'),sub:r('ob4s'),done:()=>ready&&ql&&ql.data?d.RQ.length>0:(ql&&ql.status==='error'?false:null),act:'rl_intake'}];
 if(canManage())items.push({id:'settings',title:r('ob5'),sub:r('ob5s'),done:()=>ready?!!d.cfgRow:null,act:'rl_settings'});
 return items}

const CSS=`.rl_h{margin:0}.rl_root,.rl_d{font-variant-numeric:tabular-nums}.rl_root .li,.rl_d .li{min-height:48px}.rl_day:disabled{opacity:1;color:color-mix(in srgb,var(--on-surface) 38%,transparent)}.rl_day:disabled::after{display:none}.rl_bar2{margin:4px 0 12px}.rl_stack{display:grid;gap:12px}.rl_fri{display:grid;gap:12px;padding:12px}.rl_frih{display:flex;gap:12px;align-items:center;min-width:0}.rl_frih>div{min-width:0}.rl_fq{margin-top:6px;max-width:160px}.rl_meta{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:4px 0 16px}.rl_lbl{margin:20px 0 8px}.rl_lbl0{margin:0 0 8px}.rl_mt{margin-top:16px}.rl_mt8{margin-top:8px}.rl_m0{margin:0 0 8px}.rl_center{text-align:center;margin:0 0 12px}.rl_reply{margin-top:16px;display:grid;gap:10px}.rl_chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}.rl_addrow{display:flex;gap:8px;align-items:center;margin-top:16px}.rl_addrow .tf{flex:1;min-width:0}.rl_err{display:flex;align-items:center;gap:8px;color:var(--error);margin:0 0 12px;font-weight:600}.rl_f.err select,.rl_f.err textarea{border:2px solid var(--error)}.rl_sync{display:flex;gap:16px;align-items:center;flex-wrap:wrap;border-radius:12px;background:var(--tertiary-container);color:var(--on-tertiary-container);padding:16px}.rl_sync .lead{background:var(--surface-lowest);color:var(--tertiary)}.rl_sync .grow{flex:1;min-width:200px}.rl_iqt{font-size:18px;line-height:24px;font-weight:700;white-space:nowrap}.rl_chg{margin-top:4px;white-space:normal;height:auto;min-height:24px}.rl_acts{display:flex;align-items:center;gap:4px;flex:none}.rl_disp{border-radius:12px;background:var(--inverse-surface);color:var(--inverse-on-surface);padding:12px;display:grid;gap:10px}.rl_dh{display:flex;justify-content:space-between;font-size:12px;font-weight:600;opacity:.8}.rl_dgrid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.rl_dcell{border-radius:10px;padding:6px 4px;text-align:center;background:color-mix(in srgb,var(--inverse-on-surface) 10%,transparent);display:grid}.rl_dcell.on{background:var(--inverse-primary);color:var(--inverse-surface)}.rl_dn{font-size:11px;font-weight:600;opacity:.85;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rl_dcell s{font-size:11px}.rl_dcell b{font-size:15px}.rl_tick{display:flex;gap:6px;align-items:center;font-size:12px;border-top:1px solid color-mix(in srgb,var(--inverse-on-surface) 25%,transparent);padding-top:8px}.rl_msg{margin-bottom:4px}.rl_pub{margin-bottom:16px;border-radius:12px}.rl_pub .btn-row{flex-wrap:wrap}.rl_chipbar{margin-bottom:12px}.rl_dayh{margin:16px 4px 8px}.rl_note{border-radius:12px;background:var(--surface-c);padding:10px 12px;margin-bottom:8px}.rl_noteform{display:grid;gap:8px;margin-top:12px}.rl_noteform textarea{height:80px}.rl_pick{display:flex;align-items:center;gap:8px;flex-wrap:wrap;border-radius:12px;background:var(--surface-c);padding:10px 12px}.rl_pick .ms{color:var(--primary)}.rl_days{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:2px 0;justify-items:center}.rl_dow{font-size:11px;font-weight:600;color:var(--on-surface-variant)}.rl_day{width:100%;max-width:48px;height:48px;border-radius:50%;border:0;background:none;font-size:14px;font-weight:600;color:var(--on-surface-variant);font-family:inherit}.rl_day:disabled{cursor:default;font-weight:400}.rl_day.av{background:var(--primary-container);color:var(--on-primary-container);font-weight:700}.rl_day.on{background:var(--primary);color:var(--on-primary)}.rl_slots{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px;margin-top:8px}.rl_slot{height:48px;border-radius:8px;border:1px solid var(--outline);background:none;color:var(--primary);font-weight:700;font-size:14px;font-family:inherit}.rl_slot.on{background:var(--primary);color:var(--on-primary);border-color:var(--primary)}.rl_hcard{display:flex;gap:16px;align-items:flex-start;flex-wrap:wrap;margin-bottom:12px}.rl_hcard .grow{flex:1;min-width:180px}.rl_cert{background:var(--surface-lowest);color:var(--on-surface);border-radius:8px;padding:8px;border:1px solid var(--outline-variant)}.rl_cin{border:2px solid var(--primary);outline:1px solid var(--primary);outline-offset:-7px;border-radius:4px;padding:28px 20px 20px;text-align:center;display:grid;gap:8px;justify-items:center;background-image:var(--pattern);background-size:56px 56px}.rl_clogo{width:48px;height:48px;border-radius:14px;background:var(--primary);color:var(--on-primary);display:grid;place-items:center}.rl_ct{font-size:22px;line-height:28px;font-weight:700;color:var(--primary)}.rl_cn{font-size:20px;line-height:28px;font-weight:700;margin:4px 0}.rl_camp{color:var(--on-surface-variant);font-weight:500}.rl_ckv{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 16px;text-align:start;width:100%;margin-top:8px}.rl_sig{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;width:100%;margin-top:28px}.rl_sig div{border-top:1px solid var(--outline);padding-top:4px;font-size:11px;color:var(--on-surface-variant)}.rl_cfoot{display:flex;justify-content:space-between;align-items:center;width:100%;margin-top:8px}.rl_cfoot .qr{padding:4px;border-radius:6px}.rl_csm{margin:8px 0 0}
.rl_page{display:grid;gap:16px;max-width:880px;min-width:0}.rl_rec{display:grid;gap:4px;padding:16px;min-width:0}.rl_acts2{margin-top:12px;justify-content:flex-end;flex-wrap:wrap}.rl_tools{margin:0 0 12px;flex-wrap:wrap}.rl_auto{display:grid;gap:6px;justify-items:start;margin-bottom:12px}.rl_rof{border:1px solid var(--outline-variant);border-radius:12px;padding:12px;display:grid;gap:12px;min-width:0}.rl_rorow{display:flex;gap:8px;align-items:flex-start;min-width:0}.rl_rorow .tf{flex:1;min-width:0}.rl_rorow .tag{margin-top:16px;flex:none}.rl_iwr{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px;align-items:start}.rl_on{background:var(--secondary-container)}.rl_pk{color:var(--primary)}
@media(max-width:599px){.rl_fri{padding:8px}.rl_fri .li{padding-inline:12px;gap:12px}.rl_cin{padding:24px 12px 16px}.rl_ckv{grid-template-columns:minmax(0,1fr)}.rl_iwr{grid-template-columns:minmax(0,1fr)}.rl_rorow{flex-wrap:wrap}.rl_rorow .tag{margin-top:0}}@media print{body *{visibility:hidden!important}#rl_cert,#rl_cert *{visibility:visible!important}#rl_cert{position:fixed;inset:0;border:0}}`;

register({
 key:'religious',icon:'menu_book',core:true,order:40,seed:'RlSeedDemo',
 i18n:{en:{mod_religious:'Religious services',mod_religious_d:'Jumuah khatibs, iqamah times, imam services and certificates',...pre(EN)},
       ar:{mod_religious:'الشؤون الدينية',mod_religious_d:'خطباء الجمعة وأوقات الإقامة وخدمات الإمام والشهادات',...pre(AR)}},
 css:CSS,
 onboarding,
 openRecord:(entity,id)=>{if(entity==='khatib')goTab('jumuah',{kh:String(id)});else goTab('services',{rq:String(id)})},
 view(){const bl=boardL();reqL();
  const setBtn=canManage()?`<button class="icon-btn st" data-act="rl_settings" aria-label="${esc(r('setT'))}" title="${esc(r('setT'))}">${ms('settings')}</button>`:'';
  const headH=extra=>MH.deptHead(esc(t('mod_religious')),'go','departments',`<div class="btn-row">${extra}${setBtn}</div>`);
  if(!bl.data){if(bl.status==='error')return `<div class="rl_root">${headH('')}${MH.errorView(bl.error,'rl_retry')}</div>`;return `<div class="rl_root">${headH('')}${MH.loadingView()}</div>`}
  if(st.kh){const k=curKh();if(k)return `<div class="rl_root">${khPage(k)}</div>`;st.kh=null}
  if(st.rq){const ql=reqL();if(ql&&!ql.data&&ql.status==='loading')return `<div class="rl_root">${MH.deptHead('','rl_back','')}${MH.loadingView()}</div>`;const x=curRq();if(x)return `<div class="rl_root">${rqPage(x)}</div>`;st.rq=null;snack(r('gone'),'info')}
  const d=D();const nNew=d.RQ.filter(x=>x.status==='new').length;const m=mainAct();
  const extra=m&&st.tab!=='services'?`<button class="btn filled has-icon desk-only st" data-act="${m.act}">${ms(m.icon)}${esc(m.label)}</button>`:'';
  const tabs=`<div class="tabs" role="tablist">${TABS.map(([k,l])=>`<button class="tab st ${st.tab===k?'on':''}" role="tab" aria-selected="${st.tab===k}" data-act="rl_tab" data-v="${k}">${esc(r(l))}${k==='services'&&nNew?`<span class="count num">${nNew}</span>`:''}</button>`).join('')}</div>`;
  const body={jumuah:jumView,iqamah:iqView,services:svView,certs:certView,ramadan:ramView}[st.tab]();
  return `<div class="rl_root">`+headH(extra)+tabs+body+'</div>'},
 summary(){const bl=boardL();if(!bl.data)return '';const F=fridays()[0];const s=slotAt(F,1);const n=D().RQ.filter(x=>x.status==='new').length;
  return r('sumL',{n:s&&s.k&&s.status!=='declined'?kName(s.k):r('needK'),r:n})},
 home(){const bl=boardL();reqL();if(!bl.data)return{};const d=D();const T0=today();const nNew=d.RQ.filter(x=>x.status==='new').length;const up=[],att=[];const F=fridays()[0];
  const s1=slotAt(F,1);if(s1&&s1.k&&s1.status!=='declined')up.push({date:jt(1)?at(F,jt(1)):F,title:r('hNext',{n:kName(s1.k)}),sub:[slotName(1),tm(jt(1)),s1.topic||r('noTopic')].filter(Boolean).join(' · '),act:canEdit()?'rl_slot':'go',data:canEdit()?{day:iso(F),n:1}:{v:'religious'}});
  d.RQ.filter(x=>x.status==='confirmed'&&x.at>=T0&&x.at<addD(T0,8)).slice(0,2).forEach(x=>up.push({date:x.at,title:svName(x.service)+' · '+qName(x),sub:fTime(x.at)+(x.imam?' · '+x.imam.name:''),act:'rl_rq',data:{id:x.id,nav:1}}));
  if(nNew)att.push({icon:'event_available',tone:'md',title:r('hReq',{n:nNew}),sub:r('hReqSub'),tag:{tone:'warn',label:r('review')},act:'rl_goReq'});
  if(canEdit()&&d.K.length)needSlots().filter(x=>x.d<addD(T0,22)).slice(0,2).forEach(x=>{const dec=x.s&&x.s.status==='declined';att.push({icon:'record_voice_over',tone:dec?'hi':'md',title:r('hSlot',{d:fDay(x.d),j:slotName(x.n)}),sub:r('hSlotSub'),tag:{tone:dec?'bad':'neutral',label:r(dec?'s_declined':'s_open')},act:'rl_slot',data:{day:iso(x.d),n:x.n}})});
  if(canEdit())d.CH.filter(c=>!c.announcedAt).forEach(c=>att.push({icon:'campaign',tone:'pri',title:r('hIq',{p:pl(c.prayer)}),sub:r('hIqSub',{d:fDay(c.eff)}),tag:{tone:'info',label:r('announce')},act:'rl_ann',data:{id:c.id}}));
  return{tiles:d.reqReady?[{icon:'event_available',value:nNew,label:r('homeNew'),act:'rl_goReq',alert:nNew>0}]:[],upcoming:up,attention:att}},
 search(qq){const bl=boardL();if(!bl.data)return[];const d=D();const m=x=>!!x&&String(x).toLowerCase().includes(qq);const R=[];
  d.K.forEach(k=>m(k.name)&&R.push({icon:'record_voice_over',title:k.name,sub:r('role_'+k.role)+' · '+r('roster'),act:'rl_khatib',data:{id:k.id,nav:1}}));
  d.SL.forEach(s=>m(s.topic)&&R.push({icon:'menu_book',title:s.topic,sub:(s.k?kName(s.k)+' · ':'')+fDay(s.d),act:canEdit()?'rl_slot':'rl_goTab',data:canEdit()?{day:iso(s.d),n:s.slot}:{v:'jumuah'}}));
  d.RQ.forEach(x=>(m(x.name)||m(x.groomName)||m(x.brideName)||m(EN['sv_'+x.service]+' '+AR['sv_'+x.service]))&&R.push({icon:svOf(x.service).ic,title:qName(x),sub:svName(x.service)+' · '+fDay(x.at),act:'rl_rq',data:{id:x.id,nav:1}}));
  if(m('iqamah إقامة salah os khatib khutbah خطيب خطبة'))R.push({icon:'schedule',title:r('tIq'),sub:r('srIq'),act:'rl_goTab',data:{v:'iqamah'}});
  return R.slice(0,5)},
 create(){if(!canEdit())return[{icon:'event_available',label:r('cBook'),act:'rl_book'}];return[{icon:'add_call',label:r('intakeT'),act:'rl_intake'},{icon:'calendar_month',label:r('roT'),act:'rl_roster'},{icon:'schedule',label:r('cIq'),act:'rl_iqEdit'}]},
 fab(){return boardL().data&&!st.rq&&!st.kh?mainAct():null},
 actions:{
  rl_retry:()=>{MH.invalidate('religious.');MH.render()},
  rl_tab:d=>{Object.assign(st,{tab:d.v,rq:null,kh:null});MH.render()},rl_goTab:d=>goTab(d.v),rl_goReq:()=>goTab('services',{sv:'req',sf:'new'}),
  rl_back:()=>{st.rq=null;st.kh=null;MH.render()},
  rl_jv:d=>{st.jv=d.v;MH.render()},rl_svv:d=>{st.sv=d.v;MH.render()},rl_sf:d=>{st.sf=d.v;MH.render()},rl_rv:d=>{st.rv=d.v;MH.render()},rl_rng:d=>{st.rng=+d.v;MH.render()},
  rl_sw:(d,el)=>{const on=!el.classList.contains('on');el.classList.toggle('on',on);el.setAttribute('aria-checked',on)},
  rl_settings:()=>{if(!boardL().data||!canManage())return;st.cf={...cfg()};cfgDlg()},
  rl_cfgJ:d=>{st.cf.requireWali=!!MH.val('rl_cfw');st.cf.requireMahr=!!MH.val('rl_cfm');st.cf.jumuahCount=+d.v;cfgDlg()},
  rl_cfgSave:(d,el)=>{const f=st.cf;save('RlSaveConfig',{jumuahCount:f.jumuahCount,requireWali:!!MH.val('rl_cfw'),requireMahr:!!MH.val('rl_cfm')},{btn:el,success:r('cfgSaved'),icon:'settings'})},
  /* Jumuah */
  rl_slot:d=>{if(!boardL().data)return goTab('jumuah');slotDlg(d.day,+d.n)},
  rl_roster:()=>{if(!boardL().data)return goTab('jumuah');if(!D().K.length){snack(r('roNoK'),'info');return kAddDlg()}openWz(rosterWizard())},
  rl_roAuto:()=>{const w=CUR;if(!w)return;w.read();const n=roSuggest(w.v);w.errs={};w.draw();snack(n?r('roAutoDone',{n}):r('roAutoNone'),n?'auto_awesome':'info')},
  rl_remindAll:async(d,el)=>{const L2=fridays().flatMap(f=>SLOTS().map(n=>slotAt(f,n))).filter(s=>s&&s.status==='requested');if(!L2.length)return;
   const res=await runAll(L2.map(s=>({op:'RlRemindKhutbah',vars:{id:s.id}})),el);if(res.err)snack(r('roPartial',{a:res.n,b:L2.length,e:res.err}),'error');else snack(r('remindedAll',{n:res.n}),'notifications')},
  rl_slotSave:async(d,el)=>{const day=pd(d.day),n=+d.n;const s=slotAt(day,n);const k=val('rl_sk'),tp=val('rl_stp');const kk=kOf(k);
   if(!k)return slotDlg(d.day,n,{k,tp},{k:r('kErr')});
   if(blocked(kk,day)&&!(s&&s.k===k))return slotDlg(d.day,n,{k,tp},{k:r('kBlk',{n:kk.name})});
   const topic=tp||null;
   if(!s)return save('RlRequestKhutbah',{day:d.day,slot:n,khatibId:k,topic},{btn:el,success:r('reqRec',{n:kk.name}),icon:'send'});
   if(k!==s.k||s.status==='declined')return save('RlResendKhutbah',{id:s.id,khatibId:k,topic},{btn:el,success:r('reqRec',{n:kk.name}),icon:'send'});
   return save('RlSaveKhutbahTopic',{id:s.id,topic},{btn:el,success:r('saved')})},
  rl_remind:(d,el)=>{const s=slotAt(pd(d.day),+d.n);save('RlRemindKhutbah',{id:s.id},{btn:el,success:r('remRec'),icon:'notifications',after:()=>slotDlg(d.day,+d.n)})},
  rl_reply:(d,el)=>{const s=slotAt(pd(d.day),+d.n);save('RlSetKhutbahStatus',{id:s.id,status:d.v},{btn:el,success:r(d.v==='accepted'?'accd':'decd',{n:kName(s.k)}),after:d.v==='declined'?()=>slotDlg(d.day,+d.n):null})},
  rl_swap:d=>{const s=slotAt(pd(d.day),+d.n);const o=D().SL.filter(x=>x.id!==s.id&&x.k&&x.status!=='declined'&&x.d>=today());
   openDlg(head(r('swapT'),'arrow_back','rl_slot',{day:d.day,n:d.n}).replace('class="ms ">arrow_back','class="ms flip">arrow_back')+`<div class="dlg-body"><p class="t-body-m muted rl_m0">${r('swapHint')}</p><div class="list">${o.map(x=>listItem({date:x.d,title:kName(x.k),sub:slotName(x.slot)+' · '+(x.topic||r('noTopic')),act:'rl_swapDo',data:{a:s.id,b:x.id}})).join('')||`<div class="empty">${r('noSwap')}</div>`}</div></div>`)},
  rl_swapDo:(d,el)=>save('RlSwapKhutbahs',{idA:d.a,idB:d.b},{btn:el,success:r('swapped'),icon:'swap_horiz'}),
  rl_khatib:d=>{if(!boardL().data)return goTab('jumuah',{jv:'roster'});goTab('jumuah',{jv:'roster',kh:d.id})},
  rl_kAv:(d,el)=>{const k=kOf(d.id);save('RlUpdateKhatib',{id:k.id,name:k.name,email:k.email||null,role:k.role,availability:d.v},{btn:el,success:r('avSaved')})},
  rl_kBlk:(d,el)=>{const v=val('rl_blk');if(!v)return snack(r('blkErr'),'info');const dd=pd(v);const busy=D().SL.find(s=>s.k===d.id&&same(s.d,dd)&&s.status!=='declined');
   save('RlAddBlockout',{khatibId:d.id,day:v},{btn:el,success:r(busy?'blkWarn':'blkAdded',{d:fDay(dd)}),icon:busy?'info':'event_busy'})},
  rl_kUnblk:(d,el)=>save('RlRemoveBlockout',{id:d.v},{btn:el,success:r('unblk')}),
  rl_kAdd:()=>kAddDlg(),
  rl_kEdit:d=>{const k=kOf(d.id);if(k)kAddDlg({n:k.name,e:k.email||'',r:k.role},{},k.id)},
  rl_kSave:(d,el)=>{const f={n:val('rl_kn'),e:val('rl_ke'),r:val('rl_kr'),p:val('rl_kp')};const e={};const p=f.p===''?0:Number(f.p);
   if(!f.n)e.n=r('kNameErr');if(f.e&&!EMAIL.test(f.e))e.e=r('emailErr');if(!d.id&&(!Number.isInteger(p)||p<0||p>200))e.p=r('priorErr');if(e.n||e.e||e.p)return kAddDlg(f,e,d.id);
   st.last.role=f.r;
   if(d.id){const k=kOf(d.id);return save('RlUpdateKhatib',{id:d.id,name:f.n,email:f.e||null,role:f.r,availability:k?k.availability:'ok'},{btn:el,success:r('saved')})}
   save('RlAddKhatib',{name:f.n,email:f.e||null,role:f.r,priorCount:p},{btn:el,success:r('kAdded',{n:f.n}),icon:'person_add'})},
  /* Iqamah */
  rl_iqSetup:()=>{if(!boardL().data)return goTab('iqamah');openWz(iqWizard())},
  rl_iqEdit:d=>{if(!boardL().data)return goTab('iqamah');if(!PRAYERS.some(p=>D().IQ[p])&&!D().CH.length&&!d.k)return openWz(iqWizard());st.iqf=iqDefaults(d.k||'fajr');iqDlg()},
  rl_iqMode:d=>{readIq().mode=d.v;iqDlg()},
  rl_iqAnn:(d,el)=>{st.iqf.ann=!st.iqf.ann;el.classList.toggle('on',st.iqf.ann);el.setAttribute('aria-checked',st.iqf.ann)},
  rl_iqSave:(d,el)=>{const f=readIq(),e={};const eff=pd(f.eff);const cur=D().IQ[f.k];
   if(f.mode==='after'){const n=Number(f.rel);if(!(Number.isInteger(n)&&n>=1&&n<=60))e.t=r('minsErr')}else if(!HM.test(f.to||''))e.t=r('timeErr');
   if(!e.t&&cur&&(f.mode==='after'?cur.minutesAfterAdhan===Number(f.rel):cur.iqamahTime===f.to))e.t=r('sameErr');
   if(!eff||eff<today())e.d=r('dateErr');if(e.t||e.d)return iqDlg(e);
   const vars={prayer:f.k,effectiveOn:f.eff};if(f.mode==='after')vars.minutesAfterAdhan=Number(f.rel);else vars.iqamahTime=f.to;
   save('RlScheduleIqamah',vars,{btn:el,success:r('ivSaved',{p:pl(f.k),d:fDay(eff)}),icon:'schedule',after:res=>{if(f.ann&&res&&res.rlIqamahChange_insert)annDlg(res.rlIqamahChange_insert.id);else closeDlg()}})},
  rl_ann:d=>{if(!boardL().data)return goTab('iqamah');annDlg(d.id)},
  rl_ch:d=>{st.chs[d.v]=st.chs[d.v]?0:1;annDlg(d.id)},
  rl_annSend:(d,el)=>{const ch=Object.keys(st.chs).filter(k=>st.chs[k]);if(!ch.length)return annDlg(d.id,true);save('RlAnnounceIqamah',{id:d.id,channels:ch.join(',')},{btn:el,success:r('annRec'),icon:'campaign'})},
  rl_chDel:(d,el)=>save('RlDeleteIqamahChange',{id:d.id},{btn:el,success:r('removed'),icon:'delete'}),
  /* Services */
  rl_book:()=>openWz(bookWizard(false)),
  rl_intake:()=>{if(!canEdit())return openWz(bookWizard(false));if(!boardL().data)return goTab('services');openWz(bookWizard(true))},
  rl_bwSv:d=>{const w=CUR;if(!w)return;if(w.v.sv!==d.v)Object.assign(w.v,{sv:d.v,day:'',time:''});w.next()},
  rl_bwDay:d=>{const w=CUR;if(!w)return;Object.assign(w.v,{day:d.v,time:''});w.errs={};w.draw()},
  rl_bwTime:d=>{const w=CUR;if(!w)return;w.v.time=d.v;w.errs={};w.draw()},
  rl_rq:d=>{if(!canEdit())return;goTab('services',{rq:d.id,sv:st.sv})},
  rl_rqSt:(d,el)=>{const x=D().RQ.find(z=>z.id===d.id);if(!x)return;
   if(d.v==='completed'&&certable(x))return openWz(certWizard(x));
   if(d.v==='completed')return save('RlCompleteRequest',{id:d.id},{btn:el,success:r('stChanged',{s:r('st_completed')})});
   save('RlSetRequestStatus',{id:d.id,status:d.v},{btn:el,success:d.v==='confirmed'?r('confirmedMsg',{n:x.name}):r('stChanged',{s:r('st_'+d.v)})})},
  rl_noteAdd:async(d,el)=>{const v=val('rl_note');if(!v){snack(r('noteErr'),'info');const n=document.getElementById('rl_note');n&&n.focus();return}
   const res=await save('RlAddRequestNote',{requestId:d.id,body:v},{btn:el,success:r('noteAdded'),icon:'note_add'});if(res){delete st.drafts[d.id];const n=document.getElementById('rl_note');if(n&&document.activeElement!==n)n.value=''}},
  rl_cert:d=>{if(!reqL()||!reqL().data)return goTab('certs');certDlg(d.id)},
  rl_print:()=>{try{window.print()}catch(e){}},
  /* Ramadan & Eid */
  rl_season:()=>{const s=D().season;const y=(today().getFullYear()-578);seasonForm(s?{y:s.hijriYear,s:s.ramadanStartsOn.slice(0,10),e:s.eidOn.slice(0,10)}:{y:String(y),s:'',e:''})},
  rl_seasonSave:(d,el)=>{const f={y:val('rl_sy'),s:val('rl_ss'),e:val('rl_se')},e={};const y=Number(f.y);
   if(!Number.isInteger(y)||y<1440||y>1600)e.y=r('yearErr');if(!pd(f.s))e.s=r('dErr');if(!pd(f.e))e.e=r('dErr');else if(pd(f.s)&&pd(f.e)<=pd(f.s))e.e=r('eidErr');
   if(Object.keys(e).length)return seasonForm(f,e);const s=D().season;const v={hijriYear:y,ramadanStartsOn:f.s,eidOn:f.e};
   save(s?'RlUpdateSeason':'RlAddSeason',s?{id:s.id,...v}:v,{btn:el,success:r('ramSaved'),icon:'dark_mode'})},
  rl_night:d=>nightDlg(+d.n),
  rl_nightSave:async(d,el)=>{const n=+d.n;const x=D().readers[n]||{};const S=D().season;const want={1:val('rl_na'),2:val('rl_nb')};
   const ops=[1,2].filter(p=>(x[p]?x[p].id:'')!==want[p]).map(p=>want[p]?{op:'RlSetReader',vars:{seasonId:S.id,night:n,part:p,readerId:want[p]}}:{op:'RlClearReader',vars:{seasonId:S.id,night:n,part:p}});
   const g=MH.dlgGen();const res=await runAll(ops,el);if(res.err)return snack(res.err,'error');if(MH.dlgIsOpen()&&MH.dlgGen()===g)closeDlg();snack(r('qSaved',{n}))},
  rl_shift:d=>{if(!D().season)return;shiftDlg(d.id)},
  rl_shiftSave:(d,el)=>{const f={time:val('rl_eT'),loc:val('rl_eL'),im:val('rl_eI')},e={};if(!HM.test(f.time))e.t=r('timeErr');else if(D().eid.some(x=>x.id!==d.id&&x.startTime===f.time&&x.location===f.loc))e.t=r('shiftDup');
   if(!f.im)e.i=r('kErr');if(e.t||e.i)return shiftDlg(d.id,f,e);const S=D().season;st.last.loc=f.loc;st.last.eidImam=f.im;
   save(d.id?'RlUpdateEidPrayer':'RlAddEidPrayer',d.id?{id:d.id,startTime:f.time,location:f.loc,imamId:f.im}:{seasonId:S.id,startTime:f.time,location:f.loc,imamId:f.im},{btn:el,success:r('shiftSaved')})},
  rl_shiftDel:(d,el)=>save('RlDeleteEidPrayer',{id:d.id},{btn:el,success:r('shiftRemoved'),icon:'delete'})
 },
 onInput(e){const id=e.target.id||'';
  if(id==='rl_iqt'||id==='rl_iqr'||id==='rl_iqd'){readIq();const p=document.getElementById('rl_prev');if(p)p.innerHTML=prevHTML(st.iqf);return true}
  if(id==='rl_note'){st.drafts[st.cur]=e.target.value;return true}
  return false},
 onChange(e){const id=e.target.id||'';
  if(id==='rl_iqk'){st.iqf=iqDefaults(e.target.value,readIq());iqDlg();return true}
  if(id==='rl_iqd'||id==='rl_iqt'){readIq();const p=document.getElementById('rl_prev');if(p)p.innerHTML=prevHTML(st.iqf);return true}
  if(id.startsWith('rl_iwm_')&&CUR){CUR.read();CUR.draw();return true}
  if(id==='rl_rom'&&CUR){CUR.read();CUR.draw();return true}
  if(id==='rl_rqim'){const x=D().RQ.find(z=>z.id===st.cur);if(x&&e.target.value)save('RlSetRequestImam',{id:x.id,imamId:e.target.value},{success:r('imamChanged')});return true}
  return false}
});
})();
