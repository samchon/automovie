import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanTravelObstacle } from "./IHumanTravelObstacle";
import type { IHumanTravelClearance } from "./IHumanTravelClearance";

/** Read endpoints and closest swept-chord witnesses of a timed floor route. */
export function measureHumanTravelClearance(
  read: (t: number) => IAutoMovieVector3,
  start: number,
  end: number,
  step: number,
  obstacles: readonly IHumanTravelObstacle[],
  radius: number,
): IHumanTravelClearance | undefined {
  const cells: number = Math.ceil((end - start) / step);
  if (!Number.isSafeInteger(cells))
    throw new RangeError("the travel clearance sampling clock has no representable interval count");
  let nearest: IHumanTravelClearance | undefined;
  let before: number = start;
  let from: IAutoMovieVector3 = read(start);
  for (const obstacle of obstacles) witness(from, before, obstacle);
  for (let i: number = 1; i <= cells; ++i) {
    const time: number = i === cells ? end : start + i * step;
    const point: IAutoMovieVector3 = read(time);
    for (const obstacle of obstacles) {
      witness(point, time, obstacle);
      const share: number = obstacle.closest(from, point, before, time);
      if (share <= 0 || share >= 1) continue;
      const closest: number = before + share * (time - before);
      // Curved and retimed paths read the actual pose at the candidate time.
      witness(read(closest), closest, obstacle);
    }
    before = time;
    from = point;
  }
  return nearest;

  function witness(point: IAutoMovieVector3, time: number, obstacle: IHumanTravelObstacle): void {
    const gap: number = obstacle.distance(point, time) - radius;
    if (nearest === undefined || gap < nearest.gap)
      nearest = { gap, point, time, obstacle };
  }
}
