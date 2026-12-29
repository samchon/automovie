import {
  AutoMovieGeometryMath,
  AutoMovieGeometryPlanarGeometry,
} from "@automovie/geometry";
import type { IAutoMovieVector2 } from "@automovie/interface";

import type { IClearanceGround } from "./IClearanceGround";
import { heightOverGround } from "./heightOverGround";
import { lowerSum } from "./lowerSum";
import { upperHypot3 } from "./upperHypot3";
import { upperProduct } from "./upperProduct";
import { upperSum } from "./upperSum";

/**
 * Read how far a world point is out of a flat ground, negative within it.
 *
 * The ground is solid below its face and ends at walls that fall straight down from
 * its boundary and from the rims of its holes. So the nearest place is the foot of the
 * point on the face, if the ground is there, or a place on a wall.
 *
 * When `origX !== undefined`, `(x, y, z)` are the rotated local offsets from the link origin
 * `(origX, origY, origZ)` with rotation error `rotErr` and enclosed signed plane offset
 * `[offsetLo, offsetHi]`, so rim and hole wall distances preserve relative differences even
 * under large world translations (e.g. `Y = 2^54`). When `distOut` is supplied, writes outward
 * signed bounds `[distLo, distHi]` into `distOut[0..1]`.
 *
 * @param out Receives the distance, the nearest place and the unit direction in which
 *   the point comes nearer to the ground.
 */
export function readGroundSpot(
  ground: IClearanceGround,
  x: number,
  y: number,
  z: number,
  out: Float64Array,
  offsetLo?: number,
  offsetHi?: number,
  origX?: number,
  origY?: number,
  origZ?: number,
  rotErr?: number,
  distOut?: Float64Array,
): number {
  const { height, rings, slopeX, slopeZ, steep } = ground;
  const upX: number = -slopeX / steep;
  const upY: number = 1 / steep;
  const upZ: number = -slopeZ / steep;
  const isRel: boolean = origX !== undefined;
  const baseX: number = isRel ? origX! : x;
  const baseY: number = isRel ? origY! : y;
  const baseZ: number = isRel ? origZ! : z;
  const locX: number = isRel ? x : 0;
  const locY: number = isRel ? y : 0;
  const locZ: number = isRel ? z : 0;
  const rErr: number = rotErr ?? 0;
  const worldX: number = baseX + locX;
  const worldY: number = baseY + locY;
  const worldZ: number = baseZ + locZ;

  let offLo: number;
  let offHi: number;
  if (offsetLo !== undefined && offsetHi !== undefined) {
    offLo = offsetLo;
    offHi = offsetHi;
  } else {
    const raw: number = offsetLo ?? heightOverGround(ground, worldX, worldY, worldZ);
    offLo = raw;
    offHi = raw;
  }
  const offMid: number = offLo / 2 + offHi / 2;
  const pointInPoly: boolean = offLo < 0 && holds(locX, locZ);
  const inside: boolean = offMid < 0 && pointInPoly;
  const sign: number = inside ? -1 : 1;

  let least: number = Infinity;
  let minMagLo: number = Infinity;
  let minMagHi: number = Infinity;

  const footShiftX: number = locX - offMid * upX;
  const footShiftZ: number = locZ - offMid * upZ;
  const footInFace: boolean = holds(footShiftX, footShiftZ);
  if (footInFace) {
    const faceMagLo: number = offLo >= 0 ? offLo : offHi <= 0 ? -offHi : 0;
    const faceMagHi: number = Math.max(Math.abs(offLo), Math.abs(offHi));
    least = Math.abs(offMid);
    minMagLo = faceMagLo;
    minMagHi = faceMagHi;
    write(worldX - offMid * upX, worldY - offMid * upY, worldZ - offMid * upZ);
    // Down into the ground, whether the point stands above its face or below it.
    turnDown();
    // Above or on the ground face, every point of the ground half-space lies at distance >= offLo,
    // so the orthogonal foot inside the face is already the global nearest point.
    if (offLo >= 0) {
      out[0] = offHi;
      if (distOut !== undefined) {
        distOut[0] = offLo;
        distOut[1] = offHi;
      }
      return out[0]!;
    }
  }

  const dyBaseLo: number = lowerSum(baseY, -height);
  const dyBaseHi: number = upperSum(baseY, -height);
  const locYLo: number = lowerSum(locY, -rErr);
  const locYHi: number = upperSum(locY, rErr);
  const locXLo: number = lowerSum(locX, -rErr);
  const locXHi: number = upperSum(locX, rErr);
  const locZLo: number = lowerSum(locZ, -rErr);
  const locZHi: number = upperSum(locZ, rErr);

  for (const ring of rings)
    for (let corner: number = 0; corner < ring.length; ++corner) {
      const from: IAutoMovieVector2 = ring[corner]!;
      const to: IAutoMovieVector2 = ring[(corner + 1) % ring.length]!;
      const ex: number = to.x - from.x;
      const ez: number = to.y - from.y;
      const flat: number = ex * ex + ez * ez;
      if (flat === 0) continue;

      const bxLo: number = lowerSum(baseX, -from.x);
      const bxHi: number = upperSum(baseX, -from.x);
      const bzLo: number = lowerSum(baseZ, -from.y);
      const bzHi: number = upperSum(baseZ, -from.y);
      const rxLo: number = lowerSum(bxLo, locXLo);
      const rxHi: number = upperSum(bxHi, locXHi);
      const rzLo: number = lowerSum(bzLo, locZLo);
      const rzHi: number = upperSum(bzHi, locZHi);
      const relX: number = rxLo / 2 + rxHi / 2;
      const relZ: number = rzLo / 2 + rzHi / 2;

      // Origin-first vertical height above face(from.x, from.y).
      let ysLo: number = dyBaseLo;
      let ysHi: number = dyBaseHi;
      if (slopeX !== 0) {
        ysLo = lowerSum(ysLo, signedProdLo(-slopeX, from.x));
        ysHi = upperSum(ysHi, signedProdHi(-slopeX, from.x));
      }
      if (slopeZ !== 0) {
        ysLo = lowerSum(ysLo, signedProdLo(-slopeZ, from.y));
        ysHi = upperSum(ysHi, signedProdHi(-slopeZ, from.y));
      }
      ysLo = lowerSum(ysLo, locYLo);
      ysHi = upperSum(ysHi, locYHi);
      const ysMid: number = ysLo / 2 + ysHi / 2;

      const rise: number = slopeX * ex + slopeZ * ez;
      let share: number = Math.max(
        0,
        Math.min(1, (relX * ex + relZ * ez) / flat),
      );
      if (ysMid > share * rise) {
        // Above the wall its upper edge is nearest.
        share = Math.max(
          0,
          Math.min(
            1,
            (relX * ex + relZ * ez + ysMid * rise) / (flat + rise * rise),
          ),
        );
      }

      const wx: number = share * ex - relX;
      const wz: number = share * ez - relZ;
      const yAboveWallHi: number = upperSum(ysHi, -signedProdLo(share, rise));
      const yAboveWallMid: number = ysMid - share * rise;
      const wyMid: number = yAboveWallMid > 0 ? -yAboveWallMid : 0;

      const distance: number = AutoMovieGeometryMath.hypot(wx, wyMid, wz);

      // Outward [edgeLo, edgeHi] enclosing exact distance to this wall segment.
      const sxLo: number = signedProdLo(share, ex);
      const sxHi: number = signedProdHi(share, ex);
      const szLo: number = signedProdLo(share, ez);
      const szHi: number = signedProdHi(share, ez);
      const wxMax: number = Math.max(
        Math.abs(lowerSum(sxLo, -rxHi)),
        Math.abs(upperSum(sxHi, -rxLo)),
      );
      const wzMax: number = Math.max(
        Math.abs(lowerSum(szLo, -rzHi)),
        Math.abs(upperSum(szHi, -rzLo)),
      );
      const wyMax: number = yAboveWallHi > 0 ? yAboveWallHi : 0;
      const edgeHi: number = upperHypot3(wxMax, wyMax, wzMax);
      const deltaPoint: number = upperHypot3(
        upperSum(rxHi, -rxLo),
        upperSum(ysHi, -ysLo),
        upperSum(rzHi, -rzLo),
      );
      const edgeScale: number = AutoMovieGeometryMath.hypot(ex, rise, ez);
      const edgePad: number = upperSum(
        deltaPoint,
        upperSum(
          upperProduct(32 * Number.EPSILON, upperSum(distance, edgeScale)),
          32 * Number.MIN_VALUE,
        ),
      );
      const edgeLo: number = Math.max(0, lowerSum(distance, -edgePad));
      if (edgeLo < minMagLo) minMagLo = edgeLo;
      if (edgeHi < minMagHi) minMagHi = edgeHi;

      if (distance >= least) continue;
      least = distance;
      const wallX: number = from.x + share * ex;
      const wallZ: number = from.y + share * ez;
      const wallY: number =
        yAboveWallMid > 0
          ? height + slopeX * wallX + slopeZ * wallZ
          : worldY;
      write(wallX, wallY, wallZ);
      if (distance > 0) {
        out[4] = (sign * wx) / distance;
        out[5] = (sign * wyMid) / distance;
        out[6] = (sign * wz) / distance;
      } else turnDown();
    }

  if (distOut !== undefined) {
    if (offLo >= 0) {
      // Strictly outside half-space: signed distance >= max(offLo, minMagLo).
      distOut[0] = Math.max(offLo, minMagLo);
      distOut[1] = minMagHi;
    } else if (offHi < 0 && pointInPoly) {
      // Strictly inside ground solid: signed distance is -minMag in [-minMagHi, -minMagLo].
      distOut[0] = -minMagHi;
      distOut[1] = -minMagLo;
    } else if (offHi < 0 && !pointInPoly) {
      // Below the plane but outside polygon footprint: positive distance to walls.
      distOut[0] = minMagLo;
      distOut[1] = minMagHi;
    } else {
      // Plane-straddling uncertainty: enclose both signs conservatively.
      distOut[0] = -minMagHi;
      distOut[1] = minMagHi;
    }
    out[0] = distOut[1]!;
  }
  return out[0]!;

  function write(placeX: number, placeY: number, placeZ: number): void {
    out[0] = sign * least;
    out[1] = placeX;
    out[2] = placeY;
    out[3] = placeZ;
  }
  function turnDown(): void {
    out[4] = -upX;
    out[5] = -upY;
    out[6] = -upZ;
  }
  function holds(shiftX: number, shiftZ: number): boolean {
    if (isRel && (Math.abs(baseX) > 1e7 || Math.abs(baseZ) > 1e7)) {
      const origin: IAutoMovieVector2 = { x: 0, y: 0 };
      return rings.every((ring, number) => {
        const shifted: IAutoMovieVector2[] = ring.map((v) => ({
          x: (v.x - baseX) - shiftX,
          y: (v.y - baseZ) - shiftZ,
        }));
        return number === 0
          ? AutoMovieGeometryPlanarGeometry.placeInRing(origin, shifted) >= 0
          : AutoMovieGeometryPlanarGeometry.placeInRing(origin, shifted) <= 0;
      });
    }
    const point: IAutoMovieVector2 = { x: baseX + shiftX, y: baseZ + shiftZ };
    return rings.every((ring, number) =>
      number === 0
        ? AutoMovieGeometryPlanarGeometry.placeInRing(point, ring) >= 0
        : AutoMovieGeometryPlanarGeometry.placeInRing(point, ring) <= 0,
    );
  }
}

function lowerProdPos(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  if (a === Infinity || b === Infinity) return Infinity;
  const raw: number = a * b;
  if (raw === 0) return 0;
  return raw === Infinity
    ? Number.MAX_VALUE
    : AutoMovieGeometryMath.adjacentFloat64(raw, false);
}

function signedProdLo(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return (a > 0) === (b > 0)
    ? lowerProdPos(Math.abs(a), Math.abs(b))
    : -upperProduct(Math.abs(a), Math.abs(b));
}

function signedProdHi(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return (a > 0) === (b > 0)
    ? upperProduct(Math.abs(a), Math.abs(b))
    : -lowerProdPos(Math.abs(a), Math.abs(b));
}
