import { createFileRoute, Link, useNavigate, useRouter } from "@tanstack/react-router";
import { ArrowLeft, BookOpen, FileText, ShieldCheck } from "lucide-react";
import { PaywallCard } from "@/components/PaywallCard";
import { WhatsAppSupportLink } from "@/components/WhatsAppSupport";
import { useMyContext } from "@/hooks/useMyContext";

export const Route = createFileRoute("/_authed/unlock")({
  head: () => ({ meta: [{ title: "Unlock access · Academic Resource Hub" }] }),
  component: UnlockPage,
});

function UnlockPage() {
  const navigate = useNavigate();
  const router = useRouter();
  const { data: ctx, refetch } = useMyContext();

  function goBack() {
    if (window.history.length > 1) router.history.back();
    else navigate({ to: "/" });
  }

  return (
    <div className="mx-auto max-w-md">
      <button
        type="button"
        onClick={goBack}
        className="inline-flex items-center gap-1 text-[12px] text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> Back
      </button>

      <div className="mt-5">
        {ctx?.unlocked ? (
          <div className="rounded-2xl border border-border bg-card p-8 text-center">
            <ShieldCheck className="mx-auto h-8 w-8 text-emerald-500" strokeWidth={1.6} />
            <h1 className="mt-3 font-display text-2xl">You have full access</h1>
            <p className="mt-1.5 text-[12.5px] text-muted-foreground">Every paper and note across all years is open to you.</p>
            <Link to="/materials" className="mt-5 inline-flex rounded-full bg-foreground px-5 py-2.5 text-[12.5px] font-medium text-background">
              Browse materials
            </Link>
          </div>
        ) : (
          <PaywallCard onUnlocked={() => refetch()} onLater={() => navigate({ to: "/" })} />
        )}
      </div>

      <div className="mt-6 space-y-3">
        {[
          { icon: FileText, title: "Every examination paper", copy: "Main, supplementary, CATs and other assessments." },
          { icon: BookOpen, title: "Every lecture note", copy: "Organised by unit and topic, across all years." },
        ].map((item) => (
          <div key={item.title} className="flex items-start gap-3 rounded-xl border border-border bg-card p-4">
            <item.icon className="mt-0.5 h-4 w-4 text-muted-foreground" strokeWidth={1.7} />
            <div>
              <p className="text-[12.5px] font-medium">{item.title}</p>
              <p className="mt-0.5 text-[11.5px] leading-relaxed text-muted-foreground">{item.copy}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 rounded-xl border border-border bg-card p-4 text-center">
        <p className="text-[11.5px] text-muted-foreground">Payment not going through?</p>
        <WhatsAppSupportLink className="mt-1.5">Get help on WhatsApp</WhatsAppSupportLink>
      </div>
    </div>
  );
}