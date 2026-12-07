import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTarget,
  IAutoMovieMotionHumanTouch,
  IAutoMovieMotionHumanTouchEffector,
  IAutoMovieMotionHumanTouchForm,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanTouchEffectorGoal } from "./prepareHumanTouchEffectorGoal";
import { prepareHumanTouchEffectorPad } from "./prepareHumanTouchEffectorPad";
import { prepareHumanTouchFormTangent } from "./prepareHumanTouchFormTangent";
import { prepareHumanTouchLaidLie } from "./prepareHumanTouchLaidLie";

/**
 * The arm goal that lays an effector on a region at rest, before any lift or
 * travel: the goal `laid` solves and the wrist a lean is measured to.
 * Parameter body: The body.
 * Parameter side: The hand.
 * Parameter effector: The effector.
 * Parameter tangent: Which tangent.
 * Parameter along: What the effector's along axis lies on; the tangent when
 * absent.
 * Parameter elbow: Where the elbow lies, which `arm` lays the effector from;
 * natural when absent.
 * Returns: The reader of the goal from the posture the region and the heading
 * are read on, the region, the elbow's hint, world, what the effector faces,
 * when the lay needs it, with `reach`, the elbow's place, world, and, with
 * `upright`, how far the vessel leans toward the region, degrees (`lie`;
 * upright when absent).
 */
export function prepareHumanTouchLaidRest(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  effector: IAutoMovieMotionHumanTouchEffector.IEffector,
  tangent: IAutoMovieMotionHumanTouchForm.Tangent,
  along: IAutoMovieMotionHumanTouch.ITouch["lay"] = "tangent",
  elbow?: IAutoMovieMotionHumanTouch.ITouch["elbow"],
): (
  posture: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw">,
  place: Pick<IAutoMovieMotionHumanTarget.IPlace, "point" | "normal">,
  hint: IAutoMovieVector3,
  facing?: IAutoMovieVector3,
  from?: IAutoMovieVector3,
  lean?: number,
) => IAutoMovieHumanLimbGoal {
  const travelOf: ReturnType<typeof prepareHumanTouchFormTangent> =
    prepareHumanTouchFormTangent(tangent, side);
  const pad: number = prepareHumanTouchEffectorPad(body, side)(effector);
  const lie: ReturnType<typeof prepareHumanTouchLaidLie> =
    prepareHumanTouchLaidLie(body, side, along, elbow);
  const goal: ReturnType<typeof prepareHumanTouchEffectorGoal> =
    prepareHumanTouchEffectorGoal(body, side, effector, along === "reach");
  return (
    posture: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw">,
    place: Pick<IAutoMovieMotionHumanTarget.IPlace, "point" | "normal">,
    hint: IAutoMovieVector3,
    facing?: IAutoMovieVector3,
    from?: IAutoMovieVector3,
    lean?: number,
  ): IAutoMovieHumanLimbGoal => {
    const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      place.normal,
    );
    const [faced, lying]: [IAutoMovieVector3, IAutoMovieVector3] = lie(
      posture,
      place.point,
      normal,
      travelOf(normal, posture.yaw),
      facing,
      from,
      lean,
    );
    return goal(
      AutoMovieEngineVector3.add(
        place.point,
        AutoMovieEngineVector3.scale(normal, pad),
      ),
      faced,
      lying,
      hint,
    );
  };
}
