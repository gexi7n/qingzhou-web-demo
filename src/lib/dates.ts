import { translate, type Locale } from "./i18n/messages";

export function dateKey(date: Date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}
export function dateHeading(start: string, now: Date, locale: Locale = "en-US") {
  const date = new Date(start);
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const key = dateKey(date);
  const relative =
    key === dateKey(now)
      ? translate(locale, "date.today")
      : key === dateKey(yesterday)
        ? translate(locale, "date.yesterday")
        : null;
  const formatted = date.toLocaleDateString(locale, {
    month: "short",
    day: "numeric",
    ...(date.getFullYear() !== now.getFullYear() && { year: "numeric" }),
  });
  const weekday = date.toLocaleDateString(locale, { weekday: "long" });
  return {
    label: relative ?? weekday,
    date: relative ? weekday + (locale === "zh-CN" ? "，" : ", ") + formatted : formatted,
  };
}
export const timeLabel = (start: string, locale: Locale = "en-US") =>
  new Date(start).toLocaleTimeString(locale, {
    hour: "numeric",
    minute: "2-digit",
  });

export function meetingDateTimeLabel(start: string, locale: Locale = "en-US") {
  const date = new Date(start).toLocaleDateString(locale, { dateStyle: "medium" });
  return date + " · " + timeLabel(start, locale);
}

export function actionDateLabel(date: Date, key: string, today: string, locale: Locale = "en-US") {
  return date.toLocaleDateString(locale, {
    month: "short",
    day: "numeric",
    ...(key.slice(0, 4) !== today.slice(0, 4) && { year: "numeric" }),
  });
}
