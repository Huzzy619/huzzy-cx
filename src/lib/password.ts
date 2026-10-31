export const passwordRules = [
  { id: "length", label: "At least 8 characters", test: (value: string) => value.length >= 8 },
  { id: "upper", label: "One uppercase letter", test: (value: string) => /[A-Z]/.test(value) },
  { id: "lower", label: "One lowercase letter", test: (value: string) => /[a-z]/.test(value) },
  { id: "number", label: "One number", test: (value: string) => /\d/.test(value) },
  { id: "symbol", label: "One special character", test: (value: string) => /[^A-Za-z0-9]/.test(value) },
];

export type StrengthTier = "weak" | "fair" | "good" | "strong" | "excellent";

export function passwordScore(value: string): number {
  return passwordRules.filter((rule) => rule.test(value)).length;
}

export function passwordValid(value: string): boolean {
  return passwordScore(value) === passwordRules.length;
}

export function strengthTier(score: number): StrengthTier {
  return score <= 1 ? "weak" : score === 2 ? "fair" : score === 3 ? "good" : score === 4 ? "strong" : "excellent";
}

export function strengthLabel(tier: StrengthTier): string {
  return { weak: "Weak", fair: "Fair", good: "Good", strong: "Strong", excellent: "Excellent" }[tier];
}
