import { Suspense } from "react";
import { requireSessionRole } from "@/lib/auth/session";
import { AdminShell } from "@/components/admin/AdminShell";
import AdminLoading from "./loading";

async function AdminGuard({ children }: { children: React.ReactNode }) {
  await requireSessionRole("admin");
  return <AdminShell>{children}</AdminShell>;
}

export default function ProtectedAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<div className="p-6"><AdminLoading /></div>}>
      <AdminGuard>{children}</AdminGuard>
    </Suspense>
  );
}
