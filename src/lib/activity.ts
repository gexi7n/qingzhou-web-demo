import type { Meeting } from "@/types";
import { dateKey } from "./dates";
export function activityMeetings(meetings: Meeting[]) {
  return meetings.filter(
    (m) =>
      ["Completed", "Needs Clarification"].includes(m.status) &&
      Number.isFinite(m.minutes) &&
      m.minutes > 0,
  );
}
export function aggregateActivity(meetings: Meeting[]) {
  const days = new Map<string, { count: number; minutes: number }>();
  for (const m of activityMeetings(meetings)) {
    const key = dateKey(new Date(m.start));
    const day = days.get(key) ?? { count: 0, minutes: 0 };
    days.set(key, { count: day.count + 1, minutes: day.minutes + m.minutes });
  }
  return days;
}
export function intensity(minutes: number) {
  return minutes <= 0
    ? 0
    : minutes <= 30
      ? 1
      : minutes <= 90
        ? 2
        : minutes <= 180
          ? 3
          : 4;
}
export function activityWeeks(now = new Date()) {
  const monday = new Date(now);
  monday.setHours(12, 0, 0, 0);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7) - 84);
  return Array.from({ length: 91 }, (_, i) => {
    const day = new Date(monday);
    day.setDate(day.getDate() + i);
    return {
      date: day,
      key: dateKey(day),
      future: dateKey(day) > dateKey(now),
    };
  });
}
