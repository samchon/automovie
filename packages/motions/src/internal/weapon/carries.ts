import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanEffector,
} from "@automovie/interface";

/**
 * Whether an effector is a surface of the striking limb.
 */
export function carries(
  leg: boolean,
  side: AutoMovieHumanSide,
  effector: IAutoMovieMotionHumanEffector,
): boolean {
  // A held weapon's site strikes from the arm that holds it.
  if (effector.type === "held") return !leg;
  return leg
    ? (effector.type === "foot" ||
        effector.type === "knee" ||
        effector.type === "shin") &&
        effector.side === side
    : (effector.type === "hand" ||
        effector.type === "elbow" ||
        effector.type === "forearm") &&
        effector.side === side;
}
