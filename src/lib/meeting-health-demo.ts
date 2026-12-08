import type { MeetingHealthRequestState } from "./meeting-health";
import type { MeetingHealth } from "../types/meeting-detail";

const requests = new Map<string, MeetingHealthRequestState>();
const listeners = new Set<() => void>();

export function subscribeToHealthRequests(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function getHealthRequest(meetingId: string) {
  return requests.get(meetingId);
}

function setHealthRequest(meetingId: string, state?: MeetingHealthRequestState) {
  if (state) requests.set(meetingId, state);
  else requests.delete(meetingId);
  listeners.forEach((listener) => listener());
}

// The demo deliberately uses a fixed fixture when analysis is requested.
// It does not evaluate the transcript or produce a real AI score.
function demoHealthResult(): MeetingHealth {
  return {
    source: "demo",
    scores: [3.5, 3.7, 3.3],
    assessment: "The discussion recorded a concrete outcome. Confirm ownership and deadlines at the next check-in.",
  };
}

export async function runDemoHealthRequest(meetingId: string, save: (health: MeetingHealth) => void) {
  if (getHealthRequest(meetingId) === "generating") return;
  setHealthRequest(meetingId, "generating");
  try {
    await new Promise<void>((resolve) => setTimeout(resolve, 900));
    save(demoHealthResult());
    setHealthRequest(meetingId);
  } catch {
    setHealthRequest(meetingId, "failed");
  }
}
