import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ITraced } from "./ITraced";

/**
 * A traced path's distinct points at both sizes a pass can be drawn at, each
 * as a goal on the path's frame: the goals the act's lean keeps within reach.
 */
export function pointsOf(trace: ITraced): IAutoMovieMotionHumanEffectorGoal[] {
  const out: IAutoMovieMotionHumanEffectorGoal[] = [];
  trace.points.forEach((point: IAutoMovieVector3, index: number): void => {
    if (
      trace.points
        .slice(0, index)
        .some(
          (earlier: IAutoMovieVector3): boolean =>
            earlier.x === point.x && earlier.y === point.y && earlier.z === point.z,
        )
    )
      return;
    out.push({
      effector: trace.effector,
      target: {
        type: "offset",
        of: trace.frame,
        transform: {
          position: point,
          rotation: AutoMovieEngineQuaternion.identity(),
        },
      },
    });
  });
  return out;
}
