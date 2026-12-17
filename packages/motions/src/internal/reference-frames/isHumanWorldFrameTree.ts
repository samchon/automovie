import type { IAutoMovieMotionFrameTarget } from "@automovie/interface";

/**
 * Whether a frame tree can be bound without resolving a named reader or place.
 *
 * @param target The frame tree.
 */
function isWorldTree(target: IAutoMovieMotionFrameTarget): boolean {
  switch (target.type) {
    case "world":
    case "surface":
      return true;
    case "offset":
      return isWorldTree(target.of);
    case "surfacePatch":
      return (
        "type" in target.of &&
        isWorldTree(target.of) &&
        (target.placement.type === "offset" ||
          isWorldTree(target.placement.toward))
      );
    case "mirror":
      return isWorldTree(target.of) && isWorldTree(target.plane);
    case "turn":
      return (
        isWorldTree(target.of) &&
        isWorldTree(target.from) &&
        isWorldTree(target.to)
      );
    case "between":
      return target.axes !== "root" &&
        isWorldTree(target.a) &&
        isWorldTree(target.b);
    case "aimed":
      return isWorldTree(target.at) &&
        isWorldTree(target.toward) &&
        isWorldTree(target.roll);
    case "held":
    case "link":
    case "place":
    case "ring":
    case "root":
    case "segment":
    case "site":
    case "worn":
      return false;
  }
}

export { isWorldTree as isHumanWorldFrameTree };
