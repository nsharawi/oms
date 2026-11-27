/* ===== Education v2: school management system (SIS) for Al-Huda Academy + weekend school + Hifz + adult classes ===== */
const {register,t,L,P,esc,ms,listItem,openDlg,closeDlg,head,snack,render,go,$,money,tiles,kv,deptHead,dataAttrs,fFull,fDay,fMon,fTime,initials,hash,qr}=MH;
const W={};const w=o=>Object.assign(W,o);
const tt=(k,v)=>t('ed_'+k,v),et=(k,v)=>esc(tt(k,v)),eL=o=>esc(L(o));
const D=(m,d,y=2026)=>new Date(y,m,d);const TODAY=D(10,26);const DAY=864e5;
const loc=()=>MH.lang==='ar'?'ar-u-nu-latn':'en-US';
const fMY=d=>new Intl.DateTimeFormat(loc(),{month:'long',year:'numeric'}).format(d);
const fMD=d=>new Intl.DateTimeFormat(loc(),{month:'short',day:'numeric'}).format(d);
const fWD=d=>new Intl.DateTimeFormat(loc(),{weekday:'short'}).format(d);
const fMDY=d=>new Intl.DateTimeFormat(loc(),{month:'short',day:'numeric',year:'numeric'}).format(d);
const sum=a=>a.reduce((x,y)=>x+y,0);
const avg=a=>a.length?sum(a)/a.length:0;
const pct=(a,b)=>b?Math.round(a/b*100):0;
const r2=n=>Math.round(n*100)/100;
let UIDN=0;const uid=p=>p+(++UIDN).toString(36)+Date.now().toString(36).slice(-3);
const daysBetween=(a,b)=>Math.round((b-a)/DAY);
const addDays=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
const sameDay=(a,b)=>a&&b&&a.getFullYear()===b.getFullYear()&&a.getMonth()===b.getMonth()&&a.getDate()===b.getDate();
const nm=n=>typeof n==='string'?n:(n.en+' '+n.ar);
/* seeded random so the demo is identical on every load */
function rng(seed){let s=seed>>>0;return()=>{s=s+0x6D2B79F5|0;let x=Math.imul(s^s>>>15,1|s);x=x+Math.imul(x^x>>>7,61|x)^x;return((x^x>>>14)>>>0)/4294967296}}
const R=rng(2026);const pick=(a,r=R)=>a[Math.floor(r()*a.length)];const rint=(a,b,r=R)=>a+Math.floor(r()*(b-a+1));

/* ---------- UI builders ---------- */
const hp=o=>o.err?`<span class="help">${esc(o.err)}</span>`:o.help?`<span class="help">${esc(o.help)}</span>`:'';
const tf=(id,lbl,v,o={})=>`<label class="tf ${o.err?'err':''}"><input id="${id}" type="${o.type||'text'}" value="${esc(v??'')}" ${o.a||''}><span class="lbl">${esc(lbl)}</span>${hp(o)}</label>`;
const sel=(id,lbl,opts,v,o={})=>`<label class="tf ${o.err?'err':''}"><select id="${id}">${opts.map(([k,l])=>`<option value="${esc(k)}" ${String(k)===String(v)?'selected':''}>${esc(l)}</option>`).join('')}</select><span class="lbl">${esc(lbl)}</span><span class="trail">${ms('arrow_drop_down')}</span>${hp(o)}</label>`;
const ta=(id,lbl,v,o={})=>`<label class="tf ${o.err?'err':''}"><textarea id="${id}">${esc(v??'')}</textarea><span class="lbl">${esc(lbl)}</span>${hp(o)}</label>`;
const seg=(f,opts,v)=>`<div class="seg ed_seg" data-f="${f}" role="radiogroup">${opts.map(([k,l])=>`<button type="button" class="st ${k===v?'on':''}" data-act="ed_seg" data-v="${k}" role="radio" aria-checked="${k===v}">${esc(l)}</button>`).join('')}</div>`;
const ck=(f,lbl,on,err)=>`<button type="button" class="check-row st ed_ck ${err?'ed_ckerr':''}" data-act="ed_ck" data-f="${f}" role="checkbox" aria-checked="${!!on}"><span class="cb ${on?'on':''}">${on?ms('check'):''}</span><span class="t-body-m">${esc(lbl)}</span></button>`;
const val=id=>{const e=$('#'+id);return e?e.value.trim():''};
const segV=f=>{const e=document.querySelector(`.ed_seg[data-f="${f}"] .on`);return e?e.dataset.v:''};
const ckV=f=>{const e=document.querySelector(`.ed_ck[data-f="${f}"]`);return !!e&&e.getAttribute('aria-checked')==='true'};
const foot=b=>`<div class="dlg-foot">${b}</div>`;
const cancelB=()=>`<button class="btn text st" data-act="closeDlg">${et('cancel')}</button>`;
const av=(n,c='')=>`<span class="avatar ${c}">${esc(initials(n))}</span>`;
const bar=(n,cap,c='')=>`<div class="bar ${c} ${n>=cap&&c.includes('cap')?'bad':''}"><i style="width:${Math.max(0,Math.min(100,cap?n/cap*100:0))}%"></i></div>`;
const tg=(tone,l,ic)=>`<span class="tag ${tone}">${ic?ms(ic):''}${esc(l)}</span>`;
const secH=(title,extra='')=>`<div class="section-h"><h3 class="t-title-m ed_h">${title}</h3>${extra?`<div class="btn-row">${extra}</div>`:''}</div>`;
const btn=(c,act,ic,lbl,data={},dis)=>`<button class="btn ${c} ${ic?'has-icon':''} st" data-act="${act}" ${dataAttrs(data)} ${dis?'disabled':''}>${ic?ms(ic):''}${esc(lbl)}</button>`;
const ibtn=(act,ic,lbl,data={})=>`<button class="icon-btn st" data-act="${act}" ${dataAttrs(data)} aria-label="${esc(lbl)}" title="${esc(lbl)}">${ms(ic)}</button>`;
const empty=k=>`<div class="empty">${et(k)}</div>`;
const chips=(act,opts,v)=>`<div class="chips ed_chips">${opts.map(([k,l])=>`<button class="chip st ${String(v)===String(k)?'on':''}" data-act="${act}" data-v="${esc(k)}">${String(v)===String(k)?ms('check'):''}${esc(l)}</button>`).join('')}</div>`;
const tabsH=(act,opts,v)=>`<div class="tabs ed_tabs" role="tablist">${opts.map(([k,l,n])=>`<button class="tab st ${v===k?'on':''}" role="tab" aria-selected="${v===k}" data-act="${act}" data-v="${k}">${esc(l)}${n?`<span class="count num">${n}</span>`:''}</button>`).join('')}</div>`;
const li=o=>listItem(o);
const row=(lead,title,sub,trail,act,data,extra='')=>{const inner=`${lead}<span class="grow"><div class="t-body-l">${title}</div>${sub?`<div class="t-body-m muted">${sub}</div>`:''}${extra}</span>${trail?`<span class="ed_trail">${trail}</span>`:''}`;return act?`<button class="li st" data-act="${act}" ${dataAttrs(data)}>${inner}</button>`:`<div class="li">${inner}</div>`};
const lead=(ic,tone='lo',sq=1)=>`<span class="lead ${tone} ${sq?'sq':''}">${ms(ic)}</span>`;
const list=a=>a.length?`<div class="list">${a.join('')}</div>`:'';
const card=(h,c='outlined')=>`<div class="card ${c}">${h}</div>`;
const note=(ic,txt,c='')=>`<div class="phone-note ed_note ${c}">${ms(ic)}<span class="t-body-m">${txt}</span></div>`;
/* horizontal bar chart from rows [[label,value,max,tone]] */
const hbars=(rows,fmt=v=>v)=>`<div class="ed_hbars">${rows.map(([l,v,mx,c])=>`<div class="ed_hb"><span class="t-body-m ed_hbl">${esc(l)}</span><span class="ed_hbt"><i class="${c||''}" style="width:${mx?Math.min(100,v/mx*100):0}%"></i></span><b class="num">${esc(fmt(v))}</b></div>`).join('')}</div>`;
const kvs=a=>a.filter(Boolean).map(([i,k,v])=>kv(i,esc(k),v)).join('');
const statTiles=a=>tiles(a.map(([i,v,l])=>[i,esc(v),esc(l)]));
w({cancel:['Cancel','إلغاء'],save:['Save','حفظ'],close:['Close','إغلاق'],edit:['Edit','تعديل'],all:['All','الكل'],done:['Done','تم'],send:['Send','إرسال'],add:['Add','إضافة'],
 none:['None','لا يوجد'],yes:['Yes','نعم'],no:['No','لا'],demo:['(demo)','(تجريبي)'],print:['Print or save as PDF','طباعة أو حفظ PDF'],printed:['Print preview opened (demo)','فُتحت معاينة الطباعة (تجريبي)'],more:['More','المزيد'],view:['View','عرض'],today:['Today','اليوم'],
 noRows:['Nothing here yet','لا يوجد شيء هنا بعد']});
