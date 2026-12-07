import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionTarget,
} from "@automovie/interface";

/** Resolve a screenplay point against the acting performer's moving frame. */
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
              rotation: AutoMovieEngineQuaternion.identity(),
            },
          }
        : {
            type: "offset",
            of: { type: "root" },
            transform: {
              position: target.frame === "performer"
                ? target.at
                : AutoMovieEngineVector3.scale(
                    target.at,
                    context.body.measure.stature,
                  ),
              rotation: AutoMovieEngineQuaternion.identity(),
            },
          };
    case "none":
      return { type: "place", name: "ahead" };
  }
}
