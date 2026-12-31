import {
  AutoMovieGeometryMath,
  AutoMovieGeometryPlanarGeometry,
} from "@automovie/geometry";
import type { IAutoMovieVector2 } from "@automovie/interface";

import type { IClearanceGround } from "./IClearanceGround";
import type { IClearanceWorkspace } from "./IClearanceWorkspace";
import { heightOverGround } from "./heightOverGround";
import { lowerSum } from "./lowerSum";
import { upperDiv } from "./upperDiv";
import { upperHypot3 } from "./upperHypot3";
import { upperProduct } from "./upperProduct";
import { upperSum } from "./upperSum";

const LEVEL_EDGE_STRIDE: number = 13;
const SLOPED_EDGE_STRIDE: number = 33;
const ORIGIN_2D: IAutoMovieVector2 = { x: 0, y: 0 };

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
  work: IClearanceWorkspace,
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
  const { bounds } = ground;
  const levelPlane: boolean = slopeX === 0 && slopeZ === 0;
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
  // Far from the world origin the rings are shifted to the point before they are compared.
  const isFar: boolean = isRel &&
    (Math.abs(baseX) > 1e7 ||
      Math.abs(baseZ) > 1e7 ||
      Math.abs(cX) > 1e7 ||
      Math.abs(cZ) > 1e7);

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

  // On a level plane `upX === upZ === 0`, so the orthogonal foot shares `(locX, locZ)`.
  const footInFace: boolean =
    levelPlane && offLo < 0
      ? pointInPoly
      : holds(locX - offMid * upX, locZ - offMid * upZ);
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
  // How far rounding can move the point across a rim. It is 0 where every sum is exact.
  let rimError: number = isFar
    ? 0
    : upperSum(
        upperSum(upperSum(baseX, cX), locXHi) - lowerSum(lowerSum(baseX, cX), locXLo),
        upperSum(upperSum(baseZ, cZ), locZHi) - lowerSum(lowerSum(baseZ, cZ), locZLo),
      );

  // On a level plane, vertical elevation above every rim vertex is loop-invariant.
  const levelYsLo: number = levelPlane ? lowerSum(lowerSum(dyBaseLo, cY), locYLo) : 0;
  const levelYsHi: number = levelPlane ? upperSum(upperSum(dyBaseHi, cY), locYHi) : 0;
  const levelYsMid: number = levelPlane ? levelYsLo / 2 + levelYsHi / 2 : 0;
  const levelRimMin: number = levelPlane && levelYsLo > 0 ? levelYsLo : 0;
  const levelRimMax: number = levelPlane && levelYsHi > 0 ? levelYsHi : 0;

  {
    if (work.groundWalls?.ground !== ground) {
      const previous = work.groundWalls;
      if (previous && work.overlaps.has(previous.ground))
        (work.wallsByGround ??= new Map()).set(previous.ground, previous);
      work.groundWalls = work.wallsByGround?.get(ground) ?? prepareWalls(ground, rings, levelPlane);
    }
    const { edges, hasInfiniteEdge } = work.groundWalls;
    if (hasInfiniteEdge) minMagLo = 0;
    const stride: number = levelPlane ? LEVEL_EDGE_STRIDE : SLOPED_EDGE_STRIDE;
    for (let e: number = 0; e < edges.length; e += stride) {
      const fromX: number = edges[e]!;
      const fromZ: number = edges[e + 1]!;
      const toX: number = edges[e + 2]!;
      const toZ: number = edges[e + 3]!;
      const flatLen: number = edges[e + 4]!;
      const flatLenLo: number = edges[e + 5]!;
      const flatLenHi: number = edges[e + 6]!;
      const ux: number = edges[e + 7]!;
      const uxLo: number = edges[e + 8]!;
      const uxHi: number = edges[e + 9]!;
      const uz: number = edges[e + 10]!;
      const uzLo: number = edges[e + 11]!;
      const uzHi: number = edges[e + 12]!;

      // Relative offset from `from`: ((base - from) + centre) + local, cancelling large origins or centres.
      const rxLo: number = lowerSum(lowerSum(lowerSum(baseX, -fromX), cX), locXLo);
      const rxHi: number = upperSum(upperSum(upperSum(baseX, -fromX), cX), locXHi);
      const rzLo: number = lowerSum(lowerSum(lowerSum(baseZ, -fromZ), cZ), locZLo);
      const rzHi: number = upperSum(upperSum(upperSum(baseZ, -fromZ), cZ), locZHi);
      if (isFar) rimError = Math.max(rimError, upperSum(rxHi - rxLo, rzHi - rzLo));

      // Orthogonal horizontal component: cPerp = -uz * rx + ux * rz.
      const cPerpLo: number = lowerSum(
        mulIntLo(-uzHi, -uzLo, rxLo, rxHi),
        mulIntLo(uxLo, uxHi, rzLo, rzHi),
      );
      const cPerpHi: number = upperSum(
        mulIntHi(-uzHi, -uzLo, rxLo, rxHi),
        mulIntHi(uxLo, uxHi, rzLo, rzHi),
      );
      const cPerpMin: number = intervalAbsMin(cPerpLo, cPerpHi);

      // Exact lower bound on infinite-wall distance: if strictly beyond both `minMagHi` (>= minMagLo)
      // and `least`, this edge cannot lower `minMagLo`, `minMagHi`, or `least`.
      const preLb: number = levelPlane && levelRimMin > cPerpMin ? levelRimMin : cPerpMin;
      if (preLb > 0) {
        const safePreLb: number = preLb * (1 - 64 * Number.EPSILON) - 64 * Number.MIN_VALUE;
        if (safePreLb > minMagHi && safePreLb > least) continue;
      }

      const relX: number = rxLo / 2 + rxHi / 2;
      const relZ: number = rzLo / 2 + rzHi / 2;
      const cPerpMid: number = cPerpLo / 2 + cPerpHi / 2;
      const cPerpMax: number = intervalAbsMax(cPerpLo, cPerpHi);

      let ysLo: number;
      let ysHi: number;
      let ysMid: number;
      if (levelPlane) {
        ysLo = levelYsLo;
        ysHi = levelYsHi;
        ysMid = levelYsMid;
      } else {
        ysLo = dyBaseLo;
        ysHi = dyBaseHi;
        if (slopeX !== 0) {
          ysLo = lowerSum(ysLo, edges[e + 13]!);
          ysHi = upperSum(ysHi, edges[e + 14]!);
        }
        if (slopeZ !== 0) {
          ysLo = lowerSum(ysLo, edges[e + 15]!);
          ysHi = upperSum(ysHi, edges[e + 16]!);
        }
        ysLo = lowerSum(lowerSum(ysLo, cY), locYLo);
        ysHi = upperSum(upperSum(ysHi, cY), locYHi);
        ysMid = ysLo / 2 + ysHi / 2;
      }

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
      let cRimMin: number = levelRimMin;
      let cRimMax: number = levelRimMax;
      let sStarLo: number = cAlongLo;
      let sStarHi: number = cAlongHi;
      let sStarMid: number = cAlongMid;
      let aboveRimMid: boolean = ysMid > 0;

      if (!levelPlane) {
        const esLo: number = edges[e + 23]!;
        const esHi: number = edges[e + 24]!;
        edgeSlope = edges[e + 25]!;
        secant = edges[e + 26]!;
        const secLo: number = edges[e + 27]!;
        const secHi: number = edges[e + 28]!;

        const riseAlongLo: number = mulIntLo(esLo, esHi, cAlongLo, cAlongHi);
        const riseAlongHi: number = mulIntHi(esLo, esHi, cAlongLo, cAlongHi);
        const rimUpLo: number = lowerSum(ysLo, -riseAlongHi);
        const rimUpHi: number = upperSum(ysHi, -riseAlongLo);
        aboveRimMid = ysMid > cAlongMid * edgeSlope;

        if (rimUpHi > 0) {
          cRimMin = rimUpLo > 0 ? lowerDivPos(rimUpLo, secHi) : 0;
          if (cRimMin > cPerpMin) {
            const safeRimLb: number = cRimMin * (1 - 64 * Number.EPSILON) - 64 * Number.MIN_VALUE;
            if (safeRimLb > minMagHi && safeRimLb > least) continue;
          }
          cRimMax = upperDiv(rimUpHi, secLo);
          const invSecLo: number = edges[e + 29]!;
          const invSecHi: number = edges[e + 30]!;
          const sinRimLo: number = edges[e + 31]!;
          const sinRimHi: number = edges[e + 32]!;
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
        wallX = fromX;
        wallZ = fromZ;
        wallY = ysMid > 0 ? (levelPlane ? height : edges[e + 21]!) : worldY;
      } else if (sStarLo >= flatLenHi) {
        const rxBLo: number = lowerSum(lowerSum(lowerSum(baseX, -toX), cX), locXLo);
        const rxBHi: number = upperSum(upperSum(upperSum(baseX, -toX), cX), locXHi);
        const rzBLo: number = lowerSum(lowerSum(lowerSum(baseZ, -toZ), cZ), locZLo);
        const rzBHi: number = upperSum(upperSum(upperSum(baseZ, -toZ), cZ), locZHi);
        let ysBLo: number;
        let ysBHi: number;
        let ysBMid: number;
        if (levelPlane) {
          ysBLo = levelYsLo;
          ysBHi = levelYsHi;
          ysBMid = levelYsMid;
        } else {
          ysBLo = dyBaseLo;
          ysBHi = dyBaseHi;
          if (slopeX !== 0) {
            ysBLo = lowerSum(ysBLo, edges[e + 17]!);
            ysBHi = upperSum(ysBHi, edges[e + 18]!);
          }
          if (slopeZ !== 0) {
            ysBLo = lowerSum(ysBLo, edges[e + 19]!);
            ysBHi = upperSum(ysBHi, edges[e + 20]!);
          }
          ysBLo = lowerSum(lowerSum(ysBLo, cY), locYLo);
          ysBHi = upperSum(upperSum(ysBHi, cY), locYHi);
          ysBMid = ysBLo / 2 + ysBHi / 2;
        }
        const relXB: number = rxBLo / 2 + rxBHi / 2;
        const relZB: number = rzBLo / 2 + rzBHi / 2;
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
        wallX = toX;
        wallZ = toZ;
        wallY = ysBMid > 0 ? (levelPlane ? height : edges[e + 22]!) : worldY;
      } else {
        const rxBLo: number = lowerSum(lowerSum(lowerSum(baseX, -toX), cX), locXLo);
        const rxBHi: number = upperSum(upperSum(upperSum(baseX, -toX), cX), locXHi);
        const rzBLo: number = lowerSum(lowerSum(lowerSum(baseZ, -toZ), cZ), locZLo);
        const rzBHi: number = upperSum(upperSum(upperSum(baseZ, -toZ), cZ), locZHi);
        let ysBLo: number;
        let ysBHi: number;
        if (levelPlane) {
          ysBLo = levelYsLo;
          ysBHi = levelYsHi;
        } else {
          ysBLo = dyBaseLo;
          ysBHi = dyBaseHi;
          if (slopeX !== 0) {
            ysBLo = lowerSum(ysBLo, edges[e + 17]!);
            ysBHi = upperSum(ysBHi, edges[e + 18]!);
          }
          if (slopeZ !== 0) {
            ysBLo = lowerSum(ysBLo, edges[e + 19]!);
            ysBHi = upperSum(ysBHi, edges[e + 20]!);
          }
          ysBLo = lowerSum(lowerSum(ysBLo, cY), locYLo);
          ysBHi = upperSum(upperSum(ysBHi, cY), locYHi);
        }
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
          wallX = fromX;
          wallZ = fromZ;
          wallY = ysMid > 0 ? (levelPlane ? height : edges[e + 21]!) : worldY;
        } else if (sStarMid >= flatLen) {
          const relXB: number = rxBLo / 2 + rxBHi / 2;
          const relZB: number = rzBLo / 2 + rzBHi / 2;
          const ysBMid: number = levelPlane ? levelYsMid : ysBLo / 2 + ysBHi / 2;
          wx = -relXB;
          wy = ysBMid > 0 ? -ysBMid : 0;
          wz = -relZB;
          wallX = toX;
          wallZ = toZ;
          wallY = ysBMid > 0 ? (levelPlane ? height : edges[e + 22]!) : worldY;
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
  }

  if (distOut !== undefined) {
    if (offLo >= 0) {
      // Strictly outside half-space: signed distance >= max(offLo, minMagLo).
      distOut[0] = Math.max(offLo, minMagLo);
      distOut[1] = minMagHi;
    } else if (offHi < 0 && (rimError === 0 || minMagLo > rimError)) {
      // Below the plane the walls alone tell the side. Within the footprint the signed distance
      // is -minMag in [-minMagHi, -minMagLo], and beside it the positive distance to the walls.
      distOut[0] = pointInPoly ? -minMagHi : minMagLo;
      distOut[1] = pointInPoly ? -minMagLo : minMagHi;
    } else {
      // The plane or a rim is nearer than its uncertainty: enclose both signs conservatively.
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
    if (isFar) {
      return rings.every((ring, number) => {
        const shifted: IAutoMovieVector2[] = ring.map((v) => ({
          x: ((v.x - baseX) - cX) - shiftX,
          y: ((v.y - baseZ) - cZ) - shiftZ,
        }));
        return number === 0
          ? AutoMovieGeometryPlanarGeometry.placeInRing(ORIGIN_2D, shifted) >= 0
          : AutoMovieGeometryPlanarGeometry.placeInRing(ORIGIN_2D, shifted) <= 0;
      });
    }
    const px: number = baseX + cX + shiftX;
    const pz: number = baseZ + cZ + shiftZ;
    if (
      rings.length > 0 &&
      (px < bounds[0] ||
        px > bounds[2] ||
        pz < bounds[1] ||
        pz > bounds[3])
    )
      return false;
    const point: IAutoMovieVector2 = { x: px, y: pz };
    for (let number: number = 0; number < rings.length; ++number) {
      const place: number = AutoMovieGeometryPlanarGeometry.placeInRing(
        point,
        rings[number]!,
      );
      if (number === 0 ? place < 0 : place > 0) return false;
    }
    return true;
  }
}

/** Lazily precompute edge geometry and directed-interval slope constants once per ground. */
function prepareWalls(
  ground: IClearanceGround,
  rings: readonly (readonly IAutoMovieVector2[])[],
  levelPlane: boolean,
): NonNullable<IClearanceWorkspace["groundWalls"]> {
  const { height, slopeX, slopeZ } = ground;
  let totalEdges: number = 0;
  for (let r: number = 0; r < rings.length; ++r) totalEdges += rings[r]!.length;
  const stride: number = levelPlane ? LEVEL_EDGE_STRIDE : SLOPED_EDGE_STRIDE;
  const buf: Float64Array = new Float64Array(totalEdges * stride);
  let write: number = 0;
  let hasInfiniteEdge: boolean = false;

  for (let r: number = 0; r < rings.length; ++r) {
    const ring: readonly IAutoMovieVector2[] = rings[r]!;
    const len: number = ring.length;
    for (let corner: number = 0; corner < len; ++corner) {
      const from: IAutoMovieVector2 = ring[corner]!;
      const to: IAutoMovieVector2 = ring[corner + 1 === len ? 0 : corner + 1]!;
      const ex: number = to.x - from.x;
      const ez: number = to.y - from.y;
      const flatLen: number = AutoMovieGeometryMath.hypot(ex, ez);
      if (flatLen === 0) continue;
      // An overflowing edge length cannot certify a wall separation.
      if (flatLen === Infinity) {
        hasInfiniteEdge = true;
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

      buf[write] = from.x;
      buf[write + 1] = from.y;
      buf[write + 2] = to.x;
      buf[write + 3] = to.y;
      buf[write + 4] = flatLen;
      buf[write + 5] = flatLenLo;
      buf[write + 6] = flatLenHi;
      buf[write + 7] = ux;
      buf[write + 8] = uxLo;
      buf[write + 9] = uxHi;
      buf[write + 10] = uz;
      buf[write + 11] = uzLo;
      buf[write + 12] = uzHi;

      if (!levelPlane) {
        buf[write + 13] = slopeX !== 0 ? signedProdLo(-slopeX, from.x) : 0;
        buf[write + 14] = slopeX !== 0 ? signedProdHi(-slopeX, from.x) : 0;
        buf[write + 15] = slopeZ !== 0 ? signedProdLo(-slopeZ, from.y) : 0;
        buf[write + 16] = slopeZ !== 0 ? signedProdHi(-slopeZ, from.y) : 0;
        buf[write + 17] = slopeX !== 0 ? signedProdLo(-slopeX, to.x) : 0;
        buf[write + 18] = slopeX !== 0 ? signedProdHi(-slopeX, to.x) : 0;
        buf[write + 19] = slopeZ !== 0 ? signedProdLo(-slopeZ, to.y) : 0;
        buf[write + 20] = slopeZ !== 0 ? signedProdHi(-slopeZ, to.y) : 0;
        buf[write + 21] = height + slopeX * from.x + slopeZ * from.y;
        buf[write + 22] = height + slopeX * to.x + slopeZ * to.y;

        const esLo: number = lowerSum(
          mulIntLo(slopeX, slopeX, uxLo, uxHi),
          mulIntLo(slopeZ, slopeZ, uzLo, uzHi),
        );
        const esHi: number = upperSum(
          mulIntHi(slopeX, slopeX, uxLo, uxHi),
          mulIntHi(slopeZ, slopeZ, uzLo, uzHi),
        );
        const edgeSlope: number = slopeX * ux + slopeZ * uz;
        const secant: number = AutoMovieGeometryMath.hypot(1, edgeSlope);
        const esMin: number = intervalAbsMin(esLo, esHi);
        const esMax: number = intervalAbsMax(esLo, esHi);
        const secLo: number = Math.max(1, lowerHypot3(1, esMin, 0));
        const secHi: number = upperHypot3(1, esMax, 0);
        buf[write + 23] = esLo;
        buf[write + 24] = esHi;
        buf[write + 25] = edgeSlope;
        buf[write + 26] = secant;
        buf[write + 27] = secLo;
        buf[write + 28] = secHi;
        buf[write + 29] = lowerDivPos(1, secHi);
        buf[write + 30] = upperDiv(1, secLo);
        buf[write + 31] = esLo >= 0 ? lowerDivPos(esLo, secHi) : -upperDiv(-esLo, secLo);
        buf[write + 32] = esHi >= 0 ? upperDiv(esHi, secLo) : -lowerDivPos(-esHi, secHi);
      }
      write += stride;
    }
  }
  const packed: Float64Array = write === buf.length ? buf : buf.subarray(0, write);
  return { ground, edges: packed, hasInfiniteEdge };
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
