import { useEffect, useState } from "react";

// Loads something from the internet: right away, again when `key` changes, and then every
// `seconds`, as long as somebody looks at the page. If it fails, it tries again after 5 seconds.
//   data     the answer, or undefined while we wait for the first one
//   old      true while `data` still belongs to the previous key
//   failed   true if the last try failed
export function useData(load, key, seconds) {
  const [result, setResult] = useState({});

  useEffect(() => {
    // Pick one date, then quickly another: a late answer for the first must not replace
    // the second. So each run stops listening as soon as the next one starts.
    let listening = true;
    let timer;

    async function run() {
      let failed = false;
      try {
        const data = await load();
        if (listening) setResult({ key, data });
      } catch {
        failed = true;
        if (listening) setResult((last) => ({ key, failed, data: last.key === key ? last.data : undefined }));
      }
      if (listening && (failed || seconds)) timer = setTimeout(again, (failed ? 5 : seconds) * 1000);
    }

    // In a hidden tab, wait until the user comes back to it.
    function again() {
      if (document.hidden) document.addEventListener("visibilitychange", run, { once: true });
      else run();
    }

    run();
    return () => {
      listening = false;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", run);
    };
  }, [key]);

  return result.key === key ? result : { data: result.data, old: true };
}

// Like useState, but the browser remembers the value for the next visit.
export function useSaved(name, start) {
  const [value, setValue] = useState(() => JSON.parse(localStorage.getItem("volcast-" + name)) ?? start);
  useEffect(() => localStorage.setItem("volcast-" + name, JSON.stringify(value)), [name, value]);
  return [value, setValue];
}

// The end of the address, like "#track-record". It changes when you click such a link, and also
// when you press the browser's Back button.
export function useHash() {
  const [hash, setHash] = useState(location.hash);
  useEffect(() => {
    const read = () => setHash(location.hash);
    addEventListener("hashchange", read);
    return () => removeEventListener("hashchange", read);
  }, []);
  return hash;
}
