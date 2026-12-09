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
import { ActiveMeetingFilters, MobileMeetingFilters, toggleFolder } from "./mobile-meeting-filters";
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
const statusChoices = statuses.map(status => ({ id: status, name: status }));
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
          size="compact"
          aria-label={name + (selected ? ": " + selected.name : "")}
          className={
            "max-w-full shadow-none " + (sort
              ? "@max-xl/filters:border-transparent @max-xl/filters:bg-transparent @max-xl/filters:hover:bg-muted"
              : value ? "bg-accent" : "")
          }
        >
          <Icon className="text-muted-foreground" />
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
  collections,
}: {
  value: Filters;
  change: (next: Filters) => void;
  scoped: boolean;
  collections: { id: string; name: string }[];
}) {
  const apply = (selection: Pick<Filters, "folder" | "person" | "status">) => change({ ...value, ...selection });
  const set = (key: keyof Filters, v: string) => change({ ...value, [key]: v });
  return (
    <div className="@container/filters">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-0 flex-1 @max-xl/filters:basis-full @xl/filters:min-w-40">
          <Search className="pointer-events-none absolute top-2.5 left-3 size-3.5 text-muted-foreground" />
          <Input
            aria-label="Search meetings"
            placeholder="Search meetings…"
            className="h-8 pl-8 @max-xl/filters:pr-8 text-[13px] shadow-none md:text-[13px]"
            value={value.query}
            onChange={(e) => set("query", e.target.value)}
          />
          {value.query && <button type="button" aria-label="Clear search" onClick={() => set("query", "")}
            className="absolute inset-y-0 right-0 flex w-8 items-center justify-center text-muted-foreground @xl/filters:hidden"><X className="size-4" /></button>}
        </div>
        <MobileMeetingFilters value={value} collections={collections} participants={people} statuses={statusChoices} scoped={scoped} apply={apply} />
        <div className="hidden @xl/filters:contents">
          {!scoped && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="compact">
                  <FolderClosed />
                  Collections
                  {value.folder ? " (" + value.folder.split(",").length + ")" : ""}
                  <ChevronDown className="size-3" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                {collections.map((c) => (
                  <DropdownMenuCheckboxItem
                    key={c.id}
                    onSelect={(event) => event.preventDefault()}
                    checked={value.folder.split(",").includes(c.id)}
                    onCheckedChange={checked => set("folder", toggleFolder(value.folder, c.id, checked === true))}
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
            choices={statusChoices}
            change={(v) => set("status", v)}
          />
        </div>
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
            size="compact"
            className="@max-xl/filters:hidden"
            onClick={() => change({ ...defaultFilters, sort: value.sort })}
          >
            <X />
            Clear filters
          </Button>
        )}
        <ActiveMeetingFilters value={value} collections={scoped ? [] : collections} participants={people} apply={apply} />
      </div>
    </div>
  );
}
