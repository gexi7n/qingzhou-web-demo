"use client";

import { useLocale } from "@/providers/locale";
import { useLayoutEffect, useRef, type RefObject, type ReactNode } from "react";
import { ArrowUp, Layers, FilePenLine, FileText, MessageCircleQuestion, Square } from "lucide-react";
import { Button } from "@/components/ui/button";

const contextChips = {
  "all-meetings": { label: "chat.allMeetings", Icon: Layers },
  "selected-meetings": { label: "chat.selectedMeetings", Icon: Layers },
  collection: { label: "nav.collections", Icon: Layers },
  ask: { label: "assistant.thisMeeting", Icon: FileText },
  "refine-summary": { label: "assistant.refineSummary", Icon: FilePenLine },
  clarification: { label: "clarification.context", Icon: MessageCircleQuestion },
} as const;

function fitTextarea(field: HTMLTextAreaElement) {
  field.style.setProperty("height", "auto");
  field.style.setProperty("height", field.scrollHeight + "px");
}

export function ChatComposer({ input, value, onChange, onSend, onStop, placeholder, context, disabled, workspace = false, controls, notice }: {
  input: RefObject<HTMLTextAreaElement | null>;
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  onStop?: () => void;
  placeholder: string;
  context: keyof typeof contextChips;
  disabled?: boolean;
  workspace?: boolean;
  controls?: ReactNode;
  notice?: string;
}) {
  const { t } = useLocale();
  const { Icon, label } = contextChips[context];
  const composing = useRef(false);
  const canSend = !disabled && !onStop && Boolean(value.trim());
  useLayoutEffect(() => {
    const field = input.current;
    if (!field || CSS.supports("field-sizing", "content")) return;
    fitTextarea(field);
  }, [input, value]);
  useLayoutEffect(() => {
    const field = input.current;
    if (!field) return;
    const nativeSizing = CSS.supports("field-sizing", "content");
    let width = field.clientWidth;
    let height = field.clientHeight;
    const observer = new ResizeObserver(() => {
      if (!nativeSizing && width !== field.clientWidth) fitTextarea(field);
      const editingEnd = document.activeElement === field &&
        field.selectionStart === field.value.length && field.selectionEnd === field.value.length;
      // Keep the last line visible when the viewport lowers the textarea's height cap.
      if (editingEnd && field.clientHeight < height && field.scrollTop + height >= field.scrollHeight - 2) {
        field.scrollTop = field.scrollHeight;
      }
      width = field.clientWidth;
      height = field.clientHeight;
    });
    observer.observe(field);
    return () => observer.disconnect();
  }, [input]);

  return (
    <form className={workspace ? "shrink-0 pt-2" : "shrink-0 space-y-2 bg-background px-5 pb-[max(.75rem,env(safe-area-inset-bottom))] pt-2"}
      onCompositionStart={() => { composing.current = true; }}
      onCompositionEnd={() => { composing.current = false; }}
      onSubmit={(event) => {
        event.preventDefault();
        if (canSend && !composing.current) onSend();
      }}
    >
      <div className="space-y-2 rounded-2xl border border-border bg-background p-3 focus-within:border-primary">
        <textarea
          ref={input}
          aria-label={t("assistant.message")}
          className={`field-sizing-content block max-h-[min(24dvh,9rem)] min-h-6 w-full resize-none overflow-y-auto rounded-none border-0 bg-transparent p-0 ${workspace ? "text-base md:text-sm" : "text-sm"} leading-[1.6] shadow-none outline-none placeholder:text-muted-foreground`}
          rows={1}
          placeholder={placeholder}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter" || event.shiftKey || composing.current || event.nativeEvent.isComposing || event.keyCode === 229) return;
            event.preventDefault();
            if (canSend) onSend();
          }}
        />
        <div className="flex items-center justify-between gap-2">
          {controls ?? <span data-chat-context={context} className="inline-flex h-6 min-w-0 items-center gap-1 rounded-md bg-muted px-2 text-xs text-muted-foreground">
            <Icon aria-hidden className="size-3 shrink-0" />
            <span className="truncate">{t(label)}</span>
          </span>}
          {onStop ? (
            <Button type="button" size="icon-sm" className="shrink-0 rounded-full" aria-label={t("assistant.stop")} onClick={onStop}>
              <Square aria-hidden className="size-3.5 fill-current" />
            </Button>
          ) : (
            <Button type="submit" size="icon-sm" aria-label={t("assistant.send")} disabled={!canSend}
              className="shrink-0 rounded-full disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100">
              <ArrowUp aria-hidden className="size-[18px]" />
            </Button>
          )}
        </div>
      </div>
      {notice && <p role="status" className="mt-1 text-xs text-muted-foreground">{notice}</p>}
      {!workspace && <p className="text-center text-xs text-muted-foreground">{t("assistant.disclaimer")}</p>}
    </form>
  );
}
