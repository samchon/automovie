import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeTrajectory } from "../../../../packages/archetypes/src/core/AutoMovieArchetypeTrajectory";

/**
 * A trajectory plan at a constant speed with an authored root path and heading,
 * so samplers can be checked without a planner.
 *
 * @param root The root position at a second within the plan, metres.
 * @param yaw The root heading about +Y at a second, degrees.
 * @param end The plan's duration, seconds; reads clamp to it.
 * @param speed The constant speed, metres per second; zero holds the root.
 * @returns A plan whose distance is the speed times the clamped time.
 */
export function archetypeTrajectoryPlan(
  root: (seconds: number) => IAutoMovieVector3,
  yaw: (seconds: number) => number,
  end: number = 2,
  speed: number = 2,
): AutoMovieArchetypeTrajectory.IPlan {
  const turn = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  const clamp = (seconds: number): number => Math.min(
    end,
    Math.max(0, seconds),
  );
  return {
    kind: "plan",
    trajectory: {
      kind: "timed",
      samples: [
        { time: 0, ...root(0) },
        { time: end, ...root(end) },
      ],
    },
    end,
    length: speed * end,
    peak: speed,
    bends: [],
    instants: [],
    legSpans: [],
    when: (distance: number): number => (speed > 0 ? clamp(distance / speed) : 0),
    at: (seconds: number): AutoMovieArchetypeTrajectory.IState => {
      const t: number = clamp(seconds);
      return {
        distance: speed * t,
        progress: speed * t,
        speed,
        curvature: 0,
        reverse: false,
        placement: {
          translation: root(t),
          rotation: turn(yaw(t)),
          scale: { x: 1, y: 1, z: 1 },
        },
      };
    },
  };
}
