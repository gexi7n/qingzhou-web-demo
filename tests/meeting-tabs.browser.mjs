import assert from "node:assert/strict";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)("playwright");
const base = process.env.QINGZHOU_BROWSER_TEST_URL ?? "http://127.0.0.1:3000";
const password = process.env.QINGZHOU_BROWSER_TEST_PASSWORD;
assert(password, "Set QINGZHOU_BROWSER_TEST_PASSWORD to the local workspace password.");

async function appearance(tab) {
  return tab.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      background: style.backgroundColor,
      bottom: style.borderBottomColor,
      bottomWidth: style.borderBottomWidth,
      color: style.color,
      weight: style.fontWeight,
      height: element.getBoundingClientRect().height,
      outline: style.outlineStyle,
      offset: style.outlineOffset,
      decoration: style.textDecorationLine,
      decorationStyle: style.textDecorationStyle,
    };
  });
}

async function checkTab(tab, keyboardFocused = false) {
  await tab.and(tab.page().locator('[aria-selected="true"]')).waitFor();
  const style = await appearance(tab);
  assert.equal(style.bottomWidth, "2px");
  assert.notEqual(style.bottom, "rgba(0, 0, 0, 0)");
  assert.equal(style.background, "rgba(0, 0, 0, 0)");
  assert.equal(style.weight, "500");
  assert.equal(style.outline, "none");
  assert.equal(style.decoration, keyboardFocused ? "underline" : "none");
  return style;
}

const browser = await chromium.launch();
try {
  for (const scenario of [
    { colorScheme: "light", viewport: { width: 1360, height: 850 } },
    { colorScheme: "dark", viewport: { width: 390, height: 800 } },
  ]) {
    const page = await browser.newPage(scenario);
    try {
      await page.goto(base + "/meetings/meeting-1");
      await page.getByLabel("Password", { exact: true }).fill(password);
      await page.getByRole("button", { name: "Continue", exact: true }).click();
      const list = page.getByRole("tablist", { name: "Meeting workspace", exact: true });
      const tab = (name) => list.getByRole("tab", { name, exact: true });
      const summary = tab("Summary");
      const insights = tab("Insights");
      const actions = tab("Action Items");
      const transcript = tab("Transcript");

      const collections = page.getByRole("button", { name: /^Collections:/ });
      const membership = page.getByRole("dialog", { name: "Collections", exact: true });
      await collections.click();
      await membership.waitFor();
      await collections.click();
      await membership.waitFor({ state: "hidden" });
      await collections.and(page.locator(":focus")).waitFor();
      assert.equal((await appearance(collections)).decoration, "none");
      assert.equal((await appearance(collections)).outline, "none");

      const participants = page.getByRole("button", { name: /^\d+ participants?$/ });
      await participants.focus();
      await page.keyboard.press("Tab");
      await collections.and(page.locator(":focus-visible")).waitFor();
      assert.equal((await appearance(collections)).decorationStyle, "dotted");
      assert.equal((await appearance(collections)).decoration, "underline");
      await collections.press("Enter");
      await membership.waitFor();
      await page.keyboard.press("Escape");
      await membership.waitFor({ state: "hidden" });
      await collections.and(page.locator(":focus-visible")).waitFor();
      assert.equal((await appearance(collections)).outline, "none");
      assert.equal((await appearance(collections)).decoration, "underline");

      const active = await checkTab(summary);
      const idle = await appearance(insights);
      assert.equal(idle.background, "rgba(0, 0, 0, 0)");
      assert.equal(idle.bottom, "rgba(0, 0, 0, 0)");
      assert.notEqual(idle.color, active.color);
      await insights.hover();
      const hovered = await appearance(insights);
      assert.equal(hovered.color, active.color);
      assert.equal(hovered.background, idle.background);
      assert.equal(hovered.outline, "none");

      await insights.click();
      const selected = await checkTab(insights);
      assert.equal(selected.height, idle.height);
      assert.equal(selected.bottom, active.bottom);
      await page.getByRole("region", { name: "Meeting Health", exact: true }).waitFor();
      await page.getByRole("region", { name: "Consultant Reports", exact: true }).waitFor();
      assert.equal(await page.getByRole("tablist", { name: "Insight views" }).count(), 0);

      await insights.press("ArrowLeft");
      await summary.and(page.locator(":focus")).waitFor();
      const keyboardFocus = await appearance(summary);
      assert.equal(keyboardFocus.decoration, "underline");
      assert.equal(keyboardFocus.decorationStyle, "dotted");
      assert.equal(keyboardFocus.outline, "none");
      assert.equal(keyboardFocus.bottom, idle.bottom);
      assert.equal(await insights.getAttribute("aria-selected"), "true");
      await summary.press("Enter");
      const keyboardActive = await checkTab(summary, true);
      assert.equal(keyboardActive.bottom, active.bottom);
      assert.equal(keyboardActive.height, active.height);

      await page.getByRole("button", { name: /Hear Alex frame the review ·/ }).click();
      const backToSummary = page.getByRole("button", { name: "Back to summary", exact: true });
      await backToSummary.waitFor();
      await checkTab(transcript);
      await backToSummary.click();
      await page.locator("[data-summary-block]:focus").waitFor();
      await checkTab(summary);

      await actions.click();
      await checkTab(actions);
      await page.getByRole("button", { name: /^Source for / }).first().click();
      const backToActions = page.getByRole("button", { name: "Back to action items", exact: true });
      await backToActions.waitFor();
      await checkTab(transcript);
      await backToActions.click();
      await page.locator('article[id^="action-"]:focus').waitFor();
      await checkTab(actions);

      await page.getByRole("button", { name: /^Source for / }).first().click();
      await backToActions.waitFor();
      await actions.click();
      await page.locator('article[id^="action-"]:focus').waitFor();
      await checkTab(actions);
      await transcript.click();
      await checkTab(transcript);
      assert.equal(await backToActions.count(), 0);

      await page.goto(base + "/design-system#tabs");
      const galleryList = page.getByRole("tablist", { name: "Meeting detail tab example" });
      const gallerySummary = galleryList.getByRole("tab", { name: "Summary", exact: true });
      const galleryInsights = galleryList.getByRole("tab", { name: "Insights", exact: true });
      await checkTab(gallerySummary);
      await gallerySummary.press("ArrowRight");
      await galleryInsights.and(page.locator(":focus")).waitFor();
      assert.equal((await appearance(galleryInsights)).decorationStyle, "dotted");
      await galleryInsights.press("Space");
      await checkTab(galleryInsights, true);
      await page.emulateMedia({ forcedColors: "active" });
      assert.equal((await appearance(galleryInsights)).outline, "solid");
      console.log(`PASS Meeting Detail tabs and source return (${scenario.colorScheme}, ${scenario.viewport.width}px)`);
    } finally {
      await page.close();
    }
  }
} finally {
  await browser.close();
}
