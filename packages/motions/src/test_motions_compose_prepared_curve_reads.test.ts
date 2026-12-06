import {
  AutoMovieEngineMotionKeyCurve,
  AutoMovieEngineQuaternion,
  type IAutoMovieEngineRefusal,
} from "@automovie/engine";
import type { IAutoMovieMotionPreparationSuccess } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../tooling/test-runner/src/support/numeric/nclose";
import { qclose } from "../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Reads curve values and the velocity refusal through the engine's prepared API.
 *
 * Scenarios:
 *
 * 1. Scalar stop segments of one and two seconds have the same normalized share.
 * 2. A declared middle velocity gives the two different Hermite midpoint values.
 * 3. Vector and rotation stop segments use the same minimum-jerk share.
 * 4. A single key holds its value outside the keyed instant.
 * 5. A wrapped angle takes the short, positive turn.
 * 6. A tangent in the opposite direction returns a typed velocity refusal.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names each value channel and the typed refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares and samples scalar, vector and rotation key curves through the exported engine operations.
 * @evidence contracts/development/testing.md#independent-expectations Uses the minimum-jerk share at one quarter, the two cubic Hermite bases at one half, and the independently specified monotone rate bounds.
 */
export function test_motions_compose_prepared_curve_reads(): void {
  const quarterShare: number = 53 / 512;
  const rounding: number = 1e-9;
  const stops: AutoMovieEngineMotionKeyCurve.IPrepared = admitted(
    AutoMovieEngineMotionKeyCurve.prepare([
      { type: "stop", time: 0, value: 0 },
      { type: "stop", time: 1, value: 1 },
      { type: "stop", time: 3, value: 0 },
    ]),
  );
  TestValidator.predicate(
    "first stop segment",
    nclose(stops.at(0.25), quarterShare, rounding),
  );
  TestValidator.predicate(
    "second stop segment",
    nclose(stops.at(1.5), 1 - quarterShare, rounding),
  );

  const moving: AutoMovieEngineMotionKeyCurve.IPrepared = admitted(
    AutoMovieEngineMotionKeyCurve.prepare([
      { type: "stop", time: 0, value: 0 },
      { type: "velocity", time: 1, value: 1, velocity: 1 },
      { type: "stop", time: 2, value: 2 },
    ]),
  );
  TestValidator.predicate(
    "incoming Hermite",
    nclose(moving.at(0.5), 3 / 8, rounding),
  );
  TestValidator.predicate(
    "outgoing Hermite",
    nclose(moving.at(1.5), 13 / 8, rounding),
  );

  const vector: AutoMovieEngineMotionKeyCurve.IPreparedVector = admitted(
    AutoMovieEngineMotionKeyCurve.prepareVector([
      { type: "stop", time: 0, value: { x: 0, y: 0, z: 0 } },
      { type: "stop", time: 2, value: { x: 1, y: 2, z: 3 } },
    ]),
  );
  TestValidator.predicate(
    "vector axes",
    vclose(
      vector.at(0.5),
      { x: quarterShare, y: 2 * quarterShare, z: 3 * quarterShare },
      rounding,
    ),
  );

  const rotation: AutoMovieEngineMotionKeyCurve.IPreparedRotation = admitted(
    AutoMovieEngineMotionKeyCurve.prepareRotation([
      { type: "stop", time: 0, value: AutoMovieEngineQuaternion.identity() },
      {
        type: "stop",
        time: 1,
        value: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
      },
    ]),
  );
  const halfAngle: number = (Math.PI / 4) * quarterShare;
  TestValidator.predicate(
    "rotation share",
    qclose(
      rotation.at(0.25),
      { x: 0, y: 0, z: Math.sin(halfAngle), w: Math.cos(halfAngle) },
      rounding,
    ),
  );

  const held: AutoMovieEngineMotionKeyCurve.IPrepared = admitted(
    AutoMovieEngineMotionKeyCurve.prepare([
      { type: "stop", time: 0.5, value: 30 },
    ]),
  );
  TestValidator.predicate(
    "constant value",
    nclose(held.at(0), 30, rounding) && nclose(held.at(1), 30, rounding),
  );

  const angle: AutoMovieEngineMotionKeyCurve.IPrepared = admitted(
    AutoMovieEngineMotionKeyCurve.prepare(
      [
        { type: "stop", time: 0, value: 170 },
        { type: "stop", time: 1, value: -170 },
      ],
      { angle: true },
    ),
  );
  TestValidator.predicate(
    "wrapped angle",
    nclose(angle.at(0.25), 170 + 20 * quarterShare, rounding),
  );

  const refusal = AutoMovieEngineMotionKeyCurve.prepare([
    { type: "stop", time: 0, value: 0 },
    { type: "velocity", time: 1, value: 1, velocity: -1 },
    { type: "stop", time: 2, value: 2 },
  ]);
  TestValidator.predicate(
    "a reversing key velocity is refused with the monotone rates",
    !refusal.success &&
      refusal.type === "velocity" &&
      refusal.axis === "keys[1].velocity" &&
      refusal.feasible?.minimum === 0 &&
      refusal.feasible.maximum === 3,
  );
}

function admitted<T>(
  result: IAutoMovieMotionPreparationSuccess<T> | IAutoMovieEngineRefusal,
): T {
  if (!result.success) throw new Error(result.fix);
  return result.value;
}
