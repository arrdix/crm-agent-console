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
  const themeScript = `
    try {
      var theme = localStorage.getItem("aura-theme");
      if (theme !== "light" && theme !== "dark") theme = "dark";
      document.documentElement.dataset.theme = theme;
      document.documentElement.style.colorScheme = theme;
    } catch (_) {
      document.documentElement.dataset.theme = "dark";
    }
  `;

  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
