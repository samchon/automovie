import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanTarget,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  assembleHumanArmTarget,
} from "../../internal/arm-targeting/assembleHumanArmTarget";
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
 * Prepare fixed body/hand/surface/shape/options for changing world places.
 * Every query reads its actual point, normal, optional forward and current
 * posture; one original alignment and actual bend/preset are evaluated. The
 * same lazy wrist feeds default Bend and the final shared goal assembler,
 * retaining preset-before-placement admission. No changing target or fitted
 * answer is reused. Only fixed hand geometry/options survive across requests;
 * mutable goal contact payloads are fresh and the per-query wrist reader
 * never escapes in the returned goal.
 */
export function prepareHumanHandGoal(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  options: Omit<IAutoMovieMotionHumanTarget.IHand, "curl"> = {},
): (
  posture: IPosture,
  place: Pick<
    IAutoMovieMotionHumanTarget.IPlace,
    HumanHandTargetPrepareGoalPlaceResult
  >,
  forward?: IAutoMovieVector3,
) => IAutoMovieHumanLimbGoal {
  const fixed: IAutoMovieMotionHumanTarget.IHand = structuredClone(options);
  const surface: IAutoMovieMotionHumanHand.Surface = fixed.surface ?? "palm";
  const shape: IAutoMovieMotionHumanHand.Shape = fixed.shape ?? "relaxed";
  const local: IAutoMovieMotionHumanHand.IFrame = structuredClone(
    HumanHand.prepareOffset(body, side, surface, shape)(),
  );
  const orient: ReturnType<typeof prepareOriented> = prepareOriented(
    prepareHumanHandAlignment(local),
  );
  const wrist: ReturnType<typeof preparePlaceHumanHandSurface> =
    preparePlaceHumanHandSurface(local.point);
  // Each goal carries its own copy of the contact; a contact shorter than
  // 1e-9 metres is absent.
  const hasContact: boolean =
    AutoMovieEngineVector3.length(local.point) >= 1e-9;
  const assemble: ReturnType<typeof prepareAssembleHumanHandTarget> =
    prepareAssembleHumanHandTarget(body, side, fixed, surface, shape);
  return (
    posture: IPosture,
    place: Pick<
      IAutoMovieMotionHumanTarget.IPlace,
      HumanHandTargetPrepareGoalPlace
    >,
    forward?: IAutoMovieVector3,
  ): IAutoMovieHumanLimbGoal => {
    const normal: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.normalize(place.normal),
      -1,
    );
    const rotation: IAutoMovieQuaternion = orient(
      posture,
      normal,
      forward ?? fixed.forward,
    );
    const placed: IAutoMovieMotionHumanHand.IWrist = wrist(
      place.point,
      rotation,
    );
    const current: IAutoMovieMotionHumanArmTarget.ITarget = assemble(
      posture,
      place.point,
      rotation,
      (): IAutoMovieVector3 => placed.point,
    );
    return assembleHumanArmTarget(
      placed,
      current.bend,
      { ...local.point },
      hasContact,
    );
  };
}

/*
 * The alternatives of `HumanHandTargetPrepareGoalPlace`'s site.
 */
type HumanHandTargetPrepareGoalPlace = "point" | "normal";

/*
 * The alternatives of `HumanHandTargetPrepareGoalPlaceResult`'s site.
 */
type HumanHandTargetPrepareGoalPlaceResult = "point" | "normal";
