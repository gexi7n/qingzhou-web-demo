import assert from "node:assert/strict";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)("playwright");
const base = process.env.QINGZHOU_BROWSER_TEST_URL ?? "http://127.0.0.1:3000";
const password = process.env.QINGZHOU_BROWSER_TEST_PASSWORD;
assert(password, "Set QINGZHOU_BROWSER_TEST_PASSWORD to the local workspace password.");

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 850 } });
  page.setDefaultTimeout(9000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  const health = page.getByRole("region", { name: "Meeting Health", exact: true });
  const reports = page.getByRole("region", { name: "Consultant Reports", exact: true });
  const chart = health.getByRole("img", { name: /^Meeting health radar chart/ });
  const roi = health.getByRole("group", { name: "ROI · Meeting Return", exact: true });
  const cq = health.getByRole("group", { name: "CQ · Consensus Quality", exact: true });
  const point = health.getByRole("img", { name: "CQ · Consensus Quality, 4.5 out of 5", exact: true });
  const tooltip = page.getByRole("tooltip", { name: /CQ · Consensus Quality/ });
  const info = health.getByRole("button", { name: "About meeting health" });
  const popover = page.getByRole("dialog", { name: "About meeting health" });

  await page.goto(base + "/meetings/meeting-1?tab=insights");
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await chart.waitFor();
  const original = await page.evaluate(() => JSON.parse(localStorage.getItem("qingzhou.workspace.v1"))
    .meetings.find(meeting => meeting.id === "meeting-1").detail);
  assert.equal(await chart.locator("polygon").count(), 6);
  assert.deepEqual(await chart.locator("text").allTextContents(), ["ROI", "CQ", "DQ"]);
  const coordinates = await chart.locator("circle").evaluateAll(markers =>
    markers.map(marker => [Number(marker.getAttribute("cx")), Number(marker.getAttribute("cy"))]));
  assert.equal(coordinates[0][0], 120);
  assert(coordinates[0][1] < 140 && coordinates[1][0] > 120 && coordinates[2][0] < 120);
  assert(coordinates[1][1] > 140 && coordinates[2][1] > 140);
  const axes = [[120, 28], [217, 196], [23, 196]];
  for (const [index, meter] of (await health.getByRole("meter").all()).entries()) {
    const score = original.health.scores[index];
    assert.equal(await meter.getAttribute("aria-valuenow"), String(score));
    assert.equal(await meter.getAttribute("aria-valuemax"), "5");
    assert.equal(await meter.locator("div").evaluate(fill => parseFloat(fill.style.width)), score / 5 * 100);
    for (const [dimension, origin] of [120, 140].entries()) {
      assert.equal(coordinates[index][dimension], origin + (axes[index][dimension] - origin) * score / 5);
    }
  }
  await roi.getByText("The review produced an observable pilot outcome and put live recording, external sharing, and automated task export outside this round.", { exact: true }).waitFor();
  assert.equal(await health.getByRole("heading", { name: "ROI · Meeting Return", exact: true }).count(), 1);

  await roi.hover();
  assert.equal(await roi.getAttribute("data-highlighted"), "true");
  assert.equal(await chart.locator("circle").first().getAttribute("r"), "5");
  await point.hover();
  await tooltip.waitFor();
  assert.match(await tooltip.textContent(), /Consensus Quality.*4.5 \/ 5/);
  assert.equal(await cq.getAttribute("data-highlighted"), "true");
  await health.getByRole("heading", { name: "Meeting Health", exact: true }).hover();
  await tooltip.waitFor({ state: "hidden" });
  assert.equal(await cq.getAttribute("data-highlighted"), "false");
  await info.focus();
  await page.keyboard.press("Tab");
  await health.getByRole("img", { name: /^ROI · Meeting Return,/ }).and(page.locator(":focus")).waitFor();
  await page.keyboard.press("Tab");
  await point.and(page.locator(":focus-visible")).waitFor();
  await tooltip.waitFor();
  assert.equal(await cq.getAttribute("data-highlighted"), "true");
  await page.keyboard.press("Escape");
  await tooltip.waitFor({ state: "hidden" });
  await roi.focus();
  assert.equal(await roi.getAttribute("data-highlighted"), "true");

  await info.press("Enter");
  await popover.waitFor();
  await popover.getByText("AI-generated assessments may not capture the full context of a meeting.", { exact: true }).waitFor();
  assert.equal(await popover.locator("dt").count(), 3);
  await page.keyboard.press("Escape");
  await popover.waitFor({ state: "hidden" });
  await info.and(page.locator(":focus")).waitFor();
  await info.click();
  await popover.waitFor();
  await health.getByRole("heading", { name: "Meeting Health", exact: true }).click();
  await popover.waitFor({ state: "hidden" });

  const columns = () => chart.evaluate(svg => getComputedStyle(svg.parentElement.parentElement)
    .gridTemplateColumns.split(" ").length);
  assert.equal(await columns(), 2);
  const lightFill = await chart.locator("polygon").last().evaluate(polygon => getComputedStyle(polygon).fill);
  await page.emulateMedia({ colorScheme: "dark" });
  await page.waitForFunction(() => document.documentElement.classList.contains("dark"));
  const darkFill = await chart.locator("polygon").last().evaluate(polygon => getComputedStyle(polygon).fill);
  assert.notEqual(lightFill, darkFill);
  await page.setViewportSize({ width: 1160, height: 820 });
  assert.equal(await columns(), 2);
  await page.getByRole("button", { name: "Ask AI", exact: true }).click();
  await page.getByRole("complementary", { name: "Meeting AI Assistant" }).waitFor();
  assert.equal(await columns(), 1);
  assert(await health.evaluate(region => region.scrollWidth <= region.clientWidth));
  await page.getByRole("button", { name: "Close assistant", exact: true }).click();
  await page.setViewportSize({ width: 390, height: 800 });
  assert.equal(await columns(), 1);
  assert(await health.evaluate(region => region.scrollWidth <= region.clientWidth));
  await reports.getByRole("button", { name: "Meeting Efficiency Report", exact: true }).first().click();
  await page.getByRole("article", { name: "Consultant report detail" })
    .getByRole("heading", { name: "Executive Summary", exact: true }).waitFor();
  assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem("qingzhou.workspace.v1"))
    .meetings.find(meeting => meeting.id === "meeting-1").detail), original);

  // Check invalid and missing values in this isolated browser profile.
  await page.evaluate(() => {
    const key = "qingzhou.workspace.v1";
    const data = JSON.parse(localStorage.getItem(key));
    data.meetings.find(meeting => meeting.id === "meeting-1").detail.health.scores = [0, null, 8];
    localStorage.setItem(key, JSON.stringify(data));
  });
  await page.reload();
  await chart.waitFor();
  assert.equal(await chart.locator("polygon").count(), 5);
  assert.equal(await chart.locator("circle").count(), 1);
  assert.equal(await health.getByText("Score unavailable", { exact: true }).count(), 2);
  assert.equal(await health.getByRole("meter").getAttribute("aria-valuenow"), "0");

  await page.setViewportSize({ width: 1440, height: 850 });
  await page.goto(base + "/design-system#meeting-health-narrow");
  const narrow = page.locator("#meeting-health-narrow").getByRole("img", { name: /^Meeting health radar chart/ });
  const wide = page.locator("#meeting-insights").getByRole("img", { name: /^Meeting health radar chart/ });
  assert.equal(await narrow.evaluate(svg => getComputedStyle(svg.parentElement.parentElement).gridTemplateColumns.split(" ").length), 1);
  assert.equal(await wide.evaluate(svg => getComputedStyle(svg.parentElement.parentElement).gridTemplateColumns.split(" ").length), 2);
  assert.deepEqual(errors, []);
  console.log("PASS meeting health scale, scores, full analysis, keyboard and pointer highlight, popover, adaptive layout, themes, report and gallery");
} finally {
  await browser.close();
}
