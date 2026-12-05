import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanStrikingReach, IAutoMovieVector3 } from "@automovie/interface";

/** Turn the staged chain solution into its bend hint. */
export function readStrikingReachHint(
  root: IAutoMovieVector3,
  solution: IAutoMovieMotionHumanStrikingReach.ISolution,
  bend: IAutoMovieVector3,
  distance: number,
): IAutoMovieVector3 {
  const e1: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(solution.end, root),
  );
  const side: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(
      bend,
      AutoMovieEngineVector3.scale(e1, AutoMovieEngineVector3.dot(bend, e1)),
    ),
  );
  return AutoMovieEngineVector3.add(
    solution.middle,
    AutoMovieEngineVector3.scale(side, distance),
  );
}
