import { AutoMovieGeometrySeparationOperations } from "@automovie/geometry";

import type { IClearanceSolid } from "./IClearanceSolid";
import type { IClearanceWorkspace } from "./IClearanceWorkspace";
import type { ISurfaceFrontier } from "./ISurfaceFrontier";
import type { ISurfaceWitness } from "./ISurfaceWitness";
import { copyReadout } from "./copyReadout";
import { readGroundDistance } from "./readGroundDistance";
import { readReliefDistance } from "./readReliefDistance";
import { readSurfaceDistance } from "./readSurfaceDistance";
import { readWithinConvex } from "./readWithinConvex";
import { turnReadout } from "./turnReadout";

/**
 * Read the distance of one solid from one other, or with `inside` what is left from A
 * to the wall of B.
 *
 * @param atA First number of A's link in `places`.
 * @param work Its `trial` receives the reading.
 * @returns Whether they are nearer than `within`. Only then is the reading whole.
 */
export function readSolidDistance(
  type: "apart" | "inside",
  a: IClearanceSolid,
  atA: number,
  b: IClearanceSolid,
  atB: number,
  places: Float64Array,
  within: number,
  work: IClearanceWorkspace,
  surfaceOptions?: {
    readonly outsideProven?: boolean;
    readonly refineNear?: boolean;
    readonly frontier?: ISurfaceFrontier | undefined;
    readonly witness?: ISurfaceWitness | undefined;
  },
): boolean {
  const { trial, found } = work;
  if (a.type === "convex" && b.type === "convex" && type === "apart") {
    if (
      !AutoMovieGeometrySeparationOperations.separateCores(a.corners, places, atA, b.corners, places, atB, within, work.separation, found)
    )
      return false;
    trial.near = found.distance;
    trial.far = trial.near + a.spread + b.spread;
    copyReadout(found, trial);
    return true;
  }
  if (a.type !== "ground" && b.type === "convex" && type === "inside") {
    readWithinConvex(
      a.corners,
      a.type === "convex" ? a.spread : 0,
      atA,
      b,
      atB,
      places,
      work,
      trial,
    );
    return trial.near < within;
  }
  if (a.type !== "ground" && b.type === "surface" && b.solid.kind === "terrain")
    return readReliefDistance(a, atA, b, places, within, work, trial);
  if (a.type === "surface" && a.solid.kind === "terrain" && b.type !== "ground")
    return turned(readReliefDistance(b, atB, a, places, within, work, trial));
  if (a.type !== "ground" && b.type === "surface")
    return readSurfaceDistance(type, a, atA, b, atB, places, within, work, trial, surfaceOptions);
  if (a.type === "surface" && b.type === "convex")
    return turned(readSurfaceDistance(type, b, atB, a, atA, places, within, work, trial, surfaceOptions));
  if (a.type !== "ground" && b.type === "ground")
    return readGroundDistance(a.corners, a.type === "convex" ? a.spread : 0, atA, b, places, within, work, trial);
  if (a.type === "ground" && b.type !== "ground")
    return turned(readGroundDistance(b.corners, b.type === "convex" ? b.spread : 0, atB, a, places, within, work, trial));
  return false;

  function turned(nearer: boolean): boolean {
    turnReadout(trial);
    return nearer;
  }
}
