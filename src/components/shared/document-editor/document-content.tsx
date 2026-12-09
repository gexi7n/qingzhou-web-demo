import { Fragment, type ReactNode } from "react";
import type { JSONContent } from "@tiptap/core";
import { internalReference, type DocumentReference } from "./markdown";

export const documentTypography = [
  "max-w-[800px] space-y-3 break-words text-sm leading-[1.7] text-foreground/85",
  "[&>:is(h1,h2)]:text-lg [&>:is(h3,h4,h5,h6)]:text-base",
  "[&>:is(h1,h2,h3,h4,h5,h6)]:font-semibold [&>:is(h1,h2,h3,h4,h5,h6)]:tracking-tight [&>:is(h1,h2,h3,h4,h5,h6)]:text-foreground",
  "[&>:is(h1,h2,h3,h4,h5,h6):not(:first-child)]:mt-6 [&_strong]:font-semibold",
  "[&_ul]:list-disc [&_ol]:list-decimal [&_ul]:pl-5 [&_ol]:pl-5 [&_li+li]:mt-1.5 [&_li>p+p]:mt-1.5 [&_li>ul]:mt-1.5 [&_li>ol]:mt-1.5",
  "[&_a]:underline [&_a]:underline-offset-4 [&_pre]:overflow-auto [&_pre]:rounded-md [&_pre]:bg-muted [&_pre]:p-3 [&_blockquote]:border-l-2 [&_blockquote]:pl-3",
].join(" ");

type ReferenceRenderer = (
  reference: DocumentReference,
  origin: { citationId: string; blockId: string },
) => ReactNode;

export function DocumentContent({
  document,
  renderReference,
  allowLinks = true,
}: {
  document: JSONContent;
  renderReference?: ReferenceRenderer;
  allowLinks?: boolean;
}) {
  const occurrences = new Map<string, number>();

  function render(node: JSONContent, key: number, blockId: string): ReactNode {
    const isTextBlock = node.type === "paragraph" || node.type === "heading" ||
      node.type === "tableCell" || node.type === "tableHeader";
    const hasCitation = isTextBlock && node.content?.some((child) =>
      child.type === "documentReference" && child.attrs?.href.startsWith("#transcript-"),
    );
    const blockKey = hasCitation ? JSON.stringify(node) : blockId;
    const anchor = hasCitation ? { tabIndex: -1, "data-summary-block": blockKey } as const : undefined;
    const children = node.content?.map((child, index) => render(child, index, blockKey));

    switch (node.type) {
      case "documentReference": {
        const ref = node.attrs as DocumentReference;
        const match = ref.href.match(internalReference);
        if (!allowLinks && !renderReference) return match?.[1] === "transcript" ? null : <Fragment key={key}>{ref.label}</Fragment>;
        const identity = JSON.stringify([match?.[1], match?.[2], ref.label]);
        const occurrence = occurrences.get(identity) ?? 0;
        occurrences.set(identity, occurrence + 1);
        return (
          <Fragment key={key}>
            {renderReference
              ? renderReference(ref, { citationId: encodeURIComponent(identity) + "-" + occurrence, blockId })
              : ref.label}
          </Fragment>
        );
      }
      case "text": {
        let text: ReactNode = node.text;
        for (const mark of [...(node.marks ?? [])].reverse()) {
          switch (mark.type) {
            case "bold": text = <strong>{text}</strong>; break;
            case "italic": text = <em>{text}</em>; break;
            case "strike": text = <s>{text}</s>; break;
            case "code": text = <code>{text}</code>; break;
            case "link":
              if (allowLinks) text = <a href={mark.attrs?.href} title={mark.attrs?.title ?? undefined} target="_blank" rel="noreferrer">{text}</a>;
              break;
          }
        }
        return <Fragment key={key}>{text}</Fragment>;
      }
      case "heading": {
        const Heading = ("h" + node.attrs?.level) as "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
        return <Heading key={key} {...anchor}>{children}</Heading>;
      }
      case "paragraph": return <p key={key} {...anchor}>{children?.length ? children : <br />}</p>;
      case "bulletList": return <ul key={key}>{children}</ul>;
      case "orderedList": return <ol key={key} start={node.attrs?.start ?? 1}>{children}</ol>;
      case "listItem": return <li key={key}>{children}</li>;
      case "blockquote": return <blockquote key={key}>{children}</blockquote>;
      case "codeBlock": return <pre key={key}><code>{children}</code></pre>;
      case "hardBreak": return <br key={key} />;
      case "horizontalRule": return <hr key={key} />;
      case "table": {
        const [header, ...rows] = children ?? [];
        return (
          <div key={key} role="region" aria-label="Document table" tabIndex={0} className="max-w-full overflow-x-auto">
            <table className="w-max min-w-full border-collapse text-left">
              <thead>{header}</thead>
              <tbody>{rows}</tbody>
            </table>
          </div>
        );
      }
      case "tableRow": return <tr key={key}>{children}</tr>;
      case "tableHeader": return <th key={key} {...anchor} scope="col" className="min-w-32 border px-3 py-2 font-semibold">{children}</th>;
      case "tableCell": return <td key={key} {...anchor} className="min-w-32 border px-3 py-2">{children}</td>;
      default: return <Fragment key={key}>{children}</Fragment>;
    }
  }

  return (
    <div className={documentTypography}>
      {document.content?.map((node, index) => render(node, index, ""))}
    </div>
  );
}
