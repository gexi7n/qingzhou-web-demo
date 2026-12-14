import type { Filters } from "./meetings-toolbar";

type Visit = { token: string; destinationKey?: string; url: string; target: string; id: string; top: number; filters: Filters };
type Entry = { key: string; index: number; url: string | null };
function navigationHistory() {
  return (window as Window & { navigation?: EventTarget & { currentEntry: Entry; entries(): Entry[]; traverseTo(key: string): unknown } }).navigation;
}

// Keys identify browser history entries, even when two visits have identical URLs.
const visits = new Map<string, Visit>();

export function rememberMeetingLink(id: string, link: HTMLAnchorElement, filters: Filters) {
  const nav = navigationHistory();
  const token = nav?.currentEntry.key ?? crypto.randomUUID();
  if (nav) {
    const live = new Set(nav.entries().map(entry => entry.key));
    for (const key of visits.keys()) if (!live.has(key)) visits.delete(key);
  } else {
    visits.clear();
  }
  history.replaceState({ ...history.state, meetingListVisit: token }, "");
  const visit: Visit = { token, url: location.href, target: link.href, id, top: link.getBoundingClientRect().top, filters };
  visits.set(token, visit);
  nav?.addEventListener("currententrychange", () => {
    if (nav.currentEntry.url === visit.target) visit.destinationKey = nav.currentEntry.key;
  }, { once: true });
}

export function returningMeeting() {
  if (typeof window === "undefined") return;
  const visit = visits.get(history.state?.meetingListVisit);
  if (visit?.url === location.href) return visit;
}

export function previousMeetingList(id: string) {
  if (typeof window === "undefined") return;
  const nav = navigationHistory();
  if (!nav) return;
  const entries = nav.entries();
  const current = new URL(location.href);
  // Tabs and transcript anchors can add same-meeting entries above the original detail.
  for (let i = nav.currentEntry.index; i > 0; i--) {
    const url = entries[i].url && new URL(entries[i].url!);
    if (!url || url.origin !== current.origin || url.pathname !== current.pathname ||
        url.searchParams.get("from") !== current.searchParams.get("from") || url.searchParams.has("chatVisit")) return;
    const source = entries[i - 1];
    const visit = visits.get(source.key);
    if (visit?.destinationKey === entries[i].key && visit.id === id &&
        source.url === visit.url && entries[i].url === visit.target) return visit;
  }

}

export function subscribeMeetingHistory(notify: () => void) {
  const nav = navigationHistory();
  nav?.addEventListener("currententrychange", notify);
  return () => nav?.removeEventListener("currententrychange", notify);
}

export function resumeMeetingList(id: string, path: string) {
  const visit = previousMeetingList(id);
  if (!visit || new URL(visit.url).pathname !== path) return false;
  navigationHistory()!.traverseTo(visit.token);
  return true;
}
