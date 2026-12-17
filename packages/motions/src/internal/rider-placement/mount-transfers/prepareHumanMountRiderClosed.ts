import { AutoMovieCorePhysics } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanMountRider,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareCloseHumanGrip } from "../../grasp-target/prepareCloseHumanGrip";
import { HumanHandShape } from "../../hand-kinematics/presets/HumanHandShape";
import type { IHumanRideHandsMaterialGrip } from "../riding/IHumanRideHandsMaterialGrip";
import { prepareHumanMountRiderGrip } from "./prepareHumanMountRiderGrip";

/**
 * The finger joints of a hand closed on a grip of the support: each digit
 * curled from the relaxed hand until its phalanges meet the handle
 * (`closeHumanGrip`, a power grip), the support's collider nearest the held
 * point, as `HumanGrasp` picks a prop's handle, with the hand where `hold`
 * puts it.
 *
 * The closure is solved once, where the support stands with the rider seated
 * so, and kept: the hand and the grip move together afterwards. First pass:
 * the colliders are the support's at rest under its frame, so a bar that
 * steers within the frame is closed on where it rests.
 * Parameter body: The body.
 * Parameter side: The hand.
 * Parameter posture: The rider's posture holding.
 * Parameter grip: The held point, its normal and its axis, world.
 * Parameter shapes: The support's colliders in its own frame.
 * Parameter obstructed: Whether the other parts also constrain finger closure.
 * Parameter frame: The support's world frame.
 * Returns: The closed finger joints, clinical degrees.
 */
export function prepareHumanMountRiderClosed(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  shapes: readonly IAutoMoviePhysicalShape[],
  obstructed: boolean = false,
): (
  posture: IAutoMovieMotionHumanPosture,
  grip: IAutoMovieMotionHumanMountRider.IHoldGrip,
  frame: IAutoMovieRigidTransform,
) => IAutoMovieMotionHumanPosture["joints"] {
  const hold = prepareHumanMountRiderGrip(body, side);
  const close: ReturnType<typeof prepareCloseHumanGrip> =
    prepareCloseHumanGrip(body, side, "power");
  const relaxed: IAutoMovieMotionHumanPosture["joints"] = HumanHandShape(
    side,
    "relaxed",
  );
  const flat: IAutoMovieMotionHumanPosture["joints"] = HumanHandShape(
    side,
    "flat",
  );
  return (
    posture: IAutoMovieMotionHumanPosture,
    grip: IAutoMovieMotionHumanMountRider.IHoldGrip,
    frame: IAutoMovieRigidTransform,
  ): IAutoMovieMotionHumanPosture["joints"] => {
    const arm: IAutoMovieHumanLimbGoal = hold(posture, grip);

    // The handle is the collider nearest the held point, as a grasp takes a mug by its handle and not its body: the fingers close on it, not on the leaf or the frame behind it.
    let handle: IAutoMoviePhysicalShape | undefined;
    let distance: number = Infinity;
    for (const shape of shapes) {
      const candidate: number =
        AutoMovieCorePhysics.preparePhysicalShapeSegmentDistance(shape)(frame)(
          grip.point,
          grip.point,
        );
      if (handle === undefined || candidate < distance) {
        handle = shape;
        distance = candidate;
      }
    }
    if (handle === undefined) return {};
    const material: IHumanRideHandsMaterialGrip = grip;
    return close(
      { point: arm.point, rotation: arm.rotation! },
      [{ shape: handle, frame }],
      material.palmDepth === undefined ? relaxed : flat,
      obstructed
        ? shapes.filter((shape) => shape !== handle).map((shape) => ({
            shape,
            frame,
          }))
        : undefined,
    ).joints;
  };
}
