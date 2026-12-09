import assert from "node:assert/strict";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)("playwright");
const base = process.env.QINGZHOU_BROWSER_TEST_URL ?? "http://127.0.0.1:3000";
const password = process.env.QINGZHOU_BROWSER_TEST_PASSWORD;
assert(password, "Set QINGZHOU_BROWSER_TEST_PASSWORD.");

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 850 }, reducedMotion: "reduce" });
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  const button = (name, scope = page) => scope.getByRole("button", { name, exact: typeof name === "string" });
  const panel = page.locator('[data-assistant-meeting]');
  const tabs = page.getByRole("tablist", { name: "Meeting workspace" });
  const tab = name => tabs.getByRole("tab", { name, exact: true });
  const scroller = page.locator("[data-meeting-scroll]");
  const conversation = panel.getByRole("region", { name: "Assistant conversation" });
  const composer = panel.getByRole("textbox", { name: "Message assistant" });
  const resize = panel.getByRole("separator", { name: "Resize assistant panel" });
  const meetingHeader = page.locator("header").filter({ has: page.getByRole("heading", { level: 1 }) });
  const ask = button("Ask AI", meetingHeader);
  const close = () => button("Close assistant", panel).click();
  const store = () => page.evaluate(() => JSON.parse(localStorage.getItem("qingzhou.workspace.v1")));
  const layoutFits = async () => {
    assert(await scroller.evaluate(el => el.scrollWidth <= el.clientWidth));
    assert(await conversation.evaluate(el => el.scrollWidth <= el.clientWidth));
    assert(await composer.evaluate(el => {
      const pane = el.closest("[data-assistant-meeting]").getBoundingClientRect();
      const input = el.getBoundingClientRect();
      return input.top >= pane.top && input.bottom <= pane.bottom;
    }));
  };

  await page.goto(base + "/meetings/meeting-1");
  await page.getByLabel("Password", { exact: true }).fill(password);
  await button("Continue").click();
  await ask.waitFor();
  const original = await store();
  const savedDetail = original.meetings.find(item => item.id === "meeting-1").detail;
  await ask.click();
  await panel.getByRole("heading", { name: "AI Assistant" }).and(page.locator(":focus")).waitFor();
  assert.equal(await panel.getAttribute("data-assistant-meeting"), "meeting-1");
  assert.equal(await panel.getAttribute("data-assistant-intent"), "ask");
  assert.equal(await resize.getAttribute("aria-valuenow"), "420");
  assert.equal((await panel.getByRole("heading", { name: "AI Assistant" }).textContent()).trim(), "AI Assistant");
  await panel.getByText("This meeting", { exact: true }).waitFor();
  assert.equal(await button("Close assistant", panel).evaluate(el => el.offsetWidth), 32);
  assert.deepEqual((await store()).conversations, original.conversations);

  await composer.fill("Preserve this question draft");
  await close();
  await ask.and(page.locator(":focus")).waitFor();
  await ask.click();
  assert.equal(await composer.inputValue(), "Preserve this question draft");

  await resize.press("Home");
  assert.equal(await resize.getAttribute("aria-valuenow"), "360");
  await resize.press("ArrowLeft");
  assert.equal(await resize.getAttribute("aria-valuenow"), "376");
  const handle = await resize.boundingBox();
  const pointer = { x: handle.x + handle.width / 2, y: handle.y + 130 };
  await page.mouse.move(pointer.x, pointer.y);
  await page.mouse.down();
  await page.mouse.move(pointer.x - 65, pointer.y, { steps: 5 });
  await page.mouse.up();
  assert.equal(await resize.getAttribute("aria-valuenow"), "441");
  const storedWidth = await page.evaluate(() => localStorage.getItem("qingzhou.meeting-assistant.width"));
  assert.equal(storedWidth, "441");

  // At the same viewport width, the expanded Sidebar requires the Sheet
  // while collapsing it leaves enough room for a dock.
  await page.setViewportSize({ width: 990, height: 850 });
  const overlay = page.getByRole("dialog", { name: "AI Assistant", exact: true });
  await overlay.waitFor();
  assert.equal(await composer.inputValue(), "Preserve this question draft");
  await composer.focus();
  await page.keyboard.press("ControlOrMeta+b");
  await overlay.waitFor();
  await page.keyboard.press("Escape");
  await overlay.waitFor({ state: "hidden" });
  await ask.and(page.locator(":focus")).waitFor();
  await button("Toggle sidebar").click();
  await ask.click();
  await page.getByRole("complementary", { name: "Meeting AI Assistant" }).waitFor();
  await layoutFits();
  await page.setViewportSize({ width: 1440, height: 850 });
  await resize.and(page.locator('[aria-valuemax="640"]')).waitFor();
  await resize.press("End");
  assert.equal(await resize.getAttribute("aria-valuenow"), "640");
  assert(await scroller.evaluate(el => el.clientWidth >= 520));

  await button("Refine summary").click();
  assert.equal(await panel.getAttribute("data-assistant-intent"), "refine-summary");
  await ask.click();
  assert.equal(await panel.getAttribute("data-assistant-intent"), "ask");
  assert.equal(await composer.inputValue(), "Preserve this question draft");
  assert.deepEqual((await store()).conversations, original.conversations);
  await button("Refine summary").click();
  await button("Make it more concise", panel).click();
  assert.equal(await composer.inputValue(), "Make it more concise");
  await button("Send message", panel).click();
  const proposal = button("Review changes", panel);
  await proposal.waitFor();
  assert.equal((await store()).meetings.find(item => item.id === "meeting-1").detail.summaryDocument, savedDetail.summaryDocument);
  await proposal.click();
  await page.getByRole("group", { name: "Summary review toolbar" }).waitFor();
  await tab("Transcript").click();
  await button("Play simulation").waitFor();
  await tab("Summary").click();

  const summaryToolbar = page.getByRole("group", { name: "Summary toolbar" });
  await button(/^Clarify, /, summaryToolbar).click();
  assert.equal(await panel.getAttribute("data-assistant-intent"), "clarification");
  const answer = panel.getByRole("textbox", { name: "Speaker name" });
  await answer.fill("Unsubmitted name");
  await close();
  await button(/^Clarify, /).click();
  assert.equal(await answer.inputValue(), "Unsubmitted name");
  assert.deepEqual((await store()).meetings.find(item => item.id === "meeting-1").detail.clarifications, savedDetail.clarifications);
  await button("Confirm", panel).click();
  await panel.getByRole("textbox", { name: "Replacement term" }).waitFor();

  const first = (await store()).conversations.find(item => item.context.meetingIds[0] === "meeting-1");
  assert.equal(first.messages.length, 2);
  await ask.click();
  assert.equal(await composer.inputValue(), "Preserve this question draft");
  await button("Send message", panel).click();
  await panel.getByRole("article", { name: "Qingzhou response" }).waitFor();
  await composer.fill("Draft in the first Ask AI chat");
  await button("New chat", panel).click();
  await composer.and(page.locator(":focus")).waitFor();
  assert.equal(await composer.inputValue(), "");
  assert.equal((await store()).conversations.find(item => item.id === first.id).messages.length, 2);
  await composer.fill("New conversation with a long question " + "UnbrokenContent".repeat(120));
  await button("Send message", panel).click();
  await panel.getByText(/New conversation with a long question/).waitFor();
  const allChats = (await store()).conversations.filter(item => item.context.meetingIds[0] === "meeting-1");
  assert.equal(allChats.length, 3);
  assert(allChats.every(item => item.context.type === "meeting" &&
    item.messages.every(msg => msg.contextSnapshot.meetingIds.join() === "meeting-1")));
  assert(await conversation.evaluate(el => el.scrollHeight > el.clientHeight));
  const header = await panel.locator("header").boundingBox();
  const footer = await composer.boundingBox();
  const readingOffset = await scroller.evaluate(el => {
    el.scrollTop = 280;
    return el.scrollTop;
  });
  await conversation.evaluate(el => { el.scrollTop = 0; });
  assert.equal(await scroller.evaluate(el => el.scrollTop), readingOffset);
  await scroller.evaluate(el => { el.scrollTop += 100; });
  assert.equal(await conversation.evaluate(el => el.scrollTop), 0);
  assert.deepEqual(await panel.locator("header").boundingBox(), header);
  assert.deepEqual(await composer.boundingBox(), footer);
  await layoutFits();

  await button("Chat history", panel).click();
  await page.getByRole("menuitem", { name: first.title }).click();
  assert.equal(await composer.inputValue(), "");
  await button("Review changes", panel).waitFor();
  await composer.fill("Draft for the original conversation");
  await scroller.evaluate(el => { el.scrollTop = 0; });
  await button("Edit", page.getByRole("group", { name: "Summary toolbar" })).click();
  await page.getByText("Editing summary", { exact: true }).waitFor();
  await layoutFits();
  await button("Cancel", page.getByRole("tabpanel", { name: "Summary" })).click();

  for (const name of ["Insights", "Action Items", "Transcript", "Summary"]) {
    await tab(name).click();
    await tabs.getByRole("tab", { name, selected: true }).waitFor();
    assert.equal(await panel.getAttribute("data-assistant-meeting"), "meeting-1");
    await layoutFits();
  }
  await tab("Insights").click();
  await page.locator("[data-report-trigger]").first().click();
  await page.getByRole("article", { name: "Consultant report detail" }).waitFor();
  await layoutFits();
  await button(/^Review the pilot scope · /).click();
  await button("Back to report").waitFor();
  await button("Play simulation").waitFor();
  await layoutFits();
  await button("Back to report").click();
  await page.getByRole("article", { name: "Consultant report detail" }).waitFor();

  await page.emulateMedia({ colorScheme: "dark" });
  await page.setViewportSize({ width: 390, height: 760 });
  await overlay.waitFor();
  assert.equal(await composer.inputValue(), "Draft for the original conversation");
  await button("Chat history", panel).click();
  await page.getByRole("menuitem", { name: /^New conversation with a long question/ }).click();
  await panel.getByText(/New conversation with a long question/).waitFor();
  await panel.getByRole("button", { name: /^Transcript source 1 · / }).click();
  await overlay.waitFor({ state: "hidden" });
  await tabs.getByRole("tab", { name: "Transcript", selected: true }).waitFor();
  await button("Play simulation").waitFor();
  await page.getByRole("navigation", { name: "Breadcrumb" }).getByRole("link", { name: "Meetings", exact: true }).click();
  await page.locator('a[href="/meetings/meeting-3"]').first().click();
  await ask.click();
  assert.equal(await panel.getAttribute("data-assistant-meeting"), "meeting-3");
  assert.equal(await composer.inputValue(), "");
  assert.equal(await panel.getByText(/New conversation with a long question/).count(), 0);
  await close();

  await page.setViewportSize({ width: 1440, height: 850 });
  await page.reload();
  await ask.click();
  await resize.and(page.locator('[aria-valuenow="640"]')).waitFor();
  await close();
  await page.goto(base + "/design-system#meeting-ai-assistant");
  const gallery = page.locator("#meeting-ai-assistant");
  await button("Default panel", gallery).click();
  await gallery.getByRole("complementary", { name: "Meeting AI Assistant" }).waitFor();
  await button("Wide panel", gallery).click();
  const galleryResize = gallery.getByRole("separator", { name: "Resize assistant panel" });
  const galleryWidth = await galleryResize.getAttribute("aria-valuenow");
  assert.equal(galleryWidth, await galleryResize.getAttribute("aria-valuemax"));
  assert(Number(galleryWidth) > 420);
  await button("Narrow panel", gallery).click();
  await overlay.waitFor();
  await close();
  assert.deepEqual(errors, []);
  console.log("PASS meeting assistant intents, persisted conversations and resize, separate scroll, draft/focus, source returns, responsive modes and Gallery");
} finally {
  await browser.close();
}
