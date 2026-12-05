import type { IAutoMovieMotionHumanMounted } from "@automovie/interface";

/**
 * Whether a figure names its supports: a figure that names any is held by
 * those alone, so a foot it does not name leaves its stirrup in the figure's
 * transfer (its window closes where the transfer starts) and hangs; a figure
 * that names none keeps the entry's feet as they were.
 * Parameter figure: The figure.
 * Returns: True when it names any support.
 */
export function humanMountedPathsNames(figure: IAutoMovieMotionHumanMounted.IFigure): boolean {
  const supports: IAutoMovieMotionHumanMounted.ISupports | undefined =
    figure.supports;
  return (
    supports !== undefined &&
    (supports.leftHand !== undefined ||
      supports.rightHand !== undefined ||
      supports.leftFoot !== undefined ||
      supports.rightFoot !== undefined ||
      supports.leftKnee !== undefined ||
      supports.rightKnee !== undefined ||
      supports.rightThigh !== undefined)
  );
}
