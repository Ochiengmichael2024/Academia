import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";

const list = (res) => (Array.isArray(res) ? res : (res?.items ?? []));

function assertAdmin(user) {
  if (user?.role !== "admin") {
    throw Object.assign(new Error("Administrator access required"), { status: 403 });
  }
}

const shape = (record, kind) => ({
  id: record.id,
  kind,
  title: record.title,
  unit_id: record.unit_id,
  unit_name: record.unit_name ?? "",
  unit_code: record.unit_code ?? "",
  course_id: record.course_id ?? "",
  academic_year_id: record.academic_year_id ?? "",
  academic_year_name: record.academic_year_name ?? "",
  semester_id: record.semester_id ?? "",
  semester_name: record.semester_name ?? "",
  exam_type: record.exam_type ?? "",
  exam_year: record.exam_year ?? "",
  topic: record.topic ?? "",
  file_name: record.file_name ?? "",
  has_file: Boolean(record.file_uri),
  views: record.views ?? 0,
  created_date: record.created_date ?? "",
});

export const adminOverview = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    assertAdmin(context.user);
    const base44 = context.getBase44();
    const svc = base44.asServiceRole.entities;

    const [users, paperCount, noteCount, payments, recentPapers, recentNotes] = await Promise.all([
      svc.User.list(),
      svc.ExamPaper.count({}),
      svc.LectureNote.count({}),
      svc.Payment.list({ sort: "-created_date", limit: 200 }),
      svc.ExamPaper.list({ sort: "-created_date", limit: 3 }),
      svc.LectureNote.list({ sort: "-created_date", limit: 3 }),
    ]);

    const students = list(users).filter((u) => u.role !== "admin");
    const rows = list(payments);
    const successful = rows.filter((p) => p.status === "successful");

    return {
      students: students.length,
      papers: paperCount ?? 0,
      notes: noteCount ?? 0,
      successfulPayments: successful.length,
      revenue: successful.reduce((sum, p) => sum + Number(p.amount ?? 0), 0),
      pendingPayments: rows.filter((p) => p.status === "pending").length,
      recent: [...list(recentPapers).map((r) => shape(r, "paper")), ...list(recentNotes).map((r) => shape(r, "note"))].sort(
        (a, b) => String(b.created_date).localeCompare(String(a.created_date)),
      ).slice(0, 5),
      recentPayments: rows.slice(0, 5).map((p) => ({
        ...p,
        student: students.find((s) => s.id === p.user_id)?.student_name || students.find((s) => s.id === p.user_id)?.email || "Student",
      })),
    };
  });

export const adminCatalog = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    assertAdmin(context.user);
    const base44 = context.getBase44();
    const [courses, years, semesters, units] = await Promise.all([
      base44.entities.Course.list({ sort: "name", limit: 100 }),
      base44.entities.AcademicYear.list({ sort: "position", limit: 300 }),
      base44.entities.Semester.list({ sort: "position", limit: 300 }),
      base44.entities.Unit.list({ sort: "code", limit: 500 }),
    ]);
    return { courses: list(courses), years: list(years), semesters: list(semesters), units: list(units) };
  });

export const adminSaveCourse = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().optional(),
      name: z.string().min(2).max(120),
      code: z.string().min(1).max(20),
      description: z.string().max(400).optional(),
      active: z.boolean().optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    assertAdmin(context.user);
    const svc = context.getBase44().asServiceRole.entities;
    const payload = {
      name: data.name.trim(),
      code: data.code.trim().toUpperCase(),
      description: data.description?.trim() ?? "",
      active: data.active ?? true,
    };
    if (data.id) return svc.Course.update(data.id, payload);
    return svc.Course.create(payload);
  });

export const adminDeleteCourse = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    assertAdmin(context.user);
    await context.getBase44().asServiceRole.entities.Course.delete(data.id);
    return { ok: true };
  });

export const adminSaveYear = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().optional(),
      name: z.string().min(1).max(60),
      course_id: z.string().min(1),
      position: z.number().int().min(1).max(20).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    assertAdmin(context.user);
    const svc = context.getBase44().asServiceRole.entities;
    const payload = { name: data.name.trim(), course_id: data.course_id, position: data.position ?? 1 };
    if (data.id) return svc.AcademicYear.update(data.id, payload);
    return svc.AcademicYear.create(payload);
  });

export const adminSaveSemester = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().optional(),
      name: z.string().min(1).max(60),
      course_id: z.string().min(1),
      academic_year_id: z.string().min(1),
      position: z.number().int().min(1).max(10).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    assertAdmin(context.user);
    const svc = context.getBase44().asServiceRole.entities;
    const payload = {
      name: data.name.trim(),
      course_id: data.course_id,
      academic_year_id: data.academic_year_id,
      position: data.position ?? 1,
    };
    if (data.id) return svc.Semester.update(data.id, payload);
    return svc.Semester.create(payload);
  });

export const adminSaveUnit = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().optional(),
      name: z.string().min(2).max(140),
      code: z.string().min(1).max(24),
      course_id: z.string().min(1),
      academic_year_id: z.string().min(1),
      semester_id: z.string().min(1),
      description: z.string().max(400).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    assertAdmin(context.user);
    const svc = context.getBase44().asServiceRole.entities;
    const payload = {
      name: data.name.trim(),
      code: data.code.trim().toUpperCase(),
      course_id: data.course_id,
      academic_year_id: data.academic_year_id,
      semester_id: data.semester_id,
      description: data.description?.trim() ?? "",
    };
    if (data.id) return svc.Unit.update(data.id, payload);
    return svc.Unit.create(payload);
  });

export const adminDeleteNode = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ type: z.enum(["year", "semester", "unit"]), id: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    assertAdmin(context.user);
    const svc = context.getBase44().asServiceRole.entities;
    const entity = data.type === "year" ? svc.AcademicYear : data.type === "semester" ? svc.Semester : svc.Unit;
    await entity.delete(data.id);
    return { ok: true };
  });

export const adminListResources = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      kind: z.enum(["paper", "note"]),
      q: z.string().max(120).optional(),
      course_id: z.string().optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    assertAdmin(context.user);
    const svc = context.getBase44().asServiceRole.entities;
    const query = {};
    if (data.course_id) query.course_id = data.course_id;
    const term = data.q?.trim();
    if (term) {
      query.$or = [
        { title: { $regex: term, $options: "i" } },
        { unit_name: { $regex: term, $options: "i" } },
        { unit_code: { $regex: term, $options: "i" } },
        { topic: { $regex: term, $options: "i" } },
      ];
    }
    const entity = data.kind === "paper" ? svc.ExamPaper : svc.LectureNote;
    const page = await entity.filter(query, { sort: "-created_date", limit: 100 });
    return { items: list(page).map((record) => shape(record, data.kind)) };
  });

export const adminSaveResource = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      kind: z.enum(["paper", "note"]),
      id: z.string().optional(),
      title: z.string().min(2).max(180),
      unit_id: z.string().min(1),
      exam_type: z.string().optional(),
      exam_year: z.string().max(12).optional(),
      topic: z.string().max(160).optional(),
      file_uri: z.string().optional(),
      file_name: z.string().max(180).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    assertAdmin(context.user);
    const base44 = context.getBase44();
    const svc = base44.asServiceRole.entities;

    const unit = await svc.Unit.get(data.unit_id).catch(() => null);
    if (!unit) throw Object.assign(new Error("Select a unit first"), { status: 400 });

    const [year, semester] = await Promise.all([
      unit.academic_year_id ? svc.AcademicYear.get(unit.academic_year_id).catch(() => null) : null,
      unit.semester_id ? svc.Semester.get(unit.semester_id).catch(() => null) : null,
    ]);

    const payload = {
      title: data.title.trim(),
      unit_id: unit.id,
      unit_name: unit.name,
      unit_code: unit.code,
      course_id: unit.course_id,
      academic_year_id: unit.academic_year_id ?? "",
      academic_year_name: year?.name ?? "",
      semester_id: unit.semester_id ?? "",
      semester_name: semester?.name ?? "",
    };
    if (data.file_uri) {
      payload.file_uri = data.file_uri;
      payload.file_name = data.file_name ?? "";
    }

    if (data.kind === "paper") {
      payload.exam_type = data.exam_type || "Main Examination";
      payload.exam_year = data.exam_year?.trim() || String(new Date().getFullYear());
    } else {
      payload.topic = data.topic?.trim() || "General";
    }

    const entity = data.kind === "paper" ? svc.ExamPaper : svc.LectureNote;
    if (data.id) return entity.update(data.id, payload);
    return entity.create({ ...payload, views: 0 });
  });

export const adminDeleteResource = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ kind: z.enum(["paper", "note"]), id: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    assertAdmin(context.user);
    const svc = context.getBase44().asServiceRole.entities;
    await (data.kind === "paper" ? svc.ExamPaper : svc.LectureNote).delete(data.id);
    return { ok: true };
  });

export const adminListStudents = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    assertAdmin(context.user);
    const svc = context.getBase44().asServiceRole.entities;
    const [users, courses, years, semesters, payments] = await Promise.all([
      svc.User.list(),
      svc.Course.list({ sort: "name", limit: 100 }),
      svc.AcademicYear.list({ sort: "position", limit: 300 }),
      svc.Semester.list({ sort: "position", limit: 300 }),
      svc.Payment.filter({ status: "successful" }, { limit: 500 }),
    ]);

    const courseName = (id) => list(courses).find((c) => c.id === id)?.name ?? "Not set";
    const yearName = (id) => list(years).find((y) => y.id === id)?.name ?? "—";
    const semesterName = (id) => list(semesters).find((s) => s.id === id)?.name ?? "—";
    const paid = new Set(list(payments).map((p) => p.user_id));

    return {
      students: list(users)
        .filter((u) => u.role !== "admin")
        .map((u) => ({
          id: u.id,
          name: u.student_name || u.full_name || "Unnamed student",
          email: u.email ?? "",
          phone: u.phone ?? "",
          course: courseName(u.course_id),
          year: yearName(u.academic_year_id),
          semester: semesterName(u.semester_id),
          joined: u.created_date ?? "",
          paid: paid.has(u.id),
        })),
    };
  });

export const adminListPayments = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ status: z.enum(["all", "pending", "successful", "failed", "cancelled"]).default("all") }))
  .handler(async ({ data, context }) => {
    assertAdmin(context.user);
    const svc = context.getBase44().asServiceRole.entities;
    const query = data.status === "all" ? {} : { status: data.status };
    const [payments, users] = await Promise.all([
      svc.Payment.filter(query, { sort: "-created_date", limit: 200 }),
      svc.User.list(),
    ]);
    const people = list(users);
    return {
      payments: list(payments).map((p) => {
        const person = people.find((u) => u.id === p.user_id);
        return {
          ...p,
          student: person?.student_name || person?.full_name || person?.email || "Student",
          student_email: person?.email ?? "",
        };
      }),
    };
  });

export const adminConfirmPayment = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ paymentId: z.string().min(1), receipt: z.string().min(4).max(40) }))
  .handler(async ({ data, context }) => {
    assertAdmin(context.user);
    const svc = context.getBase44().asServiceRole.entities;
    return svc.Payment.update(data.paymentId, {
      status: "successful",
      source: "manual",
      mpesa_receipt: data.receipt.trim().toUpperCase(),
      paid_at: new Date().toISOString(),
      result_desc: "Verified against the M-Pesa statement by an administrator",
    });
  });