/* Education module (school management on Firebase SQL Connect). Built from src/modules/education-src by build-edu.py; edit the sources there. */
(function(){
'use strict';
/* ===== Education: school management on real data (Firebase SQL Connect). Academy K-8, weekend school, Hifz and adult classes ===== */
const {register,t,L,P,esc,ms,listItem,openDlg,closeDlg,head,snack,render,go,$,money,tiles,kv,deptHead,dataAttrs,fFull,fDay,fMon,fTime,initials,hash,qr}=MH;
const W={};const w=o=>Object.assign(W,o);
const tt=(k,v)=>t('ed_'+k,v),et=(k,v)=>esc(tt(k,v)),eL=o=>esc(L(o));
const DAY=864e5;const today=()=>{const d=new Date();d.setHours(0,0,0,0);return d};
const pad=n=>String(n).padStart(2,'0');const iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());const pd=s=>s?new Date(String(s).slice(0,10)+'T12:00:00'):null;const cents=n=>Math.round(n*100);const usd=c=>money((c||0)/100);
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


/* ---------- reference lists (configuration, not sample data) ---------- */
const st=MH.state.education={area:'dash',stack:[],ui:{}};
MH.onOrgChange(()=>{st.area='dash';st.stack=[];st.ui={}});
const ORD=['\u0627\u0644\u0631\u0648\u0636\u0629','\u0627\u0644\u0635\u0641 \u0627\u0644\u0623\u0648\u0644','\u0627\u0644\u0635\u0641 \u0627\u0644\u062b\u0627\u0646\u064a','\u0627\u0644\u0635\u0641 \u0627\u0644\u062b\u0627\u0644\u062b','\u0627\u0644\u0635\u0641 \u0627\u0644\u0631\u0627\u0628\u0639','\u0627\u0644\u0635\u0641 \u0627\u0644\u062e\u0627\u0645\u0633','\u0627\u0644\u0635\u0641 \u0627\u0644\u0633\u0627\u062f\u0633','\u0627\u0644\u0635\u0641 \u0627\u0644\u0633\u0627\u0628\u0639','\u0627\u0644\u0635\u0641 \u0627\u0644\u062b\u0627\u0645\u0646'];
const GR=[0,1,2,3,4,5,6,7,8];
const gName=g=>g==null?'':L(g===0?P('Kindergarten',ORD[0]):P('Grade '+g,ORD[g]||'\u0627\u0644\u0635\u0641 '+g));
const gShort=g=>g===0?(MH.lang==='ar'?'\u0631\u0648\u0636\u0629':'K'):String(g);
const COURSES=[['QUR','Quran','\u0627\u0644\u0642\u0631\u0622\u0646 \u0627\u0644\u0643\u0631\u064a\u0645','menu_book',1],['ARB','Arabic','\u0627\u0644\u0644\u063a\u0629 \u0627\u0644\u0639\u0631\u0628\u064a\u0629','translate',1],['ISL','Islamic Studies','\u0627\u0644\u062a\u0631\u0628\u064a\u0629 \u0627\u0644\u0625\u0633\u0644\u0627\u0645\u064a\u0629','mosque',1],['ELA','English Language Arts','\u0627\u0644\u0644\u063a\u0629 \u0627\u0644\u0625\u0646\u062c\u0644\u064a\u0632\u064a\u0629','auto_stories'],
 ['MTH','Math','\u0627\u0644\u0631\u064a\u0627\u0636\u064a\u0627\u062a','calculate'],['SCI','Science','\u0627\u0644\u0639\u0644\u0648\u0645','science'],['SST','Social Studies','\u0627\u0644\u062f\u0631\u0627\u0633\u0627\u062a \u0627\u0644\u0627\u062c\u062a\u0645\u0627\u0639\u064a\u0629','public'],['PEA','PE and Art','\u0627\u0644\u062a\u0631\u0628\u064a\u0629 \u0627\u0644\u0628\u062f\u0646\u064a\u0629 \u0648\u0627\u0644\u0641\u0646\u064a\u0629','sports_soccer'],['OTH','Other','\u0623\u062e\u0631\u0649','category']].map(([id,en,ar,icon,isl])=>({id,name:P(en,ar),icon,isl:!!isl}));
const course=id=>COURSES.find(c=>c.id===id)||COURSES[COURSES.length-1];
const PKINDS=['academy','weekend','hifz','adult','other'];
const PKICON={academy:'school',weekend:'wb_sunny',hifz:'auto_stories',adult:'local_library',other:'category'};
const BELL=[['p1','8:00','8:40'],['p2','8:45','9:25'],['p3','9:30','10:10'],['rec','10:10','10:25'],['p4','10:25','11:05'],['p5','11:10','11:50'],['lun','11:50','12:20'],['dh','12:20','12:40'],['p6','12:45','1:25'],['p7','1:30','2:10'],['p8','2:15','2:55'],['dis','3:00','']];
const PER=[1,2,3,4,5,6,7,8];
const ACODES=['P','T','E','U'];const ATONE={P:'ok',T:'warn',E:'info',U:'bad'};
const CATN={rec:P('Recitation','\u0627\u0644\u062a\u0644\u0627\u0648\u0629'),mem:P('Memorization','\u0627\u0644\u062d\u0641\u0638'),par:P('Participation','\u0627\u0644\u0645\u0634\u0627\u0631\u0643\u0629'),prj:P('Projects','\u0627\u0644\u0645\u0634\u0627\u0631\u064a\u0639'),hw:P('Homework','\u0627\u0644\u0648\u0627\u062c\u0628\u0627\u062a'),cw:P('Classwork','\u0627\u0644\u0623\u0639\u0645\u0627\u0644 \u0627\u0644\u0635\u0641\u064a\u0629'),qz:P('Quizzes','\u0627\u0644\u0627\u062e\u062a\u0628\u0627\u0631\u0627\u062a \u0627\u0644\u0642\u0635\u064a\u0631\u0629'),ts:P('Tests','\u0627\u0644\u0627\u062e\u062a\u0628\u0627\u0631\u0627\u062a')};
const DEFW={QUR:{rec:40,mem:40,par:20},PEA:{par:70,prj:30},ISL:{hw:20,cw:30,qz:20,ts:30},ARB:{hw:20,cw:30,qz:20,ts:30},def:{hw:20,cw:20,qz:25,ts:35}};
const weightsOf=s=>{const w0=s&&s.weights&&typeof s.weights==='object'?s.weights:null;return w0&&Object.keys(w0).length?w0:(DEFW[s&&s.subject]||DEFW.def)};
const LETTERS=[[93,'A'],[90,'A-'],[87,'B+'],[83,'B'],[80,'B-'],[77,'C+'],[73,'C'],[70,'C-'],[67,'D+'],[60,'D'],[0,'F']];
const letter=p=>p==null?'\u2014':LETTERS.find(([m])=>p>=m)[1];
const SBG=[[90,4],[75,3],[60,2],[0,1]];const sbgOf=p=>p==null?'\u2014':SBG.find(([m])=>p>=m)[1];
const SBGN={4:P('Exceeds standard','\u064a\u062a\u062c\u0627\u0648\u0632 \u0627\u0644\u0645\u0639\u064a\u0627\u0631'),3:P('Meets standard','\u064a\u062d\u0642\u0642 \u0627\u0644\u0645\u0639\u064a\u0627\u0631'),2:P('Approaching standard','\u064a\u0642\u062a\u0631\u0628 \u0645\u0646 \u0627\u0644\u0645\u0639\u064a\u0627\u0631'),1:P('Beginning','\u0641\u064a \u0627\u0644\u0628\u062f\u0627\u064a\u0629')};
const IMMS=[['dtap',5,P('DTaP / Tdap / Td','\u0627\u0644\u062e\u0646\u0627\u0642 \u0648\u0627\u0644\u0643\u0632\u0627\u0632 \u0648\u0627\u0644\u0633\u0639\u0627\u0644 \u0627\u0644\u062f\u064a\u0643\u064a')],['polio',4,P('Polio','\u0634\u0644\u0644 \u0627\u0644\u0623\u0637\u0641\u0627\u0644')],['hepb',3,P('Hepatitis B','\u0627\u0644\u062a\u0647\u0627\u0628 \u0627\u0644\u0643\u0628\u062f B')],['mmr',2,P('MMR (measles, mumps, rubella)','\u0627\u0644\u062d\u0635\u0628\u0629 \u0648\u0627\u0644\u0646\u0643\u0627\u0641 \u0648\u0627\u0644\u062d\u0635\u0628\u0629 \u0627\u0644\u0623\u0644\u0645\u0627\u0646\u064a\u0629')],['var',2,P('Varicella (chickenpox)','\u0627\u0644\u062d\u0645\u0627\u0642 (\u062c\u062f\u0631\u064a \u0627\u0644\u0645\u0627\u0621)')],['tdap',1,P('Tdap booster (7th grade)','\u062c\u0631\u0639\u0629 Tdap \u0627\u0644\u0645\u0639\u0632\u0632\u0629 (\u0627\u0644\u0635\u0641 \u0627\u0644\u0633\u0627\u0628\u0639)')]];
const BCAT={dis:P('Disruption','\u0625\u062e\u0644\u0627\u0644 \u0628\u0627\u0644\u0646\u0638\u0627\u0645'),res:P('Disrespect','\u0639\u062f\u0645 \u0627\u0644\u0627\u062d\u062a\u0631\u0627\u0645'),uni:P('Uniform','\u0627\u0644\u0632\u064a \u0627\u0644\u0645\u062f\u0631\u0633\u064a'),tec:P('Device misuse','\u0633\u0648\u0621 \u0627\u0633\u062a\u062e\u062f\u0627\u0645 \u0627\u0644\u0623\u062c\u0647\u0632\u0629'),bul:P('Bullying','\u0627\u0644\u062a\u0646\u0645\u0631'),fig:P('Physical aggression','\u0639\u062f\u0648\u0627\u0646 \u062c\u0633\u062f\u064a'),tar:P('Repeated tardiness','\u0627\u0644\u062a\u0623\u062e\u0631 \u0627\u0644\u0645\u062a\u0643\u0631\u0631')};
const BACT={war:P('Verbal warning','\u062a\u0646\u0628\u064a\u0647 \u0634\u0641\u0647\u064a'),con:P('Parent conference','\u0627\u062c\u062a\u0645\u0627\u0639 \u0645\u0639 \u0648\u0644\u064a \u0627\u0644\u0623\u0645\u0631'),det:P('Lunch detention','\u062d\u062c\u0632 \u0648\u0642\u062a \u0627\u0644\u063a\u062f\u0627\u0621'),ref:P('Counselor referral','\u0625\u062d\u0627\u0644\u0629 \u0625\u0644\u0649 \u0627\u0644\u0645\u0631\u0634\u062f'),sus:P('One-day suspension','\u0625\u064a\u0642\u0627\u0641 \u0644\u064a\u0648\u0645 \u0648\u0627\u062d\u062f')};
const BLOC={cls:P('Classroom','\u0627\u0644\u0641\u0635\u0644'),yrd:P('Playground','\u0627\u0644\u0645\u0644\u0639\u0628'),lun:P('Lunch area','\u0645\u0646\u0637\u0642\u0629 \u0627\u0644\u063a\u062f\u0627\u0621'),mus:P('Musalla','\u0627\u0644\u0645\u0635\u0644\u0649'),hal:P('Hallway','\u0627\u0644\u0645\u0645\u0631'),bus:P('Carpool line','\u0637\u0627\u0628\u0648\u0631 \u0627\u0644\u0633\u064a\u0627\u0631\u0627\u062a')};
const MCAT={adb:P('Excellent adab','\u0623\u062f\u0628 \u0631\u0641\u064a\u0639'),hlp:P('Helping others','\u0645\u0633\u0627\u0639\u062f\u0629 \u0627\u0644\u0622\u062e\u0631\u064a\u0646'),eff:P('Outstanding effort','\u062c\u0647\u062f \u0645\u062a\u0645\u064a\u0632'),lead:P('Leadership','\u0627\u0644\u0642\u064a\u0627\u062f\u0629'),qur:P('Quran excellence','\u0627\u0644\u062a\u0645\u064a\u0632 \u0641\u064a \u0627\u0644\u0642\u0631\u0622\u0646'),cln:P('Keeping the masjid clean','\u0627\u0644\u0645\u062d\u0627\u0641\u0638\u0629 \u0639\u0644\u0649 \u0646\u0638\u0627\u0641\u0629 \u0627\u0644\u0645\u0633\u062c\u062f')};
const QUAL={ex:P('Excellent','\u0645\u0645\u062a\u0627\u0632'),gd:P('Good','\u062c\u064a\u062f'),nw:P('Needs review','\u064a\u062d\u062a\u0627\u062c \u0645\u0631\u0627\u062c\u0639\u0629')};
const MILES=[[1,P('First juz completed','\u0625\u062a\u0645\u0627\u0645 \u0623\u0648\u0644 \u062c\u0632\u0621')],[3,P('Three juz','\u062b\u0644\u0627\u062b\u0629 \u0623\u062c\u0632\u0627\u0621')],[5,P('Five juz','\u062e\u0645\u0633\u0629 \u0623\u062c\u0632\u0627\u0621')],[10,P('Ten juz (one third)','\u0639\u0634\u0631\u0629 \u0623\u062c\u0632\u0627\u0621 (\u0627\u0644\u062b\u0644\u062b)')],[15,P('Fifteen juz (half)','\u062e\u0645\u0633\u0629 \u0639\u0634\u0631 \u062c\u0632\u0621\u064b\u0627 (\u0627\u0644\u0646\u0635\u0641)')],[20,P('Twenty juz','\u0639\u0634\u0631\u0648\u0646 \u062c\u0632\u0621\u064b\u0627')],[30,P('Khatm: whole Quran memorized','\u0627\u0644\u062e\u062a\u0645\u0629: \u062d\u0641\u0638 \u0627\u0644\u0642\u0631\u0622\u0646 \u0643\u0627\u0645\u0644\u064b\u0627')]];
const PLANS=['annual','p10','p12','none'];
const DEF_SET={tuitionK5Cents:780000,tuition68Cents:840000,sibling2Pct:10,sibling3Pct:15,chronicPct:10};
const schoolYearOf=d=>{const y=d.getFullYear(),m=d.getMonth();const a=m>=6?y:y-1;return a+'-'+String(a+1).slice(2)};
const nextYear=()=>{const a=+schoolYearOf(today()).slice(0,4)+1;return a+'-'+String(a+1).slice(2)};
/* ---------- data access: every read goes through a loader, every write through MH.mutate ---------- */
const canE=()=>MH.can('education','edit'),canM=()=>MH.can('education','manage');
const attFrom=()=>iso(addDays(today(),-180));
const QY={base:()=>MH.db.q('EdBase',{}),adm:()=>MH.db.q('EdAdmissions',{}),att:()=>MH.db.q('EdAttendance',{from:attFrom(),to:iso(addDays(today(),60))}),gr:()=>MH.db.q('EdGrades',{}),hz:()=>MH.db.q('EdHifz',{}),
 bill:()=>MH.db.q('EdBilling',{}),com:()=>MH.db.q('EdComms',{}),rec:()=>MH.db.q('EdRecords',{}),sens:()=>MH.db.q('EdSensitive',{})};
/* After a write, reload the reads already in use but keep showing their current data until the new data arrives.
   Throwing the cache away instead blanks the whole page with a spinner and makes buttons disappear under the user's finger. */
const USED=new Set();const LD={};
Object.keys(QY).forEach(k=>LD[k]=o=>{if(k==='sens'&&!canE())return null;USED.add(k);return MH.loader('education.'+k,QY[k],o)});
MH.onOrgChange(()=>USED.clear());
/* the core MH.refresh does exactly this now (keeps data on screen, re-renders when the new data is in); keys narrow it to some reads */
function refresh(keys){if(!keys)return MH.refresh('education.');return Promise.all(keys.filter(k=>USED.has(k)).map(k=>MH.refresh('education.'+k)))}
/* returns a loading / error view while any of the named reads is not ready, otherwise '' */
function need(...ks){for(const k of ks){const l=LD[k]();if(!l)continue;if(l.status==='error'&&!l.data)return MH.errorView(l.error,'ed_retry');if(!l.data)return MH.loadingView()}return ''}
const ready=k=>{const l=LD[k]();return l&&l.data?l.data:null};
const MEMO={};const memo=(k,src,fn)=>{if(!src)return null;const m=MEMO[k];if(m&&m.src===src)return m.v;const v=fn(src);MEMO[k]={src,v};return v};
/* indexes over the base data */
function X(){return memo('x',ready('base'),b=>{
 const by=a=>Object.fromEntries(a.map(x=>[x.id,x]));
 const families=b.edFamilies.map(f=>({...f}));const F=by(families);
 const guardians=b.edGuardians.map(g=>({...g,fam:g.family.id}));
 const students=b.edStudents.map(s=>({...s,fam:s.family.id,name:s.firstName+' '+s.lastName}));const S=by(students);
 const programs=b.edPrograms;const PR=by(programs);
 const staff=b.edStaffMembers;const SF=by(staff);
 const sections=b.edSections.map(s=>({...s,prog:s.program.id,tch:s.teacher?s.teacher.id:null}));const SE=by(sections);
 const links=b.edSectionStudents.map(x=>({sec:x.section.id,stu:x.student.id}));
 families.forEach(f=>{f.g=guardians.filter(g=>g.fam===f.id);f.kids=students.filter(s=>s.fam===f.id)});
 return {set:{...DEF_SET,...(b.edSettings[0]||{})},terms:b.edTerms,programs,PR,staff,SF,sections,SE,links,families,F,guardians,students,S}})}
const stu=id=>(X()||{S:{}}).S[id];const fam=id=>(X()||{F:{}}).F[id];const sec=id=>(X()||{SE:{}}).SE[id];const prog=id=>(X()||{PR:{}}).PR[id];const staffBy=id=>id?(X()||{SF:{}}).SF[id]:null;
const isAcad=s=>s&&s.prog&&prog(s.prog)&&prog(s.prog).kind==='academy'&&s.gradeLevel!=null;
const active=()=>X().students.filter(s=>s.status==='active');
const acad=()=>active().filter(s=>s.gradeLevel!=null);
const inGrade=g=>acad().filter(s=>s.gradeLevel===g);
const grades=()=>GR.filter(g=>inGrade(g).length||X().sections.some(s=>s.gradeLevel===g));
const roster=id=>{const s=sec(id);if(!s)return[];if(isAcad(s))return inGrade(s.gradeLevel);const ids=new Set(X().links.filter(l=>l.sec===id).map(l=>l.stu));return active().filter(x=>ids.has(x.id))};
const stuSecs=sid=>X().links.filter(l=>l.stu===sid).map(l=>sec(l.sec)).filter(Boolean);
const stuProgs=s=>{const ps=new Set(stuSecs(s.id).map(x=>x.prog));if(s.gradeLevel!=null)X().programs.filter(p=>p.kind==='academy').forEach(p=>ps.add(p.id));return[...ps].map(prog).filter(Boolean)};
const stuLine=s=>[s.gradeLevel!=null?gName(s.gradeLevel):'',...stuSecs(s.id).map(x=>x.name)].filter(Boolean).join(' \u00b7 ')||tt('noClass');
const famName=f=>f?tt('famOf',{n:f.name}):'';
const hzSections=()=>X().sections.filter(s=>prog(s.prog)&&prog(s.prog).kind==='hifz');
const hzStu=()=>{const ids=new Set(X().links.filter(l=>hzSections().some(s=>s.id===l.sec)).map(l=>l.stu));return active().filter(s=>ids.has(s.id))};
/* attendance index: by student \u2192 {day \u2192 code} for the daily register; by section \u2192 {day \u2192 {student \u2192 code}} */
function AX(){return memo('att',ready('att'),a=>{const day={},ses={};a.edAttendanceRows.forEach(r=>{const sid=r.student.id;if(r.scope==='day')(day[sid]=day[sid]||{})[r.day]=r.code;else{((ses[r.scope]=ses[r.scope]||{})[r.day]=ses[r.scope][r.day]||{})[sid]=r.code}});
 const days=[...new Set(a.edAttendanceRows.filter(r=>r.scope==='day').map(r=>r.day))].sort();return{day,ses,days}})}
const attCount=sid=>{const A=AX();const c={P:0,T:0,E:0,U:0,n:0};if(!A)return c;const m=A.day[sid]||{};for(const d in m){c[m[d]]++;c.n++}return c};
const absRate=sid=>{const c=attCount(sid);return c.n?(c.E+c.U)/c.n*100:0};
const chronicList=()=>AX()?acad().filter(s=>attCount(s.id).n>=5&&absRate(s.id)>=X().set.chronicPct):[];
/* gradebook index */
function GX(){return memo('gr',ready('gr'),g=>{const asg=g.edAssignments.map(a=>({...a,sec:a.section.id,due:pd(a.dueOn)}));const sc={};g.edScores.forEach(x=>{(sc[x.assignment.id]=sc[x.assignment.id]||{})[x.student.id]=x});return{asg,sc}})}
const termOf=d=>X().terms.find(x=>d>=pd(x.startsOn)&&d<=pd(x.endsOn));
const curTerm=()=>termOf(today())||X().terms.filter(x=>pd(x.endsOn)<today()).pop()||X().terms[0]||null;
const asgIn=(secId,term)=>GX().asg.filter(a=>a.sec===secId&&(!term||(a.due>=pd(term.startsOn)&&a.due<=pd(term.endsOn))));
function grade(secId,sid,term){const s=sec(secId);const W_=weightsOf(s);let tw=0,tot=0;const A=asgIn(secId,term).filter(a=>a.due<=today());
 Object.keys(W_).forEach(c=>{let e=0,p=0;A.filter(a=>a.category===c).forEach(a=>{const x=(GX().sc[a.id]||{})[sid];if(!x||x.flag==='exempt'||x.score==null)return;e+=x.score;p+=a.points});if(p){tw+=W_[c];tot+=W_[c]*e/p}});return tw?tot/tw*100:null}
const mark=(secId,sid,term)=>{const s=sec(secId);const p=grade(secId,sid,term);return s&&s.gradeLevel!=null&&s.gradeLevel<=2?String(sbgOf(p)):letter(p)};
/* billing index */
function BX(){return memo('bill',ready('bill'),b=>{const inv=b.edInvoices.filter(i=>i.status!=='void').map(i=>({...i,fam:i.family.id,net:i.amountCents-i.discountCents-i.aidCents,due:pd(i.dueOn)}));const pay=b.edPayments.map(p=>({...p,fam:p.family.id}));
 const by={};inv.forEach(i=>(by[i.fam]=by[i.fam]||{inv:[],pay:[]}).inv.push(i));pay.forEach(p=>(by[p.fam]=by[p.fam]||{inv:[],pay:[]}).pay.push(p));
 const acct=fid=>{const a=by[fid]||{inv:[],pay:[]};const billed=sum(a.inv.map(i=>i.net)),paid=sum(a.pay.map(p=>p.amountCents));let credit=paid;const ag={cur:0,d30:0,d60:0,d90:0};
  [...a.inv].sort((x,y)=>x.due-y.due).forEach(i=>{const use=Math.min(credit,i.net);credit-=use;const rem=i.net-use;if(rem<=0)return;const dd=daysBetween(i.due,today());ag[dd<=0?'cur':dd<=30?'d30':dd<=60?'d60':'d90']+=rem});
  return{inv:a.inv,pay:a.pay,billed,paid,bal:billed-paid,ag}};
 const accts={};Object.keys(by).forEach(f=>accts[f]=acct(f));return{inv,pay,aid:b.edAidRequests.map(a=>({...a,fam:a.family.id})),acct:f=>accts[f]||acct(f),fams:Object.keys(by)}})}
/* report card entries, re-enrollment and substitute coverage */
function RX(){return memo('rec',ready('rec'),r=>{const RE={},RN={};r.edReportEntries.forEach(e=>RE[e.student.id+'|'+e.section.id+'|'+e.term.id]=e);r.edReenrollments.forEach(x=>RN[x.student.id+'|'+x.schoolYear]=x);
 return{entry:(sid,sec_,tm)=>RE[sid+'|'+sec_+'|'+tm]||null,reen:(sid,y)=>RN[sid+'|'+y]||null,cov:r.edCoverages.map(c=>({...c,abs:c.absent.id,sec:c.section.id,sub:c.sub?c.sub.id:null}))}})}
/* a day with a "No school" calendar event, or a weekend */
const isOffDay=d=>{if(d.getDay()===0||d.getDay()===6)return true;const c=ready('com');return !!c&&c.edEvents.some(e=>e.kind==='off'&&d>=pd(e.startsOn)&&d<=pd(e.endsOn||e.startsOn))};
const hasAcademy=()=>X().programs.some(p=>p.kind==='academy');
const collStage=fid=>{const a=BX().acct(fid);return a.ag.d90>0?'d90':a.ag.d60>0?'d60':a.ag.d30>0?'d30':a.bal>0?'cur':'paid'};
/* sensitive index (Edit and above only) */
function SX(){return memo('sens',ready('sens'),s=>{const H={},I={},PK={},CU={};s.edHealthRecords.forEach(h=>H[h.student.id]=h);s.edImmunizations.forEach(i=>(I[i.student.id]=I[i.student.id]||{})[i.vaccine]=i);
 s.edPickups.forEach(p=>(PK[p.student.id]=PK[p.student.id]||[]).push(p));s.edCustodyNotes.forEach(c=>CU[c.student.id]=c.note);const CK={};s.edStaffChecks.forEach(c=>CK[c.staff.id]=c);return{H,I,PK,CU,CK,inc:s.edIncidents.map(i=>({...i,sid:i.student.id}))}})}
const immReq=s=>IMMS.filter(([k])=>k!=='tdap'||(s.gradeLevel!=null&&s.gradeLevel>=7));
const immStatus=s=>{const I=(SX()||{I:{}}).I[s.id]||{};const miss=immReq(s).filter(([k,n])=>!I[k]||I[k].doses<n);const due=Object.values(I).map(x=>x.dueOn).filter(Boolean).sort()[0];return{ok:!miss.length,miss,due,recorded:Object.keys(I).length>0}};
const staffIssues=s=>{const c=(SX()||{CK:{}}).CK[s.id];const out=[];if(!c||c.fingerprintStatus!=='cleared')out.push('fp');if(!c||!c.reporterTrainedOn||daysBetween(pd(c.reporterTrainedOn),today())>365)out.push('mr');if(c&&c.tbScreenedOn&&daysBetween(pd(c.tbScreenedOn),today())>365*4)out.push('tb');return out};
/* writes */
/* close a dialog only if it is still the one the action came from: same dialog generation (a dialog redrawing itself keeps it).
   dg() is taken when a save starts; closeOwn(g) runs when it ends. Single saves use MH.mutate(..., {close:'own'}) for the same rule. */
const dg=()=>MH.dlgIsOpen()?MH.dlgGen():null;
const closeOwn=g=>{if(g!=null&&MH.dlgIsOpen()&&MH.dlgGen()===g)closeDlg()};
async function save(op,vars,el,msg,o={}){return MH.mutate(op,vars,{btn:el,success:msg,icon:o.icon,refresh:['education.'],close:o.close===false?false:'own'})}
/* a finalized grading period locks the gradebook and report cards for its dates (the server enforces it too) */
const lockTerm=d=>{const x=X();if(!x||!d)return null;return x.terms.find(t_=>t_.finalizedAt&&d>=pd(t_.startsOn)&&d<=pd(t_.endsOn))||null};
const soon=(k)=>MH.emptyView('construction',tt('soonT'),tt(k||'soonSub'));


const SUR_EN="Al-Fatihah|Al-Baqarah|Al Imran|An-Nisa|Al-Ma'idah|Al-An'am|Al-A'raf|Al-Anfal|At-Tawbah|Yunus|Hud|Yusuf|Ar-Ra'd|Ibrahim|Al-Hijr|An-Nahl|Al-Isra|Al-Kahf|Maryam|Ta-Ha|Al-Anbiya|Al-Hajj|Al-Mu'minun|An-Nur|Al-Furqan|Ash-Shu'ara|An-Naml|Al-Qasas|Al-Ankabut|Ar-Rum|Luqman|As-Sajdah|Al-Ahzab|Saba|Fatir|Ya-Sin|As-Saffat|Sad|Az-Zumar|Ghafir|Fussilat|Ash-Shura|Az-Zukhruf|Ad-Dukhan|Al-Jathiyah|Al-Ahqaf|Muhammad|Al-Fath|Al-Hujurat|Qaf|Adh-Dhariyat|At-Tur|An-Najm|Al-Qamar|Ar-Rahman|Al-Waqi'ah|Al-Hadid|Al-Mujadilah|Al-Hashr|Al-Mumtahanah|As-Saff|Al-Jumu'ah|Al-Munafiqun|At-Taghabun|At-Talaq|At-Tahrim|Al-Mulk|Al-Qalam|Al-Haqqah|Al-Ma'arij|Nuh|Al-Jinn|Al-Muzzammil|Al-Muddaththir|Al-Qiyamah|Al-Insan|Al-Mursalat|An-Naba|An-Nazi'at|Abasa|At-Takwir|Al-Infitar|Al-Mutaffifin|Al-Inshiqaq|Al-Buruj|At-Tariq|Al-A'la|Al-Ghashiyah|Al-Fajr|Al-Balad|Ash-Shams|Al-Layl|Ad-Duha|Ash-Sharh|At-Tin|Al-Alaq|Al-Qadr|Al-Bayyinah|Az-Zalzalah|Al-Adiyat|Al-Qari'ah|At-Takathur|Al-Asr|Al-Humazah|Al-Fil|Quraysh|Al-Ma'un|Al-Kawthar|Al-Kafirun|An-Nasr|Al-Masad|Al-Ikhlas|Al-Falaq|An-Nas".split('|');
const SUR_AR="\u0627\u0644\u0641\u0627\u062a\u062d\u0629|\u0627\u0644\u0628\u0642\u0631\u0629|\u0622\u0644 \u0639\u0645\u0631\u0627\u0646|\u0627\u0644\u0646\u0633\u0627\u0621|\u0627\u0644\u0645\u0627\u0626\u062f\u0629|\u0627\u0644\u0623\u0646\u0639\u0627\u0645|\u0627\u0644\u0623\u0639\u0631\u0627\u0641|\u0627\u0644\u0623\u0646\u0641\u0627\u0644|\u0627\u0644\u062a\u0648\u0628\u0629|\u064a\u0648\u0646\u0633|\u0647\u0648\u062f|\u064a\u0648\u0633\u0641|\u0627\u0644\u0631\u0639\u062f|\u0625\u0628\u0631\u0627\u0647\u064a\u0645|\u0627\u0644\u062d\u062c\u0631|\u0627\u0644\u0646\u062d\u0644|\u0627\u0644\u0625\u0633\u0631\u0627\u0621|\u0627\u0644\u0643\u0647\u0641|\u0645\u0631\u064a\u0645|\u0637\u0647|\u0627\u0644\u0623\u0646\u0628\u064a\u0627\u0621|\u0627\u0644\u062d\u062c|\u0627\u0644\u0645\u0624\u0645\u0646\u0648\u0646|\u0627\u0644\u0646\u0648\u0631|\u0627\u0644\u0641\u0631\u0642\u0627\u0646|\u0627\u0644\u0634\u0639\u0631\u0627\u0621|\u0627\u0644\u0646\u0645\u0644|\u0627\u0644\u0642\u0635\u0635|\u0627\u0644\u0639\u0646\u0643\u0628\u0648\u062a|\u0627\u0644\u0631\u0648\u0645|\u0644\u0642\u0645\u0627\u0646|\u0627\u0644\u0633\u062c\u062f\u0629|\u0627\u0644\u0623\u062d\u0632\u0627\u0628|\u0633\u0628\u0623|\u0641\u0627\u0637\u0631|\u064a\u0633|\u0627\u0644\u0635\u0627\u0641\u0627\u062a|\u0635|\u0627\u0644\u0632\u0645\u0631|\u063a\u0627\u0641\u0631|\u0641\u0635\u0644\u062a|\u0627\u0644\u0634\u0648\u0631\u0649|\u0627\u0644\u0632\u062e\u0631\u0641|\u0627\u0644\u062f\u062e\u0627\u0646|\u0627\u0644\u062c\u0627\u062b\u064a\u0629|\u0627\u0644\u0623\u062d\u0642\u0627\u0641|\u0645\u062d\u0645\u062f|\u0627\u0644\u0641\u062a\u062d|\u0627\u0644\u062d\u062c\u0631\u0627\u062a|\u0642|\u0627\u0644\u0630\u0627\u0631\u064a\u0627\u062a|\u0627\u0644\u0637\u0648\u0631|\u0627\u0644\u0646\u062c\u0645|\u0627\u0644\u0642\u0645\u0631|\u0627\u0644\u0631\u062d\u0645\u0646|\u0627\u0644\u0648\u0627\u0642\u0639\u0629|\u0627\u0644\u062d\u062f\u064a\u062f|\u0627\u0644\u0645\u062c\u0627\u062f\u0644\u0629|\u0627\u0644\u062d\u0634\u0631|\u0627\u0644\u0645\u0645\u062a\u062d\u0646\u0629|\u0627\u0644\u0635\u0641|\u0627\u0644\u062c\u0645\u0639\u0629|\u0627\u0644\u0645\u0646\u0627\u0641\u0642\u0648\u0646|\u0627\u0644\u062a\u063a\u0627\u0628\u0646|\u0627\u0644\u0637\u0644\u0627\u0642|\u0627\u0644\u062a\u062d\u0631\u064a\u0645|\u0627\u0644\u0645\u0644\u0643|\u0627\u0644\u0642\u0644\u0645|\u0627\u0644\u062d\u0627\u0642\u0629|\u0627\u0644\u0645\u0639\u0627\u0631\u062c|\u0646\u0648\u062d|\u0627\u0644\u062c\u0646|\u0627\u0644\u0645\u0632\u0645\u0644|\u0627\u0644\u0645\u062f\u062b\u0631|\u0627\u0644\u0642\u064a\u0627\u0645\u0629|\u0627\u0644\u0625\u0646\u0633\u0627\u0646|\u0627\u0644\u0645\u0631\u0633\u0644\u0627\u062a|\u0627\u0644\u0646\u0628\u0623|\u0627\u0644\u0646\u0627\u0632\u0639\u0627\u062a|\u0639\u0628\u0633|\u0627\u0644\u062a\u0643\u0648\u064a\u0631|\u0627\u0644\u0627\u0646\u0641\u0637\u0627\u0631|\u0627\u0644\u0645\u0637\u0641\u0641\u064a\u0646|\u0627\u0644\u0627\u0646\u0634\u0642\u0627\u0642|\u0627\u0644\u0628\u0631\u0648\u062c|\u0627\u0644\u0637\u0627\u0631\u0642|\u0627\u0644\u0623\u0639\u0644\u0649|\u0627\u0644\u063a\u0627\u0634\u064a\u0629|\u0627\u0644\u0641\u062c\u0631|\u0627\u0644\u0628\u0644\u062f|\u0627\u0644\u0634\u0645\u0633|\u0627\u0644\u0644\u064a\u0644|\u0627\u0644\u0636\u062d\u0649|\u0627\u0644\u0634\u0631\u062d|\u0627\u0644\u062a\u064a\u0646|\u0627\u0644\u0639\u0644\u0642|\u0627\u0644\u0642\u062f\u0631|\u0627\u0644\u0628\u064a\u0646\u0629|\u0627\u0644\u0632\u0644\u0632\u0644\u0629|\u0627\u0644\u0639\u0627\u062f\u064a\u0627\u062a|\u0627\u0644\u0642\u0627\u0631\u0639\u0629|\u0627\u0644\u062a\u0643\u0627\u062b\u0631|\u0627\u0644\u0639\u0635\u0631|\u0627\u0644\u0647\u0645\u0632\u0629|\u0627\u0644\u0641\u064a\u0644|\u0642\u0631\u064a\u0634|\u0627\u0644\u0645\u0627\u0639\u0648\u0646|\u0627\u0644\u0643\u0648\u062b\u0631|\u0627\u0644\u0643\u0627\u0641\u0631\u0648\u0646|\u0627\u0644\u0646\u0635\u0631|\u0627\u0644\u0645\u0633\u062f|\u0627\u0644\u0625\u062e\u0644\u0627\u0635|\u0627\u0644\u0641\u0644\u0642|\u0627\u0644\u0646\u0627\u0633".split('|');
const AYAT=[7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,54,53,89,59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,52,52,44,28,28,20,56,40,31,50,40,46,42,29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,11,8,3,9,5,4,7,3,6,3,5,4,5,6];
const surN=n=>MH.lang==='ar'?SUR_AR[n-1]:SUR_EN[n-1];
const JUZ_SUR={30:[78,114],29:[67,77],28:[58,66],27:[52,57],26:[46,50],25:[42,45],24:[40,41],1:[1,1]};

/* ---------- navigation shell ---------- */
const AREAS=[['dash','space_dashboard'],['adm','how_to_reg'],['stu','groups'],['acad','account_tree'],['sch','calendar_view_week'],['att','fact_check'],['gb','grading'],['rc','workspace_premium'],
 ['beh','emoji_events'],['hz','auto_stories'],['stf','badge'],['bill','payments'],['com','campaign'],['cal','calendar_month'],['dis','directions_car'],['rep','bar_chart'],['ca','gavel']];
const SOON=new Set();
const AV={},PG={},ACT={},SEGH={};
const top=()=>st.stack[st.stack.length-1];
const areaBadge=k=>{try{if(k==='adm'&&ready('adm'))return ready('adm').edApplications.filter(a=>a.stage==='new').length}catch(e){}return 0};
function navSide(){return `<nav class="ed_side" aria-label="${et('sections')}">${AREAS.map(([k,ic])=>{const n=areaBadge(k);return `<button class="ed_sn st ${st.area===k?'on':''}" data-act="ed_area" data-v="${k}" aria-current="${st.area===k?'page':'false'}">${ms(ic)}<span class="l">${et('a_'+k)}</span>${n?`<span class="badge num">${n}</span>`:''}</button>`}).join('')}</nav>`}
function navChips(){return `<div class="chips ed_navchips" role="navigation" aria-label="${et('sections')}">${AREAS.map(([k,ic])=>`<button class="chip st ${st.area===k?'on':''}" data-act="ed_area" data-v="${k}" id="ed_nav_${k}">${ms(ic)}${et('a_'+k)}</button>`).join('')}</div>`}
const backBar=(title,sub='',extra='')=>`<div class="ed_backbar"><button class="icon-btn st" data-act="ed_back" aria-label="${et('back')}">${ms('arrow_back','flip')}</button><div class="ed_bt"><h2 class="t-title-l ed_h">${title}</h2>${sub?`<div class="t-body-m muted">${sub}</div>`:''}</div>${extra?`<div class="btn-row">${extra}</div>`:''}</div>`;
const areaHead=(k,extra='',sub='')=>`<div class="ed_ah"><div><h2 class="t-headline ed_h">${et('a_'+k)}</h2>${sub?`<div class="t-body-m muted">${sub}</div>`:''}</div>${extra?`<div class="btn-row">${extra}</div>`:''}</div>`;
const E=(c,...a)=>c?a.join(''):'';/* render actions only when the user may perform them */
function shellView(){if(!MH.can('education','view'))return MH.noAccessView();
 const pg=top();let body=need('base');
 if(!body){try{body=pg?PG[pg.k](pg):SOON.has(st.area)?areaHead(st.area)+soon():AV[st.area]()}catch(e){console.error(e);body=MH.errorView({message:tt('err')},'ed_retry')}}
 return `<div class="ed_wrap"><div class="ed_top"><div class="ph-back"><button class="icon-btn st" data-act="go" data-v="departments" aria-label="${et('back')}">${ms('arrow_back','flip')}</button><h1 class="t-headline ed_h">${esc(t('mod_education'))}</h1></div>
 <div class="btn-row ed_topr">${curYearTag()}</div></div>
 <div class="ed_shell">${navSide()}<div class="ed_main">${navChips()}${body}</div></div></div>`}
const curYearTag=()=>{const x=X();const tm=x&&curTerm();return tm?`<span class="tag neutral">${ms('event')}${esc(tm.schoolYear)} \u00b7 ${esc(tm.name)}</span>`:''};
ACT.ed_area=d=>{st.area=d.v;st.stack=[];if(MH.view!=='education')go('education');else{render();window.scrollTo(0,0)}};
ACT.ed_go=d=>{closeDlg();st.area=d.v;st.stack=[];if(d.t)st.ui[d.v]=d.t;go('education')};
ACT.ed_back=()=>{st.stack.pop();render();window.scrollTo(0,0)};
ACT.ed_open=d=>{closeDlg();if(d.r==='1')st.stack=[];if(d.a)st.area=d.a;st.stack.push({k:d.k,id:d.id,x:d.x});if(MH.view!=='education')go('education');else{render();window.scrollTo(0,0)}};
ACT.ed_ui=d=>{st.ui[d.k]=d.v;render()};
ACT.ed_retry=()=>{MH.invalidate('education.');render()};
const ui=(k,def)=>st.ui[k]??def;
const tabsK=(k,opts,v)=>tabsH('ed_ui',opts,v).replace(/data-act="ed_ui"/g,`data-act="ed_ui" data-k="${k}"`);
const chipsK=(k,opts,v)=>chips('ed_ui',opts,v).replace(/data-act="ed_ui"/g,`data-act="ed_ui" data-k="${k}"`);
ACT.ed_seg=(d,el)=>{el.parentNode.querySelectorAll('button').forEach(b=>{b.classList.toggle('on',b===el);b.setAttribute('aria-checked',b===el)});if(el.closest('#ed_attList'))attSum();const f=el.parentNode.dataset.f;if(SEGH[f])SEGH[f](d.v)};
ACT.ed_ck=(d,el)=>{const on=el.getAttribute('aria-checked')!=='true';el.setAttribute('aria-checked',on);const c=el.querySelector('.cb');c.classList.toggle('on',on);c.innerHTML=on?ms('check'):''};
ACT.ed_print=()=>{try{window.print()}catch(e){}};
/* ---------- dashboard ---------- */
function attnItems(){const A_=[];const x=X();if(!x)return A_;const schoolDay=!isOffDay(today());
 const AXd=AX();if(AXd&&schoolDay){const nt=grades().filter(g=>inGrade(g).length&&!inGrade(g).some(s=>(AXd.day[s.id]||{})[iso(today())]));if(nt.length)A_.push({icon:'fact_check',tone:'md',title:tt('attNotTaken',{n:nt.length}),sub:nt.map(gName).join(' \u00b7 '),tag:{tone:'warn',label:tt('today')},act:'ed_go',data:{v:'att'}})}
 const R_=RX();if(R_){const oc=R_.cov.filter(c=>c.day===iso(today())&&c.status==='open');if(oc.length)A_.push({icon:'person_alert',tone:'hi',title:tt('subsNeededN',{n:oc.length}),sub:oc.map(c=>sec(c.sec)?sec(c.sec).name:'').filter(Boolean).join(' \u00b7 '),tag:{tone:'bad',label:tt('today')},act:'ed_go',data:{v:'stf',t:'subs'}})}
 const ch=chronicList();if(ch.length)A_.push({icon:'trending_down',tone:'hi',title:tt('chronicN',{n:ch.length}),sub:tt('chronicSub',{p:x.set.chronicPct}),tag:{tone:'bad',label:tt('alert')},act:'ed_go',data:{v:'att',t:'chronic'}});
 if(SX()){const im=acad().filter(s=>!immStatus(s).ok);if(im.length)A_.push({icon:'vaccines',tone:'hi',title:tt('immN',{n:im.length}),sub:tt('immSub'),tag:{tone:'bad',label:tt('health')},act:'ed_go',data:{v:'stu',t:'health'}});
  const sc=x.staff.filter(s=>s.active&&staffIssues(s).length);if(sc.length)A_.push({icon:'badge',tone:'md',title:tt('staffCompN',{n:sc.length}),sub:tt('staffCompSub'),tag:{tone:'warn',label:tt('a_ca')},act:'ed_go',data:{v:'stf',t:'comp'}})}
 const ad=ready('adm');if(ad){const n=ad.edApplications.filter(a=>a.stage==='new').length;if(n)A_.push({icon:'how_to_reg',tone:'pri',title:tt('appsN',{n}),sub:tt('a_adm'),tag:{tone:'info',label:tt('review')},act:'ed_go',data:{v:'adm'}})}
 if(BX()){const col=BX().fams.filter(f=>['d60','d90'].includes(collStage(f)));if(col.length)A_.push({icon:'receipt_long',tone:'hi',title:tt('collN',{n:col.length}),sub:usd(sum(col.map(f=>BX().acct(f).bal))),tag:{tone:'bad',label:tt('pastDue')},act:'ed_go',data:{v:'bill',t:'coll'}})}
 return A_}
const bellName=k=>/^p\d/.test(k)?tt('periodN',{n:k.slice(1)}):tt('bell_'+k);
AV.dash=()=>{['att','adm','bill','com','rec','sens'].forEach(k=>LD[k]());const x=X();const ac=acad();const ob=MH.onboardingCard('education');
 const AXd=AX();const td=iso(today());const tk=AXd?ac.filter(s=>(AXd.day[s.id]||{})[td]):[];const pres=tk.filter(s=>'PT'.includes(AXd.day[s.id][td])).length;
 const ar=BX()?sum(BX().fams.map(f=>Math.max(0,BX().acct(f).bal))):null;const ad=ready('adm');const ev=ready('com')?ready('com').edEvents.filter(e=>pd(e.endsOn||e.startsOn)>=today()).slice(0,5):[];
 return areaHead('dash','',esc(fFull(today())))+
 (ob?ob+'<div style="height:16px"></div>':'')+
 statTiles([['groups',active().length,tt('activeStu')],['fact_check',tk.length?pct(pres,tk.length)+'%':'\u2014',tt('presentToday')],['account_balance_wallet',ar==null?'\u2014':usd(ar),tt('arTotal')],['how_to_reg',ad?ad.edApplications.filter(a=>!['enrolled'].includes(a.stage)&&a.decision!=='declined').length:'\u2014',tt('inPipeline')]])+`
 <div class="cols"><section class="section">${secH(et('needsAttn'))}${list(attnItems().map(li))||MH.emptyView('task_alt',tt('allClear'),tt('allClearSub'))}</section>
 ${hasAcademy()?`<section class="section">${secH(et('bellToday'),btn('text','ed_area','calendar_view_week',tt('a_sch'),{v:'sch'}))}<div class="list ed_bell">${BELL.map(b=>`<div class="li ed_bl ${b[0]==='dh'?'dh':''}"><span class="num t-label-l ed_bt1">${b[1]}${b[2]?'\u2013'+b[2]:''}</span><span class="grow t-body-m">${b[0]==='dh'?ms('mosque','sm')+' ':''}${esc(bellName(b[0]))}</span></div>`).join('')}</div></section>`:''}</div>
 <section class="section">${secH(et('upcoming'),btn('text','ed_area','calendar_month',tt('a_cal'),{v:'cal'}))}${list(ev.map(e=>li({date:pd(e.startsOn),title:e.title,sub:tt('ek_'+e.kind)})))||MH.emptyView('event',tt('noEvents'),tt('noEventsSub'),E(canE(),btn('tonal','ed_evDlg','add',tt('addEvent'))))}</section>
 ${canE()?`<section class="section">${secH(et('quick'))}<div class="ed_qa">${[['ed_take','fact_check','takeAtt'],['ed_newApp','person_add','newApp'],['ed_payDlg','add_card','recordPay'],['ed_incDlg','report','logInc'],['ed_annDlg','campaign','newAnn'],['ed_stuDlg','person_add','addStu']].map(([a,i,k])=>`<button class="ed_qb st" data-act="${a}">${ms(i)}<span>${et(k)}</span></button>`).join('')}</div></section>`:''}`};


/* ---------- admissions: inquiry \u2192 application \u2192 assessment \u2192 decision \u2192 contract & deposit \u2192 enrolled ---------- */
const STAGES=['inquiry','new','assessment','decision','contract','enrolled'];
const stageTone={inquiry:'neutral',new:'info',assessment:'warn',decision:'info',contract:'ok',enrolled:'ok'};
const apps=()=>ready('adm').edApplications;
const appFor=a=>a.programKind==='academy'&&a.gradeLevel!=null?gName(a.gradeLevel):tt('pk_'+a.programKind);
const decTag=a=>a.decision==='waitlist'?tg('warn',tt('waitlisted')):a.decision==='declined'?tg('neutral',tt('declined')):a.decision==='accepted'?tg('ok',tt('accepted')):'';
const seats=a=>{if(a.programKind!=='academy'||a.gradeLevel==null)return null;const cap=Math.max(16,...X().sections.filter(s=>s.gradeLevel===a.gradeLevel).map(s=>s.capacity));return cap-inGrade(a.gradeLevel).length};
const wlPos=a=>apps().filter(x=>x.decision==='waitlist'&&x.programKind===a.programKind&&x.gradeLevel===a.gradeLevel).sort((x,y)=>String(x.createdAt).localeCompare(String(y.createdAt))).indexOf(a)+1;
AV.adm=()=>{const w_=need('adm');const tab=ui('adm','pipe');const head_=areaHead('adm',btn('outlined','ed_newApp','visibility',tt('openForm'),{pub:1})+E(canE(),btn('filled','ed_newApp','person_add',tt('newApp'))),tt('admSub'));if(w_)return head_+w_;
 pendingApp();const A=apps();return head_+tabsK('adm',[['pipe',tt('pipeline'),A.filter(a=>a.stage==='new').length],['wl',tt('waitlist'),A.filter(a=>a.decision==='waitlist').length],['re',tt('reenroll')]],tab)+({pipe:admPipe,wl:admWl,re:admRe}[tab])()};
function admPipe(){const A=apps();if(!A.length)return MH.emptyView('how_to_reg',tt('noApps'),tt('noAppsSub'),btn('tonal','ed_newApp','visibility',tt('openForm'),{pub:1}));const by=k=>A.filter(a=>a.stage===k);
 return `<div class="ed_funnel">${STAGES.map((k,i)=>`<div class="ed_fs"><b class="num">${by(k).length}</b><span class="t-label-m">${et('stg_'+k)}</span></div>${i<5?ms('chevron_right','flip muted'):''}`).join('')}</div>
 <div class="ed_board">${STAGES.map(k=>`<section class="ed_col"><div class="ed_colh"><span class="t-title-s">${et('stg_'+k)}</span><span class="tag neutral num">${by(k).length}</span></div>${by(k).map(a=>`<button class="ed_kc st" data-act="ed_app" data-id="${a.id}"><div class="t-body-l">${esc(a.childName)}</div><div class="t-body-s muted">${esc(appFor(a))} \u00b7 ${esc(a.schoolYear)}</div><div class="ed_meta">${decTag(a)}${a.source==='web'?tg('info',tt('src_web')):''}${a.stage==='contract'?tg(a.depositPaid?'ok':'warn',a.depositPaid?tt('depPaid'):tt('depDue')):''}</div></button>`).join('')||`<div class="t-body-s muted ed_ce">${et('noRows')}</div>`}</section>`).join('')}</div>`}
function admWl(){const wl=apps().filter(a=>a.decision==='waitlist');if(!wl.length)return MH.emptyView('hourglass_empty',tt('noWl'),tt('wlHelp'));
 return note('info',et('wlHelp'))+list(wl.map(a=>row(av(a.childName),esc(a.childName),esc(appFor(a))+' \u00b7 '+esc(a.schoolYear),tg('warn',tt('wlPos',{n:wlPos(a)})),'ed_app',{id:a.id})))}
function appDlg(id){const a=apps().find(x=>x.id===id);if(!a)return;const si=STAGES.indexOf(a.stage);const S=seats(a);const E_=canE();
 const step=STAGES.map((k,i)=>`<div class="ed_step ${i<si?'done':i===si?'cur':''}"><span class="ed_dot">${i<si?ms('check'):i+1}</span><span class="t-label-m">${et('stg_'+k)}</span></div>`).join('');
 let act='',body='';
 if(E_){if(a.stage==='inquiry')act=btn('filled','ed_appSet',null,tt('markApplied'),{id,s:'new'});
  if(a.stage==='new'){body=`<div class="form ed_form" style="margin-top:12px">${tf('ed_asmD',tt('asmDate'),iso(addDays(today(),7)),{type:'date'})}</div>`;act=btn('filled','ed_asmSched','event',tt('schedAsm'),{id})}
  if(a.stage==='assessment'){body=`<div class="form ed_form" style="margin-top:12px">${tf('ed_asmScore',tt('asmScore'),a.assessScore??'',{type:'number',a:'inputmode="numeric" min="0" max="100"',help:tt('asmScoreHelp')})}${ta('ed_asmNotes',tt('asmNotes'),a.assessNotes||'')}</div>`;act=btn('filled','ed_asmSave',null,tt('saveResult'),{id})}
  if(a.stage==='decision'){act=btn('text','ed_decide',null,tt('decline'),{id,v:'declined'})+(a.decision!=='waitlist'?btn('outlined','ed_decide',null,tt('toWaitlist'),{id,v:'waitlist'}):'')+btn('filled','ed_decide',null,tt('accept'),{id,v:'accepted'},S!=null&&S<=0);if(S!=null&&S<=0)body=note('event_seat',et('noSeats'))}
  if(a.stage==='contract'){body=`<div style="margin-top:12px">${ck('con_signed',tt('conSigned'),a.contractSigned)}${ck('con_dep',tt('conDep'),a.depositPaid)}</div>`;act=btn('outlined','ed_conSave',null,tt('save'),{id})+btn('filled','ed_enrollWz','how_to_reg',tt('enroll'),{id})}}
 if(a.stage==='enrolled'&&a.student)act=btn('filled','ed_open',null,tt('openProfile'),{k:'stu',id:a.student.id,a:'stu'});
 openDlg(head(esc(a.childName))+`<div class="dlg-body ed_dlg"><div class="ed_steps2">${step}</div><div class="ed_meta" style="margin:12px 0">${tg(stageTone[a.stage],tt('stg_'+a.stage))}${decTag(a)}${tg('neutral',a.schoolYear)}</div>
 ${kvs([['school',tt('applyingFor'),esc(appFor(a))+(S!=null?' \u00b7 '+et('seatsN',{n:Math.max(0,S)}):'')],a.birthDate?['cake',tt('dob'),esc(fMDY(pd(a.birthDate)))]:null,['person',tt('guardian'),esc(a.guardianName)],['call',tt('phone'),`<span dir="ltr">${esc(a.phone)}</span>`],a.email?['mail',tt('email'),`<span dir="ltr">${esc(a.email)}</span>`]:null,
  ['event',tt('received'),esc(fMDY(new Date(a.createdAt)))],['campaign',tt('source'),et('src_'+a.source)],a.prevSchool?['history_edu',tt('prevSchool'),esc(a.prevSchool)]:null,a.notes?['notes',tt('notesOpt'),esc(a.notes)]:null,
  a.assessScore!=null?['quiz',tt('asmResult'),esc(a.assessScore+'/100')+(a.assessNotes?' \u00b7 '+esc(a.assessNotes):'')]:null,a.assessOn&&a.stage==='assessment'?['event',tt('asmDate'),esc(fFull(pd(a.assessOn)))]:null])}${body}
 <div style="margin-top:16px">${wfCard('application',a.id,a.childName)}${MH.files.attach({module:'education',entity:'application',entityId:a.id,title:tt('appDocs'),sensitive:true})}</div></div>${act?foot(act):''}`)}
const appVars=(a,o)=>({id:a.id,stage:a.stage,decision:a.decision||null,assessOn:a.assessOn||null,assessScore:a.assessScore??null,assessNotes:a.assessNotes||null,contractSigned:!!a.contractSigned,depositPaid:!!a.depositPaid,...o});
const appById=id=>apps().find(x=>x.id===id);
ACT.ed_app=d=>appDlg(d.id);
ACT.ed_appSet=async(d,el)=>{const a=appById(d.id);await save('EdUpdateApplication',appVars(a,{stage:d.s}),el,tt('movedTo',{s:tt('stg_'+d.s)}));};
ACT.ed_asmSched=async(d,el)=>{const v=val('ed_asmD');if(!v){snack(tt('e_date'),'error');return}const a=appById(d.id);await save('EdUpdateApplication',appVars(a,{stage:'assessment',assessOn:v}),el,tt('asmBooked',{d:fMD(pd(v))}));};
ACT.ed_asmSave=async(d,el)=>{const v=val('ed_asmScore'),n=+v;if(v===''||!(n>=0&&n<=100)){const e=$('#ed_asmScore');if(e){e.closest('.tf').classList.add('err');let h=e.closest('.tf').querySelector('.help');if(h)h.textContent=tt('e_score')}return}
 const a=appById(d.id);await save('EdUpdateApplication',appVars(a,{stage:'decision',assessScore:n,assessNotes:val('ed_asmNotes')||null}),el,tt('resultSaved'));};
ACT.ed_decide=async(d,el)=>{const a=appById(d.id);await save('EdUpdateApplication',appVars(a,{stage:d.v==='accepted'?'contract':'decision',decision:d.v}),el,tt('decided',{c:a.childName,s:tt(d.v==='accepted'?'accepted':d.v==='waitlist'?'waitlisted':'declined')}));};
ACT.ed_conSave=async(d,el)=>{const a=appById(d.id);await save('EdUpdateApplication',appVars(a,{contractSigned:ckV('con_signed'),depositPaid:ckV('con_dep')}),el,tt('saved'));};
/* enrolling an accepted applicant is a guided wizard (96-guided.js): student, family, classes, contract and deposit, review */
ACT.ed_enrollDlg=(d,el)=>ACT.ed_enrollWz(d,el);
/* application form: public (EdSubmitApplication, insert only) or office entry */
function appForm(v={},e={},pub){st.ui.formPub=pub;v.p=v.p||'academy';v.g=v.g??'0';v.y=v.y||nextYear();
 openDlg(head(pub?et('pubTitle'):et('newApp'))+`<div class="dlg-body ed_dlg">${pub?`<div class="ed_pubhead">${lead('mosque','pri')}<div><div class="t-title-m">${esc(MH.org?MH.org.name:'')}</div><div class="t-body-m">${et('pubIntro')}</div></div></div>${note('link',et('pubLinkSoon'))}`:''}
 <div class="form ed_form" style="padding-top:8px">${sel('ed_fP',tt('program'),['academy','weekend','hifz','adult'].map(k=>[k,tt('pk_'+k)]),v.p)}
 <div class="row2">${v.p==='academy'?sel('ed_fG',tt('gradeApplying'),GR.map(g=>[g,gName(g)]),v.g):''}${sel('ed_fY',tt('schoolYear'),[[schoolYearOf(today()),schoolYearOf(today())],[nextYear(),nextYear()]],v.y)}</div>
 ${tf('ed_fChild',tt('childName'),v.child,{err:e.child,a:'data-autofocus autocomplete="off" maxlength="120"'})}${tf('ed_fDob',tt('dob'),v.dob,{type:'date',err:e.dob,help:tt('optional')})}
 <div class="t-title-s">${et('gInfo')}</div>${tf('ed_fGn',tt('gName'),v.gn,{err:e.gn,a:'autocomplete="name" maxlength="120"'})}
 <div class="row2 ed_row2">${tf('ed_fPh',tt('phone'),v.ph,{type:'tel',err:e.ph,a:'autocomplete="tel" maxlength="30"'})}${tf('ed_fEm',tt('email'),v.em,{type:'email',err:e.em,help:tt('optional'),a:'autocomplete="email" maxlength="120"'})}</div>
 ${tf('ed_fPrev',tt('prevSchool'),v.prev,{help:tt('optional'),a:'maxlength="120"'})}${ta('ed_fNote',tt('notesOpt'),v.note,{help:tt('notesHelp'),err:e.note})}
 ${pub?ck('consent',tt('consent'),v.consent,e.consent)+(e.consent?`<div class="ed_err">${esc(e.consent)}</div>`:''):sel('ed_fStage',tt('stage'),[['new',tt('stg_new')],['inquiry',tt('stg_inquiry')]],v.stage||'new')}</div></div>${foot(cancelB()+btn('filled','ed_submitApp',null,pub?tt('submitApp'):tt('addApp')))}`)}
const appVals=()=>({p:val('ed_fP'),g:val('ed_fG'),y:val('ed_fY'),child:val('ed_fChild'),dob:val('ed_fDob'),gn:val('ed_fGn'),ph:val('ed_fPh'),em:val('ed_fEm'),prev:val('ed_fPrev'),note:val('ed_fNote'),consent:ckV('consent'),stage:val('ed_fStage')});
const phoneOk=p=>p.replace(/\D/g,'').length>=10;const emailOk=m=>!m||/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m);
ACT.ed_newApp=d=>appForm({},{},d.pub==='1');
ACT.ed_submitApp=async(d,el)=>{const v=appVals(),e={},pub=st.ui.formPub;if(v.child.length<2)e.child=tt('e_child');if(v.gn.length<2)e.gn=tt('e_g');if(!phoneOk(v.ph))e.ph=tt('e_ph');if(!emailOk(v.em))e.em=tt('e_em');if(v.note.length>1000)e.note=tt('e_long');if(pub&&!v.consent)e.consent=tt('e_consent');
 if(Object.keys(e).length)return appForm(v,e,pub);
 const vars={childName:v.child,gradeLevel:v.p==='academy'?+v.g:null,programKind:v.p,schoolYear:v.y,birthDate:v.dob||null,guardianName:v.gn,phone:v.ph,email:v.em||null,prevSchool:v.prev||null,notes:v.note||null};
 if(pub){const r=await MH.mutate('EdSubmitApplication',vars,{btn:el});if(r)refresh(['adm']);if(r&&el.isConnected)openDlg(head(et('pubTitle'))+`<div class="dlg-body ed_dlg" style="text-align:center"><div class="success-ic">${ms('check')}</div><div class="t-title-l">${et('thanks')}</div><p class="t-body-m muted">${et('thanksSub',{c:v.child})}</p></div>${foot(btn('filled','closeDlg',null,tt('done')))}`)}
 else await save('EdCreateApplication',{...vars,stage:v.stage||'new'},el,tt('appAdded',{c:v.child}),{icon:'how_to_reg'})};


/* ---------- student information ---------- */
const alertTags=s=>{const S_=SX();if(!S_)return '';return ((S_.H[s.id]&&S_.H[s.id].severe)?tg('bad',tt('allergy'),'warning'):'')+(S_.CU[s.id]?tg('warn',tt('custody'),'gavel'):'')};
const stuRow=(s,trail)=>row(av(s.name),esc(s.name),esc(stuLine(s))+(s.status!=='active'?' \u00b7 '+et('st_'+s.status):''),trail??alertTags(s),'ed_open',{k:'stu',id:s.id});
AV.stu=()=>{LD.sens();const tab=ui('stu','dir');const tabs=[['dir',tt('directory')],['fam',tt('families')]];if(canE())tabs.push(['health',tt('health')]);
 return areaHead('stu',E(canE(),btn('outlined','ed_famDlg','family_restroom',tt('addFam'))+btn('filled','ed_stuDlg','person_add',tt('addStu'))),tt('stuSub',{n:active().length}))+tabsK('stu',tabs,tab)+({dir:stuDir,fam:stuFams,health:stuHealth}[tab]||stuDir)()};
function stuDir(){if(!X().students.length)return MH.emptyView('groups',tt('noStuYet'),tt('noStuSub'),E(canE(),btn('filled','ed_stuDlg','person_add',tt('addStu'))));
 const f=ui('stuf','all');const opts=[['all',tt('all')],...X().programs.map(p=>[p.id,p.name]),['inc',tt('st_incoming')],['wd',tt('st_withdrawn')],...(X().students.some(s=>s.status==='graduated')?[['grad',tt('st_graduated')]]:[])];
 return `<div class="ed_tools"><label class="search ed_search">${ms('search')}<input id="ed_q" type="search" value="${esc(ui('q',''))}" placeholder="${et('findStu')}" aria-label="${et('findStu')}"></label><label class="tf ed_gsel"><select id="ed_gf">${[['all',tt('allGrades')],...GR.map(g=>[g,gName(g)])].map(([k,l])=>`<option value="${k}" ${String(ui('gf','all'))===String(k)?'selected':''}>${esc(l)}</option>`).join('')}</select><span class="lbl">${et('grade')}</span><span class="trail">${ms('arrow_drop_down')}</span></label></div>
 <div style="margin:12px 0">${chipsK('stuf',opts,f)}</div><div id="ed_stuList">${stuListH()}</div>`}
function stuListH(){const f=ui('stuf','all'),q=ui('q','').toLowerCase(),gf=ui('gf','all');
 const r=X().students.filter(s=>(f==='inc'?s.status==='incoming':f==='wd'?s.status==='withdrawn':f==='grad'?s.status==='graduated':s.status==='active'&&(f==='all'||stuProgs(s).some(p=>p.id===f)))&&(gf==='all'||String(s.gradeLevel)===String(gf))&&(!q||(s.name+' '+(fam(s.fam)||{g:[]}).g.map(g=>g.name).join(' ')).toLowerCase().includes(q)));
 return r.length?`<div class="t-body-s muted" style="margin-bottom:6px">${et('nResults',{n:r.length})}</div>${list(r.map(s=>stuRow(s)))}`:MH.emptyView('search_off',tt('noStu'),tt('noStuFilter'))}
function stuHealth(){const w_=need('sens');if(w_)return w_;const S_=SX();const ac=acad();const bad=ac.filter(s=>!immStatus(s).ok);const al=active().filter(s=>S_.H[s.id]&&(S_.H[s.id].allergies||S_.H[s.id].conditions));
 if(!ac.length&&!al.length)return MH.emptyView('health_and_safety',tt('noHealth'),tt('noHealthSub'));
 return note('vaccines',`${et('immRule')} <a href="https://www.cdph.ca.gov/Programs/CID/DCDC/Pages/Immunization/School/tk-12-immunizations.aspx" target="_blank" rel="noopener">${et('cdphLink')}</a>`)+
 statTiles([['vaccines',ac.length?pct(ac.length-bad.length,ac.length)+'%':'\u2014',tt('immComplete')],['warning',al.length,tt('withAllergies')]])+
 `<section class="section">${secH(et('immFollow'))}${list(bad.map(s=>{const m=immStatus(s);return row(av(s.name),esc(s.name),esc(gName(s.gradeLevel))+' \u00b7 '+(m.recorded?esc(m.miss.map(([,,n])=>L(n)).join(', ')):et('noImmRec')),m.due?tg('warn',tt('dueOn',{d:fMD(pd(m.due))})):tg('bad',tt('missing')),'ed_open',{k:'stu',id:s.id,x:'health'})}))||MH.emptyView('task_alt',tt('immAllOk'),'')}</section>
 <section class="section">${secH(et('allergyList'))}${list(al.map(s=>{const h=S_.H[s.id];return row(av(s.name),esc(s.name),esc([h.allergies,h.conditions].filter(Boolean).join(' \u00b7 '))+(h.medications?' \u00b7 '+esc(h.medications):''),h.severe?tg('bad',tt('severe')):tg('neutral',tt('mild')),'ed_open',{k:'stu',id:s.id,x:'health'})}))||MH.emptyView('task_alt',tt('noAllergy'),'')}</section>`}
function stuFams(){const F=X().families;if(!F.length)return MH.emptyView('family_restroom',tt('noFam'),tt('noFamSub'),E(canE(),btn('filled','ed_famDlg','add',tt('addFam'))));
 const q=ui('fq','').toLowerCase();return `<label class="search ed_search" style="margin-bottom:12px">${ms('search')}<input id="ed_fq" type="search" value="${esc(ui('fq',''))}" placeholder="${et('findFam')}" aria-label="${et('findFam')}"></label><div id="ed_famList">${famListH()}</div>`}
const famListH=()=>{const q=ui('fq','').toLowerCase();const r=X().families.filter(f=>!q||(f.name+' '+f.g.map(g=>g.name).join(' ')).toLowerCase().includes(q));return list(r.map(f=>row(av(f.name),esc(famName(f)),esc(f.kids.map(k=>k.firstName+(k.gradeLevel!=null?' ('+gShort(k.gradeLevel)+')':'')).join(', ')||tt('noKids')),f.carTag?`<span class="t-label-m muted num">#${esc(f.carTag)}</span>`:'','ed_open',{k:'fam',id:f.id})))||MH.emptyView('search_off',tt('noFamMatch'),'')};
/* student profile */
PG.stu=pg=>{const s=stu(pg.id);if(!s)return backBar(et('a_stu'))+MH.emptyView('person_off',tt('notFound'),'');LD.sens();LD.att();LD.gr();LD.com();let tab=pg.x||'ov';if(tab==='health'&&!canE())tab='ov';const F=fam(s.fam);
 const tabs=[['ov',tt('st_ov')],['fam',tt('st_fam')]];if(canE())tabs.push(['health',tt('st_health')]);tabs.push(['cls',tt('st_cls')],['att',tt('st_att')]);if(s.gradeLevel!=null)tabs.push(['grades',tt('st_grades')]);tabs.push(['beh',tt('st_beh')],['docs',tt('st_docs')]);
 return backBar(esc(s.name),esc(stuLine(s)),E(canE(),btn('tonal','ed_stuDlg','edit',tt('edit'),{id:s.id})))+
 `<div class="card outlined ed_prof">${av(s.name,'ed_avl')}<div style="flex:1;min-width:0"><div class="t-title-l">${esc(s.name)}</div><div class="t-body-m muted">${s.birthDate?et('dobL',{d:fMDY(pd(s.birthDate))})+' \u00b7 ':''}${s.enrolledOn?et('since',{d:fMDY(pd(s.enrolledOn))}):''}</div><div class="ed_meta">${stuProgs(s).map(p=>tg('info',p.name)).join('')}${s.status!=='active'?tg('warn',tt('st_'+s.status)):''}${alertTags(s)}</div></div></div>
 ${SX()&&SX().CU[s.id]?note('gavel',esc(SX().CU[s.id]),'ed_warnn'):''}${tabsH('ed_stab',tabs,tab)}<div id="ed_stp">${({ov:stOv,fam:stFam,health:stHealth,cls:stCls,att:stAtt,grades:stGrades,beh:stBeh,docs:stDocs}[tab]||stOv)(s,F)}</div>`};
const stDocs=s=>docs('student',s.id,tt('stuDocs'),true,tt('stuDocsHelp'));
ACT.ed_stab=d=>{top().x=d.v;render()};
const stOv=(s,F)=>`<div class="cols"><div>${kvs([s.birthDate?['cake',tt('dob'),esc(fMDY(pd(s.birthDate)))]:null,s.gender?['wc',tt('gender'),et(s.gender==='m'?'male':'female')]:null,s.gradeLevel!=null?['class',tt('grade'),esc(gName(s.gradeLevel))]:null,F&&F.address?['home',tt('address'),esc(F.address)]:null,F&&F.carTag?['directions_car',tt('carTag'),'#'+esc(F.carTag)]:null])}</div>
 <div><div class="t-title-s" style="margin:10px 0 8px">${et('notes')}</div>${s.notes?card(`<div class="t-body-m ed_pre">${esc(s.notes)}</div>`):MH.emptyView('sticky_note_2',tt('noNotes'),tt('noNotesSub'))}</div></div>${wfCard('student',s.id,s.name)}`;
const relL=r=>tt('rel_'+r);
function stFam(s,F){const S_=SX();const pk=S_?(S_.PK[s.id]||[]):null;
 return `<section class="section" style="margin-top:0">${secH(et('guardians'),E(canE()&&F,btn('text','ed_gDlg','person_add',tt('addGuardian'),{id:F&&F.id})))}${list((F?F.g:[]).map(g=>row(av(g.name),esc(g.name),esc(relL(g.relation))+(g.phone?` \u00b7 <span dir="ltr">${esc(g.phone)}</span>`:''),'','','',g.email?`<div class="t-body-s muted ed_ell" dir="ltr">${esc(g.email)}</div>`:'')))||MH.emptyView('person_off',tt('noGuardians'),'')}</section>
 <section class="section">${secH(et('emergency'),E(canE(),btn('text','ed_pickDlg','person_add',tt('addPickup'),{id:s.id})))}${pk==null?note('lock',et('needEditPk')):list(pk.map(p=>row(lead('contact_phone','ter',0),esc(p.name),esc(p.relation)+` \u00b7 <span dir="ltr">${esc(p.phone)}</span>`,(p.canPickUp?tg('ok',tt('fPickup')):tg('neutral',tt('emOnly')))+E(canE(),ibtn('ed_pkDel','delete',tt('remove'),{id:p.id})))))||MH.emptyView('contact_phone',tt('noPickup'),tt('noPickupSub'))}</section>
 ${S_?`<section class="section">${secH(et('custodyT'),E(canM(),btn('text','ed_cuDlg','gavel',S_.CU[s.id]?tt('edit'):tt('add'),{id:s.id})))}${S_.CU[s.id]?card(`<div class="t-body-m ed_pre">${esc(S_.CU[s.id])}</div>`):`<div class="t-body-m muted">${et('noCustody')}</div>`}</section>`:''}`}
function stHealth(s){const w_=need('sens');if(w_)return w_;if(!SX())return note('lock',et('healthPriv'));const S_=SX();const h=S_.H[s.id];const I=S_.I[s.id]||{};const m=immStatus(s);
 return `${h?list([h.allergies?row(lead('warning',h.severe?'hi':'md'),esc(h.allergies),tt('allergy'),tg(h.severe?'bad':'neutral',tt(h.severe?'severe':'mild'))):'',h.conditions?row(lead('pulmonology','md'),esc(h.conditions),tt('condition')):'',h.medications?row(lead('medication','pri'),esc(h.medications),tt('medication')):''].filter(Boolean)):''}${!h||(!h.allergies&&!h.conditions&&!h.medications)?note('health_and_safety',et('noAllergyStu')):''}
 <div class="btn-row" style="margin:12px 0">${E(canE(),btn('tonal','ed_hDlg','edit',tt('editHealth'),{id:s.id}))}</div>
 <section class="section">${secH(et('immunizations'),m.ok?tg('ok',tt('complete')):tg('bad',tt('incomplete')))}
 <div class="ed_tbl"><table><thead><tr><th>${et('vaccine')}</th><th class="num">${et('required')}</th><th class="num">${et('onFile')}</th><th></th></tr></thead><tbody>${IMMS.map(([k,n,lab])=>{const req=immReq(s).some(x=>x[0]===k)?n:0;const have=I[k]?I[k].doses:0;
  return `<tr><td>${eL(lab)}${I[k]&&I[k].dueOn?`<div class="t-body-s muted">${et('dueOn',{d:fMD(pd(I[k].dueOn))})}</div>`:''}</td><td class="num">${req||'\u2014'}</td><td class="num">${have}</td><td>${req&&have>=req?tg('ok',tt('complete')):E(canE(),btn('text','ed_immDlg',null,tt('update'),{id:s.id,v:k}))}</td></tr>`}).join('')}</tbody></table></div>
 <div class="t-body-s muted" style="margin-top:8px">${et('immNote')}</div></section>`}
function stCls(s){const ss=stuSecs(s.id);const acSecs=s.gradeLevel!=null?X().sections.filter(x=>isAcad(x)&&x.gradeLevel===s.gradeLevel):[];
 return `${acSecs.length?`<section class="section" style="margin-top:0">${secH(esc(gName(s.gradeLevel)))}${list(acSecs.map(secRow))}</section>`:''}<section class="section">${secH(et('progClasses'),E(canE(),btn('text','ed_secAddDlg','add',tt('addToClass'),{id:s.id})))}${list(ss.map(x=>row(lead(course(x.subject).icon,'ter'),esc(x.name),esc(prog(x.prog)?prog(x.prog).name:''),E(canE(),btn('text','ed_secRemove',null,tt('remove'),{sec:x.id,id:s.id})),'','')))||MH.emptyView('class',tt('noProgClass'),tt('noProgClassSub'))}</section>`}
function stAtt(s){const w_=need('att');if(w_)return w_;const c=attCount(s.id);if(!c.n)return MH.emptyView('fact_check',tt('noAttYet'),tt('noAttYetSub'));const m=AX().day[s.id]||{};const rate=absRate(s.id);
 return statTiles([['check_circle',c.P,tt('ac_P')],['schedule',c.T,tt('ac_T')],['event_busy',c.E,tt('ac_E')],['cancel',c.U,tt('ac_U')]])+`<div class="card" style="margin-top:12px"><div class="section-h"><span class="t-body-m">${et('absRateL')}</span><b class="num">${rate.toFixed(1)}%</b></div>${bar(rate,20,'bad')}</div>
 <section class="section">${secH(et('absences'))}${list(Object.keys(m).sort().reverse().filter(d=>m[d]!=='P').slice(0,20).map(d=>row(`<span class="datebox"><b class="num">${pd(d).getDate()}</b><small>${esc(fMon(pd(d)))}</small></span>`,et('ac_'+m[d]),esc(fWD(pd(d))),tg(ATONE[m[d]],m[d]))))||MH.emptyView('task_alt',tt('noAbs'),'')}</section>`}
function stGrades(s){const w_=need('gr');if(w_)return w_;const term=curTerm();const ss=X().sections.filter(x=>isAcad(x)&&x.gradeLevel===s.gradeLevel);if(!ss.length)return MH.emptyView('grading',tt('noSecGrade'),tt('noSecGradeSub'));
 return list(ss.map(x=>{const p=grade(x.id,s.id,term);return row(lead(course(x.subject).icon,course(x.subject).isl?'ter':'pri'),esc(x.name),x.tch&&staffBy(x.tch)?esc(staffBy(x.tch).name):'',`<b class="num">${esc(mark(x.id,s.id,term))}</b><span class="t-body-s muted num">${p==null?'':Math.round(p)+'%'}</span>`,'ed_open',{k:'gb',id:x.id})}))+
 `<div class="btn-row" style="margin-top:12px">${term?btn('tonal','ed_open','workspace_premium',tt('viewRC'),{k:'rcv',id:s.id,x:term.id}):''}${btn('outlined','ed_open','history_edu',tt('transcript'),{k:'tr',id:s.id})}</div>`}
function stBeh(s){const mer=ready('com')?ready('com').edMerits.filter(m=>m.student.id===s.id):[];const inc=SX()?SX().inc.filter(i=>i.sid===s.id):null;
 return statTiles([['emoji_events',sum(mer.map(m=>m.points)),tt('meritPts')],['report',inc?inc.length:'\u2014',tt('incidents')]])+`<div class="btn-row" style="margin:12px 0">${E(canE(),btn('tonal','ed_meritDlg','emoji_events',tt('addMerit'),{id:s.id})+btn('outlined','ed_incDlg','report',tt('logInc'),{id:s.id}))}</div>`+
 (inc==null?note('lock',et('needEditInc')):'')+(list([...(inc||[]).map(incRow),...mer.map(m=>row(lead('emoji_events','ter'),eL(MCAT[m.category]||P(m.category,m.category)),esc(fMD(pd(m.day))),tg('ok','+'+m.points)))])||MH.emptyView('emoji_events',tt('noBeh'),tt('noBehSub')))}
/* family page */
PG.fam=pg=>{const F=fam(pg.id);if(!F)return backBar(et('families'))+MH.emptyView('person_off',tt('notFound'),'');LD.bill();
 return backBar(esc(famName(F)),esc(F.address||''),E(canE(),btn('outlined','ed_famDlg','edit',tt('edit'),{id:F.id}))+btn('tonal','ed_open','receipt_long',tt('statement'),{k:'stmt',id:F.id}))+
 `<section class="section" style="margin-top:0">${secH(et('children'),E(canE(),btn('text','ed_stuDlg','person_add',tt('addStu'),{fam:F.id})))}${list(F.kids.map(s=>stuRow(s)))||MH.emptyView('child_care',tt('noKids'),'')}</section><section class="section">${secH(et('guardians'),E(canE(),btn('text','ed_gDlg','person_add',tt('addGuardian'),{id:F.id})))}${list(F.g.map(g=>row(av(g.name),esc(g.name),esc(relL(g.relation))+(g.phone?` \u00b7 <span dir="ltr">${esc(g.phone)}</span>`:''))))}</section>
 <section class="section">${secH(et('a_bill'))}${BX()?card(`<div class="section-h"><span>${et('balance')}</span><b class="num t-title-l">${usd(BX().acct(F.id).bal)}</b></div><div class="t-body-m muted">${et('plan_'+F.plan)}</div>`):MH.loadingView()}</section>
 ${wfCard('family',F.id,famName(F))}${docs('family',F.id,tt('famDocs'),true,tt('famDocsHelp'))}`};
/* dialogs */
function stuDlg(id,v,e={},famPre){const s=id?stu(id):null;v=v||(s?{first:s.firstName,last:s.lastName,g:s.gradeLevel??'',gender:s.gender||'',dob:s.birthDate||'',status:s.status,notes:s.notes||'',fam:s.fam}:{fam:famPre||'new',g:'',status:'active'});
 const fams=X().families;openDlg(head(s?et('editStu'):et('addStu'))+`<div class="dlg-body ed_dlg"><div class="form ed_form" style="padding-top:8px"><div class="row2">${tf('ed_sF',tt('firstName'),v.first,{err:e.first,a:'data-autofocus maxlength="80"'})}${tf('ed_sL',tt('lastName'),v.last,{err:e.last,a:'maxlength="80"'})}</div>
 ${s?'':sel('ed_sFam',tt('family'),[['new',tt('newFamilyL')],...fams.map(f=>[f.id,famName(f)])],v.fam)}
 ${!s&&v.fam==='new'?`<div class="row2">${tf('ed_sGn',tt('gName'),v.gn,{err:e.gn,a:'maxlength="120"'})}${tf('ed_sPh',tt('phone'),v.ph,{type:'tel',err:e.ph})}</div>`:''}
 <div class="row2">${sel('ed_sG',tt('grade'),[['',tt('notAcademy')],...GR.map(g=>[g,gName(g)])],v.g,{help:tt('gradeHelp')})}${sel('ed_sGe',tt('gender'),[['',tt('notSaid')],['m',tt('male')],['f',tt('female')]],v.gender)}</div>
 <div class="row2">${tf('ed_sDob',tt('dob'),v.dob,{type:'date',help:tt('optional')})}${sel('ed_sSt',tt('status'),[['active',tt('st_active')],['incoming',tt('st_incoming')],['withdrawn',tt('st_withdrawn')],['graduated',tt('st_graduated')]],v.status)}</div>
 ${s?ta('ed_sN',tt('notes'),v.notes,{help:tt('notesStaff')}):''}</div></div>${foot(cancelB()+btn('filled','ed_stuSave',null,tt('save'),{id:id||''}))}`)}
const stuVals=()=>({first:val('ed_sF'),last:val('ed_sL'),fam:val('ed_sFam'),gn:val('ed_sGn'),ph:val('ed_sPh'),g:val('ed_sG'),gender:val('ed_sGe'),dob:val('ed_sDob'),status:val('ed_sSt'),notes:val('ed_sN')});
ACT.ed_stuDlg=d=>stuDlg(d.id||null,null,{},d.fam);
ACT.ed_stuSave=async(d,el)=>{const v=stuVals(),e={};if(!v.first)e.first=tt('e_name');if(!v.last)e.last=tt('e_name');if(!d.id&&v.fam==='new'){if(!v.gn)e.gn=tt('e_g');if(v.ph&&!phoneOk(v.ph))e.ph=tt('e_ph')}if(Object.keys(e).length)return stuDlg(d.id||null,v,e);
 const g=v.g===''?null:+v.g;
 if(d.id)return save('EdUpdateStudent',{id:d.id,firstName:v.first,lastName:v.last,gradeLevel:g,gender:v.gender||null,birthDate:v.dob||null,status:v.status,notes:v.notes||null},el,tt('stuSaved'));
 let fid=v.fam;el.disabled=true;if(fid==='new'){const r=await MH.mutate('EdCreateFamily',{name:v.last,address:null,carTag:null,plan:g==null?'none':'p10',guardianName:v.gn,relation:'guardian',phone:v.ph||null,email:null},{btn:el});if(!r)return;fid=r.edFamily_insert.id}
 const r2=await save('EdCreateStudent',{familyId:fid,firstName:v.first,lastName:v.last,gradeLevel:g,gender:v.gender||null,birthDate:v.dob||null,status:v.status,enrolledOn:iso(today())},el,tt('stuAdded',{n:v.first}),{icon:'person_add'});
 if(r2&&g==null)setTimeout(()=>{st.stack=[{k:'stu',id:r2.edStudent_insert.id,x:'cls'}];st.area='stu';render()},0)};
function famDlg(id,v,e={}){const F=id?fam(id):null;v=v||(F?{name:F.name,addr:F.address||'',car:F.carTag||'',plan:F.plan}:{plan:'p10'});
 openDlg(head(F?et('editFam'):et('addFam'))+`<div class="dlg-body ed_dlg"><div class="form ed_form" style="padding-top:8px">${tf('ed_faN',tt('famName'),v.name,{err:e.name,a:'data-autofocus maxlength="80"',help:tt('famNameHelp')})}${tf('ed_faA',tt('address'),v.addr,{help:tt('optional')})}
 <div class="row2">${tf('ed_faC',tt('carTag'),v.car,{help:tt('optional')})}${sel('ed_faP',tt('plan'),PLANS.map(k=>[k,tt('plan_'+k)]),v.plan)}</div>
 ${F?'':`<div class="t-title-s">${et('firstGuardian')}</div><div class="row2">${tf('ed_faG',tt('gName'),v.gn,{err:e.gn})}${sel('ed_faR',tt('relationship'),['father','mother','guardian','other'].map(k=>[k,relL(k)]),v.rel||'mother')}</div><div class="row2">${tf('ed_faPh',tt('phone'),v.ph,{type:'tel',err:e.ph})}${tf('ed_faE',tt('email'),v.em,{type:'email',err:e.em,help:tt('optional')})}</div>`}</div></div>${foot(cancelB()+btn('filled','ed_famSave',null,tt('save'),{id:id||''}))}`)}
ACT.ed_famDlg=d=>famDlg(d.id||null);
ACT.ed_famSave=(d,el)=>{const v={name:val('ed_faN'),addr:val('ed_faA'),car:val('ed_faC'),plan:val('ed_faP'),gn:val('ed_faG'),rel:val('ed_faR'),ph:val('ed_faPh'),em:val('ed_faE')},e={};if(!v.name)e.name=tt('e_name');if(!d.id){if(!v.gn)e.gn=tt('e_g');if(v.ph&&!phoneOk(v.ph))e.ph=tt('e_ph');if(!emailOk(v.em))e.em=tt('e_em')}if(Object.keys(e).length)return famDlg(d.id||null,v,e);
 if(d.id)return save('EdUpdateFamily',{id:d.id,name:v.name,address:v.addr||null,carTag:v.car||null,plan:v.plan},el,tt('saved'));
 return save('EdCreateFamily',{name:v.name,address:v.addr||null,carTag:v.car||null,plan:v.plan,guardianName:v.gn,relation:v.rel,phone:v.ph||null,email:v.em||null},el,tt('famAdded'))};
function gDlg(fid,v={},e={}){openDlg(head(et('addGuardian'))+`<div class="dlg-body ed_dlg"><div class="form ed_form" style="padding-top:8px">${tf('ed_gN',tt('fullName'),v.n,{err:e.n,a:'data-autofocus'})}${sel('ed_gR',tt('relationship'),['father','mother','guardian','other'].map(k=>[k,relL(k)]),v.r||'father')}<div class="row2">${tf('ed_gP',tt('phone'),v.p,{type:'tel',err:e.p})}${tf('ed_gE',tt('email'),v.em,{type:'email',err:e.em,help:tt('optional')})}</div></div></div>${foot(cancelB()+btn('filled','ed_gSave',null,tt('save'),{id:fid}))}`)}
ACT.ed_gDlg=d=>gDlg(d.id);
ACT.ed_gSave=(d,el)=>{const v={n:val('ed_gN'),r:val('ed_gR'),p:val('ed_gP'),em:val('ed_gE')},e={};if(!v.n)e.n=tt('e_name');if(v.p&&!phoneOk(v.p))e.p=tt('e_ph');if(!emailOk(v.em))e.em=tt('e_em');if(Object.keys(e).length)return gDlg(d.id,v,e);
 return save('EdAddGuardian',{familyId:d.id,name:v.n,relation:v.r,phone:v.p||null,email:v.em||null},el,tt('saved'))};
function pickDlg(id,v={},e={}){openDlg(head(et('addPickup'))+`<div class="dlg-body ed_dlg"><div class="form ed_form" style="padding-top:8px">${tf('ed_pkN',tt('fullName'),v.n,{err:e.n,a:'data-autofocus'})}${tf('ed_pkR',tt('relationship'),v.r,{err:e.r,help:tt('relHelp')})}${tf('ed_pkP',tt('phone'),v.p,{type:'tel',err:e.p})}${ck('pk_ok',tt('pkAllowed'),v.ok??true)}</div></div>${foot(cancelB()+btn('filled','ed_pkSave',null,tt('save'),{id}))}`)}
ACT.ed_pickDlg=d=>pickDlg(d.id);
ACT.ed_pkSave=(d,el)=>{const v={n:val('ed_pkN'),r:val('ed_pkR'),p:val('ed_pkP'),ok:ckV('pk_ok')},e={};if(!v.n)e.n=tt('e_name');if(!v.r)e.r=tt('e_rel');if(!phoneOk(v.p))e.p=tt('e_ph');if(Object.keys(e).length)return pickDlg(d.id,v,e);
 return save('EdAddPickup',{studentId:d.id,name:v.n,relation:v.r,phone:v.p,canPickUp:v.ok},el,tt('saved'))};
ACT.ed_pkDel=(d,el)=>save('EdRemovePickup',{id:d.id},el,tt('removed'));
function cuDlg(id,e){if(!SX())return;const cur=SX().CU[id]||'';openDlg(head(et('custodyT'))+`<div class="dlg-body ed_dlg">${note('gavel',et('custodyHelp'))}<div class="form ed_form">${ta('ed_cuN',tt('custodyNote'),cur,{err:e})}</div></div>${foot((cur?btn('text','ed_cuClear',null,tt('clear'),{id}):'')+cancelB()+btn('filled','ed_cuSave',null,tt('save'),{id}))}`)}
ACT.ed_cuDlg=d=>cuDlg(d.id);
ACT.ed_cuSave=(d,el)=>{const n=val('ed_cuN');if(!n)return cuDlg(d.id,tt('e_note'));return save('EdSetCustody',{studentId:d.id,note:n},el,tt('saved'))};
ACT.ed_cuClear=(d,el)=>save('EdClearCustody',{studentId:d.id},el,tt('removed'));
function hDlg(id){if(!SX())return;const h=SX().H[id]||{};openDlg(head(et('editHealth'))+`<div class="dlg-body ed_dlg">${note('lock',et('healthPriv'))}<div class="form ed_form">${tf('ed_hA',tt('allergies'),h.allergies||'',{help:tt('allergyHelp')})}${ck('h_sev',tt('severeQ'),!!h.severe)}${tf('ed_hM',tt('medications'),h.medications||'',{help:tt('optional')})}${tf('ed_hC',tt('conditions'),h.conditions||'',{help:tt('optional')})}</div></div>${foot(cancelB()+btn('filled','ed_hSave',null,tt('save'),{id}))}`)}
ACT.ed_hDlg=d=>hDlg(d.id);
ACT.ed_hSave=(d,el)=>save('EdSaveHealth',{studentId:d.id,allergies:val('ed_hA')||null,severe:ckV('h_sev'),medications:val('ed_hM')||null,conditions:val('ed_hC')||null},el,tt('saved'));
function immDlg(id,k,e){if(!SX())return;const I=(SX().I[id]||{})[k]||{};const lab=IMMS.find(x=>x[0]===k);openDlg(head(eL(lab[2]))+`<div class="dlg-body ed_dlg"><div class="form ed_form" style="padding-top:8px">${tf('ed_imD',tt('dosesOnFile'),I.doses??0,{type:'number',err:e,a:'inputmode="numeric" min="0" max="9" data-autofocus',help:tt('requiredN',{n:lab[1]})})}${tf('ed_imDue',tt('nextDue'),I.dueOn||'',{type:'date',help:tt('nextDueHelp')})}</div></div>${foot(cancelB()+btn('filled','ed_immSave',null,tt('save'),{id,v:k}))}`)}
ACT.ed_immDlg=d=>immDlg(d.id,d.v);
ACT.ed_immSave=(d,el)=>{const n=+val('ed_imD');if(!(n>=0&&n<=9)||val('ed_imD')==='')return immDlg(d.id,d.v,tt('e_doses'));return save('EdSetImmunization',{studentId:d.id,vaccine:d.v,doses:n,dueOn:val('ed_imDue')||null},el,tt('doseSaved'),{icon:'vaccines'})};
function secAddDlg(id){const mine=new Set(stuSecs(id).map(x=>x.id));const opts=X().sections.filter(x=>!isAcad(x)&&!mine.has(x.id));
 openDlg(head(et('addToClass'))+`<div class="dlg-body ed_dlg">${opts.length?list(opts.map(x=>`<button class="li st" data-act="ed_secAdd" data-id="${id}" data-sec="${x.id}">${lead(course(x.subject).icon,'ter')}<span class="grow"><div class="t-body-l">${esc(x.name)}</div><div class="t-body-m muted">${esc(prog(x.prog)?prog(x.prog).name:'')} \u00b7 ${et('stuOf',{a:roster(x.id).length,b:x.capacity})}</div></span></button>`)):MH.emptyView('class',tt('noProgClass'),tt('noProgClassAdd'))}</div>`)}
ACT.ed_secAddDlg=d=>secAddDlg(d.id);
ACT.ed_secAdd=(d,el)=>{const x=sec(d.sec);if(roster(x.id).length>=x.capacity){snack(tt('classFull'),'error');return}return save('EdAddToSection',{sectionId:d.sec,studentId:d.id},el,tt('addedToClass',{c:x.name}))};
ACT.ed_secRemove=(d,el)=>save('EdRemoveFromSection',{sectionId:d.sec,studentId:d.id},el,tt('removed'));


/* ---------- academics: programs, classes, grading periods, subjects ---------- */
AV.acad=()=>{const tab=ui('acad','prog');return areaHead('acad','',tt('acadSub'))+tabsK('acad',[['prog',tt('programs')],['sec',tt('sectionsT')],['yr',tt('gradingPeriods')],['crs',tt('courses')]],tab)+({prog:acProgs,sec:acSecs,yr:acYear,crs:acCourses}[tab]||acProgs)()};
function acProgs(){const P_=X().programs;const add=E(canM(),btn('filled','ed_progDlg','add',tt('addProg')));if(!P_.length)return MH.onboardingCard('education')+MH.emptyView('account_tree',tt('noProg'),tt('noProgSub'),E(canM(),`<div class="btn-row">${btn('filled','ed_yearWz','auto_fix_high',tt('yearWz'))}${btn('outlined','ed_progDlg','add',tt('addProg'))}</div>`));
 return `<div class="btn-row" style="margin-bottom:12px">${add}</div><div class="fund-grid">${P_.map(p=>{const ss=X().sections.filter(s=>s.prog===p.id);const n=p.kind==='academy'?acad().length:new Set(ss.flatMap(s=>roster(s.id).map(x=>x.id))).size;
 return `<article class="fund-card"><div class="top">${lead(PKICON[p.kind]||'category','pri')}<div style="min-width:0;flex:1"><div class="t-title-m">${esc(p.name)}</div><div class="t-body-s muted">${et('pk_'+p.kind)}</div></div>${E(canM(),ibtn('ed_progDlg','edit',tt('edit'),{id:p.id}))}</div>${p.schedule?`<div class="meta">${ms('schedule')}${esc(p.schedule)}</div>`:''}<div class="fund-foot"><span class="t-label-l num">${et('nStu',{n})}</span><span class="t-body-s muted" style="margin-inline-start:auto">${et('nSecs',{n:ss.length})}${p.monthlyFeeCents?' \u00b7 '+usd(p.monthlyFeeCents)+et('perMonth'):''}</span></div></article>`}).join('')}</div>`}
function acSecs(){const S_=X().sections;const add=E(canE()&&X().programs.length,btn('filled','ed_secDlg','add',tt('addSec')));
 if(!X().programs.length)return MH.emptyView('class',tt('noSec'),tt('needProg'),E(canM(),btn('filled','ed_progDlg','add',tt('addProg'))));if(!S_.length)return MH.emptyView('class',tt('noSec'),tt('noSecSub'),add);
 const pf=ui('secp','all');return `<div class="ed_tools" style="margin-bottom:12px">${chipsK('secp',[['all',tt('all')],...X().programs.map(p=>[p.id,p.name])],pf)}${add}</div>`+list(S_.filter(s=>pf==='all'||s.prog===pf).sort((a,b)=>(a.gradeLevel??99)-(b.gradeLevel??99)||a.name.localeCompare(b.name)).map(secRow))}
const secRow=s=>row(lead(course(s.subject).icon,isAcad(s)?'pri':'ter'),esc(s.name),[s.tch&&staffBy(s.tch)?esc(staffBy(s.tch).name):et('noTeacher'),s.room?esc(tt('room',{n:s.room})):'',s.period?et('periodN',{n:s.period}):''].filter(Boolean).join(' \u00b7 '),`<span class="t-label-m muted num">${roster(s.id).length}/${s.capacity}</span>`,'ed_open',{k:'sec',id:s.id,a:'acad'});
function acYear(){const T_=X().terms;const add=E(canM(),btn('filled','ed_yearWz','auto_fix_high',tt('yearWz'))+btn('outlined','ed_termDlg','add',tt('addTerm')));if(!T_.length)return MH.emptyView('date_range',tt('noTerms'),tt('noTermsSub'),`<div class="btn-row">${add}</div>`);
 const st_=x=>today()>pd(x.endsOn)?'closed':today()>=pd(x.startsOn)?'cur':'up';
 return `<div class="btn-row" style="margin-bottom:12px">${add}</div>`+list(T_.map(x=>row(lead('date_range',st_(x)==='cur'?'pri':'lo'),esc(x.name)+' \u00b7 '+esc(x.schoolYear),esc(fMD(pd(x.startsOn)))+' \u2013 '+esc(fMDY(pd(x.endsOn))),(x.finalizedAt?tg('ok',tt('finalized'),'lock')+E(canM(),btn('text','ed_reopen',null,tt('reopen'),{id:x.id})):tg({closed:'neutral',cur:'ok',up:'info'}[st_(x)],tt('ts_'+st_(x)))+E(canM()&&st_(x)!=='up',btn('text','ed_closeWz',null,tt('closeShort'),{id:x.id})))+E(canM(),ibtn('ed_termDel','delete',tt('remove'),{id:x.id})))))+
 `<section class="section">${secH(et('gradeScales'))}<div class="grid ed_g2">${card(`<div class="t-title-s">${et('letterScale')}</div><div class="t-body-s muted">${et('letterFor')}</div><div class="ed_scale">${LETTERS.map(([m,l])=>`<span><b>${l}</b> ${m}%+</span>`).join('')}</div>`)}${card(`<div class="t-title-s">${et('sbgScale')}</div><div class="t-body-s muted">${et('sbgFor')}</div>${[4,3,2,1].map(n=>`<div class="t-body-m"><b class="num">${n}</b> \u00b7 ${eL(SBGN[n])}</div>`).join('')}`)}</div></section>`}
const acCourses=()=>note('info',et('crsHelp'))+list(COURSES.filter(c=>c.id!=='OTH').map(c=>row(lead(c.icon,c.isl?'ter':'pri'),eL(c.name),Object.entries(DEFW[c.id]||DEFW.def).map(([k,wt])=>L(CATN[k])+' '+wt+'%').join(' \u00b7 '),c.isl?tg('info',tt('islamicCore')):tg('neutral',tt('coreSubj')))));
/* section page */
PG.sec=pg=>{const s=sec(pg.id);if(!s)return backBar(et('sectionsT'))+MH.emptyView('class',tt('notFound'),'');const r=roster(s.id);const p=prog(s.prog);LD.rec();const cv=RX()?RX().cov.find(c=>c.sec===s.id&&c.day===iso(today())):null;
 return backBar(esc(s.name),esc(p?p.name:'')+(s.tch&&staffBy(s.tch)?' \u00b7 '+esc(staffBy(s.tch).name):''),E(canE(),btn('outlined','ed_secDlg','edit',tt('edit'),{id:s.id})))+
 kvs([['schedule',tt('schedule'),s.period?et('periodN',{n:s.period})+' \u00b7 '+esc(periodTime(s.period)):esc(p&&p.schedule||tt('notScheduled'))],['meeting_room',tt('roomL'),esc(s.room||'\u2014')],['groups',tt('enrolledL'),et('stuOf',{a:r.length,b:s.capacity})]])+(cv?note('person_alert',cv.sub&&staffBy(cv.sub)?et('coveredToday',{n:staffBy(cv.sub).name}):et('needsSubToday'),cv.sub?'':'ed_warnn'):'')+
 `<div class="btn-row" style="margin:8px 0 4px">${E(canE()&&r.length,btn('filled','ed_take','fact_check',tt('takeAtt'),{id:s.id}))}${isAcad(s)?btn('tonal','ed_open','grading',tt('a_gb'),{k:'gb',id:s.id}):''}${E(canE(),btn('outlined','ed_annDlg','campaign',tt('msgParents'),{aud:'section:'+s.id}))}</div>
 <section class="section">${secH(et('roster'),E(canE()&&!isAcad(s),btn('text','ed_rosterDlg','person_add',tt('addStuToClass'),{id:s.id})))}${list(r.map(x=>stuRow(x,E(canE()&&!isAcad(s),btn('text','ed_secRemove',null,tt('remove'),{sec:s.id,id:x.id})))))||MH.emptyView('groups',tt('emptyRoster'),isAcad(s)?tt('emptyRosterAc',{g:gName(s.gradeLevel)}):tt('emptyRosterProg'))}</section>
 ${wfCard('class',s.id,s.name)}${docs('class',s.id,tt('secDocs'),false,tt('secDocsHelp'))}`};
const periodTime=n=>{const b=BELL.find(x=>x[0]==='p'+n);return b?'\u2066'+b[1]+'\u2013'+b[2]+'\u2069':''};
function rosterDlg(id){const s=sec(id);const inS=new Set(roster(id).map(x=>x.id));const opts=active().filter(x=>!inS.has(x.id));
 openDlg(head(et('addStuToClass'))+`<div class="dlg-body ed_dlg"><div class="t-body-m muted">${esc(s.name)}</div>${opts.length?list(opts.map(x=>`<button class="li st" data-act="ed_secAdd" data-id="${x.id}" data-sec="${id}">${av(x.name)}<span class="grow"><div class="t-body-l">${esc(x.name)}</div><div class="t-body-m muted">${esc(stuLine(x))}</div></span></button>`)):MH.emptyView('groups',tt('noStuYet'),tt('noStuSub'))}</div>`)}
ACT.ed_rosterDlg=d=>rosterDlg(d.id);
function progDlg(id,v,e={}){const p=id?prog(id):null;v=v||(p?{n:p.name,k:p.kind,s:p.schedule||'',f:p.monthlyFeeCents/100}:{k:'academy',f:0});
 openDlg(head(p?et('editProg'):et('addProg'))+`<div class="dlg-body ed_dlg"><div class="form ed_form" style="padding-top:8px">${tf('ed_pgN',tt('progName'),v.n,{err:e.n,a:'data-autofocus maxlength="80"',help:tt('progNameHelp')})}${sel('ed_pgK',tt('kind'),PKINDS.map(k=>[k,tt('pk_'+k)]),v.k)}
 ${tf('ed_pgS',tt('schedule'),v.s,{help:tt('schedHelp')})}${tf('ed_pgF',tt('monthlyFee'),v.f,{type:'number',err:e.f,a:'inputmode="decimal" min="0" step="1"',help:tt('feeHelp')})}</div></div>${foot(cancelB()+btn('filled','ed_progSave',null,tt('save'),{id:id||''}))}`)}
ACT.ed_progDlg=d=>{if(!needM())return;progDlg(d.id||null)};
ACT.ed_progSave=(d,el)=>{const v={n:val('ed_pgN'),k:val('ed_pgK'),s:val('ed_pgS'),f:val('ed_pgF')},e={};if(!v.n)e.n=tt('e_name');const f=+v.f;if(v.f===''||!(f>=0))e.f=tt('e_amount0');if(Object.keys(e).length)return progDlg(d.id||null,v,e);
 const vars={name:v.n,kind:v.k,schedule:v.s||null,monthlyFeeCents:cents(f)};return d.id?save('EdUpdateProgram',{id:d.id,...vars},el,tt('saved')):save('EdCreateProgram',vars,el,tt('progAdded'))};
function secDlg(id,v,e={}){const s=id?sec(id):null;const lp=st.ui.lastSec||{};v=v||(s?{p:s.prog,n:s.name,su:s.subject,g:s.gradeLevel??'',t:s.tch||'',r:s.room||'',pe:s.period||'',c:s.capacity}:{p:prog(lp.p)?lp.p:X().programs[0].id,su:lp.su||'MTH',g:lp.g??'',c:lp.c||16});
 const isA=prog(v.p)&&prog(v.p).kind==='academy';
 openDlg(head(s?et('editSec'):et('addSec'))+`<div class="dlg-body ed_dlg"><div class="form ed_form" style="padding-top:8px">${s?'':sel('ed_scP',tt('program'),X().programs.map(p=>[p.id,p.name]),v.p)}
 ${tf('ed_scN',tt('className'),v.n,{err:e.n,a:'data-autofocus maxlength="80"',help:tt('classNameHelp')})}
 ${s?'':`<div class="row2">${sel('ed_scSu',tt('subject'),COURSES.map(c=>[c.id,L(c.name)]),v.su)}${isA?sel('ed_scG',tt('grade'),GR.map(g=>[g,gName(g)]),v.g===''?3:v.g,{help:tt('gradeRoster')}):''}</div>`}
 ${sel('ed_scT',tt('teacher'),[['',tt('noTeacher')],...X().staff.filter(x=>x.active).map(x=>[x.id,x.name])],v.t,{help:X().staff.length?'':tt('noStaffHelp')})}
 <div class="row2">${tf('ed_scR',tt('roomL'),v.r,{help:tt('optional')})}${sel('ed_scPe',tt('period'),[['',tt('notScheduled')],...PER.map(n=>[n,tt('periodN',{n})+' \u00b7 '+periodTime(n)])],v.pe)}</div>
 ${tf('ed_scC',tt('capacity'),v.c,{type:'number',err:e.c,a:'inputmode="numeric" min="1" max="200"'})}</div></div>${foot(cancelB()+btn('filled','ed_secSave',null,tt('save'),{id:id||''}))}`)}
ACT.ed_secDlg=d=>{if(!X().programs.length){snack(tt('needProg'),'error');return}secDlg(d.id||null)};
ACT.ed_secSave=(d,el)=>{const v={p:val('ed_scP'),n:val('ed_scN'),su:val('ed_scSu'),g:val('ed_scG'),t:val('ed_scT'),r:val('ed_scR'),pe:val('ed_scPe'),c:val('ed_scC')},e={};if(!v.n)e.n=tt('e_name');const c=+v.c;if(!(c>=1&&c<=200))e.c=tt('e_cap');
 if(Object.keys(e).length)return secDlg(d.id||null,{...v,p:v.p||(sec(d.id)||{}).prog},e);const pe=v.pe===''?null:+v.pe;
 if(d.id)return save('EdUpdateSection',{id:d.id,name:v.n,teacherId:v.t||null,room:v.r||null,period:pe,capacity:c},el,tt('saved'));
 const isA=prog(v.p)&&prog(v.p).kind==='academy';st.ui.lastSec={p:v.p,su:v.su,g:v.g,c};return save('EdCreateSection',{programId:v.p,name:v.n,subject:v.su,gradeLevel:isA&&v.g!==''?+v.g:null,teacherId:v.t||null,room:v.r||null,period:pe,capacity:c},el,tt('secAdded'))};
function termDlg(v={},e={}){openDlg(head(et('addTerm'))+`<div class="dlg-body ed_dlg"><div class="form ed_form" style="padding-top:8px">${tf('ed_tmN',tt('termName'),v.n,{err:e.n,a:'data-autofocus',help:tt('termNameHelp')})}${tf('ed_tmY',tt('schoolYear'),v.y||schoolYearOf(today()),{err:e.y})}<div class="row2">${tf('ed_tmS',tt('startDate'),v.s,{type:'date',err:e.s})}${tf('ed_tmE',tt('endDate'),v.e,{type:'date',err:e.e})}</div></div></div>${foot(cancelB()+btn('filled','ed_termSave',null,tt('save')))}`)}
ACT.ed_termDlg=()=>{if(!needM())return;termDlg()};
ACT.ed_termSave=(d,el)=>{const v={n:val('ed_tmN'),y:val('ed_tmY'),s:val('ed_tmS'),e:val('ed_tmE')},e={};if(!v.n)e.n=tt('e_name');if(!/^\d{4}-\d{2}$/.test(v.y))e.y=tt('e_year');if(!v.s)e.s=tt('e_date');if(!v.e)e.e=tt('e_date');else if(v.s&&v.e<v.s)e.e=tt('e_end');if(Object.keys(e).length)return termDlg(v,e);
 return save('EdCreateTerm',{name:v.n,schoolYear:v.y,startsOn:v.s,endsOn:v.e},el,tt('termAdded'))};
ACT.ed_termDel=(d,el)=>save('EdDeleteTerm',{id:d.id},el,tt('removed'));
/* ---------- master schedule: built from classes with a grade and a period ---------- */
const gridSecs=()=>X().sections.filter(s=>isAcad(s)&&s.period);
function conflicts(){const out=[];PER.forEach(p=>{const ss=gridSecs().filter(s=>s.period===p);const bt={},br={};ss.forEach(s=>{if(s.tch)(bt[s.tch]=bt[s.tch]||[]).push(s);if(s.room)(br[s.room]=br[s.room]||[]).push(s)});
 for(const k in bt){const g=new Set(bt[k].map(s=>s.gradeLevel));if(bt[k].length>1)out.push({p,kind:'t',who:k,ss:bt[k]})}for(const k in br){if(br[k].length>1&&new Set(br[k].map(s=>s.gradeLevel)).size>1)out.push({p,kind:'r',who:k,ss:br[k]})}});return out}
AV.sch=()=>{const tab=ui('sch','grid');const G=grades().filter(g=>X().sections.some(s=>isAcad(s)&&s.gradeLevel===g));
 if(!G.length)return areaHead('sch','',tt('schSub'))+MH.emptyView('calendar_view_week',tt('noGrid'),tt('noGridSub'),E(canE(),btn('filled','ed_go','add',tt('addSec'),{v:'acad',t:'sec'})));
 const cf=conflicts();return areaHead('sch','',tt('schSub'))+(cf.length?`<div class="ed_conf">${ms('error')}<div class="grow"><div class="t-title-s">${et('confN',{n:cf.length})}</div>${cf.map(c=>`<div class="t-body-m">${et('periodN',{n:c.p})}: ${c.kind==='t'?et('confT',{t:staffBy(c.who)?staffBy(c.who).name:''}):et('confR',{r:c.who})} \u00b7 ${esc(c.ss.map(s=>s.name).join(', '))}</div>`).join('')}</div>${E(canE(),btn('filled','ed_fixDlg','build',tt('fixIt'),{id:cf[0].ss[cf[0].ss.length-1].id}))}</div>`:note('check_circle',et('noConf')))+
 tabsK('sch',[['grid',tt('timetable')],['tch',tt('byTeacher')],['bell',tt('bellSched')]],tab)+({grid:()=>schGrid(G,cf),tch:schTch,bell:schBell}[tab])()};
function schGrid(G,cf){const bad=new Set(cf.flatMap(c=>c.ss.map(s=>s.id)));
 return `<div class="t-body-s muted" style="margin-bottom:8px">${et('gridHelp')}</div><div class="ed_tbl ed_tt"><table><thead><tr><th>${et('period')}</th>${G.map(g=>`<th>${esc(gShort(g))}</th>`).join('')}</tr></thead><tbody>${BELL.map(b=>{if(!/^p\d/.test(b[0]))return `<tr class="ed_brk ${b[0]}"><td class="num">${b[1]}</td><td colspan="${G.length}">${b[0]==='dh'?ms('mosque','sm')+' ':''}${esc(bellName(b[0]))}</td></tr>`;const p=+b[0].slice(1);
  return `<tr><td class="num"><b>${p}</b><div class="t-body-s muted">${b[1]}</div></td>${G.map(g=>{const ss=gridSecs().filter(s=>s.gradeLevel===g&&s.period===p);return `<td>${ss.map(s=>`<button class="ed_cell st ${bad.has(s.id)?'bad':''} c_${s.subject}" data-act="${canE()?'ed_fixDlg':'ed_open'}" data-id="${s.id}" data-k="sec"><b>${esc(s.subject)}</b><span>${s.tch&&staffBy(s.tch)?esc(initials(staffBy(s.tch).name)):''}</span></button>`).join('')}</td>`}).join('')}</tr>`}).join('')}</tbody></table></div>`}
function schTch(){const T_=X().staff.filter(s=>gridSecs().some(x=>x.tch===s.id));if(!T_.length)return MH.emptyView('person',tt('noTchSched'),tt('noTchSchedSub'));const t_=T_.some(s=>s.id===ui('tsel',''))?ui('tsel',''):T_[0].id;
 return `<div class="form ed_form" style="max-width:360px;margin-bottom:12px">${sel('ed_tsel',tt('teacher'),T_.map(s=>[s.id,s.name]),t_)}</div>`+list(PER.map(n=>{const ss=gridSecs().filter(s=>s.tch===t_&&s.period===n);return row(`<span class="ed_pn num">${n}</span>`,ss.length?esc(ss.map(s=>s.name).join(' + ')):et('free'),esc(periodTime(n))+(ss[0]&&ss[0].room?' \u00b7 '+esc(tt('room',{n:ss[0].room})):''),ss.length>1?tg('bad',tt('conflict')):ss.length?'':tg('neutral',tt('prep')))}))}
const schBell=()=>list(BELL.map(b=>row(`<span class="num t-label-l ed_bt1">${b[1]}</span>`,esc(bellName(b[0])),b[2]?esc(b[1]+' \u2013 '+b[2]):'',b[0]==='dh'?tg('info',tt('dhuhrTag'),'mosque'):'')))+`<div class="t-body-s muted" style="margin-top:8px">${et('bellNote')}</div>`;
function fixDlg(id){const s=sec(id);const clash=p=>gridSecs().some(x=>x.id!==s.id&&x.period===p&&((s.tch&&x.tch===s.tch)||(s.room&&x.room===s.room&&x.gradeLevel!==s.gradeLevel)));
 openDlg(head(et('moveClass'))+`<div class="dlg-body ed_dlg"><div class="t-title-m">${esc(s.name)}</div><div class="t-body-m muted">${s.tch&&staffBy(s.tch)?esc(staffBy(s.tch).name)+' \u00b7 ':''}${et('periodN',{n:s.period})}</div><p class="t-body-m">${et('moveHelp')}</p>
 ${list(PER.filter(p=>p!==s.period).map(p=>`<button class="li st" data-act="ed_movePer" data-id="${id}" data-p="${p}"><span class="ed_pn num">${p}</span><span class="grow"><div class="t-body-l">${et('periodN',{n:p})} \u00b7 ${esc(periodTime(p))}</div><div class="t-body-m muted">${esc(gridSecs().filter(x=>x.gradeLevel===s.gradeLevel&&x.period===p).map(x=>x.name).join(', ')||tt('free'))}</div></span>${clash(p)?tg('bad',tt('conflict')):tg('ok',tt('noConflict'))}</button>`))}</div>${foot(btn('text','ed_open',null,tt('openClass'),{k:'sec',id}))}`)}
ACT.ed_fixDlg=d=>fixDlg(d.id);
ACT.ed_movePer=(d,el)=>{const s=sec(d.id);return save('EdUpdateSection',{id:s.id,name:s.name,teacherId:s.tch||null,room:s.room||null,period:+d.p,capacity:s.capacity},el,tt('moved'))};


/* ---------- attendance: daily register by grade (EC 48222), class sessions, chronic absence ---------- */
const attDay=()=>ui('attDay',iso(today()));
AV.att=()=>{const w_=need('att');const tab=ui('att','today');const head_=areaHead('att',E(canE(),btn('filled','ed_take','fact_check',tt('takeAtt'))),tt('attSub'));if(w_)return head_+w_;
 return head_+tabsK('att',[['today',tt('dailyReg')],['ses',tt('sessions')],['chronic',tt('chronic'),chronicList().length],['rep',tt('attReports')]],tab)+({today:attToday,ses:attSes,chronic:attChronic,rep:attRep}[tab])()};
const dayPicker=()=>`<div class="ed_tools" style="margin-bottom:12px"><label class="tf ed_gsel"><input id="ed_attDay" type="date" value="${esc(attDay())}" max="${iso(today())}"><span class="lbl">${et('date')}</span></label><span class="t-body-m muted">${esc(fFull(pd(attDay())))}</span></div>`;
function dayCounts(day){const c={P:0,T:0,E:0,U:0};acad().forEach(s=>{const v=(AX().day[s.id]||{})[day];if(v)c[v]++});return c}
function attToday(){const G=grades().filter(g=>inGrade(g).length);if(!G.length)return MH.emptyView('fact_check',tt('noAcadStu'),tt('noAcadStuSub'));const day=attDay();const c=dayCounts(day);
 return dayPicker()+statTiles([['fact_check',`${G.filter(g=>inGrade(g).some(s=>(AX().day[s.id]||{})[day])).length}/${G.length}`,tt('gradesTaken')],['check_circle',c.P,tt('ac_P')],['schedule',c.T,tt('ac_T')],['event_busy',c.E+c.U,tt('absentL')]])+
 `<section class="section">${secH(et('homerooms'))}${list(G.map(g=>{const r=inGrade(g);const marked=r.filter(s=>(AX().day[s.id]||{})[day]);const ab=marked.filter(s=>'EU'.includes(AX().day[s.id][day])).length;const tk=marked.length>0;
  return `<div class="li">${lead(tk?'task_alt':'pending_actions',tk?'pri':'md')}<span class="grow"><div class="t-body-l">${esc(gName(g))}</div><div class="t-body-m muted">${et('nStu',{n:r.length})}</div><div class="ed_meta" style="margin-top:4px">${tk?tg('ok',tt('presentOf',{a:marked.length-ab,b:r.length})):tg('warn',tt('notTaken'))}</div></span>${E(canE(),btn(tk?'text':'tonal','ed_take',null,tk?tt('edit'):tt('take'),{g}))}</div>`}))}</section>`}
function attSes(){const ss=X().sections.filter(s=>!isAcad(s)&&roster(s.id).length);if(!ss.length)return MH.emptyView('groups',tt('noSes'),tt('noSesSub'));const day=attDay();
 return dayPicker()+list(ss.map(s=>{const m=((AX().ses[s.id]||{})[day])||null;return `<div class="li">${lead(course(s.subject).icon,m?'pri':'md')}<span class="grow"><div class="t-body-l">${esc(s.name)}</div><div class="t-body-m muted ed_ell">${esc(prog(s.prog)?prog(s.prog).schedule||prog(s.prog).name:'')}</div><div class="ed_meta" style="margin-top:4px">${m?tg('ok',tt('taken')):tg('neutral',tt('notTaken'))}</div></span>${E(canE(),btn(m?'text':'tonal','ed_take',null,m?tt('edit'):tt('take'),{id:s.id}))}</div>`}))}
function attChronic(){const th=X().set.chronicPct;const ch=chronicList().sort((a,b)=>absRate(b.id)-absRate(a.id));
 return card(`<div class="section-h"><div><div class="t-title-m">${et('threshold')}</div><div class="t-body-m muted">${et('thrHelp',{p:th})}</div></div>${E(canM(),btn('text','ed_go','tune',tt('change'),{v:'bill',t:'set'}))}</div>`)+
 `<section class="section">${secH(et('chronicN',{n:ch.length}))}${list(ch.map(s=>{const c=attCount(s.id);return row(av(s.name),esc(s.name)+' \u00b7 '+esc(gName(s.gradeLevel)),et('absBreak',{e:c.E,u:c.U,n:c.n}),`<b class="num">${absRate(s.id).toFixed(1)}%</b>`,'ed_open',{k:'stu',id:s.id,x:'att'})}))||MH.emptyView('task_alt',tt('noChronic'),tt('noChronicSub'))}</section>`}
function attRep(){const G=grades().filter(g=>inGrade(g).length);const tot=acad().map(s=>attCount(s.id));const N=sum(tot.map(x=>x.n));if(!N)return MH.emptyView('bar_chart',tt('noAttYet'),tt('noAttYetSub'));
 const rows=G.map(g=>{const c=inGrade(g).map(s=>attCount(s.id));const n=sum(c.map(x=>x.n)),pr=sum(c.map(x=>x.P+x.T));return[gName(g),n?pr/n*100:0,100,'']});
 return statTiles([['percent',(sum(tot.map(x=>x.P+x.T))/N*100).toFixed(1)+'%',tt('ytdRate')],['event_busy',sum(tot.map(x=>x.E)),tt('ac_E')],['cancel',sum(tot.map(x=>x.U)),tt('ac_U')],['schedule',sum(tot.map(x=>x.T)),tt('ac_T')]])+
 `<section class="section">${secH(et('rateByGrade'))}${card(hbars(rows,v=>v.toFixed(1)+'%'))}</section><section class="section">${secH(et('register'))}${card(`<div class="t-body-m">${et('regHelp')}</div><div class="btn-row" style="margin-top:12px">${btn('tonal','ed_print','print',tt('printReg'))}</div>`)}</section>`}
/* take attendance dialog: g = homeroom (daily register), id = class session */
function attDlg(o){const isG=o.g!=null&&o.g!=='';const r=isG?inGrade(+o.g):roster(o.id);const title=isG?gName(+o.g):sec(o.id).name;const day=attDay();
 const cur=isG?Object.fromEntries(r.map(s=>[s.id,(AX().day[s.id]||{})[day]])):(((AX().ses[o.id]||{})[day])||{});
 openDlg(head(et('takeAtt'))+`<div class="dlg-body ed_dlg"><div class="t-title-m">${esc(title)}</div><div class="t-body-m muted">${esc(fDay(pd(day)))}${isG?' \u00b7 '+et('dailyReg'):''}</div>
 <div class="ed_atttop"><span class="t-label-l num" id="ed_attSum"></span>${btn('text','ed_allP','done_all',tt('allPresent'))}</div>
 <div id="ed_attList">${r.map(s=>`<div class="ed_attrow"><span class="ed_attn">${av(s.name,'ed_av32')}<span class="ed_ell">${esc(s.name)}</span>${SX()&&SX().H[s.id]&&SX().H[s.id].severe?ms('warning','sm ed_red'):''}</span>${seg('a_'+s.id,[['P',tt('ac_P')],['T',tt('ac_T')],['E',tt('excused')],['U',tt('unexcused')]],cur[s.id]||'P')}</div>`).join('')}</div></div>
 ${foot(cancelB()+btn('filled','ed_saveAtt',null,tt('saveAtt'),isG?{g:o.g}:{id:o.id}))}`);attSum()}
function attSum(){const e=$('#ed_attSum');if(!e)return;const v=[...document.querySelectorAll('#ed_attList .ed_seg .on')].map(b=>b.dataset.v);e.textContent=tt('attCount',{p:v.filter(x=>x==='P').length,t:v.filter(x=>x==='T').length,a:v.filter(x=>'EU'.includes(x)).length})}
function pickDlgAtt(){const G=grades().filter(g=>inGrade(g).length);const ss=X().sections.filter(s=>!isAcad(s)&&roster(s.id).length);
 openDlg(head(et('takeAtt'))+`<div class="dlg-body ed_dlg">${!G.length&&!ss.length?MH.emptyView('groups',tt('noStuYet'),tt('noStuSub')):`<p class="t-body-m muted" style="margin-top:0">${et('pickCls')}</p>${G.length?`<div class="t-title-s" style="margin:8px 0">${et('homerooms')}</div>${list(G.map(g=>row(lead('school','pri'),esc(gName(g)),et('nStu',{n:inGrade(g).length}),'','ed_take',{g})))}`:''}
 ${ss.length?`<div class="t-title-s" style="margin:16px 0 8px">${et('sessions')}</div>${list(ss.map(s=>row(lead(course(s.subject).icon,'ter'),esc(s.name),esc(prog(s.prog)?prog(s.prog).name:''),'','ed_take',{id:s.id})))}`:''}`}</div>`)}
ACT.ed_take=d=>{if(!ready('att')){LD.att();snack(tt('loadingAtt'),'hourglass_empty');return}if(d.g!=null&&d.g!=='')return attDlg({g:d.g});if(d.id)return attDlg({id:d.id});pickDlgAtt()};
ACT.ed_allP=()=>{document.querySelectorAll('#ed_attList .ed_seg').forEach(g=>g.querySelectorAll('button').forEach(b=>{b.classList.toggle('on',b.dataset.v==='P');b.setAttribute('aria-checked',b.dataset.v==='P')}));attSum()};
ACT.ed_saveAtt=async(d,el)=>{const isG=d.g!=null&&d.g!=='';const r=isG?inGrade(+d.g):roster(d.id);const day=attDay();const g=dg();const codes=r.map(s=>[s,segV('a_'+s.id)||'P']);el.disabled=true;let n=0,err=null;
 for(const [s,code] of codes){try{await MH.db.m('EdMarkAttendance',{studentId:s.id,day,scope:isG?'day':d.id,code});n++}catch(e){err=e;break}}
 refresh();if(err){el.disabled=false;snack(tt('partSaved',{n,m:codes.length,e:err.message||tt('err')}),'error');render();return}closeOwn(g);snack(tt('attSaved',{n}),'fact_check');render()};



/* ---------- gradebook: categories and weights, assignments, scores with flags ---------- */
const FLAGS=['none','late','missing','exempt'];
const pctTxt=p=>p==null?'\u2014':Math.round(p)+'%';
const isSbg=s=>!!s&&s.gradeLevel!=null&&s.gradeLevel<=2;
const isHzSec=s=>!!s&&!!prog(s.prog)&&prog(s.prog).kind==='hifz';
const gbSecs=()=>X().sections.filter(s=>isAcad(s)||(!isHzSec(s)&&!(prog(s.prog)&&prog(s.prog).kind==='academy')));
const acadSecs=gbSecs;
const gbGroup=s=>isAcad(s)?String(s.gradeLevel):'p'+s.prog;
const gbGroupL=k=>k[0]==='p'?(prog(k.slice(1))||{name:'\u2014'}).name:gName(+k);
/* the classes that appear on a student's report card */
const rcSecs=s=>[...(s.gradeLevel!=null?X().sections.filter(x=>isAcad(x)&&x.gradeLevel===s.gradeLevel):[]),...stuSecs(s.id).filter(x=>!isAcad(x)&&!isHzSec(x))];
AV.gb=()=>{const w_=need('gr');const head_=areaHead('gb','',tt('gbSub'));if(w_)return head_+w_;const ss=gbSecs();
 if(!ss.length)return head_+MH.emptyView('grading',tt('noAcSec'),tt('noAcSecSub'),E(canE(),btn('filled','ed_go','add',tt('addSec'),{v:'acad',t:'sec'})));
 const G=[...new Set(ss.map(gbGroup))].sort((a,b)=>(a[0]==='p')-(b[0]==='p')||(+a)-(+b)||gbGroupL(a).localeCompare(gbGroupL(b)));const g=G.includes(String(ui('gbg','')))?String(ui('gbg','')):G[0];const term=curTerm();
 return head_+(term?'':note('info',et('noTermNote')))+`<div style="margin-bottom:12px">${chipsK('gbg',G.map(x=>[x,gbGroupL(x)]),g)}</div>`+
 list(ss.filter(s=>gbGroup(s)===g).map(s=>{const r=roster(s.id);const ps=r.map(x=>grade(s.id,x.id,term)).filter(x=>x!=null);const mi=asgIn(s.id,term).reduce((n,a)=>n+r.filter(x=>((GX().sc[a.id]||{})[x.id]||{}).flag==='missing').length,0);
  return row(lead(course(s.subject).icon,course(s.subject).isl?'ter':'pri'),esc(s.name),(s.tch&&staffBy(s.tch)?esc(staffBy(s.tch).name)+' \u00b7 ':'')+et('classAvg',{p:ps.length?pctTxt(avg(ps)):'\u2014'}),mi?tg('bad',tt('nMissing',{n:mi})):tg('ok',tt('noneMissing')),'ed_open',{k:'gb',id:s.id})}))};
PG.gb=pg=>{const w_=need('gr');const s=sec(pg.id);if(!s)return backBar(et('a_gb'))+MH.emptyView('grading',tt('notFound'),'');const sub=esc(s.tch&&staffBy(s.tch)?staffBy(s.tch).name:'')+(isSbg(s)?' \u00b7 '+et('sbgScale'):'');
 const bb=backBar(esc(s.name),sub,E(canE(),btn('filled','ed_asgDlg','add',tt('newAsg'),{id:s.id})));if(w_)return bb+w_;
 const T_=X().terms;const term=T_.find(x=>x.id===ui('gbt',''))||curTerm();const tab=ui('gbtab','sheet');
 return bb+(T_.length?`<div class="ed_tools" style="margin-bottom:8px">${seg('gbt',[...T_.map(x=>[x.id,x.name]),['all',tt('wholeYear')]],ui('gbt','')==='all'?'all':term?term.id:'all')}</div>`:note('info',et('noTermNote')))+
 tabsK('gbtab',[['sheet',tt('scoresheet')],['asg',tt('assignments')],['cat',tt('categories')],['fin',tt('finalGrades')],['com',tt('rcComments')]],tab)+({sheet:gbSheet,asg:gbAsg,cat:gbCat,fin:gbFin,com:gbCom}[tab]||gbSheet)(s,ui('gbt','')==='all'?null:term)};
SEGH.gbt=v=>{st.ui.gbt=v;render()};
const emptyR=s=>MH.emptyView('groups',tt('emptyRoster'),isAcad(s)?tt('emptyRosterAc',{g:gName(s.gradeLevel)}):tt('emptyRosterProg'));
function gbSheet(s,term){const A=asgIn(s.id,term);const r=roster(s.id);if(!r.length)return emptyR(s);
 if(!A.length)return MH.emptyView('assignment',tt('noAsg'),tt('noAsgSub'),E(canE(),btn('filled','ed_asgDlg','add',tt('newAsg'),{id:s.id})));const sbg=isSbg(s);
 const lk=A.map(a=>lockTerm(a.due)).find(Boolean);
 return `${lk?note('lock',et('lockedNote',{t:lk.name})):''}<div class="t-body-s muted" style="margin-bottom:8px">${et(canE()?'sheetHelp':'sheetView')}</div><div class="ed_tbl ed_sheet"><table><thead><tr><th class="ed_stk">${et('student')}</th><th class="num">${et('termGrade')}</th>${A.map(a=>`<th title="${esc(a.title)}"><div class="ed_ah1">${eL(CATN[a.category]||P(a.category,a.category))}</div><div>${esc(a.title)}</div><div class="t-body-s muted num">${esc(fMD(a.due))} \u00b7 ${a.points}</div></th>`).join('')}</tr></thead>
 <tbody>${r.map(x=>{const p=grade(s.id,x.id,term);return `<tr><td class="ed_stk"><button class="ed_link2 st" data-act="ed_open" data-k="stu" data-id="${x.id}" data-x="grades">${esc(x.name)}</button></td><td class="num"><b>${esc(sbg?String(sbgOf(p)):letter(p))}</b> <span class="muted">${pctTxt(p)}</span></td>${A.map(a=>{const c=(GX().sc[a.id]||{})[x.id];const f=c?c.flag:'';const ed=canE()&&!lockTerm(a.due);
  return `<td><button class="ed_sc st ${f&&f!=='none'?'f_'+f[0]:''}" data-act="${ed?'ed_score':'ed_noop'}" data-id="${s.id}" data-a="${a.id}" data-s="${x.id}" aria-label="${esc(x.name)}, ${esc(a.title)}" ${ed?'':'disabled'}>${c?(f==='exempt'?'EX':f==='missing'?'M':esc(c.score??'\u2014'))+(f==='late'?'<sup>L</sup>':''):'\u2014'}</button></td>`}).join('')}</tr>`}).join('')}</tbody></table></div>
 <div class="ed_legend" style="margin-top:8px"><span><i class="ed_sw f_m"></i>${et('flag_missing')}</span><span><i class="ed_sw f_l"></i>${et('flag_late')}</span><span><i class="ed_sw f_e"></i>${et('flag_exempt')}</span></div>`}
const gbAsg=(s,term)=>list(asgIn(s.id,term).map(a=>{const r=roster(s.id);const sub=r.filter(x=>{const c=(GX().sc[a.id]||{})[x.id];return c&&c.flag!=='missing'}).length;return row(lead(a.due>today()?'assignment':'assignment_turned_in',a.due>today()?'lo':'pri'),esc(a.title),eL(CATN[a.category]||P(a.category,a.category))+' \u00b7 '+et('dueOn',{d:fMD(a.due)})+' \u00b7 '+et('ptsN',{n:a.points}),(a.due>today()?tg('info',tt('upcomingT')):`<span class="t-label-m num muted">${et('scoredN',{a:sub,b:r.length})}</span>`)+E(canM()&&!lockTerm(a.due),ibtn('ed_asgDel','delete',tt('remove'),{id:a.id})))}))||MH.emptyView('assignment',tt('noAsg'),tt('noAsgSub'),E(canE(),btn('filled','ed_asgDlg','add',tt('newAsg'),{id:s.id})));
const gbCat=s=>{const W_=weightsOf(s);return card(`${Object.entries(W_).map(([c,wt])=>`<div class="ed_wrow"><span class="t-body-l">${eL(CATN[c]||P(c,c))}</span><span class="ed_wbar">${bar(wt,100)}</span><b class="num">${wt}%</b></div>`).join('')}<div class="section-h" style="margin-top:12px"><span class="t-body-m muted">${et('wTotal',{n:sum(Object.values(W_))})}</span>${E(canE(),btn('tonal','ed_wDlg','tune',tt('editWeights'),{id:s.id}))}</div>`)};
function gbFin(s,term){const r=roster(s.id);if(!r.length)return emptyR(s);const sbg=isSbg(s);const ps=r.map(x=>grade(s.id,x.id,term));const dist={};ps.forEach(p=>{if(p==null)return;const k=sbg?String(sbgOf(p)):letter(p)[0];dist[k]=(dist[k]||0)+1});const keys=sbg?['4','3','2','1']:['A','B','C','D','F'];
 return card(hbars(keys.map(k=>[sbg?k+' \u00b7 '+L(SBGN[k]):k,dist[k]||0,r.length,'']),v=>v))+`<section class="section">${list(r.map((x,i)=>row(av(x.name),esc(x.name),pctTxt(ps[i]),`<b class="num t-title-m">${esc(sbg?String(sbgOf(ps[i])):letter(ps[i]))}</b>`)))}</section>`}
function scoreDlg(id,aid,sid,e){const a=GX().asg.find(x=>x.id===aid),c=(GX().sc[aid]||{})[sid]||{score:null,flag:'none',comment:''};const s=stu(sid);
 openDlg(head(et('scoreInsp'))+`<div class="dlg-body ed_dlg"><div class="t-title-m">${esc(s.name)}</div><div class="t-body-m muted">${esc(a.title)} \u00b7 ${et('ptsN',{n:a.points})}</div><div class="form ed_form" style="padding-top:16px">
 ${tf('ed_scS',tt('scoreOf',{n:a.points}),c.score??'',{type:'number',err:e,a:'inputmode="decimal" min="0" data-autofocus',help:tt('scoreHelp')})}<div><div class="t-label-l" style="margin-bottom:8px">${et('flag')}</div>${seg('scf',FLAGS.map(f=>[f,tt('flag_'+f)]),c.flag||'none')}</div>${ta('ed_scC',tt('comment'),c.comment||'',{help:tt('commentHelp')})}</div></div>${foot(cancelB()+btn('filled','ed_scSave',null,tt('save'),{id,a:aid,s:sid}))}`)}
ACT.ed_score=d=>scoreDlg(d.id,d.a,d.s);
ACT.ed_noop=()=>{};
ACT.ed_scSave=(d,el)=>{const a=GX().asg.find(x=>x.id===d.a);const f=segV('scf'),raw=val('ed_scS');let s=raw===''?null:+raw;
 if(f==='missing')s=0;else if(f==='exempt')s=null;else if(raw===''||!(s>=0&&s<=a.points*1.2))return scoreDlg(d.id,d.a,d.s,tt('e_score2',{n:a.points}));
 return save('EdSetScore',{assignmentId:d.a,dueOn:a.dueOn,studentId:d.s,score:s,flag:f,comment:val('ed_scC')||null},el,tt('scoreSaved'))};
function asgDlg(id,v={},e={}){const s=sec(id);const W_=weightsOf(s);openDlg(head(et('newAsg'))+`<div class="dlg-body ed_dlg"><div class="t-body-m muted">${esc(s.name)}</div><div class="form ed_form" style="padding-top:12px">${tf('ed_aN',tt('title'),v.n,{err:e.n,a:'data-autofocus maxlength="120"'})}
 <div class="row2">${sel('ed_aC',tt('category'),Object.keys(W_).map(c=>[c,L(CATN[c]||P(c,c))+' \u00b7 '+W_[c]+'%']),v.c||Object.keys(W_)[0])}${tf('ed_aP',tt('points'),v.p??10,{type:'number',err:e.p,a:'inputmode="numeric" min="1"'})}</div>${tf('ed_aD',tt('dueDate'),v.d||iso(addDays(today(),7)),{type:'date',err:e.d})}</div></div>${foot(cancelB()+btn('filled','ed_asgSave',null,tt('assign'),{id}))}`)}
ACT.ed_asgDlg=d=>{const id=d.id||(acadSecs()[0]||{}).id;if(!id){snack(tt('noAcSec'),'error');return}if(!ready('gr')){LD.gr();snack(tt('loadingAtt'),'hourglass_empty');return}asgDlg(id)};
ACT.ed_asgSave=(d,el)=>{const v={n:val('ed_aN'),c:val('ed_aC'),p:val('ed_aP'),d:val('ed_aD')},e={};if(!v.n)e.n=tt('e_title');if(!(+v.p>0))e.p=tt('e_pts');if(!v.d)e.d=tt('e_date');else if(lockTerm(pd(v.d)))e.d=tt('e_dueLocked',{t:lockTerm(pd(v.d)).name});if(Object.keys(e).length)return asgDlg(d.id,v,e);
 return save('EdCreateAssignment',{sectionId:d.id,title:v.n,category:v.c,points:Math.round(+v.p),dueOn:v.d},el,tt('asgSaved'),{icon:'assignment'})};
ACT.ed_asgDel=(d,el)=>{const a=GX().asg.find(x=>x.id===d.id);if(!a)return;return save('EdDeleteAssignment',{id:d.id,dueOn:a.dueOn},el,tt('removed'))};
function wDlg(id,e){const W_=weightsOf(sec(id));const cats=Object.keys(CATN);openDlg(head(et('editWeights'))+`<div class="dlg-body ed_dlg"><p class="t-body-m muted" style="margin-top:0">${et('wHelp')}</p><div class="form ed_form">${cats.map(c=>tf('ed_w_'+c,L(CATN[c])+' (%)',W_[c]??0,{type:'number',a:'inputmode="numeric" min="0" max="100"'})).join('')}${e?`<div class="ed_err">${esc(e)}</div>`:''}</div></div>${foot(cancelB()+btn('filled','ed_wSave',null,tt('save'),{id}))}`)}
ACT.ed_wDlg=d=>wDlg(d.id);
ACT.ed_wSave=(d,el)=>{const cats=Object.keys(CATN);const v=cats.map(c=>+val('ed_w_'+c));const t_=sum(v);if(v.some(x=>!(x>=0))||t_!==100)return wDlg(d.id,tt('e_weights',{n:t_}));const W_={};cats.forEach((c,i)=>{if(v[i]>0)W_[c]=v[i]});return save('EdSetWeights',{id:d.id,weights:W_},el,tt('weightsSaved'))};
/* ---------- report cards, progress reports and transcripts, generated from real grades ---------- */
/* comment bank: short, specific stock sentences a teacher can insert and then edit (modeled on SIS comment banks) */
const CBANK=[['pos',P('Works hard and participates every class.','\u064a\u062c\u062a\u0647\u062f \u0648\u064a\u0634\u0627\u0631\u0643 \u0641\u064a \u0643\u0644 \u062d\u0635\u0629.')],['pos',P('Shows excellent adab with teachers and classmates.','\u064a\u062a\u062d\u0644\u0649 \u0628\u0623\u062f\u0628 \u0631\u0641\u064a\u0639 \u0645\u0639 \u0627\u0644\u0645\u0639\u0644\u0645\u064a\u0646 \u0648\u0627\u0644\u0632\u0645\u0644\u0627\u0621.')],['pos',P('Explains their thinking clearly.','\u064a\u0634\u0631\u062d \u0637\u0631\u064a\u0642\u0629 \u062a\u0641\u0643\u064a\u0631\u0647 \u0628\u0648\u0636\u0648\u062d.')],
 ['grow',P('Making steady progress this grading period.','\u064a\u062d\u0631\u0632 \u062a\u0642\u062f\u0645\u064b\u0627 \u0645\u0637\u0651\u0631\u062f\u064b\u0627 \u0641\u064a \u0647\u0630\u0647 \u0627\u0644\u0641\u062a\u0631\u0629.')],['grow',P('Next step: review the work before turning it in.','\u0627\u0644\u062e\u0637\u0648\u0629 \u0627\u0644\u062a\u0627\u0644\u064a\u0629: \u0645\u0631\u0627\u062c\u0639\u0629 \u0627\u0644\u0639\u0645\u0644 \u0642\u0628\u0644 \u062a\u0633\u0644\u064a\u0645\u0647.')],['grow',P('Reading at home every day will help.','\u0633\u062a\u0641\u064a\u062f\u0647 \u0627\u0644\u0642\u0631\u0627\u0621\u0629 \u0627\u0644\u064a\u0648\u0645\u064a\u0629 \u0641\u064a \u0627\u0644\u0628\u064a\u062a.')],
 ['con',P('Please help with turning in homework on time.','\u0646\u0631\u062c\u0648 \u0627\u0644\u0645\u0633\u0627\u0639\u062f\u0629 \u0641\u064a \u062a\u0633\u0644\u064a\u0645 \u0627\u0644\u0648\u0627\u062c\u0628\u0627\u062a \u0641\u064a \u0645\u0648\u0639\u062f\u0647\u0627.')],['con',P('Needs to focus during lessons.','\u064a\u062d\u062a\u0627\u062c \u0625\u0644\u0649 \u0627\u0644\u062a\u0631\u0643\u064a\u0632 \u0623\u062b\u0646\u0627\u0621 \u0627\u0644\u062f\u0631\u0648\u0633.')],['con',P('Please meet with the teacher to make a plan.','\u0646\u0631\u062c\u0648 \u0645\u0642\u0627\u0628\u0644\u0629 \u0627\u0644\u0645\u0639\u0644\u0645 \u0644\u0648\u0636\u0639 \u062e\u0637\u0629.')]];
const RATE=[4,3,2,1];
const rateL=n=>n?n+' \u00b7 '+L(SBGN[n]):'\u2014';
AV.rc=()=>{const w_=need('gr','att','rec');const head_=areaHead('rc','',tt('rcSub'));if(w_)return head_+w_;const tab=ui('rc','rc');
 if(!X().terms.length)return head_+MH.emptyView('date_range',tt('noTerms'),tt('noTermsSub'),E(canM(),btn('filled','ed_go','add',tt('addTerm'),{v:'acad',t:'yr'})));
 return head_+tabsK('rc',[['rc',tt('reportCards')],['pr',tt('progressReps')],['tr',tt('transcripts')]],tab)+({rc:rcList,pr:prList,tr:trList}[tab])()};
const rcTerm=()=>X().terms.find(x=>x.id===ui('rct',''))||curTerm();
const rcDone=(sid,term)=>{const ss=rcSecs(stu(sid));return ss.length&&ss.every(x=>{const e=RX().entry(sid,x.id,term.id);return e&&e.comment})};
function rcList(){const T_=X().terms;const term=rcTerm();const G=grades().filter(g=>inGrade(g).length);const PS=gbSecs().filter(s=>!isAcad(s)&&roster(s.id).length);
 if(!G.length&&!PS.length)return MH.emptyView('groups',tt('noRcStu'),tt('noRcStuSub'));
 const grp=(lbl,stus,data)=>{const done=stus.filter(s=>rcDone(s.id,term)).length;return `<div class="li">${lead('workspace_premium','pri')}<span class="grow"><div class="t-body-l">${esc(lbl)}</div><div class="t-body-m muted">${et('nStu',{n:stus.length})}</div><div class="ed_meta">${done===stus.length?tg('ok',tt('commentsDone')):tg('warn',tt('commentsN',{a:done,b:stus.length}))}</div></span>${btn('text','ed_rcPick',null,tt('preview'),{...data,t:term.id})}</div>`};
 return `<div class="ed_tools" style="margin-bottom:12px">${seg('rct',T_.map(x=>[x.id,x.name]),term.id)}${term.finalizedAt?tg('ok',tt('finalizedOn',{d:fMD(new Date(term.finalizedAt))}),'lock'):E(canM(),btn('tonal','ed_closeWz','task_alt',tt('closePeriod'),{id:term.id}))}</div>${note('info',et('rcPubSoon'))}`+
 (G.length?`<div class="t-title-s" style="margin:4px 0 8px">${et('a_rcAc')}</div>`+list(G.map(g=>grp(gName(g),inGrade(g),{g}))):'')+
 (PS.length?`<div class="t-title-s" style="margin:16px 0 8px">${et('progClassesRc')}</div>`+list(PS.map(s=>grp(s.name,roster(s.id),{p:s.id}))):'')}
SEGH.rct=v=>{st.ui.rct=v;render()};
function prList(){const term=curTerm();const r=active().map(s=>{const ss=rcSecs(s);return{s,mi:ss.flatMap(x=>asgIn(x.id,term).filter(a=>((GX().sc[a.id]||{})[s.id]||{}).flag==='missing')),low:ss.filter(x=>{const p=grade(x.id,s.id,term);return p!=null&&p<70})}}).filter(x=>x.mi.length||x.low.length);
 return note('trending_up',et('prHelp'))+(list(r.map(x=>row(av(x.s.name),esc(x.s.name)+' \u00b7 '+esc(stuLine(x.s)),(x.mi.length?et('nMissing',{n:x.mi.length}):'')+(x.low.length?(x.mi.length?' \u00b7 ':'')+et('belowC',{c:x.low.map(c=>c.name).join(', ')}):''),tg(x.low.length?'bad':'warn',x.low.length?tt('atRisk'):tt('missingWork')),'ed_open',{k:'rcv',id:x.s.id,x:term?term.id:''})))||MH.emptyView('task_alt',tt('noAtRisk'),tt('noAtRiskSub')))}
/* session attendance (program classes) for a student, used on program report cards */
const sesCount=(sid,secIds)=>{const A=AX();const c={P:0,T:0,E:0,U:0,n:0};if(!A)return c;secIds.forEach(id=>{const m=A.ses[id]||{};for(const d in m){const v=m[d][sid];if(v){c[v]++;c.n++}}});return c};
function rcHtml(sid,termId){const s=stu(sid);const term=X().terms.find(x=>x.id===termId)||curTerm();const ss=rcSecs(s);const yr=X().terms.filter(x=>x.schoolYear===term.schoolYear);
 const c=s.gradeLevel!=null?attCount(sid):sesCount(sid,ss.map(x=>x.id));const R_=RX();const ent=x=>R_?R_.entry(sid,x.id,term.id):null;
 const rows=ss.map(x=>{const e=ent(x);return `<tr><td><b>${esc(x.name)}</b><div class="t-body-s muted">${esc(x.tch&&staffBy(x.tch)?staffBy(x.tch).name:'')}</div></td>${yr.map(t_=>`<td class="num">${pd(t_.startsOn)<=pd(term.startsOn)?esc(mark(x.id,sid,t_)):''}</td>`).join('')}<td class="num">${e&&e.conduct?e.conduct:'\u2014'}</td><td class="num">${e&&e.effort?e.effort:'\u2014'}</td></tr>`}).join('');
 const coms=ss.map(x=>[x,ent(x)]).filter(([,e])=>e&&e.comment);
 const H=ready('hz')&&hzStu().some(x=>x.id===sid)?HX():null;
 return `<div class="ed_rc"><div class="ed_rch">${lead('mosque','pri')}<div><div class="t-title-m">${esc(MH.org?MH.org.name:'')}</div><div class="t-body-s muted">${esc([MH.org&&MH.org.city,MH.org&&MH.org.region].filter(Boolean).join(', '))}</div></div><div class="ed_rct"><div class="t-title-s">${et('reportCard')}</div><div class="t-body-s muted">${esc(term.schoolYear)} \u00b7 ${esc(term.name)}</div></div></div>
 <div class="ed_rcinfo">${kvs([['person',tt('student'),esc(s.name)],s.gradeLevel!=null?['class',tt('grade'),esc(gName(s.gradeLevel))]:['class',tt('program'),esc(stuProgs(s).map(p=>p.name).join(', ')||'\u2014')],['event',tt('asOf'),esc(fMDY(today()<pd(term.endsOn)?today():pd(term.endsOn)))]])}</div>
 ${ss.length?`<div class="ed_tbl"><table><thead><tr><th>${et('course')}</th>${yr.map(t_=>`<th class="num">${esc(t_.name)}</th>`).join('')}<th class="num">${et('conduct')}</th><th class="num">${et('effort')}</th></tr></thead><tbody>${rows}</tbody></table></div>`:MH.emptyView('grading',tt('noSecGrade'),'')}
 <div class="t-body-s muted" style="margin:6px 0 4px">${et('rateKey')}: ${RATE.map(n=>n+' = '+L(SBGN[n])).join(' \u00b7 ')}</div>${today()<=pd(term.endsOn)?`<div class="t-body-s muted">${et('inProg')}</div>`:''}
 ${coms.length?`<div class="t-title-s" style="margin:16px 0 4px">${et('tComments')}</div>${coms.map(([x,e])=>`<div class="ed_rccm"><div class="t-label-l">${esc(x.name)}</div><div class="t-body-m ed_pre">${esc(e.comment)}</div></div>`).join('')}`:''}
 <div class="grid ed_g3" style="margin-top:12px">${card(`<div class="t-label-m muted">${et('a_att')}</div><div class="t-body-m num">${c.n?et('attLine',{p:c.P,t:c.T,a:c.E+c.U}):et('noAttYet')}</div>`,'')}${H?card(`<div class="t-label-m muted">${et('a_hz')}</div><div class="t-body-m num">${et('juzOf2',{n:H.juz(sid).size})}${H.tests(sid)[0]?' \u00b7 '+et('juzX',{n:H.tests(sid)[0].juz})+' '+esc(tt('res_'+H.tests(sid)[0].result)):''}</div>`,''):''}</div>
 <div class="ed_sig"><div><span></span>${et('teacherSig')}</div><div><span></span>${et('principalSig')}</div><div><span></span>${et('parentSig')}</div></div></div>`}
PG.rcv=pg=>{const w_=need('gr','att','rec');LD.hz();const s=stu(pg.id);if(!s)return backBar(et('reportCard'))+MH.emptyView('person_off',tt('notFound'),'');const bb=backBar(esc(s.name),et('reportCard'),btn('tonal','ed_print','print',tt('print')));if(w_)return bb+w_;if(!X().terms.length)return bb+MH.emptyView('date_range',tt('noTerms'),tt('noTermsSub'));return bb+rcHtml(pg.id,pg.x)};
ACT.ed_rcPick=d=>{const S=d.p?roster(d.p):inGrade(+d.g);openDlg(head(et('preview'))+`<div class="dlg-body ed_dlg">${list(S.map(s=>row(av(s.name),esc(s.name),'',rcDone(s.id,X().terms.find(x=>x.id===d.t)||curTerm())?tg('ok',tt('commentsDone')):tg('warn',tt('noComment')),'ed_open',{k:'rcv',id:s.id,x:d.t})))}</div>`)};
/* gradebook tab: the teacher writes report card comments and conduct and effort ratings for this class */
function gbCom(s,term){if(!term)return note('info',et('pickTermCom'));const r=roster(s.id);if(!r.length)return emptyR(s);const w_=need('rec');if(w_)return w_;const ed=canE()&&!term.finalizedAt;
 return `${term.finalizedAt?note('lock',et('lockedNote',{t:term.name})):''}<div class="t-body-s muted" style="margin-bottom:8px">${et(ed?'comHelp':'sheetView')} \u00b7 ${esc(term.name)}</div>`+list(r.map(x=>{const e=RX().entry(x.id,s.id,term.id);
  return row(av(x.name),esc(x.name)+' \u00b7 '+esc(mark(s.id,x.id,term)),e&&e.comment?esc(e.comment.length>90?e.comment.slice(0,90)+'\u2026':e.comment):et('noComment'),e&&(e.conduct||e.effort)?`<span class="t-label-m num muted">${et('conduct')} ${e.conduct||'\u2014'} \u00b7 ${et('effort')} ${e.effort||'\u2014'}</span>`:'',ed?'ed_rcEntry':'',{id:s.id,s:x.id,t:term.id})}))}
function rcEntryDlg(secId,sid,termId){const e=RX().entry(sid,secId,termId)||{};const x=stu(sid);const p=grade(secId,sid,X().terms.find(t_=>t_.id===termId));
 openDlg(head(et('rcComment'))+`<div class="dlg-body ed_dlg"><div class="t-title-m">${esc(x.name)}</div><div class="t-body-m muted">${esc(sec(secId).name)} \u00b7 ${esc(mark(secId,sid,X().terms.find(t_=>t_.id===termId)))}${p!=null?' \u00b7 '+Math.round(p)+'%':''}</div>
 <div class="form ed_form" style="padding-top:12px">${ta('ed_rcC',tt('comment'),e.comment||'',{help:tt('rcComHelp')})}
 <div><div class="t-label-l" style="margin-bottom:6px">${et('cbank')}</div><div class="chips ed_cbank">${CBANK.map(([k,txt],i)=>`<button type="button" class="chip st" data-act="ed_cbank" data-i="${i}">${ms(k==='pos'?'thumb_up':k==='grow'?'trending_up':'flag','sm')}${eL(txt)}</button>`).join('')}</div></div>
 <div><div class="t-label-l" style="margin-bottom:6px">${et('conduct')}</div>${seg('rcCo',[...RATE.map(n=>[String(n),String(n)]),['',tt('notRated')]],e.conduct?String(e.conduct):'')}</div>
 <div><div class="t-label-l" style="margin-bottom:6px">${et('effort')}</div>${seg('rcEf',[...RATE.map(n=>[String(n),String(n)]),['',tt('notRated')]],e.effort?String(e.effort):'')}</div>
 <div class="t-body-s muted">${RATE.map(n=>n+' = '+L(SBGN[n])).join(' \u00b7 ')}</div></div></div>${foot(cancelB()+btn('filled','ed_rcEntrySave',null,tt('save'),{id:secId,s:sid,t:termId}))}`)}
ACT.ed_rcEntry=d=>rcEntryDlg(d.id,d.s,d.t);
ACT.ed_cbank=d=>{const e=$('#ed_rcC');if(!e)return;const txt=L(CBANK[+d.i][1]);e.value=(e.value.trim()?e.value.trim()+' ':'')+txt;e.focus()};
ACT.ed_rcEntrySave=(d,el)=>{const c=val('ed_rcC');if(c.length>1500){const e=$('#ed_rcC');e.closest('.tf').classList.add('err');const h=e.closest('.tf').querySelector('.help');if(h)h.textContent=tt('e_long15');return}
 const co=segV('rcCo'),ef=segV('rcEf');return save('EdSaveReportEntry',{studentId:d.s,sectionId:d.id,termId:d.t,comment:c||null,conduct:co?+co:null,effort:ef?+ef:null},el,tt('comSaved',{n:stu(d.s).firstName}),{icon:'edit_note'})};

const trList=()=>note('history_edu',et('trHelp'))+(list(acad().filter(s=>s.gradeLevel>=6).map(s=>stuRow(s,btn('text','ed_open',null,tt('transcript'),{k:'tr',id:s.id}))))||MH.emptyView('history_edu',tt('noMs'),tt('noMsSub')));
function trHtml(sid){const s=stu(sid);const ss=X().sections.filter(x=>isAcad(x)&&x.gradeLevel===s.gradeLevel);const yrs=[...new Set(X().terms.map(t_=>t_.schoolYear))];
 return `<div class="ed_rc"><div class="ed_rch">${lead('mosque','pri')}<div><div class="t-title-m">${esc(MH.org?MH.org.name:'')}</div></div><div class="ed_rct"><div class="t-title-s">${et('transcript')}</div><div class="t-body-s muted">${et('unofficial')}</div></div></div>
 ${kvs([['person',tt('student'),esc(s.name)],s.birthDate?['cake',tt('dob'),esc(fMDY(pd(s.birthDate)))]:null,s.enrolledOn?['event',tt('since2'),esc(fMDY(pd(s.enrolledOn)))]:null])}
 ${yrs.map(y=>{const T_=X().terms.filter(t_=>t_.schoolYear===y);return `<div class="t-title-s" style="margin:16px 0 6px">${esc(gName(s.gradeLevel))} \u00b7 ${esc(y)}</div><div class="ed_tbl"><table><thead><tr><th>${et('course')}</th>${T_.map(t_=>`<th class="num">${esc(t_.name)}</th>`).join('')}<th class="num">${et('final')}</th></tr></thead><tbody>${ss.map(x=>{const ps=T_.map(t_=>pd(t_.startsOn)<=today()?grade(x.id,sid,t_):null);const f=ps.filter(p=>p!=null);
  return `<tr><td>${esc(x.name)}</td>${ps.map(p=>`<td class="num">${letter(p)}</td>`).join('')}<td class="num"><b>${f.length?letter(avg(f)):'\u2014'}</b></td></tr>`}).join('')}</tbody></table></div>`}).join('')}
 <div class="t-body-s muted" style="margin-top:8px">${et('trNote')}</div><div class="ed_sig"><div><span></span>${et('registrarSig')}</div></div></div>`}
PG.tr=pg=>{const w_=need('gr');const s=stu(pg.id);if(!s)return backBar(et('transcript'))+MH.emptyView('person_off',tt('notFound'),'');const bb=backBar(esc(s.name),et('transcript'),btn('tonal','ed_print','print',tt('print')));if(w_)return bb+w_;if(!X().terms.length)return bb+MH.emptyView('date_range',tt('noTerms'),tt('noTermsSub'));return bb+trHtml(pg.id)};


/* ---------- behavior: incidents (Edit and above), merits, follow-up ---------- */
function incRow(i){const s=stu(i.sid);return row(lead(i.severity==='major'?'report':'flag',i.severity==='major'?'hi':'md'),eL(BCAT[i.category]||P(i.category,i.category))+' \u00b7 '+esc(s?s.name:''),esc(fMD(pd(i.day)))+' \u00b7 '+eL(BLOC[i.location]||P(i.location,i.location))+' \u00b7 '+eL(BACT[i.action]||P(i.action,i.action)),`${i.status==='open'?tg('warn',tt('open')):tg('neutral',tt('closedT'))}${i.parentNotified?'':tg('bad',tt('notNotified'))}`,'ed_incView',{id:i.id})}
AV.beh=()=>{const w_=need('com');const head_=areaHead('beh',E(canE(),btn('tonal','ed_meritDlg','emoji_events',tt('addMerit'))+btn('filled','ed_incDlg','report',tt('logInc'))),tt('behSub'));if(w_)return head_+w_;
 const tab=ui('beh',canE()?'inc':'mer');const tabs=canE()?[['inc',tt('incidents')],['fol',tt('followUps')],['mer',tt('merits')]]:[['mer',tt('merits')]];
 return head_+(canE()?'':note('lock',et('needEditInc')))+tabsK('beh',tabs,tab)+({inc:behInc,fol:behFol,mer:behMer}[tab]||behMer)()};
function behInc(){const w_=need('sens');if(w_)return w_;const I=SX().inc;if(!I.length)return MH.emptyView('report',tt('noInc'),tt('noIncSub'));
 const open=I.filter(i=>i.status==='open');return statTiles([['report',open.length,tt('openInc')],['notifications_off',I.filter(i=>!i.parentNotified).length,tt('notNotified')]])+`<div style="height:12px"></div>`+list(I.map(incRow))}
function behFol(){const w_=need('sens');if(w_)return w_;const F=SX().inc.filter(i=>i.followUp);if(!F.length)return MH.emptyView('checklist',tt('noFol'),tt('noFolSub'));
 return list(F.map(i=>row(lead(i.followUpDone?'task_alt':'pending_actions',i.followUpDone?'pri':'md'),esc(i.followUp),esc(stu(i.sid)?stu(i.sid).name:'')+' \u00b7 '+esc(fMD(pd(i.day))),i.followUpDone?tg('ok',tt('done')):tg('warn',tt('open')),'ed_incView',{id:i.id})))}
function behMer(){const M=ready('com').edMerits;if(!M.length)return MH.emptyView('emoji_events',tt('noMerits'),tt('noMeritsSub'),E(canE(),btn('filled','ed_meritDlg','emoji_events',tt('addMerit'))));
 const by={};M.forEach(m=>by[m.student.id]=(by[m.student.id]||0)+m.points);const topS=Object.entries(by).filter(([sid])=>stu(sid)).sort((a,b)=>b[1]-a[1]).slice(0,10);const mx=topS[0]?topS[0][1]:1;
 return `<div class="cols"><section class="section" style="margin-top:0">${secH(et('topMerits'))}${card(hbars(topS.map(([sid,p])=>[stu(sid).name,p,mx,'']),v=>v))}</section><section class="section" style="margin-top:0">${secH(et('recentM'))}${list(M.slice(0,15).map(m=>row(lead('emoji_events','ter'),esc(stu(m.student.id)?stu(m.student.id).name:'')+' \u00b7 '+eL(MCAT[m.category]||P(m.category,m.category)),esc(fMD(pd(m.day))),tg('ok','+'+m.points))))}</section></div>`}
const stuOpts=g=>(g==='p'?active().filter(s=>s.gradeLevel==null):inGrade(+g)).map(s=>[s.id,s.name]);
const gradeOpts=()=>[...grades().filter(g=>inGrade(g).length).map(g=>[g,gName(g)]),...(active().some(s=>s.gradeLevel==null)?[['p',tt('progOnly')]]:[])];
function pickStudentFields(pfx,v){const G=gradeOpts();if(!G.length)return null;v.g=v.g??(v.sid&&stu(v.sid)?String(stu(v.sid).gradeLevel??'p'):String(G[0][0]));const opts=stuOpts(v.g);v.sid=v.sid&&opts.some(o=>o[0]===v.sid)?v.sid:(opts[0]||[])[0];
 return `<div class="row2">${sel('ed_'+pfx+'G',tt('grade'),G,v.g)}${sel('ed_'+pfx+'S',tt('student'),opts,v.sid)}</div>`}
function incDlg(v={},e={}){const pf=pickStudentFields('i',v);if(!pf){snack(tt('noStuYet'),'error');return}
 openDlg(head(et('logInc'))+`<div class="dlg-body ed_dlg">${note('lock',et('incPriv'))}<div class="form ed_form" style="padding-top:8px">${pf}
 <div>${seg('itype',[['minor',tt('minor')],['major',tt('major')]],v.type||'minor')}</div><div class="row2">${sel('ed_iC',tt('category'),Object.keys(BCAT).map(k=>[k,L(BCAT[k])]),v.cat||'dis')}${sel('ed_iL',tt('location'),Object.keys(BLOC).map(k=>[k,L(BLOC[k])]),v.loc||'cls')}</div>
 ${tf('ed_iDay',tt('date'),v.day||iso(today()),{type:'date'})}${ta('ed_iD',tt('whatHappened'),v.desc,{err:e.desc,help:tt('factsOnly')})}${sel('ed_iA',tt('actionTaken'),Object.keys(BACT).map(k=>[k,L(BACT[k])]),v.act||'war')}
 ${tf('ed_iF',tt('followUp'),v.fol,{help:tt('optional')})}${ck('i_notify',tt('parentNotifiedQ'),v.notify??false)}</div></div>${foot(cancelB()+btn('filled','ed_incSave',null,tt('save')))}`)}
const incVals=()=>({g:val('ed_iG'),sid:val('ed_iS'),type:segV('itype'),cat:val('ed_iC'),loc:val('ed_iL'),day:val('ed_iDay'),desc:val('ed_iD'),act:val('ed_iA'),fol:val('ed_iF'),notify:ckV('i_notify')});
ACT.ed_incDlg=d=>incDlg({sid:d.id});
ACT.ed_incSave=(d,el)=>{const v=incVals();if(!v.desc)return incDlg(v,{desc:tt('e_desc')});return save('EdLogIncident',{studentId:v.sid,day:v.day||iso(today()),category:v.cat,severity:v.type||'minor',location:v.loc,description:v.desc,action:v.act,parentNotified:v.notify,followUp:v.fol||null},el,tt('incSaved'),{icon:'report'})};
function incView(id){if(!SX())return;const i=SX().inc.find(x=>x.id===id);const s=stu(i.sid);
 openDlg(head(eL(BCAT[i.category]||P(i.category,i.category)))+`<div class="dlg-body ed_dlg"><div class="ed_meta" style="margin-bottom:8px">${tg(i.severity==='major'?'bad':'warn',tt(i.severity))}${i.status==='open'?tg('warn',tt('open')):tg('neutral',tt('closedT'))}${i.parentNotified?tg('ok',tt('parentNotified')):tg('bad',tt('notNotified'))}</div>
 ${kvs([['person',tt('student'),esc(s?s.name:'')],['event',tt('date'),esc(fFull(pd(i.day)))],['place',tt('location'),eL(BLOC[i.location]||P(i.location,i.location))],['gavel',tt('actionTaken'),eL(BACT[i.action]||P(i.action,i.action))]])}<div class="t-body-m ed_pre card" style="margin:8px 0">${esc(i.description)}</div>
 ${E(canE(),`<div class="t-title-s" style="margin:12px 0 4px">${et('followUps')}</div>${ck('i_pn',tt('parentNotifiedQ'),i.parentNotified)}${i.followUp?ck('i_fd',tt('folDone',{t:i.followUp}),i.followUpDone):''}`)}</div>
 ${E(canE(),foot((i.status==='open'?btn('outlined','ed_incSet',null,tt('closeInc'),{id,s:'closed'}):btn('outlined','ed_incSet',null,tt('reopen'),{id,s:'open'}))+btn('filled','ed_incSet',null,tt('save'),{id,s:i.status})))}`)}
ACT.ed_incView=d=>incView(d.id);
ACT.ed_incSet=(d,el)=>{const i=SX().inc.find(x=>x.id===d.id);return save('EdUpdateIncident',{id:d.id,parentNotified:ckV('i_pn'),followUpDone:i.followUp?ckV('i_fd'):false,status:d.s},el,d.s==='closed'?tt('incClosed'):tt('saved'))};
function meritDlg(v={}){const pf=pickStudentFields('m',v);if(!pf){snack(tt('noStuYet'),'error');return}
 openDlg(head(et('addMerit'))+`<div class="dlg-body ed_dlg"><div class="form ed_form" style="padding-top:8px">${pf}${sel('ed_mC',tt('reason'),Object.keys(MCAT).map(k=>[k,L(MCAT[k])]),v.cat||'adb')}<div><div class="t-label-l" style="margin-bottom:8px">${et('points')}</div>${seg('mpts',[['1','+1'],['2','+2'],['3','+3']],v.pts||'1')}</div></div></div>${foot(cancelB()+btn('filled','ed_meritSave',null,tt('add')))}`)}
ACT.ed_meritDlg=d=>meritDlg({sid:d.id});
ACT.ed_meritSave=(d,el)=>{const sid=val('ed_mS');return save('EdAddMerit',{studentId:sid,day:iso(today()),category:val('ed_mC'),points:+segV('mpts')},el,tt('meritSaved',{n:stu(sid).firstName}),{icon:'emoji_events'})};


/* ---------- Hifz: juz memorized, sabaq / sabqi / manzil lessons, juz tests, milestones ---------- */
const qL=q=>q&&QUAL[q]?L(QUAL[q]):'\u2014';const qTone=q=>q==='nw'?'warn':'ok';
function HX(){return memo('hz',ready('hz'),h=>{const juz={},les={},tests={};h.edHifzJuzRows.forEach(r=>(juz[r.student.id]=juz[r.student.id]||new Set()).add(r.juz));h.edHifzLessons.forEach(l=>(les[l.student.id]=les[l.student.id]||[]).push(l));h.edHifzTests.forEach(x=>(tests[x.student.id]=tests[x.student.id]||[]).push(x));
 return{juz:id=>juz[id]||new Set(),les:id=>les[id]||[],tests:id=>tests[id]||[]}})}
const surSet=id=>{const s=new Set();HX().juz(id).forEach(j=>{const x=JUZ_SUR[j];if(x)for(let a=x[0];a<=x[1];a++)s.add(a)});return s};
AV.hz=()=>{const w_=need('hz');const head_=areaHead('hz',E(canE()&&hzStu().length,btn('filled','ed_hzLog','edit_note',tt('logLesson'))),tt('hzSub'));if(w_)return head_+w_;const S=hzStu();
 if(!hzSections().length)return head_+MH.emptyView('auto_stories',tt('noHzClass'),tt('noHzClassSub'),E(canM(),btn('filled','ed_go','add',tt('addProg'),{v:'acad',t:'prog'})));
 if(!S.length)return head_+MH.emptyView('auto_stories',tt('noHzStu'),tt('noHzStuSub'),E(canE(),btn('filled','ed_open','person_add',tt('addStuToClass'),{k:'sec',id:hzSections()[0].id,a:'acad'})));
 const tab=ui('hz','stu');return head_+statTiles([['groups',S.length,tt('hzStudents')],['menu_book',sum(S.map(s=>HX().juz(s.id).size)),tt('juzTotal')],['edit_note',S.filter(s=>HX().les(s.id).some(l=>l.day===iso(today()))).length,tt('loggedToday')],['military_tech',sum(S.map(s=>HX().tests(s.id).length)),tt('juzTests')]])+
 tabsK('hz',[['stu',tt('students')],['tests',tt('juzTests')],['miles',tt('milestones')]],tab)+({stu:hzList,tests:hzTests,miles:hzMiles}[tab])(S)};
const hzList=S=>note('info',et('hzTerms'))+list(S.map(s=>{const l=HX().les(s.id)[0];const n=HX().juz(s.id).size;return row(av(s.name),esc(s.name),l?`${et('sabaq')}: ${esc(surN(l.sabaqSurah))} ${l.sabaqFrom}\u2013${l.sabaqTo}${l.sabqiJuz?' \u00b7 '+et('sabqi')+': '+et('juzX',{n:l.sabqiJuz}):''}${l.manzilJuz?' \u00b7 '+et('manzil')+': '+et('juzX',{n:l.manzilJuz}):''}`:et('noLessons'),`<b class="num">${et('juzOf2',{n})}</b>${l?tg(qTone(l.sabaqQuality),qL(l.sabaqQuality)):''}`,'ed_open',{k:'hz',id:s.id},`<div class="ed_bar">${bar(n,30)}</div>`)}));
const hzTests=S=>list(S.flatMap(s=>HX().tests(s.id).map(x=>({s,x}))).sort((a,b)=>b.x.day.localeCompare(a.x.day)).map(({s,x})=>row(lead('military_tech',x.result==='pass'?'pri':'md'),esc(s.name)+' \u00b7 '+et('juzX',{n:x.juz}),esc(fMD(pd(x.day)))+(x.examiner?' \u00b7 '+esc(x.examiner):''),`<b class="num">${x.score}</b>${tg(x.result==='pass'?'ok':'warn',tt('res_'+x.result))}`,'ed_open',{k:'hz',id:s.id})))||MH.emptyView('military_tech',tt('noTests'),tt('noTestsSub'));
const hzMiles=S=>list(S.flatMap(s=>MILES.filter(([n])=>HX().juz(s.id).size>=n).map(([n,t_])=>({s,t:L(t_)}))).map(m=>row(lead('flag','pri'),esc(m.t),esc(m.s.name))))||MH.emptyView('flag',tt('noMiles'),tt('noMilesSub'));
PG.hz=pg=>{const w_=need('hz');const s=stu(pg.id);if(!s)return backBar(et('a_hz'))+MH.emptyView('person_off',tt('notFound'),'');const bb=backBar(esc(s.name),et('hifzProg'),E(canE(),btn('filled','ed_hzLog','edit_note',tt('logLesson'),{id:s.id})));if(w_)return bb+w_;
 const J=HX().juz(s.id),L_=HX().les(s.id),T_=HX().tests(s.id);const l=L_[0];const nx=MILES.find(([n])=>J.size<n);
 return bb+statTiles([['menu_book',`${J.size}/30`,tt('juzMem')],['bookmark',`${surSet(s.id).size}/114`,tt('surMem')],['military_tech',T_.length,tt('juzTests')],['flag',nx?tt('nextMile',{n:nx[0]}):tt('khatm'),tt('nextMileL')]])+
 `<div class="grid ed_g3" style="margin-top:16px">${card(`<div class="t-label-m muted">${et('sabaqL')}</div>${l?`<div class="t-title-m">${esc(surN(l.sabaqSurah))}</div><div class="t-body-m num">${et('ayahs',{a:l.sabaqFrom,b:l.sabaqTo})}</div>`:`<div class="t-body-m muted">${et('noLessons')}</div>`}`)}${card(`<div class="t-label-m muted">${et('sabqiL')}</div><div class="t-title-m">${l&&l.sabqiJuz?et('juzX',{n:l.sabqiJuz}):'\u2014'}</div><div class="t-body-m muted">${et('sabqiHelp')}</div>`)}${card(`<div class="t-label-m muted">${et('manzilL')}</div><div class="t-title-m">${l&&l.manzilJuz?et('juzX',{n:l.manzilJuz}):'\u2014'}</div><div class="t-body-m muted">${et('manzilHelp')}</div>`)}</div>
 ${hzChart(s.id)}<section class="section">${secH(et('juzMap'))}<div class="t-body-m muted" style="margin:-4px 0 8px">${et(canE()?'juzHelp':'juzView')}</div><div class="ed_juz">${Array.from({length:30},(_,i)=>i+1).map(n=>`<button class="st ${J.has(n)?'on':''} ${T_.some(x=>x.juz===n&&x.result==='pass')?'tested':''}" data-act="${canE()?'ed_juz':'ed_noop'}" data-id="${s.id}" data-n="${n}" aria-pressed="${J.has(n)}" aria-label="${et('juzX',{n})}" ${canE()?'':'disabled'}><span class="num">${n}</span></button>`).join('')}</div><div class="ed_legend" style="margin-top:8px"><span><i class="ed_sw jz"></i>${et('memorized')}</span><span><i class="ed_sw jt"></i>${et('testedPass')}</span></div></section>
 <section class="section">${secH(et('juzTests'),E(canE(),btn('tonal','ed_testDlg','military_tech',tt('recordTest'),{id:s.id})))}${list(T_.map(x=>row(lead('military_tech',x.result==='pass'?'pri':'md'),et('juzX',{n:x.juz}),esc(fMDY(pd(x.day)))+(x.examiner?' \u00b7 '+esc(x.examiner):''),`<b class="num">${x.score}/100</b>${tg(x.result==='pass'?'ok':'warn',tt('res_'+x.result))}`)))||MH.emptyView('military_tech',tt('noTests'),tt('noTestsSub'))}</section>
 <section class="section">${secH(et('milestones'))}${list(MILES.filter(([n])=>J.size>=n).map(([n,t_])=>row(lead('flag','pri'),eL(t_),et('reached'))))||MH.emptyView('flag',tt('noMiles'),tt('noMilesSub'))}</section>
 <section class="section">${secH(et('tNotes'))}${list(L_.map(l=>row(`<span class="datebox"><b class="num">${pd(l.day).getDate()}</b><small>${esc(fMon(pd(l.day)))}</small></span>`,`${et('sabaq')}: ${esc(surN(l.sabaqSurah))} ${l.sabaqFrom}\u2013${l.sabaqTo} \u00b7 ${esc(qL(l.sabaqQuality))}`,(l.sabqiJuz?`${et('sabqi')}: ${et('juzX',{n:l.sabqiJuz})} \u00b7 ${esc(qL(l.sabqiQuality))} \u00b7 `:'')+(l.manzilJuz?`${et('manzil')}: ${et('juzX',{n:l.manzilJuz})} \u00b7 ${esc(qL(l.manzilQuality))}`:''),'','','',l.note?`<div class="t-body-m ed_pre">${esc(l.note)}</div>`:'')))||MH.emptyView('edit_note',tt('noLessons'),tt('noLessonsSub'))}</section>`};
ACT.ed_juz=(d,el)=>{const on=!HX().juz(d.id).has(+d.n);return save(on?'EdAddJuz':'EdRemoveJuz',{studentId:d.id,juz:+d.n},el,tt(on?'juzOn':'juzOff',{n:d.n}),{icon:'menu_book'})};
const jOpts=()=>Array.from({length:30},(_,i)=>[i+1,tt('juzX',{n:i+1})]);
function hzDlg(sid,v={},e={}){const ids=hzStu().map(s=>s.id);if(!ids.length){snack(tt('noHzStu'),'error');return}sid=sid||v.sid||ids[0];const l=HX().les(sid)[0];
 v.s=v.s||(l?l.sabaqSurah:78);const same=l&&+v.s===l.sabaqSurah;v.f=v.f??(same?Math.min(l.sabaqTo+1,AYAT[v.s-1]):1);v.t=v.t??Math.min(+v.f+9,AYAT[v.s-1]);
 openDlg(head(et('logLesson'))+`<div class="dlg-body ed_dlg"><div class="form ed_form" style="padding-top:8px">${sel('ed_hSid',tt('student'),ids.map(i=>[i,stu(i).name]),sid)}
 <div class="t-title-s">${et('sabaqLong')}</div>${sel('ed_hS',tt('surah'),SUR_EN.map((_,i)=>[i+1,`${i+1}. ${surN(i+1)}`]),v.s,{help:tt('ayahCount',{n:AYAT[v.s-1]})})}
 <div class="row2">${tf('ed_hF',tt('fromAyah'),v.f,{type:'number',err:e.f,a:'inputmode="numeric" min="1"'})}${tf('ed_hT',tt('toAyah'),v.t,{type:'number',err:e.t,a:'inputmode="numeric" min="1"'})}</div>
 <div>${seg('q',[['ex',qL('ex')],['gd',qL('gd')],['nw',qL('nw')]],v.q||'gd')}</div>
 <div class="t-title-s">${et('sabqiLong')}</div><div class="row2">${sel('ed_hQ',tt('juz'),[['',tt('none')],...jOpts()],v.sq??(l&&l.sabqiJuz||''))}<div>${seg('sq',[['ex',qL('ex')],['gd',qL('gd')],['nw',qL('nw')]],v.sqq||'gd')}</div></div>
 <div class="t-title-s">${et('manzilLong')}</div><div class="row2">${sel('ed_hM',tt('juz'),[['',tt('none')],...jOpts()],v.mz??(l&&l.manzilJuz||''))}<div>${seg('mq',[['ex',qL('ex')],['gd',qL('gd')],['nw',qL('nw')]],v.mq||'gd')}</div></div>
 ${ta('ed_hN',tt('tNote'),v.note,{help:tt('optional')})}</div></div>${foot(cancelB()+btn('filled','ed_saveHz',null,tt('saveLesson'),{sid}))}`)}
const hzVals=()=>({sid:val('ed_hSid'),s:+val('ed_hS'),f:val('ed_hF'),t:val('ed_hT'),q:segV('q'),sq:val('ed_hQ'),sqq:segV('sq'),mz:val('ed_hM'),mq:segV('mq'),note:val('ed_hN')});
ACT.ed_hzLog=d=>{if(!ready('hz')){LD.hz();snack(tt('loadingAtt'),'hourglass_empty');return}hzDlg(d.id)};
ACT.ed_saveHz=(d,el)=>{const v=hzVals(),e={};const max=AYAT[v.s-1],f=+v.f,to=+v.t;if(!(f>=1&&f<=max))e.f=tt('e_ayah',{n:max,s:surN(v.s)});if(!(to>=1&&to<=max))e.t=tt('e_ayah',{n:max,s:surN(v.s)});else if(f&&to<f)e.t=tt('e_order');
 if(Object.keys(e).length)return hzDlg(v.sid,v,e);
 return save('EdLogHifzLesson',{studentId:v.sid,day:iso(today()),sabaqSurah:v.s,sabaqFrom:f,sabaqTo:to,sabaqQuality:v.q||'gd',sabqiJuz:v.sq?+v.sq:null,sabqiQuality:v.sq?v.sqq:null,manzilJuz:v.mz?+v.mz:null,manzilQuality:v.mz?v.mq:null,note:v.note||null},el,tt('lessonSaved',{s:stu(v.sid).firstName}),{icon:'edit_note'})};
function testDlg(sid,v={},e={}){openDlg(head(et('recordTest'))+`<div class="dlg-body ed_dlg"><div class="t-body-m muted">${esc(stu(sid).name)}</div><div class="form ed_form" style="padding-top:12px">${sel('ed_tJ',tt('juz'),jOpts(),v.j||[...HX().juz(sid)].pop()||30)}
 ${tf('ed_tBy',tt('examiner'),v.by,{help:tt('optional')})}${tf('ed_tSc',tt('score100'),v.sc,{type:'number',err:e.sc,help:tt('passHelp'),a:'inputmode="numeric" min="0" max="100" data-autofocus'})}</div></div>${foot(cancelB()+btn('filled','ed_testSave',null,tt('save'),{id:sid}))}`)}
ACT.ed_testDlg=d=>testDlg(d.id);
ACT.ed_testSave=async(d,el)=>{const v={j:+val('ed_tJ'),by:val('ed_tBy'),sc:val('ed_tSc')};const n=+v.sc;if(v.sc===''||!(n>=0&&n<=100))return testDlg(d.id,v,{sc:tt('e_score')});const res=n>=80?'pass':'retake';
 const r=await save('EdRecordHifzTest',{studentId:d.id,juz:v.j,day:iso(today()),score:n,result:res,examiner:v.by||null},el,tt(res==='pass'?'testPass':'testRetake',{n:v.j}),{icon:'military_tech'});
 if(r&&res==='pass'&&!HX().juz(d.id).has(v.j)){await MH.mutate('EdAddJuz',{studentId:d.id,juz:v.j},{});refresh()}};
/* ---------- staff: directory, credentials, compliance (Edit to view, Manage to change) ---------- */
const roleL=r=>tt('role_'+r);
AV.stf=()=>{if(canE())LD.sens();const tab=ui('stf','dir');const tabs=[['dir',tt('directory')]];if(canE())tabs.push(['comp',tt('complianceT')]);tabs.push(['subs',tt('subsT')]);
 return areaHead('stf',E(canE(),btn('filled','ed_stfDlg','person_add',tt('addStaff'))),tt('stfSub',{n:X().staff.filter(s=>s.active).length}))+tabsK('stf',tabs,tab)+({dir:stfDir,comp:stfComp,subs:stfSubs}[tab]||stfDir)()};
const stfDir=()=>list(X().staff.map(s=>row(av(s.name),esc(s.name),esc(roleL(s.role))+(s.active?'':' \u00b7 '+et('inactive'))+(X().sections.filter(x=>x.tch===s.id).length?' \u00b7 '+et('nSecs',{n:X().sections.filter(x=>x.tch===s.id).length}):''),SX()?(staffIssues(s).length?tg('warn',tt('nItems',{n:staffIssues(s).length})):tg('ok',tt('compliant'))):'','ed_open',{k:'staff',id:s.id})))||MH.emptyView('badge',tt('noStaff'),tt('noStaffSub'),E(canE(),btn('filled','ed_stfDlg','person_add',tt('addStaff'))));
function stfComp(){const w_=need('sens');if(w_)return w_;if(!X().staff.length)return MH.emptyView('badge',tt('noStaff'),tt('noStaffSub'));const CK=SX().CK;
 const cell=(s,k)=>{const c=CK[s.id];const bad=staffIssues(s).includes(k);const d=c&&(k==='fp'?c.fingerprintOn:k==='mr'?c.reporterTrainedOn:c.tbScreenedOn);return `<td>${bad?tg(k==='fp'?'bad':'warn',k==='fp'?(c&&c.fingerprintStatus==='pending'?tt('pendingDOJ'):tt('missing')):d?tt('expired'):tt('missing')):tg('ok',d?fMD(pd(d)):tt('done'))}</td>`};
 return note('gavel',et('stfCompHelp'))+`<div class="ed_tbl"><table><thead><tr><th>${et('staffMember')}</th><th>${et('ci_fp')}</th><th>${et('ci_mr')}</th><th>${et('ci_tb')}</th></tr></thead><tbody>${X().staff.filter(s=>s.active).map(s=>`<tr><td><button class="ed_link2 st" data-act="ed_open" data-k="staff" data-id="${s.id}">${esc(s.name)}</button><div class="t-body-s muted">${esc(roleL(s.role))}</div></td>${cell(s,'fp')}${cell(s,'mr')}${cell(s,'tb')}</tr>`).join('')}</tbody></table></div>`}
PG.staff=pg=>{const s=staffBy(pg.id);if(!s)return backBar(et('a_stf'))+MH.emptyView('person_off',tt('notFound'),'');const mine=X().sections.filter(x=>x.tch===s.id);const c=SX()?SX().CK[s.id]:null;
 return backBar(esc(s.name),esc(roleL(s.role)),E(canE(),btn('outlined','ed_stfDlg','edit',tt('edit'),{id:s.id})))+
 `<div class="cols"><div>${kvs([s.email?['mail',tt('email'),`<span dir="ltr">${esc(s.email)}</span>`]:null,s.phone?['call',tt('phone'),`<span dir="ltr">${esc(s.phone)}</span>`]:null,s.hiredOn?['event',tt('hired'),esc(fMDY(pd(s.hiredOn)))]:null,['toggle_on',tt('status'),s.active?et('activeS'):et('inactive')]])}</div>
 <div><section class="section" style="margin-top:8px">${secH(et('complianceT'),E(canM()&&SX(),btn('text','ed_ckDlg','edit',tt('update'),{id:s.id})))}${SX()?list([['fp','fingerprint',c?(c.fingerprintStatus==='cleared'?tt('clearedOn',{d:c.fingerprintOn?fMDY(pd(c.fingerprintOn)):''}):c.fingerprintStatus==='pending'?tt('pendingDOJ'):tt('noRecord')):tt('noRecord')],['mr','child_care',c&&c.reporterTrainedOn?tt('trainedOn',{d:fMDY(pd(c.reporterTrainedOn))}):tt('noRecord')],['tb','medical_services',c&&c.tbScreenedOn?tt('screenedOn',{d:fMDY(pd(c.tbScreenedOn))}):tt('noRecord')]].map(([k,ic,sub])=>row(lead(ic,staffIssues(s).includes(k)?'hi':'pri'),et('ci_'+k),esc(sub),staffIssues(s).includes(k)?tg('warn',tt('due')):tg('ok',tt('compliant'))))):note('lock',et('needEditComp'))}
 ${c&&c.fingerprintStatus!=='cleared'?note('block',et('fpBlock'),'ed_warnn'):''}</section></div></div>
 <section class="section">${secH(et('teaches'))}${list(mine.map(secRow))||MH.emptyView('class',tt('noTeaches'),'')}</section>
 ${wfCard('staff',s.id,s.name)}${docs('staff',s.id,tt('stfDocs'),true,tt('stfDocsHelp'))}`};
function stfDlg(id,v,e={}){const s=id?staffBy(id):null;v=v||(s?{n:s.name,r:s.role,em:s.email||'',ph:s.phone||'',h:s.hiredOn||'',a:s.active}:{r:'teacher',a:true});
 openDlg(head(s?et('editStaff'):et('addStaff'))+`<div class="dlg-body ed_dlg"><div class="form ed_form" style="padding-top:8px">${tf('ed_stN',tt('fullName'),v.n,{err:e.n,a:'data-autofocus maxlength="80"'})}${sel('ed_stR',tt('role'),['teacher','quran','admin','office','volunteer','sub'].map(k=>[k,roleL(k)]),v.r)}
 <div class="row2">${tf('ed_stE',tt('email'),v.em,{type:'email',err:e.em,help:tt('optional')})}${tf('ed_stP',tt('phone'),v.ph,{type:'tel',help:tt('optional')})}</div>${tf('ed_stH',tt('hired'),v.h,{type:'date',help:tt('optional')})}${s?ck('st_act',tt('activeS'),v.a):''}</div></div>${foot(cancelB()+btn('filled','ed_stfSave',null,tt('save'),{id:id||''}))}`)}
ACT.ed_stfDlg=d=>stfDlg(d.id||null);
ACT.ed_stfSave=(d,el)=>{const v={n:val('ed_stN'),r:val('ed_stR'),em:val('ed_stE'),ph:val('ed_stP'),h:val('ed_stH'),a:d.id?ckV('st_act'):true},e={};if(!v.n)e.n=tt('e_name');if(!emailOk(v.em))e.em=tt('e_em');if(Object.keys(e).length)return stfDlg(d.id||null,v,e);
 const vars={name:v.n,role:v.r,email:v.em||null,phone:v.ph||null,hiredOn:v.h||null};return d.id?save('EdUpdateStaff',{id:d.id,...vars,active:v.a},el,tt('saved')):save('EdCreateStaff',vars,el,tt('staffAdded'))};
function ckDlg(id){if(!SX())return;const c=SX().CK[id]||{};openDlg(head(et('complianceT'))+`<div class="dlg-body ed_dlg"><div class="t-body-m muted">${esc(staffBy(id).name)}</div><div class="form ed_form" style="padding-top:12px">
 ${sel('ed_ckF',tt('ci_fp'),[['none',tt('fp_none')],['pending',tt('pendingDOJ')],['cleared',tt('fp_cleared')]],c.fingerprintStatus||'none')}${tf('ed_ckFd',tt('fpDate'),c.fingerprintOn||'',{type:'date'})}${tf('ed_ckM',tt('ci_mr'),c.reporterTrainedOn||'',{type:'date',help:tt('mrHelp')})}${tf('ed_ckT',tt('ci_tb'),c.tbScreenedOn||'',{type:'date'})}</div></div>${foot(cancelB()+btn('filled','ed_ckSave',null,tt('save'),{id}))}`)}
ACT.ed_ckDlg=d=>ckDlg(d.id);
ACT.ed_ckSave=(d,el)=>save('EdSaveStaffCheck',{staffId:d.id,fingerprintStatus:val('ed_ckF'),fingerprintOn:val('ed_ckFd')||null,reporterTrainedOn:val('ed_ckM')||null,tbScreenedOn:val('ed_ckT')||null},el,tt('saved'));


/* ---------- re-enrollment (intent to return) and year-end rollover, modeled on FACTS SIS re-enrollment and the PowerSchool end-of-year process ---------- */
const RE_INT=['returning','undecided','not_returning'];
const reTone={returning:'ok',undecided:'warn',not_returning:'bad',none:'neutral'};
const nextGradeDef=s=>s.gradeLevel==null?null:s.gradeLevel>=GR[GR.length-1]?null:s.gradeLevel+1;
const reYear=()=>{const y=ui('reY',nextYear());return [schoolYearOf(today()),nextYear()].includes(y)?y:nextYear()};
const reOf=(s,y)=>{const R_=RX();return R_?R_.reen(s.id,y):null};
const reInt=(s,y)=>{const r=reOf(s,y);return r?r.intent:'none'};
const nextL=(s,r)=>{if(s.gradeLevel==null)return tt('progOnlyNext');if(r&&r.intent==='not_returning')return gName(s.gradeLevel);const ng=r?r.nextGrade:nextGradeDef(s);return ng==null?tt('graduating'):gName(s.gradeLevel)+' \u2192 '+gName(ng)};
function admRe(){const w_=need('rec');if(w_)return w_;const y=reYear();const S=active();
 const yrSeg=`<div class="ed_tools" style="margin-bottom:12px">${seg('reY',[[schoolYearOf(today()),schoolYearOf(today())],[nextYear(),nextYear()]],y)}${E(canM()&&S.length,btn('outlined','ed_rollDlg','event_repeat',tt('rollover')))}</div>`;
 if(!S.length)return yrSeg+MH.emptyView('event_repeat',tt('noStuYet'),tt('reEmptySub'));
 const n=k=>S.filter(s=>reInt(s,y)===k).length;const f=ui('ref','all');
 const rows=S.filter(s=>f==='all'||reInt(s,y)===f).sort((a,b)=>(a.gradeLevel??99)-(b.gradeLevel??99)||a.name.localeCompare(b.name));
 return yrSeg+note('info',et('reHelp',{y}))+statTiles([['how_to_reg',n('returning'),tt('ri_returning')],['help',n('undecided'),tt('ri_undecided')],['logout',n('not_returning'),tt('ri_not_returning')],['mark_email_unread',n('none'),tt('ri_none')]])+
 `<div style="margin:12px 0">${chipsK('ref',[['all',tt('all')],['none',tt('ri_none')],...RE_INT.map(k=>[k,tt('ri_'+k)])],f)}</div>`+
 (list(rows.map(s=>{const r=reOf(s,y);const k=reInt(s,y);return row(av(s.name),esc(s.name),esc(nextL(s,r))+(r&&r.note?' \u00b7 '+esc(r.note):''),tg(reTone[k],tt('ri_'+k))+(r&&k==='returning'?`<span class="t-label-m muted">${r.contractSigned?et('conShort'):et('noConShort')} \u00b7 ${r.feePaid?et('feeShort'):et('noFeeShort')}</span>`:''),canE()?'ed_reDlg':'',{id:s.id})}))||MH.emptyView('filter_alt_off',tt('noReMatch'),''))}
SEGH.reY=v=>{st.ui.reY=v;render()};
function reDlg(sid,v){const s=stu(sid);const y=reYear();const r=reOf(s,y)||{};v=v||{i:r.intent||'returning',g:r.intent?r.nextGrade:nextGradeDef(s),fee:!!r.feePaid,con:!!r.contractSigned,note:r.note||''};
 openDlg(head(et('reenroll'))+`<div class="dlg-body ed_dlg"><div class="t-title-m">${esc(s.name)}</div><div class="t-body-m muted">${esc(stuLine(s))} \u00b7 ${esc(y)}</div><div class="form ed_form" style="padding-top:12px">
 <div><div class="t-label-l" style="margin-bottom:6px">${et('reIntent')}</div>${seg('reI',RE_INT.map(k=>[k,tt('ri_'+k)]),v.i)}</div>
 ${s.gradeLevel!=null?sel('ed_reG',tt('nextGrade'),[['',tt('graduating')],...GR.map(g=>[g,gName(g)])],v.g??'',{help:tt('nextGradeHelp')}):''}
 ${ck('re_con',tt('reCon'),v.con)}${ck('re_fee',tt('reFee'),v.fee)}${ta('ed_reN',tt('notesOpt'),v.note,{help:tt('optional')})}</div></div>${foot(cancelB()+btn('filled','ed_reSave',null,tt('save'),{id:sid}))}`)}
ACT.ed_reDlg=d=>reDlg(d.id);
ACT.ed_reSave=(d,el)=>{const s=stu(d.id);const g=s.gradeLevel!=null?val('ed_reG'):'';return save('EdSaveReenrollment',{studentId:d.id,schoolYear:reYear(),intent:segV('reI')||'returning',nextGrade:g===''?null:+g,feePaid:ckV('re_fee'),contractSigned:ckV('re_con'),note:val('ed_reN')||null},el,tt('reSaved',{n:s.firstName}),{icon:'how_to_reg'})};
/* the rollover plan: absolute values, so running it again changes nothing */
function rollPlan(){const y=reYear();const ch=[],skip=[];
 X().students.forEach(s=>{if(s.status==='incoming'){ch.push({s,g:s.gradeLevel,st:'active',why:'inc'});return}if(s.status!=='active')return;const r=reOf(s,y);const k=r?r.intent:'none';
  if(k==='not_returning')ch.push({s,g:s.gradeLevel,st:'withdrawn',why:'wd'});
  else if(k==='returning'&&s.gradeLevel!=null){if(r.nextGrade==null)ch.push({s,g:s.gradeLevel,st:'graduated',why:'grad'});else if(r.nextGrade!==s.gradeLevel)ch.push({s,g:r.nextGrade,st:'active',why:'up'})}
  else if(k!=='returning')skip.push(s)});return{ch,skip,y}}
function rollDlg(){const P_=rollPlan();const c=k=>P_.ch.filter(x=>x.why===k).length;
 openDlg(head(et('rollover'))+`<div class="dlg-body ed_dlg">${note('warning',et('rollWarn'),'ed_warnn')}<p class="t-body-m">${et('rollHelp',{y:P_.y})}</p>
 ${kvs([['trending_up',tt('rollUp'),String(c('up'))],['school',tt('rollGrad'),String(c('grad'))],['logout',tt('rollWd'),String(c('wd'))],['person_add',tt('rollInc'),String(c('inc'))]])}
 ${P_.skip.length?note('help',esc(tt('rollSkip',{n:P_.skip.length,s:P_.skip.slice(0,6).map(s=>s.name).join(', ')+(P_.skip.length>6?'\u2026':'')}))):''}</div>
 ${foot(cancelB()+btn('filled','ed_rollRun','event_repeat',tt('rollRun',{n:P_.ch.length}),{},!P_.ch.length))}`)}
ACT.ed_rollDlg=()=>rollDlg();
ACT.ed_rollRun=async(d,el)=>{const P_=rollPlan();const g=dg();el.disabled=true;let n=0,err=null;
 for(const x of P_.ch){try{await MH.db.m('EdPromoteStudent',{id:x.s.id,gradeLevel:x.g??null,status:x.st});n++}catch(e){err=e;break}}
 refresh();if(err){el.disabled=false;snack(err.message||tt('err'),'error');render();return}closeOwn(g);snack(tt('rollDone',{n}),'event_repeat');render()};

/* ---------- substitute coverage: record a teacher absence, cover each class, track the fill rate (modeled on Frontline Absence Management) ---------- */
const REASONS=['sick','personal','training','other'];
const covDay=()=>ui('covDay',iso(today()));
const secWhen=s=>s.period?tt('periodN',{n:s.period})+' \u00b7 '+periodTime(s.period):(prog(s.prog)&&prog(s.prog).schedule)||'';
const teaches=id=>X().sections.filter(x=>x.tch===id);
/* reasons a person is a poor choice to cover a class: teaching at that period, already covering then, or fingerprints not cleared */
function subIssues(cand,secIds,day,exceptCov){const out=[];const per=secIds.map(sec).filter(x=>x&&x.period).map(x=>x.period);
 if(per.length&&gridSecs().some(x=>x.tch===cand&&per.includes(x.period)))out.push(tt('teachesThen'));
 const R_=RX();if(R_&&R_.cov.some(c=>c.id!==exceptCov&&c.day===day&&c.sub===cand&&sec(c.sec)&&per.includes(sec(c.sec).period)))out.push(tt('coveringThen'));
 if(SX()&&staffIssues(staffBy(cand)).includes('fp'))out.push(tt('fpNotCleared'));return out}
const subOpts=(absent,secIds,day,exceptCov)=>[['',tt('findLater')],...X().staff.filter(s=>s.active&&s.id!==absent).sort((a,b)=>(b.role==='sub')-(a.role==='sub')||a.name.localeCompare(b.name)).map(s=>{const i=subIssues(s.id,secIds,day,exceptCov);return[s.id,s.name+' \u00b7 '+roleL(s.role)+(i.length?' \u00b7 '+i.join(', '):'')]})];
function stfSubs(){const w_=need('rec');if(w_)return w_;if(canE())LD.sens();const day=covDay();const C=RX().cov;const D=C.filter(c=>c.day===day);
 const from=iso(addDays(today(),-30));const past=C.filter(c=>c.day>=from&&c.day<=iso(today()));const fill=past.length?pct(past.filter(c=>c.status==='covered').length,past.length)+'%':'\u2014';
 const up=C.filter(c=>c.status==='open'&&c.day>=iso(today())&&c.day!==day).sort((a,b)=>a.day.localeCompare(b.day));
 const covRow=(c,dt)=>{const x=sec(c.sec);const a=staffBy(c.abs);const sb=c.sub?staffBy(c.sub):null;return row(lead(c.status==='covered'?'how_to_reg':'person_alert',c.status==='covered'?'pri':'hi'),esc(x?x.name:'\u2014'),[dt?esc(fMD(pd(c.day))):'',x?esc(secWhen(x)):'',a?et('outL',{n:a.name}):'',et('rs_'+c.reason)].filter(Boolean).join(' \u00b7 '),c.status==='covered'&&sb?tg('ok',tt('coveredBy',{n:sb.name})):tg('bad',tt('needsSub')),canE()?'ed_covDlg':'',{id:c.id})};
 return `<div class="ed_tools" style="margin-bottom:12px"><label class="tf ed_gsel"><input id="ed_covDay" type="date" value="${esc(day)}"><span class="lbl">${et('date')}</span></label><span class="t-body-m muted">${esc(fFull(pd(day)))}</span>${E(canE()&&X().staff.length,btn('filled','ed_absDlg','person_off',tt('recAbs')))}</div>`+
 statTiles([['event_busy',D.length,tt('toCover')],['how_to_reg',D.filter(c=>c.status==='covered').length,tt('coveredL')],['percent',fill,tt('fillRate')]])+
 `<section class="section">${secH(esc(fDay(pd(day))))}${list(D.map(c=>covRow(c)))||MH.emptyView('event_available',tt('noAbs2'),tt('noAbs2Sub'))}</section>`+
 (up.length?`<section class="section">${secH(et('stillOpen'))}${list(up.map(c=>covRow(c,1)))}</section>`:'')}
function absDlg(v={},e={}){const T_=X().staff.filter(s=>s.active&&teaches(s.id).length);if(!T_.length){snack(tt('noTeachersYet'),'error');return}
 v.t=T_.some(s=>s.id===v.t)?v.t:T_[0].id;v.d=v.d||covDay();v.r=v.r||'sick';const ss=teaches(v.t);const chosen=v.secs||ss.map(x=>x.id);
 openDlg(head(et('recAbs'))+`<div class="dlg-body ed_dlg"><div class="form ed_form" style="padding-top:8px"><div class="row2">${sel('ed_abT',tt('teacher'),T_.map(s=>[s.id,s.name]),v.t)}${tf('ed_abD',tt('date'),v.d,{type:'date',err:e.d})}</div>
 <div><div class="t-label-l" style="margin-bottom:6px">${et('reason')}</div>${seg('abR',REASONS.map(k=>[k,tt('rs_'+k)]),v.r)}</div>
 <div><div class="t-label-l">${et('clsToCover')}</div>${ss.map(x=>ck('cs_'+x.id,x.name+(secWhen(x)?' \u00b7 '+secWhen(x):''),chosen.includes(x.id))).join('')}${e.s?`<div class="ed_err">${esc(e.s)}</div>`:''}</div>
 ${sel('ed_abS',tt('substitute'),subOpts(v.t,chosen,v.d),v.sub||'',{help:tt('subHelp')})}${tf('ed_abN',tt('noteSub'),v.n,{help:tt('noteSubHelp')})}</div></div>${foot(cancelB()+btn('filled','ed_absSave',null,tt('save')))}`)}
const absVals=()=>{const t_=val('ed_abT');return{t:t_,d:val('ed_abD'),r:segV('abR'),secs:teaches(t_).filter(x=>ckV('cs_'+x.id)).map(x=>x.id),sub:val('ed_abS'),n:val('ed_abN')}};
ACT.ed_absDlg=()=>{if(!ready('rec')){LD.rec();snack(tt('loadingAtt'),'hourglass_empty');return}absDlg()};
ACT.ed_absSave=async(d,el)=>{const v=absVals(),e={};if(!v.d)e.d=tt('e_date');if(!v.secs.length)e.s=tt('e_secs');if(Object.keys(e).length)return absDlg(v,e);const g=dg();el.disabled=true;let n=0,err=null;
 for(const id of v.secs){try{await MH.db.m('EdCreateCoverage',{day:v.d,absentId:v.t,sectionId:id,subId:v.sub||null,reason:v.r||'other',status:v.sub?'covered':'open',note:v.n||null});n++}catch(x){err=x;break}}
 refresh();if(err){el.disabled=false;snack(err.message||tt('err'),'error');render();return}st.ui.covDay=v.d;closeOwn(g);snack(tt('absSaved',{n}),'person_off');render()};
function covDlg(id){const c=RX().cov.find(x=>x.id===id);if(!c)return;const x=sec(c.sec);const a=staffBy(c.abs);const iss=c.sub?subIssues(c.sub,[c.sec],c.day,c.id):[];
 openDlg(head(et('coverClass'))+`<div class="dlg-body ed_dlg"><div class="t-title-m">${esc(x?x.name:'')}</div><div class="t-body-m muted">${esc(fDay(pd(c.day)))}${x&&secWhen(x)?' \u00b7 '+esc(secWhen(x)):''}</div>
 ${kvs([['person_off',tt('absentT'),esc(a?a.name:'\u2014')],['info',tt('reason'),et('rs_'+c.reason)],c.note?['notes',tt('noteSub'),esc(c.note)]:null])}${iss.length?note('warning',esc(iss.join(' \u00b7 ')),'ed_warnn'):''}
 <div class="form ed_form" style="padding-top:8px">${sel('ed_cvS',tt('substitute'),subOpts(c.abs,[c.sec],c.day,c.id),c.sub||'',{help:tt('subHelp')})}</div></div>
 ${foot(btn('text','ed_covDel',null,tt('remove'),{id})+cancelB()+btn('filled','ed_covSave',null,tt('save'),{id}))}`)}
ACT.ed_covDlg=d=>covDlg(d.id);
ACT.ed_covSave=(d,el)=>{const s_=val('ed_cvS');return save('EdAssignSub',{id:d.id,subId:s_||null,status:s_?'covered':'open'},el,s_?tt('subAssigned',{n:staffBy(s_).name}):tt('saved'),{icon:'how_to_reg'})};
ACT.ed_covDel=(d,el)=>save('EdDeleteCoverage',{id:d.id},el,tt('removed'));

/* ---------- dismissal: carpool tag lookup with authorized pickups and custody alerts (modeled on PikMyKid dismissal) ---------- */
AV.dis=()=>{const head_=areaHead('dis','',tt('disSub'));if(!canE())return head_+note('lock',et('disNeedEdit'));const w_=need('sens','att');if(w_)return head_+w_;
 if(!X().families.length)return head_+MH.emptyView('directions_car',tt('noFam'),tt('noFamSub'));
 return head_+note('badge',et('disHelp'))+`<label class="search ed_search" style="margin-bottom:12px">${ms('search')}<input id="ed_dq" type="search" inputmode="search" value="${esc(ui('dq',''))}" placeholder="${et('findTag')}" aria-label="${et('findTag')}"></label><div id="ed_dList">${disListH()}</div>`};
function disListH(){const q=ui('dq','').trim().toLowerCase();const S_=SX();const td=iso(today());const A=AX();
 const F=X().families.filter(f=>f.kids.some(k=>k.status==='active')).filter(f=>!q||String(f.carTag||'').toLowerCase()===q.replace(/^#/,'')||(f.name+' '+f.kids.map(k=>k.name).join(' ')+' '+f.g.map(g=>g.name).join(' ')).toLowerCase().includes(q))
  .sort((a,b)=>(+a.carTag||1e9)-(+b.carTag||1e9)||a.name.localeCompare(b.name));
 if(!F.length)return MH.emptyView('search_off',tt('noFamMatch'),tt('disNoMatch'));
 return F.slice(0,q?20:60).map(f=>{const kids=f.kids.filter(k=>k.status==='active');const pk=kids.flatMap(k=>(S_.PK[k.id]||[]).map(p=>({...p,kid:k.firstName})));
  const may=[...f.g.map(g=>esc(g.name)+' \u00b7 '+esc(relL(g.relation))),...pk.filter(p=>p.canPickUp).map(p=>esc(p.name)+' \u00b7 '+esc(p.relation)+' ('+esc(p.kid)+')')];const emo=pk.filter(p=>!p.canPickUp);
  return `<article class="card outlined ed_post"><div class="ed_posth"><span class="ed_tagno num">${f.carTag?'#'+esc(f.carTag):'\u2014'}</span><div class="grow"><div class="t-title-m">${esc(famName(f))}</div><div class="t-body-s muted">${et('nStu',{n:kids.length})}</div></div></div>
  ${list(kids.map(k=>{const code=A&&(A.day[k.id]||{})[td];return row(av(k.name),esc(k.name),esc(stuLine(k)),(code&&'EU'.includes(code)?tg('warn',tt('absentToday')):'')+(S_.H[k.id]&&S_.H[k.id].severe?tg('bad',tt('allergy'),'warning'):''),'ed_open',{k:'stu',id:k.id,x:'fam',a:'stu'})}))}
  ${kids.filter(k=>S_.CU[k.id]).map(k=>note('gavel',esc(k.firstName)+': '+esc(S_.CU[k.id]),'ed_warnn')).join('')}
  <div class="t-label-l" style="margin-top:10px">${et('mayPick')}</div><div class="t-body-m">${may.join('<br>')||et('noneListed')}</div>${emo.length?`<div class="t-body-s muted" style="margin-top:6px">${et('emOnly')}: ${emo.map(p=>esc(p.name)).join(', ')}</div>`:''}</article>`}).join('')}

/* ---------- Hifz progress chart: new ayahs per week (sabaq), last 12 weeks ---------- */
function hzChart(sid){const L_=HX().les(sid);if(!L_.length)return '';const w0=addDays(today(),-today().getDay());const W_=Array.from({length:12},(_,i)=>addDays(w0,-7*(11-i)));
 const v=W_.map(a=>{const b=addDays(a,7);return sum(L_.filter(l=>{const d=pd(l.day);return d>=a&&d<b}).map(l=>Math.max(0,l.sabaqTo-l.sabaqFrom+1)))});const mx=Math.max(1,...v);const tot=sum(v);
 return `<section class="section">${secH(et('hzTrend'))}<div class="t-body-m muted" style="margin:-4px 0 8px">${et('hzTrendSub',{n:tot})}</div><div class="card outlined"><div class="ed_colc" role="img" aria-label="${esc(tt('hzTrendAria',{v:W_.map((a,i)=>fMD(a)+': '+v[i]).join(', ')}))}">${W_.map((a,i)=>`<div class="ed_cl" title="${esc(tt('weekOf',{d:fMD(a)})+': '+tt('ayahsN',{n:v[i]}))}"><span class="ed_clv num">${v[i]&&(v[i]===mx||i===11)?v[i]:''}</span><i style="height:${v[i]?Math.max(4,v[i]/mx*100):0}%"></i><span class="ed_clx">${i%3===2||i===11?esc(fMD(a)):''}</span></div>`).join('')}</div></div></section>`}

/* ---------- billing: bill every family at once (batch tuition invoices, as in FACTS and Gradelink billing) ---------- */
/* skip reasons: same title already billed; annual plan already billed this school year; 10-payment plans are not billed for June or July */
function batchRows(title,due){const B=BX();const dd=pd(due||iso(addDays(today(),14)));const y0=iso(new Date(+schoolYearOf(dd).slice(0,4),6,1));
 return X().families.filter(f=>f.plan!=='none').map(f=>{const sg=suggest(f.id);const dup=B.inv.some(i=>i.fam===f.id&&i.title.trim().toLowerCase()===title.trim().toLowerCase())?'alreadyBilled':f.plan==='annual'&&B.inv.some(i=>i.fam===f.id&&i.issuedOn>=y0)?'billedYear':f.plan==='p10'&&[5,6].includes(dd.getMonth())?'offMonth':'';return{f,sg,dup}}).filter(r=>r.sg.amount>0)}
function batchDlg(v={},e={}){const mo=new Intl.DateTimeFormat('en-US',{month:'long',year:'numeric'}).format(addDays(today(),20));v.t=v.t??tt('tuitionFor',{m:mo});const R_=batchRows(v.t,v.d);const go_=R_.filter(r=>!r.dup);
 openDlg(head(et('batchInv'))+`<div class="dlg-body ed_dlg"><p class="t-body-m muted" style="margin-top:0">${et('batchHelp')}</p><div class="form ed_form">${tf('ed_btT',tt('title'),v.t,{err:e.t,help:tt('batchTitleHelp')})}
 <div class="row2">${tf('ed_btI',tt('issued'),v.i||iso(today()),{type:'date'})}${tf('ed_btD',tt('dueDate'),v.d||iso(addDays(today(),14)),{type:'date',err:e.d})}</div></div>
 <div class="section-h" style="margin-top:12px"><span class="t-title-s">${et('batchN',{n:go_.length})}</span><b class="num">${usd(sum(go_.map(r=>r.sg.amount-r.sg.disc-r.sg.aid)))}</b></div>
 ${list(R_.map(r=>row(av(r.f.name),esc(famName(r.f)),et('plan_'+r.f.plan)+(r.sg.disc?' \u00b7 '+et('sibDiscN',{n:usd(r.sg.disc)}):'')+(r.sg.aid?' \u00b7 '+et('aidN',{n:usd(r.sg.aid)}):''),r.dup?tg('neutral',tt(r.dup)):`<b class="num">${usd(r.sg.amount-r.sg.disc-r.sg.aid)}</b>`)))||MH.emptyView('receipt_long',tt('noBatch'),tt('noBatchSub'))}</div>
 ${foot(cancelB()+btn('filled','ed_batchSave',null,tt('createN',{n:go_.length}),{},!go_.length))}`)}
ACT.ed_batchDlg=()=>{if(!ready('bill')){LD.bill();snack(tt('loadingAtt'),'hourglass_empty');return}if(!X().families.length){snack(tt('noFam'),'error');return}batchDlg()};
ACT.ed_batchSave=async(d,el)=>{const v={t:val('ed_btT'),i:val('ed_btI'),d:val('ed_btD')},e={};if(!v.t)e.t=tt('e_title');if(!v.d)e.d=tt('e_date');if(Object.keys(e).length)return batchDlg(v,e);
 const go_=batchRows(v.t,v.d).filter(r=>!r.dup);const g=dg();el.disabled=true;let n=0,err=null;
 for(const r of go_){try{await MH.db.m('EdCreateInvoice',{familyId:r.f.id,title:v.t,issuedOn:v.i||iso(today()),dueOn:v.d,amountCents:r.sg.amount,discountCents:r.sg.disc,aidCents:r.sg.aid});n++}catch(x){err=x;break}}
 refresh();if(err){el.disabled=false;snack(tt('partSaved',{n,m:go_.length,e:err.message||tt('err')}),'error');render();return}closeOwn(g);snack(tt('batchDone',{n}),'receipt_long');render()};



/* ---------- billing: invoices, payments, sibling discount, financial aid, collections ---------- */
const CSTONE={paid:'ok',cur:'info',d30:'warn',d60:'bad',d90:'bad'};
AV.bill=()=>{const w_=need('bill');const head_=areaHead('bill',E(canE(),btn('text','ed_batchDlg','receipt',tt('batchInv'))+btn('outlined','ed_invDlg','receipt_long',tt('newInv'))+btn('filled','ed_payDlg','add_card',tt('recordPay'))),tt('billSub'));if(w_)return head_+w_;
 const tab=ui('bill','ov');const tabs=[['ov',tt('overview')],['acct',tt('accounts')],['aid',tt('finAid'),BX().aid.filter(a=>a.status==='submitted'||a.status==='review').length],['coll',tt('collections')],['set',tt('plansFees')]];
 return head_+note('credit_card_off',et('payNotConnected'))+tabsK('bill',tabs,tab)+({ov:billOv,acct:billAcct,aid:billAid,coll:billColl,set:billSet}[tab])()};
function billOv(){const B=BX();if(!B.inv.length&&!B.pay.length)return MH.emptyView('receipt_long',tt('noInv'),tt('noInvSub'),E(canE()&&X().families.length,btn('filled','ed_invDlg','add',tt('newInv'))));
 const ag={cur:0,d30:0,d60:0,d90:0};B.fams.forEach(f=>{const a=B.acct(f).ag;for(const k in ag)ag[k]+=a[k]});const mx=Math.max(...Object.values(ag),1);
 return statTiles([['receipt_long',usd(sum(B.inv.map(i=>i.net))),tt('billedYtd')],['savings',usd(sum(B.pay.map(p=>p.amountCents))),tt('collectedYtd')],['volunteer_activism',usd(sum(B.inv.map(i=>i.aidCents))),tt('aidApplied')],['account_balance_wallet',usd(sum(Object.values(ag))),tt('outstanding')]])+
 `<section class="section">${secH(et('arAging'))}${card(hbars(Object.entries(ag).map(([k,v])=>[tt('ag_'+k),v,mx,k==='d60'||k==='d90'?'bad':'']),v=>usd(v)))}</section>
 <section class="section">${secH(et('recentPay'))}${list(B.pay.slice(0,8).map(p=>row(lead('payments','pri'),esc(famName(fam(p.fam))),esc(fMD(pd(p.paidOn)))+' \u00b7 '+et('m_'+p.method),`<b class="num">${usd(p.amountCents)}</b>`,'ed_open',{k:'stmt',id:p.fam})))||MH.emptyView('payments',tt('noPay'),'')}</section>`}
function billAcct(){const F=X().families;if(!F.length)return MH.emptyView('family_restroom',tt('noFam'),tt('noFamSub'));
 return `<label class="search ed_search" style="margin-bottom:12px">${ms('search')}<input id="ed_bq" type="search" value="${esc(ui('bq',''))}" placeholder="${et('findFam')}" aria-label="${et('findFam')}"></label><div id="ed_bList">${billListH()}</div>`}
const billListH=()=>{const q=ui('bq','').toLowerCase();return list(X().families.filter(f=>!q||(f.name+' '+f.g.map(g=>g.name).join(' ')).toLowerCase().includes(q)).sort((a,b)=>BX().acct(b.id).bal-BX().acct(a.id).bal).map(famBillRow))||MH.emptyView('search_off',tt('noFamMatch'),'')};
const famBillRow=f=>{const cs=collStage(f.id);return row(av(f.name),esc(famName(f)),et('plan_'+f.plan)+' \u00b7 '+et('nStu',{n:f.kids.length}),`<b class="num">${usd(Math.max(0,BX().acct(f.id).bal))}</b>${tg(CSTONE[cs],tt('cs_'+cs))}`,'ed_open',{k:'stmt',id:f.id})};
function billAid(){const A=BX().aid;const add=E(canE()&&X().families.length,btn('filled','ed_aidNew','add',tt('newAid')));if(!A.length)return MH.emptyView('volunteer_activism',tt('noAid'),tt('noAidSub'),add);
 return `<div class="btn-row" style="margin-bottom:12px">${add}</div>`+list(A.map(a=>row(av(fam(a.fam)?fam(a.fam).name:'?'),esc(famName(fam(a.fam))),esc(a.schoolYear)+' \u00b7 '+et('aidLine',{i:a.incomeCents!=null?usd(a.incomeCents):'\u2014',n:a.householdSize??'\u2014',r:usd(a.requestedCents)}),`${a.awardCents?`<b class="num">${usd(a.awardCents)}</b>`:''}${tg({submitted:'info',review:'warn',awarded:'ok',declined:'neutral'}[a.status],tt('aid_'+a.status))}`,'ed_aidDlg',{id:a.id})))}
function billColl(){const r=BX().fams.filter(f=>['d30','d60','d90'].includes(collStage(f))).sort((a,b)=>BX().acct(b).bal-BX().acct(a).bal);
 return note('info',et('collHelp'))+(list(r.map(fid=>{const f=fam(fid);const a=BX().acct(fid);return row(av(f?f.name:'?'),esc(famName(f)),et('agingLine',{a:usd(a.ag.d30),b:usd(a.ag.d60),c:usd(a.ag.d90)}),`<b class="num">${usd(a.bal)}</b>${tg(CSTONE[collStage(fid)],tt('cs_'+collStage(fid)))}`,'ed_open',{k:'stmt',id:fid})}))||MH.emptyView('task_alt',tt('noColl'),tt('noCollSub')))}
function billSet(){const s=X().set;return card(`<div class="ed_lines"><div><span>${et('gradesK5')}</span><b class="num">${usd(s.tuitionK5Cents)}${et('perYear')}</b></div><div><span>${et('grades68')}</span><b class="num">${usd(s.tuition68Cents)}${et('perYear')}</b></div>
 <div><span>${et('child2')}</span><b class="num">${s.sibling2Pct}%</b></div><div><span>${et('child3')}</span><b class="num">${s.sibling3Pct}%</b></div><div><span>${et('threshold')}</span><b class="num">${s.chronicPct}%</b></div></div>
 <div class="section-h" style="margin-top:12px"><span class="t-body-s muted">${et('sibHelp')}</span>${E(canM(),btn('tonal','ed_setDlg','edit',tt('edit')))}</div>`)+
 `<section class="section">${secH(et('progFees'))}${list(X().programs.filter(p=>p.monthlyFeeCents).map(p=>row(lead(PKICON[p.kind]||'category','ter'),esc(p.name),et('pk_'+p.kind),`<b class="num">${usd(p.monthlyFeeCents)}${et('perMonth')}</b>`)))||`<div class="t-body-m muted">${et('noProgFees')}</div>`}</section>`}
/* family statement */
PG.stmt=pg=>{const w_=need('bill');const f=fam(pg.id);if(!f)return backBar(et('statement'))+MH.emptyView('person_off',tt('notFound'),'');
 const bb=backBar(esc(famName(f)),et('statementOf',{d:fMDY(today())}),E(canE(),btn('outlined','ed_invDlg','receipt_long',tt('newInv'),{id:f.id})+btn('filled','ed_payDlg','add_card',tt('recordPay'),{id:f.id})));if(w_)return bb+w_;const a=BX().acct(f.id);
 const lines=[...a.inv.map(i=>({d:i.issuedOn,desc:i.title+' \u00b7 '+tt('dueOn',{d:fMD(i.due)}),amt:i.net,inv:i})),...a.pay.map(p=>({d:p.paidOn,desc:tt('paymentM',{m:tt('m_'+p.method)})+(p.reference?' \u00b7 '+p.reference:''),amt:-p.amountCents}))].sort((x,y)=>x.d.localeCompare(y.d));let run=0;
 return bb+statTiles([['account_balance_wallet',usd(a.bal),tt('balance')],['schedule',usd(a.ag.d30),tt('ag_d30')],['warning',usd(a.ag.d60+a.ag.d90),tt('ag_60p')]])+
 kvs([['event_repeat',tt('plan'),et('plan_'+f.plan)],['groups',tt('children'),esc(f.kids.map(k=>k.firstName).join(', ')||'\u2014')],f.g[0]?['person',tt('billTo'),esc(f.g[0].name)+(f.g[0].email?` \u00b7 <span dir="ltr">${esc(f.g[0].email)}</span>`:'')]:null])+
 (lines.length?`<div class="ed_tbl" style="margin-top:12px"><table><thead><tr><th>${et('date')}</th><th>${et('descr')}</th><th class="num">${et('amount')}</th><th class="num">${et('balance')}</th><th></th></tr></thead><tbody>${lines.map(x=>{run+=x.amt;return `<tr><td class="num">${esc(fMD(pd(x.d)))}</td><td>${esc(x.desc)}${x.inv&&(x.inv.discountCents||x.inv.aidCents)?`<div class="t-body-s muted">${x.inv.discountCents?et('sibDiscN',{n:usd(x.inv.discountCents)}):''} ${x.inv.aidCents?et('aidN',{n:usd(x.inv.aidCents)}):''}</div>`:''}</td><td class="num ${x.amt<0?'ed_cr':''}">${x.amt<0?'\u2212':''}${usd(Math.abs(x.amt))}</td><td class="num">${usd(run)}</td><td>${x.inv&&canM()?ibtn('ed_voidInv','block',tt('voidInv'),{id:x.inv.id}):''}</td></tr>`}).join('')}</tbody></table></div>`:MH.emptyView('receipt_long',tt('noInvFam'),tt('noInvFamSub')))};
/* suggested tuition installment for a family: per-child tuition, sibling discount for the 2nd and later children */
function suggest(fid){const f=fam(fid);const s=X().set;const kids=f.kids.filter(k=>k.status==='active'&&k.gradeLevel!=null).map(k=>k.gradeLevel<=5?s.tuitionK5Cents:s.tuition68Cents).sort((a,b)=>b-a);const n=f.plan==='p10'?10:f.plan==='p12'?12:1;
 const tuition=sum(kids);const disc=sum(kids.map((c,i)=>i===0?0:Math.round(c*(i===1?s.sibling2Pct:s.sibling3Pct)/100)));
 const prog_=sum(f.kids.filter(k=>k.status==='active').flatMap(k=>stuSecs(k.id).map(x=>prog(x.prog)).filter(p=>p&&p.monthlyFeeCents).map(p=>p.monthlyFeeCents)));
 const aid=BX().aid.filter(a=>a.fam===fid&&a.status==='awarded'&&a.schoolYear===schoolYearOf(today())).reduce((x,a)=>x+a.awardCents,0);
 return{amount:Math.round(tuition/n)+prog_,disc:Math.round(disc/n),aid:Math.round(aid/n),n}}
function invDlg(fid,v={},e={}){const F=X().families;if(!F.length){snack(tt('noFam'),'error');return}fid=fid||v.f||F[0].id;const sg=suggest(fid);const mo=new Intl.DateTimeFormat('en-US',{month:'long',year:'numeric'}).format(addDays(today(),20));
 v.t=v.t??tt('tuitionFor',{m:mo});v.a=v.a??sg.amount/100;v.ds=v.ds??sg.disc/100;v.ai=v.ai??sg.aid/100;
 openDlg(head(et('newInv'))+`<div class="dlg-body ed_dlg"><div class="form ed_form" style="padding-top:8px">${sel('ed_ivF',tt('family'),F.map(f=>[f.id,famName(f)]),fid)}${tf('ed_ivT',tt('title'),v.t,{err:e.t})}
 <div class="row2">${tf('ed_ivI',tt('issued'),v.i||iso(today()),{type:'date'})}${tf('ed_ivD',tt('dueDate'),v.d||iso(addDays(today(),14)),{type:'date',err:e.d})}</div>
 ${tf('ed_ivA',tt('amountUsd'),v.a,{type:'number',err:e.a,a:'inputmode="decimal" min="0" step="0.01"',help:tt('suggestHelp',{n:sg.n})})}<div class="row2">${tf('ed_ivDs',tt('sibDisc'),v.ds,{type:'number',err:e.ds,a:'inputmode="decimal" min="0" step="0.01"'})}${tf('ed_ivAi',tt('finAid'),v.ai,{type:'number',err:e.ai,a:'inputmode="decimal" min="0" step="0.01"'})}</div></div></div>${foot(cancelB()+btn('filled','ed_invSave',null,tt('createInv')))}`)}
const invVals=()=>({f:val('ed_ivF'),t:val('ed_ivT'),i:val('ed_ivI'),d:val('ed_ivD'),a:val('ed_ivA'),ds:val('ed_ivDs'),ai:val('ed_ivAi')});
ACT.ed_invDlg=d=>{if(!ready('bill')){LD.bill();snack(tt('loadingAtt'),'hourglass_empty');return}invDlg(d.id||null)};
ACT.ed_invSave=(d,el)=>{const v=invVals(),e={};const a=+v.a,ds=+v.ds||0,ai=+v.ai||0;if(!v.t)e.t=tt('e_title');if(!v.d)e.d=tt('e_date');if(!(a>0))e.a=tt('e_amt0');if(ds<0)e.ds=tt('e_amount0');if(ai<0)e.ai=tt('e_amount0');if(a>0&&ds+ai>a)e.ai=tt('e_credits');
 if(Object.keys(e).length)return invDlg(v.f,v,e);return save('EdCreateInvoice',{familyId:v.f,title:v.t,issuedOn:v.i||iso(today()),dueOn:v.d,amountCents:cents(a),discountCents:cents(ds),aidCents:cents(ai)},el,tt('invCreated'),{icon:'receipt_long'})};
ACT.ed_voidInv=(d,el)=>save('EdVoidInvoice',{id:d.id},el,tt('invVoided'));
function payDlg(fid,v={},e={}){const F=X().families;if(!F.length){snack(tt('noFam'),'error');return}const withBal=F.filter(f=>BX().acct(f.id).bal>0);const list_=withBal.length?withBal:F;fid=list_.some(f=>f.id===fid)?fid:(list_.some(f=>f.id===v.f)?v.f:list_[0].id);const b=BX().acct(fid).bal;
 openDlg(head(et('recordPay'))+`<div class="dlg-body ed_dlg">${note('credit_card_off',et('payManual'))}<div class="form ed_form" style="padding-top:8px">${sel('ed_pF',tt('family'),list_.map(x=>[x.id,famName(x)+' \u00b7 '+usd(BX().acct(x.id).bal)]),fid)}
 ${tf('ed_pAmt',tt('amountUsd'),v.amt??(b>0?b/100:''),{type:'number',err:e.amt,help:tt('balanceIs',{n:usd(b)}),a:'inputmode="decimal" min="0" step="0.01" data-autofocus'})}<div><div class="t-label-l" style="margin-bottom:8px">${et('method')}</div>${seg('pm',[['card',tt('m_card')],['ach',tt('m_ach')],['check',tt('m_check')],['cash',tt('m_cash')]],v.m||'check')}</div>
 <div class="row2">${tf('ed_pRef',tt('reference'),v.ref,{help:tt('refHelp')})}${tf('ed_pOn',tt('paidOn'),v.on||iso(today()),{type:'date'})}</div></div></div>${foot(cancelB()+btn('filled','ed_paySave',null,tt('recordPay')))}`)}
ACT.ed_payDlg=d=>{if(!ready('bill')){LD.bill();snack(tt('loadingAtt'),'hourglass_empty');return}payDlg(d.id||null)};
ACT.ed_paySave=(d,el)=>{const fid=val('ed_pF'),m=segV('pm'),raw=val('ed_pAmt');const a=+raw;if(!(a>0)||a>1000000)return payDlg(fid,{amt:raw,m,f:fid,ref:val('ed_pRef'),on:val('ed_pOn')},{amt:tt('e_amt0')});
 return save('EdRecordPayment',{familyId:fid,amountCents:cents(a),method:m,reference:val('ed_pRef')||null,paidOn:val('ed_pOn')||iso(today())},el,tt('payDone',{a:usd(cents(a)),f:famName(fam(fid))}),{icon:'payments'})};
function setDlg(e={}){const s=X().set;openDlg(head(et('plansFees'))+`<div class="dlg-body ed_dlg"><div class="form ed_form" style="padding-top:8px"><div class="row2">${tf('ed_sK5',tt('gradesK5'),s.tuitionK5Cents/100,{type:'number',err:e.k5,help:tt('perYearH')})}${tf('ed_s68',tt('grades68'),s.tuition68Cents/100,{type:'number',err:e.k68,help:tt('perYearH')})}</div>
 <div class="row2">${tf('ed_sS2',tt('child2')+' (%)',s.sibling2Pct,{type:'number',err:e.s2})}${tf('ed_sS3',tt('child3')+' (%)',s.sibling3Pct,{type:'number',err:e.s3})}</div>${tf('ed_sCh',tt('threshold')+' (%)',s.chronicPct,{type:'number',err:e.ch})}</div></div>${foot(cancelB()+btn('filled','ed_setSave',null,tt('save')))}`)}
ACT.ed_setDlg=()=>setDlg();
ACT.ed_setSave=(d,el)=>{const k5=+val('ed_sK5'),k68=+val('ed_s68'),s2=+val('ed_sS2'),s3=+val('ed_sS3'),ch=+val('ed_sCh'),e={};if(!(k5>=0))e.k5=tt('e_amount0');if(!(k68>=0))e.k68=tt('e_amount0');if(!(s2>=0&&s2<=100))e.s2=tt('e_pct');if(!(s3>=0&&s3<=100))e.s3=tt('e_pct');if(!(ch>=1&&ch<=50))e.ch=tt('e_pct50');
 if(Object.keys(e).length)return setDlg(e);return save('EdSaveSettings',{tuitionK5Cents:cents(k5),tuition68Cents:cents(k68),sibling2Pct:Math.round(s2),sibling3Pct:Math.round(s3),chronicPct:Math.round(ch)},el,tt('saved'))};
function aidNew(v={},e={}){const F=X().families;openDlg(head(et('newAid'))+`<div class="dlg-body ed_dlg">${note('lock',et('aidPriv'))}<div class="form ed_form" style="padding-top:8px">${sel('ed_adF',tt('family'),F.map(f=>[f.id,famName(f)]),v.f||F[0].id)}${sel('ed_adY',tt('schoolYear'),[[schoolYearOf(today()),schoolYearOf(today())],[nextYear(),nextYear()]],v.y||nextYear())}
 <div class="row2">${tf('ed_adI',tt('income'),v.i,{type:'number',help:tt('optional')})}${tf('ed_adS',tt('hhSize'),v.s,{type:'number',help:tt('optional')})}</div>${tf('ed_adR',tt('requested'),v.r,{type:'number',err:e.r})}</div></div>${foot(cancelB()+btn('filled','ed_aidCreate',null,tt('save')))}`)}
ACT.ed_aidNew=()=>aidNew();
ACT.ed_aidCreate=(d,el)=>{const v={f:val('ed_adF'),y:val('ed_adY'),i:val('ed_adI'),s:val('ed_adS'),r:val('ed_adR')};if(!(+v.r>0))return aidNew(v,{r:tt('e_amt0')});
 return save('EdCreateAid',{familyId:v.f,schoolYear:v.y,incomeCents:v.i?cents(+v.i):null,householdSize:v.s?Math.round(+v.s):null,requestedCents:cents(+v.r)},el,tt('aidSaved'))};
function aidDlg(id,e){const a=BX().aid.find(x=>x.id===id);const f=fam(a.fam);const decided=a.status==='awarded'||a.status==='declined';
 openDlg(head(et('aidReview'))+`<div class="dlg-body ed_dlg"><div class="t-title-m">${esc(famName(f))}</div><div class="t-body-m muted">${esc(a.schoolYear)} \u00b7 ${et('aid_'+a.status)}</div>${kvs([['payments',tt('income'),a.incomeCents!=null?usd(a.incomeCents):'\u2014'],['groups',tt('hhSize'),esc(a.householdSize??'\u2014')],['request_quote',tt('requested'),usd(a.requestedCents)],a.awardCents?['volunteer_activism',tt('awarded'),usd(a.awardCents)]:null])}
 ${!decided&&canM()?`<div class="form ed_form" style="padding-top:12px">${tf('ed_aidA',tt('awardAmt'),a.requestedCents/100,{type:'number',err:e,a:'inputmode="numeric" min="0"',help:tt('awardHelp')})}</div>`:''}</div>
 ${!decided&&canM()?foot((a.status==='submitted'?btn('outlined','ed_aidSet',null,tt('startReview'),{id,v:'review'}):'')+btn('text','ed_aidSet',null,tt('decline'),{id,v:'declined'})+btn('filled','ed_aidSet',null,tt('award'),{id,v:'awarded'})):foot(btn('text','closeDlg',null,tt('close')))}`)}
ACT.ed_aidDlg=d=>aidDlg(d.id);
ACT.ed_aidSet=(d,el)=>{const a=BX().aid.find(x=>x.id===d.id);let award=a.awardCents;if(d.v==='awarded'){const n=+val('ed_aidA');if(!(n>0&&n<=100000))return aidDlg(a.id,tt('e_amt0'));award=cents(n)}if(d.v==='declined')award=0;
 return save('EdDecideAid',{id:a.id,status:d.v,awardCents:award},el,tt('aid_'+d.v),{icon:'volunteer_activism'})};


/* ---------- communication: announcements are recorded; sending is not connected yet ---------- */
const audStu=a=>a==='all'?active():a.startsWith('grade:')?inGrade(+a.slice(6)):a.startsWith('program:')?active().filter(s=>stuProgs(s).some(p=>p.id===a.slice(8))):a.startsWith('section:')?roster(a.slice(8)):[];
const audFams=a=>new Set(audStu(a).map(s=>s.fam)).size;
const audL=a=>a==='all'?tt('wholeSchool'):a==='staff'?tt('allStaff'):a.startsWith('grade:')?gName(+a.slice(6)):a.startsWith('program:')?(prog(a.slice(8))||{name:'\u2014'}).name:a.startsWith('section:')?(sec(a.slice(8))||{name:'\u2014'}).name:a;
AV.com=()=>{const w_=need('com');const head_=areaHead('com',E(canE(),btn('filled','ed_annDlg','campaign',tt('newAnn'))),tt('comSub'));if(w_)return head_+w_;const tab=ui('com','news');
 return head_+comNews()};
function comNews(){const N=ready('com').edAnnouncements;if(!N.length)return MH.emptyView('campaign',tt('noAnn'),tt('noAnnSub'),E(canE(),btn('filled','ed_annDlg','campaign',tt('newAnn'))));
 return note('info',et('notSentNote'))+N.map(n=>`<article class="card outlined ed_post"><div class="ed_posth">${lead('campaign','pri',0)}<div class="grow"><div class="t-title-s">${esc(n.subject)}</div><div class="t-body-s muted">${esc(fMD(new Date(n.createdAt)))} \u00b7 ${et('toAud',{a:audL(n.audience)})}</div></div>${tg('neutral',tt('notSent'))}</div><div class="t-body-m ed_pre" style="margin-top:10px">${esc(n.body)}</div><div class="ed_meta">${n.channels.split(',').filter(Boolean).map(c=>tg('neutral',tt('ch_'+c))).join('')}</div></article>`).join('')}
function annDlg(v={},e={}){v.aud=v.aud||'all';v.ch=v.ch||['email','app'];
 const opts=[['all',tt('wholeSchool')],['staff',tt('allStaff')],...X().programs.map(p=>['program:'+p.id,tt('progParents',{p:p.name})]),...grades().map(g=>['grade:'+g,tt('gradeParents',{g:gName(g)})]),...X().sections.filter(s=>!isAcad(s)).map(s=>['section:'+s.id,s.name])];if(!opts.some(o=>o[0]===v.aud))opts.push([v.aud,audL(v.aud)]);
 openDlg(head(et('newAnn'))+`<div class="dlg-body ed_dlg">${note('info',et('notSentNote'))}<div class="form ed_form" style="padding-top:8px">${sel('ed_nAud',tt('sendTo'),opts,v.aud,{help:v.aud==='staff'?tt('reachStaff',{n:X().staff.length}):tt('reach',{n:audFams(v.aud)})})}
 <div><div class="t-label-l">${et('channels')}</div>${['email','sms','app'].map(c=>ck('ch_'+c,tt('ch_'+c),v.ch.includes(c))).join('')}${e.ch?`<div class="ed_err">${esc(e.ch)}</div>`:''}</div>
 ${tf('ed_nSubj',tt('subject'),v.subj,{err:e.subj,a:'data-autofocus maxlength="150"'})}${ta('ed_nBody',tt('message'),v.body,{err:e.body})}</div></div>${foot(cancelB()+btn('filled','ed_sendAnn','save',tt('saveAnn')))}`)}
const annVals=()=>({aud:val('ed_nAud'),ch:['email','sms','app'].filter(c=>ckV('ch_'+c)),subj:val('ed_nSubj'),body:val('ed_nBody')});
ACT.ed_annDlg=d=>annDlg({aud:d.aud});
ACT.ed_sendAnn=(d,el)=>{const v=annVals(),e={};if(!v.subj)e.subj=tt('e_subj');if(!v.body)e.body=tt('e_body2');if(!v.ch.length)e.ch=tt('e_ch');if(Object.keys(e).length)return annDlg(v,e);
 return save('EdCreateAnnouncement',{audience:v.aud,subject:v.subj,body:v.body,channels:v.ch.join(',')},el,tt('annSaved'),{icon:'campaign'})};
/* ---------- calendar ---------- */
const EKT=['acad','event','admin','isl','off'];
AV.cal=()=>{const w_=need('com');const head_=areaHead('cal',E(canE(),btn('filled','ed_evDlg','add',tt('addEvent'))),tt('calSub'));if(w_)return head_+w_;const EV=ready('com').edEvents;
 const base=ui('calm',null)||iso(new Date(today().getFullYear(),today().getMonth(),1));const first=pd(base);const y=first.getFullYear(),m=first.getMonth();const n=new Date(y,m+1,0).getDate();const cells=[];for(let i=0;i<first.getDay();i++)cells.push(null);for(let d=1;d<=n;d++)cells.push(new Date(y,m,d));
 const on=d=>EV.filter(e=>{const a=pd(e.startsOn),b=pd(e.endsOn||e.startsOn);return d>=addDays(a,0)&&d<=addDays(b,0)||sameDay(d,a)});const wd=[0,1,2,3,4,5,6].map(i=>new Intl.DateTimeFormat(loc(),{weekday:'narrow'}).format(new Date(2026,10,1+i)));
 const evs=EV.filter(e=>{const a=pd(e.startsOn),b=pd(e.endsOn||e.startsOn);return b>=first&&a<=new Date(y,m,n)});
 return head_+`<div class="ed_calh">${ibtn('ed_calNav','chevron_left',tt('prevMonth'),{v:-1}).replace('class="ms ','class="ms flip ')}<div class="t-title-l">${esc(fMY(first))}</div>${ibtn('ed_calNav','chevron_right',tt('nextMonth'),{v:1}).replace('class="ms ','class="ms flip ')}</div>
 <div class="ed_month">${wd.map(x=>`<div class="ed_wd">${esc(x)}</div>`).join('')}${cells.map(d=>{if(!d)return '<div class="ed_mc empty"></div>';const E_=on(d);const off=E_.some(e=>e.kind==='off')||d.getDay()===0||d.getDay()===6;
  return `<div class="ed_mc ${off?'off':''} ${sameDay(d,today())?'today':''}"><span class="num">${d.getDate()}</span>${E_.slice(0,2).map(e=>`<i class="ed_ev k_${e.kind}" title="${esc(e.title)}">${esc(e.title)}</i>`).join('')}${E_.length>2?`<i class="ed_ev more">+${E_.length-2}</i>`:''}</div>`}).join('')}</div>
 <div class="ed_legend" style="margin-top:8px">${EKT.map(k=>`<span><i class="ed_sw k_${k}"></i>${et('ek_'+k)}</span>`).join('')}</div>
 <section class="section">${secH(esc(fMY(first)))}${list(evs.map(e=>row(`<span class="datebox"><b class="num">${pd(e.startsOn).getDate()}</b><small>${esc(fMon(pd(e.startsOn)))}</small></span>`,esc(e.title),et('ek_'+e.kind)+(e.endsOn?' \u00b7 '+et('through',{d:fMD(pd(e.endsOn))}):''),E(canE(),ibtn('ed_evDel','delete',tt('remove'),{id:e.id})))))||MH.emptyView('event',tt('noEventsM'),tt('noEventsSub'),E(canE(),btn('tonal','ed_evDlg','add',tt('addEvent'))))}</section>`};
ACT.ed_calNav=d=>{const b=pd(ui('calm',null)||iso(new Date(today().getFullYear(),today().getMonth(),1)));st.ui.calm=iso(new Date(b.getFullYear(),b.getMonth()+(+d.v),1));render()};
function evDlg(v={},e={}){openDlg(head(et('addEvent'))+`<div class="dlg-body ed_dlg"><div class="form ed_form" style="padding-top:8px">${tf('ed_evN',tt('title'),v.n,{err:e.n,a:'data-autofocus maxlength="120"'})}<div class="row2">${tf('ed_evD',tt('date'),v.d||iso(today()),{type:'date',err:e.d})}${tf('ed_evE',tt('endDate'),v.e,{type:'date',err:e.e,help:tt('optional')})}</div>${sel('ed_evK',tt('type'),EKT.map(k=>[k,tt('ek_'+k)]),v.k||'event',{help:tt('islHelp')})}</div></div>${foot(cancelB()+btn('filled','ed_evSave',null,tt('save')))}`)}
ACT.ed_evDlg=()=>evDlg();
ACT.ed_evSave=(d,el)=>{const v={n:val('ed_evN'),d:val('ed_evD'),e:val('ed_evE'),k:val('ed_evK')},e={};if(!v.n)e.n=tt('e_title');if(!v.d)e.d=tt('e_date');if(v.e&&v.d&&v.e<v.d)e.e=tt('e_end');if(Object.keys(e).length)return evDlg(v,e);
 st.ui.calm=v.d.slice(0,8)+'01';return save('EdCreateEvent',{title:v.n,startsOn:v.d,endsOn:v.e||null,kind:v.k},el,tt('evSaved'),{icon:'event'})};
ACT.ed_evDel=(d,el)=>save('EdDeleteEvent',{id:d.id},el,tt('removed'));


/* ---------- guided work (wave 3): wizards, the Get started checklist, workflows and files on records ----------
   Wizards follow the setup assistants of proven school systems:
   - Set up a school year: PowerSchool "Start of year" setup (school year \u2192 terms \u2192 courses/sections), FACTS SIS "School year
     setup" and Gradelink's setup checklist (terms, classes, tuition), one decision per step with a review before anything is saved.
   - Enroll an applicant: FACTS / Gradelink Admissions "Enroll" (student details \u2192 household \u2192 classes \u2192 contract and deposit).
   - Close a grading period: Gradelink "End of term" and FACTS "Lock grades" / PowerSchool "Store grades": check missing scores,
     comments and attendance, then finalize so grades and report cards stop changing. A manager can reopen it. */
const WZK=['academy','weekend','hifz','adult'];
const PATS={sem:2,tri:3,qtr:4};
const sameTxt=(a,b)=>String(a||'').trim().toLowerCase()===String(b||'').trim().toLowerCase();
/* split [s, e] into n periods of about equal length */
function splitYear(s,e,n){const a=pd(s),b=pd(e);const days=daysBetween(a,b)+1;const out=[];
 for(let i=0;i<n;i++){const s_=addDays(a,Math.round(days*i/n));const e_=i===n-1?b:addDays(a,Math.round(days*(i+1)/n)-1);out.push({s:iso(s_),e:iso(e_)})}return out}
const yearDates=y=>{const a=+String(y).slice(0,4);return{s:a+'-08-24',e:(a+1)+'-06-05'}};
const wzChip=(f,lbl,on)=>`<button type="button" class="chip st ed_wzc ${on?'on':''}" data-act="ed_wzChip" data-f="${f}" data-l="${esc(lbl)}" aria-pressed="${!!on}">${on?ms('check'):''}${esc(lbl)}</button>`;
const chipV=f=>{const e=document.querySelector(`#dlg .ed_wzc[data-f="${f}"]`);return e?e.getAttribute('aria-pressed')==='true':null};
ACT.ed_wzChip=(d,el)=>{const on=el.getAttribute('aria-pressed')!=='true';el.setAttribute('aria-pressed',on);el.classList.toggle('on',on);el.innerHTML=(on?ms('check'):'')+esc(el.dataset.l||'');if(YW&&el.closest('#ed_ywCls'))ywCount()};
const needM=()=>{if(!canM()){snack(tt('askAdmin'),'lock');return false}return true};

/* ===== 1. set up a school year ===== */
let YW=null;
function ywInit(){const x=X();const cur=schoolYearOf(today());const y=x.terms.some(t_=>t_.schoolYear===cur)?nextYear():cur;const dt=yearDates(y);const has=k=>x.programs.some(p=>p.kind===k);
 return{y,s:dt.s,e:dt.e,pat:x.terms.some(t_=>t_.schoolYear===y)?'keep':'sem',per:[],pk:'',
  pg:Object.fromEntries(WZK.map(k=>[k,{on:!has(k)&&k==='academy'&&!x.programs.length,name:tt('pk_'+k),fee:k==='academy'?0:k==='weekend'?40:k==='hifz'?80:30}])),
  grades:GR.slice(),subj:['QUR','ARB','ISL','ELA','MTH','SCI'],cap:16,grp:{weekend:1,hifz:1,adult:1},
  k5:x.set.tuitionK5Cents/100,m68:x.set.tuition68Cents/100,s2:x.set.sibling2Pct,s3:x.set.sibling3Pct,made:{terms:[],prog:{},secs:[]}}}
const ywTermsIn=y=>X().terms.filter(t_=>t_.schoolYear===y);
function ywPer(v){if(v.pat==='keep')return[];const k=v.pat+'|'+v.s+'|'+v.e;if(v.pk!==k||!v.per.length){const n=PATS[v.pat]||2;v.per=v.s&&v.e&&v.e>v.s?splitYear(v.s,v.e,n).map((p,i)=>({n:tt('pn_'+v.pat,{n:i+1}),...p})):[];v.pk=k}return v.per}
const ywHasAcad=v=>X().programs.some(p=>p.kind==='academy')||v.pg.academy.on;
const ywKindOn=(v,k)=>X().programs.some(p=>p.kind===k)||v.pg[k].on;
/* the classes the wizard will create: academy grade \u00d7 subject, plus numbered groups for each other program; existing names are skipped */
function ywPlan(v){const out=[];const has=n=>X().sections.some(s=>sameTxt(s.name,n))||v.made.secs.some(m=>sameTxt(m,n));
 if(ywHasAcad(v))v.grades.forEach(g=>v.subj.forEach(su=>{const n=L(course(su).name)+' \u00b7 '+gName(g);if(!has(n))out.push({kind:'academy',name:n,subject:su,g})}));
 ['weekend','hifz','adult'].forEach(k=>{if(!ywKindOn(v,k))return;const p=X().programs.find(x=>x.kind===k);const base=p?p.name:v.pg[k].name;const n0=Math.max(0,Math.min(20,+v.grp[k]||0));
  for(let i=1;i<=n0;i++){const n=base+' \u00b7 '+tt('grpN',{n:i});if(!has(n))out.push({kind:k,name:n,subject:k==='hifz'?'QUR':k==='weekend'?'ISL':'OTH',g:null})}});return out}
function ywCount(){const w=YW;if(!w)return;w.read();const e=$('#ed_ywN');if(e)e.textContent=tt('ywClsN',{n:ywPlan(w.v).length})}
/* a new wizard object per open keeps labels in the current language; the draft lives in the core under the same id */
function yearWz(){YW=MH.wizard({id:'education.year',title:tt('yearWz'),finishLabel:tt('ywFinish'),get initial(){return X()?ywInit():{}},
 steps:[
  {id:'yr',title:tt('ywYear'),sub:tt('ywYearSub'),
   render:(v,e)=>{const ex=ywTermsIn(v.y);return `${sel('ed_ywY',tt('schoolYear'),[[schoolYearOf(today()),schoolYearOf(today())],[nextYear(),nextYear()]],v.y,{help:tt('ywYearHelp')})}
    <div class="row2">${MH.field({id:'ed_ywS',label:tt('firstDay'),kind:'date',value:v.s,err:e.s,autofocus:true})}${MH.field({id:'ed_ywE',label:tt('lastDay'),kind:'date',value:v.e,err:e.e})}</div>
    ${ex.length?note('info',et('ywHasTerms',{n:ex.length,y:v.y})):''}`},
   read:()=>({y:MH.val('ed_ywY'),s:MH.val('ed_ywS'),e:MH.val('ed_ywE')}),
   validate:v=>{const e={};if(!v.s)e.s=tt('e_date');if(!v.e)e.e=tt('e_date');else if(v.s&&v.e<=v.s)e.e=tt('e_end');else if(v.s&&daysBetween(pd(v.s),pd(v.e))>400)e.e=tt('e_yearLong');return e},
   summary:v=>[[tt('schoolYear'),esc(v.y)],[tt('ywDates'),esc(fMDY(pd(v.s)))+' \u2013 '+esc(fMDY(pd(v.e)))]]},
  {id:'gp',title:tt('gradingPeriods'),sub:tt('ywGpSub'),
   render:(v,e)=>{const ex=ywTermsIn(v.y);const opts=[...(ex.length?[['keep',tt('ywKeep',{n:ex.length})]]:[]),['sem',tt('pat_sem')],['tri',tt('pat_tri')],['qtr',tt('pat_qtr')]];
    const per=ywPer(v);return `<div><div class="t-label-l" style="margin-bottom:6px">${et('ywPattern')}</div>${seg('ywPat',opts,v.pat)}</div>
    ${v.pat==='keep'?list(ex.map(t_=>row(lead('date_range','lo'),esc(t_.name),esc(fMD(pd(t_.startsOn)))+' \u2013 '+esc(fMDY(pd(t_.endsOn))),''))):
    per.map((p,i)=>`<div class="ed_wzper"><div class="t-label-l num">${i+1}</div>${MH.field({id:'ed_ywPn'+i,label:tt('termName'),value:p.n,err:e['n'+i]})}<div class="row2">${MH.field({id:'ed_ywPs'+i,label:tt('startDate'),kind:'date',value:p.s,err:e['s'+i]})}${MH.field({id:'ed_ywPe'+i,label:tt('endDate'),kind:'date',value:p.e,err:e['e'+i]})}</div></div>`).join('')}
    ${v.pat==='keep'?'':`<div class="t-body-s muted">${et('ywGpHelp')}</div>`}`},
   read:v=>{if(v.pat==='keep')return{};return{per:v.per.map((p,i)=>({n:MH.val('ed_ywPn'+i)??p.n,s:MH.val('ed_ywPs'+i)??p.s,e:MH.val('ed_ywPe'+i)??p.e}))}},
   validate:v=>{const e={};if(v.pat==='keep')return e;v.per.forEach((p,i)=>{if(!p.n)e['n'+i]=tt('e_name');if(!p.s)e['s'+i]=tt('e_date');if(!p.e)e['e'+i]=tt('e_date');else if(p.s&&p.e<p.s)e['e'+i]=tt('e_end');
     if(i&&p.s&&v.per[i-1].e&&p.s<=v.per[i-1].e)e['s'+i]=tt('e_overlap');if(ywTermsIn(v.y).some(t_=>sameTxt(t_.name,p.n))&&!v.made.terms.includes(p.n))e['n'+i]=tt('e_termDup',{y:v.y})});return e},
   summary:v=>v.pat==='keep'?[[tt('gradingPeriods'),et('ywKeep',{n:ywTermsIn(v.y).length})]]:v.per.map(p=>[p.n,esc(fMD(pd(p.s)))+' \u2013 '+esc(fMDY(pd(p.e)))])},
  {id:'pg',title:tt('programs'),sub:tt('ywPgSub'),
   render:(v,e)=>`${X().programs.length?`<div class="t-label-l">${et('ywHave')}</div>${list(X().programs.map(p=>row(lead(PKICON[p.kind]||'category','pri'),esc(p.name),et('pk_'+p.kind),tg('ok',tt('done')))))}`:''}
    ${WZK.filter(k=>!X().programs.some(p=>p.kind===k)).map(k=>{const g=v.pg[k];return `<div class="ed_wzpg">${ck('ywOn_'+k,tt('pk_'+k)+' \u00b7 '+tt('pkd_'+k),g.on)}<div class="row2">${MH.field({id:'ed_ywPgN_'+k,label:tt('progName'),value:g.name,err:e['n_'+k]})}${MH.field({id:'ed_ywPgF_'+k,label:tt('monthlyFee'),kind:'number',value:g.fee,err:e['f_'+k],attrs:'inputmode="decimal" min="0"',help:tt('feeHelp')})}</div></div>`}).join('')}`,
   read:v=>{const pg=JSON.parse(JSON.stringify(v.pg));WZK.forEach(k=>{if(!$('#ed_ywPgN_'+k))return;pg[k]={on:ckV('ywOn_'+k),name:MH.val('ed_ywPgN_'+k),fee:MH.val('ed_ywPgF_'+k)}});return{pg}},
   validate:v=>{const e={};WZK.forEach(k=>{const g=v.pg[k];if(!g.on||X().programs.some(p=>p.kind===k))return;if(!g.name)e['n_'+k]=tt('e_name');if(g.fee===''||!(+g.fee>=0))e['f_'+k]=tt('e_amount0')});
    if(!X().programs.length&&!WZK.some(k=>v.pg[k].on))e.none=tt('e_oneProg');if(e.none)snack(e.none,'error');return e},
   summary:v=>{const n=WZK.filter(k=>v.pg[k].on&&!X().programs.some(p=>p.kind===k));return[[tt('ywNewProgs'),n.length?n.map(k=>esc(v.pg[k].name)+(+v.pg[k].fee?' \u00b7 '+esc(usd(cents(+v.pg[k].fee)))+et('perMonth'):'')).join('<br>'):et('none')]]}},
  {id:'cl',title:tt('sectionsT'),sub:tt('ywClSub'),
   render:(v,e)=>`<div id="ed_ywCls">${ywHasAcad(v)?`<div class="t-label-l">${et('ywGrades')}</div><div class="chips">${GR.map(g=>wzChip('yg_'+g,gName(g),v.grades.includes(g))).join('')}</div>
    <div class="t-label-l" style="margin-top:8px">${et('ywSubjects')}</div><div class="chips">${COURSES.filter(c=>c.id!=='OTH').map(c=>wzChip('ys_'+c.id,L(c.name),v.subj.includes(c.id))).join('')}</div>
    ${MH.field({id:'ed_ywCap',label:tt('capacity'),kind:'number',value:v.cap,err:e.cap,attrs:'inputmode="numeric" min="1" max="200"',help:tt('ywCapHelp')})}`:''}
    ${['weekend','hifz','adult'].filter(k=>ywKindOn(v,k)).map(k=>MH.field({id:'ed_ywG_'+k,label:tt('ywGroups',{p:(X().programs.find(p=>p.kind===k)||{name:v.pg[k].name}).name}),kind:'number',value:v.grp[k],err:e['g_'+k],attrs:'inputmode="numeric" min="0" max="20"'})).join('')}
    ${note('class','<span id="ed_ywN">'+et('ywClsN',{n:ywPlan(v).length})+'</span>')}<div class="t-body-s muted">${et('ywClHelp')}</div></div>`,
   read:v=>{const r={grp:{...v.grp}};if(chipV('yg_0')!=null){r.grades=GR.filter(g=>chipV('yg_'+g));r.subj=COURSES.map(c=>c.id).filter(id=>chipV('ys_'+id));r.cap=MH.val('ed_ywCap')}
    ['weekend','hifz','adult'].forEach(k=>{const x=MH.val('ed_ywG_'+k);if(x!=null)r.grp[k]=x});return r},
   validate:v=>{const e={};if(ywHasAcad(v)&&!(+v.cap>=1&&+v.cap<=200))e.cap=tt('e_cap');['weekend','hifz','adult'].forEach(k=>{const n=v.grp[k];if(ywKindOn(v,k)&&(n===''||!(+n>=0&&+n<=20)))e['g_'+k]=tt('e_groups')});return e},
   summary:v=>{const P_=ywPlan(v);return[[tt('ywClsNew'),P_.length?esc(P_.slice(0,8).map(c=>c.name).join(', ')+(P_.length>8?' '+tt('andMore',{n:P_.length-8}):'')):et('none')]]}},
  {id:'tu',title:tt('ywTuition'),sub:tt('ywTuSub'),
   render:(v,e)=>`${ywHasAcad(v)?`<div class="row2">${MH.field({id:'ed_ywK5',label:tt('tuK5'),kind:'number',value:v.k5,err:e.k5,attrs:'inputmode="decimal" min="0"',help:tt('perStuYear')})}${MH.field({id:'ed_ywM68',label:tt('tu68'),kind:'number',value:v.m68,err:e.m68,attrs:'inputmode="decimal" min="0"',help:tt('perStuYear')})}</div>`:''}
    <div class="row2">${MH.field({id:'ed_ywS2',label:tt('sib2'),kind:'number',value:v.s2,err:e.s2,attrs:'inputmode="numeric" min="0" max="100"',help:'%'})}${MH.field({id:'ed_ywS3',label:tt('sib3'),kind:'number',value:v.s3,err:e.s3,attrs:'inputmode="numeric" min="0" max="100"',help:'%'})}</div>
    <div class="t-body-s muted">${et('ywTuHelp')}</div>`,
   read:v=>{const r={s2:MH.val('ed_ywS2'),s3:MH.val('ed_ywS3')};if($('#ed_ywK5')){r.k5=MH.val('ed_ywK5');r.m68=MH.val('ed_ywM68')}return r},
   validate:v=>{const e={};['k5','m68'].forEach(k=>{if(v[k]===''||!(+v[k]>=0))e[k]=tt('e_amount0')});['s2','s3'].forEach(k=>{if(v[k]===''||!(+v[k]>=0&&+v[k]<=100))e[k]=tt('e_pct')});return e},
   summary:v=>[ywHasAcad(v)?[tt('tuK5'),esc(usd(cents(+v.k5)))]:null,ywHasAcad(v)?[tt('tu68'),esc(usd(cents(+v.m68)))]:null,[tt('sib2'),esc(v.s2+'%')],[tt('sib3'),esc(v.s3+'%')]]}],
 review:{render:v=>note('info',et('ywReview'))},
 onFinish:async v=>{const x=X();const M=v.made;let n=0;
  try{
   if(v.pat!=='keep')for(const p of v.per){if(M.terms.includes(p.n)||ywTermsIn(v.y).some(t_=>sameTxt(t_.name,p.n)))continue;await MH.db.m('EdCreateTerm',{name:p.n,schoolYear:v.y,startsOn:p.s,endsOn:p.e});M.terms.push(p.n);n++}
   const pid={...M.prog};x.programs.forEach(p=>{if(!pid[p.kind])pid[p.kind]=p.id});
   for(const k of WZK){const g=v.pg[k];if(!g.on||pid[k])continue;const r=await MH.db.m('EdCreateProgram',{name:g.name,kind:k,schedule:null,monthlyFeeCents:cents(+g.fee||0)});pid[k]=M.prog[k]=r.edProgram_insert.id;n++}
   for(const c of ywPlan(v)){if(!pid[c.kind])continue;await MH.db.m('EdCreateSection',{programId:pid[c.kind],name:c.name,subject:c.subject,gradeLevel:c.g,teacherId:null,room:null,period:null,capacity:Math.round(+v.cap||16)});M.secs.push(c.name);n++}
   const s0=x.set,nw={tuitionK5Cents:cents(+v.k5),tuition68Cents:cents(+v.m68),sibling2Pct:Math.round(+v.s2),sibling3Pct:Math.round(+v.s3)};
   if(Object.keys(nw).some(k=>nw[k]!==s0[k]))await MH.db.m('EdSaveSettings',{...nw,chronicPct:s0.chronicPct});
  }catch(e){MH.refresh('education.');snack(tt('wzPart',{n,e:e.message||tt('err')}),'error');return null}
  await MH.refresh('education.');st.area='acad';st.ui.acad='sec';st.stack=[];snack(tt('ywDone',{y:v.y}),'event_available');if(MH.view==='education')render();return true}});return YW}
SEGH.ywPat=p=>{const w=YW;if(!w)return;w.read();w.v.pat=p;w.v.pk='';w.errs={};w.draw()};
ACT.ed_yearWz=()=>{if(!needM())return;yearWz().open()};

/* ===== 2. enroll an accepted applicant ===== */
const digits=p=>String(p||'').replace(/\D/g,'').slice(-10);
function enrollWz(a){const id=a.id;const parts=a.childName.trim().split(/\s+/);const acad_=a.programKind==='academy';
 const match=X().families.find(f=>digits(a.phone)&&f.g.some(g=>digits(g.phone)===digits(a.phone)));
 return MH.wizard({id:'education.enroll.'+id,title:tt('enrollT',{c:a.childName}),finishLabel:tt('enroll'),
  initial:{first:parts[0],last:parts.slice(1).join(' ')||parts[0],dob:a.birthDate||'',g:acad_&&a.gradeLevel!=null?a.gradeLevel:'',status:a.schoolYear===schoolYearOf(today())?'active':'incoming',
   fam:match?match.id:'new',fname:parts.length>1?parts[parts.length-1]:a.guardianName.trim().split(/\s+/).pop(),gn:a.guardianName,rel:'guardian',ph:a.phone,em:a.email||'',plan:acad_?'p10':'none',
   secs:X().sections.filter(s=>!isAcad(s)&&prog(s.prog)&&prog(s.prog).kind===a.programKind).slice(0,1).map(s=>s.id),con:!!a.contractSigned,dep:!!a.depositPaid,fid:null,sid:null},
  steps:[
   {id:'stu',title:tt('student'),sub:tt('ewStuSub'),
    render:(v,e)=>`<div class="row2">${MH.field({id:'ed_ewF',label:tt('firstName'),value:v.first,err:e.first,autofocus:true})}${MH.field({id:'ed_ewL',label:tt('lastName'),value:v.last,err:e.last})}</div>
     <div class="row2">${MH.field({id:'ed_ewD',label:tt('dob'),kind:'date',value:v.dob,optional:true})}${acad_?MH.field({id:'ed_ewG',label:tt('grade'),kind:'select',value:v.g,options:GR.map(g=>[g,gName(g)])}):''}</div>
     ${MH.field({id:'ed_ewS',label:tt('status'),kind:'select',value:v.status,options:[['active',tt('st_active')],['incoming',tt('st_incoming')]],help:tt('ewStatusHelp',{y:a.schoolYear})})}`,
    read:()=>({first:MH.val('ed_ewF'),last:MH.val('ed_ewL'),dob:MH.val('ed_ewD'),g:acad_?MH.val('ed_ewG'):'',status:MH.val('ed_ewS')}),
    validate:v=>{const e={};if(!v.first)e.first=tt('e_name');if(!v.last)e.last=tt('e_name');return e},
    summary:v=>[[tt('student'),esc(v.first+' '+v.last)],v.dob?[tt('dob'),esc(fMDY(pd(v.dob)))]:null,acad_?[tt('grade'),esc(gName(+v.g))]:[tt('program'),et('pk_'+a.programKind)],[tt('status'),et('st_'+v.status)]]},
   {id:'fam',title:tt('family'),sub:tt('ewFamSub'),
    render:(v,e)=>`${v.fid?note('check_circle',et('ewFamMade')):''}${MH.field({id:'ed_ewFam',label:tt('family'),kind:'select',value:v.fam,options:[['new',tt('newFamilyT')],...X().families.map(f=>[f.id,famName(f)])],help:match&&v.fam===match.id?tt('ewMatch',{f:famName(match)}):tt('famHelp')})}
     ${v.fam==='new'&&!v.fid?`${MH.field({id:'ed_ewFn',label:tt('famName'),value:v.fname,err:e.fname,help:tt('ewFnHelp')})}
     <div class="row2">${MH.field({id:'ed_ewGn',label:tt('gName'),value:v.gn,err:e.gn})}${MH.field({id:'ed_ewRel',label:tt('relation'),kind:'select',value:v.rel,options:['mother','father','guardian','other'].map(r=>[r,relL(r)])})}</div>
     <div class="row2">${MH.field({id:'ed_ewPh',label:tt('phone'),kind:'tel',value:v.ph,err:e.ph,dir:'ltr'})}${MH.field({id:'ed_ewEm',label:tt('email'),kind:'email',value:v.em,err:e.em,optional:true,dir:'ltr'})}</div>
     ${MH.field({id:'ed_ewPl',label:tt('tuitionPlan'),kind:'select',value:v.plan,options:PLANS.map(p=>[p,tt('plan_'+p)])})}`:''}`,
    read:v=>{const r={fam:MH.val('ed_ewFam')??v.fam};if($('#ed_ewFn'))Object.assign(r,{fname:MH.val('ed_ewFn'),gn:MH.val('ed_ewGn'),rel:MH.val('ed_ewRel'),ph:MH.val('ed_ewPh'),em:MH.val('ed_ewEm'),plan:MH.val('ed_ewPl')});return r},
    validate:v=>{const e={};if(v.fam!=='new'||v.fid)return e;if(!v.fname)e.fname=tt('e_name');if(v.gn.length<2)e.gn=tt('e_g');if(!phoneOk(v.ph))e.ph=tt('e_ph');if(!emailOk(v.em))e.em=tt('e_em');return e},
    summary:v=>v.fam==='new'&&!v.fid?[[tt('family'),et('newFam',{n:v.fname})],[tt('guardian'),esc(v.gn)+' \u00b7 '+esc(relL(v.rel))],[tt('phone'),`<span dir="ltr">${esc(v.ph)}</span>`],[tt('tuitionPlan'),et('plan_'+v.plan)]]:[[tt('family'),esc(famName(fam(v.fid||v.fam)))]]},
   {id:'cls',title:tt('st_cls'),sub:acad_?tt('ewClsAcad',{g:gName(+(a.gradeLevel||0))}):tt('ewClsSub'),
    render:v=>{const ss=X().sections.filter(s=>!isAcad(s));return ss.length?ss.map(s=>ck('ewc_'+s.id,s.name+' \u00b7 '+((prog(s.prog)||{}).name||'')+' \u00b7 '+tt('stuOf',{a:roster(s.id).length,b:s.capacity}),v.secs.includes(s.id))).join(''):MH.emptyView('class',tt('ewNoCls'),tt('ewNoClsSub'))},
    read:()=>({secs:X().sections.filter(s=>!isAcad(s)&&ckV('ewc_'+s.id)).map(s=>s.id)}),
    summary:v=>[[tt('st_cls'),[acad_?esc(gName(+v.g)):'',...v.secs.map(id=>sec(id)?esc(sec(id).name):'')].filter(Boolean).join('<br>')||et('noneYet')]]},
   {id:'con',title:tt('ewCon'),sub:tt('ewConSub'),
    render:(v,e)=>`${ck('ew_con',tt('conSigned'),v.con,e.con)}${ck('ew_dep',tt('conDep'),v.dep,e.dep)}${e.con||e.dep?`<div class="ed_err">${et('needContract')}</div>`:''}
     <div class="t-body-s muted" style="margin:4px 0 12px">${et('ewDepHelp')}</div>${MH.files.attach({module:'education',entity:'application',entityId:id,title:tt('appDocs'),sensitive:true})}`,
    read:()=>({con:ckV('ew_con'),dep:ckV('ew_dep')}),
    validate:v=>{const e={};if(!v.con)e.con=tt('needContract');if(!v.dep)e.dep=tt('needContract');return e},
    summary:v=>[[tt('conSigned'),v.con?et('yes'):et('no')],[tt('conDep'),v.dep?et('yes'):et('no')]]}],
  onFinish:async v=>{const a2=appById(id)||a;
   try{if(!a2.contractSigned||!a2.depositPaid)await MH.db.m('EdUpdateApplication',appVars(a2,{contractSigned:true,depositPaid:true}));
    if(!v.fid){if(v.fam==='new'){const r=await MH.db.m('EdCreateFamily',{name:v.fname,address:null,carTag:null,plan:v.plan,guardianName:v.gn,relation:v.rel,phone:v.ph,email:v.em||null});v.fid=r.edFamily_insert.id}else v.fid=v.fam}
    if(!v.sid){const r=await MH.db.m('EdEnrollApplication',{id,familyId:v.fid,firstName:v.first,lastName:v.last,gradeLevel:acad_&&v.g!==''?+v.g:null,birthDate:v.dob||null,status:v.status,enrolledOn:iso(today())});v.sid=r.edStudent_insert.id}
    for(const s of v.secs){if(isAcad(sec(s)))continue;await MH.db.m('EdAddToSection',{sectionId:s,studentId:v.sid})}
   }catch(e){MH.refresh('education.');snack((e.message||tt('err'))+' '+tt('ewRetry'),'error');return null}
   await MH.refresh('education.');snack(tt('enrolledMsg',{c:v.first+' '+v.last}),'how_to_reg');return true}})}
let EW=null;
ACT.ed_enrollWz=d=>{const a=appById(d.id);if(!a)return;const w=EW=enrollWz(a);if(w.hasDraft())return w.open();const o={};const c=document.querySelector('.ed_ck[data-f="con_signed"]');if(c){o.con=ckV('con_signed');o.dep=ckV('con_dep')}w.open(o)};

/* ===== 3. close (finalize) a grading period ===== */
function cwCheck(term){const out={gr:[],com:[],att:[],attFrom:null};if(!term)return out;const t0=pd(term.startsOn),t1=pd(term.endsOn);
 gbSecs().forEach(s=>{const r=roster(s.id);if(!r.length)return;const A=asgIn(s.id,term);let miss=0;A.forEach(a=>r.forEach(x=>{if(!(GX().sc[a.id]||{})[x.id])miss++}));
  const noA=!A.length;if(miss||noA)out.gr.push({s,miss,noA});const R_=RX();const nc=r.filter(x=>{const e=R_&&R_.entry(x.id,s.id,term.id);return !(e&&e.comment)}).length;if(nc)out.com.push({s,nc,n:r.length})});
 if(acad().length&&AX()){const days=new Set(AX().days);const from=pd(attFrom());const end=t1<today()?t1:today();out.attFrom=t0<from?from:null;
  for(let d=t0<from?from:t0;d<=end;d=addDays(d,1)){if(isOffDay(d))continue;if(!days.has(iso(d)))out.att.push(d)}}
 return out}
const cwTerm=v=>X().terms.find(t_=>t_.id===v.term);
const cwAck=(k,n)=>n?`<div style="margin-top:8px">${ck('cw_'+k,tt('cwAck_'+k),false)}</div>`:'';
function closeWz(){return MH.wizard({id:'education.close',title:tt('closePeriod'),finishLabel:tt('cwFinish'),initial:{},
 steps:[
  {id:'per',title:tt('cwPeriod'),sub:tt('cwPeriodSub'),
   render:(v,e)=>{const T_=X().terms.filter(t_=>!t_.finalizedAt);return T_.length?MH.field({id:'ed_cwT',label:tt('gradingPeriod'),kind:'select',value:v.term,err:e.term,options:T_.map(t_=>[t_.id,t_.name+' \u00b7 '+t_.schoolYear+' \u00b7 '+fMD(pd(t_.startsOn))+' \u2013 '+fMDY(pd(t_.endsOn))]),autofocus:true})+
    (cwTerm(v)&&pd(cwTerm(v).endsOn)>today()?note('info',et('cwEarly',{d:fMDY(pd(cwTerm(v).endsOn))})):''):MH.emptyView('task_alt',tt('cwNone'),tt('cwNoneSub'))},
   read:v=>({term:MH.val('ed_cwT')??v.term}),
   validate:v=>cwTerm(v)&&!cwTerm(v).finalizedAt?{}:{term:tt('e_pickTerm')},
   summary:v=>{const t_=cwTerm(v);return t_?[[tt('gradingPeriod'),esc(t_.name+' \u00b7 '+t_.schoolYear)],[tt('ywDates'),esc(fMD(pd(t_.startsOn)))+' \u2013 '+esc(fMDY(pd(t_.endsOn)))]]:[]}},
  {id:'gr',title:tt('cwGrades'),sub:tt('cwGradesSub'),
   render:(v,e)=>{const C=cwCheck(cwTerm(v)).gr;return (C.length?list(C.map(c=>row(lead('grading','hi'),esc(c.s.name),c.noA?et('cwNoAsg'):et('cwMiss',{n:c.miss}),'','ed_open',{k:'gb',id:c.s.id,a:'gb'}))):note('check_circle',et('cwGrOk')))+cwAck('gr',C.length)+(e.ack?`<div class="ed_err">${esc(e.ack)}</div>`:'')},
   read:()=>({ackGr:ckV('cw_gr')}),
   validate:v=>cwCheck(cwTerm(v)).gr.length&&!v.ackGr?{ack:tt('e_ack')}:{},
   summary:v=>{const C=cwCheck(cwTerm(v)).gr;return[[tt('cwGrades'),C.length?et('cwIssues',{n:C.length}):et('cwAllGood')]]}},
  {id:'com',title:tt('rcComments'),sub:tt('cwComSub'),
   render:(v,e)=>{const C=cwCheck(cwTerm(v)).com;return (C.length?list(C.map(c=>row(lead('edit_note','md'),esc(c.s.name),et('commentsN',{a:c.n-c.nc,b:c.n}),'','ed_open',{k:'gb',id:c.s.id,a:'gb'}))):note('check_circle',et('cwComOk')))+cwAck('com',C.length)+(e.ack?`<div class="ed_err">${esc(e.ack)}</div>`:'')},
   read:()=>({ackCom:ckV('cw_com')}),
   validate:v=>cwCheck(cwTerm(v)).com.length&&!v.ackCom?{ack:tt('e_ack')}:{},
   summary:v=>{const C=cwCheck(cwTerm(v)).com;return[[tt('rcComments'),C.length?et('cwIssues',{n:C.length}):et('cwAllGood')]]}},
  {id:'att',title:tt('a_att'),sub:tt('cwAttSub'),
   render:(v,e)=>{const C=cwCheck(cwTerm(v));const A=C.att;return (A.length?note('event_busy',et('cwAttMiss',{n:A.length}),'ed_warnn')+`<div class="t-body-m">${esc(A.slice(0,12).map(fMD).join(' \u00b7 '))}${A.length>12?' '+esc(tt('andMore',{n:A.length-12})):''}</div>`:note('check_circle',et('cwAttOk')))+
    (C.attFrom?`<div class="t-body-s muted" style="margin-top:8px">${et('cwAttWindow',{d:fMDY(C.attFrom)})}</div>`:'')+cwAck('att',A.length)+(e.ack?`<div class="ed_err">${esc(e.ack)}</div>`:'')},
   read:()=>({ackAtt:ckV('cw_att')}),
   validate:v=>cwCheck(cwTerm(v)).att.length&&!v.ackAtt?{ack:tt('e_ack')}:{},
   summary:v=>{const A=cwCheck(cwTerm(v)).att;return[[tt('a_att'),A.length?et('cwAttMiss',{n:A.length}):et('cwAllGood')]]}}],
 review:{render:()=>note('lock',et('cwReview'))},
 onFinish:async v=>{const t_=cwTerm(v);const r=await MH.mutate('EdFinalizeTerm',{id:t_.id},{refresh:['education.'],success:tt('cwDone',{t:t_.name}),icon:'lock'});return r}})}
ACT.ed_closeWz=d=>{if(!needM())return;const miss=['gr','rec','att','com'].filter(k=>!ready(k));if(miss.length){miss.forEach(k=>LD[k]());snack(tt('loadingData'),'hourglass_empty');return}
 const w=closeWz();if(w.hasDraft()&&!d.id)return w.open();const T_=X().terms.filter(t_=>!t_.finalizedAt);const def=T_.find(t_=>t_.id===d.id)||T_.filter(t_=>pd(t_.startsOn)<=today()).pop()||T_[0];w.discard();w.open({term:def?def.id:''})};
ACT.ed_reopen=async(d,el)=>{const t_=X().terms.find(x=>x.id===d.id);if(!t_)return;
 openDlg(head(et('reopenT',{t:t_.name}))+`<div class="dlg-body ed_dlg"><p class="t-body-m">${et('reopenSub')}</p></div>${foot(cancelB()+btn('filled','ed_reopenGo',null,tt('reopen'),{id:t_.id}))}`)};
ACT.ed_reopenGo=(d,el)=>save('EdReopenTerm',{id:d.id},el,tt('reopened'),{icon:'lock_open'});

/* ===== Get started checklist (MH.register onboarding) ===== */
function edOnboarding(){const ok=f=>()=>{const x=X();if(!x){if(MH.can('education','view'))LD.base();return null}return f(x)};
 return[{id:'year',title:tt('ob1'),sub:tt('ob1s'),done:ok(x=>x.terms.length>0),act:'ed_yearWz'},
  {id:'prog',title:tt('ob2'),sub:tt('ob2s'),done:ok(x=>x.programs.length>0),act:'ed_progDlg'},
  {id:'sec',title:tt('ob3'),sub:tt('ob3s'),done:ok(x=>x.sections.length>0),act:'ed_secDlg'},
  {id:'stf',title:tt('ob4'),sub:tt('ob4s'),done:ok(x=>x.staff.length>0),act:'ed_stfDlg'},
  {id:'stu',title:tt('ob5'),sub:tt('ob5s'),done:ok(x=>x.students.length>0),act:'ed_stuDlg'}]}

/* ===== workflows and files on records ===== */
const wfCard=(entity,id,label)=>MH.workflowCard({module:'education',entity,entityId:id,entityLabel:label});
const docs=(entity,id,title,sens,help)=>`<section class="section">${help?`<div class="t-body-s muted" style="margin-bottom:8px">${esc(help)}</div>`:''}${MH.files.attach({module:'education',entity,entityId:id,title,sensitive:!!sens})}</section>`;
const OPENREC={student:['stu','stu'],family:['fam','stu'],class:['sec','acad'],staff:['staff','stf']};
function edOpenRecord(entity,id){if(entity==='application'){st.area='adm';st.stack=[];st.ui.adm='pipe';st.ui.openApp=id;go('education');return}
 const o=OPENREC[entity];if(!o)return;st.area=o[1];st.stack=[{k:o[0],id}];go('education')}
/* an application opened from a workflow item opens once its data is in */
function pendingApp(){const id=st.ui.openApp;if(!id||!ready('adm'))return;st.ui.openApp=null;if(apps().some(a=>a.id===id))setTimeout(()=>appDlg(id),0)}



/* ---------- reports: computed from stored records ---------- */
AV.rep=()=>{const w_=need('att','gr','bill','adm');const head_=areaHead('rep',btn('tonal','ed_print','print',tt('print')),tt('repSub'));if(w_)return head_+w_;
 if(!X().students.length)return head_+MH.emptyView('bar_chart',tt('noRep'),tt('noRepSub'));
 const G=grades();const caps=g=>Math.max(16,...X().sections.filter(s=>s.gradeLevel===g).map(s=>s.capacity));const enr=G.map(g=>[gName(g),inGrade(g).length,caps(g),'']);
 const term=curTerm();const dist={A:0,B:0,C:0,D:0,F:0};acad().filter(s=>s.gradeLevel>=3).forEach(s=>X().sections.filter(x=>isAcad(x)&&x.gradeLevel===s.gradeLevel).forEach(x=>{const l=letter(grade(x.id,s.id,term));if(l!=='\u2014')dist[l[0]]++}));const dn=sum(Object.values(dist));
 const att=G.map(g=>{const c=inGrade(g).map(s=>attCount(s.id));const n=sum(c.map(x=>x.n));return[gName(g),n?sum(c.map(x=>x.P+x.T))/n*100:0,100,'']});
 const ag={cur:0,d30:0,d60:0,d90:0};BX().fams.forEach(f=>{const a=BX().acct(f).ag;for(const k in ag)ag[k]+=a[k]});const am=Math.max(...Object.values(ag),1);
 const A=apps();const fun=STAGES.map(k=>[tt('stg_'+k),A.filter(a=>STAGES.indexOf(a.stage)>=STAGES.indexOf(k)&&a.decision!=='declined').length]);const fm=Math.max(...fun.map(x=>x[1]),1);
 const progs=X().programs.map(p=>[p.name,active().filter(s=>stuProgs(s).some(x=>x.id===p.id)).length]);const pm=Math.max(1,...progs.map(x=>x[1]));
 return head_+`<div class="ed_rgrid">${card(`<div class="t-title-s">${et('enrByGrade')}</div>${G.length?hbars(enr,v=>v):`<div class="t-body-m muted">${et('noRows')}</div>`}`)}
 ${card(`<div class="t-title-s">${et('enrByProg')}</div>${progs.length?hbars(progs.map(([l,v])=>[l,v,pm,'ter']),v=>v):`<div class="t-body-m muted">${et('noRows')}</div>`}`)}
 ${card(`<div class="t-title-s">${et('rateByGrade')}</div>${AX().days.length?hbars(att,v=>v.toFixed(1)+'%'):`<div class="t-body-m muted">${et('noAttYet')}</div>`}`)}
 ${card(`<div class="t-title-s">${et('gradeDist')}</div><div class="t-body-s muted">${term?esc(term.name):''}</div>${dn?hbars(Object.entries(dist).map(([k,v])=>[k,v,dn,k==='D'||k==='F'?'bad':'']),v=>v+' \u00b7 '+pct(v,dn)+'%'):`<div class="t-body-m muted">${et('noGradesYet')}</div>`}`)}
 ${card(`<div class="t-title-s">${et('arAging')}</div>${hbars(Object.entries(ag).map(([k,v])=>[tt('ag_'+k),v,am,k==='d60'||k==='d90'?'bad':'']),v=>usd(v))}`)}
 ${card(`<div class="t-title-s">${et('admFunnel')}</div>${A.length?hbars(fun.map(([l,v])=>[l,v,fm,'ter']),v=>v):`<div class="t-body-m muted">${et('noApps')}</div>`}`)}</div>`};
/* ---------- California compliance checklist (information only, not legal advice) ---------- */
const SRC={psa:['Education Code \u00a733190','https://www.cde.ca.gov/sp/ps/affidavit.asp'],reg:['Education Code \u00a748222 (via CDE)','https://www.cde.ca.gov/sp/ps/psaffedcode.asp'],fp:['Education Code \u00a744237 (via CDE)','https://www.cde.ca.gov/sp/ps/psaffedcode.asp'],
 imm:['Health and Safety Code \u00a7120325\u2013120375 \u00b7 CDPH','https://www.cdph.ca.gov/Programs/CID/DCDC/Pages/Immunization/School/tk-12-immunizations.aspx'],immrep:['Health and Safety Code \u00a7120375 \u00b7 CCR \u00a76075 \u00b7 CDPH','https://www.cdph.ca.gov/Programs/CID/DCDC/Pages/Immunization/School/tk-12-reports.aspx'],
 mr:['Penal Code \u00a711165.7 \u00b7 CDE','https://www.cde.ca.gov/ls/ss/ap/childabusereportingguide.asp'],tb:['Verify with CDE','https://www.cde.ca.gov/sp/ps/']};
function caItems(){const x=X();const S_=SX();const AXd=AX();const td=iso(today());const G=grades().filter(g=>inGrade(g).length);
 const nt=AXd&&!isOffDay(today())?G.filter(g=>!inGrade(g).some(s=>(AXd.day[s.id]||{})[td])):[];const yr=today().getFullYear();const psaOpen=new Date(yr,9,1),psaClose=new Date(yr,9,15);
 const items=[{k:'psa',st:today()>=psaOpen&&today()<=psaClose?'due':'verify',due:tt('psaDue',{y:today()>psaClose?yr+1:yr}),det:tt('psaDet'),go:null},
  {k:'reg',st:!G.length?'verify':nt.length?'due':'ok',due:tt('daily'),det:!G.length?tt('noAcadStu'):nt.length?tt('regDue',{n:nt.length}):tt('regOk'),go:'att'}];
 if(S_){const fpP=x.staff.filter(s=>s.active&&staffIssues(s).includes('fp'));const mrM=x.staff.filter(s=>s.active&&staffIssues(s).includes('mr'));const imm=acad().filter(s=>!immStatus(s).ok);const tb=x.staff.filter(s=>s.active&&staffIssues(s).includes('tb'));
  items.push({k:'fp',st:fpP.length?'act':x.staff.length?'ok':'verify',due:tt('beforeHire'),det:fpP.length?tt('fpDet',{n:fpP.map(s=>s.name).join(', ')}):x.staff.length?tt('allCleared'):tt('noStaff'),go:'stf'},
   {k:'imm',st:imm.length?'act':acad().length?'ok':'verify',due:tt('immDue'),det:tt('immDet',{n:imm.length}),go:'stu'},
   {k:'immrep',st:'verify',due:tt('verifyCDPH'),det:tt('immrepDet',{k:inGrade(0).length,s:inGrade(7).length}),go:null},
   {k:'mr',st:mrM.length?'act':x.staff.length?'ok':'verify',due:tt('mrDue'),det:tt('mrDet',{n:mrM.length}),go:'stf'},
   {k:'tb',st:'verify',due:tt('verifyCDE'),det:tt('tbDet',{n:tb.length}),go:'stf'})}
 return items}
const CAT_={ok:['ok','compliant'],due:['warn','dueToday'],act:['bad','actionNeeded'],verify:['info','verify']};
AV.ca=()=>{LD.att();LD.com();if(canE())LD.sens();const it=caItems();return areaHead('ca','',tt('caSub'))+note('info',`<b>${et('notLegal')}</b> ${et('notLegalSub')}`,'ed_warnn')+(canE()?'':note('lock',et('caNeedEdit')))+
 statTiles([['check_circle',it.filter(x=>x.st==='ok').length,tt('compliant')],['error',it.filter(x=>x.st==='act'||x.st==='due').length,tt('actionNeeded')],['help',it.filter(x=>x.st==='verify').length,tt('verify')]])+
 `<section class="section">${it.map(x=>`<article class="card outlined ed_ca"><div class="ed_posth">${lead({ok:'task_alt',due:'schedule',act:'priority_high',verify:'help'}[x.st],{ok:'pri',due:'md',act:'hi',verify:'ter'}[x.st])}<div class="grow"><div class="t-title-m">${et('ca_'+x.k)}</div><div class="t-body-s muted">${et('dueL')}: ${esc(x.due)}</div></div>${tg(CAT_[x.st][0],tt(CAT_[x.st][1]))}</div>
  <div class="t-body-m" style="margin-top:10px">${et('caw_'+x.k)}</div><div class="t-body-m muted" style="margin-top:6px">${esc(x.det)}</div>
  <div class="ed_caf"><a class="ed_src st" href="${SRC[x.k][1]}" target="_blank" rel="noopener">${ms('open_in_new','sm')}${esc(SRC[x.k][0])}</a>${x.go?btn('text','ed_area',null,tt('openArea'),{v:x.go}):''}</div></article>`).join('')}</section>
 <div class="t-body-s muted">${et('caFoot')}</div>`};


/* ---------- styles (theme tokens only) ---------- */
const CSS=`
@media(pointer:coarse){.ed_sc,.ed_juz button,.seg.ed_seg{min-height:48px}.ed_link2,.ed_src{min-height:48px}}
.ed_top{display:flex;align-items:flex-end;justify-content:space-between;gap:12px;flex-wrap:wrap;padding-block:8px 12px}
.ed_topr{align-items:center}
.ed_wrap{container-type:inline-size;font-variant-numeric:tabular-nums}.ed_dlg{font-variant-numeric:tabular-nums}
h1.ed_h,h2.ed_h,h3.ed_h{margin:0}
.ed_shell{display:block}
.ed_side{display:none}
@container (min-width:960px){.ed_shell{display:grid;grid-template-columns:200px minmax(0,1fr);gap:24px;align-items:start}.ed_side{display:flex;flex-direction:column;gap:2px;position:sticky;top:84px}.ed_navchips{display:none!important}}
.ed_sn{display:flex;align-items:center;gap:12px;height:44px;border-radius:22px;border:0;background:none;padding:0 12px;font-size:14px;font-weight:500;color:var(--on-surface-variant);text-align:start;width:100%}
.ed_sn>*{position:relative;z-index:1}.ed_sn .ms{font-size:20px}.ed_sn .l{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ed_sn.on{background:var(--secondary-container);color:var(--on-secondary-container);font-weight:700}.ed_sn.on .ms{font-variation-settings:'FILL' 1,'wght' 400,'GRAD' 0,'opsz' 24}
.ed_navchips{margin-bottom:12px}
.ed_ah{display:flex;align-items:flex-end;justify-content:space-between;gap:12px;flex-wrap:wrap;padding-block:4px 16px}
.ed_backbar{display:flex;align-items:center;gap:8px;margin:0 0 12px;margin-inline-start:-8px;flex-wrap:wrap}
.ed_bt{flex:1;min-width:160px}
.ed_tabs .tab{flex:1 0 auto}
.ed_tools{display:flex;gap:12px;align-items:center;flex-wrap:wrap}
.ed_search{flex:1;min-width:220px;height:48px}
.ed_gsel{min-width:180px}.ed_gsel select{height:48px;padding-block:8px}
.ed_rm{flex:1;min-width:0;display:flex;align-items:center;gap:16px;border:0;background:none;text-align:start;color:inherit;padding:8px;margin:-8px;margin-inline-end:0;border-radius:12px;font:inherit}
.ed_rm .grow{flex:1;min-width:0}.ed_rm>*{position:relative;z-index:1}
.ed_bar{margin-top:6px;max-width:220px}
.ed_trail{display:flex;flex-direction:column;align-items:flex-end;gap:4px;flex:none;position:relative;z-index:1;text-align:end}
.li .grow{position:relative;z-index:1}
.avatar.ed_av32{width:32px;height:32px;font-size:12px}
.avatar.ed_avl{width:64px;height:64px;font-size:24px}
.ed_atttop{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:12px 0 4px;flex-wrap:wrap}
.ed_attrow{display:flex;align-items:center;gap:8px 12px;padding:8px 0;border-top:1px solid var(--outline-variant);flex-wrap:wrap}
.ed_attn{flex:1;min-width:160px;display:flex;align-items:center;gap:8px}
.ed_ell{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
.seg.ed_seg{height:40px;flex:none;max-width:100%}
.seg.ed_seg button{padding:0 12px;font-size:12px;justify-content:center}
.seg.ed_seg button.on[data-v=U],.seg.ed_seg button.on[data-v=nw]{background:var(--error-container);color:var(--on-error-container)}
.seg.ed_seg button.on[data-v=T]{background:var(--warn-container);color:var(--on-warn-container)}
.seg.ed_seg button.on[data-v=E]{background:var(--tertiary-container);color:var(--on-tertiary-container)}
@media(max-width:599px){.ed_attrow .seg.ed_seg{width:100%;display:flex}.ed_attrow .seg.ed_seg button{flex:1;padding:0 4px}.ed_row2{grid-template-columns:minmax(0,1fr)}}
.ed_red{color:var(--error)}
.ed_form .tf.err select,.ed_form .tf.err textarea{border:2px solid var(--error)}
.ed_form .check-row{min-height:44px}
.ed_ckerr .cb{border-color:var(--error)}
.ed_err{color:var(--error);font-size:12px;line-height:16px;padding:0 4px}
.ed_meta{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.ed_pre{white-space:pre-wrap;overflow-wrap:anywhere}
.ed_prof{display:flex;gap:16px;align-items:center;flex-wrap:wrap;margin-bottom:12px}
.ed_note{margin-bottom:12px}.ed_note a{color:var(--primary);font-weight:600}
.ed_warnn{background:var(--warn-container);color:var(--on-warn-container)}
.ed_g2{grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr))}
.ed_g3{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr))}
.ed_hbars{display:grid;gap:8px;margin-top:8px}
.ed_hb{display:grid;grid-template-columns:minmax(72px,150px) minmax(0,1fr) auto;gap:10px;align-items:center}
.ed_hbl{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ed_hbt{height:12px;border-radius:6px;background:var(--surface-highest);overflow:hidden}
.ed_hbt i{display:block;height:100%;background:var(--primary);border-radius:6px}.ed_hbt i.bad{background:var(--error)}.ed_hbt i.ter{background:var(--tertiary)}
.ed_qa{display:grid;gap:8px;grid-template-columns:repeat(auto-fill,minmax(150px,1fr))}
.ed_qb{display:flex;flex-direction:column;align-items:flex-start;gap:8px;padding:16px;border-radius:12px;border:0;background:var(--surface-c);color:var(--on-surface);text-align:start;font-weight:600;min-height:48px}
.ed_qb .ms{color:var(--primary)}.ed_qb>*{position:relative;z-index:1}
.ed_bell .li{min-height:44px}.ed_bl.on{background:var(--secondary-container);color:var(--on-secondary-container)}.ed_bl.dh{background:var(--tertiary-container);color:var(--on-tertiary-container)}
.ed_bt1{min-width:96px;flex:none}
.ed_tbl{overflow-x:auto;border-radius:12px;border:1px solid var(--outline-variant);background:var(--panel)}
.ed_tbl table{width:100%;border-collapse:collapse;font-size:14px}
.ed_tbl th,.ed_tbl td{height:48px;padding:6px 12px;border-bottom:1px solid var(--outline-variant);text-align:start;vertical-align:middle}
.ed_tbl th{font-size:12px;font-weight:600;color:var(--on-surface-variant);background:var(--surface-low);white-space:nowrap}
.ed_tbl tr:last-child td{border-bottom:0}.ed_tbl tbody tr:hover{background:color-mix(in srgb,var(--on-surface) 8%,transparent)}
.ed_tbl .num{text-align:end}
.ed_sheet th{min-width:92px;white-space:normal;vertical-align:bottom}.ed_ah1{font-size:11px;color:var(--primary)}
.ed_stk{position:sticky;inset-inline-start:0;background:var(--panel);z-index:1;min-width:150px}
th.ed_stk{background:var(--surface-low)}
.ed_sc{min-width:48px;height:40px;border-radius:8px;border:0;background:none;color:var(--on-surface);font-weight:600;font-size:14px}
.ed_sc.f_m,.ed_sw.f_m{background:var(--error-container);color:var(--on-error-container)}.ed_sc.f_l,.ed_sw.f_l{background:var(--warn-container);color:var(--on-warn-container)}.ed_sc.f_e,.ed_sw.f_e{background:var(--surface-highest)}
.ed_sw{display:inline-block;width:12px;height:12px;border-radius:3px;margin-inline-end:6px;vertical-align:-1px;background:var(--surface-highest)}
.ed_sw.jz{background:var(--primary)}.ed_sw.jt{background:var(--tertiary)}
.ed_legend{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:12px;color:var(--on-surface-variant)}
.ed_link2{border:0;background:none;color:var(--primary);font:inherit;font-weight:600;text-align:start;padding:4px 6px;min-height:40px;border-radius:8px}
.ed_tt td{padding:4px}.ed_tt th{text-align:center}
.ed_cell{width:100%;min-width:52px;height:48px;border-radius:8px;border:1px solid transparent;display:grid;place-items:center;gap:0;font-size:12px;line-height:14px;color:var(--on-surface)}
.ed_cell>*{position:relative;z-index:1}.ed_cell span{font-size:10px}
.c_QUR,.c_ARB,.c_ISL{background:var(--tertiary-container);color:var(--on-tertiary-container)}.c_ELA,.c_SST{background:var(--primary-container);color:var(--on-primary-container)}
.c_MTH,.c_SCI{background:var(--secondary-container);color:var(--on-secondary-container)}.c_PEA{background:var(--surface-highest);color:var(--on-surface)}
.ed_cell.bad{border:2px solid var(--error);background:var(--error-container);color:var(--on-error-container)}
.ed_brk td{background:var(--surface-c);font-size:12px;color:var(--on-surface-variant);padding:6px 12px}.ed_brk.dh td{background:var(--tertiary-container);color:var(--on-tertiary-container);font-weight:600}
.ed_conf{display:flex;gap:12px;align-items:center;flex-wrap:wrap;padding:16px;border-radius:12px;background:var(--error-container);color:var(--on-error-container);margin-bottom:12px}
.ed_conf .grow{flex:1;min-width:200px}
.ed_alert{display:flex;gap:12px;align-items:center;flex-wrap:wrap;padding:16px;border-radius:12px;background:var(--error);color:var(--on-error);margin-bottom:16px}
.ed_alert .grow{flex:1;min-width:200px}.ed_alert .btn.filled{background:var(--on-error);color:var(--error)}
.ed_pn{width:32px;height:32px;border-radius:8px;background:var(--surface-highest);display:grid;place-items:center;font-weight:700;flex:none;font-size:13px}
.ed_funnel{display:flex;align-items:center;gap:4px;flex-wrap:wrap;margin-bottom:12px}
.ed_fs{display:flex;flex-direction:column;align-items:center;padding:6px 12px;border-radius:12px;background:var(--surface-c);min-width:64px}.ed_fs b{font-size:18px}
.ed_board{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(220px,1fr);gap:12px;overflow-x:auto;padding-bottom:8px}
.ed_col{background:var(--surface-low);border-radius:12px;padding:8px;min-height:120px}
.ed_colh{display:flex;justify-content:space-between;align-items:center;padding:4px 6px}
.ed_kc{display:block;width:100%;text-align:start;margin-top:8px;padding:10px 12px;border-radius:12px;border:1px solid var(--outline-variant);background:var(--panel);color:var(--on-surface)}
.ed_kc>*{position:relative;z-index:1}.ed_ce{padding:12px 6px}
.ed_steps2{display:flex;gap:4px;overflow-x:auto;padding-bottom:4px}
.ed_step{flex:1;min-width:64px;display:flex;flex-direction:column;align-items:center;gap:4px;text-align:center;color:var(--on-surface-variant)}
.ed_dot{width:28px;height:28px;border-radius:50%;border:2px solid var(--outline);display:grid;place-items:center;font-size:12px;font-weight:700}
.ed_step.done .ed_dot{background:var(--primary);border-color:var(--primary);color:var(--on-primary)}.ed_step.done .ed_dot .ms{font-size:16px}
.ed_step.cur{color:var(--primary)}.ed_step.cur .ed_dot{border-color:var(--primary);color:var(--primary)}
.ed_pubhead{border-radius:12px;background:var(--primary-container);color:var(--on-primary-container);padding:16px;display:flex;gap:12px;align-items:center;margin-bottom:12px}
.ed_share{display:flex;gap:16px;align-items:center;flex-wrap:wrap}.ed_share .qr{padding:6px}
.ed_link{color:var(--primary);margin-top:4px}
.ed_cal30{display:grid;grid-template-columns:repeat(10,minmax(0,1fr));gap:4px}
.ed_d{height:36px;border-radius:8px;background:var(--surface-c);display:grid;place-items:center;font-size:11px;font-weight:700;line-height:12px}
.ed_d small{font-weight:400;font-size:10px}
.ed_d.P{background:var(--primary-container);color:var(--on-primary-container)}.ed_d.T{background:var(--warn-container);color:var(--on-warn-container)}
.ed_d.E{background:var(--tertiary-container);color:var(--on-tertiary-container)}.ed_d.U{background:var(--error-container);color:var(--on-error-container)}
.ed_legend i.ed_d{display:inline-block;width:12px;height:12px;border-radius:3px;margin-inline-end:6px;vertical-align:-1px}
.ed_juz{display:grid;grid-template-columns:repeat(10,minmax(0,1fr));gap:6px}
.ed_juz button{height:44px;border-radius:10px;border:1px solid var(--outline-variant);background:none;color:var(--on-surface-variant);font-weight:700;font-size:13px}
.ed_juz button.on{background:var(--primary);border-color:transparent;color:var(--on-primary)}.ed_juz button.on.tested{background:var(--tertiary);color:var(--surface-lowest)}
.ed_juz button span{position:relative;z-index:1}
@media(max-width:599px){.ed_juz{grid-template-columns:repeat(6,minmax(0,1fr))}}
.ed_wrow{display:grid;grid-template-columns:minmax(0,1fr) minmax(60px,1fr) auto;gap:12px;align-items:center;padding:8px 0}
.ed_scale{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.ed_scale span{background:var(--surface-c);border-radius:6px;padding:2px 8px;font-size:12px}
.ed_lines div{display:flex;justify-content:space-between;gap:12px;padding:6px 0}.ed_lines div+div{border-top:1px solid var(--outline-variant)}
.ed_fut td{color:var(--on-surface-variant);font-style:italic}.ed_cr{color:var(--primary)}
.ed_rc{background:var(--panel);border:1px solid var(--outline-variant);border-radius:12px;padding:20px}
.ed_rch{display:flex;align-items:center;gap:12px;flex-wrap:wrap;border-bottom:1px solid var(--outline-variant);padding-bottom:12px;margin-bottom:8px}
.ed_rct{margin-inline-start:auto;text-align:end}
.ed_sig{display:flex;gap:24px;margin-top:32px;flex-wrap:wrap}.ed_sig div{flex:1;min-width:140px;font-size:12px;color:var(--on-surface-variant)}.ed_sig span{display:block;border-top:1px solid var(--outline);margin-bottom:4px}
.ed_cards{display:grid;gap:16px;grid-template-columns:repeat(auto-fill,minmax(240px,1fr))}
.ed_cc{border:1px solid var(--outline-variant);border-radius:12px;overflow:hidden;background:var(--panel);text-align:start;padding:0;color:var(--on-surface);display:flex;flex-direction:column}
.ed_cc>*{position:relative;z-index:1}.ed_cct{min-height:100px;padding:16px;position:relative;width:100%}.ed_cci{position:absolute;inset-inline-end:12px;bottom:8px;font-size:36px;opacity:.5}.ed_ccb{padding:12px 16px}
.ed_banner{border-radius:12px;padding:16px 20px;min-height:120px;display:flex;align-items:flex-end;gap:8px;margin-bottom:8px}.ed_banner .icon-btn{color:inherit;align-self:flex-start}
.ed_streamg{display:grid;gap:16px}@media(min-width:840px){.ed_streamg{grid-template-columns:200px minmax(0,1fr);align-items:start}}
.ed_compose{display:flex;align-items:center;gap:12px;width:100%;text-align:start;color:var(--on-surface)}.ed_compose>*{position:relative;z-index:1}
.ed_post{margin-top:12px}.ed_posth{display:flex;gap:12px;align-items:center;flex-wrap:wrap}.ed_posth .grow{flex:1;min-width:0}
.ed_cms{padding:8px 12px;background:var(--surface-c);border-radius:8px;margin-top:10px;display:grid;gap:4px}
.ed_cmrow{display:flex;gap:8px;margin-top:10px;border-top:1px solid var(--outline-variant);padding-top:8px;align-items:center}
.ed_cmrow input{flex:1;min-width:0;height:40px;border-radius:20px;border:1px solid var(--outline);padding:0 16px;background:transparent;color:var(--on-surface);font-size:14px}
.ed_msgs{display:flex;flex-direction:column;gap:8px;margin-top:12px;min-width:0}.ed_bub{max-width:85%;min-width:0;padding:10px 12px;border-radius:12px;background:var(--surface-c);align-self:flex-start;overflow-wrap:anywhere}.ed_bub.me{align-self:flex-end;background:var(--primary-container);color:var(--on-primary-container)}
.ed_emh{display:flex;gap:12px;align-items:center}
.ed_calh{display:flex;align-items:center;justify-content:center;gap:8px;margin-bottom:8px}
.ed_month{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px}
.ed_wd{text-align:center;font-size:12px;font-weight:600;color:var(--on-surface-variant);padding:4px 0}
.ed_mc{min-height:84px;border-radius:8px;background:var(--surface-low);padding:4px;min-width:0;overflow:hidden;font-size:12px}
.ed_mc.empty{background:none}.ed_mc.off{background:var(--surface-c)}.ed_mc.today{outline:2px solid var(--primary)}
.ed_ev{display:block;font-variant-numeric:tabular-nums;font-size:11px;line-height:14px;border-radius:4px;padding:1px 4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px;font-style:normal}
.k_acad{background:var(--primary-container);color:var(--on-primary-container)}.k_event{background:var(--tertiary-container);color:var(--on-tertiary-container)}.k_admin{background:var(--secondary-container);color:var(--on-secondary-container)}
.k_isl{background:var(--primary);color:var(--on-primary)}.k_off{background:var(--warn-container);color:var(--on-warn-container)}.ed_ev.more{background:none;color:var(--on-surface-variant)}
@media(max-width:599px){.ed_mc{min-height:48px}.ed_ev{height:6px;padding:0;font-size:0}.ed_ev.more{display:none}}
.ed_pbar{display:flex;flex-wrap:wrap;align-items:center;gap:12px;padding:12px 16px;border-radius:12px;background:var(--tertiary-container);color:var(--on-tertiary-container);margin-bottom:16px}
.ed_pbar .grow{flex:1;min-width:180px}.ed_pbar .tf .lbl{background:var(--tertiary-container)}
.ed_portal{max-width:960px}
.ed_cards2{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr))}
.ed_pg{display:grid;gap:0 16px;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));margin-top:4px}
.ed_pg>span{display:flex;justify-content:space-between;gap:8px;padding:4px 0;border-bottom:1px solid var(--outline-variant)}
.ed_tagno{min-width:56px;font-weight:700;padding:6px 8px;border-radius:8px;background:var(--secondary-container);color:var(--on-secondary-container);text-align:center;flex:none}
.ed_ca{margin-top:12px}.ed_caf{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-top:12px}
.ed_src{color:var(--primary);display:inline-flex;align-items:center;gap:4px;font-weight:600;text-decoration:none;min-height:40px;padding:0 8px;border-radius:20px}.ed_src>*{position:relative;z-index:1}
.ed_rgrid{display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr))}
.ed_upc{display:none}@media(min-width:840px){.ed_upc{display:block}}
.ed_colc{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:2px;height:160px;align-items:end}
.ed_cl{display:flex;flex-direction:column;justify-content:flex-end;align-items:center;height:100%;min-width:0;cursor:default;border-radius:4px}
.ed_cl:hover{background:color-mix(in srgb,var(--on-surface) 8%,transparent)}
.ed_cl i{display:block;width:min(70%,28px);background:var(--primary);border-radius:4px 4px 0 0}
.ed_clv{font-size:11px;color:var(--on-surface-variant);min-height:14px}.ed_clx{font-size:10px;color:var(--on-surface-variant);min-height:14px;white-space:nowrap;border-top:1px solid var(--outline-variant);width:100%;text-align:center;padding-top:2px}
.ed_cbank{display:flex;flex-wrap:wrap;gap:8px;overflow:visible}.ed_cbank .chip{height:auto;min-height:32px;white-space:normal;text-align:start;padding-block:6px;max-width:100%}
.ed_rccm{padding:8px 0;border-top:1px solid var(--outline-variant)}
.ed_wzper{display:grid;gap:8px;padding-top:12px;border-top:1px solid var(--outline-variant)}.ed_wzper:first-of-type{border-top:0}
.ed_wzpg{display:grid;gap:4px;padding-top:8px;border-top:1px solid var(--outline-variant)}
.ed_wzc{min-height:40px}@media(pointer:coarse){.ed_wzc{min-height:48px}}
@media print{.ed_side,.ed_navchips,.ed_backbar .icon-btn,.ed_backbar .btn-row,.ed_top{display:none!important}.ed_rc{border:0;padding:0}}
.ed_main .stat{min-width:0}.ed_main .stat .v{overflow-wrap:anywhere}
`;

/* ---------- register ---------- */
const HOMEACT={dash:['ed_take','fact_check','takeAtt'],adm:['ed_newApp','person_add','newApp'],stu:['ed_stuDlg','person_add','addStu'],acad:['ed_secDlg','add','addSec'],att:['ed_take','fact_check','takeAtt'],beh:['ed_incDlg','report','logInc'],hz:['ed_hzLog','edit_note','logLesson'],
 stf:['ed_stfDlg','person_add','addStaff'],bill:['ed_payDlg','add_card','recordPay'],com:['ed_annDlg','campaign','newAnn'],cal:['ed_evDlg','add','addEvent'],gb:['ed_asgDlg','add','newAsg']};
const PGACT={stu:p=>['ed_stuDlg','edit','edit',{id:p.id}],hz:p=>['ed_hzLog','edit_note','logLesson',{id:p.id}],stmt:p=>['ed_payDlg','add_card','recordPay',{id:p.id}],sec:p=>['ed_take','fact_check','takeAtt',{id:p.id}],gb:p=>['ed_asgDlg','add','newAsg',{id:p.id}],fam:p=>['ed_stuDlg','person_add','addStu',{fam:p.id}]};
function boot(){Object.assign(W,window.MH_EDU_I18N||{});register({key:'education',icon:'school',core:false,defaultOn:true,order:60,css:CSS,seed:'EdSeedDemo',
 i18n:(()=>{const I={en:{mod_education:'Education',mod_education_d:'School management: admissions, students, grades, attendance, billing and Hifz'},ar:{mod_education:'\u0627\u0644\u062a\u0639\u0644\u064a\u0645',mod_education_d:'\u0625\u062f\u0627\u0631\u0629 \u0627\u0644\u0645\u062f\u0631\u0633\u0629: \u0627\u0644\u0642\u0628\u0648\u0644 \u0648\u0627\u0644\u0637\u0644\u0627\u0628 \u0648\u0627\u0644\u062f\u0631\u062c\u0627\u062a \u0648\u0627\u0644\u062d\u0636\u0648\u0631 \u0648\u0627\u0644\u0631\u0633\u0648\u0645 \u0648\u0627\u0644\u062a\u062d\u0641\u064a\u0638'}};for(const k in W){I.en['ed_'+k]=W[k][0];I.ar['ed_'+k]=W[k][1]}return I})(),
 view(){return shellView()},
 summary(){const x=X();if(!x){LD.base();return ''}return tt('sum',{s:active().length,p:x.programs.length})},
 home(){if(!MH.can('education','view'))return null;LD.base();if(!X())return null;LD.att();LD.bill();LD.adm();LD.com();LD.rec();if(canE())LD.sens();
  const ac=acad();const AXd=AX();const td=iso(today());const tk=AXd?ac.filter(s=>(AXd.day[s.id]||{})[td]):[];const pres=AXd?tk.filter(s=>'PT'.includes(AXd.day[s.id][td])).length:0;const past=BX()?BX().fams.filter(f=>['d30','d60','d90'].includes(collStage(f))):[];
  const tiles_=[];if(ac.length)tiles_.push({icon:'fact_check',value:tk.length?pct(pres,tk.length)+'%':'\u2014',label:tt('homeAtt'),act:'ed_go',data:{v:'att'},alert:false});if(past.length)tiles_.push({icon:'receipt_long',value:usd(sum(past.map(f=>BX().acct(f).bal))),label:tt('homePast'),act:'ed_go',data:{v:'bill',t:'coll'},alert:true});
  const ev=ready('com')?ready('com').edEvents.filter(e=>pd(e.endsOn||e.startsOn)>=today()&&e.kind!=='off').slice(0,3):[];
  return{tiles:tiles_,attention:attnItems().slice(0,4),upcoming:ev.map(e=>({date:pd(e.startsOn),title:e.title,sub:tt('a_cal')+' \u00b7 '+tt('ek_'+e.kind),act:'ed_go',data:{v:'cal'}}))}},
 search(q){const x=X();if(!x){if(MH.can('education','view'))LD.base();return[]}const R=[];const m=s=>String(s||'').toLowerCase().includes(q);
  x.students.filter(s=>m(s.name)).slice(0,3).forEach(s=>R.push({icon:'person',title:s.name,sub:tt('a_stu')+' \u00b7 '+stuLine(s),act:'ed_open',data:{k:'stu',id:s.id,r:1,a:'stu'}}));
  x.staff.filter(s=>m(s.name)).slice(0,2).forEach(s=>R.push({icon:'badge',title:s.name,sub:tt('a_stf')+' \u00b7 '+roleL(s.role),act:'ed_open',data:{k:'staff',id:s.id,r:1,a:'stf'}}));
  x.sections.filter(s=>m(s.name)).slice(0,2).forEach(s=>R.push({icon:course(s.subject).icon,title:s.name,sub:tt('class')+(s.tch&&staffBy(s.tch)?' \u00b7 '+staffBy(s.tch).name:''),act:'ed_open',data:{k:'sec',id:s.id,r:1,a:'acad'}}));
  x.families.filter(f=>m(f.name)).slice(0,1).forEach(f=>R.push({icon:'family_restroom',title:famName(f),sub:tt('families'),act:'ed_open',data:{k:'fam',id:f.id,r:1,a:'stu'}}));
  return R.slice(0,5)},
 create(){if(!canE())return[];return[['person_add','newApp','ed_newApp'],['person_add','addStu','ed_stuDlg'],['fact_check','takeAtt','ed_take'],['add_card','recordPay','ed_payDlg'],['report','logInc','ed_incDlg'],['edit_note','logLesson','ed_hzLog'],['campaign','newAnn','ed_annDlg']].map(([icon,k,act])=>({icon,label:tt(k),act}))},
 fab(){if(!canE()||!X())return null;const p=top();let a=p?PGACT[p.k]&&PGACT[p.k](p):SOON.has(st.area)?null:st.area==='stf'&&ui('stf','dir')==='subs'?['ed_absDlg','person_off','recAbs']:st.area==='adm'&&ui('adm','pipe')==='re'?null:HOMEACT[st.area];if(!a)return null;return{icon:a[1],label:tt(a[2]),act:a[0],data:a[3]||{}}},
 actions:ACT,onboarding:edOnboarding,openRecord:edOpenRecord,
 onInput(e){const id=e.target.id;const map={ed_q:['q','#ed_stuList',stuListH],ed_fq:['fq','#ed_famList',famListH],ed_bq:['bq','#ed_bList',billListH],ed_dq:['dq','#ed_dList',disListH]};
  if(!map[id])return false;st.ui[map[id][0]]=e.target.value;const l=$(map[id][1]);if(l)l.innerHTML=map[id][2]();return true},
 onChange(e){const id=e.target.id,v=e.target.value;
  const H={ed_gf:()=>{st.ui.gf=v;const l=$('#ed_stuList');if(l)l.innerHTML=stuListH()},ed_tsel:()=>{st.ui.tsel=v;render()},ed_attDay:()=>{if(v){st.ui.attDay=v;render()}},ed_covDay:()=>{if(v){st.ui.covDay=v;render()}},ed_abT:()=>{const x=absVals();x.secs=null;x.sub='';absDlg(x)},ed_abD:()=>absDlg(absVals()),ed_btT:()=>batchDlg({t:v,i:val('ed_btI'),d:val('ed_btD')}),ed_btD:()=>batchDlg({t:val('ed_btT'),i:val('ed_btI'),d:v}),
   ed_fP:()=>appForm(appVals(),{},st.ui.formPub),ed_iG:()=>{const x=incVals();x.sid=null;incDlg(x)},ed_mG:()=>meritDlg({g:v}),ed_sFam:()=>{const x=stuVals();stuDlg(null,x)},
   ed_scP:()=>{const x={p:v,n:val('ed_scN'),su:val('ed_scSu'),g:val('ed_scG'),t:val('ed_scT'),r:val('ed_scR'),pe:val('ed_scPe'),c:val('ed_scC')};secDlg(null,x)},
   ed_ywY:()=>{const w_=YW;if(!w_)return;w_.read();Object.assign(w_.v,yearDates(v));w_.v.pat=ywTermsIn(v).length?'keep':w_.v.pat==='keep'?'sem':w_.v.pat;w_.v.pk='';w_.draw()},
   ed_ewFam:()=>{if(!EW)return;EW.read();EW.errs={};EW.draw()},
   ed_nAud:()=>annDlg(annVals()),ed_hSid:()=>hzDlg(v),ed_hS:()=>{const x=hzVals();x.f=undefined;x.t=undefined;hzDlg(x.sid,x)},ed_pF:()=>payDlg(v,{m:segV('pm')}),ed_ivF:()=>invDlg(v)};
  if(!H[id])return false;H[id]();return true}});
if(location.hash==='#education'&&MH.view!=='education')go('education')}
/* the bilingual strings live in modules/education-parts/i18n.js to keep this file small */
if(window.MH_EDU_I18N)boot();else{const sc=document.createElement('script');const me=document.currentScript&&document.currentScript.src||'modules/education.js';sc.src=me.replace(/education\.js(\?.*)?$/,'')+'education-parts/i18n.js';sc.onload=boot;sc.onerror=()=>{console.error('[education] could not load i18n part');boot()};document.head.appendChild(sc)}

})();
