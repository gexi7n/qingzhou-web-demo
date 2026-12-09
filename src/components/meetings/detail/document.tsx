import { Fragment, type ReactNode } from "react";
import type { CitationOrigin } from "./citation-return";

type DocumentLinks = {
  allowLinks?: boolean;
  renderSource?: (id: string, label: string, origin: CitationOrigin) => ReactNode;
  onAction?: (id: string) => void;
  onSource?: (id: string) => void;
};

function inline(
  text: string,
  { onAction, onSource, renderSource, allowLinks = true }: DocumentLinks,
  blockId: string,
  occurrences: Map<string, number>,
) {
  return text
    .split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g)
    .map((part, index) => {
      if (part.startsWith("**") && part.endsWith("**"))
        return (
          <strong key={index} className="font-semibold">
            {part.slice(2, -2)}
          </strong>
        );
      const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
      const target = link?.[2].match(/^#(action|transcript)-(.+)$/);
      if (link && target?.[1] === "transcript" && renderSource) {
        const key = JSON.stringify([target[2], link[1]]);
        const occurrence = occurrences.get(key) ?? 0;
        occurrences.set(key, occurrence + 1);
        const citationId = encodeURIComponent(key) + "-" + occurrence;
        return (
          <Fragment key={index}>
            {renderSource(target[2], link[1], { citationId, blockId })}
          </Fragment>
        );
      }
      const navigate = target?.[1] === "action" ? onAction : onSource;
      if (link && target && navigate) {
        return (
          <button
            key={index}
            type="button"
            className="rounded-sm text-left underline underline-offset-4"
            onClick={() => navigate(target[2])}
          >
            {link[1]}
          </button>
        );
      }
      if (allowLinks && link && /^https?:\/\/[^\s]+$/i.test(link[2]))
        return (
          <a
            key={index}
            href={link[2]}
            target="_blank"
            rel="noreferrer"
            className="underline underline-offset-4"
          >
            {link[1]}
          </a>
        );
      return <Fragment key={index}>{link?.[1] ?? part}</Fragment>;
    });
}

export function MeetingDocument({
  content,
  ...links
}: { content: string } & DocumentLinks) {
  const lines = content.split("\n");
  const blocks = [];
  const occurrences = new Map<string, number>();
  const anchor = (line: string) =>
    links.renderSource && line.includes("](#transcript-")
      ? { "data-summary-block": line, tabIndex: -1 }
      : undefined;
  for (let index = 0; index < lines.length;) {
    const line = lines[index].trim();
    const heading = /^(#{1,6})\s+(.+)$/.exec(line);
    const unordered = /^[-*]\s+/;
    const ordered = /^\d+\.\s+/;
    const key = index;
    if (!line) {
      index++;
      continue;
    }
    if (heading) {
      const Title = heading[1].length < 3 ? "h2" : "h3";
      blocks.push(
        <Title
          key={key}
          {...anchor(line)}
          className="mt-6 first:mt-0 font-semibold tracking-tight text-foreground"
        >
          {inline(heading[2], links, line, occurrences)}
        </Title>,
      );
      index++;
      continue;
    }
    const list = unordered.test(line)
      ? unordered
      : ordered.test(line)
        ? ordered
        : undefined;
    const items = [];
    if (list) {
      while (index < lines.length && list.test(lines[index].trim()))
        items.push(lines[index++].trim().replace(list, ""));
      const List = list === ordered ? "ol" : "ul";
      blocks.push(
        <List
          key={key}
          className={
            list === ordered
              ? "list-decimal space-y-1.5 pl-5"
              : "list-disc space-y-1.5 pl-5"
          }
        >
          {items.map((item, i) => (
            <li key={i} {...anchor(item)}>{inline(item, links, item, occurrences)}</li>
          ))}
        </List>,
      );
      continue;
    }
    blocks.push(<p key={key} {...anchor(line)}>{inline(line, links, line, occurrences)}</p>);
    index++;
  }
  return (
    <div className="max-w-[800px] space-y-3 text-sm leading-[1.7] text-foreground/85 [&>h2]:text-lg [&>h3]:text-base">
      {blocks}
    </div>
  );
}
