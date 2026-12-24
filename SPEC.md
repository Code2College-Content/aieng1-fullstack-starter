# SPEC: <product name>

Course: AI Engineering I: Full Stack Web
Option: <the option you pick in session 2>

## 1. Problem
People who want [items] need one place to see what's there, keep a short list of the ones they like, and send a [request]. Right now that is a list in somebody's notes.

## 2. Users
A visitor who arrives knowing nothing, wants to look through the [items], keep a few, and send one [request]. There are no accounts.

## 3. Inputs and outputs
In: the [items] in the database (loaded from the theme data), the visitor's clicks, and one form with a display name, a message of 1 to 200 characters and the [item] it is about. Out: the pages, JSON from the API, and rows in the `messages` table. The data lives in one SQLite file in the workspace.

The contract of the form's route:

```
Route          POST /api/messages
Goes in        { "display_name": text, "message": text, "item_id": number }
               display_name: a made up name, 1 to 40 characters
               message: 1 to 200 characters
               item_id: the id of [an item] that exists
Comes back     201 and the saved row, with its new id and created_at
A bad request  400 and { "error": "a sentence that says what to fix" }
               Nothing is saved
```

## 4. Acceptance criteria, version 1 (provided, don't edit)

| # | Criterion | How to check it | Milestone | Status |
|---|---|---|---|---|
| AC1 | It starts with npm run dev, the command in the README, and the browser console shows no errors | Run it, then read the strip at the bottom of the page (or open the browser console) | M1 | |
| AC2 | The home page shows one card for every [item] in my data, all from the same card component | Count the cards, count the records | M2 | |
| AC3 | When I add or remove a record in my data, the page follows with no code change | Add one record to `mine.json` and reload (from session 8: run `npm run db:reset` first) | M2 | |
| AC4 | I can put [an item] on my [saved list] and take it off, and the count in the header is always right | Save two, remove one, read the count | M3 | |
| AC5 | The page gets its [items] from my own API at `GET /api/items`, shows "Loading" while it waits and a message if it fails | Open the page's address plus `/api/items` in a tab; then add `?fail=items` to the page's address and reload | M3 | |
| AC6 | Sending the form does what the contract in section 3 says: a good [request] gets 201 and comes back with its id | Send the form. Then `npm run try POST /api/messages` with a good body | M4 | |
| AC7 | `GET /api/items` reads from my SQLite database, not from a file | Add a row with `npm run sql`, reload the page | M4 | |
| AC8 | A [request] I sent is still in the table after I restart the server | Send it, stop and start the server, run `npm run sql "SELECT * FROM messages"` | M4 | |

## 5. Out of scope (provided)
- Accounts and sign in.
- Payments.
- Putting it on the public internet.
- Changing or deleting saved [requests], unless it is your extension.
- Search and filters, unless it is your signature feature.
- Collecting any real personal information.

## 6. My signature feature (session 7)
Frame:
In one sentence:

| # | Criterion | How I'll check it | Status |
|---|---|---|---|
| SF1 | | | |
| SF2 | | | |
| SF3 | | | |

Out of scope for this feature:

## 7. My extension (session 12)
Name:
E1:
E2:
Why this one:
If I run short I'll ship:

## 8. Notes at the freeze (session 15)
