import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Search, X } from "lucide-react";
import { ResourceCard } from "@/components/ResourceCard";
import { ResourceFilters } from "@/components/ResourceFilters";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { listResources } from "@/lib/server-fns";
import { useMyContext } from "@/hooks/useMyContext";
import { useCatalog } from "@/hooks/useCatalog";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/materials")({
  validateSearch: (search) => ({
    kind: search.kind === "note" ? "note" : search.kind === "paper" ? "paper" : undefined,
    q: typeof search.q === "string" ? search.q : undefined,
  }),
  head: () => ({ meta: [{ title: "Search · Academic Resource Hub" }] }),
  component: MaterialsPage,
});

const EMPTY_FILTERS = { academic_year_id: "", semester_id: "", unit_id: "", exam_type: "" };

function MaterialsPage() {
  const { kind: kindParam, q: qParam } = Route.useSearch();
  const kind = kindParam ?? "paper";
  const navigate = useNavigate();
  const { data: ctx } = useMyContext();
  const [term, setTerm] = useState(qParam ?? "");
  const [debounced, setDebounced] = useState(qParam ?? "");
  const [filters, setFilters] = useState(EMPTY_FILTERS);

  const listFn = useServerFn(listResources);
  const { data: catalog } = useCatalog();

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(term), 350);
    return () => clearTimeout(timer);
  }, [term]);

  useEffect(() => {
    if (qParam !== undefined) {
      setTerm(qParam);
      setDebounced(qParam);
    }
  }, [qParam]);

  const query = useInfiniteQuery({
    queryKey: ["resources", kind, debounced, filters],
    queryFn: ({ pageParam }) =>
      listFn({
        data: {
          kind,
          q: debounced || undefined,
          academic_year_id: filters.academic_year_id || undefined,
          semester_id: filters.semester_id || undefined,
          unit_id: filters.unit_id || undefined,
          exam_type: filters.exam_type || undefined,
          cursor: pageParam,
        },
      }),
    initialPageParam: undefined,
    getNextPageParam: (last) => (last?.has_more ? last.next_cursor : undefined),
  });

  const items = query.data?.pages.flatMap((page) => page.items ?? []) ?? [];
  const unlocked = ctx?.unlocked ?? false;

  return (
    <div className="space-y-5">
      <div>
        <p className="eyebrow">Library</p>
        <h1 className="mt-2 font-display text-[32px] leading-none tracking-tight">Search</h1>
      </div>

      <div className="flex rounded-full bg-secondary p-1">
        {[
          { value: "paper", label: "Examination papers" },
          { value: "note", label: "Lecture notes" },
        ].map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => navigate({ to: "/materials", search: (prev) => ({ ...prev, kind: tab.value }), replace: true })}
            className={cn(
              "flex-1 rounded-full py-2 text-[12px] transition-all",
              kind === tab.value ? "bg-background font-medium shadow-sm" : "text-muted-foreground",
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={term}
          onChange={(event) => setTerm(event.target.value)}
          placeholder="Search examination papers, lecture notes, units or topics..."
          className="h-12 rounded-2xl border-border pl-11 pr-10 text-[13px]"
        />
        {term ? (
          <button
            type="button"
            onClick={() => setTerm("")}
            aria-label="Clear search"
            className="absolute right-3 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-full bg-secondary"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        ) : null}
      </div>

      <div className="flex items-center justify-between gap-3">
        <p className="text-[11.5px] text-muted-foreground">
          {query.isLoading ? "Loading..." : `${items.length} ${items.length === 1 ? "result" : "results"}`}
        </p>
        <ResourceFilters
          catalog={catalog}
          courseId={ctx?.user?.course_id}
          value={filters}
          onChange={setFilters}
          kind={kind}
        />
      </div>

      {query.isLoading ? (
        <div className="space-y-2.5">
          {[0, 1, 2, 3].map((row) => <Skeleton key={row} className="h-[74px] rounded-2xl" />)}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-10 text-center">
          <p className="font-display text-xl">Nothing here yet</p>
          <p className="mx-auto mt-1.5 max-w-xs text-[12px] leading-relaxed text-muted-foreground">
            No {kind === "paper" ? "papers" : "notes"} match your search and filters. Try a different unit or clear the
            filters.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {items.map((resource) => (
            <ResourceCard key={`${resource.kind}-${resource.id}`} resource={resource} kind={kind} locked={!unlocked} />
          ))}
        </div>
      )}

      {query.hasNextPage ? (
        <Button
          variant="outline"
          className="h-11 w-full rounded-xl"
          onClick={() => query.fetchNextPage()}
          disabled={query.isFetchingNextPage}
        >
          {query.isFetchingNextPage ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
          Load more
        </Button>
      ) : null}
    </div>
  );
}