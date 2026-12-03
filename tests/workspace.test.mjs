import { test, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import ts from "typescript";

const loadCompiled = createRequire(import.meta.url);
const root = fs.mkdtempSync(path.join(os.tmpdir(), "qingzhou-model-"));
for (const name of [
  "lib/workspace-model",
  "lib/meeting-detail",
  "lib/activity",
  "lib/dates",
  "data/demo",
  "data/design-review",
  "data/meeting-detail",
]) {
  const out = path.join(root, name + ".js");
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(
    out,
    ts.transpileModule(
      fs.readFileSync(
        path.join(import.meta.dirname, "../src", name + ".ts"),
        "utf8",
      ),
      {
        compilerOptions: {
          module: ts.ModuleKind.CommonJS,
          target: ts.ScriptTarget.ES2020,
        },
      },
    ).outputText,
  );
}
const { migrateWorkspace, uniqueMemberships, usage, createDemo } = loadCompiled(
  path.join(root, "lib/workspace-model"),
);
const { aggregateActivity, activityWeeks, intensity } = loadCompiled(
  path.join(root, "lib/activity"),
);
const { createWorkspace } = loadCompiled(path.join(root, "data/demo"));
const { defaultMeetingDetail } = loadCompiled(
  path.join(root, "data/meeting-detail"),
);
const { saveTranscript, summaryPreview, segmentAt } = loadCompiled(
  path.join(root, "lib/meeting-detail"),
);
const now = new Date(2026, 11, 3, 12);
after(() => fs.rmSync(root, { recursive: true, force: true }));
test("usage clamps unused, partial, low, exhausted, overflow and zero quota", () => {
  for (const [used, quota, remaining, progress] of [
    [0, 300, 300, 0],
    [30, 300, 270, 10],
    [285, 300, 15, 95],
    [300, 300, 0, 100],
    [400, 300, 0, 100],
    [-20, 300, 300, 0],
    [1, 0, 0, 100],
  ])
    assert.deepEqual(usage({ usedMinutes: used, monthlyQuotaMinutes: quota }), {
      remaining,
      progress,
    });
});
test("legacy migration retains edits, IDs, deleted records and folder classifications", () => {
  const old = createWorkspace(now);
  old.meetings = old.meetings.slice(0, 2);
  old.meetings[0].title = "User rename";
  old.folders[0].name = "Edited collection";
  const migrated = migrateWorkspace(old, now);
  assert.equal(migrated.meetings.length, 2);
  assert.equal(migrated.meetings[0].title, "User rename");
  assert.equal(migrated.collections[0].name, "Edited collection");
  assert(
    migrated.memberships.some(
      (x) =>
        x.meetingId === old.meetings[0].id &&
        x.collectionId === old.meetings[0].folderId,
    ),
  );
  assert(!("folderId" in migrated.meetings[0]));
  assert.deepEqual(migrateWorkspace(migrated, now), migrated);
  assert.equal(
    migrateWorkspace({ meetings: [], folders: [] }, now).meetings.length,
    0,
  );
});
test("membership pairs are unique and support multiple collections", () => {
  const relation = {
    collectionId: "a",
    meetingId: "1",
    addedAt: now.toISOString(),
  };
  assert.equal(
    uniqueMemberships([relation, relation, { ...relation, collectionId: "b" }])
      .length,
    2,
  );
  const data = createDemo(now);
  assert(
    data.memberships.filter((x) => x.meetingId === "meeting-1").length > 1,
  );
});
test("activity counts only valid completed/clarification durations on local start date", () => {
  const seed = createWorkspace(now).meetings[0];
  const meetings = [
    { ...seed, minutes: 30 },
    { ...seed, status: "Needs Clarification", minutes: 90 },
    { ...seed, status: "Failed", minutes: 50 },
    { ...seed, status: "Processing", minutes: 40 },
    { ...seed, minutes: -5 },
  ];
  const totals = aggregateActivity(meetings);
  assert.deepEqual(totals.get("2026-12-03"), { count: 2, minutes: 120 });
  assert.deepEqual(aggregateActivity([]), new Map());
});
test("intensity thresholds include boundaries", () =>
  assert.deepEqual(
    [0, 1, 30, 31, 90, 91, 180, 181].map(intensity),
    [0, 1, 1, 2, 2, 3, 3, 4],
  ));
test("13 calendar weeks begin Monday, cross year boundaries and disable future days", () => {
  for (const date of [now, new Date(2027, 0, 1, 12)]) {
    const days = activityWeeks(date);
    assert.equal(days.length, 91);
    assert.equal(days[0].date.getDay(), 1);
    assert.equal(days[90].date.getDay(), 0);
    assert.equal(new Set(days.map((d) => d.key)).size, 91);
    assert(days.some((d) => d.future));
  }
});
test("fresh demo spans thirteen weeks and old chats retain stable IDs with empty messages", () => {
  const data = createDemo(now);
  assert(data.meetings.some((m) => m.id === "history-12"));
  assert(data.meetings.some((m) => m.isFavorite));
  assert.equal(data.conversations[0].id, "chat-1");
  assert.equal(data.conversations[0].messages.length, 0);
});

test("design review summary and consultant report link to the same tasks and transcript", () => {
  const meeting = createWorkspace(now).meetings.find(
    (item) => item.id === "meeting-1",
  );
  const detail = defaultMeetingDetail(meeting);
  const transcript = new Map(detail.transcript.map((line) => [line.id, line]));
  const actions = new Map(detail.actions.map((item) => [item.id, item]));
  const speakers = new Map(
    detail.speakers.map((speaker) => [speaker.id, speaker.personId]),
  );

  assert.equal(transcript.size, detail.transcript.length);
  detail.transcript.forEach((line, index) => {
    assert(speakers.has(line.speakerId));
    assert(
      line.startSeconds >= (detail.transcript[index - 1]?.endSeconds ?? 0),
    );
    assert(
      line.endSeconds > line.startSeconds &&
        line.endSeconds <= meeting.minutes * 60,
    );
  });
  for (const action of actions.values()) {
    const source = transcript.get(action.sourceSegmentIds[0]);
    assert(source);
    assert.equal(speakers.get(source.speakerId), action.assigneeId);
    assert(
      detail.summaryDocument.includes(
        `[${action.title}](#action-${action.id})`,
      ),
    );
  }
  for (const document of [detail.summaryDocument, detail.report.content]) {
    const links = [...document.matchAll(/\]\(#(action|transcript)-([^)]+)\)/g)];
    assert(links.some(([, type]) => type === "transcript"));
    assert(links.some(([, type]) => type === "action"));
    for (const [, type, id] of links) {
      assert(
        (type === "action" ? actions : transcript).has(id),
        `${type}-${id}`,
      );
    }
  }
});

test("design review seed migration preserves existing edits and completed clarification answers", () => {
  const legacy = createDemo(now);
  delete legacy.demoDataVersion;
  const meeting = legacy.meetings.find((item) => item.id === "meeting-1");
  meeting.status = "Completed";
  meeting.detail = defaultMeetingDetail(meeting);
  meeting.detail.summaryDocument = "User edits";
  const upgraded = migrateWorkspace(legacy, now);
  const updated = upgraded.meetings.find((item) => item.id === meeting.id);
  assert.equal(updated.status, "Needs Clarification");
  assert.equal(updated.detail.summaryDocument, "User edits");
  assert.deepEqual(updated.detail.transcript, meeting.detail.transcript);
  assert.deepEqual(updated.detail.actions, meeting.detail.actions);
  assert.deepEqual(
    updated.detail.clarifications.map(({ type, status }) => [type, status]),
    [
      ["speaker", "pending"],
      ["term", "pending"],
    ],
  );
  for (const item of updated.detail.clarifications)
    assert(
      updated.detail.transcript.some(
        (line) => line.id === item.sourceSegmentIds[0],
      ),
    );
  updated.detail.clarifications[0].status = "confirmed";
  updated.detail.clarifications[0].answer = "Alex Morgan";
  assert.deepEqual(migrateWorkspace(upgraded, now), upgraded);
});

test("transcript-only saves preserve the summary and regeneration tracks the new transcript revision", () => {
  const detail = {
    summaryDocument: "## Existing summary\nThe previous decision.",
    summaryRevision: 2,
    transcriptRevision: 3,
    summarySourceTranscriptRevision: 2,
    transcript: [],
  };
  const segment = {
    id: "source-1",
    speakerId: "speaker-1",
    startSeconds: 15,
    endSeconds: 30,
    text: "Review the updated pilot dates.",
  };
  const savedOnly = saveTranscript(detail, [segment], false);
  assert.equal(savedOnly.transcriptRevision, 4);
  assert.equal(savedOnly.summarySourceTranscriptRevision, 2);
  assert.equal(savedOnly.summaryDocument, detail.summaryDocument);
  const regenerated = saveTranscript(savedOnly, [segment], true);
  assert.equal(regenerated.summaryRevision, 3);
  assert.equal(regenerated.summarySourceTranscriptRevision, 5);
  assert.equal(summaryPreview(regenerated.summaryDocument), segment.text);
  assert.equal(detail.transcript.length, 0);
  assert.equal(segmentAt(regenerated.transcript, 15), segment.id);
  assert.equal(segmentAt(regenerated.transcript, 30), undefined);
});
