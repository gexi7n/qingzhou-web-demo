"use client";

import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { leaveEditorEvent } from "@/components/shared/unsaved-changes";

type HistoryNavigation = EventTarget & {
  traverseTo: (key: string) => {
    committed: Promise<unknown>;
    finished: Promise<unknown>;
  };
};

type HistoryNavigateEvent = Event & {
  navigationType: string;
  destination: { key: string; url: string; sameDocument: boolean };
};

export function useTranscriptNavigation(dirty: boolean, exit: () => void) {
  const router = useRouter();
  const [pending, setPending] = useState<{ proceed: () => void } | null>(null);
  const allowingExit = useRef(false);

  const guard = useCallback(
    (proceed: () => void) => {
      if (dirty && !allowingExit.current) {
        setPending((previous) => previous ?? { proceed });
      } else {
        exit();
        proceed();
      }
    },
    [dirty, exit],
  );

  useLayoutEffect(() => {
    if (!dirty) {
      allowingExit.current = false;
      return;
    }

    const editorUrl = window.location.href;
    const editorEntry = window.history.state;
    const navigation = (window as Window & { navigation?: HistoryNavigation })
      .navigation;

    function onClick(event: MouseEvent) {
      if (
        allowingExit.current ||
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        event.shiftKey
      ) return;
      const anchor = event.target instanceof Element
        ? event.target.closest<HTMLAnchorElement>("a[href]")
        : null;
      if (!anchor || anchor.hasAttribute("download")) return;
      if (anchor.target && anchor.target !== "_self") return;
      const url = new URL(anchor.href);
      if (url.origin !== window.location.origin) return;
      if (
        url.pathname + url.search ===
        window.location.pathname + window.location.search
      ) return;
      event.preventDefault();
      // Let the link's own click handler close any menu or dialog.
      guard(() => router.push(url.pathname + url.search + url.hash));
    }

    function onNavigate(event: Event) {
      const { destination, navigationType } = event as HistoryNavigateEvent;
      if (
        !navigation ||
        allowingExit.current ||
        !event.cancelable ||
        navigationType !== "traverse" ||
        !destination.sameDocument ||
        !destination.key ||
        destination.url === editorUrl
      ) return;
      event.preventDefault();
      guard(() => {
        const { committed, finished } = navigation.traverseTo(destination.key);
        void Promise.all([committed, finished]).catch(() => {
          if (window.location.href !== editorUrl) return;
          const url = new URL(destination.url);
          router.push(url.pathname + url.search + url.hash);
        });
      });
    }

    function onBackOrForward(event: PopStateEvent) {
      if (allowingExit.current || window.location.href === editorUrl) return;
      // Keep the editor mounted while the user decides. Discard resumes
      // traversal to the entry the browser just tried to open.
      event.stopImmediatePropagation();
      window.history.pushState(editorEntry, "", editorUrl);
      window.history.replaceState(null, "", editorUrl);
      guard(() => window.history.back());
    }

    function onUnload(event: BeforeUnloadEvent) {
      if (allowingExit.current) return;
      event.preventDefault();
      event.returnValue = "";
    }

    function onExitRequest(event: Event) {
      event.preventDefault();
      guard((event as CustomEvent<() => void>).detail);
    }

    document.addEventListener("click", onClick, true);
    navigation?.addEventListener("navigate", onNavigate);
    window.addEventListener("popstate", onBackOrForward, true);
    window.addEventListener("beforeunload", onUnload);
    window.addEventListener(leaveEditorEvent, onExitRequest);
    return () => {
      document.removeEventListener("click", onClick, true);
      navigation?.removeEventListener("navigate", onNavigate);
      window.removeEventListener("popstate", onBackOrForward, true);
      window.removeEventListener("beforeunload", onUnload);
      window.removeEventListener(leaveEditorEvent, onExitRequest);
    };
  }, [dirty, guard, router]);

  return {
    guard,
    confirming: pending !== null,
    cancel: () => setPending(null),
    discard: () => {
      if (!pending) return;
      allowingExit.current = true;
      setPending(null);
      exit();
      pending.proceed();
    },
  };
}
