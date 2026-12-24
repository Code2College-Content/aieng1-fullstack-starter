// The secret scan and the stack check. They print file names only, never what was found.
import fs from "node:fs";
import path from "node:path";
import { ROOT, git, readJson } from "./lib.mjs";

const SECRET = /\b(api[_-]?key|token|secret|password|passwd)\b\s*["']?\s*[:=]\s*["'`][A-Za-z0-9_\-+/]{16,}["'`]/i;
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;
const PHONE = /(\(\d{3}\)\s?|\b\d{3}[-.\s])\d{3}[-.\s]\d{4}\b/;
const PERSONAL_DIRS = ["theme/", "options/", "showcase/", "server/seed.js"];

export function safeScan() {
  const tracked = (git(["ls-files"]) || "").split("\n").filter(Boolean);
  for (const file of tracked) {
    if (/(^|\/)\.env(\.|$)/.test(file)) return { ok: false, msg: file + " is saved in your repository. A .env file never goes in the product." };
    if (file.startsWith("node_modules/") || file.includes("/node_modules/")) return { ok: false, msg: "node_modules is saved in your repository. Remove it from Git; the ignore file lists it." };
    if (/\.db$/.test(file)) return { ok: false, msg: file + " is saved in your repository. The database file stays out; npm run db:reset makes it again." };
  }
  for (const file of tracked) {
    if (!/\.(js|jsx|mjs|json|md|sql|txt|html|css|ya?ml)$/.test(file) || file.startsWith("ref/") || file.startsWith("check/")) continue;
    const full = path.join(ROOT, file);
    if (!fs.existsSync(full)) continue;
    const text = fs.readFileSync(full, "utf8");
    if (SECRET.test(text)) return { ok: false, msg: file + " looks like it holds a key, token or password. Take it out." };
    if (PERSONAL_DIRS.some((d) => file.startsWith(d)) && (EMAIL.test(text) || PHONE.test(text)))
      return { ok: false, msg: file + " holds something shaped like an email address or a phone number. Nothing real about a person goes in the product." };
  }
  return { ok: true };
}

const ALLOWED = {
  ".": ["jsdom"],
  client: ["react", "react-dom", "react-router", "vite", "@vitejs/plugin-react"],
  server: ["express", "better-sqlite3"],
};
const ALL = new Set(Object.values(ALLOWED).flat());

function walk(dir, out) {
  const full = path.join(ROOT, dir);
  if (!fs.existsSync(full)) return out;
  for (const entry of fs.readdirSync(full, { withFileTypes: true })) {
    if (["node_modules", "data", "dist"].includes(entry.name)) continue;
    const rel = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(rel, out);
    else out.push(rel);
  }
  return out;
}

export function stackCheck() {
  for (const [dir, allowed] of Object.entries(ALLOWED)) {
    const pkg = readJson(path.join(dir, "package.json"));
    if (!pkg) continue;
    for (const field of ["dependencies", "devDependencies", "optionalDependencies", "peerDependencies"]) {
      for (const name of Object.keys(pkg[field] || {})) {
        if (!allowed.includes(name)) return { ok: false, msg: name + " in " + path.join(dir, "package.json") + " isn't on STACK.md. Say no to it and remove it." };
      }
    }
  }
  const files = [...walk("client/src", []), ...walk("server", [])];
  for (const file of files) {
    if (/\.tsx?$/.test(file)) return { ok: false, msg: file + " is TypeScript. This product is JavaScript (STACK.md)." };
    if (!/\.(js|jsx|mjs)$/.test(file)) continue;
    const text = fs.readFileSync(path.join(ROOT, file), "utf8");
    for (const m of text.matchAll(/(?:import\s[^"'`]*?from\s*|import\s*\(\s*|require\s*\(\s*)["']([^"']+)["']/g)) {
      const spec = m[1];
      if (spec.startsWith(".") || spec.startsWith("/") || spec.startsWith("node:")) continue;
      const name = spec.startsWith("@") ? spec.split("/").slice(0, 2).join("/") : spec.split("/")[0];
      if (!ALL.has(name)) return { ok: false, msg: file + " imports " + name + ", which isn't on STACK.md." };
    }
  }
  return { ok: true };
}
