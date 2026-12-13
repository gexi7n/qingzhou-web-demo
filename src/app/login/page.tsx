import { requestLocale } from "@/lib/i18n/server";
import { translator } from "@/lib/i18n/messages";
import Image from "next/image";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { LockKeyhole } from "lucide-react";
import {
  accessConfigured,
  accessCookie,
  safeReturnTo,
  validSession,
} from "@/lib/access";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import logo from "@/app/icon.png";
import { version } from "../../../package.json";

export async function generateMetadata() {
  const t = translator(await requestLocale());
  return { title: t("login.pageTitle"), robots: { index: false, follow: false } };
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const t = translator(await requestLocale());
  const params = await searchParams;
  const next = safeReturnTo(params.next);
  if (validSession((await cookies()).get(accessCookie)?.value)) redirect(next);
  const configured = accessConfigured();
  const message = !configured
    ? t("login.unavailable")
    : params.error === "invalid"
      ? t("login.invalid")
      : "";

  return (
    <main className="flex min-h-dvh items-center justify-center bg-sidebar px-4 py-12">
      <section
        aria-labelledby="login-title"
        className="w-full max-w-sm rounded-xl border bg-card p-7 sm:p-8"
      >
        <div className="mb-8 flex items-center gap-2.5">
          <Image
            src={logo}
            alt=""
            width={36}
            height={36}
            className="rounded-lg"
          />
          <span className="text-xl font-semibold tracking-tight">Qingzhou</span>
        </div>
        <LockKeyhole
          className="mb-4 size-5 text-muted-foreground"
          aria-hidden
        />
        <h1 id="login-title" className="text-2xl font-semibold tracking-tight">
          {t("login.welcome")}
        </h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          {t("login.hint")}
        </p>
        <form action="/api/auth/login" method="post" className="mt-6 space-y-4">
          <input type="hidden" name="next" value={next} />
          <label htmlFor="password" className="grid gap-2 text-sm font-medium">
            {t("login.password")}
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              maxLength={256}
              autoFocus
              aria-invalid={params.error === "invalid"}
              aria-describedby={message ? "login-message" : undefined}
              placeholder={t("login.placeholder")}
              disabled={!configured}
            />
          </label>
          {message && (
            <p
              id="login-message"
              role="alert"
              className="text-sm text-destructive"
            >
              {message}
            </p>
          )}
          <Button type="submit" className="w-full" disabled={!configured}>
            {t("login.continue")}
          </Button>
        </form>
        <footer className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t pt-4 text-xs text-muted-foreground">
          <span>{t("login.version", { version })}</span>
          <time dateTime="2026-12-03">{t("login.release")}</time>
        </footer>
      </section>
    </main>
  );
}
