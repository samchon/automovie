import type { IAutoMovieVector3 } from "@automovie/interface";

/*
 * A point's signed distance inside one half-plane of a reading's base.
 * Parameter anchors: The reading's half-plane anchors (`IReading.anchors`).
 * Parameter k: The half-plane.
 * Parameter point: The point, world metres; its height is not read.
 * Parameter normal: The half-plane's unit inward direction
 * (`IReading.normals[k]`).
 * Returns: Metres, positive inside.
 */
export function humanFitBalanceDistance(
  anchors: readonly IDistanceAnchorsItem[],
  k: number,
  point: IAutoMovieVector3,
  normal: IDistanceNormal,
): number {
  const a: IDistanceA = anchors[k]!;
  return normal.x * (point.x - a.x) + normal.z * (point.z - a.z);
}

type IDistanceA = { x: number; z: number };

type IDistanceNormal = { x: number; z: number };

type IDistanceAnchorsItem = { x: number; z: number };
