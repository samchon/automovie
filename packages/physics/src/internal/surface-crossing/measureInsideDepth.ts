import {
  type AutoMovieGeometryMeshInspectionOperations,
  AutoMovieGeometrySurfaceTreeOperations,
} from "@automovie/geometry";

import { lowerSum } from "../clearance/lowerSum";
import { upperHypot3 } from "../clearance/upperHypot3";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import { upperFrameProduct } from "../surface-gap/upperFrameProduct";
import type { ICrossingDepth } from "./ICrossingDepth";
import type { ICrossingDirection } from "./ICrossingDirection";
import { describeCrossingPlace } from "./describeCrossingPlace";
import { findStrictestPlace } from "./findStrictestPlace";
import { measureToCrossingTriangle } from "./measureToCrossingTriangle";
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
 * part is too short to matter, which leaves the pair open. A place that only the errors keep from a
 * proof leaves it open at once. Then a place beyond is still sought, but none that exceeds this one
 * by less than some errors, so an edge that runs along the limit is not divided to its end.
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
  const touch: number = lowerSum(record.tolerance, -record.error);
  const least: number = lowerSum(law.least, touch);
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
  ): AutoMovieGeometryMeshInspectionOperations.INearestSurfacePoint | null {
    if (--budget.left < 0) return null;
    return holder.nearest(point, { enough })!;
  }
  function isInside([x, y, z]: readonly [number, number, number]): boolean | null {
    if (--budget.left < 0) return null;
    return AutoMovieGeometrySurfaceTreeOperations.countSurfaceTurns(holder.tree, x, y, z) !== 0;
  }
  /**
   * The greatest distance that a search may stand for. One that stopped early keeps it within the
   * distance that was enough.
   */
  function farthestOf(
    { distance, error }: AutoMovieGeometryMeshInspectionOperations.INearestSurfacePoint,
  ): number {
    return upperSum(distance, error);
  }
  /** Whether a place lies off the holder, whatever rounding and the vertex errors did to it. */
  function isOffSurface(
    { distance, error }: AutoMovieGeometryMeshInspectionOperations.INearestSurfacePoint,
  ): boolean {
    return lowerSum(distance, -error) > record.error;
  }
  function counts({ labelA, labelB }: ICrossingDepth): boolean {
    return law.counts === null || law.counts(labelA, labelB);
  }
  /** Up to this distance nothing is told, so any triangle this near is as good as the nearest. */
  function dull(): number {
    return law.even
      ? Math.max(touch, record.worst?.depth ?? 0, record.admitted?.depth ?? 0)
      : Math.max(0, touch);
  }

  regionsLoop: for (const region of regions) {
    // The first point farther than the errors of both surfaces decides the side.
    // Its nearest search could not stop early, so it also gives the depth.
    let sample: AutoMovieGeometryMeshInspectionOperations.INearestSurfacePoint | null = null;
    let index: number = 0;
    for (; index < region.length; ++index) {
      const vertex: number = region[index]!;
      const point: [number, number, number] = pointOf(vertex);
      for (let axis: number = 0; axis < 3; ++axis)
        if (point[axis]! < box[axis]! || point[axis]! > box[axis + 3]!) continue regionsLoop;
      sample = search(point, record.error);
      if (sample === null) return false;
      if (isOffSurface(sample)) {
        const inside: boolean | null = isInside(point);
        if (inside === null) return false;
        if (!inside) continue regionsLoop;
        break;
      }
      if (farthestOf(sample) <= dull()) beside.set(vertex, sample.triangle);
    }
    inner.push(region);
    for (let i: number = 0; i < region.length; ++i) {
      const vertex: number = region[i]!;
      if (i < index && beside.has(vertex)) continue;
      const point: [number, number, number] = pointOf(vertex);
      const enough: number = dull();
      const near = i === index ? sample : search(point, enough);
      if (near === null) return false;
      beside.set(vertex, near.triangle);
      if (farthestOf(near) <= enough) continue;
      const place: ICrossingDepth = describeCrossingPlace(
        direction,
        near,
        point,
        labels === null ? null : labels[vertex]!,
        readCrossingLabel(direction, near),
      );
      if (counts(place)) noteCrossingDepth(record, place);
    }
  }

  // Each edge finishes before the next starts. Store successive pairs of shares.
  const open: number[] = [];

  /**
   * Prove the part of an edge between two shares, or note a place of it that lies beyond.
   *
   * @returns Whether the budget lasted.
   */
  function prove(edge: number, start: number, end: number): boolean {
    const low: number = mover.edges[2 * edge]!;
    const high: number = mover.edges[2 * edge + 1]!;
    let length: number | undefined;
    /** Up to which share the edge stays within a depth of one triangle, or `from` where it does not. */
    function clear(
      triangle: number,
      from: number,
      to: number,
      depth: number,
      origin = placeOnCrossingEdge(mover, edge, from),
      distance?: number,
    ): number {
      if (distance !== undefined && distance > depth) return from;
      const reach: number | null = reachBesideTriangle(
        holder,
        triangle,
        origin,
        placeOnCrossingEdge(mover, edge, to),
        depth,
        weights,
        distance,
      );
      if (reach === null || reach <= 0) return from;
      if (reach === 1) return to;
      // Round the covered endpoint back toward the known side.
      return to > from
        ? Math.max(from, lowerSum(from, -upperFrameProduct(reach, upperSum(from, -to))))
        : Math.min(from, upperSum(from, upperFrameProduct(reach, upperSum(to, -from))));
    }
    const besideLow = beside.get(low), besideHigh = beside.get(high);
    /** What the triangles beside the two vertices leave open. */
    const first: number =
      besideLow === undefined ? start : clear(besideLow, start, end, least);
    const last: number =
      besideHigh === undefined || first >= end
        ? end
        : clear(besideHigh, end, start, least);
    if (first >= last) return true;
    let sided: boolean = false;
    // The label changes in the middle, so each part of the edge is asked by its own.
    open.length = 0;
    if (labels !== null && labels[low] !== labels[high] && start < 0.5 && end > 0.5)
      open.push(0.5, end, start, 0.5);
    else open.push(start, end);
    while (open.length !== 0 && record.worst === null) {
      const to = open.pop()!, from = open.pop()!;
      if (to <= first || from >= last) continue;
      const middle: number = (from + to) / 2;
      if (middle === from || middle === to) {
        record.open = true;
        continue;
      }
      const point: [number, number, number] = placeOnCrossingEdge(mover, edge, middle);
      // A triangle within half of the touch leaves room to go on beside it.
      const near = search(point, Math.max(0, touch) / 2);
      if (near === null) return false;
      // Both rays and every allowance on this interval use the same
      // triangle and midpoint. Its distance bound is independent of depth.
      const distance = measureToCrossingTriangle(holder, near.triangle, point, weights);
      let back = middle, on = middle;
      const leave = (depth: number): boolean => {
        back = clear(near.triangle, middle, from, depth, point, distance);
        on = clear(near.triangle, middle, to, depth, point, distance);
        return on < Math.min(to, last) || back > Math.max(from, first);
      };
      if (!leave(least)) continue;
      if (length === undefined) {
        const [ax, ay, az] = pointOf(low);
        const [bx, by, bz] = pointOf(high);
        length = upperHypot3(
          upperSum(Math.max(ax, bx), -Math.min(ax, bx)),
          upperSum(Math.max(ay, by), -Math.min(ay, by)),
          upperSum(Math.max(az, bz), -Math.min(az, bz)),
        );
      }
      const half: number = upperProduct(
        Math.max(upperSum(middle, -from), upperSum(to, -middle)), length,
      );
      const own: number | null = labels === null ? null : labels[middle <= 0.5 ? low : high]!;
      const along: ICrossingDepth | null = findStrictestPlace(direction, point, near, own, half);
      if (budget.left < 0) return false;
      if (along === null) continue;
      if (along.allowed > law.least && !leave(lowerSum(along.allowed, touch))) continue;
      if (!sided && isOffSurface(near)) {
        // The part never changes its side, so one place off the surface tells it.
        const inside: boolean | null = isInside(point);
        if (inside === null) return false;
        if (!inside) return true;
        sided = true;
      }
      /** The distance that a proof by this triangle has to admit at the place itself. */
      const proven: number = Math.max(farthestOf(near), distance);
      if (proven > touch) {
        // A place within the tolerance of the border of a region belongs to both sides.
        const here: ICrossingDepth | null =
          half <= record.tolerance
            ? along
            : findStrictestPlace(direction, point, near, own, record.tolerance);
        if (budget.left < 0) return false;
        if (here !== null) {
          noteCrossingDepth(record, here);
          const surplus: number = upperSum(proven, -here.allowed);
          if (surplus > touch) {
            // Unless this place lies beyond, only the errors keep it from a proof, and no smaller
            // part would find one. So the pair is open, and the rest is asked only for places that
            // lie deeper by more than these errors.
            record.open = true;
            leave(
              upperSum(
                upperSum(along.allowed, surplus),
                upperSum(upperSum(record.error, record.error), near.error),
              ),
            );
          }
        }
      }
      if (half <= record.tolerance / FINEST) record.open = true;
      else {
        if (on < Math.min(to, last)) open.push(on, to);
        if (back > Math.max(from, first)) open.push(from, back);
      }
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
