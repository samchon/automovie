import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { prepareHumanReachTrajectoryArm } from "../../../../../packages/motions/src/internal/reach-placement/prepareHumanReachTrajectoryArm";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { qclose } from "../../internal/qclose";
import { vclose } from "../../internal/vclose";

/**
 * A held prop's line is laid on its goal's +Z, and the whole frame is held
 * when no line is named.
 *
 * On a trained m-average performer standing facing +Z with a saw in the right
 * hand, the saw's frame on the hand's frame at the entry, its grip site at the
 * saw's origin and its head site 0.3 m along the saw's +Y, sent to a world
 * frame turned 40 degrees about (1, 1, 0):
 *
 * 1. With the line from grip to head named, the hand's turn carries the
 *    saw's line, as the entry hand holds it, onto the target frame's +Z.
 * 2. With no line, the hand's turn is the target frame's own, the saw's
 *    whole frame laid on it.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the line's alignment and the whole-frame default.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the arm goal the reach trajectory builds for a held effector.
 * @evidence contracts/development/testing.md#independent-expectations The saw rides the hand's frame, so its line in the hand is its own +Y and the target's +Z is the turn applied to (0, 0, 1).
 */
export async function test_motions_authoring_reach_held_axis(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const plain: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const hand = body.poseResolution.prepareBones(["rightHand"]).map(
    plain.entry.pose,
  )[AutoMovieEngineBoneIndex.rightHand]!;
  const saw: IAutoMovieRigidTransform = {
    position: hand.worldPosition,
    rotation: hand.worldRotation,
  };
  const sites: Record<string, IAutoMovieVector3> = {
    grip: { x: 0, y: 0, z: 0 },
    head: { x: 0, y: 0.3, z: 0 },
  };
  const base: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      props: [{ subject: "saw", frame: saw, points: {} }],
      holds: { right: "saw" },
    },
  );
  const context: IAutoMovieMotionHumanActionContext = {
    ...base,
    prop: (id: string): IAutoMovieMotionHumanPropReader => ({
      ...base.prop(id),
      frame: (): IAutoMovieRigidTransform => saw,
      prepareSite: (site: string) => (): IAutoMovieRigidTransform => ({
        position: AutoMovieEngineVector3.add(
          saw.position,
          AutoMovieEngineQuaternion.rotateVector(saw.rotation, sites[site]!),
        ),
        rotation: saw.rotation,
      }),
    }),
  };
  const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 1, z: 0 })(
    40,
  );
  const target: IAutoMovieMotionFrameTarget = {
    type: "world",
    transform: { position: { x: -0.2, y: 1.1, z: 0.4 }, rotation: turn },
  };
  function goal(axis: boolean): IAutoMovieHumanLimbGoal {
    const effector: IAutoMovieMotionHumanEffectorGoal["effector"] = axis
      ? { type: "held", prop: "saw", axis: { from: "grip", to: "head" } }
      : { type: "held", prop: "saw" };
    return prepareHumanReachTrajectoryArm(context, {
      side: "right",
      goal: { effector, target, align: "frame" },
      shape: "relaxed",
      opening: 0,
      contact: 0,
      back: 0,
      uses: [],
      variations: [],
    })(context.entry.posture, 0);
  }
  const lined: IAutoMovieHumanLimbGoal = goal(true);
  TestValidator.predicate(
    "the held line is laid on the target's +Z",
    vclose(
      AutoMovieEngineQuaternion.rotateVector(lined.rotation!, {
        x: 0,
        y: 1,
        z: 0,
      }),
      AutoMovieEngineQuaternion.rotateVector(turn, { x: 0, y: 0, z: 1 }),
    ),
  );
  TestValidator.predicate(
    "with no line the whole target frame is held",
    qclose(goal(false).rotation!, turn),
  );
}
