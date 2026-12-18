import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ADS FB Admin",
  description: "Admin backoffice for ADS FB Project",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="th">
      <body>{children}</body>
    </html>
  );
}
