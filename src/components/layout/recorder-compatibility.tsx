"use client";

import { useServerInsertedHTML } from "next/navigation";
import { useRef } from "react";

const keepRecorderAfterApp = `
  (() => {
    const observer = new MutationObserver(keepRecorderLast);
    let body;

    function keepRecorderLast() {
      if (!document.body) return;
      if (body !== document.body) {
        body = document.body;
        observer.disconnect();
        observer.observe(body, { childList: true });
      }

      const recorder = document.getElementById("scrnli_recorder_root");
      if (recorder?.parentElement === body && recorder.nextElementSibling) {
        body.append(recorder);
      }
    }

    observer.observe(document.documentElement, { childList: true });
    keepRecorderLast();
    window.addEventListener("load", () => observer.disconnect(), { once: true });
  })();
`;

export function RecorderCompatibility() {
  const inserted = useRef(false);
  useServerInsertedHTML(() => {
    if (inserted.current) return null;
    inserted.current = true;
    // Emit before hydration so React can skip the recorder after the app markup.
    return <script dangerouslySetInnerHTML={{ __html: keepRecorderAfterApp }} />;
  });
  return null;
}
