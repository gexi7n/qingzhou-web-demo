"use client";
import Link from "next/link";
import { useLocale } from "@/providers/locale";
import { Button } from "@/components/ui/button";
import { Empty, EmptyTitle } from "@/components/ui/empty";

export default function RetiredDirectory() {
  const { t } = useLocale();
  return (
    <Empty>
      <EmptyTitle>{t("showcase.retired")}</EmptyTitle>
      <Button asChild variant="outline">
        <Link href="/collections">{t("list.backCollections")}</Link>
      </Button>
    </Empty>
  );
}
