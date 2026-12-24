import { spanGridLines } from "./spanGridLines";

/**
 * The multiples of `stride` whole steps from `min` to `max`, both included.
 *
 * Each value is the step times an integer, so lines of one grid land on the
 * same coordinates whatever the rectangle; the zero multiple is exactly zero.
 */
export function multiples(
  min: number,
  max: number,
  step: number,
  stride: number = 1,
): number[] {
  const values: number[] = [];
  const { first, last }: ReturnType<typeof spanGridLines> = spanGridLines(
    min,
    max,
    step,
  );
  for (
    let index: number = Math.ceil(first / stride) * stride;
    index <= last;
    index += stride
  )
    values.push(index === 0 ? 0 : index * step);
  return values;
}
