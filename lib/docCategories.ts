export const DOC_CATEGORIES = [
  "CKYC",
  "Life Insurance",
  "Medical Insurance",
  "General Insurance",
  "Others",
] as const;

export type CanonicalDocCategory = (typeof DOC_CATEGORIES)[number];

export interface DocCategoryMeta {
  key: CanonicalDocCategory;
  label: string;
  color: string;
  bg: string;
  borderColor: string;
  badgeClass: string;
}

export const DOC_CATEGORY_META: Record<CanonicalDocCategory, DocCategoryMeta> = {
  CKYC: {
    key: "CKYC",
    label: "CKYC",
    color: "#7c3aed",
    bg: "#f5f3ff",
    borderColor: "#ddd6fe",
    badgeClass: "bg-violet-50 text-violet-700 border-violet-200",
  },
  "Life Insurance": {
    key: "Life Insurance",
    label: "Life Insurance",
    color: "#2563eb",
    bg: "#eff6ff",
    borderColor: "#bfdbfe",
    badgeClass: "bg-blue-50 text-blue-700 border-blue-200",
  },
  "Medical Insurance": {
    key: "Medical Insurance",
    label: "Medical Insurance",
    color: "#16a34a",
    bg: "#f0fdf4",
    borderColor: "#bbf7d0",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  "General Insurance": {
    key: "General Insurance",
    label: "General Insurance",
    color: "#0891b2",
    bg: "#ecfeff",
    borderColor: "#a5f3fc",
    badgeClass: "bg-cyan-50 text-cyan-700 border-cyan-200",
  },
  Others: {
    key: "Others",
    label: "Others",
    color: "#64748b",
    bg: "#f8fafc",
    borderColor: "#e2e8f0",
    badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
  },
};

export function normalizeDocCategory(category?: string | null): CanonicalDocCategory {
  if (!category) return "Others";
  const trimmed = category.trim();
  const exact = DOC_CATEGORIES.find((c) => c.toLowerCase() === trimmed.toLowerCase());
  if (exact) return exact;

  if (/ckyc|kyc|aadhaar|pan|identity/i.test(trimmed)) return "CKYC";
  if (/life|lic|term|endowment|ulip/i.test(trimmed)) return "Life Insurance";
  if (/medical|health|mediclaim|hospital/i.test(trimmed)) return "Medical Insurance";
  if (/general|vehicle|motor|rc|car|bike|travel|home|fire|policy/i.test(trimmed)) {
    return "General Insurance";
  }

  return "Others";
}

export function groupDocsByCategory<T extends { category?: string | null }>(
  documents: T[]
): Array<{ category: CanonicalDocCategory; meta: DocCategoryMeta; docs: T[] }> {
  const buckets: Record<CanonicalDocCategory, T[]> = {
    CKYC: [],
    "Life Insurance": [],
    "Medical Insurance": [],
    "General Insurance": [],
    Others: [],
  };

  for (const doc of documents) {
    const cat = normalizeDocCategory(doc.category);
    buckets[cat].push(doc);
  }

  return DOC_CATEGORIES.filter((cat) => buckets[cat].length > 0).map((cat) => ({
    category: cat,
    meta: DOC_CATEGORY_META[cat],
    docs: buckets[cat],
  }));
}
