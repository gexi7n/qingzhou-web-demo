"use client";
import { useState } from "react";
import { useLocale } from "@/providers/locale";
import { useWorkspace } from "@/providers/workspace";
import { ordinary } from "@/lib/conversation-identity";
import { useChatHistory } from "./chat-layout";
import { EditDialog, ConfirmDialog } from "@/components/shared/edit-dialog";
import type { Conversation } from "@/types";

export function useHistoryManagement(onDeleted: (id: string) => void) {
  const { t } = useLocale();
  const { update } = useWorkspace();
  const { saveDraft } = useChatHistory();
  const [edit, setEdit] = useState<Conversation | null>(null);
  const [remove, setRemove] = useState<Conversation | null>(null);
  const dialogs = <>
      {edit && (
        <EditDialog
          title={t("chat.rename")}
          description={t("chat.renameHint")}
          label={t("detail.title")}
          initial={edit.title}
          action={t("chat.save")}
          close={() => setEdit(null)}
          onSave={(title) =>
            update((d) => ({
              ...d,
              conversations: d.conversations.map((c) =>
                c.id === edit.id && ordinary(c)
                  ? { ...c, title, updatedAt: new Date().toISOString() }
                  : c,
              ),
            }))
          }
        />
      )}
      {remove && (
        <ConfirmDialog
          title={t("chat.confirmDelete")}
          description={t("chat.deleteHint")}
          action={t("chat.delete")}
          close={() => setRemove(null)}
          onConfirm={() => {
            update((d) => ({
              ...d,
              conversations: d.conversations.filter((c) => c.id !== remove.id || !ordinary(c)),
            }));
            saveDraft(remove.id, "");
            onDeleted(remove.id);
          }}
        />
      )}
  </>;
  return {setEdit, setRemove, dialogs};
}
