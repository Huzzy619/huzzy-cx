// node --test scripts/check-tokens.test.mjs
import assert from "node:assert/strict";
import { test } from "node:test";

import { findTokenViolations, isConsoleFile } from "./check-tokens.mjs";

const bad = [
  ["raw status text", `<p className="text-red-600">x</p>`],
  ["raw tint bg with opacity", `<span className="bg-emerald-500/10 px-2">ok</span>`],
  ["dark raw variant", `<p className="dark:text-amber-300">w</p>`],
  ["raw violet", `<b className="text-violet-600">ai</b>`],
  ["raw border", `<div className="border-sky-500/30">i</div>`],
  ["arbitrary text size", `<p className="text-[11.5px]">t</p>`],
  ["arbitrary text size in cn()", `cn("text-[10px] font-semibold", active && "x")`],
];
const good = [
  ["semantic text", `<p className="text-critical">x</p>`],
  ["semantic tint", `<span className="bg-verified-bg">ok</span>`],
  ["semantic border opacity", `<div className="border-info/30">i</div>`],
  ["scale sizes", `<p className="text-2xs text-xs text-sm text-metric">t</p>`],
  ["arbitrary non-size", `<div className="w-[280px] text-[var(--x)]">t</div>`],
  ["neutral palette", `<div className="bg-muted text-muted-foreground">t</div>`],
];

for (const [name, src] of bad) test(`flags: ${name}`, () => assert.equal(findTokenViolations(src).length, 1, src));
for (const [name, src] of good) test(`allows: ${name}`, () => assert.equal(findTokenViolations(src).length, 0, src));

test("console scope excludes marketing and vendored LiveKit UI", () => {
  assert.equal(isConsoleFile("src/app/app/page.tsx"), true);
  assert.equal(isConsoleFile("src/components/desk/timeline.tsx"), true);
  assert.equal(isConsoleFile("src/components/marketing/landing-home.tsx"), false);
  assert.equal(isConsoleFile("src/components/agents-ui/agent-control-bar.tsx"), false);
  assert.equal(isConsoleFile("src/app/pricing/page.tsx"), false);
});
