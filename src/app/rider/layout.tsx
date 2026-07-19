import { AppHeader } from "@/components/ui";

const items = [
  { href: "/rider", label: "My rides" },
  { href: "/rider/rides/new", label: "Post ride" },
  { href: "/rider/offers", label: "Offers" },
  { href: "/auth/login", label: "Account" },
];

export default function RiderLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <AppHeader role="rider" items={items} />
      {children}
    </>
  );
}
