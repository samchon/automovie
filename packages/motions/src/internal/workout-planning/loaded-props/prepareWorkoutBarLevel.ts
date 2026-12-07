import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFramePoint } from "../../reference-frames/prepareHumanFramePoint";
import type { IWorkoutBarLevel } from "./IWorkoutBarLevel";

/**
 * Prepare the wrist frame for a bar held level in one hand.
 *
 * Yaw is in degrees. If the forearm runs along the bar, the knuckles point
 * down.
 */
export function prepareWorkoutBarLevel(
  side: AutoMovieHumanSide,
): (yaw: number, forearm: IAutoMovieVector3) => IWorkoutBarLevel {
  const sign: number = side === "right" ? 1 : -1;
  return (yaw: number, forearm: IAutoMovieVector3): IWorkoutBarLevel => {
    const across: IAutoMovieVector3 = prepareHumanFramePoint({
      origin: { x: 0, y: 0, z: 0 },
      yaw,
    })({ x: sign, y: 0, z: 0 });
    const square: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      forearm,
      AutoMovieEngineVector3.scale(
        across,
        AutoMovieEngineVector3.dot(forearm, across),
      ),
    );
    return {
      across,
      forward:
        AutoMovieEngineVector3.length(square) > 1e-6
          ? AutoMovieEngineVector3.normalize(square)
          : { x: 0, y: -1, z: 0 },
    };
  };
}
