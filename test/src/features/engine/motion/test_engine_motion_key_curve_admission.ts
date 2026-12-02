import {
  AutoMovieEngineMotionKeyChannels as Channels,
  AutoMovieEngineMotionKeyCurve as Curve,
} from "@automovie/engine";
import { TestValidator } from "@nestia/e2e";

/**
 * Admits the exact monotone tangent domain and identifies its authored fields.
 *
 * Scenarios:
 *
 * 1. Clock failure takes precedence over channel input mismatches.
 * 2. A shared field spans both sides and a cut supplies two independent fields.
 * 3. Boundary tangents, the fixed-opposite singleton and impossible repairs stay distinct.
 * 4. Vector axes, flat lanes, unused sides and angular winding keep their semantics.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the clock, tangent and repair conditions under test.
 * @evidence contracts/development/testing.md#behavioral-verification Calls public standalone and aligned preparation with explicit seconds and rates.
 * @evidence contracts/development/testing.md#independent-expectations The rising and falling slopes intersect at zero. The pair on the monotonicity boundary has a singleton fixed-opposite repair.
 */
export function test_engine_motion_key_curve_admission(): void {
  const empty = Curve.prepare([]);
  const duplicate = Channels.prepare({
    times: [3, 3, 2],
    channels: [{ type: "scalar", values: [], interpolation: [] }],
  });
  const backwards = Curve.prepare([
    { type: "pass", time: 3, value: 2 },
    { type: "pass", time: 2, value: 0 },
  ]);
  TestValidator.predicate(
    "clock failures report the first failing input",
    !empty.success &&
      empty.type === "times" &&
      empty.axis === "keys.length" &&
      !duplicate.success &&
      duplicate.type === "times" &&
      duplicate.axis === "times[1]" &&
      !backwards.success &&
      backwards.type === "times" &&
      backwards.axis === "keys[1].time",
  );

  const shared = Curve.prepare([
    { type: "stop", time: 0, value: 0 },
    { type: "velocity", time: 1, value: 1, velocity: 2 },
    { type: "stop", time: 2, value: 0 },
  ]);
  TestValidator.predicate(
    "a declared field shared by opposite slopes can be repaired at zero",
    !shared.success &&
      shared.type === "velocity" &&
      shared.axis === "keys[1].velocity" &&
      shared.value === 2 &&
      shared.feasible?.minimum === 0 &&
      shared.feasible.maximum === 0,
  );
  const cut = Curve.prepare([
    { type: "stop", time: 0, value: 0 },
    { type: "velocity", time: 1, value: 1, velocity: 2, after: -1 },
    { type: "stop", time: 2, value: 0 },
  ]);
  TestValidator.predicate(
    "the two sides of the cut are independent",
    cut.success && cut.value.rateBefore(1) === 2 && cut.value.rate(1) === -1,
  );
  const wrongSide = Channels.prepare({
    times: [0, 1, 2],
    channels: [
      {
        type: "scalar",
        values: [0, 1, 0],
        interpolation: [
          { type: "stop" },
          { type: "velocity", velocity: 2, after: 1 },
          { type: "stop" },
        ],
      },
    ],
  });
  TestValidator.predicate(
    "an authored outgoing rate gets its own field and interval",
    !wrongSide.success &&
      wrongSide.type === "velocity" &&
      wrongSide.axis === "channels[0].interpolation[1].after" &&
      wrongSide.feasible?.minimum === -3 &&
      wrongSide.feasible.maximum === 0,
  );

  function pair(outgoing: number, incoming: number) {
    return Curve.prepare([
      { type: "velocity", time: 0, value: 0, velocity: -999, after: outgoing },
      { type: "velocity", time: 1, value: 1, velocity: incoming, after: -999 },
    ]);
  }
  const boundary = pair(1, 4);
  const singleton = pair(0, 4);
  const impossible = pair(1, 4 + 2 ** -50);
  TestValidator.predicate(
    "exact equality and adjacent impossible tangent",
    boundary.success &&
      boundary.value.rate(0) === 1 &&
      boundary.value.rateBefore(1) === 4 &&
      !singleton.success &&
      singleton.axis === "keys[0].after" &&
      singleton.feasible?.minimum === 1 &&
      singleton.feasible.maximum === 1 &&
      !impossible.success &&
      impossible.feasible === null,
  );

  const flat = Curve.prepareVector([
    {
      type: "velocity",
      time: 1,
      value: { x: 0, y: 0, z: 0 },
      velocity: { x: 1, y: 3, z: 0 },
    },
    { type: "stop", time: 2, value: { x: 1, y: 0, z: 1 } },
  ]);
  TestValidator.predicate(
    "the first failing component names a flat y lane",
    !flat.success &&
      flat.type === "velocity" &&
      flat.axis === "keys[0].velocity.y" &&
      flat.value === 3 &&
      flat.feasible?.minimum === 0 &&
      flat.feasible.maximum === 0,
  );

  const keys: readonly Curve.IKey[] = [
    { type: "stop", time: 0, value: 0 },
    { type: "stop", time: 1, value: -180 },
    { type: "stop", time: 2, value: 720 },
  ];
  const wrapped = Curve.prepare(keys, { angle: true });
  const winding = Curve.prepare(keys);
  TestValidator.predicate(
    "positive half-turn tie preserves explicit winding when requested",
    wrapped.success &&
      wrapped.value.at(1) === 180 &&
      wrapped.value.at(2) === 360 &&
      winding.success &&
      winding.value.at(2) === 720,
  );
}
