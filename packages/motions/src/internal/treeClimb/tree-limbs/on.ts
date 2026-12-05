import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IBranch as ITreeLimbsBranch } from "./IBranch";

/**
 * A branch's axis point a distance out from the trunk face, lifted by a share
 * of its radius.
 *
 * @param branch The branch.
 * @param out Metres from the trunk face.
 * @param lift Radii above the axis: 0 for a grip, 1 for a foot on top.
 * @returns The point, world metres.
 */
export function on(
  branch: ITreeLimbsBranch,
  out: number,
  lift: number,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.add(
    AutoMovieEngineVector3.add(
      branch.root,
      AutoMovieEngineVector3.scale(
        branch.direction,
        Math.min(branch.length, out),
      ),
    ),
    { x: 0, y: lift * branch.radius, z: 0 },
  );
}
