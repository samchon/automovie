import type { IAutoMovieMotionHumanAuditMotion } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { prepareHumanAuditBalanceAt } from "./prepareHumanAuditBalanceAt";

describe("prepareHumanAuditBalanceAt", async () => {
  const body = await humanFixtureBody("m-average");
  const posture = motionActionContext(body, {}).entry.posture;
  const resolve = prepareResolveHumanPosture(body);
  const readBones = preparePoseBones(body);
  const standing = readBones(resolve(posture).pose);

  test("gives positive Hof stability margin for a stationary standing pose and lowers margin when COM moves forward", () => {
    const shifted = readBones(
      resolve({
        ...posture,
        root: { x: posture.root.x, y: posture.root.y, z: posture.root.z + 0.3 },
      }).pose,
    );
    const motion: IAutoMovieMotionHumanAuditMotion = {
      end: 1,
      bones: () => () => standing,
      segments: () => [],
    };
    const stillAt = prepareHumanAuditBalanceAt(() => standing, motion, body, body.massModel, []);
    const stillMargin: number = stillAt(standing, 0.5, 0.4, 0.6);
    assert.ok(stillMargin > 0, `stillMargin=${stillMargin}`);

    // Moving rapidly forward shifts the extrapolated COM (XCoM) outside/closer to the front toe edge.
    const movingAt = prepareHumanAuditBalanceAt(
      (t: number) => (t <= 0.5 ? standing : shifted),
      motion,
      body,
      body.massModel,
      [],
    );
    const movingMargin: number = movingAt(standing, 0.5, 0.5, 0.6);
    assert.ok(movingMargin < stillMargin, `moving=${movingMargin} still=${stillMargin}`);
  });
});
