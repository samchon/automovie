import type { IDrawnEdges } from "./IDrawnEdges";

/** Keep the submitted orientation and order of each edge's first appearance. */
export function buildDrawnEdges(triangles: Uint32Array): IDrawnEdges {
  const seen: Set<string> = new Set();
  const edges: [number, number][] = [];
  for (let i: number = 0; i < triangles.length; i += 3)
    for (const [p, q] of [
      [triangles[i]!, triangles[i + 1]!],
      [triangles[i + 1]!, triangles[i + 2]!],
      [triangles[i + 2]!, triangles[i]!],
    ] as const) {
      const key: string = p < q ? `${p},${q}` : `${q},${p}`;
      if (seen.has(key)) continue;
      seen.add(key);
      edges.push([p, q]);
    }
  return edges;
}
