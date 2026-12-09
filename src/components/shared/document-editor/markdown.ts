import { getSchema, Node, type JSONContent, type MarkdownToken } from "@tiptap/core";
import { Markdown, MarkdownManager } from "@tiptap/markdown";
import { closeHistory } from "@tiptap/pm/history";
import { NodeSelection, Plugin } from "@tiptap/pm/state";
import type { Node as DocumentNode } from "@tiptap/pm/model";
import StarterKit from "@tiptap/starter-kit";

export const internalReference = /^#(transcript|action)-([^\s]+)$/;

export type DocumentReference = { href: string; label: string; markdown: string };

export function isTranscriptReference(href: string) {
  return internalReference.exec(href)?.[1] === "transcript";
}

function isCitation(node: JSONContent) {
  return node.type === "documentReference" && isTranscriptReference(node.attrs?.href);
}

const sentencePunctuationAtStart = /^(?:([.!?]+)(?=\s|$)|([。！？]+))/u;

function normalizeCitationPlacement(children: JSONContent[]) {
  const result: JSONContent[] = [];
  for (const child of children) {
    const closing = child.type === "text" && sentencePunctuationAtStart.exec(child.text ?? "");
    if (!closing || !result.length || !isCitation(result[result.length - 1])) {
      result.push(child);
      continue;
    }

    // Find the prose before a run of citations, including its separator spaces.
    let before = result.length - 1;
    while (before >= 0 && (isCitation(result[before]) || /^[ \t]+$/.test(result[before].text ?? ""))) before--;
    const prose = result[before];
    const sentence = prose?.type === "text" && prose.text?.trimEnd();
    const punctuation = closing[0];
    const existingPunctuation = sentence && /[.!?。！？]+$/u.exec(sentence)?.[0];
    if (!sentence || (existingPunctuation && existingPunctuation !== punctuation)) {
      result.push(child);
      continue;
    }

    // Keep the punctuation's original marks and leave the citation data intact.
    const space = (prose.text ?? "").slice(sentence.length);
    const needsSpace = !space && isCitation(result[before + 1]);
    const boundary = existingPunctuation ? [] : [{ ...child, text: punctuation }];
    if (space || needsSpace) boundary.push({ type: "text", text: space || " " });
    result.splice(before, 1, { ...prose, text: sentence }, ...boundary);
    const rest = child.text?.slice(punctuation.length);
    if (rest) result.push({ ...child, text: rest });
  }
  return result;
}

function actionReferences(doc: DocumentNode) {
  const references: unknown[] = [];
  doc.descendants((node) => {
    if (node.type.name === "documentReference" && !isTranscriptReference(node.attrs.href)) {
      references.push(node.attrs);
    }
  });
  return JSON.stringify(references);
}

export const ProtectedReference = Node.create({
  name: "documentReference",
  priority: 1100,
  inline: true,
  group: "inline",
  atom: true,
  selectable: true,
  marks: "",
  addAttributes() {
    return {
      href: { default: "", rendered: false },
      label: { default: "", rendered: false },
      markdown: { default: "", rendered: false },
    };
  },
  renderHTML({ node }) {
    return ["span", { contenteditable: "false", "data-document-reference": "" }, node.attrs.label];
  },
  renderText({ node }) {
    return node.attrs.label;
  },
  markdownTokenName: "link",
  parseMarkdown(token, helpers) {
    const content = helpers.parseInline(token.tokens ?? []);
    if (!internalReference.test(token.href ?? "")) {
      return helpers.applyMark("link", content, { href: token.href, title: token.title || null });
    }
    return {
      type: "documentReference",
      attrs: {
        href: token.href,
        label: content.map((part) => part.text).join(""),
        markdown: token.raw,
      },
    };
  },
  renderMarkdown(node) {
    return node.attrs?.markdown ?? "";
  },
  addProseMirrorPlugins() {
    return [
      new Plugin({
        props: {
          handleKeyDown(view, event) {
            if (view.composing || event.isComposing || event.keyCode === 229 || event.shiftKey ||
              event.altKey || event.ctrlKey || event.metaKey ||
              (event.key !== "Backspace" && event.key !== "Delete")) return false;
            const { selection, tr } = view.state;
            const { $from, from, to } = selection;
            const backward = event.key === "Backspace";
            const citation = selection instanceof NodeSelection ? selection.node
              : selection.empty ? (backward ? $from.nodeBefore : $from.nodeAfter) : null;
            if (citation?.type.name !== "documentReference" || !isTranscriptReference(citation.attrs.href)) return false;

            const start = selection.empty && backward ? from - citation.nodeSize : from;
            const end = selection.empty && !backward ? to + citation.nodeSize : to;
            const startPosition = tr.doc.resolve(start);
            const previous = startPosition.nodeBefore;
            const next = tr.doc.resolve(end).nodeAfter;
            // Trim just the one separator before the citation when the text
            // after it already provides a boundary (or the block ends).
            const beforeSpace = startPosition.parentOffset > 1 && previous?.text?.endsWith(" ")
              ? tr.doc.resolve(start - 1).nodeBefore : null;
            const trimSeparator = beforeSpace && !/\s$/u.test(beforeSpace.text ?? "") &&
              (!next || next.type.name === "hardBreak" || /^[ \t.!?。！？,，;；:：]/u.test(next.text ?? ""));
            const trimLeadingSeparator = !previous && /^ \S/u.test(next?.text ?? "");
            view.dispatch(closeHistory(tr.delete(start - (trimSeparator ? 1 : 0), end + Number(trimLeadingSeparator))).scrollIntoView());
            return true;
          },
        },
        // Action links retain their existing protection. Transcript references
        // participate in ordinary deletion, clipboard operations, and history.
        filterTransaction: (transaction, state) =>
          !transaction.docChanged ||
          actionReferences(transaction.doc) === actionReferences(state.doc),
        appendTransaction(transactions, _old, state) {
          if (!transactions.some((transaction) => transaction.docChanged)) return null;
          const tr = state.tr;
          state.doc.descendants((node, pos) => {
            if (node.type.name === "documentReference" && node.marks.length) {
              tr.removeMark(pos, pos + node.nodeSize);
            }
          });
          return tr.docChanged ? tr : null;
        },
      }),
    ];
  },
});

const starter = StarterKit.configure({
  link: {
    openOnClick: false,
    autolink: false,
    linkOnPaste: false,
    isAllowedUri: (href, { defaultValidate }) => !internalReference.test(href) && defaultValidate(href),
  },
  underline: false,
  trailingNode: false,
});
export const documentExtensions = [starter, ProtectedReference, Markdown];
const codec = new MarkdownManager({ extensions: documentExtensions });
const schema = getSchema(documentExtensions);

const supportedTokens = new Set([
  "space", "paragraph", "text", "escape", "heading", "strong", "em", "del",
  "list", "list_item", "link", "br", "codespan", "code", "blockquote", "hr",
]);

export function documentTranscriptReferenceIds(markdown: string): string[] {
  const ids = new Set<string>();
  codec.instance.walkTokens(codec.instance.lexer(markdown), token => {
    const reference = token.type === "link" && internalReference.exec(token.href ?? "");
    if (reference && reference[1] === "transcript") ids.add(reference[2]);
  });
  return [...ids];
}

export function markdownToPlainText(markdown: string): string {
  function text(token: MarkdownToken): string {
    if (token.type === "image" || token.type === "html" || token.type === "def") return "";
    if (token.type === "table") {
      const table = token as MarkdownToken & { header: MarkdownToken[]; rows: MarkdownToken[][] };
      return [table.header, ...table.rows].map(row => row.map(text).join(" | ")).join("\n");
    }
    if (token.type === "list") {
      return (token.items ?? []).map((item, index) =>
        (token.ordered ? (Number(token.start ?? 1) + index) + ". " : "• ") + text(item).trim(),
      ).join("\n");
    }
    if (token.type === "br") return "\n";
    if (token.type === "hr") return "";
    return token.tokens?.map(text).join(token.type === "list_item" ? "\n" : "") ?? token.text ?? token.raw ?? "";
  }
  return codec.instance.lexer(markdown).map(token => text(token).trim()).filter(Boolean).join("\n\n");
}

export function stripDocumentNavigation(markdown: string, sharedTranscriptIds?: ReadonlySet<string>): string {
  // Inline HTML anchors arrive as separate opening, text, and closing tokens.
  markdown = markdown.replace(/<a\b(?:[^"'<>]|"[^"]*"|'[^']*')*>[\s\S]*?<\/a\s*>/gi, "");
  const replacements = new Map<string, string>();
  let omittedCitation = "\uE000";
  while (markdown.includes(omittedCitation)) omittedCitation += "\uE000";
  let omittedLink = "\uE001";
  while (markdown.includes(omittedLink)) omittedLink += "\uE001";
  codec.instance.walkTokens(codec.instance.lexer(markdown), (token) => {
    if (token.type === "code" || token.type === "codespan") {
      // Preserve literal reference syntax inside code.
      replacements.set(token.raw, token.raw);
    } else if (token.type === "link") {
      const href = token.href ?? "";
      const label = token.text ?? "";
      const reference = internalReference.exec(href);
      if (reference?.[1] === "transcript" && sharedTranscriptIds?.has(reference[2])) {
        replacements.set(token.raw, "[Source](" + href + ")");
        return;
      }
      if (reference?.[1] === "transcript") {
        replacements.set(token.raw, omittedCitation);
        return;
      }
      const hideLabel = /#transcript-|\/meetings\/|[?&](?:tab|source|action)=/i.test(href) ||
        /^(?:\w+:\/\/|www\.|\/)/i.test(label);
      replacements.set(token.raw, hideLabel ? "" : label.replace(/[\\\[\]<>]/g, "\\$&"));
    } else if (["image", "html", "def"].includes(token.type)) {
      replacements.set(token.raw, "");
    }
  });
  const patterns = [...replacements.keys()].filter(Boolean).sort((a, b) => b.length - a.length);
  if (patterns.length) {
    const pattern = patterns.map(raw => raw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
    markdown = markdown.replace(new RegExp(pattern, "gu"), raw => replacements.get(raw) || omittedLink);
  }
  return removeCitationSeams(removeCitationSeams(markdown, omittedCitation, true), omittedLink).trim();
}

function removeCitationSeams(markdown: string, marker: string, isSource = false) {
  const parts = markdown.split(marker);
  let result = parts[0];
  for (let index = 1; index < parts.length; index++) {
    while (index + 1 < parts.length && /^[ \t]*$/.test(parts[index])) index++;
    const left = result.replace(/[ \t]+(?![\s\S])/u, "");
    const originalRight = parts[index];
    let right = originalRight.replace(/^[ \t]+/, "");
    const hasGap = left !== result || originalRight !== right;
    const end = isSource && (sentencePunctuationAtStart.exec(right)?.[0] ?? /^[.!?](?=["”’）)»])/u.exec(right)?.[0]);
    const previous = left.replace(/(?:\*\*|__|~~|["”’）)»])+$/u, "");
    // Legacy sources may sit between two sentence terminators. Drop only the
    // repeated single mark at this seam, including a period after an ellipsis.
    const repeated = end && end.length === 1 && previous.endsWith(end);
    if (repeated) {
      right = right.slice(1);
    }
    const closingQuote = repeated && /^["”’）)»]/u.test(right);
    const separateEllipsis = /^(?:\.{3,}|…+)/u.test(right) && /[.!?。！？…]$/u.test(previous);
    const ordinaryGap = hasGap && !closingQuote && /^[^\s.!?。！？,，;；:：…]/u.test(right) && !left.endsWith("\n");
    result = left + (separateEllipsis || ordinaryGap ? " " : "") + right;
  }
  return result;
}

function isSupported(token: MarkdownToken): boolean {
  if (!token.type || !supportedTokens.has(token.type) || token.task) return false;
  if (token.type === "link") {
    const href = token.href ?? "";
    if (internalReference.test(href)) {
      if (!token.raw?.endsWith("](" + href + ")") ||
          token.tokens?.some((child) => child.type !== "text" && child.type !== "escape")) {
        return false;
      }
    } else if (!/^(?:https?:\/\/|mailto:|[#/])/i.test(href)) {
      return false;
    }
  }
  return (token.tokens ?? []).every(isSupported) && (token.items ?? []).every(isSupported);
}

function normalizeReferences(node: JSONContent) {
  if (node.type === "documentReference") delete node.marks;
  if (node.content && (node.type === "paragraph" || node.type === "heading")) {
    node.content = normalizeCitationPlacement(node.content);
  }
  node.content?.forEach(normalizeReferences);
}

function parse(markdown: string) {
  const tokens = codec.instance.lexer(markdown);
  // Unsupported constructs stay in the original document. Never save a partial
  // conversion that silently dropped a block or mark.
  if (Object.keys(tokens.links).length || !tokens.every(isSupported)) return null;
  const parsed = codec.parse(markdown);
  normalizeReferences(parsed);
  const doc = schema.nodeFromJSON(parsed.content?.length ? parsed : {
    type: "doc",
    content: [{ type: "paragraph" }],
  });
  doc.check();
  return doc;
}

export function prepareDocument(markdown: string): JSONContent | null {
  try {
    const doc = parse(markdown);
    return doc && parse(codec.serialize(doc.toJSON()))?.eq(doc) ? doc.toJSON() : null;
  } catch {
    return null;
  }
}

export function prepareReadingDocument(markdown: string): JSONContent | null {
  const editable = prepareDocument(markdown);
  if (editable) return editable;
  const tokens = codec.instance.lexer(markdown);
  if (Object.keys(tokens.links).length || !tokens.some(token => token.type === "table")) return null;
  const content: JSONContent[] = [];
  let pending = "";
  const flush = () => {
    if (!pending.trim()) return true;
    const document = prepareDocument(pending);
    if (!document) return false;
    content.push(...(document.content ?? []));
    pending = "";
    return true;
  };
  const cell = (value: { text: string; tokens: MarkdownToken[] }): JSONContent[] => {
    if (!value.tokens.every(isSupported)) return [{ type: "text", text: value.text }];
    const paragraph = codec.parse(value.text).content?.[0];
    if (!paragraph) return [];
    normalizeReferences(paragraph);
    return paragraph.content ?? [];
  };
  for (const token of tokens) {
    if (token.type !== "table") {
      pending += token.raw ?? "";
      continue;
    }
    if (!flush()) return null;
    const row = (cells: Parameters<typeof cell>[0][], header = false): JSONContent => ({
      type: "tableRow",
      content: cells.map(value => ({ type: header ? "tableHeader" : "tableCell", content: cell(value) })),
    });
    content.push({ type: "table", content: [row(token.header, true), ...token.rows.map((cells: Parameters<typeof row>[0]) => row(cells))] });
  }
  return flush() ? { type: "doc", content } : null;
}

export function serializeDocument(doc: DocumentNode): string | null {
  try {
    const content = doc.toJSON();
    normalizeReferences(content);
    const normalized = schema.nodeFromJSON(content);
    const markdown = codec.serialize(normalized.toJSON());
    return parse(markdown)?.eq(normalized) ? markdown : null;
  } catch {
    return null;
  }
}
