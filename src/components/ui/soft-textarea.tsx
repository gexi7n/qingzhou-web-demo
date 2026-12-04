import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

const textLayout =
  "col-start-1 row-start-1 min-w-0 whitespace-pre-wrap break-words rounded-[6px] border border-transparent px-3 py-2 text-sm leading-[1.7]";

export function SoftTextarea({
  value,
  className,
  ...props
}: Omit<ComponentProps<"textarea">, "defaultValue" | "value" | "rows"> & {
  value: string;
}) {
  return (
    <div className="grid w-full min-w-0 text-foreground">
      <div aria-hidden="true" className={cn(textLayout, "invisible")}>
        {value + "\u200b"}
      </div>
      <textarea
        {...props}
        rows={1}
        value={value}
        className={cn(
          textLayout,
          "w-full resize-none overflow-hidden bg-muted [box-shadow:none] outline-none hover:bg-[color-mix(in_oklab,var(--muted),var(--foreground)_4%)] focus:border-ring focus:bg-muted focus-visible:outline-none forced-colors:focus:border-[Highlight]",
          className,
        )}
      />
    </div>
  );
}
