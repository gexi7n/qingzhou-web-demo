"use client";
import { useLocale } from "@/providers/locale";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export function EditDialog({
  title,
  description,
  label,
  initial = "",
  action,
  onSave,
  close,
  onCloseAutoFocus,
}: {
  title: string;
  description: string;
  label: string;
  initial?: string;
  action: string;
  onSave: (value: string) => void;
  close: () => void;
  onCloseAutoFocus?: (event: Event) => void;
}) {
  const { t } = useLocale();
  const [value, setValue] = useState(initial);
  const submitted = useRef(false);
  return (
    <Dialog open onOpenChange={(open) => !open && close()}>
      <DialogContent onCloseAutoFocus={onCloseAutoFocus}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (value.trim() && !submitted.current) {
              submitted.current = true;
              onSave(value.trim());
              close();
            }
          }}
        >
          <label className="grid gap-2 text-sm font-medium">
            {label}
            <Input
              autoFocus
              maxLength={160}
              value={value}
              onChange={(e) => setValue(e.target.value)}
            />
          </label>
          <DialogFooter className="mt-6">
            <Button type="button" variant="outline" onClick={close}>
              {t("common.cancel")}
            </Button>
            <Button disabled={!value.trim()}>{action}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
export function ConfirmDialog({
  title,
  description,
  action,
  onConfirm,
  close,
  onCloseAutoFocus,
}: {
  title: string;
  description: string;
  action: string;
  onConfirm: () => void;
  close: () => void;
  onCloseAutoFocus?: (event: Event) => void;
}) {
  const { t } = useLocale();
  return (
    <AlertDialog open onOpenChange={(open) => !open && close()}>
      <AlertDialogContent onCloseAutoFocus={onCloseAutoFocus}>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={onConfirm}>
            {action}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
