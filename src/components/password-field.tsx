"use client";

import { useState } from "react";

import { PasswordInput } from "@/components/ui/password-input";
import {
  passwordRules,
  passwordScore,
  strengthLabel,
  strengthTier,
} from "@/lib/password";
import { cn } from "@/lib/utils";

export function PasswordField({
  id,
  value,
  onChange,
  placeholder = "At least 8 characters",
  autoComplete = "new-password",
  showStrength = false,
  "data-cy": dataCy,
}: {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  autoComplete?: string;
  showStrength?: boolean;
  "data-cy"?: string;
}) {
  const [touched, setTouched] = useState(false);
  const score = passwordScore(value);
  const strength = strengthTier(score);

  const strengthColor = {
    weak: "text-destructive",
    fair: "text-warn",
    good: "text-brand-text",
    strong: "text-success",
    excellent: "text-success",
  }[strength];

  const strengthBar = {
    weak: "bg-destructive",
    fair: "bg-warn",
    good: "bg-brand",
    strong: "bg-success",
    excellent: "bg-success",
  }[strength];

  return (
    <div className="space-y-2">
      <PasswordInput
        id={id}
        data-cy={dataCy}
        placeholder={placeholder}
        autoComplete={autoComplete}
        value={value}
        onChange={(event) => {
          onChange(event.target.value);
          setTouched(true);
        }}
        className="h-11 rounded-lg text-sm"
      />
      {showStrength && (touched || value.length > 0) && (
        <div className="space-y-2">
          <div className="flex gap-1" aria-hidden="true">
            {passwordRules.map((rule, index) => (
              <span
                key={rule.id}
                className={cn(
                  "h-1 flex-1 rounded-full bg-border transition-colors",
                  index < score && strengthBar,
                )}
              />
            ))}
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Password strength</span>
            <b className={cn("font-semibold", strengthColor)}>{strengthLabel(strength)}</b>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {passwordRules.map((rule) => (
              <span
                key={rule.id}
                className={cn(
                  "rounded-md border px-2 py-0.5 text-2xs font-medium",
                  rule.test(value)
                    ? "border-success/30 bg-success/10 text-success"
                    : "border-border text-muted-foreground",
                )}
              >
                {rule.label}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
