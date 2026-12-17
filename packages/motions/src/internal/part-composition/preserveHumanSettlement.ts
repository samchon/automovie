import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { HUMAN_SETTLEMENT_OBSERVERS } from "./HUMAN_SETTLEMENT_OBSERVERS";

/** Carry the original hidden placement observer through an ordinary context spread. */
export function preserveHumanSettlement<Params extends object>(
  source: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionHumanActionContext<Params>,
): IAutoMovieMotionHumanActionContext<Params> {
  const read: (() => undefined) | undefined = HUMAN_SETTLEMENT_OBSERVERS.get(
    source,
  );
  if (read === undefined || Object.hasOwn(target, "settled")) return target;
  const current: PropertyDescriptor | undefined = Object.getOwnPropertyDescriptor(
    source,
    "settled",
  );
  if (current?.get === read && !current.enumerable && current.set === undefined) {
    Object.defineProperty(target, "settled", current);
    HUMAN_SETTLEMENT_OBSERVERS.set(target, read);
  }
  return target;
}
