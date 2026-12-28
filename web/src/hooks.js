import { useEffect, useState } from "react";

// Loads something from the internet: right away, again when `key` changes, and then
// every `seconds`. Gives back { data, failed }, or {} while nothing has arrived yet.
export function useData(load, { seconds, key } = {}) {
  const [result, setResult] = useState({});

  useEffect(() => {
    // Click Bitcoin, then quickly Ethereum: a late Bitcoin answer must not replace
    // Ethereum's. So each run stops listening as soon as the next one starts.
    let listening = true;

    async function run() {
      try {
        const data = await load();
        if (listening) setResult({ key, data });
      } catch {
        // Keep the old numbers, but only if they belong to this key.
        if (listening) setResult((old) => ({ ...(old.key === key && old), key, failed: true }));
      }
    }

    run();
    const timer = seconds && setInterval(run, seconds * 1000);
    return () => {
      listening = false;
      clearInterval(timer);
    };
  }, [key]);

  return result.key === key ? result : {};
}

// Like useState, but the browser remembers the value for the next visit.
export function useSaved(name, start) {
  const [value, setValue] = useState(() => JSON.parse(localStorage.getItem("volcast-" + name)) ?? start);
  useEffect(() => localStorage.setItem("volcast-" + name, JSON.stringify(value)), [name, value]);
  return [value, setValue];
}
