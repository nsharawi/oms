"""Generates dataconnect/connectors/workflows/workflows.gql. Run: python3 tools/gen_workflows_connector.py dataconnect/connectors/workflows/workflows.gql"""
import sys
MODS = ['workflows', 'events', 'giving', 'people', 'religious', 'facility', 'education', 'volunteers', 'funeral',
        'finance', 'dawah', 'family', 'board', 'staff', 'vendors', 'projects']
MODLIST = '[' + ', '.join(f"'{m}'" for m in MODS) + ']'

ADMIN = '''    access(key: {orgId: $orgId, userUid_expr: "auth.uid", module: "admin"})
      @check(expr: "this != null", message: "Only organization admins can set up workflows") {
      level @check(expr: "this == 'manage'", message: "Only organization admins can set up workflows")
    }'''

def EDIT(msg='You need Edit access to this area to change this item'):
    return '''    access(key: {orgId: $orgId, userUid_expr: "auth.uid", module: $module})
      @check(expr: "this != null", message: "You do not have access to this item") {
      level @check(expr: "this in ['edit', 'manage']", message: "%s")
    }''' % msg

MANAGE = '''    access(key: {orgId: $orgId, userUid_expr: "auth.uid", module: $module})
      @check(expr: "this != null", message: "You do not have access to this item") {
      level @check(expr: "this == 'manage'", message: "Only managers of this area can delete workflow items")
    }'''

INST_SEL = 'id number sensitive workflow { id } status { id } module entity entityId entityLabel title round approvals enteredAt assigneeUid assigneeEmail dueOn requesterEmail createdBy createdAt updatedAt'
TO_SEL = 'toStatus { id name assignType assigneeUid assigneeEmail notify }'

def INST(extra='', alias='inst', sel='id', msg='This item was not found. Reload and try again.'):
    return f'''    {alias}: wfInstances(where: {{id: {{eq: $id}}, orgId: {{eq: $orgId}}, module: {{eq: $module}}{extra}}}, limit: 1) @check(expr: "this.size() == 1", message: "{msg}") {{ {sel} }}'''

def AUDIT(module, action, entity='item', eid='string(vars.id)', summary=None):
    s = f', summary: {summary}' if summary else ''
    return f'  auditEvent_insert(data: {{orgId: $orgId, module: {module}, action: "{action}", entity: "{entity}", entityId_expr: "{eid}"{s}, actorEmail_expr: "auth.token.email"}})'

ASSIGN_UID = "response.query.tr[0].toStatus.assignType == 'person' ? response.query.tr[0].toStatus.assigneeUid : (response.query.tr[0].toStatus.assignType == 'keep' ? response.query.inst[0].assigneeUid : '')"
ASSIGN_EMAIL = ASSIGN_UID.replace('assigneeUid', 'assigneeEmail')

STATUS_AUTH = ("size(vars.name) >= 1 && size(vars.name) <= 60 && vars.category in ['todo', 'doing', 'done'] && vars.position >= 0 && vars.position <= 1000"
               " && vars.assignType in ['keep', 'none', 'person', 'role', 'members'] && vars.assignLevel in ['', 'edit', 'manage']"
               " && (vars.assignType != 'role' || vars.assignLevel != '') && (vars.assignType != 'person' || size(vars.assigneeUid) > 0)"
               " && size(vars.assigneeUid) <= 128 && size(vars.assigneeEmail) <= 200 && vars.slaDays >= 0 && vars.slaDays <= 365"
               " && size(vars.followUp) <= 160 && vars.approvalsNeeded >= 0 && vars.approvalsNeeded <= 2")
STATUS_VARS = '$name: String!, $category: String!, $position: Int!, $isStart: Boolean!, $assignType: String!, $assignLevel: String!, $assigneeUid: String!, $assigneeEmail: String!, $slaDays: Int!, $notify: Boolean!, $followUp: String!, $approvalsNeeded: Int!'
STATUS_DATA = 'name: $name, category: $category, position: $position, isStart: $isStart, assignType: $assignType, assignLevel: $assignLevel, assigneeUid: $assigneeUid, assigneeEmail: $assigneeEmail, slaDays: $slaDays, notify: $notify, followUp: $followUp, approvalsNeeded: $approvalsNeeded'
FIELD_KINDS = "['text', 'longtext', 'number', 'date', 'yesno']"

out = []
w = out.append
w('''# ───────────────────────── Workflows connector (connectorId "workflows", prefix Wf) ─────────────────────────
# Builder operations need admin "manage". Runtime operations need the access of the module the workflow
# belongs to: view reads, edit moves and fills in, manage deletes. The client states the facts a rule
# depends on (current step, round, how many required fields and checklist items, the approval rule) and
# every claim is verified against the saved data in the same transaction, so no rule can be skipped.
# Every write filters by orgId and writes an audit row.

# ---------- reads ----------
query WfDefs($orgId: UUID!) @auth(level: USER) {
  accesses(where: {orgId: {eq: $orgId}, userUid: {eq_expr: "auth.uid"}}, limit: 100) @redact
    @check(expr: "this.size() > 0", message: "You are not a member of this organization") { module }
  wfWorkflows(where: {orgId: {eq: $orgId}}, orderBy: [{name: ASC}], limit: 500) { id name description module entity template active sensitive createdAt }
  wfStatuses(where: {orgId: {eq: $orgId}}, orderBy: [{position: ASC}], limit: 5000) { id workflow { id } name category position isStart assignType assignLevel assigneeUid assigneeEmail slaDays notify followUp approvalsNeeded }
  wfTransitions(where: {orgId: {eq: $orgId}}, orderBy: [{position: ASC}], limit: 5000) { id workflow { id } fromStatus { id } toStatus { id } name kind gate position }
  wfFields(where: {orgId: {eq: $orgId}, active: {eq: true}}, orderBy: [{position: ASC}], limit: 5000) { id workflow { id } status { id } label kind required position }
  wfChecks(where: {orgId: {eq: $orgId}, active: {eq: true}}, orderBy: [{position: ASC}], limit: 5000) { id workflow { id } status { id } title required position }
}

# Items in the areas the user can see. The client lists those areas; the server checks the user holds each one.
# Private items come only from the areas listed in $sensMods, each verified to be held at Edit or Manage.
# Without any ($hasSens false) the client passes ["-"] and the second list is empty.
query WfItems($orgId: UUID!, $modules: [String!]!, $sensMods: [String!]!, $hasSens: Boolean!) @auth(level: USER) {
  accesses(where: {orgId: {eq: $orgId}, userUid: {eq_expr: "auth.uid"}, module: {in: $modules}}, limit: 100) @redact
    @check(expr: "this.size() == size(vars.modules)", message: "Your access changed. Reload the page.") { module }
  ed: accesses(where: {orgId: {eq: $orgId}, userUid: {eq_expr: "auth.uid"}, module: {in: $sensMods}, level: {in: ["edit", "manage"]}}, limit: 100) @redact
    @check(expr: "vars.hasSens == false || this.size() == size(vars.sensMods)", message: "Your access changed. Reload the page.") { module }
  wfInstances(where: {orgId: {eq: $orgId}, module: {in: $modules}, sensitive: {eq: false}}, orderBy: [{number: DESC}], limit: 2000) { %s }
  sens: wfInstances(where: {orgId: {eq: $orgId}, module: {in: $sensMods}, sensitive: {eq: $hasSens}}, orderBy: [{number: DESC}], limit: 2000) { %s }
  wfApprovals(where: {orgId: {eq: $orgId}, approverUid: {eq_expr: "auth.uid"}}, orderBy: [{at: DESC}], limit: 2000) { instance { id } round decision personUid }
}

# $sensitive states whether the item is private; it must match the saved item, and a private item needs Edit.
query WfItem($orgId: UUID!, $id: UUID!, $module: String!, $sensitive: Boolean!) @auth(level: USER) {
  access(key: {orgId: $orgId, userUid_expr: "auth.uid", module: $module}) @redact
    @check(expr: "this != null", message: "You do not have access to this item") {
    level @check(expr: "vars.sensitive == false || this in ['edit', 'manage']", message: "This item is private. You need Edit access to this area to see it.")
  }
  wfInstances(where: {id: {eq: $id}, orgId: {eq: $orgId}, module: {eq: $module}, sensitive: {eq: $sensitive}}, limit: 1)
    @check(expr: "this.size() == 1", message: "This item was not found. It may have been deleted.") { %s }
  wfValues(where: {instanceId: {eq: $id}, orgId: {eq: $orgId}}, limit: 500) { field { id } answer updatedAt }
  wfCheckDones(where: {instanceId: {eq: $id}, orgId: {eq: $orgId}}, limit: 500) { item { id } doneEmail doneAt }
  wfApprovals(where: {instanceId: {eq: $id}, orgId: {eq: $orgId}}, orderBy: [{at: ASC}], limit: 500) { id status { id } round decision note approverUid approverEmail personUid onBehalfEmail at }
  wfEvents(where: {instanceId: {eq: $id}, orgId: {eq: $orgId}}, orderBy: [{at: ASC}], limit: 1000) { id kind fromName toName detail notify onBehalfEmail actorEmail at }
  wfComments(where: {instanceId: {eq: $id}, orgId: {eq: $orgId}}, orderBy: [{at: ASC}], limit: 1000) { id body authorUid authorEmail at }
  wfTasks(where: {instanceId: {eq: $id}, orgId: {eq: $orgId}}, orderBy: [{createdAt: ASC}], limit: 500) { id title done auto round createdAt }
}

# Items attached to one module record (for MH.workflowCard)
# $canSens: the caller claims Edit, so private items are included (verified on the access level)
query WfRecord($orgId: UUID!, $module: String!, $entity: String!, $entityId: String!, $canSens: Boolean!) @auth(level: USER) {
  access(key: {orgId: $orgId, userUid_expr: "auth.uid", module: $module}) @redact
    @check(expr: "this != null", message: "You do not have access to this area") {
    level @check(expr: "vars.canSens == false || this in ['edit', 'manage']", message: "You need Edit access to this area to see private items")
  }
  wfInstances(where: {orgId: {eq: $orgId}, module: {eq: $module}, entity: {eq: $entity}, entityId: {eq: $entityId}, sensitive: {eq: false}}, orderBy: [{number: DESC}], limit: 50) { %s }
  sens: wfInstances(where: {orgId: {eq: $orgId}, module: {eq: $module}, entity: {eq: $entity}, entityId: {eq: $entityId}, sensitive: {eq: $canSens}}, orderBy: [{number: DESC}], limit: 50) { %s }
}

# People who can be assigned work in an area
query WfPeople($orgId: UUID!, $module: String!) @auth(level: USER) {
  access(key: {orgId: $orgId, userUid_expr: "auth.uid", module: $module}) @redact
    @check(expr: "this != null", message: "You do not have access to this area") { level }
  accesses(where: {orgId: {eq: $orgId}, module: {eq: $module}}, orderBy: [{email: ASC}], limit: 1000) { userUid email level }
}
''' % (INST_SEL, INST_SEL, INST_SEL, INST_SEL, INST_SEL))

# ---------- builder ----------
w('''# ---------- builder (organization admins) ----------
mutation WfCreateWorkflow($orgId: UUID!, $name: String!, $description: String!, $module: String!, $entity: String!, $template: String!, $sensitive: Boolean!)
  @auth(expr: "size(vars.name) >= 2 && size(vars.name) <= 120 && size(vars.description) <= 1000 && size(vars.entity) <= 60 && size(vars.template) <= 60 && vars.module in %s") @transaction {
  query @redact {
%s
  }
  wfWorkflow_insert(data: {orgId: $orgId, name: $name, description: $description, module: $module, entity: $entity, template: $template, sensitive: $sensitive})
%s
}
''' % (MODLIST, ADMIN, AUDIT('"workflows"', 'workflow.create', 'workflow', 'string(response.wfWorkflow_insert.id)', '$name')))

w('''# Making a workflow private also makes its existing items private (making it public again leaves them private).
mutation WfUpdateWorkflow($orgId: UUID!, $id: UUID!, $name: String!, $description: String!, $entity: String!, $active: Boolean!, $sensitive: Boolean!)
  @auth(expr: "size(vars.name) >= 2 && size(vars.name) <= 120 && size(vars.description) <= 1000 && size(vars.entity) <= 60") @transaction {
  query @redact {
%s
    wfWorkflows(where: {id: {eq: $id}, orgId: {eq: $orgId}}, limit: 1) @check(expr: "this.size() == 1", message: "This workflow was not found. Reload and try again.") { id }
  }
  wfWorkflow_update(first: {where: {id: {eq: $id}, orgId: {eq: $orgId}}}, data: {name: $name, description: $description, entity: $entity, active: $active, sensitive: $sensitive, updatedAt_expr: "request.time"})
  wfInstance_updateMany(where: {workflowId: {eq: $id}, orgId: {eq: $orgId}, sensitive: {eq: false}}, data: {sensitive: $sensitive})
%s
}
''' % (ADMIN, AUDIT('"workflows"', 'workflow.update', 'workflow', summary='$name')))

w('''mutation WfDeleteWorkflow($orgId: UUID!, $id: UUID!) @auth(level: USER) @transaction {
  query @redact {
%s
    wfWorkflows(where: {id: {eq: $id}, orgId: {eq: $orgId}}, limit: 1) @check(expr: "this.size() == 1", message: "This workflow was not found. Reload and try again.") { id }
    used: wfInstances(where: {workflowId: {eq: $id}, orgId: {eq: $orgId}}, limit: 1) @check(expr: "this.size() == 0", message: "This workflow already has items. Turn it off instead, so its history is kept.") { id }
  }
  wfCheck_deleteMany(where: {workflowId: {eq: $id}, orgId: {eq: $orgId}})
  wfField_deleteMany(where: {workflowId: {eq: $id}, orgId: {eq: $orgId}})
  wfTransition_deleteMany(where: {workflowId: {eq: $id}, orgId: {eq: $orgId}})
  wfStatus_deleteMany(where: {workflowId: {eq: $id}, orgId: {eq: $orgId}})
  wfWorkflow_delete(first: {where: {id: {eq: $id}, orgId: {eq: $orgId}}})
%s
}
''' % (ADMIN, AUDIT('"workflows"', 'workflow.delete', 'workflow')))

w('''# Making a step the first step clears the flag on the others (the where clause matches only when $isStart is true).
mutation WfAddStatus($orgId: UUID!, $workflowId: UUID!, %s) @auth(expr: "%s") @transaction {
  query @redact {
%s
    wfWorkflows(where: {id: {eq: $workflowId}, orgId: {eq: $orgId}}, limit: 1) @check(expr: "this.size() == 1", message: "This workflow was not found. Reload and try again.") { id }
  }
  wfStatus_updateMany(where: {workflowId: {eq: $workflowId}, orgId: {eq: $orgId}, isStart: {eq: $isStart}}, data: {isStart: false})
  wfStatus_insert(data: {orgId: $orgId, workflowId: $workflowId, %s})
%s
}
''' % (STATUS_VARS, STATUS_AUTH, ADMIN, STATUS_DATA, AUDIT('"workflows"', 'workflow.status.add', 'workflow', 'string(vars.workflowId)', '$name')))

w('''mutation WfUpdateStatus($orgId: UUID!, $id: UUID!, $workflowId: UUID!, %s) @auth(expr: "%s") @transaction {
  query @redact {
%s
    wfStatuses(where: {id: {eq: $id}, workflowId: {eq: $workflowId}, orgId: {eq: $orgId}}, limit: 1) @check(expr: "this.size() == 1", message: "This step was not found. Reload and try again.") { id }
  }
  wfStatus_updateMany(where: {workflowId: {eq: $workflowId}, orgId: {eq: $orgId}, isStart: {eq: $isStart}}, data: {isStart: false})
  wfStatus_update(first: {where: {id: {eq: $id}, orgId: {eq: $orgId}}}, data: {%s, updatedAt_expr: "request.time"})
%s
}
''' % (STATUS_VARS, STATUS_AUTH, ADMIN, STATUS_DATA, AUDIT('"workflows"', 'workflow.status.update', 'workflow', 'string(vars.workflowId)', '$name')))

w('''mutation WfDeleteStatus($orgId: UUID!, $id: UUID!, $workflowId: UUID!) @auth(level: USER) @transaction {
  query @redact {
%s
    wfStatuses(where: {id: {eq: $id}, workflowId: {eq: $workflowId}, orgId: {eq: $orgId}}, limit: 1) @check(expr: "this.size() == 1", message: "This step was not found. Reload and try again.") { id }
    used: wfInstances(where: {workflowId: {eq: $workflowId}, orgId: {eq: $orgId}}, limit: 1) @check(expr: "this.size() == 0", message: "This workflow already has items, so its steps cannot be deleted. Rename the step or change its paths instead.") { id }
  }
  outPaths: wfTransition_deleteMany(where: {fromStatusId: {eq: $id}, orgId: {eq: $orgId}})
  inPaths: wfTransition_deleteMany(where: {toStatusId: {eq: $id}, orgId: {eq: $orgId}})
  wfField_deleteMany(where: {statusId: {eq: $id}, orgId: {eq: $orgId}})
  wfCheck_deleteMany(where: {statusId: {eq: $id}, orgId: {eq: $orgId}})
  wfStatus_delete(first: {where: {id: {eq: $id}, orgId: {eq: $orgId}}})
%s
}
''' % (ADMIN, AUDIT('"workflows"', 'workflow.status.delete', 'workflow', 'string(vars.workflowId)')))

w('''# Approval steps leave only by an Approve path and a Decline path (one of each); other steps use moves.
mutation WfAddTransition($orgId: UUID!, $workflowId: UUID!, $fromId: UUID!, $toId: UUID!, $name: String!, $kind: String!, $gate: Boolean!, $position: Int!)
  @auth(expr: "vars.fromId != vars.toId && size(vars.name) >= 1 && size(vars.name) <= 60 && vars.kind in ['move', 'approve', 'decline'] && vars.position >= 0 && vars.position <= 1000") @transaction {
  query @redact {
%s
    f: wfStatuses(where: {id: {eq: $fromId}, workflowId: {eq: $workflowId}, orgId: {eq: $orgId}}, limit: 1) @check(expr: "this.size() == 1", message: "This step was not found. Reload and try again.") { id }
    t: wfStatuses(where: {id: {eq: $toId}, workflowId: {eq: $workflowId}, orgId: {eq: $orgId}}, limit: 1) @check(expr: "this.size() == 1", message: "The step to move to was not found. Reload and try again.") { id }
    fa: wfStatuses(where: {id: {eq: $fromId}, orgId: {eq: $orgId}, approvalsNeeded: {gt: 0}}, limit: 1) @check(expr: "(vars.kind == 'move') == (this.size() == 0)", message: "An approval step needs one Approve path and one Decline path. Other steps use ordinary paths.") { id }
    dup: wfTransitions(where: {fromStatusId: {eq: $fromId}, toStatusId: {eq: $toId}, orgId: {eq: $orgId}}, limit: 1) @check(expr: "this.size() == 0", message: "There is already a path between these steps") { id }
    dk: wfTransitions(where: {fromStatusId: {eq: $fromId}, orgId: {eq: $orgId}, kind: {eq: $kind}}, limit: 1) @check(expr: "vars.kind == 'move' || this.size() == 0", message: "This approval step already has that path") { id }
  }
  wfTransition_insert(data: {orgId: $orgId, workflowId: $workflowId, fromStatusId: $fromId, toStatusId: $toId, name: $name, kind: $kind, gate: $gate, position: $position})
%s
}
''' % (ADMIN, AUDIT('"workflows"', 'workflow.path.add', 'workflow', 'string(vars.workflowId)', '$name')))

w('''mutation WfUpdateTransition($orgId: UUID!, $id: UUID!, $name: String!, $gate: Boolean!) @auth(expr: "size(vars.name) >= 1 && size(vars.name) <= 60") @transaction {
  query @redact {
%s
    wfTransitions(where: {id: {eq: $id}, orgId: {eq: $orgId}}, limit: 1) @check(expr: "this.size() == 1", message: "This path was not found. Reload and try again.") { workflow { id } }
  }
  wfTransition_update(first: {where: {id: {eq: $id}, orgId: {eq: $orgId}}}, data: {name: $name, gate: $gate, updatedAt_expr: "request.time"})
%s
}
''' % (ADMIN, AUDIT('"workflows"', 'workflow.path.update', 'workflow', summary='$name')))

w('''mutation WfDeleteTransition($orgId: UUID!, $id: UUID!) @auth(level: USER) @transaction {
  query @redact {
%s
    wfTransitions(where: {id: {eq: $id}, orgId: {eq: $orgId}}, limit: 1) @check(expr: "this.size() == 1", message: "This path was not found. Reload and try again.") { id }
  }
  wfTransition_delete(first: {where: {id: {eq: $id}, orgId: {eq: $orgId}}})
%s
}
''' % (ADMIN, AUDIT('"workflows"', 'workflow.path.delete', 'workflow')))

for kind, T, label, extra_vars, extra_auth, extra_data in [
        ('Field', 'wfField', 'label', ', $kind: String!', f" && vars.kind in {FIELD_KINDS}", ', kind: $kind'),
        ('Check', 'wfCheck', 'title', '', '', '')]:
    noun = 'field' if kind == 'Field' else 'checklist item'
    copies = 'wfValue' if kind == 'Field' else 'wfCheckDone'
    ref = 'fieldId' if kind == 'Field' else 'itemId'
    w(f'''mutation WfAdd{kind}($orgId: UUID!, $workflowId: UUID!, $statusId: UUID!, ${label}: String!{extra_vars}, $required: Boolean!, $position: Int!)
  @auth(expr: "size(vars.{label}) >= 1 && size(vars.{label}) <= 160 && vars.position >= 0 && vars.position <= 1000{extra_auth}") @transaction {{
  query @redact {{
{ADMIN}
    wfStatuses(where: {{id: {{eq: $statusId}}, workflowId: {{eq: $workflowId}}, orgId: {{eq: $orgId}}}}, limit: 1) @check(expr: "this.size() == 1", message: "This step was not found. Reload and try again.") {{ id }}
  }}
  {T}_insert(data: {{orgId: $orgId, workflowId: $workflowId, statusId: $statusId, {label}: ${label}{extra_data}, required: $required, position: $position}})
{AUDIT('"workflows"', 'workflow.' + kind.lower() + '.add', 'workflow', 'string(vars.workflowId)', '$' + label)}
}}

# Keeps the copies of the required flag on saved answers in step with the definition
mutation WfUpdate{kind}($orgId: UUID!, $id: UUID!, ${label}: String!{extra_vars}, $required: Boolean!)
  @auth(expr: "size(vars.{label}) >= 1 && size(vars.{label}) <= 160{extra_auth}") @transaction {{
  query @redact {{
{ADMIN}
    {T}s(where: {{id: {{eq: $id}}, orgId: {{eq: $orgId}}, active: {{eq: true}}}}, limit: 1) @check(expr: "this.size() == 1", message: "This {noun} was not found. Reload and try again.") {{ id }}
  }}
  {T}_update(first: {{where: {{id: {{eq: $id}}, orgId: {{eq: $orgId}}}}}}, data: {{{label}: ${label}{extra_data}, required: $required, updatedAt_expr: "request.time"}})
  {copies}_updateMany(where: {{{ref}: {{eq: $id}}, orgId: {{eq: $orgId}}}}, data: {{required: $required}})
{AUDIT('"workflows"', 'workflow.' + kind.lower() + '.update', 'workflow', summary='$' + label)}
}}

# Removed {noun}s are kept for history but no longer required or shown
mutation WfArchive{kind}($orgId: UUID!, $id: UUID!) @auth(level: USER) @transaction {{
  query @redact {{
{ADMIN}
    {T}s(where: {{id: {{eq: $id}}, orgId: {{eq: $orgId}}}}, limit: 1) @check(expr: "this.size() == 1", message: "This {noun} was not found. Reload and try again.") {{ id }}
  }}
  {T}_update(first: {{where: {{id: {{eq: $id}}, orgId: {{eq: $orgId}}}}}}, data: {{active: false, required: false, updatedAt_expr: "request.time"}})
  {copies}_updateMany(where: {{{ref}: {{eq: $id}}, orgId: {{eq: $orgId}}}}, data: {{required: false}})
{AUDIT('"workflows"', 'workflow.' + kind.lower() + '.remove', 'workflow')}
}}
''')

# ---------- runtime ----------
w('''# ---------- runtime ----------
mutation WfStart($orgId: UUID!, $workflowId: UUID!, $module: String!, $entity: String!, $entityId: String!, $entityLabel: String!, $title: String!, $dueOn: Date, $sensitive: Boolean!)
  @auth(expr: "size(vars.title) >= 2 && size(vars.title) <= 200 && size(vars.entity) <= 60 && size(vars.entityId) <= 100 && size(vars.entityLabel) <= 200") @transaction {
  query @redact {
%s
    w: wfWorkflows(where: {id: {eq: $workflowId}, orgId: {eq: $orgId}, module: {eq: $module}, active: {eq: true}}, limit: 1) @check(expr: "this.size() == 1", message: "This workflow is turned off or belongs to another area") { id sensitive }
    st: wfStatuses(where: {workflowId: {eq: $workflowId}, orgId: {eq: $orgId}, isStart: {eq: true}}, limit: 2) @check(expr: "this.size() == 1", message: "This workflow has no first step yet. Ask an organization admin to finish setting it up.") { id name assignType assigneeUid assigneeEmail notify }
    last: wfInstances(where: {orgId: {eq: $orgId}}, orderBy: [{number: DESC}], limit: 1) { number }
  }
  wfInstance_insert(data: {orgId: $orgId, number_expr: "response.query.last.size() > 0 ? response.query.last[0].number + 1 : 1", workflowId: $workflowId, statusId_expr: "response.query.st[0].id",
    module: $module, entity: $entity, entityId: $entityId, entityLabel: $entityLabel, title: $title, dueOn: $dueOn, requesterEmail_expr: "auth.token.email", sensitive_expr: "vars.sensitive || response.query.w[0].sensitive",
    assigneeUid_expr: "response.query.st[0].assignType == 'person' ? response.query.st[0].assigneeUid : ''",
    assigneeEmail_expr: "response.query.st[0].assignType == 'person' ? response.query.st[0].assigneeEmail : ''"})
  wfEvent_insert(data: {orgId: $orgId, instanceId_expr: "response.wfInstance_insert.id", kind: "start", toName_expr: "response.query.st[0].name", notify_expr: "response.query.st[0].notify", actorEmail_expr: "auth.token.email"})
%s
}
''' % (EDIT('You need Edit access to this area to start a workflow'), AUDIT('$module', 'workflow.start', 'item', 'string(response.wfInstance_insert.id)').replace(', actorEmail_expr', ', summary_expr: "vars.sensitive || response.query.w[0].sensitive ? \'\' : vars.title", actorEmail_expr')))

w('''# Moves an item along an allowed path. Gates: the required fields and checklist items of the current step must be done.
mutation WfMove($orgId: UUID!, $id: UUID!, $module: String!, $workflowId: UUID!, $transitionId: UUID!, $fromId: UUID!, $round: Int!, $gate: Boolean!, $reqFields: Int!, $reqChecks: Int!)
  @auth(expr: "vars.reqFields >= 0 && vars.reqFields <= 200 && vars.reqChecks >= 0 && vars.reqChecks <= 200") @transaction {
  query @redact {
%s
%s
    fs: wfStatuses(where: {id: {eq: $fromId}, workflowId: {eq: $workflowId}, orgId: {eq: $orgId}, approvalsNeeded: {eq: 0}}, limit: 1) @check(expr: "this.size() == 1", message: "This step needs approval. Use Approve or Decline.") { name }
    tr: wfTransitions(where: {id: {eq: $transitionId}, workflowId: {eq: $workflowId}, fromStatusId: {eq: $fromId}, orgId: {eq: $orgId}, kind: {eq: "move"}, gate: {eq: $gate}}, limit: 1) @check(expr: "this.size() == 1", message: "This move is not allowed from the current step. Reload and try again.") { name %s }
    rf: wfFields(where: {workflowId: {eq: $workflowId}, statusId: {eq: $fromId}, orgId: {eq: $orgId}, required: {eq: true}, active: {eq: true}}, limit: 201) @check(expr: "this.size() == vars.reqFields", message: "The workflow changed. Reload and try again.") { id }
    rfv: wfValues(where: {instanceId: {eq: $id}, statusId: {eq: $fromId}, orgId: {eq: $orgId}, required: {eq: true}}, limit: 201) @check(expr: "vars.gate == false || this.size() >= vars.reqFields", message: "Fill in the required fields of this step first") { required }
    rc: wfChecks(where: {workflowId: {eq: $workflowId}, statusId: {eq: $fromId}, orgId: {eq: $orgId}, required: {eq: true}, active: {eq: true}}, limit: 201) @check(expr: "this.size() == vars.reqChecks", message: "The workflow changed. Reload and try again.") { id }
    rcd: wfCheckDones(where: {instanceId: {eq: $id}, statusId: {eq: $fromId}, orgId: {eq: $orgId}, required: {eq: true}}, limit: 201) @check(expr: "vars.gate == false || this.size() >= vars.reqChecks", message: "Tick the required checklist items of this step first") { required }
  }
  wfInstance_update(first: {where: {id: {eq: $id}, orgId: {eq: $orgId}}}, data: {statusId_expr: "response.query.tr[0].toStatus.id", round_update: {inc: 1}, approvals: 0, enteredAt_expr: "request.time",
    assigneeUid_expr: "%s", assigneeEmail_expr: "%s", updatedAt_expr: "request.time"})
  wfEvent_insert(data: {orgId: $orgId, instanceId: $id, kind: "move", fromName_expr: "response.query.fs[0].name", toName_expr: "response.query.tr[0].toStatus.name", detail_expr: "response.query.tr[0].name", notify_expr: "response.query.tr[0].toStatus.notify", actorEmail_expr: "auth.token.email"})
%s
}
''' % (EDIT('You need Edit access to this area to move this item'),
       INST(', workflowId: {eq: $workflowId}, statusId: {eq: $fromId}, round: {eq: $round}', sel='assigneeUid assigneeEmail', msg='This item changed since you opened it. Reload and try again.'),
       TO_SEL, ASSIGN_UID, ASSIGN_EMAIL, AUDIT('$module', 'workflow.move', summary=None)))

APPROVE_ACCESS = '''    access(key: {orgId: $orgId, userUid_expr: "auth.uid", module: $module})
      @check(expr: "this != null", message: "You do not have access to this item") {
      level @check(expr: "(vars.rule == 'person' || this in ['edit', 'manage']) && (vars.level != 'manage' || this == 'manage')", message: "This approval needs a person with more access to this area")
    }'''
APPROVE_CHECKS = '''    st: wfStatuses(where: {id: {eq: $statusId}, workflowId: {eq: $workflowId}, orgId: {eq: $orgId}, approvalsNeeded: {eq: $need}, assignType: {eq: $rule}, assignLevel: {eq: $level}}, limit: 1) @check(expr: "this.size() == 1", message: "The approval rules changed. Reload and try again.") { name }
    pp: wfStatuses(where: {id: {eq: $statusId}, orgId: {eq: $orgId}, assigneeUid: {eq_expr: "auth.uid"}}, limit: 1) @check(expr: "vars.rule != 'person' || this.size() == 1", message: "Only the approver named for this step can decide") { id }
    mine: wfInstances(where: {id: {eq: $id}, orgId: {eq: $orgId}, createdBy: {eq_expr: "auth.uid"}}, limit: 1) @check(expr: "this.size() == 0", message: "You cannot approve or decline your own request. Another person must decide.") { id }
    again: wfApprovals(where: {instanceId: {eq: $id}, orgId: {eq: $orgId}, round: {eq: $round}, approverUid: {eq_expr: "auth.uid"}}, limit: 1) @check(expr: "this.size() == 0", message: "You already approved this. A different person must give the second approval.") { id }
    again2: wfApprovals(where: {instanceId: {eq: $id}, orgId: {eq: $orgId}, round: {eq: $round}, personUid: {eq_expr: "auth.uid"}}, limit: 1) @check(expr: "this.size() == 0", message: "Your delegate already decided this for you. A different person must give the second approval.") { id }'''
APPROVE_VARS = '$orgId: UUID!, $id: UUID!, $module: String!, $workflowId: UUID!, $statusId: UUID!, $round: Int!, $need: Int!, $rule: String!, $level: String!, $transitionId: UUID!, $note: String!'
APPROVE_AUTH = "vars.need >= 1 && vars.need <= 2 && vars.rule in ['keep', 'none', 'person', 'role', 'members'] && vars.level in ['', 'edit', 'manage'] && size(vars.note) <= 1000"
INST_APPR = INST(', workflowId: {eq: $workflowId}, statusId: {eq: $statusId}, round: {eq: $round}', sel='approvals assigneeUid assigneeEmail', msg='This item is no longer waiting for this approval. Reload to see where it is.')

w('''# Approves the current approval step. When enough different people have approved, the item moves along the Approve path.
mutation WfApprove(%s) @auth(expr: "%s") @transaction {
  query @redact {
%s
%s
%s
    tr: wfTransitions(where: {id: {eq: $transitionId}, workflowId: {eq: $workflowId}, fromStatusId: {eq: $statusId}, orgId: {eq: $orgId}, kind: {eq: "approve"}}, limit: 1) @check(expr: "this.size() == 1", message: "This step has no Approve path. Ask an organization admin to add one.") { name %s }
  }
  wfApproval_insert(data: {orgId: $orgId, instanceId: $id, statusId: $statusId, round: $round, decision: "approved", note: $note, approverEmail_expr: "auth.token.email"})
  wfInstance_update(first: {where: {id: {eq: $id}, orgId: {eq: $orgId}}}, data: {approvals_update: {inc: 1}, updatedAt_expr: "request.time"})
  wfInstance_updateMany(where: {id: {eq: $id}, orgId: {eq: $orgId}, round: {eq: $round}, approvals: {ge: $need}}, data: {statusId_expr: "response.query.tr[0].toStatus.id", round_update: {inc: 1}, approvals: 0, enteredAt_expr: "request.time",
    assigneeUid_expr: "%s", assigneeEmail_expr: "%s"})
  wfEvent_insert(data: {orgId: $orgId, instanceId: $id, kind: "approve", fromName_expr: "response.query.st[0].name",
    toName_expr: "response.query.inst[0].approvals + 1 >= vars.need ? response.query.tr[0].toStatus.name : ''",
    detail_expr: "string(response.query.inst[0].approvals + 1) + '/' + string(vars.need) + (size(vars.note) > 0 ? ' ' + vars.note : '')",
    notify_expr: "response.query.inst[0].approvals + 1 >= vars.need && response.query.tr[0].toStatus.notify", actorEmail_expr: "auth.token.email"})
%s
}
''' % (APPROVE_VARS, APPROVE_AUTH, APPROVE_ACCESS, INST_APPR, APPROVE_CHECKS, TO_SEL, ASSIGN_UID, ASSIGN_EMAIL, AUDIT('$module', 'workflow.approve', summary='$note')))

w('''# Declines the current approval step: the item moves along the Decline path. A reason is required.
mutation WfDecline(%s) @auth(expr: "%s && size(vars.note) >= 3") @transaction {
  query @redact {
%s
%s
%s
    tr: wfTransitions(where: {id: {eq: $transitionId}, workflowId: {eq: $workflowId}, fromStatusId: {eq: $statusId}, orgId: {eq: $orgId}, kind: {eq: "decline"}}, limit: 1) @check(expr: "this.size() == 1", message: "This step has no Decline path. Ask an organization admin to add one.") { name %s }
  }
  wfApproval_insert(data: {orgId: $orgId, instanceId: $id, statusId: $statusId, round: $round, decision: "declined", note: $note, approverEmail_expr: "auth.token.email"})
  wfInstance_update(first: {where: {id: {eq: $id}, orgId: {eq: $orgId}}}, data: {statusId_expr: "response.query.tr[0].toStatus.id", round_update: {inc: 1}, approvals: 0, enteredAt_expr: "request.time",
    assigneeUid_expr: "%s", assigneeEmail_expr: "%s", updatedAt_expr: "request.time"})
  wfEvent_insert(data: {orgId: $orgId, instanceId: $id, kind: "decline", fromName_expr: "response.query.st[0].name", toName_expr: "response.query.tr[0].toStatus.name", detail: $note, notify_expr: "response.query.tr[0].toStatus.notify", actorEmail_expr: "auth.token.email"})
%s
}
''' % (APPROVE_VARS, APPROVE_AUTH, APPROVE_ACCESS, INST_APPR, APPROVE_CHECKS, TO_SEL, ASSIGN_UID, ASSIGN_EMAIL, AUDIT('$module', 'workflow.decline', summary='$note')))

w('''mutation WfSetValue($orgId: UUID!, $id: UUID!, $module: String!, $workflowId: UUID!, $fieldId: UUID!, $statusId: UUID!, $required: Boolean!, $answer: String!)
  @auth(expr: "size(vars.answer) >= 1 && size(vars.answer) <= 4000") @transaction {
  query @redact {
%s
%s
    f: wfFields(where: {id: {eq: $fieldId}, workflowId: {eq: $workflowId}, statusId: {eq: $statusId}, orgId: {eq: $orgId}, required: {eq: $required}, active: {eq: true}}, limit: 1) @check(expr: "this.size() == 1", message: "The workflow changed. Reload and try again.") { label }
  }
  wfValue_upsert(data: {orgId: $orgId, instanceId: $id, fieldId: $fieldId, statusId: $statusId, required: $required, answer: $answer, updatedAt_expr: "request.time", updatedBy_expr: "auth.uid"})
%s
}
''' % (EDIT(), INST(', workflowId: {eq: $workflowId}'), AUDIT('$module', 'workflow.field', summary=None)))

w('''mutation WfClearValue($orgId: UUID!, $id: UUID!, $module: String!, $fieldId: UUID!) @auth(level: USER) @transaction {
  query @redact {
%s
%s
  }
  wfValue_deleteMany(where: {instanceId: {eq: $id}, fieldId: {eq: $fieldId}, orgId: {eq: $orgId}})
%s
}
''' % (EDIT(), INST(), AUDIT('$module', 'workflow.field.clear')))

w('''mutation WfTick($orgId: UUID!, $id: UUID!, $module: String!, $workflowId: UUID!, $itemId: UUID!, $statusId: UUID!, $required: Boolean!) @auth(level: USER) @transaction {
  query @redact {
%s
%s
    c: wfChecks(where: {id: {eq: $itemId}, workflowId: {eq: $workflowId}, statusId: {eq: $statusId}, orgId: {eq: $orgId}, required: {eq: $required}, active: {eq: true}}, limit: 1) @check(expr: "this.size() == 1", message: "The workflow changed. Reload and try again.") { title }
  }
  wfCheckDone_upsert(data: {orgId: $orgId, instanceId: $id, itemId: $itemId, statusId: $statusId, required: $required, doneEmail_expr: "auth.token.email", doneAt_expr: "request.time", doneBy_expr: "auth.uid"})
%s
}
''' % (EDIT(), INST(', workflowId: {eq: $workflowId}'), AUDIT('$module', 'workflow.check')))

w('''mutation WfUntick($orgId: UUID!, $id: UUID!, $module: String!, $itemId: UUID!) @auth(level: USER) @transaction {
  query @redact {
%s
%s
  }
  wfCheckDone_deleteMany(where: {instanceId: {eq: $id}, itemId: {eq: $itemId}, orgId: {eq: $orgId}})
%s
}
''' % (EDIT(), INST(), AUDIT('$module', 'workflow.uncheck')))

w('''# Assign to a person who has access to the area, or to nobody ("")
mutation WfAssign($orgId: UUID!, $id: UUID!, $module: String!, $assigneeUid: String!, $assigneeEmail: String!) @auth(expr: "size(vars.assigneeUid) <= 128 && size(vars.assigneeEmail) <= 200") @transaction {
  query @redact {
%s
%s
    who: accesses(where: {orgId: {eq: $orgId}, userUid: {eq: $assigneeUid}, module: {eq: $module}}, limit: 1) @check(expr: "vars.assigneeUid == '' || this.size() == 1", message: "This person does not have access to this area") { level }
  }
  wfInstance_update(first: {where: {id: {eq: $id}, orgId: {eq: $orgId}}}, data: {assigneeUid: $assigneeUid, assigneeEmail: $assigneeEmail, updatedAt_expr: "request.time"})
  wfEvent_insert(data: {orgId: $orgId, instanceId: $id, kind: "assign", detail: $assigneeEmail, actorEmail_expr: "auth.token.email"})
%s
}
''' % (EDIT(), INST(), AUDIT('$module', 'workflow.assign', summary='$assigneeEmail')))

w('''mutation WfSetDue($orgId: UUID!, $id: UUID!, $module: String!, $dueOn: Date) @auth(level: USER) @transaction {
  query @redact {
%s
%s
  }
  wfInstance_update(first: {where: {id: {eq: $id}, orgId: {eq: $orgId}}}, data: {dueOn: $dueOn, updatedAt_expr: "request.time"})
  wfEvent_insert(data: {orgId: $orgId, instanceId: $id, kind: "due", actorEmail_expr: "auth.token.email"})
%s
}
''' % (EDIT(), INST(), AUDIT('$module', 'workflow.due')))

w('''mutation WfRename($orgId: UUID!, $id: UUID!, $module: String!, $title: String!) @auth(expr: "size(vars.title) >= 2 && size(vars.title) <= 200") @transaction {
  query @redact {
%s
%s
  }
  wfInstance_update(first: {where: {id: {eq: $id}, orgId: {eq: $orgId}}}, data: {title: $title, updatedAt_expr: "request.time"})
%s
}
''' % (EDIT(), INST(sel='sensitive'), AUDIT('$module', 'workflow.rename').replace(', actorEmail_expr', ', summary_expr: "response.query.inst[0].sensitive ? \'\' : vars.title", actorEmail_expr')))

w('''mutation WfComment($orgId: UUID!, $id: UUID!, $module: String!, $body: String!) @auth(expr: "size(vars.body) >= 1 && size(vars.body) <= 4000") @transaction {
  query @redact {
%s
%s
  }
  wfComment_insert(data: {orgId: $orgId, instanceId: $id, body: $body, authorEmail_expr: "auth.token.email"})
%s
}
''' % (EDIT('You need Edit access to this area to comment'), INST(), AUDIT('$module', 'workflow.comment')))

w('''mutation WfAddTask($orgId: UUID!, $id: UUID!, $module: String!, $title: String!) @auth(expr: "size(vars.title) >= 2 && size(vars.title) <= 160") @transaction {
  query @redact {
%s
%s
    n: wfTasks(where: {instanceId: {eq: $id}, orgId: {eq: $orgId}}, limit: 101) @check(expr: "this.size() < 100", message: "An item can have up to 100 tasks") { id }
  }
  wfTask_insert(data: {orgId: $orgId, instanceId: $id, title: $title})
  wfEvent_insert(data: {orgId: $orgId, instanceId: $id, kind: "task", detail: $title, actorEmail_expr: "auth.token.email"})
%s
}
''' % (EDIT(), INST(), AUDIT('$module', 'workflow.task.add', summary='$title')))

w('''mutation WfSetTask($orgId: UUID!, $id: UUID!, $module: String!, $taskId: UUID!, $done: Boolean!) @auth(level: USER) @transaction {
  query @redact {
%s
%s
    k: wfTasks(where: {id: {eq: $taskId}, instanceId: {eq: $id}, orgId: {eq: $orgId}}, limit: 1) @check(expr: "this.size() == 1", message: "This task was not found. Reload and try again.") { id }
  }
  wfTask_update(first: {where: {id: {eq: $taskId}, instanceId: {eq: $id}, orgId: {eq: $orgId}}}, data: {done: $done, updatedAt_expr: "request.time"})
%s
}
''' % (EDIT(), INST(), AUDIT('$module', 'workflow.task.done')))

w('''# Automation: the follow-up task a step creates when an item enters it. Runs once per visit to the step.
mutation WfAutoFollowUp($orgId: UUID!, $id: UUID!, $module: String!, $statusId: UUID!, $round: Int!) @auth(level: USER) @transaction {
  query @redact {
%s
%s
    st: wfStatuses(where: {id: {eq: $statusId}, orgId: {eq: $orgId}, followUp: {ne: ""}}, limit: 1) @check(expr: "this.size() == 1", message: "This step does not create a follow-up task") { followUp }
    dup: wfTasks(where: {instanceId: {eq: $id}, orgId: {eq: $orgId}, auto: {eq: true}, round: {eq: $round}}, limit: 1) @check(expr: "this.size() == 0", message: "The follow-up task already exists") { id }
  }
  wfTask_insert(data: {orgId: $orgId, instanceId: $id, title_expr: "response.query.st[0].followUp", auto: true, round: $round, statusId: $statusId})
  wfEvent_insert(data: {orgId: $orgId, instanceId: $id, kind: "task", detail_expr: "response.query.st[0].followUp", actorEmail_expr: "auth.token.email"})
%s
}
''' % (EDIT(), INST(', statusId: {eq: $statusId}, round: {eq: $round}', msg='This item has moved on. Reload and try again.'), AUDIT('$module', 'workflow.task.auto')))

w('''mutation WfDeleteItem($orgId: UUID!, $id: UUID!, $module: String!) @auth(level: USER) @transaction {
  query @redact {
%s
%s
  }
  wfValue_deleteMany(where: {instanceId: {eq: $id}, orgId: {eq: $orgId}})
  wfCheckDone_deleteMany(where: {instanceId: {eq: $id}, orgId: {eq: $orgId}})
  wfApproval_deleteMany(where: {instanceId: {eq: $id}, orgId: {eq: $orgId}})
  wfEvent_deleteMany(where: {instanceId: {eq: $id}, orgId: {eq: $orgId}})
  wfComment_deleteMany(where: {instanceId: {eq: $id}, orgId: {eq: $orgId}})
  wfTask_deleteMany(where: {instanceId: {eq: $id}, orgId: {eq: $orgId}})
  wfInstance_delete(first: {where: {id: {eq: $id}, orgId: {eq: $orgId}}})
%s
}
''' % (MANAGE, INST(sel='title'), AUDIT('$module', 'workflow.delete')))


# ---------- delegations: workflow oversight and approval delegation ----------
_txt = '\n'.join(out)
_body = _txt[_txt.index('query WfItem('):]
_body = _body[_body.index('  wfInstances('):_body.index('\n}\n')].replace('sensitive: {eq: $sensitive}', 'sensitive: {eq: false}')
w("""# ---------- delegations ----------
# Workflow oversight lets a member VIEW items in other areas. It is granted by organization admins and never moves or approves.
query WfMyDelegations($orgId: UUID!) @auth(level: USER) {
  accesses(where: {orgId: {eq: $orgId}, userUid: {eq_expr: "auth.uid"}}, limit: 100) @redact
    @check(expr: "this.size() > 0", message: "You are not a member of this organization") { module }
  wfOversights(where: {orgId: {eq: $orgId}, userUid: {eq_expr: "auth.uid"}}, limit: 100) { module }
  out: wfDelegations(where: {orgId: {eq: $orgId}, fromUid: {eq_expr: "auth.uid"}, active: {eq: true}, endsAt: {ge_expr: "request.time"}}, orderBy: [{startsAt: ASC}], limit: 100) { id fromUid fromEmail toUid toEmail startsAt endsAt note createdByEmail }
  incoming: wfDelegations(where: {orgId: {eq: $orgId}, toUid: {eq_expr: "auth.uid"}, active: {eq: true}, endsAt: {ge_expr: "request.time"}}, orderBy: [{startsAt: ASC}], limit: 100) { id fromUid fromEmail toUid toEmail startsAt endsAt note createdByEmail }
}

# Items seen through oversight. ovAll: the member holds oversight of every area ("*"); otherwise of each listed area.
query WfOversightItems($orgId: UUID!, $ovAll: Boolean!, $ovModules: [String!]!) @auth(level: USER) {
  ovAll: wfOversights(where: {orgId: {eq: $orgId}, userUid: {eq_expr: "auth.uid"}, module: {eq: "*"}}, limit: 1) @redact
    @check(expr: "vars.ovAll == false || this.size() == 1", message: "Your workflow oversight changed. Reload the page.") { module }
  ovSome: wfOversights(where: {orgId: {eq: $orgId}, userUid: {eq_expr: "auth.uid"}, module: {in: $ovModules}}, limit: 100) @redact
    @check(expr: "vars.ovAll == true || this.size() == size(vars.ovModules)", message: "Your workflow oversight changed. Reload the page.") { module }
  wfInstances(where: {orgId: {eq: $orgId}, module: {in: $ovModules}, sensitive: {eq: false}}, orderBy: [{number: DESC}], limit: 2000) { %s }
}

# One item, read through oversight ($scope is "*" or the item's area)
query WfItemOv($orgId: UUID!, $id: UUID!, $module: String!, $scope: String!) @auth(level: USER) {
  wfOversights(where: {orgId: {eq: $orgId}, userUid: {eq_expr: "auth.uid"}, module: {eq: $scope}}, limit: 1) @redact
    @check(expr: "this.size() == 1 && (vars.scope == '*' || vars.scope == vars.module)", message: "You do not have access to this item") { module }
%s
}

# Organization admins: every oversight grant and every current delegation
query WfAdminDelegations($orgId: UUID!) @auth(level: USER) {
  access(key: {orgId: $orgId, userUid_expr: "auth.uid", module: "admin"}) @redact
    @check(expr: "this != null", message: "You do not have access to members") { level }
  wfOversights(where: {orgId: {eq: $orgId}}, limit: 2000) { userUid module email grantedAt grantedByEmail }
  wfDelegations(where: {orgId: {eq: $orgId}, active: {eq: true}, endsAt: {ge_expr: "request.time"}}, orderBy: [{startsAt: ASC}], limit: 2000) { id fromUid fromEmail toUid toEmail startsAt endsAt note createdByEmail }
}

mutation WfGrantOversight($orgId: UUID!, $userUid: String!, $email: String!, $module: String!)
  @auth(expr: "size(vars.userUid) >= 1 && size(vars.email) <= 200 && vars.module in %s") @transaction {
  query @redact {
%s
    member: accesses(where: {orgId: {eq: $orgId}, userUid: {eq: $userUid}}, limit: 1) @check(expr: "this.size() == 1", message: "This person is not a member of this organization") { module }
  }
  wfOversight_upsert(data: {orgId: $orgId, userUid: $userUid, module: $module, email: $email, grantedAt_expr: "request.time", grantedBy_expr: "auth.uid", grantedByEmail_expr: "auth.token.email"})
  auditEvent_insert(data: {orgId: $orgId, module: "admin", action: "workflow.oversight.grant", entity: "access", entityId: $module, summary: $email, actorEmail_expr: "auth.token.email"})
}

mutation WfRevokeOversight($orgId: UUID!, $userUid: String!, $email: String!, $module: String!) @auth(level: USER) @transaction {
  query @redact {
%s
  }
  wfOversight_deleteMany(where: {orgId: {eq: $orgId}, userUid: {eq: $userUid}, module: {eq: $module}})
  auditEvent_insert(data: {orgId: $orgId, module: "admin", action: "workflow.oversight.revoke", entity: "access", entityId: $module, summary: $email, actorEmail_expr: "auth.token.email"})
}

# Approval delegation. forSelf: the approver delegates their own approvals; otherwise only an organization admin may.
mutation WfDelegate($orgId: UUID!, $forSelf: Boolean!, $fromUid: String!, $fromEmail: String!, $toUid: String!, $toEmail: String!, $startsAt: Timestamp!, $endsAt: Timestamp!, $note: String!)
  @auth(expr: "vars.forSelf == (vars.fromUid == auth.uid) && vars.fromUid != vars.toUid && size(vars.fromUid) >= 1 && size(vars.toUid) >= 1 && size(vars.fromEmail) <= 200 && size(vars.toEmail) <= 200 && size(vars.note) <= 300 && timestamp(vars.endsAt) > timestamp(vars.startsAt)") @transaction {
  query @redact {
    adm: accesses(where: {orgId: {eq: $orgId}, userUid: {eq_expr: "auth.uid"}, module: {eq: "admin"}, level: {eq: "manage"}}, limit: 1) @check(expr: "vars.forSelf == true || this.size() == 1", message: "Only organization admins can delegate someone else's approvals") { level }
    fm: accesses(where: {orgId: {eq: $orgId}, userUid: {eq: $fromUid}}, limit: 1) @check(expr: "this.size() == 1", message: "You are not a member of this organization") { module }
    tm: accesses(where: {orgId: {eq: $orgId}, userUid: {eq: $toUid}}, limit: 1) @check(expr: "this.size() == 1", message: "The delegate is not a member of this organization") { module }
  }
  wfDelegation_insert(data: {orgId: $orgId, fromUid: $fromUid, fromEmail: $fromEmail, toUid: $toUid, toEmail: $toEmail, startsAt: $startsAt, endsAt: $endsAt, note: $note, createdByEmail_expr: "auth.token.email"})
  auditEvent_insert(data: {orgId: $orgId, module: "workflows", action: "workflow.delegate.create", entity: "delegation", entityId_expr: "string(response.wfDelegation_insert.id)", summary: $toEmail, actorEmail_expr: "auth.token.email"})
}

mutation WfRevokeDelegation($orgId: UUID!, $id: UUID!, $forSelf: Boolean!) @auth(level: USER) @transaction {
  query @redact {
    d: wfDelegations(where: {id: {eq: $id}, orgId: {eq: $orgId}, active: {eq: true}}, limit: 1) @check(expr: "this.size() == 1", message: "This delegation was not found or has already ended") { toEmail }
    mine: wfDelegations(where: {id: {eq: $id}, orgId: {eq: $orgId}, fromUid: {eq_expr: "auth.uid"}}, limit: 1) @check(expr: "vars.forSelf == false || this.size() == 1", message: "This is not your delegation") { id }
    adm: accesses(where: {orgId: {eq: $orgId}, userUid: {eq_expr: "auth.uid"}, module: {eq: "admin"}, level: {eq: "manage"}}, limit: 1) @check(expr: "vars.forSelf == true || this.size() == 1", message: "Only organization admins can end someone else's delegation") { level }
  }
  wfDelegation_update(first: {where: {id: {eq: $id}, orgId: {eq: $orgId}}}, data: {active: false, revokedAt_expr: "request.time"})
  auditEvent_insert(data: {orgId: $orgId, module: "workflows", action: "workflow.delegate.revoke", entity: "delegation", entityId_expr: "string(vars.id)", actorEmail_expr: "auth.token.email"})
}
""" % (INST_SEL, _body, MODLIST[:-1] + ", '*']", ADMIN, ADMIN))

DEL_CHECKS = '''    st: wfStatuses(where: {id: {eq: $statusId}, workflowId: {eq: $workflowId}, orgId: {eq: $orgId}, approvalsNeeded: {eq: $need}, assignType: {eq: $rule}, assignLevel: {eq: $level}}, limit: 1) @check(expr: "this.size() == 1", message: "The approval rules changed. Reload and try again.") { name }
    pp: wfStatuses(where: {id: {eq: $statusId}, orgId: {eq: $orgId}, assigneeUid: {eq: $forUid}}, limit: 1) @check(expr: "vars.rule != 'person' || this.size() == 1", message: "The person you act for is not the approver named for this step") { id }
    dl: wfDelegations(where: {id: {eq: $delegationId}, orgId: {eq: $orgId}, toUid: {eq_expr: "auth.uid"}, fromUid: {eq: $forUid}, active: {eq: true}, startsAt: {le_expr: "request.time"}, endsAt: {ge_expr: "request.time"}}, limit: 1) @check(expr: "this.size() == 1", message: "This delegation is not active right now") { fromEmail }
    pa: accesses(where: {orgId: {eq: $orgId}, userUid: {eq: $forUid}, module: {eq: $module}}, limit: 1) @check(expr: "this.size() == 1 && (vars.rule == 'person' || this[0].level in ['edit', 'manage']) && (vars.level != 'manage' || this[0].level == 'manage')", message: "The person you act for does not have the access this approval needs") { level }
    mine: wfInstances(where: {id: {eq: $id}, orgId: {eq: $orgId}, createdBy: {eq_expr: "auth.uid"}}, limit: 1) @check(expr: "this.size() == 0", message: "You cannot approve or decline your own request, even for someone else") { id }
    mineFor: wfInstances(where: {id: {eq: $id}, orgId: {eq: $orgId}, createdBy: {eq: $forUid}}, limit: 1) @check(expr: "this.size() == 0", message: "You cannot decide on behalf of the person who requested this") { id }
    a1: wfApprovals(where: {instanceId: {eq: $id}, orgId: {eq: $orgId}, round: {eq: $round}, approverUid: {eq_expr: "auth.uid"}}, limit: 1) @check(expr: "this.size() == 0", message: "You already decided this. A different person must give the second approval.") { id }
    a2: wfApprovals(where: {instanceId: {eq: $id}, orgId: {eq: $orgId}, round: {eq: $round}, personUid: {eq_expr: "auth.uid"}}, limit: 1) @check(expr: "this.size() == 0", message: "You already decided this. A different person must give the second approval.") { id }
    a3: wfApprovals(where: {instanceId: {eq: $id}, orgId: {eq: $orgId}, round: {eq: $round}, approverUid: {eq: $forUid}}, limit: 1) @check(expr: "this.size() == 0", message: "The person you act for already decided this") { id }
    a4: wfApprovals(where: {instanceId: {eq: $id}, orgId: {eq: $orgId}, round: {eq: $round}, personUid: {eq: $forUid}}, limit: 1) @check(expr: "this.size() == 0", message: "The person you act for already decided this") { id }'''
DEL_ACCESS = APPROVE_ACCESS.replace("(vars.rule == 'person' || this in ['edit', 'manage'])", "this in ['edit', 'manage']").replace('This approval needs a person with more access to this area', 'A delegate needs Edit access to this area (Manage if the step needs Manage)')
DVARS = APPROVE_VARS + ', $forUid: String!, $delegationId: UUID!'
DAUTH = APPROVE_AUTH + " && size(vars.forUid) >= 1"
w('''# Approve on behalf of someone under an active delegation. The delegate's own access is checked as for any approver.
mutation WfApproveFor(%s) @auth(expr: "%s") @transaction {
  query @redact {
%s
%s
%s
    tr: wfTransitions(where: {id: {eq: $transitionId}, workflowId: {eq: $workflowId}, fromStatusId: {eq: $statusId}, orgId: {eq: $orgId}, kind: {eq: "approve"}}, limit: 1) @check(expr: "this.size() == 1", message: "This step has no Approve path. Ask an organization admin to add one.") { name %s }
  }
  wfApproval_insert(data: {orgId: $orgId, instanceId: $id, statusId: $statusId, round: $round, decision: "approved", note: $note, approverEmail_expr: "auth.token.email", personUid: $forUid, onBehalfEmail_expr: "response.query.dl[0].fromEmail"})
  wfInstance_update(first: {where: {id: {eq: $id}, orgId: {eq: $orgId}}}, data: {approvals_update: {inc: 1}, updatedAt_expr: "request.time"})
  wfInstance_updateMany(where: {id: {eq: $id}, orgId: {eq: $orgId}, round: {eq: $round}, approvals: {ge: $need}}, data: {statusId_expr: "response.query.tr[0].toStatus.id", round_update: {inc: 1}, approvals: 0, enteredAt_expr: "request.time",
    assigneeUid_expr: "%s", assigneeEmail_expr: "%s"})
  wfEvent_insert(data: {orgId: $orgId, instanceId: $id, kind: "approve", fromName_expr: "response.query.st[0].name",
    toName_expr: "response.query.inst[0].approvals + 1 >= vars.need ? response.query.tr[0].toStatus.name : ''",
    detail_expr: "string(response.query.inst[0].approvals + 1) + '/' + string(vars.need) + (size(vars.note) > 0 ? ' ' + vars.note : '')",
    notify_expr: "response.query.inst[0].approvals + 1 >= vars.need && response.query.tr[0].toStatus.notify", onBehalfEmail_expr: "response.query.dl[0].fromEmail", actorEmail_expr: "auth.token.email"})
  auditEvent_insert(data: {orgId: $orgId, module: $module, action: "workflow.approve.delegated", entity: "item", entityId_expr: "string(vars.id)", summary_expr: "'on behalf of ' + response.query.dl[0].fromEmail", actorEmail_expr: "auth.token.email"})
}

mutation WfDeclineFor(%s) @auth(expr: "%s && size(vars.note) >= 3") @transaction {
  query @redact {
%s
%s
%s
    tr: wfTransitions(where: {id: {eq: $transitionId}, workflowId: {eq: $workflowId}, fromStatusId: {eq: $statusId}, orgId: {eq: $orgId}, kind: {eq: "decline"}}, limit: 1) @check(expr: "this.size() == 1", message: "This step has no Decline path. Ask an organization admin to add one.") { name %s }
  }
  wfApproval_insert(data: {orgId: $orgId, instanceId: $id, statusId: $statusId, round: $round, decision: "declined", note: $note, approverEmail_expr: "auth.token.email", personUid: $forUid, onBehalfEmail_expr: "response.query.dl[0].fromEmail"})
  wfInstance_update(first: {where: {id: {eq: $id}, orgId: {eq: $orgId}}}, data: {statusId_expr: "response.query.tr[0].toStatus.id", round_update: {inc: 1}, approvals: 0, enteredAt_expr: "request.time",
    assigneeUid_expr: "%s", assigneeEmail_expr: "%s", updatedAt_expr: "request.time"})
  wfEvent_insert(data: {orgId: $orgId, instanceId: $id, kind: "decline", fromName_expr: "response.query.st[0].name", toName_expr: "response.query.tr[0].toStatus.name", detail: $note, notify_expr: "response.query.tr[0].toStatus.notify", onBehalfEmail_expr: "response.query.dl[0].fromEmail", actorEmail_expr: "auth.token.email"})
  auditEvent_insert(data: {orgId: $orgId, module: $module, action: "workflow.decline.delegated", entity: "item", entityId_expr: "string(vars.id)", summary_expr: "'on behalf of ' + response.query.dl[0].fromEmail", actorEmail_expr: "auth.token.email"})
}
''' % (DVARS, DAUTH, DEL_ACCESS, INST_APPR, DEL_CHECKS, TO_SEL, ASSIGN_UID, ASSIGN_EMAIL,
       DVARS, DAUTH, DEL_ACCESS, INST_APPR, DEL_CHECKS, TO_SEL, ASSIGN_UID, ASSIGN_EMAIL))

open(sys.argv[1], 'w').write('\n'.join(out))
print('ok')
