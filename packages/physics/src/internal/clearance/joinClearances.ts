import type { AutoMovieGeometrySeparationOperations } from "@automovie/geometry";

import type { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";

/** Put prepared links behind each other in a single pre-sized pass. Only their carriers get other numbers. */
export function joinClearances(
  parts: readonly AutoMoviePhysicsClearancePreparing.IPrepared[],
): AutoMoviePhysicsClearancePreparing.IPrepared {
  if (parts.length === 1) return parts[0]!;
  let totalLinks: number = 0;
  let populated: number = 0;
  let last: number = 0;
  for (let p: number = 0; p < parts.length; ++p) {
    const count: number = parts[p]!.links.length;
    if (count === 0) continue;
    totalLinks += count;
    ++populated;
    last = p;
  }
  if (populated <= 1 && parts.length > 0) return parts[last]!;
  const links: AutoMoviePhysicsClearancePreparing.ILink[] = new Array(totalLinks);
  const faults: (string | null)[] = new Array(totalLinks);
  const trees: (readonly (Float64Array | null)[])[] = new Array(totalLinks);
  const cores: (readonly (AutoMovieGeometrySeparationOperations.ISeparationCore | null)[])[] =
    new Array(totalLinks);
  const balls: Float64Array = new Float64Array(4 * totalLinks);
  let offset: number = 0;
  for (let p: number = 0; p < parts.length; ++p) {
    const part = parts[p]!;
    const count: number = part.links.length;
    if (count === 0) continue;
    balls.set(part.balls, 4 * offset);
    for (let i: number = 0; i < count; ++i) {
      const link = part.links[i]!;
      const dst: number = offset + i;
      links[dst] = offset === 0 || link.parent < 0 ? link : { ...link, parent: offset + link.parent };
      faults[dst] = part.faults[i]!;
      trees[dst] = part.trees[i]!;
      cores[dst] = part.cores[i]!;
    }
    offset += count;
  }
  return { links, faults, balls, trees, cores };
}
