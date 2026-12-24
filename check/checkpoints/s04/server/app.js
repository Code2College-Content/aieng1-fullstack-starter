import express from "express";
import { router } from "./routes.js";

// The Express app. It ships working. Your routes are in routes.js.
export function createApp() {
  const app = express();
  app.use(express.json());
  app.use(router);
  app.use((error, req, res, next) => {
    if (error.type === "entity.parse.failed") {
      res.status(400).json({ error: "That request body isn't valid JSON." });
      return;
    }
    console.error(error);
    res.status(500).json({ error: "Something went wrong on the server." });
  });
  return app;
}
