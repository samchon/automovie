import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanRepeat,
  IAutoMovieMotionHumanRepeatTrace,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { prepareHumanFrame } from "../reference-frames/prepareHumanFrame";
import { prepareHumanReferenceDistance } from "../motion-compiler/frame/prepareHumanReferenceDistance";
import { humanStrokeFramed } from "./humanStrokeFramed";
import { humanStrokeNeeded } from "./humanStrokeNeeded";
import { humanStrokeSideOf } from "./humanStrokeSideOf";

/** The distance a stroke's effector travels one way, metres. */
export function measureHumanStroke(
  context: IAutoMovieMotionHumanActionContext,
  stroke: Exclude<
    IAutoMovieMotionHumanRepeat.IStroke,
    IAutoMovieMotionHumanRepeatTrace
  >,
  effector: IAutoMovieMotionHumanEffector | undefined,
): IAutoMovieResult<number, IAutoMovieMotionError, null> {
  switch (stroke.type) {
    case "between":
      return prepareHumanReferenceDistance(context, {
        from: stroke.from.target,
        to: stroke.to.target,
      })(0);
    case "slide":
      return { success: true, value: stroke.travel };
    case "meeting":
      return { success: true, value: Math.abs(stroke.amplitude) };
    case "pivot": {
      const needed: ReturnType<typeof humanStrokeNeeded> = humanStrokeNeeded(
        effector === undefined ? {} : { effector },
        stroke,
        context,
      );
      if (!needed.success) return needed;
      const side: ReturnType<typeof humanStrokeSideOf> = humanStrokeSideOf(
        context,
        needed.value,
      );
      if (!side.success) return withContactWarnings(side, needed);
      const target: ReturnType<typeof humanStrokeFramed> = humanStrokeFramed(
        context,
        needed.value,
      );
      if (!target.success) return withContactWarnings(target, needed, side);
      const point: ReturnType<typeof at> = at(target.value);
      if (!point.success)
        return withContactWarnings(point, needed, side, target);
      const joint: ReturnType<typeof at> = at({
        type: "link",
        link: `${side.value}${stroke.about === "wrist" ? "Hand" : "LowerArm"}`,
      });
      return withContactWarnings(
        joint.success
          ? {
              ...joint,
              value:
                Math.abs(stroke.angle) * AutoMovieCoreQuaternion.DEG2RAD *
                AutoMovieCoreVector3.distance(point.value, joint.value),
            }
          : joint,
        needed,
        side,
        target,
        point,
      );
    }
    case "aim":
    case "joint":
    case "orbit":
    case "twist":
    default:
      return refuseHumanMotion({
        performer: context.subject,
        kind: "parameter",
        axis: "stroke",
        value: stroke.type,
        reason: `a ${stroke.type} stroke turns without travelling a distance to pace`,
        fix: "give the seconds of one cycle",
      }, context.offset);
  }

  function at(
    target: IAutoMovieMotionFrameTarget,
  ): IAutoMovieResult<IAutoMovieVector3, IAutoMovieMotionError, null> {
    const placed: ReturnType<ReturnType<ReturnType<typeof prepareHumanFrame>>["at"]> =
      prepareHumanFrame(context, target)().at(0);
    return placed.success
      ? { ...placed, value: placed.value.position }
      : placed;
  }
}
