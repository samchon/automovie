import assert from "node:assert/strict";

/** The largest distance between two flat lists of points in the same order. */
export function farthestPoint(
  source: readonly number[],
  imported: readonly number[],
): number {
  assert.equal(imported.length, source.length);
  let maximum: number = 0;
  for (let i: number = 0; i < source.length; i += 3)
    maximum = Math.max(maximum, Math.hypot(
      source[i]! - imported[i]!, source[i + 1]! - imported[i + 1]!, source[i + 2]! - imported[i + 2]!,
    ));
  return maximum;
}
