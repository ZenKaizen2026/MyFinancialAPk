import type { Metadata } from "next";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { AcrylicToaster } from "@/components/ui/sonner";
import "./globals.css";

export const metadata: Metadata = {
  title: "MyFinancial — Pantau Keuangan Pribadi Lebih Tenang & Presisi",
  description:
    "Aplikasi pencatatan dan pemantauan keuangan pribadi modern dengan akurasi Decimal, multi-dompet, dan visualisasi arus kas.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;600&family=Outfit:wght@400;500;600;700&display=swap"
        />
      </head>
      <body className="font-sans antialiased">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          {children}
          <AcrylicToaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
