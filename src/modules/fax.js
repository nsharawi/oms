/* Fax module (optional): send PDFs with a bilingual cover sheet and receive faxes, on Telnyx Programmable Fax.
   Drafts and settings: dataconnect/connectors/fax/fax.gql. Sending, webhooks and inbound faxes: functions/fax.js.
   Documents are stored through MH.files (module "fax"). Until the Telnyx key is added nothing is sent: faxes are saved as drafts. */
(function(){
const {register,t,esc,ms,deptHead,openDlg,closeDlg,head,snack,render,go,fDay,fTime,kv,listItem}=MH;
const i18n={en:{
 mod_fax:'Fax',mod_fax_d:'Send and receive faxes, with cover sheets and a fax log',
 fx_new:'Send a fax',fx_received:'Received',fx_sent:'Sent',fx_settings:'Settings',
 fx_notConnected:'Fax is not connected yet. An administrator needs to add the Telnyx key.',fx_noNumber:'Add this organization\'s fax number in Settings to start sending and receiving faxes.',fx_openSettings:'Open settings',fx_draftNote:'Until fax is connected, faxes are saved as drafts. Nothing is sent.',
 fx_usage:'This month: {s} pages sent · {r} pages received',
 fx_emptyIn:'No faxes received yet',fx_emptyInSub:'Faxes sent to this organization\'s fax number appear here.',fx_emptyOut:'No faxes sent yet',fx_emptyOutSub:'Send a PDF or a scanned document to any fax number.',
 fx_all:'All',fx_drafts:'Drafts',fx_failedF:'Failed',fx_noMatch:'No faxes match this filter',
 fx_st_draft:'Draft',fx_st_queued:'Queued',fx_st_sending:'Sending',fx_st_delivered:'Delivered',fx_st_failed:'Failed',fx_st_received:'Received',fx_new1:'New',
 fx_from:'From {n}',fx_unknown:'Unknown number',fx_pagesN:'{n} pages',fx_page1:'1 page',
 fx_doc:'Document',fx_docPick:'Choose from Files',fx_docUpload:'Upload a PDF',fx_docScan:'Scan',fx_docChange:'Change',fx_docNeed:'Add the document to fax',fx_pdfOnly:'Choose a PDF file',
 fx_to:'Fax number',fx_toHelp:'Include the country code, for example +1 408 555 0100',fx_toErr:'Enter a fax number with its country code, for example +1 408 555 0100',fx_rname:'Recipient name (optional)',
 fx_cover:'Cover sheet',fx_coverSub:'Adds a first page in English and Arabic with the sender, recipient and your message.',fx_subject:'Subject (optional)',fx_msg:'Message (optional)',
 fx_saveDraft:'Save draft',fx_sendNow:'Send fax',fx_preparing:'Preparing the fax',fx_queuedSnack:'Fax queued. Its status updates here as Telnyx sends it.',fx_draftSnack:'Saved as a draft. Nothing was sent.',fx_protected:'This PDF is password-protected. Remove the password and try again.',
 fx_pickT:'Choose a PDF',fx_pickEmpty:'No PDFs in Files yet. Upload or scan the document instead.',fx_pickMod:'{m} · {d}',
 fx_detail:'Fax details',fx_status:'Status',fx_toL:'To',fx_fromL:'From',fx_pagesL:'Pages',fx_attempts:'Attempts',fx_by:'Prepared by',fx_when:'Date',fx_reason:'Reason',fx_openDoc:'Open document',fx_noDoc:'No document is stored for this fax.',
 fx_history:'History',fx_retry:'Retry',fx_send:'Send',fx_delDraft:'Delete draft',fx_delDone:'Draft deleted',fx_retried:'Fax queued again',
 fx_ev_submitted:'Submitted to Telnyx',fx_ev_queued:'Queued at Telnyx',fx_ev_media:'Document processed',fx_ev_sending:'Sending started',fx_ev_delivered:'Delivered',fx_ev_failed:'Failed',fx_ev_received:'Received',
 fx_r_user_busy:'The line was busy.',fx_r_no_answer:'No one answered.',fx_r_decline:'The receiving machine declined the call.',fx_r_invalid:'This number cannot receive faxes. Check the number.',fx_r_timeout:'The receiving fax machine did not respond.',fx_r_dropped:'The call dropped while sending.',fx_r_unavailable:'Telnyx was temporarily unavailable. Try again.',fx_r_account:'The Telnyx account cannot send right now. Contact your administrator.',fx_r_unverified:'Telnyx has not approved sending to this destination yet.',fx_r_other:'Sending failed ({c}).',
 fx_set_number:'Fax number (Telnyx)',fx_set_numberHelp:'The number bought in Telnyx and assigned to the Fax Application, for example +14085550100',fx_set_conn:'Telnyx Fax Application ID',fx_set_connHelp:'Telnyx Mission Control → Programmable Fax → Fax Applications',
 fx_set_sender:'Sender name on cover sheets',fx_set_senderAr:'Sender name in Arabic (optional)',fx_set_phone:'Phone number on cover sheets (optional)',fx_set_saved:'Fax settings saved',fx_set_numErr:'Enter the number with its country code, for example +14085550100',fx_set_connErr:'Use only letters, numbers, dashes and underscores',
 fx_set_conn2:'Connection',fx_set_key:'Telnyx API key',fx_set_whKey:'Webhook signing key',fx_added:'Added',fx_missing:'Not added',fx_set_wh:'Webhook URL for the Fax Application',fx_copy:'Copy',fx_copied:'Copied',fx_unreach:'The fax service is not available yet',
 fx_readOnly:'Only people with Manage access to Fax can change these settings.',fx_s_fax:'Fax',fx_att_new:'New fax from {n}',fx_att_fail:'Fax to {n} failed',fx_newN:'{n} new',
 cv_fax:'FAX',cv_to:'To',cv_from:'From',cv_date:'Date',cv_pages:'Pages',cv_subject:'Subject',cv_note:'This fax may contain confidential information. If you received it by mistake, please tell the sender and destroy it.'},
ar:{
 mod_fax:'الفاكس',mod_fax_d:'إرسال الفاكسات واستقبالها مع صفحات الغلاف وسجل الفاكس',
 fx_new:'إرسال فاكس',fx_received:'الواردة',fx_sent:'المُرسلة',fx_settings:'الإعدادات',
 fx_notConnected:'الفاكس غير متصل بعد. يحتاج المسؤول إلى إضافة مفتاح Telnyx.',fx_noNumber:'أضف رقم فاكس المؤسسة في الإعدادات لبدء إرسال الفاكسات واستقبالها.',fx_openSettings:'فتح الإعدادات',fx_draftNote:'إلى أن يتصل الفاكس تُحفظ الفاكسات مسودات، ولا يُرسل شيء.',
 fx_usage:'هذا الشهر: {s} صفحة مُرسلة · {r} صفحة واردة',
 fx_emptyIn:'لم يصل أي فاكس بعد',fx_emptyInSub:'تظهر هنا الفاكسات المرسلة إلى رقم فاكس المؤسسة.',fx_emptyOut:'لم يُرسل أي فاكس بعد',fx_emptyOutSub:'أرسل ملف PDF أو مستندًا ممسوحًا إلى أي رقم فاكس.',
 fx_all:'الكل',fx_drafts:'المسودات',fx_failedF:'المتعثرة',fx_noMatch:'لا توجد فاكسات تطابق هذا الفلتر',
 fx_st_draft:'مسودة',fx_st_queued:'في الانتظار',fx_st_sending:'جارٍ الإرسال',fx_st_delivered:'تم التسليم',fx_st_failed:'تعذّر الإرسال',fx_st_received:'وارد',fx_new1:'جديد',
 fx_from:'من {n}',fx_unknown:'رقم غير معروف',fx_pagesN:'{n} صفحات',fx_page1:'صفحة واحدة',
 fx_doc:'المستند',fx_docPick:'اختيار من الملفات',fx_docUpload:'رفع ملف PDF',fx_docScan:'مسح ضوئي',fx_docChange:'تغيير',fx_docNeed:'أضف المستند المراد إرساله',fx_pdfOnly:'اختر ملف PDF',
 fx_to:'رقم الفاكس',fx_toHelp:'أدخل رمز الدولة، مثل ‎+1 408 555 0100',fx_toErr:'أدخل رقم الفاكس مع رمز الدولة، مثل ‎+1 408 555 0100',fx_rname:'اسم المستلم (اختياري)',
 fx_cover:'صفحة الغلاف',fx_coverSub:'تضيف صفحة أولى بالعربية والإنجليزية تتضمن المرسل والمستلم ورسالتك.',fx_subject:'الموضوع (اختياري)',fx_msg:'الرسالة (اختيارية)',
 fx_saveDraft:'حفظ مسودة',fx_sendNow:'إرسال الفاكس',fx_preparing:'جارٍ تجهيز الفاكس',fx_queuedSnack:'الفاكس في قائمة الانتظار. تتحدث حالته هنا أثناء إرسال Telnyx له.',fx_draftSnack:'حُفظ مسودةً. لم يُرسل شيء.',fx_protected:'ملف PDF هذا محمي بكلمة مرور. أزل كلمة المرور وحاول مرة أخرى.',
 fx_pickT:'اختر ملف PDF',fx_pickEmpty:'لا توجد ملفات PDF في الملفات بعد. ارفع المستند أو امسحه ضوئيًا.',fx_pickMod:'{m} · {d}',
 fx_detail:'تفاصيل الفاكس',fx_status:'الحالة',fx_toL:'إلى',fx_fromL:'من',fx_pagesL:'الصفحات',fx_attempts:'المحاولات',fx_by:'أعدّه',fx_when:'التاريخ',fx_reason:'السبب',fx_openDoc:'فتح المستند',fx_noDoc:'لا يوجد مستند محفوظ لهذا الفاكس.',
 fx_history:'السجل',fx_retry:'إعادة المحاولة',fx_send:'إرسال',fx_delDraft:'حذف المسودة',fx_delDone:'تم حذف المسودة',fx_retried:'أُعيد الفاكس إلى قائمة الانتظار',
 fx_ev_submitted:'أُرسل إلى Telnyx',fx_ev_queued:'في الانتظار لدى Telnyx',fx_ev_media:'تمت معالجة المستند',fx_ev_sending:'بدأ الإرسال',fx_ev_delivered:'تم التسليم',fx_ev_failed:'تعذّر الإرسال',fx_ev_received:'وارد',
 fx_r_user_busy:'كان الخط مشغولًا.',fx_r_no_answer:'لم يُجب أحد.',fx_r_decline:'رفض جهاز الاستقبال المكالمة.',fx_r_invalid:'هذا الرقم لا يستقبل الفاكسات. تحقق من الرقم.',fx_r_timeout:'لم يستجب جهاز الفاكس المستقبِل.',fx_r_dropped:'انقطعت المكالمة أثناء الإرسال.',fx_r_unavailable:'خدمة Telnyx غير متاحة مؤقتًا. حاول مرة أخرى.',fx_r_account:'لا يستطيع حساب Telnyx الإرسال حاليًا. تواصل مع المسؤول.',fx_r_unverified:'لم توافق Telnyx بعد على الإرسال إلى هذه الوجهة.',fx_r_other:'تعذّر الإرسال ({c}).',
 fx_set_number:'رقم الفاكس (Telnyx)',fx_set_numberHelp:'الرقم المشترى من Telnyx والمرتبط بتطبيق الفاكس، مثل ‎+14085550100',fx_set_conn:'معرّف تطبيق الفاكس في Telnyx',fx_set_connHelp:'Telnyx Mission Control ← Programmable Fax ← Fax Applications',
 fx_set_sender:'اسم المرسل في صفحة الغلاف',fx_set_senderAr:'اسم المرسل بالعربية (اختياري)',fx_set_phone:'رقم الهاتف في صفحة الغلاف (اختياري)',fx_set_saved:'تم حفظ إعدادات الفاكس',fx_set_numErr:'أدخل الرقم مع رمز الدولة، مثل ‎+14085550100',fx_set_connErr:'استخدم الحروف والأرقام والشرطات فقط',
 fx_set_conn2:'الاتصال',fx_set_key:'مفتاح Telnyx API',fx_set_whKey:'مفتاح توقيع الإشعارات',fx_added:'مُضاف',fx_missing:'غير مُضاف',fx_set_wh:'رابط الإشعارات (Webhook) لتطبيق الفاكس',fx_copy:'نسخ',fx_copied:'تم النسخ',fx_unreach:'خدمة الفاكس غير متاحة بعد',
 fx_readOnly:'لا يغيّر هذه الإعدادات إلا من لديه صلاحية الإدارة في الفاكس.',fx_s_fax:'فاكس',fx_att_new:'فاكس جديد من {n}',fx_att_fail:'تعذّر إرسال الفاكس إلى {n}',fx_newN:'{n} جديدة',
 cv_fax:'فاكس',cv_to:'إلى',cv_from:'من',cv_date:'التاريخ',cv_pages:'عدد الصفحات',cv_subject:'الموضوع',cv_note:'قد يحتوي هذا الفاكس على معلومات سرية. إذا وصلك عن طريق الخطأ فيُرجى إبلاغ المرسل وإتلافه.'}};

const E164=/^\+[1-9][0-9]{6,14}$/;
/** Normalize what people type: spaces, dashes, dots and brackets are dropped; 10 US digits get +1. */
function normNum(s){let v=String(s||'').replace(/[\s().\-‎‏]/g,'');if(/^00[1-9]/.test(v))v='+'+v.slice(2);if(/^[2-9][0-9]{9}$/.test(v))v='+1'+v;else if(/^1[2-9][0-9]{9}$/.test(v))v='+'+v;return v}
const fmtNum=n=>{if(!n)return t('fx_unknown');const m=/^\+1([0-9]{3})([0-9]{3})([0-9]{4})$/.exec(n);return m?`+1 (${m[1]}) ${m[2]}-${m[3]}`:n};
const numH=n=>`<span dir="ltr" class="num">${esc(fmtNum(n))}</span>`;
const pagesTxt=n=>n==null?'':n===1?t('fx_page1'):t('fx_pagesN',{n});
const TONE={draft:'neutral',queued:'info',sending:'info',delivered:'ok',failed:'bad',received:'ok'};
const REASON={user_busy:'user_busy',receiver_no_answer:'no_answer',receiver_decline:'decline',destination_invalid:'invalid',receiver_invalid_number_format:'invalid',receiver_unallocated_number:'invalid',receiver_incompatible_destination:'invalid',
 fax_initial_communication_timeout:'timeout',receiver_no_response:'timeout',receiver_recovery_on_timer_expire:'timeout',receiver_call_dropped:'dropped',receiver_communication_error:'dropped',fax_signaling_error:'dropped',invalid_ecm_response_from_receiver:'dropped',
 service_unavailable:'unavailable',connection_channel_limit_exceeded:'unavailable',user_channel_limit_exceeded:'unavailable',outbound_profile_channel_limit_exceeded:'unavailable',
 account_disabled:'account',no_outbound_profile:'account',outbound_profile_daily_spend_limit_exceeded:'account',destination_not_in_service_plan:'account',destination_not_in_countries_whitelist:'unverified',unverified_destination_not_allowed:'unverified',unverified_origination_number:'unverified'};
const reasonTxt=r=>!r?'':REASON[r]?t('fx_r_'+REASON[r]):/^[a-z_]+$/.test(r)?t('fx_r_other',{c:r}):r;

const st=MH.state.fax={tab:'received',chip:'all',c:null};
MH.onOrgChange(()=>{Object.assign(st,{tab:'received',chip:'all',c:null})});
const canE=()=>MH.can('fax','edit'),canM=()=>MH.can('fax','manage');
const LD=()=>MH.loader('fax.data',()=>MH.db.q('FxData',{}));
const LC=()=>MH.loader('fax.conn',()=>MH.files.call('fax','/status',{query:{orgId:MH.org.id}}).catch(e=>({keyConfigured:false,webhookKeyConfigured:false,unreachable:true})));
const data=()=>{const l=LD();return l.data||null};
const conn=()=>LC().data||null;
const cfgOf=()=>{const d=data();return(d&&d.fxConfig)||{}};
const connected=()=>{const c=conn(),g=cfgOf();return !!(c&&c.keyConfigured&&g.faxNumber&&g.connectionId)};
const faxes=()=>{const d=data();return d?d.fxFaxes:[]};
const inbound=()=>faxes().filter(f=>f.direction==='inbound');
const outbound=()=>faxes().filter(f=>f.direction==='outbound');
function usage(){const now=new Date(),y=now.getFullYear(),m=now.getMonth();const inMonth=f=>{const d=new Date(f.finishedAt||f.createdAt);return d.getFullYear()===y&&d.getMonth()===m};
 let s=0,r=0;for(const f of faxes()){if(!inMonth(f))continue;if(f.direction==='outbound'&&f.status==='delivered')s+=f.pages||0;if(f.direction==='inbound')r+=f.pages||0}return{s,r}}
const when=f=>new Date(f.finishedAt||f.queuedAt||f.createdAt);

/* ---------- views ---------- */
function banner(){const c=conn();if(!c)return '';const g=cfgOf();
 if(!c.keyConfigured)return `<div class="card fx-banner" role="status">${ms('cloud_off')}<div class="grow"><div class="t-body-l">${t('fx_notConnected')}</div>${canE()?`<div class="t-body-m">${t('fx_draftNote')}</div>`:''}</div></div>`;
 if(!g.faxNumber||!g.connectionId)return `<div class="card fx-banner" role="status">${ms('settings_phone')}<div class="grow t-body-l">${t('fx_noNumber')}</div>${canM()?`<button class="btn tonal st" data-act="fx_tab" data-v="settings">${t('fx_openSettings')}</button>`:''}</div>`;
 return ''}
function inRow(f){return listItem({icon:'fax',tone:f.readAt?'lo':'pri',sq:true,title:t('fx_from',{n:fmtNum(f.fromNumber)}),sub:[pagesTxt(f.pages),fDay(when(f))+' · '+fTime(when(f))].filter(Boolean).join(' · '),tag:f.readAt?{tone:'ok',label:t('fx_st_received')}:{tone:'info',label:t('fx_new1')},act:'fx_open',data:{id:f.id}})}
function outRow(f){return listItem({icon:f.status==='failed'?'error':f.status==='draft'?'draft':'send',tone:f.status==='failed'?'hi':'lo',sq:true,title:f.recipientName||fmtNum(f.toNumber),sub:[f.recipientName?fmtNum(f.toNumber):'',pagesTxt(f.pages),fDay(when(f))].filter(Boolean).join(' · '),tag:{tone:TONE[f.status]||'neutral',label:t('fx_st_'+f.status)},act:'fx_open',data:{id:f.id}})}
function settingsView(){const g=cfgOf(),c=conn()||{},mg=canM();
 const keyRow=(lbl,ok)=>`<div class="li fx-kv"><span class="lead sq ${ok?'pri':'md'}">${ms(ok?'check_circle':'error')}</span><span class="grow t-body-l">${lbl}</span><span class="tag ${ok?'ok':'warn'}">${t(ok?'fx_added':'fx_missing')}</span></div>`;
 return `<div class="fx-set"><section class="card outlined"><h3 class="t-title-m fx-h">${t('fx_set_conn2')}</h3>${c.unreachable?`<p class="t-body-m muted">${t('fx_unreach')}</p>`:`<div class="list">${keyRow(t('fx_set_key'),c.keyConfigured)}${keyRow(t('fx_set_whKey'),c.webhookKeyConfigured)}</div>
  ${c.webhookUrl?`<div class="fx-wh"><div class="t-label-l muted">${t('fx_set_wh')}</div><div class="fx-whrow"><code dir="ltr">${esc(c.webhookUrl)}</code><button class="btn text has-icon st" data-act="fx_copy" data-v="${esc(c.webhookUrl)}">${ms('content_copy')}${t('fx_copy')}</button></div></div>`:''}`}</section>
  <section class="card outlined"><div class="form">
  <label class="tf" id="fx_t_num"><input id="fx_s_num" dir="ltr" inputmode="tel" value="${esc(g.faxNumber||'')}" ${mg?'':'disabled'}><span class="lbl">${t('fx_set_number')}</span><span class="help">${t('fx_set_numberHelp')}</span></label>
  <label class="tf" id="fx_t_conn"><input id="fx_s_conn" dir="ltr" value="${esc(g.connectionId||'')}" ${mg?'':'disabled'}><span class="lbl">${t('fx_set_conn')}</span><span class="help">${t('fx_set_connHelp')}</span></label>
  <label class="tf"><input id="fx_s_name" value="${esc(g.senderName||MH.org.name||'')}" maxlength="120" ${mg?'':'disabled'}><span class="lbl">${t('fx_set_sender')}</span></label>
  <label class="tf"><input id="fx_s_nameAr" dir="rtl" value="${esc(g.senderNameAr||MH.org.nameAr||'')}" maxlength="120" ${mg?'':'disabled'}><span class="lbl">${t('fx_set_senderAr')}</span></label>
  <label class="tf"><input id="fx_s_phone" dir="ltr" inputmode="tel" value="${esc(g.senderPhone||'')}" maxlength="40" ${mg?'':'disabled'}><span class="lbl">${t('fx_set_phone')}</span></label>
  ${mg?`<div class="btn-row"><button class="btn filled st" data-act="fx_saveset">${t('save')}</button></div>`:`<p class="t-body-m muted">${t('fx_readOnly')}</p>`}</div></section></div>`}
function view(){const l=LD();LC();
 if(l.status==='loading'&&!l.data)return deptHead(t('mod_fax'))+MH.loadingView();
 if(l.status==='error')return deptHead(t('mod_fax'))+MH.errorView(l.error,'fx_reload');
 const u=usage(),unread=inbound().filter(f=>!f.readAt).length;
 const tabs=[['received',t('fx_received'),unread],['sent',t('fx_sent'),0],['settings',t('fx_settings'),0]].map(([k,lbl,n])=>`<button class="tab st ${st.tab===k?'on':''}" role="tab" aria-selected="${st.tab===k}" data-act="fx_tab" data-v="${k}">${lbl}${n?` <span class="count num">${n}</span>`:''}</button>`).join('');
 let body='';
 if(st.tab==='received'){const L=inbound();body=L.length?`<div class="list">${L.map(inRow).join('')}</div>`:MH.emptyView('fax',t('fx_emptyIn'),t('fx_emptyInSub'))}
 else if(st.tab==='sent'){const all=outbound();const L=all.filter(f=>st.chip==='all'||f.status===st.chip);
  const chips=all.length?`<div class="chips fx-chips" role="group">${[['all',t('fx_all')],['draft',t('fx_drafts')],['failed',t('fx_failedF')]].map(([k,lbl])=>`<button class="chip st ${st.chip===k?'on':''}" aria-pressed="${st.chip===k}" data-act="fx_chip" data-v="${k}">${st.chip===k?ms('check'):''}${lbl}</button>`).join('')}</div>`:'';
  body=!all.length?MH.emptyView('send',t('fx_emptyOut'),t('fx_emptyOutSub'),canE()?`<button class="btn filled has-icon st" data-act="fx_new">${ms('send')}${t('fx_new')}</button>`:''):chips+(L.length?`<div class="list">${L.map(outRow).join('')}</div>`:`<div class="empty">${t('fx_noMatch')}</div>`)}
 else body=settingsView();
 const extra=canE()?`<button class="btn filled has-icon st desk-only" data-act="fx_new">${ms('send')}${t('fx_new')}</button>`:'';
 return deptHead(t('mod_fax'),'go','departments',extra)+banner()+`<div class="t-body-m muted num fx-usage">${ms('bar_chart','sm')}${esc(t('fx_usage',{s:u.s,r:u.r}))}</div><div class="tabs" role="tablist">${tabs}</div>${body}`}

/* ---------- compose ---------- */
function compose(errs={}){const c=st.c;const live=connected();
 const doc=c.doc?`<div class="li fx-doc"><span class="lead sq lo">${ms('picture_as_pdf')}</span><span class="grow"><div class="t-body-l fx-ell">${esc(c.doc.name)}</div><div class="t-body-m muted">${esc(pagesTxt(c.doc.pages))}</div></span><button class="btn text st" data-act="fx_docclear">${t('fx_docChange')}</button></div>`
  :`<div class="fx-docpick ${errs.doc?'err':''}"><button class="btn tonal has-icon st" data-act="fx_pick">${ms('folder_open')}${t('fx_docPick')}</button><label class="btn outlined has-icon st fx-lbl">${ms('upload_file')}<span>${t('fx_docUpload')}</span><input type="file" id="fx_file" accept="application/pdf,.pdf" hidden></label><button class="btn outlined has-icon st" data-act="fx_scan">${ms('document_scanner')}${t('fx_docScan')}</button></div>${errs.doc?`<div class="t-body-s fx-err">${t(errs.doc)}</div>`:''}`;
 openDlg(head(t('fx_new'))+`<div class="dlg-body"><div class="form" style="padding-top:8px">
  ${live?'':`<div class="card fx-banner sm" role="note">${ms('info')}<span class="t-body-m">${t('fx_draftNote')}</span></div>`}
  <div><div class="t-label-l muted fx-sub">${t('fx_doc')}</div>${doc}</div>
  <label class="tf ${errs.to?'err':''}"><input id="fx_c_to" dir="ltr" inputmode="tel" autocomplete="off" value="${esc(c.to)}" data-autofocus><span class="lbl">${t('fx_to')}</span><span class="help">${t(errs.to?'fx_toErr':'fx_toHelp')}</span></label>
  <label class="tf"><input id="fx_c_name" value="${esc(c.name)}" maxlength="120"><span class="lbl">${t('fx_rname')}</span></label>
  <div class="switch-row"><div><div class="t-body-l">${t('fx_cover')}</div><div class="t-body-m muted">${t('fx_coverSub')}</div></div><button type="button" class="switch ${c.cover?'on':''}" id="fx_c_cover" data-act="fx_covtog" role="switch" aria-checked="${c.cover}" aria-label="${t('fx_cover')}"></button></div>
  ${c.cover?`<label class="tf"><input id="fx_c_subj" value="${esc(c.subject)}" maxlength="140"><span class="lbl">${t('fx_subject')}</span></label><label class="tf"><textarea id="fx_c_msg" maxlength="1500">${esc(c.msg)}</textarea><span class="lbl">${t('fx_msg')}</span></label>`:''}
 </div></div><div class="dlg-foot">${live?`<button class="btn text st" data-act="fx_go" data-v="draft">${t('fx_saveDraft')}</button><button class="btn filled has-icon st" data-act="fx_go" data-v="send">${ms('send')}${t('fx_sendNow')}</button>`:`<button class="btn text st" data-act="closeDlg">${t('cancel')}</button><button class="btn filled st" data-act="fx_go" data-v="draft">${t('fx_saveDraft')}</button>`}</div>`)}
function keep(){const c=st.c;if(!c)return;const v=id=>{const e=document.getElementById(id);return e?e.value:null};
 const to=v('fx_c_to');if(to!=null)c.to=to;const nm=v('fx_c_name');if(nm!=null)c.name=nm;const sj=v('fx_c_subj');if(sj!=null)c.subject=sj;const mg=v('fx_c_msg');if(mg!=null)c.msg=mg}

/** Bilingual cover page, drawn on a canvas so Arabic is shaped by the browser, then embedded as an image. */
async function coverPage(o){try{await document.fonts.load('700 40px Cairo');await document.fonts.load('400 30px Cairo')}catch(e){}
 const W=1700,H=2200,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,W,H);x.fillStyle='#000';x.textBaseline='alphabetic';
 const F=(w,s)=>`${w} ${s}px Cairo, "Noto Naskh Arabic", Arial, sans-serif`;const EN=i18n.en,AR=i18n.ar;const M=120;
 const ltr=(s,px,y,font)=>{x.direction='ltr';x.textAlign='left';x.font=font;x.fillText(s,px,y)};const rtl=(s,px,y,font)=>{x.direction='rtl';x.textAlign='right';x.font=font;x.fillText(s,px,y)};
 ltr(EN.cv_fax,M,230,F(700,120));rtl(AR.cv_fax,W-M,230,F(700,120));
 x.fillRect(M,280,W-2*M,6);
 let y=380;if(o.org)ltr(o.org,M,y,F(700,48));if(o.orgAr)rtl(o.orgAr,W-M,y,F(700,48));
 y=470;const rows=[[EN.cv_to,AR.cv_to,[o.toName,fmtNum(o.to)].filter(Boolean).join(' · ')],[EN.cv_from,AR.cv_from,[o.from,o.fromFax&&fmtNum(o.fromFax),o.phone].filter(Boolean).join(' · ')],[EN.cv_date,AR.cv_date,o.date],[EN.cv_pages,AR.cv_pages,String(o.pages)]];if(o.subject)rows.push([EN.cv_subject,AR.cv_subject,o.subject]);
 for(const[le,la,v]of rows){x.fillStyle='#000';ltr(le,M,y,F(700,40));rtl(la,W-M,y,F(700,40));
  const isAr=/[؀-ۿ]/.test(v);x.font=F(400,44);const vv=v||'—';(isAr?rtl:ltr)(vv,isAr?W-M:M,y+64,F(400,44));
  x.fillStyle='#888';x.fillRect(M,y+96,W-2*M,2);y+=170}
 x.fillStyle='#000';
 if(o.msg){x.strokeStyle='#000';x.lineWidth=3;const top=y+10,bh=Math.min(900,H-top-320);x.strokeRect(M,top,W-2*M,bh);
  const isAr=/[؀-ۿ]/.test(o.msg);x.font=F(400,38);x.direction=isAr?'rtl':'ltr';x.textAlign=isAr?'right':'left';const maxW=W-2*M-60;let ly=top+70;
  for(const para of o.msg.split(/\r?\n/)){let line='';for(const w of para.split(/\s+/)){const tst=line?line+' '+w:w;if(x.measureText(tst).width>maxW&&line){x.fillText(line,isAr?W-M-30:M+30,ly);ly+=56;line=w}else line=tst;if(ly>top+bh-30)break}
   if(ly<=top+bh-30){x.fillText(line,isAr?W-M-30:M+30,ly);ly+=56}if(ly>top+bh-30)break}}
 x.fillStyle='#000';x.font=F(400,30);x.direction='ltr';x.textAlign='left';const n1=EN.cv_note;
 const wrap=(s,isAr,y0)=>{x.direction=isAr?'rtl':'ltr';x.textAlign=isAr?'right':'left';let line='',yy=y0;for(const w of s.split(' ')){const tt=line?line+' '+w:w;if(x.measureText(tt).width>W-2*M&&line){x.fillText(line,isAr?W-M:M,yy);yy+=44;line=w}else line=tt}x.fillText(line,isAr?W-M:M,yy);return yy+44};
 const yy=wrap(n1,false,H-260);wrap(AR.cv_note,true,yy+6);
 return new Promise(r=>c.toBlob(r,'image/jpeg',.9))}
async function buildFaxPdf(c){const {PDFDocument}=await MH.files.pdfLib();const srcBytes=await c.doc.blob.arrayBuffer();let src;
 try{src=await PDFDocument.load(srcBytes)}catch(e){if(/encrypt/i.test(String(e&&e.message)))throw Object.assign(new Error(t('fx_protected')),{__norm:true});throw e}
 const out=await PDFDocument.create();const n=src.getPageCount();
 if(c.cover){const g=cfgOf();const img=await out.embedJpg(await (await coverPage({org:g.senderName||MH.org.name,orgAr:g.senderNameAr||MH.org.nameAr||'',to:c.num,toName:c.name.trim(),from:g.senderName||MH.org.name,fromFax:g.faxNumber,phone:g.senderPhone,date:new Intl.DateTimeFormat('en-US',{dateStyle:'long'}).format(new Date()),pages:n+1,subject:c.subject.trim(),msg:c.msg.trim()})).arrayBuffer());
  const pg=out.addPage([612,792]);pg.drawImage(img,{x:0,y:0,width:612,height:792})}
 for(const p of await out.copyPages(src,src.getPageIndices()))out.addPage(p);
 return {blob:new Blob([await out.save()],{type:'application/pdf'}),pages:out.getPageCount()}}

async function pickDlg(){const keys=['files','fax','events','giving','people','religious','facility','education','volunteers','funeral','finance','dawah','family','board','staff','vendors','projects'].filter(k=>MH.can(k,'view'));
 openDlg(head(t('fx_pickT'),'arrow_back','fx_pickback')+`<div class="dlg-body">${MH.loadingView()}</div>`);
 const res=await Promise.all(keys.map(k=>MH.db.q('FlRecentPdfs',{module:k,limit:20}).then(d=>d.flFiles.map(f=>({...f,module:k})),()=>[])));
 const L=res.flat().sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt))).slice(0,40);st.pick=L;
 if(!document.getElementById('dlg').classList.contains('on'))return;
 openDlg(head(t('fx_pickT'),'arrow_back','fx_pickback')+`<div class="dlg-body">${L.length?`<div class="list">${L.map(f=>`<button class="li st" data-act="fx_picked" data-id="${esc(f.id)}"><span class="lead sq lo">${ms('picture_as_pdf')}</span><span class="grow"><div class="t-body-l fx-ell">${esc(f.name)}</div><div class="t-body-m muted">${esc(t('fx_pickMod',{m:t('mod_'+f.module),d:fDay(new Date(f.createdAt))}))}${f.pages?' · '+esc(pagesTxt(f.pages)):''}</div></span></button>`).join('')}</div>`:MH.emptyView('folder_open',t('fx_pickEmpty'))}</div>`)}

/* ---------- detail ---------- */
const EVL={submitted:'fx_ev_submitted','fax.queued':'fx_ev_queued','fax.media.processed':'fx_ev_media','fax.sending.started':'fx_ev_sending','fax.delivered':'fx_ev_delivered','fax.failed':'fx_ev_failed','fax.received':'fx_ev_received'};
function detail(id,events){const f=faxes().find(x=>x.id===id);if(!f)return;const out=f.direction==='outbound';const live=connected()||!conn();
 const rows=[kv('flag',t('fx_status'),`<span class="tag ${TONE[f.status]||'neutral'}">${esc(t('fx_st_'+f.status))}</span>`)];
 if(f.status==='failed'&&f.failureReason)rows.push(kv('error',t('fx_reason'),esc(reasonTxt(f.failureReason))));
 rows.push(kv(out?'call_made':'call_received',out?t('fx_toL'):t('fx_fromL'),(out&&f.recipientName?esc(f.recipientName)+' · ':'')+numH(out?f.toNumber:f.fromNumber)));
 if(out&&f.fromNumber)rows.push(kv('call_received',t('fx_fromL'),numH(f.fromNumber)));
 if(f.pages)rows.push(kv('description',t('fx_pagesL'),esc(String(f.pages))));
 rows.push(kv('event',t('fx_when'),esc(fDay(when(f))+' · '+fTime(when(f)))));
 if(out&&f.attempts>1)rows.push(kv('replay',t('fx_attempts'),esc(String(f.attempts))));
 if(out&&f.createdByEmail)rows.push(kv('person',t('fx_by'),esc(f.createdByEmail)));
 const ev=events?events.map(e=>listItem({icon:e.status==='failed'?'error':e.status==='delivered'||e.status==='received'?'check_circle':'schedule',tone:e.status==='failed'?'hi':'lo',title:t(EVL[e.eventType]||'fx_ev_queued'),sub:fDay(new Date(e.occurredAt))+' · '+fTime(new Date(e.occurredAt))+(e.status==='failed'&&e.detail?' · '+reasonTxt(e.detail):'')})).join(''):'';
 const acts=[];
 if(out&&canE()&&f.status==='failed')acts.push(`<button class="btn filled has-icon st" data-act="fx_retry" data-id="${f.id}">${ms('replay')}${t('fx_retry')}</button>`);
 if(out&&canE()&&f.status==='draft'){acts.push(`<button class="btn text st" data-act="fx_deldraft" data-id="${f.id}">${t('fx_delDraft')}</button>`);if(live&&f.file)acts.push(`<button class="btn filled has-icon st" data-act="fx_senddraft" data-id="${f.id}">${ms('send')}${t('fx_send')}</button>`)}
 openDlg(head(t('fx_detail'))+`<div class="dlg-body"><div class="fx-kvs">${rows.join('')}</div>
  <div class="btn-row fx-docbtn">${f.file?`<button class="btn tonal has-icon st" data-act="fx_doc" data-id="${f.file.id}" data-name="${esc(f.file.name)}">${ms('picture_as_pdf')}${t('fx_openDoc')}</button>`:`<span class="t-body-m muted">${t('fx_noDoc')}</span>`}</div>
  ${ev?`<h3 class="t-title-s fx-h">${t('fx_history')}</h3><div class="list">${ev}</div>`:''}</div>${acts.length?`<div class="dlg-foot">${acts.join('')}</div>`:''}`)}
async function openFax(id){const f=faxes().find(x=>x.id===id);if(!f)return;detail(id,null);
 if(f.direction==='inbound'&&!f.readAt&&canE()){MH.db.m('FxMarkRead',{id}).then(()=>{f.readAt=new Date().toISOString();MH.render()},()=>{})}
 try{const r=await MH.db.q('FxEvents',{faxId:id});if(document.getElementById('dlg').classList.contains('on'))detail(id,r.fxEvents)}catch(e){}}

async function submit(id,retry,el,g=MH.dlgGen()){if(el)el.disabled=true;try{await MH.files.call('fax',retry?'/retry':'/send',{method:'POST',body:{orgId:MH.org.id,faxId:id}});if(MH.dlgIsOpen()&&MH.dlgGen()===g)MH.closeDlg();snack(retry?t('fx_retried'):t('fx_queuedSnack'),'send')}
 catch(e){snack(e.message||t('genericErr'),'error');if(el&&el.isConnected)el.disabled=false}finally{MH.refresh('fax.data')}}

const A={
 fx_reload:()=>{MH.refresh('fax.')},
 fx_tab:d=>{st.tab=d.v;if(MH.view!=='fax')go('fax');else render()},
 fx_chip:d=>{st.chip=d.v;render()},
 fx_copy:async d=>{try{await navigator.clipboard.writeText(d.v);snack(t('fx_copied'),'content_copy')}catch(e){snack(t('genericErr'),'error')}},
 fx_new:()=>{st.c={doc:null,to:'',name:'',cover:true,subject:'',msg:''};compose()},
 fx_covtog:()=>{keep();st.c.cover=!st.c.cover;compose()},
 fx_docclear:()=>{keep();st.c.doc=null;compose()},
 fx_pick:()=>{keep();pickDlg()},
 fx_pickback:()=>compose(),
 fx_picked:async(d,el)=>{const f=(st.pick||[]).find(x=>x.id===d.id);if(!f)return;el.disabled=true;
  try{const blob=await MH.files.blob(f.id,'inline');st.c.doc={blob,name:f.name,pages:f.pages,fileId:f.id};compose()}catch(e){snack(e.message,'error');el.disabled=false}},
 fx_scan:()=>{keep();MH.closeDlg();MH.files.scan({filter:'bw',name:'Fax '+new Date().toISOString().slice(0,10),onPdf:(blob,name,n)=>{st.c.doc={blob,name,pages:n};compose()},onCancel:()=>compose()})},
 fx_go:async(d,el)=>{keep();const c=st.c;const errs={};c.num=normNum(c.to);if(!E164.test(c.num))errs.to=1;if(!c.doc)errs.doc='fx_docNeed';if(errs.to||errs.doc)return compose(errs);
  const send=d.v==='send'&&connected(),g=MH.dlgGen();el.disabled=true;const lbl=el.innerHTML;el.textContent=t('fx_preparing');
  let id=null;
  try{const pdf=await buildFaxPdf(c);
   const r=await MH.db.m('FxCreateDraft',{toNumber:c.num,recipientName:c.name.trim()||null,subject:c.subject.trim()||null,note:c.msg.trim()||null,coverSheet:!!c.cover,sourceFileId:c.doc.fileId||null});id=r.fxFax_insert.id;
   const up=await MH.files.upload({module:'fax',entity:'fax',entityId:id},pdf.blob,{name:(c.name.trim()||c.num)+' fax.pdf'});
   await MH.db.m('FxSetDocument',{id,fileId:up.id,pages:up.pages||pdf.pages});
   st.tab='sent';
   if(send){await submit(id,false,null,g)}else{if(MH.dlgIsOpen()&&MH.dlgGen()===g)MH.closeDlg();snack(t('fx_draftSnack'),'draft');MH.refresh('fax.data')}st.c=null}
  catch(e){snack(e.message||t('genericErr'),'error');if(el.isConnected){el.disabled=false;el.innerHTML=lbl}if(id)MH.refresh('fax.data')}},
 fx_open:d=>openFax(d.id),
 fx_doc:d=>MH.files.preview(d.id,{name:d.name,type:'application/pdf'}),
 fx_retry:(d,el)=>submit(d.id,true,el),
 fx_senddraft:(d,el)=>submit(d.id,false,el),
 fx_deldraft:async(d,el)=>{await MH.mutate('FxDeleteDraft',{id:d.id},{btn:el,success:t('fx_delDone'),refresh:['fax.data'],close:'own'})},
 fx_saveset:async(d,el)=>{const v=id=>document.getElementById(id).value.trim();const num=v('fx_s_num')?normNum(v('fx_s_num')):'';const con=v('fx_s_conn');
  document.getElementById('fx_t_num').classList.toggle('err',!!num&&!E164.test(num));document.getElementById('fx_t_conn').classList.toggle('err',!!con&&!/^[A-Za-z0-9_-]{1,64}$/.test(con));
  if(num&&!E164.test(num)){snack(t('fx_set_numErr'),'error');return}if(con&&!/^[A-Za-z0-9_-]{1,64}$/.test(con)){snack(t('fx_set_connErr'),'error');return}
  await MH.mutate('FxSaveSettings',{faxNumber:num||null,connectionId:con||null,senderName:v('fx_s_name')||null,senderNameAr:v('fx_s_nameAr')||null,senderPhone:v('fx_s_phone')||null},{btn:el,success:t('fx_set_saved'),refresh:['fax.data']})}
};

register({key:'fax',icon:'fax',core:false,defaultOn:false,order:96,i18n,seed:'FxSeedDemo',
 css:`.fx-banner{display:flex;gap:16px;align-items:center;flex-wrap:wrap;background:var(--warn-container);color:var(--on-warn-container);margin-bottom:16px}.fx-banner .grow{flex:1;min-width:200px}.fx-banner.sm{margin:0;padding:12px 16px;gap:12px;flex-wrap:nowrap}
 .fx-usage{display:flex;align-items:center;gap:6px;margin:-4px 0 12px}.fx-chips{margin-bottom:12px}.fx-set{display:grid;gap:16px;max-width:720px}.fx-h{margin:0 0 12px}.fx-kv{min-height:56px}
 .fx-wh{margin-top:16px;display:grid;gap:4px}.fx-whrow{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.fx-whrow code{flex:1;min-width:0;overflow-wrap:anywhere;background:var(--surface-c);border-radius:8px;padding:8px 12px;font-size:13px}
 .fx-docpick{display:flex;gap:8px;flex-wrap:wrap}.fx-docpick.err{outline:2px solid var(--error);outline-offset:6px;border-radius:8px}.fx-err{color:var(--error);margin-top:10px}.fx-sub{margin-bottom:8px}.fx-lbl{cursor:pointer}
 .fx-doc{border:1px solid var(--outline-variant);border-radius:12px;min-height:64px}.fx-ell{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.fx-kvs{display:grid}.fx-docbtn{margin:12px 0 4px}.dlg-body .fx-h{margin:20px 0 8px}`,
 view,
 summary(){if(!data())return'';const n=inbound().filter(f=>!f.readAt).length;return n?t('fx_newN',{n}):t('fx_usage',{s:usage().s,r:usage().r})},
 home(){LD();if(!data())return{};const att=[];
  inbound().filter(f=>!f.readAt).slice(0,3).forEach(f=>att.push({icon:'fax',tone:'pri',sq:true,title:t('fx_att_new',{n:fmtNum(f.fromNumber)}),sub:[pagesTxt(f.pages),fDay(when(f))].filter(Boolean).join(' · '),tag:{tone:'info',label:t('fx_new1')},act:'fx_home',data:{id:f.id}}));
  if(canE())outbound().filter(f=>f.status==='failed'&&Date.now()-when(f)<7*864e5).slice(0,2).forEach(f=>att.push({icon:'error',tone:'hi',sq:true,title:t('fx_att_fail',{n:f.recipientName||fmtNum(f.toNumber)}),sub:reasonTxt(f.failureReason),tag:{tone:'bad',label:t('fx_st_failed')},act:'fx_home',data:{id:f.id}}));
  return{attention:att}},
 search(q){if(!data())return[];return faxes().filter(f=>[f.toNumber,f.fromNumber,f.recipientName,f.subject].join(' ').toLowerCase().includes(q)).slice(0,5).map(f=>({icon:'fax',title:f.direction==='inbound'?t('fx_from',{n:fmtNum(f.fromNumber)}):(f.recipientName||fmtNum(f.toNumber)),sub:t('fx_s_fax')+' · '+t('fx_st_'+f.status),act:'fx_home',data:{id:f.id}}))},
 create(){return canE()?[{icon:'fax',label:t('fx_new'),act:'fx_new'}]:[]},
 fab(){return canE()?{icon:'send',label:t('fx_new'),act:'fx_new'}:null},
 actions:Object.assign(A,{fx_home:d=>{const f=faxes().find(x=>x.id===d.id);st.tab=f&&f.direction==='outbound'?'sent':'received';go('fax');openFax(d.id)}}),
 onChange(e){if(e.target.id==='fx_file'){const f=e.target.files[0];e.target.value='';if(!f)return true;if(!/pdf$/i.test(f.type)&&!/\.pdf$/i.test(f.name)){snack(t('fx_pdfOnly'),'error');return true}
  if(f.size>MH.files.limits.maxBytes){snack(t('fl_tooBig'),'error');return true}keep();
  MH.files.pdfLib().then(({PDFDocument})=>f.arrayBuffer().then(b=>PDFDocument.load(b).then(d=>d.getPageCount(),()=>null))).catch(()=>null).then(n=>{st.c.doc={blob:f,name:f.name,pages:n};compose()});return true}return false}
});
})();
