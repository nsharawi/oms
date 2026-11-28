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
w({sum:['{s} active students · {p} programs','{s} طالبًا نشطًا · {p} برامج'],homeAtt:['Present today','الحضور اليوم'],homePast:['Tuition past due','رسوم متأخرة السداد'],class:['Class','فصل'],recordPay:['Record payment','تسجيل دفعة'],
 addNote:['Edit notes','تعديل الملاحظات'],post:['Post','نشر']});
/* ---------- register ---------- */
const HOMEACT={dash:['ed_take','fact_check','takeAtt'],adm:['ed_newApp','person_add','newApp'],stu:['ed_stuDlg','person_add','addStu'],acad:['ed_secDlg','add','addSec'],att:['ed_take','fact_check','takeAtt'],beh:['ed_incDlg','report','logInc'],hz:['ed_hzLog','edit_note','logLesson'],
 stf:['ed_stfDlg','person_add','addStaff'],bill:['ed_payDlg','add_card','recordPay'],com:['ed_annDlg','campaign','newAnn'],cal:['ed_evDlg','add','addEvent'],gb:['ed_asgDlg','add','newAsg']};
const PGACT={stu:p=>['ed_stuDlg','edit','edit',{id:p.id}],hz:p=>['ed_hzLog','edit_note','logLesson',{id:p.id}],stmt:p=>['ed_payDlg','add_card','recordPay',{id:p.id}],sec:p=>['ed_take','fact_check','takeAtt',{id:p.id}],gb:p=>['ed_asgDlg','add','newAsg',{id:p.id}],fam:p=>['ed_stuDlg','person_add','addStu',{fam:p.id}]};
function boot(){Object.assign(W,window.MH_EDU_I18N||{});register({key:'education',icon:'school',core:false,defaultOn:true,order:60,css:CSS,seed:'EdSeedDemo',
 i18n:(()=>{const I={en:{mod_education:'Education',mod_education_d:'School management: admissions, students, grades, attendance, billing and Hifz'},ar:{mod_education:'التعليم',mod_education_d:'إدارة المدرسة: القبول والطلاب والدرجات والحضور والرسوم والتحفيظ'}};for(const k in W){I.en['ed_'+k]=W[k][0];I.ar['ed_'+k]=W[k][1]}return I})(),
 view(){return shellView()},
 summary(){const x=X();if(!x){LD.base();return ''}return tt('sum',{s:active().length,p:x.programs.length})},
 home(){if(!MH.can('education','view'))return null;LD.base();if(!X())return null;LD.att();LD.bill();LD.adm();LD.com();LD.rec();if(canE())LD.sens();
  const ac=acad();const AXd=AX();const td=iso(today());const tk=AXd?ac.filter(s=>(AXd.day[s.id]||{})[td]):[];const pres=AXd?tk.filter(s=>'PT'.includes(AXd.day[s.id][td])).length:0;const past=BX()?BX().fams.filter(f=>['d30','d60','d90'].includes(collStage(f))):[];
  const tiles_=[];if(ac.length)tiles_.push({icon:'fact_check',value:tk.length?pct(pres,tk.length)+'%':'—',label:tt('homeAtt'),act:'ed_go',data:{v:'att'},alert:false});if(past.length)tiles_.push({icon:'receipt_long',value:usd(sum(past.map(f=>BX().acct(f).bal))),label:tt('homePast'),act:'ed_go',data:{v:'bill',t:'coll'},alert:true});
  const ev=ready('com')?ready('com').edEvents.filter(e=>pd(e.endsOn||e.startsOn)>=today()&&e.kind!=='off').slice(0,3):[];
  return{tiles:tiles_,attention:attnItems().slice(0,4),upcoming:ev.map(e=>({date:pd(e.startsOn),title:e.title,sub:tt('a_cal')+' · '+tt('ek_'+e.kind),act:'ed_go',data:{v:'cal'}}))}},
 search(q){const x=X();if(!x){if(MH.can('education','view'))LD.base();return[]}const R=[];const m=s=>String(s||'').toLowerCase().includes(q);
  x.students.filter(s=>m(s.name)).slice(0,3).forEach(s=>R.push({icon:'person',title:s.name,sub:tt('a_stu')+' · '+stuLine(s),act:'ed_open',data:{k:'stu',id:s.id,r:1,a:'stu'}}));
  x.staff.filter(s=>m(s.name)).slice(0,2).forEach(s=>R.push({icon:'badge',title:s.name,sub:tt('a_stf')+' · '+roleL(s.role),act:'ed_open',data:{k:'staff',id:s.id,r:1,a:'stf'}}));
  x.sections.filter(s=>m(s.name)).slice(0,2).forEach(s=>R.push({icon:course(s.subject).icon,title:s.name,sub:tt('class')+(s.tch&&staffBy(s.tch)?' · '+staffBy(s.tch).name:''),act:'ed_open',data:{k:'sec',id:s.id,r:1,a:'acad'}}));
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
