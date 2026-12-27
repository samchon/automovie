import type { IAutoMovieRecoveryIndexedMesh } from "@automovie/interface";

import { keyRecoveryMeshEdge } from "../mesh-topology/keyRecoveryMeshEdge";
import type { IRecoveryLevelContour } from "./IRecoveryLevelContour";

/**
 * Follow the border of a mesh where it lies in the plane of a height.
 *
 * Two faces that share an edge run along it in opposite directions, so the edge
 * is no border. What is left over runs as its face is wound: once along the edge
 * of a single face, and as often as the directions differ where more faces meet.
 * Then the curves from below, less those above, plus these lines enclose exactly
 * the faces that lie in the plane.
 *
 * @param skin The mesh with its canonical addresses.
 * @param heights One height per vertex.
 * @param faces All faces that touch the height.
 * @param level The height.
 */
export function traceRecoveryLevelBorders(
  skin: IAutoMovieRecoveryIndexedMesh,
  heights: readonly number[],
  faces: Iterable<number>,
  level: number,
): IRecoveryLevelContour[] {
  const uses: Map<number, IEdgeUse> = new Map();
  for (const face of faces) {
    const t: number[] = skin.triangles[face]!.map(
      (i: number): number => skin.canon[i]!,
    );
    for (let k: number = 0; k < 3; k++) {
      const from: number = t[k]!,
        to: number = t[(k + 1) % 3]!;
      if (from === to || heights[from] !== level || heights[to] !== level)
        continue;
      const key: number = keyRecoveryMeshEdge(from, to);
      const use: IEdgeUse = uses.get(key) ??
        { low: Math.min(from, to), high: Math.max(from, to), rising: [], falling: [] };
      (from < to ? use.rising : use.falling).push(face);
      uses.set(key, use);
    }
  }
  const next: Map<number, IBorderStep[]> = new Map();
  const arriving: Map<number, number> = new Map();
  for (const { low, high, rising, falling } of uses.values()) {
    const rises: boolean = rising.length > falling.length;
    const [from, to]: number[] = rises ? [low, high] : [high, low];
    for (
      const face of
      rises ? rising.slice(falling.length) : falling.slice(rising.length)
    ) {
      const list: IBorderStep[] | undefined = next.get(from!);
      if (list === undefined) next.set(from!, [{ to: to!, face }]);
      else list.push({ to: to!, face });
      arriving.set(to!, (arriving.get(to!) ?? 0) + 1);
    }
  }
  const passes = (vertex: number): boolean =>
    next.get(vertex)?.length === 1 && arriving.get(vertex) === 1;
  const used: Set<IBorderStep> = new Set();
  const contours: IRecoveryLevelContour[] = [];
  function walk(start: number, first: IBorderStep): void {
    const vertices: number[] = [start],
      support: Set<number> = new Set();
    let step: IBorderStep | undefined = first;
    while (step !== undefined && !used.has(step)) {
      used.add(step);
      support.add(step.face);
      vertices.push(step.to);
      step = passes(step.to) ? next.get(step.to)![0] : undefined;
    }
    const closed: boolean = vertices[vertices.length -
      1] === start &&
      passes(start);
    if (closed) {
      // The same curve seen from below or above starts at the same point.
      vertices.pop();
      const least: number = vertices.indexOf(
        vertices.reduce((a: number, b: number): number => Math.min(a, b)),
      );
      vertices.push(...vertices.splice(0, least));
    }
    contours.push({
      closed,
      points: vertices.map((vertex: number) => ({
        p: [...skin.vertices[vertex]!],
        a: vertex,
        b: vertex,
        t: 0,
      })),
      nodes: vertices.map((vertex: number): number =>
        keyRecoveryMeshEdge(vertex, vertex),
      ),
      faces: support,
    });
  }
  for (const [start, steps] of next)
    if (!passes(start))
    for (
    const step of
    steps
  )
    walk(start, step);
  for (const [start, steps] of next)
    if (!used.has(steps[0]!)) walk(start, steps[0]!);
  return contours;
}

/** The faces of one edge by the direction in which they run along it. */
interface IEdgeUse {
  low: number;
  high: number;
  rising: number[];
  falling: number[];
}

interface IBorderStep {
  to: number;
  face: number;
}
