import { test_motions_compose_human_range as verify } from "../../../../../packages/motions/src/internal/reach-range/test_motions_compose_human_range.test";

/**
 * `AutoMovieMotionHumanRange` turns an amount into degrees: a level is a share
 * of the way from rest to the named motion's limit in
 * `AutoMovieEngineDefaultHumanoidRom` (flexion its `flexion.max`, extension its
 * `flexion.min`, and so on), signed as the clinical angle; a level may be
 * scaled within [0.5, 1.5] and no further than the whole range; explicit
 * degrees are a sourced magnitude signed by the motion and no larger than the
 * limit; a lean is a share of the reach's lean limit, a shift a share of the
 * stature.
 *
 * Scenarios:
 *
 * 1. The levels' shares, and a light level scaled by 1.2 at 0.3.
 * 2. A scale of 2, and a full level scaled by 1.2 past the whole range, are
 *    refused.
 * 3. A light neck flexion is 0.25 of its flexion limit; a half extension is half
 *    the negative minimum; ten explicit degrees of extension are −10.
 * 4. Explicit degrees past the limit, or with no source, and a motion the joint
 *    has no range in, are refused.
 * 5. A half lean is half the lean limit.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names level shares, scaled and explicit signed degrees, invalid scale or range, and the lean limit.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the range operations with each declared level, two motion directions, explicit degrees, named lean and malformed values.
 * @evidence contracts/development/testing.md#independent-expectations The level table is checked against five literal shares. The neck limits supply expected signed degrees by multiplication. An explicit ten-degree extension gives -10, and half lean takes half its supplied range.
 */
export function test_motions_compose_human_range(): void {
  verify();
}
