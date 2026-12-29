import type { Metadata } from "next";
import "@fontsource-variable/geist/index.css";
import "@fontsource/amiri-quran/arabic-400.css";
import "@fontsource/amiri/arabic-400.css";
import "@fontsource/scheherazade-new/arabic-400.css";
import "@fontsource/noto-naskh-arabic/arabic-400.css";
import "@fontsource/aref-ruqaa/arabic-700.css";
import "@fontsource/noto-sans-arabic/arabic-400.css";
import "@fontsource/noto-sans-arabic/arabic-600.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Lawha",
  description: "Make Quran shorts on your own computer",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex h-full flex-col">{children}</body>
    </html>
  );
}
