import type { IClearanceConvex } from "./IClearanceConvex";
import type { IClearanceReadout } from "./IClearanceReadout";
import type { IClearanceSurface } from "./IClearanceSurface";
import type { IClearanceWorkspace } from "./IClearanceWorkspace";
import { carryPoint } from "./carryPoint";
import { copyReadout } from "./copyReadout";
import { insideSurface } from "./insideSurface";
import { placePoint } from "./placePoint";
import { readMargin } from "./readMargin";
import { readSurfaceSpot } from "./readSurfaceSpot";
import { searchSurface } from "./searchSurface";
import { searchSurfaces } from "./searchSurfaces";
import { turnDirection } from "./turnDirection";
import { writeWitness } from "./writeWitness";

/** Share of both sizes below which two surfaces count as touching: rounding with six digits to spare. */
const TOUCH: number = 1e-9;

/**
 * Read the distance of a solid A from a surface B, or with `inside` what is left from A
 * to that surface around it.
 *
 * The distance of a volume is that of its points: outward positive, and within the
 * volume negative by the way to the nearest wall. For A it is the least over all points
 * of its corners' hull, less its radius. As long as this hull does not touch the
 * surface it is exact, so a round solid may lie as deep as its radius. Where the hull
 * itself cuts the surface, its corners give a depth that is really there, and the ball
 * around it one that is not passed. Both meet for a ball.
 *
 * An open surface has no inside. Its distance is never below 0 less the radius of A.
 *
 * @returns Whether they are nearer than `within`.
 */
export function readSurfaceDistance(
  type: "apart" | "inside",
  a: IClearanceConvex | IClearanceSurface,
  atA: number,
  b: IClearanceSurface,
  atB: number,
  places: Float64Array,
  within: number,
  work: IClearanceWorkspace,
  out: IClearanceReadout,
): boolean {
  const { found, point, spot, way } = work;
  const { corners } = a;
  const { radius } = corners;
  const spread: number = a.type === "convex" ? a.spread : 0;
  const edge: number = TOUCH * (corners.reach + b.corners.reach);
  const touch: number = edge - radius;
  // Whether the hull cuts the surface has to be known however deep a pair may lie. So the
  // search reaches past a touch, or two flat solids in each other would not be looked at.
  const limit: number = Math.max(within, touch + edge);
  const least: number = a.type === "convex"
    ? searchSurface(a.corners, atA, b.tree, atB, places, limit, touch, work)
    : searchSurfaces(a.tree, atA, b.tree, atB, places, limit, touch, work);
  const cut: boolean = least <= touch;
  let wrong: boolean = cut;
  if (!cut && b.solid.closed) {
    carryPoint(places, atA, corners.vertices, 0, atB, point);
    wrong = insideSurface(b.tree, point[0]!, point[1]!, point[2]!) !== (type === "inside");
  }
  // One surface may also lie within the other one the other way round.
  if (!wrong && type === "apart" && a.type === "surface" && a.solid.closed) {
    carryPoint(places, atB, b.corners.vertices, 0, atA, point);
    wrong = insideSurface(a.tree, point[0]!, point[1]!, point[2]!);
  }
  if (!wrong && least === Infinity) return false;
  out.near = Math.max(least, -radius);
  out.far = out.near + spread;
  copyReadout(found, out);
  if (!wrong || (!b.solid.closed && !(a.type === "surface" && a.solid.closed))) return out.near < within;

  // The corners of A in the volume of B.
  const sign: 1 | -1 = type === "inside" ? -1 : 1;
  if (!cut) out.far = Infinity;
  if (b.solid.closed) {
    carryPoint(places, atA, corners.centre, 0, atB, point);
    out.near = sign * readSurfaceSpot(b, point, work) - corners.reach;
    for (let at: number = 0; at < 3 * corners.count; at += 3) {
      carryPoint(places, atA, corners.vertices, at, atB, point);
      const distance: number = sign * readSurfaceSpot(b, point, work) - radius;
      if (distance + spread >= out.far) continue;
      out.far = distance + spread;
      placePoint(places, atA, corners.vertices, at, point);
      turnDirection(places, atB, 1, sign * spot[4]!, sign * spot[5]!, sign * spot[6]!, way);
      writeWitness(point, way, radius, distance, out);
    }
  }
  // The corners of B in the volume of A. A point or a line with a radius has no more than was read.
  if (type === "apart" && (a.type === "convex" ? a.corners.faces.length > 0 : a.solid.closed)) {
    carryPoint(places, atB, b.corners.centre, 0, atA, point);
    out.near = Math.min(b.solid.closed ? out.near : 0, outOfA() - b.corners.reach);
    for (let at: number = 0; at < 3 * b.corners.count; at += 3) {
      carryPoint(places, atB, b.corners.vertices, at, atA, point);
      const distance: number = outOfA();
      if (distance >= 0 || distance + spread >= out.far) continue;
      out.far = distance + spread;
      if (a.type === "convex") turnDirection(places, atA, 1, spot[1]!, spot[2]!, spot[3]!, way);
      else turnDirection(places, atA, 1, -spot[4]!, -spot[5]!, -spot[6]!, way);
      placePoint(places, atB, b.corners.vertices, at, point);
      writeWitness(point, way, -distance, distance, out);
    }
  }
  out.near = Math.min(out.near, out.far);
  return out.near < within;

  function outOfA(): number {
    return a.type === "convex" ? -readMargin(a, point, spot) : readSurfaceSpot(a, point, work);
  }
}
