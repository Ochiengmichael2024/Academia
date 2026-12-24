import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { ACCESS_AMOUNT, mpesaConfig, normalizePhone, stkPush, verifyPaymentRecord } from "@/lib/mpesa.server";

const list = (res) => (Array.isArray(res) ? res : (res?.items ?? []));

const publicUser = (user) => ({
  id: user.id,
  email: user.email ?? "",
  role: user.role ?? "user",
  student_name: user.student_name ?? "",
  phone: user.phone ?? "",
  course_id: user.course_id ?? "",
  academic_year_id: user.academic_year_id ?? "",
  semester_id: user.semester_id ?? "",
});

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
  created_date: record.created_date ?? "",
  views: record.views ?? 0,
  meta:
    kind === "paper"
      ? [record.academic_year_name, record.semester_name, record.exam_year, record.exam_type]
          .filter(Boolean)
          .join(" · ")
      : [record.academic_year_name, record.semester_name, record.topic].filter(Boolean).join(" · "),
});

async function accessStatus(base44, userId) {
  const page = await base44.asServiceRole.entities.Payment.filter(
    { user_id: userId, status: "successful" },
    { limit: 1 },
  );
  return list(page).length > 0;
}

const resourceEntity = (base44, kind) =>
  kind === "paper" ? base44.asServiceRole.entities.ExamPaper : base44.asServiceRole.entities.LectureNote;

export const getMyContext = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const user = context.user;
    const [course, year, semester, unlocked, payments] = await Promise.all([
      user.course_id ? base44.entities.Course.get(user.course_id).catch(() => null) : null,
      user.academic_year_id ? base44.entities.AcademicYear.get(user.academic_year_id).catch(() => null) : null,
      user.semester_id ? base44.entities.Semester.get(user.semester_id).catch(() => null) : null,
      accessStatus(base44, user.id),
      base44.entities.Payment.filter({ user_id: user.id }, { sort: "-created_date", limit: 20 }),
    ]);

    return {
      user: publicUser(user),
      course,
      year,
      semester,
      unlocked,
      payments: list(payments),
      amount: ACCESS_AMOUNT,
      mpesaConfigured: mpesaConfig().configured,
      needsOnboarding: !user.course_id || !user.academic_year_id,
    };
  });

export const getCatalog = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const [courses, years, semesters, units] = await Promise.all([
      base44.entities.Course.list({ sort: "name", limit: 100 }),
      base44.entities.AcademicYear.list({ sort: "position", limit: 200 }),
      base44.entities.Semester.list({ sort: "position", limit: 200 }),
      base44.entities.Unit.list({ sort: "code", limit: 500 }),
    ]);
    return { courses: list(courses), years: list(years), semesters: list(semesters), units: list(units) };
  });

export const listResources = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      kind: z.enum(["paper", "note"]).default("paper"),
      q: z.string().max(120).optional(),
      course_id: z.string().optional(),
      academic_year_id: z.string().optional(),
      semester_id: z.string().optional(),
      unit_id: z.string().optional(),
      exam_type: z.string().optional(),
      cursor: z.string().optional(),
      limit: z.number().int().min(1).max(40).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const courseId = data.course_id || context.user.course_id || "";
    const query = {};
    if (courseId) query.course_id = courseId;
    if (data.academic_year_id) query.academic_year_id = data.academic_year_id;
    if (data.semester_id) query.semester_id = data.semester_id;
    if (data.unit_id) query.unit_id = data.unit_id;
    if (data.kind === "paper" && data.exam_type) query.exam_type = data.exam_type;

    const term = data.q?.trim();
    if (term) {
      query.$or = [
        { title: { $regex: term, $options: "i" } },
        { unit_name: { $regex: term, $options: "i" } },
        { unit_code: { $regex: term, $options: "i" } },
        { exam_year: { $regex: term, $options: "i" } },
        { topic: { $regex: term, $options: "i" } },
      ];
    }

    const entity = resourceEntity(base44, data.kind);
    const page = await entity.filter(query, {
      sort: "-created_date",
      limit: data.limit ?? 20,
      ...(data.cursor ? { cursor: data.cursor } : {}),
    });

    return {
      items: list(page).map((record) => shape(record, data.kind)),
      next_cursor: page?.next_cursor ?? null,
      has_more: Boolean(page?.has_more),
    };
  });

export const getDashboard = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const user = context.user;
    const scope = user.course_id ? { course_id: user.course_id } : {};
    const svc = base44.asServiceRole.entities;

    const [paperCount, noteCount, recentPapers, recentNotes, popularPapers, popularNotes, viewed, saved, unlocked] =
      await Promise.all([
        svc.ExamPaper.count(scope),
        svc.LectureNote.count(scope),
        svc.ExamPaper.filter(scope, { sort: "-created_date", limit: 3 }),
        svc.LectureNote.filter(scope, { sort: "-created_date", limit: 3 }),
        svc.ExamPaper.filter(scope, { sort: "-views", limit: 3 }),
        svc.LectureNote.filter(scope, { sort: "-views", limit: 3 }),
        svc.ResourceView.filter({ user_id: user.id }, { sort: "-viewed_at", limit: 4 }),
        svc.Bookmark.filter({ user_id: user.id }, { sort: "-created_date", limit: 4 }),
        accessStatus(base44, user.id),
      ]);

    const merge = (papers, notes, field) =>
      [...list(papers).map((r) => shape(r, "paper")), ...list(notes).map((r) => shape(r, "note"))]
        .sort((a, b) => (b[field] ?? 0) - (a[field] ?? 0) || String(b.created_date).localeCompare(String(a.created_date)))
        .slice(0, 4);

    return {
      counts: { papers: paperCount ?? 0, notes: noteCount ?? 0 },
      recent: merge(recentPapers, recentNotes, "created_date"),
      popular: merge(popularPapers, popularNotes, "views"),
      viewed: list(viewed),
      saved: list(saved),
      unlocked,
    };
  });

export const openResource = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ kind: z.enum(["paper", "note"]), id: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const userId = context.user.id;
    const entity = resourceEntity(base44, data.kind);
    const record = await entity.get(data.id).catch(() => null);
    if (!record) return { notFound: true };

    const view = shape(record, data.kind);
    const unlocked = await accessStatus(base44, userId);
    const savedPage = await base44.asServiceRole.entities.Bookmark.filter(
      { user_id: userId, resource_id: record.id },
      { limit: 1 },
    );
    const saved = list(savedPage).length > 0;

    if (!unlocked) return { unlocked: false, saved, resource: view };

    let signed_url = null;
    if (record.file_uri) {
      try {
        const signed = await base44.asServiceRole.integrations.Core.CreateFileSignedUrl({
          file_uri: record.file_uri,
          expires_in: 3600,
        });
        signed_url = signed?.signed_url ?? null;
      } catch {
        signed_url = null;
      }
    }

    await Promise.all([
      entity.update(record.id, { views: (record.views ?? 0) + 1 }),
      (async () => {
        const existing = await base44.asServiceRole.entities.ResourceView.filter(
          { user_id: userId, resource_id: record.id, resource_type: data.kind },
          { limit: 1 },
        );
        const row = list(existing)[0];
        const payload = {
          user_id: userId,
          resource_id: record.id,
          resource_type: data.kind,
          title: record.title,
          unit_name: record.unit_name ?? "",
          unit_code: record.unit_code ?? "",
          meta: view.meta,
          viewed_at: new Date().toISOString(),
        };
        if (row) await base44.asServiceRole.entities.ResourceView.update(row.id, payload);
        else await base44.asServiceRole.entities.ResourceView.create(payload);
      })(),
    ]);

    return { unlocked: true, saved, resource: view, signed_url, has_file: Boolean(record.file_uri) };
  });

export const toggleBookmark = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ kind: z.enum(["paper", "note"]), id: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const userId = context.user.id;
    const existing = await base44.asServiceRole.entities.Bookmark.filter(
      { user_id: userId, resource_id: data.id },
      { limit: 1 },
    );
    const row = list(existing)[0];
    if (row) {
      await base44.asServiceRole.entities.Bookmark.delete(row.id);
      return { saved: false };
    }

    const record = await resourceEntity(base44, data.kind).get(data.id).catch(() => null);
    if (!record) throw Object.assign(new Error("Resource not found"), { status: 404 });

    const view = shape(record, data.kind);
    await base44.asServiceRole.entities.Bookmark.create({
      user_id: userId,
      resource_id: record.id,
      resource_type: data.kind,
      title: record.title,
      unit_name: record.unit_name ?? "",
      unit_code: record.unit_code ?? "",
      meta: view.meta,
      saved_at: new Date().toISOString(),
    });
    return { saved: true };
  });

export const listBookmarks = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const page = await base44.entities.Bookmark.filter(
      { user_id: context.user.id },
      { sort: "-created_date", limit: 100 },
    );
    const rows = list(page);
    return {
      papers: rows.filter((row) => row.resource_type === "paper"),
      notes: rows.filter((row) => row.resource_type === "note"),
    };
  });

export const initiatePayment = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ phone: z.string().min(9).max(20) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const userId = context.user.id;

    if (await accessStatus(base44, userId)) return { alreadyUnlocked: true };

    const config = mpesaConfig();
    if (!config.configured) return { configured: false };

    const phone = normalizePhone(data.phone);
    if (!phone) return { error: "Enter a valid Safaricom number, for example 0712 345 678." };

    const pendingPage = await base44.asServiceRole.entities.Payment.filter(
      { user_id: userId, status: "pending" },
      { sort: "-created_date", limit: 1 },
    );
    const existing = list(pendingPage)[0];
    if (existing && Date.now() - new Date(existing.created_date).getTime() < 60_000) {
      return { paymentId: existing.id, pending: true, message: "A request is already waiting on your phone." };
    }

    const payment = await base44.asServiceRole.entities.Payment.create({
      user_id: userId,
      phone,
      amount: ACCESS_AMOUNT,
      status: "pending",
      source: "mpesa",
      result_desc: "Awaiting M-Pesa confirmation",
    });

    try {
      const push = await stkPush(config, {
        phone,
        amount: ACCESS_AMOUNT,
        reference: "ARH ACCESS",
        description: "Academic Resource Hub access",
      });
      await base44.asServiceRole.entities.Payment.update(payment.id, {
        checkout_request_id: push.checkoutRequestId,
        merchant_request_id: push.merchantRequestId,
      });
      return { paymentId: payment.id, checkoutRequestId: push.checkoutRequestId };
    } catch (error) {
      await base44.asServiceRole.entities.Payment.update(payment.id, {
        status: "failed",
        result_desc: String(error?.message ?? "Could not reach M-Pesa"),
      });
      return { error: "We could not start the M-Pesa request. Please try again in a moment." };
    }
  });

export const getPaymentStatus = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ paymentId: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const payment = await base44.asServiceRole.entities.Payment.get(data.paymentId).catch(() => null);
    if (!payment || payment.user_id !== context.user.id) return { status: "missing" };

    const current = payment.status === "pending" ? await verifyPaymentRecord(base44, payment) : payment;
    return {
      status: current?.status ?? "pending",
      receipt: current?.mpesa_receipt ?? "",
      message: current?.result_desc ?? "",
    };
  });

export const deleteMyAccount = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const userId = context.user.id;
    const svc = base44.asServiceRole.entities;

    // Remove the account first: if that is refused, nothing of the student's has been lost.
    await svc.User.delete(userId);

    await Promise.all([
      svc.Bookmark.deleteMany({ user_id: userId }),
      svc.StudyList.deleteMany({ user_id: userId }),
      svc.StudyListItem.deleteMany({ user_id: userId }),
      svc.ResourceView.deleteMany({ user_id: userId }),
      svc.Payment.deleteMany({ user_id: userId }),
    ]);

    return { deleted: true };
  });