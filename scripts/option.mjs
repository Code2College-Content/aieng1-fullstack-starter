// npm run option a (or b, or c): copies that theme pack into theme/ and keeps your own words in mine.json.
// It writes sections 1 to 5 of SPEC.md for your option and keeps sections 6 to 8, and it puts your
// option's words into the hint sheets in hints/.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { fillSpec, writeHints } from "../check/words.mjs";
import { jsonMistake } from "../server/json.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const key = (process.argv[2] || "").toLowerCase();
if (!["a", "b", "c"].includes(key)) {
  console.log("Pick an option: npm run option a, npm run option b or npm run option c.");
  process.exit(1);
}
const from = path.join(root, "options", key);
const to = path.join(root, "theme");
for (const name of ["theme.json", "items.json"]) {
  fs.copyFileSync(path.join(from, name), path.join(to, name));
}
for (const dir of ["img", "shots"]) {
  fs.rmSync(path.join(to, dir), { recursive: true, force: true });
  if (fs.existsSync(path.join(from, dir))) fs.cpSync(path.join(from, dir), path.join(to, dir), { recursive: true });
}
const theme = JSON.parse(fs.readFileSync(path.join(to, "theme.json"), "utf8"));

// Your own file. A record whose category is blank or isn't on this option's list gets one that is, and an
// empty record gets a number. Names, blurbs and categories that fit are never changed.
const mineFile = path.join(to, "mine.json");
if (!fs.existsSync(mineFile)) fs.copyFileSync(path.join(root, "check", "mine_empty.json"), mineFile);
const mineText = fs.readFileSync(mineFile, "utf8");
const mistake = jsonMistake(mineText, "theme/mine.json");
const mine = mistake ? {} : JSON.parse(mineText);
if (!mistake && Array.isArray(mine.records)) {
  const numbers = [12, 5, 8];
  mine.records.forEach((record, i) => {
    if (!theme.categories.includes(record.category)) record.category = theme.categories[i % theme.categories.length];
    if (i < numbers.length && !record.amount && !String(record.name || "").trim()) record.amount = numbers[i];
  });
  fs.writeFileSync(mineFile, writeMine(mine));
}

// One record a line, the way the file ships.
function writeMine(data) {
  const record = (r) =>
    "    { " + Object.entries(r).map(([k, v]) => JSON.stringify(k) + ": " + JSON.stringify(v)).join(", ") + " }";
  const parts = Object.entries(data).map(([k, v]) =>
    k === "records"
      ? '  "records": [\n' + v.map(record).join(",\n") + "\n  ]"
      : "  " + JSON.stringify(k) + ": " + JSON.stringify(v)
  );
  return "{\n" + parts.join(",\n") + "\n}\n";
}

writeHints(path.join(root, "hints"), theme);

const provided = fillSpec(
  fs.readFileSync(path.join(root, "check", "spec_provided.md"), "utf8"),
  theme,
  String(mine.product_name || "").trim()
);
const specFile = path.join(root, "SPEC.md");
const old = fs.existsSync(specFile) ? fs.readFileSync(specFile, "utf8") : "";
const cut = old.indexOf("\n## 6.");
const rest = cut === -1 ? fs.readFileSync(path.join(root, "check", "spec_mine.md"), "utf8") : old.slice(cut + 1);
fs.writeFileSync(specFile, provided.trimEnd() + "\n\n" + rest);

console.log("Option " + key + ", " + theme.option_name + ", is in theme/.");
if (mistake) {
  console.log(mistake);
  console.log("It was left as it is. Fix it, then run npm run option " + key + " again.");
} else {
  console.log("Your name and your records were kept. Each record has a category from this option.");
}
console.log("SPEC.md sections 1 to 5 and the hint sheets in hints/ now use your option's words.");
