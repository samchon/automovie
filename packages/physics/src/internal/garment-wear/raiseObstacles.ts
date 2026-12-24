import type { IAutoMovieRigSolidMesh } from "@automovie/interface";

import type { IGarmentObstacle } from "./IGarmentObstacle";
import { raiseSurface } from "./raiseSurface";
import { readGarmentNear } from "./readGarmentNear";

/**
 * Raise what a cloth lies on, so that a sheet that touches it has its middle at the clearance of each.
 *
 * @param thickness Metres of the cloth.
 */
export function raiseObstacles(
  obstacles: readonly IGarmentObstacle[],
  thickness: number,
): readonly IAutoMovieRigSolidMesh[] {
  return obstacles.flatMap((obstacle, index) => {
    const raised: IAutoMovieRigSolidMesh | null = raiseSurface(
      obstacle,
      Math.max(0, obstacle.clearance + (readGarmentNear(thickness) - thickness) / 2),
      `${index}`,
    );
    return raised ? [raised] : [];
  });
}
