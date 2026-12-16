import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreMath,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareHumanBalanceSupport } from "../../balance-reading/prepareHumanBalanceSupport";
import { THIGH } from "../../bend-lowering/THIGH";
import { TRUNK } from "../../bend-lowering/TRUNK";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";
import { preparePose } from "../../collider-audit/auto-movie-motion-human-audit-tangle/preparePose";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import type { IStance } from "./IStance";
import { STAGGER } from "./STAGGER";
import { staggered } from "./staggered";

/**
 * A standing body lowered toward a wrist's place beside its right foot over
 * the stance's free freedoms, and the count of what the keys broke where none
 * reaches.
 */
describe("pick-up-posture staggered", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
  const arm: number = body.measure.upperArm + body.measure.forearm;
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const posed: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
  const pairsOf: ReturnType<typeof preparePose> = preparePose(body);
  const supportOf: ReturnType<typeof prepareHumanBalanceSupport> =
    prepareHumanBalanceSupport(body);
  const hullOf: ReturnType<typeof AutoMovieCoreMath.prepareConvexHull2D> =
    AutoMovieCoreMath.prepareConvexHull2D();

  /**
   * 1. Every offered key brings the right shoulder within the arm of the
   *    wrist's place.
   * 2. Its trunk stays out of the thighs within the tangle audit's skin.
   * 3. Both feet are shown on their goals and the centre of mass lies over
   *    the base of support.
   * 4. The stance starts at the entry and ends at its key, and a step it
   *    declares is the right foot's.
   */
  test("offers only keys that reach, keep the trunk out of the thighs, and stand balanced on both feet", () => {
    const aim: IAutoMovieVector3 = { x: -0.2, y: 0.1, z: 0.35 };
    const offers: ReturnType<typeof staggered> = staggered(context, "right", aim, arm);
    const stances: IStance[] = [];
    for (let offer = offers.next(); offer.done !== true; offer = offers.next())
      stances.push(offer.value);
    assert.ok(stances.length > 0, "a staggered key reaches the place");
    assert.ok(stances.length <= STAGGER.probes, "at most the fixed probe count");
    for (const stance of stances) {
      const key: IAutoMovieMotionHumanPosture = stance.posture;
      const bones: IAutoMovieResolvedBones = posed(resolve(key).pose);
      const shoulder: IAutoMovieVector3 =
        bones[AutoMovieCoreBoneIndex.rightUpperArm]!.worldPosition;
      assert.ok(AutoMovieCoreVector3.distance(shoulder, aim) <= arm + 1e-6, "the shoulder comes within the arm");
      let fold: number = 0;
      for (const pair of pairsOf(bones))
        if (
          (TRUNK[pair.a] === true && THIGH[pair.b] === true) ||
          (TRUNK[pair.b] === true && THIGH[pair.a] === true)
        )
          fold = Math.max(fold, pair.depth);
      assert.ok(fold <= AutoMovieCoreFilmTolerance.SELF, `the trunk folds ${fold} m into the thighs`);
      for (const [foot, leg] of [
        [AutoMovieCoreBoneIndex.leftFoot, key.limbs.leftLeg],
        [AutoMovieCoreBoneIndex.rightFoot, key.limbs.rightLeg],
      ] as const)
        assert.ok(
          AutoMovieCoreVector3.distance(bones[foot]!.worldPosition, leg!.point) <=
            AutoMovieCoreFilmTolerance.REFINEMENT,
          "the foot is shown on its goal",
        );
      const support: IAutoMovieMotionHumanBalance.ISupport = supportOf(key);
      assert.ok(
        AutoMovieCoreMath.preparePointInHull(hullOf(support.points))(support.centre),
        "the centre of mass lies over the feet",
      );
      assert.deepEqual(stance.at(0), context.entry.posture, "the stance starts at the entry");
      assert.deepEqual(stance.at(1), key, "the stance ends at its key");
      if (stance.step !== undefined)
        assert.equal(stance.step.side, "right", "the reaching side's foot is set back");
    }
  });

  /**
   * A place beyond every key's reach yields nothing and refuses with the
   * count of the keys tried, every one of them out of reach.
   */
  test("refuses with the count of keys tried where none reaches", () => {
    const offers: ReturnType<typeof staggered> = staggered(
      context,
      "right",
      { x: 0, y: 0.1, z: 3 },
      arm,
    );
    const offer: IteratorResult<IStance, IAutoMovieResult.IFailure<null, IAutoMovieMotionError>> =
      offers.next();
    assert.ok(offer.done === true, "no key is offered");
    const keys: number = STAGGER.steps.length * 3 * STAGGER.depths.length * STAGGER.laterals.length;
    const error: IAutoMovieMotionError = offer.value.errors[0]!;
    assert.equal(error.kind, "reach");
    assert.match(error.reason, new RegExp(`of ${keys} staggered lowerings`));
    assert.match(error.reason, new RegExp(`${keys} leave it beyond`));
    assert.match(error.reason, /0 were searched for a grasp/);
  });
});
