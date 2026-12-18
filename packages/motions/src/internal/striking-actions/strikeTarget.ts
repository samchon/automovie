import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionTarget,
} from "@automovie/interface";

/** Name the surface a blow lands on by the frame its target is attached to. */
export function strikeTarget(
  at: IAutoMovieMotionTarget,
): IAutoMovieMotionFrameTarget {
  switch (at.kind) {
    case "prop":
      return { type: "site", entity: at.subject, site: at.point };
    case "self":
      return { type: "site", site: at.region };
    case "none":
    case "person":
    case "point":
    default:
      return {
        type: "surfacePatch",
        of: at,
        placement: { type: "offset", up: 0, out: 0 },
      };
  }
}
