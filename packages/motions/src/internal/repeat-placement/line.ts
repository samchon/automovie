import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffector,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { humanStrokeFramed } from "./humanStrokeFramed";
import { humanStrokeSideOf } from "./humanStrokeSideOf";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { readHumanValidation } from "../human-refusal-diagnostics/readHumanValidation";

/**
 * A held tool's grip-to-face line at a second, a unit vector in the stroke
 * goal's frame: from the holding hand's grip socket to the effector.
 */
export function line(
  context: IAutoMovieMotionHumanActionContext,
  effector: IAutoMovieMotionHumanEffector,
  goal: IAutoMovieMotionFrameTarget,
  t: number,
): IAutoMovieResult<IAutoMovieVector3, IAutoMovieMotionError, null> {
  if (effector.type !== "held")
    return refuseHumanMotion({
      performer: context.subject,
      kind: "parameter",
      axis: "stroke.along",
      value: "line",
      reason: "only a held tool has a grip-to-face line to slide along",
      fix: "give the slide's direction as a vector in the goal's frame",
    }, context.offset + t);
  const side: ReturnType<typeof humanStrokeSideOf> = humanStrokeSideOf(context, effector, t);
  if (!side.success) return side;
  const target: ReturnType<typeof humanStrokeFramed> = humanStrokeFramed(context, effector, t);
  if (!target.success) return target;
  return readHumanValidation(context, (): IAutoMovieVector3 => {
    const grip: IAutoMovieVector3 = AutoMovieMotionHumanFrame.prepareAt(context, {
      target: { type: "site", site: side.value === "left" ? "gripLeft" : "gripRight" },
    })(t).position;
    const face: IAutoMovieVector3 = AutoMovieMotionHumanFrame.prepareAt(context, {
      target: target.value,
    })(t).position;
    const frame: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.prepareAt(context, { target: goal })(t);
    return AutoMovieEngineVector3.normalize(AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(frame.rotation),
      AutoMovieEngineVector3.subtract(face, grip),
    ));
  }, t);
}
