import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const {chromium} = createRequire(import.meta.url)("playwright");
const base = process.env.QINGZHOU_BROWSER_TEST_URL ?? "http://localhost:3000";
const artifactDir = process.env.QINGZHOU_EVIDENCE_DIR;
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
const page = await browser.newPage({viewport:{width:1440,height:900},timezoneId:"Asia/Shanghai"});
const errors=[];
page.on("pageerror",e=>errors.push(e.message));
const store=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("qingzhou.workspace.v1")));
const data={scenarios:{},entries:{},widths:[],pageErrors:errors};
const record=async id=>(await store()).conversations.find(c=>c.id===id);
const button=(name,root=page)=>root.getByRole("button",{name,exact:true});
const panel=page.locator("[data-assistant-meeting]");
const global=page.locator("[data-chat-workspace]");
const send=(root)=>button("Send message",root).click();
const field=root=>root.locator("form textarea");
const expand=root=>root.getByRole("link",{name:"Open in AI Chats",exact:true});
async function snap(name) {
  if (artifactDir) {
    await page.evaluate(()=>document.fonts.ready);
    await page.screenshot({path:path.join(artifactDir,"Task03.5-"+name+".png"),animations:"disabled"});
  }
}
async function ask() {
  if (!await panel.isVisible()) await button("Ask AI").click();
  await panel.waitFor();
}
async function backToMeeting() {
  await page.goBack(); await page.waitForURL("**/meetings/meeting-1"); await ask();
}
async function rawVisit(p) {await page.goto(base+p); await page.waitForFunction(()=>!!localStorage.getItem("qingzhou.workspace.v1"));}
async function selection(root,m,apply=true) {
  await root.locator("[data-scope-trigger=meetingScope]").click();
  await button("Select meetings").click();
  const dlg=page.getByRole("dialog").last();
  const checked=dlg.getByRole("checkbox",{checked:true});
  while(await checked.count()) await checked.first().click();
  await dlg.getByRole("textbox").fill(m.title);
  await dlg.getByRole("checkbox").first().click();
  await button(apply?"Confirm":"Cancel",dlg).click();
}
async function waitMessages(id,n) {
  await page.waitForFunction(({id,n})=>JSON.parse(localStorage.getItem("qingzhou.workspace.v1")).conversations.find(c=>c.id===id)?.messages.length===n,{id,n});
}
try {
  await page.goto(base+"/meetings/meeting-1");
  await page.getByLabel("Password",{exact:true}).fill(process.env.QINGZHOU_BROWSER_TEST_PASSWORD);
  await button("Continue").click(); await ask();
  const before=await store(), A=before.meetings.find(m=>m.id==="meeting-1");
  const B=before.meetings.find(m=>m.status==="Failed"); assert(B);
  const count=before.conversations.length;
  const unsent="Proposal? 只是草稿\n  保留空格 ";
  await field(panel).fill(unsent);await expand(panel).click();await page.waitForURL("**/chat?new=*");
  assert.equal(await field(global).inputValue(),unsent);assert.equal((await store()).conversations.length,count);
  assert.match(await global.locator("[data-scope-trigger=meetingScope]").innerText(),new RegExp(A.title));
  await snap("03-unsent-handoff");data.scenarios.A03={created:0,scope:A.id,multilineDraft:true};
  await backToMeeting();await field(panel).fill("What were the key decisions?");await send(panel);
  await button("Stop response",panel).waitFor();
  assert(await button("Open in AI Chats",panel).isDisabled());
  const thread=(await store()).conversations[0],id=thread.id;
  await waitMessages(id,2);const original=await record(id);
  assert.equal(original.messages[0].scopeSnapshot.effectiveMeetingIds[0],A.id);
  assert.equal((await store()).conversations.length,count+1);await snap("01-meeting-ask");
  data.scenarios.A01={id,source:A.id,messages:original.messages.map(m=>m.id)};
  const draft="global handoff  中文\n第二行 ";
  await field(panel).fill(draft);await expand(panel).click();await page.waitForURL(base+"/chat/"+id);
  assert.equal(await field(global).inputValue(),draft);assert.deepEqual((await record(id)).messages,original.messages);
  await snap("02-same-global");data.scenarios.A02={sameId:id,messagesAndSourcesUnchanged:true};
  await field(global).fill("Keep the meeting context");await send(global);await waitMessages(id,4);
  const aOnly=await record(id);assert.deepEqual(aOnly.messages[2].scopeSnapshot.effectiveMeetingIds,[A.id]);data.scenarios.A04={messages:4};
  await selection(global,B,false);assert.deepEqual((await record(id)).context.meetingIds,[A.id]);
  await selection(global,B);assert.deepEqual((await record(id)).context.meetingIds,[B.id]);
  await field(global).fill(draft);await backToMeeting();
  assert.equal(await field(panel).inputValue(),draft);assert.deepEqual((await record(id)).messages,aOnly.messages);
  await expand(panel).click();await page.waitForURL(base+"/chat/"+id);
  data.scenarios.A05={cancelledAndConfirmedWithoutSend:true,stillEditableInMeeting:true};
  await field(global).fill("Can you summarize this recording?");await send(global);await waitMessages(id,6);
  const cross=await record(id);
  assert.deepEqual(cross.messages.slice(0,4),aOnly.messages);
  assert.deepEqual(cross.messages[4].scopeSnapshot.effectiveMeetingIds,[B.id]);assert.deepEqual(cross.messages[5].referencedMeetingIds,[]);
  await snap("04-expanded-scope");data.scenarios.A06={id,effective:[B.id],sourceIds:[],singleOtherMeeting:true};
  await backToMeeting();assert.equal(await field(panel).count(),0);await button("Chat history",panel).click();
  const crossRow=page.getByRole("menuitem").filter({hasText:original.title});assert.match(await crossRow.innerText(),/Cross-meeting chat/);
  await snap("05-cross-history");await crossRow.click();await page.waitForURL(base+"/chat/"+id);data.scenarios.A07={target:id,meetingEditor:false};
  await selection(global,A);await backToMeeting();assert.equal(await field(panel).count(),0);data.scenarios.A08={finalDefault:[A.id],stillCross:true};
  data.entries.meeting={id,origin:cross.origin,originalMessages:original.messages.map(m=>m.id),sent:cross.messages.filter(m=>m.role==="user").map(m=>({id:m.id,scope:m.scopeSnapshot})),references:cross.messages.filter(m=>m.role==="assistant").map(m=>m.referencedMeetingIds)};
  const collection=before.collections.find(c=>before.memberships.some(x=>x.collectionId===c.id&&x.meetingId===A.id));
  await rawVisit("/collections/"+collection.id);await page.locator("[data-meetings-assistant-trigger]").click();
  const fp=page.getByRole("dialog",{name:"AI Assistant",exact:true});
  assert.match(await fp.locator("[data-scope-trigger=meetingScope]").innerText(),new RegExp(collection.name));
  await fp.locator("[data-scope-trigger=timeRange]").click();await button("Last 30 days").click();
  await fp.locator("[data-scope-trigger=meetingScope]").click();await button("Select collections").click();await snap("06-list-scope");await page.keyboard.press("Escape");
  await field(fp).fill("List evidence");await send(fp);const list=(await store()).conversations[0];assert.equal(list.origin.entry,"list");
  assert.deepEqual(list.context.collectionIds,[collection.id]);assert.equal(list.context.timeRange.type,"last30");
  await field(fp).fill("list draft\n 草稿 ");await expand(fp).click();await page.waitForURL(base+"/chat/"+list.id);
  assert.equal(await field(global).inputValue(),"list draft\n 草稿 ");assert.deepEqual((await record(list.id)).messages,list.messages);
  data.scenarios.A09={id:list.id,collection:collection.id,range:"last30",sameMessages:true};data.entries.list={id:list.id,origin:list.origin,scope:list.messages[0].scopeSnapshot};
  await button("New Chat",global).click();await page.waitForURL("**/chat?new=*");await field(global).fill("Global independent question");await send(global);await page.waitForURL("**/chat/*");const g=(await store()).conversations[0];assert.equal(g.origin.entry,"global");
  const aside=global.locator("aside");for(const conv of [g,list,cross]) assert.equal(await aside.locator('a[href="/chat/'+conv.id+'"]').count(),1);
  await snap("07-unified-history");data.scenarios.A10={distinct:[g.id,list.id,cross.id]};data.entries.global={id:g.id,origin:g.origin,scope:g.messages[0].scopeSnapshot};
  assert.deepEqual((await store()).meetings,before.meetings);
  assert.equal(errors.length,0);
  console.log("PASS A01–A10",JSON.stringify({id,b:B.id,list:list.id,global:g.id}));
} finally {
  if(artifactDir) fs.writeFileSync(path.join(artifactDir,"integration.json"),JSON.stringify(data,null,2));
  await browser.close();
}
