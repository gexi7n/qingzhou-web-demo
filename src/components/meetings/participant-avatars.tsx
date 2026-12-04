"use client";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { useWorkspace } from "@/providers/workspace";

export function ParticipantAvatar({
  name,
  tone,
  avatar,
  size = "group",
}: {
  name: string;
  tone?: number;
  avatar?: string | null;
  size?: "group" | "segment" | "task";
}) {
  const initials = name
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .join("");
  return (
    <Avatar
      aria-hidden="true"
      data-tone={tone}
      className={
        size === "segment"
          ? "size-7 shrink-0"
          : size === "task"
            ? "size-5 shrink-0"
            : "size-[18px] border-2 border-card"
      }
    >
      {avatar && <AvatarImage src={avatar} alt="" />}
      <AvatarFallback
        className={cn(
          size !== "group"
            ? "text-[10px] font-medium"
            : "text-[9px] font-semibold",
          tone !== undefined && "bg-(--wash) text-(--ink)",
        )}
      >
        {initials}
      </AvatarFallback>
    </Avatar>
  );
}

export function ParticipantAvatars({
  ids,
  decorative = false,
}: {
  ids: string[];
  decorative?: boolean;
}) {
  const { data } = useWorkspace();
  const members = ids.flatMap((id) =>
    data.people.filter((person) => person.id === id),
  );
  return (
    <ParticipantAvatarGroup participants={members} decorative={decorative} />
  );
}

export function ParticipantAvatarGroup({
  participants: members,
  decorative = false,
}: {
  participants: ({ id: string } & Parameters<typeof ParticipantAvatar>[0])[];
  decorative?: boolean;
}) {
  const names = members.map((person) => person.name).join(", ");

  return (
    <span
      aria-hidden={decorative || undefined}
      aria-label={decorative ? undefined : names}
      title={names}
      className="inline-flex shrink-0 items-center -space-x-0.5"
    >
      {members.slice(0, 3).map((person) => (
        <ParticipantAvatar key={person.id} {...person} />
      ))}
      {members.length > 3 && (
        <span
          aria-hidden="true"
          className="flex size-[18px] items-center justify-center rounded-full border-2 border-card bg-muted text-[8px] font-medium text-muted-foreground"
        >
          +{members.length - 3}
        </span>
      )}
    </span>
  );
}
