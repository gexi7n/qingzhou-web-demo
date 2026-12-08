import assert from "node:assert/strict";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)("playwright");
const base = process.env.QINGZHOU_BROWSER_TEST_URL ?? "http://127.0.0.1:3000";
const password = process.env.QINGZHOU_BROWSER_TEST_PASSWORD;
assert(password, "Set QINGZHOU_BROWSER_TEST_PASSWORD to the local workspace password.");

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 540 } });
  page.setDefaultTimeout(9000);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const reports = page.getByRole("region", { name: "Consultant Reports", exact: true });
  const dialog = page.getByRole("dialog", { name: "Choose an AI consultant", exact: true });
  const directory = dialog.getByRole("region", { name: "Consultant directory", exact: true });
  const radio = name => dialog.getByRole("radio", { name, exact: true });
  const button = (scope, name) => scope.getByRole("button", { name, exact: true });
  const generate = button(dialog, "Generate report");
  const newReport = button(reports, "New report");
  const stored = (id) => page.evaluate(meetingId => JSON.parse(localStorage.getItem("qingzhou.workspace.v1"))
    .meetings.find(meeting => meeting.id === meetingId)?.detail?.reports ?? [], id);
  const gridColumns = () => radio("Lisa").evaluate(element =>
    getComputedStyle(element.parentElement).gridTemplateColumns.split(" ").length);
  const focusInside = () => dialog.evaluate(element => element.contains(document.activeElement));

  await page.goto(base + "/meetings/meeting-1?tab=insights");
  await page.getByLabel("Password", { exact: true }).fill(password);
  await button(page, "Continue").click();
  await newReport.click();
  await dialog.waitFor();
  const original = await stored("meeting-1");
  assert.equal(await gridColumns(), 2);
  assert.equal(await dialog.evaluate(element => element.offsetWidth), 760);
  assert(await generate.isDisabled());
  assert.equal(await dialog.getByRole("radio", { checked: true }).count(), 0);
  assert.equal(await dialog.getByRole("radio").count(), 6);
  assert.deepEqual(await directory.getByRole("heading").allTextContents(), [
    "Strategy & Governance", "Communication & Execution", "Specialized Expertise",
  ]);
  assert.equal(await radio("Lisa").getAttribute("aria-checked"), "false");
  await radio("Lisa").locator('img[src$="/lisa.webp"]').waitFor();
  assert.equal(await radio("Lisa").locator("img").evaluate(element => element.offsetWidth), 40);
  assert(await radio("Lisa").getByText("Business Strategy", { exact: true }).isVisible());
  assert(await radio("Lisa").getByText("Find trade-offs, priorities and commercial risks.", { exact: true }).isVisible());
  const idle = await radio("Lisa").evaluate(element => getComputedStyle(element).backgroundColor);
  await radio("Lisa").hover();
  const hovered = await radio("Lisa").evaluate(element => getComputedStyle(element).backgroundColor);
  assert.notEqual(hovered, idle);

  await page.keyboard.press("Tab");
  await radio("Lisa").and(page.locator(":focus")).waitFor();
  assert.equal(await radio("Lisa").getAttribute("aria-checked"), "false");
  await page.keyboard.press("ArrowRight");
  await radio("Wayne").and(page.locator(":focus-visible")).waitFor();
  await dialog.getByText("Wayne selected", { exact: true }).waitFor();
  assert.equal(await dialog.getByRole("radio", { checked: true }).count(), 1);
  assert.equal(await radio("Wayne").getAttribute("aria-checked"), "true");
  assert.equal(await radio("Wayne").evaluate(element => getComputedStyle(element).outlineWidth), "2px");
  assert(!(await generate.isDisabled()));
  assert.deepEqual(await stored("meeting-1"), original);

  const sidebar = page.locator('[data-slot="sidebar"][data-state]').first();
  const sidebarState = await sidebar.getAttribute("data-state");
  await page.keyboard.press("ControlOrMeta+b");
  await page.keyboard.press("ControlOrMeta+k");
  assert.equal(await sidebar.getAttribute("data-state"), sidebarState);
  assert.equal(await page.getByRole("dialog", { name: "Search workspace", includeHidden: true }).count(), 0);
  for (let i = 0; i < 5; i++) {
    await page.keyboard.press("Tab");
    assert(await focusInside());
  }

  const titleRect = await dialog.getByRole("heading", { name: "Choose an AI consultant" }).boundingBox();
  const footerRect = await generate.boundingBox();
  assert(await directory.evaluate(element => {
    element.scrollTop = element.scrollHeight;
    return element.scrollTop > 0;
  }));
  assert.deepEqual(await dialog.getByRole("heading", { name: "Choose an AI consultant" }).boundingBox(), titleRect);
  assert.deepEqual(await generate.boundingBox(), footerRect);
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  await newReport.and(page.locator(":focus")).waitFor();
  assert.deepEqual(await stored("meeting-1"), original);

  await newReport.click();
  assert(await generate.isDisabled());
  await radio("Wayne").click();
  const selected = await radio("Wayne").evaluate(element => ({
    background: getComputedStyle(element).backgroundColor,
    border: getComputedStyle(element).borderTopColor,
  }));
  assert.notEqual(selected.background, hovered);
  assert.notEqual(selected.background, idle);
  assert.equal(await radio("Wayne").getAttribute("aria-checked"), "true");
  await page.evaluate(() => {
    const originalUuid = crypto.randomUUID.bind(crypto);
    Object.defineProperty(crypto, "randomUUID", {
      configurable: true,
      value: () => {
        Object.defineProperty(crypto, "randomUUID", { configurable: true, value: originalUuid });
        throw new Error("Simulated report startup failure");
      },
    });
  });
  await generate.click();
  await dialog.getByRole("alert").getByText("Could not start the report. Try again.", { exact: true }).waitFor();
  assert.equal(await radio("Wayne").getAttribute("aria-checked"), "true");
  assert.deepEqual(await stored("meeting-1"), original);
  await generate.evaluate(element => { element.click(); element.click(); });
  await dialog.waitFor({ state: "hidden" });
  await newReport.and(page.locator(":focus")).waitFor();
  await page.waitForFunction(count => {
    const reports = JSON.parse(localStorage.getItem("qingzhou.workspace.v1")).meetings
      .find(meeting => meeting.id === "meeting-1").detail.reports;
    return reports.length === count && reports[0].status === "ready";
  }, original.length + 1);
  const appended = await stored("meeting-1");
  assert.equal(appended[0].consultantId, "wayne");
  assert.deepEqual(appended.slice(1), original);

  await page.setViewportSize({ width: 1160, height: 760 });
  await button(page, "Toggle sidebar").click();
  await button(page, "Ask AI").click();
  await newReport.click();
  assert.equal(await gridColumns(), 2);
  await button(dialog, "Cancel").click();
  await newReport.and(page.locator(":focus")).waitFor();
  await button(page, "Close assistant").click();
  await page.emulateMedia({ colorScheme: "dark" });
  await page.setViewportSize({ width: 390, height: 520 });
  await page.goto(base + "/meetings/meeting-3?tab=insights");
  const emptyTrigger = button(reports, "Choose a consultant");
  await emptyTrigger.click();
  assert.equal(await gridColumns(), 1);
  assert.equal(await dialog.evaluate(element => element.getBoundingClientRect().height <= innerHeight * 0.85 + 1), true);
  assert(await dialog.evaluate(element => element.scrollWidth <= element.clientWidth));
  assert(await directory.evaluate(element => element.scrollWidth <= element.clientWidth));
  assert(await radio("Lisa").evaluate(element => {
    const [role, description] = element.getAttribute("aria-describedby").split(" ")
      .map(id => document.getElementById(id));
    const before = role.offsetHeight;
    role.textContent = "ExtendedProfessionalConsultantRole".repeat(4);
    description.textContent = "A longer description of how this consultant evaluates the decisions and follow-up from a meeting. ".repeat(3);
    return role.offsetHeight > before && element.scrollWidth <= element.clientWidth;
  }));
  await radio("Tony").click();
  await button(dialog, "Close").click();
  await emptyTrigger.and(page.locator(":focus")).waitFor();
  assert.deepEqual(await stored("meeting-3"), []);
  await emptyTrigger.click();
  assert.equal(await dialog.getByRole("radio", { checked: true }).count(), 0);
  assert(await generate.isDisabled());
  await button(dialog, "Cancel").click();

  await page.setViewportSize({ width: 1440, height: 850 });
  await page.goto(base + "/design-system#consultant-selector");
  const gallery = page.locator("#consultant-selector");
  const defaultPreview = button(gallery, "Open selector");
  await defaultPreview.click();
  assert.equal(await gridColumns(), 2);
  await button(dialog, "Cancel").click();
  await defaultPreview.and(page.locator(":focus")).waitFor();
  await button(gallery, "Open narrow preview").click();
  assert.equal(await gridColumns(), 1);
  await radio("Lisa").click();
  await generate.click();
  await gallery.getByRole("status").getByText("Lisa selected for the preview.").waitFor();
  assert.deepEqual(await stored("meeting-1"), appended);
  assert.deepEqual(await stored("meeting-3"), []);
  assert.deepEqual(errors, []);
  console.log("PASS consultant selector selection, keyboard, scrolling, generation handoff, responsive layout and gallery isolation");
} finally {
  await browser.close();
}
