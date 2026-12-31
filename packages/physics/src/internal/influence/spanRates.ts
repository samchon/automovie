import type { INumberRates } from "./INumberRates";
import type { ISpanRates } from "./ISpanRates";
import { addNumberRates } from "./addNumberRates";
import { numberRates } from "./numberRates";
import { restRates } from "./restRates";
import { sizeRates } from "./sizeRates";

/**
 * Bound how high a part of a solid reaches along a normal.
 *
 * @param sides Its three half sides along the normal, with their signs.
 * @param seconds Length of the time.
 */
export function spanRates(sides: readonly INumberRates[], seconds: number): ISpanRates {
  const sizes: readonly INumberRates[] = sides.map((side) => sizeRates(side, seconds));
  const sum = (numbers: readonly INumberRates[]): INumberRates =>
    numbers.reduce((all, one) => addNumberRates(all, one, 1, seconds));
  const span: INumberRates = sum(sizes);
  const main: INumberRates = sizes.reduce((best, one) => (one.from + one.to > best.from + best.to ? one : best));
  const others: readonly INumberRates[] = sizes.filter((one) => one !== main);
  /** By what another side may be the longest one within the time. */
  const beyond: number = others.reduce(
    (most, one) => Math.max(most, addNumberRates(one, main, -1, seconds).greatest),
    0,
  );
  const [first, last]: readonly number[] = [
    Math.max(...sizes.map(({ from }) => from)),
    Math.max(...sizes.map(({ to }) => to)),
  ];
  const longest: INumberRates = numberRates(first!, last!, restRates(main.rates, beyond), seconds);
  const rest: INumberRates = numberRates(
    span.from - first!,
    span.to - last!,
    restRates(sum(others).rates, beyond),
    seconds,
  );
  const apart: INumberRates = addNumberRates(longest, rest, -1, seconds);
  const isLongest: boolean = apart.greatest >= -apart.least;
  const [greater, lesser]: readonly INumberRates[] = isLongest ? [longest, rest] : [rest, longest];
  /** By what the lesser one may be the greater one within the time. */
  const over: number = isLongest ? -apart.least : apart.greatest;
  return {
    span,
    major: numberRates(
      Math.max(longest.from, rest.from),
      Math.max(longest.to, rest.to),
      restRates(greater!.rates, over),
      seconds,
    ),
    minor: numberRates(
      Math.min(longest.from, rest.from),
      Math.min(longest.to, rest.to),
      restRates(lesser!.rates, over),
      seconds,
    ),
    border: sizeRates(apart, seconds),
  };
}
