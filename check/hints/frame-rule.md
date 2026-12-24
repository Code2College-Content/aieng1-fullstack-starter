# Your hint sheet: A rule

"A [request] can be sent for [an item] only while its amount is above 0, and the product says why when it can't."

## SF1, session 10

**File:** `client/src/components/Card.jsx`

**1. Finished lines for the top of the file.** The second one takes the place of the line that starts the same way. Save. The page should look the same.

```jsx
import { Link } from "react-router";
import { numberText, imageUrl, theme } from "../lib/theme.js";
```

**2. Where yours goes:** under the amount line, above the Save button.

**3. The shape, on a song.** Read it as: is it over 5 minutes? This, otherwise that.

```jsx
{song.minutes > 5 ? (
  <p>Long song</p>
) : (
  <Link to={"/song?id=" + song.id}>Open</Link>
)}
```

**Your words:** `item.amount`, `theme.none_word` ("[none word]"), `theme.nouns.request_button` ("[request button]") and the address `"/send?item=" + item.id`. Give the first one `className="none"` and the link `className="request"`, and they get their look.

**Check first:** record 21 on the home page shows "[none word]" and no button. The card before it still has its button.

## SF2, session 11

**File:** `server/routes.js`, in the `POST /api/messages` route. The page alone isn't enough, because a request can reach your route without the page.

Run these three before you change anything, and again after:

```
npm run sql "SELECT COUNT(*) FROM messages"
npm run try POST /api/messages '{"display_name":"Sam","message":"hi","item_id":21}'
npm run sql "SELECT COUNT(*) FROM messages"
```

It works when the middle one says 400 Bad Request with your sentence, and both counts are the same.

## SF3, session 11

No new code. Your card reads the amount from the database.

```
npm run sql "UPDATE items SET amount = 1 WHERE id = 21"
```

Reload. The button is back on record 21. Then put it back:

```
npm run sql "UPDATE items SET amount = 0 WHERE id = 21"
```

## The edge, session 12

Record 12 has exactly 1. What should happen when somebody sends [a request] for it?

A finished section 6 for this feature is in `hints/sample-spec.md`.
