// The words of the option you picked, for SPEC.md and for the hint sheets in hints/.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// The cards as they are written, with words in square brackets. npm run option fills them in hints/.
export const CARDS = path.join(path.dirname(fileURLToPath(import.meta.url)), "hints");

const article = (word) => (/^[aeiou]/i.test(word) ? "an " : "a ") + word;
const capital = (text) => text[0].toUpperCase() + text.slice(1);

// [item], [an item], [request] and the others become your option's words.
export function fillCard(text, theme) {
  const n = theme.nouns;
  const words = {
    item: n.item,
    items: n.item + "s",
    "an item": article(n.item),
    request: n.request,
    requests: n.request + "s",
    "a request": article(n.request),
    "request button": n.request_button,
    "none word": theme.none_word,
    "status word": theme.status_word,
  };
  let out = text;
  for (const [key, value] of Object.entries(words)) {
    out = out.replaceAll("[" + key + "]", value).replaceAll("[" + capital(key) + "]", capital(value));
  }
  return out;
}

// Writes every card into hints/ with this option's words in it.
export function writeHints(hintsDir, theme) {
  fs.rmSync(hintsDir, { recursive: true, force: true });
  fs.mkdirSync(hintsDir, { recursive: true });
  for (const name of fs.readdirSync(CARDS)) {
    fs.writeFileSync(path.join(hintsDir, name), fillCard(fs.readFileSync(path.join(CARDS, name), "utf8"), theme));
  }
}

// Sections 1 to 5 of SPEC.md, which use words in curly braces.
export function fillSpec(text, theme, productName) {
  const n = theme.nouns;
  const list = n.saved_list.toLowerCase();
  return text
    .replaceAll("{an_item}", article(n.item))
    .replaceAll("my {saved_list}", list.startsWith("my ") ? list : "my " + list)
    .replaceAll("{product}", productName || theme.name)
    .replaceAll("{option}", theme.option_name)
    .replaceAll("{items}", n.item + "s")
    .replaceAll("{item}", n.item)
    .replaceAll("{saved_list}", list)
    .replaceAll("{number}", n.number)
    .replaceAll("{requests}", n.request + "s")
    .replaceAll("{request}", n.request);
}
