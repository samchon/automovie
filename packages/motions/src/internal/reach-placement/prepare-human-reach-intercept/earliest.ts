import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanIntercept,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IArm } from "./IArm";
import type { ICandidate } from "./ICandidate";
import type { IFlight } from "./IFlight";
import { first } from "./first";
import { meeting } from "./meeting";
import { span } from "./span";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";

export function earliest(
  props: IAutoMovieMotionHumanIntercept.ISolve,
  flight: IFlight,
  arms: readonly IArm[],
  defaults: readonly IAutoMovieMotionHumanDefault.IUse[],
): IAutoMovieResult<IAutoMovieMotionHumanIntercept.IIntercept, IAutoMovieMotionError, null> {
  const lo: number = Math.max(props.start, flight.start);
  const hi: number = Math.min(props.end, flight.end);
  const candidates: readonly (ICandidate | undefined)[] =
    lo <= hi
      ? arms.map((hand: IArm): ICandidate | undefined => first(hand, lo, hi))
      : [];
  const chosen: ICandidate | undefined = candidates.reduce<
    ICandidate | undefined
  >(
    (
      best: ICandidate | undefined,
      next: ICandidate | undefined,
    ): ICandidate | undefined =>
      next !== undefined &&
      (best === undefined ||
        next.time < best.time ||
        (next.time === best.time && next.reading.slack > best.reading.slack))
        ? next
        : best,
    undefined,
  );
  if (chosen === undefined)
    return refuseHumanMotion({
      kind: "reach",
      axis: "from",
      value: props.start,
      feasible: span(flight, arms),
      reason: `${props.prop}'s path never comes within reach of ${arms.map((hand: IArm): string => `the ${hand.side} hand`).join(" or ")} in time between ${props.start.toFixed(3)} and ${props.end.toFixed(3)} s`,
      fix: "widen the window to the seconds a reach could meet it, or stand on the prop's path",
    });
  return { success: true, value: meeting(flight, chosen, defaults) };
}
