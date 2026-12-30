import { AutoMovieGeometryMath, AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import assert from "node:assert/strict";

import type { IPlayedActs } from "./IPlayedActs";

/** Degrees by which the local Y axis of a tip misses the middle of a box. */
export function missOf(played: IPlayedActs, id: string, target: string, second: number): number {
  const { position, rotation } = played.frame(id, "tip", second);
  const { position: aim } = played.frame(target, "middle", second);
  const direction = AutoMovieGeometryVector3.subtract(aim, position);
  assert.ok(AutoMovieGeometryVector3.length(direction) > 0, "a look needs a distinct target");
  const axis = AutoMovieGeometryQuaternion.rotateVector(rotation, { x: 0, y: 1, z: 0 });
  return AutoMovieGeometryMath.degrees(AutoMovieGeometryVector3.angleBetween(axis, direction));
}
