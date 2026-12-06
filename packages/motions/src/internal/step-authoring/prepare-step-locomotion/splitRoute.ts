import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IRouteLeg as IPrepareStepLocomotionRouteLeg } from "./IRouteLeg";

/** Keep ordinary bends in one gait and give an opposing leg its own start. */
export function splitRoute(
  origin: IAutoMovieVector3,
  path: readonly IAutoMovieVector3[],
): IPrepareStepLocomotionRouteLeg[] {
  const points: IAutoMovieVector3[] = [origin];
  for (const point of path) {
    const before: IAutoMovieVector3 = points.at(-1)!;
    if (before.x !== point.x || before.z !== point.z) points.push(point);
  }
  if (points.length === 1) return [];
  const legs: IPrepareStepLocomotionRouteLeg[] = [];
  let from: number = 1;
  for (let i: number = 1; i + 1 < points.length; ++i) {
    const a: IAutoMovieVector3 = points[i - 1]!;
    const b: IAutoMovieVector3 = points[i]!;
    const c: IAutoMovieVector3 = points[i + 1]!;
    if ((b.x - a.x) * (c.x - b.x) + (b.z - a.z) * (c.z - b.z) >= 0) continue;
    legs.push({ to: b, via: points.slice(from, i) });
    from = i + 1;
  }
  legs.push({ to: points.at(-1)!, via: points.slice(from, -1) });
  return legs;
}
