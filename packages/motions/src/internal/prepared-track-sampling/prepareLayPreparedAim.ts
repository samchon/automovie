import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEvaluator,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedAim,
} from "@automovie/interface";

import { prepareTurnAim } from "../motion-compiler/reach/prepareTurnAim";
import { prepareReadPreparedWeight } from "./prepareReadPreparedWeight";

/**
 * Turn a chain of the posture read toward its live input, by the same law that
 * proved its arrival (`prepareTurnAim`) and the track's weight.
 */
export function prepareLayPreparedAim(
  body: IAutoMovieMotionHumanBody,
  track: IAutoMovieMotionHumanPreparedAim,
): (
  t: number,
  inputs: IAutoMovieMotionHumanEvaluator.ISample["inputs"],
  posture: IAutoMovieMotionHumanPosture,
) => IAutoMovieMotionHumanPosture {
  const source: number = track.source!;
  const weight: (t: number) => number = prepareReadPreparedWeight(track);
  const turn: ReturnType<typeof prepareTurnAim> = prepareTurnAim(body, track);
  return (
    t: number,
    inputs: IAutoMovieMotionHumanEvaluator.ISample["inputs"],
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanPosture =>
    turn(posture, inputs[source]!.transform.position, weight(t));
}
