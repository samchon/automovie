import { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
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
 */
export function test_engine_motion_key_curve(): void {
  // 1.
  const keys: AutoMovieEngineMotionKeyCurve.IKey[] = [
    { type: "pass", time: 0, value: 2 },
    { type: "stop", time: 0.5, value: 3 },
    { type: "velocity", time: 1.25, value: -1, velocity: -4 },
    { type: "pass", time: 2, value: 4 },
  ];
  const curve: (time: number) => number =
    AutoMovieEngineMotionKeyCurve.prepare(keys);
  TestValidator.predicate(
    "each key's time reads its value, and the ends hold outside",
    keys.every(
      (key: AutoMovieEngineMotionKeyCurve.IKey): boolean =>
        curve(key.time) === key.value,
    ) &&
      curve(-1) === 2 &&
      curve(5) === 4,
  );

  // 2.
  const rest: (time: number) => number = AutoMovieEngineMotionKeyCurve.prepare([
    { type: "stop", time: 0, value: 0 },
    { type: "stop", time: 2, value: 10 },
  ]);
  // A tenth of a millisecond from a stop the quintic's own slope is
  // 5 · 30 s^2 (1 - s)^2 per second with s = 5e-5, under 4e-7; the difference
  // quotient's rounding is about 1e-10.
  const h: number = 1e-4;
  TestValidator.predicate(
    "two stops read the minimum-jerk quintic and rest at both ends",
    Math.abs(rest(1) - 5) <= 1e-12 &&
      Math.abs(rest(0.5) - 1.03515625) <= 1e-12 &&
      Math.abs((rest(h) - rest(0)) / h) <= 1e-6 &&
      Math.abs((rest(2) - rest(2 - h)) / h) <= 1e-6,
  );

  // 3.
  const strike: (time: number) => number =
    AutoMovieEngineMotionKeyCurve.prepare([
      { type: "stop", time: 0, value: 0 },
      { type: "velocity", time: 1, value: 1, velocity: 3 },
      { type: "stop", time: 2, value: 4 },
    ]);
  // Each side's second derivative at the key is 6 per second squared, so a
  // one-sided quotient over a microsecond is off by 3e-6, and its rounding by
  // about 1e-10.
  const d: number = 1e-6;
  TestValidator.predicate(
    "a velocity key is passed at its declared rate",
    Math.abs(strike(0.5) - 0.125) <= 1e-12 &&
      Math.abs(strike(1.5) - 2.875) <= 1e-12 &&
      Math.abs((strike(1) - strike(1 - d)) / d - 3) <= 1e-5 &&
      Math.abs((strike(1 + d) - strike(1)) / d - 3) <= 1e-5,
  );

  // 4.
  const flat: (time: number) => number = AutoMovieEngineMotionKeyCurve.prepare(
    [0, 1, 1, 1, 2].map(
      (value: number, time: number): AutoMovieEngineMotionKeyCurve.IKey => ({
        type: "pass",
        time,
        value,
      }),
    ),
  );
  TestValidator.predicate(
    "three equal adjacent keys stay flat between them",
    [1.1, 1.5, 2, 2.5, 2.9].every((time: number): boolean => flat(time) === 1),
  );

  // 5.
  const angle: (time: number) => number = AutoMovieEngineMotionKeyCurve.prepare(
    [
      { type: "pass", time: 0, value: 170 },
      { type: "pass", time: 1, value: -170 },
    ],
    { angle: true },
  );
  TestValidator.predicate(
    "an angle turns the short way round",
    Math.abs(angle(0.5) - 180) <= 1e-12,
  );

  // 6.
  const times: number[] = [0.1, 0.4, 0.7, 1.1, 1.6, 1.9];
  const forward: number[] = times.map(curve);
  const backward: number[] = [...times].reverse().map(curve).reverse();
  TestValidator.equals(
    "a time reads the same value in any order",
    backward,
    forward,
  );

  // 7.
  TestValidator.error("key times that do not increase are refused", () =>
    AutoMovieEngineMotionKeyCurve.prepare([
      { type: "pass", time: 1, value: 0 },
      { type: "pass", time: 1, value: 1 },
    ]),
  );
}
