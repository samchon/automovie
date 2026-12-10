import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanTravelObstacle } from "./IHumanTravelObstacle";

/** The engine steers around an enclosing convex polygon of a planar disc. */
export function prepareHumanTravelDisc(
  subject: string,
  radius: number,
  center: (t: number) => IAutoMovieVector3,
): IHumanTravelObstacle {
  const sides: number = 16;
  const outer: number = radius / Math.cos(Math.PI / sides);
  const footprint: readonly IAutoMovieVector3[] = Array.from(
    { length: sides },
    (_value: unknown, i: number): IAutoMovieVector3 => {
      const theta: number = 2 * Math.PI * i / sides;
      return { x: outer * Math.cos(theta), y: 0, z: outer * Math.sin(theta) };
    },
  );
  return {
    subject,
    obstacle: { footprint, motion: (t) => ({ position: center(t), yaw: 0 }) },
    radius,
    center,
    distance(point, t): number {
      const at: IAutoMovieVector3 = center(t);
      return Math.hypot(point.x - at.x, point.z - at.z) - radius;
    },
  };
}
