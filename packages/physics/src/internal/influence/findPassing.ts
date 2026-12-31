import type { IPassing } from "./IPassing";
import { findRise } from "./findRise";

/**
 * Find the first second at which a value is above 0, and prove that it is not before.
 *
 * A time whose bound is not above 0 is passed over at once. Any other one is halved until it is decided or as short as the
 * width. A value that only touches 0 can never be decided, so the number of bounds is limited. What stays open is
 * searched by readings alone, and its first second is told.
 *
 * @param value Read the value, -Infinity where nothing acts.
 * @param most Bound the value from above from one second up to a later one, or `null` where nothing does.
 * @param marks Rising seconds, with every one at which the law of the value may change. Without a bound they
 *   have to lie so close that the value turns at most once between two.
 * @param width Seconds within which the passing is found, above 0.
 */
export function findPassing(
  value: (second: number) => number,
  most: ((from: number, to: number) => number) | null,
  marks: readonly number[],
  width: number = DEFAULT_WIDTH,
): IPassing {
  const start: number | undefined = marks[0];
  if (start === undefined) return { second: null, open: null };
  if (value(start) > 0) return { second: start, open: null };
  let open: number | null = null;
  let left: number = most === null ? 0 : MOST_BOUNDS;
  let at: number = start;
  for (const mark of marks) {
    if (mark <= at) continue;
    /** Ends of the times ahead, the nearest one last. The value is not above 0 at the second where the first of them begins. */
    const ends: number[] = [mark];
    while (ends.length > 0) {
      const end: number = ends[ends.length - 1]!;
      const isProved: boolean = left > 0 && most!(at, end) <= 0;
      if (!isProved) {
        const middle: number = at + (end - at) / 2;
        // A later interval may be narrow enough on its own but still too
        // wide together with the open tail. Search that tail's window first.
        if (left > 0 && open !== null && end - open > width && at - open < width &&
          middle > at && middle < end) {
          --left;
          ends.push(middle);
          continue;
        }
        // A bound from the left can remain positive just before a crossing.
        // Only a witness within the requested width closes that bracket.
        if (left > 0 && end - at <= width && value(end) > 0)
          return witness(end);
        if (left > 0 && middle > at && middle < end &&
          (end - at > width || (open === null && end - at > width / 256))) {
          --left;
          ends.push(middle);
          continue;
        }
        // Without a bound, what is read as -Infinity does not act before the next mark.
        let acts: boolean = most !== null;
        const second: number | null = findRise(
          (one) => {
            const read: number = value(one);
            acts ||= read > -Infinity;
            return read;
          },
          [at, end],
          width,
        );
        if (acts) open ??= at;
        if (second !== null) return witness(second);
      } else if (ends.length === 1 && value(end) > 0)
        // The bound ends before the mark, at which the value may jump.
        return witness(end);
      ends.pop();
      at = end;
    }
  }
  return { second: null, open };

  function witness(second: number): IPassing {
    return { second, open: most && open !== null && second - open <= width ? null : open };
  }
}

/** Seconds, as short as those within which a crossing is found. */
const DEFAULT_WIDTH: number = 1 / 1_073_741_824;

/**
 * How many times can be halved in one search. To follow one passing from a second down to the width takes 30,
 * each with a few beside it, so this leaves room for several near misses.
 */
const MOST_BOUNDS: number = 256;
