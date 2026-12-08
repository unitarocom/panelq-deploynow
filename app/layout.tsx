import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import "./globals.css";

const defaultUrl = process.env.VERCEL_URL
  ? `https://${process.env.VERCEL_URL}`
  : "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(defaultUrl),
  title: {
    default: "PANEL Q｜選択肢のないクイズ。全員、手書きで答える。",
    template: "%s | PANEL Q",
  },
  description:
    "Zoomやパーティーで遊ぶ同期型クイズアプリ。参加者はスマホから手書きで回答し、全員分が一斉に開きます。四択では出てこない絵と字とボケが、そのまま笑いになります。",
  applicationName: "PANEL Q",
};

export const viewport: Viewport = {
  themeColor: "#101827",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

const geistSans = Geist({
  variable: "--font-geist-sans",
  display: "swap",
  subsets: ["latin"],
});

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ja" suppressHydrationWarning>
      <body className={`${geistSans.variable} antialiased`}>{children}</body>
    </html>
  );
}
