import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Where on the rail a hand holds for a root.
 */
export function preparePoint(
  center: IAutoMovieVector3,
  along: IAutoMovieVector3,
  level: number,
  end: number,
): (root: IAutoMovieVector3) => IAutoMovieVector3 {
  return (root: IAutoMovieVector3): IAutoMovieVector3 => {
    const z: number =
      ((root.x - center.x) * along.x + (root.z - center.z) * along.z) / level;
    return AutoMovieEngineVector3.add(
      center,
      AutoMovieEngineVector3.scale(along, Math.max(-end, Math.min(end, z))),
    );
  };
}
