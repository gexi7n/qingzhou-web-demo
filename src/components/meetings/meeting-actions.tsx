"use client";
import { useLocale } from "@/providers/locale";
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
import type { Meeting, CollectionMembership } from "@/types";
import { useWorkspace } from "@/providers/workspace";
import { Button } from "@/components/ui/button";
import { MembershipDialog } from "@/components/collections/membership-dialog";
import { changeMemberships } from "@/lib/workspace-model";
import { useToast } from "@/providers/toast";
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
  collectionId,
}: {
  meeting: Meeting;
  collectionId?: string;
  detail?: {
    onExport?: (trigger: HTMLButtonElement | null) => void;
    onDelete: () => void;
    beforeDelete?: (proceed: () => void) => void;
  };
}) {
  const { t } = useLocale();
  const { update, notify } = useWorkspace();
  const [dialog, setDialog] = useState<
    "rename" | "delete" | "share" | "collections" | null
  >(null);
  const toast = useToast();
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
            label={detail ? t("list.more") : t("list.actions", { title: meeting.title })}
            tooltip={t("list.more")}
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
            {t("list.rename")}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setDialog("collections")}>
            <LibraryBig />
            {t("list.addCollections")}
          </DropdownMenuItem>
          {collectionId && <DropdownMenuItem onSelect={()=>{
            let removed: CollectionMembership | undefined;
            try {
              update(d=>{
                removed=d.memberships.find(p=>p.meetingId===meeting.id && p.collectionId===collectionId);
                return removed?changeMemberships(d,[],[removed]):d;
              },{readLatest:true,requirePersistence:true});
              if (removed) toast(t("membership.removed"),undefined,{label:t("membership.undo"),run:()=>{
                if (!removed) return;
                const pair=removed;
                try {
                  update(d=>changeMemberships(d,[pair],[]),{readLatest:true,requirePersistence:true});
                  removed=undefined;
                  toast(t("list.done"));
                } catch {notify(t("storage.unavailable"))}
              }});
            } catch {notify(t("storage.unavailable"))}
          }}>{t("membership.remove")}</DropdownMenuItem>}
          {!detail && (
            <>
              <DropdownMenuItem
                onSelect={() => change({ isFavorite: !meeting.isFavorite })}
              >
                <FavoriteIcon selected={!!meeting.isFavorite} />
                {meeting.isFavorite
                  ? t("list.unfavorite")
                  : t("list.favorite")}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setDialog("share")}>
                <Share2 />
                {t("list.share")}
              </DropdownMenuItem>
            </>
          )}
          {detail?.onExport && (
            <DropdownMenuItem onSelect={() => {
              openingExport.current = true;
              detail.onExport?.(menuTrigger.current);
            }}>
              <Download />
              {t("export.exportMeeting")}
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
            {detail ? t("list.deleteMeeting") : t("list.delete")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {dialog === "collections" && (
        <MembershipDialog kind="meeting" id={meeting.id} close={close} returnFocus={()=>menuTrigger.current?.focus()}/>
      )}
      {dialog === "rename" && (
        <EditDialog
          title={t("list.renameMeeting")}
          label={t("list.title")}
          description={t("list.renameHint")}
          initial={meeting.title}
          action={t("list.save")}
          close={close}
          onSave={(title) => change({ title })}
        />
      )}
      {dialog === "delete" && (
        <ConfirmDialog
          title={t("list.deleteTitle")}
          description={
            t("list.deleteHint", { title: meeting.title })
          }
          action={t("list.deleteMeeting")}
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
              <DialogTitle>{t("share.dialogTitle")}</DialogTitle>
              <DialogDescription>
                {t("share.thisDemoLinkOpensTheMeetingIn")}
              </DialogDescription>
            </DialogHeader>
            <Input
              readOnly
              aria-label={t("share.demoLink")}
              value={url}
              onFocus={(e) => e.target.select()}
            />
            <Button
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(url);
                  notify(t("share.demoLinkCopied"));
                } catch {
                  notify(t("share.selectTheDemoLinkAndCopyIt"));
                }
              }}
            >
              <Copy />
              {t("share.copyLink")}
            </Button>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
