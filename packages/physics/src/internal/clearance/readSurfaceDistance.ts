import {
  AutoMovieGeometrySeparationOperations,
  AutoMovieGeometryTriangleGeometryOperations,
} from "@automovie/geometry";

import type { IClearanceConvex } from "./IClearanceConvex";
import type { IClearanceReadout } from "./IClearanceReadout";
import type { IClearanceSurface } from "./IClearanceSurface";
import type { IClearanceWorkspace } from "./IClearanceWorkspace";
import type { ISurfaceFrontier } from "./ISurfaceFrontier";
import type { ISurfaceWitness } from "./ISurfaceWitness";
import { SURFACE_TREE_HEADER } from "./SURFACE_TREE_HEADER";
import { carryPoint } from "./carryPoint";
import { centreDifference } from "./centreDifference";
import { copyReadout } from "./copyReadout";
import { localConvex } from "./localConvex";
import { lowerSum } from "./lowerSum";
import { placePoint } from "./placePoint";
import { readBallDistanceToSurface } from "./readBallDistanceToSurface";
import { readMargin } from "./readMargin";
import { readSurfaceSpot } from "./readSurfaceSpot";
import { searchSurface } from "./searchSurface";
import { searchSurfaces } from "./searchSurfaces";
import { turnDirection } from "./turnDirection";
import { upperSum } from "./upperSum";
import { visitSurfaceCorners } from "./visitSurfaceCorners";
import { writeWitness } from "./writeWitness";

/**
 * Read the distance of a solid A from a surface B, or with `inside` what is left from A
 * to that surface around it.
 *
 * Uses BVH-accelerated closest-point and GJK/EPA separation queries (Ericson,
 * *Real-Time Collision Detection*, Morgan Kaufmann, 2005, ch. 5 and ch. 9)
 * paired with projected-gradient descent on the convex triangle simplex
 * (Nocedal and Wright, *Numerical Optimization*, 2nd ed., ch. 16) to witness
 * off-centre and thin through-cuts against closed surfaces. When the bracket
 * (`<= 40` halvings down to `edge`) or local refinement (`<= 16` steps) ends,
 * the function retains the deepest witnessed A-side point in `out.far` and a
 * conservative certified lower bound `out.near <= out.far` (`exact: false`
 * whenever `out.near < out.far`). Both hold up to the rounding in `out.under` and `out.over`.
 *
 * The distance of a volume is that of its points: outward positive, and within the
 * volume negative by the way to the nearest wall. For A it is the least over all points
 * of its corners' hull, less its radius, and over all points of B within A. As long as
 * this hull does not touch the surface it is exact, so a round solid may lie as deep as
 * its radius. Where the hull itself cuts the surface, the corners give a depth that is
 * really there.
 *
 * How deep it lies at most follows from moving it out. A way of one length changes the
 * distance by that length at most, so what is read where A is free, less the way to that
 * place, is not passed. A solid that lies on a wall leaves it along the direction of its
 * deepest corner, and then both numbers are one. They differ where another way out is
 * shorter than the depth that a corner tells, or where only edges cross.
 *
 * An open mesh has no inside. A convex solid can still cut its faces.
 * Its signed depth is the deepest separation needed against any one face.
 *
 * @param resolve Whether the caller needs the rounded distance to an admitted mesh face.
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
  options?: {
    readonly outsideProven?: boolean;
    readonly refineNear?: boolean;
    readonly frontier?: ISurfaceFrontier | undefined;
    readonly witness?: ISurfaceWitness | undefined;
    /** Metres within which the depth of a cut is asked. Absent, it is refined to the touch band. */
    readonly tolerance?: number;
  },
  resolve: boolean = false,
): boolean {
  if (
    a.type === "convex" &&
    a.corners.count === 1 &&
    a.corners.disc === null
  )
    return readBallDistanceToSurface(
      type,
      a,
      atA,
      b,
      atB,
      places,
      within,
      work,
      out,
    );
  const { corners } = a;
  const { radius } = corners;
  const spread = a.type === "convex" ? a.spread : 0;
  const edge = TOUCH * (corners.reach + b.corners.reach);
  const touch = edge - radius;
  let initial: number | undefined;
  out.under = 0;
  out.over = 0;
  const face = resolve && a.type === "convex" && !spread && !a.enclosure ? type : undefined;
  if (a.type === "convex" && (b.solid.kind === "mesh" || b.solid.kind === "terrain") &&
    (type === "apart" || face)) {
    // Keep both original placements until Geometry has compared the
    // supports. A rounded relative pose alone can erase the whole gap.
    const origin = b.corners.origin;
    initial = searchSurface(
      a.corners, atA, b.tree, atB, places, b.closed ? Math.max(within, touch + edge) : within,
      b.closed ? touch : -Infinity, work, origin ? undefined : options?.frontier,
      origin ? undefined : options?.witness, out, origin, face,
    );
    ({ under: out.under, over: out.over } = work.searchError);
    if (!b.closed || (initial < Infinity && work.supportingFace)) {
      if (lowerSum(initial, -out.under) >= within) return false;
      if (spread > 0) {
        out.far = upperSum(out.far, spread);
        work.trialGap = undefined;
      }
      return true;
    }
  }
  if (a.corners.local || b.corners.local) {
    // Rebase once for the whole tree walk, including containment scans,
    // depth refinement and both witnesses. The rounded displacement
    // cannot certify a projection in the original frames.
    work.trialGap = undefined;
    work.surfacePoses ??= new Float64Array(14);
    const poses = work.surfacePoses;
    const restore = AutoMovieGeometrySeparationOperations.rebaseSeparation(
      { centre: a.corners.origin ?? a.corners.centre, local: !!a.corners.local }, places, atA,
      { centre: b.corners.origin ?? b.corners.centre, local: !!b.corners.local }, places, atB, poses,
    );
    const hit = readSurfaceDistance(
      type, a.type === "convex" ? localConvex(a) : localSurface(a), 0,
      localSurface(b), 7, poses, within, work, out,
      options && { ...options, frontier: undefined, witness: undefined },
    );
    if (hit) restore(out);
    return hit;
  }
  const { found, point, spot, way, weights } = work;
  function localSurface(surface: IClearanceSurface): IClearanceSurface {
    return surface.corners.local ? { ...surface, corners: surface.corners.local } : surface;
  }
  // Whether the hull cuts the surface has to be known however deep a pair may lie. So the
  // search reaches past a touch, or two flat solids in each other would not be looked at.
  if (resolve && a.type === "surface" && a.solid.kind === "mesh" && b.solid.kind === "mesh") {
    initial = searchSurfaces(a.tree, atA, b.tree, atB, places, Math.max(within, touch + edge), touch, work, out);
  }
  const least: number = initial ?? search(
    places,
    atA,
    atB,
    Math.max(within, touch + edge),
  );
  if (initial === undefined) ({ under: out.under, over: out.over } = work.searchError);
  const cut: boolean = least <= touch;
  const wrong: boolean =
    cut ||
    (!(options?.outsideProven &&
      type === "apart" &&
      a.type === "convex" &&
      corners.count <= 3) &&
      misplaced(places, atA, atB));
  if (!wrong && least === Infinity) return false;
  // A wrong-side face cannot certify the depth in the whole solid.
  if (wrong || spread > 0) work.trialGap = undefined;
  out.near = Math.max(least, -radius);
  // The signed face search returned its lower endpoint and stored both.
  // A containment check cannot collapse that interval to the lower one.
  const far: number = initial === undefined ? out.near : Math.max(out.far, -radius);
  out.far = upperSum(far, spread);
  if (initial === undefined) copyReadout(found, out);
  if (!wrong || (!b.closed &&
    !(a.type === "surface" &&
    a.closed)))
    return lowerSum(out.near, -out.under) < within;

  // Below, points are carried from one body into the other, and two depths a touch band
  // apart are taken for one.
  let size: number = corners.reach + b.corners.reach;
  for (let k: number = 0; k < 3; ++k)
    size += Math.abs(places[atA + k]!) + Math.abs(places[atB + k]!) +
      Math.abs(corners.centre[k]!) + Math.abs(b.corners.centre[k]!);
  const carried: number = 128 * (Number.EPSILON * size + Number.MIN_VALUE) +
    (a.type === "convex" ? a.corners.turnError ?? 0 : 0);
  out.over = Math.max(out.over, carried);
  out.under = Math.max(out.under, carried) + edge;

  // The corners of A in the volume of B.
  const sign: 1 | -1 = type === "inside" ? -1 : 1;
  if (!cut) out.far = Infinity;
  if (b.closed) {
    carryPoint(places, atA, corners.centre, 0, atB, point);
    const centreSigned: number = sign * readSurfaceSpot(b, point, work);
    const centreWayX: number = sign * spot[4]!;
    const centreWayY: number = sign * spot[5]!;
    const centreWayZ: number = sign * spot[6]!;
    // In an unrounded apart query the comparison is directly against
    // signed distance. Other shapes retain the original arithmetic.
    const direct: boolean = sign === 1 && radius === 0 && spread === 0;
    out.near = centreSigned - corners.reach;
    let witnessed: boolean = false;
    // Only the first occurrence of a vertex can improve the incumbent.
    // Preserve packed order even when adjacent faces have different normals.
    const firsts = a.type === "surface" ? a.firsts() : undefined;
    for (let at: number = 0; at < 3 * corners.count; at += 3) {
      if (firsts && firsts[at / 3] !== at / 3) continue;
      carryPoint(places, atA, corners.vertices, at, atB, point);
      const distance: number = sign * readSurfaceSpot(b, point, work, direct ? -out.far : -Infinity) -
        radius;
      if (distance + spread >= out.far) continue;
      out.far = distance + spread;
      witnessed = true;
      placePoint(places, atA, corners.vertices, at, point);
      turnDirection(
        places,
        atB,
        1,
        sign * spot[4]!,
        sign * spot[5]!,
        sign * spot[6]!,
        way,
      );
      writeWitness(point, way, radius, distance, out);
    }
    // Always probe convex interior centroid and triangle edge midpoints against a closed
    // target, keeping any corner witness as incumbent so a shallow corner never masks a
    // deeper interior facet penetration.
    const centreDist: number = centreSigned - radius;
    if (a.type === "convex" && centreDist + spread < out.far) {
      out.far = centreDist + spread;
      placePoint(places, atA, corners.centre, 0, point);
      turnDirection(places, atB, 1, centreWayX, centreWayY, centreWayZ, way);
      writeWitness(point, way, radius, centreDist, out);
      witnessed = true;
    }
    if (a.type === "convex" && corners.count === 3) {
      for (let k: number = 0; k < 3; ++k) {
        const i0: number = 3 * k;
        const i1: number = 3 * ((k + 1) % 3);
        const mx: number = 0.5 *
          (corners.vertices[i0]! +
          corners.vertices[i1]!);
        const my: number = 0.5 *
          (corners.vertices[i0 +
          1]! +
          corners.vertices[i1 +
          1]!);
        const mz: number = 0.5 *
          (corners.vertices[i0 +
          2]! +
          corners.vertices[i1 +
          2]!);
        point[0] = mx;
        point[1] = my;
        point[2] = mz;
        carryPoint(places, atA, point, 0, atB, point);
        const distance: number = sign * readSurfaceSpot(b, point, work, direct ? -out.far : -Infinity) -
          radius;
        if (distance + spread >= out.far) continue;
        out.far = distance + spread;
        witnessed = true;
        point[0] = mx;
        point[1] = my;
        point[2] = mz;
        placePoint(places, atA, point, 0, point);
        turnDirection(
          places,
          atB,
          1,
          sign * spot[4]!,
          sign * spot[5]!,
          sign * spot[6]!,
          way,
        );
        writeWitness(point, way, radius, distance, out);
      }
    }
    let refWx: number = out.normal.x;
    let refWy: number = out.normal.y;
    let refWz: number = out.normal.z;
    if (!witnessed) {
      // No corner, centroid, or edge midpoint of A improved `out.far`, so `out.normal` still
      // holds the two-sided triangle separation direction from `searchSurface`, whose sign is
      // arbitrary on a closed surface. Probe the genuine A-side separation point (`rawA`)
      // and use `out.pointB` strictly for inward-normal orientation.
      const rawX: number = out.pointA.x - radius * out.normal.x;
      const rawY: number = out.pointA.y - radius * out.normal.y;
      const rawZ: number = out.pointA.z - radius * out.normal.z;
      turnDirection(
        places,
        atB,
        -1,
        rawX - places[atB]!,
        rawY - places[atB + 1]!,
        rawZ - places[atB + 2]!,
        point,
      );
      const rawDist: number = sign * readSurfaceSpot(b, point, work) - radius;
      turnDirection(
        places,
        atB,
        1,
        sign * spot[4]!,
        sign * spot[5]!,
        sign * spot[6]!,
        way,
      );
      refWx = way[0]!;
      refWy = way[1]!;
      refWz = way[2]!;
      if (rawDist + spread < out.far) {
        out.far = rawDist + spread;
        point[0] = rawX;
        point[1] = rawY;
        point[2] = rawZ;
        writeWitness(point, way, radius, rawDist, out);
      } else {
        // Use `out.pointB` strictly for inward-normal orientation on closed-surface cuts.
        // Never overwrite an A-side witness or lower `out.far` with B's own point.
        turnDirection(
          places,
          atB,
          -1,
          out.pointB.x - places[atB]!,
          out.pointB.y - places[atB + 1]!,
          out.pointB.z - places[atB + 2]!,
          point,
        );
        readSurfaceSpot(b, point, work);
        turnDirection(
          places,
          atB,
          1,
          sign * spot[4]!,
          sign * spot[5]!,
          sign * spot[6]!,
          way,
        );
        refWx = way[0]!;
        refWy = way[1]!;
        refWz = way[2]!;
        const dot: number =
          out.normal.x * refWx +
          out.normal.y * refWy +
          out.normal.z * refWz;
        if (dot < 0) {
          out.far = rawDist + spread;
          point[0] = rawX;
          point[1] = rawY;
          point[2] = rawZ;
          writeWitness(point, way, radius, rawDist, out);
        }
      }
    }
    // Refine off-centre, thin, or shallowly-witnessed triangle through-cuts by bracketing
    // and refining along B's inward normal projected onto convex triangle A.
    if (
      cut &&
      a.type === "convex" &&
      corners.count === 3 &&
      (!witnessed || out.far - spread - out.near > edge)
    ) {
      placePoint(places, atA, corners.vertices, 0, point);
      const ax0: number = point[0]!;
      const ay0: number = point[1]!;
      const az0: number = point[2]!;
      placePoint(places, atA, corners.vertices, 3, point);
      const ax1: number = point[0]!;
      const ay1: number = point[1]!;
      const az1: number = point[2]!;
      placePoint(places, atA, corners.vertices, 6, point);
      const ax2: number = point[0]!;
      const ay2: number = point[1]!;
      const az2: number = point[2]!;
      let sx: number = out.pointA.x - radius * out.normal.x;
      let sy: number = out.pointA.y - radius * out.normal.y;
      let sz: number = out.pointA.z - radius * out.normal.z;
      let wx: number = refWx;
      let wy: number = refWy;
      let wz: number = refWz;
      const finest: number = Math.max(edge, options?.tolerance ?? 0);
      const stepTolSq: number = finest * finest;
      const tryProbe = (trialStep: number): "stop" | "miss" | "hit" => {
        AutoMovieGeometryTriangleGeometryOperations.closestPointOnTriangle(
          sx + trialStep * wx,
          sy + trialStep * wy,
          sz + trialStep * wz,
          ax0,
          ay0,
          az0,
          ax1,
          ay1,
          az1,
          ax2,
          ay2,
          az2,
          weights,
        );
        const w0: number = weights[0]!;
        const w1: number = weights[1]!;
        const w2: number = weights[2]!;
        const qx: number = w0 * ax0 + w1 * ax1 + w2 * ax2;
        const qy: number = w0 * ay0 + w1 * ay1 + w2 * ay2;
        const qz: number = w0 * az0 + w1 * az1 + w2 * az2;
        const dx: number = qx - sx;
        const dy: number = qy - sy;
        const dz: number = qz - sz;
        if (dx * dx + dy * dy + dz * dz <= stepTolSq) return "stop";
        turnDirection(
          places,
          atB,
          -1,
          qx - places[atB]!,
          qy - places[atB + 1]!,
          qz - places[atB + 2]!,
          point,
        );
        const probeDist: number = sign * readSurfaceSpot(b, point, work, direct ? -out.far : -Infinity) -
          radius;
        if (probeDist + spread < out.far) {
          out.far = probeDist + spread;
          turnDirection(
            places,
            atB,
            1,
            sign * spot[4]!,
            sign * spot[5]!,
            sign * spot[6]!,
            way,
          );
          point[0] = qx;
          point[1] = qy;
          point[2] = qz;
          writeWitness(point, way, radius, probeDist, out);
          sx = qx;
          sy = qy;
          sz = qz;
          wx = way[0]!;
          wy = way[1]!;
          wz = way[2]!;
          return "hit";
        }
        return "miss";
      };
      // Phase 1: halve from `2 * reach` down to `finest`, so that a cut no thinner than what is
      // asked is bracketed without stepping over the interior chord.
      let step: number = 2 * corners.reach;
      let bracketed: boolean = witnessed;
      let bracketExhausted: boolean = false;
      if (!bracketed) {
        let iter: number = 0;
        for (; iter < 40 && step >= finest; ++iter) {
          const outcome: "stop" | "miss" | "hit" = tryProbe(step);
          if (outcome === "stop") break;
          if (outcome === "hit") {
            bracketed = true;
            break;
          }
          step *= 0.5;
        }
        if (!bracketed && iter === 40 && step >= finest) bracketExhausted = true;
      }
      // Phase 2: once an interior witness is bracketed, refine locally to the deepest point.
      let refineExhausted: boolean = false;
      if (bracketed) {
        let refine: number = step;
        let iter: number = 0;
        for (; iter < 16 && refine >= finest; ++iter) {
          const outcome: "stop" | "miss" | "hit" = tryProbe(refine);
          if (outcome === "stop") break;
          if (outcome === "miss") refine *= 0.5;
        }
        if (iter === 16 && refine >= finest) refineExhausted = true;
      }
      if (
        (bracketExhausted ||
        refineExhausted) &&
        out.far - spread - out.near > edge
      )
        out.exhausted = true;
    }
  }
  // The corners of B in the volume of A. A line or a triangle has none, with a radius no more than was read.
  if (
    type === "apart" &&
    (a.type === "convex" ? a.corners.count > 3 : a.closed)
  ) {
    carryPoint(places, atB, b.corners.centre, 0, atA, point);
    out.near = Math.min(b.closed ? out.near : 0, outOfA() - b.corners.reach);
    const middle: Float64Array = point;
    carryPoint(places, atA, corners.centre, 0, atB, middle);
    visitSurfaceCorners(b.tree, middle, corners.reach + edge, (at): void => {
      carryPoint(places, atB, b.corners.vertices, at, atA, point);
      const distance: number = outOfA(Math.max(0, -out.far));
      if (distance >= 0 || distance + spread >= out.far) return;
      out.far = distance + spread;
      if (a.type === "convex")
        turnDirection(places, atA, 1, spot[1]!, spot[2]!, spot[3]!, way);
      else turnDirection(places, atA, 1, -spot[4]!, -spot[5]!, -spot[6]!, way);
      placePoint(places, atB, b.corners.vertices, at, point);
      writeWitness(point, way, -distance, distance, out);
    }, work.cornerStack);
  }
  const depth: number = out.far - spread;
  out.near = Math.min(out.near, depth);
  // Where both numbers are one already, no way out tells more.
  if (out.near < within && depth < Infinity && depth - out.near > edge) {
    if (options?.refineNear !== false) moveOut();
    else out.exhausted = true;
  }
  if (depth - out.near <= edge) out.near = depth;
  return lowerSum(out.near, -out.under) < within;

  function outOfA(deeperThan: number = -Infinity): number {
    return a.type === "convex"
      ? -readMargin(a.solid, a.corners, point, spot)
      : readSurfaceSpot(a, point, work, deeperThan);
  }

  /** Least distance of the grown hull from the triangles, or `Infinity` beyond the limit. */
  function search(
    poses: Float64Array,
    first: number,
    second: number,
    limit: number,
  ): number {
    return a.type === "convex"
      ? searchSurface(
          a.corners,
          first,
          b.tree,
          second,
          poses,
          limit,
          touch,
          work,
          poses === places && limit === within && options?.frontier
            ? options.frontier
            : undefined,
          poses === places && limit === within ? options?.witness : undefined,
        )
      : searchSurfaces(a.tree, first, b.tree, second, poses, limit, touch, work);
  }

  /** Whether a hull that touches no triangle lies in a volume where it may not be. */
  function misplaced(
    poses: Float64Array,
    first: number,
    second: number,
  ): boolean {
    if (b.closed) {
      const wantInside: boolean = type === "inside";
      if (a.type === "convex") {
        carryPoint(poses, first, corners.vertices, 0, second, point);
        if (b.holds(b.tree, point[0]!, point[1]!, point[2]!, work.surfaceStack) !== wantInside)
          return true;
      } else {
        // Nothing cuts the surface here, so each part of A that hangs together lies on one side
        // of B, and one corner of it tells which. The box of B rules out most of them.
        const bounded: boolean = b.floor === null;
        const bMinX: number = b.tree[SURFACE_TREE_HEADER]!;
        const bMinY: number = b.tree[SURFACE_TREE_HEADER + 1]!;
        const bMinZ: number = b.tree[SURFACE_TREE_HEADER + 2]!;
        const bMaxX: number = b.tree[SURFACE_TREE_HEADER + 3]!;
        const bMaxY: number = b.tree[SURFACE_TREE_HEADER + 4]!;
        const bMaxZ: number = b.tree[SURFACE_TREE_HEADER + 5]!;
        for (const at of a.starts()) {
          carryPoint(poses, first, corners.vertices, at, second, point);
          const px: number = point[0]!;
          const py: number = point[1]!;
          const pz: number = point[2]!;
          if (bounded) {
            const outsideBox: boolean =
              px < bMinX || px > bMaxX ||
              py < bMinY || py > bMaxY ||
              pz < bMinZ || pz > bMaxZ;
            if (outsideBox) {
              if (wantInside) return true;
              continue;
            }
          }
          if (b.holds(b.tree, px, py, pz, work.surfaceStack) !== wantInside) return true;
        }
      }
    }
    // One surface may also lie within the other one the other way round.
    if (type === "inside") return false;
    if (a.type === "surface" && a.closed) {
      const bounded: boolean = a.floor === null;
      const aMinX: number = a.tree[SURFACE_TREE_HEADER]!;
      const aMinY: number = a.tree[SURFACE_TREE_HEADER + 1]!;
      const aMinZ: number = a.tree[SURFACE_TREE_HEADER + 2]!;
      const aMaxX: number = a.tree[SURFACE_TREE_HEADER + 3]!;
      const aMaxY: number = a.tree[SURFACE_TREE_HEADER + 4]!;
      const aMaxZ: number = a.tree[SURFACE_TREE_HEADER + 5]!;
      for (const at of b.starts()) {
        carryPoint(poses, second, b.corners.vertices, at, first, point);
        const px: number = point[0]!;
        const py: number = point[1]!;
        const pz: number = point[2]!;
        if (
          bounded &&
          (px < aMinX || px > aMaxX ||
            py < aMinY || py > aMaxY ||
            pz < aMinZ || pz > aMaxZ)
        )
          continue;
        if (a.holds(a.tree, px, py, pz, work.surfaceStack)) return true;
      }
      return false;
    }
    // A part within the core of A lies within its ball too, so one corner tells here as well.
    if (a.type === "convex" && a.corners.count > 3)
      for (const at of b.starts()) {
        carryPoint(poses, second, b.corners.vertices, at, first, point);
        if (outOfA() < 0) return true;
      }
    return false;
  }

  /**
   * Raise the lower bound by moving A against the direction until it is free.
   *
   * The first way is the depth that is known. Each further one is twice as long. A way as
   * long as the bound says leads out of a volume for sure. Into one that is too small for
   * A no way leads, and the bound stays.
   */
  function moveOut(): void {
    const { normal } = out;
    let poses: Float64Array | undefined = work.movePoses;
    if (poses === undefined) {
      poses = new Float64Array(14);
      work.movePoses = poses;
    }
    poses[3] = places[atA + 3]!;
    poses[4] = places[atA + 4]!;
    poses[5] = places[atA + 5]!;
    poses[6] = places[atA + 6]!;
    // Express the trial translation relative to B's origin so a large common world shift
    // cannot swallow small `shift * normal` displacements.
    poses[7] = 0;
    poses[8] = 0;
    poses[9] = 0;
    poses[10] = places[atB + 3]!;
    poses[11] = places[atB + 4]!;
    poses[12] = places[atB + 5]!;
    poses[13] = places[atB + 6]!;
    const relX: number = places[atA]! - places[atB]!;
    const relY: number = places[atA + 1]! - places[atB + 1]!;
    const relZ: number = places[atA + 2]! - places[atB + 2]!;
    const last: number = 4 * edge - out.near;
    for (
      let shift: number = Math.max(-depth, cut ? -least : 0, radius) - radius +
      2 * edge;
      shift > 0 && shift < Infinity;
      shift *= 2
    ) {
      poses[0] = centreDifference(0, relX, shift * normal.x, 0);
      poses[1] = centreDifference(0, relY, shift * normal.y, 0);
      poses[2] = centreDifference(0, relZ, shift * normal.z, 0);
      // No distance grows by more than the way, so nothing lies beyond this limit.
      const limit: number = depth + shift + 2 * edge;
      const free: number = Math.min(limit, search(poses, 0, 7, limit));
      if (free > touch && !misplaced(poses, 0, 7)) {
        out.near = Math.min(depth, Math.max(out.near, free - shift));
        out.under = Math.max(out.under, work.searchError.under + carried + edge);
        return;
      }
      if (shift > last) {
        if (depth - out.near > edge) out.exhausted = true;
        return;
      }
    }
    // Underflow to zero or overflow leaves no new finite pose to test.
    // Keep the unresolved interval and its original witness.
    out.exhausted = true;
  }
}

/**
 * Dimensionless scale ratio (`1e-9`) applied to `corners.reach + b.corners.reach`
 * as the touch band `edge` (scales linearly with length units), leaving six
 * decimal digits above binary64 rounding.
 */
const TOUCH: number = 1e-9;
