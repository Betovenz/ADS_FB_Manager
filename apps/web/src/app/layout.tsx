import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ADS FB Project",
  description: "Facebook & Meta Ads Automation Platform",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="th">
      <body>{children}</body>
    </html>
  );
}
