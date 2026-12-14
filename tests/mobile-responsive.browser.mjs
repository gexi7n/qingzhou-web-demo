import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { join } from "node:path";

const { chromium } = createRequire(import.meta.url)("playwright");
const base = process.env.QINGZHOU_BROWSER_TEST_URL ?? "http://127.0.0.1:3000";
const password = process.env.QINGZHOU_BROWSER_TEST_PASSWORD;
assert(password, "Set QINGZHOU_BROWSER_TEST_PASSWORD.");
const browser = await chromium.launch();
try {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: "reduce" });
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  const button = (name, scope = page) => scope.getByRole("button", { name, exact: typeof name === "string" });
  const sheet = page.getByRole("dialog", { name: "Filters", exact: true });
  const group = name => sheet.locator("summary").filter({ hasText: name });
  const rowLinks = page.locator("article h3 a");
  async function reachAllRows(expectedCount) {
    while (await rowLinks.count() < expectedCount) {
      const previous = await rowLinks.count();
      await rowLinks.last().scrollIntoViewIfNeeded();
      await page.waitForFunction(count => document.querySelectorAll("article h3 a").length > count, previous);
    }
  }
  const snapshot = () => page.evaluate(() => JSON.parse(localStorage.getItem("qingzhou.workspace.v1")));
  const capture = async name => {
    const directory = process.env.QINGZHOU_QA_SCREENSHOTS;
    if (directory) await page.screenshot({ path: join(directory, name + ".png"), animations: "disabled" });
  };
  await page.goto(base);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await button("Continue").click();
  await rowLinks.first().waitFor();
  const original = await snapshot();
  const first = original.meetings.find(meeting => meeting.id === "meeting-1");
  const member = original.people.find(person => person.id === first.participants[0]);
  const folders = original.collections.filter(folder => original.memberships.some(
    link => link.meetingId === first.id && link.collectionId === folder.id));
  assert(folders.length >= 2);
  const title = "Mobile design review · handoff, playback accessibility and release planning";
  await page.evaluate(({ title, folderIds, firstId }) => {
    const key = "qingzhou.workspace.v1";
    const data = JSON.parse(localStorage.getItem(key));
    const copy = structuredClone(data.meetings.find(item => item.id === firstId));
    copy.id = "mobile-review-fixture";
    copy.title = title;
    data.meetings.unshift(copy);
    for (const collectionId of folderIds) data.memberships.push({ collectionId, meetingId: copy.id, addedAt: copy.start });
    localStorage.setItem(key, JSON.stringify(data));
  }, { title, folderIds: folders.map(f => f.id), firstId: first.id });
  await page.reload();
  await page.getByRole("link", { name: title, exact: true }).waitFor();
  const baseline = await snapshot();
  const expected = baseline.meetings.filter(meeting => meeting.participants.includes(member.id)
    && meeting.status === first.status && baseline.memberships.some(link => link.meetingId === meeting.id
      && folders.some(folder => folder.id === link.collectionId))).map(meeting => meeting.id).sort();
  const assertNoOverflow = async () => assert(await page.evaluate(() =>
    document.documentElement.scrollWidth <= innerWidth && document.querySelector("main").scrollWidth <= innerWidth));
  for (const width of [320, 375, 390, 430]) {
    await page.setViewportSize({ width, height: 844 });
    await page.emulateMedia({ colorScheme: width === 375 || width === 430 ? "dark" : "light" });
    await assertNoOverflow();
    const trigger = button("Filters");
    const search = page.getByRole("textbox", { name: "Search meetings" });
    const s = await search.boundingBox(), f = await trigger.boundingBox(), sort = await button(/^Sort by date:/).boundingBox();
    assert(s.width >= width - 34 && s.y + s.height <= f.y && f.x < sort.x && Math.abs(f.y - sort.y) < 2);
    await trigger.tap();
    await sheet.waitFor();
    await sheet.getByRole("checkbox", { name: folders[0].name, exact: true }).check();
    await button("Close", sheet).tap();
    await sheet.waitFor({ state: "hidden" });
    await reachAllRows(baseline.meetings.length);
    assert.equal(await rowLinks.count(), baseline.meetings.length);
    await page.locator("main").evaluate(main => { main.scrollTop = 0; });
    await trigger.tap();
    assert.equal(await sheet.getByRole("checkbox", { name: folders[0].name, exact: true }).isChecked(), false);
    for (const folder of folders) await sheet.getByRole("checkbox", { name: folder.name, exact: true }).check();
    await group("Participants").click();
    await sheet.getByRole("radio", { name: member.name, exact: true }).check();
    await group("Participants").click();
    await group("Status").click();
    await sheet.getByRole("radio", { name: first.status, exact: true }).check();
    if (width === 390) await capture("12-meetings-filter-sheet");
    await button("Apply filters", sheet).tap();
    await sheet.waitFor({ state: "hidden" });
    await button("Filters 3").waitFor();
    await reachAllRows(expected.length);
    assert.deepEqual((await rowLinks.evaluateAll(links => links.map(link => link.pathname.split("/").pop()))).sort(), expected);
    const chips = page.getByRole("group", { name: "Active filters" });
    await assertNoOverflow();
    if (width === 390) await capture("13-meetings-filtered");
    await button("Filters 3").tap();
    for (const folder of folders) assert(await sheet.getByRole("checkbox", { name: folder.name, exact: true }).isChecked());
    await button("Reset", sheet).tap();
    await page.keyboard.press("Escape");
    await sheet.waitFor({ state: "hidden" });
    await button("Filters 3").waitFor();
    await button("Remove " + folders[0].name, chips).tap();
    await button("Filters 3").waitFor();
    await button("Clear all", chips).tap();
    await trigger.waitFor();
    await button(/^Sort by date:/).tap();
    await page.getByRole("menuitemradio", { name: "Oldest first", exact: true }).click();
    assert.equal((await rowLinks.first().getAttribute("href")).split("/").pop(),
      [...baseline.meetings].sort((a, b) => a.start.localeCompare(b.start))[0].id);
    await button(/^Sort by date:/).tap();
    await page.getByRole("menuitemradio", { name: "Newest first", exact: true }).click();
    await search.fill("Mobile design review");
    assert.equal(await rowLinks.count(), 1);
    await button("Clear search").tap();
    await reachAllRows(baseline.meetings.length);
    const last = page.locator("article").last();
    await last.scrollIntoViewIfNeeded();
    const row = await last.boundingBox(), ask = await button("Ask AI").boundingBox();
    assert(row.y + row.height <= ask.y);
    await button("Ask AI").tap();
    const assistant = page.getByRole("dialog", { name: "AI Assistant" });
    await assistant.getByRole("heading", { name: "AI Assistant" }).and(page.locator(":focus")).waitFor();
    await page.keyboard.press("Escape");
    await assistant.waitFor({ state: "hidden" });
    await button("Ask AI").and(page.locator(":focus")).waitFor();
    await page.locator("main").evaluate(main => { main.scrollTop = 0; });
    console.log("PASS Meetings layout, staged filters, sort, chips and last row at", width);
  }
  assert.deepEqual(await snapshot(), baseline);
  assert.deepEqual(baseline.meetings.filter(row => row.id !== "mobile-review-fixture"), original.meetings);

  await page.getByRole("link", { name: title, exact: true }).click();
  const tabs = page.getByRole("tablist", { name: "Meeting workspace" });
  for (const width of [320, 375, 390, 430]) {
    await page.setViewportSize({ width, height: 844 });
    await tabs.getByRole("tab", { name: "Summary", exact: true }).click();
    await page.locator("[data-summary-citation] button").first().click();
    const toolbar = page.getByRole("group", { name: "Transcript toolbar" });
    const player = page.getByRole("region", { name: "Demo playback simulation" });
    const play = button("Play simulation", player);
    const playBox = await play.boundingBox(), region = await player.boundingBox();
    assert.equal(playBox.width, 44);
    assert.equal(playBox.height, 44);
    assert(Math.abs(playBox.x + 22 - region.x - region.width / 2) < 1);
    const search = await toolbar.getByRole("searchbox").boundingBox(), speaker = await button("Filter by speaker", toolbar).boundingBox();
    const edit = await button("Edit transcript", toolbar).boundingBox();
    assert(Math.abs(search.width - region.width) <= 1 && search.y + search.height <= speaker.y && edit.y === speaker.y);
    await assertNoOverflow();
    await button("Back to summary", toolbar).click();
  }
  assert.deepEqual(await snapshot(), baseline);
  console.log("PASS responsive Transcript player, search, speaker, edit and source return");

  await page.goto(base + "/chat?new=1");
  const input = page.getByRole("textbox", { name: "Message assistant" });
  const sendMessage = button("Send message");
  await input.waitFor();
  for (const [width, height] of [[320, 640], [390, 500], [420, 844]]) {
    await page.setViewportSize({ width, height });
    const rect = await sendMessage.boundingBox();
    assert(rect && rect.y >= 0 && rect.y + rect.height <= height);
    assert.equal(await page.locator("main").evaluate(main => main.scrollTop), 0);
  }
  await input.fill("Candidate confirmation");
  await input.dispatchEvent("compositionstart", { data: "候选" });
  await input.press("Enter");
  await sendMessage.click();
  assert.deepEqual(await snapshot(), baseline);
  await input.dispatchEvent("compositionend", { data: "候选" });
  await sendMessage.click();
  await page.waitForURL(url => url.pathname.startsWith("/chat/"));
  await page.getByText("Candidate confirmation", { exact: true }).last().waitFor();
  console.log("PASS global mobile composer first viewport and explicit send after composition");
} finally {
  await browser.close();
}
