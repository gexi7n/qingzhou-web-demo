import type { Meeting, Person, WorkspaceV2 } from "../types";

export function participation(meetings: readonly Meeting[]) {
  const result = new Map<string, Map<string, Meeting>>();
  for (const meeting of meetings) {
    for (const personId of new Set(meeting.participants)) {
      let records = result.get(personId);
      if (!records) result.set(personId, (records = new Map()));
      records.set(meeting.id, meeting);
    }
  }
  return result;
}

export function latestStart(meetings: Iterable<Meeting>) {
  let latest = -Infinity;
  for (const m of meetings) {
    const time = Date.parse(m.start);
    if (Number.isFinite(time)) latest = Math.max(latest, time);
  }
  return latest;
}

export function relatedCollections(
  data: WorkspaceV2,
  records: Map<string, Meeting>,
) {
  const byCollection = new Map<string, Set<string>>();
  for (const row of data.memberships) {
    if (!records.has(row.meetingId)) continue;
    let ids = byCollection.get(row.collectionId);
    if (!ids) byCollection.set(row.collectionId, (ids = new Set()));
    ids.add(row.meetingId);
  }
  return data.collections
    .filter((c) => byCollection.has(c.id))
    .map((c) => ({ collection: c, count: byCollection.get(c.id)!.size }));
}

export type ProfilePatch = Partial<
  Pick<Person, "name" | "aliases" | "organization" | "role">
>;
export function patchPerson(
  data: WorkspaceV2,
  id: string,
  changes: ProfilePatch,
  now: string,
) {
  if (!data.people.some((p) => p.id === id)) throw new Error("Missing person");
  return {
    ...data,
    people: data.people.map((person) =>
      person.id === id ? { ...person, ...changes, updatedAt: now } : person,
    ),
  };
}
