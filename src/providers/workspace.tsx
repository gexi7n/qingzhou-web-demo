"use client";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useRef,
} from "react";
import {
  createDemo,
  migrateWorkspace,
  uniqueMemberships,
} from "@/lib/workspace-model";
import type { WorkspaceV2 } from "@/types";

const key = "qingzhou.workspace.v1";
function read(persistMigration = true): { data: WorkspaceV2; persist: boolean; warning?: string } {
  let stored: string | null;
  try {
    stored = localStorage.getItem(key);
  } catch {
    return {
      data: createDemo(),
      persist: false,
      warning:
        "Browser storage is unavailable. Changes will last for this session.",
    };
  }
  try {
    const raw = stored ? JSON.parse(stored) : null;
    if (
      stored &&
      (!Array.isArray(raw?.meetings) ||
        (raw.version !== 2 && !Array.isArray(raw?.folders)))
    ) {
      throw new Error("Invalid workspace");
    }
    const data = stored ? migrateWorkspace(raw) : createDemo();
    try {
      const serialized = JSON.stringify(data);
      if (persistMigration && serialized !== stored) localStorage.setItem(key, serialized);
    } catch {
      return {
        data,
        persist: false,
        warning:
          "Browser storage is unavailable. Changes will last for this session.",
      };
    }
    return { data, persist: true };
  } catch {
    return {
      data: createDemo(),
      persist: false,
      warning:
        "Saved data could not be read. The original data is preserved. Changes will last for this session.",
    };
  }
}

interface Store {
  data: WorkspaceV2;
  ready: boolean;
  update: (
    edit: (previous: WorkspaceV2) => WorkspaceV2,
    options?: { requirePersistence?: boolean; readLatest?: boolean },
  ) => void;
  reset: () => void;
  notify: (message: string) => void;
}
const Context = createContext<Store | null>(null);
export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<WorkspaceV2>(() =>
    migrateWorkspace(
      { meetings: [], folders: [] },
      new Date("2026-01-01T00:00:00Z"),
    ),
  );
  const [ready, setReady] = useState(false);
  const [notice, setNotice] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const notify = useCallback((message: string) => {
    clearTimeout(timer.current);
    setNotice(message);
    timer.current = setTimeout(() => setNotice(""), 3500);
  }, []);
  const current = useRef(data);
  const canPersist = useRef(false);
  useEffect(() => {
    const load = () => {
      const loaded = read();
      current.current = loaded.data;
      canPersist.current = loaded.persist;
      if (loaded.warning) notify(loaded.warning);
      setData(current.current);
      setReady(true);
    };
    load();
    const sync = (event: StorageEvent) => {
      if (event.key === key || event.key === null) load();
    };
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("storage", sync);
      clearTimeout(timer.current);
    };
  }, [notify]);
  const update = useCallback(
    (
      edit: (previous: WorkspaceV2) => WorkspaceV2,
      { replaceStored = false, requirePersistence = false, readLatest = false } = {},
    ) => {
      const latest = readLatest ? read(false) : undefined;
      if (latest && !latest.persist) throw new Error("Workspace storage is unavailable");
      const edited = edit(latest?.data ?? current.current);
      const next = {
        ...edited,
        memberships: uniqueMemberships(edited.memberships).filter(
          (x) =>
            edited.collections.some((c) => c.id === x.collectionId) &&
            edited.meetings.some((m) => m.id === x.meetingId),
        ),
      };
      try {
        if (canPersist.current || replaceStored) {
          localStorage.setItem(key, JSON.stringify(next));
          canPersist.current = true;
        } else if (requirePersistence) {
          throw new Error("Workspace storage is unavailable");
        }
      } catch (error) {
        if (requirePersistence) throw error;
        notify(
          "Browser storage is unavailable. Changes will last for this session.",
        );
      }
      current.current = next;
      setData(next);
    },
    [notify],
  );
  return (
    <Context.Provider
      value={{
        data,
        ready,
        update,
        reset: () => update(() => createDemo(), { replaceStored: true }),
        notify,
      }}
    >
      {children}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed bottom-6 left-1/2 z-[100] -translate-x-1/2"
      >
        {notice && (
          <div className="rounded-lg border bg-popover px-4 py-2 text-sm text-popover-foreground shadow-sm">
            {notice}
          </div>
        )}
      </div>
    </Context.Provider>
  );
}
export function useWorkspace() {
  const value = useContext(Context);
  if (!value) throw new Error("WorkspaceProvider is required");
  return value;
}
