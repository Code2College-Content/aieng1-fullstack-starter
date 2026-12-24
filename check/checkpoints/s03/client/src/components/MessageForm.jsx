import { useState } from "react";
import { nouns } from "../lib/theme.js";

// The form a visitor sends. It ships working. Its route is in server/routes.js.
// When a send fails, the words stay in the box and a line under it says so.
export default function MessageForm({ items, startItem, onSent }) {
  const [displayName, setDisplayName] = useState("");
  const [message, setMessage] = useState("");
  const [itemId, setItemId] = useState(startItem || "");
  const [error, setError] = useState("");
  const chosen = itemId || (items.length > 0 ? String(items[0].id) : "");

  async function onSubmit(event) {
    event.preventDefault();
    try {
      const response = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ display_name: displayName, message, item_id: Number(chosen) }),
      });
      if (!response.ok) {
        // S15 step 2: the next line becomes the server's own sentence
        setError("That didn't send.");
        return;
      }
      setError("");
      setMessage("");
      onSent();
    } catch {
      setError("That didn't send.");
    }
  }

  return (
    <form className="message-form" onSubmit={onSubmit}>
      <label>
        A made up display name
        <input name="display_name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
      </label>
      <label>
        Which {nouns.item}
        <select name="item_id" value={chosen} onChange={(e) => setItemId(e.target.value)}>
          {items.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Your {nouns.request}
        <textarea name="message" value={message} onChange={(e) => setMessage(e.target.value)} />
        {error && <span className="trouble">{error}</span>}
      </label>
      <button type="submit">Send</button>
    </form>
  );
}
