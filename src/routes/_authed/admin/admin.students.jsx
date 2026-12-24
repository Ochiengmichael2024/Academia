import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { adminListStudents } from "@/lib/admin-fns";
import { formatDate } from "@/lib/format";

export const Route = createFileRoute("/_authed/admin/students")({
  component: StudentsPage,
});

function StudentsPage() {
  const listFn = useServerFn(adminListStudents);
  const { data, isLoading } = useQuery({ queryKey: ["admin-students"], queryFn: () => listFn() });
  const [term, setTerm] = useState("");

  const students = (data?.students ?? []).filter((student) => {
    const needle = term.trim().toLowerCase();
    if (!needle) return true;
    return [student.name, student.email, student.phone, student.course].join(" ").toLowerCase().includes(needle);
  });

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={term}
          onChange={(event) => setTerm(event.target.value)}
          placeholder="Search students"
          className="h-10 rounded-full pl-10 text-[12.5px]"
        />
      </div>

      {isLoading ? (
        <div className="space-y-2.5">{[0, 1, 2].map((row) => <Skeleton key={row} className="h-20 rounded-2xl" />)}</div>
      ) : students.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-10 text-center">
          <p className="font-display text-xl">No students yet</p>
          <p className="mt-1.5 text-[12px] text-muted-foreground">Registered students appear here.</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {students.map((student) => (
            <div key={student.id} className="rounded-2xl border border-border bg-card p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-medium">{student.name}</p>
                  <p className="truncate text-[11px] text-muted-foreground">{student.email}</p>
                  <p className="text-[11px] text-muted-foreground">{student.phone || "No phone number"}</p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[10.5px] ${
                    student.paid ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400" : "bg-secondary text-muted-foreground"
                  }`}
                >
                  {student.paid ? "Paid" : "Not paid"}
                </span>
              </div>
              <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[10.5px] text-muted-foreground">
                <span>{student.course}</span>
                <span>{student.year}</span>
                <span>{student.semester}</span>
                <span>Joined {formatDate(student.joined)}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}