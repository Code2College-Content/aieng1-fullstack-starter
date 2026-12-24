// npm run call countLabel 0 club: runs one function from client/src/lib/labels.js and prints what it gives.
// Numbers arrive as numbers, everything else as text.
import { pathToFileURL } from "node:url";
import path from "node:path";

const file = path.resolve(import.meta.dirname, "..", "client", "src", "lib", "labels.js");
const [name = "", ...rest] = process.argv.slice(2);

let labels;
try {
  labels = await import(pathToFileURL(file));
} catch (error) {
  const line = (String(error.stack).match(/labels\.js:(\d+)/) || [])[1];
  console.log("labels.js can't run yet: " + error.message + (line ? ". Look at line " + line + "." : "."));
  process.exit(1);
}
const known = Object.keys(labels).filter((key) => typeof labels[key] === "function");
if (!known.includes(name)) {
  console.log("labels.js has " + (known.join(", ") || "no function with export in front of it"));
  process.exit(1);
}
const args = rest.map((text) => (text.trim() !== "" && !Number.isNaN(Number(text)) ? Number(text) : text));
const call = name + "(" + args.map((arg) => JSON.stringify(arg)).join(", ") + ")";
try {
  console.log(call + " gives " + JSON.stringify(labels[name](...args)));
} catch (error) {
  console.log(call + " stopped with an error: " + error.message);
  process.exitCode = 1;
}
