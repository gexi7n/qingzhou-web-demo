"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { localeCookie, translator, type Locale } from "@/lib/i18n/messages";

const LocaleContext = createContext<{
  locale: Locale;
  selectLocale: (locale: Locale) => void;
} | null>(null);

export function LocaleProvider({ initialLocale, children }: { initialLocale: Locale; children: ReactNode }) {
  const [locale, setLocale] = useState(initialLocale);
  const [failed, setFailed] = useState(false);
  const router = useRouter();

  function selectLocale(next: Locale) {
    let persisted = false;
    try {
      const pair = `${localeCookie}=${next}`;
      const secure = location.protocol === "https:" ? "; Secure" : "";
      document.cookie = pair + "; Path=/; Max-Age=31536000; SameSite=Lax" + secure;
      persisted = document.cookie.split(/;\s*/).includes(pair);
    } catch {
      // Restricted cookies still allow a temporary selection.
    }
    document.documentElement.lang = next;
    setLocale(next);
    setFailed(!persisted);
    if (persisted) router.refresh();
  }

  return <LocaleContext.Provider value={{ locale, selectLocale }}>
    {children}
    {failed && <div role="status" className="fixed bottom-4 left-4 z-50 rounded-md border bg-background p-3 text-sm">{translator(locale)("locale.persistError")}</div>}
  </LocaleContext.Provider>;
}

export function useLocale() {
  const context = useContext(LocaleContext);
  if (!context) throw new Error("LocaleProvider is required");
  return { ...context, t: translator(context.locale) };
}
