import {
  CalendarDays,
  LibraryBig,
  MessagesSquare,
  ListChecks,
  ChartNoAxesCombined,
  Users,
} from "lucide-react";
export const navigation = [
  { labelKey: "nav.meetings", path: "/meetings", icon: CalendarDays },
  { labelKey: "nav.collections", path: "/collections", icon: LibraryBig },
  { labelKey: "nav.aiChats", path: "/chat", icon: MessagesSquare },
  { labelKey: "meeting.actionItems", path: "/action-items", icon: ListChecks },
  { labelKey: "meeting.insights", path: "/insights", icon: ChartNoAxesCombined },
  { labelKey: "nav.sharedWithMe", path: "/shared", icon: Users },
] as const;
