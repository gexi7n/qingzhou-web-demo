"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";

type NoticeAction = { label: string; run: () => void };
type Notice = { message: string; scope?: string; action?: NoticeAction };
type Notify = (message: string, scope?: string, action?: NoticeAction) => void;

const NoticeContext = createContext<Notice | undefined>(undefined);
const NotifyContext = createContext<Notify | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [notice, setNotice] = useState<Notice>();
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const notify = useCallback<Notify>((message, scope, action) => {
    clearTimeout(timer.current);
    setNotice({ message, scope, action });
    timer.current = setTimeout(() => setNotice(undefined), action ? 10000 : 3500);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <NotifyContext.Provider value={notify}>
      <NoticeContext.Provider value={notice}>{children}</NoticeContext.Provider>
    </NotifyContext.Provider>
  );
}

export function useToast() {
  const notify = useContext(NotifyContext);
  if (!notify) throw new Error("ToastProvider is required");
  return notify;
}

export function ToastViewport({
  scope,
  className = "fixed bottom-6 left-1/2 z-[100] -translate-x-1/2",
}: { scope?: string; className?: string }) {
  const notice = useContext(NoticeContext);
  return (
    <div role="status" aria-live="polite" className={"pointer-events-none " + className}>
      {notice && notice.scope === scope && (
        <div className="rounded-lg border bg-popover px-4 py-2 text-sm text-popover-foreground shadow-sm">
          {notice.message}
          {notice.action && <button className="pointer-events-auto ml-3 font-medium underline" onClick={notice.action.run}>{notice.action.label}</button>}
        </div>
      )}
    </div>
  );
}
