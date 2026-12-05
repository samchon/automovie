import type { IAutoMovieMotionHumanSupport } from "@automovie/interface";

/**
 * The contact window's part a support part bears through: a knee through its
 * shin, the lower leg's window; the trunk's window named by the back for
 * every lying position, the front's too, as the lying law names it
 * (`lieDown`); any other part its own.
 * Parameter part: The support part.
 * Returns: The contact window's part name.
 */
export function supportContactWindow(
  part: IAutoMovieMotionHumanSupport.Part,
): string {
  return part.endsWith("Knee")
    ? part.replace("Knee", "LowerLeg")
    : part === "front"
      ? "back"
      : part;
}
