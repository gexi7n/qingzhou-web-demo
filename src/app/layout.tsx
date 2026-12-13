import { translate } from "@/lib/i18n/messages";
import { LocaleProvider } from "@/providers/locale";
import { requestLocale } from "@/lib/i18n/server";
import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { RecorderCompatibility } from "@/components/layout/recorder-compatibility";
import { ThemeProvider } from "@/providers/theme";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await requestLocale();
  return {
    title: translate(locale, "global.qingzhouMeetingWorkspace"),
    description: translate(locale, "global.yourMeetingsNotesAndConversationsInOne"),
  };
}
export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const locale = await requestLocale();
  return (
    <html lang={locale} suppressHydrationWarning className={GeistSans.variable}>
      {/* Browser extensions can add attributes to body before React hydrates. */}
      <body suppressHydrationWarning>
        <ThemeProvider><LocaleProvider initialLocale={locale}>{children}</LocaleProvider></ThemeProvider>
        <RecorderCompatibility />
      </body>
    </html>
  );
}
