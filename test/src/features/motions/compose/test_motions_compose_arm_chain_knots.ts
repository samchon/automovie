import { AutoMovieEngineBoneIndex, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import {
  prepareHumanArmChainContinued,
} from "../../../../../packages/motions/src/compose/internal/prepareHumanArmChainContinued";
import { preparePoseBones } from "../../../../../packages/motions/src/posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../../../../packages/motions/src/posture/internal/prepareResolveHumanPosture";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";

/**
 * A knot makes an arm trajectory meet a sharp goal exactly between two frames.
 *
 * Scenarios:
 *
 * 1. A wrist goal dips 40 mm in a 40 ms V whose bottom, at 0.05 s, lies between
 *    the frames at 1/30 and 2/30 s. Without a knot the blended trajectory stays
 *    short of the bottom by millimetres.
 * 2. With the bottom as a knot the wrist reaches it, and the frames before the
 *    knot read the same as without it.
 */
export async function test_motions_compose_arm_chain_knots(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const base: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: body.measure.hipHeight, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: {},
    limbs: {},
  };
  const resolve = prepareResolveHumanPosture(body);
  const bones = preparePoseBones(body, ["rightHand"]);
  function wrist(posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 {
    return bones(resolve(posture).pose)[AutoMovieEngineBoneIndex.rightHand]!
      .worldPosition;
  }
  const hanging: IAutoMovieVector3 = wrist(base);
  const bottom: number = 0.05;
  function goal(t: number): IAutoMovieVector3 {
    const dip: number = 0.04 * Math.max(0, 1 - Math.abs(t - bottom) / 0.02);
    return AutoMovieEngineVector3.add(hanging, {
      x: 0,
      y: 0.25 - dip,
      z: 0.25,
    });
  }
  function posture(t: number): IAutoMovieMotionHumanPosture {
    return {
      ...base,
      limbs: {
        rightArm: {
          point: goal(t),
          bend: AutoMovieEngineVector3.add(goal(t), { x: -0.2, y: -0.2, z: 0 }),
        },
      },
    };
  }
  const plain: ReturnType<typeof prepareHumanArmChainContinued> =
    prepareHumanArmChainContinued(body, 0.2, posture, ["right"]);
  const knotted: ReturnType<typeof prepareHumanArmChainContinued> =
    prepareHumanArmChainContinued(
      body,
      0.2,
      posture,
      ["right"],
      undefined,
      [bottom],
    );
  function miss(
    trajectory: ReturnType<typeof prepareHumanArmChainContinued>,
    t: number,
  ): number {
    return AutoMovieEngineVector3.distance(wrist(trajectory(t)), goal(t));
  }
  TestValidator.predicate(
    "the blended trajectory misses the V's bottom by millimetres",
    miss(plain, bottom) > 0.005,
  );
  TestValidator.predicate(
    "the knot meets the bottom and keeps the frames",
    miss(knotted, bottom) < 1e-4 &&
      [0, 1 / 30].every(
        (t: number): boolean =>
          AutoMovieEngineVector3.distance(wrist(knotted(t)), wrist(plain(t))) <
          1e-6,
      ),
  );
}
