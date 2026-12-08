const segments = {
  kickoff: [
    "line-0",
    "p0",
    0,
    28,
    "Today we need to agree on what the first Qingzhou web pilot actually proves. A participant should be able to find a past meeting, understand what was decided, and check where that decision came from. Let's walk through the navigation, the meeting document, and the handoff to action items. Then we'll agree on what the team needs to verify before inviting the pilot cohort.",
  ],
  navigation: [
    "line-1",
    "p1",
    30,
    58,
    "I've updated the workspace navigation so Meetings and Collections are the two starting points. Meetings stays the chronological view. Collections groups related work. The original meeting still lives in one place, even when it belongs to both Product & Design and Management. I've finished the label and routing pass. Please use the pilot walkthrough to check that this distinction is obvious.",
  ],
  assistant: [
    "line-2",
    "p2",
    60,
    88,
    "I'll review the responsive layouts. On a wide desktop, the assistant should open beside the notes so I can keep my place. As the available width gets tight, the assistant should open as a sheet so the document remains readable. I'll also check that jumping from an answer to its transcript source gets the sheet out of the way on mobile.",
  ],
  criteria: [
    "line-3",
    "p3",
    90,
    118,
    "I'll record the pilot acceptance criteria. The walkthrough needs to cover opening a meeting, finding a decision, jumping to the transcript, and checking the owner and due date of a follow-up. A successful run means the reviewer finds those on their own. I'll also note what counts as a blocker so we agree on what has to be resolved before invitations go out.",
  ],
  ownership: [
    "line-4",
    "p0",
    120,
    149,
    "That's the right split. Sarah owns navigation and will help us put feedback in one place. James owns layout validation, and Nina owns the written checklist. I'll run the end-to-end rehearsal after those pieces are ready. We'll use the Design Review meeting itself as the sample so we can point to a specific decision and check it against the transcript.",
  ],
  entryFlow: [
    "line-5",
    "p1",
    278,
    322,
    "I want both entry paths tested. Start in Meetings once, and then locate the same review from Product & Design. Both should open the same document with the same tasks. On the detail page, the Meetings breadcrumb should remain the clearest route back to the chronological list. Also check the first collection name and the extra collection count against the actual memberships.",
  ],
  document: [
    "line-6",
    "p3",
    492,
    536,
    "The default view should read like a decision document. Start with why the meeting mattered, then explain the trade-offs and what the team committed to. Put metrics and the consultant's interpretation in Insights. Keep owners and due dates in Action Items, and the actual discussion in Transcript. A reader should be able to follow a recommendation back to the original discussion without hunting for the same wording.",
  ],
  dock: [
    "line-7",
    "p2",
    790,
    835,
    "For the desktop check, open the assistant while reading the decisions and make sure the document is still usable. Ask about this meeting, switch tabs, and check that the existing conversation is still there. On a smaller screen, open the same assistant as a sheet. Follow one source and verify that the sheet closes and the right transcript excerpt is in view.",
  ],
  revision: [
    "line-8",
    "p3",
    1016,
    1064,
    "One release case we need in the checklist is a corrected transcript. A reviewer may fix a name or an individual line and just want to save that edit. In that case the existing summary should stay in place and show that it is based on an earlier transcript. Regeneration should explicitly ask for confirmation. I want us to test cancel as well as saving and regenerating.",
  ],
  responsive: [
    "line-9",
    "p2",
    1300,
    1344,
    "I'll run the same evidence and follow-up flow at 1440, 1024, and 390 pixels. At 1024, make sure a long title can wrap without pushing the actions off screen. At 390, check that all four tabs remain reachable and that the highlighted transcript excerpt is visible after a source jump. If the mobile keyboard covers the destination, I'll treat that as a blocker.",
  ],
  pilotScope: [
    "line-10",
    "p0",
    1592,
    1634,
    "Let's use the research cohort for this pilot and start with a guided rehearsal. We're evaluating the in-app review loop. Live recording, external sharing, and automated task export can wait. I want us to measure whether somebody can recover a decision and find the owner of the next step with the information already in the workspace.",
  ],
  releaseGate: [
    "line-11",
    "p3",
    1903,
    1949,
    "For the release gate, a reviewer must complete both entry paths and verify a decision against its source. They must also find one follow-up and read its owner and due date. A broken link, missing owner, or an interaction that stops the mobile walkthrough blocks invitations. A spacing issue can go in the feedback log if it doesn't hide content or prevent an action.",
  ],
  mobileRisk: [
    "line-12",
    "p2",
    2100,
    2148,
    "The risk I'm watching is the handoff from the mobile assistant sheet to the highlighted transcript line. The page can look fine on its own while that transition still leaves the user behind the sheet or scrolled to the wrong place. I'd like us to get at least one result from an actual pilot reviewer, because the team already knows what to click.",
  ],
  feedback: [
    "line-13",
    "p1",
    2270,
    2314,
    "I'll set up the pilot feedback log before Alex's rehearsal. Each entry should say where the reviewer started, their viewport, the step they attempted, what they saw, and who owns the follow-up. If the issue involves a decision or task source, include the timestamp. That will let us separate a broken path from a preference about wording or spacing.",
  ],
  rehearsal: [
    "line-14",
    "p0",
    2470,
    2520,
    "I'll run the pilot workflow rehearsal once James's layout check, Nina's acceptance checklist, and Sarah's feedback log are ready. I'll ask a reviewer to start from Meetings, then from Collections, verify a decision against the transcript, and find the owner and due date of a follow-up. We'll use the logged result to decide whether invitations can go out.",
  ],
  closing: [
    "line-15",
    "p0",
    2590,
    2640,
    "To close: the navigation update is in place. The remaining work is responsive validation, the written acceptance criteria, the feedback log, and the rehearsal. We haven't picked an invitation date yet because it depends on that last check. Once the reviewer completes the flow and any blockers are resolved, we'll confirm the date and open the pilot to the research cohort.",
  ],
} as const;

export const designTranscript = Object.values(segments);

function source(label: string, segment: keyof typeof segments) {
  return `[${label}](#transcript-${segments[segment][0]})`;
}

export const designTasks = [
  [
    "navigation",
    "Update the workspace navigation",
    "p1",
    segments.navigation[0],
  ],
  ["responsive", "Review responsive layouts", "p2", segments.assistant[0]],
  ["criteria", "Record pilot acceptance criteria", "p3", segments.criteria[0]],
  [
    "pilot-feedback",
    "Set up the pilot feedback log",
    "p1",
    segments.feedback[0],
  ],
  [
    "pilot-rehearsal",
    "Run the pilot workflow rehearsal",
    "p0",
    segments.rehearsal[0],
  ],
] as const;

export const designSummary = `## Meeting objective
Agree on what the first Qingzhou web pilot should prove and define what a reviewer must be able to do before the research cohort is invited. The team used this design review as the test case: find the meeting, understand a decision, verify it against the discussion, and identify the next person responsible. ${source("Hear Alex frame the review", "kickoff")}.

## Key takeaways
- **Meetings and Collections are two ways into the same meeting.** Meetings provides the chronological view. Collections groups the same records by workstream, including meetings that belong to more than one collection.
- **The Summary is the starting point for reading.** Insights houses the assessment, Action Items tracks commitments, and Transcript provides the evidence behind the decisions.
- **The pilot has a release gate.** The team will invite the research cohort after a reviewer completes the walkthrough and the team resolves any issue that blocks it.

## Discussion highlights
### Navigation and meeting discovery
Sarah completed the initial navigation pass, including the labels and routes for Meetings and Collections. The review should be discoverable from its place in the chronological list and from Product & Design, and both paths should open the same summary and tasks. Reviewers will check that the Meetings breadcrumb remains clear and that the collection label and additional count reflect actual memberships. ${source("Read Sarah’s two-path check", "entryFlow")}.

### Reading and verifying a decision
Nina proposed structuring the meeting around decisions and commitments so a reviewer can understand what happened before examining the full transcript. The summary should explain the reasoning behind a decision, then let the reader open the relevant excerpt. Insights adds an interpretation of the meeting, while the underlying conversation remains in Transcript. Owners and dates live in Action Items so the same commitment can be checked from either the summary or the task list. ${source("Read the document structure discussion", "document")}.

### Assistant behavior across screen sizes
James will check the same workflow at 1440, 1024, and 390 pixels. On a wide desktop, the docked assistant should let the reader discuss a decision while keeping the document in view. On narrow screens, the assistant opens as a sheet and closes when the reader selects a transcript source. The test also covers long titles, access to all four tabs, and whether the highlighted excerpt is visible after the jump. ${source("Read the responsive test plan", "responsive")}.

### Correcting the transcript
Reviewers may need to correct a line without changing the decisions recorded in the existing summary. Saving the transcript alone keeps the summary and surfaces its earlier revision. If the correction warrants an updated summary, the reviewer can explicitly confirm regeneration. Nina will include cancel, save-only, and regenerate in the checklist so all three outcomes are exercised. ${source("Read the transcript correction discussion", "revision")}.

### Pilot boundaries and release readiness
The first rollout is scoped to the research cohort. The rehearsal uses the in-app review workflow, with live recording, external sharing, and automated task export deferred. The reviewer must complete both entry paths, validate one decision against a transcript source, and find the owner and due date of one follow-up. Broken sources, missing ownership, and mobile interactions that stop the walkthrough block invitations. The feedback log can hold smaller issues for triage. ${source("Read the release gate", "releaseGate")}.

## Key decisions
1. Use Meetings for chronological discovery and Collections for organizing related work.
2. Open meeting details in Summary and link decisions and follow-up to the underlying evidence.
3. Keep a docked assistant on wide desktops and use a sheet at narrower widths.
4. Preserve the current summary when saving transcript edits unless the reviewer confirms regeneration.
5. Rehearse the review workflow with the research cohort in mind and resolve blockers before sending invitations.

## Open questions
- **Mobile source handoff.** The team still needs a reviewer to confirm that selecting an assistant citation closes the sheet and reveals the intended excerpt. ${source("Read the mobile risk", "mobileRisk")}.
- **Invitation date.** Alex will confirm it after the walkthrough and blocker review. ${source("Read the closing agreement", "closing")}.

## Next steps
- [Update the workspace navigation](#action-navigation) — Sarah Chen completed the label and routing pass. The rehearsal will check both entry paths.
- [Review responsive layouts](#action-responsive) — James Lee will run the source and follow-up flows at the three agreed widths.
- [Record pilot acceptance criteria](#action-criteria) — Nina Patel will write the tasks, expected outcomes, and blocker definitions.
- [Set up the pilot feedback log](#action-pilot-feedback) — Sarah Chen will capture each reviewer’s entry path, viewport, attempted step, outcome, and follow-up owner.
- [Run the pilot workflow rehearsal](#action-pilot-rehearsal) — Alex Morgan will run the walkthrough when the layout check, checklist, and feedback log are ready.`;

export const designAssessment =
  "The team agreed on a concrete pilot outcome and named owners for the remaining work. The release gate is specific, but it has yet to be exercised with a reviewer. The main outstanding risk is the mobile handoff from the assistant sheet to a highlighted transcript excerpt.";

export const designScores: MeetingHealth["scores"] = [4.3, 4.5, 3.8];

export const designMetricAnalysis = [
  "The review produced an observable pilot outcome and put live recording, external sharing, and automated task export outside this round.",
  "The team agreed on the separation between Meetings and Collections, the four document views, and the desktop and narrow-screen assistant behavior.",
  "Owners and blocker criteria are clear. The invitation date remains open, and the mobile source handoff still needs a reviewer’s result.",
] as const;

export const designReport = `## Executive Summary
The design review turned the web pilot into a concrete test: a reviewer should find this meeting through both workspace entry paths, verify one decision against its source, and identify who owns a follow-up. The team assigned owners and agreed to rehearse the workflow before inviting the research cohort. ${source("Review the pilot scope", "pilotScope")}.

## Key Findings
- **Value (ROM ${designScores[0].toFixed(1)}).** ${designMetricAnalysis[0]}
- **Consensus (CQ ${designScores[1].toFixed(1)}).** ${designMetricAnalysis[1]}
- **Decision quality (DQ ${designScores[2].toFixed(1)}).** ${designMetricAnalysis[2]} ${source("Review the blocker criteria", "releaseGate")}.

## Recommendations
- Give the reviewer the same tasks at desktop and mobile widths. For each source jump, check that the intended excerpt is in view and that the assistant sheet has closed on mobile. ${source("Review the assistant source flow", "dock")}.
- Capture evidence and an owner for each issue. Separate broken paths and missing ownership from wording or spacing feedback. ${source("Review the feedback log plan", "feedback")}.

## Next Steps
- [Review responsive layouts](#action-responsive) and [record pilot acceptance criteria](#action-criteria) before the rehearsal.
- [Set up the pilot feedback log](#action-pilot-feedback) and [run the pilot workflow rehearsal](#action-pilot-rehearsal). Use the result to decide whether invitations can go out.`;
import type { MeetingHealth } from "@/types/meeting-detail";
