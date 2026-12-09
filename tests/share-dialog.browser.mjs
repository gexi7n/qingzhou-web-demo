import assert from "node:assert/strict";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)("playwright");
const base = process.env.QINGZHOU_BROWSER_TEST_URL ?? "http://127.0.0.1:3000";
const password = process.env.QINGZHOU_BROWSER_TEST_PASSWORD;
assert(password, "Set QINGZHOU_BROWSER_TEST_PASSWORD.");

const browser = await chromium.launch();
try {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 800 },
    permissions: ["clipboard-read", "clipboard-write"],
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  const title = "Share meeting";
  const dialog = page.getByRole("dialog", { name: /^(Share meeting|Sharing preview)$/ });
  const trigger = page.getByRole("button", { name: title, exact: true });
  const button = name => dialog.getByRole("button", { name, exact: true });
  const content = name => dialog.getByRole("checkbox", { name, exact: typeof name === "string" });
  const access = dialog.getByRole("combobox", { name: "Link access" });
  const preview = dialog.getByRole("region", { name: "Share preview" });
  const key = "qingzhou.demo-share.v1:meeting-1";
  const notice = dialog.getByText("The full meeting transcript will be visible to people who can access this link.", { exact: true });

  await page.goto(base + "/meetings/meeting-1");
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await trigger.waitFor();
  await page.evaluate(() => {
    const key = "qingzhou.workspace.v1";
    const workspace = JSON.parse(localStorage.getItem(key));
    const meeting = workspace.meetings.find(meeting => meeting.id === "meeting-1");
    const detail = meeting.detail;
    detail.summaryDocument = "## Saved share summary\n\nSaved decision text. [PRIVATE_CITATION_LABEL](#transcript-line-1). [Open workspace transcript](/meetings/meeting-1?tab=transcript&source=line-1)";
    detail.transcript[0].text = "PRIVATE_TRANSCRIPT_SENTINEL";
    detail.transcript.at(-1).text = "LAST_TRANSCRIPT_SENTINEL";
    detail.reports = [
      { id: "ready-1", title: "Readiness report", content: "FIRST_REPORT_SENTINEL [PRIVATE_REPORT_CITATION](#transcript-line-1)", status: "ready" },
      { id: "ready-2", title: "Research report", content: "SECOND_REPORT_SENTINEL", status: "ready" },
      { id: "pending", title: "Report in progress", content: "PENDING_REPORT_SENTINEL", status: "generating", attemptId: "test-pending" },
      { id: "failed", title: "Report unavailable", content: "FAILED_REPORT_SENTINEL", status: "failed" },
    ].map(report => ({ meetingId: meeting.id, consultantId: "lisa", createdAt: meeting.start, ...report }));
    workspace.conversations.push({
      id: "share-test-proposal", title: "Unapplied summary", context: { type: "meeting", meetingIds: [meeting.id], collectionIds: [] },
      createdAt: meeting.start, updatedAt: meeting.start, meetingIntent: "refine-summary",
      messages: [{ id: "share-test-message", role: "assistant", content: "Draft", createdAt: meeting.start,
        contextSnapshot: { type: "meeting", meetingIds: [meeting.id], collectionIds: [] },
        referencedMeetingIds: [], summaryProposal: "PRIVATE_PROPOSAL_SENTINEL" }],
    });
    localStorage.setItem(key, JSON.stringify(workspace));
  });
  await page.reload();
  await page.getByRole("heading", { name: "Saved share summary", exact: true }).waitFor();
  await trigger.click();
  await dialog.waitFor();
  await dialog.getByRole("heading", { name: "Share meeting", exact: true }).and(page.locator(":focus")).waitFor();
  await dialog.getByText("Choose what you'd like to share from this meeting.", { exact: true }).waitFor();
  assert(!await button("Preview").evaluate(el => el.matches(":focus-visible")));
  assert(await content("Summary").isChecked());
  for (const label of ["Meeting Health", "Consultant Reports", "Action Items", "Transcript"]) {
    assert.equal(await content(label).isChecked(), false);
  }
  assert.equal(await access.inputValue(), "restricted");
  const selectGeometry = await access.evaluate(el => {
    const bounds = el.getBoundingClientRect();
    const icon = el.parentElement.querySelector("svg");
    const arrow = icon.getBoundingClientRect();
    return {
      appearance: getComputedStyle(el).appearance,
      height: el.offsetHeight,
      iconWidth: getComputedStyle(icon).width,
      rightInset: getComputedStyle(icon).right,
      centerOffset: Math.round(Math.abs(bounds.top + bounds.height / 2 - arrow.top - arrow.height / 2)),
    };
  });
  assert.deepEqual(selectGeometry, { appearance: "none", height: 36, iconWidth: "16px", rightInset: "12px", centerOffset: 0 });
  assert(await button("Copy link").isDisabled());
  assert.equal(await notice.count(), 0);

  await content("Summary").uncheck();
  await access.selectOption("anyone");
  assert(await button("Preview").isDisabled());
  assert(await button("Copy link").isDisabled());
  await content("Summary").check();
  const reportRow = dialog.locator("[data-share-report-row]");
  const closedRow = await reportRow.boundingBox();
  await button("Choose specific reports").hover();
  assert.notEqual(await reportRow.evaluate(el => getComputedStyle(el).backgroundColor), "rgba(0, 0, 0, 0)");
  await button("Choose specific reports").click();
  assert.equal((await reportRow.boundingBox()).height, closedRow.height);
  assert.equal(await content("Consultant Reports").isChecked(), false);
  assert(await content(/Report in progress/).isDisabled());
  assert(await content(/Report unavailable/).isDisabled());
  await content("Readiness report").check();
  assert.equal(await content("Consultant Reports").getAttribute("aria-checked"), "mixed");
  await button("Hide reports").click();
  assert.equal(await content("Consultant Reports").getAttribute("aria-checked"), "mixed");
  for (let step = 0; step < 18 && !await button("Preview").evaluate(el => el === document.activeElement); step++) {
    await page.keyboard.press("Tab");
  }
  assert(await button("Preview").evaluate(el => el.matches(":focus-visible")));
  await button("Preview").press("Enter");
  await dialog.getByRole("heading", { name: "Sharing preview", exact: true }).and(page.locator(":focus")).waitFor();
  await dialog.getByText("See what recipients will be able to view.", { exact: true }).waitFor();
  await button("Back to settings").click();
  await dialog.getByRole("heading", { name: "Share meeting", exact: true }).and(page.locator(":focus")).waitFor();
  assert(!await button("Preview").evaluate(el => el.matches(":focus-visible")));
  await button("Preview").click();
  await preview.getByRole("tab", { name: "Insights" }).click();
  await preview.getByRole("button", { name: "Readiness report", exact: true }).click();
  await preview.getByText(/FIRST_REPORT_SENTINEL/).waitFor();
  await preview.getByRole("tab", { name: "Summary" }).click();
  assert.match(await preview.innerText(), /Saved decision text/);
  assert.doesNotMatch(await preview.innerText(), /PRIVATE_|SECOND_REPORT|PENDING_REPORT|FAILED_REPORT|Open workspace transcript/);
  assert.equal(await preview.locator("a").count(), 0);
  assert.equal(await button("Copy selected content").count(), 0);
  assert.equal(await button("Download Markdown").count(), 0);
  await preview.getByText("Saved decision text.", { exact: true }).evaluate(el => {
    const range = document.createRange();
    range.selectNodeContents(el);
    window.getSelection().removeAllRanges();
    window.getSelection().addRange(range);
  });
  await page.keyboard.press("ControlOrMeta+c");
  assert.match(await page.evaluate(() => navigator.clipboard.readText()), /Saved decision text/);

  const previewLayout = () => dialog.evaluate(el => {
    const footer = el.querySelector('[data-slot="dialog-footer"]').getBoundingClientRect();
    return [el.getBoundingClientRect().height, footer.top, el.querySelector("[data-share-scroll]").scrollTop];
  });
  const beforeCopy = await previewLayout();
  await button("Copy link").click();
  const toast = dialog.getByRole("status");
  await toast.getByText("Link copied", { exact: true }).waitFor();
  assert.deepEqual(await previewLayout(), beforeCopy);
  assert.equal(await button("Copy link").evaluate(el => document.activeElement === el), true);
  assert(await toast.evaluate(el => el.getBoundingClientRect().bottom < el.closest('[data-slot="dialog-content"]').getBoundingClientRect().top));
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  const target = new URL(copied);
  assert.equal(target.pathname, "/shared-meeting/demo");
  assert.equal(target.searchParams.get("sample"), "local");
  assert(new URLSearchParams(target.hash.slice(1)).get("token"));
  const record = await page.evaluate(key => JSON.parse(localStorage.getItem(key)), key);
  assert.deepEqual(record.ids, ["summary", "report:ready-1"]);
  assert.deepEqual(Object.keys(record.snapshot).sort(), ["minutes", "reports", "start", "summary", "title"]);
  assert.doesNotMatch(JSON.stringify(record.snapshot), /PRIVATE_|SECOND_REPORT|PENDING_REPORT|FAILED_REPORT|Open workspace transcript/);
  const recipient = await context.newPage();
  await recipient.goto(copied);
  await recipient.getByText("Saved decision text.", { exact: true }).waitFor();
  await recipient.getByRole("tab", { name: "Insights", exact: true }).click();
  await recipient.getByRole("button", { name: "Readiness report", exact: true }).click();
  await recipient.getByText("FIRST_REPORT_SENTINEL", { exact: true }).waitFor();
  assert.equal(await recipient.getByRole("tab", { name: "Transcript" }).count(), 0);
  assert.equal(await recipient.getByRole("button", { name: /transcript source/i }).count(), 0);
  const otherBrowser = await browser.newPage();
  await otherBrowser.goto(copied);
  await otherBrowser.getByRole("heading", { name: "This meeting is no longer available" }).waitFor();
  assert.equal(await otherBrowser.getByText("Saved decision text.", { exact: true }).count(), 0);
  await otherBrowser.close();
  await button("Close").click();
  await trigger.and(page.locator(":focus")).waitFor();
  await page.reload();
  await trigger.click();
  await dialog.getByRole("region", { name: "Demo link settings" }).getByText("Summary · Readiness report").waitFor();
  assert.equal(await access.inputValue(), "anyone");
  await button("Turn off demo link").click();
  assert.equal(await access.inputValue(), "restricted");
  assert(await button("Copy link").isDisabled());
  assert.equal(await page.evaluate(key => localStorage.getItem(key), key), null);
  await recipient.getByRole("heading", { name: "This meeting is no longer available" }).waitFor();
  await recipient.close();

  await page.emulateMedia({ colorScheme: "dark" });
  await page.setViewportSize({ width: 360, height: 580 });
  await content("Transcript").check();
  await notice.waitFor();
  await access.selectOption("anyone");
  const settingsLayout = await previewLayout();
  await button("Copy link").click();
  await toast.getByText("Link copied", { exact: true }).waitFor();
  assert.deepEqual(await previewLayout(), settingsLayout);
  await button("Preview").click();
  await preview.getByRole("tab", { name: "Transcript" }).click();
  await preview.getByText(/PRIVATE_TRANSCRIPT_SENTINEL/).waitFor();
  assert.doesNotMatch(await preview.innerText(), /PRIVATE_CITATION_LABEL|PRIVATE_PROPOSAL_SENTINEL/);
  await dialog.locator("[data-share-scroll]").evaluate(el => { el.scrollTop = el.scrollHeight; });
  const last = await preview.getByText(/LAST_TRANSCRIPT_SENTINEL/).evaluate(el => {
    const range = document.createRange();
    range.selectNodeContents(el);
    const bottom = range.getBoundingClientRect().bottom;
    return bottom <= el.closest("[data-share-scroll]").getBoundingClientRect().bottom;
  });
  assert(last);
  assert(await dialog.evaluate(el => {
    const rect = el.getBoundingClientRect();
    const scroll = el.querySelector("[data-share-scroll]");
    const title = el.querySelector('[data-slot="dialog-title"]').getBoundingClientRect();
    const footer = el.querySelector('[data-slot="dialog-footer"]').getBoundingClientRect();
    return rect.left >= 0 && rect.right <= innerWidth && title.top >= rect.top &&
      footer.bottom <= rect.bottom && scroll.scrollWidth <= scroll.clientWidth && scroll.scrollHeight > scroll.clientHeight;
  }));
  await page.evaluate(() => {
    Object.defineProperty(navigator.clipboard, "writeText", {
      configurable: true,
      value: () => Promise.reject(new DOMException("Denied", "NotAllowedError")),
    });
  });
  const beforeFailure = await previewLayout();
  await button("Copy link").click();
  await toast.getByText("Couldn't copy the link. Please try again.", { exact: true }).waitFor();
  assert.equal(await toast.getByText("Link copied", { exact: true }).count(), 0);
  assert.deepEqual(await previewLayout(), beforeFailure);
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });

  await page.goto(base + "/design-system#share-dialog");
  await page.locator("#share-dialog").getByRole("button", { name: "Open share dialog" }).click();
  await button("Choose specific reports").click();
  assert(await content(/Rollout risks/).isDisabled());
  await content("Research follow-up").check();
  await access.selectOption("anyone");
  await button("Preview").click();
  await preview.getByRole("tab", { name: "Insights" }).click();
  await preview.getByRole("button", { name: "Research follow-up", exact: true }).click();
  await preview.getByText(/Confirm the feedback cadence/).waitFor();
  await button("Copy link").click();
  await toast.getByText("Link copied", { exact: true }).waitFor();
  assert.equal(await page.evaluate(() => localStorage.getItem("qingzhou.demo-share.v1:gallery-share")), null);
  assert.deepEqual(errors, []);
  console.log("PASS Share Dialog alignment, keyboard focus, report selection, preview privacy and scrolling, clipboard toast, persistence, responsive dark layout and Gallery");
} finally {
  await browser.close();
}
