import {
  CalendarDays,
  LibraryBig,
  MessagesSquare,
  ListChecks,
} from "lucide-react";
export const navigation = [
  { labelKey: "nav.meetings", path: "/meetings", icon: CalendarDays },
  { labelKey: "nav.collections", path: "/collections", icon: LibraryBig },
  { labelKey: "nav.aiChats", path: "/chat", icon: MessagesSquare },
  { labelKey: "meeting.actionItems", path: "/action-items", icon: ListChecks },
] as const;
