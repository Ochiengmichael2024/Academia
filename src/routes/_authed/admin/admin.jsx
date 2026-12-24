import { Outlet, createFileRoute, redirect } from "@tanstack/react-router";
import { AdminNav } from "@/components/admin/AdminNav";

export const Route = createFileRoute("/_authed/admin")({
  beforeLoad: ({ context }) => {
    if (context.user?.role !== "admin") throw redirect({ to: "/" });
  },
  head: () => ({ meta: [{ title: "Administrator · Academic Resource Hub" }] }),
  component: AdminLayout,
});

function AdminLayout() {
  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow">Administrator</p>
        <h1 className="mt-2 font-display text-[30px] leading-none tracking-tight">Console</h1>
      </div>
      <AdminNav />
      <Outlet />
    </div>
  );
}