import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionTarget,
} from "@automovie/interface";

/** Name a screenplay point as a frame that follows the acting performer. */
export function resolveRelativeHumanReferencePoint(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionTarget,
): IAutoMovieMotionFrameTarget {
  switch (target.kind) {
    case "person":
      return target.subject === context.subject
        ? { type: "site", site: target.region }
        : { type: "site", entity: target.subject, site: target.region };
    case "self":
      return { type: "site", site: target.region };
    case "prop":
      return { type: "site", entity: target.subject, site: target.point };
    case "point":
      return target.frame === "world"
        ? {
            type: "world",
            transform: {
              position: target.at,
              rotation: AutoMovieCoreQuaternion.identity(),
            },
          }
        : target.frame === "performer"
          ? {
              type: "offset",
              of: { type: "root" },
              transform: {
                position: target.at,
                rotation: AutoMovieCoreQuaternion.identity(),
              },
            }
          : {
              type: "proportional",
              of: { type: "root" },
              x: { shares: { stature: target.at.x } },
              y: { shares: { stature: target.at.y } },
              z: { shares: { stature: target.at.z } },
            };
    case "none":
      return { type: "place", name: "ahead" };
  }
}
