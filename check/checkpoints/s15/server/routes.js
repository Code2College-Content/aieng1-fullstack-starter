import { Router } from "express";
import { db, getMessage } from "./db.js";
import { loadItems } from "./items.js";

export const router = Router();

router.get("/api/health", (req, res) => {
  res.json({ ok: true });
});

// Every item, read from the items table.
router.get("/api/items", (req, res) => {
  const rows = db.prepare("SELECT * FROM items ORDER BY id").all();
  res.json(rows);
});

// This route ships working. It reads every sent message from the messages table.
router.get("/api/messages", (req, res) => {
  const rows = db.prepare("SELECT * FROM messages ORDER BY id").all();
  res.json(rows);
});

router.post("/api/messages", (req, res) => {
  const { item_id } = req.body;
  const message = String(req.body.message || "").trim();
  if (message.length < 1 || message.length > 200) {
    return res.status(400).json({ error: "Write a message of 1 to 200 characters." });
  }
  const display_name = String(req.body.display_name || "").trim();
  if (display_name.length < 1 || display_name.length > 40) {
    return res.status(400).json({ error: "Write a display name of 1 to 40 characters." });
  }
  const item = db.prepare("SELECT amount FROM items WHERE id = ?").get(item_id);
  if (item && item.amount === 0) {
    return res.status(400).json({ error: "None are left of that one, so nothing can be sent about it right now." });
  }
  const info = db
    .prepare("INSERT INTO messages (display_name, message, item_id) VALUES (?, ?, ?)")
    .run(display_name, message, item_id);
  res.status(201).json(getMessage(info.lastInsertRowid));
});

// The items in one category. The statement is fixed; the name is passed beside it.
router.get("/api/items/category/:name", (req, res) => {
  res.json(db.prepare("SELECT * FROM items WHERE category = ?").all(req.params.name));
});

// How many items are in each category, counted by the database.
router.get("/api/items/counts", (req, res) => {
  const rows = db.prepare("SELECT category, COUNT(*) AS count FROM items GROUP BY category").all();
  res.json(rows);
});

// Extension a, E1: take back a sent message.
router.delete("/api/messages/:id", (req, res) => {
  db.prepare("DELETE FROM messages WHERE id = ?").run(Number(req.params.id));
  res.status(204).end();
});

// Extension a, E2: change a sent message. A blank one is refused.
router.put("/api/messages/:id", (req, res) => {
  const message = String(req.body.message || "").trim();
  if (message.length < 1 || message.length > 200) {
    return res.status(400).json({ error: "Write a message of 1 to 200 characters." });
  }
  const id = Number(req.params.id);
  const info = db.prepare("UPDATE messages SET message = ? WHERE id = ?").run(message, id);
  if (info.changes === 0) {
    return res.status(404).json({ error: "There's no message with that id." });
  }
  res.json(getMessage(id));
});
