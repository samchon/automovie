import type {
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanRefusal,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../../../../../packages/motions/src/law/AutoMovieMotionHumanRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";

/**
 * A shape is a scalar keyed at instants: held before its first key and after
 * its last, a quintic via-point spline between them that never overshoots its
 * keys; progress over a non-time scalar is the same profile over a span of
 * values.
 *
 * Scenarios, a handspring's back arch over fixed phases `reach` (0.4 s),
 * `arch` (0.6 s) and `snap` (0.3 s):
 *
 * 1. Keys 0 degrees at `reach`, 40 at `arch` and 0 at `snap` read 0 before
 *    0.4 s, exactly 40 at 1.0 s, 0 from 1.3 s, and 20 at the midpoint of
 *    each ramp (0.7 s and 1.15 s).
 * 2. Its rate is 0 at every key: the finite-difference rate beside 0.4, 1.0
 *    and 1.3 s stays below 1e-3 of the ramp's scale (40 degrees over 0.6 s).
 * 3. Keys 0, 20 and 40 pass through 20 at 1.0 s at a rate matched on both
 *    sides, and rest there with `through: false`; the spline stays within
 *    [0, 40], and keys 0, 40, 40 hold 40 from 1.0 s without overshooting.
 * 4. Progress over a non-time scalar from 90 to 30 degrees is 0 at 90 and
 *    beyond, 1 at 30 and beyond, one half at 60, a quarter at 75 when linear
 *    and less than that when minimum-jerk.
 * 5. A single key holds its value everywhere; two keys at one instant step
 *    from the first value to the second there.
 * 6. No key is refused on `keys`, and a key before the one listed before it
 *    on `keys[1].at`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the held ends, the exact keys, the midpoints, the rest at the keys, the single key, the step and the refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Builds shapes over fixed phases and reads them over time.
 * @evidence contracts/development/testing.md#independent-expectations The keys' seconds are the running sums of the fixed lengths; minimum-jerk is one half at a ramp's midpoint and at rest at both ends.
 */
export async function test_motions_authoring_phases_shape(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(motionActionContext(body, {}), {
      phases: [
        { name: "reach", length: 0.4, fixed: true },
        { name: "arch", length: 0.6, fixed: true },
        { name: "snap", length: 0.3, fixed: true },
      ],
    });
  // The keys fall where each phase closes: `arch` opens at 0.4 s.
  const arch = phases.shape({
    keys: [
      { at: "arch", value: 0 },
      { at: "snap", value: 40 },
      { at: "end", value: 0 },
    ],
  });
  TestValidator.predicate(
    "held ends, exact keys and half-way midpoints",
    arch(0) === 0 &&
      arch(0.4) === 0 &&
      arch(1.0) === 40 &&
      arch(1.3) === 0 &&
      nclose(arch(0.7), 20) &&
      nclose(arch(1.15), 20),
  );

  const h: number = 1e-6;
  const scale: number = 40 / 0.6;
  TestValidator.predicate(
    "at rest at every key",
    [0.4, 1.0, 1.3].every(
      (key: number): boolean =>
        Math.abs(arch(key + h) - arch(key)) / h <= 1e-3 * scale &&
        Math.abs(arch(key) - arch(key - h)) / h <= 1e-3 * scale,
    ),
  );

  // A rising key passes through at a rate matched on both sides, unless the
  // author stops there; a hold between two equal keys never overshoots them.
  const rising = (through?: boolean): ((seconds: number) => number) =>
    phases.shape({
      keys: [
        { at: "arch", value: 0 },
        { at: "snap", value: 20, ...(through === undefined ? {} : { through }) },
        { at: "end", value: 40 },
      ],
    });
  const flowing = rising();
  const left: number = (flowing(1.0) - flowing(1.0 - h)) / h;
  const right: number = (flowing(1.0 + h) - flowing(1.0)) / h;
  const stopped = rising(false);
  const held = phases.shape({
    keys: [
      { at: "arch", value: 0 },
      { at: "snap", value: 40 },
      { at: "end", value: 40 },
    ],
  });
  TestValidator.predicate(
    "an interior key passes through at a matched rate, or rests when stopped",
    flowing(1.0) === 20 &&
      left > 1 &&
      Math.abs(left - right) <= 1e-3 * left &&
      Math.abs(stopped(1.0 + h) - stopped(1.0)) / h <= 1e-3 * scale,
  );
  TestValidator.predicate(
    "the spline stays within its keys, and a hold between equal keys stays put",
    [...new Array(131).keys()].every((k: number): boolean => {
      const s: number = k / 100;
      return (
        flowing(s) >= -1e-9 &&
        flowing(s) <= 40 + 1e-9 &&
        held(s) <= 40 + 1e-9 &&
        (s < 1.0 || held(s) === 40)
      );
    }),
  );

  TestValidator.predicate(
    "progress over a non-time scalar is 0 and 1 at its ends, held beyond, half at the midpoint either way",
    AutoMovieMotionHumanPhases.progress({ value: 90, from: 90, to: 30 }) === 0 &&
      AutoMovieMotionHumanPhases.progress({ value: 30, from: 90, to: 30 }) === 1 &&
      AutoMovieMotionHumanPhases.progress({ value: 10, from: 90, to: 30 }) === 1 &&
      AutoMovieMotionHumanPhases.progress({ value: 100, from: 90, to: 30 }) === 0 &&
      nclose(AutoMovieMotionHumanPhases.progress({ value: 60, from: 90, to: 30 }), 0.5) &&
      AutoMovieMotionHumanPhases.progress({
        value: 75,
        from: 90,
        to: 30,
        shape: "linear",
      }) === 0.25 &&
      AutoMovieMotionHumanPhases.progress({ value: 75, from: 90, to: 30 }) <
        0.25,
  );

  const single = phases.shape({ keys: [{ at: "arch", value: 7 }] });
  const step = phases.shape({
    keys: [
      { at: "arch", value: 1 },
      { at: "arch", value: 2 },
    ],
  });
  TestValidator.predicate(
    "a single key holds; two keys at one instant step",
    single(0) === 7 &&
      single(2) === 7 &&
      step(0.39) === 1 &&
      step(0.4) === 2 &&
      step(1) === 2,
  );

  const refusal = (
    run: () => unknown,
  ): IAutoMovieMotionHumanRefusal | null => {
    try {
      run();
    } catch (error: unknown) {
      if (error instanceof AutoMovieMotionHumanRefusal) return error;
      throw error;
    }
    return null;
  };
  const none = refusal(() => phases.shape({ keys: [] }));
  const reversed = refusal(() =>
    phases.shape({
      keys: [
        { at: "snap", value: 0 },
        { at: "arch", value: 1 },
      ],
    }),
  );
  TestValidator.predicate(
    "no key, and a key out of order, are refused",
    none?.kind === "parameter" &&
      none.axis === "keys" &&
      reversed?.kind === "parameter" &&
      reversed.axis === "keys[1].at",
  );
}
