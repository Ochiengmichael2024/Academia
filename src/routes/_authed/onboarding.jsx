import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/lib/AuthContext";
import { useCatalog } from "@/hooks/useCatalog";

export const Route = createFileRoute("/_authed/onboarding")({
  head: () => ({ meta: [{ title: "Set up your profile · Academic Resource Hub" }] }),
  component: Onboarding,
});

function Onboarding() {
  const { user, refresh } = useAuth();
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    student_name: user?.student_name || user?.full_name || "",
    phone: user?.phone ?? "",
    course_id: user?.course_id ?? "",
    academic_year_id: user?.academic_year_id ?? "",
    semester_id: user?.semester_id ?? "",
  });

  const { data: catalog } = useCatalog();

  const courses = (catalog?.courses ?? []).filter((course) => course.active !== false);
  const years = (catalog?.years ?? []).filter((year) => year.course_id === form.course_id);
  const semesters = (catalog?.semesters ?? []).filter((semester) => semester.academic_year_id === form.academic_year_id);

  async function submit(event) {
    event.preventDefault();
    if (!form.student_name.trim() || !form.course_id || !form.academic_year_id || !form.semester_id) {
      toast.error("Complete every field to continue.");
      return;
    }
    setSaving(true);
    try {
      await base44.auth.updateMe(form);
      await refresh();
      navigate({ to: "/" });
    } catch {
      toast.error("Could not save your details. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-md">
      <p className="eyebrow">Step 1 of 1</p>
      <h1 className="mt-2 font-display text-[34px] leading-[1.05] tracking-tight">Set up your academic profile</h1>
      <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
        Your papers and notes are filtered to your course, year and semester.
      </p>

      <form onSubmit={submit} className="mt-7 space-y-4">
        <div className="space-y-1.5">
          <Label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Full name</Label>
          <Input
            value={form.student_name}
            onChange={(event) => setForm({ ...form, student_name: event.target.value })}
            placeholder="Amina Wanjiku"
            className="h-11 rounded-xl"
          />
        </div>
        <div className="space-y-1.5">
          <Label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Phone number</Label>
          <Input
            inputMode="tel"
            value={form.phone}
            onChange={(event) => setForm({ ...form, phone: event.target.value })}
            placeholder="0712 345 678"
            className="h-11 rounded-xl"
          />
        </div>
        <div className="space-y-1.5">
          <Label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Course of study</Label>
          <Select
            value={form.course_id}
            onValueChange={(value) => setForm({ ...form, course_id: value, academic_year_id: "", semester_id: "" })}
          >
            <SelectTrigger className="h-11 rounded-xl"><SelectValue placeholder="Select your course" /></SelectTrigger>
            <SelectContent>
              {courses.map((course) => (
                <SelectItem key={course.id} value={course.id}>{course.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Year of study</Label>
            <Select
              value={form.academic_year_id}
              onValueChange={(value) => setForm({ ...form, academic_year_id: value, semester_id: "" })}
              disabled={!form.course_id}
            >
              <SelectTrigger className="h-11 rounded-xl"><SelectValue placeholder="Year" /></SelectTrigger>
              <SelectContent>
                {years.map((year) => <SelectItem key={year.id} value={year.id}>{year.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Semester</Label>
            <Select
              value={form.semester_id}
              onValueChange={(value) => setForm({ ...form, semester_id: value })}
              disabled={!form.academic_year_id}
            >
              <SelectTrigger className="h-11 rounded-xl"><SelectValue placeholder="Semester" /></SelectTrigger>
              <SelectContent>
                {semesters.map((semester) => <SelectItem key={semester.id} value={semester.id}>{semester.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>
        <Button type="submit" disabled={saving} className="h-12 w-full rounded-xl text-[13px]">
          {saving ? "Saving..." : "Continue to dashboard"}
        </Button>
      </form>
    </div>
  );
}