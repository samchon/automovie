import type { IPassing } from "./IPassing";
import { findCrossing } from "./findCrossing";
import { findPassing } from "./findPassing";

/**
 * Find the first second at which a body comes into a fluid from outside, and prove that it does not before.
 *
 * One that is in the fluid at the begin has to come out first.
 *
 * @param depth Read a number that is above 0 where some of the body is in the fluid.
 * @param sinks Bound a number with the same sign from above over a time, or `null` where nothing does.
 * @param rises The same for one that is above 0 where all of it is out.
 * @param marks Rising seconds, with every one at which something that is read may change its law.
 */
export function findImmersion(
  depth: (second: number) => number,
  sinks: ((from: number, to: number) => number) | null,
  rises: ((from: number, to: number) => number) | null,
  marks: readonly number[],
): IPassing & { readonly dry?: number } {
  const start: number | undefined = marks[0];
  if (start === undefined) return { second: null, open: null };
  let ahead: readonly number[] = marks;
  let open: number | null = null;
  if (depth(start) > 0) {
    // Use half the bracket for locating the exit and the rest for a dry
    // witness. The first positive float at a sign knot can be closer to
    // the surface than the certified error of one wave reading.
    const out: IPassing = findPassing((second) => -depth(second), rises, marks, SEARCH_WIDTH / 2);
    if (out.second === null) return out;
    const exit: number = out.second;
    const next: number = marks.find((mark) => mark > exit) ?? exit;
    const beyond: number = Math.min(next, exit + SEARCH_WIDTH / 2);
    const dry: number = rises && sinks && out.open === null && beyond > out.second &&
      beyond - out.second <= SEARCH_WIDTH / 2 && depth(beyond) < 0 ? beyond : out.second;
    ({ open } = out);
    ahead = [dry, ...marks.filter((mark) => mark > dry)];
  }
  const into: IPassing = findPassing(depth, sinks, ahead);
  open ??= into.open;
  if (into.second === null) return { second: null, open, dry: ahead === marks ? undefined : ahead[0] };
  // It is out until less than the width of that search before.
  const before: number = Math.max(ahead[0]!, into.second - SEARCH_WIDTH);
  const had: number = depth(before);
  return {
    open,
    second: had > 0 || before >= into.second
      ? into.second
      : findCrossing(depth, [before, had], [into.second, depth(into.second)], EVENT_WIDTH)[1],
  };
}

/** Seconds within which `findPassing` finds a passing by default. */
const SEARCH_WIDTH: number = 1 / 1_073_741_824;

/**
 * Bracket of the event (`2^-42` s ≈ 0.23 ps), which keeps the height of the surface at the entry within `1e-12` m
 * whatever the width of the cubics of the force is.
 */
const EVENT_WIDTH: number = 1 / 4_398_046_511_104;
