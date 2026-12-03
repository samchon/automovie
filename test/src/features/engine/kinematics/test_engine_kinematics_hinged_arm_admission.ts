import {
  AutoMovieEngineHingedArmSwivel,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type {
  IAutoMovieHingedArmSwivel,
  IAutoMovieHingedChainGeometry,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

/**
 * A hinge reports its geometric shortfall, and a placed pole continues from a
 * positive tolerance.
 *
 * Scenarios:
 *
 * 1. Two one-metre segments aimed five metres down reach two metres and report a
 *    shortfall of three metres in either entry.
 * 2. A legal placed pole accepts a positive tolerance.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the hinge shortfall and placed-pole continuation cases.
 * @evidence contracts/development/testing.md#behavioral-verification Exercises the public branch and articulation entries directly, with and without a prepared target.
 * @evidence contracts/development/testing.md#independent-expectations The sum of two segment lengths gives the far target's shortfall.
 */
export function test_engine_kinematics_hinged_arm_admission(): void {
  const identity = { x: 0, y: 0, z: 0, w: 1 };
  const chain: IAutoMovieHingedChainGeometry = {
    upper: { worldPosition: { x: 0, y: 0, z: 0 }, worldRotation: identity },
    midOffset: { x: 0, y: -1, z: 0 },
    midRest: identity,
    endOffset: { x: 0, y: -1, z: 0 },
    hinge: { x: 1, y: 0, z: 0 },
    target: { x: 0, y: -5, z: 0 },
    range: { min: -Math.PI / 2, max: 0 },
  };
  const atTarget = AutoMovieEngineHingedArmSwivel.prepare(chain)(chain.upper);
  const prepared: IAutoMovieHingedArmSwivel.IPreparedTarget = atTarget.target(
    chain.target,
    chain.range,
  );
  const branches = prepared.branches();
  TestValidator.predicate(
    "the geometric branches report the distance beyond the chain's reach",
    branches !== null &&
      branches.length > 0 &&
      branches.every(({ shortfall }) => Math.abs(shortfall - 3) <= 2 * Number.EPSILON),
  );
  const solve = AutoMovieEngineKinematics.prepareHingedArmArticulation({});
  const solved = solve({
    prepared,
    score: () => ({ overshoot: 0, deviation: 0 }),
  });
  TestValidator.predicate(
    "the articulation retains the geometric shortfall",
    solved !== null && Math.abs(solved.shortfall - 3) <= 2 * Number.EPSILON,
  );

  function pole(): number {
    return 0;
  }
  TestValidator.predicate(
    "a reachable placed pole has a valid continuation",
    AutoMovieEngineKinematics.prepareHingedArmArticulation({ placed: true })({
      prepared: atTarget.target({ x: 0, y: -1, z: -1 }, chain.range),
      near: { branch: 1, swivel: 0, tolerance: 0.01 },
      pole,
      score: () => ({ overshoot: 0, deviation: 0 }),
    })?.shortfall === 0,
  );
}
