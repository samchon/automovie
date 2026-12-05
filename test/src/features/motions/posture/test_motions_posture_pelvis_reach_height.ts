import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { PELVIS_REACH_STRAIGHT } from "../../../../../packages/motions/src/internal/foot-support/PELVIS_REACH_STRAIGHT";
import { humanFrameTurn } from "../../../../../packages/motions/src/internal/reference-frames/humanFrameTurn";
import { prepareHipJoints } from "../../../../../packages/motions/src/internal/rider-placement/equestrian/prepareHipJoints";
import { preparePelvisReachHeight } from "../../../../../packages/motions/src/internal/foot-support/preparePelvisReachHeight";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { nclose } from "../../internal/nclose";

/**
 * `pelvisReachHeight` is the highest the hips may ride over some ankles: the
 * asked height, lowered by exactly the excess that keeps each ankle within a
 * near-straight leg, `STRAIGHT (thigh + shank)`, of its hip joint, by
 * Pythagoras on the hip's horizontal offset from the ankle; an ankle out of
 * that reach horizontally lowers nothing.
 *
 * The body is built whole (`humanFixtureBody`) for its hips and legs.
 *
 * Scenarios, the hips asked at 0.95 m over the origin facing +Z:
 *
 * 1. With no ankle the height is the one asked.
 * 2. With the left ankle on the floor under its hip, past the leg's reach: the hip
 *    joint comes down to exactly the reach above it.
 * 3. With it 0.3 m ahead of its hip: the hip lies at √(reach² − 0.3²) above it.
 * 4. With it farther ahead than the reach: the height is the one asked.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines root-height correction only for geometrically reachable ankles under near-straight leg length.
 * @evidence contracts/development/testing.md#behavioral-verification Reads a posed rig with no ankle, a vertical ankle, a 0.3 m forward ankle and a horizontally unreachable one.
 * @evidence contracts/development/testing.md#independent-expectations Pythagoras gives vertical reach √(reach² − 0.3²), while directly below uses the full specified reach and an out-of-range horizontal offset leaves height unchanged.
 */
export async function test_motions_posture_pelvis_reach_height(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const hipJoints = prepareHipJoints(body);
  const reachHeight = preparePelvisReachHeight(body);
  const hips: IAutoMovieVector3 = { x: 0, y: 0.95, z: 0 };
  const reach: number =
    PELVIS_REACH_STRAIGHT * (body.measure.thigh + body.measure.shank);
  function hip(height: number): Record<AutoMovieHumanSide, IAutoMovieVector3> {
    return hipJoints(
      AutoMovieEngineVector3.subtract(
        { ...hips, y: height },
        AutoMovieEngineQuaternion.rotateVector(
          humanFrameTurn(0),
          body.rest[AutoMovieEngineBoneIndex.hips]!,
        ),
      ),
      humanFrameTurn(0),
    );
  }
  const under: IAutoMovieVector3 = { ...hip(0.95).left, y: 0 };

  // 1. No ankle.
  TestValidator.predicate(
    "no ankle, the asked height",
    reachHeight(hips, 0, {}) === 0.95,
  );

  // 2. Straight under.
  const down: number = reachHeight(hips, 0, { left: under });
  TestValidator.predicate(
    "the hip at the leg's reach above the ankle",
    nclose(hip(down).left.y, reach, ROUNDING),
  );

  // 3. Ahead.
  const ahead: IAutoMovieVector3 = { ...under, z: under.z + 0.3 };
  TestValidator.predicate(
    "the hip by Pythagoras above an ankle ahead",
    nclose(
      hip(reachHeight(hips, 0, { left: ahead })).left.y,
      Math.sqrt(reach * reach - 0.09),
      ROUNDING,
    ),
  );

  // 4. Out of reach.
  TestValidator.predicate(
    "an ankle out of reach lowers nothing",
    reachHeight(hips, 0, {
      left: { ...under, z: under.z + reach + 0.1 },
    }) === 0.95,
  );
}

/** Rounding of a short forward-kinematics chain and one square root, metres. */
const ROUNDING: number = 1e-9;
