/* ===== Core: Workflows =====
   Organization-built workflows, modeled on Jira workflows (statuses in To do / In progress / Done, transitions,
   validators, post functions, board and list), Jira Service Management approvals, ServiceNow Flow approvals,
   Asana rules and Monday automations ("when status changes to ..."). Server rules: connectors/workflows. */
Object.assign(T.en,{
 wf_title:'Workflows',mod_workflows:'Workflows',mod_workflows_d:'Organization-wide workflows, approvals and checklists',
 wf_mine:'My work',wf_board:'Board',wf_list:'All items',wf_setup:'Set up',wf_start:'Start workflow',wf_startShort:'Start',
 wf_cat_todo:'To do',wf_cat_doing:'In progress',wf_cat_done:'Done',wf_open:'Open',wf_all:'All',
 wf_none:'No workflows yet',wf_noneAdmin:'Create one from a template, like a repair request or an event approval. Your team can then start items and move them step by step.',wf_noneUser:'An organization admin sets workflows up. Ask them to add one for your area.',
 wf_create:'Create a workflow',wf_noItems:'No items yet',wf_noItemsSub:'Start a workflow to track a request from start to finish.',
 wf_myApprove:'Waiting for your approval',wf_myAssigned:'Assigned to you',wf_myQueue:'Open in your team’s queues',wf_myNone:'Nothing is waiting for you',wf_myNoneSub:'Items assigned to you, and approvals you can give, show up here.',
 wf_overdue:'Overdue',wf_dueOn:'Due {d}',wf_stepDue:'Step due {d}',wf_noDue:'No due date',wf_unassigned:'Unassigned',wf_assignedTo:'Assigned to {e}',
 wf_details:'Details',wf_status:'Status',wf_assignee:'Assignee',wf_requested:'Requested by',wf_started:'Started',wf_workflow:'Workflow',wf_linked:'Linked to',wf_area:'Area',wf_orgWide:'Whole organization',
 wf_thisStep:'This step',wf_earlier:'Other steps',wf_fields:'Fields',wf_checklist:'Checklist',wf_tasks:'Tasks',wf_comments:'Comments',wf_history:'History',
 wf_required:'Required',wf_needBefore:'Before moving on: {x}',wf_nFields:'{n} required field(s)',wf_nChecks:'{n} checklist item(s)',wf_ready:'Everything required for this step is done.',
 wf_approve:'Approve',wf_decline:'Decline',wf_approvals:'Approvals',wf_apprOf:'{a} of {b} approvals',wf_apprTwo:'Needs two different approvers',wf_apprOne:'Needs one approver',wf_youRequested:'You requested this, so another person must approve it.',wf_youApproved:'You approved this. A different person must give the second approval.',wf_cantApprove:'You cannot approve this step.',
 wf_note:'Note (optional)',wf_reason:'Reason',wf_reasonErr:'Say why, so the requester knows what to change',wf_approved:'Approved',wf_declined:'Declined',
 wf_moved:'Moved to {s}',wf_noPath:'There is no path from “{a}” to “{b}”. Open the item to see where it can go.',wf_useAppr:'This step needs approval. Open the item to approve or decline.',
 wf_fillFirst:'Finish what this step requires first: {x}',
 wf_assign:'Assign',wf_assignT:'Assign to',wf_nobody:'Nobody',wf_assigned:'Assignment saved',wf_setDue:'Set due date',wf_dueSaved:'Due date saved',wf_clearDue:'Clear',wf_due:'Due date',
 wf_comment:'Comment',wf_commentPh:'Add a comment',wf_commented:'Comment added',wf_noComments:'No comments yet',
 wf_addTask:'Add task',wf_taskPh:'New task',wf_taskAdded:'Task added',wf_noTasks:'No tasks',wf_auto:'Automation',
 wf_saved:'Saved',wf_ticked:'Checked off',wf_unticked:'Unchecked',
 wf_ev_start:'Started at {s}',wf_ev_move:'{a} → {b}',wf_ev_approve:'Approved at {a}',wf_ev_decline:'Declined at {a}',wf_ev_assign:'Assigned to {e}',wf_ev_unassign:'Unassigned',wf_ev_due:'Due date changed',wf_ev_task:'Task: {x}',
 wf_notSent:'Notification recorded, not sent: email is not connected yet',
 wf_pickWf:'Workflow',wf_itemTitle:'Title',wf_titleErr:'Give it a short title, at least 2 characters',wf_pickErr:'Choose a workflow',wf_dueOpt:'Due date',wf_started2:'Started #{n}',
 wf_noWfFor:'No workflow is set up for this area yet.',wf_card:'Workflow',wf_openItem:'Open',wf_delete:'Delete item',wf_deleteQ:'Delete #{n}? Its history and comments are deleted too. This cannot be undone.',wf_deleted:'Item deleted',
 wf_rename:'Rename',wf_renamed:'Title saved',wf_yes:'Yes',wf_no:'No',wf_choose:'Choose',wf_record:'Record',
 /* builder */
 wf_new:'New workflow',wf_from:'Start from',wf_fromSub:'Templates follow common masjid processes. You can change every step after it is created.',wf_blank:'Blank workflow',wf_blankSub:'Start with your own steps',
 wf_nameStep:'Name and area',wf_name:'Workflow name',wf_nameErr:'Give the workflow a name, at least 2 characters',wf_desc:'Description',wf_module:'Who uses it',wf_moduleHelp:'Items follow this area’s access: View sees them, Edit moves them.',
 wf_stepsStep:'Steps',wf_stepsLines:'Steps, one per line',wf_stepsHelp:'The first line is where items start; the last is done. You can add approvals, fields and checklists next.',wf_stepsErr:'Enter at least two steps',
 wf_tplPreview:'{s} steps, {p} paths, {f} fields, {c} checklist items',wf_creating:'Creating the workflow…',wf_created:'Workflow created',
 wf_steps:'Steps',wf_addStep:'Add step',wf_editStep:'Edit step',wf_stepName:'Step name',wf_category:'Category',wf_isStart:'Items start here',wf_isStartSub:'Exactly one step is the first step.',
 wf_assignRule:'Who works on this step',wf_ar_keep:'Keep the current assignee',wf_ar_none:'Nobody in particular',wf_ar_person:'A specific person',wf_ar_role:'Anyone with a role',wf_ar_members:'Anyone in the area',
 wf_roleLevel:'Role',wf_lvl_edit:'Edit access or more',wf_lvl_manage:'Manage access',wf_person:'Person',wf_personErr:'Choose a person',
 wf_sla:'Due after (days)',wf_slaHelp:'0 means no due date. The step is due this many days after an item enters it.',wf_slaErr:'Enter 0 to 365 days',
 wf_apprNeed:'Approval',wf_appr0:'No approval',wf_appr1:'One approver',wf_appr2:'Two different approvers',wf_apprHelp:'The person who started the item can never approve it.',
 wf_autoT:'When an item enters this step',wf_notify:'Notify the assignee',wf_notifySub:'Recorded only. Email is not connected yet, so nothing is sent.',wf_followUp:'Create a follow-up task',wf_followUpHelp:'Task title. Leave empty for none.',
 wf_stepSaved:'Step saved',wf_stepDeleted:'Step deleted',wf_deleteStep:'Delete step',wf_firstStep:'First step',
 wf_paths:'Paths',wf_addPath:'Add path',wf_pathTo:'Goes to',wf_pathName:'Button label',wf_pathNameErr:'Give the button a label',wf_pathKind:'Kind',wf_k_move:'Move',wf_k_approve:'Approve',wf_k_decline:'Decline',
 wf_gate:'Require this step’s fields and checklist',wf_gateSub:'Turn off for paths that go back, like “Send back”.',wf_pathSaved:'Path saved',wf_pathDeleted:'Path removed',wf_noPaths:'No paths out of this step',
 wf_addField:'Add field',wf_editField:'Edit field',wf_fieldLabel:'Field label',wf_fieldKind:'Type',wf_fk_text:'Short text',wf_fk_longtext:'Long text',wf_fk_number:'Number',wf_fk_date:'Date',wf_fk_yesno:'Yes or no',
 wf_isRequired:'Required before moving on',wf_fieldSaved:'Field saved',wf_removed:'Removed',wf_remove:'Remove',
 wf_addCheck:'Add checklist item',wf_editCheck:'Edit checklist item',wf_checkTitle:'Checklist item',wf_checkSaved:'Checklist item saved',
 wf_labelErr:'Enter a label',wf_on:'On',wf_off:'Off',wf_turnOff:'Turn off',wf_turnOn:'Turn on',wf_offNote:'Turned off: no new items can be started.',wf_editDetails:'Edit details',wf_detailsSaved:'Workflow saved',
 wf_deleteWf:'Delete workflow',wf_deleteWfQ:'Delete “{n}”? This cannot be undone.',wf_wfDeleted:'Workflow deleted',wf_nSteps:'{n} steps',wf_nItems:'{n} items',
 wf_apprWarn:'An approval step needs one Approve path and one Decline path.',wf_startWarn:'Choose which step items start at.',
 ob_wf1:'Create your first workflow',ob_wf1s:'Pick a template, like a repair request',ob_wf2:'Start the first item',ob_wf3:'Move an item to its next step',
 wf_back:'Back to list',wf_sens:'Private',wf_sensSub:'Only people with Edit access to the area see these items. Use it for family, new Muslim and other personal matters.',wf_sensNote:'Private workflow: only people with Edit access to the area see its items.',wf_private:'Private',
wf_myApproveFor:'Approvals you can give for others',wf_actFor:'You can act for {e} until {d} (approval delegation).',wf_approveFor:'Approve for {e}',wf_declineFor:'Decline for {e}',wf_ev_onBehalf:'approved by {x} on behalf of {y}',wf_ev_onBehalfD:'declined by {x} on behalf of {y}',
 wf_ooo:'Out of office',wf_oooT:'Delegate your approvals',wf_oooSub:'While you are away, approvals that need you can be given by the person you choose. They must already have the access each approval needs. You can never approve your own request, and two-person approvals still need two different people.',wf_delegate:'Approvals go to',wf_from2:'From',wf_to2:'Until',wf_dlNote:'Note',wf_delSaved:'Delegation saved',wf_delEnded:'Delegation ended',wf_end:'End',wf_dateErr:'Choose a start date and an end date on or after it',wf_pickPerson:'Choose a person',wf_outBanner:'Out of office: your approvals go to {e} from {a} to {b}',wf_inBanner:'You can approve on behalf of {e} from {a} to {b}',wf_byAdmin:'Set by {e}',wf_ovT:'Workflow oversight',wf_ovSub:'Lets this person see workflow items in other areas. It never lets them move or approve items. Only admins grant it.',wf_ovAll:'All areas',wf_ovTag:'Workflow oversight: {m}',wf_delT:'Approval delegation',wf_delSub:'Out of office: this person’s approvals go to someone else for a date range.',wf_delNone:'No delegation',wf_delAdd:'Add delegation',wf_delOut:'Approvals go to {e} until {d}',wf_delIn:'Approves for {e} until {d}',wf_ovInvite:'Workflow oversight and approval delegation can be set once they have joined.',wf_ovOnly:'View only (oversight)',
wf_edit:'Edit',wf_slaTag:'Due {n} days after entering'});
Object.assign(T.ar,{
 wf_title:'سير العمل',mod_workflows:'سير العمل',mod_workflows_d:'سير العمل والموافقات وقوائم التحقق على مستوى المؤسسة',
 wf_mine:'مهامي',wf_board:'اللوحة',wf_list:'كل العناصر',wf_setup:'الإعداد',wf_start:'بدء سير عمل',wf_startShort:'بدء',
 wf_cat_todo:'للتنفيذ',wf_cat_doing:'قيد التنفيذ',wf_cat_done:'منجز',wf_open:'مفتوح',wf_all:'الكل',
 wf_none:'لا يوجد سير عمل بعد',wf_noneAdmin:'أنشئ واحدًا من قالب، مثل طلب صيانة أو موافقة على فعالية، ثم يبدأ فريقك العناصر وينقلها خطوة بخطوة.',wf_noneUser:'يُعدّ مسؤول المؤسسة سير العمل. اطلب منه إضافة سير عمل لقسمك.',
 wf_create:'إنشاء سير عمل',wf_noItems:'لا توجد عناصر بعد',wf_noItemsSub:'ابدأ سير عمل لمتابعة طلب من بدايته إلى نهايته.',
 wf_myApprove:'بانتظار موافقتك',wf_myAssigned:'مُسند إليك',wf_myQueue:'مفتوح في قوائم فريقك',wf_myNone:'لا شيء بانتظارك',wf_myNoneSub:'تظهر هنا العناصر المسندة إليك والموافقات التي يمكنك إعطاؤها.',
 wf_overdue:'متأخر',wf_dueOn:'الاستحقاق {d}',wf_stepDue:'استحقاق الخطوة {d}',wf_noDue:'بلا تاريخ استحقاق',wf_unassigned:'غير مُسند',wf_assignedTo:'مُسند إلى {e}',
 wf_details:'التفاصيل',wf_status:'الحالة',wf_assignee:'المسؤول',wf_requested:'مقدّم الطلب',wf_started:'تاريخ البدء',wf_workflow:'سير العمل',wf_linked:'مرتبط بـ',wf_area:'القسم',wf_orgWide:'المؤسسة كلها',
 wf_thisStep:'هذه الخطوة',wf_earlier:'خطوات أخرى',wf_fields:'الحقول',wf_checklist:'قائمة التحقق',wf_tasks:'المهام',wf_comments:'التعليقات',wf_history:'السجل',
 wf_required:'مطلوب',wf_needBefore:'قبل الانتقال: {x}',wf_nFields:'{n} حقل مطلوب',wf_nChecks:'{n} بند تحقق',wf_ready:'اكتمل كل ما تتطلبه هذه الخطوة.',
 wf_approve:'موافقة',wf_decline:'رفض',wf_approvals:'الموافقات',wf_apprOf:'{a} من {b} موافقات',wf_apprTwo:'تحتاج موافقة شخصين مختلفين',wf_apprOne:'تحتاج موافقة شخص واحد',wf_youRequested:'أنت مقدّم هذا الطلب، لذا يجب أن يوافق عليه شخص آخر.',wf_youApproved:'وافقت على هذا. يجب أن يعطي شخص آخر الموافقة الثانية.',wf_cantApprove:'لا يمكنك الموافقة على هذه الخطوة.',
 wf_note:'ملاحظة (اختيارية)',wf_reason:'السبب',wf_reasonErr:'اذكر السبب ليعرف مقدّم الطلب ما يجب تغييره',wf_approved:'تمت الموافقة',wf_declined:'تم الرفض',
 wf_moved:'نُقل إلى {s}',wf_noPath:'لا يوجد مسار من «{a}» إلى «{b}». افتح العنصر لترى أين يمكن نقله.',wf_useAppr:'هذه الخطوة تحتاج موافقة. افتح العنصر للموافقة أو الرفض.',
 wf_fillFirst:'أكمل ما تتطلبه هذه الخطوة أولًا: {x}',
 wf_assign:'إسناد',wf_assignT:'إسناد إلى',wf_nobody:'لا أحد',wf_assigned:'حُفظ الإسناد',wf_setDue:'تحديد تاريخ الاستحقاق',wf_dueSaved:'حُفظ تاريخ الاستحقاق',wf_clearDue:'مسح',wf_due:'تاريخ الاستحقاق',
 wf_comment:'تعليق',wf_commentPh:'أضف تعليقًا',wf_commented:'أُضيف التعليق',wf_noComments:'لا توجد تعليقات بعد',
 wf_addTask:'إضافة مهمة',wf_taskPh:'مهمة جديدة',wf_taskAdded:'أُضيفت المهمة',wf_noTasks:'لا توجد مهام',wf_auto:'تلقائي',
 wf_saved:'تم الحفظ',wf_ticked:'تم التأشير',wf_unticked:'أُزيل التأشير',
 wf_ev_start:'بدأ في {s}',wf_ev_move:'{a} ← {b}',wf_ev_approve:'موافقة في {a}',wf_ev_decline:'رفض في {a}',wf_ev_assign:'أُسند إلى {e}',wf_ev_unassign:'أُلغي الإسناد',wf_ev_due:'تغيّر تاريخ الاستحقاق',wf_ev_task:'مهمة: {x}',
 wf_notSent:'سُجّل الإشعار ولم يُرسل: البريد الإلكتروني غير مفعّل بعد',
 wf_pickWf:'سير العمل',wf_itemTitle:'العنوان',wf_titleErr:'اكتب عنوانًا قصيرًا من حرفين على الأقل',wf_pickErr:'اختر سير العمل',wf_dueOpt:'تاريخ الاستحقاق',wf_started2:'بدأ رقم {n}',
 wf_noWfFor:'لم يُعدّ سير عمل لهذا القسم بعد.',wf_card:'سير العمل',wf_openItem:'فتح',wf_delete:'حذف العنصر',wf_deleteQ:'حذف رقم {n}؟ سيُحذف سجله وتعليقاته أيضًا، ولا يمكن التراجع.',wf_deleted:'حُذف العنصر',
 wf_rename:'إعادة التسمية',wf_renamed:'حُفظ العنوان',wf_yes:'نعم',wf_no:'لا',wf_choose:'اختر',wf_record:'السجل المرتبط',
 wf_new:'سير عمل جديد',wf_from:'ابدأ من',wf_fromSub:'القوالب مبنية على إجراءات شائعة في المساجد، ويمكنك تغيير كل خطوة بعد الإنشاء.',wf_blank:'سير عمل فارغ',wf_blankSub:'ابدأ بخطواتك الخاصة',
 wf_nameStep:'الاسم والقسم',wf_name:'اسم سير العمل',wf_nameErr:'اكتب اسمًا من حرفين على الأقل',wf_desc:'الوصف',wf_module:'من يستخدمه',wf_moduleHelp:'تتبع العناصر صلاحيات هذا القسم: العرض يراها والتعديل ينقلها.',
 wf_stepsStep:'الخطوات',wf_stepsLines:'الخطوات، كل خطوة في سطر',wf_stepsHelp:'يبدأ العنصر من السطر الأول وينتهي عند الأخير. يمكنك إضافة الموافقات والحقول وقوائم التحقق بعد ذلك.',wf_stepsErr:'أدخل خطوتين على الأقل',
 wf_tplPreview:'{s} خطوات، {p} مسارات، {f} حقول، {c} بنود تحقق',wf_creating:'جارٍ إنشاء سير العمل…',wf_created:'أُنشئ سير العمل',
 wf_steps:'الخطوات',wf_addStep:'إضافة خطوة',wf_editStep:'تعديل الخطوة',wf_stepName:'اسم الخطوة',wf_category:'الفئة',wf_isStart:'تبدأ العناصر هنا',wf_isStartSub:'خطوة واحدة فقط هي الخطوة الأولى.',
 wf_assignRule:'من يعمل على هذه الخطوة',wf_ar_keep:'يبقى المسؤول الحالي',wf_ar_none:'لا أحد بعينه',wf_ar_person:'شخص محدد',wf_ar_role:'أي شخص بدور معيّن',wf_ar_members:'أي شخص في القسم',
 wf_roleLevel:'الدور',wf_lvl_edit:'صلاحية التعديل أو أعلى',wf_lvl_manage:'صلاحية الإدارة',wf_person:'الشخص',wf_personErr:'اختر شخصًا',
 wf_sla:'الاستحقاق بعد (أيام)',wf_slaHelp:'صفر يعني بلا تاريخ استحقاق. تستحق الخطوة بعد هذا العدد من الأيام من دخول العنصر إليها.',wf_slaErr:'أدخل من 0 إلى 365 يومًا',
 wf_apprNeed:'الموافقة',wf_appr0:'بلا موافقة',wf_appr1:'موافقة شخص واحد',wf_appr2:'موافقة شخصين مختلفين',wf_apprHelp:'لا يمكن لمن بدأ العنصر أن يوافق عليه أبدًا.',
 wf_autoT:'عند دخول عنصر إلى هذه الخطوة',wf_notify:'إشعار المسؤول',wf_notifySub:'يُسجَّل فقط. البريد الإلكتروني غير مفعّل بعد، فلا يُرسل شيء.',wf_followUp:'إنشاء مهمة متابعة',wf_followUpHelp:'عنوان المهمة. اتركه فارغًا إن لم تُرد مهمة.',
 wf_stepSaved:'حُفظت الخطوة',wf_stepDeleted:'حُذفت الخطوة',wf_deleteStep:'حذف الخطوة',wf_firstStep:'الخطوة الأولى',
 wf_paths:'المسارات',wf_addPath:'إضافة مسار',wf_pathTo:'ينتقل إلى',wf_pathName:'نص الزر',wf_pathNameErr:'اكتب نص الزر',wf_pathKind:'النوع',wf_k_move:'نقل',wf_k_approve:'موافقة',wf_k_decline:'رفض',
 wf_gate:'اشتراط حقول هذه الخطوة وقائمة تحققها',wf_gateSub:'أوقفه للمسارات التي تعود للخلف، مثل «إعادة للتعديل».',wf_pathSaved:'حُفظ المسار',wf_pathDeleted:'أُزيل المسار',wf_noPaths:'لا توجد مسارات من هذه الخطوة',
 wf_addField:'إضافة حقل',wf_editField:'تعديل الحقل',wf_fieldLabel:'اسم الحقل',wf_fieldKind:'النوع',wf_fk_text:'نص قصير',wf_fk_longtext:'نص طويل',wf_fk_number:'رقم',wf_fk_date:'تاريخ',wf_fk_yesno:'نعم أو لا',
 wf_isRequired:'مطلوب قبل الانتقال',wf_fieldSaved:'حُفظ الحقل',wf_removed:'أُزيل',wf_remove:'إزالة',
 wf_addCheck:'إضافة بند تحقق',wf_editCheck:'تعديل بند التحقق',wf_checkTitle:'بند التحقق',wf_checkSaved:'حُفظ بند التحقق',
 wf_labelErr:'أدخل الاسم',wf_on:'مفعّل',wf_off:'متوقف',wf_turnOff:'إيقاف',wf_turnOn:'تفعيل',wf_offNote:'متوقف: لا يمكن بدء عناصر جديدة.',wf_editDetails:'تعديل التفاصيل',wf_detailsSaved:'حُفظ سير العمل',
 wf_deleteWf:'حذف سير العمل',wf_deleteWfQ:'حذف «{n}»؟ لا يمكن التراجع.',wf_wfDeleted:'حُذف سير العمل',wf_nSteps:'{n} خطوات',wf_nItems:'{n} عناصر',
 wf_apprWarn:'تحتاج خطوة الموافقة إلى مسار موافقة ومسار رفض.',wf_startWarn:'اختر الخطوة التي تبدأ منها العناصر.',
 ob_wf1:'أنشئ أول سير عمل',ob_wf1s:'اختر قالبًا، مثل طلب صيانة',ob_wf2:'ابدأ أول عنصر',ob_wf3:'انقل عنصرًا إلى خطوته التالية',
 wf_back:'العودة إلى القائمة',wf_sens:'خاص',wf_sensSub:'لا يرى هذه العناصر إلا من لديه صلاحية التعديل في القسم. استخدمه لشؤون الأسرة والمسلمين الجدد وغيرها من الأمور الشخصية.',wf_sensNote:'سير عمل خاص: لا يرى عناصره إلا من لديه صلاحية التعديل في القسم.',wf_private:'خاص',
wf_myApproveFor:'موافقات يمكنك إعطاؤها نيابةً عن غيرك',wf_actFor:'يمكنك التصرف نيابةً عن {e} حتى {d} (تفويض الموافقات).',wf_approveFor:'موافقة نيابةً عن {e}',wf_declineFor:'رفض نيابةً عن {e}',wf_ev_onBehalf:'وافق {x} نيابةً عن {y}',wf_ev_onBehalfD:'رفض {x} نيابةً عن {y}',
 wf_ooo:'خارج المكتب',wf_oooT:'تفويض موافقاتك',wf_oooSub:'أثناء غيابك يمكن للشخص الذي تختاره إعطاء الموافقات المطلوبة منك، بشرط أن تكون لديه الصلاحية التي تحتاجها كل موافقة. لا يمكن أبدًا الموافقة على طلبك أنت، وتبقى موافقة الشخصين بحاجة إلى شخصين مختلفين.',wf_delegate:'تُحال الموافقات إلى',wf_from2:'من',wf_to2:'حتى',wf_dlNote:'ملاحظة',wf_delSaved:'حُفظ التفويض',wf_delEnded:'انتهى التفويض',wf_end:'إنهاء',wf_dateErr:'اختر تاريخ بداية وتاريخ نهاية لا يسبقه',wf_pickPerson:'اختر شخصًا',wf_outBanner:'خارج المكتب: تُحال موافقاتك إلى {e} من {a} إلى {b}',wf_inBanner:'يمكنك الموافقة نيابةً عن {e} من {a} إلى {b}',wf_byAdmin:'أعدّه {e}',wf_ovT:'الإشراف على سير العمل',wf_ovSub:'يتيح لهذا الشخص رؤية عناصر سير العمل في الأقسام الأخرى، ولا يتيح له نقلها أو الموافقة عليها أبدًا. يمنحه المسؤولون فقط.',wf_ovAll:'كل الأقسام',wf_ovTag:'الإشراف على سير العمل: {m}',wf_delT:'تفويض الموافقات',wf_delSub:'خارج المكتب: تُحال موافقات هذا الشخص إلى شخص آخر لفترة محددة.',wf_delNone:'لا يوجد تفويض',wf_delAdd:'إضافة تفويض',wf_delOut:'تُحال الموافقات إلى {e} حتى {d}',wf_delIn:'يوافق نيابةً عن {e} حتى {d}',wf_ovInvite:'يمكن ضبط الإشراف على سير العمل وتفويض الموافقات بعد انضمامه.',wf_ovOnly:'عرض فقط (إشراف)',
wf_edit:'تعديل',wf_slaTag:'يستحق بعد {n} أيام من الدخول'});

/* ---------- templates (common masjid processes; every step stays editable) ---------- */
const WT=(en,ar)=>({en,ar});
const WF_TPL=[
 {k:'repair',icon:'build',module:'facility',entity:'workorder',name:WT('Facility repair request','طلب صيانة المرافق'),desc:WT('Report, assess, approve costly repairs, fix and confirm.','الإبلاغ والتقييم والموافقة على الإصلاحات المكلفة ثم الإصلاح والتأكيد.'),
  st:[['new',WT('Reported','تم الإبلاغ'),'todo',{start:1}],['assess',WT('Assessing','قيد التقييم'),'doing',{sla:2,assign:['role','edit'],notify:1}],['appr',WT('Awaiting approval','بانتظار الموافقة'),'doing',{appr:1,assign:['role','manage'],sla:3,notify:1}],['fix',WT('In repair','قيد الإصلاح'),'doing',{sla:7,assign:['keep']}],['done',WT('Fixed','تم الإصلاح'),'done',{followUp:WT('Tell the person who reported it','إبلاغ صاحب البلاغ')}],['no',WT('Declined','مرفوض'),'done',{}]],
  pa:[['new','assess',WT('Start assessment','بدء التقييم')],['assess','appr',WT('Ask for approval','طلب الموافقة')],['assess','fix',WT('Repair now','الإصلاح الآن')],['appr','fix',WT('Approve','موافقة'),'approve'],['appr','no',WT('Decline','رفض'),'decline'],['fix','done',WT('Mark fixed','تم الإصلاح')],['fix','assess',WT('Send back','إعادة للتقييم'),'move',0]],
  fi:[['assess',WT('Location','الموقع'),'text',1],['assess',WT('Estimated cost (USD)','التكلفة التقديرية (دولار)'),'number',1],['fix',WT('What was done','ما الذي أُنجز'),'longtext',1]],
  ch:[['fix',WT('Area made safe','تأمين المكان'),1],['fix',WT('Photos of the finished repair','صور الإصلاح بعد إنجازه'),0]]},
 {k:'event',icon:'event_available',module:'events',entity:'event',name:WT('Event approval','الموافقة على فعالية'),desc:WT('Propose, approve, plan and hold an event.','اقتراح الفعالية والموافقة عليها وتخطيطها وإقامتها.'),
  st:[['prop',WT('Proposed','مقترحة'),'todo',{start:1}],['rev',WT('Review','المراجعة'),'doing',{appr:1,assign:['role','manage'],sla:5,notify:1}],['plan',WT('Planning','التخطيط'),'doing',{assign:['keep'],followUp:WT('Book the room','حجز القاعة')}],['ready',WT('Ready','جاهزة'),'doing',{}],['held',WT('Held','أُقيمت'),'done',{}],['no',WT('Declined','مرفوضة'),'done',{}]],
  pa:[['prop','rev',WT('Submit for review','إرسال للمراجعة')],['rev','plan',WT('Approve','موافقة'),'approve'],['rev','no',WT('Decline','رفض'),'decline'],['plan','ready',WT('Mark ready','جاهزة')],['ready','held',WT('Event held','أُقيمت الفعالية')]],
  fi:[['prop',WT('Event date','تاريخ الفعالية'),'date',1],['prop',WT('Expected attendance','العدد المتوقع'),'number',1],['prop',WT('Room or space','القاعة أو المكان'),'text',0]],
  ch:[['plan',WT('Room booked','حُجزت القاعة'),1],['plan',WT('Flyer approved','اعتُمد الإعلان'),1],['plan',WT('Volunteers assigned','عُيّن المتطوعون'),0]]},
 {k:'purchase',icon:'shopping_cart',module:'finance',entity:'',name:WT('Purchase approval','الموافقة على الشراء'),desc:WT('Request, two-person approval, order and receive.','الطلب وموافقة شخصين ثم الشراء والاستلام.'),
  st:[['req',WT('Requested','مطلوب'),'todo',{start:1}],['appr',WT('Approval','الموافقة'),'doing',{appr:2,assign:['role','edit'],sla:3,notify:1}],['order',WT('Ordering','قيد الشراء'),'doing',{assign:['keep']}],['recv',WT('Received','تم الاستلام'),'done',{}],['no',WT('Declined','مرفوض'),'done',{}]],
  pa:[['req','appr',WT('Submit for approval','إرسال للموافقة')],['appr','order',WT('Approve','موافقة'),'approve'],['appr','no',WT('Decline','رفض'),'decline'],['order','recv',WT('Mark received','تم الاستلام')]],
  fi:[['req',WT('Amount (USD)','المبلغ (دولار)'),'number',1],['req',WT('Vendor','المورّد'),'text',0],['req',WT('Why it is needed','سبب الحاجة'),'longtext',1],['order',WT('Order or receipt reference','رقم الطلب أو الإيصال'),'text',0]],
  ch:[['order',WT('Receipt kept for the records','حُفظ الإيصال في السجلات'),1]]},
 {k:'volunteer',icon:'volunteer_activism',module:'volunteers',entity:'volunteer',name:WT('New volunteer onboarding','استقبال متطوع جديد'),desc:WT('Application, interview, checks and orientation.','الطلب والمقابلة والتحقق والتهيئة.'),
  st:[['app',WT('Applied','قدّم طلبًا'),'todo',{start:1}],['int',WT('Interview','المقابلة'),'doing',{assign:['role','edit'],sla:7}],['chk',WT('Checks','التحقق'),'doing',{assign:['role','manage']}],['ori',WT('Orientation','التهيئة'),'doing',{assign:['keep']}],['act',WT('Active','نشط'),'done',{}],['nf',WT('Not a fit','غير مناسب'),'done',{}]],
  pa:[['app','int',WT('Schedule interview','تحديد مقابلة')],['int','chk',WT('Start checks','بدء التحقق')],['int','nf',WT('Not a fit','غير مناسب'),'move',0],['chk','ori',WT('Checks passed','اجتاز التحقق')],['ori','act',WT('Activate','تفعيل')]],
  fi:[['int',WT('Interview notes','ملاحظات المقابلة'),'longtext',0],['chk',WT('Background check status (status only, no ID numbers)','حالة التحقق من الخلفية (الحالة فقط، دون أرقام هوية)'),'text',1]],
  ch:[['chk',WT('References contacted','تم التواصل مع المعرّفين'),1],['ori',WT('Safety briefing done','أُجريت إحاطة السلامة'),1],['ori',WT('Code of conduct signed','وُقّعت مدونة السلوك'),1]]},
 {k:'janazah',icon:'local_florist',module:'funeral',entity:'case',name:WT('Janazah case','حالة جنازة'),desc:WT('From the first call to burial, with the family kept informed. Follow your local scholars on timing and rites.','من أول اتصال حتى الدفن مع إبقاء الأسرة على اطلاع. اتبع علماء منطقتك في التوقيت والأحكام.'),
  st:[['call',WT('First call','الاتصال الأول'),'todo',{start:1,notify:1}],['fam',WT('Family contacted','التواصل مع الأسرة'),'doing',{assign:['role','edit'],sla:1}],['ghusl',WT('Ghusl and kafan','الغسل والتكفين'),'doing',{assign:['keep'],notify:1}],['salah',WT('Janazah prayer','صلاة الجنازة'),'doing',{notify:1}],['paper',WT('Certificate and permit','الشهادة والتصريح'),'doing',{assign:['role','edit'],sla:1}],['burial',WT('Burial','الدفن'),'doing',{}],['closed',WT('Closed','مغلقة'),'done',{followUp:WT('Check in with the family','الاطمئنان على الأسرة')}]],
  pa:[['call','fam',WT('Family contacted','تم التواصل مع الأسرة')],['fam','ghusl',WT('Start ghusl','بدء الغسل')],['ghusl','salah',WT('Ready for prayer','جاهز للصلاة')],['salah','paper',WT('Prayer done','أُقيمت الصلاة')],['paper','burial',WT('Ready for burial','جاهز للدفن')],['burial','closed',WT('Close case','إغلاق الحالة')]],
  fi:[['call',WT('Name of the deceased','اسم المتوفى'),'text',1],['call',WT('Family contact name','اسم جهة الاتصال من الأسرة'),'text',1],['call',WT('Family contact phone','هاتف جهة الاتصال'),'text',1],['salah',WT('Prayer time and place','وقت الصلاة ومكانها'),'text',1]],
  ch:[['ghusl',WT('Ghusl team assigned','تعيين فريق الغسل'),1],['ghusl',WT('Kafan ready','الكفن جاهز'),1],['paper',WT('Death certificate filed','تقديم شهادة الوفاة'),1],['paper',WT('Disposition permit received (status only)','استلام تصريح الدفن (الحالة فقط)'),1],['burial',WT('Cemetery plot confirmed','تأكيد القبر في المقبرة'),1]]},
 {k:'nikah',icon:'favorite',module:'religious',entity:'',alt:[['family','marriage']],name:WT('Nikah file','ملف عقد النكاح'),desc:WT('Request, documents, imam approval and ceremony. Requirements such as the wali follow your imam and school of fiqh.','الطلب والوثائق وموافقة الإمام والعقد. الشروط كالولي تتبع إمامكم ومذهبكم الفقهي.'),
  st:[['req',WT('Requested','مطلوب'),'todo',{start:1}],['docs',WT('Documents','الوثائق'),'doing',{assign:['role','edit'],sla:14}],['imam',WT('Imam approval','موافقة الإمام'),'doing',{appr:1,assign:['role','manage'],notify:1}],['sched',WT('Ceremony scheduled','تحديد موعد العقد'),'doing',{assign:['keep']}],['done',WT('Completed','تم العقد'),'done',{followUp:WT('Give the couple their certificate','تسليم الزوجين الشهادة')}],['no',WT('Not approved','لم تتم الموافقة'),'done',{}]],
  pa:[['req','docs',WT('Collect documents','جمع الوثائق')],['docs','imam',WT('Send to imam','إرسال للإمام')],['imam','sched',WT('Approve','موافقة'),'approve'],['imam','no',WT('Decline','رفض'),'decline'],['sched','done',WT('Mark completed','تم العقد')]],
  fi:[['req',WT('Bride’s name','اسم الزوجة'),'text',1],['req',WT('Groom’s name','اسم الزوج'),'text',1],['req',WT('Wali (guardian), if applicable','الولي، إن وُجد'),'text',0],['req',WT('Preferred date','التاريخ المفضل'),'date',0],['sched',WT('Ceremony date and time','موعد العقد'),'text',1]],
  ch:[['docs',WT('Marriage license seen (status only, no numbers)','الاطلاع على رخصة الزواج (الحالة فقط، دون أرقام)'),1],['docs',WT('Mahr agreed and recorded','الاتفاق على المهر وتدوينه'),1],['docs',WT('Two witnesses named','تسمية شاهدين'),1]]},
 {k:'hire',icon:'badge',module:'staff',entity:'staff',name:WT('New-hire onboarding','تهيئة موظف جديد'),desc:WT('Paperwork, accounts and the first week for a new staff member.','الأوراق والحسابات والأسبوع الأول للموظف الجديد.'),
  st:[['offer',WT('Offer accepted','قبول العرض'),'todo',{start:1}],['paper',WT('Paperwork','الأوراق'),'doing',{assign:['role','manage'],sla:3}],['setup',WT('Equipment and accounts','المعدات والحسابات'),'doing',{assign:['role','edit'],sla:5}],['week',WT('First week','الأسبوع الأول'),'doing',{assign:['keep']}],['done',WT('Onboarded','اكتملت التهيئة'),'done',{}]],
  pa:[['offer','paper',WT('Start paperwork','بدء الأوراق')],['paper','setup',WT('Paperwork done','اكتملت الأوراق')],['setup','week',WT('Ready for day one','جاهز لليوم الأول')],['week','done',WT('Finish onboarding','إنهاء التهيئة')]],
  fi:[['offer',WT('Start date','تاريخ البدء'),'date',1],['offer',WT('Job title','المسمى الوظيفي'),'text',1]],
  ch:[['paper',WT('Form I-9 completed (status only)','استكمال نموذج I-9 (الحالة فقط)'),1],['paper',WT('Form W-4 received (status only)','استلام نموذج W-4 (الحالة فقط)'),1],['paper',WT('Emergency contact on file','تسجيل جهة اتصال للطوارئ'),1],['setup',WT('Keys issued','تسليم المفاتيح'),0],['setup',WT('Email account created','إنشاء البريد الإلكتروني'),0],['week',WT('Safety orientation','التهيئة على السلامة'),1]]},
 {k:'docreview',icon:'rate_review',module:'workflows',entity:'',name:WT('Document review','مراجعة مستند'),desc:WT('Draft, two-person review, and approval of a policy or letter.','المسودة ثم مراجعة شخصين ثم اعتماد السياسة أو الخطاب.'),
  st:[['draft',WT('Draft','مسودة'),'todo',{start:1}],['rev',WT('In review','قيد المراجعة'),'doing',{appr:2,assign:['role','edit'],sla:7,notify:1}],['chg',WT('Changes requested','مطلوب تعديلات'),'doing',{assign:['keep'],notify:1}],['ok',WT('Approved','معتمد'),'done',{}]],
  pa:[['draft','rev',WT('Send for review','إرسال للمراجعة')],['rev','ok',WT('Approve','موافقة'),'approve'],['rev','chg',WT('Request changes','طلب تعديلات'),'decline'],['chg','rev',WT('Resubmit','إعادة الإرسال')]],
  fi:[['draft',WT('Link to the document','رابط المستند'),'text',1],['draft',WT('What changed','ما الذي تغيّر'),'longtext',0]],
  ch:[]},
 /* ---------- wave 4 ---------- */
 {k:'offboard',icon:'person_remove',module:'staff',entity:'staff',name:WT('Staff offboarding','إنهاء خدمة موظف'),desc:WT('Notice, final pay on time, keys and equipment back, accounts closed.','الإشعار ثم الأجر الأخير في موعده واستعادة المفاتيح والمعدات وإغلاق الحسابات.'),
  st:[['notice',WT('Notice received','استلام الإشعار'),'todo',{start:1}],['pay',WT('Final pay and paperwork','الأجر الأخير والأوراق'),'doing',{assign:['role','manage'],sla:1,notify:1}],['keys',WT('Return of keys and equipment','إعادة المفاتيح والمعدات'),'doing',{assign:['role','edit']}],['accts',WT('Accounts disabled','تعطيل الحسابات'),'doing',{assign:['keep']}],['done',WT('Done','منتهٍ'),'done',{}]],
  pa:[['notice','pay',WT('Start final pay','بدء الأجر الأخير')],['pay','keys',WT('Final pay done','تم الأجر الأخير')],['keys','accts',WT('Keys and equipment back','أُعيدت المفاتيح والمعدات')],['accts','done',WT('Finish','إنهاء')]],
  fi:[['notice',WT('Last day','آخر يوم عمل'),'date',1]],
  ch:[['pay',WT('Final pay delivered on time','تسليم الأجر الأخير في موعده'),1],['pay',WT('DE 2320 pamphlet given (California)','تسليم كتيّب DE 2320 (كاليفورنيا)'),1],['keys',WT('Keys and equipment returned','إعادة المفاتيح والمعدات'),1],['accts',WT('Accounts disabled','تعطيل الحسابات'),1]]},
 {k:'divorce',icon:'heart_broken',module:'family',entity:'divorce',sensitive:1,name:WT('Divorce or separation file','ملف طلاق أو انفصال'),desc:WT('Safety first, then reconciliation, the civil case, the decision, iddah and the certificate. Rulings follow your imam and school of fiqh. Private: only people with Edit see these items.','السلامة أولًا ثم الإصلاح والقضية المدنية والقرار والعدة والشهادة. الأحكام تتبع إمامكم ومذهبكم. خاص: لا يرى هذه العناصر إلا من لديه صلاحية التعديل.'),
  st:[['screen',WT('Safety screening','فحص السلامة'),'todo',{start:1,assign:['role','manage']}],['recon',WT('Reconciliation','الإصلاح'),'doing',{assign:['keep']}],['civil',WT('Civil case','القضية المدنية'),'doing',{assign:['keep']}],['dec',WT('Decision recorded','تسجيل القرار'),'doing',{assign:['role','manage']}],['iddah',WT('Iddah','العدة'),'doing',{assign:['keep']}],['cert',WT('Certificate issued','إصدار الشهادة'),'done',{followUp:WT('Check in with both parties','الاطمئنان على الطرفين')}],['pause',WT('Paused for safety','موقوف حفاظًا على السلامة'),'done',{notify:1}]],
  pa:[['screen','recon',WT('Begin reconciliation','بدء الإصلاح')],['recon','civil',WT('Move to the civil case','الانتقال إلى القضية المدنية')],['civil','dec',WT('Record the decision','تسجيل القرار')],['dec','iddah',WT('Start iddah','بدء العدة')],['iddah','cert',WT('Issue certificate','إصدار الشهادة')],
   ['screen','pause',WT('Pause for safety','إيقاف حفاظًا على السلامة'),'move',0],['recon','pause',WT('Pause for safety','إيقاف حفاظًا على السلامة'),'move',0],['civil','pause',WT('Pause for safety','إيقاف حفاظًا على السلامة'),'move',0],['dec','pause',WT('Pause for safety','إيقاف حفاظًا على السلامة'),'move',0],['iddah','pause',WT('Pause for safety','إيقاف حفاظًا على السلامة'),'move',0]],
  fi:[['recon',WT('Families’ arbiters named','تسمية حكَمَي الأسرتين'),'text',0]],
  ch:[['screen',WT('Asked each person privately','سُئل كل طرف على انفراد'),1],['civil',WT('Civil judgment seen (status only)','الاطلاع على الحكم المدني (الحالة فقط)'),1]]},
 {k:'offering',icon:'savings',module:'giving',entity:'batch',name:WT('Offering count and deposit','عدّ التبرعات وإيداعها'),desc:WT('Two people count, a second count verifies, the deposit is made and matched to the bank statement.','يعدّ شخصان، ثم عدّ ثانٍ للتحقق، ثم الإيداع ومطابقته مع كشف البنك.'),
  st:[['counted',WT('Counted','تم العدّ'),'todo',{start:1}],['verify',WT('Second count','العدّ الثاني'),'doing',{appr:2,assign:['role','edit'],sla:1,notify:1}],['bank',WT('Taken to bank','أُخذ إلى البنك'),'doing',{assign:['keep'],followUp:WT('Keep the deposit receipt','احتفظ بإيصال الإيداع')}],['match',WT('Matched to bank statement','مطابقة مع كشف البنك'),'doing',{assign:['role','manage'],sla:30}],['done',WT('Done','منتهٍ'),'done',{}]],
  pa:[['counted','verify',WT('Ready for second count','جاهز للعدّ الثاني')],['verify','bank',WT('Count verified','تم التحقق من العدّ'),'approve'],['verify','counted',WT('Recount','إعادة العدّ'),'decline'],['bank','match',WT('Deposited','تم الإيداع')],['match','done',WT('Matched','تمت المطابقة')]],
  fi:[['counted',WT('Counter 1','العادّ الأول'),'text',1],['counted',WT('Counter 2','العادّ الثاني'),'text',1]],
  ch:[['counted',WT('Two people counted together','عدّ شخصان معًا'),1],['counted',WT('Count sheet signed','توقيع ورقة العدّ'),1],['bank',WT('Deposit slip scanned','مسح إيصال الإيداع'),1]]},
 {k:'campaign',icon:'campaign',module:'giving',entity:'campaign',name:WT('Campaign approval','الموافقة على حملة'),desc:WT('Propose a fundraising campaign, get committee approval (the zakat committee if zakat funds are involved), run it and report.','اقتراح حملة تبرعات وموافقة اللجنة (لجنة الزكاة إن كانت أموال زكاة)، ثم إطلاقها وتقديم تقريرها.'),
  st:[['prop',WT('Proposed','مقترحة'),'todo',{start:1}],['rev',WT('Committee review','مراجعة اللجنة'),'doing',{appr:1,assign:['role','manage'],sla:7,notify:1}],['live',WT('Live','جارية'),'doing',{assign:['keep']}],['closed',WT('Closed and reported','مغلقة ومُبلَّغ عنها'),'done',{}],['no',WT('Not approved','لم تتم الموافقة'),'done',{}]],
  pa:[['prop','rev',WT('Send to committee','إرسال إلى اللجنة')],['rev','live',WT('Approve','موافقة'),'approve'],['rev','no',WT('Decline','رفض'),'decline'],['live','closed',WT('Close and report','الإغلاق والتقرير')]],
  fi:[['prop',WT('Goal (USD)','الهدف (دولار)'),'number',1],['prop',WT('Zakat funds? If yes, the zakat committee reviews it','أموال زكاة؟ إن نعم تراجعها لجنة الزكاة'),'yesno',1],['live',WT('Final report link','رابط التقرير النهائي'),'text',1]],
  ch:[]},
 {k:'policy',icon:'policy',module:'board',entity:'policy',name:WT('Policy adoption','اعتماد سياسة'),desc:WT('Draft, committee review, a board vote with conflicts declared, then the signed copy and next review date.','المسودة ثم مراجعة اللجنة ثم تصويت المجلس مع الإفصاح عن تعارض المصالح، ثم النسخة الموقعة وموعد المراجعة القادمة.'),
  st:[['draft',WT('Draft','مسودة'),'todo',{start:1}],['comm',WT('Committee review','مراجعة اللجنة'),'doing',{assign:['role','edit'],sla:14}],['vote',WT('Board vote','تصويت المجلس'),'doing',{appr:1,assign:['role','manage'],notify:1}],['ok',WT('Adopted','معتمدة'),'done',{followUp:WT('Upload the signed copy and set the next review date','رفع النسخة الموقعة وتحديد موعد المراجعة القادمة')}],['no',WT('Not adopted','غير معتمدة'),'done',{}]],
  pa:[['draft','comm',WT('Send to committee','إرسال إلى اللجنة')],['comm','vote',WT('Send to board vote','إرسال لتصويت المجلس')],['vote','ok',WT('Adopted','اعتُمدت'),'approve'],['vote','no',WT('Not adopted','لم تُعتمد'),'decline']],
  fi:[['draft',WT('Policy text link','رابط نص السياسة'),'text',1],['comm',WT('Resolution number','رقم القرار'),'text',1]],
  ch:[['comm',WT('Shared with every director before the vote','مشاركتها مع كل عضو قبل التصويت'),1],['comm',WT('Conflicts of interest declared','الإفصاح عن تعارض المصالح'),1]]},
 {k:'monthend',icon:'event_available',module:'finance',entity:'',name:WT('Month-end close','إقفال نهاية الشهر'),desc:WT('Reconcile every account, treasurer review, a second signer, then board review.','مطابقة كل الحسابات ثم مراجعة أمين الصندوق وموقّع ثانٍ ثم مراجعة المجلس.'),
  st:[['rec',WT('Reconcile','المطابقة'),'todo',{start:1,assign:['role','edit'],sla:10}],['tre',WT('Treasurer review','مراجعة أمين الصندوق'),'doing',{assign:['role','manage'],sla:5}],['sig',WT('Second signer','الموقّع الثاني'),'doing',{appr:1,assign:['role','manage'],notify:1}],['board',WT('Board review','مراجعة المجلس'),'doing',{assign:['role','manage']}],['closed',WT('Closed','مُقفل'),'done',{}]],
  pa:[['rec','tre',WT('Send to treasurer','إرسال لأمين الصندوق')],['tre','sig',WT('Send to second signer','إرسال للموقّع الثاني')],['tre','rec',WT('Send back','إعادة'),'move',0],['sig','board',WT('Approve','موافقة'),'approve'],['sig','rec',WT('Send back','إعادة'),'decline'],['board','closed',WT('Close the month','إقفال الشهر')]],
  fi:[],
  ch:[['rec',WT('All bank accounts reconciled','مطابقة كل الحسابات البنكية'),1],['rec',WT('Statements attached','إرفاق الكشوف'),1],['board',WT('Reports sent to the board','إرسال التقارير إلى المجلس'),1]]},
 {k:'budget',icon:'request_quote',module:'finance',entity:'budget',name:WT('Budget adoption','اعتماد الميزانية'),desc:WT('Draft, finance committee review and approval by two board officers.','المسودة ثم مراجعة اللجنة المالية وموافقة عضوين من المجلس.'),
  st:[['draft',WT('Draft','مسودة'),'todo',{start:1}],['fin',WT('Finance committee review','مراجعة اللجنة المالية'),'doing',{assign:['role','edit'],sla:14}],['board',WT('Board approval','موافقة المجلس'),'doing',{appr:2,assign:['role','manage'],notify:1}],['ok',WT('Adopted','معتمدة'),'done',{}],['ret',WT('Returned','معادة'),'doing',{assign:['keep'],notify:1}]],
  pa:[['draft','fin',WT('Send to finance committee','إرسال إلى اللجنة المالية')],['fin','board',WT('Send to board','إرسال إلى المجلس')],['board','ok',WT('Approve','موافقة'),'approve'],['board','ret',WT('Return','إعادة'),'decline'],['ret','fin',WT('Resubmit','إعادة الإرسال')]],
  fi:[['board',WT('Board meeting date','تاريخ اجتماع المجلس'),'date',0],['board',WT('Minutes reference','مرجع المحضر'),'text',0]],
  ch:[]},
 {k:'booking',icon:'meeting_room',module:'facility',entity:'booking',name:WT('Room booking approval','الموافقة على حجز قاعة'),desc:WT('Review the request, approve it, take the deposit and confirm.','مراجعة الطلب والموافقة عليه واستلام العربون والتأكيد.'),
  st:[['req',WT('Requested','مطلوب'),'todo',{start:1}],['rev',WT('Reviewing','قيد المراجعة'),'doing',{assign:['role','edit'],sla:2}],['appr',WT('Awaiting approval','بانتظار الموافقة'),'doing',{appr:1,assign:['role','manage'],notify:1}],['dep',WT('Deposit received','تم استلام العربون'),'doing',{assign:['keep']}],['conf',WT('Confirmed','مؤكد'),'done',{}],['dec',WT('Declined','مرفوض'),'done',{}]],
  pa:[['req','rev',WT('Start review','بدء المراجعة')],['rev','appr',WT('Send for approval','إرسال للموافقة')],['appr','dep',WT('Approve','موافقة'),'approve'],['appr','dec',WT('Decline','رفض'),'decline'],['dep','conf',WT('Confirm booking','تأكيد الحجز')]],
  fi:[],
  ch:[['rev',WT('Rental agreement signed','توقيع اتفاقية الاستئجار'),1],['rev',WT('Insurance certificate on file','شهادة التأمين محفوظة'),0]]},
 {k:'vendor',icon:'storefront',module:'vendors',entity:'vendor',name:WT('Vendor onboarding','اعتماد مورّد جديد'),desc:WT('Collect the W-9 and insurance, review, then tell the requester. W-9 status only, never the tax ID.','جمع نموذج W-9 والتأمين ثم المراجعة ثم إبلاغ مقدّم الطلب. حالة W-9 فقط، دون الرقم الضريبي أبدًا.'),
  st:[['req',WT('Requested','مطلوب'),'todo',{start:1}],['docs',WT('Collecting documents','جمع الوثائق'),'doing',{assign:['role','edit'],sla:7}],['rev',WT('Review','المراجعة'),'doing',{appr:1,assign:['role','manage'],sla:3,notify:1}],['ok',WT('Approved','معتمد'),'done',{followUp:WT('Tell the requester the vendor can be used','إبلاغ مقدّم الطلب بإمكانية التعامل مع المورّد')}],['no',WT('Not approved','غير معتمد'),'done',{}]],
  pa:[['req','docs',WT('Collect documents','جمع الوثائق')],['docs','rev',WT('Send for review','إرسال للمراجعة')],['rev','ok',WT('Approve','موافقة'),'approve'],['rev','no',WT('Decline','رفض'),'decline']],
  fi:[['docs',WT('W-9 status (status only, never the tax ID)','حالة W-9 (الحالة فقط، دون الرقم الضريبي)'),'text',1],['docs',WT('Insurance expiry date','تاريخ انتهاء التأمين'),'date',0]],
  ch:[['docs',WT('Signed W-9 added to the vendor’s files','إضافة نموذج W-9 الموقّع إلى ملفات المورّد'),1],['docs',WT('Certificate names the masjid as additional insured','الشهادة تذكر المسجد مؤمَّنًا إضافيًا'),0]]},
 {k:'member',icon:'card_membership',module:'people',entity:'person',name:WT('Membership application','طلب عضوية'),desc:WT('Review the application, board approval, then welcome the new member.','مراجعة الطلب ثم موافقة المجلس ثم الترحيب بالعضو الجديد.'),
  st:[['applied',WT('Applied','قدّم طلبًا'),'todo',{start:1}],['rev',WT('Review','المراجعة'),'doing',{assign:['role','edit'],sla:7}],['board',WT('Board approval','موافقة المجلس'),'doing',{appr:1,assign:['role','manage'],notify:1}],['welcome',WT('Welcome','الترحيب'),'doing',{assign:['keep'],followUp:WT('Send the welcome letter','إرسال رسالة الترحيب')}],['active',WT('Active','نشط'),'done',{}],['no',WT('Not approved','لم تتم الموافقة'),'done',{}]],
  pa:[['applied','rev',WT('Start review','بدء المراجعة')],['rev','board',WT('Send to board','إرسال إلى المجلس')],['board','welcome',WT('Approve','موافقة'),'approve'],['board','no',WT('Decline','رفض'),'decline'],['welcome','active',WT('Activate','تفعيل')]],
  fi:[['applied',WT('Membership plan','خطة العضوية'),'text',1],['applied',WT('Referred by','بتوصية من'),'text',0],['board',WT('Board decision notes','ملاحظات قرار المجلس'),'longtext',0]],
  ch:[['rev',WT('Dues recorded','تسجيل الاشتراك'),1],['rev',WT('Bylaws or membership terms given','تسليم النظام الأساسي أو شروط العضوية'),1],['welcome',WT('Added to the mailing list','الإضافة إلى القائمة البريدية'),1]]},
 {k:'changeorder',icon:'change_circle',module:'projects',entity:'project',name:WT('Project change order','أمر تغيير في مشروع'),desc:WT('Describe the change, review its cost and schedule impact, then two approvers decide.','وصف التغيير ومراجعة أثره على التكلفة والجدول ثم يقرر شخصان.'),
  st:[['req',WT('Requested','مطلوب'),'todo',{start:1}],['impact',WT('Impact review','مراجعة الأثر'),'doing',{assign:['role','edit'],sla:5}],['comm',WT('Committee approval','موافقة اللجنة'),'doing',{appr:2,assign:['role','manage'],notify:1}],['ok',WT('Approved','معتمد'),'done',{}],['no',WT('Declined','مرفوض'),'done',{}]],
  pa:[['req','impact',WT('Start impact review','بدء مراجعة الأثر')],['impact','comm',WT('Send to committee','إرسال إلى اللجنة')],['comm','ok',WT('Approve','موافقة'),'approve'],['comm','no',WT('Decline','رفض'),'decline']],
  fi:[['req',WT('What changes','ما الذي يتغير'),'longtext',1],['req',WT('Cost impact (USD)','الأثر على التكلفة (دولار)'),'number',1],['req',WT('Schedule impact (days)','الأثر على الجدول (أيام)'),'number',0],['req',WT('Reason','السبب'),'longtext',0]],
  ch:[['ok',WT('Contractor quote attached','إرفاق عرض المقاول'),1],['ok',WT('Budget line updated','تحديث بند الميزانية'),1]]},
 {k:'withdraw',icon:'logout',module:'education',entity:'student',name:WT('Student withdrawal or transfer','انسحاب طالب أو انتقاله'),desc:WT('Exit meeting, records to the receiving school, final bill review.','اجتماع الخروج وإرسال السجلات إلى المدرسة الجديدة ومراجعة الفاتورة النهائية.'),
  st:[['req',WT('Request received','استلام الطلب'),'todo',{start:1}],['meet',WT('Exit meeting with family','اجتماع الخروج مع الأسرة'),'doing',{assign:['role','edit'],sla:7}],['recs',WT('Records request from receiving school','طلب السجلات من المدرسة الجديدة'),'doing',{assign:['keep']}],['bill',WT('Final bill and refund review','مراجعة الفاتورة النهائية والاسترداد'),'doing',{appr:1,assign:['role','manage'],notify:1}],['out',WT('Withdrawn','منسحب'),'done',{}]],
  pa:[['req','meet',WT('Schedule exit meeting','تحديد اجتماع الخروج')],['meet','recs',WT('Meeting held','عُقد الاجتماع')],['recs','bill',WT('Send for final bill review','إرسال لمراجعة الفاتورة')],['bill','out',WT('Approve','موافقة'),'approve'],['bill','recs',WT('Send back','إعادة'),'decline']],
  fi:[['req',WT('Last day','آخر يوم'),'date',1],['req',WT('Receiving school','المدرسة الجديدة'),'text',0],['req',WT('Reason','السبب'),'longtext',0]],
  ch:[['recs',WT('Books and devices returned','إعادة الكتب والأجهزة'),1],['recs',WT('Records sent','إرسال السجلات'),1]]},
 {k:'khatib',icon:'record_voice_over',module:'religious',entity:'khatib',name:WT('Guest khatib vetting','التحقق من خطيب زائر'),desc:WT('References and guidelines before an imam approves a guest khatib.','المعرّفون والإرشادات قبل موافقة الإمام على خطيب زائر.'),
  st:[['prop',WT('Proposed','مقترح'),'todo',{start:1}],['refs',WT('Background and references','الخلفية والمعرّفون'),'doing',{assign:['role','edit'],sla:14}],['imam',WT('Imam approval','موافقة الإمام'),'doing',{appr:1,assign:['role','manage'],notify:1}],['ok',WT('Approved','معتمد'),'done',{}],['no',WT('Not approved','غير معتمد'),'done',{}]],
  pa:[['prop','refs',WT('Check background','التحقق من الخلفية')],['refs','imam',WT('Send to imam','إرسال للإمام')],['imam','ok',WT('Approve','موافقة'),'approve'],['imam','no',WT('Decline','رفض'),'decline']],
  fi:[['prop',WT('Topic areas','مجالات المواضيع'),'text',0],['prop',WT('Recommended by','بتوصية من'),'text',0]],
  ch:[['refs',WT('Two references contacted','التواصل مع معرّفَين'),1],['refs',WT('Khutbah guidelines shared','مشاركة إرشادات الخطبة'),1]]},
 {k:'newmuslim',icon:'favorite',module:'dawah',entity:'convert',sensitive:1,name:WT('New Muslim care','رعاية المسلم الجديد'),desc:WT('From the shahada to a settled place in the community, with a mentor. Private: only people with Edit see these items.','من الشهادة حتى الاستقرار في المجتمع مع مرشد. خاص: لا يرى هذه العناصر إلا من لديه صلاحية التعديل.'),
  st:[['shahada',WT('Shahada recorded','تسجيل الشهادة'),'todo',{start:1}],['mentor',WT('Mentor matched','تعيين مرشد'),'doing',{assign:['role','edit'],sla:7}],['basics',WT('Basics class','دروس الأساسيات'),'doing',{assign:['keep']}],['rev',WT('3-month review','مراجعة بعد ثلاثة أشهر'),'doing',{assign:['keep'],sla:90}],['comm',WT('In community','مندمج في المجتمع'),'done',{}]],
  pa:[['shahada','mentor',WT('Match a mentor','تعيين مرشد')],['mentor','basics',WT('Start basics','بدء الأساسيات')],['basics','rev',WT('Basics done','اكتملت الأساسيات')],['rev','comm',WT('Settled in community','استقر في المجتمع')]],
  fi:[],
  ch:[['shahada',WT('Consent recorded','تسجيل الموافقة'),1],['shahada',WT('Welcome kit given','تسليم حقيبة الترحيب'),0],['mentor',WT('First check-in done','إجراء أول متابعة'),1]]},
 {k:'visit',icon:'tour',module:'dawah',entity:'visit',name:WT('Visit or open house','زيارة أو يوم مفتوح'),desc:WT('Confirm the visit with a guide, hold it, and send thanks.','تأكيد الزيارة مع مرشد ثم إقامتها وإرسال الشكر.'),
  st:[['req',WT('Requested','مطلوبة'),'todo',{start:1}],['conf',WT('Confirmed','مؤكدة'),'doing',{assign:['role','edit']}],['held',WT('Held','أُقيمت'),'doing',{assign:['keep'],followUp:WT('Send the thank-you','إرسال الشكر')}],['thanks',WT('Thank-you sent','أُرسل الشكر'),'done',{}]],
  pa:[['req','conf',WT('Confirm','تأكيد')],['conf','held',WT('Visit held','أُقيمت الزيارة')],['held','thanks',WT('Thank-you sent','أُرسل الشكر')]],
  fi:[['req',WT('Group or visitor','المجموعة أو الزائر'),'text',1],['req',WT('Visit date','تاريخ الزيارة'),'date',1]],
  ch:[['req',WT('Guide assigned','تعيين مرشد'),1]]},
 {k:'bgcheck',icon:'verified_user',module:'volunteers',entity:'volunteer',name:WT('Background check renewal','تجديد التحقق من الخلفية'),desc:WT('Request, submit and record the result. Status text only, never ID numbers.','الطلب والتقديم وتسجيل النتيجة. نص الحالة فقط، دون أرقام هوية.'),
  st:[['due',WT('Due','مستحق'),'todo',{start:1}],['req',WT('Requested','مطلوب'),'doing',{assign:['role','edit'],sla:14}],['sub',WT('Submitted','مُقدَّم'),'doing',{assign:['keep']}],['ok',WT('Cleared','مقبول'),'done',{}],['no',WT('Not cleared','غير مقبول'),'done',{notify:1}]],
  pa:[['due','req',WT('Request check','طلب التحقق')],['req','sub',WT('Submitted','تم التقديم')],['sub','ok',WT('Cleared','مقبول')],['sub','no',WT('Not cleared','غير مقبول')]],
  fi:[['sub',WT('Result status (text only, never ID numbers)','حالة النتيجة (نص فقط، دون أرقام هوية)'),'text',1]],
  ch:[]}];
/* Areas a template fits (its own, plus alternatives such as Nikah for Family) and the record kind in each */
const tplMods=tp=>[tp.module,...(tp.alt||[]).map(a=>a[0])];
const tplEntity=(tp,m)=>m===tp.module?tp.entity:((tp.alt||[]).find(a=>a[0]===m)||[])[1]||'';

/* ---------- state and data ---------- */
const WFS={tab:'mine',wf:null,cat:'open',lwf:'',open:null,edit:null,drag:null};
onOrgChange(()=>{Object.assign(WFS,{tab:'mine',wf:null,cat:'open',lwf:'',open:null,edit:null,drag:null})});
const WF_CATS=['todo','doing','done'],WF_TONE={todo:'neutral',doing:'info',done:'ok'};
const me=()=>SESSION.user?SESSION.user.uid:'';
const wfMods=()=>Object.keys(SESSION.levels||{}).filter(m=>m!=='admin'&&ACCESS_MODULES.includes(m)).sort();
const wfModName=m=>m==='workflows'?t('wf_orgWide'):modName(m);
const wtag=(label,tone='neutral',icon)=>`<span class="tag ${tone}">${icon?ms(icon):''}${esc(label)}</span>`;
const lvlOk=(m,need)=>can(m,need||'view');
const dayMs=864e5,today0=()=>{const d=new Date();d.setHours(0,0,0,0);return d};
const pDate=s=>{if(!s)return null;const [y,mo,d]=String(s).slice(0,10).split('-').map(Number);return new Date(y,mo-1,d)};
const isoDay=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const fWhen=s=>{const d=new Date(s);return fDay(d)+' '+fTime(d)};
let WFX=null;
function wfDefs(){if(!SESSION.org)return null;const l=loader('wf.defs',()=>db.q('WfDefs',{}));if(!l.data)return {l};
 if(WFX&&WFX.src===l.data)return WFX.v;const d=l.data;
 const W={},S={},byWf={},trFrom={},fld={},chk={};
 d.wfWorkflows.forEach(w=>{W[w.id]=w;byWf[w.id]=[]});
 d.wfStatuses.forEach(s=>{const x={...s,wf:s.workflow.id};S[s.id]=x;(byWf[x.wf]=byWf[x.wf]||[]).push(x)});
 d.wfTransitions.forEach(r=>{const x={...r,wf:r.workflow.id,from:r.fromStatus.id,to:r.toStatus.id};(trFrom[x.from]=trFrom[x.from]||[]).push(x)});
 d.wfFields.forEach(f=>{const x={...f,wf:f.workflow.id,st:f.status.id};(fld[x.st]=fld[x.st]||[]).push(x)});
 d.wfChecks.forEach(c=>{const x={...c,wf:c.workflow.id,st:c.status.id};(chk[x.st]=chk[x.st]||[]).push(x)});
 for(const k in byWf)byWf[k].sort((a,b)=>a.position-b.position||a.name.localeCompare(b.name));
 const v={l,ready:true,wfs:d.wfWorkflows,W,S,steps:id=>byWf[id]||[],paths:id=>trFrom[id]||[],fields:id=>fld[id]||[],checks:id=>chk[id]||[],
  start:id=>(byWf[id]||[]).find(s=>s.isStart)||null,allFields:id=>d.wfFields.filter(f=>f.workflow.id===id),allChecks:id=>d.wfChecks.filter(c=>c.workflow.id===id)};
 WFX={src:l.data,v};return v}
/* My delegations: workflow oversight granted to me, and approval delegations from or to me */
const wfMine=()=>SESSION.org?loader('wf.mine',()=>db.q('WfMyDelegations',{})):null;
const wfOv=()=>{const l=wfMine();return l&&l.data?l.data.wfOversights.map(o=>o.module):null};
const OV_MODS=()=>ACCESS_MODULES.filter(m=>m!=='admin');
/* Items in my areas, plus (read-only) items seen through workflow oversight */
/* Which items are private (seen in lists or cards), so the item page can state it to the server */
const WF_SENS={};const noteSens=list=>{for(const i of list||[])WF_SENS[i.id]=!!i.sensitive;return list};
const mergeIds=(a,b)=>{const seen=new Set(a.map(x=>x.id));return [...a,...(b||[]).filter(x=>!seen.has(x.id))]};
function wfItems(){if(!SESSION.org)return null;const mods=wfMods();
 return loader('wf.items',async()=>{const sm=mods.filter(m=>lvlOk(m,'edit'));
  const r0=mods.length?await db.q('WfItems',{modules:mods,sensMods:sm.length?sm:['-'],hasSens:sm.length>0}):{wfInstances:[],wfApprovals:[]};
  const r={...r0,wfInstances:noteSens(mergeIds(r0.wfInstances,sm.length?r0.sens:[]).sort((a,b)=>b.number-a.number))};
  const ov=(await db.q('WfMyDelegations',{})).wfOversights.map(o=>o.module);if(!ov.length)return r;const all=ov.includes('*');
  const extra=(await db.q('WfOversightItems',{ovAll:all,ovModules:all?OV_MODS():ov})).wfInstances.filter(i=>!mods.includes(i.module));
  return {...r,wfInstances:[...r.wfInstances,...extra.map(i=>({...i,ov:true}))].sort((a,b)=>b.number-a.number)}})}
const wfItem=(id,m)=>loader('wf.item.'+id,async()=>{if(can(m,'view')){const k=WF_SENS[id];
  if(k!==undefined)return db.q('WfItem',{id,module:m,sensitive:k});
  try{return await db.q('WfItem',{id,module:m,sensitive:false})}catch(e){if(!lvlOk(m,'edit'))throw e;return db.q('WfItem',{id,module:m,sensitive:true})}}
 const ov=(await db.q('WfMyDelegations',{})).wfOversights.map(o=>o.module);return db.q('WfItemOv',{id,module:m,scope:ov.includes('*')?'*':m})});
const nowIn=d=>{const n=Date.now();return new Date(d.startsAt).getTime()<=n&&new Date(d.endsAt).getTime()>=n};
/* Delegations I can act on now for this item (client hint only; WfApproveFor enforces every rule) */
function wfDelegFor(i,X,approvals){const s=X.S[i.status.id];const l=wfMine();if(!s||!s.approvalsNeeded||!l||!l.data||!lvlOk(i.module,'edit')||i.createdBy===me())return [];
 if(s.assignLevel==='manage'&&!lvlOk(i.module,'manage'))return [];const u=me();
 const acted=(approvals||[]).filter(a=>a.round===i.round).flatMap(a=>[a.approverUid,a.personUid]);if(acted.includes(u))return [];
 return l.data.incoming.filter(d=>nowIn(d)&&d.fromUid!==i.createdBy&&!acted.includes(d.fromUid)&&(s.assignType!=='person'||s.assigneeUid===d.fromUid))}
const wfPeople=m=>loader('wf.people.'+m,()=>db.q('WfPeople',{module:m}));
const wfRefresh=()=>refresh('wf.');

/* ---------- derived facts about an item ---------- */
function wfFacts(i,X){const s=X.S[i.status.id]||{name:'?',category:'todo',approvalsNeeded:0,slaDays:0,assignType:'keep',assignLevel:''};const w=X.W[i.workflow.id]||{name:'?'};
 const stepDue=s.slaDays>0?new Date(new Date(i.enteredAt).getTime()+s.slaDays*dayMs):null;const due=pDate(i.dueOn);
 const done=s.category==='done';const t0=today0();
 const overdue=!done&&((due&&due<t0)||(stepDue&&stepDue<new Date()));
 return {s,w,stepDue,due,done,overdue}}
/* Can the signed-in person approve this item's current step? Mirrors WfApprove's server checks. */
function wfApprState(i,X,approvals){const s=X.S[i.status.id];if(!s||!s.approvalsNeeded)return null;const m=i.module,u=me();
 let ok=s.assignType==='person'?(s.assigneeUid===u&&lvlOk(m,'view')):lvlOk(m,'edit');if(s.assignLevel==='manage'&&!lvlOk(m,'manage'))ok=false;
 const mine=i.createdBy===u;const again=(approvals||[]).some(a=>a.instance&&a.instance.id===i.id&&a.round===i.round);
 return {need:s.approvalsNeeded,have:i.approvals,can:ok&&!mine&&!again,mine,again,eligible:ok}}
function wfAssignedToMe(i,X){const s=X.S[i.status.id];if(!s)return false;return i.assigneeUid===me()}
function wfQueueMine(i,X){const s=X.S[i.status.id];if(!s||i.assigneeUid)return false;if(s.assignType==='role')return lvlOk(i.module,s.assignLevel||'edit');if(s.assignType==='members')return lvlOk(i.module,'edit');return false}
function wfReq(i,X){const s=X.S[i.status.id];if(!s)return {fields:[],checks:[]};return {fields:X.fields(s.id).filter(f=>f.required),checks:X.checks(s.id).filter(c=>c.required)}}

/* ---------- page ---------- */
const WF={};
WF.createItems=()=>{const X=wfDefs();if(!X||!X.ready||!startableWfs(X).length)return [];return [{icon:'play_arrow',label:t('wf_start'),act:'wfStartDlg'}]};
WF.visible=()=>!!(SESSION.org&&(wfMods().length||can('admin','manage')||(wfOv()||[]).length));
function wfTabs(){const tabs=['mine','board','list'];if(can('admin','manage'))tabs.push('setup');
 return `<div class="tabs" role="tablist">${tabs.map(k=>`<button class="tab st ${WFS.tab===k?'on':''}" role="tab" aria-selected="${WFS.tab===k}" data-act="wfTab" data-v="${k}">${t('wf_'+k)}</button>`).join('')}</div>`}
const startableWfs=X=>X.wfs.filter(w=>w.active&&lvlOk(w.module,'edit')&&X.start(w.id));
WF.view=function(){const X=wfDefs();if(!X)return '';if(!X.ready)return X.l.status==='error'?errorView(X.l.error,'wfReload'):loadingView();
 if(WFS.edit&&can('admin','manage'))return wfEditView(X);
 if(WFS.open)return wfDetailView(X);
 const canStart=startableWfs(X).length>0;
 const headBtns=(WFS.tab==='setup'?`<button class="btn filled has-icon st" data-act="wfNew">${ms('add')}${t('wf_new')}</button>`:canStart?`<button class="btn filled has-icon st" data-act="wfStartDlg">${ms('play_arrow')}${t('wf_start')}</button>`:'');
 let body='';
 if(!X.wfs.length&&WFS.tab!=='setup')body=can('admin','manage')?emptyView('account_tree',t('wf_none'),t('wf_noneAdmin'),`<button class="btn filled has-icon st" data-act="wfNew">${ms('add')}${t('wf_create')}</button>`):emptyView('account_tree',t('wf_none'),t('wf_noneUser'));
 else if(WFS.tab==='setup')body=wfSetupView(X);
 else{const l=wfItems();if(l.status==='error'&&!l.data)body=errorView(l.error,'wfReload');else if(!l.data)body=loadingView();
  else body=WFS.tab==='board'?wfBoardView(X,l.data):WFS.tab==='list'?wfListView(X,l.data):wfMineView(X,l.data)}
 return pageHead(t('wf_title'),headBtns)+wfTabs()+body};
WF.onboardingCard=()=>{if(!SESSION.org||!can('admin','manage'))return '';const X=wfDefs();if(!X||!X.ready)return '';const l=wfItems();
 const items=l&&l.data?l.data.wfInstances:null;
 return onboardingCard('workflows',{key:'workflows',icon:'account_tree',label:t('wf_title'),obAnyone:true,onboarding:[
  {id:'wf1',title:t('ob_wf1'),sub:t('ob_wf1s'),done:()=>X.wfs.length>0,act:'wfNew'},
  {id:'wf2',title:t('ob_wf2'),done:()=>items==null?null:items.length>0,act:'wfStartDlg'},
  {id:'wf3',title:t('ob_wf3'),done:()=>items==null?null:items.some(i=>i.round>1),act:'wfGo'}]})};

function wfRow(i,X,extra){const f=wfFacts(i,X);
 const sub=[f.w.name,f.s.name,i.assigneeEmail?t('wf_assignedTo',{e:i.assigneeEmail}):'',i.entityLabel].filter(Boolean).join(' · ');
 const tag=f.overdue?{label:t('wf_overdue'),tone:'bad',icon:'schedule'}:f.done?{label:t('wf_cat_done'),tone:'ok'}:(f.due||f.stepDue)?{label:t('wf_dueOn',{d:fDay(f.due||f.stepDue)}),tone:'neutral'}:null;
 return listItem({icon:extra&&extra.icon||(i.sensitive?'lock':f.done?'task_alt':'account_tree'),tone:extra&&extra.tone||(f.overdue?'hi':f.done?'pri':'lo'),sq:true,title:`#${i.number} ${i.title}`,sub,tag,act:'wfOpen',data:{id:i.id,m:i.module}})}
function wfMineView(X,d){const all=d.wfInstances.filter(i=>X.S[i.status.id]);
 const appr=all.filter(i=>{const a=wfApprState(i,X,d.wfApprovals);return a&&a.can});
 const forOthers=all.filter(i=>!appr.includes(i)&&wfDelegFor(i,X,[]).length);
 const asg=all.filter(i=>!wfFacts(i,X).done&&wfAssignedToMe(i,X)&&!appr.includes(i));
 const que=all.filter(i=>!wfFacts(i,X).done&&!appr.includes(i)&&!asg.includes(i)&&wfQueueMine(i,X));
 const sec=(title,rows,ic,tone)=>rows.length?`<section class="section"><div class="section-h"><div class="t-title-m">${title} <span class="muted num">${rows.length}</span></div></div><div class="list">${rows.map(i=>wfRow(i,X,{icon:ic,tone})).join('')}</div></section>`:'';
 const html=sec(t('wf_myApprove'),appr,'approval','md')+sec(t('wf_myApproveFor'),forOthers,'supervisor_account','md')+sec(t('wf_myAssigned'),asg.sort((a,b)=>(wfFacts(b,X).overdue-wfFacts(a,X).overdue)),null)+sec(t('wf_myQueue'),que,null);
 return wfOooBar()+(html||emptyView('task_alt',t('wf_myNone'),t('wf_myNoneSub')))}
function wfListView(X,d){let rows=d.wfInstances.filter(i=>X.S[i.status.id]);
 if(WFS.lwf)rows=rows.filter(i=>i.workflow.id===WFS.lwf);
 if(WFS.cat==='open')rows=rows.filter(i=>!wfFacts(i,X).done);else if(WFS.cat==='done')rows=rows.filter(i=>wfFacts(i,X).done);
 const wfs=X.wfs.filter(w=>lvlOk(w.module));
 const chips=`<div class="chips" role="group" style="margin-bottom:12px">${['open','done','all'].map(c=>`<button class="chip st ${WFS.cat===c?'on':''}" data-act="wfCat" data-v="${c}" aria-pressed="${WFS.cat===c}">${WFS.cat===c?ms('check'):''}${t(c==='open'?'wf_open':c==='done'?'wf_cat_done':'wf_all')}</button>`).join('')}
  ${wfs.length>1?`<span class="wf-sep" aria-hidden="true"></span>${wfs.map(w=>`<button class="chip st ${WFS.lwf===w.id?'on':''}" data-act="wfLwf" data-v="${w.id}" aria-pressed="${WFS.lwf===w.id}">${WFS.lwf===w.id?ms('check'):''}${esc(w.name)}</button>`).join('')}`:''}</div>`;
 return chips+(rows.length?`<div class="list">${rows.map(i=>wfRow(i,X)).join('')}</div>`:emptyView('inbox',t('wf_noItems'),t('wf_noItemsSub')))}
function wfBoardView(X,d){const wfs=X.wfs.filter(w=>lvlOk(w.module)&&X.steps(w.id).length);if(!wfs.length)return emptyView('view_kanban',t('wf_noItems'),t('wf_noItemsSub'));
 if(!WFS.wf||!wfs.find(w=>w.id===WFS.wf))WFS.wf=wfs[0].id;const w=X.W[WFS.wf];const edit=lvlOk(w.module,'edit');
 const items=d.wfInstances.filter(i=>i.workflow.id===w.id);
 const chips=wfs.length>1?`<div class="chips" role="group" style="margin-bottom:12px">${wfs.map(x=>`<button class="chip st ${x.id===w.id?'on':''}" data-act="wfBoardWf" data-v="${x.id}" aria-pressed="${x.id===w.id}">${x.id===w.id?ms('check'):''}${esc(x.name)}</button>`).join('')}</div>`:'';
 const cols=X.steps(w.id).map(s=>{const its=items.filter(i=>i.status.id===s.id);
  return `<section class="wf-col cat-${s.category}" data-st="${s.id}" aria-label="${esc(s.name)}"><div class="wf-col-h"><span class="t-title-s">${esc(s.name)}</span><span class="t-label-m muted num">${its.length}</span>${s.approvalsNeeded?`<span class="ms sm muted" title="${esc(t(s.approvalsNeeded>1?'wf_apprTwo':'wf_apprOne'))}">approval</span>`:''}</div>
   <div class="wf-col-b">${its.map(i=>{const f=wfFacts(i,X);return `<button class="wf-card st" ${edit?'draggable="true"':''} data-act="wfOpen" data-id="${i.id}" data-m="${esc(i.module)}"><span class="t-label-m muted num">#${i.number}</span><span class="t-body-m wf-card-t">${esc(i.title)}</span><span class="wf-card-f">${f.overdue?wtag(t('wf_overdue'),'bad','schedule'):(f.due||f.stepDue)&&!f.done?wtag(fDay(f.due||f.stepDue),'neutral','event'):''}${i.assigneeEmail?`<span class="avatar xs" title="${esc(i.assigneeEmail)}">${esc(i.assigneeEmail[0].toUpperCase())}</span>`:''}</span></button>`}).join('')}</div></section>`}).join('');
 return chips+`<div class="wf-board" role="list">${cols}</div>`}

/* ---------- item detail ---------- */
function wfDetailView(X){const {id,m}=WFS.open;const l=wfItem(id,m);
 const back=`<div class="page-head"><div class="ph-back"><button class="icon-btn st" data-act="wfClose" aria-label="${t('wf_back')}">${ms('arrow_back','flip')}</button>`;
 if(l.status==='error'&&!l.data)return back+`</div></div>`+errorView(l.error,'wfReload');if(!l.data)return back+`</div></div>`+loadingView();
 const d=l.data,i=d.wfInstances[0];const f=wfFacts(i,X);const edit=lvlOk(i.module,'edit');
 const ap=wfApprState(i,X,d.wfApprovals.filter(a=>a.approverUid===me()||a.personUid===me()).map(a=>({instance:{id:i.id},round:a.round})));
 const dels=wfDelegFor(i,X,d.wfApprovals);
 const vals=Object.fromEntries(d.wfValues.map(v=>[v.field.id,v.answer]));const done=new Set(d.wfCheckDones.map(c=>c.item.id));
 const req=wfReq(i,X);const missF=req.fields.filter(x=>!vals[x.id]),missC=req.checks.filter(x=>!done.has(x.id));
 /* actions */
 let actions='';
 if(ap&&!f.done){const tr=X.paths(f.s.id);const a=tr.find(x=>x.kind==='approve'),dcl=tr.find(x=>x.kind==='decline');
  actions=`<div class="card outlined wf-appr"><div class="t-title-s">${ms('approval')} ${esc(t('wf_apprOf',{a:i.approvals,b:ap.need}))}</div><div class="t-body-m muted">${esc(t(ap.need>1?'wf_apprTwo':'wf_apprOne'))}${ap.mine?' · '+esc(t('wf_youRequested')):ap.again?' · '+esc(t('wf_youApproved')):!ap.eligible?' · '+esc(t('wf_cantApprove')):''}</div>
   ${ap.can&&a&&dcl?`<div class="btn-row" style="margin-top:12px"><button class="btn filled has-icon st" data-act="wfDecide" data-v="approve">${ms('check')}${t('wf_approve')}</button><button class="btn outlined has-icon st" data-act="wfDecide" data-v="decline">${ms('close')}${t('wf_decline')}</button></div>`:''}
   ${a&&dcl?dels.map(x=>`<div class="t-body-s muted" style="margin-top:12px">${esc(t('wf_actFor',{e:x.fromEmail,d:fDay(new Date(x.endsAt))}))}</div><div class="btn-row" style="margin-top:4px"><button class="btn tonal has-icon st" data-act="wfDecide" data-v="approve" data-dl="${x.id}" data-for="${esc(x.fromUid)}" data-fe="${esc(x.fromEmail)}">${ms('check')}${esc(t('wf_approveFor',{e:x.fromEmail}))}</button><button class="btn outlined has-icon st" data-act="wfDecide" data-v="decline" data-dl="${x.id}" data-for="${esc(x.fromUid)}" data-fe="${esc(x.fromEmail)}">${ms('close')}${esc(t('wf_declineFor',{e:x.fromEmail}))}</button></div>`).join(''):''}</div>`}
 else if(!f.done||X.paths(f.s.id).length){const tr=X.paths(f.s.id).filter(x=>x.kind==='move');
  actions=tr.length&&edit?`<div class="btn-row wf-moves">${tr.map((x,k)=>`<button class="btn ${k===0?'filled':'tonal'} has-icon st" data-act="wfMove" data-tr="${x.id}">${ms(X.S[x.to]&&X.S[x.to].category==='done'?'task_alt':'arrow_forward','flip')}${esc(x.name)}</button>`).join('')}</div>`:''}
 const gateNote=!f.done&&(req.fields.length||req.checks.length)?`<div class="wf-gate ${missF.length||missC.length?'':'ok'}">${ms(missF.length||missC.length?'info':'check_circle')}<span>${missF.length||missC.length?esc(t('wf_needBefore',{x:[missF.length?t('wf_nFields',{n:missF.length}):'',missC.length?t('wf_nChecks',{n:missC.length}):''].filter(Boolean).join(', ')})):esc(t('wf_ready'))}</span></div>`:'';
 /* fields and checklist */
 const fieldInput=(fd)=>{const v=vals[fd.id]||'';const dis=edit?'':'disabled';const id='wff_'+fd.id;
  const attrs=`data-wffield="${fd.id}" data-st="${fd.st}" data-req="${fd.required?1:0}" ${dis}`;
  const label=fd.label+(fd.required?' *':'');
  if(fd.kind==='yesno')return field({id,label,kind:'select',value:v,options:[['',t('wf_choose')],['yes',t('wf_yes')],['no',t('wf_no')]],attrs});
  return field({id,label,kind:fd.kind==='longtext'?'textarea':fd.kind==='number'?'number':fd.kind==='date'?'date':'text',value:v,attrs})};
 const checkRow=c=>`<button class="wf-check st ${done.has(c.id)?'on':''}" role="checkbox" aria-checked="${done.has(c.id)}" data-act="${edit?'wfTick':'wfNoop'}" data-c="${c.id}" data-st="${c.st}" data-req="${c.required?1:0}" ${edit?'':'disabled'}>${ms(done.has(c.id)?'check_box':'check_box_outline_blank',done.has(c.id)?'fill':'')}<span>${esc(c.title)}${c.required?` <span class="tag neutral">${t('wf_required')}</span>`:''}</span></button>`;
 const cur=X.fields(f.s.id),curC=X.checks(f.s.id);
 const thisStep=(cur.length||curC.length)?`<section class="section"><div class="section-h"><div class="t-title-m">${t('wf_thisStep')}: ${esc(f.s.name)}</div></div>${cur.length?`<div class="form wf-form">${cur.map(fieldInput).join('')}</div>`:''}${curC.length?`<div class="wf-checks">${curC.map(checkRow).join('')}</div>`:''}</section>`:'';
 const others=X.steps(i.workflow.id).filter(s=>s.id!==f.s.id&&(X.fields(s.id).length||X.checks(s.id).length));
 const otherHtml=others.length?`<section class="section"><details class="wf-other"><summary class="t-title-m">${t('wf_earlier')}</summary>${others.map(s=>`<div class="t-title-s" style="margin:16px 0 12px">${esc(s.name)}</div>${X.fields(s.id).length?`<div class="form wf-form">${X.fields(s.id).map(fieldInput).join('')}</div>`:''}${X.checks(s.id).length?`<div class="wf-checks">${X.checks(s.id).map(checkRow).join('')}</div>`:''}`).join('')}</details></section>`:'';
 const tasks=`<section class="section"><div class="section-h"><div class="t-title-m">${t('wf_tasks')}</div></div><div class="list">${d.wfTasks.map(k=>`<button class="li st wf-task" data-act="${edit?'wfTask':'wfNoop'}" data-k="${k.id}" data-v="${k.done?0:1}" role="checkbox" aria-checked="${k.done}" ${edit?'':'disabled'}>${ms(k.done?'check_box':'check_box_outline_blank',k.done?'fill':'')}<span class="grow t-body-l ${k.done?'wf-strike':''}">${esc(k.title)}</span>${k.auto?wtag(t('wf_auto'),'info','bolt'):''}</button>`).join('')||`<div class="empty">${t('wf_noTasks')}</div>`}</div>
  ${edit?`<div class="wf-inline"><label class="tf"><input id="wf_task" maxlength="160" aria-label="${t('wf_taskPh')}" placeholder="${t('wf_taskPh')}"></label><button class="btn tonal st" data-act="wfAddTask">${t('wf_addTask')}</button></div>`:''}</section>`;
 const comments=`<section class="section"><div class="section-h"><div class="t-title-m">${t('wf_comments')}</div></div>${d.wfComments.length?`<div class="list">${d.wfComments.map(c=>`<div class="li wf-cmt"><span class="avatar">${esc((c.authorEmail||'?')[0].toUpperCase())}</span><span class="grow"><div class="t-label-l">${esc(c.authorEmail)} <span class="muted num">· ${fWhen(c.at)}</span></div><div class="t-body-m wf-pre">${esc(c.body)}</div></span></div>`).join('')}</div>`:`<div class="empty">${t('wf_noComments')}</div>`}
  ${edit?`<div class="wf-inline"><label class="tf"><textarea id="wf_cmt" maxlength="4000" aria-label="${t('wf_commentPh')}" placeholder="${t('wf_commentPh')}"></textarea></label><button class="btn tonal st" data-act="wfComment">${t('wf_comment')}</button></div>`:''}</section>`;
 const evText=e=>e.kind==='start'?t('wf_ev_start',{s:e.toName}):e.kind==='move'?t('wf_ev_move',{a:e.fromName,b:e.toName})+(e.detail?' · '+e.detail:''):e.kind==='approve'?t('wf_ev_approve',{a:e.fromName})+' · '+e.detail+(e.toName?' → '+e.toName:'')+(e.onBehalfEmail?' · '+t('wf_ev_onBehalf',{x:e.actorEmail,y:e.onBehalfEmail}):''):e.kind==='decline'?t('wf_ev_decline',{a:e.fromName})+' → '+e.toName+(e.detail?' · '+e.detail:'')+(e.onBehalfEmail?' · '+t('wf_ev_onBehalfD',{x:e.actorEmail,y:e.onBehalfEmail}):''):e.kind==='assign'?(e.detail?t('wf_ev_assign',{e:e.detail}):t('wf_ev_unassign')):e.kind==='due'?t('wf_ev_due'):e.kind==='task'?t('wf_ev_task',{x:e.detail}):e.kind;
 const evIc={start:'play_arrow',move:'arrow_forward',approve:'check_circle',decline:'cancel',assign:'person',due:'event',task:'checklist'};
 const history=`<section class="section"><div class="section-h"><div class="t-title-m">${t('wf_history')}</div></div><div class="list">${d.wfEvents.slice().reverse().map(e=>`<div class="li"><span class="lead sq lo">${ms(evIc[e.kind]||'history','flip')}</span><span class="grow"><div class="t-body-m">${esc(evText(e))}</div><div class="t-body-s muted num">${esc(e.actorEmail)} · ${fWhen(e.at)}</div>${e.notify?`<div class="t-body-s wf-notsent">${ms('unsubscribe','sm')}${esc(t('wf_notSent'))}</div>`:''}</span></div>`).join('')}</div></section>`;
 const details=`<div class="card outlined wf-kv">${kv('flag',t('wf_status'),wtag(f.s.name,WF_TONE[f.s.category])+' '+`<span class="muted">${t('wf_cat_'+f.s.category)}</span>`)}
  ${kv('person',t('wf_assignee'),esc(i.assigneeEmail||t('wf_unassigned'))+(edit&&!f.done?` <button class="btn text st wf-mini" data-act="wfAssignDlg">${t('wf_assign')}</button>`:''))}
  ${kv('event',t('wf_due'),(f.due?esc(fDay(f.due)):`<span class="muted">${t('wf_noDue')}</span>`)+(f.stepDue&&!f.done?`<div class="t-body-s muted">${esc(t('wf_stepDue',{d:fDay(f.stepDue)}))}</div>`:'')+(edit?` <button class="btn text st wf-mini" data-act="wfDueDlg">${t('wf_setDue')}</button>`:''))}
  ${kv('account_tree',t('wf_workflow'),esc(f.w.name))}${kv('domain',t('wf_area'),esc(wfModName(i.module)))}
  ${i.entityLabel||i.entityId?kv('link',t('wf_linked'),`<button class="btn text st wf-mini" data-act="wfOpenRecord" data-m="${esc(i.module)}" data-e="${esc(i.entity)}" data-id="${esc(i.entityId)}">${esc(i.entityLabel||i.entityId)}</button>`):''}
  ${kv('person_add',t('wf_requested'),esc(i.requesterEmail))}${kv('schedule',t('wf_started'),esc(fWhen(i.createdAt)))}</div>
  ${lvlOk(i.module,'manage')?`<div class="btn-row" style="margin-top:12px"><button class="btn text has-icon st" data-act="wfRenameDlg">${ms('edit')}${t('wf_rename')}</button><button class="btn text has-icon st wf-danger" data-act="wfDeleteItem">${ms('delete')}${t('wf_delete')}</button></div>`:edit?`<div class="btn-row" style="margin-top:12px"><button class="btn text has-icon st" data-act="wfRenameDlg">${ms('edit')}${t('wf_rename')}</button></div>`:''}`;
 return back+`<div><div class="t-label-l muted num">#${i.number} · ${esc(f.w.name)}</div><div class="t-headline">${esc(i.title)}</div></div></div>${f.overdue?wtag(t('wf_overdue'),'bad','schedule'):''}</div>
  <div class="wf-status-row">${wtag(f.s.name,WF_TONE[f.s.category],f.done?'task_alt':f.s.approvalsNeeded?'approval':'radio_button_checked')}${i.sensitive?wtag(t('wf_private'),'warn','lock'):''}${l.refreshing?`<span class="spinner xs" aria-hidden="true"></span>`:''}</div>
  ${actions}${gateNote}
  <div class="cols"><div>${thisStep}${otherHtml}${tasks}${comments}</div><div><section class="section"><div class="section-h"><div class="t-title-m">${t('wf_details')}</div></div>${details}</section>${history}</div></div>`}

/* ---------- start dialog ---------- */
WF.startDlg=function(o={},errs={},v){const X=wfDefs();if(!X||!X.ready){snack(t('loading'),'hourglass_empty');return}
 let wfs=startableWfs(X);if(o.module)wfs=wfs.filter(w=>w.module===o.module&&(!w.entity||!o.entity||w.entity===o.entity));
 if(!wfs.length){snack(t('wf_noWfFor'),'info');return}
 v=v||{wf:o.workflowId||(wfs.length===1?wfs[0].id:''),title:o.title||o.entityLabel||'',due:''};WF._start={o};
 openDlg(head(t('wf_start'))+`<div class="dlg-body"><div class="form" style="padding-top:8px">
  ${field({id:'wfs_wf',label:t('wf_pickWf'),kind:'select',value:v.wf,err:errs.wf,options:[['',t('wf_choose')],...wfs.map(w=>[w.id,w.name+(o.module?'':' · '+wfModName(w.module))])]})}
  ${o.entityLabel?`<div class="wf-linkline">${ms('link')}<span>${esc(t('wf_linked'))}: <b>${esc(o.entityLabel)}</b></span></div>`:''}
  ${field({id:'wfs_title',label:t('wf_itemTitle'),value:v.title,err:errs.title,autofocus:true,attrs:'maxlength="200"'})}
  ${field({id:'wfs_due',label:t('wf_dueOpt'),kind:'date',value:v.due,optional:true})}
 </div></div><div class="dlg-foot"><button class="btn text st" data-act="closeDlg">${t('cancel')}</button><button class="btn filled st" data-act="wfStartSave">${t('wf_startShort')}</button></div>`)};
async function wfStartSave(el){const o=(WF._start||{}).o||{};const v={wf:val('wfs_wf'),title:val('wfs_title'),due:val('wfs_due')};const e={};
 if(!v.wf)e.wf=t('wf_pickErr');if(!v.title||v.title.length<2)e.title=t('wf_titleErr');if(Object.keys(e).length)return WF.startDlg(o,e,v);
 const X=wfDefs();const w=X.W[v.wf];
 const r=await mutate('WfStart',{workflowId:v.wf,module:w.module,entity:o.entity||'',entityId:o.entityId?String(o.entityId):'',entityLabel:o.entityLabel||'',title:v.title,dueOn:v.due||null,sensitive:!!o.sensitive},{btn:el,close:'own'});
 if(r){const id=r.wfInstance_insert.id;const st=X.start(w.id);if(st&&st.followUp)try{await db.m('WfAutoFollowUp',{id,module:w.module,statusId:st.id,round:1})}catch(e){}
  await wfRefresh();const it=(wfItems().data||{wfInstances:[]}).wfInstances.find(x=>x.id===id);snack(t('wf_started2',{n:it?it.number:''}),'play_arrow');
  if(!o.stay){WFS.open={id,m:w.module};WFS.edit=null;go('workflows')}}}

/* ---------- moves, approvals and fields ---------- */
function curItem(){const o=WFS.open;if(!o)return null;const l=LOADS[lkey('wf.item.'+o.id)];return l&&l.data?l.data.wfInstances[0]:null}
async function wfDoMove(i,tr,btn){const X=wfDefs();const req=wfReq(i,X);
 const r=await mutate('WfMove',{id:i.id,module:i.module,workflowId:i.workflow.id,transitionId:tr.id,fromId:i.status.id,round:i.round,gate:tr.gate,reqFields:req.fields.length,reqChecks:req.checks.length},{btn,success:t('wf_moved',{s:X.S[tr.to]?X.S[tr.to].name:''}),icon:'arrow_forward'});
 if(r){const to=X.S[tr.to];if(to&&to.followUp)try{await db.m('WfAutoFollowUp',{id:i.id,module:i.module,statusId:to.id,round:i.round+1})}catch(e){}await wfRefresh()}
 return r}
function wfDecideDlg(kind,err,dl){WF._dl=dl||null;openDlg(head(dl?esc(t(kind==='approve'?'wf_approveFor':'wf_declineFor',{e:dl.fe})):t(kind==='approve'?'wf_approve':'wf_decline'))+`<div class="dlg-body"><div class="form" style="padding-top:8px">${field({id:'wf_note',label:t(kind==='approve'?'wf_note':'wf_reason'),kind:'textarea',err,autofocus:true,attrs:'maxlength="1000"'})}</div></div>
 <div class="dlg-foot"><button class="btn text st" data-act="closeDlg">${t('cancel')}</button><button class="btn filled st" data-act="wfDecideSave" data-v="${kind}">${t(kind==='approve'?'wf_approve':'wf_decline')}</button></div>`)}
async function wfDecideSave(kind,el){const i=curItem();if(!i)return;const X=wfDefs();const s=X.S[i.status.id];const note=val('wf_note')||'';
 const dl=WF._dl;if(kind==='decline'&&note.length<3)return wfDecideDlg(kind,t('wf_reasonErr'),dl);
 const tr=X.paths(s.id).find(x=>x.kind===kind);if(!tr){snack(t('wf_apprWarn'),'error');return}
 const vars={id:i.id,module:i.module,workflowId:i.workflow.id,statusId:s.id,round:i.round,need:s.approvalsNeeded,rule:s.assignType,level:s.assignLevel,transitionId:tr.id,note};if(dl){vars.forUid=dl.for;vars.delegationId=dl.dl}
 const r=await mutate((kind==='approve'?'WfApprove':'WfDecline')+(dl?'For':''),vars,{btn:el,close:'own',success:t(kind==='approve'?'wf_approved':'wf_declined'),icon:kind==='approve'?'check_circle':'cancel'});
 if(r){const moved=kind==='decline'||i.approvals+1>=s.approvalsNeeded;const to=X.S[tr.to];if(moved&&to&&to.followUp)try{await db.m('WfAutoFollowUp',{id:i.id,module:i.module,statusId:to.id,round:i.round+1})}catch(e){}await wfRefresh()}}
/* Fields save as soon as they change. The page is not redrawn while the person is typing in another field. */
const WF_PENDING=new Set();
const wfSettle=()=>Promise.all([...WF_PENDING]).catch(()=>{});
function wfSaveField(el){const p=wfSaveField1(el);WF_PENDING.add(p);p.finally(()=>WF_PENDING.delete(p));return p}
async function wfSaveField1(el){const i=curItem();if(!i)return;const X=wfDefs();const fid=el.dataset.wffield;const v=String(el.value||'').trim();
 const l=LOADS[lkey('wf.item.'+i.id)];const had=l.data.wfValues.find(x=>x.field.id===fid);
 try{if(v)await db.m('WfSetValue',{id:i.id,module:i.module,workflowId:i.workflow.id,fieldId:fid,statusId:el.dataset.st,required:el.dataset.req==='1',answer:v});
  else if(had)await db.m('WfClearValue',{id:i.id,module:i.module,fieldId:fid});else return;
  l.data={...l.data,wfValues:v?[...l.data.wfValues.filter(x=>x.field.id!==fid),{field:{id:fid},answer:v,updatedAt:new Date().toISOString()}]:l.data.wfValues.filter(x=>x.field.id!==fid)};
  snack(t('wf_saved'));const a=document.activeElement;if(!a||!a.closest||!a.closest('#main input,#main textarea,#main select'))render()}
 catch(e){snack(e.message||t('genericErr'),'error')}}
document.addEventListener('change',e=>{const el=e.target;if(el&&el.dataset&&el.dataset.wffield)wfSaveField(el)});

/* ---------- drag and drop on the board (tap a card to open it; moves are also buttons on the item) ---------- */
async function wfMoveTo(id,toSt){const X=wfDefs();const d=(wfItems()||{}).data;if(!X||!d)return;const i=d.wfInstances.find(x=>x.id===id);if(!i||i.status.id===toSt)return;
 const from=X.S[i.status.id],to=X.S[toSt];if(from.approvalsNeeded){snack(t('wf_useAppr'),'approval');return}
 const tr=X.paths(from.id).find(x=>x.to===toSt&&x.kind==='move');if(!tr){snack(t('wf_noPath',{a:from.name,b:to?to.name:''}),'block');return}
 await wfDoMove(i,tr,null)}
document.addEventListener('dragstart',e=>{const c=e.target.closest&&e.target.closest('.wf-card[draggable="true"]');if(!c)return;WFS.drag=c.dataset.id;try{e.dataTransfer.setData('text/plain',c.dataset.id);e.dataTransfer.effectAllowed='move'}catch(x){}c.classList.add('dragging')});
document.addEventListener('dragend',e=>{document.querySelectorAll('.wf-card.dragging,.wf-col.drop').forEach(x=>x.classList.remove('dragging','drop'))});
document.addEventListener('dragover',e=>{const col=WFS.drag&&e.target.closest&&e.target.closest('.wf-col');if(!col)return;e.preventDefault();document.querySelectorAll('.wf-col.drop').forEach(x=>x!==col&&x.classList.remove('drop'));col.classList.add('drop')});
document.addEventListener('drop',e=>{const col=WFS.drag&&e.target.closest&&e.target.closest('.wf-col');if(!col)return;e.preventDefault();const id=WFS.drag;WFS.drag=null;col.classList.remove('drop');wfMoveTo(id,col.dataset.st)});

/* ---------- Home, notifications and global search ---------- */
WF.attention=()=>{if(!SESSION.org||!SESSION.user)return [];const X=wfDefs();if(!X||!X.ready)return [];const l=wfItems();if(!l||!l.data)return [];
 const out=[];for(const i of l.data.wfInstances){if(!X.S[i.status.id])continue;const a=wfApprState(i,X,l.data.wfApprovals);const f=wfFacts(i,X);
  if(a&&!a.can&&wfDelegFor(i,X,[]).length)out.push({icon:'supervisor_account',tone:'md',sq:true,title:`#${i.number} ${i.title}`,sub:t('wf_myApproveFor')+' · '+f.w.name,act:'wfOpen',data:{id:i.id,m:i.module}});
  if(a&&a.can)out.push({icon:'approval',tone:'md',sq:true,title:`#${i.number} ${i.title}`,sub:t('wf_myApprove')+' · '+f.w.name,act:'wfOpen',data:{id:i.id,m:i.module}});
  else if(f.overdue&&wfAssignedToMe(i,X))out.push({icon:'schedule',tone:'hi',sq:true,title:`#${i.number} ${i.title}`,sub:t('wf_overdue')+' · '+f.s.name,act:'wfOpen',data:{id:i.id,m:i.module}})}
 return out.slice(0,4)};
WF.search=q=>{const X=wfDefs();const l=wfItems();if(!X||!X.ready||!l||!l.data)return [];const n=q.replace(/^#/,'');
 return l.data.wfInstances.filter(i=>X.S[i.status.id]&&(i.title.toLowerCase().includes(q)||String(i.number)===n||(i.entityLabel||'').toLowerCase().includes(q))).slice(0,5)
  .map(i=>({icon:'account_tree',title:`#${i.number} ${i.title}`,sub:t('wf_title')+' · '+X.S[i.status.id].name,act:'wfOpen',data:{id:i.id,m:i.module}}))};

/* ---------- module API: MH.workflowCard({module, entity, entityId, entityLabel}) ---------- */
/* MH.workflowCard(spec) returns a slot that repaints itself (also inside dialogs) whenever workflow data changes.
   spec: {module, entity, entityId, entityLabel, sensitive, onChange(items)} */
const WF_CARDS={};let wfCardSeq=0;
function wfCardInner(o){if(!o||!o.module||!SESSION.org||!lvlOk(o.module))return '';const canSens=lvlOk(o.module,'edit');if(o.sensitive&&!canSens)return '';
 const X=wfDefs();if(!X||!X.ready)return '';
 const avail=X.wfs.filter(w=>w.module===o.module&&(!w.entity||!o.entity||w.entity===o.entity));
 const l=loader(`wf.rec.${o.module}.${o.entity||''}.${o.entityId}`,async()=>{const r=await db.q('WfRecord',{module:o.module,entity:o.entity||'',entityId:String(o.entityId),canSens});return {wfInstances:noteSens(mergeIds(r.wfInstances,canSens?r.sens:[]).sort((a,b)=>b.number-a.number))}});
 const its=l.data?l.data.wfInstances:[];if(!avail.length&&!its.length)return '';
 const canStart=lvlOk(o.module,'edit')&&avail.some(w=>w.active&&X.start(w.id));
 const rows=its.map(i=>{const f=wfFacts(i,X);return `<button class="li st" data-act="wfOpen" data-id="${i.id}" data-m="${esc(i.module)}"><span class="lead sq ${f.done?'pri':f.overdue?'hi':'lo'}">${ms(f.done?'task_alt':'account_tree')}</span><span class="grow"><div class="t-body-l">#${i.number} ${esc(i.title)}${i.sensitive?` ${ms('lock','sm muted')}`:''}</div><div class="t-body-m muted">${esc(f.w.name)}${f.stepDue&&!f.done?' · '+esc(t('wf_stepDue',{d:fDay(f.stepDue)})):''}</div></span>${wtag(f.s.name,WF_TONE[f.s.category])}</button>`}).join('');
 return `<section class="card outlined wf-rec" aria-label="${t('wf_card')}"><div class="section-h"><div class="t-title-m">${ms('account_tree')} ${t('wf_card')}</div>${canStart?`<button class="btn tonal has-icon st" data-act="wfStartFor" ${dataAttrs({m:o.module,e:o.entity||'',id:o.entityId,l:o.entityLabel||'',s:o.sensitive?1:''})}>${ms('play_arrow')}${t('wf_start')}</button>`:''}</div>
  ${!l.data?(l.status==='error'?`<div class="t-body-m muted">${esc(l.error.message)}</div>`:`<div class="t-body-m muted">${t('loading')}</div>`):rows?`<div class="list">${rows}</div>`:''}</section>`}
WF.card=function(o){if(!o||!o.module)return '';const key=JSON.stringify([o.module,o.entity||'',String(o.entityId),!!o.sensitive]);
 let c=WF_CARDS[key];if(!c)c=WF_CARDS[key]={n:++wfCardSeq,o,sig:null};else c.o=o;
 return `<div class="wf-slot" data-wfc="${c.n}">${wfCardInner(o)}</div>`};
/* Repaint every card on screen (page and dialog); call onChange when the record's items change. Runs after each render. */
WF.repaintCards=function(){const byN={};for(const k in WF_CARDS)byN[WF_CARDS[k].n]=WF_CARDS[k];
 document.querySelectorAll('[data-wfc]').forEach(el=>{const c=byN[el.dataset.wfc];if(!c)return;const h=wfCardInner(c.o);if(el.__h!==h&&el.innerHTML!==h){el.innerHTML=h}el.__h=h;
  const l=LOADS[lkey(`wf.rec.${c.o.module}.${c.o.entity||''}.${c.o.entityId}`)];const its=l&&l.data?l.data.wfInstances:null;
  if(its&&c.o.onChange){const sig=its.map(i=>i.id+':'+i.status.id+':'+i.round).join('|');if(sig!==c.sig){const first=c.sig===null;c.sig=sig;if(!first)safe(()=>c.o.onChange(its))}}})};
onOrgChange(()=>{for(const k in WF_CARDS)delete WF_CARDS[k];for(const k in WF_SENS)delete WF_SENS[k]});

/* ---------- builder ---------- */
function wfSetupView(X){if(!X.wfs.length)return emptyView('account_tree',t('wf_none'),t('wf_noneAdmin'),`<button class="btn filled has-icon st" data-act="wfNew">${ms('add')}${t('wf_create')}</button>`);
 const counts={};const l=wfItems();if(l&&l.data)for(const i of l.data.wfInstances)counts[i.workflow.id]=(counts[i.workflow.id]||0)+1;
 return `<div class="list">${X.wfs.map(w=>{const tp=WF_TPL.find(x=>x.k===w.template);return `<button class="li st" data-act="wfEdit" data-id="${w.id}"><span class="lead sq ${w.active?'pri':'lo'}">${ms(tp?tp.icon:'account_tree')}</span><span class="grow"><div class="t-body-l">${esc(w.name)}</div><div class="t-body-m muted">${esc([wfModName(w.module),t('wf_nSteps',{n:X.steps(w.id).length}),counts[w.id]?t('wf_nItems',{n:counts[w.id]}):''].filter(Boolean).join(' · '))}</div></span>${w.active?'':wtag(t('wf_off'),'neutral')}${ms('chevron_right','flip muted')}</button>`}).join('')}</div>`}
const wfModOptions=()=>[['workflows',t('wf_orgWide')],...ACCESS_MODULES.filter(m=>m!=='admin'&&m!=='workflows'&&byKey[m]&&ON[m]).map(m=>[m,modName(m)])];
function wfNewWizard(){return wizard({id:'wf.new',title:t('wf_new'),finishLabel:t('wf_create'),initial:{tpl:'',name:'',desc:'',module:'workflows',lines:''},
 steps:[
  {id:'from',title:t('wf_from'),sub:t('wf_fromSub'),
   render:v=>`<div class="wf-tpls" role="radiogroup" aria-label="${t('wf_from')}">${[{k:'',icon:'add',name:WT(t('wf_blank'),t('wf_blank')),desc:WT(t('wf_blankSub'),t('wf_blankSub'))},...WF_TPL].map(tp=>`<button type="button" class="wf-tpl st ${v.tpl===tp.k?'on':''}" role="radio" aria-checked="${v.tpl===tp.k}" data-act="wfPickTpl" data-k="${tp.k}"><span class="lead sq ${v.tpl===tp.k?'pri':'ter'}">${ms(tp.icon)}</span><span class="grow"><span class="t-body-l">${esc(L(tp.name))}</span><span class="t-body-s muted">${esc(L(tp.desc))}</span></span>${v.tpl===tp.k?ms('check_circle','fill wf-pick'):''}</button>`).join('')}</div>`,
   read:()=>{const b=$('#dlg .wf-tpl.on');return {tpl:b?b.dataset.k:''}}},
  {id:'name',title:t('wf_nameStep'),
   render:(v,e)=>field({id:'wn_name',label:t('wf_name'),value:v.name,err:e.name,autofocus:true,attrs:'maxlength="120"'})+field({id:'wn_desc',label:t('wf_desc'),kind:'textarea',value:v.desc,optional:true,attrs:'maxlength="1000"'})+field({id:'wn_mod',label:t('wf_module'),kind:'select',value:v.module,options:wfModOptions(),help:t('wf_moduleHelp')})+`<div class="switch-row"><div><div class="t-body-l">${t('wf_sens')}</div><div class="t-body-m muted">${t('wf_sensSub')}</div></div><button type="button" class="switch ${v.sensitive?'on':''}" id="wn_sens" data-act="toggleSwitch" role="switch" aria-checked="${!!v.sensitive}" aria-label="${t('wf_sens')}"></button></div>`,
   read:()=>({name:val('wn_name'),desc:val('wn_desc'),module:val('wn_mod'),sensitive:!!val('wn_sens')}),
   validate:v=>(!v.name||v.name.length<2)?{name:t('wf_nameErr')}:null,
   summary:v=>[[t('wf_name'),esc(v.name)],[t('wf_desc'),esc(v.desc)],[t('wf_module'),esc(wfModName(v.module))],[t('wf_sens'),esc(t(v.sensitive?'wf_yes':'wf_no'))]]},
  {id:'steps',title:t('wf_stepsStep'),
   render:(v,e)=>{const tp=WF_TPL.find(x=>x.k===v.tpl);if(tp)return `<div class="wf-tpl-prev">${tp.st.map(([k,n,c,o],ix)=>`<div class="wf-tpl-st"><span class="wz-dot num">${ix+1}</span><span class="grow t-body-l">${esc(L(n))}</span>${o.appr?wtag(t(o.appr>1?'wf_appr2':'wf_appr1'),'warn','approval'):''}${wtag(t('wf_cat_'+c),WF_TONE[c])}</div>`).join('')}</div><p class="t-body-s muted">${esc(t('wf_tplPreview',{s:tp.st.length,p:tp.pa.length,f:tp.fi.length,c:tp.ch.length}))}</p>`;
    return field({id:'wn_lines',label:t('wf_stepsLines'),kind:'textarea',value:v.lines||[t('wf_cat_todo'),t('wf_cat_doing'),t('wf_cat_done')].join('\n'),err:e.lines,help:t('wf_stepsHelp'),autofocus:true})},
   read:v=>{const x=val('wn_lines');return x===undefined?null:{lines:x}},
   validate:v=>{if(WF_TPL.find(x=>x.k===v.tpl))return null;const n=String(v.lines||'').split('\n').map(s=>s.trim()).filter(Boolean);return n.length<2?{lines:t('wf_stepsErr')}:null},
   summary:v=>{const tp=WF_TPL.find(x=>x.k===v.tpl);const names=tp?tp.st.map(s=>L(s[1])):String(v.lines||'').split('\n').map(s=>s.trim()).filter(Boolean);return [[t('wf_steps'),esc(names.join(' → '))]]}}],
 onFinish:async(v,btn)=>{btn.textContent=t('wf_creating');const id=await wfInstall(v);if(!id)return null;snack(t('wf_created'),'account_tree');WFS.edit=id;WFS.tab='setup';go('workflows');return true}})}
/* Creates a workflow from a template or from a list of step names, one builder operation at a time (each is checked and audited). */
async function wfInstall(v){const tp=WF_TPL.find(x=>x.k===v.tpl);
 try{const r=await db.m('WfCreateWorkflow',{name:v.name,description:v.desc||'',module:v.module,entity:tp?tplEntity(tp,v.module):'',template:tp?tp.k:'',sensitive:!!(v.sensitive||(tp&&tp.sensitive))});const wid=r.wfWorkflow_insert.id;
  const ids={};const st=tp?tp.st:String(v.lines).split('\n').map(s=>s.trim()).filter(Boolean).map((n,ix,a)=>['s'+ix,n,ix===0?'todo':ix===a.length-1?'done':'doing',ix===0?{start:1}:{}]);
  for(let ix=0;ix<st.length;ix++){const [k,n,c,o]=st[ix];const asg=o.assign||['keep'];
   const x=await db.m('WfAddStatus',{workflowId:wid,name:L(n),category:c,position:ix*10,isStart:!!o.start,assignType:asg[0],assignLevel:asg[1]||'',assigneeUid:'',assigneeEmail:'',slaDays:o.sla||0,notify:!!o.notify,followUp:o.followUp?L(o.followUp):'',approvalsNeeded:o.appr||0});ids[k]=x.wfStatus_insert.id}
  const pa=tp?tp.pa:st.slice(0,-1).map((s,ix)=>[s[0],st[ix+1][0],WT('Move to '+st[ix+1][1],'نقل إلى '+st[ix+1][1])]);
  for(let ix=0;ix<pa.length;ix++){const [a,b,n,kind,gate]=pa[ix];await db.m('WfAddTransition',{workflowId:wid,fromId:ids[a],toId:ids[b],name:L(n),kind:kind||'move',gate:gate===undefined?true:!!gate,position:ix*10})}
  if(tp){for(let ix=0;ix<tp.fi.length;ix++){const [s,n,k,rq]=tp.fi[ix];await db.m('WfAddField',{workflowId:wid,statusId:ids[s],label:L(n),kind:k,required:!!rq,position:ix*10})}
   for(let ix=0;ix<tp.ch.length;ix++){const [s,n,rq]=tp.ch[ix];await db.m('WfAddCheck',{workflowId:wid,statusId:ids[s],title:L(n),required:!!rq,position:ix*10})}}
  await refresh('wf.');return wid}
 catch(e){snack(e.message||t('genericErr'),'error');invalidate('wf.defs');render();return null}}

function wfEditView(X){const w=X.W[WFS.edit];if(!w){WFS.edit=null;return wfSetupView(X)}
 const steps=X.steps(w.id);const hasStart=steps.some(s=>s.isStart);
 const stepCard=(s,ix)=>{const tr=X.paths(s.id);const fs=X.fields(s.id),cs=X.checks(s.id);const apprBad=s.approvalsNeeded&&!(tr.some(x=>x.kind==='approve')&&tr.some(x=>x.kind==='decline'));
  const rule=s.assignType==='person'?s.assigneeEmail:s.assignType==='role'?t('wf_lvl_'+(s.assignLevel||'edit')):t('wf_ar_'+s.assignType);
  return `<section class="card outlined wf-step" aria-label="${esc(s.name)}"><div class="wf-step-h"><span class="wz-dot num">${ix+1}</span><div class="grow"><div class="t-title-m">${esc(s.name)}</div><div class="wf-badges">${wtag(t('wf_cat_'+s.category),WF_TONE[s.category])}${s.isStart?wtag(t('wf_firstStep'),'info','play_arrow'):''}${s.approvalsNeeded?wtag(t(s.approvalsNeeded>1?'wf_appr2':'wf_appr1'),'warn','approval'):''}${s.slaDays?wtag(t('wf_slaTag',{n:s.slaDays}),'neutral','timer'):''}${wtag(rule,'neutral','person')}${s.notify?wtag(t('wf_notify'),'neutral','notifications'):''}${s.followUp?wtag(s.followUp,'neutral','bolt'):''}</div></div><button class="btn text st" data-act="wfStepDlg" data-id="${s.id}">${t('wf_edit')}</button></div>
   ${apprBad?`<div class="wf-gate">${ms('warning')}<span>${t('wf_apprWarn')}</span></div>`:''}
   <div class="wf-sub"><div class="t-label-l muted">${t('wf_paths')}</div>${tr.length?tr.map(x=>`<div class="wf-subrow">${ms(x.kind==='approve'?'check_circle':x.kind==='decline'?'cancel':'arrow_forward','flip sm')}<span class="grow">${esc(x.name)} → <b>${esc(X.S[x.to]?X.S[x.to].name:'?')}</b>${x.gate?'':` <span class="muted">· ${t('wf_gate')}: ${t('wf_off')}</span>`}</span><button class="icon-btn st sm" data-act="wfDelPath" data-id="${x.id}" aria-label="${t('wf_remove')} ${esc(x.name)}">${ms('close')}</button></div>`).join(''):`<div class="t-body-s muted">${t('wf_noPaths')}</div>`}
    ${fs.length?`<div class="t-label-l muted" style="margin-top:8px">${t('wf_fields')}</div>${fs.map(f=>`<div class="wf-subrow">${ms('short_text','sm')}<span class="grow">${esc(f.label)} <span class="muted">· ${t('wf_fk_'+f.kind)}${f.required?' · '+t('wf_required'):''}</span></span><button class="btn text st wf-mini" data-act="wfFieldDlg" data-id="${f.id}" data-st="${s.id}">${t('wf_edit')}</button></div>`).join('')}`:''}
    ${cs.length?`<div class="t-label-l muted" style="margin-top:8px">${t('wf_checklist')}</div>${cs.map(c=>`<div class="wf-subrow">${ms('checklist','sm')}<span class="grow">${esc(c.title)}${c.required?` <span class="muted">· ${t('wf_required')}</span>`:''}</span><button class="btn text st wf-mini" data-act="wfCheckDlg" data-id="${c.id}" data-st="${s.id}">${t('wf_edit')}</button></div>`).join('')}`:''}
    <div class="btn-row wf-adds"><button class="btn text has-icon st" data-act="wfPathDlg" data-st="${s.id}">${ms('add')}${t('wf_addPath')}</button><button class="btn text has-icon st" data-act="wfFieldDlg" data-st="${s.id}">${ms('add')}${t('wf_addField')}</button><button class="btn text has-icon st" data-act="wfCheckDlg" data-st="${s.id}">${ms('add')}${t('wf_addCheck')}</button></div></div></section>`};
 return `<div class="page-head"><div class="ph-back"><button class="icon-btn st" data-act="wfEditClose" aria-label="${t('back')}">${ms('arrow_back','flip')}</button><div><div class="t-label-l muted">${esc(wfModName(w.module))}</div><div class="t-headline">${esc(w.name)}</div></div></div>
  <div class="btn-row"><button class="btn text st" data-act="wfWfDlg">${t('wf_editDetails')}</button><button class="btn tonal st" data-act="wfToggle">${t(w.active?'wf_turnOff':'wf_turnOn')}</button></div></div>
  ${w.description?`<p class="t-body-m muted" style="margin:0 0 12px">${esc(w.description)}</p>`:''}${w.sensitive?`<div class="wf-gate">${ms('lock')}<span>${t('wf_sensNote')}</span></div>`:''}${w.active?'':`<div class="wf-gate">${ms('pause_circle')}<span>${t('wf_offNote')}</span></div>`}${hasStart?'':`<div class="wf-gate">${ms('warning')}<span>${t('wf_startWarn')}</span></div>`}
  <div class="section-h" style="margin-top:8px"><div class="t-title-m">${t('wf_steps')}</div><button class="btn filled has-icon st" data-act="wfStepDlg">${ms('add')}${t('wf_addStep')}</button></div>
  <div class="wf-steps">${steps.map(stepCard).join('')}</div>
  <div class="btn-row" style="margin-top:24px"><button class="btn text has-icon st wf-danger" data-act="wfDeleteWf">${ms('delete')}${t('wf_deleteWf')}</button></div>`}
function wfStepDlg(id,errs={},v){const X=wfDefs();const w=X.W[WFS.edit];const s=id?X.S[id]:null;const steps=X.steps(w.id);
 v=v||(s?{name:s.name,category:s.category,isStart:s.isStart,assignType:s.assignType,assignLevel:s.assignLevel||'edit',person:s.assigneeUid,sla:String(s.slaDays),appr:String(s.approvalsNeeded),notify:s.notify,followUp:s.followUp}:{name:'',category:'doing',isStart:!steps.length,assignType:'keep',assignLevel:'edit',person:'',sla:'0',appr:'0',notify:false,followUp:''});
 const ml=loader('wf.members',()=>db.q('Members',{}));const people=[];const seen=new Set();
 if(ml.data)for(const a of ml.data.accesses)if((a.module===w.module||a.module==='admin')&&!seen.has(a.userUid)){seen.add(a.userUid);people.push([a.userUid,a.email||a.userUid])}
 WF._step={id,v};
 openDlg(head(t(id?'wf_editStep':'wf_addStep'))+`<div class="dlg-body"><div class="form" style="padding-top:8px">
  ${field({id:'ws_name',label:t('wf_stepName'),value:v.name,err:errs.name,autofocus:true,attrs:'maxlength="60"'})}
  <div class="row2">${field({id:'ws_cat',label:t('wf_category'),kind:'select',value:v.category,options:WF_CATS.map(c=>[c,t('wf_cat_'+c)])})}${field({id:'ws_sla',label:t('wf_sla'),kind:'number',value:v.sla,err:errs.sla,attrs:'min="0" max="365"'})}</div>
  <div class="t-body-s muted" style="margin-top:-12px">${t('wf_slaHelp')}</div>
  <div class="switch-row"><div><div class="t-body-l">${t('wf_isStart')}</div><div class="t-body-m muted">${t('wf_isStartSub')}</div></div><button type="button" class="switch ${v.isStart?'on':''}" id="ws_start" data-act="toggleSwitch" role="switch" aria-checked="${!!v.isStart}" aria-label="${t('wf_isStart')}"></button></div>
  ${field({id:'ws_assign',label:t('wf_assignRule'),kind:'select',value:v.assignType,options:['keep','none','person','role','members'].map(k=>[k,t('wf_ar_'+k)]),attrs:'data-wfredraw="1"'})}
  ${v.assignType==='role'?field({id:'ws_level',label:t('wf_roleLevel'),kind:'select',value:v.assignLevel,options:[['edit',t('wf_lvl_edit')],['manage',t('wf_lvl_manage')]]}):''}
  ${v.assignType==='person'?field({id:'ws_person',label:t('wf_person'),kind:'select',value:v.person,err:errs.person,options:[['',ml.data?t('wf_choose'):t('loading')],...people]}):''}
  ${field({id:'ws_appr',label:t('wf_apprNeed'),kind:'select',value:v.appr,help:t('wf_apprHelp'),options:[['0',t('wf_appr0')],['1',t('wf_appr1')],['2',t('wf_appr2')]]})}
  <div class="t-title-s">${t('wf_autoT')}</div>
  <div class="switch-row"><div><div class="t-body-l">${t('wf_notify')}</div><div class="t-body-m muted">${t('wf_notifySub')}</div></div><button type="button" class="switch ${v.notify?'on':''}" id="ws_notify" data-act="toggleSwitch" role="switch" aria-checked="${!!v.notify}" aria-label="${t('wf_notify')}"></button></div>
  ${field({id:'ws_follow',label:t('wf_followUp'),value:v.followUp,help:t('wf_followUpHelp'),optional:true,attrs:'maxlength="160"'})}
 </div></div><div class="dlg-foot">${id?`<button class="btn text st wf-danger" data-act="wfDelStep" data-id="${id}">${t('wf_deleteStep')}</button><span style="flex:1"></span>`:''}<button class="btn text st" data-act="closeDlg">${t('cancel')}</button><button class="btn filled st" data-act="wfStepSave">${t('save')}</button></div>`)}
const wfStepVals=()=>({name:val('ws_name'),category:val('ws_cat'),sla:val('ws_sla'),isStart:val('ws_start'),assignType:val('ws_assign'),assignLevel:val('ws_level')||'edit',person:val('ws_person')||'',appr:val('ws_appr'),notify:val('ws_notify'),followUp:val('ws_follow')||''});
document.addEventListener('change',e=>{if(e.target&&e.target.dataset&&e.target.dataset.wfredraw&&WF._step)wfStepDlg(WF._step.id,{},wfStepVals())});
async function wfStepSave(el){const X=wfDefs();const w=X.W[WFS.edit];const {id}=WF._step||{};const v=wfStepVals();const e={};
 if(!v.name)e.name=t('wf_labelErr');const sla=parseInt(v.sla||'0',10);if(!(sla>=0&&sla<=365))e.sla=t('wf_slaErr');if(v.assignType==='person'&&!v.person)e.person=t('wf_personErr');
 if(Object.keys(e).length)return wfStepDlg(id,e,v);
 const ml=(LOADS[lkey('wf.members')]||{}).data;const pa=ml&&v.person?ml.accesses.find(a=>a.userUid===v.person):null;
 const steps=X.steps(w.id);const pos=id?X.S[id].position:(steps.length?steps[steps.length-1].position+10:0);
 const vars={workflowId:w.id,name:v.name,category:v.category,position:pos,isStart:!!v.isStart,assignType:v.assignType,assignLevel:v.assignType==='role'?v.assignLevel:'',assigneeUid:v.assignType==='person'?v.person:'',assigneeEmail:v.assignType==='person'?(pa&&pa.email||''):'',slaDays:sla,notify:!!v.notify,followUp:v.followUp,approvalsNeeded:+v.appr};
 await mutate(id?'WfUpdateStatus':'WfAddStatus',id?{id,...vars}:vars,{btn:el,close:'own',refresh:['wf.'],success:t('wf_stepSaved')})}
function wfPathDlg(stId,errs={},v){const X=wfDefs();const s=X.S[stId];const others=X.steps(s.wf).filter(x=>x.id!==stId);const appr=s.approvalsNeeded>0;const tr=X.paths(stId);
 const kinds=appr?['approve','decline'].filter(k=>!tr.some(x=>x.kind===k)):['move'];
 v=v||{to:'',name:'',kind:kinds[0]||'approve',gate:true};WF._path={stId};
 openDlg(head(t('wf_addPath'))+`<div class="dlg-body"><div class="form" style="padding-top:8px"><div class="t-body-m muted">${esc(s.name)} →</div>
  ${appr?field({id:'wp_kind',label:t('wf_pathKind'),kind:'select',value:v.kind,options:kinds.map(k=>[k,t('wf_k_'+k)])}):''}
  ${field({id:'wp_to',label:t('wf_pathTo'),kind:'select',value:v.to,err:errs.to,options:[['',t('wf_choose')],...others.map(x=>[x.id,x.name])]})}
  ${field({id:'wp_name',label:t('wf_pathName'),value:v.name,err:errs.name,attrs:'maxlength="60"'})}
  ${appr?'':`<div class="switch-row"><div><div class="t-body-l">${t('wf_gate')}</div><div class="t-body-m muted">${t('wf_gateSub')}</div></div><button type="button" class="switch ${v.gate?'on':''}" id="wp_gate" data-act="toggleSwitch" role="switch" aria-checked="${!!v.gate}" aria-label="${t('wf_gate')}"></button></div>`}
 </div></div><div class="dlg-foot"><button class="btn text st" data-act="closeDlg">${t('cancel')}</button><button class="btn filled st" data-act="wfPathSave">${t('save')}</button></div>`)}
async function wfPathSave(el){const X=wfDefs();const {stId}=WF._path;const s=X.S[stId];const v={kind:val('wp_kind')||'move',to:val('wp_to'),name:val('wp_name'),gate:val('wp_gate')!==false};const e={};
 if(!v.to)e.to=t('wf_choose');if(!v.name)e.name=t('wf_pathNameErr');if(Object.keys(e).length)return wfPathDlg(stId,e,v);
 await mutate('WfAddTransition',{workflowId:s.wf,fromId:stId,toId:v.to,name:v.name,kind:v.kind,gate:v.kind==='move'?v.gate:true,position:X.paths(stId).length*10},{btn:el,close:'own',refresh:['wf.'],success:t('wf_pathSaved')})}
function wfFieldDlg(stId,id,errs={},v){const X=wfDefs();const f=id?X.fields(stId).find(x=>x.id===id):null;
 v=v||(f?{label:f.label,kind:f.kind,required:f.required}:{label:'',kind:'text',required:true});WF._field={stId,id};
 openDlg(head(t(id?'wf_editField':'wf_addField'))+`<div class="dlg-body"><div class="form" style="padding-top:8px">
  ${field({id:'wfl_label',label:t('wf_fieldLabel'),value:v.label,err:errs.label,autofocus:true,attrs:'maxlength="160"'})}
  ${field({id:'wfl_kind',label:t('wf_fieldKind'),kind:'select',value:v.kind,options:['text','longtext','number','date','yesno'].map(k=>[k,t('wf_fk_'+k)])})}
  <div class="switch-row"><div class="t-body-l">${t('wf_isRequired')}</div><button type="button" class="switch ${v.required?'on':''}" id="wfl_req" data-act="toggleSwitch" role="switch" aria-checked="${!!v.required}" aria-label="${t('wf_isRequired')}"></button></div>
 </div></div><div class="dlg-foot">${id?`<button class="btn text st wf-danger" data-act="wfArchiveField" data-id="${id}">${t('wf_remove')}</button><span style="flex:1"></span>`:''}<button class="btn text st" data-act="closeDlg">${t('cancel')}</button><button class="btn filled st" data-act="wfFieldSave">${t('save')}</button></div>`)}
async function wfFieldSave(el){const X=wfDefs();const {stId,id}=WF._field;const s=X.S[stId];const v={label:val('wfl_label'),kind:val('wfl_kind'),required:val('wfl_req')};
 if(!v.label)return wfFieldDlg(stId,id,{label:t('wf_labelErr')},v);
 await mutate(id?'WfUpdateField':'WfAddField',id?{id,label:v.label,kind:v.kind,required:!!v.required}:{workflowId:s.wf,statusId:stId,label:v.label,kind:v.kind,required:!!v.required,position:X.fields(stId).length*10},{btn:el,close:'own',refresh:['wf.'],success:t('wf_fieldSaved')})}
function wfCheckDlg(stId,id,errs={},v){const X=wfDefs();const c=id?X.checks(stId).find(x=>x.id===id):null;
 v=v||(c?{title:c.title,required:c.required}:{title:'',required:true});WF._check={stId,id};
 openDlg(head(t(id?'wf_editCheck':'wf_addCheck'))+`<div class="dlg-body"><div class="form" style="padding-top:8px">
  ${field({id:'wfc_title',label:t('wf_checkTitle'),value:v.title,err:errs.title,autofocus:true,attrs:'maxlength="160"'})}
  <div class="switch-row"><div class="t-body-l">${t('wf_isRequired')}</div><button type="button" class="switch ${v.required?'on':''}" id="wfc_req" data-act="toggleSwitch" role="switch" aria-checked="${!!v.required}" aria-label="${t('wf_isRequired')}"></button></div>
 </div></div><div class="dlg-foot">${id?`<button class="btn text st wf-danger" data-act="wfArchiveCheck" data-id="${id}">${t('wf_remove')}</button><span style="flex:1"></span>`:''}<button class="btn text st" data-act="closeDlg">${t('cancel')}</button><button class="btn filled st" data-act="wfCheckSave">${t('save')}</button></div>`)}
async function wfCheckSave(el){const X=wfDefs();const {stId,id}=WF._check;const s=X.S[stId];const v={title:val('wfc_title'),required:val('wfc_req')};
 if(!v.title)return wfCheckDlg(stId,id,{title:t('wf_labelErr')},v);
 await mutate(id?'WfUpdateCheck':'WfAddCheck',id?{id,title:v.title,required:!!v.required}:{workflowId:s.wf,statusId:stId,title:v.title,required:!!v.required,position:X.checks(stId).length*10},{btn:el,close:'own',refresh:['wf.'],success:t('wf_checkSaved')})}
function wfWfDlg(errs={},v){const X=wfDefs();const w=X.W[WFS.edit];v=v||{name:w.name,desc:w.description,sensitive:w.sensitive};
 openDlg(head(t('wf_editDetails'))+`<div class="dlg-body"><div class="form" style="padding-top:8px">${field({id:'ww_name',label:t('wf_name'),value:v.name,err:errs.name,autofocus:true,attrs:'maxlength="120"'})}${field({id:'ww_desc',label:t('wf_desc'),kind:'textarea',value:v.desc,optional:true,attrs:'maxlength="1000"'})}${`<div class="switch-row"><div><div class="t-body-l">${t('wf_sens')}</div><div class="t-body-m muted">${t('wf_sensSub')}</div></div><button type="button" class="switch ${v.sensitive?'on':''}" id="ww_sens" data-act="toggleSwitch" role="switch" aria-checked="${!!v.sensitive}" aria-label="${t('wf_sens')}"></button></div>`}</div></div>
 <div class="dlg-foot"><button class="btn text st" data-act="closeDlg">${t('cancel')}</button><button class="btn filled st" data-act="wfWfSave">${t('save')}</button></div>`)}
function confirmDlg(text,act,data,label){openDlg(head(esc(label))+`<div class="dlg-body"><p class="t-body-l" style="margin:8px 0 0">${esc(text)}</p></div><div class="dlg-foot"><button class="btn text st" data-act="closeDlg">${t('cancel')}</button><button class="btn filled st wf-danger-fill" data-act="${act}" ${dataAttrs(data)}>${esc(label)}</button></div>`)}

/* ---------- actions ---------- */
const WF_A={
 wfGo:()=>{WFS.open=null;WFS.edit=null;WFS.tab='mine';go('workflows')},
 wfTab:d=>{WFS.tab=d.v;WFS.open=null;WFS.edit=null;render()},
 wfReload:()=>{invalidate('wf.');render()},
 wfCat:d=>{WFS.cat=d.v;render()},wfLwf:d=>{WFS.lwf=WFS.lwf===d.v?'':d.v;render()},wfBoardWf:d=>{WFS.wf=d.v;render()},
 wfOpen:d=>{if(WFS.drag)return;WFS.open={id:d.id,m:d.m};WFS.edit=null;if(S.view!=='workflows')go('workflows');else{render();window.scrollTo(0,0)}},
 wfClose:()=>{WFS.open=null;render()},
 wfNoop:()=>{},
 wfStartDlg:()=>WF.startDlg({}),
 wfStartFor:d=>WF.startDlg({module:d.m,entity:d.e,entityId:d.id,entityLabel:d.l,sensitive:!!d.s,stay:true}),
 wfStartSave:(d,el)=>wfStartSave(el),
 wfMove:async(d,el)=>{await wfSettle();const i=curItem();if(!i)return;const X=wfDefs();const tr=X.paths(i.status.id).find(x=>x.id===d.tr);if(!tr)return;
  if(tr.gate){const l=LOADS[lkey('wf.item.'+i.id)].data;const vals=new Set(l.wfValues.map(v=>v.field.id)),dn=new Set(l.wfCheckDones.map(c=>c.item.id));const r=wfReq(i,X);
   const miss=[...r.fields.filter(f=>!vals.has(f.id)).map(f=>f.label),...r.checks.filter(c=>!dn.has(c.id)).map(c=>c.title)];
   if(miss.length){snack(t('wf_fillFirst',{x:miss.join(', ')}),'error');const f=r.fields.find(f=>!vals.has(f.id));if(f){const e=document.getElementById('wff_'+f.id);e&&e.focus()}return}}
  await wfDoMove(i,tr,el)},
 wfDecide:d=>wfDecideDlg(d.v,null,d.dl?{dl:d.dl,for:d.for,fe:d.fe}:null),
 wfDecideSave:(d,el)=>wfDecideSave(d.v,el),
 wfTick:async(d,el)=>{const i=curItem();if(!i)return;const on=el.getAttribute('aria-checked')==='true';
  await mutate(on?'WfUntick':'WfTick',on?{id:i.id,module:i.module,itemId:d.c}:{id:i.id,module:i.module,workflowId:i.workflow.id,itemId:d.c,statusId:d.st,required:d.req==='1'},{btn:el,refresh:['wf.item.'+i.id],success:t(on?'wf_unticked':'wf_ticked')})},
 wfTask:async(d,el)=>{const i=curItem();if(!i)return;await mutate('WfSetTask',{id:i.id,module:i.module,taskId:d.k,done:d.v==='1'},{btn:el,refresh:['wf.item.'+i.id]})},
 wfAddTask:async(d,el)=>{const i=curItem();if(!i)return;const x=val('wf_task');if(!x||x.length<2){snack(t('wf_titleErr'),'error');return}
  await mutate('WfAddTask',{id:i.id,module:i.module,title:x},{btn:el,refresh:['wf.item.'+i.id],success:t('wf_taskAdded')})},
 wfComment:async(d,el)=>{const i=curItem();if(!i)return;const x=val('wf_cmt');if(!x)return;await mutate('WfComment',{id:i.id,module:i.module,body:x},{btn:el,refresh:['wf.item.'+i.id],success:t('wf_commented')})},
 wfAssignDlg:()=>{const i=curItem();if(!i)return;const pl=wfPeople(i.module);const ppl=pl.data?pl.data.accesses.filter(a=>a.level!=='view'):[];
  openDlg(head(t('wf_assignT'))+`<div class="dlg-body"><div class="form" style="padding-top:8px">${field({id:'wf_who',label:t('wf_assignee'),kind:'select',value:i.assigneeUid,options:[['',t('wf_nobody')],...ppl.map(a=>[a.userUid,a.email||a.userUid])]})}${pl.data?'':`<div class="t-body-s muted">${t('loading')}</div>`}</div></div>
   <div class="dlg-foot"><button class="btn text st" data-act="closeDlg">${t('cancel')}</button><button class="btn filled st" data-act="wfAssignSave">${t('wf_assign')}</button></div>`);if(!pl.data)setTimeout(()=>{const p=wfPeople(i.module);if(p.data&&dlgIsOpen()&&$('#wf_who'))A.wfAssignDlg()},600)},
 wfAssignSave:async(d,el)=>{const i=curItem();if(!i)return;const uid=val('wf_who')||'';const pl=wfPeople(i.module).data;const a=pl&&pl.accesses.find(x=>x.userUid===uid);
  await mutate('WfAssign',{id:i.id,module:i.module,assigneeUid:uid,assigneeEmail:uid?(a&&a.email||''):''},{btn:el,close:'own',refresh:['wf.'],success:t('wf_assigned'),icon:'person'})},
 wfDueDlg:()=>{const i=curItem();if(!i)return;openDlg(head(t('wf_setDue'))+`<div class="dlg-body"><div class="form" style="padding-top:8px">${field({id:'wf_dueIn',label:t('wf_due'),kind:'date',value:i.dueOn||'',autofocus:true})}</div></div>
  <div class="dlg-foot">${i.dueOn?`<button class="btn text st" data-act="wfDueSave" data-clear="1">${t('wf_clearDue')}</button><span style="flex:1"></span>`:''}<button class="btn text st" data-act="closeDlg">${t('cancel')}</button><button class="btn filled st" data-act="wfDueSave">${t('save')}</button></div>`)},
 wfDueSave:async(d,el)=>{const i=curItem();if(!i)return;const v=d.clear?null:(val('wf_dueIn')||null);await mutate('WfSetDue',{id:i.id,module:i.module,dueOn:v},{btn:el,close:'own',refresh:['wf.'],success:t('wf_dueSaved'),icon:'event'})},
 wfRenameDlg:()=>{const i=curItem();if(!i)return;openDlg(head(t('wf_rename'))+`<div class="dlg-body"><div class="form" style="padding-top:8px">${field({id:'wf_ren',label:t('wf_itemTitle'),value:i.title,autofocus:true,attrs:'maxlength="200"'})}</div></div><div class="dlg-foot"><button class="btn text st" data-act="closeDlg">${t('cancel')}</button><button class="btn filled st" data-act="wfRenameSave">${t('save')}</button></div>`)},
 wfRenameSave:async(d,el)=>{const i=curItem();if(!i)return;const x=val('wf_ren');if(!x||x.length<2){snack(t('wf_titleErr'),'error');return}await mutate('WfRename',{id:i.id,module:i.module,title:x},{btn:el,close:'own',refresh:['wf.'],success:t('wf_renamed')})},
 wfDeleteItem:()=>{const i=curItem();if(!i)return;confirmDlg(t('wf_deleteQ',{n:i.number}),'wfDeleteItemGo',{},t('wf_delete'))},
 wfDeleteItemGo:async(d,el)=>{const i=curItem();if(!i)return;const r=await mutate('WfDeleteItem',{id:i.id,module:i.module},{btn:el,close:'own',success:t('wf_deleted'),icon:'delete'});if(r){WFS.open=null;invalidate('wf.item.'+i.id);await wfRefresh()}},
 wfOpenRecord:d=>{const m=byKey[d.m];if(m&&m.openRecord&&isOn(d.m)){safe(()=>m.openRecord(d.e,d.id));return}if(m&&isOn(d.m))go(d.m)},
 /* builder */
 wfNew:()=>{WFS.tab='setup';const w=wfNewWizard();w.open()},
 wfPickTpl:(d,el)=>{const w=WZ.cur;if(!w)return;w.v.tpl=d.k;const tp=WF_TPL.find(x=>x.k===d.k);if(tp){if(!w.v.name||WF_TPL.some(x=>L(x.name)===w.v.name))w.v.name=L(tp.name);w.v.desc=L(tp.desc);const on=wfModOptions().map(([m])=>m);w.v.module=tplMods(tp).find(m=>on.includes(m))||'workflows';w.v.sensitive=!!tp.sensitive}else if(WF_TPL.some(x=>L(x.name)===w.v.name)){w.v.name='';w.v.desc=''}w.draw()},
 wfEdit:d=>{WFS.edit=d.id;WFS.open=null;render();window.scrollTo(0,0)},
 wfEditClose:()=>{WFS.edit=null;WFS.tab='setup';render()},
 wfStepDlg:d=>wfStepDlg(d.id||null),wfStepSave:(d,el)=>wfStepSave(el),
 wfDelStep:async(d,el)=>{const X=wfDefs();await mutate('WfDeleteStatus',{id:d.id,workflowId:WFS.edit},{btn:el,close:'own',refresh:['wf.'],success:t('wf_stepDeleted'),icon:'delete'})},
 wfPathDlg:d=>wfPathDlg(d.st),wfPathSave:(d,el)=>wfPathSave(el),
 wfDelPath:async(d,el)=>{await mutate('WfDeleteTransition',{id:d.id},{btn:el,refresh:['wf.'],success:t('wf_pathDeleted'),icon:'delete'})},
 wfFieldDlg:d=>wfFieldDlg(d.st,d.id||null),wfFieldSave:(d,el)=>wfFieldSave(el),
 wfArchiveField:async(d,el)=>{await mutate('WfArchiveField',{id:d.id},{btn:el,close:'own',refresh:['wf.'],success:t('wf_removed'),icon:'delete'})},
 wfCheckDlg:d=>wfCheckDlg(d.st,d.id||null),wfCheckSave:(d,el)=>wfCheckSave(el),
 wfArchiveCheck:async(d,el)=>{await mutate('WfArchiveCheck',{id:d.id},{btn:el,close:'own',refresh:['wf.'],success:t('wf_removed'),icon:'delete'})},
 wfWfDlg:()=>wfWfDlg(),
 wfWfSave:async(d,el)=>{const X=wfDefs();const w=X.W[WFS.edit];const v={name:val('ww_name'),desc:val('ww_desc')||'',sensitive:!!val('ww_sens')};if(!v.name||v.name.length<2)return wfWfDlg({name:t('wf_nameErr')},v);
  await mutate('WfUpdateWorkflow',{id:w.id,name:v.name,description:v.desc,entity:w.entity,active:w.active,sensitive:v.sensitive},{btn:el,close:'own',refresh:['wf.'],success:t('wf_detailsSaved')})},
 wfToggle:async(d,el)=>{const X=wfDefs();const w=X.W[WFS.edit];await mutate('WfUpdateWorkflow',{id:w.id,name:w.name,description:w.description,entity:w.entity,active:!w.active,sensitive:w.sensitive},{btn:el,refresh:['wf.'],success:t('wf_detailsSaved')})},
 wfDeleteWf:()=>{const X=wfDefs();const w=X.W[WFS.edit];confirmDlg(t('wf_deleteWfQ',{n:w.name}),'wfDeleteWfGo',{},t('wf_deleteWf'))},
 wfDeleteWfGo:async(d,el)=>{const r=await mutate('WfDeleteWorkflow',{id:WFS.edit},{btn:el,close:'own',success:t('wf_wfDeleted'),icon:'delete'});if(r){WFS.edit=null;WFS.tab='setup';await wfRefresh()}}
};
for(const k in WF_A){WF_A[k].__core=true;A[k]=WF_A[k]}

/* ---------- delegations: approval delegation ("out of office") and workflow oversight ---------- */
const dayStart=v=>{const [y,m,d]=v.split('-').map(Number);return new Date(y,m-1,d,0,0,0,0).toISOString()};
const dayEnd=v=>{const [y,m,d]=v.split('-').map(Number);return new Date(y,m-1,d,23,59,59,999).toISOString()};
const fD=x=>fDay(new Date(x));
WF.banners=()=>{const l=wfMine();if(!l||!l.data)return '';const b=(ic,txt,act)=>`<div class="card outlined wf-banner">${ms(ic)}<span class="grow t-body-m">${esc(txt)}</span>${act||''}</div>`;
 return l.data.out.map(d=>b('event_busy',t('wf_outBanner',{e:d.toEmail,a:fD(d.startsAt),b:fD(d.endsAt)}),`<button class="btn text st" data-act="wfDelEnd" data-id="${d.id}" data-self="1">${t('wf_end')}</button>`)).join('')
  +l.data.incoming.map(d=>b('supervisor_account',t('wf_inBanner',{e:d.fromEmail,a:fD(d.startsAt),b:fD(d.endsAt)}))).join('')};
function wfOooBar(){const can_=wfMods().some(m=>lvlOk(m,'edit'));return `${WF.banners()}${can_?`<div class="btn-row" style="justify-content:flex-end;margin-bottom:8px"><button class="btn text has-icon st" data-act="wfOooDlg">${ms('event_busy')}${t('wf_ooo')}</button></div>`:''}`}
/* People who may receive my approvals: members of the areas where I can edit (they still need the right access per approval) */
function wfOooDlg(errs={},v){const mods=wfMods().filter(m=>lvlOk(m,'edit'));const seen=new Set([me()]);const ppl=[];let loading=false;
 for(const m of mods){const p=wfPeople(m);if(!p.data){loading=true;continue}for(const a of p.data.accesses)if(a.level!=='view'&&!seen.has(a.userUid)){seen.add(a.userUid);ppl.push([a.userUid,a.email||a.userUid])}}
 const td=isoDay(new Date());v=v||{to:'',a:td,b:isoDay(new Date(Date.now()+7*dayMs)),note:''};
 openDlg(head(t('wf_oooT'))+`<div class="dlg-body"><p class="t-body-m muted" style="margin:0 0 16px">${t('wf_oooSub')}</p><div class="form">
  ${field({id:'wo_to',label:t('wf_delegate'),kind:'select',value:v.to,err:errs.to,options:[['',loading?t('loading'):t('wf_pickPerson')],...ppl]})}
  <div class="row2">${field({id:'wo_a',label:t('wf_from2'),kind:'date',value:v.a,err:errs.d})}${field({id:'wo_b',label:t('wf_to2'),kind:'date',value:v.b})}</div>
  ${field({id:'wo_note',label:t('wf_dlNote'),value:v.note,optional:true,attrs:'maxlength="300"'})}</div></div>
  <div class="dlg-foot"><button class="btn text st" data-act="closeDlg">${t('cancel')}</button><button class="btn filled st" data-act="wfOooSave">${t('save')}</button></div>`);
 if(loading)setTimeout(()=>{if(dlgIsOpen()&&$('#wo_to')&&!$('#wo_to').value)wfOooDlg({},{to:'',a:val('wo_a'),b:val('wo_b'),note:val('wo_note')})},700)}
async function wfDelegateSave(el,fromUid,fromEmail,v,redo){const e={};if(!v.to)e.to=t('wf_pickPerson');if(!v.a||!v.b||v.b<v.a)e.d=t('wf_dateErr');if(Object.keys(e).length){redo(e);return null}
 return mutate('WfDelegate',{forSelf:fromUid===me(),fromUid,fromEmail,toUid:v.to,toEmail:v.toEmail||'',startsAt:dayStart(v.a),endsAt:dayEnd(v.b),note:v.note||''},{btn:el,success:t('wf_delSaved'),icon:'event_busy',refresh:['wf.','admin.wfdel']})}
/* Organization settings → member access dialog */
const wfAdmDel=()=>loader('admin.wfdel',()=>db.q('WfAdminDelegations',{}));
WF.memberTags=uid=>{if(!can('admin','manage'))return '';const l=wfAdmDel();if(!l.data)return '';
 const ov=l.data.wfOversights.filter(o=>o.userUid===uid).map(o=>o.module==='*'?t('wf_ovAll'):wfModName(o.module));
 return (ov.length?`<span class="tag info">${esc(t('wf_ovTag',{m:ov.join(', ')}))}</span>`:'')+l.data.wfDelegations.filter(d=>d.fromUid===uid).map(d=>`<span class="tag warn">${esc(t('wf_delOut',{e:d.toEmail,d:fD(d.endsAt)}))}</span>`).join('')+l.data.wfDelegations.filter(d=>d.toUid===uid).map(d=>`<span class="tag neutral">${esc(t('wf_delIn',{e:d.fromEmail,d:fD(d.endsAt)}))}</span>`).join('')};
function wfDelSection(uid){const l=wfAdmDel();const ds=l.data?l.data.wfDelegations.filter(d=>d.fromUid===uid||d.toUid===uid):[];
 const mem=(LOADS[lkey('admin.members')]||{}).data;const seen=new Set([uid]);const ppl=[];if(mem)for(const a of mem.accesses)if(!seen.has(a.userUid)){seen.add(a.userUid);ppl.push([a.userUid,a.email||a.userUid])}
 return `${ds.length?ds.map(d=>`<div class="wf-subrow">${ms(d.fromUid===uid?'event_busy':'supervisor_account','sm')}<span class="grow">${esc(d.fromUid===uid?t('wf_delOut',{e:d.toEmail,d:fD(d.endsAt)}):t('wf_delIn',{e:d.fromEmail,d:fD(d.endsAt)}))} <span class="muted">· ${esc(t('wf_byAdmin',{e:d.createdByEmail}))}</span></span><button class="btn text st wf-mini" data-act="wfDelEnd" data-id="${d.id}" data-self="${d.fromUid===me()?1:0}" data-adm="1">${t('wf_end')}</button></div>`).join(''):`<div class="t-body-s muted">${t('wf_delNone')}</div>`}
  <div class="row2" style="margin-top:12px">${field({id:'ad_dlTo',label:t('wf_delegate'),kind:'select',options:[['',t('wf_pickPerson')],...ppl]})}<div class="row2">${field({id:'ad_dlA',label:t('wf_from2'),kind:'date',value:isoDay(new Date())})}${field({id:'ad_dlB',label:t('wf_to2'),kind:'date',value:isoDay(new Date(Date.now()+7*dayMs))})}</div></div>
  <div class="btn-row" style="margin-top:8px"><button class="btn tonal has-icon st" data-act="wfAdmDelAdd" data-uid="${esc(uid)}">${ms('add')}${t('wf_delAdd')}</button></div>`}
/* Oversight chips appear only once the current grants are loaded, so saving can never revoke a grant by mistake */
function wfOvChips(uid){const l=wfAdmDel();if(!l.data){setTimeout(()=>{const el=$('#wfOvSec');if(el&&dlgIsOpen())el.innerHTML=wfOvChips(uid)},300);return `<div class="t-body-s muted">${t('loading')}</div>`}
 const cur=new Set(l.data.wfOversights.filter(o=>o.userUid===uid).map(o=>o.module));WF._ovCur={uid,cur:new Set(cur),ready:true};
 const chip=(k,lbl)=>`<button type="button" class="chip st wf-ov ${cur.has(k)?'on':''}" data-act="wfOvChip" data-k="${k}" data-l="${esc(lbl)}" aria-pressed="${cur.has(k)}">${cur.has(k)?ms('check'):''}${esc(lbl)}</button>`;
 return `<div class="chips wf-wrap" role="group" aria-label="${t('wf_ovT')}">${chip('*',t('wf_ovAll'))}${OV_MODS().map(m=>chip(m,wfModName(m))).join('')}</div>`};
WF.accessExtras=(mode,uid,email)=>{if(mode!=='edit')return `<p class="t-body-s muted" style="margin:0">${t('wf_ovInvite')}</p>`;WF._ovCur=null;
 return `<section class="wf-adm"><div class="t-title-s">${ms('visibility','sm')} ${t('wf_ovT')}</div><p class="t-body-s muted" style="margin:4px 0 8px">${t('wf_ovSub')}</p>
  <div id="wfOvSec">${wfOvChips(uid)}</div></section>
  <section class="wf-adm"><div class="t-title-s">${ms('event_busy','sm')} ${t('wf_delT')}</div><p class="t-body-s muted" style="margin:4px 0 8px">${t('wf_delSub')}</p><div id="wfDelSec">${wfDelSection(uid)}</div></section>`};
WF.saveAccessExtras=async(uid,email)=>{const c=WF._ovCur;if(!c||c.uid!==uid||!c.ready||!$('#dlg .wf-ov'))return;
 const want=new Set([...document.querySelectorAll('#dlg .wf-ov.on')].map(b=>b.dataset.k));
 for(const k of want)if(!c.cur.has(k))await db.m('WfGrantOversight',{userUid:uid,email,module:k});
 for(const k of c.cur)if(!want.has(k))await db.m('WfRevokeOversight',{userUid:uid,email,module:k})};
const WF_D={
 wfOooDlg:()=>wfOooDlg(),
 wfOooSave:async(d,el)=>{const v={to:val('wo_to'),a:val('wo_a'),b:val('wo_b'),note:val('wo_note')};const o=$('#wo_to');v.toEmail=o&&o.selectedOptions[0]?o.selectedOptions[0].textContent:'';
  const u=SESSION.user;const r=await wfDelegateSave(el,u.uid,u.email||'',v,e=>wfOooDlg(e,v));if(r&&dlgIsOpen()&&$('#wo_to'))closeDlg()},
 wfDelEnd:async(d,el)=>{const r=await mutate('WfRevokeDelegation',{id:d.id,forSelf:!can('admin','manage')},{btn:el,success:t('wf_delEnded'),icon:'event_available',refresh:['wf.','admin.wfdel']});
  if(r&&d.adm==='1'){await refresh('admin.wfdel');const sec=$('#wfDelSec');if(sec&&WF._ovCur)sec.innerHTML=wfDelSection(WF._ovCur.uid)}},
 wfAdmDelAdd:async(d,el)=>{const mem=(LOADS[lkey('admin.members')]||{}).data;const who=mem&&mem.accesses.find(a=>a.userUid===d.uid);const o=$('#ad_dlTo');
  const v={to:val('ad_dlTo'),toEmail:o&&o.selectedOptions[0]?o.selectedOptions[0].textContent:'',a:val('ad_dlA'),b:val('ad_dlB')};
  const r=await wfDelegateSave(el,d.uid,who&&who.email||'',v,e=>snack(e.to||e.d,'error'));if(r){await refresh('admin.wfdel');const sec=$('#wfDelSec');if(sec)sec.innerHTML=wfDelSection(d.uid)}},
 wfOvChip:(d,el)=>{const on=!el.classList.contains('on');el.classList.toggle('on',on);el.setAttribute('aria-pressed',on);el.innerHTML=(on?ms('check'):'')+esc(el.dataset.l)}};
for(const k in WF_D){WF_D[k].__core=true;A[k]=WF_D[k]}

/* Template catalogue for admins and tests: MH.workflows.templates(), MH.workflows.install(key, module) */
WF.templates=()=>WF_TPL.map(tp=>({key:tp.k,name:L(tp.name),module:tp.module,entity:tp.entity,modules:tplMods(tp),sensitive:!!tp.sensitive,steps:tp.st.length,paths:tp.pa.length,fields:tp.fi.length,checks:tp.ch.length}));
WF.install=(k,module)=>{const tp=WF_TPL.find(x=>x.k===k);if(!tp)return Promise.resolve(null);return wfInstall({tpl:k,name:L(tp.name),desc:L(tp.desc),module:module||tp.module,sensitive:!!tp.sensitive})};
