import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/*
 * A span's offset at a film second, from the one it holds and the one it
 * arrives at.
 *
 * A hand that sets the prop exactly on a socket at its grip's end brings it
 * there over the grip, on a minimum-jerk share: its offset moves from the one
 * it holds to the one that puts the prop on the socket as the grip ends, so
 * the place shows no step however far the hand's fit lies from its site. Any
 * other span keeps its seat.
 */
export function prepareMoveHumanHold(
  w: IAutoMovieMotionHumanPerformanceState.IGrip,
  kept: IAutoMovieRigidTransform,
  arrives: IAutoMovieRigidTransform | undefined,
): (t: number) => IAutoMovieRigidTransform {
  if (arrives === undefined) return (): IAutoMovieRigidTransform => kept;
  const { start: start, end: end } = w;
  return (t: number): IAutoMovieRigidTransform => {
    const u: number = AutoMovieEngineMotionSampling.minimumJerkShare(
      Math.min(1, Math.max(0, (t - start) / (end - start))),
    );
    return {
      position: AutoMovieEngineVector3.lerp(kept.position, arrives.position, u),
      rotation: AutoMovieEngineQuaternion.slerp(
        kept.rotation,
        arrives.rotation,
        u,
      ),
    };
  };
}
