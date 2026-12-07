import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanMountRider,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareHumanMountRiderFreeHands } from "./prepareHumanMountRiderFreeHands";
import { prepareHumanMountRiderHeld } from "./prepareHumanMountRiderHeld";

/**
 * A hand holding a grip, a rein or a rim: where its wrist goes, how the hand
 * turns and how its fingers close, a share of the way from where the posture
 * shows the hand: its joints, or the arm goal it already gives, so a hand
 * taken from rest leaves the place it rested.
 *
 * An articulated round handle uses the measured depth of the gripping palm.
 * On other supports the wrist stays `PALM` of the hand's length plus the
 * grip's radius (half the width the object states across it; none when it
 * states none) off the point along the point's outward normal and `CENTRE`
 * behind it along the fingers, so the grip lies across the middle of the
 * palm, the palm faces the point, and the fingers lie across the grip's own
 * axis on the side the body faces, so they wrap a bar that runs across the
 * hand; with no axis they point the way the body faces. The fingers close
 * from the relaxed hand to the closure given, which `closed` curls on the
 * support's own colliders.
 * Parameter body: The body.
 * Parameter side: The hand.
 * Parameter elbowClearance: Extra lateral room beside the limb that can rise under the forearm, metres.
 * Parameter posture: The rider's posture at the instant.
 * Parameter grip: The held point and its outward unit normal, world, the unit
 * axis the grip runs along when it has one, its radius, metres, when the
 * object states one, and the side of the axis the fingers lie on (the sign
 * of the axis crossed with the normal) when a hold keeps the side it was
 * taken from; the side the body faces when absent.
 * Parameter ratio: 0 where the joints hold the hand to 1 holding.
 * Parameter closed: The finger joints of the hand closed on the grip; none leaves
 * the fingers as they are.
 * Parameter projection: Optional genuine same-body ROM metadata projector
 * borrowed from this same operation.
 * Returns: The arm's goal and the hand's finger joints.
 */
export function prepareHumanMountRiderHold(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  elbowClearance: number = 0,
): (
  posture: IAutoMovieMotionHumanPosture,
  grip: IAutoMovieMotionHumanMountRider.IHoldGrip,
  ratio: number,
  closed: IAutoMovieMotionHumanPosture["joints"],
) => IAutoMovieMotionHumanMountRider.IHoldResult {
  const hold = prepareHumanMountRiderHeld(body, side, elbowClearance);
  const free = prepareHumanMountRiderFreeHands(
    body,
    side === "left" ? ["leftHand"] : ["rightHand"],
  );
  const hand: number =
    side === "left"
      ? AutoMovieEngineBoneIndex.leftHand
      : AutoMovieEngineBoneIndex.rightHand;
  return (
    posture: IAutoMovieMotionHumanPosture,
    grip: IAutoMovieMotionHumanMountRider.IHoldGrip,
    ratio: number,
    closed: IAutoMovieMotionHumanPosture["joints"],
  ): IAutoMovieMotionHumanMountRider.IHoldResult =>
    hold(posture, grip, ratio, closed, () => free(posture)[hand]!);
}
