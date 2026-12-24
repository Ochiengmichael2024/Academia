import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { StatTile } from "@/components/admin/StatTile";
import { Skeleton } from "@/components/ui/skeleton";
import { adminOverview } from "@/lib/admin-fns";
import { PAYMENT_BADGE, formatDate, ksh } from "@/lib/format";

export const Route = createFileRoute("/_authed/admin/")({
  component: AdminOverview,
});

function AdminOverview() {
  const overviewFn = useServerFn(adminOverview);
  const { data, isLoading } = useQuery({ queryKey: ["admin-overview"], queryFn: () => overviewFn() });

  if (isLoading) {
    return <div className="grid grid-cols-2 gap-3 md:grid-cols-3">{[0, 1, 2, 3, 4, 5].map((tile) => <Skeleton key={tile} className="h-24 rounded-2xl" />)}</div>;
  }

  return (
    <div className="space-y-7">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        <StatTile label="Students" value={data?.students ?? 0} />
        <StatTile label="Examination papers" value={data?.papers ?? 0} />
        <StatTile label="Lecture notes" value={data?.notes ?? 0} />
        <StatTile label="Successful payments" value={data?.successfulPayments ?? 0} hint={`${data?.pendingPayments ?? 0} pending`} />
        <StatTile label="Revenue" value={ksh(data?.revenue ?? 0)} />
      </div>

      <section>
        <h2 className="font-display text-xl">Recently uploaded</h2>
        {data?.recent?.length ? (
          <div className="mt-3 divide-y divide-border rounded-2xl border border-border bg-card">
            {data.recent.map((item) => (
              <div key={`${item.kind}-${item.id}`} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate text-[12.5px] font-medium">{item.title}</p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {item.unit_code} · {item.kind === "paper" ? item.exam_type : item.topic}
                  </p>
                </div>
                <span className="shrink-0 text-[10.5px] uppercase tracking-[0.1em] text-muted-foreground">{item.kind}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-2 text-[12px] text-muted-foreground">Nothing uploaded yet.</p>
        )}
      </section>

      <section>
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl">Recent payments</h2>
          <Link to="/admin/payments" className="text-[11.5px] text-muted-foreground hover:text-foreground">All payments</Link>
        </div>
        {data?.recentPayments?.length ? (
          <div className="mt-3 divide-y divide-border rounded-2xl border border-border bg-card">
            {data.recentPayments.map((payment) => (
              <div key={payment.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate text-[12.5px] font-medium">{payment.student}</p>
                  <p className="text-[11px] text-muted-foreground">{formatDate(payment.created_date)} · {ksh(payment.amount)}</p>
                </div>
                <span className={`rounded-full px-2 py-0.5 text-[10.5px] capitalize ${PAYMENT_BADGE[payment.status] ?? "bg-secondary"}`}>
                  {payment.status}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-2 text-[12px] text-muted-foreground">No payments yet.</p>
        )}
      </section>
    </div>
  );
}