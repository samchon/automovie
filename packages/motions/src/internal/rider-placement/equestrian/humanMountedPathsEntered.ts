import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanMounted,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import { prepareHangMountedLeg } from "./prepareHangMountedLeg";
import { humanMountedPathsNames } from "./humanMountedPathsNames";

/**
 * The entered seat for a figure: the entry as it was, or, where the figure
 * names the stirrups it keeps, the entry with each planted foot it does not
 * name hanging free (`hangMountedLeg`), a stirrup lost.
 * Parameter body: The body.
 * Parameter entry: The entered posture, in the carrier frame.
 * Parameter figure: The entered figure.
 * Parameter planted: Whether each entry foot stands on something.
 * Returns: The figure's key posture.
 */
export function humanMountedPathsEntered(
  body: IAutoMovieMotionHumanBody,
  entry: IAutoMovieMotionHumanPosture,
  figure: IAutoMovieMotionHumanMounted.IFigure,
  planted: Readonly<Record<AutoMovieHumanSide, boolean>>,
): IAutoMovieMotionHumanPosture {
  if (!humanMountedPathsNames(figure)) return entry;
  const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...entry.limbs };
  for (const side of ["left", "right"] as const) {
    const named: string | undefined =
      side === "left"
        ? figure.supports?.leftFoot
        : figure.supports?.rightFoot;
    if (planted[side] && named === undefined) {
      const hung: IAutoMovieHumanLimbGoal = prepareHangMountedLeg(
        body,
        side,
      )(entry);
      if (side === "left") limbs.leftLeg = hung;
      else limbs.rightLeg = hung;
    }
  }
  return { ...entry, limbs };
}
