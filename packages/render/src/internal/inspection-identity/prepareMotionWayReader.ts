import {
  type AutoMoviePhysicsSurfaceCrossing,
  AutoMoviePhysicsSurfaceGap,
} from "@automovie/physics";

import type { MotionWayReader } from "./MotionWayReader";

/** Keep the way of each surface for the pairs of one observation. */
export function prepareMotionWayReader(): MotionWayReader {
  const ways: Map<
    AutoMoviePhysicsSurfaceCrossing.ISurface,
    Map<AutoMoviePhysicsSurfaceCrossing.ISurface, AutoMoviePhysicsSurfaceGap.IWay>
  > = new Map();
  return (from, to): AutoMoviePhysicsSurfaceGap.IWay => {
    let ends: Map<AutoMoviePhysicsSurfaceCrossing.ISurface, AutoMoviePhysicsSurfaceGap.IWay> | undefined =
      ways.get(from);
    if (ends === undefined) ways.set(from, (ends = new Map()));
    let way: AutoMoviePhysicsSurfaceGap.IWay | undefined = ends.get(to);
    if (way === undefined) ends.set(to, (way = AutoMoviePhysicsSurfaceGap.prepareWay({ from, to })));
    return way;
  };
}
