import { useState } from "react";
import { createFileRoute, Link, useNavigate, useRouter } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, ListPlus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ResourceCard } from "@/components/ResourceCard";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { deleteStudyList, getStudyList, listStudyListItems, removeStudyListItem } from "@/lib/studyLists";

export const Route = createFileRoute("/_authed/lists/$listId")({
  head: () => ({ meta: [{ title: "Study list · Academic Resource Hub" }] }),
  component: StudyListPage,
});

function StudyListPage() {
  const { listId } = Route.useParams();
  const navigate = useNavigate();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [deleting, setDeleting] = useState(false);

  function goBack() {
    if (window.history.length > 1) router.history.back();
    else navigate({ to: "/lists" });
  }

  const listQuery = useQuery({ queryKey: ["studyList", listId], queryFn: () => getStudyList(listId) });
  const itemsQuery = useQuery({ queryKey: ["studyListItems", listId], queryFn: () => listStudyListItems(listId) });

  const items = itemsQuery.data ?? [];

  async function remove(row) {
    const key = ["studyListItems", listId];
    const previous = queryClient.getQueryData(key);
    queryClient.setQueryData(key, (old) => (old ?? []).filter((item) => item.id !== row.id));
    try {
      await removeStudyListItem(row.id);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["studyListItems", listId] }),
        queryClient.invalidateQueries({ queryKey: ["studyLists"] }),
      ]);
      toast.success("Removed from list");
    } catch {
      queryClient.setQueryData(key, previous);
      toast.error("Could not remove this item.");
    }
  }

  async function removeList() {
    setDeleting(true);
    queryClient.setQueriesData({ queryKey: ["studyLists"] }, (old) =>
      Array.isArray(old) ? old.filter((list) => list.id !== listId) : old,
    );
    try {
      await deleteStudyList(listId);
      queryClient.invalidateQueries({ queryKey: ["studyLists"] });
      toast.success("List deleted");
      navigate({ to: "/lists" });
    } catch {
      queryClient.invalidateQueries({ queryKey: ["studyLists"] });
      toast.error("Could not delete this list.");
      setDeleting(false);
    }
  }

  if (listQuery.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-5 w-24" />
        <Skeleton className="h-9 w-2/3" />
        <Skeleton className="h-[74px] rounded-2xl" />
      </div>
    );
  }

  if (!listQuery.data) {
    return (
      <div className="rounded-2xl border border-dashed border-border p-10 text-center">
        <p className="font-display text-xl">List not found</p>
        <p className="mt-1.5 text-[12px] text-muted-foreground">It may have been deleted.</p>
        <Button asChild variant="outline" className="mt-4 rounded-xl">
          <Link to="/lists">Back to study lists</Link>
        </Button>
      </div>
    );
  }

  const list = listQuery.data;

  return (
    <div className="space-y-5">
      <button
        type="button"
        onClick={goBack}
        className="inline-flex items-center gap-1 text-[12px] text-muted-foreground transition-colors hover:text-foreground"
      >
        <ChevronLeft className="h-4 w-4" /> Study lists
      </button>

      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="eyebrow">Study list</p>
          <h1 className="mt-1.5 font-display text-[28px] leading-tight tracking-tight">{list.name}</h1>
          <p className="mt-1 text-[12px] text-muted-foreground">
            {items.length} {items.length === 1 ? "item" : "items"}
          </p>
        </div>

        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="outline" size="icon" className="h-10 w-10 shrink-0 rounded-full" aria-label="Delete list">
              <Trash2 className="h-4 w-4" />
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete this list?</AlertDialogTitle>
              <AlertDialogDescription>
                The list and its items are removed. The papers and notes themselves stay in the library.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={removeList} disabled={deleting}>
                Delete list
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>

      {itemsQuery.isLoading ? (
        <div className="space-y-2.5">
          {[0, 1, 2].map((row) => (
            <Skeleton key={row} className="h-[74px] rounded-2xl" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-10 text-center">
          <ListPlus className="mx-auto h-6 w-6 text-muted-foreground" strokeWidth={1.5} />
          <p className="mt-3 font-display text-xl">This list is empty</p>
          <p className="mx-auto mt-1.5 max-w-xs text-[12px] leading-relaxed text-muted-foreground">
            Open a paper or note and use the list button to add it here.
          </p>
          <Button asChild variant="outline" className="mt-4 rounded-xl">
            <Link to="/materials">Browse materials</Link>
          </Button>
        </div>
      ) : (
        <div className="space-y-2.5">
          {items.map((row) => (
            <div key={row.id} className="flex items-center gap-2">
              <ResourceCard
                className="flex-1"
                kind={row.resource_type}
                to={`/view/${row.resource_type}/${row.resource_id}`}
                resource={{
                  id: row.resource_id,
                  title: row.title,
                  unit_name: row.unit_name,
                  unit_code: row.unit_code,
                  meta: row.meta,
                }}
              />
              <Button
                variant="ghost"
                size="icon"
                className="h-10 w-10 shrink-0 rounded-full text-muted-foreground"
                onClick={() => remove(row)}
                aria-label="Remove from list"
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