/* Events module on SQL Connect: discover, ticket types, registration, tickets, waitlist, organizer dashboard, attendees, check-in. */
(function(){
const {register,t,esc,ms,openDlg,closeDlg,head,snack,go,fDay,fFull,fTime,fMon,kv,qr,hash}=MH;
const DAY=864e5;
const loc=()=>MH.lang==='ar'?'ar-u-nu-latn':'en-US';
const wday=d=>new Intl.DateTimeFormat(loc(),{weekday:'long'}).format(d);
const pad=n=>String(n).padStart(2,'0');
const isoD=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const isoT=d=>pad(d.getHours())+':'+pad(d.getMinutes());
const cents=c=>MH.money((c||0)/100);
const CATS=['lectures','youth','sisters','family','fundraiser','dawah'];
const SEATS={open:[],split:['bro','sis'],family:['bro','sis','fam']};
const EMAIL=/^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const uuid=()=>(crypto.randomUUID?crypto.randomUUID():'10000000-1000-4000-8000-100000000000'.replace(/[018]/g,c=>(c^crypto.getRandomValues(new Uint8Array(1))[0]&15>>c/4).toString(16)));
const canEdit=()=>MH.can('events','edit');

/* ---------- strings ---------- */
const TR=[
['mod_events','Events','الفعاليات'],['mod_events_d','Programs, tickets, registrations and check-in','البرامج والتذاكر والتسجيل وتسجيل الحضور'],
['ev_discover','Discover','استكشاف'],['ev_mine','My tickets','تذاكري'],['ev_manage','Manage','الإدارة'],
['ev_create','Create event','إنشاء فعالية'],['ev_newEvent','New event','فعالية جديدة'],['ev_editEvent','Edit event','تعديل الفعالية'],
['ev_search','Search events, speakers, places','ابحث عن فعالية أو متحدث أو مكان'],['ev_all','All','الكل'],
['ev_cat_lectures','Lectures and halaqas','دروس وحلقات'],['ev_cat_youth','Youth','الشباب'],['ev_cat_sisters','Sisters','الأخوات'],['ev_cat_family','Family','العائلة'],['ev_cat_fundraiser','Fundraisers','جمع التبرعات'],['ev_cat_dawah','Dawah','الدعوة'],
['ev_thisWeek','This week','هذا الأسبوع'],['ev_later','Later','لاحقًا'],['ev_noMatch','No events match. Try another word or category.','لا توجد فعاليات مطابقة. جرّب كلمة أو فئة أخرى.'],
['ev_emptyDisc','No upcoming events yet','لا توجد فعاليات قادمة بعد'],['ev_emptyDiscSub','Published events appear here so people can register.','تظهر هنا الفعاليات المنشورة ليتمكن الناس من التسجيل.'],
['ev_emptyMan','No events yet','لا توجد فعاليات بعد'],['ev_emptyManSub','Create your first event, add ticket types, then publish it.','أنشئ فعاليتك الأولى وأضف أنواع التذاكر ثم انشرها.'],
['ev_free','Free','مجاني'],['ev_from','From {p}','ابتداءً من {p}'],['ev_left','{n} left','متبقٍ {n}'],['ev_soldOut','Sold out','نفدت التذاكر'],['ev_going',"You're going",'أنت مسجَّل'],['ev_noTix','No tickets yet','لا تذاكر بعد'],
['ev_weekly','Weekly','أسبوعي'],['ev_weeklyOn','Every {d}','كل {d}'],['ev_noRepeat','Does not repeat','لا يتكرر'],['ev_past','Past','منتهية'],
['ev_when','When','الموعد'],['ev_where','Where','المكان'],['ev_hostedBy','Hosted by','تنظيم'],['ev_seating','Seating','الجلوس'],['ev_capacity','Spots left','الأماكن المتبقية'],['ev_about','About this event','عن الفعالية'],
['ev_seat_open','Open seating','جلوس مفتوح'],['ev_seat_split','Brothers and sisters sections','قسم للإخوة وقسم للأخوات'],['ev_seat_family','Brothers, sisters and family sections','أقسام للإخوة والأخوات والعائلات'],
['ev_sec_bro','Brothers','الإخوة'],['ev_sec_sis','Sisters','الأخوات'],['ev_sec_fam','Family','العائلات'],
['ev_tickets','Tickets','التذاكر'],['ev_getTickets','Get tickets','احصل على التذاكر'],['ev_register','Register','سجِّل'],['ev_joinWait','Join waitlist','انضم إلى قائمة الانتظار'],['ev_viewTicket','View my ticket','عرض تذكرتي'],
['ev_chooseDate','Choose a date','اختر الموعد'],['ev_manageThis','Manage event','إدارة الفعالية'],
['ev_draftNote','Draft. Only organizers can see this page until it is published.','مسودة. لا يرى هذه الصفحة إلا المنظمون حتى تُنشر.'],
['ev_youHave','You have {n} ticket(s) for this date','لديك {n} تذكرة لهذا الموعد'],['ev_onWait',"You're on the waitlist",'أنت في قائمة الانتظار'],
['ev_full','This date is full. Join the waitlist and the organizers will contact you if a spot opens.','هذا الموعد مكتمل. انضم إلى قائمة الانتظار وسيتواصل معك المنظمون إن توفر مكان.'],
['ev_selTickets','Select tickets','اختر التذاكر'],['ev_yourInfo','Your details','بياناتك'],['ev_next','Next','التالي'],['ev_back','Back','رجوع'],
['ev_maxPer','Up to 10 per ticket type','حتى 10 لكل نوع تذكرة'],['ev_pickOne','Choose at least one ticket to continue.','اختر تذكرة واحدة على الأقل للمتابعة.'],
['ev_name','Full name','الاسم الكامل'],['ev_email','Email','البريد الإلكتروني'],['ev_phone','Phone (optional)','الهاتف (اختياري)'],
['ev_nameErr','Enter the name for the tickets.','أدخل الاسم الذي تصدر به التذاكر.'],['ev_emailErr','Enter an email like name@example.com.','أدخل بريدًا مثل name@example.com.'],
['ev_section','Where will you sit?','أين ستجلس؟'],['ev_secErr','Choose a seating section.','اختر قسم الجلوس.'],
['ev_payment','Payment','الدفع'],['ev_payDoorNote','Pay at the door. Online card payment is not connected yet.','الدفع عند الباب، فالدفع الإلكتروني بالبطاقة غير متصل بعد.'],
['ev_summary','Order summary','ملخص الطلب'],['ev_total','Total','الإجمالي'],['ev_nTickets','{n} ticket(s)','{n} تذكرة'],
['ev_youreIn',"You're registered",'تم تسجيلك'],['ev_regSaved','Your registration is saved. Show this QR code at the door. Email confirmations are not connected yet.','حُفظ تسجيلك. أظهر رمز QR هذا عند الباب. رسائل التأكيد بالبريد غير متصلة بعد.'],
['ev_paid','Paid','مدفوع'],['ev_dueDoor','Due at the door','يُدفع عند الباب'],['ev_cancelled','Cancelled','ملغى'],['ev_done','Done','تم'],
['ev_cancelReg','Cancel registration','إلغاء التسجيل'],['ev_cancelQ','Cancel this registration?','هل تريد إلغاء هذا التسجيل؟'],['ev_keep','Keep it','الإبقاء عليه'],
['ev_cancelNote','{n} ticket(s) will be released for others.','سيُتاح {n} تذكرة لغيرك.'],['ev_refundNote','A payment of {m} was recorded. Refund it in person; online refunds are not connected.','سُجّل دفع {m}. أعده يدويًا، فالاسترداد الإلكتروني غير متصل.'],
['ev_cancelledMsg','Registration cancelled','تم إلغاء التسجيل'],
['ev_noTickets','No tickets yet','لا توجد تذاكر بعد'],['ev_noTicketsSub','When you register for an event, your ticket appears here.','عندما تسجّل في فعالية تظهر تذكرتك هنا.'],['ev_findEvents','Find events','استكشف الفعاليات'],['ev_upcoming','Upcoming','القادمة'],['ev_waitlists','Waitlists','قوائم الانتظار'],['ev_cxList','Cancelled','الملغاة'],
['ev_waitT','Join the waitlist','الانضمام إلى قائمة الانتظار'],['ev_waitHow','How many spots do you need?','كم مكانًا تحتاج؟'],['ev_waitJoined',"You're on the waitlist",'أُضفت إلى قائمة الانتظار'],['ev_leaveWait','Leave waitlist','مغادرة قائمة الانتظار'],['ev_leftWait','You left the waitlist','غادرت قائمة الانتظار'],['ev_spots','{n} spot(s)','{n} مكان'],
['ev_regs','Registrations','التسجيلات'],['ev_sales','Sales','المبيعات'],['ev_published','Published','منشورة'],['ev_drafts','Drafts','المسودات'],['ev_draft','Draft','مسودة'],['ev_onWaitN','On waitlist','في الانتظار'],
['ev_regOf','{a} of {b} registered','{a} من {b} مسجّلًا'],['ev_noEvents','No events here yet.','لا توجد فعاليات هنا بعد.'],
['ev_edit','Edit','تعديل'],['ev_duplicate','Duplicate','نسخ'],['ev_viewPage','View page','عرض الصفحة'],['ev_publish','Publish','نشر'],['ev_unpublish','Move to drafts','نقل إلى المسودات'],['ev_message','Message attendees','مراسلة الحضور'],
['ev_attendees','Attendees','الحضور'],['ev_waitlist','Waitlist','قائمة الانتظار'],['ev_messages','Messages','الرسائل'],['ev_checkedIn','Checked in','حضر'],['ev_notIn','Not checked in','لم يحضر بعد'],['ev_checkIn','Check in','تسجيل الحضور'],
['ev_searchAtt','Search name, email or ticket code','ابحث بالاسم أو البريد أو رمز التذكرة'],['ev_inMsg','Checked in: {n}','تم تسجيل حضور: {n}'],['ev_undoIn','Check-in removed','أُلغي تسجيل الحضور'],
['ev_noAtt','No attendees match.','لا يوجد حضور مطابق.'],['ev_noRegs','No registrations yet','لا توجد تسجيلات بعد'],['ev_noRegsSub','People who register for this date appear here for check-in.','يظهر هنا من يسجّل لهذا الموعد لتسجيل حضوره.'],
['ev_noWait','Nobody is waiting','لا أحد في الانتظار'],['ev_noWaitSub','When the event is full, people can join the waitlist.','عند اكتمال الفعالية يمكن للناس الانضمام إلى قائمة الانتظار.'],
['ev_noMsgs','No messages yet','لا توجد رسائل بعد'],['ev_noMsgsSub','Messages you write to attendees are saved here.','تُحفظ هنا الرسائل التي تكتبها للحضور.'],['ev_notSent','Saved, not sent','محفوظة، لم تُرسل'],
['ev_byType','Sales by ticket type','المبيعات حسب نوع التذكرة'],['ev_bySec','Seating sections','أقسام الجلوس'],['ev_payments','Payments','المدفوعات'],['ev_collected','Recorded as paid','مسجّل كمدفوع'],['ev_atDoor','Still due at the door','متبقٍ للتحصيل عند الباب'],
['ev_approve','Give spot','منح مكان'],['ev_approved','Spot given to {n}','مُنح مكان لـ{n}'],['ev_remove','Remove','إزالة'],['ev_removed','Removed from waitlist','أُزيل من قائمة الانتظار'],['ev_joinedOn','Joined {d}','انضم في {d}'],['ev_whichTicket','Which ticket type?','أي نوع تذكرة؟'],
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
['ev_pubNeeds','Add a location and at least one ticket type before publishing.','أضف المكان ونوع تذكرة واحدًا على الأقل قبل النشر.'],
['ev_copy','{t} (copy)','{t} (نسخة)'],['ev_dupNote','Copy of an event. Check the date, then save.','نسخة من فعالية. راجع التاريخ ثم احفظ.'],
['ev_msgT','Message attendees','مراسلة الحضور'],['ev_to','Send to','إرسال إلى'],['ev_aud_all','Everyone registered ({n})','كل المسجلين ({n})'],['ev_aud_notin','Not checked in yet ({n})','من لم يحضر بعد ({n})'],['ev_aud_wait','Waitlist ({n})','قائمة الانتظار ({n})'],
['ev_subject','Subject','الموضوع'],['ev_body','Message','الرسالة'],['ev_subjErr','Add a short subject.','أضف موضوعًا قصيرًا.'],['ev_bodyErr','Write your message.','اكتب رسالتك.'],['ev_audErr','Nobody is in this group yet. Choose another.','لا أحد في هذه المجموعة بعد. اختر غيرها.'],
['ev_saveMsg','Save message','حفظ الرسالة'],['ev_msgNote','Email and SMS sending are not connected yet. The message is saved with its recipient count so you can send it yourself.','إرسال البريد والرسائل النصية غير متصل بعد. تُحفظ الرسالة مع عدد المستلمين لترسلها بنفسك.'],
['ev_msgSaved','Message saved. Sending is not connected yet.','حُفظت الرسالة. الإرسال غير متصل بعد.'],['ev_msgDefault','Reminder: {t}','تذكير: {t}'],['ev_recips','{n} recipient(s)','{n} مستلم'],
['ev_tileReg','Event registrations','تسجيلات الفعاليات'],['ev_sumLine','{a} upcoming · {b} registered','{a} قادمة · {b} مسجّلًا'],['ev_attnFull','{t} is full','{t} مكتملة'],['ev_attnFullSub','{n} people on the waitlist','{n} في قائمة الانتظار'],
['ev_attnDraft','{n} event draft(s) not published','{n} مسودة فعالية لم تُنشر'],['ev_attnDraftSub','Publish so people can register','انشرها ليتمكن الناس من التسجيل'],['ev_review','Review','مراجعة'],
['ev_orderDetails','Registration','التسجيل'],['ev_undo','Undo check-in','إلغاء الحضور'],['ev_status','Status','الحالة'],['ev_code','Ticket code','رمز التذكرة'],
['ev_recordPay','Record payment','تسجيل الدفع'],['ev_payMethod','Paid with','طريقة الدفع'],['ev_pm_cash','Cash','نقدًا'],['ev_pm_card','Card at the door','بطاقة عند الباب'],['ev_pm_check','Check','شيك'],['ev_pm_other','Other','أخرى'],['ev_payRecorded','Payment recorded','سُجّل الدفع'],
['ev_left2','{a} of {b} left','{a} من {b} متبقية'],['ev_sessions','Sessions','الجلسات'],['ev_less','Fewer','إنقاص'],['ev_more','More','زيادة'],['ev_saving','Saving…','جارٍ الحفظ…']
];
const i18n={en:{},ar:{}};TR.forEach(([k,en,ar])=>{i18n.en[k]=en;i18n.ar[k]=ar});

/* ---------- state ---------- */
const blankState=()=>({tab:'discover',page:'list',id:null,cat:'all',q:'',sess:null,atab:'att',afil:'all',aq:'',mfil:'all',co:null,draft:null,msg:null,wl:null,last:null,busy:false});
const st=MH.state.events=blankState();
MH.onOrgChange(()=>{Object.assign(st,blankState())});

/* ---------- data ---------- */
const listL=()=>MH.loader('events.list',()=>MH.db.q('EvListEvents',{}));
const mineL=()=>MH.loader('events.mine',()=>MH.db.q('EvMine',{}));
const attL=id=>MH.loader('events.att.'+id,()=>MH.db.q('EvAttendees',{eventId:id}));
const refresh=()=>{MH.invalidate('events.');MH.render()};
function model(){const l=listL();if(l.status!=='ready'||!l.data)return null;if(l.data.__m)return l.data.__m;
 const evs=(l.data.evEvents||[]).map(e=>({id:e.id,title:e.title,cat:e.category,start:new Date(e.startsAt),end:new Date(e.endsAt),repeat:!!e.repeatWeekly,loc:e.location||'',host:e.host||'',desc:e.description||'',seat:e.seating||'open',status:e.status,
  tickets:(e.ticketTypes||[]).map(x=>({id:x.id,name:x.name,price:x.priceCents,cap:x.capacity,sort:x.sortOrder}))}));
 const m={evs,items:l.data.evRegItems||[],wait:l.data.evWaitlists||[]};Object.defineProperty(l.data,'__m',{value:m,enumerable:false});return m}
const evOf=id=>{const m=model();return m&&m.evs.find(e=>e.id===id)};
function occ(e){if(!e.repeat)return[e.start];const r=[];let d=new Date(e.start),now=Date.now(),dur=e.end-e.start;while(d.getTime()+dur<now)d=new Date(d.getTime()+7*DAY);for(let i=0;i<4;i++)r.push(new Date(d.getTime()+i*7*DAY));return r}
const nextOcc=e=>occ(e)[0];
const sk=d=>isoD(d);
function curSess(e){if(!e.repeat)return null;const ks=occ(e).map(sk);return ks.includes(st.sess)?st.sess:ks[0]}
const sessDate=(e,s)=>e.repeat&&s?(occ(e).find(d=>sk(d)===s)||new Date(s+'T'+isoT(e.start))):e.start;
const isPast=e=>!e.repeat&&e.end<new Date();
const matchS=(e,s,sd)=>s===undefined||!e.repeat||sd===s;
const soldT=(e,tid,s)=>{const m=model();return m?m.items.filter(i=>i.event.id===e.id&&i.ticketType.id===tid&&matchS(e,s,i.registration&&i.registration.sessionDate)).reduce((a,i)=>a+i.quantity,0):0};
const leftT=(e,tk,s)=>Math.max(0,tk.cap-soldT(e,tk.id,s));
const capAll=e=>e.tickets.reduce((a,x)=>a+x.cap,0);
const soldAll=(e,s)=>e.tickets.reduce((a,x)=>a+soldT(e,x.id,s),0);
const leftAll=(e,s)=>e.tickets.reduce((a,x)=>a+leftT(e,x,s),0);
const salesOf=(e,s)=>e.tickets.reduce((a,x)=>a+soldT(e,x.id,s)*x.price,0);
const waitN=(e,s)=>{const m=model();return m?m.wait.filter(w=>w.event.id===e.id&&matchS(e,s,w.sessionDate)).length:0};
const published=()=>{const m=model();return m?m.evs.filter(e=>e.status==='published'&&!isPast(e)).sort((a,b)=>nextOcc(a)-nextOcc(b)):[]};
function mine(){const l=mineL();if(l.status!=='ready')return{regs:[],wait:[]};const d=l.data||{};
 return{regs:(d.evRegistrations||[]).map(r=>({...normReg(r),ev:r.event})),wait:d.evWaitlists||[]}}
const normReg=r=>({id:r.id,name:r.name,email:r.email,phone:r.phone,sec:r.section||'',status:r.status,in:!!r.checkedIn,paidAt:r.paidAt,paidMethod:r.paidMethod,sessionDate:r.sessionDate,at:new Date(r.createdAt),
 items:(r.evRegItems_on_registration||[]).map(i=>({q:i.quantity,tt:i.ticketType}))});
const qty=r=>r.items.reduce((a,i)=>a+i.q,0);
const due=r=>r.items.reduce((a,i)=>a+i.q*(i.tt?i.tt.priceCents:0),0);
const itemsTxt=r=>r.items.map(i=>i.q+' × '+(i.tt?i.tt.name:'')).join(', ');
const nid=id=>String(id).replace(/-/g,'');
const code=id=>'MH-'+(100000+hash(nid(id))%900000);
const myRegsFor=(e,s)=>mine().regs.filter(r=>r.ev&&r.ev.id===e.id&&r.status==='registered'&&(!e.repeat||r.sessionDate===s));
const myWaitFor=(e,s)=>mine().wait.find(w=>w.event.id===e.id&&(!e.repeat||w.sessionDate===s));
function priceRange(e){if(!e.tickets.length)return t('ev_noTix');const ps=e.tickets.map(x=>x.price);const mn=Math.min(...ps),mx=Math.max(...ps);return mx===0?t('ev_free'):mn===mx?cents(mn):mn===0?t('ev_free')+' – '+cents(mx):t('ev_from',{p:cents(mn)})}
const price=c=>c?cents(c):t('ev_free');
const catName=c=>t('ev_cat_'+c);
const dateBox=d=>`<span class="ev-date"><b class="num">${d.getDate()}</b><small>${fMon(d)}</small></span>`;
const errHelp=(on,k)=>on?`<span class="help">${t(k)}</span>`:'';
const dd=(o,f,extra='')=>`data-ev-o="${o}" data-ev-f="${f}" ${extra}`;
const sel=(o,f,opts,v)=>`<select ${dd(o,f)}>${opts.map(([k,l])=>`<option value="${esc(k)}" ${String(k)===String(v)?'selected':''}>${esc(l)}</option>`).join('')}</select>`;
const repeatTxt=e=>e.repeat?t('ev_weeklyOn',{d:wday(e.start)}):'';
const orgName=()=>{const o=MH.org||{};return MH.lang==='ar'&&o.nameAr?o.nameAr:(o.name||'')};
const loadGate=l=>l.status==='error'?MH.errorView(l.error,'ev_retry'):(l.status==='loading'&&!l.data)?MH.loadingView():null;

/* ---------- discover ---------- */
function card(e){const d=nextOcc(e),s=e.repeat?sk(d):undefined,left=leftAll(e,s),going=myRegsFor(e,e.repeat?sk(d):null).length;
 const right=going?`<span class="tag ok">${ms('check_circle')}${t('ev_going')}</span>`:!e.tickets.length?'':left<=0?`<span class="tag bad">${t('ev_soldOut')}</span>`:`<span class="spots num ${left<=10?'low':''}">${t('ev_left',{n:left})}</span>`;
 return `<article class="ev-card ev_card st" role="button" tabindex="0" data-act="ev_open" data-id="${e.id}">
  <div class="ev-art cat-${e.cat}">${dateBox(d)}<span style="display:grid;gap:4px;justify-items:end"><span class="ev-cat">${esc(catName(e.cat))}</span>${e.repeat?`<span class="ev-cat">${t('ev_weekly')}</span>`:''}</span></div>
  <div class="ev-body"><div class="t-title-m">${esc(e.title)}</div>
   <div class="meta">${ms('schedule')}<span class="num">${fDay(d)} · ${fTime(d)}</span></div>
   ${e.loc?`<div class="meta">${ms('location_on')}<span class="ev_ell">${esc(e.loc)}</span></div>`:''}
   <div class="ev-foot"><span class="price num">${priceRange(e)}</span>${right}</div></div></article>`}
function results(){const q=st.q.trim().toLowerCase();const all=published();
 if(!all.length)return MH.emptyView('event',t('ev_emptyDisc'),t('ev_emptyDiscSub'),canEdit()?`<button class="btn filled has-icon st" data-act="ev_new">${ms('add')}${t('ev_create')}</button>`:'');
 const list=all.filter(e=>(st.cat==='all'||e.cat===st.cat)&&(!q||[e.title,e.host,e.loc].join(' ').toLowerCase().includes(q)));
 if(!list.length)return`<div class="empty">${t('ev_noMatch')}</div>`;
 const wk=Date.now()+7*DAY,a=list.filter(e=>nextOcc(e)<wk),b=list.filter(e=>nextOcc(e)>=wk);
 const grp=(k,l)=>l.length?`<section class="ev_grp"><div class="section-h"><h2 class="t-title-m ev_h">${t(k)}</h2><span class="t-label-m muted num">${l.length}</span></div><div class="ev-grid">${l.map(card).join('')}</div></section>`:'';
 return grp('ev_thisWeek',a)+grp('ev_later',b)}
function discover(){
 const chips=['all',...CATS].map(c=>`<button class="chip st ${st.cat===c?'on':''}" data-act="ev_cat" data-v="${c}" aria-pressed="${st.cat===c}">${st.cat===c?ms('check'):''}${c==='all'?t('ev_all'):esc(catName(c))}</button>`).join('');
 return `<label class="search">${ms('search')}<input id="ev_q" type="search" placeholder="${t('ev_search')}" value="${esc(st.q)}" autocomplete="off" aria-label="${t('ev_search')}"></label>
 <div class="chips" style="margin:12px 0 4px">${chips}</div><div id="ev_res">${results()}</div>`}

/* ---------- event page ---------- */
function evPage(){const e=evOf(st.id);if(!e){st.page='list';return listView()}
 const s=curSess(e),d=sessDate(e,s),sU=e.repeat?s:undefined,left=leftAll(e,sU),my=myRegsFor(e,s),myW=myWaitFor(e,s),draft=e.status!=='published';
 const sess=e.repeat?`<div class="t-label-l" style="margin:4px 0 8px">${t('ev_chooseDate')}</div><div class="chips" style="margin-bottom:12px">${occ(e).map(o=>{const k=sk(o),on=k===s;return`<button class="chip st ${on?'on':''}" data-act="ev_sess" data-k="${k}">${on?ms('check'):''}<span class="num">${fDay(o)}</span></button>`}).join('')}</div>`:'';
 const rows=e.tickets.map(x=>{const l=leftT(e,x,sU);return`<div class="ev_trowv"><div style="min-width:0"><div class="t-body-l">${esc(x.name)}</div><div class="t-body-s ${l<=5?'ev_low':'muted'} num">${l<=0?t('ev_soldOut'):t('ev_left',{n:l})}</div></div><div class="t-title-s num">${price(x.price)}</div></div>`}).join('')||`<div class="t-body-m muted">${t('ev_noTix')}</div>`;
 let cta;
 if(draft||!e.tickets.length||isPast(e))cta=`<button class="btn filled block" disabled>${t('ev_getTickets')}</button>`;
 else if(my.length)cta=`<div class="ev_note ok">${ms('check_circle')}<span>${t('ev_youHave',{n:my.reduce((a,r)=>a+qty(r),0)})}</span></div><button class="btn tonal block has-icon st" data-act="ev_ticket" data-id="${my[0].id}">${ms('confirmation_number')}${t('ev_viewTicket')}</button>${left>0?`<button class="btn text block st" data-act="ev_buy" data-id="${e.id}">${t('ev_getTickets')}</button>`:''}`;
 else if(left<=0)cta=myW?`<div class="ev_note">${ms('hourglass_top')}<span>${t('ev_onWait')}</span></div><button class="btn outlined block st" data-act="ev_waitLeave" data-id="${myW.id}">${t('ev_leaveWait')}</button>`:`<div class="ev_note warn">${ms('info')}<span>${t('ev_full')}</span></div><button class="btn filled block has-icon st" data-act="ev_wait" data-id="${e.id}">${ms('hourglass_top')}${t('ev_joinWait')}</button>`;
 else cta=`<button class="btn filled block st" data-act="ev_buy" data-id="${e.id}">${priceRange(e)===t('ev_free')?t('ev_register'):t('ev_getTickets')}</button>`;
 const cap=capAll(e);
 return MH.deptHead(t('mod_events'),'ev_tab',st.tab)+
 (draft?`<div class="ev_note warn" style="margin-bottom:12px">${ms('edit_note')}<span>${t('ev_draftNote')}</span></div>`:'')+
 `<div class="ev-art cat-${e.cat} ev_hero">${dateBox(d)}<span style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end"><span class="ev-cat">${esc(catName(e.cat))}</span>${e.repeat?`<span class="ev-cat">${t('ev_weekly')}</span>`:''}</span></div>
 <div class="ev_cols"><div style="min-width:0">
  <h1 class="t-headline ev_h">${esc(e.title)}</h1>
  ${e.host?`<div class="ev_hostl"><span class="lead pri">${ms('record_voice_over')}</span><div><div class="t-body-s muted">${t('ev_hostedBy')}</div><div class="t-title-s">${esc(e.host)}</div></div></div>`:''}
  ${kv('event',t('ev_when'),`<span class="num">${fFull(d)}</span><br><span class="muted num">${fTime(d)} – ${fTime(new Date(d.getTime()+(e.end-e.start)))}${e.repeat?' · '+esc(repeatTxt(e)):''}</span>`)}
  ${e.loc?kv('location_on',t('ev_where'),esc(e.loc)+`<br><span class="muted">${esc(orgName())}</span>`):''}
  ${e.seat!=='open'?kv('chair',t('ev_seating'),t('ev_seat_'+e.seat)):''}
  ${cap?kv('groups',t('ev_capacity'),`<span class="num">${t('ev_left2',{a:left,b:cap})}</span><div class="bar thick" style="margin-top:6px;max-width:280px"><i style="width:${Math.min(100,(cap-left)/cap*100)}%"></i></div>`):''}
  ${e.desc?`<div class="divider"></div><h2 class="t-title-m ev_h">${t('ev_about')}</h2><p class="t-body-l muted" style="margin:6px 0 0;white-space:pre-line">${esc(e.desc)}</p>`:''}
 </div>
 <aside class="card outlined ev_side"><h2 class="t-title-m ev_h" style="margin-bottom:8px">${t('ev_tickets')}</h2>${sess}<div class="ev_tlist">${rows}</div>
  <div style="display:grid;gap:8px;margin-top:16px">${cta}</div>
  ${canEdit()?`<div class="btn-row" style="margin-top:8px;justify-content:center"><button class="btn text has-icon st" data-act="ev_admin" data-id="${e.id}">${ms('settings')}${t('ev_manageThis')}</button></div>`:''}
 </aside></div>`}

/* ---------- checkout ---------- */
function coDlg(errs={}){const c=st.co,e=evOf(c.ev);if(!e)return closeDlg();const d=sessDate(e,c.sess),sU=e.repeat?c.sess:undefined;
 const sum=e.tickets.filter(x=>c.q[x.id]).map(x=>`<div class="ev_line"><span>${c.q[x.id]} × ${esc(x.name)}</span><span class="num">${price(x.price*c.q[x.id])}</span></div>`).join('');
 const n=Object.values(c.q).reduce((a,b)=>a+b,0),tot=e.tickets.reduce((a,x)=>a+(c.q[x.id]||0)*x.price,0);
 const top=`<div class="phone-note"><span class="datebox"><b class="num">${d.getDate()}</b><small>${fMon(d)}</small></span><div style="min-width:0"><div class="t-title-s">${esc(e.title)}</div><div class="t-body-m muted num">${fDay(d)} · ${fTime(d)}${e.loc?' · '+esc(e.loc):''}</div></div></div>`;
 if(c.step===1){
  const rows=e.tickets.map(x=>{const l=leftT(e,x,sU),v=c.q[x.id]||0,mx=Math.min(10,l);
   return`<div class="ev_trowv"><div style="min-width:0"><div class="t-body-l">${esc(x.name)}</div><div class="t-body-m muted num">${price(x.price)} · ${l<=0?t('ev_soldOut'):t('ev_left',{n:l})}</div></div>
   ${l<=0?`<span class="tag bad">${t('ev_soldOut')}</span>`:`<div class="stepper ev_step"><button class="icon-btn st" data-act="ev_qty" data-t="${x.id}" data-d="-1" ${v<=0?'disabled':''} aria-label="${t('ev_less')}: ${esc(x.name)}">${ms('remove')}</button><b class="num" aria-live="polite">${v}</b><button class="icon-btn st" data-act="ev_qty" data-t="${x.id}" data-d="1" ${v>=mx?'disabled':''} aria-label="${t('ev_more')}: ${esc(x.name)}">${ms('add')}</button></div>`}</div>`}).join('');
  return openDlg(head(t('ev_selTickets'))+`<div class="dlg-body num">${top}${errs.none?`<div class="ev_note bad" role="alert">${ms('error')}<span>${t('ev_pickOne')}</span></div>`:''}<div class="ev_tlist">${rows}</div><div class="t-body-s muted" style="margin-top:8px">${t('ev_maxPer')}</div></div>
  <div class="dlg-foot num ev_cofoot"><div class="ev_cotot"><div class="t-body-s muted num">${t('ev_nTickets',{n})}</div><div class="t-title-m num">${price(tot)}</div></div><button class="btn filled st" data-act="ev_next">${t('ev_next')}</button></div>`)}
 const secs=SEATS[e.seat]||[];
 openDlg(head(t('ev_yourInfo'),'arrow_back','ev_coBack')+`<div class="dlg-body num">${top}<form class="form" novalidate onsubmit="return false">
  <label class="tf ${errs.name?'err':''}"><input id="ev_coName" ${dd('co','name')} value="${esc(c.name)}" autocomplete="name" maxlength="120" data-autofocus><span class="lbl">${t('ev_name')}</span>${errHelp(errs.name,'ev_nameErr')}</label>
  <label class="tf ${errs.email?'err':''}"><input id="ev_coEmail" type="email" ${dd('co','email')} value="${esc(c.email)}" autocomplete="email" maxlength="160"><span class="lbl">${t('ev_email')}</span>${errHelp(errs.email,'ev_emailErr')}</label>
  <label class="tf"><input type="tel" ${dd('co','phone')} value="${esc(c.phone)}" autocomplete="tel" maxlength="40"><span class="lbl">${t('ev_phone')}</span></label>
  ${secs.length?`<div><div class="t-label-l ${errs.sec?'ev_errT':''}" style="margin-bottom:8px">${t('ev_section')}</div><div class="seg full" role="radiogroup" aria-label="${t('ev_section')}">${secs.map(k=>`<button type="button" class="st ${c.sec===k?'on':''}" data-act="ev_sec" data-v="${k}" role="radio" aria-checked="${c.sec===k}">${c.sec===k?ms('check'):''}${t('ev_sec_'+k)}</button>`).join('')}</div>${errs.sec?`<div class="t-body-s ev_errT" style="padding:4px 16px 0">${t('ev_secErr')}</div>`:''}</div>`:''}
  ${tot>0?`<div class="ev_note">${ms('payments')}<span>${t('ev_payDoorNote')}</span></div>`:''}
  <div class="card ev_sum"><div class="t-title-s" style="margin-bottom:6px">${t('ev_summary')}</div>${sum}<div class="divider" style="margin:8px 0"></div><div class="ev_line t-title-m"><span>${t('ev_total')}</span><span class="num">${price(tot)}</span></div></div>
 </form></div><div class="dlg-foot num"><button class="btn text st" data-act="ev_coBack">${t('ev_back')}</button><button class="btn filled st" data-act="ev_place">${t('ev_register')}</button></div>`)}

/* ---------- tickets / registrations ---------- */
function ticketDlg(r,ev,fresh){const d=ev.repeatWeekly&&r.sessionDate?new Date(r.sessionDate+'T'+isoT(new Date(ev.startsAt))):new Date(ev.startsAt),ok=r.status==='registered',dueC=due(r);
 openDlg(head(t('ev_mine'))+`<div class="dlg-body num">${fresh?`<div class="success-ic">${ms('check','fill')}</div><div class="t-headline" style="text-align:center">${t('ev_youreIn')}</div><p class="t-body-m muted" style="text-align:center;margin:4px 0 20px">${t('ev_regSaved')}</p>`:''}
  <div class="ticket"><div class="ticket-top"><div class="t-label-m muted">${esc(orgName())}</div><div class="t-title-l" style="margin-top:4px">${esc(ev.title)}</div><div class="t-body-m muted num" style="margin-top:4px">${fDay(d)} · ${fTime(d)}${ev.location?' · '+esc(ev.location):''}</div>${ok?'':`<span class="tag bad" style="margin-top:8px">${t('ev_cancelled')}</span>`}</div>
  <div class="ticket-cut"></div><div class="ticket-bottom">${ok?qr(nid(r.id)):''}<div class="t-title-m">${esc(r.name)}</div><div class="t-body-m muted num">${code(r.id)}</div>
   <div class="t-body-m" style="text-align:center">${esc(itemsTxt(r))}${r.sec?' · '+t('ev_sec_'+r.sec):''}</div>
   <span class="tag ${dueC&&!r.paidAt?'warn':'neutral'} num">${dueC?(r.paidAt?t('ev_paid'):t('ev_dueDoor'))+' '+cents(dueC):t('ev_free')}</span></div></div>
  ${ok&&!fresh?`<button class="btn text st ev_danger" style="margin-top:12px" data-act="ev_cancelAsk" data-id="${r.id}">${t('ev_cancelReg')}</button>`:''}
 </div><div class="dlg-foot num"><button class="btn filled st" data-act="closeDlg">${t('ev_done')}</button></div>`)}
function findReg(id){const m=mine().regs.find(r=>r.id===id);if(m)return{r:m,ev:m.ev,own:true};
 const e=evOf(st.id);if(e){const a=attL(e.id);if(a.data){const r=(a.data.evRegistrations||[]).find(x=>x.id===id);if(r)return{r:normReg(r),ev:{id:e.id,title:e.title,startsAt:e.start.toISOString(),location:e.loc,repeatWeekly:e.repeat},own:false}}}
 return null}
function cancelDlg(id,admin){const f=findReg(id);if(!f)return;const r=f.r;
 openDlg(head(t('ev_cancelQ'))+`<div class="dlg-body num"><p class="t-body-l" style="margin:0 0 8px">${esc(r.name)} · ${code(r.id)}</p><p class="t-body-m muted" style="margin:0">${t('ev_cancelNote',{n:qty(r)})}${r.paidAt?' '+t('ev_refundNote',{m:cents(due(r))}):''}</p></div>
 <div class="dlg-foot num"><button class="btn text st" data-act="${admin?'ev_order':'ev_ticket'}" data-id="${r.id}">${t('ev_keep')}</button><button class="btn filled st ev_dangerBtn" data-act="ev_cancel" data-id="${r.id}" data-admin="${admin?1:''}">${t('ev_cancelReg')}</button></div>`)}
function orderDlg(id){const f=findReg(id);if(!f)return;const r=f.r,ok=r.status==='registered',dueC=due(r),d=sessDate(evOf(st.id),r.sessionDate);
 openDlg(head(t('ev_orderDetails'))+`<div class="dlg-body num"><div style="display:flex;gap:16px;align-items:center;margin-bottom:8px"><span class="avatar">${esc(MH.initials(r.name))}</span><div style="min-width:0"><div class="t-title-m">${esc(r.name)}</div><div class="t-body-m muted ev_ell">${esc(r.email)}${r.phone?' · '+esc(r.phone):''}</div></div></div>
  ${kv('confirmation_number',t('ev_code'),`<span class="num">${code(r.id)}</span> · ${esc(itemsTxt(r))}`)}
  ${kv('event',t('ev_when'),`<span class="num">${fFull(d)}</span>`)}
  ${r.sec?kv('chair',t('ev_seating'),t('ev_sec_'+r.sec)):''}
  ${kv('payments',t('ev_payment'),dueC?(r.paidAt?t('ev_paid')+' '+cents(dueC)+' · '+t('ev_pm_'+(r.paidMethod||'other')):t('ev_dueDoor')+' '+cents(dueC)):t('ev_free'))}
  ${kv('how_to_reg',t('ev_status'),!ok?t('ev_cancelled'):r.in?t('ev_checkedIn'):t('ev_notIn'))}
  ${ok&&dueC&&!r.paidAt?`<div class="divider"></div><div class="ev_payrow"><label class="tf"><select id="ev_pm">${['cash','card','check','other'].map(k=>`<option value="${k}">${t('ev_pm_'+k)}</option>`).join('')}</select><span class="lbl">${t('ev_payMethod')}</span><span class="trail">${ms('arrow_drop_down')}</span></label><button class="btn tonal st" data-act="ev_pay" data-id="${r.id}">${t('ev_recordPay')}</button></div>`:''}
 </div><div class="dlg-foot num">${ok?`<button class="btn text st ev_danger" data-act="ev_cancelAsk" data-id="${r.id}" data-admin="1">${t('ev_cancelReg')}</button><button class="btn ${r.in?'outlined':'filled'} st" data-act="ev_in" data-id="${r.id}" data-v="${r.in?'':'1'}" data-dlg="1">${r.in?t('ev_undo'):t('ev_checkIn')}</button>`:`<button class="btn filled st" data-act="closeDlg">${t('ev_done')}</button>`}</div>`)}
function waitDlg(errs={}){const w=st.wl,e=evOf(w.ev);
 openDlg(head(t('ev_waitT'))+`<div class="dlg-body num"><p class="t-body-m muted" style="margin:0 0 16px">${esc(e.title)} · ${fDay(sessDate(e,w.sess))}</p><form class="form" novalidate onsubmit="return false">
  <label class="tf ${errs.name?'err':''}"><input ${dd('w','name')} value="${esc(w.name)}" maxlength="120" data-autofocus><span class="lbl">${t('ev_name')}</span>${errHelp(errs.name,'ev_nameErr')}</label>
  <label class="tf ${errs.email?'err':''}"><input type="email" ${dd('w','email')} value="${esc(w.email)}" maxlength="160"><span class="lbl">${t('ev_email')}</span>${errHelp(errs.email,'ev_emailErr')}</label>
  <label class="tf">${sel('w','q',[1,2,3,4,5,6].map(n=>[n,t('ev_spots',{n})]),w.q)}<span class="lbl">${t('ev_waitHow')}</span><span class="trail">${ms('arrow_drop_down')}</span></label>
 </form></div><div class="dlg-foot num"><button class="btn text st" data-act="closeDlg">${t('ev_cancel')}</button><button class="btn filled st" data-act="ev_waitJoin">${t('ev_joinWait')}</button></div>`)}

/* ---------- my tickets ---------- */
function myTickets(){const l=mineL();const g=loadGate(l);if(g)return g;const m=mine();
 const regs=m.regs.filter(r=>r.ev).sort((a,b)=>new Date(a.ev.startsAt)-new Date(b.ev.startsAt));
 const up=regs.filter(r=>r.status==='registered'),cx=regs.filter(r=>r.status!=='registered');
 const when=r=>r.ev.repeatWeekly&&r.sessionDate?new Date(r.sessionDate+'T'+isoT(new Date(r.ev.startsAt))):new Date(r.ev.startsAt);
 const row=r=>{const d=when(r);return`<button class="li st" data-act="ev_ticket" data-id="${r.id}"><span class="datebox"><b class="num">${d.getDate()}</b><small>${fMon(d)}</small></span><span class="grow"><div class="t-body-l">${esc(r.ev.title)}</div><div class="t-body-m muted num">${fDay(d)} · ${fTime(d)} · ${t('ev_nTickets',{n:qty(r)})}</div></span>${r.status==='registered'?`<span class="tag ok">${t('ev_going')}</span>`:`<span class="tag neutral">${t('ev_cancelled')}</span>`}</button>`};
 const ws=m.wait.map(w=>({w,e:evOf(w.event.id)})).filter(x=>x.e);
 if(!regs.length&&!ws.length)return MH.emptyView('confirmation_number',t('ev_noTickets'),t('ev_noTicketsSub'),`<button class="btn tonal st" data-act="ev_tab" data-v="discover">${t('ev_findEvents')}</button>`);
 return(up.length?`<div class="section-h"><h2 class="t-title-m ev_h">${t('ev_upcoming')}</h2></div><div class="list">${up.map(row).join('')}</div>`:'')+
 (ws.length?`<section class="section"><div class="section-h"><h2 class="t-title-m ev_h">${t('ev_waitlists')}</h2></div><div class="list">${ws.map(({w,e})=>{const d=sessDate(e,w.sessionDate);return`<button class="li st" data-act="ev_open" data-id="${e.id}"><span class="datebox"><b class="num">${d.getDate()}</b><small>${fMon(d)}</small></span><span class="grow"><div class="t-body-l">${esc(e.title)}</div><div class="t-body-m muted num">${t('ev_spots',{n:w.quantity})}</div></span><span class="tag warn">${t('ev_onWaitN')}</span></button>`}).join('')}</div></section>`:'')+
 (cx.length?`<section class="section"><div class="section-h"><h2 class="t-title-m ev_h">${t('ev_cxList')}</h2></div><div class="list">${cx.map(row).join('')}</div></section>`:'')}

/* ---------- organizer dashboard ---------- */
function dashboard(){const m=model(),evs=m.evs;
 if(!evs.length)return MH.emptyView('event',t('ev_emptyMan'),t('ev_emptyManSub'),`<button class="btn filled has-icon st" data-act="ev_new">${ms('add')}${t('ev_create')}</button>`);
 const pub=evs.filter(e=>e.status==='published'),dr=evs.filter(e=>e.status!=='published');
 const regs=pub.reduce((a,e)=>a+soldAll(e),0),sales=pub.reduce((a,e)=>a+salesOf(e),0),wl=m.wait.length;
 const list=(st.mfil==='all'?evs:st.mfil==='pub'?pub:dr).slice().sort((a,b)=>(isPast(a)-isPast(b))||(nextOcc(a)-nextOcc(b)));
 const chip=(k,l,n)=>`<button class="chip st ${st.mfil===k?'on':''}" data-act="ev_mfil" data-v="${k}" aria-pressed="${st.mfil===k}">${st.mfil===k?ms('check'):''}${l} <span class="num muted">${n}</span></button>`;
 return MH.tiles([['confirmation_number',regs,t('ev_regs')],['payments',cents(sales),t('ev_sales')],['event_available',pub.length,t('ev_published')],['hourglass_top',wl,t('ev_onWaitN')]])+
 `<div class="chips" style="margin:20px 0 12px">${chip('all',t('ev_all'),evs.length)}${chip('pub',t('ev_published'),pub.length)}${chip('draft',t('ev_drafts'),dr.length)}</div>
 <div class="list">${list.map(e=>{const d=nextOcc(e),s=e.repeat?sk(d):undefined,so=soldAll(e,s),cap=capAll(e),left=leftAll(e,s);
  const tag=e.status!=='published'?`<span class="tag neutral">${t('ev_draft')}</span>`:isPast(e)?`<span class="tag neutral">${t('ev_past')}</span>`:cap&&left<=0?`<span class="tag bad">${t('ev_soldOut')}</span>`:`<span class="tag ok">${t('ev_published')}</span>`;
  return`<button class="li st" data-act="ev_admin" data-id="${e.id}"><span class="datebox"><b class="num">${d.getDate()}</b><small>${fMon(d)}</small></span><span class="grow"><div class="t-body-l">${esc(e.title)}</div><div class="t-body-m muted num">${t('ev_regOf',{a:so,b:cap})}${salesOf(e)?' · '+cents(salesOf(e)):''}${e.repeat?' · '+t('ev_weekly'):''}</div><div class="bar" style="margin-top:6px;max-width:260px"><i style="width:${cap?Math.min(100,so/cap*100):0}%"></i></div></span>${tag}</button>`}).join('')||`<div class="empty">${t('ev_noEvents')}</div>`}</div>`}

/* ---------- organizer: event admin ---------- */
function attData(e,s){const a=attL(e.id);const regs=a.data?(a.data.evRegistrations||[]).map(normReg).filter(r=>r.status==='registered'&&(!e.repeat||r.sessionDate===s)):[];
 const wait=a.data?(a.data.evWaitlists||[]).filter(w=>!e.repeat||w.sessionDate===s):[];return{a,regs,wait,msgs:a.data?(a.data.evMessages||[]):[]}}
function attList(){const e=evOf(st.id);if(!e)return'';const s=curSess(e),{regs}=attData(e,s),q=st.aq.trim().toLowerCase();
 if(!regs.length)return MH.emptyView('how_to_reg',t('ev_noRegs'),t('ev_noRegsSub'));
 const os=regs.filter(r=>(st.afil==='all'||(st.afil==='in')===r.in)&&(!q||[r.name,r.email,code(r.id)].join(' ').toLowerCase().includes(q)));
 return os.map(r=>`<div class="li ev_arow"><button class="ev_amain st" data-act="ev_order" data-id="${r.id}"><span class="avatar">${esc(MH.initials(r.name))}</span><span class="grow"><div class="t-body-l ev_ell">${esc(r.name)}</div><div class="t-body-m muted ev_ell num">${esc(itemsTxt(r))}${r.sec?' · '+t('ev_sec_'+r.sec):''} · ${code(r.id)}</div></span></button>
  <button class="btn ${r.in?'ev_inOn':'outlined'} ev_inbtn st" data-act="ev_in" data-id="${r.id}" data-v="${r.in?'':'1'}" aria-pressed="${r.in}">${ms(r.in?'check_circle':'how_to_reg')}<span class="ev_inl">${r.in?t('ev_checkedIn'):t('ev_checkIn')}</span></button></div>`).join('')||`<div class="empty">${t('ev_noAtt')}</div>`}
function adminPage(){const e=evOf(st.id);if(!e){st.page='list';return listView()}
 if(!canEdit()){st.page='event';return evPage()}
 const s=curSess(e),sU=e.repeat?s:undefined,so=soldAll(e,sU),cap=capAll(e),pub=e.status==='published',d=sessDate(e,s);
 const {a,regs,wait,msgs}=attData(e,s);const ci=regs.filter(r=>r.in).reduce((x,r)=>x+qty(r),0);
 const sess=e.repeat?`<div class="chips" style="margin-bottom:12px" aria-label="${t('ev_sessions')}">${occ(e).map(o=>{const k=sk(o),on=k===s;return`<button class="chip st ${on?'on':''}" data-act="ev_sess" data-k="${k}">${on?ms('check'):''}<span class="num">${fDay(o)}</span></button>`}).join('')}</div>`:'';
 const tab=(k,l,n)=>`<button class="tab st ${st.atab===k?'on':''}" data-act="ev_atab" data-v="${k}" role="tab" aria-selected="${st.atab===k}">${l}${n!==undefined?`<span class="count num">${n}</span>`:''}</button>`;
 let body='';const g=a.status==='error'?MH.errorView(a.error,'ev_retry'):(!a.data?MH.loadingView():null);
 if(g&&st.atab!=='sales')body=g;
 else if(st.atab==='att'){const fc=(k,l)=>`<button class="chip st ${st.afil===k?'on':''}" data-act="ev_afil" data-v="${k}" aria-pressed="${st.afil===k}">${st.afil===k?ms('check'):''}${l}</button>`;
  body=`<label class="search ev_srch">${ms('search')}<input id="ev_aq" type="search" placeholder="${t('ev_searchAtt')}" value="${esc(st.aq)}" autocomplete="off" aria-label="${t('ev_searchAtt')}"></label>
  <div class="chips" style="margin:12px 0">${fc('all',t('ev_all'))}${fc('in',t('ev_checkedIn'))}${fc('out',t('ev_notIn'))}</div><div class="list" id="ev_alist">${attList()}</div>`}
 else if(st.atab==='sales'){const paid=regs.filter(r=>r.paidAt).reduce((x,r)=>x+due(r),0),owed=regs.filter(r=>!r.paidAt).reduce((x,r)=>x+due(r),0);
  body=e.tickets.length?`<h2 class="t-title-m ev_h" style="margin-bottom:8px">${t('ev_byType')}</h2><div class="list">${e.tickets.map(x=>{const n=soldT(e,x.id,sU);return`<div class="li"><span class="lead sq pri">${ms('confirmation_number')}</span><span class="grow"><div class="t-body-l">${esc(x.name)}</div><div class="t-body-m muted num">${n} / ${x.cap} · ${price(x.price)}</div><div class="bar" style="margin-top:6px;max-width:240px"><i style="width:${Math.min(100,n/x.cap*100)}%"></i></div></span><span class="t-title-m num">${cents(n*x.price)}</span></div>`}).join('')}</div>
  <div class="total-row" style="margin-top:12px"><span class="t-title-m">${t('ev_total')}</span><span class="t-title-m num">${cents(salesOf(e,sU))}</span></div>
  ${a.data&&salesOf(e,sU)?`<div class="section" style="margin-top:20px"><h2 class="t-title-m ev_h" style="margin-bottom:8px">${t('ev_payments')}</h2><div class="mini-stats" style="grid-template-columns:repeat(2,minmax(0,1fr))"><div><b class="num">${cents(paid)}</b><span>${t('ev_collected')}</span></div><div><b class="num">${cents(owed)}</b><span>${t('ev_atDoor')}</span></div></div><div class="t-body-s muted">${t('ev_payDoorNote')}</div></div>`:''}
  ${a.data&&e.seat!=='open'?`<div class="section" style="margin-top:20px"><h2 class="t-title-m ev_h" style="margin-bottom:8px">${t('ev_bySec')}</h2><div class="mini-stats">${SEATS[e.seat].map(k=>`<div><b class="num">${regs.filter(r=>r.sec===k).reduce((x,r)=>x+qty(r),0)}</b><span>${t('ev_sec_'+k)}</span></div>`).join('')}</div></div>`:''}`
  :MH.emptyView('confirmation_number',t('ev_noTix'),t('ev_pubNeeds'),`<button class="btn tonal st" data-act="ev_edit" data-id="${e.id}">${t('ev_edit')}</button>`)}
 else if(st.atab==='wait')body=wait.length?`<div class="list">${wait.map(w=>`<div class="li"><span class="avatar">${esc(MH.initials(w.name))}</span><span class="grow"><div class="t-body-l ev_ell">${esc(w.name)}</div><div class="t-body-m muted ev_ell num">${t('ev_spots',{n:w.quantity})} · ${esc(w.email)} · ${t('ev_joinedOn',{d:fDay(new Date(w.createdAt))})}</div></span><button class="btn tonal ev_inbtn st" data-act="ev_approve" data-id="${w.id}" ${e.tickets.length?'':'disabled'}>${ms('how_to_reg')}<span class="ev_inl">${t('ev_approve')}</span></button><button class="icon-btn st" data-act="ev_wremove" data-id="${w.id}" aria-label="${t('ev_remove')}: ${esc(w.name)}" title="${t('ev_remove')}">${ms('close')}</button></div>`).join('')}</div>`:MH.emptyView('hourglass_empty',t('ev_noWait'),t('ev_noWaitSub'));
 else body=msgs.length?`<div class="list">${msgs.map(m=>`<div class="li"><span class="lead sq lo">${ms('mail')}</span><span class="grow"><div class="t-body-l ev_ell">${esc(m.subject)}</div><div class="t-body-m muted num">${t('ev_recips',{n:m.recipientCount})} · ${fDay(new Date(m.createdAt))} ${fTime(new Date(m.createdAt))}</div></span><span class="tag neutral">${t('ev_notSent')}</span></div>`).join('')}</div>`:MH.emptyView('mail',t('ev_noMsgs'),t('ev_noMsgsSub'));
 return MH.deptHead(`<h1 class="ev_h">${esc(e.title)}</h1>`,'ev_tab','manage')+
 `<div class="ev_meta">${pub?`<span class="tag ok">${t('ev_published')}</span>`:`<span class="tag neutral">${t('ev_draft')}</span>`}<span class="t-body-m muted num">${fFull(d)} · ${fTime(d)}${e.repeat?' · '+esc(repeatTxt(e)):''}</span></div>
 <div class="btn-row" style="margin:12px 0 16px">${pub?'':`<button class="btn filled has-icon st" data-act="ev_pub" data-id="${e.id}">${ms('publish')}${t('ev_publish')}</button>`}<button class="btn tonal has-icon st" data-act="ev_edit" data-id="${e.id}">${ms('edit')}${t('ev_edit')}</button><button class="btn outlined has-icon st" data-act="ev_msg" data-id="${e.id}">${ms('mail')}${t('ev_message')}</button><button class="btn outlined has-icon st" data-act="ev_dup" data-id="${e.id}">${ms('content_copy')}${t('ev_duplicate')}</button><button class="btn text has-icon st" data-act="ev_open" data-id="${e.id}">${ms('visibility')}${t('ev_viewPage')}</button>${pub?`<button class="btn text st" data-act="ev_unpub" data-id="${e.id}">${t('ev_unpublish')}</button>`:''}</div>
 ${sess}<div class="mini-stats"><div><b class="num">${so}<small class="muted">/${cap}</small></b><span>${t('ev_regs')}</span></div><div><b class="num">${a.data?ci:'–'}</b><span>${t('ev_checkedIn')}</span></div><div><b class="num">${cents(salesOf(e,sU))}</b><span>${t('ev_sales')}</span></div></div>
 <div class="bar thick"><i style="width:${cap?Math.min(100,so/cap*100):0}%"></i></div>
 <div class="tabs" role="tablist" style="margin-top:20px">${tab('att',t('ev_attendees'),a.data?regs.length:undefined)}${tab('sales',t('ev_sales'))}${tab('wait',t('ev_waitlist'),a.data?wait.length:undefined)}${tab('msg',t('ev_messages'),a.data?msgs.length:undefined)}</div>${body}`}

/* ---------- create / edit ---------- */
function toDraft(e,dup){const start=dup?new Date(e.start.getTime()+7*DAY):e.start;return{id:dup?null:e.id,dup:!!dup,status:dup?'draft':e.status,title:dup?t('ev_copy',{t:e.title}):e.title,cat:e.cat,date:isoD(start),time:isoT(e.start),end:isoT(e.end),repeat:e.repeat?'weekly':'none',loc:e.loc,host:e.host,desc:e.desc,seat:e.seat,
 tickets:e.tickets.map(x=>({id:dup?null:x.id,name:x.name,price:String(x.price/100),cap:String(x.cap)})),orig:dup?null:e}}
function blank(){return{id:null,status:'draft',title:'',cat:'lectures',date:'',time:'19:00',end:'20:30',repeat:'none',loc:'',host:'',desc:'',seat:'open',tickets:[{id:null,name:t('ev_tGeneral'),price:'0',cap:'100'}],orig:null}}
function editDlg(errs={}){const v=st.draft,e=v.id?evOf(v.id):null,te=errs.t||[];
 const dObj=v.date?new Date(v.date+'T12:00'):new Date();
 const trows=v.tickets.map((x,i)=>{const sold=e&&x.id?soldT(e,x.id):0,er=te[i]||{};
  return`<div class="ev_trow"><label class="tf ev_tn ${er.name?'err':''}"><input ${dd('t','name',`data-ev-i="${i}"`)} value="${esc(x.name)}" maxlength="80"><span class="lbl">${t('ev_tName')}</span>${errHelp(er.name,'ev_tNameErr')}</label>
  <label class="tf ${er.price?'err':''}"><input type="number" min="0" step="0.01" inputmode="decimal" ${dd('t','price',`data-ev-i="${i}"`)} value="${esc(x.price)}"><span class="lbl">${t('ev_tPrice')}</span>${errHelp(er.price,'ev_tPriceErr')}</label>
  <label class="tf ${er.cap?'err':''}"><input type="number" min="1" inputmode="numeric" ${dd('t','cap',`data-ev-i="${i}"`)} value="${esc(x.cap)}"><span class="lbl">${t('ev_tCap')}</span>${er.cap?`<span class="help">${er.cap===2?t('ev_tCapSold',{n:sold}):t('ev_tCapErr')}</span>`:''}</label>
  <button type="button" class="icon-btn ev_x st" data-act="ev_delT" data-i="${i}" ${sold||v.tickets.length<2?'disabled':''} aria-label="${t('ev_delT')}" title="${sold?t('ev_tSold',{n:sold}):t('ev_delT')}">${ms('delete')}</button></div>`}).join('');
 const hasSales=e&&soldAll(e)>0,pub=v.id&&v.status==='published';
 openDlg(head(v.id?t('ev_editEvent'):t('ev_newEvent'))+`<div class="dlg-body num"><form class="form" novalidate onsubmit="return false" style="padding-top:8px">
  ${v.dup?`<div class="ev_note">${ms('content_copy')}<span>${t('ev_dupNote')}</span></div>`:''}
  ${errs.any?`<div class="ev_note bad" role="alert">${ms('error')}<span>${t('ev_fixFirst')}</span></div>`:''}
  <label class="tf ${errs.title?'err':''}"><input id="ev_fTitle" ${dd('d','title')} value="${esc(v.title)}" maxlength="160" data-autofocus><span class="lbl">${t('ev_title')}</span>${errHelp(errs.title,'ev_titleErr')}</label>
  <label class="tf">${sel('d','cat',CATS.map(c=>[c,catName(c)]),v.cat)}<span class="lbl">${t('ev_category')}</span><span class="trail">${ms('arrow_drop_down')}</span></label>
  <label class="tf ${errs.date?'err':''}"><input id="ev_fDate" type="date" ${dd('d','date')} value="${esc(v.date)}"><span class="lbl">${t('ev_date')}</span>${errHelp(errs.date,'ev_dateErr')}</label>
  <div class="row2"><label class="tf"><input type="time" ${dd('d','time')} value="${esc(v.time)}"><span class="lbl">${t('ev_start')}</span></label><label class="tf ${errs.end?'err':''}"><input type="time" ${dd('d','end')} value="${esc(v.end)}"><span class="lbl">${t('ev_end')}</span>${errHelp(errs.end,'ev_endErr')}</label></div>
  <label class="tf">${sel('d','repeat',[['none',t('ev_noRepeat')],['weekly',t('ev_weeklyOn',{d:wday(dObj)})]],v.repeat)}<span class="lbl">${t('ev_repeat')}</span><span class="trail">${ms('arrow_drop_down')}</span></label>
  <label class="tf ${errs.loc?'err':''}"><input ${dd('d','loc')} value="${esc(v.loc)}" maxlength="160"><span class="lbl">${t('ev_location')}</span>${errHelp(errs.loc,'ev_locErr')}</label>
  <label class="tf"><input ${dd('d','host')} value="${esc(v.host)}" maxlength="120"><span class="lbl">${t('ev_hostF')}</span></label>
  <label class="tf"><textarea ${dd('d','desc')} maxlength="4000">${esc(v.desc)}</textarea><span class="lbl">${t('ev_desc')}</span></label>
  <label class="tf">${sel('d','seat',Object.keys(SEATS).map(k=>[k,t('ev_seat_'+k)]),v.seat)}<span class="lbl">${t('ev_seating')}</span><span class="trail">${ms('arrow_drop_down')}</span><span class="help">${t('ev_seatHelp')}</span></label>
  <div><div class="section-h"><h2 class="t-title-m ev_h">${t('ev_ticketTypes')}</h2></div>
   ${hasSales?'':`<div class="chips" style="margin-bottom:12px"><span class="t-label-m muted" style="align-self:center">${t('ev_quick')}</span>${['free','ac','fam'].map(k=>`<button type="button" class="chip st" data-act="ev_preset" data-v="${k}">${t(k==='free'?'ev_pFree':k==='ac'?'ev_pAC':'ev_pFam')}</button>`).join('')}</div>`}
   ${errs.none?`<div class="ev_note bad">${ms('error')}<span>${t('ev_tNone')}</span></div>`:''}
   <div class="ev_trows">${trows}</div><div class="t-body-s muted" style="margin:4px 0 8px">${t('ev_freeHint')}</div>
   <button type="button" class="btn text has-icon st" data-act="ev_addT">${ms('add')}${t('ev_addT')}</button></div>
  ${pub?'':`<div class="t-body-s muted">${t('ev_draftRule')}</div>`}
 </form></div><div class="dlg-foot num"><button class="btn text st" data-act="closeDlg">${t('ev_cancel')}</button>${pub?`<button class="btn filled st" data-act="ev_save" data-v="publish">${t('ev_saveChanges')}</button>`:`<button class="btn outlined st" data-act="ev_save" data-v="draft">${t('ev_saveDraft')}</button><button class="btn filled st" data-act="ev_save" data-v="publish">${t('ev_publish')}</button>`}</div>`)}
function validate(v,full){const errs={},e=v.id?evOf(v.id):null;
 if(!v.title.trim())errs.title=1;
 if(full){const today=isoD(new Date());if(!v.date||(v.date<today&&!(e&&isoD(e.start)===v.date)))errs.date=1;
  if(!v.end||v.end<=v.time)errs.end=1;if(!v.loc.trim())errs.loc=1;if(!v.tickets.length)errs.none=1;
  errs.t=v.tickets.map(x=>{const r={},sold=e&&x.id?soldT(e,x.id):0;if(!x.name.trim())r.name=1;if(x.price===''||isNaN(+x.price)||+x.price<0)r.price=1;if(!(+x.cap>=1))r.cap=1;else if(+x.cap<sold)r.cap=2;return r});
  if(!errs.t.some(r=>Object.keys(r).length))delete errs.t}
 if(Object.keys(errs).length)errs.any=full;return errs}
async function save(mode,btn){const v=st.draft,wasPub=v.status==='published',full=mode==='publish'||wasPub;const errs=validate(v,full);
 if(Object.keys(errs).filter(k=>k!=='any').length)return editDlg(errs);
 const day=v.date||isoD(new Date(Date.now()+14*DAY)),start=new Date(day+'T'+(v.time||'19:00')),endT=v.end&&v.end>v.time?v.end:isoT(new Date(start.getTime()+90*60000));
 const end=new Date(day+'T'+endT);
 const ev={title:v.title.trim(),category:v.cat,startsAt:start.toISOString(),endsAt:end.toISOString(),repeatWeekly:v.repeat==='weekly',location:v.loc.trim()||null,host:v.host.trim()||null,description:v.desc.trim()||null,seating:v.seat};
 if(st.busy)return;st.busy=true;const bs=[...document.querySelectorAll('#dlg .dlg-foot .btn')];bs.forEach(b=>b.disabled=true);
 try{let id=v.id;
  if(!id){const r=await MH.db.m('EvCreateEvent',{...ev,status:mode==='publish'?'published':'draft'});id=r.evEvent_insert.id}
  else await MH.db.m('EvUpdateEvent',{id,...ev});
  const old=v.orig?v.orig.tickets:[];const keep=new Set(v.tickets.filter(x=>x.id).map(x=>x.id));
  for(const o of old)if(!keep.has(o.id))await MH.db.m('EvDeleteTicketType',{id:o.id});
  for(let i=0;i<v.tickets.length;i++){const x=v.tickets[i],tv={name:x.name.trim()||t('ev_tGeneral'),priceCents:Math.max(0,Math.round((+x.price||0)*100)),capacity:Math.max(1,parseInt(x.cap)||1),sortOrder:i};
   const o=x.id&&old.find(y=>y.id===x.id);
   if(!o)await MH.db.m('EvAddTicketType',{eventId:id,...tv});
   else if(o.name!==tv.name||o.price!==tv.priceCents||o.cap!==tv.capacity||o.sort!==i)await MH.db.m('EvUpdateTicketType',{id:x.id,...tv})}
  if(v.id&&mode==='publish'&&!wasPub)await MH.db.m('EvSetEventStatus',{id,status:'published'});
  closeDlg();st.page='admin';st.id=id;st.atab='att';st.sess=null;MH.invalidate('events.');go('events');
  snack(mode==='publish'?(wasPub?t('ev_savedMsg'):t('ev_publishedMsg')):t('ev_savedDraft'),mode==='publish'?'event_available':'edit_note')}
 catch(err){snack(err.message||t('ev_fixFirst'),'error');MH.invalidate('events.');bs.forEach(b=>{if(b.isConnected)b.disabled=false})}
 finally{st.busy=false}}
const PRESETS={free:()=>[[t('ev_tGeneral'),0,100]],ac:()=>[[t('ev_tAdult'),15,100],[t('ev_tChild'),5,50]],fam:()=>[[t('ev_tAdult'),20,100],[t('ev_tChild'),8,60],[t('ev_tFamily'),55,25]]};

/* ---------- message ---------- */
function audN(e,aud){const s=curSess(e),{regs,wait}=attData(e,s);return aud==='all'?regs.length:aud==='notin'?regs.filter(r=>!r.in).length:wait.length}
function msgDlg(errs={}){const m=st.msg,e=evOf(m.ev);
 openDlg(head(t('ev_msgT'))+`<div class="dlg-body num"><p class="t-body-m muted" style="margin:0 0 16px">${esc(e.title)} · ${fDay(sessDate(e,curSess(e)))}</p>
  <div class="ev_note" style="margin-bottom:16px">${ms('info')}<span>${t('ev_msgNote')}</span></div><form class="form" novalidate onsubmit="return false">
  <label class="tf ${errs.aud?'err':''}">${sel('m','aud',['all','notin','wait'].map(a=>[a,t('ev_aud_'+a,{n:audN(e,a)})]),m.aud)}<span class="lbl">${t('ev_to')}</span><span class="trail">${ms('arrow_drop_down')}</span>${errHelp(errs.aud,'ev_audErr')}</label>
  <label class="tf ${errs.subj?'err':''}"><input ${dd('m','subj')} value="${esc(m.subj)}" maxlength="200" data-autofocus><span class="lbl">${t('ev_subject')}</span>${errHelp(errs.subj,'ev_subjErr')}</label>
  <label class="tf ${errs.body?'err':''}"><textarea ${dd('m','body')} style="height:140px" maxlength="5000">${esc(m.body)}</textarea><span class="lbl">${t('ev_body')}</span>${errHelp(errs.body,'ev_bodyErr')}</label>
 </form></div><div class="dlg-foot num"><button class="btn text st" data-act="closeDlg">${t('ev_cancel')}</button><button class="btn filled has-icon st" data-act="ev_msgSend">${ms('save')}${t('ev_saveMsg')}</button></div>`)}
function giveDlg(wid){const e=evOf(st.id);openDlg(head(t('ev_whichTicket'))+`<div class="dlg-body num"><div class="list">${e.tickets.map(x=>`<button class="li st" data-act="ev_give" data-id="${wid}" data-t="${x.id}"><span class="lead sq pri">${ms('confirmation_number')}</span><span class="grow"><div class="t-body-l">${esc(x.name)}</div><div class="t-body-m muted num">${price(x.price)}</div></span></button>`).join('')}</div></div>`)}

/* ---------- views ---------- */
function listView(){const myN=mine().regs.filter(r=>r.status==='registered').length+mine().wait.length;
 const tb=(k,l,n)=>`<button class="tab st ${st.tab===k?'on':''}" data-act="ev_tab" data-v="${k}" role="tab" aria-selected="${st.tab===k}">${l}${n?`<span class="count num">${n}</span>`:''}</button>`;
 if(st.tab==='manage'&&!canEdit())st.tab='discover';
 const l=listL(),g=loadGate(l);
 return MH.pageHead(`<h1 class="ev_h">${t('mod_events')}</h1>`,canEdit()?`<button class="btn filled has-icon st desk-only" data-act="ev_new">${ms('add')}${t('ev_create')}</button>`:'')+
 `<div class="tabs" role="tablist">${tb('discover',t('ev_discover'))}${tb('mine',t('ev_mine'),myN)}${canEdit()?tb('manage',t('ev_manage')):''}</div>`+(st.tab==='mine'?myTickets():g?g:st.tab==='manage'?dashboard():discover())}
const openEv=id=>{st.page='event';st.id=id;st.sess=null;closeDlg();go('events')};
function view(){if(!MH.can('events','view'))return MH.noAccessView();mineL();
 const l=listL();if(st.page!=='list'){const g=loadGate(l);if(g)return g}
 return `<div class="num ev_v">${st.page==='event'?evPage():st.page==='admin'?adminPage():listView()}</div>`}

register({
 key:'events',icon:'event',core:true,order:10,i18n,seed:'EvSeedDemo',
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
.ev_srch{height:48px}
.ev_arow{gap:8px}
.ev_amain{display:flex;align-items:center;gap:16px;flex:1;min-width:0;min-height:48px;border:0;background:none;color:inherit;text-align:start;padding:4px;border-radius:12px}
.ev_amain>*{position:relative;z-index:1}
.ev_inbtn{height:40px;padding:0 16px;flex:none}
.ev_inOn{background:var(--primary-container);color:var(--on-primary-container)}
.ev_payrow{display:flex;gap:12px;align-items:center;flex-wrap:wrap}.ev_payrow .tf{flex:1;min-width:180px}
.ev_trow{display:grid;grid-template-columns:minmax(0,1fr) 104px 96px 48px;gap:12px;align-items:start;margin-bottom:16px}
.ev_trow .icon-btn{margin-top:4px}
.mini-stats small{font-size:13px;font-weight:600}
@media(max-width:599.98px){.ev_trow{grid-template-columns:minmax(0,1fr) minmax(0,1fr) 48px}.ev_tn{grid-column:1/-1}.ev_inl{display:none}.ev_inbtn{width:48px;height:48px;border-radius:24px;padding:0}.ev_hero{height:128px}}`,
 view,
 summary(){const m=model();if(!m)return'';const p=published();return t('ev_sumLine',{a:p.length,b:p.reduce((a,e)=>a+soldAll(e),0)})},
 home(){if(!MH.can('events','view'))return{};listL();const m=model();if(!m)return{};const p=published();
  const full=p.filter(e=>{const s=e.repeat?sk(nextOcc(e)):undefined;return capAll(e)&&leftAll(e,s)<=0&&waitN(e,s)});const dr=m.evs.filter(e=>e.status!=='published');
  return{tiles:[{icon:'confirmation_number',value:p.reduce((a,e)=>a+soldAll(e),0),label:t('ev_tileReg'),act:'ev_tab',data:{v:canEdit()?'manage':'discover'}}],
   upcoming:p.slice(0,4).map(e=>{const d=nextOcc(e);return{date:d,title:e.title,sub:fTime(d)+(e.loc?' · '+e.loc:''),act:'ev_open',data:{id:e.id}}}),
   attention:canEdit()?[...full.map(e=>({icon:'hourglass_top',tone:'md',title:t('ev_attnFull',{t:e.title}),sub:t('ev_attnFullSub',{n:waitN(e,e.repeat?sk(nextOcc(e)):undefined)}),tag:{tone:'warn',label:t('ev_waitlist')},act:'ev_admin',data:{id:e.id,tab:'wait'}})),
    ...(dr.length?[{icon:'edit_note',tone:'lo',title:t('ev_attnDraft',{n:dr.length}),sub:t('ev_attnDraftSub'),tag:{tone:'neutral',label:t('ev_review')},act:'ev_tab',data:{v:'manage',f:'draft'}}]:[])]:[]}},
 search(q){const m=model();if(!m)return[];const ed=canEdit();return m.evs.filter(e=>(ed||e.status==='published')&&[e.title,e.host,e.loc,catName(e.cat)].join(' ').toLowerCase().includes(q)).slice(0,5)
  .map(e=>({icon:'event',title:e.title,sub:fDay(nextOcc(e))+' · '+(e.status==='published'?catName(e.cat):t('ev_draft')),act:e.status==='published'?'ev_open':'ev_admin',data:{id:e.id}}))},
 create(){return canEdit()?[{icon:'event',label:t('ev_create'),act:'ev_new'}]:[]},
 fab(){if(st.page==='admin')return null;
  if(st.page==='event'){const e=evOf(st.id);if(!e||e.status!=='published'||!e.tickets.length||isPast(e))return null;const s=curSess(e),my=myRegsFor(e,s);
   if(my.length)return{icon:'confirmation_number',label:t('ev_viewTicket'),act:'ev_ticket',data:{id:my[0].id}};
   if(leftAll(e,e.repeat?s:undefined)<=0)return myWaitFor(e,s)?null:{icon:'hourglass_top',label:t('ev_joinWait'),act:'ev_wait',data:{id:e.id}};
   return{icon:'confirmation_number',label:t('ev_getTickets'),act:'ev_buy',data:{id:e.id}}}
  return canEdit()?{icon:'add',label:t('ev_create'),act:'ev_new'}:null},
 actions:{
  ev_retry:()=>refresh(),
  ev_tab:d=>{st.page='list';st.tab=d.v||'discover';if(d.f)st.mfil=d.f;closeDlg();go('events')},
  ev_cat:d=>{st.cat=d.v;MH.render()},
  ev_mfil:d=>{st.mfil=d.v;MH.render()},
  ev_open:d=>openEv(d.id),
  ev_sess:d=>{st.sess=d.k;MH.render()},
  ev_buy:d=>{const e=evOf(d.id);if(!e)return;const s=curSess(e),u=MH.user||{};st.co={ev:e.id,sess:s,q:{},step:1,name:u.displayName||'',email:u.email||'',phone:'',sec:''};
   const open=e.tickets.filter(x=>leftT(e,x,e.repeat?s:undefined)>0);if(open.length===1)st.co.q[open[0].id]=1;coDlg()},
  ev_qty:d=>{const c=st.co,e=evOf(c.ev),x=e.tickets.find(y=>y.id===d.t);c.q[d.t]=Math.max(0,Math.min(10,leftT(e,x,e.repeat?c.sess:undefined),(c.q[d.t]||0)+ +d.d));if(!c.q[d.t])delete c.q[d.t];coDlg()},
  ev_next:()=>{if(!Object.keys(st.co.q).length)return coDlg({none:1});st.co.step=2;coDlg()},
  ev_coBack:()=>{st.co.step=1;coDlg()},
  ev_sec:d=>{st.co.sec=d.v;coDlg()},
  ev_place:async(d,el)=>{const c=st.co,e=evOf(c.ev),errs={};if(!c.name.trim())errs.name=1;if(!EMAIL.test(c.email.trim()))errs.email=1;if((SEATS[e.seat]||[]).length&&!c.sec)errs.sec=1;
   if(Object.keys(errs).length)return coDlg(errs);
   const id=uuid();
   const lines=e.tickets.filter(x=>c.q[x.id]).map(x=>({ticketTypeId:x.id,quantity:c.q[x.id]}));
   const vars={id,eventId:e.id,sessionDate:e.repeat?c.sess:null,name:c.name.trim(),email:c.email.trim(),section:c.sec,...lines[0]};if(c.phone.trim())vars.phone=c.phone.trim();
   el.disabled=true;
   try{await MH.db.m('EvPublicRegister',vars);for(const ln of lines.slice(1))await MH.db.m('EvPublicAddRegItem',{registrationId:id,eventId:e.id,...ln})}
   catch(err){snack(err.message||'','error');MH.invalidate('events.');if(el.isConnected)el.disabled=false;return}
   MH.invalidate('events.');MH.render();
   const reg={id,name:vars.name,email:vars.email,sec:c.sec,status:'registered',sessionDate:vars.sessionDate,items:e.tickets.filter(x=>c.q[x.id]).map(x=>({q:c.q[x.id],tt:{id:x.id,name:x.name,priceCents:x.price}}))};
   st.co=null;ticketDlg(reg,{id:e.id,title:e.title,startsAt:e.start.toISOString(),location:e.loc,repeatWeekly:e.repeat},true)},
  ev_ticket:d=>{const f=findReg(d.id);if(f)ticketDlg(f.r,f.ev)},
  ev_cancelAsk:d=>cancelDlg(d.id,!!d.admin),
  ev_cancel:async(d,el)=>{await MH.mutate(d.admin?'EvCancelRegistration':'EvCancelMyRegistration',{id:d.id},{btn:el,success:t('ev_cancelledMsg'),icon:'event_busy',invalidate:['events.'],close:true})},
  ev_order:d=>orderDlg(d.id),
  ev_pay:async(d,el)=>{const m=document.getElementById('ev_pm');await MH.mutate('EvRecordPayment',{id:d.id,method:m?m.value:'cash'},{btn:el,success:t('ev_payRecorded'),icon:'payments',invalidate:['events.'],close:true})},
  ev_wait:d=>{const e=evOf(d.id),u=MH.user||{};st.wl={ev:e.id,sess:curSess(e),name:u.displayName||'',email:u.email||'',q:'1'};waitDlg()},
  ev_waitJoin:async(d,el)=>{const w=st.wl,errs={};if(!w.name.trim())errs.name=1;if(!EMAIL.test(w.email.trim()))errs.email=1;if(Object.keys(errs).length)return waitDlg(errs);
   await MH.mutate('EvPublicJoinWaitlist',{eventId:w.ev,sessionDate:w.sess,name:w.name.trim(),email:w.email.trim(),quantity:+w.q},{btn:el,success:t('ev_waitJoined'),icon:'hourglass_top',invalidate:['events.'],close:true})},
  ev_waitLeave:async(d,el)=>{await MH.mutate('EvLeaveMyWaitlist',{id:d.id},{btn:el,success:t('ev_leftWait'),icon:'hourglass_disabled',invalidate:['events.']})},
  ev_new:()=>{if(!canEdit())return;st.draft=blank();editDlg()},
  ev_edit:d=>{st.draft=toDraft(evOf(d.id));editDlg()},
  ev_dup:d=>{st.draft=toDraft(evOf(d.id),true);editDlg()},
  ev_addT:()=>{st.draft.tickets.push({id:null,name:'',price:'0',cap:'50'});editDlg();const ins=document.querySelectorAll('#dlg .ev_trow .ev_tn input');ins.length&&ins[ins.length-1].focus()},
  ev_delT:d=>{st.draft.tickets.splice(+d.i,1);editDlg()},
  ev_preset:d=>{st.draft.tickets=PRESETS[d.v]().map(([name,p,cap])=>({id:null,name,price:String(p),cap:String(cap)}));editDlg()},
  ev_save:(d,el)=>save(d.v,el),
  ev_pub:async(d,el)=>{const e=evOf(d.id);if(!e.tickets.length||!e.loc){st.draft=toDraft(e);return save('publish',el)}
   await MH.mutate('EvSetEventStatus',{id:e.id,status:'published'},{btn:el,success:t('ev_publishedMsg'),icon:'event_available',invalidate:['events.']})},
  ev_unpub:async(d,el)=>{await MH.mutate('EvSetEventStatus',{id:d.id,status:'draft'},{btn:el,success:t('ev_unpubMsg'),icon:'edit_note',invalidate:['events.']})},
  ev_admin:d=>{st.page='admin';st.id=d.id;st.atab=d.tab||'att';st.afil='all';st.aq='';st.sess=null;closeDlg();go('events')},
  ev_atab:d=>{st.atab=d.v;MH.render()},
  ev_afil:d=>{st.afil=d.v;MH.render()},
  ev_in:async(d,el)=>{const f=findReg(d.id);const on=!!d.v;await MH.mutate('EvSetCheckIn',{id:d.id,checkedIn:on},{btn:el,success:on?t('ev_inMsg',{n:f?f.r.name:''}):t('ev_undoIn'),icon:on?'how_to_reg':'undo',invalidate:['events.att.'],close:!!d.dlg})},
  ev_msg:d=>{const e=evOf(d.id);st.msg={ev:e.id,aud:'all',subj:t('ev_msgDefault',{t:e.title}),body:''};msgDlg()},
  ev_msgSend:async(d,el)=>{const m=st.msg,e=evOf(m.ev),errs={},n=audN(e,m.aud);if(!n)errs.aud=1;if(!m.subj.trim())errs.subj=1;if(!m.body.trim())errs.body=1;if(Object.keys(errs).length)return msgDlg(errs);
   const r=await MH.mutate('EvRecordMessage',{eventId:e.id,audience:m.aud,subject:m.subj.trim(),body:m.body.trim(),recipientCount:n},{btn:el,success:t('ev_msgSaved'),icon:'save',invalidate:['events.att.'],close:true});if(r)st.atab='msg',MH.render()},
  ev_approve:d=>{const e=evOf(st.id);if(e.tickets.length>1)return giveDlg(d.id);A_give(d.id,e.tickets[0].id,null)},
  ev_give:(d,el)=>A_give(d.id,d.t,el),
  ev_wremove:async(d,el)=>{await MH.mutate('EvWaitlistRemove',{id:d.id},{btn:el,success:t('ev_removed'),icon:'person_remove',invalidate:['events.']})}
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
async function A_give(wid,tid,el){const e=evOf(st.id),a=attL(e.id),w=a.data&&(a.data.evWaitlists||[]).find(x=>x.id===wid);
 await MH.mutate('EvWaitlistGiveSpot',{id:wid,regId:uuid(),eventId:e.id,ticketTypeId:tid},{btn:el,success:t('ev_approved',{n:w?w.name:''}),icon:'how_to_reg',invalidate:['events.'],close:!!el})}
})();
