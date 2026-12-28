import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SmartSeek — Dashcam Incident Review",
  description: "Find, verify, and review uncertain dashcam incidents.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="dark">
      <body>{children}</body>
    </html>
  );
}
