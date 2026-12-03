import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";

import { ParticipantAvatars } from "../participant-avatars";

type Participant = { id: string; name: string; avatar?: string | null };

function ParticipantAvatar({ name, avatar }: Participant) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("");

  return (
    <Avatar aria-hidden="true" className="size-5">
      {avatar && <AvatarImage src={avatar} alt="" />}
      <AvatarFallback className="text-[9px]">{initials}</AvatarFallback>
    </Avatar>
  );
}

export function MeetingParticipants({
  participants,
}: {
  participants: Participant[];
}) {
  const count = participants.length;
  const label = count === 1 ? "1 participant" : count + " participants";
  if (!count) return <span>{label}</span>;

  return (
    <Popover>
      <div className="relative inline-flex items-center gap-2">
        <ParticipantAvatars ids={participants.map(({ id }) => id)} decorative />
        <PopoverTrigger asChild>
          <button
            type="button"
            className="rounded-sm hover:text-foreground after:absolute after:inset-0"
          >
            {label}
          </button>
        </PopoverTrigger>
      </div>
      <PopoverContent
        aria-label="Participants"
        align="start"
        sideOffset={8}
        className="w-56 space-y-2 p-3"
      >
        <PopoverTitle>Participants</PopoverTitle>
        <ul className="max-h-56 space-y-2 overflow-y-auto">
          {participants.map((participant) => (
            <li
              key={participant.id}
              className="flex items-center gap-2 text-sm"
            >
              <ParticipantAvatar {...participant} />
              <span className="min-w-0 break-words">{participant.name}</span>
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  );
}
