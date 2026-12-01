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
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { motionHumanHeld } from "../../compose/internal/motionHumanHeld";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanPropHold } from "../../perform/internal/HumanPropHold";
import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";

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
 * Parameter seconds: The action-local contact second.
 * Parameter closed: The action-local second the new grips close at: 0 for grips
 * held from the entry, the end of the reach for a stick the hands take.
 * If the achieved finite face cannot make the authored
 * contact.
 */
export function admitPuckContact(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStickBall.IParams>,
  action: IAutoMovieMotionHumanActionPlan,
  initial: IAutoMovieRigidTransform,
  blade: IAutoMovieAffordance,
  rim: IAutoMovieVector3,
  direction: IAutoMovieVector3,
  seconds: number,
  closed: number,
): void {
  const body: typeof context.body = context.body;
  const requested: ReadonlySet<AutoMovieHumanoidBone> =
    new Set<AutoMovieHumanoidBone>([
      body.surfaces.sockets.gripLeft.bone,
      body.surfaces.sockets.gripRight.bone,
    ]);
  function fittedHands(at: number): Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> {
    return poseBones(
      body,
      resolveHumanPosture(
        body,
        action.posture(at),
        undefined,
        {},
        undefined,
        requested,
      ).pose,
      undefined,
      requested,
    );
  }
  const entry: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = fittedHands(closed);
  const impact: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = fittedHands(seconds);
  function grip(side: AutoMovieHumanSide): HumanPropHold.IHand {
    return {
      hand: HumanPropHold.frame(body, impact, { side }),
      offset:
        context.entry.holds[side] === context.params.stick
          ? motionHumanHeld(context, side, context.params.stick).frame
          : AutoMovieEngineRigidTransform.relative(
              HumanPropHold.frame(body, entry, { side }),
              initial,
            ),
    };
  }
  const fitted: IAutoMovieRigidTransform = HumanPropHold.fit(
    grip("left"),
    grip("right"),
  );
  const face: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.compose(fitted, {
    position: blade.frame.translation,
    rotation: blade.frame.rotation,
  });
  const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.inverse(face.rotation),
    AutoMovieEngineVector3.subtract(rim, face.position),
  );
  const miss: number = Math.hypot(
    Math.max(0, Math.abs(local.x) - (blade.width ?? 0) / 2),
    local.y,
    Math.max(0, Math.abs(local.z) - (blade.depth ?? 0) / 2),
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
}

/*
 * A puck blade's world up before its fitted rotation.
 */
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/*
 * Ball-strike contact allowance reused from the 15 mm instep verification.
 */
const PUCK_CONTACT_ALLOWANCE: number = 0.015;
