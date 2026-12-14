import {
  AutoMovieCoreGravity,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ITrajectory } from "./rope-swing-trajectory/ITrajectory";

/**
 * Prepare the small-angle pendulum already used by the staged rope swing. The
 * direction is the unit horizontal stage axis toward the landing. Positions and
 * tangents use the approximation's angle, with a constant distance to the
 * anchor. See MIT 8.01, Chapter 23, equations 23.3.20–23
 * (https://ocw.mit.edu/trajectories/8-01sc-classical-mechanics-fall-2016/mit8_01scs22_chapter23.pdf).
 */
export function ropeSwingTrajectory(
  anchor: IAutoMovieVector3,
  direction: IAutoMovieVector3,
  start: IAutoMovieVector3,
): ITrajectory {
  const offset: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
    start,
    anchor,
  );
  const radius: number = AutoMovieCoreVector3.length(offset);
  const theta0: number = Math.atan2(
    AutoMovieCoreVector3.dot(offset, direction),
    -offset.y,
  );
  const omega: number = Math.sqrt(AutoMovieCoreGravity.STANDARD / radius);
  function point(horizontal: number, vertical: number): IAutoMovieVector3 {
    return {
      x: direction.x * horizontal,
      y: vertical,
      z: direction.z * horizontal,
    };
  }
  return {
    half: Math.PI / omega,
    at: (t: number): IAutoMovieVector3 => {
      const theta: number = theta0 * Math.cos(omega * t);
      return AutoMovieCoreVector3.add(
        anchor,
        point(radius * Math.sin(theta), -radius * Math.cos(theta)),
      );
    },
    velocity: (t: number): IAutoMovieVector3 => {
      const theta: number = theta0 * Math.cos(omega * t);
      const rate: number = -theta0 * omega * Math.sin(omega * t);
      return point(
        radius * rate * Math.cos(theta),
        radius * rate * Math.sin(theta),
      );
    },
  };
}
