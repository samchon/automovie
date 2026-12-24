import assert from "node:assert/strict";

/** Metres by which a stated place may be missed: the tolerance of the staging and its last digit. */
const DISTANCE: number = 0.001001;

/** Whether a number is the expected one, by default within the tolerance for places. */
export function assertNear(actual: number, expected: number, what: string, error: number = DISTANCE): void {
  assert.ok(Math.abs(actual - expected) <= error, `${what}: ${actual} is not ${expected} within ${error}`);
}
