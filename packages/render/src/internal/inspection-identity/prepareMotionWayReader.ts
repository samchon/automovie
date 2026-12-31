import {
  type AutoMoviePhysicsSurfaceCrossing,
  AutoMoviePhysicsSurfaceGap,
} from "@automovie/physics";

import type { MotionWayReader } from "./MotionWayReader";

/**
 * Keep the way of each surface for the pairs of one observation.
 *
 * A part that stands still has the same two places in every span while its straying differs, so
 * the straying belongs to the key. An unknown one would leave the whole time open and halve every
 * span to the last instant. So its way is left without one, and the caller certifies nothing by it.
 */
export function prepareMotionWayReader(): MotionWayReader {
  const ways: Map<
    AutoMoviePhysicsSurfaceCrossing.ISurface,
    Map<
      AutoMoviePhysicsSurfaceCrossing.ISurface,
      Map<number, AutoMoviePhysicsSurfaceGap.IWay>
    >
  > = new Map();
  return (from, to, straying): AutoMoviePhysicsSurfaceGap.IWay => {
    let ends: Map<
      AutoMoviePhysicsSurfaceCrossing.ISurface,
      Map<number, AutoMoviePhysicsSurfaceGap.IWay>
    > | undefined = ways.get(from);
    if (ends === undefined) ways.set(from, (ends = new Map()));
    let strayed: Map<number, AutoMoviePhysicsSurfaceGap.IWay> | undefined =
      ends.get(to);
    if (strayed === undefined) ends.set(to, (strayed = new Map()));
    let way: AutoMoviePhysicsSurfaceGap.IWay | undefined = strayed.get(straying);
    if (way === undefined)
      strayed.set(
        straying,
        (way = AutoMoviePhysicsSurfaceGap.prepareWay({
          from,
          to,
          ...(straying === Infinity ? {} : { straying }),
        })),
      );
    return way;
  };
}
