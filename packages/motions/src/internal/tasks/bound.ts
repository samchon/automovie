import type { IAutoMovieMotionHumanBalance } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { INSTANTS } from "./INSTANTS";

/**
 * A balance bound as one of the wipe's instants: its own event, or the law's
 * default when absent.
 */
export function bound(
  value: IAutoMovieMotionHumanBalance.IBound | undefined,
  fallback: string,
  axis: string,
): string {
  if (value === undefined) return fallback;
  if (
    value.of === undefined &&
    (value.index ?? 0) === 0 &&
    (INSTANTS as readonly string[]).includes(value.event)
  )
    return value.event;
  throw new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis,
    value: value.event,
    feasible: { kind: "alternatives", values: [...INSTANTS] },
    reason: `a wipe's balance is bounded by its own events, and ${value.of === undefined ? "" : `${value.of}'s `}${value.event} is not one`,
    fix: "bound the balance by one of the wipe's own events",
  });
}
