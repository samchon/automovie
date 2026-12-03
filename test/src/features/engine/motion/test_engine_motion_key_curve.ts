import {
  AutoMovieEngineMotionKeyCurve,
  type IAutoMovieEngineRefusal,
} from "@automovie/engine";
import type { IAutoMovieMotionPreparationSuccess } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

/**
 * A key curve passes through its keys, rests on the minimum-jerk quintic
 * between two stops, passes a velocity key at its declared rate, stays flat
 * across equal keys, turns an angle the short way round, and reads the same
 * value at a time in any order.
 *
 * Scenarios:
 *
 * 1. Each key's own time reads its value, and times before the first key and
 *    after the last read the end values.
 * 2. Two stop keys, 0 and 10 at 0 and 2 seconds, read the minimum-jerk quintic:
 *    5 at 1 second and 10 (10 s^3 - 15 s^4 + 6 s^5) at s = 1/4, 1.03515625, at
 *    0.5 seconds; the slope next to either stop is near zero.
 * 3. A stop 0 at 0 seconds, a velocity key 1 at 1 second at 3 per second and a
 *    stop 4 at 2 seconds read the cubic Hermite on each side, `s^3` and `-3 s^3
 *    + 3 s^2 + 3 s + 1`: 0.125 at 0.5 seconds and 2.875 at 1.5 seconds; both
 *    one-sided slopes at the velocity key are 3 per second.
 * 4. Keys 0, 1, 1, 1, 2 at 0..4 seconds, passed through, read exactly 1 between
 *    1 and 3 seconds: the modified Akima tangent is zero where three adjacent
 *    keys share a value.
 * 5. Angular keys 170 and -170 degrees turn through 180, not through 0.
 * 6. The same times read in reverse give the same values.
 * 7. Keys whose times do not increase are refused.
 * 8. Pass keys 0, 0.1 and 1 at 0, 1 and 2 seconds, whose modified Akima
 *    tangents -0.225 and 0.375 would dip the first segment below 0, are limited
 *    by Fritsch and Carlson to 0 and 0.3 (alpha 0, beta 3.75 scaled onto
 *    alpha^2 + beta^2 = 9): 0.0125 at 0.5 seconds, and no read decreases.
 * 9. A stop 0 at 0 seconds and a velocity key 1 at 1 second at 4 per second,
 *    `2 s^3 - s^2`, which dips to -1/27, is refused with the certainly
 *    monotone rates 0 to 3.
 * 10. A velocity key 1 at 1 second arriving at 3 and leaving at 1 per second,
 *    between stops 0 and 2 at 0 and 2 seconds, reads `-s^3 + s^2 + s + 1`
 *    after it, 1.625 at 1.5 seconds, and its rate is 3 just before and 1 at it.
 * 11. Two stops 0 and 1 at 0 and 1 seconds have the quintic's peak rate, 1.875
 *    per second, at 0.5 seconds, and rate 0 outside the keys.
 * 12. Vector stops (0, 0, 0) at 0 and (1, 2, 3) at 1 second move along the line
 *    between them on the quintic: at 0.25 seconds its share 0.103515625 gives
 *    (0.103515625, 0.20703125, 0.310546875).
 * 13. Rotation stops at identity and 90 degrees about Y, 0 and 1 second, turn
 *    on the shortest arc on the quintic: at 0.5 seconds 45 degrees, (0,
 *    sin 22.5°, 0, cos 22.5°).
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the original interpolation, rotation and refusal scenarios.
 * @evidence contracts/development/testing.md#behavioral-verification Calls all three public curve preparation methods and samples their readers.
 * @evidence contracts/development/testing.md#independent-expectations Closed Hermite and minimum-jerk values and a shortest-arc midpoint distinguish the authored interpolation laws.
 */
export function test_engine_motion_key_curve(): void {
  // 1.
  const keys: AutoMovieEngineMotionKeyCurve.IKey[] = [
    { type: "pass", time: 0, value: 2 },
    { type: "stop", time: 0.5, value: 3 },
    { type: "velocity", time: 1.25, value: -1, velocity: -4 },
    { type: "pass", time: 2, value: -3 },
  ];
  const curve: AutoMovieEngineMotionKeyCurve.IPrepared = admitted(
    AutoMovieEngineMotionKeyCurve.prepare(keys),
  );
  TestValidator.predicate(
    "each key's time reads its value, and the ends hold outside",
    keys.every(
      (key: AutoMovieEngineMotionKeyCurve.IKey): boolean =>
        curve.at(key.time) === key.value,
    ) &&
      curve.at(-1) === 2 &&
      curve.at(5) === -3,
  );

  // 2.
  const rest: AutoMovieEngineMotionKeyCurve.IPrepared = admitted(
    AutoMovieEngineMotionKeyCurve.prepare([
      { type: "stop", time: 0, value: 0 },
      { type: "stop", time: 2, value: 10 },
    ]),
  );
  // A tenth of a millisecond from a stop the quintic's own slope is
  // 5 · 30 s^2 (1 - s)^2 per second with s = 5e-5, under 4e-7; the difference
  // quotient's rounding is about 1e-10.
  const h: number = 1e-4;
  TestValidator.predicate(
    "two stops read the minimum-jerk quintic and rest at both ends",
    Math.abs(rest.at(1) - 5) <= 1e-12 &&
      Math.abs(rest.at(0.5) - 1.03515625) <= 1e-12 &&
      Math.abs((rest.at(h) - rest.at(0)) / h) <= 1e-6 &&
      Math.abs((rest.at(2) - rest.at(2 - h)) / h) <= 1e-6,
  );

  // 3.
  const strike: AutoMovieEngineMotionKeyCurve.IPrepared = admitted(
    AutoMovieEngineMotionKeyCurve.prepare([
      { type: "stop", time: 0, value: 0 },
      { type: "velocity", time: 1, value: 1, velocity: 3 },
      { type: "stop", time: 2, value: 4 },
    ]),
  );
  // Each side's second derivative at the key is 6 per second squared, so a
  // one-sided quotient over a microsecond is off by 3e-6, and its rounding by
  // about 1e-10.
  const d: number = 1e-6;
  TestValidator.predicate(
    "a velocity key is passed at its declared rate",
    Math.abs(strike.at(0.5) - 0.125) <= 1e-12 &&
      Math.abs(strike.at(1.5) - 2.875) <= 1e-12 &&
      Math.abs((strike.at(1) - strike.at(1 - d)) / d - 3) <= 1e-5 &&
      Math.abs((strike.at(1 + d) - strike.at(1)) / d - 3) <= 1e-5,
  );

  // 4.
  const flat: AutoMovieEngineMotionKeyCurve.IPrepared = admitted(
    AutoMovieEngineMotionKeyCurve.prepare(
      [0, 1, 1, 1, 2].map(
        (value: number, time: number): AutoMovieEngineMotionKeyCurve.IKey => ({
          type: "pass",
          time,
          value,
        }),
      ),
    ),
  );
  TestValidator.predicate(
    "three equal adjacent keys stay flat between them",
    [1.1, 1.5, 2, 2.5, 2.9].every(
      (time: number): boolean => flat.at(time) === 1,
    ),
  );

  // 5.
  const angle: AutoMovieEngineMotionKeyCurve.IPrepared = admitted(
    AutoMovieEngineMotionKeyCurve.prepare(
      [
        { type: "pass", time: 0, value: 170 },
        { type: "pass", time: 1, value: -170 },
      ],
      { angle: true },
    ),
  );
  TestValidator.predicate(
    "an angle turns the short way round",
    Math.abs(angle.at(0.5) - 180) <= 1e-12,
  );

  // 6.
  const times: number[] = [0.1, 0.4, 0.7, 1.1, 1.6, 1.9];
  const forward: number[] = times.map(curve.at);
  const backward: number[] = [...times].reverse().map(curve.at).reverse();
  TestValidator.equals(
    "a time reads the same value in any order",
    backward,
    forward,
  );

  // 7.
  const wrongClock = AutoMovieEngineMotionKeyCurve.prepare([
    { type: "pass", time: 1, value: 0 },
    { type: "pass", time: 1, value: 1 },
  ]);
  TestValidator.predicate(
    "key times that do not increase are refused",
    !wrongClock.success &&
      wrongClock.type === "times" &&
      wrongClock.axis === "keys[1].time",
  );

  // 8.
  const monotone: AutoMovieEngineMotionKeyCurve.IPrepared = admitted(
    AutoMovieEngineMotionKeyCurve.prepare([
      { type: "pass", time: 0, value: 0 },
      { type: "pass", time: 1, value: 0.1 },
      { type: "pass", time: 2, value: 1 },
    ]),
  );
  const reads: number[] = Array.from({ length: 201 }, (_, i: number): number =>
    monotone.at(i / 100),
  );
  TestValidator.predicate(
    "pass keys on monotone values never turn back",
    Math.abs(monotone.at(0.5) - 0.0125) <= 1e-12 &&
      reads.every(
        (value: number, i: number): boolean =>
          i === 0 || value >= reads[i - 1]!,
      ),
  );

  // 9.
  const refusal = AutoMovieEngineMotionKeyCurve.prepare([
    { type: "stop", time: 0, value: 0 },
    { type: "velocity", time: 1, value: 1, velocity: 4 },
  ]);
  TestValidator.predicate(
    "a rate that turns the curve back is refused with the monotone rates",
    !refusal.success &&
      refusal.type === "velocity" &&
      refusal.axis === "keys[1].velocity" &&
      refusal.feasible?.minimum === 0 &&
      refusal.feasible.maximum === 3,
  );

  // 10.
  const impact: AutoMovieEngineMotionKeyCurve.IPrepared = admitted(
    AutoMovieEngineMotionKeyCurve.prepare([
      { type: "stop", time: 0, value: 0 },
      { type: "velocity", time: 1, value: 1, velocity: 3, after: 1 },
      { type: "stop", time: 2, value: 2 },
    ]),
  );
  TestValidator.predicate(
    "a key arriving and leaving at different rates keeps both",
    Math.abs(impact.at(1.5) - 1.625) <= 1e-12 &&
      Math.abs(impact.rate(1 - 1e-9) - 3) <= 1e-6 &&
      Math.abs(impact.rate(1) - 1) <= 1e-12,
  );

  // 11.
  const quintic: AutoMovieEngineMotionKeyCurve.IPrepared = admitted(
    AutoMovieEngineMotionKeyCurve.prepare([
      { type: "stop", time: 0, value: 0 },
      { type: "stop", time: 1, value: 1 },
    ]),
  );
  TestValidator.predicate(
    "the quintic's rate peaks at 1.875 and rests outside the keys",
    Math.abs(quintic.rate(0.5) - 1.875) <= 1e-12 &&
      quintic.rate(-1) === 0 &&
      quintic.rate(2) === 0,
  );

  // 12.
  const line: AutoMovieEngineMotionKeyCurve.IPreparedVector = admitted(
    AutoMovieEngineMotionKeyCurve.prepareVector([
      { type: "stop", time: 0, value: { x: 0, y: 0, z: 0 } },
      { type: "stop", time: 1, value: { x: 1, y: 2, z: 3 } },
    ]),
  );
  const quarter: { x: number; y: number; z: number } = line.at(0.25);
  TestValidator.predicate(
    "vector stops move along their line on the quintic",
    Math.abs(quarter.x - 0.103515625) <= 1e-12 &&
      Math.abs(quarter.y - 0.20703125) <= 1e-12 &&
      Math.abs(quarter.z - 0.310546875) <= 1e-12,
  );

  // 13.
  const turn: AutoMovieEngineMotionKeyCurve.IPreparedRotation = admitted(
    AutoMovieEngineMotionKeyCurve.prepareRotation([
      { type: "stop", time: 0, value: { x: 0, y: 0, z: 0, w: 1 } },
      {
        type: "stop",
        time: 1,
        value: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
      },
    ]),
  );
  const half: { x: number; y: number; z: number; w: number } = turn.at(0.5);
  TestValidator.predicate(
    "rotation stops turn on the shortest arc on the quintic",
    Math.abs(half.x) <= 1e-12 &&
      Math.abs(half.y - Math.sin(Math.PI / 8)) <= 1e-12 &&
      Math.abs(half.z) <= 1e-12 &&
      Math.abs(half.w - Math.cos(Math.PI / 8)) <= 1e-12,
  );
}

function admitted<T>(
  result: IAutoMovieMotionPreparationSuccess<T> | IAutoMovieEngineRefusal,
): T {
  if (!result.success) throw new Error(result.fix);
  return result.value;
}
