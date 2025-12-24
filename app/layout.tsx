import type { Metadata } from "next";
import { VT323 } from "next/font/google";
import "./globals.css";

const pixel = VT323({ weight: "400", subsets: ["latin"] });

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
    <html lang="en">
      <body
        className={pixel.className}
      >
        {children}
      </body>
    </html>
  );
}
