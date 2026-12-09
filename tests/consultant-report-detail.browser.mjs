import assert from "node:assert/strict";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)("playwright");
const base = process.env.QINGZHOU_BROWSER_TEST_URL ?? "http://127.0.0.1:3000";
const password = process.env.QINGZHOU_BROWSER_TEST_PASSWORD;
assert(password, "Set QINGZHOU_BROWSER_TEST_PASSWORD.");

const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    permissions: ["clipboard-read", "clipboard-write"],
    viewport: { width: 1320, height: 760 },
    timezoneId: "Asia/Shanghai",
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  const button = (name, scope = page) => scope.getByRole("button", { name, exact: typeof name === "string" });
  const view = page.getByRole("article", { name: "Consultant report detail", exact: true });
  const reports = page.getByRole("region", { name: "Consultant Reports", exact: true });
  const tabs = page.getByRole("tablist", { name: "Meeting workspace" });
  const scroller = page.locator("[data-meeting-scroll]");
  const remove = page.getByRole("alertdialog", { name: "Delete report?" });
  const fixture = "report-detail-test";
  const title = "Cost exposure across the pilot release and outstanding financial commitments ".repeat(3).trim();
  await page.goto(base + "/meetings/meeting-1?tab=insights");
  await page.getByLabel("Password", { exact: true }).fill(password);
  await button("Continue").click();
  await reports.waitFor();
  const source = await page.evaluate(({ fixture, title }) => {
    const key = "qingzhou.workspace.v1";
    const workspace = JSON.parse(localStorage.getItem(key));
    const seed = workspace.meetings.find(meeting => meeting.id === "meeting-1");
    const source = seed.detail.transcript.at(-2);
    const ready = Array.from({ length: 10 }, (_, index) => ({
      ...seed.detail.reports[0], id: "report-" + index, meetingId: fixture,
      createdAt: new Date(Date.UTC(2026, 11, 8, 9, -index)).toISOString(),
    }));
    ready[9] = {
      ...ready[9], consultantId: "yan", title,
      content: [
        "# " + title,
        "## Findings\n**Cost** and *scope* replace ~~old assumptions~~. [External example](https://example.com/).",
        "1. Review funding\n   - Record assumptions\n2. Agree next steps",
        "| Cost | Owner | Risk | Evidence | Checkpoint |\n| --- | --- | --- | --- | --- |\n| Pilot | Finance | Low | Plan | Next review |",
        "0:42 is an ordinary timestamp. [Retired 0:55](#transcript-retired).",
        ...Array.from({ length: 30 }, (_, index) => "## Review step " + index + "\nKeep the evidence with each decision."),
        "Evidence is available [Review the source](#transcript-" + source.id + ") [Second citation](#transcript-" + source.id + ").",
        "End of report.",
      ].join("\n\n"),
    };
    workspace.meetings.push({ ...seed, id: fixture, detail: { ...seed.detail, reports: ready } });
    localStorage.setItem(key, JSON.stringify(workspace));
    const speaker = seed.detail.speakers.find(person => person.id === source.speakerId);
    return { ...source, speaker: speaker.displayName ??
      workspace.people.find(person => person.id === speaker.personId)?.name ?? "Unknown speaker" };
  }, { fixture, title });

  await page.goto(base + "/meetings/" + fixture + "?tab=insights");
  await tabs.getByRole("tab", { name: "Transcript" }).click();
  await page.getByRole("searchbox", { name: "Search transcript" }).fill("filter that hides the source");
  await tabs.getByRole("tab", { name: "Insights" }).click();
  const row = reports.locator('[data-report-id="report-9"] [data-report-trigger]');
  await row.scrollIntoViewIfNeeded();
  const offset = await scroller.evaluate(el => el.scrollTop);
  assert(offset > 0);
  await row.press("Enter");
  await view.getByRole("heading", { name: title, exact: true }).waitFor();
  assert.equal(await view.getByRole("heading", { name: title, exact: true }).count(), 1);
  assert.equal(await tabs.getByRole("tab", { name: "Insights" }).getAttribute("aria-selected"), "true");
  assert.equal(await view.locator("img").evaluate(el => el.getBoundingClientRect().width), 48);
  assert.match(await view.locator("time").textContent(), /Dec 8, 2026/);
  await view.getByText("Finance · AI Consultant", { exact: true }).waitFor();
  await view.getByRole("cell", { name: "Next review" }).waitFor();
  await view.locator("ol li ul li").getByText("Record assumptions").waitFor();
  assert.equal(await view.locator("strong").first().textContent(), "Cost");
  assert.equal(await view.locator("em").first().textContent(), "scope");
  assert.equal(await view.locator("s").first().textContent(), "old assumptions");
  assert.equal(await view.getByRole("link", { name: "External example" }).getAttribute("href"), "https://example.com/");

  await button("Copy report", view).click();
  await page.getByRole("status").getByText("Consultant report copied.").waitFor();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  const seconds = Math.floor(source.startSeconds);
  assert(copied.includes("[" + Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0") + "]"));
  assert(copied.includes("End of report."));
  assert(copied.includes("0:42 is an ordinary timestamp."));
  assert(copied.includes("[0:55]"));
  assert(!copied.includes("#transcript-"));
  assert.equal(copied.split(title).length, 2);

  await button("Ask AI").click();
  await button("Toggle sidebar").click();
  await page.emulateMedia({ colorScheme: "dark" });
  await scroller.evaluate(el => { el.scrollTop = el.scrollHeight; });
  assert(await page.getByText("End of report.", { exact: true }).evaluate(el => {
    const bounds = el.getBoundingClientRect();
    const viewport = el.closest("[data-meeting-scroll]").getBoundingClientRect();
    return bounds.top >= viewport.top && bounds.bottom <= viewport.bottom;
  }));
  assert(await button("Back to insights", view).evaluate(el => el.getBoundingClientRect().top >= 56));
  await button("Close assistant").click();
  await button("Toggle sidebar").click();
  await page.setViewportSize({ width: 390, height: 780 });
  assert(await scroller.evaluate(el => el.scrollWidth === el.clientWidth));
  assert(await view.getByRole("region", {name: "Document table"}).evaluate(el => el.scrollWidth > el.clientWidth));
  const citation = button(/^Review the source · /, view);
  await citation.scrollIntoViewIfNeeded();
  const readingOffset = await scroller.evaluate(el => el.scrollTop);
  assert(readingOffset > 500);
  assert.equal(await view.locator("[data-report-citation]").count(), 3);
  await view.getByText("0:55 · Source unavailable", { exact: true }).waitFor();
  assert.equal(await button(/Retired/, view).count(), 0);
  assert.match(await citation.evaluate(el => el.closest("[data-summary-block]").textContent), /^Evidence is available\./);
  await citation.hover();
  const preview = page.getByRole("dialog", { name: "Original transcript" });
  await preview.getByText(source.text, { exact: true }).waitFor();
  await preview.getByText(source.speaker, { exact: true }).waitFor();
  assert.equal(await preview.locator('[data-slot="avatar"]').count(), 1);
  await button("View transcript", preview).click();
  const backReport = button("Back to report");
  await backReport.waitFor();
  const sourceRow = page.locator('[id="transcript-' + source.id + '"]');
  await sourceRow.and(page.locator(':focus[data-playback-state="positioned"]')).waitFor();
  assert.equal(await page.getByRole("searchbox", { name: "Search transcript" }).inputValue(), "");
  await button("Play simulation").waitFor();
  const position = page.getByRole("slider", { name: "Playback position" });
  assert(Math.abs(Number(await position.getAttribute("aria-valuenow")) - source.startSeconds) <= 1);
  assert(await scroller.evaluate(el => el.scrollWidth === el.clientWidth));

  await button("Edit transcript").click();
  const draft = page.getByRole("textbox", { name: /^Transcript segment/ }).first();
  await draft.fill("Keep my unsaved draft");
  await backReport.click();
  const discard = page.getByRole("alertdialog", { name: /Discard unsaved changes/ });
  await button("Keep editing", discard).click();
  assert.equal(await draft.inputValue(), "Keep my unsaved draft");
  await tabs.getByRole("tab", { name: "Insights" }).click();
  await button("Discard changes", discard).click();
  await view.locator("[data-summary-block]:focus").waitFor().catch(async error => {
    console.error(await page.evaluate(() => ({
      url: location.href, focus: document.activeElement?.outerHTML.slice(0, 350),
      report: document.querySelector("[data-report-document]")?.getAttribute("data-report-document"),
      scrollTop: document.querySelector("[data-meeting-scroll]")?.scrollTop,
    })));
    throw error;
  });
  assert.equal(await view.getAttribute("data-report-document"), "report-9");
  assert(Math.abs(await scroller.evaluate(el => el.scrollTop) - readingOffset) <= 3);
  assert(await view.locator("[data-summary-block]:focus").evaluate(el => el.getAnimations().length > 0));

  await citation.focus();
  await citation.press("Tab");
  await button("View transcript", preview).and(page.locator(":focus")).waitFor();
  await page.keyboard.press("Enter");
  await backReport.waitFor();
  await backReport.click();
  await view.locator("[data-summary-block]:focus").waitFor();

  await citation.click();
  await backReport.waitFor();
  await page.goBack();
  await view.locator("[data-summary-block]:focus").waitFor().catch(async error => {
    console.error(await page.evaluate(() => ({
      url: location.href, active: document.querySelector('[role="tab"][aria-selected=true]')?.textContent,
      focus: document.activeElement?.outerHTML.slice(0, 120), report: document.querySelector("[data-report-document]")?.getAttribute("data-report-document"),
    })));
    throw error;
  });
  assert.equal(await view.getAttribute("data-report-document"), "report-9");

  await page.setViewportSize({ width: 1320, height: 760 });
  await button("Back to insights", view).click();
  await row.and(page.locator(":focus")).waitFor();
  assert(Math.abs(await scroller.evaluate(el => el.scrollTop) - offset) <= 3);

  await row.click();
  await button(/^More actions for /, view).click();
  await page.getByRole("menuitem", { name: "Delete report" }).click();
  await button("Cancel", remove).click();
  await view.waitFor();
  await button(/^More actions for /, view).click();
  await page.getByRole("menuitem", { name: "Delete report" }).click();
  await button("Delete report", remove).click();
  await reports.waitFor();
  assert.equal(await reports.locator("[data-report-id]").count(), 9);
  await reports.locator('[data-report-id="report-8"] [data-report-trigger]').and(page.locator(":focus")).waitFor();
  await reports.locator('[data-report-id="report-8"] [data-report-trigger]').click();
  await button(/^Review the pilot scope · /, view).click();
  await tabs.getByRole("tab", { name: "Transcript", selected: true }).waitFor();
  await backReport.waitFor();
  await page.evaluate(fixture => {
    const key = "qingzhou.workspace.v1";
    const workspace = JSON.parse(localStorage.getItem(key));
    const meeting = workspace.meetings.find(item => item.id === fixture);
    meeting.detail.reports = meeting.detail.reports.filter(report => report.id !== "report-8");
    localStorage.setItem(key, JSON.stringify(workspace));
    window.dispatchEvent(new StorageEvent("storage", { key }));
  }, fixture);
  await backReport.click();
  await reports.waitFor();
  assert.equal(await reports.locator("[data-report-id]").count(), 8);
  await page.getByRole("status").getByText("This consultant report is no longer available.").waitFor();
  await tabs.getByRole("tab", { name: "Transcript" }).click();
  await tabs.getByRole("tab", { name: "Transcript", selected: true }).waitFor();
  assert.equal(await backReport.count(), 0);
  assert.equal(await page.getByRole("searchbox", { name: "Search transcript" }).inputValue(), "filter that hides the source");
  await tabs.getByRole("tab", { name: "Insights" }).click();
  await reports.locator('[data-report-id="report-7"] [data-report-trigger]').click();
  await button(/^Review the pilot scope · /, view).click();
  await backReport.waitFor();
  await page.getByRole("navigation", { name: "Breadcrumb" }).getByRole("link", { name: "Meetings", exact: true }).click();
  await page.locator('a[href="/meetings/meeting-1"]').first().click();
  await tabs.getByRole("tab", { name: "Transcript" }).click();
  await page.getByRole("group", { name: "Transcript toolbar" }).waitFor();
  assert.equal(await backReport.count(), 0);

  await page.goto(base + "/design-system#consultant-report-detail");
  const gallery = page.locator("#consultant-report-detail");
  await gallery.getByLabel("Narrow preview").check();
  await gallery.getByRole("table").waitFor();
  const touch = await browser.newPage({
    storageState: await page.context().storageState(), hasTouch: true,
    viewport: { width: 390, height: 760 }, colorScheme: "dark",
  });
  touch.setDefaultTimeout(10000);
  await touch.goto(base + "/design-system#consultant-report-detail");
  await touch.locator("#consultant-report-detail time").waitFor();
  const touchCitation = touch.getByRole("button", { name: /^Read the rollout discussion · / });
  await touchCitation.tap();
  await touch.getByRole("button", { name: "View transcript", exact: true }).tap();
  await touch.getByRole("button", { name: "Back to report", exact: true }).tap();
  await touchCitation.waitFor();
  assert.deepEqual(errors, []);
  console.log("PASS report detail, safe Markdown/table, clipboard, sticky toolbar, scroll/focus restore, scoped delete, source navigation, gallery");
} finally {
  await browser.close();
}
