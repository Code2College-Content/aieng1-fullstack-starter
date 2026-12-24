// npm run try GET /api/items, or npm run try POST /api/messages '{"display_name":"Sam", ...}'
// Sends one request to your running API and prints the status and the body.
// A list prints its row count beside the status, then one line a row. Of a long list you see the
// first 5 rows and the last 2.
let [method = "", path = "", body] = process.argv.slice(2);
// Git Bash on Windows can turn /api/items into C:/Program Files/Git/api/items. What you typed starts at /api.
if (process.platform === "win32" && /^[A-Za-z]:[\\/]/.test(path)) {
  const typed = path.replace(/\\/g, "/").match(/\/api([/?].*)?$/);
  if (typed) path = typed[0];
}
if (!method || !path.startsWith("/")) {
  console.log("Use it like this: npm run try GET /api/items");
  process.exit(1);
}
const port = process.env.PORT || 3001;
const options = { method: method.toUpperCase(), headers: {} };
if (body !== undefined) {
  options.headers["Content-Type"] = "application/json";
  options.body = body;
}
try {
  const response = await fetch("http://127.0.0.1:" + port + encodeURI(path), options);
  const text = await response.text();
  const status = response.status + " " + response.statusText;
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    // not JSON: the text prints as it came
  }
  if (Array.isArray(data)) {
    console.log(status + ", " + data.length + (data.length === 1 ? " row" : " rows"));
    const rows = data.map((row) => JSON.stringify(row));
    if (rows.length > 10) rows.splice(5, rows.length - 7, "... and " + (rows.length - 7) + " more ...");
    for (const row of rows) console.log(row);
  } else {
    console.log(status);
    console.log(data === undefined ? text : JSON.stringify(data, null, 2));
  }
} catch {
  console.log("No answer from your API. Is npm run dev running?");
  process.exitCode = 1;
}
