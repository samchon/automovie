import type { IRates } from "./IRates";
import { missOfRates } from "./missOfRates";
import { sizeTimes } from "./sizeTimes";

/**
 * Take of several bounds of one value the one that proves most over a time.
 *
 * Each holds by itself. A value that may bend is smooth on either side of the bend, with what it is beyond it as the rest.
 *
 * What is left of a fitted cubic tells which one that is. That needs the fourth order. A movement that is known only to a lower
 * one leaves a smooth bound without it, and what is left of a line tells it then. Else a rest as great as the value itself would
 * count as less than a fourth order that nobody asks for.
 */
export function pickRates(seconds: number, first: IRates, ...others: readonly IRates[]): IRates {
  const isCut: boolean = [first, ...others].some(({ terms }) =>
    (terms[2] ?? Infinity) < Infinity && (terms[4] ?? Infinity) === Infinity);
  const sumOf = (value: IRates): number => {
    if (isCut) return sizeTimes(value.terms[2] ?? Infinity, seconds * seconds) / 4 + 2 * value.rest;
    const { smooth, rough } = missOfRates(value, seconds);
    return smooth + rough;
  };
  let best: IRates = first;
  let least: number = sumOf(first);
  for (const other of others) {
    const miss: number = sumOf(other);
    if (miss < least) [best, least] = [other, miss];
  }
  return best;
}
