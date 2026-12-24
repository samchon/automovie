import type { IOutlineBody } from "./IOutlineBody";

/**
 * The body that a number of the picture belongs to, a copy's number to its mesh,
 * or undefined for the background.
 *
 * @param bodies The bodies in the order of their numbers.
 */
export function findOutlineBody(
  bodies: readonly IOutlineBody[],
  number: number,
): IOutlineBody | undefined {
  let low: number = 0;
  let high: number = bodies.length;
  while (low < high) {
    const middle: number = (low + high) >> 1;
    if (bodies[middle]!.first <= number) low = middle + 1;
    else high = middle;
  }
  return bodies[low - 1];
}
