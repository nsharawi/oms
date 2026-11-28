/* ===== Files: documents service for every module (MH.files), the phone scanner, and the Documents library =====
   Bytes go through the `files` Cloud Function (functions/files.js); Storage rules deny direct access.
   Lists come from the files SQL Connect connector (FlListFiles / FlListSensitive). See docs/MODULE-CONTRACT.md, "Files". */
Object.assign(T.en,{
 fl_title:'Files',fl_upload:'Upload',fl_scan:'Scan',fl_empty:'No files yet',fl_emptySub:'Upload a PDF or a photo, or scan paper with your phone camera.',fl_emptyView:'Files added by your team appear here.',
 fl_pages:'{n} pages',fl_page1:'1 page',fl_sensitive:'Sensitive',fl_open:'Open',fl_download:'Download',fl_more:'More actions',fl_rename:'Rename',fl_markSens:'Mark as sensitive',fl_unmarkSens:'Remove sensitive mark',
 fl_delete:'Delete',fl_delQ:'Delete this file?',fl_delSub:'{n} will be removed for everyone. This cannot be undone.',fl_deleted:'File deleted',fl_renamed:'File renamed',fl_sensOn:'Marked as sensitive. Only people with Edit access can open it.',fl_sensOff:'Sensitive mark removed',
 fl_name:'File name',fl_nameErr:'Enter a file name',fl_uploading:'Uploading {n}',fl_uploaded:'Uploaded {n}',fl_uploadedN:'{n} files uploaded',fl_tooBig:'This file is larger than 20 MB. Choose a smaller file or scan fewer pages.',
 fl_offline:'File uploads are not available yet. An administrator needs to turn on the documents service.',fl_noPreview:'This file type cannot be previewed here. Download it to open it.',fl_openPdf:'Open PDF',fl_loadingFile:'Opening file',
 fl_by:'by {e}',fl_scanned:'Scanned',fl_faxed:'Fax',fl_sensDefault:'New files are marked sensitive',
 sc_title:'Scan',sc_shutter:'Take picture',sc_camera:'Take photo',sc_pick:'Choose images',sc_noCam:'The camera is not available here. Take a photo or choose images instead.',sc_done:'Done',sc_doneN:'Done ({n})',
 sc_crop:'Adjust corners',sc_cropSub:'Drag each corner to the edge of the page.',sc_retake:'Retake',sc_keep:'Keep scanning',sc_rotL:'Rotate left',sc_rotR:'Rotate right',sc_whole:'Use whole photo',sc_corner:'Corner {n}',
 sc_pagesT:'Review pages',sc_add:'Add page',sc_save:'Save PDF',sc_name:'Document name',sc_filter:'Look',sc_f_color:'Original',sc_f_gray:'Grayscale',sc_f_bw:'Black and white',
 sc_earlier:'Move earlier',sc_later:'Move later',sc_edit:'Adjust',sc_del:'Delete page',sc_pageN:'Page {n}',sc_making:'Preparing PDF',sc_none:'Add at least one page',sc_saved:'Scan saved',sc_discard:'Discard this scan?',sc_discardSub:'The pages you took will be lost.',sc_discardBtn:'Discard',sc_max:'A scan can have up to {n} pages.',
 mod_files:'Documents',mod_files_d:'Bylaws, certificates, insurance and other organization files',fl_libT:'Organization files',fl_libSub:'Keep the documents your masjid needs to find quickly, such as bylaws, the IRS determination letter and insurance certificates.'});
Object.assign(T.ar,{
 fl_title:'الملفات',fl_upload:'رفع',fl_scan:'مسح ضوئي',fl_empty:'لا توجد ملفات بعد',fl_emptySub:'ارفع ملف PDF أو صورة، أو امسح الأوراق بكاميرا هاتفك.',fl_emptyView:'تظهر هنا الملفات التي يضيفها فريقك.',
 fl_pages:'{n} صفحات',fl_page1:'صفحة واحدة',fl_sensitive:'حساس',fl_open:'فتح',fl_download:'تنزيل',fl_more:'إجراءات أخرى',fl_rename:'إعادة التسمية',fl_markSens:'وضع علامة «حساس»',fl_unmarkSens:'إزالة علامة «حساس»',
 fl_delete:'حذف',fl_delQ:'حذف هذا الملف؟',fl_delSub:'سيُزال {n} لدى الجميع. لا يمكن التراجع عن ذلك.',fl_deleted:'تم حذف الملف',fl_renamed:'تمت إعادة تسمية الملف',fl_sensOn:'وُضعت علامة «حساس». لا يفتحه إلا من لديه صلاحية التعديل.',fl_sensOff:'أُزيلت علامة «حساس»',
 fl_name:'اسم الملف',fl_nameErr:'أدخل اسم الملف',fl_uploading:'جارٍ رفع {n}',fl_uploaded:'تم رفع {n}',fl_uploadedN:'تم رفع {n} ملفات',fl_tooBig:'حجم هذا الملف أكبر من 20 ميغابايت. اختر ملفًا أصغر أو امسح صفحات أقل.',
 fl_offline:'رفع الملفات غير متاح بعد. يحتاج المسؤول إلى تفعيل خدمة المستندات.',fl_noPreview:'لا يمكن معاينة هذا النوع من الملفات هنا. نزّله لفتحه.',fl_openPdf:'فتح ملف PDF',fl_loadingFile:'جارٍ فتح الملف',
 fl_by:'بواسطة {e}',fl_scanned:'ممسوح ضوئيًا',fl_faxed:'فاكس',fl_sensDefault:'تُوضع علامة «حساس» على الملفات الجديدة',
 sc_title:'مسح ضوئي',sc_shutter:'التقاط صورة',sc_camera:'التقاط صورة',sc_pick:'اختيار صور',sc_noCam:'الكاميرا غير متاحة هنا. التقط صورة أو اختر صورًا بدلًا من ذلك.',sc_done:'تم',sc_doneN:'تم ({n})',
 sc_crop:'ضبط الزوايا',sc_cropSub:'اسحب كل زاوية إلى حافة الصفحة.',sc_retake:'إعادة الالتقاط',sc_keep:'متابعة المسح',sc_rotL:'تدوير لليسار',sc_rotR:'تدوير لليمين',sc_whole:'استخدام الصورة كاملة',sc_corner:'الزاوية {n}',
 sc_pagesT:'مراجعة الصفحات',sc_add:'إضافة صفحة',sc_save:'حفظ PDF',sc_name:'اسم المستند',sc_filter:'المظهر',sc_f_color:'الأصلي',sc_f_gray:'تدرّج رمادي',sc_f_bw:'أبيض وأسود',
 sc_earlier:'نقل إلى الأمام',sc_later:'نقل إلى الخلف',sc_edit:'ضبط',sc_del:'حذف الصفحة',sc_pageN:'الصفحة {n}',sc_making:'جارٍ تجهيز ملف PDF',sc_none:'أضف صفحة واحدة على الأقل',sc_saved:'تم حفظ المسح',sc_discard:'تجاهل هذا المسح؟',sc_discardSub:'ستفقد الصفحات التي التقطتها.',sc_discardBtn:'تجاهل',sc_max:'يمكن أن يضم المسح حتى {n} صفحة.',
 mod_files:'المستندات',mod_files_d:'النظام الأساسي والشهادات والتأمين وغيرها من ملفات المؤسسة',fl_libT:'ملفات المؤسسة',fl_libSub:'احفظ المستندات التي يحتاج مسجدك إلى الوصول إليها بسرعة، مثل النظام الأساسي وخطاب الإعفاء الضريبي وشهادات التأمين.'});

const FL_MAX=20*1024*1024, FL_MAX_PAGES=40;
const FL_ACCEPT='.pdf,application/pdf,image/*,.heic,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv';

/* ---------- Cloud Functions calls ---------- */
const fnBase=()=>{const p=FBX&&FBX.app.options.projectId;return isLocal?`http://127.0.0.1:5001/${p}/us-central1/`:`https://us-central1-${p}.cloudfunctions.net/`};
const flErr=(message,status,code)=>Object.assign(new Error(message),{__norm:true,kind:'generic',message,status,code});
async function idToken(){const u=FBX&&FBX.auth.currentUser;if(!u)throw flErr(t('permErr'),401,'unauthenticated');return u.getIdToken()}
/** fn('files','/download',{query,method,body,blob}) → parsed JSON, or a Blob when blob:true. Errors carry the server's message. */
async function fnCall(name,path,opt={}){const q=new URLSearchParams(opt.query||{}).toString();const url=fnBase()+name+path+(q?'?'+q:'');
 let r;try{r=await fetch(url,{method:opt.method||'GET',headers:{Authorization:'Bearer '+await idToken(),...(opt.body!==undefined&&!(opt.body instanceof Blob)?{'Content-Type':'application/json'}:{}),...(opt.headers||{})},body:opt.body===undefined?undefined:opt.body instanceof Blob?opt.body:JSON.stringify(opt.body)})}
 catch(e){throw flErr(navigator.onLine?t('fl_offline'):t('offline'),0,'unreachable')}
 if(!r.ok){let j=null;try{j=await r.json()}catch(e){}const m=j&&j.error&&j.error.message;throw flErr(m||(r.status===404?t('fl_offline'):t('genericErr')),r.status,j&&j.error&&j.error.code)}
 return opt.blob?r.blob():r.json()}
/** Upload with progress (XMLHttpRequest exposes upload progress; fetch does not). */
async function flUpload(spec,blob,o={}){if(blob.size>FL_MAX)throw flErr(t('fl_tooBig'),413,'too_large');
 const q=new URLSearchParams({orgId:spec.orgId||SESSION.org.id,module:spec.module,entity:spec.entity,entityId:String(spec.entityId),name:o.name||blob.name||'Document',sensitive:o.sensitive?'1':'0',source:o.source||'upload'}).toString();
 const tok=await idToken();
 return new Promise((res,rej)=>{const x=new XMLHttpRequest();x.open('POST',fnBase()+'files/upload?'+q);x.setRequestHeader('Authorization','Bearer '+tok);x.setRequestHeader('Content-Type','application/octet-stream');
  x.upload.onprogress=e=>{if(e.lengthComputable&&o.progress)o.progress(e.loaded/e.total)};
  x.onload=()=>{let j=null;try{j=JSON.parse(x.responseText)}catch(e){}if(x.status>=200&&x.status<300&&j)res(j);else rej(flErr((j&&j.error&&j.error.message)||(x.status===404?t('fl_offline'):t('genericErr')),x.status,j&&j.error&&j.error.code))};
  x.onerror=()=>rej(flErr(navigator.onLine?t('fl_offline'):t('offline'),0,'unreachable'));x.send(blob)})}
const flBlob=(id,mode='inline')=>fnCall('files','/download',{query:{orgId:SESSION.org.id,id,mode},blob:true});

/* ---------- Files card state ---------- */
const FLK=[],FLS={};
const flKey=s=>[s.module,s.entity,s.entityId].join('|');
const flIdx=s=>{const k=flKey(s);let i=FLK.findIndex(x=>x.key===k);if(i<0){FLK.push({key:k,spec:s});i=FLK.length-1}else FLK[i].spec={...FLK[i].spec,...s};return i};
onOrgChange(()=>{FLK.length=0;for(const k in FLS)delete FLS[k]});
const flFiles=i=>(FLS[FLK[i].key]||{}).files||[];
function flLoad(i,force){const {key,spec}=FLK[i];let s=FLS[key];if(s&&!force&&s.status!=='idle')return s;
 s=FLS[key]=Object.assign(s||{files:[],uploads:[]},{status:s&&s.files.length?'refreshing':'loading',error:null});
 const v={module:spec.module,entity:spec.entity,entityId:String(spec.entityId)};
 Promise.all([db.q('FlListFiles',v),can(spec.module,'edit')?db.q('FlListSensitive',v).catch(()=>({flFiles:[]})):Promise.resolve({flFiles:[]})])
  .then(([a,b])=>{s.files=[...b.flFiles,...a.flFiles].sort((x,y)=>String(y.createdAt).localeCompare(String(x.createdAt)));s.status='ready';if(spec.onChange)safe(()=>spec.onChange(s.files))},e=>{s.status='error';s.error=normErr(e)})
  .finally(()=>flPaint(i));
 return s}
function flPaint(i){document.querySelectorAll(`[data-flk="${i}"]`).forEach(el=>{el.innerHTML=flInner(i)})}

const flIcon=f=>/pdf/.test(f.type)?'picture_as_pdf':/^image\//.test(f.type)?'image':/sheet|excel|csv/.test(f.type)?'table':/presentation|powerpoint/.test(f.type)?'slideshow':'description';
const flSize=n=>n<1024?n+' B':n<1048576?Math.round(n/1024)+' KB':(Math.round(n/104857.6)/10)+' MB';
const flPagesTxt=n=>n==null?'':n===1?t('fl_page1'):t('fl_pages',{n});
const flKind=f=>/pdf/.test(f.type)?'PDF':/^image\//.test(f.type)?f.type.split('/')[1].toUpperCase().replace('JPEG','JPG'):/word|msword/.test(f.type)?'Word':/sheet|excel/.test(f.type)?'Excel':/presentation|powerpoint/.test(f.type)?'PowerPoint':/csv/.test(f.type)?'CSV':'TXT';
function flRow(i,f){const sub=[flKind(f),flPagesTxt(f.pages),flSize(f.size),fDay(new Date(f.createdAt))].filter(Boolean).join(' · ');
 return `<div class="li fl-row"><button class="fl-hit st" data-act="fl_open" data-k="${i}" data-id="${esc(f.id)}"><span class="lead sq ${f.sensitive?'md':'lo'}">${ms(flIcon(f))}</span><span class="grow"><div class="t-body-l fl-name">${esc(f.name)}</div><div class="t-body-m muted num">${esc(sub)}</div></span></button>
  ${f.sensitive?`<span class="tag warn fl-tag">${ms('lock')}${t('fl_sensitive')}</span>`:''}${f.source==='scan'?`<span class="tag neutral fl-tag">${ms('document_scanner')}${t('fl_scanned')}</span>`:''}
  <button class="icon-btn st" data-act="fl_dl" data-k="${i}" data-id="${esc(f.id)}" aria-label="${t('fl_download')}" title="${t('fl_download')}">${ms('download')}</button>
  ${can(FLK[i].spec.module,'edit')?`<button class="icon-btn st" data-act="fl_menu" data-k="${i}" data-id="${esc(f.id)}" aria-label="${t('fl_more')}" title="${t('fl_more')}">${ms('more_vert')}</button>`:''}</div>`}
function flInner(i){const {spec}=FLK[i];const s=FLS[FLK[i].key]||{status:'loading',files:[],uploads:[]};const ed=can(spec.module,'edit');
 const acts=ed?`<div class="fl-acts"><button class="btn tonal has-icon st" data-act="fl_up" data-k="${i}">${ms('upload')}${t('fl_upload')}</button><button class="btn outlined has-icon st" data-act="fl_scan" data-k="${i}">${ms('document_scanner')}${t('fl_scan')}</button></div>`:'';
 const ups=(s.uploads||[]).map(u=>`<div class="li fl-row"><span class="lead sq lo">${ms('upload')}</span><span class="grow"><div class="t-body-l fl-name">${esc(t('fl_uploading',{n:u.name}))}</div><div class="bar fl-bar"><i style="width:${Math.round(u.pct*100)}%"></i></div></span></div>`).join('');
 let body;
 if(s.status==='loading'&&!s.files.length&&!ups)body=`<div class="fl-state"><span class="spinner" aria-hidden="true"></span></div>`;
 else if(s.status==='error')body=`<div class="fl-state" role="alert">${ms('cloud_off')}<span class="t-body-m">${esc(s.error&&s.error.message||t('genericErr'))}</span><button class="btn text st" data-act="fl_reload" data-k="${i}">${t('retry')}</button></div>`;
 else if(!s.files.length&&!ups)body=`<div class="fl-empty">${ms('folder_open','muted')}<div><div class="t-body-l">${t('fl_empty')}</div><div class="t-body-m muted">${ed?t('fl_emptySub'):t('fl_emptyView')}</div></div></div>`;
 else body=`<div class="list fl-list">${ups}${s.files.map(f=>flRow(i,f)).join('')}</div>`;
 return `<div class="fl-head"><h3 class="t-title-m">${esc(spec.title||t('fl_title'))}${s.files.length?` <span class="t-body-m muted num">(${s.files.length})</span>`:''}</h3>${acts}</div>${spec.sensitive&&ed?`<div class="t-body-s muted fl-note">${ms('lock','sm')}${t('fl_sensDefault')}</div>`:''}${body}
  ${ed?`<input type="file" class="fl-input" id="fl_in_${i}" data-flk-in="${i}" multiple accept="${FL_ACCEPT}" hidden>`:''}`}

/** MH.files.attach(spec) → HTML for an M3 "Files" card. Put it in a view or dialog; it loads and repaints itself. */
function flAttach(spec){if(!spec||!spec.module||!spec.entity||spec.entityId==null)return '';const i=flIdx(spec);flLoad(i);
 return `<section class="card outlined fl-card" data-flk="${i}" aria-label="${esc(spec.title||t('fl_title'))}">${flInner(i)}</section>`}

async function flUploadMany(i,files,o={}){const {spec,key}=FLK[i];const s=FLS[key]||flLoad(i);let ok=0;
 for(const f of files){if(f.size>FL_MAX){snack(t('fl_tooBig'),'error');continue}
  const u={name:o.name||f.name,pct:0};s.uploads.push(u);flPaint(i);
  try{await flUpload(spec,f,{name:u.name,sensitive:!!spec.sensitive,source:o.source,progress:p=>{u.pct=p;flPaint(i)}});ok++}
  catch(e){snack(e.message,'error')}finally{s.uploads.splice(s.uploads.indexOf(u),1)}}
 if(ok)snack(ok===1?t(o.source==='scan'?'sc_saved':'fl_uploaded',{n:files.length===1?(o.name||files[0].name):''}):t('fl_uploadedN',{n:ok}),'cloud_done');
 flLoad(i,true);flPaint(i)}

/* ---------- preview, download, menu ---------- */
let flUrl=null;const flRevoke=()=>{if(flUrl){URL.revokeObjectURL(flUrl);flUrl=null}};
const flSave=(blob,name)=>{const u=URL.createObjectURL(blob);const a=document.createElement('a');a.href=u;a.download=name||'file';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000)};
async function flPreview(id,meta={}){openDlg(head(esc(meta.name||t('fl_loadingFile')))+`<div class="dlg-body">${loadingView(t('fl_loadingFile'))}</div>`);
 try{const b=await flBlob(id,'inline');flRevoke();flUrl=URL.createObjectURL(b);const type=meta.type||b.type;const name=meta.name||'';
  const body=/^image\/(jpeg|png|gif|webp)$/.test(type)?`<img class="fl-img" src="${flUrl}" alt="${esc(name)}">`
   :/pdf/.test(type)?(innerWidth>=600?`<iframe class="fl-pdf" src="${flUrl}" title="${esc(name)}"></iframe>`:`<div class="fl-state">${ms('picture_as_pdf','state-ic')}<div class="t-body-l">${esc(name)}</div><a class="btn filled has-icon st" href="${flUrl}" target="_blank" rel="noopener">${ms('open_in_new')}${t('fl_openPdf')}</a></div>`)
   :`<div class="fl-state">${ms('description','state-ic')}<div class="t-body-m muted">${t('fl_noPreview')}</div></div>`;
  if(!$('#dlg').classList.contains('on'))return;
  openDlg(head(esc(name||t('fl_open')))+`<div class="dlg-body fl-prev">${body}</div><div class="dlg-foot"><button class="btn text st" data-act="closeDlg">${t('close')}</button><button class="btn filled has-icon st" data-act="fl_dlid" data-id="${esc(id)}" data-name="${esc(name)}">${ms('download')}${t('fl_download')}</button></div>`)}
 catch(e){if($('#dlg').classList.contains('on'))openDlg(head(t('fl_open'))+`<div class="dlg-body">${errorView(e)}</div>`)}}
const flFind=(i,id)=>flFiles(i).find(f=>f.id===id);
function flMenu(i,id,anchor){const f=flFind(i,id);if(!f)return;const mod=FLK[i].spec.module;const mg=can(mod,'manage');
 openPop('flmenu',`<div class="menu" role="menu"><button class="mi st" role="menuitem" data-act="fl_ren" data-k="${i}" data-id="${esc(id)}">${ms('edit')}<span>${t('fl_rename')}</span></button>
  ${mg?`<button class="mi st" role="menuitem" data-act="fl_sens" data-k="${i}" data-id="${esc(id)}">${ms(f.sensitive?'lock_open':'lock')}<span>${t(f.sensitive?'fl_unmarkSens':'fl_markSens')}</span></button>
  <button class="mi st" role="menuitem" data-act="fl_delq" data-k="${i}" data-id="${esc(id)}">${ms('delete')}<span>${t('fl_delete')}</span></button>`:''}</div>`,anchor,'end')}

/* ---------- PDF library (pdf-lib 1.17.1, bundled by esbuild into web/vendor/pdf-lib.js, loaded on first use) ---------- */
let pdfLibP=null;
const pdfLib=()=>pdfLibP||(pdfLibP=new Promise((res,rej)=>{if(window.PDFLib)return res(window.PDFLib);const s=document.createElement('script');s.src='vendor/pdf-lib.js';s.onload=()=>window.PDFLib?res(window.PDFLib):rej(new Error('pdf-lib'));s.onerror=()=>{pdfLibP=null;rej(flErr(t('offline')))};document.head.appendChild(s)}));

/* ---------- Scanner ----------
   Modeled on Google Drive scan, Adobe Scan and Microsoft Lens: capture → adjust corners → review pages
   (reorder, rotate, delete, filter) → one PDF. Corners are set by hand: automatic edge detection needs OpenCV.js
   (about 8 MB), which is too heavy for this app. The crop is a true perspective correction (homography). */
const SC={on:false,view:'capture',pages:[],cur:-1,filter:'color',name:'',stream:null,busy:false,opt:{},camErr:false,drag:null};
let scSeq=0;
const scEl=()=>document.getElementById('fl_scan');
function solve8(A,b){const n=8;for(let c=0;c<n;c++){let p=c;for(let r=c+1;r<n;r++)if(Math.abs(A[r][c])>Math.abs(A[p][c]))p=r;[A[c],A[p]]=[A[p],A[c]];[b[c],b[p]]=[b[p],b[c]];
  for(let r=c+1;r<n;r++){const f=A[r][c]/A[c][c];for(let k=c;k<n;k++)A[r][k]-=f*A[c][k];b[r]-=f*b[c]}}
 const x=Array(n).fill(0);for(let r=n-1;r>=0;r--){let s=b[r];for(let k=r+1;k<n;k++)s-=A[r][k]*x[k];x[r]=s/A[r][r]}return x}
/** Homography h (8 values, h33=1) that maps points p[i] onto q[i]. */
function homography(p,q){const A=[],b=[];for(let i=0;i<4;i++){const[x,y]=p[i],[u,v]=q[i];A.push([x,y,1,0,0,0,-u*x,-u*y]);b.push(u);A.push([0,0,0,x,y,1,-v*x,-v*y]);b.push(v)}return solve8(A,b)}
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
/** Perspective-correct the quad of src (canvas or bitmap) into an upright page at most maxLong px on its long side. */
function warp(src,quad,maxLong){const sw=src.width,sh=src.height;
 let W=Math.max(dist(quad[0],quad[1]),dist(quad[3],quad[2])),H=Math.max(dist(quad[0],quad[3]),dist(quad[1],quad[2]));const k=Math.min(1,maxLong/Math.max(W,H));W=Math.max(1,Math.round(W*k));H=Math.max(1,Math.round(H*k));
 const sc=document.createElement('canvas');sc.width=sw;sc.height=sh;const sx=sc.getContext('2d',{willReadFrequently:true});sx.drawImage(src,0,0);const sd=sx.getImageData(0,0,sw,sh).data;
 const h=homography([[0,0],[W,0],[W,H],[0,H]],quad);const out=new ImageData(W,H),od=out.data;
 for(let y=0;y<H;y++){for(let x=0;x<W;x++){const X=x+.5,Y=y+.5,d=h[6]*X+h[7]*Y+1;let u=(h[0]*X+h[1]*Y+h[2])/d-.5,v=(h[3]*X+h[4]*Y+h[5])/d-.5;
   if(u<0)u=0;else if(u>sw-1.001)u=sw-1.001;if(v<0)v=0;else if(v>sh-1.001)v=sh-1.001;const x0=u|0,y0=v|0,fx=u-x0,fy=v-y0,i0=(y0*sw+x0)*4,i1=i0+4,i2=i0+sw*4,i3=i2+4,o=(y*W+x)*4;
   for(let c=0;c<3;c++)od[o+c]=(sd[i0+c]*(1-fx)+sd[i1+c]*fx)*(1-fy)+(sd[i2+c]*(1-fx)+sd[i3+c]*fx)*fy;od[o+3]=255}}
 const c=document.createElement('canvas');c.width=W;c.height=H;c.getContext('2d').putImageData(out,0,0);return c}
function rotateCanvas(c,deg){if(!deg)return c;const r=document.createElement('canvas');const q=deg%180!==0;r.width=q?c.height:c.width;r.height=q?c.width:c.height;const x=r.getContext('2d');x.translate(r.width/2,r.height/2);x.rotate(deg*Math.PI/180);x.drawImage(c,-c.width/2,-c.height/2);return r}
/** Grayscale with a 2–98 % contrast stretch; "bw" adds a Bradley adaptive threshold (clean text under uneven light). */
function applyFilter(c,f){if(f==='color')return c;const x=c.getContext('2d',{willReadFrequently:true});const im=x.getImageData(0,0,c.width,c.height),d=im.data,n=c.width*c.height;const g=new Uint8ClampedArray(n);const hist=new Uint32Array(256);
 for(let i=0;i<n;i++){const v=(d[i*4]*299+d[i*4+1]*587+d[i*4+2]*114)/1000|0;g[i]=v;hist[v]++}
 let lo=0,hi=255,acc=0;for(;lo<255;lo++){acc+=hist[lo];if(acc>n*.02)break}acc=0;for(;hi>0;hi--){acc+=hist[hi];if(acc>n*.02)break}const span=Math.max(1,hi-lo);
 for(let i=0;i<n;i++)g[i]=(g[i]-lo)*255/span;
 if(f==='bw'){const W=c.width,H=c.height,S=Math.max(8,Math.round(W/16))>>1,T=0.15;const I=new Float64Array((W+1)*(H+1));
  for(let y=1;y<=H;y++){let row=0;for(let x=1;x<=W;x++){row+=g[(y-1)*W+x-1];I[y*(W+1)+x]=I[(y-1)*(W+1)+x]+row}}
  for(let y=0;y<H;y++){const y1=Math.max(0,y-S),y2=Math.min(H-1,y+S);for(let x=0;x<W;x++){const x1=Math.max(0,x-S),x2=Math.min(W-1,x+S),cnt=(x2-x1+1)*(y2-y1+1);
   const sum=I[(y2+1)*(W+1)+x2+1]-I[y1*(W+1)+x2+1]-I[(y2+1)*(W+1)+x1]+I[y1*(W+1)+x1];g[y*W+x]=g[y*W+x]*cnt<=sum*(1-T)?0:255}}}
 for(let i=0;i<n;i++){d[i*4]=d[i*4+1]=d[i*4+2]=g[i]}x.putImageData(im,0,0);return c}
const toBlob=(c,type='image/jpeg',q=.85)=>new Promise(r=>c.toBlob(r,type,q));
async function decode(blob){if(window.createImageBitmap)try{return await createImageBitmap(blob,{imageOrientation:'from-image'})}catch(e){}
 return new Promise((res,rej)=>{const u=URL.createObjectURL(blob);const im=new Image();im.onload=()=>{URL.revokeObjectURL(u);res(im)};im.onerror=()=>{URL.revokeObjectURL(u);rej(new Error('image'))};im.src=u})}
/** Keep a page's source as a JPEG blob at most 2400 px on its long side (memory-friendly on phones). */
async function addSource(img){const k=Math.min(1,2400/Math.max(img.width,img.height));const c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);c.getContext('2d').drawImage(img,0,0,c.width,c.height);
 const p={id:++scSeq,blob:await toBlob(c,'image/jpeg',.9),w:c.width,h:c.height,quad:[[0,0],[c.width,0],[c.width,c.height],[0,c.height]],rot:0,thumb:''};await scThumb(p);return p}
async function renderPage(p,maxLong,filter){const src=await decode(p.blob);return applyFilter(rotateCanvas(warp(src,p.quad,maxLong),p.rot),filter)}
async function scThumb(p){const c=await renderPage(p,360,SC.filter);p.thumb=c.toDataURL('image/jpeg',.7)}
async function buildPdf(pages,filter,onStep){const {PDFDocument}=await pdfLib();const doc=await PDFDocument.create();
 for(let n=0;n<pages.length;n++){onStep&&onStep(n);const c=await renderPage(pages[n],2000,filter);const img=await doc.embedJpg(await (await toBlob(c,'image/jpeg',filter==='bw'?.8:.82)).arrayBuffer());
  const w=612,h=Math.round(612*c.height/c.width);const pg=doc.addPage([w,h]);pg.drawImage(img,{x:0,y:0,width:w,height:h})}
 return new Blob([await doc.save()],{type:'application/pdf'})}

const scStop=()=>{if(SC.stream){SC.stream.getTracks().forEach(t=>t.stop());SC.stream=null}};
async function scCamera(){scStop();SC.camErr=false;if(!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia)||!window.isSecureContext){SC.camErr=true;return}
 try{SC.stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:3840},height:{ideal:2160}},audio:false})}catch(e){SC.camErr=true}}
function scOpen(opt={}){Object.assign(SC,{on:true,view:'capture',pages:[],cur:-1,filter:opt.filter||'color',name:opt.name||('Scan '+new Date().toISOString().slice(0,16).replace('T',' ').replace(':','.')),busy:false,opt});
 let el=scEl();if(!el){el=document.createElement('div');el.id='fl_scan';el.className='fl-scan';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');document.body.appendChild(el)}
 document.body.classList.add('fl-scan-on');scPaint();scCamera().then(()=>{if(SC.view==='capture')scPaint()})}
/* The scanner's own small dialogs (page menu, discard) open inside the scanner, so a dialog underneath is never touched */
const scSheetX=()=>{const el=scEl();if(!el)return false;const sh=el.querySelectorAll('.fl-sheet,.fl-sheet-scrim');sh.forEach(x=>x.remove());return sh.length>0};
function scSheet(title,body,foot){const el=scEl();if(!el)return;scSheetX();
 el.insertAdjacentHTML('beforeend',`<div class="fl-sheet-scrim" data-act="fl_s_sheetx"></div><div class="fl-sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="dlg-head"><button class="icon-btn st" data-act="fl_s_sheetx" aria-label="${t('close')}">${ms('close')}</button><h2 class="t-title-l">${esc(title)}</h2></div><div class="dlg-body">${body}</div>${foot?`<div class="dlg-foot">${foot}</div>`:''}</div>`);
 setTimeout(()=>{const sh=el.querySelector('.fl-sheet');if(!sh||sh.contains(document.activeElement))return;const f=sh.querySelector('[data-autofocus]')||sh.querySelector('.dlg-head button');f&&f.focus()},30)}
function scClose(cancelled=true){scStop();const cb=cancelled&&SC.on&&SC.opt.onCancel;SC.on=false;SC.pages=[];const el=scEl();if(el)el.remove();document.body.classList.remove('fl-scan-on');if(cb)safe(cb)}
const scBar=(title,right='')=>`<div class="fl-sbar"><button class="icon-btn st" data-act="fl_s_close" aria-label="${t('close')}">${ms('close')}</button><div class="t-title-l grow">${esc(title)}</div>${right}</div>`;
/* Full repaint of the scanner, used only when the structure changes (view, pages added, removed or moved). It keeps the
   focused field and its caret, so typing in the document name is never interrupted. Background updates
   (thumbnails, the filter chips, the Save progress) use scPatch(), which does not touch the name field. */
function scPaint(){const el=scEl();if(!el||!SC.on)return;const a=document.activeElement,fid=a&&el.contains(a)&&a.id?a.id:null,sel=fid&&'selectionStart' in a?[a.selectionStart,a.selectionEnd]:null;
 scPaint0(el);if(fid){const b=document.getElementById(fid);if(b){b.focus();if(sel&&b.setSelectionRange)try{b.setSelectionRange(sel[0],sel[1])}catch(e){}}}}
function scPatch(){const el=scEl();if(!el||!SC.on||SC.view!=='pages')return;const f=SC.filter,n=SC.pages.length;
 el.querySelectorAll('[data-act="fl_s_filter"]').forEach(b=>{const on=b.dataset.v===f;b.classList.toggle('on',on);b.setAttribute('aria-checked',on);b.innerHTML=(on?ms('check'):'')+esc(t('sc_f_'+b.dataset.v))});
 SC.pages.forEach(p=>{const th=el.querySelector(`[data-thumb="${p.id}"]`);if(!th)return;const img=th.querySelector('img');if(p.thumb){if(img){if(img.getAttribute('src')!==p.thumb)img.src=p.thumb}else{const sp=th.querySelector('.spinner');if(sp)sp.remove();const i=document.createElement('img');i.src=p.thumb;i.alt='';th.prepend(i)}}});
 const sv=el.querySelector('[data-act="fl_s_save"]');if(sv){sv.disabled=!!SC.busy||!n;sv.textContent=SC.busy||t('sc_save')}}
function scPaint0(el){const n=SC.pages.length;
 if(SC.view==='capture'){
  el.innerHTML=scBar(t('sc_title'))+`<div class="fl-cam">${SC.stream?`<video id="fl_video" autoplay playsinline muted></video>`:`<div class="fl-nocam">${ms('no_photography','state-ic')}<div class="t-body-l">${SC.camErr?t('sc_noCam'):t('loading')}</div></div>`}</div>
   <div class="fl-cbar"><label class="btn tonal has-icon st fl-lbl">${ms('photo_library')}<span>${t('sc_pick')}</span><input type="file" accept="image/*" multiple hidden data-sc-in="pick"></label>
   ${SC.stream?`<button class="fl-shutter st" data-act="fl_s_shoot" aria-label="${t('sc_shutter')}"></button>`:`<label class="btn filled has-icon st fl-lbl">${ms('photo_camera')}<span>${t('sc_camera')}</span><input type="file" accept="image/*" capture="environment" hidden data-sc-in="cam"></label>`}
   <button class="btn ${n?'filled':'text'} st" data-act="fl_s_review" ${n?'':'disabled'}>${n?t('sc_doneN',{n}):t('sc_done')}</button></div>`;
  const v=document.getElementById('fl_video');if(v&&SC.stream){v.srcObject=SC.stream;v.play().catch(()=>{})}return}
 scStop();
 if(SC.view==='crop'){const p=SC.pages[SC.cur];if(!p){SC.view='pages';return scPaint()}
  el.innerHTML=scBar(t('sc_crop'))+`<div class="t-body-m fl-hint">${t('sc_cropSub')}</div><div class="fl-stagew"><div class="fl-stage" id="fl_stage"><canvas id="fl_cropc"></canvas><svg class="fl-poly" id="fl_poly"><polygon></polygon></svg>${[0,1,2,3].map(k=>`<button class="fl-h st" data-h="${k}" aria-label="${t('sc_corner',{n:k+1})}"></button>`).join('')}</div></div>
   <div class="fl-cbar fl-wrap"><button class="btn text has-icon st" data-act="fl_s_whole">${ms('fit_screen')}${t('sc_whole')}</button>
   <span class="grow"></span>${SC.opt.fromReview?'':`<button class="btn text st" data-act="fl_s_retake">${t('sc_retake')}</button><button class="btn tonal st" data-act="fl_s_keep">${t('sc_keep')}</button>`}<button class="btn filled st" data-act="fl_s_cropok">${t('sc_done')}</button></div>`;
  scCropSetup(p);return}
 const f=SC.filter;
 el.innerHTML=scBar(t('sc_pagesT'),`<button class="btn filled st" data-act="fl_s_save" ${SC.busy||!n?'disabled':''}>${SC.busy?esc(SC.busy):t('sc_save')}</button>`)+`<div class="fl-review">
  <label class="tf"><input id="fl_s_name" value="${esc(SC.name)}" maxlength="180"><span class="lbl">${t('sc_name')}</span></label>
  <div class="fl-filt"><span class="t-label-l muted">${t('sc_filter')}</span><div class="chips" role="radiogroup" aria-label="${t('sc_filter')}">${['color','gray','bw'].map(k=>`<button class="chip st ${f===k?'on':''}" role="radio" aria-checked="${f===k}" data-act="fl_s_filter" data-v="${k}">${f===k?ms('check'):''}${t('sc_f_'+k)}</button>`).join('')}</div></div>
  <div class="fl-pgrid">${SC.pages.map((p,k)=>`<button class="fl-pg st" data-act="fl_s_page" data-i="${k}" aria-label="${esc(t('sc_pageN',{n:k+1}))}"><span class="fl-thumb" data-thumb="${p.id}">${p.thumb?`<img src="${p.thumb}" alt="">`:'<span class="spinner"></span>'}<span class="fl-pn num">${k+1}</span></span><span class="fl-pl t-label-l">${ms('tune','sm')}${t('sc_edit')}</span></button>`).join('')}
   <button class="fl-pg fl-add st" data-act="fl_s_add" ${n>=FL_MAX_PAGES?'disabled':''}>${ms('add_a_photo')}<span class="t-label-l">${t('sc_add')}</span></button></div></div>`}
let scImg=null;
async function scCropSetup(p){const stage=document.getElementById('fl_stage');if(!stage)return;scImg=await decode(p.blob);const c=document.getElementById('fl_cropc');if(!c)return;
 const box=stage.parentElement.getBoundingClientRect();const k=Math.min((box.width-32)/p.w,(box.height-32)/p.h,1);const W=Math.round(p.w*k),H=Math.round(p.h*k);
 c.width=W;c.height=H;stage.style.width=W+'px';stage.style.height=H+'px';c.getContext('2d').drawImage(scImg,0,0,W,H);SC.drag={k,p};
 const draw=()=>{const pts=p.quad.map(([x,y])=>[x*k,y*k]);const poly=stage.querySelector('polygon');poly.setAttribute('points',pts.map(q=>q.join(',')).join(' '));
  stage.querySelectorAll('.fl-h').forEach(h=>{const q=pts[+h.dataset.h];h.style.left=q[0]+'px';h.style.top=q[1]+'px'})};draw();
 const move=(i,cx,cy)=>{const r=c.getBoundingClientRect();p.quad[i]=[Math.max(0,Math.min(p.w,(cx-r.left)/k)),Math.max(0,Math.min(p.h,(cy-r.top)/k))];draw()};
 stage.querySelectorAll('.fl-h').forEach(h=>{const i=+h.dataset.h;
  h.addEventListener('pointerdown',e=>{e.preventDefault();h.setPointerCapture(e.pointerId);h.classList.add('drag')});
  h.addEventListener('pointermove',e=>{if(h.hasPointerCapture(e.pointerId))move(i,e.clientX,e.clientY)});
  h.addEventListener('pointerup',e=>{h.classList.remove('drag');try{h.releasePointerCapture(e.pointerId)}catch(x){}});
  h.addEventListener('keydown',e=>{const st=Math.max(p.w,p.h)/100;const d={ArrowLeft:[-st,0],ArrowRight:[st,0],ArrowUp:[0,-st],ArrowDown:[0,st]}[e.key];if(!d)return;e.preventDefault();const q=p.quad[i];p.quad[i]=[Math.max(0,Math.min(p.w,q[0]+d[0])),Math.max(0,Math.min(p.h,q[1]+d[1]))];draw()})})}
async function scAddImages(files){for(const f of files){if(SC.pages.length>=FL_MAX_PAGES){snack(t('sc_max',{n:FL_MAX_PAGES}),'error');break}try{const img=await decode(f);SC.pages.push(await addSource(img))}catch(e){snack(t('genericErr'),'error')}}}

const SC_A={
 fl_s_sheetx:()=>scSheetX(),
 fl_s_close:()=>{if(SC.pages.length&&SC.view!=='crop'){scSheet(t('sc_discard'),`<p class="t-body-m">${t('sc_discardSub')}</p>`,`<button class="btn text st" data-act="fl_s_sheetx">${t('cancel')}</button><button class="btn filled st" data-act="fl_s_discard" data-autofocus>${t('sc_discardBtn')}</button>`);return}
  if(SC.view==='crop'&&SC.pages.length){SC.view=SC.opt.fromReview?'pages':'capture';SC.opt.fromReview=false;if(SC.view==='capture')scCamera().then(()=>{if(SC.view==='capture')scPaint()});scPaint();return}scClose()},
 fl_s_discard:()=>{scSheetX();scClose()},
 fl_s_shoot:async(d,el)=>{const v=document.getElementById('fl_video');if(!v||!v.videoWidth)return;if(SC.pages.length>=FL_MAX_PAGES){snack(t('sc_max',{n:FL_MAX_PAGES}),'error');return}el.disabled=true;
  const c=document.createElement('canvas');c.width=v.videoWidth;c.height=v.videoHeight;c.getContext('2d').drawImage(v,0,0);SC.pages.push(await addSource(c));SC.cur=SC.pages.length-1;SC.view='crop';SC.opt.fromReview=false;scPaint()},
 fl_s_review:()=>{SC.view='pages';scPaint()},
 fl_s_retake:()=>{SC.pages.splice(SC.cur,1);SC.view='capture';scPaint();scCamera().then(()=>{if(SC.view==='capture')scPaint()})},
 fl_s_keep:async()=>{await scThumb(SC.pages[SC.cur]);SC.view='capture';scPaint();scCamera().then(()=>{if(SC.view==='capture')scPaint()})},
 fl_s_cropok:async()=>{await scThumb(SC.pages[SC.cur]);SC.view='pages';SC.opt.fromReview=false;scPaint()},
 fl_s_page:d=>{const k=+d.i,n=SC.pages.length;const it=(act,ic,lbl,dis)=>`<button class="li st" data-act="${act}" data-i="${k}" ${dis?'disabled':''}><span class="lead sq lo">${ms(ic,ic.startsWith('arrow')?'flip':'')}</span><span class="grow t-body-l">${lbl}</span></button>`;
  scSheet(t('sc_pageN',{n:k+1}),`<div class="list">${it('fl_s_rot','rotate_left',t('sc_rotL'))}${it('fl_s_rotr','rotate_right',t('sc_rotR'))}${it('fl_s_edit','crop',t('sc_crop'))}${it('fl_s_up','arrow_back',t('sc_earlier'),!k)}${it('fl_s_down','arrow_forward',t('sc_later'),k>=n-1)}${it('fl_s_del','delete',t('sc_del'))}</div>`)},
 fl_s_rot:async d=>{scSheetX();const p=SC.pages[+d.i];p.rot=(p.rot+270)%360;await scThumb(p);scPaint()},
 fl_s_rotr:async d=>{scSheetX();const p=SC.pages[+d.i];p.rot=(p.rot+90)%360;await scThumb(p);scPaint()},
 fl_s_up:d=>{scSheetX();const i=+d.i;if(i<1)return;[SC.pages[i-1],SC.pages[i]]=[SC.pages[i],SC.pages[i-1]];scPaint()},
 fl_s_down:d=>{scSheetX();const i=+d.i;if(i>=SC.pages.length-1)return;[SC.pages[i+1],SC.pages[i]]=[SC.pages[i],SC.pages[i+1]];scPaint()},
 fl_s_whole:()=>{const p=SC.pages[SC.cur];p.quad=[[0,0],[p.w,0],[p.w,p.h],[0,p.h]];scPaint()},
 fl_s_filter:async d=>{SC.filter=d.v;scPatch();const f=d.v;for(const p of SC.pages){if(SC.filter!==f)return;await scThumb(p);scPatch()}},
 fl_s_edit:d=>{scSheetX();SC.cur=+d.i;SC.view='crop';SC.opt.fromReview=true;scPaint()},
 fl_s_del:d=>{scSheetX();SC.pages.splice(+d.i,1);scPaint()},
 fl_s_add:()=>{SC.view='capture';scPaint();scCamera().then(()=>{if(SC.view==='capture')scPaint()})},
 fl_s_save:async(d,el)=>{const n=SC.pages.length;if(!n){snack(t('sc_none'),'error');return}const nm=(($('#fl_s_name')||{}).value||'').trim()||SC.name;SC.name=nm;
  SC.busy=t('sc_making');scPatch();
  try{const blob=await buildPdf(SC.pages,SC.filter,k=>{SC.busy=t('sc_making')+' '+(k+1)+'/'+n;scPatch()});const name=/\.pdf$/i.test(nm)?nm:nm+'.pdf';const cb=SC.opt.onPdf;scClose(false);if(cb)await cb(blob,name,n)}
  catch(e){SC.busy=false;scPatch();snack(e.message||t('genericErr'),'error')}}
};

/* ---------- actions for the Files card ---------- */
const FL_A={
 fl_up:d=>{const inp=document.getElementById('fl_in_'+d.k);if(inp)inp.click()},
 fl_scan:d=>{const i=+d.k;const sp=FLK[i]&&FLK[i].spec;if(!sp)return;scOpen({onPdf:async(blob,name)=>{const f=new File([blob],name,{type:'application/pdf'});await flUploadMany(i,[f],{source:'scan',name})}})},
 fl_reload:d=>flLoad(+d.k,true),
 fl_open:d=>{const f=flFind(+d.k,d.id);flPreview(d.id,f||{})},
 fl_dl:async(d,el)=>{const f=flFind(+d.k,d.id)||{};el.disabled=true;try{flSave(await flBlob(d.id,'attachment'),f.name)}catch(e){snack(e.message,'error')}finally{el.disabled=false}},
 fl_dlid:async(d,el)=>{el.disabled=true;try{flSave(await flBlob(d.id,'attachment'),d.name)}catch(e){snack(e.message,'error')}finally{el.disabled=false}},
 fl_menu:(d,el)=>flMenu(+d.k,d.id,el),
 fl_ren:d=>{const f=flFind(+d.k,d.id);if(!f)return;openDlg(head(t('fl_rename'))+`<div class="dlg-body"><div class="form" style="padding-top:8px"><label class="tf" id="fl_rn_tf"><input id="fl_rn" value="${esc(f.name)}" maxlength="200" data-autofocus><span class="lbl">${t('fl_name')}</span></label></div></div><div class="dlg-foot"><button class="btn text st" data-act="closeDlg">${t('cancel')}</button><button class="btn filled st" data-act="fl_rensave" data-k="${d.k}" data-id="${esc(d.id)}">${t('save')}</button></div>`)},
 fl_rensave:async(d,el)=>{const i=+d.k,name=$('#fl_rn').value.trim();if(!name){$('#fl_rn_tf').classList.add('err');snack(t('fl_nameErr'),'error');return}
  const r=await mutate('FlRename',{module:FLK[i].spec.module,id:d.id,name},{btn:el,success:t('fl_renamed'),close:'own'});if(r)flLoad(i,true)},
 fl_sens:async d=>{const i=+d.k,f=flFind(i,d.id);if(!f)return;const r=await mutate('FlSetSensitive',{module:FLK[i].spec.module,id:d.id,sensitive:!f.sensitive},{success:t(f.sensitive?'fl_sensOff':'fl_sensOn'),icon:'lock'});if(r)flLoad(i,true)},
 fl_delq:d=>{const f=flFind(+d.k,d.id);if(!f)return;openDlg(head(t('fl_delQ'))+`<div class="dlg-body"><p class="t-body-m">${esc(t('fl_delSub',{n:f.name}))}</p></div><div class="dlg-foot"><button class="btn text st" data-act="closeDlg">${t('cancel')}</button><button class="btn filled st" data-act="fl_del" data-k="${d.k}" data-id="${esc(d.id)}">${t('fl_delete')}</button></div>`)},
 fl_del:async(d,el)=>{const i=+d.k,g=dlgGen();el.disabled=true;try{await fnCall('files','/delete',{method:'POST',body:{orgId:SESSION.org.id,id:d.id}});if(dlgIsOpen()&&dlgGen()===g)closeDlg();snack(t('fl_deleted'),'delete');flLoad(i,true)}catch(e){snack(e.message,'error');el.disabled=false}}
};
for(const k in FL_A){FL_A[k].__core=true;A[k]=FL_A[k]}for(const k in SC_A){SC_A[k].__core=true;A[k]=SC_A[k]}
document.addEventListener('change',e=>{const el=e.target;if(!(el instanceof HTMLInputElement)||el.type!=='file')return;
 if(el.dataset.flkIn!=null){const files=[...el.files];el.value='';if(files.length)flUploadMany(+el.dataset.flkIn,files);return}
 if(el.dataset.scIn){const files=[...el.files];el.value='';if(!files.length)return;const first=SC.pages.length;scAddImages(files).then(()=>{if(SC.pages.length===first)return scPaint();if(files.length===1){SC.cur=SC.pages.length-1;SC.view='crop';SC.opt.fromReview=false}else SC.view='pages';scPaint()})}});
document.addEventListener('input',e=>{if(e.target.id==='fl_s_name')SC.name=e.target.value});
/* Esc closes the scanner (or its own sheet), never a dialog underneath it */
document.addEventListener('keydown',e=>{if(e.key!=='Escape'||!SC.on)return;e.preventDefault();e.stopImmediatePropagation();if(!scSheetX())A.fl_s_close()},true);

/* ---------- public API ---------- */
window.MH.files={
 attach:flAttach,
 list:async spec=>{const v={module:spec.module,entity:spec.entity,entityId:String(spec.entityId)};const [a,b]=await Promise.all([db.q('FlListFiles',v),can(spec.module,'edit')?db.q('FlListSensitive',v):{flFiles:[]}]);return [...b.flFiles,...a.flFiles]},
 upload:(spec,blob,opt)=>flUpload(spec,blob,opt||{}),
 refresh:spec=>{const i=FLK.findIndex(x=>x.key===flKey(spec));if(i>=0)flLoad(i,true)},
 blob:flBlob, preview:flPreview, download:async(id,name)=>flSave(await flBlob(id,'attachment'),name),
 remove:id=>fnCall('files','/delete',{method:'POST',body:{orgId:SESSION.org.id,id}}),
 scan:opt=>scOpen(opt||{}), pdfLib, call:fnCall, limits:{maxBytes:FL_MAX,maxScanPages:FL_MAX_PAGES,accept:FL_ACCEPT},
 _test:{homography,sniffName:flKind}
};

/* ---------- Documents: the organization's own library (optional module "files") ---------- */
register({key:'files',icon:'folder',core:false,defaultOn:false,order:95,
 css:`.fl-card{display:grid;gap:12px;padding:16px;min-width:0}.fl-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}.fl-head h3{margin:0}.fl-acts{display:flex;gap:8px;flex-wrap:wrap}
 .fl-note{display:flex;align-items:center;gap:6px;margin-top:-4px}.fl-list{background:var(--surface-lowest);border:1px solid var(--outline-variant)}.fl-row{min-height:64px;gap:4px;padding-inline:4px 8px}.fl-hit{display:flex;align-items:center;gap:16px;flex:1;min-width:0;border:0;background:none;color:inherit;text-align:start;padding:8px 12px;border-radius:12px;font:inherit}
 .fl-name{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.fl-tag{flex:none}.fl-empty{display:flex;gap:16px;align-items:center;padding:8px 4px}.fl-empty>.ms{font-size:32px}.fl-state{display:grid;justify-items:center;gap:12px;padding:24px 8px;text-align:center}
 .fl-bar{height:4px;border-radius:2px;background:var(--surface-highest);overflow:hidden;margin-top:6px;max-width:none}.fl-bar i{display:block;height:100%;background:var(--primary)}
 .fl-prev{padding-bottom:16px}.fl-img{display:block;max-width:100%;max-height:70vh;margin:0 auto;border-radius:8px}.fl-pdf{width:100%;height:70vh;border:0;border-radius:8px;background:var(--surface-c)}
 @media(max-width:599.98px){.fl-tag{display:none}.fl-row .fl-hit{padding-inline:8px}}
 body.fl-scan-on{overflow:hidden}.fl-sheet-scrim{position:absolute;inset:0;z-index:2;background:rgba(0,0,0,.32)}.fl-sheet{position:absolute;z-index:3;left:50%;top:50%;transform:translate(-50%,-50%);width:min(400px,calc(100% - 32px));max-height:calc(100% - 48px);overflow:auto;border-radius:28px;background:var(--surface-low);color:var(--on-surface);display:flex;flex-direction:column;--dlg-bg:var(--surface-low)}.fl-sheet .dlg-head h2{margin:0;flex:1;padding-inline:8px}.fl-scan{position:fixed;inset:0;z-index:50;display:flex;flex-direction:column;background:var(--surface);color:var(--on-surface);padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}
 .fl-sbar{display:flex;align-items:center;gap:4px;min-height:64px;padding:0 12px 0 4px}.fl-sbar .grow{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding-inline:8px}
 .fl-cam{flex:1;min-height:0;background:#000;display:grid;place-items:center;overflow:hidden}.fl-cam video{width:100%;height:100%;object-fit:contain}.fl-nocam{color:#fff;display:grid;justify-items:center;gap:12px;padding:24px;text-align:center;max-width:420px}
 .fl-cbar{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:12px 16px;min-height:96px}.fl-cbar.fl-wrap{flex-wrap:wrap;min-height:72px}.fl-cbar .grow{flex:1}.fl-lbl{cursor:pointer}
 .fl-shutter{width:72px;height:72px;border-radius:50%;border:4px solid var(--primary);background:var(--surface-lowest);box-shadow:inset 0 0 0 4px var(--surface-lowest),inset 0 0 0 40px var(--primary-container);flex:none}
 .fl-hint{padding:0 16px 8px;color:var(--on-surface-variant)}.fl-stagew{flex:1;min-height:0;display:grid;place-items:center;background:var(--surface-c);overflow:hidden;direction:ltr}.fl-stage{position:relative;touch-action:none}.fl-stage canvas{display:block}
 .fl-poly{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible}.fl-poly polygon{fill:color-mix(in srgb,var(--primary) 14%,transparent);stroke:var(--primary);stroke-width:2}
 .fl-h{position:absolute;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;border:0;background:none;touch-action:none;cursor:grab}.fl-h::after{content:"";position:absolute;inset:12px;border-radius:50%;background:var(--surface-lowest);border:3px solid var(--primary);box-shadow:var(--elev1)}.fl-h.drag::after,.fl-h:focus-visible::after{inset:8px;background:var(--primary-container)}
 .fl-review{flex:1;overflow:auto;padding:8px 16px 24px;display:grid;gap:16px;align-content:start;max-width:960px;width:100%;margin:0 auto}.fl-filt{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
 .fl-pgrid{display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(150px,1fr))}.fl-pg{border:1px solid var(--outline-variant);border-radius:12px;background:var(--surface-low);overflow:hidden;display:flex;flex-direction:column}
 .fl-thumb{position:relative;aspect-ratio:3/4;display:grid;place-items:center;background:var(--surface-c)}.fl-thumb img{max-width:100%;max-height:100%;object-fit:contain}.fl-pn{position:absolute;top:8px;inset-inline-start:8px;min-width:24px;height:24px;border-radius:12px;background:var(--inverse-surface);color:var(--inverse-on-surface);display:grid;place-items:center;font-size:12px;font-weight:700;padding:0 6px}
 .fl-pg{padding:0;font:inherit;color:inherit;text-align:start}.fl-pl{display:flex;align-items:center;gap:6px;padding:10px 12px;color:var(--primary)}.fl-add{align-items:center;justify-content:center;gap:8px;min-height:200px;color:var(--primary);border-style:dashed;font:inherit}
 @media(max-width:599.98px){.fl-pgrid{grid-template-columns:repeat(2,minmax(0,1fr))}.fl-cbar .btn.has-icon span{display:none}.fl-cbar .btn.has-icon{padding:0 12px}}`,
 view(){return pageHead(t('mod_files'))+`<p class="t-body-m muted" style="margin:0 0 16px;max-width:72ch">${t('fl_libSub')}</p>`+flAttach({module:'files',entity:'library',entityId:'org',title:t('fl_libT')})},
 summary(){const f=FLS['files|library|org'];return f&&f.files?String(f.files.length):''},
 search(q){const f=FLS['files|library|org'];if(!f)return[];return f.files.filter(x=>x.name.toLowerCase().includes(q)).slice(0,5).map(x=>({icon:flIcon(x),title:x.name,sub:t('mod_files'),act:'fl_libopen',data:{id:x.id}}))},
 actions:{fl_libopen:d=>{go('files');const f=(FLS['files|library|org']||{files:[]}).files.find(x=>x.id===d.id);flPreview(d.id,f||{})}}
});
