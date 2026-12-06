import { defineConfig } from "cypress";
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";

// Worktrees override it (the sibling path does not exist there); otherwise fall back to this directory.
const API_COMPOSE_DIR =
  process.env.CYPRESS_API_COMPOSE_DIR ||
  (existsSync(path.resolve(__dirname, "../huzzy-cx-api")) ? path.resolve(__dirname, "../huzzy-cx-api") : __dirname);
// An API checkout whose code should run a seed (models or signals the container doesn't have yet).
const API_WORKTREE = process.env.CYPRESS_API_WORKTREE || "";
const API_CONTAINER = process.env.CYPRESS_API_CONTAINER || "huzzy-cx-api";

// CYPRESS_API_DIR runs the shell from a local API checkout (a worktree with models the
// container's code does not have yet) instead of docker exec.
const LOCAL_API_DIR = process.env.CYPRESS_API_DIR;

function djangoShell(script: string): string {
  const [command, args] = LOCAL_API_DIR
    ? ["uv", ["run", "python", "manage.py", "shell", "-c", script]]
    : ["docker", ["exec", API_CONTAINER, "python", "manage.py", "shell", "-c", script]];
  const output = execFileSync(
    command as string,
    args as string[],
    {
      cwd: LOCAL_API_DIR || API_COMPOSE_DIR,
      env: LOCAL_API_DIR ? { ...process.env, DB_CONN_MAX_AGE: "0", VIRTUAL_ENV: "" } : process.env,
      encoding: "utf8",
      stdio: ["pipe", "pipe", "pipe"],
      maxBuffer: 10 * 1024 * 1024,
    },
  );
  return output.trim();
}

/**
 * Runs a Django shell from an API checkout on the host (S33): code that the API container does not
 * have yet (new apps, new signals) must run from the checkout that has it. CYPRESS_API_DIR points at
 * a worktree; without it the seed runs in the API container like every other seed.
 */
function hostDjangoShell(script: string): string {
  // Without a worktree override the container already runs this code (and the host .env does not
  // point at the shared database), so use the normal docker exec path.
  if (!process.env.CYPRESS_API_DIR) return djangoShell(script);
  const cwd = process.env.CYPRESS_API_DIR;
  const output = execFileSync("uv", ["run", "python", "manage.py", "shell", "-c", script], {
    cwd,
    encoding: "utf8",
    stdio: ["pipe", "pipe", "pipe"],
    maxBuffer: 10 * 1024 * 1024,
  });
  return output.trim();
}

/** Run a seed with the branch's own API code when CYPRESS_API_WORKTREE is set (signals, new models). */
function branchShell(script: string): string {
  if (!API_WORKTREE) return djangoShell(script);
  const output = execFileSync("uv", ["run", "python", "manage.py", "shell", "-c", script], {
    cwd: API_WORKTREE,
    encoding: "utf8",
    stdio: ["pipe", "pipe", "pipe"],
    maxBuffer: 10 * 1024 * 1024,
  });
  return output.trim();
}

/** One real (not sample, not simulation) conversation; its creation turns sample mode off (ACT-32). */
function seedRealInteraction({ organisationId }: { organisationId: string }) {
  const script = `
import json
from django.utils import timezone
from apps.contact_centres.models import ContactCentre
from apps.interactions.models import Interaction
from apps.activation.models import OnboardingProfile

centre = ContactCentre.objects.filter(organisation_id=${JSON.stringify(organisationId)}).first()
now = timezone.now()
row = Interaction.objects.create(
    organisation_id=${JSON.stringify(organisationId)}, contact_centre=centre, channel="voice",
    direction="inbound", status="completed", started_at=now, answered_at=now, ended_at=now,
)
profile = OnboardingProfile.objects.filter(organisation_id=${JSON.stringify(organisationId)}).first()
print(json.dumps({"id": str(row.id), "sample_mode": bool(profile and profile.sample_mode)}))
`;
  return parseJson(hostDjangoShell(script));
}

/** S20: a run on the definition's live version with one record per step (status + timestamps). */
function seedWorkflowRun({
  definitionId,
  steps,
  current,
  phase = "running",
  status = "running",
}: {
  definitionId: string;
  steps: { node_id: string; status: string; error?: string }[];
  current?: string;
  phase?: string;
  status?: string;
}) {
  const script = `
import json, uuid
from datetime import timedelta
from django.utils import timezone
from apps.workflows.models import WorkflowDefinition, WorkflowRun, WorkflowRunNode
definition = WorkflowDefinition.objects.get(pk=${JSON.stringify(definitionId)})
version = definition.versions.order_by("-version_int").first()
run = WorkflowRun.objects.create(
    organisation_id=definition.organisation_id, definition=definition, dag_version=version,
    temporal_workflow_id="e2e", status=${JSON.stringify(status)},
    snapshot={"node_id": ${JSON.stringify(current ?? null)}, "phase": ${JSON.stringify(phase)}},
    state_json={}, correlation_id=uuid.uuid4(),
)
now = timezone.now()
steps = json.loads(${JSON.stringify(JSON.stringify(steps))})
for index, step in enumerate(steps):
    WorkflowRunNode.objects.create(
        run=run, node_id=step["node_id"], status=step["status"], error=step.get("error", ""),
        started_at=now - timedelta(seconds=60 - index * 5),
        finished_at=None if step["status"] == "running" else now - timedelta(seconds=58 - index * 5),
    )
print(json.dumps({"run_id": str(run.id)}))
`;
  return parseJson(djangoShell(script));
}

/** S32: attempts on a campaign's contacts. Runs on the branch API so live frames fire. */
function seedCampaignAttempts({
  campaignId,
  contacts = 0,
  attempts,
  markRunning = false,
}: {
  campaignId: string;
  contacts?: number;
  attempts: { status: string; connected?: boolean; disposition?: string }[];
  markRunning?: boolean;
}) {
  const script = `
import json
from datetime import timedelta
from django.utils import timezone
from apps.campaigns.models import CampaignContact, DialAttempt, OutboundCampaign
from apps.interactions.models import Interaction
campaign = OutboundCampaign.objects.select_related("contact_centre").get(pk=${JSON.stringify(campaignId)})
now = timezone.now()
existing = campaign.contacts.count()
for index in range(${Number(contacts) || 0}):
    CampaignContact.objects.create(
        organisation_id=campaign.organisation_id, campaign=campaign,
        phone_number="+23481" + str((campaign.id.int + existing + index) % 10**8).zfill(8),
        consent_ref="e2e-consent", consent_at=now - timedelta(days=1), consent_purpose=campaign.purpose,
        time_zone="Africa/Lagos",
    )
if ${markRunning ? "True" : "False"}:
    campaign.status = "running"
    campaign.run_started_at = now
    campaign.save(update_fields=["status", "run_started_at", "updated_at"])
pending = list(campaign.contacts.filter(attempt_count=0).order_by("created_at"))
specs = json.loads(${JSON.stringify(JSON.stringify(attempts))})
for spec, contact in zip(specs, pending):
    interaction = None
    if spec.get("disposition") is not None or spec.get("connected"):
        interaction = Interaction.objects.create(
            organisation_id=campaign.organisation_id, contact_centre=campaign.contact_centre,
            channel=Interaction.Channel.VOICE, direction=Interaction.Direction.OUTBOUND,
            status="completed" if spec["status"] == "completed" else "in_progress",
            to_number=contact.phone_number, is_simulation=True, started_at=now,
            disposition_code=spec.get("disposition") or "",
        )
    DialAttempt.objects.create(
        organisation_id=campaign.organisation_id, campaign=campaign, campaign_contact=contact,
        interaction=interaction, status=spec["status"], attempt_number=1,
        connected_at=now if spec.get("connected") else None,
        ended_at=now if spec["status"] in ("completed", "failed", "abandoned") else None,
    )
    contact.attempt_count = 1
    contact.last_attempt_at = now
    contact.save(update_fields=["attempt_count", "last_attempt_at", "updated_at"])
print(json.dumps({"contacts": campaign.contacts.count(), "attempts": campaign.dial_attempts.count()}))
`;
  return parseJson(branchShell(script));
}

function lastLine(output: string): string {
  const line = output.split("\n").filter(Boolean).at(-1);
  if (!line) throw new Error(`Empty django shell output:\n${output}`);
  return line.trim();
}

function parseJson(output: string) {
  // Ignore trailing noise (e.g. telemetry lines); the payload is the last JSON object printed.
  const json = output.split("\n").map((line) => line.trim()).filter((line) => line.startsWith("{")).at(-1);
  return JSON.parse(json ?? lastLine(output));
}

type OtpArgs = {
  email: string;
  purpose?: "verify_email" | "reset_password" | "login" | "mfa_setup";
  code?: string;
};

function issueKnownOtp({ email, purpose = "verify_email", code = "424242" }: OtpArgs) {
  const script = `
from datetime import timedelta
from django.utils import timezone
from apps.identity.models import OneTimeCode, User
from apps.identity.services.otp import _digest
email = ${JSON.stringify(email)}
purpose = ${JSON.stringify(purpose)}
code = ${JSON.stringify(code)}
user = User.objects.filter(email__iexact=email).first()
if user is None:
    raise SystemExit(f"user_not_found:{email}")
now = timezone.now()
OneTimeCode.objects.filter(user=user, purpose=purpose, status=OneTimeCode.Status.PENDING).update(
    status=OneTimeCode.Status.SUPERSEDED, updated_at=now
)
OneTimeCode.objects.create(
    user=user,
    purpose=purpose,
    channel=OneTimeCode.Channel.EMAIL,
    code_hash=_digest(user.id, purpose, code),
    destination=email[:255],
    expires_at=now + timedelta(minutes=30),
)
print(code)
`;
  return lastLine(djangoShell(script));
}

/** Mark email verified in DB — avoids /email/verify IP throttle (30/window) during suite runs. */
function verifyEmailInDb({ email }: { email: string }) {
  const script = `
from django.utils import timezone
from apps.identity.models import OneTimeCode, User
email = ${JSON.stringify(email)}
user = User.objects.filter(email__iexact=email).first()
if user is None:
    raise SystemExit(f"user_not_found:{email}")
if user.email_verified_at is None:
    user.email_verified_at = timezone.now()
    user.save(update_fields=["email_verified_at", "updated_at"])
OneTimeCode.objects.filter(
    user=user, purpose=OneTimeCode.Purpose.VERIFY_EMAIL, status=OneTimeCode.Status.PENDING
).update(status=OneTimeCode.Status.SUPERSEDED, updated_at=timezone.now())
print("ok")
`;
  return lastLine(djangoShell(script));
}

/** Free plan is 1 seat — raise plan so invites/RBAC personas can be created. */
function setOrganisationPlan({
  organisationId,
  planCode = "kora_business_monthly",
}: {
  organisationId: string;
  planCode?: string;
}) {
  const script = `
from apps.billing.models import BillingCustomerLink
from apps.organisations.models import Organisation
org_id = ${JSON.stringify(organisationId)}
plan_code = ${JSON.stringify(planCode)}
org = Organisation.objects.get(pk=org_id)
link = BillingCustomerLink.objects.filter(organisation=org).first()
if link is None:
    link = BillingCustomerLink.objects.create(
        organisation=org,
        external_customer_id=f"cypress:org:{org_id}",
        external_subscription_id=f"cypress:org:{org_id}:default",
        plan_code=plan_code,
    )
elif link.plan_code != plan_code:
    link.plan_code = plan_code
    link.save(update_fields=["plan_code", "updated_at"])
print(link.plan_code)
`;
  return lastLine(djangoShell(script));
}

/** Clear auth throttles so UI OTP flows (register/reset) are not blocked mid-suite. */
function clearAuthThrottles() {
  const script = `
from apps.common.cache import cache
deleted = 0
delete_pattern = getattr(cache, "delete_pattern", None)
patterns = (
    "throttle:email-verify*",
    "throttle:otp-verify*",
    "throttle:otp-issue*",
    "throttle:password-forgot*",
    "cooldown:*",
)
if callable(delete_pattern):
    for pattern in patterns:
        try:
            deleted += int(delete_pattern(pattern) or 0)
        except Exception:
            pass
else:
    cache.clear()
    deleted = -1
print(deleted)
`;
  return lastLine(djangoShell(script));
}

function enrollTotp({ email }: { email: string }) {
  const script = `
import json, pyotp
from django.utils import timezone
from apps.identity.crypto import encrypt_secret
from apps.identity.models import MfaFactor, User
email = ${JSON.stringify(email)}
user = User.objects.filter(email__iexact=email).first()
if user is None:
    raise SystemExit(f"user_not_found:{email}")
secret = pyotp.random_base32()
MfaFactor.objects.filter(user=user, kind=MfaFactor.Kind.TOTP).delete()
MfaFactor.objects.create(
    user=user,
    kind=MfaFactor.Kind.TOTP,
    is_default=True,
    confirmed_at=timezone.now(),
    secret_encrypted=encrypt_secret(secret),
)
user.mfa_enabled = True
user.save(update_fields=["mfa_enabled"])
print(json.dumps({"secret": secret}))
`;
  return parseJson(djangoShell(script)) as { secret: string };
}

function totpCode({ secret, stepOffset = 0 }: { secret: string; stepOffset?: number }) {
  const script = `
import json, pyotp
from datetime import timedelta
from django.utils import timezone
secret = ${JSON.stringify(secret)}
step_offset = ${Number(stepOffset) || 0}
when = timezone.now() + timedelta(seconds=30 * step_offset)
print(json.dumps({"code": pyotp.TOTP(secret).at(when)}))
`;
  return parseJson(djangoShell(script)) as { code: string };
}

function seedDeskOffer({
  organisationId,
  agentEmail,
  interactionStatus = "in_progress",
  assignmentStatus = "offered",
  ageSeconds = 0,
  simulation = true,
  channel = "voice",
  windowExpired = false,
}: {
  /** voice (default) or whatsapp: a WhatsApp thread with a 24h window and one approved template (S21). */
  channel?: string;
  /** WhatsApp only: the customer-service window has already closed. */
  windowExpired?: boolean;
  organisationId: string;
  agentEmail: string;
  /** offered (default) | accepted | ended — ended/accepted count as "handled by this agent". */
  assignmentStatus?: string;
  /** Pretend the offer was made this many seconds ago (to test expiry). */
  ageSeconds?: number;
  /** Simulation conversation (default) or a real one that counts in analytics. */
  simulation?: boolean;
  /** in_progress = a live human call (wrap-up allowed); active = still with the AI (wrap-up refused). */
  interactionStatus?: string;
}) {
  const script = `
import json
from apps.contact_centres.models import ContactCentre, Queue
from apps.customers.models import Customer, CustomerIdentifier
from apps.identity.models import OrganisationMembership, User
from apps.interactions.models import Interaction, InteractionAssignment
from apps.organisations.models import Organisation
from apps.workforce.models import AgentProfile

org = Organisation.objects.get(pk=${JSON.stringify(organisationId)})
user = User.objects.get(email__iexact=${JSON.stringify(agentEmail)})
membership = OrganisationMembership.objects.filter(
    organisation=org, user=user, status=OrganisationMembership.Status.ACTIVE
).first()
if membership is None:
    raise SystemExit("agent_membership_missing")
profile, _ = AgentProfile.objects.get_or_create(
    membership=membership,
    defaults={"organisation": org, "status": AgentProfile.Status.ACTIVE},
)
centre = ContactCentre.objects.filter(organisation=org).first()
if centre is None:
    centre = ContactCentre.objects.create(organisation=org, name="E2E Centre", timezone="Africa/Lagos")
queue = Queue.objects.filter(contact_centre=centre).order_by("created_at").first()
if queue is None:
    queue = Queue.objects.create(organisation=org, contact_centre=centre, name="E2E Queue")
# Reuse the customer so several offers in one org do not collide on the phone identifier.
customer, _ = Customer.objects.get_or_create(organisation=org, external_reference=f"e2e-{user.id}", defaults={"display_name": "E2E Customer"})
CustomerIdentifier.objects.get_or_create(
    organisation=org,
    customer=customer,
    identifier_type=CustomerIdentifier.Type.PHONE,
    normalized_value="+2348099990000",
)
interaction = Interaction.objects.create(
    organisation=org,
    contact_centre=centre,
    queue=queue,
    customer=customer,
    channel=${JSON.stringify(channel)},
    direction=Interaction.Direction.INBOUND,
    status=${JSON.stringify(interactionStatus)},
    from_number="+2348099990000",
    customer_ref="E2E Customer",
    is_simulation=${simulation ? "True" : "False"},
)
from django.utils import timezone
if ${JSON.stringify(channel)} == "whatsapp":
    from datetime import timedelta as _wtd
    from apps.messaging.models import ConversationSession, Message, MessageTemplate, MessagingChannel
    wa, _ = MessagingChannel.objects.get_or_create(
        organisation=org,
        contact_centre=centre,
        name="E2E WhatsApp",
        defaults={
            "channel_type": MessagingChannel.ChannelType.WHATSAPP,
            "provider_type": MessagingChannel.ProviderType.META_CLOUD,
            "status": MessagingChannel.Status.ACTIVE,
        },
    )
    MessageTemplate.objects.get_or_create(organisation=org, channel=wa, name="follow_up", defaults={"locale": "en"})
    interaction.metadata = {**(interaction.metadata or {}), "messaging_channel_id": str(wa.id)}
    interaction.save(update_fields=["metadata", "updated_at"])
    now = timezone.now()
    ConversationSession.objects.filter(channel=wa, customer_key=interaction.customer_ref).delete()
    ConversationSession.objects.create(
        organisation=org, channel=wa, interaction=interaction, customer_key=interaction.customer_ref,
        window_started_at=now - _wtd(hours=1),
        window_expires_at=now - _wtd(minutes=5) if ${windowExpired ? "True" : "False"} else now + _wtd(hours=3),
        last_customer_message_at=now - _wtd(hours=1),
    )
    Message.objects.create(
        organisation=org, interaction=interaction, channel=wa, direction=Message.Direction.INBOUND,
        body="Hi, my card was declined at the till", status=Message.Status.RECEIVED,
    )
# A voice session gives the offer a real LiveKit room and an AI decision trace for the desk to show.
from apps.voice_agents.models import VoiceSession
if ${JSON.stringify(channel)} == "voice": VoiceSession.objects.create(
    organisation=org,
    interaction=interaction,
    room_name=f"cy-room-{interaction.id}",
    started_at=timezone.now(),
    decision_trace=[
        {"event": "tool", "summary": "Looked up the account"},
        {"handoff_reason": "customer_asked_for_a_person"},
    ],
)
assignment = InteractionAssignment.objects.create(
    interaction=interaction,
    agent=profile,
    queue=queue,
    status=${JSON.stringify(assignmentStatus)},
)
if ${Number(ageSeconds) || 0}:
    from datetime import timedelta as _td
    InteractionAssignment.objects.filter(pk=assignment.pk).update(created_at=timezone.now() - _td(seconds=${Number(ageSeconds) || 0}))
# Same frame the escalation service publishes, so the desk hears about it live (S25).
from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer
layer = get_channel_layer()
if layer is not None and ${JSON.stringify(assignmentStatus)} == "offered":
    async_to_sync(layer.group_send)(f"agent.{profile.id}.workspace", {
        "type": "workspace.frame",
        "frame": "offer.created",
        "payload": {"assignment_id": str(assignment.id), "interaction_id": str(interaction.id)},
    })
print(json.dumps({
    "interaction_id": str(interaction.id),
    "assignment_id": str(assignment.id),
    "agent_profile_id": str(profile.id),
    "from_number": interaction.from_number,
}))
`;
  return parseJson(djangoShell(script));
}

function seedApproval({
  organisationId,
  initiatorEmail,
}: {
  organisationId: string;
  initiatorEmail: string;
}) {
  const script = `
import json
from decimal import Decimal
from uuid import uuid4
from apps.actions.models import ActionRequest, HighRiskActionDefinition
from apps.actions.services.policy import ensure_refund_definition, snapshot_for
from apps.contact_centres.models import ContactCentre, Queue
from apps.customers.models import Customer
from apps.identity.models import User
from apps.interactions.models import Interaction
from apps.organisations.models import Organisation

org = Organisation.objects.get(pk=${JSON.stringify(organisationId)})
user = User.objects.get(email__iexact=${JSON.stringify(initiatorEmail)})
centre = ContactCentre.objects.filter(organisation=org).first() or ContactCentre.objects.create(
    organisation=org, name="E2E Centre", timezone="Africa/Lagos"
)
queue = Queue.objects.filter(contact_centre=centre).order_by("created_at").first() or Queue.objects.create(
    organisation=org, contact_centre=centre, name="E2E Queue"
)
customer = Customer.objects.create(
    organisation=org,
    display_name="Approval Customer",
    external_reference=f"approval-{user.id}",
)
interaction = Interaction.objects.create(
    organisation=org,
    contact_centre=centre,
    queue=queue,
    customer=customer,
    channel=Interaction.Channel.VOICE,
    direction=Interaction.Direction.INBOUND,
    status=Interaction.Status.ACTIVE,
    customer_verified=True,
    from_number="+2348088880000",
    customer_ref="Approval Customer",
)
definition = ensure_refund_definition(org)
row = ActionRequest.objects.create(
    organisation=org,
    interaction=interaction,
    definition=definition,
    amount=Decimal("1000.00"),
    currency="NGN",
    initiator_user=user,
    correlation_id=uuid4(),
    payload={"reason": "E2E"},
    # Same as the real submit service: carries the roles that must approve (supervisor for amounts <= 10,000).
    status=ActionRequest.Status.PENDING_APPROVAL,
    policy_snapshot=snapshot_for(definition, Decimal("1000.00")),
)
print(json.dumps({"action_id": str(row.id), "interaction_id": str(interaction.id)}))
`;
  return parseJson(djangoShell(script));
}

type SeedInteractionArgs = {
  organisationId: string;
  /** completed | in_progress | abandoned */
  status?: string;
  simulation?: boolean;
  durationSeconds?: number;
  disposition?: string;
  customerName?: string;
  /** Create this many identical interactions in one call (for partial-data tests). */
  count?: number;
  /** Leave started_at/answered_at/ended_at empty (a queued or ringing conversation). */
  notStarted?: boolean;
};

function seedCustomerInteraction({
  organisationId,
  status = "completed",
  simulation = true,
  durationSeconds = 125,
  disposition = "resolved",
  customerName = "Ada Customer",
  count = 1,
  notStarted = false,
}: SeedInteractionArgs) {
  const script = `
import json
from datetime import timedelta
from django.utils import timezone
from apps.contact_centres.models import ContactCentre, Queue
from apps.customers.models import Customer, CustomerIdentifier
from apps.interactions.models import Interaction
from apps.organisations.models import Organisation

org = Organisation.objects.get(pk=${JSON.stringify(organisationId)})
centre = ContactCentre.objects.filter(organisation=org).first() or ContactCentre.objects.create(
    organisation=org, name="E2E Centre", timezone="Africa/Lagos"
)
queue = Queue.objects.filter(contact_centre=centre).order_by("created_at").first() or Queue.objects.create(
    organisation=org, contact_centre=centre, name="E2E Queue"
)
customer, _ = Customer.objects.get_or_create(
    organisation=org,
    external_reference="e2e-customer-" + ${JSON.stringify(customerName)}.lower().replace(" ", "-"),
    defaults={"display_name": ${JSON.stringify(customerName)}},
)
import zlib
# A distinct phone per customer: identifiers are unique per organisation.
phone = "+23480" + str(zlib.crc32(${JSON.stringify(customerName)}.encode()) % 10**8).zfill(8)
CustomerIdentifier.objects.get_or_create(
    organisation=org,
    customer=customer,
    identifier_type=CustomerIdentifier.Type.PHONE,
    normalized_value=phone,
)
status = ${JSON.stringify(status)}
started = timezone.now() - timedelta(seconds=${durationSeconds} + 60)
finished = status in ("completed", "abandoned")
for _ in range(${Math.max(1, Number(count) || 1)}):
  interaction = Interaction.objects.create(
      organisation=org,
      contact_centre=centre,
      queue=queue,
      customer=customer,
      channel=Interaction.Channel.VOICE,
      direction=Interaction.Direction.INBOUND,
      status=status,
      from_number=phone,
      customer_ref=${JSON.stringify(customerName)},
      is_simulation=${simulation ? "True" : "False"},
      started_at=${notStarted ? "None" : "started"},
      answered_at=${notStarted ? "None" : "started + timedelta(seconds=5)"},
      ended_at=${notStarted ? "None" : `(started + timedelta(seconds=${durationSeconds})) if finished else None`},
      disposition_code=${JSON.stringify(disposition)} if finished else "",
  )
print(json.dumps({
    "customer_id": str(customer.id),
    "interaction_id": str(interaction.id),
    "customer_name": customer.display_name,
}))
`;
  return parseJson(djangoShell(script));
}

/** A scored quality review, as a reviewer would record it. */
function seedQualityReview({
  organisationId,
  interactionId,
  score = 61,
  rubric = "service-v1",
}: {
  organisationId: string;
  interactionId: string;
  score?: number;
  rubric?: string;
}) {
  const script = `
import json
from apps.interactions.models import Interaction, QualityEvaluation
interaction = Interaction.objects.get(pk=${JSON.stringify(interactionId)}, organisation_id=${JSON.stringify(organisationId)})
row = QualityEvaluation.objects.create(
    organisation_id=${JSON.stringify(organisationId)},
    interaction=interaction,
    rubric_key=${JSON.stringify(rubric)},
    total_score=${score},
    score_breakdown={"Accuracy": 14, "Empathy & tone": 12, "Greeting & ID&V": 8, "Policy compliance": 12, "Understanding need": 15},
    status="final",
)
print(json.dumps({"evaluation_id": str(row.id)}))
`;
  return parseJson(djangoShell(script));
}

/**
 * A final service-v1 grade with evidence (S29). The evidence/ack columns are newer than some
 * API checkouts' models, so they are written with SQL after the ORM insert.
 */
function seedGradedReview({ organisationId, interactionId }: { organisationId: string; interactionId: string }) {
  const evidence = [
    { dimension: "Accuracy", turn: 2, start_ms: 21000, end_ms: 30000, note: "Quoted the correct card fee" },
    { dimension: "Greeting & ID&V", turn: 1, start_ms: 6000, end_ms: 21000, note: "Skipped the date-of-birth check" },
  ];
  const script = `
import json
from django.db import connection
from apps.interactions.models import Interaction, QualityEvaluation
interaction = Interaction.objects.get(pk=${JSON.stringify(interactionId)}, organisation_id=${JSON.stringify(organisationId)})
row = QualityEvaluation.objects.create(
    organisation_id=${JSON.stringify(organisationId)},
    interaction=interaction,
    rubric_key="service-v1",
    total_score=61,
    score_breakdown={"Accuracy": 14, "Empathy & tone": 12, "Greeting & ID&V": 8, "Policy compliance": 12, "Understanding need": 15},
    status="final",
)
with connection.cursor() as cursor:
    cursor.execute("UPDATE interactions_qualityevaluation SET evidence = %s::jsonb WHERE id = %s", [json.dumps(${JSON.stringify(evidence)}), str(row.id)])
print(json.dumps({"evaluation_id": str(row.id)}))
`;
  return parseJson(djangoShell(script));
}

/** Set a member's role directly (e.g. an unmapped role, to test that the console fails closed). */
function setMembershipRole({ email, role }: { email: string; role: string }) {
  const script = `
from apps.identity.models import OrganisationMembership
n = OrganisationMembership.objects.filter(user__email__iexact=${JSON.stringify(email)}).update(role=${JSON.stringify(role)})
print(n)
`;
  return lastLine(djangoShell(script));
}

/** Create `count` distinct customers named `${prefix} 1…N` (for paging tests). */
function seedCustomers({ organisationId, count, prefix }: { organisationId: string; count: number; prefix: string }) {
  const script = `
from apps.customers.models import Customer
from apps.organisations.models import Organisation
org = Organisation.objects.get(pk=${JSON.stringify(organisationId)})
prefix = ${JSON.stringify(prefix)}
Customer.objects.bulk_create([
    Customer(organisation=org, display_name=f"{prefix} {n}", external_reference=f"{prefix.lower().replace(' ', '-')}-{n}")
    for n in range(1, ${Math.max(1, Number(count) || 1)} + 1)
])
print(Customer.objects.filter(organisation=org, display_name__startswith=prefix).count())
`;
  return lastLine(djangoShell(script));
}

/** An unread in-app notification for a user (for inbox / optimistic mark-read tests). */
function seedNotification({
  organisationId,
  email,
  title,
  count = 1,
}: {
  organisationId: string;
  email: string;
  title: string;
  count?: number;
}) {
  const script = `
from datetime import timedelta
from django.utils import timezone
from apps.identity.models import User
from apps.notifications.models import NotificationInboxItem
user = User.objects.get(email__iexact=${JSON.stringify(email)})
for n in range(${Math.max(1, Number(count) || 1)}):
    row = NotificationInboxItem.objects.create(
        organisation_id=${JSON.stringify(organisationId)},
        user=user,
        title=${JSON.stringify(title)} if n == 0 else f"{${JSON.stringify(title)}} #{n + 1}",
        body="",
        payload={},
        expires_at=timezone.now() + timedelta(days=7),
    )
# The notification router publishes this frame for in-app items (S25).
from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer
layer = get_channel_layer()
if layer is not None:
    async_to_sync(layer.group_send)(f"user.{user.id}.workspace", {
        "type": "workspace.frame",
        "frame": "notification.toast",
        "payload": {"id": str(row.id), "title": row.title},
    })
print(row.id)
`;
  return lastLine(djangoShell(script));
}

/** Change a conversation's status through the ORM (post_save publishes interaction.updated). */
function updateInteraction({ interactionId, status }: { interactionId: string; status: string }) {
  const script = `
from apps.interactions.models import Interaction
row = Interaction.objects.get(pk=${JSON.stringify(interactionId)})
row.status = ${JSON.stringify(status)}
row.save(update_fields=["status", "updated_at"])
print(row.status)
`;
  return lastLine(djangoShell(script));
}

/** S30 performance: real (non-simulation) conversations handled by an agent's live version. */
function seedAgentConversations({ agentId, resolved = 2, abandoned = 1, transcript = "" }: { agentId: string; resolved?: number; abandoned?: number; transcript?: string }) {
  const script = `
import json, uuid
from datetime import timedelta
from django.utils import timezone
from apps.contact_centres.models import Queue
from apps.interactions.models import Interaction
from apps.voice_agents.models import VoiceAgent, VoiceSession
agent = VoiceAgent.objects.select_related("active_version").get(pk=${JSON.stringify(agentId)})
queue = Queue.objects.filter(contact_centre=agent.contact_centre).first() or Queue.objects.create(
    organisation_id=agent.organisation_id, contact_centre=agent.contact_centre, name="E2E Queue"
)
started = timezone.now() - timedelta(hours=2)
ids = []
for status, n in (("completed", ${Number(resolved)}), ("abandoned", ${Number(abandoned)})):
    for _ in range(n):
        row = Interaction.objects.create(
            organisation_id=agent.organisation_id, contact_centre=agent.contact_centre, queue=queue,
            channel=Interaction.Channel.VOICE, direction=Interaction.Direction.INBOUND, status=status,
            is_simulation=False, started_at=started, answered_at=started, ended_at=started + timedelta(seconds=90),
        )
        VoiceSession.objects.create(
            organisation_id=agent.organisation_id, interaction=row, voice_agent_version=agent.active_version,
            status="ended", room_name="e2e-" + uuid.uuid4().hex,
        )
        if ${JSON.stringify(transcript)}:
            from apps.interactions.models import InteractionEvent
            InteractionEvent.objects.create(
                organisation_id=agent.organisation_id, interaction=row, event_type="transcript.line",
                source_event_id="e2e-" + uuid.uuid4().hex, occurred_at=started,
                payload={"speaker": "customer", "text": ${JSON.stringify(transcript)}},
            )
        ids.append(str(row.id))
print(json.dumps(ids))
`;
  return parseJson(djangoShell(script));
}

/** S31 allowance: this month's included text runs used, and the credit balance. */
function setSuiteUsage({ organisationId, textRuns, credits }: { organisationId: string; textRuns: number; credits?: number }) {
  const script = `
from apps.billing.models import OrgCreditWallet
from apps.voice_agents.models import WorkspaceUsageCounter
from apps.voice_agents.services.suites import current_month
WorkspaceUsageCounter.objects.update_or_create(
    organisation_id=${JSON.stringify(organisationId)}, month=current_month(), defaults={"text_runs": ${Number(textRuns)}}
)
credits = ${credits === undefined ? "None" : Number(credits)}
if credits is not None:
    wallet, _ = OrgCreditWallet.objects.get_or_create(organisation_id=${JSON.stringify(organisationId)})
    wallet.balance = credits
    wallet.save(update_fields=["balance", "updated_at"])
print("ok")
`;
  return lastLine(djangoShell(script));
}

export default defineConfig({
  e2e: {
    baseUrl: "http://localhost:3000",
    defaultBrowser: "chrome",
    specPattern: "cypress/e2e/**/*.cy.ts",
    supportFile: "cypress/support/e2e.ts",
    video: false,
    screenshotOnRunFailure: true,
    chromeWebSecurity: false,
    defaultCommandTimeout: 20000,
    requestTimeout: 30000,
    // Cypress 16+: public config → expose / Cypress.expose(); secrets → env / cy.env()
    expose: {
      apiBaseUrl: "http://localhost:8000",
    },
    env: {
      defaultPassword: "Cypress1!Test",
    },
    setupNodeEvents(on, config) {
      on("task", {
        "db:seedAgentConversations"(args: { agentId: string; resolved?: number; abandoned?: number; transcript?: string }) {
          return seedAgentConversations(args);
        },
        "db:setSuiteUsage"(args: { organisationId: string; textRuns: number; credits?: number }) {
          return setSuiteUsage(args);
        },
        "db:latestOtp"(args: OtpArgs) {
          return issueKnownOtp(args);
        },
        "db:verifyEmail"(args: { email: string }) {
          return verifyEmailInDb(args);
        },
        "db:clearAuthThrottles"() {
          return clearAuthThrottles();
        },
        "db:setOrganisationPlan"(args: { organisationId: string; planCode?: string }) {
          return setOrganisationPlan(args);
        },
        "db:enrollTotp"(args: { email: string }) {
          return enrollTotp(args);
        },
        "db:totpCode"(args: { secret: string; stepOffset?: number }) {
          return totpCode(args);
        },
        "db:seedDeskOffer"(args: { organisationId: string; agentEmail: string; interactionStatus?: string; assignmentStatus?: string; ageSeconds?: number; simulation?: boolean; channel?: string; windowExpired?: boolean }) {
          return seedDeskOffer(args);
        },
        "db:seedApproval"(args: { organisationId: string; initiatorEmail: string }) {
          return seedApproval(args);
        },
        "db:seedRealInteraction"(args: { organisationId: string }) {
          return seedRealInteraction(args);
        },
        "db:seedCustomerInteraction"(args: SeedInteractionArgs) {
          return seedCustomerInteraction(args);
        },
        "db:seedQualityReview"(args: { organisationId: string; interactionId: string; score?: number; rubric?: string }) {
          return seedQualityReview(args);
        },
        "db:seedGradedReview"(args: { organisationId: string; interactionId: string }) {
          return seedGradedReview(args);
        },
        "db:seedNotification"(args: { organisationId: string; email: string; title: string; count?: number }) {
          return seedNotification(args);
        },
        "db:updateInteraction"(args: { interactionId: string; status: string }) {
          return updateInteraction(args);
        },
        "db:seedQueue"(args: { organisationId: string; name: string }) {
          return lastLine(
            djangoShell(`from apps.contact_centres.models import ContactCentre, Queue
centre = ContactCentre.objects.filter(organisation_id=${JSON.stringify(args.organisationId)}).first()
row, _ = Queue.objects.get_or_create(organisation_id=${JSON.stringify(args.organisationId)}, contact_centre=centre, name=${JSON.stringify(args.name)})
print(row.id)`),
          );
        },
        /** M08: the server tells the desk a ringing voice offer stopped (answered on a phone, declined…). */
        "db:sendRingCancelled"(args: { organisationId: string; assignmentId: string; answeredOn: string | null }) {
          const script = `
from asgiref.sync import async_to_sync
from apps.interactions.models import InteractionAssignment
from apps.routing.screen_pop import publish_workspace_frame
assignment = InteractionAssignment.objects.get(pk=${JSON.stringify(args.assignmentId)})
async_to_sync(publish_workspace_frame)(
    organisation_id=${JSON.stringify(args.organisationId)},
    agent_id=assignment.agent_id,
    frame="call.ring_cancelled",
    payload={
        "assignment_id": str(assignment.pk),
        "interaction_id": str(assignment.interaction_id),
        "reason": "accepted",
        "answered_on": ${args.answeredOn ? JSON.stringify(args.answeredOn) : "None"},
    },
)
print("ok")
`;
          return lastLine(djangoShell(script));
        },
        "db:expireStaleOffers"() {
          return lastLine(
            djangoShell("from asgiref.sync import async_to_sync\nfrom apps.routing.services.desk import expire_stale_offers\nprint(async_to_sync(expire_stale_offers)())"),
          );
        },
        "db:seedCustomers"(args: { organisationId: string; count: number; prefix: string }) {
          return seedCustomers(args);
        },
        "db:setMembershipRole"(args: { email: string; role: string }) {
          return setMembershipRole(args);
        },
        "db:seedWorkflowRun"(args: Parameters<typeof seedWorkflowRun>[0]) {
          return seedWorkflowRun(args);
        },
        "db:seedCampaignAttempts"(args: Parameters<typeof seedCampaignAttempts>[0]) {
          return seedCampaignAttempts(args);
        },
        log(message: string) {
          console.log(message);
          return null;
        },
      });
      // Let the desk join a LiveKit room: fake mic, auto-accept the permission prompt.
      on("before:browser:launch", (browser, launchOptions) => {
        if (browser.family === "chromium" && browser.name !== "electron") {
          launchOptions.args.push("--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream");
        }
        return launchOptions;
      });
      return config;
    },
  },
});
