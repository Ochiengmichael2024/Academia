import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { StructureDialog } from "@/components/admin/StructureDialog";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { adminDeleteNode } from "@/lib/admin-fns";
import { useCatalog } from "@/hooks/useCatalog";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/admin/structure")({
  component: StructurePage,
});

function Section({ title, action, children }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function Row({ item, active, onSelect, onDelete }) {
  return (
    <div className={cn("flex items-center gap-2 rounded-xl px-2 py-1.5", active && "bg-secondary")}>
      <button type="button" onClick={onSelect} className="min-w-0 flex-1 text-left">
        <span className="block truncate text-[12.5px] font-medium">{item.name}</span>
        {item.code ? <span className="block text-[10.5px] text-muted-foreground">{item.code}</span> : null}
      </button>
      <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground" onClick={onDelete} aria-label="Delete">
        <Trash2 className="h-3.5 w-3.5" />
      </Button>
    </div>
  );
}

function StructurePage() {
  const queryClient = useQueryClient();
  const deleteFn = useServerFn(adminDeleteNode);
  const { data } = useCatalog();
  const [courseId, setCourseId] = useState("");
  const [yearId, setYearId] = useState("");
  const [semesterId, setSemesterId] = useState("");
  const [pending, setPending] = useState(null);

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["catalog"] });
  const courses = data?.courses ?? [];
  const years = (data?.years ?? []).filter((year) => year.course_id === courseId);
  const semesters = (data?.semesters ?? []).filter((semester) => semester.academic_year_id === yearId);
  const units = (data?.units ?? []).filter((unit) => unit.semester_id === semesterId);

  async function remove() {
    if (!pending) return;
    try {
      await deleteFn({ data: { type: pending.type, id: pending.item.id } });
      toast.success("Removed");
      setPending(null);
      refresh();
    } catch {
      toast.error("Could not remove it.");
    }
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-border bg-card p-4">
        <p className="mb-2 text-[11px] uppercase tracking-[0.16em] text-muted-foreground">Course</p>
        <Select
          value={courseId}
          onValueChange={(value) => {
            setCourseId(value);
            setYearId("");
            setSemesterId("");
          }}
        >
          <SelectTrigger className="h-11 rounded-xl"><SelectValue placeholder="Select a course" /></SelectTrigger>
          <SelectContent>
            {courses.map((course) => <SelectItem key={course.id} value={course.id}>{course.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {courseId ? (
        <Section
          title="Years of study"
          action={
            <StructureDialog
              type="year"
              courseId={courseId}
              onSaved={refresh}
              trigger={<Button size="sm" variant="outline" className="h-8 rounded-full"><Plus className="mr-1 h-3 w-3" /> Add</Button>}
            />
          }
        >
          {years.length === 0 ? (
            <p className="text-[12px] text-muted-foreground">No years yet.</p>
          ) : (
            years.map((year) => (
              <Row
                key={year.id}
                item={year}
                active={year.id === yearId}
                onSelect={() => {
                  setYearId(year.id);
                  setSemesterId("");
                }}
                onDelete={() => setPending({ type: "year", item: year })}
              />
            ))
          )}
        </Section>
      ) : null}

      {yearId ? (
        <Section
          title="Semesters"
          action={
            <StructureDialog
              type="semester"
              courseId={courseId}
              yearId={yearId}
              onSaved={refresh}
              trigger={<Button size="sm" variant="outline" className="h-8 rounded-full"><Plus className="mr-1 h-3 w-3" /> Add</Button>}
            />
          }
        >
          {semesters.length === 0 ? (
            <p className="text-[12px] text-muted-foreground">No semesters yet.</p>
          ) : (
            semesters.map((semester) => (
              <Row
                key={semester.id}
                item={semester}
                active={semester.id === semesterId}
                onSelect={() => setSemesterId(semester.id)}
                onDelete={() => setPending({ type: "semester", item: semester })}
              />
            ))
          )}
        </Section>
      ) : null}

      {semesterId ? (
        <Section
          title="Units"
          action={
            <StructureDialog
              type="unit"
              courseId={courseId}
              yearId={yearId}
              semesterId={semesterId}
              onSaved={refresh}
              trigger={<Button size="sm" variant="outline" className="h-8 rounded-full"><Plus className="mr-1 h-3 w-3" /> Add</Button>}
            />
          }
        >
          {units.length === 0 ? (
            <p className="text-[12px] text-muted-foreground">No units in this semester yet.</p>
          ) : (
            units.map((unit) => (
              <Row
                key={unit.id}
                item={unit}
                onSelect={() => {}}
                onDelete={() => setPending({ type: "unit", item: unit })}
              />
            ))
          )}
        </Section>
      ) : null}

      <AlertDialog open={Boolean(pending)} onOpenChange={(open) => !open && setPending(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {pending?.item?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              Resources already uploaded stay in the library. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={remove}>Remove</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}