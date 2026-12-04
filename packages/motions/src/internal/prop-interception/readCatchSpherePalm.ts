import type { AutoMovieHumanSide, IAutoMovieMotionHumanBody } from "@automovie/interface";

export function readCatchSpherePalm(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): IAutoMovieMotionHumanBody["surfaces"]["sockets"]["palmLeft"] {
  return body.surfaces.sockets[side === "left" ? "palmLeft" : "palmRight"];
}
