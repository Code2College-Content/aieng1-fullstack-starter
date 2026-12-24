import fs from "node:fs";
import path from "node:path";
import { createApp } from "./app.js";
import { dbPath } from "./paths.js";

const port = Number(process.env.PORT || 3001);
// 127.0.0.1 is this computer only. Your page reaches the API through /api, so nothing else needs to.
createApp().listen(port, "127.0.0.1", () => {
  fs.writeFileSync(runningNote, String(process.pid));
  console.log("API ready on port " + port);
});

// While the API runs it holds your database open. This note tells npm run db:reset to wait
// until you stop the app, so the API never keeps reading a database that was deleted. It's written
// once the port is this API's, so an API that can't get the port leaves another one's note alone.
const runningNote = dbPath + ".running";
fs.mkdirSync(path.dirname(runningNote), { recursive: true });
function clearNote() {
  try {
    if (fs.readFileSync(runningNote, "utf8") === String(process.pid)) fs.rmSync(runningNote, { force: true });
  } catch {
    // already gone
  }
}
process.on("exit", clearNote);
for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) {
  process.on(signal, () => process.exit(0));
}
