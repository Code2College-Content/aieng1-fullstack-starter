import fs from "node:fs";
import path from "node:path";
import { themeDir } from "./paths.js";
import { jsonMistake } from "./json.js";

function readJson(name) {
  const text = fs.readFileSync(path.join(themeDir, name), "utf8");
  const mistake = jsonMistake(text, "theme/" + name);
  if (mistake) throw new Error(mistake);
  return JSON.parse(text);
}

// Reads your option's records and your own records from theme/, fresh every time.
// It puts them together the way buildProduct does in client/src/lib/theme.js. It doesn't import
// that file, because theme.js loads mine.json as it starts, and one missing comma there would
// stop the whole server.
export function loadItems() {
  const own = readJson("mine.json")
    .records.map((record, index) => ({ ...record, id: 101 + index }))
    .filter((record) => record.name.trim() !== "");
  return [...readJson("items.json").items, ...own];
}
