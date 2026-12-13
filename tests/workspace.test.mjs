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
  "lib/person-profile",
  "lib/action-completion",
  "lib/consultant-reports",
  "lib/meeting-health",
  "lib/meeting-detail",
  "lib/activity",
  "lib/dates",
  "lib/chat-scope",
  "lib/conversation-identity",
  "lib/global-reply",
  "lib/i18n/messages",
  "data/chinese-design-review",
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
const { changeMemberships, migrateWorkspace, uniqueMemberships, usage, createDemo } = loadCompiled(
  path.join(root, "lib/workspace-model"),
);
const { aggregateActivity, activityWeeks, intensity } = loadCompiled(
  path.join(root, "lib/activity"),
);
const { createWorkspace } = loadCompiled(path.join(root, "data/demo"));
const { defaultMeetingDetail } = loadCompiled(
  path.join(root, "data/meeting-detail"),
);
const { appendConsultantReport, consultantReportStatus, consultantReportTitle, meetingReports, removeConsultantReport, renameConsultantReport, replaceConsultantReport, settleConsultantReport, startConsultantReportAttempt, updateConsultantReport } = loadCompiled(
  path.join(root, "lib/consultant-reports"),
);
const { meetingHealthStatus } = loadCompiled(path.join(root, "lib/meeting-health"));
const { citationHasCaption, saveTranscript, summaryPreview, segmentAt } = loadCompiled(
  path.join(root, "lib/meeting-detail"),
);
test("only an exact resolved transcript timestamp is redundant as a citation caption", () => {
  assert.equal(citationHasCaption("4:08", 248), false);
  assert.equal(citationHasCaption("6:08", 368), false);
  assert.equal(citationHasCaption("At 4:08 the team agreed", 248), true);
  assert.equal(citationHasCaption("4:08", 368), true);
  assert.equal(citationHasCaption("4:08", undefined), true);
});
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
  for (const document of [detail.summaryDocument, detail.reports[0].content]) {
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

test("workspace migration preserves a legacy consultant report and respects an explicit collection", () => {
  const demo = createDemo();
  const saved = demo.meetings.find((meeting) => meeting.id === "meeting-1");
  const { reports, ...detail } = saved.detail;
  const legacy = { ...reports[0], id: "legacy-saved-report", content: "My saved report edits" };
  const raw = { ...demo, meetings: [{ ...saved, detail: { ...detail, report: legacy } }] };
  const migrated = migrateWorkspace(raw, now);
  assert.deepEqual(migrated.meetings[0].detail.reports, [legacy]);
  assert.equal("report" in migrated.meetings[0].detail, false);
  assert.deepEqual(migrateWorkspace(migrated, now).meetings[0].detail.reports, [legacy]);
  raw.meetings[0].detail.reports = [];
  assert.deepEqual(migrateWorkspace(raw, now).meetings[0].detail.reports, []);
});

test("consultant reports append, sort, update and delete independently by report ID", () => {
  const demo = createDemo();
  const report = demo.meetings.find((meeting) => meeting.id === "meeting-1").detail.reports[0];
  const other = demo.meetings.find((meeting) => meeting.id !== report.meetingId);
  const anotherMeeting = other.detail ?? defaultMeetingDetail(other);
  const original = demo.meetings.find((meeting) => meeting.id === report.meetingId).detail;
  const older = { ...report, id: "early-report", createdAt: "2020-01-01T00:00:00Z" };
  const newer = { ...report, id: "recent-report", createdAt: "2090-01-01T00:00:00Z" };
  const withReports = appendConsultantReport(appendConsultantReport(original, newer), older);
  assert.deepEqual(meetingReports(withReports), [newer, report, older]);
  assert.deepEqual(meetingReports(original), [report]);
  assert.deepEqual(meetingReports(anotherMeeting), []);
  assert.equal(appendConsultantReport(withReports, { ...newer, content: "retry" }), withReports);

  const edited = updateConsultantReport(withReports, report.id, "Updated report");
  assert.deepEqual(meetingReports(edited), [newer, { ...report, content: "Updated report" }, older]);
  assert.deepEqual(meetingReports(removeConsultantReport(edited, older.id)), [newer, { ...report, content: "Updated report" }]);
  assert.equal(removeConsultantReport(edited, "missing"), edited);
});

test("consultant report titles respect saved titles and rename only the targeted metadata", () => {
  const original = createDemo().meetings.find((meeting) => meeting.id === "meeting-1").detail;
  const report = original.reports[0];
  const document = { ...report, content: "# Document title\n\n## Details" };
  assert.equal(consultantReportTitle(report, "Meeting Efficiency"), "Meeting Efficiency Report");
  assert.equal(consultantReportTitle(report), "Consultant report");
  assert.equal(consultantReportTitle(document, "Meeting Efficiency"), "Document title");
  assert.equal(consultantReportTitle({ ...document, title: "Generated title" }), "Generated title");
  assert.equal(consultantReportTitle({ ...document, title: "Generated title", customTitle: "Saved title" }), "Saved title");
  assert.equal(consultantReportTitle({ ...document, title: " ", customTitle: "" }), "Document title");

  const other = { ...report, id: "same-consultant", createdAt: "2090-01-01T00:00:00Z" };
  const detail = appendConsultantReport(original, other);
  assert.equal(renameConsultantReport(detail, report.id, "   "), detail);
  const renamed = renameConsultantReport(detail, report.id, "  Review findings  ");
  assert.deepEqual(meetingReports(renamed), [other, { ...report, customTitle: "Review findings" }]);
  assert.deepEqual(meetingReports(detail), [other, report]);
});

test("only the active report attempt can settle and deleted reports stay deleted", () => {
  const meeting = createDemo().meetings.find((item) => item.id === "meeting-1");
  const legacy = meeting.detail.reports[0];
  assert.equal(consultantReportStatus(legacy), "ready");
  assert.equal(consultantReportStatus({ ...legacy, content: " " }), "failed");
  const first = startConsultantReportAttempt({ ...legacy, id: "new", content: "", customTitle: "My title" }, "first");
  const failed = settleConsultantReport(first, "first", { status: "failed", generationError: "generation" });
  const retry = startConsultantReportAttempt(failed, "retry");
  const generated = { status: "ready", title: "New generated title", content: "Generated content" };
  assert.equal(settleConsultantReport(retry, "first", generated), retry);
  const ready = settleConsultantReport(retry, "retry", generated);
  assert.equal(consultantReportTitle(ready), "My title");
  assert.equal(ready.createdAt, first.createdAt);
  assert.equal(ready.id, first.id);
  const deleted = removeConsultantReport(appendConsultantReport(meeting.detail, retry), retry.id);
  assert.equal(replaceConsultantReport(deleted, retry.id, () => ready), deleted);
  assert.deepEqual(meetingReports(deleted), [legacy]);
});

test("meeting health distinguishes missing, running, failed and displayable results", () => {
  const demo = createDemo();
  const golden = demo.meetings.find((meeting) => meeting.id === "meeting-1");
  const other = demo.meetings.find((meeting) => meeting.id === "meeting-3");
  const detail = other.detail ?? defaultMeetingDetail(other);
  assert.deepEqual(golden.detail.health.scores, [4.3, 4.5, 3.8]);
  assert.equal(meetingHealthStatus(golden.detail, "failed"), "ready");
  assert.equal(meetingHealthStatus(detail), "pending");
  assert.equal(meetingHealthStatus(detail, "generating"), "generating");
  assert.equal(meetingHealthStatus(detail, "failed"), "failed");
  assert.equal(meetingHealthStatus({ ...detail, transcript: [] }), "unavailable");
  assert.equal(meetingHealthStatus({ ...detail, health: { scores: [null, 7, NaN], assessment: "" } }), "pending");
  assert.equal(meetingHealthStatus({ ...detail, health: { scores: [0, null, null], assessment: "" } }), "ready");
});

test("Chinese sample adds one isolated graph and respects collisions, deletion and edits", () => {
  const { withChineseReview, chineseReviewId } = loadCompiled(path.join(root, "data/chinese-design-review"));
  const before = createDemo(now);
  const original = structuredClone(before);
  const result = withChineseReview(before);
  assert.deepEqual(before, original);
  assert.deepEqual(result.meetings.slice(0,-1), before.meetings);
  assert.deepEqual(result.collections.slice(0,-2), before.collections);
  assert.deepEqual(result.people.slice(0,-4), before.people);
  assert.deepEqual(result.memberships.slice(0,-2), before.memberships);
  assert.deepEqual(result.conversations, before.conversations);
  assert.equal(withChineseReview(result), result);
  for (const field of ["meetings", "people", "collections"]) {
    const collision = {...before, [field]: [...before[field], {...result[field].at(-1), name: "Existing"}]};
    assert.equal(withChineseReview(collision), collision);
  }
  const meeting = result.meetings.at(-1);
  assert.equal(meeting.id, chineseReviewId);
  const ids = new Set(meeting.detail.transcript.map(s=>s.id));
  assert.equal(ids.size, meeting.detail.transcript.length);
  for (const body of [meeting.detail.summaryDocument, ...meeting.detail.reports.map(r=>r.content)]) {
    const matches = [...body.matchAll(/#transcript-([^\s)]+)/g)];
    assert.ok(matches.length);
    for (const m of matches) assert.ok(ids.has(m[1]));
  }
  for (const item of [...meeting.detail.actions, ...meeting.detail.clarifications]) {
    assert.ok(item.sourceSegmentIds.length && item.sourceSegmentIds.every(id=>ids.has(id)));
  }
  meeting.title = "edited";
  assert.equal(withChineseReview(migrateWorkspace(result, now)).meetings.at(-1).title, "edited");
  const deleted = {...result, meetings: before.meetings};
  assert.equal(withChineseReview(deleted), deleted);
});

const { dateBounds, resolveScope, allMeetings } = loadCompiled(path.join(root, "lib/chat-scope"));
const { globalReply } = loadCompiled(path.join(root, "lib/global-reply"));

test("scope uses distinct existing members and never widens a missing or empty selection", () => {
  const [a, b, c] = createDemo(now).meetings;
  const data = { meetings: [a, b, c], collections: [{id:"x",name:"X"},{id:"y",name:"Y"},{id:"z",name:"Empty"}],
    memberships: [
      {meetingId:a.id,collectionId:"x"}, {meetingId:a.id,collectionId:"y"},
      {meetingId:b.id,collectionId:"y"}, {meetingId:c.id,collectionId:"deleted"},
    ] };
  const scope = ids => ({type:"collection",collectionIds:ids,meetingIds:[]});
  assert.deepEqual(resolveScope(data,scope(["x","y"]),now).effectiveMeetingIds,[a.id,b.id]);
  for (const ids of [[],["z"],["deleted"]]) assert.equal(resolveScope(data,scope(ids),now).effectiveCount,0);
  assert.deepEqual(resolveScope(data,scope(["deleted","x"]),now).missingIds,["deleted"]);
  assert.deepEqual(resolveScope(data,{...allMeetings,type:"selected-meetings",meetingIds:["missing"]},now).effectiveMeetingIds,[]);
  assert.equal(resolveScope({...data,meetings:[]},allMeetings,now).effectiveCount,0);
});

test("civil ranges validate calendar input and cover full inclusive days", () => {
  const anchor = new Date(2026,11,7,9);
  for (const [type, start, end] of [
    ["today",[2026,11,7],[2026,11,8]], ["week",[2026,11,7],[2026,11,14]],
    ["last7",[2026,11,1],[2026,11,8]], ["last30",[2026,10,8],[2026,11,8]],
    ["month",[2026,11,1],[2027,0,1]],
  ]) {
    const bounds=dateBounds({type},anchor);
    assert.equal(+bounds.start,+new Date(...start)); assert.equal(+bounds.end,+new Date(...end));
  }
  const custom = (from,to)=>dateBounds({type:"custom",from,to},anchor);
  assert.equal(+custom("2026-12-31","2027-01-01").end,+new Date(2027,0,2));
  assert.equal(+custom("2026-11-30","2026-11-30").end,+new Date(2026,11,1));
  for (const [from,to] of [["",""],["2026-02-30","2026-03-01"],["2027-01-01","2026-12-01"]]) assert.equal(custom(from,to).valid,false);
});

test("each supported intent references only resolved meetings and verified segments", () => {
  const data=createDemo(now);
  const permitted=data.meetings.slice(0,2);
  for (const id of ["suggestion.recentDecisions","suggestion.outstandingActions","suggestion.thisWeek"]) {
    const answer=globalReply(id,"test",permitted,data.people,now);
    for (const claim of answer.claimSources) for (const ref of claim.sources) {
      const m=permitted.find(item=>item.id===ref.meetingId);
      assert.ok(m);
      if(ref.segmentId) assert.ok(m.detail.transcript.some(s=>s.id===ref.segmentId));
    }
    assert.deepEqual(globalReply(id,"test",[],data.people,now).referencedMeetingIds,[]);
  }
});

test("meeting identity follows the origin and sent scopes even without cited sources", () => {
  const { ordinary, originMeeting, crossedMeeting, meetingContext } = loadCompiled(path.join(root,"lib/conversation-identity"));
  const a=meetingContext("A"), b=meetingContext("B");
  const first={role:"user",id:"u1",contextSnapshot:a,referencedMeetingIds:[]};
  const thread={context:b,messages:[first],id:"original",meetingIntent:"ask"};
  assert.equal(originMeeting(thread),"A");
  assert.equal(crossedMeeting(thread,"A"),false);
  const sent={...thread,context:a,messages:[first,{...first,id:"u2",scopeSnapshot:{...b,effectiveMeetingIds:["B"]}},{...first,id:"u3"}]};
  assert.ok(crossedMeeting(sent,"A"));
  assert.ok(ordinary(sent));
  for(const intent of ["refine-summary","clarification"]) assert.equal(ordinary({...thread,meetingIntent:intent}),false);
  assert.equal(ordinary({...thread,messages:[{role:"assistant",summaryProposal:"Existing proposal"}]}),false);
  const wide={...thread,meetingIntent:undefined,origin:{entry:"global"},messages:[{...first,referencedMeetingIds:["A"]}]};
  assert.equal(originMeeting(wide),undefined);
});

test("membership edits and Undo affect only live selected pairs", () => {
  const d=createDemo(new Date("2026-12-09T06:00:00Z"));
  const [a,b]=d.collections, [one,two]=d.meetings;
  const pair=(c,m)=>({collectionId:c.id,meetingId:m.id,addedAt:m.start});
  const initial={...d,memberships:[pair(a,one),pair(b,one)]};
  const edited=changeMemberships(initial,[pair(a,two),pair(a,two)],[pair(a,one)]);
  assert.deepEqual(edited.memberships,[pair(b,one),pair(a,two)]);
  const undo=changeMemberships(edited,[pair(a,one)],[]);
  assert.deepEqual(changeMemberships(undo,[pair(a,one)],[]),undo);
  for (const gone of [{...edited,collections:[b]},{...edited,meetings:[two]}])
    assert.deepEqual(changeMemberships(gone,[pair(a,one)],[]),gone);
  assert.equal(edited.meetings,initial.meetings);
});

test("people use stable participant IDs and count only their own collection meetings", () => {
  const { participation, relatedCollections, latestStart, patchPerson } = loadCompiled(path.join(root, "lib/person-profile"));
  const data = createDemo(now);
  const [a, b, c] = data.meetings;
  const [person, twin] = data.people;
  twin.name = person.name;
  twin.aliases = ["L"];
  a.participants = [person.id, person.id, twin.id];
  b.participants = [person.id];
  c.participants = [twin.id];
  const [left, right] = data.collections;
  data.memberships = [
    {collectionId: left.id, meetingId: a.id}, {collectionId: left.id, meetingId: a.id},
    {collectionId: left.id, meetingId: b.id}, {collectionId: left.id, meetingId: c.id},
    {collectionId: right.id, meetingId: c.id}, {collectionId: "missing", meetingId: a.id},
  ];
  const index = participation([a, b, c]);
  assert.deepEqual([...index.get(person.id).keys()], [a.id, b.id]);
  assert.deepEqual([...index.get(twin.id).keys()], [a.id, c.id]);
  assert.deepEqual(relatedCollections(data, index.get(person.id)), [{collection: left, count: 2}]);
  assert.equal(latestStart(index.get(person.id).values()), Math.max(Date.parse(a.start), Date.parse(b.start)));
  const result = patchPerson(data, person.id, {name: "林", aliases: ["L"]}, now.toISOString());
  const updated = result.people.find(p => p.id === person.id);
  assert.equal(updated.name, "林");
  assert.deepEqual(result.people.find(p => p.id === twin.id), twin);
  assert.equal(updated.tone, person.tone);
  assert.equal(updated.organization, undefined);
  assert.deepEqual({...result, people: data.people}, data);
  assert.throws(() => patchPerson(data, "missing", {role:"Design"}, now.toISOString()));
});

test("completion belongs to the source meeting even with duplicate action IDs", () => {
  const { setActionCompleted } = loadCompiled(path.join(root, "lib/action-completion"));
  const data = createDemo(now);
  const meetings = data.meetings.slice(0,2).map(m => ({...m,detail:{...defaultMeetingDetail(m),actions:[{id:"same",meetingId:m.id,completed:false,dueDate:""}]}}));
  const result = setActionCompleted({...data,meetings}, meetings[1].id, "same", true);
  assert.equal(result.meetings[0], meetings[0]);
  assert.equal(result.meetings[1].detail.actions[0].completed, true);
  assert.equal(result.conversations, data.conversations);
  assert.deepEqual(setActionCompleted(result, meetings[1].id, "same", false).meetings, meetings);
});
