import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import type { IPrepareHumanFreeCurveFitLeg as ILeg } from "./IPrepareHumanFreeCurveFitLeg";
import type { IPrepareHumanFreeCurveFitObserved as IObserved } from "./IPrepareHumanFreeCurveFitObserved";
import { prepareHumanPosturePreparationSource } from "./prepareHumanPosturePreparationSource";

export function prepareHumanFreeCurveFitObserved(
  body: IAutoMovieMotionHumanBody,
  legs: readonly ILeg[],
): IObserved {
  const names: readonly AutoMovieHumanoidBone[] = legs.flatMap(
    (leg: ILeg): readonly AutoMovieHumanoidBone[] => leg.names,
  );
  return {
    names,
    read: preparePoseBones(body, names),
    source: prepareHumanPosturePreparationSource(body, names),
  };
}
