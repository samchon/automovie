import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { IDENTITY } from "../../reference-frames/IDENTITY";

/**
 * The tilt part of a turn: the shortest rotation carrying the world's up to
 * where the turn takes it, its heading left out.
 */
export function upTilt(turn: IAutoMovieQuaternion): IAutoMovieQuaternion {
  const up: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(turn, {
    x: 0,
    y: 1,
    z: 0,
  });
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
    { x: 0, y: 1, z: 0 },
    up,
  );
  const sine: number = AutoMovieEngineVector3.length(axis);
  if (sine === 0) return IDENTITY;
  return AutoMovieEngineQuaternion.prepareAxisAngle(axis)(
    (Math.atan2(sine, up.y) * 180) / Math.PI,
  );
}
