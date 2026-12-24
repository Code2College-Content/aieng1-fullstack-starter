import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import MessageForm from "../components/MessageForm.jsx";
import { nouns } from "../lib/theme.js";

// The page with your form, and the list of what was sent. It ships working.
// It needs your database, which arrives in session 8.
export default function Send({ items }) {
  const [params] = useSearchParams();
  const [messages, setMessages] = useState([]);
  const [status, setStatus] = useState("loading");

  async function load() {
    try {
      const response = await fetch("/api/messages");
      if (!response.ok) {
        throw new Error("Request failed");
      }
      setMessages(await response.json());
      setStatus("ready");
    } catch {
      setStatus("failed");
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function remove(id) {
    await fetch("/api/messages/" + id, { method: "DELETE" });
    load();
  }

  return (
    <main className="page">
      <h2>Send a {nouns.request}</h2>
      <MessageForm items={items} startItem={params.get("item")} onSent={load} />
      <h3>Sent so far</h3>
      {status === "loading" && <p>Loading</p>}
      {status === "failed" && <p className="trouble">Can't load what was sent right now.</p>}
      {status === "ready" && (
        <ul className="messages">
          {messages.map((row) => (
            <li key={row.id}>
              <strong>{row.display_name}</strong>: {row.message}
              <button type="button" onClick={() => remove(row.id)}>
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
