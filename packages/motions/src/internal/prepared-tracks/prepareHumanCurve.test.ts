import { nclose, qclose } from "@automovie/config";
import { AutoMovieCoreQuaternion } from "@automovie/core";
import type { IAutoMovieMotionHumanPreparedCurve, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareMachineSlider } from "../workout-planning/machine/prepareMachineSlider";
import { prepareReadPreparedRotation } from "../prepared-track-sampling/prepareReadPreparedRotation";
import { prepareReadPreparedScalar } from "../prepared-track-sampling/prepareReadPreparedScalar";
import { prepareReadPreparedVector } from "../prepared-track-sampling/prepareReadPreparedVector";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import type { IHumanKeyReader } from "./IHumanKeyReader";
import type { IHumanKeyTrack } from "./IHumanKeyTrack";
import { prepareHumanCurve } from "./prepareHumanCurve";
import { prepareHumanKeyReader } from "./prepareHumanKeyReader";

test("reads each admitted key once and preserves the velocity change at impact", () => {
  const channel: IHumanKeyTrack = {
    type: "scalar",
    keys: [
      { type: "stop", time: 0, value: 0 },
      { type: "stop", time: 1, value: 2 },
      { type: "velocity", time: 2, value: 3, velocity: 2, after: -1 },
      { type: "stop", time: 4, value: 2 },
    ],
  };
  const reader: IHumanKeyReader = requireMotionValue(prepareHumanKeyReader(channel));
  const values: number[] = [];
  const rates: [number, boolean][] = [];
  const curve: IAutoMovieMotionHumanPreparedCurve = prepareHumanCurve(channel, false, {
    at: (t: number): readonly number[] => {
      values.push(t);
      return reader.at(t);
    },
    rate: (t: number, incoming: boolean): readonly number[] => {
      rates.push([t, incoming]);
      return reader.rate!(t, incoming);
    },
  });
  const read: (t: number) => number = prepareReadPreparedScalar(curve);
  // The middle piece is 2 + (t - 1)², the last is 2 + ((4 - t) / 2)².
  for (const [t, expected] of [
    [4, 2], [2, 3], [1.5, 2.25], [0.5, 1], [3, 2.25], [0, 0], [3.5, 2.0625],
  ] as const)
    assert.ok(nclose(read(t), expected, 1e-12));
  assert.deepEqual(values, [0, 1, 2, 4]);
  assert.deepEqual(rates, [[1, false], [2, true], [2, false], [4, true]]);
});

test("encodes short vector segments without rounding intermediate sample times", () => {
  // At 2^30 seconds this interval contains only four binary64 steps.
  const start: number = 1073741824;
  const span: number = 1 / 1048576;
  const curve: IAutoMovieMotionHumanPreparedCurve = prepareHumanCurve({
    type: "vector",
    keys: [
      { type: "stop", time: start, value: { x: 1, y: 0, z: 4 } },
      { type: "stop", time: start + span, value: { x: 5, y: -2, z: 4 } },
    ],
  });
  const read: (t: number) => IAutoMovieVector3 = prepareReadPreparedVector(curve);
  const quarter: IAutoMovieVector3 = read(start + span / 4);
  assert.ok(nclose(quarter.x, 1 + 4 * 53 / 512, 1e-12));
  assert.ok(nclose(quarter.y, -2 * 53 / 512, 1e-12));
  assert.ok(nclose(quarter.z, 4, 1e-12));
  assert.ok(nclose(read(start + span).x, 5, 1e-12));
});

test("keeps tangent refusals and samples arbitrary callbacks independently of the keyed values", () => {
  const rejected: ReturnType<typeof prepareHumanKeyReader> = prepareHumanKeyReader({
    type: "scalar",
    keys: [
      { type: "stop", time: 0, value: 0 },
      { type: "velocity", time: 1, value: 1, velocity: -1 },
    ],
  });
  assert.ok(!rejected.success);
  assert.equal(rejected.errors[0]?.kind, "parameter");
  let calls: number = 0;
  const read: (t: number) => number = prepareReadPreparedScalar(prepareHumanCurve({
    type: "scalar",
    keys: [{ type: "pass", time: 0, value: 0 }, { type: "pass", time: 1, value: 1 }],
  }, false, {
    at: (t: number): readonly number[] => {
      ++calls;
      return [t * t];
    },
  }));
  assert.ok(nclose(read(0.5), 0.25, 1e-12));
  assert.ok(nclose(read(0.25), 0.0625, 1e-12));
  assert.equal(calls, 4);
});

test("the same short rotation survives quaternion sign changes and reverse reads", () => {
  for (const sign of [1, -1]) {
    const read: ReturnType<typeof prepareReadPreparedRotation> = prepareReadPreparedRotation(
      prepareHumanCurve({
        type: "rotation",
        keys: [
          { type: "stop", time: 0, value: AutoMovieCoreQuaternion.identity() },
          {
            type: "stop", time: 1,
            value: { x: 0, y: sign * Math.SQRT1_2, z: 0, w: sign * Math.SQRT1_2 },
          },
        ],
      }),
    );
    for (const [t, angle] of [[1, Math.PI / 4], [0.5, Math.PI / 8], [0, 0], [0.5, Math.PI / 8]] as const)
      assert.ok(qclose(read(t), { x: 0, y: Math.sin(angle), z: 0, w: Math.cos(angle) }, 1e-12));
  }
});

test("a returning slider remains inside both mechanical stops through the last instant", (): void => {
  const curve: IAutoMovieMotionHumanPreparedCurve = prepareMachineSlider([
    { time: 0, type: "stop", value: 0.3 },
    { time: 0.8, type: "stop", value: 0 },
  ]);
  const read: (t: number) => number = prepareReadPreparedScalar(curve);
  for (const t of [0.8, 0, 0.8 - Number.EPSILON, 0.4, 0.8, 0.2]) {
    const travel: number = read(t);
    assert.ok(travel >= 0 && travel <= 0.3, `travel ${travel} at ${t} s`);
  }
  assert.ok(nclose(read(0.4), 0.15, 1e-12));
});

test(
  "prepares scalar, vector and rotation segments with independently known coefficients",
  () => {
    function close(
      title: string,
      actual: readonly number[],
      expected: readonly number[],
    ): void {
      assert.ok(
        actual.length === expected.length &&
        actual.every((v: number, i: number): boolean =>
          nclose(v, expected[i]!, 1e-9),
        ),
        title,
      );
    }

    const stops: IAutoMovieMotionHumanPreparedCurve = prepareHumanCurve({
      type: "scalar",
      keys: [
        { type: "stop", time: 0, value: 0 },
        { type: "stop", time: 1, value: 1 },
        { type: "stop", time: 3, value: 0 },
      ],
    });
    assert.equal(stops.degree, 5, "stops degree");
    assert.equal(stops.width, 1, "stops width");
    close("stops", stops.coefficients, [
      0,
      0,
      0,
      10,
      -15,
      6,
      1,
      0,
      0,
      -10 / 8,
      15 / 16,
      -6 / 32,
    ]);

    const hermite: IAutoMovieMotionHumanPreparedCurve = prepareHumanCurve({
      type: "scalar",
      keys: [
        { type: "stop", time: 0, value: 0 },
        { type: "velocity", time: 1, value: 1, velocity: 1 },
        { type: "stop", time: 2, value: 2 },
      ],
    });
    assert.equal(hermite.degree, 3, "hermite degree");
    close("hermite", hermite.coefficients, [0, 0, 2, -1, 1, 1, 1, -1]);

    const vector: IAutoMovieMotionHumanPreparedCurve = prepareHumanCurve({
      type: "vector",
      keys: [
        { type: "stop", time: 0, value: { x: 0, y: 0, z: 0 } },
        { type: "stop", time: 2, value: { x: 1, y: 2, z: 3 } },
      ],
    });
    assert.equal(vector.width, 3, "vector width");
    close(
      "vector",
      vector.coefficients,
      [1, 2, 3].flatMap((d: number): number[] => [
        0,
        0,
        0,
        (10 * d) / 8,
        (-15 * d) / 16,
        (6 * d) / 32,
      ]),
    );

    const turn: number = Math.PI / 2;
    const rotation: IAutoMovieMotionHumanPreparedCurve = prepareHumanCurve({
      type: "rotation",
      keys: [
        { type: "stop", time: 0, value: AutoMovieCoreQuaternion.identity() },
        {
          type: "stop",
          time: 1,
          value: AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(
            90,
          ),
        },
      ],
    });
    assert.equal(rotation.width, 4, "rotation width");
    close("rotation origin", rotation.origins ?? [], [0, 0, 0, 1]);
    close("rotation", rotation.coefficients, [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      10 * turn,
      -15 * turn,
      6 * turn,
    ]);

    const held: IAutoMovieMotionHumanPreparedCurve = prepareHumanCurve({
      type: "scalar",
      keys: [{ type: "stop", time: 0.5, value: 30 }],
    });
    assert.deepEqual([held.times, held.degree], [[0.5], 0], "held");
    close("held", held.coefficients, [30]);

    const angle: IAutoMovieMotionHumanPreparedCurve = prepareHumanCurve({
      type: "scalar",
      angle: true,
      keys: [
        { type: "stop", time: 0, value: 170 },
        { type: "stop", time: 1, value: -170 },
      ],
    });
    close("angle", angle.coefficients, [170, 0, 0, 200, -300, 120]);
  },
);
