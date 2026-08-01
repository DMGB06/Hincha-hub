import type { Metadata } from "next";
import { Archivo_Black, Manrope, IBM_Plex_Mono } from "next/font/google";
import { CookieNotice } from "@/components/legal/CookieNotice";
import "./globals.css";

const display = Archivo_Black({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

const body = Manrope({
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
});

const mono = IBM_Plex_Mono({
  weight: ["400", "500"],
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "HINCHA HUB",
  description: "La mesa de hinchas — jugá solo o con código, sin FIFA.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body
        className={`${display.variable} ${body.variable} ${mono.variable} antialiased`}
      >
        {children}
        <CookieNotice />
      </body>
    </html>
  );
}
