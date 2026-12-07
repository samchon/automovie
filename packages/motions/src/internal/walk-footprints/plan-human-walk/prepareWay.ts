import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanStep,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IWalkPath } from "../IWalkPath";

/**
 * The body's heading at a distance along the path, before its arrival.
 */
export function prepareWay(
  context: IAutoMovieMotionHumanActionContext,
  facing: IAutoMovieMotionHumanStep.IMeasureLocomote["facing"],
  path: IWalkPath,
  step: number,
): (along: number) => number {
  if (typeof facing === "object" && facing.type === "yaw") {
    const { yaw } = facing;
    return (): number => yaw;
  }
  if (typeof facing === "object" && facing.type === "world") {
    const { position } = facing.transform;
    return (along: number): number => {
      const toward: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        position,
        path.at(along),
      );
      return (Math.atan2(toward.x, toward.z) * 180) / Math.PI;
    };
  }
  if (path.length === 0) {
    const { yaw } = context.entry.posture;
    return (): number => yaw;
  }
  return path.prepareHeading(step / 2);
}
