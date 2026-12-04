"use client";
import { useState } from "react";
import Link from "next/link";
import { LibraryBig, Users, Shapes, Plus, Pencil, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/layout/page-layout";
import { FavoriteIcon } from "@/components/shared/favorite-button";
import { IconActionButton } from "@/components/shared/icon-action-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useWorkspace } from "@/providers/workspace";
import { EditDialog, ConfirmDialog } from "@/components/shared/edit-dialog";
import type { Collection } from "@/types";
export function CollectionsPage() {
  const { data, update, ready } = useWorkspace();
  const [query, setQuery] = useState("");
  const [edit, setEdit] = useState<Collection | "new" | null>(null);
  const [remove, setRemove] = useState<Collection | null>(null);
  const filtered = data.collections.filter((c) =>
    c.name.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <>
      <PageHeader
        title="Collections"
        actions={
          <Button onClick={() => setEdit("new")}>
            <Plus />
            New Collection
          </Button>
        }
      />
      <div className="space-y-6">
        <section>
          <h2 className="mb-3 text-sm font-medium">Smart Lists</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              {
                id: "favorites",
                name: "Favorites",
                icon: FavoriteIcon,
                count: data.meetings.filter((m) => m.isFavorite).length,
              },
              {
                id: "people",
                name: "People",
                icon: Users,
                count: data.people.length,
              },
              {
                id: "entities",
                name: "Entities",
                icon: Shapes,
                count: data.entities.length,
              },
            ].map(({ id, name, icon: Icon, count }) => (
              <Link
                key={id}
                href={"/collections/" + id}
                className="flex items-center gap-3 rounded-lg border p-4 hover:bg-accent"
              >
                <Icon className="size-5 text-muted-foreground" />
                <span>{name}</span>
                <span className="ml-auto text-sm text-muted-foreground">
                  {count}
                </span>
              </Link>
            ))}
          </div>
        </section>
        <section>
          <h2 className="mb-3 text-sm font-medium">
            My Collections · {data.collections.length}
          </h2>
          <Input
            aria-label="Search collections"
            placeholder="Search collections…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="mb-4"
          />
          <div className="divide-y rounded-lg border">
            {filtered.map((c) => (
              <div key={c.id} className="flex items-center gap-3 p-4">
                <LibraryBig
                  data-tone={c.tone}
                  className="size-5 shrink-0 text-(--ink)"
                />
                <Link
                  href={"/collections/" + c.id}
                  className="min-w-0 flex-1 hover:underline"
                >
                  <span className="block truncate font-medium">{c.name}</span>
                  <span className="text-xs text-muted-foreground">
                    {
                      data.memberships.filter((x) => x.collectionId === c.id)
                        .length
                    }{" "}
                    meetings
                  </span>
                </Link>
                <IconActionButton
                  label={"Rename " + c.name}
                  onClick={() => setEdit(c)}
                >
                  <Pencil />
                </IconActionButton>
                <IconActionButton
                  label={"Delete " + c.name}
                  onClick={() => setRemove(c)}
                >
                  <Trash2 />
                </IconActionButton>
              </div>
            ))}
            {ready && !filtered.length && (
              <p className="p-8 text-center text-sm text-muted-foreground">
                {query
                  ? "No matching collections."
                  : "Create your first collection."}
              </p>
            )}
          </div>
        </section>
      </div>
      {edit && (
        <EditDialog
          title={edit === "new" ? "New Collection" : "Rename Collection"}
          description="Organize related meetings together."
          label="Collection name"
          initial={edit === "new" ? "" : edit.name}
          action={edit === "new" ? "Create" : "Save changes"}
          close={() => setEdit(null)}
          onSave={(name) => {
            const now = new Date().toISOString();
            update((d) => ({
              ...d,
              collections:
                edit === "new"
                  ? [
                      ...d.collections,
                      {
                        id: crypto.randomUUID(),
                        name,
                        description: "",
                        tone: d.collections.length % 5,
                        coverType: "preset",
                        cover: "preset-" + (d.collections.length % 5),
                        createdAt: now,
                        updatedAt: now,
                      },
                    ]
                  : d.collections.map((c) =>
                      c.id === edit.id ? { ...c, name, updatedAt: now } : c,
                    ),
            }));
          }}
        />
      )}
      {remove && (
        <ConfirmDialog
          title="Delete Collection?"
          description="The meetings in this collection will remain in your workspace."
          action="Delete collection"
          close={() => setRemove(null)}
          onConfirm={() =>
            update((d) => ({
              ...d,
              collections: d.collections.filter((c) => c.id !== remove.id),
              memberships: d.memberships.filter(
                (x) => x.collectionId !== remove.id,
              ),
            }))
          }
        />
      )}
    </>
  );
}
export function AssociationList({ kind }: { kind: "people" | "entities" }) {
  const { data } = useWorkspace();
  const items = data[kind];
  return (
    <div className="space-y-5">
      <Link
        className="text-sm text-muted-foreground hover:underline"
        href="/collections"
      >
        Back to Collections
      </Link>
      <h1 className="text-3xl font-semibold capitalize">{kind}</h1>
      <div className="divide-y rounded-lg border">
        {items.map((item) => (
          <Link
            key={item.id}
            href={"/collections/" + kind + "/" + item.id}
            className="flex items-center justify-between p-4 hover:bg-accent"
          >
            <span>{item.name}</span>
            <span className="text-sm text-muted-foreground">
              {
                data.meetings.filter((m) =>
                  kind === "people"
                    ? m.participants.includes(item.id)
                    : m.entityIds?.includes(item.id),
                ).length
              }{" "}
              meetings
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
