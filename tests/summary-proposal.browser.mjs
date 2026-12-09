import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const base = process.env.QINGZHOU_BROWSER_TEST_URL ?? "http://127.0.0.1:3000";
const password = process.env.QINGZHOU_BROWSER_TEST_PASSWORD;
assert(password, "Set QINGZHOU_BROWSER_TEST_PASSWORD.");

const browser = await chromium.launch();
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 800 }, reducedMotion: "reduce" });
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  const panel = page.locator("[data-assistant-meeting]");
  const button = (name, scope = page) => scope.getByRole("button", { name, exact: true });
  const card = panel.getByRole("region", { name: "Proposed summary", exact: true });
  const toolbar = page.getByRole("group", { name: "Summary review toolbar" });
  const normalToolbar = page.getByRole("group", { name: "Summary toolbar" });
  const state = () => page.evaluate(() => {
    const data = JSON.parse(localStorage.getItem("qingzhou.workspace.v1"));
    return {
      detail: data.meetings.find(meeting => meeting.id === "meeting-1").detail,
      proposals: data.conversations.filter(conversation => conversation.context.meetingIds.join() === "meeting-1")
        .flatMap(conversation => conversation.messages).filter(message => message.summaryProposal),
    };
  });
  async function request(question) {
    const input = panel.getByRole("textbox", { name: "Message assistant" });
    await input.fill(question);
    await button("Send message", panel).click();
    await panel.getByText("Preparing your revised summary...", { exact: true }).waitFor();
    await button("Review changes", card.last()).waitFor();
  }

  await page.goto(base + "/meetings/meeting-1");
  await page.getByLabel("Password", { exact: true }).fill(password);
  await button("Continue").click();
  await button("Refine summary", normalToolbar).click();
  const initial = await state();
  await panel.getByRole("heading", { name: "Refine your summary", exact: true }).waitFor();
  await button("Rewrite as an executive brief", panel).click();
  assert.equal(await panel.getByRole("textbox", { name: "Message assistant" }).inputValue(), "Rewrite as an executive brief");
  assert.equal((await state()).proposals.length, 0);
  await request("Rewrite as an executive brief");
  assert.deepEqual((await state()).detail, initial.detail);
  await button("Review changes", card.last()).click();
  await toolbar.waitFor();
  await card.last().getByText("Reviewing", { exact: true }).waitFor();
  await page.getByRole("heading", { name: "Executive brief", exact: true }).waitFor();
  await toolbar.getByText("Current", { exact: true }).click();
  await page.getByText("Viewing your current saved summary.", { exact: true }).waitFor();
  await toolbar.getByText("Proposed", { exact: true }).click();
  assert.deepEqual((await state()).detail, initial.detail);
  await button("Discard", toolbar).click();
  await card.last().getByText("Discarded", { exact: true }).waitFor();
  assert.deepEqual((await state()).detail, initial.detail);

  await request("Make it more concise");
  await request("Rewrite as a follow-up email");
  await card.nth(1).getByText("Superseded", { exact: true }).waitFor();
  await button("Review again", card.nth(1)).click();
  await toolbar.waitFor();
  await card.nth(1).getByText("Superseded", { exact: true }).waitFor();
  await button("Cancel", toolbar).click();
  assert.equal((await state()).proposals[1].summaryProposalState, "superseded");

  await button("Edit", normalToolbar).click();
  await page.locator(".tiptap[contenteditable=true]").press("End");
  await page.keyboard.type(" draft");
  await button("Review changes", card.last()).click();
  const guard = page.getByRole("alertdialog", { name: "Discard unsaved changes?" });
  await button("Keep editing", guard).click();
  await page.locator('[data-slot="alert-dialog-overlay"]').waitFor({ state: "detached" });
  assert.equal(await toolbar.count(), 0);
  await button("Review changes", card.last()).click();
  await button("Discard changes", guard).click();
  await toolbar.waitFor();
  assert.deepEqual((await state()).detail, initial.detail);
  await button("Close assistant", panel).click();
  assert.deepEqual((await state()).detail, initial.detail);
  await button("Apply changes", toolbar).click();
  await normalToolbar.waitFor();
  const saved = await state();
  assert.equal(saved.detail.summaryRevision, initial.detail.summaryRevision + 1);
  assert.match(saved.detail.summaryDocument, /## Follow-up email/);
  const refs = doc => new Set(doc.match(/\]\(#(?:action|transcript)-[^)]+\)/g));
  assert.deepEqual(refs(saved.detail.summaryDocument), refs(initial.detail.summaryDocument));
  assert.deepEqual(saved.detail.transcript, initial.detail.transcript);
  assert.deepEqual(saved.detail.actions, initial.detail.actions);
  assert.deepEqual(saved.detail.health, initial.detail.health);
  assert.deepEqual(saved.detail.reports, initial.detail.reports);
  assert.equal(saved.proposals.at(-1).summaryProposalState, "applied");

  await button("Refine summary", normalToolbar).click();
  await button("View proposal", card.last()).click();
  await toolbar.waitFor();
  assert.equal(await button("Apply changes", toolbar).count(), 0);
  await button("Cancel", toolbar).click();

  await button("Review again", card.first()).click();
  await page.getByRole("heading", { name: "Executive brief", exact: true }).waitFor();
  await card.first().getByText("Discarded", { exact: true }).waitFor();
  await toolbar.getByText("Current", { exact: true }).click();
  await page.getByRole("heading", { name: "Follow-up email", exact: true }).waitFor();
  await button("Cancel", toolbar).click();
  assert.deepEqual(await state(), saved);

  const secondTab = await page.context().newPage();
  await secondTab.goto(base + "/meetings/meeting-1");
  await button("Review again", card.first()).click();
  await toolbar.waitFor();
  await secondTab.evaluate(() => {
    const key = "qingzhou.workspace.v1";
    const workspace = JSON.parse(localStorage.getItem(key));
    const detail = workspace.meetings.find(meeting => meeting.id === "meeting-1").detail;
    detail.summaryRevision++;
    detail.summaryDocument += "\n\n## Saved in another tab";
    localStorage.setItem(key, JSON.stringify(workspace));
  });
  await toolbar.getByText("Current", { exact: true }).click();
  await page.getByRole("heading", { name: "Saved in another tab", exact: true }).waitFor();
  await button("Apply changes", toolbar).click();
  await page.getByText(/Could not apply this revision/).waitFor();
  assert.match((await state()).detail.summaryDocument, /Saved in another tab/);
  assert.equal((await state()).proposals[0].summaryProposalState, "discarded");
  await button("Cancel", toolbar).click();
  await secondTab.close();

  await button("Review again", card.first()).click();
  await button("Apply changes", toolbar).click();
  await normalToolbar.waitFor();
  const historical = await state();
  assert.match(historical.detail.summaryDocument, /## Executive brief/);
  assert.equal(historical.proposals[0].summaryProposalState, "applied");
  assert.deepEqual(historical.proposals[0], { ...saved.proposals[0], summaryProposalState: "applied" });
  assert.deepEqual(historical.proposals.slice(1), saved.proposals.slice(1));

  await button("View proposal", card.nth(2)).click();
  await page.getByRole("heading", { name: "Follow-up email", exact: true }).waitFor();
  await button("Cancel", toolbar).click();

  await request("Focus on decisions and next steps");
  await page.emulateMedia({ colorScheme: "dark" });
  await page.setViewportSize({ width: 390, height: 760 });
  await button("Review changes", card.last()).click();
  await toolbar.waitFor();
  const scroll = page.locator("[data-meeting-scroll]");
  assert(await scroll.evaluate(el => el.scrollWidth <= el.clientWidth));
  await scroll.evaluate(el => { el.scrollTop = el.scrollHeight; });
  assert(await toolbar.evaluate(el => el.getBoundingClientRect().top >= el.closest("[data-meeting-scroll]").getBoundingClientRect().top));
  await button("Discard", toolbar).click();
  await panel.getByRole("heading", { name: "AI Assistant" }).waitFor();
  assert.deepEqual((await state()).detail, historical.detail);
  const unavailable = await page.evaluate(() => {
    const key = "qingzhou.workspace.v1";
    const workspace = JSON.parse(localStorage.getItem(key));
    const messages = workspace.conversations.find(conversation => conversation.context.meetingIds.join() === "meeting-1").messages;
    const proposal = messages.find(message => message.summaryProposalState === "discarded");
    delete proposal.summaryProposal;
    localStorage.setItem(key, JSON.stringify(workspace));
    return proposal.summaryProposalState;
  });
  assert.equal(unavailable, "discarded");
  await page.reload();
  await button("Refine summary", normalToolbar).click();
  const missingCard = card.filter({ has: page.getByText("Discarded", { exact: true }) });
  await missingCard.waitFor();
  assert.equal(await missingCard.getByRole("button").count(), 0);

  const legacy = await page.evaluate(() => {
    const key = "qingzhou.workspace.v1";
    const workspace = JSON.parse(localStorage.getItem(key));
    const context = { type: "meeting", meetingIds: ["meeting-1"], collectionIds: [] };
    const createdAt = new Date("2026-12-01T02:00:00Z").toISOString();
    const message = { createdAt, contextSnapshot: context, referencedMeetingIds: [] };
    const legacy = { id: "previous-mixed-chat", title: "Previous mixed thread", context, createdAt, updatedAt: createdAt, messages: [
      { ...message, id: "old-ask", role: "user", content: "Previous unclassified question" },
      { ...message, id: "old-proposal", role: "assistant", content: "Previous proposal",
        summaryProposal: "## Original historical proposal\n\nThe pilot team owns the next review.", summaryProposalState: "superseded" },
    ] };
    workspace.conversations.push(legacy);
    localStorage.setItem(key, JSON.stringify(workspace));
    return legacy;
  });
  await page.reload();
  await button("Refine summary", normalToolbar).click();
  assert.equal(await panel.getByText("Previous unclassified question").count(), 0);
  await button("Chat history", panel).click();
  await page.getByRole("group", { name: "Previous conversations" }).getByRole("menuitem", { name: legacy.title }).click();
  await panel.getByText("Previous unclassified question").waitFor();
  assert.equal(await panel.getByRole("textbox", { name: "Message assistant" }).count(), 0);
  await button("Review again", card).click();
  await page.getByRole("heading", { name: "Original historical proposal" }).waitFor();
  await button("Cancel", toolbar).click();
  await button("Review again", card).click();
  await button("Apply changes", toolbar).click();
  await card.getByText("Applied", { exact: true }).waitFor();
  await button("Close assistant", panel).click();
  await normalToolbar.waitFor();
  const storedLegacy = await page.evaluate(() => JSON.parse(localStorage.getItem("qingzhou.workspace.v1"))
    .conversations.find(item => item.id === "previous-mixed-chat"));
  legacy.messages[1].summaryProposalState = "applied";
  assert.deepEqual(storedLegacy, legacy);

  await page.goto(base + "/design-system#summary-proposal");
  const gallery = page.locator("#summary-proposal");
  await button("Review changes", gallery).click();
  await gallery.getByRole("heading", { name: "Executive brief" }).waitFor();
  assert.deepEqual(errors, []);
  console.log("PASS proposal history, apply/discard, no-op preview, stale-write protection, missing content, editor guard, references, narrow/dark and Gallery");
} finally {
  await browser.close();
}
