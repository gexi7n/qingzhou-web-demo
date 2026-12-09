export function dateKey(date: Date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}
export function dateHeading(start: string, now: Date) {
  const date = new Date(start);
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const key = dateKey(date);
  const relative =
    key === dateKey(now)
      ? "Today"
      : key === dateKey(yesterday)
        ? "Yesterday"
        : null;
  const formatted = date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    ...(date.getFullYear() !== now.getFullYear() && { year: "numeric" }),
  });
  const weekday = date.toLocaleDateString("en-US", { weekday: "long" });
  return {
    label: relative ?? weekday,
    date: relative ? weekday + ", " + formatted : formatted,
  };
}
export const timeLabel = (start: string) =>
  new Date(start).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });

export function meetingDateTimeLabel(start: string) {
  const date = new Date(start).toLocaleDateString("en-US", { dateStyle: "medium" });
  return date + " · " + timeLabel(start);
}

export function actionDateLabel(date: Date, key: string, today: string) {
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    ...(key.slice(0, 4) !== today.slice(0, 4) && { year: "numeric" }),
  });
}
