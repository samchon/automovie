import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IOpenWay } from "./IOpenWay";
import type { IRegionReach } from "./IRegionReach";
import type { IRegionSide } from "./IRegionSide";
import { SUPPORT_RESOLUTION } from "./SUPPORT_RESOLUTION";
import { boundRegion } from "./boundRegion";
import { outlineRegion } from "./outlineRegion";

/**
 * Trace the boundary of a convex level region by its farthest places.
 *
 * Follows Bretl and Lall, Testing Static Equilibrium for Legged Robots, IEEE
 * Transactions on Robotics 24(4), 2008: the sides of the places found so far are
 * searched along their own normals, and the region either ends at a side or has a place
 * beyond it, which joins the others. Unlike there the stop is a distance at each side
 * instead of an area, and a direction without an end is an answer instead of a failure.
 *
 * The rim of an opening is straight or curved. Along a curved one no side is
 * finite, because each has farther places that lie beyond it by ever less. There
 * the side leans in by the tolerance over one extent of the contacts, which makes
 * its search end with a proof.
 *
 * @reference [stability-polygon](https://github.com/haudren/stability-polygon): the
 * search along the normals of the sides
 * @param search The farthest place along a level unit direction.
 * @param extent Farthest contact from the mean of all, metres.
 * @param tolerance How far the region may pass a side, metres. Along an opening
 *   it is that far for each extent.
 */
export function traceSupportRegion(
  search: (x: number, z: number, excessLimit?: number) => IRegionReach,
  extent: number,
  tolerance: number,
  coarseTolerance?: number,
  captureLoads?: () => Float64Array,
) {
  const near: number = SUPPORT_RESOLUTION * extent;
  const lean: number = tolerance / extent;
  const fineExcess: number = SUPPORT_RESOLUTION * (1 / 64) * extent;
  const useCoarse: boolean =
    coarseTolerance !== undefined && coarseTolerance > fineExcess;
  const cornerNear: number = Math.min(near, tolerance / 2);
  const places: IRegionReach[] = [];
  let open: IOpenWay[] = [];
  const searchedX: number[] = [];
  const searchedZ: number[] = [];
  const searchedOut: IRegionReach[] = [];
  const searchedFine: number[] = [];
  let lastReached: IRegionReach | null = null;

  /** Attach lazy contact-force witnesses only when a searched place is kept as a vertex. */
  function withLoads(found: IRegionReach, dirX: number, dirZ: number): IRegionReach {
    if (captureLoads === undefined || found.loads !== null) return found;
    if (found !== lastReached) search(dirX, dirZ);
    const stamped: IRegionReach = { ...found, loads: captureLoads() };
    for (let i: number = searchedOut.length - 1; i >= 0; --i)
      if (searchedOut[i] === found) {
        searchedOut[i] = stamped;
        break;
      }
    if (lastReached === found) lastReached = stamped;
    return stamped;
  }

  /** Search each direction once, optionally refining a coarse probe in place when a side certifies. */
  function reach(x: number, z: number, fine: boolean, scanLimit: number = searchedX.length): IRegionReach {
    for (let i: number = 0; i < scanLimit; ++i)
      if (Object.is(searchedX[i], x) && Object.is(searchedZ[i], z)) {
        if (!fine || searchedFine[i] === 1) return searchedOut[i]!;
        const refined: IRegionReach = search(x, z);
        lastReached = refined;
        searchedOut[i] = refined;
        searchedFine[i] = 1;
        return refined;
      }
    const found: IRegionReach =
      useCoarse && !fine ? search(x, z, coarseTolerance) : search(x, z);
    lastReached = found;
    searchedX.push(x);
    searchedZ.push(z);
    searchedOut.push(found);
    searchedFine.push(
      !useCoarse ||
        fine ||
        found.open ||
        found.excess * Math.max(1, found.held) <= fineExcess
        ? 1
        : 0,
    );
    return found;
  }

  /** Take in an open direction, and tell whether it says anything new. */
  function widen({ x, z }: IRegionReach, way: IOpenWay | undefined): boolean {
    const beside: boolean = way !== undefined && way.x * x + way.z * z > 0 &&
      Math.abs(cross(way, { x, z })) <= lean;
    const known: IOpenWay | undefined = open.find((other) =>
      other.x * x + other.z * z > 0 && Math.abs(cross(other, { x, z })) <= SUPPORT_RESOLUTION);
    if (known) {
      if (known !== way || known.curved) return false;
      open =
        open.map((other) => (other === known ? { ...known, curved: true } : other));
      return true;
    }
    open.push({ x, z, curved: beside || way?.curved === true });
    // A direction between two others adds nothing to them.
    for (const middle of [...open])
      if (open.some((from) => cross(from, middle) > 0 && open.some((to) =>
        cross(middle, to) > 0 && cross(from, to) > SUPPORT_RESOLUTION)))
        open = open.filter((other) => other !== middle);
    return true;
  }

  /** Take in what a search found, unless it is known. */
  function take(found: IRegionReach, dirX: number, dirZ: number, way?: IOpenWay): boolean {
    if (found.open) return widen(found, way);
    const known: boolean = places.includes(found);
    if (!known) places.push(withLoads(found, dirX, dirZ));
    return !known;
  }

  for (const [x, z] of [[1, 0], [0, 1], [-1, 0], [0, -1]] as const)
    take(reach(x, z, false), x, z);

  // Fast O(M) bounded convex edge-splitting path: starting from the initial >= 3-vertex CCW
  // hull, each certified edge is finalized immediately and each subdivided edge splits into
  // two strictly convex adjacent edges, avoiding repeated full-hull rebuilds and O(M^2) scans.
  if (open.length === 0) {
    const initial: IRegionReach[] = outlineRegion(places, cornerNear);
    if (initial.length >= 3) {
      const ringPt: IRegionReach[] = initial.slice();
      const m0: number = ringPt.length;
      const ringPrev: number[] = new Array(m0);
      const ringNext: number[] = new Array(m0);
      const sideNx: number[] = new Array(m0);
      const sideNz: number[] = new Array(m0);
      const sideOff: number[] = new Array(m0);
      const sideProof: (IRegionReach | undefined)[] = new Array(m0);
      const edgeStack: number[] = [];
      for (let i: number = 0; i < m0; ++i) {
        ringPrev[i] = (i + m0 - 1) % m0;
        ringNext[i] = (i + 1) % m0;
      }
      // Push in reverse so the stack pops edges in counter-clockwise order with warm adjacent bases.
      for (let i: number = m0 - 1; i >= 0; --i) edgeStack.push(i);
      const axisCount: number = searchedX.length;
      let fastOk: boolean = true;
      while (edgeStack.length > 0) {
        const u: number = edgeStack.pop()!;
        const v: number = ringNext[u]!;
        const a: IRegionReach = ringPt[u]!;
        const b: IRegionReach = ringPt[v]!;
        const dx: number = b.x - a.x;
        const dz: number = b.z - a.z;
        const len: number = AutoMovieGeometryMath.hypot(dx, dz);
        if (len <= cornerNear) {
          fastOk = false;
          break;
        }
        const nx: number = dz / len;
        const nz: number = -dx / len;
        const dA: number = nx * a.x + nz * a.z;
        const dB: number = nx * b.x + nz * b.z;
        const offset: number = dA > dB ? dA : dB;
        // Strictly convex subdivision generates pairwise distinct normals; only the 4 initial
        // axis probes can ever collide with a generated edge normal.
        let found: IRegionReach = reach(nx, nz, false, axisCount);
        let isOpen: boolean = found.open;
        if (isOpen) {
          take(found, nx, nz);
          fastOk = false;
          break;
        }
        let exceeds: boolean = nx * found.x + nz * found.z - offset > tolerance;
        if (useCoarse && !exceeds) {
          const hitIdx: number = searchedX.length - 1;
          if (Object.is(searchedX[hitIdx], nx) && Object.is(searchedZ[hitIdx], nz)) {
            if (searchedFine[hitIdx] === 0) {
              const refined: IRegionReach = search(nx, nz);
              lastReached = refined;
              searchedOut[hitIdx] = refined;
              searchedFine[hitIdx] = 1;
              found = refined;
            }
          } else {
            found = reach(nx, nz, true, axisCount);
          }
          isOpen = found.open;
          if (isOpen) {
            take(found, nx, nz);
            fastOk = false;
            break;
          }
          exceeds = nx * found.x + nz * found.z - offset > tolerance;
        }
        if (!exceeds) {
          sideNx[u] = nx;
          sideNz[u] = nz;
          sideOff[u] = offset;
          sideProof[u] = found;
          continue;
        }
        // New vertex strictly beyond edge (a, b): verify strict CCW convexity with both neighbors.
        const p: IRegionReach = ringPt[ringPrev[u]!]!;
        const q: IRegionReach = ringPt[ringNext[v]!]!;
        const tPrev: number = (a.x - p.x) * (found.z - a.z) - (a.z - p.z) * (found.x - a.x);
        const tMid: number = (found.x - a.x) * (b.z - found.z) - (found.z - a.z) * (b.x - found.x);
        const tNext: number = (b.x - found.x) * (q.z - b.z) - (b.z - found.z) * (q.x - b.x);
        const stamped: IRegionReach = withLoads(found, nx, nz);
        if (!places.includes(stamped)) places.push(stamped);
        if (!(tPrev > 0 && tMid > 0 && tNext > 0)) {
          fastOk = false;
          break;
        }
        const w: number = ringPt.length;
        ringPt.push(stamped);
        ringPrev.push(u);
        ringNext.push(v);
        sideNx.push(0);
        sideNz.push(0);
        sideOff.push(0);
        sideProof.push(undefined);
        ringNext[u] = w;
        ringPrev[v] = w;
        // Push (w, v) first then (u, w) so DFS walks CCW from u -> w -> v.
        edgeStack.push(w);
        edgeStack.push(u);
      }
      if (fastOk) {
        const count: number = ringPt.length;
        // Find edge with minimum counter-clockwise direction matching `boundRegion`'s sort order.
        let first: number = 0;
        let cur: number = ringNext[0]!;
        for (let k: number = 1; k < count; ++k) {
          if (
            compareSideDir(
              sideNx[cur]!,
              sideNz[cur]!,
              sideNx[first]!,
              sideNz[first]!,
            ) < 0
          )
            first = cur;
          cur = ringNext[cur]!;
        }
        const provedSides: (IRegionSide & { readonly proof: IRegionReach })[] =
          new Array(count);
        const corners: IRegionReach[] = [];
        cur = first;
        for (let k: number = 0; k < count; ++k) {
          provedSides[k] = {
            x: sideNx[cur]!,
            z: sideNz[cur]!,
            offset: sideOff[cur]!,
            proof: sideProof[cur]!,
          };
          const corner: IRegionReach = ringPt[ringNext[cur]!]!;
          const prevCorner: IRegionReach | undefined = corners[corners.length - 1];
          if (
            prevCorner === undefined ||
            AutoMovieGeometryMath.hypot(
              prevCorner.x - corner.x,
              prevCorner.z - corner.z,
            ) > cornerNear
          )
            corners.push(corner);
          cur = ringNext[cur]!;
        }
        if (
          corners.length > 1 &&
          AutoMovieGeometryMath.hypot(
            corners[0]!.x - corners[corners.length - 1]!.x,
            corners[0]!.z - corners[corners.length - 1]!.z,
          ) <= cornerNear
        )
          corners.pop();
        return { sides: provedSides, corners, open };
      }
    }
  }

  /** Converged finite sides already certified within tolerance so later iterations skip them without string keys. */
  const certX: number[] = [];
  const certZ: number[] = [];
  const certOff: number[] = [];
  const certProof: IRegionReach[] = [];

  function findCertified(
    x: number,
    z: number,
    offset: number,
  ): IRegionReach | undefined {
    for (let i: number = 0; i < certX.length; ++i)
      if (
        Object.is(certX[i], x) &&
        Object.is(certZ[i], z) &&
        Object.is(certOff[i], offset)
      )
        return certProof[i]!;
    return undefined;
  }

  // Bound hull-outline vertex simplification by half the side tolerance so no apex above tolerance is dropped;
  // if cumulative splicing still leaves any finite side contradictory, retry once without simplification (0).
  let simplify: number = cornerNear;
  let sides: IRegionSide[] = [];
  for (let settled: boolean = false; !settled; ) {
    settled = true;
    let unresolvedFinite: boolean = false;
    sides = boundRegion(places, open, simplify, lean, sides);
    for (let i: number = 0; i < sides.length; ++i) {
      const { x, z, offset, way } = sides[i]!;
      if (way === undefined && findCertified(x, z, offset) !== undefined)
        continue;
      let found: IRegionReach = reach(x, z, false);
      let isOpen: boolean = found.open;
      let exceeds: boolean = x * found.x + z * found.z - offset > tolerance;
      // Refine a candidate certified side immediately while the simplex basis is warm on (x, z).
      if (useCoarse && !isOpen && !exceeds) {
        found = reach(x, z, true);
        isOpen = found.open;
        exceeds = x * found.x + z * found.z - offset > tolerance;
      }
      if ((isOpen || exceeds) && take(found, x, z, way)) {
        settled = false;
      } else if (way === undefined && !isOpen && !exceeds) {
        certX.push(x);
        certZ.push(z);
        certOff.push(offset);
        certProof.push(found);
      } else if (!isOpen && exceeds) {
        unresolvedFinite = true;
      }
    }
    if (settled && unresolvedFinite && simplify > 0) {
      simplify = 0;
      certX.length = 0;
      certZ.length = 0;
      certOff.length = 0;
      certProof.length = 0;
      settled = false;
    }
  }
  // Drop open sides and any finite side still contradicted beyond tolerance so no uncertified side is returned as proven.
  const provedSides: (IRegionSide & { readonly proof: IRegionReach })[] = [];
  for (let i: number = 0; i < sides.length; ++i) {
    const side: IRegionSide = sides[i]!;
    const certifiedProof: IRegionReach | undefined =
      side.way === undefined ? findCertified(side.x, side.z, side.offset) : undefined;
    if (certifiedProof !== undefined) {
      provedSides.push({ ...side, proof: certifiedProof });
      continue;
    }
    const found: IRegionReach = reach(side.x, side.z, true);
    if (!found.open && side.x * found.x + side.z * found.z - side.offset <= tolerance)
      provedSides.push({ ...side, proof: found });
  }

  // Two sides meet in a corner, and a side without an end touches the region at one place.
  const corners: IRegionReach[] = [];
  for (let i: number = 0; i < provedSides.length; ++i) {
    const side = provedSides[i]!;
    const next = provedSides[(i + 1) % provedSides.length]!;
    const meets: boolean = cross(side, next) > SUPPORT_RESOLUTION;
    const x: number = meets ? side.x + next.x : side.x;
    const z: number = meets ? side.z + next.z : side.z;
    let corner: IRegionReach = places[0]!;
    let most: number = x * corner.x + z * corner.z;
    for (let j: number = 1; j < places.length; ++j) {
      const place: IRegionReach = places[j]!;
      const dot: number = x * place.x + z * place.z;
      if (dot > most) {
        most = dot;
        corner = place;
      }
    }
    let far: boolean = true;
    for (let j: number = 0; j < corners.length; ++j) {
      const other: IRegionReach = corners[j]!;
      if (AutoMovieGeometryMath.hypot(other.x - corner.x, other.z - corner.z) <= cornerNear) {
        far = false;
        break;
      }
    }
    if (far) corners.push(corner);
  }
  return {
    sides: provedSides,
    corners,
    open,
  };
}

/** Sine of the turn from one level direction to another, seen from above the plane x, z. */
function cross(
  from: Readonly<{ x: number; z: number }>,
  to: Readonly<{ x: number; z: number }>,
): number {
  return from.x * to.z - from.z * to.x;
}

/** Counter-clockwise direction comparison matching `boundRegion`'s `compareDirection`. */
function compareSideDir(ax: number, az: number, bx: number, bz: number): number {
  const halfA: number = az < 0 ? 0 : az === 0 && ax < 0 ? 2 : 1;
  const halfB: number = bz < 0 ? 0 : bz === 0 && bx < 0 ? 2 : 1;
  if (halfA !== halfB) return halfA - halfB;
  return bx * az - bz * ax;
}
