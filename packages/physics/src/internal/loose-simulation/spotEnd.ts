import type { ILooseEnd } from "./ILooseEnd";
import { readAlong } from "./readAlong";

/**
 * Give an end that goes along a cord as the two points between which it lies at a second. Every other end stays as it is.
 *
 * The place itself takes no part in the weights of the cord. So the cord runs through it as its length says, and
 * whatever pulls it is shared by both points.
 */
export function spotEnd(end: ILooseEnd, second: number): ILooseEnd {
  const { along, ...own } = end;
  if (!along) return end;
  const { reach: { a, b }, share } = readAlong(along, second);
  return { ...own, points: [a, b], weights: [1 - share, share] };
}
