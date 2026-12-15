import { vclose } from "@automovie/config";
import { AutoMovieCoreBoneIndex, AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";
import { IDENTITY } from "../../reference-frames/IDENTITY";
import { ZERO } from "../../reference-frames/ZERO";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { requireMotionValue } from "../../test/motions/requireMotionValue";
import { prepareHumanSettle } from "./prepareHumanSettle";

test("a rising arm approaches the hold through the short yaw arc and releases in reverse", async () => {
  const body = await humanFixtureBody("m-average");
  const context = motionActionContext(body, {});
  const free: IAutoMovieMotionHumanPosture = {
    ...context.entry.posture, yaw: 179, limbs: {},
  };
  const lifted = {
    ...free, yaw: -179, root: AutoMovieCoreVector3.add(free.root, { x: 0, y: 1, z: 0 }),
  };
  const read = preparePoseBones(body, ["leftLowerArm", "leftHand"]);
  const bones = read(prepareResolveHumanPosture(body)(lifted).pose);
  const hand = bones[AutoMovieCoreBoneIndex.leftHand]!;
  const held: IAutoMovieMotionHumanPosture = {
    ...lifted,
    limbs: {
      leftArm: {
        point: hand.worldPosition,
        bend: bones[AutoMovieCoreBoneIndex.leftLowerArm]!.worldPosition,
        rotation: hand.worldRotation,
        elbow: "placed",
      },
    },
  };
  const move = (from: IAutoMovieMotionHumanPosture, to: IAutoMovieMotionHumanPosture) =>
    requireMotionValue(prepareHumanSettle(context, {
      before: () => from,
      posture: to,
      frame: { type: "world", transform: { position: ZERO, rotation: IDENTITY } },
      via: [],
      start: 0,
      end: 1,
      ratio: (time) => time,
    }));
  const up = move(free, held);
  const down = move(held, free);
  assert.equal(up(0).limbs.leftArm, undefined);
  assert.ok(vclose(up(1).limbs.leftArm!.point, hand.worldPosition, 1e-12));
  const middle = up(0.5);
  assert.ok(Math.abs(middle.yaw) > 179);
  assert.ok(Math.abs(middle.limbs.leftArm!.point.y - hand.worldPosition.y + 0.5) < 1e-6);
  assert.ok(vclose(middle.limbs.leftArm!.point, down(0.5).limbs.leftArm!.point, 1e-12));
  assert.equal(down(1).limbs.leftArm, undefined);
  assert.equal(middle.limbs.rightArm, undefined);
});
