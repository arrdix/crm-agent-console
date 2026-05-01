import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Aura · WhatsApp AI CRM",
  description: "WhatsApp CRM AI Agent Backoffice UI shell",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
