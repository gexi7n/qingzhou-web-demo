"use client";

import { useLocale } from "@/providers/locale";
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

// Group short measurements only in Chinese prose. Preserve the original text for selection and copy.
function renderChineseProse(text: string) {
  const parts = text.split(/(\b\d{1,4}(?:\.\d{1,2})?[ \t]?(?:分钟|小时|人|月|日|px\b))/gu);
  return parts.length === 1 ? text : parts.map((part, index) => index % 2
    ? <span key={index} className="inline-block max-w-full">{part}</span>
    : part);
}

type ReferenceRenderer = (
  reference: DocumentReference,
  origin: { citationId: string; blockId: string },
) => ReactNode;

export function DocumentContent({
  document,
  renderReference,
  allowLinks = true,
  answer,
}: {
  document: JSONContent;
  renderReference?: ReferenceRenderer;
  allowLinks?: boolean;
  answer?: { citations?: ReactNode };
}) {
  const { t } = useLocale();
  const occurrences = new Map<string, number>();

  let tail = document.content?.at(-1);
  while (tail?.content?.length && tail.type !== "paragraph" && tail.type !== "heading") tail = tail.content.at(-1);

  function render(node: JSONContent, key: number, blockId: string, inChineseProse = false): ReactNode {
    const isTextBlock = node.type === "paragraph" || node.type === "heading" ||
      node.type === "tableCell" || node.type === "tableHeader";
    const hasCitation = isTextBlock && node.content?.some((child) =>
      child.type === "documentReference" && child.attrs?.href.startsWith("#transcript-"),
    );
    const blockKey = hasCitation ? JSON.stringify(node) : blockId;
    const anchor = hasCitation ? { tabIndex: -1, "data-summary-block": blockKey } as const : undefined;
    const chineseBlock = isTextBlock && node.content?.some(child => child.text && /\p{Script=Han}/u.test(child.text));
    const children = node.content?.map((child, index) => render(child, index, blockKey, !!chineseBlock));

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
        const value = node.text ?? "";
        const chineseProse = inChineseProse && !node.marks?.some(mark => mark.type === "code" || mark.type === "link");
        let text: ReactNode = chineseProse ? renderChineseProse(value) : value;
        for (const mark of [...(node.marks ?? [])].reverse()) {
          switch (mark.type) {
            case "bold": text = <strong>{text}</strong>; break;
            case "italic": text = <em>{text}</em>; break;
            case "strike": text = <s>{text}</s>; break;
            case "code": text = <code>{text}</code>; break;
            case "link":
              if (allowLinks && (!answer || /^(https?:\/\/|mailto:)/i.test(mark.attrs?.href ?? ""))) text = <a href={mark.attrs?.href} title={mark.attrs?.title ?? undefined} target="_blank" rel="noreferrer">{text}</a>;
              break;
          }
        }
        return <Fragment key={key}>{text}</Fragment>;
      }
      case "heading": {
        const Heading = ("h" + (answer ? Math.max(3, Number(node.attrs?.level) || 3) : node.attrs?.level)) as "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
        return <Heading key={key} className={chineseBlock ? "text-balance" : undefined} {...anchor}>{children}{node === tail && answer?.citations}</Heading>;
      }
      case "paragraph": return <p key={key} className={chineseBlock ? "text-pretty" : undefined} {...anchor}>{children?.length ? children : <br />}{node === tail && answer?.citations}</p>;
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
          <div key={key} role="region" aria-label={t("detail.documentTable")} tabIndex={0} className="max-w-full overflow-x-auto">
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
