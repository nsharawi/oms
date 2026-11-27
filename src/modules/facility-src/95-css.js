const CSS=`
.fc_secs{margin:0 0 12px}.fc_secs .chip{gap:6px}.fc_rb{min-width:18px;height:18px;padding:0 5px;border-radius:9px;background:var(--primary);color:var(--on-primary);font-size:11px;font-weight:700;display:inline-grid;place-items:center;position:relative;z-index:1}
.fc_shell{display:block}.fc_rail{display:none}
@media(min-width:1200px){.fc_secs{display:none}.fc_shell{display:grid;grid-template-columns:208px minmax(0,1fr);gap:24px;align-items:start}
 .fc_rail{display:flex;flex-direction:column;gap:2px;position:sticky;top:76px}}
.fc_rg{font-size:12px;line-height:16px;font-weight:600;letter-spacing:.3px;color:var(--on-surface-variant);padding:14px 12px 6px}.fc_rg:first-child{padding-top:2px}
.fc_ri{display:flex;align-items:center;gap:12px;height:48px;border-radius:24px;border:0;background:none;padding:0 12px;font-size:14px;font-weight:500;color:var(--on-surface-variant);text-align:start;width:100%}
.fc_ri>*{position:relative;z-index:1}.fc_ri .ms{font-size:20px}.fc_ri.on{background:var(--secondary-container);color:var(--on-secondary-container);font-weight:700}.fc_ri.on .ms{font-variation-settings:'FILL' 1}
.fc_body{min-width:0}.fc_ttl{display:flex;flex-direction:column;gap:2px;margin:0 0 16px}
.fc_sub{margin:16px 0}.fc_sub .tab{flex:0 0 auto}
.fc_bar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:12px}
.fc_search{height:48px;flex:1 1 240px;max-width:440px;background:var(--surface-c)}
.fc_chips2{margin:4px 0 12px;flex-wrap:wrap;overflow:visible}.fc_top{margin-top:8px}
.fc_due{display:flex;align-items:center;gap:4px;color:var(--on-surface-variant);margin-top:2px;flex-wrap:wrap}.fc_due .ms{font-size:16px}
.fc_late,.fc_late .ms{color:var(--error)}
.fc_seg{height:auto;min-height:40px}.fc_seg button{flex:1;justify-content:center;padding:4px 6px;min-height:40px;font-size:13px;line-height:16px;white-space:normal;text-align:center;gap:4px}
.fc_lbl{margin:0 0 6px 4px}.fc_wot{margin:16px 0 8px}.fc_mt{margin-top:16px}.fc_mt8{margin-top:8px}
.fc_f .tf.err select,.fc_f .tf.err textarea{border:2px solid var(--error)}
@media(max-width:520px){.fc_r2{grid-template-columns:minmax(0,1fr)}}
.fc_errbox,.fc_warnbox,.fc_okbox,.fc_note{display:flex;gap:12px;align-items:flex-start;border-radius:12px;padding:12px 16px;margin:8px 0 12px}
.fc_errbox{background:var(--error-container);color:var(--on-error-container)}.fc_warnbox{background:var(--warn-container);color:var(--on-warn-container)}.fc_okbox{background:var(--tertiary-container);color:var(--on-tertiary-container)}.fc_note{background:var(--surface-c);color:var(--on-surface-variant)}
.fc_errbox .btn.text{padding:0;height:32px}
.fc_free{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:8px}.fc_free .chip{background:var(--surface-lowest);color:var(--on-surface)}
.fc_ferr{color:var(--error);font-size:12px;line-height:16px;margin:4px 4px 0}
.fc_ck{padding:0}.fc_ck .lbl{font-size:14px}
.fc_req{flex-wrap:wrap;align-items:flex-start}.fc_req .grow{flex:1 1 240px;min-width:0}.fc_reqbtn{margin-inline-start:auto;align-self:center;display:flex;gap:4px;align-items:center;flex-wrap:wrap}
.fc_dupl{display:flex;gap:4px;align-items:center;color:var(--on-warn-container);background:var(--warn-container);border-radius:6px;padding:2px 8px;margin-top:4px;width:fit-content}
.fc_plain{border:0;background:none;text-align:start;padding:4px;margin:-4px;border-radius:8px;color:inherit;display:block;width:100%}
.fc_plain>*{position:relative;z-index:1}
.fc_link{border:0;background:none;padding:0;color:var(--primary);font:inherit;text-align:start;text-decoration:underline;text-underline-offset:3px}
.fc_a{color:var(--primary)}
.fc_assign{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-top:12px}@media(max-width:600px){.fc_assign{grid-template-columns:minmax(0,1fr)}}
.fc_hrow{display:flex;align-items:center;gap:8px}.fc_hrow .btn{padding:0 8px}
.fc_phs{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.fc_ph{border:1px dashed var(--outline);border-radius:12px;background:none;min-height:96px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;color:var(--on-surface-variant);font-weight:600}
.fc_ph>*{position:relative;z-index:1}.fc_ph small{font-weight:400;font-size:12px}.fc_ph.on{border-style:solid;background:var(--surface-c);color:var(--on-surface)}.fc_ph.on .ms{font-size:32px;color:var(--primary)}
.fc_line{display:flex;gap:12px;align-items:center;min-height:48px;padding:6px 0;border-bottom:1px solid var(--outline-variant)}.fc_line .grow{flex:1;min-width:0}
.fc_inl{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:8px}.fc_inl .tf input,.fc_inl .tf select{height:48px;padding:12px}.fc_inl .tf input:focus,.fc_inl .tf select:focus{padding:11px}.fc_inl .tf .trail{top:12px}
.fc_num{width:110px;flex:none}.fc_sm{flex:1 1 150px;min-width:0}.fc_grow{flex:1 1 200px;min-width:0}
.fc_sign{display:flex;gap:12px;align-items:flex-start;border-radius:12px;background:var(--primary-container);color:var(--on-primary-container);padding:12px 16px;margin-top:12px}
.fc_log{display:grid;gap:12px;margin:8px 0 16px}.fc_lg{display:flex;gap:12px;align-items:flex-start}.fc_smic{width:32px;height:32px}.fc_smic .ms{font-size:18px}
.fc_cmt{display:grid;gap:8px;justify-items:end}.fc_cmt .tf{width:100%}.fc_cmt textarea{height:72px}
.fc_loading{display:flex;gap:12px;align-items:center;padding:24px;color:var(--on-surface-variant)}
.fc_spin{width:24px;height:24px;border-radius:50%;border:3px solid var(--surface-highest);border-top-color:var(--primary);animation:fc_sp 1s linear infinite;flex:none}@keyframes fc_sp{to{transform:rotate(360deg)}}
.fc_ol{margin:8px 0 0;padding-inline-start:20px;display:grid;gap:4px}
.fc_portal{display:flex;gap:16px;align-items:center;flex-wrap:wrap;background:var(--surface-c);border-radius:12px;margin-bottom:8px}.fc_portal .grow{flex:1 1 260px}.fc_qrs .qr{padding:8px}
.fc_radio{cursor:pointer}.fc_radio input{width:20px;height:20px;accent-color:var(--primary);flex:none;position:relative;z-index:1}
.fc_pub .scanned{margin-bottom:8px}.fc_bl{margin:8px 0 4px}
.fc_brand{display:flex;gap:12px;align-items:center;margin-bottom:16px}.fc_brand>.ms{width:40px;height:40px;border-radius:12px;background:var(--primary);color:var(--on-primary);display:grid;place-items:center;font-size:22px}
.fc_q{margin:16px 0 8px}.fc_wrap{flex-wrap:wrap;overflow:visible}
.fc_issues{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:8px}
.fc_iss{border:1px solid var(--outline-variant);background:none;border-radius:16px;padding:12px 6px;display:flex;flex-direction:column;align-items:center;gap:6px;font-size:13px;font-weight:600;color:var(--on-surface);text-align:center}
.fc_iss>*{position:relative;z-index:1}.fc_iss.on{background:var(--secondary-container);color:var(--on-secondary-container);border-color:transparent}
.fc_kpi{gap:4px}.fc_kpi.alert .v{color:var(--error)}.fc_kpis3{grid-template-columns:repeat(3,minmax(0,1fr))}
@media(max-width:520px){.fc_kpis3{grid-template-columns:repeat(2,minmax(0,1fr))}.fc_kpi .v{font-size:24px;line-height:30px}}
.fc_jobs{display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr))}
.fc_job{display:flex;flex-direction:column;gap:8px}.fc_job.run{border-color:var(--primary);box-shadow:inset 0 0 0 1px var(--primary)}
.fc_jobh{display:flex;justify-content:space-between;align-items:center;margin-bottom:4px}.fc_jobb .btn{flex:1 1 130px}.fc_tmr{color:var(--primary);font-weight:600}
.fc_as{max-width:360px;flex:1 1 260px}
.fc_mbar{display:grid;gap:4px;margin-top:4px;max-width:360px}
.fc_daybar{display:flex;align-items:center;gap:4px;margin:4px 0 8px}.fc_daybar .grow{flex:1;min-width:0;padding-inline-start:4px}
.fc_cal7{border:1px solid var(--outline-variant);border-radius:12px;overflow:hidden;background:var(--panel)}
.fc_wd,.fc_mg{display:grid;grid-template-columns:repeat(7,minmax(0,1fr))}.fc_wd span{padding:8px 6px;font-size:12px;font-weight:600;color:var(--on-surface-variant);text-align:center;border-bottom:1px solid var(--outline-variant)}
.fc_md{min-height:96px;border-inline-end:1px solid var(--surface-highest);border-bottom:1px solid var(--surface-highest);padding:4px;display:flex;flex-direction:column;gap:2px;min-width:0}.fc_md.off{background:var(--surface-low)}.fc_md.has{cursor:pointer;border-radius:0}.fc_md b{font-size:12px}.fc_md.today b{background:var(--primary);color:var(--on-primary);border-radius:10px;padding:0 6px;width:fit-content}
.fc_ev{display:block;border-radius:6px;background:var(--surface-highest);color:var(--on-surface);font-size:11px;line-height:15px;padding:2px 4px;text-align:start;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;width:100%}
.fc_ev.open{background:var(--primary-container);color:var(--on-primary-container)}.fc_ev.done{background:var(--tertiary-container);color:var(--on-tertiary-container)}.fc_ev.late{background:var(--error-container);color:var(--on-error-container)}.fc_ev.proj{background:none;border:1px dashed var(--outline)}
@media(max-width:599.98px){.fc_md{min-height:64px;padding:2px}.fc_ev{font-size:0;height:6px;padding:0}}
.fc_legend{display:flex;gap:16px;flex-wrap:wrap;margin-top:8px;font-size:12px;color:var(--on-surface-variant)}.fc_legend span{display:flex;align-items:center;gap:6px}
.fc_legend i{width:12px;height:12px;border-radius:3px;background:var(--surface-highest);display:inline-block}.fc_legend i.open{background:var(--primary-container)}.fc_legend i.done{background:var(--tertiary-container)}.fc_legend i.late{background:var(--error-container)}.fc_legend i.proj,.fc_legend i.pend{background:none;border:1px dashed var(--outline)}.fc_legend i.rent{background:var(--secondary-container)}.fc_legend i.buf{background:repeating-linear-gradient(45deg,var(--surface-highest) 0 3px,transparent 3px 6px)}.fc_legend i.ram{background:var(--tertiary)}
.fc_tree{padding:8px}.fc_node .fc_kids{padding-inline-start:20px;border-inline-start:1px solid var(--outline-variant);margin-inline-start:20px}
.fc_nh,.fc_leaf{display:flex;align-items:center;gap:8px;width:100%;min-height:48px;border:0;background:none;border-radius:8px;padding:8px;color:var(--on-surface);text-align:start;font-size:14px}.fc_nh>*,.fc_leaf>*{position:relative;z-index:1}.fc_nh .grow,.fc_leaf .grow{flex:1;min-width:0}
.fc_nh{font-weight:600}.fc_leaf .ms,.fc_nh .ms{color:var(--on-surface-variant);font-size:20px}
.fc_vbars{display:flex;gap:12px;align-items:flex-end;height:180px;padding-top:8px}.fc_vb{flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;height:100%;min-width:0}
.fc_vbt,.fc_vbt2{flex:1;width:100%;max-width:64px;display:flex;align-items:flex-end;gap:3px}.fc_vbt i{display:block;width:100%;background:var(--primary);border-radius:6px 6px 0 0;min-height:2px}
.fc_vbt2 i{display:block;flex:1;border-radius:4px 4px 0 0;min-height:2px}.fc_vbt2 .a{background:var(--primary-container)}.fc_vbt2 .b{background:var(--tertiary)}
.fc_qrbox{display:flex;gap:16px;align-items:center;flex-wrap:wrap;padding:8px 0 12px}.fc_qrbox>div:last-child{flex:1 1 180px}
.fc_docs{display:flex;flex-wrap:wrap;gap:8px}.fc_doc{display:flex;align-items:center;gap:8px;min-height:48px;border:1px solid var(--outline-variant);background:var(--surface-lowest);border-radius:8px;padding:8px 12px;font-size:13px;font-weight:600;color:var(--on-surface)}.fc_doc>*{position:relative;z-index:1}.fc_doc .ms{color:var(--error)}
.fc_locg{display:grid;gap:16px;margin-top:8px}@media(min-width:1000px){.fc_locg{grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);align-items:start}}
.fc_planw{padding:8px}.fc_plan{width:100%;height:auto;display:block}
.fc_rm{cursor:pointer}.fc_rm rect{fill:var(--surface-c);stroke:var(--outline-variant);stroke-width:2;transition:fill .15s}.fc_rm:hover rect{fill:var(--surface-high)}
.fc_rm.has rect{fill:var(--error-container)}.fc_rm.on rect{fill:var(--primary-container);stroke:var(--primary);stroke-width:3}
.fc_rl{font-family:var(--font);font-size:15px;line-height:19px;color:var(--on-surface);display:flex;flex-direction:column;gap:2px;height:100%;overflow:hidden}.fc_rl b{font-weight:700}.fc_rl span{font-size:13px;color:var(--on-surface-variant)}
.fc_rl em{font-style:normal;font-weight:700;font-size:13px;color:var(--on-error-container);display:flex;align-items:center;gap:2px}.fc_rl em .ms{font-size:15px}
.fc_hint2{display:flex;gap:12px;align-items:center;color:var(--on-surface-variant)}
.fc_rp{display:grid;gap:6px}.fc_rp .section-h{margin:12px 0 4px}
.fc_tablew{overflow-x:auto;border:1px solid var(--outline-variant);border-radius:12px;background:var(--panel)}
.fc_table{width:100%;border-collapse:collapse;font-size:14px}.fc_table th{text-align:start;font-size:12px;font-weight:600;color:var(--on-surface-variant);padding:10px 12px;border-bottom:1px solid var(--outline-variant);white-space:nowrap}
.fc_table td{height:48px;padding:12px;border-bottom:1px solid var(--surface-highest);vertical-align:top}.fc_table tr:last-child td{border-bottom:0}.fc_table th.num,.fc_table td.num{text-align:end}.fc_table tr[data-act]{cursor:pointer}.fc_table tr[data-act]:hover td{background:color-mix(in srgb,var(--on-surface) 8%,transparent)}.fc_table tr[data-act]:focus-visible td{background:color-mix(in srgb,var(--on-surface) 10%,transparent)}.fc_table tr[data-act]:active td{background:color-mix(in srgb,var(--on-surface) 12%,transparent)}
.fc_alert{display:flex;gap:16px;align-items:center;flex-wrap:wrap;border-radius:12px;background:var(--warn-container);color:var(--on-warn-container);padding:16px;margin-bottom:8px}.fc_alert .grow{flex:1 1 220px}
.fc_locq{display:flex;gap:12px;flex-wrap:wrap;font-size:12px;color:var(--on-surface-variant)}.fc_sbar{margin-top:6px;max-width:220px}
.fc_cartrow{display:flex;gap:8px;align-items:center;padding:8px 0;border-bottom:1px solid var(--outline-variant)}.fc_cartrow .grow{flex:1;min-width:0}
.fc_qtyf{width:96px;flex:none}.fc_qtyf input{height:48px;padding:12px}.fc_qtyf input:focus{padding:11px}
.fc_steps{display:flex;gap:8px;margin:4px 0 12px;flex-wrap:wrap}.fc_step{display:flex;align-items:center;gap:6px;font-size:13px;font-weight:600;color:var(--on-surface-variant)}
.fc_step span{width:24px;height:24px;border-radius:50%;display:grid;place-items:center;background:var(--surface-highest);font-size:12px}.fc_step.on{color:var(--on-surface)}.fc_step.on span{background:var(--primary);color:var(--on-primary)}.fc_step+.fc_step::before{content:"";width:12px;height:1px;background:var(--outline)}
.fc_tags{display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end;max-width:180px}
.fc_hint{margin:0 0 8px}.fc_wraptag{white-space:normal;height:auto;min-height:24px;padding:2px 8px;margin-top:4px}
.fc_calw{overflow-x:auto;border:1px solid var(--outline-variant);border-radius:12px;background:var(--panel)}
.fc_calin{min-width:calc(64px + var(--fc-n)*120px)}
.fc_ch,.fc_cb{display:grid;grid-template-columns:64px repeat(var(--fc-n),minmax(120px,1fr))}
.fc_ch{border-bottom:1px solid var(--outline-variant)}.fc_ch>div{padding:8px;border-inline-start:1px solid var(--outline-variant);min-width:0}
.fc_cb{position:relative}.fc_times{position:relative}.fc_times span{position:absolute;inset-inline-end:6px;font-size:11px;color:var(--on-surface-variant);line-height:14px;white-space:nowrap}
.fc_col{position:relative;border-inline-start:1px solid var(--outline-variant)}
.fc_slot{display:block;width:100%;height:${HP}px;border:0;border-top:1px solid var(--surface-highest);background:none;cursor:pointer;padding:0}.fc_slot:hover{background:var(--surface-low)}
.fc_buf{position:absolute;inset-inline:2px;border-radius:8px;background:repeating-linear-gradient(45deg,var(--surface-highest) 0 4px,transparent 4px 8px);pointer-events:none;z-index:1}
.fc_bk{position:absolute;inset-inline:3px;z-index:2;border:0;border-radius:8px;background:var(--primary-container);color:var(--on-primary-container);padding:3px 6px;text-align:start;display:flex;flex-direction:column;overflow:hidden;font-size:12px;line-height:15px}
.fc_bk b{font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:flex;gap:2px;align-items:center}.fc_bk b .ms{font-size:14px}.fc_bk span{opacity:.85}
.fc_bk.rent{background:var(--secondary-container);color:var(--on-secondary-container)}.fc_bk.pend{background:var(--surface-lowest);color:var(--on-surface);border:2px dashed var(--outline)}.fc_bk.half{inset-inline-start:50%;z-index:3}
.fc_iq{position:absolute;inset-inline:64px 0;border-top:1px dashed var(--tertiary);pointer-events:none;z-index:4}
.fc_iq span{position:absolute;inset-inline-end:4px;top:-9px;font-size:10px;line-height:14px;font-weight:700;background:var(--tertiary-container);color:var(--on-tertiary-container);border-radius:4px;padding:0 4px}
.fc_jband{position:absolute;inset-inline:64px 0;background:color-mix(in srgb,var(--tertiary) 10%,transparent);pointer-events:none;z-index:0}.fc_jband span{position:absolute;inset-inline-start:6px;top:2px;font-size:11px;font-weight:700;color:var(--tertiary)}
.fc_prog{display:flex;gap:16px;align-items:center;flex-wrap:wrap;margin:12px 0 16px}.fc_prog .grow{flex:1 1 240px}
.fc_cgrid{display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr))}
.fc_area{display:flex;flex-direction:column;gap:2px}.fc_areaBtn{align-self:flex-start;margin-top:4px}
.fc_hb{margin:10px 0}.fc_hbl{display:flex;justify-content:space-between;gap:12px;font-size:14px;margin-bottom:4px}.fc_hbl span:first-child{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fc_cols{display:grid;gap:16px}@media(min-width:900px){.fc_cols{grid-template-columns:minmax(0,1fr) minmax(0,1fr);align-items:start}}
.fc_comp{flex-wrap:wrap;align-items:flex-start}.fc_comp .grow{flex:1 1 240px;min-width:0}
.fc_compr{display:flex;flex-direction:column;gap:6px;align-items:flex-end;margin-inline-start:auto;max-width:260px}
@media(max-width:520px){.fc_compr{align-items:flex-start;margin-inline-start:56px;max-width:none}}
.fc_src{display:inline-flex;align-items:center;gap:4px;font-size:12px;line-height:16px;color:var(--primary);text-align:end}.fc_src .ms{font-size:14px}
.fc_verify{display:flex;gap:4px;align-items:center;color:var(--on-warn-container);background:var(--warn-container);border-radius:6px;padding:2px 8px;margin-top:4px;width:fit-content}
.fc_kb{display:flex;gap:4px;align-items:center}@media(max-width:520px){.li:has(.fc_kb){flex-wrap:wrap}.li .fc_kb{margin-inline-start:56px}}
.fc_useg{display:flex;width:fit-content;max-width:100%}.fc_useg button .ms{font-size:18px}
.fc_chartw{overflow:hidden}.fc_chart{width:100%;height:auto;display:block}.fc_chart rect{fill:var(--primary-container)}.fc_chart rect.ram{fill:var(--tertiary)}.fc_chart rect.cur{fill:var(--primary)}.fc_chart text{font-size:11px;fill:var(--on-surface-variant);font-family:var(--font)}.fc_gl{stroke:var(--surface-highest);stroke-width:1}
.fc_phase{list-style:none;margin:8px 0 0;padding:0;display:grid;gap:4px}.fc_phase li{display:flex;gap:8px;align-items:center;font-size:14px}.fc_phase li.done{color:var(--on-surface-variant)}.fc_phase li.done .ms{color:var(--tertiary)}.fc_phase li.active{font-weight:700}.fc_phase li.active .ms{color:var(--primary)}
.fc_sh{margin-top:4px}.fc_ttl h2,.fc_sh h3{margin:0}.fc_body,.fc_dlgb{font-variant-numeric:tabular-nums}
`;
