import type { ILooseCase } from "./ILooseCase";
import type { ILooseHung } from "./ILooseHung";
import type { ILooseLag } from "./ILooseLag";
import { hangPoints } from "./hangPoints";

/**
 * Read where all points would hang at the begin, the thirds and the end of a span.
 *
 * @param base Rest places of all points at a second.
 * @param begun Where they hang at the begin, where it is read already.
 * @param ended The same at the end.
 */
export function hangThirds(
  one: ILooseCase,
  lag: ILooseLag,
  base: (second: number) => Float64Array,
  start: number,
  end: number,
  begun: ILooseHung | null = null,
  ended: ILooseHung | null = null,
): readonly [ILooseHung, ILooseHung, ILooseHung, ILooseHung] {
  const length: number = end - start;
  const hang = (second: number, side: "left" | "right"): ILooseHung =>
    hangPoints(one, lag, base(second), second, side);
  return [
    begun ?? hang(start, "right"),
    hang(start + length / 3, "left"),
    hang(start + (2 * length) / 3, "left"),
    ended ?? hang(end, "left"),
  ];
}
