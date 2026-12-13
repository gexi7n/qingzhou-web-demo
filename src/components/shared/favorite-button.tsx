"use client";

import { useLocale } from "@/providers/locale";
import { Star } from "lucide-react";
import { cn } from "@/lib/utils";
import { IconActionButton } from "./icon-action-button";

export function FavoriteIcon({
  selected = false,
  className,
}: {
  selected?: boolean;
  className?: string;
}) {
  return (
    <Star
      aria-hidden="true"
      className={cn(selected && "fill-current text-favorite-active", className)}
    />
  );
}

export function FavoriteButton({
  selected,
  onClick,
}: {
  selected: boolean;
  onClick: () => void;
}) {
  const { t } = useLocale();
  return (
    <IconActionButton
      label={t(selected ? "detail.removeFavorite" : "detail.addFavorite")}
      aria-pressed={selected}
      onClick={onClick}
    >
      <FavoriteIcon selected={selected} />
    </IconActionButton>
  );
}
