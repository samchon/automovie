import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_FIT_TARGETS_ZERO } from "./HUMAN_FIT_TARGETS_ZERO";
import type { IHumanFitTargetsFrame } from "./IHumanFitTargetsFrame";
import type { IHumanFitTargetsReading } from "./IHumanFitTargetsReading";
import { prepareHumanFitTargetsError } from "./prepareHumanFitTargetsError";
import { prepareHumanFitTargetsFrame } from "./prepareHumanFitTargetsFrame";
import { prepareHumanFitTargetsTilt } from "./prepareHumanFitTargetsTilt";
import { prepareHumanFitTargetsTurn } from "./prepareHumanFitTargetsTurn";

/*
 * Actual distance to the target centre and orientation error.
 * Parameter target: The goal.
 * Parameter k: Its index.
 * Returns: The reader of the point distance in millimetres, without subtracting
 * its physical radius, and turn in degrees, from the current body reading.
 */
export function prepareHumanFitTargetsResidual(
  target: IAutoMovieMotionHumanBodyFitTypes.ITarget,
  k: number,
): (r: IHumanFitTargetsReading) => IResidualResult {
  const frame = prepareHumanFitTargetsFrame(target, k);
  const error = prepareHumanFitTargetsError(target);
  const turned: (turn: IAutoMovieQuaternion) => IAutoMovieVector3 =
    target.rotation !== undefined
      ? prepareHumanFitTargetsTurn(target.rotation)
      : target.normal !== undefined
        ? prepareHumanFitTargetsTilt(target)
        : (): IAutoMovieVector3 => HUMAN_FIT_TARGETS_ZERO;
  return (r: IHumanFitTargetsReading): IResidualResult => {
    const at: IHumanFitTargetsFrame = frame(r);
    return {
      point: AutoMovieEngineVector3.length(error(at.point)) * 1000,
      turn: (AutoMovieEngineVector3.length(turned(at.turn)) * 180) / Math.PI,
    };
  };
}

type IResidualResult = { point: number; turn: number };
