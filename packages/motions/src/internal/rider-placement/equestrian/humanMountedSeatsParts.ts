import type { IAutoMovieMotionHumanMounted } from "@automovie/interface";
import type { IHumanMountedSeatsPart } from "./IHumanMountedSeatsPart";

/**
 * The supports each seat kind requires, and those it may name besides.
 * Parameter seat: The seat kind.
 * Returns: The required and the optional supporting parts.
 */
export function humanMountedSeatsParts(
  seat: IAutoMovieMotionHumanMounted.Seat,
): readonly [readonly IHumanMountedSeatsPart[], readonly IHumanMountedSeatsPart[]] {
  if (seat === "aside")
    return [
      ["rightThigh", "leftFoot"],
      ["leftHand", "rightHand"],
    ];
  if (seat === "bench")
    return [["leftKnee", "rightKnee", "leftHand", "rightHand"], []];
  if (seat === "basic") return [[], []];
  if (
    seat === "twoPoint" ||
    seat === "crouch" ||
    seat === "standing" ||
    seat === "descent" ||
    seat === "ascent"
  )
    return [
      ["leftFoot", "rightFoot"],
      ["leftHand", "rightHand"],
    ];
  return [[], ["leftHand", "rightHand", "leftFoot", "rightFoot"]];
}
