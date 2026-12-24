import assert from "node:assert/strict";

import type { IProfileEntityPlan, ProfileEntityFactory } from "./entities/plan";

/** Every number of a sample, taken at once so that a reused result cannot hide a stale read. */
function channels(value: unknown): number[] {
  if (typeof value === "number") return [value];
  if (value === null || typeof value !== "object") return [];
  return Object.values(value).flatMap(channels);
}

/**
 * Hold a staging to what every one of them owes: it is prepared, lasts, holds
 * finite numbers, moves, and gives the same sample again after a seek backwards.
 *
 * @param prepare Prepares the staging.
 * @param middleOf The film second read between the ends, for one that plays only
 *   on a grid.
 * @returns The prepared plan, for a further reading.
 * @throws {AssertionError} When the staging breaks one of these.
 */
export async function assertProfileReplay(
  prepare: ProfileEntityFactory,
  middleOf: (duration: number) => number = (duration: number): number => 0.37 * duration,
): Promise<IProfileEntityPlan> {
  const plan: IProfileEntityPlan = await prepare();
  assert.ok(Number.isFinite(plan.duration) && plan.duration > 0);
  const last: number[] = channels(plan.read(plan.duration));
  const middle: number[] = channels(plan.read(middleOf(plan.duration)));
  const first: number[] = channels(plan.read(0));
  const again: number[] = channels(plan.read(plan.duration));
  for (const frame of [first, middle, last, again]) {
    assert.ok(frame.length > 0, "No sampled channels");
    assert.ok(frame.every(Number.isFinite), "Non-finite SDK sample");
  }
  // Absolute round-off allowance on the same input, in SDK channel units.
  assert.equal(again.length, last.length);
  assert.ok(last.every((n: number, i: number): boolean => Math.abs(n - again[i]!) < 1e-12), "History-dependent endpoint");
  assert.ok([middle, last].some((frame: number[]): boolean =>
    frame.some((n: number, i: number): boolean => i < first.length && Math.abs(n - first[i]!) > 1e-12),
  ), "The sampled channels never moved");
  return plan;
}
