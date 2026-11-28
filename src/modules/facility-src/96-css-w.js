/* wave 3: guided flows, selection and bulk bar, files and workflow cards inside Facility dialogs */
const CSS_W=`
.fc_wpick{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:2px 12px}
.fc_wsw{padding:4px 0}.fc_wproc{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px}.fc_wproc>.t-body-s{flex-basis:100%}
.fc_wph{display:grid;gap:8px;padding:12px;border:1px dashed var(--outline-variant);border-radius:12px}.fc_wph .btn-row{flex-wrap:wrap}
.fc_ell{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.fc_wfee{margin:0 0 12px;gap:12px}
.fc_selw{display:flex;align-items:center;gap:0;min-width:0}.fc_selw>.li{flex:1;min-width:0}
.fc_cbb{flex:none;width:48px;height:48px;display:grid;place-items:center;border:0;background:none;border-radius:24px;color:inherit;padding:0}
.fc_bulk{position:sticky;top:64px;z-index:2;display:flex;align-items:center;flex-wrap:wrap;gap:4px 8px;padding:4px 8px;margin:0 0 8px;border-radius:12px;background:var(--secondary-container);color:var(--on-secondary-container)}
.fc_bulk .btn.text{color:inherit}
#dlg .fl-card,#dlg .wf-rec{margin:12px 0 4px}
.fc_wfbox:empty{display:none}
/* the phone scanner is a full-screen layer under dialogs: hide a dialog that holds a Facility file picker while it is open */
body.fl-scan-on #dlg:has(.fl-card,.fc_wph){visibility:hidden}
body.fl-scan-on:has(#dlg .fl-card,#dlg .fc_wph) #scrim{visibility:hidden}
@media(max-width:599.98px){.fc_wpick{grid-template-columns:1fr}.fc_bulk{top:56px}.fc_bulk .btn.has-icon{padding:0 10px}}
`;
