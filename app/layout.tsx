import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "PDF Translator — English → Gujarati",
  description:
    "Translate large PDF documents from English to Gujarati using open-source AI. Supports 1000+ pages, OCR, and batch processing.",
  keywords: ["PDF translator", "English to Gujarati", "IndicTrans2", "AI translation", "OCR"],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-grid`}
      >
        <div className="bg-radial-glow min-h-screen">
          {children}
        </div>
      </body>
    </html>
  );
}
