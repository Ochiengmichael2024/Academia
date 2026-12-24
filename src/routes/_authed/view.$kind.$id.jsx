import { useState } from "react";
import { createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ChevronLeft, Bookmark, ListPlus, Lock } from "lucide-react";
import { toast } from "sonner";
import { AddToListDialog } from "@/components/AddToListDialog";
import { DocumentViewer } from "@/components/DocumentViewer";
import { PaywallCard } from "@/components/PaywallCard";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { openResource, toggleBookmark } from "@/lib/server-fns";
import { formatDate } from "@/lib/format";

export const Route = createFileRoute("/_authed/view/$kind/$id")({
  head: () => ({ meta: [{ title: "Document · Academic Resource Hub" }] }),
  component: ResourceViewPage,
});

function ResourceViewPage() {
  const { kind, id } = Route.useParams();
  const navigate = useNavigate();
  const router = useRouter();
  const queryClient = useQueryClient();
  const openFn = useServerFn(openResource);
  const bookmarkFn = useServerFn(toggleBookmark);
  const [pickerOpen, setPickerOpen] = useState(false);

  const valid = kind === "paper" || kind === "note";
  const { data, isLoading, refetch } = useQuery({
    queryKey: ["resource", kind, id],
    queryFn: () => openFn({ data: { kind, id } }),
    enabled: valid,
  });

  if (!valid) {
    return <p className="text-sm text-muted-foreground">This document could not be found.</p>;
  }

  function goBack() {
    if (window.history.length > 1) router.history.back();
    else navigate({ to: "/materials", search: { kind } });
  }

  async function toggleSave() {
    const key = ["resource", kind, id];
    const previous = queryClient.getQueryData(key);
    queryClient.setQueryData(key, (old) => (old ? { ...old, saved: !old.saved } : old));
    try {
      const result = await bookmarkFn({ data: { kind, id } });
      toast.success(result.saved ? "Saved to your materials" : "Removed from saved");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["resource", kind, id] }),
        queryClient.invalidateQueries({ queryKey: ["bookmarks"] }),
        queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
      ]);
    } catch {
      queryClient.setQueryData(key, previous);
      toast.error("Could not update your saved materials.");
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-6 w-28" />
        <Skeleton className="h-9 w-3/4" />
        <Skeleton className="h-[60vh] rounded-2xl" />
      </div>
    );
  }

  if (data?.notFound) {
    return (
      <div className="rounded-2xl border border-dashed border-border p-10 text-center">
        <p className="font-display text-xl">Document not found</p>
        <p className="mt-1.5 text-[12px] text-muted-foreground">It may have been removed by the administrator.</p>
        <Button variant="outline" className="mt-4 rounded-xl" onClick={() => navigate({ to: "/materials" })}>
          Back to materials
        </Button>
      </div>
    );
  }

  const resource = data?.resource;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <button
        type="button"
        onClick={goBack}
        className="inline-flex items-center gap-1 text-[12px] text-muted-foreground transition-colors hover:text-foreground"
      >
        <ChevronLeft className="h-4 w-4" /> Materials
      </button>

      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="eyebrow">{kind === "paper" ? "Examination paper" : "Lecture note"}</p>
          <h1 className="mt-1.5 font-display text-[26px] leading-tight tracking-tight">{resource?.title}</h1>
          <p className="mt-1 text-[12px] text-muted-foreground">
            {resource?.unit_code ? `${resource.unit_code} · ` : ""}
            {resource?.unit_name}
            {resource?.meta ? ` · ${resource.meta}` : ""}
          </p>
          {resource?.created_date ? (
            <p className="mt-1 text-[11px] text-muted-foreground/80">Uploaded {formatDate(resource.created_date)}</p>
          ) : null}
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <Button
            variant="outline"
            size="icon"
            className="h-10 w-10 rounded-full"
            onClick={() => setPickerOpen(true)}
            aria-label="Add to study list"
          >
            <ListPlus className="h-4 w-4" />
          </Button>
          {data?.unlocked ? (
            <Button
              variant="outline"
              size="icon"
              className="h-10 w-10 rounded-full"
              onClick={toggleSave}
              aria-label="Bookmark document"
            >
              <Bookmark className={data?.saved ? "h-4 w-4 fill-current" : "h-4 w-4"} />
            </Button>
          ) : null}
        </div>
      </div>

      {!data?.unlocked ? (
        <PaywallCard
          onUnlocked={() => refetch()}
          onLater={() => navigate({ to: "/materials", search: { kind } })}
        />
      ) : data?.signed_url ? (
        <>
          <DocumentViewer url={data.signed_url} title={resource?.title} />
          <p className="rounded-xl bg-secondary px-4 py-3 text-[11px] leading-relaxed text-muted-foreground">
            Reading inside the application. Documents cannot be downloaded.
          </p>
        </>
      ) : (
        <div className="rounded-2xl border border-dashed border-border p-10 text-center">
          <Lock className="mx-auto h-6 w-6 text-muted-foreground" strokeWidth={1.5} />
          <p className="mt-3 font-display text-xl">No document attached</p>
          <p className="mx-auto mt-1.5 max-w-xs text-[12px] leading-relaxed text-muted-foreground">
            This record exists but its PDF has not been uploaded yet. Please check back soon.
          </p>
        </div>
      )}

      <AddToListDialog open={pickerOpen} onOpenChange={setPickerOpen} resource={resource} />
    </div>
  );
}