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
  const { count, vertices, offsets, radius, reach, centre } = corners;
  const origX: number = places[atA]!;
  const origY: number = places[atA + 1]!;
  const origZ: number = places[atA + 2]!;
  const bounds: Float64Array = way; // reuse workspace 3-slot buffer for [lo, hi, rotErr]
  planeOffset(ground, places, atA, centre[0]!, centre[1]!, centre[2]!, point, bounds);
  const ballOffLo: number = bounds[0]!;
  const ballOffHi: number = bounds[1]!;
  const ballRotErr: number = bounds[2]!;
  const ballOffX: number = point[0]!;
  const ballOffY: number = point[1]!;
  const ballOffZ: number = point[2]!;
  const ballHeightLo: number = lowerSum(ballOffLo, -reach);
  if (ballHeightLo >= within) {
    out.near = ballHeightLo;
    return false;
  }
  const hasOffsets: boolean = offsets !== undefined;
  let lowLo: number = Infinity;
  let lowHi: number = Infinity;
  let lowRotErr: number = 0;
  let lowOffX: number = 0;
  let lowOffY: number = 0;
  let lowOffZ: number = 0;
  let lowest: number = 0;
  for (let at: number = 0; at < 3 * count; at += 3) {
    if (hasOffsets) {
      planeOffset(
        ground,
        places,
        atA,
        centre[0]!,
        centre[1]!,
        centre[2]!,
        point,
        bounds,
        offsets![at]!,
        offsets![at + 1]!,
        offsets![at + 2]!,
        spot,
      );
    } else {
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
    }
    const hLo: number = bounds[0]!;
    if (hLo >= lowLo) continue;
    lowLo = hLo;
    lowHi = bounds[1]!;
    lowRotErr = bounds[2]!;
    lowOffX = hasOffsets ? spot[0]! : point[0]!;
    lowOffY = hasOffsets ? spot[1]! : point[1]!;
    lowOffZ = hasOffsets ? spot[2]! : point[2]!;
    lowest = at;
  }
  const planeLo: number = lowerSum(lowLo, -radius);
  if (planeLo >= within) {
    out.near = planeLo;
    return false;
  }
  out.far = Infinity;
  readGroundSpot(
    ground,
    lowOffX,
    lowOffY,
    lowOffZ,
    spot,
    lowLo,
    lowHi,
    origX,
    origY,
    origZ,
    lowRotErr,
    bounds,
    hasOffsets ? ballOffX : undefined,
    hasOffsets ? ballOffY : undefined,
    hasOffsets ? ballOffZ : undefined,
  );
  const lowestLo: number = bounds[0]!;
  const lowestHi: number = bounds[1]!;
  if (lowLo >= 0 && lowestLo === lowLo && lowestHi === lowHi) {
    if (hasOffsets) {
      point[0] = origX + ballOffX + lowOffX;
      point[1] = origY + ballOffY + lowOffY;
      point[2] = origZ + ballOffZ + lowOffZ;
    } else {
      placePoint(places, atA, vertices, lowest, point);
    }
    const farDist: number = upperSum(lowHi, -radius);
    take(farDist);
    out.near = planeLo;
    return true;
  }
  readGroundSpot(
    ground,
    ballOffX,
    ballOffY,
    ballOffZ,
    spot,
    ballOffLo,
    ballOffHi,
    origX,
    origY,
    origZ,
    ballRotErr,
    bounds,
  );
  const ballLo: number = lowerSum(bounds[0]!, -reach);
  if (ballLo >= within) {
    out.near = Math.max(planeLo, ballLo);
    return false;
  }
  let minCornerLo: number = Infinity;
  for (let at: number = 0; at < 3 * count; at += 3) {
    if (hasOffsets) {
      planeOffset(
        ground,
        places,
        atA,
        centre[0]!,
        centre[1]!,
        centre[2]!,
        point,
        bounds,
        offsets![at]!,
        offsets![at + 1]!,
        offsets![at + 2]!,
        spot,
      );
    } else {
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
    }
    const cornerLo: number = bounds[0]!;
    const cornerHi: number = bounds[1]!;
    const cornerRotErr: number = bounds[2]!;
    const vOffX: number = hasOffsets ? spot[0]! : point[0]!;
    const vOffY: number = hasOffsets ? spot[1]! : point[1]!;
    const vOffZ: number = hasOffsets ? spot[2]! : point[2]!;
    readGroundSpot(
      ground,
      vOffX,
      vOffY,
      vOffZ,
      spot,
      cornerLo,
      cornerHi,
      origX,
      origY,
      origZ,
      cornerRotErr,
      bounds,
      hasOffsets ? ballOffX : undefined,
      hasOffsets ? ballOffY : undefined,
      hasOffsets ? ballOffZ : undefined,
    );
    const distLo: number = lowerSum(bounds[0]!, -radius);
    const distHi: number = upperSum(bounds[1]!, -radius);
    if (distLo < minCornerLo) minCornerLo = distLo;
    if (upperSum(distHi, spread) < out.far) {
      if (hasOffsets) {
        point[0] = origX + ballOffX + vOffX;
        point[1] = origY + ballOffY + vOffY;
        point[2] = origZ + ballOffZ + vOffZ;
      } else {
        placePoint(places, atA, vertices, at, point);
      }
      take(distHi);
    }
  }
  out.near =
    count === 1
      ? lowerSum(minCornerLo, -spread)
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
