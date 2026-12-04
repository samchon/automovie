import { test_motions_legged_refusals as verify } from "../../../../../packages/motions/src/legged/test_motions_legged_refusals.test";

/**
 * A legged plan refuses each documented defect on the field that owns it.
 *
 * Scenarios:
 *
 * 1. A timed trajectory, which has no speed profile, refuses on `trajectory`; a
 *    jerk-capped trajectory, whose acceleration is no longer piecewise constant,
 *    refuses on `trajectory.jerk`.
 * 2. A leg driven in reverse refuses on that leg's `reverse` for a table without a
 *    backward gait, and a cue commanding another gait there refuses on the
 *    cue's `gait`.
 * 3. A tempo outside -1 to 1 refuses on `body.tempo` with its range.
 * 4. A table with a mass change rule and no body mass refuses on `body.mass`.
 * 5. A cue naming a gait the table lacks refuses on its `gait`; a cue starting
 *    before the previous one ends refuses on its `from`.
 * 6. A trajectory faster than the fastest gait's rows refuses on `trajectory.speed` with
 *    the gait's range.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names each refused defect and the axis it is reported on.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the real plan with one defect each and reads the returned failure's axis and range.
 * @evidence contracts/development/testing.md#independent-expectations The axes and ranges are the documented contract: tempo spans -1 to 1, the horse table's gallop row tops out at 8 m/s at its reference height, and the horse's canter change is a mass rule.
 */
export function test_motions_legged_refusals(): void {
  verify();
}
