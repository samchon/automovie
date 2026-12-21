import type { IDrawnEdges } from "./IDrawnEdges";

/** Keep the submitted orientation and order of each edge's first appearance. */
export function buildDrawnEdges(triangles: Uint32Array): IDrawnEdges {
  const length: number = triangles.length;
  if (length === 0) return [];
  let maxIndex: number = 0;
  for (let i: number = 0; i < length; ++i) {
    const idx: number = triangles[i]!;
    if (idx > maxIndex) maxIndex = idx;
  }
  const edges: [number, number][] = [];
  if (maxIndex <= 0x7fffffff && length <= 16_777_216) {
    let capacity: number = 16;
    const minCapacity: number = length * 2;
    while (capacity < minCapacity) capacity *= 2;
    const mask: number = capacity - 1;
    const keyA: Int32Array = new Int32Array(capacity).fill(-1);
    const keyB: Int32Array = new Int32Array(capacity);
    function visit(p: number, q: number): void {
      const lo: number = p < q ? p : q;
      const hi: number = p < q ? q : p;
      let slot: number =
        (Math.imul(lo, 2654435761) ^ Math.imul(hi, 2246822519)) & mask;
      for (;;) {
        const existingA: number = keyA[slot]!;
        if (existingA === -1) {
          keyA[slot] = lo;
          keyB[slot] = hi;
          edges.push([p, q]);
          return;
        }
        if (existingA === lo && keyB[slot] === hi) return;
        slot = (slot + 1) & mask;
      }
    }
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
  function visitFallback(p: number, q: number): void {
    const key: string = p < q ? `${p},${q}` : `${q},${p}`;
    if (seen.has(key)) return;
    seen.add(key);
    edges.push([p, q]);
  }
  for (let i: number = 0; i < length; i += 3) {
    const a: number = triangles[i]!;
    const b: number = triangles[i + 1]!;
    const c: number = triangles[i + 2]!;
    visitFallback(a, b);
    visitFallback(b, c);
    visitFallback(c, a);
  }
  return edges;
}
