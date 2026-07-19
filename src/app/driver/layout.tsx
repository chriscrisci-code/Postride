import { AppHeader } from "@/components/ui";

const items = [
  { href: "/driver/marketplace", label: "Marketplace" },
  { href: "/driver/planner", label: "Planner" },
  { href: "/driver/verification", label: "Verification" },
  { href: "/driver/vehicle", label: "Vehicle" },
  { href: "/auth/login", label: "Account" },
];

export default function DriverLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <AppHeader role="driver" items={items} />
      {children}
    </>
  );
}
