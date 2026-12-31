import type { ILengthRates } from "./ILengthRates";
import type { IRates } from "./IRates";
import { addRates } from "./addRates";
import { boundLength } from "./boundLength";

/**
 * Bound the way from one place that moves to another one.
 *
 * @param from Both places at the begin, three numbers each: where the way begins, and where it ends.
 * @param to The same at the end.
 * @param start How fast its begin goes.
 * @param end How fast its end goes.
 * @param seconds Length of the time.
 */
export function boundWay(
  from: readonly [start: ArrayLike<number>, end: ArrayLike<number>],
  to: readonly [start: ArrayLike<number>, end: ArrayLike<number>],
  start: IRates,
  end: IRates,
  seconds: number,
): ILengthRates {
  const [begun, ended]: readonly (readonly number[])[] = [from, to].map(([a, b]) =>
    [0, 1, 2].map((axis) => b[axis]! - a[axis]!),
  );
  return boundLength(begun!, ended!, addRates(start, end), seconds);
}
