import { nclose } from "@automovie/config";
import type {
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieQuaternion,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareReadPreparedRotation } from "../prepared-track-sampling/prepareReadPreparedRotation";
import { prepareReadPreparedScalar } from "../prepared-track-sampling/prepareReadPreparedScalar";
import { prepareReadPreparedVector } from "../prepared-track-sampling/prepareReadPreparedVector";
import { prepareHumanCurve } from "../prepared-tracks/prepareHumanCurve";
import { retimeHumanCurve } from "./retimeHumanCurve";
import { retimeHumanTrack } from "./retimeHumanTrack";

test("film placement reads the later segment when distinct action cuts round together", (): void => {
  // The gap is one ulp at 1, a quarter ulp at 5. The middle segment has
  // no film second, even though its value and derivative are distinct.
  const source: IAutoMovieMotionHumanPreparedCurve = {
    width: 1,
    degree: 1,
    times: [0, 1, 1 + Number.EPSILON, 2],
    coefficients: [0, 2, 7, 3, 4, -1],
  };
  const read: (time: number) => number = prepareReadPreparedScalar(
    retimeHumanCurve(source, 4, 1),
  );
  const ulp: number = 2 ** -50;
  // Every sample and expected value is an exact dyadic.
  for (const [time, expected] of [
    [5, 4], [6, 3], [5 - ulp, 2 - 2 * ulp], [5 + ulp, 4 - ulp], [5, 4],
  ] as const) assert.ok(nclose(read(time), expected, 0));
  // With a smaller offset the middle segment is still observable.
  assert.ok(nclose(prepareReadPreparedScalar(retimeHumanCurve(source, 0, 1))(1), 7, 0));
  let losses: number = 0;
  retimeHumanCurve(source, 4, 1, (): void => { ++losses; });
  assert.equal(losses, 1);
  assert.throws((): IAutoMovieMotionHumanPreparedCurve => retimeHumanCurve(source, 4, 0.5), /Unrepresentable/);
  assert.throws((): IAutoMovieMotionHumanPreparedCurve => retimeHumanCurve(source, 2 ** 55, 1), /Unrepresentable/);
  assert.throws((): IAutoMovieMotionHumanPreparedCurve => retimeHumanCurve(
    { ...source, times: [0, Number.EPSILON, 1, 2] }, 4, 1,
  ), /Unrepresentable/);
  assert.throws((): IAutoMovieMotionHumanPreparedCurve => retimeHumanCurve(
    { ...source, times: [0, 1, 1, 2] }, 4, 1,
  ), /Unrepresentable/);
});

test("a terminal cut rounded onto the end owns the exact transform and mask", (): void => {
  const end: number = 1 + Number.EPSILON;
  const times: readonly number[] = [0, 1, end];
  const track: IAutoMovieMotionHumanPreparedTrack = retimeHumanTrack({
    type: "root", start: 0, end,
    position: {
      times, width: 3, degree: 1,
      coefficients: [0, 1, 0, 0, 0, 0, end, 0, 0, 0, 0, 0],
    },
    rotation: {
      times, width: 4, degree: 0,
      coefficients: [0, 0, 0, 0, 0, 0],
      origins: [1, 0, 0, 0, 0, 0, 0, 1],
    },
    mask: { times, width: 1, degree: 5, coefficients: [], stops: [0, 0.25, 0.75] },
  }, { offset: 4, scale: 1, sourceEnd: end, targetEnd: 5 });
  assert.ok(track.type === "root" && track.mask !== undefined);
  const read: ReturnType<typeof prepareReadPreparedVector> =
    prepareReadPreparedVector(track.position);
  const turn: (time: number) => IAutoMovieQuaternion = prepareReadPreparedRotation(track.rotation);
  const mask: (time: number) => number = prepareReadPreparedScalar(track.mask);
  // The rotation vectors vanish, so each exact quaternion origin survives.
  // Dropping the final hold changes the position by one ulp.
  for (const time of [5, 8, 5 - 2 ** -50, 5]) {
    assert.ok(nclose(read(time).x, time < 5 ? time - 4 : end, 0));
    const rotation: IAutoMovieQuaternion = turn(time);
    assert.ok(nclose(rotation.x, time < 5 ? 1 : 0, 0));
    assert.ok(nclose(rotation.w, time < 5 ? 0 : 1, 0));
  }
  for (const time of [5, 8, 4.5, 5])
    assert.ok(nclose(mask(time), time < 5 ? 0.125 : 0.75, 0));
});

test("preserves the trajectory when the fifth power of the scale cannot be represented", (): void => {
  for (const [span, scale] of [
    [2 ** -100, 2 ** 240],
    [2 ** 100, 2 ** -240],
  ] as const) {
    const source: IAutoMovieMotionHumanPreparedCurve = prepareHumanCurve({
      type: "scalar",
      keys: [
        { type: "stop", time: 0, value: 0 },
        { type: "stop", time: span, value: 1 },
      ],
    });
    const moved: IAutoMovieMotionHumanPreparedCurve = retimeHumanCurve(source, 0, scale);
    const read: (time: number) => number = prepareReadPreparedScalar(moved);
    const end: number = span * scale;
    // Powers of two shift only the exponent. All five values are exact.
    for (const [t, expected] of [
      [end, 1], [end / 4, 53 / 512], [end / 2, 0.5], [0, 0], [3 * end / 4, 459 / 512],
    ] as const) {
      const value: number = read(t);
      assert.ok(nclose(value, expected, 0));
      if (expected === 0) assert.ok(Object.is(value, 0));
    }
    assert.ok(moved.coefficients.every(Number.isFinite));
  }
});

test(
  "preserves the curve?s sampled values under an affine time change",
  () => {
    function read(curve: IAutoMovieMotionHumanPreparedCurve, t: number): number {
      let segment: number = 0;
      while (t > curve.times[segment + 1]!) ++segment;
      const u: number = t - curve.times[segment]!;
      const stride: number = curve.degree + 1;
      let value: number = 0;
      for (let p: number = curve.degree; p >= 0; --p)
        value = value * u + curve.coefficients[segment * stride + p]!;
      return value;
    }

    const curve: IAutoMovieMotionHumanPreparedCurve = prepareHumanCurve({
      type: "scalar",
      keys: [
        { type: "stop", time: 0, value: 0 },
        { type: "pass", time: 0.5, value: 0.8 },
        { type: "stop", time: 1, value: 1 },
      ],
    });
    const slow: IAutoMovieMotionHumanPreparedCurve = retimeHumanCurve(
      curve,
      1,
      2,
    );
    assert.deepEqual(slow.times, [1, 2, 3], "times");
    assert.ok(
      [0.1, 0.3, 0.7, 0.9].every((t: number): boolean =>
        nclose(read(slow, 1 + 2 * t), read(curve, t), 1e-12),
      ),
      "reads",
    );
  },
);
