import {
  type AutoMovieGeometryMeshInspectionOperations,
  AutoMovieGeometrySurfaceTreeOperations,
} from "@automovie/geometry";

import type { ICrossingDepth } from "./ICrossingDepth";
import type { ICrossingDirection } from "./ICrossingDirection";
import { describeCrossingPlace } from "./describeCrossingPlace";
import { findStrictestPlace } from "./findStrictestPlace";
import { noteCrossingDepth } from "./noteCrossingDepth";
import { placeOnCrossingEdge } from "./placeOnCrossingEdge";
import { reachBesideTriangle } from "./reachBesideTriangle";
import { readCrossingLabel } from "./readCrossingLabel";

/**
 * Measure how deep the vertices and edges of one surface lie inside a closed one.
 *
 * A region lies on one side as a whole, so one vertex off the surface tells it for all. The
 * depth of a point is its distance from the surface. Along an edge it is measured in the middle,
 * and the triangle found there bounds it for as long as the edge stays beside that triangle,
 * within the least that any place along it admits. What lies on both sides of that part is asked
 * in turn, until nothing is left, or no place there is asked, or a place beyond is found, or a
 * part is too short to matter, which leaves the pair open.
 *
 * @reference C. Ericson, "Real-Time Collision Detection", 2005, section 5.1.5, the point of a
 *   triangle nearest to a point
 *
 * @returns Whether the budget lasted.
 */
export function measureInsideDepth(direction: ICrossingDirection): boolean {
  const { mover, holder, crossed, regions, law, record, budget }: ICrossingDirection = direction;
  const { labels }: ICrossingDirection = direction;
  const { positions }: typeof mover = mover;
  const { box }: typeof holder.tree = holder.tree;
  const weights: Float64Array = new Float64Array(3);
  /** A triangle of the holder near each measured vertex. */
  const beside: Map<number, number> = new Map();
  const inner: ArrayLike<number>[] = [];

  function pointOf(vertex: number): [number, number, number] {
    return [positions[3 * vertex]!, positions[3 * vertex + 1]!, positions[3 * vertex + 2]!];
  }
  function search(
    point: readonly [number, number, number],
    enough: number,
  ): AutoMovieGeometryMeshInspectionOperations.INearestSurfacePoint {
    --budget.left;
    return holder.nearest(point, { enough })!;
  }
  function isInside([x, y, z]: readonly [number, number, number]): boolean {
    --budget.left;
    return AutoMovieGeometrySurfaceTreeOperations.countSurfaceTurns(holder.tree, x, y, z) !== 0;
  }
  /** A region with every vertex on the surface is not told apart, so its edges are asked. */
  function liesOutside(region: ArrayLike<number>): boolean {
    for (let i: number = 0; i < region.length; ++i) {
      const point: [number, number, number] = pointOf(region[i]!);
      for (let axis: number = 0; axis < 3; ++axis)
        if (point[axis]! < box[axis]! || point[axis]! > box[axis + 3]!) return true;
      if (search(point, record.error).distance > record.error) return !isInside(point);
      if (budget.left < 0) return true;
    }
    return false;
  }
  function counts({ labelA, labelB }: ICrossingDepth): boolean {
    return law.counts === null || law.counts(labelA, labelB);
  }
  /** Up to this distance nothing is told, so any triangle this near is as good as the nearest. */
  function dull(): number {
    const touch: number = Math.max(0, record.tolerance - record.error);
    return law.even
      ? Math.max(touch, record.worst?.depth ?? 0, record.admitted?.depth ?? 0)
      : touch;
  }

  for (const region of regions) {
    const outside: boolean = liesOutside(region);
    if (budget.left < 0) return false;
    if (outside) continue;
    inner.push(region);
    for (let i: number = 0; i < region.length; ++i) {
      const vertex: number = region[i]!;
      const point: [number, number, number] = pointOf(vertex);
      const enough: number = dull();
      const near = search(point, enough);
      if (budget.left < 0) return false;
      beside.set(vertex, near.triangle);
      if (near.distance <= enough) continue;
      const place: ICrossingDepth = describeCrossingPlace(
        direction,
        near.distance,
        point,
        labels === null ? null : labels[vertex]!,
        readCrossingLabel(direction, near),
      );
      if (counts(place)) noteCrossingDepth(record, place);
    }
  }

  /**
   * Prove the part of an edge between two shares, or note a place of it that lies beyond.
   *
   * @returns Whether the budget lasted.
   */
  function prove(edge: number, start: number, end: number): boolean {
    const low: number = mover.edges[2 * edge]!;
    const high: number = mover.edges[2 * edge + 1]!;
    const [ax, ay, az] = pointOf(low);
    const [bx, by, bz] = pointOf(high);
    const length: number = Math.sqrt(
      (bx - ax) * (bx - ax) + (by - ay) * (by - ay) + (bz - az) * (bz - az),
    );
    const touch: number = record.tolerance - record.error;
    /** Up to which share the edge stays within a depth of one triangle, or `from` where it does not. */
    function clear(triangle: number, from: number, to: number, depth: number): number {
      const reach: number | null = reachBesideTriangle(
        holder,
        triangle,
        placeOnCrossingEdge(mover, edge, from),
        placeOnCrossingEdge(mover, edge, to),
        depth,
        weights,
      );
      return reach === 1 ? to : from + (reach ?? 0) * (to - from);
    }
    const [besideLow, besideHigh] = [beside.get(low), beside.get(high)];
    /** What the triangles beside the two vertices leave open. */
    const first: number =
      besideLow === undefined ? start : clear(besideLow, start, end, law.least + touch);
    const last: number =
      besideHigh === undefined || first >= end
        ? end
        : clear(besideHigh, end, start, law.least + touch);
    if (first >= last) return true;
    let sided: boolean = false;
    // The label changes in the middle, so each part of the edge is asked by its own.
    const open: [number, number][] =
      labels !== null && labels[low] !== labels[high] && start < 0.5 && end > 0.5
        ? [[0.5, end], [start, 0.5]]
        : [[start, end]];
    while (open.length !== 0 && record.worst === null) {
      const [from, to]: [number, number] = open.pop()!;
      if (to <= first || from >= last) continue;
      const middle: number = (from + to) / 2;
      const point: [number, number, number] = placeOnCrossingEdge(mover, edge, middle);
      // A triangle within half of the touch leaves room to go on beside it.
      const near = search(point, Math.max(0, touch) / 2);
      if (budget.left < 0) return false;
      const half: number = ((to - from) / 2) * length;
      /** The parts on both sides that a depth beside the triangle at hand leaves open. */
      const leave = (depth: number): readonly [number, number][] => {
        const [back, on]: readonly number[] = [
          clear(near.triangle, middle, from, depth), clear(near.triangle, middle, to, depth),
        ];
        return [
          ...(on! < Math.min(to, last) ? [[on!, to] as [number, number]] : []),
          ...(back! > Math.max(from, first) ? [[from, back!] as [number, number]] : []),
        ];
      };
      let rest: readonly [number, number][] = leave(law.least + touch);
      if (rest.length === 0) continue;
      const own: number | null = labels === null ? null : labels[middle <= 0.5 ? low : high]!;
      const along: ICrossingDepth | null = findStrictestPlace(direction, point, near, own, half);
      if (budget.left < 0) return false;
      if (along === null) continue;
      if (along.allowed > law.least) rest = leave(along.allowed + touch);
      if (rest.length === 0) continue;
      if (!sided && near.distance > record.error) {
        // The part never changes its side, so one place off the surface tells it.
        if (!isInside(point)) return true;
        sided = true;
      }
      if (near.distance > touch) {
        // A place within the tolerance of the border of a region belongs to both sides.
        const here: ICrossingDepth | null =
          half <= record.tolerance
            ? along
            : findStrictestPlace(direction, point, near, own, record.tolerance);
        if (here !== null) noteCrossingDepth(record, here);
      }
      if (half <= record.tolerance / FINEST) record.open = true;
      else open.push(...rest);
    }
    return true;
  }

  for (const region of inner)
    for (let i: number = 0; i < region.length && record.worst === null; ++i) {
      const vertex: number = region[i]!;
      for (let at: number = mover.starts[vertex]!; at < mover.starts[vertex + 1]!; ++at)
        if (
          mover.neighbours[at]! > vertex &&
          !crossed.has(mover.links[at]!) &&
          !prove(mover.links[at]!, 0, 1)
        )
          return false;
    }
  for (const [edge, { shares }] of crossed) {
    if (record.worst !== null) break;
    const cuts: number[] = [0, ...shares, 1];
    for (let i: number = 0; i + 1 < cuts.length; ++i)
      if (cuts[i + 1]! > cuts[i]! && !prove(edge, cuts[i]!, cuts[i + 1]!)) return false;
  }
  return true;
}

/** An edge is parted down to this share of the tolerance, 1. */
const FINEST: number = 64;
