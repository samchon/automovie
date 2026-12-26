import type { IFormatQuantityProps } from "./IFormatQuantityProps";
import { prepareQuantityFormat } from "./prepareQuantityFormat";

/**
 * Print a number with as many digits as its source resolves.
 *
 * Two values one `resolution` apart always print differently, and no digit
 * below it is printed. A length in metres is printed in the largest of m, mm
 * and µm that needs at most three decimal places for its resolution. Without a
 * resolution the number has six significant digits.
 *
 * @param value The number.
 * @param props Its unit, its resolution and how it is shown.
 * @returns The number with its unit, or a word for one without a bound.
 */
export function formatQuantity(
  value: number,
  props: IFormatQuantityProps = {},
): string {
  return prepareQuantityFormat(props)(value);
}
