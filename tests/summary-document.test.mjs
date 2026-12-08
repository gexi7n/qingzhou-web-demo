import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { getSchema } from "@tiptap/core";
import { history, redo, undo } from "@tiptap/pm/history";
import { EditorState, NodeSelection } from "@tiptap/pm/state";
import ts from "typescript";

function loadTypeScript(relativePath) {
  const source = fs.readFileSync(new URL(relativePath, import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 },
  });
  const resolved = outputText.replace(/from "(@tiptap\/[^"]+)"/g, (_, name) =>
    "from " + JSON.stringify(import.meta.resolve(name)),
  );
  return import("data:text/javascript;base64," + Buffer.from(resolved).toString("base64"));
}

const { prepareDocument, serializeDocument, documentExtensions, ProtectedReference } = await loadTypeScript(
  "../src/components/shared/document-editor/markdown.ts",
);
const { designSummary } = await loadTypeScript("../src/data/design-review.ts");
const schema = getSchema(documentExtensions);

test("editing Golden Demo Markdown preserves all original transcript and action references", () => {
  const original = schema.nodeFromJSON(prepareDocument(designSummary));
  const before = EditorState.create({ doc: original });
  const edited = before.tr.insertText("Updated ", 1).doc;
  const saved = serializeDocument(edited);
  assert.ok(saved?.startsWith("## Updated Meeting objective"));
  const references = (markdown) => markdown.match(/\[[^\]]+\]\(#(?:transcript|action)-[^)]+\)/g);
  assert.deepEqual(references(saved), references(designSummary));
  assert.equal(references(saved).length, 13);
  assert.ok(schema.nodeFromJSON(prepareDocument(saved)).eq(edited));
});

test("a citation can be removed or duplicated without changing its source mapping", () => {
  const citation = "[Review discussion](#transcript-line-29)";
  const doc = schema.nodeFromJSON(prepareDocument(`- **Decision.** ${citation}`));
  const state = EditorState.create({ doc });
  let position;
  let reference;
  doc.descendants((node, pos) => {
    if (node.type.name === "documentReference") {
      position = pos;
      reference = node;
    }
  });
  assert.ok(reference);
  const duplicated = state.tr.insert(position, reference).doc;
  const saved = serializeDocument(duplicated);
  assert.equal(saved, `- **Decision.** ${citation}${citation}`);
  assert.ok(schema.nodeFromJSON(prepareDocument(saved)).eq(duplicated));

  const plugins = [...ProtectedReference.config.addProseMirrorPlugins(), history()];
  for (const key of ["Backspace", "Delete"]) {
    const view = { state: EditorState.create({ doc, selection: NodeSelection.create(doc, position), plugins }) };
    view.dispatch = (tr) => { view.state = view.state.apply(tr); };
    assert.equal(plugins[0].props.handleKeyDown(view, { key }), true);
    assert.equal(serializeDocument(view.state.doc), "- **Decision.**");
    assert.equal(undo(view.state, view.dispatch), true);
    assert.ok(view.state.doc.eq(doc));
    assert.equal(redo(view.state, view.dispatch), true);
    assert.equal(serializeDocument(view.state.doc), "- **Decision.**");
  }
});

test("sentence punctuation belongs to the prose before a run of citations", () => {
  const source = "[Source](#transcript-line-1)";
  const second = "[Another](#transcript-line-2)";
  for (const [input, expected] of [
    [`The review ended ${source}.`, `The review ended. ${source}`],
    [`The review ended. ${source}.`, `The review ended. ${source}`],
    [`讨论已结束${source}。`, `讨论已结束。 ${source}`],
    [`确认了吗 ${source}？下一步另行通知。`, `确认了吗？ ${source}下一步另行通知。`],
    [`Ready ${source} ${second}?`, `Ready? ${source} ${second}`],
    [`Great ${source}! Next step.`, `Great! ${source} Next step.`],
    [`Please see ${source} before leaving.`, `Please see ${source} before leaving.`],
    [`Keep ${source}, please.`, `Keep ${source}, please.`],
  ]) {
    const doc = schema.nodeFromJSON(prepareDocument(input));
    assert.equal(serializeDocument(doc), expected);
    assert.ok(schema.nodeFromJSON(prepareDocument(expected)).eq(doc));
  }
});

test("the Markdown adapter retains headings, nested lists, formatting, and external links", () => {
  const markdown = "# Header\n\n## Section\n\n### Detail\n\n**Bold** *italic* ~~strike~~ [link](https://example.com).\n\n- Top\n  - Nested\n\n7. First\n8. Second";
  const parsed = prepareDocument(markdown);
  assert.deepEqual(parsed.content.slice(0, 3).map((heading) => heading.attrs.level), [1, 2, 3]);
  assert.equal(parsed.content.at(-1).attrs.start, 7);
  assert.equal(parsed.content.at(-2).content[0].content[1].type, "bulletList");
  const doc = schema.nodeFromJSON(parsed);
  assert.ok(schema.nodeFromJSON(prepareDocument(serializeDocument(doc))).eq(doc));
});

test("unsupported or ambiguous Markdown has no editable conversion", () => {
  for (const markdown of [
    "Read first.\n\n| A | B |\n|---|---|\n| 1 | 2 |",
    "Read <span data-key='1'>HTML</span>",
    "![Known image](https://example.com/chart.png)",
    "- [x] Check the work",
    "[Evidence][meeting]\n\n[meeting]: #transcript-line-1",
  ]) {
    assert.equal(prepareDocument(markdown), null);
  }
});
