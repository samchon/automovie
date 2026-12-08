import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionTarget,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_TARGET_DEFAULTS } from "./HUMAN_TARGET_DEFAULTS";
import { prepareResolveHumanTarget } from "./prepareResolveHumanTarget";
import { readHumanPersonFrameTarget } from "./readHumanPersonFrameTarget";

/** Resolve an authored target into a frame interpreted at the performer's entry. */
export function resolveHumanReferenceTarget(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanFrame.IOf,
): IAutoMovieMotionFrameTarget {
  const target: IAutoMovieMotionTarget = props.target;
  switch (target.kind) {
    case "person":
      return readHumanPersonFrameTarget(target);
    case "self":
      return { type: "site", site: target.region };
    case "prop":
      return { type: "site", entity: target.subject, site: target.point };
    case "point":
      // The point in its own frame (world, the performer's or in
      // statures), placed as every legacy point target is.
      return {
        type: "world",
        transform: {
          position: prepareResolveHumanTarget(
            context,
            target,
            HUMAN_TARGET_DEFAULTS.ahead,
          )(0, context.entry.posture).point,
          rotation:
            props.facing === "entry"
              ? AutoMovieEngineQuaternion.prepareAxisAngle({
                  x: 0,
                  y: 1,
                  z: 0,
                })(context.entry.posture.yaw)
              : AutoMovieEngineQuaternion.identity(),
        },
      };
    case "none":
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "target",
        value: target,
        reason: "the target names nothing a frame can be read on",
        fix: "name a person, a prop or a point",
      });
  }
}
