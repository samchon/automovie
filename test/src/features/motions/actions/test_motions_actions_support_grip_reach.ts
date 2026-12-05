import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSupport,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import {
  prepareStandPosture,
} from "../../../../../packages/motions/src/internal/locomotion/prepareStandPosture";
import {
  prepareSupportContactPoints,
} from "../../../../../packages/motions/src/internal/support-contacts/prepareSupportContactPoints";
import {
  prepareSupportKeySolved,
} from "../../../../../packages/motions/src/internal/support-contacts/prepareSupportKeySolved";
import { prepareResolveHumanPosture } from "../../../../../packages/motions/src/internal/body-kinematics/prepareResolveHumanPosture";
import { motionHumanBody } from "../../internal/motionHumanBody";
import { prepareRotation } from "../../../../../packages/motions/src/internal/hand-placement/human-hand/prepareRotation";

/**
 * A support stance's hand grip that states its turn holds the hand at it.
 *
 * The defect: a stance's grip placed only the hand's grip point and left its
 * turn to the fit, so a ride's rim grip, taken from the hand a car entry left
 * on the rim, found its asked turn on another elbow path and refused.
 *
 * Scenarios:
 *
 * 1. The quiet stance taking a right-hand grip ahead of the chest with its fingers
 *    forward and its palm down holds the hand within a degree of that turn, its
 *    grip point on the target.
 * 2. The same grip stating no turn leaves the hand off it: the turn comes from the
 *    contact, not from the reach.
 */
export function test_motions_actions_support_grip_reach(): void {
  const body: IAutoMovieMotionHumanBody = motionHumanBody("m-average");
  const quiet: IAutoMovieMotionHumanPosture = prepareStandPosture(body)(
    { x: 0, y: 0, z: 0 },
    0,
  );
  const feet: IAutoMovieMotionHumanSupport.IContact[] = (
    ["leftFoot", "rightFoot"] as const
  ).map((part): IAutoMovieMotionHumanSupport.IContact => {
    const at: IAutoMovieVector3 = prepareSupportContactPoints(body, [
      { contact: { part, kind: "bear" }, at: null },
    ])(quiet)[0]!;
    return {
      part,
      kind: "bear",
      target: { kind: "point", frame: "world", at: { ...at, y: 0 } },
    };
  });
  const shoulder: IAutoMovieVector3 = body.poseResolution.resolveMap(
    prepareResolveHumanPosture(body)(quiet).pose,
  )[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition;
  const at: IAutoMovieVector3 = {
    x: shoulder.x,
    y: shoulder.y - 0.25,
    z: shoulder.z + 0.35,
  };
  const turn: IAutoMovieQuaternion = prepareRotation("right")({
    fingers: { x: 0, y: 0, z: 1 },
    palm: { x: 0, y: -1, z: 0 },
  });
  function solved(rotation?: IAutoMovieQuaternion): IAutoMovieQuaternion {
    const grip: IAutoMovieMotionHumanSupport.IContact = {
      part: "rightHand",
      kind: "grip",
      target: { kind: "point", frame: "world", at },
      ...(rotation === undefined ? {} : { rotation }),
    };
    const posture: IAutoMovieMotionHumanPosture = prepareSupportKeySolved(
      body,
      10,
    )(
      quiet,
      quiet,
      [...feet, grip].map((contact, identity) => ({
        ...contact,
        placed: 0,
        identity,
        limb: identity,
      })),
      (contact: IAutoMovieMotionHumanSupport.IContact) => {
        const target: IAutoMovieMotionHumanSupport.IContact["target"] =
          contact.target;
        return target !== undefined &&
          target !== "on" &&
          target.kind === "point"
          ? target.at
          : null;
      },
      "grip",
    );
    return body.poseResolution.resolveMap(
      prepareResolveHumanPosture(body)(posture).pose,
    )[AutoMovieEngineBoneIndex.rightHand]!.worldRotation;
  }
  function degrees(q: IAutoMovieQuaternion): number {
    const dot: number = Math.abs(
      q.x * turn.x + q.y * turn.y + q.z * turn.z + q.w * turn.w,
    );
    return (2 * Math.acos(Math.min(1, dot)) * 180) / Math.PI;
  }
  TestValidator.predicate(
    "a grip that states its turn holds the hand at it",
    degrees(solved(turn)) < 1,
  );
  TestValidator.predicate(
    "a grip that states none leaves the turn to the reach",
    degrees(solved()) > 10,
  );
}
