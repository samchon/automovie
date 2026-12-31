import { AutoMovieGeometrySeparationOperations } from "@automovie/geometry";

import type { IClearanceCorners } from "./IClearanceCorners";
import type { IClearanceGround } from "./IClearanceGround";
import type { IClearanceReadout } from "./IClearanceReadout";
import type { IClearanceWorkspace } from "./IClearanceWorkspace";
import { lowerSum } from "./lowerSum";
import { placePoint } from "./placePoint";
import { planeOffset } from "./planeOffset";
import { projectGroundFace } from "./projectGroundFace";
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
  work: IClearanceWorkspace,
  out: IClearanceReadout,
): boolean {
  const { point, spot, way } = work;
  const { count, vertices, radius, reach, centre, origin = centre } = corners;
  const offsets = corners.corners ?? corners.offsets;
  // The enclosing reach already covers the solid turn. Individual
  // corner queries use stored offsets, so expand their signed distances
  // by the displacement once, including at holes and wall transitions.
  const error = corners.turnError ?? 0;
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

  // Single-corner solids centred on `centre` (all spheres) share the centre planeOffset and
  // ground spot across the lowest-corner, ball, and per-corner checks (1 query instead of 3).
  if (
    count === 1 && !corners.origin &&
    (hasOffsets
      ? offsets![0] === 0 && offsets![1] === 0 && offsets![2] === 0
      : vertices[0] === centre[0] &&
        vertices[1] === centre[1] &&
        vertices[2] === centre[2])
  ) {
    const planeLo: number = lowerSum(ballOffLo, -radius);
    if (planeLo >= within) {
      out.near = planeLo;
      return false;
    }
    out.far = Infinity;
    readGroundSpot(
      ground,
      work,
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
    const lowestLo: number = bounds[0]!;
    const lowestHi: number = bounds[1]!;
    if (ballOffLo >= 0 && lowestLo === ballOffLo && lowestHi === ballOffHi) {
      if (hasOffsets) {
        point[0] = origX + ballOffX;
        point[1] = origY + ballOffY;
        point[2] = origZ + ballOffZ;
      } else {
        placePoint(places, atA, vertices, 0, point);
      }
      const farDist: number = upperSum(ballOffHi, -radius);
      take(farDist);
      out.near = planeLo;
      return true;
    }
    const ballLo: number = lowerSum(lowestLo, -reach);
    if (ballLo >= within) {
      out.near = Math.max(planeLo, ballLo);
      return false;
    }
    const distLo: number = lowerSum(lowestLo, -radius);
    const distHi: number = upperSum(lowestHi, -radius);
    if (upperSum(distHi, spread) < out.far) {
      if (hasOffsets) {
        point[0] = origX + ballOffX;
        point[1] = origY + ballOffY;
        point[2] = origZ + ballOffZ;
      } else {
        placePoint(places, atA, vertices, 0, point);
      }
      take(distHi);
    }
    out.near = lowerSum(distLo, -spread);
    return out.near < within;
  }

  let cache: Float64Array | undefined = work.groundCorners;
  const needed: number = 6 * count;
  if (cache === undefined || cache.length < needed) {
    cache = new Float64Array(needed);
    work.groundCorners = cache;
  }
  let lowLo: number = Infinity;
  let lowHi: number = Infinity;
  let lowRotErr: number = 0;
  let lowOffX: number = 0;
  let lowOffY: number = 0;
  let lowOffZ: number = 0;
  let lowest: number = 0;
  for (let at: number = 0, slot: number = 0; at < 3 * count; at += 3, slot += 6) {
    if (hasOffsets) {
      planeOffset(
        ground,
        places,
        atA,
        origin[0]!,
        origin[1]!,
        origin[2]!,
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
    const hHi: number = bounds[1]!;
    const hRotErr: number = bounds[2]!;
    const vx: number = hasOffsets ? spot[0]! : point[0]!;
    const vy: number = hasOffsets ? spot[1]! : point[1]!;
    const vz: number = hasOffsets ? spot[2]! : point[2]!;
    cache[slot] = hLo;
    cache[slot + 1] = hHi;
    cache[slot + 2] = hRotErr;
    cache[slot + 3] = vx;
    cache[slot + 4] = vy;
    cache[slot + 5] = vz;
    if (hLo >= lowLo) continue;
    lowLo = hLo;
    lowHi = hHi;
    lowRotErr = hRotErr;
    lowOffX = vx;
    lowOffY = vy;
    lowOffZ = vz;
    lowest = at;
  }
  // Every corner uses the same rotated origin. The enclosing ball can
  // have a different centre when the hull has a nonzero mean.
  const baseX = hasOffsets ? point[0]! : 0;
  const baseY = hasOffsets ? point[1]! : 0;
  const baseZ = hasOffsets ? point[2]! : 0;
  const planeLo: number = lowerSum(lowerSum(lowLo, -radius), -error);
  if (planeLo >= within) {
    out.near = planeLo;
    return false;
  }
  const planeHi = upperSum(upperSum(lowHi, -radius), error);
  if ((corners.corners || corners.tree) && ((planeLo <= 0 && planeHi >= 0) ||
    (planeLo < within && planeHi >= within) ||
    (corners.tree && planeHi - planeLo > 4 * Number.EPSILON * Math.abs(planeLo)))) {
    // The selected corner can move up by error and a rival down by error.
    const ceiling = upperSum(upperSum(lowHi, error), error);
    const projection = projectGroundFace(corners, places, atA, ground, cache, ceiling, work);
    if (projection) {
      const { found } = work.separation;
      AutoMovieGeometrySeparationOperations.roundSeparationGrid(projection, out, within, found);
      if (out.near >= within) return false;
      if (spread) out.far = upperSum(out.far, spread);
      else if (out.near !== out.far) work.trialGap = projection;
      out.normal.x = found[0]!;
      out.normal.y = found[1]!;
      out.normal.z = found[2]!;
      out.pointA.x = found[4]!;
      out.pointA.y = found[5]!;
      out.pointA.z = found[6]!;
      out.pointB.x = found[7]!;
      out.pointB.y = found[8]!;
      out.pointB.z = found[9]!;
      return true;
    }
  }
  out.far = Infinity;
  readGroundSpot(
    ground,
    work,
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
    baseX,
    baseY,
    baseZ,
  );
  const lowestLo: number = bounds[0]!;
  const lowestHi: number = bounds[1]!;
  if (lowLo >= 0 && lowestLo === lowLo && lowestHi === lowHi) {
    if (hasOffsets) {
      point[0] = origX + baseX + lowOffX;
      point[1] = origY + baseY + lowOffY;
      point[2] = origZ + baseZ + lowOffZ;
    } else {
      placePoint(places, atA, vertices, lowest, point);
    }
    take(planeHi);
    out.near = planeLo;
    return true;
  }
  // Retain `lowest`'s witness direction so the corner pass reuses its spot without re-reading.
  const lowDirX: number = spot[4]!;
  const lowDirY: number = spot[5]!;
  const lowDirZ: number = spot[6]!;
  readGroundSpot(
    ground,
    work,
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
  for (let at: number = 0, slot: number = 0; at < 3 * count; at += 3, slot += 6) {
    const vOffX: number = cache[slot + 3]!;
    const vOffY: number = cache[slot + 4]!;
    const vOffZ: number = cache[slot + 5]!;
    let spotLo: number;
    let spotHi: number;
    if (at === lowest) {
      spotLo = lowestLo;
      spotHi = lowestHi;
      spot[4] = lowDirX;
      spot[5] = lowDirY;
      spot[6] = lowDirZ;
    } else {
      readGroundSpot(
        ground,
        work,
        vOffX,
        vOffY,
        vOffZ,
        spot,
        cache[slot]!,
        cache[slot + 1]!,
        origX,
        origY,
        origZ,
        cache[slot + 2]!,
        bounds,
        baseX,
        baseY,
        baseZ,
      );
      spotLo = bounds[0]!;
      spotHi = bounds[1]!;
    }
    const distLo: number = lowerSum(lowerSum(spotLo, -radius), -error);
    const distHi: number = upperSum(upperSum(spotHi, -radius), error);
    if (distLo < minCornerLo) minCornerLo = distLo;
    if (upperSum(distHi, spread) < out.far) {
      if (hasOffsets) {
        point[0] = origX + baseX + vOffX;
        point[1] = origY + baseY + vOffY;
        point[2] = origZ + baseZ + vOffZ;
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
