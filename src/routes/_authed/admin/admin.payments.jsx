import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { adminConfirmPayment, adminListPayments } from "@/lib/admin-fns";
import { PAYMENT_BADGE, formatDate, ksh } from "@/lib/format";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/admin/payments")({
  component: PaymentsPage,
});

const FILTERS = ["all", "successful", "pending", "failed", "cancelled"];

function PaymentsPage() {
  const queryClient = useQueryClient();
  const listFn = useServerFn(adminListPayments);
  const confirmFn = useServerFn(adminConfirmPayment);
  const [status, setStatus] = useState("all");
  const [target, setTarget] = useState(null);
  const [receipt, setReceipt] = useState("");
  const [saving, setSaving] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-payments", status],
    queryFn: () => listFn({ data: { status } }),
  });

  async function confirm() {
    if (receipt.trim().length < 4) {
      toast.error("Enter the M-Pesa receipt number.");
      return;
    }
    setSaving(true);
    try {
      await confirmFn({ data: { paymentId: target.id, receipt } });
      toast.success("Payment recorded as successful");
      setTarget(null);
      setReceipt("");
      queryClient.invalidateQueries({ queryKey: ["admin-payments"] });
      queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
    } catch {
      toast.error("Could not update the payment.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="no-scrollbar -mx-5 flex gap-1.5 overflow-x-auto px-5 md:mx-0 md:px-0">
        {FILTERS.map((filter) => (
          <button
            key={filter}
            type="button"
            onClick={() => setStatus(filter)}
            className={cn(
              "shrink-0 rounded-full px-3.5 py-1.5 text-[11.5px] capitalize transition-colors",
              status === filter ? "bg-foreground text-background" : "bg-secondary text-muted-foreground",
            )}
          >
            {filter}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="space-y-2.5">{[0, 1, 2].map((row) => <Skeleton key={row} className="h-20 rounded-2xl" />)}</div>
      ) : (data?.payments ?? []).length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-10 text-center">
          <p className="font-display text-xl">No payments here</p>
          <p className="mt-1.5 text-[12px] text-muted-foreground">Transactions appear as students pay.</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {data.payments.map((payment) => (
            <div key={payment.id} className="rounded-2xl border border-border bg-card p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-medium">{payment.student}</p>
                  <p className="truncate text-[11px] text-muted-foreground">{payment.phone || payment.student_email}</p>
                </div>
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10.5px] capitalize ${PAYMENT_BADGE[payment.status] ?? "bg-secondary"}`}>
                  {payment.status}
                </span>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] text-muted-foreground">
                <span className="font-medium text-foreground">{ksh(payment.amount)}</span>
                <span>{formatDate(payment.paid_at || payment.created_date)}</span>
                {payment.mpesa_receipt ? <span>Receipt {payment.mpesa_receipt}</span> : null}
                <span className="uppercase tracking-[0.08em]">{payment.source ?? "mpesa"}</span>
              </div>
              {payment.status !== "successful" ? (
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-3 h-8 rounded-full text-[11px]"
                  onClick={() => {
                    setTarget(payment);
                    setReceipt("");
                  }}
                >
                  Record verified payment
                </Button>
              ) : null}
            </div>
          ))}
        </div>
      )}

      <Dialog open={Boolean(target)} onOpenChange={(open) => !open && setTarget(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl font-normal">Record M-Pesa payment</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-[12px] leading-relaxed text-muted-foreground">
              Only use this after checking the M-Pesa statement for a KSh {target?.amount ?? 100} payment from{" "}
              {target?.student}. This unlocks the student's access.
            </p>
            <div className="space-y-1.5">
              <Label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">M-Pesa receipt number</Label>
              <Input value={receipt} onChange={(event) => setReceipt(event.target.value)} placeholder="SJK4X7Y2Q1" />
            </div>
            <Button onClick={confirm} disabled={saving} className="h-11 w-full rounded-xl">
              {saving ? "Saving..." : "Confirm payment"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}