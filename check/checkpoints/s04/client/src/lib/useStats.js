import { useEffect, useState } from "react";

// The loader for the Numbers page. It ships finished, and it works like useItems.
// It asks GET /api/stats and gives back { stats, status, reload }.
// stats is what your route sent. status is "loading", "ready" or "failed".
export function useStats() {
  const [stats, setStats] = useState(null);
  const [status, setStatus] = useState("loading");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const response = await fetch("/api/stats");
        if (!response.ok) {
          throw new Error("Request failed");
        }
        const data = await response.json();
        if (active) {
          setStats(data);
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

  return { stats, status, reload };
}
