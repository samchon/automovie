import type { IBoxTree } from "./IBoxTree";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseCross } from "./ILooseCross";
import type { ILooseMeshSpan } from "./ILooseMeshSpan";
import type { ILooseState } from "./ILooseState";
import type { ILooseSwept } from "./ILooseSwept";
import { boundPoints } from "./boundPoints";
import { buildBoxTree } from "./buildBoxTree";
import { findBoxes } from "./findBoxes";
import { listClose } from "./listClose";
import { namePart } from "./namePart";
import { searchMeshes } from "./searchMeshes";

/**
 * Let sheets, volumes and cords that begin nearer to each other than their thickness count as thinner there, so that
 * nothing throws them apart. They get it back as far as they part.
 *
 * What begins in each other by more than the tolerance is told, and so is what goes through each other, where no side is
 * known on which either lies.
 */
export function thinMeshes(one: ILooseCase, meshes: ILooseMeshSpan, { places }: ILooseState, swept: ILooseSwept, second: number): ILooseSwept {
  const { distance, matters, report } = one;
  const close = listClose({ one, meshes, sweep: { before: places }, from: { swept }, radii: swept.radii, glues: swept.glues }, searchMeshes(one, meshes, places, 0), 0);
  const radii: Float64Array = swept.radii.slice();
  /** The deepest overlap of each two parts. */
  const deep: Map<ILooseCross, number> = new Map();
  for (const { points, shares, gap, need, cross } of close) {
    if (gap >= need) continue;
    const whole: number = points.reduce((sum, point, k) => sum + Math.abs(shares[k]) * swept.radii[point], 0);
    for (const [k, point] of points.entries()) if (shares[k] !== 0) radii[point] = Math.min(radii[point], (swept.radii[point] * gap) / whole);
    if (need - gap > distance) deep.set(cross, Math.max(deep.get(cross) ?? 0, need - gap));
  }
  function nameBoth({ first, second: other }: ILooseCross): string {
    return first === other ? `${namePart(matters[first].part)} and itself` : `${namePart(matters[first].part)} and ${namePart(matters[other].part)}`;
  }
  for (const [cross, depth] of deep)
    report.tell("conflict", [second, depth], "parts that are apart by their thickness at the begin", `${nameBoth(cross)} overlap by ${depth} metres at second ${second}. They begin so and count as thinner there until they part.`, "Lay them apart, or state that they pass each other.");
  for (const [cross, count] of countPierced(one, meshes, places))
    report.tell("conflict", [second, count], "parts that do not go through each other at the begin", `${nameBoth(cross)} go through each other in ${count} places at second ${second}, so nothing tells on which side either lies there. They go on through each other there until they are apart.`, "Lay them apart, or state that they pass each other.");
  return radii.some((radius, point) => radius !== swept.radii[point]) ? { ...swept, radii } : swept;
}

/** Count the edges that go through a triangle, for each two parts that may meet. */
function countPierced({ meshes, matters, owners, cords }: ILooseCase, { crosses }: ILooseMeshSpan, places: Float64Array): ReadonlyMap<ILooseCross, number> {
  const { facets, edges } = meshes!;
  const found: Map<ILooseCross, number> = new Map();
  if (crosses.size === 0) return found;
  const sides: readonly Uint32Array[] = Array.from({ length: facets.length / 3 }, (_, facet) => facets.subarray(3 * facet, 3 * facet + 3));
  const lines: readonly Uint32Array[] = Array.from({ length: edges.length / 2 }, (_, edge) => edges.subarray(2 * edge, 2 * edge + 2));
  const around: Float64Array = boundPoints([places], sides, sides.map(() => 0));
  const along: Float64Array = boundPoints([places], lines, lines.map(() => 0));
  const tree: IBoxTree = buildBoxTree(around);
  /** Six times the volume between four points. */
  function volumeOf(a: number, b: number, c: number, d: number): number {
    const [u, v, w]: readonly (readonly number[])[] = [b, c, d].map((point) => [0, 1, 2].map((axis) => places[3 * point + axis] - places[3 * a + axis]));
    return u[0] * (v[1] * w[2] - v[2] * w[1]) + u[1] * (v[2] * w[0] - v[0] * w[2]) + u[2] * (v[0] * w[1] - v[1] * w[0]);
  }
  for (const [edge, [p, q]] of lines.entries())
    for (const facet of findBoxes(tree, around, along, edge)) {
      const [a, b, c] = sides[facet];
      if ([a, b, c].includes(p) || [a, b, c].includes(q)) continue;
      const [first, second]: readonly [number, number] = [Math.min(owners[p], owners[a]), Math.max(owners[p], owners[a])];
      const cross: ILooseCross | undefined = second < cords.length ? undefined : crosses.get(first * matters.length + second);
      if (!cross || !(volumeOf(a, b, c, p) * volumeOf(a, b, c, q) < 0)) continue;
      const turns: readonly number[] = [volumeOf(p, q, a, b), volumeOf(p, q, b, c), volumeOf(p, q, c, a)];
      if (turns.every((value) => value > 0) || turns.every((value) => value < 0)) found.set(cross, (found.get(cross) ?? 0) + 1);
    }
  return found;
}
