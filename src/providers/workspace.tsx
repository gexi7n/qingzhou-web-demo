"use client";
import {
  createContext,
  useContext,
  useEffect,
  useEffectEvent,
  useState,
  useCallback,
  useRef,
} from "react";
import {
  createDemo,
  migrateWorkspace,
  uniqueMemberships,
} from "@/lib/workspace-model";
import { withChineseReview } from "@/data/chinese-design-review";
import type { WorkspaceV2 } from "@/types";
import { useLocale } from "./locale";
import { translate } from "@/lib/i18n/messages";
import { ToastProvider, ToastViewport, useToast } from "./toast";

const key = "qingzhou.workspace.v1";
function read(persistMigration = true): { data: WorkspaceV2; persist: boolean; warning?: "storage.unavailable" | "storage.unreadable" } {
  let stored: string | null;
  try {
    stored = localStorage.getItem(key);
  } catch {
    return {
      data: withChineseReview(createDemo()),
      persist: false,
      warning:
        "storage.unavailable",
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
    const data = withChineseReview(stored ? migrateWorkspace(raw) : createDemo());
    try {
      const serialized = JSON.stringify(data);
      if (persistMigration && serialized !== stored) localStorage.setItem(key, serialized);
    } catch {
      return {
        data,
        persist: false,
        warning:
          "storage.unavailable",
      };
    }
    return { data, persist: true };
  } catch {
    return {
      data: withChineseReview(createDemo()),
      persist: false,
      warning:
        "storage.unreadable",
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
  return (
    <ToastProvider>
      <WorkspaceStoreProvider>{children}</WorkspaceStoreProvider>
      <ToastViewport />
    </ToastProvider>
  );
}

function WorkspaceStoreProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<WorkspaceV2>(() =>
    migrateWorkspace(
      { meetings: [], folders: [] },
      new Date("2026-01-01T00:00:00Z"),
    ),
  );
  const [ready, setReady] = useState(false);
  const notify = useToast();
  const { locale } = useLocale();
  const warnOnLoad = useEffectEvent((key: "storage.unavailable" | "storage.unreadable") => {
    notify(translate(locale, key));
  });
  const current = useRef(data);
  const canPersist = useRef(false);
  useEffect(() => {
    const load = () => {
      const loaded = read();
      current.current = loaded.data;
      canPersist.current = loaded.persist;
      if (loaded.warning) warnOnLoad(loaded.warning);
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
        notify(translate(locale, "storage.unavailable"));
      }
      current.current = next;
      setData(next);
    },
    [locale, notify],
  );
  return (
    <Context.Provider
      value={{
        data,
        ready,
        update,
        reset: () => update(() => withChineseReview(createDemo()), { replaceStored: true }),
        notify,
      }}
    >
      {children}
    </Context.Provider>
  );
}
export function useWorkspace() {
  const value = useContext(Context);
  if (!value) throw new Error("WorkspaceProvider is required");
  return value;
}
