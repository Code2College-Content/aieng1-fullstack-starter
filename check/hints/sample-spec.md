## 6. My signature feature (session 7)
Frame: A rule
In one sentence: A [request] can be sent for [an item] only while its amount is above 0, and the product says why when it can't.

| # | Criterion | How I'll check it | Status |
|---|---|---|---|
| SF1 | [An item] whose amount is 0 shows "[none word]" on its card and no [request] button | Find record 21 on the home page | |
| SF2 | `POST /api/messages` for that [item] answers 400 with a message that says why, and saves no row | Count the rows with `npm run sql "SELECT COUNT(*) FROM messages"`, run `npm run try POST /api/messages '{"display_name":"Sam","message":"hi","item_id":21}'`, then count them again | |
| SF3 | When I change that [item]'s amount to 1 in the database, the button is back after a reload | `npm run sql "UPDATE items SET amount = 1 WHERE id = 21"`, reload, then put it back with `npm run sql "UPDATE items SET amount = 0 WHERE id = 21"` | |

Out of scope for this feature: hiding [items], changing the amount from the page.
