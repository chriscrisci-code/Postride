import { ADMIN_CONTEXT, AppHeader } from "@/components/ui";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <AppHeader role="admin" contextItems={ADMIN_CONTEXT} />
      {children}
    </>
  );
}
