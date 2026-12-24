import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Database from "better-sqlite3";
import { dbPath, serverDir } from "./paths.js";
import { loadItems } from "./items.js";

// npm run db:reset: builds your database again from server/schema.sql, your option and your own records.
// The new database is built in its own file first. The old one is only replaced when that worked.
export function resetDb(file, items = loadItems()) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const fresh = file + ".new";
  removeDb(fresh);
  const db = new Database(fresh);
  try {
    db.exec(fs.readFileSync(path.join(serverDir, "schema.sql"), "utf8"));
    const insert = db.prepare(
      "INSERT INTO items (id, name, blurb, category, amount, image) VALUES (?, ?, ?, ?, ?, ?)"
    );
    db.transaction(() => {
      for (const item of items) {
        try {
          insert.run(item.id, item.name, item.blurb || "", item.category, item.amount, item.image || null);
        } catch (error) {
          throw new Error('The record "' + item.name + '" didn\'t fit in the items table: ' + error.message);
        }
      }
    })();
    const after = path.join(serverDir, "after-seed.sql");
    if (fs.existsSync(after)) db.exec(fs.readFileSync(after, "utf8"));
  } catch (error) {
    db.close();
    removeDb(fresh);
    throw error;
  }
  db.close();
  removeDb(file);
  fs.renameSync(fresh, file);
  return items.length;
}

function removeDb(file) {
  for (const end of ["", "-journal", "-wal", "-shm"]) {
    fs.rmSync(file + end, { force: true });
  }
}

// npm run dev asks this before it starts the API. The answer is yes when there's no items table, or
// when no message was ever sent and the item names aren't the ones in theme/ any more.
// A database that has held a message is never touched.
export function needsBuild(file, items) {
  if (!fs.existsSync(file)) return true;
  let db;
  try {
    db = new Database(file, { readonly: true });
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all().map((row) => row.name);
    const messages = tables.includes("messages");
    if (messages && db.prepare("SELECT COUNT(*) AS n FROM messages").get().n > 0) return false;
    if (!messages || !tables.includes("items")) return true;
    if (db.prepare("SELECT seq FROM sqlite_sequence WHERE name = 'messages'").get()?.seq > 0) return false;
    const names = db.prepare("SELECT name FROM items ORDER BY id").all().map((row) => row.name);
    return JSON.stringify(names) !== JSON.stringify(items.map((item) => item.name));
  } catch (error) {
    return error.code === "SQLITE_NOTADB";
  } finally {
    if (db) db.close();
  }
}

// True when an API that is still running has this database open (server/index.js leaves a note).
export function apiIsRunning(file) {
  let pid;
  try {
    pid = Number(fs.readFileSync(file + ".running", "utf8"));
  } catch {
    return false;
  }
  if (!Number.isInteger(pid) || pid <= 0 || pid === process.pid) return false;
  try {
    process.kill(pid, 0);
  } catch (error) {
    if (error.code !== "EPERM") return false;
  }
  // Windows hands out old process ids again, so there the id must still belong to Node.
  if (process.platform !== "win32") return true;
  const list = spawnSync("tasklist", ["/FI", "PID eq " + pid, "/FO", "CSV", "/NH"], { encoding: "utf8", windowsHide: true });
  return /^"node\.exe"/im.test(list.stdout || "");
}

// Run by itself (npm run db:reset), not imported. Windows may spell the same path with other capitals.
if (process.argv[1] && path.resolve(process.argv[1]).toLowerCase() === fileURLToPath(import.meta.url).toLowerCase()) {
  const ifNeeded = process.argv.includes("--if-needed");
  const running = apiIsRunning(dbPath);
  if (running && ifNeeded) process.exit(0);
  if (running || (!ifNeeded && apiIsRunning(path.join(path.dirname(dbPath), "dev")))) {
    console.log("Your app is running, so the database wasn't reset.");
    console.log("Stop the app with Ctrl+C in its terminal, run npm run db:reset again, then npm run dev.");
    process.exit(1);
  }
  try {
    const items = loadItems();
    if (!ifNeeded || needsBuild(dbPath, items)) {
      const count = resetDb(dbPath, items);
      const many = count + (count === 1 ? " item" : " items");
      console.log(ifNeeded ? "Your database is built: " + many + "." : "Database reset: " + many + ", 0 messages.");
    }
  } catch (error) {
    console.error(error.message);
    if (ifNeeded) console.error("Your database wasn't touched. Fix it and save, and the app tries again by itself.");
    else console.error("Your database wasn't touched. Fix it, then run npm run db:reset again.");
    process.exit(1);
  }
}
