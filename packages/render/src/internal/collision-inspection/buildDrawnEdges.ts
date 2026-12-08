import type { IDrawnEdges } from "./IDrawnEdges";

/** Keep the submitted orientation and order of each edge's first appearance. */
export function buildDrawnEdges(triangles: Uint32Array): IDrawnEdges {
  let maxIndex: number = 0;
  for (let i: number = 0; i < triangles.length; ++i)
    if (triangles[i]! > maxIndex) maxIndex = triangles[i]!;
  const stride: number = maxIndex + 1;
  const numeric: boolean = stride <= 67_108_864;
  const seen: Set<number | string> = new Set();
  const edges: [number, number][] = [];
  for (let i: number = 0; i < triangles.length; i += 3) {
    const a: number = triangles[i]!;
    const b: number = triangles[i + 1]!;
    const c: number = triangles[i + 2]!;
    const pairs: readonly (readonly [number, number])[] = [
      [a, b],
      [b, c],
      [c, a],
    ];
    for (const [p, q] of pairs) {
      const low: number = p < q ? p : q;
      const high: number = p < q ? q : p;
      const key: number | string = numeric
        ? low * stride + high
        : `${low},${high}`;
      if (seen.has(key)) continue;
      seen.add(key);
      edges.push([p, q]);
    }
  }
  return edges;
}
