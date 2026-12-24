import type {
  IAutoMovieProjectSoftCordSelfContact,
} from "@automovie/interface";

import { CORD_GRID_CELL_LIMIT } from "./CORD_GRID_CELL_LIMIT";
import type { ISoftCordBuffers } from "./ISoftCordBuffers";
import { cordCellNeighbours } from "./cordCellNeighbours";
import { cordGridOrigin } from "./cordGridOrigin";
import {
  prepareSeparateSoftCordSegments,
} from "./prepareSeparateSoftCordSegments";
import { softCordCellIndex } from "./softCordCellIndex";

/**
 * Prepare the projection of detected nonadjacent cord-segment penetrations
 * along the line between their closest points, with Coulomb friction, in place
 * on predicted positions. One ordered pass does not certify separation of
 * every pair.
 *
 * A cord is a one-wide lattice, its particles in index order along it and
 * segment s joining particles s and s + 1. Each segment is a capsule of the
 * domain's `thickness` (its radius). For two segments, the closest points p =
 * a0 + s (a1 - a0) and q = b0 + t (b1 - b0) come from the clamped
 * segment-segment solution of Ericson ("Real-Time Collision Detection", 2005,
 * section 5.1.9). The non-penetration constraint C = |p - q| - 2r (r the
 * radius) has gradients (1 - s) n and s n on a0 and a1 and -(1 - t) n and -t
 * n on b0 and b1, n the unit direction from q to p; an active one (C < 0) is
 * projected as a position-based constraint with those gradients and the
 * particles' inverse masses (Müller, Heidelberger, Hennix and Ratcliff 2007,
 * "Position based dynamics", section 3.3).
 *
 * Friction is the position-based Coulomb model of Macklin, Müller, Chentanez
 * and Kim 2014 ("Unified particle physics for real-time applications", ACM
 * TOG 33(4):153, section 6.1), with one coefficient for sticking and sliding:
 * the relative tangential displacement of the two closest points over the
 * step is removed entirely while it is under mu times the penetration depth,
 * and shortened by mu times the depth above it, distributed over the four
 * particles as the normal correction is.
 *
 * Candidate pairs come from a uniform grid whose cell is the longest segment
 * plus two radii, so two segments within two radii of each other have
 * midpoints in neighbouring cells. The 27-cell query follows
 * PositionBasedDynamics `aa62c44f`, `Simulation/NeighborhoodSearchSpatialHashing.cpp`
 * (Teschner et al. 2003). The grid snapshots candidate positions at the
 * start of the pass. A distant axis uses a local origin fixed for that
 * pass so translation does not erase midpoint precision. Read each source
 * segment's current cell before its query, then project the candidates in
 * ascending segment order.
 * Closest-point coincidence has no separating direction and is skipped.
 * The declared `dt * referenceSpeed <= thickness`
 * admission bound does not clamp actual particle speed; this discrete
 * projection is not continuous collision detection and cannot rule out
 * tunnelling.
 */
export function prepareProjectSoftCordSelfContact(
  props: Pick<
    IAutoMovieProjectSoftCordSelfContact.IProps,
    "count" | "radius" | "friction"
  >,
): (
  moment: Pick<
    IAutoMovieProjectSoftCordSelfContact.IProps,
    "position" | "predicted" | "inverseMass"
  >,
) => number {
  const segments: number = props.count - 1;
  const reach: number = 2 * props.radius;
  const separate: (moment: ISoftCordBuffers, a: number, b: number) => boolean =
    prepareSeparateSoftCordSegments(reach, props.friction);
  // Flat open-addressed spatial hash table with generation-stamped O(1) clear
  // and intrusive linked-list buckets (zero allocations per substep).
  let capacity: number = 16;
  const minCapacity: number = Math.max(16, segments * 4);
  while (capacity < minCapacity) capacity *= 2;
  const mask: number = capacity - 1;
  const keyX: Float64Array = new Float64Array(capacity);
  const keyY: Float64Array = new Float64Array(capacity);
  const keyZ: Float64Array = new Float64Array(capacity);
  const stamps: Uint32Array = new Uint32Array(capacity);
  const head: Int32Array = new Int32Array(capacity);
  const tail: Int32Array = new Int32Array(capacity);
  const nextSeg: Int32Array = new Int32Array(Math.max(0, segments));
  const xs: number[] = [];
  const ys: number[] = [];
  const zs: number[] = [];
  const candBuf: Int32Array = new Int32Array(Math.max(0, segments));
  let generation: number = 0;

  return (
    moment: Pick<
      IAutoMovieProjectSoftCordSelfContact.IProps,
      "position" | "predicted" | "inverseMass"
    >,
  ): number => {
    // The pair projection reads the positions and the inverse masses from
    // `moment`; the grid needs only the predicted positions.
    const { predicted }: typeof moment = moment;
    if (segments < 3) return 0;

    // The grid: a cell the longest segment plus two radii wide.
    // IEEE-754 sqrt is monotone, so sqrt(max(d^2)) is bit-identical to max(sqrt(d^2)).
    let longestSq: number = 0;
    for (let s: number = 0; s < segments; ++s) {
      const a3: number = s * 3;
      const dx: number = predicted[a3]! - predicted[a3 + 3]!;
      const dy: number = predicted[a3 + 1]! - predicted[a3 + 4]!;
      const dz: number = predicted[a3 + 2]! - predicted[a3 + 5]!;
      const d2: number = dx * dx + dy * dy + dz * dz;
      if (d2 > longestSq) longestSq = d2;
    }
    const longest: number = Math.sqrt(longestSq);
    const cell: number = longest + reach;
    const originX: number = cordGridOrigin(predicted[0]!, cell, segments);
    const originY: number = cordGridOrigin(predicted[1]!, cell, segments);
    const originZ: number = cordGridOrigin(predicted[2]!, cell, segments);

    if (generation === 0xffffffff) {
      stamps.fill(0);
      generation = 0;
    }
    const stamp: number = ++generation;

    // Every candidate's coordinates are read before any pair is separated.
    // Inserting in ascending order `2..segments-1` keeps every bucket sorted.
    let minCellX: number = Infinity;
    let maxCellX: number = -Infinity;
    let minCellY: number = Infinity;
    let maxCellY: number = -Infinity;
    let minCellZ: number = Infinity;
    let maxCellZ: number = -Infinity;
    for (let b: number = 2; b < segments; ++b) {
      const x: number = softCordCellIndex(predicted, cell, b, 0, originX);
      const y: number = softCordCellIndex(predicted, cell, b, 1, originY);
      const z: number = softCordCellIndex(predicted, cell, b, 2, originZ);
      if (x < minCellX) minCellX = x;
      if (x > maxCellX) maxCellX = x;
      if (y < minCellY) minCellY = y;
      if (y > maxCellY) maxCellY = y;
      if (z < minCellZ) minCellZ = z;
      if (z > maxCellZ) maxCellZ = z;
      let slot: number = cordCellHash(x, y, z, mask);
      while (stamps[slot] === stamp) {
        if (keyX[slot] === x && keyY[slot] === y && keyZ[slot] === z) break;
        slot = (slot + 1) & mask;
      }
      nextSeg[b] = -1;
      if (stamps[slot] !== stamp) {
        stamps[slot] = stamp;
        keyX[slot] = x;
        keyY[slot] = y;
        keyZ[slot] = z;
        head[slot] = b;
        tail[slot] = b;
      } else {
        nextSeg[tail[slot]!] = b;
        tail[slot] = b;
      }
    }

    const fastLimit: number = CORD_GRID_CELL_LIMIT - 2;
    let contacts: number = 0;
    for (let a: number = 0; a + 2 < segments; ++a) {
      const minimum: number = a + 2;
      const cx: number = softCordCellIndex(predicted, cell, a, 0, originX);
      const cy: number = softCordCellIndex(predicted, cell, a, 1, originY);
      const cz: number = softCordCellIndex(predicted, cell, a, 2, originZ);
      let candCount: number = 0;
      let firstSlot: number = -1;
      if (
        Math.abs(cx) < fastLimit &&
        Math.abs(cy) < fastLimit &&
        Math.abs(cz) < fastLimit
      ) {
        const xStart: number = cx - 1 > minCellX ? cx - 1 : minCellX;
        const xEnd: number = cx + 1 < maxCellX ? cx + 1 : maxCellX;
        const yStart: number = cy - 1 > minCellY ? cy - 1 : minCellY;
        const yEnd: number = cy + 1 < maxCellY ? cy + 1 : maxCellY;
        const zStart: number = cz - 1 > minCellZ ? cz - 1 : minCellZ;
        const zEnd: number = cz + 1 < maxCellZ ? cz + 1 : maxCellZ;
        for (let x: number = xStart; x <= xEnd; ++x) {
          const hx: number = Math.imul(x | 0, 73856093);
          for (let y: number = yStart; y <= yEnd; ++y) {
            const hxy: number = hx ^ Math.imul(y | 0, 19349663);
            for (let z: number = zStart; z <= zEnd; ++z) {
              let slot: number = ((hxy ^
                Math.imul(z | 0, 83492791)) >>>
                0) &
                mask;
              let found: number = -1;
              while (stamps[slot] === stamp) {
                if (keyX[slot] === x && keyY[slot] === y && keyZ[slot] === z) {
                  found = slot;
                  break;
                }
                slot = (slot + 1) & mask;
              }
              if (found === -1 || tail[found]! < minimum) continue;
              if (firstSlot === -1) {
                firstSlot = found;
                continue;
              }
              if (candCount === 0) {
                for (
                  let cur: number = head[firstSlot]!;
                  cur !== -1;
                  cur = nextSeg[cur]!
                )
                  if (cur >= minimum) candBuf[candCount++] = cur;
              }
              for (
                let cur: number = head[found]!;
                cur !== -1;
                cur = nextSeg[cur]!
              )
                if (cur >= minimum) candBuf[candCount++] = cur;
            }
          }
        }
      } else {
        cordCellNeighbours(cx, xs);
        cordCellNeighbours(cy, ys);
        cordCellNeighbours(cz, zs);
        for (let ix: number = 0; ix < xs.length; ++ix) {
          const x: number = xs[ix]!;
          const hx: number = Math.imul(x | 0, 73856093);
          for (let iy: number = 0; iy < ys.length; ++iy) {
            const y: number = ys[iy]!;
            const hxy: number = hx ^ Math.imul(y | 0, 19349663);
            for (let iz: number = 0; iz < zs.length; ++iz) {
              const z: number = zs[iz]!;
              let slot: number = ((hxy ^
                Math.imul(z | 0, 83492791)) >>>
                0) &
                mask;
              let found: number = -1;
              while (stamps[slot] === stamp) {
                if (keyX[slot] === x && keyY[slot] === y && keyZ[slot] === z) {
                  found = slot;
                  break;
                }
                slot = (slot + 1) & mask;
              }
              if (found === -1 || tail[found]! < minimum) continue;
              if (firstSlot === -1) {
                firstSlot = found;
                continue;
              }
              if (candCount === 0) {
                for (
                  let cur: number = head[firstSlot]!;
                  cur !== -1;
                  cur = nextSeg[cur]!
                )
                  if (cur >= minimum) candBuf[candCount++] = cur;
              }
              for (
                let cur: number = head[found]!;
                cur !== -1;
                cur = nextSeg[cur]!
              )
                if (cur >= minimum) candBuf[candCount++] = cur;
            }
          }
        }
      }
      if (firstSlot === -1) continue;
      if (candCount === 0) {
        // The only contributing bucket already stores segments in ascending order.
        for (
          let cur: number = head[firstSlot]!;
          cur !== -1;
          cur = nextSeg[cur]!
        )
          if (cur >= minimum && separate(moment, a, cur)) ++contacts;
        continue;
      }
      for (let i: number = 1; i < candCount; ++i) {
        const key: number = candBuf[i]!;
        let j: number = i - 1;
        while (j >= 0 && candBuf[j]! > key) {
          candBuf[j + 1] = candBuf[j]!;
          --j;
        }
        candBuf[j + 1] = key;
      }
      for (let i: number = 0; i < candCount; ++i)
        if (separate(moment, a, candBuf[i]!)) ++contacts;
    }
    return contacts;
  };
}

function cordCellHash(x: number, y: number, z: number, mask: number): number {
  const h: number =
    (Math.imul(x | 0, 73856093) ^
      Math.imul(y | 0, 19349663) ^
      Math.imul(z | 0, 83492791)) >>> 0;
  return h & mask;
}
