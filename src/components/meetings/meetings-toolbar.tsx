"use client";
import { meetingStatusKeys } from "@/lib/i18n/messages";
import { useLocale } from "@/providers/locale";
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

export function ToolbarChoice({
  name,
  icon: Icon,
  value,
  choices,
  change,
  all,
  sort = false,
}: {
  name: string;
  icon: LucideIcon;
  value: string;
  choices: { id: string; name: string }[];
  change: (id: string) => void;
  all?: string;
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
              {all}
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
  participants = people,
  collections,
}: {
  value: Filters;
  change: (next: Filters) => void;
  scoped: boolean;
  participants?: { id: string; name: string }[];
  collections: { id: string; name: string }[];
}) {
  const { t } = useLocale();
  const statusChoices = statuses.map(status => ({ id: status, name: t(meetingStatusKeys[status]) }));
  const apply = (selection: Pick<Filters, "folder" | "person" | "status">) => change({ ...value, ...selection });
  const set = (key: keyof Filters, v: string) => change({ ...value, [key]: v });
  return (
    <div className="@container/filters">
      <div className="flex flex-wrap items-center gap-2">
        <ToolbarSearch label={t("list.search")} placeholder={t("search.placeholder")} query={value.query} change={query=>set("query",query)}/>
        <MobileMeetingFilters value={value} collections={collections} participants={participants} statuses={statusChoices} scoped={scoped} apply={apply} />
        <div className="hidden @xl/filters:contents">
          {!scoped && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="compact">
                  <FolderClosed />
                  {t("nav.collections")}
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
          <ToolbarChoice
            all={t("filter.allPeople")}
            name={t("filter.people")}
            icon={UsersRound}
            value={value.person}
            choices={participants}
            change={(v) => set("person", v)}
          />
          <ToolbarChoice
            all={t("filter.allStatuses")}
            name={t("filter.status")}
            icon={CircleDot}
            value={value.status}
            choices={statusChoices}
            change={(v) => set("status", v)}
          />
        </div>
        <div className="ml-auto">
          <ToolbarChoice
            name={t("filter.sort")}
            sort
            icon={
              value.sort === "newest" ? ArrowDownWideNarrow : ArrowUpWideNarrow
            }
            value={value.sort}
            choices={[
              { id: "newest", name: t("filter.newest") },
              { id: "oldest", name: t("filter.oldest") },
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
            {t("filter.clear")}
          </Button>
        )}
        <ActiveMeetingFilters value={value} collections={scoped ? [] : collections} participants={participants} apply={apply} />
      </div>
    </div>
  );
}

export function ToolbarSearch({
  label,
  placeholder,
  query,
  change,
}: {
  label: string;
  placeholder: string;
  query: string;
  change: (query: string) => void;
}) {
  const { t } = useLocale();
  return (
    <div className="relative min-w-0 flex-1 @max-xl/filters:basis-full @xl/filters:min-w-40">
      <Search className="pointer-events-none absolute top-2.5 left-3 size-3.5 text-muted-foreground" />
      <Input
        aria-label={label}
        placeholder={placeholder}
        className="h-8 pl-8 @max-xl/filters:pr-8 text-[13px] shadow-none md:text-[13px]"
        value={query}
        onChange={(e) => change(e.target.value)}
      />
      {query && (
        <button
          type="button"
          aria-label={t("list.clearSearch")}
          onClick={() => change("")}
          className="absolute inset-y-0 right-0 flex w-8 items-center justify-center text-muted-foreground @xl/filters:hidden"
        >
          <X className="size-4" />
        </button>
      )}
    </div>
  );
}
