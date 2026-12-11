import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { humanStrokeSideOf } from "./humanStrokeSideOf";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { readHumanValidation } from "../human-refusal-diagnostics/readHumanValidation";

/**
 * An effector's frame target: a held prop's site as an offset on the held
 * prop, a hand surface's socket.
 */
export function humanStrokeFramed(
  context: IAutoMovieMotionHumanActionContext,
  effector: IAutoMovieMotionHumanEffector,
  time: number = 0,
): IAutoMovieResult<IAutoMovieMotionFrameTarget, IAutoMovieMotionError, null> {
  if (effector.type === "held") {
    if (effector.site === undefined)
      return { success: true, value: { type: "held", prop: effector.prop } };
    const prop: IAutoMovieMotionHumanPropReader["prop"] = context.prop(
      effector.prop,
    ).prop;
    const name: string = effector.site;
    if (
      prop.points[name] === undefined &&
      prop.affordances?.some(
        (a: IAutoMovieAffordance): boolean => a.id === name,
      ) !== true
    )
      return refuseHumanMotion({
        performer: context.subject,
        kind: "affordance",
        axis: "effector.site",
        value: name,
        reason: `${effector.prop} has no site ${name} to stroke with`,
        fix: "name a site the prop declares",
      }, context.offset + time);
    // The site and the prop's own frame where the prop is as the act starts,
    // read through the frame reader that resolves points and affordances
    // alike.
    return readHumanValidation(context, (): IAutoMovieMotionFrameTarget => {
      const frame: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.prepareAt(context, {
        target: { type: "root", entity: effector.prop },
      })(0);
      const site: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.prepareAt(context, {
        target: { type: "site", entity: effector.prop, site: name },
      })(0);
      const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(frame.rotation);
      return {
        type: "offset",
        of: { type: "held", prop: effector.prop },
        transform: {
          position: AutoMovieEngineQuaternion.rotateVector(
            inverse,
            AutoMovieEngineVector3.subtract(site.position, frame.position),
          ),
          rotation: AutoMovieEngineQuaternion.multiply(inverse, site.rotation),
        },
      };
    }, time);
  }
  const side: ReturnType<typeof humanStrokeSideOf> = humanStrokeSideOf(context, effector, time);
  if (!side.success) return side;
  const Side: "Left" | "Right" = side.value === "left" ? "Left" : "Right";
  if (effector.type === "foot")
    return { success: true, value: { type: "site", site: `${effector.point ?? "sole"}${Side}` } };
  return { success: true, value: { type: "site", site: `palm${Side}` } };
}
