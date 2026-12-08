import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareReadPreparedRotation } from "../../prepared-track-sampling/prepareReadPreparedRotation";
import { prepareHumanCurve } from "../prepareHumanCurve";
import type { IFitError as IPrepareStepOverFitError } from "./IFitError";
import type { IGoal as IPrepareStepOverGoal } from "./IGoal";
import type { IKey as IPrepareStepOverKey } from "./IKey";
import type { Joint as PrepareStepOverJoint } from "./Joint";
import { angles as prepareStepOverAngles } from "./angles";
import { goal as prepareStepOverGoal } from "./goal";
import { positionError as prepareStepOverPositionError } from "./positionError";
import { prepareVector as prepareStepOverPrepareVector } from "./prepareVector";
import { rotationKeys as prepareStepOverRotationKeys } from "./rotationKeys";

/** Prepare a foot's fit error against its keyed ankle, attitude and toes. */
export function prepareFootRead(
  keys: readonly IPrepareStepOverKey[],
  side: AutoMovieHumanSide,
): (t: number, posture: IAutoMovieMotionHumanPosture, terms?: IPrepareStepOverFitError[]) => number {
  const position: (t: number) => IAutoMovieVector3 =
    prepareStepOverPrepareVector(
      keys,
      (p) => prepareStepOverGoal(p, side).point,
    );
  const rotation: (t: number) => IAutoMovieQuaternion = prepareReadPreparedRotation(
    prepareHumanCurve({
      type: "rotation",
      keys: prepareStepOverRotationKeys(
        keys,
        (p) => prepareStepOverGoal(p, side).rotation,
      ),
    }),
  );
  const bone: PrepareStepOverJoint = `${side}Toes`;
  const toes: (t: number) => IAutoMovieVector3 = prepareStepOverPrepareVector(
    keys,
    (p) => prepareStepOverAngles(p, bone),
  );
  return (t: number, posture: IAutoMovieMotionHumanPosture, terms?: IPrepareStepOverFitError[]): number => {
    const limb: IPrepareStepOverGoal = prepareStepOverGoal(posture, side);
    const ankle: number = prepareStepOverPositionError(position(t), limb.point);
    const attitude: number = (AutoMovieEngineQuaternion.angle(rotation(t), limb.rotation) * 180) /
      Math.PI / AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE;
    const authored: IAutoMovieVector3 = prepareStepOverAngles(posture, bone);
    const fitted: IAutoMovieVector3 = toes(t);
    const digits: number = AutoMovieEngineVector3.distance(fitted, authored) /
      AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE;
    terms?.push(
      { part: `${side} ankle position`, ratio: ankle },
      { part: `${side} foot attitude`, ratio: attitude },
      {
        part: `${side} toes`,
        ratio: digits,
        toeSide: side,
        detail: `, curve ${fitted.x.toFixed(3)} deg, path ${authored.x.toFixed(3)} deg`,
      },
    );
    return Math.max(ankle, attitude, digits);
  };
}
