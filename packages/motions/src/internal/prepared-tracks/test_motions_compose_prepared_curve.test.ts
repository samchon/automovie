import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";
import { assert } from "../../../../../test/src/support/unit";

import { prepareHumanCurve } from "./prepareHumanCurve";
import { nclose } from "../../../../../test/src/features/internal/nclose";

export function test_motions_compose_prepared_curve(): void {
  // 1. Scalar stops.
  const stops: IAutoMovieMotionHumanPreparedCurve = prepareHumanCurve({
    type: "scalar",
    keys: [
      { type: "stop", time: 0, value: 0 },
      { type: "stop", time: 1, value: 1 },
      { type: "stop", time: 3, value: 0 },
    ],
  });
  assert.deepEqual(stops.degree, 5, "stops degree");
  assert.deepEqual(stops.width, 1, "stops width");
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

  // 2. A velocity key between stops.
  const hermite: IAutoMovieMotionHumanPreparedCurve = prepareHumanCurve({
    type: "scalar",
    keys: [
      { type: "stop", time: 0, value: 0 },
      { type: "velocity", time: 1, value: 1, velocity: 1 },
      { type: "stop", time: 2, value: 2 },
    ],
  });
  assert.deepEqual(hermite.degree, 3, "hermite degree");
  close("hermite", hermite.coefficients, [0, 0, 2, -1, 1, 1, 1, -1]);

  // 3. A vector's stops.
  const vector: IAutoMovieMotionHumanPreparedCurve = prepareHumanCurve({
    type: "vector",
    keys: [
      { type: "stop", time: 0, value: { x: 0, y: 0, z: 0 } },
      { type: "stop", time: 2, value: { x: 1, y: 2, z: 3 } },
    ],
  });
  assert.deepEqual(vector.width, 3, "vector width");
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

  // 4. A quarter turn.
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
  assert.deepEqual(rotation.width, 4, "rotation width");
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

  // 5. One key.
  const held: IAutoMovieMotionHumanPreparedCurve = prepareHumanCurve({
    type: "scalar",
    keys: [{ type: "stop", time: 0.5, value: 30 }],
  });
  assert.deepEqual([held.times, held.degree], [[0.5], 0], "held");
  close("held", held.coefficients, [30]);

  // 6. The short way round.
  const angle: IAutoMovieMotionHumanPreparedCurve = prepareHumanCurve({
    type: "scalar",
    angle: true,
    keys: [
      { type: "stop", time: 0, value: 170 },
      { type: "stop", time: 1, value: -170 },
    ],
  });
  close("angle", angle.coefficients, [170, 0, 0, 200, -300, 120]);
}

function close(
  title: string,
  actual: readonly number[],
  expected: readonly number[],
): void {
  assert.ok(
    actual.length === expected.length &&
    actual.every((v: number, i: number): boolean => nclose(v, expected[i]!, 1e-9)),
    title,
  );
}
