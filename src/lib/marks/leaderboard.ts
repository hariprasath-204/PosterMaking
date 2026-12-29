export interface JudgingCriterion {
  id: string;
  label: string;
  max: number;
}

export const DEFAULT_CRITERIA: JudgingCriterion[] = [
  { id: "theme", label: "Theme", max: 25 },
  { id: "creativity", label: "Creativity", max: 25 },
  { id: "design", label: "Design", max: 20 },
  { id: "clarity", label: "Clarity", max: 20 },
  { id: "title", label: "Title", max: 10 },
];

export function resolveCriteria(raw: unknown): JudgingCriterion[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    return DEFAULT_CRITERIA;
  }
  const valid = raw
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const obj = item as Record<string, unknown>;
      const id = String(obj.id ?? "").trim();
      const label = String(obj.label ?? "").trim();
      const max = Number(obj.max ?? 0);
      if (!id || !label || !Number.isFinite(max) || max <= 0) return null;
      return { id, label, max };
    })
    .filter((x): x is JudgingCriterion => x !== null);

  return valid.length > 0 ? valid : DEFAULT_CRITERIA;
}

export interface MarkValues {
  scores: Record<string, number>;
  total: number;
}

export interface LeaderboardRow {
  rank: number;
  rollNo: string;
  name: string;
  className: string;
  scores: Record<string, number>;
  total: number;
}

export function validateMarkValues(
  input: Record<string, unknown>,
  criteria: JudgingCriterion[] = DEFAULT_CRITERIA
): { ok: true; values: MarkValues } | { ok: false; error: string } {
  const scores: Record<string, number> = {};
  let total = 0;

  for (const c of criteria) {
    const raw = input[c.id];
    if (raw === "" || raw === null || raw === undefined) {
      return { ok: false, error: `Missing ${c.label} mark.` };
    }
    const num = Number(raw);
    if (!Number.isFinite(num) || num < 0 || num > c.max) {
      return {
        ok: false,
        error: `${c.label} mark must be between 0 and ${c.max}.`,
      };
    }
    const rounded = Math.round(num * 100) / 100;
    scores[c.id] = rounded;
    total += rounded;
  }

  return {
    ok: true,
    values: {
      scores,
      total: Math.round(total * 100) / 100,
    },
  };
}

export function extractRawScores(
  docData: Record<string, unknown>,
  criteria: JudgingCriterion[]
): Record<string, unknown> {
  const nested =
    docData.scores && typeof docData.scores === "object"
      ? (docData.scores as Record<string, unknown>)
      : {};
  const result: Record<string, unknown> = {};
  for (const c of criteria) {
    result[c.id] = nested[c.id] ?? docData[c.id];
  }
  return result;
}

export function buildLeaderboardRows(
  candidates: Array<{
    rollNo: string;
    name: string;
    className: string;
    hasPoster: boolean;
    marks: MarkValues | null;
  }>,
  criteria: JudgingCriterion[] = DEFAULT_CRITERIA
): LeaderboardRow[] {
  const eligible = candidates.filter(
    (c): c is typeof c & { marks: MarkValues } =>
      c.hasPoster && c.marks !== null
  );

  const tieKeys = criteria.slice(0, 2).map((c) => c.id);

  eligible.sort((a, b) => {
    if (b.marks.total !== a.marks.total) return b.marks.total - a.marks.total;
    for (const c of criteria) {
      const diff = (b.marks.scores[c.id] ?? 0) - (a.marks.scores[c.id] ?? 0);
      if (diff !== 0) return diff;
    }
    return a.rollNo.localeCompare(b.rollNo);
  });

  const ranked: LeaderboardRow[] = [];
  for (let i = 0; i < eligible.length; i++) {
    const item = eligible[i];
    const prev = i > 0 ? ranked[i - 1] : null;
    const isTie =
      prev !== null &&
      prev.total === item.marks.total &&
      tieKeys.every(
        (k) => (prev.scores[k] ?? 0) === (item.marks.scores[k] ?? 0)
      );

    ranked.push({
      rank: isTie ? prev!.rank : i + 1,
      rollNo: item.rollNo,
      name: item.name,
      className: item.className,
      scores: item.marks.scores,
      total: item.marks.total,
    });
  }

  return ranked;
}
