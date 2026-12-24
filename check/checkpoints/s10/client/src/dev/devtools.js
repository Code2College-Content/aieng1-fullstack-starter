// Development only. Never part of what a visitor sees, and never edited by you.
// 1. Records errors and the last API request, for the strip at the bottom of the page. It counts what
//    the console prints, and errors from a press or from an async function.
// 2. The fail switch: add ?fail=items to the page's address and every request to /api/items
//    fails the way a stopped server would.
const state = { errors: 0, lastError: "", last: "", listeners: new Set() };

function notify() {
  for (const listener of state.listeners) listener();
}

export function devSnapshot() {
  return { errors: state.errors, lastError: state.lastError, last: state.last };
}

// The first line of an error, in its own words. console.error can get an Error, or a sentence
// with %s in it and the missing words after it.
function firstLine(args) {
  const error = args.find((arg) => arg && typeof arg === "object" && typeof arg.message === "string");
  let text = error ? error.message : String(args[0]);
  if (!error) {
    const rest = args.slice(1);
    text = text.replace(/%[sdifoOc]/g, () => (rest.length ? String(rest.shift()) : ""));
    text = [text, ...rest].join(" ");
  }
  return text.split("\n")[0].trim().slice(0, 160);
}

function countError(...args) {
  state.errors += 1;
  state.lastError = firstLine(args);
  notify();
}

export function subscribeDev(listener) {
  state.listeners.add(listener);
  return () => state.listeners.delete(listener);
}

export function installDevTools(win) {
  if (win.__c2cDevTools) return;
  win.__c2cDevTools = true;
  const realFetch = win.fetch.bind(win);
  win.fetch = async (input, init) => {
    const url = typeof input === "string" ? input : input.url;
    const method = ((init && init.method) || "GET").toUpperCase();
    const path = new URL(url, win.location.href).pathname;
    const fail = new URLSearchParams(win.location.search).get("fail");
    if (fail && path.startsWith("/api/" + fail)) {
      state.last = method + " " + path + " failed";
      notify();
      throw new TypeError("Failed to fetch");
    }
    try {
      const response = await realFetch(input, init);
      state.last = method + " " + path + " " + response.status;
      notify();
      return response;
    } catch (error) {
      state.last = method + " " + path + " failed";
      notify();
      throw error;
    }
  };
  const realError = win.console.error.bind(win.console);
  win.console.error = (...args) => {
    countError(...args);
    realError(...args);
  };
  win.addEventListener("error", (event) => countError(event.error || event.message || "Unknown error"));
  win.addEventListener("unhandledrejection", (event) => countError(event.reason));
}
