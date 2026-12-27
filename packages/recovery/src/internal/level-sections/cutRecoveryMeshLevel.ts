import type {
  AutoMovieVector3Tuple,
} from "@automovie/interface";
import type {
  IAutoMovieMeshPlaneIntersection,
  IAutoMovieRecoveryIndexedMesh,
} from "../contracts";

import { keyRecoveryMeshEdge } from "../mesh-topology/keyRecoveryMeshEdge";
import { readRecoveryMeshEdge } from "../mesh-topology/readRecoveryMeshEdge";
import type { IRecoveryLevelContour } from "./IRecoveryLevelContour";

/**
 * Cut a mesh at a height, as the limit of cuts that approach it from one side.
 *
 * Just below or above any height a closed mesh is cut in closed curves, also
 * where a vertex, an edge or a whole face lies in the plane. The order of the
 * crossed edges is the same up to the height itself, so the limit is found
 * without a distance to it: a vertex at the height counts as beyond it.
 *
 * @param skin The mesh with its canonical addresses.
 * @param heights One height per vertex.
 * @param faces The faces that can touch the height.
 * @param level The height.
 * @param side The side the cuts come from.
 */
export function cutRecoveryMeshLevel(
  skin: IAutoMovieRecoveryIndexedMesh,
  heights: readonly number[],
  faces: Iterable<number>,
  level: number,
  side: "below" | "above",
): IRecoveryLevelContour[] {
  const lower = (vertex: number): boolean =>
    side === "below" ? heights[vertex]! < level : heights[vertex]! <= level;
  const segments: ISegment[] = [];
  const ends: Map<number, number[]> = new Map();
  for (const face of faces) {
    const t: number[] = skin.triangles[face]!.map(
      (i: number): number => skin.canon[i]!,
    );
    if (new Set(t).size !== 3) continue;
    let from: number | undefined, to: number | undefined;
    for (let k: number = 0; k < 3; k++) {
      const a: number = t[k]!,
        b: number = t[(k + 1) % 3]!;
      if (lower(a) === lower(b)) continue;
      // Along a face wound outwards, the curve with the material on its left
      // enters over the edge that goes down and leaves over the one that goes up.
      if (lower(a)) to = keyRecoveryMeshEdge(a, b);
      else from = keyRecoveryMeshEdge(a, b);
    }
    if (from === undefined || to === undefined) continue;
    const at: number = segments.push({ from, to, face, edges: t }) - 1;
    for (const edge of [from, to]) {
      const list: number[] | undefined = ends.get(edge);
      if (list === undefined) ends.set(edge, [at]);
      else list.push(at);
    }
  }
  function point(
    segment: ISegment,
    edge: number,
  ): [number, IAutoMovieMeshPlaneIntersection] {
    const t: number[] = segment.edges;
    const k: number = [0, 1, 2].find(
      (at: number): boolean => keyRecoveryMeshEdge(t[at]!, t[(at + 1) % 3]!) === edge,
    )!;
    const a: number = Math.min(t[k]!, t[(k + 1) % 3]!),
      b: number = Math.max(t[k]!, t[(k + 1) % 3]!);
    for (const vertex of [a, b])
      if (heights[vertex] === level)
        return [keyRecoveryMeshEdge(vertex, vertex), { p: [...skin.vertices[vertex]!], a: vertex, b: vertex, t: 0 }];
    const da: number = Math.abs(heights[a]! - level),
      db: number = Math.abs(heights[b]! - level);
    const fraction: number = da <= db
      ? da / db / (1 + da / db)
      : 1 / (1 + db / da);
    const p: AutoMovieVector3Tuple = [0, 1, 2].map(
      (axis: number): number =>
        skin.vertices[a]![axis]! * (1 - fraction) + skin.vertices[b]![axis]! * fraction,
    ) as AutoMovieVector3Tuple;
    return [edge, { p, a, b, t: fraction }];
  }
  const used: boolean[] = new Array<boolean>(segments.length).fill(false);
  const contours: IRecoveryLevelContour[] = [];
  function walk(start: number, forward: boolean): void {
    const points: IAutoMovieMeshPlaneIntersection[] = [],
      nodes: number[] = [],
      support: Set<number> = new Set();
    function append(segment: ISegment, edge: number): void {
      const [node, reached] = point(segment, edge);
      const last: IAutoMovieMeshPlaneIntersection | undefined = points[points.length -
        1];
      if (
        last !== undefined &&
        last.p.every((x: number, i: number): boolean => x === reached.p[i])
      )
        return;
      points.push(reached);
      nodes.push(node);
    }
    let at: number | undefined = start;
    let entry: number = forward ? segments[start]!.from : segments[start]!.to;
    const first: number = entry;
    let along: number = 0;
    append(segments[start]!, entry);
    while (at !== undefined) {
      const segment: ISegment = segments[at]!;
      used[at] = true;
      support.add(segment.face);
      along += entry === segment.from ? 1 : -1;
      entry = entry === segment.from ? segment.to : segment.from;
      append(segment, entry);
      const list: number[] = ends.get(entry)!;
      at =
        list.length === 2 ? list.find((next: number): boolean => !used[next]) : undefined;
    }
    const closed: boolean = entry === first && ends.get(first)!.length === 2;
    if (closed && points.length > 1 &&
        points[0]!.p.every((x: number, i: number): boolean => x === points[points.length - 1]!.p[i])) {
      points.pop();
      nodes.pop();
    }
    const rims: [[number, number], [number, number]] = [
      readRecoveryMeshEdge(first),
      readRecoveryMeshEdge(entry),
    ];
    if (along < 0) {
      points.reverse();
      nodes.reverse();
      rims.reverse();
    }
    if (closed) {
      // Both sides of a height start the same curve at the same point.
      let least: number = 0;
      for (let i: number = 1; i < nodes.length; i++)
        if (
        nodes[i]! <
        nodes[least]!
      )
        least = i;
      points.push(...points.splice(0, least));
      nodes.push(...nodes.splice(0, least));
    }
    contours.push({
      closed,
      points,
      nodes,
      ...(closed ? {} : { rims }),
      faces: support,
    });
  }
  for (const [edge, list] of ends)
    if (list.length !== 2)
      for (const at of list)
        if (!used[at]) walk(at, segments[at]!.from === edge);
  for (let at: number = 0; at < segments.length; at++)
    if (!used[at]) walk(at, true);
  return contours;
}

interface ISegment {
  from: number;
  to: number;
  face: number;
  edges: number[];
}
