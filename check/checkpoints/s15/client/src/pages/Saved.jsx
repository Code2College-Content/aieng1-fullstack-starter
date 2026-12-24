import { Link } from "react-router";
import { nouns, theme } from "../lib/theme.js";

// Your saved list. It ships working.
export default function Saved({ saved, onRemove }) {
  if (saved.length === 0) {
    return (
      <main className="page">
        <h2>{nouns.saved_list}</h2>
        <p>{theme.empty_message}</p>
        <Link to="/">Back to all the {nouns.item}s</Link>
      </main>
    );
  }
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
