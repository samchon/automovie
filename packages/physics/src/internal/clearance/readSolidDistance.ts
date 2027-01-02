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
 * @param resolve Resolve an admitted core gap for a distance reading or to rank competing witnesses.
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
  resolve: boolean = false,
): boolean {
  const { trial, found } = work;
  work.trialGap = undefined;
  trial.under = 0;
  trial.over = 0;
  if (type === "apart" && !skipBall && within !== Infinity && isBeyond(a, atA, b, atB, places, within, work)) {
    // The upper endpoint for the enclosing balls says nothing about the solids.
    trial.far = Infinity;
    return false;
  }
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
        resolve,
      );
    // A direct rejection can still supply both certified endpoints.
    if (separation.certified) {
      trial.near = separation.sphere.near;
      trial.far = separation.sphere.far;
      trial.distance = separation.sphere.distance;
      if (separated && !a.spread && !b.spread && !a.enclosure && !b.enclosure)
        work.trialGap = separation.exact;
    } else if (!separated) trial.far = Infinity;
    if (!separated) return false;
    const meets: boolean = found.distance + a.corners.radius + b.corners.radius <
      0;
    if (meets !== met) {
      if (meets) {
        // A changing shape can belong to this pose alone.
        if (known !== undefined && work.overlaps.has(b)) known.add(b);
      } else known!.delete(b);
    }
    if (!separation.certified) {
      // Solids are still chosen by the distance that was read. Only the
      // decisions on the gap allow for its error.
      trial.near = found.distance;
      trial.far = found.distance;
      trial.under = separation.under;
      trial.over = separation.over;
    }
    if (a.spread !== 0 || b.spread !== 0)
      trial.far = upperSum(upperSum(trial.far, a.spread), b.spread);
    copyReadout(found, trial);
    // A reversed support search can give zero the opposite sign from
    // the projected normal for the same witness.
    trial.normal.x += 0;
    trial.normal.y += 0;
    trial.normal.z += 0;
    return true;
  }
  if (a.type !== "ground" && b.type === "convex" && type === "inside") {
    readWithinConvex(
      a,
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
    return readReliefDistance(a, atA, b, places, within, work, trial, resolve);
  if (a.type === "surface" && a.solid.kind === "terrain" && b.type !== "ground")
    return turned(readReliefDistance(b, atB, a, places, within, work, trial, resolve));
  if (a.type !== "ground" && b.type === "surface")
    return readSurfaceDistance(type, a, atA, b, atB, places, within, work, trial, surfaceOptions, resolve);
  if (a.type === "surface" && b.type === "convex")
    return turned(readSurfaceDistance(type, b, atB, a, atA, places, within, work, trial, surfaceOptions, resolve));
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
): boolean {
  if (
    a.solid.kind === "terrain" ||
    a.type === "ground" ||
    b.solid.kind === "terrain" ||
    b.type === "ground"
  )
    return false;
  const left = a.corners, right = b.corners;
  const apart = upperSum(upperSum(within, left.reach), right.reach);
  if (apart === Infinity) return false;
  const hasSphere = (a.type === "convex" && left.count === 1 && a.corners.disc === null) ||
    (b.type === "convex" && right.count === 1 && b.corners.disc === null);
  if (!hasSphere && apart <= 0) return true;
  const first = left.centre, second = right.centre;
  turnDirection(places, atA, 1, first[0]!, first[1]!, first[2]!, point);
  turnDirection(places, atB, 1, second[0]!, second[1]!, second[2]!, way);
  const dx = centreDifference(places[atA]!, places[atB]!, point[0]!, way[0]!);
  const dy = centreDifference(places[atA + 1]!, places[atB + 1]!, point[1]!, way[1]!);
  const dz = centreDifference(places[atA + 2]!, places[atB + 2]!, point[2]!, way[2]!);
  if (hasSphere || left.local || right.local) {
    // A compound link can rule out individual balls before reading their
    // vertices. Include turn and translation error in the lower bound.
    AutoMovieGeometrySeparationOperations.boundSphereSeparation(
      places, atA, places, atB, first, 0, second, 0, left.reach, right.reach,
      trial, AutoMovieGeometryMath.hypot(dx, dy, dz),
    );
    return trial.near >= within;
  }
  // As shares of the limit, so that no square leaves the numbers in any unit.
  const x = dx / apart, y = dy / apart, z = dz / apart;
  // Each scaled square contains the rounding of a difference and a
  // division twice, then a product and at most two additions. At the
  // boundary let the actual solids decide, including an exact tie.
  return x * x + y * y + z * z > 1 + 16 * Number.EPSILON;
}
