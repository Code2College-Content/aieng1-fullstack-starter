// Reads sections 6 to 8 of SPEC.md and the README's Showcase block.
import { readJson, readText } from "./lib.mjs";
import { fillCard } from "./words.mjs";

export function section(text, number) {
  if (!text) return "";
  const start = text.search(new RegExp("^## " + number + "\\.", "m"));
  if (start === -1) return "";
  const rest = text.slice(start + 3);
  const next = rest.search(/^## \d+\./m);
  return next === -1 ? text.slice(start) : text.slice(start, start + 3 + next);
}

function field(block, label) {
  const match = block.match(new RegExp("^" + label + ":[ \\t]*(.*)$", "mi"));
  return match ? match[1].trim() : "";
}

function rows(block, prefix) {
  const out = {};
  for (const line of block.split("\n")) {
    const cells = line.split("|").map((c) => c.trim());
    if (cells.length >= 5 && new RegExp("^" + prefix + "\\d$").test(cells[1])) {
      out[cells[1]] = { criterion: cells[2], check: cells[3], status: cells[4] || "" };
    }
  }
  return out;
}

const FRAMES = ["rule", "view", "status"];

export function readFeature() {
  const spec = readText("SPEC.md") || "";
  const block = section(spec, 6);
  const frameText = field(block, "Frame").toLowerCase();
  const frame = FRAMES.find((f) => frameText.includes(f)) || "";
  return {
    block,
    frame,
    sentence: field(block, "In one sentence"),
    rows: rows(block, "SF"),
    scope: field(block, "Out of scope for this feature"),
  };
}

// True when a row's Status cell says Met or Note and a few words of what you saw.
export function hasStatus(row) {
  const status = (row && row.status) || "";
  return /^(met|note)\b/i.test(status) && status.replace(/^(met|note)\W*/i, "").length >= 8;
}

const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

export function specFlag(feature) {
  if (!feature.frame || feature.sentence.length < 10) return "none";
  // One sample spec per feature: A rule (the one the checkpoints carry), A view and A status. A copy counts
  // with its words still in square brackets, and with the words of any option in their place.
  const themes = ["theme", "options/a", "options/b", "options/c"].map((dir) => readJson(dir + "/theme.json")).filter(Boolean);
  for (const file of ["sample-spec.md", "sample-spec-view.md", "sample-spec-status.md"]) {
    const sample = readText("check/hints/" + file);
    if (!sample) continue;
    const forms = [sample, ...themes.map((theme) => fillCard(sample, theme))];
    if (forms.some((form) => norm(form) === norm(feature.block))) return "sample";
  }
  return "own";
}

// A and C are the ones to pick. B is still tested, for a product that went ahead and built it.
export const EXTENSIONS = {
  a: "Change and remove",
  b: "A second table",
  c: "A numbers page",
};

export function readExtension() {
  const spec = readText("SPEC.md") || "";
  const block = section(spec, 7);
  const name = field(block, "Name");
  let key = "";
  for (const [k, v] of Object.entries(EXTENSIONS)) {
    if (name.toLowerCase().includes(v.toLowerCase()) || name.trim().toLowerCase() === k) key = k;
  }
  return { block, name, key, e1: field(block, "E1"), e2: field(block, "E2"), why: field(block, "Why this one") };
}

export function readShowcase() {
  const readme = readText("README.md") || "";
  const start = readme.search(/^## Showcase/m);
  if (start === -1) return { block: "", filled: false, blanks: ["the Showcase heading"] };
  const rest = readme.slice(start + 3);
  const next = rest.search(/^## /m);
  const block = next === -1 ? readme.slice(start) : readme.slice(start, start + 3 + next);
  const blanks = [];
  const lines = [1, 2].map((n) => (block.match(new RegExp("^" + n + "\\.[ \\t]*(.*)$", "m")) || [])[1] || "");
  if (lines.some((text) => text.length < 21 || /^<thing/.test(text))) blanks.push("the two things you caught or checked");
  if (/<(?!https?:|\/?(?:img|a|br)\b)[a-z][^<>\n]*>/i.test(block)) blanks.push("a part that's still in angle brackets");
  if (!/^\*\*[^*]{3,60}\*\*:\s*\S.{20,}/m.test(block)) blanks.push("the title and one sentence");
  if (!/^Option:\s*\S+/m.test(block)) blanks.push("the option");
  if (!/Signature feature:\s*\S+/m.test(block)) blanks.push("the signature feature");
  if (!/Extension:\s*\S+/m.test(block)) blanks.push("the extension");
  if (!/^Ship List:\s*\d of 8/m.test(block)) blanks.push("the Ship List count");
  return { block, filled: blanks.length === 0, blanks };
}
