import { base44 } from "@/api/base44Client";

const rows = (res) => (Array.isArray(res) ? res : res?.items ?? []);

export async function listStudyLists(userId) {
  const [lists, groups] = await Promise.all([
    base44.entities.StudyList.filter({ user_id: userId }, { sort: "-created_date", limit: 50 }),
    base44.entities.StudyListItem.aggregate({ query: { user_id: userId }, groupBy: "list_id" }).catch(() => ({ rows: [] })),
  ]);
  const counts = Object.fromEntries((groups?.rows ?? []).map((row) => [row.list_id, row.count]));
  return rows(lists).map((list) => ({ ...list, count: counts[list.id] ?? 0 }));
}

export async function getStudyList(listId) {
  return base44.entities.StudyList.get(listId);
}

export async function createStudyList(userId, name) {
  return base44.entities.StudyList.create({ user_id: userId, name: name.trim() });
}

export async function deleteStudyList(listId) {
  await base44.entities.StudyListItem.deleteMany({ list_id: listId });
  await base44.entities.StudyList.delete(listId);
}

export async function listStudyListItems(listId) {
  const page = await base44.entities.StudyListItem.filter({ list_id: listId }, { sort: "created_date", limit: 200 });
  return rows(page);
}

export async function listsContaining(userId, resourceId) {
  const page = await base44.entities.StudyListItem.filter(
    { user_id: userId, resource_id: resourceId },
    { limit: 100 },
  );
  return Object.fromEntries(rows(page).map((row) => [row.list_id, row.id]));
}

export async function addStudyListItem(listId, userId, resource) {
  return base44.entities.StudyListItem.create({
    list_id: listId,
    user_id: userId,
    resource_id: resource.id,
    resource_type: resource.kind ?? resource.resource_type ?? "paper",
    title: resource.title ?? "",
    unit_name: resource.unit_name ?? "",
    unit_code: resource.unit_code ?? "",
    meta: resource.meta ?? "",
  });
}

export async function removeStudyListItem(itemId) {
  await base44.entities.StudyListItem.delete(itemId);
}