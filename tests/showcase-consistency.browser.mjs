import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const base = process.env.QINGZHOU_BROWSER_TEST_URL ?? "http://127.0.0.1:3000";
const password = process.env.QINGZHOU_BROWSER_TEST_PASSWORD;
assert(password, "Set the isolated browser test password.");
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
});
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
  });
  await page.goto(base + "/action-items");
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  const toolbar = page.locator("[data-action-toolbar]");
  await toolbar.waitFor();
  const search = toolbar.getByRole("textbox");
  const filter = toolbar.getByRole("button", { name: /^Filters/ });
  const sort = toolbar.getByRole("button", { name: /^Sort by date/ });
  async function sheet() {
    await filter.click();
    return page.getByRole("dialog");
  }
  async function radio(dialog, title, index) {
    await dialog.locator("summary").filter({ hasText: title }).click();
    const option = dialog
      .getByRole("radiogroup", { name: title })
      .getByRole("radio")
      .nth(index);
    await option.check();
  }
  const text = "review";
  await search.fill(text);
  for (const width of [575, 576]) {
    await toolbar.evaluate((e, w) => (e.style.width = w + "px"), width);
    assert.equal((await toolbar.boundingBox()).width, width);
    assert.equal(await filter.isVisible(), width === 575);
  }
  await toolbar.evaluate((e) => e.style.removeProperty("width"));
  const prev = (await toolbar.boundingBox()).width;
  await page
    .getByRole("button", { name: "Toggle sidebar", exact: true })
    .click();
  await page.setViewportSize({ width: 950, height: 800 });
  await page.waitForTimeout(350);
  const large = (await toolbar.boundingBox()).width;
  await page
    .getByRole("button", { name: "Toggle sidebar", exact: true })
    .click();
  await page.waitForTimeout(350);
  assert.notEqual((await toolbar.boundingBox()).width, large);
  assert(prev > 576);
  for (const [width, height] of [
    [430, 932],
    [390, 844],
    [375, 667],
    [320, 640],
    [320, 420],
  ]) {
    await page.setViewportSize({ width, height });
    const sb = await search.boundingBox(),
      fb = await filter.boundingBox(),
      ob = await sort.boundingBox();
    assert(fb.y >= sb.y + sb.height && Math.abs(fb.y - ob.y) < 2);
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      width,
    );
  }
  await sort.click();
  await page.getByRole("menuitemradio", { name: "Latest due first" }).click();
  let d = await sheet();
  await radio(d, "Select assignee", 1);
  await page.keyboard.press("Escape");
  assert(await filter.evaluate((e) => e === document.activeElement));
  assert.equal(await filter.innerText(), "Filters");
  d = await sheet();
  await radio(d, "Select assignee", 1);
  await radio(d, "Collections", 1);
  const apply = d.getByRole("button", { name: "Apply filters" });
  const rect = await apply.boundingBox();
  assert(rect.y >= 0 && rect.y + rect.height <= 420);
  await apply.click();
  assert.match(await filter.innerText(), /2/);
  d = await sheet();
  await d.getByRole("button", { name: "Reset", exact: true }).click();
  await page.keyboard.press("Escape");
  assert.match(await filter.innerText(), /2/);
  d = await sheet();
  await d.getByRole("button", { name: "Reset", exact: true }).click();
  await d.getByRole("button", { name: "Apply filters" }).click();
  assert.equal(await filter.innerText(), "Filters");
  d = await sheet();
  await radio(d, "Select assignee", 1);
  await radio(d, "Collections", 1);
  await d.getByRole("button", { name: "Apply filters" }).click();
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.setViewportSize({ width: 390, height: 844 });
  assert.match(await filter.innerText(), /2/);
  await toolbar
    .getByRole("button", { name: /^Remove / })
    .first()
    .click();
  assert.match(await filter.innerText(), /1/);
  await toolbar.getByRole("button", { name: "Clear all" }).click();
  assert.equal(await search.inputValue(), text);
  assert.match(await sort.innerText(), /Latest due first/);
  await search.fill("");
  const row = page
    .locator("article")
    .filter({
      has: page.getByRole("heading", {
        name: "Review responsive layouts",
        exact: true,
      }),
    });
  assert.equal(await row.getByRole("checkbox").count(), 1);
  assert.equal(await row.locator('[aria-haspopup="menu"]').count(), 0);
  await row.getByRole("checkbox").click();
  await page.getByRole("button", { name: /^Completed \d/ }).click();
  await row.getByRole("link").click();
  await page.waitForURL("**/meetings/meeting-1?tab=actions&action=*");
  const item = page.locator(
    "#action-" + new URL(page.url()).searchParams.get("action"),
  );
  assert(await item.getByRole("checkbox").isChecked());
  await item.getByRole("checkbox").click();
  await page.goto(base + "/action-items");
  await row.waitFor();
  assert.equal(await row.getByRole("checkbox").isChecked(), false);
  console.log(
    "PASS shared completion, source and reopen; 575/576 actual toolbar, sidebar, five mobile viewports, staged filters, reset, Escape, applied chips and preferences",
  );
} finally {
  await browser.close();
}
