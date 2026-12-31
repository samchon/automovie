import type { ILooseCase } from "./ILooseCase";
import type { ILooseCross } from "./ILooseCross";
import type { ILooseMeshSpan } from "./ILooseMeshSpan";
import type { ILooseState } from "./ILooseState";
import type { ILooseSwept } from "./ILooseSwept";
import { createCloseCollector } from "./createCloseCollector";
import { listPierced } from "./listPierced";
import { namePart } from "./namePart";
import { visitMeshPairs } from "./visitMeshPairs";

/**
 * Let sheets, volumes and cords that begin nearer to each other than their thickness count as thinner there, so that
 * nothing throws them apart. They get it back as far as they part.
 *
 * What begins in each other by more than the tolerance is told, and so is what goes through each other, where no side is
 * known on which either lies.
 */
export function thinMeshes(
  one: ILooseCase,
  meshes: ILooseMeshSpan,
  { places }: ILooseState,
  swept: ILooseSwept,
  second: number,
  freshMatters?: ReadonlySet<number>,
): ILooseSwept {
  const { distance, matters, report } = one;
  const collector = createCloseCollector(
    {
      one,
      meshes,
      sweep: { before: places },
      from: { swept },
      radii: swept.radii,
      glues: swept.glues,
    },
    0,
  );
  visitMeshPairs(one, meshes, places, 0, collector);
  const { close } = collector;
  const radii: Float64Array = swept.radii.slice();
  /** The deepest overlap of each two parts. */
  const deep: Map<ILooseCross, number> = new Map();
  for (const { points, shares, gap, need, cross } of close) {
    if (
      freshMatters &&
      !freshMatters.has(cross.first) &&
      !freshMatters.has(cross.second)
    )
      continue;
    if (gap >= need) continue;
    const whole: number = points.reduce(
      (sum, point, k) => sum + Math.abs(shares[k]) * swept.radii[point],
      0,
    );
    for (const [k, point] of points.entries())
      if (shares[k] !== 0)
      radii[point] = Math.min(radii[point], (swept.radii[point] * gap) / whole);
    if (need - gap > distance)
      deep.set(cross, Math.max(deep.get(cross) ?? 0, need - gap));
  }
  function nameBoth({ first, second: other }: ILooseCross): string {
    return first === other
      ? `${namePart(matters[first].part)} and itself`
      : `${namePart(matters[first].part)} and ${namePart(matters[other].part)}`;
  }
  for (const [cross, depth] of deep)
    report.tell("conflict", [second, depth], "parts that are apart by their thickness at the begin", `${nameBoth(cross)} overlap by ${depth} metres at second ${second}. They begin so and count as thinner there until they part.`, "Lay them apart, or state that they pass each other.");
  /** At how many places edges go through triangles, for each two parts that may meet. */
  const pierced: Map<ILooseCross, number> = new Map();
  for (const { cross } of listPierced(one, meshes.crosses, places, meshes.piercedCache)) {
    if (
      freshMatters &&
      !freshMatters.has(cross.first) &&
      !freshMatters.has(cross.second)
    )
      continue;
    pierced.set(cross, (pierced.get(cross) ?? 0) + 1);
  }
  for (const [cross, count] of pierced)
    report.tell("conflict", [second, count], "parts that do not go through each other at the begin", `${nameBoth(cross)} go through each other in ${count} places at second ${second}, so nothing tells on which side either lies there. They go on through each other there until they are apart.`, "Lay them apart, or state that they pass each other.");
  return radii.some((radius, point) => radius !== swept.radii[point])
    ? { ...swept, radii }
    : swept;
}
