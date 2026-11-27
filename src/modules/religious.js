/* Religious services: Jumuah khatib rotation, iqamah times, imam service booking (public form), certificates, Ramadan and Eid.
   Data: Firebase SQL Connect (dataconnect/schema/religious.gql, dataconnect/connector/religious.gql). */
(function(){
'use strict';
const {register,t,esc,ms,listItem,closeDlg,head,snack,fDay,fFull,fTime,kv}=MH;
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
Object.assign(EN,EN2);Object.assign(AR,AR2);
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
const EMAIL=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const canEdit=()=>MH.can('religious','edit');
const tf=(id,lb,v,o={})=>`<label class="tf rl_f ${o.err?'err':''}">${o.area?`<textarea id="${id}" maxlength="${o.max||2000}">${esc(v??'')}</textarea>`:`<input id="${id}" type="${o.type||'text'}" value="${esc(v??'')}"${o.auto?' data-autofocus':''}${o.err?' aria-invalid="true"':''}${o.max?` maxlength="${o.max}"`:''}>`}<span class="lbl">${esc(lb)}</span>${o.err||o.help?`<span class="help">${esc(o.err||o.help)}</span>`:''}</label>`;
const sel=(id,lb,opts,v,err)=>`<label class="tf rl_f ${err?'err':''}"><select id="${id}">${opts.map(([x,l,dis])=>`<option value="${esc(x)}"${x===v?' selected':''}${dis?' disabled':''}>${esc(l)}</option>`).join('')}</select><span class="lbl">${esc(lb)}</span>${ms('arrow_drop_down','trail')}${err?`<span class="help">${esc(err)}</span>`:''}</label>`;
const seg=(act,cur,opts,full,extra='')=>`<div class="seg ${full?'full':''}" role="group">${opts.map(([v,l])=>`<button class="st ${cur===v?'on':''}" data-act="${act}" data-v="${v}" ${extra} aria-pressed="${cur===v}">${cur===v?ms('check'):''}${esc(l)}</button>`).join('')}</div>`;
const backHead=(title,act,data)=>head(title,'arrow_back',act,data).replace('class="ms ">arrow_back','class="ms flip">arrow_back');
const errLine=m=>`<div class="rl_err" role="alert">${ms('error')}<span>${esc(m)}</span></div>`;
const foot=b=>`<div class="dlg-foot">${b}</div>`;
const btn=(cls,act,label,data='',ic)=>`<button class="btn ${cls} ${ic?'has-icon':''} st" data-act="${act}" ${data}>${ic?ms(ic):''}${esc(label)}</button>`;
const fixIc=(h,ic)=>h.replace(`class="ms ">${ic}`,`class="ms flip">${ic}`);

/* ---------- data ---------- */
const boardL=()=>MH.loader('religious.board',()=>MH.db.q('RlBoard',{}));
const reqL=()=>canEdit()?MH.loader('religious.req',()=>MH.db.q('RlRequests',{})):null;
const waitL=l=>new Promise(res=>{const tk=()=>l&&l.status==='loading'?setTimeout(tk,60):res();tk()});
async function reload(){MH.invalidate('religious.');await waitL(boardL());await waitL(reqL())}
let MEMO={b:null,q:null,d:null};
function D(){const bl=boardL(),ql=reqL();const b=bl.data,q=ql&&ql.data;
 if(MEMO.b===b&&MEMO.q===q&&MEMO.d)return MEMO.d;
 const T0=today();const d={ready:!!b,K:[],blk:{},SL:[],IQ:{},CH:[],RQ:[],notes:{},season:null,readers:{},eid:[],reqReady:!!q};
 if(b){d.K=b.rlKhatibs||[];for(const x of b.rlBlockouts||[])(d.blk[x.khatib.id]=d.blk[x.khatib.id]||[]).push(x);
  d.SL=(b.rlKhutbahs||[]).map(x=>({...x,d:pd(x.day),k:x.khatib&&x.khatib.id}));
  for(const c of b.rlIqamahChanges||[]){const e=pd(c.effectiveOn);const o={...c,eff:e};if(e<=T0)d.IQ[c.prayer]=o;else d.CH.push(o)}
  d.season=(b.rlSeasons||[])[0]||null;
  for(const x of b.rlTaraweehReaders||[])if(d.season&&x.season.id===d.season.id)(d.readers[x.night]=d.readers[x.night]||{})[x.part]=x.reader;
  d.eid=(b.rlEidPrayers||[]).filter(x=>d.season&&x.season.id===d.season.id)}
 if(q){d.RQ=(q.rlServiceRequests||[]).map(x=>({...x,at:new Date(x.startsAt)}));for(const n of q.rlRequestNotes||[])(d.notes[n.request.id]=d.notes[n.request.id]||[]).push(n)}
 MEMO={b,q,d};return d}
async function save(op,vars,o={}){const res=await MH.mutate(op,vars,{btn:o.btn,success:o.success,icon:o.icon});if(res===null)return null;await reload();MH.render();if(o.after)o.after(res);else closeDlg();return res}

/* ---------- lookups ---------- */
const kOf=id=>D().K.find(k=>k.id===id);
const kName=id=>{const k=kOf(id);return k?k.name:''};
const SV=[{id:'nikah',ic:'favorite',dur:60},{id:'shahada',ic:'auto_awesome',dur:30},{id:'counsel',ic:'forum',dur:45},{id:'consult',ic:'help',dur:30},{id:'visit',ic:'local_hospital',dur:60}];
const svOf=id=>SV.find(s=>s.id===id)||SV[3];
const svName=id=>r('sv_'+id);
const PRAYERS=['fajr','dhuhr','asr','maghrib','isha','jum1','jum2'];
const PIC={fajr:'wb_twilight',dhuhr:'light_mode',asr:'partly_cloudy_day',maghrib:'wb_twilight',isha:'dark_mode',jum1:'groups',jum2:'groups'};
const pl=k=>k==='jum1'?r('j1'):k==='jum2'?r('j2'):t(k);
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
const needSlots=()=>{const out=[];for(const d of fridays())for(const n of[1,2]){const s=slotAt(d,n);if(!s||s.status==='declined')out.push({d,n,s})}return out};
const spoke=k=>{const T0=today();const y=T0.getFullYear();const past=D().SL.filter(s=>s.k===k.id&&s.status==='accepted'&&s.d<=T0&&s.d.getFullYear()===y);return{n:(k.priorCount||0)+past.length,last:past.length?past[past.length-1].d:null}};
const certNo=x=>'RL-'+(x.completedAt||x.startsAt).slice(0,4)+'-'+x.id.slice(0,6).toUpperCase();
const st=MH.state.religious={tab:'jumuah',jv:'sched',sv:'req',sf:'new',rv:'tar',rng:0,bk:null,iqf:null,chs:{disp:1,app:1,mail:0,read:1},drafts:{},cur:null};
MH.onOrgChange(()=>{Object.assign(st,{tab:'jumuah',jv:'sched',sv:'req',sf:'new',rv:'tar',rng:0,bk:null,iqf:null,drafts:{},cur:null});MEMO={b:null,q:null,d:null}});

/* ---------- Jumuah ---------- */
function slotItem(d,n){const s=slotAt(d,n);const status=s?s.status:'open';const time=jt(n);
 const sub=[r('j'+n),time?tm(time):'',s&&s.topic||r('noTopic')].filter(Boolean).join(' · ');const[tone,icon]=STAG[status];
 const data={day:iso(d),n};const act=canEdit()?'rl_slot':'';
 return listItem(s&&s.k?{avatar:kName(s.k),title:kName(s.k),sub,tag:{tone,icon,label:r('s_'+status)},act,data}
  :{icon:'person_add',tone:'md',title:r('needK'),sub,tag:{tone,label:r('s_'+status)},act,data})}
function friCard(d){return `<div class="card outlined rl_fri"><div class="rl_frih"><span class="datebox"><b class="num">${d.getDate()}</b><small>${esc(MH.fMon(d))}</small></span><div><h2 class="t-title-m rl_h">${esc(fFull(d))}</h2><div class="t-body-m muted">${esc(relFri(d))}</div></div></div><div class="list">${[1,2].map(n=>slotItem(d,n)).join('')}</div></div>`}
const addKBtn=()=>canEdit()?btn('filled','rl_kAdd',r('addK'),'','person_add'):'';
function jumView(){const top=`<div class="rl_bar2">${seg('rl_jv',st.jv,[['sched',r('schedule')],['roster',r('roster')]])}</div>`;const d=D();
 if(st.jv==='roster')return top+rosterHTML();
 if(!d.K.length)return top+MH.emptyView('record_voice_over',r('e_kTitle'),r('e_kSub'),addKBtn());
 const F=fridays();const all=F.flatMap(f=>[1,2].map(n=>slotAt(f,n)));
 const a=all.filter(s=>s&&s.status==='accepted').length,c=all.filter(s=>s&&s.status==='requested').length,n=all.filter(s=>!s||s.status==='declined').length;
 return top+`<p class="t-body-m muted">${esc(r('jSum',{a,b:all.length,c,d:n}))}</p><div class="rl_stack">${F.map(friCard).join('')}</div>`}
function rosterHTML(){const K=D().K;if(!K.length)return MH.emptyView('record_voice_over',r('e_kTitle'),r('e_kSub'),addKBtn());
 const S=K.map(k=>spoke(k));const mx=Math.max(...S.map(s=>s.n),1);
 return `<div class="section-h"><div class="t-body-m muted">${r('rosterSub')}</div></div><div class="list">${K.map((k,i)=>`<button class="li st" data-act="rl_khatib" data-id="${k.id}"><span class="avatar">${esc(MH.initials(k.name))}</span><span class="grow"><div class="t-body-l">${esc(k.name)}</div><div class="t-body-m muted">${esc(r('role_'+k.role))} · ${esc(r('spoke',{n:S[i].n}))}</div><div class="bar rl_fq" aria-hidden="true"><i style="width:${Math.round(S[i].n/mx*100)}%"></i></div></span><span class="tag ${AVT[k.availability]||'neutral'}">${esc(r('av_'+k.availability))}</span></button>`).join('')}</div>`}
function slotDlg(day,n,dr,e={}){const d=pd(day);const s=slotAt(d,n);const K=D().K;const cur=dr?dr.k:(s&&s.k||'');const tp=dr?dr.tp:(s&&s.topic||'');
 const opts=[['',r('pickK')],...K.filter(k=>k.active).map(k=>[k.id,k.name+(blocked(k,d)?' ('+r(k.availability==='away'?'away':'blocked')+')':''),blocked(k,d)&&k.id!==cur])];
 const status=s?s.status:'open';const[tone,icon]=STAG[status];const assigned=status==='accepted'||status==='requested';const data=`data-day="${day}" data-n="${n}"`;
 const meta=[s&&s.requestedAt?r('sentOn',{d:fDay(new Date(s.requestedAt))}):'',s&&s.remindedAt?r('remOn',{d:fDay(new Date(s.remindedAt))}):''].filter(Boolean).join(' · ');
 openDlg(head(esc(r('j'+n)+' · '+fDay(d)))+`<div class="dlg-body"><div class="rl_meta"><span class="tag ${tone}">${ms(icon)}${esc(r('s_'+status))}</span><span class="t-body-s muted">${esc([tm(jt(n)),meta].filter(Boolean).join(' · '))}</span></div>
 <div class="form">${sel('rl_sk',r('khatib'),opts,cur,e.k)}${tf('rl_stp',r('topic'),tp,{help:r('topicHelp'),max:200})}</div>
 ${status==='requested'?`<div class="card outlined rl_reply"><div class="t-body-m muted">${r('replyNote')}</div><div class="btn-row">${btn('outlined','rl_reply',r('markAcc'),data+' data-v="accepted"','check')}${btn('outlined','rl_reply',r('markDec'),data+' data-v="declined"','close')}</div></div>`:''}</div>`
 +foot(`${s&&s.k&&status!=='declined'?btn('text','rl_swap',r('swap'),data,'swap_horiz'):''}${status==='requested'?btn('tonal','rl_remind',r('remind'),data,'notifications'):''}${fixIc(btn('filled','rl_slotSave',assigned?r('save'):r('sendReq'),data,assigned?'':'send'),'send')}`))}
function khatibDlg(id,e){const k=kOf(id);if(!k)return;const ed=canEdit();const sp=spoke(k);const T0=today();
 const up=D().SL.filter(s=>s.k===id&&s.status!=='declined'&&s.d>=T0);const blk=(D().blk[id]||[]).filter(b=>pd(b.day)>=T0);
 const free=fridays().filter(d=>!blk.some(b=>b.day.slice(0,10)===iso(d)));
 openDlg(head(esc(k.name))+`<div class="dlg-body"><div class="rl_meta"><span class="avatar">${esc(MH.initials(k.name))}</span><div><div class="t-title-m">${esc(k.name)}</div><div class="t-body-m muted">${esc(r('role_'+k.role))}</div></div></div>
 ${k.email?kv('mail',r('email'),esc(k.email)):''}${kv('bar_chart',r('freq'),esc(r('spoke',{n:sp.n})+' · '+(sp.last?r('last',{d:fDay(sp.last)}):r('never'))))}
 <h2 class="t-title-s rl_h rl_lbl">${r('avail')}</h2>${ed?seg('rl_kAv',k.availability,['ok','limited','away'].map(a=>[a,r('av_'+a)]),true,`data-id="${id}"`):`<span class="tag ${AVT[k.availability]}">${esc(r('av_'+k.availability))}</span>`}
 <h2 class="t-title-s rl_h rl_lbl">${r('blockouts')}</h2><div class="rl_chips">${blk.length?blk.map(b=>ed?`<button class="chip on st" data-act="rl_kUnblk" data-id="${id}" data-v="${b.id}" aria-label="${esc(r('remove')+' '+fDay(pd(b.day)))}">${ms('event_busy')}${esc(fDay(pd(b.day)))}${ms('close')}</button>`:`<span class="chip on">${esc(fDay(pd(b.day)))}</span>`).join(''):`<span class="t-body-m muted">${r('noBlk')}</span>`}</div>
 ${ed?`<div class="rl_addrow">${sel('rl_blk',r('friday'),free.map(d=>[iso(d),fDay(d)]),free[0]?iso(free[0]):'',e)}${btn('tonal','rl_kBlk',r('addBlk'),`data-id="${id}"`)}</div>`:''}
 <h2 class="t-title-s rl_h rl_lbl">${r('upcomingK')}</h2><div class="list">${up.map(s=>listItem({date:s.d,title:s.topic||r('noTopic'),sub:r('j'+s.slot)+' · '+r('s_'+s.status)})).join('')||`<div class="empty">${r('none')}</div>`}</div></div>`
 +foot(btn('filled','closeDlg',r('done'))))}
function kAddDlg(f={},e={}){openDlg(head(r('addK'))+`<div class="dlg-body"><div class="form">${tf('rl_kn',r('kName'),f.n,{err:e.n,auto:1,max:120})}${tf('rl_ke',r('email'),f.e,{type:'email',err:e.e,max:200})}${sel('rl_kr',r('role'),['guest','res','asst','youth','qari'].map(x=>[x,r('role_'+x)]),f.r||'guest')}${tf('rl_kp',r('prior'),f.p??'0',{type:'number',err:e.p})}</div></div>`+foot(btn('text','closeDlg',r('cancel'))+btn('filled','rl_kSave',r('save'))))}

/* ---------- Iqamah ---------- */
function syncCard(){return `<div class="rl_sync"><span class="lead sq">${ms('cast')}</span><div class="grow"><h2 class="t-title-m rl_h">${r('syncOff')}</h2><div class="t-body-m">${r('syncOffSub')}</div></div></div>`}
function iqView(){const d=D();const any=PRAYERS.some(p=>d.IQ[p]);const ed=canEdit();
 if(!any&&!d.CH.length)return syncCard()+`<div class="section">${MH.emptyView('schedule',r('e_iqTitle'),r('e_iqSub'),ed?btn('filled','rl_iqEdit',r('setIq'),'','edit'):'')}</div>`;
 const rows=PRAYERS.map(p=>{const c=d.IQ[p];const n=d.CH.filter(x=>x.prayer===p).sort((a,b)=>a.eff-b.eff)[0];
  const inner=`<span class="lead pri">${ms(PIC[p])}</span><span class="grow"><div class="t-body-l">${esc(pl(p))}</div>${c&&c.minutesAfterAdhan?`<div class="t-body-m muted">${esc(r('iqAfter',{n:c.minutesAfterAdhan}))}</div>`:''}${n?`<span class="tag info rl_chg">${ms('update')}${esc(iqText(n)+' · '+r('from',{d:fDay(n.eff)}))}</span>`:''}</span><span class="rl_iqt num">${esc(c&&c.iqamahTime?tm(c.iqamahTime):c?'':r('notSet'))}</span>`;
  return ed?`<button class="li st" data-act="rl_iqEdit" data-k="${p}">${inner}</button>`:`<div class="li">${inner}</div>`}).join('');
 const sch=[...d.CH].sort((a,b)=>a.eff-b.eff);
 return syncCard()+`<div class="section"><div class="section-h"><h2 class="t-title-m rl_h">${r('tIq')}</h2></div><div class="list">${rows}</div></div>
 <div class="section"><div class="section-h"><h2 class="t-title-m rl_h">${r('scheduled')}</h2></div><div class="list">${sch.map(c=>{const cur=d.IQ[c.prayer];
  return `<div class="li"><span class="lead ter">${ms('update')}</span><span class="grow"><div class="t-body-l">${esc(pl(c.prayer))}: <span class="num">${esc((cur?iqText(cur)+' → ':'')+iqText(c))}</span></div><div class="t-body-m muted">${esc(fFull(c.eff))}</div></span><span class="rl_acts">${c.announcedAt?`<span class="tag ok">${ms('campaign')}${r('announced')}</span>`:ed?btn('tonal','rl_ann',r('announce'),`data-id="${c.id}"`):''}${ed?`<button class="icon-btn st" data-act="rl_chDel" data-id="${c.id}" aria-label="${esc(r('remove'))}">${ms('delete')}</button>`:''}</span></div>`}).join('')||`<div class="empty">${r('noChanges')}</div>`}</div></div>`}
function newTime(f){return f.mode==='after'?null:f.to}
function prevHTML(f){const d=D();const eff=pd(f.eff);const nt=f.mode==='after'?r('iqAfter',{n:f.rel||'…'}):tm(f.to);
 const cells=PRAYERS.filter(x=>x!=='jum2').map(p=>{const ch=p===f.k;const cur=iqText(d.IQ[p])||'—';return `<div class="rl_dcell ${ch?'on':''}"><div class="rl_dn">${esc(pl(p))}</div>${ch&&d.IQ[p]?`<s class="num">${esc(cur)}</s>`:''}<b class="num">${esc(ch?nt:cur)}</b></div>`}).join('');
 return `<div class="rl_disp" aria-label="${esc(r('preview'))}"><div class="rl_dh"><span>${esc((MH.org&&MH.org.name)||'')}</span><span>Salah OS</span></div><div class="rl_dgrid">${cells}</div><div class="rl_tick">${ms('campaign','sm')}<span>${esc(eff&&(f.to||f.mode==='after')?r('annMsg',{d:fDay(eff),p:pl(f.k),t:nt}):'…')}</span></div></div>`}
function iqDefaults(k,keep){const c=D().IQ[k];return{k,mode:c&&c.minutesAfterAdhan?'after':(k==='maghrib'&&!c?'after':'fixed'),to:c&&c.iqamahTime||'',rel:c&&c.minutesAfterAdhan||5,eff:keep?keep.eff:iso(addD(today(),1)),ann:keep?keep.ann:true}}
function readIq(){const f=st.iqf;if(document.getElementById('rl_iqt'))f.to=val('rl_iqt');if(document.getElementById('rl_iqr'))f.rel=val('rl_iqr');if(document.getElementById('rl_iqd'))f.eff=val('rl_iqd');return f}
function iqDlg(e={}){const f=st.iqf;const canRel=!f.k.startsWith('jum');if(!canRel)f.mode='fixed';
 openDlg(head(r('changeIq'))+`<div class="dlg-body"><div class="form">${sel('rl_iqk',r('prayer'),PRAYERS.map(x=>[x,pl(x)+(D().IQ[x]?' · '+iqText(D().IQ[x]):'')]),f.k)}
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

/* ---------- Services ---------- */
const HRS=d=>{const w=d.getDay();return w===5?[]:(w===0||w===6)?[['10:00','14:00']]:[['10:00','12:30'],['15:30','17:00']]};
function slotsFor(day,dur){const out=[];if(day<=today())return out;const RQ=D().RQ;
 for(const[a,b]of HRS(day))for(let x=toM(a);x+dur<=toM(b);x+=30){const s=at(day,fromM(x)),e=new Date(s.getTime()+dur*6e4);
  if(!RQ.some(q=>(q.status==='new'||q.status==='confirmed')&&q.at<e&&s<new Date(q.at.getTime()+q.durationMin*6e4)))out.push(fromM(x))}
 return out}
const pubCard=()=>`<div class="promo rl_pub"><div class="ic">${ms('event_available')}</div><div class="txt"><h2 class="t-title-m rl_h">${r('pubT')}</h2><div class="t-body-m">${r('pubSub')}</div></div><div class="btn-row">${btn('filled','rl_book',r('openForm'))}</div></div>`;
function reqGate(){if(!canEdit())return MH.emptyView('lock',r('needEdit'),'');const l=reqL();if(!l.data&&l.status==='loading')return MH.loadingView();if(l.status==='error'&&!l.data)return MH.errorView(l.error,'rl_retry');return ''}
function svView(){const g=reqGate();if(g)return pubCard()+g;const RQ=D().RQ;const cnt=n=>RQ.filter(x=>n==='all'||x.status===n).length;
 if(!RQ.length)return pubCard()+MH.emptyView('event_available',r('e_rqTitle'),r('e_rqSub'));
 let body;
 if(st.sv==='agenda'){const T0=today();const days=[...Array(14)].map((_,i)=>addD(T0,i));
  body=days.map(day=>{const items=[...RQ.filter(x=>x.status==='confirmed'&&same(x.at,day)).map(x=>({at:x.at,h:listItem({icon:svOf(x.service).ic,tone:'pri',title:svName(x.service)+' · '+qName(x),sub:fTime(x.at)+' – '+fTime(new Date(x.at.getTime()+x.durationMin*6e4))+(x.imam?' · '+x.imam.name:''),act:'rl_rq',data:{id:x.id}})})),
   ...D().SL.filter(s=>same(s.d,day)&&s.status==='accepted'&&kOf(s.k)&&['res','asst'].includes(kOf(s.k).role)).map(s=>({at:at(s.d,jt(s.slot)||'12:00'),h:listItem({icon:'record_voice_over',tone:'ter',title:r('j'+s.slot)+' · '+(s.topic||r('noTopic')),sub:[tm(jt(s.slot)),kName(s.k)].filter(Boolean).join(' · '),act:'rl_slot',data:{day:iso(s.d),n:s.slot}})}))].sort((a,b)=>a.at-b.at);
   return items.length?`<h2 class="t-title-s rl_h rl_dayh">${esc(fFull(day))}</h2><div class="list">${items.map(i=>i.h).join('')}</div>`:''}).join('')||`<div class="empty">${r('noAgenda')}</div>`}
 else{const list=RQ.filter(x=>st.sf==='all'||x.status===st.sf).sort((a,b)=>st.sf==='completed'||st.sf==='all'?b.at-a.at:a.at-b.at);
  body=`<div class="chips rl_chipbar">${['new','confirmed','completed','all'].map(k=>`<button class="chip st ${st.sf===k?'on':''}" data-act="rl_sf" data-v="${k}" aria-pressed="${st.sf===k}">${st.sf===k?ms('check'):''}${esc(k==='all'?r('all'):r('st_'+k))} <span class="num">${cnt(k)}</span></button>`).join('')}</div>
  <div class="list">${list.map(x=>listItem({icon:svOf(x.service).ic,tone:x.status==='new'?'md':x.status==='confirmed'?'pri':'lo',title:qName(x),sub:svName(x.service)+' · '+fDay(x.at)+' · '+fTime(x.at),tag:{tone:RTAG[x.status],label:r('st_'+x.status)},act:'rl_rq',data:{id:x.id}})).join('')||`<div class="empty">${r('noReq')}</div>`}</div>`}
 return pubCard()+`<div class="rl_bar2">${seg('rl_svv',st.sv,[['req',r('requests')],['agenda',r('agenda')]])}</div>`+body}
const imams=()=>{const K=D().K.filter(k=>k.active);const i=K.filter(k=>k.role==='res'||k.role==='asst');return i.length?i:K};
function rqDlg(id,e){const x=D().RQ.find(z=>z.id===id);if(!x)return closeDlg();const s=svOf(x.service);const end=new Date(x.at.getTime()+x.durationMin*6e4);
 const certable=x.service==='nikah'||x.service==='shahada';
 let det='';if(x.service==='nikah'&&x.groomName)det+=kv('favorite',r('couple'),esc(x.groomName)+'<br>'+esc(x.brideName));
 if(x.status==='completed'&&certable){if(x.waliName)det+=kv('shield_person',r('wali'),esc(x.waliName));if(x.mahr)det+=kv('redeem',r('mahr'),esc(x.mahr));if(x.muslimName)det+=kv('badge',r('cMname'),esc(x.muslimName));if(x.witness1)det+=kv('groups',r('cWit'),esc(x.witness1)+'<br>'+esc(x.witness2||''))}
 const F={new:btn('text','rl_rqSt',r('decline'),`data-id="${id}" data-v="cancelled"`)+btn('filled','rl_rqSt',r('confirm'),`data-id="${id}" data-v="confirmed"`,'check'),
  confirmed:btn('text','rl_rqSt',r('cancelAp'),`data-id="${id}" data-v="cancelled"`)+btn('filled','rl_rqSt',r('complete'),`data-id="${id}" data-v="completed"`,'task_alt'),
  completed:certable?btn('filled','rl_cert',r('viewCert'),`data-id="${id}"`,'workspace_premium'):btn('filled','closeDlg',r('done')),
  cancelled:btn('text','rl_rqSt',r('reopen'),`data-id="${id}" data-v="new"`)+btn('filled','closeDlg',r('done'))}[x.status]||btn('filled','closeDlg',r('done'));
 st.cur=id;const im=imams();const notes=D().notes[id]||[];
 openDlg(head(esc(svName(x.service)))+`<div class="dlg-body"><div class="rl_meta"><span class="lead sq pri">${ms(s.ic)}</span><div><div class="t-title-m">${esc(qName(x))}</div><span class="tag ${RTAG[x.status]}">${esc(r('st_'+x.status))}</span></div></div>
 ${kv('event',r('when'),esc(fFull(x.at))+'<br>'+esc(fTime(x.at)+' – '+fTime(end)))}${kv('person',r('contact'),esc(x.name)+'<br>'+esc(x.email)+(x.phone?'<br>'+esc(x.phone):''))}${det}${x.message?kv('chat',r('reqMsg'),esc(x.message)):''}
 ${im.length?`<div class="form rl_mt">${sel('rl_rqim',r('imam'),[...(x.imam?[]:[['',r('noImam')]]),...im.map(k=>[k.id,k.name])],x.imam?x.imam.id:'')}</div>`:''}
 <h2 class="t-title-s rl_h rl_lbl">${r('notes')}</h2>${notes.map(n=>`<div class="rl_note"><div class="t-body-m">${esc(n.body)}</div><div class="t-body-s muted">${esc(fDay(new Date(n.createdAt)))}</div></div>`).join('')||`<div class="t-body-m muted">${r('noNotes')}</div>`}
 <div class="rl_noteform">${tf('rl_note',r('addNote'),st.drafts[id]||'',{area:1,max:4000,err:e?r('noteErr'):''})}<div>${btn('tonal','rl_noteAdd',r('addNote'),`data-id="${id}"`,'note_add')}</div></div></div>`+foot(F))}
function recDlg(id,f,e={}){const x=D().RQ.find(z=>z.id===id);const nik=x.service==='nikah';f=f||{};
 openDlg(backHead(r(nik?'recT':'recTS'),'rl_rq',{id})+`<div class="dlg-body"><p class="t-body-m muted rl_m0">${esc(qName(x))} · ${esc(fFull(x.at))}</p><div class="form">
 ${nik?tf('rl_rwali',r('wali'),f.wali,{err:e.wali,auto:1,max:120})+tf('rl_rmahr',r('mahr'),f.mahr,{err:e.mahr,max:200}):tf('rl_rmname',r('mname'),f.mname,{auto:1,max:120})}
 <div class="row2">${tf('rl_rw1',r('w1'),f.w1,{err:e.w1,max:120})}${tf('rl_rw2',r('w2'),f.w2,{err:e.w2,max:120})}</div></div></div>`
 +foot(btn('text','rl_rq',r('cancel'),`data-id="${id}"`)+btn('filled','rl_recSave',r('recSave'),`data-id="${id}"`,'workspace_premium')))}
function certHTML(x){const nik=x.service==='nikah';const ttl=nik?'cNikah':'cShahada';const no=certNo(x);const wit=[x.witness1,x.witness2].filter(Boolean).join(r('amp'));const off=x.imam?x.imam.name:'—';
 const kvs=nik?[[r('mahr'),x.mahr||'—'],[r('wali'),x.waliName||'—'],[r('cWit'),wit||'—'],[r('cOff'),off]]:[[r('cMname'),x.muslimName||'—'],[r('cWit'),wit||'—'],[r('cOff'),off],[r('cNo'),no]];
 const org=MH.org||{};const place=MH.lang==='ar'&&org.nameAr?org.nameAr:org.name||'';
 return `<div class="rl_cert" id="rl_cert"><div class="rl_cin"><span class="rl_clogo">${ms('mosque')}</span><div class="t-label-l">${esc(place)}</div><div class="rl_ct">${esc(r(ttl))}</div><div class="t-body-s muted">${esc(other(ttl))}</div>
 <div class="t-body-m">${esc(r('cCertify'))}</div><div class="rl_cn">${nik?esc(x.groomName||'')+'<span class="rl_camp">'+esc(r('amp'))+'</span>'+esc(x.brideName||''):esc(x.name)}</div>
 <div class="t-body-m">${esc(r(nik?'cMarried':'cShah'))} <b>${esc(fFull(x.at))}</b> · ${esc(place)}.</div>
 <div class="rl_ckv">${kvs.map(([k,v])=>`<div><div class="t-label-m muted">${esc(k)}</div><div class="t-body-m">${esc(v)}</div></div>`).join('')}</div>
 <div class="rl_sig">${[r('cOff'),r('w1'),r('w2')].map(s=>`<div>${esc(s)}</div>`).join('')}</div>
 <div class="rl_cfoot"><span class="t-body-s muted num">${esc(r('cNo'))} ${esc(no)}</span>${MH.qr(no,56)}</div></div></div>
 <p class="t-body-s muted rl_csm">${esc(r('cSample'))}</p>`}
function certDlg(id){const x=D().RQ.find(z=>z.id===id);if(!x)return closeDlg();openDlg(head(esc(r(x.service==='nikah'?'cNikah':'cShahada')))+`<div class="dlg-body">${certHTML(x)}</div>`+foot(btn('text','closeDlg',r('done'))+btn('filled','rl_print',r('print'),'','print')))}
function certView(){const g=reqGate();if(g)return g;const L2=D().RQ.filter(x=>x.status==='completed'&&(x.service==='nikah'||x.service==='shahada')).sort((a,b)=>b.at-a.at);
 if(!L2.length)return MH.emptyView('workspace_premium',r('noCerts'),r('certsSub'));
 return `<p class="t-body-m muted">${r('certsSub')}</p><div class="list">${L2.map(x=>listItem({icon:'workspace_premium',tone:'ter',title:qName(x),sub:r(x.service==='nikah'?'cNikah':'cShahada')+' · '+fDay(x.at)+' · '+certNo(x),act:'rl_cert',data:{id:x.id}})).join('')}</div>`}

/* booking (public form, Calendly-style) */
function bookDlg(e={}){const b=st.bk;const hd=b.step===1||b.step===4?head(r('bookT')):backHead(r('bookT'),'rl_bkBack');
 const prog=b.step<4?`<div class="rl_prog"><span class="t-label-m muted">${r('stepN',{a:b.step,b:3})}</span><div class="bar"><i style="width:${Math.round(b.step/3*100)}%"></i></div></div>`:'';
 let body='',ft='';const s=b.sv&&svOf(b.sv);const T0=today();
 if(b.step===1){body=`<p class="t-body-m muted rl_m0">${r('publicNote')}</p><h2 class="t-title-m rl_h rl_lbl">${r('pickSv')}</h2><div class="list">${SV.map(x=>`<button class="li st" data-act="rl_bkSv" data-v="${x.id}"><span class="lead sq pri">${ms(x.ic)}</span><span class="grow"><div class="t-body-l">${esc(svName(x.id))}</div><div class="t-body-m muted">${esc(r('sd_'+x.id))}</div></span><span class="tag neutral">${esc(r('min',{n:x.dur}))}</span></button>`).join('')}</div>`;ft=btn('text','closeDlg',r('cancel'))}
 else if(b.step===2){const start=addD(T0,-T0.getDay()),last=addD(T0,14);const days=[...Array(21)].map((_,i)=>addD(start,i));
  const dow=days.slice(0,7).map(d=>`<span class="rl_dow">${esc(new Intl.DateTimeFormat(MH.lang==='ar'?'ar-u-nu-latn':'en-US',{weekday:'narrow'}).format(d))}</span>`).join('');
  if(!b.day){const f=days.find(d=>d>T0&&d<=last&&slotsFor(d,s.dur).length);b.day=f?iso(f):null}
  const cells=days.map(d=>{const ok=d>T0&&d<=last&&slotsFor(d,s.dur).length>0;const on=b.day===iso(d);return `<button class="rl_day ${ok?'av':''} ${on?'on':''} st" ${ok?`data-act="rl_bkDay" data-v="${iso(d)}"`:'disabled'} aria-label="${esc(fFull(d))}" aria-pressed="${on}">${d.getDate()}</button>`}).join('');
  const sl=b.day?slotsFor(pd(b.day),s.dur):[];
  body=`<div class="rl_pick">${ms(s.ic)}<b>${esc(svName(s.id))}</b><span class="muted">${esc(r('min',{n:s.dur}))}</span></div><h2 class="t-title-m rl_h rl_lbl">${r('pickDay')}</h2><div class="rl_days">${dow}${cells}</div>
  <h2 class="t-title-m rl_h rl_lbl">${r('pickTime')}</h2>${b.day?`<div class="t-body-m muted rl_m0">${esc(fFull(pd(b.day)))}</div>`:''}<div class="rl_slots">${sl.map(x=>`<button class="rl_slot st ${b.time===x?'on':''}" data-act="rl_bkTime" data-v="${x}" aria-pressed="${b.time===x}">${esc(tm(x))}</button>`).join('')||`<div class="t-body-m muted">${r('noSlots')}</div>`}</div>${e.time?errLine(r('slotErr')):''}`;
  ft=fixIc(btn('filled','rl_bkNext',r('next'),'','arrow_forward'),'arrow_forward')}
 else if(b.step===3){const f=b.f;body=`<div class="rl_pick">${ms(s.ic)}<b>${esc(svName(s.id))}</b><span class="muted">${esc(fDay(pd(b.day))+' · '+tm(b.time))}</span></div><h2 class="t-title-m rl_h rl_lbl">${r('details')}</h2><div class="form">
  ${b.sv==='nikah'?`<div class="row2">${tf('rl_bg',r('groom'),f.g,{err:e.g,max:120})}${tf('rl_bb',r('bride'),f.b,{err:e.b,max:120})}</div>`:''}
  ${tf('rl_bn',r('yName'),f.n,{err:e.n,auto:1,max:120})}${tf('rl_be',r('email'),f.e,{type:'email',err:e.e,max:200})}${tf('rl_bp',r('phone'),f.p,{type:'tel',max:40})}${tf('rl_bm',r('note'),f.m,{area:1,max:2000})}</div>`;
  ft=btn('filled','rl_bkSubmit',r('submit'),'','check')}
 else{body=`<div class="success-ic">${ms('check')}</div><div class="t-title-l rl_center">${r('gotIt')}</div><p class="t-body-m muted rl_center">${r('gotSub')}</p><div class="card">${kv(s.ic,svName(s.id),esc(b.who))}${kv('event',r('when'),esc(fFull(pd(b.day)))+'<br>'+esc(tm(b.time)))}${kv('mail',r('email'),esc(b.f.e))}</div>`;
  ft=btn('filled','closeDlg',r('done'))}
 openDlg(hd+`<div class="dlg-body">${prog}${body}</div>`+foot(ft))}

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
function shiftDlg(id,f,e={}){const x=D().eid.find(z=>z.id===id);const K=D().K.filter(k=>k.active&&k.availability!=='away');f=f||(x?{time:x.startTime,loc:x.location,im:x.imam.id}:{time:'',loc:'main',im:(K[0]||{}).id});
 openDlg(head(r(x?'editShift':'addShift'))+`<div class="dlg-body"><div class="form">${tf('rl_eT',r('time'),f.time,{type:'time',err:e.t,auto:1})}${sel('rl_eL',r('loc'),['main','gym','tent'].map(l=>[l,r('loc_'+l)]),f.loc)}${sel('rl_eI',r('imam'),K.map(k=>[k.id,k.name]),f.im,e.i)}</div></div>`
 +foot((x?btn('text','rl_shiftDel',r('remove'),`data-id="${id}"`):'')+btn('text','closeDlg',r('cancel'))+btn('filled','rl_shiftSave',r('save'),x?`data-id="${id}"`:'')))}

/* ---------- page ---------- */
const TABS=[['jumuah','tJum'],['iqamah','tIq'],['services','tSv'],['certs','tCert'],['ramadan','tRam']];
function mainAct(){if(!canEdit())return st.tab==='services'?{icon:'event_available',label:r('openForm'),act:'rl_book'}:null;const d=D();switch(st.tab){
 case 'jumuah':return st.jv==='roster'||!d.K.length?{icon:'person_add',label:r('addK'),act:'rl_kAdd'}:{icon:'person_add',label:r('fabAssign'),act:'rl_nextOpen'};
 case 'iqamah':return{icon:'edit',label:r('changeIq'),act:'rl_iqEdit'};
 case 'services':return{icon:'event_available',label:r('openForm'),act:'rl_book'};
 case 'ramadan':return !d.season?{icon:'add',label:r('setupRam'),act:'rl_season'}:st.rv==='eid'&&d.K.length?{icon:'add',label:r('addShift'),act:'rl_shift'}:null;
 default:return null}}
function goTab(tab,extra){Object.assign(st,{tab},extra||{});if(MH.view!=='religious')MH.go('religious');else MH.render()}
const busyWrap=fn=>async(d,el)=>{if(el&&el.disabled)return;return fn(d,el)};

const CSS=`.rl_h{margin:0}.rl_root,.rl_d{font-variant-numeric:tabular-nums}.rl_root .li,.rl_d .li{min-height:48px}.rl_day:disabled{opacity:1;color:color-mix(in srgb,var(--on-surface) 38%,transparent)}.rl_day:disabled::after{display:none}.rl_bar2{margin:4px 0 12px}.rl_stack{display:grid;gap:12px}.rl_fri{display:grid;gap:12px;padding:12px}.rl_frih{display:flex;gap:12px;align-items:center;min-width:0}.rl_frih>div{min-width:0}.rl_fq{margin-top:6px;max-width:160px}.rl_meta{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:4px 0 16px}.rl_lbl{margin:20px 0 8px}.rl_lbl0{margin:0 0 8px}.rl_mt{margin-top:16px}.rl_mt8{margin-top:8px}.rl_m0{margin:0 0 8px}.rl_center{text-align:center;margin:0 0 12px}.rl_reply{margin-top:16px;display:grid;gap:10px}.rl_chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}.rl_addrow{display:flex;gap:8px;align-items:center;margin-top:16px}.rl_addrow .tf{flex:1;min-width:0}.rl_err{display:flex;align-items:center;gap:8px;color:var(--error);margin-top:12px;font-weight:600}.rl_f.err select,.rl_f.err textarea{border:2px solid var(--error)}.rl_sync{display:flex;gap:16px;align-items:center;flex-wrap:wrap;border-radius:12px;background:var(--tertiary-container);color:var(--on-tertiary-container);padding:16px}.rl_sync .lead{background:var(--surface-lowest);color:var(--tertiary)}.rl_sync .grow{flex:1;min-width:200px}.rl_sync .btn.outlined{border-color:currentColor;color:inherit}.rl_iqt{font-size:18px;line-height:24px;font-weight:700;white-space:nowrap}.rl_chg{margin-top:4px;white-space:normal;height:auto;min-height:24px}.rl_acts{display:flex;align-items:center;gap:4px;flex:none}.rl_disp{border-radius:12px;background:var(--inverse-surface);color:var(--inverse-on-surface);padding:12px;display:grid;gap:10px}.rl_dh{display:flex;justify-content:space-between;font-size:12px;font-weight:600;opacity:.8}.rl_dgrid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.rl_dcell{border-radius:10px;padding:6px 4px;text-align:center;background:color-mix(in srgb,var(--inverse-on-surface) 10%,transparent);display:grid}.rl_dcell.on{background:var(--inverse-primary);color:var(--inverse-surface)}.rl_dn{font-size:11px;font-weight:600;opacity:.85;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rl_dcell s{font-size:11px}.rl_dcell b{font-size:15px}.rl_tick{display:flex;gap:6px;align-items:center;font-size:12px;border-top:1px solid color-mix(in srgb,var(--inverse-on-surface) 25%,transparent);padding-top:8px}.rl_msg{margin-bottom:4px}.rl_pub{margin-bottom:16px;border-radius:12px}.rl_pub .btn-row{flex-wrap:wrap}.rl_pub .rl_link{color:var(--on-tertiary-container)}.rl_chipbar{margin-bottom:12px}.rl_dayh{margin:16px 4px 8px}.rl_note{border-radius:12px;background:var(--surface-c);padding:10px 12px;margin-bottom:8px}.rl_noteform{display:grid;gap:8px;margin-top:12px}.rl_noteform textarea{height:80px}.rl_prog{display:grid;gap:6px;margin-bottom:12px}.rl_pick{display:flex;align-items:center;gap:8px;flex-wrap:wrap;border-radius:12px;background:var(--surface-c);padding:10px 12px}.rl_pick .ms{color:var(--primary)}.rl_days{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:2px 0;justify-items:center}.rl_dow{font-size:11px;font-weight:600;color:var(--on-surface-variant)}.rl_day{width:100%;max-width:48px;height:48px;border-radius:50%;border:0;background:none;font-size:14px;font-weight:600;color:var(--on-surface-variant);font-family:inherit}.rl_day:disabled{cursor:default;font-weight:400}.rl_day.av{background:var(--primary-container);color:var(--on-primary-container);font-weight:700}.rl_day.on{background:var(--primary);color:var(--on-primary)}.rl_slots{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px;margin-top:8px}.rl_slot{height:48px;border-radius:8px;border:1px solid var(--outline);background:none;color:var(--primary);font-weight:700;font-size:14px;font-family:inherit}.rl_slot.on{background:var(--primary);color:var(--on-primary);border-color:var(--primary)}.rl_hcard{display:flex;gap:16px;align-items:flex-start;flex-wrap:wrap;margin-bottom:12px}.rl_hcard .grow{flex:1;min-width:180px}.rl_cert{background:var(--surface-lowest);color:var(--on-surface);border-radius:8px;padding:8px;border:1px solid var(--outline-variant)}.rl_cin{border:2px solid var(--primary);outline:1px solid var(--primary);outline-offset:-7px;border-radius:4px;padding:28px 20px 20px;text-align:center;display:grid;gap:8px;justify-items:center;background-image:var(--pattern);background-size:56px 56px}.rl_clogo{width:48px;height:48px;border-radius:14px;background:var(--primary);color:var(--on-primary);display:grid;place-items:center}.rl_ct{font-size:22px;line-height:28px;font-weight:700;color:var(--primary)}.rl_cn{font-size:20px;line-height:28px;font-weight:700;margin:4px 0}.rl_camp{color:var(--on-surface-variant);font-weight:500}.rl_ckv{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 16px;text-align:start;width:100%;margin-top:8px}.rl_sig{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;width:100%;margin-top:28px}.rl_sig div{border-top:1px solid var(--outline);padding-top:4px;font-size:11px;color:var(--on-surface-variant)}.rl_cfoot{display:flex;justify-content:space-between;align-items:center;width:100%;margin-top:8px}.rl_cfoot .qr{padding:4px;border-radius:6px}.rl_csm{margin:8px 0 0}@media(max-width:599px){.rl_fri{padding:8px}.rl_fri .li{padding-inline:12px;gap:12px}.rl_cin{padding:24px 12px 16px}.rl_ckv{grid-template-columns:minmax(0,1fr)}}@media print{body *{visibility:hidden!important}#rl_cert,#rl_cert *{visibility:visible!important}#rl_cert{position:fixed;inset:0;border:0}}`;

register({
 key:'religious',icon:'menu_book',core:true,order:40,seed:'RlSeedDemo',
 i18n:{en:{mod_religious:'Religious services',mod_religious_d:'Jumuah khatibs, iqamah times, imam services and certificates',...pre(EN)},
       ar:{mod_religious:'الشؤون الدينية',mod_religious_d:'خطباء الجمعة وأوقات الإقامة وخدمات الإمام والشهادات',...pre(AR)}},
 css:CSS,
 view(){const bl=boardL();reqL();
  const headH=extra=>MH.deptHead(esc(t('mod_religious')),'go','departments',extra);
  if(!bl.data){if(bl.status==='error')return `<div class="rl_root">${headH('')}${MH.errorView(bl.error,'rl_retry')}</div>`;return `<div class="rl_root">${headH('')}${MH.loadingView()}</div>`}
  const d=D();const nNew=d.RQ.filter(x=>x.status==='new').length;const m=mainAct();
  const extra=m&&st.tab!=='services'?`<button class="btn filled has-icon desk-only st" data-act="${m.act}">${ms(m.icon)}${esc(m.label)}</button>`:'';
  const tabs=`<div class="tabs" role="tablist">${TABS.map(([k,l])=>`<button class="tab st ${st.tab===k?'on':''}" role="tab" aria-selected="${st.tab===k}" data-act="rl_tab" data-v="${k}">${esc(r(l))}${k==='services'&&nNew?`<span class="count num">${nNew}</span>`:''}</button>`).join('')}</div>`;
  const body={jumuah:jumView,iqamah:iqView,services:svView,certs:certView,ramadan:ramView}[st.tab]();
  return `<div class="rl_root">`+headH(extra)+tabs+body+'</div>'},
 summary(){const bl=boardL();if(!bl.data)return '';const F=fridays()[0];const s=slotAt(F,1);const n=D().RQ.filter(x=>x.status==='new').length;
  return r('sumL',{n:s&&s.k&&s.status!=='declined'?kName(s.k):r('needK'),r:n})},
 home(){const bl=boardL();reqL();if(!bl.data)return{};const d=D();const T0=today();const nNew=d.RQ.filter(x=>x.status==='new').length;const up=[],att=[];const F=fridays()[0];
  const s1=slotAt(F,1);if(s1&&s1.k&&s1.status!=='declined')up.push({date:jt(1)?at(F,jt(1)):F,title:r('hNext',{n:kName(s1.k)}),sub:[r('j1'),tm(jt(1)),s1.topic||r('noTopic')].filter(Boolean).join(' · '),act:canEdit()?'rl_slot':'go',data:canEdit()?{day:iso(F),n:1}:{v:'religious'}});
  d.RQ.filter(x=>x.status==='confirmed'&&x.at>=T0&&x.at<addD(T0,8)).slice(0,2).forEach(x=>up.push({date:x.at,title:svName(x.service)+' · '+qName(x),sub:fTime(x.at)+(x.imam?' · '+x.imam.name:''),act:'rl_rq',data:{id:x.id}}));
  if(nNew)att.push({icon:'event_available',tone:'md',title:r('hReq',{n:nNew}),sub:r('hReqSub'),tag:{tone:'warn',label:r('review')},act:'rl_goReq'});
  if(canEdit()&&d.K.length)needSlots().filter(x=>x.d<addD(T0,22)).slice(0,2).forEach(x=>{const dec=x.s&&x.s.status==='declined';att.push({icon:'record_voice_over',tone:dec?'hi':'md',title:r('hSlot',{d:fDay(x.d),j:r('j'+x.n)}),sub:r('hSlotSub'),tag:{tone:dec?'bad':'neutral',label:r(dec?'s_declined':'s_open')},act:'rl_slot',data:{day:iso(x.d),n:x.n}})});
  if(canEdit())d.CH.filter(c=>!c.announcedAt).forEach(c=>att.push({icon:'campaign',tone:'pri',title:r('hIq',{p:pl(c.prayer)}),sub:r('hIqSub',{d:fDay(c.eff)}),tag:{tone:'info',label:r('announce')},act:'rl_ann',data:{id:c.id}}));
  return{tiles:d.reqReady?[{icon:'event_available',value:nNew,label:r('homeNew'),act:'rl_goReq',alert:nNew>0}]:[],upcoming:up,attention:att}},
 search(qq){const bl=boardL();if(!bl.data)return[];const d=D();const m=x=>!!x&&String(x).toLowerCase().includes(qq);const R=[];
  d.K.forEach(k=>m(k.name)&&R.push({icon:'record_voice_over',title:k.name,sub:r('role_'+k.role)+' · '+r('roster'),act:'rl_khatib',data:{id:k.id,nav:1}}));
  d.SL.forEach(s=>m(s.topic)&&R.push({icon:'menu_book',title:s.topic,sub:(s.k?kName(s.k)+' · ':'')+fDay(s.d),act:canEdit()?'rl_slot':'rl_goTab',data:canEdit()?{day:iso(s.d),n:s.slot}:{v:'jumuah'}}));
  d.RQ.forEach(x=>(m(x.name)||m(x.groomName)||m(x.brideName)||m(EN['sv_'+x.service]+' '+AR['sv_'+x.service]))&&R.push({icon:svOf(x.service).ic,title:qName(x),sub:svName(x.service)+' · '+fDay(x.at),act:'rl_rq',data:{id:x.id,nav:1}}));
  if(m('iqamah إقامة salah os khatib khutbah خطيب خطبة'))R.push({icon:'schedule',title:r('tIq'),sub:r('srIq'),act:'rl_goTab',data:{v:'iqamah'}});
  return R.slice(0,5)},
 create(){const c=[{icon:'event_available',label:r('cBook'),act:'rl_book'}];if(canEdit())c.push({icon:'record_voice_over',label:r('cKhatib'),act:'rl_nextOpen'},{icon:'schedule',label:r('cIq'),act:'rl_iqEdit'});return c},
 fab(){return boardL().data?mainAct():null},
 actions:{
  rl_retry:()=>{MH.invalidate('religious.');MH.render()},
  rl_tab:d=>{st.tab=d.v;MH.render()},rl_goTab:d=>goTab(d.v),rl_goReq:()=>goTab('services',{sv:'req',sf:'new'}),
  rl_jv:d=>{st.jv=d.v;MH.render()},rl_svv:d=>{st.sv=d.v;MH.render()},rl_sf:d=>{st.sf=d.v;MH.render()},rl_rv:d=>{st.rv=d.v;MH.render()},rl_rng:d=>{st.rng=+d.v;MH.render()},
  /* Jumuah */
  rl_slot:d=>{if(!boardL().data)return goTab('jumuah');slotDlg(d.day,+d.n)},
  rl_nextOpen:()=>{if(!boardL().data)return goTab('jumuah');goTab('jumuah',{jv:'sched'});if(!D().K.length)return kAddDlg();const s=needSlots()[0];if(s)slotDlg(iso(s.d),s.n)},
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
   openDlg(backHead(r('swapT'),'rl_slot',{day:d.day,n:d.n})+`<div class="dlg-body"><p class="t-body-m muted rl_m0">${r('swapHint')}</p><div class="list">${o.map(x=>listItem({date:x.d,title:kName(x.k),sub:r('j'+x.slot)+' · '+(x.topic||r('noTopic')),act:'rl_swapDo',data:{a:s.id,b:x.id}})).join('')||`<div class="empty">${r('noSwap')}</div>`}</div></div>`)},
  rl_swapDo:(d,el)=>save('RlSwapKhutbahs',{idA:d.a,idB:d.b},{btn:el,success:r('swapped'),icon:'swap_horiz'}),
  rl_khatib:d=>{if(!boardL().data)return goTab('jumuah',{jv:'roster'});if(d.nav)goTab('jumuah',{jv:'roster'});khatibDlg(d.id)},
  rl_kAv:(d,el)=>{const k=kOf(d.id);save('RlUpdateKhatib',{id:k.id,name:k.name,email:k.email||null,role:k.role,availability:d.v},{btn:el,success:r('avSaved'),after:()=>khatibDlg(d.id)})},
  rl_kBlk:(d,el)=>{const v=val('rl_blk');if(!v)return khatibDlg(d.id,r('blkErr'));const dd=pd(v);const busy=D().SL.find(s=>s.k===d.id&&same(s.d,dd)&&s.status!=='declined');
   save('RlAddBlockout',{khatibId:d.id,day:v},{btn:el,success:r(busy?'blkWarn':'blkAdded',{d:fDay(dd)}),icon:busy?'info':'event_busy',after:()=>khatibDlg(d.id)})},
  rl_kUnblk:(d,el)=>save('RlRemoveBlockout',{id:d.v},{btn:el,success:r('unblk'),after:()=>khatibDlg(d.id)}),
  rl_kAdd:()=>kAddDlg(),
  rl_kSave:(d,el)=>{const f={n:val('rl_kn'),e:val('rl_ke'),r:val('rl_kr'),p:val('rl_kp')};const e={};const p=f.p===''?0:Number(f.p);
   if(!f.n)e.n=r('kNameErr');if(f.e&&!EMAIL.test(f.e))e.e=r('emailErr');if(!Number.isInteger(p)||p<0||p>200)e.p=r('priorErr');if(e.n||e.e||e.p)return kAddDlg(f,e);
   save('RlAddKhatib',{name:f.n,email:f.e||null,role:f.r,priorCount:p},{btn:el,success:r('kAdded',{n:f.n}),icon:'person_add',after:()=>{closeDlg();st.tab='jumuah';MH.render()}})},
  /* Iqamah */
  rl_iqEdit:d=>{if(!boardL().data)return goTab('iqamah');st.iqf=iqDefaults(d.k||'fajr');iqDlg()},
  rl_iqMode:d=>{readIq().mode=d.v;iqDlg()},
  rl_iqAnn:(d,el)=>{st.iqf.ann=!st.iqf.ann;el.classList.toggle('on',st.iqf.ann);el.setAttribute('aria-checked',st.iqf.ann)},
  rl_iqSave:(d,el)=>{const f=readIq(),e={};const eff=pd(f.eff);const cur=D().IQ[f.k];
   if(f.mode==='after'){const n=Number(f.rel);if(!(Number.isInteger(n)&&n>=1&&n<=60))e.t=r('minsErr')}else if(!/^\d{2}:\d{2}$/.test(f.to||''))e.t=r('timeErr');
   if(!e.t&&cur&&(f.mode==='after'?cur.minutesAfterAdhan===Number(f.rel):cur.iqamahTime===f.to))e.t=r('sameErr');
   if(!eff||eff<today())e.d=r('dateErr');if(e.t||e.d)return iqDlg(e);
   const vars={prayer:f.k,effectiveOn:f.eff};if(f.mode==='after')vars.minutesAfterAdhan=Number(f.rel);else vars.iqamahTime=f.to;
   save('RlScheduleIqamah',vars,{btn:el,success:r('ivSaved',{p:pl(f.k),d:fDay(eff)}),icon:'schedule',after:res=>{if(f.ann&&res&&res.rlIqamahChange_insert)annDlg(res.rlIqamahChange_insert.id);else closeDlg()}})},
  rl_ann:d=>{if(!boardL().data)return goTab('iqamah');annDlg(d.id)},
  rl_ch:d=>{st.chs[d.v]=st.chs[d.v]?0:1;annDlg(d.id)},
  rl_annSend:(d,el)=>{const ch=Object.keys(st.chs).filter(k=>st.chs[k]);if(!ch.length)return annDlg(d.id,true);save('RlAnnounceIqamah',{id:d.id,channels:ch.join(',')},{btn:el,success:r('annRec'),icon:'campaign'})},
  rl_chDel:(d,el)=>save('RlDeleteIqamahChange',{id:d.id},{btn:el,success:r('removed'),icon:'delete',after:()=>{}}),
  /* Services */
  rl_book:()=>{st.bk={step:1,sv:null,day:null,time:null,f:{}};bookDlg()},
  rl_bkSv:d=>{Object.assign(st.bk,{sv:d.v,step:2,day:null,time:null});bookDlg()},
  rl_bkDay:d=>{st.bk.day=d.v;st.bk.time=null;bookDlg()},
  rl_bkTime:d=>{st.bk.time=d.v;bookDlg()},
  rl_bkBack:()=>{if(st.bk.step===3)Object.assign(st.bk.f,{g:val('rl_bg'),b:val('rl_bb'),n:val('rl_bn'),e:val('rl_be'),p:val('rl_bp'),m:val('rl_bm')});st.bk.step--;bookDlg()},
  rl_bkNext:()=>{if(!st.bk.time)return bookDlg({time:1});st.bk.step=3;bookDlg()},
  rl_bkSubmit:async(d,el)=>{const b=st.bk,f=b.f;Object.assign(f,{g:val('rl_bg'),b:val('rl_bb'),n:val('rl_bn'),e:val('rl_be'),p:val('rl_bp'),m:val('rl_bm')});const e={};
   if(b.sv==='nikah'){if(!f.g)e.g=r('groomErr');if(!f.b)e.b=r('brideErr')}if(f.n.length<2)e.n=r('nameErr');if(!EMAIL.test(f.e))e.e=r('emailErr');
   if(Object.keys(e).length)return bookDlg(e);
   const vars={service:b.sv,startsAt:at(pd(b.day),b.time).toISOString(),durationMin:svOf(b.sv).dur,name:f.n,email:f.e};
   if(f.p)vars.phone=f.p;if(f.m)vars.message=f.m;if(b.sv==='nikah'){vars.groomName=f.g;vars.brideName=f.b}
   const res=await MH.mutate('RlRequestService',vars,{btn:el});if(res===null)return;b.who=b.sv==='nikah'?f.g+r('amp')+f.b:f.n;b.step=4;bookDlg();if(canEdit()){await reload();MH.render()}},
  rl_rq:d=>{if(!canEdit())return;if(d.nav)goTab('services',{sv:'req'});const l=reqL();if(!l.data)return goTab('services');rqDlg(d.id)},
  rl_rqSt:(d,el)=>{const x=D().RQ.find(z=>z.id===d.id);
   if(d.v==='completed'&&(x.service==='nikah'||x.service==='shahada'))return recDlg(d.id,{wali:x.waliName||'',mahr:x.mahr||'',w1:x.witness1||'',w2:x.witness2||'',mname:x.muslimName||''});
   if(d.v==='completed')return save('RlCompleteRequest',{id:d.id},{btn:el,success:r('stChanged',{s:r('st_completed')}),after:()=>rqDlg(d.id)});
   save('RlSetRequestStatus',{id:d.id,status:d.v},{btn:el,success:d.v==='confirmed'?r('confirmedMsg',{n:x.name}):r('stChanged',{s:r('st_'+d.v)}),after:()=>rqDlg(d.id)})},
  rl_recSave:(d,el)=>{const x=D().RQ.find(z=>z.id===d.id),nik=x.service==='nikah';const f={wali:val('rl_rwali'),mahr:val('rl_rmahr'),mname:val('rl_rmname'),w1:val('rl_rw1'),w2:val('rl_rw2')},e={};
   if(nik){if(!f.wali)e.wali=r('reqF');if(!f.mahr)e.mahr=r('reqF')}if(!f.w1)e.w1=r('reqF');if(!f.w2)e.w2=r('reqF');if(Object.keys(e).length)return recDlg(d.id,f,e);
   save('RlCompleteRequest',{id:d.id,waliName:nik?f.wali:null,mahr:nik?f.mahr:null,witness1:f.w1,witness2:f.w2,muslimName:nik?null:(f.mname||null)},{btn:el,success:r('compDone'),icon:'workspace_premium',after:()=>certDlg(d.id)})},
  rl_noteAdd:(d,el)=>{const v=val('rl_note');if(!v)return rqDlg(d.id,true);save('RlAddRequestNote',{requestId:d.id,body:v},{btn:el,success:r('noteAdded'),icon:'note_add',after:()=>{delete st.drafts[d.id];rqDlg(d.id)}})},
  rl_cert:d=>{if(!reqL()||!reqL().data)return goTab('certs');certDlg(d.id)},
  rl_print:()=>{try{window.print()}catch(e){}},
  /* Ramadan & Eid */
  rl_season:()=>{const s=D().season;const y=(today().getFullYear()-578);seasonForm(s?{y:s.hijriYear,s:s.ramadanStartsOn.slice(0,10),e:s.eidOn.slice(0,10)}:{y:String(y),s:'',e:''})},
  rl_seasonSave:(d,el)=>{const f={y:val('rl_sy'),s:val('rl_ss'),e:val('rl_se')},e={};const y=Number(f.y);
   if(!Number.isInteger(y)||y<1440||y>1600)e.y=r('yearErr');if(!pd(f.s))e.s=r('dErr');if(!pd(f.e))e.e=r('dErr');else if(pd(f.s)&&pd(f.e)<=pd(f.s))e.e=r('eidErr');
   if(Object.keys(e).length)return seasonForm(f,e);const s=D().season;const v={hijriYear:y,ramadanStartsOn:f.s,eidOn:f.e};
   save(s?'RlUpdateSeason':'RlAddSeason',s?{id:s.id,...v}:v,{btn:el,success:r('ramSaved'),icon:'dark_mode'})},
  rl_night:d=>nightDlg(+d.n),
  rl_nightSave:async(d,el)=>{const n=+d.n;const x=D().readers[n]||{};const S=D().season;const want={1:val('rl_na'),2:val('rl_nb')};el.disabled=true;
   try{for(const p of[1,2]){const cur=x[p]?x[p].id:'';if(cur===want[p])continue;if(want[p])await MH.db.m('RlSetReader',{seasonId:S.id,night:n,part:p,readerId:want[p]});else await MH.db.m('RlClearReader',{seasonId:S.id,night:n,part:p})}
    await reload();closeDlg();MH.render();snack(r('qSaved',{n}))}catch(e){snack(e.message||t('genericErr'),'error')}finally{if(el.isConnected)el.disabled=false}},
  rl_shift:d=>{if(!D().season)return;shiftDlg(d.id)},
  rl_shiftSave:(d,el)=>{const f={time:val('rl_eT'),loc:val('rl_eL'),im:val('rl_eI')},e={};if(!/^\d{2}:\d{2}$/.test(f.time))e.t=r('timeErr');else if(D().eid.some(x=>x.id!==d.id&&x.startTime===f.time&&x.location===f.loc))e.t=r('shiftDup');
   if(!f.im)e.i=r('kErr');if(e.t||e.i)return shiftDlg(d.id,f,e);const S=D().season;
   save(d.id?'RlUpdateEidPrayer':'RlAddEidPrayer',d.id?{id:d.id,startTime:f.time,location:f.loc,imamId:f.im}:{seasonId:S.id,startTime:f.time,location:f.loc,imamId:f.im},{btn:el,success:r('shiftSaved'),after:()=>{closeDlg();st.tab='ramadan';st.rv='eid';MH.render()}})},
  rl_shiftDel:(d,el)=>save('RlDeleteEidPrayer',{id:d.id},{btn:el,success:r('shiftRemoved'),icon:'delete'})
 },
 onInput(e){const id=e.target.id||'';
  if(id==='rl_iqt'||id==='rl_iqr'||id==='rl_iqd'){readIq();const p=document.getElementById('rl_prev');if(p)p.innerHTML=prevHTML(st.iqf);return true}
  if(id==='rl_note'){st.drafts[st.cur]=e.target.value;return true}
  return false},
 onChange(e){const id=e.target.id||'';
  if(id==='rl_iqk'){st.iqf=iqDefaults(e.target.value,readIq());iqDlg();return true}
  if(id==='rl_iqd'||id==='rl_iqt'){readIq();const p=document.getElementById('rl_prev');if(p)p.innerHTML=prevHTML(st.iqf);return true}
  if(id==='rl_rqim'){const x=D().RQ.find(z=>z.id===st.cur);if(x&&e.target.value){const v=e.target.value;save('RlSetRequestImam',{id:x.id,imamId:v},{success:r('imamChanged'),after:()=>rqDlg(x.id)})}return true}
  return false}
});
})();
