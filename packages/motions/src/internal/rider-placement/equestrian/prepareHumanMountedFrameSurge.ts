import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { IHumanMountedFrameReader } from "./IHumanMountedFrameReader";
import { HUMAN_MOUNTED_FRAME_SURGE } from "./HUMAN_MOUNTED_FRAME_SURGE";

/**
 * The carrier's forward acceleration at a second, metres per second squared:
 * its trajectory's surge, as when a horse bolts or pulls up, without its strides'
 * own fore-and-aft pulses.
 * Parameter carrier: The frame reader.
 * Parameter stride: The carrier's stride period, seconds; `SURGE` either side
 * when absent.
 * Returns: A reader of film seconds, giving the acceleration along the
 * carrier's level forward, positive when it speeds up.
 */
export function prepareHumanMountedFrameSurge(
  carrier: IHumanMountedFrameReader,
  stride: number | undefined,
): (t: number) => number {
  const h: number = stride ?? HUMAN_MOUNTED_FRAME_SURGE;
  const scale: number = 1 / (h * h);
  return (t: number): number => {
    const now: IAutoMovieRigidTransform = carrier(t);
    const ahead: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      now.rotation,
      {
        x: 0,
        y: 0,
        z: 1,
      },
    );
    const level: number = Math.hypot(ahead.x, ahead.z);
    if (level < 1e-9) return 0;
    const second: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.subtract(
          carrier(t + h).position,
          now.position,
        ),
        AutoMovieEngineVector3.subtract(
          carrier(t - h).position,
          now.position,
        ),
      ),
      scale,
    );
    return (second.x * ahead.x + second.z * ahead.z) / level;
  };
}
