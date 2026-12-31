import type {
  AutoMoviePhysicsSurfaceCrossing,
  AutoMoviePhysicsSurfaceGap,
} from "@automovie/physics";

import { COLLISION_TOLERANCE } from "../collision-inspection/COLLISION_TOLERANCE";
import type { ICollisionPartSurface } from "../collision-inspection/ICollisionPartSurface";
import type { ILayerState } from "./ILayerState";
import type { MotionWayReader } from "./MotionWayReader";
import type { StrayingReader } from "./StrayingReader";

/**
 * The surfaces of a pair at both ends of a span, as physics asks for them.
 *
 * @param read Gives the whole surface of a part, or `null` for one that it cannot give.
 * @param join Gives the way between its two ends.
 * @param strays Tells how far a part strays between them.
 * @returns `null` where one of the four is missing.
 */
export function readPairTravel(
  first: ILayerState,
  last: ILayerState,
  [a, b]: readonly [string, string],
  read: (
    part: ICollisionPartSurface | undefined,
  ) => AutoMoviePhysicsSurfaceCrossing.ISurface | null,
  join: MotionWayReader,
  strays: StrayingReader,
): AutoMoviePhysicsSurfaceGap.ITravel | null {
  function way(id: string): AutoMoviePhysicsSurfaceGap.IWay | null {
    const from: AutoMoviePhysicsSurfaceCrossing.ISurface | null =
      read(first.collected.surfaces.get(id));
    if (from === null) return null;
    const to: AutoMoviePhysicsSurfaceCrossing.ISurface | null =
      read(last.collected.surfaces.get(id));
    return to === null ? null : join(from, to, strays(first, last, id));
  }
  const one: AutoMoviePhysicsSurfaceGap.IWay | null = way(a);
  if (one === null) return null;
  const other: AutoMoviePhysicsSurfaceGap.IWay | null = way(b);
  return other === null ? null : { a: one, b: other, tolerance: COLLISION_TOLERANCE };
}
