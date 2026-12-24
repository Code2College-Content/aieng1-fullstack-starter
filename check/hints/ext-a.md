# Your hint sheet: extension A, Change and remove

E1: `DELETE /api/messages/:id` removes the row and answers 204, and the page's list of sent [requests] updates with no reload.
E2: `PUT /api/messages/:id` changes the message and refuses a blank one with 400.

## E1, the server half

**File:** `server/routes.js`, at the S14 comment near the end.

**The shape, a different job.** Song Night drops every request for one song:

```js
router.delete("/api/requests/song/:songId", (req, res) => {
  db.prepare("DELETE FROM requests WHERE song_id = ?").run(Number(req.params.songId));
  res.status(204).end();
});
```

**Yours:** the table is `messages`, and the address is `/api/messages/` and then the id. Exactly one row should go. Which column belongs to one message only? 204 means done, with nothing to send back.

**Check it:** send a message from your page, find its id, then put that id at the end of the second command.

```
npm run sql "SELECT id, message FROM messages"
npm run try DELETE /api/messages/
```

It works when that one row is gone and the others are still there.

## E1, the other half

**File:** `client/src/pages/Send.jsx`

A Remove button beside each message, and a function that sends the DELETE. The function goes inside `Send`, under `load`. When the DELETE has answered it runs `load()`, which asks the server for the list again. That's why the page changes with no reload.

A button that hands over one row looks like this. It's Song Night's played button:

```jsx
<button type="button" onClick={() => markPlayed(song.id)}>
  Played
</button>
```

The arrow matters. Without it, `markPlayed` runs for every song as the page opens.

**Check it:** send two messages and press Remove on one. That one goes, the other stays, and you didn't reload.

## E2, if you have time

Copy your DELETE route and make it `router.put`. Put your message check from session 11 in it, and use `UPDATE messages SET message = ? WHERE id = ?`. Answer with `getMessage(id)`.
