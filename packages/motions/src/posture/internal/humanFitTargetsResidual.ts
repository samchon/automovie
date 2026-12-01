import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanBodyFitTypes } from "@automovie/interface";
import type { IHumanFitTargetsReading } from "./IHumanFitTargetsReading";
import { humanFitTargetsTilt } from "./humanFitTargetsTilt";
import { humanFitTargetsTurn } from "./humanFitTargetsTurn";
import type { IHumanFitTargetsFrame } from "./IHumanFitTargetsFrame";
import { humanFitTargetsFrame } from "./humanFitTargetsFrame";
import { humanFitTargetsError } from "./humanFitTargetsError";
import { HUMAN_FIT_TARGETS_ZERO } from "./HUMAN_FIT_TARGETS_ZERO";

/*
 * Actual distance to the target centre and orientation error.
 * Parameter target: The goal.
 * Parameter r: The current body reading.
 * Parameter k: Its index.
 * Returns: Point distance in millimetres, without subtracting its physical
 * radius, and turn in degrees.
 */
export function humanFitTargetsResidual(
  target: IAutoMovieMotionHumanBodyFitTypes.ITarget,
  r: IHumanFitTargetsReading,
  k: number,
): IResidualResult {
  const at: IHumanFitTargetsFrame = humanFitTargetsFrame(target, r, k);
  return {
    point: AutoMovieEngineVector3.length(humanFitTargetsError(target, at.point)) * 1000,
    turn:
      (AutoMovieEngineVector3.length(
        target.rotation !== undefined
          ? humanFitTargetsTurn(target.rotation, at.turn)
          : target.normal !== undefined
            ? humanFitTargetsTilt(target, at.turn)
            : HUMAN_FIT_TARGETS_ZERO,
      ) *
        180) /
      Math.PI,
  };
}

type IResidualResult = { point: number; turn: number };
