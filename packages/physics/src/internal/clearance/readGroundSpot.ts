import {
  AutoMovieGeometryMath,
  AutoMovieGeometryPlanarGeometry,
} from "@automovie/geometry";
import type { IAutoMovieVector2 } from "@automovie/interface";

import type { IClearanceGround } from "./IClearanceGround";
import { heightOverGround } from "./heightOverGround";
import { lowerSum } from "./lowerSum";
import { upperDiv } from "./upperDiv";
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
 * When `origX !== undefined`, `(x, y, z)` are rotated local offsets (with optional
 * rotated solid-centre offset `(centX, centY, centZ)`) from the link origin `(origX, origY, origZ)`
 * with rotation error `rotErr` and enclosed signed plane offset `[offsetLo, offsetHi]`,
 * preserving relative differences under large world origins or large local solid centres
 * (e.g. `Y = 2^54`). Wall projections scale by `hypot(ex, ez)` and certify nearest features
 * in the orthogonal wall basis `(cPerp, cAlong, cUp)` so long finite edges (e.g. `Z = 2^512`)
 * never overflow squared lengths or lose perpendicular accuracy.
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
  centX?: number,
  centY?: number,
  centZ?: number,
): number {
  const { height, rings, slopeX, slopeZ, steep } = ground;
  const upX: number = -slopeX / steep;
  const upY: number = 1 / steep;
  const upZ: number = -slopeZ / steep;
  const isRel: boolean = origX !== undefined;
  const baseX: number = isRel ? origX! : x;
  const baseY: number = isRel ? origY! : y;
  const baseZ: number = isRel ? origZ! : z;
  const cX: number = isRel && centX !== undefined ? centX : 0;
  const cY: number = isRel && centY !== undefined ? centY : 0;
  const cZ: number = isRel && centZ !== undefined ? centZ : 0;
  const locX: number = isRel ? x : 0;
  const locY: number = isRel ? y : 0;
  const locZ: number = isRel ? z : 0;
  const rErr: number = rotErr ?? 0;
  const worldX: number = baseX + cX + locX;
  const worldY: number = baseY + cY + locY;
  const worldZ: number = baseZ + cZ + locZ;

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
  const levelPlane: boolean = slopeX === 0 && slopeZ === 0;

  for (const ring of rings)
    for (let corner: number = 0; corner < ring.length; ++corner) {
      const from: IAutoMovieVector2 = ring[corner]!;
      const to: IAutoMovieVector2 = ring[(corner + 1) % ring.length]!;
      const ex: number = to.x - from.x;
      const ez: number = to.y - from.y;
      const flatLen: number = AutoMovieGeometryMath.hypot(ex, ez);
      if (flatLen === 0) continue;
      if (!(flatLen < Infinity)) {
        minMagLo = 0;
        continue;
      }
      const axisAligned: boolean = ex === 0 || ez === 0;
      const ux: number = ex / flatLen;
      const uz: number = ez / flatLen;
      const uErr: number = axisAligned ? 0 : 8 * Number.EPSILON;
      const uxLo: number = axisAligned ? ux : Math.max(-1, lowerSum(ux, -uErr));
      const uxHi: number = axisAligned ? ux : Math.min(1, upperSum(ux, uErr));
      const uzLo: number = axisAligned ? uz : Math.max(-1, lowerSum(uz, -uErr));
      const uzHi: number = axisAligned ? uz : Math.min(1, upperSum(uz, uErr));
      const flatLenPad: number = axisAligned
        ? 0
        : upperSum(upperProduct(4 * Number.EPSILON, flatLen), 4 * Number.MIN_VALUE);
      const flatLenLo: number = Math.max(0, lowerSum(flatLen, -flatLenPad));
      const flatLenHi: number = upperSum(flatLen, flatLenPad);

      // Relative offset from `from`: ((base - from) + centre) + local, cancelling large origins or centres.
      const rxLo: number = lowerSum(lowerSum(lowerSum(baseX, -from.x), cX), locXLo);
      const rxHi: number = upperSum(upperSum(upperSum(baseX, -from.x), cX), locXHi);
      const rzLo: number = lowerSum(lowerSum(lowerSum(baseZ, -from.y), cZ), locZLo);
      const rzHi: number = upperSum(upperSum(upperSum(baseZ, -from.y), cZ), locZHi);
      const relX: number = rxLo / 2 + rxHi / 2;
      const relZ: number = rzLo / 2 + rzHi / 2;

      // Vertical height above face(from.x, from.y): (((baseY - height) - sx*fx - sz*fz) + cY) + locY.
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
      ysLo = lowerSum(lowerSum(ysLo, cY), locYLo);
      ysHi = upperSum(upperSum(ysHi, cY), locYHi);
      const ysMid: number = ysLo / 2 + ysHi / 2;

      // Orthogonal horizontal components: cPerp = -uz * rx + ux * rz, cAlong = ux * rx + uz * rz.
      const cPerpLo: number = lowerSum(
        mulIntLo(-uzHi, -uzLo, rxLo, rxHi),
        mulIntLo(uxLo, uxHi, rzLo, rzHi),
      );
      const cPerpHi: number = upperSum(
        mulIntHi(-uzHi, -uzLo, rxLo, rxHi),
        mulIntHi(uxLo, uxHi, rzLo, rzHi),
      );
      const cPerpMid: number = cPerpLo / 2 + cPerpHi / 2;
      const cPerpMin: number = intervalAbsMin(cPerpLo, cPerpHi);
      const cPerpMax: number = intervalAbsMax(cPerpLo, cPerpHi);

      const cAlongLo: number = lowerSum(
        mulIntLo(uxLo, uxHi, rxLo, rxHi),
        mulIntLo(uzLo, uzHi, rzLo, rzHi),
      );
      const cAlongHi: number = upperSum(
        mulIntHi(uxLo, uxHi, rxLo, rxHi),
        mulIntHi(uzLo, uzHi, rzLo, rzHi),
      );
      const cAlongMid: number = cAlongLo / 2 + cAlongHi / 2;

      let edgeSlope: number = 0;
      let secant: number = 1;
      let cRimMin: number = 0;
      let cRimMax: number = 0;
      let sStarLo: number = cAlongLo;
      let sStarHi: number = cAlongHi;
      let sStarMid: number = cAlongMid;
      let aboveRimMid: boolean = ysMid > 0;

      if (levelPlane) {
        cRimMin = ysLo > 0 ? ysLo : 0;
        cRimMax = ysHi > 0 ? ysHi : 0;
      } else {
        const esLo: number = lowerSum(
          mulIntLo(slopeX, slopeX, uxLo, uxHi),
          mulIntLo(slopeZ, slopeZ, uzLo, uzHi),
        );
        const esHi: number = upperSum(
          mulIntHi(slopeX, slopeX, uxLo, uxHi),
          mulIntHi(slopeZ, slopeZ, uzLo, uzHi),
        );
        edgeSlope = slopeX * ux + slopeZ * uz;
        secant = AutoMovieGeometryMath.hypot(1, edgeSlope);
        const esMin: number = intervalAbsMin(esLo, esHi);
        const esMax: number = intervalAbsMax(esLo, esHi);
        const secLo: number = Math.max(1, lowerHypot3(1, esMin, 0));
        const secHi: number = upperHypot3(1, esMax, 0);

        const riseAlongLo: number = mulIntLo(esLo, esHi, cAlongLo, cAlongHi);
        const riseAlongHi: number = mulIntHi(esLo, esHi, cAlongLo, cAlongHi);
        const rimUpLo: number = lowerSum(ysLo, -riseAlongHi);
        const rimUpHi: number = upperSum(ysHi, -riseAlongLo);
        aboveRimMid = ysMid > cAlongMid * edgeSlope;

        if (rimUpHi > 0) {
          cRimMin = rimUpLo > 0 ? lowerDivPos(rimUpLo, secHi) : 0;
          cRimMax = upperDiv(rimUpHi, secLo);
          // Scaled 3D rim projection: sRim = ((cAlong / sec) + ys * (edgeSlope / sec)) / sec.
          const invSecLo: number = lowerDivPos(1, secHi);
          const invSecHi: number = upperDiv(1, secLo);
          const sinRimLo: number = esLo >= 0 ? lowerDivPos(esLo, secHi) : -upperDiv(-esLo, secLo);
          const sinRimHi: number = esHi >= 0 ? upperDiv(esHi, secLo) : -lowerDivPos(-esHi, secHi);
          const numRimLo: number = lowerSum(
            mulIntLo(cAlongLo, cAlongHi, invSecLo, invSecHi),
            mulIntLo(ysLo, ysHi, sinRimLo, sinRimHi),
          );
          const numRimHi: number = upperSum(
            mulIntHi(cAlongLo, cAlongHi, invSecLo, invSecHi),
            mulIntHi(ysLo, ysHi, sinRimLo, sinRimHi),
          );
          const sRimLo: number = mulIntLo(numRimLo, numRimHi, invSecLo, invSecHi);
          const sRimHi: number = mulIntHi(numRimLo, numRimHi, invSecLo, invSecHi);
          const sRimMid: number =
            (cAlongMid / secant + ysMid * (edgeSlope / secant)) / secant;
          if (rimUpLo > 0) {
            sStarLo = sRimLo;
            sStarHi = sRimHi;
            sStarMid = sRimMid;
          } else {
            sStarLo = Math.min(cAlongLo, sRimLo);
            sStarHi = Math.max(cAlongHi, sRimHi);
            sStarMid = aboveRimMid ? sRimMid : cAlongMid;
          }
        }
      }

      let edgeLo: number;
      let edgeHi: number;
      let wx: number;
      let wy: number;
      let wz: number;
      let wallX: number;
      let wallY: number;
      let wallZ: number;

      if (sStarLo >= 0 && sStarHi <= flatLenLo) {
        // Certified strictly on the interior of the wall segment: distance equals infinite-wall distance.
        edgeLo = lowerHypot3(cPerpMin, cRimMin, 0);
        edgeHi = upperHypot3(cPerpMax, cRimMax, 0);
        if (aboveRimMid) {
          const cRimMid: number = levelPlane
            ? ysMid
            : (ysMid - cAlongMid * edgeSlope) / secant;
          const sinRim: number = levelPlane ? 0 : edgeSlope / secant;
          const cosRim: number = levelPlane ? 1 : 1 / secant;
          wx = cPerpMid * uz + cRimMid * sinRim * ux;
          wy = -cRimMid * cosRim;
          wz = -cPerpMid * ux + cRimMid * sinRim * uz;
        } else {
          wx = cPerpMid * uz;
          wy = 0;
          wz = -cPerpMid * ux;
        }
        wallX = worldX + wx;
        wallY = worldY + wy;
        wallZ = worldZ + wz;
      } else if (sStarHi <= 0) {
        // Certified at `from` vertical endpoint half-line.
        edgeLo = lowerHypot3(
          intervalAbsMin(rxLo, rxHi),
          ysLo > 0 ? ysLo : 0,
          intervalAbsMin(rzLo, rzHi),
        );
        edgeHi = upperHypot3(
          intervalAbsMax(rxLo, rxHi),
          ysHi > 0 ? ysHi : 0,
          intervalAbsMax(rzLo, rzHi),
        );
        wx = -relX;
        wy = ysMid > 0 ? -ysMid : 0;
        wz = -relZ;
        wallX = from.x;
        wallZ = from.y;
        wallY = ysMid > 0 ? height + slopeX * from.x + slopeZ * from.y : worldY;
      } else if (sStarLo >= flatLenHi) {
        // Certified at `to` vertical endpoint half-line, measured directly from `to`.
        const rxBLo: number = lowerSum(lowerSum(lowerSum(baseX, -to.x), cX), locXLo);
        const rxBHi: number = upperSum(upperSum(upperSum(baseX, -to.x), cX), locXHi);
        const rzBLo: number = lowerSum(lowerSum(lowerSum(baseZ, -to.y), cZ), locZLo);
        const rzBHi: number = upperSum(upperSum(upperSum(baseZ, -to.y), cZ), locZHi);
        let ysBLo: number = dyBaseLo;
        let ysBHi: number = dyBaseHi;
        if (slopeX !== 0) {
          ysBLo = lowerSum(ysBLo, signedProdLo(-slopeX, to.x));
          ysBHi = upperSum(ysBHi, signedProdHi(-slopeX, to.x));
        }
        if (slopeZ !== 0) {
          ysBLo = lowerSum(ysBLo, signedProdLo(-slopeZ, to.y));
          ysBHi = upperSum(ysBHi, signedProdHi(-slopeZ, to.y));
        }
        ysBLo = lowerSum(lowerSum(ysBLo, cY), locYLo);
        ysBHi = upperSum(upperSum(ysBHi, cY), locYHi);
        const relXB: number = rxBLo / 2 + rxBHi / 2;
        const relZB: number = rzBLo / 2 + rzBHi / 2;
        const ysBMid: number = ysBLo / 2 + ysBHi / 2;
        edgeLo = lowerHypot3(
          intervalAbsMin(rxBLo, rxBHi),
          ysBLo > 0 ? ysBLo : 0,
          intervalAbsMin(rzBLo, rzBHi),
        );
        edgeHi = upperHypot3(
          intervalAbsMax(rxBLo, rxBHi),
          ysBHi > 0 ? ysBHi : 0,
          intervalAbsMax(rzBLo, rzBHi),
        );
        wx = -relXB;
        wy = ysBMid > 0 ? -ysBMid : 0;
        wz = -relZB;
        wallX = to.x;
        wallZ = to.y;
        wallY = ysBMid > 0 ? height + slopeX * to.x + slopeZ * to.y : worldY;
      } else {
        // Projection straddles an endpoint: infinite wall lower-bounds, endpoints upper-bound.
        const rxBLo: number = lowerSum(lowerSum(lowerSum(baseX, -to.x), cX), locXLo);
        const rxBHi: number = upperSum(upperSum(upperSum(baseX, -to.x), cX), locXHi);
        const rzBLo: number = lowerSum(lowerSum(lowerSum(baseZ, -to.y), cZ), locZLo);
        const rzBHi: number = upperSum(upperSum(upperSum(baseZ, -to.y), cZ), locZHi);
        let ysBLo: number = dyBaseLo;
        let ysBHi: number = dyBaseHi;
        if (slopeX !== 0) {
          ysBLo = lowerSum(ysBLo, signedProdLo(-slopeX, to.x));
          ysBHi = upperSum(ysBHi, signedProdHi(-slopeX, to.x));
        }
        if (slopeZ !== 0) {
          ysBLo = lowerSum(ysBLo, signedProdLo(-slopeZ, to.y));
          ysBHi = upperSum(ysBHi, signedProdHi(-slopeZ, to.y));
        }
        ysBLo = lowerSum(lowerSum(ysBLo, cY), locYLo);
        ysBHi = upperSum(upperSum(ysBHi, cY), locYHi);
        const endAHi: number = upperHypot3(
          intervalAbsMax(rxLo, rxHi),
          ysHi > 0 ? ysHi : 0,
          intervalAbsMax(rzLo, rzHi),
        );
        const endBHi: number = upperHypot3(
          intervalAbsMax(rxBLo, rxBHi),
          ysBHi > 0 ? ysBHi : 0,
          intervalAbsMax(rzBLo, rzBHi),
        );
        edgeLo = lowerHypot3(cPerpMin, cRimMin, 0);
        edgeHi = Math.min(endAHi, endBHi);
        if (sStarMid <= 0) {
          wx = -relX;
          wy = ysMid > 0 ? -ysMid : 0;
          wz = -relZ;
          wallX = from.x;
          wallZ = from.y;
          wallY = ysMid > 0 ? height + slopeX * from.x + slopeZ * from.y : worldY;
        } else if (sStarMid >= flatLen) {
          const relXB: number = rxBLo / 2 + rxBHi / 2;
          const relZB: number = rzBLo / 2 + rzBHi / 2;
          const ysBMid: number = ysBLo / 2 + ysBHi / 2;
          wx = -relXB;
          wy = ysBMid > 0 ? -ysBMid : 0;
          wz = -relZB;
          wallX = to.x;
          wallZ = to.y;
          wallY = ysBMid > 0 ? height + slopeX * to.x + slopeZ * to.y : worldY;
        } else {
          if (aboveRimMid) {
            const cRimMid: number = levelPlane
              ? ysMid
              : (ysMid - cAlongMid * edgeSlope) / secant;
            const sinRim: number = levelPlane ? 0 : edgeSlope / secant;
            const cosRim: number = levelPlane ? 1 : 1 / secant;
            wx = cPerpMid * uz + cRimMid * sinRim * ux;
            wy = -cRimMid * cosRim;
            wz = -cPerpMid * ux + cRimMid * sinRim * uz;
          } else {
            wx = cPerpMid * uz;
            wy = 0;
            wz = -cPerpMid * ux;
          }
          wallX = worldX + wx;
          wallY = worldY + wy;
          wallZ = worldZ + wz;
        }
      }

      if (edgeLo < minMagLo) minMagLo = edgeLo;
      if (edgeHi < minMagHi) minMagHi = edgeHi;

      const distance: number = AutoMovieGeometryMath.hypot(wx, wy, wz);
      if (distance >= least) continue;
      least = distance;
      write(wallX, wallY, wallZ);
      if (distance > 0) {
        out[4] = (sign * wx) / distance;
        out[5] = (sign * wy) / distance;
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
    if (
      isRel &&
      (Math.abs(baseX) > 1e7 ||
        Math.abs(baseZ) > 1e7 ||
        Math.abs(cX) > 1e7 ||
        Math.abs(cZ) > 1e7)
    ) {
      const origin: IAutoMovieVector2 = { x: 0, y: 0 };
      return rings.every((ring, number) => {
        const shifted: IAutoMovieVector2[] = ring.map((v) => ({
          x: ((v.x - baseX) - cX) - shiftX,
          y: ((v.y - baseZ) - cZ) - shiftZ,
        }));
        return number === 0
          ? AutoMovieGeometryPlanarGeometry.placeInRing(origin, shifted) >= 0
          : AutoMovieGeometryPlanarGeometry.placeInRing(origin, shifted) <= 0;
      });
    }
    const point: IAutoMovieVector2 = {
      x: baseX + cX + shiftX,
      y: baseZ + cZ + shiftZ,
    };
    return rings.every((ring, number) =>
      number === 0
        ? AutoMovieGeometryPlanarGeometry.placeInRing(point, ring) >= 0
        : AutoMovieGeometryPlanarGeometry.placeInRing(point, ring) <= 0,
    );
  }
}

function lowerHypot3(x: number, y: number, z: number): number {
  if (x === 0 && y === 0 && z === 0) return 0;
  const raw: number = AutoMovieGeometryMath.hypot(x, y, z);
  if (raw === 0) return 0;
  if (raw === Infinity) return Number.MAX_VALUE;
  return Math.max(0, lowerSum(raw, -4 * (Number.EPSILON * raw + Number.MIN_VALUE)));
}

function intervalAbsMin(lo: number, hi: number): number {
  if (lo <= 0 && hi >= 0) return 0;
  return Math.min(Math.abs(lo), Math.abs(hi));
}

function intervalAbsMax(lo: number, hi: number): number {
  return Math.max(Math.abs(lo), Math.abs(hi));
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

function lowerDivPos(a: number, b: number): number {
  if (a === 0 || b === Infinity) return 0;
  if (a === Infinity || b === 0) return Infinity;
  const raw: number = a / b;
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

function mulIntLo(aLo: number, aHi: number, bLo: number, bHi: number): number {
  return Math.min(
    signedProdLo(aLo, bLo),
    signedProdLo(aLo, bHi),
    signedProdLo(aHi, bLo),
    signedProdLo(aHi, bHi),
  );
}

function mulIntHi(aLo: number, aHi: number, bLo: number, bHi: number): number {
  return Math.max(
    signedProdHi(aLo, bLo),
    signedProdHi(aLo, bHi),
    signedProdHi(aHi, bLo),
    signedProdHi(aHi, bHi),
  );
}
