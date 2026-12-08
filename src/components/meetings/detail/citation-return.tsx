import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export const citationActionClass =
  "bg-muted text-foreground shadow-none has-[>svg]:px-3 hover:bg-[color-mix(in_oklab,var(--muted),var(--foreground)_6%)] active:bg-[color-mix(in_oklab,var(--muted),var(--foreground)_10%)]";

export type SourceOriginType = "summary" | "action-items";

export function SourceReturnButton({ origin, onClick }: { origin: SourceOriginType; onClick: () => void }) {
  return (
    <Button
      type="button"
      size="compact"
      variant="secondary"
      className={citationActionClass}
      onClick={onClick}
    >
      <ArrowLeft aria-hidden className="size-4" />
      {origin === "summary" ? "Back to summary" : "Back to action items"}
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
export type SourceOrigin = ({ type: "summary" } & CitationOrigin) | ActionSourceOrigin;
export type SourceReadingPosition = SourceOrigin & {
  scrollTop: number;
  offset: number;
};

function citationElement(container: HTMLElement, citationId: string) {
  return container.querySelector<HTMLElement>(
    `[data-summary-citation="${CSS.escape(citationId)}"]`,
  );
}

function actionItemElement(container: HTMLElement, itemId: string) {
  return container.querySelector<HTMLElement>("#" + CSS.escape("action-" + itemId));
}

export function captureSourcePosition(
  container: HTMLElement,
  origin: SourceOrigin,
): SourceReadingPosition {
  const anchor = origin.type === "summary"
    ? citationElement(container, origin.citationId)
    : actionItemElement(container, origin.itemId);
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
  const citation = position.type === "summary" ? citationElement(container, position.citationId) : null;
  const block = position.type === "summary"
    ? citation?.closest<HTMLElement>("[data-summary-block]") ??
      container.querySelector<HTMLElement>(`[data-summary-block="${CSS.escape(position.blockId)}"]`)
    : actionItemElement(container, position.itemId);
  const anchor = citation ?? block;
  let top = position.scrollTop;
  if (anchor) {
    const bounds = anchor.getBoundingClientRect();
    const offset = Math.min(
      Math.max(position.offset, 0),
      Math.max(0, container.clientHeight - Math.min(bounds.height, 32)),
    );
    const anchorTop = container.scrollTop + bounds.top - container.getBoundingClientRect().top;
    const visibleAtSavedPosition = anchorTop >= top &&
      anchorTop + Math.min(bounds.height, 32) <= top + container.clientHeight;
    if (position.type === "summary" || !visibleAtSavedPosition) top = anchorTop - offset;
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
