import type { Metadata } from "next";
import { VT323 } from "next/font/google";
import "./globals.css";

const vt323 = VT323({ weight: "400", subsets: ["latin"], variable: "--font-vt323" });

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
    <html lang="en" suppressHydrationWarning className={vt323.variable}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: "(function t(){var h=new Date().getHours();document.documentElement.dataset.time=h>=6&&h<18?'day':'night';setTimeout(t,60000)})()" }} />
      </head>
      <body className={vt323.className}>
        {children}
      </body>
    </html>
  );
}
