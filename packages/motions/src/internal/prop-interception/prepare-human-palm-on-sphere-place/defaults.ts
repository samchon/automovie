import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanPalmOnSphereAxes } from "../IHumanPalmOnSphereAxes";

/**
 * The default turns of a contact direction: across the fingers, then along
 * them, each square to the direction.
 */
export function defaults(
  outward: IAutoMovieVector3,
  forward: IAutoMovieVector3,
): IHumanPalmOnSphereAxes {
  const along: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(
      forward,
      AutoMovieEngineVector3.scale(
        outward,
        AutoMovieEngineVector3.dot(forward, outward),
      ),
    ),
  );
  return {
    first: AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.cross(outward, along),
    ),
    second: along,
  };
}
