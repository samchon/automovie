import type { AutoMovieVector3Tuple } from "@automovie/interface";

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
 */
export function listThreads(
  facets: readonly ILooseFacet[],
  threads: readonly AutoMovieVector3Tuple[],
): Pick<ILooseSheet, "threads" | "single"> {
  const single: [number[], number[]] = [[], []];
  const rows: ILooseThread[] = [];
  for (const across of [false, true]) {
    const edges: Map<string, IEdge> = new Map();
    for (const [facet, one] of facets.entries()) {
      if (one.area === 0) continue;
      let found: boolean = false;
      for (let corner: number = 0; corner < 3; ++corner) {
        const { way, inward, length } = readSide(one, corner);
        const [x, y, z]: AutoMovieVector3Tuple = threads[facet];
        // Along the first thread it is square to what is across, and the other way around.
        const off: number = across
          ? way[0] * x + way[1] * y + way[2] * z
          : inward[0] * x + inward[1] * y + inward[2] * z;
        if (Math.abs(off) > ALONG) continue;
        found = true;
        const [p, q]: [number, number] = [
          one.points[corner],
          one.points[(corner + 1) % 3],
        ];
        const [a, b]: [number, number] = [Math.min(p, q), Math.max(p, q)];
        const edge: IEdge = edges.get(`${a}/${b}`) ??
          { a, b, area: 0, weighed: 0, facets: [] };
        edge.area += one.area;
        edge.weighed += one.area * length;
        edge.facets.push(facet);
        edges.set(`${a}/${b}`, edge);
      }
      if (!found) single[Number(across)].push(facet);
    }

    const around: Map<number, IEdge[]> = new Map();
    for (const edge of edges.values())
      for (const point of [edge.a, edge.b])
      around.set(point, [...(around.get(point) ?? []), edge]);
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
