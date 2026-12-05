import { AutoMovieEngineMath, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanScene } from "@automovie/interface";
import { AutoMovieMotionHumanFrame } from "../../../authoring/AutoMovieMotionHumanFrame";

import { FORWARD } from "./FORWARD";

/**
 * The heading, degrees about +Y, from one floor point toward another: the
 * heading of the turn that carries the body's forward onto that direction.
 */
export function heading(
  from: IAutoMovieMotionHumanScene.IPassageRole["hold"],
  to: IAutoMovieMotionHumanScene.IPassageRole["hold"],
): number {
  return AutoMovieMotionHumanFrame.heading(
    AutoMovieEngineMath.rotationBetween(
      FORWARD,
      AutoMovieEngineVector3.subtract(to, from),
    ),
  );
}
