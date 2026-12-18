import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionTarget,
} from "@automovie/interface";

/** State an action's target as the frame a goal is held to. */
export function declareHumanTargetFrame(
  target: IAutoMovieMotionTarget,
): IAutoMovieMotionFrameTarget {
  switch (target.kind) {
    case "self":
      return { type: "site", site: target.region };
    case "prop":
      return { type: "site", entity: target.subject, site: target.point };
    case "person":
      if (target.tangent === undefined)
        return { type: "site", entity: target.subject, site: target.region };
      return {
        type: "surfacePatch",
        of: target,
        placement: { type: "offset", up: 0, out: 0 },
      };
    case "point":
    case "none":
      return {
        type: "surfacePatch",
        of: target,
        placement: { type: "offset", up: 0, out: 0 },
      };
  }
}
