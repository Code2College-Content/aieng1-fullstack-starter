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
  const { display_name, item_id } = req.body;
  const message = String(req.body.message || "").trim();
  if (message.length < 1 || message.length > 200) {
    return res.status(400).json({ error: "Write a message of 1 to 200 characters." });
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

// S13 step 1: UNSAFE ON PURPOSE. This query joins the visitor's text into the SQL.
// You see it work against you in session 13, then you fix it.
router.get("/api/items/category/:name", (req, res) => {
  const sql = "SELECT * FROM items WHERE category = '" + req.params.name + "'";
  res.json(db.prepare(sql).all());
});

// S13 step 2: count your items in each category with COUNT and GROUP BY.
router.get("/api/items/counts", (req, res) => {
  res.json([]);
});

// S14 step 2: your extension's route goes here.
// A, Change and remove: DELETE /api/messages/:id. C, A numbers page: GET /api/stats.
