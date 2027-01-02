import type { IMotionRow } from "../IMotionRow.ts";

/** Setup and teardown can add extra work outside the reported intervals. */
export function validWorkTotal(rows: readonly IMotionRow[], work: unknown, modes: unknown): boolean {
  if (!work || typeof work !== "object" || Array.isArray(work) ||
      !modes || typeof modes !== "object" || Array.isArray(modes)) return false;
  const total = work as Record<string, number>;
  const mode = modes as Record<string, string>;
  const keys = Object.keys(total);
  if (!keys.length || keys.length !== Object.keys(mode).length || keys.some((key) =>
    !key || !Object.hasOwn(mode, key) || !["add", "peak", "set"].includes(mode[key]!) ||
    !Number.isSafeInteger(total[key]) || total[key]! < 0)) return false;
  const observed = new Map<string, number>();
  for (const row of rows) {
    if (!row.work) return false;
    for (const interval of [row.setupWork, row.work, row.releaseWork]) {
      if (interval === undefined) continue;
      if (!interval || typeof interval !== "object" || Array.isArray(interval)) return false;
      for (const [key, amount] of Object.entries(interval)) {
        if (!Number.isSafeInteger(amount) || amount < 0) return false;
        // Formations also publishes a breakdown of the same counters by phase.
        if (row.workload === "formations" &&
            /^formation\.(placement|start|repeat|edit|playback|release|controls)\./u.test(key)) continue;
        if (!Object.hasOwn(total, key)) return false;
        if (mode[key] === "set") continue;
        const lower = mode[key] === "peak" ? amount : (observed.get(key) ?? 0) + amount;
        if (lower > total[key]!) return false;
        observed.set(key, lower);
      }
    }
  }
  return rows.length > 0;
}
