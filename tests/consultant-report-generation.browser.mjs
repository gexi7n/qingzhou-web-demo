import assert from "node:assert/strict";
import {createRequire} from "node:module";

const {chromium} = createRequire(import.meta.url)("playwright");
const base = process.env.QINGZHOU_BROWSER_TEST_URL ?? "http://127.0.0.1:3000";
const password = process.env.QINGZHOU_BROWSER_TEST_PASSWORD;
assert(password, "Set QINGZHOU_BROWSER_TEST_PASSWORD.");

const browser = await chromium.launch();
try {
  const page = await browser.newPage({viewport: {width: 1160, height: 810}, reducedMotion: "reduce"});
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  const region = page.getByRole("region", {name: "Consultant Reports", exact: true});
  const row = id => region.locator(`[data-report-id="${id}"]`);
  const button = (scope, name) => scope.getByRole("button", {name, exact: typeof name === "string"});
  const tab = name => page.getByRole("tab", {name, exact: true});
  const dialog = page.getByRole("dialog", {name: "Choose an AI consultant"});
  const detail = id => page.evaluate(id => JSON.parse(localStorage.getItem("qingzhou.workspace.v1"))
    .meetings.find(item => item.id === id)?.detail, id);
  const report = async id => (await detail("meeting-1")).reports.find(item => item.id === id);
  const waitStatus = (id, status) => page.waitForFunction(({id, status}) => {
    const detail = JSON.parse(localStorage.getItem("qingzhou.workspace.v1")).meetings.find(item => item.id === "meeting-1").detail;
    return detail.reports.some(report => report.id === id && report.status === status);
  }, {id, status});
  async function start(name, delay) {
    await page.evaluate(delay => { window.qzReportDelay = delay; }, delay);
    const previous = (await detail("meeting-1")).reports.map(item => item.id);
    await button(region, "New report").click();
    await dialog.getByRole("radio", {name, exact: true}).click();
    await button(dialog, "Generate report").click();
    await dialog.waitFor({state: "hidden"});
    const next = (await detail("meeting-1")).reports.find(item => !previous.includes(item.id));
    assert(next);
    return next;
  }

  await page.goto(base + "/meetings/meeting-1?tab=insights");
  await page.getByLabel("Password", {exact: true}).fill(password);
  await button(page, "Continue").click();
  await button(region, "New report").waitFor();
  const original = await detail("meeting-1");
  await page.evaluate(() => {
    const schedule = window.setTimeout;
    window.setTimeout = (callback, delay, ...args) => schedule(
      callback, delay === 650 ? (window.qzReportDelay ?? delay) : delay, ...args);
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function(key, json) {
      if (key === "qingzhou.workspace.v1" && window.qzRejectedWrites > 0 &&
        JSON.parse(json).meetings.find(item => item.id === "meeting-1")?.detail?.reports
          .some(report => report.id === window.qzRejectReport && report.status === "ready")) {
        window.qzRejectedWrites--;
        throw new DOMException("Test report write failure", "QuotaExceededError");
      }
      return write.call(this, key, json);
    };
  });

  const first = await start("Wayne", 3500);
  assert.equal(first.status, "generating");
  await row(first.id).getByText(/Generating report/).waitFor();
  assert.equal(await row(first.id).getByRole("button").count(), 0);
  assert.equal(await row(first.id).locator('[data-slot="skeleton"]').count(), 2);
  assert.equal(await row(first.id).locator('[data-slot="skeleton"]').first().evaluate(
    element => getComputedStyle(element).animationName), "none");
  assert(await button(region, "New report").isEnabled());
  await button(page, "Ask AI").click();
  assert(await region.evaluate(element => element.scrollWidth <= element.clientWidth));
  await button(page, "Close assistant").click();

  const second = await start("Wayne", 850);
  assert.notEqual(first.id, second.id);
  await tab("Summary").click();
  await tab("Insights").click();
  await waitStatus(second.id, "ready");
  assert.equal((await report(first.id)).status, "generating");
  await page.getByRole("navigation", {name: "Breadcrumb"}).getByRole("link", {name: "Meetings", exact: true}).click();
  await page.locator('a[href="/meetings/meeting-3"]').first().click();
  await tab("Insights").click();
  await button(region, "Choose a consultant").waitFor();
  await waitStatus(first.id, "ready");
  assert.deepEqual((await detail("meeting-3"))?.reports ?? [], []);
  await page.getByRole("navigation", {name: "Breadcrumb"}).getByRole("link", {name: "Meetings", exact: true}).click();
  await page.locator('a[href="/meetings/meeting-1"]').first().click();
  await tab("Insights").click();
  await row(first.id).locator('[data-report-trigger]').waitFor();
  assert.equal((await report(first.id)).title, "Decision Follow-through and Ownership");
  assert.deepEqual(await region.locator("[data-report-id]").evaluateAll(nodes =>
    nodes.map(node => node.dataset.reportId)), [second.id, first.id, original.reports[0].id]);
  assert.equal((await report(first.id)).createdAt, first.createdAt);

  const failing = await start("Lisa", 1600);
  await page.evaluate(id => { window.qzRejectReport = id; window.qzRejectedWrites = 2; }, failing.id);
  await waitStatus(failing.id, "failed");
  await row(failing.id).getByText("Generation failed", {exact: true}).waitFor();
  assert.equal(await row(failing.id).locator("[data-report-trigger]").count(), 0);
  const initialCount = await region.locator("[data-report-id]").count();
  await button(row(failing.id), "Retry").click();
  await row(failing.id).getByText(/Generating report/).waitFor();
  await waitStatus(failing.id, "failed");
  assert.notEqual((await report(failing.id)).attemptId, failing.attemptId);
  await button(row(failing.id), "Retry").click();
  await waitStatus(failing.id, "ready");
  assert.equal(await region.locator("[data-report-id]").count(), initialCount);
  assert.equal((await report(failing.id)).createdAt, failing.createdAt);

  const stale = await start("Tony", 1800);
  await page.evaluate(({reportId, attempt}) => {
    const key = "qingzhou.workspace.v1";
    const raw = JSON.parse(localStorage.getItem(key));
    const report = raw.meetings.find(item => item.id === "meeting-1").detail.reports.find(item => item.id === reportId);
    report.status = "failed";
    report.generationError = "generation";
    report.attemptId = attempt;
    localStorage.setItem(key, JSON.stringify(raw));
    window.dispatchEvent(new StorageEvent("storage", {key}));
  }, {reportId: stale.id, attempt: "newer-attempt"});
  await row(stale.id).getByText("Generation failed", {exact: true}).waitFor();
  await page.waitForTimeout(1900);
  assert.equal((await report(stale.id)).attemptId, "newer-attempt");
  assert.equal((await report(stale.id)).status, "failed");
  await button(row(stale.id), /^More actions for /).click();
  assert.equal(await page.getByRole("menuitem", {name: "Rename"}).count(), 0);
  await page.getByRole("menuitem", {name: "Delete report"}).click();
  await button(page.getByRole("alertdialog", {name: "Delete report?"}), "Delete report").click();
  await row(stale.id).waitFor({state: "detached"});

  const interrupted = await start("Yan", 12000);
  assert.equal(interrupted.status, "generating");
  await page.reload();
  await row(interrupted.id).getByText("Generation interrupted", {exact: true}).waitFor();
  assert.equal((await report(interrupted.id)).generationError, "interrupted");
  await page.emulateMedia({colorScheme: "dark"});
  await page.setViewportSize({width: 390, height: 800});
  assert(await region.evaluate(element => element.scrollWidth <= element.clientWidth));
  await button(row(interrupted.id), "Retry").click();
  await waitStatus(interrupted.id, "ready");
  const current = await detail("meeting-1");
  assert.deepEqual(current.reports.find(item => item.id === original.reports[0].id), original.reports[0]);
  assert.equal(current.summaryDocument, original.summaryDocument);
  assert.deepEqual(current.health, original.health);

  await page.goto(base + "/design-system#consultant-report-generation");
  const preview = page.locator("#consultant-report-generation");
  await preview.getByText("Generation failed", {exact: true}).waitFor();
  await preview.getByText(/Generating report/).waitFor();
  await preview.getByRole("checkbox", {name: "Simulate failure in this preview"}).check();
  await button(preview, "Retry").click();
  await preview.getByRole("status").getByText("Couldn't generate consultant report", {exact: true}).waitFor();
  await preview.getByRole("checkbox", {name: "Simulate failure in this preview"}).uncheck();
  await button(preview, "Retry").click();
  await preview.getByRole("status").getByText("Consultant report is ready", {exact: true}).waitFor();
  assert.deepEqual(await detail("meeting-1"), current);
  assert.deepEqual(errors, []);
  console.log("PASS concurrent consultant reports, navigation isolation, retry, stale results, refresh recovery, responsive rows and Gallery");
} finally {
  await browser.close();
}
