import { TestValidator } from "@nestia/e2e";
import { nclose } from "../../internal/nclose";
import { prepareWalkReachSwingSaturate } from "../../../../../packages/motions/src/compose/locomotion/prepareWalkReachSwing";

/** Rounding of an exponential and a few sums, metres. */
const METRES: number = 1e-12;

/** Where saturation begins and the span never passed, metres. */
const FROM: number = 0.9;
const LIMIT: number = 0.95;

/**
 * `prepareWalkReachSwing.saturate` carries a swinging leg's span smoothly to
 * its limit: unchanged up to `from`, then `limit - w exp(-(d - from) / w)` with
 * `w = limit - from`, so the reached ankle's velocity never jumps where the
 * limit engages.
 *
 * Scenarios, saturating from 0.9 m to a 0.95 m limit (`w` 0.05 m):
 *
 * 1. A span at or under 0.9 m is reached as asked.
 * 2. At 0.95 m the leg reaches `0.95 - 0.05 / e`, and at 0.9 m its slope is
 *    one on both sides.
 * 3. However far the ankle is asked, the span stays under the limit; with no
 *    width the limit is a plain bound.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the identity below the saturation's start, its exponential approach and the bound it never passes.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the saturation on spans under, at and past its start and limit.
 * @evidence contracts/development/testing.md#independent-expectations The exponential's value one width past the start is the limit less the width over e, and its slope at the start is one, read by a one-sided difference on each side.
 */
export function test_motions_actions_walk_reach_saturate(): void {
  const saturate = prepareWalkReachSwingSaturate;

  // 1. Unchanged below the start.
  TestValidator.predicate(
    "a span short of the start is reached as asked",
    saturate(0.5, FROM, LIMIT) === 0.5 && saturate(FROM, FROM, LIMIT) === FROM,
  );

  // 2. The exponential approach and its slope at the start.
  TestValidator.predicate(
    "one width past the start the leg reaches the limit less w / e",
    nclose(
      saturate(LIMIT, FROM, LIMIT),
      LIMIT - (LIMIT - FROM) / Math.E,
      METRES,
    ),
  );
  const h: number = 1e-6;
  const below: number =
    (saturate(FROM, FROM, LIMIT) - saturate(FROM - h, FROM, LIMIT)) / h;
  const above: number =
    (saturate(FROM + h, FROM, LIMIT) - saturate(FROM, FROM, LIMIT)) / h;
  TestValidator.predicate(
    "the slope is one on both sides of the start",
    nclose(below, 1, 1e-6) && nclose(above, 1, 1e-4),
  );

  // 3. Never past the limit.
  TestValidator.predicate(
    "the limit is never passed",
    saturate(1, FROM, LIMIT) < LIMIT &&
      [2, 10, 1e6].every(
        (d: number): boolean => saturate(d, FROM, LIMIT) <= LIMIT,
      ) &&
      saturate(2, LIMIT, LIMIT) === LIMIT,
  );
}
