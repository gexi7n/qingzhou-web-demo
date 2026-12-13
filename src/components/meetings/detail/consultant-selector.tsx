"use client";

import { useLocale } from "@/providers/locale";
import { useId, useRef, useState, type ComponentProps, type KeyboardEvent } from "react";
import { Check, Sparkles } from "lucide-react";
import { RadioGroup } from "radix-ui";
import { ConsultantAvatar } from "@/components/meetings/consultant-avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { consultants } from "@/data/meeting-detail";
import { cn } from "@/lib/utils";

type Consultant = (typeof consultants)[number];

const directory = [
  { title: "detail.strategyGovernance", ids: ["lisa", "wayne"] },
  { title: "detail.communicationExecution", ids: ["tony", "peter"] },
  { title: "detail.specializedExpertise", ids: ["lee", "yan"] },
] as const;

export function ConsultantOptionGroup(props: ComponentProps<typeof RadioGroup.Root>) {
  function moveSelection(event: KeyboardEvent<HTMLDivElement>) {
    const direction = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1
      : event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 0;
    if (!direction || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (!(event.target instanceof HTMLButtonElement)) return;
    const cards = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('button[role="radio"]:enabled'));
    const index = cards.indexOf(event.target);
    if (index < 0) return;

    // Select with the keyboard event so a quick key release cannot get ahead of deferred focus.
    event.preventDefault();
    const next = cards[(index + direction + cards.length) % cards.length];
    next.focus();
    next.click();
  }

  return <RadioGroup.Root {...props} onKeyDownCapture={moveSelection} />;
}

export function ConsultantOptionCard({ consultant }: { consultant: Consultant }) {
  const nameId = useId();
  const roleId = useId();
  const descriptionId = useId();

  return (
    <RadioGroup.Item
      value={consultant.id}
      aria-labelledby={nameId}
      aria-describedby={roleId + " " + descriptionId}
      className={cn(
        "group grid w-full min-w-0 content-start gap-2 rounded-lg border bg-background p-3 text-left",
        "hover:border-muted-foreground/40 hover:bg-muted",
        "data-[state=checked]:border-primary data-[state=checked]:bg-ai-soft-bg",
        "data-[state=checked]:hover:border-primary data-[state=checked]:hover:bg-ai-soft-bg",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
      )}
    >
      <span className="flex min-w-0 items-center gap-2">
        <ConsultantAvatar consultantId={consultant.id} size={40} />
        <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
          <span id={nameId} className="block text-sm font-semibold">{consultant.name}</span>
          <span id={roleId} className="block text-xs text-muted-foreground">{consultant.role}</span>
        </span>
        <span aria-hidden className="flex size-4 shrink-0 items-center justify-center rounded-full border border-muted-foreground/50 group-data-[state=checked]:border-primary group-data-[state=checked]:bg-primary group-data-[state=checked]:text-primary-foreground">
          <RadioGroup.Indicator asChild><Check className="size-3" /></RadioGroup.Indicator>
        </span>
      </span>
      <span id={descriptionId} className="block text-xs leading-relaxed text-muted-foreground [overflow-wrap:anywhere]">
        {consultant.description}
      </span>
    </RadioGroup.Item>
  );
}

function ConsultantDirectoryGroup({ title, ids }: { title: string; ids: readonly string[] }) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className="min-w-0 space-y-2">
      <h3 id={headingId} className="text-xs font-medium text-muted-foreground">{title}</h3>
      <div className="grid min-w-0 grid-cols-1 gap-2 @[30rem]:grid-cols-2">
        {ids.map((id) => {
          const consultant = consultants.find((item) => item.id === id);
          return consultant && <ConsultantOptionCard key={id} consultant={consultant} />;
        })}
      </div>
    </section>
  );
}

export function ConsultantSelector({
  onClose,
  onRestoreFocus,
  onGenerate,
  narrow = false,
}: {
  onClose: () => void;
  onRestoreFocus: () => void;
  onGenerate: (consultantId: string) => boolean;
  narrow?: boolean;
}) {
  const { t } = useLocale();
  const [selected, setSelected] = useState("");
  const [error, setError] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  const submitting = useRef(false);
  const consultant = consultants.find((item) => item.id === selected);

  function submit() {
    if (!consultant || submitting.current) return;
    submitting.current = true;
    try {
      if (onGenerate(consultant.id)) {
        onClose();
        return;
      }
    } catch {
      // The selection remains available if the generation request cannot start.
    }
    submitting.current = false;
    setError(true);
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent
        className={cn("grid max-h-[85dvh] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden p-0", narrow ? "sm:max-w-sm" : "sm:max-w-[760px]")}
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          title.current?.focus({ preventScroll: true });
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          onRestoreFocus();
        }}
      >
        <DialogHeader className="border-b py-6 pr-12 pl-6 text-left">
          <DialogTitle ref={title} tabIndex={-1}>{t("detail.chooseAnAiConsultant")}</DialogTitle>
          <DialogDescription>{t("detail.getDeeperInsightsFromASpecializedPerspective")}</DialogDescription>
        </DialogHeader>

        <div role="region" aria-label={t("detail.consultantDirectory")} className="@container min-h-0 min-w-0 overflow-y-auto px-6 py-4">
          <ConsultantOptionGroup
            aria-label={t("detail.aiConsultantLabel")}
            value={selected}
            onValueChange={(value) => {
              setSelected(value);
              setError(false);
            }}
            className="min-w-0 space-y-6"
          >
            {directory.map((group) => <ConsultantDirectoryGroup key={group.title} {...group} title={t(group.title)} />)}
          </ConsultantOptionGroup>
        </div>

        <DialogFooter className="flex-row flex-wrap items-center justify-between gap-3 border-t px-6 py-4 sm:justify-between">
          <div className="min-w-0 text-xs text-muted-foreground">
            <div role="status">
              {consultant ? (
                <>
                  <p className="font-medium text-foreground">{consultant.name} {t("detail.selected")}</p>
                  <p>{consultant.role}</p>
                </>
              ) : <p>{t("detail.selectAConsultantToContinue")}</p>}
            </div>
            {error && <p role="alert" className="mt-1 text-destructive">{t("detail.couldNotStartTheReportTryAgain")}</p>}
          </div>
          <div className="ml-auto flex flex-wrap justify-end gap-2">
            <Button type="button" variant="ghost" size="compact" onClick={onClose}>{t("common.cancel")}</Button>
            <Button type="button" size="compact" disabled={!consultant} onClick={submit}>
              <Sparkles aria-hidden className="size-4" /> {t("detail.generateReport")}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
