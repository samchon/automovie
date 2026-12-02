import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanStickBall,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { motionHumanHeld } from "../../compose/internal/motionHumanHeld";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanPropHold } from "../../perform/internal/HumanPropHold";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/resolveHumanPosture";

/*
 * Reconstruct the finite ice blade face from the fitted grip sockets at closure
 * and impact. The nominal shaft frame can remain inside both arm lengths even
 * though the body cannot put its wrists there.
 * Parameter context: The actor's body and any held entry grips.
 * Parameter action: The composed stroke on its own support or carrier.
 * Parameter initial: The stick's world frame before the new grips close.
 * Parameter blade: The stick model's blade face, with local X across, Y out and Z
 * up its face.
 * Parameter rim: The world point on the puck's rim that the blade must meet.
 * Parameter direction: The authored puck's horizontal departure direction.
 * Returns: The check at an action-local contact second `t` and the
 * action-local instant the new grips close at, `closureTime`: 0 for grips held from
 * the entry, the end of the reach for a stick the hands take.
 * If the achieved finite face cannot make the authored
 * contact.
 */
export function prepareAdmitPuckContact(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStickBall.IParams>,
  action: IAutoMovieMotionHumanActionPlan,
  initial: IAutoMovieRigidTransform,
  blade: IAutoMovieAffordance,
  rim: IAutoMovieVector3,
  direction: IAutoMovieVector3,
): (t: number, closureTime: number) => void {
  const body: typeof context.body = context.body;
  const requested: readonly AutoMovieHumanoidBone[] = [
    body.surfaces.sockets.gripLeft.bone,
    body.surfaces.sockets.gripRight.bone,
  ];
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body, requested);
  const bones: ReturnType<typeof preparePoseBones> = preparePoseBones(
    body,
    requested,
  );
  function fittedHands(t: number): IAutoMovieResolvedBones {
    return bones(resolve(action.posture(t)).pose);
  }
  const frames: Record<
    AutoMovieHumanSide,
    ReturnType<typeof HumanPropHold.prepareFrame>
  > = {
    left: HumanPropHold.prepareFrame(body, { side: "left" }),
    right: HumanPropHold.prepareFrame(body, { side: "right" }),
  };
  // The stick's frame in a hand that holds it from the entry.
  const held: Record<AutoMovieHumanSide, IAutoMovieRigidTransform | undefined> =
    {
      left:
        context.entry.holds.left === context.params.stick
          ? motionHumanHeld(context, "left", context.params.stick).frame
          : undefined,
      right:
        context.entry.holds.right === context.params.stick
          ? motionHumanHeld(context, "right", context.params.stick).frame
          : undefined,
    };
  const placed: IAutoMovieRigidTransform = {
    position: blade.frame.translation,
    rotation: blade.frame.rotation,
  };
  const halfWidth: number = (blade.width ?? 0) / 2;
  const halfDepth: number = (blade.depth ?? 0) / 2;
  function contact(
    side: AutoMovieHumanSide,
  ): ReturnType<typeof HumanPropHold.prepareOffset<[IAutoMovieResolvedBones]>> {
    const frame: ReturnType<typeof HumanPropHold.prepareFrame> = frames[side];
    return HumanPropHold.prepareOffset<[IAutoMovieResolvedBones]>(
      held[side] ??
        ((_hand, entry): IAutoMovieRigidTransform =>
          AutoMovieEngineRigidTransform.prepareRelative(frame(entry))(initial)),
    );
  }
  const fit: ReturnType<typeof HumanPropHold.prepareFit<[IAutoMovieResolvedBones]>> =
    HumanPropHold.prepareFit(contact("left"), contact("right"));
  const needsClosure: boolean = held.left === undefined || held.right === undefined;
  return (t: number, closureTime: number): void => {
    const entry: IAutoMovieResolvedBones | undefined = needsClosure
      ? fittedHands(closureTime)
      : undefined;
    const impact: IAutoMovieResolvedBones = fittedHands(t);
    const fitted: IAutoMovieRigidTransform = fit(
      frames.left(impact),
      frames.right(impact),
      entry ?? impact,
    );
    const face: IAutoMovieRigidTransform =
      AutoMovieEngineRigidTransform.prepareCompose(fitted)(placed);
    const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(face.rotation),
      AutoMovieEngineVector3.subtract(rim, face.position),
    );
    const miss: number = Math.hypot(
      Math.max(0, Math.abs(local.x) - halfWidth),
      local.y,
      Math.max(0, Math.abs(local.z) - halfDepth),
    );
    if (miss > PUCK_CONTACT_ALLOWANCE)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "stick",
        value: miss,
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: PUCK_CONTACT_ALLOWANCE,
          unit: "m",
        },
        reason: `the fitted blade face misses the puck rim by ${(miss * 1000).toFixed(1)} mm`,
        fix: "place the performer and stick so both fitted hands can keep the blade at the puck",
      });
    const facing: number = AutoMovieEngineVector3.dot(
      AutoMovieEngineQuaternion.rotateVector(face.rotation, UP),
      direction,
    );
    if (facing <= 0)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "stick",
        value: facing,
        reason: "the fitted blade face points away from the puck's departure",
        fix: "place the performer and stick so the blade's working face points along the pass",
      });
  };
}

/*
 * A puck blade's world up before its fitted rotation.
 */
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/*
 * Ball-strike contact allowance reused from the 15 mm instep verification.
 */
const PUCK_CONTACT_ALLOWANCE: number = 0.015;
