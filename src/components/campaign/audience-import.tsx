"use client";

import { Download, FileUp } from "lucide-react";
import { useState, type ChangeEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ApiError, apiUrl, getAccessToken, tenantApi, tenantPath } from "@/lib/api";
import { cn } from "@/lib/utils";

export type AudienceImportRecord = {
  id: string;
  file_name: string;
  status: string;
  total_rows: number;
  valid_rows: number;
  invalid_rows: number;
  duplicate_rows: number;
  missing_consent_rows: number;
  suppressed_rows: number;
  has_error_file: boolean;
  report: {
    rows: { line: number; phone: string; reason: string; label: string }[];
    consent_at_source: "column" | "attestation_time";
  };
};

type Field = "phone_number" | "name" | "consent_ref" | "consent_at" | "time_zone";

const FIELDS: { key: Field; label: string; required?: boolean; hint: string }[] = [
  { key: "phone_number", label: "Phone number", required: true, hint: "With country code, e.g. +2348012345678" },
  { key: "consent_ref", label: "Consent reference", required: true, hint: "Where the consent evidence lives" },
  { key: "name", label: "Name", hint: "Optional" },
  { key: "time_zone", label: "Time zone", hint: "IANA name, e.g. Africa/Lagos. Unmapped uses the default below" },
  { key: "consent_at", label: "Consent date", hint: "Unmapped uses the time you attest" },
];

const NONE = "__none__";

const GUESS: Record<Field, RegExp> = {
  phone_number: /phone|msisdn|mobile|number/i,
  name: /name/i,
  consent_ref: /consent.?(ref|id|reference)?$|consent_ref/i,
  consent_at: /consent.?(at|date|time)/i,
  time_zone: /time.?zone|^tz$/i,
};

function headersOf(text: string): string[] {
  const first = text.replace(/^﻿/, "").split(/\r?\n/)[0] ?? "";
  const out: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < first.length; i += 1) {
    const ch = first[i];
    if (quoted) {
      if (ch === '"' && first[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") {
      out.push(cell.trim());
      cell = "";
    } else cell += ch;
  }
  out.push(cell.trim());
  return out.filter(Boolean);
}

function guessMapping(headers: string[]): Record<Field, string> {
  const used = new Set<string>();
  const mapping = {} as Record<Field, string>;
  // Most specific first so "consent_at" isn't taken by the consent reference.
  for (const key of ["consent_at", "time_zone", "phone_number", "consent_ref", "name"] as Field[]) {
    const hit = headers.find((header) => !used.has(header) && GUESS[key].test(header));
    mapping[key] = hit ?? "";
    if (hit) used.add(hit);
  }
  return mapping;
}

/** STUDIO-61 Audience: upload → map columns → validation report → import valid rows (+ error file). */
export function AudienceImport({ campaignId, defaultTimeZone, onImported }: { campaignId: string; defaultTimeZone: string; onImported: (message: string) => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [headers, setHeaders] = useState<string[]>([]);
  const [mapping, setMapping] = useState<Record<Field, string>>({ phone_number: "", name: "", consent_ref: "", consent_at: "", time_zone: "" });
  const [custom, setCustom] = useState<string[]>([]);
  const [zone, setZone] = useState(defaultTimeZone || "Africa/Lagos");
  const [report, setReport] = useState<AudienceImportRecord | null>(null);
  const [name, setName] = useState("");
  const [attested, setAttested] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function choose(event: ChangeEvent<HTMLInputElement>) {
    const picked = event.target.files?.[0] ?? null;
    setReport(null);
    setError("");
    setFile(picked);
    if (!picked) return;
    const found = headersOf(await picked.slice(0, 64 * 1024).text());
    if (!found.length) {
      setError("The file needs a header row.");
      return;
    }
    setHeaders(found);
    const guessed = guessMapping(found);
    setMapping(guessed);
    setCustom(found.filter((header) => !Object.values(guessed).includes(header)));
    setName(picked.name.replace(/\.csv$/i, ""));
  }

  async function validate() {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("mapping", JSON.stringify({ ...mapping, custom }));
      form.append("default_time_zone", zone);
      setReport(await tenantApi<AudienceImportRecord>(`/campaigns/${campaignId}/audience/imports`, { method: "POST", body: form }));
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not check the file.");
    } finally {
      setBusy(false);
    }
  }

  async function commit() {
    if (!report) return;
    setBusy(true);
    setError("");
    try {
      const done = await tenantApi<AudienceImportRecord>(`/campaigns/${campaignId}/audience/imports/${report.id}/commit`, {
        method: "POST",
        body: JSON.stringify({ name: name.trim(), consent_attested: true }),
      });
      setReport(done);
      setAttested(false);
      onImported(`${done.valid_rows} contact(s) imported from ${done.file_name}.`);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not import the contacts.");
    } finally {
      setBusy(false);
    }
  }

  async function downloadErrors() {
    if (!report) return;
    try {
      const response = await fetch(apiUrl(tenantPath(`/campaigns/${campaignId}/audience/imports/${report.id}/errors.csv`)), {
        headers: { Authorization: `Bearer ${getAccessToken() ?? ""}` },
      });
      if (!response.ok) throw new Error();
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = `${report.file_name.replace(/\.csv$/i, "") || "audience"}-errors.csv`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setError("Could not download the error file.");
    }
  }

  const counts = report
    ? [
        { key: "valid", label: "Valid", value: report.valid_rows, tone: "text-verified" },
        { key: "invalid", label: "Invalid phone or time zone", value: report.invalid_rows, tone: "text-critical" },
        { key: "duplicate", label: "Duplicates", value: report.duplicate_rows, tone: "text-degraded" },
        { key: "consent", label: "Missing consent", value: report.missing_consent_rows, tone: "text-critical" },
        { key: "suppressed", label: "Opted out / suppressed", value: report.suppressed_rows, tone: "text-degraded" },
      ]
    : [];

  return (
    <div className="space-y-4" data-cy="audience-import">
      <div className="space-y-1.5">
        <Label htmlFor="audience-csv">Contact CSV</Label>
        <Input id="audience-csv" type="file" accept=".csv,text/csv" onChange={(event) => void choose(event)} data-cy="audience-file" />
        <p className="text-muted-foreground text-xs">Any column names. You map them next. Up to 5 MB.</p>
      </div>

      {headers.length && !report ? (
        <div className="space-y-3 rounded-xl border p-3" data-cy="column-mapping">
          <p className="text-sm font-medium">Map your columns</p>
          <div className="grid gap-3 md:grid-cols-2">
            {FIELDS.map((field) => (
              <div key={field.key} className="space-y-1">
                <Label htmlFor={`map-${field.key}`}>
                  {field.label}
                  {field.required ? " *" : ""}
                </Label>
                <Select
                  value={mapping[field.key] || NONE}
                  onValueChange={(value) => {
                    const next = value === NONE ? "" : value;
                    setMapping((current) => ({ ...current, [field.key]: next }));
                    setCustom((current) => current.filter((header) => header !== next));
                  }}
                >
                  <SelectTrigger id={`map-${field.key}`} className="w-full" data-cy={`map-${field.key}`}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE}>Not in this file</SelectItem>
                    {headers.map((header) => (
                      <SelectItem key={header} value={header}>
                        {header}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-muted-foreground text-2xs">{field.hint}</p>
              </div>
            ))}
            {!mapping.time_zone ? (
              <div className="space-y-1">
                <Label htmlFor="default-zone">Default time zone</Label>
                <Input id="default-zone" value={zone} onChange={(event) => setZone(event.target.value)} />
              </div>
            ) : null}
          </div>
          {headers.some((header) => !Object.values(mapping).includes(header)) ? (
            <div className="space-y-1">
              <p className="text-xs font-medium">Keep other columns as custom fields</p>
              <div className="flex flex-wrap gap-3">
                {headers
                  .filter((header) => !Object.values(mapping).includes(header))
                  .map((header) => (
                    <label key={header} className="flex items-center gap-1.5 text-xs">
                      <input
                        type="checkbox"
                        checked={custom.includes(header)}
                        onChange={(event) => setCustom((current) => (event.target.checked ? [...current, header] : current.filter((item) => item !== header)))}
                      />
                      {header}
                    </label>
                  ))}
              </div>
            </div>
          ) : null}
          <Button data-cy="validate-import" disabled={busy || !mapping.phone_number || !mapping.consent_ref} onClick={() => void validate()}>
            <FileUp size={14} /> {busy ? "Checking…" : "Check the file"}
          </Button>
        </div>
      ) : null}

      {report ? (
        <div className="space-y-3 rounded-xl border p-3" data-cy="import-report">
          <p className="text-sm font-medium">
            {report.file_name}: {report.total_rows} row(s) checked
          </p>
          <dl className="grid gap-2 sm:grid-cols-5">
            {counts.map((item) => (
              <div key={item.key} className="bg-muted/40 rounded-lg p-2" data-cy={`report-${item.key}`}>
                <dt className="text-muted-foreground text-2xs">{item.label}</dt>
                <dd className={cn("text-lg font-semibold tabular-nums", item.value ? item.tone : "")}>{item.value}</dd>
              </div>
            ))}
          </dl>
          {report.report.rows.length ? (
            <ul className="max-h-40 space-y-0.5 overflow-auto text-xs">
              {report.report.rows.slice(0, 50).map((row) => (
                <li key={row.line}>
                  Row {row.line}: {row.phone || "(blank)"} — {row.label}
                </li>
              ))}
            </ul>
          ) : null}
          {report.report.consent_at_source === "attestation_time" ? (
            <p className="text-muted-foreground text-2xs">No consent date column: each contact’s consent date is recorded as the time you attest below.</p>
          ) : null}
          <div className="flex flex-wrap gap-2">
            {report.has_error_file ? (
              <Button variant="outline" size="sm" data-cy="download-errors" onClick={() => void downloadErrors()}>
                <Download size={13} /> Download rejected rows
              </Button>
            ) : null}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setReport(null);
                setHeaders([]);
                setFile(null);
              }}
            >
              {report.status === "imported" ? "Import another file" : "Start over"}
            </Button>
          </div>
          {report.status === "validated" ? (
            <div className="space-y-2 border-t pt-3">
              <div className="space-y-1">
                <Label htmlFor="audience-name">Audience name</Label>
                <Input id="audience-name" value={name} onChange={(event) => setName(event.target.value)} />
              </div>
              <label className="flex items-start gap-2 text-sm">
                <input type="checkbox" data-cy="attest-consent" checked={attested} onChange={(event) => setAttested(event.target.checked)} />
                <span>I confirm these records have documented consent for this campaign’s purpose and each reference identifies that evidence.</span>
              </label>
              <Button data-cy="commit-import" disabled={busy || !attested || report.valid_rows === 0} onClick={() => void commit()}>
                {busy ? "Importing…" : `Import ${report.valid_rows} valid contact(s)`}
              </Button>
            </div>
          ) : (
            <p className="text-verified text-sm" data-cy="import-done">
              Imported {report.valid_rows} contact(s).
            </p>
          )}
        </div>
      ) : null}
      {error ? (
        <p role="alert" className="text-critical text-sm">
          {error}
        </p>
      ) : null}
    </div>
  );
}
