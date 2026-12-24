# Your hint sheet: A view

"I can filter the products by category, and the page says how many match."

## SF1, session 10

**File:** `client/src/pages/Home.jsx`

**1. Finished lines for the top of the file:**

```jsx
import { useState } from "react";
import CategoryPicker from "../components/CategoryPicker.jsx";
```

**2. A finished line inside `Home`, above `return`.** It holds the category the visitor picked.

```jsx
const [picked, setPicked] = useState("All");
```

**3. A finished line inside `main`, above your loop.** Save. A menu shows, and picking does nothing yet.

```jsx
<CategoryPicker picked={picked} onPick={setPicked} />
```

**4. Now yours, two things.** First the choice, right under the `useState` line. The shape, on songs:

```jsx
const shown = mood === "All" ? songs : songs.filter((song) => song.mood === mood);
```

Python would say `[s for s in songs if s.mood == mood]`. Then make your loop go over `shown`.

**Your words:** `picked`, `items`, `item.category`.

**Check first:** pick a category and read the category on every card. Pick All and they're all back.

## SF2, session 11

**File:** `client/src/pages/Home.jsx`. The line goes under the menu, above the loop.

Pick a category, count its cards by hand, then read the line. It works when both say the same number, for every category and for All. `shown.length` is how many match.

## SF3, session 11

One line, under the one from SF2:

```jsx
{shown.length === 0 && (<p>No matches</p>)}
```

To see it, add `"Test"` to the categories in `theme/theme.json` and save. Pick Test on your page. Then take it out again and save.

## The edge, session 12

Pick the category of record 21 and read your line. Then count that category in the table with `npm run sql`. Do they agree?

A finished section 6 for this feature is in `hints/sample-spec-view.md`.
