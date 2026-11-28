/* ===== Core: guided wizards (MH.wizard), form fields (MH.field) and first-run checklists (onboarding) =====
   Modeled on the Material Design stepper (numbered, linear steps with an editable summary), Google Workspace
   setup flows (one decision per screen, progress always visible, review before finishing) and TurboTax-style
   interviews (plain-language questions, inline fixes, progress kept if you step away). */
Object.assign(T.en,{
 wz_back:'Back',wz_next:'Next',wz_finish:'Finish',wz_review:'Review',wz_stepOf:'Step {a} of {b}',wz_steps:'Steps',
 wz_resumeT:'Pick up where you left off?',wz_resumeSub:'You closed this before finishing. Your answers are kept on this device until the page is reloaded.',
 wz_resume:'Resume',wz_startOver:'Start over',wz_kept:'Draft kept. Open it again to resume.',wz_fix:'Fix the highlighted fields to continue',wz_change:'Change',wz_reviewSub:'Check your answers. Use Change to fix anything before you finish.',
 wz_optional:'(optional)',wz_none:'Not filled in',
 ob_getStarted:'Get started with {m}',ob_progress:'{a} of {b} done',ob_hide:'Hide this checklist',ob_go:'Start',ob_hidden:'Checklist hidden'});
Object.assign(T.ar,{
 wz_back:'رجوع',wz_next:'التالي',wz_finish:'إنهاء',wz_review:'المراجعة',wz_stepOf:'الخطوة {a} من {b}',wz_steps:'الخطوات',
 wz_resumeT:'هل تريد المتابعة من حيث توقفت؟',wz_resumeSub:'أغلقت هذه النافذة قبل الإنهاء. إجاباتك محفوظة على هذا الجهاز حتى تُعاد تحميل الصفحة.',
 wz_resume:'متابعة',wz_startOver:'البدء من جديد',wz_kept:'حُفظت المسودة. افتحها مرة أخرى للمتابعة.',wz_fix:'صحّح الحقول المحددة للمتابعة',wz_change:'تغيير',wz_reviewSub:'راجع إجاباتك، واستخدم «تغيير» لتصحيح أي شيء قبل الإنهاء.',
 wz_optional:'(اختياري)',wz_none:'لم يُملأ',
 ob_getStarted:'ابدأ مع {m}',ob_progress:'أُنجز {a} من {b}',ob_hide:'إخفاء قائمة البدء',ob_go:'ابدأ',ob_hidden:'أُخفيت قائمة البدء'});

/* ---------- form fields: one consistent M3 outlined text field for every module ---------- */
/* MH.field({id,label,value,kind:'text'|'email'|'number'|'date'|'textarea'|'select',options:[[value,label], {group:'Label',options:[[value,label]]}],err,help,optional,autofocus,dir,attrs}) */
function field(o){const k=o.kind||'text',v=o.value==null?'':o.value,err=o.err||'',help=err||o.help||'';
 const lbl=esc(o.label)+(o.optional?' '+t('wz_optional'):'');const af=o.autofocus?' data-autofocus':'';const dir=o.dir?` dir="${o.dir}"`:'';
 const aria=` aria-invalid="${!!err}"`+(help?` aria-describedby="${o.id}_h"`:'');const extra=o.attrs||'';
 let ctl;
 if(k==='textarea')ctl=`<textarea id="${o.id}"${af}${dir}${aria} ${extra}>${esc(v)}</textarea>`;
 else if(k==='select'){const opt=([ov,ol])=>`<option value="${esc(ov)}" ${String(ov)===String(v)?'selected':''}>${esc(ol)}</option>`;
  ctl=`<select id="${o.id}"${af}${aria} ${extra}>${(o.options||[]).map(x=>Array.isArray(x)?opt(x):x&&x.options?`<optgroup label="${esc(x.group||x.label||'')}">${x.options.map(opt).join('')}</optgroup>`:'').join('')}</select>`}
 else ctl=`<input id="${o.id}" type="${k}" value="${esc(v)}"${af}${dir}${aria} ${extra}>`;
 return `<label class="tf ${err?'err':''}">${ctl}<span class="lbl">${lbl}</span>${k==='select'?`<span class="trail">${ms('arrow_drop_down')}</span>`:''}${help?`<span class="help" id="${o.id}_h">${esc(help)}</span>`:''}</label>`}
function val(id){const e=document.getElementById(id);if(!e)return undefined;if(e.classList.contains('switch'))return e.classList.contains('on');return typeof e.value==='string'?e.value.trim():e.value}

/* ---------- MH.wizard ---------- */
const WZ={cur:null,drafts:{}};
const wzKey=id=>(SESSION.org?SESSION.org.id:'-')+'|'+(SESSION.user?SESSION.user.uid:'-')+'|'+id;
onOrgChange(()=>{WZ.drafts={};WZ.cur=null});
function wizard(cfg){
 const R=(x,...a)=>typeof x==='function'?safe(()=>x(w.v,w,...a),''):x;
 const w={cfg,v:{},i:0,errs:{},gen:0,done:false,
  title(){return R(cfg.title)},
  steps(){const s=cfg.steps.filter(x=>!(x.skip&&safe(()=>x.skip(w.v),false)));if(cfg.review!==false)s.push({id:'__review',title:(cfg.review&&R(cfg.review.title))||t('wz_review'),review:true});return s.map(x=>typeof x.title==='function'||typeof x.sub==='function'?{...x,title:R(x.title),sub:R(x.sub),__src:x}:x)},
  open(initial){const d=cfg.noDraft?null:WZ.drafts[wzKey(cfg.id)];w.done=false;w.errs={};w.suspended=false;
   if(d&&!initial){w.v=d.v;w.i=d.i;WZ.cur=w;return w.draw('resume')}
   const init=typeof cfg.initial==='function'?safe(()=>cfg.initial(),{}):cfg.initial;
   w.v=JSON.parse(JSON.stringify({...(init||{}),...(initial||{})}));w.start=JSON.stringify(w.v);w.i=0;WZ.cur=w;w.draw();return w},
  read(){const s=w.steps()[w.i];if(s&&s.read){const r=safe(()=>s.read(w.v),null);if(r)Object.assign(w.v,r)}},
  validate(s){const e=s&&s.validate?safe(()=>s.validate(w.v),null):null;return e&&Object.keys(e).length?e:null},
  draw(mode){w.mode=mode||'';const S_=w.steps();if(w.i>=S_.length)w.i=S_.length-1;if(w.i<0)w.i=0;const s=S_[w.i],n=S_.length,last=w.i===n-1;
   const stepper=`<div class="wz-top"><ol class="wz-steps" aria-label="${t('wz_steps')}">${S_.map((x,k)=>`<li class="wz-step ${k<w.i?'done':''} ${k===w.i?'cur':''}" ${k===w.i?'aria-current="step"':''}>${k<w.i?`<button class="wz-dot st" data-act="wzGo" data-i="${k}" aria-label="${esc(x.title)}">${ms('check')}</button>`:`<span class="wz-dot num" aria-hidden="true">${k+1}</span>`}<span class="wz-lbl">${esc(x.title)}</span></li>`).join('<li class="wz-line" aria-hidden="true"></li>')}</ol>
    <div class="wz-phone"><div class="t-label-l muted num">${esc(t('wz_stepOf',{a:w.i+1,b:n}))}</div><div class="t-title-m">${esc(s.title)}</div><div class="wz-bar" role="progressbar" aria-valuemin="1" aria-valuemax="${n}" aria-valuenow="${w.i+1}"><i style="width:${Math.round((w.i+1)/n*100)}%"></i></div></div></div>`;
   let body,foot;
   if(mode==='resume'){body=`<div class="wz-resume">${ms('history','wz-ric')}<div class="t-title-m">${t('wz_resumeT')}</div><p class="t-body-m muted">${t('wz_resumeSub')}</p></div>`;
    foot=`<button class="btn text st" data-act="wzRestart">${t('wz_startOver')}</button><button class="btn filled st" data-act="wzResume" data-autofocus>${t('wz_resume')}</button>`;
    w.gen=openDlg(head(esc(w.title()))+`<div class="dlg-body wz">${body}</div><div class="dlg-foot">${foot}</div>`,{onClose:w.closed});return w}
   const errN=Object.keys(w.errs).length;
   if(s.review){const rows=S_.filter(x=>!x.review).map(x=>{const k=S_.indexOf(x);x=x.__src?{...x.__src,title:x.title}:x;const sm=x.summary?safe(()=>x.summary(w.v),[]):[];
     return `<section class="wz-rev"><div class="wz-rev-h"><div class="t-title-s">${esc(x.title)}</div><button class="btn text st" data-act="wzGo" data-i="${k}">${t('wz_change')}</button></div>${sm.filter(Boolean).map(([l,val])=>`<div class="wz-kv"><span class="muted">${esc(l)}</span><span>${val==null||val===''?`<span class="muted">${t('wz_none')}</span>`:val}</span></div>`).join('')}</section>`}).join('');
    body=`<p class="t-body-m muted" style="margin:0 0 12px">${t('wz_reviewSub')}</p>${typeof cfg.review==='object'&&cfg.review.render?safe(()=>cfg.review.render(w.v),''):''}${rows}`}
   else body=`${s.sub?`<p class="t-body-m muted" style="margin:0 0 16px">${esc(s.sub)}</p>`:''}${errN?`<div class="si-err wz-err" role="alert">${ms('error')}<span>${t('wz_fix')}</span></div>`:''}<div class="form">${safe(()=>s.render(w.v,w.errs,w),'')}</div>`;
   foot=`${w.i>0?`<button class="btn text has-icon st" data-act="wzBack">${ms('arrow_back','flip')}${t('wz_back')}</button>`:''}<span style="flex:1"></span>${last?`<button class="btn filled st" data-act="wzFinish">${esc(R(cfg.finishLabel)||t('wz_finish'))}</button>`:`<button class="btn filled has-icon st wz-next" data-act="wzNext">${t('wz_next')}${ms('arrow_forward','flip')}</button>`}`;
   w.gen=openDlg(head(esc(w.title()))+`<div class="dlg-body wz">${stepper}<div class="wz-body" data-step="${esc(s.id)}">${body}</div></div><div class="dlg-foot wz-foot">${foot}</div>`,{onClose:w.closed});
   /* Focus the first field to fix, unless the person is already in a field of this dialog (see Pitfalls) */
   if(errN){const g=w.gen;setTimeout(()=>{if(!dlgIsOpen()||dlgGen()!==g)return;const a=document.activeElement;if(a&&a.closest&&a.closest('#dlg')&&a.matches('input,textarea,select'))return;const e=$('#dlg .tf.err input,#dlg .tf.err select,#dlg .tf.err textarea');e&&e.focus()},60)}
   return w},
  next(){w.read();const S_=w.steps();const e=w.validate(S_[w.i]);if(e){w.errs=e;return w.draw()}w.errs={};w.i=Math.min(w.i+1,w.steps().length-1);w.draw();cfg.onStep&&safe(()=>cfg.onStep(w.steps()[w.i],w.v))},
  back(){w.read();w.errs={};w.i=Math.max(0,w.i-1);w.draw()},
  go(k){w.read();w.errs={};if(k<w.i){w.i=k;w.draw()}},
  async finish(btn){w.read();const S_=w.steps();
   for(let k=0;k<S_.length;k++){const e=w.validate(S_[k]);if(e){w.i=k;w.errs=e;return w.draw()}}
   if(btn){btn.disabled=true;btn.setAttribute('aria-busy','true')}const g=w.gen;let r;
   try{r=await cfg.onFinish(w.v,btn,w)}catch(e){r=null;snack((e&&e.message)||t('genericErr'),'error')}
   if(r){w.done=true;delete WZ.drafts[wzKey(cfg.id)];if(WZ.cur===w)WZ.cur=null;if(dlgIsOpen()&&dlgGen()===g)closeDlg()}
   else if(btn&&btn.isConnected){btn.disabled=false;btn.removeAttribute('aria-busy')}
   return r},
  /* called by closeDlg (close button, scrim, Esc): keep a draft if the person had started */
  closed(){if(w.done||w.suspending)return;if(w.mode!=='resume')w.read();const dirty=w.i>0||JSON.stringify(w.v)!==w.start;if(WZ.cur===w)WZ.cur=null;
   if(dirty&&!cfg.noDraft){WZ.drafts[wzKey(cfg.id)]={v:w.v,i:w.i,at:Date.now()};snack(t('wz_kept'),'drafts')}
   else if(dirty&&cfg.noDraft){w.v={};safe(()=>cfg.onDiscard&&cfg.onDiscard())}},
  /* Redraw the current step (e.g. after an action changed w.v); typed answers are read first */
  redraw(){if(w.mode!=='resume')w.read();return w.draw(w.mode)},
  /* Step aside for another overlay (e.g. the scanner) and come back with every answer kept */
  suspend(){if(w.suspended)return w;w.read();w.suspended=true;w.suspending=true;if(dlgIsOpen()&&dlgGen()===w.gen)closeDlg();w.suspending=false;return w},
  resume(){if(!w.suspended)return w;w.suspended=false;WZ.cur=w;return w.draw()},
  close(){if(dlgIsOpen()&&dlgGen()===w.gen)closeDlg()},
  hasDraft(){return !!WZ.drafts[wzKey(cfg.id)]},
  discard(){delete WZ.drafts[wzKey(cfg.id)];safe(()=>(cfg.onDiscard||cfg.onReset)&&(cfg.onDiscard||cfg.onReset)())}};
 return w}
const WZ_A={
 wzNext:()=>WZ.cur&&WZ.cur.next(),wzBack:()=>WZ.cur&&WZ.cur.back(),wzGo:d=>WZ.cur&&WZ.cur.go(+d.i),
 wzFinish:(d,el)=>WZ.cur&&WZ.cur.finish(el),
 wzResume:()=>{const w=WZ.cur;if(w)w.draw()},
 wzRestart:()=>{const w=WZ.cur;if(!w)return;delete WZ.drafts[wzKey(w.cfg.id)];safe(()=>w.cfg.onReset&&w.cfg.onReset());const init=typeof w.cfg.initial==='function'?safe(()=>w.cfg.initial(),{}):w.cfg.initial;w.v=JSON.parse(JSON.stringify(init||{}));w.start=JSON.stringify(w.v);w.i=0;w.errs={};w.draw()}};
for(const k in WZ_A){WZ_A[k].__core=true;A[k]=WZ_A[k]}
wizard.current=()=>WZ.cur;
/* Enter in a single-line wizard field moves to the next step */
document.addEventListener('keydown',e=>{if(e.key!=='Enter'||!WZ.cur||!e.target.closest('#dlg .wz-body')||!e.target.matches('input'))return;const b=$('#dlg .wz-next')||$('#dlg [data-act="wzFinish"]');if(b){e.preventDefault();b.click()}});

/* ---------- first-run "Get started" checklists ----------
   MH.register({... onboarding:[{id,title,sub,done:()=>true|false|null,act,data}]}) or onboarding:()=>[...]
   done() returns null while its data is still loading; the card waits until every item is known. */
const obHideKey=k=>'mh-ob-hide:'+(SESSION.org?SESSION.org.id:'-')+':'+k;
function obItems(m){let it=m.onboarding;if(typeof it==='function')it=safe(()=>it(),null);return Array.isArray(it)?it:null}
function onboardingCard(key,src){const m=src||byKey[key];if(!m)return '';const items=obItems(m);if(!items||!items.length)return '';
 if(store.get(obHideKey(key)))return '';if(!m.obAnyone&&!can(key==='workflows'?'admin':key,key==='workflows'?'manage':'edit'))return '';
 const st=items.map(i=>({...i,d:safe(()=>i.done?i.done():false,null)}));if(st.some(i=>i.d==null))return '';
 const n=st.filter(i=>i.d).length;if(n===st.length)return '';const next=st.find(i=>!i.d);
 return `<section class="card outlined ob-card" aria-label="${esc(t('ob_getStarted',{m:m.label||modName(key)}))}"><div class="ob-h"><span class="lead sq ${key==='workflows'?'pri':'ter'}">${ms(m.icon||'rocket_launch')}</span><div class="grow"><div class="t-title-m">${esc(t('ob_getStarted',{m:m.label||modName(key)}))}</div><div class="t-body-s muted num">${esc(t('ob_progress',{a:n,b:st.length}))}</div></div><button class="icon-btn st" data-act="obHide" data-k="${esc(key)}" aria-label="${t('ob_hide')}" title="${t('ob_hide')}">${ms('close')}</button></div>
  <div class="wz-bar ob-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${st.length}" aria-valuenow="${n}"><i style="width:${Math.round(n/st.length*100)}%"></i></div>
  <div class="ob-list">${st.map(i=>`<div class="ob-item ${i.d?'done':''}">${ms(i.d?'check_circle':'radio_button_unchecked',i.d?'fill':'')}<span class="grow"><span class="t-body-l">${esc(L(i.title))}</span>${i.sub&&!i.d?`<span class="t-body-s muted">${esc(L(i.sub))}</span>`:''}</span>${!i.d&&i===next&&i.act?`<button class="btn tonal st" data-act="${esc(i.act)}" ${dataAttrs(i.data)}>${t('ob_go')}</button>`:''}</div>`).join('')}</div></section>`}
function onboardingAll(){const out=[];for(const m of active())if(m.onboarding){const c=onboardingCard(m.key);if(c)out.push(c)}const w=WF.onboardingCard();if(w)out.unshift(w);return out.slice(0,3).join('')}
A.obHide=d=>{store.set(obHideKey(d.k),'1');snack(t('ob_hidden'),'visibility_off');render()};A.obHide.__core=true;
