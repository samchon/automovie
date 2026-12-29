import { AutoMovieGeometryMath, AutoMovieGeometrySeparationOperations } from "@automovie/geometry";

import type { IClearanceSolid } from "./IClearanceSolid";
import type { IClearanceWorkspace } from "./IClearanceWorkspace";
import type { ISurfaceFrontier } from "./ISurfaceFrontier";
import type { ISurfaceWitness } from "./ISurfaceWitness";
import { centreDifference } from "./centreDifference";
import { copyReadout } from "./copyReadout";
import { readGroundDistance } from "./readGroundDistance";
import { readReliefDistance } from "./readReliefDistance";
import { readSurfaceDistance } from "./readSurfaceDistance";
import { readWithinConvex } from "./readWithinConvex";
import { turnDirection } from "./turnDirection";
import { turnReadout } from "./turnReadout";
import { upperSum } from "./upperSum";

/**
 * Read the distance of one solid from one other, or with `inside` what is left from A
 * to the wall of B.
 *
 * @param atA First number of A's link in `places`.
 * @param work Its `trial` receives the reading.
 * @param widerThan For containment, a wall that leaves this much or less need only report that bound.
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
    readonly tolerance?: number;
  },
  widerThan: number = -Infinity,
  skipBall: boolean = false,
): boolean {
  const { trial, found } = work;
  work.sphereCorner = -1;
  const spherePair: boolean =
    type === "apart" &&
    a.type === "convex" &&
    b.type === "convex" &&
    a.corners.count === 1 &&
    b.corners.count === 1 &&
    a.corners.disc === null &&
    b.corners.disc === null;
  if (type === "apart" && !skipBall && within !== Infinity && isBeyond(a, atA, b, atB, places, within, work, spherePair))
    return false;
  if (a.type === "convex" && b.type === "convex" && type === "apart") {
    const { separation } = work;
    const known: Set<IClearanceSolid> | undefined = work.overlaps.get(a);
    const met: boolean = known !== undefined && known.has(b);
    const separated: boolean =
      AutoMovieGeometrySeparationOperations.separateCores(
        a.corners,
        places,
        atA,
        b.corners,
        places,
        atB,
        within,
        separation,
        found,
        met,
      );
    // A rejected pair still supplies its certified lower bound to the
    // interval proof, even though no surface witness was requested.
    if (spherePair) {
      trial.near = separation.sphere.near;
      trial.far = separation.sphere.far;
      trial.distance = separation.sphere.distance;
      if (!a.spread && !b.spread && !a.enclosure && !b.enclosure)
        work.sphereCorner = 0;
    }
    if (!separated) return false;
    const meets: boolean = found.distance + a.corners.radius + b.corners.radius <
      0;
    if (meets !== met) {
      if (meets) {
        // A changing shape can belong to this pose alone.
        if (known !== undefined && work.overlaps.has(b)) known.add(b);
      } else known!.delete(b);
    }
    if (!spherePair) {
      trial.near = found.distance;
      trial.far = found.distance;
    }
    if (a.spread !== 0 || b.spread !== 0)
      trial.far = upperSum(upperSum(trial.far, a.spread), b.spread);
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
      widerThan,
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

/**
 * Whether the balls around two solids alone prove them that far apart.
 *
 * A ground may go on below its triangles, so no ball holds it.
 */
function isBeyond(
  a: IClearanceSolid,
  atA: number,
  b: IClearanceSolid,
  atB: number,
  places: Float64Array,
  within: number,
  { point, way, trial }: IClearanceWorkspace,
  spherePair: boolean,
): boolean {
  if (
    a.solid.kind === "terrain" ||
    a.type === "ground" ||
    b.solid.kind === "terrain" ||
    b.type === "ground"
  )
    return false;
  const apart = upperSum(upperSum(within, a.corners.reach), b.corners.reach);
  if (!spherePair && apart <= 0) return true;
  if (apart === Infinity) return false;
  const first = a.corners.centre;
  const second = b.corners.centre;
  turnDirection(places, atA, 1, first[0]!, first[1]!, first[2]!, point);
  turnDirection(places, atB, 1, second[0]!, second[1]!, second[2]!, way);
  // As shares of the limit, so that no square leaves the numbers in any unit.
  const dx = centreDifference(places[atA]!, places[atB]!, point[0]!, way[0]!);
  const dy = centreDifference(places[atA + 1]!, places[atB + 1]!, point[1]!, way[1]!);
  const dz = centreDifference(places[atA + 2]!, places[atB + 2]!, point[2]!, way[2]!);
  if (spherePair) {
    // A compound link can rule out individual balls before reading their
    // vertices. Include turn and translation error in the lower bound.
    AutoMovieGeometrySeparationOperations.boundSphereSeparation(
      places, atA, places, atB, first, 0, second, 0, a.corners.reach, b.corners.reach,
      trial, AutoMovieGeometryMath.hypot(dx, dy, dz),
    );
    return trial.near >= within;
  }
  const x = dx / apart, y = dy / apart, z = dz / apart;
  // Each scaled square contains the rounding of a difference and a
  // division twice, then a product and at most two additions. At the
  // boundary let the actual solids decide, including an exact tie.
  return x * x + y * y + z * z > 1 + 16 * Number.EPSILON;
}
