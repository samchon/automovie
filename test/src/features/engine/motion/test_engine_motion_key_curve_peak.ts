import { AutoMovieEngineMotionKeyCurve as Curve } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

/**
 * Compares continuous scalar and vector peaks with independent extremum oracles.
 *
 * Scenarios:
 *
 * 1. An off-grid scalar maximum exceeds a 1,000-sample estimate.
 * 2. Stop, flat and linear cases include the closed one-sided limits.
 * 3. Vector peaks cover distinct, double, split, absent and triple roots.
 * 4. Large, tiny, subnormal and widely placed stored inputs retain their scales.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the closed extrema, stationary roots and scale cases.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares public scalar and vector channels and reads stored peaks and bounds.
 * @evidence contracts/development/testing.md#independent-expectations Quadratic rates, minimum jerk and explicit stationarity polynomials give closed reference maxima independent of the sample grid.
 */
export function test_engine_motion_key_curve_peak(): void {
  const scalar = Curve.prepare([
    { type: "velocity", time: 0, value: 0, velocity: 1.8631 },
    {
      type: "velocity",
      time: 1,
      value: 2 - 1 / 3 + 0.37 - 0.37 ** 2,
      velocity: 1.6031,
    },
  ]);
  if (!scalar.success) throw new Error(scalar.fix);
  checkPeak("off-grid parabola", scalar.value.peak(0), 2, 2e-12);
  const grid: number = Math.max(
    ...Array.from({ length: 1000 }, (_: unknown, i: number): number =>
      scalar.value.rate(i / 999),
    ),
  );
  TestValidator.predicate(
    "the sample grid misses the analytic maximum",
    grid < 2 - 1e-7,
  );
  for (const index of [-1, 0.5, 1])
    TestValidator.predicate(
      "invalid peaks are absent",
      scalar.value.peak(index) === undefined,
    );

  const flat = Curve.prepare([
    { type: "pass", time: 0, value: 3 },
    { type: "stop", time: 1, value: 3 },
  ]);
  const linear = Curve.prepare([
    { type: "velocity", time: 0, value: 0, velocity: 1 },
    { type: "velocity", time: 1, value: 2, velocity: 3 },
  ]);
  const down = Curve.prepare([
    { type: "stop", time: 0, value: 0 },
    { type: "stop", time: 2, value: -4 },
  ]);
  const stop = Curve.prepareVector([
    { type: "stop", time: 0, value: xyz(0, 0) },
    { type: "stop", time: 2, value: xyz(3, 4) },
  ]);
  TestValidator.predicate(
    "flat, linear and stop peaks use the closed span",
    flat.success &&
      flat.value.peak(0) === 0 &&
      linear.success &&
      linear.value.peak(0) === 3 &&
      down.success &&
      down.value.peak(0) === 15 / 4 &&
      stop.success &&
      stop.value.peak(0) === 75 / 16 &&
      stop.value.segments[0]!.speedBound >= 75 / 16 &&
      stop.value.rateBefore(2).x === 0,
  );

  for (const factor of [1, 2 ** 600, 2 ** -600]) {
    const peak: number | undefined = vectorPeak(
      xyz(-14 * factor, -14 * factor),
      xyz(-3.5 * factor, -20.5 * factor),
      xyz(-20.5 * factor, -3.5 * factor),
    );
    checkPeak(
      "three stationary roots and an interior global maximum",
      peak === undefined ? undefined : peak / factor,
      15 * Math.SQRT2,
      2 ** -40 * 15 * Math.SQRT2,
    );
  }
  for (const perturbation of [0, 2 ** -30, -(2 ** -30)])
    checkPeak(
      "double stationarity and its split or disappearance",
      vectorPeak(
        xyz(-53 / 4, 9 + perturbation),
        xyz(-57 / 4, 3),
        xyz(-33 / 4, 15),
      ),
      Math.sqrt(4689) / 4,
      2e-11,
    );
  checkPeak(
    "triple stationary root",
    vectorPeak(xyz(1, 0), xyz(3, 0), xyz(3, 0)),
    3,
    0,
  );
  checkPeak(
    "constant vector rate",
    vectorPeak(xyz(3, 4), xyz(3, 4), xyz(3, 4)),
    5,
    0,
  );
  checkPeak(
    "stationarity at the endpoint",
    vectorPeak(xyz(1, 0), xyz(0, 0), xyz(3, 0)),
    3,
    0,
  );

  const tiny = Curve.prepare([
    { type: "stop", time: 0, value: 0 },
    { type: "stop", time: Number.MIN_VALUE, value: Number.MIN_VALUE },
  ]);
  const subnormal = Curve.prepare([
    { type: "stop", time: 0, value: 0 },
    { type: "stop", time: 1, value: 8 * Number.MIN_VALUE },
  ]);
  const anchor: number = 2 ** 53;
  const wide = Curve.prepare([
    { type: "stop", time: anchor, value: 0 },
    { type: "stop", time: anchor + 2, value: 4 },
    { type: "stop", time: anchor + 6, value: 0 },
  ]);
  TestValidator.predicate(
    "positive subnormal spans and peaks survive conversion",
    tiny.success &&
      tiny.value.peak(0) === 15 / 8 &&
      subnormal.success &&
      subnormal.value.peak(0) === 15 * Number.MIN_VALUE,
  );
  TestValidator.predicate(
    "large clock placement keeps exact boundaries and interval scales",
    wide.success &&
      wide.value.at(anchor + 2) === 4 &&
      wide.value.at(anchor + 4) === 2 &&
      wide.value.peak(0) === 15 / 4 &&
      wide.value.peak(1) === 15 / 8,
  );
}

function vectorPeak(
  value: IAutoMovieVector3,
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
): number | undefined {
  const result = Curve.prepareVector([
    { type: "velocity", time: 0, value: xyz(0, 0), velocity: from },
    { type: "velocity", time: 1, value, velocity: to },
  ]);
  if (!result.success) throw new Error(result.fix);
  return result.value.peak(0);
}

function xyz(x: number, y: number): IAutoMovieVector3 {
  return { x, y, z: 0 };
}

function checkPeak(
  name: string,
  peak: number | undefined,
  expected: number,
  tolerance: number,
): void {
  TestValidator.predicate(
    name,
    peak !== undefined && Math.abs(peak - expected) <= tolerance,
  );
}
