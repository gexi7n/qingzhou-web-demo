"use client";

import { useLocale } from "@/providers/locale";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover";
import type { Editor } from "@tiptap/core";
import { useMemo, useState } from "react";
import { formatChange } from "./document-formatting-toolbar";

export type LinkSelection = { from: number; to: number; href: string };

function safeLink(value: string) {
  const normalized = value.trim();
  if (
    !/^(https?:\/\/|mailto:|\/(?!\/)|#(?!(transcript|action)-))/i.test(normalized) ||
    /[\s<>"()\\]/.test(normalized)
  ) return null;
  try {
    const url = new URL(normalized, "https://qingzhou.invalid");
    return url.protocol === "mailto:" && !url.pathname ? null : normalized;
  } catch {
    return null;
  }
}

export function DocumentLinkEditor({
  editor,
  selection,
  onClose,
}: {
  editor: Editor;
  selection: LinkSelection;
  onClose: () => void;
}) {
  const { t } = useLocale();
  const [value, setValue] = useState(selection.href);
  const href = safeLink(value);
  const virtualRef = useMemo(() => ({
    current: {
      getBoundingClientRect() {
        const { left, right, top, bottom } = editor.view.coordsAtPos(selection.from);
        return DOMRect.fromRect({ x: left, y: top, width: right - left, height: bottom - top });
      },
    },
  }), [editor, selection.from]);

  function apply(next: string | null) {
    const { from, to } = selection;
    const chain = formatChange(editor).setTextSelection({ from, to });
    if (next && from === to) {
      chain.insertContent({ type: "text", text: next, marks: [{ type: "link", attrs: { href: next } }] });
    } else if (next) {
      chain.setLink({ href: next });
    } else {
      chain.unsetLink();
    }
    chain.run();
    onClose();
  }

  return (
    <Popover open onOpenChange={(open) => { if (!open) onClose(); }}>
      <PopoverAnchor virtualRef={virtualRef} />
      <PopoverContent
        data-editor-shortcuts=""
        aria-label={selection.href ? t("detail.editLink") : t("detail.insertLink")}
        side="bottom"
        align="start"
        sideOffset={12}
        collisionPadding={12}
        className="w-[min(19rem,calc(100vw-24px))] p-3"
        onCloseAutoFocus={(event) => event.preventDefault()}
      >
        <form className="space-y-3" onSubmit={(event) => {
          event.preventDefault();
          if (href) apply(href);
        }}>
          <Input
            aria-label={t("detail.linkUrl")}
            placeholder="https://example.com"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            aria-invalid={!!value && !href}
            className="h-8"
          />
          {value && !href && (
            <p className="text-xs text-muted-foreground">{t("detail.enterAValidWebInternalOrEmail")}</p>
          )}
          <div className="flex flex-wrap justify-end gap-2">
            {selection.href && <Button type="button" variant="ghost" size="compact" onClick={() => apply(null)}>{t("detail.removeLink")}</Button>}
            <Button type="button" variant="ghost" size="compact" onClick={onClose}>{t("common.cancel")}</Button>
            <Button type="submit" size="compact" disabled={!href}>{t("detail.applyLink")}</Button>
          </div>
        </form>
      </PopoverContent>
    </Popover>
  );
}
