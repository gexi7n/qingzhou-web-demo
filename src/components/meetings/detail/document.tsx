import { Fragment } from "react";

type DocumentLinks = {
  onAction?: (id: string) => void;
  onSource?: (id: string) => void;
};

function inline(text: string, { onAction, onSource }: DocumentLinks) {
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
      if (link && /^https?:\/\/[^\s]+$/i.test(link[2]))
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
          className="mt-6 first:mt-0 font-semibold tracking-tight text-foreground"
        >
          {inline(heading[2], links)}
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
            <li key={i}>{inline(item, links)}</li>
          ))}
        </List>,
      );
      continue;
    }
    blocks.push(<p key={key}>{inline(line, links)}</p>);
    index++;
  }
  return (
    <div className="max-w-[800px] space-y-3 text-sm leading-[1.7] text-foreground/85 [&>h2]:text-lg [&>h3]:text-base">
      {blocks}
    </div>
  );
}
