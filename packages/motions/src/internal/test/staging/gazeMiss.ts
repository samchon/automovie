import { AutoMovieGeometryMath, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IPlayedActs } from "./IPlayedActs";

/** Degrees from a site's local axis (by default the gaze along +Z) to a world point. */
export function gazeMiss(
  { frame }: Pick<Required<IPlayedActs>, "frame">,
  body: string,
  site: string,
  target: IAutoMovieVector3,
  second: number,
  axis: "y" | "z" = "z",
): number {
  const { position, rotation } = frame(body, site, second);
  const looks = AutoMovieGeometryQuaternion.rotateVector(rotation, axis === "y" ? { x: 0, y: 1, z: 0 } : { x: 0, y: 0, z: 1 });
  const way = { x: target.x - position.x, y: target.y - position.y, z: target.z - position.z };
  const cosine = (looks.x * way.x + looks.y * way.y + looks.z * way.z) / AutoMovieGeometryMath.hypot(way.x, way.y, way.z);
  return AutoMovieGeometryMath.acos(Math.min(1, cosine)) * 180 / Math.PI;
}
