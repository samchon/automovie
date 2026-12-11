import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffector,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { readHumanValidation } from "../human-refusal-diagnostics/readHumanValidation";
import type { ILocal } from "./ILocal";
import { humanStrokeFramed } from "./humanStrokeFramed";
import { humanStrokeSideOf } from "./humanStrokeSideOf";

/**
 * An effector's frame in its hand bone's frame, as the body shows them as the
 * stroke opens: rigid on the hand, so a limb goal's end joint carries it.
 */
export function local(
  context: IAutoMovieMotionHumanActionContext,
  effector: IAutoMovieMotionHumanEffector,
  t: number,
  bound?: AutoMovieHumanSide,
): IAutoMovieResult<ILocal, IAutoMovieMotionError, null> {
  const side: ReturnType<typeof humanStrokeSideOf> = bound === undefined
    ? humanStrokeSideOf(context, effector, t)
    : { success: true, value: bound };
  if (!side.success) return side;
  const target: ReturnType<typeof humanStrokeFramed> = humanStrokeFramed(context, effector, t);
  if (!target.success) return target;
  return readHumanValidation(context, (): ILocal => {
    const hand: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.prepareAt(context, {
      target: { type: "link", link: side.value === "left" ? "leftHand" : "rightHand" },
    })(t);
    const point: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.prepareAt(context, { target: target.value })(t);
    const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(hand.rotation);
    return {
      position: AutoMovieEngineQuaternion.rotateVector(
        inverse,
        AutoMovieEngineVector3.subtract(point.position, hand.position),
      ),
      rotation: AutoMovieEngineQuaternion.multiply(inverse, point.rotation),
    };
  }, t);
}
