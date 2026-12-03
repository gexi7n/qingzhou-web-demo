import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { people } from "@/data/demo";

export function ParticipantAvatars({
  ids,
  decorative = false,
}: {
  ids: string[];
  decorative?: boolean;
}) {
  const members = ids.flatMap((id) => people.filter((p) => p.id === id));
  const names = members.map((p) => p.name).join(", ");
  return (
    <span
      aria-hidden={decorative || undefined}
      aria-label={decorative ? undefined : names}
      title={names}
      className="inline-flex shrink-0 items-center -space-x-0.5"
    >
      {members.slice(0, 3).map((p) => (
        <Avatar
          key={p.id}
          data-tone={p.tone}
          className="size-[18px] border-2 border-card"
        >
          <AvatarFallback className="bg-(--wash) text-[9px] font-semibold text-(--ink)">
            {p.name
              .split(" ")
              .map((n) => n[0])
              .join("")}
          </AvatarFallback>
        </Avatar>
      ))}
      {members.length > 3 && (
        <span className="flex size-[18px] items-center justify-center rounded-full border-2 border-card bg-muted text-[8px] font-medium text-muted-foreground">
          +{members.length - 3}
        </span>
      )}
    </span>
  );
}
