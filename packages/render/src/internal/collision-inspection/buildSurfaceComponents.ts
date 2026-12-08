/**
 * Return one representative vertex index for each index-connected component of
 * drawn triangles, in first-seen vertex order.
 *
 * Uses disjoint-set union with path halving (Tarjan 1975) over vertex indices.
 * Seam-duplicated shells split into separate index components, which only adds
 * extra representatives and keeps component-wise outside proofs conservative.
 */
export function buildSurfaceComponents(
  triangles: Uint32Array,
  vertexCount: number,
): Uint32Array {
  const parent: Int32Array = new Int32Array(vertexCount);
  parent.fill(-1);
  function find(x: number): number {
    let root: number = x;
    let next: number = parent[root]!;
    while (next !== root) {
      parent[root] = parent[next]!;
      root = next;
      next = parent[root]!;
    }
    return root;
  }
  function touch(v: number): void {
    if (parent[v]! < 0) parent[v] = v;
  }
  function unite(a: number, b: number): void {
    const ra: number = find(a);
    const rb: number = find(b);
    if (ra === rb) return;
    if (ra < rb) parent[rb] = ra;
    else parent[ra] = rb;
  }
  for (let i: number = 0; i < triangles.length; i += 3) {
    const a: number = triangles[i]!;
    const b: number = triangles[i + 1]!;
    const c: number = triangles[i + 2]!;
    touch(a);
    touch(b);
    touch(c);
    unite(a, b);
    unite(b, c);
  }
  const roots: number[] = [];
  for (let v: number = 0; v < vertexCount; ++v)
    if (parent[v] === v) roots.push(v);
  return Uint32Array.from(roots);
}
