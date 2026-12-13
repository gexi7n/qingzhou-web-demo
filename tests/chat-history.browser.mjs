import assert from "node:assert/strict";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)("playwright");
const base = process.env.QINGZHOU_BROWSER_TEST_URL ?? "http://127.0.0.1:3000";
const password = process.env.QINGZHOU_BROWSER_TEST_PASSWORD;
assert(password, "Set QINGZHOU_BROWSER_TEST_PASSWORD.");
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, timezoneId: "Asia/Shanghai" });
  await page.clock.setFixedTime(new Date("2026-12-09T16:30:00Z"));
  await page.goto(base + "/chat?new=1");
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  const history = page.locator("[data-chat-workspace] aside");
  await history.locator("a").first().waitFor();
  await page.waitForFunction(() => Boolean(localStorage.getItem("qingzhou.workspace.v1")));
  // This browser owns its temporary profile. Exercise old timestamps and large lists.
  await page.evaluate(() => {
    const key = "qingzhou.workspace.v1";
    const workspace = JSON.parse(localStorage.getItem(key));
    const seed = workspace.conversations[0];
    for (let days = 0; days < 80; days++) {
      const time = new Date();
      time.setDate(time.getDate() - days);
      const record = { ...seed, id: "history-" + days, title: "历史 QA " + days, createdAt: time.toISOString() };
      delete record.updatedAt;
      workspace.conversations.push(record);
    }
    localStorage.setItem(key, JSON.stringify(workspace));
  });
  await page.reload();
  const search = history.getByRole("textbox");
  await search.fill("历史 QA");
  const groups = await history.locator("section").evaluateAll(sections => sections.map(section => ({
    title: section.querySelector("h3").textContent,
    rows: [...section.querySelectorAll("a")].map(link => link.textContent),
  })));
  assert.deepEqual(groups.map(group => [group.title, group.rows.length]), [
    ["Today", 1], ["Yesterday", 1], ["Previous 7 days", 6], ["Previous 30 days", 23], ["Older", 49],
  ]);
  assert.deepEqual(groups.flatMap(group => group.rows), Array.from({ length: 80 }, (_, i) => "历史 QA " + i));
  const firstY = await search.evaluate(input => input.getBoundingClientRect().y);
  await history.getByRole("link", { name: "历史 QA 79", exact: true }).scrollIntoViewIfNeeded();
  assert.equal(await search.evaluate(input => input.getBoundingClientRect().y), firstY);
  await search.fill("历史 QA 79");
  assert.equal(await history.locator("a").count(), 1);
  await search.fill("unmatched local title");
  await history.getByText("No conversations found.", { exact: true }).waitFor();
  await search.fill("");
  assert.ok(await history.locator("a").count() >= 80);
  // Hold the target route to exercise the interval between selection and commit.
  const target = "/chat/qa-pending-navigation";
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  await page.route("**/chat/qa-pending-navigation*", async route => {
    await gate;
    await route.continue();
  });
  const count = await page.evaluate(() => {
    const key = "qingzhou.workspace.v1";
    const data = JSON.parse(localStorage.getItem(key));
    data.conversations.unshift({ ...data.conversations[0], id: "qa-pending-navigation", title: "Pending route test", messages: [] });
    localStorage.setItem(key, JSON.stringify(data));
    window.dispatchEvent(new StorageEvent("storage", {key}));
    return data.conversations.length;
  });
  const draft = page.locator("[data-chat-workspace] textarea");
  await draft.fill("keep this unsent new-chat draft");
  await history.getByRole("link", {name: "Pending route test"}).click();
  try {
    await page.locator("[inert][aria-busy=true] textarea").waitFor({state: "attached"});
    await page.keyboard.press("Enter");
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem("qingzhou.workspace.v1")).conversations.length), count);
  } finally { release(); }
  await page.waitForURL(base + target);
  await draft.fill("send to selected history only");
  await draft.press("Enter");
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("qingzhou.workspace.v1")).conversations.find(c=>c.id==="qa-pending-navigation").messages.length===2);
  const rows = await page.evaluate(() => JSON.parse(localStorage.getItem("qingzhou.workspace.v1")).conversations);
  assert.equal(rows.length, count);
  assert.equal(rows.find(c=>c.id==="qa-pending-navigation").messages[0].content, "send to selected history only");
  await page.goBack();
  await draft.waitFor();
  assert.equal(await draft.inputValue(), "keep this unsent new-chat draft");

} finally {
  await browser.close();
}
