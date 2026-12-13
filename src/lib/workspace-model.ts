import type {
  Workspace,
  WorkspaceV2,
  CollectionMembership,
  Subscription,
} from "@/types";
import { people, chats, createWorkspace } from "../data/demo";
import {
  defaultMeetingDetail,
  designReviewClarifications,
} from "../data/meeting-detail";
import { migrateConsultantReports } from "./consultant-reports";

export function uniqueMemberships(items: CollectionMembership[]) {
  return [
    ...new Map(
      items.map((item) => [
        JSON.stringify([item.collectionId, item.meetingId]),
        item,
      ]),
    ).values(),
  ];
}
export function usage(subscription: Subscription) {
  const quota = Math.max(0, subscription.monthlyQuotaMinutes);
  const used = Math.max(0, subscription.usedMinutes);
  return {
    remaining: Math.max(0, quota - used),
    progress: quota ? Math.min(100, (used / quota) * 100) : 100,
  };
}
export function migrateWorkspace(
  raw: Workspace | WorkspaceV2,
  now = new Date(),
): WorkspaceV2 {
  const existing = raw as Partial<WorkspaceV2>;
  const { folders: legacyFolders, ...saved } = raw as Workspace &
    Partial<WorkspaceV2>;
  const date = now.toISOString();
  const nextMonth = new Date(
    now.getFullYear(),
    now.getMonth() + 1,
    1,
  ).toISOString();
  const collections =
    existing.collections ??
    (legacyFolders ?? []).map((f) => ({
      ...f,
      description: "",
      coverType: "preset" as const,
      cover: "preset-" + f.tone,
      createdAt: date,
      updatedAt: date,
    }));
  const memberships =
    existing.memberships ??
    raw.meetings.flatMap((m) =>
      m.folderId && collections.some((c) => c.id === m.folderId)
        ? [{ collectionId: m.folderId, meetingId: m.id, addedAt: date }]
        : [],
    );
  return {
    ...saved,
    version: 2,
    demoDataVersion: 1,
    meetings: raw.meetings.map((m) => {
      const { folderId: legacyFolder, ...meeting } = m;
      void legacyFolder;
      if (
        !existing.demoDataVersion &&
        meeting.id === "meeting-1" &&
        (meeting.status === "Completed" ||
          meeting.status === "Needs Clarification")
      ) {
        const detail = meeting.detail ?? defaultMeetingDetail(meeting);
        const clarifications = [
          ...detail.clarifications,
          ...designReviewClarifications(detail.transcript).filter(
            (item) =>
              !detail.clarifications.some((saved) => saved.id === item.id),
          ),
        ];
        meeting.detail = { ...detail, clarifications };
        meeting.status = clarifications.some(
          (item) => item.status !== "confirmed",
        )
          ? "Needs Clarification"
          : "Completed";
      }
      return {
        ...meeting,
        detail: meeting.detail && migrateConsultantReports(meeting.detail),
        isFavorite: !!m.isFavorite,
        entityIds: m.entityIds ?? (m.id === "meeting-1" ? ["qingzhou"] : []),
      };
    }),
    collections,
    memberships: uniqueMemberships(memberships).filter(
      (x) =>
        collections.some((c) => c.id === x.collectionId) &&
        raw.meetings.some((m) => m.id === x.meetingId),
    ),
    people:
      existing.people ??
      people.map((p) => ({
        ...p,
        aliases: [],
        avatar: null,
        mergedIntoId: null,
        createdAt: date,
        updatedAt: date,
      })),
    entities: existing.entities ?? [
      {
        id: "qingzhou",
        name: "Qingzhou",
        type: "Product",
        aliases: [],
        description: "Meeting assistant workspace",
        mergedIntoId: null,
        createdAt: date,
        updatedAt: date,
      },
    ],
    conversations:
      existing.conversations ??
      chats.map((c, i) => ({
        ...c,
        context: {
          type: "all-meetings",
          meetingIds: [],
          collectionIds: [],
        } as const,
        messages: [],
        createdAt: date,
        updatedAt: new Date(now.getTime() - i * 86400000).toISOString(),
      })),
    subscription: existing.subscription ?? {
      plan: "free",
      billingPeriodStart: new Date(
        now.getFullYear(),
        now.getMonth(),
        1,
      ).toISOString(),
      billingPeriodEnd: nextMonth,
      monthlyQuotaMinutes: 300,
      usedMinutes: 30,
      nextResetAt: nextMonth,
      expiresAt: new Date(
        now.getFullYear() + 1,
        now.getMonth(),
        now.getDate(),
      ).toISOString(),
    },
    reports:
      existing.reports ??
      [0, 1, 2].map((i) => ({
        id: "week-" + i,
        title: "Weekly meeting recap",
        start: new Date(now.getTime() - (i + 1) * 7 * 86400000).toISOString(),
        end: new Date(now.getTime() - i * 7 * 86400000).toISOString(),
      })),
  };
}
export function createDemo(now = new Date()) {
  const seed = createWorkspace(now);
  const monday = new Date(now);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  monday.setHours(0, 0, 0, 0);
  const series = seed.meetings
    .filter((meeting) => meeting.status === "Completed")
    .slice(0, 7);
  const weeklyPatterns = [
    [0, 1, 3],
    [0, 2, 3, 4],
    [1, 3, 4],
    [0, 1, 2, 4, 6],
  ];
  const agendas = [[25], [45, 35], [55, 40, 35], [60, 50, 45, 35]];

  // Use actual demo records to fill older dates while keeping recent meetings distinct.
  for (let week = 2; week < 13; week++) {
    let firstMeeting = true;
    for (const weekday of weeklyPatterns[week % weeklyPatterns.length]) {
      const start = new Date(monday);
      start.setDate(start.getDate() - week * 7 + weekday);
      const daysBack = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() - 15,
      );
      if (start >= daysBack) continue;
      const durations =
        weekday > 4
          ? agendas[0]
          : agendas[(week * 3 + weekday) % agendas.length];
      durations.forEach((minutes, index) => {
        start.setHours(9 + index * 2);
        const sample = series[(week + weekday + index) % series.length];
        const id = firstMeeting
          ? "history-" + week
          : "activity-" + week + "-" + weekday + "-" + index;
        firstMeeting = false;
        seed.meetings.push({
          ...sample,
          id,
          start: start.toISOString(),
          minutes,
        });
      });
    }
  }
  for (const meeting of seed.meetings) {
    if (Date.parse(meeting.start) > now.getTime())
      meeting.start = now.toISOString();
  }
  seed.meetings[0].isFavorite = true;
  seed.meetings[0].entityIds = ["qingzhou"];
  const result = migrateWorkspace(seed, now);
  result.memberships.push({
    meetingId: seed.meetings[0].id,
    collectionId: "management",
    addedAt: now.toISOString(),
  });
  return result;
}

// Apply the user's edited pairs to the current workspace, including edits from other views.
export function changeMemberships(data: WorkspaceV2, additions: CollectionMembership[], removals: Pick<CollectionMembership, "collectionId" | "meetingId">[]): WorkspaceV2 {
  const key = (item: Pick<CollectionMembership, "collectionId" | "meetingId">) => JSON.stringify([item.collectionId, item.meetingId]);
  const removed = new Set(removals.map(key));
  const memberships = data.memberships.filter(pair => !removed.has(key(pair)));
  const present = new Set(memberships.map(key));
  const meetings = new Set(data.meetings.map(item => item.id));
  const collections = new Set(data.collections.map(item => item.id));
  for (const pair of additions) {
    if (meetings.has(pair.meetingId) && collections.has(pair.collectionId) && !present.has(key(pair))) {
      memberships.push(pair);
      present.add(key(pair));
    }
  }
  return { ...data, memberships };
}
