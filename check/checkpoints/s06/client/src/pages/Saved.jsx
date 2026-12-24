import { nouns } from "../lib/theme.js";

// Your saved list. It ships working.
export default function Saved({ saved, onRemove }) {
  // S15 step 1: when nothing is saved, show your option's empty sentence and a link back to the items.
  return (
    <main className="page">
      <h2>{nouns.saved_list}</h2>
      <ul className="saved-list">
        {saved.map((item) => (
          <li key={item.id}>
            <span>{item.name}</span>
            <button type="button" onClick={() => onRemove(item.id)}>
              Remove
            </button>
          </li>
        ))}
      </ul>
    </main>
  );
}
