// npm run check s04 (or npm run check freeze in session 15).
// Tests today's conditions and everything from earlier sessions, then prints one line to paste.
// It runs a private copy of your API with a throwaway database, so it never changes your work.
import fs from "node:fs";
import path from "node:path";
import { ROOT, readText, readJson, git, CheckServer, lineCode } from "./lib.mjs";
import { readFeature, specFlag, readExtension, readShowcase, hasStatus, EXTENSIONS } from "./spec.mjs";
import { safeScan, stackCheck } from "./scan.mjs";
import { jsonMistake } from "../server/json.js";

const COURSE = "aieng1_fullstack";

// Session plan: the milestone, today's counted conditions and the flags each line carries.
const SESSIONS = {
  1: { m: 1, today: ["run", "console", "change"] },
  2: { m: 1, today: ["ac1", "option", "mine"] },
  3: { m: 2, today: ["card", "one"] },
  4: { m: 2, today: ["ac2", "ac3"] },
  5: { m: 3, today: ["ac4", "count"] },
  6: { m: 3, today: ["route", "ac5", "states"] },
  7: { m: 4, today: ["sf", "sfrows", "scope"] },
  8: { m: 4, today: ["ac6", "ac7", "ac8"] },
  10: { m: 5, today: ["sfdone", "moved"] },
  11: { m: 5, today: ["sfmarks", "says400"] },
  12: { m: 6, today: ["ext", "why"] },
  13: { m: 6, today: ["params", "groupq", "names"] },
  14: { m: 6, today: ["e1"] },
  15: { m: 7, today: ["clean", "trouble", "depth", "marked"] },
  16: { m: 8, today: ["block", "shot", "frozen"] },
};
const SESSION_LIST = Object.keys(SESSIONS).map(Number);

// Which session first owns a condition, so a failure under `earlier` names the right step.
const OWNER = {};
for (const s of SESSION_LIST) for (const c of SESSIONS[s].today) if (!(c in OWNER)) OWNER[c] = s;
OWNER.sf = 7;

function usage() {
  console.log("Run it with a session number, for example: npm run check s04 (or npm run check freeze)");
  process.exit(1);
}

const arg = (process.argv[2] || "").toLowerCase();
let session;
if (arg === "freeze") session = 15;
else if (/^s?\d{1,2}$/.test(arg)) session = Number(arg.replace("s", ""));
else usage();
if (!SESSIONS[session]) {
  console.log(session === 9 || session === 17 ? "Session " + session + " is a show session. There's no check today." : "There's no check for that session.");
  process.exit(1);
}

// On a new computer the packages come with the first npm run dev.
if (!["vite", "jsdom", "better-sqlite3"].every((name) => fs.existsSync(path.join(ROOT, "node_modules", name, "package.json")))) {
  console.log("The packages your app needs aren't on this computer yet. Type npm run dev once, then run the check again.");
  process.exit(1);
}
const { default: Database } = await import("better-sqlite3");
const { Pages } = await import("./page.mjs");

// ---------------------------------------------------------------- the product's data
const theme = readJson("theme/theme.json") || {};
const pack = readJson("theme/items.json") || { items: [] };
const mine = readJson("theme/mine.json");
const mineMistake = jsonMistake(readText("theme/mine.json") || "{}", "theme/mine.json");
const nouns = theme.nouns || { item: "item", number: "", saved_list: "Saved" };
const mineRecords = mine && Array.isArray(mine.records) ? mine.records : [];
const ownRecords = mineRecords
  .map((r, i) => ({ ...r, id: 101 + i }))
  .filter((r) => r && typeof r.name === "string" && r.name.trim() !== "");
const expectedItems = [...(pack.items || []), ...ownRecords];
const productName = (mine && mine.product_name && mine.product_name.trim()) || theme.name || "";

const server = new CheckServer();
const pages = new Pages(server);
const cache = new Map();
let serverUp = false;

function at(s, step) {
  return "Look at session " + s + ", step " + step + ".";
}
// A note is a sentence to print beside a condition that still counts.
function pass(note) {
  return { ok: true, note };
}
function fail(msg) {
  return { ok: false, msg };
}

async function rows(sql, params = []) {
  const db = new Database(server.dbFile, { readonly: true });
  try {
    return db.prepare(sql).all(...params);
  } finally {
    db.close();
  }
}
async function write(sql, params = []) {
  const db = new Database(server.dbFile);
  try {
    return db.prepare(sql).run(...params);
  } finally {
    db.close();
  }
}

// Several statements at once, as one change: all of them happen or none does.
async function script(sql) {
  const db = new Database(server.dbFile);
  try {
    db.exec("BEGIN IMMEDIATE; " + sql + " COMMIT;");
  } catch (error) {
    if (db.inTransaction) db.exec("ROLLBACK");
    throw error;
  } finally {
    db.close();
  }
}

async function bootServer() {
  const seedError = server.reset();
  if (seedError) return fail(mineMistake || "Your database couldn't be built: " + seedError);
  serverUp = await server.start();
  if (!serverUp) {
    // On Windows Node ends these lines with \r\n, and a path may have \ in it.
    const first = server.log.split(/\r?\n/).find((l) => /error/i.test(l));
    if (!first) return fail("Your server took too long to start. Run the check again.");
    const place = server.log.replace(/\\/g, "/").match(/(server\/[\w\/-]+\.js):(\d+)/);
    const syntax = first.match(/^\s*SyntaxError:\s*(.*)$/);
    if (place && syntax) return fail(mistakeSentence(place[1], place[2], syntax[1]));
    return fail("Your server didn't start. Its first error: " + first.trim().slice(0, 140) + (place ? ". It's in " + place[1] + ", line " + place[2] + "." : ""));
  }
  return pass();
}

async function restartServer() {
  await server.stop();
  serverUp = await server.start();
  return serverUp;
}

async function view(options) {
  const v = await pages.render(options);
  if (!options || !options.noSettle) await v.settle();
  return v;
}

// What the page says when one of your files stops it, in the error's own words.
function crashed(crash) {
  return "Your page broke: " + String(crash.message).split("\n")[0].slice(0, 120) + (crash.where ? ". It happened in " + crash.where + "." : ".");
}

// A file of yours that can't run at all, like a missing bracket or a name declared twice: the file,
// the line and the error's own words. "" when the error didn't come from one of your files.
function fileMistake(error) {
  const plain = (text) => String(text || "").replace(/\x1b\[[0-9;]*m/g, "");
  const first = (error && Array.isArray(error.errors) && error.errors[0]) || error || {};
  const message = plain(first.message || error);
  const all = message + "\n" + plain(error && error.stack);
  const yours = (file) => {
    const rel = path.relative(ROOT, path.resolve(ROOT, String(file))).split(path.sep).join("/");
    return /^(client\/src|server|theme)\//.test(rel) && !rel.startsWith("client/src/dev/") ? rel : "";
  };
  let file = "";
  let line = "";
  const boxed = all.match(/─\[\s*([^\s\]]+):(\d+):\d+\s*\]/); // Vite's box names it: ╭─[ client/src/lib/labels.js:12:2 ]
  if (boxed && yours(boxed[1])) [file, line] = [yours(boxed[1]), boxed[2]];
  else if (first.loc && first.loc.file && yours(first.loc.file)) [file, line] = [yours(first.loc.file), first.loc.line];
  else {
    // Mac and Linux paths, Windows paths (C:\... or C:/...) and file:// addresses.
    for (const m of all.matchAll(/(file:\/\/)?((?:\/?[A-Za-z]:)?[\\/][^\s:()'"]+):(\d+)/g)) {
      let where = m[2];
      if (m[1]) {
        where = where.replace(/^\/([A-Za-z]:)/, "$1");
        try {
          where = decodeURIComponent(where);
        } catch {
          // not an encoded address
        }
      }
      if (yours(where)) {
        [file, line] = [yours(where), m[3]];
        break;
      }
    }
  }
  if (!file) return "";
  const said = message.split("\n").map((l) => l.trim()).filter(Boolean);
  return mistakeSentence(file, line, (said.find((l) => /^\[[A-Z_]+\]/.test(l)) || said.find((l) => !/^Transform failed/.test(l)) || "").replace(/^\[[A-Z_]+\]\s*/, ""));
}

// The same sentence for a page file and a server file: the file, the line and the error's own words.
function mistakeSentence(file, line, words) {
  words = String(words || "").trim().replace(/[.:]$/, "").slice(0, 120);
  return file + " has a mistake on line " + line + (words ? ": " + words : "") + ". Fix it and save, then run the check again.";
}

// ---------------------------------------------------------------- conditions
const C = {};

C.run = async () => {
  if (!serverUp) return fail("Your server doesn't answer at /api/health. Run npm run dev and read the first red line. " + at(1, 1));
  const health = await server.api("GET", "/api/health");
  if (health.status !== 200 || !health.json || health.json.ok !== true)
    return fail("/api/health answered " + health.status + ", not {\"ok\":true}. " + at(1, 1));
  const v = await view();
  try {
    if (v.crash) return fail(crashed(v.crash));
    if (!v.doc.querySelector(".header")) return fail("Your page shows no header. Read the first red line in the terminal. " + at(1, 1));
  } finally {
    v.close();
  }
  return pass();
};

C.console = async () => {
  const v = await view();
  try {
    const errors = v.errors.filter((e) => !/Download the React DevTools/.test(e));
    if (errors.length) return fail("Your page reported " + errors.length + " console error(s). The first: " + errors[0].split("\n")[0].slice(0, 120));
  } finally {
    v.close();
  }
  return pass();
};

C.change = async () => {
  const { countLabel } = await pages.load("/src/lib/labels.js");
  const noun = nouns.item || "product";
  const got = [countLabel(1, noun), countLabel(0, noun), countLabel(2, noun)];
  const want = ["1 " + noun, "No " + noun + "s yet", "2 " + noun + "s"];
  if (got[0] !== want[0]) return fail("countLabel(1) gives \"" + got[0] + "\". It should give \"" + want[0] + "\". " + at(1, 3));
  if (got[1] !== want[1]) return fail("countLabel(0) gives \"" + got[1] + "\". It should still give \"" + want[1] + "\". Put the 0 case back. " + at(1, 3));
  if (got[2] !== want[2]) return fail("countLabel(2) gives \"" + got[2] + "\". It should still give \"" + want[2] + "\". " + at(1, 3));
  return pass();
};

C.ac1 = async () => {
  const run = await C.run();
  if (!run.ok) return run;
  const con = await C.console();
  if (!con.ok) return con;
  return pass();
};

C.option = async () => {
  if (!["a", "b", "c"].includes(theme.option))
    return fail("theme/ doesn't hold an option yet. Run npm run option a, b or c. " + at(2, 1));
  const original = readText(path.join("options", theme.option, "items.json"));
  if (original === null || JSON.stringify(JSON.parse(original)) !== JSON.stringify(pack))
    return fail("theme/items.json isn't the same as option " + theme.option + "'s. Run npm run option " + theme.option + " again. " + at(2, 1));
  return pass();
};

// What's wrong with one record, or an empty text when it's fine.
function recordProblem(r) {
  const cats = theme.categories || [];
  if (!r || typeof r.name !== "string" || r.name.trim() === "") return "it has no name yet";
  if (r.name.length > 40) return "the name is " + r.name.length + " characters, 40 at most";
  if (typeof r.blurb !== "string" || r.blurb.trim() === "") return "it has no blurb yet";
  if (r.blurb.length > 160) return "the blurb is " + r.blurb.length + " characters, 160 at most";
  if (!cats.includes(r.category)) return "the category " + (r.category || "is empty and") + " isn't on the list (" + cats.join(", ") + ")";
  if (typeof r.amount === "string") return "the amount is in quotes, and a number goes without them";
  if (!Number.isInteger(r.amount) || r.amount < 0) return "the amount should be a whole number, 0 or more";
  return "";
}

C.mine = async () => {
  if (mine === undefined) return fail(mineMistake + " " + at(2, 2));
  if (!mine) return fail("theme/mine.json is missing. " + at(2, 2));
  const name = (mine.product_name || "").trim();
  if (name.length < 3 || name.length > 40) return fail("Your product's name is " + name.length + " characters. It should be 3 to 40. " + at(1, 1));
  const tagline = (mine.tagline || "").trim();
  if (tagline === "") return fail("Your tagline is empty. " + at(2, 2));
  if (tagline.length > 80) return fail("Your tagline is " + tagline.length + " characters. It should be 1 to 80. " + at(2, 2));
  const problems = mineRecords.map(recordProblem);
  const good = problems.filter((p) => p === "").length;
  if (good < 3) {
    const first = problems.findIndex((p) => p !== "");
    const which = first === -1 ? "Add " + (3 - good) + " more. " : "Record " + (first + 1) + ": " + problems[first] + ". ";
    return fail("Your mine.json has " + good + " complete record" + (good === 1 ? "" : "s") + ". It needs 3. " + which + at(2, 2));
  }
  return pass();
};

// setup=ok means three things: a product name of your own, an app that runs, and countLabel(1) is right.
// The sentence names every one that's missing.
async function setupResult() {
  if (mineMistake) return fail("Still missing: a theme/mine.json your app can read. Fix it first.");
  const name = ((mine && mine.product_name) || "").trim();
  const missing = [];
  if (name.length < 3 || name === "My product") missing.push("a product name of your own in theme/mine.json (session 1, step 1)");
  if (!serverUp || !(await once("run")).ok) missing.push("an app that runs (session 1, step 1)");
  try {
    const { countLabel } = await pages.load("/src/lib/labels.js");
    if (countLabel(1, nouns.item) !== "1 " + nouns.item) missing.push("the case for 1 in countLabel (session 1, step 3)");
  } catch (error) {
    missing.push("a labels.js that runs (session 1, step 3)");
  }
  return missing.length ? fail("Still missing: " + missing.join(", and ") + ".") : pass();
}

C.card = async () => {
  const { default: Card } = await pages.load("/src/components/Card.jsx");
  const cats = theme.categories || [];
  const probe = { id: 9999, name: "Check probe name", blurb: "Check probe blurb", category: cats[0] || "x", amount: 7, image: "probe.svg" };
  for (const item of [probe, ...expectedItems]) {
    const v = await view({ component: Card, props: { item } });
    try {
      const text = v.text();
      if (v.crash) return fail(crashed(v.crash) + " " + at(3, 2));
      for (const [label, value] of [["name", item.name], ["blurb", item.blurb], ["category", item.category]]) {
        if (!text.includes(value)) return fail("Your card for \"" + item.name + "\" doesn't show its " + label + ". " + at(3, 2));
      }
      // At exactly 1 the card should use the pack's singular word (number_one, "1 spot left");
      // the plural word is still accepted there, so an older card isn't failed for it.
      const plural = item.amount + " " + nouns.number;
      const number = item.amount === 1 && nouns.number_one ? "1 " + nouns.number_one : plural;
      if (!text.includes(number) && !text.includes(plural))
        return fail("Your card for \"" + item.name + "\" doesn't show \"" + number + "\". " + at(3, 2));
      const img = v.doc.querySelector("article.card img");
      if (!item.image && img) return fail("Your card for \"" + item.name + "\" shows a picture, but that record has no image. " + at(3, 3));
      if (item.image && !img) return fail("Your card for \"" + item.name + "\" doesn't show its image. " + at(3, 3));
    } finally {
      v.close();
    }
  }
  return pass();
};

C.one = async () => {
  const home = readText("client/src/pages/Home.jsx") || "";
  if (!/import\s+Card\s+from\s+["']\.\.\/components\/Card(\.jsx)?["']/.test(home))
    return fail("Home.jsx doesn't use your Card component from ../components/Card. " + at(3, 4));
  if (/className=["']card["']/.test(home)) return fail("Home.jsx draws its own card. Use your Card component. " + at(3, 4));
  return pass();
};

async function homeCards() {
  const v = await view();
  try {
    return { count: v.cards().length, texts: v.cards().map((c) => c.textContent), header: v.text(), errors: v.errors, crash: v.crash };
  } finally {
    v.close();
  }
}

C.ac2 = async () => {
  const h = await homeCards();
  const want = expectedItems.length;
  if (h.crash) return fail(crashed(h.crash) + " " + at(4, 3));
  if (h.count !== want) return fail("Your page shows " + h.count + " cards. Your data has " + want + " items. " + at(4, 3));
  const first = expectedItems[0];
  const last = expectedItems[want - 1];
  if (!h.texts[0].includes(first.name) || !h.texts[want - 1].includes(last.name))
    return fail("Your cards don't match your records in order. The first card should be " + first.name + ". " + at(4, 3));
  if (h.texts.every((t) => t === h.texts[0]) && want > 1) return fail("Every card shows the same record. Hand each card its own item. " + at(4, 3));
  const one = await C.one();
  if (!one.ok) return one;
  return pass();
};

C.ac3 = async () => {
  const { default: Home } = await pages.load("/src/pages/Home.jsx");
  const base = expectedItems.slice(0, 5);
  const extra = { id: 9998, name: "Added by the check", blurb: "One more record", category: (theme.categories || ["x"])[0], amount: 2 };
  for (const list of [base, [...base, extra], base.slice(0, 3)]) {
    // saved too: session 5's If you have time hands it to Home.
    const v = await view({ component: Home, props: { items: list, status: "ready", onSave: () => {}, saved: [] } });
    try {
      if (v.crash) return fail(crashed(v.crash));
      if (v.cards().length !== list.length)
        return fail("With " + list.length + " records your home page showed " + v.cards().length + " cards. The page should follow the data. " + at(4, 2));
    } finally {
      v.close();
    }
  }
  return pass();
};

C.ac4 = async () => {
  const v = await view();
  try {
    const buttons = v.cards().map((c) => [...c.querySelectorAll("button")].find((b) => /save/i.test(b.textContent))).filter(Boolean);
    if (buttons.length < 2) return fail("Your cards have no Save button. The Card tag in your loop needs onSave={onSave}. " + at(5, 1));
    await v.click(buttons[0]);
    await v.click(buttons[1]);
    if (v.savedCount() !== 2) return fail("After saving two items your header count says " + v.savedCount() + ". " + at(5, 1));
    if (!(await v.go("/saved"))) return fail("There's no link to /saved in your header. " + at(5, 1));
    const removes = [...v.doc.querySelectorAll("button")].filter((b) => /remove/i.test(b.textContent));
    if (removes.length !== 2) return fail("Your saved list shows " + removes.length + " items after saving two. " + at(5, 1));
    await v.click(removes[0]);
    const left = [...v.doc.querySelectorAll("button")].filter((b) => /remove/i.test(b.textContent)).length;
    if (left !== 1 || v.savedCount() !== 1)
      return fail("You saved two and removed one. Your list shows " + left + " and your header says " + v.savedCount() + ". Both should be 1. " + at(5, 3));
  } finally {
    v.close();
  }
  return pass();
};

C.count = async () => {
  const { addSaved, removeSaved } = await pages.load("/src/lib/saved.js");
  const a = { id: 1, name: "one" };
  const b = { id: 2, name: "two" };
  const c = { id: 3, name: "three" };
  const list = [a, b, c];
  const after = removeSaved(list, 2);
  if (list.length !== 3) return fail("removeSaved changed the old list in place. It should hand back a new list. " + at(5, 3));
  if (!Array.isArray(after) || after.map((x) => x.id).join(",") !== "1,3") return fail("Removing 2 from 1, 2, 3 gave " + JSON.stringify(after && after.map((x) => x.id)) + ". It should give 1 and 3. " + at(5, 3));
  const same = removeSaved(after, 99);
  if (!Array.isArray(same) || same.map((x) => x.id).join(",") !== "1,3") return fail("Removing an id that isn't on the list changed the list. " + at(5, 3));
  const added = addSaved([a], b);
  if (added.length !== 2) return fail("addSaved doesn't add an item any more. Leave addSaved alone. " + at(5, 3));
  const page = await C.ac4();
  if (!page.ok) return page;
  return pass();
};

C.route = async () => {
  const res = await server.api("GET", "/api/items");
  if (res.status === 404) return fail("GET /api/items answered 404. Write the route in server/routes.js. " + at(6, 1));
  if (res.status !== 200 || !Array.isArray(res.json)) return fail("GET /api/items answered " + res.status + " and not a list of items. " + at(6, 1));
  if (res.json.length !== expectedItems.length) return fail("GET /api/items sent " + res.json.length + " items. Your data has " + expectedItems.length + ". " + at(6, 1));
  const own = ownRecords[ownRecords.length - 1];
  if (own && !res.json.some((i) => i.name === own.name)) return fail("GET /api/items doesn't include your own record " + own.name + ". " + at(6, 1));
  return pass();
};

async function failedHome() {
  const v = await view({ url: "/?fail=items" });
  try {
    return { text: v.text(), cards: v.cards().length, retry: !!v.find("button", "Try again") };
  } finally {
    v.close();
  }
}

C.ac5 = async () => {
  pages.requests.length = 0;
  const h = await homeCards();
  if (!pages.requests.includes("GET /api/items")) return fail("Your page didn't ask GET /api/items for its items. " + at(6, 2));
  if (h.count !== expectedItems.length) return fail("With your API working your page shows " + h.count + " cards, not " + expectedItems.length + ". " + at(6, 2));
  const f = await failedHome();
  if (f.cards > 0) return fail("With the request failing your page still shows " + f.cards + " cards, so they don't come from your API. " + at(6, 2));
  if (!f.text.includes("Can't load right now.")) return fail("With ?fail=items your page doesn't say \"Can't load right now.\" " + at(6, 2));
  return pass();
};

C.states = async () => {
  const v = await view({ fetchDelay: 400, noSettle: true });
  try {
    const { waitFor } = await import("./lib.mjs");
    const sawLoading = await waitFor(() => /\bLoading\b/.test(v.text()), 350);
    if (!sawLoading) return fail("While your page waits for its items it doesn't say Loading. " + at(6, 2));
    await v.settle();
    if (/\bLoading\b/.test(v.text())) return fail("Your page still says Loading after the items arrived. " + at(6, 2));
  } finally {
    v.close();
  }
  const f = await failedHome();
  if (!f.text.includes("Can't load right now.")) return fail("When the request fails your page doesn't say \"Can't load right now.\" " + at(6, 2));
  return pass();
};

C.sf = async () => {
  const f = readFeature();
  if (!f.frame) return fail("Section 6 of SPEC.md doesn't name a feature. Its first line says Frame: and then A rule, A view or A status. " + at(7, 1));
  if (f.sentence.length < 20) return fail("Section 6 of SPEC.md has no sentence for your feature yet. " + at(7, 1));
  return pass();
};

C.sfrows = async () => {
  const f = readFeature();
  for (const id of ["SF1", "SF2", "SF3"]) {
    const r = f.rows[id];
    if (!r || r.criterion.length < 15) return fail(id + " in section 6 of SPEC.md has no criterion yet. " + at(7, 2));
    if (r.check.length < 8) return fail(id + " has no way to check it yet. Write how you'll check it beside it. " + at(7, 2));
  }
  return pass();
};

C.scope = async () => {
  const f = readFeature();
  if (f.scope.length < 8) return fail("Section 6 of SPEC.md has no out of scope line yet. " + at(7, 4));
  return pass();
};

C.sfdone = async () => {
  for (const c of [C.sf, C.sfrows, C.scope]) {
    const r = await c();
    if (!r.ok) return r;
  }
  return pass();
};

function markMissing(id) {
  return fail(id + "'s status in SPEC.md needs Met or Note and a few words of what you saw. " + (id === "SF1" ? at(10, 4) : at(11, 3)));
}

C.moved = async () => {
  if (!hasStatus(readFeature().rows.SF1)) return markMissing("SF1");
  const run = await C.run();
  if (!run.ok) return run;
  if (!git(["rev-parse", "-q", "--verify", "refs/tags/v1"]))
    return pass("You have no version 1 yet. Type npm run save v1. " + at(8, 4));
  return pass();
};

C.sfmarks = async () => {
  const f = readFeature();
  for (const id of ["SF1", "SF2", "SF3"]) if (!hasStatus(f.rows[id])) return markMissing(id);
  return pass();
};

async function messageCount() {
  return (await rows("SELECT COUNT(*) AS n FROM messages"))[0].n;
}

function goodBody(text = "Hello from the check") {
  const item = expectedItems.find((i) => i.amount > 0) || expectedItems[0];
  return { display_name: "Check", message: text, item_id: item.id };
}

C.says400 = async () => {
  const before = await messageCount();
  for (const [label, message] of [["a blank message", "   "], ["a 201 character message", "x".repeat(201)]]) {
    const res = await server.api("POST", "/api/messages", { ...goodBody(), message });
    if (res.status !== 400) return fail("Your route answered " + res.status + " to " + label + ". It should answer 400. " + at(11, 1));
    if (!res.json || typeof res.json.error !== "string" || res.json.error.length < 5)
      return fail("Your route's 400 for " + label + " has no { \"error\": \"...\" } sentence. " + at(11, 1));
  }
  if ((await messageCount()) !== before) return fail("Your route saved a row for a bad request. Check first, save second. " + at(11, 1));
  return pass();
};

C.ac6 = async () => {
  const body = goodBody();
  const res = await server.api("POST", "/api/messages", body);
  if (res.status !== 201) return fail("A good request to POST /api/messages got " + res.status + ". The contract says 201. " + at(8, 2));
  const row = res.json || {};
  if (typeof row.id !== "number" || !row.created_at || row.message !== body.message)
    return fail("The 201 answer should be the saved row, with its new id and created_at. " + at(8, 2));
  return pass();
};

C.ac7 = async () => {
  try {
    // Copy an existing row, so the new row fits however the items table has grown (extension b).
    const cols = (await rows("PRAGMA table_info(items)")).map((c) => c.name).filter((c) => !["id", "name", "blurb"].includes(c));
    const list = cols.map((c) => '"' + c + '"').join(", ");
    await write(
      "INSERT INTO items (id, name, blurb" + (cols.length ? ", " + list : "") + ") SELECT 9001, ?, ?" + (cols.length ? ", " + list : "") + " FROM items ORDER BY id LIMIT 1",
      ["Row added by the check", "A row added straight into the database"]
    );
  } catch (error) {
    return fail("The check couldn't add a row to your items table: " + error.message);
  }
  try {
    const res = await server.api("GET", "/api/items");
    if (!Array.isArray(res.json) || !res.json.some((i) => i.name === "Row added by the check"))
      return fail("A row added straight into your database doesn't show up from GET /api/items. Your route still reads from a file. " + at(8, 1));
  } finally {
    await write("DELETE FROM items WHERE id = ?", [9001]);
  }
  // The order. SQLite hands rows back in the order they are stored unless the SELECT says ORDER BY, and
  // items are stored in id order, so a SELECT with no ORDER BY looks right by luck. For one request the
  // check stores the same rows highest id first. Only a SELECT that ends with ORDER BY id still sends
  // them in id order. Then the table is put back as it was.
  try {
    await script("ALTER TABLE items RENAME TO items_c2c_kept; CREATE TABLE items AS SELECT * FROM items_c2c_kept ORDER BY id DESC;");
  } catch (error) {
    return fail("The check couldn't store your items in a new order: " + error.message);
  }
  let ids;
  try {
    const res = await server.api("GET", "/api/items");
    ids = Array.isArray(res.json) ? res.json.map((i) => i && i.id) : null;
  } finally {
    await script("DROP TABLE items; ALTER TABLE items_c2c_kept RENAME TO items;");
  }
  if (!ids) return fail("GET /api/items sent no list after the check stored your items in a new order. " + at(8, 1));
  if (ids.some((id, n) => n > 0 && !(id > ids[n - 1])))
    return fail("GET /api/items doesn't send your items in id order. End its SELECT with ORDER BY id. " + at(8, 1));
  return pass();
};

C.ac8 = async () => {
  const body = goodBody("Still here after a restart");
  const res = await server.api("POST", "/api/messages", body);
  if (res.status !== 201 || !res.json) return fail("A good request to POST /api/messages got " + res.status + ", so nothing could be restarted. " + at(8, 2));
  if (!(await restartServer())) return fail("Your server didn't start again after a restart. " + at(8, 2));
  const found = await rows("SELECT * FROM messages WHERE id = ?", [res.json.id]);
  if (found.length !== 1)
    return fail("Your form saved a row, but after the restart the table had 0 rows. Is the database file being made again every time the server starts? " + at(8, 2));
  const list = await server.api("GET", "/api/messages");
  if (!Array.isArray(list.json) || !list.json.some((r) => r.id === res.json.id)) return fail("After the restart GET /api/messages doesn't list the saved row. " + at(8, 2));
  return pass();
};

C.depth = async () => {
  const f = await failedHome();
  if (f.cards > 0 || !f.text.includes("Can't load right now.")) return fail("depth d1: with the API failing your page should show its failure message and no cards. " + at(6, 2));
  const d2 = await C.ac7();
  if (!d2.ok) return fail("depth d2: " + d2.msg);
  const d3 = await C.ac8();
  if (!d3.ok) return fail("depth d3: " + d3.msg);
  return pass();
};

C.ext = async () => {
  const e = readExtension();
  if (!e.key) return fail("Section 7 of SPEC.md doesn't name an extension. Its Name line says Change and remove, or A numbers page. " + at(12, 1));
  if (e.e1.length < 10 || e.e2.length < 10) return fail("Section 7 of SPEC.md needs your E1 and E2. Paste the block from the page. " + at(12, 1));
  return pass();
};

C.why = async () => {
  const e = readExtension();
  if (e.why.length < 40) return fail("Your reason in section 7 is " + e.why.length + " characters. Write at least 40. " + at(12, 1));
  return pass();
};

function serverSources() {
  const out = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
      const rel = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (!["node_modules", "data"].includes(entry.name)) walk(rel);
      } else if (/\.(js|mjs)$/.test(entry.name)) out.push(rel);
    }
  };
  walk("server");
  return out;
}

C.params = async () => {
  for (const file of serverSources()) {
    const lines = (readText(file) || "").split("\n");
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (/^\s*\/\//.test(line)) continue;
      const sqlish = /\b(SELECT|INSERT|UPDATE|DELETE)\b/.test(line) || /\b(WHERE|VALUES)\b/.test(line);
      const joined = /["'`]\s*\+\s*[\w.(]/.test(line) || /[\w.)\]]\s*\+\s*["'`]/.test(line) || /\$\{/.test(line);
      if (sqlish && joined) return fail(file + " line " + (i + 1) + " builds SQL by joining text. Use a ? placeholder. " + at(13, 1));
    }
  }
  const cat = expectedItems[0].category;
  const want = expectedItems.filter((i) => i.category === cat).length;
  const res = await server.api("GET", "/api/items/category/" + encodeURIComponent(cat));
  if (!Array.isArray(res.json) || res.json.length !== want || res.json.some((i) => i.category !== cat))
    return fail("GET /api/items/category/" + cat + " sent " + (Array.isArray(res.json) ? res.json.length : "no") + " items. It should send the " + want + " in that category. " + at(13, 1));
  const attack = await server.api("GET", "/api/items/category/" + encodeURIComponent("x' OR '1'='1"));
  if (Array.isArray(attack.json) && attack.json.length > 0) return fail("The odd request still returns items. The query isn't using a placeholder yet. " + at(13, 1));
  return pass();
};

C.groupq = async () => {
  const res = await server.api("GET", "/api/items/counts");
  if (!Array.isArray(res.json) || res.json.length === 0) return fail("GET /api/items/counts sent nothing. Fill it in with COUNT and GROUP BY. " + at(13, 2));
  const want = {};
  for (const i of expectedItems) want[i.category] = (want[i.category] || 0) + 1;
  const got = {};
  for (const row of res.json) {
    const cat = row.category;
    const n = Number(row.count ?? row["COUNT(*)"] ?? row.n);
    got[cat] = n;
  }
  for (const [cat, n] of Object.entries(want)) {
    if (got[cat] !== n) return fail("GET /api/items/counts says " + (got[cat] ?? 0) + " for " + cat + ". Your data has " + n + ". " + at(13, 2));
  }
  if (Object.keys(got).length !== Object.keys(want).length) return fail("GET /api/items/counts has " + Object.keys(got).length + " rows. You have " + Object.keys(want).length + " categories. " + at(13, 2));
  return pass();
};

// The display name gets the same check as the message: 1 to 40 characters.
C.names = async () => {
  const before = await messageCount();
  for (const [label, display_name] of [["a blank display name", "   "], ["a 41 character display name", "x".repeat(41)]]) {
    const res = await server.api("POST", "/api/messages", { ...goodBody(), display_name });
    if (res.status !== 400) return fail("Your route answered " + res.status + " to " + label + ". It should answer 400. " + at(13, 3));
    if (!res.json || typeof res.json.error !== "string" || res.json.error.length < 5)
      return fail("Your route's 400 for " + label + " has no { \"error\": \"...\" } sentence. " + at(13, 3));
  }
  if ((await messageCount()) !== before) return fail("Your route saved a row for a bad display name. Check first, save second. " + at(13, 3));
  return pass();
};

// ---- extensions: E1 and E2 for a, b and c
const EXT = {};
// 2 is in "2 messages" and not in "27 items".
const hasNumber = (text, n) => new RegExp("(?<!\\d)" + n + "(?!\\d)").test(text);
const IF_TIME = "That's E2, under If you have time in session 14.";

EXT.a = {
  async e1() {
    const made = await server.api("POST", "/api/messages", goodBody("Made to be removed"));
    if (made.status !== 201 || !made.json) return fail("Couldn't send a message to remove. POST /api/messages answered " + made.status + ".");
    const del = await server.api("DELETE", "/api/messages/" + made.json.id);
    if (del.status !== 204) return fail("DELETE /api/messages/" + made.json.id + " answered " + del.status + ". E1 says 204. " + at(14, 2));
    if ((await rows("SELECT id FROM messages WHERE id = ?", [made.json.id])).length) return fail("After the DELETE the row is still in the table. " + at(14, 2));
    await server.api("POST", "/api/messages", goodBody("First to stay"));
    await server.api("POST", "/api/messages", goodBody("Second to go"));
    const v = await view({ url: "/send" });
    try {
      const listed = () => [...v.doc.querySelectorAll(".messages li")];
      const before = listed().length;
      const button = listed().map((li) => [...li.querySelectorAll("button")].find((b) => /remove|delete/i.test(b.textContent))).filter(Boolean).pop();
      if (!button) return fail("The list of sent messages on the Send page has no Remove button. " + at(14, 3));
      await v.click(button);
      const { waitFor } = await import("./lib.mjs");
      const ok = await waitFor(() => listed().length === before - 1, 2000);
      if (!ok) return fail("After Remove the page's list still shows " + listed().length + " messages. It should update with no reload. " + at(14, 3));
    } finally {
      v.close();
    }
    return pass();
  },
  async e2() {
    const made = await server.api("POST", "/api/messages", goodBody("Before the change"));
    if (!made.json) return fail("Couldn't send a message to change.");
    const put = await server.api("PUT", "/api/messages/" + made.json.id, { message: "After the change" });
    if (put.status !== 200) return fail("PUT /api/messages/" + made.json.id + " answered " + put.status + ". " + IF_TIME);
    const row = (await rows("SELECT message FROM messages WHERE id = ?", [made.json.id]))[0];
    if (!row || row.message !== "After the change") return fail("After the PUT the message in the table didn't change. " + IF_TIME);
    const blank = await server.api("PUT", "/api/messages/" + made.json.id, { message: "  " });
    if (blank.status !== 400) return fail("A PUT with a blank message answered " + blank.status + ". E2 says 400. " + IF_TIME);
    return pass();
  },
};

EXT.b = {
  async e1() {
    const tables = (await rows("SELECT name FROM sqlite_master WHERE type = 'table'")).map((r) => r.name);
    if (!tables.includes("categories")) return fail("Your database has no categories table. Add it to server/schema.sql and run npm run db:reset. " + at(14, 2));
    const cols = (await rows("PRAGMA table_info(items)")).map((r) => r.name);
    if (!cols.includes("category_id")) return fail("Your items table has no category_id column. " + at(14, 2));
    const orphans = await rows("SELECT COUNT(*) AS n FROM items WHERE category_id IS NULL OR category_id NOT IN (SELECT id FROM categories)");
    if (orphans[0].n > 0) return fail(orphans[0].n + " rows in items have a category_id that isn't in categories. " + at(14, 2));
    return pass();
  },
  async e2() {
    const tables = (await rows("SELECT name FROM sqlite_master WHERE type = 'table'")).map((r) => r.name);
    if (!tables.includes("categories")) return fail("There's no categories table yet, so GET /api/items can't read names through it. " + IF_TIME);
    const route = (readText("server/routes.js") || "").match(/\/api\/items["'][\s\S]{0,600}/);
    if (!route || !/JOIN\s+categories/i.test(route[0])) return fail("GET /api/items should read each category's name through category_id with a JOIN, in one query. " + IF_TIME);
    const names = new Map((await rows("SELECT i.id, c.name FROM items i JOIN categories c ON c.id = i.category_id")).map((r) => [r.id, r.name]));
    const res = await server.api("GET", "/api/items");
    if (!Array.isArray(res.json)) return fail("GET /api/items didn't send a list. " + IF_TIME);
    const bad = res.json.find((i) => (i.category_name ?? i.category) !== names.get(i.id));
    if (bad) return fail("GET /api/items sends " + bad.name + " without its category's name from the categories table. " + IF_TIME);
    return pass();
  },
};

EXT.c = {
  async e1() {
    const res = await server.api("GET", "/api/stats");
    if (res.status !== 200 || !res.json) return fail("GET /api/stats answered " + res.status + ". " + at(14, 2));
    const nItems = (await rows("SELECT COUNT(*) AS n FROM items"))[0].n;
    const nMsgs = (await rows("SELECT COUNT(*) AS n FROM messages"))[0].n;
    const flat = JSON.stringify(res.json);
    const holds = (n) => hasNumber(flat, n);
    if (!holds(nItems)) return fail("GET /api/stats doesn't hold your " + nItems + " items. " + at(14, 2));
    if (!holds(nMsgs)) return fail("GET /api/stats doesn't hold the number of rows in messages, " + nMsgs + " in the check's own database. " + at(14, 3));
    for (const cat of new Set(expectedItems.map((i) => i.category)))
      if (!flat.includes(cat)) return fail("GET /api/stats has no count for " + cat + ". " + at(14, 3));
    const src = (readText("server/routes.js") || "").match(/\/api\/stats[\s\S]{0,800}/);
    if (!src || !/COUNT\s*\(/i.test(src[0])) return fail("GET /api/stats should count in SQL with COUNT. " + at(14, 2));
    return pass();
  },
  async e2() {
    const nMsgs = (await rows("SELECT COUNT(*) AS n FROM messages"))[0].n;
    // Only what the page itself shows counts, not the header or the strip.
    const shows = async (n) => {
      const v = await view({ url: "/numbers" });
      try {
        const main = v.doc.querySelector("main");
        return !!main && hasNumber(v.text(main), n);
      } finally {
        v.close();
      }
    };
    if (!(await shows(nMsgs))) return fail("The page at /numbers doesn't show your numbers. " + IF_TIME);
    await server.api("POST", "/api/messages", goodBody("Counted by the numbers page"));
    if (!(await shows(nMsgs + 1))) return fail("After a message was sent the numbers page didn't change. " + IF_TIME);
    return pass();
  },
};

C.e1 = async () => {
  const e = readExtension();
  if (!e.key) return fail("Section 7 of SPEC.md names no extension. " + at(12, 1));
  return EXT[e.key].e1();
};

C.e2 = async () => {
  const e = readExtension();
  if (!e.key) return fail("Section 7 of SPEC.md names no extension.");
  return EXT[e.key].e2();
};

C.trouble = async () => {
  let passed = 0;
  const notes = [];
  // 1. Empty
  const v = await view({ url: "/saved" });
  try {
    const hasMsg = v.text().includes(theme.empty_message);
    const back = [...v.doc.querySelectorAll("main a")].some((a) => a.getAttribute("href") === "/");
    if (hasMsg && back) passed++;
    else notes.push("trouble 1: with nothing saved your saved list should say \"" + theme.empty_message + "\" and link back to your items. " + at(15, 1));
  } finally {
    v.close();
  }
  // 2. Wrong input, on the server and on the page
  const api = await C.says400();
  let pageShows = false;
  const w = await view({ url: "/send" });
  try {
    const form = w.doc.querySelector("form");
    const name = w.doc.querySelector('[name="display_name"]');
    const msg = w.doc.querySelector('[name="message"]');
    if (form && name && msg) {
      await w.fill(name, "Check");
      await w.fill(msg, "");
      await w.submit(form);
      const sentence = (await server.api("POST", "/api/messages", { ...goodBody(), message: "" })).json;
      const { waitFor } = await import("./lib.mjs");
      pageShows = !!(sentence && sentence.error) && (await waitFor(() => w.text().includes(sentence.error), 1500));
    }
  } finally {
    w.close();
  }
  if (api.ok && pageShows) passed++;
  else notes.push("trouble 2: a blank message should get the server's sentence beside the message field. " + at(15, 2));
  // 3. Failed read
  const f = await failedHome();
  if (f.text.includes("Can't load right now.") && f.retry && f.cards === 0) passed++;
  else notes.push("trouble 3: with ?fail=items your home page should say \"Can't load right now.\" and show a Try again button. " + at(15, 2));
  return { ok: passed === 3, msg: notes[0], value: passed + "/3" };
};

C.marked = async () => {
  if (!git(["rev-parse", "-q", "--verify", "refs/tags/v2"])) return fail("There's no v2 tag yet. Run npm run save v2. " + at(15, 5));
  return pass();
};

// The freeze check: a clean start from the reset, every provided and extension condition, the
// signature marks and the three unhappy paths, then all of it a second time.
const FREEZE = ["ac1", "ac2", "ac3", "ac4", "ac5", "ac6", "ac7", "ac8", "sfmarks", "says400", "e1", "trouble"];
C.clean = async () => {
  let good = 0;
  let firstNote;
  for (let round = 0; round < 2; round++) {
    await server.stop();
    const boot = await bootServer();
    let ok = boot.ok;
    if (!ok) firstNote = firstNote || boot.msg;
    for (const id of ok ? FREEZE : []) {
      const r = await once(id, true);
      if (!r.ok) {
        ok = false;
        firstNote = firstNote || "clean run " + (round + 1) + ": " + id + ": " + r.msg;
        break;
      }
    }
    if (ok) good++;
  }
  cache.clear();
  await server.stop();
  await bootServer();
  return { ok: good === 2, msg: firstNote, value: good + "/2" };
};

C.block = async () => {
  const s = readShowcase();
  if (!s.filled) return fail("Your README's Showcase block is missing " + s.blanks[0] + ". Press Copy for README and paste it over the empty block. " + at(16, 3));
  return pass();
};

C.shot = async () => {
  const file = path.join(ROOT, "showcase", "screenshot.png");
  if (!fs.existsSync(file)) return fail("There's no showcase/screenshot.png yet. " + at(16, 1));
  const head = fs.readFileSync(file).subarray(0, 8).toString("hex");
  if (head !== "89504e470d0a1a0a") return fail("showcase/screenshot.png isn't a PNG picture. " + at(16, 1));
  return pass();
};

C.frozen = async () => {
  if (!git(["rev-parse", "-q", "--verify", "refs/tags/v2"])) return fail("There's no v2 tag. " + at(15, 5));
  const changed = (git(["diff", "--name-only", "v2", "HEAD"]) || "").split("\n").filter(Boolean);
  // .checkpoint is the marker npm run checkpoint writes, never the student's own change.
  const other = changed.filter((f) => !["README.md", "SPEC.md", ".checkpoint"].includes(f) && !f.startsWith("showcase/"));
  if (other.length)
    return fail(
      "Since v2 you changed " + other[0] + ". After the freeze only README.md, SPEC.md and showcase/ change. Meant to? Run npm run save v2 again. " +
        "Didn't? Run git checkout v2 -- " + other[0] + " and save. " + at(16, 3)
    );
  return pass();
};

// ---------------------------------------------------------------- running
async function once(id, fresh) {
  if (!fresh && cache.has(id)) return cache.get(id);
  let result;
  try {
    result = await C[id]();
  } catch (error) {
    result = fail(fileMistake(error) || "The check hit an error while testing " + id + ": " + String(error.message).split("\n")[0].slice(0, 140));
  }
  if (!fresh) cache.set(id, result);
  return result;
}

function earlierIds(s) {
  const ids = [];
  for (const k of SESSION_LIST) {
    if (k >= s) break;
    for (const id of SESSIONS[k].today) if (id !== "clean" && !ids.includes(id)) ids.push(id);
  }
  return ids;
}

async function main() {
  const plan = SESSIONS[session];
  const sentences = [];
  const boot = await bootServer();
  await pages.open();
  const results = [];
  // A server that didn't start stops every condition that needs it, with the same sentence.
  const test = async (id) => (boot.ok || id === "change" || id === "option" || id === "mine" || /^(sf|scope|ext|why|block|shot|frozen|marked)/.test(id) ? once(id) : boot);
  for (const id of plan.today) results.push([id, await test(id)]);
  if (session > 1) {
    let earlier = pass();
    for (const id of earlierIds(session)) {
      const r = await test(id);
      if (!r.ok) {
        // The same mistake as one of today's (a file that can't run, a server that didn't start) prints once.
        const same = results.some(([, t]) => !t.ok && t.msg === r.msg);
        earlier = fail(same ? r.msg : "Session " + OWNER[id] + "'s " + id + " no longer passes. " + r.msg);
        break;
      }
    }
    results.push(["earlier", earlier]);
  }

  const passed = results.filter(([, r]) => r.ok).length;
  // One mistake can stop several conditions. Its sentence prints once.
  const said = new Set();
  for (const [id, r] of results) {
    const text = r.ok ? r.note : r.msg;
    if (!text || said.has(text)) continue;
    said.add(text);
    sentences.push(id.padEnd(8) + " " + text);
  }

  const flags = [];
  const has = (id) => results.find(([k]) => k === id);
  if (session <= 2) {
    const setup = await setupResult();
    if (!setup.ok) sentences.push("setup    " + setup.msg);
    flags.push("setup=" + (setup.ok ? "ok" : "no"));
  }
  const safe = safeScan();
  if (!safe.ok) sentences.push("safe     " + safe.msg);
  flags.push("safe=" + (safe.ok ? "ok" : "no"));
  const stack = stackCheck();
  if (!stack.ok) sentences.push("stack    " + stack.msg);
  flags.push("stack=" + (stack.ok ? "ok" : "no"));
  if (session === 8 || session === 15) {
    const d = has("depth") ? has("depth")[1] : await once("depth");
    flags.push("depth=" + (d.ok ? "ok" : "no"));
  }
  if (session >= 7) flags.push("spec=" + specFlag(readFeature()));
  const ext = readExtension();
  if (session >= 12) flags.push("ext=" + (ext.key || "none"));
  if (session >= 14) {
    const e2 = ext.key ? await once("e2") : fail("no extension");
    if (!e2.ok && ext.key) sentences.push("e2       " + e2.msg + " No time? Write one line about E2 in section 8 of SPEC.md.");
    flags.push("e2=" + (e2.ok ? "ok" : "no"));
  }
  if (session === 15) {
    // A server that didn't start, or a page that can't run, passes none of them.
    flags.push("clean=" + (has("clean")[1].value || "0/2"));
    flags.push("trouble=" + (has("trouble")[1].value || "0/3"));
  }
  if (session === 16) flags.push("card=" + ((await once("block")).ok && (await once("shot")).ok ? "ok" : "no"));
  if (session >= 14) flags.push("ahead=" + (await aheadCount(ext.key)));
  flags.push("saves=" + (git(["rev-list", "--count", "HEAD"]) || "na"));
  const marker = (readText(".checkpoint") || "").trim();
  flags.push("start=" + (/^cp\d{2}$/.test(marker) ? marker : "own"));

  const total = results.length;
  const status = passed === total ? "PASS" : "PART";
  const body = ["C2C_CHECK", COURSE, "S" + String(session).padStart(2, "0"), "M" + plan.m, status, passed + "/" + total, ...flags].join(" ");
  const line = body + " " + (await lineCode(body, productName));
  for (const s of sentences) console.log(s);
  console.log(line);
}

async function aheadCount(chosen) {
  let n = 0;
  for (const key of Object.keys(EXTENSIONS)) {
    if (key === chosen) continue;
    try {
      if ((await EXT[key].e1()).ok) {
        n++;
        break;
      }
    } catch {
      // not built
    }
  }
  const merges = Number(git(["rev-list", "--merges", "--count", "HEAD"]) || 0);
  if (merges > 0) n++;
  const readme = readText("README.md") || "";
  const m = readme.match(/^## How it fits together\s*\n([\s\S]*?)(\n## |$)/m);
  if (m && (m[1].trim().split("\n").filter((l) => l.trim()).length >= 5 || /!\[/.test(m[1]))) n++;
  return n;
}

const started = Date.now();
try {
  await main();
} finally {
  await server.stop();
  server.cleanup();
  await pages.close();
  if (process.env.C2C_CHECK_TIME) console.log("(check took " + ((Date.now() - started) / 1000).toFixed(1) + " s)");
}
process.exit(0);
