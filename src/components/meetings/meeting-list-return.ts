import type { Filters } from "./meetings-toolbar";

// Only the originating browser history entry can resume this in-tab visit.
let visit: { token: string; url: string; id: string; top: number; filters: Filters } | undefined;

export function rememberMeetingLink(id: string, link: HTMLAnchorElement, filters: Filters) {
  const token = crypto.randomUUID();
  history.replaceState({ ...history.state, meetingListVisit: token }, "");
  visit = { token, url: location.href, id, top: link.getBoundingClientRect().top, filters };
}

export function returningMeeting() {
  if (visit && visit.url === location.href && visit.token === history.state?.meetingListVisit) return visit;
}

export function finishMeetingReturn(token: string) {
  if (visit?.token === token) visit = undefined;
}
