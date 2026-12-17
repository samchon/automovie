import type { IAutoMovieMotionFrameTarget } from "@automovie/interface";

/** Check whether a frame resolves without entering a displayed entity. */
export function isFixedWorldFrameTarget(
  target: IAutoMovieMotionFrameTarget,
): boolean {
  switch (target.type) {
    case "world":
      return true;
    case "offset":
      return isFixedWorldFrameTarget(target.of);
    case "mirror":
      return (
        isFixedWorldFrameTarget(target.of) &&
          isFixedWorldFrameTarget(target.plane)
      );
    case "turn":
      return (
        isFixedWorldFrameTarget(target.of) &&
        isFixedWorldFrameTarget(target.from) &&
        isFixedWorldFrameTarget(target.to)
      );
    case "aimed":
    case "between":
    case "held":
    case "link":
    case "place":
    case "ring":
    case "root":
    case "segment":
    case "site":
    case "surface":
    case "surfacePatch":
    case "worn":
      return false;
  }
}
