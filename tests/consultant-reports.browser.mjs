import assert from "node:assert/strict";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)("playwright");
const base = process.env.QINGZHOU_BROWSER_TEST_URL ?? "http://127.0.0.1:3000";
const password = process.env.QINGZHOU_BROWSER_TEST_PASSWORD;
assert(password, "Set QINGZHOU_BROWSER_TEST_PASSWORD to the local workspace password.");

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 850 }, timezoneId: "Asia/Shanghai" });
  page.setDefaultTimeout(9000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  const region = page.getByRole("region", { name: "Consultant Reports", exact: true });
  const rows = page.locator("section").filter({
    has: page.locator("h2").filter({ hasText: /^Consultant Reports$/ }),
  }).locator(":scope > ul > li");
  const rename = page.getByRole("dialog", { name: "Rename report", exact: true });
  const remove = page.getByRole("alertdialog", { name: "Delete report?", exact: true });
  const titleInput = rename.getByRole("textbox", { name: "Report title", exact: true });
  const heading = region.locator("header");
  const rowControl = row => row.locator("[data-report-trigger]");
  const button = (scope, name) => scope.getByRole("button", { name, exact: typeof name === "string" });
  const menu = (name) => page.getByRole("menuitem", { name, exact: true });
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem("qingzhou.workspace.v1")).meetings);
  const checkFit = async () => assert(await region.evaluate(element => element.scrollWidth <= element.clientWidth));

  await page.goto(base + "/meetings/meeting-1?tab=insights");
  await page.getByLabel("Password", { exact: true }).fill(password);
  await button(page, "Continue").click();
  await rowControl(rows.first()).waitFor();
  const before = await saved();
  const original = before.find(meeting => meeting.id === "meeting-1").detail;
  const old = original.reports[0];
  assert.equal(await button(region, "New report").evaluate(element => element.getBoundingClientRect().height), 32);

  await button(region, "New report").click();
  const chooser = page.getByRole("dialog", { name: "Choose an AI consultant", exact: true });
  await chooser.getByRole("radio", { name: "Wayne", exact: true }).click();
  await button(chooser, "Generate report").click();
  await rows.nth(1).waitFor();
  await rowControl(rows.first()).waitFor();
  assert.match(await heading.textContent(), /2\s+reports/);
  const generated = (await saved()).find(meeting => meeting.id === "meeting-1").detail.reports[0];
  assert.equal(generated.consultantId, old.consultantId);
  assert.notEqual(generated.id, old.id);
  assert.equal(await rows.first().locator("time").getAttribute("datetime"), generated.createdAt);
  assert.equal(await rows.last().locator("time").getAttribute("datetime"), old.createdAt);
  assert.equal(await rows.last().locator("img").evaluate(image => image.getBoundingClientRect().width), 40);

  await rowControl(rows.last()).press("Enter");
  const detailView = page.getByRole("article", { name: "Consultant report detail" });
  await detailView.getByRole("button", { name: "Review the pilot scope", exact: true }).waitFor();
  await button(detailView, /^More actions for /).click();
  await menu("Rename").click();
  await titleInput.and(page.locator(":focus")).waitFor();
  assert.equal(await titleInput.inputValue(), "Meeting Efficiency Report");
  assert(await button(rename, "Save changes").isDisabled());
  await titleInput.fill("   ");
  assert(await button(rename, "Save changes").isDisabled());
  await titleInput.fill(" Meeting Efficiency Report ");
  assert(await button(rename, "Save changes").isDisabled());
  const longTitle = "Pilot review: " + "LongUnbrokenReleaseChecklist".repeat(6);
  await titleInput.fill("  " + longTitle + "  ");
  await button(rename, "Save changes").click();
  await rename.waitFor({ state: "hidden" });
  await button(detailView, "More actions for " + longTitle).and(page.locator(":focus")).waitFor();
  await button(detailView, "Back to insights").click();
  await button(rows.last(), longTitle).and(page.locator(":focus")).waitFor();

  await page.reload();
  await button(rows.last(), longTitle).waitFor();
  const renamed = (await saved()).find(meeting => meeting.id === "meeting-1").detail;
  assert.deepEqual(renamed.reports, [generated, { ...old, customTitle: longTitle }]);
  await page.setViewportSize({ width: 1160, height: 810 });
  await button(page, "Ask AI").click();
  await checkFit();
  await button(page, "Toggle sidebar").click();
  await checkFit();
  await button(page, "Close assistant").click();
  await page.emulateMedia({ colorScheme: "dark" });
  await page.setViewportSize({ width: 390, height: 800 });
  await checkFit();
  assert.equal(await rows.last().locator("img").evaluate(image => image.getBoundingClientRect().width), 40);
  assert.equal(await button(rows.last(), /^More actions for /).evaluate(element => element.getBoundingClientRect().width), 32);

  await button(rows.last(), /^More actions for /).click();
  await menu("Delete report").click();
  await remove.getByText(longTitle, { exact: true }).waitFor();
  await button(remove, "Cancel").click();
  await remove.waitFor({ state: "hidden" });
  assert.equal(await rows.count(), 2);

  await page.evaluate(reportId => {
    const write = Storage.prototype.setItem;
    let rejectOnce = true;
    Storage.prototype.setItem = function (key, value) {
      if (rejectOnce && key === "qingzhou.workspace.v1" && !JSON.parse(value).meetings
        .find(meeting => meeting.id === "meeting-1").detail.reports.some(report => report.id === reportId)) {
        rejectOnce = false;
        throw new DOMException("Simulated write failure", "QuotaExceededError");
      }
      return write.call(this, key, value);
    };
  }, old.id);
  await button(rows.last(), /^More actions for /).click();
  await menu("Delete report").click();
  await button(remove, "Delete report").click();
  await remove.getByRole("alert").getByText("Could not delete the report. Try again.", { exact: true }).waitFor();
  assert.equal(await rows.count(), 2);
  assert.deepEqual((await saved()).find(meeting => meeting.id === "meeting-1").detail.reports, renamed.reports);
  await button(remove, "Delete report").click();
  await remove.waitFor({ state: "hidden" });
  assert.match(await heading.textContent(), /1\s+report/);
  assert.deepEqual((await saved()).find(meeting => meeting.id === "meeting-1").detail.reports, [generated]);

  await button(rows.first(), /^More actions for /).click();
  await menu("Delete report").click();
  await button(remove, "Delete report").click();
  await button(region, "Choose a consultant").and(page.locator(":focus")).waitFor();
  assert.equal(await button(region, "New report").count(), 0);
  assert.doesNotMatch(await heading.textContent(), /\d/);
  const after = await saved();
  const finalDetail = after.find(meeting => meeting.id === "meeting-1").detail;
  assert.deepEqual(finalDetail, { ...original, reports: [] });
  assert.deepEqual(after.filter(meeting => meeting.id !== "meeting-1"), before.filter(meeting => meeting.id !== "meeting-1"));

  await page.goto(base + "/design-system#consultant-report-management");
  const gallery = page.locator("#consultant-report-management");
  const galleryTitle = button(gallery, /^Pilot release risks/);
  await galleryTitle.waitFor();
  const previousYear = new Date("2025-12-08T05:00:00Z").getFullYear();
  if (previousYear !== new Date().getFullYear()) {
    assert.match(await gallery.locator("time").last().locator("[aria-hidden=true]").textContent(), new RegExp(String(previousYear)));
  }
  await galleryTitle.focus();
  await page.keyboard.press("Enter");
  await gallery.getByRole("heading", { name: "Recommendations", exact: true }).waitFor();
  assert.deepEqual(errors, []);
  console.log("PASS report list, scoped navigation, rename/delete persistence and failure, count/empty, layout and gallery");
} finally {
  await browser.close();
}
