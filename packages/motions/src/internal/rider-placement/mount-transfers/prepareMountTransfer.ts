import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { preparePrepareMountTransferRestrict } from "./preparePrepareMountTransferRestrict";

/**
 * Closest point to the preferred root in the intersection of two leg reaches.
 */
export function prepareMountTransfer(
  reach: number,
): (
  preferred: IAutoMovieVector3,
  near: IAutoMovieVector3,
  far: IAutoMovieVector3,
) => IAutoMovieVector3 | undefined {
  return (
    preferred: IAutoMovieVector3,
    near: IAutoMovieVector3,
    far: IAutoMovieVector3,
  ): IAutoMovieVector3 | undefined => {
    const between = AutoMovieCoreVector3.subtract(far, near);
    const distance = AutoMovieCoreVector3.length(between);
    if (distance > 2 * reach) return undefined;
    const onNear = preparePrepareMountTransferRestrict(near, reach)(preferred);
    if (
      AutoMovieCoreVector3.distance(onNear, far) <= reach ||
      distance === 0
    )
      return onNear;
    const onFar = preparePrepareMountTransferRestrict(far, reach)(preferred);
    if (AutoMovieCoreVector3.distance(onFar, near) <= reach) return onFar;

    // Both lengths bind. The two spheres meet in a circle in their bisector.
    const centre = AutoMovieCoreVector3.prepareLerp(near, far)(0.5);
    const normal = AutoMovieCoreVector3.scale(between, 1 / distance);
    const away = AutoMovieCoreVector3.subtract(preferred, centre);
    const inPlane = AutoMovieCoreVector3.subtract(
      away,
      AutoMovieCoreVector3.scale(
        normal,
        AutoMovieCoreVector3.dot(away, normal),
      ),
    );
    return preparePrepareMountTransferRestrict(
      centre,
      Math.sqrt(Math.max(0, (reach - distance / 2) * (reach + distance / 2))),
    )(AutoMovieCoreVector3.add(centre, inPlane));
  };
}
