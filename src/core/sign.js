/* ===== Core: Masjid Hub e-signature (MH.sign) — our own service, no third party =====
   Built for the US e-signature laws: the federal ESIGN Act (15 U.S.C. §§7001–7006) and California's Uniform Electronic
   Transactions Act (Civ. Code §1633.1 and following). What they need, and where it is here:
   - Consent to do business electronically, with the right to paper and to withdraw (15 U.S.C. §7001(c); Civ. Code §1633.5(b)):
     the first step is a consent screen; the time of consent is recorded.
   - Intent to sign (Civ. Code §1633.9(a): the signature is attributable to the person's act): the signer draws or types a
     signature, ticks "I intend to sign", and the record notes the method.
   - Association with the record (15 U.S.C. §7006(5); Civ. Code §1633.2(h)): the signature carries a SHA-256 hash of the exact
     document text, the form id and its version; MH.sign.verify() re-checks it.
   - Retention and accurate reproduction (15 U.S.C. §7001(d); Civ. Code §1633.12): MH.sign.pdf() renders the document with the
     signature, initials and a certificate page (who, relationship, when, hash). Store it with MH.files (sensitive).
   - Exclusions: wills, codicils and testamentary trusts (Civ. Code §1633.3(b)(1); 15 U.S.C. §7003(a)(1)) and documents that must be
     notarized or witnessed in person cannot be signed here; MH.sign.EXCLUDED lists them for modules to show.
   API:
     MH.sign.open({id, title, formId, formVersion, docText, signer:{name, relation}, initials:['Section A', …], onDone(result)})
       result: {name, relation, method:'drawn'|'typed', sig (PNG data URL), initials:[{label, method, img}], docHash, formId,
                formVersion, consentAt, signedAt (device time; the module's server operation stamps its own time), agent}
     await MH.sign.hash(text) → 64-hex SHA-256      await MH.sign.verify(result, text) → true | false
     await MH.sign.pdf({title, org, docText, result, serverAt}) → Blob (application/pdf) */
Object.assign(T.en,{sg_consentT:'Agree to sign electronically',sg_consent:'You can sign these documents electronically. Your electronic signature has the same effect as signing on paper. You may ask for a paper copy at any time, at no charge, and you may withdraw this agreement before you sign by closing this window and asking for paper forms. You need a device that can open web pages and PDF files.',
 sg_agree:'I agree to use an electronic signature',sg_agreeErr:'Tick the box to agree, or close this window and ask for paper forms.',sg_reviewT:'Read the document',sg_reviewSub:'This is exactly what you are signing. Its fingerprint (hash) is saved with your signature.',
 sg_initT:'Initials',sg_initSub:'Initial each section to show you read it.',sg_signT:'Signature',sg_draw:'Draw',sg_type:'Type',sg_clear:'Clear',sg_drawHere:'Sign here with your finger or mouse',sg_typed:'Type your full name',sg_initialsL:'Your initials',
 sg_name:'Full name',sg_rel:'Relationship to the deceased',sg_intent:'I intend to sign this document with the signature above.',sg_signBtn:'Sign',sg_errSig:'Draw or type your signature.',sg_errInit:'Add your initials for every section.',sg_errName:'Enter your full name.',sg_errRel:'Enter your relationship.',sg_errIntent:'Tick the box to confirm you intend to sign.',
 sg_cert:'Certificate of electronic signature',sg_certBy:'Signed by',sg_certRel:'Relationship',sg_certAt:'Signed at',sg_certHash:'Document hash (SHA-256)',sg_certForm:'Form and version',sg_certConsent:'Consent to electronic signature',sg_certMethod:'Method',sg_certLaw:'Signed electronically under the ESIGN Act (15 U.S.C. 7001) and the California UETA (Civ. Code 1633.1 and following).',
 sg_excluded:'Cannot be signed here: wills and codicils (wasiyyah), testamentary trusts, and anything that must be notarized or witnessed in person.'});
Object.assign(T.ar,{sg_consentT:'الموافقة على التوقيع الإلكتروني',sg_consent:'يمكنكم توقيع هذه المستندات إلكترونيًا، وللتوقيع الإلكتروني الأثر نفسه للتوقيع على الورق. يحق لكم طلب نسخة ورقية في أي وقت دون مقابل، ويمكنكم سحب هذه الموافقة قبل التوقيع بإغلاق هذه النافذة وطلب نماذج ورقية. تحتاجون إلى جهاز يفتح صفحات الويب وملفات PDF.',
 sg_agree:'أوافق على استخدام التوقيع الإلكتروني',sg_agreeErr:'ضعوا علامة للموافقة، أو أغلقوا النافذة واطلبوا نماذج ورقية.',sg_reviewT:'قراءة المستند',sg_reviewSub:'هذا بالضبط ما توقّعون عليه، وتُحفظ بصمته (التجزئة) مع توقيعكم.',
 sg_initT:'الأحرف الأولى',sg_initSub:'ضعوا الأحرف الأولى من اسمكم على كل قسم لتأكيد قراءته.',sg_signT:'التوقيع',sg_draw:'رسم',sg_type:'كتابة',sg_clear:'مسح',sg_drawHere:'وقّعوا هنا بإصبعكم أو بالفأرة',sg_typed:'اكتبوا اسمكم الكامل',sg_initialsL:'الأحرف الأولى',
 sg_name:'الاسم الكامل',sg_rel:'صلة القرابة بالمتوفى',sg_intent:'أنوي توقيع هذا المستند بالتوقيع أعلاه.',sg_signBtn:'توقيع',sg_errSig:'ارسموا توقيعكم أو اكتبوه.',sg_errInit:'أضيفوا الأحرف الأولى لكل قسم.',sg_errName:'أدخلوا الاسم الكامل.',sg_errRel:'أدخلوا صلة القرابة.',sg_errIntent:'ضعوا علامة لتأكيد نية التوقيع.',
 sg_cert:'شهادة التوقيع الإلكتروني',sg_certBy:'الموقّع',sg_certRel:'صلة القرابة',sg_certAt:'وقت التوقيع',sg_certHash:'تجزئة المستند (SHA-256)',sg_certForm:'النموذج والإصدار',sg_certConsent:'الموافقة على التوقيع الإلكتروني',sg_certMethod:'الطريقة',sg_certLaw:'وُقّع إلكترونيًا وفق قانون ESIGN الفيدرالي وقانون المعاملات الإلكترونية في كاليفورنيا.',
 sg_excluded:'لا يمكن توقيعه هنا: الوصايا وملاحقها، والأوقاف الوصائية، وكل ما يتطلب توثيقًا أو شهودًا حضوريًا.'});
document.head.insertAdjacentHTML('beforeend',`<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Dancing+Script:wght@600&display=swap"><style>.sg-pad{width:100%;height:160px;border:1px dashed var(--outline);border-radius:12px;background:var(--surface-lowest);touch-action:none;display:block}.sg-pad.sm{height:96px}.sg-doc{white-space:pre-wrap;max-height:300px;overflow:auto;border:1px solid var(--outline-variant);border-radius:12px;padding:12px;font-size:14px;background:var(--surface-lowest)}.sg-type{font-family:'Dancing Script',cursive;font-size:32px}.sg-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}</style>`);
const SG={pads:{}};
const sgHash=t_=>pubHash(t_);
function sgPad(id){const c=document.getElementById(id);if(!c||c.dataset.on)return;c.dataset.on='1';const r=c.getBoundingClientRect(),dpr=window.devicePixelRatio||1;c.width=Math.max(300,r.width)*dpr;c.height=r.height*dpr;const x=c.getContext('2d');x.scale(dpr,dpr);x.lineWidth=2.2;x.lineCap='round';x.strokeStyle='#111';
 let down=false,last=null;const pt=e=>{const b=c.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top]};
 c.addEventListener('pointerdown',e=>{down=true;last=pt(e);c.setPointerCapture(e.pointerId);SG.pads[id]=true});
 c.addEventListener('pointermove',e=>{if(!down)return;const p=pt(e);x.beginPath();x.moveTo(last[0],last[1]);x.lineTo(p[0],p[1]);x.stroke();last=p});
 c.addEventListener('pointerup',()=>{down=false})}
function sgTypedPng(text,big){const c=document.createElement('canvas');c.width=big?600:240;c.height=big?140:90;const x=c.getContext('2d');x.fillStyle='#111';x.font=`${big?54:40}px "Dancing Script", cursive`;x.textBaseline='middle';x.fillText(text,12,c.height/2);return c.toDataURL('image/png')}
function sgImg(kind,id,typed,big){if(kind==='typed')return typed?sgTypedPng(typed,big):'';const c=document.getElementById(id);return c&&SG.pads[id]?c.toDataURL('image/png'):''}
function sgOpen(o){const w=wizard({id:'sign.'+(o.id||o.formId),noDraft:true,title:o.title,finishLabel:t('sg_signBtn'),review:false,
 initial:{agree:false,name:(o.signer&&o.signer.name)||'',rel:(o.signer&&o.signer.relation)||'',mode:'draw',typed:'',ini:'',imode:'typed',intent:false,consentAt:''},
 steps:[
 {id:'consent',title:t('sg_consentT'),render:(v,e)=>`<p class="t-body-m">${esc(t('sg_consent'))}</p>${e.agree?`<div class="si-err" role="alert">${ms('error')}<span>${esc(e.agree)}</span></div>`:''}<div class="switch-row"><div class="t-body-l">${t('sg_agree')}</div><button type="button" id="sg_agree" class="switch ${v.agree?'on':''}" role="switch" aria-checked="${!!v.agree}" aria-label="${esc(t('sg_agree'))}" data-act="sgSw"></button></div><p class="t-body-s muted">${esc(t('sg_excluded'))}</p>`,
  read:v=>{const a=val('sg_agree');return {agree:a,consentAt:a?(v.consentAt||new Date().toISOString()):''}},validate:v=>v.agree?null:{agree:t('sg_agreeErr')}},
 {id:'doc',title:t('sg_reviewT'),sub:t('sg_reviewSub'),render:()=>`<div class="sg-doc" dir="auto">${esc(o.docText)}</div>`},
 ...(o.initials&&o.initials.length?[{id:'ini',title:t('sg_initT'),sub:t('sg_initSub'),render:(v,e)=>`${e.ini?`<div class="si-err" role="alert">${ms('error')}<span>${esc(e.ini)}</span></div>`:''}${field({id:'sg_ini',label:t('sg_initialsL'),value:v.ini,attrs:'maxlength="5" autocomplete="off"',autofocus:true})}<ul class="t-body-m">${o.initials.map(l=>`<li>${esc(l)}</li>`).join('')}</ul>`,
  read:()=>({ini:val('sg_ini')}),validate:v=>v.ini&&v.ini.length>=1?null:{ini:t('sg_errInit')}}]:[]),
 {id:'sig',title:t('sg_signT'),render:(v,e)=>{setTimeout(()=>sgPad('sg_pad'),30);const err=Object.values(e)[0];
  return `${err?`<div class="si-err" role="alert">${ms('error')}<span>${esc(err)}</span></div>`:''}${field({id:'sg_name',label:t('sg_name'),value:v.name,err:e.name})}${field({id:'sg_rel',label:t('sg_rel'),value:v.rel,err:e.rel})}
  <div class="seg full" role="radiogroup" aria-label="${t('sg_signT')}">${['draw','typed'].map(m=>`<button type="button" class="st ${v.mode===m?'on':''}" role="radio" aria-checked="${v.mode===m}" data-act="sgMode" data-v="${m}">${t(m==='draw'?'sg_draw':'sg_type')}</button>`).join('')}</div><input type="hidden" id="sg_mode" value="${v.mode}">
  <div id="sg_drawBox" ${v.mode==='draw'?'':'hidden'}><canvas id="sg_pad" class="sg-pad" aria-label="${esc(t('sg_drawHere'))}"></canvas><div class="sg-row"><span class="t-body-s muted">${t('sg_drawHere')}</span><button type="button" class="btn text st" data-act="sgClear">${t('sg_clear')}</button></div></div>
  <div id="sg_typeBox" ${v.mode==='typed'?'':'hidden'}>${field({id:'sg_typed',label:t('sg_typed'),value:v.typed,attrs:'autocomplete="off"'})}<div class="sg-type" id="sg_typedPrev">${esc(v.typed)}</div></div>
  <button type="button" class="check-row st" role="checkbox" id="sg_intent" aria-checked="${!!v.intent}" data-act="sgIntent"><span class="cb ${v.intent?'on':''}">${v.intent?ms('check'):''}</span><span class="t-body-m" style="flex:1">${t('sg_intent')}</span></button>`},
  read:v=>({name:val('sg_name'),rel:val('sg_rel'),mode:val('sg_mode')||'draw',typed:val('sg_typed')||'',intent:document.getElementById('sg_intent').getAttribute('aria-checked')==='true',sig:sgImg(val('sg_mode')==='typed'?'typed':'draw','sg_pad',val('sg_typed'),true)||v.sig||''}),
  validate:v=>{const e={};if(!v.name||v.name.length<2)e.name=t('sg_errName');if(!v.rel)e.rel=t('sg_errRel');if(!v.sig)e.sig=t('sg_errSig');if(!v.intent)e.intent=t('sg_errIntent');return e}}],
 onFinish:async v=>{const docHash=await sgHash(o.docText);const ini=(o.initials||[]).map(l=>({label:l,method:'typed',img:sgTypedPng(v.ini,false),text:v.ini}));
  const res={name:v.name,relation:v.rel,method:v.mode==='typed'?'typed':'drawn',sig:v.sig,initials:ini,docHash,formId:o.formId,formVersion:o.formVersion||'1',consentAt:v.consentAt,signedAt:new Date().toISOString(),agent:navigator.userAgent.slice(0,160)};
  SG.pads={};return o.onDone?(await o.onDone(res))!==false:true}});
 SG.pads={};w.open();return w}
async function sgVerify(r,text){return !!r&&r.docHash===await sgHash(text)}
async function sgPdf(o){const {PDFDocument,StandardFonts,rgb}=await pdfLib();const doc=await PDFDocument.create();const f=await doc.embedFont(StandardFonts.Helvetica),fb=await doc.embedFont(StandardFonts.HelveticaBold);
 const W=612,H=792,M=54;const clean=s=>String(s==null?'':s).replace(/[^\x20-\x7E\n]/g,'?');let page=doc.addPage([W,H]),y=H-M;
 const line=(txt,font=f,size=11)=>{for(const para of clean(txt).split('\n')){let cur='';for(const word of para.split(' ')){const tryS=cur?cur+' '+word:word;if(font.widthOfTextAtSize(tryS,size)>W-2*M){if(y<M+20){page=doc.addPage([W,H]);y=H-M}page.drawText(cur,{x:M,y,size,font});y-=size+5;cur=word}else cur=tryS}if(y<M+20){page=doc.addPage([W,H]);y=H-M}page.drawText(cur,{x:M,y,size,font});y-=size+5}};
 line(o.org||'',fb,10);line(o.title,fb,16);y-=6;line(o.docText);y-=10;const r=o.result;
 const png=async d=>d?doc.embedPng(d):null;const sig=await png(r.sig);if(y<M+120){page=doc.addPage([W,H]);y=H-M}
 if(sig){const s=sig.scale(Math.min(220/sig.width,70/sig.height));page.drawImage(sig,{x:M,y:y-s.height,width:s.width,height:s.height});y-=s.height+6}
 line(`${r.name} (${r.relation})  ${r.signedAt}`,f,10);for(const i of r.initials||[])line(`Initials "${i.text}" on: ${i.label}`,f,9);
 page=doc.addPage([W,H]);y=H-M;line('Certificate of electronic signature',fb,16);y-=6;
 for(const [k,v] of [['Signed by',r.name],['Relationship',r.relation],['Signed at (server)',o.serverAt||''],['Signed at (device)',r.signedAt],['Consent to electronic signature',r.consentAt],['Method',r.method],['Form and version',r.formId+' v'+r.formVersion],['Document hash (SHA-256)',r.docHash],['Device',r.agent]])line(k+': '+v,f,10);
 y-=8;line('Signed electronically under the ESIGN Act (15 U.S.C. 7001) and the California UETA (Civ. Code 1633.1 and following).',f,9);
 page.drawRectangle({x:M-6,y:M-6,width:W-2*M+12,height:4,color:rgb(.04,.34,.82)});
 return new Blob([await doc.save()],{type:'application/pdf'})}
const SG_A={sgSw:(d,el)=>{const on=!el.classList.contains('on');el.classList.toggle('on',on);el.setAttribute('aria-checked',on)},
 sgIntent:(d,el)=>{const on=el.getAttribute('aria-checked')!=='true';el.setAttribute('aria-checked',on);const b=el.querySelector('.cb');b.classList.toggle('on',on);b.innerHTML=on?ms('check'):''},
 sgMode:(d,el)=>{el.parentElement.querySelectorAll('button').forEach(b=>{const on=b===el;b.classList.toggle('on',on);b.setAttribute('aria-checked',on)});document.getElementById('sg_mode').value=d.v;document.getElementById('sg_drawBox').hidden=d.v!=='draw';document.getElementById('sg_typeBox').hidden=d.v!=='typed';if(d.v==='draw')setTimeout(()=>sgPad('sg_pad'),30)},
 sgClear:()=>{const c=document.getElementById('sg_pad');if(c){c.getContext('2d').clearRect(0,0,c.width,c.height);delete SG.pads.sg_pad}}};
for(const k in SG_A){SG_A[k].__core=true;A[k]=SG_A[k]}
document.addEventListener('input',e=>{if(e.target&&e.target.id==='sg_typed'){const p=document.getElementById('sg_typedPrev');if(p)p.textContent=e.target.value}});
window.MH.sign={open:sgOpen,hash:sgHash,verify:sgVerify,pdf:sgPdf,EXCLUDED:['will','codicil','testamentary trust','notarized document']};
