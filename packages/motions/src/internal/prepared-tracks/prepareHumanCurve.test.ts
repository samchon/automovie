import { nclose } from "@automovie/config";
import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareMachineSlider } from "../workout-planning/machine/prepareMachineSlider";
import { prepareReadPreparedScalar } from "../prepared-track-sampling/prepareReadPreparedScalar";
import { prepareHumanCurve } from "./prepareHumanCurve";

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
        { type: "stop", time: 0, value: AutoMovieEngineQuaternion.identity() },
        {
          type: "stop",
          time: 1,
          value: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(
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
