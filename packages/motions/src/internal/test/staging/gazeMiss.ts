import { AutoMovieGeometryMath, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IPlayedActs } from "./IPlayedActs";

/** Degrees between the way an eye looks, its `+Z`, and the way from it to a place in the world. */
export function gazeMiss({ frame }: Pick<Required<IPlayedActs>, "frame">, body: string, eye: string, target: IAutoMovieVector3, second: number): number {
  const { position, rotation } = frame(body, eye, second);
  const looks = AutoMovieGeometryQuaternion.rotateVector(rotation, { x: 0, y: 0, z: 1 });
  const way = { x: target.x - position.x, y: target.y - position.y, z: target.z - position.z };
  const cosine = (looks.x * way.x + looks.y * way.y + looks.z * way.z) / AutoMovieGeometryMath.hypot(way.x, way.y, way.z);
  return AutoMovieGeometryMath.acos(Math.min(1, cosine)) * 180 / Math.PI;
}
