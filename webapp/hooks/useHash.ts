"use client";

import { useCallback, useSyncExternalStore } from "react";

const EVT = "knight:hash";

function subscribe(cb: () => void) {
  window.addEventListener("hashchange", cb);
  window.addEventListener(EVT, cb);
  return () => {
    window.removeEventListener("hashchange", cb);
    window.removeEventListener(EVT, cb);
  };
}

const getSnapshot = () => decodeURIComponent(window.location.hash.replace(/^#/, ""));
const getServerSnapshot = () => "";

/** URL-hash backed state – shareable deep links without a Suspense boundary. */
export function useHash(): [string, (value: string) => void] {
  const hash = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const setHash = useCallback((value: string) => {
    const url = `${window.location.pathname}${window.location.search}${value ? `#${encodeURIComponent(value)}` : ""}`;
    window.history.replaceState(null, "", url);
    window.dispatchEvent(new Event(EVT));
  }, []);
  return [hash, setHash];
}
