import {
  AutoMovieEngineHingedArmSwivel,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHingedChainGeometry,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";
import assert from "node:assert/strict";

import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * A rotated hinge returns its own reach result when the certified sweep skips
 * every swivel.
 *
 * Scenarios:
 *
 * 1. Two one-metre links with a 90 degree hinge reach one metre down and one
 *    metre forward in the root frame. A quarter-turn of the root rotates that
 *    same point to world space. Although every swivel overshoots, the fallback
 *    returns the least violating candidate and its placed effector.
 * 2. A target at the root leaves no aim direction and returns null.
 */
export function test_engine_kinematics_hinged_arm_facing_singularity(): void {
  const offset: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };
  const root: IAutoMovieVector3 = { x: 2, y: 1, z: 3 };
  const half: number = Math.SQRT1_2;
  const target: IAutoMovieVector3 = { x: 1, y: 0, z: 3 };
  const chain: IAutoMovieHingedChainGeometry = {
    upper: {
      worldPosition: root,
      worldRotation: { x: 0, y: half, z: 0, w: half },
    },
    midOffset: offset,
    midRest: { x: 0, y: 0, z: 0, w: 1 },
    endOffset: offset,
    hinge: { x: 1, y: 0, z: 0 },
    target,
    range: { min: 0, max: Math.PI },
  };
  const prepare = AutoMovieEngineHingedArmSwivel.prepare(chain)(chain.upper);
  const solve = AutoMovieEngineKinematics.prepareHingedArmArticulation({});

  for (const bounded of [false, true]) {
    const result = solve({
      prepared: prepare.target(target, chain.range),
      excluded: () => () => true,
      score: () => ({ overshoot: 2, deviation: 0 }),
      ...(bounded ? { bound: () => () => 0 } : {}),
    });
    assert.ok(
      result,
      "an excluded arc still has a least violating articulation",
    );
    TestValidator.predicate(
      "the violation is independent of the chain's geometric reach",
      result.overshoot === 2 && nclose(result.shortfall, 0, 1e-12),
    );
    const upper: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      chain.upper.worldRotation,
      result.upper,
    );
    const lower: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      upper,
      result.lower,
    );
    const middle: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      root,
      AutoMovieEngineQuaternion.rotateVector(upper, offset),
    );
    TestValidator.predicate(
      "the negative Z reach rotates to negative X with the root",
      vclose(
        AutoMovieEngineVector3.add(
          middle,
          AutoMovieEngineQuaternion.rotateVector(lower, offset),
        ),
        target,
        1e-12,
      ),
    );
  }

  TestValidator.equals(
    "a coincident goal has no directed hinge solution",
    solve({
      prepared: prepare.target(root, chain.range),
      score: () => ({ overshoot: 0, deviation: 0 }),
    }),
    null,
  );
}
