import assert from "node:assert/strict";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)("playwright");
const password = process.env.QINGZHOU_BROWSER_TEST_PASSWORD;
assert(password, "Set QINGZHOU_BROWSER_TEST_PASSWORD.");
const base = process.env.QINGZHOU_BROWSER_TEST_URL ?? "http://127.0.0.1:3000";
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, timezoneId: "UTC" });
  await page.clock.setFixedTime(new Date("2026-12-10T12:00:00Z"));
  await page.goto(base + "/chat?new=1");
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  const workspace = page.locator("[data-chat-workspace]");
  const input = workspace.locator("textarea");
  const store = () => page.evaluate(() => JSON.parse(localStorage.getItem("qingzhou.workspace.v1")));
  await page.waitForFunction(() => !!localStorage.getItem("qingzhou.workspace.v1"));
  const initial = await store();
  await page.getByRole("button", { name: "Account menu" }).click();
  await page.getByRole("menuitem", { name: "Language", exact: true }).hover();
  await page.getByRole("menuitemradio", { name: "简体中文" }).click();
  const meetings = initial.meetings.toSorted((a, b) => Date.parse(b.start) - Date.parse(a.start));
  const all = meetings.slice(0, 3).map(m => m.id);
  const cases = [
    ["最近的会议有哪些关键决策？", all],
    ["还有哪些未完成的待办事项？", meetings.filter(m => m.detail?.actions.some(item => item.meetingId === m.id && !item.completed && item.title.trim())).map(m => m.id)],
    ["总结本周的会议。", meetings.filter(m => new Date(m.start) >= new Date("2026-12-07T00:00:00Z") && new Date(m.start) < new Date("2026-12-14T00:00:00Z")).map(m => m.id)],
    ["还有哪些未完成的待办事项？", all],
  ];
  for (const [index, [question, expected]] of cases.entries()) {
    if (index) await workspace.getByRole("button", { name: "新建对话", exact: true }).click();
    await workspace.getByRole("button", { name: question, exact: true }).click();
    assert.equal(await input.inputValue(), question);
    assert.equal(await input.evaluate(el => document.activeElement === el), true);
    assert.equal((await store()).conversations.length, initial.conversations.length + index);
    if (index === 3) {
      // Edited wording has no approved exact match and follows free input.
      await input.press("End");
      await input.press("x");
    }
    await input.press("Enter");
    await page.waitForFunction(n => JSON.parse(localStorage.getItem("qingzhou.workspace.v1")).conversations.length === n,
      initial.conversations.length + index + 1);
    const conversation = (await store()).conversations[0];
    await page.waitForURL(base + "/chat/" + conversation.id);
    assert.equal(conversation.messages[0].content, index === 3 ? question+"x" : question);
    assert.deepEqual(conversation.messages[1].referencedMeetingIds, expected);
  }
  assert.deepEqual((await store()).meetings, initial.meetings);
} finally {
  await browser.close();
}
