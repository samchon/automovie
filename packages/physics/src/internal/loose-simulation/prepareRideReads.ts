import type { IRideReads } from "./IRideReads";

/**
 * Read a ride piece after piece, with one reading for the boundary that adjacent pieces share.
 *
 * The pieces are asked in their order. So `n` pieces take `n + 1` boundaries and `n` middles, and what
 * is read before the first piece is not read again.
 *
 * @param read Reads the state at a second.
 * @param known Seconds that are read already, with their states. The first one is where the ride begins.
 */
export function prepareRideReads(
  read: (second: number) => Float64Array,
  known: readonly (readonly [number, Float64Array])[],
): (start: number, end: number) => IRideReads {
  const fixed: ReadonlyMap<number, Float64Array> = new Map(known);
  let [second, state]: readonly [number, Float64Array] = known[0]!;
  const at = (asked: number): Float64Array => fixed.get(asked) ?? read(asked);
  return (start, end) => {
    const first: Float64Array = start === second ? state : at(start);
    const last: Float64Array = at(end);
    [second, state] = [end, last];
    return { first, last, middle: () => at((start + end) / 2) };
  };
}
