# The collection app

## Showcase
**<title>**: <one sentence: what it does and who it's for>

Option: <option>. Signature feature: <sentence>. Extension: <name>.

Two things I caught or checked:

1. <thing 1>
2. <thing 2>

Ship List: <n> of 8.

## Start it from a clean copy

You need VS Code, Git and Node 22.22 or newer (the LTS from nodejs.org) on your laptop. Open this project in VS Code, and in the terminal type `npm run dev`.

The first time on a computer it gets the packages the app needs, which takes about a minute. Then it starts the page and the API together, and your page opens in your browser at http://localhost:5173. The page's address plus `/api/health` shows `{"ok":true}`.

In a codespace? It already has Node 24. Type the same `npm run dev`, then open the page from the notice that pops up (port 5173).

`npm run dev` builds the database by itself the first time. `npm run db:reset` builds it again from your theme and your own records, any time. It deletes every saved message, and it only runs while the app is stopped, so press Ctrl+C first.

`npm run dev` keeps its terminal busy. Open a second terminal with + for the other commands. In a codespace it stops by itself after 60 minutes with no changed file, so a forgotten codespace doesn't use up your hours.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Starts the page and the API. The first time on a computer it gets the packages first |
| `npm run ready` | Checks this computer before session 1: Node and the packages, the app, your own copy, Git's name for your saves, saving to GitHub and the folder |
| `npm run check s04` | Runs the session check for that session and prints the line to paste |
| `npm run option a` | Puts option a, b or c into `theme/` and keeps the names and blurbs in your `mine.json` |
| `npm run save "what I did"` | Saves your work: stages, commits and pushes. When GitHub has a save this computer doesn't, it brings that in first. `npm run save v1` also tags version 1, and `npm run save v2` version 2 |
| `npm run sql "SELECT * FROM items"` | Runs one statement on your database |
| `npm run try GET /api/items` | Sends one request to your API and prints the status and what came back |
| `npm run call countLabel 3 bus` | Runs one function from `client/src/lib/labels.js` and prints what it gives |
| `npm run db:reset` | Builds the database again from `server/schema.sql` and your theme, and deletes every message. Stop the app first |
| `npm run checkpoint s05` | Only for an app that won't run. Replaces `client` and `server` with our sample for that session. Your own work is kept on a side branch |

## What's where

`client` holds the pages a visitor sees. `server` holds the program that answers requests. `theme` holds your data. `SPEC.md` is what the product must do, and `STACK.md` is what it may be built with.
