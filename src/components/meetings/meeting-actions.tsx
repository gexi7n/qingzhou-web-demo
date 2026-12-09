"use client";
import { useRef, useState } from "react";
import {
  Copy,
  Ellipsis,
  Download,
  LibraryBig,
  Pencil,
  Share2,
  Trash2,
} from "lucide-react";
import type { Meeting } from "@/types";
import { useWorkspace } from "@/providers/workspace";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { EditDialog, ConfirmDialog } from "@/components/shared/edit-dialog";
import { IconActionButton } from "@/components/shared/icon-action-button";
import { FavoriteIcon } from "@/components/shared/favorite-button";

export function MeetingActions({
  meeting,
  detail,
}: {
  meeting: Meeting;
  detail?: {
    onExport?: (trigger: HTMLButtonElement | null) => void;
    onDelete: () => void;
    beforeDelete?: (proceed: () => void) => void;
  };
}) {
  const { data, update, notify } = useWorkspace();
  const [dialog, setDialog] = useState<
    "rename" | "delete" | "share" | "collections" | null
  >(null);
  const close = () => setDialog(null);
  const menuTrigger = useRef<HTMLButtonElement>(null);
  const openingExport = useRef(false);
  function change(patch: Partial<Meeting>) {
    update((d) => ({
      ...d,
      meetings: d.meetings.map((m) =>
        m.id === meeting.id ? { ...m, ...patch } : m,
      ),
    }));
  }
  const url =
    dialog === "share"
      ? window.location.origin + "/meetings/" + meeting.id + "?demo=1"
      : "";
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <IconActionButton
            ref={menuTrigger}
            className="relative z-10 text-muted-foreground"
            label={detail ? "More actions" : "Actions for " + meeting.title}
            tooltip="More actions"
          >
            <Ellipsis />
          </IconActionButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-44" onCloseAutoFocus={event => {
          if (openingExport.current) event.preventDefault();
          openingExport.current = false;
        }}>
          <DropdownMenuItem onSelect={() => setDialog("rename")}>
            <Pencil />
            Rename
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setDialog("collections")}>
            <LibraryBig />
            Add to collections
          </DropdownMenuItem>
          {!detail && (
            <>
              <DropdownMenuItem
                onSelect={() => change({ isFavorite: !meeting.isFavorite })}
              >
                <FavoriteIcon selected={!!meeting.isFavorite} />
                {meeting.isFavorite
                  ? "Remove from Favorites"
                  : "Add to Favorites"}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setDialog("share")}>
                <Share2 />
                Share
              </DropdownMenuItem>
            </>
          )}
          {detail?.onExport && (
            <DropdownMenuItem onSelect={() => {
              openingExport.current = true;
              detail.onExport?.(menuTrigger.current);
            }}>
              <Download />
              Export meeting
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            onSelect={() => {
              const confirm = () => setDialog("delete");
              if (detail?.beforeDelete) detail.beforeDelete(confirm);
              else confirm();
            }}
          >
            <Trash2 />
            {detail ? "Delete meeting" : "Delete"}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {dialog === "collections" && (
        <Dialog open onOpenChange={(open) => !open && close()}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add to collections</DialogTitle>
              <DialogDescription>
                Select all collections for this meeting. Changes save
                immediately.
              </DialogDescription>
            </DialogHeader>
            <div className="max-h-72 space-y-3 overflow-y-auto">
              {data.collections.map((c) => (
                <label key={c.id} className="flex items-center gap-3 text-sm">
                  <input
                    type="checkbox"
                    checked={data.memberships.some(
                      (x) =>
                        x.collectionId === c.id && x.meetingId === meeting.id,
                    )}
                    onChange={(e) =>
                      update((d) => ({
                        ...d,
                        memberships: e.target.checked
                          ? [
                              ...d.memberships,
                              {
                                collectionId: c.id,
                                meetingId: meeting.id,
                                addedAt: new Date().toISOString(),
                              },
                            ]
                          : d.memberships.filter(
                              (x) =>
                                !(
                                  x.meetingId === meeting.id &&
                                  x.collectionId === c.id
                                ),
                            ),
                      }))
                    }
                  />
                  {c.name}
                </label>
              ))}
            </div>
            <Button onClick={close}>Done</Button>
          </DialogContent>
        </Dialog>
      )}
      {dialog === "rename" && (
        <EditDialog
          title="Rename meeting"
          label="Meeting title"
          description="Update the title in your workspace."
          initial={meeting.title}
          action="Save changes"
          close={close}
          onSave={(title) => change({ title })}
        />
      )}
      {dialog === "delete" && (
        <ConfirmDialog
          title="Delete meeting?"
          description={
            "“" + meeting.title + "” will be removed from this workspace."
          }
          action="Delete meeting"
          close={close}
          onConfirm={() => {
            update((d) => ({
              ...d,
              meetings: d.meetings.filter((m) => m.id !== meeting.id),
            }));
            detail?.onDelete();
          }}
        />
      )}
      {dialog === "share" && (
        <Dialog open onOpenChange={(open) => !open && close()}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Share meeting</DialogTitle>
              <DialogDescription>
                This demo link opens the meeting in this browser’s local
                workspace.
              </DialogDescription>
            </DialogHeader>
            <Input
              readOnly
              aria-label="Demo link"
              value={url}
              onFocus={(e) => e.target.select()}
            />
            <Button
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(url);
                  notify("Demo link copied.");
                } catch {
                  notify("Select the demo link and copy it manually.");
                }
              }}
            >
              <Copy />
              Copy link
            </Button>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
