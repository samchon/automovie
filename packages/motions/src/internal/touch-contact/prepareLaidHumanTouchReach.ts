import type {
  IAutoMovieVector3,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  AutoMovieHumanSide,
  IAutoMovieMotionHumanTouchEffector,
  IAutoMovieMotionHumanTouchForm,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieHumanLimbGoal,
} from "@automovie/interface";
import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { prepareHumanArmAnglesAngles } from "../../compose/internal/prepareHumanArmAnglesAngles";
import { prepareHumanArmObservationReaching } from "../../compose/internal/prepareHumanArmObservationReaching";
import { prepareHumanTouchLaidRest } from "../touch-placement/prepareHumanTouchLaidRest";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";

/*
 * The record of `ILaidReachPlace`'s site.
 */
type ILaidReachPlace = { point: IAutoMovieVector3; normal: IAutoMovieVector3 };

/**
 * The shortest reach of one arm onto a place: from its angles at the entry to
 * the arm laid there with the elbow hung naturally, solved on the posture the
 * arms are solved on, and the audit's travel bound between the two
 * (`touchReach.duration` for a region, `touchReach.place` for a point).
 * Parameter body: The body.
 * Parameter reached: The posture the arm is laid on.
 * Parameter entry: The pose the arm leaves from.
 * Parameter side: The hand.
 * Parameter effector: The part of the hand laid on the place.
 * Returns: For the place's point and outward normal, world, and the tangent
 * the effector lies along, seconds.
 */
export function prepareLaidHumanTouchReach(
  body: IAutoMovieMotionHumanBody,
  reached: IAutoMovieMotionHumanPosture,
  entry: IAutoMoviePose,
  side: AutoMovieHumanSide,
  effector: IAutoMovieMotionHumanTouchEffector.IEffector,
): (
  place: ILaidReachPlace,
  tangent: IAutoMovieMotionHumanTouchForm.Tangent,
) => number {
  const hang: IAutoMovieVector3 =
    AutoMovieMotionHumanBend.prepareHang(body, side)(reached);
  const angles = prepareHumanArmAnglesAngles(side);
  const leaving: IAutoMovieMotionHumanArmAngles.IAngles = angles(entry);
  const resolve = prepareResolveHumanPosture(body);
  const reaching = prepareHumanArmObservationReaching(body, side);
  const limb: "leftArm" | "rightArm" = side === "left" ? "leftArm" : "rightArm";
  return (
    place: ILaidReachPlace,
    tangent: IAutoMovieMotionHumanTouchForm.Tangent,
  ): number => {
    const laid = prepareHumanTouchLaidRest(
      body,
      side,
      effector,
      tangent,
      "arm",
    );
    const goal: IAutoMovieHumanLimbGoal = laid(reached, place, hang);
    const arrival: IAutoMovieMotionHumanArmAngles.IAngles =
      angles(
        resolve({
            ...reached,
            limbs: { ...reached.limbs, [limb]: goal },
          }).pose,
      );
    return reaching(reached, leaving, arrival);
  };
}
