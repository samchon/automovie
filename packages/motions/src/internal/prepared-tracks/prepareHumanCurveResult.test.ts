import { nclose } from "@automovie/config";
import type {
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareReadPreparedScalar } from "../prepared-track-sampling/prepareReadPreparedScalar";
import { prepareReadPreparedVector } from "../prepared-track-sampling/prepareReadPreparedVector";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { prepareHumanCurveResult } from "./prepareHumanCurveResult";

test("rejects a damaged lane even when the next segment supplies the exact knot", (): void => {
  const origin: IAutoMovieVector3 = { x: 4, y: 0, z: -2 };
  for (const [start, end] of [
    [0, 1e-80], [0, 1e80], [0, 1e100], [-Number.MAX_VALUE, Number.MAX_VALUE],
  ] as const) {
    const result: ReturnType<typeof prepareHumanCurveResult> = prepareHumanCurveResult({
      type: "vector",
      keys: [
        { type: "stop", time: start, value: origin },
        { type: "stop", time: end, value: { ...origin, y: 1 } },
        ...(end === Number.MAX_VALUE ? [] : [
          { type: "stop" as const, time: end * 2, value: { ...origin, y: 1 } },
        ]),
      ],
    }, { subject: "dancer", offset: 3 });
    assert.ok(!result.success);
    assert.equal(result.value, null);
    assert.equal(result.errors[0]!.axis, "keys");
    assert.equal(result.errors[0]!.location?.filmTime, 3);
  }
});

test("the midpoint of a symmetric stop remains halfway even below the normal range", (): void => {
  const end: number = 858 * Number.MIN_VALUE;
  function travel(span: number): ReturnType<typeof prepareHumanCurveResult> {
    return prepareHumanCurveResult({
      type: "scalar",
      keys: [
        { type: "stop", time: 0, value: 0 },
        { type: "stop", time: span, value: end },
      ],
    });
  }
  // With 985/256 seconds the end was exact but the midpoint was 441
  // subnormal units instead of 429. One second retains every term.
  assert.equal(travel(985 / 256).success, false);
  const read: (time: number) => number = prepareReadPreparedScalar(requireMotionValue(travel(1)));
  assert.ok(nclose(read(0.5), end / 2, 0));
  assert.ok(nclose(read(1), end, 0));
});

test("an exact displacement alone cannot certify the incoming tangent", (): void => {
  const end: number = 2 ** 540;
  // In normalized time the y lane follows u + u² − u³. Its midpoint is
  // 5/8. Both higher coefficients underflow in seconds, leaving only u.
  function channel(arrival: number): ReturnType<typeof prepareHumanCurveResult> {
    return prepareHumanCurveResult({
      type: "vector",
      keys: [
        {
          type: "velocity", time: 0, value: { x: 0, y: 0, z: 2 },
          velocity: { x: 0, y: 1 / end, z: 0 },
        },
        {
          type: "velocity", time: end, value: { x: 0, y: 1, z: 2 },
          velocity: { x: 0, y: arrival, z: 0 },
        },
      ],
    });
  }
  assert.equal(channel(0).success, false);
  const read: (time: number) => IAutoMovieVector3 = prepareReadPreparedVector(requireMotionValue(channel(1 / end)));
  const midpoint: IAutoMovieVector3 = read(end / 2);
  assert.ok(Object.is(midpoint.x, 0));
  assert.ok(nclose(midpoint.y, 0.5, 0));
  assert.ok(nclose(midpoint.z, 2, 0));
});

test("keeps the last representable dyadic quintic and the unwrapped angular lane", (): void => {
  const end: number = 2 ** 215;
  const large: IAutoMovieMotionHumanPreparedCurve = requireMotionValue(prepareHumanCurveResult({
    type: "scalar",
    keys: [
      { type: "stop", time: 0, value: 0 },
      { type: "stop", time: end, value: 1 },
    ],
  }));
  const read: (time: number) => number = prepareReadPreparedScalar(large);
  // The fifth coefficient is exactly three times the smallest subnormal.
  // The minimum-jerk solution has its quarter point at 53/512.
  assert.ok(nclose(read(end / 4), 53 / 512, 0));
  assert.ok(nclose(read(end), 1, 0));
  const turn: (time: number) => number = prepareReadPreparedScalar(requireMotionValue(prepareHumanCurveResult({
    type: "scalar", angle: true,
    keys: [
      { type: "stop", time: 0, value: 179 },
      { type: "stop", time: 1, value: -179 },
    ],
  })));
  assert.ok(nclose(turn(0.5), 180, 0));
  assert.ok(nclose(turn(1), 181, 0));
});

test("uses the admitted one-sided rates even when a quintic raises the common degree", (): void => {
  const curve: IAutoMovieMotionHumanPreparedCurve = requireMotionValue(prepareHumanCurveResult({
    type: "scalar",
    keys: [
      { type: "stop", time: 0, value: 0 },
      { type: "stop", time: 1, value: 1 },
      { type: "velocity", time: 2, value: 2, velocity: 2, after: -1 },
      { type: "stop", time: 4, value: 1 },
    ],
  }));
  const read: (time: number) => number = prepareReadPreparedScalar(curve);
  // Before the impact x = 1 + (t−1)². After it x = 1 + (4−t)²/4.
  // Both quadratics are exact at these binary fractions.
  for (const [t, expected] of [
    [3, 1.25], [1.25, 1.0625], [2, 2], [3.5, 1.0625], [1.5, 1.25],
  ] as const) assert.ok(nclose(read(t), expected, 0));
});
