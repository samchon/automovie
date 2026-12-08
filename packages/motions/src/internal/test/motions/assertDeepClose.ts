import assert from "node:assert/strict";

/**
 * Assert that two values match in shape, with every number within an absolute
 * tolerance and every other leaf strictly equal.
 *
 * Use it where a test compares computed floating-point results that sit inside
 * arrays or records, so the comparison follows the testing rule that floats
 * compare within a tolerance and never by deep equality.
 *
 * @param actual The value the code under test produced.
 * @param expected The independently derived value.
 * @param message What the comparison checks.
 * @param tolerance The largest absolute difference allowed for a number.
 */
export function assertDeepClose(
  actual: unknown,
  expected: unknown,
  message?: string,
  tolerance: number = 1e-9,
): void {
  const mismatch: string | null = findMismatch(
    actual,
    expected,
    tolerance,
    "$",
  );
  if (mismatch !== null)
    throw new assert.AssertionError({
      actual,
      expected,
      operator: "deepClose",
      message: message === undefined ? mismatch : `${message} (${mismatch})`,
    });
}

function findMismatch(
  actual: unknown,
  expected: unknown,
  tolerance: number,
  path: string,
): string | null {
  if (typeof expected === "number")
    return typeof actual === "number" &&
      (actual === expected || Math.abs(actual - expected) <= tolerance)
      ? null
      : `${path}: ${String(actual)} is not within ${tolerance} of ${expected}`;
  if (expected === null || typeof expected !== "object")
    return Object.is(actual, expected)
      ? null
      : `${path}: ${String(actual)} is not ${String(expected)}`;
  if (actual === null || typeof actual !== "object")
    return `${path}: ${String(actual)} is not an object`;
  if (Array.isArray(expected) !== Array.isArray(actual))
    return `${path}: array and record differ`;
  const keys: Set<string> = new Set([
    ...Object.keys(actual),
    ...Object.keys(expected),
  ]);
  for (const key of keys) {
    const found: string | null = findMismatch(
      (actual as Record<string, unknown>)[key],
      (expected as Record<string, unknown>)[key],
      tolerance,
      `${path}.${key}`,
    );
    if (found !== null) return found;
  }
  return null;
}
