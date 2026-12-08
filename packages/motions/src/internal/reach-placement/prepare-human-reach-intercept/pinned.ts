import type {
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanIntercept,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import type { IArm } from "./IArm";
import type { ICandidate } from "./ICandidate";
import type { IFlight } from "./IFlight";
import { meeting } from "./meeting";
import { meets } from "./meets";
import { span } from "./span";

export function pinned(
  t: number,
  flight: IFlight,
  arms: readonly IArm[],
  defaults: readonly IAutoMovieMotionHumanDefault.IUse[],
  partner: string | undefined,
): IAutoMovieMotionHumanIntercept.IIntercept {
  if (t < flight.start || t > flight.end)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "at",
      value: t,
      feasible: {
        kind: "range",
        minimum: flight.start,
        maximum: flight.end,
        unit: "s",
      },
      reason: `the prop is not on this flight at ${t.toFixed(3)} s`,
      fix: "pin the meeting to a second while the prop is in flight",
    });
  const candidates: ICandidate[] = arms.map(
    (hand: IArm): ICandidate => ({
      arm: hand,
      time: t,
      reading: hand.read(t),
    }),
  );
  const able: ICandidate[] = candidates.filter(
    (candidate: ICandidate): boolean => meets(candidate.reading, t),
  );
  const chosen: ICandidate | undefined = able.reduce<ICandidate | undefined>(
    (best: ICandidate | undefined, next: ICandidate): ICandidate =>
      best === undefined || next.reading.slack > best.reading.slack
        ? next
        : best,
    undefined,
  );
  if (chosen === undefined) {
    const nearest: ICandidate = candidates.reduce(
      (best: ICandidate, next: ICandidate): ICandidate =>
        next.reading.slack > best.reading.slack ? next : best,
    );
    const short: number = -nearest.reading.slack;
    const anchoredMiss: boolean = short > 0 && partner !== undefined;
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: anchoredMiss ? "partner" : "at",
      value: anchoredMiss ? partner : t,
      feasible: span(flight, arms),
      reason: anchoredMiss
        ? `at ${t.toFixed(3)} s the prop passes ${short.toFixed(3)} m beyond the arms allowed to receive it`
        : short > 0
          ? `at ${t.toFixed(3)} s the prop passes ${short.toFixed(3)} m beyond the ${nearest.arm.side} hand's reach`
          : `at ${t.toFixed(3)} s a reach to the prop needs ${nearest.reading.needed.toFixed(3)} s from the entry pose`,
      fix: "pin the meeting to a second the reach can make, or stand closer to the prop's path",
    });
  }
  return meeting(flight, chosen, defaults);
}
