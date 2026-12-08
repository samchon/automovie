import { unwrap } from "./unwrap";

/**
 * The path's heading at a distance, nearest the starting heading.
 */
export function prepareAlong(
  headingAt: (s: number) => number,
  heading: number,
): (s: number) => number {
  return (s: number): number => unwrap(headingAt(s), heading);
}
