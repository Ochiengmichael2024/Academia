import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { CourseDialog } from "@/components/admin/CourseDialog";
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
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { adminDeleteCourse, adminSaveCourse } from "@/lib/admin-fns";
import { useCatalog } from "@/hooks/useCatalog";

export const Route = createFileRoute("/_authed/admin/courses")({
  component: CoursesPage,
});

function CoursesPage() {
  const queryClient = useQueryClient();
  const saveFn = useServerFn(adminSaveCourse);
  const deleteFn = useServerFn(adminDeleteCourse);
  const { data, isLoading } = useCatalog();
  const [pending, setPending] = useState(null);

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["catalog"] });

  async function toggle(course, active) {
    queryClient.setQueryData(["catalog"], (old) =>
      old
        ? { ...old, courses: (old.courses ?? []).map((item) => (item.id === course.id ? { ...item, active } : item)) }
        : old,
    );
    try {
      await saveFn({
        data: { id: course.id, name: course.name, code: course.code, description: course.description ?? "", active },
      });
      refresh();
    } catch {
      queryClient.invalidateQueries({ queryKey: ["catalog"] });
      toast.error("Could not update the course.");
    }
  }

  async function remove() {
    if (!pending) return;
    try {
      await deleteFn({ data: { id: pending.id } });
      toast.success("Course deleted");
      setPending(null);
      refresh();
    } catch {
      toast.error("Could not delete the course.");
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[12px] text-muted-foreground">{data?.courses?.length ?? 0} courses</p>
        <CourseDialog
          onSaved={refresh}
          trigger={
            <Button size="sm" className="h-9 rounded-full">
              <Plus className="mr-1.5 h-3.5 w-3.5" /> New course
            </Button>
          }
        />
      </div>

      {isLoading ? (
        <div className="space-y-2.5">{[0, 1, 2].map((row) => <Skeleton key={row} className="h-20 rounded-2xl" />)}</div>
      ) : (
        <div className="space-y-2.5">
          {(data?.courses ?? []).map((course) => (
            <div key={course.id} className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4">
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-medium">{course.name}</p>
                <p className="text-[11px] text-muted-foreground">
                  {course.code} · {(data?.units ?? []).filter((unit) => unit.course_id === course.id).length} units
                </p>
              </div>
              <Switch checked={course.active !== false} onCheckedChange={(checked) => toggle(course, checked)} />
              <CourseDialog
                course={course}
                onSaved={refresh}
                trigger={
                  <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Edit course">
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                }
              />
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-muted-foreground"
                aria-label="Delete course"
                onClick={() => setPending(course)}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          ))}
        </div>
      )}

      <AlertDialog open={Boolean(pending)} onOpenChange={(open) => !open && setPending(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {pending?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              Students on this course lose it from their profile. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={remove}>Delete course</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}