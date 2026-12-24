export const EXAM_TYPES = [
  "Main Examination",
  "Supplementary Examination",
  "CAT",
  "Other Assessment",
];

export const SUPPORT_CATEGORIES = [
  "Account and registration",
  "Academic resources",
  "Subscriptions and payments",
  "General support",
];

export const ksh = (value) => `KSh ${Number(value ?? 0).toLocaleString("en-KE")}`;

export const formatDate = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
};

export const PAYMENT_BADGE = {
  successful: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  pending: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
  failed: "bg-red-500/10 text-red-700 dark:text-red-400",
  cancelled: "bg-secondary text-muted-foreground",
};