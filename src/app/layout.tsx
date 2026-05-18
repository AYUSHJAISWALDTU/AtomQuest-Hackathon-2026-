import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "AtomQuest — Goal Setting & Tracking",
  description: "In-house goal setting and tracking portal",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
