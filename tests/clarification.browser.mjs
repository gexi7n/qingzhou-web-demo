import assert from "node:assert/strict";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)("playwright");
const base = process.env.QINGZHOU_BROWSER_TEST_URL ?? "http://127.0.0.1:3000";
const password = process.env.QINGZHOU_BROWSER_TEST_PASSWORD;
assert(password, "Set QINGZHOU_BROWSER_TEST_PASSWORD.");

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 800 }, reducedMotion: "reduce" });
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  const button = (name, scope = page) => scope.getByRole("button", { name, exact: typeof name === "string" });
  const panel = page.locator("[data-assistant-meeting]");
  const active = panel.getByRole("region", { name: "Active clarification", exact: true });
  const review = panel.getByRole("region", { name: "Clarification review", exact: true });
  const summary = page.getByRole("group", { name: "Summary toolbar" });
  const reviewToolbar = page.getByRole("group", { name: "Summary review toolbar" });
  async function checkProgress(reviewed, total) {
    const progress = active.getByRole("progressbar", { name: "Clarification review progress" });
    const percent = Math.round(reviewed / total * 100);
    assert.equal(await progress.getAttribute("aria-valuenow"), String(percent));
    assert.equal(await progress.getAttribute("aria-valuemax"), "100");
    assert.equal(await progress.getAttribute("aria-valuetext"), `${percent}% · ${reviewed} of ${total} questions reviewed`);
    assert.equal(await progress.locator("div").evaluate(fill => fill.style.width), percent + "%");
  }
  const state = () => page.evaluate(() => JSON.parse(localStorage.getItem("qingzhou.workspace.v1"))
    .meetings.find(meeting => meeting.id === "meeting-1").detail);

  await page.goto(base + "/meetings/meeting-1");
  await page.getByLabel("Password", { exact: true }).fill(password);
  await button("Continue").click();
  await summary.waitFor();
  await button(/Clarify, 2 pending/).click();
  await checkProgress(0, 2);
  await button("Skip", active).click();
  await active.getByText("Question 2 of 2", { exact: true }).waitFor();
  await checkProgress(1, 2);
  await button(/Clarify, 2 pending/).waitFor();
  await button("Previous", active).click();
  await active.getByText("Question 1 of 2", { exact: true }).waitFor();
  await checkProgress(1, 2);
  await button("Skip", active).click();
  await checkProgress(1, 2);
  await button("Ask AI").click();
  await button("New chat", panel).click();
  assert.equal(await active.count(), 0);
  await button(/Clarify, 2 pending/).click();
  await checkProgress(1, 2);
  await page.reload();
  await button(/Clarify, 2 pending/).click();
  await active.getByText("Question 2 of 2", { exact: true }).waitFor();
  await checkProgress(1, 2);
  await page.evaluate(() => {
    const key = "qingzhou.workspace.v1";
    const stored = JSON.parse(localStorage.getItem(key));
    const detail = stored.meetings.find(meeting => meeting.id === "meeting-1").detail;
    const segment = detail.transcript[0];
    detail.clarifications.push({ id: "decision-fixture", type: "decision", originalValue: "What did the speaker discuss?",
      sourceSegmentIds: [segment.id], suggestedValues: ["The pilot scope", "Follow-up ownership"], status: "pending" });
    localStorage.setItem(key, JSON.stringify(stored));
  });
  await page.reload();
  const before = await state();
  await button("Refine summary", summary).click();
  await button("Make it more concise", panel).click();
  await button("Send message", panel).click();
  await button("Review changes", panel).waitFor();
  await button(/Clarify, 3 pending/).click();
  await button("Previous", active).click();
  await active.getByText("Question 1 of 3", { exact: true }).waitFor();
  assert.equal(await button("Review changes", panel).count(), 0);
  assert.equal(await panel.getByRole("region", { name: "Suggested questions" }).count(), 0);
  assert(await button("Confirm", active).isDisabled());
  const source = button(/^View clarification source · /, active);
  await source.hover();
  const preview = page.getByRole("dialog", { name: "Original transcript" });
  const excerpt = preview.getByText(before.transcript[0].text, { exact: true });
  await excerpt.waitFor();
  assert(await excerpt.evaluate(text => getComputedStyle(text).webkitLineClamp === "8"
    && text.scrollHeight > text.clientHeight && text.scrollWidth === text.clientWidth));
  await panel.getByRole("heading", { name: "AI Assistant" }).hover();
  await preview.waitFor({ state: "hidden" });
  const firstCandidate = active.getByRole("radio").first();
  const participant = await firstCandidate.textContent();
  await firstCandidate.click();
  await button("Confirm", active).click();
  await active.getByText("Question 2 of 3", { exact: true }).waitFor();
  await checkProgress(1, 3);
  await button(/Clarify, 2 pending/).waitFor();
  await button("Previous", active).click();
  assert.equal(await active.getByRole("textbox", { name: "Speaker name" }).inputValue(), participant.trim());
  await active.getByRole("textbox", { name: "Speaker name" }).fill("Confirmed speaker example");
  await button("Confirm", active).click();
  await active.getByText("Question 2 of 3", { exact: true }).waitFor();
  await checkProgress(1, 3);
  await button(/Clarify, 2 pending/).waitFor();
  await active.getByRole("textbox", { name: "Replacement term" }).fill("Draft pilot term");
  await button("Close assistant", panel).click();
  await button(/Clarify, 2 pending/).click();
  assert.equal(await active.getByRole("textbox", { name: "Replacement term" }).inputValue(), "Draft pilot term");
  await button("Skip", active).click();
  await active.getByText("Decision clarification", { exact: true }).waitFor();
  await checkProgress(2, 3);
  await button(/Clarify, 2 pending/).waitFor();
  await active.getByRole("radio", { name: "The pilot scope" }).click();
  await button("Confirm", active).click();
  await review.getByText("2 confirmed · 1 skipped", { exact: true }).waitFor();
  await button(/Clarify, 1 pending/).waitFor();
  assert.equal((await state()).summaryDocument, before.summaryDocument);
  const results = panel.getByRole("article", { name: "Confirmed clarification" });
  await results.first().getByText("Confirmed speaker example", { exact: true }).waitFor();
  await panel.getByRole("article", { name: "Skipped clarification" }).getByText("Skipped for now").waitFor();

  await page.emulateMedia({ colorScheme: "dark" });
  await page.setViewportSize({ width: 390, height: 760 });
  await page.getByRole("dialog", { name: "AI Assistant" }).waitFor();
  assert(await panel.evaluate(element => {
    const region = element.querySelector('[aria-label="Assistant conversation"]');
    return region.scrollWidth <= region.clientWidth;
  }));
  await button("Generate revised summary", review).click();
  const proposal = panel.getByRole("region", { name: "Proposed summary" }).last();
  await proposal.getByText(/Confirmed speaker example/).waitFor();
  await button("Review changes", proposal).click();
  await reviewToolbar.waitFor();
  assert.equal((await state()).summaryDocument, before.summaryDocument);
  await page.getByRole("heading", { name: "Confirmed clarification answers" }).waitFor();
  await button("Discard", reviewToolbar).click();
  await review.waitFor();
  assert.equal((await state()).clarifications.filter(item => item.status === "confirmed").length, 2);
  assert.equal((await state()).summaryDocument, before.summaryDocument);
  await button("Review again", proposal).click();
  await page.getByRole("heading", { name: "Confirmed clarification answers" }).waitFor();
  await button("Cancel", reviewToolbar).click();
  await proposal.getByText("Discarded", { exact: true }).waitFor();

  await button("Answer question", panel).click();
  await active.getByRole("textbox", { name: "Replacement term" }).fill("Confirmed term example");
  await button("Confirm", active).click();
  await review.getByText("3 confirmed · 0 skipped", { exact: true }).waitFor();
  await button("Finish for now", review).click();
  await button("Clarify", summary).click();
  await review.getByText("3 confirmed · 0 skipped", { exact: true }).waitFor();
  await button("Generate revised summary", review).click();
  await button("Review changes", proposal).click();
  await button("Apply changes", reviewToolbar).click();
  await review.waitFor();
  const after = await state();
  assert.match(after.summaryDocument, /Confirmed term example/);
  assert(after.summaryDocument.startsWith(before.summaryDocument.trimEnd()));
  assert.deepEqual(after.transcript, before.transcript);
  const taskProposals = await page.evaluate(() => JSON.parse(localStorage.getItem("qingzhou.workspace.v1"))
    .conversations.filter(item => item.context.meetingIds[0] === "meeting-1")
    .map(item => [item.meetingIntent, item.messages.filter(message => message.summaryProposal).map(message => message.summaryProposalState ?? "draft")]));
  assert.deepEqual(Object.fromEntries(taskProposals), { clarification: ["discarded", "applied"], "refine-summary": ["draft"] });
  await button("Reopen as unresolved", results.first()).click();
  await active.getByText("Speaker identification", { exact: true }).waitFor();
  await checkProgress(2, 3);
  await button("Close assistant", panel).click();
  await button(/Clarify, 1 pending/).waitFor();

  await page.goto(base + "/design-system#clarification");
  const gallery = page.locator("#clarification");
  await gallery.getByLabel("Clarification preview").selectOption("confirmed");
  await gallery.getByText("3 confirmed · 0 skipped", { exact: true }).waitFor();
  await gallery.getByLabel("Clarification preview").selectOption("speaker");
  for (let index = 0; index < 3; index++) await button("Skip", gallery).click();
  await gallery.getByText("0 confirmed · 3 skipped", { exact: true }).waitFor();
  assert(await button("Generate revised summary", gallery).isDisabled());
  await button("Finish for now", gallery).click();
  await gallery.getByRole("status").getByText("Clarification paused. The current summary is unchanged.").waitFor();
  const toolbarExample = page.locator("#summary-toolbar");
  const completedExample = toolbarExample.getByRole("group", { name: "Completed summary toolbar" });
  await button("Clarify", completedExample).click();
  await toolbarExample.getByRole("status").getByText("Clarify selected in the preview.").waitFor();
  const emptyExample = toolbarExample.getByRole("group", { name: "No clarification summary toolbar" });
  assert.equal(await button("Clarify", emptyExample).count(), 0);
  assert.deepEqual(errors, []);
  console.log("PASS clarification evidence, candidates, drafts, Previous, Skip, counts, review, proposal discard/apply, narrow/dark and Gallery");
} finally {
  await browser.close();
}
