import {
  AutoMovieGeometryTriangleGeometryOperations,
  AutoMovieGeometrySeparationOperations,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IClearanceReadout } from "./IClearanceReadout";
import type { IClearanceWorkspace } from "./IClearanceWorkspace";
import type { IIndexedCorners } from "./IIndexedCorners";
import type { ISurfaceFrontier } from "./ISurfaceFrontier";
import type { ISurfaceWitness } from "./ISurfaceWitness";
import { SURFACE_TREE_HEADER } from "./SURFACE_TREE_HEADER";
import { carryPoint } from "./carryPoint";
import { copyReadout } from "./copyReadout";
import { facetAxisGap } from "./facetAxisGap";
import { lowerSum } from "./lowerSum";
import { readSurfaceTriangle } from "./readSurfaceTriangle";
import { turnDirection } from "./turnDirection";
import { writeFacetAxes } from "./writeFacetAxes";

/**
 * Find the triangle of a surface that is nearest to a convex solid.
 *
 * @param within Give up beyond this distance. It lies above `touch`.
 * @param touch Search no further once they are as near as this. Use negative infinity for the deepest face.
 * @param work Its `found` receives the separation, from the solid to the surface, and its
 *   `searchError` how far rounding may move the distance.
 * @param cut Retain signed bounds and witnesses of the deepest open-face cut.
 * @param resolve Resolve each competing face for separation or containment.
 *   Omit for an interval search.
 * @returns The distance (its lower bound for a signed cut), or `Infinity` when none is nearer than `within`.
 */
export function searchSurface(
  core: AutoMovieGeometrySeparationOperations.ISeparationCore,
  atA: number,
  tree: IIndexedCorners,
  atB: number,
  places: Float64Array,
  within: number,
  touch: number,
  work: IClearanceWorkspace,
  frontier?: ISurfaceFrontier,
  witness?: ISurfaceWitness,
  cut?: IClearanceReadout,
  origin?: Float64Array,
  resolve?: "apart" | "inside",
): number {
  const { surfaceSeparation: separation, found, point, surfaceStack: stack } = work;
  const corners: number = SURFACE_TREE_HEADER + 8 * tree[0]!;
  let low0: number = Infinity;
  let low1: number = Infinity;
  let low2: number = Infinity;
  let high0: number = -Infinity;
  let high1: number = -Infinity;
  let high2: number = -Infinity;
  let magnitude = 0;
  for (let at: number = 0; at < 3 * core.count; at += 3) {
    magnitude = Math.max(magnitude, Math.abs(core.vertices[at]!) +
      Math.abs(core.vertices[at + 1]!) + Math.abs(core.vertices[at + 2]!));
    carryPoint(places, atA, core.vertices, at, atB, point);
    const px: number = point[0]! - (origin?.[0] ?? 0);
    const py: number = point[1]! - (origin?.[1] ?? 0);
    const pz: number = point[2]! - (origin?.[2] ?? 0);
    if (px < low0) low0 = px;
    if (px > high0) high0 = px;
    if (py < low1) low1 = py;
    if (py > high1) high1 = py;
    if (pz < low2) low2 = pz;
    if (pz > high2) high2 = pz;
  }
  // Include both quaternion turns, the relative translation and the
  // final coordinate sums. The leaf and branch tests share this box.
  for (let k = 0; k < 3; ++k)
    magnitude += Math.abs(places[atA + k]! - places[atB + k]!) + Math.abs(origin?.[k] ?? 0) +
      Math.abs(core.origin?.[k] ?? 0);
  const displacement = (core.turnError ?? 0) + (tree.mesh?.turnError ?? 0);
  const error = 128 * (Number.EPSILON * magnitude + Number.MIN_VALUE) + displacement;
  low0 -= error;
  low1 -= error;
  low2 -= error;
  high0 += error;
  high1 += error;
  high2 += error;
  const coreRadius: number = core.radius;
  // For triangles in a common frame the projection test also works during
  // wide probes, where rebuilding a persistent frontier would cost more.
  let planeError: number = Infinity;
  let axes: (Float64Array | undefined)[] | undefined;
  if (!origin && core.count === 3 && coreRadius === 0 && core.disc === null && within > 0 &&
    places[atA] === places[atB] && places[atA + 1] === places[atB + 1] &&
    places[atA +
      2] === places[atB +
      2] && places[atA +
      3] === places[atB +
      3] &&
    places[atA +
      4] === places[atB +
      4] && places[atA +
      5] === places[atB +
      5] &&
    places[atA + 6] === places[atB + 6]) {
    writeFacetAxes(core.vertices, work.facetAxes);
    let scale: number = 0;
    for (let k: number = 0; k < 9; ++k)
      scale = Math.max(scale, Math.abs(core.vertices[k]!));
    for (let k: number = 0; k < 6; ++k)
      scale = Math.max(scale, Math.abs(tree[SURFACE_TREE_HEADER + k]!));
    // Two three-term dot products, normalization and the interval difference.
    planeError = 32 * (Number.EPSILON * scale + Number.MIN_VALUE) + displacement;
    axes = work.surfaceAxes.get(tree);
    if (!axes) {
      axes = [];
      work.surfaceAxes.set(tree, axes);
    }
  }
  // Saved weights identify points on both current triangles, never a winner.
  // Only the common world frame lets us record the world-space witnesses directly.
  const prior: ISurfaceWitness | undefined =
    witness?.tree === tree && planeError < Infinity &&
    places[atA] === 0 && places[atA + 1] === 0 && places[atA + 2] === 0 &&
    places[atA + 3] === 0 && places[atA + 4] === 0 && places[atA + 5] === 0
      ? witness : undefined;
  const upper: number = prior && prior.triangle >= 0
    ? Math.max(touch, witnessBound(prior, core.vertices, planeError))
    : Infinity;
  const between = (node: number): number => {
    const from: number = SURFACE_TREE_HEADER + 8 * node;
    const minX: number = tree[from]!;
    const minY: number = tree[from + 1]!;
    const minZ: number = tree[from + 2]!;
    const maxX: number = tree[from + 3]!;
    const maxY: number = tree[from + 4]!;
    const maxZ: number = tree[from + 5]!;
    const dx: number = minX > high0
      ? minX - high0
      : low0 > maxX
        ? low0 - maxX
        : 0;
    const dy: number = minY > high1
      ? minY - high1
      : low1 > maxY
        ? low1 - maxY
        : 0;
    const dz: number = minZ > high2
      ? minZ - high2
      : low2 > maxZ
        ? low2 - maxZ
        : 0;
    // Overlapping boxes certify no lower bound on signed penetration.
    const largest = Math.max(dx, dy, dz);
    if (largest === 0) return touch === -Infinity ? -Infinity : -coreRadius;
    if (largest === Infinity) return -Infinity;
    const sx = dx / largest, sy = dy / largest, sz = dz / largest;
    const d = (dx > 0 ? 1 : 0) + (dy > 0 ? 1 : 0) + (dz > 0 ? 1 : 0) === 1
      ? largest
      : largest * Math.sqrt(sx * sx + sy * sy + sz * sz);
    // Scale before squaring. Round down through the norm and the final
    // subtraction, including when the true difference is subnormal.
    return d < Infinity ? lowerSum(d - 8 * (Number.EPSILON * d + Number.MIN_VALUE), -coreRadius) : -Infinity;
  };
  let least: number = Infinity;
  let winner: number = -1;
  // Each accepted face may lie nearer than it was read, also one that a later face replaced.
  const { searchError } = work;
  searchError.under = 0;
  searchError.over = 0;
  if (frontier) {
    if (frontier.root !== null) visit(frontier.branches, frontier.root);
    // Through-cuts need the original first intersecting leaf and its witnesses.
    if (least <= touch || (touch === -Infinity && least <= 0))
      return searchSurface(core, atA, tree, atB, places, within, touch, work, undefined, undefined, cut, origin, resolve);
  } else if (between(0) < within) descend(0);
  // Require a real narrowphase result within the bound before trusting any
  // omissions. A numerically inconclusive search replays the original traversal.
  if (upper < within && least > upper)
    return searchSurface(core, atA, tree, atB, places, within, touch, work, undefined, undefined, cut, origin, resolve);
  if (prior && winner >= 0 && least > touch) {
    prior.triangle = corners + 9 * winner;
    project((cut ?? found).pointA, core.vertices, 0, prior.weights, 0);
    project((cut ?? found).pointB, tree, prior.triangle, prior.weights, 3);
  }
  if (!cut || winner < 0) return least;
  // A face on a root support plane separates the whole mesh by the
  // same translation. Its signed depth remains valid on a closed mesh
  // even if the two rounded world witnesses have identical coordinates.
  const { normal } = cut;
  turnDirection(places, atB, -1, normal.x, normal.y, normal.z, point);
  work.supportingFace = false;
  const base = corners + 9 * winner;
  const inside = resolve === "inside";
  for (let axis = 0; axis < 3; ++axis) {
    if (Math.abs(point[axis]!) !== 1 || point[(axis + 1) % 3] !== 0 || point[(axis + 2) % 3] !== 0) continue;
    const high = inside ? point[axis]! > 0 : point[axis]! < 0;
    const plane = tree[SURFACE_TREE_HEADER + axis + (high ? 3 : 0)]!;
    work.supportingFace = tree[base + axis] === plane && tree[base + axis + 3] === plane &&
      tree[base + axis + 6] === plane &&
      (!inside || (cut.far <= 0 && onlyPlane(axis, plane)));
  }
  return cut.near;

  // For a containment cut an outer plane bounds how far the solid
  // protrudes. It also gives the distance back inside if no other wall
  // enters the solid's box. Every protruding point can then project
  // straight back to the plane without leaving the box.
  function onlyPlane(axis: number, plane: number): boolean {
    if (tree.source || coreRadius !== 0) return false;
    let top = 0;
    stack[top++] = 0;
    while (top > 0) {
      const node = stack[--top]!;
      const from = SURFACE_TREE_HEADER + 8 * node;
      if (tree[from + axis] === plane && tree[from + axis + 3] === plane) continue;
      if (tree[from]! > high0 || tree[from + 3]! < low0 ||
        tree[from + 1]! > high1 || tree[from + 4]! < low1 ||
        tree[from + 2]! > high2 || tree[from + 5]! < low2) continue;
      const first = tree[from + 6]!;
      const count = tree[from + 7]!;
      if (!count) {
        stack[top++] = first;
        stack[top++] = node + 1;
        continue;
      }
      for (let i = first; i < first + count; ++i) {
        const at = corners + 9 * i;
        if (tree[at + axis] === plane && tree[at + axis + 3] === plane &&
          tree[at + axis + 6] === plane) continue;
        if (Math.max(tree[at]!, tree[at + 3]!, tree[at + 6]!) < low0 ||
          Math.min(tree[at]!, tree[at + 3]!, tree[at + 6]!) > high0 ||
          Math.max(tree[at + 1]!, tree[at + 4]!, tree[at + 7]!) < low1 ||
          Math.min(tree[at + 1]!, tree[at + 4]!, tree[at + 7]!) > high1 ||
          Math.max(tree[at + 2]!, tree[at + 5]!, tree[at + 8]!) < low2 ||
          Math.min(tree[at + 2]!, tree[at + 5]!, tree[at + 8]!) > high2) continue;
        return false;
      }
    }
    return true;
  }

  function project(
    point: IAutoMovieVector3,
    vertices: Float64Array,
    at: number,
    weights: Float64Array,
    to: number,
  ): void {
    AutoMovieGeometryTriangleGeometryOperations.closestPointOnTriangle(
      point.x,
      point.y,
      point.z,
      vertices[at]!,
      vertices[at + 1]!,
      vertices[at + 2]!,
      vertices[at + 3]!,
      vertices[at + 4]!,
      vertices[at + 5]!,
      vertices[at + 6]!,
      vertices[at + 7]!,
      vertices[at + 8]!,
      work.weights,
    );
    weights.set(work.weights, to);
  }

  function visit(branches: Int32Array, root: number): void {
    let top: number = 0;
    stack[top++] = root;
    stack[top++] = -Infinity;
    while (top > 0 && least > touch) {
      top -= 2;
      const at: number = stack[top]!;
      const dist: number = stack[top + 1]!;
      const limit: number = within < least ? within : least;
      if (dist >= limit) continue;
      const node: number = branches[at]!;
      if (node < 0) {
        const leaf: number = ~node;
        if (between(leaf) < limit)
          searchLeaf(leaf, branches[at + 1]!, branches[at + 2]!);
        continue;
      }
      const second: number = tree[SURFACE_TREE_HEADER + 8 * node + 6]!;
      const a: number = between(node + 1);
      const b: number = between(second);
      if (a <= b) {
        if (b < limit) {
          stack[top++] = branches[at + 2]!;
          stack[top++] = b;
        }
        if (a < limit) {
          stack[top++] = branches[at + 1]!;
          stack[top++] = a;
        }
      } else {
        if (a < limit) {
          stack[top++] = branches[at + 1]!;
          stack[top++] = a;
        }
        if (b < limit) {
          stack[top++] = branches[at + 2]!;
          stack[top++] = b;
        }
      }
    }
  }

  function descend(root: number): void {
    let top: number = 0;
    stack[top++] = root;
    stack[top++] = -Infinity;
    while (top > 0 && least > touch) {
      top -= 2;
      const node: number = stack[top]!;
      const dist: number = stack[top + 1]!;
      const limit: number = within < least ? within : least;
      if (dist >= limit) continue;
      const from: number = SURFACE_TREE_HEADER + 8 * node;
      const count: number = tree[from + 7]!;
      if (count > 0) {
        searchLeaf(node, -1, -1);
        continue;
      }
      const second: number = tree[from + 6]!;
      const one: number = between(node + 1);
      const other: number = between(second);
      if (one <= other) {
        if (other < limit) {
          stack[top++] = second;
          stack[top++] = other;
        }
        if (one < limit) {
          stack[top++] = node + 1;
          stack[top++] = one;
        }
      } else {
        if (one < limit) {
          stack[top++] = node + 1;
          stack[top++] = one;
        }
        if (other < limit) {
          stack[top++] = second;
          stack[top++] = other;
        }
      }
    }
  }

  function searchLeaf(node: number, mask: number, offset: number): void {
    const from: number = SURFACE_TREE_HEADER + 8 * node;
    const count: number = tree[from + 7]!;
    const firstIndex: number = tree[from + 6]!;
    for (let i: number = 0; i < count; ++i) {
      if ((mask & (1 << i)) === 0) continue;
      const triIndex: number = firstIndex + i;
      const bestLimit: number = within < least ? within : least;
      const bound: number = Math.min(bestLimit, upper);
      // The same certificate still applies when a closer witness tightens the query.
      if (
        offset >= 0 &&
        frontier!.lower[offset +
        i]! - frontier!.travel > bound
      )
        continue;
      if (bestLimit < Infinity) {
        const base: number = corners + 9 * triIndex;
        if (planeError < Infinity && bound >= 0 &&
          facetAxisGap(work.facetAxes, tree, base, bound, planeError) > bound) continue;
        const x0: number = tree[base]!;
        const y0: number = tree[base + 1]!;
        const z0: number = tree[base + 2]!;
        const x1: number = tree[base + 3]!;
        const y1: number = tree[base + 4]!;
        const z1: number = tree[base + 5]!;
        const x2: number = tree[base + 6]!;
        const y2: number = tree[base + 7]!;
        const z2: number = tree[base + 8]!;
        const txMin: number = x0 < x1
          ? x0 < x2
            ? x0
            : x2
          : x1 < x2
            ? x1
            : x2;
        const txMax: number = x0 > x1
          ? x0 > x2
            ? x0
            : x2
          : x1 > x2
            ? x1
            : x2;
        const tyMin: number = y0 < y1
          ? y0 < y2
            ? y0
            : y2
          : y1 < y2
            ? y1
            : y2;
        const tyMax: number = y0 > y1
          ? y0 > y2
            ? y0
            : y2
          : y1 > y2
            ? y1
            : y2;
        const tzMin: number = z0 < z1
          ? z0 < z2
            ? z0
            : z2
          : z1 < z2
            ? z1
            : z2;
        const tzMax: number = z0 > z1
          ? z0 > z2
            ? z0
            : z2
          : z1 > z2
            ? z1
            : z2;
        // Outward-rounded per-axis separation lower bound; decline pruning on overflow or uncertainty.
        let dx: number = 0;
        if (txMin > high0) {
          const margin: number = 4 *
            Number.EPSILON *
            Math.max(Math.abs(txMin), Math.abs(high0));
          const raw: number = txMin - high0 - margin;
          if (raw > 0) dx = raw;
        } else if (low0 > txMax) {
          const margin: number = 4 *
            Number.EPSILON *
            Math.max(Math.abs(low0), Math.abs(txMax));
          const raw: number = low0 - txMax - margin;
          if (raw > 0) dx = raw;
        }
        let dy: number = 0;
        if (tyMin > high1) {
          const margin: number = 4 *
            Number.EPSILON *
            Math.max(Math.abs(tyMin), Math.abs(high1));
          const raw: number = tyMin - high1 - margin;
          if (raw > 0) dy = raw;
        } else if (low1 > tyMax) {
          const margin: number = 4 *
            Number.EPSILON *
            Math.max(Math.abs(low1), Math.abs(tyMax));
          const raw: number = low1 - tyMax - margin;
          if (raw > 0) dy = raw;
        }
        let dz: number = 0;
        if (tzMin > high2) {
          const margin: number = 4 *
            Number.EPSILON *
            Math.max(Math.abs(tzMin), Math.abs(high2));
          const raw: number = tzMin - high2 - margin;
          if (raw > 0) dz = raw;
        } else if (low2 > tzMax) {
          const margin: number = 4 *
            Number.EPSILON *
            Math.max(Math.abs(low2), Math.abs(tzMax));
          const raw: number = low2 - tzMax - margin;
          if (raw > 0) dz = raw;
        }
        if (dx > 0 || dy > 0 || dz > 0) {
          const maxAxis: number = dx > dy
            ? dx > dz
              ? dx
              : dz
            : dy > dz
              ? dy
              : dz;
          const axisLo: number = maxAxis * (1 - 4 * Number.EPSILON) - coreRadius;
          if (axisLo < Infinity && axisLo > bound) continue;
          if ((dx > 0 ? 1 : 0) + (dy > 0 ? 1 : 0) + (dz > 0 ? 1 : 0) > 1) {
            const sx: number = dx / maxAxis;
            const sy: number = dy / maxAxis;
            const sz: number = dz / maxAxis;
            const distLo: number = maxAxis * Math.sqrt(sx * sx + sy * sy + sz * sz) * (1 -
              4 * Number.EPSILON) -
              coreRadius;
            if (distLo < Infinity && distLo > bound) continue;
          }
        }
        if (axes && bound >= 0) {
          let obstacle: Float64Array | undefined = axes[triIndex];
          if (!obstacle) {
            obstacle = new Float64Array(20);
            writeFacetAxes(tree, obstacle, base);
            axes[triIndex] = obstacle;
          }
          if (
            facetAxisGap(obstacle, core.vertices, 0, bound, planeError) >
            bound
          )
            continue;
        }
      }
      const triangle = readSurfaceTriangle(work, tree, corners, triIndex);
      if (
        AutoMovieGeometrySeparationOperations.separateCores(
          core,
          places,
          atA,
          origin ? { ...triangle, origin, corners: triangle.vertices, local: triangle } : triangle,
          places,
          atB,
          bestLimit,
          separation,
          found,
          false,
          resolve !== undefined,
        )
      ) {
        searchError.under = Math.max(searchError.under, separation.under);
        if (cut) {
          const near = separation.certified ? separation.sphere.near : found.distance;
          const far = separation.certified ? separation.sphere.far : found.distance;
          const gap = separation.exact;
          if (winner >= 0 && far === least && gap && work.trialGap &&
            AutoMovieGeometrySeparationOperations.compareSeparationGaps(gap, work.trialGap) >= 0) continue;
          // The next trial can overwrite both Geometry scratch buffers.
          // Prune it by the upper endpoint, never the rounded witness.
          cut.near = near;
          cut.far = far;
          searchError.over = separation.over;
          work.trialGap = gap;
          copyReadout(found, cut);
          least = far;
        } else {
          least = found.distance;
          searchError.over = separation.over;
          if (separation.certified) {
            const { near, far } = separation.sphere;
            searchError.under = Math.max(searchError.under, least - near);
            searchError.over = far - least;
          }
        }
        winner = triIndex;
        if (least <= touch) return;
      }
    }
  }
}

/**
 * Upper bound from the same convex combinations after the facet moves.
 *
 * Divide by the measured weight sums so their exact ratios form convex
 * combinations even when three rounded weights do not sum to one. Each
 * coordinate costs three products, two sums and a division by a sum near
 * one. Four projection allowances cover both triples, the three differences
 * and their 1-norm, including cancellation and subnormal rounding.
 */
function witnessBound(
  { tree, triangle, weights }: ISurfaceWitness,
  vertices: Float64Array,
  error: number,
): number {
  const a: number = weights[0]! + weights[1]! + weights[2]!;
  const b: number = weights[3]! + weights[4]! + weights[5]!;
  for (let i: number = 0; i < 6; ++i) if (weights[i]! < 0) return Infinity;
  if (a < 0.5 || b < 0.5 || a > 2 || b > 2) return Infinity;
  let sum: number = 0;
  for (let k: number = 0; k < 3; ++k) {
    const x: number = (weights[0]! * vertices[k]! + weights[1]! * vertices[3 +
      k]! +
      weights[2]! * vertices[6 + k]!) / a;
    const y: number = (weights[3]! * tree[triangle +
      k]! + weights[4]! * tree[triangle +
      3 +
      k]! +
      weights[5]! * tree[triangle + 6 + k]!) / b;
    sum += Math.abs(x - y);
  }
  return sum >= 0 ? sum + 4 * error : Infinity;
}
