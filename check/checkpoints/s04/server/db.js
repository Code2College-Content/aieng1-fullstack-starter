import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { dbPath } from "./paths.js";

// The database helper. It ships working. Your database is one SQLite file in server/data.
fs.mkdirSync(path.dirname(dbPath), { recursive: true });
export const db = new Database(dbPath);

// Reads one saved message back by its id.
export function getMessage(id) {
  return db.prepare("SELECT * FROM messages WHERE id = ?").get(id);
}
