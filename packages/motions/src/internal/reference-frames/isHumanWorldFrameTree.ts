import type { IAutoMovieMotionFrameTarget } from "@automovie/interface";

/**
 * Whether a frame tree can be bound without resolving a named reader or place.
 *
 * @param target The frame tree.
 */
export function isHumanWorldFrameTree(
  target: IAutoMovieMotionFrameTarget,
): boolean {
  switch (target.type) {
    case "world":
    case "surface":
      return true;
    case "offset":
      return isHumanWorldFrameTree(target.of);
    case "surfacePatch":
      return (
        "type" in target.of &&
        isHumanWorldFrameTree(target.of) &&
        (target.placement.type === "offset" ||
          (target.placement.type === "nearest" &&
            isHumanWorldFrameTree(target.placement.toward)))
      );
    case "mirror":
      return (
        isHumanWorldFrameTree(target.of) && isHumanWorldFrameTree(target.plane)
      );
    case "turn":
    case "kept":
      return (
        isHumanWorldFrameTree(target.of) &&
        isHumanWorldFrameTree(target.from) &&
        isHumanWorldFrameTree(target.to)
      );
    case "between":
      return (
        target.axes !== "root" &&
        isHumanWorldFrameTree(target.a) &&
        isHumanWorldFrameTree(target.b)
      );
    case "aimed":
      return (
        isHumanWorldFrameTree(target.at) &&
        isHumanWorldFrameTree(target.toward) &&
        isHumanWorldFrameTree(target.roll)
      );
    case "against":
    case "centre":
    case "extended":
    case "held":
    case "link":
    case "meeting":
    case "place":
    case "proportional":
    case "ring":
    case "root":
    case "scattered":
    case "segment":
    case "site":
    case "station":
    case "string":
    case "within":
    case "worn":
      return false;
  }
}
