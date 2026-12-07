import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

/** The catching hand's palm socket. */
export function readCatchSpherePalm(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): IAutoMovieMotionHumanBody["surfaces"]["sockets"]["palmLeft"] {
  return body.surfaces.sockets[side === "left" ? "palmLeft" : "palmRight"];
}
