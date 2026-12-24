# Your hint sheet: A status

"Each [item] shows a label worked out from its data, and the label changes when the data does."

## SF1, session 10

**Files:** `client/src/lib/labels.js` first, then `client/src/components/Card.jsx`

**1. Write `isLow` at the end of `labels.js` and save.** It comes first, because the card can't load until `isLow` is there. It's true for 1, 2 and 3 only. The shape, on a song:

```js
export function isLong(minutes) {
  return minutes > 5;
}
```

Two questions in one line? `&&` means and. Try it in your terminal:

```
npm run call isLow 3
npm run call isLow 0
```

**2. Finished lines for the top of `Card.jsx`.** The second one takes the place of the line that starts the same way. Save. The page should look the same.

```jsx
import { isLow } from "../lib/labels.js";
import { numberText, imageUrl, theme } from "../lib/theme.js";
```

**3. Where the label goes:** under the amount line, above the Save button. The shape, on a song:

```jsx
{isLong(song.minutes) && (<p className="status">Long song</p>)}
```

**Your words:** `isLow(item.amount)` and `theme.status_word` ("[status word]").

**Check first:** records 3, 6 and 12 on the home page show the label.

## SF2, session 11

No new code. Records 21 and 18 have 0 and 4, and neither shows the label. Does record 21 show it? Then `isLow` asks for 3 or fewer, and 0 is fewer than 3.

So in session 11 you use a line of the contract in its place: `item_id` has to be the id of [an item] that exists. If it isn't, 400 and a sentence.

**File:** `server/routes.js`, in the `POST /api/messages` route. Run these three before you change anything, and again after:

```
npm run sql "SELECT COUNT(*) FROM messages"
npm run try POST /api/messages '{"display_name":"Sam","message":"hi","item_id":999}'
npm run sql "SELECT COUNT(*) FROM messages"
```

It works when the middle one says 400 Bad Request with your sentence, and both counts are the same.

## SF3, session 11

No new code. Your card reads the amount from the database.

```
npm run sql "UPDATE items SET amount = 2 WHERE id = 21"
```

Reload. Record 21 shows the label. Then put it back:

```
npm run sql "UPDATE items SET amount = 0 WHERE id = 21"
```

## The edge, session 12

Record 6 has exactly 3 and record 18 has 4. What should each card show?

A finished section 6 for this feature is in `hints/sample-spec-status.md`.
