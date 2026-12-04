import type {
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import { assert } from "../../../../../test/src/support/unit";

import { prepareHumanPartnerClearOnto } from "./prepareHumanPartnerClearOnto";

/** A placed segment, by its bone only (the merge reads nothing else). */
function segment(
  bone: "head" | "chest" | "hips",
): IAutoMovieMotionHumanColliders.IPlaced {
  return {
    bone,
    pose: {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
    shapes: [],
  };
}

/** A posture with a left arm goal that already keeps clear of its hips. */
const POSTURE: IAutoMovieMotionHumanPosture = {
  root: { x: 0, y: 0.9, z: 0 },
  yaw: 0,
  pitch: 0,
  roll: 0,
  joints: {},
  limbs: {
    leftArm: {
      point: { x: 0.3, y: 1.2, z: 0.3 },
      bend: { x: 0.4, y: 1.1, z: 0 },
      clear: [segment("hips")],
    },
  },
};

export function test_motions_compose_partner_clear(): void {
  // 1. Clear.
  const cleared: IAutoMovieMotionHumanPosture =
    prepareHumanPartnerClearOnto("leftArm")(POSTURE, [
      segment("head"),
      segment("chest"),
    ]);
  assert.ok(
    cleared.limbs
    .leftArm!.clear!.map((s: IAutoMovieMotionHumanColliders.IPlaced): string => s.bone)
    .join() === "hips,head,chest" &&
    cleared.limbs.leftArm!.rests === undefined &&
    POSTURE.limbs.leftArm!.clear!.length === 1,
    "the partner's segments after the goal's own",
  );

  // 2. Rests.
  const rested: IAutoMovieMotionHumanPosture =
    prepareHumanPartnerClearOnto("leftArm")(POSTURE, [], [segment("chest")]);
  assert.ok(
    rested.limbs.leftArm!.rests?.length === 1 &&
    rested.limbs.leftArm!.rests[0]!.bone === "chest",
    "a rest segment",
  );

  // 3. No goal.
  assert.ok(
    prepareHumanPartnerClearOnto("rightArm")(POSTURE, [
    segment("head"),
]) === POSTURE,
    "no goal, unchanged",
  );
}
