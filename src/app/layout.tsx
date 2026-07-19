import type { Metadata } from "next";
import { Fraunces, Outfit } from "next/font/google";
import { PlannerProvider } from "@/lib/planner-store";
import "./globals.css";

const display = Fraunces({
  variable: "--font-display",
  subsets: ["latin"],
});

const body = Outfit({
  variable: "--font-body",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Postride — Ride Marketplace",
  description:
    "Post rides in advance. Drivers browse and choose. Transparent fares, anonymous until trust is earned.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} h-full`}>
      <body className="flex min-h-full flex-col antialiased">
        <PlannerProvider>{children}</PlannerProvider>
      </body>
    </html>
  );
}
