import assert from "node:assert/strict";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)("playwright");
const base = process.env.QINGZHOU_BROWSER_TEST_URL ?? "http://127.0.0.1:3000";
const password = process.env.QINGZHOU_BROWSER_TEST_PASSWORD;
assert(password, "Set QINGZHOU_BROWSER_TEST_PASSWORD.");
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
try {
  const page = await browser.newPage({ viewport: { width: 320, height: 640 } });
  await page.goto(base + "/chat");
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.waitForFunction(() => !!localStorage.getItem("qingzhou.workspace.v1"));
  const code = "longvariable".repeat(40);
  const content = [
    "# Review", "Here is **bold** and *italic* with `inline`.",
    "> A quote", "1. First\n2. Second", "- Parent\n  - Child",
    "[Read more](https://example.com)", "https://example.com/" + code,
    "| First | Second | Third |\n| --- | --- | --- |\n| One | Two | Three |",
    "```text\n" + code + "\n```",
  ].join("\n\n");
  // Inject historical data only in the temporary browser's own profile.
  await page.evaluate(({content, code}) => {
    const key = "qingzhou.workspace.v1";
    const data = JSON.parse(localStorage.getItem(key));
    const seed = data.conversations[0];
    const context = seed.context;
    const common = {createdAt:seed.createdAt, contextSnapshot:context, referencedMeetingIds:[]};
    const messages = [
      {...common,id:"qa-short",role:"user",content:"Hi"},
      {...common,id:"qa-long",role:"user",content:"中文\n" + code},
      {...common,id:"qa-old",role:"assistant",content,referencedMeetingIds:["meeting-1","meeting-1","absent-meeting"],referencedSegments:[{meetingId:"meeting-1",segmentId:"qz-cn-review-v1-s-3"}]},
      {...common,id:"qa-repeat",role:"assistant",content:"Observation.\n\nSecond observation.",claimSources:[0,1].map(block=>({block,sources:[{meetingId:"meeting-1"}]}))},
      {...common,id:"qa-inert",role:"assistant",content:"<b>Markup</b> [Unsupported](custom:example)"},
    ];
    data.conversations.push({...seed,id:"qa-global-response",title:"QA",messages});
    localStorage.setItem(key, JSON.stringify(data));
  }, {content,code});
  await page.goto(base + "/chat/qa-global-response");
  const log = page.getByRole("log");
  const old = page.locator('[data-answer="qa-old"]');
  await old.waitFor();
  for (const tag of ["h3","strong","em","ol","ul ul","blockquote","a","table","code","pre"]) {
    assert.ok(await old.locator("[data-answer-body] " + tag).count(), "Missing " + tag);
  }
  assert.equal(await old.locator("[data-answer-body] button").count(), 0);
  assert.equal(await page.locator('[data-answer="qa-inert"] a, [data-answer="qa-inert"] b').count(),0);
  const repeat = page.locator('[data-answer="qa-repeat"] [data-answer-body] button');
  assert.deepEqual(await repeat.allTextContents(),["1","1"]);
  const sizes = await log.getByRole("group").evaluateAll(nodes => nodes.slice(0,2).map(n=>n.clientWidth));
  assert.ok(sizes[0]<sizes[1] && sizes[1]<=320*.85);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),320);
  for (const selector of ["pre",'[role="region"]']) {
    assert.ok(await old.locator(selector).evaluate(n=>{n.scrollLeft=n.scrollWidth;return n.scrollLeft>0;}));
  }
  await old.getByRole("button",{name:/Sources · 2 meetings/}).click();
  await old.locator("li").filter({hasText:"Source unavailable"}).getByRole("button",{name:"Open meeting"}).click();
  const preview = page.locator('[data-slot="popover-content"][data-state=open]');
  assert.equal(await preview.getByRole("link").count(),0);
  await page.keyboard.press("Escape");
  await old.locator("ul").last().getByRole("button",{name:"Source 1",exact:true}).click();
  await preview.getByText("Source unavailable").first().waitFor();
  assert.equal(await preview.getByRole("link").count(),0);
  await page.goto(base + "/meetings/meeting-1?tab=transcript&source=qz-cn-review-v1-s-3&chatVisit=unmatched");
  assert.equal(await page.getByRole("link",{name:"Return to AI Chats"}).count(),0);
} finally { await browser.close(); }
