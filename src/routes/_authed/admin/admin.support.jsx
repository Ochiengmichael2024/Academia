import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, MessageCircle, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { KnowledgeDialog } from "@/components/admin/KnowledgeDialog";
import { WhatsAppIcon, WhatsAppSupportLink } from "@/components/WhatsAppSupport";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { SUPPORT_WHATSAPP_NUMBER } from "@/lib/support";
import { formatDate } from "@/lib/format";

export const Route = createFileRoute("/_authed/admin/support")({
  head: () => ({ meta: [{ title: "Support · Administrator" }] }),
  component: AdminSupport,
});

const rows = (result) => (Array.isArray(result) ? result : result?.items ?? []);

function AdminSupport() {
  const queryClient = useQueryClient();

  const knowledgeQuery = useQuery({
    queryKey: ["support-knowledge"],
    queryFn: async () => rows(await base44.entities.SupportKnowledgeBase.list({ sort: "-created_date", limit: 100 })),
  });

  const conversationsQuery = useQuery({
    queryKey: ["support-conversations"],
    queryFn: async () => rows(await base44.entities.SupportConversation.list({ sort: "-created_date", limit: 50 })),
  });

  async function remove(entry) {
    try {
      await base44.entities.SupportKnowledgeBase.delete(entry.id);
      queryClient.invalidateQueries({ queryKey: ["support-knowledge"] });
      toast.success("Answer removed");
    } catch {
      toast.error("Could not remove that answer.");
    }
  }

  const entries = knowledgeQuery.data ?? [];
  const conversations = conversationsQuery.data ?? [];

  return (
    <div className="space-y-7">
      <section className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-5">
        <div className="flex items-start gap-3">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <div className="space-y-2">
            <p className="text-[13px] font-medium">The WhatsApp assistant is not live yet</p>
            <p className="text-[11.5px] leading-relaxed text-muted-foreground">
              The webhook and knowledge base are built. The assistant starts answering only after the WhatsApp
              Business API credentials are saved and the webhook is verified in Meta.
            </p>
            <ol className="list-decimal space-y-1 pl-4 text-[11.5px] leading-relaxed text-muted-foreground">
              <li>Save WHATSAPP_TOKEN, WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_VERIFY_TOKEN and WHATSAPP_APP_SECRET in Secrets.</li>
              <li>Publish the app.</li>
              <li>
                In Meta, set the callback URL to your published address followed by{" "}
                <span className="font-mono text-[10.5px]">/api/public-routes/whatsapp-webhook</span> and the verify token
                to WHATSAPP_VERIFY_TOKEN.
              </li>
              <li>Subscribe the app to the messages field, then send a test message from a phone.</li>
            </ol>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-card p-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-[#25D366] text-white">
              <WhatsAppIcon className="h-5 w-5" />
            </span>
            <div>
              <p className="text-[13px] font-medium">Official support line</p>
              <p className="text-[11.5px] text-muted-foreground">{SUPPORT_WHATSAPP_NUMBER}</p>
            </div>
          </div>
          <WhatsAppSupportLink className="text-[11.5px]">Open chat</WhatsAppSupportLink>
        </div>
      </section>

      <section>
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl">Knowledge base</h2>
            <p className="text-[11.5px] text-muted-foreground">Approved answers the assistant prefers.</p>
          </div>
          <KnowledgeDialog
            onSaved={() => queryClient.invalidateQueries({ queryKey: ["support-knowledge"] })}
            trigger={
              <Button size="sm" className="rounded-full">
                <Plus className="mr-1 h-3.5 w-3.5" /> Add
              </Button>
            }
          />
        </div>

        {knowledgeQuery.isLoading ? (
          <div className="mt-3 space-y-2">{[0, 1].map((row) => <Skeleton key={row} className="h-16 rounded-xl" />)}</div>
        ) : entries.length === 0 ? (
          <p className="mt-3 rounded-xl border border-dashed border-border p-6 text-center text-[12px] text-muted-foreground">
            No approved answers yet. The assistant still answers from its general policy.
          </p>
        ) : (
          <div className="mt-3 divide-y divide-border rounded-2xl border border-border bg-card">
            {entries.map((entry) => (
              <div key={entry.id} className="flex items-start gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="text-[12.5px] font-medium">{entry.question}</p>
                  <p className="mt-0.5 line-clamp-2 text-[11.5px] leading-relaxed text-muted-foreground">{entry.answer}</p>
                  <p className="mt-1 text-[10.5px] uppercase tracking-[0.1em] text-muted-foreground">{entry.category}</p>
                </div>
                <div className="flex shrink-0 items-center gap-0.5">
                  <KnowledgeDialog
                    entry={entry}
                    onSaved={() => queryClient.invalidateQueries({ queryKey: ["support-knowledge"] })}
                    trigger={
                      <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Edit answer">
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                    }
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-muted-foreground"
                    onClick={() => remove(entry)}
                    aria-label="Delete answer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="font-display text-xl">Recent conversations</h2>
        <p className="text-[11.5px] text-muted-foreground">Messages handled by the assistant.</p>
        {conversationsQuery.isLoading ? (
          <div className="mt-3 space-y-2">{[0, 1].map((row) => <Skeleton key={row} className="h-16 rounded-xl" />)}</div>
        ) : conversations.length === 0 ? (
          <p className="mt-3 flex items-center gap-2 rounded-xl border border-dashed border-border p-6 text-[12px] text-muted-foreground">
            <MessageCircle className="h-4 w-4" /> No conversations yet.
          </p>
        ) : (
          <div className="mt-3 divide-y divide-border rounded-2xl border border-border bg-card">
            {conversations.map((row) => (
              <div key={row.id} className="px-4 py-3">
                <div className="flex items-center justify-between gap-3">
                  <p className="truncate text-[12.5px] font-medium">
                    {row.student_name || row.from_number}
                  </p>
                  <span className="shrink-0 text-[10.5px] text-muted-foreground">{formatDate(row.created_date)}</span>
                </div>
                <p className="mt-1 line-clamp-2 text-[11.5px] leading-relaxed">{row.message}</p>
                {row.reply ? (
                  <p className="mt-1 line-clamp-2 text-[11.5px] leading-relaxed text-muted-foreground">{row.reply}</p>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}