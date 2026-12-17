import { AutoMovieCoreBoneIndex, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanRangeConstraintOf } from "../reach-range/humanRangeConstraintOf";
import { readHumanLegLengths } from "./readHumanLegLengths";

/**
 * An unmarked extension can end on the hip's reach sphere. Leave room
 * for the two adjacent velocity keys and the thigh's angle at the knee
 * triangle. Only the height changes direction, retaining the bearing.
 */
export function projectVirtualShin(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  share: number,
  pitch: number,
  ray: IAutoMovieVector3,
  reserve: number,
): IAutoMovieVector3 {
  const { thigh, shank }: ReturnType<typeof readHumanLegLengths> =
    readHumanLegLengths(body, side);
  const distal: number = share * shank;
  const span: number = thigh + distal - reserve;
  if (
    span <= Math.abs(thigh - distal) ||
    AutoMovieCoreVector3.length(ray) <= span
  )
    return ray;
  const horizontal: number = Math.hypot(ray.x, ray.z);
  const flexion: number | undefined = humanRangeConstraintOf(
    body.bones[AutoMovieCoreBoneIndex[`${side}UpperLeg`]]!,
  )?.flexion?.max;
  if (flexion !== undefined && horizontal > 0) {
    const cosine: number = (span ** 2 + thigh ** 2 -
      distal ** 2) /
      (2 *
      span *
      thigh);
    const limit: number = (flexion - pitch - 90) * Math.PI / 180
      - Math.acos(Math.min(1, Math.max(-1, cosine)))
      - Math.asin(Math.min(1, reserve / span));
    if (limit > -Math.PI / 2 && Math.atan2(ray.y, horizontal) > limit) {
      const scale: number = span * Math.cos(limit) / horizontal;
      return { x: ray.x * scale, y: span * Math.sin(limit), z: ray.z * scale };
    }
  }
  return AutoMovieCoreVector3.scale(AutoMovieCoreVector3.normalize(ray), span);
}
