import assert from "node:assert/strict";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)("playwright");
const base = process.env.QINGZHOU_BROWSER_TEST_URL ?? "http://127.0.0.1:3000";
const password = process.env.QINGZHOU_BROWSER_TEST_PASSWORD;
assert(password, "Set QINGZHOU_BROWSER_TEST_PASSWORD.");

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  page.setDefaultTimeout(10000);
  const reports = page.getByRole("region", { name: "Consultant Reports", exact: true });
  const rows = reports.locator("[data-report-id]");
  const meeting = page.locator("[data-meeting-scroll]");

  async function checkLayout(count) {
    if (count) await rows.nth(count - 1).waitFor();
    else await reports.getByRole("button", { name: "Choose a consultant" }).waitFor();
    assert.equal(await rows.count(), count);
    const layout = await meeting.evaluate((scroller) => {
      scroller.scrollTop = scroller.scrollHeight;
      const viewport = scroller.getBoundingClientRect();
      const rows = [...scroller.querySelectorAll("[data-report-id]")];
      const last = rows.at(-1)?.getBoundingClientRect();
      const list = rows[0]?.parentElement;
      const bottomGap = last && viewport.bottom - last.bottom;
      return {
        count: rows.length,
        label: list?.parentElement.querySelector("header .tabular-nums")?.textContent,
        onlyMeetingScrolls: document.scrollingElement.scrollHeight === document.scrollingElement.clientHeight,
        horizontalOverflow: scroller.scrollWidth - scroller.clientWidth,
        listOverflow: list && getComputedStyle(list).overflowY,
        lastRowVisible: !last || (last.top >= viewport.top && bottomGap >= 0 && bottomGap <= 65),
      };
    });
    assert(layout.onlyMeetingScrolls, JSON.stringify(layout));
    assert.equal(layout.horizontalOverflow, 0);
    if (count) {
      assert.match(layout.label, new RegExp("^" + count + " reports?$"));
      assert.equal(layout.listOverflow, "visible");
      assert(layout.lastRowVisible, JSON.stringify(layout));
    }
  }

  await page.goto(base + "/meetings/meeting-1?tab=insights");
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await rows.first().waitFor();

  const fixtureId = "consultant-reports-layout-test";
  await page.evaluate((id) => {
    const key = "qingzhou.workspace.v1";
    const data = JSON.parse(localStorage.getItem(key));
    const meeting = data.meetings.find(item => item.id === "meeting-1");
    data.meetings.push({ ...meeting, id, detail: { ...meeting.detail, reports: [] } });
    localStorage.setItem(key, JSON.stringify(data));
  }, fixtureId);
  await page.goto(base + "/meetings/" + fixtureId + "?tab=insights");
  await checkLayout(0);

  async function setReports(count, mixed) {
    await page.evaluate(({ count, id, mixed }) => {
      const key = "qingzhou.workspace.v1";
      const data = JSON.parse(localStorage.getItem(key));
      const meeting = data.meetings.find(item => item.id === id);
      meeting.detail.reports = Array.from({ length: count }, (_, index) => {
        const status = mixed ? ["ready", "generating", "failed"][index % 3] : "ready";
        return {
          id: "layout-report-" + index,
          meetingId: id,
          consultantId: "wayne",
          title: status === "generating" ? undefined :
            "A detailed report about decisions, dependencies, operational risks and outstanding follow-up for the next review " + index,
          content: status === "ready" ? "## Findings\nReview outstanding dependencies." : "",
          status,
          createdAt: new Date(Date.UTC(2025, 11, 8, 12, -index)).toISOString(),
        };
      });
      localStorage.setItem(key, JSON.stringify(data));
      window.dispatchEvent(new StorageEvent("storage", { key }));
    }, { count, id: fixtureId, mixed });
    await checkLayout(count);
  }

  for (const count of [1, 2, 4, 10, 20]) {
    await setReports(count, false);
    if (count === 4) {
      await meeting.evaluate(el => { el.scrollTop = 0; });
      const viewport = await meeting.boundingBox();
      await page.mouse.move(viewport.x + viewport.width / 2, viewport.y + viewport.height / 2);
      await page.mouse.wheel(0, 3000);
      await page.waitForFunction(() => {
        const scroller = document.querySelector("[data-meeting-scroll]");
        const last = scroller.querySelector("[data-report-id]:last-child");
        return scroller.scrollTop > 0 && last.getBoundingClientRect().bottom <= scroller.getBoundingClientRect().bottom;
      });
    }
  }
  await page.emulateMedia({ colorScheme: "dark" });
  await setReports(20, true);
  assert.equal(await rows.getByText(/Generating report/).count(), 7);
  assert.equal(await rows.getByText("Generation failed", { exact: true }).count(), 6);

  await meeting.evaluate(el => { el.scrollTop = 0; });
  await page.getByRole("button", { name: "Ask AI", exact: true }).click();
  await page.getByRole("complementary", { name: "Meeting AI Assistant" }).waitFor();
  await checkLayout(20);
  await page.getByRole("button", { name: "Close assistant" }).click();
  await page.setViewportSize({ width: 320, height: 760 });
  await checkLayout(20);
  const metadata = rows.first().locator("span.block.text-xs");
  assert(await metadata.evaluate(el => el.clientHeight > parseFloat(getComputedStyle(el).lineHeight)));

  await rows.nth(17).getByRole("button", { name: /^More actions for / }).click();
  await page.getByRole("menuitem", { name: "Delete report" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete report" }).click();
  await rows.nth(19).waitFor({ state: "detached" });
  await checkLayout(19);

  await page.goto(base + "/design-system#consultant-report-generation");
  const sample = page.locator("#consultant-report-generation");
  await sample.getByLabel("Sample report count").selectOption("20");
  assert.equal(await sample.locator("[data-report-id]").count(), 20);
  await sample.getByLabel("Sample report count").selectOption("0");
  await sample.getByRole("button", { name: "Choose a consultant" }).waitFor();
  console.log("PASS single scroll owner, bounded bottom spacing, 0–20 ready/mixed reports, large titles, wrapped metadata, narrow/dark/AI panel, and deletion");
} finally {
  await browser.close();
}
