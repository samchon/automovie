import { AutoMovieEngineMotionKeyCurve as Curve } from "@automovie/engine";
import { TestValidator } from "@nestia/e2e";

/**
 * Checks finite outward bounds and the one-split range certificate.
 *
 * Scenarios:
 *
 * 1. One midpoint split certifies a nontrivial Hermite range.
 * 2. Constant vector speed has a directed upper norm.
 * 3. A one-key hold is still constrained by the range.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the hull, directed speed and hold conditions.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the public range, limit binding and speed certificate.
 * @evidence contracts/development/testing.md#independent-expectations The controls 0, 4/3, 2/3 and 1 certify after one split. An exact binary64 square comparison determines the directed constant-speed witness.
 */
export function test_engine_motion_key_curve_bounds(): void {
  const scalar = Curve.prepare([
    { type: "velocity", time: 0, value: 0, velocity: 4 },
    { type: "velocity", time: 1, value: 1, velocity: 1 },
  ]);
  if (!scalar.success) throw new Error(scalar.fix);
  const segment: Curve.IScalarSegment = scalar.value.segments[0]!;
  const inside: Curve.IWithin = scalar.value.within({ low: 0, high: 1 });
  TestValidator.predicate(
    "the split certifies both halves beyond the original hull",
    segment.range.low === 0 &&
      segment.range.high >= 4 / 3 &&
      segment.range.high > 1 &&
      inside.within &&
      inside.segments[0] === true,
  );
  TestValidator.predicate(
    "closed endpoint tangents are within the bound",
    scalar.value.rate(0) === 4 &&
      scalar.value.rateBefore(1) === 1 &&
      segment.speedBound >= 4,
  );
  for (let i: number = 0; i < 1000; ++i)
    TestValidator.predicate(
      "a sampled scalar rate is covered by the independent bound",
      Math.abs(scalar.value.rate(i / 1000)) <= segment.speedBound,
    );

  const rate = { x: 1, y: 1, z: 1 };
  const vector = Curve.prepareVector([
    { type: "velocity", time: 0, value: { x: 0, y: 0, z: 0 }, velocity: rate },
    { type: "velocity", time: 1, value: rate, velocity: rate },
  ]);
  if (!vector.success) throw new Error(vector.fix);
  // The nearest binary64 sqrt(3) is below the real norm. The following double
  // is above it: (7800463371553963 / 2^52)^2 > 3.
  TestValidator.predicate(
    "constant-speed vector bound rounds the norm upward",
    vector.value.segments[0]!.speedBound >= 7800463371553963 / 2 ** 52,
  );
  const held = Curve.prepare([{ type: "stop", time: 0, value: 1 }]);
  if (!held.success) throw new Error(held.fix);
  TestValidator.predicate(
    "held value participates even with no segments",
    held.value.within({ low: 1, high: 1 }).within &&
      !held.value.within({ low: 0, high: 0.5 }).within &&
      !held.value.within({ low: 2, high: 1 }).within,
  );
}
