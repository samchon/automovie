import { AutoMovieCoreBoneIndex, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import type { IStance } from "../pick-up-posture/IStance";
import { staggered } from "../pick-up-posture/staggered";
import type { IRaise } from "./IRaise";
import { raise } from "./raise";

/**
 * The body that carries a pick up's lift from a stance whose arm took the grip
 * at its full length.
 */
describe("pick-up-lift raise", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
  const arm: number = body.measure.upperArm + body.measure.forearm;
  const lift: number = 0.1;
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const posed: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
  function shoulder(posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 {
    return posed(resolve(posture).pose)[AutoMovieCoreBoneIndex.rightUpperArm]!
      .worldPosition;
  }

  /**
   * Straightening a lowered stance carries the shoulder back as well as up.
   * From each staggered stance toward a place beside the right foot, the grip
   * lies at the arm's full length toward that place, so a straightening that
   * only raises the shoulder by the lift leaves the lifted wrist beyond the
   * arm. Wherever the raise straightens the stance, the lifted place stays
   * within the arm from the straightened body.
   */
  test("straightens a stance only as far as the lifted wrist stays within the arm", () => {
    const aim: IAutoMovieVector3 = { x: -0.2, y: 0.1, z: 0.35 };
    const offers: ReturnType<typeof staggered> = staggered(context, "right", aim, arm);
    const stances: IStance[] = [];
    for (let offer = offers.next(); offer.done !== true; offer = offers.next())
      stances.push(offer.value);
    assert.ok(stances.length > 0, "a staggered stance reaches the place");
    for (const stance of stances) {
      const from: IAutoMovieVector3 = shoulder(stance.posture);
      const grip: IAutoMovieVector3 = AutoMovieCoreVector3.add(
        from,
        AutoMovieCoreVector3.scale(
          AutoMovieCoreVector3.normalize(AutoMovieCoreVector3.subtract(aim, from)),
          arm,
        ),
      );
      const lifted: IAutoMovieVector3 = { ...grip, y: grip.y + lift };
      const raised: IRaise | null = raise(context, "right", lifted, lift, stance, stance.posture);
      if (raised === null || raised.trunk !== null) continue;
      const far: number = AutoMovieCoreVector3.distance(
        shoulder(stance.at(raised.share)),
        lifted,
      );
      assert.ok(
        far <= arm + 1e-6,
        `the lifted wrist lies ${((far - arm) * 1000).toFixed(1)} mm beyond the arm at share ${raised.share}`,
      );
    }
  });
});
