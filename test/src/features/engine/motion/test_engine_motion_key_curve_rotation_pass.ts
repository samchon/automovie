import { AutoMovieEngineMotionKeyCurve as Curve } from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";

/**
 * Checks the analytic rate and closed speed bound of a two-key pass rotation.
 *
 * Scenarios:
 *
 * 1. A nonidentity start gives the parent-frame smoothstep rate and midpoint peak.
 * 2. Short chords, half-turns and negated endpoints preserve their selected axes.
 * 3. An antipodal quaternion encodes a stationary orientation.
 * 4. Exact clock spacing recovers a finite tiny turn and detects an overflowing rate.
 * 5. A negative represented dot hidden by rounding leaves the pose readable.
 * 6. A general cubic with unrepresentable weights still refuses preparation.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the chart, sign, clock and refusal cases.
 * @evidence contracts/development/testing.md#behavioral-verification Reads standalone poses, one-sided rates, peaks and speed bounds through public preparation.
 * @evidence contracts/development/testing.md#independent-expectations Uses a parent-axis smoothstep, analytic peak and a dyadic dot whose exact sum is negative.
 */
export function test_engine_motion_key_curve_rotation_pass(): void {
  const identity: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  const quarterX: IAutoMovieQuaternion = {
    x: Math.SQRT1_2,
    y: 0,
    z: 0,
    w: Math.SQRT1_2,
  };
  const quarterZAfterX: IAutoMovieQuaternion = {
    x: 0.5,
    y: 0.5,
    z: 0.5,
    w: 0.5,
  };
  function prepare(
    start: IAutoMovieQuaternion,
    end: IAutoMovieQuaternion,
    seconds: number,
  ): Curve.IPreparedRotation {
    const result = Curve.prepareRotation([
      { type: "pass", time: 0, value: start },
      { type: "pass", time: seconds, value: end },
    ]);
    if (!result.success) throw new Error(result.fix);
    return result.value;
  }
  const still = (rate: IAutoMovieVector3 | undefined): boolean =>
    rate !== undefined && rate.x === 0 && rate.y === 0 && rate.z === 0;

  const moving: Curve.IPreparedRotation = prepare(quarterX, quarterZAfterX, 4);
  const bound: number | undefined = moving.segments[0]!.speedBound;
  if (bound === undefined) throw new Error("Missing two-key speed bound.");
  let sampledPeak: number = 0;
  for (let i: number = 1; i < 1000; ++i) {
    const u: number = i / 1000;
    const rate: IAutoMovieVector3 | undefined = moving.rate(4 * u);
    const expected: number = ((3 * Math.PI) / 4) * u * (1 - u);
    TestValidator.predicate(
      "parent-frame Z rate and closed-segment bound",
      rate !== undefined &&
        nclose(rate.x, 0, 2e-14) &&
        nclose(rate.y, 0, 2e-14) &&
        nclose(rate.z, expected, 2e-14) &&
        Math.hypot(rate.x, rate.y, rate.z) <= bound,
    );
    sampledPeak = Math.max(sampledPeak, rate?.z ?? 0);
  }
  const peak: number | undefined = moving.peak(0);
  TestValidator.predicate(
    "analytic peak and one-sided endpoint rests",
    peak !== undefined &&
      nclose(peak, (3 * Math.PI) / 16, 2e-14) &&
      nclose(peak, sampledPeak, 2e-14) &&
      still(moving.rate(0)) &&
      still(moving.rateBefore(4)),
  );
  for (const u of [0, 0.25, 0.5, 0.75, 1]) {
    const halfAngle: number = (Math.PI / 4) * u * u * (3 - 2 * u);
    const c: number = Math.cos(halfAngle) * Math.SQRT1_2;
    const s: number = Math.sin(halfAngle) * Math.SQRT1_2;
    const pose: IAutoMovieQuaternion = moving.at(4 * u);
    TestValidator.predicate(
      "Z smoothstep left-multiplies the original X rotation",
      Math.hypot(pose.x - c, pose.y - s, pose.z - s, pose.w - c) < 2e-14,
    );
  }

  for (const [angle, sign] of [
    [0.02, -1],
    [Math.PI - 2 ** -35, -1],
    [-Math.PI, 1],
  ] as const) {
    const curve: Curve.IPreparedRotation = prepare(
      identity,
      {
        x: 0,
        y: sign * Math.sin(angle / 2),
        z: 0,
        w: angle === -Math.PI ? 0 : sign * Math.cos(angle / 2),
      },
      1,
    );
    const pose: IAutoMovieQuaternion = curve.at(0.25);
    const halfAngle: number = (5 * angle) / 64;
    TestValidator.predicate(
      "signed chord and half-turn retain the chosen orientation and rate",
      nclose(pose.y, Math.sin(halfAngle), 2e-14) &&
        nclose(pose.w, Math.cos(halfAngle), 2e-14) &&
        nclose(curve.rate(0.5)?.y ?? NaN, 1.5 * angle, 2e-14) &&
        nclose(curve.peak(0) ?? NaN, 1.5 * Math.abs(angle), 2e-14) &&
        (curve.segments[0]!.speedBound ?? 0) >= 1.5 * Math.abs(angle),
    );
  }

  const held: Curve.IPreparedRotation = prepare(
    identity,
    { ...identity, w: -1 },
    1,
  );
  TestValidator.predicate(
    "equal orientation has zero rate, peak and bound",
    still(held.rate(0.5)) &&
      held.peak(0) === 0 &&
      held.segments[0]!.speedBound === 0,
  );
  const seconds: number = 8 * Number.MIN_VALUE;
  const tiny: Curve.IPreparedRotation = prepare(
    identity,
    { ...identity, x: Number.MIN_VALUE },
    seconds,
  );
  const fast: Curve.IPreparedRotation = prepare(identity, quarterX, seconds);
  TestValidator.predicate(
    "subnormal spacing preserves a representable rate and keeps value on overflow",
    tiny.rate(seconds / 2)?.x === 3 / 8 &&
      tiny.peak(0) === 3 / 8 &&
      tiny.segments[0]!.speedBound === 3 / 8 &&
      nclose(fast.at(seconds / 2).x, Math.sin(Math.PI / 8), 2e-14) &&
      fast.rate(seconds / 2) === undefined &&
      fast.peak(0) === undefined &&
      fast.segments[0]!.speedBound === undefined &&
      still(fast.rate(0)) &&
      still(fast.rateBefore(seconds)),
  );

  const cut: Curve.IPreparedRotation = prepare(
    quarterZAfterX,
    { x: 0.5 - 2 ** -54, y: 0.5, z: -0.5, w: -0.5 },
    1,
  );
  const pose: IAutoMovieQuaternion = cut.at(0.5);
  TestValidator.predicate(
    "an exact negative dot of -2^-55 cannot certify the rounded chart tie",
    nclose(Math.hypot(pose.x, pose.y, pose.z, pose.w), 1, 2e-14) &&
      cut.rate(0.5) === undefined &&
      cut.peak(0) === undefined &&
      cut.segments[0]!.speedBound === undefined,
  );

  const refusal = Curve.prepareRotation([
    { type: "pass", time: 0, value: identity },
    { type: "pass", time: Number.MIN_VALUE, value: quarterX },
    { type: "pass", time: 1, value: quarterZAfterX },
  ]);
  TestValidator.predicate(
    "overflowing general cubic weights retain their domain refusal",
    !refusal.success &&
      refusal.type === "domain" &&
      refusal.axis === "keys[2].value",
  );
}
