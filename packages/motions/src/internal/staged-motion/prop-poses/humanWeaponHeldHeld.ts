import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieMotionHumanWeaponPresent,
} from "@automovie/interface";
import { readStrikingHeldTool } from "../../striking-held/readStrikingHeldTool";
import { humanWeaponHeldHand } from "./humanWeaponHeldHand";

/**
 * How the hand holds the weapon at an action's start, by the points it is
 * read at (`StrikingHeld`).
 */
export function humanWeaponHeldHeld(
  context: Pick<
    IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanWeaponPresent.IWield>,
    HeldContext
  >,
): (
  points: IAutoMovieMotionHumanStrikingHeld.IPoints,
) => IAutoMovieMotionHumanStrikingHeld.ITool {
  const side: AutoMovieHumanSide = humanWeaponHeldHand(context.params);
  return (
    points: IAutoMovieMotionHumanStrikingHeld.IPoints,
  ): IAutoMovieMotionHumanStrikingHeld.ITool =>
    readStrikingHeldTool(context, side, context.params.gun, points);
}

/**
 * The alternatives of `HeldContext`'s site.
 */
type HeldContext = "body" | "entry" | "prop" | "subject" | "params";
