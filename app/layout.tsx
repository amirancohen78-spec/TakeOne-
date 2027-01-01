import type { Metadata } from "next";
import { Heebo } from "next/font/google";
import "./globals.css";
import { LanguageProvider } from "@/components/LanguageProvider";
import { Navbar } from "@/components/Navbar";

const heebo = Heebo({
  subsets: ["hebrew", "latin"],
  weight: ["400", "500", "700", "900"],
});

export const metadata: Metadata = {
  title: "TakeOne – סטרימינג לקולנוע עצמאי וקרדיטים חיים | Indie Cinema",
  description:
    "פלטפורמת סטרימינג לקולנוע עצמאי, סרטים קצרים, סדרות רשת וקרדיטים מקצועיים מאומתים בעברית ובאנגלית.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="he" dir="rtl" suppressHydrationWarning>
      <body
        className={`${heebo.className} min-h-screen flex flex-col bg-[#0B0F17] text-white antialiased`}
      >
        <LanguageProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <footer className="border-t border-white/10 bg-[#080B11] py-6 px-4 text-center text-xs text-zinc-400">
            © 2027 TakeOne Cinema Ecosystem. All rights reserved.
          </footer>
        </LanguageProvider>
      </body>
    </html>
  );
}
