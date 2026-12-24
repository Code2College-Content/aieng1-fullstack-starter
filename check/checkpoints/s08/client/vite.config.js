import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { jsonMistake } from "../server/json.js";

// A missing comma in theme/ is the most common slip. This says which file and which line, on the page
// and in the app terminal.
const themeFiles = {
  name: "theme-files",
  enforce: "pre",
  transform(code, id) {
    const name = (id.split("?")[0].match(/\/theme\/(\w+\.json)$/) || [])[1];
    const mistake = name && jsonMistake(code, "theme/" + name);
    if (mistake) this.error(mistake);
  },
};

// One address, one port: every request that starts with /api goes on to your API server.
export default defineConfig({
  plugins: [themeFiles, react()],
  publicDir: "../theme",
  server: {
    port: 5173,
    strictPort: true,
    fs: { allow: [".."] },
    proxy: { "/api": "http://127.0.0.1:3001" },
  },
});
