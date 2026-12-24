// npm run checkpoint s05: opens the session 5 checkpoint in place. It's for an app that won't run.
// 1. Looks first. If the checkpoint isn't there, or your app is running, it stops and changes nothing.
// 2. Saves your current work to a side branch named for the checkpoint (nothing is lost).
// 3. Replaces client/ and server/ with the checkpoint. theme/, SPEC.md and README.md stay as they are.
// 4. Writes the marker that makes later check lines say start=cp05.
// 5. From s08 on it makes the tag v1 if you have none, and from s15 on the tag v2. It also builds
//    your database when it needs one. A database that holds messages is kept.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { readExtension, readFeature } from "../check/spec.mjs";
import { gitIdentity, knowsYouNow } from "./setup.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = (process.argv[2] || "").toLowerCase();
const match = arg.match(/^s?(\d{1,2})$/);
const valid = [1, 2, 3, 4, 5, 6, 7, 8, 10, 11, 12, 13, 14, 15, 16];
if (!match || !valid.includes(Number(match[1]))) {
  console.log("Name a working session: npm run checkpoint s05 (there's no checkpoint for sessions 9 and 17).");
  process.exit(1);
}
const n = Number(match[1]);
const nn = String(n).padStart(2, "0");
const git = (args, opts = {}) => execFileSync("git", args, { cwd: root, encoding: "utf8", ...opts }).trim();

// 1. Look before anything changes. The reference repository keeps its checkpoints as tags.
const packed = path.join(root, "check", "checkpoints", "s" + nn);
const isPacked = ["client", "server"].every((dir) => fs.existsSync(path.join(packed, dir)));
if (!isPacked && git(["tag", "--list", "s" + nn]) === "") {
  console.log("The session " + n + " checkpoint isn't there (check/checkpoints/s" + nn + "). Nothing was changed.");
  process.exit(1);
}
if (["dev.running", "app.db.running"].some(isOn)) {
  console.log("Your app is running, so nothing was changed.");
  console.log("Press Ctrl+C in the app terminal, then run npm run checkpoint s" + nn + " again.");
  process.exit(1);
}
// Both commits below carry Git's name for your saves. A new laptop gets it the way npm run save does.
const who = gitIdentity();
if (!who) {
  console.log("Git has no name for your saves on this computer yet, so nothing was changed.");
  console.log("Type npm run ready and fix what it says, then run npm run checkpoint s" + nn + " again.");
  process.exit(1);
}
if (who.isNew) console.log(knowsYouNow(who));

// npm run dev and the API each leave a note with their process id in server/data while they run.
// Windows hands out old process ids again, so there the id must still belong to Node.
function isOn(note) {
  let pid;
  try {
    pid = Number(fs.readFileSync(path.join(root, "server", "data", note), "utf8"));
    if (!Number.isInteger(pid) || pid <= 0) return false;
    process.kill(pid, 0);
  } catch (error) {
    if (error.code !== "EPERM") return false;
  }
  if (process.platform !== "win32") return true;
  const list = spawnSync("tasklist", ["/FI", "PID eq " + pid, "/FO", "CSV", "/NH"], { encoding: "utf8", windowsHide: true });
  return /^"node\.exe"/im.test(list.stdout || "");
}

// 2. Save current work to a side branch without moving your own branch.
const index = path.join(os.tmpdir(), "c2c-cp-index-" + process.pid);
try {
  fs.copyFileSync(path.join(root, ".git", "index"), index);
} catch {
  // a fresh repository has no index yet
}
const env = { ...process.env, GIT_INDEX_FILE: index };
git(["add", "-A"], { env });
const tree = git(["write-tree"], { env });
const head = git(["rev-parse", "HEAD"]);
const side = git(["commit-tree", tree, "-p", head, "-m", "My work before checkpoint s" + nn], { env });
let branch = "before-cp" + nn;
let k = 2;
while (git(["branch", "--list", branch]) !== "") branch = "before-cp" + nn + "-" + k++;
git(["branch", branch, side]);
fs.rmSync(index, { force: true });

// 3. Replace client/ and server/ with the checkpoint.
const keep = new Set(["node_modules", "data"]);
for (const dir of ["client", "server"]) {
  for (const entry of fs.readdirSync(path.join(root, dir))) {
    if (!keep.has(entry)) fs.rmSync(path.join(root, dir, entry), { recursive: true, force: true });
  }
}
if (isPacked) {
  for (const dir of ["client", "server"]) fs.cpSync(path.join(packed, dir), path.join(root, dir), { recursive: true });
} else {
  // The reference repository: Git writes the tag's files itself, the same on Windows as on a Mac.
  git(["restore", "--source", "s" + nn, "--worktree", "--", "client", "server"]);
}

// 4. The marker.
fs.writeFileSync(path.join(root, ".checkpoint"), "cp" + nn + "\n");

// 5. Save the restored state, make the version tags later checks read, and build the database.
git(["add", "-A"]);
if (git(["diff", "--cached", "--name-only"]) !== "") git(["commit", "-q", "-m", "Open the session " + n + " checkpoint"]);
for (const [from, tag] of [[8, "v1"], [15, "v2"]]) {
  if (n >= from && git(["tag", "--list", tag]) === "") {
    git(["tag", tag]);
    console.log("Made the tag " + tag + " on the checkpoint.");
  }
}
if (n >= 8) spawnSync(process.execPath, ["server/seed.js", "--if-needed"], { cwd: root, stdio: "inherit" });

console.log("The session " + n + " checkpoint is open. This is our sample product, not yours. Your theme, SPEC.md and README are still your own.");
console.log("Your own work is safe on the branch " + branch + ".");
console.log("To look at one of your files, name it like this: git show " + branch + ":client/src/pages/Home.jsx");
const feature = readFeature();
if (n >= 10 && !feature.frame && !feature.sentence) {
  console.log("Section 6 of SPEC.md is empty, and the sample has the feature A rule: copy hints/sample-spec.md over section 6.");
}
const extension = readExtension();
if ((n >= 14 && extension.key !== "a") || (n >= 13 && !extension.key)) {
  console.log("The sample has extension A, Change and remove: copy hints/ext-a-spec.md over section 7 of SPEC.md.");
}
console.log("Next: npm run dev in the app terminal, then npm run check " + (n === 15 ? "freeze" : "s" + nn) + " in the other one.");
