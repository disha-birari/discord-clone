import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BlockCord",
  description: "Chat, streams and parties for gamers",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=VT323&display=swap" />
        <script dangerouslySetInnerHTML={{ __html: "(function t(){var h=new Date().getHours();document.documentElement.dataset.time=h>=6&&h<18?'day':'night';setTimeout(t,60000)})()" }} />
      </head>
      <body>
        {children}
      </body>
    </html>
  );
}
