import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export const citationActionClass =
  "bg-muted text-foreground shadow-none has-[>svg]:px-3 hover:bg-[color-mix(in_oklab,var(--muted),var(--foreground)_6%)] active:bg-[color-mix(in_oklab,var(--muted),var(--foreground)_10%)]";

export function BackToSummaryButton({ onClick }: { onClick: () => void }) {
  return (
    <Button
      type="button"
      size="compact"
      variant="secondary"
      className={citationActionClass}
      onClick={onClick}
    >
      <ArrowLeft aria-hidden className="size-4" />
      Back to summary
    </Button>
  );
}

export type CitationOrigin = { citationId: string; blockId: string };
export type CitationReadingPosition = CitationOrigin & {
  scrollTop: number;
  offset: number;
};

function citationElement(container: HTMLElement, citationId: string) {
  return container.querySelector<HTMLElement>(
    `[data-summary-citation="${CSS.escape(citationId)}"]`,
  );
}

export function captureCitationPosition(
  container: HTMLElement,
  origin: CitationOrigin,
): CitationReadingPosition {
  const citation = citationElement(container, origin.citationId);
  return {
    ...origin,
    scrollTop: container.scrollTop,
    offset: citation ? citation.getBoundingClientRect().top - container.getBoundingClientRect().top : 0,
  };
}

export function restoreCitationPosition(
  container: HTMLElement,
  position: CitationReadingPosition,
) {
  const citation = citationElement(container, position.citationId);
  const block = citation?.closest<HTMLElement>("[data-summary-block]") ??
    container.querySelector<HTMLElement>(
      `[data-summary-block="${CSS.escape(position.blockId)}"]`,
    );
  const anchor = citation ?? block;
  let top = position.scrollTop;
  if (anchor) {
    const bounds = anchor.getBoundingClientRect();
    const offset = Math.min(
      Math.max(position.offset, 0),
      Math.max(0, container.clientHeight - Math.min(bounds.height, 32)),
    );
    top = container.scrollTop + bounds.top - container.getBoundingClientRect().top - offset;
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
