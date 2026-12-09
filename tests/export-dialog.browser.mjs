import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)("playwright");
const base = process.env.QINGZHOU_BROWSER_TEST_URL ?? "http://127.0.0.1:3000";
const password = process.env.QINGZHOU_BROWSER_TEST_PASSWORD;
assert(password, "Set QINGZHOU_BROWSER_TEST_PASSWORD.");

const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 800 },
    permissions: ["clipboard-read", "clipboard-write"],
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(12000);
  const errors = [];
  const downloads = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("download", item => downloads.push(item));
  const dialog = page.getByRole("dialog", { name: /^Export (meeting|summary|report)$/ });
  const button = (name, root = dialog) => root.getByRole("button", { name, exact: typeof name === "string" });
  const checkbox = name => dialog.getByRole("checkbox", { name, exact: typeof name === "string" });
  const radio = name => dialog.getByRole("radio", { name, exact: true });
  const menu = name => page.getByRole("menuitem", { name, exact: true });
  const fileName = dialog.getByRole("textbox", { name: "File name", exact: true });
  const scopedToast = dialog.getByRole("status");
  const toast = (message) => page.getByRole("status").getByText(message, { exact: true });
  async function open(menuButton, item) {
    await menuButton.click();
    await menu(item).click();
    const title = dialog.getByRole("heading", { name: item, exact: true });
    await title.and(page.locator(":focus")).waitFor();
    assert.equal(await title.evaluate(el => getComputedStyle(el).outlineStyle), "none");
    assert(await dialog.locator("[data-export-scroll]").evaluate(body => {
      const bounds = body.getBoundingClientRect();
      const card = body.firstElementChild.getBoundingClientRect();
      return body.scrollTop === 0 && card.top >= bounds.top && card.bottom <= bounds.bottom;
    }), "Opening an export dialog should reveal the complete meeting context card");
  }
  async function download(expectedName) {
    const pending = page.waitForEvent("download");
    await button("Export").click();
    const file = await pending;
    assert.equal(file.suggestedFilename(), expectedName);
    await toast("Export complete").waitFor();
    await dialog.waitFor({ state: "hidden" });
    return readFile(await file.path(), "utf8");
  }

  await page.goto(base + "/meetings/meeting-1");
  await page.getByLabel("Password", { exact: true }).fill(password);
  await button("Continue", page).click();
  await page.getByRole("group", { name: "Summary toolbar" }).waitFor();
  await page.evaluate(() => {
    const key = "qingzhou.workspace.v1";
    const workspace = JSON.parse(localStorage.getItem(key));
    const meeting = workspace.meetings.find(meeting => meeting.id === "meeting-1");
    const detail = meeting.detail;
    const source = detail.transcript[0];
    source.startSeconds = 75;
    source.endSeconds = 83;
    source.text = "PRIVATE_TRANSCRIPT_EXPORT_SENTINEL";
    detail.summaryDocument = "## Saved export summary\n\nSaved decision. [PRIVATE_CITATION](#transcript-" + source.id + "). **Confirm scope.**";
    detail.reports = [
      { id: "one", title: "Finance Report", content: "Finance findings. [Private report source](#transcript-" + source.id + ").", status: "ready" },
      { id: "two", title: "Delivery Report", content: "UNSELECTED_REPORT_SENTINEL", status: "ready" },
      { id: "busy", title: "Pending report", content: "UNAVAILABLE_REPORT_SENTINEL", status: "generating" },
    ].map(report => ({ meetingId: meeting.id, consultantId: "lisa", createdAt: meeting.start, ...report }));
    localStorage.setItem(key, JSON.stringify(workspace));
  });
  await page.reload();
  await page.getByRole("heading", { name: "Saved export summary", exact: true }).waitFor();

  const summaryToolbar = page.getByRole("group", { name: "Summary toolbar" });
  await button("Edit", summaryToolbar).click();
  await page.getByText("Editing summary", { exact: true }).waitFor();
  const editor = page.locator(".tiptap[contenteditable=true]");
  await editor.press("End");
  await page.keyboard.insertText(" UNSAVED_DRAFT_SENTINEL");
  const meetingActions = button("More actions", page);
  await open(meetingActions, "Export meeting");
  assert.equal(await radio("PDF").getAttribute("aria-checked"), "true");
  assert(await checkbox("Summary").isChecked());
  assert.equal(await checkbox("Action Items").isChecked(), false);
  assert(await checkbox("Include meeting details").isChecked());
  assert.equal(await checkbox("Include source timestamps").isChecked(), false);
  await checkbox("Summary").uncheck();
  assert(await button("Export").isDisabled());
  assert(await checkbox("Include source timestamps").isDisabled());
  await checkbox("Summary").check();
  await button("Export").click();
  await button("Exporting…").waitFor();
  await scopedToast.getByText("Export simulated", { exact: true }).waitFor();
  assert.equal(downloads.length, 0);
  await radio("PDF").press("ArrowRight");
  assert.equal(await radio("Word").getAttribute("aria-checked"), "true");
  assert.equal(await dialog.getByText(".docx", { exact: true }).count(), 1);
  await button("Export").click();
  await button("Exporting…").waitFor();
  await button("Export").waitFor();
  await scopedToast.getByText("Export simulated", { exact: true }).waitFor();
  assert.equal(downloads.length, 0);

  await fileName.fill("  ");
  assert(await button("Export").isDisabled());
  await fileName.fill("验收纪要.md.docx");
  await radio("Markdown").click();
  assert.equal(await fileName.inputValue(), "验收纪要.md.docx");
  assert.equal(await dialog.getByText(".md", { exact: true }).count(), 1);
  await checkbox("Include source timestamps").check();
  await checkbox("Meeting Health").check();
  await checkbox("Action Items").check();
  await button("Choose specific reports").click();
  assert(await checkbox(/Pending report/).isDisabled());
  await checkbox("Finance Report").check();
  assert.equal(await checkbox("Consultant Reports").getAttribute("aria-checked"), "mixed");
  assert.equal(await checkbox("Transcript").isChecked(), false);

  await page.emulateMedia({ colorScheme: "dark" });
  await page.setViewportSize({ width: 360, height: 600 });
  const layout = () => dialog.evaluate(el => {
    const footer = el.querySelector('[data-slot="dialog-footer"]').getBoundingClientRect();
    const scroll = el.querySelector("[data-export-scroll]");
    const bounds = el.getBoundingClientRect();
    return { height: bounds.height, footer: footer.top, scrollTop: scroll.scrollTop,
      fits: bounds.left >= 0 && bounds.right <= innerWidth && footer.bottom <= bounds.bottom &&
        scroll.scrollWidth <= scroll.clientWidth && scroll.scrollHeight > scroll.clientHeight };
  });
  await dialog.locator("[data-export-scroll]").evaluate(el => { el.scrollTop = el.scrollHeight; });
  const beforeFailure = await layout();
  assert(beforeFailure.fits);
  await page.evaluate(() => {
    window.originalExportObjectURL = URL.createObjectURL;
    URL.createObjectURL = () => { throw new Error("Fixture download failure"); };
  });
  await button("Export").click();
  await scopedToast.getByText("Couldn't export content. Please try again.", { exact: true }).waitFor();
  assert.deepEqual(await layout(), beforeFailure);
  assert.equal(await fileName.inputValue(), "验收纪要.md.docx");
  assert(await checkbox("Include source timestamps").isChecked());
  assert(await checkbox("Finance Report").isChecked());
  await page.evaluate(() => {
    URL.createObjectURL = window.originalExportObjectURL;
    delete window.originalExportObjectURL;
  });
  const markdown = await download("验收纪要.md");
  assert.match(markdown, /## Summary[\s\S]*## Meeting Health[\s\S]*## Consultant Reports[\s\S]*## Action Items/);
  assert.match(markdown, /Saved decision\. \*\*Confirm scope\.\*\*/);
  assert.match(markdown, /Source timestamps: 1:15/);
  assert.doesNotMatch(markdown, /\.\.|#transcript|PRIVATE_|UNSAVED_|UNSELECTED_|UNAVAILABLE_|## Transcript/);
  assert.match(await editor.textContent(), /UNSAVED_DRAFT_SENTINEL/);
  await page.setViewportSize({ width: 1440, height: 800 });
  await button("Cancel", page.getByRole("tabpanel", { name: "Summary" })).click();
  await page.getByRole("alertdialog", { name: "Discard unsaved changes?" }).getByRole("button", { name: "Discard changes" }).click();

  await open(meetingActions, "Export meeting");
  await checkbox("Summary").uncheck();
  await checkbox("Transcript").check();
  await checkbox("Include source timestamps").check();
  await radio("Plain text").click();
  const transcript = await download("Qingzhou Web Design Review.txt");
  assert.match(transcript, /\[1:15\] .*PRIVATE_TRANSCRIPT_EXPORT_SENTINEL/);
  assert.doesNotMatch(transcript, /Saved export summary|Finance findings|#transcript/);

  await open(button("Summary actions", summaryToolbar), "Export summary");
  assert.equal(await dialog.getByText("Content to export", { exact: true }).count(), 0);
  await checkbox("Include meeting details").uncheck();
  await radio("Plain text").click();
  const text = await download("Qingzhou Web Design Review - Summary.txt");
  assert.match(text, /Saved export summary\n\nSaved decision\. Confirm scope\./);
  assert.doesNotMatch(text, /##|\*\*|1:15|Qingzhou Web Design Review|Finance findings/);

  await page.getByRole("tab", { name: "Insights", exact: true }).click();
  await button("Finance Report", page).click();
  const reportActions = button("More actions for Finance Report", page);
  await open(reportActions, "Export report");
  assert.equal(await fileName.inputValue(), "Finance Report");
  assert.equal(await dialog.getByText("Content to export", { exact: true }).count(), 0);
  await radio("Markdown").click();
  const report = await download("Finance Report.md");
  assert.match(report, /Finance findings\./);
  assert.doesNotMatch(report, /Saved export summary|Private report source|UNSELECTED_/);
  await reportActions.click();
  await menu("Share report").click();
  const share = page.getByRole("dialog", { name: "Share report", exact: true });
  await share.getByRole("region", { name: "Content to share" }).getByText("Finance Report", { exact: true }).waitFor();
  assert.equal(await share.getByRole("checkbox").count(), 0);
  await share.getByRole("combobox", { name: "Link access" }).selectOption("anyone");
  await button("Copy link", share).click();
  await share.getByRole("status").getByText("Link copied", { exact: true }).waitFor();
  const saved = await page.evaluate(() => ({
    meeting: localStorage.getItem("qingzhou.demo-share.v1:meeting-1"),
    report: JSON.parse(localStorage.getItem("qingzhou.demo-share.v1:meeting-1:report:one")),
  }));
  assert.equal(saved.meeting, null);
  assert.deepEqual(saved.report.ids, ["report:one"]);
  assert.equal(saved.report.snapshot.reports.length, 1);
  assert.equal(saved.report.snapshot.summary, undefined);
  assert.equal(saved.report.snapshot.transcript, undefined);

  await page.goto(base + "/design-system#export-dialog");
  const gallery = page.locator("#export-dialog");
  await button("Document export example", gallery).click();
  await radio("PDF").waitFor();
  await button("Export").click();
  await scopedToast.getByText("Export simulated", { exact: true }).waitFor();
  assert.deepEqual(errors, []);
  console.log("PASS export menus, locked scopes, format and file names, real Markdown and text downloads, simulated PDF and Word, loading/retry, selected content, report sharing, narrow dialog and Gallery");
} finally {
  await browser.close();
}
