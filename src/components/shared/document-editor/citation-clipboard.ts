import { DOMSerializer, type Schema } from "@tiptap/pm/model";
import { Plugin } from "@tiptap/pm/state";
import { formatPlayback } from "@/lib/meeting-detail";
import { isTranscriptReference, type DocumentReference } from "./markdown";

export type CitationContext = {
  scope: string;
  timestamp: (href: string) => number | undefined;
};

const clipboardAttribute = "data-qingzhou-citation-copy";
const copies = new Map<string, { scope: string; reference: DocumentReference }>();
const maxCopies = 512;

function citationText(reference: DocumentReference, context: CitationContext) {
  if (!isTranscriptReference(reference.href)) return reference.label;
  const timestamp = context.timestamp(reference.href);
  return timestamp === undefined ? "[Source unavailable]" : "[" + formatPlayback(timestamp) + "]";
}

export function citationClipboardRule(context: CitationContext) {
  return {
    tag: "span[" + clipboardAttribute + "]",
    getAttrs(element: HTMLElement) {
      const token = element.getAttribute(clipboardAttribute);
      const copied = token && copies.get(token);
      if (!copied || copied.scope !== context.scope ||
        context.timestamp(copied.reference.href) === undefined) {
        // Let the normal HTML parser keep the span's readable text.
        return false as const;
      }
      return copied.reference;
    },
  };
}

export function citationClipboardPlugin(schema: Schema, context: CitationContext) {
  const serializer = DOMSerializer.fromSchema(schema);
  const clipboardSerializer = new DOMSerializer({
    ...serializer.nodes,
    documentReference(node) {
      const reference = node.attrs as DocumentReference;
      const text = citationText(reference, context);
      if (!isTranscriptReference(reference.href) ||
        context.timestamp(reference.href) === undefined ||
        !globalThis.crypto?.randomUUID) return ["span", text];

      // Opaque, tab-runtime tokens keep internal targets out of clipboard HTML
      // and prevent external markup from manufacturing a valid reference.
      const token = globalThis.crypto.randomUUID();
      if (copies.size >= maxCopies) {
        const oldest = copies.keys().next().value;
        if (oldest) copies.delete(oldest);
      }
      copies.set(token, { scope: context.scope, reference: { ...reference } });
      return ["span", { [clipboardAttribute]: token }, text];
    },
  }, serializer.marks);

  return new Plugin({
    props: {
      clipboardSerializer,
      clipboardTextSerializer(slice) {
        return slice.content.textBetween(0, slice.content.size, "\n\n", (node) => {
          if (node.type.name === "documentReference") {
            return citationText(node.attrs as DocumentReference, context);
          }
          return node.type.name === "hardBreak" ? "\n" : "";
        });
      },
    },
  });
}
