"use client";

import { useLocale } from "@/providers/locale";
import { useEffect } from "react";
import { isTextSelection, type Editor } from "@tiptap/core";
import { closeHistory } from "@tiptap/pm/history";
import { useEditorState } from "@tiptap/react";
import { BubbleMenu } from "@tiptap/react/menus";
import { Bold, Check, ChevronDown, Italic, Link2, Strikethrough } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import { IconActionButton } from "@/components/shared/icon-action-button";

export const formattingMenuKey = "documentFormatting";
const blockTypes = [
  ["paragraph", "detail.text"], ["h1", "detail.heading1"], ["h2", "detail.heading2"], ["h3", "detail.heading3"],
  ["bulletList", "detail.bulletList"], ["orderedList", "detail.numberedList"],
] as const;

type BlockType = (typeof blockTypes)[number][0];

export function selectionContainsReference(editor: Editor) {
  const { doc, selection: { from, to } } = editor.state;
  let hasReference = false;
  doc.nodesBetween(from, to, (node) => {
    if (node.type.name === "documentReference") hasReference = true;
  });
  return hasReference;
}

export function formatChange(editor: Editor) {
  return editor.chain().command(({ tr }) => {
    closeHistory(tr);
    return true;
  });
}

export function restoreDocumentFocus(editor: Editor) {
  // Radix may close a layer during a React commit. Start ProseMirror's
  // focus transaction after that layer has finished updating.
  requestAnimationFrame(() => {
    if (!editor.isDestroyed) editor.commands.focus(undefined, { scrollIntoView: false });
  });
}

function BlockTypeSelector({ editor, current }: { editor: Editor; current?: BlockType }) {
  const { t } = useLocale();
  function choose(type: BlockType) {
    if (type === current) return;
    const chain = formatChange(editor);
    switch (type) {
      case "paragraph": chain.clearNodes().setParagraph().run(); break;
      case "h1": chain.clearNodes().setHeading({ level: 1 }).run(); break;
      case "h2": chain.clearNodes().setHeading({ level: 2 }).run(); break;
      case "h3": chain.clearNodes().setHeading({ level: 3 }).run(); break;
      case "bulletList": chain.toggleBulletList().run(); break;
      case "orderedList": chain.toggleOrderedList().run(); break;
    }
  }

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button type="button" size="compact" variant="ghost" className="has-[>svg]:px-2" aria-label={t("detail.blockType")}>
          {t(blockTypes.find(([type]) => type === current)?.[1] ?? "detail.mixed")}
          <ChevronDown aria-hidden className="size-3" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        data-editor-shortcuts=""
        aria-label={t("detail.turnInto")}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          restoreDocumentFocus(editor);
        }}
      >
        <DropdownMenuLabel>{t("detail.turnInto")}</DropdownMenuLabel>
        {blockTypes.map(([type, label]) => (
          <DropdownMenuItem key={type} onSelect={() => choose(type)}>
            <span className="size-4">{current === type && <Check className="size-4" aria-label={t("detail.currentType")} />}</span>
            {t(label)}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function DocumentFormattingToolbar({
  editor,
  linkOpen,
  onLink,
}: {
  editor: Editor;
  linkOpen: boolean;
  onLink: () => void;
}) {
  const { t } = useLocale();
  const ui = useEditorState({
    editor,
    selector: ({ editor }) => ({
      current: blockTypes.find(([type]) =>
        type === "h1" || type === "h2" || type === "h3"
          ? editor.isActive("heading", { level: Number(type[1]) })
          : (type !== "paragraph" || !editor.isActive("listItem")) && editor.isActive(type),
      )?.[0],
      bold: editor.isActive("bold"),
      italic: editor.isActive("italic"),
      strike: editor.isActive("strike"),
      link: editor.isActive("link"),
      protectedSelection: selectionContainsReference(editor),
    }),
  });
  const scroller = editor.view.dom.closest<HTMLElement>("[data-meeting-scroll]");
  useEffect(() => {
    function hideOutside(event: Event) {
      if (event.target instanceof Element && !editor.view.dom.contains(event.target) &&
        !event.target.closest("[data-editor-shortcuts]")) {
        editor.commands.setMeta(formattingMenuKey, "hide");
      }
    }

    const resize = new ResizeObserver(() => editor.commands.setMeta(formattingMenuKey, "updatePosition"));
    resize.observe(scroller ?? editor.view.dom);
    document.addEventListener("focusin", hideOutside);
    document.addEventListener("pointerdown", hideOutside);
    return () => {
      document.removeEventListener("focusin", hideOutside);
      document.removeEventListener("pointerdown", hideOutside);
      resize.disconnect();
    };
  }, [editor, scroller]);

  return (
    <BubbleMenu
      editor={editor}
      pluginKey={formattingMenuKey}
      appendTo={() => document.body}
      updateDelay={0}
      options={{
        placement: "top",
        strategy: "fixed",
        offset: 8,
        flip: { boundary: scroller ?? undefined, padding: { top: 48, left: 8, right: 8, bottom: 8 } },
        shift: { boundary: scroller ?? undefined, padding: 8, crossAxis: true },
        hide: { boundary: scroller ?? undefined },
        // BubbleMenu already defaults to window. Keeping it out of React props
        // also keeps the dev profiler from inspecting a cross-origin parent.
        scrollTarget: scroller ?? undefined,
      }}
      shouldShow={({ view, state, from, to, element }) =>
        !linkOpen && !view.composing && isTextSelection(state.selection) && !state.selection.empty &&
        !!state.doc.textBetween(from, to).trim() &&
        (view.hasFocus() || element.contains(document.activeElement))
      }
      data-editor-shortcuts=""
      data-formatting-toolbar=""
      role="toolbar"
      aria-label={t("detail.textFormatting")}
      className="z-30 flex items-center gap-1 rounded-lg border bg-popover p-1 text-popover-foreground shadow-md"
      onKeyDown={(event) => {
        if (event.key !== "Escape" || event.defaultPrevented) return;
        event.preventDefault();
        editor.commands.focus(undefined, { scrollIntoView: false });
        requestAnimationFrame(() => {
          if (!editor.isDestroyed) editor.commands.setMeta(formattingMenuKey, "hide");
        });
      }}
    >
      <BlockTypeSelector editor={editor} current={ui?.current} />
      <Separator orientation="vertical" className="data-[orientation=vertical]:h-5" />
      {([
        [t("detail.bold"), Bold, ui?.bold, () => formatChange(editor).focus(undefined, { scrollIntoView: false }).toggleBold().run()],
        [t("detail.italic"), Italic, ui?.italic, () => formatChange(editor).focus(undefined, { scrollIntoView: false }).toggleItalic().run()],
        [t("detail.strikethrough"), Strikethrough, ui?.strike, () => formatChange(editor).focus(undefined, { scrollIntoView: false }).toggleStrike().run()],
      ] as const).map(([label, Icon, active, apply]) => (
        <IconActionButton
          key={label}
          label={label}
          aria-pressed={!!active}
          className={active ? "bg-muted" : undefined}
          onMouseDown={(event) => event.preventDefault()}
          onClick={apply}
        >
          <Icon />
        </IconActionButton>
      ))}
      <Separator orientation="vertical" className="data-[orientation=vertical]:h-5" />
      <IconActionButton label={t("detail.link")} aria-pressed={!!ui?.link} className={ui?.link ? "bg-muted" : undefined} disabled={ui?.protectedSelection}
        onMouseDown={(event) => event.preventDefault()} onClick={onLink}>
        <Link2 />
      </IconActionButton>
    </BubbleMenu>
  );
}
