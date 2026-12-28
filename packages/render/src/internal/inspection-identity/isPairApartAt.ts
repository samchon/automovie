import { type AutoMoviePhysicsSurfaceCrossing, AutoMoviePhysicsSurfaceGap } from "@automovie/physics";

import { readWholeSurface } from "../collision-inspection/readWholeSurface";
import type { ILayerState } from "./ILayerState";
import { isPosedAt } from "./isPosedAt";

/**
 * Whether the drawn surfaces of a pair are proven to have room between them at
 * one instant. False is also the answer when nothing proves it.
 */
export function isPairApartAt(
  state: ILayerState,
  a: string,
  b: string,
): boolean {
  if (!isPosedAt(state, a) || !isPosedAt(state, b)) return false;
  const first: AutoMoviePhysicsSurfaceCrossing.ISurface | null =
    readWholeSurface(state.collected.surfaces.get(a));
  const second: AutoMoviePhysicsSurfaceCrossing.ISurface | null =
    readWholeSurface(state.collected.surfaces.get(b));
  return (
    first !== null &&
    second !== null &&
    AutoMoviePhysicsSurfaceGap.prove({ a: first, b: second }) !== null
  );
}
