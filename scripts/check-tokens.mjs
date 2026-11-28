#!/usr/bin/env node
// Console token guard (design: visual_tokens.md TOK-11, TOK-20).
// Fails on raw Tailwind status palettes and arbitrary text sizes in console files.
// Use semantic colours (text-verified, bg-critical-bg, border-info/30 …) and the type scale instead.
// Tests: node --test scripts/check-tokens.test.mjs
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const PALETTES = "emerald|amber|red|violet|blue|sky|green|yellow|orange|rose|purple|indigo|lime|teal|cyan|fuchsia|pink";
const UTILITIES = "text|bg|border|ring|outline|fill|stroke|from|via|to|decoration|divide|shadow|accent|caret";
const RAW_PALETTE = new RegExp(String.raw`(?<![\w-])(?:[\w-]+:)*(?:${UTILITIES})-(?:${PALETTES})-\d{2,3}(?:\/\d+)?(?![\w-])`, "g");
const ARBITRARY_SIZE = /(?<![\w-])(?:[\w-]+:)*text-\[\d+(?:\.\d+)?(?:px|rem|em)\](?![\w-])/g;

/** Console = signed-in product UI. Marketing pages and vendored LiveKit components are out of scope. */
export function isConsoleFile(path) {
  const p = path.split(sep).join("/");
  if (p.includes("src/components/marketing/") || p.includes("src/components/agents-ui/")) return false;
  if (/src\/components\/(site-header|site-footer|demo-form)\.tsx$/.test(p)) return false;
  return p.includes("src/app/app/") || p.includes("src/components/");
}

export function findTokenViolations(text) {
  const hits = [];
  for (const pattern of [RAW_PALETTE, ARBITRARY_SIZE]) {
    for (const match of text.matchAll(pattern)) {
      const line = text.slice(0, match.index).split("\n").length;
      hits.push({ line, token: match[0] });
    }
  }
  return hits;
}

function* files(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) yield* files(path);
    else if (path.endsWith(".tsx") || path.endsWith(".ts")) yield path;
  }
}

function main() {
  const root = fileURLToPath(new URL("../src", import.meta.url));
  const hits = [];
  for (const file of files(root)) {
    const rel = relative(process.cwd(), file);
    if (!isConsoleFile(rel)) continue;
    for (const hit of findTokenViolations(readFileSync(file, "utf8"))) hits.push(`${rel}:${hit.line}  ${hit.token}`);
  }
  if (hits.length) {
    console.error(`Raw palette or arbitrary text size in console (${hits.length}). Use semantic tokens / type scale:\n${hits.join("\n")}`);
    process.exit(1);
  }
  console.log("check-tokens: ok");
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main();
