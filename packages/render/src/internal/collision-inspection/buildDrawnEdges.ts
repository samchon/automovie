import type { IDrawnEdges } from "./IDrawnEdges";

/** Keep the submitted orientation and order of each edge's first appearance. */
export function buildDrawnEdges(triangles: Uint32Array): IDrawnEdges {
  const length: number = triangles.length;
  let maxIndex: number = 0;
  for (let i: number = 0; i < length; ++i) {
    const idx: number = triangles[i]!;
    if (idx > maxIndex) maxIndex = idx;
  }
  const stride: number = maxIndex + 1;
  const edges: [number, number][] = [];
  if (stride <= 67_108_864) {
    const seen: Set<number> = new Set();
    const visit = (p: number, q: number): void => {
      const key: number = p < q ? p * stride + q : q * stride + p;
      if (seen.has(key)) return;
      seen.add(key);
      edges.push([p, q]);
    };
    for (let i: number = 0; i < length; i += 3) {
      const a: number = triangles[i]!;
      const b: number = triangles[i + 1]!;
      const c: number = triangles[i + 2]!;
      visit(a, b);
      visit(b, c);
      visit(c, a);
    }
    return edges;
  }
  const seen: Set<string> = new Set();
  const visit = (p: number, q: number): void => {
    const key: string = p < q ? `${p},${q}` : `${q},${p}`;
    if (seen.has(key)) return;
    seen.add(key);
    edges.push([p, q]);
  };
  for (let i: number = 0; i < length; i += 3) {
    const a: number = triangles[i]!;
    const b: number = triangles[i + 1]!;
    const c: number = triangles[i + 2]!;
    visit(a, b);
    visit(b, c);
    visit(c, a);
  }
  return edges;
}
