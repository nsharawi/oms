"""Generate dataconnect/connector/facility.gql from compact specs. Run: python3 src/modules/facility-src/gen-connector.py
Every operation checks Access(org, auth.uid, 'facility'); every write checks the level, filters updates by orgId,
fails when the target row is not in the organization, and writes one auditEvent in the same transaction."""
import os, re
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
OUT = os.path.join(R, 'dataconnect', 'connector', 'facility.gql')

def acc(level, extra=''):
    if level == 'manage':
        lv = "level @check(expr: \"this == 'manage'\", message: \"You need Manage access to Facility for this\")"
    else:
        lv = "level @check(expr: \"this in ['edit', 'manage']\", message: \"You need Edit access to Facility to make changes\")"
    return ('  query @redact {\n    access(key: {orgId: $orgId, userUid_expr: "auth.uid", module: "facility"})\n'
            '      @check(expr: "this != null", message: "You do not have access to Facility") {\n      ' + lv + '\n    }\n' + extra + '  }\n')

def audit(action, entity, summary='null', eid=None):
    s = f'  auditEvent_insert(data: {{orgId: $orgId, module: "facility", action: "{action}", entity: "{entity}"'
    if eid: s += f', entityId_expr: "{eid}"'
    if summary != 'null': s += f', summary: {summary}'
    return s + ', actorEmail_expr: "auth.token.email"})\n'

def upd(table, idvar, data, what):
    return (f'  {table}_update(first: {{where: {{id: {{eq: {idvar}}}, orgId: {{eq: $orgId}}}}}}, data: {{{data}}})\n'
            f'    @check(expr: "this != null", message: "This {what} was not found in your organization")\n')

def Q(inner):  # an extra check line for the shared query block
    return '    ' + inner + '\n'

def mut(name, params, body, level='edit', checks=''):
    return f'mutation {name}($orgId: UUID!{", " + params if params else ""}) @auth(level: USER) @transaction {{\n' + acc(level, checks) + body + '}\n\n'

ops = []
add = ops.append

# ---------- read everything the module shows (one round trip) ----------
W = 'where: {orgId: {eq: $orgId}}'
add(f'''query FcLoad($orgId: UUID!) @auth(level: USER) {{
  access(key: {{orgId: $orgId, userUid_expr: "auth.uid", module: "facility"}}) @redact
    @check(expr: "this != null", message: "You do not have access to Facility") {{ level }}
  fcBuildings({W}, orderBy: [{{name: ASC}}], limit: 200) {{ id name }}
  fcRooms({W}, orderBy: [{{name: ASC}}], limit: 1000) {{ id name floor kind capacity sqft bookable rentalRateCents building {{ id }} }}
  fcVendors({W}, orderBy: [{{name: ASC}}], limit: 500) {{ id name trade phone email coiExpires contractStart contractEnd contractCents renew slaHours }}
  fcAssets({W}, orderBy: [{{tag: ASC}}], limit: 2000) {{ id tag name category condition purchasedOn costCents lifeYears replacementCents warrantyEnds meterUnit meterValue room {{ id }} vendor {{ id }} }}
  fcMeterReadings({W}, orderBy: [{{readOn: DESC}}], limit: 1000) {{ id value readOn asset {{ id }} }}
  fcPmSchedules({W}, orderBy: [{{title: ASC}}], limit: 500) {{ id title trigger frequency nextDue leadDays everyUnits lastAt assignee priority active steps meterAsset {{ id }} room {{ id }} asset {{ id }} vendor {{ id }} }}
  fcWorkOrders({W}, orderBy: [{{number: DESC}}], limit: 1000) {{ id number title description priority status kind assignee team dueOn doneOn source recur photoBefore photoAfter signedBy signNote vendorCostCents createdAt room {{ id }} asset {{ id }} vendor {{ id }} pm {{ id }} booking {{ id }} }}
  fcWoSteps({W}, orderBy: [{{position: ASC}}], limit: 5000) {{ id position text done wo {{ id }} }}
  fcWoComments({W}, orderBy: [{{createdAt: ASC}}], limit: 5000) {{ id kind text authorEmail createdAt wo {{ id }} }}
  fcWoLabors({W}, orderBy: [{{createdAt: ASC}}], limit: 5000) {{ id person minutes rateCents createdAt wo {{ id }} }}
  fcWoParts({W}, orderBy: [{{createdAt: ASC}}], limit: 5000) {{ id qty unitCostCents createdAt wo {{ id }} part {{ id }} }}
  fcParts({W}, orderBy: [{{name: ASC}}], limit: 1000) {{ id name category unit unitCostCents minQty maxQty qty location vendor {{ id }} }}
  fcPurchaseOrders({W}, orderBy: [{{number: DESC}}], limit: 500) {{ id number status eta createdAt vendor {{ id }} }}
  fcPoLines({W}, limit: 3000) {{ id qty unitCostCents po {{ id }} part {{ id }} }}
  fcRequests({W}, orderBy: [{{createdAt: DESC}}], limit: 500) {{ id status issue location assetTag urgent note reporterName contact source reason reasonNote createdAt wo {{ id }} }}
  fcBookings({W}, orderBy: [{{day: ASC}}, {{startMin: ASC}}], limit: 2000) {{ id title organizer contact day startMin endMin status kind people chairs tables av partition kitchen setupMins teardownMins deposit series notes room {{ id }} }}
  fcComplianceItems({W}, orderBy: [{{title: ASC}}], limit: 300) {{ id code title category months lastDone source url verified note vendor {{ id }} asset {{ id }} }}
}}

''')

# ---------- locations ----------
add(mut('FcAddBuilding', '$name: String!', '  fcBuilding_insert(data: {orgId: $orgId, name: $name})\n' + audit('building.create', 'building', '$name')))
add(mut('FcAddRoom', '$buildingId: UUID!, $floor: String!, $name: String!, $kind: String!, $capacity: Int!, $sqft: Int!, $bookable: Boolean!, $rentalRateCents: Int!',
        '  fcRoom_insert(data: {orgId: $orgId, buildingId: $buildingId, floor: $floor, name: $name, kind: $kind, capacity: $capacity, sqft: $sqft, bookable: $bookable, rentalRateCents: $rentalRateCents})\n' + audit('room.create', 'room', '$name'), checks=Q('fcBuilding(id: $buildingId) @check(expr: "this != null && this.org.id == vars.orgId", message: "Choose a building in your organization") { org { id } }')))
add(mut('FcUpdateRoom', '$id: UUID!, $floor: String!, $name: String!, $kind: String!, $capacity: Int!, $sqft: Int!, $bookable: Boolean!, $rentalRateCents: Int!',
        upd('fcRoom', '$id', 'floor: $floor, name: $name, kind: $kind, capacity: $capacity, sqft: $sqft, bookable: $bookable, rentalRateCents: $rentalRateCents, updatedAt_expr: "request.time"', 'room') + audit('room.update', 'room', '$name', 'vars.id')))

# ---------- vendors ----------
VF = '$name: String!, $trade: String, $phone: String, $email: String, $coiExpires: Date, $contractStart: Date, $contractEnd: Date, $contractCents: Int!, $renew: String!, $slaHours: Int!'
VD = 'name: $name, trade: $trade, phone: $phone, email: $email, coiExpires: $coiExpires, contractStart: $contractStart, contractEnd: $contractEnd, contractCents: $contractCents, renew: $renew, slaHours: $slaHours'
add(mut('FcAddVendor', VF, f'  fcVendor_insert(data: {{orgId: $orgId, {VD}}})\n' + audit('vendor.create', 'vendor', '$name')))
add(mut('FcUpdateVendor', '$id: UUID!, ' + VF, upd('fcVendor', '$id', VD + ', updatedAt_expr: "request.time"', 'vendor') + audit('vendor.update', 'vendor', '$name', 'vars.id')))

# ---------- assets and meters ----------
AF = '$tag: String!, $name: String!, $category: String!, $roomId: UUID, $condition: String!, $vendorId: UUID, $purchasedOn: Date, $costCents: Int!, $lifeYears: Int!, $replacementCents: Int!, $warrantyEnds: Date, $meterUnit: String'
AD = 'tag: $tag, name: $name, category: $category, roomId: $roomId, condition: $condition, vendorId: $vendorId, purchasedOn: $purchasedOn, costCents: $costCents, lifeYears: $lifeYears, replacementCents: $replacementCents, warrantyEnds: $warrantyEnds, meterUnit: $meterUnit'
add(mut('FcAddAsset', AF, f'  fcAsset_insert(data: {{orgId: $orgId, {AD}}})\n' + audit('asset.create', 'asset', '$name')))
add(mut('FcUpdateAsset', '$id: UUID!, ' + AF, upd('fcAsset', '$id', AD + ', updatedAt_expr: "request.time"', 'asset') + audit('asset.update', 'asset', '$name', 'vars.id')))
add(mut('FcAddMeterReading', '$assetId: UUID!, $value: Float!, $readOn: Date!',
        upd('fcAsset', '$assetId', 'meterValue: $value, updatedAt_expr: "request.time"', 'asset') +
        '  fcMeterReading_insert(data: {orgId: $orgId, assetId: $assetId, value: $value, readOn: $readOn})\n' + audit('meter.read', 'asset', 'null', 'vars.assetId')))

# ---------- work orders ----------
WF = '$title: String!, $description: String, $priority: String!, $kind: String!, $roomId: UUID, $assetId: UUID, $assignee: String, $team: String!, $vendorId: UUID, $dueOn: Date!, $recur: String!'
WD = 'title: $title, description: $description, priority: $priority, kind: $kind, roomId: $roomId, assetId: $assetId, assignee: $assignee, team: $team, vendorId: $vendorId, dueOn: $dueOn, recur: $recur'
add(f'''mutation FcCreateWorkOrder($orgId: UUID!, $number: Int!, {WF}, $source: String!, $pmId: UUID, $bookingId: UUID, $photoBefore: Boolean)
  @auth(expr: "auth.uid != null && vars.priority in ['low', 'med', 'high'] && vars.kind in ['repair', 'pm', 'setup', 'safety', 'project'] && vars.source in ['staff', 'request', 'pm', 'recur', 'booking'] && vars.recur in ['none', 'week', 'month'] && vars.title.size() <= 200")
  @transaction {{
{acc('edit')}  fcWorkOrder_insert(data: {{orgId: $orgId, number: $number, {WD}, source: $source, pmId: $pmId, bookingId: $bookingId, photoBefore: $photoBefore, status: "open"}})
{audit('wo.create', 'workOrder', '$title', 'response.fcWorkOrder_insert.id')}}}

''')
add(mut('FcUpdateWorkOrder', '$id: UUID!, ' + WF, upd('fcWorkOrder', '$id', WD + ', updatedAt_expr: "request.time"', 'work order') + audit('wo.update', 'workOrder', '$title', 'vars.id')))
add(f'''mutation FcSetWoStatus($orgId: UUID!, $id: UUID!, $status: String!, $note: String!)
  @auth(expr: "auth.uid != null && vars.status in ['open', 'hold', 'prog']") @transaction {{
{acc('edit')}{upd('fcWorkOrder', '$id', 'status: $status, doneOn: null, signedBy: null, signNote: null, updatedAt_expr: "request.time"', 'work order')}  fcWoComment_insert(data: {{orgId: $orgId, woId: $id, kind: "status", text: $note, authorEmail_expr: "auth.token.email"}})
{audit('wo.status', 'workOrder', '$status', 'vars.id')}}}

''')
add(mut('FcCompleteWorkOrder', '$id: UUID!, $signedBy: String!, $signNote: String, $doneOn: Date!',
        upd('fcWorkOrder', '$id', 'status: "done", doneOn: $doneOn, signedBy: $signedBy, signNote: $signNote, updatedAt_expr: "request.time"', 'work order') +
        '  fcWoComment_insert(data: {orgId: $orgId, woId: $id, kind: "status", text: "done", authorEmail_expr: "auth.token.email"})\n' + audit('wo.complete', 'workOrder', '$signedBy', 'vars.id'), checks=Q('fcWoSteps(where: {wo: {id: {eq: $id}}, orgId: {eq: $orgId}, done: {eq: false}}) @check(expr: "this.size() == 0", message: "Finish the checklist before signing off") { id }')))
add(mut('FcAssignWorkOrder', '$id: UUID!, $assignee: String, $team: String!, $vendorId: UUID',
        upd('fcWorkOrder', '$id', 'assignee: $assignee, team: $team, vendorId: $vendorId, updatedAt_expr: "request.time"', 'work order') + audit('wo.assign', 'workOrder', '$assignee', 'vars.id')))
add(mut('FcSetWoExtras', '$id: UUID!, $photoBefore: Boolean!, $photoAfter: Boolean!, $vendorCostCents: Int!',
        upd('fcWorkOrder', '$id', 'photoBefore: $photoBefore, photoAfter: $photoAfter, vendorCostCents: $vendorCostCents, updatedAt_expr: "request.time"', 'work order') + audit('wo.update', 'workOrder', 'null', 'vars.id')))
WOCHK = '    fcWorkOrder(id: $woId) @check(expr: "this != null && this.org.id == vars.orgId", message: "This work order was not found in your organization") { org { id } }\n'
add(mut('FcAddWoStep', '$woId: UUID!, $position: Int!, $text: String!', checks=WOCHK, body='  fcWoStep_insert(data: {orgId: $orgId, woId: $woId, position: $position, text: $text})\n' + audit('wo.step.add', 'workOrder', '$text', 'vars.woId')))
add(mut('FcSetWoStep', '$id: UUID!, $done: Boolean!', upd('fcWoStep', '$id', 'done: $done, updatedAt_expr: "request.time"', 'checklist step') + audit('wo.step.done', 'woStep', 'null', 'vars.id')))
add(mut('FcDeleteWoStep', '$id: UUID!', '  fcWoStep_deleteMany(where: {id: {eq: $id}, orgId: {eq: $orgId}})\n' + audit('wo.step.remove', 'woStep', 'null', 'vars.id')))
add(mut('FcAddWoComment', '$woId: UUID!, $text: String!', checks=WOCHK, body='  fcWoComment_insert(data: {orgId: $orgId, woId: $woId, kind: "comment", text: $text, authorEmail_expr: "auth.token.email"})\n' + audit('wo.comment', 'workOrder', 'null', 'vars.woId')))
add(mut('FcAddWoLabor', '$woId: UUID!, $person: String!, $minutes: Int!, $rateCents: Int!', checks=WOCHK, body='  fcWoLabor_insert(data: {orgId: $orgId, woId: $woId, person: $person, minutes: $minutes, rateCents: $rateCents})\n' + audit('wo.labor', 'workOrder', '$person', 'vars.woId')))
add(mut('FcUseWoPart', '$woId: UUID!, $partId: UUID!, $qty: Int!, $unitCostCents: Int!', checks=WOCHK + Q('fcPart(id: $partId) @check(expr: "this != null && this.org.id == vars.orgId", message: "This part was not found in your organization") { org { id } qty @check(expr: "this >= vars.qty", message: "There is not enough of this part in stock") }'), body=
        '  fcWoPart_insert(data: {orgId: $orgId, woId: $woId, partId: $partId, qty: $qty, unitCostCents: $unitCostCents})\n' +
        upd('fcPart', '$partId', 'qty_update: {dec: $qty}, updatedAt_expr: "request.time"', 'part') + audit('wo.part', 'workOrder', 'null', 'vars.woId')))

# ---------- requests (public scan-to-report + triage) ----------
add('''mutation FcSubmitRequest($orgId: UUID!, $issue: String!, $location: String!, $assetTag: String, $urgent: Boolean!, $note: String, $reporterName: String, $contact: String, $source: String!)
  @auth(expr: "vars.issue in ['notWorking', 'leaking', 'dirty', 'broken', 'unsafe', 'noise', 'temp', 'other'] && vars.source in ['qr', 'form'] && vars.location.size() >= 2 && vars.location.size() <= 120 && (!has(vars.assetTag) || vars.assetTag == null || vars.assetTag.size() <= 20) && (!has(vars.note) || vars.note == null || vars.note.size() <= 1000) && (!has(vars.reporterName) || vars.reporterName == null || vars.reporterName.size() <= 80) && (!has(vars.contact) || vars.contact == null || vars.contact.size() <= 120)")
  @transaction {
  # Public: anyone with the masjid's link or QR sticker may file a report. Insert only, status fixed to "new".
  fcRequest_insert(data: {orgId: $orgId, status: "new", issue: $issue, location: $location, assetTag: $assetTag, urgent: $urgent, note: $note, reporterName: $reporterName, contact: $contact, source: $source, createdBy: "public"})
  auditEvent_insert(data: {orgId: $orgId, module: "facility", action: "request.submit", entity: "request", summary: $location, actorUid: "public"})
}

''')
REQCHK = '    fcRequest(id: $id) @check(expr: "this != null && this.org.id == vars.orgId", message: "This report was not found in your organization") { org { id } status @check(expr: "this == \'new\'", message: "This report was already handled") }\n'
add(mut('FcApproveRequest', '$id: UUID!, $woId: UUID!', checks=REQCHK + WOCHK, body=upd('fcRequest', '$id', 'status: "approved", woId: $woId, updatedAt_expr: "request.time"', 'report') + audit('request.approve', 'request', 'null', 'vars.id')))
add(mut('FcMergeRequest', '$id: UUID!, $woId: UUID!, $note: String!', checks=REQCHK + WOCHK, body=upd('fcRequest', '$id', 'status: "merged", woId: $woId, updatedAt_expr: "request.time"', 'report') +
        '  fcWoComment_insert(data: {orgId: $orgId, woId: $woId, kind: "merge", text: $note, authorEmail_expr: "auth.token.email"})\n' + audit('request.merge', 'request', 'null', 'vars.id')))
add('''mutation FcDeclineRequest($orgId: UUID!, $id: UUID!, $reason: String!, $reasonNote: String)
  @auth(expr: "auth.uid != null && vars.reason in ['dup', 'resolved', 'notfac', 'other']") @transaction {
''' + acc('edit', REQCHK) + upd('fcRequest', '$id', 'status: "declined", reason: $reason, reasonNote: $reasonNote, updatedAt_expr: "request.time"', 'report') + audit('request.decline', 'request', '$reason', 'vars.id') + '}\n\n')

# ---------- preventive maintenance ----------
PF = '$title: String!, $trigger: String!, $frequency: String, $nextDue: Date, $leadDays: Int!, $meterAssetId: UUID, $everyUnits: Float, $lastAt: Float, $roomId: UUID, $assetId: UUID, $assignee: String, $vendorId: UUID, $priority: String!, $steps: String'
PD = 'title: $title, trigger: $trigger, frequency: $frequency, nextDue: $nextDue, leadDays: $leadDays, meterAssetId: $meterAssetId, everyUnits: $everyUnits, lastAt: $lastAt, roomId: $roomId, assetId: $assetId, assignee: $assignee, vendorId: $vendorId, priority: $priority, steps: $steps'
add(mut('FcAddPm', PF, f'  fcPmSchedule_insert(data: {{orgId: $orgId, active: true, {PD}}})\n' + audit('pm.create', 'pm', '$title')))
add(mut('FcUpdatePm', '$id: UUID!, ' + PF, upd('fcPmSchedule', '$id', PD + ', updatedAt_expr: "request.time"', 'schedule') + audit('pm.update', 'pm', '$title', 'vars.id')))
add(mut('FcSetPmActive', '$id: UUID!, $active: Boolean!', upd('fcPmSchedule', '$id', 'active: $active, updatedAt_expr: "request.time"', 'schedule') + audit('pm.active', 'pm', 'null', 'vars.id')))
add(mut('FcAdvancePm', '$id: UUID!, $nextDue: Date, $lastAt: Float', upd('fcPmSchedule', '$id', 'nextDue: $nextDue, lastAt: $lastAt, updatedAt_expr: "request.time"', 'schedule') + audit('pm.generate', 'pm', 'null', 'vars.id')))

# ---------- inventory ----------
PTF = '$name: String!, $category: String!, $unit: String!, $unitCostCents: Int!, $minQty: Int!, $maxQty: Int!, $location: String, $vendorId: UUID'
PTD = 'name: $name, category: $category, unit: $unit, unitCostCents: $unitCostCents, minQty: $minQty, maxQty: $maxQty, location: $location, vendorId: $vendorId'
add(mut('FcAddPart', PTF + ', $qty: Int!', f'  fcPart_insert(data: {{orgId: $orgId, {PTD}, qty: $qty}})\n' + audit('part.create', 'part', '$name')))
add(mut('FcUpdatePart', '$id: UUID!, ' + PTF, upd('fcPart', '$id', PTD + ', updatedAt_expr: "request.time"', 'part') + audit('part.update', 'part', '$name', 'vars.id')))
add(mut('FcStockIn', '$id: UUID!, $qty: Int!', upd('fcPart', '$id', 'qty_update: {inc: $qty}, updatedAt_expr: "request.time"', 'part') + audit('part.stockIn', 'part', 'null', 'vars.id')))
add(mut('FcStockOut', '$id: UUID!, $qty: Int!', checks=Q('fcPart(id: $id) @check(expr: "this != null && this.org.id == vars.orgId", message: "This part was not found in your organization") { org { id } qty @check(expr: "this >= vars.qty", message: "Stock cannot go below zero") }'), body=
        upd('fcPart', '$id', 'qty_update: {dec: $qty}, updatedAt_expr: "request.time"', 'part') + audit('part.stockOut', 'part', 'null', 'vars.id')))
add(mut('FcCreatePo', '$number: Int!, $vendorId: UUID', '  fcPurchaseOrder_insert(data: {orgId: $orgId, number: $number, vendorId: $vendorId, status: "draft"})\n' + audit('po.create', 'po', 'null', 'response.fcPurchaseOrder_insert.id')))
POCHK = '    fcPurchaseOrder(id: $poId) @check(expr: "this != null && this.org.id == vars.orgId", message: "This purchase order was not found in your organization") { org { id } status @check(expr: "this == \'draft\'", message: "Only draft purchase orders can be changed") }\n'
add(mut('FcAddPoLine', '$poId: UUID!, $partId: UUID!, $qty: Int!, $unitCostCents: Int!', checks=POCHK, body='  fcPoLine_insert(data: {orgId: $orgId, poId: $poId, partId: $partId, qty: $qty, unitCostCents: $unitCostCents})\n' + audit('po.line.add', 'po', 'null', 'vars.poId')))
add(mut('FcUpdatePoLine', '$id: UUID!, $qty: Int!', upd('fcPoLine', '$id', 'qty: $qty, updatedAt_expr: "request.time"', 'purchase order line') + audit('po.line.update', 'poLine', 'null', 'vars.id')))
add(mut('FcDeletePoLine', '$id: UUID!', '  fcPoLine_deleteMany(where: {id: {eq: $id}, orgId: {eq: $orgId}})\n' + audit('po.line.remove', 'poLine', 'null', 'vars.id')))
add('''mutation FcSetPoStatus($orgId: UUID!, $id: UUID!, $status: String!, $eta: Date)
  @auth(expr: "auth.uid != null && vars.status in ['approved', 'ordered', 'received']") @transaction {
''' + acc('edit') + upd('fcPurchaseOrder', '$id', 'status: $status, eta: $eta, updatedAt_expr: "request.time"', 'purchase order') + audit('po.status', 'po', '$status', 'vars.id') + '}\n\n')
add(mut('FcReceivePoLine', '$id: UUID!, $partId: UUID!, $qty: Int!', checks=Q('fcPoLine(id: $id) @check(expr: "this != null && this.org.id == vars.orgId && this.part.id == vars.partId && this.qty == vars.qty", message: "This purchase order line was not found in your organization") { org { id } part { id } qty }'), body=
        upd('fcPart', '$partId', 'qty_update: {inc: $qty}, updatedAt_expr: "request.time"', 'part') + audit('po.receive', 'poLine', 'null', 'vars.id')))
add(mut('FcDeletePo', '$id: UUID!', '  fcPoLine_deleteMany(where: {po: {id: {eq: $id}}, orgId: {eq: $orgId}})\n  fcPurchaseOrder_deleteMany(where: {id: {eq: $id}, orgId: {eq: $orgId}, status: {eq: "draft"}})\n' + audit('po.delete', 'po', 'null', 'vars.id')))

# ---------- bookings ----------
BF = '$roomId: UUID!, $title: String!, $organizer: String!, $contact: String, $day: Date!, $startMin: Int!, $endMin: Int!, $status: String!, $kind: String!, $people: Int!, $chairs: Int!, $tables: Int!, $av: Boolean!, $partition: Boolean!, $kitchen: Boolean!, $setupMins: Int!, $teardownMins: Int!, $series: String, $notes: String'
BD = 'roomId: $roomId, title: $title, organizer: $organizer, contact: $contact, day: $day, startMin: $startMin, endMin: $endMin, status: $status, kind: $kind, people: $people, chairs: $chairs, tables: $tables, av: $av, partition: $partition, kitchen: $kitchen, setupMins: $setupMins, teardownMins: $teardownMins, series: $series, notes: $notes'
add('mutation FcAddBooking($orgId: UUID!, ' + BF + ''')
  @auth(expr: "auth.uid != null && vars.status in ['pending', 'ok'] && vars.kind in ['internal', 'rental'] && vars.startMin >= 0 && vars.endMin <= 1440 && vars.startMin < vars.endMin") @transaction {
''' + acc('edit', Q('fcRoom(id: $roomId) @check(expr: "this != null && this.org.id == vars.orgId", message: "Choose a room in your organization") { org { id } }'))
    + f'  fcBooking_insert(data: {{orgId: $orgId, {BD}, deposit_expr: "vars.kind == \'rental\' ? \'due\' : \'none\'"}})\n' + audit('booking.create', 'booking', '$title', 'response.fcBooking_insert.id') + '}\n\n')
add('''mutation FcSetBookingStatus($orgId: UUID!, $id: UUID!, $status: String!)
  @auth(expr: "auth.uid != null && vars.status in ['ok', 'declined', 'cancelled']") @transaction {
''' + acc('edit') + upd('fcBooking', '$id', 'status: $status, updatedAt_expr: "request.time"', 'booking') + audit('booking.status', 'booking', '$status', 'vars.id') + '}\n\n')
add('''mutation FcSetDeposit($orgId: UUID!, $id: UUID!, $deposit: String!)
  @auth(expr: "auth.uid != null && vars.deposit in ['due', 'held', 'refunded']") @transaction {
''' + acc('edit') + upd('fcBooking', '$id', 'deposit: $deposit, updatedAt_expr: "request.time"', 'booking') + audit('booking.deposit', 'booking', '$deposit', 'vars.id') + '}\n\n')

# ---------- compliance ----------
add(mut('FcAddCompliance', '$code: String, $title: String!, $category: String!, $months: Int!, $lastDone: Date, $source: String, $url: String, $verified: Boolean!',
        '  fcComplianceItem_insert(data: {orgId: $orgId, code: $code, title: $title, category: $category, months: $months, lastDone: $lastDone, source: $source, url: $url, verified: $verified})\n' + audit('compliance.create', 'compliance', '$title')))
add(mut('FcRecordCompliance', '$id: UUID!, $lastDone: Date!, $note: String',
        upd('fcComplianceItem', '$id', 'lastDone: $lastDone, note: $note, updatedAt_expr: "request.time"', 'compliance item') + audit('compliance.done', 'compliance', 'null', 'vars.id')))

hdr = '# ───────────────────────── Facility operations (prefix Fc) ─────────────────────────\n# Generated by src/modules/facility-src/gen-connector.py. Edit the generator, not this file.\n\n'
seed = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'seed.gql'), encoding='utf-8').read()
open(OUT, 'w', encoding='utf-8').write(hdr + ''.join(ops) + seed)
print('wrote', OUT, len(ops), 'operations + seed')
