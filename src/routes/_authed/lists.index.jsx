import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronRight, ListPlus, Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/lib/AuthContext";
import { createStudyList, listStudyLists } from "@/lib/studyLists";

export const Route = createFileRoute("/_authed/lists/")({
  head: () => ({ meta: [{ title: "Study lists · Academic Resource Hub" }] }),
  component: ListsPage,
});

function ListsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [creating, setCreating] = useState(false);

  const { data: lists = [], isLoading } = useQuery({
    queryKey: ["studyLists", user?.id],
    queryFn: () => listStudyLists(user.id),
    enabled: Boolean(user?.id),
  });

  async function create(event) {
    event.preventDefault();
    if (!user?.id || !name.trim()) return;
    setCreating(true);
    try {
      const created = await createStudyList(user.id, name);
      setName("");
      queryClient.invalidateQueries({ queryKey: ["studyLists"] });
      toast.success("Study list created");
      navigate({ to: "/lists/$listId", params: { listId: created.id } });
    } catch {
      toast.error("Could not create that list.");
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow">Your library</p>
        <h1 className="mt-2 font-display text-[32px] leading-none tracking-tight">Study lists</h1>
        <p className="mt-2 max-w-md text-[12.5px] leading-relaxed text-muted-foreground">
          Group papers and notes into lists for each unit, test or revision plan.
        </p>
      </div>

      <form onSubmit={create} className="flex gap-2">
        <Input
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="New list name, e.g. Semester 1 revision"
          className="h-11 rounded-xl"
        />
        <Button type="submit" className="h-11 rounded-xl px-4" disabled={creating || !name.trim()}>
          {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
          <span className="hidden sm:inline">Create</span>
        </Button>
      </form>

      {isLoading ? (
        <div className="space-y-2.5">
          {[0, 1, 2].map((row) => (
            <Skeleton key={row} className="h-[74px] rounded-2xl" />
          ))}
        </div>
      ) : lists.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-10 text-center">
          <ListPlus className="mx-auto h-6 w-6 text-muted-foreground" strokeWidth={1.5} />
          <p className="mt-3 font-display text-xl">No lists yet</p>
          <p className="mx-auto mt-1.5 max-w-xs text-[12px] leading-relaxed text-muted-foreground">
            Create a list above, then add papers and notes to it while reading.
          </p>
          <Button asChild variant="outline" className="mt-4 rounded-xl">
            <Link to="/materials">Browse materials</Link>
          </Button>
        </div>
      ) : (
        <div className="space-y-2.5">
          {lists.map((list) => (
            <Link
              key={list.id}
              to="/lists/$listId"
              params={{ listId: list.id }}
              className="group flex items-center gap-3.5 rounded-2xl border border-border bg-card p-4 transition-all hover:border-foreground/25 hover:shadow-[0_6px_24px_-12px_rgba(0,0,0,0.25)]"
            >
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-secondary text-foreground">
                <ListPlus className="h-[19px] w-[19px]" strokeWidth={1.6} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13.5px] font-medium leading-snug">{list.name}</span>
                <span className="mt-0.5 block text-[11.5px] text-muted-foreground">
                  {list.count} {list.count === 1 ? "item" : "items"}
                </span>
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}