/* ---------- utilities and energy ---------- */
const UK={e:['kwh','ec','bolt'],g:['therms','gc','local_fire_department'],w:['gal','wc','water_drop']};
const RAMADAN_M=['2025-2','2026-1','2026-2'];
const isRam=d=>RAMADAN_M.includes(d.getFullYear()+'-'+d.getMonth());
function vUtil(){const u=st.util,[unit,ck,ic]=UK[u];const D2=UTIL.slice(-24),vals=D2.map(x=>x[u]),mx=Math.max(...vals),last=D2[D2.length-1],ly=D2[D2.length-13];
 const ch=v=>ly?Math.round((v-ly[u])/ly[u]*100):0;const W2=600,H2=200,bw=W2/D2.length;
 const svg=`<svg class="fc_chart" viewBox="0 0 ${W2} ${H2+28}" role="img" aria-label="${esc(tt('trend24',{u:tt('ut_'+u)}))}">${[0.25,0.5,0.75,1].map(f=>`<line x1="0" x2="${W2}" y1="${H2-H2*f}" y2="${H2-H2*f}" class="fc_gl"/>`).join('')}${D2.map((x,i)=>{const h=x[u]/mx*(H2-8);return`<g><title>${esc(fMY(x.m)+': '+nf(x[u])+' '+tt('u_'+unit)+(isRam(x.m)?' · '+tt('ramadan'):''))}</title><rect x="${i*bw+3}" y="${H2-h}" width="${bw-6}" height="${h}" rx="3" class="${isRam(x.m)?'ram':''} ${i===D2.length-1?'cur':''}"/></g>`}).join('')}${D2.map((x,i)=>i%3===0?`<text x="${i*bw+bw/2}" y="${H2+18}" text-anchor="middle">${esc(fMs(x.m))} ${String(x.m.getFullYear()).slice(2)}</text>`:'').join('')}</svg>`;
 return`<div class="seg fc_useg" role="group">${Object.keys(UK).map(k=>`<button class="st ${u===k?'on':''}" data-act="fc_util" data-v="${k}" aria-pressed="${u===k}">${ms(UK[k][2])}<span>${et('ut_'+k)}</span></button>`).join('')}</div>
 <div class="grid g2 g4 fc_mt">${kpi(ic,nf(last[u]),tt('lastMonth',{u:tt('u_'+unit)}),fMY(last.m))}${kpi('payments',money(last[ck]),tt('lastBill'))}${kpi(ch(last[u])>0?'trending_up':'trending_down',(ch(last[u])>0?'+':'')+ch(last[u])+'%',tt('vsLastYear'))}${kpi('calendar_month',money(sum(D2.slice(-12).map(x=>x[ck]))),tt('twelveMo'))}</div>
 <div class="card outlined fc_mt">${sh(tt('trend24',{u:tt('ut_'+u)}),'',tt('ramadanSpike'))}<div class="fc_chartw">${svg}</div><div class="fc_legend"><span><i class="open"></i>${et('monthly')}</span><span><i class="ram"></i>${et('ramadan')}</span></div></div>
 <div class="fc_cols fc_mt"><section>${sh(tt('meterReads'),btn('tonal','fc_urNew',tt('addReading'),'add'))}<div class="list">${UREAD.slice().sort((a,b)=>b.at-a.at).slice(0,8).map(r=>row({icon:UK[r.u][2],tone:'ter',title:`${nf(r.v)} ${tt('u_'+UK[r.u][0])}`,sub:`${tt('ut_'+r.u)} · ${fDay(r.at)}`})).join('')}</div></section>
 <section>${sh(tt('bills'),btn('tonal','fc_billNew',tt('addBill'),'add'))}<div class="fc_tablew"><table class="fc_table"><thead><tr><th>${et('month')}</th><th class="num">${et('usage')}</th><th class="num">${et('cost')}</th></tr></thead><tbody>${D2.slice(-8).reverse().map(x=>`<tr><td>${esc(fMY(x.m))}${isRam(x.m)?' '+tag('info',tt('ramadan')):''}</td><td class="num">${nf(x[u])}</td><td class="num">${money(x[ck])}</td></tr>`).join('')}</tbody></table></div></section></div>`}
function urForm(e={}){st.redraw=urForm;const u=st.f.u||'e',lastR=UREAD.filter(r=>r.u===u).sort((a,b)=>b.at-a.at)[0];
 dlgForm(tt('addReading'),segF('u',tt('utility'),Object.keys(UK).map(k=>[k,tt('ut_'+k)]))+`<p class="t-body-s muted">${lastR?esc(tt('lastReading',{v:nf(lastR.v),u:tt('u_'+UK[u][0])})+' · '+fDay(lastR.at)):''}</p>`+r2(fld(tt('reading')+' *',inp('v','number','min="0" inputmode="numeric" data-autofocus'),e.v),fld(tt('fDate')+' *',inp('at','date'),e.at)),'fc_urSave',tt('save'),e)}
function billForm(e={}){st.redraw=billForm;
 dlgForm(tt('addBill'),segF('u',tt('utility'),Object.keys(UK).map(k=>[k,tt('ut_'+k)]))+fld(tt('month')+' *',inp('m','month'),e.m)+r2(fld(tt('usage')+' *',inp('use','number','min="0" inputmode="numeric"'),e.use),fld(tt('cost')+' *',inp('cost','number','min="0" step="0.01" inputmode="decimal"'),e.cost)),'fc_billSave',tt('save'),e)}

/* ---------- budget and capital projects ---------- */
const CAT2BUD={hvac:'hvac',plumb:'plumb',elec:'elec',safety:'safety',sec:'safety',av:'av',floor:'bldg',bldg:'bldg',kitchen:'bldg',furn:'bldg',elev:'bldg',veh:'veh'};
const woBud=w=>{const a=asset(w.asset);if(a)return CAT2BUD[a.cat]||'bldg';if(w.team==='jan'||w.type==='setup')return'jan';const r=room(w.room);return r&&['park','plaza','trash'].includes(r.id)?'grounds':'bldg'};
function spendNov(){const by={};WOS.filter(w=>w.status==='done'&&w.done&&w.done.getMonth()===10&&w.done.getFullYear()===2026).forEach(w=>{const k=woBud(w);by[k]=(by[k]||0)+woCost(w)});
 POS.filter(p=>p.status==='received'&&p.at.getMonth()===10).forEach(p=>p.lines.forEach(l=>{const k=['maint'].includes(part(l.p).cat)?'bldg':'jan';by[k]=(by[k]||0)+l.q*l.cost}));return by}
const budRows=()=>{const nov=spendNov();return BUD.map(b=>({...b,spent:b.y+(nov[b.c]||0)}))};
function vBud(){const R2=budRows(),tb=sum(R2.map(r=>r.b)),ts=sum(R2.map(r=>r.spent)),ytdPace=Math.round(11/12*100);
 return`<div class="grid g2 g4">${kpi('account_balance',money(tb),tt('budget2026'))}${kpi('payments',money(Math.round(ts)),tt('spentYTD'),tt('ofBudget',{n:pct(ts,tb)}),pct(ts,tb)>ytdPace?'alert':'')}${kpi('construction',PROJ.length,tt('capProjects'))}${kpi('savings',money(sum(PROJ.map(p=>p.budget-p.spent))),tt('capRemaining'))}</div>
 <div class="card outlined fc_mt">${sh(tt('byCategory'),'',tt('paceNote',{n:ytdPace}))}${R2.sort((a,b)=>b.spent/b.b-a.spent/a.b).map(r=>hbar(tt('bc_'+r.c),r.spent,r.b,`${money(Math.round(r.spent))} / ${money(r.b)}`,r.spent>r.b?'bad':'')).join('')}</div>
 <section class="section">${sh(tt('capProjects'),btn('tonal','fc_projNew',tt('addProject'),'add'))}<div class="fc_cgrid">${PROJ.map(p=>{const i=p.phases.findIndex(x=>x.s==='active');return`<div class="card outlined fc_area"><div class="t-title-m">${esc(tx(p.name))}</div><div class="t-body-s muted">${esc(tx(p.fund))}</div>
  ${hbar(tt('spentOf',{a:money(p.spent),b:money(p.budget)}),p.spent,p.budget,pct(p.spent,p.budget)+'%',p.spent>p.budget?'bad':'')}
  <ol class="fc_phase">${p.phases.map(x=>`<li class="${x.s}">${ms(x.s==='done'?'check_circle':x.s==='active'?'pending':'radio_button_unchecked','sm')}<span class="grow">${esc(tx(x.n))}</span><span class="t-body-s muted">${esc(fMD(x.d))}</span></li>`).join('')}</ol>
  ${i>=0?btn('text fc_areaBtn','fc_projNext',tt('advance'),'arrow_forward',{id:p.id}):tag('ok',tt('complete'))}</div>`}).join('')}</div></section>`}
function projForm(e={}){st.redraw=projForm;dlgForm(tt('addProject'),fld(tt('fName')+' *',inp('name','text','maxlength="70" data-autofocus'),e.name,tt('hProject'))+r2(fld(tt('budgetL')+' *',inp('budget','number','min="1" inputmode="decimal"'),e.budget),fld(tt('funding'),inp('fund','text','maxlength="60"')))+fld(tt('phasesL')+' *',ta('phases',tt('phPhases')),e.phases,tt('hSteps')),'fc_projSave',tt('create'),e)}

/* ---------- dashboard and reports ---------- */
function stats(){const open=openWOs(),done90=WOS.filter(w=>w.status==='done'&&w.done&&dd(w.done)>=-90);
 const age=w=>-dd(w.created);const buckets=[open.filter(w=>age(w)<7).length,open.filter(w=>age(w)>=7&&age(w)<=30).length,open.filter(w=>age(w)>30).length];
 const avgDays=avg(done90.map(w=>diffD(w.created,w.done)));const comp=pmCompliance();const R2=budRows(),ts=sum(R2.map(r=>r.spent)),tb=sum(R2.map(r=>r.b));
 const byA={};WOS.filter(w=>w.asset&&w.type==='repair'&&dd(w.created)>=-365).forEach(w=>{byA[w.asset]=byA[w.asset]||{n:0,c:0};byA[w.asset].n++;byA[w.asset].c+=woCost(w)});
 const top=Object.entries(byA).sort((a,b)=>b[1].n-a[1].n||b[1].c-a[1].c).slice(0,5);
 const byT={};open.forEach(w=>byT[w.type]=(byT[w.type]||0)+1);
 const months=[...Array(6)].map((_,i)=>addM(D(10,1),i-5));const created=months.map(m=>WOS.filter(w=>w.created.getMonth()===m.getMonth()&&w.created.getFullYear()===m.getFullYear()).length),closed=months.map(m=>WOS.filter(w=>w.done&&w.done.getMonth()===m.getMonth()&&w.done.getFullYear()===m.getFullYear()).length);
 return{open,buckets,avgDays,comp,ts,tb,top,byT,months,created,closed}}
function vDash(){const S2=stats(),mxB=Math.max(...S2.buckets,1),mxT=Math.max(...Object.values(S2.byT),1),mxM=Math.max(...S2.created,...S2.closed,1);
 const att=attention();
 return`<div class="grid g2 g4">${kpi('assignment',S2.open.length,tt('backlog'),tt('urgentN',{n:S2.open.filter(w=>w.pri==='high').length}),'','fc_go',{sec:'wo'})}${kpi('timelapse',S2.avgDays.toFixed(1),tt('avgDays'),tt('last90'))}${kpi('verified',S2.comp.pct+'%',tt('pmComp'),tt('pmCompS',{a:S2.comp.ok,b:S2.comp.total}),S2.comp.pct<90?'alert':'','fc_go',{sec:'pm'})}${kpi('payments',pct(S2.ts,S2.tb)+'%',tt('budgetUsed'),money(Math.round(S2.ts))+' / '+money(S2.tb),'','fc_go',{sec:'bud'})}</div>
 <div class="fc_cols fc_mt"><section class="card outlined">${sh(tt('needsAttn'))}${att.length?`<div class="list fc_mini">${att.slice(0,7).map(row).join('')}</div>`:empty(tt('allClear'))}</section>
 <section class="card outlined">${sh(tt('backlogAge'))}${[tt('age1'),tt('age2'),tt('age3')].map((l,i)=>hbar(l,S2.buckets[i],mxB,String(S2.buckets[i]),i===2&&S2.buckets[2]?'bad':'')).join('')}<div class="divider"></div>${sh(tt('openByType'))}${Object.entries(S2.byT).sort((a,b)=>b[1]-a[1]).map(([k,n])=>hbar(tt('type_'+k),n,mxT,String(n))).join('')}</section></div>
 <div class="fc_cols fc_mt"><section class="card outlined">${sh(tt('createdClosed'))}<div class="fc_vbars fc_pair">${S2.months.map((m,i)=>`<div class="fc_vb"><div class="fc_vbt2"><i class="a" style="height:${S2.created[i]/mxM*100}%" title="${S2.created[i]}"></i><i class="b" style="height:${S2.closed[i]/mxM*100}%" title="${S2.closed[i]}"></i></div><b class="t-body-s">${esc(fMs(m))}</b><span class="t-body-s muted num">${S2.created[i]}/${S2.closed[i]}</span></div>`).join('')}</div><div class="fc_legend"><span><i class="open"></i>${et('createdL')}</span><span><i class="done"></i>${et('closed')}</span></div></section>
 <section class="card outlined">${sh(tt('topAssets'),'',tt('last12'))}<div class="list fc_mini">${S2.top.map(([id,o])=>{const a=asset(id);return row({icon:CAT_IC[a.cat],tone:o.n>=4?'hi':'md',sq:1,title:tx(a.name),sub:tt('repairsLine',{n:o.n,c:money(Math.round(o.c))}),act:'fc_asset',data:{id},trail:lifeTag(a)})}).join('')}</div></section></div>
 <section class="section">${sh(tt('readiness'),'',tt('readinessS'))}${vReady()}</section>`}
function attention(){const A2=[];
 openWOs().filter(w=>w.pri==='high').forEach(w=>A2.push({icon:'priority_high',tone:'hi',title:tx(w.title),sub:`${code(w)} · ${roomN(w.room)}`,act:'fc_wo',data:{id:w.id},trail:tag('bad',tt('urgent'))}));
 COMP.filter(c=>compState(c)==='over').forEach(c=>A2.push({icon:'gavel',tone:'hi',title:tx(c.title),sub:tt('cNext',{d:fDay(compNext(c))}),act:'fc_comp',data:{id:c.id},trail:tag('bad',tt('cs_over'))}));
 const nr=REQS.filter(r=>r.status==='new').length;if(nr)A2.push({icon:'inbox',tone:'ter',title:tt('attReq',{n:nr}),sub:tt('attReqS'),act:'fc_go',data:{sec:'req'},trail:tag('info',tt('review'))});
 VEND.filter(v=>coiState(v)==='exp').forEach(v=>A2.push({icon:'shield',tone:'md',title:tt('coiExpT',{n:v.name}),sub:tt('coiExpOn',{d:fDay(v.coi)}),act:'fc_ven',data:{id:v.id},trail:tag('warn',tt('coiExp'))}));
 const low=PARTS.filter(isLow);if(low.length)A2.push({icon:'inventory_2',tone:'md',title:tt('attLow',{n:low.length}),sub:low.slice(0,3).map(p=>tx(p.name)).join(MH.lang==='ar'?'، ':', '),act:'fc_go',data:{sec:'inv'},trail:tag('warn',tt('lowTag'))});
 const pb=BK.filter(b=>b.status==='pending'&&dd(b.day)>=0).length;if(pb)A2.push({icon:'meeting_room',tone:'pri',title:tt('attBk',{n:pb}),sub:tt('attBkS'),act:'fc_goTab',data:{sec:'book',tab:'req'},trail:tag('info',tt('review'))});
 const od=KEYS.filter(k=>keyState(k)==='overdue').length;if(od)A2.push({icon:'key',tone:'md',title:tt('attKeys',{n:od}),sub:'',act:'fc_go',data:{sec:'sec'},trail:''});
 return A2}
