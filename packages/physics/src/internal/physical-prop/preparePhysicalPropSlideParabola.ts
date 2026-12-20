import {
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPhysicalPropSlideSegment } from "./IPhysicalPropSlideSegment";

const addScaled = AutoMovieGeometryVector3.addScaled;
const scale = AutoMovieGeometryVector3.scale;

/** Prepare the fixed coefficients of a constant-acceleration segment. */
export function preparePhysicalPropSlideParabola(
  start: number,
  position: IAutoMovieVector3,
  velocity: IAutoMovieVector3,
  acceleration: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
): IPhysicalPropSlideSegment {
  const half: IAutoMovieVector3 = scale(acceleration, 0.5);
  const positionAt = (seconds: number): IAutoMovieVector3 =>
    addScaled(position, addScaled(velocity, half, seconds), seconds);
  return {
    position: (t: number): IAutoMovieVector3 => positionAt(t - start),
    at: (t: number): IAutoMovieMotionFrameSample => {
      const seconds: number = t - start;
      return {
        transform: {
          position: positionAt(seconds),
          rotation: { ...rotation },
        },
        velocity: addScaled(velocity, acceleration, seconds),
        angularVelocity: { x: 0, y: 0, z: 0 },
        acceleration: { ...acceleration },
      };
    },
  };
}
