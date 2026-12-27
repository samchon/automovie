import type { ILooseBreaks } from "./ILooseBreaks";

/**
 * Whether what joins two sides bears a force and a moment between them.
 *
 * @param breaks What it bears, or `null` when nothing parts it.
 * @param force Newtons, three numbers.
 * @param moment Newton metres, three numbers.
 */
export function isBorne(
  breaks: ILooseBreaks | null,
  force: ArrayLike<number>,
  moment: ArrayLike<number>,
): boolean {
  if (breaks === null) return true;
  function sizeOf(values: ArrayLike<number>): number {
    return Math.sqrt(
      values[0] * values[0] + values[1] * values[1] + values[2] * values[2],
    );
  }
  return sizeOf(force) <= breaks.force && sizeOf(moment) <= breaks.moment;
}
