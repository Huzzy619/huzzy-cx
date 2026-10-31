"use client";

import { ArrowRightLeft, Check, Pause, Play, RotateCcw, Send, ShieldCheck, XCircle } from "lucide-react";
import { useState } from "react";
import { ActionDialog, Toast } from "@/components/action-dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function RecordControls({ section, title }: { section: string; title: string }) {
  const [action, setAction] = useState<"pause" | "resume" | "publish" | "approve" | "reject" | "rollback" | "transfer" | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [campaignState, setCampaignState] = useState("Active");
  const [versionState, setVersionState] = useState("Draft · v1.9");
  const [requestState, setRequestState] = useState("Pending decision");
  const [toast, setToast] = useState("");

  function confirm() {
    switch (action) {
      case "pause":
        setCampaignState("Paused");
        setToast(`${title} is paused in this preview.`);
        break;
      case "resume":
        setCampaignState("Active");
        setToast(`${title} is active in this preview.`);
        break;
      case "publish":
        setVersionState("Published · v1.9");
        setToast(`${title} publish was confirmed in this preview.`);
        break;
      case "approve":
        setRequestState("Approved · preview");
        setToast(`Decision preview recorded for ${title}.`);
        break;
      case "reject":
        setRequestState("Rejected · preview");
        setToast(`Rejection preview recorded for ${title}.`);
        setRejectionReason("");
        break;
      case "rollback":
        setVersionState("Rolled back · v1.8");
        setToast(`${title} rollback was confirmed in this preview.`);
        break;
      case "transfer":
        setToast(`Transfer of ${title} prepared in this preview.`);
        break;
    }
  }

  if (section === "campaigns") {
    const paused = campaignState === "Paused";
    return (
      <>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <span>
            <b className="block text-sm font-medium">Campaign state</b>
            <small className="text-muted-foreground">{campaignState} · browser preview</small>
          </span>
          <Button variant="outline" size="sm" onClick={() => setAction(paused ? "resume" : "pause")}>
            {paused ? <Play size={13} /> : <Pause size={13} />}
            {paused ? "Resume campaign" : "Pause campaign"}
          </Button>
        </div>
        <ActionDialog
          open={action === "pause" || action === "resume"}
          title={`${paused ? "Resume" : "Pause"} ${title}?`}
          description={paused ? "This preview will mark the campaign active." : "This preview will mark the campaign paused."}
          consequence={paused ? "Scheduled campaign activity would resume. Suppression and contact-window policies must still be enforced by the backend." : "No new outreach would be started while paused. In-progress contacts and callback rules require backend confirmation."}
          confirmLabel={paused ? "Resume campaign" : "Pause campaign"}
          onConfirm={confirm}
          onClose={() => setAction(null)}
          destructive={!paused}
        />
        {toast && <Toast message={toast} onDismiss={() => setToast("")} />}
      </>
    );
  }

  if (section === "voice-agents") {
    return (
      <>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <span>
            <b className="block text-sm font-medium">Draft version</b>
            <small className="text-muted-foreground">{versionState} · only affects new sessions when published</small>
          </span>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => setAction("rollback")}>
              <RotateCcw size={13} /> Roll back
            </Button>
            <Button variant="brand" size="sm" onClick={() => setAction("publish")}>
              <Send size={13} /> Publish draft
            </Button>
          </div>
        </div>
        <ActionDialog
          open={action === "publish"}
          title={`Publish ${title} v1.9?`}
          description="This preview would publish the reviewed voice-agent version."
          consequence="The new version would apply only to newly initiated sessions. Current sessions would remain on their existing version. Approval, evaluation, and backend permission checks have not run here."
          confirmLabel="Confirm publish"
          onConfirm={confirm}
          onClose={() => setAction(null)}
        />
        <ActionDialog
          open={action === "rollback"}
          title={`Roll back ${title}?`}
          description="This preview would restore the previous published version."
          consequence="New sessions would use v1.8. Existing sessions would not change. Review the version history and audit record before any production rollback."
          confirmLabel="Confirm rollback"
          onConfirm={confirm}
          onClose={() => setAction(null)}
          destructive
        />
        {toast && <Toast message={toast} onDismiss={() => setToast("")} />}
      </>
    );
  }

  if (section === "financial-actions") {
    return (
      <>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <span>
            <b className="block text-sm font-medium">Decision state</b>
            <small className="text-muted-foreground">{requestState} · decision is not executed in preview</small>
          </span>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" className="text-destructive" onClick={() => setAction("reject")}>
              <XCircle size={13} /> Reject
            </Button>
            <Button variant="brand" size="sm" onClick={() => setAction("approve")}>
              <Check size={13} /> Approve
            </Button>
          </div>
        </div>
        <ActionDialog
          open={action === "approve"}
          title={`Approve ${title}?`}
          description="Review the evidence and policy context before making an approval decision."
          consequence="Approval authorises the requested arrangement only if all server-side policies, identity checks, limits, and separation-of-duties rules pass. External execution and reconciliation remain separate steps."
          confirmLabel="Confirm approval"
          onConfirm={confirm}
          onClose={() => setAction(null)}
        >
          <div className="space-y-2 rounded-lg border border-border px-3 py-2.5 text-sm">
            <span className="flex items-center gap-2"><Check size={13} className="text-emerald-600" /> Identity verification reviewed</span>
            <span className="flex items-center gap-2"><Check size={13} className="text-emerald-600" /> Policy version Rev 4.2 reviewed</span>
            <span className="text-muted-foreground flex items-center gap-2"><ShieldCheck size={13} /> Separation of duties must be enforced by backend</span>
          </div>
        </ActionDialog>
        <ActionDialog
          open={action === "reject"}
          title={`Reject ${title}?`}
          description="A rejection requires a clear reason in the audit history."
          consequence="The request would return to the originating team for follow-up. No financial action or account change would be executed."
          confirmLabel="Confirm rejection"
          onConfirm={confirm}
          onClose={() => {
            setAction(null);
            setRejectionReason("");
          }}
          destructive
          confirmDisabled={!rejectionReason.trim()}
        >
          <div className="space-y-2">
            <Label htmlFor="decision-reason" className="flex items-center gap-2">
              Reason for rejection <span className="text-destructive text-xs">Required</span>
            </Label>
            <Textarea
              id="decision-reason"
              rows={3}
              value={rejectionReason}
              onChange={(event) => setRejectionReason(event.target.value)}
              placeholder="Explain what needs to be reviewed or corrected."
            />
          </div>
        </ActionDialog>
        {toast && <Toast message={toast} onDismiss={() => setToast("")} />}
      </>
    );
  }

  if (section === "queues") {
    return (
      <>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <span>
            <b className="block text-sm font-medium">Overflow support</b>
            <small className="text-muted-foreground">Current route: Payment support</small>
          </span>
          <Button variant="outline" size="sm" onClick={() => setAction("transfer")}>
            <ArrowRightLeft size={13} /> Review overflow route
          </Button>
        </div>
        <ActionDialog
          open={action === "transfer"}
          title="Review Payment support overflow?"
          description="This preview prepares a change to the queue overflow route."
          consequence="Overflow routing can change who receives customer interactions. Confirm the target queue and operational impact in a production system before saving."
          confirmLabel="Confirm route preview"
          onConfirm={confirm}
          onClose={() => setAction(null)}
        />
        {toast && <Toast message={toast} onDismiss={() => setToast("")} />}
      </>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-3 border-t border-border pt-4">
      <span>
        <b className="inline-flex items-center gap-1.5 text-sm font-medium">
          <ShieldCheck size={14} /> UI preview
        </b>
        <small className="text-muted-foreground block">Live actions and persistence are not connected.</small>
      </span>
    </div>
  );
}
