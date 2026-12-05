import type {
  IAutoMovieMotionHumanSupportCarry,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A carry that leaves everything where it is.
 */
export function prepareStillStairsCarry(): IAutoMovieMotionHumanSupportCarry.ICarry {
  return {
    point: (p: IAutoMovieVector3): IAutoMovieVector3 => p,
    turn: { x: 0, y: 0, z: 0, w: 1 },
    yaw: 0,
  };
}
