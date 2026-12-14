import assert from "node:assert/strict";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)("playwright");
const base = process.env.QINGZHOU_BROWSER_TEST_URL ?? "http://127.0.0.1:3000";
const password = process.env.QINGZHOU_BROWSER_TEST_PASSWORD;
assert(password);
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
try {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
    timezoneId: "Asia/Shanghai", colorScheme: "dark",
  });
  const page = await context.newPage();
  await page.goto(base + "/meetings");
  await page.locator("#password").fill(password);
  await page.locator("button[type=submit]").click();
  await page.locator("main article h3 a").first().waitFor();
  await page.evaluate(() => {
    const key = "qingzhou.workspace.v1";
    const data = JSON.parse(localStorage.getItem(key));
    data.collections.push({ ...data.collections[0], id: "batch-test", name: "Batch test" });
    const template = data.meetings.find(m => m.id === "meeting-1");
    for (let i = 0; i < 47; i++) {
      const id = "batch-row-" + i;
      data.meetings.push({
        ...template, id, start: new Date(Date.UTC(2020, 0, 2, 0, i)).toISOString(),
        title: i < 2 ? "Same name" : "Batch sample " + i, isFavorite: true,
      });
      data.memberships.push({ collectionId: "batch-test", meetingId: id });
    }
    localStorage.setItem(key, JSON.stringify(data));
  });
  const path = "/collections/batch-test";
  await page.goto(base + path);
  const rows = page.locator("main article h3 a");
  await rows.first().waitFor();
  const initial = await rows.count();
  assert(initial > 0 && initial < 47);
  const group = rows.first().locator("xpath=ancestor::section[1]");
  assert.match(await group.innerText(), /47 meetings/);
  const search = page.getByPlaceholder("Search meetings…");
  await search.fill("Batch sample 2");
  await rows.filter({ hasText: /^Batch sample 2$/ }).waitFor();
  await search.fill("not-found-in-synthetic-workspace");
  await page.waitForFunction(() => document.querySelectorAll("main article h3 a").length === 0);
  await search.fill("");
  await page.getByRole("button", { name: /Sort.*Newest first/ }).click();
  await page.getByRole("menuitemradio", { name: "Oldest first" }).click();
  await page.waitForFunction(() => document.querySelector("main article h3 a")?.dataset.meetingId === "batch-row-0");
  assert.equal(await rows.nth(1).getAttribute("data-meeting-id"), "batch-row-1");
  await search.fill("Batch sample");
  await page.getByRole("button", { name: "Filters", exact: true }).click();
  const sheet = page.getByRole("dialog", { name: "Filters", exact: true });
  await sheet.locator("summary").filter({ hasText: "Status" }).click();
  const status = await page.evaluate(() => JSON.parse(localStorage.getItem("qingzhou.workspace.v1")).meetings.find(m => m.id === "batch-row-46").status);
  await sheet.getByRole("radio", { name: status, exact: true }).check();
  await sheet.getByRole("button", { name: "Apply filters" }).click();
  const target = "batch-row-46";
  await rows.first().focus();
  for (let i = 0; i < 400; i++) {
    if (await page.locator(":focus").getAttribute("data-meeting-id") === target) break;
    await page.keyboard.press("Tab");
  }
  assert.equal(await page.locator(":focus").getAttribute("data-meeting-id"), target);
  const before = await page.locator(":focus").boundingBox();
  await page.keyboard.press("Enter");
  await page.waitForURL(base + "/meetings/" + target + "?from=batch-test");
  await page.getByRole("tab", { name: "Transcript", exact: true }).click();
  await page.getByRole("link", {name: "Back to Batch test", exact: true}).click();
  await page.waitForFunction(id => document.activeElement?.dataset.meetingId === id, target);
  assert(Math.abs((await page.locator(":focus").boundingBox()).y - before.y) < 3);
  assert.equal(await search.inputValue(), "Batch sample");
  await page.getByRole("button", { name: "Filters 1", exact: true }).waitFor();
  await page.getByRole("button", { name: /Sort.*Oldest first/ }).waitFor();
  await page.reload();
  await rows.first().waitFor();
  assert.equal(await rows.count(), initial);
  const cdp = await context.newCDPSession(page);
  for (let swipe = 0; swipe < 24 && await rows.count() < 47; swipe++) {
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 180, y: 670 }] });
    for (const y of [600, 510, 420, 330, 240, 160]) {
      await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: 180, y }] });
    }
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await page.waitForTimeout(100);
  }
  assert.equal(await rows.count(), 47);
  const tail = rows.last();
  await tail.tap();
  await page.waitForURL(base + "/meetings/batch-row-0?from=batch-test");
  await page.goBack();
  await page.waitForFunction(() => document.activeElement?.dataset.meetingId === "batch-row-0");
  await page.goto(base + "/collections/favorites");
  await rows.first().waitFor();
  await search.fill("Batch sample 2");
  await rows.filter({ hasText: /^Batch sample 2$/ }).waitFor();
  await page.goto(base + "/meetings?date=2020-01-02&scope=activity");
  await rows.first().waitFor();
  assert.match(await page.locator("main").innerText(), /47 meetings/);
  assert.equal(await rows.first().getAttribute("data-meeting-id"), "batch-row-46");
  console.log("Passed scoped grouping, tail search, sort, duplicate titles, empty, keyboard, touch, return focus/position, Favorites and dated activity.");
} finally {
  await browser.close();
}
