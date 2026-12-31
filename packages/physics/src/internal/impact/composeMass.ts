import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMoviePhysicsImpact } from "../../services/AutoMoviePhysicsImpact";
import type { IImpactMovement } from "./IImpactMovement";

/**
 * Compose the mass matrix of a tree of links in its unknown speeds.
 *
 * All links behind one movement act as one rigid body with the summed mass, first
 * moment and inertia. The momentum of that body at one unit of the movement, read along
 * each movement that carries it too, is one entry. Two movements of which none carries
 * the other share no entry.
 *
 * @param movements The unknown speeds, a carrier before what it carries.
 * @param origin The common point of all moments, metres.
 * @returns The matrix row by row.
 * @reference [RBDL](https://github.com/rbdl/rbdl): composite rigid-body mass matrix
 *   assembly over a kinematic tree
 * @reference Featherstone, Rigid Body Dynamics Algorithms, 2008, chapter 6.
 */
export function composeMass(
  links: readonly AutoMoviePhysicsImpact.ILink[],
  movements: readonly IImpactMovement[],
  origin: IAutoMovieVector3,
): Float64Array {
  const size: number = movements.length;
  const matrix: Float64Array = new Float64Array(size * size);
  if (size === 0) return matrix;
  const linkCount: number = links.length;
  // Flat mass, first moment, and xx, yy, zz, yz, zx, xy of the inertia about the origin.
  const own: Float64Array = new Float64Array(10 * linkCount);
  const ox: number = origin.x;
  const oy: number = origin.y;
  const oz: number = origin.z;
  for (let i: number = 0; i < linkCount; ++i) {
    const { mass, centre, inertia } = links[i]!;
    const m: number = mass ?? 0;
    const x: number = centre.x - ox;
    const y: number = centre.y - oy;
    const z: number = centre.z - oz;
    const at: number = 10 * i;
    own[at] = m;
    own[at + 1] = m * x;
    own[at + 2] = m * y;
    own[at + 3] = m * z;
    own[at + 4] = inertia[0]! + m * (y * y + z * z);
    own[at + 5] = inertia[1]! + m * (z * z + x * x);
    own[at + 6] = inertia[2]! + m * (x * x + y * y);
    own[at + 7] = inertia[3]! - m * y * z;
    own[at + 8] = inertia[4]! - m * z * x;
    own[at + 9] = inertia[5]! - m * x * y;
  }

  // Deduplicate identical (link, last) intervals (e.g. 6-DOF root, 3-DOF ball joints)
  // and accumulate nested DFS subtree inertias bottom-up in O(links + movements) with pure addition.
  const stride: number = linkCount + 1;
  const intervalMap: Map<number, number> = new Map();
  const uniqueLinks: number[] = [];
  const uniqueLasts: number[] = [];
  const uidRows: number[][] = [];
  const rowToUid: Int32Array = new Int32Array(size);
  for (let row: number = 0; row < size; ++row) {
    const { link, last } = movements[row]!;
    const key: number = link * stride + last;
    let uid: number | undefined = intervalMap.get(key);
    if (uid === undefined) {
      uid = uniqueLinks.length;
      intervalMap.set(key, uid);
      uniqueLinks.push(link);
      uniqueLasts.push(last);
      uidRows.push([row]);
    } else {
      uidRows[uid]!.push(row);
    }
    rowToUid[row] = uid;
  }
  const uniqueCount: number = uniqueLinks.length;
  const order: number[] = Array.from({ length: uniqueCount }, (_, i) => i);
  order.sort((a, b) => {
    const dl: number = uniqueLinks[a]! - uniqueLinks[b]!;
    return dl !== 0 ? dl : uniqueLasts[b]! - uniqueLasts[a]!;
  });
  const sums: Float64Array = new Float64Array(10 * uniqueCount);
  const parentUid: Int32Array = new Int32Array(uniqueCount).fill(-1);
  let allNested: boolean = true;
  const stackLink: number[] = [];
  const stackLast: number[] = [];
  const stackUid: number[] = [];
  for (let o: number = uniqueCount - 1; o >= 0; --o) {
    const uid: number = order[o]!;
    const link: number = uniqueLinks[uid]!;
    const last: number = uniqueLasts[uid]!;
    const dst: number = 10 * uid;
    // Check if the stack top intervals are properly nested inside [link, last].
    let nested: boolean = true;
    let idx: number = link;
    while (idx <= last) {
      const top: number = stackLink.length - 1;
      if (top >= 0 && stackLink[top]! <= last) {
        const cLink: number = stackLink[top]!;
        const cLast: number = stackLast[top]!;
        if (cLink < idx || cLast > last) {
          nested = false;
          break;
        }
        for (let j: number = idx; j < cLink; ++j) {
          const src: number = 10 * j;
          for (let k: number = 0; k < 10; ++k) sums[dst + k]! += own[src + k]!;
        }
        const cUid: number = stackUid[top]!;
        parentUid[cUid] = uid;
        const cSrc: number = 10 * cUid;
        for (let k: number = 0; k < 10; ++k) sums[dst + k]! += sums[cSrc + k]!;
        stackLink.pop();
        stackLast.pop();
        stackUid.pop();
        idx = cLast + 1;
      } else {
        for (let j: number = idx; j <= last; ++j) {
          const src: number = 10 * j;
          for (let k: number = 0; k < 10; ++k) sums[dst + k]! += own[src + k]!;
        }
        break;
      }
    }
    if (!nested) {
      allNested = false;
      sums.fill(0, dst, dst + 10);
      for (let j: number = link; j <= last; ++j) {
        const src: number = 10 * j;
        for (let k: number = 0; k < 10; ++k) sums[dst + k]! += own[src + k]!;
      }
      stackLink.length = 0;
      stackLast.length = 0;
      stackUid.length = 0;
    } else {
      stackLink.push(link);
      stackLast.push(last);
      stackUid.push(uid);
    }
  }

  for (let row: number = 0; row < size; ++row) {
    const { turn, way } = movements[row]!;
    const uid: number = rowToUid[row]!;
    const at: number = 10 * uid;
    const m: number = sums[at]!;
    const hx: number = sums[at + 1]!;
    const hy: number = sums[at + 2]!;
    const hz: number = sums[at + 3]!;
    const xx: number = sums[at + 4]!;
    const yy: number = sums[at + 5]!;
    const zz: number = sums[at + 6]!;
    const yz: number = sums[at + 7]!;
    const zx: number = sums[at + 8]!;
    const xy: number = sums[at + 9]!;
    const tx: number = turn.x;
    const ty: number = turn.y;
    const tz: number = turn.z;
    const wx: number = way.x;
    const wy: number = way.y;
    const wz: number = way.z;
    const spinX: number = (hy * wz - hz * wy) + xx * tx + xy * ty + zx * tz;
    const spinY: number = (hz * wx - hx * wz) + xy * tx + yy * ty + yz * tz;
    const spinZ: number = (hx * wy - hy * wx) + zx * tx + yz * ty + zz * tz;
    const pushX: number = m * wx - (hy * tz - hz * ty);
    const pushY: number = m * wy - (hz * tx - hx * tz);
    const pushZ: number = m * wz - (hx * ty - hy * tx);
    if (allNested) {
      for (let u: number = uid; u >= 0; u = parentUid[u]!) {
        const cols = uidRows[u]!;
        for (let k: number = 0; k < cols.length; ++k) {
          const column: number = cols[k]!;
          if (column > row) break;
          const carrier: IImpactMovement = movements[column]!;
          const entry: number =
            carrier.turn.x * spinX +
            carrier.turn.y * spinY +
            carrier.turn.z * spinZ +
            carrier.way.x * pushX +
            carrier.way.y * pushY +
            carrier.way.z * pushZ;
          matrix[row * size + column] = entry;
          matrix[column * size + row] = entry;
        }
      }
    } else {
      const link: number = uniqueLinks[uid]!;
      const last: number = uniqueLasts[uid]!;
      for (let column: number = 0; column <= row; ++column) {
        const carrier: IImpactMovement = movements[column]!;
        if (carrier.link > link || carrier.last < last) continue;
        const entry: number =
          carrier.turn.x * spinX +
          carrier.turn.y * spinY +
          carrier.turn.z * spinZ +
          carrier.way.x * pushX +
          carrier.way.y * pushY +
          carrier.way.z * pushZ;
        matrix[row * size + column] = entry;
        matrix[column * size + row] = entry;
      }
    }
  }
  return matrix;
}
