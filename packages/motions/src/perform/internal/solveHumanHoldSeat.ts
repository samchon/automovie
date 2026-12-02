import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPropFlight,
  IAutoMovieMotionHumanSharedCarry,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareSelectHumanCustody } from "./selectHumanCustody";
import { HumanPerformanceHold } from "./HumanPerformanceHold";
import { HumanPropFlight } from "./HumanPropFlight";

import type { IHumanHoldSeat } from "./IHumanHoldSeat";
import { prepareHumanHoldCarrier } from "./prepareHumanHoldCarrier";
import { findHumanProp } from "./findHumanProp";

/*
 * The offset a span keeps its prop at from its carrier.
 *
 * A prop set exactly on its socket keeps the offset its action set it at
 * (`IAutoMovieMotionPropMount.offset`), as a parented node does. A window
 * opening on a hand that already holds the prop (a put down after a pick up)
 * keeps that grip's offset: the hand never re-seats what it holds, so no
 * action boundary moves the prop in the hand. Any other span seats the prop
 * where the previous carrier displayed it at closure, read on its own path:
 * just before the span opens, or at its first second for a prop caught from
 * a flight or taken from a shared carry.
 */
export function solveHumanHoldSeat(
  input: IHumanHoldSeat,
): IAutoMovieRigidTransform {
  const { state: self, prop: subject, grips, grip: w }: IHumanHoldSeat = input;
  if (w.offset !== undefined) return w.offset;
  // A hand that takes the prop over from another carrier (a socket it rode,
  // a bone it was worn on: a blade the scabbard's slide guided out) holds it
  // where it actually closed on it, read from the displayed frames at
  // closure, never by an earlier grasp's offset, so the prop does not step at
  // the handover.
  const handed: IAutoMovieMotionHumanPerformanceState.IGrip | undefined =
    prepareSelectHumanCustody(
      grips.filter(
        (g: IAutoMovieMotionHumanPerformanceState.IGrip): boolean =>
          g.start < w.start,
      ),
    )(w.start, false).active;
  const taken: boolean =
    handed !== undefined &&
    handed !== w &&
    (handed.mount !== undefined || handed.bone !== undefined);
  const episodes:
    | readonly IAutoMovieMotionHumanSharedCarry.IPreparedEpisode[]
    | undefined = findHumanProp(self, subject)?.sharedCarry;
  const afterSharedCarry: boolean =
    w.bone === undefined &&
    w.mount === undefined &&
    episodes?.some(
      (episode: IAutoMovieMotionHumanSharedCarry.IPreparedEpisode): boolean =>
        episode.end <= w.start,
    ) === true;
  const earlier: IAutoMovieMotionHumanPerformanceState.IGrip | undefined =
    w.bone !== undefined || w.mount !== undefined || w.caught !== undefined || taken
      ? undefined
      : grips.find(
          (g: IAutoMovieMotionHumanPerformanceState.IGrip): boolean =>
            g !== w &&
            g.bone === undefined &&
            g.mount === undefined &&
            g.subject === w.subject &&
            g.side === w.side &&
            g.start < w.start &&
            g.end >= w.start &&
            !episodes?.some(
              (
                episode: IAutoMovieMotionHumanSharedCarry.IPreparedEpisode,
              ): boolean =>
                episode.end <= w.start &&
                episode.start <= g.start &&
                g.start < episode.end,
            ),
        );
  if (earlier !== undefined)
    return solveHumanHoldSeat({ ...input, grip: earlier });

  // A catch ends its flight, whose last second is read at the catch itself.
  const flight: IAutoMovieMotionHumanPropFlight.IFlight | undefined =
    w.caught === undefined
      ? undefined
      : HumanPropFlight.prepareFlights(self, subject)(w.start).find(
          (
            flown: IAutoMovieMotionHumanPropFlight.IFlight,
            i: number,
            all: readonly IAutoMovieMotionHumanPropFlight.IFlight[],
          ): boolean =>
            flown.launch <= w.start &&
            flown.supersededAt === w.start &&
            !((all[i + 1]?.launch ?? Infinity) <= w.start),
        );
  const before: IAutoMovieRigidTransform =
    flight?.frame(w.start) ??
    HumanPerformanceHold.prepareProp(
      self,
      subject,
    )(w.start);
  const hand: IAutoMovieRigidTransform = prepareHumanHoldCarrier(self, w)(
    w.start,
    undefined,
    [...input.path, { subject, time: input.time }],
  );
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    hand.rotation,
  );
  return {
    position: AutoMovieEngineQuaternion.rotateVector(
      inverse,
      AutoMovieEngineVector3.subtract(before.position, hand.position),
    ),
    rotation: AutoMovieEngineQuaternion.multiply(inverse, before.rotation),
  };
}
