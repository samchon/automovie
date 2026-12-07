import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffector,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanStrokeFramed } from "./humanStrokeFramed";
import { humanStrokeSideOf } from "./humanStrokeSideOf";

/**
 * A held tool's grip-to-face line at a second, a unit vector in the stroke
 * goal's frame: from the holding hand's grip socket to the effector.
 */
export function line(
  context: IAutoMovieMotionHumanActionContext,
  effector: IAutoMovieMotionHumanEffector,
  goal: IAutoMovieMotionFrameTarget,
  t: number,
): IAutoMovieVector3 {
  if (effector.type !== "held")
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "stroke.along",
      value: "line",
      reason: "only a held tool has a grip-to-face line to slide along",
      fix: "give the slide's direction as a vector in the goal's frame",
    });
  const side: AutoMovieHumanSide = humanStrokeSideOf(context, effector);
  const grip: IAutoMovieVector3 = AutoMovieMotionHumanFrame.prepareAt(context, {
    target: { type: "site", site: side === "left" ? "gripLeft" : "gripRight" },
  })(t).position;
  const face: IAutoMovieVector3 = AutoMovieMotionHumanFrame.prepareAt(context, {
    target: humanStrokeFramed(context, effector),
  })(t).position;
  const frame: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.prepareAt(
    context,
    { target: goal },
  )(t);
  return AutoMovieEngineVector3.normalize(
    AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(frame.rotation),
      AutoMovieEngineVector3.subtract(face, grip),
    ),
  );
}
