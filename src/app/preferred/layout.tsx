"use client";

import { AppHeader } from "@/components/ui";

export default function PreferredLayout({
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
