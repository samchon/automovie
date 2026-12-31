import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { ILooseFabric } from "./ILooseFabric";
import type { ILooseFacet } from "./ILooseFacet";
import type { ILooseSheet } from "./ILooseSheet";
import type { ILooseThread } from "./ILooseThread";
import { readSide } from "./readSide";

/** Sine of the greatest angle at which an edge counts as one along a thread. Its length then differs from that along the thread by less than a millionth. */
const ALONG: number = 1 / 1024;

/**
 * Join the edges of a sheet that run along its threads into rows.
 *
 * An edge stands for the triangles beside it that have it along the thread. At a seam its length may
 * differ between both, and then the mean by their areas counts. A row ends where it does not go
 * on in one way.
 *
 * @param threads Unit direction of the first thread in each triangle.
 * @param fabrics In a mixed sheet, only the triangles solved along threads contribute edges to their chains.
 */
export function listThreads(
  facets: readonly ILooseFacet[],
  threads: readonly AutoMovieVector3Tuple[],
  fabrics?: readonly ILooseFabric[],
): Pick<ILooseSheet, "threads" | "single"> {
  const single: [number[], number[]] = [[], []];
  const rows: ILooseThread[] = [];
  let maxPoint: number = 0;
  for (let i: number = 0; i < facets.length; ++i) {
    const pts = facets[i]!.points;
    if (pts[0]! > maxPoint) maxPoint = pts[0]!;
    if (pts[1]! > maxPoint) maxPoint = pts[1]!;
    if (pts[2]! > maxPoint) maxPoint = pts[2]!;
  }
  const stride: number = maxPoint + 1;
  for (const across of [false, true]) {
    const edges: Map<number, IEdge> = new Map();
    for (const [facet, one] of facets.entries()) {
      if (one.area === 0 || (fabrics && fabrics[facet]!.contraction !== null)) continue;
      let found: boolean = false;
      for (let corner: number = 0; corner < 3; ++corner) {
        const { way, inward, length } = readSide(one, corner);
        const [x, y, z]: AutoMovieVector3Tuple = threads[facet]!;
        // Along the first thread it is square to what is across, and the other way around.
        const off: number = across
          ? way[0] * x + way[1] * y + way[2] * z
          : inward[0] * x + inward[1] * y + inward[2] * z;
        if (Math.abs(off) > ALONG) continue;
        found = true;
        const p: number = one.points[corner]!;
        const q: number = one.points[(corner + 1) % 3]!;
        const a: number = p < q ? p : q;
        const b: number = p < q ? q : p;
        const key: number = a * stride + b;
        let edge: IEdge | undefined = edges.get(key);
        if (edge === undefined) {
          edge = { a, b, area: 0, weighed: 0, facets: [] };
          edges.set(key, edge);
        }
        edge.area += one.area;
        edge.weighed += one.area * length;
        edge.facets.push(facet);
      }
      if (!found) single[Number(across)]!.push(facet);
    }

    const around: Map<number, IEdge[]> = new Map();
    for (const edge of edges.values()) {
      let listA: IEdge[] | undefined = around.get(edge.a);
      if (listA === undefined) {
        listA = [];
        around.set(edge.a, listA);
      }
      listA.push(edge);
      let listB: IEdge[] | undefined = around.get(edge.b);
      if (listB === undefined) {
        listB = [];
        around.set(edge.b, listB);
      }
      listB.push(edge);
    }
    const used: Set<IEdge> = new Set();
    function walk(start: number, first: IEdge): void {
      const points: number[] = [start];
      const row: IEdge[] = [];
      let closed: boolean = false;
      for (let edge: IEdge | undefined = first; edge; ) {
        const at: number = points[points.length - 1];
        used.add(edge);
        row.push(edge);
        const next: number = edge.a === at ? edge.b : edge.a;
        closed = next === start;
        if (closed) break;
        points.push(next);
        const beside: readonly IEdge[] = around.get(next)!;
        edge =
          beside.length === 2 ? beside.find((one) => !used.has(one)) : undefined;
      }
      rows.push({
        across,
        points,
        closed,
        lengths: row.map(({ area, weighed }) => weighed / area),
        areas: row.map(({ area }) => area),
        facets: row.map((edge) => edge.facets),
      });
    }
    const points: readonly number[] = [...around.keys()].sort((a, b) => a - b);
    // Rows with ends first. What is left goes around.
    for (const ends of [true, false])
      for (const point of points) {
        const own: readonly IEdge[] = around.get(point)!;
        if (ends === (own.length !==
          2))
          for (const edge of own)
          if (
          !used.has(edge)
        )
          walk(point, edge);
      }
  }
  return { threads: rows, single };
}

/** An edge along a thread. */
interface IEdge {
  readonly a: number;
  readonly b: number;
  area: number;
  /** Its length in each triangle times the area of that one. */
  weighed: number;
  /** These triangles. */
  readonly facets: number[];
}
