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
  const candidates: (ICandidate | undefined)[] = [];
  const warnings: IAutoMovieMotionError[] = [];
  if (lo <= hi)
    for (const hand of arms) {
      const candidate: ReturnType<typeof first> = first(hand, lo, hi);
      warnings.push(...(candidate.warnings ?? []));
      if (!candidate.success) return { ...candidate, ...(warnings.length === 0 ? {} : { warnings }) };
      candidates.push(candidate.value);
    }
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
  if (chosen === undefined) {
    const window: ReturnType<typeof span> = span(flight, arms);
    if (!window.success) return window;
    const declined: ReturnType<typeof refuseHumanMotion> = refuseHumanMotion({
      kind: "reach",
      axis: "from",
      value: props.start,
      feasible: window.value,
      reason: `${props.prop}'s path never comes within reach of ${arms.map((hand: IArm): string => `the ${hand.side} hand`).join(" or ")} in time between ${props.start.toFixed(3)} and ${props.end.toFixed(3)} s`,
      fix: "widen the window to the seconds a reach could meet it, or stand on the prop's path",
    });
    return { ...declined, ...(warnings.length === 0 ? {} : { warnings }) };
  }
  return { success: true, value: meeting(flight, chosen, defaults), ...(warnings.length === 0 ? {} : { warnings }) };
}
