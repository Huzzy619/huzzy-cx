"use client";

import { ArrowRight, Check } from "lucide-react";
import { FormEvent, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const roles = [
  "Customer operations",
  "Contact centre leadership",
  "Technology & engineering",
  "Risk & compliance",
  "Other",
];

export function DemoForm() {
  const [submitted, setSubmitted] = useState(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
  }

  return (
    <form className="flex flex-col gap-5" data-cy="demo-form" onSubmit={handleSubmit}>
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="firstName" className="text-muted-foreground text-[11.5px] font-bold">
            First name
          </Label>
          <Input
            id="firstName"
            autoComplete="given-name"
            name="firstName"
            placeholder="e.g. Jamie"
            required
            className="h-11 rounded-lg text-sm"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="lastName" className="text-muted-foreground text-[11.5px] font-bold">
            Last name
          </Label>
          <Input
            id="lastName"
            autoComplete="family-name"
            name="lastName"
            placeholder="e.g. Taylor"
            required
            className="h-11 rounded-lg text-sm"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="email" className="text-muted-foreground text-[11.5px] font-bold">
          Work email
        </Label>
        <Input
          id="email"
          autoComplete="email"
          name="email"
          type="email"
          placeholder="you@company.com"
          required
          className="h-11 rounded-lg text-sm"
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="company" className="text-muted-foreground text-[11.5px] font-bold">
          Company
        </Label>
        <Input
          id="company"
          autoComplete="organization"
          name="company"
          placeholder="Where do you work?"
          required
          className="h-11 rounded-lg text-sm"
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="role" className="text-muted-foreground text-[11.5px] font-bold">
          Your role
        </Label>
        <select
          id="role"
          name="role"
          required
          defaultValue=""
          className="border-input bg-transparent text-foreground focus-visible:border-ring focus-visible:ring-ring/50 h-11 w-full rounded-lg border px-3 text-sm shadow-xs outline-none focus-visible:ring-[3px]"
        >
          <option disabled value="">
            Choose your role
          </option>
          {roles.map((role) => (
            <option key={role} value={role}>
              {role}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="message" className="text-muted-foreground text-[11.5px] font-bold">
          What would you like to explore?
        </Label>
        <Textarea
          id="message"
          name="message"
          placeholder="A little context helps us make this conversation useful."
          rows={3}
          className="min-h-[88px] rounded-lg text-sm"
        />
      </div>

      <Button type="submit" size="lg" className="w-full sm:w-auto" data-cy="demo-form-submit">
        Request a conversation <ArrowRight size={16} />
      </Button>

      {submitted && (
        <div
          role="status"
          data-cy="demo-form-success"
          className="bg-brand/10 text-foreground flex items-start gap-2 rounded-lg px-3.5 py-3 text-xs leading-relaxed"
        >
          <Check size={15} className="text-brand mt-0.5 shrink-0" />
          Form preview complete. Nothing was sent; submissions will be connected in the next phase.
        </div>
      )}

      <p className="text-muted-foreground text-xs leading-relaxed">
        By submitting, you agree that Kora CX may contact you about your enquiry. Your information
        won&apos;t be shared with third parties.
      </p>
    </form>
  );
}
