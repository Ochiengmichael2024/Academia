import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Bookmark, ListPlus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ResourceCard } from "@/components/ResourceCard";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { listBookmarks, toggleBookmark } from "@/lib/server-fns";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/saved")({
  head: () => ({ meta: [{ title: "Saved · Academic Resource Hub" }] }),
  component: SavedPage,
});

function SavedPage() {
  const [tab, setTab] = useState("paper");
  const queryClient = useQueryClient();
  const listFn = useServerFn(listBookmarks);
  const bookmarkFn = useServerFn(toggleBookmark);
  const { data, isLoading } = useQuery({ queryKey: ["bookmarks"], queryFn: () => listFn() });

  const rows = tab === "paper" ? data?.papers ?? [] : data?.notes ?? [];

  async function remove(row) {
    const key = ["bookmarks"];
    const previous = queryClient.getQueryData(key);
    queryClient.setQueryData(key, (old) =>
      old
        ? {
            papers: (old.papers ?? []).filter((item) => item.id !== row.id),
            notes: (old.notes ?? []).filter((item) => item.id !== row.id),
          }
        : old,
    );
    try {
      await bookmarkFn({ data: { kind: row.resource_type, id: row.resource_id } });
      await queryClient.invalidateQueries({ queryKey: ["bookmarks"] });
      toast.success("Removed from saved");
    } catch {
      queryClient.setQueryData(key, previous);
      toast.error("Could not remove this item.");
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Your library</p>
          <h1 className="mt-2 font-display text-[32px] leading-none tracking-tight">Saved materials</h1>
        </div>
        <Link
          to="/lists"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-[11.5px] font-medium"
        >
          <ListPlus className="h-3.5 w-3.5" /> Study lists
        </Link>
      </div>

      <div className="flex rounded-full bg-secondary p-1">
        {[
          { value: "paper", label: "Examination papers" },
          { value: "note", label: "Lecture notes" },
        ].map((item) => (
          <button
            key={item.value}
            type="button"
            onClick={() => setTab(item.value)}
            className={cn(
              "flex-1 rounded-full py-2 text-[12px] transition-all",
              tab === item.value ? "bg-background font-medium shadow-sm" : "text-muted-foreground",
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="space-y-2.5">{[0, 1, 2].map((row) => <Skeleton key={row} className="h-[74px] rounded-2xl" />)}</div>
      ) : rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-10 text-center">
          <Bookmark className="mx-auto h-6 w-6 text-muted-foreground" strokeWidth={1.5} />
          <p className="mt-3 font-display text-xl">Nothing saved yet</p>
          <p className="mx-auto mt-1.5 max-w-xs text-[12px] leading-relaxed text-muted-foreground">
            Bookmark a document while reading it and it will appear here.
          </p>
          <Button asChild variant="outline" className="mt-4 rounded-xl">
            <Link to="/materials">Browse materials</Link>
          </Button>
        </div>
      ) : (
        <div className="space-y-2.5">
          {rows.map((row) => (
            <div key={row.id} className="flex items-center gap-2">
              <ResourceCard
                className="flex-1"
                kind={row.resource_type}
                to={`/view/${row.resource_type}/${row.resource_id}`}
                resource={{ id: row.resource_id, title: row.title, unit_name: row.unit_name, unit_code: row.unit_code, meta: row.meta }}
              />
              <Button
                variant="ghost"
                size="icon"
                className="h-10 w-10 shrink-0 rounded-full text-muted-foreground"
                onClick={() => remove(row)}
                aria-label="Remove saved item"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}