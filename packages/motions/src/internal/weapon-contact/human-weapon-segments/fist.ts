import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A fist's axis end in the hand's frame: one forearm radius behind the knuckles.
 */
export function fist(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): IAutoMovieVector3 {
  const reach: IAutoMovieVector3 =
    side === "left"
      ? body.surfaces.sockets.fistLeft.point
      : body.surfaces.sockets.fistRight.point;
  const length: number = AutoMovieCoreVector3.length(reach);
  return AutoMovieCoreVector3.scale(
    reach,
    Math.max(0, length - body.measure.forearmRadius) / Math.max(1e-9, length),
  );
}
