import path from "node:path";
import { fileURLToPath } from "node:url";

export const serverDir = path.dirname(fileURLToPath(import.meta.url));
export const rootDir = path.resolve(serverDir, "..");
export const themeDir = path.join(rootDir, "theme");
export const dbPath = process.env.DB_PATH || path.join(serverDir, "data", "app.db");
