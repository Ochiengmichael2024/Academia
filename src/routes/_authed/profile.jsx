import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Bookmark, ChevronRight, CreditCard, ListPlus, LogOut, Pencil, ShieldCheck, Trash2, Unlock } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { WhatsAppIcon } from "@/components/WhatsAppSupport";
import { SUPPORT_WHATSAPP_URL } from "@/lib/support";
import { ProfileEditor } from "@/components/ProfileEditor";
import { ThemeSetting } from "@/components/ThemeSetting";
import { Button } from "@/components/ui/button";
import { deleteMyAccount, listBookmarks } from "@/lib/server-fns";
import { useAuth } from "@/lib/AuthContext";
import { useMyContext } from "@/hooks/useMyContext";
import { PAYMENT_BADGE, formatDate, ksh } from "@/lib/format";

export const Route = createFileRoute("/_authed/profile")({
  head: () => ({ meta: [{ title: "Profile · Academic Resource Hub" }] }),
  component: ProfilePage,
});

function initials(name) {
  return (name || "S")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function ProfilePage() {
  const { logout } = useAuth();
  const { data: ctx } = useMyContext();
  const bookmarkFn = useServerFn(listBookmarks);
  const deleteFn = useServerFn(deleteMyAccount);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const { data: bookmarks } = useQuery({ queryKey: ["bookmarks"], queryFn: () => bookmarkFn() });

  async function removeAccount() {
    setDeleting(true);
    try {
      await deleteFn();
      base44.auth.logout(`${window.location.origin}/login`);
    } catch {
      toast.error("Could not delete your account. Please contact support.");
      setDeleting(false);
    }
  }

  const user = ctx?.user;
  const savedCount = (bookmarks?.papers?.length ?? 0) + (bookmarks?.notes?.length ?? 0);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center gap-4">
        <div className="grid h-16 w-16 place-items-center rounded-full bg-foreground font-display text-xl text-background">
          {initials(user?.student_name)}
        </div>
        <div className="min-w-0">
          <h1 className="truncate font-display text-[27px] leading-tight tracking-tight">{user?.student_name || "Student"}</h1>
          <p className="truncate text-[12px] text-muted-foreground">{user?.email}</p>
          <p className="text-[12px] text-muted-foreground">{user?.phone || "No phone number yet"}</p>
        </div>
      </div>

      <section className="rounded-2xl border border-border bg-card p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground">Academic</h2>
          <ProfileEditor
            profile={user}
            trigger={
              <button type="button" className="inline-flex items-center gap-1 text-[11.5px] font-medium">
                <Pencil className="h-3 w-3" /> Edit
              </button>
            }
          />
        </div>
        <dl className="mt-4 space-y-3">
          {[
            ["Course", ctx?.course?.name || "Not set"],
            ["Year of study", ctx?.year?.name || "Not set"],
            ["Semester", ctx?.semester?.name || "Not set"],
          ].map(([label, value]) => (
            <div key={label} className="flex items-baseline justify-between gap-4">
              <dt className="text-[12px] text-muted-foreground">{label}</dt>
              <dd className="text-right text-[12.5px] font-medium">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="rounded-2xl border border-border bg-card p-5">
        <h2 className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground">Access</h2>
        <div className="mt-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {ctx?.unlocked ? (
              <ShieldCheck className="h-5 w-5 text-emerald-500" strokeWidth={1.7} />
            ) : (
              <Unlock className="h-5 w-5 text-muted-foreground" strokeWidth={1.7} />
            )}
            <div>
              <p className="text-[13px] font-medium">{ctx?.unlocked ? "Full access active" : "Resources locked"}</p>
              <p className="text-[11.5px] text-muted-foreground">
                {ctx?.unlocked ? "All papers and notes are open." : "One payment of KSh 100 unlocks everything."}
              </p>
            </div>
          </div>
          {!ctx?.unlocked ? (
            <Button asChild size="sm" className="rounded-full">
              <Link to="/unlock">Unlock</Link>
            </Button>
          ) : null}
        </div>

        <div className="mt-5">
          <p className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">Payment history</p>
          {ctx?.payments?.length ? (
            <ul className="mt-2 divide-y divide-border">
              {ctx.payments.map((payment) => (
                <li key={payment.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div>
                    <p className="text-[12.5px] font-medium">{ksh(payment.amount)}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {formatDate(payment.paid_at || payment.created_date)}
                      {payment.mpesa_receipt ? ` · ${payment.mpesa_receipt}` : ""}
                    </p>
                  </div>
                  <span className={`rounded-full px-2 py-0.5 text-[10.5px] capitalize ${PAYMENT_BADGE[payment.status] ?? "bg-secondary"}`}>
                    {payment.status}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-[12px] text-muted-foreground">No payments yet.</p>
          )}
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-card p-5">
        <h2 className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground">Settings</h2>
        <div className="mt-3">
          <p className="mb-2 text-[12px]">Appearance</p>
          <ThemeSetting />
        </div>
        <div className="mt-4 divide-y divide-border">
          <Link to="/saved" className="flex items-center justify-between py-3 text-[13px]">
            <span className="flex items-center gap-2.5"><Bookmark className="h-4 w-4 text-muted-foreground" /> Saved materials</span>
            <span className="flex items-center gap-1 text-[12px] text-muted-foreground">{savedCount}<ChevronRight className="h-4 w-4" /></span>
          </Link>
          <Link to="/lists" className="flex items-center justify-between py-3 text-[13px]">
            <span className="flex items-center gap-2.5"><ListPlus className="h-4 w-4 text-muted-foreground" /> Study lists</span>
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          </Link>
          <Link to="/unlock" className="flex items-center justify-between py-3 text-[13px]">
            <span className="flex items-center gap-2.5"><CreditCard className="h-4 w-4 text-muted-foreground" /> Access & payment</span>
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          </Link>
          <a
            href={SUPPORT_WHATSAPP_URL}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between py-3 text-[13px]"
          >
            <span className="flex items-center gap-2.5"><WhatsAppIcon className="h-4 w-4 text-[#25D366]" /> WhatsApp support</span>
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          </a>
          {user?.role === "admin" ? (
            <Link to="/admin" className="flex items-center justify-between py-3 text-[13px]">
              <span className="flex items-center gap-2.5"><ShieldCheck className="h-4 w-4 text-muted-foreground" /> Administrator</span>
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
            </Link>
          ) : null}
          <button
            type="button"
            onClick={() => logout()}
            className="flex w-full items-center gap-2.5 py-3 text-left text-[13px] text-destructive"
          >
            <LogOut className="h-4 w-4" /> Log out
          </button>
          <button
            type="button"
            onClick={() => setDeleteOpen(true)}
            className="flex w-full items-center gap-2.5 py-3 text-left text-[13px] text-muted-foreground"
          >
            <Trash2 className="h-4 w-4" /> Delete account
          </button>
        </div>

        <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete your account?</AlertDialogTitle>
              <AlertDialogDescription>
                This permanently removes your profile, bookmarks, study lists, reading history and subscription
                access. You will not be able to sign in with this account again. This cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={deleting}>Keep my account</AlertDialogCancel>
              <AlertDialogAction onClick={removeAccount} disabled={deleting}>
                {deleting ? "Deleting..." : "Delete account"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </section>
    </div>
  );
}