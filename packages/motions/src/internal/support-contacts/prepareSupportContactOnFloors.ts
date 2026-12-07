import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSupport,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePinnedMany } from "./preparePinnedMany";

/**
 * Where support parts bear in one posture, dropped to the floor: the places
 * contacts without one keep, in the parts' order.
 */
export function prepareSupportContactOnFloors(
  body: IAutoMovieMotionHumanBody,
  parts: readonly IAutoMovieMotionHumanSupport.Part[],
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3[] {
  const pinned: ReturnType<typeof preparePinnedMany> = preparePinnedMany(
    body,
    parts,
  );
  return (posture) =>
    pinned(posture).map(
      (point: IAutoMovieVector3): IAutoMovieVector3 => ({
        x: point.x,
        y: 0,
        z: point.z,
      }),
    );
}
