import type { IClearanceCorners } from "./IClearanceCorners";
import type { IClearanceGround } from "./IClearanceGround";
import type { IClearanceReadout } from "./IClearanceReadout";
import type { IClearanceWorkspace } from "./IClearanceWorkspace";
import { lowerSum } from "./lowerSum";
import { placePoint } from "./placePoint";
import { planeOffset } from "./planeOffset";
import { readGroundSpot } from "./readGroundSpot";
import { upperSum } from "./upperSum";
import { writeWitness } from "./writeWitness";

/**
 * Read the distance of a solid A from a flat ground.
 *
 * Evaluates relative plane offsets via {@link planeOffset} before pruning so large common
 * world elevations (e.g. `Y = 2^54`) cannot erase a local offset. World coordinates are
 * placed only for rim queries and witness reporting.
 *
 * @param spread Metres by which the corners stand out of A at most.
 * @returns Whether they are nearer than `within`.
 */
export function readGroundDistance(
  corners: IClearanceCorners,
  spread: number,
  atA: number,
  ground: IClearanceGround,
  places: Float64Array,
  within: number,
  { point, spot, way }: IClearanceWorkspace,
  out: IClearanceReadout,
): boolean {
  const { count, vertices, radius, reach, centre } = corners;
  const bounds: Float64Array = way; // reuse workspace 3-slot buffer for [lo, hi] during plane checks
  planeOffset(ground, places, atA, centre[0]!, centre[1]!, centre[2]!, point, bounds);
  const ballHeightLo: number = lowerSum(bounds[0]!, -reach);
  const ballHeightHi: number = bounds[1]!;
  if (ballHeightLo >= within) {
    out.near = ballHeightLo;
    return false;
  }
  let lowLo: number = Infinity;
  let lowHi: number = Infinity;
  let lowest: number = 0;
  for (let at: number = 0; at < 3 * count; at += 3) {
    planeOffset(
      ground,
      places,
      atA,
      vertices[at]!,
      vertices[at + 1]!,
      vertices[at + 2]!,
      point,
      bounds,
    );
    const hLo: number = bounds[0]!;
    if (hLo >= lowLo) continue;
    lowLo = hLo;
    lowHi = bounds[1]!;
    lowest = at;
  }
  const planeLo: number = lowerSum(lowLo, -radius);
  if (planeLo >= within) {
    out.near = planeLo;
    return false;
  }
  placePoint(places, atA, vertices, lowest, point);
  out.far = Infinity;
  const lowestSpot: number = readGroundSpot(
    ground,
    point[0]!,
    point[1]!,
    point[2]!,
    spot,
    lowHi,
  );
  if (lowestSpot === lowHi) {
    const farDist: number = upperSum(lowHi, -radius);
    take(farDist);
    out.near = planeLo;
    return true;
  }
  placePoint(places, atA, centre, 0, point);
  const ballSpot: number = readGroundSpot(
    ground,
    point[0]!,
    point[1]!,
    point[2]!,
    spot,
    ballHeightHi,
  );
  const ballLo: number = lowerSum(ballSpot, -reach);
  if (ballLo >= within) {
    out.near = Math.max(planeLo, ballLo);
    return false;
  }
  for (let at: number = 0; at < 3 * count; at += 3) {
    planeOffset(
      ground,
      places,
      atA,
      vertices[at]!,
      vertices[at + 1]!,
      vertices[at + 2]!,
      point,
      bounds,
    );
    const cornerHi: number = bounds[1]!;
    placePoint(places, atA, vertices, at, point);
    const spotDist: number = readGroundSpot(
      ground,
      point[0]!,
      point[1]!,
      point[2]!,
      spot,
      cornerHi,
    );
    const distHi: number = upperSum(spotDist, -radius);
    if (upperSum(distHi, spread) < out.far) take(distHi);
  }
  out.near =
    count === 1
      ? lowerSum(out.far, -spread)
      : Math.min(out.far, Math.max(planeLo, ballLo));
  return out.near < within;

  /** Take the corner and the spot that were read last as the nearest ones. */
  function take(distance: number): void {
    out.far = upperSum(distance, spread);
    way[0] = spot[4]!;
    way[1] = spot[5]!;
    way[2] = spot[6]!;
    writeWitness(point, way, radius, distance, out);
  }
}
