import { AutoMovieEngineMotionFrame } from "@automovie/engine";
import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { ZERO_RATE } from "./ZERO_RATE";

/**
 * Prepare the carrier inputs the ride kernel uses.
 *
 * Balance needs horizontal acceleration only when it has a nonzero share.
 * Differentiate the prepared frame, including averaged and two-foot sites,
 * in chronological order with the current transform shared by placement.
 */
export function prepareRideSample(
  carrier: (time: number) => IAutoMovieRigidTransform,
  share: number,
): (time: number) => IAutoMovieMotionFrameSample {
  if (share === 0)
    return (time: number): IAutoMovieMotionFrameSample => ({
      transform: carrier(time),
      velocity: ZERO_RATE,
      angularVelocity: ZERO_RATE,
      acceleration: ZERO_RATE,
    });

  const h: number = AutoMovieEngineMotionFrame.STEP;
  const perAcceleration: number = 1 / (h * h);
  return (time: number): IAutoMovieMotionFrameSample => {
    const before: IAutoMovieRigidTransform = carrier(time - h);
    const now: IAutoMovieRigidTransform = carrier(time);
    const after: IAutoMovieRigidTransform = carrier(time + h);
    const { x, z }: IAutoMovieVector3 = now.position;
    return {
      transform: now,
      velocity: ZERO_RATE,
      angularVelocity: ZERO_RATE,
      acceleration: {
        x: (after.position.x - x + (before.position.x - x)) * perAcceleration,
        y: 0,
        z: (after.position.z - z + (before.position.z - z)) * perAcceleration,
      },
    };
  };
}
