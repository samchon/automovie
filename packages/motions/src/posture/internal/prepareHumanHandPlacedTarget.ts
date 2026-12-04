import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanTarget,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanHand } from "./HumanHand";
import type {
  IHumanHandTargetPosture as IPosture,
} from "../../internal/hand-kinematics/IHumanHandTargetPosture";
import {
  prepareAssembleHumanHandTarget,
} from "../../internal/hand-kinematics/prepareAssembleHumanHandTarget";
import { prepareHumanHandAlignment } from "../../internal/hand-kinematics/prepareHumanHandAlignment";
import {
  prepareOrientedHumanHandTarget as prepareOriented,
} from "../../internal/hand-kinematics/prepareOrientedHumanHandTarget";
import { preparePlaceHumanHandSurface } from "../../internal/hand-placement/preparePlaceHumanHandSurface";

/*
 * Build the original surface-on-place hand target with one orientation and one
 * actual bend decision; the prepared companion shares fixed geometry.
 */
export function prepareHumanHandPlacedTarget(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  options: IAutoMovieMotionHumanTarget.IHand,
): (
  posture: IPosture,
  place: Pick<IAutoMovieMotionHumanTarget.IPlace, HumanHandTargetPlace>,
) => IAutoMovieMotionHumanArmTarget.ITarget {
  const surface: IAutoMovieMotionHumanHand.Surface = options.surface ?? "palm";
  const shape: IAutoMovieMotionHumanHand.Shape = options.shape ?? "relaxed";
  const local: IAutoMovieMotionHumanHand.IFrame = HumanHand.prepareOffset(
    body,
    side,
    surface,
    shape,
  )();
  const orient: ReturnType<typeof prepareOriented> = prepareOriented(
    prepareHumanHandAlignment(local),
  );
  const wrist: ReturnType<typeof preparePlaceHumanHandSurface> =
    preparePlaceHumanHandSurface(local.point);
  const assemble: ReturnType<typeof prepareAssembleHumanHandTarget> =
    prepareAssembleHumanHandTarget(body, side, options, surface, shape);
  return (
    posture: IPosture,
    place: Pick<IAutoMovieMotionHumanTarget.IPlace, HumanHandTargetPlace>,
  ): IAutoMovieMotionHumanArmTarget.ITarget => {
    const normal: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.normalize(place.normal),
      -1,
    );
    const rotation: IAutoMovieQuaternion = orient(
      posture,
      normal,
      options.forward,
    );
    return assemble(
      posture,
      place.point,
      rotation,
      (): IAutoMovieVector3 => wrist(place.point, rotation).point,
    );
  };
}

/*
 * The alternatives of `HumanHandTargetPlace`'s site.
 */
type HumanHandTargetPlace = "point" | "normal";
