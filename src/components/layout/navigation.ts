import {
  CalendarDays,
  LibraryBig,
  MessagesSquare,
  ListChecks,
  ChartNoAxesCombined,
  Users,
} from "lucide-react";
export const navigation = [
  { name: "Meetings", path: "/meetings", icon: CalendarDays },
  { name: "Collections", path: "/collections", icon: LibraryBig },
  { name: "AI Chats", path: "/chat", icon: MessagesSquare },
  { name: "Action Items", path: "/action-items", icon: ListChecks },
  { name: "Insights", path: "/insights", icon: ChartNoAxesCombined },
  { name: "Shared with me", path: "/shared", icon: Users },
];
