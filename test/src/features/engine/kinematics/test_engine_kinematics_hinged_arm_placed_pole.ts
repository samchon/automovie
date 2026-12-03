import {
  AutoMovieEngineHingedArmSwivel,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieHingedChainGeometry,
  IAutoMovieQuaternion,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

/**
 * A cold placed fit answers at its pole where the pole is legal, whatever the
 * score prefers elsewhere on the circle: the place a completed elbow search
 * chose is searched once, by that search (`placed`).
 *
 * Scenarios, two one-metre segments reaching a point 1.58 m away, every swivel
 * legal, the score preferring the mid joint as far toward +X as it goes:
 *
 * 1. With a placed pole at each of several swivels, the cold fit answers at
 *    that swivel on its branch.
 * 2. The same request unplaced walks from the pole to the score's preference,
 *    so the placed answer is not the score's own choice.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the cold placed pole and the score that prefers another swivel.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public articulation entry with and without `placed` and reads the answered swivel.
 * @evidence contracts/development/testing.md#independent-expectations Every swivel is legal, so the documented placed contract answers the pole itself.
 */
export function test_engine_kinematics_hinged_arm_placed_pole(): void {
  const identity: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  const chain: IAutoMovieHingedChainGeometry = {
    upper: { worldPosition: { x: 0, y: 0, z: 0 }, worldRotation: identity },
    midOffset: { x: 0, y: -1, z: 0 },
    midRest: identity,
    endOffset: { x: 0, y: -1, z: 0 },
    hinge: { x: 1, y: 0, z: 0 },
    target: { x: 0, y: -1.5, z: -0.5 },
  };
  // The mid joint's distance from +X: least where it lies farthest toward +X.
  function score(upper: IAutoMovieQuaternion): {
    overshoot: number;
    deviation: number;
  } {
    return {
      overshoot: 0,
      deviation: -AutoMovieEngineQuaternion.rotateVector(upper, chain.midOffset)
        .x,
    };
  }
  function turn(a: number, b: number): number {
    return Math.abs(a - b - 360 * Math.round((a - b) / 360));
  }
  const prepared = AutoMovieEngineHingedArmSwivel.prepare(chain)(chain.upper).target(
    chain.target,
  );
  const placed = AutoMovieEngineKinematics.prepareHingedArmArticulation({
    placed: true,
  });
  const free = AutoMovieEngineKinematics.prepareHingedArmArticulation({})({
    prepared,
    score,
  });
  TestValidator.predicate(
    "the placed pole is answered where it lies",
    POLES.every((swivel: number): boolean => {
      const solved = placed({
        prepared,
        pole: (): number => swivel,
        score,
      });
      return solved !== null && turn(solved.swivel, swivel) <= 1e-9;
    }),
  );
  TestValidator.predicate(
    "the score alone chooses elsewhere",
    free !== null &&
      POLES.some((swivel: number): boolean => turn(free.swivel, swivel) > 1),
  );
}

/** Placed poles, degrees of swivel. */
const POLES: readonly number[] = [-120, -30, 0, 45, 150];
