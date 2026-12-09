"use client";

import { useLayoutEffect, type RefObject } from "react";
import { ArrowUp, FilePenLine, FileText, MessageCircleQuestion, Square } from "lucide-react";
import { Button } from "@/components/ui/button";

const contextChips = {
  ask: { label: "This meeting", Icon: FileText },
  "refine-summary": { label: "Refine summary", Icon: FilePenLine },
  clarification: { label: "Clarification", Icon: MessageCircleQuestion },
};

function fitTextarea(field: HTMLTextAreaElement) {
  field.style.setProperty("height", "auto");
  field.style.setProperty("height", field.scrollHeight + "px");
}

export function ChatComposer({ input, value, onChange, onSend, onStop, placeholder, context, disabled }: {
  input: RefObject<HTMLTextAreaElement | null>;
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  onStop?: () => void;
  placeholder: string;
  context: keyof typeof contextChips;
  disabled?: boolean;
}) {
  const { Icon, label } = contextChips[context];
  const canSend = !disabled && !onStop && Boolean(value.trim());
  useLayoutEffect(() => {
    const field = input.current;
    if (!field || CSS.supports("field-sizing", "content")) return;
    fitTextarea(field);
  }, [input, value]);
  useLayoutEffect(() => {
    const field = input.current;
    if (!field || CSS.supports("field-sizing", "content")) return;
    let width = field.clientWidth;
    const observer = new ResizeObserver(() => {
      if (width === field.clientWidth) return;
      width = field.clientWidth;
      fitTextarea(field);
    });
    observer.observe(field);
    return () => observer.disconnect();
  }, [input]);

  return (
    <form className="shrink-0 space-y-2 bg-background px-5 pb-3 pt-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (canSend) onSend();
      }}
    >
      <div className="space-y-2 rounded-2xl border border-border bg-background p-3 focus-within:border-primary">
        <textarea
          ref={input}
          aria-label="Message assistant"
          className="field-sizing-content block max-h-[min(24dvh,9rem)] min-h-6 w-full resize-none overflow-y-auto rounded-none border-0 bg-transparent p-0 text-sm leading-[1.6] shadow-none outline-none placeholder:text-muted-foreground"
          rows={1}
          placeholder={placeholder}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing || event.keyCode === 229) return;
            event.preventDefault();
            if (canSend) onSend();
          }}
        />
        <div className="flex items-center justify-between gap-2">
          <span data-chat-context={context} className="inline-flex h-6 min-w-0 items-center gap-1 rounded-md bg-muted px-2 text-xs text-muted-foreground">
            <Icon aria-hidden className="size-3 shrink-0" />
            <span className="truncate">{label}</span>
          </span>
          {onStop ? (
            <Button type="button" size="icon-sm" className="shrink-0 rounded-full" aria-label="Stop response" onClick={onStop}>
              <Square aria-hidden className="size-3.5 fill-current" />
            </Button>
          ) : (
            <Button type="submit" size="icon-sm" aria-label="Send message" disabled={!canSend}
              className="shrink-0 rounded-full disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100">
              <ArrowUp aria-hidden className="size-[18px]" />
            </Button>
          )}
        </div>
      </div>
      <p className="text-center text-xs text-muted-foreground">AI can make mistakes. Verify important information.</p>
    </form>
  );
}
