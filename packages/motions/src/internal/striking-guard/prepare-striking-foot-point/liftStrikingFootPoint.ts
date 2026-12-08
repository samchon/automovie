import type {
  IAutoMovieMotionHumanFoot,
  IAutoMovieQuaternion,
} from "@automovie/interface";

export function liftStrikingFootPoint(
  placement: IAutoMovieMotionHumanFoot.IPlacement,
  pointed: IAutoMovieQuaternion,
  toe: (attitude: IAutoMovieQuaternion) => number,
): IAutoMovieMotionHumanFoot.IPlacement {
  return {
    ankle: {
      ...placement.ankle,
      y:
        placement.ankle.y +
        Math.max(0, toe(placement.rotation) - toe(pointed)),
    },
    rotation: pointed,
  };
}
