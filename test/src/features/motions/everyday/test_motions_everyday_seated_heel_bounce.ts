import type { IAutoMovieMotionHumanEntryState } from "@automovie/interface";
import {
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { strict as assert } from "node:assert";
import { beatDuration as seatedHeelBounceBeatDuration } from "../../../../../packages/motions/src/internal/seated-placement/seated-heel-bounce/beatDuration";
import { admitBase as seatedHeelBounceAdmitBase } from "../../../../../packages/motions/src/internal/seated-placement/seated-heel-bounce/admitBase";

/**
 * Four beats at 2 Hz take two seconds and need a seat and two flat feet.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Four beats at 2 Hz last two seconds. A heel bounce needs a seat, two flat feet, and positive count and cadence.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the beat timing and support admission functions with explicit beat and contact inputs.
 * @evidence contracts/development/testing.md#independent-expectations Duration is count divided by cadence. Separate missing-support and zero-input assertions isolate refusal axes.
 */
export function test_motions_everyday_seated_heel_bounce(): void {
  assert.equal(seatedHeelBounceBeatDuration(4, 2), 2);
  const seat: IAutoMovieMotionHumanEntryState.ISupport = {
    part: "seat",
    kind: "seat",
    support: { kind: "prop", subject: "chair" },
  };
  seatedHeelBounceAdmitBase("seated", seat, true);
  assert.throws(() => seatedHeelBounceBeatDuration(0, 2), refuses("count"));
  assert.throws(() => seatedHeelBounceBeatDuration(4, 0), refuses("cadence"));
  assert.throws(
    () => seatedHeelBounceAdmitBase("standing", seat, true),
    refuses("base"),
  );
  assert.throws(
    () => seatedHeelBounceAdmitBase("seated", seat, false),
    refuses("base"),
  );
  assert.throws(
    () => seatedHeelBounceAdmitBase("seated", undefined, true),
    refuses("base"),
  );
}

/** Match the refused input at the primitive's boundary. */
function refuses(axis: string): (error: unknown) => boolean {
  return (error: unknown): boolean =>
    error instanceof AutoMovieMotionHumanRefusal && error.axis === axis;
}
