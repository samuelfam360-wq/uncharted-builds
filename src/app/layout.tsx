import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Rank F Rising",
  description: "Rank F Rising: rebuild a fallen guild, climb from Rank F to SSS and unseal the Guild Master.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0c0818" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
