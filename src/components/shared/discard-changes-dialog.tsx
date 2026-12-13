"use client";
import { useLocale } from "@/providers/locale";

import { useRef } from "react";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@/components/ui/alert-dialog";

export function DiscardChangesDialog({
  description,
  open,
  cancel,
  discard,
  preserveNavigationFocusOnDiscard = false,
}: {
  description: string;
  open: boolean;
  cancel: () => void;
  discard: () => void;
  preserveNavigationFocusOnDiscard?: boolean;
}) {
  const { t } = useLocale();
  const returnFocus = useRef<HTMLElement | null>(null);
  const skipReturnFocus = useRef(false);
  return (
    <AlertDialog open={open} onOpenChange={(next) => !next && cancel()}>
      <AlertDialogContent
        onOpenAutoFocus={() => {
          const active = document.activeElement;
          skipReturnFocus.current = false;
          returnFocus.current = active instanceof HTMLElement ? active : null;
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          if (!skipReturnFocus.current && returnFocus.current?.isConnected) {
            returnFocus.current.focus({ preventScroll: true });
          }
        }}
      >
        <AlertDialogHeader>
          <AlertDialogTitle>{t("common.unsaved")}</AlertDialogTitle>
          <AlertDialogDescription>
            {description}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel size="compact">{t("common.keep")}</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            size="compact"
            onClick={() => {
              skipReturnFocus.current = preserveNavigationFocusOnDiscard;
              discard();
            }}
          >
            {t("common.discard")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
