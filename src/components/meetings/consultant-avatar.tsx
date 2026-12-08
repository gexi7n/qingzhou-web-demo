"use client";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

const visuals: Record<string, { asset: string; fallback: string } | undefined> = {
  lisa: { asset: "lisa.webp", fallback: "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200" },
  wayne: { asset: "wayne.webp", fallback: "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200" },
  tony: { asset: "tony.webp", fallback: "bg-rose-100 text-rose-900 dark:bg-rose-950 dark:text-rose-200" },
  lee: { asset: "lee.webp", fallback: "bg-stone-100 text-stone-800 dark:bg-stone-800 dark:text-stone-100" },
  yan: { asset: "yan.webp", fallback: "bg-cyan-100 text-cyan-900 dark:bg-cyan-950 dark:text-cyan-200" },
  peter: { asset: "peter.webp", fallback: "bg-violet-100 text-violet-900 dark:bg-violet-950 dark:text-violet-200" },
};

const sizes = {
  20: "size-5",
  24: "size-6",
  32: "size-8",
  40: "size-10",
  48: "size-12",
};

export function ConsultantAvatar({
  consultantId,
  size = 32,
}: {
  consultantId?: string;
  size?: keyof typeof sizes;
}) {
  const visual = consultantId && Object.hasOwn(visuals, consultantId) ? visuals[consultantId] : undefined;
  return (
    <Avatar aria-hidden="true" className={sizes[size]}>
      {visual && (
        <AvatarImage
          src={"/images/consultants/" + visual.asset}
          alt=""
          className="object-cover object-center"
        />
      )}
      <AvatarFallback className={cn("font-medium", size <= 24 && "text-xs", visual?.fallback)}>
        {consultantId?.[0]?.toUpperCase() ?? "?"}
      </AvatarFallback>
    </Avatar>
  );
}
