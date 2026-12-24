/**
 * Span a rim by the triangles of least total area between its particles.
 *
 * One rim can run around the neck, down the front and along the hem of an open coat. The
 * least area lies across each of them, so the part across the front vanishes as the coat
 * closes.
 *
 * @reference pmp-library f1f83b43985c (MIT), `src/pmp/algorithms/hole_filling.cpp`,
 * `triangulate_hole`: the dynamic programme over the parts of a hole, here by area alone
 * as in Barequet and Sharir, "Filling gaps in the boundary of a polyhedron" (1995).
 *
 * @param cycle Particles of the rim along the winding of the faces beside it.
 * @returns Triples of particles that close the cloth, wound as its faces are.
 */
export function capGarmentRim(
  cycle: readonly number[],
  positions: Float64Array,
): number[] {
  const count: number = cycle.length;
  const least: Float64Array = new Float64Array(count * count);
  const split: Int32Array = new Int32Array(count * count);
  const area = (i: number, j: number, k: number): number => {
    const [a, b, c] = [3 * cycle[i]!, 3 * cycle[j]!, 3 * cycle[k]!];
    const ux: number = positions[b]! - positions[a]!;
    const uy: number = positions[b + 1]! - positions[a + 1]!;
    const uz: number = positions[b + 2]! - positions[a + 2]!;
    const vx: number = positions[c]! - positions[a]!;
    const vy: number = positions[c + 1]! - positions[a + 1]!;
    const vz: number = positions[c + 2]! - positions[a + 2]!;
    return Math.sqrt(
      (uy * vz - uz * vy) ** 2 + (uz * vx - ux * vz) ** 2 + (ux * vy - uy * vx) ** 2,
    );
  };
  for (let span: number = 2; span < count; ++span)
    for (let i: number = 0; i + span < count; ++i) {
      const k: number = i + span;
      let best: number = Infinity;
      for (let j: number = i + 1; j < k; ++j) {
        const rest: number = least[count * i + j]! + least[count * j + k]!;
        if (rest >= best) continue;
        const sum: number = rest + area(i, j, k);
        if (sum >= best) continue;
        best = sum;
        split[count * i + k] = j;
      }
      least[count * i + k] = best;
    }
  const indices: number[] = [];
  const open: [number, number][] = [[0, count - 1]];
  while (open.length) {
    const [i, k] = open.pop()!;
    if (k - i < 2) continue;
    const j: number = split[count * i + k]!;
    // The faces beside the rim run along it, so the cap runs against it.
    indices.push(cycle[k]!, cycle[j]!, cycle[i]!);
    open.push([i, j], [j, k]);
  }
  return indices;
}
