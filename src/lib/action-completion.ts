import { defaultMeetingDetail } from "../data/meeting-detail";
import type { WorkspaceV2 } from "@/types";

export function setActionCompleted(
  data: WorkspaceV2,
  meetingId: string,
  actionId: string,
  completed: boolean,
) {
  return {
    ...data,
    meetings: data.meetings.map((meeting) => {
      if (meeting.id !== meetingId) return meeting;
      const detail = meeting.detail ?? defaultMeetingDetail(meeting);
      if (
        !detail.actions.some(
          (item) => item.id === actionId && item.completed !== completed,
        )
      )
        return meeting;
      return {
        ...meeting,
        detail: {
          ...detail,
          actions: detail.actions.map((item) =>
            item.id === actionId ? { ...item, completed } : item,
          ),
        },
      };
    }),
  };
}
