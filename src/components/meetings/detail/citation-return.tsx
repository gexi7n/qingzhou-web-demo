import { useLocale } from "@/providers/locale";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export const citationActionClass =
  "bg-muted text-foreground shadow-none has-[>svg]:px-3 hover:bg-[color-mix(in_oklab,var(--muted),var(--foreground)_6%)] active:bg-[color-mix(in_oklab,var(--muted),var(--foreground)_10%)]";

const returnLabels = {
  summary: "detail.backToSummary",
  "action-items": "detail.backToActionItems",
  "consultant-report": "detail.backToReport",
} as const;
export type SourceOriginType = keyof typeof returnLabels;

export function SourceReturnButton({ origin, onClick }: { origin: SourceOriginType; onClick: () => void }) {
  const { t } = useLocale();
  return (
    <Button
      type="button"
      size="compact"
      variant="secondary"
      className={citationActionClass}
      onClick={onClick}
    >
      <ArrowLeft aria-hidden className="size-4" />
      {t(returnLabels[origin])}
    </Button>
  );
}

export type CitationOrigin = { citationId: string; blockId: string };
export type ActionItemsView = { filter: "all" | "open" | "completed"; expanded: boolean };
export type ActionSourceOrigin = {
  type: "action-items";
  itemId: string;
  referenceId: string;
  view: ActionItemsView;
};
export type ReportSourceOrigin = { type: "consultant-report"; reportId: string } & CitationOrigin;
export type SourceOrigin = ({ type: "summary" } & CitationOrigin) | ActionSourceOrigin | ReportSourceOrigin;
export type SourceReadingPosition = SourceOrigin & {
  scrollTop: number;
  offset: number;
};

function sourceDocument(container: HTMLElement, origin: SourceOrigin) {
  return origin.type === "consultant-report"
    ? container.querySelector<HTMLElement>('[data-report-document="' + CSS.escape(origin.reportId) + '"]')
    : container;
}

function citationElement(container: HTMLElement, origin: Exclude<SourceOrigin, ActionSourceOrigin>) {
  const attribute = origin.type === "summary" ? "data-summary-citation" : "data-report-citation";
  return sourceDocument(container, origin)?.querySelector<HTMLElement>(
    `[${attribute}="${CSS.escape(origin.citationId)}"]`,
  );
}

function actionItemElement(container: HTMLElement, itemId: string) {
  return container.querySelector<HTMLElement>("#" + CSS.escape("action-" + itemId));
}

export function captureSourcePosition(
  container: HTMLElement,
  origin: SourceOrigin,
): SourceReadingPosition {
  const anchor = origin.type === "action-items"
    ? actionItemElement(container, origin.itemId)
    : citationElement(container, origin);
  return {
    ...origin,
    scrollTop: container.scrollTop,
    offset: anchor ? anchor.getBoundingClientRect().top - container.getBoundingClientRect().top : 0,
  };
}

export function restoreSourcePosition(
  container: HTMLElement,
  position: SourceReadingPosition,
) {
  const scope = sourceDocument(container, position);
  if (!scope) return;
  const citation = position.type === "action-items" ? null : citationElement(container, position);
  const block = position.type !== "action-items"
    ? citation?.closest<HTMLElement>("[data-summary-block]") ??
      scope.querySelector<HTMLElement>(`[data-summary-block="${CSS.escape(position.blockId)}"]`)
    : actionItemElement(container, position.itemId);
  const anchor = citation ?? block;
  let top = position.scrollTop;
  if (anchor) {
    const bounds = anchor.getBoundingClientRect();
    const inset = position.type === "consultant-report"
      ? scope.querySelector("[data-report-toolbar]")?.getBoundingClientRect().height ?? 0
      : 0;
    const offset = Math.min(
      Math.max(position.offset, inset),
      Math.max(0, container.clientHeight - Math.min(bounds.height, 32)),
    );
    const anchorTop = container.scrollTop + bounds.top - container.getBoundingClientRect().top;
    const visibleAtSavedPosition = anchorTop >= top &&
      anchorTop + Math.min(bounds.height, 32) <= top + container.clientHeight;
    if (position.type !== "action-items" || !visibleAtSavedPosition) top = anchorTop - offset;
  }

  container.scrollTo({ top, behavior: "instant" });
  if (block) {
    block.focus({ preventScroll: true });
    const color = "var(--ai-soft-bg)";
    block.animate(
      [{ backgroundColor: color }, { backgroundColor: color, offset: 0.8 }, { backgroundColor: "transparent" }],
      {
        duration: 1500,
        easing: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "steps(1, end)"
          : "ease-out",
      },
    );
  }
}
