import type { ConversationContext, ScopeSnapshot, TimeRange, WorkspaceV2 } from "../types";
import { dateKey } from "./dates";

export const allMeetings: ConversationContext = { type: "all-meetings", meetingIds: [], collectionIds: [] };
export const allTime: TimeRange = { type: "all" };

function midnight(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(value + "T00:00:00");
  return !Number.isNaN(date.getTime()) && dateKey(date) === value ? date : null;
}

export function dateBounds(range: TimeRange, now: Date) {
  if (range.type === "all") return { valid: true, start: null, end: null };
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  switch (range.type) {
    case "today": break;
    case "last7": start.setDate(start.getDate() - 6); break;
    case "last30": start.setDate(start.getDate() - 29); break;
    case "week":
      start.setDate(start.getDate() - (start.getDay() + 6) % 7);
      end.setTime(start.getTime());
      end.setDate(end.getDate() + 7);
      break;
    case "month":
      start.setDate(1);
      end.setTime(start.getTime());
      end.setMonth(end.getMonth() + 1);
      break;
    case "custom": {
      const from = midnight(range.from);
      const to = midnight(range.to);
      if (!from || !to || from > to) return { valid: false, start: null, end: null };
      start.setTime(from.getTime());
      end.setTime(to.getTime());
      end.setDate(end.getDate() + 1);
      break;
    }
    default: return { valid: false, start: null, end: null };
  }
  return { valid: true, start, end };
}

type ScopeData = Pick<WorkspaceV2, "meetings" | "collections" | "memberships">;

export function resolveScope(data: ScopeData, context: ConversationContext, now: Date): ScopeSnapshot {
  const time = context.timeRange ?? allTime;
  const bounds = dateBounds(time, now);
  const collection = context.type === "collection";
  const selected = [...new Set(collection ? context.collectionIds : context.meetingIds)];
  const names = new Map(collection ? data.collections.map(c => [c.id,c.name] as const) : data.meetings.map(m => [m.id,m.title] as const));
  const valid = new Set(selected.filter(id => names.has(id)));
  const members = collection
    ? new Set(data.memberships.filter(entry => valid.has(entry.collectionId)).map(entry => entry.meetingId))
    : valid;
  const effective = data.meetings.filter(meeting => {
    if (!bounds.valid || (context.type !== "all-meetings" && !members.has(meeting.id))) return false;
    if (!bounds.start || !bounds.end) return true;
    const timestamp = Date.parse(meeting.start);
    return timestamp >= bounds.start.getTime() && timestamp < bounds.end.getTime();
  });
  const effectiveMeetingIds = [...new Set(effective.map(m => m.id))];
  return {
    ...context, timeRange: time, startsAt: bounds.start?.toISOString() ?? null, endsBefore: bounds.end?.toISOString() ?? null,
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone, effectiveMeetingIds, effectiveCount: effectiveMeetingIds.length,
    missingIds: selected.filter(id => !valid.has(id)), labels: selected.map(id => names.get(id) ?? null),
  };
}
