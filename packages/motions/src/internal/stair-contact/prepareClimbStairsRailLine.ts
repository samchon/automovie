import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IClimbStairsRailLineLine } from "./IClimbStairsRailLineLine";
import { CLIMB_STAIRS_RAIL_LINE_LEVEL } from "./prepare-climb-stairs-rail-line/CLIMB_STAIRS_RAIL_LINE_LEVEL";
import { preparePoint } from "./prepare-climb-stairs-rail-line/preparePoint";

/**
 * A stair rail's line in the world, as a hand slides along it: the bar's
 * centre, its axis and its up, and how far along the axis either way the hand
 * can hold, the bar's half length less half its aperture.
 * Parameter model: The stair prop's world frame.
 * Parameter bar: The rail's bar affordance, with its length.
 * Returns: The line, or null for a bar that does not run along the flight, its
 * axis within 60 degrees of the vertical.
 */
export function prepareClimbStairsRailLine(
  model: IAutoMovieRigidTransform,
  bar: Pick<IAutoMovieAffordance, "frame" | "aperture"> & { length: number },
): IClimbStairsRailLineLine | null {
  const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    model.rotation,
    bar.frame.rotation,
  );
  const center: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    model.position,
    AutoMovieEngineQuaternion.rotateVector(
      model.rotation,
      bar.frame.translation,
    ),
  );
  const along: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    turn,
    {
      x: 1,
      y: 0,
      z: 0,
    },
  );
  const level: number = along.x * along.x + along.z * along.z;
  if (level < CLIMB_STAIRS_RAIL_LINE_LEVEL) return null;
  const end: number = Math.max(0, bar.length / 2 - (bar.aperture ?? 0) / 2);
  return {
    center,
    along,
    normal: AutoMovieEngineQuaternion.rotateVector(turn, { x: 0, y: 1, z: 0 }),
    end,
    point: preparePoint(center, along, level, end),
  };
}
