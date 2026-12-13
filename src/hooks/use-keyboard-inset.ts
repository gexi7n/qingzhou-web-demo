"use client";

import { useSyncExternalStore } from "react";

// Some mobile browsers shrink only the visual viewport when the keyboard opens.
function subscribe(listener: () => void) {
  const viewport = window.visualViewport;
  viewport?.addEventListener("resize", listener);
  viewport?.addEventListener("scroll", listener);
  window.addEventListener("resize", listener);
  return () => {
    viewport?.removeEventListener("resize", listener);
    viewport?.removeEventListener("scroll", listener);
    window.removeEventListener("resize", listener);
  };
}

function bottomInset() {
  const viewport = window.visualViewport;
  if (!viewport || viewport.scale !== 1) return 0;
  return Math.max(0, window.innerHeight - viewport.offsetTop - viewport.height);
}

export function useKeyboardInset() {
  return useSyncExternalStore(subscribe, bottomInset, () => 0);
}
