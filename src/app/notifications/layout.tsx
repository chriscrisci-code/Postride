"use client";

import { AppHeader } from "@/components/ui";

export default function SharedToolsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <AppHeader role="rider" />
      {children}
    </>
  );
}
