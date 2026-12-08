import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IReachDisc } from "./IReachDisc";

/** Slice the three-dimensional reach sphere at the hip's fixed height. */
export function reachDisc(
  hip: IAutoMovieVector3,
  ankle: IAutoMovieVector3,
  reach: number,
): IReachDisc | undefined {
  const delta: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(ankle, hip);
  const squared: number = reach * reach - delta.y * delta.y;
  return squared < 0
    ? undefined
    : {
        center: { x: delta.x, y: 0, z: delta.z },
        radius: Math.sqrt(squared),
      };
}
