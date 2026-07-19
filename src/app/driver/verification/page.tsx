"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Legacy URL → full onboarding wizard */
export default function DriverVerificationRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/driver/onboarding");
  }, [router]);
  return null;
}
