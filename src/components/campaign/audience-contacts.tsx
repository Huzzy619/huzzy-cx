"use client";

import { AlertCircle, Trash2, UserPlus } from "lucide-react";
import { useState, type FormEvent } from "react";

import { ActionDialog } from "@/components/action-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ApiError, tenantApi } from "@/lib/api";

import { useAudienceColumns, type AudienceColumn } from "./audience-columns";

export type AudienceContact = {
  id: string;
  audience_id: string | null;
  phone_number: string;
  consent_ref: string;
  time_zone: string;
  status: string;
  attempt_count: number;
  attributes?: Record<string, string> | null;
};

type Values = { phone_number: string; name: string; consent_ref: string; consent_at: string; time_zone: string };
type Errors = Partial<Record<keyof Values | "consent_attested" | "form", string>>;

// Quick client checks; the API runs the importer's full rules and has the final say.
function localErrors(values: Values, columns: AudienceColumn[]): Errors {
  const errors: Errors = {};
  for (const column of columns) {
    const key = column.key as keyof Values;
    if (column.required && !values[key]?.trim()) errors[key] = `${column.label} is required.`;
  }
  if (values.phone_number.trim() && !/^\+?[\d\s().-]{7,}$/.test(values.phone_number.trim())) {
    errors.phone_number = "Enter a phone number with digits only, including the country code.";
  }
  return errors;
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="text-critical flex items-center gap-1 text-xs">
      <AlertCircle size={12} aria-hidden /> {message}
    </p>
  );
}

function AddContactDialog({
  open,
  campaignId,
  defaultTimeZone,
  onClose,
  onAdded,
}: {
  open: boolean;
  campaignId: string;
  defaultTimeZone: string;
  onClose: () => void;
  onAdded: (contact: AudienceContact) => void;
}) {
  const { columns, error: columnsError, retry } = useAudienceColumns();
  const blank: Values = { phone_number: "", name: "", consent_ref: "", consent_at: "", time_zone: defaultTimeZone };
  const [values, setValues] = useState<Values>(blank);
  const [touched, setTouched] = useState<Partial<Record<keyof Values, boolean>>>({});
  const [serverErrors, setServerErrors] = useState<Errors>({});
  const [attested, setAttested] = useState(false);
  const [busy, setBusy] = useState(false);

  const local = columns ? localErrors(values, columns) : {};
  const shown = (key: keyof Values) => serverErrors[key] ?? (touched[key] ? local[key] : undefined);
  const canSubmit = Boolean(columns) && Object.keys(local).length === 0 && attested && !busy;

  function reset() {
    setValues(blank);
    setTouched({});
    setServerErrors({});
    setAttested(false);
  }

  function change(key: keyof Values, value: string) {
    setValues((current) => ({ ...current, [key]: value }));
    setServerErrors((current) => ({ ...current, [key]: undefined, form: undefined }));
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setTouched({ phone_number: true, consent_ref: true });
    if (!canSubmit) return;
    setBusy(true);
    setServerErrors({});
    try {
      const contact = await tenantApi<AudienceContact>(`/campaigns/${campaignId}/contacts`, {
        method: "POST",
        body: JSON.stringify({ ...values, consent_attested: attested }),
      });
      onAdded(contact);
      reset();
      onClose();
    } catch (caught) {
      if (caught instanceof ApiError) {
        const body = (caught.body ?? {}) as { field?: string; detail?: string };
        const message = body.detail || caught.message;
        const field = body.field && body.field !== "consent_attested" ? (body.field as keyof Values) : "form";
        setServerErrors({ [field]: message });
      } else {
        setServerErrors({ form: "Could not add the contact. Check your connection and try again." });
      }
    } finally {
      setBusy(false);
    }
  }

  const byKey = Object.fromEntries((columns ?? []).map((column) => [column.key, column])) as Record<string, AudienceColumn | undefined>;
  const field = (key: keyof Values, type = "text") => {
    const column = byKey[key];
    if (!column) return null;
    const error = shown(key);
    return (
      <div className="space-y-1">
        <Label htmlFor={`add-${key}`}>
          {column.label}
          {column.required ? (
            <span aria-hidden className="text-critical">
              {" "}
              *
            </span>
          ) : null}
        </Label>
        <Input
          id={`add-${key}`}
          data-cy={`add-${key}`}
          type={type}
          value={values[key]}
          required={column.required}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `add-${key}-error` : `add-${key}-hint`}
          onChange={(event) => change(key, event.target.value)}
          onBlur={() => setTouched((current) => ({ ...current, [key]: true }))}
        />
        {error ? <FieldError id={`add-${key}-error`} message={error} /> : <p id={`add-${key}-hint`} className="text-muted-foreground text-2xs">{column.hint}</p>}
      </div>
    );
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          reset();
          onClose();
        }
      }}
    >
      <DialogContent className="sm:max-w-md" showCloseButton data-cy="add-contact-dialog">
        <DialogHeader className="sm:text-left">
          <DialogTitle>Add one contact</DialogTitle>
          <DialogDescription>The same checks as a CSV import: valid number, consent, time zone, and not opted out.</DialogDescription>
        </DialogHeader>
        {columnsError ? (
          <p role="alert" className="text-critical text-sm">
            {columnsError}{" "}
            <button type="button" className="underline" onClick={retry}>
              Try again
            </button>
          </p>
        ) : !columns ? (
          <p className="text-muted-foreground text-sm" aria-busy="true">
            Loading the form…
          </p>
        ) : (
          <form className="space-y-3" onSubmit={(event) => void submit(event)} noValidate>
            {field("phone_number", "tel")}
            {field("name")}
            {field("consent_ref")}
            {field("consent_at", "date")}
            {field("time_zone")}
            <label className="flex items-start gap-2 text-sm">
              <input type="checkbox" data-cy="add-attest" checked={attested} onChange={(event) => setAttested(event.target.checked)} />
              <span>I confirm this person has documented consent for this campaign’s purpose and the reference identifies that evidence.</span>
            </label>
            {serverErrors.form ? <FieldError id="add-form-error" message={serverErrors.form} /> : null}
            <DialogFooter className="sm:justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  reset();
                  onClose();
                }}
              >
                Cancel
              </Button>
              <Button type="submit" variant="brand" data-cy="add-contact-submit" disabled={!canSubmit}>
                {busy ? "Adding…" : "Add contact"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

/** Audience tab: every contact in the campaign, add one without a CSV, remove one not yet called. */
export function AudienceContacts({
  campaignId,
  contacts,
  audienceNames,
  editable,
  lockedReason,
  defaultTimeZone,
  onAdded,
  onRemoved,
}: {
  campaignId: string;
  contacts: AudienceContact[];
  audienceNames: Record<string, string>;
  editable: boolean;
  lockedReason: string;
  defaultTimeZone: string;
  onAdded: (contact: AudienceContact) => void;
  onRemoved: (contact: AudienceContact) => void;
}) {
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState<AudienceContact | null>(null);
  const [error, setError] = useState("");

  async function remove(contact: AudienceContact) {
    setError("");
    try {
      await tenantApi(`/campaigns/${campaignId}/contacts/${contact.id}`, { method: "DELETE" });
      onRemoved(contact);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not remove the contact.");
    }
  }

  return (
    <div className="space-y-3" data-cy="audience-contacts">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-muted-foreground text-sm" data-cy="contact-count">
          {contacts.length === 1 ? "1 contact" : `${contacts.length.toLocaleString()} contacts`}
        </p>
        {editable ? (
          <Button size="sm" variant="outline" data-cy="add-contact" onClick={() => setAdding(true)}>
            <UserPlus size={14} /> Add one contact
          </Button>
        ) : (
          <p className="text-muted-foreground text-xs">{lockedReason}</p>
        )}
      </div>
      {error ? (
        <p role="alert" className="text-critical text-sm">
          {error}
        </p>
      ) : null}
      {contacts.length === 0 ? (
        <p className="text-muted-foreground rounded-lg border border-dashed p-4 text-sm" data-cy="contacts-empty">
          No contacts yet. Download the template and import it, or add one contact.
        </p>
      ) : (
        <div className="max-h-96 overflow-auto rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Phone</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Time zone</TableHead>
                <TableHead>Consent reference</TableHead>
                <TableHead>Added from</TableHead>
                {editable ? <TableHead className="w-10"><span className="sr-only">Actions</span></TableHead> : null}
              </TableRow>
            </TableHeader>
            <TableBody>
              {contacts.map((contact) => {
                const called = contact.attempt_count > 0 || contact.status !== "pending";
                return (
                  <TableRow key={contact.id} data-cy="audience-contact">
                    <TableCell className="font-medium tabular-nums">{contact.phone_number}</TableCell>
                    <TableCell>{contact.attributes?.name || <span className="text-muted-foreground">Not given</span>}</TableCell>
                    <TableCell>{contact.time_zone || "Missing"}</TableCell>
                    <TableCell className="max-w-48 truncate">{contact.consent_ref}</TableCell>
                    <TableCell>{(contact.audience_id && audienceNames[contact.audience_id]) || "—"}</TableCell>
                    {editable ? (
                      <TableCell>
                        {called ? null : (
                          <Button size="icon-sm" variant="ghost" aria-label={`Remove ${contact.phone_number}`} data-cy="remove-contact" onClick={() => setRemoving(contact)}>
                            <Trash2 size={14} />
                          </Button>
                        )}
                      </TableCell>
                    ) : null}
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
      <AddContactDialog open={adding} campaignId={campaignId} defaultTimeZone={defaultTimeZone} onClose={() => setAdding(false)} onAdded={onAdded} />
      <ActionDialog
        open={Boolean(removing)}
        destructive
        title={`Remove ${removing?.phone_number ?? "this contact"}?`}
        description="They won’t be called by this campaign."
        consequence="The contact is deleted from this campaign. You can add the number again later, with its consent details."
        confirmLabel="Remove contact"
        onConfirm={() => removing && void remove(removing)}
        onClose={() => setRemoving(null)}
      />
    </div>
  );
}
