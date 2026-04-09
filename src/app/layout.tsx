import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { CVIProvider } from "@/components/cvi/components/cvi-provider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Tavus AI — Intelligent Health Assistant",
  description:
    "Conversational AI health assistant powered by Tavus. Speak naturally to book doctor appointments, set medicine reminders, and receive instant health advisories.",
  icons: {
    icon: "/favicon.png",
    shortcut: "/favicon.png",
    apple: "/favicon.png",
  },
  openGraph: {
    title: "Tavus AI — Intelligent Health Assistant",
    description:
      "Book appointments, set reminders, and receive AI-powered health guidance — all through natural conversation.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <CVIProvider>{children}</CVIProvider>
      </body>
    </html>
  );
}
