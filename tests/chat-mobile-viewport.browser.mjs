import assert from "node:assert/strict";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)("playwright");
const base = process.env.QINGZHOU_BROWSER_TEST_URL ?? "http://127.0.0.1:3000";
const password = process.env.QINGZHOU_BROWSER_TEST_PASSWORD;
assert(password, "Set QINGZHOU_BROWSER_TEST_PASSWORD.");
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.goto(base + "/chat?new=1");
  await page.locator("#password").fill(password);
  await page.locator('button[type="submit"]').click();
  await page.waitForURL(base + "/chat?new=1");
  for (const path of ["/chat?new=1", "/meetings"]) {
    await page.goto(base + path);
    if (path === "/meetings") await page.locator("[data-meetings-assistant-trigger]").click();
    const trigger = page.locator("[data-scope-trigger=meetingScope]:visible");
    await trigger.click();
    await page.getByRole("button", { name: "Select meetings", exact: true }).click();
    const sheet = page.getByRole("dialog").last();
    await sheet.getByRole("textbox").fill("Qingzhou");
    // Chromium's layout viewport stays fixed while the simulated visual viewport shrinks.
    await page.evaluate(() => {
      Object.defineProperty(visualViewport, "height", { configurable: true, value: 494 });
      visualViewport.dispatchEvent(new Event("resize"));
    });
    await page.waitForFunction(() => {
      const footer = document.querySelector('[data-slot="sheet-content"] footer');
      return footer && footer.getBoundingClientRect().bottom <= visualViewport.height;
    });
    assert.equal(await sheet.getByRole("textbox").inputValue(), "Qingzhou");
    await page.keyboard.press("Escape");
    await page.waitForFunction(() => document.activeElement?.hasAttribute("data-scope-trigger"));
  }
} finally {
  await browser.close();
}
