import assert from "node:assert/strict";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)("playwright");
const base = process.env.QINGZHOU_BROWSER_TEST_URL ?? "http://127.0.0.1:3000";
const route = base + "/shared-meeting/demo";
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 800 }, timezoneId: "UTC", reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  const tab = name => page.getByRole("tab", { name, exact: true });
  const open = sample => page.goto(route + (sample ? "?sample=" + sample : ""));
  const button = name => page.getByRole("button", { name, exact: typeof name === "string" });
  const heading = name => page.getByRole("heading", { name, exact: true });

  await open();
  await heading("Pilot scope").waitFor();
  assert.equal(new URL(page.url()).pathname, "/shared-meeting/demo");
  assert.equal(await page.getByRole("tablist").count(), 0);
  await page.getByText("The research cohort will be first to use the pilot build.", { exact: true }).waitFor();
  assert.equal(await button(/view transcript source/i).count(), 0);
  assert.equal(await page.getByText("Let the research cohort try the pilot on Tuesday.", { exact: true }).count(), 0);
  assert.equal(await page.getByRole("complementary").count(), 0);
  const cta = page.getByRole("link", { name: "Try Qingzhou" });
  assert.equal(await cta.getAttribute("href"), "https://qingzhouapp.cn/");
  assert.equal(await cta.getAttribute("target"), "_blank");
  await page.getByText("Dec 9, 2026 · 2:30 AM", { exact: true }).waitFor();
  await page.getByText("42 min", { exact: true }).waitFor();
  assert(await cta.evaluate(el => {
    const button = el.getBoundingClientRect();
    const icon = el.querySelector("svg").getBoundingClientRect();
    const heading = document.querySelector("main header").getBoundingClientRect();
    return button.height === 32 && icon.height === 16 && getComputedStyle(el).fontSize === "13px" &&
      Math.abs(button.right - heading.right) < 1;
  }));
  await page.getByText("Created with Qingzhou", { exact: true }).waitFor();

  await open("health");
  await page.getByRole("img", { name: /meeting health radar chart/i }).waitFor();
  assert.equal(await page.getByRole("tablist").count(), 0);
  assert.equal(await heading("Consultant Reports").count(), 0);
  assert.equal(await button(/generate|try again/i).count(), 0);

  await open("reports");
  await heading("Consultant Reports").waitFor();
  assert.equal(await heading("Meeting Health").count(), 0);
  await button("Pilot readiness").click();
  await heading("Launch criteria").waitFor();
  assert.equal(await button(/view transcript source/i).count(), 0);
  assert.equal(await button(/new report|copy report|more actions/i).count(), 0);
  await button("Back to insights").click();
  await button("Research follow-up").waitFor();
  assert.equal(await button("Rollout risks").count(), 0);

  await open("actions");
  await heading("Confirm the launch criteria").waitFor();
  await page.getByRole("img", { name: "Completed", exact: true }).waitFor();
  await page.getByText("Maya", { exact: true }).waitFor();
  assert.equal(await page.getByRole("checkbox").count(), 0);
  assert.equal(await button(/add action item|edit|more actions/i).count(), 0);

  await open("all");
  await heading("Pilot scope").waitFor();
  assert.deepEqual(await page.getByRole("tab").allTextContents(), ["Summary", "Insights", "Action Items", "Transcript"]);
  const citation = button(/^View transcript source/).first();
  await citation.hover();
  await page.getByRole("dialog", { name: "Original transcript" }).getByText("Let the research cohort try the pilot on Tuesday.", { exact: true }).waitFor();
  await page.getByRole("button", { name: "View transcript", exact: true }).click();
  await page.getByRole("tab", { name: "Transcript", selected: true }).waitFor();
  const selected = page.locator('article[aria-current="true"]');
  await selected.getByText("Let the research cohort try the pilot on Tuesday.", { exact: true }).waitFor();
  assert.equal(await button(/play|seek/i).count(), 0);
  const returnButton = button("Back to summary");
  const returnBox = await returnButton.boundingBox();
  assert(returnBox && returnBox.y >= 0 && returnBox.y + returnBox.height <= 800);
  await returnButton.click();
  await page.getByRole("tab", { name: "Summary", selected: true }).waitFor();
  await citation.and(page.locator(":focus")).waitFor();
  await page.keyboard.press("Escape");
  await tab("Insights").click();
  await button("Pilot readiness").click();
  await button(/^View transcript source/).click();
  await selected.getByText("Let the research cohort try the pilot on Tuesday.", { exact: true }).waitFor();
  await button("Back to report").click();
  await heading("Launch criteria").waitFor();

  await page.emulateMedia({ colorScheme: "dark" });
  for (const width of [768, 360]) {
    await page.setViewportSize({ width, height: 580 });
    await tab("Transcript").click();
    const last = page.getByText("Let the research cohort try the pilot on Tuesday.", { exact: true });
    await last.scrollIntoViewIfNeeded();
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.getByText("Created with Qingzhou").scrollIntoViewIfNeeded();
    assert(await page.getByText("Turn your meetings into notes you can shape.").isVisible());
  }

  for (const sample of ["unavailable", "does-not-exist", "local"]) {
    await open(sample);
    await heading("This meeting is no longer available").waitFor();
    assert.equal(await page.getByRole("tab").count(), 0);
    assert.equal(await page.getByText(/Pilot planning workshop/).count(), 0);
  }
  await page.goto(base + "/meetings/meeting-1");
  assert.equal(new URL(page.url()).pathname, "/login");
  assert.deepEqual(errors, []);
  console.log("PASS public recipient demo, filtered tab scopes, read-only rows, citation preview and return, responsive dark layout, unavailable state and auth boundary");
} finally {
  await browser.close();
}
