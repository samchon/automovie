import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IHumanHoldSeat } from "./IHumanHoldSeat";
import { prepareHumanHoldCarrier } from "./prepareHumanHoldCarrier";
import { solveHumanHoldSeat } from "./solveHumanHoldSeat";

/*
 * The offset that puts a hand's prop on the socket it is set exactly on as the
 * hand's span ends; none for a span that ends otherwise.
 */
export function solveHumanHoldArrival(
  input: IHumanHoldSeat,
): IAutoMovieRigidTransform | undefined {
  const { state, grips, grip: w }: IHumanHoldSeat = input;
  const next: IAutoMovieMotionHumanPerformanceState.IGrip | undefined =
    w.bone === undefined && w.mount === undefined
      ? grips.find(
          (g: IAutoMovieMotionHumanPerformanceState.IGrip): boolean =>
            g.mount?.seated === true && Math.abs(g.from - w.to) <= 1e-6,
        )
      : undefined;
  if (next === undefined || w.to <= w.from) return undefined;
  const path: readonly IAutoMovieMotionHumanPerformanceState.IMountVisit[] = [
    ...input.path,
    { subject: input.prop, seconds: input.seconds },
  ];
  const hand: IAutoMovieRigidTransform = prepareHumanHoldCarrier(state, w)(
    w.to,
    undefined,
    path,
  );
  const receiving: IAutoMovieRigidTransform = prepareHumanHoldCarrier(
    state,
    next,
  )(next.from, undefined, path);
  const set: IAutoMovieRigidTransform = solveHumanHoldSeat({
    ...input,
    grip: next,
  });
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    hand.rotation,
  );
  return {
    position: AutoMovieEngineQuaternion.rotateVector(
      inverse,
      AutoMovieEngineVector3.subtract(
        AutoMovieEngineVector3.add(
          receiving.position,
          AutoMovieEngineQuaternion.rotateVector(
            receiving.rotation,
            set.position,
          ),
        ),
        hand.position,
      ),
    ),
    rotation: AutoMovieEngineQuaternion.multiply(
      inverse,
      AutoMovieEngineQuaternion.multiply(receiving.rotation, set.rotation),
    ),
  };
}
