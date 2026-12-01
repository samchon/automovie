import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IHumanHoldCarrier } from "./IHumanHoldCarrier";
import { solveHumanHoldSeat } from "./solveHumanHoldSeat";

/*
 * A span's offset at a film second.
 *
 * A hand that sets the prop exactly on a socket at its grip's end brings it
 * there over the grip, on a minimum-jerk share: its offset moves from the one
 * it holds to the one that puts the prop on the socket as the grip ends, so
 * the place shows no step however far the hand's fit lies from its site. Any
 * other span keeps its seat (`solveHumanHoldSeat`).
 */
export function solveHumanHoldMoved(
  self: IAutoMovieMotionHumanPerformanceState,
  subject: string,
  grips: readonly IAutoMovieMotionHumanPerformanceState.IGrip[],
  carrier: IHumanHoldCarrier,
  w: IAutoMovieMotionHumanPerformanceState.IGrip,
  at: number,
): IAutoMovieRigidTransform {
  const kept: IAutoMovieRigidTransform = solveHumanHoldSeat(
    self,
    subject,
    grips,
    carrier,
    w,
  );
  const next: IAutoMovieMotionHumanPerformanceState.IGrip | undefined =
    w.bone === undefined && w.mount === undefined
      ? grips.find(
          (g: IAutoMovieMotionHumanPerformanceState.IGrip): boolean =>
            g.mount?.seated === true && Math.abs(g.from - w.to) <= 1e-6,
        )
      : undefined;
  if (next === undefined || w.to <= w.from) return kept;
  const hand: IAutoMovieRigidTransform = carrier(w, w.to);
  const receiving: IAutoMovieRigidTransform = carrier(next, next.from);
  const set: IAutoMovieRigidTransform = solveHumanHoldSeat(
    self,
    subject,
    grips,
    carrier,
    next,
  );
  const socketed: IAutoMovieRigidTransform = {
    position: AutoMovieEngineVector3.add(
      receiving.position,
      AutoMovieEngineQuaternion.rotateVector(receiving.rotation, set.position),
    ),
    rotation: AutoMovieEngineQuaternion.multiply(
      receiving.rotation,
      set.rotation,
    ),
  };
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    hand.rotation,
  );
  const k: number = AutoMovieEngineMotionSampling.minimumJerkShare(
    Math.min(1, Math.max(0, (at - w.from) / (w.to - w.from))),
  );
  return {
    position: AutoMovieEngineVector3.lerp(
      kept.position,
      AutoMovieEngineQuaternion.rotateVector(
        inverse,
        AutoMovieEngineVector3.subtract(socketed.position, hand.position),
      ),
      k,
    ),
    rotation: AutoMovieEngineQuaternion.slerp(
      kept.rotation,
      AutoMovieEngineQuaternion.multiply(inverse, socketed.rotation),
      k,
    ),
  };
}
