import type { ReactNode } from "react";

export function PageContainer({
  children,
  layout = "workspace",
}: {
  children: ReactNode;
  layout?: "workspace" | "document" | "chat";
}) {
  return (
    <div
      className={
        layout === "document"
          ? "mx-auto max-w-[900px] px-4 pt-6 pb-16 sm:px-8"
          : layout === "chat"
            ? "flex h-full min-h-0 flex-col overflow-hidden"
            : "mx-auto box-content max-w-[960px] px-4 pt-6 pb-24 max-sm:has-[[data-meetings-assistant-trigger]]:pb-4 sm:px-6 lg:px-8"
      }
    >
      {children}
    </div>
  );
}

export function PageHeader({
  title,
  actions,
  leading,
  description,
}: {
  title: string;
  actions?: ReactNode;
  leading?: ReactNode;
  description?: ReactNode;
}) {
  return (
    <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
      {leading ? (
        <div className="flex min-w-0 items-center gap-3">
          {leading}
          <div className="min-w-0"><h1 className="wrap-anywhere text-2xl font-semibold">{title}</h1>{description}</div>
        </div>
      ) : <h1 className="min-w-0 text-2xl leading-8 font-semibold tracking-tight break-words">
        {title}
      </h1>}
      {actions && (
        <div className="flex flex-wrap items-center gap-2">{actions}</div>
      )}
    </header>
  );
}
