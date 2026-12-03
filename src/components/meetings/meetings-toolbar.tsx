"use client";
import {
  ArrowDownWideNarrow,
  ArrowUpWideNarrow,
  ChevronDown,
  CircleDot,
  FolderClosed,
  Search,
  UsersRound,
  X,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useWorkspace } from "@/providers/workspace";
import { people } from "@/data/demo";
import { statuses } from "@/types";

export const defaultFilters = {
  query: "",
  folder: "",
  person: "",
  status: "",
  sort: "newest",
};
export type Filters = typeof defaultFilters;
function Choice({
  name,
  icon: Icon,
  value,
  choices,
  change,
  sort = false,
}: {
  name: string;
  icon: LucideIcon;
  value: string;
  choices: { id: string; name: string }[];
  change: (id: string) => void;
  sort?: boolean;
}) {
  const selected = choices.find((c) => c.id === value);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          aria-label={name + (selected ? ": " + selected.name : "")}
          className={
            "max-w-full text-[13px] font-normal shadow-none " +
            (value && !sort ? "bg-accent" : "")
          }
        >
          <Icon className="size-3.5 text-muted-foreground" />
          <span className="truncate">{selected?.name ?? name}</span>
          <ChevronDown className="size-3 text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align={sort ? "end" : "start"}
        className="max-w-[85vw]"
      >
        <DropdownMenuRadioGroup value={value} onValueChange={change}>
          {!sort && (
            <DropdownMenuRadioItem value="">
              All {name.toLowerCase()}
              {name === "Status" ? "es" : name === "Folder" ? "s" : ""}
            </DropdownMenuRadioItem>
          )}
          {choices.map((c) => (
            <DropdownMenuRadioItem key={c.id} value={c.id}>
              {c.name}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
export function MeetingsToolbar({
  value,
  change,
  scoped,
}: {
  value: Filters;
  change: (next: Filters) => void;
  scoped: boolean;
}) {
  const { data } = useWorkspace();
  const set = (key: keyof Filters, v: string) => change({ ...value, [key]: v });
  return (
    <div className="flex flex-wrap items-center gap-2">
      <label className="relative min-w-40 flex-1 max-sm:basis-full">
        <Search className="pointer-events-none absolute top-2.5 left-3 size-3.5 text-muted-foreground" />
        <Input
          aria-label="Search meetings"
          placeholder="Search meetings…"
          className="h-8 pl-8 text-[13px] shadow-none md:text-[13px]"
          value={value.query}
          onChange={(e) => set("query", e.target.value)}
        />
      </label>
      {!scoped && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              className="text-[13px] font-normal"
            >
              <FolderClosed className="size-3.5" />
              Collections
              {value.folder ? " (" + value.folder.split(",").length + ")" : ""}
              <ChevronDown className="size-3" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            {data.collections.map((c) => (
              <DropdownMenuCheckboxItem
                key={c.id}
                onSelect={(event) => event.preventDefault()}
                checked={value.folder.split(",").includes(c.id)}
                onCheckedChange={(checked) => {
                  const ids = value.folder.split(",").filter(Boolean);
                  set(
                    "folder",
                    (checked
                      ? [...ids, c.id]
                      : ids.filter((id) => id !== c.id)
                    ).join(","),
                  );
                }}
              >
                {c.name}
              </DropdownMenuCheckboxItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
      <Choice
        name="Participants"
        icon={UsersRound}
        value={value.person}
        choices={people}
        change={(v) => set("person", v)}
      />
      <Choice
        name="Status"
        icon={CircleDot}
        value={value.status}
        choices={statuses.map((s) => ({ id: s, name: s }))}
        change={(v) => set("status", v)}
      />
      <div className="ml-auto">
        <Choice
          name="Sort by date"
          sort
          icon={
            value.sort === "newest" ? ArrowDownWideNarrow : ArrowUpWideNarrow
          }
          value={value.sort}
          choices={[
            { id: "newest", name: "Newest first" },
            { id: "oldest", name: "Oldest first" },
          ]}
          change={(v) => set("sort", v)}
        />
      </div>
      {(value.query || value.person || value.folder || value.status) && (
        <Button
          variant="ghost"
          size="sm"
          className="text-[13px]"
          onClick={() => change({ ...defaultFilters, sort: value.sort })}
        >
          <X className="size-3.5" />
          Clear filters
        </Button>
      )}
    </div>
  );
}
