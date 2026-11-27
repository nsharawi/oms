/* Events module: discover, ticket types, checkout, tickets, waitlist, organizer dashboard, attendees and check-in. */
(function(){
const {register,t,L,P,esc,ms,openDlg,closeDlg,head,snack,go,money,fDay,fFull,fTime,fMon,kv,qr,hash,initials}=MH;
const TODAY=new Date(2026,10,26),DAY=864e5;
const loc=()=>MH.lang==='ar'?'ar-u-nu-latn':'en-US';
const wday=d=>new Intl.DateTimeFormat(loc(),{weekday:'long'}).format(d);
const dk=d=>d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();
const pad=n=>String(n).padStart(2,'0');
const isoD=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const isoT=d=>pad(d.getHours())+':'+pad(d.getMinutes());
const CATS=['lectures','youth','sisters','family','fundraiser','dawah'];
const SEATS={open:[],split:['bro','sis'],family:['bro','sis','fam']};
const ME={name:'Adam Rahman',email:'adam.rahman@example.com'};
const EMAIL=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/* ---------- strings ---------- */
const TR=[
['mod_events','Events','الفعاليات'],['mod_events_d','Programs, tickets, registrations and check-in','البرامج والتذاكر والتسجيل وتسجيل الحضور'],
['ev_discover','Discover','استكشاف'],['ev_mine','My tickets','تذاكري'],['ev_manage','Manage','الإدارة'],
['ev_create','Create event','إنشاء فعالية'],['ev_newEvent','New event','فعالية جديدة'],['ev_editEvent','Edit event','تعديل الفعالية'],
['ev_search','Search events, speakers, places','ابحث عن فعالية أو متحدث أو مكان'],['ev_all','All','الكل'],
['ev_cat_lectures','Lectures and halaqas','دروس وحلقات'],['ev_cat_youth','Youth','الشباب'],['ev_cat_sisters','Sisters','الأخوات'],['ev_cat_family','Family','العائلة'],['ev_cat_fundraiser','Fundraisers','جمع التبرعات'],['ev_cat_dawah','Dawah','الدعوة'],
['ev_thisWeek','This week','هذا الأسبوع'],['ev_later','Later','لاحقًا'],['ev_noMatch','No events match. Try another word or category.','لا توجد فعاليات مطابقة. جرّب كلمة أو فئة أخرى.'],
['ev_free','Free','مجاني'],['ev_from','From {p}','ابتداءً من {p}'],['ev_left','{n} left','متبقٍ {n}'],['ev_soldOut','Sold out','نفدت التذاكر'],['ev_going',"You're going",'أنت مسجَّل'],
['ev_weekly','Weekly','أسبوعي'],['ev_weeklyOn','Every {d}','كل {d}'],['ev_noRepeat','Does not repeat','لا يتكرر'],
['ev_when','When','الموعد'],['ev_where','Where','المكان'],['ev_host','Organizer','الجهة المنظِّمة'],['ev_hostedBy','Hosted by','تنظيم'],['ev_seating','Seating','الجلوس'],['ev_capacity','Spots left','الأماكن المتبقية'],['ev_about','About this event','عن الفعالية'],
['ev_seat_open','Open seating','جلوس مفتوح'],['ev_seat_split','Brothers and sisters sections','قسم للإخوة وقسم للأخوات'],['ev_seat_family','Brothers, sisters and family sections','أقسام للإخوة والأخوات والعائلات'],
['ev_sec_bro','Brothers','الإخوة'],['ev_sec_sis','Sisters','الأخوات'],['ev_sec_fam','Family','العائلات'],
['ev_tickets','Tickets','التذاكر'],['ev_getTickets','Get tickets','احصل على التذاكر'],['ev_register','Register','سجِّل'],['ev_joinWait','Join waitlist','انضم إلى قائمة الانتظار'],['ev_viewTicket','View my ticket','عرض تذكرتي'],
['ev_chooseDate','Choose a date','اختر الموعد'],['ev_addCal','Add to calendar','أضف إلى التقويم'],['ev_manageThis','Manage event','إدارة الفعالية'],
['ev_draftNote','Draft. Only organizers can see this page until it is published.','مسودة. لا يرى هذه الصفحة إلا المنظمون حتى تُنشر.'],
['ev_youHave','You have {n} ticket(s) for this date','لديك {n} تذكرة لهذا الموعد'],['ev_onWait',"You're on the waitlist",'أنت في قائمة الانتظار'],
['ev_full','This date is full. Join the waitlist and the organizers will contact you if a spot opens.','هذا الموعد مكتمل. انضم إلى قائمة الانتظار وسيتواصل معك المنظمون إن توفر مكان.'],
['ev_selTickets','Select tickets','اختر التذاكر'],['ev_yourInfo','Your details','بياناتك'],['ev_next','Next','التالي'],['ev_back','Back','رجوع'],
['ev_maxPer','Up to 10 per ticket type','حتى 10 لكل نوع تذكرة'],['ev_pickOne','Choose at least one ticket to continue.','اختر تذكرة واحدة على الأقل للمتابعة.'],
['ev_name','Full name','الاسم الكامل'],['ev_email','Email','البريد الإلكتروني'],['ev_phone','Phone (optional)','الهاتف (اختياري)'],
['ev_nameErr','Enter the name for the tickets.','أدخل الاسم الذي تصدر به التذاكر.'],['ev_emailErr','Enter an email like name@example.com.','أدخل بريدًا مثل name@example.com.'],
['ev_emailHelp','We send the tickets here.','سنرسل التذاكر إلى هذا البريد.'],
['ev_section','Where will you sit?','أين ستجلس؟'],['ev_secErr','Choose a seating section.','اختر قسم الجلوس.'],
['ev_payment','Payment','الدفع'],['ev_payCard','Pay now by card','الدفع الآن بالبطاقة'],['ev_payDoor','Pay at the door','الدفع عند الباب'],['ev_payNote','Card payment is simulated in this demo. No money moves.','الدفع بالبطاقة محاكاة في هذا العرض ولا تُحوَّل أي أموال.'],
['ev_summary','Order summary','ملخص الطلب'],['ev_total','Total','الإجمالي'],['ev_placeOrder','Place order','تأكيد الطلب'],['ev_nTickets','{n} ticket(s)','{n} تذكرة'],
['ev_youreIn',"You're going!",'تم تسجيلك!'],['ev_sentTo','Tickets were sent to {e}. Show the QR code at the door.','أرسلنا التذاكر إلى {e}. أظهر رمز QR عند الباب.'],
['ev_order','Order','الطلب'],['ev_paid','Paid','مدفوع'],['ev_dueDoor','Due at the door','يُدفع عند الباب'],['ev_cancelled','Cancelled','ملغى'],['ev_done','Done','تم'],
['ev_cancelReg','Cancel registration','إلغاء التسجيل'],['ev_cancelQ','Cancel this registration?','هل تريد إلغاء هذا التسجيل؟'],['ev_keep','Keep it','الإبقاء عليه'],
['ev_cancelNote','{n} ticket(s) will be released for others.','سيُتاح {n} تذكرة لغيرك.'],['ev_refundNote','A refund of {m} goes back to the card used (demo).','سيُعاد مبلغ {m} إلى البطاقة المستخدمة (عرض تجريبي).'],
['ev_cancelledMsg','Registration cancelled','تم إلغاء التسجيل'],['ev_refundedMsg','Cancelled and refunded {m}','أُلغي التسجيل واستُرد {m}'],
['ev_noTickets','No tickets yet. Find an event and register.','لا توجد تذاكر بعد. اختر فعالية وسجّل.'],['ev_findEvents','Find events','استكشف الفعاليات'],['ev_upcoming','Upcoming','القادمة'],['ev_waitlists','Waitlists','قوائم الانتظار'],['ev_past','Cancelled','الملغاة'],
['ev_waitT','Join the waitlist','الانضمام إلى قائمة الانتظار'],['ev_waitHow','How many spots do you need?','كم مكانًا تحتاج؟'],['ev_waitJoined',"You're on the waitlist",'أُضفت إلى قائمة الانتظار'],['ev_leaveWait','Leave waitlist','مغادرة قائمة الانتظار'],['ev_leftWait','You left the waitlist','غادرت قائمة الانتظار'],['ev_spots','{n} spot(s)','{n} مكان'],
['ev_calT','Add to calendar','أضف إلى التقويم'],['ev_calG','Google Calendar','تقويم Google'],['ev_calA','Apple Calendar','تقويم Apple'],['ev_calO','Outlook','Outlook'],['ev_calAdded','Added to your calendar','أُضيفت إلى تقويمك'],['ev_calSeries','Adds every weekly session','تُضاف كل الجلسات الأسبوعية'],
['ev_regs','Registrations','التسجيلات'],['ev_sales','Sales','المبيعات'],['ev_published','Published','منشورة'],['ev_drafts','Drafts','المسودات'],['ev_draft','Draft','مسودة'],['ev_onWaitN','On waitlist','في الانتظار'],
['ev_regOf','{a} of {b} registered','{a} من {b} مسجّلًا'],['ev_noEvents','No events here yet.','لا توجد فعاليات هنا بعد.'],
['ev_edit','Edit','تعديل'],['ev_duplicate','Duplicate','نسخ'],['ev_viewPage','View page','عرض الصفحة'],['ev_publish','Publish','نشر'],['ev_unpublish','Move to drafts','نقل إلى المسودات'],['ev_message','Message attendees','مراسلة الحضور'],
['ev_attendees','Attendees','الحضور'],['ev_waitlist','Waitlist','قائمة الانتظار'],['ev_checkedIn','Checked in','حضر'],['ev_notIn','Not checked in','لم يحضر بعد'],['ev_checkIn','Check in','تسجيل الحضور'],
['ev_searchAtt','Search name, email or order code','ابحث بالاسم أو البريد أو رقم الطلب'],['ev_scan','Scan ticket','مسح تذكرة'],['ev_allIn','Everyone is checked in','تم تسجيل حضور الجميع'],['ev_inMsg','Checked in: {n}','تم تسجيل حضور: {n}'],['ev_undoIn','Check-in removed','أُلغي تسجيل الحضور'],
['ev_noAtt','No attendees match.','لا يوجد حضور مطابق.'],['ev_noWait','Nobody is waiting.','لا أحد في الانتظار.'],
['ev_byType','Sales by ticket type','المبيعات حسب نوع التذكرة'],['ev_bySec','Seating sections','أقسام الجلوس'],['ev_payments','Payments','المدفوعات'],['ev_online','Paid online','مدفوع إلكترونيًا'],['ev_atDoor','To collect at the door','يُحصَّل عند الباب'],
['ev_approve','Give spot','منح مكان'],['ev_approved','Spot given to {n}. Ticket sent.','مُنح مكان لـ{n} وأُرسلت التذكرة.'],['ev_remove','Remove','إزالة'],['ev_removed','Removed from waitlist','أُزيل من قائمة الانتظار'],['ev_joinedOn','Joined {d}','انضم في {d}'],
['ev_title','Event name','اسم الفعالية'],['ev_titleErr','Give the event a name.','أدخل اسمًا للفعالية.'],['ev_category','Category','الفئة'],
['ev_date','Date','التاريخ'],['ev_start','Starts','يبدأ'],['ev_end','Ends','ينتهي'],['ev_dateErr','Pick a date from today on.','اختر تاريخًا من اليوم فصاعدًا.'],['ev_endErr','End time must be after the start.','يجب أن يكون الانتهاء بعد البداية.'],
['ev_repeat','Repeat','التكرار'],['ev_location','Location','المكان'],['ev_locErr','Add where the event happens.','أضف مكان الفعالية.'],['ev_hostF','Organizer or speaker','المنظِّم أو المتحدث'],['ev_desc','Description','الوصف'],
['ev_seatHelp','Attendees choose their section when they register.','يختار المشاركون قسمهم عند التسجيل.'],
['ev_ticketTypes','Ticket types','أنواع التذاكر'],['ev_tName','Ticket name','اسم التذكرة'],['ev_tPrice','Price ($)','السعر ($)'],['ev_tCap','Quantity','الكمية'],['ev_addT','Add ticket type','إضافة نوع تذكرة'],['ev_delT','Remove ticket type','حذف نوع التذكرة'],
['ev_tNameErr','Name this ticket.','أدخل اسم التذكرة.'],['ev_tPriceErr','Use 0 or more.','استخدم 0 أو أكثر.'],['ev_tCapErr','At least 1.','1 على الأقل.'],['ev_tCapSold','At least {n} (already sold).','{n} على الأقل (مُباعة).'],['ev_tNone','Add at least one ticket type.','أضف نوع تذكرة واحدًا على الأقل.'],
['ev_tSold','{n} sold, cannot be removed','بِيع {n}، لا يمكن حذفه'],['ev_freeHint','Price 0 means free.','السعر 0 يعني مجانية.'],['ev_quick','Quick start','بداية سريعة'],
['ev_pFree','Free entry','دخول مجاني'],['ev_pAC','Adult and child','بالغ وطفل'],['ev_pFam','Family pricing','أسعار عائلية'],
['ev_tGeneral','General admission','دخول عام'],['ev_tAdult','Adult','بالغ'],['ev_tChild','Child (under 12)','طفل (أقل من 12)'],['ev_tFamily','Family (2 adults + kids)','عائلة (بالغان وأطفال)'],
['ev_saveDraft','Save draft','حفظ كمسودة'],['ev_saveChanges','Save changes','حفظ التغييرات'],['ev_cancel','Cancel','إلغاء'],['ev_draftRule','A draft only needs a name. Publishing checks everything.','تحتاج المسودة إلى اسم فقط، والنشر يتحقق من كل الحقول.'],
['ev_savedDraft','Saved as draft','حُفظت كمسودة'],['ev_publishedMsg','Event published','نُشرت الفعالية'],['ev_savedMsg','Changes saved','حُفظت التغييرات'],['ev_unpubMsg','Moved to drafts','نُقلت إلى المسودات'],['ev_fixFirst','Fix the highlighted fields to publish.','صحّح الحقول المحددة لتتمكن من النشر.'],
['ev_copy','{t} (copy)','{t} (نسخة)'],['ev_dupNote','Copy of an event. Check the date, then save.','نسخة من فعالية. راجع التاريخ ثم احفظ.'],
['ev_msgT','Message attendees','مراسلة الحضور'],['ev_to','Send to','إرسال إلى'],['ev_aud_all','Everyone registered ({n})','كل المسجلين ({n})'],['ev_aud_notin','Not checked in yet ({n})','من لم يحضر بعد ({n})'],['ev_aud_wait','Waitlist ({n})','قائمة الانتظار ({n})'],
['ev_subject','Subject','الموضوع'],['ev_body','Message','الرسالة'],['ev_subjErr','Add a short subject.','أضف موضوعًا قصيرًا.'],['ev_bodyErr','Write your message.','اكتب رسالتك.'],['ev_audErr','Nobody is in this group yet. Choose another.','لا أحد في هذه المجموعة بعد. اختر غيرها.'],
['ev_send','Send','إرسال'],['ev_sent','Message sent to {n} people (demo)','أُرسلت الرسالة إلى {n} شخصًا (عرض تجريبي)'],['ev_msgDefault','Reminder: {t}','تذكير: {t}'],
['ev_tileReg','Event registrations','تسجيلات الفعاليات'],['ev_sumLine','{a} upcoming · {b} registered','{a} قادمة · {b} مسجّلًا'],['ev_attnFull','{t} is full','{t} مكتملة'],['ev_attnFullSub','{n} people on the waitlist','{n} في قائمة الانتظار'],
['ev_attnDraft','{n} event draft(s) not published','{n} مسودة فعالية لم تُنشر'],['ev_attnDraftSub','Publish so people can register','انشرها ليتمكن الناس من التسجيل'],['ev_review','Review','مراجعة'],
['ev_orderDetails','Registration','التسجيل'],['ev_refund','Cancel and refund','إلغاء واسترداد'],['ev_undo','Undo check-in','إلغاء الحضور'],['ev_status','Status','الحالة'],
['ev_less','Fewer','إنقاص'],['ev_more','More','زيادة'],['ev_left2','{a} of {b} left','{a} من {b} متبقية'],['ev_sessions','Sessions','الجلسات'],['ev_people','{n} people','{n} أشخاص']
];
const i18n={en:{},ar:{}};TR.forEach(([k,en,ar])=>{i18n.en[k]=en;i18n.ar[k]=ar});

/* ---------- sample data ---------- */
const TK=(id,name,price,cap)=>({id,name,price,cap});
const D=(m,d,h,mi)=>new Date(2026,m,d,h,mi||0);
const st=MH.state.events={tab:'discover',page:'list',id:null,cat:'all',q:'',sess:null,atab:'att',afil:'all',aq:'',mfil:'all',co:null,draft:null,msg:null,wl:null,seq:100,
events:[
 {id:'e1',cat:'lectures',status:'published',repeat:'weekly',seat:'split',start:D(10,27,19,45),dur:90,title:P('Friday Night Tafsir Halaqa','حلقة التفسير ليلة الجمعة'),host:P('Sh. Ahmad Karim','الشيخ أحمد كريم'),loc:P('Main prayer hall','المصلى الرئيسي'),
  desc:P('A weekly halaqa going through Surat Al-Kahf verse by verse, with time for questions. Tea and dates after the session. Register so we can plan seating and refreshments.','حلقة أسبوعية لتفسير سورة الكهف آيةً آية مع وقت للأسئلة، ويُقدَّم الشاي والتمر بعدها. سجّل لنرتب الجلوس والضيافة.'),
  tickets:[TK('g',P('General admission','دخول عام'),0,120)]},
 {id:'e2',cat:'youth',status:'published',repeat:'none',seat:'open',start:D(10,28,18),dur:150,title:P('Youth Basketball Night','أمسية كرة السلة للشباب'),host:P('Youth committee','لجنة الشباب'),loc:P('Multipurpose hall','القاعة متعددة الأغراض'),
  desc:P('Pickup games for ages 13 to 18, Maghrib in congregation and pizza after. Bring indoor shoes. Parents are welcome to stay.','مباريات ودية للأعمار من 13 إلى 18 عامًا، مع صلاة المغرب جماعة وبيتزا بعدها. أحضر حذاءً رياضيًا، ويمكن للأهل البقاء.'),
  tickets:[TK('p',P('Player (13–18)','لاعب (13–18)'),0,36),TK('c',P('Volunteer coach','مدرّب متطوع'),0,4)]},
 {id:'e3',cat:'sisters',status:'published',repeat:'none',seat:'open',start:D(11,1,10,30),dur:75,title:P("Sisters' Tajweed Circle",'حلقة التجويد للأخوات'),host:P('Ustadha Huda Nasser','الأستاذة هدى ناصر'),loc:P("Sisters' classroom",'قاعة الأخوات'),
  desc:P('A small, patient circle on makharij and the rules of noon sakinah. All levels welcome. Childcare is available in the next room.','حلقة صغيرة هادئة لتعلّم مخارج الحروف وأحكام النون الساكنة. جميع المستويات مرحب بها، وتتوفر رعاية للأطفال في الغرفة المجاورة.'),
  tickets:[TK('g',P('Seat','مقعد'),0,25),TK('k',P('Childcare spot','مكان في رعاية الأطفال'),0,10)]},
 {id:'e4',cat:'family',status:'published',repeat:'none',seat:'family',start:D(11,5,18,30),dur:150,title:P('Family Winter Dinner','العشاء الشتوي العائلي'),host:P('Events committee','لجنة الفعاليات'),loc:P('Community hall','قاعة المجتمع'),
  desc:P('A warm evening of food and company for the whole community. Dinner after Maghrib, a short reminder, and activities for children. Proceeds support the masjid winter coat drive.','أمسية دافئة يجتمع فيها المجتمع على الطعام. العشاء بعد المغرب مع موعظة قصيرة وأنشطة للأطفال، ويعود الريع لحملة معاطف الشتاء.'),
  tickets:[TK('a',P('Adult','بالغ'),25,120),TK('c',P('Child (5–12)','طفل (5–12)'),10,60),TK('f',P('Family (2 adults + 3 kids)','عائلة (بالغان و3 أطفال)'),70,20)]},
 {id:'e5',cat:'family',status:'published',repeat:'none',seat:'open',start:D(11,6,14),dur:180,title:P('Strong Marriages Workshop','ورشة الزواج الناجح'),host:P('Dr. Mariam Khalil','د. مريم خليل'),loc:P('Library room','غرفة المكتبة'),
  desc:P('Practical tools for communication and conflict from an Islamic perspective. For married and engaged couples. Lunch included.','أدوات عملية للتواصل وحل الخلافات من منظور إسلامي، للمتزوجين والمخطوبين. يشمل الغداء.'),
  tickets:[TK('c',P('Couple','زوجان'),40,15)]},
 {id:'e6',cat:'fundraiser',status:'published',repeat:'none',seat:'family',start:D(11,12,18),dur:210,title:P('Annual Fundraising Banquet','حفل جمع التبرعات السنوي'),host:P('Board of trustees','مجلس الأمناء'),loc:P('Community hall','قاعة المجتمع'),
  desc:P('Our yearly banquet for the expansion project, with dinner, a guest speaker and a progress update on the new classrooms.','حفلنا السنوي لمشروع التوسعة، يتضمن العشاء وكلمة لضيف ومستجدات الفصول الجديدة.'),
  tickets:[TK('i',P('Individual','فردي'),50,200),TK('t',P('Table of 8','طاولة لثمانية'),350,15)]},
 {id:'e7',cat:'dawah',status:'published',repeat:'none',seat:'open',start:D(11,13,13),dur:120,title:P('Open House: Visit Our Masjid','يوم مفتوح: زوروا مسجدنا'),host:P('Dawah team','فريق الدعوة'),loc:P('Main entrance','المدخل الرئيسي'),
  desc:P('Neighbors and friends of all faiths are invited for a tour, Q&A and refreshments. Guided tours start every 30 minutes.','ندعو الجيران والأصدقاء من جميع الأديان لجولة وأسئلة وضيافة، وتبدأ الجولات كل 30 دقيقة.'),
  tickets:[TK('g',P('Visitor','زائر'),0,80)]},
 {id:'e8',cat:'dawah',status:'draft',repeat:'none',seat:'split',start:D(11,19,11),dur:120,title:P('New Muslim Brunch','فطور المسلمين الجدد'),host:P('Imam Bilal Hassan','الإمام بلال حسن'),loc:P('Community hall','قاعة المجتمع'),
  desc:P('A relaxed brunch for new Muslims and their mentors.','فطور هادئ للمسلمين الجدد ومرشديهم.'),tickets:[TK('g',P('Guest','ضيف'),0,40)]},
 {id:'e9',cat:'youth',status:'draft',repeat:'none',seat:'split',start:D(11,26,9),dur:480,title:P('Youth Winter Retreat','المخيم الشتوي للشباب'),host:P('Youth committee','لجنة الشباب'),loc:P('Camp Redwood (bus from masjid)','مخيم ريدوود (حافلة من المسجد)'),
  desc:P('A day of hiking, halaqas and team games.','يوم من المشي والحلقات والألعاب الجماعية.'),tickets:[TK('y',P('Youth','شاب'),60,50),TK('c',P('Chaperone','مرافق'),0,8)]}
],orders:[],wait:[]};
const FN=[['Ahmed','أحمد'],['Fatima','فاطمة'],['Omar','عمر'],['Aisha','عائشة'],['Yusuf','يوسف'],['Mariam','مريم'],['Hamza','حمزة'],['Zainab','زينب'],['Khalid','خالد'],['Huda','هدى'],['Bilal','بلال'],['Sara','سارة'],['Ibrahim','إبراهيم'],['Noor','نور'],['Tariq','طارق'],['Layla','ليلى'],['Idris','إدريس'],['Safiya','صفية']];
const LN=[['Saleh','صالح'],['Haddad','حداد'],['Rahman','رحمن'],['Khalil','خليل'],['Qureshi','قريشي'],['Mansour','منصور'],['Nasser','ناصر'],['Siddiqui','صديقي'],['Hassan','حسن'],['Abdi','عبدي'],['Farah','فرح'],['Osman','عثمان'],['Karimi','كريمي']];
const code=s=>'MH-'+(100000+hash(s)%900000);
function person(i){const f=FN[i%FN.length],l=LN[(i*7+3)%LN.length];return{name:P(f[0]+' '+l[0],f[1]+' '+l[1]),email:(f[0]+'.'+l[0]).toLowerCase()+'@example.com',fem:(i%FN.length)%2===1}}
function gen(eid,tid,n,sess,single){const e=evOf(eid),tk=e.tickets.find(x=>x.id===tid);let i=hash(eid+tid+(sess||''))%500;
 while(n>0){const p=person(i);const q=single?1:Math.min(n,i%3===0?3:i%4===0?2:1);
  const sec=e.seat==='open'?'':(single&&e.seat==='family')||(q>=3&&e.seat==='family')?'fam':p.fem?'sis':'bro';
  const id='o'+(++st.seq);st.orders.push({id,ev:eid,sess:sess||'',name:p.name,email:p.email,items:{[tid]:q},sec,pay:tk.price?(i%3?'card':'door'):'free',total:tk.price*q,code:code(id),in:false,st:'ok',at:new Date(TODAY-((i%9)+1)*DAY)});n-=q;i++}}
const evOf=id=>st.events.find(e=>e.id===id);
[['e1','g',96,'2026-11-27'],['e1','g',41,'2026-12-4'],['e1','g',12,'2026-12-11'],['e2','p',36],['e2','c',4],['e3','g',18],['e3','k',6],['e4','a',64],['e4','c',29],['e4','f',11,0,1],['e5','c',9,0,1],['e6','i',88],['e6','t',7,0,1],['e7','g',23]].forEach(r=>gen(r[0],r[1],r[2],r[3]||'',r[4]));
st.orders.push({id:'o_me',ev:'e4',sess:'',name:ME.name,email:ME.email,items:{a:2,c:1},sec:'fam',pay:'card',total:60,code:code('o_me'),in:false,st:'ok',mine:true,at:new Date(TODAY-3*DAY)});
[[0,2],[5,1],[9,3]].forEach(([i,q],k)=>{const p=person(i+40);st.wait.push({id:'w'+k,ev:'e2',sess:'',name:p.name,email:p.email,q,at:new Date(TODAY-(k+1)*DAY)})});

/* ---------- derived ---------- */
function occ(e){if(e.repeat!=='weekly')return[e.start];const r=[];let d=new Date(e.start);while(d<TODAY)d=new Date(d.getTime()+7*DAY);for(let i=0;i<4;i++)r.push(new Date(d.getTime()+i*7*DAY));return r}
const nextOcc=e=>occ(e)[0];
function curSess(e){if(e.repeat!=='weekly')return'';const ks=occ(e).map(dk);return ks.includes(st.sess)?st.sess:ks[0]}
const sessDate=(e,s)=>e.repeat==='weekly'?(occ(e).find(d=>dk(d)===s)||nextOcc(e)):e.start;
const ordersOf=(e,s)=>st.orders.filter(o=>o.ev===e.id&&o.st==='ok'&&(s===undefined||e.repeat!=='weekly'||o.sess===s));
const qty=o=>Object.values(o.items).reduce((a,b)=>a+b,0);
const soldT=(e,tid,s)=>ordersOf(e,s).reduce((a,o)=>a+(o.items[tid]||0),0);
const leftT=(e,tk,s)=>Math.max(0,tk.cap-soldT(e,tk.id,s));
const capAll=e=>e.tickets.reduce((a,x)=>a+x.cap,0);
const soldAll=(e,s)=>ordersOf(e,s).reduce((a,o)=>a+qty(o),0);
const leftAll=(e,s)=>e.tickets.reduce((a,x)=>a+leftT(e,x,s),0);
const salesOf=(e,s)=>ordersOf(e,s).reduce((a,o)=>a+o.total,0);
const waitOf=(e,s)=>st.wait.filter(w=>w.ev===e.id&&(s===undefined||e.repeat!=='weekly'||w.sess===s));
const mineOf=(e,s)=>ordersOf(e,s).filter(o=>o.mine);
const price=p=>p?money(p):t('ev_free');
function priceRange(e){const ps=e.tickets.map(x=>+x.price);const mn=Math.min(...ps),mx=Math.max(...ps);return mx===0?t('ev_free'):mn===mx?money(mn):mn===0?t('ev_free')+' – '+money(mx):t('ev_from',{p:money(mn)})}
const endOf=(e,d)=>new Date(d.getTime()+e.dur*60000);
const published=()=>st.events.filter(e=>e.status==='published').sort((a,b)=>nextOcc(a)-nextOcc(b));
const catName=c=>t('ev_cat_'+c);
const tName=x=>L(x.name);
const itemsTxt=(e,o)=>e.tickets.filter(x=>o.items[x.id]).map(x=>o.items[x.id]+' × '+tName(x)).join(', ');
const dateBox=d=>`<span class="ev-date"><b class="num">${d.getDate()}</b><small>${fMon(d)}</small></span>`;
const errHelp=(on,k,help)=>on?`<span class="help">${t(k)}</span>`:help?`<span class="help">${help}</span>`:'';
const dd=(o,f,extra='')=>`data-ev-o="${o}" data-ev-f="${f}" ${extra}`;
const sel=(o,f,opts,v)=>`<select ${dd(o,f)}>${opts.map(([k,l])=>`<option value="${esc(k)}" ${String(k)===String(v)?'selected':''}>${esc(l)}</option>`).join('')}</select>`;
const repeatTxt=e=>e.repeat==='weekly'?t('ev_weeklyOn',{d:wday(e.start)}):'';

/* ---------- community: discover ---------- */
function card(e){const d=nextOcc(e),s=curSessK(e,d),left=leftAll(e,s),mine=mineOf(e,s).length;
 const right=mine?`<span class="tag ok">${ms('check_circle')}${t('ev_going')}</span>`:left<=0?`<span class="tag bad">${t('ev_soldOut')}</span>`:`<span class="spots num ${left<=10?'low':''}">${t('ev_left',{n:left})}</span>`;
 return `<article class="ev-card ev_card st" role="button" tabindex="0" data-act="ev_open" data-id="${e.id}">
  <div class="ev-art cat-${e.cat}">${dateBox(d)}<span style="display:grid;gap:4px;justify-items:end"><span class="ev-cat">${esc(catName(e.cat))}</span>${e.repeat==='weekly'?`<span class="ev-cat">${ms('repeat','sm')} ${t('ev_weekly')}</span>`:''}</span></div>
  <div class="ev-body"><div class="t-title-m">${esc(L(e.title))}</div>
   <div class="meta">${ms('schedule')}<span class="num">${fDay(d)} · ${fTime(d)}</span></div>
   <div class="meta">${ms('location_on')}<span class="ev_ell">${esc(L(e.loc))}</span></div>
   <div class="ev-foot"><span class="price num">${priceRange(e)}</span>${right}</div></div></article>`}
const curSessK=(e,d)=>e.repeat==='weekly'?dk(d):'';
function results(){const q=st.q.trim().toLowerCase();
 const list=published().filter(e=>(st.cat==='all'||e.cat===st.cat)&&(!q||[e.title.en,e.title.ar,e.host.en,e.host.ar,e.loc.en,e.loc.ar].join(' ').toLowerCase().includes(q)));
 if(!list.length)return`<div class="empty">${ms('event_busy')}<div>${t('ev_noMatch')}</div></div>`;
 const wk=new Date(TODAY.getTime()+7*DAY),a=list.filter(e=>nextOcc(e)<wk),b=list.filter(e=>nextOcc(e)>=wk);
 const grp=(k,l)=>l.length?`<section class="ev_grp"><div class="section-h"><h2 class="t-title-m ev_h">${t(k)}</h2><span class="t-label-m muted num">${l.length}</span></div><div class="ev-grid">${l.map(card).join('')}</div></section>`:'';
 return grp('ev_thisWeek',a)+grp('ev_later',b)}
function discover(){
 const chips=['all',...CATS].map(c=>`<button class="chip st ${st.cat===c?'on':''}" data-act="ev_cat" data-v="${c}" aria-pressed="${st.cat===c}">${st.cat===c?ms('check'):''}${c==='all'?t('ev_all'):esc(catName(c))}</button>`).join('');
 return `<label class="search">${ms('search')}<input id="ev_q" type="search" placeholder="${t('ev_search')}" value="${esc(st.q)}" autocomplete="off" aria-label="${t('ev_search')}"></label>
 <div class="chips" style="margin:12px 0 4px">${chips}</div><div id="ev_res">${results()}</div>`}

/* ---------- community: event page ---------- */
function evPage(){const e=evOf(st.id);if(!e){st.page='list';return listView()}
 const s=curSess(e),d=sessDate(e,s),left=leftAll(e,s),mine=mineOf(e,s),myW=waitOf(e,s).find(w=>w.mine),draft=e.status!=='published';
 const sess=e.repeat==='weekly'?`<div class="t-label-l" style="margin:4px 0 8px">${t('ev_chooseDate')}</div><div class="chips" style="margin-bottom:12px">${occ(e).map(o=>{const k=dk(o),on=k===s;return`<button class="chip st ${on?'on':''}" data-act="ev_sess" data-k="${k}">${on?ms('check'):''}${fDay(o)}</button>`}).join('')}</div>`:'';
 const rows=e.tickets.map(x=>{const l=leftT(e,x,s);return`<div class="ev_trowv"><div style="min-width:0"><div class="t-body-l">${esc(tName(x))}</div><div class="t-body-s ${l<=5?'ev_low':'muted'} num">${l<=0?t('ev_soldOut'):t('ev_left',{n:l})}</div></div><div class="t-title-s num">${price(x.price)}</div></div>`}).join('');
 let cta;
 if(draft)cta=`<button class="btn filled block" disabled>${t('ev_getTickets')}</button>`;
 else if(mine.length)cta=`<div class="ev_note ok">${ms('check_circle')}<span>${t('ev_youHave',{n:mine.reduce((a,o)=>a+qty(o),0)})}</span></div><button class="btn tonal block has-icon st" data-act="ev_ticket" data-id="${mine[0].id}">${ms('confirmation_number')}${t('ev_viewTicket')}</button>${left>0?`<button class="btn text block st" data-act="ev_buy" data-id="${e.id}">${t('ev_getTickets')}</button>`:''}`;
 else if(left<=0)cta=myW?`<div class="ev_note">${ms('hourglass_top')}<span>${t('ev_onWait')}</span></div><button class="btn outlined block st" data-act="ev_waitLeave" data-id="${myW.id}">${t('ev_leaveWait')}</button>`:`<div class="ev_note warn">${ms('info')}<span>${t('ev_full')}</span></div><button class="btn filled block has-icon st" data-act="ev_wait" data-id="${e.id}">${ms('hourglass_top')}${t('ev_joinWait')}</button>`;
 else cta=`<button class="btn filled block st" data-act="ev_buy" data-id="${e.id}">${priceRange(e)===t('ev_free')?t('ev_register'):t('ev_getTickets')}</button>`;
 return MH.deptHead(t('mod_events'),'ev_tab',st.tab)+
 (draft?`<div class="ev_note warn" style="margin-bottom:12px">${ms('edit_note')}<span>${t('ev_draftNote')}</span></div>`:'')+
 `<div class="ev-art cat-${e.cat} ev_hero">${dateBox(d)}<span style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end"><span class="ev-cat">${esc(catName(e.cat))}</span>${e.repeat==='weekly'?`<span class="ev-cat">${t('ev_weekly')}</span>`:''}</span></div>
 <div class="ev_cols"><div style="min-width:0">
  <h1 class="t-headline ev_h">${esc(L(e.title))}</h1>
  <div class="ev_hostl"><span class="lead pri">${ms('record_voice_over')}</span><div><div class="t-body-s muted">${t('ev_hostedBy')}</div><div class="t-title-s">${esc(L(e.host))}</div></div></div>
  ${kv('event',t('ev_when'),`${fFull(d)}<br><span class="muted num">${fTime(d)} – ${fTime(endOf(e,d))}${e.repeat==='weekly'?' · '+esc(repeatTxt(e)):''}</span>`)}
  ${kv('location_on',t('ev_where'),esc(L(e.loc))+`<br><span class="muted">${t('masjid')}</span>`)}
  ${e.seat!=='open'?kv('chair',t('ev_seating'),t('ev_seat_'+e.seat)):''}
  ${kv('groups',t('ev_capacity'),`<span class="num">${t('ev_left2',{a:left,b:capAll(e)})}</span><div class="bar thick" style="margin-top:6px;max-width:280px"><i style="width:${Math.min(100,(capAll(e)-left)/capAll(e)*100)}%"></i></div>`)}
  <div class="divider"></div><h2 class="t-title-m ev_h">${t('ev_about')}</h2><p class="t-body-l muted" style="margin:6px 0 0;white-space:pre-line">${esc(L(e.desc))}</p>
 </div>
 <aside class="card outlined ev_side"><h2 class="t-title-m ev_h" style="margin-bottom:8px">${t('ev_tickets')}</h2>${sess}<div class="ev_tlist">${rows}</div>
  <div style="display:grid;gap:8px;margin-top:16px">${cta}</div>
  <div class="btn-row" style="margin-top:8px;justify-content:center"><button class="btn text has-icon st" data-act="ev_cal" data-id="${e.id}">${ms('calendar_add_on')}${t('ev_addCal')}</button><button class="btn text has-icon st" data-act="ev_admin" data-id="${e.id}">${ms('settings')}${t('ev_manageThis')}</button></div>
 </aside></div>`}

/* ---------- checkout ---------- */
function coDlg(errs={}){const c=st.co,e=evOf(c.ev),d=sessDate(e,c.sess);
 const sum=e.tickets.filter(x=>c.q[x.id]).map(x=>`<div class="ev_line"><span>${c.q[x.id]} × ${esc(tName(x))}</span><span class="num">${price(x.price*c.q[x.id])}</span></div>`).join('');
 const n=Object.values(c.q).reduce((a,b)=>a+b,0),tot=e.tickets.reduce((a,x)=>a+(c.q[x.id]||0)*x.price,0);
 const top=`<div class="phone-note"><span class="datebox"><b class="num">${d.getDate()}</b><small>${fMon(d)}</small></span><div style="min-width:0"><div class="t-title-s">${esc(L(e.title))}</div><div class="t-body-m muted">${fDay(d)} · ${fTime(d)} · ${esc(L(e.loc))}</div></div></div>`;
 if(c.step===1){
  const rows=e.tickets.map(x=>{const l=leftT(e,x,c.sess),v=c.q[x.id]||0,mx=Math.min(10,l);
   return`<div class="ev_trowv"><div style="min-width:0"><div class="t-body-l">${esc(tName(x))}</div><div class="t-body-m muted num">${price(x.price)} · ${l<=0?t('ev_soldOut'):t('ev_left',{n:l})}</div></div>
   ${l<=0?`<span class="tag bad">${t('ev_soldOut')}</span>`:`<div class="stepper ev_step"><button class="icon-btn st" data-act="ev_qty" data-t="${x.id}" data-d="-1" ${v<=0?'disabled':''} aria-label="${t('ev_less')}: ${esc(tName(x))}">${ms('remove')}</button><b class="num" aria-live="polite">${v}</b><button class="icon-btn st" data-act="ev_qty" data-t="${x.id}" data-d="1" ${v>=mx?'disabled':''} aria-label="${t('ev_more')}: ${esc(tName(x))}">${ms('add')}</button></div>`}</div>`}).join('');
  return openDlg(head(t('ev_selTickets'))+`<div class="dlg-body num">${top}${errs.none?`<div class="ev_note bad" role="alert">${ms('error')}<span>${t('ev_pickOne')}</span></div>`:''}<div class="ev_tlist">${rows}</div><div class="t-body-s muted" style="margin-top:8px">${t('ev_maxPer')}</div></div>
  <div class="dlg-foot num ev_cofoot"><div class="ev_cotot"><div class="t-body-s muted num">${t('ev_nTickets',{n})}</div><div class="t-title-m num">${price(tot)}</div></div><button class="btn filled st" data-act="ev_next">${t('ev_next')}</button></div>`)}
 const secs=SEATS[e.seat];
 openDlg(head(t('ev_yourInfo'),'arrow_back','ev_coBack')+`<div class="dlg-body num">${top}<form class="form" novalidate onsubmit="return false">
  <label class="tf ${errs.name?'err':''}"><input id="ev_coName" ${dd('co','name')} value="${esc(c.name)}" autocomplete="name" data-autofocus><span class="lbl">${t('ev_name')}</span>${errHelp(errs.name,'ev_nameErr')}</label>
  <label class="tf ${errs.email?'err':''}"><input id="ev_coEmail" type="email" ${dd('co','email')} value="${esc(c.email)}" autocomplete="email"><span class="lbl">${t('ev_email')}</span>${errHelp(errs.email,'ev_emailErr',t('ev_emailHelp'))}</label>
  <label class="tf"><input type="tel" ${dd('co','phone')} value="${esc(c.phone)}" autocomplete="tel"><span class="lbl">${t('ev_phone')}</span></label>
  ${secs.length?`<div><div class="t-label-l ${errs.sec?'ev_errT':''}" style="margin-bottom:8px">${t('ev_section')}</div><div class="seg full" role="radiogroup" aria-label="${t('ev_section')}">${secs.map(k=>`<button type="button" class="st ${c.sec===k?'on':''}" data-act="ev_sec" data-v="${k}" role="radio" aria-checked="${c.sec===k}">${c.sec===k?ms('check'):''}${t('ev_sec_'+k)}</button>`).join('')}</div>${errs.sec?`<div class="t-body-s ev_errT" style="padding:4px 16px 0">${t('ev_secErr')}</div>`:''}</div>`:''}
  ${tot>0?`<div><div class="t-label-l" style="margin-bottom:8px">${t('ev_payment')}</div><div class="seg full" role="group" aria-label="${t('ev_payment')}">${['card','door'].map(k=>`<button type="button" class="st ${c.pay===k?'on':''}" data-act="ev_pay" data-v="${k}" aria-pressed="${c.pay===k}">${c.pay===k?ms('check'):''}${t(k==='card'?'ev_payCard':'ev_payDoor')}</button>`).join('')}</div><div class="t-body-s muted" style="padding:4px 16px 0">${t('ev_payNote')}</div></div>`:''}
  <div class="card ev_sum"><div class="t-title-s" style="margin-bottom:6px">${t('ev_summary')}</div>${sum}<div class="divider" style="margin:8px 0"></div><div class="ev_line t-title-m"><span>${t('ev_total')}</span><span class="num">${price(tot)}</span></div></div>
 </form></div><div class="dlg-foot num"><button class="btn text st" data-act="ev_coBack">${t('ev_back')}</button><button class="btn filled st" data-act="ev_place">${tot>0&&c.pay==='card'?t('ev_placeOrder')+' · '+money(tot):t('ev_register')}</button></div>`)}

/* ---------- ticket / order dialogs ---------- */
function ticketDlg(id,fresh){const o=st.orders.find(x=>x.id===id),e=evOf(o.ev),d=sessDate(e,o.sess),ok=o.st==='ok';
 openDlg(head(t('ev_mine'))+`<div class="dlg-body num">${fresh?`<div class="success-ic">${ms('check','fill')}</div><div class="t-headline" style="text-align:center">${t('ev_youreIn')}</div><p class="t-body-m muted" style="text-align:center;margin:4px 0 20px">${esc(t('ev_sentTo',{e:o.email}))}</p>`:''}
  <div class="ticket"><div class="ticket-top"><div class="t-label-m muted">${t('masjid')}</div><div class="t-title-l" style="margin-top:4px">${esc(L(e.title))}</div><div class="t-body-m muted" style="margin-top:4px">${fDay(d)} · ${fTime(d)} · ${esc(L(e.loc))}</div>${ok?'':`<span class="tag bad" style="margin-top:8px">${t('ev_cancelled')}</span>`}</div>
  <div class="ticket-cut"></div><div class="ticket-bottom">${ok?qr(o.code):''}<div class="t-title-m">${esc(L(o.name))}</div><div class="t-body-m muted num">${esc(o.code)}</div>
   <div class="t-body-m" style="text-align:center">${esc(itemsTxt(e,o))}${o.sec?' · '+t('ev_sec_'+o.sec):''}</div>
   <span class="tag ${o.pay==='door'?'warn':'neutral'} num">${o.total?(o.pay==='door'?t('ev_dueDoor'):t('ev_paid'))+' '+money(o.total):t('ev_free')}</span></div></div>
  ${ok?`<button class="btn text st ev_danger" style="margin-top:12px" data-act="ev_cancelAsk" data-id="${o.id}">${t('ev_cancelReg')}</button>`:''}
 </div><div class="dlg-foot num">${ok?`<button class="btn outlined has-icon st" data-act="ev_cal" data-id="${e.id}">${ms('calendar_add_on')}${t('ev_addCal')}</button>`:''}<button class="btn filled st" data-act="closeDlg">${t('ev_done')}</button></div>`)}
function cancelDlg(id,admin){const o=st.orders.find(x=>x.id===id);
 openDlg(head(t('ev_cancelQ'))+`<div class="dlg-body num"><p class="t-body-l" style="margin:0 0 8px">${esc(L(o.name))} · ${esc(o.code)}</p><p class="t-body-m muted" style="margin:0">${t('ev_cancelNote',{n:qty(o)})}${o.total&&o.pay==='card'?' '+t('ev_refundNote',{m:money(o.total)}):''}</p></div>
 <div class="dlg-foot num"><button class="btn text st" data-act="${admin?'ev_order':'ev_ticket'}" data-id="${o.id}">${t('ev_keep')}</button><button class="btn filled st ev_dangerBtn" data-act="ev_cancel" data-id="${o.id}" data-admin="${admin?1:''}">${t(admin?'ev_refund':'ev_cancelReg')}</button></div>`)}
function orderDlg(id){const o=st.orders.find(x=>x.id===id),e=evOf(o.ev),d=sessDate(e,o.sess),ok=o.st==='ok';
 openDlg(head(t('ev_orderDetails'))+`<div class="dlg-body num"><div style="display:flex;gap:16px;align-items:center;margin-bottom:8px"><span class="avatar">${esc(initials(L(o.name)))}</span><div style="min-width:0"><div class="t-title-m">${esc(L(o.name))}</div><div class="t-body-m muted ev_ell">${esc(o.email)}</div></div></div>
  ${kv('confirmation_number',t('ev_order'),`<span class="num">${esc(o.code)}</span> · ${esc(itemsTxt(e,o))}`)}
  ${kv('event',t('ev_when'),fFull(d))}
  ${o.sec?kv('chair',t('ev_seating'),t('ev_sec_'+o.sec)):''}
  ${kv('payments',t('ev_payment'),o.total?(o.pay==='door'?t('ev_dueDoor'):t('ev_paid'))+' '+money(o.total):t('ev_free'))}
  ${kv('how_to_reg',t('ev_status'),!ok?t('ev_cancelled'):o.in?t('ev_checkedIn'):t('ev_notIn'))}
 </div><div class="dlg-foot num">${ok?`<button class="btn text st ev_danger" data-act="ev_cancelAsk" data-id="${o.id}" data-admin="1">${t('ev_refund')}</button><button class="btn ${o.in?'outlined':'filled'} st" data-act="ev_in" data-id="${o.id}" data-dlg="1">${o.in?t('ev_undo'):t('ev_checkIn')}</button>`:`<button class="btn filled st" data-act="closeDlg">${t('ev_done')}</button>`}</div>`)}
function waitDlg(errs={}){const w=st.wl,e=evOf(w.ev);
 openDlg(head(t('ev_waitT'))+`<div class="dlg-body num"><p class="t-body-m muted" style="margin:0 0 16px">${esc(L(e.title))} · ${fDay(sessDate(e,w.sess))}</p><form class="form" novalidate onsubmit="return false">
  <label class="tf ${errs.name?'err':''}"><input ${dd('w','name')} value="${esc(w.name)}" data-autofocus><span class="lbl">${t('ev_name')}</span>${errHelp(errs.name,'ev_nameErr')}</label>
  <label class="tf ${errs.email?'err':''}"><input type="email" ${dd('w','email')} value="${esc(w.email)}"><span class="lbl">${t('ev_email')}</span>${errHelp(errs.email,'ev_emailErr')}</label>
  <label class="tf">${sel('w','q',[1,2,3,4,5,6].map(n=>[n,t('ev_spots',{n})]),w.q)}<span class="lbl">${t('ev_waitHow')}</span><span class="trail">${ms('arrow_drop_down')}</span></label>
 </form></div><div class="dlg-foot num"><button class="btn text st" data-act="closeDlg">${t('ev_cancel')}</button><button class="btn filled st" data-act="ev_waitJoin">${t('ev_joinWait')}</button></div>`)}
function calDlg(id){const e=evOf(id);
 openDlg(head(t('ev_calT'))+`<div class="dlg-body num"><p class="t-body-m muted" style="margin:0 0 12px">${esc(L(e.title))}${e.repeat==='weekly'?' · '+t('ev_calSeries'):''}</p><div class="list">${['ev_calG','ev_calA','ev_calO'].map(k=>`<button class="li st" data-act="ev_calPick">${`<span class="lead pri">${ms('calendar_month')}</span>`}<span class="grow"><div class="t-body-l">${t(k)}</div></span>${ms('chevron_right','flip muted')}</button>`).join('')}</div></div>`)}

/* ---------- my tickets ---------- */
function myTickets(){const mine=st.orders.filter(o=>o.mine).sort((a,b)=>sessDate(evOf(a.ev),a.sess)-sessDate(evOf(b.ev),b.sess));const ws=st.wait.filter(w=>w.mine);
 const up=mine.filter(o=>o.st==='ok'),cx=mine.filter(o=>o.st!=='ok');
 const row=o=>{const e=evOf(o.ev),d=sessDate(e,o.sess);return MH.listItem({date:d,title:L(e.title),sub:fDay(d)+' · '+fTime(d)+' · '+t('ev_nTickets',{n:qty(o)}),tag:o.st==='ok'?{tone:'ok',label:t('ev_going')}:{tone:'neutral',label:t('ev_cancelled')},act:'ev_ticket',data:{id:o.id}})};
 if(!mine.length&&!ws.length)return`<div class="empty">${ms('confirmation_number')}<p>${t('ev_noTickets')}</p><button class="btn tonal st" data-act="ev_tab" data-v="discover">${t('ev_findEvents')}</button></div>`;
 return(up.length?`<div class="section-h"><h2 class="t-title-m ev_h">${t('ev_upcoming')}</h2></div><div class="list">${up.map(row).join('')}</div>`:'')+
 (ws.length?`<section class="section"><div class="section-h"><h2 class="t-title-m ev_h">${t('ev_waitlists')}</h2></div><div class="list">${ws.map(w=>{const e=evOf(w.ev),d=sessDate(e,w.sess);return MH.listItem({date:d,title:L(e.title),sub:t('ev_spots',{n:w.q}),tag:{tone:'warn',label:t('ev_onWaitN')},act:'ev_open',data:{id:e.id}})}).join('')}</div></section>`:'')+
 (cx.length?`<section class="section"><div class="section-h"><h2 class="t-title-m ev_h">${t('ev_past')}</h2></div><div class="list">${cx.map(row).join('')}</div></section>`:'')}

/* ---------- organizer: dashboard ---------- */
function dashboard(){const pub=st.events.filter(e=>e.status==='published'),dr=st.events.filter(e=>e.status!=='published');
 const regs=pub.reduce((a,e)=>a+soldAll(e),0),sales=pub.reduce((a,e)=>a+salesOf(e),0),wl=st.wait.length;
 const list=(st.mfil==='all'?st.events:st.mfil==='pub'?pub:dr).slice().sort((a,b)=>nextOcc(a)-nextOcc(b));
 const chip=(k,l,n)=>`<button class="chip st ${st.mfil===k?'on':''}" data-act="ev_mfil" data-v="${k}">${st.mfil===k?ms('check'):''}${l} <span class="num muted">${n}</span></button>`;
 return MH.tiles([['confirmation_number',regs,t('ev_regs')],['payments',money(sales),t('ev_sales')],['event_available',pub.length,t('ev_published')],['hourglass_top',wl,t('ev_onWaitN')]])+
 `<div class="chips" style="margin:20px 0 12px">${chip('all',t('ev_all'),st.events.length)}${chip('pub',t('ev_published'),pub.length)}${chip('draft',t('ev_drafts'),dr.length)}</div>
 <div class="list">${list.map(e=>{const d=nextOcc(e),s=e.repeat==='weekly'?dk(d):undefined,so=soldAll(e,s),cap=capAll(e),left=leftAll(e,s);
  const tag=e.status!=='published'?`<span class="tag neutral">${t('ev_draft')}</span>`:left<=0?`<span class="tag bad">${t('ev_soldOut')}</span>`:`<span class="tag ok">${t('ev_published')}</span>`;
  return`<button class="li st" data-act="ev_admin" data-id="${e.id}"><span class="datebox"><b class="num">${d.getDate()}</b><small>${fMon(d)}</small></span><span class="grow"><div class="t-body-l">${esc(L(e.title))}</div><div class="t-body-m muted num">${t('ev_regOf',{a:so,b:cap})}${salesOf(e)?' · '+money(salesOf(e)):''}${e.repeat==='weekly'?' · '+t('ev_weekly'):''}</div><div class="bar" style="margin-top:6px;max-width:260px"><i style="width:${Math.min(100,so/cap*100)}%"></i></div></span>${tag}</button>`}).join('')||`<div class="empty">${t('ev_noEvents')}</div>`}</div>`}

/* ---------- organizer: event admin ---------- */
function attList(){const e=evOf(st.id),s=curSess(e),q=st.aq.trim().toLowerCase();
 const os=ordersOf(e,s).slice().reverse().filter(o=>(st.afil==='all'||(st.afil==='in')===o.in)&&(!q||[L(o.name),o.name.en||'',o.name.ar||'',o.email,o.code].join(' ').toLowerCase().includes(q)));
 return os.map(o=>`<div class="li ev_arow"><button class="ev_amain st" data-act="ev_order" data-id="${o.id}"><span class="avatar">${esc(initials(L(o.name)))}</span><span class="grow"><div class="t-body-l ev_ell">${esc(L(o.name))}</div><div class="t-body-m muted ev_ell num">${esc(itemsTxt(e,o))}${o.sec?' · '+t('ev_sec_'+o.sec):''} · ${esc(o.code)}</div></span></button>
  <button class="btn ${o.in?'ev_inOn':'outlined'} ev_inbtn st" data-act="ev_in" data-id="${o.id}" aria-pressed="${o.in}">${ms(o.in?'check_circle':'how_to_reg')}<span class="ev_inl">${o.in?t('ev_checkedIn'):t('ev_checkIn')}</span></button></div>`).join('')||`<div class="empty">${t('ev_noAtt')}</div>`}
function adminPage(){const e=evOf(st.id);if(!e){st.page='list';return listView()}
 const s=curSess(e),os=ordersOf(e,s),so=soldAll(e,s),cap=capAll(e),ci=os.filter(o=>o.in).reduce((a,o)=>a+qty(o),0),ws=waitOf(e,s),pub=e.status==='published',d=sessDate(e,s);
 const sess=e.repeat==='weekly'?`<div class="chips" style="margin-bottom:12px" aria-label="${t('ev_sessions')}">${occ(e).map(o=>{const k=dk(o),on=k===s;return`<button class="chip st ${on?'on':''}" data-act="ev_sess" data-k="${k}">${on?ms('check'):''}${fDay(o)}</button>`}).join('')}</div>`:'';
 const tab=(k,l,n)=>`<button class="tab st ${st.atab===k?'on':''}" data-act="ev_atab" data-v="${k}" role="tab" aria-selected="${st.atab===k}">${l}${n!==undefined?`<span class="count num">${n}</span>`:''}</button>`;
 let body='';
 if(st.atab==='att'){const fc=(k,l)=>`<button class="chip st ${st.afil===k?'on':''}" data-act="ev_afil" data-v="${k}">${st.afil===k?ms('check'):''}${l}</button>`;
  body=`<div class="ev_attbar"><label class="search ev_srch">${ms('search')}<input id="ev_aq" type="search" placeholder="${t('ev_searchAtt')}" value="${esc(st.aq)}" autocomplete="off" aria-label="${t('ev_searchAtt')}"></label><button class="btn tonal has-icon st" data-act="ev_scan">${ms('qr_code_scanner')}${t('ev_scan')}</button></div>
  <div class="chips" style="margin:12px 0">${fc('all',t('ev_all'))}${fc('in',t('ev_checkedIn'))}${fc('out',t('ev_notIn'))}</div><div class="list" id="ev_alist">${attList()}</div>`}
 else if(st.atab==='sales'){const online=os.filter(o=>o.pay==='card').reduce((a,o)=>a+o.total,0),door=os.filter(o=>o.pay==='door').reduce((a,o)=>a+o.total,0);
  body=`<h2 class="t-title-m ev_h" style="margin-bottom:8px">${t('ev_byType')}</h2><div class="list">${e.tickets.map(x=>{const n=soldT(e,x.id,s);return`<div class="li"><span class="lead sq pri">${ms('confirmation_number')}</span><span class="grow"><div class="t-body-l">${esc(tName(x))}</div><div class="t-body-m muted num">${n} / ${x.cap} · ${price(x.price)}</div><div class="bar" style="margin-top:6px;max-width:240px"><i style="width:${Math.min(100,n/x.cap*100)}%"></i></div></span><span class="t-title-m num">${money(n*x.price)}</span></div>`}).join('')}</div>
  <div class="total-row" style="margin-top:12px"><span class="t-title-m">${t('ev_total')}</span><span class="t-title-m num">${money(salesOf(e,s))}</span></div>
  ${salesOf(e,s)?`<div class="section" style="margin-top:20px"><h2 class="t-title-m ev_h" style="margin-bottom:8px">${t('ev_payments')}</h2><div class="mini-stats" style="grid-template-columns:repeat(2,minmax(0,1fr))"><div><b class="num">${money(online)}</b><span>${t('ev_online')}</span></div><div><b class="num">${money(door)}</b><span>${t('ev_atDoor')}</span></div></div></div>`:''}
  ${e.seat!=='open'?`<div class="section" style="margin-top:20px"><h2 class="t-title-m ev_h" style="margin-bottom:8px">${t('ev_bySec')}</h2><div class="mini-stats">${SEATS[e.seat].map(k=>`<div><b class="num">${os.filter(o=>o.sec===k).reduce((a,o)=>a+qty(o),0)}</b><span>${t('ev_sec_'+k)}</span></div>`).join('')}</div></div>`:''}`}
 else body=`<div class="list">${ws.map(w=>`<div class="li"><span class="avatar">${esc(initials(L(w.name)))}</span><span class="grow"><div class="t-body-l ev_ell">${esc(L(w.name))}</div><div class="t-body-m muted ev_ell">${t('ev_spots',{n:w.q})} · ${t('ev_joinedOn',{d:fDay(w.at)})}</div></span><button class="btn tonal ev_inbtn st" data-act="ev_approve" data-id="${w.id}">${ms('how_to_reg')}<span class="ev_inl">${t('ev_approve')}</span></button><button class="icon-btn st" data-act="ev_wremove" data-id="${w.id}" aria-label="${t('ev_remove')}" title="${t('ev_remove')}">${ms('close')}</button></div>`).join('')||`<div class="empty">${t('ev_noWait')}</div>`}</div>`;
 return MH.deptHead(`<h1 class="ev_h">${esc(L(e.title))}</h1>`,'ev_tab','manage')+
 `<div class="ev_meta">${pub?`<span class="tag ok">${t('ev_published')}</span>`:`<span class="tag neutral">${t('ev_draft')}</span>`}<span class="t-body-m muted">${fFull(d)} · ${fTime(d)}${e.repeat==='weekly'?' · '+esc(repeatTxt(e)):''}</span></div>
 <div class="btn-row" style="margin:12px 0 16px">${pub?'':`<button class="btn filled has-icon st" data-act="ev_pub" data-id="${e.id}">${ms('publish')}${t('ev_publish')}</button>`}<button class="btn tonal has-icon st" data-act="ev_edit" data-id="${e.id}">${ms('edit')}${t('ev_edit')}</button><button class="btn outlined has-icon st" data-act="ev_msg" data-id="${e.id}">${ms('mail')}${t('ev_message')}</button><button class="btn outlined has-icon st" data-act="ev_dup" data-id="${e.id}">${ms('content_copy')}${t('ev_duplicate')}</button><button class="btn text has-icon st" data-act="ev_open" data-id="${e.id}">${ms('visibility')}${t('ev_viewPage')}</button>${pub?`<button class="btn text st" data-act="ev_unpub" data-id="${e.id}">${t('ev_unpublish')}</button>`:''}</div>
 ${sess}<div class="mini-stats"><div><b class="num">${so}<small class="muted">/${cap}</small></b><span>${t('ev_regs')}</span></div><div><b class="num">${ci}</b><span>${t('ev_checkedIn')}</span></div><div><b class="num">${money(salesOf(e,s))}</b><span>${t('ev_sales')}</span></div></div>
 <div class="bar thick"><i style="width:${Math.min(100,so/cap*100)}%"></i></div>
 <div class="tabs" role="tablist" style="margin-top:20px">${tab('att',t('ev_attendees'),os.length)}${tab('sales',t('ev_sales'))}${tab('wait',t('ev_waitlist'),ws.length)}</div>${body}`}

/* ---------- create / edit ---------- */
function toDraft(e,dup){const end=endOf(e,e.start);return{id:dup?null:e.id,dup:!!dup,status:dup?'draft':e.status,title:dup?t('ev_copy',{t:L(e.title)}):L(e.title),cat:e.cat,date:isoD(dup?new Date(e.start.getTime()+7*DAY):e.start),time:isoT(e.start),end:isoT(end),repeat:e.repeat,loc:L(e.loc),host:L(e.host),desc:L(e.desc),seat:e.seat,
 tickets:e.tickets.map(x=>({id:dup?null:x.id,name:tName(x),price:String(x.price),cap:String(x.cap)})),orig:dup?null:{title:L(e.title),loc:L(e.loc),host:L(e.host),desc:L(e.desc)}}}
function blank(){return{id:null,status:'draft',title:'',cat:'lectures',date:'',time:'19:00',end:'20:30',repeat:'none',loc:'',host:'',desc:'',seat:'open',tickets:[{id:null,name:t('ev_tGeneral'),price:'0',cap:'100'}],orig:null}}
function editDlg(errs={}){const v=st.draft,e=v.id?evOf(v.id):null,te=errs.t||[];
 const dObj=v.date?new Date(v.date+'T12:00'):TODAY;
 const trows=v.tickets.map((x,i)=>{const sold=e&&x.id?soldT(e,x.id):0,er=te[i]||{};
  return`<div class="ev_trow"><label class="tf ev_tn ${er.name?'err':''}"><input ${dd('t','name',`data-ev-i="${i}"`)} value="${esc(x.name)}"><span class="lbl">${t('ev_tName')}</span>${errHelp(er.name,'ev_tNameErr')}</label>
  <label class="tf ${er.price?'err':''}"><input type="number" min="0" step="1" inputmode="decimal" ${dd('t','price',`data-ev-i="${i}"`)} value="${esc(x.price)}"><span class="lbl">${t('ev_tPrice')}</span>${errHelp(er.price,'ev_tPriceErr')}</label>
  <label class="tf ${er.cap?'err':''}"><input type="number" min="1" inputmode="numeric" ${dd('t','cap',`data-ev-i="${i}"`)} value="${esc(x.cap)}"><span class="lbl">${t('ev_tCap')}</span>${er.cap?`<span class="help">${er.cap===2?t('ev_tCapSold',{n:sold}):t('ev_tCapErr')}</span>`:''}</label>
  <button type="button" class="icon-btn ev_x st" data-act="ev_delT" data-i="${i}" ${sold||v.tickets.length<2?'disabled':''} aria-label="${t('ev_delT')}" title="${sold?t('ev_tSold',{n:sold}):t('ev_delT')}">${ms('delete')}</button></div>`}).join('');
 const hasSales=e&&soldAll(e)>0,pub=v.id&&v.status==='published';
 openDlg(head(v.id?t('ev_editEvent'):t('ev_newEvent'))+`<div class="dlg-body num"><form class="form" novalidate onsubmit="return false" style="padding-top:8px">
  ${v.dup?`<div class="ev_note">${ms('content_copy')}<span>${t('ev_dupNote')}</span></div>`:''}
  ${errs.any?`<div class="ev_note bad" role="alert">${ms('error')}<span>${t('ev_fixFirst')}</span></div>`:''}
  <label class="tf ${errs.title?'err':''}"><input id="ev_fTitle" ${dd('d','title')} value="${esc(v.title)}" data-autofocus><span class="lbl">${t('ev_title')}</span>${errHelp(errs.title,'ev_titleErr')}</label>
  <label class="tf">${sel('d','cat',CATS.map(c=>[c,catName(c)]),v.cat)}<span class="lbl">${t('ev_category')}</span><span class="trail">${ms('arrow_drop_down')}</span></label>
  <label class="tf ${errs.date?'err':''}"><input id="ev_fDate" type="date" ${dd('d','date')} value="${esc(v.date)}"><span class="lbl">${t('ev_date')}</span>${errHelp(errs.date,'ev_dateErr')}</label>
  <div class="row2"><label class="tf"><input type="time" ${dd('d','time')} value="${esc(v.time)}"><span class="lbl">${t('ev_start')}</span></label><label class="tf ${errs.end?'err':''}"><input type="time" ${dd('d','end')} value="${esc(v.end)}"><span class="lbl">${t('ev_end')}</span>${errHelp(errs.end,'ev_endErr')}</label></div>
  <label class="tf">${sel('d','repeat',[['none',t('ev_noRepeat')],['weekly',t('ev_weeklyOn',{d:wday(dObj)})]],v.repeat)}<span class="lbl">${t('ev_repeat')}</span><span class="trail">${ms('arrow_drop_down')}</span></label>
  <label class="tf ${errs.loc?'err':''}"><input ${dd('d','loc')} value="${esc(v.loc)}"><span class="lbl">${t('ev_location')}</span>${errHelp(errs.loc,'ev_locErr')}</label>
  <label class="tf"><input ${dd('d','host')} value="${esc(v.host)}"><span class="lbl">${t('ev_hostF')}</span></label>
  <label class="tf"><textarea ${dd('d','desc')}>${esc(v.desc)}</textarea><span class="lbl">${t('ev_desc')}</span></label>
  <label class="tf">${sel('d','seat',Object.keys(SEATS).map(k=>[k,t('ev_seat_'+k)]),v.seat)}<span class="lbl">${t('ev_seating')}</span><span class="trail">${ms('arrow_drop_down')}</span><span class="help">${t('ev_seatHelp')}</span></label>
  <div><div class="section-h"><div class="t-title-m">${t('ev_ticketTypes')}</div></div>
   ${hasSales?'':`<div class="chips" style="margin-bottom:12px"><span class="t-label-m muted" style="align-self:center">${t('ev_quick')}</span>${['free','ac','fam'].map(k=>`<button type="button" class="chip st" data-act="ev_preset" data-v="${k}">${t(k==='free'?'ev_pFree':k==='ac'?'ev_pAC':'ev_pFam')}</button>`).join('')}</div>`}
   ${errs.none?`<div class="ev_note bad">${ms('error')}<span>${t('ev_tNone')}</span></div>`:''}
   <div class="ev_trows">${trows}</div><div class="t-body-s muted" style="margin:4px 0 8px">${t('ev_freeHint')}</div>
   <button type="button" class="btn text has-icon st" data-act="ev_addT">${ms('add')}${t('ev_addT')}</button></div>
  ${pub?'':`<div class="t-body-s muted">${t('ev_draftRule')}</div>`}
 </form></div><div class="dlg-foot num"><button class="btn text st" data-act="closeDlg">${t('ev_cancel')}</button>${pub?`<button class="btn filled st" data-act="ev_save" data-v="publish">${t('ev_saveChanges')}</button>`:`<button class="btn outlined st" data-act="ev_save" data-v="draft">${t('ev_saveDraft')}</button><button class="btn filled st" data-act="ev_save" data-v="publish">${t('ev_publish')}</button>`}</div>`)}
function validate(v,full){const errs={},e=v.id?evOf(v.id):null;
 if(!v.title.trim())errs.title=1;
 if(full){if(!v.date||(new Date(v.date+'T23:59')<TODAY&&!(e&&isoD(e.start)===v.date)))errs.date=1;
  if(v.end<=v.time)errs.end=1;if(!v.loc.trim())errs.loc=1;if(!v.tickets.length)errs.none=1;
  errs.t=v.tickets.map(x=>{const r={},sold=e&&x.id?soldT(e,x.id):0;if(!x.name.trim())r.name=1;if(x.price===''||isNaN(+x.price)||+x.price<0)r.price=1;if(!(+x.cap>=1))r.cap=1;else if(+x.cap<sold)r.cap=2;return r});
  if(!errs.t.some(r=>Object.keys(r).length))delete errs.t}
 if(Object.keys(errs).length)errs.any=full;return errs}
function save(mode){const v=st.draft,full=mode==='publish'||v.status==='published';const errs=validate(v,full);
 if(Object.keys(errs).filter(k=>k!=='any').length)return editDlg(errs);
 const keep=(o,val,old)=>old!==null&&old!==undefined&&val===old?o:P(val,val);
 const start=v.date?new Date(v.date+'T'+(v.time||'19:00')):new Date(TODAY.getTime()+14*DAY+19*36e5);
 const [eh,em]=(v.end||'20:30').split(':').map(Number),dur=Math.max(30,(eh*60+em)-(start.getHours()*60+start.getMinutes()));
 let e=v.id?evOf(v.id):null;const was=e?e.status:'draft';
 if(!e){e={id:'u'+(++st.seq),title:null,host:null,loc:null,desc:null,tickets:[]};st.events.push(e)}
 const o=v.orig||{};
 Object.assign(e,{cat:v.cat,start,dur,repeat:v.repeat,seat:v.seat,title:keep(e.title,v.title.trim(),o.title),loc:keep(e.loc,v.loc.trim(),o.loc),host:keep(e.host,v.host.trim()||t('masjid'),o.host),desc:keep(e.desc,v.desc.trim(),o.desc),
  status:mode==='publish'?'published':was==='published'?'published':'draft'});
 e.tickets=v.tickets.map((x,i)=>{const old=x.id&&e.tickets.find(y=>y.id===x.id);return{id:x.id||('t'+(++st.seq)),name:old&&tName(old)===x.name?old.name:P(x.name.trim(),x.name.trim()),price:Math.max(0,+x.price||0),cap:Math.max(1,parseInt(x.cap)||1)}});
 closeDlg();st.page='admin';st.id=e.id;st.atab='att';st.sess=null;go('events');
 snack(mode==='publish'?(was==='published'?t('ev_savedMsg'):t('ev_publishedMsg')):t('ev_savedDraft'),mode==='publish'?'event_available':'edit_note')}
const PRESETS={free:()=>[[t('ev_tGeneral'),0,100]],ac:()=>[[t('ev_tAdult'),15,100],[t('ev_tChild'),5,50]],fam:()=>[[t('ev_tAdult'),20,100],[t('ev_tChild'),8,60],[t('ev_tFamily'),55,25]]};

/* ---------- message ---------- */
function audN(e,a){const s=curSess(e),os=ordersOf(e,s);return a==='all'?os.length:a==='notin'?os.filter(o=>!o.in).length:waitOf(e,s).length}
function msgDlg(errs={}){const m=st.msg,e=evOf(m.ev);
 openDlg(head(t('ev_msgT'))+`<div class="dlg-body num"><p class="t-body-m muted" style="margin:0 0 16px">${esc(L(e.title))} · ${fDay(sessDate(e,curSess(e)))}</p><form class="form" novalidate onsubmit="return false">
  <label class="tf ${errs.aud?'err':''}">${sel('m','aud',['all','notin','wait'].map(a=>[a,t('ev_aud_'+a,{n:audN(e,a)})]),m.aud)}<span class="lbl">${t('ev_to')}</span><span class="trail">${ms('arrow_drop_down')}</span>${errHelp(errs.aud,'ev_audErr')}</label>
  <label class="tf ${errs.subj?'err':''}"><input ${dd('m','subj')} value="${esc(m.subj)}" data-autofocus><span class="lbl">${t('ev_subject')}</span>${errHelp(errs.subj,'ev_subjErr')}</label>
  <label class="tf ${errs.body?'err':''}"><textarea ${dd('m','body')} style="height:140px">${esc(m.body)}</textarea><span class="lbl">${t('ev_body')}</span>${errHelp(errs.body,'ev_bodyErr')}</label>
 </form></div><div class="dlg-foot num"><button class="btn text st" data-act="closeDlg">${t('ev_cancel')}</button><button class="btn filled has-icon st" data-act="ev_msgSend">${ms('send','flip')}${t('ev_send')}</button></div>`)}

/* ---------- views ---------- */
function listView(){const mineN=st.orders.filter(o=>o.mine&&o.st==='ok').length+st.wait.filter(w=>w.mine).length;
 const tb=(k,l,n)=>`<button class="tab st ${st.tab===k?'on':''}" data-act="ev_tab" data-v="${k}" role="tab" aria-selected="${st.tab===k}">${l}${n?`<span class="count num">${n}</span>`:''}</button>`;
 return MH.pageHead(`<h1 class="ev_h">${t('mod_events')}</h1>`,`<button class="btn filled has-icon st desk-only" data-act="ev_new">${ms('add')}${t('ev_create')}</button>`)+
 `<div class="tabs" role="tablist">${tb('discover',t('ev_discover'))}${tb('mine',t('ev_mine'),mineN)}${tb('manage',t('ev_manage'))}</div>`+(st.tab==='mine'?myTickets():st.tab==='manage'?dashboard():discover())}
const rerender=()=>{MH.render()};
const openEv=id=>{st.page='event';st.id=id;st.sess=null;closeDlg();go('events')};

register({
 key:'events',icon:'event',core:true,order:10,i18n,
 css:`.ev_h{margin:0}
h1.ev_h:not(.t-headline){font:inherit}
.ev_card{border-radius:12px}
.ev_step .icon-btn{width:48px;height:48px}
.ev_x:disabled,.ev_step .icon-btn:disabled{color:color-mix(in srgb,var(--on-surface) 38%,transparent);cursor:default}
.ev_x:disabled::after,.ev_step .icon-btn:disabled::after{opacity:0!important}
.ev_hero{height:168px;border-radius:12px;margin-bottom:20px;align-items:flex-start}
.ev_cols{display:grid;gap:24px}
@media(min-width:960px){.ev_cols{grid-template-columns:minmax(0,1fr) 340px;align-items:start}.ev_side{position:sticky;top:80px}}
.ev_hostl{display:flex;gap:12px;align-items:center;margin:12px 0 8px}
.ev_tlist{display:grid}
.ev_trowv{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 0;min-height:56px}
.ev_trowv+.ev_trowv{border-top:1px solid var(--outline-variant)}
.ev_low{color:var(--error)}
.ev_note{display:flex;gap:12px;align-items:flex-start;border-radius:12px;padding:12px 16px;background:var(--surface-c);color:var(--on-surface)}
.ev_note.ok{background:var(--primary-container);color:var(--on-primary-container)}
.ev_note.warn{background:var(--warn-container);color:var(--on-warn-container)}
.ev_note.bad{background:var(--error-container);color:var(--on-error-container);margin-bottom:12px}
.ev_note .ms{font-size:20px}
.ev_line{display:flex;justify-content:space-between;gap:12px;padding:4px 0}
.ev_sum{background:var(--surface-c)}
.ev_cofoot{justify-content:space-between;align-items:center}
.ev_errT{color:var(--error)}
.ev_danger{color:var(--error)}
.ev_dangerBtn{background:var(--error)!important;color:var(--on-error)!important}
.ev_ell{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
.ev-card .meta span{min-width:0}
.ev_grp{margin-top:20px}
.ev_meta{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.ev_attbar{display:flex;gap:12px;align-items:center;flex-wrap:wrap}
.ev_srch{flex:1;min-width:220px;height:48px}
.ev_arow{gap:8px}
.ev_amain{display:flex;align-items:center;gap:16px;flex:1;min-width:0;min-height:48px;border:0;background:none;color:inherit;text-align:start;padding:4px;border-radius:12px}
.ev_amain>*{position:relative;z-index:1}
.ev_inbtn{height:40px;padding:0 16px;flex:none}
.ev_inOn{background:var(--primary-container);color:var(--on-primary-container)}
.ev_trow{display:grid;grid-template-columns:minmax(0,1fr) 104px 96px 48px;gap:12px;align-items:start;margin-bottom:16px}
.ev_trow .icon-btn{margin-top:4px}
.mini-stats small{font-size:13px;font-weight:600}
.empty>.ms{font-size:40px;display:block;margin:0 auto 8px}
@media(max-width:599.98px){.ev_trow{grid-template-columns:minmax(0,1fr) minmax(0,1fr) 48px}.ev_tn{grid-column:1/-1}.ev_inl{display:none}.ev_inbtn{width:48px;height:48px;border-radius:24px;padding:0}.ev_hero{height:128px}.ev_srch{min-width:0}.ev_attbar .btn{flex:1}}`,
 view(){return `<div class="num ev_v">${st.page==='event'?evPage():st.page==='admin'?adminPage():listView()}</div>`},
 summary(){const p=published();return t('ev_sumLine',{a:p.length,b:p.reduce((a,e)=>a+soldAll(e),0)})},
 home(){const p=published();const full=p.filter(e=>leftAll(e,curSessK(e,nextOcc(e)))<=0&&waitOf(e).length),dr=st.events.filter(e=>e.status!=='published');
  return{tiles:[{icon:'confirmation_number',value:p.reduce((a,e)=>a+soldAll(e),0),label:t('ev_tileReg'),act:'ev_tab',data:{v:'manage'}}],
   upcoming:p.slice(0,4).map(e=>{const d=nextOcc(e);return{date:d,title:L(e.title),sub:fTime(d)+' · '+L(e.loc),act:'ev_open',data:{id:e.id}}}),
   attention:[...full.map(e=>({icon:'hourglass_top',tone:'md',title:t('ev_attnFull',{t:L(e.title)}),sub:t('ev_attnFullSub',{n:waitOf(e).length}),tag:{tone:'warn',label:t('ev_waitlist')},act:'ev_admin',data:{id:e.id,tab:'wait'}})),
    ...(dr.length?[{icon:'edit_note',tone:'lo',title:t('ev_attnDraft',{n:dr.length}),sub:t('ev_attnDraftSub'),tag:{tone:'neutral',label:t('ev_review')},act:'ev_tab',data:{v:'manage',f:'draft'}}]:[])]}},
 search(q){return st.events.filter(e=>[e.title.en,e.title.ar,e.host.en,e.host.ar,e.loc.en,e.loc.ar,catName(e.cat)].join(' ').toLowerCase().includes(q)).slice(0,5)
  .map(e=>({icon:'event',title:L(e.title),sub:fDay(nextOcc(e))+' · '+(e.status==='published'?catName(e.cat):t('ev_draft')),act:e.status==='published'?'ev_open':'ev_admin',data:{id:e.id}}))},
 create(){return[{icon:'event',label:t('ev_create'),act:'ev_new'}]},
 fab(){if(st.page==='admin')return st.atab==='att'?{icon:'qr_code_scanner',label:t('ev_scan'),act:'ev_scan'}:null;
  if(st.page==='event'){const e=evOf(st.id);if(!e||e.status!=='published')return null;const s=curSess(e),m=mineOf(e,s);
   if(m.length)return{icon:'confirmation_number',label:t('ev_viewTicket'),act:'ev_ticket',data:{id:m[0].id}};
   if(leftAll(e,s)<=0)return waitOf(e,s).some(w=>w.mine)?null:{icon:'hourglass_top',label:t('ev_joinWait'),act:'ev_wait',data:{id:e.id}};
   return{icon:'confirmation_number',label:t('ev_getTickets'),act:'ev_buy',data:{id:e.id}}}
  return{icon:'add',label:t('ev_create'),act:'ev_new'}},
 actions:{
  ev_tab:d=>{st.page='list';st.tab=d.v||'discover';if(d.f)st.mfil=d.f;closeDlg();go('events')},
  ev_cat:d=>{st.cat=d.v;rerender()},
  ev_mfil:d=>{st.mfil=d.v;rerender()},
  ev_open:d=>openEv(d.id),
  ev_sess:d=>{st.sess=d.k;rerender()},
  ev_buy:d=>{const e=evOf(d.id),s=curSess(e);st.co={ev:e.id,sess:s,q:{},step:1,name:ME.name,email:ME.email,phone:'',sec:'',pay:'card'};
   const open=e.tickets.filter(x=>leftT(e,x,s)>0);if(open.length===1)st.co.q[open[0].id]=1;coDlg()},
  ev_qty:d=>{const c=st.co,e=evOf(c.ev),x=e.tickets.find(y=>y.id===d.t);c.q[d.t]=Math.max(0,Math.min(10,leftT(e,x,c.sess),(c.q[d.t]||0)+ +d.d));if(!c.q[d.t])delete c.q[d.t];coDlg()},
  ev_next:()=>{if(!Object.keys(st.co.q).length)return coDlg({none:1});st.co.step=2;coDlg()},
  ev_coBack:()=>{st.co.step=1;coDlg()},
  ev_sec:d=>{st.co.sec=d.v;coDlg()},
  ev_pay:d=>{st.co.pay=d.v;coDlg()},
  ev_place:()=>{const c=st.co,e=evOf(c.ev),errs={};if(!c.name.trim())errs.name=1;if(!EMAIL.test(c.email.trim()))errs.email=1;if(SEATS[e.seat].length&&!c.sec)errs.sec=1;
   if(Object.keys(errs).length)return coDlg(errs);
   const tot=e.tickets.reduce((a,x)=>a+(c.q[x.id]||0)*x.price,0),id='o'+(++st.seq);
   st.orders.push({id,ev:e.id,sess:c.sess,name:c.name.trim(),email:c.email.trim(),items:{...c.q},sec:c.sec,pay:tot?c.pay:'free',total:tot,code:code(id),in:false,st:'ok',mine:true,at:new Date()});
   st.co=null;MH.render();ticketDlg(id,true)},
  ev_ticket:d=>ticketDlg(d.id),
  ev_cancelAsk:d=>cancelDlg(d.id,!!d.admin),
  ev_cancel:d=>{const o=st.orders.find(x=>x.id===d.id);o.st='cancelled';o.in=false;closeDlg();MH.render();snack(o.total&&o.pay==='card'?t('ev_refundedMsg',{m:money(o.total)}):t('ev_cancelledMsg'),'event_busy')},
  ev_order:d=>orderDlg(d.id),
  ev_wait:d=>{const e=evOf(d.id);st.wl={ev:e.id,sess:curSess(e),name:ME.name,email:ME.email,q:'1'};waitDlg()},
  ev_waitJoin:()=>{const w=st.wl,errs={};if(!w.name.trim())errs.name=1;if(!EMAIL.test(w.email.trim()))errs.email=1;if(Object.keys(errs).length)return waitDlg(errs);
   st.wait.push({id:'w'+(++st.seq),ev:w.ev,sess:w.sess,name:w.name.trim(),email:w.email.trim(),q:+w.q,at:new Date(),mine:true});closeDlg();MH.render();snack(t('ev_waitJoined'),'hourglass_top')},
  ev_waitLeave:d=>{st.wait=st.wait.filter(w=>w.id!==d.id);MH.render();snack(t('ev_leftWait'),'hourglass_disabled')},
  ev_cal:d=>calDlg(d.id),
  ev_calPick:()=>{closeDlg();snack(t('ev_calAdded'),'calendar_add_on')},
  ev_new:()=>{st.draft=blank();editDlg()},
  ev_edit:d=>{st.draft=toDraft(evOf(d.id));editDlg()},
  ev_dup:d=>{st.draft=toDraft(evOf(d.id),true);editDlg()},
  ev_addT:()=>{st.draft.tickets.push({id:null,name:'',price:'0',cap:'50'});editDlg();const ins=document.querySelectorAll('#dlg .ev_trow .ev_tn input');ins.length&&ins[ins.length-1].focus()},
  ev_delT:d=>{st.draft.tickets.splice(+d.i,1);editDlg()},
  ev_preset:d=>{st.draft.tickets=PRESETS[d.v]().map(([name,price,cap])=>({id:null,name,price:String(price),cap:String(cap)}));editDlg()},
  ev_save:d=>save(d.v),
  ev_pub:d=>{st.draft=toDraft(evOf(d.id));save('publish')},
  ev_unpub:d=>{evOf(d.id).status='draft';MH.render();snack(t('ev_unpubMsg'),'edit_note')},
  ev_admin:d=>{st.page='admin';st.id=d.id;st.atab=d.tab||'att';st.afil='all';st.aq='';st.sess=null;closeDlg();go('events')},
  ev_atab:d=>{st.atab=d.v;rerender()},
  ev_afil:d=>{st.afil=d.v;rerender()},
  ev_in:d=>{const o=st.orders.find(x=>x.id===d.id);o.in=!o.in;if(d.dlg)closeDlg();MH.render();snack(o.in?t('ev_inMsg',{n:L(o.name)}):t('ev_undoIn'),o.in?'how_to_reg':'undo')},
  ev_scan:()=>{const e=evOf(st.id),o=ordersOf(e,curSess(e)).find(x=>!x.in);if(!o)return snack(t('ev_allIn'));o.in=true;MH.render();snack(t('ev_inMsg',{n:L(o.name)+' · '+t('ev_nTickets',{n:qty(o)})}),'qr_code_scanner')},
  ev_msg:d=>{const e=evOf(d.id);st.msg={ev:e.id,aud:'all',subj:t('ev_msgDefault',{t:L(e.title)}),body:''};msgDlg()},
  ev_msgSend:()=>{const m=st.msg,e=evOf(m.ev),errs={},n=audN(e,m.aud);if(!n)errs.aud=1;if(!m.subj.trim())errs.subj=1;if(!m.body.trim())errs.body=1;if(Object.keys(errs).length)return msgDlg(errs);closeDlg();snack(t('ev_sent',{n}),'send')},
  ev_approve:d=>{const w=st.wait.find(x=>x.id===d.id),e=evOf(w.ev),tk=e.tickets[0],id='o'+(++st.seq);
   st.orders.push({id,ev:e.id,sess:w.sess,name:w.name,email:w.email,items:{[tk.id]:w.q},sec:'',pay:tk.price?'door':'free',total:tk.price*w.q,code:code(id),in:false,st:'ok',mine:w.mine,at:new Date()});
   tk.cap=Math.max(tk.cap,soldT(e,tk.id,w.sess||undefined));st.wait=st.wait.filter(x=>x!==w);MH.render();snack(t('ev_approved',{n:L(w.name)}),'how_to_reg')},
  ev_wremove:d=>{st.wait=st.wait.filter(x=>x.id!==d.id);MH.render();snack(t('ev_removed'),'person_remove')}
 },
 onInput(e){const el=e.target;
  if(el.id==='ev_q'){st.q=el.value;const r=document.getElementById('ev_res');if(r)r.innerHTML=results();return true}
  if(el.id==='ev_aq'){st.aq=el.value;const r=document.getElementById('ev_alist');if(r)r.innerHTML=attList();return true}
  const o=el.dataset&&el.dataset.evO;if(!o)return false;
  const obj=o==='d'?st.draft:o==='t'?st.draft&&st.draft.tickets[+el.dataset.evI]:o==='co'?st.co:o==='m'?st.msg:o==='w'?st.wl:null;
  if(obj)obj[el.dataset.evF]=el.value;
  if(o==='d'&&el.dataset.evF==='date'){const s=document.querySelector('#dlg select[data-ev-f="repeat"]');if(s&&s.options[1]&&el.value)s.options[1].text=t('ev_weeklyOn',{d:wday(new Date(el.value+'T12:00'))})}
  return true},
 onChange(e){return this.onInput(e)}
});
})();
