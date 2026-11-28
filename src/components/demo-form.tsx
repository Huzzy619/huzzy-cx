"use client";

import { ArrowRight, Check } from "lucide-react";
import { FormEvent, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { apiUrl } from "@/lib/api";

const roles = [
  "Customer operations",
  "Contact centre leadership",
  "Technology & engineering",
  "Risk & compliance",
  "Other",
];

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Status = "idle" | "sending" | "sent" | "error";

/**
 * Contact and Book demo (ACT-52): a submission saves a lead, emails sales and sends the visitor a
 * confirmation. The page then says what happens next. Nothing is shown as sent unless it was.
 */
export function DemoForm({ source = "contact" }: { source?: "contact" | "book_demo" }) {
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");
  const [emailError, setEmailError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    if (!EMAIL.test(email)) {
      setEmailError("Enter a valid work email, like you@company.com.");
      return;
    }
    setEmailError("");
    setError("");
    setStatus("sending");
    try {
      const response = await fetch(apiUrl("/api/v1/public/leads"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: `${String(form.get("firstName") ?? "").trim()} ${String(form.get("lastName") ?? "").trim()}`.trim(),
          email,
          company: String(form.get("company") ?? "").trim(),
          role: String(form.get("role") ?? ""),
          message: String(form.get("message") ?? "").trim(),
          source,
          website: String(form.get("website") ?? ""),
        }),
      });
      if (response.status === 201) {
        setStatus("sent");
        return;
      }
      setStatus("error");
      setError(
        response.status === 429
          ? "Too many requests from this network. Try again in an hour, or email us."
          : response.status === 422
            ? "Check the fields above and try again."
            : "Your request could not be sent. Try again in a moment.",
      );
    } catch {
      setStatus("error");
      setError("Your request could not be sent. Check your connection and try again.");
    }
  }

  if (status === "sent") {
    return (
      <div role="status" data-cy="demo-form-success" className="bg-brand/10 text-foreground space-y-2 rounded-lg px-4 py-4 text-sm leading-relaxed">
        <p className="flex items-center gap-2 font-semibold">
          <Check size={16} className="text-brand-text shrink-0" /> Thanks — we&apos;ve got it.
        </p>
        <p>We&apos;ll reply within one business day.</p>
        <p className="text-muted-foreground text-xs">
          We&apos;ve sent a confirmation to your inbox. Someone from our team reads every request and replies from a real
          inbox{source === "book_demo" ? " to agree a time for your demo" : ""}.
        </p>
      </div>
    );
  }

  return (
    <form className="flex flex-col gap-5" data-cy="demo-form" onSubmit={(event) => void handleSubmit(event)} noValidate>
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="firstName" className="text-muted-foreground text-xs font-bold">
            First name
          </Label>
          <Input id="firstName" autoComplete="given-name" name="firstName" placeholder="e.g. Jamie" required className="h-11 rounded-lg text-sm" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="lastName" className="text-muted-foreground text-xs font-bold">
            Last name
          </Label>
          <Input id="lastName" autoComplete="family-name" name="lastName" placeholder="e.g. Taylor" className="h-11 rounded-lg text-sm" />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="email" className="text-muted-foreground text-xs font-bold">
          Work email
        </Label>
        <Input
          id="email"
          autoComplete="email"
          name="email"
          type="email"
          placeholder="you@company.com"
          required
          aria-invalid={emailError ? true : undefined}
          aria-describedby={emailError ? "email-error" : undefined}
          className="h-11 rounded-lg text-sm"
        />
        {emailError ? (
          <p id="email-error" data-cy="demo-form-email-error" className="text-critical text-xs">
            {emailError}
          </p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="company" className="text-muted-foreground text-xs font-bold">
          Company
        </Label>
        <Input id="company" autoComplete="organization" name="company" placeholder="Where do you work?" className="h-11 rounded-lg text-sm" />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="role" className="text-muted-foreground text-xs font-bold">
          Your role
        </Label>
        <select
          id="role"
          name="role"
          defaultValue=""
          className="border-input bg-transparent text-foreground focus-visible:border-ring focus-visible:ring-ring/50 h-11 w-full rounded-lg border px-3 text-sm shadow-xs outline-none focus-visible:ring-2"
        >
          <option value="">Choose your role</option>
          {roles.map((role) => (
            <option key={role} value={role}>
              {role}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="message" className="text-muted-foreground text-xs font-bold">
          What would you like to explore?
        </Label>
        <Textarea id="message" name="message" placeholder="A little context helps us make this conversation useful." rows={3} className="min-h-20 rounded-lg text-sm" />
      </div>

      {/* Honeypot: hidden from people and assistive tech; bots fill it in. */}
      <div aria-hidden="true" className="sr-only">
        <label htmlFor="website">Website</label>
        <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" data-cy="demo-form-honeypot" />
      </div>

      <Button type="submit" size="lg" className="w-full sm:w-auto" data-cy="demo-form-submit" disabled={status === "sending"}>
        {status === "sending" ? "Sending…" : source === "book_demo" ? "Book a demo" : "Request a conversation"} <ArrowRight size={16} />
      </Button>

      {status === "error" ? (
        <p role="alert" data-cy="demo-form-error" className="text-critical text-sm">
          {error}
        </p>
      ) : null}

      <p className="text-muted-foreground text-xs leading-relaxed">
        By submitting, you agree that Kora CX may contact you about your enquiry. Your information won&apos;t be shared with
        third parties.
      </p>
    </form>
  );
}
