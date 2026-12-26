import {
  AutoMovieGeometrySeparationOperations as Separation,
  AutoMovieGeometrySurfaceGapOperations,
} from "@automovie/geometry";

import type { IClearanceWorkspace } from "./IClearanceWorkspace";
import type { ISurfaceFrontier } from "./ISurfaceFrontier";
import { SURFACE_TREE_HEADER } from "./SURFACE_TREE_HEADER";
import { carryPoint } from "./carryPoint";
import { facetAxisGap } from "./facetAxisGap";
import { readSurfaceTriangle } from "./readSurfaceTriangle";
import { writeFacetAxes } from "./writeFacetAxes";

/**
 * Find the triangle of a surface that is nearest to a convex solid.
 *
 * @param within Give up beyond this distance. It lies above `touch`.
 * @param touch Search no further once they are as near as this.
 * @param work Its `found` receives the separation, from the solid to the surface.
 * @returns The distance, or `Infinity` when none is nearer than `within`.
 */
export function searchSurface(
  core: Separation.ISeparationCore,
  atA: number,
  tree: Float64Array,
  atB: number,
  places: Float64Array,
  within: number,
  touch: number,
  work: IClearanceWorkspace,
  fill: typeof AutoMovieGeometrySurfaceGapOperations.fillSurfaceGapTriangle = AutoMovieGeometrySurfaceGapOperations.fillSurfaceGapTriangle,
  frontier?: ISurfaceFrontier,
): number {
  const { separation, found, point } = work;
  const corners: number = SURFACE_TREE_HEADER + 8 * tree[0]!;
  let low0: number = Infinity;
  let low1: number = Infinity;
  let low2: number = Infinity;
  let high0: number = -Infinity;
  let high1: number = -Infinity;
  let high2: number = -Infinity;
  for (let at: number = 0; at < 3 * core.count; at += 3) {
    carryPoint(places, atA, core.vertices, at, atB, point);
    const px: number = point[0]!;
    const py: number = point[1]!;
    const pz: number = point[2]!;
    if (px < low0) low0 = px;
    if (px > high0) high0 = px;
    if (py < low1) low1 = py;
    if (py > high1) high1 = py;
    if (pz < low2) low2 = pz;
    if (pz > high2) high2 = pz;
  }
  const coreRadius: number = core.radius;
  // For triangles in a common frame the projection test also works during
  // wide probes, where rebuilding a persistent frontier would cost more.
  let planeError: number = Infinity;
  if (core.count === 3 && coreRadius === 0 && core.disc === null && within > 0 &&
    places[atA] === places[atB] && places[atA + 1] === places[atB + 1] &&
    places[atA + 2] === places[atB + 2] && places[atA + 3] === places[atB + 3] &&
    places[atA + 4] === places[atB + 4] && places[atA + 5] === places[atB + 5] &&
    places[atA + 6] === places[atB + 6]) {
    writeFacetAxes(core.vertices, work.facetAxes);
    let scale: number = 0;
    for (let k: number = 0; k < 9; ++k)
      scale = Math.max(scale, Math.abs(core.vertices[k]!));
    for (let k: number = 0; k < 6; ++k)
      scale = Math.max(scale, Math.abs(tree[SURFACE_TREE_HEADER + k]!));
    // Two three-term dot products, normalization and the interval difference.
    planeError = 32 * (Number.EPSILON * scale + Number.MIN_VALUE);
  }
  const between = (node: number): number => {
    const from: number = SURFACE_TREE_HEADER + 8 * node;
    const minX: number = tree[from]!;
    const minY: number = tree[from + 1]!;
    const minZ: number = tree[from + 2]!;
    const maxX: number = tree[from + 3]!;
    const maxY: number = tree[from + 4]!;
    const maxZ: number = tree[from + 5]!;
    const dx: number = minX > high0 ? minX - high0 : low0 > maxX ? low0 - maxX : 0;
    const dy: number = minY > high1 ? minY - high1 : low1 > maxY ? low1 - maxY : 0;
    const dz: number = minZ > high2 ? minZ - high2 : low2 > maxZ ? low2 - maxZ : 0;
    return Math.sqrt(dx * dx + dy * dy + dz * dz) - coreRadius;
  };
  let least: number = Infinity;
  if (frontier) {
    if (frontier.root !== null) visit(frontier.branches, frontier.root);
    // Through-cuts need the original first intersecting leaf and its witnesses.
    if (least <= touch)
      return searchSurface(core, atA, tree, atB, places, within, touch, work, fill);
  } else if (between(0) < within) descend(0);
  return least;

  function visit(branches: Int32Array, at: number): void {
    if (least <= touch) return;
    const node: number = branches[at]!;
    if (node < 0) {
      const leaf: number = ~node;
      if (between(leaf) < Math.min(within, least)) descend(leaf, branches[at + 1]!, branches[at + 2]!);
      return;
    }
    const second: number = tree[SURFACE_TREE_HEADER + 8 * node + 6]!;
    const a: number = between(node + 1);
    const b: number = between(second);
    if (Math.min(a, b) < Math.min(within, least)) visit(branches, branches[at + (a <= b ? 1 : 2)]!);
    if (Math.max(a, b) < Math.min(within, least)) visit(branches, branches[at + (a <= b ? 2 : 1)]!);
  }

  function descend(node: number, mask: number = -1, offset: number = -1): void {
    if (least <= touch) return;
    const from: number = SURFACE_TREE_HEADER + 8 * node;
    const count: number = tree[from + 7]!;
    if (count > 0) {
      const firstIndex: number = tree[from + 6]!;
      for (let i: number = 0; i < count; ++i) {
        if ((mask & (1 << i)) === 0) continue;
        const triIndex: number = firstIndex + i;
        const bestLimit: number = within < least ? within : least;
        // The same certificate still applies when a closer witness tightens the query.
        if (offset >= 0 && frontier!.lower[offset + i]! - frontier!.travel > bestLimit) continue;
        if (Number.isFinite(bestLimit)) {
          const base: number = corners + 9 * triIndex;
          if (planeError < Infinity && bestLimit >= 0 &&
            facetAxisGap(work.facetAxes, tree, base, bestLimit, planeError) > bestLimit) continue;
          const x0: number = tree[base]!;
          const y0: number = tree[base + 1]!;
          const z0: number = tree[base + 2]!;
          const x1: number = tree[base + 3]!;
          const y1: number = tree[base + 4]!;
          const z1: number = tree[base + 5]!;
          const x2: number = tree[base + 6]!;
          const y2: number = tree[base + 7]!;
          const z2: number = tree[base + 8]!;
          const txMin: number = x0 < x1 ? (x0 < x2 ? x0 : x2) : (x1 < x2 ? x1 : x2);
          const txMax: number = x0 > x1 ? (x0 > x2 ? x0 : x2) : (x1 > x2 ? x1 : x2);
          const tyMin: number = y0 < y1 ? (y0 < y2 ? y0 : y2) : (y1 < y2 ? y1 : y2);
          const tyMax: number = y0 > y1 ? (y0 > y2 ? y0 : y2) : (y1 > y2 ? y1 : y2);
          const tzMin: number = z0 < z1 ? (z0 < z2 ? z0 : z2) : (z1 < z2 ? z1 : z2);
          const tzMax: number = z0 > z1 ? (z0 > z2 ? z0 : z2) : (z1 > z2 ? z1 : z2);
          // Outward-rounded per-axis separation lower bound; decline pruning on overflow or uncertainty.
          let dx: number = 0;
          if (txMin > high0) {
            const margin: number = 4 * Number.EPSILON * Math.max(Math.abs(txMin), Math.abs(high0));
            const raw: number = txMin - high0 - margin;
            if (raw > 0) dx = raw;
          } else if (low0 > txMax) {
            const margin: number = 4 * Number.EPSILON * Math.max(Math.abs(low0), Math.abs(txMax));
            const raw: number = low0 - txMax - margin;
            if (raw > 0) dx = raw;
          }
          let dy: number = 0;
          if (tyMin > high1) {
            const margin: number = 4 * Number.EPSILON * Math.max(Math.abs(tyMin), Math.abs(high1));
            const raw: number = tyMin - high1 - margin;
            if (raw > 0) dy = raw;
          } else if (low1 > tyMax) {
            const margin: number = 4 * Number.EPSILON * Math.max(Math.abs(low1), Math.abs(tyMax));
            const raw: number = low1 - tyMax - margin;
            if (raw > 0) dy = raw;
          }
          let dz: number = 0;
          if (tzMin > high2) {
            const margin: number = 4 * Number.EPSILON * Math.max(Math.abs(tzMin), Math.abs(high2));
            const raw: number = tzMin - high2 - margin;
            if (raw > 0) dz = raw;
          } else if (low2 > tzMax) {
            const margin: number = 4 * Number.EPSILON * Math.max(Math.abs(low2), Math.abs(tzMax));
            const raw: number = low2 - tzMax - margin;
            if (raw > 0) dz = raw;
          }
          if (dx > 0 || dy > 0 || dz > 0) {
            const maxAxis: number = dx > dy ? (dx > dz ? dx : dz) : (dy > dz ? dy : dz);
            const sx: number = dx / maxAxis;
            const sy: number = dy / maxAxis;
            const sz: number = dz / maxAxis;
            const distLo: number = maxAxis * Math.sqrt(sx * sx + sy * sy + sz * sz) * (1 - 4 * Number.EPSILON) - coreRadius;
            if (Number.isFinite(distLo) && distLo > bestLimit) continue;
          }
        }
        const triangle = readSurfaceTriangle(work, tree, corners, triIndex, fill);
        if (
          Separation.separateCores(core, places, atA, triangle, places, atB, bestLimit, separation, found)
        )
          least = found.distance;
      }
      return;
    }
    const second: number = tree[from + 6]!;
    const one: number = between(node + 1);
    const other: number = between(second);
    const near: number = one <= other ? node + 1 : second;
    const far: number = one <= other ? second : node + 1;
    const nearDist: number = one <= other ? one : other;
    const farDist: number = one <= other ? other : one;
    if (nearDist < (within < least ? within : least)) descend(near);
    if (farDist < (within < least ? within : least)) descend(far);
  }
}
