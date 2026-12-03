import {
  AutoMovieEngineMotionKeyChannels as Channels,
  AutoMovieEngineMotionKeyCurve as Curve,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

/**
 * Checks stop rotation rates and preserves value-only spherical pass branches.
 *
 * Scenarios:
 *
 * 1. SLERP, the normalized chord and the half-turn axis give parent-frame stop rates.
 * 2. A pass/stop join gives the supported rate on each side and matches batch playback.
 * 3. A genuine log-chart jump stays readable and has no continuous speed bound.
 * 4. Unevaluable stop rates retain the value and exact zero endpoint rates.
 * 5. Identical signed controls prove a constant pass span on a nonuniform clock.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the stop, chart-cut and numeric-domain conditions.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares and samples public standalone and mixed rotation channels.
 * @evidence contracts/development/testing.md#independent-expectations Signed arcs give the parent-frame rates. The principal-log change gives a 22.5-degree jump, and identical signed controls make every log offset zero.
 */
export function test_engine_motion_key_curve_rotation(): void {
  const identity: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  const quarter: IAutoMovieQuaternion = {
    x: 0,
    y: Math.SQRT1_2,
    z: 0,
    w: Math.SQRT1_2,
  };
  const chord: IAutoMovieQuaternion = {
    x: 0,
    y: 200 / 10001,
    z: 0,
    w: 9999 / 10001,
  };
  const opposite: IAutoMovieQuaternion = { x: 0, y: -1, z: 0, w: 0 };
  const negativeIdentity: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: -1 };
  const x90: IAutoMovieQuaternion = {
    x: Math.SQRT1_2,
    y: 0,
    z: 0,
    w: Math.SQRT1_2,
  };
  const zx: IAutoMovieQuaternion = { x: 0.5, y: 0.5, z: 0.5, w: 0.5 };
  for (const [start, end, expected] of [
    [identity, quarter, { x: 0, y: (15 * Math.PI) / 16, z: 0 }],
    [identity, chord, { x: 0, y: 0.075, z: 0 }],
    [identity, opposite, { x: 0, y: (-15 * Math.PI) / 8, z: 0 }],
    [identity, negativeIdentity, { x: 0, y: 0, z: 0 }],
    [x90, zx, { x: 0, y: 0, z: (15 * Math.PI) / 16 }],
  ] as const) {
    const result = Curve.prepareRotation([
      { type: "stop", time: 0, value: start },
      { type: "stop", time: 1, value: end },
    ]);
    if (!result.success) throw new Error(result.fix);
    const measured: IAutoMovieVector3 | undefined = result.value.rate(0.5);
    const peak: number | undefined = result.value.peak(0);
    const bound: number | undefined = result.value.segments[0]!.speedBound;
    const speed: number = Math.hypot(expected.x, expected.y, expected.z);
    TestValidator.predicate(
      "analytic stop midpoint and independent certificate",
      measured !== undefined &&
        Math.hypot(
          measured.x - expected.x,
          measured.y - expected.y,
          measured.z - expected.z,
        ) < 2e-12 &&
        peak !== undefined &&
        Math.abs(peak - speed) < 2e-12 &&
        bound !== undefined &&
        bound + 2e-12 >= speed &&
        result.value.rateBefore(0)?.y === 0 &&
        result.value.rate(1)?.y === 0,
    );
  }

  const makeZ = (degrees: number): IAutoMovieQuaternion => ({
    x: 0,
    y: 0,
    z: Math.sin((degrees * Math.PI) / 360),
    w: Math.cos((degrees * Math.PI) / 360),
  });
  const zValues: readonly IAutoMovieQuaternion[] = [
    makeZ(-135),
    identity,
    makeZ(90),
    makeZ(180),
  ];
  const interpolation: readonly { type: "pass" | "stop" }[] = [
    { type: "stop" },
    { type: "pass" },
    { type: "stop" },
    { type: "stop" },
  ];
  const times: readonly number[] = [-1, 0, 1, 2];
  const curve = Curve.prepareRotation(
    zValues.map(
      (value: IAutoMovieQuaternion, i: number): Curve.IRotationKey => ({
        type: interpolation[i]!.type,
        time: times[i]!,
        value,
      }),
    ),
  );
  const batch = Channels.prepare({
    times,
    channels: [
      {
        type: "scalar",
        values: [0, 0, 0, 0],
        interpolation: [
          { type: "stop" },
          { type: "stop" },
          { type: "stop" },
          { type: "stop" },
        ],
      },
      { type: "rotation", values: zValues, interpolation },
    ],
  });
  if (!curve.success) throw new Error(curve.fix);
  if (!batch.success) throw new Error(batch.fix);
  const mixed = batch.value.prepareRead([
    { channel: 1, demand: "incomingRate" },
    { channel: 0, demand: "value" },
    { channel: 1, demand: "sample" },
  ]);
  if (!mixed.success) throw new Error(mixed.fix);
  for (const t of [1, 1.75, -1, 0.25, 2, 0, 3]) {
    const [incoming, scalar, sample] = mixed.value(t);
    const typed: Curve.ISample<
      IAutoMovieQuaternion,
      IAutoMovieVector3 | undefined
    > = sample;
    TestValidator.equals(
      "the shared clock reads the standalone rotation",
      [incoming, scalar, typed],
      [curve.value.rateBefore(t), 0, curve.value.sample(t)],
    );
  }
  TestValidator.predicate(
    "a pass and a stop give different availability at the shared key",
    curve.value.rateBefore(1) === undefined &&
      curve.value.rate(1)?.z === 0 &&
      curve.value.peak(1) === undefined &&
      curve.value.segments[1]!.speedBound === undefined,
  );

  const discontinuity = Curve.prepareRotation(
    zValues
      .slice(0, 3)
      .map(
        (value: IAutoMovieQuaternion, i: number): Curve.IRotationKey => ({
          type: interpolation[i]!.type,
          time: times[i]!,
          value,
        }),
      ),
  );
  if (!discontinuity.success) throw new Error(discontinuity.fix);
  const angle = (q: IAutoMovieQuaternion): number =>
    (2 * Math.atan2(q.z, q.w) * 180) / Math.PI;
  const jump: number =
    angle(discontinuity.value.at(0.50000001)) -
    angle(discontinuity.value.at(0.49999999));
  TestValidator.predicate(
    "the open branches differ by 22.5 degrees at the chart cut",
    Math.abs(jump + 22.5) < 1e-4 &&
      discontinuity.value.rate(0.5) === undefined &&
      discontinuity.value.segments[1]!.speedBound === undefined,
  );

  const tooFast = Curve.prepareRotation([
    { type: "stop", time: 0, value: identity },
    { type: "stop", time: 8 * Number.MIN_VALUE, value: quarter },
  ]);
  if (!tooFast.success) throw new Error(tooFast.fix);
  const middle: number = 4 * Number.MIN_VALUE;
  TestValidator.predicate(
    "an unrepresentable stop rate still gives the correct pose",
    Math.abs(tooFast.value.at(middle).y - Math.sin(Math.PI / 8)) < 2e-12 &&
      tooFast.value.rate(middle) === undefined &&
      tooFast.value.peak(0) === undefined &&
      tooFast.value.segments[0]!.speedBound === undefined &&
      tooFast.value.rate(0)?.y === 0 &&
      tooFast.value.rateBefore(8 * Number.MIN_VALUE)?.y === 0,
  );
  const constant = Channels.prepare({
    times: [2, 3, 7],
    channels: [
      {
        type: "rotation",
        values: [
          quarter,
          { x: 0, y: -quarter.y, z: 0, w: -quarter.w },
          quarter,
        ],
        interpolation: [{ type: "pass" }, { type: "pass" }, { type: "pass" }],
      },
    ],
  });
  if (!constant.success) throw new Error(constant.fix);
  const [held] = constant.value.channels;
  const heldRead = constant.value.prepareRead([
    { channel: 0, demand: "sample" },
    { channel: 0, demand: "incomingRate" },
  ]);
  if (!heldRead.success) throw new Error(heldRead.fix);
  const still = (rate: IAutoMovieVector3 | undefined): boolean =>
    rate !== undefined && rate.x === 0 && rate.y === 0 && rate.z === 0;
  for (const t of [6, 3, 2, 2.25, 7]) {
    const [sample, incoming] = heldRead.value(t);
    TestValidator.predicate(
      "the held orientation has zero rate on either side and inside",
      Math.abs(sample.value.y - quarter.y) < 2e-15 &&
        Math.abs(sample.value.w - quarter.w) < 2e-15 &&
        still(sample.rate) &&
        still(incoming),
    );
  }
  TestValidator.predicate(
    "both constant pass segments publish zero peak and speed bound",
    held.segments.every(
      (segment: Curve.ISegment, i: number): boolean =>
        segment.speedBound === 0 && held.peak(i) === 0,
    ),
  );
}
