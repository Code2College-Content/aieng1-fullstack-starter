# STACK

| Layer | Allowed |
|---|---|
| Language | JavaScript |
| Front end | React (function components and hooks), started with Vite. React Router for pages. Plain CSS with the theme file's color tokens |
| Back end | Node.js 24 with Express |
| Data | SQLite through `better-sqlite3`, one file inside the workspace |
| Saving | Git and GitHub |
| Workspace and assistant | VS Code on your laptop, or a GitHub codespace. GitHub Copilot in the Chat panel |
| Level II only | Written in by the level II course. No new framework, no other database, no hosted service, no key |

Not allowed: TypeScript, a different front end framework, a CSS framework, a hosted database or sign in service, plain HTML with no build step, any package that isn't already in package.json. If your assistant suggests something that isn't on this list, say no and ask again.

Versions are pinned in `package-lock.json`. The session check's own helper, `jsdom`, is in the top `package.json` and is only used by `npm run check`.
