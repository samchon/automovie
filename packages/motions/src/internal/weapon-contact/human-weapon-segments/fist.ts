import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieEngineVector3 } from "@automovie/engine";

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
  const length: number = AutoMovieEngineVector3.length(reach);
  return AutoMovieEngineVector3.scale(
    reach,
    Math.max(0, length - body.measure.forearmRadius) / Math.max(1e-9, length),
  );
}
