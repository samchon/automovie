import type { AutoMovieHumanSide } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_WEAPON_PRESENT_TURN } from "../../staged-motion/prop-poses/HumanWeaponPresent";
import type { IHumanMountedPresentationRange } from "./IHumanMountedPresentationRange";
import { humanMountedPresentationRange } from "./humanMountedPresentationRange";

/**
 * The trunk turn a seated presentation takes so a target lies within the
 * arms' presentation.
 * Parameter off: The target's signed bearing off the seat's heading, degrees,
 * positive to the left.
 * Parameter held: The trunk turn the presentation already takes, degrees, such as
 * a shouldered long gun's blade; the sum stays within `range`.
 * Parameter side: The presenting arm.
 * Parameter axis: The refused parameter's name.
 * Returns: The turn, degrees, positive to the left, toward the target: on the
 * presenting arm's side, 0 within the arms' `TURN` and the excess past it;
 * across the body, the whole bearing as far as the trunk's range allows,
 * the arms taking the rest.
 * A `reach` refusal on `axis` when the bearing lies
 * past the trunk's range and the arms' `TURN` on its side, naming the
 * bearing and the feasible bearings.
 */
export function prepareHumanMountedPresentationTurn(
  side: AutoMovieHumanSide,
  axis: string,
): (off: number, held: number) => number {
  const reach: IHumanMountedPresentationRange = humanMountedPresentationRange();
  const arms: number = HUMAN_WEAPON_PRESENT_TURN;
  return (off: number, held: number): number => {
    // The presenting arm's own side: the right arm's to the right, negative.
    const across: boolean = side === "right" ? off > 0 : off < 0;
    const most: number = off > 0 ? reach.left - held : reach.right - held;
    const taken: number = across
      ? off > 0
        ? Math.max(0, Math.min(off, most))
        : Math.min(0, Math.max(off, most))
      : Math.abs(off) <= arms
        ? 0
        : off - Math.sign(off) * arms;
    if (
      held + taken > reach.left ||
      held + taken < reach.right ||
      Math.abs(off - taken) > arms
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis,
        value: off,
        feasible: {
          kind: "range",
          minimum: reach.right - held - arms,
          maximum: reach.left - held + arms,
          unit: "deg",
        },
        reason: `the target lies ${off.toFixed(0)} degrees off the seat's heading, beyond the trunk's turn and the arms' ${arms} degrees`,
        fix: "turn the horse toward the target or move the target within the rider's reach",
      });
    return taken;
  };
}
