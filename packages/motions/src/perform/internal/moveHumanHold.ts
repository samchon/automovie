import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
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
): Move {
  if (arrives === undefined)
    return w.inHand === undefined
      ? (): IAutoMovieRigidTransform => kept
      : (t, hand): IAutoMovieRigidTransform => displaceHumanHold(w, kept, t, hand);
  const share: (t: number) => number = prepareArrivalShare(w);
  if (w.inHand !== undefined) {
    return (t, hand): IAutoMovieRigidTransform => {
      const displaced: IAutoMovieRigidTransform = displaceHumanHold(w, kept, t, hand);
      const u: number = share(t);
      return {
        position: AutoMovieEngineVector3.prepareLerp(displaced.position, arrives.position)(u),
        rotation: AutoMovieEngineQuaternion.prepareSlerp(displaced.rotation, arrives.rotation)(u),
      };
    };
  }
  const position: (ratio: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(kept.position, arrives.position);
  const rotation: (ratio: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareSlerp(kept.rotation, arrives.rotation);
  return (t: number): IAutoMovieRigidTransform => {
    const u: number = share(t);
    return { position: position(u), rotation: rotation(u) };
  };
}

/* The displacement comes before the grip's stored offset. */
export function displaceHumanHold(
  grip: IAutoMovieMotionHumanPerformanceState.IGrip,
  kept: IAutoMovieRigidTransform,
  t: number,
  hand?: IAutoMovieRigidTransform,
): IAutoMovieRigidTransform {
  const moved: IAutoMovieRigidTransform | undefined = grip.inHand?.(t, hand, grip.hand);
  return moved === undefined
    ? kept
    : AutoMovieEngineRigidTransform.prepareCompose(moved)(kept);
}

/* The eased share of a grip that sets the prop on a socket. */
function prepareArrivalShare(w: IAutoMovieMotionHumanPerformanceState.IGrip): (t: number) => number {
  const { start: start, end: end } = w;
  const { share }: ReturnType<
    typeof AutoMovieEngineMotionSampling.prepareMinimumJerk
  > = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (t: number): number =>
    share(Math.min(1, Math.max(0, (t - start) / (end - start))));
}

/* A grip's offset given its displayed hand at the read's second. */
type Move = (t: number, hand: IAutoMovieRigidTransform) => IAutoMovieRigidTransform;
