import type { Metadata } from "next";
import { Fraunces, Outfit } from "next/font/google";
import { InboxProvider } from "@/lib/inbox-store";
import { OfferProvider } from "@/lib/offer-store";
import { PlannerProvider } from "@/lib/planner-store";
import { SessionProvider } from "@/lib/session-store";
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
    "Post trips and seats in advance. Drivers offer vans; riders claim seats. Meet at departure or get picked up.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} h-full`}>
      <body className="flex min-h-full flex-col antialiased">
        <SessionProvider>
          <PlannerProvider>
            <OfferProvider>
              <InboxProvider>{children}</InboxProvider>
            </OfferProvider>
          </PlannerProvider>
        </SessionProvider>
      </body>
    </html>
  );
}
