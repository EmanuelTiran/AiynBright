import { Heebo, Poppins } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";
import { LanguageProvider } from "@/components/Language";
import { dirOf } from "@/lib/i18n/config";
import { getT } from "@/lib/i18n/server";
import { authAction } from "@/server/BL/actions/login.action";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  display: "swap",
  variable: "--font-poppins",
});

// Poppins has no Hebrew glyphs; Heebo supplies them when the site is in Hebrew.
const heebo = Heebo({
  subsets: ["hebrew", "latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-heebo",
});

export async function generateMetadata() {
  const t = await getT();

  return {
    metadataBase: new URL(
      process.env.NEXT_PUBLIC_SITE_URL ||
        "http://localhost:3000",
    ),

    title: {
      default: t("AyinBright"),
      template: `%s | ${t("AyinBright")}`,
    },

    description: t("Interactive vision screening exercises and personal result tracking."),
  };
}

export const viewport = {
  width: "device-width",
  initialScale: 1,
  colorScheme: "light",
  themeColor: "#1f2937",
};

export default async function RootLayout({
  children,
}) {
  const t = await getT();
  // Read here (not in the header) so signing out, from any button, updates the tabs.
  const auth = await authAction().catch(() => false);

  return (
    <html lang={t.lang} dir={dirOf(t.lang)}>
      <body className={`${poppins.className} ${poppins.variable} ${heebo.variable}`}>
        <LanguageProvider initialLang={t.lang}>
          <Header isUser={Boolean(auth?.isUser)} isManager={Boolean(auth?.isManager)} />
          {children}
        </LanguageProvider>
      </body>
    </html>
  );
}
