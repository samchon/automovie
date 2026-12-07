import type { IAutoMovieQuaternion } from "@automovie/interface";

export function quaternion(q: IAutoMovieQuaternion): readonly number[] {
  return [q.x, q.y, q.z, q.w];
}
