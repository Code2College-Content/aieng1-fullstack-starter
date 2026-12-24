import { Router } from "express";
import { db, getMessage } from "./db.js";
import { loadItems } from "./items.js";

export const router = Router();

router.get("/api/health", (req, res) => {
  res.json({ ok: true });
});

// Every item, as JSON.
router.get("/api/items", (req, res) => {
  res.json(loadItems());
});

// This route ships working. It reads every sent message from the messages table.
router.get("/api/messages", (req, res) => {
  const rows = db.prepare("SELECT * FROM messages ORDER BY id").all();
  res.json(rows);
});

router.post("/api/messages", (req, res) => {
  // S08 step 2: take display_name, message and item_id from req.body,
  // insert them with three ? placeholders, and answer 201 with getMessage(info.lastInsertRowid).
  res.status(501).json({ error: "Not built yet. That's session 8, step 2." });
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
