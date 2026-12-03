import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { prepareHumanCurve } from "../../../../../packages/motions/src/compose/prepared/prepareHumanCurve";
import { nclose } from "../../internal/nclose";

/**
 * `prepareHumanCurve` turns a channel's keys into polynomial coefficients by
 * segment, value and ascending power of the segment's own seconds, taking
 * every tangent from the engine's key curve.
 *
 * Scenarios:
 *
 * 1. Three scalar stops hold minimum-jerk quintics, `Δ(10u³ - 15u⁴ + 6u⁵)` with
 *    `u = t / h`, on segments of 1 and 2 seconds.
 * 2. A stop, a velocity key of rate 1 and a stop hold the cubic Hermites
 *    `2t² - t³` and `1 + t + t² - t³`, at degree 3.
 * 3. A vector's two stops hold each axis's quintic over 2 seconds.
 * 4. A quarter turn about z between two stops holds the rotation vector's
 *    quintic from the identity origin.
 * 5. One key holds its value at degree 0.
 * 6. An angle from 170 to -170 degrees turns the short way, 20 degrees.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Reads the coefficients prepareHumanCurve returns for scalar, vector, rotation, single-key and angular channels.
 * @evidence contracts/development/testing.md#independent-expectations Quintic and Hermite coefficients are expanded by hand from Flash-Hogan's minimum jerk and the cubic Hermite basis.
 */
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
  TestValidator.equals("stops degree", stops.degree, 5);
  TestValidator.equals("stops width", stops.width, 1);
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
  TestValidator.equals("hermite degree", hermite.degree, 3);
  close("hermite", hermite.coefficients, [0, 0, 2, -1, 1, 1, 1, -1]);

  // 3. A vector's stops.
  const vector: IAutoMovieMotionHumanPreparedCurve = prepareHumanCurve({
    type: "vector",
    keys: [
      { type: "stop", time: 0, value: { x: 0, y: 0, z: 0 } },
      { type: "stop", time: 2, value: { x: 1, y: 2, z: 3 } },
    ],
  });
  TestValidator.equals("vector width", vector.width, 3);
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
  TestValidator.equals("rotation width", rotation.width, 4);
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
  TestValidator.equals("held", [held.times, held.degree], [[0.5], 0]);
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
  TestValidator.predicate(
    title,
    actual.length === expected.length &&
      actual.every((v: number, i: number): boolean =>
        nclose(v, expected[i]!, 1e-9),
      ),
  );
}
