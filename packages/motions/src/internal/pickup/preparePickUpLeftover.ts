/**
 * Read how far a correction leaves the arm past what it may leave at one
 * instant of the span it changes, in degrees: allowed at 0 or below.
 *
 * A correction clears the obstruction it repairs. Across the rest of its span
 * it may leave a crossing no deeper than the motion had at that instant, or
 * no deeper than the obstruction it removes, for the next reading of the
 * motion to repair: it never leaves a crossing deeper than both. Refusing
 * every new crossing instead refuses a correction that moves part of a
 * crossing to a shallower one beside it, as a straight arm passing the body
 * just after the fixed start of its reach needs.
 *
 * @param before The motion's reading at a second before the correction, in
 *   degrees. It is read once for each second asked.
 * @param removed The reading of the obstruction the correction removes.
 * @returns The excess at a second, given the correction's reading there.
 */
export function preparePickUpLeftover(
  before: (second: number) => number,
  removed: number,
): (second: number, degrees: number) => number {
  const depths: Map<number, number> = new Map();
  return (second: number, degrees: number): number => {
    let depth: number | undefined = depths.get(second);
    if (depth === undefined) {
      depth = before(second);
      depths.set(second, depth);
    }
    return degrees - Math.max(depth, removed);
  };
}
