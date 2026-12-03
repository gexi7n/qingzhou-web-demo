"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useWorkspace } from "@/providers/workspace";
import { EditDialog, ConfirmDialog } from "@/components/shared/edit-dialog";
import { ConversationView } from "./conversation-view";
import type { Conversation } from "@/types";
export function ChatsPage({
  id,
  draftKey = "",
}: {
  id?: string;
  draftKey?: string;
}) {
  const { data, update } = useWorkspace();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [edit, setEdit] = useState<Conversation | null>(null);
  const [remove, setRemove] = useState<Conversation | null>(null);
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-semibold">AI Chats</h1>
        <Button
          variant="outline"
          onClick={() => router.push("/chat?new=" + Date.now())}
        >
          <Plus />
          New Chat
        </Button>
      </div>
      <div className="grid min-h-[520px] gap-6 lg:grid-cols-[230px_minmax(0,1fr)]">
        <section>
          <h2 className="mb-3 text-sm font-medium">Chat History</h2>
          <Input
            aria-label="Search chats"
            placeholder="Search chats…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="mb-3"
          />
          <div className="max-h-[480px] space-y-1 overflow-y-auto">
            {[...data.conversations]
              .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
              .filter((c) =>
                c.title.toLowerCase().includes(query.toLowerCase()),
              )
              .map((c) => (
                <div
                  key={c.id}
                  className={
                    "flex items-center gap-1 rounded-md p-1 " +
                    (id === c.id ? "bg-accent" : "hover:bg-muted")
                  }
                >
                  <Link
                    href={"/chat/" + c.id}
                    title={c.title}
                    className="min-w-0 flex-1 truncate p-2 text-sm"
                  >
                    {c.title}
                  </Link>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    aria-label={"Rename " + c.title}
                    onClick={() => setEdit(c)}
                  >
                    <Pencil />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    aria-label={"Delete " + c.title}
                    onClick={() => setRemove(c)}
                  >
                    <Trash2 />
                  </Button>
                </div>
              ))}
          </div>
        </section>
        <section className="flex max-h-[650px] min-h-[420px] min-w-0 flex-col rounded-lg border p-4">
          <ConversationView
            key={id ?? draftKey}
            id={id}
            onCreated={(newId) => router.replace("/chat/" + newId)}
          />
        </section>
      </div>
      {edit && (
        <EditDialog
          title="Rename conversation"
          description="Update the title in your chat history."
          label="Title"
          initial={edit.title}
          action="Save changes"
          close={() => setEdit(null)}
          onSave={(title) =>
            update((d) => ({
              ...d,
              conversations: d.conversations.map((c) =>
                c.id === edit.id
                  ? { ...c, title, updatedAt: new Date().toISOString() }
                  : c,
              ),
            }))
          }
        />
      )}
      {remove && (
        <ConfirmDialog
          title="Delete conversation?"
          description="This conversation will be removed from your local history."
          action="Delete conversation"
          close={() => setRemove(null)}
          onConfirm={() => {
            update((d) => ({
              ...d,
              conversations: d.conversations.filter((c) => c.id !== remove.id),
            }));
            if (id === remove.id) router.push("/chat");
          }}
        />
      )}
    </div>
  );
}
