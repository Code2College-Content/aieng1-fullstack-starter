-- Your tables. npm run db:reset builds the database from this file and your theme.
CREATE TABLE items (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  blurb TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL,
  amount INTEGER NOT NULL DEFAULT 0,
  image TEXT
);

CREATE TABLE messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  display_name TEXT NOT NULL,
  message TEXT NOT NULL,
  item_id INTEGER NOT NULL REFERENCES items(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX messages_item_id ON messages (item_id);
