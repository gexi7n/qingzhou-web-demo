import { getSchema, Node, type JSONContent, type MarkdownToken } from "@tiptap/core";
import { Markdown, MarkdownManager } from "@tiptap/markdown";
import { Plugin } from "@tiptap/pm/state";
import type { Node as DocumentNode } from "@tiptap/pm/model";
import StarterKit from "@tiptap/starter-kit";

export const internalReference = /^#(transcript|action)-([^\s]+)$/;

export type DocumentReference = { href: string; label: string; markdown: string };

function documentReferences(doc: DocumentNode) {
  const references: unknown[] = [];
  doc.descendants((node) => {
    if (node.type.name === "documentReference") references.push(node.toJSON());
  });
  return JSON.stringify(references);
}

export const ProtectedReference = Node.create({
  name: "documentReference",
  priority: 1100,
  inline: true,
  group: "inline",
  atom: true,
  selectable: false,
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
        // Keep the original internal links as atomic, non-editable references.
        filterTransaction: (transaction, state) =>
          !transaction.docChanged ||
          documentReferences(transaction.doc) === documentReferences(state.doc),
      }),
    ];
  },
});

const starter = StarterKit.configure({
  link: { openOnClick: false, autolink: false, linkOnPaste: false },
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

function parse(markdown: string) {
  const tokens = codec.instance.lexer(markdown);
  // Unsupported constructs stay in the original document. Never save a partial
  // conversion that silently dropped a block or mark.
  if (Object.keys(tokens.links).length || !tokens.every(isSupported)) return null;
  const parsed = codec.parse(markdown);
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

export function serializeDocument(doc: DocumentNode): string | null {
  try {
    const content = doc.toJSON();
    const markdown = codec.serialize(content);
    return parse(markdown)?.eq(schema.nodeFromJSON(content)) ? markdown : null;
  } catch {
    return null;
  }
}
