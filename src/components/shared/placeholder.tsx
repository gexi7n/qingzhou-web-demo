"use client";

import { useLocale } from "@/providers/locale";
import Link from "next/link";
import { PanelsTopLeft } from "lucide-react";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
  EmptyMedia,
} from "@/components/ui/empty";
import { PageHeader } from "@/components/layout/page-layout";
import { Button } from "@/components/ui/button";
export function Placeholder({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  const { t } = useLocale();
  return (
    <>
      <PageHeader title={title} />
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <PanelsTopLeft />
          </EmptyMedia>
          <EmptyTitle>{t("global.previewTitle", { title })}</EmptyTitle>
          <EmptyDescription>{description}</EmptyDescription>
        </EmptyHeader>
        <Button asChild variant="outline">
          <Link href="/meetings">{t("list.back")}</Link>
        </Button>
      </Empty>
    </>
  );
}
