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
    const source = seed.detail.transcript[0];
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
        "[Review the source](#transcript-" + source.id + ").",
        ...Array.from({ length: 30 }, (_, index) => "## Review step " + index + "\nKeep the evidence with each decision."),
        "End of report.",
      ].join("\n\n"),
    };
    workspace.meetings.push({ ...seed, id: fixture, detail: { ...seed.detail, reports: ready } });
    localStorage.setItem(key, JSON.stringify(workspace));
    return source;
  }, { fixture, title });

  await page.goto(base + "/meetings/" + fixture + "?tab=insights");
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
  await button("Review the pilot scope", view).click();
  await tabs.getByRole("tab", { name: "Transcript", selected: true }).waitFor();

  await page.goto(base + "/design-system#consultant-report-detail");
  const gallery = page.locator("#consultant-report-detail");
  await gallery.getByLabel("Narrow preview").check();
  await gallery.getByRole("table").waitFor();
  assert.deepEqual(errors, []);
  console.log("PASS report detail, safe Markdown/table, clipboard, sticky toolbar, scroll/focus restore, scoped delete, source navigation, gallery");
} finally {
  await browser.close();
}
