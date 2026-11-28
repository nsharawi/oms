/* ===== Masjid Hub core: shell, home, departments, registry. Modules plug in through MH.register(). ===== */
let lang='en';const S={view:'home',planned:null};
try{lang=localStorage.getItem('mh-lang')||'en'}catch(e){}
try{const th=localStorage.getItem('mh-theme');if(th)document.documentElement.dataset.theme=th}catch(e){}
Object.assign(T.en,{
 mod_youth:'Youth programs',mod_youth_d:'Youth groups, trips and permission slips',
 mod_dawah:'Dawah and outreach',mod_dawah_d:'Visitors, open houses and new Muslim mentorship',
 mod_social:'Social services',mod_social_d:'Food pantry, assistance requests and referrals',
 searchHub:'Search Masjid Hub',mainMenu:'Main menu',notifications:'Notifications',noNotifs:'You are all caught up',help:'Help',settings:'Settings',shortcuts:'Keyboard shortcuts',scFocus:'Focus search',scClose:'Close search, menus, dialogs and the drawer',helpAbout:'Masjid Hub demo. Every department is a module; sample data resets when you reload.',appearance:'Appearance',viewAll:'View all on Home',
 allClear:'Nothing needs attention right now',nothingSoon:'Nothing scheduled yet',moduleError:'This module could not load.',back:'Back',close:'Close',save:'Save',
 edit:'Edit',newVersion:'A new version of Masjid Hub is available',reloadApp:'Reload',dismiss:'Dismiss'});
Object.assign(T.ar,{
 mod_youth:'برامج الشباب',mod_youth_d:'مجموعات الشباب والرحلات وموافقات الأهل',
 mod_dawah:'الدعوة والتواصل',mod_dawah_d:'الزوار والأبواب المفتوحة ورعاية المسلمين الجدد',
 mod_social:'الخدمات الاجتماعية',mod_social_d:'بنك الطعام وطلبات المساعدة والإحالات',
 searchHub:'ابحث في Masjid Hub',mainMenu:'القائمة الرئيسية',notifications:'الإشعارات',noNotifs:'لا جديد لديك',help:'المساعدة',settings:'الإعدادات',shortcuts:'اختصارات لوحة المفاتيح',scFocus:'الانتقال إلى البحث',scClose:'إغلاق البحث والقوائم والنوافذ والقائمة الجانبية',helpAbout:'نسخة تجريبية من Masjid Hub. كل قسم وحدة مستقلة، وتعود البيانات الافتراضية عند إعادة التحميل.',appearance:'المظهر',viewAll:'عرض الكل في الرئيسية',
 allClear:'لا شيء يحتاج متابعة الآن',nothingSoon:'لا شيء مجدول بعد',moduleError:'تعذّر تحميل هذه الوحدة.',back:'رجوع',close:'إغلاق',save:'حفظ',
 edit:'تعديل',newVersion:'يتوفر إصدار جديد من Masjid Hub',reloadApp:'إعادة التحميل',dismiss:'إغلاق'});

const t=(k,v)=>{let s=(T[lang][k]??T.en[k]??k);if(v)for(const x in v)s=s.split('{'+x+'}').join(v[x]);return s};
const L=o=>o&&typeof o==='object'?(o[lang]??o.en):o;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const loc=()=>lang==='ar'?'ar-u-nu-latn':'en-US';
const fDay=d=>new Intl.DateTimeFormat(loc(),{weekday:'short',month:'short',day:'numeric'}).format(d);
const fFull=d=>new Intl.DateTimeFormat(loc(),{weekday:'long',month:'long',day:'numeric',year:'numeric'}).format(d);
const fTime=d=>new Intl.DateTimeFormat(loc(),{hour:'numeric',minute:'2-digit'}).format(d);
const fMon=d=>new Intl.DateTimeFormat(loc(),{month:'short'}).format(d);
const money=n=>'$'+Number(n).toLocaleString('en-US',{minimumFractionDigits:n%1?2:0,maximumFractionDigits:2});
const P=(en,ar)=>({en,ar});
const NAMES=[['Ahmed Saleh','أحمد صالح'],['Fatima Noor','فاطمة نور'],['Omar Haddad','عمر حداد'],['Aisha Rahman','عائشة رحمن'],['Yusuf Ibrahim','يوسف إبراهيم'],['Mariam Khalil','مريم خليل'],['Hamza Ali','حمزة علي'],['Zainab Qureshi','زينب قريشي'],['Khalid Mansour','خالد منصور'],['Huda Nasser','هدى ناصر']];
const NM=i=>P(NAMES[i%NAMES.length][0],NAMES[i%NAMES.length][1]);
const $=s=>document.querySelector(s);
const ms=(n,c='')=>`<span class="ms ${c}">${n}</span>`;
const initials=n=>String(n).replace(/^(Dr\.|Sh\.|Imam|Ustadha|Ust\.|Br\.|Sr\.|Ms\.|Mr\.|د\.|أ\.|الشيخ|الإمام|الأستاذة|الأستاذ|الأخ|الأخت)\s+/,'').split(' ').map(w=>w[0]).slice(0,2).join('');
const dataAttrs=d=>Object.entries(d||{}).map(([k,v])=>`data-${k}="${esc(v)}"`).join(' ');
const PRAYERS=[['fajr','5:44','6:15'],['sunrise','7:01',null],['dhuhr','12:03','1:30'],['asr','2:44','3:15'],['maghrib','5:01','5:06'],['isha','6:20','7:30']];
function toMin(hm,isPm){let[h,m]=hm.split(':').map(Number);if(isPm&&h<12)h+=12;return h*60+m}
function prayerMins(){return PRAYERS.map(([k,a,i],idx)=>({k,a,i,m:toMin(a,idx>=2&&!(idx===2&&+a.split(':')[0]>=11))}))}
function nextPrayer(){const now=new Date(),cur=now.getHours()*60+now.getMinutes();const ps=prayerMins().filter(p=>p.k!=='sunrise');let n=ps.find(p=>p.m>cur),tom=false;if(!n){n=ps[0];tom=true}let diff=(n.m-cur+(tom?1440:0));const h=Math.floor(diff/60),m=diff%60;const dur=lang==='ar'?(h?`${h} س `:'')+`${m} د`:(h?`${h}h `:'')+`${m}m`;return{...n,tom,dur}}
function hash(s){let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0}
function qr(text,size=168){const N=25;let seed=hash(text);const rnd=()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};const g=[...Array(N)].map(()=>Array(N).fill(0));const fin=(x,y)=>{for(let i=-1;i<8;i++)for(let j=-1;j<8;j++){const X=x+i,Y=y+j;if(X<0||Y<0||X>=N||Y>=N)continue;const on=i>=0&&i<7&&j>=0&&j<7&&(i===0||i===6||j===0||j===6||(i>=2&&i<=4&&j>=2&&j<=4));g[Y][X]=on?2:3}};fin(0,0);fin(N-7,0);fin(0,N-7);for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(!g[y][x])g[y][x]=rnd()<.47?1:0;const c=size/N;let r='';for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(g[y][x]===1||g[y][x]===2)r+=`<rect x="${(x*c).toFixed(2)}" y="${(y*c).toFixed(2)}" width="${(c+.3).toFixed(2)}" height="${(c+.3).toFixed(2)}"/>`;return`<div class="qr"><svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" fill="#111" role="img" aria-label="QR code">${r}</svg></div>`}

/* ---------- registry ---------- */
const MODS=[],byKey={},ON={},A={};let booted=false;
const PLANNED=[
 {key:'youth',icon:'sports_basketball',info:[P('Youth groups with assigned mentors','مجموعات شبابية بمرشدين معيّنين'),P('Digital permission slips and parent contacts','موافقات الأهل الإلكترونية وبيانات التواصل'),P('Trip and activity sign-ups','التسجيل في الرحلات والأنشطة')]},
 {key:'social',icon:'food_bank',info:[P('Food pantry and assistance requests','بنك الطعام وطلبات المساعدة'),P('Counseling and service referrals','الإحالة للاستشارات والخدمات'),P('Private case notes, staff only','ملاحظات خاصة للموظفين فقط')]}];
PLANNED.forEach(p=>ON[p.key]=false);
const safe=(fn,fb)=>{try{return fn()}catch(e){console.error('[module]',e);return fb}};
function register(m){if(!m||!m.key||byKey[m.key])return;m.order=m.order??50;MODS.push(m);byKey[m.key]=m;MODS.sort((a,b)=>a.order-b.order);
 if(m.i18n)for(const l of ['en','ar'])Object.assign(T[l],m.i18n[l]||{});
 if(m.actions)for(const k in m.actions){if(A[k]&&!A[k].__core)console.warn('[module] action name collision',k);A[k]=m.actions[k]}
 if(m.css){const st=document.createElement('style');st.dataset.module=m.key;st.textContent=m.css;document.head.appendChild(st)}
 if(!m.core&&!(m.key in ON))ON[m.key]=m.defaultOn!==false;
 if(m.init)safe(()=>m.init());
 if(booted)render()}
const isOn=k=>{if(typeof SESSION==='undefined'||!SESSION.org)return false;const m=byKey[k];if(m)return (m.core||!!ON[k])&&can(k,'view');return !!ON[k]};
const active=()=>MODS.filter(m=>isOn(m.key));
const modName=k=>t('mod_'+k),modDesc=k=>t('mod_'+k+'_d');
const plannedOf=k=>PLANNED.find(p=>p.key===k);

/* ---------- shared UI helpers ---------- */
const kv=(ic,k,v)=>`<div class="kv">${ms(ic)}<div><div class="k">${k}</div><div class="v">${v}</div></div></div>`;
const tiles=a=>`<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr))">${a.map(([ic,v,l])=>`<div class="stat">${ms(ic)}<span class="v num">${v}</span><span class="t-label-l">${l}</span></div>`).join('')}</div>`;
const deptHead=(title,act='go',v='departments',extra='')=>`<div class="page-head"><div class="ph-back"><button class="icon-btn st" data-act="${act}" data-v="${v}" aria-label="${t('back')}">${ms('arrow_back','flip')}</button><div class="t-headline">${title}</div></div>${extra}</div>`;
const pageHead=(title,extra='')=>`<div class="page-head"><div class="t-headline">${title}</div>${extra}</div>`;
function listItem(it){const lead=it.date?`<span class="datebox"><b class="num">${it.date.getDate()}</b><small>${fMon(it.date)}</small></span>`:it.avatar?`<span class="avatar">${esc(initials(it.avatar))}</span>`:`<span class="lead ${it.tone||'lo'} ${it.sq?'sq':''}">${ms(it.icon||'chevron_right')}</span>`;
 const tag=it.tag?`<span class="tag ${it.tag.tone||'neutral'}">${it.tag.icon?ms(it.tag.icon):''}${esc(it.tag.label)}</span>`:it.trail?`<span class="t-label-m muted num">${esc(it.trail)}</span>`:'';
 const inner=`${lead}<span class="grow"><div class="t-body-l">${esc(it.title)}</div>${it.sub?`<div class="t-body-m muted">${esc(it.sub)}</div>`:''}</span>${tag}`;
 return it.act?`<button class="li st" data-act="${it.act}" ${dataAttrs(it.data)}>${inner}</button>`:`<div class="li">${inner}</div>`}
/* Dialog generation: increases each time a dialog opens while none is open. A dialog that redraws itself with
   openDlg keeps its generation, so mutate(...,{close:'own'}) can tell "my dialog" from one the user opened since.
   openDlg(html,{onClose}) runs onClose once when that dialog is closed (close button, scrim, Esc or closeDlg). */
let lastFocus=null,DLG_GEN=0,DLG_ON_CLOSE=null;
const dlgIsOpen=()=>$('#dlg').classList.contains('on');
const dlgGen=()=>DLG_GEN;
function openDlg(html,o){const d=$('#dlg');const wasOn=d.classList.contains('on');if(!wasOn){lastFocus=document.activeElement;DLG_GEN++;DLG_ON_CLOSE=null}if(o&&o.onClose)DLG_ON_CLOSE=o.onClose;const g=DLG_GEN,a0=document.activeElement,typing=wasOn&&a0&&d.contains(a0)&&a0.matches('input,textarea,select')?a0.id:'';
 d.innerHTML=html;d.classList.add('on');$('#scrim').classList.add('on');document.body.style.overflow='hidden';
 /* A redraw keeps the field the person is in (not the first field), and the delayed focus never fires into a dialog
    that has since closed or been replaced, nor away from a field the person has moved to meanwhile. */
 const back=typing&&document.getElementById(typing);if(back&&d.contains(back))back.focus();
 setTimeout(()=>{if(DLG_GEN!==g||!dlgIsOpen())return;const a=document.activeElement;if(a&&d.contains(a)&&a!==d)return;const f=d.querySelector('[data-autofocus]')||d.querySelector('.dlg-head button');f&&f.focus()},50);return DLG_GEN}
function closeDlg(){const was=dlgIsOpen();$('#dlg').classList.remove('on');$('#scrim').classList.remove('on');document.body.style.overflow='';if(was&&DLG_ON_CLOSE){const f=DLG_ON_CLOSE;DLG_ON_CLOSE=null;safe(f)}lastFocus&&lastFocus.focus&&lastFocus.focus()}
const head=(title,icon='close',act='closeDlg',data)=>`<div class="dlg-head"><button class="icon-btn st" data-act="${act}" ${dataAttrs(data)} aria-label="${t('close')}">${ms(icon)}</button><h2 class="t-title-l" id="dlgTitle">${title}</h2></div>`;
let snT;function snack(msg,ic='check_circle'){const s=$('#snack');s.innerHTML=ms(ic)+`<span>${esc(msg)}</span>`;s.classList.add('on');clearTimeout(snT);snT=setTimeout(()=>s.classList.remove('on'),3200)}

/* ---------- views ---------- */
function viewHTML(){
 if(!SESSION.ready)return loadingView();
 if(!SESSION.user)return SESSION.err?errorView(SESSION.err,'sessionRetry'):signInView();
 if(SESSION.err)return errorView(SESSION.err,'sessionRetry');
 if(!SESSION.org)return onboardingView();
 if(S.view==='org')return adminView();
 if(S.view==='workflows')return safe(()=>WF.view(),`<div class="empty">${t('moduleError')}</div>`);
 if(S.view==='home')return homeView();
 if(S.view==='departments')return deptView();
 if(S.view==='planned')return plannedView();
 const m=byKey[S.view];
 if(m&&isOn(m.key))return safe(()=>m.view(),`<div class="empty">${t('moduleError')}</div>`);
 S.view='home';return homeView()}
function homeView(){
 const np=nextPrayer();
 const H=active().map(m=>m.home?safe(()=>m.home(),null):null).filter(Boolean);
 const banners=H.flatMap(h=>h.banners||[]).join('');
 const tl=H.flatMap(h=>h.tiles||[]).slice(0,8);
 const cards=H.flatMap(h=>h.cards||[]).join('');
 const up=H.flatMap(h=>h.upcoming||[]).filter(i=>i.date).sort((a,b)=>a.date-b.date).slice(0,5);
 const att=[...safe(()=>WF.attention(),[]),...H.flatMap(h=>h.attention||[])].slice(0,6);
 const cells=prayerMins().map(p=>`<div class="pcell ${p.k===np.k&&!np.tom?'next':''}"><div class="n">${t(p.k)}</div><div class="a num">${p.a}</div><div class="i num">${p.i?t('iqamah')+' '+p.i:'&nbsp;'}</div></div>`).join('');
 return `<div class="page-head"><div><div class="t-headline">${t('greet')}</div><div class="t-body-l muted">${t('greetSub')}</div></div></div>
 <section class="prayer" aria-label="${t('nextPrayer')}">
  <div class="prayer-top"><div><div class="t-label-l">${t('nextPrayer')}</div><div class="big">${t(np.k)}</div><div class="t-body-l num">${t('adhan')} ${np.a} · ${t('iqamah')} ${np.i} · ${t('inT')} ${np.dur}${np.tom?' · '+t('tomorrow'):''}</div></div>
  <span class="assist">${ms('sync','sm')}${t('fromSalah')}</span></div>
  <div class="prayer-list">${cells}</div><div class="t-body-s" style="opacity:.75">${t('sampleTimes')}</div></section>
 ${banners}
 ${safe(()=>WF.banners(),'')}
 ${safe(()=>onboardingAll(),'')}
 ${tl.length?`<div class="grid g2 g4 section" style="margin-top:16px">${tl.map(x=>`<button class="stat st ${x.alert?'alert':''}" data-act="${x.act||'go'}" ${dataAttrs(x.data)}>${ms(x.icon)}<span class="v num">${esc(x.value)}</span><span class="t-label-l">${esc(x.label)}</span></button>`).join('')}</div>`:''}
 ${cards}
 <div class="cols">
  <section class="section"><div class="section-h"><div class="t-title-m">${t('comingUp')}</div></div><div class="list">${up.map(listItem).join('')||`<div class="empty">${t('nothingSoon')}</div>`}</div></section>
  <section class="section"><div class="section-h"><div class="t-title-m">${t('attention')}</div></div><div class="list">${att.map(listItem).join('')||`<div class="empty">${t('allClear')}</div>`}</div></section>
 </div>`}
function deptCard(k,icon,core,sum){const on=core||ON[k];
 return `<button class="dept-card st ${on?'':'off'}" data-act="openDept" data-k="${k}"><span class="lead sq ${core?'pri':on?'ter':'lo'}">${ms(icon)}</span><span class="grow"><span class="t-title-m">${esc(modName(k))}</span><span class="t-body-m muted">${esc(modDesc(k))}</span>${on?`<span class="t-label-m dsum num">${esc(sum)}</span>`:`<span class="tag neutral">${t('off')}</span>`}</span>${ms('chevron_right','flip muted')}</button>`}
const optionalKeys=()=>[...MODS.filter(m=>!m.core).map(m=>m.key),...PLANNED.map(p=>p.key)];
const iconOf=k=>byKey[k]?byKey[k].icon:plannedOf(k).icon;
const sumOf=k=>byKey[k]?(byKey[k].summary?safe(()=>byKey[k].summary(),''):''):t('planned');
function deptView(){const opt=optionalKeys().sort((a,b)=>ON[b]-ON[a]);
 return pageHead(t('departments'),`<button class="btn tonal has-icon st" data-act="modules">${ms('tune')}${t('manageModules')}</button>`)+`
 <div class="section-h"><div><div class="t-title-m">${t('coreDepts')}</div><div class="t-body-m muted">${t('coreSub')}</div></div></div>
 <div class="dept-grid">${MODS.filter(m=>m.core&&isOn(m.key)).map(m=>deptCard(m.key,m.icon,true,sumOf(m.key))).join('')}</div>
 <div class="section"><div class="section-h"><div><div class="t-title-m">${t('modules')}</div><div class="t-body-m muted">${t('modulesSub')}</div></div></div>
 <div class="dept-grid">${opt.map(k=>deptCard(k,iconOf(k),false,sumOf(k))).join('')}</div></div>`}
function plannedView(){const p=plannedOf(S.planned);if(!p||!ON[p.key]){S.view='departments';return deptView()}
 return deptHead(modName(p.key))+`<div class="card outlined" style="display:grid;gap:12px"><div style="display:flex;gap:16px;align-items:center"><span class="lead sq ter" style="width:56px;height:56px;border-radius:16px">${ms(p.icon)}</span><div><span class="tag info">${t('planned')}</span><div class="t-body-l" style="margin-top:6px">${modDesc(p.key)}</div></div></div>
 <div class="divider" style="margin:4px 0"></div><div class="t-title-m">${t('includes')}</div>${p.info.map(b=>`<div class="kv" style="padding:6px 0">${ms('check_circle')}<div class="v">${esc(L(b))}</div></div>`).join('')}</div>`}

/* ---------- shell ---------- */
const NAVKEYS=['home','events','giving','departments','people'];
const navIcon=k=>k==='home'?'home':k==='departments'?'domain':(byKey[k]?byKey[k].icon:'circle');
const navLabel=k=>k==='home'?t('home'):k==='departments'?t('departments'):modName(k);
const inDept=()=>{const m=byKey[S.view];return S.view==='planned'||(m&&!m.core)||(m&&!NAVKEYS.includes(m.key))};
const navOn=k=>S.view===k||(k==='departments'&&inDept());
const isDark=()=>{const r=document.documentElement;return r.dataset.theme?r.dataset.theme==='dark':matchMedia('(prefers-color-scheme: dark)').matches};
const isDesk=()=>matchMedia('(min-width:840px)').matches;
function renderNav(){$('#navbar').innerHTML=NAVKEYS.filter(k=>k==='home'||k==='departments'||(byKey[k]&&isOn(k))).map(k=>`<button class="nav-item ${navOn(k)?'on':''}" data-act="go" data-v="${k}" aria-current="${navOn(k)?'page':'false'}"><span class="nav-ind">${ms(navIcon(k))}</span><span class="lbl">${esc(navLabel(k))}</span></button>`).join('')}
function renderDrawer(){
 const item=(k,ic,lbl,on,act='go')=>`<button class="dnav st ${on?'on':''}" data-act="${act}" data-v="${k}" data-k="${k}" title="${esc(lbl)}" aria-current="${on?'page':'false'}">${ms(ic)}<span class="l">${esc(lbl)}</span></button>`;
 const opt=optionalKeys().filter(k=>byKey[k]?isOn(k):ON[k]);
 $('#drawer').innerHTML=`<button class="create st" data-act="createMenu" id="createBtn">${ms('edit')}<span>${t('create')}</span></button>
  ${item('home','home',t('home'),S.view==='home')}
  ${safe(()=>WF.visible(),false)?item('workflows','account_tree',t('wf_title'),S.view==='workflows'):''}
  ${MODS.filter(m=>m.core&&isOn(m.key)).map(m=>item(m.key,m.icon,modName(m.key),S.view===m.key)).join('')}
  <div class="dsec">${t('modules')}</div>
  ${opt.map(k=>byKey[k]?item(k,iconOf(k),modName(k),S.view===k):item(k,iconOf(k),modName(k),S.view==='planned'&&S.planned===k,'openDept')).join('')}
  ${item('departments','domain',t('allDepts'),S.view==='departments')}
  ${can('admin','view')?item('org','admin_panel_settings',t('orgSettings'),S.view==='org'):''}
  <div style="height:16px;flex:none"></div>
  <button class="org st" data-act="account"><div class="logo">${ms('mosque','fill')}</div><div style="min-width:0;text-align:start"><div class="t-title-s">${esc(SESSION.org?(lang==='ar'&&SESSION.org.nameAr?SESSION.org.nameAr:SESSION.org.name):'')}</div><div class="t-body-s muted">${SESSION.org&&SESSION.org.isDemo?t('demo'):esc(SESSION.user?SESSION.user.email||'':'')}</div></div></button>`}
function attentionAll(){return [...safe(()=>WF.attention(),[]),...active().flatMap(m=>m.home?(safe(()=>m.home(),{})||{}).attention||[]:[])]}
function renderShell(){const r=document.documentElement;r.lang=lang;r.dir=lang==='ar'?'rtl':'ltr';$('#gq').placeholder=t('searchHub');
 const n=attentionAll().length;{const u=SESSION.user;document.querySelectorAll('.me:not(.lg)').forEach(e=>e.textContent=u?((u.displayName||u.email||'?')[0]||'?').toUpperCase():'');}$('#notifBtn').innerHTML=ms('notifications')+(n?`<span class="dot num">${n>9?'9+':n}</span>`:'');$('#notifBtn').setAttribute('aria-label',t('notifications')+(n?` (${n})`:''));
 for(const [id,k] of [['menuBtn','mainMenu'],['helpBtn','help'],['settingsBtn','settings'],['appsBtn','appsT'],['searchBtn','searchHub']]){const b=$('#'+id);if(b)b.setAttribute('aria-label',t(k))}
 renderNav();renderDrawer();layout()}
function layout(){const w=innerWidth,app=$('#app');const open=app.classList.contains('drawer-open');
 const rail=!open&&((w>=600&&w<1200&&!app.classList.contains('expanded'))||(w>=1200&&app.classList.contains('collapsed')));app.classList.toggle('rail',rail)}
function renderFab(){const m=byKey[S.view];const f=m&&m.fab?safe(()=>m.fab(),null):null;
 $('#fabSlot').innerHTML=f?`<button class="fab st" data-act="${f.act}" ${dataAttrs(f.data)}>${ms(f.icon||'add')}<span>${esc(f.label)}</span></button>`:''}
/* render(): redraws the shell and #main (never the open dialog). The field the person is typing in keeps its focus and
   caret; on a background redraw (data arriving, renderBg) it also keeps what they typed, since the view was drawn
   from data, not from their keystrokes. */
let BG=false;
function render(){const ready=SESSION.ready&&SESSION.user&&SESSION.org&&!SESSION.err;$('#app').classList.toggle('signed-out',!ready);$('#app').classList.toggle('no-user',!SESSION.user);renderShell();
 const main=$('#main'),a=document.activeElement;let k=null;
 if(a&&a.id&&main.contains(a)&&a.matches('input:not([type=checkbox]):not([type=radio]):not([type=file]),textarea'))k={id:a.id,v:a.value,s:a.selectionStart,e:a.selectionEnd};
 main.innerHTML=viewHTML();renderFab();safe(()=>WF.repaintCards());
 if(k){const n=document.getElementById(k.id);if(n&&main.contains(n)&&n.matches('input,textarea')){if(BG&&n.value!==k.v)n.value=k.v;n.focus();try{if(k.s!=null)n.setSelectionRange(k.s,k.e)}catch(e){}}}}
/* Background redraws (a loader settling, MH.refresh) are batched into one per frame */
let bgT=0;function renderBg(){if(bgT)return;bgT=setTimeout(()=>{bgT=0;BG=true;try{render()}finally{BG=false}},0)}
const go=v=>{S.view=v;setDrawer(false);closeMenus();if(location.hash!=='#'+v)history.replaceState(null,'','#'+v);render();window.scrollTo(0,0)};

/* ---------- drawer, menus, search ---------- */
function setDrawer(open){$('#app').classList.toggle('drawer-open',open);$('#dscrim').classList.toggle('on',open);layout()}
function closePop(){const p=$('#pop');p.hidden=true;p.innerHTML='';p.dataset.k=''}
function closeMenus(){closePop();closeSearch()}
function openPop(k,html,anchor,align){const p=$('#pop');if(p.dataset.k===k&&!p.hidden){closePop();return}
 p.innerHTML=html;p.hidden=false;p.dataset.k=k;const r=anchor.getBoundingClientRect(),rtl=document.documentElement.dir==='rtl';p.style.left=p.style.right='';p.style.top=(r.bottom+6)+'px';
 const start=align==='start';if(start!==rtl)p.style.left=Math.max(8,r.left)+'px';else p.style.right=Math.max(8,innerWidth-r.right)+'px'}
function createMenu(anchor){const groups=active().map(m=>[m.key,m.create?safe(()=>m.create(),[]):[]]).filter(g=>g[1].length);const wf=safe(()=>WF.createItems(),[]);if(wf.length)groups.push(['workflows',wf]);
 openPop('create',`<div class="menu" role="menu">${groups.map(([k,items])=>`<div class="menu-h">${esc(modName(k))}</div>`+items.map(i=>`<button class="mi st" role="menuitem" data-act="${i.act}" ${dataAttrs(i.data)}>${ms(i.icon)}<span>${esc(i.label)}</span></button>`).join('')).join('')}</div>`,anchor,'start')}
function appsMenu(anchor){const ts=[...MODS.filter(m=>m.core).map(m=>[m.key,m.icon,'pri']),...optionalKeys().filter(k=>ON[k]).map(k=>[k,iconOf(k),'ter'])];
 openPop('apps',`<div class="launcher"><div class="t-title-s" style="padding:4px 8px 12px">${t('appsT')}</div><div class="lgrid">${ts.map(([k,ic,c])=>`<button class="ltile st" data-act="openDept" data-k="${k}"><span class="lic ${c}">${ms(ic)}</span><span class="t-body-s">${esc(modName(k))}</span></button>`).join('')}</div><button class="btn tonal has-icon st" style="width:100%;margin-top:12px" data-act="modules">${ms('tune')}${t('manageModules')}</button></div>`,anchor,'end')}
function accountMenu(anchor){const u=SESSION.user;if(!u)return;const nm=u.displayName||u.email||'';
 const orgs=SESSION.orgs.map(o=>`<button class="mi st" role="menuitemradio" aria-checked="${o===SESSION.org}" data-act="switchOrg" data-id="${o.id}">${ms(o===SESSION.org?'radio_button_checked':'radio_button_unchecked')}<span style="flex:1">${esc(lang==='ar'&&o.nameAr?o.nameAr:o.name)}</span></button>`).join('');
 openPop('acct',`<div class="launcher acct"><div style="display:grid;justify-items:center;gap:6px;padding:8px 0 16px;text-align:center"><span class="me lg">${esc((nm[0]||'?').toUpperCase())}</span><div class="t-title-m">${esc(u.displayName||'')}</div><div class="t-body-s muted">${esc(u.email||'')}</div>${SESSION.org&&SESSION.org.isDemo?`<span class="tag neutral">${ms('science')}${t('demo')}</span>`:''}</div>
 ${SESSION.orgs.length>1?`<div class="t-label-m muted" style="padding:8px 16px 4px">${t('switchOrg')}</div>${orgs}`:''}
 ${can('admin','view')?`<button class="mi st" data-act="openAdmin">${ms('admin_panel_settings')}<span>${t('orgSettings')}</span></button>`:''}
 <button class="mi st" data-act="settings">${ms('settings')}<span>${t('settings')}</span></button>
 <button class="mi st" data-act="signOut">${ms('logout')}<span>${t('signOut')}</span></button></div>`,anchor,'end')}
function settingsMenu(anchor){openPop('settings',`<div class="launcher acct"><div class="t-title-m" style="padding:4px 8px 8px">${t('settings')}</div>
 <button class="mi st" data-act="toggleLang">${ms('translate')}<span style="flex:1">${t('language')}</span><span class="muted">${t('lang')}</span></button>
 <button class="mi st" data-act="toggleTheme">${ms(isDark()?'light_mode':'dark_mode')}<span>${t(isDark()?'themeLight':'theme')}</span></button>
 <button class="mi st" data-act="modules">${ms('tune')}<span>${t('manageModules')}</span></button></div>`,anchor||$('#acctBtn'),'end')}
function notifMenu(anchor){const items=attentionAll().slice(0,8);
 openPop('notifs',`<div class="launcher"><div class="t-title-m" style="padding:4px 8px 12px">${t('notifications')}</div><div class="notif-list list">${items.map(listItem).join('')||`<div class="empty">${t('noNotifs')}</div>`}</div>${items.length?`<button class="btn text st" style="width:100%;margin-top:8px" data-act="go" data-v="home">${t('viewAll')}</button>`:''}</div>`,anchor,'end')}
function helpMenu(anchor){openPop('help',`<div class="launcher"><div class="t-title-m" style="padding:4px 8px 8px">${t('help')}</div><p class="t-body-m muted" style="margin:0 8px 12px">${t('helpAbout')}</p>
 <div class="t-title-s" style="padding:4px 8px 8px">${t('shortcuts')}</div><div class="list" style="background:var(--panel)">
 <div class="li" style="min-height:48px"><span class="kbd">/</span><span class="grow">${t('scFocus')}</span></div>
 <div class="li" style="min-height:48px"><span class="kbd">Esc</span><span class="grow">${t('scClose')}</span></div></div></div>`,anchor,'end')}
function closeSearch(){$('#gsearch').classList.remove('open','full');$('#gres').hidden=true}
function runSearch(){const q=$('#gq').value.trim();if(!q){closeSearch();return}
 const R=[...active().flatMap(m=>m.search?safe(()=>m.search(q.toLowerCase())||[],[]):[]),...safe(()=>WF.search(q.toLowerCase()),[])].slice(0,10);
 $('#gres').innerHTML=R.length?R.map(r=>`<button class="sr st" data-act="${r.act}" ${dataAttrs(r.data)}>${ms(r.icon||'search')}<span class="grow"><div class="t-body-l" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(r.title)}</div><div class="t-body-s muted">${esc(r.sub||'')}</div></span></button>`).join(''):`<div class="empty">${esc(t('noResults',{q}))}</div>`;
 $('#gres').hidden=false;$('#gsearch').classList.add('open')}
function modulesDlg(){const opt=optionalKeys();
 openDlg(head(t('manageModules'))+`<div class="dlg-body"><p class="t-body-m muted" style="margin:0 0 8px">${t('coreNote')}</p>
 ${opt.map(k=>`<div class="switch-row" style="padding:10px 0"><div style="display:flex;gap:16px;align-items:center;min-width:0"><span class="lead sq ter">${ms(iconOf(k))}</span><div style="min-width:0"><div class="t-body-l">${esc(modName(k))}${byKey[k]?'':` <span class="tag neutral">${t('planned')}</span>`}</div><div class="t-body-m muted">${esc(modDesc(k))}</div></div></div><button type="button" class="switch ${ON[k]?'on':''}" data-act="modToggle" data-k="${k}" role="switch" aria-checked="${!!ON[k]}" aria-label="${esc(modName(k))}"></button></div>`).join('')}
 <div class="divider"></div><div class="t-title-s" style="margin:8px 0">${t('coreDepts')}</div>
 ${MODS.filter(m=>m.core).map(m=>`<div class="switch-row" style="padding:8px 0"><div style="display:flex;gap:16px;align-items:center;min-width:0"><span class="lead sq pri">${ms(m.icon)}</span><div class="t-body-l">${esc(modName(m.key))}</div></div><span class="tag neutral">${t('alwaysOn')}</span></div>`).join('')}
 </div><div class="dlg-foot"><button class="btn filled st" data-act="closeDlg">${t('done')}</button></div>`)}

/* ---------- core actions ---------- */
const CORE_A={
 go:d=>go(d.v),
 closeDlg:()=>closeDlg(),
 toggleDrawer:()=>{const w=innerWidth,app=$('#app');if(w<840)setDrawer(!app.classList.contains('drawer-open'));else{app.classList.toggle(w>=1200?'collapsed':'expanded');layout()}},
 notifs:(d,el)=>notifMenu(el),help:(d,el)=>helpMenu(el),settings:(d,el)=>settingsMenu(el&&el.id==='settingsBtn'?el:null),
 openSearchFull:()=>{const g=$('#gsearch');g.classList.add('full');$('#gq').focus();if($('#gq').value.trim())runSearch()},
 closeSearchFull:()=>{$('#gq').value='';closeSearch()},
 createMenu:(d,el)=>createMenu(el),apps:(d,el)=>appsMenu(el),account:(d,el)=>accountMenu(el.closest('.avatar-btn')||el),
 toggleLang:()=>{lang=lang==='en'?'ar':'en';try{localStorage.setItem('mh-lang',lang)}catch(e){}render()},
 toggleTheme:()=>{const r=document.documentElement;r.dataset.theme=isDark()?'light':'dark';try{localStorage.setItem('mh-theme',r.dataset.theme)}catch(e){}renderShell()},
 modules:()=>{closeMenus();modulesDlg()},
 modToggle:async(d,el)=>{if(!can('admin','manage')){snack(t('adm_readOnly'),'lock');return}const nv=!ON[d.k];el.disabled=true;
  try{await db.m('SetModuleEnabled',{module:d.k,enabled:nv});ON[d.k]=nv;SESSION.mods[d.k]=nv;el.classList.toggle('on',nv);el.setAttribute('aria-checked',nv);if(byKey[S.view]&&!isOn(S.view))S.view='departments';render();snack(t(nv?'moduleOn':'moduleOff',{m:modName(d.k)}),'tune')}catch(e){snack(e.message,'error')}finally{if(el.isConnected)el.disabled=false}},
 reloadApp:()=>location.reload(),
 dismissVersion:()=>{const el=$('#mhVersion');if(el)el.classList.remove('on')},
 openDept:d=>{const k=d.k;if(byKey[k]){if(!isOn(k))return can(k,'view')?modulesDlg():snack(t('noAccess'),'lock');return go(k)}if(!ON[k])return modulesDlg();S.planned=k;go('planned')}
};
Object.assign(CORE_A,SESSION_A);for(const k in CORE_A){CORE_A[k].__core=true;A[k]=CORE_A[k]}

/* ---------- events ---------- */
document.addEventListener('click',e=>{const el=e.target.closest('[data-act]');const inPop=e.target.closest('#pop'),inSearch=e.target.closest('#gsearch');
 const popToggle=el&&['createMenu','apps','account','notifs','help','settings'].includes(el.dataset.act);
 if(!inSearch||el)closeSearch();if(!$('#pop').hidden&&!popToggle&&(!inPop||el))closePop();
 if(!el||el.tagName==='LABEL')return;e.preventDefault();if(e.target.closest('#drawer')&&!isDesk()&&el.dataset.act!=='createMenu')setDrawer(false);
 if(inSearch&&el.closest('#gres'))$('#gq').value='';
 const f=A[el.dataset.act];if(f)safe(()=>f(el.dataset,el));else console.warn('[module] no action',el.dataset.act)});
document.addEventListener('focusin',e=>{if(e.target.id==='gq'&&e.target.value.trim())runSearch()});
document.addEventListener('keydown',e=>{if(e.key==='/'&&!e.target.closest('input,textarea,select,[contenteditable]')){e.preventDefault();if(innerWidth<600)A.openSearchFull();else $('#gq').focus();return}
 if(e.key==='Escape'){if(!$('#pop').hidden||$('#gsearch').classList.contains('open')||$('#gsearch').classList.contains('full')){closeMenus();return}if($('#app').classList.contains('drawer-open')){setDrawer(false);return}if($('#dlg').classList.contains('on'))closeDlg();return}
 if(e.key==='Enter'&&e.target.id==='gq'){const b=$('#gres .sr');if(b){e.preventDefault();b.click()}return}
 if((e.key==='Enter'||e.key===' ')&&e.target.matches('[role="button"][data-act]')){e.preventDefault();e.target.click()}});
const delegate=name=>e=>{if(name==='onInput'&&e.target.id==='gq'){runSearch();return}for(const m of active()){if(m[name]&&safe(()=>m[name](e),false))return}};
document.addEventListener('input',delegate('onInput'));
document.addEventListener('change',delegate('onChange'));
document.addEventListener('submit',e=>e.preventDefault());
window.addEventListener('resize',()=>{closePop();if(innerWidth>=840)setDrawer(false);if(innerWidth>=600)$('#gsearch').classList.remove('full');layout()});
window.addEventListener('hashchange',()=>{const h=location.hash.slice(1);if(h&&h!==S.view&&(h==='home'||h==='departments'||h==='org'||h==='workflows'||byKey[h])){S.view=h;render()}});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',renderShell);
setInterval(()=>{if(S.view==='home'&&!$('#dlg').classList.contains('on'))render()},30000);

/* ---------- new-version notice: tools/build.py stamps a build id into the page and into version.json (no-cache).
   Checked when the tab regains focus or becomes visible (at most every 5 s) and every 4 minutes. ---------- */
const BUILD=((document.querySelector('meta[name="mh-build"]')||{}).content)||'';
let verShown=false,verAt=0;
async function checkVersion(force){if(!BUILD||verShown)return false;if(!force&&Date.now()-verAt<5000)return false;verAt=Date.now();
 try{const r=await fetch('version.json?b='+Date.now(),{cache:'no-store'});if(!r.ok)return false;const j=await r.json();if(j&&j.build&&j.build!==BUILD){showVersion();return true}}catch(e){}return false}
function showVersion(){verShown=true;let el=$('#mhVersion');if(!el){el=document.createElement('div');el.id='mhVersion';el.className='snack vnotice';el.setAttribute('role','status');el.setAttribute('aria-live','polite');document.body.appendChild(el)}
 el.innerHTML=`${ms('system_update')}<span class="grow">${esc(t('newVersion'))}</span><button class="btn text st" data-act="reloadApp">${esc(t('reloadApp'))}</button><button class="icon-btn st" data-act="dismissVersion" aria-label="${esc(t('dismiss'))}">${ms('close')}</button>`;
 requestAnimationFrame(()=>el.classList.add('on'))}
window.addEventListener('focus',()=>checkVersion());
document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkVersion()});
setInterval(()=>checkVersion(),4*60000);

/* ---------- public API for modules ---------- */
window.MH={register,t,L,esc,ms,$,P,NAMES,NM,initials,dataAttrs,money,fDay,fFull,fTime,fMon,hash,qr,
 kv,tiles,deptHead,pageHead,listItem,head,openDlg,closeDlg,snack,render,go,isOn,
 db,can,loader,invalidate,refresh,mutate,loadingView,errorView,emptyView,noAccessView,onOrgChange,
 wizard,field,val,onboardingCard:k=>onboardingCard(k),workflowCard:o=>WF.card(o),workflows:{templates:()=>WF.templates(),install:(k,m)=>WF.install(k,m)},startWorkflow:o=>WF.startDlg(o),dlgIsOpen,dlgGen,checkVersion:()=>checkVersion(true),
 get build(){return BUILD},
 get lang(){return lang},get view(){return S.view},get org(){return SESSION.org},get user(){return SESSION.user},state:{},data:{}};
document.addEventListener('DOMContentLoaded',()=>{booted=true;const h=location.hash.slice(1);if(h==='home'||h==='departments'||h==='org'||h==='workflows'||byKey[h])S.view=h;render();bootSession()});
