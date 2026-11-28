/* ---------- safety and compliance (California) ---------- */
const compNext=c=>c.last?addM(c.last,c.months):TODAY;
const compState=c=>{if(c.na)return'na';const n=dd(compNext(c));return n<0?'over':n<=30?'soon':'ok'};
const COMP_T={over:'bad',soon:'warn',ok:'ok',na:'neutral'};
const COMP_IC={fire:'local_fire_department',kitchen:'soup_kitchen',water:'water_drop',elev:'accessible',osha:'health_and_safety',occ:'groups',waste:'recycling'};
function vSafe(){const over=COMP.filter(c=>compState(c)==='over').length;
 return subtabs('fc_safeTab',st.safeTab,[['comp',tt('compliance'),over],['inc',tt('incidents')],['drill',tt('drillsPlans')]])+(st.safeTab==='comp'?vComp():soonView())}
/* California compliance library: reference items with official sources (inserted on request, never as sample data) */
const COMP_LIB=[
 ['ext','fire','Portable fire extinguishers: annual maintenance',12,'19 CCR §575.1','https://regulations.justia.com/states/california/title-19/division-1/chapter-3/article-6/section-575-1',true],
 ['extm','fire','Fire extinguishers: monthly visual check',1,'CFC §906.2 / NFPA 10','https://osfm.fire.ca.gov/what-we-do/fire-engineering-and-investigations/fire-extinguishers',false],
 ['spr','fire','Sprinkler system inspection and testing (NFPA 25)',12,'19 CCR §904','https://regulations.justia.com/states/california/title-19/division-1/chapter-5/article-4/section-904',true],
 ['spr5','fire','Sprinkler 5-year internal pipe inspection',60,'19 CCR §904 (NFPA 25)','https://regulations.justia.com/states/california/title-19/division-1/chapter-5/article-4/section-904',false],
 ['alarm','fire','Fire alarm system annual test',12,'CFC §907.8 / NFPA 72','https://osfm.fire.ca.gov/what-we-do/code-development-and-analysis',false],
 ['hood','kitchen','Kitchen hood and duct cleaning',6,'CFC §606.3.3 (NFPA 96)','https://osfm.fire.ca.gov/what-we-do/code-development-and-analysis',false],
 ['hoodx','kitchen','Kitchen fire-suppression system service',6,'19 CCR Ch. 5 (automatic extinguishing systems)','https://regulations.justia.com/states/california/title-19/division-1/chapter-5',false],
 ['bf','water','Backflow preventer annual test',12,'State Water Board Cross-Connection Control Policy Handbook (in effect July 1, 2024)','https://www.waterboards.ca.gov/drinking_water/certlic/drinkingwater/cccph.html',true],
 ['lift','elev','Elevator or platform lift: permit and annual inspection',12,'Cal/OSHA Elevator Unit (Labor Code §7300 et seq.)','https://dir.ca.gov/dosh/ElevatorOwners.html',false],
 ['iipp','osha','Injury and Illness Prevention Program: written program and yearly review',12,'8 CCR §3203','https://www.dir.ca.gov/title8/3203.html',true],
 ['eap','osha','Emergency action plan: review and drill',12,'8 CCR §3220','https://www.dir.ca.gov/title8/3220.html',true],
 ['occ','occ','Occupant load signs posted in assembly rooms (50 or more)',12,'19 CCR §3.30','https://regulations.justia.com/states/california/title-19/division-1/chapter-1/subchapter-1/article-3/section-3-30',true],
 ['ab341','waste','Commercial recycling service (4+ cubic yards a week, nonprofits included)',12,'AB 341 (CalRecycle)','https://calrecycle.ca.gov/Recycle/Commercial/FAQ/',true],
 ['ab1826','waste','Organics recycling service (2+ cubic yards a week)',12,'AB 1826 (CalRecycle)','https://calrecycle.ca.gov/recycle/commercial/organics/',true],
 ['sb1383','waste','SB 1383: organics sorting, labeled bins and edible food recovery',12,'SB 1383 (CalRecycle SLCP)','https://calrecycle.ca.gov/organics/slcp/education',false]];
const libMissing=()=>COMP_LIB.filter(x=>!COMP.some(c=>c.code===x[0]));
function vComp(){if(!COMP.length)return disclaimer()+MH.emptyView('gavel',tt('emCompT'),tt('emCompS'),canE()?btn('filled','fc_compLib',tt('addCaList'),'library_add'):'');const C=COMP.slice().sort((a,b)=>compNext(a)-compNext(b));const cnt=s=>COMP.filter(c=>compState(c)===s).length;
 return`${disclaimer()}${canE()&&libMissing().length?`<div class="fc_bar">${btn('tonal','fc_compLib',tt('addCaMissing',{n:libMissing().length}),'library_add')}</div>`:''}<div class="grid g2 g4">${kpi('error',cnt('over'),tt('cOver'),'',cnt('over')?'alert':'')}${kpi('schedule',cnt('soon'),tt('cSoon'))}${kpi('check_circle',cnt('ok'),tt('cOk'))}${kpi('help',COMP.filter(c=>!c.verified).length,tt('cVerify'))}</div>
 <div class="list fc_mt">${C.map(c=>{const s=compState(c);return`<div class="li fc_comp"><span class="lead sq ${s==='over'?'hi':s==='soon'?'md':'pri'}">${ms(COMP_IC[c.cat]||'policy')}</span><button class="grow fc_plain st" data-act="fc_comp" data-id="${c.id}"><div class="t-body-l">${esc(tx(c.title))}</div>
  <div class="t-body-m muted">${esc(tt('cNext',{d:fFull(compNext(c))}))} · ${esc(c.months===1?tt('cMonthly'):tt('cEvery',{n:c.months}))}</div>${c.verified?'':`<div class="t-body-s fc_verify">${ms('help','sm')}<span>${et('verifyLbl')}</span></div>`}</button>
  <div class="fc_compr">${tag(COMP_T[s],tt('cs_'+s))}<a class="fc_src" href="${esc(c.url)}" target="_blank" rel="noopener noreferrer">${ms('open_in_new','sm')}${esc(c.src)}</a></div></div>`}).join('')}</div>`}
function compDlg(id,e={}){st.dlgRefresh=()=>compDlg(id);const c=COMP.find(x=>x.id===id);if(!c)return closeDlg();const s=compState(c),v=vend(c.ven);st.redraw=x=>compDlg(id,x);if(st.f.comp!==id)st.f={comp:id,date:iso(TODAY),note:''};
 openDlg(head(et('compliance'))+`<div class="dlg-body fc_dlgb"><div class="t-title-l fc_wot">${esc(tx(c.title))}</div><div class="btn-row">${tag(COMP_T[s],tt('cs_'+s))}${c.verified?tag('ok',tt('srcChecked'),'verified'):tag('warn',tt('verifyShort'),'help')}</div>
 ${kv('menu_book',et('source'),`<a class="fc_a" href="${esc(c.url)}" target="_blank" rel="noopener noreferrer">${esc(c.src)}</a>`)}${kv('history',et('lastDone'),c.last?esc(fFull(c.last)):'—')}${kv('event',et('nextDue'),esc(fFull(compNext(c)))+' '+`<span class="muted">(${esc(rel(compNext(c)))})</span>`)}${kv('autorenew',et('interval'),esc(c.months===1?tt('cMonthly'):tt('cEvery',{n:c.months})))}${v?kv('storefront',et('vendor'),`<button class="fc_link st" data-act="fc_ven" data-id="${v.id}">${esc(v.name)}</button>`+(coiState(v)!=='ok'?' '+tag('bad',tt('coiExp')):'')):''}
 ${c.verified?'':`<div class="fc_warnbox">${ms('help')}<span>${et('verifyLong')}</span></div>`}<p class="t-body-s muted">${et('cIntervalNote')}</p>
 ${filesCard('compliance',c.id,tt('compDocs'))}<div class="divider"></div><div class="t-title-m">${et('recordDone')}</div><form class="form fc_f fc_mt8" novalidate>${r2(fld(tt('fDate')+' *',inp('date','date'),e.date),fld(tt('fNote'),inp('note','text','maxlength="80"')))}</form>
 ${disclaimer()}</div><div class="dlg-foot">${btn('text','fc_compWO',tt('makeWO'),'add_task',{id})}${btn('filled','fc_compSave',tt('recordBtn'),'task_alt',{id})}</div>`)}
