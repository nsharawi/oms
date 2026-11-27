/* ---------- hifz records: sabaq (new), sabqi (recent revision), manzil (older revision) ---------- */
st.hz={};
const MILES=[[1,P('First juz completed','إتمام أول جزء')],[3,P('Three juz','ثلاثة أجزاء')],[5,P('Five juz','خمسة أجزاء')],[10,P('Ten juz (one third)','عشرة أجزاء (الثلث)')],[15,P('Fifteen juz (half)','خمسة عشر جزءًا (النصف)')],[20,P('Twenty juz','عشرون جزءًا')],[30,P('Khatm: whole Quran memorized','الختمة: حفظ القرآن كاملًا')]];
const QUAL={ex:P('Excellent','ممتاز'),gd:P('Good','جيد'),nw:P('Needs review','يحتاج مراجعة')};
function ensureHz(id){if(st.hz[id])return st.hz[id];const r=rng(hash(id+'hz'));const n=rint(0,9,r);const order=[30,29,28,27,26,1,2,3,25,24,4,5];const juz=new Set(order.slice(0,n));
 const sur=new Set();juz.forEach(j=>{const x=JUZ_SUR[j];if(x)for(let a=x[0];a<=x[1];a++)sur.add(a)});if([1,2,3].every(j=>juz.has(j)))sur.add(2);
 const nextJ=order[n]||6;const s=nextJ===30?78:nextJ>=24&&JUZ_SUR[nextJ]?JUZ_SUR[nextJ][1]:nextJ===1?2:nextJ===2?2:nextJ===3?3:4;const f=rint(1,Math.max(1,AYAT[s-1]-12),r);
 const last=[...juz].slice(-2);const h={juz,sur,sab:{s,f,t:Math.min(AYAT[s-1],f+rint(4,9,r))},sabqi:last.length?last[last.length-1]:30,manzil:{a:last.length?[...juz][0]:30,b:last.length>1?[...juz][Math.max(0,juz.size-3)]:30},log:[],tests:[],ij:[]};
 for(let i=0;i<4;i++){const d=addDays(TODAY,-i-(i>1?2:0));h.log.push({d,sab:{s:h.sab.s,f:Math.max(1,h.sab.f-(i+1)*6),t:Math.max(1,h.sab.f-i*6-1),q:pick(['ex','gd','gd','nw'],r)},sabqi:{j:h.sabqi,q:pick(['ex','gd'],r)},manzil:{j:h.manzil.a,q:pick(['ex','gd','nw'],r)},note:i===0?pick([P('Strong memorization. Watch the madd lengths.','حفظ متقن. يُنتبه إلى مقادير المدود.'),P('Good effort. Review the last page twice at home.','جهد طيب. يُراجع الصفحة الأخيرة مرتين في البيت.'),P('Hesitant in sabqi; extra revision assigned.','تردد في السبقي، وكُلّف بمراجعة إضافية.')],r):'',by:sec(STU.find(x=>x.id===id).secs.includes('hg')?'hg':'hb').tch})}
 [...juz].forEach((j,i)=>{if(i<4)h.tests.push({id:id+'t'+j,j,d:addDays(TODAY,-30*(juz.size-i)),score:rint(78,98,r),res:'pass',by:i%2?'q1':'t0'})});
 if(juz.size>=5&&r()<.5)h.ij.push({d:D(4,30),n:P('Tajweed ijazah, level 1 (Juz 30)','إجازة تجويد، المستوى الأول (جزء عمّ)'),by:'q1'});
 return st.hz[id]=h}
const hzStu=()=>STU.filter(s=>s.status==='active'&&s.progs.includes('hf'));
hzStu().forEach(s=>ensureHz(s.id));
/* ---------- billing: tuition plans, ledger, aid, collections ---------- */
const TUI=g=>g<=5?7800:8400;
const PLANS={an:P('Annual (paid in full, 3% off)','سنوي (دفعة واحدة، خصم 3%)'),p10:P('10 payments, Aug–May','10 دفعات، أغسطس – مايو'),p12:P('12 payments, Jul–Jun','12 دفعة، يوليو – يونيو')};
const FEES={reg:[300,P('Registration fee','رسوم التسجيل')],book:[350,P('Books and technology fee','رسوم الكتب والتقنية')],hf:[90,P('Hifz Program, monthly','برنامج التحفيظ، شهريًا')],ss:[400,P('Sunday School, yearly','مدرسة الأحد، سنويًا')]};
const SIB=[0,10,15];st.sib=[0,10,15];
st.led={};st.aid=[];st.coll={};
const ledger=fid=>st.led[fid]||(st.led[fid]=[]);
const L_=(fid,d,desc,amt,kind,o={})=>ledger(fid).push({id:uid('l'),d,desc,amt:r2(amt),kind,...o});
(function(){const r=rng(5150);
 FAMS.forEach(f=>{const kids=kidsOf(f.id);const ac=kids.filter(s=>s.g!=null).sort((a,b)=>TUI(b.g)-TUI(a.g));
  if(ac.length){f.plan=pick(['an','p10','p10','p12'],r);
   ac.forEach((s,i)=>{L_(f.id,D(6,1),P(`${FEES.reg[1].en} · ${s.first.en}`,`${FEES.reg[1].ar} · ${s.first.ar}`),FEES.reg[0],'chg');L_(f.id,D(7,5),P(`${FEES.book[1].en} · ${s.first.en}`,`${FEES.book[1].ar} · ${s.first.ar}`),FEES.book[0],'chg')});
   const tuition=sum(ac.map(s=>TUI(s.g)));const disc=sum(ac.map((s,i)=>TUI(s.g)*(st.sib[Math.min(i,2)]/100)));f.tuition=tuition;f.disc=disc;
   if(f.plan==='an'){L_(f.id,D(6,15),P('Tuition 2026–27, paid in full','رسوم 2026–27، دفعة كاملة'),tuition,'chg');if(disc)L_(f.id,D(6,15),P('Sibling discount','خصم الإخوة'),-disc,'disc');L_(f.id,D(6,15),P('Pay-in-full discount (3%)','خصم الدفع الكامل (3%)'),-(tuition-disc)*.03,'disc')}
   else{const n=f.plan==='p10'?10:12;const months=f.plan==='p10'?[7,8,9,10,11]:[6,7,8,9,10,11];months.forEach(m=>{L_(f.id,D(m,5),P(`Tuition installment · ${new Date(2026,m,1).toLocaleString('en-US',{month:'long'})}`,`قسط الرسوم · ${new Date(2026,m,1).toLocaleString('ar',{month:'long'})}`),tuition/n,'chg');if(disc)L_(f.id,D(m,5),P('Sibling discount','خصم الإخوة'),-disc/n,'disc')})}}
  kids.filter(s=>s.progs.includes('hf')).forEach(s=>[8,9,10].forEach(m=>L_(f.id,D(m,1),P(`${FEES.hf[1].en} · ${s.first.en}`,`${FEES.hf[1].ar} · ${s.first.ar}`),FEES.hf[0],'chg')));
  kids.filter(s=>s.progs.includes('ss')).forEach(s=>L_(f.id,D(8,1),P(`${FEES.ss[1].en} · ${s.first.en}`,`${FEES.ss[1].ar} · ${s.first.ar}`),FEES.ss[0],'chg'))});
 /* financial aid awards for the current year */
 const acFams=FAMS.filter(f=>f.tuition);acFams.filter((f,i)=>hash(f.id+'aid')%9===0).slice(0,7).forEach((f,i)=>{const award=Math.round(f.tuition*(.15+(i%4)*.1)/50)*50;
  st.aid.push({id:'fa'+i,fam:f.id,year:YEAR.name,st:'awd',income:rint(38,92,r)*1000,size:rint(4,7,r),req:award+500,award,d:D(4,15),notes:''});
  ledger(f.id).filter(x=>x.kind==='chg'&&/Tuition/.test(x.desc.en)).forEach(x=>L_(f.id,x.d,P('Financial aid award','منحة المساعدة المالية'),-award*(x.amt/f.tuition),'aid'))});
 acFams.filter(f=>!st.aid.some(a=>a.fam===f.id)).slice(3,8).forEach((f,i)=>st.aid.push({id:'fb'+i,fam:f.id,year:YEAR.next,st:i<3?'sub':'rev',income:rint(35,80,r)*1000,size:rint(3,8,r),req:rint(15,40,r)*100,award:0,d:addDays(TODAY,-rint(2,20,r)),notes:''}));
 /* payments: most families pay on time; a few fall behind */
 FAMS.forEach(f=>{const lg=ledger(f.id);if(!lg.length)return;const h=hash(f.id+'pay')%100;const behind=h<6?3:h<12?2:h<22?1:0;f.behind=behind;
  const due=[...new Set(lg.filter(x=>x.d<=TODAY).map(x=>+x.d))].sort();const cut=due.length-behind;
  due.slice(0,Math.max(0,cut)).forEach(t=>{const amt=sum(lg.filter(x=>+x.d===t).map(x=>x.amt));if(amt>0)L_(f.id,addDays(new Date(t),rint(-3,4,r)),P('Payment, thank you','دفعة، شكرًا لكم'),-amt,'pay',{m:pick(['card','ach','check','cash'],r)})});
  if(behind>=3)st.coll[f.id]={stage:'hold',log:[{d:D(9,20),t:'rem'},{d:D(10,5),t:'call'},{d:D(10,20),t:'hold'}]};else if(behind===2)st.coll[f.id]={stage:'rem',log:[{d:D(10,10),t:'rem'}]}})})();
const balance=fid=>r2(sum(ledger(fid).filter(x=>x.d<=TODAY||x.kind==='pay').map(x=>x.amt)));
function aging(fid){const lg=ledger(fid).filter(x=>x.d<=TODAY||x.kind==='pay');let credit=-sum(lg.filter(x=>x.amt<0).map(x=>x.amt));const b={cur:0,d30:0,d60:0,d90:0,d90p:0};
 lg.filter(x=>x.amt>0).sort((a,c)=>a.d-c.d).forEach(x=>{const use=Math.min(credit,x.amt);credit-=use;const rem=x.amt-use;if(rem<=0.005)return;const dd=daysBetween(x.d,TODAY);b[dd<=0?'cur':dd<=30?'d30':dd<=60?'d60':dd<=90?'d90':'d90p']+=rem});
 for(const k in b)b[k]=r2(b[k]);return b}
const collStage=fid=>{const a=aging(fid);if(a.d90p>0||a.d90>0)return'd90';if(a.d60>0)return'd60';if(a.d30>0)return'd30';return balance(fid)>0?'cur':'paid'};
w({});
