import { defineConfig } from "cypress";
import { execFileSync } from "node:child_process";
import path from "node:path";

const API_COMPOSE_DIR = path.resolve(__dirname, "../huzzy-cx-api");
const API_CONTAINER = process.env.CYPRESS_API_CONTAINER || "huzzy-cx-api";

function djangoShell(script: string): string {
  const output = execFileSync(
    "docker",
    ["exec", API_CONTAINER, "python", "manage.py", "shell", "-c", script],
    {
      cwd: API_COMPOSE_DIR,
      encoding: "utf8",
      stdio: ["pipe", "pipe", "pipe"],
      maxBuffer: 10 * 1024 * 1024,
    },
  );
  return output.trim();
}

function lastLine(output: string): string {
  const line = output.split("\n").filter(Boolean).at(-1);
  if (!line) throw new Error(`Empty django shell output:\n${output}`);
  return line.trim();
}

function parseJson(output: string) {
  return JSON.parse(lastLine(output));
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
}: {
  organisationId: string;
  agentEmail: string;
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
queue = Queue.objects.filter(contact_centre=centre).first()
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
    channel=Interaction.Channel.VOICE,
    direction=Interaction.Direction.INBOUND,
    status=${JSON.stringify(interactionStatus)},
    from_number="+2348099990000",
    customer_ref="E2E Customer",
    is_simulation=True,
)
# A voice session gives the offer a real LiveKit room and an AI decision trace for the desk to show.
from django.utils import timezone
from apps.voice_agents.models import VoiceSession
VoiceSession.objects.create(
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
    status=InteractionAssignment.Status.OFFERED,
)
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
queue = Queue.objects.filter(contact_centre=centre).first() or Queue.objects.create(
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
};

function seedCustomerInteraction({
  organisationId,
  status = "completed",
  simulation = true,
  durationSeconds = 125,
  disposition = "resolved",
  customerName = "Ada Customer",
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
queue = Queue.objects.filter(contact_centre=centre).first() or Queue.objects.create(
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
    started_at=started,
    answered_at=started + timedelta(seconds=5),
    ended_at=(started + timedelta(seconds=${durationSeconds})) if finished else None,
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

/** A scored quality review. rubric "stub" reproduces the backend placeholder grader. */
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
stub = ${JSON.stringify(rubric)} == "stub"
row = QualityEvaluation.objects.create(
    organisation_id=${JSON.stringify(organisationId)},
    interaction=interaction,
    rubric_key=${JSON.stringify(rubric)},
    total_score=0 if stub else ${score},
    score_breakdown={"stub": 0} if stub else {"Accuracy": 14, "Empathy & tone": 12, "Greeting & ID&V": 8, "Policy compliance": 12, "Understanding need": 15},
    status="draft" if stub else "final",
)
print(json.dumps({"evaluation_id": str(row.id)}))
`;
  return parseJson(djangoShell(script));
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
        "db:seedDeskOffer"(args: { organisationId: string; agentEmail: string; interactionStatus?: string }) {
          return seedDeskOffer(args);
        },
        "db:seedApproval"(args: { organisationId: string; initiatorEmail: string }) {
          return seedApproval(args);
        },
        "db:seedCustomerInteraction"(args: SeedInteractionArgs) {
          return seedCustomerInteraction(args);
        },
        "db:seedQualityReview"(args: { organisationId: string; interactionId: string; score?: number; rubric?: string }) {
          return seedQualityReview(args);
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
