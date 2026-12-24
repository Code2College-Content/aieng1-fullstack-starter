import { useEffect, useState } from "react";

// The loader that asks your API for your items. It ships finished. You use it from session 6 on.
// It gives back { items, status, reload }, where status is "loading", "ready" or "failed".
export function useItems() {
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState("loading");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const response = await fetch("/api/items");
        if (!response.ok) {
          throw new Error("Request failed");
        }
        const data = await response.json();
        if (active) {
          setItems(data);
          setStatus("ready");
        }
      } catch {
        if (active) {
          setStatus("failed");
        }
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [attempt]);

  function reload() {
    setStatus("loading");
    setAttempt((n) => n + 1);
  }

  return { items, status, reload };
}
