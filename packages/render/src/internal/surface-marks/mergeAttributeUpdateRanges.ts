import type * as THREE from "three";

/**
 * Coalesce newly dirtied element ranges into an attribute's pending GPU upload
 * ranges so repeated edits before upload keep one minimal disjoint union.
 */
export function mergeAttributeUpdateRanges(
  attribute: THREE.BufferAttribute,
  additions: readonly { readonly start: number; readonly count: number }[],
): void {
  if (additions.length === 0) return;
  const existing: readonly { start: number; count: number }[] =
    attribute.updateRanges;
  if (existing.length === 0) {
    for (let i: number = 0; i < additions.length; ++i) {
      const range = additions[i]!;
      attribute.addUpdateRange(range.start, range.count);
    }
    return;
  }
  const combined: { start: number; end: number }[] = new Array(
    existing.length + additions.length,
  );
  let write: number = 0;
  for (let i: number = 0; i < existing.length; ++i) {
    const range = existing[i]!;
    combined[write++] = { start: range.start, end: range.start + range.count };
  }
  for (let i: number = 0; i < additions.length; ++i) {
    const range = additions[i]!;
    combined[write++] = { start: range.start, end: range.start + range.count };
  }
  combined.sort(
    (
      a: { start: number; end: number },
      b: { start: number; end: number },
    ): number => a.start - b.start || a.end - b.end,
  );
  attribute.clearUpdateRanges();
  let runStart: number = combined[0]!.start;
  let runEnd: number = combined[0]!.end;
  for (let i: number = 1; i < combined.length; ++i) {
    const next = combined[i]!;
    if (next.start <= runEnd) {
      if (next.end > runEnd) runEnd = next.end;
    } else {
      attribute.addUpdateRange(runStart, runEnd - runStart);
      runStart = next.start;
      runEnd = next.end;
    }
  }
  attribute.addUpdateRange(runStart, runEnd - runStart);
}
