# Your hint sheet: extension C, A numbers page

E1: `GET /api/stats` returns the number of [items], the number of [requests] and the count in each category, all from SQL.
E2: a Numbers page at `/numbers` shows them and changes when a [request] is sent.

## E1, the first half: one count

**File:** `server/routes.js`, at the S14 comment near the end.

**The shape, a different count.** Song Night counts its songs over 5 minutes:

```js
router.get("/api/long", (req, res) => {
  const long = db.prepare("SELECT COUNT(*) AS n FROM songs WHERE minutes > 5").get().n;
  res.json({ long });
});
```

**Yours:** count every row in `items`, at the address `/api/stats`. `get()` gives back one row, and `.n` is the number in it.

**Check it:** both say the same number.

```
npm run try GET /api/stats
npm run sql "SELECT COUNT(*) FROM items"
```

## E1, the other half: two more counts

**File:** `server/routes.js`, the same route.

Add the number of rows in `messages`, and the count in each category. You wrote the second one in session 13, for `/api/items/counts`. Send all three back in the one `res.json({ })`.

**Check it:** `npm run try GET /api/stats`, send a [request] from your page, then run it again. The number of messages went up by one and nothing else moved.

## E2, if you have time

**Files:** `client/src/App.jsx` and `client/src/pages/Numbers.jsx`

1. In `App.jsx`, import `Numbers` from `./pages/Numbers.jsx`. Add a `Route` under the one for `/send`, with the path `/numbers`.
2. In `Numbers.jsx`, import `useStats` from `../lib/useStats.js`. It ships finished and works like `useItems`: `const { stats, status } = useStats();`
3. Show the numbers only when `status` is `"ready"`. Before that, `stats` is empty.

**Check it:** open `/numbers`, send a [request], open `/numbers` again. The number of messages went up by one.
