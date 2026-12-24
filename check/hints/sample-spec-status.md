## 6. My signature feature (session 7)
Frame: A status
In one sentence: Each [item] shows a label worked out from its data, and the label changes when the data does.

| # | Criterion | How I'll check it | Status |
|---|---|---|---|
| SF1 | Every [item] whose amount is 1, 2 or 3 shows "[status word]" on its card | Look at records 3, 6 and 12 on the home page | |
| SF2 | [An item] whose amount is 0 or 4 doesn't show the label | Look at records 21 and 18 on the home page | |
| SF3 | When I change record 21's amount to 2 in the database, its label shows after a reload | `npm run sql "UPDATE items SET amount = 2 WHERE id = 21"`, reload, then put it back with `npm run sql "UPDATE items SET amount = 0 WHERE id = 21"` | |

Out of scope for this feature: more than one label, a label the visitor can change from the page.
