import assert from "node:assert/strict";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)("playwright");
const base = process.env.QINGZHOU_BROWSER_TEST_URL ?? "http://127.0.0.1:3000";
const password = process.env.QINGZHOU_BROWSER_TEST_PASSWORD;
assert(password, "Set QINGZHOU_BROWSER_TEST_PASSWORD.");

const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 780 },
    permissions: ["clipboard-read", "clipboard-write"],
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  const button = (name, scope = page) => scope.getByRole("button", { name, exact: typeof name === "string" });
  const panel = page.locator("[data-assistant-meeting]");
  const input = panel.getByRole("textbox", { name: "Message assistant" });
  const thread = panel.getByRole("log");
  const send = button("Send message", panel);
  const stop = button("Stop response", panel);
  const retry = button("Retry response", panel);
  const questions = panel.getByRole("region", { name: "Suggested questions" });
  async function checkMessageAuthor(scope) {
    const author = scope.getByText("Qingzhou", { exact: true });
    await author.locator("svg.lucide-sparkles[aria-hidden=true]").waitFor();
    const heading = panel.getByRole("heading", { name: "AI Assistant", exact: true });
    assert.equal(await heading.locator("..").locator("svg").count(), 0);
  }
  const records = () => page.evaluate(() => JSON.parse(localStorage.getItem("qingzhou.workspace.v1")).conversations);
  const summary = () => page.evaluate(() => JSON.parse(localStorage.getItem("qingzhou.workspace.v1"))
    .meetings.find(meeting => meeting.id === "meeting-1").detail.summaryDocument);

  await page.goto(base + "/meetings/meeting-1");
  await page.getByLabel("Password", { exact: true }).fill(password);
  await button("Continue").click();
  await button("Ask AI").click();
  await panel.getByRole("heading", { name: "Ask about this meeting", exact: true }).waitFor();
  await panel.getByText("Explore decisions, uncover insights, and find the information you need.", { exact: true }).waitFor();
  await panel.getByText("AI can make mistakes. Verify important information.", { exact: true }).waitFor();
  await panel.locator("header").getByText("Ask AI", { exact: true }).waitFor();
  const openInChats = panel.getByRole("link", { name: "Open in AI Chats", exact: true });
  assert.match(await openInChats.getAttribute("href"), /^\/chat\?new=meeting/);
  assert.equal(await panel.locator('[data-chat-context="ask"]').evaluate(el => el.offsetHeight), 24);
  assert.equal(await input.getAttribute("placeholder"), "Ask about this meeting...");
  assert.equal(await send.evaluate(el => el.offsetWidth), 32);
  assert(await send.isDisabled());
  await input.fill("  ");
  await input.press("Enter");
  assert(await send.isDisabled());
  const initial = await records();

  const refresh = button("Refresh suggested questions", questions);
  await refresh.click();
  await button("Which points needed more discussion?", questions).waitFor();
  await refresh.click();
  const question = button("What are the follow-up actions?", questions);
  const initialBackground = await question.evaluate(el => getComputedStyle(el).backgroundColor);
  await question.hover();
  assert.notEqual(await question.evaluate(el => getComputedStyle(el).backgroundColor), initialBackground);
  await question.click();
  await input.and(page.locator(":focus")).waitFor();
  assert.equal(await input.inputValue(), "What are the follow-up actions?");
  assert.deepEqual(await records(), initial);

  const singleLineHeight = (await input.boundingBox()).height;
  await input.press("End");
  await input.press("Shift+Enter");
  await input.press("N");
  assert.match(await input.inputValue(), /\n[nN]$/);
  assert((await input.boundingBox()).height > singleLineHeight);
  await input.fill("Line\n".repeat(20));
  assert(await input.evaluate(el => el.scrollHeight > el.clientHeight && getComputedStyle(el).resize === "none"));
  await input.fill("待确认的行动项");
  await input.evaluate(el => el.dispatchEvent(new KeyboardEvent("keydown", {
    key: "Enter", bubbles: true, isComposing: true,
  })));
  assert.deepEqual(await records(), initial);
  assert.equal(await input.inputValue(), "待确认的行动项");

  await input.fill("Show the follow-up actions");
  await input.press("Enter");
  await stop.waitFor();
  assert.equal(await questions.count(), 0);
  assert.equal(await panel.getByRole("heading", { name: "Ask about this meeting", exact: true }).count(), 0);
  await thread.getByText("Show the follow-up actions", { exact: true }).waitFor();
  await thread.getByText("Generating response…", { exact: true }).waitFor();
  await stop.click();
  await thread.getByText("Response stopped.", { exact: true }).waitFor();
  const chatId = (await records())[0].id;
  assert.equal((await records()).find(item => item.id === chatId).messages.length, 1);
  await page.context().setOffline(true);
  await retry.click();
  await thread.getByRole("alert").getByText("Could not generate a response.", { exact: true }).waitFor();
  assert.equal((await records()).find(item => item.id === chatId).messages.length, 1);
  await page.context().setOffline(false);
  await retry.click();
  await button("Close assistant", panel).click();
  await button("Ask AI").click();
  const reply = thread.getByRole("article", { name: "Qingzhou response" }).first();
  await reply.locator("ul li").first().waitFor();
  assert.equal(await openInChats.getAttribute("href"), "/chat/" + chatId);
  assert.equal(await openInChats.evaluate(el => el.offsetWidth), 32);
  assert.equal(await openInChats.evaluate(el => el.closest("header") !== null), true);
  assert.equal((await records()).find(item => item.id === chatId).messages.length, 2);
  await button("Copy response", reply).click();
  await page.getByRole("status").getByText("Response copied.", { exact: true }).waitFor();
  assert.match(await page.evaluate(() => navigator.clipboard.readText()), /^- /);
  await button(/^Transcript source 1 · /, reply).waitFor();
  await checkMessageAuthor(reply);

  const beforeSummary = await summary();
  await input.fill("Keep this draft across tasks");
  await button(/^Clarify, /).click();
  await panel.getByRole("textbox", { name: "Speaker name" }).waitFor();
  assert.equal(await panel.getByRole("heading", { name: "Ask about this meeting", exact: true }).count(), 0);
  assert.equal(await questions.count(), 0);
  await panel.locator("header").getByText("Clarification", { exact: true }).waitFor();
  await checkMessageAuthor(panel.getByRole("region", { name: "Meeting clarification", exact: true }));
  await panel.locator('[data-chat-context="clarification"] .lucide-message-circle-question').waitFor();
  assert.equal(await input.inputValue(), "");
  assert.equal(await thread.getByText("Show the follow-up actions", { exact: true }).count(), 0);
  assert.equal(await button("New chat", panel).count(), 0);
  await input.fill("Clarification-only draft");
  await button("Refine summary").click();
  await panel.locator('[data-chat-context="refine-summary"] .lucide-file-pen-line').waitFor();
  assert.equal(await input.getAttribute("placeholder"), "How should I refine your summary?");
  assert.equal(await input.inputValue(), "");
  const refinements = panel.getByRole("region", { name: "Suggested refinements" });
  assert.equal(await button("New chat", panel).count(), 0);
  await button("Make it more concise", refinements).click();
  assert.equal(await refinements.count(), 1);
  assert.equal(await summary(), beforeSummary);
  await send.click();
  await stop.waitFor();
  assert.equal(await refinements.count(), 0);
  await button(/^Clarify, /).click();
  assert.equal(await input.inputValue(), "Clarification-only draft");
  assert.equal(await stop.count(), 0);
  await input.fill("Explain the pilot term");
  await send.click();
  await thread.getByRole("article", { name: "Qingzhou response" }).waitFor();
  assert.equal(await button("Review changes", panel).count(), 0);
  await button("Refine summary").click();
  await button("Review changes", panel).waitFor();
  await checkMessageAuthor(thread.getByRole("article", { name: "Qingzhou response" }).filter({ has: button("Review changes", page) }));
  assert.equal(await thread.getByText("Explain the pilot term", { exact: true }).count(), 0);
  assert.equal(await openInChats.count(), 0);
  const typed = (await records()).filter(item => item.context.meetingIds[0] === "meeting-1");
  assert.deepEqual(new Set(typed.map(item => item.meetingIntent)), new Set(["ask", "refine-summary", "clarification"]));
  assert.equal(await summary(), beforeSummary);

  await page.emulateMedia({ colorScheme: "dark" });
  await page.setViewportSize({ width: 390, height: 740 });
  await page.getByRole("dialog", { name: "AI Assistant", exact: true }).waitFor();
  const fits = await panel.evaluate(el => {
    const field = el.querySelector("textarea").getBoundingClientRect();
    const bounds = el.getBoundingClientRect();
    const list = el.querySelector('[aria-label="Assistant conversation"]');
    return field.bottom < bounds.bottom && list.scrollWidth <= list.clientWidth;
  });
  assert(fits);
  const bottomGap = await panel.getByRole("region", { name: "Assistant conversation" }).evaluate(region => {
    region.scrollTop = region.scrollHeight;
    const actions = region.querySelectorAll('[aria-label="Proposed summary"]');
    return region.getBoundingClientRect().bottom - actions[actions.length - 1].getBoundingClientRect().bottom;
  });
  assert(bottomGap >= 16);
  await button("Chat history", panel).click();
  await page.getByRole("group", { name: "Ask AI" }).getByRole("menuitem", { name: "Show the follow-up actions", exact:true }).click();
  assert.equal(await input.inputValue(), "Keep this draft across tasks");
  assert.equal(await button("Review changes", panel).count(), 0);
  await input.fill("");
  await openInChats.click();
  await page.waitForURL(base + "/chat/" + chatId);
  await page.getByRole("log").getByText("Show the follow-up actions", { exact: true }).waitFor();
  await page.getByRole("textbox", { name: "Message assistant" }).fill("What are the pilot decisions?");
  await button("Send message").click();
  await page.getByRole("log").getByText("What are the pilot decisions?", { exact: true }).waitFor();
  assert.equal((await records()).find(item => item.id === chatId).meetingIntent, "ask");

  await page.setViewportSize({ width: 1440, height: 780 });
  await page.goto(base + "/design-system#meeting-ai-assistant");
  const gallery = page.locator("#meeting-ai-assistant");
  await button("Default panel", gallery).click();
  const state = gallery.getByLabel("Chat state");
  await state.selectOption("multiline");
  assert.match(await input.inputValue(), /\n/);
  await gallery.getByLabel("Conversation type").selectOption("refine-summary");
  await panel.getByText("Rewrite the summary around launch criteria.", { exact: true }).waitFor();
  assert.equal(await input.inputValue(), "");
  assert.equal(await button("New chat", panel).count(), 0);
  await gallery.getByLabel("Conversation type").selectOption("ask");
  assert.match(await input.inputValue(), /\n/);
  await state.selectOption("disabled");
  assert(await send.isDisabled());
  await state.selectOption("generating");
  await stop.waitFor();
  await state.selectOption("failed");
  await gallery.getByRole("alert").waitFor();
  await state.selectOption("empty");
  await panel.getByRole("heading", { name: "Ask about this meeting", exact: true }).waitFor();
  assert.deepEqual(errors, []);
  console.log("PASS meeting chat suggestions, composer and IME, generation/stop/offline/retry, copy, intent isolation, responsive layout and Gallery");
} finally {
  await browser.close();
}
