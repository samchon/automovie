import type { AutoMovieHumanSide, IAutoMovieMotionHumanArmTarget, IAutoMovieMotionHumanBody, IAutoMovieMotionHumanHand, IAutoMovieMotionHumanTarget, IAutoMovieQuaternion, IAutoMovieVector3, IAutoMovieMotionHumanBend } from "@automovie/interface";

import type { prepareHumanArmTargetTarget } from "../../compose/internal/prepareHumanArmTargetTarget";
import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";

/*
 * Assemble a full hand target with its original default or authored elbow.
 */
export function prepareAssembleHumanHandTarget(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  options: IAutoMovieMotionHumanTarget.IHand,
  surface: IAutoMovieMotionHumanHand.Surface,
  shape: IAutoMovieMotionHumanHand.Shape,
  emit?: ITargetEmitter,
): (
  posture: IAutoMovieMotionHumanBend.ISolve["posture"],
  point: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
  wrist: () => IAutoMovieVector3,
) => IAutoMovieMotionHumanArmTarget.ITarget {
  const authored: boolean =
    options.bend !== undefined || options.out !== undefined;
  const curl: Pick<IAutoMovieMotionHumanArmTarget.ITarget, "curl"> =
    options.curl === undefined ? {} : { curl: options.curl };
  return (
    posture: IAutoMovieMotionHumanBend.ISolve["posture"],
    point: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion,
    wrist: () => IAutoMovieVector3,
  ): IAutoMovieMotionHumanArmTarget.ITarget => {
    const bend: IAutoMovieVector3 = authored
      ? AutoMovieMotionHumanBend.arm(
          body,
          posture,
          side,
          options.bend,
          options.out ?? 0,
        )
      : AutoMovieMotionHumanBend.solve({
          body,
          posture,
          side,
          point: wrist(),
          rotation,
          fallback: "hang",
        });
    if (emit !== undefined) return emit({ point, rotation, bend, ...curl });
    return { surface, shape, point, rotation, bend, ...curl };
  };
}

/*
 * Existing surface-offset emitter retained only by the prepared hand owner.
 */
type ITargetEmitter = ReturnType<
  typeof prepareHumanArmTargetTarget
>;
