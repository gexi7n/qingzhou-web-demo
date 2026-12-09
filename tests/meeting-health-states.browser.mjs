import assert from "node:assert/strict";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)("playwright");
const base = process.env.QINGZHOU_BROWSER_TEST_URL ?? "http://127.0.0.1:3000";
const password = process.env.QINGZHOU_BROWSER_TEST_PASSWORD;
assert(password, "Set QINGZHOU_BROWSER_TEST_PASSWORD to the local workspace password.");

const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1160, height: 810 },
    reducedMotion: "reduce",
    colorScheme: "dark",
  });
  page.setDefaultTimeout(9500);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  const health = page.getByRole("region", { name: "Meeting Health", exact: true });
  const reports = page.getByRole("region", { name: "Consultant Reports", exact: true });
  const status = health.getByRole("status");
  const button = (name, scope = health) => scope.getByRole("button", { name, exact: true });
  const detail = (id) => page.evaluate(meetingId => JSON.parse(localStorage.getItem("qingzhou.workspace.v1"))
    .meetings.find(meeting => meeting.id === meetingId).detail, id);
  const tab = name => page.getByRole("tab", { name, exact: true });

  await page.goto(base + "/meetings/meeting-3?tab=insights");
  await page.getByLabel("Password", { exact: true }).fill(password);
  await button("Continue", page).click();
  await button("Generate analysis").waitFor();
  assert.equal(await health.getByRole("meter").count(), 0);
  await button("Choose a consultant", reports).click();
  const chooser = page.getByRole("dialog", { name: "Choose an AI consultant" });
  await chooser.getByRole("radio", { name: "Lisa", exact: true }).click();
  await button("Generate report", chooser).click();
  await reports.getByRole("button", { name: "Strategic Priorities and Trade-offs", exact: true }).first().click();
  await page.getByRole("article", { name: "Consultant report detail" }).getByRole("heading", { name: "Executive Summary", exact: true }).waitFor();
  await button("Back to insights", page).click();
  const original = await detail("meeting-3");

  await page.evaluate(() => {
    const write = Storage.prototype.setItem;
    let rejectAnalysis = true;
    Storage.prototype.setItem = function (key, value) {
      if (rejectAnalysis && key === "qingzhou.workspace.v1" && JSON.parse(value).meetings
        .find(meeting => meeting.id === "meeting-3").detail?.health?.source === "demo") {
        rejectAnalysis = false;
        throw new DOMException("Simulated write failure", "QuotaExceededError");
      }
      return write.call(this, key, value);
    };
    // Leave time to inspect the running job during layout changes and navigation.
    const schedule = window.setTimeout;
    window.setTimeout = (callback, delay, ...args) => schedule(callback, delay === 900 ? 3200 : delay, ...args);
  });

  await button("Generate analysis").click();
  await status.getByText("Analyzing meeting health...", { exact: true }).waitFor();
  assert.equal(await status.locator("svg").evaluate(element => getComputedStyle(element).animationName), "none");
  assert.equal(await health.locator('[data-slot="skeleton"]').first().evaluate(element => getComputedStyle(element).animationName), "none");
  assert.equal(await health.locator("svg polygon").count(), 5);
  assert.equal(await health.locator("svg:has(polygon) circle").count(), 0);
  assert.equal(await health.getByRole("meter").count(), 0);
  assert.equal(await button("Generate analysis").count(), 0);
  await reports.getByRole("button", { name: "Strategic Priorities and Trade-offs", exact: true }).waitFor();
  await button("Ask AI", page).click();
  await page.getByRole("complementary", { name: "Meeting AI Assistant" }).waitFor();
  assert(await health.evaluate(region => region.scrollWidth <= region.clientWidth));
  await button("Close assistant", page).click();
  await tab("Summary").click();
  await tab("Insights").click();
  await status.waitFor();
  await health.getByRole("alert").getByText("Couldn't generate meeting health", { exact: true }).waitFor();
  assert.deepEqual(await detail("meeting-3"), original);

  await button("Try again").click();
  await status.waitFor();
  const meetings = page.getByRole("navigation", { name: "Breadcrumb" }).getByRole("link", { name: "Meetings", exact: true });
  await meetings.click();
  await page.locator('a[href="/meetings/meeting-4"]').first().click();
  await tab("Insights").click();
  await button("Generate analysis").waitFor();
  assert.equal(await status.count(), 0);
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("qingzhou.workspace.v1"))
    .meetings.find(meeting => meeting.id === "meeting-3").detail.health?.source === "demo");
  const ready = await detail("meeting-3");
  assert.deepEqual(ready.reports, original.reports);
  assert.equal(ready.summaryDocument, original.summaryDocument);
  assert.equal((await detail("meeting-4"))?.health, undefined);

  // An independent newer result must win if it arrives while a demo request is still running.
  await button("Generate analysis").click();
  await status.waitFor();
  await page.evaluate(detail => {
    const key = "qingzhou.workspace.v1";
    const data = JSON.parse(localStorage.getItem(key));
    const meeting = data.meetings.find(item => item.id === "meeting-4");
    meeting.detail = { ...detail, health: { scores: [4.2, 4.1, 4.0], assessment: "Newer assessment" }, reports: [] };
    localStorage.setItem(key, JSON.stringify(data));
    window.dispatchEvent(new StorageEvent("storage", { key }));
  }, original);
  await health.getByRole("heading", { name: "Overall assessment", exact: true }).waitFor();
  assert.equal(await health.getByRole("group").getByText("Newer assessment", { exact: true }).count(), 0);
  await health.getByText("Newer assessment", { exact: true }).waitFor();
  await page.waitForTimeout(3350);
  assert.equal((await detail("meeting-4")).health.assessment, "Newer assessment");
  await page.reload();
  await health.getByText("Newer assessment", { exact: true }).waitFor();
  assert(await health.getByRole("meter").first().evaluate(element => {
    const sample = document.createElement("span");
    sample.style.backgroundColor = "var(--border)";
    element.append(sample);
    const matchesBorder = getComputedStyle(element).backgroundColor === getComputedStyle(sample).backgroundColor;
    sample.remove();
    return matchesBorder;
  }));

  // Missing transcript is unavailable even if a consultant report exists.
  await page.evaluate(detail => {
    const key = "qingzhou.workspace.v1";
    const data = JSON.parse(localStorage.getItem(key));
    const meeting = data.meetings.find(item => item.id === "meeting-4");
    meeting.detail = { ...detail, health: undefined, transcript: [],
      reports: detail.reports.map(report => ({ ...report, meetingId: meeting.id })),
    };
    localStorage.setItem(key, JSON.stringify(data));
  }, original);
  await page.reload();
  await health.getByText("Not enough data to assess this meeting", { exact: true }).waitFor();
  assert.equal(await button("Generate analysis").count(), 0);
  assert.equal(await button("Try again").count(), 0);
  await reports.getByRole("button", { name: "Strategic Priorities and Trade-offs", exact: true }).first().click();
  await page.getByRole("article", { name: "Consultant report detail" }).getByRole("heading", { name: "Executive Summary", exact: true }).waitFor();

  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto(base + "/design-system#meeting-health-states");
  const gallery = page.locator("#meeting-health-states");
  const previews = gallery.getByRole("group", { name: "Meeting health state previews" });
  await previews.getByRole("button", { name: "generating", exact: true }).click();
  await gallery.getByRole("status").waitFor();
  assert(await gallery.evaluate(element => element.scrollWidth <= element.clientWidth));
  await previews.getByRole("button", { name: "failed", exact: true }).click();
  await button("Try again", gallery).click();
  await gallery.getByRole("meter").first().waitFor();
  await previews.getByRole("button", { name: "unavailable", exact: true }).click();
  await gallery.getByText("Not enough data to assess this meeting", { exact: true }).waitFor();
  assert.deepEqual(errors, []);
  console.log("PASS health states, retry, navigation isolation, stale-result protection, reduced motion, independent reports and Gallery");
} finally {
  await browser.close();
}
