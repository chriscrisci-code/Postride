import {
  AppHeader,
  RIDER_CONTEXT,
} from "@/components/ui";

export default function RiderLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <AppHeader role="rider" contextItems={RIDER_CONTEXT} />
      {children}
    </>
  );
}
