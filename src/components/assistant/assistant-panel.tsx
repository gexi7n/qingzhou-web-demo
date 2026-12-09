"use client";
import { useState } from "react";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { ConversationView } from "@/components/chat/conversation-view";
import type { ConversationContext } from "@/types";
export function AssistantPanel({ context }: { context?: ConversationContext }) {
  const [open, setOpen] = useState(false);
  const [id, setId] = useState<string>();
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          variant="outline"
          data-meetings-assistant-trigger
          className="fixed right-5 bottom-5 max-sm:bottom-[calc(0.625rem+env(safe-area-inset-bottom))] max-sm:right-[max(1rem,env(safe-area-inset-right))] z-20 h-11 gap-2 rounded-full px-5! font-semibold"
        >
          <Sparkles className="text-(--assistant-accent)" />
          Ask AI
        </Button>
      </SheetTrigger>
      <SheetContent className="w-full gap-0 sm:max-w-[400px]">
        <SheetHeader className="border-b p-5">
          <SheetTitle className="flex gap-2">
            <Sparkles className="size-5" />
            AI Assistant
          </SheetTitle>
          <SheetDescription>
            Meeting workspace · Demo responses
          </SheetDescription>
        </SheetHeader>
        <div className="flex min-h-0 flex-1 flex-col p-4">
          <ConversationView
            showExpand
            id={id}
            context={context}
            onCreated={setId}
          />
        </div>
      </SheetContent>
    </Sheet>
  );
}
