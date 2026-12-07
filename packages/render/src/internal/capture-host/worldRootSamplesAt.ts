import type { IAutoMovieInspectionTrail } from "@automovie/interface";

import type { IWorldRootSample } from "./IWorldRootSample";

export function worldRootSamplesAt(
  trails: readonly IAutoMovieInspectionTrail[],
  path: string,
  seconds: number,
): readonly IWorldRootSample[] {
  const matches: IWorldRootSample[] = [];
  for (const trail of trails) {
    if (trail.path !== path || trail.motion === undefined) continue;
    for (const [index, detail] of trail.motion.samples.entries()) {
      if (detail.time.filmTime !== seconds) continue;
      const at: number = index * 3;
      matches.push({
        detail,
        root: {
          x: trail.positions[at]!,
          y: trail.positions[at + 1]!,
          z: trail.positions[at + 2]!,
        },
      });
      if (matches.length > 1) return matches;
    }
  }
  return matches;
}
