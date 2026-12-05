import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanFoot, IAutoMovieVector3 } from "@automovie/interface";

/** Translate a foot along the supplied horizontal line while keeping its orientation. */
export function translateStrikingFoot(
  foot: IAutoMovieMotionHumanFoot.IPlacement,
  line: IAutoMovieVector3,
  distance: number,
  lift: number,
): IAutoMovieMotionHumanFoot.IPlacement {
  return {
    ankle: AutoMovieEngineVector3.add(foot.ankle, {
      x: line.x * distance,
      y: lift,
      z: line.z * distance,
    }),
    rotation: foot.rotation,
  };
}
