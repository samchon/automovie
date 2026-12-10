import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanTravelObstacle } from "./IHumanTravelObstacle";
import type { IHumanTravelClearance } from "./IHumanTravelClearance";

/** Read the lowest witnessed clearance along a timed floor route. */
export function measureHumanTravelClearance(
  read: (t: number) => IAutoMovieVector3,
  start: number,
  end: number,
  step: number,
  obstacles: readonly IHumanTravelObstacle[],
  radius: number,
): IHumanTravelClearance | undefined {
  const cells: number = Math.ceil((end - start) / step);
  let nearest: IHumanTravelClearance | undefined;
  for (let i: number = 0; i <= cells; ++i) {
    const time: number = i === cells ? end : start + i * step;
    const point: IAutoMovieVector3 = read(time);
    for (const obstacle of obstacles) {
      const gap: number = obstacle.distance(point, time) - radius;
      if (nearest === undefined || gap < nearest.gap)
        nearest = { gap, point, time, obstacle };
    }
  }
  return nearest;
}
